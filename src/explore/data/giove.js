// ============================================================
// ESPLORAZIONE DIDATTICA — dati statici di GIOVE
// Fonti: NASA Jupiter Fact Sheet, NASA Science, ESA.
// Nota: Giove non ha superficie solida; lat/lon di atlante e
// missioni sono riferiti alle strutture atmosferiche / orbite.
// ============================================================

export const giove = {
  id: 'giove',
  name: { it: 'Giove', en: 'Jupiter' },
  texture: 'Texture/Planets/8k_jupiter.jpg',
  lowTexture: 'Texture/Planets/2k_jupiter.jpg',
  intro: {
    it: 'Il gigante del Sistema Solare: più massiccio di tutti gli altri pianeti messi insieme, con una tempesta grande come la Terra che infuria da secoli.',
    en: 'The giant of the Solar System: more massive than all other planets combined, with a storm the size of Earth raging for centuries.'
  },
  surfaceTitle: { it: 'Sopra le nubi', en: 'Above the clouds' },
  surfaceSubtitle: {
    it: 'Nessuna superficie solida: bande di ammoniaca, getti a 500 km/h e fulmini più potenti di quelli terrestri.',
    en: 'No solid surface: ammonia bands, 500 km/h jets and lightning more powerful than Earth’s.'
  },

    systemTitle: { it: 'Un gigante di idrogeno', en: 'A hydrogen giant' },
  physics: {
    radiusKm: 69911,
    massKg: 1.8982e27,
    densityGcm3: 1.326,
    gravity: 24.79,
    tempMin: -145,
    tempMax: -110,
    distanceKm: 778600000,
    orbitalPeriodDays: 4332.59,
    rotationPeriodDays: 0.414,
    orbitInclinationDeg: 1.3,
    escapeVel: 59.5,
    dayLengthHours: 9.93
  },

  internal: {
    layers: [
      {
        key: 'crust', radiusFrac: 1.0, color: 0xd8b48a,
        name: { it: 'Atmosfera', en: 'Atmosphere' },
        desc: {
          it: 'Idrogeno ed elio con nubi di ammoniaca, idrosolfuro di ammonio e acqua a diverse profondità. Le bande chiare e scure sono correnti a getto che scorrono in direzioni alternate, guidate dalla rotazione rapidissima: un giorno dura meno di 10 ore.',
          en: 'Hydrogen and helium with ammonia, ammonium hydrosulfide and water clouds at different depths. The light and dark bands are jet streams flowing in alternate directions, driven by the very fast rotation: a day lasts under 10 hours.'
        }
      },
      {
        key: 'mantle', radiusFrac: 0.85, color: 0xb07a4a,
        name: { it: 'Idrogeno metallico', en: 'Metallic hydrogen' },
        desc: {
          it: 'A pressioni milioni di volte quella terrestre, l’idrogeno diventa un fluido metallico conduttore: è qui che si genera il campo magnetico più intenso tra i pianeti, circa 20.000 volte quello terrestre in superficie.',
          en: 'At pressures millions of times Earth’s, hydrogen becomes a conducting metallic fluid: this generates the strongest planetary magnetic field, about 20,000 times Earth’s at the surface.'
        }
      },
      {
        key: 'core', radiusFrac: 0.35, color: 0xd8b23a,
        name: { it: 'Nucleo diluito', en: 'Dilute core' },
        desc: {
          it: 'Juno ha scoperto che il nucleo non è una sfera compatta ma “diluito”: elementi pesanti mescolati all’idrogeno fino a circa metà del raggio, forse il risultato di un impatto gigante primordiale.',
          en: 'Juno found the core is not a compact sphere but “dilute”: heavy elements mixed into hydrogen out to about half the radius, possibly the result of a primordial giant impact.'
        }
      }
    ]
  },

  atmosphere: {
    name: { it: 'Atmosfera e magnetosfera', en: 'Atmosphere and magnetosphere' },
    desc: {
      it: 'Idrogeno ~90%, elio ~10%, tracce di metano, ammoniaca e acqua. La Grande Macchia Rossa è un anticiclone grande circa come la Terra, osservato da almeno 190 anni e in lenta contrazione. La magnetosfera è la struttura più grande del Sistema Solare: se fosse visibile, in cielo apparirebbe grande quanto la Luna piena nonostante la distanza.',
      en: 'Hydrogen ~90%, helium ~10%, traces of methane, ammonia and water. The Great Red Spot is an anticyclone about the size of Earth, observed for at least 190 years and slowly shrinking. The magnetosphere is the largest structure in the Solar System: if visible, it would appear as large as the full Moon despite the distance.'
    }
  },

  models: [
    { name: 'Juno', short: 'JUNO', file: 'juno.glb',
      desc: 'Orbita polare di Giove dal 2016 · sonda NASA',
      source: 'https://science.nasa.gov/mission/juno/',
      credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' }
  ],

  missions: [
    { id: 'pioneer10', year: 1973, lat: 0, lon: 0, status: 'past',
      name: 'Pioneer 10 (USA)',
      note: { it: 'Primo sorvolo di Giove: attraversò la fascia degli asteroidi e dimostrò che un veicolo può sopravvivere alle radiazioni gioviane.', en: 'First Jupiter flyby: crossed the asteroid belt and proved a spacecraft can survive Jupiter’s radiation.' },
      source: 'https://science.nasa.gov/mission/pioneer-10/' },
    { id: 'voyager1', year: 1979, lat: -20, lon: -50, status: 'past',
      name: 'Voyager 1 (USA)',
      note: { it: 'Scoprì vulcani attivi su Io e l’anello di Giove; le sue foto mostrarono le bande atmosferiche in movimento.', en: 'Discovered active volcanoes on Io and Jupiter’s ring; its images showed the atmospheric bands in motion.' },
      source: 'https://science.nasa.gov/mission/voyager/',
      model3d: { short: 'VGR', url: 'models/voyager.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'galileo', year: 1995, lat: 0, lon: 100, status: 'past',
      name: 'Galileo (USA)',
      note: { it: 'Primo orbiter di Giove (1995–2003): sganciò una sonda nell’atmosfera e trovò indizi di oceani sotto Europa, Ganimede e Callisto.', en: 'First Jupiter orbiter (1995–2003): dropped an atmospheric probe and found evidence of oceans under Europa, Ganymede and Callisto.' },
      source: 'https://science.nasa.gov/mission/galileo/' },
    { id: 'juno', year: 2016, lat: 85, lon: 0, status: 'past',
      name: 'Juno (USA)',
      note: { it: 'In orbita polare dal 2016: ha mappato gravità e campo magnetico, scoperto il nucleo diluito e i cicloni polari disposti a geometria perfetta.', en: 'In polar orbit since 2016: mapped gravity and magnetic field, discovered the dilute core and geometrically arranged polar cyclones.' },
      source: 'https://science.nasa.gov/mission/juno/',
      model3d: { short: 'JUNO', url: 'models/juno.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'juice', year: 2031, lat: 0, lon: -120, status: 'future',
      name: 'JUICE (ESA)',
      note: { it: 'Lanciata nel 2023, arriverà nel 2031 per studiare Ganimede, Europa e Callisto e i loro oceani sotterranei.', en: 'Launched in 2023, arriving in 2031 to study Ganymede, Europa and Callisto and their subsurface oceans.' },
      source: 'https://www.esa.int/Science_Exploration/Space_Science/Juice' },
    { id: 'europaclipper', year: 2030, lat: -10, lon: 60, status: 'future',
      name: 'Europa Clipper (NASA)',
      note: { it: 'Lanciata nel 2024, arriverà nel 2030: decine di sorvoli ravvicinati di Europa per valutare l’abitabilità del suo oceano.', en: 'Launched in 2024, arriving in 2030: dozens of close Europa flybys to assess its ocean’s habitability.' },
      source: 'https://science.nasa.gov/mission/europa-clipper/' }
  ],

  atlas: [
    { id: 'grs', lat: -20, lon: -50, kind: 'region',
      name: { it: 'Grande Macchia Rossa', en: 'Great Red Spot' },
      desc: { it: 'Anticiclone grande circa 16.000 km, più largo della Terra, con venti fino a 430 km/h. Osservata con continuità dal 1831, si sta restringendo e diventando più circolare.', en: 'An anticyclone about 16,000 km wide, wider than Earth, with winds up to 430 km/h. Observed continuously since 1831, it is shrinking and becoming rounder.' },
      source: 'https://science.nasa.gov/jupiter/' },
    { id: 'equatorial', lat: 0, lon: 0, kind: 'region',
      name: { it: 'Zona equatoriale', en: 'Equatorial zone' },
      desc: { it: 'Banda chiara di nubi alte di ammoniaca, con pennacchi che salgono dall’interno caldo. I getti equatoriali raggiungono circa 500 km/h.', en: 'A bright band of high ammonia clouds, with plumes rising from the warm interior. Equatorial jets reach about 500 km/h.' },
      source: 'https://science.nasa.gov/jupiter/' },
    { id: 'northpole', lat: 88, lon: 0, kind: 'region',
      name: { it: 'Cicloni polari nord', en: 'North polar cyclones' },
      desc: { it: 'Otto cicloni disposti a ottagono attorno a uno centrale, ciascuno grande come gli Stati Uniti: una geometria stabile scoperta da Juno.', en: 'Eight cyclones arranged in an octagon around a central one, each the size of the United States: a stable geometry discovered by Juno.' },
      source: 'https://science.nasa.gov/mission/juno/' },
    { id: 'southpole', lat: -88, lon: 0, kind: 'region',
      name: { it: 'Cicloni polari sud', en: 'South polar cyclones' },
      desc: { it: 'Cinque cicloni a pentagono attorno a uno centrale. Ai poli si vedono anche aurore ultraviolette enormi, alimentate dalle particelle vulcaniche di Io.', en: 'Five cyclones in a pentagon around a central one. The poles also host enormous ultraviolet auroras, fed by volcanic particles from Io.' },
      source: 'https://science.nasa.gov/mission/juno/' },
    { id: 'io', lat: 0, lon: 160, kind: 'region',
      name: { it: 'Io (luna)', en: 'Io (moon)' },
      desc: { it: 'Il corpo più vulcanico del Sistema Solare: oltre 400 vulcani attivi, alimentati dalle maree gravitazionali di Giove. Le sue eruzioni riempiono la magnetosfera di zolfo.', en: 'The most volcanic body in the Solar System: over 400 active volcanoes, powered by Jupiter’s tidal flexing. Its eruptions fill the magnetosphere with sulfur.' },
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/io/' },
    { id: 'europa', lat: 0, lon: -160, kind: 'region',
      name: { it: 'Europa (luna)', en: 'Europa (moon)' },
      desc: { it: 'Crosta di ghiaccio liscia e fratturata sopra un oceano globale di acqua salata, con più acqua degli oceani terrestri: uno dei posti più promettenti per cercare vita.', en: 'A smooth, fractured ice crust over a global salty ocean with more water than Earth’s oceans: one of the most promising places to search for life.' },
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/' },
    { id: 'ganymede', lat: 10, lon: 120, kind: 'region',
      name: { it: 'Ganimede (luna)', en: 'Ganymede (moon)' },
      desc: { it: 'La luna più grande del Sistema Solare, più grande di Mercurio, e l’unica con un proprio campo magnetico. Ha anch’essa un oceano sotterraneo.', en: 'The largest moon in the Solar System, bigger than Mercury, and the only one with its own magnetic field. It also has a subsurface ocean.' },
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/ganymede/' },
    { id: 'callisto', lat: -10, lon: -100, kind: 'region',
      name: { it: 'Callisto (luna)', en: 'Callisto (moon)' },
      desc: { it: 'La superficie più craterizzata conosciuta, quasi immutata da miliardi di anni; anch’essa nasconde probabilmente un oceano sotto il ghiaccio.', en: 'The most cratered surface known, almost unchanged for billions of years; it too probably hides an ocean under the ice.' },
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/callisto/' }
  ],

  curiosities: [
    { it: 'Giove è più massiccio di tutti gli altri pianeti messi insieme: circa 318 volte la massa della Terra. Se fosse circa 80 volte più massiccio, sarebbe diventato una stella.',
      en: 'Jupiter is more massive than all other planets combined: about 318 Earth masses. At about 80 times more mass, it would have become a star.',
      source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html' },
    { it: 'Un giorno su Giove dura 9 ore e 56 minuti: la rotazione più rapida tra i pianeti, che lo schiaccia visibilmente ai poli.',
      en: 'A day on Jupiter lasts 9 hours 56 minutes: the fastest planetary rotation, visibly flattening it at the poles.',
      source: 'https://science.nasa.gov/jupiter/' },
    { it: 'Giove ha almeno 95 lune riconosciute; le quattro galileiane (Io, Europa, Ganimede, Callisto) furono scoperte da Galileo nel 1610.',
      en: 'Jupiter has at least 95 recognized moons; the four Galilean moons (Io, Europa, Ganymede, Callisto) were discovered by Galileo in 1610.',
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/' },
    { it: 'La cometa Shoemaker-Levy 9 si schiantò su Giove nel 1994: le macchie d’impatto, grandi come la Terra, restarono visibili per mesi.',
      en: 'Comet Shoemaker-Levy 9 crashed into Jupiter in 1994: the Earth-sized impact scars remained visible for months.',
      source: 'https://science.nasa.gov/jupiter/' }
  ],

  sources: [
    { label: 'NASA — Jupiter Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html' },
    { label: 'NASA Science — Jupiter', url: 'https://science.nasa.gov/jupiter/' },
    { label: 'NASA — Juno', url: 'https://science.nasa.gov/mission/juno/' },
    { label: 'ESA — JUICE', url: 'https://www.esa.int/Science_Exploration/Space_Science/Juice' },
    { label: 'NASA — Europa Clipper', url: 'https://science.nasa.gov/mission/europa-clipper/' }
  ]
};

export default giove;
