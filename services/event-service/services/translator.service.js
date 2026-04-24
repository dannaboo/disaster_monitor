// services/event-service/services/translator.service.js
// Traducción de datos de APIs externas usando diccionario especializado
// Sin dependencias externas, sin límites de peticiones

// ═══════════════════════════════════════════════════════
// DICCIONARIO DE TERMINOLOGÍA DE DESASTRES NATURALES
// Orden importa: primero las frases más largas
// ═══════════════════════════════════════════════════════
const DICTIONARY = [

  // ── Eventos sísmicos ──────────────────────────────
  { en: /\bEarthquake\b/gi,               es: 'Terremoto' },
  { en: /\bSeismic\s+event\b/gi,          es: 'Evento sísmico' },
  { en: /\bSeismic\s+activity\b/gi,       es: 'Actividad sísmica' },
  { en: /\bSeismic\b/gi,                  es: 'Sísmico' },
  { en: /\bAftershock\b/gi,               es: 'Réplica sísmica' },
  { en: /\bForeshock\b/gi,                es: 'Preshock sísmico' },
  { en: /\bMagnitude\b/gi,                es: 'Magnitud' },
  { en: /\bDepth\b/gi,                    es: 'Profundidad' },
  { en: /\bFault\s+line\b/gi,             es: 'Falla tectónica' },
  { en: /\bFault\b/gi,                    es: 'Falla' },
  { en: /\bTectonic\b/gi,                 es: 'Tectónico' },
  { en: /\bRichter\b/gi,                  es: 'Richter' },
  { en: /\bP-?wave\b/gi,                  es: 'onda P' },
  { en: /\bS-?wave\b/gi,                  es: 'onda S' },

  // ── Volcanes ──────────────────────────────────────
  { en: /\bVolcanic\s+eruption\b/gi,      es: 'Erupción volcánica' },
  { en: /\bVolcanic\s+activity\b/gi,      es: 'Actividad volcánica' },
  { en: /\bVolcanic\s+unrest\b/gi,        es: 'Actividad volcánica inestable' },
  { en: /\bVolcanic\b/gi,                 es: 'Volcánico' },
  { en: /\bVolcano\b/gi,                  es: 'Volcán' },
  { en: /\bVolcanoes\b/gi,                es: 'Volcanes' },
  { en: /\bEruption\b/gi,                 es: 'Erupción' },
  { en: /\bLava\s+flow\b/gi,              es: 'Flujo de lava' },
  { en: /\bLava\b/gi,                     es: 'Lava' },
  { en: /\bAsh\s+cloud\b/gi,              es: 'Nube de ceniza' },
  { en: /\bPyroclastic\b/gi,              es: 'Piroclástico' },
  { en: /\bCaldera\b/gi,                  es: 'Caldera' },
  { en: /\bMagma\b/gi,                    es: 'Magma' },

  // ── Incendios ─────────────────────────────────────
  { en: /\bWildfire\b/gi,                 es: 'Incendio forestal' },
  { en: /\bWildfires\b/gi,                es: 'Incendios forestales' },
  { en: /\bForest\s+fire\b/gi,            es: 'Incendio forestal' },
  { en: /\bBrush\s+fire\b/gi,             es: 'Incendio de matorral' },
  { en: /\bGrass\s+fire\b/gi,             es: 'Incendio de pastizal' },
  { en: /\bFire\s+perimeter\b/gi,         es: 'Perímetro de incendio' },
  { en: /\bContainment\b/gi,              es: 'Contención' },
  { en: /\bEvacuation\b/gi,               es: 'Evacuación' },
  { en: /\bAcres?\s+burned\b/gi,          es: 'hectáreas quemadas' },
  { en: /\bAcres?\b/gi,                   es: 'acres' },
  { en: /\bFire\b/gi,                     es: 'Incendio' },

  // ── Huracanes y ciclones ──────────────────────────
  { en: /\bTropical\s+storm\b/gi,         es: 'Tormenta tropical' },
  { en: /\bTropical\s+depression\b/gi,    es: 'Depresión tropical' },
  { en: /\bTropical\s+cyclone\b/gi,       es: 'Ciclón tropical' },
  { en: /\bHurricane\s+warning\b/gi,      es: 'Alerta de huracán' },
  { en: /\bHurricane\s+watch\b/gi,        es: 'Vigilancia de huracán' },
  { en: /\bHurricane\b/gi,                es: 'Huracán' },
  { en: /\bTyphoon\b/gi,                  es: 'Tifón' },
  { en: /\bCyclone\b/gi,                  es: 'Ciclón' },
  { en: /\bEye\s+wall\b/gi,               es: 'Pared del ojo' },
  { en: /\bEye\b/gi,                      es: 'Ojo' },
  { en: /\bWind\s+speed\b/gi,             es: 'Velocidad del viento' },
  { en: /\bWind\s+gust[s]?\b/gi,          es: 'Ráfagas de viento' },
  { en: /\bCategory\s+(\d)\b/gi,          es: 'Categoría $1' },
  { en: /\bStorm\s+surge\b/gi,            es: 'Marejada ciclónica' },
  { en: /\bLandfall\b/gi,                 es: 'Llegada a tierra' },

  // ── Inundaciones ──────────────────────────────────
  { en: /\bFlash\s+flood\b/gi,            es: 'Inundación repentina' },
  { en: /\bRiver\s+flood\b/gi,            es: 'Inundación fluvial' },
  { en: /\bCoastal\s+flood\b/gi,          es: 'Inundación costera' },
  { en: /\bFlood\s+warning\b/gi,          es: 'Alerta de inundación' },
  { en: /\bFlooding\b/gi,                 es: 'Inundación' },
  { en: /\bFlood\b/gi,                    es: 'Inundación' },
  { en: /\bFloodwaters?\b/gi,             es: 'aguas de inundación' },

  // ── Tsunamis ──────────────────────────────────────
  { en: /\bTsunami\s+warning\b/gi,        es: 'Alerta de tsunami' },
  { en: /\bTsunami\s+watch\b/gi,          es: 'Vigilancia de tsunami' },
  { en: /\bTsunami\b/gi,                  es: 'Tsunami' },
  { en: /\bTidal\s+wave\b/gi,             es: 'Ola de marea' },

  // ── Tormentas ─────────────────────────────────────
  { en: /\bTornado\s+warning\b/gi,        es: 'Alerta de tornado' },
  { en: /\bTornado\s+watch\b/gi,          es: 'Vigilancia de tornado' },
  { en: /\bTornado\b/gi,                  es: 'Tornado' },
  { en: /\bThunderstorm\b/gi,             es: 'Tormenta eléctrica' },
  { en: /\bSevere\s+storm\b/gi,           es: 'Tormenta severa' },
  { en: /\bBlizzard\b/gi,                 es: 'Ventisca' },
  { en: /\bSnowstorm\b/gi,                es: 'Tormenta de nieve' },
  { en: /\bIce\s+storm\b/gi,              es: 'Tormenta de hielo' },
  { en: /\bHailstorm\b/gi,                es: 'Granizada' },
  { en: /\bHail\b/gi,                     es: 'Granizo' },
  { en: /\bLightning\b/gi,                es: 'Relámpago' },
  { en: /\bStorm\b/gi,                    es: 'Tormenta' },

  // ── Deslizamientos ────────────────────────────────
  { en: /\bLandslide\b/gi,                es: 'Deslizamiento de tierra' },
  { en: /\bMudslide\b/gi,                 es: 'Alud de lodo' },
  { en: /\bDebris\s+flow\b/gi,            es: 'Flujo de escombros' },
  { en: /\bAvalanche\b/gi,                es: 'Avalancha' },
  { en: /\bRockslide\b/gi,                es: 'Derrumbe de rocas' },
  { en: /\bGroundslide\b/gi,              es: 'Deslizamiento' },

  // ── Sequía ────────────────────────────────────────
  { en: /\bDrought\b/gi,                  es: 'Sequía' },
  { en: /\bWater\s+shortage\b/gi,         es: 'Escasez de agua' },
  { en: /\bArid\b/gi,                     es: 'Árido' },

  // ── Términos de alerta y estado ───────────────────
  { en: /\bExtreme\s+warning\b/gi,        es: 'Advertencia extrema' },
  { en: /\bSevere\s+warning\b/gi,         es: 'Advertencia severa' },
  { en: /\bWarning\b/gi,                  es: 'Advertencia' },
  { en: /\bWatch\b/gi,                    es: 'Vigilancia' },
  { en: /\bAdvisory\b/gi,                 es: 'Aviso' },
  { en: /\bAlert\b/gi,                    es: 'Alerta' },
  { en: /\bEmergency\b/gi,                es: 'Emergencia' },
  { en: /\bCritical\b/gi,                 es: 'Crítico' },
  { en: /\bHazard\b/gi,                   es: 'Peligro' },
  { en: /\bRisk\b/gi,                     es: 'Riesgo' },
  { en: /\bDamage\b/gi,                   es: 'Daños' },
  { en: /\bDestruction\b/gi,              es: 'Destrucción' },
  { en: /\bCasualties?\b/gi,              es: 'víctimas' },
  { en: /\bInjured\b/gi,                  es: 'Heridos' },
  { en: /\bMissing\b/gi,                  es: 'Desaparecidos' },
  { en: /\bRescue\b/gi,                   es: 'Rescate' },
  { en: /\bRelief\b/gi,                   es: 'Ayuda humanitaria' },
  { en: /\bDisaster\b/gi,                 es: 'Desastre' },
  { en: /\bImpact\b/gi,                   es: 'Impacto' },
  { en: /\bMitigation\b/gi,               es: 'Mitigación' },
  { en: /\bResponse\b/gi,                 es: 'Respuesta' },
  { en: /\bRecovery\b/gi,                 es: 'Recuperación' },
  { en: /\bMonitoring\b/gi,               es: 'Monitoreo' },
  { en: /\bSurveillance\b/gi,             es: 'Vigilancia' },
  { en: /\bActive\b/gi,                   es: 'Activo' },
  { en: /\bInactive\b/gi,                 es: 'Inactivo' },
  { en: /\bOngoing\b/gi,                  es: 'En curso' },
  { en: /\bClosed\b/gi,                   es: 'Cerrado' },
  { en: /\bOpen\b/gi,                     es: 'Abierto' },

  // ── Fuentes de agua ───────────────────────────────
  { en: /\bCoast\s+of\b/gi,               es: 'costa de' },
  { en: /\bCoastal\b/gi,                  es: 'Costero' },
  { en: /\bOffshore\b/gi,                 es: 'frente a las costas' },
  { en: /\bNear\s+the\s+coast\b/gi,       es: 'cerca de la costa' },
  { en: /\bPacific\s+Ocean\b/gi,          es: 'Océano Pacífico' },
  { en: /\bAtlantic\s+Ocean\b/gi,         es: 'Océano Atlántico' },
  { en: /\bIndian\s+Ocean\b/gi,           es: 'Océano Índico' },
  { en: /\bGulf\s+of\s+Mexico\b/gi,       es: 'Golfo de México' },
  { en: /\bCaribbean\s+Sea\b/gi,          es: 'Mar Caribe' },
  { en: /\bMediterranean\b/gi,            es: 'Mediterráneo' },
  { en: /\bPacific\b/gi,                  es: 'Pacífico' },
  { en: /\bAtlantic\b/gi,                 es: 'Atlántico' },
  { en: /\bRiver\b/gi,                    es: 'Río' },
  { en: /\bLake\b/gi,                     es: 'Lago' },
  { en: /\bOcean\b/gi,                    es: 'Océano' },
  { en: /\bSea\b/gi,                      es: 'Mar' },
  { en: /\bBay\b/gi,                      es: 'Bahía' },
  { en: /\bGulf\b/gi,                     es: 'Golfo' },

  // ── Geografía ─────────────────────────────────────
  { en: /\bNorthern\b/gi,                 es: 'Norte de' },
  { en: /\bSouthern\b/gi,                 es: 'Sur de' },
  { en: /\bEastern\b/gi,                  es: 'Este de' },
  { en: /\bWestern\b/gi,                  es: 'Oeste de' },
  { en: /\bNortheast\b/gi,                es: 'Noreste' },
  { en: /\bNorthwest\b/gi,                es: 'Noroeste' },
  { en: /\bSoutheast\b/gi,                es: 'Sureste' },
  { en: /\bSouthwest\b/gi,                es: 'Suroeste' },
  { en: /\bCentral\b/gi,                  es: 'Central' },
  { en: /\bMountain\b/gi,                 es: 'Montaña' },
  { en: /\bIsland\b/gi,                   es: 'Isla' },
  { en: /\bPeninsula\b/gi,                es: 'Península' },
  { en: /\bVolcanic\s+island\b/gi,        es: 'Isla volcánica' },
  { en: /\bRegion\b/gi,                   es: 'Región' },
  { en: /\bProvince\b/gi,                 es: 'Provincia' },
  { en: /\bState\b/gi,                    es: 'Estado' },
  { en: /\bCounty\b/gi,                   es: 'Condado' },
  { en: /\bDistrict\b/gi,                 es: 'Distrito' },

  // ── Fuentes y fuentes ─────────────────────────────
  { en: /\bNASA\s+EONET\b/gi,             es: 'NASA EONET' },
  { en: /\bUSGS\b/gi,                     es: 'USGS' },
  { en: /\bGDACS\b/gi,                    es: 'GDACS' },
  { en: /\bNOAA\b/gi,                     es: 'NOAA' },

  // ── Preposiciones y conectores comunes ────────────
  { en: /\bNear\b/gi,                     es: 'Cerca de' },
  { en: /\bOff\s+the\s+coast\b/gi,        es: 'frente a las costas' },
  { en: /\bIn\s+the\b/gi,                 es: 'en' },
  { en: /\band\b/gi,                      es: 'y' },
  { en: /\bwith\b/gi,                     es: 'con' },
  { en: /\bfrom\b/gi,                     es: 'desde' },
];

