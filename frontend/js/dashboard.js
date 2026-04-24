
// frontend/js/dashboard.js
// Lógica completa del dashboard: mapa, gráficas, CRUD, alertas, tiempo real

// =====================================================
// VARIABLES GLOBALES
// =====================================================
let realtimeInterval = null;
let lastEventIds     = new Set();
let isFirstLoad      = true;

let map         = null;
let mapBig      = null;
let markers     = [];
let markersBig  = [];

let chartCats   = null;
let chartTime   = null;
let chartSrc    = null;
let chartStatus = null;

let eventsPage  = 1;
let eventsTotal = 0;
let eventsLimit = 20;
let allEvents   = [];
let categories  = [];

const CATEGORY_ICONS = {
  earthquake: '♒︎',     // terremoto / volcán
  wildfire:   '🔥',     // incendio
  volcano:    '🌋',
  flood:      '🌊',     // inundación
  cyclone:    '🌪️', 
  hurricane:  '🌪️',     // huracán
  drought:    '☀️',     // sequía
  landslide:  '⛰️',    // deslizamiento
  tsunami:    '🌊',
  storm:      '⛈️',  
  storm:      '⚡',     // tormenta eléctrica
  rain:       '🌧️',    // lluvia intensa
  drought2:   '🏜️',
  default:    '⚠️'
};

// =====================================================
// INICIALIZACIÓN
// =====================================================
document.addEventListener('DOMContentLoaded', async () => {
  requireAuth();

  const user = API.getUser();
  if (user) {
    document.getElementById('user-name').textContent   = user.name;
    document.getElementById('user-role').textContent   = user.role;
    document.getElementById('user-avatar').textContent = user.name.charAt(0).toUpperCase();
  }

  initMap();

  await Promise.all([
    loadOverviewStats(),
    loadMapData(),
    loadRecentAlerts(),
    loadCategories()
  ]);

  // Iniciar tiempo real
  startRealtime();

  // Contador regresivo visual en el topbar
  let countdown = 30;
  setInterval(() => {
    countdown--;
    if (countdown <= 0) countdown = 30;
    const el = document.getElementById('countdown');
    if (el) {
      el.textContent = `${countdown}s`;
      el.style.color = countdown <= 5 ? '#f59e0b' : '#6b7280';
    }
  }, 1000);

  // Quitar overlay de carga
  const overlay = document.getElementById('loading-overlay');
  overlay.classList.add('fade-out');
  setTimeout(() => overlay.remove(), 400);
});

// =====================================================
// TIEMPO REAL — polling cada 30 segundos
// =====================================================
function startRealtime() {
  if (realtimeInterval) clearInterval(realtimeInterval);

  realtimeInterval = setInterval(async () => {
    console.log('[Realtime] Actualizando datos...');
    await loadMapData(map);
    if (mapBig) await loadMapData(mapBig);
    await loadOverviewStats();
    await loadRecentAlerts();
    updateLiveBadge();
  }, 30000);

  updateLiveBadge();
  console.log('[Realtime] Polling iniciado — cada 30 segundos');
}

function stopRealtime() {
  if (realtimeInterval) { clearInterval(realtimeInterval); realtimeInterval = null; }
}

function updateLiveBadge() {
  const badge = document.getElementById('live-badge');
  if (!badge) return;
  badge.style.display = 'inline-flex';
  badge.style.opacity = '0.4';
  setTimeout(() => { badge.style.opacity = '1'; }, 300);
}

function getActiveMapTheme() {
  return document.body.classList.contains('light-mode') ? 'light' : 'dark';
}

function createBaseTileLayers() {
  return {
    dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '©OSM ©CARTO', subdomains: 'abcd', maxZoom: 19
    }),
    light: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '©OSM ©CARTO', subdomains: 'abcd', maxZoom: 19
    }),
    satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: '©Esri ©NASA ©USGS', maxZoom: 19
    }),
    topo: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png', {
      attribution: '©OSM ©CARTO', subdomains: 'abcd', maxZoom: 19
    })
  };
}

function updateMapTheme() {
  const theme = getActiveMapTheme();
  [map, mapBig].forEach(mapInstance => {
    if (!mapInstance || !mapInstance._baseLayers) return;

    const activeEntry = Object.entries(mapInstance._baseLayers).find(([, layer]) => mapInstance.hasLayer(layer));
    const activeKey = activeEntry ? activeEntry[0] : null;

    if (activeKey === '🛰️ Satélite' || activeKey === '🗺️ Sin etiquetas') {
      return; // no cambiar si el usuario está usando una capa temática independiente
    }

    Object.values(mapInstance._baseLayers).forEach(layer => {
      if (mapInstance.hasLayer(layer)) {
        mapInstance.removeLayer(layer);
      }
    });

    const defaultLayer = theme === 'light' ? mapInstance._baseLayers['☀️ Claro'] : mapInstance._baseLayers['🌑 Oscuro'];
    if (defaultLayer) defaultLayer.addTo(mapInstance);
  });
}

