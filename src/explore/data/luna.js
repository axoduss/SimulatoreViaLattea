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

    systemTitle: { it: 'Un mondo di roccia', en: 'A world of rock' },
  physics: {
    radiusKm: 1737.4,          // raggio medio equatoriale — NASA Moon Fact Sheet
    massKg: 7.342e22,          // NASA Moon Fact Sheet
    densityGcm3: 3.344,        // g/cm³ — NASA Moon Fact Sheet
    gravity: 1.62,             // m/s², ~1/6 della gravità terrestre
    tempMin: -173,             // °C, notte al polo/equatore
    tempMax: 127,              // °C, giorno equatoriale
    distanceKm: 384400,        // semiasse medio
    orbitalPeriodDays: 27.322, // periodo siderale
    rotationPeriodDays: 27.322,// rotazione sincrona
    orbitInclinationDeg: 5.145,// rispetto all'eclittica — NASA Moon Fact Sheet
    escapeVel: 2.38,           // km/s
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

  models: [
    { name: 'Apollo Lunar Module', short: 'LM', file: 'apollo-lunar-module.glb',
      desc: 'Luna · missioni Apollo', source: 'https://github.com/nasa/NASA-3D-Resources',
      credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' },
    { name: 'Lunar Reconnaissance Orbiter', short: 'LRO', file: 'lunar-reconnaissance-orbiter.glb',
      desc: 'Luna · orbita lunare dal 2009', source: 'https://science.nasa.gov/mission/lro/',
      credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' }
  ],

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
      note: { it: 'Mare Tranquillitatis: primi passi umani su un altro corpo celeste. Armstrong e Aldrin passarono 21 ore e 36 minuti sulla superficie, raccolsero 21,5 kg di campioni e lasciaronò un riflettore laser e una targa commemorativa; Michael Collins rimase in orbita sul modulo di comando Columbia.', en: 'Mare Tranquillitatis: first human footsteps on another world. Armstrong and Aldrin spent 21 hours 36 minutes on the surface, collected 21.5 kg of samples, and left a laser retroreflector and a commemorative plaque; Michael Collins stayed in orbit aboard Columbia.' },
      source: 'https://www.planetary.org/space-missions/apollo-11' },
    { id: 'apollo12', year: 1969, lat: -3.01, lon: -23.42, status: 'past',
      name: 'Apollo 12 (USA)',
      note: { it: 'Allunaggio di precisione vicino alla sonda Surveyor 3, nel Oceanus Procellarum.', en: 'Precision landing next to Surveyor 3 in Oceanus Procellarum.' },
      source: 'https://www.planetary.org/space-missions/apollo-12' },
    { id: 'apollo14', year: 1971, lat: -9.68, lon: 17.47,  status: 'past',
      name: 'Apollo 14 (USA)',
      note: { it: 'Fra Mauro: prima camminata di Shepherd, esperimenti di sismologia.', en: 'Fra Mauro: Shepard\u2019s walk, seismology experiments.' },
      source: 'https://www.planetary.org/space-missions/apollo-14' },
    { id: 'apollo15', year: 1971, lat: 26.13, lon: 3.63,   status: 'past',
      name: 'Apollo 15 (USA)',
      note: { it: 'Prima missione con rover lunare, ai piedi degli Appennini (Hadley Rille).', en: 'First mission with a lunar rover, at the foot of the Apennines (Hadley Rille).' },
      source: 'https://www.planetary.org/space-missions/apollo-15' },
    { id: 'apollo16', year: 1972, lat: -9.0,  lon: 15.5,   status: 'past',
      name: 'Apollo 16 (USA)',
      note: { it: 'Primo esplorazione delle altelune (cratere Descartes).', en: 'First exploration of the lunar highlands (Descartes crater).' },
      source: 'https://www.planetary.org/space-missions/apollo-16' },
    { id: 'apollo17', year: 1972, lat: 20.19, lon: 30.77,  status: 'past',
      name: 'Apollo 17 (USA)',
      note: { it: 'Taurus-Littrow: ultima missione con equipaggio. Schmitt e Cernan percorsero circa 30 km con il rover, passarono oltre 22 ore fuori dal modulo e raccolsero 110,5 kg di campioni, il carico più ricco del programma Apollo.', en: 'Taurus-Littrow: last crewed mission. Schmitt and Cernan drove about 30 km with the rover, spent over 22 hours on EVA and collected 110.5 kg of samples, the richest haul of the Apollo program.' },
      source: 'https://www.planetary.org/space-missions/apollo-17' },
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
      name: 'Chang’e 3 / Yutu (Cina)',
      note: { it: 'Primo allunaggio morbido in 37 anni, nel Mare Imbrium.', en: 'First soft landing in 37 years, in Mare Imbrium.' },
      source: 'https://www.planetary.org/space-missions/change-4' },
    { id: 'change4', year: 2019, lat: -45.5, lon: 177.6, status: 'past',
      name: 'Chang’e 4 / Yutu-2 (Cina)',
      note: { it: 'Primo allunaggio sul lato nascosto, nel cratere Von Kármán.', en: 'First landing on the far side, in Von Kármán crater.' },
      source: 'https://www.planetary.org/space-missions/change-4' },
    { id: 'change5', year: 2020, lat: 43.06, lon: -51.92, status: 'past',
      name: 'Chang’e 5 (Cina)',
      note: { it: 'Ritorno di 1.731 g di campioni giovani (2 miliardi di anni) dall\u2019Oceanus Procellarum.', en: 'Returned 1,731 g of young samples (2 billion years) from Oceanus Procellarum.' },
      source: 'https://www.planetary.org/space-missions/change-5' },
    { id: 'change6', year: 2024, lat: -41.64, lon: -154.0, status: 'past',
      name: 'Chang\u2019e 6 (Cina)',
      note: { it: 'Primi campioni dal lato nascosto (bacino di South Pole–Aitken).', en: 'First samples from the far side (South Pole–Aitken basin).' },
      source: 'https://www.planetary.org/space-missions/change-6' },
    { id: 'chandrayaan3', year: 2023, lat: -69.37, lon: 32.32, status: 'past',
      name: 'Chandrayaan-3 / Vikram (India)',
      note: { it: 'Primo allunaggio vicino al polo sud lunare.', en: 'First landing near the lunar south pole.' },
      source: 'https://www.isro.gov.in/Chandrayaan3.html' },
    { id: 'slim', year: 2024, lat: -13.32, lon: 25.25, status: 'past',
      name: 'SLIM (Giappone, JAXA)',
      note: { it: 'Allunaggio di precisione a circa 55 m dal punto scelto, sul bordo del cratere Shioli.', en: 'Precision landing within about 55 m of the target, near Shioli crater rim.' },
      source: 'https://global.jaxa.jp/projects/sas/slim/' },
    { id: 'artemis', year: 2027, lat: -85, lon: 0, status: 'future',
      name: 'Artemis III (USA, NASA)',
      note: { it: 'Programmata: ritorno degli astronauti vicino al polo sud lunare, con la prima donna sulla Luna. L’area scelta contiene ghiaccio d’acqua nei crateri in ombra permanente, la risorsa chiave per una presenza sostenuta.', en: 'Planned: astronauts return near the lunar south pole, with the first woman on the Moon. The target area holds water ice in permanently shadowed craters, the key resource for a sustained presence.' },
      source: 'https://www.nasa.gov/artemis/' },
    { id: 'artemisbase', year: 2030, lat: -88, lon: 45, status: 'future',
      name: 'Artemis Base Camp (futuro)',
      note: { it: 'Presenza sostenuta prevista al polo sud: habitat, rover e produzione di ghiaccio d\u2019acqua.', en: 'Planned sustained presence at the south pole: habitat, rover and water-ice production.' },
      source: 'https://www.nasa.gov/humans-in-space/artemis/' }
  ],

  atlas: [
    { id: 'tycho', lat: -43.31, lon: -11.36, kind: 'crater',
      name: { it: 'Cratere Tycho', en: 'Tycho crater' },
      desc: { it: '85 km di diametro e solo circa 108 milioni di anni: uno dei crateri più giovani e brillanti della Luna. I suoi raggi chiari di materiale espulso si estendono per oltre 1.500 km, superando in lunghezza il raggio lunare stesso, ed erano perfettamente visibili agli astronauti di Apollo 17. Al centro culmina un picco roccioso di circa 2 km, formatosi dal rimbalzo del suolo durante l’impatto. Le foto del ranger 7, che vi si schiantò nel 1964, inaugurarono la fotografia lunare ravvicinata.', en: '85 km across and only about 108 million years old: one of the youngest and brightest craters on the Moon. Its bright rays of ejecta stretch over 1,500 km — longer than the lunar radius itself — and were plainly visible to the Apollo 17 astronauts. At its center rises a ~2 km central peak, rebounded from the floor during the impact. Ranger 7 crashed here in 1964, opening the era of close-up lunar photography.' },
      source: 'https://en.wikipedia.org/wiki/Tycho_(lunar_crater)' },
    { id: 'copernicus', lat: 9.62, lon: -20.08, kind: 'crater',
      name: { it: 'Cratere Copernico', en: 'Copernicus crater' },
      desc: { it: '93 km di diametro con pareti terrazzate profonde fino a 3,8 km: per questo è soprannominato “il monumento”. Situato proprio all’equatore, è considerato il cratere più riconoscibile della Luna. Osservato da Galileo nel 1610, fu mappato in dettaglio dall’osservatorio di Varsavia nel 1647. I rimbalzi di luce e ombra al tramonto lunare lo rendono uno spettacolo anche con un piccolo telescopio.', en: '93 km across with terraced walls plunging up to 3.8 km deep, hence the nickname “the monument”. Sitting almost exactly on the equator, it is often called the Moon’s most recognizable crater. Observed by Galileo in 1610 and carefully mapped by Johannes Hevelius in 1647, its play of light and shadow at lunar sunset makes it a spectacle even in a small telescope.' },
      source: 'https://science.nasa.gov/moon/copernicus-crater/' },
    { id: 'tranquillitatis', lat: 8.5, lon: 31.4, kind: 'mare',
      name: { it: 'Mare Tranquillitatis', en: 'Sea of Tranquility' },
      desc: { it: 'Il “mare” dell’allunaggio di Apollo 11, una pianura di basalto solidificato grande circa quanto il Mar Rosso (circa 873 km di diametro). Il suolo qui è unico: una crosta sottile ricoperta di polvere grigia e boulders, scelta proprio perché piana e prevedibile. La spirale dell’allunaggio fu visibile a occhio nudo dalla Terra: Eagle si pose a circa 20 secondi di carburante dal limite. Le onde radio riflettute dai riflettori laser lasciati da Armstrong e Aldrin misurano ancora oggi la distanza Terra–Luna con precisione millimetrica.', en: 'Apollo 11’s landing sea, a plain of solidified basalt roughly the size of the Red Sea (about 873 km across). Its ground is unusual: a thin crust of gray dust and boulders, chosen for being flat and predictable. Eagle touched down with roughly 20 seconds of fuel to spare — a landing watched on live TV by 600 million people. The laser retroreflectors left by Armstrong and Aldrin still measure the Earth–Moon distance to millimeter precision today.' },
      source: 'https://www.planetary.org/space-missions/apollo-11' },
    { id: 'imbrium', lat: 32.8, lon: -15.6, kind: 'mare',
      name: { it: 'Mare Imbrium', en: 'Mare Imbrium' },
      desc: { it: 'Formato da un impatto gigante circa 3,9 miliardi di anni fa, con 1.145 km di diametro: è il mare più grande situato interamente sul lato visibile. Lo contiene il Montes Apenninus, catena montuosa che raggiunge i 5.400 m di altezza, formata dall’onda d’urto dell’impatto. Qui sono atterrati Apollo 15 (ai piedi degli Appennini, presso Hadley Rille) e il rover sovietico Lunokhod 1, che nel 1970-71 percorse circa 10,5 km di superficie.', en: 'Formed by a giant impact ~3.9 billion years ago and 1,145 km across: the largest mare entirely on the near side. It hosts the Montes Apenninus, a mountain range up to 5,400 m high carved by the impact shockwave. Apollo 15 landed at its foot (near Hadley Rille) and the Soviet rover Lunokhod 1 drove about 10.5 km across it in 1970–71.' },
      source: 'https://en.wikipedia.org/wiki/Mare_Imbrium' },
    { id: 'procellarum', lat: 18.4, lon: -57.4, kind: 'mare',
      name: { it: 'Oceanus Procellarum', en: 'Ocean of Storms' },
      desc: { it: 'Il più grande dei mari lunari, circa 4.000.000 km²: una vasta regione vulcanica dove si concentrano i basalti più giovani della Luna. Qui sono atterrati Luna 9, Luna 13, i Surveyor 1 e 3 e Apollo 12, che si pose a soli 163 m dalla sonda Surveyor 3 (riportandone a Terra una telecamera). Le missioni di Chang’e 5 nel 2020 hanno prelevato qui campioni di soli 2 miliardi di anni, i più giovani mai riportati.', en: 'The largest lunar sea (~4,000,000 km²), a vast volcanic region hosting the Moon’s youngest basalts. Luna 9, Luna 13, Surveyors 1 and 3 and Apollo 12 landed here — Apollo 12 just 163 m from Surveyor 3, whose camera it brought home. Chang’e 5 returned samples from here in 2020, only 2 billion years old, the youngest ever collected.' },
      source: 'https://en.wikipedia.org/wiki/Oceanus_Procellarum' },
    { id: 'crisium', lat: 17.0, lon: 59.1, kind: 'mare',
      name: { it: 'Mare Crisium', en: 'Mare Crisium' },
      desc: { it: 'Mare isolato ben visibile a occhio nudo, circa 556 km di diametro, situato all’estremo est del lato visibile. Qui ha scavato Luna 24 l’ultima carota sovietica (170 g di suolo profondo, nel 1976). Le missioni del programma Lunar Orbiter lo fotografarono in dettaglio negli anni Sessanta, e i suoi bordi mostrano sistemi di frane ( landslide) studiati come esempio di erosione gravitazionale senza atmosfera.', en: 'A detached mare easy to see with the naked eye, about 556 km across, at the far east of the near side. Luna 24 drilled its last core here (170 g of deep soil, 1976). Lunar Orbiter missions photographed it in detail in the 1960s; its rims show landslide systems studied as an example of erosion without atmosphere.' },
      source: 'https://en.wikipedia.org/wiki/Mare_Crisium' },
    { id: 'southpole', lat: -89.5, lon: 0, kind: 'region',
      name: { it: 'Polo sud lunare', en: 'Lunar south pole' },
      desc: { it: 'Regioni in ombra permanente dove la luce del Sole non è mai entrata per miliardi di anni: temperature inferiori a -230 °C e ghiaccio d’acqua nei crateri Shackleton e Cabeus, confermato dalla sonda LCROSS nel 2009. È il bersaglio di Artemis III e di Chandrayaan-3, il primo allunaggio in questa regione (2023). Il ghiaccio è considerato la risorsa più preziosa della Luna: potabile, e fonte di ossigeno e idrogeno per i carburanti.', en: 'Permanently shadowed regions where sunlight has never reached for billions of years: temperatures below -230 °C and water ice in the Shackleton and Cabeus craters, confirmed by the LCROSS impact in 2009. Target of Artemis III and of Chandrayaan-3, the first landing in this region (2023). The ice is considered the Moon’s most valuable resource: drinkable, and a source of oxygen and hydrogen for rocket fuel.' },
      source: 'https://en.wikipedia.org/wiki/Lunar_water' },
    { id: 'taitus', lat: 20.19, lon: 30.77, kind: 'valley',
      name: { it: 'Valle Taurus-Littrow', en: 'Taurus-Littrow valley' },
      desc: { it: 'Valle profonda tra due monti, larga circa 7 km, dove Apollo 17 ha chiuso nel dicembre 1972 l’era delle esplorazioni umane lunari. Gli astronauti Schmitt (l’unico geologo sulla Luna) e Cernan percorsero 30 km con il rover e passarono oltre 22 ore in EVAs esterne. La vallata è ricca di basalto arancione, segno di eruzioni vulcaniche molto antiche, e il terreno si innalza di quasi 2 km sui due lati.', en: 'A deep valley between two mountains, about 7 km wide, where Apollo 17 closed the era of human lunar exploration in December 1972. Astronauts Schmitt (the only geologist on the Moon) and Cernan drove 30 km with the rover and spent over 22 hours outside. The valley is rich in orange volcanic glass, a sign of ancient eruptions, and its walls rise nearly 2 km on either side.' },
      source: 'https://www.planetary.org/space-missions/apollo-17' }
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
      source: 'https://moon.nasa.gov/moon-phases/' }
  ],

  sources: [
    { label: 'NASA — Moon Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html' },
    { label: 'NASA Science — Moon', url: 'https://science.nasa.gov/moon/' },
    { label: 'NASA — Apollo program', url: 'https://www.planetary.org/space-missions/apollo-11' },
    { label: 'NASA — Artemis', url: 'https://www.nasa.gov/artemis/' },
    { label: 'ESA — Moon Village / esplorazione lunare', url: 'https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration' },
    { label: 'NASA Images API', url: 'https://science.nasa.gov/mission/lro/' }
  ]
};

export default luna;
