// services/event-service/services/external-api.service.js
// Integración con NASA EONET y USGS Earthquake API
const axios    = require('axios');
const { Pool } = require('pg');

const { EventModel, pool } = require('../models/event.model'); 
// Pool propio para crear alertas automáticas
const alertPool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME     || 'disaster_monitor'
});

// Mapeo de categorías NASA → slugs de nuestra DB
const EONET_CATEGORY_MAP = {
  'Drought':           'drought',
  'Dust and Haze':     'drought',
  'Earthquakes':       'earthquake',
  'Floods':            'flood',
  'Landslides':        'landslide',
  'Manmade':           'wildfire',
  'Sea and Lake Ice':  'flood',
  'Severe Storms':     'hurricane',
  'Snow':              'flood',
  'Temperature Extremes': 'drought',
  'Volcanoes':         'volcano',
  'Water Color':       'flood',
  'Wildfires':         'wildfire'
};

// Obtener category_id desde la DB por slug
async function getCategoryId(slug) {
  if (!slug) return null;
  const { rows } = await pool.query(
    'SELECT id FROM categories WHERE slug = $1',
    [slug]
  );
  return rows[0]?.id || null;
}

// -------------------------------------------------------
// NASA EONET — eventos naturales activos
// Docs: https://eonet.gsfc.nasa.gov/docs/v3
// -------------------------------------------------------
async function fetchNasaEonet({ days = 30, limit = 100 } = {}) {
  const url = `https://eonet.gsfc.nasa.gov/api/v3/events`;
  const params = { status: 'open', days, limit };

  console.log('[NASA EONET] Consultando API...');
  const { data } = await axios.get(url, { params, timeout: 10000 });
  const events = data.events || [];
  console.log(`[NASA EONET] ${events.length} eventos recibidos`);

  return events;
}

// Transformar evento NASA al formato de nuestra DB
function transformNasaEvent(event) {
  const geometry = event.geometries?.[0];
  if (!geometry) return null;

  let latitude  = null;
  let longitude = null;

  if (geometry.type === 'Point') {
    [longitude, latitude] = geometry.coordinates; // GeoJSON: [lon, lat]
  } else if (geometry.type === 'Polygon') {
    // Centroide aproximado del primer anillo
    const ring = geometry.coordinates[0];
    longitude = ring.reduce((s, c) => s + c[0], 0) / ring.length;
    latitude  = ring.reduce((s, c) => s + c[1], 0) / ring.length;
  }

  if (latitude === null || longitude === null) return null;

  const categorySlug = EONET_CATEGORY_MAP[event.categories?.[0]?.title] || null;

  return {
    external_id:   event.id,
    source:        'nasa_eonet',
    title:         event.title,
    description:   event.description || null,
    category_slug: categorySlug,
    status:        event.closed ? 'closed' : 'open',
    latitude:      parseFloat(latitude.toFixed(7)),
    longitude:     parseFloat(longitude.toFixed(7)),
    location_name: event.categories?.[0]?.title || null,
    started_at:    geometry.date ? new Date(geometry.date) : new Date(),
    ended_at:      event.closed ? new Date(event.closed) : null,
    raw_data:      { title: event.title, categories: event.categories }
  };
}

// -------------------------------------------------------
// USGS — terremotos en tiempo real
// Docs: https://earthquake.usgs.gov/fdsnws/event/1/
// -------------------------------------------------------
async function fetchUsgsEarthquakes({ days = 7, minMagnitude = 4.0 } = {}) {
  const endTime   = new Date().toISOString();
  const startTime = new Date(Date.now() - days * 86400000).toISOString();

  const url = 'https://earthquake.usgs.gov/fdsnws/event/1/query';
  const params = {
    format:     'geojson',
    starttime:  startTime,
    endtime:    endTime,
    minmagnitude: minMagnitude,
    orderby:    'time',
    limit:      200
  };

  console.log(`[USGS] Consultando terremotos M≥${minMagnitude} últimos ${days} días...`);
  const { data } = await axios.get(url, { params, timeout: 15000 });
  const features = data.features || [];
  console.log(`[USGS] ${features.length} terremotos recibidos`);

  return features;
}

// Transformar feature GeoJSON de USGS al formato de nuestra DB
function transformUsgsEvent(feature) {
  const { properties, geometry, id } = feature;
  if (!geometry?.coordinates) return null;

  const [longitude, latitude, depth] = geometry.coordinates;

  return {
    external_id:   id,
    source:        'usgs',
    title:         properties.title || `M ${properties.mag} - ${properties.place}`,
    description:   `Profundidad: ${depth?.toFixed(1)} km. Tipo: ${properties.type}`,
    category_slug: 'earthquake',
    status:        properties.status === 'reviewed' ? 'monitoring' : 'open',
    magnitude:     parseFloat(properties.mag?.toFixed(2)),
    latitude:      parseFloat(latitude.toFixed(7)),
    longitude:     parseFloat(longitude.toFixed(7)),
    location_name: properties.place || null,
    started_at:    properties.time ? new Date(properties.time) : new Date(),
    raw_data:      {
      mag:     properties.mag,
      place:   properties.place,
      depth:   depth,
      url:     properties.url,
      tsunami: properties.tsunami
    }
  };
}
// ─────────────────────────────────────────
// Determinar si un evento necesita alerta
// y qué nivel tiene
// ─────────────────────────────────────────
function getAlertLevel(event) {
  const mag  = parseFloat(event.magnitude) || 0;
  const slug = event.category_slug || '';

  // Emergencia — máximo riesgo
  if (
    mag >= 7.5 ||
    slug === 'tsunami'
  ) return 'emergency';

  // Crítico
  if (
    mag >= 6.0 ||
    slug === 'volcano' ||
    slug === 'hurricane'
  ) return 'critical';

  // Advertencia
  if (
    mag >= 5.0 ||
    slug === 'wildfire' ||
    slug === 'flood' ||
    slug === 'landslide'
  ) return 'warning';

  // Por debajo del umbral — sin alerta
  return null;
}

