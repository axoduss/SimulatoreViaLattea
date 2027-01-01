// ============================================================
// ESPLORAZIONE DIDATTICA — funzioni avanzate v2 (esibizione scientifica)
// Agganciate al MoonViewer esistente: tour a capitoli, vista
// "true color vs mappa", mappa concettuale a nodi, sidebar accordion,
// ricerca in alto, caption sotto il globo. Non tocca le funzioni v1
// (marker, atlante, missioni, quiz, galleria).
// ============================================================
import { t, field } from './i18n.js';

function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html != null) node.innerHTML = html;
  return node;
}

// Capitoli del tour guidato. Ogni capitolo: titolo it/en, paragrafo it/en,
// lat/lon del punto di interesse (camera/moonGroup), layer da attivare.
function buildChapters(body) {
  const intro = field({
    it: 'La Luna è l\u2019unico satellite naturale della Terra, a 384 400 km: un mondo di rocce e polvere senz\u2019atmosfera, che ruota su sé stessa in 27,3 giorni mostrandoci sempre la stessa faccia.',
    en: 'The Moon is Earth\u2019s only natural satellite, 384 400 km away: a world of rock and dust with no atmosphere, rotating on itself in 27.3 days and always showing us the same face.'
  });
  const geology = field({
    it: 'La superficie è coperta di regolite e divisa in "mari" (pianure basaltiche scure) e terre alte chiare. I crateri da impatto, come Tycho e Copernico, si conservano per miliardi di anni perché non c\u2019è vento né acqua a cancellarli.',
    en: 'The surface is covered in regolith and divided into "maria" (dark basaltic plains) and bright highlands. Impact craters like Tycho and Copernicus survive for billions of years because there is no wind or water to erase them.'
  });
  const internal = field({
    it: 'Dentro: una crosta spessa 30–50 km, un mantello di silicati e un nucleo piccolo (300–330 km di raggio), in parte fuso. I dati GRAIL e i sismometri di Apollo hanno ricostruito questa struttura.',
    en: 'Inside: a 30–50 km crust, a silicate mantle and a small core (300–330 km radius), partly molten. GRAIL data and Apollo seismometers reconstructed this structure.'
  });
  const missions = field({
    it: 'Da Luna 2 (1959) ad Apollo 11 (1969), primo allunaggio umano a Mare Tranquillitatis, fino a Chandrayaan-3 (2023) al polo sud: la Luna resta il bersaglio principale dell\u2019esplorazione, con il programma Artemis.',
    en: 'From Luna 2 (1959) to Apollo 11 (1969), the first human landing in Mare Tranquillitatis, to Chandrayaan-3 (2023) at the south pole: the Moon remains the main target of exploration, with the Artemis program.'
  });
  const curios = (body.curiosities && body.curiosities[0] && field(body.curiosities[0])) ||
    field({ it: 'La Luna si allontana dalla Terra di circa 3,8 cm all\u2019anno.', en: 'The Moon drifts away from Earth by about 3.8 cm per year.' });
  return [
    { key: 'intro', title: t('chapterIntro'), text: intro, lat: 10, lon: 20, mode: 'surface' },
    { key: 'geology', title: t('chapterGeology'), text: geology,
      lat: (body.atlas && body.atlas[0] && body.atlas[0].lat) || -43, lon: (body.atlas && body.atlas[0] && body.atlas[0].lon) || -11, mode: 'surface' },
    { key: 'internal', title: t('chapterInternal'), text: internal, lat: 0, lon: 0, mode: 'internal' },
    { key: 'missions', title: t('chapterMissions'), text: missions, lat: 0.674, lon: 23.473, mode: 'missions' },
    { key: 'curiosities', title: t('chapterCuriosities'), text: curios, lat: -89.5, lon: 0, mode: 'surface' }
  ];
}

