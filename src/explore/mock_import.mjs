// Risolutore di modulo: fornisce i mock a viewer.js senza toccare il sorgente
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const three = (await import('./smoke_test.mjs')) && null; // non usato direttamente
export async function loadViewer(threeMock, addonsMock, i18nMock, panelsMock) {
  const src = readFileSync(new URL('./viewer.js', import.meta.url), 'utf8');
  const mod = { exports: {} };
  const requireShim = {
    three: threeMock,
    'three/addons/controls/OrbitControls.js': addonsMock,
    './i18n.js': i18nMock,
    './panels.js': panelsMock
  };
  const wrapped = src
    .replace(/import \* as THREE from 'three';/, "const THREE = shim.three;")
    .replace(/import \{ OrbitControls \} from 'three\/addons\/controls\/OrbitControls.js';/, "const { OrbitControls } = shim['three/addons/controls/OrbitControls.js'];")
    .replace(/import \{ t, field \} from '\.\/i18n\.js';/, "const { t, field } = shim['./i18n.js'];")
    .replace(/import \{ buildDataSection, buildGallerySection, buildExpertSection \} from '\.\/panels\.js';/, "const { buildDataSection, buildGallerySection, buildExpertSection } = shim['./panels.js'];")
    + '\nmodule.exports = { MoonViewer };';
  const fn = new Function('shim', 'module', 'exports', wrapped);
  fn(requireShim, mod, mod.exports);
  return mod.exports;
}
