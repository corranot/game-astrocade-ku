// PROTOTYPE - NOT FOR PRODUCTION
/**
 * My Town: the street of Brightbrook. Every fixed picture sends a friend to live here and every finished chapter
 * raises a building, so each win leaves something the player can see and tap. A chapter not yet finished shows its
 * building as a dashed plot with its name, the next goal. Rare friends from the picture of the day live at the far end
 * with a soft halo. The street scrolls sideways with a drag; a tapped friend reacts and shows its name.
 *
 * The rules at the top (layout, dailyPick, isNight) are pure and unit-tested; the rest draws on the game's canvas.
 * Only the friends and buildings on screen are drawn each frame.
 */
import { sticker, stick, shape, box, blob, heart, star, shadow, WHITE, NAVY, SUNNY, CORAL, MINT, VIOLET, SKY, ORANGE } from './art.js';
import { resident, RESIDENT_OF, RARES, RARE_TINT } from './levels.js';

export const W = 720, H = 1280;
/** Street geometry in canvas px: lot width, building plot width, the gate's width, the street line friends stand on. */
export const LOT = 150, PLOT = 320, GATE = 200, BASE = 1010, CHAPTER = 5;

/**
 * Where everything stands on the street. drawn[n] is true once picture n is fixed; chapters is how many chapters
 * the player has reached (the current one included); done[c] is true once chapter c is finished; rares lists the
 * rare friends owned, in the order they arrived. Returns { items, width }: each item is a building plot
 * { type: 'bld', c, x, built } or a friend { type: 'res', kind, n, rare, x }, x being its centre.
 */
export function layout(drawn, chapters, done, rares) {
  const items = []; let x = GATE;
  for (let c = 0; c < chapters; c++) {
    items.push({ type: 'bld', c, x: x + PLOT / 2, built: !!done[c] }); x += PLOT;
    for (let j = 0; j < CHAPTER; j++) { const n = c * CHAPTER + j; if (drawn[n] && RESIDENT_OF[n]) { items.push({ type: 'res', kind: RESIDENT_OF[n], n, rare: -1, x: x + LOT / 2 }); x += LOT; } }
  }
  for (const r of rares) if (RARES[r]) { items.push({ type: 'res', kind: RARES[r], n: -1, rare: r, x: x + LOT / 2 }); x += LOT; }
  return { items, width: Math.max(W, x + 120) };
}

/** Which entry of a pool of n is today's picture of the day: the same for everyone on a calendar day (ymd 20261201). */
export function dailyPick(ymd, n) {
  if (!(n > 0)) return -1;
  const y = Math.floor(ymd / 10000), m = Math.floor(ymd / 100) % 100, d = ymd % 100;
  return Math.floor(Date.UTC(y, m - 1, d) / 864e5) % n;
}

/** Evening and night in the player's own clock: windows light up and fireflies come out. */
export const isNight = (hour) => hour >= 19 || hour < 6;

// ---------- drawing ----------
const BUILDINGS = [ // wall, roof, door: Pet Clinic, Toy Shop, then the later chapters' buildings
  ['#FFFFFF', SKY, CORAL], ['#FFE08A', '#FF5C8A', VIOLET], ['#FFD9C2', '#B98CFF', CORAL], ['#DDF3FF', '#4C8DFF', SUNNY],
  ['#FFF1C9', '#FF8A3D', SKY], ['#FFE0EE', '#3DDC97', CORAL], ['#FF6B6B', '#8A5A3B', WHITE], ['#F2F7FF', '#7FA8FF', CORAL],
  ['#FFFFFF', CORAL, NAVY], ['#FFF4E0', '#FF7FB0', '#8A5A3B'], ['#C9A27A', '#3DDC97', SUNNY], ['#7B6BFF', SUNNY, CORAL],
];
let ui = null, st = null, glowDot = null;
const tintCache = new Map();

/** Hooks into the game's words and sounds: { T, banner, tag, disc, words, beep, tune, buzz, persist, back, toWall, playDaily }. */
export function init(hooks) { ui = hooks; }

/**
 * Opens the town. view: { items, width, fresh, raise, daily, wallOpen, hour }. fresh[i] is true for a friend that
 * arrives on this visit, raise the chapter whose building rises now (-1 none), daily the picture-of-the-day state
 * ('open', 'done' or null while locked), wallOpen whether the pictures button shows, hour the local hour.
 */
