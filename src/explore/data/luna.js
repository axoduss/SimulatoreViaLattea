// ============================================================
// ESPLORAZIONE DIDATTICA — dati statici della LUNA
// Ogni blocco cita le fonti (NASA / ESA, URL verificabili).
// Per aggiungere un altro corpo: creare un file analogo in
// questa cartella e registrarlo in ExploreModule.js.
// Formato: { physics, internal, atmosphere, missions[], atlas[], curiosities[], sources[] }
// Campi it/en per i testi; numeri in SI (km, kg, °C).
// ============================================================

export const luna = {
  id: 'luna',
  name: { it: 'Luna', en: 'Moon' },
  texture: 'Texture/Sun_Moon_Stars/8k_moon.jpg',
  lowTexture: 'Texture/Sun_Moon_Stars/2k_moon.jpg',

  physics: {
    radiusKm: 1737.4,          // raggio medio equatoriale — NASA Moon Fact Sheet
    massKg: 7.342e22,          // NASA Moon Fact Sheet
    gravity: 1.62,             // m/s², ~1/6 della gravità terrestre
    tempMin: -173,             // °C, notte al polo/equatore
    tempMax: 127,              // °C, giorno equatoriale
    distanceKm: 384400,        // semiasse medio
    orbitalPeriodDays: 27.322, // periodo siderale
    rotationPeriodDays: 27.322,// rotazione sincrona
    escapeVelocity: 2.38,      // km/s
    dayLengthHours: 708.7      // giorno lunare medio (~29,5 giorni terrestri)
  },

  internal: {
    // Spessore strati in frazione del raggio (fonte: NASA/USGS, struttura interna lunare)
    layers: [
      {
        key: 'crust', radiusFrac: 1.0, color: 0x9a9a92,
        name: { it: 'Crosta', en: 'Crust' },
        desc: {
          it: 'Spessa in media 30–50 km (fino a ~70 km nelle altelune), composta soprattutto di anortosite. Ricoperta di regolite, il polvere roccioso prodotto da miliardi di anni di impatti.',
          en: 'On average 30–50 km thick (up to ~70 km in the highlands), made mostly of anorthosite. Covered by regolith, the rocky dust produced by billions of years of impacts.'
        }
      },
      {
        key: 'mantle', radiusFrac: 0.80, color: 0xb06a3a,
        name: { it: 'Mantello', en: 'Mantle' },
        desc: {
          it: 'Silicati, in gran parte solidi; le analisi dei dati GRAIL indicano un mantello inferiore parzialmente fuso. Origine dei magmi di basalto che hanno riempito i mari.',
          en: 'Silicate, mostly solid; GRAIL data indicate a partially molten lower mantle. Source of the basaltic lavas that flooded the maria.'
        }
      },
      {
        key: 'core', radiusFrac: 0.20, color: 0xd8b23a,
        name: { it: 'Nucleo', en: 'Core' },
        desc: {
          it: 'Piccolo: raggio di circa 300–330 km (meno del 20% della Luna, contro il 55% della Terra). In parte fuso, con un nucleo interno solido di ferro.',
          en: 'Small: about 300–330 km in radius (less than 20% of the Moon, versus 55% for Earth). Partly molten, with a solid inner iron core.'
        }
      }
    ]
  },

  atmosphere: {
    name: { it: 'Atmosfera (esosfera)', en: 'Atmosphere (exosphere)' },
    desc: {
      it: 'La Luna non ha un\u2019atmosfera vera e propria ma un\u2019esosfera estremamente rarefatta: circa 10⁵ particelle/cm³ di notte contro 10¹⁰/cm³ dell\u2019aria terrestre. Composta soprattutto da elio, neon, idrogeno, argon e tracce di sodio e potassio. Senza pressione significativa e con temperatura estreme, l\u2019esosfera non protegge dai raggi cosmici né dalle micrometeoriti.',
      en: 'The Moon has no true atmosphere, only an extremely tenuous exosphere: about 10⁵ particles/cm³ at night versus 10¹⁰/cm³ in Earth\u2019s air. Composed mostly of helium, neon, hydrogen, argon with traces of sodium and potassium. With no meaningful pressure and extreme temperatures, it shields nothing from cosmic rays or micrometeorites.'
    },
    // Fonte: NASA Science — Moon facts; LADEE mission results
  },

  missions: [
    // anno di atterraggio/principale, lat/lon in gradi (siti di allunaggio)
    { id: 'luna2',  year: 1959, lat: 29.1,  lon: 0.0,    status: 'past',
      name: 'Luna 2 (URSS)',
      note: { it: 'Primo oggetto costruito dall\u2019uomo a raggiungere la Luna (impatto controllato).', en: 'First human-made object to reach the Moon (planned impact).' },
      source: 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1959-014A' },
    { id: 'luna9',  year: 1966, lat: 7.08,  lon: -64.37, status: 'past',
      name: 'Luna 9 (URSS)',
      note: { it: 'Primo allunaggio morbido e prime foto dalla superficie.', en: 'First soft landing and first photos from the surface.' },
      source: 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1966-006A' },
    { id: 'apollo11', year: 1969, lat: 0.674, lon: 23.473, status: 'past',
      name: 'Apollo 11 (USA)',
      note: { it: 'Mare Tranquillitatis: primi passi umani su un altro corpo celeste (Armstrong, Aldrin).', en: 'Mare Tranquillitatis: first human footsteps on another world (Armstrong, Aldrin).' },
      source: 'https://www.nasa.gov/history/apollo/apollo-11/' },
    { id: 'apollo12', year: 1969, lat: -3.01, lon: -23.42, status: 'past',
      name: 'Apollo 12 (USA)',
      note: { it: 'Allunaggio di precisione vicino alla sonda Surveyor 3, nel Oceanus Procellarum.', en: 'Precision landing next to Surveyor 3 in Oceanus Procellarum.' },
      source: 'https://www.nasa.gov/history/apollo/apollo-12/' },
    { id: 'apollo14', year: 1971, lat: -9.68, lon: 17.47,  status: 'past',
      name: 'Apollo 14 (USA)',
      note: { it: 'Fra Mauro: prima camminata di Shepherd, esperimenti di sismologia.', en: 'Fra Mauro: Shepard\u2019s walk, seismology experiments.' },
      source: 'https://www.nasa.gov/history/apollo/apollo-14/' },
    { id: 'apollo15', year: 1971, lat: 26.13, lon: 3.63,   status: 'past',
      name: 'Apollo 15 (USA)',
      note: { it: 'Prima missione con rover lunare, ai piedi degli Appennini (Hadley Rille).', en: 'First mission with a lunar rover, at the foot of the Apennines (Hadley Rille).' },
      source: 'https://www.nasa.gov/history/apollo/apollo-15/' },
    { id: 'apollo16', year: 1972, lat: -9.0,  lon: 15.5,   status: 'past',
      name: 'Apollo 16 (USA)',
      note: { it: 'Primo esplorazione delle altelune (cratere Descartes).', en: 'First exploration of the lunar highlands (Descartes crater).' },
      source: 'https://www.nasa.gov/history/apollo/apollo-16/' },
    { id: 'apollo17', year: 1972, lat: 20.19, lon: 30.77,  status: 'past',
      name: 'Apollo 17 (USA)',
      note: { it: 'Taurus-Littrow: ultima missione con equipaggio; Schmidt e Cernan, 22 ore di EVA.', en: 'Taurus-Littrow: last crewed mission; Schmitt and Cernan, 22 hours of EVA.' },
      source: 'https://www.nasa.gov/history/apollo/apollo-17/' },
    { id: 'luna16', year: 1970, lat: -0.68, lon: 56.30, status: 'past',
      name: 'Luna 16 (URSS)',
      note: { it: 'Primo ritorno automatico di campioni di suolo lunare (101 g).', en: 'First robotic return of lunar soil samples (101 g).' },
      source: 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1970-072A' },
    { id: 'luna17', year: 1970, lat: 38.24, lon: -35.0, status: 'past',
      name: 'Luna 17 / Lunokhod 1 (URSS)',
      note: { it: 'Primo rover robotizzato su un altro mondo: ~10,5 km percorsi nel Mare Imbrium.', en: 'First robotic rover on another world: ~10.5 km driven in Mare Imbrium.' },
      source: 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1970-095A' },
    { id: 'luna24', year: 1976, lat: 12.75, lon: 62.2, status: 'past',
      name: 'Luna 24 (URSS)',
      note: { it: 'Ultima missione sovietica: 170 g di carota profonda dal Mare Crisium.', en: 'Last Soviet mission: 170 g deep drill core from Mare Crisium.' },
      source: 'https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1976-081A' },
    { id: 'change3', year: 2013, lat: 44.12, lon: -19.51, status: 'past',
      name: 'Chang\u2019e 3 / Yutu (Cina)',
      note: { it: 'Primo allunaggio morbido in 37 anni, nel Mare Imbrium.', en: 'First soft landing in 37 years, in Mare Imbrium.' },
      source: 'https://science.nasa.gov/moon/change-3/' },
    { id: 'change4', year: 2019, lat: -45.5, lon: 177.6, status: 'past',
      name: 'Chang\u2019e 4 / Yutu-2 (Cina)',
      note: { it: 'Primo allunaggio sul lato nascosto, nel cratere Von Kármán.', en: 'First landing on the far side, in Von Kármán crater.' },
      source: 'https://science.nasa.gov/moon/change-4/' },
    { id: 'change5', year: 2020, lat: 43.06, lon: -51.92, status: 'past',
      name: 'Chang\u2019e 5 (Cina)',
      note: { it: 'Ritorno di 1.731 g di campioni giovani (2 miliardi di anni) dall\u2019Oceanus Procellarum.', en: 'Returned 1,731 g of young samples (2 billion years) from Oceanus Procellarum.' },
      source: 'https://science.nasa.gov/moon/change-5/' },
    { id: 'change6', year: 2024, lat: -41.64, lon: -154.0, status: 'past',
      name: 'Chang\u2019e 6 (Cina)',
      note: { it: 'Primi campioni dal lato nascosto (bacino di South Pole–Aitken).', en: 'First samples from the far side (South Pole–Aitken basin).' },
      source: 'https://science.nasa.gov/blogs/moon/2024/06/' },
    { id: 'chandrayaan3', year: 2023, lat: -69.37, lon: 32.32, status: 'past',
      name: 'Chandrayaan-3 / Vikram (India)',
      note: { it: 'Primo allunaggio vicino al polo sud lunare.', en: 'First landing near the lunar south pole.' },
      source: 'https://www.isro.gov.in/Chandrayaan_3.html' },
    { id: 'slim', year: 2024, lat: -13.32, lon: 25.25, status: 'past',
      name: 'SLIM (Giappone, JAXA)',
      note: { it: 'Allunaggio di precisione a circa 55 m dal punto scelto, sul bordo del cratere Shioli.', en: 'Precision landing within about 55 m of the target, near Shioli crater rim.' },
      source: 'https://global.jaxa.jp/projects/sas/slim/' },
    { id: 'artemis', year: 2027, lat: -85, lon: 0, status: 'future',
      name: 'Artemis III (USA, NASA)',
      note: { it: 'Programmata: ritorno degli astronauti vicino al polo sud lunare, prima donna sulla Luna.', en: 'Planned: astronauts return near the lunar south pole, first woman on the Moon.' },
      source: 'https://www.nasa.gov/artemis/' },
    { id: 'artemisbase', year: 2030, lat: -88, lon: 45, status: 'future',
      name: 'Artemis Base Camp (futuro)',
      note: { it: 'Presenza sostenuta prevista al polo sud: habitat, rover e produzione di ghiaccio d\u2019acqua.', en: 'Planned sustained presence at the south pole: habitat, rover and water-ice production.' },
      source: 'https://www.nasa.gov/humans-in-space/artemis/' }
  ],

  atlas: [
    { id: 'tycho', lat: -43.31, lon: -11.36, kind: 'crater',
      name: { it: 'Cratere Tycho', en: 'Tycho crater' },
      desc: { it: '85 km di diametro, giovane (108 milioni di anni): i suoi raggi chiari si estendono per oltre 1.500 km ed erano visibili ad Apollo 17.', en: '85 km wide and young (108 million years): its bright rays stretch over 1,500 km and were visible from Apollo 17.' },
      source: 'https://science.nasa.gov/moon/tycho-crater/' },
    { id: 'copernicus', lat: 9.62, lon: -20.08, kind: 'crater',
      name: { it: 'Cratere Copernico', en: 'Copernicus crater' },
      desc: { it: '93 km di diametro con pareti terrazzate: chiamato \u201cil monumento\u201d per la sua battuta di 3,8 km.', en: '93 km wide with terraced walls; nicknamed \u201cthe monument\u201d for its 3.8 km deep floor.' },
      source: 'https://science.nasa.gov/moon/copernicus-crater/' },
    { id: 'tranquillitatis', lat: 8.5, lon: 31.4, kind: 'mare',
      name: { it: 'Mare Tranquillitatis', en: 'Sea of Tranquility' },
      desc: { it: 'Il \u201cmare\u201d dell\u2019allunaggio di Apollo 11: una pianura di basalto solidificato grande quanto il Mar Rosso.', en: 'Apollo 11\u2019s landing sea: a plain of solidified basalt about the size of the Red Sea.' },
      source: 'https://www.nasa.gov/history/apollo/apollo-11/' },
    { id: 'imbrium', lat: 32.8, lon: -15.6, kind: 'mare',
      name: { it: 'Mare Imbrium', en: 'Mare Imbrium' },
      desc: { it: 'Formato da un impatto gigante ~3,9 miliardi di anni fa; 1.145 km di diametro, contiene il Montes Apenninus.', en: 'Formed by a giant impact ~3.9 billion years ago; 1,145 km across, contains the Montes Apenninus.' },
      source: 'https://science.nasa.gov/moon/mare-imbrium/' },
    { id: 'procellarum', lat: 18.4, lon: -57.4, kind: 'mare',
      name: { it: 'Oceanus Procellarum', en: 'Ocean of Storms' },
      desc: { it: 'Il pi\u00f9 grande dei mari lunari (~4.000.000 km\u00b2): qui sono atterrati Luna 9, Luna 13, Surveyor 1/3 e Apollo 12.', en: 'The largest lunar sea (~4,000,000 km²): Luna 9, Luna 13, Surveyor 1/3 and Apollo 12 all landed here.' },
      source: 'https://science.nasa.gov/moon/oceanus-procellarum/' },
    { id: 'crisium', lat: 17.0, lon: 59.1, kind: 'mare',
      name: { it: 'Mare Crisium', en: 'Mare Crisium' },
      desc: { it: 'Mare isolato ben visibile a occhio nudo; qui ha scavato Luna 24 l\u2019ultima carota sovietica.', en: 'A detached mare easy to see with the naked eye; Luna 24 drilled its last core here.' },
      source: 'https://science.nasa.gov/moon/mare-crisium/' },
    { id: 'southpole', lat: -89.5, lon: 0, kind: 'region',
      name: { it: 'Polo sud lunare', en: 'Lunar south pole' },
      desc: { it: 'Regioni in ombra permanente con ghiaccio d\u2019acqua nei crateri (Shackleton, Cabeus): bersaglio di Artemis e Chandrayaan-3.', en: 'Permanently shadowed regions with water ice in craters (Shackleton, Cabeus): target of Artemis and Chandrayaan-3.' },
      source: 'https://science.nasa.gov/moon/water-ice/' },
    { id: 'taitus', lat: 20.19, lon: 30.77, kind: 'valley',
      name: { it: 'Valle Taurus-Littrow', en: 'Taurus-Littrow valley' },
      desc: { it: 'Valle profonda tra due monti dove Apollo 17 ha chiuso l\u2019era delle esplorazioni umane lunari.', en: 'A deep valley between two mountains where Apollo 17 closed the era of human lunar exploration.' },
      source: 'https://www.nasa.gov/history/apollo/apollo-17/' }
  ],

  curiosities: [
    { it: 'La Luna si allontana dalla Terra di circa 3,8 cm all\u2019anno, misurato con riflettori laser lasciati dalle missioni Apollo.',
      en: 'The Moon drifts away from Earth by about 3.8 cm per year, measured with laser retroreflectors left by the Apollo missions.',
      source: 'https://science.nasa.gov/moon/' },
    { it: 'Ha la stessa rotazione sincrona che ci mostra sempre lo stesso lato: il lato nascosto è restato inesplorato fino al 1959.',
      en: 'Tidal locking shows us the same face forever: the far side went unexplored until 1959.',
      source: 'https://science.nasa.gov/moon/tides/' },
    { it: 'La Luna ha \u201ctremori di luna\u201d: i sismometri di Apollo hanno registrato migliaia di piccoli terremoti lunari.',
      en: 'The Moon has \u201cmoonquakes\u201d: Apollo seismometers recorded thousands of small lunar quakes.',
      source: 'https://science.nasa.gov/moon/moonquakes/' },
    { it: 'Un giorno lunare dura circa 29,5 giorni terrestri: il Sole sorge una volta al mese e il buio dura due settimane.',
      en: 'A lunar day lasts about 29.5 Earth days: the Sun rises once a month and night lasts two weeks.',
      source: 'https://science.nasa.gov/moon/phases/' }
  ],

  sources: [
    { label: 'NASA — Moon Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html' },
    { label: 'NASA Science — Moon', url: 'https://science.nasa.gov/moon/' },
    { label: 'NASA — Apollo program', url: 'https://www.nasa.gov/history/programs/apollo/' },
    { label: 'NASA — Artemis', url: 'https://www.nasa.gov/artemis/' },
    { label: 'ESA — Moon Village / esplorazione lunare', url: 'https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Exploration/Moon_Village' },
    { label: 'NASA Images API', url: 'https://images.nasa.gov/docs/images.nasa.gov_api_docs.pdf' }
  ]
};

export default luna;
