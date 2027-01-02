        import * as THREE from 'three';
        import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
        import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
        import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
        import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
        import { GameEngine } from './src/game-engine.js';
        import { escapeEarthGame } from './src/games/escape-earth.js';
        import { Settings } from './src/settings.js';
        import { askProvider, listModels } from './src/ai-providers.js';

        // === SCENE SETUP ===
        const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.01, 5000);
        camera.position.set(0, 15, 15);
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.85;
        document.getElementById('canvas-container').appendChild(renderer.domElement);
		
		const AU_SCALE = 6.5; // 1 AU = 6.5 scene units
		const KM_TO_AU = 1 / 149597870.7;
		const DEG2RAD = Math.PI / 180;
		
		
		// ============================================================
		//  MODULO AI — infrastruttura condivisa per tutte le funzioni
		// ============================================================
        const AI = {
          get provider() { return Settings.value.llm.provider; },
          get url() { return Settings.value.llm.ollamaUrl; },
          get model() { return Settings.value.llm.models[this.provider] || ''; },
          enabled: false,
          checked: false,
          cache: new Map(),
          async init(force = false) {
            if (this.checked && !force) return this.enabled;
            this.checked = true;
            try {
              const models = await listModels(this.provider, Settings.value.llm, Settings.keys);
              if (!Settings.value.llm.models[this.provider] && models.length) {
                Settings.value.llm.models[this.provider] = models[0];
                Settings.save();
              }
              this.enabled = Boolean(this.model && models.includes(this.model));
            } catch (e) {
              console.warn('[AI] provider non disponibile:', e);
              this.enabled = false;
            }
            this.updateGlobalUI();
            return this.enabled;
          },
          updateGlobalUI() {
            document.body.classList.toggle('ai-on', this.enabled);
            document.body.classList.toggle('ai-off', !this.enabled);
          },
          async ask(options) {
            if (!this.enabled) throw new Error('AI_DISABLED');
            const { prompt, json = false, stream = false, useCache = false, timeout = 200000, signal = null } = options;
            const cacheKey = `${this.provider}:${this.model}:${json ? 'json::' : ''}${prompt}`;
            if (useCache && !stream && this.cache.has(cacheKey)) return this.cache.get(cacheKey);
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeout);
            if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });
            try {
              const out = await askProvider(this.provider, Settings.value.llm, Settings.keys, {
                ...options,
                signal: controller.signal,
              });
              if (useCache && !stream) this.cache.set(cacheKey, out);
              return out;
            } finally {
              clearTimeout(timer);
            }
          }
        };

		// === CLASSIFICAZIONE INTENTO (navigazione vs domanda) ===
		async function classifyQuery(query) {
		  const system = `Classifichi le richieste per un simulatore 3D del Sistema Solare.
		Rispondi SOLO con JSON valido:
		{"intent":"navigate"} se l'utente vuole spostarsi/vedere un corpo celeste,
		{"intent":"question"} se pone una domanda astronomica (es. "quali sono i satelliti di Giove?").`;
		  const res = await AI.ask({
			prompt: `Richiesta utente: "${query}".`,
			system, json: true, useCache: true, timeout: 30000
		  });
		  return (res && res.intent) ? res.intent : 'navigate';
		}
		
		
		// === RISPOSTA A DOMANDE ASTRONOMICHE ===
		async function answerAstronomyQuestion(query) {
		  const panel = document.getElementById('ai-panel');
		  const bodyEl = document.getElementById('ai-narration');
		  const statusEl = document.getElementById('ai-status');
		  panel.classList.add('visible');
		  panel.classList.add('generating');
		  bodyEl.textContent = '';
		  statusEl.textContent = 'genero…';

		  // Contesto reale dal catalogo satelliti presente nel simulatore
		  const satPerPianeta = Object.entries(satelliteData)
			.map(([pianeta, sats]) => `${pianeta}: ${sats.map(s => s.name).join(', ')}`);
		  satPerPianeta.push(`Plutone: ${satelliteDataPlutone.map(s => s.name).join(', ')}`);
		  const contesto = `Satelliti presenti nel simulatore — ${satPerPianeta.join('; ')}.`;

		  if (narrationSignal) narrationSignal.abort();
		  narrationSignal = new AbortController();

		  try {
			let lastSpokenIndex = 0;
			await AI.ask({
			  system: 'Sei una guida astronomica sintetica. Rispondi in italiano, chiaro e conciso, senza elenchi puntati.',
			  prompt: `${contesto}\nDomanda: "${query}". Usa i dati forniti quando pertinenti.`,
			  stream: true,
			  signal: narrationSignal.signal,
			  onChunk: (_piece, full) => {
				const clean = sanitizeLLM(full);
				bodyEl.textContent = clean;
				const pending = clean.slice(lastSpokenIndex);
				const match = pending.match(/[^.!?…]*[.!?…]+/g);
				if (match) {
				  const complete = match.join('');
				  if (complete.trim()) { TTS.speakChunk(complete); lastSpokenIndex += complete.length; }
				}
			  }
			});
			panel.classList.remove('generating');
			statusEl.textContent = 'AI';
			const remaining = bodyEl.textContent.slice(lastSpokenIndex);
			if (remaining.trim()) TTS.speakChunk(remaining);
		  } catch (e) {
			panel.classList.remove('generating');
			if (e.name === 'AbortError') return;
			console.warn('[AI] risposta astronomica fallita:', e);
			statusEl.textContent = 'AI offline';
		  }
		}
		
		
		
		
		
		// === MODULO TTS (Text-To-Speech del browser) ===
		const TTS = {
		  enabled: false,
		  supported: 'speechSynthesis' in window,
		  voice: null,

		  init() {
			if (!this.supported) return;
			const pickVoice = () => {
			  const voices = speechSynthesis.getVoices();
			  const italiane = voices.filter(v => v.lang.startsWith('it'));
			  // preferisci una voce italiana
			  this.voice =
				  italiane.find(v => /google/i.test(v.name)) ||
				  italiane.find(v => v.localService === false) ||
				  italiane.find(v => /(natural|neural|premium|enhanced)/i.test(v.name)) ||
				  italiane[0] ||
				  voices[0] || null;
			};
			pickVoice();
			// le voci possono caricarsi in modo asincrono
			speechSynthesis.onvoiceschanged = pickVoice;
		  },

		  speak(text) {
			if (!this.enabled || !this.supported || !text) return;
			this.stop(); // interrompe eventuale lettura in corso
			const u = new SpeechSynthesisUtterance(text);
			u.lang = 'it-IT';
			if (this.voice) u.voice = this.voice;
			u.rate = 0.95;
			u.pitch = 1.0;
			speechSynthesis.speak(u);
		  },
		  speakChunk(text) {
			  if (!this.enabled || !this.supported || !text || !text.trim()) return;
			  const u = new SpeechSynthesisUtterance(text.trim());
			  u.lang = 'it-IT';
			  if (this.voice) u.voice = this.voice;
			  u.rate = 0.95;
			  u.pitch = 1.0;
			  speechSynthesis.speak(u); // NON chiama stop(): accoda
			},
		  

		  stop() {
			if (this.supported) speechSynthesis.cancel();
		  }
		};
		TTS.init();
		
		
		// Risolve l'equazione di Keplero: M = E - e*sin(E)
		function solveKepler(M, e) {
		  let E = M;
		  for (let i = 0; i < 8; i++) {
			E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
		  }
		  return E;
		}

		// Calcola posizione eliocentrica reale nel piano dell'eclittica
		function keplerPosition(body, days) {
		  const n = 2 * Math.PI / body.period;      // moto medio (rad/giorno)
		  const L = body.LDeg * DEG2RAD + n * days; // longitudine media
		  const varpi = body.varpiDeg * DEG2RAD;
		  const omega = body.omegaDeg * DEG2RAD;
		  const M = L - varpi;                       // anomalia media
		  const E = solveKepler(M, body.e);          // anomalia eccentrica

		  // posizione nel piano orbitale (fuoco = Sole)
		  const xp = body.a * (Math.cos(E) - body.e);
		  const yp = body.b * Math.sin(E);

		  const argP = varpi - omega;                // argomento del perielio
		  const cosW = Math.cos(argP), sinW = Math.sin(argP);
		  const cosO = Math.cos(omega), sinO = Math.sin(omega);
		  const cosI = Math.cos(body.inclination), sinI = Math.sin(body.inclination);

		  // 1) rotazione per argomento del perielio (nel piano orbitale)
		  const x1 = xp * cosW - yp * sinW;
		  const y1 = xp * sinW + yp * cosW;

		  // 2) inclinazione (ribalta y1 su piano verticale)
		  //    piano eclittica: x = est/ovest, z = piano orizzontale, y = verticale
		  const x2 = x1;
		  const y2 = y1 * sinI;
		  const z2 = y1 * cosI;

		  // 3) rotazione per nodo ascendente (attorno all'asse Y verticale)
		  return {
			x: x2 * cosO - z2 * sinO,
			y: y2,
			z: x2 * sinO + z2 * cosO
		  };
		}
		
		// Genera i punti 3D di un'orbita completa usando lo STESSO modello dei corpi
		function buildOrbitPoints(body, segments = 256) {
		  const varpi = body.varpiDeg * DEG2RAD;
		  const omega = body.omegaDeg * DEG2RAD;
		  const argP = varpi - omega;
		  const cosW = Math.cos(argP), sinW = Math.sin(argP);
		  const cosO = Math.cos(omega), sinO = Math.sin(omega);
		  const cosI = Math.cos(body.inclination), sinI = Math.sin(body.inclination);

		  const pts = [];
		  for (let i = 0; i <= segments; i++) {
			const E = (i / segments) * 2 * Math.PI; // anomalia eccentrica
			const xp = body.a * (Math.cos(E) - body.e);
			const yp = body.b * Math.sin(E);

			const x1 = xp * cosW - yp * sinW;
			const y1 = xp * sinW + yp * cosW;

			const x2 = x1;
			const y2 = y1 * sinI;
			const z2 = y1 * cosI;

			pts.push(new THREE.Vector3(
			  x2 * cosO - z2 * sinO,
			  y2,
			  x2 * sinO + z2 * cosO
			));
		  }
		  return pts;
		}

		
		
		
		// === DYNAMIC SCALING PARAMETERS ===
		// I pianeti vengono scalati per avere una dimensione MINIMA sullo schermo
		// indipendentemente dalla distanza. Questo evita che scompaiano da lontano.
		const MIN_PIXEL_SIZE = 8;          // dimensione minima in pixel sullo schermo per i pianeti
		const SUN_MIN_PIXEL_SIZE = 20;     // dimensione minima in pixel per il sole
		const SAT_MIN_PIXEL_SIZE = 4;      // dimensione minima in pixel per i satelliti
		const ASTEROID_MIN_SCALE = 2.0;
		const ASTEROID_MAX_SCALE = 25.0;
		
		// Calcola il fattore di scala per garantire una dimensione minima in pixel
		function getDynamicScale(realRadiusScene, distanceToCamera, minPixels) {
			if (distanceToCamera < 0.0001) return 1.0;

			const fov = THREE.MathUtils.degToRad(camera.fov);
			const screenHeight = window.innerHeight;
			const pixelSize = (realRadiusScene / distanceToCamera) * screenHeight / (2 * Math.tan(fov / 2));

			// Se è già abbastanza grande sullo schermo, scala reale
			if (pixelSize >= minPixels) {
				return 1.0;
			}

			// Scala per raggiungere la dimensione minima
			const scale = minPixels / pixelSize;

			// Transizione morbida nella zona intermedia
			if (pixelSize >= minPixels * 0.5) {
				const t = (pixelSize - minPixels * 0.5) / (minPixels * 0.5);
				return 1.0 + (scale - 1.0) * (1.0 - t);
			}

			// Cap massimo di scala per evitare oggetti giganteschi da lontanissimo
			return Math.min(scale, 50000);
		}
		

        // === POST-PROCESSING (BLOOM) ===
        const composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));

        const bloomPass = new UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight),
            1.5, 0.4, 0.85
        );
        bloomPass.threshold = 0.6;
        bloomPass.strength = 1.2;
        bloomPass.radius = 0.4;
        composer.addPass(bloomPass);

        // === ORBIT CONTROLS ===
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
		controls.minDistance = 0.005;
		controls.maxDistance = 2000;
        controls.enablePan = true;

        // === STARS (magnitudini, colori stellari, Via Lattea) ===
        function createStars() {
            // Sfera celeste con Via Lattea molto tenue
            const skyTex = new THREE.TextureLoader().load('Texture/Sun_Moon_Stars/2k_stars_milky_way.jpg');
            skyTex.colorSpace = THREE.SRGBColorSpace;
            const sky = new THREE.Mesh(
                new THREE.SphereGeometry(1800, 48, 32),
                new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, transparent: true, opacity: 0.45, depthWrite: false })
            );
            sky.name = 'Starfield'; sky.rotation.z = 0.9; sky.rotation.x = 0.35;
            scene.add(sky);

            const count = 9000;
            const positions = new Float32Array(count * 3);
            const colors = new Float32Array(count * 3);
            const sizes = new Float32Array(count);
            const phases = new Float32Array(count);
            const palette = [
                [0.62,0.72,1.0],[0.78,0.85,1.0],[1,1,1],[1,0.95,0.88],
                [1,0.88,0.72],[1,0.76,0.55],[1,0.62,0.45]
            ];
            for (let i = 0; i < count; i++) {
                // 45% delle stelle concentrate nella fascia galattica
                let dir;
                if (Math.random() < 0.45) {
                    const a = Math.random() * Math.PI * 2;
                    const spread = (Math.random() + Math.random() + Math.random() - 1.5) * 0.16;
                    dir = new THREE.Vector3(Math.cos(a), spread, Math.sin(a)).normalize();
                    dir.applyEuler(new THREE.Euler(0.35, 0, 0.9));
                } else {
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    dir = new THREE.Vector3(Math.sin(phi)*Math.cos(theta), Math.cos(phi), Math.sin(phi)*Math.sin(theta));
                }
                const r = 1500;
                positions.set([dir.x*r, dir.y*r, dir.z*r], i*3);
                // Distribuzione magnitudini: poche brillanti, moltissime deboli
                const mag = Math.pow(Math.random(), 3.2);
                sizes[i] = 0.8 + mag * 3.4;
                const c = palette[Math.floor(Math.pow(Math.random(),1.4) * palette.length)];
                const bright = 0.25 + mag * 0.95;
                colors.set([c[0]*bright, c[1]*bright, c[2]*bright], i*3);
                phases[i] = Math.random() * Math.PI * 2;
            }
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
            geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
            geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
            const material = new THREE.ShaderMaterial({
                transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
                uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
                vertexShader: `
                    attribute vec3 aColor; attribute float aSize; attribute float aPhase;
                    uniform float uTime; uniform float uPixelRatio;
                    varying vec3 vColor; varying float vTwinkle;
                    void main(){
                        vColor = aColor;
                        vTwinkle = 0.92 + 0.08 * sin(uTime * 1.7 + aPhase);
                        vec4 mv = modelViewMatrix * vec4(position, 1.0);
                        gl_PointSize = aSize * uPixelRatio;
                        gl_Position = projectionMatrix * mv;
                    }`,
                fragmentShader: `
                    varying vec3 vColor; varying float vTwinkle;
                    void main(){
                        vec2 uv = gl_PointCoord - 0.5;
                        float d = length(uv);
                        float core = smoothstep(0.5, 0.0, d);
                        float glow = pow(core, 3.0);
                        gl_FragColor = vec4(vColor * vTwinkle, glow);
                    }`
            });
            const starfield = new THREE.Points(geometry, material);
            starfield.name = 'Starfield';
            scene.add(starfield);
            window.__starMaterial = material;
        }
        createStars();

        // === ECLIPTIC GRID ===
		function createEclipticGrid() {
			// Grid copre ~60 AU di diametro
			const gridSize = 60 * AU_SCALE;
			const grid = new THREE.GridHelper(gridSize, 60, 0x223366, 0x112244);
			grid.material.opacity = 0.12;
			grid.material.transparent = true;
			scene.add(grid);
		}
        createEclipticGrid();

		
		// === ASTEROID BELTS ===
        function createIrregularAsteroidGeometry(baseRadius) {
            const geo = new THREE.DodecahedronGeometry(baseRadius, 0); // detail 0 = meno facce, più roccioso
            const positions = geo.attributes.position;
            for (let i = 0; i < positions.count; i++) {
                const x = positions.getX(i);
                const y = positions.getY(i);
                const z = positions.getZ(i);
                const noise = 0.85 + Math.random() * 0.3; // deformazione leggera: da 0.85 a 1.15
                positions.setXYZ(i, x * noise, y * noise, z * noise);
            }
            geo.computeVertexNormals();
            return geo;
        }

        function createAsteroidBelt(innerAU, outerAU, count, minSize, maxSize, ySpread) {
            const innerRadius = innerAU * AU_SCALE;
            const outerRadius = outerAU * AU_SCALE;
            const asteroidGroup = new THREE.Group();

            // Usa InstancedMesh per performance con geometria irregolare base
            // Ma per avere forme diverse, creiamo diversi template e li riusiamo
            const templateCount = 8;
            const templates = [];
            for (let t = 0; t < templateCount; t++) {
                const size = minSize + Math.random() * (maxSize - minSize);
                templates.push(createIrregularAsteroidGeometry(size));
            }

            const asteroidMaterial = new THREE.MeshStandardMaterial({
                color: 0xccbbaa,
                roughness: 0.8,
                metalness: 0.05,
                emissive: 0x222211,
                emissiveIntensity: 0.15
            });

            // Segnaposto: la texture verrà assegnata dopo il caricamento
            asteroidGroup.userData.material = asteroidMaterial;
            asteroidGroup.userData.needsTexture = true;

            const kirkwoodGaps = [2.50, 2.82, 2.95, 3.28]; // risonanze con Giove (UA)
            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                let distAU = innerAU + Math.random() * (outerAU - innerAU);
                if (outerAU < 10) {
                    let guard = 0;
                    while (kirkwoodGaps.some(g => Math.abs(distAU - g) < 0.035) && guard++ < 20) {
                        distAU = innerAU + Math.random() * (outerAU - innerAU);
                    }
                }
                const dist = distAU * AU_SCALE;
                const templateIdx = Math.floor(Math.random() * templateCount);

                const mesh = new THREE.Mesh(templates[templateIdx], asteroidMaterial);

                mesh.position.x = Math.cos(angle) * dist;
                mesh.position.z = Math.sin(angle) * dist;
                mesh.position.y = ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * ySpread;
                mesh.scale.setScalar(0.5 + Math.pow(Math.random(), 2) * 1.6);

                // Rotazione casuale per varietà visiva
                mesh.rotation.x = Math.random() * Math.PI * 2;
                mesh.rotation.y = Math.random() * Math.PI * 2;
                mesh.rotation.z = Math.random() * Math.PI * 2;

                asteroidGroup.add(mesh);
            }

            scene.add(asteroidGroup);
            return asteroidGroup;
        }

        // Fascia principale: 2.2 - 3.2 UA, tra Marte e Giove
		const mainBelt = createAsteroidBelt(2.2, 3.2, 1200, 0.015, 0.06, 0.3 * AU_SCALE);

		// Fascia di Kuiper: 30 - 50 UA, oltre Nettuno
		const kuiperBelt = createAsteroidBelt(30, 50, 5000, 0.03, 0.12, 1.0 * AU_SCALE);
		
		
		// === TEXTURE LOADER ===
		const textureLoader = new THREE.TextureLoader();
		const originalLoad = textureLoader.load.bind(textureLoader);
		textureLoader.load = function(url, onLoad, onProgress, onError) {
			return originalLoad(
				url,
				onLoad,
				onProgress,
				onError || ((err) => {
					console.warn(`[Texture] Impossibile caricare: ${url}`, err);
				})
			);
		};

		// Preload textures (2k default, 8k for close-up)
		const textures = {
			sun: {
				low: textureLoader.load('Texture/Sun_Moon_Stars/2k_sun.jpg'),
				high: textureLoader.load('Texture/Sun_Moon_Stars/8k_sun.jpg')
			},
			mercury: {
				low: textureLoader.load('Texture/Planets/2k_mercury.jpg'),
				high: textureLoader.load('Texture/Planets/8k_mercury.jpg')
			},
			venus: {
				low: textureLoader.load('Texture/Planets/2k_venus_surface.jpg'),
				high: textureLoader.load('Texture/Planets/8k_venus_surface.jpg')
			},
			earth: {
				low: textureLoader.load('Texture/Planets/2k_earth_daymap.jpg'),
				high: textureLoader.load('Texture/Planets/8k_earth_daymap.jpg')
			},
			mars: {
				low: textureLoader.load('Texture/Planets/2k_mars.jpg'),
				high: textureLoader.load('Texture/Planets/8k_mars.jpg')
			},
			jupiter: {
				low: textureLoader.load('Texture/Planets/2k_jupiter.jpg'),
				high: textureLoader.load('Texture/Planets/8k_jupiter.jpg')
			},
			saturn: {
				low: textureLoader.load('Texture/Planets/2k_saturn.jpg'),
				high: textureLoader.load('Texture/Planets/8k_saturn.jpg')
			},
			saturnRing: {
				low: textureLoader.load('Texture/Planets/2k_saturn_ring_alpha.png'),
				high: textureLoader.load('Texture/Planets/8k_saturn_ring_alpha.png')
			},
			uranus: {
				low: textureLoader.load('Texture/Planets/2k_uranus.jpg'),
				high: null // no 8k available
			},
			neptune: {
				low: textureLoader.load('Texture/Planets/2k_neptune.jpg'),
				high: null // no 8k available
			},
			asteroid: {
				low: textureLoader.load('Texture/Sun_Moon_Stars/Generic_Celestia_asteroid_texture.jpg')
			},
			// Dwarf planets textures
			ceres: {
				low: textureLoader.load('Texture/Nano/2k_ceres_fictional.jpg'),
				high: textureLoader.load('Texture/Nano/4k_ceres_fictional.jpg')
			},
			pluto: {
				low: textureLoader.load('Texture/Nano/2k_pluto.jpg'),
				high: null // no 4k available
			},
			eris: {
				low: textureLoader.load('Texture/Nano/2k_eris_fictional.jpg'),
				high: textureLoader.load('Texture/Nano/4k_eris_fictional.jpg')
			},
			haumea: {
				low: textureLoader.load('Texture/Nano/2k_haumea_fictional.jpg'),
				high: textureLoader.load('Texture/Nano/4k_haumea_fictional.jpg')
			},
			makemake: {
				low: textureLoader.load('Texture/Nano/2k_makemake_fictional.jpg'),
				high: textureLoader.load('Texture/Nano/4k_makemake_fictional.jpg')
			},
			moon: {
				low: textureLoader.load('Texture/Sun_Moon_Stars/2k_moon.jpg'),
				high: textureLoader.load('Texture/Sun_Moon_Stars/8k_moon.jpg')
			},
			m31: {
				low: textureLoader.load('Texture/DeepSky/m31.png'),
				high: textureLoader.load('Texture/DeepSky/m31.png')
			},
			m42: {
				low: textureLoader.load('Texture/DeepSky/ngc3992.jpg'),
				high: textureLoader.load('Texture/DeepSky/ngc3992.jpg')
			},
			m45: {
				low: textureLoader.load('Texture/DeepSky/ngc4314.jpg'),
				high: textureLoader.load('Texture/DeepSky/ngc4314.jpg')
			},
		};

		// Texture key mapping per planet name
		const textureKeyMap = {
			'Mercurio': 'mercury',
			'Venere': 'venus',
			'Terra': 'earth',
			'Marte': 'mars',
			'Giove': 'jupiter',
			'Saturno': 'saturn',
			'Urano': 'uranus',
			'Nettuno': 'neptune',
			'Cerere': 'ceres',
			'Plutone': 'pluto',
			'Eris': 'eris',
			'Haumea': 'haumea',
			'Makemake': 'makemake'
		};

		// LOD distance threshold (scene units) - switch to 8k when camera is closer than this
		const LOD_THRESHOLD = 0.05;
				
		

        // === LIGHTS ===
		
		// === ASSIGN ASTEROID TEXTURE ===
        const asteroidTexture = textures.asteroid.low;
        if (mainBelt.userData.needsTexture) {
            mainBelt.userData.material.map = asteroidTexture;
            mainBelt.userData.material.needsUpdate = true;
        }
        if (kuiperBelt.userData.needsTexture) {
            kuiperBelt.userData.material.map = asteroidTexture;
            kuiperBelt.userData.material.needsUpdate = true;
        }
        scene.add(new THREE.AmbientLight(0x2a3550, 0.32));
        scene.add(new THREE.HemisphereLight(0x33415e, 0x0a0c12, 0.22));

		const sunLight = new THREE.PointLight(0xffffff, 1.8, 0, 0);
        sunLight.position.set(0, 0, 0);
        scene.add(sunLight);

        // === SUN ===
		const sunRadiusAU = 695700 * KM_TO_AU;
		const sunRadiusScene = sunRadiusAU * AU_SCALE;
		const sunGeo = new THREE.SphereGeometry(sunRadiusScene, 64, 64);
        
		const sunMat = new THREE.MeshBasicMaterial({ map: textures.sun.low, color: 0xfff2cc });
		const sun = new THREE.Mesh(sunGeo, sunMat);
		sun.userData.currentLOD = 'low';
        scene.add(sun);

        // Sun glow sprite
        function makeGlowTexture() {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 256;
            const ctx = canvas.getContext('2d');
            const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
            grad.addColorStop(0, 'rgba(255,230,80,1)');
            grad.addColorStop(0.15, 'rgba(255,180,40,0.7)');
            grad.addColorStop(0.4, 'rgba(255,100,10,0.25)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 256, 256);
            return new THREE.CanvasTexture(canvas);
        }

		const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
			map: makeGlowTexture(),
			color: 0xffaa22,
			transparent: true,
			blending: THREE.AdditiveBlending,
			opacity: 0.5,
			depthWrite: false
		}));
        glowSprite.scale.set(sunRadiusScene * 6, sunRadiusScene * 6, 1);
        sun.add(glowSprite);
        const coronaLayers = [glowSprite];
        [[10, 0.22, 0xffcc66], [17, 0.10, 0xff9944], [28, 0.045, 0xff7722]].forEach(([scale, opacity, color]) => {
            const layer = new THREE.Sprite(new THREE.SpriteMaterial({
                map: makeGlowTexture(), color, transparent: true,
                blending: THREE.AdditiveBlending, opacity, depthWrite: false
            }));
            layer.scale.set(sunRadiusScene * scale, sunRadiusScene * scale, 1);
            layer.userData.baseScale = scale; layer.userData.baseOpacity = opacity;
            sun.add(layer); coronaLayers.push(layer);
        });
        window.__coronaLayers = coronaLayers;
        window.__sunRadiusScene = sunRadiusScene;

        // === PLANET DATA ===
        // radius in AU (raggio reale in km * KM_TO_AU)
		const planetData = [
		  { name: 'Mercurio', aAU: 0.387, e: 0.2056, iDeg: 7.0,  period: 87.97,   LDeg: 252.25084, varpiDeg: 77.45645, omegaDeg: 48.33167, radiusAU: 2439.7 * KM_TO_AU, color: 0xb0b0b0 },
		  { name: 'Venere',   aAU: 0.723, e: 0.0068, iDeg: 3.39, period: 224.7,   LDeg: 181.97973, varpiDeg: 131.53298, omegaDeg: 76.68069, radiusAU: 6051.8 * KM_TO_AU, color: 0xe8c56d },
		  { name: 'Terra',    aAU: 1.000, e: 0.0167, iDeg: 0.0,  period: 365.25,  LDeg: 100.46435, varpiDeg: 102.94719, omegaDeg: 0.0,     radiusAU: 6371.0 * KM_TO_AU, color: 0x4488ff },
		  { name: 'Marte',    aAU: 1.524, e: 0.0934, iDeg: 1.85, period: 687.0,   LDeg: 355.45332, varpiDeg: 336.04084, omegaDeg: 49.57854, radiusAU: 3389.5 * KM_TO_AU, color: 0xcc4422 },
		  { name: 'Giove',    aAU: 5.203, e: 0.0485, iDeg: 1.30, period: 4332.6,  LDeg: 34.40438,  varpiDeg: 14.72847, omegaDeg: 100.55615, radiusAU: 69911.0 * KM_TO_AU, color: 0xc88a50 },
		  { name: 'Saturno',  aAU: 9.537, e: 0.0556, iDeg: 2.49, period: 10759.2, LDeg: 49.94432,  varpiDeg: 92.59887, omegaDeg: 113.71504, radiusAU: 58232.0 * KM_TO_AU, color: 0xd4a84b },
		  { name: 'Urano',    aAU: 19.19, e: 0.0472, iDeg: 0.77, period: 30688.5, LDeg: 313.23218, varpiDeg: 170.95427, omegaDeg: 74.22988, radiusAU: 25362.0 * KM_TO_AU, color: 0x88ccdd },
		  { name: 'Nettuno',  aAU: 30.07, e: 0.0086, iDeg: 1.77, period: 60182.0, LDeg: 304.88003, varpiDeg: 44.96476, omegaDeg: 131.72169, radiusAU: 24622.0 * KM_TO_AU, color: 0x4466dd }
		];

        const planets = [];

        planetData.forEach((data, idx) => {
            const a = data.aAU * AU_SCALE; // semi-major axis in scene units
            const b = a * Math.sqrt(1 - data.e * data.e); // semi-minor axis
            const c = a * data.e; // focus offset
            const inclination = THREE.MathUtils.degToRad(data.iDeg);

            // Planet mesh
            const geo = new THREE.SphereGeometry(data.radiusAU * AU_SCALE, 32, 32);
            const texKey = textureKeyMap[data.name];
			const planetTexture = textures[texKey] ? textures[texKey].low : null;
            const bumpScales = { 'Mercurio': 2.5, 'Terra': 1.5, 'Marte': 2.5 };
			const mat = new THREE.MeshStandardMaterial({
				map: planetTexture,
				bumpMap: bumpScales[data.name] ? planetTexture : null,
				bumpScale: bumpScales[data.name] || 0,
				color: planetTexture ? 0xffffff : data.color,
				roughness: 1.0,
				metalness: 0.0
			});
            const mesh = new THREE.Mesh(geo, mat);
			mesh.userData.currentLOD = 'low';
            scene.add(mesh);

            // Luci notturne Terra (texture Solar System Scope, CC BY 4.0)
            if (data.name === 'Terra') {
                const nightTex = new THREE.TextureLoader().load('Texture/Planets/4k_earth_nightmap.jpg');
                nightTex.wrapS = THREE.RepeatWrapping;
                mat.emissive = new THREE.Color(0xffcc88);
                mat.emissiveMap = nightTex;
                mat.emissiveIntensity = 1.4;
                const nightUniforms = { uSunDirNight: { value: new THREE.Vector3(1, 0, 0) } };
                mat.onBeforeCompile = (sh) => {
                    Object.assign(sh.uniforms, nightUniforms);
                    sh.vertexShader = sh.vertexShader
                        .replace('#include <common>', '#include <common>\nvarying vec3 vNightNormal;')
                        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvNightNormal = normalize(mat3(modelMatrix) * objectNormal);');
                    sh.fragmentShader = sh.fragmentShader
                        .replace('#include <common>', '#include <common>\nvarying vec3 vNightNormal;\nuniform vec3 uSunDirNight;')
                        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                            totalEmissiveRadiance *= 1.0 - smoothstep(-0.08, 0.18, dot(normalize(vNightNormal), uSunDirNight));`);
                };
                mesh.userData.nightUniforms = nightUniforms;
                mesh.userData.nightTexture = nightTex;
            }

            // Nuvole Terra: strato separato in lenta rotazione
            if (data.name === 'Terra') {
                const cloudTex = new THREE.TextureLoader().load('Texture/Planets/4k_earth_clouds.jpg');
                const clouds = new THREE.Mesh(
                    new THREE.SphereGeometry(data.radiusAU * AU_SCALE * 1.015, 48, 48),
                    new THREE.MeshStandardMaterial({
                        color: 0xffffff, alphaMap: cloudTex, transparent: true,
                        opacity: 0.85, depthWrite: false, roughness: 1.0, metalness: 0.0
                    })
                );
                mesh.add(clouds);
                window.__earthClouds = clouds;
            }

            // Ombra di Io su Giove (analitica)
            if (data.name === 'Giove') {
                const ioUniforms = {
                    uIoPos: { value: new THREE.Vector3(1e9, 0, 0) },
                    uIoRadius: { value: 0 },
                    uSunDirIo: { value: new THREE.Vector3(1, 0, 0) }
                };
                mat.onBeforeCompile = (sh) => {
                    Object.assign(sh.uniforms, ioUniforms);
                    sh.vertexShader = sh.vertexShader
                        .replace('#include <common>', '#include <common>\nvarying vec3 vIoWorldPos;')
                        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvIoWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
                    sh.fragmentShader = sh.fragmentShader
                        .replace('#include <common>', '#include <common>\nvarying vec3 vIoWorldPos;\nuniform vec3 uIoPos;\nuniform float uIoRadius;\nuniform vec3 uSunDirIo;')
                        .replace('#include <color_fragment>', `#include <color_fragment>
                            {
                                vec3 toIo = uIoPos - vIoWorldPos;
                                float along = dot(toIo, uSunDirIo);
                                float perp = length(toIo - uSunDirIo * along);
                                float ioShadow = (1.0 - smoothstep(uIoRadius * 0.85, uIoRadius * 1.15, perp)) * step(0.0, along);
                                diffuseColor.rgb *= 1.0 - ioShadow * 0.75;
                            }`);
                };
                mesh.userData.ioUniforms = ioUniforms;
            }

            // Anelli tenui Urano (quasi verticali) e Nettuno
            if (data.name === 'Urano' || data.name === 'Nettuno') {
                const isUranus = data.name === 'Urano';
                const rIn = data.radiusAU * AU_SCALE * (isUranus ? 1.65 : 1.7);
                const rOut = data.radiusAU * AU_SCALE * (isUranus ? 1.95 : 2.3);
                const faintRing = new THREE.Mesh(
                    new THREE.RingGeometry(rIn, rOut, 96, 1),
                    new THREE.MeshBasicMaterial({
                        color: isUranus ? 0xbfe8ee : 0x8aa8dd, side: THREE.DoubleSide,
                        transparent: true, opacity: isUranus ? 0.22 : 0.14, depthWrite: false
                    })
                );
                if (isUranus) { faintRing.rotation.x = 0.28; faintRing.rotation.z = 0.18; }
                else faintRing.rotation.x = Math.PI / 2.2;
                mesh.add(faintRing);
            }

            // Atmosfera: guscio Fresnel che brilla sul bordo
            const atmosphereDefs = {
                'Venere':  [0xe8c98a, 1.2, 0.95],
                'Terra':   [0x4d9fff, 1.18, 1.15],
                'Marte':   [0xd88a5a, 1.12, 0.4],
                'Giove':   [0xd8b48a, 1.15, 0.6],
                'Saturno': [0xe0c48a, 1.15, 0.6],
                'Urano':   [0x9fe0e8, 1.17, 0.8],
                'Nettuno': [0x5a8aff, 1.17, 0.8]
            };
            const atmoDef = atmosphereDefs[data.name];
            if (atmoDef) {
                const [atmoColor, atmoScale, atmoIntensity] = atmoDef;
                const atmo = new THREE.Mesh(
                    new THREE.SphereGeometry(data.radiusAU * AU_SCALE * atmoScale, 48, 48),
                    new THREE.ShaderMaterial({
                        transparent: true, blending: THREE.AdditiveBlending,
                        side: THREE.BackSide, depthWrite: false,
                        uniforms: {
                            uColor: { value: new THREE.Color(atmoColor) },
                            uIntensity: { value: atmoIntensity },
                            uSunDir: { value: new THREE.Vector3(1, 0, 0) }
                        },
                        vertexShader: `
                            varying vec3 vNormal; varying vec3 vWorldPos;
                            void main(){
                                vNormal = normalize(mat3(modelMatrix) * normal);
                                vec4 wp = modelMatrix * vec4(position, 1.0);
                                vWorldPos = wp.xyz;
                                gl_Position = projectionMatrix * viewMatrix * wp;
                            }`,
                        fragmentShader: `
                            uniform vec3 uColor; uniform float uIntensity; uniform vec3 uSunDir;
                            varying vec3 vNormal; varying vec3 vWorldPos;
                            void main(){
                                vec3 viewDir = normalize(cameraPosition - vWorldPos);
                                float rim = 1.0 - abs(dot(viewDir, normalize(vNormal)));
                                float fresnel = pow(rim, 5.0);
                                float fade = 1.0 - smoothstep(0.70, 1.0, rim);
                                float sunSide = clamp(dot(normalize(vNormal), uSunDir) * 0.6 + 0.55, 0.08, 1.0);
                                gl_FragColor = vec4(uColor, fresnel * fade * uIntensity * sunSide);
                            }`
                    })
                );
                mesh.add(atmo);
                mesh.userData.atmosphere = atmo;

                // Scattering interno sul bordo del disco + tinta tramonto al terminatore
                const duskColors = { 'Terra': 0xff8a4d, 'Venere': 0xffb36b, 'Marte': 0xff9a5a };
                const inner = new THREE.Mesh(
                    new THREE.SphereGeometry(data.radiusAU * AU_SCALE * 1.012, 64, 64),
                    new THREE.ShaderMaterial({
                        transparent: true, blending: THREE.AdditiveBlending,
                        side: THREE.FrontSide, depthWrite: false,
                        uniforms: {
                            uDay: { value: new THREE.Color(atmoColor) },
                            uDusk: { value: new THREE.Color(duskColors[data.name] || atmoColor) },
                            uSunDir: { value: new THREE.Vector3(1, 0, 0) },
                            uIntensity: { value: atmoIntensity }
                        },
                        vertexShader: `
                            varying vec3 vNormal; varying vec3 vWorldPos;
                            void main(){
                                vNormal = normalize(mat3(modelMatrix) * normal);
                                vec4 wp = modelMatrix * vec4(position, 1.0);
                                vWorldPos = wp.xyz;
                                gl_Position = projectionMatrix * viewMatrix * wp;
                            }`,
                        fragmentShader: `
                            uniform vec3 uDay; uniform vec3 uDusk; uniform vec3 uSunDir; uniform float uIntensity;
                            varying vec3 vNormal; varying vec3 vWorldPos;
                            void main(){
                                vec3 n = normalize(vNormal);
                                vec3 viewDir = normalize(cameraPosition - vWorldPos);
                                float rim = pow(1.0 - max(dot(viewDir, n), 0.0), 4.0);
                                float sunDot = dot(n, uSunDir);
                                float day = smoothstep(-0.12, 0.45, sunDot);
                                float dusk = exp(-pow(sunDot * 5.0, 2.0));
                                vec3 col = mix(uDusk, uDay, day);
                                float a = rim * (day * 0.8 + dusk * 0.55) * uIntensity;
                                gl_FragColor = vec4(col, a);
                            }`
                    })
                );
                mesh.add(inner);
                mesh.userData.atmosphereInner = inner;
            }

			// Saturn rings
			if (data.name === 'Saturno') {
				// Anelli: da 66,900 km a 140,220 km dal centro
				const ringInner = 66900 * KM_TO_AU * AU_SCALE;
				const ringOuter = 140220 * KM_TO_AU * AU_SCALE;
				const ringGeo = new THREE.RingGeometry(ringInner, ringOuter, 64);
				
				
				// Fix UVs for ring geometry to map texture correctly
				const pos = ringGeo.attributes.position;
				const uv = ringGeo.attributes.uv;
				for (let i = 0; i < pos.count; i++) {
					const x = pos.getX(i);
					const y = pos.getY(i);
					const dist = Math.sqrt(x * x + y * y);
					const normalizedDist = (dist - ringInner) / (ringOuter - ringInner);
					uv.setXY(i, normalizedDist, normalizedDist);
				}
				const ringMat = new THREE.MeshBasicMaterial({
					map: textures.saturnRing.low,
					side: THREE.DoubleSide,
					transparent: true,
					opacity: 0.7
				});
				const ring = new THREE.Mesh(ringGeo, ringMat);
				ring.rotation.x = Math.PI / 2.2;
				ring.userData.currentLOD = 'low';
				ring.userData.isRing = true;
				mesh.add(ring);

                // Ombre analitiche: anelli sul pianeta e pianeta sugli anelli
                const planetRadiusScene = data.radiusAU * AU_SCALE;
                const ringTilt = Math.PI / 2.2;
                const ringNormal = new THREE.Vector3(0, -Math.sin(ringTilt), Math.cos(ringTilt));
                const shadowUniforms = {
                    uSunDir: { value: new THREE.Vector3(1, 0, 0) },
                    uRingNormal: { value: ringNormal },
                    uRadius: { value: planetRadiusScene }
                };
                mat.onBeforeCompile = (sh) => {
                    Object.assign(sh.uniforms, shadowUniforms);
                    sh.vertexShader = sh.vertexShader
                        .replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;')
                        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObjPos = position;');
                    sh.fragmentShader = sh.fragmentShader
                        .replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;\nuniform vec3 uSunDir;\nuniform vec3 uRingNormal;\nuniform float uRadius;')
                        .replace('#include <color_fragment>', `#include <color_fragment>
                            {
                                vec3 p = vObjPos / uRadius;
                                float denom = dot(uSunDir, uRingNormal);
                                if (abs(denom) > 0.001) {
                                    float t = -dot(p, uRingNormal) / denom;
                                    if (t > 0.0) {
                                        float d = length(p + uSunDir * t);
                                        float ringShadow = smoothstep(1.18, 1.28, d) * (1.0 - smoothstep(2.18, 2.28, d));
                                        diffuseColor.rgb *= 1.0 - ringShadow * 0.55;
                                    }
                                }
                            }`);
                };
                ringMat.onBeforeCompile = (sh) => {
                    Object.assign(sh.uniforms, shadowUniforms);
                    sh.vertexShader = sh.vertexShader
                        .replace('#include <common>', '#include <common>\nvarying vec3 vRingPos;')
                        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRingPos = position;');
                    sh.fragmentShader = sh.fragmentShader
                        .replace('#include <common>', '#include <common>\nvarying vec3 vRingPos;\nuniform vec3 uSunDir;\nuniform float uRadius;')
                        .replace('#include <color_fragment>', `#include <color_fragment>
                            {
                                vec3 p = vRingPos / uRadius;
                                float along = dot(p, uSunDir);
                                float perp = length(p - uSunDir * along);
                                float planetShadow = (1.0 - smoothstep(0.92, 1.05, perp)) * step(along, 0.0);
                                diffuseColor.rgb *= 1.0 - planetShadow * 0.8;
                            }`);
                };
                mesh.userData.ringShadowUniforms = shadowUniforms;
			}

            // Orbit path (ellipse)
			const orbitGroup = new THREE.Group(); // niente rotation.x: le rotazioni sono già nei punti
			scene.add(orbitGroup);

			const orbitVecs = buildOrbitPoints({
			  a, b, e: data.e,
			  inclination,
			  varpiDeg: data.varpiDeg,
			  omegaDeg: data.omegaDeg
			}, 256);
			const orbitPoints = orbitVecs; // per compatibilità con il codice colori sotto
			const orbitGeo3D = new THREE.BufferGeometry().setFromPoints(orbitVecs);

			// Vertex colors: arco parziale con fade
			const orbitColorArray = new Float32Array(orbitPoints.length * 3);
			const phaseOffset = idx * 0.7; // ogni pianeta ha l'arco sfasato
			for (let i = 0; i < orbitPoints.length; i++) {
				const t = i / orbitPoints.length;
				const fade = Math.pow(Math.max(0, Math.sin((t + phaseOffset) * Math.PI)), 2.0);
				orbitColorArray[i * 3] = fade;
				orbitColorArray[i * 3 + 1] = fade;
				orbitColorArray[i * 3 + 2] = fade;
			}
			orbitGeo3D.setAttribute('color', new THREE.Float32BufferAttribute(orbitColorArray, 3));

			const orbitLine = new THREE.Line(orbitGeo3D, new THREE.LineBasicMaterial({
				color: 0x7dd3fc,
				transparent: true,
				opacity: 0.25,
				vertexColors: true
			}));
			orbitGroup.add(orbitLine);

            // Store planet info
			planets.push({
				mesh, a, b, c, e: data.e, inclination,
				period: data.period,
				LDeg: data.LDeg, varpiDeg: data.varpiDeg, omegaDeg: data.omegaDeg,
				name: data.name,
				texKey: textureKeyMap[data.name],
				realRadius: data.radiusAU * AU_SCALE, // raggio reale in unità scena
			});
        });
		
		// === DWARF PLANETS ===
		const dwarfPlanetData = [
		  { name: 'Cerere',   aAU: 2.77,  e: 0.0758, iDeg: 10.59, period: 1681.63,  LDeg: 95.99,  varpiDeg: 73.6,  omegaDeg: 80.31,  radiusAU: 473.0 * KM_TO_AU,  color: 0xaaaaaa },
		  { name: 'Plutone',  aAU: 39.48, e: 0.2488, iDeg: 17.16, period: 90560.0,  LDeg: 238.93, varpiDeg: 224.07, omegaDeg: 110.30, radiusAU: 1188.3 * KM_TO_AU, color: 0xc8a882 },
		  { name: 'Eris',     aAU: 67.67, e: 0.4407, iDeg: 44.04, period: 203830.0, LDeg: 204.16, varpiDeg: 187.15, omegaDeg: 35.95,  radiusAU: 1163.0 * KM_TO_AU, color: 0xdddddd },
		  { name: 'Haumea',   aAU: 43.13, e: 0.1912, iDeg: 28.22, period: 103468.0, LDeg: 209.07, varpiDeg: 240.20, omegaDeg: 121.90, radiusAU: 816.0 * KM_TO_AU,  color: 0xddbbbb },
		  { name: 'Makemake', aAU: 45.79, e: 0.1559, iDeg: 28.96, period: 113183.0, LDeg: 165.51, varpiDeg: 294.83, omegaDeg: 79.62,  radiusAU: 715.0 * KM_TO_AU,  color: 0xcc9966 }
		];

		const dwarfPlanets = [];

		dwarfPlanetData.forEach((data) => {
			const a = data.aAU * AU_SCALE;
			const b = a * Math.sqrt(1 - data.e * data.e);
			const c = a * data.e;
			const inclination = THREE.MathUtils.degToRad(data.iDeg);

			// Dwarf planet mesh
			const geo = new THREE.SphereGeometry(data.radiusAU * AU_SCALE, 24, 24);
			const texKey = textureKeyMap[data.name];
			const dwarfTexture = textures[texKey] ? textures[texKey].low : null;
			const mat = new THREE.MeshStandardMaterial({
				map: dwarfTexture,
				color: dwarfTexture ? 0xffffff : data.color,
				roughness: 0.8,
				metalness: 0.05
			});
			const mesh = new THREE.Mesh(geo, mat);
			mesh.userData.currentLOD = 'low';
			scene.add(mesh);

			// Orbit path (ellipse) 
			const orbitGroup = new THREE.Group();
			scene.add(orbitGroup);

			const orbitVecs = buildOrbitPoints({
			  a, b, e: data.e,
			  inclination,
			  varpiDeg: data.varpiDeg,
			  omegaDeg: data.omegaDeg
			}, 256);
			const orbitPoints = orbitVecs;
			const orbitGeo3D = new THREE.BufferGeometry().setFromPoints(orbitVecs);

			// Vertex colors: arco parziale con fade
			const orbitColorArray = new Float32Array(orbitPoints.length * 3);
			const phaseOffset = Math.random() * 2;
			for (let i = 0; i < orbitPoints.length; i++) {
				const t = i / orbitPoints.length;
				const fade = Math.pow(Math.max(0, Math.sin((t + phaseOffset) * Math.PI)), 2.0);
				orbitColorArray[i * 3] = fade;
				orbitColorArray[i * 3 + 1] = fade;
				orbitColorArray[i * 3 + 2] = fade;
			}
			orbitGeo3D.setAttribute('color', new THREE.Float32BufferAttribute(orbitColorArray, 3));

			const orbitLine = new THREE.Line(orbitGeo3D, new THREE.LineBasicMaterial({
				color: 0x7dd3fc,
				transparent: true,
				opacity: 0.18,
				vertexColors: true
			}));
			orbitGroup.add(orbitLine);

			// Store dwarf planet info
			dwarfPlanets.push({
				mesh, a, b, c, e: data.e, inclination,
				period: data.period,
				LDeg: data.LDeg, varpiDeg: data.varpiDeg, omegaDeg: data.omegaDeg,
				name: data.name,
				texKey: textureKeyMap[data.name],
				realRadius: data.radiusAU * AU_SCALE,
			});
		});
		
		// === NATURAL SATELLITES ===
		// aAU = semiasse maggiore in AU, radiusAU = raggio in AU
		const satelliteData = {
			'Terra': [
				{ name: 'Luna', aAU: 384400 * KM_TO_AU, e: 0.0549, iDeg: 5.145, period: 27.322, radiusAU: 1737.4 * KM_TO_AU, color: 0xcccccc, textured: true }
			],
			'Marte': [
				{ name: 'Phobos', aAU: 9376 * KM_TO_AU, e: 0.0151, iDeg: 1.093, period: 0.3189, radiusAU: 11.27 * KM_TO_AU, color: 0x998877 },
				{ name: 'Deimos', aAU: 23463 * KM_TO_AU, e: 0.0002, iDeg: 0.93, period: 1.2624, radiusAU: 6.2 * KM_TO_AU, color: 0x887766 }
			],
			'Giove': [
				{ name: 'Io', aAU: 421700 * KM_TO_AU, e: 0.0041, iDeg: 0.05, period: 1.769, radiusAU: 1821.6 * KM_TO_AU, color: 0xddcc44 },
				{ name: 'Europa', aAU: 671034 * KM_TO_AU, e: 0.009, iDeg: 0.47, period: 3.551, radiusAU: 1560.8 * KM_TO_AU, color: 0xccbbaa },
				{ name: 'Ganimede', aAU: 1070412 * KM_TO_AU, e: 0.0013, iDeg: 0.18, period: 7.155, radiusAU: 2634.1 * KM_TO_AU, color: 0x998877 },
				{ name: 'Callisto', aAU: 1882709 * KM_TO_AU, e: 0.0074, iDeg: 0.19, period: 16.689, radiusAU: 2410.3 * KM_TO_AU, color: 0x665544 },
				{ name: 'Amaltea', aAU: 181366 * KM_TO_AU, e: 0.003, iDeg: 0.38, period: 0.498, radiusAU: 83.5 * KM_TO_AU, color: 0xaa6644 }
			],
			'Saturno': [
				{ name: 'Mimante', aAU: 185539 * KM_TO_AU, e: 0.0196, iDeg: 1.574, period: 0.942, radiusAU: 198.2 * KM_TO_AU, color: 0xcccccc },
				{ name: 'Encelado', aAU: 238042 * KM_TO_AU, e: 0.0047, iDeg: 0.009, period: 1.370, radiusAU: 252.1 * KM_TO_AU, color: 0xeeeeff },
				{ name: 'Teti', aAU: 294619 * KM_TO_AU, e: 0.0001, iDeg: 1.12, period: 1.888, radiusAU: 531.1 * KM_TO_AU, color: 0xdddddd },
				{ name: 'Dione', aAU: 377396 * KM_TO_AU, e: 0.0022, iDeg: 0.019, period: 2.737, radiusAU: 561.4 * KM_TO_AU, color: 0xccccbb },
				{ name: 'Rea', aAU: 527108 * KM_TO_AU, e: 0.0013, iDeg: 0.345, period: 4.518, radiusAU: 763.8 * KM_TO_AU, color: 0xbbbbaa },
				{ name: 'Titano', aAU: 1221870 * KM_TO_AU, e: 0.0288, iDeg: 0.34, period: 15.945, radiusAU: 2574.7 * KM_TO_AU, color: 0xdd9944 },
				{ name: 'Giapeto', aAU: 3560820 * KM_TO_AU, e: 0.0286, iDeg: 15.47, period: 79.322, radiusAU: 734.5 * KM_TO_AU, color: 0x887766 },
				{ name: 'Elena', aAU: 377396 * KM_TO_AU, e: 0.012, iDeg: 0.213, period: 2.737, radiusAU: 17.6 * KM_TO_AU, color: 0xaaaaaa }
			],
			'Urano': [
				{ name: 'Ariel', aAU: 190900 * KM_TO_AU, e: 0.0012, iDeg: 0.26, period: 2.520, radiusAU: 578.9 * KM_TO_AU, color: 0xbbcccc },
				{ name: 'Umbriel', aAU: 266000 * KM_TO_AU, e: 0.0039, iDeg: 0.128, period: 4.144, radiusAU: 584.7 * KM_TO_AU, color: 0x777788 },
				{ name: 'Titania', aAU: 436300 * KM_TO_AU, e: 0.0011, iDeg: 0.34, period: 8.706, radiusAU: 788.9 * KM_TO_AU, color: 0xaabbaa },
				{ name: 'Oberon', aAU: 583500 * KM_TO_AU, e: 0.0014, iDeg: 0.058, period: 13.463, radiusAU: 761.4 * KM_TO_AU, color: 0x998888 },
				{ name: 'Miranda', aAU: 129390 * KM_TO_AU, e: 0.0013, iDeg: 4.232, period: 1.413, radiusAU: 235.8 * KM_TO_AU, color: 0xaaaaaa }
			],
			'Nettuno': [
				{ name: 'Tritone', aAU: 354759 * KM_TO_AU, e: 0.000016, iDeg: 156.885, period: 5.877, radiusAU: 1353.4 * KM_TO_AU, color: 0xaabbcc },
				{ name: 'Nereide', aAU: 5513818 * KM_TO_AU, e: 0.7507, iDeg: 7.23, period: 360.14, radiusAU: 170.0 * KM_TO_AU, color: 0x999999 },
				{ name: 'Naiade', aAU: 48227 * KM_TO_AU, e: 0.0003, iDeg: 4.75, period: 0.294, radiusAU: 33.0 * KM_TO_AU, color: 0x888888 },
				{ name: 'Talassa', aAU: 50075 * KM_TO_AU, e: 0.0002, iDeg: 0.21, period: 0.311, radiusAU: 41.0 * KM_TO_AU, color: 0x888899 },
				{ name: 'Despina', aAU: 52526 * KM_TO_AU, e: 0.0001, iDeg: 0.07, period: 0.335, radiusAU: 75.0 * KM_TO_AU, color: 0x889988 }
			]
		};

		const satelliteDataPlutone = [
			{ name: 'Caronte', aAU: 19591 * KM_TO_AU, e: 0.0002, iDeg: 0.08, period: 6.387, radiusAU: 606.0 * KM_TO_AU, color: 0x999988 }
		];

		const satellites = [];
		const satelliteGenericTexture = textures.asteroid.low;

		function createSatellitesForBody(parentMesh, parentName, satDataArray) {
			satDataArray.forEach(satData => {
				const a = satData.aAU * AU_SCALE;
				const b = a * Math.sqrt(1 - satData.e * satData.e);
				const c = a * satData.e;
				const inclination = THREE.MathUtils.degToRad(satData.iDeg);

				// Satellite mesh
				const geo = new THREE.SphereGeometry(satData.radiusAU * AU_SCALE, 16, 16);
				let mat;
				if (satData.textured && satData.name === 'Luna') {
					mat = new THREE.MeshStandardMaterial({
						map: textures.moon.low,
						bumpMap: textures.moon.low,
						bumpScale: 3.0,
						roughness: 1.0,
						metalness: 0.0
					});
					const eclipseUniforms = {
						uEarthPos: { value: new THREE.Vector3(1e9, 0, 0) },
						uEarthRadius: { value: 0 },
						uSunDirEclipse: { value: new THREE.Vector3(1, 0, 0) }
					};
					mat.onBeforeCompile = (sh) => {
						Object.assign(sh.uniforms, eclipseUniforms);
						sh.vertexShader = sh.vertexShader
							.replace('#include <common>', '#include <common>\nvarying vec3 vEclipseWorldPos;')
							.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvEclipseWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
						sh.fragmentShader = sh.fragmentShader
							.replace('#include <common>', '#include <common>\nvarying vec3 vEclipseWorldPos;\nuniform vec3 uEarthPos;\nuniform float uEarthRadius;\nuniform vec3 uSunDirEclipse;')
							.replace('#include <color_fragment>', `#include <color_fragment>
								{
									vec3 toEarth = uEarthPos - vEclipseWorldPos;
									float along = dot(toEarth, uSunDirEclipse);
									float perp = length(toEarth - uSunDirEclipse * along);
									float eclipse = (1.0 - smoothstep(uEarthRadius * 0.9, uEarthRadius * 1.25, perp)) * step(0.0, along);
									diffuseColor.rgb *= 1.0 - eclipse * 0.82;
									diffuseColor.rgb += vec3(0.45, 0.16, 0.08) * eclipse * 0.25;
								}`);
					};
					window.__lunaEclipseUniforms = eclipseUniforms;
				} else {
					mat = new THREE.MeshStandardMaterial({
						map: satelliteGenericTexture,
						color: satData.color,
						roughness: 0.85,
						metalness: 0.05
					});
				}
				const mesh = new THREE.Mesh(geo, mat);
				mesh.userData.currentLOD = 'low';
				scene.add(mesh);

				// Orbit line
				const orbitGroup = new THREE.Group();
				scene.add(orbitGroup);

				const orbitCurve = new THREE.EllipseCurve(
					-c, 0,
					a, b,
					0, 2 * Math.PI,
					false, 0
				);
				const orbitPoints = orbitCurve.getPoints(128);
				const orbitGeo3D = new THREE.BufferGeometry().setFromPoints(
					orbitPoints.map(p => new THREE.Vector3(p.x, 0, p.y))
				);

				// Vertex colors: arco parziale con fade
				const satOrbitColors = new Float32Array(orbitPoints.length * 3);
				const satPhase = Math.random() * 2;
				for (let i = 0; i < orbitPoints.length; i++) {
					const t = i / orbitPoints.length;
					const fade = Math.pow(Math.max(0, Math.sin((t + satPhase) * Math.PI)), 2.0);
					satOrbitColors[i * 3] = fade;
					satOrbitColors[i * 3 + 1] = fade;
					satOrbitColors[i * 3 + 2] = fade;
				}
				orbitGeo3D.setAttribute('color', new THREE.Float32BufferAttribute(satOrbitColors, 3));

				const orbitLine = new THREE.Line(orbitGeo3D, new THREE.LineBasicMaterial({
					color: 0x7dd3fc,
					transparent: true,
					opacity: 0.15,
					vertexColors: true
				}));
				orbitGroup.add(orbitLine);
				orbitGroup.rotation.x = inclination;

				satellites.push({
					mesh,
					orbitGroup,
					a,
					b,
					c,
					inclination,
					period: satData.period,
					name: satData.name,
					parentName,
					parentMesh,
					realRadius: satData.radiusAU * AU_SCALE,
					phase: Math.random() * Math.PI * 2,
					isLuna: satData.name === 'Luna'
				});
			});
		}

		// Create satellites for planets
		planets.forEach(planet => {
			if (satelliteData[planet.name]) {
				createSatellitesForBody(planet.mesh, planet.name, satelliteData[planet.name]);
			}
		});

		// Create satellites for Plutone (dwarf planet)
		const plutoObj = dwarfPlanets.find(p => p.name === 'Plutone');
		if (plutoObj) {
			createSatellitesForBody(plutoObj.mesh, 'Plutone', satelliteDataPlutone);
		}

        // === TIME CONTROLS ===
        let isPlaying = true;
        let speedMultiplier = 1.0;
        let simulatedDays = 0;
		const SIM_START_DATE = new Date(); // data odierna
		const J2000 = new Date(Date.UTC(2000, 0, 1, 12, 0, 0));  // epoca di riferimento
		const daysFromJ2000 = (SIM_START_DATE.getTime() - J2000.getTime()) / 86400000;

		
		
		
		
		

		const playBtn = document.getElementById('play-btn');
		const playIcon = document.getElementById('play-icon');
		const speedControl = document.getElementById('speed-control');
		const speeds = [0.1, 0.5, 1, 2, 5, 10, 20, 50];
		let speedIdx = 2; // parte da 1x

		playBtn.addEventListener('click', () => {
			isPlaying = !isPlaying;
			if (isPlaying) {
				playIcon.innerHTML = '<polygon points="8,5 19,12 8,19"/>';
			} else {
				playIcon.innerHTML = '<rect x="7" y="5" width="3" height="14"/><rect x="14" y="5" width="3" height="14"/>';
			}
		});

		speedControl.addEventListener('click', () => {
			speedIdx = (speedIdx + 1) % speeds.length;
			speedMultiplier = speeds[speedIdx];
			speedControl.innerHTML = '<span>' + speeds[speedIdx] + '</span>x';
		});
		
		const timelineTrack = document.getElementById('timeline-track');
		const timelineFill = document.getElementById('timeline-fill');

		timelineTrack.addEventListener('click', (e) => {
			const rect = timelineTrack.getBoundingClientRect();
			const ratio = (e.clientX - rect.left) / rect.width;
			// Permette di saltare avanti/indietro nel tempo simulato
			// Mappiamo 0-100% su 0-365 giorni (un anno)
			simulatedDays = ratio * 365.25 * speedMultiplier;
		});
		

        // === RESIZE ===
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
            composer.setSize(window.innerWidth, window.innerHeight);
        });

        // === ANIMATION LOOP ===
        const clock = new THREE.Clock();

		
		
		// === SEARCH & TRACKING SYSTEM ===
		const searchInput = document.getElementById('search-input');
		const searchSuggestions = document.getElementById('search-suggestions');
		const searchStatus = document.getElementById('search-status');
		const trackingIndicator = document.getElementById('tracking-indicator');
		const trackingName = document.getElementById('tracking-name');
		const stopTrackingBtn = document.getElementById('stop-tracking');

		// Searchable objects catalog
		const searchableObjects = [
			{ name: 'Sole', aliases: ['sun', 'stella'], icon: '☀️', type: 'star', getPosition: () => sun.position.clone() },
			...planets.map(p => ({
				name: p.name,
				aliases: [p.name.toLowerCase()],
				icon: '🪐',
				type: 'planet',
				getPosition: () => p.mesh.position.clone()
			})),
			...dwarfPlanets.map(p => ({
				name: p.name,
				aliases: [p.name.toLowerCase(), 'nano ' + p.name.toLowerCase()],
				icon: '🔹',
				type: 'dwarf',
				getPosition: () => p.mesh.position.clone()
			}))
		];

		// Deep sky objects (approximate positions for educational purposes)
		const deepSkyObjects = [
			{ name: 'M31 - Andromeda', aliases: ['m31', 'andromeda'], icon: '🌌', type: 'deepsky', texKey: 'm31', getPosition: () => new THREE.Vector3(400, 50, -200) },
			{ name: 'M42 - Nebulosa di Orione', aliases: ['m42', 'orione', 'orion'], icon: '🌌', type: 'deepsky', texKey: 'm42', getPosition: () => new THREE.Vector3(-300, -30, 350) },
			{ name: 'M45 - Pleiadi', aliases: ['m45', 'pleiadi', 'pleiades'], icon: '✨', type: 'deepsky', texKey: 'm45', getPosition: () => new THREE.Vector3(200, 80, 300) },
		];
		searchableObjects.push(...deepSkyObjects);
		
		deepSkyObjects.forEach(dso => {
			const texData = textures[dso.texKey];
			const initialTexture = texData ? texData.low : null;

			const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
				map: initialTexture,
				color: initialTexture ? 0xffffff : 0xaaccff,
				transparent: true,
				opacity: initialTexture ? 0.9 : 0.4,
				blending: THREE.AdditiveBlending,
				depthWrite: false
			}));
			
			const pos = dso.getPosition();
			sprite.position.copy(pos);
			sprite.scale.set(5, 5, 1);
			
			// Prepariamo lo sprite per il sistema LOD
			sprite.userData.currentLOD = 'low';
			
			// Salviamo il riferimento allo sprite dentro l'oggetto per poterlo aggiornare dopo
			dso.sprite = sprite; 
			
			scene.add(sprite);
		});
		
		// Add satellites to searchable objects
		satellites.forEach(sat => {
			searchableObjects.push({
				name: sat.name,
				aliases: [sat.name.toLowerCase()],
				icon: '🌙',
				type: 'satellite',
				getPosition: () => sat.mesh.position.clone()
			});
		});
		
		

		// Tracking state
		let trackingTarget = null;
		let isAnimatingCamera = false;
		let cameraAnimStart = null;
		let cameraAnimDuration = 1500; // ms
		let cameraStartPos = new THREE.Vector3();
		let cameraEndOffset = new THREE.Vector3();
		let userInterrupted = false;
		let trackingMode = 'observe'; // 'observe' = camera fissa che guarda, 'follow' = camera segue l'oggetto
		let pendingFollowTransition = false; // true quando stiamo animando verso follow dopo un click
		
		
		// === OBSERVE DINAMICO ===
		let observeAnchorPos = new THREE.Vector3();   // posizione base (ferma) della camera in observe
		let observeTangentDir = new THREE.Vector3();  // direzione di marcia dell'oggetto lungo l'orbita
		let observeAngleStart = 0;                     // angolo dell'oggetto al momento dell'aggancio
		let observeUserZoom = 1.0;                     // fattore di zoom dell'utente (1 = distanza base)
		let observeOffRadial = 0;
		let observeOffTangent = 0;
		let observeOffUp = 0;
		const OBSERVE_RELEASE = Math.PI * 0.28;        // soglia oltre cui la camera inizia a inseguire
		const OBSERVE_CHASE_FACTOR = 0.55;             // <1: la camera resta più lenta dell'oggetto
		const OBSERVE_SMOOTH = 0.04;                   // morbidezza del movimento della camera
		let observeStartTime = 0;               // istante di aggancio (per il timing delle fasi)
		const OBSERVE_PHASE12_DURATION = 4.0;   // secondi di camera ferma prima dell'inseguimento
		let observePhase = 'TRANSIT';               // 'TRANSIT' (camera ferma) | 'CHASE' (inseguimento)
		let observeFixedPos = new THREE.Vector3();  // posizione fissa camera durante il transito
		let chaseDist = 0;                          // distanza di inseguimento in fase CHASE
		let obsCinePhase = 'APPROACH'; // 'APPROACH', 'LOCKON', 'SLINGSHOT', 'TRAIL'
		let obsCineStartTime = 0;
		let obsCineAnchorPos = new THREE.Vector3();
		let obsCinePrevTargetPos = new THREE.Vector3();
		let obsCineTransitionProgress = 0;
		let obsCineSmoothVel = new THREE.Vector3(); // filtro passa-basso per tangente
		let observeBaseDistance = 0;
		let followPrevTargetPos = new THREE.Vector3();
		let cinematicFovTarget = 60;

		function getSearchResults(query) {
			if (!query || query.length === 0) return [];
			const q = query.toLowerCase().trim();
			return searchableObjects.filter(obj => {
				if (obj.name.toLowerCase().includes(q)) return true;
				return obj.aliases.some(a => a.includes(q));
			});
		}
		
		
		// === PARSING SEMANTICO DELLE QUERY (via Ollama) ===
		async function resolveQuerySemantic(query) {
			// Nomi esatti disponibili nel catalogo, da passare all'AI come vincolo
			const catalog = searchableObjects.map(o => o.name);

			const system = `Sei un interprete di comandi per un simulatore 3D del Sistema Solare.
		L'utente scrive una richiesta in linguaggio naturale. Devi individuare UN SOLO corpo celeste
		tra quelli disponibili e restituirlo. Rispondi SOLO con JSON valido nel formato:
		{"target":"<nome esatto dalla lista>","found":true}
		oppure {"target":null,"found":false} se nessuno corrisponde.
		Il campo "target" DEVE essere IDENTICO a uno dei nomi della lista fornita, rispettando maiuscole e accenti.
		Conoscenze utili: la luna più grande di Giove è Ganimede; la più grande di Saturno è Titano;
		la più grande di Nettuno è Tritone; la luna della Terra è la Luna.
		Il pianeta più grande è Giove; il più piccolo è Mercurio; il più caldo è Venere;
		il pianeta rosso è Marte; il gigante con gli anelli è Saturno.`;

			const prompt = `Corpi disponibili (usa ESATTAMENTE questi nomi): ${catalog.join(', ')}.
		Richiesta utente: "${query}".`;

			const res = await AI.ask({
				prompt,
				system,
				json: true,
				useCache: true,
				timeout: 30000
			});

			// Validazione rigorosa: il target deve esistere davvero nel catalogo
			if (res && res.found && res.target) {
				const match = searchableObjects.find(
					o => o.name.toLowerCase() === String(res.target).toLowerCase()
				);
				if (match) return match.name;
			}
			return null;
		}
		

		function showSuggestions(results) {
			if (results.length === 0) {
				searchSuggestions.classList.remove('visible');
				return;
			}
			searchSuggestions.innerHTML = results.map(r =>
				`<div class="suggestion-item" data-name="${r.name}">
					<span class="sg-icon">${r.icon}</span>
					<span>${r.name}</span>
				</div>`
			).join('');
			searchSuggestions.classList.add('visible');

			// Click handlers
			searchSuggestions.querySelectorAll('.suggestion-item').forEach(el => {
				el.addEventListener('click', () => {
					const name = el.getAttribute('data-name');
					searchInput.value = name;
					searchSuggestions.classList.remove('visible');
					navigateToObject(name);
				});
			});
		}

		function showStatus(msg, duration = 2500) {
			searchStatus.textContent = msg;
			searchStatus.classList.add('visible');
			setTimeout(() => searchStatus.classList.remove('visible'), duration);
		}
		
		
		// === GUIDA TURISTICA AI ===
		const staticDescriptions = {
		  'Sole': 'La stella al centro del Sistema Solare: contiene il 99,8% della massa totale del sistema.',
		  'Cometa di Halley': 'La cometa più famosa: periodo 75,3 anni, ultimo perielio nel 1986, prossimo nel 2061. Lontana dal Sole è un nucleo spento; avvicinandosi sviluppa chioma e due code.',
		  'Mercurio': 'Il pianeta più piccolo e più vicino al Sole, con enormi escursioni termiche.',
		  'Venere': 'Avvolto da una densa atmosfera di CO₂, è il pianeta più caldo del Sistema Solare.',
		  'Terra': 'L\'unico pianeta conosciuto ad ospitare la vita, con acqua liquida in superficie.',
		  'Marte': 'Il pianeta rosso, con la montagna più alta del Sistema Solare, l\'Olympus Mons.',
		  'Giove': 'Il gigante gassoso più grande, celebre per la sua Grande Macchia Rossa.',
		  'Saturno': 'Famoso per il suo spettacolare sistema di anelli fatti di ghiaccio e roccia.',
		  'Urano': 'Un gigante ghiacciato che ruota "sdraiato" sul suo asse orbitale.',
		  'Nettuno': 'Il pianeta più esterno, con i venti più veloci del Sistema Solare.'
		};

		let narrationSignal = null; // per annullare la narrazione al cambio oggetto
		
		
		function sanitizeLLM(text) {
			return text
				.replace(/<\/?(?:backspace|eos|bos|pad|unk|end_of_turn|start_of_turn|s)>/gi, '')
				.replace(/<\|[^|>]*\|>/g, '')   // token tipo <|...|>
				.replace(/<[^>\n]{1,40}>/g, '') // tag brevi residui
				.replace(/[ \t]{2,}/g, ' ');
		}
		

		function buildPrompt(obj) {
		  let details = `Nome: ${obj.name}.`;
		  const pd = planetData.find(d => d.name === obj.name)
				  || dwarfPlanetData.find(d => d.name === obj.name);
		  const s = satellites.find(x => x.name === obj.name);
		  if (pd) {
			details += ` Distanza dal Sole: ${pd.aAU} UA. Raggio: ${(pd.radiusAU / KM_TO_AU).toFixed(0)} km. Periodo orbitale: ${pd.period} giorni.`;
		  } else if (s) {
			details += ` Satellite di ${s.parentName}. Periodo orbitale: ${s.period} giorni.`;
		  } else if (obj.name === 'Sole') {
			details += ` È la stella centrale del Sistema Solare.`;
		  }
		  return `Descrivi in italiano il seguente corpo celeste per un visitatore curioso. Scrivi in modo scorrevole affascinante ed entusiasta. Aggiungi una curiosità \n${details}`;
		}

		async function narrateObject(obj) {
		  if (!Settings.value.functioning.aiNarration) return;
		  const statusEl = document.getElementById('ai-status');
		  const bodyEl = document.getElementById('ai-narration');
		  const panel = document.getElementById('ai-panel');
		  panel.classList.add('visible');
		  panel.classList.add('generating');

		  // AI disattiva → fallback statico, nessuna chiamata a Ollama
		  if (!AI.enabled) {
			statusEl.textContent = 'AI offline';
			const fallback = staticDescriptions[obj.name] || `${obj.name}: descrizione AI non disponibile.`;
			bodyEl.textContent = fallback;
			TTS.speak(fallback);
			return;
		  }

		  // annulla eventuale narrazione precedente ancora in corso
		  if (narrationSignal) narrationSignal.abort();
		  narrationSignal = new AbortController();

		  bodyEl.textContent = '';
		  statusEl.textContent = 'genero…';

		  try {
		   let lastSpokenIndex = 0; // quanti caratteri di 'full' sono già stati letti

			await AI.ask({
			  system: 'Sei una guida spaziale entusiasta e sintetica. Rispondi in italiano, 2-3 frasi, max 60 parole, senza elenchi.',
			  prompt: buildPrompt(obj),
			  stream: true,
			  signal: narrationSignal.signal,
			  onChunk: (_piece, full) => {
			    const clean = sanitizeLLM(full);
				bodyEl.textContent = clean;

				// Legge le frasi complete non ancora pronunciate
				const pending = clean.slice(lastSpokenIndex);
				// Trova l'ultima punteggiatura di fine frase nel testo pendente
				const match = pending.match(/[^.!?…]*[.!?…]+/g);
				if (match) {
				  const completeSentences = match.join('');
				  if (completeSentences.trim()) {
					TTS.speakChunk(completeSentences);
					lastSpokenIndex += completeSentences.length;
				  }
				}
			  }
			});

			panel.classList.remove('generating');
			statusEl.textContent = 'AI';

			// Legge l'eventuale coda residua (testo dopo l'ultima frase completa)
			const remaining = bodyEl.textContent.slice(lastSpokenIndex);
			if (remaining.trim()) {
			  TTS.speakChunk(remaining);
			}	
					
		  } catch (e) {
			panel.classList.remove('generating');
			if (e.name === 'AbortError') return; // cambio oggetto: normale
			console.warn('[AI] narrazione fallita:', e);
			bodyEl.textContent = staticDescriptions[obj.name] || `${obj.name}.`;
			statusEl.textContent = 'AI offline';
		  }
		}
		
		
		
		
		
		function updateInfoCard(obj) {
			const panel = document.getElementById('info-panel');
			const nameEl = document.getElementById('info-name');
			const typeEl = document.getElementById('info-type');
			const distEl = document.getElementById('info-distance');
			const radiusEl = document.getElementById('info-radius');
			const periodEl = document.getElementById('info-period');
			const speedEl = document.getElementById('info-speed');

			let data = null;

			// Cerca tra pianeti
			const p = planets.find(pl => pl.name === obj.name);
			if (p) {
				const pd = planetData.find(d => d.name === obj.name);
				data = {
					type: 'Pianeta',
					distance: pd.aAU.toFixed(2),
					radius: (pd.radiusAU / KM_TO_AU).toFixed(0),
					period: pd.period.toFixed(1),
					speed: ((2 * Math.PI * pd.aAU * 149597870.7) / (pd.period * 86400)).toFixed(2)
				};
			}

			// Cerca tra pianeti nani
			const d = dwarfPlanets.find(dp => dp.name === obj.name);
			if (d) {
				const dd = dwarfPlanetData.find(x => x.name === obj.name);
				data = {
					type: 'Pianeta nano',
					distance: dd.aAU.toFixed(2),
					radius: (dd.radiusAU / KM_TO_AU).toFixed(0),
					period: dd.period.toFixed(1),
					speed: ((2 * Math.PI * dd.aAU * 149597870.7) / (dd.period * 86400)).toFixed(2)
				};
			}

			// Cerca tra satelliti
			const s = satellites.find(sa => sa.name === obj.name);
			if (s) {
				data = {
					type: `Satellite di ${s.parentName}`,
					distance: (s.a / AU_SCALE).toFixed(5),
					radius: (s.realRadius / AU_SCALE / KM_TO_AU).toFixed(0),
					period: s.period.toFixed(2),
					speed: '—'
				};
			}

			// Sole
			if (obj.name === 'Sole') {
				data = {
					type: 'Stella',
					distance: '0',
					radius: '695700',
					period: '—',
					speed: '—'
				};
			}

			if (data) {
				nameEl.textContent = obj.name;
				typeEl.textContent = data.type;
				distEl.innerHTML = data.distance + '<span class="info-data-unit">AU</span>';
				radiusEl.innerHTML = Number(data.radius).toLocaleString() + '<span class="info-data-unit">km</span>';
				periodEl.innerHTML = data.period + '<span class="info-data-unit">giorni</span>';
				speedEl.innerHTML = data.speed + '<span class="info-data-unit">km/s</span>';
				panel.classList.add('visible');
				// === ESPLORAZIONE DIDATTICA: bottone modulare, aperto via window.__exploreModule ===
				const exploreBtn = document.getElementById('info-explore-btn');
				if (exploreBtn) {
					const bodyId = obj.name.toLowerCase(); // id explore = nome corpo in minuscolo
					if (window.__exploreModule && typeof window.__exploreModule.hasBody === 'function' && window.__exploreModule.hasBody(bodyId)) {
						exploreBtn.style.display = 'block';
						exploreBtn.textContent = (Settings.value.language === 'en') ? '🔭 Explore' : '🔭 Esplora';
						exploreBtn.onclick = () => window.__exploreModule.open(bodyId);
					} else {
						exploreBtn.style.display = 'none';
					}
				}
				if (!(typeof Game !== 'undefined' && Game.isGameMode && Game.isGameMode())) { narrateObject(obj); }
				
			}
		}
		
		
		
		

		function navigateToObject(name) {
			const obj = searchableObjects.find(o => o.name === name);
			if (!obj) {
				showStatus('⚠ OGGETTO NON TROVATO');
				return;
			}

			trackingTarget = obj;
			userInterrupted = false;
			window._overviewAnim = null;

			const targetPos = obj.getPosition();
			let offsetDist = 0.01;
			if (obj.type === 'star') {
				offsetDist = sunRadiusScene * 5;
			} else if (obj.type === 'planet') {
				const pObj = planets.find(p => p.name === name);
				if (pObj) {
					const fovRad = THREE.MathUtils.degToRad(camera.fov);
					const desiredAngularSize = fovRad * 0.45;
					offsetDist = pObj.realRadius / Math.tan(desiredAngularSize / 2);
					offsetDist = Math.max(offsetDist, pObj.realRadius * 3);
				}
			} else if (obj.type === 'dwarf') {
				const dObj = dwarfPlanets.find(p => p.name === name);
				if (dObj) {
					const fovRad = THREE.MathUtils.degToRad(camera.fov);
					const desiredAngularSize = fovRad * 0.45;
					offsetDist = dObj.realRadius / Math.tan(desiredAngularSize / 2);
					offsetDist = Math.max(offsetDist, dObj.realRadius * 3);
				}
			} else if (obj.type === 'satellite') {
				const satObj = satellites.find(s => s.name === name);
				if (satObj) {
					const fovRad = THREE.MathUtils.degToRad(camera.fov);
					const desiredAngularSize = fovRad * 0.45;
					offsetDist = satObj.realRadius / Math.tan(desiredAngularSize / 2);
					offsetDist = Math.max(offsetDist, satObj.realRadius * 3);
				}
			} else if (obj.type === 'deepsky') {
				offsetDist = 50;
			} else if (obj.type === 'comet') {
				offsetDist = 0.35;
			}
			offsetDist = Math.max(offsetDist, 0.00003);
			controls.minDistance = Math.max(offsetDist * 0.1, 0.0001);

			const sunPos = new THREE.Vector3(0, 0, 0);
			const dirToSun = sunPos.clone().sub(targetPos).normalize();

			// Se l'oggetto È il Sole, usa un offset arbitrario
			if (obj.type === 'star') {
				cameraEndOffset = new THREE.Vector3(
					offsetDist * 0.3,
					offsetDist * 0.4,
					offsetDist * 0.85
				);
			} else {
				// Per la modalità OBSERVE: camera perpendicolare all'orbita (sopra e laterale)
				// così l'oggetto passa davanti in modo cinematografico senza sfrecciare
				
				// Direzione tangente all'orbita (perpendicolare al raggio dal sole)
				const radialDir = targetPos.clone().normalize(); // direzione radiale (dal sole all'oggetto)
				const tangentDir = new THREE.Vector3(-radialDir.z, 0, radialDir.x).normalize(); // tangente orizzontale
				const upDir = new THREE.Vector3(0, 1, 0);
				
				// Camera FUORI dal piano di marcia: radiale (esterno) + un po' dall'alto.
				// NIENTE componente tangenziale: così il pianeta scorre di lato nell'inquadratura.
				const cameraDir = radialDir.clone().multiplyScalar(0.90)
				  .add(upDir.clone().multiplyScalar(0.30))
				  .normalize();
				
				// Distanza maggiore per observe: 1.3x l'offset normale, così si vede l'arco orbitale
				const observeDist = offsetDist * 1.3;
				cameraEndOffset = cameraDir.multiplyScalar(observeDist);
				
				observePhase = 'TRANSIT';
				observeBaseDistance = observeDist;
				chaseDist = observeDist * 2;   // insegue da più lontano -> resta visibile il sistema
				obsCinePhase = 'APPROACH';
				obsCineStartTime = performance.now() / 1000;
				obsCineAnchorPos.set(0, 0, 0); // verrà impostato al primo frame
				obsCinePrevTargetPos.copy(targetPos);
				obsCineTransitionProgress = 0;
				obsCineSmoothVel.set(0, 0, 0);
				
				// Camera spostata "a sinistra" dell'orbita: sinistra = tangente × up
			//	const leftDir = tangentDir.clone().cross(upDir).normalize();
			//	cameraEndOffset.add(leftDir.multiplyScalar(observeDist * 0.6));

				// Salva stato per l'observe dinamico
				observeTangentDir.copy(tangentDir);
				observeAngleStart = Math.atan2(radialDir.z, radialDir.x);
				observeUserZoom = 1.0;
				controls.enableZoom = false; // lo zoom in observe lo gestiamo con observeUserZoom
				
				
			}

			cameraStartPos.copy(camera.position);
			cameraAnimStart = performance.now();
			isAnimatingCamera = true;
			trackingMode = 'observe'; // dalla ricerca: modalità osservazione (camera fissa)
			pendingFollowTransition = false;

			trackingName.textContent = obj.name;
			trackingIndicator.classList.add('visible');
			updateInfoCard(obj);
			searchSuggestions.classList.remove('visible');
		}

		function setCinematicFov(value) { cinematicFovTarget = value; }
		function stopTracking() {
			if (!trackingTarget) {
				trackingIndicator.classList.remove('visible');
				targetHud.classList.remove('visible');
				document.getElementById('info-panel').classList.remove('visible');
				document.getElementById('ai-panel').classList.remove('visible');
				return;
			}

			trackingTarget = null;
			setCinematicFov(60);
			trackingMode = 'observe';
			pendingFollowTransition = false;
			isAnimatingCamera = false;
			trackingIndicator.classList.remove('visible');
			targetHud.classList.remove('visible');
			document.getElementById('info-panel').classList.remove('visible');
			document.getElementById('ai-panel').classList.remove('visible');
			if (narrationSignal) narrationSignal.abort();
			TTS.stop();

			// Avvia animazione overview separata
			window._overviewAnim = {
				startPos: camera.position.clone(),
				startTarget: controls.target.clone(),
				endPos: new THREE.Vector3(0, 18, 22),
				endTarget: new THREE.Vector3(0, 0, 0),
				startTime: performance.now(),
				duration: 2000
			};
			controls.enabled = false;
			controls.minDistance = 0.005;
			controls.enableZoom = true; // ripristina lo zoom normale di OrbitControls
		}

		// Easing function (smooth)
		function easeInOutCubic(t) {
			return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
		}

		// Update camera tracking (called in animate loop)
		function updateCameraTracking(delta) {
			if (!trackingTarget) return;
			const targetPos = trackingTarget.getPosition();
			
			if (isAnimatingCamera) {
				controls.enabled = false;
				const elapsed = performance.now() - cameraAnimStart;
				const progress = Math.min(elapsed / cameraAnimDuration, 1);
				const eased = easeInOutCubic(progress);
				const destination = targetPos.clone().add(cameraEndOffset);
				camera.position.lerpVectors(cameraStartPos, destination, eased);
				controls.target.copy(targetPos);
				
				if (progress >= 1) {
					isAnimatingCamera = false;
					controls.enabled = pendingFollowTransition;
					controls.target.copy(targetPos);
					controls.update();
					
					// Fissa la posizione base della camera per l'observe dinamico
					observeAnchorPos.copy(camera.position).sub(targetPos);
					observeStartTime = performance.now() / 1000;
					
					// Scomponi l'offset nel frame orbitale ISTANTANEO del pianeta
					const rad0 = targetPos.clone().normalize();
					const tan0 = new THREE.Vector3(-rad0.z, 0, rad0.x).normalize();
					const up0 = new THREE.Vector3(0, 1, 0);
					observeOffRadial  = observeAnchorPos.dot(rad0);
					observeOffTangent = observeAnchorPos.dot(tan0);
					observeOffUp      = observeAnchorPos.dot(up0);
					observeFixedPos.copy(camera.position);   // camera ferma qui durante il transito
					observePhase = 'TRANSIT';
					followPrevTargetPos.copy(targetPos);
					
					// Se stavamo transitando verso follow, attiva la modalità follow
					if (pendingFollowTransition) {
						pendingFollowTransition = false;
						trackingMode = 'follow';
						trackingName.textContent = trackingTarget.name;
						let objectRadius = sunRadiusScene;
						const planetObj = planets.find(p => p.name === trackingTarget.name);
						const dwarfObj = dwarfPlanets.find(p => p.name === trackingTarget.name);
						const satObj = satellites.find(s => s.name === trackingTarget.name);
						if (planetObj) objectRadius = planetObj.realRadius;
						else if (dwarfObj) objectRadius = dwarfObj.realRadius;
						else if (satObj) objectRadius = satObj.realRadius;
						controls.minDistance = Math.max(objectRadius * 1.5, 0.0002);
					}
				}
			} else if (trackingMode === 'observe') {
				let objectRadius = sunRadiusScene;
				const planetObj = planets.find(p => p.name === trackingTarget.name);
				const dwarfObj = dwarfPlanets.find(p => p.name === trackingTarget.name);
				const satObj = satellites.find(s => s.name === trackingTarget.name);
				if (planetObj) objectRadius = planetObj.realRadius;
				else if (dwarfObj) objectRadius = dwarfObj.realRadius;
				else if (satObj) objectRadius = satObj.realRadius;

				const now = performance.now() / 1000;
				const upDir = new THREE.Vector3(0, 1, 0);
				const distToTarget = camera.position.distanceTo(targetPos);
				setCinematicFov(obsCinePhase === 'APPROACH' ? 55 : obsCinePhase === 'LOCKON' ? 46 : obsCinePhase === 'SLINGSHOT' ? 50 : 42);

				// === CALCOLO TANGENTE SMORZATA ===
				const rawVel = targetPos.clone().sub(obsCinePrevTargetPos);
				const smoothAlpha = 1 - Math.exp(-Math.min(delta, 0.1) * 4.0);
				obsCineSmoothVel.lerp(rawVel, smoothAlpha);
				let tangentDir = obsCineSmoothVel.length() > 0.000001
					? obsCineSmoothVel.clone().normalize()
					: new THREE.Vector3(-targetPos.z, 0, targetPos.x).normalize();
				obsCinePrevTargetPos.copy(targetPos);

				// Inizializza anchor al primo frame di APPROACH
				if (obsCinePhase === 'APPROACH' && obsCineAnchorPos.lengthSq() === 0) {
					obsCineAnchorPos.copy(camera.position);
				}

				if (obsCinePhase === 'APPROACH') {
					// FASE 1: Camera laterale, oggetto si avvicina. Camera quasi ferma.
					const approachT = Math.min(1, (now - obsCineStartTime) / 3.0);
					const dollyPos = obsCineAnchorPos.clone().lerp(targetPos, approachT * 0.12).add(new THREE.Vector3(0, observeBaseDistance * 0.04 * approachT, 0));
					camera.position.lerp(dollyPos, 1 - Math.exp(-Math.min(delta,0.1)*2.0));
					controls.target.lerp(targetPos, 1 - Math.exp(-Math.min(delta,0.1)*3.0));

					if ((now - obsCineStartTime) > 3.0) {
						obsCinePhase = 'LOCKON';
						obsCineStartTime = now;
						obsCineAnchorPos.copy(camera.position);
					}

				} else if (obsCinePhase === 'LOCKON') {
					// FASE 2: Camera ferma, ruota (pan) seguendo l'oggetto.
					const lockonT = Math.min(1, (now - obsCineStartTime) / 3.0);
					const sideDir = new THREE.Vector3().crossVectors(tangentDir, upDir).normalize();
					const arcPos = obsCineAnchorPos.clone().addScaledVector(sideDir, Math.sin(lockonT * Math.PI) * observeBaseDistance * 0.16).add(new THREE.Vector3(0, lockonT * observeBaseDistance * 0.05, 0));
					camera.position.lerp(arcPos, 1 - Math.exp(-Math.min(delta,0.1)*2.0));
					controls.target.copy(targetPos);

					if ((now - obsCineStartTime) > 3.0) {
						obsCinePhase = 'SLINGSHOT';
						obsCineStartTime = now;
						obsCineTransitionProgress = 0;
						obsCineAnchorPos.copy(camera.position);
					}

				} else if (obsCinePhase === 'SLINGSHOT') {
					// FASE 3: Transizione. Camera si porta dietro l'oggetto.
					obsCineTransitionProgress += delta * 0.8;
					if (obsCineTransitionProgress > 1) obsCineTransitionProgress = 1;
					const t = easeInOutCubic(obsCineTransitionProgress);

					const trailDist = Math.max(objectRadius * 10, observeBaseDistance * 0.85) * observeUserZoom;
					const trailPos = targetPos.clone()
						.sub(tangentDir.clone().multiplyScalar(trailDist))
						.add(upDir.clone().multiplyScalar(trailDist * 0.18));

					camera.position.lerpVectors(obsCineAnchorPos, trailPos, t);
					controls.target.copy(targetPos);

					if (obsCineTransitionProgress >= 1) {
						obsCinePhase = 'TRAIL';
						obsCineStartTime = now;
					}

			} else if (obsCinePhase === 'TRAIL') {
				// FASE 4: Inseguimento stabile + Crane Up.
				const trailDist = Math.max(objectRadius * 10, observeBaseDistance * 0.85) * observeUserZoom;
				const sideDir = new THREE.Vector3().crossVectors(tangentDir, upDir).normalize();
				const desiredPos = targetPos.clone()
					.sub(tangentDir.clone().multiplyScalar(trailDist))
					.addScaledVector(sideDir, trailDist * 0.28)
					.add(upDir.clone().multiplyScalar(trailDist * 0.18));

				// Crane Up: dopo 5 secondi sale e si allarga per mostrare il sistema
				const trailTime = now - obsCineStartTime;
				if (trailTime > 5.0) {
					const craneT = Math.min((trailTime - 5.0) / 10.0, 1.0);
					const craneEase = easeInOutCubic(craneT);
					desiredPos.y += trailDist * 0.45 * craneEase;
					desiredPos.sub(tangentDir.clone().multiplyScalar(trailDist * 0.3 * craneEase));
				}

				camera.position.lerp(desiredPos, 1 - Math.exp(-Math.min(delta,0.1)*1.5));
				controls.target.copy(targetPos);
			}
				  
				  
				  
			} else if (trackingMode === 'follow') {
				let objectRadius = sunRadiusScene;
				const planetObj = planets.find(p => p.name === trackingTarget.name);
				const dwarfObj = dwarfPlanets.find(p => p.name === trackingTarget.name);
				const satObj = satellites.find(s => s.name === trackingTarget.name);
				if (planetObj) objectRadius = planetObj.realRadius;
				else if (dwarfObj) objectRadius = dwarfObj.realRadius;
				else if (satObj) objectRadius = satObj.realRadius;
				const targetDelta = targetPos.clone().sub(followPrevTargetPos);
				camera.position.add(targetDelta);
				controls.target.copy(targetPos);
				followPrevTargetPos.copy(targetPos);
				controls.enabled = true;
				controls.enableZoom = true;
				controls.minDistance = Math.max(objectRadius * 1.5, 0.0002);
			}
	}

		// Event listeners
		searchInput.addEventListener('input', (e) => {
			const results = getSearchResults(e.target.value);
			showSuggestions(results);
		});

		searchInput.addEventListener('keydown', async (e) => {
			if (e.key === 'Enter') {
				const query = searchInput.value;
				const results = getSearchResults(query);

				// 1) Match testuale diretto → comportamento immediato invariato
				if (results.length > 0) {
					searchInput.value = results[0].name;
					searchSuggestions.classList.remove('visible');
					navigateToObject(results[0].name);
					return;
				}

				// 2) Nessun match letterale: se l'AI è attiva, decidi se è domanda o navigazione
				if (AI.enabled) {
				  searchSuggestions.classList.remove('visible');
				  showStatus('🤖 interpreto…', 8000);
				  try {
					const intent = await classifyQuery(query);

					if (intent === 'question') {
					  searchStatus.classList.remove('visible');
					  await answerAstronomyQuestion(query);   // apre il pannello Guida AI con la risposta
					} else {
					  const resolved = await resolveQuerySemantic(query);
					  if (resolved) {
						searchInput.value = resolved;
						searchStatus.classList.remove('visible');
						navigateToObject(resolved);
					  } else {
						showStatus('⚠ NESSUN RISULTATO');
					  }
					}
				  } catch (err) {
					console.warn('[AI] interpretazione query fallita:', err);
					showStatus('⚠ NESSUN RISULTATO');
				  }
				} else {
				  showStatus('⚠ NESSUN RISULTATO');
				}
			}
			if (e.key === 'Escape') {
				searchSuggestions.classList.remove('visible');
				searchInput.blur();
			}
		});
		stopTrackingBtn.addEventListener('click', stopTracking);
		
		document.querySelectorAll('.legend-item').forEach(item => {
			item.addEventListener('click', () => {
				const planetName = item.textContent.trim();
				const obj = searchableObjects.find(o => o.name === planetName);
				if (obj) {
					searchInput.value = planetName;
					navigateToObject(planetName);
				}
			});
		});


		// Click outside to close suggestions
		document.addEventListener('click', (e) => {
			if (!e.target.closest('#search-container')) {
				searchSuggestions.classList.remove('visible');
			}
		});
		
		document.addEventListener('keydown', (e) => {
			if (e.key === '/' && document.activeElement !== searchInput) {
				e.preventDefault();
				searchInput.focus();
			}
		});
		
		// === TARGET HUD SYSTEM ===
		const targetHud = document.getElementById('target-hud');
		const hudLabel = document.getElementById('hud-label');
	
		function updateTargetHUD() {
			if (!trackingTarget) {
				targetHud.classList.remove('visible');
				return;
			}

			const targetPos = trackingTarget.getPosition();
			camera.updateMatrixWorld();

			const projected = targetPos.clone().project(camera);

			if (projected.z > 1) {
				targetHud.classList.remove('visible');
				return;
			}

			const screenX = (projected.x * 0.5 + 0.5) * window.innerWidth;
			const screenY = (-projected.y * 0.5 + 0.5) * window.innerHeight;

			// Dimensione ring fissa (o basata su distanza)
			const dist = camera.position.distanceTo(targetPos);
			let objectRadius = sunRadiusScene;
			const planetObj = planets.find(p => p.name === trackingTarget.name);
			const dwarfObj = dwarfPlanets.find(p => p.name === trackingTarget.name);
			const satObj = satellites.find(s => s.name === trackingTarget.name);
			if (planetObj) objectRadius = planetObj.realRadius;
			else if (dwarfObj) objectRadius = dwarfObj.realRadius;
			else if (satObj) objectRadius = satObj.realRadius;

			const dynamicScale = getDynamicScale(objectRadius, dist, MIN_PIXEL_SIZE);
			const apparentRadius = objectRadius * dynamicScale;
			const angularSize = apparentRadius / dist;
			const ringSize = Math.max(50, Math.min(150, angularSize * window.innerHeight * 3));

			// Posiziona il contenitore centrato sull'oggetto
			targetHud.style.left = screenX + 'px';
			targetHud.style.top = screenY + 'px';

			const ring = targetHud.querySelector('.hud-ring');
			ring.style.width = ringSize + 'px';
			ring.style.height = ringSize + 'px';

			document.getElementById('hud-label').textContent = trackingTarget.name;

			targetHud.classList.add('visible');
		}
		
		// === CLICK TO FOLLOW (RAYCASTER) ===
		const raycaster = new THREE.Raycaster();
		const mouse = new THREE.Vector2();

		renderer.domElement.addEventListener('click', (event) => {
			// Ignora se stiamo già animando
			if (isAnimatingCamera) return;

			mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
			mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

			raycaster.setFromCamera(mouse, camera);

			// Raccogli tutti i mesh cliccabili
			const clickableMeshes = [sun];
			planets.forEach(p => clickableMeshes.push(p.mesh));
			dwarfPlanets.forEach(p => clickableMeshes.push(p.mesh));
			satellites.forEach(s => clickableMeshes.push(s.mesh));

			const intersects = raycaster.intersectObjects(clickableMeshes, false);

			if (intersects.length > 0) {
				// Filtra: accetta solo se il punto di intersezione è vicino al centro visivo
				// (evita click accidentali su oggetti con scala enorme)
				const hit = intersects[0];
				const hitScreenPos = hit.object.position.clone().project(camera);
				const clickScreenX = (event.clientX / window.innerWidth) * 2 - 1;
				const clickScreenY = -(event.clientY / window.innerHeight) * 2 + 1;
				const screenDist = Math.sqrt(
					Math.pow(hitScreenPos.x - clickScreenX, 2) +
					Math.pow(hitScreenPos.y - clickScreenY, 2)
				);
				// Se il centro dell'oggetto è troppo lontano dal click sullo schermo, ignora
				if (screenDist > 0.15) return;

				const clickedMesh = hit.object;

				// Trova quale oggetto è stato cliccato
				let clickedName = null;
				let clickedType = null;
				if (clickedMesh === sun) {
					clickedName = 'Sole';
					clickedType = 'star';
				} else {
					const p = planets.find(pl => pl.mesh === clickedMesh);
					if (p) { clickedName = p.name; clickedType = 'planet'; }
					const d = dwarfPlanets.find(dp => dp.mesh === clickedMesh);
					if (d) { clickedName = d.name; clickedType = 'dwarf'; }
					const s = satellites.find(sa => sa.mesh === clickedMesh);
					if (s) { clickedName = s.name; clickedType = 'satellite'; }
				}

				if (clickedName) {
					const obj = searchableObjects.find(o => o.name === clickedName);
					if (!obj) return;

					// Calcola offset di destinazione (stessa logica di navigateToObject)
					const targetPos = obj.getPosition();
					let offsetDist = 0.01;

					if (clickedType === 'star') {
						offsetDist = sunRadiusScene * 5;
					} else if (clickedType === 'planet') {
						const pObj = planets.find(p => p.name === clickedName);
						if (pObj) {
							const fovRad = THREE.MathUtils.degToRad(camera.fov);
							const desiredAngularSize = fovRad * 0.45;
							offsetDist = pObj.realRadius / Math.tan(desiredAngularSize / 2);
							offsetDist = Math.max(offsetDist, pObj.realRadius * 3);
						}
					} else if (clickedType === 'dwarf') {
						const dObj = dwarfPlanets.find(p => p.name === clickedName);
						if (dObj) {
							const fovRad = THREE.MathUtils.degToRad(camera.fov);
							const desiredAngularSize = fovRad * 0.45;
							offsetDist = dObj.realRadius / Math.tan(desiredAngularSize / 2);
							offsetDist = Math.max(offsetDist, dObj.realRadius * 3);
						}
					} else if (clickedType === 'satellite') {
						const satObj = satellites.find(s => s.name === clickedName);
						if (satObj) {
							const fovRad = THREE.MathUtils.degToRad(camera.fov);
							const desiredAngularSize = fovRad * 0.45;
							offsetDist = satObj.realRadius / Math.tan(desiredAngularSize / 2);
							offsetDist = Math.max(offsetDist, satObj.realRadius * 3);
						}
					}

					offsetDist = Math.max(offsetDist, 0.00003);

					// Direzione camera: dal sole verso l'oggetto + leggero offset alto
					const sunPos = new THREE.Vector3(0, 0, 0);
					if (clickedType === 'star') {
						cameraEndOffset = new THREE.Vector3(
							offsetDist * 0.3, offsetDist * 0.4, offsetDist * 0.85
						);
					} else {
						const radialDir = targetPos.clone().normalize();
						const tangentDir = new THREE.Vector3(-radialDir.z, 0, radialDir.x).normalize();
						const upDir = new THREE.Vector3(0, 1, 0);
						const cameraDir = tangentDir.clone().multiplyScalar(0.35)
							.add(upDir.clone().multiplyScalar(0.5))
							.add(radialDir.clone().multiplyScalar(0.25))
							.normalize();
						cameraEndOffset = cameraDir.multiplyScalar(offsetDist);
					}

					// Imposta tracking e avvia animazione verso follow
					trackingTarget = obj;
					userInterrupted = false;
					pendingFollowTransition = true;
					trackingMode = 'follow';
					window._overviewAnim = null;
					controls.enableZoom = true;
					cameraStartPos.copy(camera.position);
					cameraAnimStart = performance.now();
					isAnimatingCamera = true;

					controls.minDistance = Math.max(offsetDist * 0.1, 0.0001);

					trackingName.textContent = clickedName;
					trackingIndicator.classList.add('visible');
					updateInfoCard(obj);
				}
			}
		});
		
		renderer.domElement.addEventListener('wheel', (e) => {
			if (trackingTarget && trackingMode === 'observe' && !isAnimatingCamera) {
				e.preventDefault();
				const factor = e.deltaY > 0 ? 1.08 : 0.92; // out : in
				observeUserZoom = THREE.MathUtils.clamp(observeUserZoom * factor, 0.15, 8.0);
			}
		}, { passive: false });
		

        // === COMETA DI HALLEY ===
        const halley = (() => {
            const group = new THREE.Group();
            const nucleus = new THREE.Mesh(
                new THREE.DodecahedronGeometry(0.012, 0),
                new THREE.MeshStandardMaterial({ color: 0x9a8f80, roughness: 1 })
            );
            group.add(nucleus);
            const coma = new THREE.Sprite(new THREE.SpriteMaterial({
                map: makeGlowTexture(), color: 0xbfe8ff, transparent: true,
                blending: THREE.AdditiveBlending, opacity: 0.0, depthWrite: false
            }));
            group.add(coma);
            const makeTailMaterial = (color) => new THREE.ShaderMaterial({
                transparent: true, blending: THREE.AdditiveBlending,
                depthWrite: false, side: THREE.DoubleSide,
                uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 } },
                vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
                fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; varying vec2 vUv; void main(){ float a = pow(vUv.y, 1.8) * uOpacity; gl_FragColor = vec4(uColor, a); }'
            });
            const tailMat = makeTailMaterial(0x9fd4ff);
            const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 1, 24, 1, true), tailMat);
            tail.geometry.translate(0, -0.5, 0);
            group.add(tail);
            const dustMat = makeTailMaterial(0xffe0b3);
            const dustTail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1, 24, 1, true), dustMat);
            dustTail.geometry.translate(0, -0.5, 0);
            group.add(dustTail);
            scene.add(group);
            // Orbita: a=17.8 UA, e=0.967, periodo 75.3 anni, perielio 1986-02-09
            const a = 17.8 * AU_SCALE, e = 0.967;
            const orbitPts = [];
            for (let i = 0; i <= 256; i++) {
                const nu = i / 256 * Math.PI * 2;
                const r = a * (1 - e * e) / (1 + e * Math.cos(nu));
                orbitPts.push(new THREE.Vector3(Math.cos(nu) * r, 0, Math.sin(nu) * r));
            }
            const orbitLine = new THREE.Line(
                new THREE.BufferGeometry().setFromPoints(orbitPts),
                new THREE.LineBasicMaterial({ color: 0x4d7a9e, transparent: true, opacity: 0.28 })
            );
            orbitLine.rotation.x = THREE.MathUtils.degToRad(18);
            orbitLine.rotation.z = THREE.MathUtils.degToRad(58);
            scene.add(orbitLine);
            return { group, coma, tail, dustTail, a, e, periodDays: 75.3 * 365.25, perihelionDays: -5110 };
        })();

        // === ETICHETTE CINEMATOGRAFICHE ===
        const bodyLabels = [];
        function makeBodyLabel(name, mesh) {
            const canvas = document.createElement('canvas');
            canvas.width = 256; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            ctx.font = '300 30px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(220,232,245,0.95)';
            ctx.fillText(name.toUpperCase(), 128, 30);
            ctx.fillStyle = 'rgba(160,190,220,0.7)';
            ctx.fillRect(127, 40, 2, 16);
            const tex = new THREE.CanvasTexture(canvas);
            const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
                map: tex, transparent: true, opacity: 0, depthWrite: false, depthTest: false
            }));
            sprite.renderOrder = 10;
            scene.add(sprite);
            bodyLabels.push({ sprite, mesh });
        }
        makeBodyLabel('Sole', sun);
        planets.forEach(pl => makeBodyLabel(pl.name, pl.mesh));
        makeBodyLabel('Halley', halley.group);
        searchableObjects.push({
            name: 'Cometa di Halley',
            aliases: ['halley', 'cometa', 'cometa di halley', '1p/halley'],
            icon: '☄️',
            type: 'comet',
            getPosition: () => halley.group.position.clone()
        });

        // === 6. NUBE DI OORT ===
        const oortCloud = (() => {
            const count = 5000;
            const positions = new Float32Array(count * 3);
            for (let i = 0; i < count; i++) {
                const r = 700 + Math.pow(Math.random(), 1.6) * 900;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                positions.set([
                    r * Math.sin(phi) * Math.cos(theta),
                    r * Math.cos(phi) * 0.82,
                    r * Math.sin(phi) * Math.sin(theta)
                ], i * 3);
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
            const points = new THREE.Points(geo, new THREE.PointsMaterial({
                color: 0xaec6de, size: 1.6, sizeAttenuation: true,
                transparent: true, opacity: 0, depthWrite: false
            }));
            scene.add(points);
            return points;
        })();

        // === 1. SONDE STORICHE ===
        const probes = [];
        function raDecToVec(raHours, decDeg, distAU) {
            const ra = raHours / 24 * Math.PI * 2;
            const dec = THREE.MathUtils.degToRad(decDeg);
            return new THREE.Vector3(
                Math.cos(dec) * Math.cos(ra), Math.sin(dec), Math.cos(dec) * Math.sin(ra)
            ).multiplyScalar(distAU * AU_SCALE);
        }
        const probeDefs = [
            { name: 'Voyager 1', icon: '🛰️', fixed: raDecToVec(17.2, 12, 163),
              desc: 'L’oggetto umano più lontano: oltre 163 UA, nello spazio interstellare dal 2012. Il segnale impiega quasi un giorno ad arrivare.' },
            { name: 'Voyager 2', icon: '🛰️', fixed: raDecToVec(20.0, -57, 137),
              desc: 'Unica sonda ad aver visitato tutti e quattro i giganti gassosi. Nello spazio interstellare dal 2018, a circa 137 UA.' },
            { name: 'New Horizons', icon: '🛰️', fixed: raDecToVec(19.9, -20, 62),
              desc: 'Ha sorvolato Plutone nel 2015 e Arrokoth nel 2019. Ora esplora la fascia di Kuiper a circa 62 UA.' },
            { name: 'Parker Solar Probe', icon: '☀️', orbit: { aAU: 0.39, e: 0.88, periodDays: 88 },
              desc: 'La sonda più veloce mai costruita: sfiora il Sole a 6,2 milioni di km dalla superficie, dentro la corona.' },
            { name: 'Juno', icon: '🛰️', parent: 'Giove', offsetAU: 0.004,
              desc: 'In orbita polare attorno a Giove dal 2016: studia l’interno, il campo magnetico e le aurore del gigante.' },
            { name: 'James Webb', icon: '🔭', parent: 'Terra', antiSunAU: 0.01,
              desc: 'Telescopio infrarosso nel punto di Lagrange L2, a 1,5 milioni di km dalla Terra in direzione opposta al Sole.' },
            { name: 'Perseverance', icon: '🤖', parent: 'Marte', offsetAU: 0.0002,
              desc: 'Rover NASA nel cratere Jezero dal 2021: cerca tracce di vita passata e raccoglie campioni di roccia.' }
        ];
        probeDefs.forEach(def => {
            const group = new THREE.Group();
            const marker = new THREE.Sprite(new THREE.SpriteMaterial({
                map: makeGlowTexture(), color: 0x7fd4ff, transparent: true,
                blending: THREE.AdditiveBlending, opacity: 0.28, depthWrite: false
            }));
            marker.scale.set(0.55, 0.55, 1);
            group.add(marker);
            // Modello procedurale: bus dorato, parabola, generatore RTG
            const gold = new THREE.MeshStandardMaterial({ color: 0xc9962e, metalness: 0.85, roughness: 0.35 });
            const white = new THREE.MeshStandardMaterial({ color: 0xe8ecf2, metalness: 0.25, roughness: 0.5 });
            const dark = new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.6, roughness: 0.5 });
            const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 10), gold);
            group.add(bus);
            const dish = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.07, 32, 1, true), white);
            dish.material = white.clone(); dish.material.side = THREE.DoubleSide;
            dish.position.y = 0.09; dish.rotation.x = Math.PI;
            group.add(dish);
            const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), dark);
            feed.position.y = 0.1;
            group.add(feed);
            const rtg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 10), dark);
            rtg.position.set(0.16, -0.05, 0); rtg.rotation.z = 1.1;
            group.add(rtg);
            const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 6), dark);
            boom.position.set(-0.15, 0.02, 0); boom.rotation.z = Math.PI / 2.3;
            group.add(boom);
            group.rotation.set(0.5, 0.7, 0.2);
            if (def.fixed) group.position.copy(def.fixed);
            scene.add(group);
            const probe = { ...def, group };
            probes.push(probe);
            makeBodyLabel(def.name, group);
            searchableObjects.push({
                name: def.name,
                aliases: [def.name.toLowerCase(), 'sonda ' + def.name.toLowerCase()],
                icon: def.icon, type: 'probe',
                getPosition: () => group.position.clone()
            });
            staticDescriptions[def.name] = def.desc;
        });

        // === PANNELLO: EVENTI + VISTA SUPERFICIE ===
        const extraPanel = document.createElement('div');
        extraPanel.id='shell-tools';extraPanel.classList.add('shell-tools-hidden');extraPanel.style.cssText='position:fixed;right:22px;bottom:96px;z-index:40;display:flex;flex-direction:column;gap:2px;align-items:stretch;padding:10px;background:rgba(8,14,24,.72);border:1px solid rgba(140,180,220,.22);border-radius:14px;backdrop-filter:blur(10px)';
        extraPanel.innerHTML = `
            <div style="display:flex;flex-direction:column">
                <button id="events-btn" style="background:none;color:#a9c2da;border:none;border-radius:8px;padding:8px 12px;cursor:pointer;font-size:13px;text-align:left;width:100%">Eventi</button>
                <button id="surface-btn" style="background:none;color:#a9c2da;border:none;border-radius:8px;padding:8px 12px;cursor:pointer;font-size:13px;text-align:left;width:100%">Dalla superficie</button>
            </div>
            <div style="display:flex;flex-direction:column">
                <button id="compare-btn" style="background:none;color:#a9c2da;border:none;border-radius:8px;padding:8px 12px;cursor:pointer;font-size:13px;text-align:left;width:100%">Confronta</button>
                <button id="exo-btn" style="background:none;color:#a9c2da;border:none;border-radius:8px;padding:8px 12px;cursor:pointer;font-size:13px;text-align:left;width:100%">Esopianeti</button>
                <button id="photo-btn" style="background:none;color:#a9c2da;border:none;border-radius:8px;padding:8px 12px;cursor:pointer;font-size:13px;text-align:left;width:100%">Foto</button>
            </div>
            <div id="photo-bar" style="display:none;background:rgba(8,12,22,.92);border:1px solid rgba(140,180,220,.3);border-radius:14px;padding:12px;color:#dce8f5;font-size:13px;align-items:center;gap:10px">
                <span>Focale</span>
                <input id="photo-focal" type="range" min="18" max="120" value="45" style="width:130px">
                <span id="photo-focal-val">45mm</span>
                <button id="photo-capture" style="background:#2a6db0;color:#fff;border:none;border-radius:999px;padding:7px 14px;cursor:pointer">Scatta PNG</button>
                <button id="photo-exit" style="background:none;color:#dce8f5;border:1px solid rgba(140,180,220,.4);border-radius:999px;padding:7px 12px;cursor:pointer">Esci</button>
            </div>
            <div id="events-list" style="display:none;max-width:340px;background:rgba(8,12,22,.92);border:1px solid rgba(140,180,220,.3);border-radius:14px;padding:12px;color:#dce8f5;font-size:13px"></div>
            <div id="surface-list" style="display:none;background:rgba(8,12,22,.92);border:1px solid rgba(140,180,220,.3);border-radius:14px;padding:12px;color:#dce8f5;font-size:13px"></div>`;
        document.body.appendChild(extraPanel);

        // === 2. EVENTI ASTRONOMICI ===
        const KNOWN_ECLIPSES = [
            ['2027-02-06', 'Eclissi solare anulare'], ['2027-02-20', 'Eclissi lunare penombrale'],
            ['2027-07-18', 'Eclissi lunare penombrale'], ['2027-08-02', 'Eclissi solare totale (Lussor)'],
            ['2027-08-17', 'Eclissi lunare penombrale'], ['2028-01-12', 'Eclissi lunare parziale'],
            ['2028-01-26', 'Eclissi solare anulare'], ['2028-07-06', 'Eclissi lunare parziale'],
            ['2028-07-22', 'Eclissi solare totale'], ['2028-12-31', 'Eclissi lunare totale'],
            ['2029-01-14', 'Eclissi solare parziale'], ['2029-06-12', 'Eclissi solare parziale'],
            ['2029-06-26', 'Eclissi lunare totale'], ['2029-12-05', 'Eclissi solare parziale'],
            ['2029-12-20', 'Eclissi lunare totale'], ['2030-06-01', 'Eclissi solare anulare'],
            ['2030-06-15', 'Eclissi lunare parziale'], ['2030-11-25', 'Eclissi solare totale'],
            ['2030-12-09', 'Eclissi lunare penombrale']
        ];
        function computeEvents() {
            const now = new Date(SIM_START_DATE.getTime() + simulatedDays * 86400000);
            const events = KNOWN_ECLIPSES
                .map(([d, label]) => ({ date: new Date(d + 'T12:00:00Z'), label }))
                .filter(e => e.date > now);
            const terra = planets.find(pl => pl.name === 'Terra');
            const startDays = daysFromJ2000 + simulatedDays;
            ['Marte', 'Giove', 'Saturno', 'Urano', 'Nettuno'].forEach(name => {
                const planet = planets.find(pl => pl.name === name);
                if (!planet || !terra) return;
                let prev = null;
                for (let d = 0; d <= 1200; d += 2) {
                    const pe = keplerPosition(terra, startDays + d);
                    const pp = keplerPosition(planet, startDays + d);
                    const diff = Math.atan2(pp.z, pp.x) - Math.atan2(pe.z, pe.x);
                    const cosDiff = Math.cos(diff);
                    if (prev !== null && prev < 0.999 && cosDiff >= 0.999) {
                        events.push({
                            date: new Date(now.getTime() + d * 86400000),
                            label: 'Opposizione di ' + name + ' (massima visibilità)'
                        });
                        break;
                    }
                    prev = cosDiff;
                }
            });
            return events.sort((a, b) => a.date - b.date).slice(0, 10);
        }
        const eventsList = extraPanel.querySelector('#events-list');
        extraPanel.querySelector('#events-btn').addEventListener('click', () => {
            const open = eventsList.style.display !== 'none';
            eventsList.style.display = open ? 'none' : 'block';
            extraPanel.querySelector('#surface-list').style.display = 'none';
            if (open) return;
            eventsList.innerHTML = '<div style="font-weight:600;margin-bottom:8px">Prossimi eventi</div>' +
                computeEvents().map(e => {
                    const days = Math.round((e.date - SIM_START_DATE) / 86400000);
                    return `<button data-days="${days}" style="display:block;width:100%;text-align:left;background:none;border:none;color:#dce8f5;padding:6px 4px;cursor:pointer;font-size:13px">
                        <span style="color:#8fc3ee">${e.date.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}</span> · ${e.label}</button>`;
                }).join('') +
                '<div style="opacity:.65;margin-top:8px;font-size:12px">Tocca un evento per saltare a quella data.</div>';
            eventsList.querySelectorAll('button[data-days]').forEach(btn => {
                btn.addEventListener('click', () => {
                    simulatedDays = parseFloat(btn.dataset.days);
                    eventsList.style.display = 'none';
                });
            });
        });

        // === 3. VISTA DALLA SUPERFICIE ===
        let surfaceBody = null;
        const surfaceList = extraPanel.querySelector('#surface-list');
        extraPanel.querySelector('#surface-btn').addEventListener('click', () => {
            if (surfaceBody) { exitSurfaceView(); return; }
            const open = surfaceList.style.display !== 'none';
            surfaceList.style.display = open ? 'none' : 'block';
            eventsList.style.display = 'none';
            if (open) return;
            surfaceList.innerHTML = '<div style="font-weight:600;margin-bottom:8px">Guarda il cielo da…</div>' +
                ['Luna', 'Marte', 'Titano'].map(name =>
                    `<button data-body="${name}" style="display:block;width:100%;text-align:left;background:none;border:none;color:#dce8f5;padding:6px 4px;cursor:pointer;font-size:13px">${name}</button>`
                ).join('');
            surfaceList.querySelectorAll('button[data-body]').forEach(btn => {
                btn.addEventListener('click', () => enterSurfaceView(btn.dataset.body));
            });
        });
        const SURFACE_SCENES = {
            Luna: { pano: 'Texture/Panorami/sfera-luna.jpg', tex: 'Texture/Sun_Moon_Stars/2k_moon.jpg', sky: 0x000000, fog: null, ground: 0x9a9a9a, sun: 0xffffff, earth: true, gravity: 1.62 },
            Marte: { dem: 'Texture/Panorami/jezero-heightmap.png', soil: 'Texture/Panorami/suolo-marte.jpg', pano: 'Texture/Panorami/sfera-marte.jpg', tex: 'Texture/Planets/2k_mars.jpg', sky: 0x2a1608, fog: 0x8a5a34, ground: 0xb06a3c, sun: 0xffe8cc, gravity: 3.71 },
            Titano: { pano: 'Texture/Panorami/sfera-titano.jpg', tex: 'Texture/Sun_Moon_Stars/titano.jpg', sky: 0x3a2408, fog: 0xb07a2a, ground: 0x8a6a34, sun: 0xffd9a0, gravity: 1.35 }
        };
        let surfaceScene = null, surfaceHidden = null, surfaceSaved = null;
        let lookYaw = 0, lookPitch = 0.05, draggingLook = false, lastLook = null;
        let walkPos = new THREE.Vector3(0, 0, 6), walkKeys = {};
        let demData = null, jumpY = 0, jumpV = 0, flyMode = false, flyY = 0;
        function terrainHeight(x, z) {
            if (!demData) return 0;
            const px = Math.floor(THREE.MathUtils.clamp(x / 920 + 0.5, 0, 1) * 511);
            const py = Math.floor(THREE.MathUtils.clamp(z / 920 + 0.5, 0, 1) * 511);
            return demData[(py * 512 + px) * 4] / 255 * 42 - 14 - 2.2;
        }
        window.addEventListener('keydown', e => { walkKeys[e.key.toLowerCase()] = true; });
        window.addEventListener('keyup', e => { walkKeys[e.key.toLowerCase()] = false; });
        renderer.domElement.addEventListener('pointerdown', e => {
            if (!surfaceBody) return;
            draggingLook = true; lastLook = [e.clientX, e.clientY];
        });
        window.addEventListener('pointermove', e => {
            if (!draggingLook || !surfaceBody) return;
            lookYaw -= (e.clientX - lastLook[0]) * 0.0035;
            lookPitch = THREE.MathUtils.clamp(lookPitch - (e.clientY - lastLook[1]) * 0.003, -0.5, 1.1);
            lastLook = [e.clientX, e.clientY];
        });
        window.addEventListener('pointerup', () => { draggingLook = false; });
        function enterSurfaceView(name) {
            const cfg = SURFACE_SCENES[name];
            if (!cfg) return;
            const origin = new THREE.Vector3(-30000, 0, 0);
            const group = new THREE.Group();
            group.position.copy(origin);
            const panoTex = new THREE.TextureLoader().load(cfg.pano);
            panoTex.colorSpace = THREE.SRGBColorSpace;
            const pano = new THREE.Mesh(
                new THREE.SphereGeometry(480, 64, 48, 0, Math.PI * 2, 0, Math.PI * 0.52),
                new THREE.MeshBasicMaterial({ map: panoTex, side: THREE.BackSide, fog: false })
            );
            pano.rotation.y = Math.PI + 0.8;
            group.add(pano);
            if (cfg.dem) {
                const demImg = new Image();
                demImg.onload = () => {
                    const dc = document.createElement('canvas'); dc.width = dc.height = 512;
                    const dx = dc.getContext('2d'); dx.drawImage(demImg, 0, 0);
                    const dd = dx.getImageData(0, 0, 512, 512).data; demData = dd;
                    const geo = new THREE.PlaneGeometry(920, 920, 220, 220);
                    const pos = geo.attributes.position;
                    for (let i = 0; i < pos.count; i++) {
                        const px = Math.floor((pos.getX(i) / 920 + 0.5) * 511);
                        const py = Math.floor((0.5 - pos.getY(i) / 920) * 511);
                        pos.setZ(i, dd[(py * 512 + px) * 4] / 255 * 42 - 14);
                    }
                    geo.computeVertexNormals();
                    const gtex = new THREE.TextureLoader().load(cfg.soil || cfg.tex);
                    gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(9, 9);
                    const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
                        map: gtex, color: cfg.ground, roughness: 1, metalness: 0
                    }));
                    terrain.rotation.x = -Math.PI / 2;
                    terrain.position.y = -2.2;
                    group.add(terrain);
                };
                demImg.src = cfg.dem;
            }
            const tex = new THREE.TextureLoader().load(cfg.tex);
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(14, 14);
            const groundGeo = new THREE.CircleGeometry(420, 96, 0, Math.PI * 2);
            const posAttr = groundGeo.attributes.position;
            for (let i = 0; i < posAttr.count; i++) {
                const x = posAttr.getX(i), y = posAttr.getY(i);
                const d = Math.hypot(x, y);
                const h = d < 14 ? 0 : (Math.sin(x * 0.05) * Math.cos(y * 0.045) * 3.2 +
                    Math.sin(x * 0.013 + y * 0.017) * 9) * Math.min(1, (d - 14) / 90);
                posAttr.setZ(i, h);
            }
            groundGeo.computeVertexNormals();
            const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({
                map: tex, color: cfg.ground, roughness: 1, metalness: 0
            }));
            ground.rotation.x = -Math.PI / 2;
            if (!cfg.dem) group.add(ground);
            const rockMat = new THREE.MeshStandardMaterial({ color: cfg.ground, roughness: 1, flatShading: true });
            const sunPos = new THREE.Vector3(180, 95, -260);
            group.add(new THREE.PointLight(cfg.sun, 2.4, 0, 0)).children;
            const dirLight = new THREE.DirectionalLight(cfg.sun, 3.4);
            dirLight.position.copy(sunPos);
            group.add(dirLight);
            group.add(new THREE.HemisphereLight(cfg.sky === 0 ? 0x222233 : cfg.sky, cfg.ground, 1.25));
            group.add(new THREE.AmbientLight(0xffffff, 0.35));
            if (cfg.earth) {
                const earthTex = new THREE.TextureLoader().load('Texture/Planets/2k_earth_daymap.jpg');
                const earth = new THREE.Mesh(
                    new THREE.SphereGeometry(11, 48, 36),
                    new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.9 })
                );
                earth.position.set(-150, 130, -240);
                group.add(earth);
            }
            scene.add(group);
            surfaceScene = group;
            surfaceHidden = [];
            scene.children.forEach(obj => {
                if (obj !== group && obj.visible && !obj.isLight) {
                    if (obj.name === 'Starfield') {
                        obj.position.copy(origin);
                        if (cfg.sky !== 0) { surfaceHidden.push(obj); obj.visible = false; }
                    } else { surfaceHidden.push(obj); obj.visible = false; }
                }
            });
            surfaceSaved = {
                cam: camera.position.clone(), target: controls.target.clone(),
                bg: scene.background, fog: scene.fog
            };
            scene.background = new THREE.Color(cfg.sky);
            scene.fog = cfg.fog ? new THREE.Fog(cfg.fog, 60, 430) : null;
            surfaceBody = { name };
            lookYaw = 0.6; lookPitch = 0.04; walkPos.set(0, 0, 6); jumpY = 0; jumpV = 0; flyMode = false; flyY = 0; demData = null;
            camera.position.set(origin.x, 1.8, origin.z + 6);
            camera.far = 200000; camera.updateProjectionMatrix();
            surfaceList.style.display = 'none';
            extraPanel.querySelector('#surface-btn').textContent = '✕ Esci dalla superficie (' + name + ')';
            controls.enabled = false;
            let pad = document.getElementById('surface-pad');
            if (!pad) {
                pad = document.createElement('div'); pad.id = 'surface-pad';
                pad.style.cssText = 'position:fixed;left:18px;bottom:110px;z-index:55;display:grid;grid-template-columns:repeat(3,44px);gap:6px';
                const mk = (label, key) => {
                    const b = document.createElement('button'); b.textContent = label;
                    b.style.cssText = 'height:44px;border-radius:12px;border:1px solid rgba(140,180,220,.4);background:rgba(8,12,22,.72);color:#dce8f5;font-size:15px;cursor:pointer;backdrop-filter:blur(8px)';
                    b.addEventListener('pointerdown', e => { e.preventDefault(); walkKeys[key] = true; });
                    ['pointerup','pointerleave','pointercancel'].forEach(ev => b.addEventListener(ev, () => { walkKeys[key] = false; }));
                    return b;
                };
                pad.append(document.createElement('span'), mk('↑','w'), document.createElement('span'),
                    mk('←','a'), mk('↓','s'), mk('→','d'),
                    mk('Salta',' '), mk('Vola','f'), mk('Su','e'));
                document.body.appendChild(pad);
            }
            pad.style.display = 'grid';
            const narration = document.getElementById('ai-narration');
            if (narration) narration.textContent = `Sei sulla superficie di ${name} · gravità ${cfg.gravity.toFixed(2).replace('.', ',')} m/s² ·  Trascina per guardare, WASD o frecce per camminare, Shift per correre, Spazio per saltare, F per volare (Q/E giù/su).`;
        }
        function exitSurfaceView() {
            if (surfaceScene) { scene.remove(surfaceScene); surfaceScene = null; }
            (surfaceHidden || []).forEach(obj => { obj.visible = true; });
            surfaceHidden = null;
            scene.children.filter(obj => obj.name === 'Starfield')
                .forEach(obj => obj.position.set(0, 0, 0));
            if (surfaceSaved) {
                camera.position.copy(surfaceSaved.cam);
                controls.target.copy(surfaceSaved.target);
                scene.background = surfaceSaved.bg;
                scene.fog = surfaceSaved.fog;
            }
            surfaceBody = null;
            const pad = document.getElementById('surface-pad');
            if (pad) pad.style.display = 'none';
            controls.enabled = true;
            extraPanel.querySelector('#surface-btn').textContent = 'Dalla superficie';
        }


        // === MODALE GENERICA ===
        const modal = document.createElement('div');
        modal.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:rgba(2,4,10,.78);font-family:system-ui,sans-serif';
        modal.innerHTML = `<div style="background:rgba(8,12,22,.97);border:1px solid rgba(140,180,220,.35);border-radius:18px;padding:20px;color:#dce8f5;max-width:min(920px,94vw);max-height:92vh;overflow:auto">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
                <div id="modal-title" style="font-size:18px;font-weight:600"></div>
                <button id="modal-close" style="background:none;border:1px solid rgba(140,180,220,.4);color:#dce8f5;border-radius:999px;padding:6px 12px;cursor:pointer">✕ Chiudi</button>
            </div>
            <div id="modal-body"></div>
        </div>`;
        document.body.appendChild(modal);
        let modalAnim = null;
        function openModal(title, bodyHtml) {
            modal.querySelector('#modal-title').textContent = title;
            modal.querySelector('#modal-body').innerHTML = bodyHtml;
            modal.style.display = 'flex';
            return modal.querySelector('#modal-body');
        }
        function closeModal() {
            modal.style.display = 'none';
            if (modalAnim) { cancelAnimationFrame(modalAnim); modalAnim = null; }
        }
        modal.querySelector('#modal-close').addEventListener('click', closeModal);
        modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

        // === 5. CONFRONTO DIMENSIONI ===
        const BODY_RADII_KM = {
            'Sole': 695700, 'Mercurio': 2439.7, 'Venere': 6051.8, 'Terra': 6371, 'Luna': 1737.4,
            'Marte': 3389.5, 'Giove': 69911, 'Saturno': 58232, 'Urano': 25362, 'Nettuno': 24622,
            'Titano': 2574.7, 'Plutone': 1188.3
        };
        const BODY_COLORS = {
            'Sole': '#f5b53f', 'Mercurio': '#b0a89c', 'Venere': '#e8c56d', 'Terra': '#4d8fd6',
            'Luna': '#c9c9c9', 'Marte': '#c65a35', 'Giove': '#c8a06a', 'Saturno': '#d9bc7f',
            'Urano': '#9fd8de', 'Nettuno': '#4d6fd6', 'Titano': '#d99a4d', 'Plutone': '#c8a882'
        };
        extraPanel.querySelector('#compare-btn').addEventListener('click', () => {
            const names = Object.keys(BODY_RADII_KM);
            const options = sel => names.map(n =>
                `<option ${n === sel ? 'selected' : ''}>${n}</option>`).join('');
            const body = openModal('Confronto dimensioni (stessa scala)', `
                <div style="display:flex;gap:12px;align-items:center;margin-bottom:12px;flex-wrap:wrap">
                    <select id="cmp-a" style="background:#101a2c;color:#dce8f5;border:1px solid rgba(140,180,220,.4);border-radius:8px;padding:7px">${options('Terra')}</select>
                    <span>contro</span>
                    <select id="cmp-b" style="background:#101a2c;color:#dce8f5;border:1px solid rgba(140,180,220,.4);border-radius:8px;padding:7px">${options('Giove')}</select>
                    <span id="cmp-ratio" style="color:#8fc3ee"></span>
                </div>
                <canvas id="cmp-canvas" width="860" height="430" style="width:100%;background:#04060c;border-radius:12px"></canvas>
                <div style="opacity:.65;font-size:12px;margin-top:8px">Diametri reali in scala. Se un corpo è invisibile, è perché è davvero così piccolo rispetto all’altro.</div>`);
            const BODY_TEXTURES = {
                'Sole': 'Texture/Sun_Moon_Stars/2k_sun.jpg',
                'Mercurio': 'Texture/Planets/2k_mercury.jpg',
                'Venere': 'Texture/Planets/2k_venus_atmosphere.jpg',
                'Terra': 'Texture/Planets/2k_earth_daymap.jpg',
                'Luna': 'Texture/Sun_Moon_Stars/2k_moon.jpg',
                'Marte': 'Texture/Planets/2k_mars.jpg',
                'Giove': 'Texture/Planets/2k_jupiter.jpg',
                'Saturno': 'Texture/Planets/2k_saturn.jpg',
                'Urano': 'Texture/Planets/2k_uranus.jpg',
                'Nettuno': 'Texture/Planets/2k_neptune.jpg',
                'Titano': 'Texture/Sun_Moon_Stars/titano.jpg',
                'Plutone': 'Texture/Nano/2k_pluto.jpg'
            };
            const imgCache = {};
            const loadImg = src => {
                if (!imgCache[src]) {
                    const img = new Image();
                    img.onload = () => draw();
                    img.src = src;
                    imgCache[src] = img;
                }
                return imgCache[src];
            };
            const drawBody = (ctx, name, cx, cy, pr) => {
                const ring = name === 'Saturno' || name === 'Urano' || name === 'Nettuno';
                const drawRing = front => {
                    ctx.save();
                    ctx.translate(cx, cy);
                    if (name === 'Urano') { ctx.rotate(1.25); ctx.scale(1, 0.16); }
                    else if (name === 'Nettuno') { ctx.rotate(-0.18); ctx.scale(1, 0.26); }
                    else { ctx.rotate(-0.32); ctx.scale(1, 0.30); }
                    ctx.beginPath();
                    ctx.arc(0, 0, pr * (name === 'Saturno' ? 1.85 : name === 'Urano' ? 1.95 : 2.05), front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
                    ctx.arc(0, 0, pr * (name === 'Saturno' ? 1.28 : name === 'Urano' ? 1.72 : 1.85), front ? Math.PI : Math.PI * 2, front ? 0 : Math.PI, true);
                    ctx.closePath();
                    ctx.fillStyle = name === 'Saturno' ? 'rgba(216,196,160,.55)' : name === 'Urano' ? 'rgba(190,225,232,.38)' : 'rgba(150,175,230,.22)';
                    ctx.fill();
                    ctx.restore();
                };
                if (ring) drawRing(false);
                ctx.save();
                ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.clip();
                const img = loadImg(BODY_TEXTURES[name]);
                if (img.complete && img.naturalWidth) {
                    const sw = img.naturalHeight, sx = (img.naturalWidth - sw) / 2;
                    ctx.drawImage(img, sx, 0, sw, img.naturalHeight, cx - pr, cy - pr, pr * 2, pr * 2);
                    if (name === 'Terra') {
                        const clouds = loadImg('Texture/Planets/4k_earth_clouds.jpg');
                        if (clouds.complete && clouds.naturalWidth) {
                            ctx.globalAlpha = 0.55;
                            const cw = clouds.naturalHeight, csx = (clouds.naturalWidth - cw) / 2;
                            ctx.drawImage(clouds, csx, 0, cw, clouds.naturalHeight, cx - pr, cy - pr, pr * 2, pr * 2);
                            ctx.globalAlpha = 1;
                        }
                    }
                } else {
                    ctx.fillStyle = BODY_COLORS[name];
                    ctx.fillRect(cx - pr, cy - pr, pr * 2, pr * 2);
                }
                const shade = ctx.createRadialGradient(cx - pr * 0.45, cy - pr * 0.45, pr * 0.15, cx, cy, pr * 1.25);
                shade.addColorStop(0, 'rgba(255,255,255,.10)');
                shade.addColorStop(0.55, 'rgba(0,0,0,0)');
                shade.addColorStop(0.85, 'rgba(0,0,0,.38)');
                shade.addColorStop(1, 'rgba(0,0,0,.72)');
                ctx.fillStyle = shade;
                ctx.fillRect(cx - pr, cy - pr, pr * 2, pr * 2);
                ctx.restore();
                if (ring) drawRing(true);
            };
            const draw = () => {
                const a = body.querySelector('#cmp-a').value;
                const b = body.querySelector('#cmp-b').value;
                const ra = BODY_RADII_KM[a], rb = BODY_RADII_KM[b];
                const ratio = Math.max(ra, rb) / Math.min(ra, rb);
                body.querySelector('#cmp-ratio').textContent =
                    `${a} ${Math.round(ra * 2).toLocaleString('it-IT')} km · ${b} ${Math.round(rb * 2).toLocaleString('it-IT')} km · rapporto ${ratio.toFixed(ratio < 10 ? 2 : 1)}× in diametro, ${Math.round(Math.pow(ratio, 3)).toLocaleString('it-IT')}× in volume`;
                const cv = body.querySelector('#cmp-canvas');
                const ctx = cv.getContext('2d');
                ctx.clearRect(0, 0, cv.width, cv.height);
                const maxR = Math.max(ra, rb);
                const scale = 170 / maxR;
                [[a, ra, cv.width * 0.27], [b, rb, cv.width * 0.73]].forEach(([name, r, cx]) => {
                    const pr = Math.max(r * scale, 1.2);
                    drawBody(ctx, name, cx, 200, pr);
                    ctx.fillStyle = '#dce8f5'; ctx.font = '16px system-ui'; ctx.textAlign = 'center';
                    ctx.fillText(name, cx, 200 + Math.max(pr, 14) + 34);
                });
            };
            body.querySelector('#cmp-a').addEventListener('change', draw);
            body.querySelector('#cmp-b').addEventListener('change', draw);
            draw();
        });

        // === 7. ESOPIANETI ===
        const EXO_SYSTEMS = [
            { name: 'TRAPPIST-1', dist: '39 anni luce', star: '#ff9a5c', starR: 12,
              desc: 'Sette pianeti rocciosi attorno a una nana rossa: tre nella zona abitabile.',
              planets: [['b', 0.011, 1.5, '#c98a5c'], ['c', 0.015, 2.4, '#d9a86a'], ['d', 0.021, 4.0, '#7fb069'],
                        ['e', 0.029, 6.1, '#4d8fd6'], ['f', 0.037, 9.2, '#5aa7c7'], ['g', 0.045, 12.4, '#8a9bb5'], ['h', 0.06, 18.8, '#b5c4d9']] },
            { name: 'Proxima Centauri', dist: '4,24 anni luce', star: '#ff7a4d', starR: 14,
              desc: 'La stella più vicina al Sole. Proxima b, roccioso, è nella zona abitabile.',
              planets: [['d', 0.029, 5.1, '#c98a5c'], ['b', 0.049, 11.2, '#4d8fd6']] },
            { name: 'Kepler-186', dist: '582 anni luce', star: '#ffb36b', starR: 16,
              desc: 'Kepler-186f è il primo pianeta di taglia terrestre trovato nella zona abitabile di un’altra stella.',
              planets: [['b', 0.034, 3.9, '#c98a5c'], ['c', 0.045, 7.3, '#d9a86a'], ['d', 0.06, 13.3, '#b58a5c'],
                        ['e', 0.078, 22.4, '#8a9bb5'], ['f', 0.11, 129.9, '#4d8fd6']] }
        ];
        // === 7. ESOPIANETI NEL SIMULATORE ===
        const exoState = { group: null, planets: [], active: false, savedCam: null, savedTarget: null };
        const exoReturnBtn = document.createElement('button');
        exoReturnBtn.textContent = 'Torna al Sistema Solare';
        exoReturnBtn.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:64px;z-index:45;display:none;background:rgba(8,14,24,.85);color:#dce8f5;border:1px solid rgba(140,180,220,.35);border-radius:999px;padding:9px 18px;cursor:pointer;font-size:13px;backdrop-filter:blur(10px)';
        document.body.appendChild(exoReturnBtn);
        const exoInfo = document.createElement('div');
        exoInfo.style.cssText = 'position:fixed;right:22px;top:110px;z-index:45;display:none;width:300px;background:rgba(8,14,24,.78);border:1px solid rgba(140,180,220,.22);border-radius:14px;padding:18px;color:#dce8f5;backdrop-filter:blur(10px);font-size:13px;line-height:1.55';
        document.body.appendChild(exoInfo);
        function exoTexture(color) {
            const c = document.createElement('canvas'); c.width = 256; c.height = 128;
            const x = c.getContext('2d');
            x.fillStyle = color; x.fillRect(0, 0, 256, 128);
            for (let i = 0; i < 900; i++) {
                x.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '0,0,0'},${Math.random() * .12})`;
                x.beginPath();
                x.ellipse(Math.random() * 256, Math.random() * 128, 4 + Math.random() * 22, 2 + Math.random() * 6, 0, 0, 7);
                x.fill();
            }
            return new THREE.CanvasTexture(c);
        }
        function travelToExoNow(sys) {
            if (exoState.group) { scene.remove(exoState.group); exoState.group.visible = true; }
            const origin = new THREE.Vector3(30000, 0, 0);
            const group = new THREE.Group();
            group.position.copy(origin);
            const maxAU = Math.max(...sys.planets.map(pl => pl[1]));
            const scale = 46 / maxAU;
            const starTex = new THREE.TextureLoader().load('Texture/Sun_Moon_Stars/2k_sun.jpg');
            const star = new THREE.Mesh(
                new THREE.SphereGeometry(2.6, 64, 48),
                new THREE.MeshBasicMaterial({ map: starTex, color: new THREE.Color(sys.star) })
            );
            star.rotation.z = 0.18;
            group.add(star);
            const exoCorona = [];
            [[6, 0.5, 0xffaa22], [10, 0.22, 0xffcc66], [17, 0.10, 0xff9944], [28, 0.045, 0xff7722]].forEach(([scale, opacity, color]) => {
                const layer = new THREE.Sprite(new THREE.SpriteMaterial({
                    map: makeGlowTexture(), color, transparent: true,
                    blending: THREE.AdditiveBlending, opacity, depthWrite: false
                }));
                layer.scale.set(2.6 * scale, 2.6 * scale, 1);
                layer.userData.baseScale = scale; layer.userData.baseOpacity = opacity;
                star.add(layer); exoCorona.push(layer);
            });
            exoState.star = star; exoState.corona = exoCorona;
            const light = new THREE.PointLight(new THREE.Color(sys.star), 2.2, 0, 0);
            group.add(light);
            // fascia zona abitabile approssimata: tra 0.55 e 1.4 volte la distanza del pianeta centrale
            const hzMid = sys.planets[Math.floor(sys.planets.length / 2)][1] * scale;
            const hz = new THREE.Mesh(
                new THREE.RingGeometry(hzMid * 0.62, hzMid * 1.45, 96),
                new THREE.MeshBasicMaterial({ color: 0x3fae7a, transparent: true, opacity: 0.028, side: THREE.DoubleSide, depthWrite: false })
            );
            hz.rotation.x = Math.PI / 2;
            group.add(hz);
            exoState.planets = sys.planets.map(([name, au, days, color], i) => {
                const r = Math.max(au * scale, 5);
                const pts = [];
                for (let k = 0; k <= 128; k++) {
                    const a = k / 128 * Math.PI * 2;
                    pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
                }
                const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts);
                const fadeColors = new Float32Array(pts.length * 3);
                const phaseOffset = i * 0.7;
                pts.forEach((pt, k) => {
                    const t = k / pts.length;
                    const fade = Math.pow(Math.max(0, Math.sin((t + phaseOffset) * Math.PI)), 2.0);
                    fadeColors.set([fade, fade, fade], k * 3);
                });
                orbitGeo.setAttribute('color', new THREE.BufferAttribute(fadeColors, 3));
                group.add(new THREE.Line(orbitGeo, new THREE.LineBasicMaterial({
                    color: 0x7dd3fc, transparent: true, opacity: 0.25, vertexColors: true
                })));
                const mesh = new THREE.Mesh(
                    new THREE.SphereGeometry(1.05, 48, 36),
                    new THREE.MeshStandardMaterial({ map: exoTexture(color), roughness: 1, metalness: 0 })
                );
                mesh.userData.exo = { sys, name, au, days };
                group.add(mesh);
                return { mesh, r, days, phase: i * 1.7 };
            });
            scene.add(group);
            exoState.group = group;
            scene.children.filter(obj => obj.name === 'Starfield').forEach((obj, i) => {
                obj.position.copy(origin);
                if (!obj.userData.homeRotation) obj.userData.homeRotation = obj.rotation.clone();
                const seed = sys.name.length * 1.37 + sys.planets.length;
                obj.rotation.set(
                    obj.userData.homeRotation.x + seed * 0.61 + i,
                    obj.userData.homeRotation.y + seed * 1.13,
                    obj.userData.homeRotation.z + seed * 0.37
                );
            });
            if (!exoState.hidden) {
                exoState.hidden = [];
                scene.children.forEach(obj => {
                    if (obj !== group && obj.visible && obj.name !== 'Starfield' && !obj.isLight) {
                        exoState.hidden.push(obj);
                        obj.visible = false;
                    }
                });
            }
            if (!exoState.active) {
                exoState.savedCam = camera.position.clone();
                exoState.savedTarget = controls.target.clone();
            }
            exoState.active = true;
            camera.position.set(origin.x + 26, 38, 74); camera.far = 200000; camera.updateProjectionMatrix();
            controls.target.copy(origin);
            exoReturnBtn.style.display = 'block';
            exoInfo.style.display = 'block';
            exoInfo.innerHTML = `<div style="font-size:16px;margin-bottom:6px">${sys.name}</div>` +
                `<div style="color:#a9c2da">${sys.desc}</div>` +
                `<div style="color:#8fc3ee;margin-top:8px">${sys.planets.map(([n, au, d]) =>
                    `${sys.name.split(' ')[0]}-${n}: ${au} UA, ${d} giorni`).join('<br>')}</div>` +
                `<div style="opacity:.6;font-size:11px;margin-top:10px">A ${sys.dist}. Distanza e orbite in scala compressa: 39 anni luce reali sono 2,5 milioni di UA, impossibili da rendere in scala col Sistema Solare. Tempi accelerati. Aspetto dei pianeti: ricostruzione, nessuna foto reale esiste. Fascia verde: zona abitabile approssimata.</div>`;
            let pad = document.getElementById('surface-pad');
            if (!pad) {
                pad = document.createElement('div'); pad.id = 'surface-pad';
                pad.style.cssText = 'position:fixed;left:18px;bottom:110px;z-index:55;display:grid;grid-template-columns:repeat(3,44px);gap:6px';
                const mk = (label, key) => {
                    const b = document.createElement('button'); b.textContent = label;
                    b.style.cssText = 'height:44px;border-radius:12px;border:1px solid rgba(140,180,220,.4);background:rgba(8,12,22,.72);color:#dce8f5;font-size:15px;cursor:pointer;backdrop-filter:blur(8px)';
                    b.addEventListener('pointerdown', e => { e.preventDefault(); walkKeys[key] = true; });
                    ['pointerup','pointerleave','pointercancel'].forEach(ev => b.addEventListener(ev, () => { walkKeys[key] = false; }));
                    return b;
                };
                pad.append(document.createElement('span'), mk('↑','w'), document.createElement('span'),
                    mk('←','a'), mk('↓','s'), mk('→','d'),
                    mk('Salta',' '), mk('Vola','f'), mk('Su','e'));
                document.body.appendChild(pad);
            }
            pad.style.display = 'grid';
            const narration = document.getElementById('ai-narration');
            if (narration) narration.textContent = `Siamo arrivati a ${sys.name}, a ${sys.dist} da casa. ${sys.desc}`;
        }
        const warpOverlay = document.createElement('div');
        warpOverlay.style.cssText = 'position:fixed;inset:0;z-index:60;pointer-events:none;opacity:0;background:radial-gradient(circle at center, transparent 30%, rgba(2,4,10,.92) 78%)';
        document.body.appendChild(warpOverlay);
        function cameraWarp(switchFn, arrivePos, arriveTarget) {
            const startPos = camera.position.clone();
            const startTarget = controls.target.clone();
            const pullDir = startPos.clone().sub(startTarget).normalize();
            const pulledPos = startTarget.clone().add(pullDir.multiplyScalar(startPos.distanceTo(startTarget) * 3.2 + 60));
            const t0 = performance.now();
            const dur = 2600;
            let switched = false;
            let midPos = null, midTarget = null;
            function step(now) {
                const k = Math.min(1, (now - t0) / dur);
                if (k < 0.45) {
                    const e = 1 - Math.pow(1 - k / 0.45, 3);
                    camera.position.lerpVectors(startPos, pulledPos, e);
                    controls.target.copy(startTarget);
                    warpOverlay.style.opacity = String(e * 0.95);
                } else {
                    if (!switched) {
                        switched = true;
                        switchFn();
                        midTarget = controls.target.clone();
                        const dir = camera.position.clone().sub(midTarget).normalize();
                        midPos = midTarget.clone().add(dir.multiplyScalar(camera.position.distanceTo(midTarget) * 3.2 + 60));
                        camera.position.copy(midPos);
                    }
                    const e = 1 - Math.pow(1 - (k - 0.45) / 0.55, 3);
                    camera.position.lerpVectors(midPos, arrivePos || camera.position.clone(), e);
                    if (arriveTarget) controls.target.lerpVectors(midTarget, arriveTarget, e);
                    warpOverlay.style.opacity = String((1 - e) * 0.95);
                }
                if (k < 1) requestAnimationFrame(step);
                else warpOverlay.style.opacity = '0';
            }
            requestAnimationFrame(step);
        }
        function travelToExo(sys) {
            const origin = new THREE.Vector3(30000, 0, 0);
            cameraWarp(() => travelToExoNow(sys),
                new THREE.Vector3(origin.x + 26, 38, 74), origin);
        }
        exoReturnBtn.addEventListener('click', () => {
            const backPos = exoState.savedCam ? exoState.savedCam.clone() : null;
            const backTarget = exoState.savedTarget ? exoState.savedTarget.clone() : null;
            cameraWarp(() => { returnFromExo(); }, backPos, backTarget);
        });
        function returnFromExo() {
            exoState.active = false;
            (exoState.hidden || []).forEach(obj => { obj.visible = true; });
            scene.children.filter(obj => obj.name === 'Starfield').forEach(obj => {
                obj.position.set(0, 0, 0);
                if (obj.userData.homeRotation) obj.rotation.copy(obj.userData.homeRotation);
            });
            exoState.hidden = null;
            if (exoState.group) exoState.group.visible = false;
            exoReturnBtn.style.display = 'none';
            exoInfo.style.display = 'none';
            if (exoState.savedCam) camera.position.copy(exoState.savedCam);
            if (exoState.savedTarget) controls.target.copy(exoState.savedTarget);
        }
        const exoMenu = document.createElement('div');
        exoMenu.style.cssText = 'position:fixed;right:22px;bottom:150px;z-index:46;display:none;flex-direction:column;gap:2px;padding:10px;background:rgba(8,14,24,.94);border:1px solid rgba(140,180,220,.25);border-radius:14px;backdrop-filter:blur(12px)';
        EXO_SYSTEMS.forEach(sys => {
            const btn = document.createElement('button');
            btn.textContent = `${sys.name} · ${sys.dist}`;
            btn.style.cssText = 'background:none;border:none;color:#dce8f5;font:inherit;font-size:14px;text-align:left;padding:9px 14px;border-radius:8px;cursor:pointer';
            btn.addEventListener('click', () => { exoMenu.style.display = 'none'; travelToExo(sys); });
            exoMenu.appendChild(btn);
        });
        document.body.appendChild(exoMenu);
        extraPanel.querySelector('#exo-btn').addEventListener('click', () => {
            exoMenu.style.display = exoMenu.style.display === 'flex' ? 'none' : 'flex';
        });

        // === 8. MODALITÀ FOTO ===
        const photoBar = extraPanel.querySelector('#photo-bar');
        const hiddenForPhoto = [];
        extraPanel.querySelector('#photo-btn').addEventListener('click', () => {
            photoBar.style.display = 'flex';
            document.querySelectorAll('body > *:not(canvas):not(script)').forEach(el => {
                if (el !== extraPanel && el.style.display !== 'none') {
                    hiddenForPhoto.push([el, el.style.display]);
                    el.style.display = 'none';
                }
            });
            extraPanel.querySelectorAll(':scope > div').forEach(el => {
                if (el !== photoBar) el.style.display = 'none';
            });
        });
        extraPanel.querySelector('#photo-exit').addEventListener('click', () => {
            photoBar.style.display = 'none';
            hiddenForPhoto.forEach(([el, display]) => { el.style.display = display; });
            hiddenForPhoto.length = 0;
            extraPanel.querySelectorAll(':scope > div').forEach(el => {
                if (el !== photoBar) el.style.display = el.id.endsWith('-list') ? 'none' : 'flex';
            });
            camera.fov = 45; camera.updateProjectionMatrix();
        });
        extraPanel.querySelector('#photo-focal').addEventListener('input', e => {
            const mm = parseFloat(e.target.value);
            extraPanel.querySelector('#photo-focal-val').textContent = mm + 'mm';
            camera.fov = 2 * Math.atan(12 / mm) * 180 / Math.PI;
            camera.updateProjectionMatrix();
        });
        extraPanel.querySelector('#photo-capture').addEventListener('click', () => {
            composer.render();
            renderer.domElement.toBlob(blob => {
                if (!blob) return;
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'simulatore-via-lattea-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.png';
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 4000);
            }, 'image/png');
        });


        // === SHELL INTERFACCIA FASE 1 ===
        (() => {
            const audioBtn = document.getElementById('audio-btn');
            if (audioBtn) document.body.appendChild(audioBtn);
            ['mission-toggle', 'game-toggle'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = 'none';
            });
            const modeSim = document.getElementById('mode-simulator');
            const modeGames = document.getElementById('mode-games');
            const setMode = games => {
                document.body.classList.toggle('games-mode', games);
                modeSim?.classList.toggle('on', !games);
                modeGames?.classList.toggle('on', games);
            };
            modeSim?.addEventListener('click', () => setMode(false));
            const gamesMenu = document.getElementById('shell-games-menu');
            modeGames?.addEventListener('click', () => {
                setMode(true);
                if (gamesMenu) gamesMenu.hidden = !gamesMenu.hidden;
            });
            gamesMenu?.querySelectorAll('button').forEach(btn => {
                btn.addEventListener('click', () => {
                    gamesMenu.hidden = true;
                    document.getElementById(btn.dataset.game === 'mission' ? 'mission-toggle' : 'game-toggle')?.click();
                });
            });
            const infoPanel = document.getElementById('shell-info-panel');
            document.getElementById('shell-info-btn')?.addEventListener('click', () => {
                if (infoPanel) infoPanel.hidden = !infoPanel.hidden;
            });
            document.getElementById('shell-info-close')?.addEventListener('click', () => {
                if (infoPanel) infoPanel.hidden = true;
            });
            document.getElementById('shell-tools-btn')?.addEventListener('click', () => {
                document.getElementById('shell-tools')?.classList.toggle('shell-tools-hidden');
            });
            document.querySelectorAll('#shell-suggestions button').forEach(btn => {
                btn.addEventListener('click', () => {
                    const input = document.getElementById('search-input');
                    if (!input) return;
                    input.value = btn.textContent.trim();
                    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
                });
            });
            document.querySelectorAll('#shell-toolbar button').forEach(btn => {
                btn.addEventListener('click', () => {
                    const tool = btn.dataset.tool;
                    if (tool === 'labels') {
                        btn.classList.toggle('on');
                        const visible = btn.classList.contains('on');
                        scene.traverse(obj => {
                            if (obj.isSprite && obj.userData.isBodyLabel) obj.visible = visible;
                        });
                    } else if (tool === 'orbits') {
                        btn.classList.toggle('on');
                        const check = document.getElementById('set-orbits');
                        if (check) {
                            check.checked = btn.classList.contains('on');
                            check.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    } else if (tool === 'overview') {
                        stopTracking?.();
                        camera.position.set(0, 38, 72);
                        controls.target.set(0, 0, 0);
                    } else {
                        let pad = document.getElementById('surface-pad');
            if (!pad) {
                pad = document.createElement('div'); pad.id = 'surface-pad';
                pad.style.cssText = 'position:fixed;left:18px;bottom:110px;z-index:55;display:grid;grid-template-columns:repeat(3,44px);gap:6px';
                const mk = (label, key) => {
                    const b = document.createElement('button'); b.textContent = label;
                    b.style.cssText = 'height:44px;border-radius:12px;border:1px solid rgba(140,180,220,.4);background:rgba(8,12,22,.72);color:#dce8f5;font-size:15px;cursor:pointer;backdrop-filter:blur(8px)';
                    b.addEventListener('pointerdown', e => { e.preventDefault(); walkKeys[key] = true; });
                    ['pointerup','pointerleave','pointercancel'].forEach(ev => b.addEventListener(ev, () => { walkKeys[key] = false; }));
                    return b;
                };
                pad.append(document.createElement('span'), mk('↑','w'), document.createElement('span'),
                    mk('←','a'), mk('↓','s'), mk('→','d'),
                    mk('Salta',' '), mk('Vola','f'), mk('Su','e'));
                document.body.appendChild(pad);
            }
            pad.style.display = 'grid';
            const narration = document.getElementById('ai-narration');
                        if (narration) narration.textContent =
                            tool === 'measure'
                                ? 'Misura distanza: strumento in arrivo nella fase successiva.'
                                : 'Scala reale: strumento in arrivo nella fase successiva.';
                    }
                });
            });
        })();


        function animate() {
            if (exoState.active && exoState.group) {
                const t = performance.now() / 1000;
                if (camera.far < 200000) { camera.far = 200000; camera.updateProjectionMatrix(); }
                if (exoState.star) exoState.star.rotation.y += 0.0016;
                (exoState.corona || []).forEach((layer, i) => {
                    if (i === 0) return;
                    const pulse = 1 + Math.sin(t * 0.7 + i * 1.7) * 0.035;
                    const sc = 2.6 * layer.userData.baseScale * pulse;
                    layer.scale.set(sc, sc, 1);
                    layer.material.opacity = layer.userData.baseOpacity * (1 + Math.sin(t * 0.9 + i * 2.3) * 0.12);
                });
                exoState.planets.forEach(pl => {
                    const ang = t * (0.55 / Math.sqrt(pl.days)) + pl.phase;
                    pl.mesh.position.set(Math.cos(ang) * pl.r, 0, Math.sin(ang) * pl.r);
                    pl.mesh.rotation.y = t * 0.25;
                });
            }
            requestAnimationFrame(animate);

            const delta = clock.getDelta();

            if (isPlaying) {
                // 1 real second = 1 simulated day * speedMultiplier
                const dayStep = delta * speedMultiplier;
                simulatedDays += dayStep;
				const totalDays = daysFromJ2000 + simulatedDays;
				window.__totalDays = totalDays;

                // Update planet positions
                planets.forEach(planet => {
                    const p = keplerPosition(planet, totalDays);
					planet.mesh.position.set(p.x, p.y, p.z);
                });
				
				// Update dwarf planet positions
				dwarfPlanets.forEach(planet => {
					const p = keplerPosition(planet, totalDays);
					planet.mesh.position.set(p.x, p.y, p.z);
				});
				
				// Update satellite positions
				satellites.forEach(sat => {
					const angle = sat.phase + (simulatedDays / sat.period) * Math.PI * 2;

					const x = sat.a * Math.cos(angle) - sat.c;
					const z = sat.b * Math.sin(angle);

					// Position relative to parent, with inclination
					const cosI = Math.cos(sat.inclination);
					const sinI = Math.sin(sat.inclination);

					const parentPos = sat.parentMesh.position;
					sat.mesh.position.x = parentPos.x + x;
					sat.mesh.position.y = parentPos.y + (-z * sinI);
					sat.mesh.position.z = parentPos.z + (z * cosI);

					// Update orbit group position to follow parent
					sat.orbitGroup.position.copy(parentPos);
				});
				
				
				
            }

            // Sun subtle rotation
            sun.rotation.y += delta * 0.1;
			
			// Rotazione lenta delle fasce di asteroidi
            if (isPlaying) {
                mainBelt.rotation.y += delta * 0.002 * speedMultiplier;
                kuiperBelt.rotation.y += delta * 0.0005 * speedMultiplier;
            }

            // Update info panel
            const dist = camera.position.length();
            const distUA = (dist / AU_SCALE).toFixed(2);
			
			
			// Aggiorna date display
			const dateMain = document.getElementById('sim-date');
			const dateSub = document.getElementById('sim-date-sub');
			if (dateMain && dateSub) {
				const baseDate = SIM_START_DATE;
				const simDate = new Date(baseDate.getTime() + simulatedDays * 86400000);
				const options = { day: 'numeric', month: 'long', year: 'numeric' };
				dateMain.textContent = simDate.toLocaleDateString('it-IT', options);
				const dayOfYear = Math.floor((simDate - new Date(simDate.getFullYear(), 0, 0)) / 86400000);
				dateSub.textContent = `Giorno ${dayOfYear} · ${speedMultiplier}x`;
			}
			// Aggiorna timeline fill (ciclo annuale)
			const yearProgress = (simulatedDays % 365.25) / 365.25;
			document.getElementById('timeline-fill').style.width = (yearProgress * 100) + '%';
            
			
			// Animazione ritorno a overview
			if (window._overviewAnim && !trackingTarget) {
				const anim = window._overviewAnim;
				const elapsed = performance.now() - anim.startTime;
				const progress = Math.min(elapsed / anim.duration, 1);
				const eased = easeInOutCubic(progress);

				camera.position.lerpVectors(anim.startPos, anim.endPos, eased);
				controls.target.lerpVectors(anim.startTarget, anim.endTarget, eased);

				if (progress >= 1) {
					camera.position.copy(anim.endPos);
					controls.target.copy(anim.endTarget);
					controls.enabled = true;
					controls.update();
					window._overviewAnim = null;
				}
			}
			
			
			
			
			// Un solo proprietario della camera per frame.
			const missionOwnsCamera = missionEngine.isRunning && missionEngine.state?.ship && missionEngine.state.cameraMode !== 'map';
			if (missionOwnsCamera) {
				window._overviewAnim = null;
				missionEngine.update(delta);
			} else {
				updateCameraTracking(delta);
				controls.update();
				missionEngine.update(delta);
			}
			camera.fov += (cinematicFovTarget - camera.fov) * (1 - Math.exp(-Math.min(delta,0.1)*1.8));
			camera.updateProjectionMatrix();
			updateTargetHUD();
			
			
			// === LOD TEXTURE SWITCHING ===
			// Sun LOD
			const sunDist = camera.position.distanceTo(sun.position);
			if (sunDist < LOD_THRESHOLD && sun.userData.currentLOD === 'low') {
				sun.material.map = textures.sun.high;
				sun.material.needsUpdate = true;
				sun.userData.currentLOD = 'high';
			} else if (sunDist >= LOD_THRESHOLD && sun.userData.currentLOD === 'high') {
				sun.material.map = textures.sun.low;
				sun.material.needsUpdate = true;
				sun.userData.currentLOD = 'low';
			}

			// Planets LOD
			planets.forEach(planet => {
				const planetDist = camera.position.distanceTo(planet.mesh.position);
				const texData = textures[planet.texKey];
				if (!texData) return;

				if (planetDist < LOD_THRESHOLD && planet.mesh.userData.currentLOD === 'low' && texData.high) {
					planet.mesh.material.map = texData.high;
					if (planet.mesh.material.bumpMap) planet.mesh.material.bumpMap = texData.high;
					planet.mesh.material.needsUpdate = true;
					planet.mesh.userData.currentLOD = 'high';
				} else if (planetDist >= LOD_THRESHOLD && planet.mesh.userData.currentLOD === 'high') {
					planet.mesh.material.map = texData.low;
					if (planet.mesh.material.bumpMap) planet.mesh.material.bumpMap = texData.low;
					planet.mesh.material.needsUpdate = true;
					planet.mesh.userData.currentLOD = 'low';
				}

				// Saturn ring LOD
				if (planet.name === 'Saturno') {
					const ring = planet.mesh.children.find(c => c.userData && c.userData.isRing);
					if (ring && ring.userData) {
						if (planetDist < LOD_THRESHOLD && ring.userData.currentLOD === 'low') {
							ring.material.map = textures.saturnRing.high;
							ring.material.needsUpdate = true;
							ring.userData.currentLOD = 'high';
						} else if (planetDist >= LOD_THRESHOLD && ring.userData.currentLOD === 'high') {
							ring.material.map = textures.saturnRing.low;
							ring.material.needsUpdate = true;
							ring.userData.currentLOD = 'low';
				ring.userData.isRing = true;
						}
					}
				}
			});
			
			// Dwarf Planets LOD
			dwarfPlanets.forEach(planet => {
				const planetDist = camera.position.distanceTo(planet.mesh.position);
				const texData = textures[planet.texKey];
				if (!texData) return;

				if (planetDist < LOD_THRESHOLD && planet.mesh.userData.currentLOD === 'low' && texData.high) {
					planet.mesh.material.map = texData.high;
					if (planet.mesh.material.bumpMap) planet.mesh.material.bumpMap = texData.high;
					planet.mesh.material.needsUpdate = true;
					planet.mesh.userData.currentLOD = 'high';
				} else if (planetDist >= LOD_THRESHOLD && planet.mesh.userData.currentLOD === 'high') {
					planet.mesh.material.map = texData.low;
					if (planet.mesh.material.bumpMap) planet.mesh.material.bumpMap = texData.low;
					planet.mesh.material.needsUpdate = true;
					planet.mesh.userData.currentLOD = 'low';
				}
			});
			
			// Satellites LOD (Luna only has high-res texture)
			satellites.forEach(sat => {
				if (sat.isLuna) {
					const satDist = camera.position.distanceTo(sat.mesh.position);
					if (satDist < LOD_THRESHOLD && sat.mesh.userData.currentLOD === 'low') {
						sat.mesh.material.map = textures.moon.high;
						sat.mesh.material.bumpMap = textures.moon.high;
						sat.mesh.material.needsUpdate = true;
						sat.mesh.userData.currentLOD = 'high';
					} else if (satDist >= LOD_THRESHOLD && sat.mesh.userData.currentLOD === 'high') {
						sat.mesh.material.map = textures.moon.low;
						sat.mesh.material.bumpMap = textures.moon.low;
						sat.mesh.material.needsUpdate = true;
						sat.mesh.userData.currentLOD = 'low';
					}
				}
			});
			
			// Deep Sky LOD
			deepSkyObjects.forEach(dso => {
				if (!dso.sprite) return;
				
				const dist = camera.position.distanceTo(dso.sprite.position);
				const texData = textures[dso.texKey];
				
				if (!texData) return;

				if (dist < LOD_THRESHOLD && dso.sprite.userData.currentLOD === 'low' && texData.high) {
					dso.sprite.material.map = texData.high;
					dso.sprite.material.needsUpdate = true;
					dso.sprite.userData.currentLOD = 'high';
				} else if (dist >= LOD_THRESHOLD && dso.sprite.userData.currentLOD === 'high') {
					dso.sprite.material.map = texData.low;
					dso.sprite.material.needsUpdate = true;
					dso.sprite.userData.currentLOD = 'low';
				}
			});
			
			
			// === ADAPTIVE NEAR PLANE ===
			// Se stiamo tracciando un oggetto, basa il near plane sulla distanza da esso
			let referenceDistance = camera.position.length(); // distanza dall'origine (default)

			if (trackingTarget) {
				const targetPos = trackingTarget.getPosition();
				referenceDistance = camera.position.distanceTo(targetPos);
			}

			// Near plane molto aggressivo per permettere zoom estremo
			const newNear = Math.max(0.0001, referenceDistance * 0.001);
			const newFar = Math.max(5000, referenceDistance * 50 + 2000);

			if (Math.abs(camera.near - newNear) > newNear * 0.2) {
				camera.near = newNear;
				camera.far = newFar;
				camera.updateProjectionMatrix();
			}
			
			// === DYNAMIC SCALING ===
			// Sun
			const sunDistToCam = camera.position.distanceTo(sun.position);
			const sunScale = getDynamicScale(sunRadiusScene, sunDistToCam, SUN_MIN_PIXEL_SIZE);
			sun.scale.setScalar(sunScale);
			const glowWorldSize = sunRadiusScene * 6;
			const glowLocalSize = glowWorldSize / sunScale;
			const maxGlowLocal = sunRadiusScene * 30; // cap per evitare glow enorme
			glowSprite.scale.set(
				Math.min(glowLocalSize, maxGlowLocal),
				Math.min(glowLocalSize, maxGlowLocal),
				1
			);

			// Planets
			planets.forEach(planet => {
				const distToCam = camera.position.distanceTo(planet.mesh.position);
				const scale = getDynamicScale(planet.realRadius, distToCam, MIN_PIXEL_SIZE);
				planet.mesh.scale.setScalar(scale);
			});

			// Dwarf Planets
			dwarfPlanets.forEach(planet => {
				const distToCam = camera.position.distanceTo(planet.mesh.position);
				const scale = getDynamicScale(planet.realRadius, distToCam, MIN_PIXEL_SIZE);
				planet.mesh.scale.setScalar(scale);
			});

			// Satellites
			satellites.forEach(sat => {
				const distToCam = camera.position.distanceTo(sat.mesh.position);
				const scale = getDynamicScale(sat.realRadius, distToCam, SAT_MIN_PIXEL_SIZE);
				sat.mesh.scale.setScalar(scale);
			});

			// Asteroid belts
			const camDistAU = camera.position.length() / AU_SCALE;
			const asteroidScale = THREE.MathUtils.clamp(
				THREE.MathUtils.mapLinear(camDistAU, 0.5, 60, ASTEROID_MIN_SCALE, ASTEROID_MAX_SCALE),
				ASTEROID_MIN_SCALE,
				ASTEROID_MAX_SCALE
			);
			mainBelt.children.forEach(child => { child.scale.setScalar(asteroidScale); });
			kuiperBelt.children.forEach(child => { child.scale.setScalar(asteroidScale * 0.8); });
			
			
            if (window.__earthClouds) window.__earthClouds.rotation.y += delta * 0.004;
            // Ombre lune: Io su Giove, eclissi di Luna
            const ioSat = satellites.find(sat => sat.name === 'Io');
            const giovePlanet = planets.find(pl => pl.name === 'Giove');
            if (ioSat && giovePlanet && giovePlanet.mesh.userData.ioUniforms) {
                const u = giovePlanet.mesh.userData.ioUniforms;
                u.uIoPos.value.copy(ioSat.mesh.position);
                u.uIoRadius.value = ioSat.realRadius * ioSat.mesh.scale.x;
                u.uSunDirIo.value.copy(giovePlanet.mesh.position).normalize().negate();
            }
            const terraPlanet = planets.find(pl => pl.name === 'Terra');
            if (terraPlanet && window.__lunaEclipseUniforms) {
                const u = window.__lunaEclipseUniforms;
                u.uEarthPos.value.copy(terraPlanet.mesh.position);
                u.uEarthRadius.value = terraPlanet.realRadius * terraPlanet.mesh.scale.x;
                u.uSunDirEclipse.value.copy(terraPlanet.mesh.position).normalize().negate();
            }
            // Luci notturne: direzione Sole aggiornata
            if (terraPlanet && terraPlanet.mesh.userData.nightUniforms) {
                terraPlanet.mesh.userData.nightUniforms.uSunDirNight.value
                    .copy(terraPlanet.mesh.position).normalize().negate();
            }
            // Rotazione assiale cinematografica: lenta e indipendente dalla velocità simulata.
            // Terra: un giro in ~2 minuti reali; gli altri in proporzione al periodo vero, con limiti.
            const cinematicPeriods = { 'Mercurio': 4222.6, 'Venere': -2802, 'Terra': 23.93, 'Marte': 24.62, 'Giove': 9.93, 'Saturno': 10.66, 'Urano': -17.24, 'Nettuno': 16.11 };
            window.__rotationOffsets = window.__rotationOffsets || {};
            planets.forEach(planet => {
                const period = cinematicPeriods[planet.name];
                if (!period) return;
                const speed = THREE.MathUtils.clamp(23.93 / period, -0.25, 2.6) / 120;
                const offset = ((window.__rotationOffsets[planet.name] || 0) + delta * speed) % 1;
                window.__rotationOffsets[planet.name] = offset;
                const texData = textures[planet.texKey];
                if (texData) [texData.low, texData.high].forEach(t => {
                    if (t) { t.wrapS = THREE.RepeatWrapping; t.offset.x = offset; }
                });
                if (planet.mesh.userData.nightTexture) planet.mesh.userData.nightTexture.offset.x = offset;
            });
            if (window.__starMaterial) window.__starMaterial.uniforms.uTime.value = performance.now() / 1000;
            if (window.__coronaLayers) {
                const t = performance.now() / 1000;
                window.__coronaLayers.forEach((layer, i) => {
                    if (!layer.userData.baseScale) return;
                    const pulse = 1 + Math.sin(t * 0.7 + i * 1.7) * 0.035;
                    const sc = window.__sunRadiusScene * layer.userData.baseScale * pulse;
                    layer.scale.set(sc, sc, 1);
                    layer.material.opacity = layer.userData.baseOpacity * (1 + Math.sin(t * 0.9 + i * 2.3) * 0.12);
                });
            }
            planets.forEach(planet => {
                const atmo = planet.mesh.userData.atmosphere;
                if (atmo) atmo.material.uniforms.uSunDir.value.copy(planet.mesh.position).normalize().negate();
                const atmoInner = planet.mesh.userData.atmosphereInner;
                if (atmoInner) atmoInner.material.uniforms.uSunDir.value.copy(planet.mesh.position).normalize().negate();
                const ringShadow = planet.mesh.userData.ringShadowUniforms;
                if (ringShadow) ringShadow.uSunDir.value.copy(planet.mesh.position).normalize().negate();
            });
            // Nube di Oort: visibile solo allontanandosi molto
            oortCloud.material.opacity = THREE.MathUtils.clamp(
                THREE.MathUtils.mapLinear(camera.position.length(), 180, 520, 0, 0.5), 0, 0.5);
            // Sonde storiche: posizioni aggiornate
            probes.forEach(probe => {
                const probeDist = camera.position.distanceTo(probe.group.position);
                probe.group.scale.setScalar(THREE.MathUtils.clamp(probeDist * 0.045, 0.004, 3));
                if (probe.orbit && window.__totalDays !== undefined) {
                    const M = (window.__totalDays / probe.orbit.periodDays) * Math.PI * 2;
                    let E = M;
                    for (let i = 0; i < 5; i++) E = E - (E - probe.orbit.e * Math.sin(E) - M) / (1 - probe.orbit.e * Math.cos(E));
                    const a = probe.orbit.aAU * AU_SCALE;
                    probe.group.position.set(
                        a * (Math.cos(E) - probe.orbit.e), 0,
                        a * Math.sqrt(1 - probe.orbit.e * probe.orbit.e) * Math.sin(E));
                } else if (probe.parent) {
                    const parent = planets.find(pl => pl.name === probe.parent);
                    if (parent) {
                        probe.group.position.copy(parent.mesh.position);
                        if (probe.antiSunAU) {
                            probe.group.position.add(parent.mesh.position.clone().normalize()
                                .multiplyScalar(probe.antiSunAU * AU_SCALE));
                        } else if (probe.offsetAU) {
                            const t = performance.now() / 1000;
                            probe.group.position.x += Math.cos(t * 0.25) * probe.offsetAU * AU_SCALE;
                            probe.group.position.z += Math.sin(t * 0.25) * probe.offsetAU * AU_SCALE;
                            probe.group.position.y += Math.sin(t * 0.4) * probe.offsetAU * AU_SCALE * 0.4;
                        }
                    }
                }
            });
            // Vista dalla superficie: astronauta sul suolo, trascina per guardare
            if (surfaceBody && surfaceScene) {
                const speed = (walkKeys['shift'] ? 26 : 9) * 0.016;
                const fwd = new THREE.Vector3(Math.sin(lookYaw), 0, -Math.cos(lookYaw));
                const right = new THREE.Vector3(Math.cos(lookYaw), 0, Math.sin(lookYaw));
                if (walkKeys['w'] || walkKeys['arrowup']) walkPos.addScaledVector(fwd, speed);
                if (walkKeys['s'] || walkKeys['arrowdown']) walkPos.addScaledVector(fwd, -speed);
                if (walkKeys['d'] || walkKeys['arrowright']) walkPos.addScaledVector(right, speed);
                if (walkKeys['a'] || walkKeys['arrowleft']) walkPos.addScaledVector(right, -speed);
                walkPos.x = THREE.MathUtils.clamp(walkPos.x, -340, 340);
                walkPos.z = THREE.MathUtils.clamp(walkPos.z, -340, 340);
                const cfg = SURFACE_SCENES[surfaceBody.name];
                if (walkKeys['f'] && !walkKeys._f) { flyMode = !flyMode; }
                walkKeys._f = !!walkKeys['f'];
                const groundY = terrainHeight(walkPos.x, walkPos.z);
                if (flyMode) {
                    if (walkKeys['e'] || walkKeys[' ']) flyY += 14 * 0.016;
                    if (walkKeys['q']) flyY -= 14 * 0.016;
                    flyY = THREE.MathUtils.clamp(flyY, 0, 120);
                } else {
                    if ((walkKeys[' ']) && jumpY <= 0.01) jumpV = 3.4;
                    if (jumpV !== 0 || jumpY > 0) {
                        jumpV -= cfg.gravity * 0.016 * 2.2;
                        jumpY += jumpV * 0.016 * 2.2;
                        if (jumpY <= 0) { jumpY = 0; jumpV = 0; }
                    }
                }
                const eyeY = groundY + 1.8 + (flyMode ? flyY : jumpY);
                const eye = surfaceScene.position.clone().add(new THREE.Vector3(walkPos.x, eyeY, walkPos.z));
                camera.position.copy(eye);
                const dir = new THREE.Vector3(
                    Math.sin(lookYaw) * Math.cos(lookPitch),
                    Math.sin(lookPitch),
                    -Math.cos(lookYaw) * Math.cos(lookPitch)
                );
                camera.lookAt(eye.clone().add(dir));
            }
            // Cometa di Halley: posizione kepleriana, code anti-Sole
            if (window.__totalDays !== undefined) {
                const M = ((window.__totalDays - halley.perihelionDays) / halley.periodDays) * Math.PI * 2;
                let E = M;
                for (let i = 0; i < 6; i++) E = E - (E - halley.e * Math.sin(E) - M) / (1 - halley.e * Math.cos(E));
                const x = halley.a * (Math.cos(E) - halley.e);
                const z = halley.a * Math.sqrt(1 - halley.e * halley.e) * Math.sin(E);
                const pos = new THREE.Vector3(x, 0, z)
                    .applyEuler(new THREE.Euler(THREE.MathUtils.degToRad(18), 0, THREE.MathUtils.degToRad(58)));
                halley.group.position.copy(pos);
                const distAU = pos.length() / AU_SCALE;
                const activity = THREE.MathUtils.clamp(2.2 / Math.max(distAU, 0.4) - 0.55, 0, 1.6);
                halley.coma.material.opacity = activity * 0.75;
                const comaScale = 0.12 + activity * 0.35;
                halley.coma.scale.set(comaScale, comaScale, 1);
                const antiSun = pos.clone().normalize();
                const tailLen = activity * 2.4;
                [halley.tail, halley.dustTail].forEach((t, i) => {
                    t.scale.set(1 + activity, Math.max(tailLen * (i ? 0.7 : 1), 0.001), 1 + activity);
                    t.material.uniforms.uOpacity.value = activity * (i ? 0.35 : 0.65);
                    t.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), antiSun);
                    if (i) t.rotateY(0.22);
                });
            }
            // Etichette: scala e dissolvenza con la distanza
            bodyLabels.forEach(({ sprite, mesh }) => {
                const dist = camera.position.distanceTo(mesh.position);
                sprite.position.copy(mesh.position);
                sprite.position.y += dist * 0.035;
                const s = dist * 0.09;
                sprite.scale.set(s, s / 4, 1);
                sprite.material.opacity = THREE.MathUtils.clamp(
                    THREE.MathUtils.mapLinear(dist, 0.4, 2.2, 0, 0.9), 0, 0.9);
            });
            composer.render();
        }


		// === AUDIO TOGGLE ===
		const audioBtn = document.getElementById('audio-btn');
		const audioIcon = document.getElementById('audio-icon');

		function renderAudioIcon() {
		  if (TTS.enabled) {
			// icona con onde sonore (audio ON)
			audioIcon.innerHTML =
			  '<path d="M4 9v6h4l5 5V4L8 9H4z" fill="currentColor"/>' +
			  '<path d="M16 8c1.5 1.5 1.5 6.5 0 8" fill="none" stroke="currentColor" stroke-width="2"/>' +
			  '<path d="M19 5c3 3 3 11 0 14" fill="none" stroke="currentColor" stroke-width="2"/>';
		  } else {
			// icona muto (audio OFF)
			audioIcon.innerHTML =
			  '<path d="M4 9v6h4l5 5V4L8 9H4z" fill="currentColor"/>' +
			  '<line x1="17" y1="8" x2="22" y2="13" stroke="currentColor" stroke-width="2"/>' +
			  '<line x1="22" y1="8" x2="17" y2="13" stroke="currentColor" stroke-width="2"/>';
		  }
		}

		audioBtn.addEventListener('click', () => {
		  if (!TTS.supported) return;
		  TTS.enabled = !TTS.enabled;
		  audioBtn.classList.toggle('active', TTS.enabled);
		  renderAudioIcon();

		  if (TTS.enabled) {
			// se c'è già del testo nella card AI, leggilo subito
			const bodyEl = document.getElementById('ai-narration');
			if (bodyEl && bodyEl.textContent && bodyEl.textContent !== '—') {
			  TTS.speak(bodyEl.textContent);
			}
		  } else {
			TTS.stop(); // audio off → interrompe subito
		  }
		});
		renderAudioIcon();
		
		// === IDLE DETECTION ===
		let idleTimer;
		function resetIdle() {
			document.body.classList.remove('idle');
			clearTimeout(idleTimer);
			idleTimer = setTimeout(() => {
				document.body.classList.add('idle');
			}, 6000);
		}
		document.addEventListener('mousemove', resetIdle);
		document.addEventListener('click', resetIdle);
		document.addEventListener('keydown', resetIdle);
		
		resetIdle();
		
		
		
		// ============================================================
