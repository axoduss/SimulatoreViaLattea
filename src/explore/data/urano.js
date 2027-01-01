// ESPLORAZIONE DIDATTICA — URANO. Fonti: NASA Uranus Fact Sheet, NASA Science.
export const urano = {
  id: 'urano', name: { it: 'Urano', en: 'Uranus' },
  texture: 'Texture/Planets/2k_uranus.jpg', lowTexture: 'Texture/Planets/2k_uranus.jpg',
  intro: { it: 'Il gigante di ghiaccio sdraiato: ruota su un fianco, con anelli verticali e stagioni lunghe 21 anni.', en: 'The sideways ice giant: it rolls on its side, with vertical rings and 21-year seasons.' },
  surfaceTitle: { it: 'Il pianeta sdraiato', en: 'The sideways planet' },
  surfaceSubtitle: { it: 'Metano che assorbe il rosso e lascia il verde-azzurro; il posto più freddo mai misurato in un’atmosfera planetaria.', en: 'Methane absorbing red light, leaving blue-green; the coldest atmosphere ever measured.' },
    systemTitle: { it: 'Un gigante di ghiaccio sdraiato', en: 'A sideways ice giant' },
  physics: { radiusKm: 25362, massKg: 8.681e25, densityGcm3: 1.27, gravity: 8.69, tempMin: -224, tempMax: -197, distanceKm: 2872500000, orbitalPeriodDays: 30687, rotationPeriodDays: -0.718, orbitInclinationDeg: 0.77, escapeVel: 21.3, dayLengthHours: 17.24 },
  internal: { layers: [
    { key: 'crust', radiusFrac: 1.0, color: 0x9fd8d4, name: { it: 'Atmosfera', en: 'Atmosphere' }, desc: { it: 'Idrogeno, elio e circa il 2% di metano, che assorbe la luce rossa e dà il colore verde-azzurro. Nubi di metano ghiacciato e venti fino a 900 km/h.', en: 'Hydrogen, helium and about 2% methane, absorbing red light and giving the blue-green color. Methane-ice clouds and winds up to 900 km/h.' } },
    { key: 'mantle', radiusFrac: 0.8, color: 0x5a9ab0, name: { it: 'Mantello di ghiacci', en: 'Icy mantle' }, desc: { it: 'Acqua, ammoniaca e metano in stato fluido supercritico, un “oceano” profondo migliaia di km, forse con pioggia di diamanti.', en: 'Water, ammonia and methane in a supercritical fluid state, an “ocean” thousands of km deep, possibly with diamond rain.' } },
    { key: 'core', radiusFrac: 0.2, color: 0xd8b23a, name: { it: 'Nucleo', en: 'Core' }, desc: { it: 'Piccolo nucleo roccioso, circa metà della massa terrestre, a temperature di migliaia di gradi ma con poco calore residuo in fuga.', en: 'A small rocky core, about half Earth’s mass, thousands of degrees hot but leaking little residual heat.' } }
  ]},
  atmosphere: { name: { it: 'Atmosfera e anelli', en: 'Atmosphere and rings' }, desc: { it: 'Temperatura minima misurata -224 °C, la più bassa di un’atmosfera planetaria. Gli anelli sono scuri e sottili, quasi verticali per l’inclinazione dell’asse di 97,8°: probabilmente un impatto gigante ha ribaltato il pianeta.', en: 'Lowest measured temperature -224 °C, the coldest planetary atmosphere. The rings are dark and thin, nearly vertical due to the 97.8° axial tilt: a giant impact probably knocked the planet over.' } },
  missions: [
    { id: 'voyager2u', year: 1986, lat: 0, lon: 0, status: 'past', name: 'Voyager 2 (USA)', note: { it: 'Unico sorvolo (1986): scoprì 10 lune, due anelli e il campo magnetico inclinato di 59°.', en: 'Only flyby (1986): discovered 10 moons, two rings and the 59°-tilted magnetic field.' }, source: 'https://science.nasa.gov/mission/voyager/', model3d: { short: 'VGR', url: 'models/voyager.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'uop', year: 2045, lat: 20, lon: 90, status: 'future', name: 'Uranus Orbiter and Probe (NASA, proposta)', note: { it: 'Missione prioritaria raccomandata dalla comunità scientifica: orbiter e sonda atmosferica, lancio anni 2030.', en: 'Top-priority mission recommended by the science community: orbiter and atmospheric probe, launching in the 2030s.' }, source: 'https://science.nasa.gov/uranus/' }
  ],
  atlas: [
    { id: 'miranda', lat: 0, lon: 60, kind: 'region', name: { it: 'Miranda (luna)', en: 'Miranda (moon)' }, desc: { it: 'Superficie caotica con Verona Rupes, la scarpata più alta conosciuta: circa 20 km, dieci volte il Grand Canyon.', en: 'Chaotic surface with Verona Rupes, the tallest known cliff: about 20 km, ten times the Grand Canyon.' }, source: 'https://science.nasa.gov/uranus/uranus-moons/miranda/' },
    { id: 'titania', lat: 0, lon: -60, kind: 'region', name: { it: 'Titania (luna)', en: 'Titania (moon)' }, desc: { it: 'La luna più grande di Urano, con canyon enormi e indizi di un oceano sotterraneo passato o presente.', en: 'Uranus’s largest moon, with huge canyons and hints of a past or present subsurface ocean.' }, source: 'https://science.nasa.gov/uranus/uranus-moons/titania/' },
    { id: 'ariel', lat: 10, lon: 120, kind: 'region', name: { it: 'Ariel (luna)', en: 'Ariel (moon)' }, desc: { it: 'La più luminosa e giovane delle lune di Urano, con valli riempite da criovulcanismo.', en: 'The brightest and youngest of Uranus’s moons, with valleys filled by cryovolcanism.' }, source: 'https://science.nasa.gov/uranus/uranus-moons/ariel/' },
    { id: 'ringsu', lat: 0, lon: 90, kind: 'region', name: { it: 'Anelli', en: 'Rings' }, desc: { it: '13 anelli noti, scuri e stretti, quasi verticali rispetto all’orbita: si vedono “di taglio” ogni 42 anni.', en: '13 known rings, dark and narrow, nearly vertical to the orbit: seen edge-on every 42 years.' }, source: 'https://science.nasa.gov/uranus/' },
    { id: 'northpoleu', lat: 85, lon: 0, kind: 'region', name: { it: 'Polo nord', en: 'North pole' }, desc: { it: 'Per 21 anni un polo punta quasi verso il Sole, poi tocca all’altro: stagioni estreme.', en: 'For 21 years one pole points almost at the Sun, then the other: extreme seasons.' }, source: 'https://science.nasa.gov/uranus/' }
  ],
  curiosities: [
    { it: 'Urano ruota su un fianco: asse inclinato di 97,8°, probabilmente per un impatto con un corpo grande come la Terra.', en: 'Uranus rolls on its side: axial tilt 97.8°, probably from an Earth-sized impactor.', source: 'https://science.nasa.gov/uranus/' },
    { it: 'È stato il primo pianeta scoperto con un telescopio, da William Herschel nel 1781.', en: 'It was the first planet discovered with a telescope, by William Herschel in 1781.', source: 'https://science.nasa.gov/uranus/' },
    { it: 'Le sue lune prendono il nome da personaggi di Shakespeare e Pope, non dalla mitologia.', en: 'Its moons are named after Shakespeare and Pope characters, not mythology.', source: 'https://science.nasa.gov/uranus/uranus-moons/' }
  ],
  sources: [
    { label: 'NASA — Uranus Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html' },
    { label: 'NASA Science — Uranus', url: 'https://science.nasa.gov/uranus/' }
  ]
};
export default urano;