window.updateMapTheme = updateMapTheme;

// =====================================================
// MAPA LEAFLET
// =====================================================
function initMap() {
  map = L.map('map', {
    zoomControl: true,
    scrollWheelZoom: true,
    doubleClickZoom: true,
    dragging: true,
    minZoom: 2,
    maxZoom: 18,
    worldCopyJump: true
  }).setView([20, 0], 2);

  addTileLayer(map);
  addMapControls(map, 'mini');
}

function initMapBig() {
  if (mapBig) return;
  mapBig = L.map('map-big', {
    zoomControl: true,
    scrollWheelZoom: true,
    doubleClickZoom: true,
    dragging: true,
    minZoom: 2,
    maxZoom: 18,
    worldCopyJump: true
  }).setView([20, 0], 2);

  addTileLayer(mapBig);
  addMapControls(mapBig, 'big');
  mapBig.zoomControl.remove();
  L.control.zoom({ position: 'bottomright' }).addTo(mapBig);
  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(mapBig);
}

function addTileLayer(mapInstance) {
  const baseLayers = createBaseTileLayers();
  mapInstance._baseLayers = {
    '🌑 Oscuro': baseLayers.dark,
    '☀️ Claro': baseLayers.light,
    '🛰️ Satélite': baseLayers.satellite,
    '🗺️ Sin etiquetas': baseLayers.topo
  };

  const theme = getActiveMapTheme();
  const initialLayer = theme === 'light' ? baseLayers.light : baseLayers.dark;
  initialLayer.addTo(mapInstance);

  if (mapInstance._tileControl) {
    mapInstance._tileControl.remove();
  }

  mapInstance._tileControl = L.control.layers(
    mapInstance._baseLayers,
    {},
    { position: 'topright', collapsed: true }
  ).addTo(mapInstance);
}

function addMapControls(mapInstance, type) {
  if (type !== 'big') return;
  const resetBtn = L.control({ position: 'bottomright' });
  resetBtn.onAdd = () => {
    const btn = L.DomUtil.create('button', '');
    btn.innerHTML = '🌍';
    btn.title = 'Ver mundo completo';
    btn.style.cssText = `background:#1f2937;border:1px solid #374151;color:white;
      padding:6px 10px;border-radius:6px;cursor:pointer;font-size:16px;
      margin-bottom:4px;display:block;`;
    btn.onclick = () => mapInstance.flyTo([20, 0], 2, { duration: 1.5 });
    L.DomEvent.disableClickPropagation(btn);
    return btn;
  };
  resetBtn.addTo(mapInstance);
}

function createMarkerIcon(event) {
  const emoji = CATEGORY_ICONS[event.category_slug] || CATEGORY_ICONS.default;
  const color = event.color || (event.category_slug === 'wildfire' ? '#f97316' :
                                event.category_slug === 'flood' ? '#3b82f6' :
                                event.category_slug === 'earthquake' ? '#ef4444' : '#a855f7');
  const mag = parseFloat(event.magnitude) || 0;
  const size = mag >= 7 ? 46 : mag >= 6 ? 40 : mag >= 5 ? 34 : 28;
  const glowIntensity = mag >= 6 ? '0 0 12px' : '0 0 6px';
  
  return L.divIcon({
    html: `
      <div style="position:relative;width:${size}px;height:${size}px;">
        <div style="position:absolute;inset:0;background:${color}20;border:2px solid ${color};
          border-radius:50%;display:flex;align-items:center;justify-content:center;
          font-size:${Math.round(size * 0.5)}px;
          box-shadow:${glowIntensity} ${color}80, 0 2px 8px rgba(0,0,0,.5);
          backdrop-filter:blur(2px);transition:all 0.2s ease;cursor:pointer;">
          ${emoji}
        </div>
        ${mag >= 5 ? `<div style="position:absolute;inset:-6px;border:1.5px solid ${color};
          border-radius:50%;animation:markerPulse 1.5s ease-out infinite;opacity:0.6;"></div>` : ''}
        ${event.category_slug === 'wildfire' ? 
          `<div style="position:absolute;bottom:-4px;right:-4px;font-size:14px;filter:drop-shadow(0 0 2px #f97316);">🔥</div>` : ''}
        ${event.category_slug === 'storm' ? 
          `<div style="position:absolute;top:-6px;right:-6px;font-size:14px;">⚡</div>` : ''}
      </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    className: 'custom-disaster-marker'
  });
}