// MODULO GAME — Escape Room spaziale (IIFE con stato privato)
// ============================================================
const Game = (() => {
  const STORAGE_KEY = 'escapeGame:run';
  const KEY_SEED = 'FastwebAIWork-EscapeGame';

  // --- stato PRIVATO (non accessibile da window/Game.) ---
  let _run = null;      // struttura completa con dati sensibili
  let _mode = 'sim';    // 'sim' | 'game'
  let _busy = false;
  let _arriveHook = null; // callback quando la camera arriva alla tappa

  // ---- offuscamento Base64 + XOR (deterrente per localStorage) ----
  function _xor(str, key) {
    let out = '';
    for (let i = 0; i < str.length; i++)
      out += String.fromCharCode(str.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    return out;
  }
  function _obf(obj, id) {
    return btoa(unescape(encodeURIComponent(_xor(JSON.stringify(obj), KEY_SEED + id))));
  }
  function _deobf(b64, id) {
    try { return JSON.parse(_xor(decodeURIComponent(escape(atob(b64))), KEY_SEED + id)); }
    catch (_) { return null; }
  }
  function _persist() {
    if (!_run) return;
    // id in chiaro come prefisso (serve per rileggere), payload offuscato
    try { localStorage.setItem(STORAGE_KEY, _run.id + '|' + _obf(_run, _run.id)); } catch (_) {}
  }
  function _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const sep = raw.indexOf('|');
      if (sep === -1) return null;
      const id = raw.slice(0, sep);
      return _deobf(raw.slice(sep + 1), id);
    } catch (_) { return null; }
  }
  function _clear() { try { localStorage.removeItem(STORAGE_KEY); } catch (_) {} }

  // ---- riferimenti UI ----
  const el = {};
  function _cacheEls() {
    el.toggle     = document.getElementById('game-toggle');
    el.panel      = document.getElementById('game-panel');
    el.title      = document.getElementById('game-title');
    el.status     = document.getElementById('game-status');
    el.body       = document.getElementById('game-body');
    el.components = document.getElementById('game-components');
    el.inputRow   = document.getElementById('game-input-row');
    el.answer     = document.getElementById('game-answer');
    el.submit     = document.getElementById('game-submit');
	el.startBtn   = document.getElementById('game-start-btn');
  }
  function setStatus(t) { el.status.textContent = t || ''; }
  function setBody(t) { el.body.textContent = t; }
  function showInput(show) { el.inputRow.style.display = show ? 'flex' : 'none'; }
  function renderComponents() {
    if (!_run) { el.components.innerHTML = ''; return; }
    el.components.innerHTML = _run.tappe
      .filter(t => t.risolta && t.componenteNome)
      .map(t => `<span class="game-chip">🔧 ${t.componenteNome}</span>`)
      .join('');
  }

  // ---- catalogo nomi reali (vincolo per l'AI) ----
  function catalogNames() { return searchableObjects.map(o => o.name); }
  const _existsInCatalog = n =>
    searchableObjects.some(o => o.name.toLowerCase() === String(n).toLowerCase());
  const _canonName = n => {
    const m = searchableObjects.find(o => o.name.toLowerCase() === String(n).toLowerCase());
    return m ? m.name : null;
  };

  // ============ CHIAMATA A: struttura base ============
  async function generateRun() {
    const nTappe = 5 + Math.floor(Math.random() * 4);
    const nomi = catalogNames();
    const system =
      'Sei il generatore di un gioco escape-room spaziale. Rispondi SOLO con JSON valido, in ITALIANO. ' +
      'Inventa una fuga dalla Terra verso un corpo celeste. Ogni tappa DEVE usare un nome ESATTO ' +
      'dalla lista fornita. Accetta licenza narrativa (mete anche irraggiungibili nella realtà).';
    const prompt =
      `Corpi disponibili (usa ESATTAMENTE questi nomi): ${nomi.join(', ')}.\n` +
      `Genera una missione con ESATTAMENTE ${nTappe} tappe intermedie, tutte DIVERSE tra loro, ` +
      `più una destinazione finale (scelta dalla lista, diversa dalle tappe e diversa dalla Terra).\n` +
      `Formato JSON:\n` +
      `{"titolo":"...","catastrofe":"...","narrativaIniziale":"3-4 frasi",` +
      `"destinazione":{"oggetto":"<nome esatto>","motivo":"..."},` +
      `"tappe":[{"ordine":1,"oggetto":"<nome esatto>","tipo":"pianeta|luna|asteroide|stella|nano|deepsky"}]}`;

    const res = await AI.ask({ prompt, system, json: true, useCache: false, timeout: 120000 });

    // --- validazione rigorosa ---
    if (!res || !Array.isArray(res.tappe) || !res.destinazione) throw new Error('GEN_INVALID');
    const tappe = res.tappe
      .filter(t => t && _existsInCatalog(t.oggetto))
      .map((t, i) => ({
        ordine: i + 1,
        oggetto: _canonName(t.oggetto),
        tipo: t.tipo || 'pianeta',
        raffinata: false,
        risolta: false,
        componenteNome: null,
        tentativi: 0,
        // campi sensibili (popolati in fase B, tenuti solo qui in closure)
        _sfida: null,       // { tipo, testo, indizi[], rispostaAttesa, criterio }
        _indizeUsati: 0,
      }));
    if (tappe.length < 4) throw new Error('GEN_TOO_FEW_STAGES');

    return {
      id: 'run_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      titolo: res.titolo || 'Fuga dalla Terra',
      catastrofe: res.catastrofe || '',
      narrativaIniziale: res.narrativaIniziale || '',
      destinazione: {
        oggetto: _canonName(res.destinazione.oggetto) || tappe[tappe.length - 1].oggetto,
        motivo: res.destinazione.motivo || '',
      },
      tappe,
      corrente: 0,      // indice della tappa attuale
      completata: false,
    };
  }

  // ============ CHIAMATA B: raffinamento singola tappa ============
async function refineStage(idx) {
  const tappa = _run.tappe[idx];
  if (tappa.raffinata && tappa._sfida) return; // già fatto (ripresa)

  const MAX_RETRY = 3;
  let q = null; // { descrizioneAmbientazione, testo }
  let a = null; // { rispostaAttesa, risposteAccettate, certa, criterio }

  // --- B1 + B2 con retry: domanda semplice + risposta CERTA ---
  for (let attempt = 0; attempt < MAX_RETRY; attempt++) {
    // B1: ambientazione + domanda (senza risposta, senza indizi)
    const systemQ =
      'Genera UNA domanda di quiz per una tappa escape-room spaziale. Rispondi SOLO con JSON valido, ' +
      'in ITALIANO. La domanda deve essere di cultura generale astronomica MOLTO SEMPLICE, con risposta ' +
      'UNICA, OGGETTIVA e CERTA (una data, un numero intero piccolo, un nome proprio o un superlativo). ' +
      'VIETATI calcoli, stime, opinioni, grandezze fisiche misurate (raggio, massa, temperatura) e ' +
      'domande che suggeriscono la risposta nel loro stesso testo.';
    const promptQ =
      `Missione: "${_run.titolo}". Tappa ${tappa.ordine} su ${tappa.oggetto} (tipo: ${tappa.tipo}).\n` +
      `Genera SOLO ambientazione e domanda (niente risposta, niente indizi).\n` +
      `Formato JSON: {"descrizioneAmbientazione":"2-3 frasi che calano il giocatore nella tappa",` +
      `"testo":"la domanda"}`;

    let qTry;
    try {
      qTry = await AI.ask({ prompt: promptQ, system: systemQ, json: true, useCache: false, timeout: 120000 });
    } catch (_) { continue; }
    if (!qTry || !qTry.testo || !qTry.testo.trim()) continue;

    // B2: la domanda torna all'AI per la risposta canonica (fonte di verità)
    const systemA =
      'Ricevi una domanda di astronomia. Rispondi SOLO con JSON valido, in ITALIANO. Fornisci la ' +
      'risposta canonica e le sue varianti accettabili. Se la domanda NON ha una risposta unica e ' +
      'certa, è ambigua o richiede calcoli, imposta "certa": false.';
    const promptA =
      `Domanda: "${qTry.testo}".\n` +
      `Formato JSON: {"rispostaAttesa":"forma canonica","risposteAccettate":["variante1","variante2"],` +
      `"certa":true|false,"criterio":"la risposta coincide con una di risposteAccettate"}`;

    let aTry;
    try {
      aTry = await AI.ask({ prompt: promptA, system: systemA, json: true, useCache: false, timeout: 90000 });
    } catch (_) { continue; }

    if (!aTry || aTry.certa !== true) continue;
    if (!aTry.rispostaAttesa || !Array.isArray(aTry.risposteAccettate) || aTry.risposteAccettate.length === 0) continue;

    q = qTry;
    a = aTry;
    break;
  }

  // Nessun fallback: se non otteniamo una domanda certa, propaghiamo l'errore
  // (renderCurrentStage lo gestisce già mostrando "Impossibile generare la tappa").
  if (!q || !a) throw new Error('REFINE_NO_CERTAIN_QUESTION');

  // --- B3: indizi + componente, coerenti con la risposta ormai fissata ---
  const systemH =
    'Ricevi una domanda astronomica e la sua risposta certa. Rispondi SOLO con JSON valido, in ITALIANO. ' +
    'Genera 2 indizi che avvicinano gradualmente alla risposta SENZA rivelarla né contenerla ' +
    'letteralmente, e un componente tematico per l\'astronave. Gli indizi devono essere coerenti con la risposta.';
  const promptH =
    `Contesto missione: "${_run.titolo}" — ${_run.catastrofe}.\n` +
    `Tappa su ${tappa.oggetto}. Domanda: "${q.testo}". Risposta corretta: "${a.rispostaAttesa}".\n` +
    `Formato JSON: {"indizi":["indizio1","indizio2"],` +
    `"componente":{"nome":"es. Cella a fusione","descrizione":"a cosa serve per l'astronave"}}`;

  const h = await AI.ask({ prompt: promptH, system: systemH, json: true, useCache: false, timeout: 120000 });
  if (!h || !Array.isArray(h.indizi) || h.indizi.length === 0) throw new Error('REFINE_HINTS_INVALID');
  if (!h.componente || !h.componente.nome) throw new Error('REFINE_COMPONENT_INVALID');

  // --- composizione finale (stessa struttura del tuo originale + risposteAccettate) ---
  tappa.descrizione = q.descrizioneAmbientazione || '';
  tappa._sfida = {
    tipo: 'domanda',
    testo: q.testo,
    indizi: h.indizi,
    rispostaAttesa: a.rispostaAttesa,
    risposteAccettate: a.risposteAccettate,
    criterio: a.criterio || 'la risposta coincide con una di risposteAccettate',
  };
  tappa.componenteNome = h.componente.nome || 'Componente ignoto';
  tappa.componenteDesc = h.componente.descrizione || '';
  tappa.raffinata = true;
  _persist();
}

  // ============ GIUDICE AI: valuta la risposta ============
  async function judgeAnswer(idx, userAnswer) {
    const tappa = _run.tappe[idx];
    const s = tappa._sfida;
    const preIndizio = s.indizi[tappa._indizeUsati] || null; // indizio pre-generato non ancora mostrato

    const system =
      'Sei il giudice di un gioco escape-room. Valuta se la risposta dell\'utente è corretta, ' +
      'accettando sinonimi, maiuscole diverse e piccoli errori di battitura. Rispondi SOLO con JSON ' +
      'valido, in ITALIANO. Se la risposta è errata, fornisci UN indizio utile ma non la soluzione.';
/*     const prompt =
      `Sfida: "${s.testo}".\n` +
      `Risposta attesa (riferimento): "${s.rispostaAttesa}".\n` +
      `Criterio di correttezza: "${s.criterio}".\n` +
      (preIndizio ? `Indizio disponibile da riusare se serve: "${preIndizio}".\n` : '') +
      `Risposta dell'utente: "${userAnswer}".\n` +
      `JSON: {"corretta":true|false,"spiegazione":"breve","indizio":"nuovo indizio o null se corretta"}`; */
	  
	  
	  
	  
	 const prompt =
	  `Sfida: "${s.testo}".\n` +
	  `Risposta attesa (riferimento): "${s.rispostaAttesa}".\n` +
	  (Array.isArray(s.risposteAccettate) && s.risposteAccettate.length
		? `Risposte accettate equivalenti: ${s.risposteAccettate.map(r => `"${r}"`).join(', ')}.\n`
		: '') +
	  `Criterio di correttezza: "${s.criterio}".\n` +
	  (preIndizio ? `Indizio disponibile da riusare se serve: "${preIndizio}".\n` : '') +
	  `Risposta dell'utente: "${userAnswer}".\n` +
	  `JSON: {"corretta":true|false,"spiegazione":"breve","indizio":"nuovo indizio o null se corretta"}`;

    const res = await AI.ask({ prompt, system, json: true, useCache: false, timeout: 90000 });
        if (!res) return { corretta: false, spiegazione: 'Nessuna risposta dal giudice.', indizio: preIndizio };

    if (res.corretta) {
      // consuma eventuale indizio preparato non serve più
      return { corretta: true, spiegazione: res.spiegazione || 'Corretto!', indizio: null };
    }
    // errata: se c'è un indizio pre-generato non ancora usato, lo consumiamo (ibrido)
    let indizio = res.indizio || null;
    if (preIndizio) { tappa._indizeUsati++; indizio = preIndizio; }
    return { corretta: false, spiegazione: res.spiegazione || 'Non è la risposta giusta.', indizio };
  }

  // ============ FLUSSO DI GIOCO ============
  async function renderCurrentStage() {
    if (_run.completata) return finishGame();
    const idx = _run.corrente;
    const tappa = _run.tappe[idx];
    el.title.textContent = `Tappa ${tappa.ordine}/${_run.tappe.length}`;
    setStatus('preparo…');
    setBody('Rotta verso ' + tappa.oggetto + '…');
    showInput(false);
    renderComponents();
    // vola verso l'oggetto reale
    navigateToObject(tappa.oggetto);
    // raffina la tappa (lazy)
    try {
      await refineStage(idx);
    } catch (e) {
      setStatus('errore'); setBody('Impossibile generare la tappa. Riprova più tardi.');
	  el.startBtn.textContent = 'Riprova';
	  el.startBtn.style.display = 'block';
      return;
    }
    setStatus('');
    setBody(`📍 ${tappa.oggetto}\n\n${tappa.descrizione}\n\n🧩 ${tappa._sfida.testo}`);
	TTS.speak(`${tappa.oggetto}. ${tappa.descrizione} ${tappa._sfida.testo}`);
    showInput(true);
    el.answer.value = '';
    el.answer.focus();
  }

  async function submitAnswer() {
    if (_busy || !_run || _run.completata) return;
    const txt = (el.answer.value || '').trim();
    if (!txt) return;
    _busy = true;
    el.submit.disabled = true;
    setStatus('valuto…');
    const idx = _run.corrente;
    const tappa = _run.tappe[idx];
    tappa.tentativi++;
    try {
      const verdict = await judgeAnswer(idx, txt);
      if (verdict.corretta) {
        tappa.risolta = true;
        _persist();
        renderComponents();
        setBody(`✅ ${verdict.spiegazione}\n\n🔧 Hai raccolto: ${tappa.componenteNome}\n${tappa.componenteDesc || ''}`);
		TTS.speak(`${verdict.spiegazione} Hai raccolto: ${tappa.componenteNome}.`);
        showInput(false);
        // avanza
        if (idx + 1 >= _run.tappe.length) {
          _run.completata = true; _persist();
          setTimeout(finishGame, 2200);
        } else {
          _run.corrente = idx + 1; _persist();
          setTimeout(renderCurrentStage, 2200);
        }
      } else {
        const hint = verdict.indizio ? `\n\n💡 Indizio: ${verdict.indizio}` : '';
        setBody(`❌ ${verdict.spiegazione}${hint}\n\n🧩 ${tappa._sfida.testo}`);
        el.answer.value = '';
        el.answer.focus();
      }
    } catch (e) {
      setBody('⚠ Il giudice AI non ha risposto. Riprova.');
    } finally {
      _busy = false;
      el.submit.disabled = false;
      setStatus('');
    }
  }

  function finishGame() {
    el.title.textContent = 'Missione compiuta';
    setStatus('🏁');
    const d = _run.destinazione;
    setBody(`🚀 Con tutti i componenti raccolti, l'astronave raggiunge ${d.oggetto}!\n\n${d.motivo}\n\nL'umanità è salva. Fine della fuga.`);
	TTS.speak(`Con tutti i componenti raccolti, l'astronave raggiunge ${d.oggetto}! ${d.motivo} L'umanità è salva. Fine della fuga.`);
    showInput(false);
    renderComponents();
    navigateToObject(d.oggetto);
    _clear(); // partita conclusa: pulizia stato salvato
  }

  // ============ AVVIO / RIPRESA / TOGGLE ============
	async function startNewRun() {
	  el.components.innerHTML = ''; 
	  setStatus('genero missione…');
	  setBody('Una catastrofe minaccia la Terra… preparo la fuga.');
	  showInput(false);
	  
	  try {
		_run = await generateRun();
		_persist();
		setBody(`🌍 ${_run.titolo}\n\n${_run.catastrofe}\n\n${_run.narrativaIniziale}`);
		TTS.speak(`${_run.titolo}. ${_run.catastrofe} ${_run.narrativaIniziale}`);
		el.startBtn.textContent = 'Inizia';
		el.startBtn.style.display = 'block';
	  } catch (e) {
		setStatus('errore');
		setBody('Generazione non riuscita. Verifica che Ollama sia attivo e riprova.');
		el.startBtn.textContent = 'Riprova';
		el.startBtn.style.display = 'block';
	  }
	}

  async function enterGame() {
    if (!AI.enabled) { setBody('⚠ AI non disponibile: avvia Ollama per giocare.'); el.panel.classList.add('visible'); return; }
    _mode = 'game';
    el.toggle.classList.add('game-active');
    el.panel.classList.add('visible');
	document.getElementById('ai-panel').classList.remove('visible');
	if (narrationSignal) narrationSignal.abort();
    TTS.stop();
    const saved = _load();
    if (saved && !saved.completata) {
      _run = saved;
      // i campi _sfida sono già dentro _run (offuscati in storage, in chiaro in RAM)
      renderCurrentStage();
    } else {
      await startNewRun();
    }
  }

  function exitGame() {
    _mode = 'sim';
    el.toggle.classList.remove('game-active');
    el.panel.classList.remove('visible');
    if (typeof stopTracking === 'function') stopTracking();
  }

  function toggleMode() { _mode === 'game' ? exitGame() : enterGame(); }

  function init() {
    _cacheEls();
    if (!el.toggle) return;
    el.toggle.addEventListener('click', toggleMode);
    el.submit.addEventListener('click', submitAnswer);
    el.answer.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitAnswer(); });
	el.startBtn.addEventListener('click', () => {
		el.startBtn.style.display = 'none';
		TTS.stop(); // interrompe la lettura dell'intro se ancora in corso
		renderCurrentStage();
	});
  }

  // API pubblica MINIMALE (nessun dato sensibile esposto)
  return { init, toggleMode, isGameMode: () => _mode === 'game' };
})();

