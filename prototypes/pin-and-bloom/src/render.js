// Scene drawing with zero assets. A backend draws pictures: WebGL2 (src/gl.js) or the 2D canvas below as the automatic fallback.
// Every picture is painted once into a small canvas (here and in src/art.js) and then drawn as a texture.
import { WORLD_W, WORLD_H, cavitySteps, MASK_CELL, MASK_W, MASK_H } from './geometry.js';
import { WALL_T, R as PR } from './sim.js';
import { createGL } from './gl.js';
import { FONT_NAME } from './font.js';
import * as ART from './art.js';

const font = px => `700 ${px}px ${FONT_NAME}, "Trebuchet MS", system-ui, sans-serif`;
const textDir = s => /[\u0600-\u06FF]/.test(s) ? 'rtl' : 'ltr'; // Arabic text runs right to left; Latin words (the logo) stay left to right
const COL = { ink: '#2a1d12', rim: '#f2e3bd', rimHi: '#fff7dc', hole: '#33241a', holeLine: '#3d2c20', soil: '#6b4326', ring: '#e8ab1f', pin: '#d9a11c', pinHi: '#ffe08a' };
let B = null, canvas = null, levelArt = null, bgArt = {};
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

// ---- 2D canvas backend (fallback) ----
function createC2D(c) {
  const g = c.getContext('2d'), scaledOf = new WeakMap(); let sx = 0, sy = 0, small, sg, pix, px32, bx = [0, 0, -1, -1], frameNo = 0, made = 0, warming = false;
  const FC = 8, FW = WORLD_W / FC, FH = WORLD_H / FC, KR = 3, KS = 7, T = 0.3, f0 = new Float32Array(FW * FH), f1 = new Float32Array(FW * FH), f2 = new Float32Array(FW * FH), f3 = new Float32Array(FW * FH), FS = [f0, f1, f2, f3], ker = new Float32Array(KS * KS);
  for (let y = -KR; y <= KR; y++) for (let x = -KR; x <= KR; x++) { const d = (x * x + y * y) / 12.25; ker[(y + KR) * KS + x + KR] = d < 1 ? (1 - d) * (1 - d) : 0; }
  const BODYC = [0xd68f2f, 0x1c56de, 0x2e5480, 0xfff0dfd4], TOPC = [0xf8d696, 0x46b4fa, 0x5285b3, 0xffffffff]; // ABGR: water, lava, mud, snow
  const cssOf = new Map(), css = (q, a) => { const k = (q[0] * 255 | 0) << 16 | (q[1] * 255 | 0) << 8 | (q[2] * 255 | 0); let c = cssOf.get(k); if (!c) { c = `rgb(${k >> 16},${k >> 8 & 255},${k & 255})`; cssOf.set(k, c); } g.globalAlpha = a; return c; }; // the colour text is made once; alpha goes through globalAlpha
  return {
    kind: 'canvas2d',
    begin() { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#5c9443'; g.fillRect(0, 0, WORLD_W, WORLD_H); sx = sy = 0; frameNo++; made = 0; },
    setWarm(v) { warming = v; }, warm() { }, destroy() { },
    camera() { }, // no camera moves here: a zoom makes every picture a resample, which is slow without a GPU
    shake(x, y) { sx = x; sy = y; },
    img(src, x, y, w, h, rot = 0, alpha = 1, ax = 0.5, ay = 0.5, add = false) {
      if (w > 0 && Math.abs(w - src.width) >= src.width * 0.13) { // scaling every frame is slow without a GPU: scale once, reuse
        const q = Math.max(8, Math.round(w / 6) * 6); let m = scaledOf.get(src); if (!m) { m = new Map(); scaledOf.set(src, m); }
        // A copy is made when this size was asked in three frames in a row (a size that stays), never for a size that only
        // passes by in an animation. At most one copy is made in one frame. While warming, a copy is made at once.
        let c2 = m.get(q);
        if (!c2 || c2.hits !== undefined) {
          const e = c2 || { hits: 0, frame: -1 }; if (e.frame !== frameNo) { e.hits = e.frame === frameNo - 1 ? e.hits + 1 : 1; e.frame = frameNo; }
          if (m.size > 24) m.clear(); m.set(q, e); c2 = null;
          if (warming || (e.hits >= 3 && made < 1)) { made++; c2 = cv(q, Math.max(1, q * h / w)); const t = c2.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(src, 0, 0, c2.width, c2.height); m.set(q, c2); }
        }
        if (c2) { src = c2; w = c2.width; h = c2.height; } // drawn 1:1 from the copy
      }
      else if (w > 0) { w = src.width; h = src.height; } // skip small pulse scaling: it costs a resample
      if (Math.abs(rot) < 0.09) rot = 0;                                                             // and skip small sways
      x = Math.round(x); y = Math.round(y);
      g.globalAlpha = alpha; if (add) g.globalCompositeOperation = 'lighter';
      if (rot) { g.save(); g.translate(x + sx, y + sy); g.rotate(rot); g.drawImage(src, -ax * w, -ay * h, w, h); g.restore(); } else g.drawImage(src, x + sx - ax * w, y + sy - ay * h, w, h);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    },
    dot(x, y, r, q, alpha, add) { if (add) return; g.fillStyle = css(q, alpha); g.beginPath(); g.arc(x + sx, y + sy, r, 0, 7); g.fill(); g.globalAlpha = 1; },
    box(x, y, w, h, rot, q, alpha) { g.fillStyle = css(q, alpha); g.save(); g.translate(x + sx, y + sy); g.rotate(rot); g.fillRect(-w / 2, -h / 2, w, h); g.restore(); g.globalAlpha = 1; },
    fill(q, alpha) { g.fillStyle = css(q, alpha); g.fillRect(0, 0, WORLD_W, WORLD_H); g.globalAlpha = 1; },
    forget() { },
    liquid(w) {
      if (!small) { small = cv(FW, FH); sg = small.getContext('2d'); pix = sg.createImageData(FW, FH); px32 = new Uint32Array(pix.data.buffer); }
      for (let y = bx[1]; y <= bx[3]; y++) { const r = y * FW; for (const f of FS) f.fill(0, r + bx[0], r + bx[2] + 1); px32.fill(0, r + bx[0], r + bx[2] + 1); }
      let x0 = FW, x1 = 0, y0 = FH, y1 = 0;
      for (let i = 0; i < w.n; i++) {
        if (!w.alive[i]) continue; const cx = w.x[i] / FC | 0, cy = w.y[i] / FC | 0, f = FS[w.type[i]];
        if (cx < KR + 1 || cy < KR + 2 || cx >= FW - KR - 1 || cy >= FH - KR - 1) continue;
        for (let y = -KR; y <= KR; y++) { const row = (cy + y) * FW + cx, kr = (y + KR) * KS + KR; for (let x = -KR; x <= KR; x++) f[row + x] += ker[kr + x]; }
        if (cx - KR < x0) x0 = cx - KR; if (cx + KR > x1) x1 = cx + KR; if (cy - KR < y0) y0 = cy - KR; if (cy + KR > y1) y1 = cy + KR;
      }
      bx = [x0, y0, x1, y1]; if (x1 < x0) return;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const c2 = y * FW + x, a = f0[c2], b = f1[c2], m = f2[c2], sn = f3[c2], k = sn > Math.max(a, b, m) ? 3 : m > a && m > b ? 2 : b > a ? 1 : 0, v = FS[k][c2]; if (v < T) continue;
        const top = FS[k][c2 - FW] < T + 0.1, al = v >= T + 0.25 ? 255 : (v - T) * 1020 | 0;
        px32[c2] = ((top ? TOPC[k] : BODYC[k]) | al << 24) >>> 0;
      }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      sg.putImageData(pix, 0, 0, x0, y0, bw, bh); g.drawImage(small, x0, y0, bw, bh, x0 * FC + sx, y0 * FC + sy, bw * FC, bh * FC);
    },
  };
}

