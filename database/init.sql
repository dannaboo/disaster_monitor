-- =============================================================
-- DISASTER MONITOR — Script SQL completo
-- Ejecutar: psql -U postgres -d disaster_monitor -f init.sql
-- =============================================================

-- Crear base de datos (ejecutar como superusuario si no existe)
-- CREATE DATABASE disaster_monitor;

-- Extensión para UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================
-- 1. TABLA: categories (tipos de desastre)
-- =============================================================
CREATE TABLE IF NOT EXISTS categories (
  id        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name      VARCHAR(100) NOT NULL UNIQUE,     -- Ej: "Earthquake", "Wildfire"
  slug      VARCHAR(100) NOT NULL UNIQUE,     -- Ej: "earthquake", "wildfire"
  icon      VARCHAR(50)  NOT NULL DEFAULT 'alert-circle',
  color     VARCHAR(20)  NOT NULL DEFAULT '#FF5733',
  severity  INT          NOT NULL DEFAULT 1 CHECK (severity BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 2. TABLA: users (autenticación)
-- =============================================================
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(150) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20)  NOT NULL DEFAULT 'viewer'
                  CHECK (role IN ('admin','analyst','viewer')),
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  last_login    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =============================================================
-- 3. TABLA: events (eventos de desastre)
-- =============================================================
CREATE TABLE IF NOT EXISTS events (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  external_id   VARCHAR(100) UNIQUE,           -- ID de NASA EONET / USGS
  source        VARCHAR(50)  NOT NULL DEFAULT 'manual'
                  CHECK (source IN ('nasa_eonet','usgs','manual')),
  title         VARCHAR(500) NOT NULL,
  description   TEXT,
  category_id   UUID REFERENCES categories(id) ON DELETE SET NULL,
  status        VARCHAR(20)  NOT NULL DEFAULT 'open'
                  CHECK (status IN ('open','closed','monitoring')),
  magnitude     NUMERIC(5,2),                  -- Para terremotos
  latitude      NUMERIC(10,7) NOT NULL,
  longitude     NUMERIC(10,7) NOT NULL,
  location_name VARCHAR(300),
  started_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  ended_at      TIMESTAMPTZ,
  raw_data      JSONB,                          -- Datos crudos de la API origen
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Índice espacial para búsquedas geográficas
CREATE INDEX IF NOT EXISTS idx_events_coords ON events(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_events_source ON events(source);
CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category_id);

-- =============================================================
-- 4. TABLA: alerts (alertas generadas)
-- =============================================================
CREATE TABLE IF NOT EXISTS alerts (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id      UUID REFERENCES events(id) ON DELETE CASCADE,
  created_by    UUID REFERENCES users(id) ON DELETE SET NULL,
  title         VARCHAR(300) NOT NULL,
  message       TEXT NOT NULL,
  level         VARCHAR(20)  NOT NULL DEFAULT 'info'
                  CHECK (level IN ('info','warning','critical','emergency')),
  is_read       BOOLEAN      NOT NULL DEFAULT FALSE,
  sent_at       TIMESTAMPTZ,
  expires_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_alerts_event   ON alerts(event_id);
CREATE INDEX IF NOT EXISTS idx_alerts_level   ON alerts(level);
CREATE INDEX IF NOT EXISTS idx_alerts_is_read ON alerts(is_read);

-- =============================================================
-- 5. TABLA: history (log de sincronizaciones)
-- =============================================================
CREATE TABLE IF NOT EXISTS history (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  source          VARCHAR(50)  NOT NULL,        -- 'nasa_eonet' | 'usgs'
  events_fetched  INT          NOT NULL DEFAULT 0,
  events_saved    INT          NOT NULL DEFAULT 0,
  events_updated  INT          NOT NULL DEFAULT 0,
  status          VARCHAR(20)  NOT NULL DEFAULT 'success'
                    CHECK (status IN ('success','partial','error')),
  error_message   TEXT,
  duration_ms     INT,
  synced_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =============================================================
-- FUNCIÓN: actualizar updated_at automáticamente
-- =============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================
-- DATOS DE PRUEBA — Categorías
-- =============================================================
INSERT INTO categories (name, slug, icon, color, severity) VALUES
  ('Earthquake',      'earthquake',       'activity',      '#FF4444', 5),
  ('Wildfire',        'wildfire',         'flame',         '#FF8C00', 4),
  ('Volcano',         'volcano',          'triangle',      '#8B0000', 5),
  ('Flood',           'flood',            'droplets',      '#1E90FF', 3),
  ('Hurricane',       'hurricane',        'wind',          '#9400D3', 5),
  ('Drought',         'drought',          'sun',           '#DAA520', 3),
  ('Landslide',       'landslide',        'mountain',      '#8B4513', 4),
  ('Tsunami',         'tsunami',          'waves',         '#00CED1', 5)
ON CONFLICT (slug) DO NOTHING;

-- =============================================================
-- DATOS DE PRUEBA — Usuario admin
-- password: Admin1234! (hash bcrypt generado en Node.js)
-- =============================================================
INSERT INTO users (name, email, password_hash, role) VALUES
  ('Admin Sistema',   'admin@disaster.io',
   '$2b$10$rHjlQ8YkZAg.KhJlkWGJsuSnNxFABDLjDv7nGwPWEZvqDr2L0JLkS', 'admin'),
  ('Ana Analista',    'ana@disaster.io',
   '$2b$10$rHjlQ8YkZAg.KhJlkWGJsuSnNxFABDLjDv7nGwPWEZvqDr2L0JLkS', 'analyst'),
  ('Viewer Demo',     'viewer@disaster.io',
   '$2b$10$rHjlQ8YkZAg.KhJlkWGJsuSnNxFABDLjDv7nGwPWEZvqDr2L0JLkS', 'viewer')
ON CONFLICT (email) DO NOTHING;

-- =============================================================
-- DATOS DE PRUEBA — Eventos
-- =============================================================
INSERT INTO events (external_id, source, title, magnitude, latitude, longitude, location_name, status, category_id)
SELECT
  'USGS-2024-001', 'usgs',
  'M 6.2 - Pacific Coast of Mexico',
  6.2, 16.8716, -99.8858, 'Guerrero, Mexico', 'open',
  c.id
FROM categories c WHERE c.slug = 'earthquake'
ON CONFLICT (external_id) DO NOTHING;

INSERT INTO events (external_id, source, title, latitude, longitude, location_name, status, category_id)
SELECT
  'EONET-5678', 'nasa_eonet',
  'Dixie Wildfire - California',
  40.0274, -121.0216, 'Plumas County, California', 'monitoring',
  c.id
FROM categories c WHERE c.slug = 'wildfire'
ON CONFLICT (external_id) DO NOTHING;

INSERT INTO events (external_id, source, title, latitude, longitude, location_name, status, category_id)
SELECT
  'EONET-1234', 'nasa_eonet',
  'Popocatépetl Volcanic Activity',
  19.0232, -98.6279, 'Puebla/Morelos, Mexico', 'open',
  c.id
FROM categories c WHERE c.slug = 'volcano'
ON CONFLICT (external_id) DO NOTHING;

-- =============================================================
-- DATOS DE PRUEBA — Alertas
-- =============================================================
INSERT INTO alerts (event_id, title, message, level)
SELECT
  e.id,
  'Alerta Sísmica — Guerrero M6.2',
  'Se registró sismo de magnitud 6.2 en la costa de Guerrero. Precaución en zonas costeras.',
  'critical'
FROM events e WHERE e.external_id = 'USGS-2024-001';

INSERT INTO alerts (event_id, title, message, level)
SELECT
  e.id,
  'Monitoreo Popocatépetl',
  'Incremento en actividad volcánica. Se mantiene semáforo amarillo fase 2.',
  'warning'
FROM events e WHERE e.external_id = 'EONET-1234';

-- =============================================================
-- VERIFICAR
-- =============================================================
SELECT 'categories' AS tabla, COUNT(*) AS filas FROM categories
UNION ALL SELECT 'users',   COUNT(*) FROM users
UNION ALL SELECT 'events',  COUNT(*) FROM events
UNION ALL SELECT 'alerts',  COUNT(*) FROM alerts
UNION ALL SELECT 'history', COUNT(*) FROM history;
