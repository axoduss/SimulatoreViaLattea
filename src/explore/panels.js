// ============================================================
// ESPLORAZIONE DIDATTICA — pannelli dati (fisica, atlante, missioni,
// curiosità, galleria NASA, esperto LLM, quiz)
// ============================================================
import { t, field } from './i18n.js';
import { fetchNasaImages } from './api.js';
import { AI } from './ai-shared.js';

// ---------- Formattazione ----------
const fmt = (n, dec = 0, lang) =>
  Number(n).toLocaleString(lang === 'en' ? 'en-US' : 'it-IT', { maximumFractionDigits: dec });

export function physicsRows(physics, lang) {
  const L = lang === 'en' ? 'en' : 'it';
  const rows = [];
  rows.push([t('radius'), `${fmt(physics.radiusKm, 1)} ${t('km')}`]);
  rows.push([t('diameter'), `${fmt(physics.radiusKm * 2, 1)} ${t('km')}`]);
  rows.push([t('mass'), `${physics.massKg.toExponential(3).replace('e+', '×10^')} ${t('kg')}`]);
  rows.push([t('density'), physics.densityGcm3 ? `${fmt(physics.densityGcm3, 3)} ${t('gPerCm3')}` : '—']);
  rows.push([t('gravity'), `${fmt(physics.gravity, 2)} ${t('mPerS2')}`]);
  rows.push([t('temperature'), `${physics.tempMin} … +${physics.tempMax} ${t('celsius')}`]);
  rows.push([t('distance'), `${fmt(physics.distanceKm, 0, lang)} ${t('km')}`]);
  rows.push([t('orbitPeriod'), `${fmt(physics.orbitalPeriodDays, 2)} ${t('days')}`]);
  rows.push([t('rotationPeriod'), physics.rotationPeriodDays ? `${fmt(physics.rotationPeriodDays, 2)} ${t('days')}` : '—']);
  rows.push([t('orbitInclination'), physics.orbitInclinationDeg ? `${fmt(physics.orbitInclinationDeg, 2)}°` : '—']);
  rows.push([t('lunarDay'), `${fmt(physics.dayLengthHours, 1)} ${t('hours')}`]);
  rows.push([t('escapeVel'), `${fmt(physics.escapeVel ?? physics.escapeVelocity, 2)} ${t('kmPerS')}`]);
  return rows;
}

function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html != null) node.innerHTML = html;
  return node;
}

// ---------- Contenuto pannello laterale ----------
export function buildDataSection(body, lang) {
  const wrap = el('div', 'ex-data');

  const title = el('h2', 'ex-section-title', field(body.name));
  wrap.appendChild(title);

  // Fisica
  const physCard = el('div', 'ex-card');
  physCard.appendChild(el('h3', 'ex-card-title', t('physics')));
  const table = el('div', 'ex-data-table');
  physicsRows(body.physics, lang).forEach(([k, v]) => {
    table.appendChild(el('div', 'ex-data-row', `<span class="ex-data-k">${k}</span><span class="ex-data-v">${v}</span>`));
  });
  physCard.appendChild(table);
  wrap.appendChild(physCard);

  // Atmosfera
  if (body.atmosphere) {
    const atmo = el('div', 'ex-card');
    atmo.appendChild(el('h3', 'ex-card-title', t('atmosphere')));
    atmo.appendChild(el('p', 'ex-card-text', field(body.atmosphere.desc)));
    wrap.appendChild(atmo);
  }

  // Struttura interna (testo per strato)
  if (body.internal && body.internal.layers) {
    const card = el('div', 'ex-card');
    card.appendChild(el('h3', 'ex-card-title', t('internalStructure')));
    body.internal.layers.forEach(layer => {
      card.appendChild(el('p', 'ex-layer-text',
        `<b style="color:#${layer.color.toString(16).padStart(6, '0')}">${field(layer.name)}</b> — ${field(layer.desc)}`));
    });
    wrap.appendChild(card);
  }

  // Curiosità
  if (body.curiosities && body.curiosities.length) {
    const card = el('div', 'ex-card');
    card.appendChild(el('h3', 'ex-card-title', t('curiosities')));
    const ul = el('ul', 'ex-curiosities');
    body.curiosities.forEach(c => ul.appendChild(el('li', '', field(c))));
    card.appendChild(ul);
    wrap.appendChild(card);
  }

  // Missioni (timeline visiva + elenco completo nel pannello)
  if (body.missions && body.missions.length) {
    const card = el('div', 'ex-card');
    card.appendChild(el('h3', 'ex-card-title', t('missionsList')));
    const sorted = body.missions.slice().sort((a, b) => a.year - b.year);
    // timeline visiva: tacche sul filo dal primo all'ultimo anno
    const years = sorted.map(m => m.year);
    const y0 = Math.min(...years), y1 = Math.max(...years);
    const span = Math.max(y1 - y0, 1);
    const tl = el('div', 'ex-timeline');
    const line = el('div', 'ex-timeline-line');
    sorted.forEach(m => {
      const dot = el('div', 'ex-timeline-dot' + (m.status === 'future' ? ' future' : ''));
      dot.style.left = `${((m.year - y0) / span) * 100}%`;
      dot.title = `${m.name} (${m.year})`;
      tl.appendChild(dot);
    });
    tl.appendChild(line);
    const labels = el('div', 'ex-timeline-labels');
    labels.appendChild(el('span', '', String(y0)));
    labels.appendChild(el('span', '', String(y1)));
    tl.appendChild(labels);
    card.appendChild(tl);
    sorted.forEach(m => {
      const row = el('div', 'ex-mission-row' + (m.status === 'future' ? ' future' : ''));
      row.innerHTML = `<span class="ex-mission-year">${m.year}</span> <b>${m.name}</b>${m.status === 'future' ? ` <span class="ex-mission-badge">${lang === 'en' ? 'planned' : 'programmata'}</span>` : ''} — ${field(m.note)}`;
      if (m.source) {
        const a = el('a', 'ex-source-link', ' ↗');
        a.href = m.source; a.target = '_blank'; a.rel = 'noopener';
        row.appendChild(a);
      }
      card.appendChild(row);
    });
    wrap.appendChild(card);
  }

  // Fonti
  if (body.sources && body.sources.length) {
    const card = el('div', 'ex-card ex-sources-card');
    card.appendChild(el('h3', 'ex-card-title', t('sources')));
    const ul = el('ul', 'ex-sources');
    body.sources.forEach(s => {
      const li = el('li');
      const a = el('a', 'ex-source-link', s.label);
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener';
      li.appendChild(a);
      ul.appendChild(li);
    });
    card.appendChild(ul);
    wrap.appendChild(card);
  }

  return wrap;
}

