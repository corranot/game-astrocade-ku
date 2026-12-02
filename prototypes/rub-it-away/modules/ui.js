/* Touch-first canvas screens for play, the permanent level/sticker map, settings and results. All visible controls have generous hit areas and share one layout system. */
import { W, H, STAGE, VIEW, INK, COL, FONT, clamp, ease, rr, fillStroke, label, fitSize, fitLines, labelLines, drawStar, drawBulb, drawTrophy } from './util.js';
import { drawHand } from './hand.js';
import { sprite, background, isReal } from './assets.js';
import { t, isJoined, isRtl } from './strings.js';
import { Fx } from './fx.js';
import { LEVEL_COUNT } from './save.js';
import { LEVELS } from './levels.js';
import { TUNE } from './rules.js';

export const hits = [];
let hitDY = 0;   // the vertical shift the HUD row being drawn has on a tall phone (hit boxes are kept in layout coordinates)
export const tap = (x, y, w, h, fn) => hits.push({ x, y: y + hitDY, w, h, fn });
/** Draws a HUD row moved by dy (a tall phone's top row rises, its bottom row and card sink); its hit boxes move with it. */
function shifted(g, dy, draw) { if (!dy) return draw(); g.save(); g.translate(0, dy); hitDY += dy; try { draw(); } finally { hitDY -= dy; g.restore(); } }
export function pick(p) {
  for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) return h; }
  return null;
}

const EDGE = { green: COL.greenDk, blue: '#1f5f9c' };
// lead: room kept for an icon or picture on the reading-start side; the label centres in the space that is left
export function button(g, cx, cy, w, h, text, fn, time, size, pulse = 0.03, kind = 'green', deco = null, lead = 0) {
  const edge = EDGE[kind];
  const p = 1 + Math.sin(time * 5) * pulse;
  tap(cx - w / 2, cy - h / 2, w, h, fn);
  g.save(); g.translate(cx, cy); g.scale(p, p);
  rr(g, -w / 2, -h / 2 + 10, w, h, 32); fillStroke(g, edge, 7);
  rr(g, -w / 2, -h / 2, w, h, 32);
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, '#4ad45c'); gr.addColorStop(1, '#27a53c');
  const gb = g.createLinearGradient(0, -h / 2, 0, h / 2); gb.addColorStop(0, '#4a9ee0'); gb.addColorStop(1, '#2f7fc4');
  fillStroke(g, kind === 'blue' ? gb : gr, 7);
  label(g, text, (isRtl() ? -lead : lead) / 2, 2, fitSize(g, text, size || h * 0.48, w - 56 - lead), '#fff', { stroke: edge, lw: 9 });
  if (deco) deco(g, w, h);
  g.restore();
}

// share glyph: an arrow rising out of an open tray, white with the button's dark edge
function shareIcon(g, x, y, s, edge) {
  g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
  const path = () => { g.beginPath(); g.moveTo(-s * 0.5, -s * 0.05); g.lineTo(-s * 0.5, s * 0.5); g.lineTo(s * 0.5, s * 0.5); g.lineTo(s * 0.5, -s * 0.05); g.moveTo(0, s * 0.18); g.lineTo(0, -s * 0.55); g.moveTo(-s * 0.3, -s * 0.28); g.lineTo(0, -s * 0.58); g.lineTo(s * 0.3, -s * 0.28); };
  path(); g.lineWidth = s * 0.34; g.strokeStyle = edge; g.stroke();
  path(); g.lineWidth = s * 0.16; g.strokeStyle = '#fff'; g.stroke();
  g.restore();
}
export const shareDeco = (gg, w) => shareIcon(gg, isRtl() ? w / 2 - 44 : -w / 2 + 44, 2, 40, EDGE.blue);

const worldOf = (bg) => ['kitchen', 'pond', 'zoo', 'town', 'space', 'beach', 'castle', 'sea', 'fair', 'jungle', 'snow', 'candy'].find((w) => bg.indexOf(w) >= 0) || 'garden';
/** A small framed picture of level n's scene (cover-cropped background); a scene not loaded yet shows a plain card, never a text placeholder. */
// a scene's cover crop, drawn once into a small canvas at 2x and reused every frame (a full background scaled down each frame is costly on phones)
const thumbCache = new Map();
function thumbCanvas(bg, w, h) {
  const key = bg + '|' + w + '|' + h;
  let c = thumbCache.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
    const im = background(bg, worldOf(bg)), iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight, sc = Math.max(c.width / iw, c.height / ih);
    c.getContext('2d').drawImage(im, c.width / 2 - iw * sc / 2, c.height / 2 - ih * sc * 0.42, iw * sc, ih * sc);
    thumbCache.set(key, c);
  }
  return c;
}

/** This session's finished pictures: level n -> a small square of its solved scene (boot.js snaps it once the scene is happy). The world poster shows them, so a finished world shows six different happy pictures. */
export const snaps = new Map();
export function thumb(g, n, x, y, w, h, r, o = {}) {
  const bg = LEVELS[n - 1].bg;
  g.save(); rr(g, x, y, w, h, r); g.clip();
  if (o.snap && snaps.has(n)) g.drawImage(snaps.get(n), x, y, w, h);
  else if (isReal(bg)) g.drawImage(thumbCanvas(bg, w, h), x, y, w, h);
  else { g.fillStyle = '#d9c9a3'; g.fillRect(x, y, w, h); }
  if (o.dim) { g.fillStyle = 'rgba(58,47,69,' + o.dim + ')'; g.fillRect(x, y, w, h); }
  g.restore();
  rr(g, x, y, w, h, r); g.lineWidth = o.lw || 5; g.strokeStyle = o.edge || INK; g.stroke();
  if (o.mark) label(g, o.mark, x + w / 2, y + h / 2 + 2, Math.min(w, h) * 0.55, '#fff', { lw: 7 });
}

function pill(g, x, y, w, h) { rr(g, x, y + 6, w, h, h / 2); fillStroke(g, INK, 0); rr(g, x, y, w, h, h / 2); fillStroke(g, '#fbefd0', 6); }

function cover(g, img, a) {
  const iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
  const sc = Math.max((W + 60) / iw, VIEW.th / ih);   // fills a tall phone too, anchored to the screen bottom
  g.drawImage(img, W / 2 - iw * sc / 2 + a, H + VIEW.oy - ih * sc, iw * sc, ih * sc);
}

// ONE HUD CELL FAMILY: every corner control is a 112 px tall cream cell with 16 px inner padding, a picture (about 44 px) over a one-word label.
// Four 162 px cells with 8 px gaps span the 24 px side margins; the top row sits at y 20, the bottom row at y 1154 (between the scene frame and the screen edge).
export const CH = 112, CW = 162, TOPY = 20, BOTY = 1154;
export const cellX = (i) => 24 + i * (CW + 8);
// every drawn cell, stat pill and their inner boxes (picture, label) of the current frame, for the layout test: text and pictures must keep their padding inside the control
export const boxes = [];
// the result card's rows of the current frame (card, title, stars, poster, extra, buttons, glow), for the layout test: rows keep one equal gap and stay off the button's spotlight
export const rows = [];
const DEV = typeof window !== 'undefined' && !!window.__RUB_DEV;   // the inner boxes are only measured for the layout test
function inner(kind, x, y, w, h) { if (DEV) boxes[boxes.length - 1].inner.push({ kind, x, y, w, h }); }
function wordBox(g, word, cx, cy, size) { if (!DEV) return; g.font = '900 ' + size + 'px ' + FONT; const w = g.measureText(word).width; inner('word', cx - w / 2, cy - size * 0.5, w, size); }
function cell(g, x, y, w, word, icon, fn, col) {
  if (fn) tap(x, y, w, CH, fn);
  boxes.push({ id: word, x, y, w, h: CH, inner: [] });
  rr(g, x, y + 6, w, CH, 28); fillStroke(g, INK, 0);
  rr(g, x, y, w, CH, 28); fillStroke(g, '#fbefd0', 6);
  g.save(); g.translate(x + w / 2, y + 38); icon(g); g.restore();
  inner('icon', x + w / 2 - 22, y + 16, 44, 44);
  const fs = fitSize(g, word, 26, w - 32);
  label(g, word, x + w / 2, y + 82, fs, col || INK, { stroke: 0 });
  wordBox(g, word, x + w / 2, y + 82, fs);
}
function gearIcon(g) {
  g.save(); g.scale(0.5, 0.5); g.strokeStyle = INK; g.fillStyle = COL.orange; g.lineWidth = 9; g.lineCap = 'round';
  for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, -31); g.lineTo(0, -40); g.stroke(); g.restore(); }
  g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fillStyle = '#fbefd0'; g.fill(); g.stroke(); g.restore();
}
// the level map: four little tiles, the current one orange
function mapIcon(g) { for (let i = 0; i < 4; i++) { rr(g, i % 2 ? 3 : -21, i > 1 ? 3 : -21, 18, 18, 5); fillStroke(g, i === 1 ? COL.orange : '#d9c9a3', 4); } }
function backIcon(g) { const d = isRtl() ? -1 : 1; g.beginPath(); g.moveTo(10 * d, -18); g.lineTo(-12 * d, 0); g.lineTo(10 * d, 18); g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); }
export function settingsButton(g, x, y, go) { cell(g, x, y, CW, t('settings'), gearIcon, go.settings); }
// a counted stat (stickers found, stars earned): a 96 px pill, the picture on the reading-start side, the count over its one-word label
function statPill(g, x, y, w, icon, num, word) {
  const h = 96, rtl = isRtl(), ix = rtl ? x + w - 44 : x + 44, cx = rtl ? x + (w - 72) / 2 + 8 : x + 72 + (w - 80) / 2;
  boxes.push({ id: word, x, y, w, h, inner: [] });
  rr(g, x, y + 6, w, h, h / 2); fillStroke(g, INK, 0); rr(g, x, y, w, h, h / 2); fillStroke(g, '#fbefd0', 6);
  g.save(); g.translate(ix, y + 48); icon(g); g.restore(); inner('icon', ix - 24, y + 24, 48, 48);
  const ns = fitSize(g, num, 32, w - 100), ws = fitSize(g, word, 24, w - 100);
  label(g, num, cx, y + 34, ns, INK, { stroke: 0 }); wordBox(g, num, cx, y + 34, ns);
  label(g, word, cx, y + 67, ws, '#6e6475', { stroke: 0 }); wordBox(g, word, cx, y + 67, ws);
}
const ltr = (s) => '‪' + s + '‬';

