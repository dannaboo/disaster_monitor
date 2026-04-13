// services/auth-service/models/user.model.js
// Operaciones de base de datos para la tabla 'users'
const pool = require('./db');

const UserModel = {

  // Buscar usuario por email (para login)
  async findByEmail(email) {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE email = $1 AND is_active = TRUE',
      [email.toLowerCase()]
    );
    return rows[0] || null;
  },

  // Buscar usuario por ID (para protección de rutas)
  async findById(id) {
    const { rows } = await pool.query(
      'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  },

  // Crear nuevo usuario
  async create({ name, email, password_hash, role = 'viewer' }) {
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at`,
      [name, email.toLowerCase(), password_hash, role]
    );
    return rows[0];
  },

  // Listar todos los usuarios (solo admin)
  async findAll({ page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    const { rows } = await pool.query(
      `SELECT id, name, email, role, is_active, last_login, created_at
       FROM users
       ORDER BY created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    const { rows: countRows } = await pool.query('SELECT COUNT(*) FROM users');
    return { data: rows, total: parseInt(countRows[0].count), page, limit };
  },

  // Actualizar último login
  async updateLastLogin(id) {
    await pool.query(
      'UPDATE users SET last_login = NOW() WHERE id = $1',
      [id]
    );
  },

  // Actualizar datos del usuario
  async update(id, { name, role, is_active }) {
    const { rows } = await pool.query(
      `UPDATE users
       SET name = COALESCE($2, name),
           role = COALESCE($3, role),
           is_active = COALESCE($4, is_active)
       WHERE id = $1
       RETURNING id, name, email, role, is_active`,
      [id, name, role, is_active]
    );
    return rows[0] || null;
  },

  // Eliminar usuario (soft delete: desactivar)
  async deactivate(id) {
    const { rows } = await pool.query(
      `UPDATE users SET is_active = FALSE WHERE id = $1
       RETURNING id, email`,
      [id]
    );
    return rows[0] || null;
  }
};

module.exports = UserModel;