// ── Países que necesitan traducción ──────────────────
const COUNTRIES = {
  'United States': 'Estados Unidos',
  'United Kingdom': 'Reino Unido',
  'New Zealand': 'Nueva Zelanda',
  'Papua New Guinea': 'Papúa Nueva Guinea',
  'Solomon Islands': 'Islas Salomón',
  'Philippines': 'Filipinas',
  'Indonesia': 'Indonesia',
  'Australia': 'Australia',
  'Canada': 'Canadá',
  'Japan': 'Japón',
  'China': 'China',
  'India': 'India',
  'Brazil': 'Brasil',
  'France': 'Francia',
  'Germany': 'Alemania',
  'Italy': 'Italia',
  'Spain': 'España',
  'Portugal': 'Portugal',
  'Greece': 'Grecia',
  'Turkey': 'Turquía',
  'Russia': 'Rusia',
  'Iran': 'Irán',
  'Iraq': 'Irak',
  'Afghanistan': 'Afganistán',
  'Pakistan': 'Pakistán',
  'Bangladesh': 'Bangladés',
  'Nepal': 'Nepal',
  'Myanmar': 'Birmania',
  'Thailand': 'Tailandia',
  'Vietnam': 'Vietnam',
  'South Korea': 'Corea del Sur',
  'North Korea': 'Corea del Norte',
  'Taiwan': 'Taiwán',
  'Chile': 'Chile',
  'Peru': 'Perú',
  'Colombia': 'Colombia',
  'Venezuela': 'Venezuela',
  'Argentina': 'Argentina',
  'Bolivia': 'Bolivia',
  'Ecuador': 'Ecuador',
  'Haiti': 'Haití',
  'Cuba': 'Cuba',
  'Guatemala': 'Guatemala',
  'Honduras': 'Honduras',
  'Nicaragua': 'Nicaragua',
  'Costa Rica': 'Costa Rica',
  'Panama': 'Panamá',
  'Ethiopia': 'Etiopía',
  'Kenya': 'Kenia',
  'Nigeria': 'Nigeria',
  'South Africa': 'Sudáfrica',
  'Egypt': 'Egipto',
  'Morocco': 'Marruecos',
  'Algeria': 'Argelia',
  'Tunisia': 'Túnez',
};

