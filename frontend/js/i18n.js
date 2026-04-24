// frontend/js/i18n.js
// Sistema de internacionalización para Aegiearth
// Soporta: Español (es) e Inglés (en)

const LANG_KEY = 'aegiearth-lang';

// ═══════════════════════════════════════════════════
// DICCIONARIOS COMPLETOS ES / EN
// ═══════════════════════════════════════════════════
const TRANSLATIONS = {

  es: {
    // ── Navegación ──────────────────────────────────
    'nav.dashboard':    'Dashboard',
    'nav.map':          'Mapa global',
    'nav.events':       'Eventos',
    'nav.alerts':       'Alertas',
    'nav.timeline':     'Línea de tiempo',
    'nav.stats':        'Estadísticas',
    'nav.logout':       'Cerrar sesión',

    // ── Topbar ──────────────────────────────────────
    'topbar.live':      'EN VIVO',
    'topbar.sync':      'Sincronizar',
    'topbar.syncing':   'Sincronizando...',
    'topbar.synced':    'Sincronización completada',
    'topbar.lastsync':  'Última sync:',
    'topbar.lang':      'ES',
    'topbar.theme.dark':  'Oscuro',
    'topbar.theme.light': 'Claro',

    // ── Dashboard ───────────────────────────────────
    'dash.title':             'Dashboard',
    'dash.sub':               'Resumen en tiempo real',
    'dash.stat.events':       'Eventos activos',
    'dash.stat.alerts':       'Alertas sin leer',
    'dash.stat.earthquakes':  'Terremotos USGS',
    'dash.stat.fires':        'Incendios NASA',
    'dash.map.title':         'Mapa de eventos activos',
    'dash.map.expand':        'Expandir',
    'dash.chart.categories':  'Eventos por categoría',
    'dash.alerts.title':      'Alertas recientes',
    'dash.alerts.viewall':    'Ver todas',
    'dash.alerts.empty':      'Sin alertas pendientes ✅',

    // ── Mapa ────────────────────────────────────────
    'map.title':        'Mapa interactivo mundial',
    'map.heatmap':      'Mapa de calor',
    'map.showall':      'Mostrar todos',
    'map.filter.label': 'Filtrar por tipo',
    'map.layers.dark':  '🌑 Oscuro',
    'map.layers.light': '☀️ Claro',
    'map.layers.sat':   '🛰️ Satélite',
    'map.layers.topo':  '🗺️ Sin etiquetas',
    'map.popup.source.nasa_eonet': '🛸 NASA EONET',
    'map.popup.source.usgs':       '🔬 USGS',
    'map.popup.source.gdacs':      '🌐 GDACS / ONU',
    'map.popup.source.noaa':       '⛅ NOAA',
    'map.popup.source.manual':     '✏️ Manual',
    'map.popup.status.open':       'ABIERTO',
    'map.popup.status.closed':     'CERRADO',
    'map.popup.status.monitoring': 'MONITOREO',

    // ── Eventos ─────────────────────────────────────
    'events.title':         'Gestión de eventos',
    'events.sub':           'Gestión completa de eventos',
    'events.search':        'Buscar eventos...',
    'events.new':           'Nuevo evento',
    'events.export':        'Exportar CSV',
    'events.col.title':     'Título',
    'events.col.category':  'Categoría',
    'events.col.source':    'Fuente',
    'events.col.status':    'Estado',
    'events.col.magnitude': 'Magnitud',
    'events.col.date':      'Fecha',
    'events.col.actions':   'Acciones',
    'events.edit':          'Editar',
    'events.delete':        'Eliminar',
    'events.loading':       'Cargando eventos...',
    'events.empty':         'No hay eventos registrados',
    'events.prev':          '← Anterior',
    'events.next':          'Siguiente →',
    'events.showing':       'Mostrando',
    'events.of':            'de',
    'events.deleted':       'Evento eliminado',
    'events.updated':       'Evento actualizado',
    'events.created':       'Evento creado',
    'events.confirm_delete':'¿Eliminar este evento?',

    // ── Fuentes ─────────────────────────────────────
    'source.nasa_eonet': 'NASA EONET',
    'source.usgs':       'USGS',
    'source.gdacs':      'GDACS / ONU',
    'source.noaa':       'NOAA',
    'source.manual':     'Manual',

    // ── Estados ─────────────────────────────────────
    'status.open':       'Abierto',
    'status.closed':     'Cerrado',
    'status.monitoring': 'Monitoreo',

    // ── Modal de evento ──────────────────────────────
    'modal.event.new':         'Nuevo evento',
    'modal.event.edit':        'Editar evento',
    'modal.event.title':       'Título *',
    'modal.event.title.ph':    'Ej: M 5.2 — Costa de Japón',
    'modal.event.lat':         'Latitud *',
    'modal.event.lng':         'Longitud *',
    'modal.event.category':    'Categoría',
    'modal.event.no_category': 'Sin categoría',
    'modal.event.status':      'Estado',
    'modal.event.magnitude':   'Magnitud',
    'modal.event.magnitude.ph':'Solo para sismos',
    'modal.event.location':    'Ubicación',
    'modal.event.location.ph': 'Ej: Guerrero, México',
    'modal.event.description': 'Descripción',
    'modal.event.save':        'Guardar evento',
    'modal.event.cancel':      'Cancelar',

    // ── Alertas ─────────────────────────────────────
    'alerts.title':         'Sistema de alertas',
    'alerts.sub':           'Sistema de alertas',
    'alerts.markallread':   'Marcar todo leído',
    'alerts.new':           'Nueva alerta',
    'alerts.markread':      '✓ Leída',
    'alerts.read':          'Leída',
    'alerts.delete':        '✕',
    'alerts.loading':       'Cargando alertas...',
    'alerts.empty':         'No hay alertas registradas',
    'alerts.marked_read':   'Alerta marcada como leída',
    'alerts.all_read':      'Todas las alertas marcadas como leídas',
    'alerts.deleted':       'Alerta eliminada',
    'alerts.created':       'Alerta creada',
    'alerts.confirm_delete':'¿Eliminar esta alerta?',
    'alerts.event':         'Evento:',

    // ── Niveles de alerta ────────────────────────────
    'level.info':       'Info',
    'level.warning':    'Advertencia',
    'level.critical':   'Crítica',
    'level.emergency':  'Emergencia',

    // ── Modal de alerta ──────────────────────────────
    'modal.alert.title':      'Nueva alerta',
    'modal.alert.f_title':    'Título *',
    'modal.alert.f_title.ph': 'Título de la alerta',
    'modal.alert.message':    'Mensaje *',
    'modal.alert.message.ph': 'Descripción detallada de la alerta',
    'modal.alert.level':      'Nivel',
    'modal.alert.event':      'Evento relacionado',
    'modal.alert.no_event':   'Ninguno',
    'modal.alert.save':       'Crear alerta',
    'modal.alert.cancel':     'Cancelar',
    'modal.alert.l_info':     'ℹ Info',
    'modal.alert.l_warning':  '⚠ Advertencia',
    'modal.alert.l_critical': '🔴 Crítica',
    'modal.alert.l_emergency':'🚨 Emergencia',

    // ── Línea de tiempo ──────────────────────────────
    'timeline.title':   'Línea de tiempo',
    'timeline.sub':     'Eventos por período',
    'timeline.7days':   'Últimos 7 días',
    'timeline.14days':  'Últimos 14 días',
    'timeline.30days':  'Últimos 30 días',
    'timeline.loading': 'Cargando...',
    'timeline.empty':   'No hay eventos en este rango',
    'timeline.chart':   'Eventos por día',

    // ── Estadísticas ─────────────────────────────────
    'stats.title':       'Estadísticas',
    'stats.sub':         'Análisis y reportes',
    'stats.by_source':   'Eventos por fuente',
    'stats.by_status':   'Eventos por estado',
    'stats.history':     'Historial de sincronizaciones',
    'stats.col.source':  'Fuente',
    'stats.col.fetched': 'Recibidos',
    'stats.col.saved':   'Guardados',
    'stats.col.updated': 'Actualizados',
    'stats.col.duration':'Duración',
    'stats.col.date':    'Fecha',
    'stats.loading':     'Cargando historial...',
    'stats.empty':       'Sin historial',

    // ── Login ────────────────────────────────────────
    'login.title':        'Iniciar sesión',
    'login.email':        'Correo electrónico',
    'login.password':     'Contraseña',
    'login.submit':       'Ingresar',
    'login.forgot':       '¿Olvidaste tu contraseña?',
    'login.or':           'O ingresa con',
    'login.tagline':      'Sistema de monitoreo global',
    'login.error':        'Credenciales incorrectas.',
    'login.success':      '✓ Acceso concedido',

    // ── Registro ─────────────────────────────────────
    'register.title':    'Registrarse',
    'register.name':     'Nombre completo',
    'register.email':    'Correo electrónico',
    'register.password': 'Contraseña',
    'register.submit':   'Registrarse',
    'register.link':     '¿Ya tienes cuenta?',
    'register.or':       'O regístrate con',
    'register.error_pw': 'La contraseña necesita 8+ caracteres, 1 mayúscula y 1 número.',
    'register.success':  '¡Cuenta creada! Redirigiendo...',

    // ── Loading ──────────────────────────────────────
    'loading.text':     'Cargando Aegiearth...',

    // ── Toasts ──────────────────────────────────────
    'toast.new_events': 'nuevo(s) evento(s) detectado(s)',
    'toast.sync_start': 'Sincronizando con NASA EONET, USGS, GDACS y NOAA...',
  },

  en: {
    // ── Navigation ──────────────────────────────────
    'nav.dashboard':    'Dashboard',
    'nav.map':          'Global map',
    'nav.events':       'Events',
    'nav.alerts':       'Alerts',
    'nav.timeline':     'Timeline',
    'nav.stats':        'Statistics',
    'nav.logout':       'Sign out',

    // ── Topbar ──────────────────────────────────────
    'topbar.live':      'LIVE',
    'topbar.sync':      'Sync',
    'topbar.syncing':   'Syncing...',
    'topbar.synced':    'Sync complete',
    'topbar.lastsync':  'Last sync:',
    'topbar.lang':      'EN',
    'topbar.theme.dark':  'Dark',
    'topbar.theme.light': 'Light',

    // ── Dashboard ───────────────────────────────────
    'dash.title':             'Dashboard',
    'dash.sub':               'Real-time overview',
    'dash.stat.events':       'Active events',
    'dash.stat.alerts':       'Unread alerts',
    'dash.stat.earthquakes':  'Earthquakes (USGS)',
    'dash.stat.fires':        'Wildfires (NASA)',
    'dash.map.title':         'Active events map',
    'dash.map.expand':        'Expand',
    'dash.chart.categories':  'Events by category',
    'dash.alerts.title':      'Recent alerts',
    'dash.alerts.viewall':    'View all',
    'dash.alerts.empty':      'No pending alerts ✅',

    // ── Map ─────────────────────────────────────────
    'map.title':        'World interactive map',
    'map.heatmap':      'Heatmap',
    'map.showall':      'Show all',
    'map.filter.label': 'Filter by type',
    'map.layers.dark':  '🌑 Dark',
    'map.layers.light': '☀️ Light',
    'map.layers.sat':   '🛰️ Satellite',
    'map.layers.topo':  '🗺️ No labels',
    'map.popup.source.nasa_eonet': '🛸 NASA EONET',
    'map.popup.source.usgs':       '🔬 USGS',
    'map.popup.source.gdacs':      '🌐 GDACS / UN',
    'map.popup.source.noaa':       '⛅ NOAA',
    'map.popup.source.manual':     '✏️ Manual',
    'map.popup.status.open':       'OPEN',
    'map.popup.status.closed':     'CLOSED',
    'map.popup.status.monitoring': 'MONITORING',

    // ── Events ──────────────────────────────────────
    'events.title':         'Event management',
    'events.sub':           'Full event management',
    'events.search':        'Search events...',
    'events.new':           'New event',
    'events.export':        'Export CSV',
    'events.col.title':     'Title',
    'events.col.category':  'Category',
    'events.col.source':    'Source',
    'events.col.status':    'Status',
    'events.col.magnitude': 'Magnitude',
    'events.col.date':      'Date',
    'events.col.actions':   'Actions',
    'events.edit':          'Edit',
    'events.delete':        'Delete',
    'events.loading':       'Loading events...',
    'events.empty':         'No events found',
    'events.prev':          '← Previous',
    'events.next':          'Next →',
    'events.showing':       'Showing',
    'events.of':            'of',
    'events.deleted':       'Event deleted',
    'events.updated':       'Event updated',
    'events.created':       'Event created',
    'events.confirm_delete':'Delete this event?',

    // ── Sources ─────────────────────────────────────
    'source.nasa_eonet': 'NASA EONET',
    'source.usgs':       'USGS',
    'source.gdacs':      'GDACS / UN',
    'source.noaa':       'NOAA',
    'source.manual':     'Manual',

    // ── Status ──────────────────────────────────────
    'status.open':       'Open',
    'status.closed':     'Closed',
    'status.monitoring': 'Monitoring',

    // ── Event modal ─────────────────────────────────
    'modal.event.new':         'New event',
    'modal.event.edit':        'Edit event',
    'modal.event.title':       'Title *',
    'modal.event.title.ph':    'e.g. M 5.2 — Coast of Japan',
    'modal.event.lat':         'Latitude *',
    'modal.event.lng':         'Longitude *',
    'modal.event.category':    'Category',
    'modal.event.no_category': 'No category',
    'modal.event.status':      'Status',
    'modal.event.magnitude':   'Magnitude',
    'modal.event.magnitude.ph':'For earthquakes only',
    'modal.event.location':    'Location',
    'modal.event.location.ph': 'e.g. Guerrero, Mexico',
    'modal.event.description': 'Description',
    'modal.event.save':        'Save event',
    'modal.event.cancel':      'Cancel',

    // ── Alerts ──────────────────────────────────────
    'alerts.title':         'Alert system',
    'alerts.sub':           'Alert system',
    'alerts.markallread':   'Mark all read',
    'alerts.new':           'New alert',
    'alerts.markread':      '✓ Read',
    'alerts.read':          'Read',
    'alerts.delete':        '✕',
    'alerts.loading':       'Loading alerts...',
    'alerts.empty':         'No alerts registered',
    'alerts.marked_read':   'Alert marked as read',
    'alerts.all_read':      'All alerts marked as read',
    'alerts.deleted':       'Alert deleted',
    'alerts.created':       'Alert created',
    'alerts.confirm_delete':'Delete this alert?',
    'alerts.event':         'Event:',

    // ── Alert levels ─────────────────────────────────
    'level.info':       'Info',
    'level.warning':    'Warning',
    'level.critical':   'Critical',
    'level.emergency':  'Emergency',

    // ── Alert modal ─────────────────────────────────
    'modal.alert.title':      'New alert',
    'modal.alert.f_title':    'Title *',
    'modal.alert.f_title.ph': 'Alert title',
    'modal.alert.message':    'Message *',
    'modal.alert.message.ph': 'Detailed alert description',
    'modal.alert.level':      'Level',
    'modal.alert.event':      'Related event',
    'modal.alert.no_event':   'None',
    'modal.alert.save':       'Create alert',
    'modal.alert.cancel':     'Cancel',
    'modal.alert.l_info':     'ℹ Info',
    'modal.alert.l_warning':  '⚠ Warning',
    'modal.alert.l_critical': '🔴 Critical',
    'modal.alert.l_emergency':'🚨 Emergency',

    // ── Timeline ─────────────────────────────────────
    'timeline.title':   'Timeline',
    'timeline.sub':     'Events by period',
    'timeline.7days':   'Last 7 days',
    'timeline.14days':  'Last 14 days',
    'timeline.30days':  'Last 30 days',
    'timeline.loading': 'Loading...',
    'timeline.empty':   'No events in this range',
    'timeline.chart':   'Events per day',

    // ── Statistics ───────────────────────────────────
    'stats.title':       'Statistics',
    'stats.sub':         'Analytics and reports',
    'stats.by_source':   'Events by source',
    'stats.by_status':   'Events by status',
    'stats.history':     'Sync history',
    'stats.col.source':  'Source',
    'stats.col.fetched': 'Fetched',
    'stats.col.saved':   'Saved',
    'stats.col.updated': 'Updated',
    'stats.col.duration':'Duration',
    'stats.col.date':    'Date',
    'stats.loading':     'Loading history...',
    'stats.empty':       'No history',

    // ── Login ────────────────────────────────────────
    'login.title':       'Sign in',
    'login.email':       'Email address',
    'login.password':    'Password',
    'login.submit':      'Sign in',
    'login.forgot':      'Forgot your password?',
    'login.or':          'Or sign in with',
    'login.tagline':     'Global monitoring system',
    'login.error':       'Incorrect credentials.',
    'login.success':     '✓ Access granted',

    // ── Register ─────────────────────────────────────
    'register.title':    'Create account',
    'register.name':     'Full name',
    'register.email':    'Email address',
    'register.password': 'Password',
    'register.submit':   'Sign up',
    'register.link':     'Already have an account?',
    'register.or':       'Or sign up with',
    'register.error_pw': 'Password needs 8+ chars, 1 uppercase and 1 number.',
    'register.success':  'Account created! Redirecting...',

    // ── Loading ──────────────────────────────────────
    'loading.text':     'Loading Aegiearth...',

    // ── Toasts ──────────────────────────────────────
    'toast.new_events': 'new event(s) detected',
    'toast.sync_start': 'Syncing with NASA EONET, USGS, GDACS and NOAA...',
  }
};

