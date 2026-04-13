// services/auth-service/models/db.js
// Pool de conexiones PostgreSQL compartido por todos los modelos
const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME     || 'disaster_monitor',
  max:      10,      // máximo de conexiones en el pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000
});

// Verificar conexión al iniciar
pool.connect((err, client, release) => {
  if (err) {
    console.error('[DB] Error al conectar con PostgreSQL:', err.message);
  } else {
    console.log('[DB] Conectado a PostgreSQL correctamente');
    release();
  }
});

module.exports = pool;
