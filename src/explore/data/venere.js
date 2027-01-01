// ESPLORAZIONE DIDATTICA — VENERE. Fonti: NASA Venus Fact Sheet, NASA Science, ESA.
export const venere = {
  id: 'venere', name: { it: 'Venere', en: 'Venus' },
  texture: 'Texture/Planets/4k_venus_atmosphere.jpg', lowTexture: 'Texture/Planets/2k_venus_atmosphere.jpg',
  intro: { it: 'Il pianeta più caldo: una serra infernale di CO₂ e acido solforico, grande quasi come la Terra ma ruotato al contrario.', en: 'The hottest planet: a hellish CO₂ and sulfuric-acid greenhouse, almost Earth-sized but spinning backwards.' },
  surfaceTitle: { it: 'Sotto le nubi di acido', en: 'Under acid clouds' },
  surfaceSubtitle: { it: 'La superficie si vede solo col radar: vulcani, pianure di lava e pressione da fondo oceanico.', en: 'The surface is visible only by radar: volcanoes, lava plains and deep-ocean pressure.' },
    systemTitle: { it: 'Un mondo di roccia e serra', en: 'A world of rock and greenhouse' },
  physics: { radiusKm: 6051.8, massKg: 4.8673e24, densityGcm3: 5.243, gravity: 8.87, tempMin: 437, tempMax: 497, distanceKm: 108200000, orbitalPeriodDays: 224.701, rotationPeriodDays: -243.025, orbitInclinationDeg: 3.39, escapeVel: 10.36, dayLengthHours: 2802 },
  internal: { layers: [
    { key: 'crust', radiusFrac: 1.0, color: 0xc47a3a, name: { it: 'Crosta', en: 'Crust' }, desc: { it: 'Basaltica, senza tettonica a placche attiva: il calore interno esce con episodi vulcanici globali che ringiovaniscono la superficie, vecchia in media solo 300–600 milioni di anni.', en: 'Basaltic, with no active plate tectonics: internal heat escapes through global volcanic episodes that resurface the planet; the surface averages only 300–600 million years old.' } },
    { key: 'mantle', radiusFrac: 0.9, color: 0xa85a2b, name: { it: 'Mantello', en: 'Mantle' }, desc: { it: 'Silicati caldi e lenti; pennacchi mantellici alimentano coronae e grandi vulcani a scudo. Alcuni potrebbero essere attivi oggi.', en: 'Hot, slow silicates; mantle plumes feed coronae and large shield volcanoes. Some may be active today.' } },
    { key: 'core', radiusFrac: 0.5, color: 0xd8b23a, name: { it: 'Nucleo', en: 'Core' }, desc: { it: 'Ferro-nichel, probabilmente almeno in parte liquido, ma senza dinamo attiva: Venere non ha campo magnetico intrinseco apprezzabile.', en: 'Iron-nickel, probably at least partly liquid, but with no active dynamo: Venus has no appreciable intrinsic magnetic field.' } }
  ]},
  atmosphere: { name: { it: 'Atmosfera', en: 'Atmosphere' }, desc: { it: 'CO₂ al 96,5%, pressione al suolo circa 92 volte quella terrestre, temperatura media 464 °C: abbastanza da fondere il piombo. Nubi di acido solforico ruotano in 4 giorni, molto più in fretta del pianeta: è la “super-rotazione”.', en: '96.5% CO₂, surface pressure about 92 times Earth’s, mean temperature 464 °C: enough to melt lead. Sulfuric-acid clouds circle in 4 days, far faster than the planet: “super-rotation”.' } },
  missions: [
    { id: 'venera7', year: 1970, lat: -5, lon: 351, status: 'past', name: 'Venera 7 (URSS)', note: { it: 'Prima sonda a trasmettere da un altro pianeta, per 23 minuti deboli segnali dalla superficie.', en: 'First probe to transmit from another planet, 23 minutes of weak surface signals.' }, source: 'https://science.nasa.gov/mission/venera-7/' },
    { id: 'venera13', year: 1982, lat: -7.5, lon: 303, status: 'past', name: 'Venera 13 (URSS)', note: { it: 'Foto a colori e analisi del suolo: sopravvisse 127 minuti, record sulla superficie venusiana.', en: 'Color photos and soil analysis: survived 127 minutes, a Venus surface record.' }, source: 'https://science.nasa.gov/mission/venera-13/' },
    { id: 'magellan', year: 1990, lat: 0, lon: 0, status: 'past', name: 'Magellan (USA)', note: { it: 'Mappatura radar globale (1990–1994): la mappa della superficie che usiamo ancora oggi.', en: 'Global radar mapping (1990–1994): the surface map we still use today.' }, source: 'https://science.nasa.gov/mission/magellan/' },
    { id: 'venusexpress', year: 2006, lat: 85, lon: 0, status: 'past', name: 'Venus Express (ESA)', note: { it: 'Orbiter europeo 2006–2014: vortici polari, super-rotazione e indizi di vulcanismo attivo.', en: 'European orbiter 2006–2014: polar vortices, super-rotation and hints of active volcanism.' }, source: 'https://www.esa.int/Science_Exploration/Space_Science/Venus_Express' },
    { id: 'veritas', year: 2031, lat: 0, lon: 90, status: 'future', name: 'VERITAS (NASA)', note: { it: 'Orbiter radar ad alta risoluzione per capire perché Venere e Terra hanno preso strade opposte.', en: 'High-resolution radar orbiter to learn why Venus and Earth took opposite paths.' }, source: 'https://science.nasa.gov/mission/veritas/' },
    { id: 'envision', year: 2031, lat: 0, lon: -90, status: 'future', name: 'EnVision (ESA)', note: { it: 'Orbiter europeo con radar e spettrometri: attività geologica e storia dell’atmosfera.', en: 'European orbiter with radar and spectrometers: geological activity and atmospheric history.' }, source: 'https://www.esa.int/Science_Exploration/Space_Science/EnVision' }
  ],
  atlas: [
    { id: 'maat', lat: 0.5, lon: 194.6, kind: 'volcano', name: { it: 'Maat Mons', en: 'Maat Mons' }, desc: { it: 'Vulcano a scudo alto circa 8 km, tra i più grandi; dati Magellan suggeriscono un’eruzione recente o in corso.', en: 'An ~8 km shield volcano, among the largest; Magellan data suggest a recent or ongoing eruption.' }, source: 'https://science.nasa.gov/venus/' },
    { id: 'ishtar', lat: 70, lon: 28, kind: 'region', name: { it: 'Ishtar Terra', en: 'Ishtar Terra' }, desc: { it: 'Altipiano grande come l’Australia con i Montes Maxwell, le montagne più alte di Venere: circa 11 km.', en: 'A continent-sized highland with Maxwell Montes, Venus’s highest mountains at about 11 km.' }, source: 'https://science.nasa.gov/venus/' },
    { id: 'aphrodite', lat: -5, lon: 105, kind: 'region', name: { it: 'Aphrodite Terra', en: 'Aphrodite Terra' }, desc: { it: 'Il più grande altipiano, lungo circa 10.000 km all’equatore, con fratture e vulcani.', en: 'The largest highland, about 10,000 km long along the equator, with fractures and volcanoes.' }, source: 'https://science.nasa.gov/venus/' },
    { id: 'beta', lat: 25, lon: 283, kind: 'region', name: { it: 'Beta Regio', en: 'Beta Regio' }, desc: { it: 'Regione vulcanica con Theia e Rhea Mons, dove atterrarono le Venera.', en: 'Volcanic region with Theia and Rhea Mons, where the Venera probes landed.' }, source: 'https://science.nasa.gov/venus/' },
    { id: 'coronae', lat: -30, lon: 200, kind: 'region', name: { it: 'Coronae', en: 'Coronae' }, desc: { it: 'Strutture circolari larghe centinaia di km, impronte di pennacchi mantellici che sollevano e fratturano la crosta.', en: 'Circular structures hundreds of km wide, footprints of mantle plumes lifting and fracturing the crust.' }, source: 'https://science.nasa.gov/venus/' },
    { id: 'tesserae', lat: 60, lon: 120, kind: 'region', name: { it: 'Tesserae', en: 'Tesserae' }, desc: { it: 'Terreni deformati in ogni direzione, forse i resti di antichi continenti e di un oceano primordiale.', en: 'Terrains deformed in every direction, possibly remnants of ancient continents and a primordial ocean.' }, source: 'https://science.nasa.gov/venus/' }
  ],
  curiosities: [
    { it: 'Venere ruota al contrario e lentissimamente: un giorno siderale dura 243 giorni terrestri, più dell’anno (225). Il Sole sorge a ovest.', en: 'Venus spins backwards and very slowly: a sidereal day lasts 243 Earth days, longer than its year (225). The Sun rises in the west.', source: 'https://science.nasa.gov/venus/' },
    { it: 'È il pianeta più caldo pur non essendo il più vicino al Sole: l’effetto serra della CO₂ ha vinto su tutto.', en: 'It is the hottest planet despite not being closest to the Sun: the CO₂ greenhouse wins over everything.', source: 'https://science.nasa.gov/venus/' },
    { it: 'A circa 50 km di quota, pressione e temperatura sono simili a quelle terrestri: è l’ambiente più “abitabile” del Sistema Solare interno dopo la Terra, acido a parte.', en: 'At about 50 km altitude, pressure and temperature are Earth-like: the most “habitable” environment in the inner Solar System after Earth, acid aside.', source: 'https://science.nasa.gov/venus/' }
  ],
  sources: [
    { label: 'NASA — Venus Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html' },
    { label: 'NASA Science — Venus', url: 'https://science.nasa.gov/venus/' },
    { label: 'ESA — Venus Express', url: 'https://www.esa.int/Science_Exploration/Space_Science/Venus_Express' },
    { label: 'ESA — EnVision', url: 'https://www.esa.int/Science_Exploration/Space_Science/EnVision' }
  ]
};
export default venere;
