// Test di fumo: mock minimo di three + DOM, istanzia MoonViewer, avvia animate()
// e verifica che frame con marker rotti (senza ring / undefined) non causino errori.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

let frameCb = null;
globalThis.requestAnimationFrame = cb => { frameCb = cb; return 1; };
globalThis.cancelAnimationFrame = () => {};
globalThis.performance = { now: () => Date.now() };
globalThis.window = {
  innerWidth: 800, innerHeight: 600, devicePixelRatio: 1,
  addEventListener: () => {}, removeEventListener: () => {}
};

const doc = {
  createElement(tag) {
    return {
      tag, children: [], style: {}, dataset: {},
      classList: { add(){}, remove(){}, toggle(){} },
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

class Vec3 {
  constructor(x=0,y=0,z=0){ this.x=x; this.y=y; this.z=z; }
  set(){ return this; } copy(){ return this; } clone(){ return new Vec3(this.x,this.y,this.z); }
  setScalar(s){ this.scaleVal = s; return this; }
  applyAxisAngle(){ return this; }
  lerpVectors(){ return this; }
  multiplyScalar(){ return this; } randomDirection(){ return this; }
}
class Color { set(){ return this; } }
class Euler { constructor(){ this.y = 0; } }
class Material {
  constructor(opts={}){ Object.assign(this, opts); this.color = new Color(); }
  dispose(){}
}
class Texture { constructor(){ this.colorSpace=null; } dispose(){} }
class Object3D {
  constructor(){ this.children=[]; this.position=new Vec3(); this.rotation=new Euler(); this.scale=new Vec3(); this.visible=true; this.userData={}; }
  add(c){ this.children.push(c); return this; }
  lookAt(){}
  traverse(cb){ cb(this); this.children.forEach(c => c.traverse ? c.traverse(cb) : cb(c)); }
}
class Group extends Object3D {}
class Mesh extends Object3D { constructor(geo, mat){ super(); this.geometry=geo; this.material=mat||new Material(); } }

const three = {
  MathUtils: { degToRad: d => d*Math.PI/180 },
  Vector3: Vec3, Vector2: Vec3, Color, Euler, Group, Mesh,
  SRGBColorSpace: 'srgb',
  TextureLoader: class { load(url, onLoad){ onLoad(new Texture()); return new Texture(); } },
  WebGLRenderer: class { constructor(){ this.domElement = doc.createElement('canvas'); }
    setPixelRatio(){} setSize(){} render(){} dispose(){} },
  Scene: class extends Object3D { constructor(){ super(); this.background = null; } },
  PerspectiveCamera: class { constructor(){ this.position=new Vec3(); } updateProjectionMatrix(){} },
  Raycaster: class { setFromCamera(){} intersectObjects(){ return []; } },
  Clock: class { getDelta(){ return 0.016; } },
  AmbientLight: Object3D, DirectionalLight: Object3D,
  SphereGeometry: class { setAttribute(){} setIndex(){} dispose(){} }, RingGeometry: class { setAttribute(){} setIndex(){} dispose(){} }, BufferGeometry: class { setAttribute(){} setIndex(){} dispose(){} }, BufferAttribute: class {},
  MeshStandardMaterial: Material, MeshBasicMaterial: Material, PointsMaterial: Material,
  Points: class extends Object3D {},
};
const addons = { OrbitControls: class { update(){} } };
const i18n = { t: k => k, field: v => v };
const panels = {
  buildDataSection: () => doc.createElement('div'),
  buildGallerySection: () => doc.createElement('div'),
  buildExpertSection: () => doc.createElement('div')
};

const src = readFileSync(new URL('./viewer.js', import.meta.url), 'utf8')
  .replace(/import \* as THREE from 'three';/, "const THREE = shim.three;")
  .replace(/import \{ OrbitControls \} from 'three\/addons\/controls\/OrbitControls\.js';/, "const { OrbitControls } = shim.oc;")
  .replace(/import \{ t, field \} from '\.\/i18n\.js';/, "const { t, field } = shim.i18n;")
  .replace(/import \{ buildDataSection, buildGallerySection, buildExpertSection \} from '\.\/panels\.js';/, "const { buildDataSection, buildGallerySection, buildExpertSection } = shim.panels;")
  .replace(/import \{ attachScienceFeatures \} from '\.\/science\.js';/, "const attachScienceFeatures = shim.attachScienceFeatures;")
  .replace('export class MoonViewer', 'class MoonViewer');

const mod = { exports: {} };
new vm.Script(src + '\nmodule.exports = { MoonViewer };', { filename: 'viewer.test.js' })
  .runInNewContext({ shim: { three, oc: addons, i18n, panels, attachScienceFeatures: () => {} }, module: mod, exports: mod.exports, document: doc, window: globalThis.window, performance: globalThis.performance, requestAnimationFrame: globalThis.requestAnimationFrame, cancelAnimationFrame: globalThis.cancelAnimationFrame, setTimeout, clearTimeout, assert });

const { MoonViewer } = mod.exports;

const body = {
  lowTexture: 'low.jpg', texture: 'high.jpg',
  internal: { layers: [ { radiusFrac: 0.2, color: 0xffffff }, { radiusFrac: 0.6, color: 0xaaaaaa } ] },
  atlas: [{ name: 'Mare', desc: 'x', lat: 10, lon: 20 }],
  missions: [{ id: 'apollo11', name: 'A11', lat: 0.6, lon: 23, year: 1969, status: 'completed' }]
};

const viewer = new MoonViewer(doc.createElement('div'), body, 'it');
viewer.start();
assert(viewer.running === true, 'running dopo start');

// inietta gli elementi difettosi che in produzione causavano il crash:
viewer.markers.push(undefined);                 // elemento undefined
const broken = new Group();                      // marker senza userData.ring
viewer.markers.push(broken);

frameCb(); frameCb(); frameCb(); // tre frame: prima del fix, il 1° crashava su .scale di undefined

viewer.refreshMarkerVisibility(); // anche qui: markers parziali
viewer.hideDetail();
viewer.stop();
console.log('SMOKE OK — animate() e refreshMarkerVisibility() tollerano marker undefined/senza ring');
