// ============================================================
// ESPLORAZIONE DIDATTICA — ExploreModule
// Overlay fullscreen con viewer 3D dedicato. API pubblica:
//   init()                -> crea il DOM dell'overlay (lazy)
//   open(bodyId)          -> apre la vista per un corpo registrato
//   close()               -> chiude e libera le risorse
//   registerBody(id, mod) -> aggiunge un corpo (1 file dati = 1 corpo)
// Esposto come window.__exploreModule da index.html (script module separato)
// oppure importabile direttamente: import { ExploreModule } from './src/explore/ExploreModule.js'
// ============================================================
import { setExploreLang, getExploreLang } from './i18n.js';
import { Settings } from '../settings.js';
import { MoonViewer } from './viewer.js';
import { buildGallerySection } from './panels.js';

import * as lunaData from './data/luna.js';

export const ExploreModule = {
  bodies: new Map(),
  overlay: null,
  viewer: null,
  openedId: null,

  registerBody(id, dataModule) {
    this.bodies.set(id, dataModule.default || dataModule);
  },

  init() {
    if (this.overlay) return;
    const ov = document.createElement('div');
    ov.id = 'explore-overlay';
    ov.setAttribute('aria-hidden', 'true');
    ov.innerHTML = `
      <div class="ex-header">
        <div class="ex-title" id="explore-title"></div>
        <button class="ex-close" id="explore-close" title="Chiudi (Esc)">×</button>
      </div>
      <div class="ex-body" id="explore-body"></div>
    `;
    document.body.appendChild(ov);
    this.overlay = ov;
    document.getElementById('explore-close').addEventListener('click', () => this.close());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.openedId) this.close();
    });
  },

  open(bodyId) {
    this.init();
    const body = this.bodies.get(bodyId);
    if (!body) {
      console.warn('[Explore] corpo non registrato:', bodyId);
      return;
    }
    // lingua dalle impostazioni del simulatore
    setExploreLang(Settings.value.language || 'it');
    document.getElementById('explore-title').textContent =
      `${body.name[getExploreLang()] || body.name.it} — ${getExploreLang() === 'en' ? 'Educational exploration' : 'Esplorazione didattica'}`;
    this.overlay.classList.add('open');
    this.overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('explore-open'); // pausa il simulatore via CSS (canvas nascosto sotto)

    const host = document.getElementById('explore-body');
    // se era già aperto per un altro corpo, libera prima il viewer precedente
    if (this.viewer) { this.viewer.dispose(); this.viewer = null; }
    host.innerHTML = '';
    this.viewer = new MoonViewer(host, body, getExploreLang());
    this.viewer.start();
    this.openedId = bodyId;

    // galleria NASA asincrona
    buildGallerySection(body).then(card => {
      if (this.openedId === bodyId && this.viewer && this.viewer.sideScroll) {
        const anchor = this.viewer.galleryCard;
        if (anchor && anchor.parentElement) anchor.parentElement.replaceChild(card, anchor);
        this.viewer.galleryCard = card;
      }
    });
  },

  close() {
    if (this.viewer) {
      this.viewer.dispose();
      this.viewer = null;
    }
    this.openedId = null;
    if (this.overlay) {
      this.overlay.classList.remove('open');
      this.overlay.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('explore-open');
  }
};

export default ExploreModule;