// ---------- Galleria NASA ----------
export async function buildGallerySection(body) {
  const card = el('div', 'ex-card ex-gallery-card');
  card.appendChild(el('h3', 'ex-card-title', t('gallery')));
  const grid = el('div', 'ex-gallery-grid', t('galleryLoading'));
  card.appendChild(grid);
  let images = [];
  try {
    images = await Promise.race([
      fetchNasaImages(field(body.name) + ' moon', 8),
      new Promise(resolve => setTimeout(() => resolve([]), 12000)) // rete lenta: non restare in caricamento
    ]);
  } catch { images = []; }
  grid.innerHTML = '';
  if (!images.length) {
    grid.textContent = t('galleryEmpty');
    grid.classList.add('ex-gallery-empty');
    return card;
  }
  images.forEach(img => {
    const a = el('a', 'ex-gallery-item');
    a.href = img.url; a.target = '_blank'; a.rel = 'noopener';
    const im = el('img');
    im.loading = 'lazy';
    im.src = img.thumb;
    im.alt = img.title;
    a.appendChild(im);
    a.title = `${img.title}${img.date ? ' (' + img.date + ')' : ''}`;
    grid.appendChild(a);
  });
  return card;
}

// ---------- Esperto LLM + Quiz ----------
export function buildExpertSection(body, lang) {
  const card = el('div', 'ex-card ex-expert-card');
  card.appendChild(el('h3', 'ex-card-title', t('askExpert')));

  const out = el('div', 'ex-expert-out');
  const row = el('div', 'ex-expert-row');
  const input = el('input', 'ex-expert-input');
  input.type = 'text';
  input.placeholder = t('askPlaceholder');
  const send = el('button', 'ex-expert-btn', t('send'));
  const quiz = el('button', 'ex-expert-btn ex-quiz-btn', '🎯 ' + t('quiz'));
  row.appendChild(input);
  row.appendChild(send);
  row.appendChild(quiz);
  card.appendChild(row);
  card.appendChild(out);

  const langName = lang === 'en' ? 'English' : 'Italiano';
  const context = buildContext(body, lang);

  async function run(prompt, opts = {}) {
    if (!AI.enabled) {
      out.className = 'ex-expert-out ex-expert-warn';
      out.textContent = t('providerMissing');
      return;
    }
    out.className = 'ex-expert-out ex-expert-busy';
    out.textContent = opts.streaming ? '' : t('thinking');
    try {
      if (opts.streaming) {
        await AI.ask({
          prompt,
          system: context,
          stream: true,
          timeout: 120000,
          onChunk: (_piece, full) => { out.textContent = full; }
        });
      } else {
        const res = await AI.ask({ prompt, system: context, json: true, timeout: 120000 });
        renderQuiz(res, out, lang);
      }
      out.className = 'ex-expert-out';
    } catch (e) {
      out.className = 'ex-expert-out ex-expert-warn';
      out.textContent = (e && e.message === 'AI_DISABLED')
        ? t('providerMissing')
        : (lang === 'en' ? 'The expert is unavailable right now.' : 'L\u2019esperto non è raggiungibile al momento.');
    }
  }

  send.addEventListener('click', () => {
    const q = input.value.trim();
    if (!q) return;
    input.value = '';
    run(`${langName === 'English' ? 'Answer in English.' : 'Rispondi in italiano.'} Domanda: ${q}`, { streaming: true });
  });
  input.addEventListener('keydown', ev => { if (ev.key === 'Enter') send.click(); });

  quiz.addEventListener('click', () => {
    run(`Crea un quiz di 3 domande a scelta multipla (3 opzioni ciascuna) sul corpo celeste, di difficoltà crescente.
Rispondi SOLO con JSON valido nel formato:
{"questions":[{"q":"testo domanda","options":["a","b","c"],"answer":0,"explain":"spiegazione breve"}]}
answer è l'indice 0-2 della risposta corretta. ${langName === 'English' ? 'Write everything in English.' : 'Scrivi tutto in italiano.'}`,
      { streaming: false });
  });

  return card;
}

