// ESPLORAZIONE DIDATTICA — PLUTONE. Fonti: NASA Pluto, New Horizons.
export const plutone = {
  id: 'plutone', name: { it: 'Plutone', en: 'Pluto' },
  texture: 'Texture/Nano/2k_pluto.jpg', lowTexture: 'Texture/Nano/2k_pluto.jpg',
  intro: { it: 'Il pianeta nano col cuore: ghiacciai di azoto, montagne di ghiaccio d’acqua e un’atmosfera che nevica.', en: 'The dwarf planet with a heart: nitrogen glaciers, water-ice mountains and a snowing atmosphere.' },
  surfaceTitle: { it: 'Il cuore di azoto', en: 'The nitrogen heart' },
  surfaceSubtitle: { it: 'Sputnik Planitia, un ghiacciaio grande come il Texas che si rinnova per convezione.', en: 'Sputnik Planitia, a Texas-sized glacier renewing itself by convection.' },
    systemTitle: { it: 'Ghiaccio e un cuore di azoto', en: 'Ice and a nitrogen heart' },
  physics: { radiusKm: 1188.3, massKg: 1.303e22, densityGcm3: 1.854, gravity: 0.62, tempMin: -240, tempMax: -218, distanceKm: 5906400000, orbitalPeriodDays: 90560, rotationPeriodDays: -6.387, orbitInclinationDeg: 17.16, escapeVel: 1.21, dayLengthHours: 153.3 },
  internal: { layers: [
    { key: 'crust', radiusFrac: 1.0, color: 0xc8b8a8, name: { it: 'Crosta di ghiaccio', en: 'Ice crust' }, desc: { it: 'Ghiaccio d’acqua come roccia di base, con azoto, metano e CO ghiacciati in superficie.', en: 'Water ice as bedrock, with nitrogen, methane and CO ices on the surface.' } },
    { key: 'mantle', radiusFrac: 0.7, color: 0x5a7a9a, name: { it: 'Possibile oceano', en: 'Possible ocean' }, desc: { it: 'New Horizons ha trovato indizi di un oceano sotterraneo di acqua ammoniacata sotto Sputnik Planitia.', en: 'New Horizons found evidence of a subsurface ammoniated ocean under Sputnik Planitia.' } },
    { key: 'core', radiusFrac: 0.45, color: 0xd8b23a, name: { it: 'Nucleo roccioso', en: 'Rocky core' }, desc: { it: 'Circa il 70% della massa è roccia: Plutone è più “terrestre” delle lune ghiacciate.', en: 'About 70% of the mass is rock: Pluto is more “terrestrial” than icy moons.' } }
  ]},
  atmosphere: { name: { it: 'Atmosfera', en: 'Atmosphere' }, desc: { it: 'Azoto con metano, a strati di foschia blu; si espande quando Plutone si avvicina al Sole e in parte congela quando si allontana.', en: 'Nitrogen with methane, in blue haze layers; it expands as Pluto nears the Sun and partly freezes as it recedes.' } },
  missions: [
    { id: 'newhorizons', year: 2015, lat: 15, lon: 180, status: 'past', name: 'New Horizons (USA)', note: { it: 'Sorvolo del 14 luglio 2015 a 12.500 km: cuore di azoto, montagne, criovulcani, foschia.', en: 'Flyby on 14 July 2015 at 12,500 km: nitrogen heart, mountains, cryovolcanoes, haze.' }, source: 'https://science.nasa.gov/mission/new-horizons/' }
  ],
  atlas: [
    { id: 'sputnik', lat: 15, lon: 180, kind: 'region', name: { it: 'Sputnik Planitia', en: 'Sputnik Planitia' }, desc: { it: 'Ghiacciaio di azoto di circa 1.000 km, diviso in celle convettive che si rinnovano in circa 500.000 anni.', en: 'A ~1,000 km nitrogen glacier divided into convective cells renewing in about 500,000 years.' }, source: 'https://science.nasa.gov/dwarf-planets/pluto/' },
    { id: 'norgay', lat: -5, lon: 175, kind: 'region', name: { it: 'Monti Norgay', en: 'Norgay Montes' }, desc: { it: 'Montagne di ghiaccio d’acqua alte circa 3,5 km, come le Alpi.', en: 'Water-ice mountains about 3.5 km high, like the Alps.' }, source: 'https://science.nasa.gov/dwarf-planets/pluto/' },
    { id: 'wright', lat: -22, lon: 155, kind: 'volcano', name: { it: 'Wright Mons', en: 'Wright Mons' }, desc: { it: 'Possibile criovulcano largo 150 km e alto 4 km.', en: 'A possible cryovolcano 150 km wide and 4 km high.' }, source: 'https://science.nasa.gov/dwarf-planets/pluto/' },
    { id: 'cthulhu', lat: 0, lon: 90, kind: 'region', name: { it: 'Cthulhu Macula', en: 'Cthulhu Macula' }, desc: { it: 'Regione scura di tolina, materiale organico rossastro da radiazioni sul metano.', en: 'Dark tholin region, reddish organic material from radiation on methane.' }, source: 'https://science.nasa.gov/dwarf-planets/pluto/' },
    { id: 'charon', lat: 0, lon: 270, kind: 'region', name: { it: 'Caronte (luna)', en: 'Charon (moon)' }, desc: { it: 'Metà di Plutone: i due orbitano attorno a un punto fuori da entrambi, un sistema binario.', en: 'Half Pluto’s size: they orbit a point outside both, a binary system.' }, source: 'https://science.nasa.gov/dwarf-planets/pluto/' }
  ],
  curiosities: [
    { it: 'Plutone è più piccolo della Luna e la sua atmosfera è più estesa del pianeta stesso.', en: 'Pluto is smaller than the Moon and its atmosphere extends farther than the planet itself.', source: 'https://science.nasa.gov/dwarf-planets/pluto/' },
    { it: 'Un anno plutoniano dura 248 anni terrestri: dal 1930 non ha ancora finito un’orbita.', en: 'A Plutonian year lasts 248 Earth years: since 1930 it has not finished one orbit.', source: 'https://science.nasa.gov/dwarf-planets/pluto/' },
    { it: 'Su Plutone il cielo è blu, come sulla Terra, per la foschia di idrocarburi.', en: 'Pluto’s sky is blue, like Earth’s, from hydrocarbon haze.', source: 'https://science.nasa.gov/dwarf-planets/pluto/' }
  ],
  sources: [
    { label: 'NASA Science — Pluto', url: 'https://science.nasa.gov/dwarf-planets/pluto/' },
    { label: 'NASA — New Horizons', url: 'https://science.nasa.gov/mission/new-horizons/' }
  ]
};
export default plutone;
