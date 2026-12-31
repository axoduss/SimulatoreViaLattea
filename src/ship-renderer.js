import * as THREE from 'three';

/* =============================================================================
 * ship-renderer.js — versione ad altissimo dettaglio
 * Interfaccia invariata:
 *   createShip()              -> THREE.Group 'MissionShip'
 *       userData = { flames, habitatRing, beacon, exterior, cockpit }
 *   createTrajectoryLine(pts) -> THREE.Line 'MissionTrajectory'
 * Solo three.js: tutte le texture sono procedurali (canvas).
 * Asse Z = longitudinale (prua +Z, motori -Z), X = larghezza, Y = altezza.
 * ============================================================================= */

const TAU = Math.PI * 2;
const HAS_DOM = typeof document !== 'undefined';
const UP = new THREE.Vector3(0, 1, 0);
const v = (x, y, z) => new THREE.Vector3(x, y, z);

/* ----------------------------------------------------------------------------
 * Utilità generiche
 * -------------------------------------------------------------------------- */

// PRNG deterministico (mulberry32): la nave è identica a ogni avvio
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(width, height, draw, { srgb = true, repeat = null } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.anisotropy = 4;
  return tex;
}

function cloneTexture(tex, rx, ry) {
  if (!tex) return null;
  const t = tex.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}

// Lathe con asse lungo Z (profilo espresso come [raggio, z], z crescente)
function latheZ(profile, segments = 48) {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), segments);
  g.rotateX(Math.PI / 2);
  return g;
}

// Box con spigoli arrotondati (ExtrudeGeometry + bevel), centrato
function roundedBoxGeometry(w, h, d, r = 0.02) {
  const b = Math.min(r, w / 4, h / 4, d / 4);
  const sw = w - 2 * b;
  const sh = h - 2 * b;
  const cr = Math.min(b, sw / 2, sh / 2);
  const x0 = -sw / 2;
  const y0 = -sh / 2;
  const s = new THREE.Shape();
  s.moveTo(x0 + cr, y0);
  s.lineTo(x0 + sw - cr, y0);
  s.quadraticCurveTo(x0 + sw, y0, x0 + sw, y0 + cr);
  s.lineTo(x0 + sw, y0 + sh - cr);
  s.quadraticCurveTo(x0 + sw, y0 + sh, x0 + sw - cr, y0 + sh);
  s.lineTo(x0 + cr, y0 + sh);
  s.quadraticCurveTo(x0, y0 + sh, x0, y0 + sh - cr);
  s.lineTo(x0, y0 + cr);
  s.quadraticCurveTo(x0, y0, x0 + cr, y0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(d - 2 * b, 0.001),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
    curveSegments: 4,
  });
  g.center();
  return g;
}

// Posiziona un oggetto (geometria cilindrica alta 1 lungo Y) fra due punti
const _dir = new THREE.Vector3();
function placeBetween(obj, a, b) {
  _dir.subVectors(b, a);
  const len = _dir.length();
  obj.position.copy(a).addScaledVector(_dir, 0.5);
  obj.quaternion.setFromUnitVectors(UP, _dir.normalize());
  obj.scale.set(1, len, 1);
  return obj;
}

function makeInstanced(geometry, material, count, setup) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    d.position.set(0, 0, 0);
    d.quaternion.identity();
    d.scale.set(1, 1, 1);
    const color = setup(i, d);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
    if (color !== undefined) mesh.setColorAt(i, c.set(color));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false; // le istanze sono sparse: evita culling errato
  return mesh;
}

function glowSprite(color, size, opacity = 1) {
  const tex = getTextures().glow;
  if (!tex) return new THREE.Object3D();
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  sprite.scale.setScalar(size);
  sprite.raycast = () => {}; // gli aloni non devono interferire col picking
  return sprite;
}

function blinker(sprite, period, phase = 0, duty = 0.07) {
  if (!sprite.material) return;
  sprite.onBeforeRender = () => {
    const t = (performance.now() / 1000 / period + phase) % 1;
    sprite.material.opacity = t < duty ? 1 : 0;
  };
}

function enableShadows(root) {
  root.traverse(o => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some(m => m.transparent || m.isMeshBasicMaterial)) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
}

// Fusione di geometrie in un'unica BufferGeometry (position/normal/uv)
function mergeGeos(list) {
  const parts = list.map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  for (const p of parts) n += p.attributes.position.count;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  let o = 0;
  for (const p of parts) {
    pos.set(p.attributes.position.array, o * 3);
    nor.set(p.attributes.normal.array, o * 3);
    if (p.attributes.uv) uv.set(p.attributes.uv.array, o * 2);
    o += p.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// Fiamma: lathe con sfumatura in vertex color (additiva: nero = trasparente)
function flameGeometry(radius, length, yStart, power) {
  const pts = [];
  const n = 28;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const r = radius * Math.pow(1 - t, power) * (1 + 0.22 * Math.sin(t * Math.PI));
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), yStart + t * length));
  }
  const g = new THREE.LatheGeometry(pts, 32);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - yStart) / length;
    const k = Math.pow(1 - THREE.MathUtils.clamp(t, 0, 1), 1.6);
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Estrusione centrata sull'asse Z, con bevel
function extrudeShape(shape, depth, bevel = 0.01, curveSegments = 24) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

// Tubo lungo una spline
function tubeGeo(points, radius, radial = 10, segs = 64) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segs, radius, radial, false);
}

// Rivestimento della cabina: sezione superellittica con nervature in rilievo.
// Le facce guardano verso l'interno (vista cutaway).
function cabinLinerGeometry({ hw, hh, cy, z0, z1, rib = 0.35, ribDepth = 0.03, n = 5, segsC = 128, segsZ = 140 }) {
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= segsZ; j++) {
    const z = z0 + ((z1 - z0) * j) / segsZ;
    const f = ((z - z0) / rib) % 1;
    const dist = Math.abs(f - 0.5) * rib;
    const inset = ribDepth * (1 - THREE.MathUtils.smoothstep(dist, 0.02, 0.06));
    for (let i = 0; i <= segsC; i++) {
      const t = (i / segsC) * TAU;
      const c = Math.cos(t);
      const s = Math.sin(t);
      pos.push(
        Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * (hw - inset),
        cy + Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * (hh - inset),
        z,
      );
      uv.push((i / segsC) * 4, (z - z0) / rib);
    }
  }
  const row = segsC + 1;
  for (let j = 0; j < segsZ; j++) {
    for (let i = 0; i < segsC; i++) {
      const a = j * row + i;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      idx.push(a, c, b, b, c, d); // winding verso l'interno
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Sedile profilato: profilo laterale estruso in larghezza, poi ruotato (avanti = +Z)
function seatGeometry(width = 0.44) {
  const s = new THREE.Shape();
  s.moveTo(-0.30, 0.08);
  s.lineTo(0.20, 0.08);
  s.quadraticCurveTo(0.29, 0.08, 0.29, 0.17);
  s.quadraticCurveTo(0.29, 0.24, 0.20, 0.25);
  s.lineTo(-0.08, 0.28);
  s.bezierCurveTo(-0.14, 0.4, -0.18, 0.6, -0.2, 0.8);
  s.quadraticCurveTo(-0.17, 0.9, -0.22, 0.98);
  s.quadraticCurveTo(-0.3, 1.02, -0.36, 0.96);
  s.bezierCurveTo(-0.4, 0.7, -0.38, 0.4, -0.34, 0.2);
  s.lineTo(-0.30, 0.08);
  const g = extrudeShape(s, width - 0.05, 0.025, 32);
  g.rotateY(-Math.PI / 2);
  return g;
}

// Texture a "lamiera striata" (bump) per il pavimento
let PLATE = null;
function plateTexture() {
  if (PLATE || !HAS_DOM) return PLATE;
  PLATE = canvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#6a6a6a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e0e0e0';
    for (let y = 0; y < h; y += 16) {
      for (let x = 0; x < w; x += 16) {
        for (const [ox, oy, a] of [[4, 4, 0.785], [12, 12, -0.785]]) {
          ctx.save();
          ctx.translate(x + ox, y + oy);
          ctx.rotate(a);
          ctx.fillRect(-5, -1.4, 10, 2.8);
          ctx.restore();
        }
      }
    }
  }, { srgb: false, repeat: [6, 10] });
  return PLATE;
}

/* ----------------------------------------------------------------------------
 * Texture procedurali (create una sola volta e condivise)
 * -------------------------------------------------------------------------- */
let TEXTURES = null;
function getTextures() {
  if (TEXTURES) return TEXTURES;
  if (!HAS_DOM) return (TEXTURES = {});
  const layout = panelLayout(1024, 512, 8);
  TEXTURES = {
    hull: canvasTexture(1024, 512, (c, w, h) => drawHull(c, w, h, layout), { repeat: [3, 3] }),
    hullBump: canvasTexture(1024, 512, (c, w, h) => drawHullBump(c, w, h, layout), { srgb: false, repeat: [3, 3] }),
    solar: canvasTexture(512, 256, drawSolar),
    radiator: canvasTexture(256, 256, drawRadiator, { repeat: [3, 1] }),
    glow: canvasTexture(128, 128, drawGlow),
    screens: [drawScreenNav, drawScreenSystems, drawScreenEngine].map(fn => canvasTexture(512, 288, fn)),
    hud: canvasTexture(512, 320, drawHud),
    vent: canvasTexture(128, 64, drawVent),
    hatch: canvasTexture(128, 128, drawHatch),
    mark: canvasTexture(256, 64, drawMark),
    array: canvasTexture(128, 128, drawArray),
  };
  return TEXTURES;
}

function panelLayout(w, h, rows) {
  const rnd = seeded(7);
  const out = [];
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = 0;
    while (x < w - 1) {
      const pw = Math.min(w - x, 70 + rnd() * 160);
      out.push({ x, y: r * rh, w: pw, h: rh, tone: rnd(), mark: rnd() });
      x += pw;
    }
  }
  return out;
}