export function drawLoading(g, pct, time) {
  g.fillStyle = INK; g.fillRect(0, -VIEW.oy, W, VIEW.th);
  g.save(); g.translate(360, 420); g.rotate(time * 1.2);
  for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = i % 2 ? COL.gold : COL.orange; g.beginPath(); g.arc(0, -90, 20, 0, 7); g.fill(); }
  g.restore();
  label(g, t('loading'), 360, 640, fitSize(g, t('loading'), 92, 640), COL.gold, { lw: 14 });
  rr(g, 110, 740, 500, 56, 28); fillStroke(g, '#fbefd0', 6);
  rr(g, 110, 740, Math.max(56, 500 * pct), 56, 28); fillStroke(g, COL.green, 6);
  label(g, Math.round(pct * 100) + '%', 360, 850, 54, '#fff', { lw: 10 });
}

const menuSp = {};
export function drawMenu(g, time, info, go) {
  cover(g, background('bg_garden', 'garden'), Math.sin(time * 0.3) * 8);
  g.fillStyle = 'rgba(58,47,69,0.16)'; g.fillRect(0, -VIEW.oy, W, VIEW.th);
  const sp = (id, w, ar) => menuSp[id] || (menuSp[id] = sprite(id, w, ar));
  const sun = sp('sun', 190, 0.994), cl = sp('cloud', 460, 1.34), fl = sp('flower_sad', 230, 0.627), fh = sp('flower_happy', 250, 0.627);
  g.save(); g.translate(580, 560); g.rotate(Math.sin(time * 0.8) * 0.12); g.drawImage(sun.src, -sun.w / 2, -sun.h / 2, sun.w, sun.h); g.restore();
  const cyc = (time % 4) / 4, rub = clamp((cyc - 0.15) / 0.55), happy = cyc > 0.75;
  g.save(); g.globalAlpha = happy ? clamp(1 - (cyc - 0.75) * 8) : 1 - 0.8 * ease.out(rub);
  g.translate(360, 640 + Math.sin(time * 1.7) * 6); g.drawImage(cl.src, -cl.w / 2, -cl.h / 2, cl.w, cl.h); g.restore();
  const f = happy ? fh : fl, js = happy ? ease.el(clamp((cyc - 0.75) * 6)) : 1;
  g.save(); g.translate(360, 1000); g.rotate(Math.sin(time * 1.1) * 0.03); g.scale(happy ? 1.2 - 0.2 * js : 1, happy ? 0.8 + 0.2 * js : 1 + Math.sin(time * 2) * 0.015);
  g.drawImage(f.src, -f.w / 2, -f.h, f.w, f.h); g.restore();
  if (!happy && cyc > 0.15 && !info.returning) drawHand(g, 250 + rub * 220, 650 + Math.sin(rub * 12) * 34, 0.9, Math.sin(time * 14) * 0.5);
  const lines = [[t('title1'), 230 - VIEW.oy / 2, 150, COL.orange], [t('title2'), 390 - VIEW.oy / 2, 180, COL.gold]];   // on a tall phone the title rises with the top row
  for (const [s, y, size, col] of lines) {
    const fs = fitSize(g, s, size, 580), whole = isJoined();
    g.font = '900 ' + fs + 'px ' + FONT;
    if (whole) { label(g, s, 360, y + Math.sin(time * 3 + y) * 9, fs, col, { lw: fs * 0.14 }); continue; }
    let x = 360 - g.measureText(s).width / 2;
    for (let i = 0; i < s.length; i++) {
      const cw = g.measureText(s[i]).width;
      label(g, s[i], x + cw / 2, y + Math.sin(time * 3 + i * 0.7 + y) * 9, fs, col, { lw: fs * 0.14 });
      x += cw;
    }
  }
  boxes.length = 0;
  shifted(g, -VIEW.oy, () => {
    settingsButton(g, isRtl() ? 24 : cellX(3), TOPY, go);
    if (info.returning && info.daily) drawDailyButton(g, time, info.daily, go);
  });
  const pt = info.returning ? t('level', { n: info.playN }) : t('play');
  shifted(g, VIEW.oy / 2, () => button(g, 360, 1060, 440, 130, pt, go.play, time, 76, 0.04));
  shifted(g, VIEW.oy, () => {
  // bottom row on the 8 px grid: 32 px side margins, 16 px gaps, three 208 x 96 cells: MAP | stickers found | stars earned (the whole collection is counted from the first minute)
  button(g, 136, 1200, 208, 96, t('map'), go.map, time, 44, 0);
  let found = 0; for (const v of info.gags) found += bits(v);
  statPill(g, 256, 1152, 208, (gg) => sticker(gg, 0, 0, 22, GAGS[2][0], found > 0), ltr(found + '/' + GAG_TOTAL), t('stickers'));
  statPill(g, 480, 1152, 208, (gg) => drawStar(gg, 0, 0, 24, true), ltr(info.total + '/' + LEVEL_COUNT * 3), t('stars'));
  });
}

// Today's picture: top corner opposite Settings, same 112 px height as every HUD cell. Open = the picture pulses; collected = tomorrow's scene waits behind a lock.
function drawDailyButton(g, time, d, go) {
  const w = 248, h = CH, x = isRtl() ? W - 24 - w : 24, y = TOPY, pu = d.done ? 0 : 0.5 + 0.5 * Math.sin(time * 4);
  tap(x, y, w, h, go.daily);
  if (pu) { g.save(); g.globalAlpha = 0.35 * pu; rr(g, x - 6, y - 6, w + 12, h + 12, 34); g.fillStyle = COL.gold; g.fill(); g.restore(); }
  rr(g, x, y + 6, w, h, 28); fillStroke(g, INK, 0);
  rr(g, x, y, w, h, 28); fillStroke(g, '#fbefd0', 6);
  const tx = isRtl() ? x + w - 96 : x + 16;
  thumb(g, d.done ? d.tomorrowN : d.n, tx, y + 16, 80, 80, 16, d.done ? { dim: 0.55, mark: '?' } : { edge: COL.orange });
  const cx = isRtl() ? x + 16 + (w - 128) / 2 : x + 112 + (w - 128) / 2, l1 = t('daily_short'), l2 = d.done ? t('tomorrow') : t('play');
  const s1 = fitSize(g, l1, 36, w - 128), s2 = fitSize(g, l2, 32, w - 128);
  boxes.push({ id: l1, x, y, w, h, inner: [] }); inner('icon', tx, y + 16, 80, 80);
  label(g, l1, cx, y + 38, s1, d.done ? INK : COL.orange, { stroke: 0 }); wordBox(g, l1, cx, y + 38, s1);
  label(g, l2, cx, y + 76, s2, d.done ? '#8f8496' : COL.greenDk, { stroke: 0 }); wordBox(g, l2, cx, y + 76, s2);
  if (d.done) { g.save(); g.translate(isRtl() ? x + w - 92 : x + 92, y + 22); g.beginPath(); g.arc(0, 0, 15, 0, 7); fillStroke(g, COL.green, 4); g.beginPath(); g.moveTo(-7, 0); g.lineTo(-2, 6); g.lineTo(8, -6); g.lineWidth = 5; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.stroke(); g.restore(); }
}