// ═══════════════════════════════════════════════════
// MOTOR DE TRADUCCIÓN
// ═══════════════════════════════════════════════════

// Idioma actual
let currentLang = localStorage.getItem(LANG_KEY) || 'es';

// Obtener traducción por clave
function t(key, fallback = '') {
  return TRANSLATIONS[currentLang]?.[key] || TRANSLATIONS['es']?.[key] || fallback || key;
}

// Cambiar idioma
function setLanguage(lang) {
  if (!TRANSLATIONS[lang]) return;
  currentLang  = lang;
  localStorage.setItem(LANG_KEY, lang);
  applyLanguage();
  // Disparar evento para que otros módulos reaccionen
  window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang } }));
}

// Obtener idioma actual
function getLang() { return currentLang; }

// Aplicar traducciones a todos los elementos data-i18n del DOM
function applyLanguage() {
  // Atributo data-i18n → textContent
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (val) el.textContent = val;
  });


  // Atributo data-i18n-placeholder → placeholder
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    const val = t(key);
    if (val) el.placeholder = val;
  });

  // Atributo data-i18n-title → title (tooltip)
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    const val = t(key);
    if (val) el.title = val;
  });

  // Actualizar el botón de idioma
   const langIcon = document.getElementById('langIcon');
  const langText = document.getElementById('langText');
  if (langIcon) langIcon.textContent = currentLang === 'es' ? '🇲🇽' : '🇺🇸';
  if (langText) langText.textContent = currentLang === 'es' ? 'ES' : 'EN';
  // Actualizar el html lang attr
  document.documentElement.lang = currentLang;
}

// Inicializar al cargar
document.addEventListener('DOMContentLoaded', () => {
  applyLanguage();
});

// Exportar globalmente
window.i18n = { t, setLanguage, getLang, applyLanguage };
