// ESPLORAZIONE DIDATTICA — EUROPA. Fonti: NASA Europa, ESA JUICE.
// Texture: ricostruzione schematica (lineae su ghiaccio), non una mappa fotografica.
export const europa = {
  id: 'europa', name: { it: 'Europa', en: 'Europa' },
  texture: 'Texture/Sun_Moon_Stars/europa.jpg', lowTexture: 'Texture/Sun_Moon_Stars/europa.jpg',
  intro: { it: 'Una crosta di ghiaccio liscia e fratturata sopra un oceano globale: uno dei posti più promettenti per cercare vita.', en: 'A smooth, fractured ice crust over a global ocean: one of the most promising places to search for life.' },
  surfaceTitle: { it: 'Ghiaccio e oceano', en: 'Ice and ocean' },
  surfaceSubtitle: { it: 'Linee rosse lunghe migliaia di km, terreni caotici e forse pennacchi d’acqua che eruttano nello spazio.', en: 'Red lines thousands of km long, chaos terrains and possible water plumes erupting into space.' },
    systemTitle: { it: 'Ghiaccio sopra un oceano', en: 'Ice over an ocean' },
  physics: { radiusKm: 1560.8, massKg: 4.7998e22, densityGcm3: 3.01, gravity: 1.31, tempMin: -220, tempMax: -140, distanceKm: 671000, orbitalPeriodDays: 3.551, rotationPeriodDays: 3.551, orbitInclinationDeg: 0.47, escapeVel: 2.03, dayLengthHours: 85.2 },
  internal: { layers: [
    { key: 'crust', radiusFrac: 1.0, color: 0xd8e4e8, name: { it: 'Crosta di ghiaccio', en: 'Ice crust' }, desc: { it: 'Spessa probabilmente 15–25 km, liscia e giovane: pochi crateri, molte fratture. Le lineae rosse sono crepe riempite di sali.', en: 'Probably 15–25 km thick, smooth and young: few craters, many fractures. The red lineae are salt-filled cracks.' } },
    { key: 'mantle', radiusFrac: 0.9, color: 0x3a7ab0, name: { it: 'Oceano globale', en: 'Global ocean' }, desc: { it: 'Acqua salata profonda forse 60–150 km: più acqua degli oceani terrestri. Il campo magnetico indotto misurato da Galileo ne è la prova.', en: 'Salty water perhaps 60–150 km deep: more water than Earth’s oceans. Galileo’s induced magnetic field is the evidence.' } },
    { key: 'core', radiusFrac: 0.5, color: 0xd8b23a, name: { it: 'Interno roccioso', en: 'Rocky interior' }, desc: { it: 'Mantello silicatico e nucleo metallico; le maree di Giove scaldano l’interno e mantengono liquido l’oceano.', en: 'Silicate mantle and metallic core; Jupiter’s tides heat the interior and keep the ocean liquid.' } }
  ]},
  atmosphere: { name: { it: 'Esosfera e pennacchi', en: 'Exosphere and plumes' }, desc: { it: 'Atmosfera quasi nulla di ossigeno. Hubble ha visto indizi di pennacchi di vapore alti 200 km: se confermati, si potrebbe campionare l’oceano senza scavare.', en: 'A near-vacuum oxygen exosphere. Hubble saw hints of 200 km water-vapor plumes: if confirmed, the ocean could be sampled without drilling.' } },
  missions: [
    { id: 'galileoe', year: 1996, lat: 0, lon: 0, status: 'past', name: 'Galileo (USA)', note: { it: 'Sorvoli ravvicinati 1996–2003: oceano sotterraneo, terreni caotici, lineae.', en: 'Close flybys 1996–2003: subsurface ocean, chaos terrains, lineae.' }, source: 'https://science.nasa.gov/mission/galileo/' },
    { id: 'clipper', year: 2030, lat: -10, lon: 60, status: 'future', name: 'Europa Clipper (NASA)', note: { it: 'Decine di sorvoli per valutare abitabilità: radar, spettrometri, magnetometro.', en: 'Dozens of flybys to assess habitability: radar, spectrometers, magnetometer.' }, source: 'https://science.nasa.gov/mission/europa-clipper/' },
    { id: 'juicee', year: 2032, lat: 10, lon: -60, status: 'future', name: 'JUICE (ESA)', note: { it: 'Due sorvoli di Europa prima di orbitare Ganimede.', en: 'Two Europa flybys before orbiting Ganymede.' }, source: 'https://www.esa.int/Science_Exploration/Space_Science/Juice' }
  ],
  atlas: [
    { id: 'conamara', lat: 9, lon: 274, kind: 'region', name: { it: 'Conamara Chaos', en: 'Conamara Chaos' }, desc: { it: 'Blocchi di ghiaccio ruotati come iceberg in un mare congelato: prova di acqua liquida vicino alla superficie.', en: 'Ice blocks rotated like icebergs in a frozen sea: evidence of liquid water near the surface.' }, source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/' },
    { id: 'agenor', lat: -42, lon: 190, kind: 'region', name: { it: 'Agenor Linea', en: 'Agenor Linea' }, desc: { it: 'Banda luminosa lunga oltre 1.000 km, una delle strutture più giovani della superficie.', en: 'A bright band over 1,000 km long, one of the youngest surface features.' }, source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/' },
    { id: 'pwyll', lat: -25.2, lon: 271.4, kind: 'crater', name: { it: 'Cratere Pwyll', en: 'Pwyll crater' }, desc: { it: 'Cratere giovane con raggi brillanti lunghi centinaia di km.', en: 'A young crater with bright rays hundreds of km long.' }, source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/' },
    { id: 'tyre', lat: 34, lon: 146, kind: 'crater', name: { it: 'Tyre', en: 'Tyre' }, desc: { it: 'Struttura multi-anello da impatto, come un sasso in uno stagno ghiacciato.', en: 'A multi-ring impact structure, like a stone in a frozen pond.' }, source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/' },
    { id: 'southpolee', lat: -85, lon: 0, kind: 'region', name: { it: 'Polo sud', en: 'South pole' }, desc: { it: 'Regione dei possibili pennacchi osservati da Hubble.', en: 'Region of the possible plumes observed by Hubble.' }, source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/' }
  ],
  curiosities: [
    { it: 'Europa è il corpo più liscio conosciuto: rilievi di poche centinaia di metri su tutta la superficie.', en: 'Europa is the smoothest body known: relief of only a few hundred meters anywhere.', source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/' },
    { it: 'La superficie ha al massimo 40–90 milioni di anni: si rinnova continuamente.', en: 'The surface is at most 40–90 million years old: it constantly renews itself.', source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/' },
    { it: 'Le radiazioni di Giove sulla superficie sarebbero letali in un giorno: sotto il ghiaccio, però, l’oceano è schermato.', en: 'Jupiter’s radiation at the surface would be lethal in a day: under the ice, the ocean is shielded.', source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/' }
  ],
  sources: [
    { label: 'NASA Science — Europa', url: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/' },
    { label: 'NASA — Europa Clipper', url: 'https://science.nasa.gov/mission/europa-clipper/' },
    { label: 'ESA — JUICE', url: 'https://www.esa.int/Science_Exploration/Space_Science/Juice' },
    { label: 'Texture: ricostruzione schematica, non mappa fotografica', url: 'https://astrogeology.usgs.gov/search/map/Europa/Voyager-Galileo/Europa_Voyager_GalileoSSI_global_mosaic_500m' }
  ]
};
export default europa;
