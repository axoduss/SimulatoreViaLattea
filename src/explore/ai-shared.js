// ============================================================
// ESPLORAZIONE DIDATTICA — infrastruttura AI condivisa
// Copia minimale del pattern AI di app.js (nessuna collisione di
// nomi: è un modulo separato, importato solo dalla vista Esplora).
// ============================================================
import { listModels, askProvider } from '../ai-providers.js';
import { Settings } from '../settings.js';

export const AI = {
  get provider() { return Settings.value.llm.provider; },
  get model() { return Settings.value.llm.models[this.provider] || ''; },
  enabled: false,
  checked: false,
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
      this.enabled = false;
    }
    return this.enabled;
  },
  async ask(options) {
    if (!this.enabled) throw new Error('AI_DISABLED');
    const { timeout = 60000, signal = null } = options;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });
    try {
      return await askProvider(this.provider, Settings.value.llm, Settings.keys, {
        ...options,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }
};