const WORLDS = ['garden', 'kitchen', 'zoo', 'town', 'space', 'beach', 'castle', 'sea', 'fair', 'jungle', 'snow', 'candy'], PER = 6, TABS = 5;
const WCOL = [COL.green, COL.orange, COL.blue, COL.plum, '#4a2fd0', '#14a3a3', '#c42b2b', '#1f6fb5', '#d02a88', '#25a35a', '#398db8', '#ec5f8c'];
let mapWorld = 0;
const tabLabels = new Map();
// sticker collection: every wrong-rub gag of a level is one sticker (the picture it reveals or swaps to, else the thing itself); the map shows the found ones and an empty slot for each one not found yet
const GAGS = LEVELS.map((l) => l.things.filter((q) => q.role === 'decoy').map((q) => { const r = q.react || {}, a = r.reveal || r.swap; return { id: a ? a.asset : q.asset, ar: (a && a.ar) || q.ar || 1 }; }));
export const GAG_TOTAL = GAGS.reduce((a, l) => a + l.length, 0);
export const gagCount = (n) => GAGS[n - 1].length;
const bits = (v) => { let c = 0; for (let b = v; b; b >>= 1) c += b & 1; return c; };
const stickSp = {};
function sticker(g, x, y, r, gag, found, ring, pulse) {
  g.beginPath(); g.arc(x, y, r, 0, 7); fillStroke(g, found ? '#fff' : '#cdbd98', 4);
  // Optional orange ring draws attention to the final unrevealed funny reaction in this world.
  if (ring) { g.save(); g.beginPath(); g.arc(x, y, r + 3 + (pulse || 0) * 3, 0, 7); g.lineWidth = 4; g.strokeStyle = COL.orange; g.stroke(); g.restore(); }
  if (!found) { label(g, '?', x, y + 1, r * 1.3, '#8f8496', { stroke: 0 }); return; }
  let sp = stickSp[gag.id];
  if (!sp) { sp = sprite(gag.id, 64, gag.ar); if (sp.real) stickSp[gag.id] = sp; }   // a placeholder is never kept: the real picture replaces it once it loads
  const k = (r * 1.5) / Math.max(sp.w, sp.h);
  g.save(); g.beginPath(); g.arc(x, y, r - 2, 0, 7); g.clip(); g.drawImage(sp.src, x - sp.w * k / 2, y - sp.h * k / 2, sp.w * k, sp.h * k); g.restore();
}
export function mapFocus(n) { mapWorld = clamp(Math.floor((n - 1) / PER), 0, WORLDS.length - 1); }

let lockHit = { n: 0, t: -9 };

export function drawMap(g, time, info, go) {
  g.fillStyle = COL.bg; g.fillRect(0, -VIEW.oy, W, VIEW.th);
  const rtl = isRtl(), mx = (x) => (rtl ? W - x : x);
  boxes.length = 0;
  // tall phone: header to the top edge, tabs up and world totals down by half the extra height, the all-worlds pill to the bottom edge
  shifted(g, -VIEW.oy, () => {
    cell(g, rtl ? cellX(3) : 24, TOPY, CW, t('back'), backIcon, go.menu);
    settingsButton(g, rtl ? 24 : cellX(3), TOPY, go);
    label(g, t('levels'), 360, 76, fitSize(g, t('levels'), 62, 316), COL.orange, { lw: 11 });
  });
  shifted(g, -VIEW.oy / 2, () => {
  // Twelve world tabs on one 4-column grid (three full rows of 4; a short last row would be centred), one shared label size, the NEW badge on the tab's top edge (never over the words). Six 200 px level tiles below.
  const COLS = 4, tw = 160, th = 92, tg = 8, rowH = 104, tx0 = (W - COLS * tw - (COLS - 1) * tg) / 2;
  // tab names, their two-line splits and the one shared label size depend only on the language: measured once per language
  const names = WORLDS.map((w) => t('world_' + w)), mk = names.join('|');
  let tl = tabLabels.get(mk);
  if (!tl) {
    // one shared label size: the largest at which every name fits its tab, on one line or (names of two or more words) split over two lines
    const split = (nm) => { const ws = nm.split(' '); let b = null; g.font = '900 100px ' + FONT; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), c = ws.slice(i).join(' '), w = Math.max(g.measureText(a).width, g.measureText(c).width); if (!b || w < b.w) b = { lines: [a, c], w }; } return b; };
    const sizeFor = (nm) => { const one = fitSize(g, nm, 38, tw - 22), sp = split(nm); return sp ? Math.max(one, Math.min(36, Math.floor(100 * (tw - 22) / sp.w))) : one; };
    let ts = 38;
    for (const nm of names) ts = Math.min(ts, sizeFor(nm));
    ts = Math.max(22, Math.floor(ts));
    tl = { ts, splits: names.map((nm) => (nm.indexOf(' ') < 0 ? null : split(nm))) }; tabLabels.set(mk, tl);
  }
  const ts = tl.ts;
  WORLDS.forEach((w, wi) => {
    const row = Math.floor(wi / COLS), inRow = Math.min(COLS, WORLDS.length - row * COLS), c0 = wi % COLS, col = rtl ? inRow - 1 - c0 : c0;
    const x = (W - inRow * tw - (inRow - 1) * tg) / 2 + col * (tw + tg), ty = 140 + row * rowH, on = wi === mapWorld, y = on ? ty : ty + 6, name = names[wi];
    tap(x, ty, tw, th + 8, () => { mapWorld = wi; });
    rr(g, x, y + 8, tw, th, 26); fillStroke(g, INK, 0);
    rr(g, x, y, tw, th, 26); fillStroke(g, on ? WCOL[wi] : '#fbefd0', 7);
    g.font = '900 ' + ts + 'px ' + FONT;
    const fit = g.measureText(name).width <= tw - 22 || name.indexOf(' ') < 0 ? { lines: [name], size: Math.min(ts, fitSize(g, name, ts, tw - 22)) } : { lines: tl.splits[wi].lines, size: ts };
    labelLines(g, fit, x + tw / 2, y + th / 2 + 2, on ? '#fff' : INK, { stroke: on ? INK : 0, lw: 7 }, 1.0);
    // the NEW badge sits on the newest world only, until its first level is opened
    if (w === 'candy' && !info.candyWorldSeen) { const bw = 64, bx = rtl ? x + 8 : x + tw - bw - 8, by = y - 14; rr(g, bx, by, bw, 28, 14); fillStroke(g, COL.red, 4); label(g, t('new_badge'), bx + bw / 2, by + 15, fitSize(g, t('new_badge'), 17, bw - 10), '#fff', { stroke: 0 }); }
  });
  });
  const tile = 200, gap = 24, x0 = (W - 3 * tile - 2 * gap) / 2, y0 = 470;
  for (let k = 0; k < PER; k++) {
    const n = mapWorld * PER + k + 1, i = n - 1, col = rtl ? 2 - (k % 3) : k % 3, x = x0 + col * (tile + gap), y = y0 + Math.floor(k / 3) * (tile + gap);
    const open = n <= info.reached, cur = n === Math.min(info.reached, LEVEL_COUNT);
    const bob = cur ? Math.sin(time * 4) * 5 : 0;
    const lt = time - lockHit.t, shake = !open && lockHit.n === n && lt < 0.4 ? Math.sin(lt * 60) * 12 * (1 - lt / 0.4) : 0;
    if (open) tap(x, y, tile, tile, () => go.level(n)); else tap(x, y, tile, tile, () => { lockHit = { n, t: time }; });
    g.save(); g.translate(shake, bob);
    rr(g, x, y + 10, tile, tile, 34); fillStroke(g, INK, 0);
    rr(g, x, y, tile, tile, 34); fillStroke(g, open ? WCOL[mapWorld] : '#8f8496', 7);
    if (open) {
      const gl0 = GAGS[i].length;   // a tile with stickers packs tighter to seat the word that names them
      label(g, String(n), x + tile / 2, y + (gl0 ? 48 : 66), gl0 ? 68 : 84, '#fff', { lw: gl0 ? 12 : 13 });
      for (let q = 0; q < 3; q++) drawStar(g, x + tile / 2 + (q - 1) * (gl0 ? 46 : 50), y + (gl0 ? 100 : 128), gl0 ? 18 : 20, info.stars[i] > q);
      if (gl0) label(g, t('stickers'), x + tile / 2, y + 175, fitSize(g, t('stickers'), 20, tile - 40), '#fff', { lw: 6 });
      const gl = GAGS[i].length, left = gl - bits(info.gags[i]), pu = 0.5 + 0.5 * Math.sin(time * 7);
      GAGS[i].forEach((gag, q) => {
        const found = !!(info.gags[i] & (1 << q)), ring = !found && left === 1 ? 'near' : '';
        sticker(g, x + tile / 2 + (q - (gl - 1) / 2) * 42, y + 140, 15, gag, found, ring, !found && left === 1 ? pu : 0);
      });
    } else {
      rr(g, x + tile / 2 - 34, y + 64, 68, 52, 12); fillStroke(g, '#6e6475', 6);
      g.beginPath(); g.arc(x + tile / 2, y + 64, 24, Math.PI, 0); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
      label(g, String(n), x + tile / 2, y + 156, 56, '#fff', { lw: 11 });
    }
    g.restore();
  }
  let got = 0; for (let k = 0; k < PER; k++) got += info.stars[mapWorld * PER + k] || 0;
  const wn = t('world_' + WORLDS[mapWorld]);
  g.save(); g.translate(0, VIEW.oy / 2);
  label(g, wn, 360, 966, fitSize(g, wn, 72, 560), WCOL[mapWorld], { lw: 13 });
  let sf = 0, sn = 0; for (let k = 0; k < PER; k++) { sf += bits(info.gags[mapWorld * PER + k]); sn += GAGS[mapWorld * PER + k].length; }
  // this world's two counts, each with its word under it; the all-worlds star total sits below in the same pill as on the menu
  drawStar(g, 150, 1050, 34, true); label(g, ltr(got + ' / ' + PER * 3), 262, 1052, 52, INK, { stroke: 0 });
  label(g, t('stars'), 215, 1108, fitSize(g, t('stars'), 28, 250), '#6e6475', { stroke: 0 });
  sticker(g, 420, 1050, 30, GAGS[mapWorld * PER + 1][0] || GAGS[mapWorld * PER + 2][0], sf > 0); label(g, ltr(sf + ' / ' + sn), 540, 1052, 52, INK, { stroke: 0 });
  label(g, t('stickers'), 490, 1108, fitSize(g, t('stickers'), 28, 250), '#6e6475', { stroke: 0 });
  g.restore();
  shifted(g, VIEW.oy, () => statPill(g, 240, 1152, 240, (gg) => drawStar(gg, 0, 0, 24, true), ltr(info.total + '/' + LEVEL_COUNT * 3), t('stars')));
}