// ─────────────────────────────────────────
// Crear alerta automática en la DB
// ─────────────────────────────────────────
async function createAutoAlert(event, eventId) {
  const level = getAlertLevel(event);
  if (!level) return; // no es suficientemente crítico

  // Verificar que no exista ya una alerta para este evento
  const { rows } = await alertPool.query(
    `SELECT id FROM alerts WHERE event_id = $1 LIMIT 1`,
    [eventId]
  );
  if (rows.length > 0) return; // ya tiene alerta

  // Construir mensaje según tipo
  const mag      = event.magnitude ? `M ${event.magnitude}` : '';
  const location = event.location_name ? `en ${event.location_name}` : '';
  const source   = event.source === 'usgs' ? 'USGS' : 'NASA EONET';

  const titles = {
    emergency: `EMERGENCIA — ${event.title}`,
    critical:  `ALERTA CRÍTICA — ${event.title}`,
    warning:   `Advertencia — ${event.title}`
  };

  const messages = {
    emergency: `${source} reporta evento de emergencia ${mag} ${location}. Se requiere atención inmediata y monitoreo continuo.`,
    critical:  `${source} detectó evento crítico ${mag} ${location}. Monitorear evolución y posibles afectaciones.`,
    warning:   `${source} registra ${event.title} ${mag} ${location}. Mantener vigilancia en la zona.`
  };

  await alertPool.query(
    `INSERT INTO alerts (event_id, title, message, level, sent_at)
     VALUES ($1, $2, $3, $4, NOW())`,
    [eventId, titles[level], messages[level], level]
  );

  console.log(`[AutoAlert] ${level.toUpperCase()} creada → ${event.title}`);
}
// -------------------------------------------------------
// Sincronizar y guardar en la DB
// -------------------------------------------------------
async function syncExternalEvents() {
  const startTime = Date.now();
  const result = {
    nasa: { fetched: 0, saved: 0, updated: 0, errors: 0 },
    usgs: { fetched: 0, saved: 0, updated: 0, errors: 0 }
  };

  // --- NASA EONET ---
  try {
    const nasaRaw = await fetchNasaEonet({ days: 30, limit: 100 });
    result.nasa.fetched = nasaRaw.length;

    for (const raw of nasaRaw) {
      try {
        const transformed = transformNasaEvent(raw);
        if (!transformed) continue;

        const category_id = await getCategoryId(transformed.category_slug);
        const { category_slug, ...eventData } = transformed;
        eventData.category_id = category_id;

        const existing = await EventModel.findByExternalId(eventData.external_id);
        if (existing) {
          await EventModel.update(existing.id, {
            status:   eventData.status,
            ended_at: eventData.ended_at
          });
          result.nasa.updated++;
          // Crear alerta si no tiene una todavía
          await createAutoAlert(transformed, existing.id);
        } else {
          const saved = await EventModel.create(eventData);
          result.nasa.saved++;
          await createAutoAlert(transformed, saved.id);
        }
      } catch (e) {
        result.nasa.errors++;
        console.error('[NASA] Error procesando evento:', e.message);
      }
    }
  } catch (err) {
    console.error('[NASA EONET] Error general:', err.message);
  }

  // --- USGS ---
  try {
    const usgsRaw = await fetchUsgsEarthquakes({ days: 7, minMagnitude: 2.5 });
    result.usgs.fetched = usgsRaw.length;

    for (const raw of usgsRaw) {
      try {
        const transformed = transformUsgsEvent(raw);
        if (!transformed) continue;

        const category_id = await getCategoryId(transformed.category_slug);
        const { category_slug, ...eventData } = transformed;
        eventData.category_id = category_id;

        const existing = await EventModel.findByExternalId(eventData.external_id);
        if (existing) {
          await EventModel.update(existing.id, { magnitude: eventData.magnitude });
          result.usgs.updated++;
          // Crear alerta si no tiene una todavía
          await createAutoAlert(transformed, existing.id);
        } else {
          const saved = await EventModel.create(eventData);
          result.usgs.saved++;
          await createAutoAlert(transformed, saved.id);
        }
      } catch (e) {
        result.usgs.errors++;
        console.error('[USGS] Error procesando evento:', e.message);
      }
    }
  } catch (err) {
    console.error('[USGS] Error general:', err.message);
  }

  // Registrar en history
  const duration = Date.now() - startTime;
  try {
    await pool.query(
      `INSERT INTO history (source, events_fetched, events_saved, events_updated, duration_ms)
       VALUES ($1,$2,$3,$4,$5)`,
      ['nasa_eonet', result.nasa.fetched, result.nasa.saved, result.nasa.updated, duration]
    );
    await pool.query(
      `INSERT INTO history (source, events_fetched, events_saved, events_updated, duration_ms)
       VALUES ($1,$2,$3,$4,$5)`,
      ['usgs', result.usgs.fetched, result.usgs.saved, result.usgs.updated, duration]
    );
  } catch (_) {}

  console.log(`[Sync] Completado en ${duration}ms. NASA saved:${result.nasa.saved} USGS saved:${result.usgs.saved}`);
  return { result, duration_ms: duration };
}
module.exports = { syncExternalEvents, fetchNasaEonet, fetchUsgsEarthquakes };