export function open(view) {
  const arrivals = []; let k = 0;
  st = { wallOpen: view.wallOpen, daily: view.daily }; placeButtons();
  const lead = view.raise >= 0 ? 1.4 : 0.5;
  view.items.forEach((it, i) => { if (it.type === 'res' && view.fresh[i]) arrivals.push({ i, t0: lead + k++ * 0.45 }); });
  const lastX = arrivals.length ? view.items[arrivals[arrivals.length - 1].i].x : view.raise >= 0 ? view.items.find((it) => it.type === 'bld' && it.c === view.raise).x : 0;
  st = { ...view, t: 0, arrivals, bits: [], cam: 0, vel: 0, drag: null, tapped: -1, tapAt: 0, focus: lastX, night: isNight(view.hour), raised: false };
  const bx = view.raise >= 0 ? view.items.find((it) => it.type === 'bld' && it.c === view.raise).x : null;
  st.lead = lead; st.bx = bx;
  st.cam = clampCam(bx != null ? bx - W * 0.5 : arrivals.length ? view.items[arrivals[0].i].x - W * 0.55 : 0);
  ui.tune([523, 659, 784, 1047], 120, 0.22, 0.07);
  return st;
}
export const state = () => st;
const maxCam = () => Math.max(0, st.width - W);
const clampCam = (c) => Math.max(0, Math.min(Math.max(0, (st ? st.width : W) - W), c));

/** Seconds into the visit when friend item i lands on its lot, or 0 when it was already home. */
const landAt = (i) => { const a = st.arrivals.find((q) => q.i === i); return a ? a.t0 + 0.7 : 0; };

export function update(dt) {
  st.t += dt;
  if (st.raise >= 0 && !st.raised && st.t > 0.5) { st.raised = true; const b = st.items.find((it) => it.type === 'bld' && it.c === st.raise); burst(b.x, BASE - 70, 40, true); ui.beep(120, 0.3, 'sine', 0.12, -40); ui.tune([523, 784, 1047, 1568], 90, 0.22, 0.08); ui.buzz('success'); st.shake = 0.3; }
  for (const a of st.arrivals) {
    const it = st.items[a.i], k = (st.t - a.t0) / 0.7;
    if (k > 0 && k < 1 && Math.random() < dt * 30) st.bits.push({ x: it.x - (1 - k) * 380, y: BASE - 120 - Math.sin(k * Math.PI) * 200, vx: 0, vy: -40, g: 0, life: 0.8, heart: true, c: it.rare >= 0 ? SUNNY : CORAL, s: 14 });
    if (k >= 1 && !a.landed) { a.landed = true; ui.beep(it.rare >= 0 ? 1320 : 880 + st.arrivals.indexOf(a) * 90, 0.12, 'triangle', 0.08); burst(it.x, BASE - 20, 12, false); }
  }
  if (st.shake > 0) st.shake -= dt;
  // the camera follows the arrivals, then rests; a drag moves it, and it glides and springs back at the ends
  if (st.drag) { /* moved by the finger */ } else if (st.arrivals.some((a) => !a.landed) || (st.raise >= 0 && st.t < 1.6)) {
    const live = st.arrivals.find((a) => !a.landed), fx = st.bx != null && st.t < st.lead ? st.bx : live ? st.items[live.i].x : st.focus;
    st.cam += (clampCam(fx - W * 0.55) - st.cam) * Math.min(1, dt * 3);
  } else {
    st.cam += st.vel * dt; st.vel *= Math.pow(0.04, dt);
    const c = clampCam(st.cam); if (c !== st.cam) { st.cam += (c - st.cam) * Math.min(1, dt * 10); st.vel *= 0.5; }
  }
  for (const b of st.bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; }
  st.bits = st.bits.filter((b) => b.life > 0);
}

function burst(x, y, n, dust) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (dust ? 160 : 220) + Math.random() * 260;
    st.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (dust ? 0.3 : 1) - (dust ? 40 : 260), g: dust ? 0 : 900, life: 0.6 + Math.random() * 0.5, c: dust ? '#EAD9BF' : [SUNNY, CORAL, MINT, VIOLET, SKY][i % 5], s: dust ? 12 + Math.random() * 10 : 6 + Math.random() * 4 });
  }
}

