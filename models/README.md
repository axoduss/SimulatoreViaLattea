# Modelli missione — integrazione

Caricamento on demand: il GLB viene scaricato solo quando l'utente apre
la scheda della missione. I file sono compressi con Meshopt: il loader
deve registrare MeshoptDecoder.

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const gltf = await loader.loadAsync(mission.model3d.url);
```

Normalizzazione consigliata al caricamento:
- calcolare Box3 del modello;
- centrarlo sull'origine;
- scalarlo a dimensione target comune;
- appoggiarlo su un piano/griglia discreta;
- camera e controlli dedicati nel pannello missione;
- fallback a immagine se il caricamento fallisce;
- credito e licenza sempre visibili sotto il visualizzatore.
