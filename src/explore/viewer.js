// ============================================================
// ESPLORAZIONE DIDATTICA — viewer 3D dedicato della LUNA
// Renderer separato, ciclo di rendering proprio, fermo quando chiuso.
// Non tocca la scena del simulatore.
// ============================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { t, field } from './i18n.js';
import { buildDataSection, buildGallerySection, buildExpertSection } from './panels.js';
import { attachScienceFeatures } from './science.js';
import { attachExhibit } from './exhibit.js';

const KM = 1737.4;          // raggio lunare in km
const R = 1;                // raggio della sfera in unità di scena
const MOON_ROT_PERIOD = 27.322;

function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html != null) node.innerHTML = html;
  return node;
}

// lat/lon (gradi) -> Vector3 su sfera di raggio r. Coordinate selenografiche standard.
function latLonToVec3(latDeg, lonDeg, r) {
  const lat = THREE.MathUtils.degToRad(latDeg);
  const lon = THREE.MathUtils.degToRad(lonDeg);
  // La texture equirettangolare della Luna è mappata con lon=-180 a sinistra;
  // three.js SphereGeometry: u=0 a lon=-180 se ruotiamo Y di -PI/2 … convenzione sotto.
  return new THREE.Vector3(
    r * Math.cos(lat) * Math.cos(lon),
    r * Math.sin(lat),
    -r * Math.cos(lat) * Math.sin(lon)
  );
}

export class MoonViewer {
  constructor(container, body, lang) {
    this.body = body;
    this.lang = lang === 'en' ? 'en' : 'it';
    this.container = container;
    this.running = false;
    this.rafId = null;
    this.mode = 'surface'; // surface | internal | missions
    this.markers = [];
    this.selected = null;
    this.tour = null; // { stops, idx }
    this._loaderDone = false;
    try {
      this._buildDOM();
      this._buildScene();
    } catch (e) {
      // init sincrono fallito (es. WebGL non disponibile): il loader DEVE chiudersi
      console.warn('[Explore] init viewer fallito:', e);
      this._finishLoading();
      throw e;
    }
    this._armLoaderTimeout();
    try {
      this._buildLayers();
    } catch (e) {
      console.warn('[Explore] init layer fallito (il globo resta visibile):', e);
      this._finishLoading();
    }
    this._bindEvents();
    // funzioni avanzate v2 (tour a capitoli, vista mappa, concept map,
    // accordion, ricerca, caption): non toccano le funzioni v1
    try {
      attachScienceFeatures(this, this.body);
      attachExhibit(this, this.body);
    } catch (e) {
      console.warn('[Explore] funzioni scientifiche v2 non attive:', e);
    }
  }

  // ---------------- DOM ----------------
  _buildDOM() {
    const c = this.container;
    c.innerHTML = '';

    this.canvasHost = el('div', 'ex-canvas-host');
    c.appendChild(this.canvasHost);

    // barre togglio strati
    const toggles = el('div', 'ex-toggles');
    [
      ['surface', t('surface')],
      ['internal', t('internal')],
      ['missions', t('missions')]
    ].forEach(([mode, label]) => {
      const b = el('button', 'ex-toggle-btn' + (mode === 'surface' ? ' active' : ''), label);
      b.dataset.mode = mode;
      b.addEventListener('click', () => this.setMode(mode));
      toggles.appendChild(b);
    });
    c.appendChild(toggles);

    // barra superiore
    const top = el('div', 'ex-topbar');
    this.tourBtn = el('button', 'ex-tour-btn', '▶ ' + t('guidedTour'));
    this.tourBtn.addEventListener('click', () => this.startTour());
    top.appendChild(this.tourBtn);
    top.appendChild(el('span', 'ex-hint', t('dragHint')));
    c.appendChild(top);

    // pannello laterale (dati + atlante + esperto + galleria)
    this.side = el('aside', 'ex-side');
    const scroll = el('div', 'ex-side-scroll');
    this.side.appendChild(scroll);
    this.sideScroll = scroll;
    scroll.appendChild(buildDataSection(this.body, this.lang));

    // atlante: elenco luoghi cliccabili
    const atlasCard = el('div', 'ex-card');
    atlasCard.appendChild(el('h3', 'ex-card-title', t('atlas')));
    (this.body.atlas || []).forEach(place => {
      const row = el('button', 'ex-atlas-row', field(place.name));
      row.addEventListener('click', () => this.focusPlace(place));
      atlasCard.appendChild(row);
    });
    scroll.appendChild(atlasCard);

    this.galleryCard = el('div');
    scroll.appendChild(this.galleryCard);
    scroll.appendChild(buildExpertSection(this.body, this.lang));

    this.detail = el('div', 'ex-detail');
    this.detail.style.display = 'none';
    c.appendChild(this.detail);

    // tour overlay
    this.tourBox = el('div', 'ex-tour-box');
    this.tourBox.style.display = 'none';
    c.appendChild(this.tourBox);

    // loader — testo neutro; nascosto da _finishLoading() appena il globo è pronto.
    // Struttura robusta v2:
    //  - si nasconde quando il globo è pronto, NON aspettando galleria/quiz/API;
    //  - timeout massimo di sicurezza (5 s) che chiude il loader comunque;
    //  - ogni init asincrona in try/catch: nessun percorso lascia il loader aperto.
    this.loader = el('div', 'ex-loader', t('loading'));
    c.appendChild(this.loader);
  }