// =====================================================
// CARGA DE MARCADORES — con detección de nuevos eventos
// =====================================================
async function loadMapData(activeMapInstance = null) {
  try {
    const data = await API.get('/history/stats/map-data');
    const targetMap = activeMapInstance || map;
    if (!targetMap) return;

    const isBig = targetMap === mapBig;
    const targetMarkers = isBig ? markersBig : markers;
    targetMarkers.forEach(m => targetMap.removeLayer(m));
    targetMarkers.length = 0;

    // Detectar eventos nuevos (solo después de la primera carga)
    if (!isFirstLoad) {
      const newEvents = data.filter(e => !lastEventIds.has(e.id));
      if (newEvents.length > 0) {
        showToast(`🆕 ${newEvents.length} nuevo${newEvents.length > 1 ? 's' : ''} evento${newEvents.length > 1 ? 's' : ''} detectado${newEvents.length > 1 ? 's' : ''}`, 'info', 5000);
        // Hacer zoom al primer evento nuevo si el mapa está visible
        if (!document.getElementById('sec-map').classList.contains('hidden') && mapBig) {
          const e = newEvents[0];
          mapBig.flyTo([e.latitude, e.longitude], 5, { duration: 2 });
        }
      }
    }

    // Actualizar set de IDs conocidos
    lastEventIds = new Set(data.map(e => e.id));
    if (isFirstLoad) isFirstLoad = false;

    let count = 0;
    data.forEach(event => {
      if (event.latitude == null || event.longitude == null) return;

      const marker = L.marker([event.latitude, event.longitude], {
        icon: createMarkerIcon(event),
        title: event.title
      });

      const mag    = event.magnitude != null ? `<div style="margin-top:6px"><span style="background:#ef444422;color:#fca5a5;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700">M ${event.magnitude}</span></div>` : '';
      const date   = new Date(event.started_at).toLocaleDateString('es-MX', { day:'2-digit', month:'short', year:'numeric' });
      const status = { open:'#22c55e', monitoring:'#3b82f6', closed:'#6b7280' }[event.status] || '#6b7280';
      
      // Traducción de fuente y estado para el popup
      const sourceMap = {
        nasa_eonet: i18n.t('map.popup.source.nasa_eonet'),
        usgs:       i18n.t('map.popup.source.usgs'),
        gdacs:      i18n.t('map.popup.source.gdacs'),
        noaa:       i18n.t('map.popup.source.noaa'),
        manual:     i18n.t('map.popup.source.manual')
      };
      const sourceText = sourceMap[event.source] || event.source;
      
      const statusMap = {
        open:       i18n.t('map.popup.status.open'),
        closed:     i18n.t('map.popup.status.closed'),
        monitoring: i18n.t('map.popup.status.monitoring')
      };
      const statusText = statusMap[event.status] || event.status;

      marker.bindPopup(`
        <div style="font-family:system-ui;min-width:220px;max-width:300px;padding:4px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
            <span style="font-size:20px">${CATEGORY_ICONS[event.category_slug] || '⚠️'}</span>
            <div>
              <div style="font-weight:700;font-size:14px;line-height:1.3">${event.title}</div>
              <div style="font-size:11px;color:#9ca3af;margin-top:2px">${event.category || 'Desastre natural'}</div>
            </div>
          </div>
          ${mag}
          ${event.location_name ? `<div style="font-size:12px;color:#d1d5db;margin-top:6px">📍 ${event.location_name}</div>` : ''}
          <div style="font-size:11px;color:#9ca3af;margin-top:6px">🕐 ${date}</div>
          <div style="font-size:11px;color:#9ca3af;margin-top:4px">${sourceText}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;padding-top:8px;border-top:1px solid #374151">
            <span style="background:${status}22;color:${status};padding:2px 10px;border-radius:999px;font-size:11px;font-weight:600">${statusText}</span>
            <span style="font-size:11px;color:#6b7280">${Number(event.latitude).toFixed(3)}, ${Number(event.longitude).toFixed(3)}</span>
          </div>
        </div>`,
        { maxWidth: 320, className: 'custom-popup' }
      );

      marker.on('mouseover', function() { this.openPopup(); });
      marker.addTo(targetMap);
      targetMarkers.push(marker);
      count++;
    });

    // Actualizar timestamp en el topbar
    const now = new Date().toLocaleTimeString('es-MX', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
    document.getElementById('last-sync').textContent = `Última sync: ${now}`;
    console.log(`[Mapa] ✅ ${count} marcadores · ${now}`);

  } catch (err) {
    console.error('[loadMapData] Error:', err);
  }
}
// =====================================================
// NOTIFICACIONES PUSH
// =====================================================
async function requestNotifications() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      showToast('🔔 Notificaciones activadas', 'success');
    }
  }
}