export function init(force2d) {
  if (B && B.destroy) B.destroy();
  if (canvas) { canvas.width = canvas.height = 1; canvas.remove(); }
  canvas = cv(WORLD_W, WORLD_H); canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none';
  document.body.appendChild(canvas);
  B = null; if (!force2d) { try { B = createGL(canvas); } catch (e) { B = null; } }
  if (!B) { if (!force2d) { canvas.remove(); canvas = cv(WORLD_W, WORLD_H); canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none'; document.body.appendChild(canvas); } B = createC2D(canvas); }
  return canvas;
}
export const backend = () => B.kind;

// ---- painted pieces, made once ----
const cache = new Map();
let fontReady = false;
export function fontLoaded() { fontReady = true; cache.clear(); textOf.clear(); inkOf.clear(); buttonOf.clear(); }
function piece(key, w, h, paint) {
  let c = cache.get(key);
  if (!c) { if (cache.size > 120) cache.clear(); c = cv(w, h); paint(c.getContext('2d'), c); cache.set(key, c); }
  return c;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function label(g, s, x, y, px, fill, stroke, lw) {
  g.font = font(px); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.direction = textDir(s);
  g.strokeStyle = stroke; g.lineWidth = lw; g.strokeText(s, x, y + 5); g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y);
}
// The colour script: the day moves on with the levels. Each look is the lawn with one colour wash and a dark edge, baked once.
const LOOKS = { morning: ['rgba(120,190,255,0.16)', 0.30], noon: ['rgba(255,250,220,0.06)', 0.26], gold: ['rgba(255,150,40,0.24)', 0.36], dusk: ['rgba(170,70,170,0.30)', 0.44], night: [null, 0.5], dawn: ['rgba(255,120,150,0.22)', 0.36], snow: ['rgba(214,242,255,0.04)', 0.22] };
function bgCanvas(id) {
  const c = cv(WORLD_W, WORLD_H), g = c.getContext('2d');
  if (id === 'home_bg') { g.drawImage(ART.homeBg(), 0, 0); return c; }
  const [wash, edge] = LOOKS[id];
  g.drawImage(id === 'night' ? ART.nightBg() : id === 'snow' ? ART.snowBg() : ART.gameBg(), 0, 0);
  if (wash) { g.fillStyle = wash; g.fillRect(0, 0, WORLD_W, WORLD_H); }
  const light = g.createRadialGradient(150, 120, 40, 150, 120, 900); light.addColorStop(0, id === 'night' ? 'rgba(200,215,255,0.10)' : 'rgba(255,244,200,0.28)'); light.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = light; g.fillRect(0, 0, WORLD_W, WORLD_H); // the key light comes from the upper left
  const v = g.createRadialGradient(360, 600, 380, 360, 640, 900); v.addColorStop(0, 'rgba(10,20,30,0)'); v.addColorStop(1, `rgba(10,20,30,${edge})`); g.fillStyle = v; g.fillRect(0, 0, WORLD_W, WORLD_H);  // the dark edge leads the eye to the centre
  return c;
}
export function background(id) { if (!bgArt[id]) bgArt[id] = bgCanvas(id); B.img(bgArt[id], 0, 0, WORLD_W, WORLD_H, 0, 1, 0, 0); }

// The fixed parts of one level: the dark cavity under the liquid, and the light rim over it.
// Level art is built in small parts, one part in a frame, while the win panel of the level before is on the screen.
// So the start of a level makes no long frame. The art of a level is kept for a retry.
const arts = new Map(); // level index -> art (the one on the screen and the next one)
let building = null;
function* buildLevel(level, look, labels) {
  // Every layer is as big as the box around the shape, not as the screen: less to paint in each part.
  let x0 = 720, y0 = 1280, x1 = 0, y1 = 0; for (const s of level.walls) { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); }
  x0 = Math.max(0, x0 - 40) & ~3; y0 = Math.max(0, y0 - 40) & ~3; x1 = Math.min(WORLD_W, x1 + 70); y1 = Math.min(WORLD_H, y1 + 80);
  const bw = x1 - x0, bh = y1 - y0, layer = () => { const c = cv(bw, bh), k = c.getContext('2d'); k.translate(-x0, -y0); return [c, k]; };
  const steps = cavitySteps(level); let m; while (!(m = steps.next()).done) yield; // the mask, one small part in a frame
  const { mask } = m.value; yield;
  const [hole, h] = layer(); h.fillStyle = COL.hole;
  const my0 = y0 / MASK_CELL | 0, my1 = Math.min(MASK_H, Math.ceil(y1 / MASK_CELL));
  const rows = (a, b) => { for (let y = a; y < b; y++) for (let x = 0; x < MASK_W; x++) { if (!mask[y * MASK_W + x]) continue; let e = x; while (e < MASK_W && mask[y * MASK_W + e]) e++; h.fillRect(x * MASK_CELL, y * MASK_CELL, (e - x) * MASK_CELL, MASK_CELL); x = e; } };
  for (let a = my0; a < my1; a += 40) { rows(a, Math.min(my1, a + 40)); yield; }
  h.globalCompositeOperation = 'source-atop';
  h.fillStyle = COL.holeLine; for (let x = 6; x < WORLD_W; x += 22) h.fillRect(x, y0, 8, bh);
  const depth = h.createLinearGradient(0, 240, 0, 1060); depth.addColorStop(0, 'rgba(0,0,0,0.30)'); depth.addColorStop(0.5, 'rgba(0,0,0,0)'); depth.addColorStop(1, 'rgba(255,220,170,0.10)'); h.fillStyle = depth; h.fillRect(x0, y0, bw, bh);
  yield;
  let sd = 12345; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { h.fillStyle = i % 3 ? 'rgba(255,230,190,0.10)' : 'rgba(0,0,0,0.22)'; h.beginPath(); h.ellipse(rn() * WORLD_W, 260 + rn() * 800, 5 + rn() * 9, 4 + rn() * 5, rn() * 3, 0, 7); h.fill(); }
  h.fillStyle = COL.soil; for (const pot of level.pots) h.fillRect(pot.x0, pot.y1 - 34, pot.x1 - pot.x0, 60);
  yield;
  const [rim, g] = layer(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [col, wdt, off] of [[COL.ink, WALL_T * 2 + 12, 0], [COL.rim, WALL_T * 2 + 2, 0], [COL.rimHi, 5, -4]]) {
    g.strokeStyle = col; g.lineWidth = wdt; g.beginPath();
    for (const q of level.walls) { g.moveTo(q[0] + off, q[1] + off); g.lineTo(q[2] + off, q[3] + off); }
    g.stroke();
  }
  if (look === 'snow') { g.strokeStyle = 'rgba(229,249,255,0.94)'; g.lineWidth = 5; g.lineCap = 'round'; for (const q of level.walls) if (Math.abs(q[1] - q[3]) < 1 && q[1] < 560) { g.beginPath(); g.moveTo(Math.min(q[0], q[2]) + 12, q[1] - 8); g.lineTo(Math.max(q[0], q[2]) - 12, q[1] - 8); g.stroke(); } }
  yield;
  // a soft shadow on the lawn, down and to the right of the shape: the light comes from the upper left
  const [lit, q] = layer(); q.lineCap = 'round'; q.lineJoin = 'round';
  for (const [wd, al] of [[58, 0.05], [44, 0.06], [32, 0.07]]) { q.strokeStyle = `rgba(10,25,10,${al})`; q.lineWidth = wd; q.beginPath(); for (const s of level.walls) { q.moveTo(s[0] + 12, s[1] + 18); q.lineTo(s[2] + 12, s[3] + 18); } q.stroke(); }
  yield;
  q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(hole, 0, 0);
  const art = { hole: lit, rim, x: x0, y: y0, w: bw, h: bh, look };
  yield;
  if (look === 'night' && !bgArt[look]) { ART.nightBg(); yield; }
  if (!bgArt[look]) { // the lawn of the next time of day, one layer in a frame
    const c = cv(WORLD_W, WORLD_H), k = c.getContext('2d'), [wash, edge] = LOOKS[look];
    const base = look === 'night' ? ART.nightBg() : look === 'snow' ? ART.snowBg() : ART.gameBg(), BAND = WORLD_H / 4; // each full-screen step is done in four bands, one band in a frame
    for (let y = 0; y < WORLD_H; y += BAND) { k.drawImage(base, 0, y, WORLD_W, BAND, 0, y, WORLD_W, BAND); yield; }
    if (wash) { k.fillStyle = wash; for (let y = 0; y < WORLD_H; y += BAND) { k.fillRect(0, y, WORLD_W, BAND); yield; } }
    const light = k.createRadialGradient(150, 120, 40, 150, 120, 900); light.addColorStop(0, look === 'night' ? 'rgba(200,215,255,0.10)' : 'rgba(255,244,200,0.28)'); light.addColorStop(1, 'rgba(255,244,200,0)'); k.fillStyle = light; for (let y = 0; y < WORLD_H; y += BAND) { k.fillRect(0, y, WORLD_W, BAND); yield; }
    const v = k.createRadialGradient(360, 600, 380, 360, 640, 900); v.addColorStop(0, 'rgba(10,20,30,0)'); v.addColorStop(1, `rgba(10,20,30,${edge})`); k.fillStyle = v; for (let y = 0; y < WORLD_H; y += BAND) { k.fillRect(0, y, WORLD_W, BAND); yield; }
    bgArt[look] = c;
  }
  if (B.kind === 'webgl2') { B.warm(art.hole); yield; B.warm(art.rim); yield; B.warm(bgArt[look]); yield; }
  else { const c = cv(WORLD_W, WORLD_H), k = c.getContext('2d'), H2 = WORLD_H / 4; yield; for (let y = 0; y < WORLD_H; y += H2) { k.drawImage(bgArt[look], 0, y, WORLD_W, H2, 0, y, WORLD_W, H2); yield; } k.drawImage(art.hole, art.x, art.y); yield; k.drawImage(art.rim, art.x, art.y); art.flat = c; yield; }
  for (const p of level.pins) B.warm(pinPiece(Math.round(Math.hypot(p.ring[0] - p.a[0], p.ring[1] - p.a[1]))));
  for (const t of labels || []) B.warm(textPiece(t[0], t[1], '#fff', COL.ink, 12));
  return art;
}
function keep(idx, art) {
  arts.set(idx, art);
  for (const [k, a] of arts) if (arts.size > 2 && k !== idx && a !== levelArt) { B.forget(a.hole); B.forget(a.rim); arts.delete(k); }
  const used = new Set(['home_bg']); for (const a of arts.values()) used.add(a.look); if (levelArt) used.add(levelArt.look);
  for (const k in bgArt) if (!used.has(k) && k !== theme) { B.forget(bgArt[k]); delete bgArt[k]; } // only the lawns in use stay in memory
}
export function prepareLevel(idx, level, labels) { if (!arts.has(idx) && !(building && building.idx === idx)) building = { idx, gen: buildLevel(level, lookOf(idx), labels) }; }
export function prepareStep() { if (!building) return; const r = building.gen.next(); if (r.done) { keep(building.idx, r.value); building = null; } }
export function setLevel(level, idx, labels) {
  if (!arts.has(idx)) { // not ready (first level, or a jump): build it all now
    if (!(building && building.idx === idx)) building = { idx, gen: buildLevel(level, lookOf(idx), labels) };
    let r; do r = building.gen.next(); while (!r.done); const b = building; building = null; keep(b.idx, r.value);
  }
  levelArt = arts.get(idx);
}
export function forgetLevels() { arts.clear(); building = null; levelArt = null; bgArt = {}; cache.clear(); textOf.clear(); inkOf.clear(); buttonOf.clear(); panelOf.clear(); iconOf.clear(); starOff = null; }
export function warm(v) { B.setWarm(v); }

// ---- scene primitives used by the app ----
export const begin = () => B.begin();
export const shake = (x, y) => B.shake(x, y);
export const dim = (c, a) => B.fill(c, a);
export const dot = (x, y, r, c, a, add) => B.dot(x, y, r, c, a, add);
export const image = (img, x, y, w, h, alpha = 1) => B.img(img, x, y, w, h, 0, alpha);
export const forgetImage = img => B.forget?.(img);
export const box = (x, y, w, h, rot, c, a) => B.box(x, y, w, h, rot, c, a);
// With WebGL the liquid sits between the cavity and the rim. The 2D canvas draws one merged picture to save time.
export function levelBack() {
  if (B.kind === 'webgl2') { background(levelArt.look); B.img(levelArt.hole, levelArt.x, levelArt.y, levelArt.w, levelArt.h, 0, 1, 0, 0); return; }
  B.img(levelArt.flat, 0, 0, WORLD_W, WORLD_H, 0, 1, 0, 0);
}
export function levelFront() { if (B.kind === 'webgl2') B.img(levelArt.rim, levelArt.x, levelArt.y, levelArt.w, levelArt.h, 0, 1, 0, 0); }
export const liquid = (w, t) => B.liquid(w, t, levelArt);

const textOf = new Map(); // text -> (number made of size, line width and colours) -> picture: no key text is built in a frame
function textPiece(s, px, fill, stroke, lw) {
  let m = textOf.get(s); if (!m) { if (textOf.size > 80) textOf.clear(); m = new Map(); textOf.set(s, m); }
  const key = px * 4096 + lw * 64 + (fill.charCodeAt(1) & 7) * 8 + (stroke.charCodeAt(1) & 7) + (fill.length > 4 ? fill.charCodeAt(5) * 1e6 : 0); let c = m.get(key);
  if (!c) {
    const ruler = cv(2, 2).getContext('2d'); ruler.font = font(px);
    c = cv(Math.ceil(ruler.measureText(s).width) + lw * 2 + 10, Math.ceil(px * 1.4) + lw * 2 + 10);
    label(c.getContext('2d'), s, c.width / 2, c.height / 2, px, fill, stroke, lw);
    m.set(key, c);
  }
  return c;
}
export function text(s, x, y, px, fill = '#fff', stroke = COL.ink, lw = 12, scale = 1, alpha = 1) {
  const c = textPiece(s, px, fill, stroke, lw); B.img(c, x, y, c.width * scale, c.height * scale, 0, alpha);
}
const buttonOf = new Map();
export function button(b, lab, col, dark, press, scale = 1) {
  const W = b.w + 20, H = b.h + 44;
  let m = buttonOf.get(lab); if (!m) { m = [null, null]; buttonOf.set(lab, m); }
  const c = m[press ? 1 : 0] || (m[press ? 1 : 0] = piece(`b|${lab}|${col}|${b.w}|${b.h}|${press}|${fontReady}`, W, H, g => {
    const y = 10 + (press ? 8 : 0);
    g.fillStyle = COL.ink; rr(g, 2, 2, b.w + 16, b.h + 30, 40); g.fill();
    g.fillStyle = dark; rr(g, 10, 22, b.w, b.h, 32); g.fill();
    g.fillStyle = col; rr(g, 10, y, b.w, b.h, 32); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.28)'; rr(g, 24, y + 10, b.w - 28, b.h * 0.3, 18); g.fill();
    let px = Math.min(70, b.h * 0.52); g.font = font(px); const tw = g.measureText(lab).width + 12; // stroke width included
    if (tw > b.w - 36) px = Math.floor(px * (b.w - 36) / tw); // long labels shrink to stay inside the button
    label(g, lab, W / 2, y + b.h / 2 + 2, px, '#fff', COL.ink, 12);
  }));
  B.img(c, b.x, b.y + 12, W * scale, H * scale);
}
// A compact, self-contained garden poster for the built-in share sheet; generated only at reward screens.
export function gardenShareCard(done, stars, labels) {
  const c = cv(720, 1080), g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, 1080);
  sky.addColorStop(0, '#7fc1dd'); sky.addColorStop(0.55, '#d5eff4'); sky.addColorStop(1, '#eff9ed'); g.fillStyle = sky; g.fillRect(0, 0, 720, 1080);
  for (let i = 0; i < 30; i++) { const x = (i * 191 + 37) % 720, y = (i * 257 + 19) % 1030, r = 2 + i % 4; g.fillStyle = 'rgba(255,255,255,0.52)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(53,122,82,0.12)'; g.beginPath(); g.ellipse(360, 1040, 520, 160, 0, 0, 7); g.fill();
  rr(g, 28, 24, 664, 112, 28); g.fillStyle = '#2a1d12'; g.fill(); rr(g, 36, 30, 648, 100, 24); g.fillStyle = '#4a9be0'; g.fill();
  label(g, labels.title, 360, 70, 47, '#fff', '#2a1d12', 8);
  label(g, labels.subtitle, 360, 116, 25, '#fff', '#2a1d12', 4);
  const have = new Set(done);
  for (let i = 0; i < 60; i++) {
    const col = i % 6, row = (i / 6) | 0, x = 60 + col * 120, y = 202 + row * 78, gold = (i + 1) % 5 === 0;
    g.fillStyle = have.has(i) ? 'rgba(255,255,255,0.55)' : 'rgba(68,122,143,0.13)'; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill();
    if (have.has(i)) {
      if (gold) { const glow = g.createRadialGradient(x, y - 8, 3, x, y - 8, 38); glow.addColorStop(0, 'rgba(255,218,88,0.8)'); glow.addColorStop(1, 'rgba(255,218,88,0)'); g.fillStyle = glow; g.fillRect(x - 40, y - 48, 80, 80); }
      const img = ART.flowerPicture(58, gold ? 0 : i >= 40 ? 6 : i % 6 + 1); g.drawImage(img, x - img.width / 2, y - 31, img.width, img.height);
      const n = stars[i] || 1; g.fillStyle = '#f6c12c'; for (let q = 0; q < n; q++) { const sx = x - (n - 1) * 6 + q * 12; g.beginPath(); g.arc(sx, y + 27, 3.4, 0, 7); g.fill(); }
    } else {
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 17, 0, 7); g.stroke();
    }
    g.font = font(15); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(30,67,85,0.72)'; g.fillText(String(i + 1), x, y + 46);
  }
  rr(g, 110, 1000, 500, 58, 22); g.fillStyle = 'rgba(40,82,78,0.86)'; g.fill();
  label(g, `${labels.stars}: ${stars.reduce((a, b) => a + (b || 0), 0)}   •   ${done.length}/60`, 360, 1028, 28, '#fff', '#2a1d12', 4);
  return c;
}
const panelOf = new Map();
export function panel(x, y, w, h, col) {
  const pk = w * 4096 + h; let c = panelOf.get(pk);
  if (!c) panelOf.set(pk, c = piece(`p|${w}|${h}|${col}`, w + 14, h + 20, g => {
    g.fillStyle = COL.ink; rr(g, 0, 0, w + 14, h + 20, 30); g.fill(); g.fillStyle = col; rr(g, 7, 7, w, h, 24); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)'; rr(g, 17, 15, w - 20, h * 0.3, 14); g.fill();
  }));
  B.img(c, x, y + 3, c.width, c.height);
}
function pinPiece(L) {
  return piece(`pin|${L}`, L + 80, 100, g => {
    g.lineCap = 'round'; const y = 50, x0 = 16, x1 = 16 + L;
    g.strokeStyle = COL.ink; g.lineWidth = 24; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1 - 30, y); g.stroke();
    g.strokeStyle = COL.pin; g.lineWidth = 15; g.stroke();
    g.strokeStyle = COL.pinHi; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y - 4); g.lineTo(x1 - 36, y - 4); g.stroke();
    g.fillStyle = COL.ink; g.beginPath(); g.arc(x1 - 44, y, 17, 0, 7); g.fill(); g.fillStyle = '#e2622b'; g.beginPath(); g.arc(x1 - 44, y, 12, 0, 7); g.fill();
    g.strokeStyle = COL.ink; g.lineWidth = 25; g.beginPath(); g.arc(x1, y, 34, 0, 6.2832); g.stroke(); g.strokeStyle = COL.ring; g.lineWidth = 15; g.stroke();
    g.strokeStyle = COL.pinHi; g.lineWidth = 4; g.beginPath(); g.arc(x1, y, 37, 3.5, 4.9); g.stroke();
  });
}
export function pin(p, pulse, speed, t) {
  const dx = p.ring[0] - p.a[0], dy = p.ring[1] - p.a[1], L = Math.round(Math.hypot(dx, dy)), ang = Math.atan2(dy, dx);
  const off = p.state === 'out' ? p.t * speed : 0; if (off > 900) return;
  const c = p.piece || (p.piece = pinPiece(L));
  const ux = dx / L, uy = dy / L, alpha = off > 500 ? Math.max(0, 1 - (off - 500) / 400) : 1;
  B.img(c, p.a[0] + ux * off, p.a[1] + uy * off, c.width, c.height, ang, alpha, 16 / c.width, 0.5);
  if (p.state === 'in' && B.kind === 'webgl2') { const c2 = ((t * 0.45 + p.ring[0] * 0.0031) % 1) * 3.2; if (c2 < 1) B.dot(p.a[0] + ux * L * c2, p.a[1] + uy * L * c2 - 3, 12, [1, 1, 1], 0.75 * Math.sin(c2 * 3.1416), true); } // a shine runs along the metal
  if (p.state === 'in') { const k = pulse > 0 ? 0.25 + pulse * 0.45 : 0.10 + Math.sin(t * 3 + p.ring[0]) * 0.06; B.dot(p.ring[0], p.ring[1], 54 + pulse * 14, [1, 0.86, 0.35], k, true); }
}
// The plant of one pot: the sprout grows with the water, then the flower opens petal by petal.
export function plant(pot, grow, bloom, sad, t, variety = 0) {
  const x = (pot.x0 + pot.x1) / 2, y = pot.y1 - 14;
  if (bloom > 0) { B.dot(x, y - 150, 150, [1, 0.9, 0.4], 0.35 * Math.min(1, bloom * 2), true); codeFlower(x, y, 270, bloom, t, variety); }
  else ART.sprout(B, x, y, Math.min(1.25, grow), sad, t);
}
// Kubo, the puppet. Gives the position of the watering can's spout.
export function kubo(x, y, mood, t, h = 300, pose = '', look = null) {
  const spout = ART.kubo(B, x, y, h * 1.05, mood, t, pose, look);
  if (theme === 'snow') { const s = h * 1.05 / 400, c = ART.scarf(); B.img(c, x, y - 190 * s, 110 * s, 42 * s); }
  return spout;
}
let starOff = null;
export function star(x, y, r, on, pop) {
  const s = on ? 1 + Math.max(0, 0.5 - pop) * 0.9 : 1;
  if (on) { B.dot(x, y, r * 1.5 * s, [1, 0.85, 0.3], 0.3, true); B.img(ART.star(), x, y, r * 2.3 * s, r * 2.3 * s, Math.max(0, 0.5 - pop) * 0.8); return; }
  const c = starOff || (starOff = piece(`s|${r}`, r * 2 + 16, r * 2 + 16, g => { // an empty star place
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.5708 + i * 0.6283, q = i % 2 ? r * 0.45 : r; g.lineTo(r + 8 + Math.cos(a) * q, r + 8 + Math.sin(a) * q); } g.closePath();
    g.lineJoin = 'round'; g.strokeStyle = COL.ink; g.lineWidth = 12; g.stroke(); g.fillStyle = 'rgba(40,30,20,0.55)'; g.fill();
  }));
  B.img(c, x, y, c.width, c.height);
}
// Ribbon word: the picture is cut to the ink of the letters (not the font box), so its middle is the middle of the glyphs.
const inkOf = new Map();
function inkText(s, px, lw) {
  let c = inkOf.get(s + '|' + px);
  if (!c) {
    if (inkOf.size > 40) inkOf.clear();
    const g0 = cv(2, 2).getContext('2d'); g0.font = font(px); g0.textAlign = 'left'; g0.textBaseline = 'alphabetic'; g0.direction = textDir(s);
    const m = g0.measureText(s), l = m.actualBoundingBoxLeft || 0, r = m.actualBoundingBoxRight || m.width;
    const asc = m.actualBoundingBoxAscent || px * 0.72, desc = m.actualBoundingBoxDescent || 0, pad = lw + 4, drop = 5;
    c = cv(Math.ceil(l + r + pad * 2), Math.ceil(asc + desc + pad * 2 + drop));
    const g = c.getContext('2d'); g.font = font(px); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.direction = textDir(s);
    const x = pad + l, y = pad + asc;
    g.strokeStyle = COL.ink; g.lineWidth = lw; g.strokeText(s, x, y + drop); g.strokeText(s, x, y); g.fillStyle = '#fff'; g.fillText(s, x, y);
    inkOf.set(s + '|' + px, c);
  }
  return c;
}
// The band of the ribbon art (660x230) runs from y 20 to 134 at its middle column x 330: its centre is 38 px above the picture centre.
const RIBBON_ART_W = 660, RIBBON_BAND_DY = 77 - 115;
export function ribbon(x, y, w, lab, scale = 1) {
  const c = ART.ribbon(), k = w * scale / RIBBON_ART_W, cy = y + 10;
  B.img(c, x, cy, w * scale, w * scale * c.height / c.width);
  const t = inkText(lab, 78, 12), fit = Math.min(1, 380 / t.width); // long words shrink to stay inside the band
  B.img(t, x, cy + RIBBON_BAND_DY * k, t.width * scale * fit, t.height * scale * fit);
}
// Ice gate: it visibly fractures under absorbed lava, then disappears when melted.
export function ice(gate) {
  if (!gate || gate.melted) return;
  const k = gate.meltRequired > 0 ? Math.min(5, Math.floor(gate.absorbed / gate.meltRequired * 6)) : 0;
  const c = ART.ice(k); B.img(c, gate.x, gate.y, gate.w, gate.h);
}
// Sponge at the shared funnel: visual state turns blue as it soaks up mud.
export function sponge(s) {
  if (!s) return;
  const c = ART.sponge(s.absorbed > 0); B.img(c, s.x, s.y, s.w, s.h);
}
// The reason a level was lost, over the sprout: it pops in and bobs.
export function why(x, y, reason, k, t) {
  if (!reason || k <= 0) return;
  const c = ART.whyBubble(reason), q = Math.min(1, k), s = (1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2) * 0.9;
  B.img(c, x, y + Math.sin(t * 4) * 4, c.width * s, c.height * s, Math.sin(t * 3) * 0.05, 1, 0.5, 1);
}
export function hand(x, y, t) {
  const k = (t * 1.2) % 1, ox = k < 0.6 ? k * 70 : 42, a = k < 0.8 ? 1 : (1 - k) * 5;
  B.img(ART.hand(), x + ox + 4, y + ox * 0.3 + 6, 150, 170, 0, a, 0, 0);
}
const iconOf = new Map();
export function roundIcon(x, y, press, kind = 'restart', scale = 1, alpha = 1) {
  let im = iconOf.get(kind); if (!im) { im = [null, null]; iconOf.set(kind, im); }
  const c = im[press ? 1 : 0] || (im[press ? 1 : 0] = piece(`i|${press}|${kind}`, 124, 130, g => {
    const cx = 62, cy = 60, yy = cy + (press ? 5 : 0);
    g.fillStyle = COL.ink; g.beginPath(); g.arc(cx, cy + 5, 56, 0, 7); g.fill(); g.fillStyle = '#2f6fb5'; g.beginPath(); g.arc(cx, cy + 6, 48, 0, 7); g.fill();
    g.fillStyle = '#4a9be0'; g.beginPath(); g.arc(cx, yy, 48, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 10; g.lineCap = 'round';
    if (kind === 'garden') { for (let i = 0; i < 6; i++) { const a = i * 1.047; g.beginPath(); g.arc(cx + Math.cos(a) * 19, yy + Math.sin(a) * 19, 11, 0, 7); g.fill(); } g.fillStyle = '#f6c12c'; g.beginPath(); g.arc(cx, yy, 12, 0, 7); g.fill(); }
    else if (kind === 'play') { g.lineJoin = 'round'; g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 13, yy - 22); g.lineTo(cx + 23, yy); g.lineTo(cx - 13, yy + 22); g.closePath(); g.fill(); g.stroke(); }
    else if (kind === 'back') { g.beginPath(); g.moveTo(cx + 12, yy - 22); g.lineTo(cx - 14, yy); g.lineTo(cx + 12, yy + 22); g.stroke(); }
    else { g.beginPath(); g.arc(cx, yy, 22, 0.7, 5.6); g.stroke(); g.beginPath(); g.moveTo(cx + 32, yy - 24); g.lineTo(cx + 32, yy + 2); g.lineTo(cx + 8, yy - 8); g.closePath(); g.fill(); }
  }));
  B.img(c, x, y + 5 * scale, 124 * scale, 130 * scale, 0, alpha);
}

