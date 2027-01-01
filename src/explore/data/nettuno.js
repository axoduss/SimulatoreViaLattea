// ESPLORAZIONE DIDATTICA — NETTUNO. Fonti: NASA Neptune Fact Sheet, NASA Science.
export const nettuno = {
  id: 'nettuno', name: { it: 'Nettuno', en: 'Neptune' },
  texture: 'Texture/Planets/2k_neptune.jpg', lowTexture: 'Texture/Planets/2k_neptune.jpg',
  intro: { it: 'Il pianeta più lontano: blu profondo, venti supersonici e scoperto con la matematica prima che col telescopio.', en: 'The farthest planet: deep blue, supersonic winds, discovered by mathematics before the telescope.' },
  surfaceTitle: { it: 'Venti supersonici', en: 'Supersonic winds' },
  surfaceSubtitle: { it: 'Raffiche fino a 2.100 km/h, le più veloci del Sistema Solare, su un gigante di ghiaccio azzurro.', en: 'Gusts up to 2,100 km/h, the fastest in the Solar System, on a blue ice giant.' },
    systemTitle: { it: 'Un gigante di ghiaccio blu', en: 'A blue ice giant' },
  physics: { radiusKm: 24622, massKg: 1.0241e26, densityGcm3: 1.638, gravity: 11.15, tempMin: -218, tempMax: -200, distanceKm: 4495100000, orbitalPeriodDays: 60190, rotationPeriodDays: 0.671, orbitInclinationDeg: 1.77, escapeVel: 23.5, dayLengthHours: 16.11 },
  internal: { layers: [
    { key: 'crust', radiusFrac: 1.0, color: 0x4a7ad8, name: { it: 'Atmosfera', en: 'Atmosphere' }, desc: { it: 'Idrogeno, elio e metano; nubi di metano ghiacciato e tempeste scure grandi come continenti che nascono e svaniscono in pochi anni.', en: 'Hydrogen, helium and methane; methane-ice clouds and continent-sized dark storms that form and vanish within years.' } },
    { key: 'mantle', radiusFrac: 0.8, color: 0x3a5aa8, name: { it: 'Mantello di ghiacci', en: 'Icy mantle' }, desc: { it: 'Acqua, ammoniaca e metano supercritici; a grande profondità il metano potrebbe decomporsi in pioggia di diamanti.', en: 'Supercritical water, ammonia and methane; deep down, methane may break down into diamond rain.' } },
    { key: 'core', radiusFrac: 0.25, color: 0xd8b23a, name: { it: 'Nucleo', en: 'Core' }, desc: { it: 'Nucleo roccioso di circa 1,2 masse terrestri. Nettuno irradia 2,6 volte l’energia che riceve dal Sole: calore interno ancora attivo.', en: 'A rocky core of about 1.2 Earth masses. Neptune radiates 2.6 times the energy it receives from the Sun: internal heat still active.' } }
  ]},
  atmosphere: { name: { it: 'Atmosfera e anelli', en: 'Atmosphere and rings' }, desc: { it: 'Venti fino a circa 2.100 km/h, i più veloci del Sistema Solare. Gli anelli sono deboli e a tratti addensati in archi, tenuti insieme dalla gravità di piccole lune.', en: 'Winds up to about 2,100 km/h, the fastest in the Solar System. The rings are faint and clumped into arcs, shepherded by small moons’ gravity.' } },
  missions: [
    { id: 'voyager2n', year: 1989, lat: -20, lon: 0, status: 'past', name: 'Voyager 2 (USA)', note: { it: 'Unico sorvolo (1989): Grande Macchia Scura, geyser di Tritone, anelli completi. Da allora, solo telescopi.', en: 'Only flyby (1989): Great Dark Spot, Triton geysers, complete rings. Since then, telescopes only.' }, source: 'https://science.nasa.gov/mission/voyager/', model3d: { short: 'VGR', url: 'models/voyager.glb', credit: 'NASA 3D Resources', license: 'Free and without copyright (NASA)' } }
  ],
  atlas: [
    { id: 'darkspot', lat: -22, lon: 0, kind: 'region', name: { it: 'Grande Macchia Scura', en: 'Great Dark Spot' }, desc: { it: 'Tempesta grande come la Terra vista da Voyager 2 nel 1989 e poi sparita: le macchie di Nettuno nascono e muoiono in pochi anni.', en: 'An Earth-sized storm seen by Voyager 2 in 1989, later gone: Neptune’s spots form and die within years.' }, source: 'https://science.nasa.gov/neptune/' },
    { id: 'triton', lat: 0, lon: 90, kind: 'region', name: { it: 'Tritone (luna)', en: 'Triton (moon)' }, desc: { it: 'Luna catturata dalla fascia di Kuiper, orbita al contrario; geyser di azoto e superficie giovanissima di ghiaccio rosa.', en: 'A captured Kuiper Belt moon orbiting backwards; nitrogen geysers and a very young pink-ice surface.' }, source: 'https://science.nasa.gov/neptune/neptune-moons/triton/' },
    { id: 'scooter', lat: -42, lon: 60, kind: 'region', name: { it: 'Scooter', en: 'Scooter' }, desc: { it: 'Nube bianca velocissima vista da Voyager 2, spinta dai venti più rapidi del pianeta.', en: 'A very fast white cloud seen by Voyager 2, driven by the planet’s fastest winds.' }, source: 'https://science.nasa.gov/neptune/' },
    { id: 'arcs', lat: 0, lon: -90, kind: 'region', name: { it: 'Archi degli anelli', en: 'Ring arcs' }, desc: { it: 'Addensamenti luminosi nell’anello Adams, confinati dalla risonanza con la luna Galatea.', en: 'Bright clumps in the Adams ring, confined by resonance with the moon Galatea.' }, source: 'https://science.nasa.gov/neptune/' }
  ],
  curiosities: [
    { it: 'Nettuno fu trovato nel 1846 dove i calcoli di Le Verrier dicevano di guardare: scoperto con la matematica.', en: 'Neptune was found in 1846 where Le Verrier’s calculations said to look: discovered by mathematics.', source: 'https://science.nasa.gov/neptune/' },
    { it: 'Dal 1846 Nettuno ha completato una sola orbita: il primo “anno nettuniano” è finito nel 2011.', en: 'Since 1846 Neptune has completed just one orbit: its first “Neptunian year” ended in 2011.', source: 'https://science.nasa.gov/neptune/' },
    { it: 'Tritone si sta avvicinando a Nettuno: tra miliardi di anni si frantumerà in un anello spettacolare.', en: 'Triton is spiraling toward Neptune: in billions of years it will break into a spectacular ring.', source: 'https://science.nasa.gov/neptune/neptune-moons/triton/' }
  ],
  sources: [
    { label: 'NASA — Neptune Fact Sheet (NSSDCA)', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html' },
    { label: 'NASA Science — Neptune', url: 'https://science.nasa.gov/neptune/' }
  ]
};
export default nettuno;