export function drawSettings(g, time, prefs, go) {
  // the garden art behind (as on the menu), the four rows grouped on one panel centred on the screen, 16 px between rows
  cover(g, background('bg_garden', 'garden'), Math.sin(time * 0.3) * 8);
  g.fillStyle = 'rgba(58,47,69,0.28)'; g.fillRect(0, -VIEW.oy, W, VIEW.th);
  const rtl = isRtl();
  boxes.length = 0;
  shifted(g, -VIEW.oy, () => {
    cell(g, rtl ? cellX(3) : 24, TOPY, CW, t('back'), backIcon, go.back);
    label(g, t('settings'), 360, 76, fitSize(g, t('settings'), 62, 316), COL.orange, { lw: 11 });   // centred on the screen (x 360)
  });
  const rows = [['music', 'music'], ['effects', 'effects'], ['haptics', 'haptics'], ['reduce_motion', 'reduceMotion']];
  const RH = 116, GAP = 16, PAD = 24, top = H / 2 - (rows.length * RH + (rows.length - 1) * GAP) / 2;
  const ph = rows.length * RH + (rows.length - 1) * GAP + 2 * PAD;
  rr(g, 24, top - PAD + 10, 672, ph, 44); fillStroke(g, INK, 0);
  rr(g, 24, top - PAD, 672, ph, 44); fillStroke(g, COL.bg, 7);
  // toggle 176 x 84: the knob (r 30) sits at one end, the ON/OFF word fits the other end with at least 8 px to the knob and to the edge
  const TW = 176, KX = 42, WORD = 72;
  rows.forEach(([key, pref], i) => {
    const cy = top + RH / 2 + i * (RH + GAP), on = !!prefs[pref];
    rr(g, 48, cy - RH / 2, 624, RH, 30); fillStroke(g, '#fbefd0', 7);
    const switchX = rtl ? 78 : 642 - TW, knobAtEnd = on !== rtl, knobX = knobAtEnd ? switchX + TW - KX : switchX + KX;
    label(g, t(key), rtl ? 448 : 272 - 16, cy, fitSize(g, t(key), 38, 352), INK, { stroke: 0 });
    rr(g, switchX, cy - 42, TW, 84, 42); fillStroke(g, on ? COL.greenDk : '#8f8496', 5);
    g.beginPath(); g.arc(knobX, cy, 30, 0, 7); fillStroke(g, '#fff', 4);
    const stateX = knobAtEnd ? switchX + 16 + WORD / 2 : switchX + TW - 16 - WORD / 2;
    const st = on ? t('on') : t('off');
    label(g, st, stateX, cy, fitSize(g, st, 24, WORD - 6), '#fff', { stroke: INK, lw: 5 });
    tap(48, cy - RH / 2, 624, RH, () => go.toggle(pref));
  });
}

// After a quiet stretch, a free-to-tap hint bulb gently calls attention to itself; no timer grants or spends rewards.
const HINT_IDLE = 12;
const watch = { lv: null, p: 0, e: 0, t0: 0 };
function stalled(lv) {
  const p = lv.progress();
  if (watch.lv !== lv || Math.abs(p - watch.p) > 0.004 || lv.errors !== watch.e || lv.hintT > 0) { watch.lv = lv; watch.p = p; watch.e = lv.errors; watch.t0 = lv.t; }
  return lv.n >= 3 && !lv.fixed && lv.t - watch.t0 > HINT_IDLE;
}

export function drawHud(g, lv, time, info, go) {
  boxes.length = 0;
  // top row: MAP | the level's name, centred on the screen | this level's stars
  shifted(g, -VIEW.oy, () => {
    cell(g, cellX(0), TOPY, CW, t('map'), mapIcon, go.map);
    const head = lv.daily ? t('daily_short') : t('level', { n: lv.n });
    label(g, head, 360, 76, fitSize(g, head, 50, 316), COL.orange, { lw: 10 });
    const now = lv.fixed ? lv.stars : lv.starsNow();
    cell(g, cellX(3), TOPY, CW, t('stars'), (gg) => { for (let i = 0; i < 3; i++) drawStar(gg, (i - 1) * 40, 0, 17, i < now); });
  });
  // bottom row (while the picture is still to fix): SETTINGS | the play-time gift box | HINT | this level's stickers
  if (!lv.fixed) shifted(g, VIEW.oy, () => {
    settingsButton(g, cellX(0), BOTY, go);
    const gm = info.gift, gpu = gm.due && !lv.reducedMotion ? 0.5 + 0.5 * Math.sin(time * 6) : 0;
    cell(g, cellX(1), BOTY, CW, t('gift_word'), (gg) => {
      gg.save(); gg.translate(0, -6); gg.scale(0.3 + gpu * 0.03, 0.3 + gpu * 0.03); giftBox(gg); gg.restore();
      rr(gg, -56, 12, 112, 12, 6); fillStroke(gg, '#e4d4b4', 4);
      if (gm.frac > 0.04) { const fw = 112 * gm.frac; rr(gg, isRtl() ? 56 - fw : -56, 12, fw, 12, Math.min(6, fw / 2)); fillStroke(gg, gm.due ? COL.red : COL.gold, 4); }
    }, go.giftCell, gm.due ? COL.red : INK);
    // a full box opened from its cell: what it held floats up over the cell ('+2 hints')
    const gg = info.giftGot, gk = gg ? clamp((time - gg.t) / 1.6) : 1;
    if (gk < 1 && time >= gg.t) { const msg = gg.n >= 2 ? t('gift_got', { n: gg.n }) : gg.n === 1 ? t('gift_got1') : t('hints_full'); g.save(); g.globalAlpha = 1 - gk * gk; label(g, msg, clamp(cellX(1) + CW / 2, 150, 570), BOTY - 30 - gk * 50, fitSize(g, msg, 40, 280), COL.orange, { lw: 10 }); g.restore(); }
    const on = info.hints > 0, k = stalled(lv) && on ? (lv.reducedMotion ? 0.35 : 0.5 + 0.5 * Math.sin(time * 6)) : 0, hx = cellX(2);
    if (k) { g.save(); g.translate(hx + CW / 2, BOTY + CH / 2); const gl = g.createRadialGradient(0, 0, 40, 0, 0, 130); gl.addColorStop(0, 'rgba(232,116,59,' + 0.8 * k + ')'); gl.addColorStop(0.55, 'rgba(235,180,57,' + 0.45 * k + ')'); gl.addColorStop(1, 'rgba(235,180,57,0)'); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 130, 0, 7); g.fill(); g.restore(); }
    cell(g, hx, BOTY, CW, t('hint'), (gg) => drawBulb(gg, 0, 0, 0.6 + k * 0.05, on), go.hint);
    // how many hints are left: a red badge in the cell's own corner, clear of the bulb and the word
    const hs = String(info.hints), bx = hx + CW - 28, by = BOTY + 28;
    g.beginPath(); g.arc(bx, by, 18, 0, 7); fillStroke(g, COL.red, 4); label(g, hs, bx, by + 1, fitSize(g, hs, 22, 26), '#fff', { stroke: 0 });
    inner('badge', bx - 18, by - 18, 36, 36);
    // sticker counter of this level (levels with wrong-rub gags): found / all; it pops when a new one is found
    const gl = GAGS[lv.n - 1];
    if (gl.length) {
      const gp = clamp((lv.t - lv.gagT) / 0.5), fnd = bits(info.gags[lv.n - 1]), sc = lv.reducedMotion ? 1 : 1 + (gp < 1 ? Math.sin(gp * Math.PI) * 0.2 : fnd === gl.length - 1 ? 0.04 + 0.04 * Math.sin(time * 7) : 0);
      cell(g, cellX(3), BOTY, CW, t('stickers'), (gg) => { gg.scale(sc, sc); sticker(gg, -34, 0, 20, gl[0], fnd > 0); label(gg, ltr(fnd + ' / ' + gl.length), 26, 2, 32, INK, { stroke: 0 }); });
    }
  });
  const prompt = t(lv.def.prompt), fit = fitLines(g, prompt, 34, 560), ph = fit.lines.length > 1 ? 100 : 66;
  g.font = '900 ' + fit.size + 'px ' + FONT;
  const pw = Math.min(600, Math.max(...fit.lines.map((l) => g.measureText(l).width)) + 80), pb = lv.reducedMotion || lv.fixed ? 1 : 1 + Math.sin(time * 3) * 0.015;
  // a moment of praise takes over the prompt bubble's slot (HUD space, never the scene's art): the prompt fades out as the praise pill pops in
  const pr = lv.praiseNow ? lv.praiseNow() : null;
  const doneA = lv.fixed ? clamp(1 - (lv.s - 0.2) / 0.3) : 1;   // the goal is done: the instruction fades out and the result card's buttons say what is next
  g.save(); g.globalAlpha = (pr ? 1 - pr.a : 1) * doneA;
  g.translate(360, 207 + (ph - 66) / 2); g.scale(pb, pb); rr(g, -pw / 2, -ph / 2, pw, ph, ph / 2 > 40 ? 40 : ph / 2); fillStroke(g, '#fbefd0', 6); labelLines(g, fit, 0, 2, INK, { stroke: 0 }); g.restore();
  if (pr) {
    const qh = pr.sub ? 100 : 76, ws = fitSize(g, pr.word, pr.sub ? 46 : 54, 520), ss = pr.sub ? fitSize(g, pr.sub, 28, 520) : 0;
    g.font = '900 ' + ws + 'px ' + FONT; let qw = g.measureText(pr.word).width;
    if (pr.sub) { g.font = '900 ' + ss + 'px ' + FONT; qw = Math.max(qw, g.measureText(pr.sub).width); }
    qw = Math.min(600, qw + 96);
    g.save(); g.globalAlpha = pr.a; g.translate(360, 174 + qh / 2); g.scale(pr.sc, pr.sc);
    rr(g, -qw / 2, -qh / 2 + 6, qw, qh, 38); fillStroke(g, INK, 0); rr(g, -qw / 2, -qh / 2, qw, qh, 38); fillStroke(g, '#fbefd0', 6);
    label(g, pr.word, 0, pr.sub ? -16 : 2, ws, pr.col, { lw: 10 });
    if (pr.sub) label(g, pr.sub, 0, 30, ss, INK, { stroke: 0 });
    g.restore();
  }
}