/** A press on the street: remembered for a drag. */
export function down(p) { st.drag = { x0: p[0], cam0: st.cam, last: p[0], at: st.t, v: 0 }; st.vel = 0; }
export function move(p) {
  if (!st.drag) return; const d = st.drag, raw = d.cam0 - (p[0] - d.x0), c = clampCam(raw);
  st.cam = c + (raw - c) * 0.35; // rubber band past the ends
  const dt = Math.max(0.001, st.t - d.at); d.v = -(p[0] - d.last) / dt; d.last = p[0]; d.at = st.t;
}
export function up() { if (st.drag) { st.vel = Math.max(-2400, Math.min(2400, st.drag.v || 0)); st.drag = null; } }

/** HUD buttons in canvas px, on the game's 8 px grid. */
export const TB = { wall: { x: 120, y: 1096, s: 96 }, back: { x: 312, y: 1096, s: 96 }, daily: { x: 504, y: 1096, s: 96 } };
/** The bottom row centred on the buttons that show, one 96 px gap apart. */
function placeButtons() {
  const row = [st.wallOpen && 'wall', 'back', st.daily && 'daily'].filter(Boolean), x0 = W / 2 - (row.length * 96 + (row.length - 1) * 96) / 2;
  row.forEach((k, i) => { TB[k].x = x0 + i * 192; });
}
const onB = (b, p) => Math.hypot(p[0] - b.x - b.s / 2, p[1] - b.y - b.s / 2) <= b.s / 2 + 8;

/** A tap: a button, or the friend under the finger reacts and shows its name. Returns what was hit. */
export function tap(p) {
  if (onB(TB.back, p)) { ui.beep(700, 0.08); ui.back(); return 'back'; }
  if (st.wallOpen && onB(TB.wall, p)) { ui.beep(880, 0.1, 'triangle'); ui.toWall(); return 'wall'; }
  if (st.daily && onB(TB.daily, p)) { if (st.daily === 'open') { ui.beep(1046, 0.1, 'triangle'); ui.playDaily(); } else ui.beep(330, 0.1); return 'daily'; }
  const wx = p[0] + st.cam;
  let best = -1, bd = 1e9;
  st.items.forEach((it, i) => { if (it.type !== 'res' || st.t < landAt(i)) return; const d = Math.abs(it.x - wx); if (d < LOT * 0.6 && p[1] > BASE - 230 && p[1] < BASE + 40 && d < bd) { bd = d; best = i; } });
  if (best >= 0) { st.tapped = best; st.tapAt = st.t; const it = st.items[best]; burst(it.x, BASE - 190, 8, false); ui.buzz('tap'); ui.tune(it.rare >= 0 ? [1047, 1319, 1568] : [784, 988], 80, 0.12, 0.07); return 'friend'; }
  return null;
}

/** A soft round light, drawn once. */
function glow() {
  if (!glowDot) { glowDot = document.createElement('canvas'); glowDot.width = glowDot.height = 128; const c = glowDot.getContext('2d'), r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,240,170,0.9)'); r.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }
  return glowDot;
}

/**
 * Draws a friend with its feet on (x, y) at scale k; a rare friend is washed in its colour and wears a halo.
 * Exported so the picture of the day can show its rare friend waiting in the scene.
 */
export function friend(ctx, kind, x, y, t, mood, act, k = 1) {
  const rare = RARE_TINT[kind];
  if (!rare) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); resident(ctx, kind, t, mood, act); ctx.restore(); return; }
  // the washed sprite is painted once per friend and mood (a fresh wash every frame was the town's biggest cost on slow
  // phones); it still breathes, glows and has stars circling it
  const key = kind + mood + (act > 0 ? 1 : 0);
  let c = tintCache.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = 260; c.height = 250; tintCache.set(key, c);
    const b = c.getContext('2d'); b.translate(130, 236); resident(b, kind, 0.3, mood, act > 0 ? 0.6 : 0); b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'source-atop'; b.globalAlpha = 0.42;
    if (rare === 'rainbow') { const gr = b.createLinearGradient(0, 40, 0, 240); [CORAL, ORANGE, SUNNY, MINT, SKY, VIOLET].forEach((col, i) => gr.addColorStop(i / 5, col)); b.fillStyle = gr; } else b.fillStyle = rare;
    b.fillRect(0, 0, 260, 250);
    b.globalCompositeOperation = 'destination-over'; b.globalAlpha = 0.6; b.drawImage(glow(), 10, 20, 240, 240); // the halo, behind the friend
  }
  ctx.drawImage(c, x - 130 * k, y - 236 * k, 260 * k, 250 * k);
  for (let i = 0; i < 2; i++) { const a = t * 1.6 + i * Math.PI; star(ctx, x + Math.cos(a) * 90 * k, y - 120 * k + Math.sin(a) * 60 * k, 12 * k + 4, SUNNY, a); } // two sparkles circle it (plain stars: bordered ones doubled the cost)
}

