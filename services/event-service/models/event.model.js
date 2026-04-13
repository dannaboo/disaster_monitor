// services/event-service/models/event.model.js
const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME     || 'disaster_monitor',
  max: 10
});

pool.connect((err, client, release) => {
  if (err) console.error('[event-service DB]', err.message);
  else { console.log('[event-service DB] Conectado'); release(); }
});

const EventModel = {

  // Listar eventos con filtros y paginación
  async findAll({ page = 1, limit = 50, source, status, category_id, search } = {}) {
    const offset = (page - 1) * limit;
    const params = [];
    const conditions = [];
    let i = 1;

    if (source)      { conditions.push(`e.source = $${i++}`);      params.push(source); }
    if (status)      { conditions.push(`e.status = $${i++}`);      params.push(status); }
    if (category_id) { conditions.push(`e.category_id = $${i++}`); params.push(category_id); }
    if (search)      { conditions.push(`e.title ILIKE $${i++}`);   params.push(`%${search}%`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT e.*,
             c.name  AS category_name,
             c.slug  AS category_slug,
             c.color AS category_color,
             c.icon  AS category_icon
      FROM events e
      LEFT JOIN categories c ON e.category_id = c.id
      ${where}
      ORDER BY e.started_at DESC
      LIMIT $${i} OFFSET $${i+1}
    `;
    params.push(limit, offset);

    const countQuery = `SELECT COUNT(*) FROM events e ${where}`;
    const [{ rows }, { rows: countRows }] = await Promise.all([
      pool.query(query, params),
      pool.query(countQuery, params.slice(0, -2))  // sin limit/offset
    ]);

    return {
      data: rows,
      total: parseInt(countRows[0].count),
      page,
      limit,
      pages: Math.ceil(parseInt(countRows[0].count) / limit)
    };
  },

  // Obtener evento por ID
  async findById(id) {
    const { rows } = await pool.query(
      `SELECT e.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
       FROM events e
       LEFT JOIN categories c ON e.category_id = c.id
       WHERE e.id = $1`,
      [id]
    );
    return rows[0] || null;
  },

  // Buscar por external_id (evitar duplicados al sincronizar)
  async findByExternalId(external_id) {
    const { rows } = await pool.query(
      'SELECT id FROM events WHERE external_id = $1',
      [external_id]
    );
    return rows[0] || null;
  },

  // Crear evento
  async create(data) {
    const {
      external_id, source, title, description, category_id,
      status, magnitude, latitude, longitude, location_name,
      started_at, ended_at, raw_data
    } = data;

    const { rows } = await pool.query(
      `INSERT INTO events
         (external_id, source, title, description, category_id,
          status, magnitude, latitude, longitude, location_name,
          started_at, ended_at, raw_data)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [external_id, source, title, description, category_id,
       status || 'open', magnitude, latitude, longitude, location_name,
       started_at || new Date(), ended_at, raw_data ? JSON.stringify(raw_data) : null]
    );
    return rows[0];
  },

  // Actualizar evento
  async update(id, data) {
    const fields = [];
    const values = [];
    let i = 1;

    const allowed = ['title','description','category_id','status','magnitude',
                     'latitude','longitude','location_name','started_at','ended_at'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = $${i++}`);
        values.push(data[key]);
      }
    }
    if (!fields.length) return null;

    values.push(id);
    const { rows } = await pool.query(
      `UPDATE events SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
      values
    );
    return rows[0] || null;
  },

  // Eliminar evento
  async delete(id) {
    const { rows } = await pool.query(
      'DELETE FROM events WHERE id = $1 RETURNING id',
      [id]
    );
    return rows[0] || null;
  },

  // Estadísticas por categoría
  async statsByCategory() {
    const { rows } = await pool.query(
      `SELECT c.name, c.slug, c.color, COUNT(e.id)::int AS total
       FROM categories c
       LEFT JOIN events e ON e.category_id = c.id
       GROUP BY c.id
       ORDER BY total DESC`
    );
    return rows;
  },

  // Listar categorías
  async allCategories() {
    const { rows } = await pool.query('SELECT * FROM categories ORDER BY name');
    return rows;
  }
};

module.exports = { EventModel, pool };
