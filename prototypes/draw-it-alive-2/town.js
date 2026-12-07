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
import { sticker, stick, shape, box, blob, heart, star, shadow, tuft, bloom, GRASS, WHITE, NAVY, SUNNY, CORAL, MINT, VIOLET, SKY, ORANGE } from './art.js';
import { resident, RESIDENT_OF, RARES, RARE_TINT } from './levels.js';

export const W = 720, H = 1280;
/** Street geometry in stage px: lot width, building plot width, the gate's width, one chapter's block (its building
 *  and the five friends around it). */
export const LOT = 330, PLOT = 320, GATE = 200, CHAPTER = 5, BLOCK = PLOT + 2 * LOT, RARE_STEP = 130;
/** Where a chapter's five friends live, from the block's left edge: [x, row]; row 0 is the back lane, row 1 the
 *  street, row 2 the front lawn. Two play on the lawn with a friend on the lane right behind each, and one strolls the
 *  street between them, so every screen shows friends at three depths. Measured on every friend (resident-fit.js),
 *  none touches a building or a neighbour in its row. */
export const SLOTS = [[480, 2], [640, 1], [800, 2], [480, 0], [800, 0]];

/**
 * Where everything stands. drawn[n] is true once picture n is fixed; chapters is how many chapters the player has
 * reached (the current one included); done[c] is true once chapter c is finished; rares lists the rare friends owned,
 * in the order they arrived. Returns { items, width }: each item is a building plot { type: 'bld', c, x, built } or a
 * friend { type: 'res', kind, n, rare, x, row }, x being its centre.
 */
export function layout(drawn, chapters, done, rares) {
  const items = []; let x = GATE;
  for (let c = 0; c < chapters; c++) {
    items.push({ type: 'bld', c, x: x + PLOT / 2, built: !!done[c] });
    for (let j = 0; j < CHAPTER; j++) { const n = c * CHAPTER + j; if (drawn[n] && RESIDENT_OF[n]) items.push({ type: 'res', kind: RESIDENT_OF[n], n, rare: -1, x: x + SLOTS[j][0], row: SLOTS[j][1] }); }
    x += BLOCK;
  }
  let k = 0;
  for (const r of rares) if (RARES[r]) { items.push({ type: 'res', kind: RARES[r], n: -1, rare: r, x: x + RARE_STEP / 2 + k * RARE_STEP, row: 1 + (k % 2) }); k++; }
  return { items, width: Math.max(W, x + k * RARE_STEP + 120) };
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
const sprites = new Map();

/** Hooks into the game's words and sounds: { T, banner, tag, disc, words, beep, tune, buzz, back, toWall, playDaily, oy }. */
export function init(hooks) { ui = hooks; }

/** The town's rows on a screen of any height (stage px; the canvas runs from -oy to H + oy): the bottom buttons, the
 *  front lawn's line, the street's line, the back lane's line. */
function rows() {
  const oy = ui.oy ? ui.oy() : 0, bot = H + oy, lawn = bot - 206, street = lawn - 170;
  return { oy, top: -oy, bot, btn: bot - 184, lawn, street, lane: street - 190 };
}
export const ROW_K = [0.5, 0.8, 0.95]; // back lane, street, lawn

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
  // the back lane's walkers: friends the player already has, strolling past behind the street
  const kinds = view.items.filter((it) => it.type === 'res').map((it) => it.kind);
  const walkers = kinds.length ? Array.from({ length: Math.min(9, kinds.length + 2) }, (_, j) => ({ kind: kinds[(j * 7 + 3) % kinds.length], dir: j % 2 ? -1 : 1, v: 34 + (j * 13) % 30, x0: j * 211 })) : [];
  st = { ...view, t: 0, arrivals, bits: [], cam: 0, vel: 0, drag: null, tapped: -1, tapAt: 0, focus: lastX, night: isNight(view.hour), raised: false, walkers };
  const bx = view.raise >= 0 ? view.items.find((it) => it.type === 'bld' && it.c === view.raise).x : null;
  st.lead = lead; st.bx = bx;
  const first = view.items.find((it) => it.type === 'bld'); // with nothing arriving, open on the first building and the friends beside it
  st.cam = clampCam(bx != null ? bx - W * 0.5 : arrivals.length ? view.items[arrivals[0].i].x - W * 0.55 : first ? first.x - 200 : 0);
  ui.tune([523, 659, 784, 1047], 120, 0.22, 0.07);
  return st;
}
export const state = () => st;
const clampCam = (c) => Math.max(0, Math.min(Math.max(0, (st ? st.width : W) - W), c));