// Colormap procedurale: canvas equirettangolare (1024×512) che campiona
// lat/lon su mari e terre alte (dal file dati, se presente) con gradiente d'albedo.
function buildMapCanvas(body) {
  const W = 1024, H = 512;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  // base: gradiente verticale terra alta chiara
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#b9b9b0');
  g.addColorStop(0.5, '#cfcfc6');
  g.addColorStop(1, '#b9b9b0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // texture noise leggera (grani di regolite)
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * W, y = Math.random() * H;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }
  // mari dal file dati: cerchi scuri alla posizione lat/lon proiettata
  const places = (body.atlas || []).filter(p => (p.kind || '').includes('mare') || (field(p.name) || '').toLowerCase().includes('mare'));
  places.forEach(p => {
    const x = ((p.lon + 180) / 360) * W;
    const y = ((90 - p.lat) / 180) * H;
    const rad = 40 + Math.random() * 30;
    const rg = ctx.createRadialGradient(x, y, 4, x, y, rad);
    rg.addColorStop(0, 'rgba(48,52,60,0.9)');
    rg.addColorStop(1, 'rgba(48,52,60,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
  });
  // griglia meridiani/paralleli (res da mappa)
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * W;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * H;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  return cv;
}

// Nodi della mappa concettuale (catena di concetti correlati).
function conceptNodes(body) {
  const node = (id, label, desc, data, rel) => ({ id, label, desc, data, rel });
  const internal = (body.internal && body.internal.layers) || [];
  const layerTxt = internal.map(l => `<b>${field(l.name)}</b> — ${field(l.desc)}`).join('<br>');
  const missions = (body.missions || []).slice(0, 4).map(m => `${m.name} (${m.year})`).join(', ');
  const atlasPlaces = (body.atlas || []).slice(0, 3).map(a => field(a.name)).join(', ');
  return [
    node('regolite', 'Regolite',
      field({ it: 'Strato di polvere e framenti rocciosi spesso diversi metri, prodotto da miliardi di anni di impatti di micrometeoriti. È ciò che gli astronauti hanno calpestato, e lascia impronte perfette perché non c\u2019è vento a cancellarle.',
        en: 'A layer of dust and rock fragments several metres thick, produced by billions of years of micrometeorite impacts. It is what astronauts walked on, and it keeps footprints intact because there is no wind to erase them.' }),
      field({ it: 'Spessore: fino a ~15 m nei mari. Fonte: NASA Science.', en: 'Thickness: up to ~15 m in the maria. Source: NASA Science.' }), ['mari', 'missioni']),
    node('mari', field({ it: 'Mari lunari', en: 'Lunar maria' }),
      field({ it: 'Grandi pianure scure di basalto solidificato, formate da lava che ha riempito i bacini da impatto 3–4 miliardi di anni fa. Coprono circa il 16% della superficie, quasi tutta sul lato visibile.',
        en: 'Large dark plains of solidified basalt, formed by lava flooding impact basins 3–4 billion years ago. They cover about 16% of the surface, almost all on the near side.' }),
      atlasPlaces ? field({ it: 'Esempi notevoli: ', en: 'Notable examples: ' }) + atlasPlaces : '', ['regolite', 'struttura', 'missioni']),
    node('crateri', field({ it: 'Crateri', en: 'Craters' }),
      field({ it: 'Fossili di impatto che si conservano indefinitamente in assenza di erosione. Tycho (85 km) ha raggi visibili fino a 1500 km; Copernico (93 km) è il "monarca" dei crateri del lato visibile.',
        en: 'Impact fossils preserved indefinitely without erosion. Tycho (85 km) has rays visible up to 1500 km; Copernicus (93 km) is the "monarch" of near-side craters.' }),
      '', ['regolite', 'mari']),
    node('struttura', field({ it: 'Struttura interna', en: 'Internal structure' }), layerTxt,
      field({ it: 'Dati: GRAIL (2011–2012) e sismometri Apollo.', en: 'Data: GRAIL (2011–2012) and Apollo seismometers.' }), ['mari', 'missioni']),
    node('missioni', field({ it: 'Missioni', en: 'Missions' }),
      field({ it: 'Da Luna 2 (1959, primo impatto) e Apollo 11 (1969, primo allunaggio umano) a Chandrayaan-3 (2023, primo allunaggio al polo sud): oltre 140 missioni in 65 anni.',
        en: 'From Luna 2 (1959, first impact) and Apollo 11 (1969, first human landing) to Chandrayaan-3 (2023, first south-pole landing): over 140 missions in 65 years.' }),
      missions ? field({ it: 'Tappe principali: ', en: 'Main milestones: ' }) + missions : '', ['mari', 'struttura'])
  ];
}

export function attachScienceFeatures(viewer, body) {
  const c = viewer.container;
  const host = viewer.canvasHost;

  // ---------- caption sotto il globo ----------
  const caption = el('div', 'ex-caption', t('viewCaption'));
  c.appendChild(caption);

  // ---------- toggle vista true color / mappa ----------
  const viewToggle = el('div', 'ex-view-toggle');
  const btnTrue = el('button', 'ex-toggle-btn active', t('trueColor'));
  const btnMap = el('button', 'ex-toggle-btn', t('mapView'));
  btnTrue.dataset.view = 'true';
  btnMap.dataset.view = 'map';
  viewToggle.appendChild(btnTrue); viewToggle.appendChild(btnMap);
  c.appendChild(viewToggle);

  let mapTexture = null;
  function setView(view) {
    viewToggle.querySelectorAll('.ex-toggle-btn').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    try {
      viewer.setSurfaceView(view, () => {
        // lazy: crea la texture dalla colormap una sola volta
        if (!mapTexture) mapTexture = viewer.makeCanvasTexture(buildMapCanvas(body));
        return mapTexture;
      });
    } catch (e) { console.warn('[Explore] vista mappa: errore', e); }
  }
  btnTrue.addEventListener('click', () => setView('true'));
  btnMap.addEventListener('click', () => setView('map'));

  // ---------- ricerca in alto ----------
  const searchWrap = el('div', 'ex-search');
  const searchInput = el('input', 'ex-search-input');
  searchInput.type = 'text';
  searchInput.placeholder = t('searchPlaceholder');
  const results = el('div', 'ex-search-results');
  results.style.display = 'none';
  searchWrap.appendChild(searchInput);
  searchWrap.appendChild(results);
  c.appendChild(searchWrap);

  const searchable = [
    ...(body.atlas || []).map(p => ({ kind: 'place', label: field(p.name), data: p })),
    ...(body.missions || []).map(m => ({ kind: 'mission', label: m.name, data: m }))
  ];
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (q.length < 2) { results.style.display = 'none'; return; }
    const hits = searchable.filter(s => s.label.toLowerCase().includes(q)).slice(0, 6);
    results.innerHTML = '';
    if (!hits.length) {
      results.appendChild(el('div', 'ex-search-row ex-search-none', t('noResults')));
    }
    hits.forEach(h => {
      const row = el('button', 'ex-search-row', h.label);
      row.addEventListener('click', () => {
        results.style.display = 'none';
        searchInput.value = '';
        if (h.kind === 'place') viewer.focusPlace(h.data);
        else viewer.focusPlace({ lat: h.data.lat, lon: h.data.lon });
        viewer.setMode(h.kind === 'mission' ? 'missions' : 'surface');
      });
      results.appendChild(row);
    });
    results.style.display = 'block';
  });

  // ---------- sidebar accordion (atmosfera / struttura / storia + layer + suggerimenti) ----------
  const scroll = viewer.sideScroll;
  const accordion = el('div', 'ex-accordion');

  function accordionSection(titleKey, buildContent) {
    const sec = el('div', 'ex-acc-section');
    const head = el('button', 'ex-acc-head', `<span class="ex-acc-chevron">▸</span> ${t(titleKey)}`);
    const bodyBox = el('div', 'ex-acc-body');
    bodyBox.style.display = 'none';
    head.addEventListener('click', () => {
      const open = bodyBox.style.display === 'none';
      bodyBox.style.display = open ? 'block' : 'none';
      head.classList.toggle('open', open);
      head.querySelector('.ex-acc-chevron').textContent = open ? '▾' : '▸';
    });
    buildContent(bodyBox);
    sec.appendChild(head); sec.appendChild(bodyBox);
    return sec;
  }

  if (body.atmosphere) {
    accordion.appendChild(accordionSection('atmosphere', box => {
      box.appendChild(el('p', 'ex-card-text', field(body.atmosphere.desc)));
    }));
  }
  if (body.internal) {
    accordion.appendChild(accordionSection('internalStructure', box => {
      const row = el('div', 'ex-acc-layer-row');
      const sw = el('button', 'ex-layer-switch', t('layerToggles') + ': ' + t('internal'));
      sw.addEventListener('click', () => viewer.setMode(viewer.mode === 'internal' ? 'surface' : 'internal'));
      row.appendChild(sw);
      box.appendChild(row);
      body.internal.layers.forEach(l => {
        box.appendChild(el('p', 'ex-layer-text',
          `<b style="color:#${l.color.toString(16).padStart(6, '0')}">${field(l.name)}</b> — ${field(l.desc)}`));
      });
    }));
  }
  if (body.missions) {
    accordion.appendChild(accordionSection('missionsList', box => {
      body.missions.slice().sort((a, b) => a.year - b.year).forEach(m => {
        box.appendChild(el('div', 'ex-mission-row',
          `<span class="ex-mission-year">${m.year}</span> <b>${m.name}</b>`));
      });
    }));
  }
  accordion.appendChild(accordionSection('suggestions', box => {
    box.appendChild(el('p', 'ex-card-text', t('suggestionsText')));
  }));
  scroll.insertBefore(accordion, scroll.firstChild);

  // ---------- tour a capitoli ----------
  const chapters = buildChapters(body);
  const tourOverlay = el('div', 'ex-chapter-overlay');
  tourOverlay.style.display = 'none';
  c.appendChild(tourOverlay);

  let chapterIdx = 0;
  function renderChapter() {
    const ch = chapters[chapterIdx];
    tourOverlay.innerHTML = '';
    const box = el('div', 'ex-chapter-box');
    box.appendChild(el('div', 'ex-tour-step', `${t('chapter')} ${chapterIdx + 1}/${chapters.length}`));
    box.appendChild(el('h3', 'ex-chapter-title', ch.title));
    box.appendChild(el('p', 'ex-chapter-text', ch.text));

    // timeline/scrubber
    const tl = el('div', 'ex-chapter-timeline');
    chapters.forEach((_, i) => {
      const dot = el('button', 'ex-chapter-dot' + (i <= chapterIdx ? ' done' : '') + (i === chapterIdx ? ' current' : ''));
      dot.addEventListener('click', () => { chapterIdx = i; renderChapter(); });
      tl.appendChild(dot);
    });
    box.appendChild(tl);

    const nav = el('div', 'ex-tour-nav');
    const prev = el('button', 'ex-tour-btn', t('tourPrev'));
    prev.disabled = chapterIdx === 0;
    prev.addEventListener('click', () => { if (chapterIdx > 0) { chapterIdx--; renderChapter(); } });
    const next = el('button', 'ex-tour-btn', chapterIdx === chapters.length - 1 ? t('backToExplore') : t('tourNext'));
    next.addEventListener('click', () => {
      if (chapterIdx === chapters.length - 1) closeChapterTour();
      else { chapterIdx++; renderChapter(); }
    });
    const exit = el('button', 'ex-tour-btn ex-tour-exit', '×');
    exit.addEventListener('click', closeChapterTour);
    nav.appendChild(prev); nav.appendChild(next); nav.appendChild(exit);
    box.appendChild(nav);
    tourOverlay.appendChild(box);

    // camera e layer: il capitolo guida la vista
    try {
      viewer.setMode(ch.mode);
      viewer.focusPlace({ lat: ch.lat, lon: ch.lon });
    } catch (e) { console.warn('[Explore] animazione capitolo:', e); }
  }
  function openChapterTour() {
    chapterIdx = 0;
    tourOverlay.style.display = 'block';
    viewer.tour = { stops: chapters, idx: 0, chapters: true }; // pausa la rotazione libera
    renderChapter();
  }
  function closeChapterTour() {
    tourOverlay.style.display = 'none';
    tourOverlay.innerHTML = '';
    viewer.tour = null;
    viewer.setMode('surface');
  }
  viewer.openChapterTour = openChapterTour;
  viewer.closeChapterTour = closeChapterTour;

  const chapterBtn = el('button', 'ex-tour-btn ex-chapter-btn', '🧭 ' + t('chapterTour'));
  chapterBtn.addEventListener('click', () => (tourOverlay.style.display === 'none' ? openChapterTour() : closeChapterTour()));
  const topbar = c.querySelector('.ex-topbar');
  if (topbar) topbar.insertBefore(chapterBtn, topbar.firstChild);

  // Esc chiude il tour a capitoli
  viewer._onKeyDownScience = (e) => {
    if (e.key === 'Escape' && tourOverlay.style.display !== 'none') closeChapterTour();
  };
  document.addEventListener('keydown', viewer._onKeyDownScience);

  // ---------- mappa concettuale (vista alternativa a card) ----------
  const cmOverlay = el('div', 'ex-concept-overlay');
  cmOverlay.style.display = 'none';
  const cmDetail = el('div', 'ex-concept-detail');
  function showConcept(n) {
    cmDetail.innerHTML = '';
    cmDetail.appendChild(el('h4', 'ex-detail-title', n.label));
    cmDetail.appendChild(el('p', 'ex-detail-body', n.desc));
    if (n.data) cmDetail.appendChild(el('p', 'ex-detail-body ex-concept-data', n.data));
    if (n.rel && n.rel.length) {
      cmDetail.appendChild(el('p', 'ex-concept-related',
        `<span class="ex-detail-meta">${t('conceptRelated')}:</span> ${n.rel.join(', ')}`));
    }
  }
  const cmWrap = el('div', 'ex-concept-map');
  const nodes = conceptNodes(body);
  nodes.forEach(n => {
    const card = el('button', 'ex-concept-node', n.label);
    card.addEventListener('click', () => {
      cmWrap.querySelectorAll('.ex-concept-node').forEach(x => x.classList.remove('selected'));
      card.classList.add('selected');
      showConcept(n);
    });
    cmWrap.appendChild(card);
  });
  cmOverlay.appendChild(el('h4', 'ex-concept-title', `${t('conceptMap')} — ${t('conceptMapIntro')}`));
  cmOverlay.appendChild(cmWrap);
  cmOverlay.appendChild(cmDetail);
  const cmClose = el('button', 'ex-tour-btn ex-tour-exit ex-concept-close', '×');
  cmClose.addEventListener('click', () => {
    cmOverlay.style.display = 'none';
    viewer.setMode('surface');
  });
  cmOverlay.appendChild(cmClose);
  c.appendChild(cmOverlay);

  const cmBtn = el('button', 'ex-tour-btn', '🕸 ' + t('conceptMap'));
  cmBtn.addEventListener('click', () => {
    cmOverlay.style.display = cmOverlay.style.display === 'none' ? 'block' : 'none';
    if (cmOverlay.style.display === 'block') viewer.tour = { stops: [], idx: 0, chapters: true };
    else viewer.tour = null;
  });
  if (topbar) topbar.appendChild(cmBtn);

  viewer._scienceDispose = () => {
    document.removeEventListener('keydown', viewer._onKeyDownScience);
    viewer._onKeyDownScience = null;
  };
}