Game.init();
		
	

        // ============================================================
        // PROTOTIPO MISSIONE — adapter tra monolite attuale e GameEngine
        // ============================================================
        const missionEls = {
          toggle: document.getElementById('mission-toggle'),
          panel: document.getElementById('mission-panel'),
          phase: document.getElementById('mission-phase'),
          destination: document.getElementById('mission-destination'),
          reroll: document.getElementById('mission-reroll'),
          message: document.getElementById('mission-message'),
          progress: document.getElementById('mission-progress'),
          fuel: document.getElementById('mission-fuel'),
          energy: document.getElementById('mission-energy'),
          integrity: document.getElementById('mission-integrity'),
          accuracy: document.getElementById('mission-accuracy'),
          science: document.getElementById('mission-science'),
          routes: document.getElementById('mission-routes'),
          skill: document.getElementById('mission-skill'),
          skillControls: document.getElementById('skill-controls'),
          alignmentTarget: document.getElementById('alignment-target'),
          alignmentMarker: document.getElementById('alignment-marker'),
                    log: document.getElementById('mission-log'),
          launch: document.getElementById('mission-launch'),
          restart: document.getElementById('mission-restart'),
          event: document.getElementById('mission-event'),
        };
        const missionContext = {
          settings: Settings,
          scene,
          camera,
          controls,
          clock: {
            nowDays: () => simulatedDays,
            pause: () => { isPlaying = false; },
            resume: () => { isPlaying = true; },
            setSpeed: (value) => {
              speedMultiplier = value;
              const idx = speeds.indexOf(value);
              if (idx >= 0) {
                speedIdx = idx;
                speedControl.innerHTML = '<span>' + value + '</span>x';
              }
            },
          },
          catalog: {
            getPosition: (name) => {
              const body = planets.find(p => p.name === name);
              return body.mesh.position.clone();
            },
            listDestinations: () => planets
              .filter(p => p.name !== 'Terra')
              .map(p => ({ name: p.name, distanceAU: p.a / AU_SCALE })),
            predictPosition: (name, daysAhead) => {
              const body = planets.find(p => p.name === name);
              const p = keplerPosition(body, daysFromJ2000 + simulatedDays + daysAhead);
              return new THREE.Vector3(p.x, p.y, p.z);
            },
          },
          ui: {
            show: () => missionEls.panel.classList.add('visible'),
            hide: () => missionEls.panel.classList.remove('visible'),
            render: (state) => {
              missionEls.phase.textContent = state.phase;
              missionEls.destination.textContent = 'Destinazione: ' + state.destination.name + ' · ' + state.durationDays + ' giorni';
              missionEls.message.textContent = state.message;
              missionEls.progress.textContent = Math.round(state.progress * 100) + '%';
              missionEls.fuel.textContent = Math.round(state.fuel);
              missionEls.energy.textContent = Math.round(state.energy);
              missionEls.integrity.textContent = Math.round(state.integrity);
              missionEls.accuracy.textContent = Math.round(state.accuracy);
              missionEls.science.textContent = Math.round(state.science);
              missionEls.launch.style.display = state.phase === 'planning' ? '' : 'none';
              missionEls.routes.style.display = state.phase === 'planning' ? 'flex' : 'none';
              missionEls.event.style.display = state.phase === 'event' ? 'flex' : 'none';
              if (state.phase === 'event' && state.currentEvent) {
                const signature = state.currentEvent.id;
                if (missionEls.event.dataset.signature !== signature) {
                  missionEls.event.dataset.signature = signature;
                  missionEls.event.innerHTML = '';
                  state.currentEvent.choices.forEach(choice => {
                    const button = document.createElement('button');
                    button.textContent = choice.label;
                    button.addEventListener('click', () => missionEngine.action({ type: 'event-choice', choice: choice.id }));
                    missionEls.event.appendChild(button);
                  });
                }
              } else {
                missionEls.event.dataset.signature = '';
              }
              missionEls.skill.style.display = state.phase === 'skill' ? 'block' : 'none';
              if (state.phase === 'skill' && state.skill) {
                const skill = state.skill;
                const signature = skill.type + ':' + state.eventIndex;
                if (missionEls.skillControls.dataset.signature !== signature) {
                  missionEls.skillControls.dataset.signature = signature;
                  missionEls.skillControls.innerHTML = '';
                  const addButton = (label, action, className='') => {
                    const button = document.createElement('button');
                    button.textContent = label;
                    if (className) button.className = className;
                    button.addEventListener('click', () => missionEngine.action(action));
                    missionEls.skillControls.appendChild(button);
                    return button;
                  };
                  if (skill.type === 'alignment') {
                    addButton('Accendi motori', { type:'skill-action', skill:'execute-burn' });
                  } else if (skill.type === 'stabilization') {
                    addButton('◀ Thruster sinistro', { type:'skill-action', skill:'thrust', direction:-1 });
                    addButton('Thruster destro ▶', { type:'skill-action', skill:'thrust', direction:1 });
                    const meter = document.createElement('div'); meter.className='skill-meter'; meter.innerHTML='<div id="skill-hold-fill"></div>';
                    missionEls.skillControls.appendChild(meter);
                  } else if (skill.type === 'signal') {
                    const slider = document.createElement('input');
                    slider.type='range'; slider.min='0'; slider.max='100'; slider.value=skill.value;
                    slider.addEventListener('input', () => missionEngine.action({ type:'skill-action', skill:'tune', value:slider.value }));
                    missionEls.skillControls.appendChild(slider);
                    const meter = document.createElement('div'); meter.className='skill-meter'; meter.innerHTML='<div id="skill-signal-fill"></div>';
                    missionEls.skillControls.appendChild(meter);
                    addButton('Aggancia segnale', { type:'skill-action', skill:'confirm-signal' });
                  } else if (skill.type === 'sequence') {
                    ['cyan','green','amber','red'].forEach(pad => {
                      addButton(pad.toUpperCase(), { type:'skill-action', skill:'pad', pad }, 'sequence-pad ' + pad);
                    });
                  }
                }
                const target = skill.type === 'alignment' ? skill.target : skill.type === 'stabilization' ? 50 : 50;
                missionEls.alignmentTarget.style.left = target + '%';
                missionEls.alignmentTarget.style.width = skill.type === 'stabilization' ? '24%' : '14%';
                missionEls.alignmentMarker.style.left = (skill.value ?? 50) + '%';
                const holdFill = document.getElementById('skill-hold-fill');
                if (holdFill) holdFill.style.width = Math.min(100, (skill.hold / 4) * 100) + '%';
                const signalFill = document.getElementById('skill-signal-fill');
                if (signalFill) signalFill.style.width = Math.max(0, 100 - Math.abs(skill.value - skill.target) * 2) + '%';
                if (skill.type === 'sequence') {
                  const pads = [...missionEls.skillControls.querySelectorAll('.sequence-pad')];
                  pads.forEach(pad => pad.classList.toggle('flash', skill.showing && skill.sequence[skill.flashIndex] === pad.textContent.toLowerCase()));
                }
              } else {
                missionEls.skillControls.dataset.signature = '';
              }
              missionEls.log.innerHTML = state.log.map(entry => '• ' + entry).join('<br>');
            },
          },
        };
        const missionEngine = new GameEngine(missionContext).register(escapeEarthGame);
        missionEls.toggle.addEventListener('click', () => {
          if (missionEngine.isRunning) {
            missionEngine.stop();
            missionEls.toggle.classList.remove('mission-active');
          } else {
            if (Game.isGameMode()) Game.toggleMode();
            missionEngine.start('escape-earth-prototype');
            missionEls.toggle.classList.add('mission-active');
          }
        });
        document.getElementById('game-toggle').addEventListener('click', () => {
          if (missionEngine.isRunning && !Game.isGameMode()) {
            missionEngine.stop();
            missionEls.toggle.classList.remove('mission-active');
          }
        }, true);
        missionEls.launch.addEventListener('click', () => missionEngine.action({ type: 'launch' }));
        missionEls.reroll.addEventListener('click', () => missionEngine.action({ type: 'reroll-destination' }));
        missionEls.panel.querySelectorAll('[data-route]').forEach(button => {
          button.addEventListener('click', () => missionEngine.action({ type: 'route', routeId: button.dataset.route }));
        });
        missionEls.restart.addEventListener('click', () => missionEngine.action({ type: 'restart' }));
        missionEls.panel.querySelectorAll('[data-camera]').forEach(button => {
          button.addEventListener('click', () => missionEngine.action({ type: 'camera', mode: button.dataset.camera }));
        });


        // ============================================================
        // PANNELLO IMPOSTAZIONI
        // ============================================================
        const settingsEls = {
          toggle: document.getElementById('settings-toggle'),
          panel: document.getElementById('settings-panel'),
          close: document.getElementById('settings-close'),
          quality: document.getElementById('set-quality'),
          bloom: document.getElementById('set-bloom'),
          bloomStrength: document.getElementById('set-bloom-strength'),
          asteroids: document.getElementById('set-asteroids'),
          orbits: document.getElementById('set-orbits'),
          starfield: document.getElementById('set-starfield'),
          defaultSpeed: document.getElementById('set-default-speed'),
          tts: document.getElementById('set-tts'),
          aiNarration: document.getElementById('set-ai-narration'),
          eventDensity: document.getElementById('set-event-density'),
          skillDifficulty: document.getElementById('set-skill-difficulty'),
          language: document.getElementById('set-language'),
          provider: document.getElementById('set-llm-provider'),
          ollamaUrl: document.getElementById('set-ollama-url'),
          openaiUrl: document.getElementById('set-openai-url'),
          anthropicUrl: document.getElementById('set-anthropic-url'),
          openaiKey: document.getElementById('set-openai-key'),
          anthropicKey: document.getElementById('set-anthropic-key'),
          model: document.getElementById('set-llm-model'),
          rememberKeys: document.getElementById('set-remember-keys'),
          refreshModels: document.getElementById('settings-refresh-models'),
          testAi: document.getElementById('settings-test-ai'),
          reset: document.getElementById('settings-reset'),
          save: document.getElementById('settings-save'),
          status: document.getElementById('settings-status'),
        };

        function applySettings() {
          const g = Settings.value.graphics;
          const ratio = g.quality === 'low' ? 1 : g.quality === 'medium' ? Math.min(window.devicePixelRatio, 1.5) : Math.min(window.devicePixelRatio, 2);
          renderer.setPixelRatio(ratio);
          composer.setPixelRatio?.(ratio);
          bloomPass.enabled = g.bloom;
          bloomPass.strength = Number(g.bloomStrength);
          mainBelt.visible = g.asteroids;
          kuiperBelt.visible = g.asteroids;
          scene.traverse(object => {
            if (object.name === 'Starfield') object.visible = g.starfield;
            if (object.isLine && object.name !== 'MissionTrajectory') object.visible = g.orbits;
          });
          const speed = Number(Settings.value.functioning.defaultSpeed);
          const idx = speeds.indexOf(speed);
          if (idx >= 0) {
            speedIdx = idx;
            speedMultiplier = speed;
            speedControl.innerHTML = '<span>' + speed + '</span>x';
          }
          TTS.enabled = Boolean(Settings.value.functioning.tts && TTS.supported);
          audioBtn.classList.toggle('active', TTS.enabled);
          renderAudioIcon();
        }

        function populateSettings() {
          const v = Settings.value;
          settingsEls.quality.value = v.graphics.quality;
          settingsEls.bloom.checked = v.graphics.bloom;
          settingsEls.bloomStrength.value = v.graphics.bloomStrength;
          settingsEls.asteroids.checked = v.graphics.asteroids;
          settingsEls.orbits.checked = v.graphics.orbits;
          settingsEls.starfield.checked = v.graphics.starfield;
          settingsEls.defaultSpeed.value = String(v.functioning.defaultSpeed);
          settingsEls.tts.checked = v.functioning.tts;
          settingsEls.aiNarration.checked = v.functioning.aiNarration;
          settingsEls.eventDensity.value = v.functioning.missionEventDensity;
          settingsEls.skillDifficulty.value = v.functioning.skillDifficulty;
          settingsEls.language.value = v.language || 'it';
          settingsEls.provider.value = v.llm.provider;
          settingsEls.ollamaUrl.value = v.llm.ollamaUrl;
          settingsEls.openaiUrl.value = v.llm.openaiBaseUrl;
          settingsEls.anthropicUrl.value = v.llm.anthropicBaseUrl;
          settingsEls.openaiKey.value = Settings.keys.openai || '';
          settingsEls.anthropicKey.value = Settings.keys.anthropic || '';
          settingsEls.rememberKeys.checked = v.llm.rememberKeys;
          updateProviderFields();
          setModelOptions(v.llm.models[v.llm.provider] ? [v.llm.models[v.llm.provider]] : []);
        }
        function updateProviderFields() {
          document.querySelectorAll('[data-provider-fields]').forEach(el => {
            el.style.display = el.dataset.providerFields === settingsEls.provider.value ? '' : 'none';
          });
        }
        function setModelOptions(models) {
          const current = Settings.value.llm.models[settingsEls.provider.value] || '';
          const all = [...new Set([current, ...models].filter(Boolean))];
          settingsEls.model.innerHTML = all.length
            ? all.map(model => `<option value="${model.replaceAll('"','&quot;')}">${model}</option>`).join('')
            : '<option value="">Nessun modello caricato</option>';
          settingsEls.model.value = current || all[0] || '';
        }
        function readSettingsForm() {
          Settings.value.graphics = {
            quality: settingsEls.quality.value,
            bloom: settingsEls.bloom.checked,
            bloomStrength: Number(settingsEls.bloomStrength.value),
            asteroids: settingsEls.asteroids.checked,
            orbits: settingsEls.orbits.checked,
            starfield: settingsEls.starfield.checked,
          };
          Settings.value.functioning = {
            defaultSpeed: Number(settingsEls.defaultSpeed.value),
            tts: settingsEls.tts.checked,
            aiNarration: settingsEls.aiNarration.checked,
            missionEventDensity: settingsEls.eventDensity.value,
            skillDifficulty: settingsEls.skillDifficulty.value,
          };
          Settings.value.language = settingsEls.language.value === 'en' ? 'en' : 'it';
          Settings.value.llm.provider = settingsEls.provider.value;
          Settings.value.llm.ollamaUrl = settingsEls.ollamaUrl.value.trim();
          Settings.value.llm.openaiBaseUrl = settingsEls.openaiUrl.value.trim();
          Settings.value.llm.anthropicBaseUrl = settingsEls.anthropicUrl.value.trim();
          Settings.value.llm.models[settingsEls.provider.value] = settingsEls.model.value;
          Settings.value.llm.rememberKeys = settingsEls.rememberKeys.checked;
          Settings.keys.openai = settingsEls.openaiKey.value.trim();
          Settings.keys.anthropic = settingsEls.anthropicKey.value.trim();
        }
        async function refreshModels() {
          readSettingsForm();
          settingsEls.status.textContent = 'Carico i modelli dal provider…';
          try {
            const models = await listModels(Settings.value.llm.provider, Settings.value.llm, Settings.keys);
            setModelOptions(models);
            if (!settingsEls.model.value && models.length) settingsEls.model.value = models[0];
            settingsEls.status.textContent = `${models.length} modelli trovati.`;
          } catch (e) {
            settingsEls.status.textContent = 'Impossibile caricare i modelli: ' + e.message;
          }
        }
        settingsEls.toggle.addEventListener('click', async () => {
          populateSettings();
          settingsEls.panel.classList.add('visible');
          settingsEls.panel.setAttribute('aria-hidden', 'false');
          await refreshModels();
        });
        settingsEls.close.addEventListener('click', () => {
          settingsEls.panel.classList.remove('visible');
          settingsEls.panel.setAttribute('aria-hidden', 'true');
        });
        settingsEls.panel.addEventListener('click', event => {
          if (event.target === settingsEls.panel) settingsEls.close.click();
        });
        settingsEls.provider.addEventListener('change', async () => {
          updateProviderFields();
          setModelOptions([]);
          await refreshModels();
        });
        settingsEls.refreshModels.addEventListener('click', refreshModels);
        settingsEls.testAi.addEventListener('click', async () => {
          readSettingsForm();
          Settings.save();
          settingsEls.status.textContent = 'Verifico il provider…';
          const ok = await AI.init(true);
          settingsEls.status.textContent = ok
            ? `Provider attivo: ${AI.provider} · ${AI.model}`
            : 'Provider non raggiungibile o modello non disponibile.';
        });
        settingsEls.save.addEventListener('click', async () => {
          readSettingsForm();
          Settings.save();
          applySettings();
          AI.cache.clear();
          const ok = await AI.init(true);
          settingsEls.status.textContent = ok
            ? 'Impostazioni salvate e applicate.'
            : 'Impostazioni salvate. Provider LLM non raggiungibile.';
        });
        settingsEls.reset.addEventListener('click', () => {
          Settings.reset();
          populateSettings();
          applySettings();
          settingsEls.status.textContent = 'Impostazioni predefinite ripristinate.';
        });
        applySettings();

		AI.init();
		animate();
		