function notifyIfCritical(newEvents) {
  if (Notification.permission !== 'granted') return;

  newEvents.forEach(event => {
    const mag = parseFloat(event.magnitude) || 0;
    const isCritical = mag >= 6 ||
      event.category_slug === 'volcano' ||
      event.category_slug === 'tsunami' ||
      event.category_slug === 'hurricane';

    if (!isCritical) return;

    const emoji = CATEGORY_ICONS[event.category_slug] || '⚠️';
    new Notification(`${emoji} Aegiearth — Evento crítico`, {
      body: `${event.title}${event.location_name ? '\n📍 ' + event.location_name : ''}${mag ? '\nMagnitud: ' + mag : ''}`,
      tag:  event.id,  // evita duplicados del mismo evento
      requireInteraction: mag >= 7  // no se cierra sola si M7+
    });
  });
}

function getStatusColor(status) {
  return { open:'#16a34a', monitoring:'#2563eb', closed:'#4b5563' }[status] || '#4b5563';
}

// =====================================================
// ESTADÍSTICAS GENERALES
// =====================================================
async function loadOverviewStats() {
  try {
    const stats = await API.get('/history/stats/overview');

    document.getElementById('stat-total').textContent      = stats.total_events;
    document.getElementById('stat-alerts').textContent     = stats.unread_alerts;

    const earthquakes = stats.events_by_category.find(c => c.slug === 'earthquake');
    const fires       = stats.events_by_category.find(c => c.slug === 'wildfire');
    document.getElementById('stat-earthquakes').textContent = earthquakes?.total || 0;
    document.getElementById('stat-fires').textContent       = fires?.total       || 0;

    if (stats.unread_alerts > 0) {
      const badge = document.getElementById('alert-badge');
      if (badge) { badge.textContent = stats.unread_alerts; badge.classList.remove('hidden'); }
    }

    renderCategoryChart(stats.events_by_category);
    renderSourceChart(stats.events_by_source);
    renderStatusChart(stats.events_by_status);
    renderTimelineChart(stats.timeline_30_days);
  } catch (err) {
    console.error('[loadOverviewStats]', err);
  }
}

// =====================================================
// GRÁFICAS (Chart.js)
// =====================================================
Chart.defaults.color       = '#9ca3af';
Chart.defaults.borderColor = '#374151';

function renderCategoryChart(data) {
  const ctx = document.getElementById('chart-categories');
  if (!ctx) return;
  if (chartCats) chartCats.destroy();
  chartCats = new Chart(ctx, {
    type: 'bar',
    data: {
      labels:   data.map(d => d.name),
      datasets: [{
        label: 'Eventos', data: data.map(d => d.total),
        backgroundColor: data.map(d => (d.color || '#dc2626') + '99'),
        borderColor:     data.map(d => d.color || '#dc2626'),
        borderWidth: 1, borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { grid: { color: '#1f2937' }, ticks: { stepSize: 1 } },
        x: { grid: { display: false } }
      }
    }
  });
}

function renderSourceChart(data) {
  const ctx = document.getElementById('chart-source');
  if (!ctx) return;
  if (chartSrc) chartSrc.destroy();
  chartSrc = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels:   data.map(d => d.source),
      datasets: [{ data: data.map(d => d.total), backgroundColor: ['#3b82f6','#f59e0b','#6b7280'], borderWidth: 0 }]
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });
}

function renderStatusChart(data) {
  const ctx = document.getElementById('chart-status');
  if (!ctx) return;
  if (chartStatus) chartStatus.destroy();
  const colors = { open:'#22c55e', monitoring:'#3b82f6', closed:'#6b7280' };
  chartStatus = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels:   data.map(d => d.status),
      datasets: [{ data: data.map(d => d.total), backgroundColor: data.map(d => colors[d.status] || '#6b7280'), borderWidth: 0 }]
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });
}

