// ============================================================
// ESPLORAZIONE DIDATTICA — dati statici di SATURNO
// Fonti: NASA Saturn Fact Sheet, NASA Science, ESA.
// ============================================================

export const saturno = {
  id: 'saturno',
  name: { it: 'Saturno', en: 'Saturn' },
  texture: 'Texture/Planets/8k_saturn.jpg',
  lowTexture: 'Texture/Planets/2k_saturn.jpg',
  rings: { texture: 'Texture/Planets/8k_saturn_ring_alpha.png', inner: 1.24, outer: 2.27 },
  intro: {
    it: 'Il signore degli anelli: un gigante di idrogeno così leggero che galleggerebbe sull’acqua, circondato da miliardi di frammenti di ghiaccio.',
    en: 'The lord of the rings: a hydrogen giant so light it would float on water, surrounded by billions of ice fragments.'
  },
  surfaceTitle: { it: 'Sopra le nubi dorate', en: 'Above the golden clouds' },
  surfaceSubtitle: {
    it: 'Venti fino a 1.800 km/h, un esagono misterioso al polo nord e anelli spessi solo poche decine di metri.',
    en: 'Winds up to 1,800 km/h, a mysterious hexagon at the north pole and rings only tens of meters thick.'
  },

    systemTitle: { it: 'Un gigante leggero come l’acqua', en: 'A giant lighter than water' },
  physics: {
    radiusKm: 58232,
    massKg: 5.6834e26,
    densityGcm3: 0.687,
    gravity: 10.44,
    tempMin: -191,
    tempMax: -130,
    distanceKm: 1433500000,
    orbitalPeriodDays: 10759.22,
    rotationPeriodDays: 0.444,
    orbitInclinationDeg: 2.49,
    escapeVel: 35.5,
    dayLengthHours: 10.66
  },

  internal: {
    layers: [
      {
        key: 'crust', radiusFrac: 1.0, color: 0xd8c49a,
        name: { it: 'Atmosfera', en: 'Atmosphere' },
        desc: {
          it: 'Idrogeno ed elio con nubi di ammoniaca che danno il colore dorato. I venti equatoriali arrivano a circa 1.800 km/h, tra i più veloci del Sistema Solare.',
          en: 'Hydrogen and helium with ammonia clouds giving the golden color. Equatorial winds reach about 1,800 km/h, among the fastest in the Solar System.'
        }
      },
      {
        key: 'mantle', radiusFrac: 0.85, color: 0xb08a5a,
        name: { it: 'Idrogeno metallico', en: 'Metallic hydrogen' },
        desc: {
          it: 'Come Giove, Saturno ha un vasto strato di idrogeno metallico liquido. La “pioggia di elio” che cade verso l’interno rilascia calore: Saturno emette più energia di quanta ne riceva dal Sole.',
          en: 'Like Jupiter, Saturn has a vast liquid metallic hydrogen layer. “Helium rain” falling inward releases heat: Saturn emits more energy than it receives from the Sun.'
        }
      },
      {
        key: 'core', radiusFrac: 0.4, color: 0xd8b23a,
        name: { it: 'Nucleo diluito', en: 'Dilute core' },
        desc: {
          it: 'I dati Cassini sulle oscillazioni degli anelli indicano un nucleo diffuso di roccia e ghiaccio, grande circa il 60% del raggio e con massa di 15–18 Terre.',
          en: 'Cassini ring-oscillation data indicate a diffuse rock-and-ice core, about 60% of the radius and 15–18 Earth masses.'
        }
      }
    ]
  },

  atmosphere: {
    name: { it: 'Atmosfera e anelli', en: 'Atmosphere and rings' },
    desc: {
      it: 'Idrogeno ~96%, elio ~3%. Gli anelli principali si estendono fino a circa 140.000 km dal centro ma sono spessi solo circa 10 metri in molti punti: in proporzione, più sottili di un foglio di carta. Sono fatti di ghiaccio d’acqua quasi puro, in frammenti da granelli a massi di qualche metro, e sono giovani: probabilmente meno di 100–400 milioni di anni.',
      en: 'Hydrogen ~96%, helium ~3%. The main rings extend to about 140,000 km from the center but are only about 10 meters thick in places: proportionally thinner than a sheet of paper. They are nearly pure water ice, from grains to house-sized chunks, and young: probably under 100–400 million years old.'
    }
  },

  models: [
    { name: 'Cassini-Huygens', short: 'CAS', file: 'cassini-huygens.glb',
      desc: 'Orbita di Saturno 2004–2017 · sonda NASA/ESA',
      source: 'https://science.nasa.gov/mission/cassini/',
      credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' }
  ],

  missions: [
    { id: 'pioneer11', year: 1979, lat: 0, lon: 0, status: 'past',
      name: 'Pioneer 11 (USA)',
      note: { it: 'Primo sorvolo di Saturno: scoprì un nuovo anello (F) e misurò il campo magnetico.', en: 'First Saturn flyby: discovered a new ring (F) and measured the magnetic field.' },
      source: 'https://science.nasa.gov/mission/pioneer-11/' },
    { id: 'voyager1s', year: 1980, lat: 10, lon: -60, status: 'past',
      name: 'Voyager 1 (USA)',
      note: { it: 'Rivelò la struttura complessa degli anelli e l’atmosfera densa di Titano, che lo deviò fuori dal piano dei pianeti.', en: 'Revealed the rings’ complex structure and Titan’s thick atmosphere, which deflected it out of the planetary plane.' },
      source: 'https://science.nasa.gov/mission/voyager/',
      model3d: { short: 'VGR', url: 'models/voyager.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'cassini', year: 2004, lat: 20, lon: 60, status: 'past',
      name: 'Cassini (NASA/ESA/ASI)',
      note: { it: 'Tredici anni in orbita (2004–2017): geyser di Encelado, laghi di Titano, esagono polare. Conclusa con un tuffo programmato nell’atmosfera, il “Grand Finale”.', en: 'Thirteen years in orbit (2004–2017): Enceladus geysers, Titan lakes, polar hexagon. Ended with a planned atmospheric plunge, the “Grand Finale”.' },
      source: 'https://science.nasa.gov/mission/cassini/',
      model3d: { short: 'CAS', url: 'models/cassini-huygens.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'huygens', year: 2005, lat: -10, lon: 163, status: 'past',
      name: 'Huygens su Titano (ESA)',
      note: { it: 'Sonda europea atterrata su Titano il 14 gennaio 2005: l’atterraggio più lontano mai riuscito, su un suolo simile a sabbia bagnata di idrocarburi.', en: 'European probe landed on Titan on 14 January 2005: the farthest landing ever, on hydrocarbon “wet sand”.' },
      source: 'https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens' },
    { id: 'dragonfly', year: 2034, lat: 7, lon: 120, status: 'future',
      name: 'Dragonfly (NASA)',
      note: { it: 'Drone-elicottero grande come un’auto, in partenza nel 2028: volerà tra i siti di Titano cercando chimica prebiotica.', en: 'Car-sized drone helicopter launching in 2028: will fly between Titan sites searching for prebiotic chemistry.' },
      source: 'https://science.nasa.gov/mission/dragonfly/' }
  ],

  atlas: [
    { id: 'rings', lat: 0, lon: 90, kind: 'region',
      name: { it: 'Anelli principali', en: 'Main rings' },
      desc: { it: 'Anelli A, B e C separati dalla divisione di Cassini, larga circa 4.800 km. Nonostante la vastità, la massa totale è circa la metà di quella della luna Mimas.', en: 'Rings A, B and C separated by the Cassini Division, about 4,800 km wide. Despite their vastness, total mass is about half that of the moon Mimas.' },
      source: 'https://science.nasa.gov/saturn/' },
    { id: 'hexagon', lat: 78, lon: 0, kind: 'region',
      name: { it: 'Esagono polare nord', en: 'North polar hexagon' },
      desc: { it: 'Corrente a getto a forma di esagono quasi perfetto, larga circa 30.000 km, stabile da almeno 40 anni: un fenomeno di fluidodinamica riprodotto in laboratorio.', en: 'A near-perfect hexagonal jet stream, about 30,000 km wide, stable for at least 40 years: a fluid-dynamics phenomenon reproduced in the lab.' },
      source: 'https://science.nasa.gov/saturn/' },
    { id: 'titan', lat: 0, lon: 163, kind: 'region',
      name: { it: 'Titano (luna)', en: 'Titan (moon)' },
      desc: { it: 'L’unica luna con atmosfera densa: pioggia, fiumi e laghi di metano liquido, dune di idrocarburi. Merita una mostra tutta sua — è da qui che siamo partiti.', en: 'The only moon with a thick atmosphere: rain, rivers and lakes of liquid methane, hydrocarbon dunes. It deserves its own exhibit — where we started from.' },
      source: 'https://science.nasa.gov/saturn/moons/titan/' },
    { id: 'enceladus', lat: -60, lon: -60, kind: 'region',
      name: { it: 'Encelado (luna)', en: 'Enceladus (moon)' },
      desc: { it: 'Geyser al polo sud spruzzano acqua salata da un oceano sotterraneo globale: materiale organico e calore idrotermale, ingredienti per la vita.', en: 'South-pole geysers spray salty water from a global subsurface ocean: organic material and hydrothermal heat, ingredients for life.' },
      source: 'https://science.nasa.gov/saturn/moons/enceladus/' },
    { id: 'mimas', lat: 0, lon: -120, kind: 'region',
      name: { it: 'Mimas (luna)', en: 'Mimas (moon)' },
      desc: { it: 'Il cratere Herschel, largo un terzo della luna, le dà l’aspetto della “Morte Nera”. Dati recenti suggeriscono un oceano giovane sotto il ghiaccio.', en: 'Herschel crater, a third of the moon wide, gives it a “Death Star” look. Recent data suggest a young ocean under the ice.' },
      source: 'https://science.nasa.gov/saturn/moons/mimas/' },
    { id: 'iapetus', lat: 0, lon: 150, kind: 'region',
      name: { it: 'Giapeto (luna)', en: 'Iapetus (moon)' },
      desc: { it: 'Metà bianca come neve e metà scura come carbone, con una cresta equatoriale alta 13 km che la cinge come una noce.', en: 'Half snow-white and half coal-dark, with a 13 km equatorial ridge girdling it like a walnut.' },
      source: 'https://science.nasa.gov/saturn/moons/iapetus/' },
    { id: 'equator', lat: 0, lon: -30, kind: 'region',
      name: { it: 'Zona equatoriale', en: 'Equatorial zone' },
      desc: { it: 'I venti più veloci del pianeta e, ogni circa 30 anni, una “Grande Macchia Bianca”: tempesta planetaria che avvolge l’equatore.', en: 'The planet’s fastest winds and, every ~30 years, a “Great White Spot”: a planetary storm wrapping the equator.' },
      source: 'https://science.nasa.gov/saturn/' },
    { id: 'southpole', lat: -85, lon: 0, kind: 'region',
      name: { it: 'Polo sud', en: 'South pole' },
      desc: { it: 'Un vortice caldo simile a un uragano terrestre, con occhio ben definito: Saturno è l’unico pianeta con un “occhio del ciclone” caldo ai poli.', en: 'A warm vortex like a terrestrial hurricane, with a well-defined eye: Saturn is the only planet with warm polar cyclone eyes.' },
      source: 'https://science.nasa.gov/saturn/' }
  ],

  curiosities: [
    { it: 'Saturno galleggerebbe sull’acqua: densità media 0,687 g/cm³, l’unica tra i pianeti inferiore a quella dell’acqua.',
      en: 'Saturn would float on water: mean density 0.687 g/cm³, the only planet less dense than water.',
      source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html' },
    { it: 'Saturno ha 274 lune confermate (2025), più di tutti gli altri pianeti messi insieme.',
      en: 'Saturn has 274 confirmed moons (2025), more than all other planets combined.',
      source: 'https://science.nasa.gov/saturn/moons/' },
    { it: 'Gli anelli stanno “piovendo” sul pianeta: il materiale cade nell’atmosfera e gli anelli potrebbero sparire tra circa 100–300 milioni di anni.',
      en: 'The rings are “raining” onto the planet: material falls into the atmosphere and the rings may vanish in about 100–300 million years.',
      source: 'https://science.nasa.gov/saturn/' },
    { it: 'Un anno su Saturno dura 29,4 anni terrestri: le sue stagioni durano oltre 7 anni ciascuna, anelli inclusi.',
      en: 'A year on Saturn lasts 29.4 Earth years: its seasons last over 7 years each, rings included.',
      source: 'https://science.nasa.gov/saturn/' }
  ],

  sources: [
    { label: 'NASA — Saturn Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html' },
    { label: 'NASA Science — Saturn', url: 'https://science.nasa.gov/saturn/' },
    { label: 'NASA — Cassini', url: 'https://science.nasa.gov/mission/cassini/' },
    { label: 'ESA — Cassini-Huygens', url: 'https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens' },
    { label: 'NASA — Dragonfly', url: 'https://science.nasa.gov/mission/dragonfly/' }
  ]
};

export default saturno;