// ── Traduce un texto usando el diccionario ────────────
function translateText(text) {
  if (!text || typeof text !== 'string') return text;

  let result = text;

  // 1. Traducir países primero (frases completas)
  for (const [en, es] of Object.entries(COUNTRIES)) {
    result = result.replace(new RegExp(`\\b${en}\\b`, 'g'), es);
  }

  // 2. Aplicar diccionario de terminología
  for (const entry of DICTIONARY) {
    result = result.replace(entry.en, entry.es);
  }

  return result;
}

// ── Traduce el título de un evento ───────────────────
// Ejemplo: "M 6.2 - Coast of Japan" → "M 6.2 - Costa de Japón"
function translateEventTitle(title) {
  if (!title) return title;

  // Conservar el prefijo de magnitud si existe (M 5.2, Mw 6.1, etc.)
  const magMatch = title.match(/^(M\w?\s*[\d.]+\s*[-–—]\s*)/i);
  if (magMatch) {
    const prefix = magMatch[1];
    const rest   = title.slice(prefix.length);
    return prefix + translateText(rest);
  }

  return translateText(title);
}

// ── Traduce la descripción de un evento ──────────────
function translateDescription(desc) {
  if (!desc) return desc;
  // Limitar longitud para descripciones muy largas
  const text = desc.length > 1000 ? desc.slice(0, 1000) + '...' : desc;
  return translateText(text);
}

// ── Traduce el nombre de ubicación ───────────────────
// Ejemplo: "Guerrero, Mexico" → "Guerrero, México"
// Ejemplo: "Northern Chile" → "Norte de Chile"
function translateLocation(location) {
  if (!location) return location;
  return translateText(location);
}

// ── Traduce todos los campos de un evento ────────────
function translateEvent(eventData) {
  return {
    ...eventData,
    title:         translateEventTitle(eventData.title),
    description:   translateDescription(eventData.description),
    location_name: translateLocation(eventData.location_name),
  };
}

module.exports = {
  translateText,
  translateEventTitle,
  translateDescription,
  translateLocation,
  translateEvent,
};
