// services/event-service/services/external-api.service.js
// Integración con NASA EONET, USGS Earthquake API, GDACS y NOAA
const axios    = require('axios');
const { Pool } = require('pg');

const { EventModel, pool } = require('../models/event.model'); 
const { translateEvent } = require('./translator.service');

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
  return translateEvent(resultado);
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
  return translateEvent(resultado); 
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
// ─────────────────────────────────────────
// GDACS — Global Disaster Alert (ONU)
// Cubre: ciclones, inundaciones, sismos,
//        volcanes, sequías
// URL: https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH
// Sin API key — completamente gratuito
// ─────────────────────────────────────────

// Mapeo de tipos GDACS → slugs de nuestra DB
const GDACS_TYPE_MAP = {
  'EQ': 'earthquake',
  'TC': 'cyclone',
  'FL': 'flood',
  'VO': 'volcano',
  'DR': 'drought2',
  'WF': 'wildfire'
};

// Niveles de alerta GDACS → nivel de nuestra tabla alerts
const GDACS_ALERT_MAP = {
  'Red':    'critical',
  'Orange': 'warning',
  'Green':  'info'
};

async function fetchGdacs({ limit = 50 } = {}) {
  const url = 'https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH';
  const params = {
    pagesize: limit,
    pagenumber: 1,
    alertlevel: 'Green,Orange,Red',  // todos los niveles
    eventlist: 'EQ,TC,FL,VO,DR,WF'   // todos los tipos
  };

  console.log('[GDACS] Consultando API de la ONU...');
  const { data } = await axios.get(url, {
    params,
    timeout: 15000,
    headers: { 'Accept': 'application/json' }
  });

  const features = data?.features || [];
  console.log(`[GDACS] ${features.length} eventos recibidos`);
  return features;
}

function transformGdacsEvent(feature) {
  const { properties: p, geometry: g } = feature;
  if (!g?.coordinates) return null;

  const [longitude, latitude] = g.coordinates;
  if (latitude == null || longitude == null) return null;

  const typeCode    = p.eventtype || '';
  const categorySlug = GDACS_TYPE_MAP[typeCode] || null;
  const alertColor  = p.alertlevel || 'Green';

  return {
    external_id:   `GDACS-${p.eventid}-${p.episodeid || 0}`,
    source:        'gdacs',
    title:         p.eventname || p.htmldescription?.replace(/<[^>]+>/g,'').slice(0,200) || `GDACS ${typeCode} Event`,
    description:   `Alerta GDACS nivel ${alertColor}. ${p.htmldescription?.replace(/<[^>]+>/g,'').slice(0,300) || ''}`,
    category_slug: categorySlug,
    status:        p.iscurrent ? 'open' : 'closed',
    magnitude:     p.severitydata?.severity ? parseFloat(p.severitydata.severity) : null,
    latitude:      parseFloat(latitude.toFixed(7)),
    longitude:     parseFloat(longitude.toFixed(7)),
    location_name: p.country || p.name || null,
    started_at:    p.fromdate ? new Date(p.fromdate) : new Date(),
    ended_at:      p.todate   ? new Date(p.todate)   : null,
    raw_data: {
      alert_level:   alertColor,
      event_type:    typeCode,
      severity:      p.severitydata,
      affected:      p.population,
      gdacs_url:     `https://www.gdacs.org/report.aspx?eventtype=${typeCode}&eventid=${p.eventid}`
    }
  };
  return translateEvent(resultado); 
}

// ===================== NOAA =====================
// Mapeo de tipos de alerta NOAA a slug de categoría
function noaaEventSlug(eventType) {
  const e = eventType.toLowerCase();
  if (e.includes('tornado'))   return 'hurricane';
  if (e.includes('hurricane')) return 'hurricane';
  if (e.includes('flood'))     return 'flood';
  if (e.includes('fire'))      return 'wildfire';
  if (e.includes('tsunami'))   return 'tsunami';
  if (e.includes('earthquake'))return 'earthquake';
  return 'storm';
}

// Extraer un punto representativo de la geometría NOAA (Point o Polygon)
function extractCoordinates(geometry) {
  if (!geometry) return { latitude: null, longitude: null };
  if (geometry.type === 'Point') {
    const [lon, lat] = geometry.coordinates;
    return { latitude: lat, longitude: lon };
  }
  if (geometry.type === 'Polygon') {
    // Tomar el centroide del primer anillo
    const ring = geometry.coordinates[0];
    let lonSum = 0, latSum = 0;
    for (const coord of ring) {
      lonSum += coord[0];
      latSum += coord[1];
    }
    const longitude = lonSum / ring.length;
    const latitude  = latSum / ring.length;
    return { latitude, longitude };
  }
  return { latitude: null, longitude: null };
}