/** Seconds into the visit when friend item i lands on its spot, or 0 when it was already home. */
const landAt = (i) => { const a = st.arrivals.find((q) => q.i === i); return a ? a.t0 + 0.7 : 0; };
const rowY = (R, row) => (row === 2 ? R.lawn : row === 1 ? R.street : R.lane);

export function update(dt) {
  st.t += dt; const R = rows();
  if (st.raise >= 0 && !st.raised && st.t > 0.5) { st.raised = true; const b = st.items.find((it) => it.type === 'bld' && it.c === st.raise); burst(b.x, R.street - 110, 40, true); ui.beep(120, 0.3, 'sine', 0.12, -40); ui.tune([523, 784, 1047, 1568], 90, 0.22, 0.08); ui.buzz('success'); st.shake = 0.3; }
  for (const a of st.arrivals) {
    const it = st.items[a.i], k = (st.t - a.t0) / 0.7, y = rowY(R, it.row);
    if (k > 0 && k < 1 && Math.random() < dt * 30) st.bits.push({ x: it.x - (1 - k) * 380, y: y - 120 - Math.sin(k * Math.PI) * 200, vx: 0, vy: -40, g: 0, life: 0.8, heart: true, c: it.rare >= 0 ? SUNNY : CORAL, s: 14 });
    if (k >= 1 && !a.landed) { a.landed = true; ui.beep(it.rare >= 0 ? 1320 : 880 + st.arrivals.indexOf(a) * 90, 0.12, 'triangle', 0.08); burst(it.x, y - 20, 12, false); }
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

/** HUD buttons in stage px, on the game's 8 px grid; their row sits 184 px above the screen's bottom. */
export const TB = { wall: { x: 120, y: 1096, s: 96 }, back: { x: 312, y: 1096, s: 96 }, daily: { x: 504, y: 1096, s: 96 } };
/** The bottom row centred on the buttons that show, one 96 px gap apart. */
function placeButtons() {
  const row = [st.wallOpen && 'wall', 'back', st.daily && 'daily'].filter(Boolean), x0 = W / 2 - (row.length * 96 + (row.length - 1) * 96) / 2, y = rows().btn;
  row.forEach((k, i) => { TB[k].x = x0 + i * 192; TB[k].y = y; });
}
const onB = (b, p) => Math.hypot(p[0] - b.x - b.s / 2, p[1] - b.y - b.s / 2) <= b.s / 2 + 8;

/** Where friend i stands on screen now (feet), with its scale: strolling on the street, playing on the lawn. */
function spotOf(it, i, t, cam, R) {
  const k = ROW_K[it.row] * (0.88 + ((i * 37) % 5) * 0.06); let x = it.x - cam, y = rowY(R, it.row), dir = 1, rot = 0, act = 0;
  if (it.row === 1) { const ph = t * 0.35 + i * 1.3; x += Math.sin(ph) * 36; dir = Math.cos(ph) >= 0 ? 1 : -1; y -= Math.abs(Math.sin(t * 7 + i)) * 6; }
  else {
    const play = i % 3, ph = t + i * 0.9;
    if (play === 0) { const q = ph % 2.2; if (q < 0.5) y -= Math.sin(q / 0.5 * Math.PI) * 46; dir = Math.floor(ph / 2.2) % 2 ? -1 : 1; } // hops, turning between hops
    else if (play === 1) { rot = Math.sin(ph * 3) * 0.14; x += Math.sin(ph * 1.5) * 10; } // dances
    else { act = Math.floor(ph / 1.4) % 2 ? 0.6 : 0; dir = -1; } // waves at the street
  }
  return { x, y, k, dir, rot, act };
}

/** A tap: a button, or the friend under the finger reacts and shows its name. Returns what was hit. */
/** True when p is on one of the town's bottom buttons (back, wall, daily), which act on the press. */
export const onHud = (p) => onB(TB.back, p) || (st.wallOpen && onB(TB.wall, p)) || (st.daily && onB(TB.daily, p));

export function tap(p) {
  if (onB(TB.back, p)) { ui.beep(700, 0.08); ui.back(); return 'back'; }
  if (st.wallOpen && onB(TB.wall, p)) { ui.beep(880, 0.1, 'triangle'); ui.toWall(); return 'wall'; }
  if (st.daily && onB(TB.daily, p)) { if (st.daily === 'open') { ui.beep(1046, 0.1, 'triangle'); ui.playDaily(); } else ui.beep(330, 0.1); return 'daily'; }
  const R = rows(); let best = -1, bd = 1e9;
  st.items.forEach((it, i) => {
    if (it.type !== 'res' || st.t < landAt(i)) return;
    const s = spotOf(it, i, st.t, st.cam, R), d = Math.hypot(p[0] - s.x, p[1] - (s.y - 90 * s.k)) - it.row * 20; // the front row wins a tie
    if (Math.hypot(p[0] - s.x, p[1] - (s.y - 90 * s.k)) < 100 * s.k && d < bd) { bd = d; best = i; }
  });
  if (best >= 0) { st.tapped = best; st.tapAt = st.t; const it = st.items[best], s = spotOf(it, best, st.t, st.cam, R); burst(s.x + st.cam, s.y - 190 * s.k, 8, false); ui.buzz('tap'); ui.tune(it.rare >= 0 ? [1047, 1319, 1568] : [784, 988], 80, 0.12, 0.07); return 'friend'; }
  return null;
}

/** A soft round light, drawn once. */
function glow() {
  if (!glowDot) { glowDot = document.createElement('canvas'); glowDot.width = glowDot.height = 128; const c = glowDot.getContext('2d'), r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,240,170,0.9)'); r.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }
  return glowDot;
}

/** A friend painted once per kind, mood and pose (feet at SPR_X, SPR_Y of an SPR_W x SPR_H canvas): a crowd of sixty costs
 *  sixty copies, not sixty paintings. A rare friend is washed in its colour and has its halo baked in. */
/** The canvas a friend is painted into once, with its feet at (SPR_X, SPR_Y): room for a roof, a flag or a firework. */
export const SPR_W = 340, SPR_H = 320, SPR_X = 170, SPR_Y = 300;
function sprite(kind, mood, act) {
  const key = kind + mood + (act > 0 ? 1 : 0); let c = sprites.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = SPR_W; c.height = SPR_H;
  const b = c.getContext('2d'); b.translate(SPR_X, SPR_Y); resident(b, kind, 0.3, mood, act > 0 ? 0.6 : 0); b.setTransform(1, 0, 0, 1, 0, 0);
  const rare = RARE_TINT[kind];
  if (rare) {
    b.globalCompositeOperation = 'source-atop'; b.globalAlpha = 0.42;
    if (rare === 'rainbow') { const gr = b.createLinearGradient(0, SPR_Y - 196, 0, SPR_Y + 4); [CORAL, ORANGE, SUNNY, MINT, SKY, VIOLET].forEach((col, i) => gr.addColorStop(i / 5, col)); b.fillStyle = gr; } else b.fillStyle = rare;
    b.fillRect(0, 0, SPR_W, SPR_H);
    b.globalCompositeOperation = 'destination-over'; b.globalAlpha = 0.6; b.drawImage(glow(), SPR_X - 120, SPR_Y - 216, 240, 240); // the halo, behind the friend
  }
  // cut to the painted pixels: a crowd of mostly empty squares was most of the town's cost on a slow phone
  const d = b.getImageData(0, 0, SPR_W, SPR_H).data; let x0 = SPR_W, y0 = SPR_H, x1 = 0, y1 = 0;
  for (let y = 0; y < SPR_H; y++) for (let x = 0; x < SPR_W; x++) if (d[(y * SPR_W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) { x0 = y0 = 0; x1 = y1 = 1; }
  const tr = document.createElement('canvas'); tr.width = x1 - x0 + 1; tr.height = y1 - y0 + 1; tr.getContext('2d').drawImage(c, -x0, -y0);
  tr.ox = x0 - SPR_X; tr.oy = y0 - SPR_Y; sprites.set(key, tr);
  return tr;
}

/**
 * Draws a friend with its feet on (x, y) at scale k, facing right (dir -1 left), tipped by rot; a rare friend is
 * washed in its colour, wears a halo and has two sparkles circling it. Also used by the picture of the day.
 */
export function friend(ctx, kind, x, y, t, mood, act, k = 1, dir = 1, rot = 0) {
  const c = sprite(kind, mood, act);
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(dir * k, k); ctx.drawImage(c, c.ox, c.oy); ctx.restore();
  if (RARE_TINT[kind]) for (let i = 0; i < 2; i++) { const a = t * 1.6 + i * Math.PI; star(ctx, x + Math.cos(a) * 90 * k, y - 120 * k + Math.sin(a) * 60 * k, 12 * k + 4, SUNNY, a); } // plain stars: bordered ones doubled the cost
}

/** A label that slides inside the screen near its edges, never cut. */
const label = (str, x, y, fill, size, maxW) => ui.tag(str, { x, y, clamp: true }, fill, WHITE, size, maxW);

/** A chapter's building on its plot, centre x (screen), standing on base; grow 0-1 while it rises; ghost while still a goal. */
function building(ctx, c, x, base, grow, ghost, night, t) {
  const [wall, roof, door] = BUILDINGS[c % BUILDINGS.length], w = 240, h = 220;
  ctx.save(); ctx.translate(x, base);
  if (ghost) {
    // a goal's dashed outline shows only with its name: an unnamed edge of it reads as a stray line through friends
    if (x < -40 || x > W + 40) { ctx.restore(); return; }
    ctx.globalAlpha = 0.55; ctx.setLineDash([18, 14]); ctx.lineWidth = 6; ctx.strokeStyle = WHITE;
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -h); ctx.lineTo(-w / 2 - 20, -h); ctx.lineTo(0, -h - 100); ctx.lineTo(w / 2 + 20, -h); ctx.lineTo(w / 2, -h); ctx.lineTo(w / 2, 0); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 1; ctx.restore();
    label(ui.T('bld' + c), x, base - h - 60, NAVY, 28, 220);
    return;
  }
  const sy = grow < 1 ? (grow < 0.7 ? grow / 0.7 * 1.1 : 1.1 - (grow - 0.7) / 0.3 * 0.1) : 1;
  ctx.scale(1 / Math.max(0.6, Math.sqrt(sy)), sy);
  shadow(ctx, 0, 6, w * 0.62);
  sticker(() => {
    box(ctx, -w / 2, -h, w, h, 14, wall);
    shape(ctx, [[-w / 2 - 26, -h + 8], [0, -h - 104], [w / 2 + 26, -h + 8]], roof);
    box(ctx, -32, -100, 64, 100, 28, door);
    box(ctx, w / 2 - 70, -h - 70, 30, 60, 6, roof); // a chimney
  });
  const lit = night ? '#FFE27A' : '#BFE9FF';
  for (const wx of [-w / 2 + 26, w / 2 - 82]) { box(ctx, wx, -h + 70, 56, 56, 10, lit); ctx.fillStyle = WHITE; ctx.fillRect(wx + 26, -h + 70, 4, 56); ctx.fillRect(wx, -h + 96, 56, 4); }
  if (night) { ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(t * 2 + c) * 0.1; ctx.drawImage(glow(), -w / 2 - 30, -h + 10, w + 60, 180); ctx.restore(); }
  else for (let i = 0; i < 3; i++) { const a = (t * 0.4 + i / 3) % 1; ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - a)})`; ctx.beginPath(); ctx.arc(w / 2 - 55 + Math.sin(a * 6 + c) * 10, -h - 80 - a * 120, 12 + a * 18, 0, 7); ctx.fill(); } // chimney smoke
  // a sign on the roof's front: a heart for the clinic, a star for the toy shop, a dot for the rest
  ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(0, -h - 36, 30, 0, 7); ctx.fill();
  if (c === 0) heart(ctx, 0, -h - 40, 22, CORAL); else star(ctx, 0, -h - 36, 22, c === 1 ? SUNNY : roof, 0);
  ctx.restore();
  if (grow >= 1 && x > -40 && x < W + 40) label(ui.T('bld' + c), x, base - h - 150, NAVY, 28, 220);
}

const grounds = {};
/** The street and the lawn, painted once per screen height and time of day as a 768 px tile that repeats along the
 *  street (cobbles every 64 px, a tuft or a flower every 96 px): painting them every frame cost slow phones a frame. */
const TILE = 768;
function groundOf(night, R) {
  const key = night + '|' + R.oy; if (grounds[key]) return grounds[key];
  const y0 = R.lane + 12, h = R.bot - y0, c = grounds[key] = document.createElement('canvas'); c.width = TILE; c.height = h;
  const b = c.getContext('2d'); b.translate(0, -y0);
  b.fillStyle = night ? '#3E9A6A' : '#5DD39A'; b.fillRect(0, y0, TILE, h);
  b.fillStyle = night ? '#B9A58A' : '#EAD9BF'; b.fillRect(0, R.street - 18, TILE, 96);
  b.fillStyle = night ? '#A08C72' : '#D6BE9C'; for (let i = 0; i < TILE / 64; i++) { b.beginPath(); b.ellipse(i * 64 + 20, R.street + 14 + (i % 2) * 26, 22, 9, 0, 0, 7); b.fill(); }
  b.fillStyle = night ? '#358A5E' : '#4CC48A'; b.fillRect(0, R.street + 78, TILE, 10); // the lawn's edge
  for (let i = 0; i < TILE / 96; i++) {
    const x = i * 96 + (i * 37) % 40, y = R.street + 130 + ((i * 53) % 3) * 36;
    if (i % 3) tuft(b, x, y, night ? '#2F8A6A' : GRASS); else bloom(b, x, y - 10, 11, [CORAL, SUNNY, VIOLET, SKY][i % 4]);
    bloom(b, x + 48, R.bot - 22, 9, [SUNNY, CORAL, SKY, VIOLET][(i + 1) % 4]); // a row of little flowers along the bottom edge
  }
  return c;
}
/** A hot-air balloon drifting over the town with a friend waving from its basket. */
function balloon(ctx, x, y, kind, t, i) {
  const col = [CORAL, VIOLET, SKY][i % 3];
  ctx.strokeStyle = 'rgba(31,42,107,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 46, y + 40); ctx.lineTo(x - 22, y + 104); ctx.moveTo(x + 46, y + 40); ctx.lineTo(x + 22, y + 104); ctx.stroke();
  sticker(() => blob(ctx, x, y, 64, 74, col));
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(x, y, 22, 72, 0, 0, 7); ctx.fill();
  ctx.fillStyle = SUNNY; ctx.beginPath(); ctx.ellipse(x, y + 4, 64, 12, 0, 0, 7); ctx.fill();
  if (kind) friend(ctx, kind, x, y + 122, t, 'happy', Math.floor(t / 1.3 + i) % 2 ? 0.6 : 0, 0.34); // peeks over the basket's rim
  sticker(() => box(ctx, x - 28, y + 100, 56, 34, 8, '#B97A42'));
}

const skies = {};
/** The town's sky by day or night with the sun's soft glow, painted once per screen height. */
function skyOf(night, R) {
  const key = night + '|' + R.oy;
  if (!skies[key]) {
    const h = R.street - R.top, c = skies[key] = document.createElement('canvas'); c.width = W; c.height = h; const b = c.getContext('2d'), sky = b.createLinearGradient(0, 0, 0, h);
    if (night) { sky.addColorStop(0, '#2A2F7A'); sky.addColorStop(1, '#6A5FC9'); } else { sky.addColorStop(0, '#7FD8FF'); sky.addColorStop(1, '#D8F4FF'); }
    b.fillStyle = sky; b.fillRect(0, 0, W, h); b.globalAlpha = 0.7; b.drawImage(glow(), 470, 230 + R.oy, 240, 240);
  }
  return skies[key];
}
/** The whole town screen. */
export function draw(ctx, hud) {
  const night = st.night, cam = st.cam + (st.shake > 0 ? Math.sin(st.t * 60) * 3 : 0), t = st.t, R = rows(), sunY = 350;
  if (TB.back.y !== R.btn) placeButtons(); // the screen changed shape
  ctx.drawImage(skyOf(night, R), 0, R.top);
  if (night) { ctx.fillStyle = WHITE; for (let i = 0; i < 30; i++) { const x = ((i * 137 - cam * 0.05) % W + W) % W, y = R.top + 60 + (i * 61) % (R.street - R.top - 400); ctx.globalAlpha = 0.5 + Math.sin(t * 2 + i) * 0.4; ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  else for (let i = 0; i < 5; i++) { const x = ((i * 260 + t * 8 - cam * 0.1) % (W + 300) + W + 300) % (W + 300) - 150, y = R.top + 290 + (i % 3) * 90; blob(ctx, x, y, 60, 24, 'rgba(255,255,255,0.85)'); blob(ctx, x + 40, y - 14, 40, 24, 'rgba(255,255,255,0.85)'); }
  // the sun (or the moon) with a slow glow, and birds by day
  if (night) { ctx.save(); ctx.beginPath(); ctx.rect(500, sunY - 90, 180, 180); ctx.arc(616, sunY - 16, 44, 0, Math.PI * 2, true); ctx.clip('evenodd'); blob(ctx, 590, sunY, 50, 50, '#FFF6D6'); ctx.restore(); } // a crescent moon
  else { ctx.save(); ctx.translate(590, sunY); ctx.rotate(t * 0.2); ctx.fillStyle = 'rgba(255,214,90,0.55)'; for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(-10, -66); ctx.lineTo(0, -96); ctx.lineTo(10, -66); ctx.fill(); } ctx.restore(); blob(ctx, 590, sunY, 56, 56, SUNNY); }
  if (!night) { ctx.strokeStyle = NAVY; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = 0; i < 4; i++) { const bx = ((t * (30 + i * 8) + i * 260) % (W + 200)) - 100, by = sunY + 80 + i * 46 + Math.sin(t + i) * 10, f = Math.sin(t * 8 + i) * 8; ctx.beginPath(); ctx.moveTo(bx - 14, by - f); ctx.quadraticCurveTo(bx - 6, by - 6, bx, by); ctx.quadraticCurveTo(bx + 6, by - 6, bx + 14, by - f); ctx.stroke(); } }
  // hot-air balloons drifting high over the town, a friend waving from each basket
  for (let i = 0; i < (ui.quality && ui.quality() > 1 ? 1 : 2); i++) { const span = W + 400, x = ((i * 430 + t * 14 - cam * 0.15) % span + span) % span - 200, y = R.top + 330 + i * 150 + Math.sin(t * 0.8 + i * 2) * 14; balloon(ctx, x, y, st.walkers.length ? st.walkers[(i * 4 + 1) % st.walkers.length].kind : null, t, i); }
  // far hills (0.2), then the back row (0.5): little houses with smoking chimneys and trees that sway
  const hz = R.lane - 60;
  ctx.fillStyle = night ? '#4C6FB0' : '#9BE3B0';
  for (let i = Math.floor(cam * 0.2 / 300) - 1; i < Math.floor((cam * 0.2 + W) / 300) + 2; i++) { const x = i * 300 - cam * 0.2; ctx.beginPath(); ctx.ellipse(x, hz - 90, 260, 150 + (i % 2) * 40, 0, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = night ? '#3E9A6A' : '#7FD9A6'; ctx.fillRect(0, hz - 92, W, R.lane - hz + 92);
  for (let i = Math.floor(cam * 0.5 / 220) - 1; i < Math.floor((cam * 0.5 + W) / 220) + 2; i++) {
    const x = i * 220 - cam * 0.5 + 60, sway = Math.sin(t * 1.3 + i) * 4, m = (i % 3 + 3) % 3, b = hz - 30;
    if (m !== 0) { // little houses down the lane, smoke curling from their chimneys
      const wall = ['#FFE7C7', '#FFD3E2', '#D9F0FF'][(i % 3 + 3) % 3];
      ctx.fillStyle = night ? '#8A80C9' : wall; ctx.fillRect(x - 56, b - 90, 112, 90);
      ctx.fillStyle = night ? '#5A4FA0' : ['#FF8A7A', '#B98CFF', '#4CB6FF'][(i % 2 + 2) % 2]; ctx.beginPath(); ctx.moveTo(x - 70, b - 86); ctx.lineTo(x, b - 142); ctx.lineTo(x + 70, b - 86); ctx.fill(); ctx.fillRect(x + 22, b - 140, 16, 34);
      ctx.fillStyle = night ? '#FFE27A' : '#BFE9FF'; ctx.fillRect(x - 36, b - 64, 26, 24); ctx.fillRect(x + 10, b - 64, 26, 24);
      for (let q = 0; q < 2; q++) { const a = (t * 0.35 + q / 2 + i * 0.13) % 1; ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - a)})`; ctx.beginPath(); ctx.arc(x + 30 + Math.sin(a * 5) * 8, b - 150 - a * 90, 8 + a * 12, 0, 7); ctx.fill(); }
      continue;
    }
    ctx.fillStyle = night ? '#6B4A3A' : '#B97A42'; ctx.fillRect(x - 8, b - 110, 16, 110);
    blob(ctx, x + sway, b - 120, 56, 64, night ? '#2F8A6A' : (m ? '#3DCB87' : '#2FB57A'));
  }
  // the back lane: a sandy path where friends stroll past (0.7)
  ctx.fillStyle = night ? '#A08C72' : '#F2E3C6'; ctx.fillRect(0, R.lane - 14, W, 26);
  const q = ui.quality ? ui.quality() : 0; // a slow phone gets a quieter back lane and sky
  for (const w of q ? st.walkers.slice(0, q > 1 ? 2 : 5) : st.walkers) {
    const span = W + 260, x = ((w.x0 + w.dir * t * w.v - cam * 0.7) % span + span) % span - 130;
    friend(ctx, w.kind, x, R.lane - Math.abs(Math.sin(t * 6 + w.x0)) * 6, t, 'happy', 0, ROW_K[0], w.dir);
  }
  // the street and the front lawn: one painted tile, repeated
  const gt = groundOf(night, R), gx0 = -(((cam % TILE) + TILE) % TILE);
  for (let x = gx0; x < W; x += TILE) ctx.drawImage(gt, x, R.lane + 12);
  // lamps along the street with paper bunting between them; lit at night
  const lampAt = (j) => GATE + j * 600 - cam, top = R.street - 300;
  for (let j = Math.floor((cam - GATE) / 600) - 1; j <= Math.floor((cam + W - GATE) / 600) + 1; j++) {
    const x = lampAt(j), x2 = lampAt(j + 1);
    if (x2 > -40 && x < W + 40) { // bunting that flutters
      ctx.strokeStyle = 'rgba(31,42,107,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, top); ctx.quadraticCurveTo((x + x2) / 2, top + 60 + Math.sin(t * 1.5 + j) * 6, x2, top); ctx.stroke();
      for (let f = 1; f < 12; f++) { const q = f / 12, fx = x + (x2 - x) * q, fy = top + (120 + Math.sin(t * 1.5 + j) * 12) * q * (1 - q), sw = Math.sin(t * 3 + f + j) * 5; ctx.fillStyle = [CORAL, SUNNY, MINT, SKY, VIOLET][(f + j * 3 + 50) % 5]; ctx.beginPath(); ctx.moveTo(fx - 14, fy); ctx.lineTo(fx + 14, fy); ctx.lineTo(fx + sw, fy + 30); ctx.fill(); }
    }
    if (x < -40 || x > W + 40 || st.items.some((it) => it.type === 'bld' && Math.abs(it.x - cam - x) < PLOT / 2 + 30)) continue; // no lamp in front of a building
    ctx.fillStyle = '#2E7D6B'; ctx.fillRect(x - 6, top - 10, 12, R.street - top + 10); box(ctx, x - 22, top - 44, 44, 40, 12, night ? '#FFE27A' : '#E8F7FF');
    if (night) { ctx.save(); ctx.globalAlpha = 0.6; ctx.drawImage(glow(), x - 70, top - 94, 140, 140); ctx.restore(); }
  }
  // the gate of Brightbrook
  const gx = 90 - cam, gb = R.street;
  if (gx > -160) { sticker(() => { stick(ctx, [[gx - 70, gb], [gx - 70, gb - 230]], 20, '#B97A42'); stick(ctx, [[gx + 70, gb], [gx + 70, gb - 230]], 20, '#B97A42'); box(ctx, gx - 96, gb - 290, 192, 64, 18, CORAL); }); ui.words(ui.T('townName'), gx, gb - 256, 28, 170, WHITE); }
  // buildings, then the street's friends, then the lawn's friends in front
  st.items.forEach((it) => {
    if (it.type !== 'bld') return; const x = it.x - cam; if (x < -200 || x > W + 200) return;
    const rising = st.raise === it.c, grow = rising ? Math.max(0, Math.min(1, (t - 0.5) / 0.9)) : 1;
    if (rising && t < 0.5) building(ctx, it.c, x, R.street - 40, 0, true, night, t);
    else building(ctx, it.c, x, R.street - 40, grow, !it.built, night, t);
  });
  let newest = -1; for (let i = st.items.length - 1; i >= 0; i--) if (st.items[i].type === 'res') { newest = i; break; }
  const tags = [];
  for (const row of [0, 1, 2]) st.items.forEach((it, i) => {
    if (it.type !== 'res' || it.row !== row) return;
    const a = st.arrivals.find((q) => q.i === i), s = spotOf(it, i, t, cam, R); let { x, y, k } = s;
    if (a) { const q = (t - a.t0) / 0.7; if (q < 0) return; if (q < 1) { x -= (1 - q) * 380; y -= Math.sin(q * Math.PI) * 200; k *= 0.9 + q * 0.1; } }
    if (x < -130 || x > W + 130) return;
    const tapped = st.tapped === i ? Math.max(0, 1 - (t - st.tapAt) / 1.2) : 0, wave = i === newest && t < 3.5 ? 0.6 : 0, jump = tapped > 0 ? Math.abs(Math.sin((1 - tapped) * Math.PI * 2)) * 40 * tapped : 0;
    friend(ctx, it.kind, x, y - jump, t + i * 0.37, 'happy', Math.max(tapped, wave, s.act), k, s.dir, s.rot);
    const ty = y + sprite(it.kind, 'happy', 0).oy * k - 34; // just above the friend's own top, so a tall neighbour never sits under it
    if (tapped > 0) tags.push([ui.T(it.rare >= 0 ? 'rare' + it.rare : 'r' + it.n), x, ty, CORAL]);
    else if (it.n === 0 && t < 3) tags.push([ui.T('hi'), x, ty, CORAL]);
    else if (i === newest && a && t > a.t0 + 0.7 && t < a.t0 + 3) tags.push([ui.T(it.rare >= 0 ? 'rareFriend' : 'newTag'), x, ty, it.rare >= 0 ? ORANGE : MINT]);
  });
  // butterflies over the lawn by day, fireflies at night
  if (night) for (let i = 0; i < 12; i++) { const x = ((i * 173 + Math.sin(t * 0.7 + i) * 40 - cam * 0.8) % W + W) % W, y = R.lane - 100 + (i * 89) % (R.lawn - R.lane + 40) + Math.sin(t * 1.3 + i * 2) * 20; ctx.globalAlpha = 0.6 + Math.sin(t * 4 + i) * 0.4; ctx.drawImage(glow(), x - 14, y - 14, 28, 28); }
  else for (let i = 0; i < (q ? 2 : 4); i++) { const x = ((i * 197 + t * 40 * (i % 2 ? 1 : -1) - cam * 0.9) % (W + 80) + W + 80) % (W + 80) - 40, y = R.street + 40 + (i * 61) % 120 + Math.sin(t * 2.3 + i) * 24, f = Math.abs(Math.sin(t * 14 + i)); ctx.fillStyle = [SUNNY, CORAL, VIOLET, SKY][i]; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + sd * 8 * f, y, 9 * f + 2, 7, sd * 0.4, 0, 7); ctx.fill(); } ctx.fillStyle = NAVY; ctx.fillRect(x - 1.5, y - 6, 3, 12); }
  ctx.globalAlpha = 1;
  for (const b of st.bits) { ctx.globalAlpha = Math.min(1, b.life * 2); const x = b.x - cam; if (b.heart) heart(ctx, x, b.y, b.s, b.c); else { ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(x, b.y, b.s, 0, 7); ctx.fill(); } }
  ctx.globalAlpha = 1;
  for (const [str, x, y, c] of tags) if (x > 0 && x < W) label(str, Math.max(90, Math.min(W - 90, x)), y, c, 30, 240); // names on top of the crowd, only for a friend on screen, never cut by the edge
  // HUD: the title and friend count at the top, the way to the pictures, today's picture, the way back at the bottom
  ui.banner(ui.T('town'), W / 2, R.top + 112, 52, 420, VIOLET, 1);
  const shown = st.items.filter((it, i) => it.type === 'res' && t >= landAt(i)).length;
  ui.tag((shown === 1 ? ui.T('friend1') : ui.T('friends').replace('{n}', shown)), { x: W / 2, y: R.top + 192 }, NAVY, WHITE, 30, 320);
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
