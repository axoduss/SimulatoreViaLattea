// ============================================================
// ESPLORAZIONE DIDATTICA — API pubbliche NASA (senza chiavi)
// images-api.nasa.gov/search?q=...&media_type=image
// Cache in localStorage, timeout, fallback silenzioso ai dati statici.
// ============================================================

const CACHE_PREFIX = 'simulatoreViaLattea:explore:nasaimg:v1:';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 ore
const TIMEOUT_MS = 10000;

function cacheGet(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry || !entry.ts || (Date.now() - entry.ts) > CACHE_TTL_MS) {
      localStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    return entry.data;
  } catch { return null; }
}

function cacheSet(key, data) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ts: Date.now(), data }));
  } catch { /* quota superata: ignora, la cache è best-effort */ }
}

async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// Legge il body con timeout proprio: senza questo, un body lento/pending
// può lasciare la promise appesa all'infinito (e l'indicatore "Carico…" visibile).
function jsonWithTimeout(res, ms = TIMEOUT_MS) {
  return Promise.race([
    res.json(),
    new Promise((_, rej) => setTimeout(() => rej(new Error('body timeout')), ms))
  ]);
}

// Restituisce un array di { title, url, thumb, date } oppure [] in caso di errore.
export async function fetchNasaImages(query, limit = 8) {
  const cacheKey = `${query}:${limit}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;
  try {
    const url = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&media_type=image`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return [];
    const data = await jsonWithTimeout(res);
    const items = (data.collection && data.collection.items) || [];
    const out = [];
    for (const item of items) {
      if (out.length >= limit) break;
      const d = item.data && item.data[0];
      const links = item.links || [];
      const thumb = links.find(l => l.href && (l.rel === 'preview' || /~thumb\.|~small\./.test(l.href))) || links.find(l => l.href && /\.(jpe?g|png)(\?|$)/i.test(l.href));
      if (!d || !thumb) continue;
      out.push({
        title: d.title || '',
        date: (d.date_created || '').slice(0, 10),
        nasaId: d.nasa_id || '',
        thumb: thumb.href,
        url: d.nasa_id ? `https://images.nasa.gov/details/${d.nasa_id}` : 'https://images.nasa.gov'
      });
    }
    if (out.length) cacheSet(cacheKey, out);
    return out;
  } catch {
    return []; // fallback silenzioso: la vista funziona senza galleria
  }
}

export function clearNasaImageCache() {
  try {
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) toRemove.push(k);
    }
    toRemove.forEach(k => localStorage.removeItem(k));
  } catch { /* noop */ }
}
