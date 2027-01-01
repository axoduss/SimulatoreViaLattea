// ESPLORAZIONE DIDATTICA — MERCURIO. Fonti: NASA Mercury Fact Sheet, NASA Science, ESA/JAXA.
export const mercurio = {
  id: 'mercurio', name: { it: 'Mercurio', en: 'Mercury' },
  texture: 'Texture/Planets/8k_mercury.jpg', lowTexture: 'Texture/Planets/2k_mercury.jpg',
  intro: { it: 'Il pianeta più piccolo e veloce, un nucleo di ferro gigante con una crosta craterizzata e ghiaccio ai poli.', en: 'The smallest, fastest planet, a giant iron core with a cratered crust and polar ice.' },
  surfaceTitle: { it: 'Tra fuoco e ghiaccio', en: 'Between fire and ice' },
  surfaceSubtitle: { it: '430 °C di giorno, -180 °C di notte, e crateri polari che non vedono mai il Sole.', en: '430 °C by day, -180 °C by night, and polar craters that never see the Sun.' },
    systemTitle: { it: 'Un nucleo di ferro gigante', en: 'A giant iron core' },
  physics: { radiusKm: 2439.7, massKg: 3.3011e23, densityGcm3: 5.427, gravity: 3.7, tempMin: -180, tempMax: 430, distanceKm: 57900000, orbitalPeriodDays: 87.969, rotationPeriodDays: 58.646, orbitInclinationDeg: 7, escapeVel: 4.25, dayLengthHours: 4222.6 },
  internal: { layers: [
    { key: 'crust', radiusFrac: 1.0, color: 0x9a8f85, name: { it: 'Crosta e mantello sottile', en: 'Crust and thin mantle' }, desc: { it: 'Solo circa 400 km di rocce silicatiche sopra il nucleo: Mercurio è in gran parte metallo. Raffreddandosi, il pianeta si è contratto creando scarpate lunghe centinaia di km.', en: 'Only about 400 km of silicate rock above the core: Mercury is mostly metal. As it cooled, the planet contracted, creating scarps hundreds of km long.' } },
    { key: 'mantle', radiusFrac: 0.85, color: 0x8a6a4a, name: { it: 'Mantello', en: 'Mantle' }, desc: { it: 'Sottile e ricco di zolfo; le eruzioni esplosive antiche hanno lasciato depositi brillanti attorno alle bocche vulcaniche.', en: 'Thin and sulfur-rich; ancient explosive eruptions left bright deposits around volcanic vents.' } },
    { key: 'core', radiusFrac: 0.83, color: 0xd8b23a, name: { it: 'Nucleo gigante', en: 'Giant core' }, desc: { it: 'Circa l’85% del raggio e il 60% della massa: in parte liquido, genera un campo magnetico debole ma globale, unico tra i pianeti rocciosi piccoli.', en: 'About 85% of the radius and 60% of the mass: partly liquid, it generates a weak but global magnetic field, unique among small rocky planets.' } }
  ]},
  atmosphere: { name: { it: 'Esosfera', en: 'Exosphere' }, desc: { it: 'Praticamente nessuna atmosfera: solo atomi strappati dalla superficie dal vento solare e dagli impatti, tra cui sodio che forma una coda lunga milioni di km, come una cometa.', en: 'Essentially no atmosphere: only atoms stripped from the surface by solar wind and impacts, including sodium forming a comet-like tail millions of km long.' } },
  missions: [
    { id: 'mariner10', year: 1974, lat: 0, lon: 0, status: 'past', name: 'Mariner 10 (USA)', note: { it: 'Tre sorvoli (1974–75) usando per prima la fionda gravitazionale di Venere; fotografò metà del pianeta.', en: 'Three flybys (1974–75) using the first Venus gravity assist; imaged half the planet.' }, source: 'https://science.nasa.gov/mission/mariner-10/' },
    { id: 'messenger', year: 2011, lat: 85, lon: 0, status: 'past', name: 'MESSENGER (USA)', note: { it: 'Primo orbiter (2011–2015): mappa globale, ghiaccio polare confermato, vulcanismo e contrazione del pianeta.', en: 'First orbiter (2011–2015): global map, confirmed polar ice, volcanism and planetary contraction.' }, source: 'https://science.nasa.gov/mission/messenger/' },
    { id: 'bepicolombo', year: 2026, lat: 0, lon: 90, status: 'future', name: 'BepiColombo (ESA/JAXA)', note: { it: 'Due orbiter, europeo e giapponese, in arrivo nel 2026 dopo sorvoli di Terra, Venere e Mercurio.', en: 'European and Japanese orbiters arriving in 2026 after Earth, Venus and Mercury flybys.' }, source: 'https://www.esa.int/Science_Exploration/Space_Science/BepiColombo' }
  ],
  atlas: [
    { id: 'caloris', lat: 30.5, lon: 189.8, kind: 'crater', name: { it: 'Bacino Caloris', en: 'Caloris Basin' }, desc: { it: 'Bacino da impatto di 1.550 km, tra i più grandi del Sistema Solare; agli antipodi, le onde sismiche hanno sconvolto il terreno.', en: 'A 1,550 km impact basin, among the largest in the Solar System; at its antipode, seismic waves disrupted the terrain.' }, source: 'https://science.nasa.gov/mercury/' },
    { id: 'northpole', lat: 88, lon: 0, kind: 'region', name: { it: 'Ghiaccio polare nord', en: 'North polar ice' }, desc: { it: 'Crateri in ombra permanente con depositi di ghiaccio d’acqua, confermati da MESSENGER: miliardi di tonnellate.', en: 'Permanently shadowed craters with water-ice deposits confirmed by MESSENGER: billions of tonnes.' }, source: 'https://science.nasa.gov/mercury/' },
    { id: 'hollows', lat: 30, lon: 200, kind: 'region', name: { it: 'Hollows', en: 'Hollows' }, desc: { it: 'Depressioni brillanti e giovani, formate da materiale volatile che evapora nello spazio: geologia attiva ancora oggi.', en: 'Bright, young depressions formed by volatile material escaping to space: geology still active today.' }, source: 'https://science.nasa.gov/mercury/' },
    { id: 'discovery', lat: -56, lon: 40, kind: 'region', name: { it: 'Discovery Rupes', en: 'Discovery Rupes' }, desc: { it: 'Scarpata lunga circa 650 km e alta 2 km: una “ruga” del pianeta che si contrae raffreddandosi.', en: 'A scarp about 650 km long and 2 km high: a “wrinkle” of the cooling, contracting planet.' }, source: 'https://science.nasa.gov/mercury/' },
    { id: 'rembrandt', lat: -32.8, lon: 88.2, kind: 'crater', name: { it: 'Bacino Rembrandt', en: 'Rembrandt Basin' }, desc: { it: 'Bacino di 715 km con un sistema di faglie che taglia il suo pavimento: chiave per la storia tettonica.', en: 'A 715 km basin with faults cutting its floor: a key to Mercury’s tectonic history.' }, source: 'https://science.nasa.gov/mercury/' },
    { id: 'rachmaninoff', lat: 27.6, lon: 302.4, kind: 'crater', name: { it: 'Bacino Rachmaninoff', en: 'Rachmaninoff Basin' }, desc: { it: 'Doppio anello con depositi vulcanici esplosivi brillanti: vulcanismo relativamente recente.', en: 'Double-ring basin with bright explosive volcanic deposits: relatively recent volcanism.' }, source: 'https://science.nasa.gov/mercury/' }
  ],
  curiosities: [
    { it: 'Un anno dura 88 giorni, un giorno solare 176: su Mercurio il Sole può sorgere, fermarsi e tornare indietro in cielo.', en: 'A year lasts 88 days, a solar day 176: on Mercury the Sun can rise, stop and move backwards.', source: 'https://science.nasa.gov/mercury/' },
    { it: 'Mercurio si sta restringendo: il raggio è diminuito di circa 7 km dalla formazione.', en: 'Mercury is shrinking: its radius has decreased by about 7 km since formation.', source: 'https://science.nasa.gov/mercury/' },
    { it: 'Nonostante il caldo, ai poli c’è ghiaccio d’acqua in crateri mai illuminati dal Sole.', en: 'Despite the heat, polar craters never lit by the Sun hold water ice.', source: 'https://science.nasa.gov/mercury/' }
  ],
  sources: [
    { label: 'NASA — Mercury Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html' },
    { label: 'NASA Science — Mercury', url: 'https://science.nasa.gov/mercury/' },
    { label: 'ESA — BepiColombo', url: 'https://www.esa.int/Science_Exploration/Space_Science/BepiColombo' }
  ]
};
export default mercurio;