export function drawResult(g, lv, time, go, info) {
  const rawS = lv.s - lv.cardHold, s = lv.reducedMotion && rawS > 1.1 ? 10 : rawS;   // the level 60 finale holds the card back so the whole scene can celebrate first
  if (lv.rain && lv.fixed) { lv.rain.drawHigh(g); }
  if (lv.worldDone && rawS > 0.9) drawWorldBanner(g, lv, rawS, time);
  if (s <= 1.1) return;
  shifted(g, VIEW.oy, () => drawCard(g, lv, time, go, info, s));
}

function drawCard(g, lv, time, go, info, s) {
  // The card is a stack of rows with one 24 px gap (12 px on a 360 wide phone) between them and to the card's edge:
  // title 64, stars 84, poster 128 (six pictures over their caption), an optional 34 px extra row, buttons 100.
  // The extra row is the seven-day gift strip on the first picture of a day, else this week's count (the weekly board), else how full the play-time gift box is (one at a time).
  const row = lv.dayGift ? 'day' : info && info.week > 0 && !lv.ftue ? 'week' : !lv.daily && !lv.gift && info && info.gift ? 'gift' : '', ex = row ? 58 : 0, CARD = 508 + ex;
  const u = lv.reducedMotion ? 1 : ease.back(clamp((s - 1.1) / 0.5)), y0 = 1300 - u * (CARD + 54), rtl = isRtl(), by = y0 + 422 + ex;
  rr(g, 40, y0 + 12, 640, CARD, 44); fillStroke(g, INK, 0);
  rr(g, 40, y0, 640, CARD, 44); fillStroke(g, '#fbefd0', 8);
  if (DEV) {
    rows.length = 0; rows.push({ id: 'card', x: 40, y: y0, w: 640, h: CARD }, { id: 'stars', x: 208, y: y0 + 112, w: 304, h: 84 }, { id: 'buttons', x: 64, y: by - 50, w: 592, h: 100 });
    if (row) rows.push({ id: 'extra', x: 64, y: y0 + 372, w: 592, h: 34 });
    if (lv.ftue) rows.push({ id: 'glow', x: 74 - 16, y: 1104 - 16, w: 572 + 32, h: 112 + 32 });   // the spotlight's soft edge at its widest
  }
  if (row) {
    // the row's parts are laid out in reading order and centred as one group
    const gy = y0 + 389, parts = [];
    if (row === 'week') parts.push([0, () => drawWeekPill(g, info, gy)]);
    else if (row === 'gift') {
      const word = t('gift_word'), fs = fitSize(g, word, 32, 160), fr = info.gift.frac; g.font = '900 ' + fs + 'px ' + FONT;
      parts.push([48, (x) => { g.save(); g.translate(x + 24, gy + 4); g.scale(0.42, 0.42); giftBox(g); g.restore(); }]);
      parts.push([g.measureText(word).width, (x, w) => label(g, word, x + w / 2, gy + 2, fs, COL.red, { stroke: 0 })]);
      parts.push([280, (x) => { rr(g, x, gy - 11, 280, 22, 11); fillStroke(g, '#e4d4b4', 5); if (fr > 0.05) { rr(g, rtl ? x + 280 * (1 - fr) : x, gy - 11, 280 * fr, 22, Math.min(11, 140 * fr)); fillStroke(g, COL.gold, 5); } }]);
    } else {
      const dg = lv.dayGift, word = t('day_n', { n: dg.day }), fs = fitSize(g, word, 32, 170), pop = lv.reducedMotion ? 1 : ease.back(clamp((s - 1.9) / 0.4)); g.font = '900 ' + fs + 'px ' + FONT;
      parts.push([g.measureText(word).width, (x, w) => label(g, word, x + w / 2, gy + 2, fs, COL.orange, { stroke: 0 })]);
      parts.push([7 * 30 + 6 * 8, (x) => { for (let i = 0; i < 7; i++) { const d = rtl ? 7 - i : i + 1, px = x + 15 + i * 38, got = d <= dg.day, sc = d === dg.day ? pop : 1; g.save(); g.translate(px, gy); g.scale(sc, sc); g.beginPath(); g.arc(0, 0, 15, 0, 7); fillStroke(g, got ? COL.gold : '#e4d4b4', 4); label(g, String(d), 0, 1, 20, got ? '#fff' : '#8f8496', { stroke: got ? INK : 0, lw: 5 }); g.restore(); } }]);
      // what the day paid, in words ('+2 hints'); nothing is shown when the bulb was already full
      if (dg.n > 0) { const got = dg.n >= 2 ? t('gift_got', { n: dg.n }) : t('gift_got1'), gs = fitSize(g, got, 30, 592 - 28 - 258 - g.measureText(word).width); g.font = '900 ' + gs + 'px ' + FONT; parts.push([g.measureText(got).width, (x, w) => label(g, got, x + w / 2, gy + 2, gs, COL.greenDk, { stroke: 0 })]); }
    }
    if (rtl) parts.reverse();
    let x = 360 - (parts.reduce((a, q) => a + q[0], 0) + 14 * (parts.length - 1)) / 2;
    for (const [w, draw] of parts) { draw(x, w); x += w + 14; }
  }
  const tf = fitLines(g, t(lv.def.win), 56, 560);
  labelLines(g, tf, 360, y0 + 56, COL.orange, { lw: 11 });
  if (DEV) rows.push({ id: 'title', x: 64, y: y0 + 24, w: 592, h: 64, ink: tf.lines.length * tf.size });
  const sy = y0 + 154, sr = 42, starX = [250, 360, 470];
  for (let i = 0; i < 3; i++) {
    const on = i < lv.stars, q = on ? (lv.reducedMotion ? 1 : ease.back(clamp((s - 1.5 - i * 0.22) / 0.35))) : 1;
    if (q <= 0) continue;
    drawStar(g, starX[i], sy, sr * q, on, (i - 1) * 0.12 + (1 - q) * 2);
  }
  const ry = lv.daily ? y0 + 284 : y0 + 268;
  if (DEV) rows.push({ id: 'poster', x: 64, y: y0 + 220, w: 592, h: 128 });
  if (lv.daily) {
    // today's picture: collected, and tomorrow's scene waits behind a question mark (no countdown, no streak)
    // collected: today's own scene in a gold frame with a green tick; otherwise tomorrow's scene waits behind a question mark
    const msg = lv.dailyGot ? t('daily_got') : t('daily_tomorrow'), fw = 64, tw = fitSize(g, msg, 32, 448);
    g.font = '900 ' + tw + 'px ' + FONT;
    const mw = Math.min(448, g.measureText(msg).width), bx = 360 - (fw + 16 + mw) / 2, tx = rtl ? bx + mw + 16 : bx;
    if (lv.dailyGot) {
      thumb(g, lv.n, tx, ry - fw / 2, fw, fw, 14, { edge: COL.gold, lw: 6 });
      g.save(); g.translate(tx + fw - 4, ry - fw / 2 + 4); g.beginPath(); g.arc(0, 0, 15, 0, 7); fillStroke(g, COL.green, 4); g.beginPath(); g.moveTo(-7, 0); g.lineTo(-2, 6); g.lineTo(8, -6); g.lineWidth = 5; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.stroke(); g.restore();
    } else thumb(g, info.daily.tomorrowN, tx, ry - fw / 2, fw, fw, 14, { dim: 0.55, mark: '?' });
    label(g, msg, rtl ? bx + mw / 2 : bx + fw + 16 + mw / 2, ry, tw, lv.dailyGot ? COL.greenDk : INK, { stroke: 0 });
  } else if (info) {
    // the world poster: one framed picture per level of this world; a solved level shows its scene, the one just solved pops in, the last missing one pulses
    const w0 = Math.floor((lv.n - 1) / PER) * PER, fw = 96, fg = 6, fx0 = 360 - (PER * fw + (PER - 1) * fg) / 2, pop = lv.reducedMotion ? 1 : ease.back(clamp((s - 1.7) / 0.4));
    const left = info.stars.slice(w0, w0 + PER).filter((v) => !(v > 0)).length, full = left === 0;
    for (let k = 0; k < PER; k++) {
      const n = w0 + k + 1, done = info.stars[n - 1] > 0, me = n === lv.n, last = !done && left === 1, col = rtl ? PER - 1 - k : k;
      const x = fx0 + col * (fw + fg), sc = me ? pop : 1, pu = last && !lv.reducedMotion ? 0.5 + 0.5 * Math.sin(time * 8) : 0;
      if (sc <= 0.02) continue;
      g.save(); g.translate(x + fw / 2, ry); g.scale(sc * (1 + pu * 0.08), sc * (1 + pu * 0.08));
      if (done) thumb(g, n, -fw / 2, -fw / 2, fw, fw, 16, { edge: full ? COL.gold : INK, lw: full ? 6 : 5, snap: true });
      else { rr(g, -fw / 2, -fw / 2, fw, fw, 16); fillStroke(g, last ? '#f6dc8c' : '#e4d4b4', 5); label(g, '?', 0, 2, 44, '#8f8496', { stroke: 0 }); }
      g.restore();
    }
    if (full && !lv.reducedMotion) { const sw = ((time * 0.6) % 1.6) - 0.3; g.save(); g.beginPath(); g.rect(fx0, ry - fw / 2, PER * fw + (PER - 1) * fg, fw); g.clip(); /* the shine stays on the poster */ g.globalAlpha = 0.5; g.fillStyle = '#fff'; g.fillRect(fx0 + sw * (PER * (fw + fg)), ry - fw / 2, 10, fw); g.restore(); }
    // the caption names the row: this world and how many of its pictures are done
    // a finished world names the one NEXT opens, so the end of a world reads as a door, not an end
    const nw = lv.worldEnd && full && WORLDS[w0 / PER + 1], cap = t('world_' + WORLDS[w0 / PER]) + '  ' + ltr((PER - left) + '/' + PER) + (nw ? '   •   ' + t('next') + ': ' + t('world_' + nw) : '');
    label(g, cap, 360, y0 + 337, fitSize(g, cap, 24, nw ? 560 : 386), '#6e6475', { stroke: 0 });
    if (lv.worldDone && !lv.worldEnd && lv.worldHint > 0) { const q = ease.back(clamp((s - 2.1) / 0.4)); if (q > 0) { g.save(); g.translate(rtl ? 120 : 600, y0 + 154); g.scale(0.32 * q, 0.32 * q); drawBulb(g, 0, 0, 0.9, true); label(g, '+1', 78, 4, 56, COL.orange, { lw: 12 }); g.restore(); } }
  }
  // NEXT carries a peek at the next scene; once the card has settled it pulses a little stronger (a soft pull, never an automatic move)
  const pull = s > 1.6 + (info && info.pullAfter || 2.4) && !lv.reducedMotion ? 0.055 : 0.025;
  const nextN = lv.daily ? info && info.playN : lv.n < LEVEL_COUNT ? lv.n + 1 : 0;
  const deco = nextN ? (gg, w, h) => thumb(gg, nextN, (rtl ? w / 2 - 18 - 72 : -w / 2 + 18), -36, 72, 72, 16, { edge: '#fff', lw: 5 }) : null;
  let nb;   // NEXT's centre and width, for its countdown bar
  if (!lv.ftue && (lv.stars >= 3 || lv.worldEnd)) {
    // every finished picture: NEXT and SHARE share the bottom row (24 px card margins, 16 px gap, one 100 px height); NEXT stays on the reading-start side.
    // One label size for the pair; the row's width is shared out by what each word needs, so a long SHARE word (es, vi...) takes room from NEXT and both keep their word.
    const lead = deco ? 80 : 0, nt = t('next'), sh = t('share');
    let fs = 50, wn = 0, ws = 0;
    do { fs -= 2; g.font = '900 ' + fs + 'px ' + FONT; wn = g.measureText(nt).width + 72 + lead; ws = g.measureText(sh).width + 72 + 64; } while (wn + ws > 576 && fs > 24);
    const k = 576 / (wn + ws); if (k < 1) { wn *= k; ws *= k; } else { const spare = (576 - wn - ws) / 2; wn += spare; ws += spare; }
    nb = [rtl ? 656 - wn / 2 : 64 + wn / 2, wn, lead]; button(g, nb[0], by, wn, 100, nt, go.next, time, fs, pull, 'green', deco, lead);
    button(g, rtl ? 64 + ws / 2 : 656 - ws / 2, by, ws, 100, sh, go.share, time, fs, 0, 'blue', shareDeco, 64);
  } else if (lv.stars >= 3) { nb = [360, 560, deco ? 80 : 0]; button(g, 360, by, 560, 100, t('next'), go.next, time, 54, pull, 'green', deco, deco ? 80 : 0); }
  else {
    // 1-2 stars: REPLAY beside NEXT in one row (NEXT is the big green primary on the forward side, mirrored in ar and ur)
    nb = [rtl ? 240 : 480, 320, 0]; button(g, nb[0], by, 320, 100, t('next'), go.next, time, 54, pull);
    button(g, rtl ? 540 : 180, by, 240, 100, t('replay'), go.replay, time, 44, 0, 'blue');
  }
  // NEXT's countdown: a white bar along its foot runs down to the reading-end side, then the next picture opens by itself
  const k = nb && !lv.autoOff && !lv.ftue && lv.n < LEVEL_COUNT ? 1 - clamp((lv.autoS || 0) / autoSec(lv)) : 0;
  if (k > 0) {   // the bar keeps clear of the peek picture: it spans the word's side of the button, 32 px in from its edges
    const full = nb[1] - 64 - nb[2], bw = full * k, a = nb[0] - nb[1] / 2 + 32 + (rtl ? 0 : nb[2]), x0 = rtl ? a + full - bw : a;
    g.save(); g.globalAlpha = Math.min(1, u); rr(g, x0, by + 30, bw, 12, 6); g.fillStyle = 'rgba(255,255,255,0.92)'; g.fill(); g.restore();
  }
  if (lv.gift) drawGift(g, lv, y0, time, go);
}

