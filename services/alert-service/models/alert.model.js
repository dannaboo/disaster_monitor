// services/alert-service/models/alert.model.js
const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME     || 'disaster_monitor',
  max: 10
});

pool.connect((err, c, r) => {
  if (err) console.error('[alert-service DB]', err.message);
  else { console.log('[alert-service DB] Conectado'); r(); }
});

const AlertModel = {

  async findAll({ page = 1, limit = 50, level, is_read, event_id } = {}) {
    const offset = (page - 1) * limit;
    const params = [];
    const where  = [];
    let i = 1;

    if (level)    { where.push(`a.level = $${i++}`);    params.push(level); }
    if (event_id) { where.push(`a.event_id = $${i++}`); params.push(event_id); }
    if (is_read !== undefined) {
      where.push(`a.is_read = $${i++}`);
      params.push(is_read === 'true' || is_read === true);
    }

    const cond = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const { rows } = await pool.query(
      `SELECT a.*,
              e.title         AS event_title,
              e.latitude      AS event_lat,
              e.longitude     AS event_lng,
              e.location_name AS event_location
       FROM alerts a
       LEFT JOIN events e ON a.event_id = e.id
       ${cond}
       ORDER BY a.created_at DESC
       LIMIT $${i} OFFSET $${i+1}`,
      [...params, limit, offset]
    );

    const { rows: cnt } = await pool.query(
      `SELECT COUNT(*) FROM alerts a ${cond}`, params
    );

    return { data: rows, total: parseInt(cnt[0].count), page, limit };
  },

  async findById(id) {
    const { rows } = await pool.query(
      `SELECT a.*, e.title AS event_title
       FROM alerts a LEFT JOIN events e ON a.event_id = e.id
       WHERE a.id = $1`, [id]
    );
    return rows[0] || null;
  },

  async create(data) {
    const { event_id, created_by, title, message, level, expires_at } = data;
    const { rows } = await pool.query(
      `INSERT INTO alerts (event_id, created_by, title, message, level, expires_at, sent_at)
       VALUES ($1,$2,$3,$4,$5,$6, NOW())
       RETURNING *`,
      [event_id || null, created_by || null, title, message,
       level || 'info', expires_at || null]
    );
    return rows[0];
  },

  async markRead(id) {
    const { rows } = await pool.query(
      `UPDATE alerts SET is_read = TRUE WHERE id = $1 RETURNING *`, [id]
    );
    return rows[0] || null;
  },

  async markAllRead() {
    const { rowCount } = await pool.query(
      `UPDATE alerts SET is_read = TRUE WHERE is_read = FALSE`
    );
    return rowCount;
  },

  async update(id, { title, message, level, expires_at }) {
    const { rows } = await pool.query(
      `UPDATE alerts
       SET title      = COALESCE($2, title),
           message    = COALESCE($3, message),
           level      = COALESCE($4, level),
           expires_at = COALESCE($5, expires_at)
       WHERE id = $1 RETURNING *`,
      [id, title, message, level, expires_at]
    );
    return rows[0] || null;
  },

  async delete(id) {
    const { rows } = await pool.query(
      `DELETE FROM alerts WHERE id = $1 RETURNING id`, [id]
    );
    return rows[0] || null;
  },

  async countUnread() {
    const { rows } = await pool.query(
      `SELECT level, COUNT(*)::int AS total
       FROM alerts WHERE is_read = FALSE
       GROUP BY level`
    );
    return rows;
  }
};

module.exports = AlertModel;
