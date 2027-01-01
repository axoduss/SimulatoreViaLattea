// ESPLORAZIONE DIDATTICA — SOLE. Fonti: NASA Sun Fact Sheet, NASA Science, ESA.
export const sole = {
  id: 'sole', name: { it: 'Sole', en: 'Sun' },
  texture: 'Texture/Sun_Moon_Stars/8k_sun.jpg', lowTexture: 'Texture/Sun_Moon_Stars/2k_sun.jpg',
  intro: { it: 'La nostra stella: 99,86% della massa del Sistema Solare, una fornace a fusione che brilla da 4,6 miliardi di anni.', en: 'Our star: 99.86% of the Solar System’s mass, a fusion furnace shining for 4.6 billion years.' },
  surfaceTitle: { it: 'La fotosfera', en: 'The photosphere' },
  surfaceSubtitle: { it: 'Granuli di plasma in ebollizione, macchie solari e brillamenti che possono disturbare la Terra.', en: 'Boiling plasma granules, sunspots and flares that can disturb Earth.' },
    systemTitle: { it: 'Una fornace a fusione', en: 'A fusion furnace' },
  physics: { radiusKm: 695700, massKg: 1.9885e30, densityGcm3: 1.41, gravity: 274, tempMin: 5500, tempMax: 15000000, distanceKm: 0, orbitalPeriodDays: 0, rotationPeriodDays: 25.38, orbitInclinationDeg: 7.25, escapeVel: 617.7, dayLengthHours: 609 },
  internal: { layers: [
    { key: 'crust', radiusFrac: 1.0, color: 0xffb84d, name: { it: 'Zona convettiva', en: 'Convective zone' }, desc: { it: 'Gli ultimi 200.000 km: bolle di plasma caldo salgono e affondano, creando la granulazione visibile e trascinando i campi magnetici delle macchie.', en: 'The outer 200,000 km: hot plasma bubbles rise and sink, creating visible granulation and dragging magnetic fields into sunspots.' } },
    { key: 'mantle', radiusFrac: 0.7, color: 0xff8a3a, name: { it: 'Zona radiativa', en: 'Radiative zone' }, desc: { it: 'I fotoni impiegano decine di migliaia di anni a uscire, rimbalzando tra gli atomi: la luce che vedi oggi è partita dal nucleo in epoca preistorica.', en: 'Photons take tens of thousands of years to escape, bouncing between atoms: today’s sunlight left the core in prehistoric times.' } },
    { key: 'core', radiusFrac: 0.25, color: 0xffe08a, name: { it: 'Nucleo', en: 'Core' }, desc: { it: '15 milioni di gradi: ogni secondo 600 milioni di tonnellate di idrogeno diventano elio, convertendo 4 milioni di tonnellate in energia.', en: '15 million degrees: every second 600 million tonnes of hydrogen become helium, converting 4 million tonnes into energy.' } }
  ]},
  atmosphere: { name: { it: 'Corona e vento solare', en: 'Corona and solar wind' }, desc: { it: 'La corona, l’atmosfera esterna, è a milioni di gradi e si espande come vento solare fino oltre Plutone: è l’eliosfera, la bolla che protegge i pianeti dai raggi cosmici galattici.', en: 'The corona, the outer atmosphere, is millions of degrees and expands as solar wind beyond Pluto: the heliosphere, the bubble shielding planets from galactic cosmic rays.' } },
  models: [
    { name: 'Parker Solar Probe', short: 'PSP', file: 'parker-solar-probe.glb', desc: 'Corona solare dal 2018 · sonda NASA, l’oggetto più veloce mai costruito', source: 'https://science.nasa.gov/mission/parker-solar-probe/', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' }
  ],
  missions: [
    { id: 'parker', year: 2018, lat: 0, lon: 0, status: 'past', name: 'Parker Solar Probe (USA)', note: { it: 'Vola attraverso la corona a oltre 690.000 km/h: l’oggetto umano più veloce e più vicino al Sole.', en: 'Flies through the corona at over 690,000 km/h: the fastest human object and closest to the Sun.' }, source: 'https://science.nasa.gov/mission/parker-solar-probe/', model3d: { short: 'PSP', url: 'models/parker-solar-probe.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'solarorbiter', year: 2020, lat: 30, lon: 90, status: 'past', name: 'Solar Orbiter (ESA/NASA)', note: { it: 'Prime immagini dei poli solari e misure del vento solare da vicino.', en: 'First images of the solar poles and close-up solar-wind measurements.' }, source: 'https://www.esa.int/Science_Exploration/Space_Science/Solar_Orbiter' },
    { id: 'soho', year: 1995, lat: 0, lon: -90, status: 'past', name: 'SOHO (ESA/NASA)', note: { it: 'Sentinella al punto L1 dal 1995: allerta tempeste solari e scopre comete.', en: 'Sentinel at L1 since 1995: warns of solar storms and discovers comets.' }, source: 'https://www.esa.int/Science_Exploration/Space_Science/SOHO' },
    { id: 'voyagerhelio', year: 2012, lat: 0, lon: 180, status: 'past', name: 'Voyager 1 — eliosfera', note: { it: 'Nel 2012 ha attraversato l’eliopausa: primo oggetto umano nello spazio interstellare.', en: 'In 2012 it crossed the heliopause: first human object in interstellar space.' }, source: 'https://science.nasa.gov/mission/voyager/', model3d: { short: 'VGR', url: 'models/voyager.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } }
  ],
  atlas: [
    { id: 'sunspots', lat: 15, lon: 0, kind: 'region', name: { it: 'Macchie solari', en: 'Sunspots' }, desc: { it: 'Regioni più fredde dove i campi magnetici frenano la convezione; il loro numero segue il ciclo di 11 anni.', en: 'Cooler regions where magnetic fields brake convection; their number follows the 11-year cycle.' }, source: 'https://science.nasa.gov/sun/' },
    { id: 'corona', lat: 60, lon: 90, kind: 'region', name: { it: 'Corona', en: 'Corona' }, desc: { it: 'Atmosfera esterna a milioni di gradi, visibile a occhio durante le eclissi totali.', en: 'Outer atmosphere at millions of degrees, visible during total eclipses.' }, source: 'https://science.nasa.gov/sun/' },
    { id: 'polesun', lat: 85, lon: 0, kind: 'region', name: { it: 'Poli solari', en: 'Solar poles' }, desc: { it: 'Mai osservati direttamente fino a Solar Orbiter: chiave del ciclo magnetico.', en: 'Never directly observed until Solar Orbiter: key to the magnetic cycle.' }, source: 'https://www.esa.int/Science_Exploration/Space_Science/Solar_Orbiter' },
    { id: 'equatorsun', lat: 0, lon: -90, kind: 'region', name: { it: 'Equatore', en: 'Equator' }, desc: { it: 'Ruota in circa 25 giorni, più in fretta dei poli (35): rotazione differenziale.', en: 'Rotates in about 25 days, faster than the poles (35): differential rotation.' }, source: 'https://science.nasa.gov/sun/' }
  ],
  curiosities: [
    { it: 'Nel Sole ci stanno circa 1,3 milioni di Terre.', en: 'About 1.3 million Earths fit inside the Sun.', source: 'https://science.nasa.gov/sun/' },
    { it: 'La luce impiega 8 minuti e 20 secondi ad arrivare sulla Terra, ma decine di migliaia di anni a uscire dal nucleo.', en: 'Light takes 8 minutes 20 seconds to reach Earth, but tens of thousands of years to leave the core.', source: 'https://science.nasa.gov/sun/' },
    { it: 'Tra circa 5 miliardi di anni il Sole diventerà una gigante rossa e ingloberà Mercurio e Venere.', en: 'In about 5 billion years the Sun will become a red giant and engulf Mercury and Venus.', source: 'https://science.nasa.gov/sun/' }
  ],
  sources: [
    { label: 'NASA — Sun Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html' },
    { label: 'NASA Science — Sun', url: 'https://science.nasa.gov/sun/' },
    { label: 'ESA — Solar Orbiter', url: 'https://www.esa.int/Science_Exploration/Space_Science/Solar_Orbiter' }
  ]
};
export default sole;