// this week's count (and board rank once the host answers) in a gold pill centred on the card's extra row (cy)
function drawWeekPill(g, info, cy) {
  const msg = t('week_n', { n: ltr(String(info.week)) }) + (info.weekRank > 0 ? '  •  ' + ltr('#' + info.weekRank) : ''), fs = fitSize(g, msg, 28, 480);
  g.font = '900 ' + fs + 'px ' + FONT;
  const w = Math.min(528, g.measureText(msg).width + 56);
  rr(g, 360 - w / 2, cy - 18, w, 44, 22); fillStroke(g, INK, 0);
  rr(g, 360 - w / 2, cy - 22, w, 44, 22); fillStroke(g, COL.gold, 5);
  label(g, msg, 360, cy + 1, fs, '#fff', { lw: 7 });
  if (DEV) rows.push({ id: 'week', x: 360 - w / 2, y: cy - 22, w, h: 44 });
}

// WORLD COMPLETE: a gold ribbon with turning rays over the top of the scene for about 2.5 s, then it fades
function drawWorldBanner(g, lv, s, time) {
  const a = clamp((s - 0.9) / 0.25) * clamp((3.6 - s) / 0.5);
  if (a <= 0) return;
  const k = lv.reducedMotion ? 1 : ease.back(clamp((s - 0.9) / 0.4)), y = 318;
  g.save(); g.globalAlpha = a;
  if (!lv.reducedMotion) {
    g.save(); g.translate(360, y); g.rotate(time * 0.5); g.globalAlpha = a * 0.35; g.fillStyle = COL.gold;
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -300); g.lineTo(30, -300); g.closePath(); g.fill(); }
    g.restore();
  }
  g.translate(360, y); g.scale(k, k);
  const msg = t('world_done');
  rr(g, -270, -40, 540, 88, 40); fillStroke(g, INK, 0);
  rr(g, -270, -48, 540, 88, 40); fillStroke(g, COL.gold, 7);
  label(g, msg, 0, -2, fitSize(g, msg, 50, 480), '#fff', { lw: 10 });
  g.restore();
}

