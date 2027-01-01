// ============================================================
// ESPLORAZIONE DIDATTICA — dati statici di MARTE
// Fonti: NASA Mars Fact Sheet, NASA Science, ESA. URL verificabili.
// ============================================================

export const marte = {
  id: 'marte',
  name: { it: 'Marte', en: 'Mars' },
  texture: 'Texture/Planets/8k_mars.jpg',
  lowTexture: 'Texture/Planets/2k_mars.jpg',
  intro: {
    it: 'Il pianeta rosso: vulcani giganti, canyon più lunghi degli Stati Uniti, calotte polari e una flotta di rover che lo esplora da decenni.',
    en: 'The red planet: giant volcanoes, canyons longer than the United States, polar caps and a fleet of rovers exploring it for decades.'
  },
  surfaceTitle: { it: 'Sotto un cielo color burro', en: 'Under a butterscotch sky' },
  surfaceSubtitle: {
    it: 'Polvere rossa, rocce basaltiche e un cielo diurno color crema per la polvere sospesa.',
    en: 'Red dust, basaltic rocks and a cream-colored daytime sky from suspended dust.'
  },

    systemTitle: { it: 'Un mondo di roccia e ghiaccio', en: 'A world of rock and ice' },
  physics: {
    radiusKm: 3389.5,
    massKg: 6.4171e23,
    densityGcm3: 3.933,
    gravity: 3.71,
    tempMin: -140,
    tempMax: 30,
    distanceKm: 227900000,
    orbitalPeriodDays: 686.98,
    rotationPeriodDays: 1.026,
    orbitInclinationDeg: 1.85,
    escapeVel: 5.03,
    dayLengthHours: 24.66
  },

  internal: {
    layers: [
      {
        key: 'crust', radiusFrac: 1.0, color: 0xb5533c,
        name: { it: 'Crosta', en: 'Crust' },
        desc: {
          it: 'Spessa in media 24–72 km secondo i dati sismici di InSight, basaltica e ricca di ossidi di ferro: è la ruggine a dare a Marte il suo colore. La dicotomia crostale divide emisfero nord, basso e liscio, da quello sud, alto e craterizzato.',
          en: 'On average 24–72 km thick from InSight seismic data, basaltic and rich in iron oxides: rust gives Mars its color. The crustal dichotomy splits the low, smooth north from the high, cratered south.'
        }
      },
      {
        key: 'mantle', radiusFrac: 0.85, color: 0x8a4a2b,
        name: { it: 'Mantello', en: 'Mantle' },
        desc: {
          it: 'Silicati ricchi di ferro, in gran parte solidi. Il raffreddamento del mantello ha spento il campo magnetico globale miliardi di anni fa, lasciando solo magnetismo residuo nelle rocce antiche.',
          en: 'Iron-rich silicates, mostly solid. Mantle cooling shut down the global magnetic field billions of years ago, leaving only remnant magnetism in ancient rocks.'
        }
      },
      {
        key: 'core', radiusFrac: 0.54, color: 0xd8b23a,
        name: { it: 'Nucleo', en: 'Core' },
        desc: {
          it: 'InSight ha misurato un nucleo liquido di ferro, nichel e zolfo con raggio di circa 1.830 km, più grande e meno denso del previsto: contiene molti elementi leggeri.',
          en: 'InSight measured a liquid iron-nickel-sulfur core about 1,830 km in radius, larger and less dense than expected: it holds many light elements.'
        }
      }
    ]
  },

  atmosphere: {
    name: { it: 'Atmosfera', en: 'Atmosphere' },
    desc: {
      it: 'Sottilissima: pressione media al suolo circa 0,6 kPa, meno dell’1% di quella terrestre. È CO₂ al 95%, con azoto e argon. Non trattiene calore né scherma dalle radiazioni, ma basta per tempeste di polvere che a volte avvolgono l’intero pianeta per mesi. Di giorno il cielo è color burro, al tramonto intorno al Sole diventa azzurro.',
      en: 'Very thin: mean surface pressure about 0.6 kPa, under 1% of Earth’s. It is 95% CO₂, with nitrogen and argon. It holds little heat and shields nothing, but it is enough for dust storms that sometimes wrap the whole planet for months. The daytime sky is butterscotch; at sunset it turns blue around the Sun.'
    }
  },

  missions: [
    { id: 'viking1', year: 1976, lat: 22.48, lon: -47.97, status: 'past',
      name: 'Viking 1 (USA)',
      note: { it: 'Primo atterraggio riuscito su Marte e prime foto a colori dalla superficie; cercò tracce di vita con risultati ambigui.', en: 'First successful Mars landing and first color surface photos; searched for life with ambiguous results.' },
      source: 'https://science.nasa.gov/mission/viking-1/',
      model3d: { short: 'VL', url: 'models/viking-lander.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'pathfinder', year: 1997, lat: 19.13, lon: -33.22, status: 'past',
      name: 'Mars Pathfinder / Sojourner (USA)',
      note: { it: 'Primo rover su Marte: Sojourner, grande come un forno a microonde, dimostrò che i rover funzionano.', en: 'First Mars rover: microwave-sized Sojourner proved rovers work.' },
      source: 'https://science.nasa.gov/mission/mars-pathfinder/' },
    { id: 'spirit', year: 2004, lat: -14.57, lon: 175.48, status: 'past',
      name: 'Spirit (USA)',
      note: { it: 'Rover gemello di Opportunity nel cratere Gusev; trovò prove di acqua passata e restò attivo fino al 2010.', en: 'Opportunity’s twin in Gusev crater; found evidence of past water, active until 2010.' },
      source: 'https://science.nasa.gov/mission/mars-exploration-rovers-spirit-and-opportunity/' },
    { id: 'opportunity', year: 2004, lat: -1.95, lon: -5.53, status: 'past',
      name: 'Opportunity (USA)',
      note: { it: 'Doveva durare 90 giorni, ha lavorato quasi 15 anni percorrendo oltre 45 km: record di distanza su un altro mondo.', en: 'Planned for 90 days, it worked nearly 15 years and drove over 45 km: the off-world distance record.' },
      source: 'https://science.nasa.gov/mission/mars-exploration-rovers-spirit-and-opportunity/',
      model3d: { short: 'OPP', url: 'models/opportunity.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'phoenix', year: 2008, lat: 68.22, lon: -125.7, status: 'past',
      name: 'Phoenix (USA)',
      note: { it: 'Atterrato vicino al polo nord, ha scavato ghiaccio d’acqua appena sotto la superficie.', en: 'Landed near the north pole and dug up water ice just below the surface.' },
      source: 'https://science.nasa.gov/mission/phoenix/' },
    { id: 'curiosity', year: 2012, lat: -4.59, lon: 137.44, status: 'past',
      name: 'Curiosity (USA)',
      note: { it: 'Rover grande come un’auto nel cratere Gale: ha trovato un antico lago abitabile e molecole organiche; ancora attivo.', en: 'Car-sized rover in Gale crater: found an ancient habitable lake and organic molecules; still active.' },
      source: 'https://science.nasa.gov/mission/msl-curiosity/',
      model3d: { short: 'CUR', url: 'models/curiosity.glb', credit: 'NASA Science', license: 'Free and without copyright (NASA)' } },
    { id: 'insight', year: 2018, lat: 4.5, lon: 135.9, status: 'past',
      name: 'InSight (USA)',
      note: { it: 'Sismometro e sonda termica: ha misurato marsquakes e la struttura interna, nucleo compreso.', en: 'Seismometer and heat probe: measured marsquakes and the internal structure, core included.' },
      source: 'https://science.nasa.gov/mission/insight/' },
    { id: 'perseverance', year: 2021, lat: 18.44, lon: 77.45, status: 'past',
      name: 'Perseverance + Ingenuity (USA)',
      note: { it: 'Nel cratere Jezero raccoglie campioni per un futuro ritorno a Terra; Ingenuity è stato il primo elicottero su un altro pianeta.', en: 'In Jezero crater it caches samples for a future return to Earth; Ingenuity was the first helicopter on another planet.' },
      source: 'https://science.nasa.gov/mission/mars-2020-perseverance/',
      model3d: { short: 'PER', url: 'models/perseverance.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'zhurong', year: 2021, lat: 25.07, lon: 109.93, status: 'past',
      name: 'Zhurong (Cina)',
      note: { it: 'Primo rover cinese su Marte, nella pianura Utopia; ha cercato ghiaccio sotterraneo con un radar.', en: 'China’s first Mars rover, in Utopia Planitia; searched for subsurface ice with radar.' },
      source: 'https://en.wikipedia.org/wiki/Zhurong_(rover)' }
  ],

  atlas: [
    { id: 'olympus', lat: 18.65, lon: -133.8, kind: 'volcano',
      name: { it: 'Olympus Mons', en: 'Olympus Mons' },
      desc: { it: 'Il vulcano più grande del Sistema Solare: circa 600 km di diametro, grande come la Francia, e 21,9 km di altezza, due volte e mezzo l’Everest. Le pendici sono così dolci che dalla cima non si vedrebbe il bordo: l’orizzonte è oltre la curvatura del pianeta.', en: 'The largest volcano in the Solar System: about 600 km across, the size of France, and 21.9 km high, two and a half Everests. Its slopes are so gentle that from the summit you could not see the edge.' },
      source: 'https://science.nasa.gov/mars/' },
    { id: 'valles', lat: -13.9, lon: -59.2, kind: 'canyon',
      name: { it: 'Valles Marineris', en: 'Valles Marineris' },
      desc: { it: 'Sistema di canyon lungo circa 4.000 km, largo fino a 200 e profondo fino a 7: da un capo all’altro coprirebbe gli Stati Uniti. Non è scavato da un fiume ma da fratture della crosta legate al rigonfiamento vulcanico di Tharsis.', en: 'A canyon system about 4,000 km long, up to 200 km wide and 7 km deep: it would span the United States. It was not carved by a river but by crustal fractures from the Tharsis volcanic bulge.' },
      source: 'https://science.nasa.gov/mars/' },
    { id: 'hellas', lat: -42.4, lon: 70.5, kind: 'crater',
      name: { it: 'Bacino Hellas', en: 'Hellas Basin' },
      desc: { it: 'Uno dei più grandi bacini da impatto visibili: circa 2.300 km di diametro e 7 km di profondità. Sul fondo la pressione atmosferica è la più alta di Marte, tanto che in estate potrebbe esistere acqua liquida transitoria.', en: 'One of the largest visible impact basins: about 2,300 km across and 7 km deep. Its floor has Mars’s highest atmospheric pressure, where transient liquid water might exist in summer.' },
      source: 'https://science.nasa.gov/mars/' },
    { id: 'jezero', lat: 18.38, lon: 77.58, kind: 'crater',
      name: { it: 'Cratere Jezero', en: 'Jezero crater' },
      desc: { it: 'Antico lago con un delta fluviale ben conservato: per questo è stato scelto per Perseverance. Le argille del delta sono tra i posti migliori per cercare tracce di vita passata.', en: 'An ancient lake with a well-preserved river delta: that is why Perseverance was sent here. Its delta clays are among the best places to search for past life.' },
      source: 'https://science.nasa.gov/mission/mars-2020-perseverance/' },
    { id: 'gale', lat: -5.4, lon: 137.8, kind: 'crater',
      name: { it: 'Cratere Gale', en: 'Gale crater' },
      desc: { it: 'Cratere di 154 km con al centro il monte Sharp, alto 5,5 km: strati sedimentari che raccontano miliardi di anni di laghi e fiumi. Curiosity lo sta scalando dal 2014.', en: 'A 154 km crater with 5.5 km Mount Sharp at its center: sedimentary layers recording billions of years of lakes and rivers. Curiosity has been climbing it since 2014.' },
      source: 'https://science.nasa.gov/mission/msl-curiosity/' },
    { id: 'northpole', lat: 88, lon: 0, kind: 'region',
      name: { it: 'Calotta polare nord', en: 'North polar cap' },
      desc: { it: 'Strati di ghiaccio d’acqua e polvere spessi chilometri, con una copertura stagionale di ghiaccio secco (CO₂). Gli strati registrano i cicli climatici di Marte come gli anelli di un albero.', en: 'Kilometers of layered water ice and dust, with a seasonal dry-ice (CO₂) cover. The layers record Mars’s climate cycles like tree rings.' },
      source: 'https://science.nasa.gov/mars/' },
    { id: 'tharsis', lat: 0, lon: -112, kind: 'region',
      name: { it: 'Tharsis', en: 'Tharsis' },
      desc: { it: 'Immense rigonfiamento vulcanico grande come un continente, con tre vulcani allineati (Arsia, Pavonis, Ascraeus) più Olympus Mons. Il suo peso ha deformato l’intero pianeta.', en: 'A continent-sized volcanic bulge with three aligned volcanoes (Arsia, Pavonis, Ascraeus) plus Olympus Mons. Its weight deformed the whole planet.' },
      source: 'https://science.nasa.gov/mars/' },
    { id: 'elysium', lat: 25, lon: 147, kind: 'region',
      name: { it: 'Elysium Planitia', en: 'Elysium Planitia' },
      desc: { it: 'Pianura equatoriale dove è atterrato InSight: scelta perché piatta, sicura e senza rocce, il “parcheggio” perfetto per un sismometro.', en: 'The equatorial plain where InSight landed: chosen for being flat, safe and rock-free, the perfect “parking lot” for a seismometer.' },
      source: 'https://science.nasa.gov/mission/insight/' }
  ],

  curiosities: [
    { it: 'Un giorno marziano (sol) dura 24 ore e 37 minuti: i team dei rover vivono su “tempo marziano”, con orologi che slittano ogni giorno.',
      en: 'A Martian day (sol) lasts 24 hours 37 minutes: rover teams live on “Mars time”, with clocks slipping every day.',
      source: 'https://science.nasa.gov/mars/' },
    { it: 'Al tramonto il cielo intorno al Sole diventa azzurro: la polvere rossa diffonde la luce in modo opposto rispetto alla Terra.',
      en: 'At sunset the sky around the Sun turns blue: red dust scatters light the opposite way from Earth.',
      source: 'https://science.nasa.gov/mars/' },
    { it: 'Marte ha due lune piccole e irregolari, Fobos e Deimos, probabilmente asteroidi catturati. Fobos si sta avvicinando e un giorno si frantumerà in un anello.',
      en: 'Mars has two small irregular moons, Phobos and Deimos, probably captured asteroids. Phobos is spiraling in and will one day break into a ring.',
      source: 'https://science.nasa.gov/mars/moons/' },
    { it: 'La gravità è il 38% di quella terrestre: un salto su Marte sarebbe circa due volte e mezzo più alto che sulla Terra.',
      en: 'Gravity is 38% of Earth’s: a jump on Mars would be about two and a half times higher than on Earth.',
      source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html' }
  ],

  sources: [
    { label: 'NASA — Mars Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html' },
    { label: 'NASA Science — Mars', url: 'https://science.nasa.gov/mars/' },
    { label: 'NASA — Perseverance', url: 'https://science.nasa.gov/mission/mars-2020-perseverance/' },
    { label: 'NASA — Curiosity', url: 'https://science.nasa.gov/mission/msl-curiosity/' },
    { label: 'NASA — InSight (struttura interna)', url: 'https://science.nasa.gov/mission/insight/' },
    { label: 'ESA — Mars Express / ExoMars', url: 'https://www.esa.int/Science_Exploration/Space_Science/Mars_Express' }
  ]
};

export default marte;
