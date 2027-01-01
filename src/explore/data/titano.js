// ESPLORAZIONE DIDATTICA — TITANO. Fonti: NASA Titan, ESA Cassini-Huygens.
// Texture: mappa globale Cassini ISS (infrarosso, attraverso la foschia), NASA/JPL-Caltech/SSI.
export const titano = {
  id: 'titano', name: { it: 'Titano', en: 'Titan' },
  texture: 'Texture/Sun_Moon_Stars/titano.jpg', lowTexture: 'Texture/Sun_Moon_Stars/titano.jpg',
  intro: { it: 'La luna più grande di Saturno: atmosfera densa, pioggia di metano, fiumi e laghi di idrocarburi. Una Terra aliena a -179 °C.', en: 'Saturn’s largest moon: thick atmosphere, methane rain, hydrocarbon rivers and lakes. An alien Earth at -179 °C.' },
  surfaceTitle: { it: 'Sotto la foschia arancione', en: 'Under the orange haze' },
  surfaceSubtitle: { it: 'Dune di sabbia organica, ciottoli di ghiaccio e un ciclo del metano come il ciclo dell’acqua terrestre.', en: 'Organic sand dunes, ice pebbles and a methane cycle like Earth’s water cycle.' },
    systemTitle: { it: 'Ghiaccio, oceano e metano', en: 'Ice, ocean and methane' },
  physics: { radiusKm: 2574.7, massKg: 1.3452e23, densityGcm3: 1.88, gravity: 1.35, tempMin: -179, tempMax: -179, distanceKm: 1221870, orbitalPeriodDays: 15.945, rotationPeriodDays: 15.945, orbitInclinationDeg: 0.35, escapeVel: 2.64, dayLengthHours: 382.7 },
  internal: { layers: [
    { key: 'crust', radiusFrac: 1.0, color: 0xc48a3a, name: { it: 'Crosta di ghiaccio', en: 'Ice crust' }, desc: { it: 'Ghiaccio d’acqua duro come roccia, coperto da dune di materiale organico e laghi di metano/etano ai poli.', en: 'Water ice hard as rock, covered by organic dunes and polar methane/ethane lakes.' } },
    { key: 'mantle', radiusFrac: 0.85, color: 0x5a8ab0, name: { it: 'Oceano sotterraneo', en: 'Subsurface ocean' }, desc: { it: 'Cassini ha misurato maree che indicano un oceano globale di acqua salata sotto la crosta, forse a contatto con rocce.', en: 'Cassini measured tides indicating a global salty ocean under the crust, possibly in contact with rock.' } },
    { key: 'core', radiusFrac: 0.5, color: 0xd8b23a, name: { it: 'Nucleo', en: 'Core' }, desc: { it: 'Nucleo roccioso idratato, circa metà del raggio; il calore residuo e le maree di Saturno mantengono liquido l’oceano.', en: 'A hydrated rocky core, about half the radius; residual heat and Saturn’s tides keep the ocean liquid.' } }
  ]},
  atmosphere: { name: { it: 'Atmosfera', en: 'Atmosphere' }, desc: { it: 'Azoto con metano, pressione al suolo 1,5 volte quella terrestre: l’unica luna con atmosfera densa. La foschia arancione di idrocarburi nasconde la superficie alla luce visibile; piove metano liquido.', en: 'Nitrogen with methane, surface pressure 1.5 times Earth’s: the only moon with a thick atmosphere. Orange hydrocarbon haze hides the surface in visible light; it rains liquid methane.' } },
  missions: [
    { id: 'huygens', year: 2005, lat: -10.3, lon: 163.2, status: 'past', name: 'Huygens (ESA)', note: { it: 'Atterraggio il 14 gennaio 2005: canali di drenaggio, ciottoli di ghiaccio, suolo come sabbia bagnata.', en: 'Landed 14 January 2005: drainage channels, ice pebbles, soil like wet sand.' }, source: 'https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens' },
    { id: 'cassinit', year: 2004, lat: 20, lon: 0, status: 'past', name: 'Cassini (NASA/ESA/ASI)', note: { it: '127 sorvoli ravvicinati: radar dei laghi polari, dune equatoriali, oceano sotterraneo.', en: '127 close flybys: radar of polar lakes, equatorial dunes, subsurface ocean.' }, source: 'https://science.nasa.gov/mission/cassini/', model3d: { short: 'CAS', url: 'models/cassini-huygens.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } },
    { id: 'dragonflyt', year: 2034, lat: 7, lon: 120, status: 'future', name: 'Dragonfly (NASA)', note: { it: 'Drone-elicottero che volerà tra dune e crateri cercando chimica prebiotica.', en: 'Drone helicopter flying between dunes and craters searching for prebiotic chemistry.' }, source: 'https://science.nasa.gov/mission/dragonfly/' }
  ],
  atlas: [
    { id: 'kraken', lat: 68, lon: 310, kind: 'region', name: { it: 'Kraken Mare', en: 'Kraken Mare' }, desc: { it: 'Il più grande lago di Titano, circa 400.000 km² di metano ed etano liquidi vicino al polo nord.', en: 'Titan’s largest lake, about 400,000 km² of liquid methane and ethane near the north pole.' }, source: 'https://science.nasa.gov/saturn/moons/titan/' },
    { id: 'ligeia', lat: 79, lon: 248, kind: 'region', name: { it: 'Ligeia Mare', en: 'Ligeia Mare' }, desc: { it: 'Secondo lago polare; Cassini vi ha visto un’“isola magica” apparire e sparire: forse bolle di azoto.', en: 'Second polar lake; Cassini saw a “magic island” appear and vanish: possibly nitrogen bubbles.' }, source: 'https://science.nasa.gov/saturn/moons/titan/' },
    { id: 'shangrila', lat: -10, lon: 163, kind: 'region', name: { it: 'Shangri-La', en: 'Shangri-La' }, desc: { it: 'Pianura equatoriale di dune dove è atterrata Huygens e atterrerà Dragonfly.', en: 'Equatorial dune plain where Huygens landed and Dragonfly will land.' }, source: 'https://science.nasa.gov/saturn/moons/titan/' },
    { id: 'xanadu', lat: -15, lon: 100, kind: 'region', name: { it: 'Xanadu', en: 'Xanadu' }, desc: { it: 'Regione luminosa grande come l’Australia, con montagne e canali fluviali di metano.', en: 'A bright region the size of Australia, with mountains and methane river channels.' }, source: 'https://science.nasa.gov/saturn/moons/titan/' },
    { id: 'selk', lat: 7, lon: 199, kind: 'crater', name: { it: 'Cratere Selk', en: 'Selk crater' }, desc: { it: 'Cratere di 80 km dove acqua liquida e organici potrebbero essersi mescolati: tappa di Dragonfly.', en: 'An 80 km crater where liquid water and organics may have mixed: a Dragonfly stop.' }, source: 'https://science.nasa.gov/mission/dragonfly/' },
    { id: 'ontario', lat: -72, lon: 183, kind: 'region', name: { it: 'Ontario Lacus', en: 'Ontario Lacus' }, desc: { it: 'Lago del polo sud, con coste che si ritirano e avanzano con le stagioni di Titano.', en: 'South polar lake, with shorelines retreating and advancing with Titan’s seasons.' }, source: 'https://science.nasa.gov/saturn/moons/titan/' }
  ],
  curiosities: [
    { it: 'Su Titano potresti volare battendo le ali: gravità bassa e atmosfera densa.', en: 'On Titan you could fly by flapping wings: low gravity and thick atmosphere.', source: 'https://science.nasa.gov/saturn/moons/titan/' },
    { it: 'La pressione al suolo è 1,5 volte quella terrestre: niente tuta pressurizzata, servirebbero solo ossigeno e riscaldamento.', en: 'Surface pressure is 1.5 times Earth’s: no pressure suit needed, just oxygen and heating.', source: 'https://science.nasa.gov/saturn/moons/titan/' },
    { it: 'Titano è più grande di Mercurio e ha più liquidi in superficie di qualsiasi corpo oltre la Terra.', en: 'Titan is larger than Mercury and has more surface liquid than any body besides Earth.', source: 'https://science.nasa.gov/saturn/moons/titan/' }
  ],
  sources: [
    { label: 'NASA Science — Titan', url: 'https://science.nasa.gov/saturn/moons/titan/' },
    { label: 'ESA — Cassini-Huygens', url: 'https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens' },
    { label: 'NASA — Dragonfly', url: 'https://science.nasa.gov/mission/dragonfly/' },
    { label: 'Texture: mappa Cassini ISS, NASA/JPL-Caltech/SSI (PIA22770)', url: 'https://photojournal.jpl.nasa.gov/catalog/PIA22770' }
  ]
};
export default titano;