function renderTimelineChart(data) {
  const ctx = document.getElementById('chart-timeline');
  if (!ctx) return;
  if (chartTime) chartTime.destroy();
  chartTime = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(d => d.day),
      datasets: [{
        label: 'Eventos por día', data: data.map(d => d.total),
        borderColor: '#dc2626', backgroundColor: '#dc262622',
        tension: 0.3, fill: true, pointBackgroundColor: '#dc2626', pointRadius: 4
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { grid: { color: '#1f2937' }, min: 0 },
        x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } }
      }
    }
  });
}

// =====================================================
// ALERTAS
// =====================================================
async function loadRecentAlerts() {
  try {
    const result = await API.get('/alerts?limit=5&is_read=false');
    const list   = document.getElementById('recent-alerts-list');
    if (!list) return;
    if (!result.data?.length) {
      list.innerHTML = '<p style="color:#6b7280;text-align:center;padding:20px">Sin alertas pendientes ✅</p>';
      return;
    }
    list.innerHTML = result.data.map(a => `
      <div style="display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid #1f2937">
        <span class="badge badge-${a.level}" style="flex-shrink:0;margin-top:2px">${a.level.toUpperCase()}</span>
        <div style="flex:1;min-width:0">
          <div style="font-size:14px;font-weight:500">${a.title}</div>
          <div style="font-size:12px;color:#9ca3af;margin-top:2px">${a.message.slice(0,120)}${a.message.length>120?'...':''}</div>
          <div style="font-size:11px;color:#4b5563;margin-top:4px">${new Date(a.created_at).toLocaleString('es-MX')}</div>
        </div>
        <button class="btn btn-sm btn-secondary" onclick="markAlertRead('${a.id}')">${i18n.t('alerts.markread')}</button>
      </div>`).join('');
  } catch (err) {
    console.error('[loadRecentAlerts]', err);
  }
}

async function loadAllAlerts() {
  try {
    const result = await API.get('/alerts?limit=50');
    const list   = document.getElementById('alerts-list');
    if (!list) return;
    if (!result.data?.length) {
      list.innerHTML = '<p style="color:#6b7280;text-align:center;padding:40px">No hay alertas registradas</p>';
      return;
    }
    list.innerHTML = result.data.map(a => `
      <div style="display:flex;align-items:flex-start;gap:12px;padding:14px 0;border-bottom:1px solid #1f2937;opacity:${a.is_read?'0.5':'1'}">
        <span class="badge badge-${a.level}" style="flex-shrink:0;margin-top:2px">${a.level.toUpperCase()}</span>
        <div style="flex:1">
          <div style="font-weight:500">${a.title}</div>
          <div style="font-size:13px;color:#9ca3af;margin-top:3px">${a.message}</div>
          ${a.event_title ? `<div style="font-size:12px;color:#4b5563;margin-top:4px">Evento: ${a.event_title}</div>` : ''}
          <div style="font-size:11px;color:#4b5563;margin-top:4px">${new Date(a.created_at).toLocaleString('es-MX')}</div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          ${!a.is_read
            ? `<button class="btn btn-sm btn-secondary" onclick="markAlertRead('${a.id}')">${i18n.t('alerts.markread')}</button>`
            : `<span style="font-size:12px;color:#4b5563">${i18n.t('alerts.read')}</span>`}
          <button class="btn btn-sm btn-danger" onclick="deleteAlert('${a.id}')">${i18n.t('alerts.delete')}</button>
        </div>
      </div>`).join('');
  } catch (err) {
    console.error('[loadAllAlerts]', err);
  }
}

async function markAlertRead(id) {
  try {
    await API.patch(`/alerts/${id}/read`);
    showToast(i18n.t('alerts.marked_read'), 'success');
    loadRecentAlerts();
    if (!document.getElementById('sec-alerts').classList.contains('hidden')) loadAllAlerts();
    loadOverviewStats();
  } catch (err) { showToast(err.message, 'error'); }
}

