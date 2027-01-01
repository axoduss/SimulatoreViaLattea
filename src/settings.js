const SETTINGS_KEY = 'simulatoreViaLattea:settings:v1';
const KEYS_KEY = 'simulatoreViaLattea:apiKeys:v1';

export const DEFAULT_SETTINGS = {
  graphics: {
    quality: 'high',
    bloom: true,
    bloomStrength: 1.2,
    asteroids: true,
    orbits: true,
    starfield: true,
  },
  functioning: {
    defaultSpeed: 1,
    tts: false,
    aiNarration: true,
    missionEventDensity: 'normal',
    skillDifficulty: 'normal',
  },
  language: 'it',
  llm: {
    provider: 'ollama',
    ollamaUrl: 'http://localhost:11434',
    openaiBaseUrl: 'https://api.openai.com/v1',
    anthropicBaseUrl: 'https://api.anthropic.com/v1',
    models: {
      ollama: '',
      openai: '',
      anthropic: '',
    },
    rememberKeys: false,
  },
};

function merge(base, extra) {
  if (!extra || typeof extra !== 'object') return structuredClone(base);
  const out = structuredClone(base);
  for (const [key, value] of Object.entries(extra)) {
    if (value && typeof value === 'object' && !Array.isArray(value) && out[key]) {
      out[key] = merge(out[key], value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

export const Settings = {
  value: loadSettings(),
  keys: loadKeys(),
  save() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.value));
    const storage = this.value.llm.rememberKeys ? localStorage : sessionStorage;
    const other = this.value.llm.rememberKeys ? sessionStorage : localStorage;
    storage.setItem(KEYS_KEY, JSON.stringify(this.keys));
    other.removeItem(KEYS_KEY);
  },
  reset() {
    this.value = structuredClone(DEFAULT_SETTINGS);
    this.keys = { openai: '', anthropic: '' };
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(KEYS_KEY);
    sessionStorage.removeItem(KEYS_KEY);
  },
};

function loadSettings() {
  try {
    return merge(DEFAULT_SETTINGS, JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null'));
  } catch {
    return structuredClone(DEFAULT_SETTINGS);
  }
}
function loadKeys() {
  try {
    return {
      openai: '',
      anthropic: '',
      ...JSON.parse(sessionStorage.getItem(KEYS_KEY) || localStorage.getItem(KEYS_KEY) || '{}'),
    };
  } catch {
    return { openai: '', anthropic: '' };
  }
}
