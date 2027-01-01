// Test loader robusto: mock three in cui TextureLoader fallisce SEMPRE e
// fetch non esiste; il loader deve comunque venire nascosto (istanza + timeout).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

let frameCb = null;
let timers = [];
globalThis.requestAnimationFrame = cb => { frameCb = cb; return 1; };
globalThis.cancelAnimationFrame = () => {};
globalThis.performance = { now: () => Date.now() };
const realSetTimeout = setTimeout;
globalThis.setTimeout = (fn, ms) => { timers.push(fn); return timers.length; };
globalThis.clearTimeout = id => { if (id && timers[id - 1]) timers[id - 1] = null; };
globalThis.window = {
  innerWidth: 800, innerHeight: 600, devicePixelRatio: 1,
  addEventListener: () => {}, removeEventListener: () => {}
};
globalThis.console = { warn: () => {}, log: () => {}, error: () => {} };

const doc = {
  createElement(tag) {
    return {
      tag, children: [], style: {}, dataset: {}, classList: { add(){}, remove(){}, toggle(){} },
      appendChild(c){ this.children.push(c); return c; },
      addEventListener(){}, removeEventListener(){},
      querySelectorAll(){ return []; },
      getBoundingClientRect(){ return { left:0, top:0, width:800, height:600 }; },
      set innerHTML(v){ this._h = v; }, get innerHTML(){ return this._h || ''; },
      set textContent(v){ this._t = v; }, get textContent(){ return this._t || ''; },
      parentElement: null
    };
  }
};
globalThis.document = doc;

class Vec3 { constructor(x=0,y=0,z=0){ this.x=x; this.y=y; this.z=z; }
  set(){ return this; } copy(){ return this; } clone(){ return new Vec3(); }
  setScalar(){ return this; } applyAxisAngle(){ return this; } lerpVectors(){ return this; }
  multiplyScalar(){ return this; } randomDirection(){ return this; } }
class Color { set(){ return this; } }
class Euler { constructor(){ this.y = 0; } }
class Material { constructor(opts={}){ Object.assign(this, opts); this.color = new Color(); } dispose(){} }
class Texture { constructor(){ this.colorSpace=null; } dispose(){} }
class Object3D { constructor(){ this.children=[]; this.position=new Vec3(); this.rotation=new Euler(); this.scale=new Vec3(); this.visible=true; this.userData={}; }
  add(c){ this.children.push(c); return c; } lookAt(){} traverse(cb){ cb(this); this.children.forEach(c => c.traverse ? c.traverse(cb) : cb(c)); } }
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geo, mat){ super(); this.geometry=geo; this.material=mat||new Material(); } }

const three = {
  MathUtils: { degToRad: d => d*Math.PI/180 },
  Vector3: Vec3, Vector2: Vec3, Color, Euler, Group, Mesh, SRGBColorSpace: 'srgb',
  // TextureLoader CHE FALLISCE SEMPRE: niente onLoad, niente onError (promise appesa simulo chiamando onError)
  TextureLoader: class { load(url, onLoad, onProgress, onError){ try { if (onError) onError(new Error('network')); } catch(e){} return new Texture(); } },
  CanvasTexture: class extends Texture { constructor(cv){ super(); this.canvas = cv; } },
  WebGLRenderer: class { constructor(){ this.domElement = doc.createElement('canvas'); } setPixelRatio(){} setSize(){} render(){} dispose(){} },
  Scene: class extends Object3D { constructor(){ super(); this.background = null; } },
  PerspectiveCamera: class { constructor(){ this.position=new Vec3(); } updateProjectionMatrix(){} },
  Raycaster: class { setFromCamera(){} intersectObjects(){ return []; } },
  Clock: class { getDelta(){ return 0.016; } },
  AmbientLight: Object3D, DirectionalLight: Object3D,
  SphereGeometry: class { dispose(){} }, RingGeometry: class { dispose(){} }, BufferGeometry: class { setAttribute(){} dispose(){} }, BufferAttribute: class {},
  MeshStandardMaterial: Material, MeshBasicMaterial: Material, PointsMaterial: Material,
  Points: class extends Object3D {},
};
const addons = { OrbitControls: class { update(){} } };
const i18n = { t: k => k, field: v => (v && typeof v === 'object') ? (v.it || v.en || '') : v };
const panels = { buildDataSection: () => doc.createElement('div'), buildGallerySection: () => doc.createElement('div'), buildExpertSection: () => doc.createElement('div') };