async function markAllAlertsRead() {
  try {
    const r = await API.patch('/alerts/mark-all-read');
    showToast(i18n.t('alerts.all_read'), 'success');
    loadAllAlerts();
    loadOverviewStats();
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteAlert(id) {
  if (!confirm(i18n.t('alerts.confirm_delete'))) return;
  try {
    await API.del(`/alerts/${id}`);
    showToast(i18n.t('alerts.deleted'), 'success');
    loadAllAlerts();
  } catch (err) { showToast(err.message, 'error'); }
}

function openAlertModal() {
  loadEventsForSelect();
  document.getElementById('alert-modal').classList.remove('hidden');
}

async function loadEventsForSelect() {
  try {
    const r = await API.get('/events?limit=50&status=open');
    const sel = document.getElementById('a-event');
    sel.innerHTML = '<option value="">Ninguno</option>' +
      r.data.map(e => `<option value="${e.id}">${e.title.slice(0,60)}</option>`).join('');
  } catch (_) {}
}

async function saveAlert(e) {
  e.preventDefault();
  try {
    await API.post('/alerts', {
      title:    document.getElementById('a-title').value,
      message:  document.getElementById('a-message').value,
      level:    document.getElementById('a-level').value,
      event_id: document.getElementById('a-event').value || null
    });
    showToast(i18n.t('alerts.created'), 'success');
    document.getElementById('alert-modal').classList.add('hidden');
    e.target.reset();
    loadAllAlerts();
    loadOverviewStats();
  } catch (err) { showToast(err.message, 'error'); }
}

// =====================================================
// CRUD EVENTOS
// =====================================================
async function loadCategories() {
  try {
    categories = await API.get('/categories');
    const sel = document.getElementById('f-category');
    if (sel) {
      sel.innerHTML = '<option value="">Sin categoría</option>' +
        categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
    }
  } catch (_) {}
}

async function loadEvents() {
  try {
    const search = document.getElementById('search-events')?.value || '';
    const r = await API.get(`/events?page=${eventsPage}&limit=${eventsLimit}${search ? '&search='+encodeURIComponent(search) : ''}`);
    eventsTotal = r.total;
    allEvents   = r.data;

    const tbody = document.getElementById('events-tbody');
    if (!r.data.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#6b7280;padding:40px">No hay eventos</td></tr>';
      return;
    }

    tbody.innerHTML = r.data.map(ev => `
      <tr>
        <td style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${ev.title}">${ev.title}</td>
        <td>${ev.category_name
          ? `<span style="background:${ev.category_color}22;color:${ev.category_color};padding:2px 8px;border-radius:999px;font-size:11px">${ev.category_name}</span>`
          : '<span style="color:#4b5563">—</span>'}</td>
        <td><span style="font-size:12px;color:#9ca3af">${ev.source}</span></td>
        <td><span class="badge badge-${ev.status}">${ev.status}</span></td>
        <td>${ev.magnitude != null ? ev.magnitude : '—'}</td>
        <td style="font-size:12px;color:#9ca3af">${new Date(ev.started_at).toLocaleDateString('es-MX')}</td>
        <td>
          <div style="display:flex;gap:6px">
            <button class="btn btn-sm btn-secondary" onclick="openEventModal(${JSON.stringify(ev).replace(/"/g,'&quot;')})">${i18n.t('events.edit')}</button>
            <button class="btn btn-sm btn-danger" onclick="deleteEvent('${ev.id}')">${i18n.t('events.delete')}</button>
          </div>
         </td>
       `).join('');

    const inicio = (eventsPage-1)*eventsLimit+1;
    const fin = Math.min(eventsPage*eventsLimit, eventsTotal);
    document.getElementById('events-total-label').textContent =
      `${i18n.t('events.showing')} ${inicio}–${fin} ${i18n.t('events.of')} ${eventsTotal}`;
    document.getElementById('btn-prev').disabled = eventsPage === 1;
    document.getElementById('btn-next').disabled = eventsPage * eventsLimit >= eventsTotal;
  } catch (err) {
    console.error('[loadEvents]', err);
  }
}

function changePage(dir) {
  eventsPage = Math.max(1, eventsPage + dir);
  loadEvents();
}

let filterTimer = null;
function filterEvents() {
  clearTimeout(filterTimer);
  filterTimer = setTimeout(() => { eventsPage = 1; loadEvents(); }, 300);
}

function openEventModal(event = null) {
  document.getElementById('modal-event-title').textContent = event ? 'Editar evento' : 'Nuevo evento';
  document.getElementById('event-id').value          = event?.id            || '';
  document.getElementById('f-title').value           = event?.title         || '';
  document.getElementById('f-lat').value             = event?.latitude      || '';
  document.getElementById('f-lng').value             = event?.longitude     || '';
  document.getElementById('f-magnitude').value       = event?.magnitude     || '';
  document.getElementById('f-location').value        = event?.location_name || '';
  document.getElementById('f-description').value     = event?.description   || '';
  document.getElementById('f-status').value          = event?.status        || 'open';
  document.getElementById('f-category').value        = event?.category_id   || '';
  document.getElementById('event-modal').classList.remove('hidden');
}

function closeEventModal() {
  document.getElementById('event-modal').classList.add('hidden');
  document.getElementById('event-form').reset();
}

async function saveEvent(e) {
  e.preventDefault();
  const id = document.getElementById('event-id').value;
  const payload = {
    title:         document.getElementById('f-title').value,
    latitude:      parseFloat(document.getElementById('f-lat').value),
    longitude:     parseFloat(document.getElementById('f-lng').value),
    magnitude:     document.getElementById('f-magnitude').value ? parseFloat(document.getElementById('f-magnitude').value) : null,
    location_name: document.getElementById('f-location').value    || null,
    description:   document.getElementById('f-description').value || null,
    status:        document.getElementById('f-status').value,
    category_id:   document.getElementById('f-category').value    || null
  };
  try {
    if (id) { await API.put(`/events/${id}`, payload);         showToast(i18n.t('events.updated'), 'success'); }
    else    { await API.post('/events', { ...payload, source: 'manual' }); showToast(i18n.t('events.created'), 'success'); }
    closeEventModal();
    loadEvents();
    loadMapData();
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteEvent(id) {
  if (!confirm(i18n.t('events.confirm_delete'))) return;
  try {
    await API.del(`/events/${id}`);
    showToast(i18n.t('events.deleted'), 'success');
    loadEvents();
    loadMapData();
  } catch (err) { showToast(err.message, 'error'); }
}

// =====================================================
// LÍNEA DE TIEMPO
// =====================================================
async function loadTimeline(days = 30) {
  try {
    const data  = await API.get(`/history/stats/timeline?days=${days}`);
    const track = document.getElementById('timeline-track');
    if (!data.length) { track.innerHTML = '<p style="color:#6b7280">No hay eventos en este rango</p>'; return; }

    track.innerHTML = data.map(ev => `
      <div class="timeline-item" onclick="flyToEvent(${ev.latitude},${ev.longitude},'${ev.title.replace(/'/g,"\\'")}')">
        <div style="display:flex;align-items:center">
          <span class="timeline-dot" style="background:${ev.color||'#dc2626'}"></span>
          <span style="font-size:11px;font-weight:500;color:${ev.color||'#dc2626'}">${ev.category||'Desastre'}</span>
        </div>
        <div class="timeline-title">${ev.title.slice(0,80)}</div>
        ${ev.magnitude ? `<div style="font-size:12px;color:#9ca3af;margin-top:2px">M ${ev.magnitude}</div>` : ''}
        <div class="timeline-date">${new Date(ev.started_at).toLocaleDateString('es-MX',{day:'2-digit',month:'short'})}</div>
      </div>`).join('');

    const byDay = {};
    data.forEach(ev => { const d = ev.started_at.split('T')[0]; byDay[d] = (byDay[d]||0)+1; });
    const dLabels = Object.keys(byDay).sort();
    const dValues = dLabels.map(d => byDay[d]);
    const ctxTime = document.getElementById('chart-timeline');
    if (ctxTime) {
      if (chartTime) chartTime.destroy();
      chartTime = new Chart(ctxTime, {
        type: 'bar',
        data: { labels: dLabels, datasets: [{ label:'Eventos', data: dValues, backgroundColor:'#dc262666', borderColor:'#dc2626', borderWidth:1, borderRadius:4 }] },
        options: { responsive:true, plugins:{legend:{display:false}}, scales:{ y:{grid:{color:'#1f2937'},min:0}, x:{grid:{display:false},ticks:{maxTicksLimit:12}} } }
      });
    }
  } catch (err) { console.error('[loadTimeline]', err); }
}

function flyToEvent(lat, lng, title) {
  showSection('map');
  setTimeout(() => {
    if (mapBig) mapBig.flyTo([lat, lng], 6, { duration: 1.5 });
    showToast(`📍 ${title}`, 'info', 3000);
  }, 300);
}

// =====================================================
// HISTORIAL
// =====================================================
async function loadHistory() {
  try {
    const data  = await API.get('/history?limit=30');
    const tbody = document.getElementById('history-tbody');
    if (!data.length) { tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#6b7280;padding:30px">Sin historial</td></tr>'; return; }
    tbody.innerHTML = data.map(h => `
      <tr>
        <td>${h.source}</td><td>${h.events_fetched}</td>
        <td style="color:#22c55e">${h.events_saved}</td>
        <td style="color:#3b82f6">${h.events_updated}</td>
        <td>${h.duration_ms}ms</td>
        <td style="font-size:12px;color:#6b7280">${new Date(h.synced_at).toLocaleString('es-MX')}</td>
       </tr>`).join('');
  } catch (err) { console.error('[loadHistory]', err); }
}

// =====================================================
// SINCRONIZACIÓN MANUAL
// =====================================================
async function syncNow() {
  const icon = document.getElementById('sync-icon');
  if (icon) icon.style.animation = 'spin 0.6s linear infinite';
  showToast(i18n.t('toast.sync_start'), 'info', 5000);
  try {
    await API.post('/events/sync', {});
    setTimeout(async () => {
      if (icon) icon.style.animation = '';
      await loadMapData(map);
      if (mapBig) await loadMapData(mapBig);
      await loadOverviewStats();
      if (!document.getElementById('sec-events').classList.contains('hidden')) loadEvents();
      showToast(i18n.t('toast.sync_complete'), 'success');
    }, 4000);
  } catch (err) {
    if (icon) icon.style.animation = '';
    showToast(err.message, 'error');
  }
}
// Añadir estilos dinámicos para la animación del marcador
if (!document.querySelector('#marker-pulse-style')) {
  const style = document.createElement('style');
  style.id = 'marker-pulse-style';
  style.textContent = `
    @keyframes markerPulse {
      0% { transform: scale(0.8); opacity: 0.8; }
      100% { transform: scale(1.4); opacity: 0; }
    }
    .custom-disaster-marker div:hover {
      transform: scale(1.1);
      transition: transform 0.2s ease;
    }
  `;
  document.head.appendChild(style);
}

// =====================================================
// NAVEGACIÓN
// =====================================================
const SECTIONS = {
  dashboard: { el:'sec-dashboard', title:'Dashboard',        sub:'Resumen en tiempo real' },
  map:       { el:'sec-map',       title:'Mapa interactivo', sub:'Eventos activos en el mundo' },
  events:    { el:'sec-events',    title:'Eventos',          sub:'Gestión completa de eventos' },
  alerts:    { el:'sec-alerts',    title:'Alertas',          sub:'Sistema de alertas' },
  timeline:  { el:'sec-timeline',  title:'Línea de tiempo',  sub:'Eventos por período' },
  stats:     { el:'sec-stats',     title:'Estadísticas',     sub:'Análisis y reportes' }
};

function showSection(name) {
  // Ocultar todas las secciones
  Object.values(SECTIONS).forEach(s => document.getElementById(s.el)?.classList.add('hidden'));
  const sec = SECTIONS[name];
  document.getElementById(sec.el)?.classList.remove('hidden');
  
  // Actualizar título y subtítulo con traducción
  const titleKey = name === 'dashboard' ? 'dash.title' :
                   name === 'map'       ? 'map.title' :
                   name === 'events'    ? 'events.title' :
                   name === 'alerts'    ? 'alerts.title' :
                   name === 'timeline'  ? 'timeline.title' :
                   name === 'stats'     ? 'stats.title' : name;
  const subKey   = name === 'dashboard' ? 'dash.sub' :
                   name === 'map'       ? 'dash.map.title' :
                   name === 'events'    ? 'events.sub' :
                   name === 'alerts'    ? 'alerts.sub' :
                   name === 'timeline'  ? 'timeline.sub' :
                   name === 'stats'     ? 'stats.sub' : name;
  
  document.getElementById('section-title').textContent = i18n.t(titleKey) || sec.title;
  document.getElementById('section-sub').textContent   = i18n.t(subKey)   || sec.sub;
  
  // Resaltar botón activo en el sidebar
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  if (event && event.currentTarget) event.currentTarget.classList.add('active');

  // Acciones específicas por sección
  if (name === 'map') {
    initMapBig();
    setTimeout(() => { mapBig.invalidateSize(); loadMapData(mapBig); }, 100);
  }
  if (name === 'events')   { loadEvents(); loadCategories(); }
  if (name === 'alerts')     loadAllAlerts();
  if (name === 'timeline')   loadTimeline(30);
  if (name === 'stats')      loadHistory();
}

// Escuchar cambios de idioma y recargar la vista activa
window.addEventListener('languageChanged', () => {
  // Recargar la sección activa
  const activeSection = Object.keys(SECTIONS).find(k =>
    !document.getElementById(SECTIONS[k].el)?.classList.contains('hidden')
  );
  if (activeSection) showSection(activeSection);
  
  // Actualizar título y subtítulo del topbar (ya se hace dentro de showSection)
  // Además, refrescar contenido dinámico que depende de traducciones
  loadEvents();        // recarga tabla con botones traducidos
  loadAllAlerts();     // recarga alertas con textos traducidos
  loadRecentAlerts();  // recarga alertas recientes
  loadMapData();       // recarga popups con textos traducidos
  if (mapBig) loadMapData(mapBig);
  loadOverviewStats(); // recarga gráficas (no necesitan traducción, pero por consistencia)
});
