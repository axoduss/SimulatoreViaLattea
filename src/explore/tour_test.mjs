// Test tour a capitoli (science.js): avanza capitolo, chiudi tour, concept map.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

globalThis.requestAnimationFrame = cb => 1;
globalThis.cancelAnimationFrame = () => {};
globalThis.performance = { now: () => Date.now() };
globalThis.window = { innerWidth: 800, innerHeight: 600, addEventListener: () => {}, removeEventListener: () => {} };
globalThis.console = { warn: () => {}, log: () => {}, error: () => {} };

function makeNode(tag) {
  return {
    tag, children: [], style: {}, dataset: {}, _listeners: {},
    classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    appendChild(c){ this.children.push(c); return c; },
    insertBefore(c){ this.children.unshift(c); return c; },
    addEventListener(ev, fn){ (this._listeners[ev] = this._listeners[ev] || []).push(fn); },
    removeEventListener(){},
    querySelectorAll(sel){
      if (sel.startsWith('.')) {
        const cls = sel.slice(1);
        const out = [];
        const walk = n => { if (n.tag && n.classList && n._class && n._class.includes(cls)) out.push(n); (n.children||[]).forEach(walk); };
        walk(this); return out;
      }
      return [];
    },
    set className(v){ this._class = v ? v.split(/\s+/) : []; }, get className(){ return (this._class||[]).join(' '); },
    getBoundingClientRect(){ return { left:0, top:0, width:800, height:600 }; },
    set innerHTML(v){ this._h = v; this.children = []; }, get innerHTML(){ return this._h || ''; },
    set textContent(v){ this._t = v; }, get textContent(){ return this._t || ''; },
    parentElement: null
  };
}
const doc = { createElement: makeNode };
const docListeners = {};
globalThis.document = {
  createElement: makeNode,
  addEventListener: (ev, fn) => { (docListeners[ev] = docListeners[ev] || []).push(fn); },
  removeEventListener: () => {}
};
globalThis.CanvasRenderingContext2D = class {};

const i18n = { t: k => k, field: v => (v && typeof v === 'object') ? (v.it || v.en || '') : v };
const src = readFileSync(new URL('./science.js', import.meta.url), 'utf8')
  .replace(/import \{ t, field \} from '\.\/i18n\.js';/, "const { t, field } = shim.i18n;")
  .replace('export function attachScienceFeatures', 'function attachScienceFeatures');

const mod = { exports: {} };
new vm.Script(src + '\nmodule.exports = { attachScienceFeatures };', { filename: 'science.test.js' })
  .runInNewContext({ shim: { i18n }, module: mod, exports: mod.exports, document: globalThis.document, window: globalThis.window, performance: globalThis.performance, setTimeout, clearTimeout, console: globalThis.console });

const { attachScienceFeatures } = mod.exports;

// mock viewer minimale
function makeViewer() {
  const container = makeNode('div');
  const canvasHost = makeNode('div');
  container.appendChild(canvasHost);
  const sideScroll = makeNode('div');
  const topbar = makeNode('div');
  container.appendChild(topbar);
  const v = {
    container, canvasHost, sideScroll, topbar,
    mode: 'surface', tour: null,
    setModeCalls: [], focusCalls: [],
    setMode(m){ this.setModeCalls.push(m); this.mode = m; },
    focusPlace(p){ this.focusCalls.push(p); }
  };
  // topbar querySelector via container
  container.querySelector = sel => (sel === '.ex-topbar' ? topbar : null);
  return v;
}

const body = {
  atlas: [{ name: { it: 'Mare Imbrium', en: 'Mare Imbrium' }, desc: { it: 'd', en: 'd' }, lat: 32.8, lon: -15.6, kind: 'mare' },
          { name: { it: 'Cratere Tycho', en: 'Tycho crater' }, desc: { it: 'd', en: 'd' }, lat: -43.3, lon: -11.2, kind: 'crater' }],
  missions: [{ id: 'apollo11', name: 'Apollo 11', lat: 0.674, lon: 23.473, year: 1969, status: 'completed' }],
  internal: { layers: [{ color: 0x999999, name: { it: 'Crosta', en: 'Crust' }, desc: { it: 'd', en: 'd' } }] },
  atmosphere: { desc: { it: 'a', en: 'a' } },
  curiosities: [{ it: 'c1', en: 'c1' }]
};

const v = makeViewer();
attachScienceFeatures(v, body);

// il tour a capitoli esiste
assert(typeof v.openChapterTour === 'function', 'openChapterTour esposto');
v.openChapterTour();
assert(v.tour && v.tour.chapters === true, 'tour attivo (rotazione libera in pausa)');
const nSetMode = v.setModeCalls.length;
assert(nSetMode > 0, 'capitolo 1: layer attivati automaticamente');
assert(v.focusCalls.length > 0, 'capitolo 1: camera animata verso il punto di interesse');

// avanza: simula click sul bottone "next" del capitolo
const overlay = v.container.children.find(c => c.tag === 'div' && c._class && c._class.includes('ex-chapter-overlay'));
assert(overlay, 'overlay capitoli presente');
const box = overlay.children[0];
const nav = box.children.find(c => c._class && c._class.includes('ex-tour-nav'));
// il testo del bottone Avanti/Fine è impostato via innerHTML (el(...)) -> _h
const nextBtn = nav.children.find(b => b._h === 'tourNext' || b._t === 'tourNext');
assert(nextBtn, 'bottone Avanti presente');
nextBtn._listeners.click[0]();
const box2 = overlay.children[0];
assert(v.setModeCalls.length > nSetMode, 'capitolo 2: setMode richiamato');
// il passo mostrato è il 2 (testo impostato via innerHTML -> _h)
assert(box2.children.some(c => c._h === 'chapter 2/5' || c._t === 'chapter 2/5'), 'titolo capitolo aggiornato a 2/5');

// indietro
const nav2 = box2.children.find(c => c._class && c._class.includes('ex-tour-nav'));
nav2.children[0]._listeners.click[0]();
const box3 = overlay.children[0];
assert(box3.children.some(c => c._h === 'chapter 1/5' || c._t === 'chapter 1/5'), 'ritorno al capitolo 1');

// chiudi con Esc
docListeners.keydown.forEach(fn => fn({ key: 'Escape' }));
assert(v.tour === null, 'Esc chiude il tour e torna a esplorazione libera');
assert(overlay.style.display === 'none', 'overlay nascosto dopo Esc');

// concept map: nodo selezionabile
const cmOverlay = v.container.children.find(c => c._class && c._class.includes('ex-concept-overlay'));
assert(cmOverlay, 'overlay concept map presente');
const cmMap = cmOverlay.children.find(c => c._class && c._class.includes('ex-concept-map'));
assert(cmMap && cmMap.children.length === 5, '5 nodi concept map');
const node = cmMap.children[0];
node._listeners.click[0]();
const detail = cmOverlay.children.find(c => c._class && c._class.includes('ex-concept-detail'));
assert(detail && detail.children.length > 0, 'scheda dettaglio aggiornata al click sul nodo');

// ricerca: filtra e chiama focusPlace
const searchWrap = v.container.children.find(c => c._class && c._class.includes('ex-search'));
assert(searchWrap, 'ricerca presente');
const input = searchWrap.children[0];
input.value = 'tycho';
input._listeners.input[0]();
const resBox = searchWrap.children[1];
assert(resBox.style.display === 'block', 'risultati visibili');
assert(resBox.children.length === 1, 'un risultato per "tycho"');

console.log('TOUR TEST OK — capitoli, chiudibili con Esc, concept map, ricerca');
