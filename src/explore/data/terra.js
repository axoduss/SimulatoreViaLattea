// ============================================================
// ESPLORAZIONE DIDATTICA — dati statici della TERRA
// Fonti: NASA Earth Fact Sheet, NASA Science, ESA.
// ============================================================

export const terra = {
  id: 'terra',
  name: { it: 'Terra', en: 'Earth' },
  texture: 'Texture/Planets/8k_earth_daymap.jpg',
  lowTexture: 'Texture/Planets/2k_earth_daymap.jpg',
  intro: {
    it: 'L’unico mondo noto con oceani liquidi in superficie, atmosfera respirabile e vita: il punto di riferimento per ogni altro corpo del Sistema Solare.',
    en: 'The only known world with surface liquid oceans, breathable air and life: the reference point for every other body in the Solar System.'
  },
  surfaceTitle: { it: 'Il pianeta azzurro', en: 'The blue planet' },
  surfaceSubtitle: {
    it: 'Oceani sul 71% della superficie, continenti in movimento e una biosfera che ha cambiato l’atmosfera.',
    en: 'Oceans on 71% of the surface, drifting continents and a biosphere that changed the atmosphere.'
  },

    systemTitle: { it: 'Un mondo di roccia e oceani', en: 'A world of rock and oceans' },
  physics: {
    radiusKm: 6371,
    massKg: 5.9722e24,
    densityGcm3: 5.513,
    gravity: 9.81,
    tempMin: -89,
    tempMax: 58,
    distanceKm: 149600000,
    orbitalPeriodDays: 365.256,
    rotationPeriodDays: 0.997,
    orbitInclinationDeg: 0,
    escapeVel: 11.19,
    dayLengthHours: 24
  },

  internal: {
    layers: [
      {
        key: 'crust', radiusFrac: 1.0, color: 0x4a7a5c,
        name: { it: 'Crosta', en: 'Crust' },
        desc: {
          it: 'Sottile: 5–10 km sotto gli oceani, 30–70 km sotto i continenti. È divisa in placche tettoniche che si muovono di pochi centimetri l’anno, riciclando la superficie: nessun altro pianeta conosciuto lo fa così attivamente.',
          en: 'Thin: 5–10 km under oceans, 30–70 km under continents. Split into tectonic plates moving centimeters per year, recycling the surface: no other known planet does this so actively.'
        }
      },
      {
        key: 'mantle', radiusFrac: 0.985, color: 0xb06a3a,
        name: { it: 'Mantello', en: 'Mantle' },
        desc: {
          it: 'Circa 2.900 km di rocce silicatiche che fluiscono lentissimamente per convezione: è il motore della tettonica a placche e dei vulcani. La temperatura va da ~1.000 °C in alto a ~3.700 °C al confine col nucleo.',
          en: 'About 2,900 km of silicate rock flowing very slowly by convection: the engine of plate tectonics and volcanoes. Temperature ranges from ~1,000 °C at the top to ~3,700 °C at the core boundary.'
        }
      },
      {
        key: 'core', radiusFrac: 0.546, color: 0xd8b23a,
        name: { it: 'Nucleo', en: 'Core' },
        desc: {
          it: 'Ferro e nichel: esterno liquido (raggio totale ~3.480 km) e interno solido (~1.220 km), a circa 5.000–6.000 °C. I moti del nucleo esterno generano il campo magnetico che scherma la superficie dal vento solare.',
          en: 'Iron and nickel: liquid outer core (total radius ~3,480 km) and solid inner core (~1,220 km), at about 5,000–6,000 °C. Outer-core motions generate the magnetic field shielding the surface from the solar wind.'
        }
      }
    ]
  },

  atmosphere: {
    name: { it: 'Atmosfera', en: 'Atmosphere' },
    desc: {
      it: 'Azoto 78%, ossigeno 21%, argon e tracce di CO₂. L’ossigeno è un prodotto della fotosintesi: senza vita, la Terra avrebbe un’atmosfera simile a Venere o Marte. La fascia di ozono assorbe gran parte degli ultravioletti solari; l’effetto serra naturale mantiene la superficie circa 33 °C più calda che senza atmosfera.',
      en: 'Nitrogen 78%, oxygen 21%, argon and trace CO₂. Oxygen is a product of photosynthesis: without life, Earth would have a Venus- or Mars-like atmosphere. The ozone layer absorbs most solar ultraviolet; the natural greenhouse effect keeps the surface about 33 °C warmer than without an atmosphere.'
    }
  },

  models: [
    { name: 'Hubble Space Telescope', short: 'HST', file: 'hubble.glb',
      desc: 'Orbita terrestre bassa · telescopio spaziale dal 1990',
      source: 'https://science.nasa.gov/mission/hubble/',
      credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' }
  ],

  missions: [
    { id: 'sputnik1', year: 1957, lat: 55.9, lon: 37.4, status: 'past',
      name: 'Sputnik 1 (URSS)',
      note: { it: 'Primo satellite artificiale: una sfera di 58 cm che trasmetteva “bip” radio. Lancio da Baikonur.', en: 'First artificial satellite: a 58 cm sphere beeping by radio. Launched from Baikonur.' },
      source: 'https://science.nasa.gov/mission/sputnik-1/' },
    { id: 'gagarin', year: 1961, lat: 45.9, lon: 63.3, status: 'past',
      name: 'Vostok 1 — Gagarin (URSS)',
      note: { it: 'Jurij Gagarin, primo uomo nello spazio: un’orbita completa in 108 minuti.', en: 'Yuri Gagarin, first human in space: one full orbit in 108 minutes.' },
      source: 'https://www.esa.int/About_Us/ESA_history/Yuri_Gagarin' },
    { id: 'apollo8', year: 1968, lat: 28.6, lon: -80.6, status: 'past',
      name: 'Apollo 8 (USA)',
      note: { it: 'Primo equipaggio a lasciare l’orbita terrestre e orbitare la Luna; la foto “Earthrise” cambiò la percezione del pianeta. Lancio da Cape Canaveral.', en: 'First crew to leave Earth orbit and orbit the Moon; the “Earthrise” photo changed how we see our planet. Launched from Cape Canaveral.' },
      source: 'https://www.nasa.gov/mission/apollo-8/' },
    { id: 'hubble', year: 1990, lat: 28.6, lon: -80.6, status: 'past',
      name: 'Hubble Space Telescope (USA/ESA)',
      note: { it: 'In orbita a ~540 km dal 1990: oltre 1,6 milioni di osservazioni, dall’espansione dell’universo agli esopianeti. Servito cinque volte dagli astronauti.', en: 'In orbit at ~540 km since 1990: over 1.6 million observations, from cosmic expansion to exoplanets. Serviced five times by astronauts.' },
      source: 'https://science.nasa.gov/mission/hubble/',
      model3d: { short: 'HST', url: 'models/hubble.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'iss', year: 1998, lat: 45.9, lon: 63.3, status: 'past',
      name: 'Stazione Spaziale Internazionale',
      note: { it: 'Laboratorio orbitale abitato ininterrottamente dal 2000, a ~400 km di quota: il più grande oggetto mai assemblato in orbita.', en: 'Orbital laboratory continuously inhabited since 2000, at ~400 km altitude: the largest object ever assembled in orbit.' },
      source: 'https://www.nasa.gov/international-space-station/' },
    { id: 'jwst', year: 2021, lat: 5.2, lon: -52.8, status: 'past',
      name: 'James Webb Space Telescope (NASA/ESA/CSA)',
      note: { it: 'Lanciato da Kourou (Guyana francese) verso il punto L2, a 1,5 milioni di km: osserva l’universo primordiale nell’infrarosso.', en: 'Launched from Kourou (French Guiana) to the L2 point, 1.5 million km away: observes the early universe in infrared.' },
      source: 'https://science.nasa.gov/mission/webb/' }
  ],

  atlas: [
    { id: 'everest', lat: 27.99, lon: 86.93, kind: 'region',
      name: { it: 'Monte Everest', en: 'Mount Everest' },
      desc: { it: '8.849 m sul livello del mare: la vetta più alta, ma non il punto più lontano dal centro della Terra — quello è il Chimborazo in Ecuador, per il rigonfiamento equatoriale.', en: '8,849 m above sea level: the highest summit, but not the farthest point from Earth’s center — that is Chimborazo in Ecuador, due to the equatorial bulge.' },
      source: 'https://science.nasa.gov/earth/' },
    { id: 'marianas', lat: 11.35, lon: 142.2, kind: 'region',
      name: { it: 'Fossa delle Marianne', en: 'Mariana Trench' },
      desc: { it: 'Il punto più profondo degli oceani: circa 10.935 m sotto il livello del mare. Se ci immergessimo l’Everest, la cima resterebbe oltre 2 km sott’acqua.', en: 'The deepest ocean point: about 10,935 m below sea level. Sink Everest here and its summit would still be over 2 km underwater.' },
      source: 'https://science.nasa.gov/earth/' },
    { id: 'sahara', lat: 23.4, lon: 12.6, kind: 'region',
      name: { it: 'Deserto del Sahara', en: 'Sahara Desert' },
      desc: { it: 'Circa 9,2 milioni di km², quasi quanto gli Stati Uniti. La sua polvere, trasportata dai venti fino all’Amazzonia, fertilizza la foresta con fosforo e ferro.', en: 'About 9.2 million km², nearly the size of the United States. Its dust, carried by winds to the Amazon, fertilizes the forest with phosphorus and iron.' },
      source: 'https://science.nasa.gov/earth/' },
    { id: 'amazon', lat: -3.5, lon: -62.3, kind: 'region',
      name: { it: 'Foresta amazzonica', en: 'Amazon rainforest' },
      desc: { it: 'La più grande foresta tropicale: ospita circa il 10% delle specie conosciute e ricicla enormi quantità di acqua e carbonio.', en: 'The largest tropical forest: home to about 10% of known species and recycling huge amounts of water and carbon.' },
      source: 'https://science.nasa.gov/earth/' },
    { id: 'antarctica', lat: -90, lon: 0, kind: 'region',
      name: { it: 'Antartide', en: 'Antarctica' },
      desc: { it: 'Continente coperto da una calotta di ghiaccio spessa in media 2 km: contiene circa il 70% dell’acqua dolce del pianeta. Qui si è registrata la temperatura più bassa: -89,2 °C.', en: 'A continent under an ice sheet averaging 2 km thick: it holds about 70% of the planet’s fresh water. The lowest recorded temperature, -89.2 °C, was measured here.' },
      source: 'https://science.nasa.gov/earth/' },
    { id: 'midatlantic', lat: 0, lon: -25, kind: 'region',
      name: { it: 'Dorsale medio-atlantica', en: 'Mid-Atlantic Ridge' },
      desc: { it: 'Catena vulcanica sottomarina lunga 16.000 km dove le placche americana ed eurasiatica/africana si allontanano: l’Atlantico si allarga di circa 2,5 cm l’anno. In Islanda la dorsale emerge in superficie.', en: 'A 16,000 km undersea volcanic chain where the American and Eurasian/African plates pull apart: the Atlantic widens about 2.5 cm per year. In Iceland the ridge emerges above water.' },
      source: 'https://science.nasa.gov/earth/' },
    { id: 'baikal', lat: 53.5, lon: 108.2, kind: 'region',
      name: { it: 'Lago Bajkal', en: 'Lake Baikal' },
      desc: { it: 'Il lago più profondo e antico: 1.642 m, circa 25 milioni di anni, contiene circa il 20% dell’acqua dolce superficiale non ghiacciata del mondo.', en: 'The deepest and oldest lake: 1,642 m, about 25 million years old, holding about 20% of the world’s unfrozen surface fresh water.' },
      source: 'https://science.nasa.gov/earth/' },
    { id: 'kilauea', lat: 19.4, lon: -155.29, kind: 'volcano',
      name: { it: 'Kīlauea (Hawaii)', en: 'Kīlauea (Hawaii)' },
      desc: { it: 'Uno dei vulcani più attivi: le Hawaii nascono da un “punto caldo” del mantello mentre la placca pacifica scorre sopra, creando la catena di isole.', en: 'One of the most active volcanoes: Hawaii forms from a mantle “hot spot” as the Pacific plate slides over it, creating the island chain.' },
      source: 'https://science.nasa.gov/earth/' }
  ],

  curiosities: [
    { it: 'La Terra è il pianeta più denso del Sistema Solare: 5,51 g/cm³, più del ferro puro a pressione ambiente grazie alla compressione interna.',
      en: 'Earth is the densest planet in the Solar System: 5.51 g/cm³, denser than pure iron at surface pressure thanks to internal compression.',
      source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html' },
    { it: 'Il giorno si allunga: le maree lunari frenano la rotazione di circa 2,3 millisecondi per secolo. 1,4 miliardi di anni fa il giorno durava circa 18 ore.',
      en: 'The day is lengthening: lunar tides slow rotation by about 2.3 milliseconds per century. 1.4 billion years ago a day lasted about 18 hours.',
      source: 'https://science.nasa.gov/earth/' },
    { it: 'C’è più acqua negli oceani che volume sopra il livello del mare: se la Terra fosse perfettamente liscia, l’oceano globale sarebbe profondo circa 2,7 km ovunque.',
      en: 'There is more water in the oceans than volume above sea level: on a perfectly smooth Earth, a global ocean would be about 2.7 km deep everywhere.',
      source: 'https://science.nasa.gov/earth/' },
    { it: 'Il campo magnetico si inverte in media ogni ~200.000 anni; l’ultima inversione completa è avvenuta circa 780.000 anni fa.',
      en: 'The magnetic field flips on average every ~200,000 years; the last full reversal was about 780,000 years ago.',
      source: 'https://science.nasa.gov/earth/' }
  ],

  sources: [
    { label: 'NASA — Earth Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html' },
    { label: 'NASA Science — Earth', url: 'https://science.nasa.gov/earth/' },
    { label: 'NASA — Hubble', url: 'https://science.nasa.gov/mission/hubble/' },
    { label: 'NASA — International Space Station', url: 'https://www.nasa.gov/international-space-station/' },
    { label: 'ESA — Osservazione della Terra', url: 'https://www.esa.int/Applications/Observing_the_Earth' }
  ]
};

export default terra;
