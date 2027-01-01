// ESPLORAZIONE DIDATTICA — ENCELADO. Fonti: NASA Enceladus, Cassini.
// Texture: mappa globale Cassini (PIA14937), NASA/JPL-Caltech/SSI.
export const encelado = {
  id: 'encelado', name: { it: 'Encelado', en: 'Enceladus' },
  texture: 'Texture/Sun_Moon_Stars/encelado.jpg', lowTexture: 'Texture/Sun_Moon_Stars/encelado.jpg',
  intro: { it: 'Una palla di neve grande come l’Italia che spruzza il suo oceano nello spazio: il corpo più riflettente del Sistema Solare.', en: 'A snowball the size of Italy spraying its ocean into space: the most reflective body in the Solar System.' },
  surfaceTitle: { it: 'Geyser di ghiaccio', en: 'Ice geysers' },
  surfaceSubtitle: { it: 'Strisce di tigre al polo sud, neve fresca ovunque e un oceano caldo sotto pochi km di ghiaccio.', en: 'Tiger stripes at the south pole, fresh snow everywhere and a warm ocean under a few km of ice.' },
    systemTitle: { it: 'Neve sopra un oceano caldo', en: 'Snow over a warm ocean' },
  physics: { radiusKm: 252.1, massKg: 1.08e20, densityGcm3: 1.61, gravity: 0.113, tempMin: -240, tempMax: -128, distanceKm: 237948, orbitalPeriodDays: 1.37, rotationPeriodDays: 1.37, orbitInclinationDeg: 0.02, escapeVel: 0.24, dayLengthHours: 32.9 },
  internal: { layers: [
    { key: 'crust', radiusFrac: 1.0, color: 0xe8f2f8, name: { it: 'Crosta di ghiaccio', en: 'Ice crust' }, desc: { it: 'Spessa circa 20–25 km in media, ma solo pochi km al polo sud, dove le fratture “strisce di tigre” lasciano uscire i geyser.', en: 'About 20–25 km thick on average, but only a few km at the south pole, where “tiger stripe” fractures vent the geysers.' } },
    { key: 'mantle', radiusFrac: 0.85, color: 0x3a7ab0, name: { it: 'Oceano globale', en: 'Global ocean' }, desc: { it: 'Acqua salata sotto tutta la crosta, con sorgenti idrotermali sul fondo: Cassini ha trovato sali, silice e molecole organiche nei pennacchi.', en: 'Salty water under the whole crust, with hydrothermal vents on the floor: Cassini found salts, silica and organics in the plumes.' } },
    { key: 'core', radiusFrac: 0.55, color: 0xd8b23a, name: { it: 'Nucleo poroso', en: 'Porous core' }, desc: { it: 'Nucleo roccioso poroso attraversato dall’acqua: le maree di Saturno lo scaldano per attrito, alimentando l’attività.', en: 'A porous rocky core flushed by water: Saturn’s tides heat it by friction, powering the activity.' } }
  ]},
  atmosphere: { name: { it: 'Pennacchi', en: 'Plumes' }, desc: { it: 'Oltre 100 geyser al polo sud spruzzano vapore e granelli di ghiaccio a centinaia di km di quota: alimentano l’anello E di Saturno. Cassini li ha attraversati e analizzati direttamente.', en: 'Over 100 south-pole geysers spray vapor and ice grains hundreds of km high: they feed Saturn’s E ring. Cassini flew through and analyzed them directly.' } },
  missions: [
    { id: 'cassinie', year: 2005, lat: -85, lon: 0, status: 'past', name: 'Cassini (NASA/ESA/ASI)', note: { it: 'Scoperta dei pennacchi nel 2005 e sorvoli attraverso di essi: oceano, idrotermalismo, organici.', en: 'Plume discovery in 2005 and flythroughs: ocean, hydrothermal activity, organics.' }, source: 'https://science.nasa.gov/mission/cassini/', model3d: { short: 'CAS', url: 'models/cassini-huygens.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'enceladusorb', year: 2040, lat: 0, lon: 90, status: 'future', name: 'Enceladus Orbilander (NASA, proposta)', note: { it: 'Orbiter e lander combinati proposti per cercare firme di vita nei pennacchi e sulla superficie.', en: 'Proposed combined orbiter-lander to search for life signatures in plumes and on the surface.' }, source: 'https://science.nasa.gov/saturn/moons/enceladus/' }
  ],
  atlas: [
    { id: 'tiger', lat: -85, lon: 0, kind: 'region', name: { it: 'Strisce di tigre', en: 'Tiger stripes' }, desc: { it: 'Quattro fratture parallele lunghe circa 130 km, calde e attive: da qui escono i geyser.', en: 'Four parallel fractures about 130 km long, warm and active: the geysers vent here.' }, source: 'https://science.nasa.gov/saturn/moons/enceladus/' },
    { id: 'baghdad', lat: -82, lon: 30, kind: 'region', name: { it: 'Baghdad Sulcus', en: 'Baghdad Sulcus' }, desc: { it: 'La frattura più attiva, con i getti più intensi misurati da Cassini.', en: 'The most active fracture, with the strongest jets measured by Cassini.' }, source: 'https://science.nasa.gov/saturn/moons/enceladus/' },
    { id: 'northplains', lat: 60, lon: 0, kind: 'region', name: { it: 'Pianure settentrionali', en: 'Northern plains' }, desc: { it: 'Terreni craterizzati più antichi, coperti dalla neve dei pennacchi.', en: 'Older cratered terrains, blanketed by plume snow.' }, source: 'https://science.nasa.gov/saturn/moons/enceladus/' },
    { id: 'samarkand', lat: -30, lon: 330, kind: 'region', name: { it: 'Samarkand Sulci', en: 'Samarkand Sulci' }, desc: { it: 'Sistema di fratture e creste che segna il confine tra emisfero antico e giovane.', en: 'Fracture and ridge system marking the boundary between old and young hemispheres.' }, source: 'https://science.nasa.gov/saturn/moons/enceladus/' }
  ],
  curiosities: [
    { it: 'Encelado riflette quasi tutta la luce che riceve: è il corpo più bianco e luminoso del Sistema Solare.', en: 'Enceladus reflects almost all light it receives: the whitest, brightest body in the Solar System.', source: 'https://science.nasa.gov/saturn/moons/enceladus/' },
    { it: 'Nei pennacchi Cassini ha trovato idrogeno molecolare: cibo potenziale per microbi, come nelle sorgenti idrotermali terrestri.', en: 'Cassini found molecular hydrogen in the plumes: potential microbe food, as in Earth’s hydrothermal vents.', source: 'https://science.nasa.gov/saturn/moons/enceladus/' },
    { it: 'La neve dei geyser ricade sulla superficie: su Encelado nevica, lentissimamente, da milioni di anni.', en: 'Plume snow falls back to the surface: on Enceladus it has been snowing, very slowly, for millions of years.', source: 'https://science.nasa.gov/saturn/moons/enceladus/' }
  ],
  sources: [
    { label: 'NASA Science — Enceladus', url: 'https://science.nasa.gov/saturn/moons/enceladus/' },
    { label: 'NASA — Cassini', url: 'https://science.nasa.gov/mission/cassini/' },
    { label: 'Texture: mappa Cassini PIA14937, NASA/JPL-Caltech/SSI', url: 'https://photojournal.jpl.nasa.gov/catalog/PIA14937' }
  ]
};
export default encelado;