  // Nasconde il loader in modo idempotente: può essere chiamato più volte.
  _finishLoading() {
    if (this._loaderDone) return;
    this._loaderDone = true;
    if (this._loaderTimer) { clearTimeout(this._loaderTimer); this._loaderTimer = null; }
    if (this.loader) this.loader.style.display = 'none';
  }

  // Timeout massimo di sicurezza: qualunque cosa succeda (texture in pendendo,
  // rete assente, promise mai risolta) il loader sparisce dopo LOADER_MAX_MS.
  _armLoaderTimeout() {
    const LOADER_MAX_MS = 5000;
    if (this._loaderTimer) clearTimeout(this._loaderTimer);
    this._loaderTimer = setTimeout(() => {
      if (!this._loaderDone) console.warn('[Explore] loader: timeout di sicurezza, nascondo comunque');
      this._finishLoading();
    }, LOADER_MAX_MS);
  }

  // ---------------- Scena ----------------
  _buildScene() {
    const w = this.canvasHost.clientWidth || window.innerWidth;
    const h = this.canvasHost.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.canvasHost.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x000208);

    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.01, 100);
    this.camera.position.set(0, 0.6, 3.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 1.25;
    this.controls.maxDistance = 12;

    // Stelle
    const starGeo = new THREE.BufferGeometry();
    const starCount = 2500;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(60);
      pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, sizeAttenuation: true })));

    // Sole direzionale + luce ambientale fioca
    this.sun = new THREE.DirectionalLight(0xffffff, 2.2);
    this.sun.position.set(5, 2, 3);
    this.scene.add(this.sun);
    this.scene.add(new THREE.AmbientLight(0x223344, 0.5));

    // Terra nello sfondo (piccola sfera blue in lontananza)
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 32, 32),
      new THREE.MeshStandardMaterial({ color: 0x3b6fd4, roughness: 0.7 })
    );
    earth.position.set(-14, 5, -20);
    earth.name = 'Earth';
    this.scene.add(earth);
    this.earth = earth;

    // Gruppo Luna
    this.moonGroup = new THREE.Group();
    this.scene.add(this.moonGroup);

    // Superficie — il loader si chiude quando il globo è pronto (texture 2k OK)
    // oppure, in caso di fallimento, comunque: niente attesa della 8k né di altro.
    const texLoader = new THREE.TextureLoader();
    let surfaceReady = false;
    const markSurfaceReady = () => {
      if (surfaceReady) return;
      surfaceReady = true;
      this._finishLoading(); // nasconde il loader appena il globo è pronto
    };
    const onError = () => {
      console.warn('[Explore] texture Luna non disponibile: mostro il globo grigio');
      // messaggio discreto al posto del loader: non è più "Carico…"
      if (this.loader && !this._loaderDone) {
        this.loader.textContent = '⚠ ' + (this.lang === 'en' ? 'Moon texture not found — showing plain globe' : 'Texture della Luna non trovata — globo in tinta unita');
        this.loader.classList.add('ex-loader-warn');
      }
      markSurfaceReady(); // il globo colorato è comunque usabile
      setTimeout(() => this._finishLoading(), 2500); // sparisce dopo 2,5 s
    };
    const onLoad2k = tex => {
      try {
        tex.colorSpace = THREE.SRGBColorSpace;
        if (this.surfaceMesh) {
          this.surfaceMesh.material.map = tex;
          this.surfaceMesh.material.needsUpdate = true;
        }
        this._baseTexture = tex; // per la vista "colore reale"
      } catch (e) { console.warn('[Explore] applicazione texture 2k fallita:', e); }
      markSurfaceReady();
      // raffinamento a 8k in background: NON blocca il loader
      try {
        texLoader.load(this.body.texture, tex8 => {
          try {
            tex8.colorSpace = THREE.SRGBColorSpace;
            if (this.surfaceMesh) {
              this.surfaceMesh.material.map = tex8;
              this.surfaceMesh.material.needsUpdate = true;
            }
            this._baseTexture = tex8;
          } catch (e) { console.warn('[Explore] applicazione texture 8k fallita:', e); }
        }, undefined, () => {});
      } catch (e) { console.warn('[Explore] caricamento texture 8k fallito:', e); }
    };
    try {
      texLoader.load(this.body.lowTexture, onLoad2k, undefined, onError);
    } catch (e) {
      console.warn('[Explore] TextureLoader.load lanciato:', e);
      onError();
    }
    this.surfaceMesh = new THREE.Mesh(
      new THREE.SphereGeometry(R, 96, 96),
      new THREE.MeshStandardMaterial({ color: 0xbfbfbf, roughness: 1, metalness: 0 })
    );
    this.moonGroup.add(this.surfaceMesh);

    // Struttura interna: tre gusci concentrici (nascosti di default)
    this.internalGroup = new THREE.Group();
    this.internalGroup.visible = false;
    this.moonGroup.add(this.internalGroup);
    const layers = (this.body.internal && this.body.internal.layers) || [];
    // dal più piccolo al più grande: nucleo, mantello, crosta
    [...layers].sort((a, b) => a.radiusFrac - b.radiusFrac).forEach((layer, idx, arr) => {
      const next = arr[idx + 1];
      // raggio visivo: interpolare per dare spessore realistico ma visibile
      const outer = layer.radiusFrac * R;
      const inner = next ? next.radiusFrac * R : 0;
      const shellR = inner > 0 ? (outer + inner) / 2 : outer * 0.6;
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(Math.max(shellR, 0.02), 64, 64),
        new THREE.MeshStandardMaterial({
          color: layer.color, roughness: 0.9,
          // trasparenti e senza depthWrite: i gusci interni restano visibili attraverso l'esterno
          transparent: true, opacity: idx === arr.length - 1 ? 0.55 : 0.75,
          depthWrite: false, side: THREE.DoubleSide
        })
      );
      shell.userData.layer = layer;
      this.internalGroup.add(shell);
    });
    // cutaway: emisfero della superficie semi-trasparente quando in modalità interna
    this.surfaceMesh.material.transparent = false;

    // Marker (atlas + missioni)
    this.markerGroup = new THREE.Group();
    this.moonGroup.add(this.markerGroup);
  }

  _buildLayers() {
    this.buildAtlasMarkers();
    this.buildMissionMarkers();
    this.refreshMarkerVisibility();
    // reazione ai cambi di layout del pannello/overlay (non solo al resize della finestra)
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this.resize());
      this._ro.observe(this.canvasHost);
    }
  }

  _makeMarker(color) {
    const g = new THREE.Group();
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 12, 12),
      new THREE.MeshBasicMaterial({ color })
    );
    g.add(dot);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.02, 0.028, 32),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    g.add(ring);
    g.userData.ring = ring;
    return g;
  }

  buildAtlasMarkers() {
    const atlas = (this.body && this.body.atlas) || [];
    atlas.forEach(place => {
      const m = this._makeMarker(0x66ccff);
      m.position.copy(latLonToVec3(place.lat, place.lon, R * 1.005));
      m.lookAt(0, 0, 0);
      m.userData = Object.assign({}, m.userData, { type: 'atlas', place });
      this.markerGroup.add(m);
      this.markers.push(m);
    });
  }

  buildMissionMarkers() {
    const missions = (this.body && this.body.missions) || [];
    missions.forEach(mis => {
      const m = this._makeMarker(mis.status === 'future' ? 0xffcc44 : 0xff6644);
      m.position.copy(latLonToVec3(mis.lat, mis.lon, R * 1.006));
      m.lookAt(0, 0, 0);
      m.userData = Object.assign({}, m.userData, { type: 'mission', mission: mis });
      this.markerGroup.add(m);
      this.markers.push(m);
    });
  }

  refreshMarkerVisibility() {
      this.markers.filter(Boolean).forEach(m => {
      const ring = m.userData && m.userData.ring;
      const show = (this.mode === 'missions' && m.userData && m.userData.type === 'mission') ||
                   (this.mode === 'surface' && m.userData && m.userData.type === 'atlas');
      m.visible = show;
      if (ring) ring.visible = show;
    });
    this.internalGroup.visible = (this.mode === 'internal');
    if (this.surfaceMesh) {
      this.surfaceMesh.material.opacity = (this.mode === 'internal') ? 0.18 : 1;
      this.surfaceMesh.material.transparent = (this.mode === 'internal');
      this.surfaceMesh.material.depthWrite = (this.mode !== 'internal');
      this.surfaceMesh.material.needsUpdate = true;
    }
  }

  setMode(mode) {
    this.mode = mode;
    this.container.querySelectorAll('.ex-toggle-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
    this.refreshMarkerVisibility();
    this.hideDetail();
    if (mode === 'internal' && this.camera.position.length() < 2.2) {
      this._animateCameraTo(new THREE.Vector3(0, 0.8, 3.4));
    }
  }

  // ---------------- Dettaglio marker ----------------
  showDetail(userData) {
    const d = this.detail;
    d.innerHTML = '';
    let title = '', body = '', source = '';
    if (userData.type === 'atlas') {
      const p = userData.place;
      title = field(p.name);
      body = field(p.desc);
      source = p.source;
    } else {
      const m = userData.mission;
      title = m.name;
      body = `<span class="ex-detail-meta">${t('year')}: ${m.year} · ${t('status')}: ${m.status === 'future' ? (this.lang === 'en' ? 'planned' : 'programmata') : (this.lang === 'en' ? 'completed' : 'completata')}</span><br>${field(m.note)}`;
      source = m.source;
    }
    const close = el('button', 'ex-detail-close', '×');
    close.addEventListener('click', () => this.hideDetail());
    d.appendChild(close);
    d.appendChild(el('h4', 'ex-detail-title', title));
    d.appendChild(el('p', 'ex-detail-body', body));
    if (source) {
      const a = el('a', 'ex-source-link', this.lang === 'en' ? 'Source ↗' : 'Fonte ↗');
      a.href = source; a.target = '_blank'; a.rel = 'noopener';
      d.appendChild(a);
    }
    d.style.display = 'block';
  }

  hideDetail() {
    this.detail.style.display = 'none';
    this._restoreSelectedColor();
    this.selected = null;
  }

  focusPlace(place) {
    // ruota la Luna per portare il luogo davanti alla camera
    const target = latLonToVec3(place.lat, place.lon, R);
    this._animateMoonRotationTo(target);
    if (this.mode !== 'surface') this.setMode('surface');
  }

  _animateMoonRotationTo(targetDir) {
    const start = this.moonGroup.rotation.y;
    // angolo Y tale che il punto (dopo rotazione) stia su +Z (davanti alla camera default)
    const local = targetDir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -start);
    const delta = Math.atan2(local.x, local.z);
    const end = start + delta;
    const t0 = performance.now(), dur = 900;
    const fromY = start;
    const step = (now) => {
      const k = Math.min((now - t0) / dur, 1);
      const e = 1 - Math.pow(1 - k, 3);
      this.moonGroup.rotation.y = fromY + (end - fromY) * e;
      if (k < 1 && this.running) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  _animateCameraTo(pos) {
    const from = this.camera.position.clone();
    const t0 = performance.now(), dur = 900;
    const step = (now) => {
      const k = Math.min((now - t0) / dur, 1);
      const e = 1 - Math.pow(1 - k, 3);
      this.camera.position.lerpVectors(from, pos, e);
      if (k < 1 && this.running) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------------- Tour ----------------
  startTour() {
    const stops = [
      ...(this.body.atlas || []).slice(0, 4).map(p => ({ type: 'atlas', data: p })),
      ...(this.body.missions || []).filter(m => ['apollo11', 'apollo17', 'chandrayaan3'].includes(m.id)).map(m => ({ type: 'mission', data: m }))
    ];
    this.tour = { stops, idx: -1 };
    this.tourBox.style.display = 'block';
    this.tourBtn.classList.add('active');
    this.nextTourStop();
  }

  nextTourStop() {
    if (!this.tour) return;
    this.tour.idx++;
    if (this.tour.idx >= this.tour.stops.length) { this.endTour(); return; }
    const stop = this.tour.stops[this.tour.idx];
    if (this.mode !== 'surface') this.setMode('surface');
    const place = stop.type === 'atlas' ? stop.data : { lat: stop.data.lat, lon: stop.data.lon };
    this.focusPlace(place);
    const title = field(stop.data.name);
    const desc = field(stop.data.desc || stop.data.note);
    this.tourBox.innerHTML = '';
    this.tourBox.appendChild(el('div', 'ex-tour-step', `${t('tourStop')} ${this.tour.idx + 1} ${t('tourOf')} ${this.tour.stops.length} — ${t('tourRunning')}`));
    this.tourBox.appendChild(el('h4', 'ex-detail-title', title));
    this.tourBox.appendChild(el('p', 'ex-detail-body', desc));
    const nav = el('div', 'ex-tour-nav');
    const prev = el('button', 'ex-tour-btn', t('tourPrev'));
    prev.disabled = this.tour.idx === 0;
    prev.addEventListener('click', () => { this.tour.idx -= 2; this.nextTourStop(); });
    const next = el('button', 'ex-tour-btn', this.tour.idx === this.tour.stops.length - 1 ? t('tourEnd') : t('tourNext'));
    next.addEventListener('click', () => this.nextTourStop());
    const exit = el('button', 'ex-tour-btn ex-tour-exit', '×');
    exit.addEventListener('click', () => this.endTour());
    nav.appendChild(prev); nav.appendChild(next); nav.appendChild(exit);
    this.tourBox.appendChild(nav);
  }

  endTour() {
    this.tour = null;
    this.tourBox.style.display = 'none';
    this.tourBox.innerHTML = '';
    this.tourBtn.classList.remove('active');
  }

  // ---------------- Eventi / picking ----------------
  _bindEvents() {
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._downPos = null;

    this.renderer.domElement.addEventListener('pointerdown', ev => {
      this._downPos = { x: ev.clientX, y: ev.clientY };
    });
    this.renderer.domElement.addEventListener('pointerup', ev => {
      if (!this._downPos) return;
      const dx = ev.clientX - this._downPos.x, dy = ev.clientY - this._downPos.y;
      this._downPos = null;
      if (Math.hypot(dx, dy) > 6) return; // era un drag
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.markers.filter(m => m && m.visible), true);
      if (hits.length) {
        let obj = hits[0].object;
        while (obj && !obj.userData.type) obj = obj.parent;
        if (obj && obj.userData.type && obj.userData.ring) {
          this._restoreSelectedColor();
          this.selected = obj;
          obj.userData.ring.material.color.set(0xffff00);
          this.showDetail(obj.userData);
        }
      } else {
        this.hideDetail();
      }
    });
  }

  _restoreSelectedColor() {
    if (this.selected && this.selected.userData.ring) {
      this.selected.userData.ring.material.color.set(
        this.selected.userData.type === 'mission'
          ? (this.selected.userData.mission.status === 'future' ? 0xffcc44 : 0xff6644)
          : 0x66ccff);
    }
  }

  resize() {
    if (!this.renderer) return;
    const w = this.canvasHost.clientWidth || window.innerWidth;
    const h = this.canvasHost.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // Vista superficie: colore reale (texture NASA) o mappa (colormap procedurale).
  // getTexture() viene chiamato in modalità lazy solo al primo switch su "mappa".
  setSurfaceView(view, getTexture) {
    if (!this.surfaceMesh) return;
    const mat = this.surfaceMesh.material;
    if (view === 'map') {
      try {
        const tex = getTexture && getTexture();
        if (tex) { mat.map = tex; mat.color.set(0xffffff); }
      } catch (e) { console.warn('[Explore] texture mappa non disponibile:', e); }
    } else {
      mat.map = this._baseTexture || null; // torna alla texture NASA
      mat.color.set(mat.map ? 0xffffff : 0xbfbfbf);
    }
    mat.needsUpdate = true;
  }

  // Texture da canvas (colormap procedurale)
  makeCanvasTexture(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ---------------- Ciclo ----------------
  start() {
    if (this.running) return;
    this.running = true;
    this.resize();
    const clock = new THREE.Clock();
    const animate = () => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      // rotazione sincrona rallentata (1 giro in ~60 s per l'esplorazione)
      if (!this.tour) this.moonGroup.rotation.y += dt * (2 * Math.PI / 180);
      this.earth.rotation.y += dt * 0.05;
      this.controls.update();
      // anelli che pulsano
      const s = 1 + 0.12 * Math.sin(performance.now() * 0.004);
      this.markers.filter(Boolean).forEach(m => {
        const ring = m.userData && m.userData.ring;
        if (ring) ring.scale.setScalar(s);
      });
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }

  stop() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  dispose() {
    this._finishLoading();
    this.stop();
    window.removeEventListener('resize', this._onResize);
    if (this._ro) { this._ro.disconnect(); this._ro = null; }
    this.scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(mat => {
          if (mat.map) mat.map.dispose();
          mat.dispose();
        });
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement && this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
    this.container.innerHTML = '';
  }
}