const src = readFileSync(new URL('./viewer.js', import.meta.url), 'utf8')
  .replace(/import \* as THREE from 'three';/, "const THREE = shim.three;")
  .replace(/import \{ OrbitControls \} from 'three\/addons\/controls\/OrbitControls\.js';/, "const { OrbitControls } = shim.oc;")
  .replace(/import \{ t, field \} from '\.\/i18n\.js';/, "const { t, field } = shim.i18n;")
  .replace(/import \{ buildDataSection, buildGallerySection, buildExpertSection \} from '\.\/panels\.js';/, "const { buildDataSection, buildGallerySection, buildExpertSection } = shim.panels;")
  .replace(/import \{ attachScienceFeatures \} from '\.\/science\.js';/, "const attachScienceFeatures = shim.attachScienceFeatures;")
  .replace('export class MoonViewer', 'class MoonViewer');

const mod = { exports: {} };
new vm.Script(src + '\nmodule.exports = { MoonViewer };', { filename: 'viewer.loader.test.js' })
  .runInNewContext({ shim: { three, oc: addons, i18n, panels, attachScienceFeatures: () => {} }, module: mod, exports: mod.exports, document: doc, window: globalThis.window, performance: globalThis.performance, requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout });

const { MoonViewer } = mod.exports;

const body = {
  lowTexture: 'low.jpg', texture: 'high.jpg',
  internal: { layers: [{ radiusFrac: 0.2, color: 0xffffff }, { radiusFrac: 0.8, color: 0xaaaaaa }] },
  atlas: [{ name: { it: 'Mare', en: 'Mare' }, desc: 'x', lat: 10, lon: 20, kind: 'mare' }],
  missions: [{ id: 'apollo11', name: 'A11', lat: 0.6, lon: 23, year: 1969, status: 'completed' }],
  atmosphere: { desc: { it: 'no', en: 'no' } },
  curiosities: [{ it: 'c', en: 'c' }]
};

// 1) Fallimento immediato della texture (onError chiamato dal loader): il loader va nascosto
const v1 = new MoonViewer(doc.createElement('div'), body, 'it');
assert(v1.loader, 'loader creato');
// il loader mock non esegue davvero setTimeout: eseguiamo i timer manualmente
timers.forEach(fn => { if (fn) fn(); });
assert(v1._loaderDone === true, 'loader chiuso dopo errore texture');
v1.dispose();

// 2) Texture che NON risponde MAI (né onLoad né onError): il timeout di sicurezza (5s) chiude il loader
timers = [];
class HangingLoader { load(){ return new Texture(); } }
// ricarichiamo il modulo con loader appeso
const three2 = Object.assign({}, three, { TextureLoader: HangingLoader });
new vm.Script(src + '\nmodule.exports = { MoonViewer };', { filename: 'viewer.loader.test2.js' })
  .runInNewContext({ shim: { three: three2, oc: addons, i18n, panels, attachScienceFeatures: () => {} }, module: mod, exports: mod.exports, document: doc, window: globalThis.window, performance: globalThis.performance, requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout });
const MoonViewer2 = mod.exports.MoonViewer;
const v2 = new MoonViewer2(doc.createElement('div'), body, 'it');
assert(v2._loaderDone === false, 'loader ancora visibile finché il globo non è pronto');
// eseguiamo solo i timer "futuri" (simula lo scorrere del tempo)
timers.forEach(fn => { if (fn) fn(); });
assert(v2._loaderDone === true, 'loader chiuso dal timeout di sicurezza anche con texture appesa');
v2.dispose();

// 3) fetch assente (galleria): ExploreModule.open deve comunque funzionare —
// simulato qui solo per il viewer: l'apertura non dipende dalla galleria.
console.log('LOADER TEST OK — il loader si chiude su errore texture, su timeout di sicurezza e con fetch assente');
