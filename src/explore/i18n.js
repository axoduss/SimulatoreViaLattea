// ============================================================
// ESPLORAZIONE DIDATTICA — i18n (it/en)
// Lingua letta da Settings.value.language (aggiunta a settings.js).
// ============================================================

const DICT = {
  it: {
    explore: 'Esplora',
    exploreTitle: 'Esplorazione didattica',
    close: 'Chiudi',
    surface: 'Superficie',
    internal: 'Struttura interna',
    missions: 'Missioni',
    atlas: 'Atlante lunare',
    markersHint: 'Clicca un marker per i dettagli',
    guidedTour: 'Mini-tour guidato',
    tourStop: 'Tappa',
    tourOf: 'di',
    tourPrev: '‹ Indietro',
    tourNext: 'Avanti ›',
    tourEnd: 'Fine tour',
    tourRunning: 'Tour in corso',
    dragHint: 'Trascina per ruotare · rotella per zoomare',
    dataTitle: 'Dati',
    physics: 'Fisica',
    radius: 'Raggio',
    diameter: 'Diametro',
    density: 'Densità',
    rotationPeriod: 'Periodo di rotazione',
    orbitInclination: 'Inclinazione orbitale',
    sources: 'Fonti',
    gPerCm3: 'g/cm³',
    mass: 'Massa',
    gravity: 'Gravità',
    temperature: 'Temperatura',
    distance: 'Distanza dalla Terra',
    orbitPeriod: 'Periodo orbitale',
    escapeVel: 'Velocità di fuga',
    lunarDay: 'Giorno lunare',
    atmosphere: 'Atmosfera',
    internalStructure: 'Struttura interna',
    curiosities: 'Curiosità',
    missionsList: 'Missioni',
    missionPast: 'Passate',
    missionFuture: 'Programmate',
    landingSite: 'Sito di allunaggio',
    status: 'Stato',
    year: 'Anno',
    askExpert: 'Chiedi all\u2019esperto',
    askPlaceholder: 'Fai una domanda sulla Luna…',
    send: 'Invia',
    quiz: 'Quiz',
    thinking: 'Sto pensando…',
    providerMissing: 'Nessun modello LLM configurato. Apri le Impostazioni (⚙️) per attivare Ollama o un provider online.',
    gallery: 'Galleria NASA',
    galleryLoading: 'Carico le immagini…',
    galleryEmpty: 'Nessuna immagine disponibile.',
    loading: 'Carico…',
    kg: 'kg',
    km: 'km',
    kmPerS: 'km/s',
    mPerS2: 'm/s²',
    days: 'giorni',
    hours: 'ore',
    celsius: '°C'
  },
  en: {
    explore: 'Explore',
    exploreTitle: 'Educational exploration',
    close: 'Close',
    surface: 'Surface',
    internal: 'Internal structure',
    missions: 'Missions',
    atlas: 'Lunar atlas',
    markersHint: 'Click a marker for details',
    guidedTour: 'Guided mini-tour',
    tourStop: 'Stop',
    tourOf: 'of',
    tourPrev: '‹ Back',
    tourNext: 'Next ›',
    tourEnd: 'End tour',
    tourRunning: 'Tour running',
    dragHint: 'Drag to rotate · scroll to zoom',
    dataTitle: 'Data',
    physics: 'Physics',
    radius: 'Radius',
    diameter: 'Diameter',
    density: 'Density',
    rotationPeriod: 'Rotation period',
    orbitInclination: 'Orbital inclination',
    sources: 'Sources',
    gPerCm3: 'g/cm³',
    mass: 'Mass',
    gravity: 'Gravity',
    temperature: 'Temperature',
    distance: 'Distance from Earth',
    orbitPeriod: 'Orbital period',
    escapeVel: 'Escape velocity',
    lunarDay: 'Lunar day',
    atmosphere: 'Atmosphere',
    internalStructure: 'Internal structure',
    curiosities: 'Did you know',
    missionsList: 'Missions',
    missionPast: 'Past',
    missionFuture: 'Planned',
    landingSite: 'Landing site',
    status: 'Status',
    year: 'Year',
    askExpert: 'Ask the expert',
    askPlaceholder: 'Ask a question about the Moon…',
    send: 'Send',
    quiz: 'Quiz',
    thinking: 'Thinking…',
    providerMissing: 'No LLM configured. Open Settings (⚙️) to enable Ollama or an online provider.',
    gallery: 'NASA gallery',
    galleryLoading: 'Loading images…',
    galleryEmpty: 'No images available.',
    loading: 'Loading…',
    kg: 'kg',
    km: 'km',
    kmPerS: 'km/s',
    mPerS2: 'm/s²',
    days: 'days',
    hours: 'hours',
    celsius: '°C'
  }
};

let currentLang = 'it';

export function setExploreLang(lang) {
  currentLang = (lang === 'en') ? 'en' : 'it';
}

export function getExploreLang() {
  return currentLang;
}

export function t(key) {
  const table = DICT[currentLang] || DICT.it;
  return table[key] ?? DICT.it[key] ?? key;
}

export function field(obj) {
  if (obj == null) return '';
  if (typeof obj === 'string') return obj;
  return obj[currentLang] ?? obj.it ?? obj.en ?? '';
}