/** A chapter's building on its plot, centre x (screen), standing on base; grow 0-1 while it rises; ghost while still a goal. */
function building(ctx, c, x, base, grow, ghost, night, t) {
  const [wall, roof, door] = BUILDINGS[c % BUILDINGS.length], w = 240, h = 220;
  ctx.save(); ctx.translate(x, base);
  if (ghost) {
    ctx.globalAlpha = 0.55; ctx.setLineDash([18, 14]); ctx.lineWidth = 6; ctx.strokeStyle = WHITE;
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -h); ctx.lineTo(-w / 2 - 20, -h); ctx.lineTo(0, -h - 100); ctx.lineTo(w / 2 + 20, -h); ctx.lineTo(w / 2, -h); ctx.lineTo(w / 2, 0); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 1; ctx.restore();
    ui.tag(ui.T('bld' + c), { x, y: base - 130 }, NAVY, WHITE, 28, 220);
    return;
  }
  const sy = grow < 1 ? (grow < 0.7 ? grow / 0.7 * 1.1 : 1.1 - (grow - 0.7) / 0.3 * 0.1) : 1;
  ctx.scale(1 / Math.max(0.6, Math.sqrt(sy)), sy);
  shadow(ctx, 0, 6, w * 0.62);
  sticker(() => {
    box(ctx, -w / 2, -h, w, h, 14, wall);
    shape(ctx, [[-w / 2 - 26, -h + 8], [0, -h - 104], [w / 2 + 26, -h + 8]], roof);
    box(ctx, -32, -100, 64, 100, 28, door);
  });
  const lit = night ? '#FFE27A' : '#BFE9FF';
  for (const wx of [-w / 2 + 26, w / 2 - 82]) { box(ctx, wx, -h + 70, 56, 56, 10, lit); ctx.fillStyle = WHITE; ctx.fillRect(wx + 26, -h + 70, 4, 56); ctx.fillRect(wx, -h + 96, 56, 4); }
  if (night) { ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(t * 2 + c) * 0.1; ctx.drawImage(glow(), -w / 2 - 30, -h + 10, w + 60, 180); ctx.restore(); }
  // a sign on the roof's front: a heart for the clinic, a star for the toy shop, a dot for the rest
  ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(0, -h - 36, 30, 0, 7); ctx.fill();
  if (c === 0) heart(ctx, 0, -h - 40, 22, CORAL); else star(ctx, 0, -h - 36, 22, c === 1 ? SUNNY : roof, 0);
  ctx.restore();
  if (grow >= 1) ui.tag(ui.T('bld' + c), { x, y: base - h - 140 }, NAVY, WHITE, 28, 220);
}

const skies = {};
/** The town's sky by day or night with the sun's soft glow, drawn once: a gradient and a big glow every frame cost slow
 *  phones a frame while scrolling. Only the top 920 rows; the street covers the rest. */
