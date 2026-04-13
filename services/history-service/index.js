// services/history-service/index.js  — Puerto 3004
require('dotenv').config();
const express      = require('express');
const cors         = require('cors');
const morgan       = require('morgan');
const swaggerUi    = require('swagger-ui-express');
const swaggerJsDoc = require('swagger-jsdoc');
const { Pool }     = require('pg');

const app  = express();
const PORT = process.env.PORT || 3004;

// -----------------------------------------------------------
// DB Pool
// -----------------------------------------------------------
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME     || 'disaster_monitor',
  max: 10
});
pool.connect((e, c, r) => {
  if (e) console.error('[history-service DB]', e.message);
  else { console.log('[history-service DB] Conectado'); r(); }
});

// -----------------------------------------------------------
// Middlewares
// -----------------------------------------------------------
app.use(cors({
  origin: '*',
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization']
}));
app.use(express.json());
app.use(morgan('dev'));

// -----------------------------------------------------------
// Swagger
// -----------------------------------------------------------
const swaggerSpec = swaggerJsDoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'History & Stats Service', version: '1.0.0' },
    servers: [{ url: `http://localhost:${PORT}` }]
  },
  apis: ['./index.js']
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// -----------------------------------------------------------
// Rutas
// -----------------------------------------------------------

/**
 * @swagger
 * /history:
 *   get:
 *     summary: Historial de sincronizaciones con APIs externas
 *     tags: [History]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *     responses:
 *       200: { description: Lista de sincronizaciones }
 */
app.get(['/history', '/history/', '/'], async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const { rows } = await pool.query(
      `SELECT * FROM history ORDER BY synced_at DESC LIMIT $1`, [limit]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * @swagger
 * /stats/overview:
 *   get:
 *     summary: Resumen general del sistema
 *     tags: [Stats]
 *     responses:
 *       200: { description: Totales por fuente, estado y categoría }
 */
app.get(['/history/stats/overview', '/stats/overview', '/overview'], async (req, res) => {
  try {
    const [events, alerts, bySource, byStatus, byCategory, timeline] = await Promise.all([
      // Total de eventos
      pool.query(`SELECT COUNT(*)::int AS total FROM events`),
      // Total de alertas no leídas
      pool.query(`SELECT COUNT(*)::int AS total FROM alerts WHERE is_read = FALSE`),
      // Eventos por fuente
      pool.query(
        `SELECT source, COUNT(*)::int AS total FROM events GROUP BY source ORDER BY total DESC`
      ),
      // Eventos por estado
      pool.query(
        `SELECT status, COUNT(*)::int AS total FROM events GROUP BY status`
      ),
      // Eventos por categoría (top 8)
      pool.query(
        `SELECT c.name, c.slug, c.color, c.icon, COUNT(e.id)::int AS total
         FROM categories c LEFT JOIN events e ON e.category_id = c.id
         GROUP BY c.id ORDER BY total DESC LIMIT 8`
      ),
      // Eventos de los últimos 30 días agrupados por día
      pool.query(
        `SELECT DATE(started_at) AS day, COUNT(*)::int AS total
         FROM events
         WHERE started_at >= NOW() - INTERVAL '30 days'
         GROUP BY day ORDER BY day`
      )
    ]);

    res.json({
      total_events:       events.rows[0].total,
      unread_alerts:      alerts.rows[0].total,
      events_by_source:   bySource.rows,
      events_by_status:   byStatus.rows,
      events_by_category: byCategory.rows,
      timeline_30_days:   timeline.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * @swagger
 * /stats/map-data:
 *   get:
 *     summary: Datos optimizados para el mapa (lat, lng, título, categoría)
 *     tags: [Stats]
 *     responses:
 *       200: { description: Array de eventos con coordenadas }
 */
app.get(['/history/stats/map-data', '/stats/map-data', '/map-data'], async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT e.id, e.title, e.latitude, e.longitude, e.status,
              e.magnitude, e.location_name, e.started_at,
              c.name AS category, c.color, c.icon, c.slug AS category_slug
       FROM events e
       LEFT JOIN categories c ON e.category_id = c.id
       WHERE e.status != 'closed'
       ORDER BY e.started_at DESC
       LIMIT 500`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * @swagger
 * /stats/timeline:
 *   get:
 *     summary: Línea de tiempo de eventos (últimos N días)
 *     tags: [Stats]
 *     parameters:
 *       - in: query
 *         name: days
 *         schema: { type: integer, default: 30 }
 *     responses:
 *       200: { description: Eventos ordenados por fecha }
 */
app.get(['/history/stats/timeline', '/stats/timeline', '/timeline'], async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    const { rows } = await pool.query(
      `SELECT e.id, e.title, e.latitude, e.longitude, e.status,
              e.magnitude, e.location_name, e.started_at, e.source,
              c.name AS category, c.color, c.slug AS category_slug
       FROM events e
       LEFT JOIN categories c ON e.category_id = c.id
       WHERE e.started_at >= NOW() - INTERVAL '${days} days'
       ORDER BY e.started_at DESC
       LIMIT 200`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/health', (req, res) => res.json({ service: 'history-service', status: 'ok' }));

// -----------------------------------------------------------
// Iniciar
// -----------------------------------------------------------
app.listen(PORT, () => {
  console.log(`\n📊 history-service en http://localhost:${PORT}`);
  console.log(`   Docs: http://localhost:${PORT}/docs\n`);
});

module.exports = app;