// the wrapped gift box (about 104 x 112 around 0, 0): the surprise gift itself and the icon of the gift countdown
function giftBox(g) {
  rr(g, -44, -30, 88, 72, 12); fillStroke(g, COL.red, 6);
  rr(g, -52, -44, 104, 24, 10); fillStroke(g, '#e86a6a', 6);
  g.fillStyle = COL.gold; g.fillRect(-9, -44, 18, 86); g.lineWidth = 5; g.strokeStyle = INK; g.strokeRect(-9, -44, 18, 86);
  g.beginPath(); g.ellipse(-18, -52, 18, 11, -0.5, 0, 7); fillStroke(g, COL.gold, 5);
  g.beginPath(); g.ellipse(18, -52, 18, 11, 0.5, 0, 7); fillStroke(g, COL.gold, 5);
}

// the surprise gift on the result card (every few levels in one session): a wrapped box bobs beside the card; a tap opens it for free hints
function drawGift(g, lv, y0, time, go) {
  const gf = lv.gift, rtl = isRtl(), x = rtl ? 110 : 610, y = y0 - 64;
  if (!gf.open) {
    const b = lv.reducedMotion ? 0 : Math.sin(time * 5) * 8, wob = lv.reducedMotion ? 0 : Math.sin(time * 9) * 0.08;
    tap(x - 80, y - 124, 160, 184, go.gift);
    const msg = t('gift');
    // the label sits in its own cream pill so it reads over any scene object behind it
    const fs = fitSize(g, msg, 28, 200); g.font = '900 ' + fs + 'px ' + FONT;
    const pw = g.measureText(msg).width + 32, lx = clamp(x, 24 + pw / 2, W - 24 - pw / 2), ly = y - 98 + b;
    rr(g, lx - pw / 2, ly - 22, pw, 44, 22); fillStroke(g, '#fbefd0', 5);
    label(g, msg, lx, ly + 1, fs, COL.red, { stroke: 0 });
    g.save(); g.translate(x, y + b); g.rotate(wob); giftBox(g); g.restore();
    return;
  }
  const k = clamp((lv.s - gf.t) / 1.6);
  if (k >= 1) return;
  g.save(); g.globalAlpha = 1 - k * k;
  // the label names what was really added: '+2 hints', '+1 hint', or 'Hints full!' when the bulb was already at its cap
  const msg = gf.n >= 2 ? t('gift_got', { n: gf.n }) : gf.n === 1 ? t('gift_got1') : t('hints_full');
  label(g, msg, clamp(x, 164, 556), y - 20 - k * 60, fitSize(g, msg, 40, 256), COL.orange, { lw: 10 });
  g.restore();
}

/** Seconds an untouched result card waits before NEXT opens the next picture by itself. */
// a finale's own show (cardHold) already held the scene, so its card waits only what is left of the 5 s budget
export const autoSec = (lv) => Math.max(1.3, (lv.worldEnd ? TUNE.autoNextWorld : TUNE.autoNext) - (lv.cardHold || 0));

// ---- before/after handle on the finished picture ----
// The picture as it was found (boot.js copies it once) covers the start side of the finished scene up to a handle.
// The handle sweeps in by itself once, rests near the edge, and follows a finger. lv.wipeK is the covered share (0..1).
const wipeOn = (lv) => !!lv.before && lv.fixed && !lv.ftue && lv.s - lv.cardHold > TUNE.wipeAt;
const wipeX = (lv) => STAGE.x + STAGE.w * (isRtl() ? 1 - lv.wipeK : lv.wipeK);
/** Picture share covered when the handle is under point p. */
export const wipeAt = (p) => { const k = clamp((p.x - STAGE.x) / STAGE.w, 0.04, 0.96); return isRtl() ? 1 - k : k; };
/** True when point p takes hold of the handle (a 120 px wide strip of the picture above the card). */
export const wipeGrab = (lv, p) => wipeOn(lv) && lv.wipeK != null && Math.abs(p.x - wipeX(lv)) < 60 && p.y > STAGE.y && p.y < 660;
export function drawWipe(g, lv, dt, held) {
  if (!wipeOn(lv)) return;
  const u = (lv.s - lv.cardHold - TUNE.wipeAt) / TUNE.wipeSec, rtl = isRtl();
  if (!held && (lv.wipeAuto === undefined || lv.wipeAuto)) {
    // one sweep: out to the peek, then back to the resting place; a touch ends it
    lv.wipeAuto = u < 1;
    lv.wipeK = lv.reducedMotion || u >= 1 ? TUNE.wipeRest : u < 0.45 ? TUNE.wipePeek * ease.out(u / 0.45) : TUNE.wipePeek + (TUNE.wipeRest - TUNE.wipePeek) * ease.out((u - 0.45) / 0.55);
  } else if (held) lv.wipeAuto = false;
  const S = { x: STAGE.x, y: STAGE.y - VIEW.oy, w: STAGE.w, h: STAGE.h + 2 * VIEW.oy, r: STAGE.r }, x = wipeX(lv), top = S.y, bot = S.y + S.h, ky = 430;   // the whole (tall) picture frame
  g.save(); rr(g, S.x, S.y, S.w, S.h, S.r); g.clip();
  g.save(); g.beginPath(); if (rtl) g.rect(x, top, S.x + S.w - x, S.h); else g.rect(S.x, top, x - S.x, S.h); g.clip();
  g.drawImage(lv.before, S.x, S.y - lv.curLift, S.w, S.h);
  g.restore();
  g.fillStyle = INK; g.fillRect(x - 6, top, 12, S.h); g.fillStyle = '#fff'; g.fillRect(x - 3, top, 6, S.h);
  g.restore();
  // one word per side, fixed in the picture's top corners; a word hides only while the handle's line would cut through it
  const wb = Math.abs(x - (rtl ? S.x + S.w : S.x)), wa = S.w - wb;
  const tag = (word, left, col, room) => { const fs = fitSize(g, word, 28, 100); g.font = '900 ' + fs + 'px ' + FONT; const w = g.measureText(word).width + 36; if (room < w + 32) return; const cx = left ? S.x + 20 + w / 2 : S.x + S.w - 20 - w / 2; rr(g, cx - w / 2, top + 20, w, 48, 24); fillStroke(g, col, 5); label(g, word, cx, top + 46, fs, '#fff', { stroke: 0 }); };
  tag(t('before'), !rtl, '#7b7189', wb); tag(t('after'), rtl, COL.green, wa);
  // the knob: a white disc with two arrowheads, a little alive while nobody holds it
  const pu = held || lv.reducedMotion ? 1 : 1 + Math.sin(lv.s * 5) * 0.05;
  g.save(); g.translate(x, ky); g.scale(pu, pu);
  g.beginPath(); g.arc(0, 4, 44, 0, 7); g.fillStyle = INK; g.fill();
  g.beginPath(); g.arc(0, 0, 44, 0, 7); fillStroke(g, '#fff', 6);
  g.fillStyle = COL.blue;
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 30, 0); g.lineTo(d * 10, -16); g.lineTo(d * 10, 16); g.closePath(); g.fill(); }
  g.restore();
}

// share the finished world: title and text only, so the host card shows the game's live thumbnail
export function shareWorld(lv, rec) {
  const worldName = t('world_' + WORLDS[Math.floor((lv.n - 1) / PER)]);
  const api = window.lib && window.lib.share;
  if (typeof api !== 'function') return Promise.resolve();
  const text = t('world_share', { world: worldName }) + (rec && rec.fast ? ' ' + t('rec_fast', { s: rec.fast.toFixed(1) }) : '');
  try { return Promise.resolve(api({ title: worldName, description: text, text })); }
  catch (e) { return Promise.reject(e); }
}