// Transformar alerta NOAA a evento interno
function transformNoaaEvent(feature) {
  const props = feature.properties;
  const geom = feature.geometry;
  if (!props || !props.id) return null;

  const { latitude, longitude } = extractCoordinates(geom);
  if (latitude === null || longitude === null) {
    console.warn(`[NOAA] Evento ${props.id} sin coordenadas válidas, se omite`);
    return null;
  }

  const eventType = props.event || props.headline || '';
  const categorySlug = noaaEventSlug(eventType);

  // Construir un título legible
  let title = props.headline || props.event || 'Alerta NOAA';
  if (props.areaDesc && !title.includes(props.areaDesc)) {
    title = `${title} - ${props.areaDesc}`;
  }

  // Descripción: usar instrucción o descripción general
  let description = props.instruction || props.description || '';
  if (description.length > 500) description = description.substring(0, 500) + '...';

  // Estado: NOAA tiene 'actual', 'update', etc. Mapeamos a 'open' o 'closed'
  const status = (props.status === 'Actual' || props.status === 'Update') ? 'open' : 'closed';

  return {
    external_id:   props.id,                     // Ej: "urn:oid:1.2.3.4"
    source:        'noaa',
    title:         title.substring(0, 255),
    description:   description || null,
    category_slug: categorySlug,
    status:        status,
    magnitude:     null,                         // NOAA no suele dar magnitud
    latitude:      parseFloat(latitude.toFixed(7)),
    longitude:     parseFloat(longitude.toFixed(7)),
    location_name: props.areaDesc || null,
    started_at:    props.sent ? new Date(props.sent) : new Date(),
    ended_at:      props.expires ? new Date(props.expires) : null,
    raw_data: {
      severity:   props.severity,
      urgency:    props.urgency,
      certainty:  props.certainty,
      event:      props.event,
      headline:   props.headline,
      instruction: props.instruction
    }
  };
  return translateEvent(resultado); 
}

async function fetchNoaaAlerts({ limit = 100 } = {}) {
  // NOAA no soporta límite vía query param, así que traemos todas las activas graves
  const url = 'https://api.weather.gov/alerts/active?severity=Extreme,Severe';
  console.log('[NOAA] Consultando alertas meteorológicas...');
  
  try {
    const response = await axios.get(url, {
      timeout: 15000,
      headers: {
        'Accept': 'application/geo+json',
        'User-Agent': '(disaster-monitor-project, contact@aegiearth.io)'
      }
    });
    let features = response.data?.features || [];
    // Aplicar límite manualmente si se pidió
    if (limit && limit > 0 && features.length > limit) {
      features = features.slice(0, limit);
    }
    console.log(`[NOAA] ${features.length} alertas activas recibidas (limit=${limit})`);
    return features;
  } catch (error) {
    console.error('[NOAA] Error al conectar con la API');
    throw error;
  }
}
// ===================== FIN NOAA =====================

// -------------------------------------------------------
// Sincronizar y guardar en la DB
// -------------------------------------------------------
async function syncExternalEvents() {
  const startTime = Date.now();
  const result = {
    nasa: { fetched: 0, saved: 0, updated: 0, errors: 0 },
    usgs: { fetched: 0, saved: 0, updated: 0, errors: 0 },
    gdacs: { fetched: 0, saved: 0, updated: 0, errors: 0 },  
    noaa:  { fetched: 0, saved: 0, updated: 0, errors: 0 }   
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

  // --- GDACS ---
  try {
    const gdacsRaw = await fetchGdacs({ limit: 50 });
    result.gdacs.fetched = gdacsRaw.length;

    for (const raw of gdacsRaw) {
      try {
        const transformed = transformGdacsEvent(raw);
        if (!transformed) continue;

        const category_id = await getCategoryId(transformed.category_slug);
        const { category_slug, ...eventData } = transformed;
        eventData.category_id = category_id;

        const existing = await EventModel.findByExternalId(eventData.external_id);
        if (existing) {
          await EventModel.update(existing.id, { status: eventData.status, ended_at: eventData.ended_at });
          result.gdacs.updated++;
          await createAutoAlert(transformed, existing.id);
        } else {
          const saved = await EventModel.create(eventData);
          result.gdacs.saved++;
          await createAutoAlert(transformed, saved.id);
        }
      } catch (e) {
        result.gdacs.errors++;
        console.error('[GDACS] Error procesando evento:', e.message);
      }
    }
  } catch (err) {
    console.error('[GDACS] Error general:', err.message);
  }

  // --- NOAA (corregido) ---
  try {
    const noaaRaw = await fetchNoaaAlerts({ limit: 100 });
    result.noaa.fetched = noaaRaw.length;

    for (const raw of noaaRaw) {
      try {
        const transformed = transformNoaaEvent(raw);
        if (!transformed) continue;

        const category_id = await getCategoryId(transformed.category_slug);
        const { category_slug, ...eventData } = transformed;
        eventData.category_id = category_id;

        const existing = await EventModel.findByExternalId(eventData.external_id);
        if (existing) {
          await EventModel.update(existing.id, { status: eventData.status, ended_at: eventData.ended_at });
          result.noaa.updated++;
          await createAutoAlert(transformed, existing.id);
        } else {
          const saved = await EventModel.create(eventData);
          result.noaa.saved++;
          await createAutoAlert(transformed, saved.id);
        }
      } catch (e) {
        result.noaa.errors++;
        console.error('[NOAA] Error procesando evento:', e.message);
      }
    }
  } catch (err) {
    console.error('[NOAA] Error general:', err.message);
  }

  // Registrar en history
  const duration = Date.now() - startTime;

  try {
    for (const [source, r] of Object.entries(result)) {
      await pool.query(
        `INSERT INTO history (source, events_fetched, events_saved, events_updated, duration_ms)
         VALUES ($1,$2,$3,$4,$5)`,
        [source, r.fetched, r.saved, r.updated, duration]
      );
    }
  } catch (_) {}

  console.log(`[Sync] Completado en ${duration}ms.`,
    `NASA saved:${result.nasa.saved}`,
    `USGS saved:${result.usgs.saved}`,
    `GDACS saved:${result.gdacs.saved}`,
    `NOAA saved:${result.noaa.saved}`
  );

  return { result, duration_ms: duration };
}

module.exports = { syncExternalEvents, fetchNasaEonet, fetchUsgsEarthquakes };