function buildContext(body, lang) {
  const p = body.physics;
  const missionLines = (body.missions || []).slice(0, 10).map(m => `${m.name} (${m.year})`).join('; ');
  const atlasLines = (body.atlas || []).map(a => field(a.name)).join('; ');
  const it = lang !== 'en';
  return (it
    ? `Sei una guida esperta di astronomia in un simulatore 3D del Sistema Solare. Rispondi in modo chiaro, didattico e conciso (max 150 parole), in italiano.
Corpo celeste: ${field(body.name)}.
Dati: raggio ${p.radiusKm} km, massa ${p.massKg} kg, gravità ${p.gravity} m/s², temperatura ${p.tempMin}…+${p.tempMax} °C, distanza dalla Terra ${p.distanceKm} km, periodo orbitale ${p.orbitalPeriodDays} giorni.
Struttura interna: ${body.internal.layers.map(l => field(l.name)).join(', ')}.
Missioni: ${missionLines}.
Luoghi notevoli: ${atlasLines}.`
    : `You are an expert astronomy guide in a 3D Solar System simulator. Answer clearly, didactically and concisely (max 150 words), in English.
Celestial body: ${field(body.name)}.
Data: radius ${p.radiusKm} km, mass ${p.massKg} kg, gravity ${p.gravity} m/s², temperature ${p.tempMin}…+${p.tempMax} °C, Earth distance ${p.distanceKm} km, orbital period ${p.orbitalPeriodDays} days.
Internal structure: ${body.internal.layers.map(l => field(l.name)).join(', ')}.
Missions: ${missionLines}.
Notable places: ${atlasLines}.`);
}

function renderQuiz(data, out, lang) {
  out.className = 'ex-expert-out';
  out.innerHTML = '';
  const questions = (data && data.questions) || [];
  if (!questions.length) {
    out.textContent = lang === 'en' ? 'Quiz unavailable, try again.' : 'Quiz non disponibile, riprova.';
    return;
  }
  let score = 0, answered = 0;
  questions.forEach((q, qi) => {
    const box = el('div', 'ex-quiz-q');
    box.appendChild(el('div', 'ex-quiz-question', `${qi + 1}. ${q.q}`));
    (q.options || []).forEach((opt, oi) => {
      const b = el('button', 'ex-quiz-option', opt);
      b.addEventListener('click', () => {
        if (box.dataset.done) return;
        box.dataset.done = '1';
        answered++;
        const correct = oi === q.answer;
        if (correct) score++;
        b.classList.add(correct ? 'correct' : 'wrong');
        box.querySelectorAll('.ex-quiz-option').forEach((ob, oj) => {
          if (oj === q.answer) ob.classList.add('correct');
          ob.disabled = true;
        });
        if (q.explain) box.appendChild(el('div', 'ex-quiz-explain', (correct ? '✓ ' : '✗ ') + q.explain));
        if (answered === questions.length) {
          out.appendChild(el('div', 'ex-quiz-score',
            (lang === 'en' ? `Result: ${score}/${questions.length}` : `Risultato: ${score}/${questions.length}`)));
        }
      });
      box.appendChild(b);
    });
    out.appendChild(box);
  });
}