// share this week's count from any finished picture's card
export function shareWeek(n) {
  const api = window.lib && window.lib.share;
  if (typeof api !== 'function') return Promise.resolve();
  const title = t('title1') + ' ' + t('title2'), text = t('week_share', { n: Math.max(1, n) });
  try { return Promise.resolve(api({ title, description: text, text })); }
  catch (e) { return Promise.reject(e); }
}

// share the whole journey from the end screen: the game's name and how many levels were rubbed
export function shareAll() {
  const api = window.lib && window.lib.share;
  if (typeof api !== 'function') return Promise.resolve();
  const title = t('title1') + ' ' + t('title2'), text = t('world_share', { world: t('levels_count', { n: LEVEL_COUNT }) });
  try { return Promise.resolve(api({ title, description: text, text })); }
  catch (e) { return Promise.reject(e); }
}

let endFx = new Fx(), endSeen = -9, endT = 0, endBurst = 0, endReduced = false;

export function drawEnd(g, time, dt, info, go) {
  const reduced = !!(info.prefs && info.prefs.reduceMotion);
  if (time < endSeen || time - endSeen > 0.3 || reduced !== endReduced) { endFx = new Fx(reduced); endT = 0; endBurst = 0; endReduced = reduced; }
  endSeen = time; endT = reduced ? 4 : endT + dt;
  const max = LEVEL_COUNT * 3, perfect = info.total >= max, frac = info.total / max, k = ease.out(clamp(endT / 1.3));
  // celebration: one confetti burst up from the card, the perfect state repeats it every 2.4 s
  if (endT > 0.2 && (endBurst === 0 || (perfect && endT > endBurst * 2.4))) { endFx.confetti(360, 900, perfect ? 110 : 80); endFx.spark(360, 520, 14); endBurst++; }
  endFx.update(dt);
  // the backdrop is the world of the last level the player finished (the jungle after level 60)
  const lastBg = LEVELS[clamp(info.reached - 1, 1, LEVEL_COUNT) - 1].bg, lastWorld = WORLDS.find((w) => lastBg.indexOf(w) >= 0) || 'garden';
  cover(g, background(lastBg, lastWorld), Math.sin(time * 0.3) * 8);
  g.fillStyle = 'rgba(58,47,69,0.4)'; g.fillRect(0, -VIEW.oy, W, VIEW.th);
  rr(g, 50, 182, 620, 1010, 48); fillStroke(g, INK, 0);
  rr(g, 50, 170, 620, 1010, 48); fillStroke(g, '#fbefd0', 8);
  const head = perfect ? t('end_perfect') : t('end_sub', { n: LEVEL_COUNT }), hf = fitLines(g, head, perfect ? 88 : 62, 540);
  labelLines(g, hf, 360, 268, COL.orange, { lw: 12 });
  // star ring: the share of all 198 stars, filling up; gold rays turn behind it when it is full
  const cx = 360, cy = 530, R = 150, a0 = -Math.PI / 2, GAP = 0.55;   // before full completion the ring leaves a visible grey gap
  const a1 = a0 + (perfect ? Math.PI * 2 * k : Math.min(Math.PI * 2 * frac * k, Math.PI * 2 - GAP));
  if (perfect) {
    g.save(); g.translate(cx, cy); g.rotate(time * 0.35); g.globalAlpha = 0.5; g.fillStyle = COL.gold;
    for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, -R - 52); g.lineTo(26, -R - 52); g.closePath(); g.fill(); }
    g.restore();
  }
  g.save(); g.translate(cx, cy); const pz = perfect ? 1 + Math.sin(time * 4) * 0.025 : 1; g.scale(pz, pz); g.translate(-cx, -cy);
  g.lineCap = 'round';
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.lineWidth = 50; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.lineWidth = 34; g.strokeStyle = '#e4d4b4'; g.stroke();
  if (!perfect) { g.lineCap = 'butt'; g.beginPath(); g.arc(cx, cy, R, a1, a0 + Math.PI * 2); g.lineWidth = 34; g.strokeStyle = '#8f8496'; g.stroke(); g.lineCap = 'round'; }   // the missing stars: the darker grey of the locked tiles
  if (frac > 0) {
    const ae = a1;
    g.beginPath(); g.arc(cx, cy, R, a0, ae); g.lineWidth = 50; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(cx, cy, R, a0, ae); g.lineWidth = 34; g.strokeStyle = COL.gold; g.stroke();
  }
  g.restore();
  drawStar(g, cx, cy - 52, 40 + Math.sin(time * 3) * 2, true, Math.sin(time * 2) * 0.12);
  const shown = '\u202A' + Math.round(info.total * k) + ' / ' + max + '\u202C'; // left-to-right run so ar and ur read 140 / 180
  label(g, shown, cx, cy + 36, fitSize(g, shown, 66, 190), INK, { stroke: 0 });
  if (perfect) drawTrophy(g, 360, 788 + Math.sin(time * 3) * 8, 1.9);
  else button(g, 360, 810, 540, 120, t('end_more', { n: info.below }), go.more, time, 50, 0.04);
  const rtl = isRtl();
  button(g, rtl ? 506 : 214, 950, 270, 96, t('map'), go.map, time, 46, 0, 'blue');
  button(g, rtl ? 214 : 506, 950, 270, 96, t('menu'), go.menu, time, 46, 0, 'blue');
  button(g, 360, 1084, 556, 96, t('share'), go.shareAll, time, 46, 0, 'blue', shareDeco, 64);
  endFx.drawLow(g); endFx.drawHigh(g);
}

// FIRST-TIME TOUR (level 1 only, saved, skippable): the screen dims except a soft window around the one thing to do.
// Step 1 = the thing to rub (follows it as it moves), step 2 = NEXT. It is only a picture: every tap still reaches the game.
export function drawFtue(g, lv, time, go) {
  let shape = null;
  if (!lv.fixed) { const c = lv.targetPos(), r = Math.max(lv.target.w, lv.target.h) * 0.62 + 34; shape = { kind: 'circle', x: c.x, y: c.y, r }; }
  else if (lv.s - lv.cardHold > 1.8) shape = { kind: 'rect', x: 74, y: 1104 + VIEW.oy, w: 572, h: 112, r: 50 };
  if (!shape) return;
  const a = lv.fixed ? clamp((lv.s - lv.cardHold - 1.8) / 0.3) : clamp(lv.t / 0.6), rect = shape.kind === 'rect', pu = lv.reducedMotion ? 0 : Math.sin(time * 4) * (rect ? 3 : 6);
  const cut = (grow) => {
    g.beginPath(); g.rect(0, -VIEW.oy, W, VIEW.th);
    if (shape.kind === 'circle') { g.moveTo(shape.x + shape.r + grow, shape.y); g.arc(shape.x, shape.y, shape.r + grow, 0, Math.PI * 2, true); }
    else { const x = shape.x - grow, y = shape.y - grow, w = shape.w + grow * 2, h = shape.h + grow * 2, r = shape.r + grow; g.moveTo(x + r, y); g.arcTo(x, y, x, y + h, r); g.arcTo(x, y + h, x + w, y + h, r); g.arcTo(x + w, y + h, x + w, y, r); g.arcTo(x + w, y, x, y, r); g.closePath(); }
  };
  g.save();
  // soft edge: three stacked dims, each a little wider
  for (const [grow, al] of rect ? [[0, 0.2], [6, 0.16], [13, 0.16]] : [[0, 0.2], [14, 0.16], [30, 0.16]]) { cut(grow + pu); g.fillStyle = 'rgba(30,22,40,' + al * a + ')'; g.fill('evenodd'); }
  g.restore();
  // the window's own bright rim
  g.save(); g.globalAlpha = a; g.lineWidth = 6; g.strokeStyle = COL.gold;
  if (shape.kind === 'circle') { g.beginPath(); g.arc(shape.x, shape.y, shape.r + pu, 0, 7); g.stroke(); }
  else { rr(g, shape.x - pu, shape.y - pu, shape.w + pu * 2, shape.h + pu * 2, shape.r + pu); g.stroke(); }
  g.restore();
  // SKIP: a small pill in the bottom corner, in the bottom row's free cell; on the result card NEXT itself is the way on, so no SKIP there
  if (lv.fixed) return;
  const sx = cellX(3), sy = BOTY + 24;   // level 1 has no stickers, so the fourth bottom cell is free
  tap(sx, sy, CW, 64, go.skipFtue);
  g.save(); g.globalAlpha = a; rr(g, sx, sy, CW, 64, 32); fillStroke(g, '#fbefd0', 5); label(g, t('skip'), sx + CW / 2, sy + 33, fitSize(g, t('skip'), 28, CW - 32), INK, { stroke: 0 }); g.restore();
}