// Garden life (clouds, grass, butterflies) is part of the code art.
let theme = 'morning';
const SCRIPT = ['morning', 'noon', 'gold', 'dusk', 'night', 'night', 'night', 'dawn'];
function lookOf(levelIdx) { return levelIdx >= 40 ? 'snow' : SCRIPT[Math.min(SCRIPT.length - 1, levelIdx / 5 | 0)]; }
export function setTheme(levelIdx) { theme = lookOf(levelIdx); }
export const currentTheme = () => theme;
export function life(t, title) { ART.life(B, t, title, !title && theme === 'night', B.kind === 'webgl2', theme); }
export const camera = (z, x = 360, y = 640) => B.camera(z, x, y);
// A level opens like a camera iris: a dark sheet with a round hole that grows from (x, y). open goes from 0 to 1.
export function iris(open, x, y) {
  if (open >= 1) return;
  if (B.kind !== 'webgl2') { B.fill([0.09, 0.07, 0.05], (1 - open) * 0.9); return; }
  const r = open * open * 900; if (r < 26) { B.fill([0.09, 0.07, 0.05], 1); return; }
  const c = piece('iris', 1024, 1024, g => { g.fillStyle = '#17120d'; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = 'destination-out'; const k = g.createRadialGradient(512, 512, 13, 512, 512, 17); k.addColorStop(0, '#000'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(480, 480, 64, 64); });
  B.img(c, x, y, 1024 * r / 16, 1024 * r / 16);
}
export function rainCloud(x, y, happy, squash) { const c = ART.rainCloud(happy ? 1 : 0); B.img(c, x, y, 146 * (1 + squash * 0.25), 100 * (1 - squash * 0.3)); }
export function codePlant(x, y, grow, bloom, t, variety) { if (bloom > 0) codeFlower(x, y, 230, Math.min(1, bloom), t, variety); else ART.sprout(B, x, y, grow, 0, t); }
export const isCanvas = () => B.kind === 'canvas2d';
// A full flower for the title and the garden.
export function bigFlower(x, y, h, t, variety = 0) { codeFlower(x, y, h, 1, t, variety); }
function codeFlower(x, y, size, bloom, t, variety) {
  if (B.kind === 'webgl2' || bloom < 1) { ART.flower(B, x, y, size, bloom, t, variety); return; }
  const c = ART.flowerPicture(size, variety); B.img(c, x, y, c.width, c.height, 0, 1, 0.5, 1);
}
