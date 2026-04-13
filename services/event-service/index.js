// services/event-service/index.js
// Microservicio de eventos — Puerto 3002
require('dotenv').config();

const express      = require('express');
const cors         = require('cors');
const morgan       = require('morgan');
const cron         = require('node-cron');
const swaggerUi    = require('swagger-ui-express');
const swaggerJsDoc = require('swagger-jsdoc');
const eventRoutes  = require('./routes/event.routes');
const { syncExternalEvents } = require('./services/external-api.service');

const app  = express();
const PORT = process.env.PORT || 3002;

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
// Swagger / OpenAPI
// -----------------------------------------------------------
const swaggerSpec = swaggerJsDoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Event Service API',
      version: '1.0.0',
      description: 'CRUD de eventos + integración NASA EONET y USGS'
    },
    servers: [{ url: `http://localhost:${PORT}` }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
      }
    }
  },
  apis: ['./routes/*.js']
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// -----------------------------------------------------------
// Rutas
// -----------------------------------------------------------
app.use('/', eventRoutes);

app.get('/health', (req, res) => {
  res.json({ service: 'event-service', status: 'ok', port: PORT });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('[event-service]', err);
  res.status(500).json({ error: err.message });
});

// -----------------------------------------------------------
// Cron job: sincronizar cada 30 minutos
// -----------------------------------------------------------
cron.schedule('*/30 * * * *', () => {
  console.log('[Cron] Iniciando sincronización automática...');
  syncExternalEvents().catch(e => console.error('[Cron] Error:', e.message));
});

// -----------------------------------------------------------
// Iniciar servidor y sincronizar al arrancar
// -----------------------------------------------------------
app.listen(PORT, async () => {
  console.log(`\n🌊 event-service en http://localhost:${PORT}`);
  console.log(`   Docs: http://localhost:${PORT}/docs`);
  console.log(`   Cron: sincronización cada 30 min\n`);

  // Sincronización inicial (sin bloquear el arranque)
  if (process.env.SYNC_ON_START !== 'false') {
    console.log('[Sync] Ejecutando sincronización inicial...');
    syncExternalEvents().catch(e => console.error('[Sync inicial]', e.message));
  }
});

module.exports = app;