function drawHull(ctx, w, h, layout) {
  ctx.fillStyle = '#cdd5df';
  ctx.fillRect(0, 0, w, h);
  for (const p of layout) {
    const v0 = 196 + Math.round(p.tone * 34);
    ctx.fillStyle = `rgb(${v0 - 6},${v0},${Math.min(255, v0 + 10)})`;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    if (p.mark > 0.9 && p.w > 60) {
      ctx.fillStyle = 'rgba(255,122,47,0.9)';
      ctx.fillRect(p.x + 8, p.y + p.h - 16, Math.min(46, p.w - 16), 6);
    } else if (p.mark < 0.06 && p.w > 80) {
      ctx.fillStyle = 'rgba(40,52,70,0.55)';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('M-' + Math.floor(p.tone * 90 + 10), p.x + 8, p.y + 20);
    }
  }
  const rnd = seeded(21);
  for (let i = 0; i < 7000; i++) {
    ctx.fillStyle = `rgba(25,35,50,${(rnd() * 0.05).toFixed(3)})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  ctx.strokeStyle = 'rgba(30,40,55,0.75)';
  ctx.lineWidth = 2;
  for (const p of layout) ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
  ctx.fillStyle = 'rgba(55,65,80,0.65)';
  for (const p of layout) {
    for (let x = p.x + 7; x < p.x + p.w - 5; x += 13) {
      ctx.fillRect(x, p.y + 5, 2, 2);
      ctx.fillRect(x, p.y + p.h - 7, 2, 2);
    }
  }
}

function drawHullBump(ctx, w, h, layout) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (const p of layout) if (p.tone > 0.7) ctx.fillRect(p.x + 4, p.y + 4, p.w - 8, p.h - 8);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 3;
  for (const p of layout) ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);
  ctx.fillStyle = '#555555';
  for (const p of layout) {
    for (let x = p.x + 7; x < p.x + p.w - 5; x += 13) {
      ctx.fillRect(x, p.y + 5, 2, 2);
      ctx.fillRect(x, p.y + p.h - 7, 2, 2);
    }
  }
}

function drawSolar(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0a2a5e');
  g.addColorStop(0.5, '#1a4b8f');
  g.addColorStop(1, '#081f4a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const cols = 8, rows = 4, cw = w / cols, ch = h / rows;
  const rnd = seeded(3);
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = i * cw, y = j * ch;
      ctx.fillStyle = `rgba(${(20 + rnd() * 20) | 0},${(60 + rnd() * 30) | 0},${(130 + rnd() * 40) | 0},0.55)`;
      ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);
      ctx.strokeStyle = 'rgba(190,210,235,0.28)';
      ctx.lineWidth = 1;
      for (let k = 1; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(x + 3, y + (ch * k) / 4);
        ctx.lineTo(x + cw - 3, y + (ch * k) / 4);
        ctx.stroke();
      }
    }
  }
  ctx.strokeStyle = '#c9d3df';
  ctx.lineWidth = 3;
  for (let i = 0; i <= cols; i++) { ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, h); ctx.stroke(); }
  for (let j = 0; j <= rows; j++) { ctx.beginPath(); ctx.moveTo(0, j * ch); ctx.lineTo(w, j * ch); ctx.stroke(); }
}

function drawRadiator(ctx, w, h) {
  ctx.fillStyle = '#6f1616';
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = '#9a2a24';
    ctx.fillRect(x, 0, 10, h);
    ctx.fillStyle = '#b8463a';
    ctx.fillRect(x + 2, 0, 2, h);
  }
  ctx.fillStyle = '#3a3f48';
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);
}

function drawGlow(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.2, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Griglia di ventilazione a lamelle
function drawVent(ctx, w, h) {
  ctx.fillStyle = '#8b95a3';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#10151c';
  ctx.fillRect(5, 5, w - 10, h - 10);
  for (let y = 9; y < h - 11; y += 8) {
    ctx.fillStyle = '#4a5666';
    ctx.fillRect(7, y, w - 14, 3);
    ctx.fillStyle = '#05070a';
    ctx.fillRect(7, y + 3, w - 14, 3);
  }
  ctx.fillStyle = '#2b3440';
  for (const [x, y] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) ctx.fillRect(x, y, 2, 2);
}

// Sportello di manutenzione con maniglia e numerazione
function drawHatch(ctx, w, h) {
  ctx.fillStyle = '#6c7683';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#a9b3bf';
  ctx.fillRect(6, 6, w - 12, h - 12);
  ctx.strokeStyle = '#2a3340';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = '#2a3340';
  ctx.fillRect(w / 2 - 22, h / 2 - 5, 44, 10);
  ctx.fillStyle = '#ff7a2f';
  for (let i = 0; i < 6; i++) ctx.fillRect(14 + i * 18, h - 24, 9, 8);
  ctx.fillStyle = '#1b2430';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('MNT-03', 28, 34);
  ctx.fillStyle = '#39424f';
  for (const [x, y] of [[14, 14], [w - 18, 14], [14, h - 40], [w - 18, h - 40]]) ctx.fillRect(x, y, 4, 4);
}

// Marcatura di missione (sfondo trasparente)
function drawMark(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,122,47,0.95)';
  ctx.fillRect(4, h - 14, w * 0.4, 8);
  ctx.fillStyle = 'rgba(30,42,58,0.9)';
  ctx.font = 'bold 32px monospace';
  ctx.fillText('EXP-07', 6, 32);
  ctx.font = '13px monospace';
  ctx.fillText('DEEP SPACE SURVEY', 8, 50);
}

// Schiera a fasi del radar
function drawArray(ctx, w, h) {
  ctx.fillStyle = '#0d1a22';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2d6d78';
  for (let y = 6; y < h - 4; y += 10) {
    for (let x = 6; x < w - 4; x += 10) {
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, TAU);
      ctx.fill();
    }
  }
  ctx.strokeStyle = '#6f7c8a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);
}

function screenFrame(ctx, w, h, title, accent) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#04131f');
  g.addColorStop(1, '#020a12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.12;
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = accent;
  ctx.font = 'bold 22px monospace';
  ctx.fillText(title, 16, 30);
  ctx.fillRect(16, 38, 140, 2);
}

function drawScreenNav(ctx, w, h) {
  const c = '#38bdf8';
  screenFrame(ctx, w, h, 'NAV / TRAJ', c);
  const cx = 150, cy = 165, R = 105;
  ctx.strokeStyle = c;
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(cx, cy, (R * i) / 3, 0, TAU); ctx.stroke(); }
  ctx.beginPath();
  ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
  ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
  ctx.stroke();
  ctx.fillStyle = 'rgba(56,189,248,0.22)';
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, -1.1, -0.35); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffb86b';
  ctx.setLineDash([6, 5]);
  ctx.beginPath(); ctx.ellipse(cx + 10, cy - 5, 80, 45, 0.4, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath(); ctx.arc(cx + 78, cy + 20, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '18px monospace';
  ['VEL 7.82 km/s', 'ALT 412.6 km', 'INC 51.6°', 'T- 00:14:32', 'DV 1.24 km/s']
    .forEach((s, i) => ctx.fillText(s, 290, 80 + i * 36));
}

function drawScreenSystems(ctx, w, h) {
  const c = '#22c55e';
  screenFrame(ctx, w, h, 'SYS STATUS', c);
  const labels = ['PWR', 'O2', 'H2O', 'CO2', 'HULL', 'COMM', 'THRM', 'FUEL'];
  const vals = [0.86, 0.92, 0.74, 0.18, 0.97, 0.81, 0.63, 0.55];
  ctx.font = '16px monospace';
  labels.forEach((l, i) => {
    const y = 62 + i * 27;
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText(l, 16, y + 13);
    ctx.fillStyle = 'rgba(34,197,94,0.15)';
    ctx.fillRect(90, y, 300, 16);
    ctx.fillStyle = vals[i] < 0.3 ? '#f59e0b' : c;
    ctx.fillRect(90, y, 300 * vals[i], 16);
    ctx.fillStyle = '#dcfce7';
    ctx.fillText(String(Math.round(vals[i] * 100)).padStart(3, ' ') + '%', 405, y + 13);
  });
}

function drawScreenEngine(ctx, w, h) {
  const c = '#f59e0b';
  screenFrame(ctx, w, h, 'ENGINE', c);
  ctx.strokeStyle = 'rgba(245,158,11,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(16, 60, 300, 200);
  ctx.strokeStyle = c;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= 300; x += 4) {
    const y = 200 - 90 * (1 - Math.exp(-x / 70)) - 8 * Math.sin(x / 9);
    if (x === 0) ctx.moveTo(16 + x, y); else ctx.lineTo(16 + x, y);
  }
  ctx.stroke();
  for (const [i, val, l] of [[0, 0.78, 'THR'], [1, 0.42, 'TMP']]) {
    const gx = 410, gy = 105 + i * 105, gr = 38;
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(245,158,11,0.25)';
    ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
    ctx.strokeStyle = c;
    ctx.beginPath(); ctx.arc(gx, gy, gr, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * val)); ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(l, gx, gy + 6);
    ctx.textAlign = 'left';
  }
}

function drawHud(ctx, w, h) {
  ctx.clearRect(0, 0, w, h);
  const c = '#5eead4';
  const cx = w / 2, cy = h / 2;
  ctx.strokeStyle = c;
  ctx.fillStyle = c;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 18, 0, TAU); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 50, cy); ctx.lineTo(cx - 22, cy);
  ctx.moveTo(cx + 22, cy); ctx.lineTo(cx + 50, cy);
  ctx.moveTo(cx, cy - 22); ctx.lineTo(cx, cy - 34);
  ctx.stroke();
  ctx.font = '14px monospace';
  for (const p of [-2, -1, 1, 2]) {
    const y = cy - p * 50;
    ctx.setLineDash(p < 0 ? [8, 6] : []);
    ctx.beginPath();
    ctx.moveTo(cx - 120, y); ctx.lineTo(cx - 70, y);
    ctx.moveTo(cx + 70, y); ctx.lineTo(cx + 120, y);
    ctx.stroke();
    ctx.fillText(String(p * 10), cx + 126, y + 5);
  }
  ctx.setLineDash([]);
  for (let i = -10; i <= 10; i++) {
    const x = cx + i * 20;
    const hh = i % 5 === 0 ? 14 : 7;
    ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, 18 + hh); ctx.stroke();
  }
  ctx.fillText('HDG 274', cx - 30, 52);
  ctx.fillText('SPD 7.82', 16, cy + 5);
  ctx.fillText('ALT 412', w - 90, cy + 5);
  ctx.strokeRect(10, cy - 14, 84, 26);
  ctx.strokeRect(w - 96, cy - 14, 86, 26);
}

/* ----------------------------------------------------------------------------
 * Profilo dello scafo (condiviso per posizionare i dettagli in superficie)
 * -------------------------------------------------------------------------- */
const HULL_PROFILE = [
  [0.0, -1.02], [0.17, -1.02], [0.245, -0.985], [0.275, -0.92], [0.282, -0.7],
  [0.276, -0.3], [0.262, 0.1], [0.243, 0.5], [0.222, 0.8], [0.206, 0.95],
];

function hullRadius(z) {
  const P = HULL_PROFILE;
  for (let i = 1; i < P.length; i++) {
    const [r0, z0] = P[i - 1];
    const [r1, z1] = P[i];
    if (z1 === z0) continue;
    if (z <= z1) {
      const t = THREE.MathUtils.clamp((z - z0) / (z1 - z0), 0, 1);
      return r0 + (r1 - r0) * t;
    }
  }
  return P[P.length - 1][0];
}

// Raggio dell'ogiva (z da 0.94 a 1.56)
function noseRadius(z) {
  const t = THREE.MathUtils.clamp((z - 0.94) / 0.62, 0, 1);
  return 0.207 * Math.sqrt(1 - 0.86 * t * t);
}

// Placca corazzata: settore di lathe sovrapposto allo scafo (angolo polare a0..a1 nel piano XY)
function hullPlate(z0, z1, a0, a1, off, n = 6, seg = 6) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    pts.push(new THREE.Vector2(hullRadius(z) + off, z));
  }
  const g = new THREE.LatheGeometry(pts, seg, a0 + Math.PI / 2, a1 - a0);
  g.rotateX(Math.PI / 2);
  return g;
}

// Collare strutturale (anello in rilievo con raccordi smussati)
function hullCollar(z, w, h) {
  const r0 = hullRadius(z);
  return latheZ([
    [r0, z - w], [r0 + h * 0.6, z - w * 0.6], [r0 + h, z - w * 0.4],
    [r0 + h, z + w * 0.4], [r0 + h * 0.6, z + w * 0.6], [r0, z + w],
  ], 64);
}

// Decal piani istanziati, orientati lungo la normale dello scafo
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _qz = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
function decalMesh(material, items) {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, items.length);
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  items.forEach(([z, a, w, h, off], i) => {
    const r = hullRadius(z) + off;
    p.set(Math.cos(a) * r, Math.sin(a) * r, z);
    _e.set(0, Math.PI / 2, a, 'ZYX');
    _q.setFromEuler(_e);
    if (Math.cos(a) < 0) _q.multiply(_qz); // testo leggibile anche sul lato sinistro
    s.set(w, h, 1);
    m.compose(p, _q, s);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  return mesh;
}

// Tubazione che segue la superficie dello scafo
function hullPipe(a, z0, z1, off, rad, mat, n = 8) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const z = z0 + ((z1 - z0) * i) / n;
    const r = hullRadius(z) + off;
    pts.push(v(Math.cos(a) * r, Math.sin(a) * r, z));
  }
  return new THREE.Mesh(tubeGeo(pts, rad, 8, n * 6), mat);
}

/* =============================================================================
 * NAVE
 * ============================================================================= */
export function createShip() {
  const T = getTextures();
  const ship = new THREE.Group();
  ship.name = 'MissionShip';
  const exterior = new THREE.Group();
  exterior.name = 'Exterior';
  ship.add(exterior);

  /* ---------------------------- Materiali ---------------------------- */
  const hull = new THREE.MeshPhysicalMaterial({
    color: T.hull ? 0xffffff : 0xd9e1ec, map: T.hull ?? null, bumpMap: T.hullBump ?? null, bumpScale: 0.7,
    metalness: 0.6, roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.28,
  });
  const hullRing = hull.clone();
  hullRing.map = cloneTexture(T.hull, 12, 1);
  hullRing.bumpMap = cloneTexture(T.hullBump, 12, 1);
  const hullDark = new THREE.MeshStandardMaterial({ color: 0x2a3546, metalness: 0.72, roughness: 0.36 });
  const titanium = new THREE.MeshStandardMaterial({ color: 0xaab4c0, metalness: 0.78, roughness: 0.36 });
  const armorDark = new THREE.MeshStandardMaterial({ color: 0x4a5563, metalness: 0.85, roughness: 0.42 });
  const accent = new THREE.MeshPhysicalMaterial({
    color: 0xff7a2f, metalness: 0.38, roughness: 0.3, emissive: 0x3d1200, clearcoat: 0.6, clearcoatRoughness: 0.2,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x72dcff, metalness: 0.1, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05,
    emissive: 0x053a52, emissiveIntensity: 0.8, transparent: true, opacity: 0.88,
  });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4a24c, metalness: 1, roughness: 0.42 });
  const trussMat = new THREE.MeshStandardMaterial({ color: 0x8c96a3, metalness: 0.8, roughness: 0.35 });
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x5b6270, metalness: 0.9, roughness: 0.28, emissive: 0x2a0d00, emissiveIntensity: 0.6, side: THREE.DoubleSide,
  });
  const linerMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e26, metalness: 0.8, roughness: 0.5, emissive: 0x4a1400, emissiveIntensity: 0.7, side: THREE.DoubleSide,
  });
  const panelCells = new THREE.MeshStandardMaterial({
    color: T.solar ? 0xffffff : 0x123a6d, map: T.solar ?? null, metalness: 0.55, roughness: 0.24, emissive: 0x03182e,
  });
  const panelBack = new THREE.MeshStandardMaterial({ color: 0xc7ccd3, metalness: 0.2, roughness: 0.7 });
  const radiatorMat = new THREE.MeshStandardMaterial({
    color: T.radiator ? 0xffffff : 0x8f1d1d, map: T.radiator ?? null, metalness: 0.35, roughness: 0.42,
    emissive: 0x2b0303, side: THREE.DoubleSide,
  });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xe8edf3, metalness: 0.3, roughness: 0.45, side: THREE.DoubleSide });
  const windowGlow = new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false });
  const ledBlue = new THREE.MeshBasicMaterial({ color: 0x3aa8ff, toneMapped: false });
  const ledCyan = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, toneMapped: false });
  const ledWhite = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

  const decalMat = (map, extra = {}) => new THREE.MeshStandardMaterial({
    map, metalness: 0.35, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...extra,
  });

  const add = (mesh, x = 0, y = 0, z = 0, parent = exterior) => {
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const rnd = seeded(42);
  const strutGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 6);

  /* ----------------------- Scafo principale ----------------------- */
  add(new THREE.Mesh(latheZ(HULL_PROFILE, 64), hull));

  // Placcatura corazzata sovrapposta (due mesh fusi: chiara e scura)
  {
    const light = [];
    const dark = [];
    const bands = [[-0.98, -0.87], [-0.85, -0.63], [-0.61, -0.31], [-0.1, 0.29], [0.31, 0.59], [0.61, 0.9]];
    bands.forEach(([z0, z1], bi) => {
      const nSec = 6;
      const sec = TAU / nSec;
      for (let s = 0; s < nSec; s++) {
        const a0 = s * sec + 0.035 + (bi % 2) * sec * 0.5;
        const a1 = a0 + sec - 0.07;
        const off = 0.006 + rnd() * 0.004;
        const target = rnd() < 0.5 ? light : dark;
        target.push(hullPlate(z0, z1, a0, a1, off, 6, 6));
        if (rnd() > 0.45) {
          (target === light ? dark : light).push(hullPlate(z0 + 0.025, z1 - 0.025, a0 + 0.05, a1 - 0.05, off + 0.008, 4, 4));
        }
      }
    });
    add(new THREE.Mesh(mergeGeos(light), titanium));
    add(new THREE.Mesh(mergeGeos(dark), armorDark));
  }

  // Collari strutturali di raccordo tra i moduli
  for (const [z, w, h] of [[-0.95, 0.03, 0.022], [-0.3, 0.035, 0.026], [0.0, 0.035, 0.026], [0.45, 0.03, 0.02], [0.86, 0.03, 0.018]]) {
    add(new THREE.Mesh(hullCollar(z, w, h), hullDark));
  }
  // Anelli strutturali (accento)
  for (const z of [-0.86, -0.62, 0.3, 0.6]) {
    add(new THREE.Mesh(new THREE.TorusGeometry(hullRadius(z) + 0.004, 0.016, 12, 64), accent), 0, 0, z);
  }

  // Bulloni lungo i giunti delle placche (istanziati)
  {
    const bz = [-0.98, -0.86, -0.62, -0.31, -0.1, 0.29, 0.6, 0.9];
    const N = 36;
    exterior.add(makeInstanced(new THREE.SphereGeometry(1, 6, 4), trussMat, bz.length * N, (i, d) => {
      const z = bz[Math.floor(i / N)];
      const a = ((i % N) / N) * TAU;
      const r = hullRadius(z) + 0.013;
      d.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
      d.scale.setScalar(0.0045);
    }));
  }

  // Decal: griglie, sportelli, marcature
  if (T.vent) {
    const ventItems = [];
    for (const z of [-0.78, 0.45]) {
      for (const a of [0.9, Math.PI - 0.9, -0.9, -(Math.PI - 0.9)]) ventItems.push([z, a, 0.12, 0.06, 0.007]);
    }
    exterior.add(decalMesh(decalMat(T.vent), ventItems));
  }
  if (T.hatch) {
    const hatchItems = [];
    for (const [z, a] of [[0.0, 1.0], [0.4, 1.0], [-0.45, -1.0], [-0.9, 0.7], [-0.9, -0.7]]) {
      hatchItems.push([z, a, 0.09, 0.09, 0.007]);
      hatchItems.push([z, Math.PI - a, 0.09, 0.09, 0.007]);
    }
    exterior.add(decalMesh(decalMat(T.hatch), hatchItems));
  }
  if (T.mark) {
    exterior.add(decalMesh(decalMat(T.mark, { transparent: true, depthWrite: false }), [
      [-0.45, 0.55, 0.36, 0.09, 0.008],
      [-0.45, Math.PI - 0.55, 0.36, 0.09, 0.008],
    ]));
  }

  // Condotti e tubazioni lungo lo scafo
  {
    const pipeRanges = [[-0.94, -0.66], [-0.6, -0.34], [0.0, 0.28], [0.62, 0.88]];
    for (const a of [1.25, Math.PI - 1.25, -1.25, -(Math.PI - 1.25)]) {
      pipeRanges.forEach(([z0, z1], k) => {
        exterior.add(hullPipe(a, z0, z1, 0.02, k % 2 ? 0.007 : 0.009, k % 2 ? gold : trussMat));
        for (const z of [z0, z1]) {
          const r = hullRadius(z) + 0.02;
          add(new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), hullDark), Math.cos(a) * r, Math.sin(a) * r, z);
        }
      });
    }
  }

  // Greeble (dettagli di superficie) istanziati
  const onHull = () => {
    let z, a;
    do {
      z = -0.95 + rnd() * 1.8;
      a = rnd() * TAU;
    } while ((z > 0.3 && Math.sin(a) > 0.2) || Math.abs(z + 0.18) < 0.16 || Math.abs(Math.sin(a)) < 0.3);
    return [z, a];
  };
  exterior.add(makeInstanced(new THREE.BoxGeometry(1, 1, 1), hullDark, 50, (i, d) => {
    const [z, a] = onHull();
    const sx = 0.03 + rnd() * 0.07;
    const sy = 0.012 + rnd() * 0.03;
    const sz = 0.04 + rnd() * 0.14;
    const r = hullRadius(z) + sy * 0.35;
    d.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
    d.rotation.z = a - Math.PI / 2;
    d.scale.set(sx, sy, sz);
  }));
  // Indicatori di stato (piccoli LED colorati)
  exterior.add(makeInstanced(new THREE.BoxGeometry(0.012, 0.012, 0.012), ledWhite, 48, (i, d) => {
    const [z, a] = onHull();
    const r = hullRadius(z) + 0.012;
    d.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
    d.rotation.z = a - Math.PI / 2;
    const p = rnd();
    return p < 0.55 ? 0x33ff88 : p < 0.85 ? 0xffb347 : 0xff3344;
  }));
  // Antenne a frusta e sonde
  exterior.add(makeInstanced(new THREE.CylinderGeometry(0.0025, 0.004, 1, 5), trussMat, 8, (i, d) => {
    const a = 1.1 + (i % 4) * 0.28 + (i >= 4 ? 0 : 0);
    const side = i < 4 ? 1 : -1;
    const z = -0.93 + (i % 4) * 0.07;
    const ang = side > 0 ? a : Math.PI - a;
    const r = hullRadius(z) + 0.01;
    const len = 0.1 + (i % 3) * 0.03;
    d.position.set(Math.cos(ang) * (r + len * 0.5 * Math.cos(ang) * 0), Math.sin(ang) * r + len * 0.5, z);
    d.scale.set(1, len, 1);
  }));

  // Oblò laterali dello scafo
  const winSlots = [];
  for (let i = 0; i < 12; i++) {
    const z = -0.62 + i * 0.12;
    if (Math.abs(z + 0.18) < 0.12) continue;
    for (const side of [-1, 1]) for (const yy of [0.08, -0.02]) winSlots.push([side, z, yy]);
  }
  exterior.add(makeInstanced(
    new THREE.BoxGeometry(0.012, 0.035, 0.07),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    winSlots.length,
    (i, d) => {
      const [side, z, yy] = winSlots[i];
      const r = hullRadius(z);
      d.position.set(side * (Math.sqrt(r * r - yy * yy) + 0.003), yy, z);
      const p = rnd();
      return p < 0.75 ? 0xbfefff : p < 0.9 ? 0xffe2a8 : 0x1f2937;
    },
  ));

  /* ----------------------- Prua / modulo di comando ----------------------- */
  const noseProfile = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    noseProfile.push([0.207 * Math.sqrt(1 - 0.86 * t * t), 0.94 + t * 0.62]);
  }
  add(new THREE.Mesh(latheZ(noseProfile, 64), accent));
  // Fasce di pannelli sull'ogiva
  for (const z of [1.05, 1.2, 1.35]) {
    add(new THREE.Mesh(new THREE.TorusGeometry(noseRadius(z) + 0.002, 0.005, 6, 48), hullDark), 0, 0, z);
  }

  // Porta di attracco
  const dock = add(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 40), hullDark), 0, 0, 1.585);
  dock.rotation.x = Math.PI / 2;
  add(new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 10, 40), hull), 0, 0, 1.615);
  add(new THREE.Mesh(new THREE.CircleGeometry(0.06, 32), new THREE.MeshStandardMaterial({ color: 0x0b1018, metalness: 0.6, roughness: 0.5 })), 0, 0, 1.6155);
  exterior.add(makeInstanced(new THREE.BoxGeometry(0.014, 0.014, 0.01), ledWhite, 8, (i, d) => {
    const a = (i / 8) * TAU;
    d.position.set(Math.cos(a) * 0.085, Math.sin(a) * 0.085, 1.62);
    return i % 2 ? 0xffb347 : 0x33ff88;
  }));

  // Sensori (star tracker) sull'ogiva
  for (const side of [-1, 1]) {
    const a = side * 0.9;
    const r = 0.17;
    const tracker = add(
      new THREE.Mesh(roundedBoxGeometry(0.06, 0.05, 0.08, 0.012), hullDark),
      Math.sin(a) * r, Math.cos(a) * r * 0.2 - 0.05, 1.18,
    );
    tracker.rotation.z = -a;
    add(new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), glass), tracker.position.x, tracker.position.y, 1.221);
    // Fari di avvicinamento sull'ogiva
    const fz = 1.0;
    add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.045), ledWhite), side * (noseRadius(fz) + 0.003), 0.02, fz);
  }

  // Torretta sensori elettro-ottici sotto il muso
  add(new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 14), hullDark), 0, -0.212, 1.12);
  add(new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), glass), 0, -0.215, 1.162);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.005, 6, 24), accent), 0, -0.2, 1.12).rotation.x = Math.PI / 2;

  // Ponte di comando + cupola con nervature
  const commandDeck = add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 48, 28), hull), 0, 0.1, 0.72);
  commandDeck.scale.set(0.92, 0.72, 1.45);
  const deckX = z => 0.22 * Math.sqrt(Math.max(0, 1 - ((z - 0.72) / 0.348) ** 2 - 0.013)) + 0.002;
  for (const side of [-1, 1]) {
    for (const z of [0.6, 0.72, 0.84, 0.96]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.036, 0.08), windowGlow), side * deckX(z), 0.12, z);
    }
  }
  const canopy = new THREE.Group();
  canopy.position.set(0, 0.2, 0.82);
  canopy.scale.set(0.78, 0.52, 1.35);
  exterior.add(canopy);
  canopy.add(new THREE.Mesh(new THREE.SphereGeometry(0.19, 48, 28), glass));
  const ribGeo = r => new THREE.TorusGeometry(r, 0.007, 6, 48, Math.PI);
  for (const z of [-0.1, 0, 0.1]) {
    const rib = new THREE.Mesh(ribGeo(Math.sqrt(0.192 * 0.192 - z * z)), hullDark);
    rib.position.z = z;
    canopy.add(rib);
  }
  const spine = new THREE.Mesh(ribGeo(0.192), hullDark);
  spine.rotation.y = Math.PI / 2;
  canopy.add(spine);
  // Sopracciglio corazzato sopra la cupola
  const brow = add(new THREE.Mesh(roundedBoxGeometry(0.2, 0.025, 0.14, 0.008), armorDark), 0, 0.305, 1.0);
  brow.rotation.x = -0.35;

  // Serbatoio in foglio d'oro (MLI) sotto lo scafo
  const tank = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.3, 8, 24), gold), 0, -0.27, 0.22);
  tank.rotation.x = Math.PI / 2;
  for (const z of [0.12, 0.32]) {
    add(new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.008, 8, 32), hullDark), 0, -0.27, z);
  }
  // Chiglia ventrale
  add(new THREE.Mesh(roundedBoxGeometry(0.08, 0.05, 0.75, 0.012), armorDark), 0, -0.29, -0.55);

  /* ----------------------- Moduli scientifici ventrali ----------------------- */
  {
    const podGeo = new THREE.CapsuleGeometry(0.05, 0.26, 6, 16);
    const barrelGeo = new THREE.CylinderGeometry(0.026, 0.03, 0.14, 16);
    const finGeo = new THREE.BoxGeometry(0.1, 0.008, 0.2);
    for (const side of [-1, 1]) {
      const px = side * 0.175;
      const py = -0.205;
      const pod = new THREE.Group();
      pod.position.set(px, py, 0.62);
      exterior.add(pod);
      const body = new THREE.Mesh(podGeo, titanium);
      body.rotation.x = Math.PI / 2;
      pod.add(body);
      for (const z of [-0.1, 0.1]) add(new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.005, 8, 24), accent), 0, 0, z, pod);
      const barrel = add(new THREE.Mesh(barrelGeo, hullDark), 0, 0, 0.25, pod);
      barrel.rotation.x = Math.PI / 2;
      add(new THREE.Mesh(new THREE.CircleGeometry(0.024, 20), glass), 0, 0, 0.322, pod);
      add(new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.005, 6, 20), trussMat), 0, 0, 0.32, pod);
      add(new THREE.Mesh(finGeo, radiatorMat), side * 0.09, -0.02, 0, pod);
      for (const dz of [-0.1, 0.1]) {
        exterior.add(placeBetween(new THREE.Mesh(strutGeo, trussMat), v(px, py, 0.62 + dz), v(px * 0.4, py * 0.4, 0.62 + dz)));
      }
    }
  }

  /* ----------------------- Dorso: servizio, radar, sensori ----------------------- */
  // Modulo di servizio / carico
  add(new THREE.Mesh(roundedBoxGeometry(0.24, 0.12, 0.3, 0.02), titanium), 0, 0.33, -0.88);
  for (let k = 0; k < 4; k++) add(new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.126, 0.012), armorDark), 0, 0.33, -1.0 + k * 0.08);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.006, 0.1), ledBlue), 0, 0.394, -0.88);

  // Radar a schiera (phased array)
  {
    const arrMat = new THREE.MeshStandardMaterial({ map: T.array ?? null, color: T.array ? 0xffffff : 0x1d3a44, metalness: 0.4, roughness: 0.5 });
    const frame = add(new THREE.Mesh(roundedBoxGeometry(0.24, 0.026, 0.22, 0.008), hullDark), 0, 0.325, -0.52);
    frame.rotation.x = 0.28;
    const face = add(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.18), arrMat), 0, 0.341, -0.516);
    face.rotation.x = -Math.PI / 2 + 0.28;
    exterior.add(placeBetween(new THREE.Mesh(strutGeo, trussMat), v(-0.06, 0.26, -0.5), v(-0.06, 0.315, -0.53)));
    exterior.add(placeBetween(new THREE.Mesh(strutGeo, trussMat), v(0.06, 0.26, -0.5), v(0.06, 0.315, -0.53)));
  }

  // Radar di ricerca rotante
  {
    const base = add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.03, 16), hullDark), 0.12, 0.255, -0.38);
    const pivot = new THREE.Group();
    pivot.position.set(0.12, 0.33, -0.38);
    exterior.add(pivot);
    exterior.add(placeBetween(new THREE.Mesh(strutGeo, trussMat), v(0.12, 0.27, -0.38), v(0.12, 0.325, -0.38)));
    const bar = new THREE.Mesh(roundedBoxGeometry(0.22, 0.022, 0.03, 0.006), titanium);
    pivot.add(bar);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.04), hullDark), 0, -0.012, 0, pivot);
    bar.onBeforeRender = () => { pivot.rotation.y = performance.now() / 1500; };
    base.castShadow = true;
  }

  // Albero magnetometrico a stadi telescopici
  {
    const mx = -0.12;
    const mz = -0.42;
    const stages = [[0.24, 0.34, 0.016], [0.34, 0.44, 0.012], [0.44, 0.54, 0.008]];
    for (const [y0, y1, r] of stages) {
      exterior.add(placeBetween(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), trussMat), v(mx, y0, mz), v(mx, y1, mz)));
      add(new THREE.Mesh(new THREE.TorusGeometry(r + 0.003, 0.003, 6, 12), hullDark), mx, y1, mz).rotation.x = Math.PI / 2;
    }
    add(new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), gold), mx, 0.56, mz);
  }

  // Parabole secondarie
  const smallDish = (x, y, z, tilt) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.z = tilt;
    exterior.add(g);
    const pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(Math.max(0.07 * t, 0.0001), 0.025 * t * t)); }
    add(new THREE.Mesh(new THREE.LatheGeometry(pts, 24), dishMat), 0, 0.03, 0, g);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.04, 8), hullDark), 0, 0.01, 0, g);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.05, 5), trussMat), 0, 0.06, 0, g);
  };
  smallDish(0.15, 0.245, 0.05, -0.5);
  smallDish(-0.15, 0.245, 0.05, 0.5);

  // Antenna principale e beacon
  exterior.add(placeBetween(
    new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 1, 10), trussMat),
    v(0, 0.22, 0.25), v(0, 0.74, 0.25),
  ));
  const mastCollar = add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.04, 20), hullDark), 0, 0.25, 0.25);
  mastCollar.castShadow = true;
  add(new THREE.Mesh(roundedBoxGeometry(0.07, 0.04, 0.07, 0.01), hullDark), 0, 0.735, 0.25); // gimbal
  const dishPts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    dishPts.push(new THREE.Vector2(Math.max(0.27 * t, 0.0001), 0.075 * t * t));
  }
  add(new THREE.Mesh(new THREE.LatheGeometry(dishPts, 48), dishMat), 0, 0.745, 0.25);
  const dishRim = add(new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.006, 6, 64), trussMat), 0, 0.82, 0.25);
  dishRim.rotation.x = Math.PI / 2;
  for (let k = 0; k < 3; k++) { // tripode dell'illuminatore
    const a = (k / 3) * TAU;
    exterior.add(placeBetween(
      new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 6), trussMat),
      v(Math.cos(a) * 0.26, 0.815, 0.25 + Math.sin(a) * 0.26), v(0, 0.8, 0.25),
    ));
  }
  const feed = add(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.05, 16), hullDark), 0, 0.79, 0.25);
  feed.rotation.x = Math.PI;

  // Beacon (interfaccia invariata: Mesh + MeshBasicMaterial rosso)
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3344 });
  const beacon = add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), beaconMat), 0, 0.82, 0.25);
  beacon.name = 'Beacon';
  const beaconHalo = glowSprite(0xff3344, 0.35, 0.9);
  beacon.add(beaconHalo); // segue automaticamente scala e visibilità
  if (beaconHalo.material) {
    beaconHalo.onBeforeRender = () => {
      const m = beacon.material;
      if (!m) return;
      if (m.color) beaconHalo.material.color.copy(m.color);
      beaconHalo.material.opacity = 0.9 * (m.transparent ? m.opacity : 1);
    };
  }

  /* ---------------------- Anello abitativo rotante ---------------------- */
  const habitatRing = new THREE.Group();
  habitatRing.name = 'HabitatRing';
  habitatRing.position.z = -0.18;
  exterior.add(habitatRing);

  const R = 0.72, r = 0.11;
  habitatRing.add(new THREE.Mesh(new THREE.TorusGeometry(R, r, 24, 128), hullRing));
  for (const rad of [R + r - 0.004, R - r + 0.004]) {
    habitatRing.add(new THREE.Mesh(new THREE.TorusGeometry(rad, 0.012, 8, 128), hullDark));
  }
  // Strisce luminose di servizio sui fianchi dell'anello
  for (const z of [-0.06, 0.06]) {
    const rr = R + Math.sqrt(r * r - z * z) + 0.0005;
    const strip = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.0028, 6, 128), ledBlue);
    strip.position.z = z;
    habitatRing.add(strip);
  }
  // Anello di irrigidimento interno
  habitatRing.add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.01, 8, 96), trussMat));

  // Mozzo
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.15, 48), hullDark);
  hub.rotation.x = Math.PI / 2;
  habitatRing.add(hub);
  for (const z of [-0.075, 0.075]) {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.012, 8, 64), accent);
    lip.position.z = z;
    habitatRing.add(lip);
  }
  habitatRing.add(makeInstanced(new THREE.BoxGeometry(1, 1, 1), hull, 24, (i, d) => {
    const a = (i / 24) * TAU;
    d.position.set(Math.cos(a) * 0.318, Math.sin(a) * 0.318, 0);
    d.rotation.z = a;
    d.scale.set(0.02, 0.03, 0.13);
  }));

  // Moduli abitativi, raggi e condotti
  const moduleGeo = roundedBoxGeometry(0.26, 0.23, 0.3, 0.035);
  const moduleWinGeo = new THREE.BoxGeometry(0.008, 0.05, 0.2);
  const spokeGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 12);
  const conduitGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 8);
  const collarGeo = new THREE.CylinderGeometry(0.034, 0.034, 1, 16);
  const liftGeo = roundedBoxGeometry(0.07, 0.07, 0.07, 0.012);
  const portGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.02, 14);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * TAU;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const module = new THREE.Mesh(moduleGeo, i % 2 ? accent : hullDark);
    module.position.set(ca * R, sa * R, 0);
    module.rotation.z = angle;
    habitatRing.add(module);
    const win = new THREE.Mesh(moduleWinGeo, windowGlow); // finestra panoramica esterna
    win.position.x = 0.132;
    module.add(win);
    // Porte di servizio sulle facce assiali del modulo
    for (const z of [-0.155, 0.155]) {
      const port = new THREE.Mesh(portGeo, titanium);
      port.rotation.x = Math.PI / 2;
      port.position.set(0, 0, z);
      module.add(port);
    }

    const a = v(ca * 0.32, sa * 0.32, 0);
    const b = v(ca * (R - r + 0.01), sa * (R - r + 0.01), 0);
    habitatRing.add(placeBetween(new THREE.Mesh(spokeGeo, trussMat), a, b));
    for (const z of [-0.035, 0.035]) {
      habitatRing.add(placeBetween(new THREE.Mesh(conduitGeo, hullDark), v(a.x, a.y, z), v(b.x, b.y, z)));
    }
    for (const t of [0.05, 0.95]) {
      habitatRing.add(placeBetween(
        new THREE.Mesh(collarGeo, hullDark),
        a.clone().lerp(b, t - 0.03), a.clone().lerp(b, t + 0.03),
      ));
    }
    if (i % 2 === 0) { // cabina dell'ascensore sui raggi pari
      const lift = new THREE.Mesh(liftGeo, accent);
      lift.position.copy(a.clone().lerp(b, 0.55));
      lift.rotation.z = angle;
      habitatRing.add(lift);
    }
  }

  // Nervature (costole) trasversali sul toro, evitando i moduli
  {
    const step = TAU / 8;
    const ribPos = [];
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * TAU + TAU / 96;
      const frac = (a / step) % 1;
      if (Math.min(frac, 1 - frac) * step < 0.22) continue;
      ribPos.push(a);
    }
    const ribTorus = new THREE.TorusGeometry(r + 0.003, 0.005, 6, 28);
    ribTorus.rotateX(Math.PI / 2); // piano contenente radiale e asse Z
    habitatRing.add(makeInstanced(ribTorus, hullDark, ribPos.length, (i, d) => {
      const a = ribPos[i];
      d.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
      d.rotation.z = a;
    }));
  }

  // Oblò lungo l'anello (evitando i moduli)
  const ringWin = [];
  const step = TAU / 8;
  for (let k = 0; k < 96; k++) {
    const a = (k / 96) * TAU;
    const frac = (a / step) % 1;
    if (Math.min(frac, 1 - frac) * step < 0.2) continue;
    for (const z of [-0.04, 0.04]) ringWin.push([a, z]);
  }
  habitatRing.add(makeInstanced(
    new THREE.BoxGeometry(0.006, 0.026, 0.02),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    ringWin.length,
    (i, d) => {
      const [a, z] = ringWin[i];
      const rr = R + Math.sqrt(r * r - z * z) + 0.001;
      d.position.set(Math.cos(a) * rr, Math.sin(a) * rr, z);
      d.rotation.z = a;
      const p = rnd();
      return p < 0.7 ? 0xbfefff : p < 0.88 ? 0xffe2a8 : 0x1f2937;
    },
  ));

  /* ---------------------- Pannelli solari articolati ---------------------- */
  const panelGeo = new THREE.BoxGeometry(0.62, 0.016, 0.72);
  const panelMats = [panelBack, panelBack, panelCells, panelBack, panelBack, panelBack]; // celle su +Y
  const rimXGeo = new THREE.BoxGeometry(0.63, 0.024, 0.016);
  const rimZGeo = new THREE.BoxGeometry(0.016, 0.024, 0.72);
  const bracketGeo = new THREE.BoxGeometry(0.08, 0.03, 0.08);
  const boomGeo = new THREE.CylinderGeometry(0.026, 0.026, 1, 12);
  const hingeGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.72, 10);
  for (const side of [-1, 1]) {
    const array = new THREE.Group();
    array.name = side < 0 ? 'SolarArrayL' : 'SolarArrayR';
    array.position.set(0, 0.08, -0.72);
    exterior.add(array);

    // Giunto rotante con scatola di alloggiamento
    const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 32), hullDark);
    joint.rotation.z = Math.PI / 2;
    joint.position.x = side * 0.31;
    array.add(joint);
    const jointRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.01, 8, 32), accent);
    jointRing.rotation.y = Math.PI / 2;
    jointRing.position.x = side * 0.345;
    array.add(jointRing);
    array.add(add(new THREE.Mesh(roundedBoxGeometry(0.1, 0.1, 0.14, 0.015), titanium), side * 0.385, -0.01, 0, array));

    // Trave
    array.add(placeBetween(new THREE.Mesh(boomGeo, trussMat), v(side * 0.36, -0.03, 0), v(side * 2.7, -0.03, 0)));

    // Pannelli
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Group();
      p.position.x = side * (1.05 + i * 0.64);
      p.rotation.y = side * 0.04;
      array.add(p);
      p.add(new THREE.Mesh(panelGeo, panelMats));
      for (const z of [-0.364, 0.364]) {
        const rim = new THREE.Mesh(rimXGeo, trussMat);
        rim.position.z = z;
        p.add(rim);
      }
      for (const x of [-0.315, 0.315]) {
        const rim = new THREE.Mesh(rimZGeo, trussMat);
        rim.position.x = x;
        p.add(rim);
      }
      const bracket = new THREE.Mesh(bracketGeo, hullDark);
      bracket.position.y = -0.022;
      p.add(bracket);
    }
    // Cerniere di articolazione tra i pannelli
    for (let i = 0; i < 4; i++) {
      const hinge = new THREE.Mesh(hingeGeo, hullDark);
      hinge.rotation.x = Math.PI / 2;
      hinge.position.set(side * (1.05 + i * 0.64 - 0.32), 0.003, 0);
      hinge.rotation.set(Math.PI / 2, 0, 0);
      array.add(hinge);
    }
    // Tiranti dal giunto al primo pannello
    for (const z of [-0.33, 0.33]) {
      array.add(placeBetween(new THREE.Mesh(strutGeo, trussMat), v(side * 0.4, -0.01, 0), v(side * 0.73, 0.0, z)));
    }

    // Luci di navigazione (rossa a sinistra, verde a destra) + strobo
    const navColor = side < 0 ? 0xff3344 : 0x33ff88;
    const nav = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 12, 8),
      new THREE.MeshBasicMaterial({ color: navColor, toneMapped: false }),
    );
    nav.position.set(side * 2.72, -0.03, 0);
    array.add(nav);
    nav.add(glowSprite(navColor, 0.32, 0.8));
    const strobe = glowSprite(0xffffff, 0.5);
    strobe.position.set(side * 2.72, 0.02, 0);
    array.add(strobe);
    blinker(strobe, 1.4, side < 0 ? 0 : 0.5);
  }

  /* ---------------------- Radiatori ---------------------- */
  const radPanelGeo = new THREE.BoxGeometry(0.72, 0.014, 0.5);
  const pipeGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.74, 10);
  const armGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 8);
  for (const side of [-1, 1]) {
    const rad = new THREE.Group();
    rad.position.set(side * 0.48, -0.34, -0.55);
    rad.rotation.z = side * 0.18;
    exterior.add(rad);
    rad.add(new THREE.Mesh(radPanelGeo, radiatorMat));
    for (const z of [-0.255, 0.255]) {
      const pipe = new THREE.Mesh(pipeGeo, trussMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.z = z;
      rad.add(pipe);
    }
    for (const x of [-0.24, 0, 0.24]) { // traversine di irrigidimento
      add(new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.02, 0.5), trussMat), x, 0, 0, rad);
    }
    for (const z of [-0.7, -0.4]) {
      exterior.add(placeBetween(new THREE.Mesh(armGeo, trussMat), v(side * 0.16, -0.22, z), v(side * 0.13, -0.41, z)));
    }
  }

  /* ---------------------- RCS (propulsori di assetto) ---------------------- */
  const rcsBodyGeo = roundedBoxGeometry(0.06, 0.035, 0.06, 0.008);
  const rcsNozGeo = new THREE.CylinderGeometry(0.012, 0.006, 0.026, 10);
  const RCS_DIRS = [
    [0.04, 0, 0, 0, -Math.PI / 2],
    [-0.04, 0, 0, 0, Math.PI / 2],
    [0, 0, 0.04, Math.PI / 2, 0],
    [0, 0, -0.04, -Math.PI / 2, 0],
  ];
  for (const z of [0.12, -0.9]) {
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      const rr = hullRadius(z) + 0.01;
      const quad = new THREE.Group();
      quad.position.set(Math.cos(a) * rr, Math.sin(a) * rr, z);
      quad.rotation.z = a - Math.PI / 2; // +Y locale = radiale verso l'esterno
      exterior.add(quad);
      quad.add(new THREE.Mesh(rcsBodyGeo, hullDark));
      for (const [x, y, zz, rx, rz] of RCS_DIRS) {
        const n = new THREE.Mesh(rcsNozGeo, nozzleMat);
        n.position.set(x, y, zz);
        n.rotation.set(rx, 0, rz);
        quad.add(n);
      }
    }
  }

  /* ---------------------- Motori e fiamme ---------------------- */
  const flames = [];
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc, vertexColors: true, transparent: true, opacity: 0.38,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const BASE_FLAME_OPACITY = flameMat.opacity;
  const flameGeo = flameGeometry(0.14, 0.95, -0.475, 0.85);
  const coreGeo = flameGeometry(0.07, 0.55, -0.475, 1.25);
  const nacelleGeo = latheZ([
    [0.0, -1.13], [0.13, -1.13], [0.148, -1.09], [0.155, -1.0], [0.15, -0.9], [0.125, -0.84], [0.07, -0.805], [0.0, -0.8],
  ], 40);
  const bellPts = [[0.17, -1.36], [0.152, -1.31], [0.128, -1.25], [0.1, -1.18], [0.08, -1.13], [0.074, -1.1]];
  const bellGeo = latheZ(bellPts, 40);
  const linerGeo = latheZ(bellPts.map(([rr, z]) => [rr * 0.9, z]), 40);
  const throatMat = new THREE.MeshBasicMaterial({ color: 0xbfefff, toneMapped: false });
  const actuatorGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 8);
  const finGeo = new THREE.BoxGeometry(0.05, 0.008, 0.14);

  const engineLight = new THREE.PointLight(0x66ccff, 0.65, 1.1);
  engineLight.position.set(0, 0, -1.45);
  exterior.add(engineLight);

  // Piastra di spinta posteriore
  const thrustPlate = add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.05, 32), hullDark), 0, 0, -1.04);
  thrustPlate.rotation.x = Math.PI / 2;
  // Ugello ausiliario centrale
  add(new THREE.Mesh(latheZ([[0.06, -1.2], [0.05, -1.17], [0.04, -1.1], [0.036, -1.06]], 24), nozzleMat));
  add(new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.005, 6, 24), ledCyan), 0, 0, -1.19);

  for (const side of [-1, 1]) {
    const x = side * 0.3;
    const y = -0.03;
    add(new THREE.Mesh(nacelleGeo, hull), x, y, 0);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.153, 0.012, 8, 48), accent), x, y, -0.97);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.008, 8, 48), accent), x, y, -1.06);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.007, 8, 48), hullDark), x, y, -0.86);
    add(new THREE.Mesh(bellGeo, nozzleMat), x, y, 0);
    add(new THREE.Mesh(linerGeo, linerMat), x, y, 0);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.01, 8, 48), hullDark), x, y, -1.36);
    const throat = add(new THREE.Mesh(new THREE.CircleGeometry(0.076, 32), throatMat), x, y, -1.102);
    throat.rotation.y = Math.PI; // rivolto all'indietro
    // Iniettori concentrici sulla gola
    for (const rr of [0.03, 0.055]) {
      add(new THREE.Mesh(new THREE.TorusGeometry(rr, 0.004, 6, 32), hullDark), x, y, -1.105).rotation.y = Math.PI;
    }
    // Anelli luminosi interni e nervature di raffreddamento esterne
    for (const [z, rr] of [[-1.18, 0.1], [-1.25, 0.128], [-1.31, 0.152]]) {
      add(new THREE.Mesh(new THREE.TorusGeometry(rr * 0.88, 0.004, 6, 40), ledCyan), x, y, z);
      add(new THREE.Mesh(new THREE.TorusGeometry(rr + 0.004, 0.006, 6, 40), hullDark), x, y, z);
    }
    // Alette di raffreddamento sulla gondola
    exterior.add(makeInstanced(finGeo, titanium, 12, (i, d) => {
      const a = (i / 12) * TAU;
      d.position.set(x + Math.cos(a) * 0.178, y + Math.sin(a) * 0.178, -0.93);
      d.rotation.z = a;
    }));
    // Linee di alimentazione propellente
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU + 0.5;
      const c = Math.cos(a);
      const s = Math.sin(a);
      exterior.add(new THREE.Mesh(tubeGeo([
        v(x + c * 0.15, y + s * 0.15, -0.82),
        v(x + c * 0.166, y + s * 0.166, -0.95),
        v(x + c * 0.16, y + s * 0.16, -1.07),
        v(x + c * 0.11, y + s * 0.11, -1.14),
      ], 0.007, 6, 24), gold));
      add(new THREE.Mesh(roundedBoxGeometry(0.04, 0.03, 0.04, 0.008), hullDark), x + c * 0.15, y + s * 0.15, -0.85).rotation.z = a;
    }
    // Tiranti di collegamento scafo-gondola
    exterior.add(placeBetween(new THREE.Mesh(strutGeo, trussMat), v(side * 0.12, 0.26, -0.8), v(x, y + 0.13, -1.0)));
    exterior.add(placeBetween(new THREE.Mesh(strutGeo, trussMat), v(side * 0.12, -0.26, -0.8), v(x, y - 0.13, -1.0)));

    // Attuatori del gimbal
    for (const dy of [-0.07, 0.07]) {
      exterior.add(placeBetween(
        new THREE.Mesh(actuatorGeo, trussMat),
        v(x - side * 0.13, y + dy, -1.06), v(x - side * 0.1, y + dy * 0.9, -1.2),
      ));
    }

    // Fiamma (stessa posizione/rotazione dell'originale)
    const flame = add(new THREE.Mesh(flameGeo, flameMat), x, y, -1.72);
    flame.rotation.x = -Math.PI / 2;
    flame.name = 'EngineFlame';
    flame.renderOrder = 3;
    flames.push(flame);

    // Nucleo caldo e "shock diamonds": figli della fiamma, seguono scala/visibilità
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xe6f9ff, vertexColors: true, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.renderOrder = 4;
    core.raycast = () => {};
    flame.add(core);
    const diamonds = [[-0.3, 0.13], [-0.12, 0.1], [0.05, 0.07]].map(([yy, s]) => {
      const d = glowSprite(0xcff4ff, s, 0.5);
      d.position.y = yy;
      flame.add(d);
      return d;
    });
    core.onBeforeRender = () => {
      const k = (flame.material?.opacity ?? BASE_FLAME_OPACITY) / BASE_FLAME_OPACITY;
      coreMat.opacity = Math.min(1, 0.85 * k);
      for (const d of diamonds) if (d.material) d.material.opacity = Math.min(1, 0.5 * k);
    };

    // Bagliore all'uscita dell'ugello + intensità della luce motore
    const exhaustGlow = glowSprite(0x7dd3fc, 0.55, 0.6);
    exhaustGlow.position.set(x, y, -1.38);
    exterior.add(exhaustGlow);
    if (exhaustGlow.material) {
      exhaustGlow.onBeforeRender = () => {
        const k = flame.visible ? (flame.material?.opacity ?? BASE_FLAME_OPACITY) / BASE_FLAME_OPACITY : 0;
        exhaustGlow.material.opacity = Math.min(1, 0.6 * k);
        exhaustGlow.scale.setScalar(0.55 * (0.6 + 0.4 * flame.scale.y));
        engineLight.intensity = 0.65 * k;
      };
    }
  }

  // Strobo di coda e ventrale
  const tailStrobe = glowSprite(0xffffff, 0.45);
  tailStrobe.position.set(0, 0.1, -1.08);
  exterior.add(tailStrobe);
  blinker(tailStrobe, 1.4, 0.25);
  const bellyStrobe = glowSprite(0xff5566, 0.35);
  bellyStrobe.position.set(0, -0.34, -0.3);
  exterior.add(bellyStrobe);
  blinker(bellyStrobe, 2.2, 0.6, 0.12);

  /* ---------------------- Chiusura ---------------------- */
  enableShadows(exterior);

  const cockpit = createCockpit();
  cockpit.visible = false;
  ship.add(cockpit);

  ship.userData = { flames, habitatRing, beacon, exterior, cockpit };
  return ship;
}

/* =============================================================================
 * CABINA DI PILOTAGGIO
 * Posizioni e orientamenti degli elementi principali identici all'originale.
 * ============================================================================= */
function createCockpit() {
  const T = getTextures();
  const cockpit = new THREE.Group();
  cockpit.name = 'CockpitInterior';

  // Materiali opachi: niente riflessi bruciati da luci vicine o environment map
  const matte = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({
    color: new THREE.Color(color).multiplyScalar(0.55),
    metalness: Math.min(metalness, 0.15),
    roughness: Math.max(roughness, 0.8),
    envMapIntensity: 0.05,
    ...extra,
  });
  const frameMat = matte(0x1a2230, 0.25, 0.78);
  const panelMat = matte(0x222b38, 0.2, 0.8);
  const trimMat = matte(0x3b4554, 0.35, 0.6);
  const accentMat = matte(0xff7a2f, 0.1, 0.55, { emissive: 0x1a0700 });
  const gripMat = matte(0x0b0f17, 0.05, 0.9);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x12665f, toneMapped: false });

  const fallback = [0x0ea5e9, 0x22c55e, 0xf59e0b];
  const screenMats = fallback.map((color, i) => {
    const map = T.screens?.[i] ?? null;
    return new THREE.MeshBasicMaterial({
      map,
      color: map ? 0xa8a8a8 : color, // leggermente attenuati per evitare bloom eccessivo
      transparent: true,
      opacity: map ? 0.97 : 0.42,
      toneMapped: false,
    });
  });

  const add = (mesh, x, y, z, rx = 0, ry = 0, rz = 0, parent = cockpit) => {
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    parent.add(mesh);
    return mesh;
  };

  // Schermo leggibile da entrambi i lati, con cornice opzionale
  const screen = (w, h, mat, bezel = true) => {
    const g = new THREE.Group();
    const geo = new THREE.PlaneGeometry(w, h);
    const off = bezel ? 0.0062 : 0.0005;
    if (bezel) g.add(new THREE.Mesh(roundedBoxGeometry(w + 0.03, h + 0.03, 0.012, 0.006), trimMat));
    const front = new THREE.Mesh(geo, mat);
    front.position.z = off;
    g.add(front);
    const back = new THREE.Mesh(geo, mat);
    back.position.z = -off;
    back.rotation.y = Math.PI;
    g.add(back);
    return g;
  };

  // Cruscotto: inclinato verso il pilota; schermi e pulsanti montati SULLA faccia frontale
  const dash = add(new THREE.Mesh(roundedBoxGeometry(1.55, 0.56, 0.12, 0.03), panelMat), 0, -0.32, 1.0, 0.6);
  const FACE = -0.067; // appena davanti alla faccia rivolta al pilota (z locale -0.06)
  add(new THREE.Mesh(roundedBoxGeometry(1.6, 0.035, 0.18, 0.012), trimMat), 0, 0.29, 0, 0, 0, 0, dash);
  add(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.006, 0.006), ledMat), 0, 0.255, -0.063, 0, 0, 0, dash);
  add(screen(0.48, 0.27, screenMats[0]), -0.43, 0.09, FACE, 0, Math.PI, 0, dash);
  add(screen(0.52, 0.3, screenMats[1]), 0.08, 0.09, FACE, 0, Math.PI, 0, dash);
  add(screen(0.34, 0.24, screenMats[2]), 0.55, 0.09, FACE, 0, Math.PI, 0, dash);

  // Pulsanti con ghiera (istanziati) sotto gli schermi
  const btnColors = [0x2a9fd6, 0x3fbf6e, 0xd9a520, 0xd65a5a];
  const placeBtn = z => (i, d) => {
    d.position.set(-0.56 + (i % 9) * 0.14, -0.14 - Math.floor(i / 9) * 0.08, z);
    d.rotation.x = -Math.PI / 2; // asse del cilindro verso il pilota
  };
  dash.add(makeInstanced(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 20), trimMat, 18, placeBtn(-0.064)));
  dash.add(makeInstanced(
    new THREE.CylinderGeometry(0.018, 0.016, 0.014, 20),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    18,
    (i, d) => { placeBtn(-0.07)(i, d); return btnColors[i % 4]; },
  ));

  // Console laterali con schermo e interruttori
  const toggleBase = new THREE.BoxGeometry(0.032, 0.012, 0.032);
  const toggleLever = new THREE.CylinderGeometry(0.004, 0.004, 0.035, 8);
  for (const side of [-1, 1]) {
    const con = add(new THREE.Mesh(roundedBoxGeometry(0.42, 0.28, 0.9, 0.03), panelMat), side * 0.82, -0.48, 0.58, 0, -side * 0.22);
    add(screen(0.26, 0.16, screenMats[side < 0 ? 0 : 2]), 0, 0.147, 0.18, -Math.PI / 2, 0, 0, con);
    for (let k = 0; k < 8; k++) {
      const tx = -0.12 + (k % 4) * 0.08;
      const tz = -0.12 - Math.floor(k / 4) * 0.12;
      add(new THREE.Mesh(toggleBase, trimMat), tx, 0.146, tz, 0, 0, 0, con);
      add(new THREE.Mesh(toggleLever, k % 3 ? trimMat : accentMat), tx, 0.165, tz, k % 2 ? 0.35 : -0.35, 0, 0, con);
    }
  }

  // Montanti del finestrino e archi
  add(new THREE.Mesh(roundedBoxGeometry(0.09, 1.35, 0.09, 0.02), frameMat), -0.82, 0.18, 1.02, 0, 0, -0.18);
  add(new THREE.Mesh(roundedBoxGeometry(0.09, 1.35, 0.09, 0.02), frameMat), 0.82, 0.18, 1.02, 0, 0, 0.18);
  add(new THREE.Mesh(roundedBoxGeometry(0.07, 1.05, 0.07, 0.015), frameMat), 0, 0.42, 1.08);
  const arch = add(new THREE.Mesh(roundedBoxGeometry(1.78, 0.1, 0.1, 0.02), frameMat), 0, 0.82, 1.0);
  const archLed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.008, 0.008), ledMat);
  archLed.position.set(0, -0.054, -0.03);
  arch.add(archLed);

  // HUD olografici (uno per pilota, ai lati del montante centrale)
  if (T.hud) {
    const hudMat = new THREE.MeshBasicMaterial({
      map: T.hud, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    for (const x of [-0.42, 0.42]) add(screen(0.5, 0.31, hudMat, false), x, 0.24, 1.0);
  }

  // Cloche
  for (const side of [-1, 1]) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.07, 20), gripMat), side * 0.46, -0.76, 0.66);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 12), frameMat), side * 0.48, -0.55, 0.72, -0.35, 0, side * 0.12);
    const grip = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.08, 6, 16), gripMat), side * 0.51, -0.36, 0.79, -0.35, 0, side * 0.12);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), accentMat), 0, 0.075, 0, 0, 0, 0, grip);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.03, 0.02), accentMat), 0, 0.01, 0.045, 0, 0, 0, grip);
  }

  // Piedistallo centrale con manette
  const ped = add(new THREE.Mesh(roundedBoxGeometry(0.26, 0.22, 0.46, 0.03), panelMat), 0, -0.66, 0.68);
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), trimMat), s * 0.05, 0.16, 0, 0.4, 0, 0, ped);
    add(new THREE.Mesh(roundedBoxGeometry(0.05, 0.025, 0.03, 0.008), accentMat), s * 0.05, 0.228, 0.028, 0, 0, 0, ped);
  }
  // Proiettore olografico sul piedistallo
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.02, 20), trimMat), 0, 0.118, -0.1, 0, 0, 0, ped);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.004, 6, 24), ledMat), 0, 0.13, -0.1, Math.PI / 2, 0, 0, ped);
  const holoCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.14, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x5eead4, transparent: true, opacity: 0.08, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }),
  );
  holoCone.raycast = () => {};
  add(holoCone, 0, 0.2, -0.1, 0, 0, 0, ped);
  // Interruttori sul fianco anteriore del piedistallo
  ped.add(makeInstanced(
    new THREE.BoxGeometry(0.02, 0.012, 0.012),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    6,
    (i, d) => {
      d.position.set(-0.075 + i * 0.03, 0.112, 0.12);
      return btnColors[i % 4];
    },
  ));

  /* ---------------- Guscio della cabina (geometria custom) ---------------- */
  const CAB = { x: 0.96, floor: -0.78, ceil: 0.96, front: 1.06, rear: -1.3 };
  const SHOW_SEATS = true;
  const depth = CAB.front - CAB.rear;
  const midZ = (CAB.front + CAB.rear) / 2;
  const height = CAB.ceil - CAB.floor;
  const midY = (CAB.ceil + CAB.floor) / 2;
  const plate = plateTexture();
  const wallMat = matte(0x2b3545, 0.35, 0.62, { bumpMap: T.hullBump ?? null, bumpScale: 0.6 });
  const wallMatDS = wallMat.clone();
  wallMatDS.side = THREE.DoubleSide;
  const floorMat = matte(0x1a212b, 0.5, 0.55, { bumpMap: plate, bumpScale: 1.5 });
  const softLight = new THREE.MeshBasicMaterial({ color: 0x4f7189, toneMapped: false });

  // Rivestimento continuo: pavimento, pareti e soffitto in un'unica superficie curva con nervature
  cockpit.add(new THREE.Mesh(
    cabinLinerGeometry({ hw: CAB.x + 0.03, hh: height / 2 + 0.03, cy: midY, z0: CAB.rear, z1: CAB.front }),
    wallMat,
  ));

  // Pavimento in lamiera striata + guide LED
  add(new THREE.Mesh(new THREE.PlaneGeometry(CAB.x * 2, depth), floorMat), 0, CAB.floor, midZ, -Math.PI / 2);
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(roundedBoxGeometry(0.03, 0.012, depth - 0.1, 0.004), trimMat), s * 0.78, CAB.floor + 0.006, midZ);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.004, depth - 0.14), ledMat), s * 0.78, CAB.floor + 0.013, midZ);
  }

  // Pannelli luminosi del soffitto, a filo con il rivestimento
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(roundedBoxGeometry(0.2, 0.012, depth * 0.7, 0.005), softLight), s * 0.38, CAB.ceil + 0.026, midZ - 0.1);
  }

  // Pannello sopraelevato con indicatori
  add(new THREE.Mesh(roundedBoxGeometry(0.8, 0.05, 0.46, 0.015), panelMat), 0, CAB.ceil - 0.02, 0.5);
  cockpit.add(makeInstanced(
    new THREE.BoxGeometry(0.03, 0.006, 0.03),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    16,
    (i, d) => {
      d.position.set(-0.3 + (i % 8) * 0.085, CAB.ceil - 0.048, 0.4 + Math.floor(i / 8) * 0.12);
      return btnColors[i % 4];
    },
  ));

  // Tubazioni lungo gli spigoli alti, con fascette di fissaggio
  const clampGeo = new THREE.TorusGeometry(0.026, 0.008, 8, 20);
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const z = CAB.rear + 0.1 + (i / 8) * (depth - 0.2);
      pts.push(new THREE.Vector3(s * 0.8, 0.8 + Math.sin(i * 1.3) * 0.012, z));
    }
    cockpit.add(new THREE.Mesh(tubeGeo(pts, 0.018, 12, 80), trimMat));
    cockpit.add(new THREE.Mesh(tubeGeo(pts.map(p => p.clone().add(new THREE.Vector3(s * -0.07, -0.035, 0))), 0.01, 8, 80), accentMat));
    cockpit.add(makeInstanced(clampGeo, frameMat, 6, (i, d) => {
      d.position.set(s * 0.8, 0.8, CAB.rear + 0.25 + i * ((depth - 0.5) / 5));
    }));
  }

  // Pareti laterali: consolle bassa con profilo estruso, striscia LED, corrimano
  const consoleShape = new THREE.Shape();
  consoleShape.moveTo(0, -0.15);
  consoleShape.lineTo(0.12, -0.15);
  consoleShape.quadraticCurveTo(0.15, -0.15, 0.15, -0.12);
  consoleShape.lineTo(0.15, 0.05);
  consoleShape.bezierCurveTo(0.15, 0.12, 0.1, 0.15, 0.02, 0.15);
  consoleShape.lineTo(0, 0.15);
  consoleShape.closePath();
  const consoleGeo = extrudeShape(consoleShape, depth - 0.6, 0.012);
  consoleGeo.rotateY(Math.PI / 2); // l'estrusione ora corre lungo Z
  for (const side of [-1, 1]) {
    const wx = side * (CAB.x + 0.02);
    const con = add(new THREE.Mesh(consoleGeo, panelMat), wx, -0.55, midZ - 0.15);
    con.scale.x = -side; // il lato sporgente guarda sempre verso l'interno
    add(new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, depth - 0.7), ledMat), wx - side * 0.14, -0.43, midZ - 0.15);
    const rail = add(
      new THREE.Mesh(tubeGeo([
        new THREE.Vector3(wx - side * 0.1, 0.3, CAB.rear + 0.3),
        new THREE.Vector3(wx - side * 0.12, 0.3, midZ),
        new THREE.Vector3(wx - side * 0.1, 0.3, CAB.front - 0.2),
      ], 0.014, 10, 40), trimMat),
      0, 0, 0,
    );
    rail.raycast = () => {};
  }

  // Paratia posteriore con portello ad arco (estruso con bevel) e barre di rinforzo
  const archShape = (w, h) => {
    const s = new THREE.Shape();
    const r = w / 2;
    s.moveTo(-r, 0);
    s.lineTo(r, 0);
    s.lineTo(r, h - r);
    s.absarc(0, h - r, r, 0, Math.PI, false);
    s.lineTo(-r, 0);
    return s;
  };
  add(new THREE.Mesh(new THREE.PlaneGeometry(CAB.x * 2, height), wallMat), 0, midY, CAB.rear);
  add(new THREE.Mesh(extrudeShape(archShape(0.7, 1.3), 0.03, 0.012), trimMat), 0, CAB.floor, CAB.rear + 0.03);
  add(new THREE.Mesh(extrudeShape(archShape(0.56, 1.18), 0.03, 0.01), frameMat), 0, CAB.floor + 0.04, CAB.rear + 0.06);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.012, 0.006), ledMat), 0, CAB.floor + 1.0, CAB.rear + 0.1);
  cockpit.add(makeInstanced(new THREE.BoxGeometry(0.9, 0.04, 0.04), frameMat, 3, (i, d) => {
    d.position.set(0, CAB.floor + 0.35 + i * 0.5, CAB.rear + 0.03);
  }));

  // Rack elettronici ai lati del portello, con LED di stato
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(roundedBoxGeometry(0.22, 1.2, 0.12, 0.015), panelMat), s * 0.68, CAB.floor + 0.62, CAB.rear + 0.1);
  }
  cockpit.add(makeInstanced(
    new THREE.BoxGeometry(0.03, 0.012, 0.006),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    24,
    (i, d) => {
      const s = i < 12 ? -1 : 1;
      const k = i % 12;
      d.position.set(s * 0.68 + ((k % 3) - 1) * 0.06, CAB.floor + 0.2 + Math.floor(k / 3) * 0.26, CAB.rear + 0.165);
      return btnColors[(i * 7) % 4];
    },
  ));

  // Cornice del finestrino: un'unica estrusione con foro sagomato
  const frameOuter = new THREE.Shape();
  frameOuter.moveTo(-1.0, -0.82);
  frameOuter.lineTo(1.0, -0.82);
  frameOuter.lineTo(1.0, 1.0);
  frameOuter.lineTo(-1.0, 1.0);
  frameOuter.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-0.8, -0.16);
  hole.lineTo(0.8, -0.16);
  hole.quadraticCurveTo(0.84, -0.16, 0.83, -0.12);
  hole.lineTo(0.68, 0.74);
  hole.quadraticCurveTo(0.67, 0.78, 0.63, 0.78);
  hole.lineTo(-0.63, 0.78);
  hole.quadraticCurveTo(-0.67, 0.78, -0.68, 0.74);
  hole.lineTo(-0.83, -0.12);
  hole.quadraticCurveTo(-0.84, -0.16, -0.8, -0.16);
  frameOuter.holes.push(hole);
  add(new THREE.Mesh(extrudeShape(frameOuter, 0.05, 0.015), wallMatDS), 0, 0, CAB.front + 0.03);

  // Parabrezza: appena percepibile
  const windshield = add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.38),
      new THREE.MeshStandardMaterial({
        color: 0x9fd8ff, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.05,
        depthWrite: false, side: THREE.DoubleSide,
      }),
    ),
    0, 0.18, CAB.front + 0.02,
  );
  windshield.raycast = () => {};

  // Fasci di cavi dal cruscotto al pavimento
  for (const s of [-0.55, 0, 0.55]) {
    for (let k = 0; k < 3; k++) {
      const x = s + (k - 1) * 0.02;
      cockpit.add(new THREE.Mesh(tubeGeo([
        new THREE.Vector3(x, -0.62, 0.98),
        new THREE.Vector3(x + 0.01, -0.7, 0.9),
        new THREE.Vector3(x, CAB.floor + 0.2, 0.88),
        new THREE.Vector3(x, CAB.floor + 0.01, 0.8),
      ], 0.007, 6, 24), k === 1 ? accentMat : frameMat));
    }
  }

  // Sedili profilati
  if (SHOW_SEATS) {
    const seatMat = matte(0x39424f, 0.05, 0.92);
    const seatGeo = seatGeometry(0.46);
    const baseGeo = new THREE.LatheGeometry(
      [[0.0, 0], [0.11, 0], [0.12, 0.02], [0.05, 0.06], [0.045, 0.1], [0.07, 0.12], [0.0, 0.12]]
        .map(([r, y]) => new THREE.Vector2(r, y)),
      32,
    );
    const armGeo = roundedBoxGeometry(0.06, 0.05, 0.3, 0.02);
    for (const side of [-1, 1]) {
      const seat = new THREE.Group();
      seat.position.set(side * 0.5, CAB.floor, 0.25);
      cockpit.add(seat);
      add(new THREE.Mesh(baseGeo, frameMat), 0, 0, 0, 0, 0, 0, seat);
      add(new THREE.Mesh(seatGeo, seatMat), 0, 0.1, 0, 0, 0, 0, seat);
      for (const s of [-1, 1]) {
        add(new THREE.Mesh(armGeo, trimMat), s * 0.27, 0.42, 0.02, 0, 0, 0, seat);
        // cinghie del cinque punti
        add(new THREE.Mesh(tubeGeo([
          new THREE.Vector3(s * 0.12, 1.0, -0.32),
          new THREE.Vector3(s * 0.1, 0.65, -0.22),
          new THREE.Vector3(s * 0.04, 0.4, -0.04),
        ], 0.012, 6, 16), accentMat), 0, 0, 0, 0, 0, 0, seat);
      }
    }
  }

  // Luci: sopra/dietro il pilota, morbide, lontane dai montanti
  const cockpitLight = new THREE.PointLight(0x9be7ff, 0.12, 2.2, 2);
  cockpitLight.position.set(0, 0.6, 0.05);
  cockpit.add(cockpitLight);
  const dashLight = new THREE.PointLight(0xffb86b, 0.04, 0.8, 2);
  dashLight.position.set(0, -0.35, 0.6);
  cockpit.add(dashLight);

  return cockpit;
}

/* =============================================================================
 * TRAIETTORIA (invariata)
 * ============================================================================= */
export function createTrajectoryLine(points) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: 0xffb86b,
    transparent: true,
    opacity: 0.42,
  });
  const line = new THREE.Line(geometry, material);
  line.name = 'MissionTrajectory';
  return line;
}