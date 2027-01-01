// ESPLORAZIONE DIDATTICA — CERERE. Fonti: NASA Ceres, Dawn.
// Texture: ricostruzione schematica (la texture del repo è dichiarata fictional).
export const cerere = {
  id: 'cerere', name: { it: 'Cerere', en: 'Ceres' },
  texture: 'Texture/Nano/4k_ceres_fictional.jpg', lowTexture: 'Texture/Nano/2k_ceres_fictional.jpg',
  intro: { it: 'Il pianeta nano della fascia degli asteroidi: sale luminoso, criovulcani e forse un oceano salato sotto la crosta.', en: 'The asteroid belt’s dwarf planet: bright salt, cryovolcanoes and possibly a salty ocean under the crust.' },
  surfaceTitle: { it: 'Sale e ghiaccio', en: 'Salt and ice' },
  surfaceSubtitle: { it: 'Macchie bianche di carbonato di sodio, residuo di acqua salata emersa dall’interno.', en: 'White sodium-carbonate spots, residue of briny water from the interior.' },
    systemTitle: { it: 'Sale, ghiaccio e salamoie', en: 'Salt, ice and brines' },
  physics: { radiusKm: 469.7, massKg: 9.3839e20, densityGcm3: 2.16, gravity: 0.27, tempMin: -163, tempMax: -38, distanceKm: 413700000, orbitalPeriodDays: 1682, rotationPeriodDays: 0.378, orbitInclinationDeg: 10.6, escapeVel: 0.51, dayLengthHours: 9.07 },
  internal: { layers: [
    { key: 'crust', radiusFrac: 1.0, color: 0x8a8078, name: { it: 'Crosta', en: 'Crust' }, desc: { it: 'Ghiaccio, sali e rocce; i depositi brillanti di Occator sono carbonato di sodio lasciato da salamoie.', en: 'Ice, salts and rock; Occator’s bright deposits are sodium carbonate left by brines.' } },
    { key: 'mantle', radiusFrac: 0.7, color: 0x5a7a8a, name: { it: 'Mantello e salamoie', en: 'Mantle and brines' }, desc: { it: 'Dawn ha trovato indizi di un serbatoio di acqua salata sotto Occator, profondo circa 40 km.', en: 'Dawn found evidence of a briny reservoir under Occator, about 40 km deep.' } },
    { key: 'core', radiusFrac: 0.4, color: 0xd8b23a, name: { it: 'Nucleo', en: 'Core' }, desc: { it: 'Interno roccioso parzialmente differenziato: Cerere è un protopianeta sopravvissuto.', en: 'A partially differentiated rocky interior: Ceres is a surviving protoplanet.' } }
  ]},
  atmosphere: { name: { it: 'Esosfera', en: 'Exosphere' }, desc: { it: 'Tracce di vapore acqueo rilevate da Herschel: sublimazione di ghiaccio esposto.', en: 'Traces of water vapor detected by Herschel: sublimation of exposed ice.' } },
  models: [
    { name: 'Dawn', short: 'DAWN', file: 'dawn.glb', desc: 'Orbita di Vesta e Cerere 2011–2018 · sonda NASA', source: 'https://science.nasa.gov/mission/dawn/', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' }
  ],
  missions: [
    { id: 'dawnc', year: 2015, lat: 19.8, lon: 239.3, status: 'past', name: 'Dawn (USA)', note: { it: 'Orbiter 2015–2018: macchie brillanti, criovulcano Ahuna Mons, chimica organica.', en: 'Orbiter 2015–2018: bright spots, Ahuna Mons cryovolcano, organic chemistry.' }, source: 'https://science.nasa.gov/mission/dawn/', model3d: { short: 'DAWN', url: 'models/dawn.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } }
  ],
  atlas: [
    { id: 'occator', lat: 19.8, lon: 239.3, kind: 'crater', name: { it: 'Cratere Occator', en: 'Occator crater' }, desc: { it: '92 km con i depositi salini più brillanti: Cerealia Facula, residuo di salamoie recenti.', en: '92 km with the brightest salt deposits: Cerealia Facula, residue of recent brines.' }, source: 'https://science.nasa.gov/dwarf-planets/ceres/' },
    { id: 'ahuna', lat: -10.5, lon: 316.2, kind: 'volcano', name: { it: 'Ahuna Mons', en: 'Ahuna Mons' }, desc: { it: 'Criovulcano alto circa 4 km: fango salato eruttato invece di lava.', en: 'A ~4 km cryovolcano: salty mud erupted instead of lava.' }, source: 'https://science.nasa.gov/dwarf-planets/ceres/' },
    { id: 'ernutet', lat: 52.9, lon: 45.5, kind: 'crater', name: { it: 'Ernutet', en: 'Ernutet' }, desc: { it: 'Cratere con materiale organico alifatico rilevato da Dawn.', en: 'Crater with aliphatic organic material detected by Dawn.' }, source: 'https://science.nasa.gov/dwarf-planets/ceres/' }
  ],
  curiosities: [
    { it: 'Cerere contiene circa un terzo della massa della fascia degli asteroidi.', en: 'Ceres holds about a third of the asteroid belt’s mass.', source: 'https://science.nasa.gov/dwarf-planets/ceres/' },
    { it: 'Fu classificato pianeta nel 1801, poi asteroide, poi pianeta nano nel 2006.', en: 'Classified a planet in 1801, then asteroid, then dwarf planet in 2006.', source: 'https://science.nasa.gov/dwarf-planets/ceres/' }
  ],
  sources: [
    { label: 'NASA Science — Ceres', url: 'https://science.nasa.gov/dwarf-planets/ceres/' },
    { label: 'NASA — Dawn', url: 'https://science.nasa.gov/mission/dawn/' }
  ]
};
export default cerere;