function skyOf(night) {
  if (!skies[night]) {
    const c = skies[night] = document.createElement('canvas'); c.width = W; c.height = 920; const b = c.getContext('2d'), sky = b.createLinearGradient(0, 0, 0, 900);
    if (night) { sky.addColorStop(0, '#2A2F7A'); sky.addColorStop(1, '#6A5FC9'); } else { sky.addColorStop(0, '#7FD8FF'); sky.addColorStop(1, '#D8F4FF'); }
    b.fillStyle = sky; b.fillRect(0, 0, W, 920); b.globalAlpha = 0.7; b.drawImage(glow(), 470, 230, 240, 240);
  }
  return skies[night];
}
/** The whole town screen. */
export function draw(ctx, hud) {
  const night = st.night, cam = st.cam + (st.shake > 0 ? Math.sin(st.t * 60) * 3 : 0), t = st.t;
  ctx.drawImage(skyOf(night), 0, 0); // the sky and the sun's glow, painted once
  if (night) { ctx.fillStyle = WHITE; for (let i = 0; i < 26; i++) { const x = ((i * 137 - cam * 0.05) % W + W) % W, y = 80 + (i * 61) % 420; ctx.globalAlpha = 0.5 + Math.sin(t * 2 + i) * 0.4; ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  else { ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 4; i++) { const x = ((i * 260 + t * 8 - cam * 0.1) % (W + 300) + W + 300) % (W + 300) - 150, y = 330 + (i % 2) * 70; blob(ctx, x, y, 60, 24, 'rgba(255,255,255,0.85)'); blob(ctx, x + 40, y - 14, 40, 24, 'rgba(255,255,255,0.85)'); } }
  // the sun (or the moon) with a slow glow, and birds by day
  if (night) { ctx.save(); ctx.beginPath(); ctx.rect(500, 260, 180, 180); ctx.arc(616, 334, 44, 0, Math.PI * 2, true); ctx.clip('evenodd'); blob(ctx, 590, 350, 50, 50, '#FFF6D6'); ctx.restore(); } // a crescent moon
  else { ctx.save(); ctx.translate(590, 350); ctx.rotate(t * 0.2); ctx.fillStyle = 'rgba(255,214,90,0.55)'; for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(-10, -66); ctx.lineTo(0, -96); ctx.lineTo(10, -66); ctx.fill(); } ctx.restore(); blob(ctx, 590, 350, 56, 56, SUNNY); }
  if (!night) { ctx.strokeStyle = NAVY; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const bx = ((t * (30 + i * 8) + i * 260) % (W + 200)) - 100, by = 420 + i * 46 + Math.sin(t + i) * 10, f = Math.sin(t * 8 + i) * 8; ctx.beginPath(); ctx.moveTo(bx - 14, by - f); ctx.quadraticCurveTo(bx - 6, by - 6, bx, by); ctx.quadraticCurveTo(bx + 6, by - 6, bx + 14, by - f); ctx.stroke(); } }
  // far hills (0.2) and the mid layer of trees and little houses (0.5): only what is on screen
  ctx.fillStyle = night ? '#4C6FB0' : '#9BE3B0';
  for (let i = Math.floor(cam * 0.2 / 300) - 1; i < Math.floor((cam * 0.2 + W) / 300) + 2; i++) { const x = i * 300 - cam * 0.2; ctx.beginPath(); ctx.ellipse(x, 760, 260, 150 + (i % 2) * 40, 0, Math.PI, 0); ctx.fill(); }
  for (let i = Math.floor(cam * 0.5 / 220) - 1; i < Math.floor((cam * 0.5 + W) / 220) + 2; i++) {
    const x = i * 220 - cam * 0.5 + 60, sway = Math.sin(t * 1.3 + i) * 4;
    if ((i % 3 + 3) % 3 === 1) { // a little house far down the lane
      const wall = ['#FFE7C7', '#FFD3E2', '#D9F0FF'][(i % 3 + 3) % 3];
      ctx.fillStyle = night ? '#8A80C9' : wall; ctx.fillRect(x - 56, 820, 112, 90);
      ctx.fillStyle = night ? '#5A4FA0' : ['#FF8A7A', '#B98CFF', '#4CB6FF'][(i % 2 + 2) % 2]; ctx.beginPath(); ctx.moveTo(x - 70, 824); ctx.lineTo(x, 768); ctx.lineTo(x + 70, 824); ctx.fill();
      ctx.fillStyle = night ? '#FFE27A' : '#BFE9FF'; ctx.fillRect(x - 36, 846, 26, 24); ctx.fillRect(x + 10, 846, 26, 24);
      continue;
    }
    ctx.fillStyle = night ? '#6B4A3A' : '#B97A42'; ctx.fillRect(x - 8, 800, 16, 110);
    blob(ctx, x + sway, 790, 56, 64, night ? '#2F8A6A' : (i % 3 ? '#3DCB87' : '#2FB57A'));
  }
  // the street
  ctx.fillStyle = night ? '#3E9A6A' : '#5DD39A'; ctx.fillRect(0, 900, W, 380);
  ctx.fillStyle = night ? '#B9A58A' : '#EAD9BF'; ctx.fillRect(0, BASE - 18, W, 96);
  ctx.fillStyle = night ? '#A08C72' : '#D6BE9C'; for (let i = Math.floor(cam / 64); i < Math.floor((cam + W) / 64) + 1; i++) { const x = i * 64 - cam; ctx.beginPath(); ctx.ellipse(x + 20, BASE + 14 + (i % 2) * 26, 22, 9, 0, 0, 7); ctx.fill(); }
  // lamps along the street with paper bunting between them; lit at night
  const lampAt = (j) => GATE + j * 600 - cam;
  for (let j = Math.floor((cam - GATE) / 600) - 1; j <= Math.floor((cam + W - GATE) / 600) + 1; j++) {
    const x = lampAt(j), x2 = lampAt(j + 1);
    if (x2 > -40 && x < W + 40) { // bunting
      ctx.strokeStyle = 'rgba(31,42,107,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, BASE - 300); ctx.quadraticCurveTo((x + x2) / 2, BASE - 240, x2, BASE - 300); ctx.stroke();
      for (let f = 1; f < 12; f++) { const q = f / 12, fx = x + (x2 - x) * q, fy = BASE - 300 + 120 * q * (1 - q), sw = Math.sin(t * 3 + f + j) * 3; ctx.fillStyle = [CORAL, SUNNY, MINT, SKY, VIOLET][(f + j * 3 + 50) % 5]; ctx.beginPath(); ctx.moveTo(fx - 14, fy); ctx.lineTo(fx + 14, fy); ctx.lineTo(fx + sw, fy + 30); ctx.fill(); }
    }
    if (x < -40 || x > W + 40 || st.items.some((it) => it.type === 'bld' && Math.abs(it.x - cam - x) < PLOT / 2 + 30)) continue; // no lamp in front of a building
    ctx.fillStyle = '#2E7D6B'; ctx.fillRect(x - 6, BASE - 310, 12, 310); box(ctx, x - 22, BASE - 344, 44, 40, 12, night ? '#FFE27A' : '#E8F7FF');
    if (night) { ctx.save(); ctx.globalAlpha = 0.6; ctx.drawImage(glow(), x - 70, BASE - 394, 140, 140); ctx.restore(); }
  }
  // the gate of Brightbrook
  const gx = 90 - cam;
  if (gx > -160) { sticker(() => { stick(ctx, [[gx - 70, BASE], [gx - 70, BASE - 230]], 20, '#B97A42'); stick(ctx, [[gx + 70, BASE], [gx + 70, BASE - 230]], 20, '#B97A42'); box(ctx, gx - 96, BASE - 290, 192, 64, 18, CORAL); }); ui.words(ui.T('townName'), gx, BASE - 256, 28, 170, WHITE); }
  // buildings, then friends in front
  st.items.forEach((it) => {
    if (it.type !== 'bld') return; const x = it.x - cam; if (x < -200 || x > W + 200) return;
    const rising = st.raise === it.c, grow = rising ? Math.max(0, Math.min(1, (t - 0.5) / 0.9)) : 1;
    if (rising && t < 0.5) building(ctx, it.c, x, BASE - 70, 0, true, night, t);
    else building(ctx, it.c, x, BASE - 70, grow, !it.built, night, t);
  });
  let newest = -1; for (let i = st.items.length - 1; i >= 0; i--) if (st.items[i].type === 'res') { newest = i; break; }
  st.items.forEach((it, i) => {
    if (it.type !== 'res') return;
    const a = st.arrivals.find((q) => q.i === i); let x = it.x - cam, y = BASE, k = 1;
    if (a) { const q = (t - a.t0) / 0.7; if (q < 0) return; if (q < 1) { x -= (1 - q) * 380; y -= Math.sin(q * Math.PI) * 200; k = 0.9 + q * 0.1; } }
    if (x < -120 || x > W + 120) return;
    const tapped = st.tapped === i ? Math.max(0, 1 - (t - st.tapAt) / 1.2) : 0, wave = i === newest && t < 3.5 ? 0.6 : 0, jump = tapped > 0 ? Math.abs(Math.sin((1 - tapped) * Math.PI * 2)) * 40 * tapped : 0;
    const bob = Math.sin(t * 2.2 + i * 1.7) * 3; // breathing, every friend a little out of step
    friend(ctx, it.kind, x, y - jump + bob, t + i * 0.37, 'happy', Math.max(tapped, wave), 0.9 * k);
    if (tapped > 0) ui.tag(ui.T(it.rare >= 0 ? 'rare' + it.rare : 'r' + it.n), { x, y: BASE - 200 }, CORAL, WHITE, 30, 240);
    else if (it.n === 0 && t < 3) ui.tag(ui.T('hi'), { x, y: BASE - 200 }, CORAL, WHITE, 32, 160);
    else if (i === newest && a && t > a.t0 + 0.7 && t < a.t0 + 3) ui.tag(ui.T(it.rare >= 0 ? 'rareFriend' : 'newTag'), { x, y: BASE - 200 }, it.rare >= 0 ? ORANGE : MINT, WHITE, 30, 220);
  });
  if (night) for (let i = 0; i < 10; i++) { const x = ((i * 173 + Math.sin(t * 0.7 + i) * 40 - cam * 0.8) % W + W) % W, y = 700 + (i * 89) % 260 + Math.sin(t * 1.3 + i * 2) * 20; ctx.globalAlpha = 0.6 + Math.sin(t * 4 + i) * 0.4; ctx.drawImage(glow(), x - 14, y - 14, 28, 28); } ctx.globalAlpha = 1;
  for (const b of st.bits) { ctx.globalAlpha = Math.min(1, b.life * 2); const x = b.x - cam; if (b.heart) heart(ctx, x, b.y, b.s, b.c); else { ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(x, b.y, b.s, 0, 7); ctx.fill(); } }
  ctx.globalAlpha = 1;
  // HUD: the title and friend count under the top row, the way to the pictures, today's picture, the way back
  ui.banner(ui.T('town'), W / 2, 128, 52, 420, VIOLET, 1);
  const shown = st.items.filter((it, i) => it.type === 'res' && t >= landAt(i)).length;
  ui.tag(ui.T('friends').replace('{n}', shown), { x: W / 2, y: 208 }, NAVY, WHITE, 30, 320);
  if (st.wallOpen) { ui.disc(TB.wall); hud.pictureIcon(TB.wall); ui.tag(ui.T('pictures'), TB.wall, NAVY, WHITE, 26, 176); }
  if (st.daily) {
    const b = TB.daily, open = st.daily === 'open', cx = b.x + b.s / 2, cy = b.y + b.s / 2, pulse = open ? 1 + Math.abs(Math.sin(t * 3)) * 0.06 : 1;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(pulse, pulse); ctx.translate(-cx, -cy);
    ctx.fillStyle = 'rgba(31,42,107,0.22)'; ctx.beginPath(); ctx.arc(cx, cy + 5, b.s / 2, 0, 7); ctx.fill();
    ctx.fillStyle = open ? SUNNY : WHITE; ctx.beginPath(); ctx.arc(cx, cy, b.s / 2, 0, 7); ctx.fill();
    if (open) sticker(() => star(ctx, cx, cy, 28, ORANGE, Math.sin(t * 2) * 0.2));
    else { ctx.fillStyle = VIOLET; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, 7); ctx.fill(); ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(cx + 11, cy - 8, 22, 0, 7); ctx.fill(); }
    ctx.restore();
    ui.tag(ui.T(open ? 'potd' : 'tomorrow'), b, NAVY, WHITE, 26, 176);
  }
  ui.disc(TB.back); const bx = TB.back.x + TB.back.s / 2, by = TB.back.y + TB.back.s / 2;
  ctx.fillStyle = MINT; ctx.beginPath(); ctx.moveTo(bx - 20, by - 30); ctx.lineTo(bx + 30, by); ctx.lineTo(bx - 20, by + 30); ctx.closePath(); ctx.fill();
  ui.tag(ui.T('play'), TB.back, NAVY, WHITE, 26, 176);
}
