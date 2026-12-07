// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Levels, five to a chapter. Each level is a scene with one or two parts missing; the player draws them
 * one after the other and the scene comes alive using the player's own lines.
 *   bg      background colour
 *   target  the hidden path the stroke is compared with (array of [x, y])
 *   closed  true when the part is a closed shape
 *   parts   for a level with more than one part: [{ target, closed }] in drawing order
 *   dark    a night or deep scene: light progress dots
 *   ownGlow the level lights the player's lines itself, so the game adds no blur or shine to them
 *   notes   the win jingle, as frequencies
 *   cues    sounds during the payoff: [seconds after the win, frequency, length, wave, pitch slide]
 *   back(ctx)     everything that never moves; drawn once per level
 *   live(ctx, S)  everything that moves; drawn every frame
 * S = { t, won (-1, or seconds since every part is drawn), mood, look, stroke (the player's line once solved),
 *       lines[k] the player's line for part k once drawn, age(k) seconds since part k was drawn,
 *       part(ctx, width, color, k = 0) draws line k as its part,
 *       once(key, fn) runs fn a single time, burst(x, y, n) throws confetti,
 *       art(i) the line the player drew for level i earlier, or null }
 */
import { sticker, blob, box, stick, shape, shadow, star, face, heart, tuft, bloom, dots, front, curve, circle, spiral, offsetPath, resample, borderScale, upTo, pointAt, pathLen, centroid, moved, loop,
  WHITE, NAVY, BLUSH, MINT, SUNNY, CORAL, ORANGE, VIOLET, SKY, GRASS, PEN } from './art.js';

/** Skies chosen against what stands in front of them (green grass and hills, yellow chicks and suns). */
const LIGHT_SKY = '#80D8FF', LILAC_SKY = '#D7C9FF', ROCK = '#B49BFF';
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (k) => 1 - Math.pow(1 - clamp01(k), 3);
const hop = (s, speed, height) => Math.abs(Math.sin(s * speed)) * height;

/** Plank marks across a bridge or ramp line. */
function planks(ctx, line) {
  if (!line) return;
  ctx.strokeStyle = '#D9690A'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const pts = resample(line, 28);
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, p = pts[i];
    ctx.beginPath(); ctx.moveTo(p[0] + dy / L * 9, p[1] - dx / L * 9); ctx.lineTo(p[0] - dy / L * 9, p[1] + dx / L * 9); ctx.stroke();
  }
}

/** Belly and wing shades for each body colour. */
const TONES = { [SUNNY]: ['#FFF0B3', '#F2A91F'], [VIOLET]: ['#B49BFF', '#5A2FE0'] };

/** A round chick standing with its feet on (x0, y0); dir is 1 facing right, -1 facing left; lean tips it forward. */
function chick(ctx, x0, y0, color, dir, mood, t, look, lean = 0) {
  const K = 1.3, x = 0, y = 0;
  if (look) look = [(look[0] - x0) / K, (look[1] - y0) / K];
  const [belly, wing] = TONES[color] || [WHITE, color];
  ctx.save(); ctx.translate(x0, y0); ctx.scale(K, K); const was = borderScale(1 / K);
  shadow(ctx, x, y + 4, 46);
  ctx.rotate(lean);
  sticker(() => {
    stick(ctx, [[x - 16, y - 12], [x - 16, y - 2]], 10, ORANGE); stick(ctx, [[x + 16, y - 12], [x + 16, y - 2]], 10, ORANGE);
    stick(ctx, [[x - 4, y - 96], [x - 12, y - 112]], 7, color); stick(ctx, [[x + 4, y - 97], [x + 6, y - 116]], 7, color);
    blob(ctx, x, y - 54, 50, 46, color);
    blob(ctx, x + dir * 4, y - 36, 30, 20, belly);
    shape(ctx, [[x + dir * 44, y - 62], [x + dir * 74, y - 50], [x + dir * 44, y - 40]], ORANGE);
    blob(ctx, x - dir * 30, y - 46, 16, 22, wing, dir * 0.5);
    face(ctx, x + dir * 12, y - 66, 34, mood, t, look);
  });
  borderScale(was); ctx.restore();
}

/** A snail facing right with the middle of its foot on the origin. Its shell centre is at (-30, -145). */
function snail(ctx, mood, t, look, nod, turn) {
  sticker(() => {
    stick(ctx, [[130 + turn, -182 + nod], [116 + turn, -240 + nod]], 12, CORAL); stick(ctx, [[166 + turn, -182 + nod], [184 + turn, -238 + nod]], 12, CORAL);
    blob(ctx, 116 + turn, -244 + nod, 15, 15, CORAL); blob(ctx, 184 + turn, -242 + nod, 15, 15, CORAL);
    stick(ctx, [[-180, -28], [80, -28], [135, -70], [146 + turn, -135 + nod]], 56, CORAL);
    blob(ctx, 148 + turn, -150 + nod, 48, 44, CORAL);
    face(ctx, 154 + turn, -156 + nod, 36, mood, t, look);
  });
}

/** True when a stored line is a closed shape big enough to be a shell. */
function roundEnough(p) {
  if (!p || p.length < 8) return false;
  let w = 0, h = 0; const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  w = Math.max(...xs) - Math.min(...xs); h = Math.max(...ys) - Math.min(...ys);
  return w > 80 && h > 80;
}

/** The shell used on level 5 when the player has not drawn one yet. */
const DEFAULT_SHELL = circle(250, 705, 100);

/** The snail in the shell the player drew on level 2 (or a round one), its foot centred on (x, y).
 *  dir -1 faces left; rot tips it along a slope. */
function shelled(ctx, S, x, y, rot = 0, K = 0.62, dir = 1) {
  const shell = roundEnough(S.art(1)) ? S.art(1) : DEFAULT_SHELL, [cx, cy] = centroid(shell);
  shadow(ctx, x, y + 2, 160 * K);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.max(-0.7, Math.min(0.7, rot))); ctx.scale(K * dir, K); const was = borderScale(1 / K);
  ctx.save(); ctx.translate(-280, -850); sticker(() => shape(ctx, shell, VIOLET)); swirl(ctx, spiral(cx, cy, 58)); ctx.restore();
  snail(ctx, S.mood, S.t, null, S.won < 0 ? Math.sin(S.t * 2) * 6 : hop(S.won, 6, 5), S.mood === 'draw' ? -14 : 0);
  borderScale(was); ctx.restore();
}

/** The light spiral line inside a shell. */
function swirl(ctx, sp, color = '#C9B6FF', w = 12) {
  ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]); for (const q of sp) ctx.lineTo(q[0], q[1]); ctx.stroke();
}

/** The watering can with a face, tipped by tip around its handle. */
function can(ctx, S, tip) {
  shadow(ctx, 180, 1012, 120);
  ctx.save(); ctx.translate(180, 540); ctx.rotate(tip); ctx.translate(-180, -540);
  sticker(() => {
    stick(ctx, [[110, 490], [62, 520], [70, 580], [112, 596]], 18, VIOLET);
    stick(ctx, [[250, 560], [318, 500]], 26, VIOLET);
    box(ctx, 100, 470, 160, 140, 28, VIOLET);
    face(ctx, 180, 532, 40, S.mood, S.t, S.look);
  });
  ctx.restore();
}

/** The player's line as a rainbow, five bands wide. */
function rainbow(ctx, line) {
  sticker(() => stick(ctx, line, 56, CORAL));
  ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 12;
  for (const [d, c] of [[-11, ORANGE], [0, SUNNY], [11, MINT], [22, VIOLET]]) {
    const band = d ? offsetPath(line, d) : line;
    ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(band[0][0], band[0][1]); for (const p of band) ctx.lineTo(p[0], p[1]); ctx.stroke();
  }
}

/** The rain cloud at x = cx with its rain; shelter(x) is the top of a roof at x, or null, and stops the drops. */
function rainCloud(ctx, S, cx, clear, happy, shelter) {
  if (clear < 1) {
    ctx.fillStyle = '#1FA2E6'; ctx.globalAlpha = 1 - clear;
    for (let i = 0; i < 9; i++) {
      const y = 345 + (S.t * 520 + i * 97) % 440, x = cx - 150 + i * 38, roof = shelter && shelter(x);
      if (roof != null && y > roof - 10) { if (y < roof + 30) { ctx.beginPath(); ctx.ellipse(x, roof - 12, 12, 5, 0, 0, 7); ctx.fill(); } continue; }
      ctx.beginPath(); ctx.ellipse(x, y, 6, 13, 0, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  sticker(() => { blob(ctx, cx - 70, 290, 90, 50, WHITE); blob(ctx, cx + 30, 262, 96, 66, WHITE); blob(ctx, cx + 120, 296, 70, 44, WHITE); face(ctx, cx + 20, 280, 44, happy ? 'happy' : 'sad', S.t, null); });
}

/** Rays turning round a closed line, for a sun the player drew. */
function sunRays(ctx, line, t, grow = 1) {
  const [cx, cy] = centroid(line); let r = 0; for (const q of line) r += Math.hypot(q[0] - cx, q[1] - cy) / line.length;
  sticker(() => { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + t * 0.8; stick(ctx, [[cx + Math.cos(a) * (r + 22), cy + Math.sin(a) * (r + 22)], [cx + Math.cos(a) * (r + 22 + 30 * grow), cy + Math.sin(a) * (r + 22 + 30 * grow)]], 14, SUNNY); } });
  return [cx, cy, r];
}

/** Top of line at x (the smallest y of its points within 14 px of x), or null when the line does not reach x. */
function topAt(line, x) { let y = null; for (const q of line) if (Math.abs(q[0] - x) < 14 && (y === null || q[1] < y)) y = q[1]; return y; }

/** A strawberry of size k (0 eaten .. 1 whole) at (x, y). */
function berry(ctx, x, y, k) {
  if (k < 0.02) return;
  sticker(() => { blob(ctx, x, y, 34 * k, 40 * k, CORAL); shape(ctx, [[x - 16 * k, y - 36 * k], [x, y - 54 * k], [x + 16 * k, y - 36 * k]], GRASS); });
}

/** The park: sky, a hill, flat grass from y = 950. */
function park(ctx) {
  dots(ctx);
  sticker(() => { blob(ctx, 150, 250, 64, 30, WHITE); blob(ctx, 205, 232, 50, 36, WHITE); blob(ctx, 600, 640, 56, 28, WHITE); });
  ctx.fillStyle = '#35CC8B'; ctx.beginPath(); ctx.ellipse(600, 960, 280, 110, 0, 0, 7); ctx.fill();
  sticker(() => box(ctx, -40, 950, 800, 400, 0, GRASS));
  sticker(() => { tuft(ctx, 200, 1020, MINT); tuft(ctx, 520, 1020, MINT); bloom(ctx, 460, 1000, 15, SUNNY); bloom(ctx, 250, 1040, 16, CORAL); });
  front(ctx, MINT, SUNNY);
}

/** The road: grass with a lilac road, for the bike. */
function road(ctx) {
  dots(ctx);
  sticker(() => blob(ctx, 600, 330, 58, 58, SUNNY));
  sticker(() => { blob(ctx, 160, 420, 66, 30, WHITE); blob(ctx, 214, 402, 50, 36, WHITE); });
  ctx.fillStyle = '#35CC8B'; ctx.beginPath(); ctx.ellipse(150, 905, 260, 90, 0, 0, 7); ctx.fill();
  sticker(() => box(ctx, -40, 902, 800, 500, 0, MINT));
  ctx.fillStyle = '#C9B6FF'; ctx.fillRect(0, 902, 720, 60);
  sticker(() => { bloom(ctx, 330, 1040, 16, CORAL); bloom(ctx, 470, 1000, 14, SUNNY); });
  front(ctx, GRASS, CORAL);
}

/** The sea, with the boat's hull floating at the middle. */
function sea(ctx) {
  dots(ctx);
  sticker(() => blob(ctx, 140, 300, 58, 58, SUNNY));
  sticker(() => { blob(ctx, 560, 280, 66, 30, WHITE); blob(ctx, 616, 262, 50, 36, WHITE); });
  ctx.fillStyle = '#1FA2E6'; ctx.fillRect(0, 840, 720, 440);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (const [x, y, r] of [[300, 1000, 50], [520, 1100, 40], [200, 1190, 30]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.35, 0, 0, 7); ctx.fill(); }
}

/** The big chick's room: pink wall, mint floor. */
function room(ctx) {
  dots(ctx);
  sticker(() => box(ctx, -40, 1000, 800, 400, 0, MINT));
  sticker(() => { box(ctx, 70, 300, 150, 130, 20, SKY); box(ctx, 500, 280, 150, 160, 20, SUNNY); });
  ctx.fillStyle = WHITE; ctx.fillRect(141, 300, 8, 130); ctx.fillRect(70, 361, 150, 8);
  front(ctx, GRASS, CORAL);
}

/** The party: bunting along the top, a floor from y = 900. */
function party(ctx) {
  dots(ctx);
  ctx.strokeStyle = WHITE; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 390); ctx.quadraticCurveTo(360, 460, 720, 390); ctx.stroke(); // below the stars of a win
  sticker(() => { const cs = [CORAL, MINT, VIOLET, SUNNY, ORANGE]; for (let i = 0; i < 9; i++) { const x = 40 + i * 80, y = 390 + Math.sin(i / 8 * Math.PI) * 36; shape(ctx, [[x - 26, y], [x + 26, y], [x, y + 50]], cs[i % 5]); } });
  sticker(() => box(ctx, -40, 900, 800, 500, 0, MINT));
  front(ctx, GRASS, CORAL);
}

/** A big round flat ellipse path, for leaves. */
const oval = (cx, cy, rx, ry, n = 40) => { const out = []; for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI * 2; out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return out; };

// ---------- scenes (the parts that never move; several levels share one) ----------
/** The pond: grass banks over water. plats are [left x, width] of each bank; sun false leaves the sky empty. */
function pond(ctx, sun = true, plats = [[-40, 330], [430, 330]], tufts = [40, 262, 468, 700]) {
  dots(ctx);
  ctx.fillStyle = '#1FA2E6'; ctx.fillRect(0, 930, 720, 350);
  if (sun) sticker(() => blob(ctx, 636, 420, 54, 54, SUNNY));
  sticker(() => { blob(ctx, 150, 330, 70, 34, WHITE); blob(ctx, 210, 310, 56, 40, WHITE); blob(ctx, 440, 470, 60, 30, WHITE); });
  sticker(() => { for (const [x, w] of plats) box(ctx, x, 700, w, 700, 36, MINT); });
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (const [x, y, r] of [[90, 820, 34], [210, 960, 22], [140, 1130, 40], [520, 880, 26], [640, 1010, 38], [560, 1170, 24]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, 0, 0, 7); ctx.fill(); }
  sticker(() => { for (const x of tufts) tuft(ctx, x, 700, GRASS); });
  front(ctx, GRASS, CORAL);
}

function meadow(ctx) {
  dots(ctx);
  sticker(() => blob(ctx, 610, 430, 62, 62, SUNNY));
  sticker(() => { blob(ctx, 140, 380, 64, 30, WHITE); blob(ctx, 196, 362, 50, 36, WHITE); });
  ctx.fillStyle = '#35CC8B'; ctx.beginPath(); ctx.ellipse(560, 870, 260, 110, 0, 0, 7); ctx.fill();
  sticker(() => box(ctx, -40, 850, 800, 500, 0, GRASS));
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (const [x, y, r] of [[120, 1010, 60], [470, 1120, 80], [640, 960, 44]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.4, 0, 0, 7); ctx.fill(); }
  sticker(() => { tuft(ctx, 50, 850, MINT); tuft(ctx, 560, 850, MINT); tuft(ctx, 680, 850, MINT); });
  sticker(() => { bloom(ctx, 130, 990, 15, SUNNY); bloom(ctx, 500, 1000, 18, ORANGE); bloom(ctx, 300, 1040, 16, SUNNY); });
  front(ctx, MINT, SUNNY);
}

function garden(ctx) {
  ctx.fillStyle = '#FFE27A'; ctx.beginPath(); ctx.arc(540, 430, 250, 0, 7); ctx.fill();
  dots(ctx);
  sticker(() => box(ctx, -40, 1010, 800, 400, 0, MINT));
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  for (const [x, y, r] of [[330, 1120, 70], [620, 1200, 50], [90, 1210, 44]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.4, 0, 0, 7); ctx.fill(); }
  sticker(() => { tuft(ctx, 330, 1010, GRASS); tuft(ctx, 690, 1010, GRASS); tuft(ctx, 20, 1010, GRASS); });
  sticker(() => { box(ctx, 478, 900, 140, 112, 20, CORAL); box(ctx, 462, 880, 172, 40, 16, '#E63E52'); });
  sticker(() => { box(ctx, 150, 640, 60, 372, 10, ORANGE); box(ctx, 70, 612, 220, 44, 16, ORANGE); });
  front(ctx, GRASS, CORAL);
}

function hills(ctx) {
  dots(ctx);
  ctx.fillStyle = '#35CC8B'; ctx.beginPath(); ctx.ellipse(130, 880, 250, 100, 0, 0, 7); ctx.fill();
  sticker(() => box(ctx, -40, 860, 800, 500, 0, MINT));
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (const [x, y, r] of [[120, 980, 50], [520, 1090, 70], [300, 1190, 40]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.45, 0, 0, 7); ctx.fill(); }
  sticker(() => { tuft(ctx, 60, 860, GRASS); tuft(ctx, 650, 860, GRASS); tuft(ctx, 360, 860, GRASS); });
  sticker(() => { bloom(ctx, 240, 1000, 16, SUNNY); bloom(ctx, 590, 985, 15, CORAL); });
  front(ctx, GRASS, VIOLET);
}

function rock(ctx) {
  dots(ctx);
  sticker(() => blob(ctx, 130, 300, 62, 62, SUNNY));
  ctx.fillStyle = '#35CC8B'; ctx.beginPath(); ctx.ellipse(220, 870, 240, 90, 0, 0, 7); ctx.fill();
  sticker(() => box(ctx, -40, 850, 800, 500, 0, GRASS));
  sticker(() => box(ctx, 470, 600, 330, 300, 30, ROCK)); // a lilac rock, clear of the blue sky
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const [x, y, r] of [[560, 720, 40], [660, 800, 30], [150, 1010, 60], [450, 1140, 70]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.5, 0, 0, 7); ctx.fill(); }
  sticker(() => { tuft(ctx, 40, 850, MINT); tuft(ctx, 250, 850, MINT); tuft(ctx, 690, 600, MINT); });
  sticker(() => { bloom(ctx, 120, 990, 15, SUNNY); bloom(ctx, 330, 1030, 17, ORANGE); });
  front(ctx, MINT, CORAL);
}

// ---------- chapter 5: snowy day ----------
const WINTER = '#7CCFF5', ICE = '#8DE1F3', PINE = '#29B989';
function snowGround(ctx) {
  dots(ctx);
  ctx.fillStyle = '#C4E6F8'; ctx.beginPath(); ctx.moveTo(0, 900); ctx.quadraticCurveTo(180, 830, 360, 900); ctx.quadraticCurveTo(530, 820, 720, 890); ctx.lineTo(720, 1280); ctx.lineTo(0, 1280); ctx.fill();
  ctx.fillStyle = '#E4F5FD'; ctx.beginPath(); ctx.moveTo(0, 980); ctx.quadraticCurveTo(210, 910, 390, 980); ctx.quadraticCurveTo(550, 900, 720, 970); ctx.lineTo(720, 1280); ctx.lineTo(0, 1280); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  for (const [x, y, r] of [[110, 340, 48], [170, 325, 34], [530, 290, 50], [590, 305, 34]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, 0, 7); ctx.fill(); }
}
/** A snowy pine; also drawn by the game beside the scene on wide screens. */
export function pineTree(ctx, x, y, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  sticker(() => { box(ctx, -13, -105, 26, 112, 7, '#A86B46'); shape(ctx, [[0, -300], [88, -155], [-88, -155]], PINE); shape(ctx, [[0, -230], [108, -75], [-108, -75]], '#36C995'); });
  sticker(() => { blob(ctx, -37, -154, 10, 8, WHITE); blob(ctx, 36, -84, 12, 8, WHITE); blob(ctx, 8, -260, 9, 7, WHITE); }); ctx.restore();
}
function snowWeather(ctx, S) {
  const count = qualitySnowCount(S);
  ctx.save(); ctx.globalAlpha = 0.76; ctx.fillStyle = WHITE;
  for (let i = 0; i < count; i++) {
    const x = (i * 191 + Math.sin(S.t * 0.7 + i * 1.7) * 16 + 720) % 720;
    const y = (i * 137 + S.t * (26 + i % 5 * 8)) % 1280, r = 2 + i % 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    if (i % 7 === 0) { ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y); ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7); ctx.stroke(); }
  }
  ctx.restore();
}
// Keep weather particle work bounded on slower phones; the scene has no per-frame allocations beyond this loop.
const qualitySnowCount = (S) => S.quiet || S.quality >= 2 ? 9 : S.quality === 1 ? 15 : 23;
function winterLiveWeather(ctx, S) { snowWeather(ctx, S); }
function snowman(ctx, t, happy, bob = 0) {
  const y = 0; shadow(ctx, 360, 930, 150);
  sticker(() => { blob(ctx, 360, 800 + bob, 142, 134, WHITE); blob(ctx, 360, 630 + bob, 105, 102, WHITE); blob(ctx, 360, 492 + bob, 75, 70, WHITE); stick(ctx, [[286, 640 + bob], [222, 600 + bob]], 13, '#9B704D'); stick(ctx, [[434, 640 + bob], [498, 600 + bob]], 13, '#9B704D'); shape(ctx, [[357, 510 + bob], [430, 528 + bob], [359, 542 + bob]], ORANGE); });
  face(ctx, 360, 484 + bob, 46, happy ? 'happy' : 'wait', t, null);
  for (let i = 0; i < 3; i++) blob(ctx, 360, 760 + i * 35 + bob, 7, 7, NAVY);
}
function penguin(ctx, x, y, rot = 0, happy = true) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  sticker(() => { blob(ctx, 0, -65, 58, 88, NAVY); blob(ctx, 0, -51, 34, 58, WHITE); blob(ctx, -30, -5, 26, 12, ORANGE, -0.12); blob(ctx, 30, -5, 26, 12, ORANGE, 0.12); shape(ctx, [[-10, -118], [0, -104], [10, -118]], ORANGE); });
  face(ctx, 0, -104, 31, happy ? 'happy' : 'wait', 1, null); ctx.restore();
}
function winterScenery(ctx, trees = true) { snowGround(ctx); if (trees) { pineTree(ctx, 90, 930, 0.86); pineTree(ctx, 630, 930, 1.05); } }


// ---------- chapter 6: under the sea ----------
const SEA = '#4FC0F5', DEEP = '#2A55B8', SAND = '#FFE3A3', CORAL_PINK = '#FF7FB0', SEAWEED = GRASS;
/** The reef: a sea that deepens downwards, slanting light, far rocks, a sandy floor and sea grass in front.
 *  deep darkens it for the lantern fish's level. */
function reef(ctx, deep = false) {
  const gr = ctx.createLinearGradient(0, 0, 0, 1280);
  gr.addColorStop(0, deep ? '#3A6FD0' : '#7FDBFF'); gr.addColorStop(0.7, deep ? DEEP : '#36A8EE'); gr.addColorStop(1, deep ? '#1F4596' : '#2B95E0');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 720, 1280);
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; // light from the surface
  for (const [x, w, d] of [[90, 70, 120], [300, 110, 170], [560, 80, 150]]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w + d, 980); ctx.lineTo(x + d - 40, 980); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 14; i++) { const x = (i * 211 + 40) % 720, y = 120 + (i * 157) % 760; ctx.beginPath(); ctx.arc(x, y, 4 + i % 3 * 3, 0, 7); ctx.fill(); }
  ctx.fillStyle = deep ? 'rgba(18,34,96,0.55)' : 'rgba(31,90,180,0.35)'; // far rocks
  for (const [x, rx, ry] of [[90, 170, 90], [430, 140, 70], [700, 160, 110]]) { ctx.beginPath(); ctx.ellipse(x, 960, rx, ry, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = deep ? '#E8C98A' : SAND; ctx.beginPath(); ctx.moveTo(0, 950); ctx.quadraticCurveTo(200, 910, 380, 950); ctx.quadraticCurveTo(560, 990, 720, 940); ctx.lineTo(720, 1280); ctx.lineTo(0, 1280); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (const [x, y, r] of [[120, 1010, 40], [470, 1050, 56], [640, 1000, 28]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, 7); ctx.fill(); }
  sticker(() => { seaweed(ctx, 40, 960, 0.9); seaweed(ctx, 690, 950, 1.1); coral(ctx, 120, 965, 0.8); coral(ctx, 600, 960, 0.7, VIOLET); });
  sticker(() => { shellPink(ctx, 300, 1030); blob(ctx, 540, 1040, 14, 10, WHITE); });
  seaFront(ctx);
}
/** A tall wavy sea grass rooted at (x, y); also drawn by the game beside the scene on wide screens. */
export function seaweed(ctx, x, y, k = 1, sway = 0) {
  stick(ctx, [[x, y], [x - 18 * k + sway * 0.3, y - 70 * k], [x + 14 * k + sway * 0.6, y - 140 * k], [x - 10 * k + sway, y - 210 * k]], 18 * k, SEAWEED);
  stick(ctx, [[x + 10 * k, y], [x + 30 * k + sway * 0.3, y - 60 * k], [x + 18 * k + sway * 0.6, y - 120 * k]], 14 * k, '#36C995');
}
/** A pink branching coral standing on (x, y). */
export function coral(ctx, x, y, k = 1, color = CORAL_PINK) {
  for (const [a, b, c, d] of [[0, 0, 0, -110], [0, -50, -46, -96], [0, -66, 44, -120], [-46, -96, -60, -130]]) stick(ctx, [[x + a * k, y + b * k], [x + c * k, y + d * k]], 18 * k, color);
}
function shellPink(ctx, x, y) { shape(ctx, [[x - 24, y + 6], [x, y - 22], [x + 24, y + 6]], CORAL_PINK); blob(ctx, x, y + 6, 24, 8, CORAL_PINK); }
/** Sea grass and pebbles along the bottom edge, in front of everything in the back layer. */
function seaFront(ctx) {
  ctx.save(); ctx.translate(0, 1240); ctx.scale(1.8, 1.8); const was = borderScale(1 / 1.8);
  sticker(() => { tuft(ctx, 30, 22, SEAWEED); tuft(ctx, 200, 22, SEAWEED); tuft(ctx, 370, 22, SEAWEED); blob(ctx, 112, 10, 14, 10, CORAL_PINK); blob(ctx, 292, 12, 12, 9, SUNNY); });
  borderScale(was); ctx.restore();
}
/** Bubbles rising through the water; fewer on slower phones and on the wall's small cards. */
function seaBubbles(ctx, S) {
  const count = S.quiet || S.quality >= 2 ? 6 : S.quality === 1 ? 9 : 13;
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
  for (let i = 0; i < count; i++) {
    const x = (i * 173 + 50) % 720 + Math.sin(S.t * 1.6 + i) * 10, y = 1000 - (i * 211 + S.t * (40 + i % 4 * 14)) % 900, r = 5 + i % 3 * 3;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  }
  ctx.restore();
}
/** A round little fish at (x, y); dir 1 faces right. */
function fish(ctx, x, y, dir, color, t, mood, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  const flap = Math.sin(t * 9) * 6;
  sticker(() => { shape(ctx, [[-34, 0], [-66, -24 - flap], [-66, 24 + flap]], color); blob(ctx, -4, -30, 16, 10, color, -0.4); blob(ctx, 0, 0, 44, 32, color); });
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-2, 12, 26, 10, 0, 0, 7); ctx.fill();
  face(ctx, 14, -4, 24, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A crab standing on (x, y); wave lifts its claws. */
function crab(ctx, x, y, t, mood, wave = 0) {
  sticker(() => {
    for (const sd of [-1, 1]) {
      for (let j = 0; j < 3; j++) stick(ctx, [[x + sd * (20 + j * 12), y - 30], [x + sd * (44 + j * 12), y - 10], [x + sd * (50 + j * 12), y]], 9, CORAL);
      const a = -0.9 - wave * 0.6 + Math.sin(t * 4 + sd) * 0.15 * (wave ? 1 : 0.3), ex = x + sd * (56 + Math.cos(a) * 10), ey = y - 52 + Math.sin(a) * 34;
      stick(ctx, [[x + sd * 40, y - 44], [ex, ey]], 11, CORAL);
      blob(ctx, ex, ey - 8, 16, 14, CORAL); shape(ctx, [[ex - 4, ey - 18], [ex + sd * 18, ey - 30], [ex + sd * 12, ey - 8]], CORAL);
    }
    blob(ctx, x, y - 42, 54, 36, CORAL);
  });
  face(ctx, x, y - 46, 38, mood, t, null);
}
/** A sea turtle at (x, y) heading along rot; k scales it. */
function turtle(ctx, x, y, rot, t, mood, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); const was = borderScale(1 / k);
  const paddle = Math.sin(t * 5) * 0.35;
  sticker(() => {
    blob(ctx, 26, -36, 34, 14, MINT, -0.6 - paddle); blob(ctx, 26, 36, 34, 14, MINT, 0.6 + paddle);
    blob(ctx, -40, -28, 22, 10, MINT, 0.5 + paddle); blob(ctx, -40, 28, 22, 10, MINT, -0.5 - paddle);
    blob(ctx, 70, 0, 26, 22, MINT); blob(ctx, 0, 0, 62, 44, SEAWEED);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; for (const [a, b] of [[0, 0], [-28, -14], [28, -14], [-28, 14], [28, 14]]) { ctx.beginPath(); ctx.ellipse(a, b, 12, 9, 0, 0, 7); ctx.fill(); }
  ctx.rotate(-rot); face(ctx, Math.cos(rot) * 74, Math.sin(rot) * 74 - 2, 22, mood, t, null);
  borderScale(was); ctx.restore();
}
/** The lantern fish: a big round violet fish with its middle at (x, y). */
function lanternFish(ctx, x, y, t, mood, look) {
  const sw = Math.sin(t * 3) * 8;
  sticker(() => { shape(ctx, [[x - 110, y], [x - 190, y - 70 - sw], [x - 170, y], [x - 190, y + 70 + sw]], VIOLET); blob(ctx, x - 10, y - 104, 40, 18, VIOLET, -0.3); blob(ctx, x, y, 130, 108, VIOLET); blob(ctx, x - 10, y + 64, 26, 14, '#5A2FE0', 0.4); });
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.ellipse(x + 10, y + 44, 86, 40, 0, 0, 7); ctx.fill();
  face(ctx, x + 40, y - 14, 64, mood, t, look);
}
/** Glowing lamp at the end of the lantern fish's stalk. */
function lampGlow(ctx, cx, cy, r, k) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const gl = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * (2.2 + k));
  gl.addColorStop(0, 'rgba(255,240,150,0.75)'); gl.addColorStop(1, 'rgba(255,240,150,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, r * (2.2 + k), 0, 7); ctx.fill(); ctx.restore();
}
/** A jellyfish floating at (x, y). */
function jelly(ctx, x, y, t, color = BLUSH) {
  sticker(() => { for (let i = 0; i < 3; i++) stick(ctx, [[x - 22 + i * 22, y + 4], [x - 28 + i * 22 + Math.sin(t * 3 + i) * 8, y + 40], [x - 20 + i * 22, y + 74]], 8, color); blob(ctx, x, y - 10, 44, 36, color); box(ctx, x - 44, y - 12, 88, 18, 8, color); });
  face(ctx, x, y - 14, 30, 'happy', t, null);
}
/** A starfish lying at (x, y). */
function starfish(ctx, x, y, t) { sticker(() => star(ctx, x, y, 34, ORANGE, Math.sin(t * 2) * 0.1)); face(ctx, x, y + 2, 20, 'happy', t, null); }
/** The whale: violet with a pale belly, lying on the sand, its blowhole at (380, 724). awake opens its eyes. */
function whale(ctx, S, awake, bob) {
  ctx.save(); ctx.translate(0, bob);
  const flick = Math.sin(S.t * 2) * 0.1;
  sticker(() => {
    ctx.save(); ctx.translate(170, 850); ctx.rotate(flick);
    stick(ctx, [[0, 0], [-60, -40], [-90, -100]], 54, VIOLET); blob(ctx, -122, -118, 50, 22, VIOLET, -0.5); blob(ctx, -70, -132, 50, 22, VIOLET, 0.7);
    ctx.restore();
    blob(ctx, 380, 840, 230, 120, VIOLET); blob(ctx, 500, 930, 54, 22, '#5A2FE0', 0.5);
  });
  ctx.fillStyle = '#B49BFF'; ctx.beginPath(); ctx.ellipse(400, 918, 170, 40, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(320, 764, 110, 28, -0.15, 0, 7); ctx.fill();
  ctx.fillStyle = '#5A2FE0'; ctx.beginPath(); ctx.ellipse(380, 728, 16, 6, 0, 0, 7); ctx.fill(); // the blowhole
  ctx.fillStyle = ctx.strokeStyle = NAVY; ctx.lineCap = 'round'; ctx.lineWidth = 7;
  for (const ex of [318, 448]) {
    if (awake) { const bl = (S.t % 3.9) < 0.12; ctx.beginPath(); ctx.ellipse(ex, 804, 12, bl ? 2 : 15, 0, 0, 7); ctx.fill(); if (!bl) { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(ex - 4, 798, 5, 0, 7); ctx.fill(); ctx.fillStyle = NAVY; } }
    else { ctx.beginPath(); ctx.arc(ex, 798, 14, 0.2, Math.PI - 0.2); ctx.stroke(); }
  }
  ctx.globalAlpha = 0.7; ctx.fillStyle = BLUSH; for (const ex of [278, 488]) { ctx.beginPath(); ctx.ellipse(ex, 838, 20, 12, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  ctx.restore();
}
/** Sleepy z's drifting up from (x, y). */
function snooze(ctx, x, y, t) {
  ctx.strokeStyle = WHITE; ctx.lineWidth = 6; ctx.lineCap = ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) { const a = (t * 0.5 + i / 3) % 1, s = 10 + a * 14, zx = x + a * 50, zy = y - a * 120; ctx.globalAlpha = 1 - a; ctx.beginPath(); ctx.moveTo(zx - s, zy - s); ctx.lineTo(zx + s, zy - s); ctx.lineTo(zx - s, zy + s); ctx.lineTo(zx + s, zy + s); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
/** Shear around a root point, for sea grass that sways. */
function swayAt(ctx, x, y, k) { ctx.translate(x, y); ctx.transform(1, 0, k, 1, 0, 0); ctx.translate(-x, -y); }

// ---------- chapter 7: starry night ----------
const NIGHT = '#4A44B0', CAMP_GRASS = '#2FB57A', BEAR = '#C07A4A', MUZZLE = '#F6CFA4', BUNNY = '#EDE3FF', TENT = '#FF8A1F', BARK = '#9B5E3C';
/** The camp at dusk: an indigo sky that warms to pink at the hills, fixed stars, dark far hills and a green meadow. */
function camp(ctx) {
  const gr = ctx.createLinearGradient(0, 0, 0, 920);
  gr.addColorStop(0, '#2E3290'); gr.addColorStop(0.55, '#5A4BC0'); gr.addColorStop(0.85, '#B07BD6'); gr.addColorStop(1, '#F29BBE');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 720, 1280);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc((i * 263 + 30) % 720, 40 + (i * 149) % 700, 2 + i % 3, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#3D3A96'; for (const [x, rx, ry] of [[100, 230, 90], [470, 200, 70], [720, 220, 110]]) { ctx.beginPath(); ctx.ellipse(x, 910, rx, ry, 0, 0, 7); ctx.fill(); }
  sticker(() => box(ctx, -40, 900, 800, 500, 0, CAMP_GRASS));
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (const [x, y, r] of [[120, 1000, 50], [520, 1100, 70], [300, 1200, 40]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.45, 0, 0, 7); ctx.fill(); }
  sticker(() => { tuft(ctx, 40, 900, GRASS); tuft(ctx, 690, 900, GRASS); });
  front(ctx, GRASS, BLUSH);
}
/** Twinkling stars and fireflies over the camp; fewer on slower phones and on the wall's small cards. */
function nightLife(ctx, S, bright = 0) {
  const n = S.quiet || S.quality >= 2 ? 5 : S.quality === 1 ? 8 : 12;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x = (i * 263 + 30) % 720, y = 40 + (i * 149) % 700, a = 0.25 + 0.35 * Math.max(0, Math.sin(S.t * 2 + i * 1.7)) + bright * 0.3;
    ctx.fillStyle = `rgba(255,250,210,${Math.min(1, a)})`; ctx.beginPath(); ctx.arc(x, y, 4 + i % 3, 0, 7); ctx.fill();
  }
  for (let i = 0; i < Math.ceil(n / 3); i++) { // fireflies drift over the meadow
    const x = (i * 241 + S.t * (18 + i * 6)) % 760 - 20, y = 860 + Math.sin(S.t * 1.3 + i * 2) * 40 - i * 30, gl = 0.5 + 0.5 * Math.sin(S.t * 4 + i);
    ctx.fillStyle = `rgba(220,255,120,${0.25 * gl})`; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(240,255,170,${0.5 + 0.5 * gl})`; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
  }
  ctx.restore();
}
const glowSprites = {}; // one soft dot per colour, painted once; a gradient per glow per frame cost slow phones a frame in the star level
/** A soft round glow at (x, y), added on top of the scene. */
function glow(ctx, x, y, r, color, a) {
  let sp = glowSprites[color];
  if (!sp) {
    sp = glowSprites[color] = document.createElement('canvas'); sp.width = sp.height = 128; const c = sp.getContext('2d');
    const gl = c.createRadialGradient(64, 64, 0, 64, 64, 64); gl.addColorStop(0, `rgba(${color},1)`); gl.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = gl; c.fillRect(0, 0, 128, 128);
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.drawImage(sp, x - r, y - r, r * 2, r * 2); ctx.restore();
}
/** A pale bunny with its feet on (x, y); dir 1 faces right. ear tips one ear (a wave). */
function bunny(ctx, x, y, t, mood, k = 1, dir = 1, ear = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 44);
  sticker(() => {
    blob(ctx, -18, -150, 15, 46, BUNNY, -0.15); blob(ctx, 18, -152, 15, 46, BUNNY, 0.15 + ear);
    blob(ctx, -22, -8, 20, 12, BUNNY); blob(ctx, 22, -8, 20, 12, BUNNY); blob(ctx, -40, -42, 14, 14, WHITE);
    blob(ctx, 0, -48, 44, 44, BUNNY); blob(ctx, 4, -104, 46, 40, BUNNY);
  });
  ctx.fillStyle = BLUSH; for (const [a, r] of [[-0.15, -18], [0.15 + ear, 18]]) { ctx.save(); ctx.translate(r, -152); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, 0, 6, 30, 0, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.scale(dir, 1); face(ctx, 6 * dir, -106, 34, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A brown bear standing with its feet on (x, y); arm lifts its right arm (0 down, 1 up). */
function bear(ctx, x, y, t, mood, k = 1, arm = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 60);
  const ax = 58 + arm * 14, ay = -60 - arm * 70;
  sticker(() => {
    blob(ctx, -40, -132, 20, 20, BEAR); blob(ctx, 40, -132, 20, 20, BEAR);
    blob(ctx, -26, -8, 24, 14, BEAR); blob(ctx, 26, -8, 24, 14, BEAR);
    stick(ctx, [[-44, -66], [-60, -36]], 26, BEAR); stick(ctx, [[44, -70], [ax, ay]], 26, BEAR);
    blob(ctx, 0, -50, 56, 52, BEAR); blob(ctx, 0, -108, 54, 46, BEAR);
  });
  ctx.fillStyle = MUZZLE; ctx.beginPath(); ctx.ellipse(0, -36, 34, 28, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -94, 22, 15, 0, 0, 7); ctx.fill();
  for (const sx of [-40, 40]) { ctx.beginPath(); ctx.arc(sx, -132, 9, 0, 7); ctx.fill(); }
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.ellipse(0, -100, 8, 6, 0, 0, 7); ctx.fill();
  face(ctx, 0, -114, 40, mood, t, null);
  borderScale(was); ctx.restore();
}
/** An owl sitting on (x, y); awake opens its big eyes, flap lifts its wings. */
function owl(ctx, x, y, t, awake, flap = 0) {
  sticker(() => {
    blob(ctx, x - 50, y - 50, 18, 36, VIOLET, 0.3 + flap); blob(ctx, x + 50, y - 50, 18, 36, VIOLET, -0.3 - flap);
    shape(ctx, [[x - 40, y - 108], [x - 30, y - 140], [x - 12, y - 110]], VIOLET); shape(ctx, [[x + 40, y - 108], [x + 30, y - 140], [x + 12, y - 110]], VIOLET);
    blob(ctx, x, y - 64, 50, 62, VIOLET); stick(ctx, [[x - 12, y - 4], [x - 14, y + 6]], 8, ORANGE); stick(ctx, [[x + 12, y - 4], [x + 14, y + 6]], 8, ORANGE);
  });
  ctx.fillStyle = '#B49BFF'; ctx.beginPath(); ctx.ellipse(x, y - 40, 32, 34, 0, 0, 7); ctx.fill();
  ctx.fillStyle = ctx.strokeStyle = NAVY; ctx.lineCap = 'round'; ctx.lineWidth = 6;
  for (const sd of [-1, 1]) {
    const ex = x + sd * 22, ey = y - 84;
    ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(ex, ey, 19, 0, 7); ctx.fill(); ctx.fillStyle = NAVY;
    if (awake) { const bl = (t % 3.3) < 0.12; ctx.beginPath(); ctx.ellipse(ex, ey, 10, bl ? 2 : 11, 0, 0, 7); ctx.fill(); if (!bl) { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(ex - 3, ey - 4, 4, 0, 7); ctx.fill(); ctx.fillStyle = NAVY; } }
    else { ctx.beginPath(); ctx.arc(ex, ey - 4, 11, 0.3, Math.PI - 0.3); ctx.stroke(); }
  }
  ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.moveTo(x - 8, y - 70); ctx.lineTo(x + 8, y - 70); ctx.lineTo(x, y - 56); ctx.fill();
}
/** A round-topped tree, its trunk standing on (x, y). */
function campTree(ctx, x, y, h = 300) {
  sticker(() => { box(ctx, x - 16, y - h, 32, h + 6, 10, BARK); blob(ctx, x, y - h - 40, 96, 80, '#1F9E6E'); blob(ctx, x - 50, y - h + 10, 56, 44, '#1F9E6E'); blob(ctx, x + 52, y - h + 6, 56, 44, '#27B07B'); });
}
/** Closed teardrop with its round bottom resting on (cx, by), h tall. */
function flameShape(cx, by, w, h) { return curve([[cx, by - h], [cx + w * 0.55, by - h * 0.45], [cx + w * 0.5, by - h * 0.1], [cx, by], [cx - w * 0.5, by - h * 0.1], [cx - w * 0.55, by - h * 0.45], [cx, by - h]]); }

// ---------- chapter 8: sunny farm ----------
const FARM_SKY = '#8FE0FF', PIG = '#FFA8C5', PIG_DARK = '#F47BA6', MUD = '#9B6A45', BARN = '#E8484F', FENCE = '#FFF1DC', CARROT = '#FF8A1F';
/** The farm in the morning: a red barn on the right (barn false leaves it out), a white fence on the meadow. The sun
 *  and the cloud sit low in the sky, below the result stars and the picture count, at [x, y] per level. */
function farm(ctx, barn = true, sun = [110, 600], cloud = [450, 585]) {
  dots(ctx);
  sticker(() => blob(ctx, sun[0], sun[1], 46, 46, SUNNY));
  if (cloud) sticker(() => { blob(ctx, cloud[0], cloud[1], 56, 26, WHITE); blob(ctx, cloud[0] + 46, cloud[1] - 14, 42, 30, WHITE); });
  ctx.fillStyle = '#35CC8B'; ctx.beginPath(); ctx.ellipse(200, 890, 280, 90, 0, 0, 7); ctx.fill();
  if (barn) sticker(() => { box(ctx, 570, 700, 190, 200, 8, BARN); shape(ctx, [[550, 712], [665, 616], [780, 712]], '#B8323A'); box(ctx, 620, 790, 70, 112, 6, FENCE); });
  sticker(() => box(ctx, -40, 900, 800, 500, 0, GRASS));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const [x, y, r] of [[120, 1010, 60], [470, 1120, 80], [640, 980, 44]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.4, 0, 0, 7); ctx.fill(); }
  sticker(() => { stick(ctx, [[-20, 862], [740, 862]], 10, FENCE); for (let x = 24; x < 720; x += 96) box(ctx, x - 8, 830, 16, 76, 6, FENCE); });
  sticker(() => { tuft(ctx, 60, 900, MINT); tuft(ctx, 420, 900, MINT); bloom(ctx, 140, 1000, 15, SUNNY); bloom(ctx, 560, 1030, 16, CORAL); });
  front(ctx, MINT, SUNNY);
}
/** Two butterflies drifting over the meadow (one on slower phones and on the wall's small cards). */
function farmLife(ctx, S) {
  const n = S.quiet || S.quality >= 2 ? 1 : 2;
  for (let i = 0; i < n; i++) {
    const x = (i * 330 + S.t * (40 + i * 14)) % 820 - 50, y = 620 + i * 90 + Math.sin(S.t * 2 + i * 3) * 30, f = 0.25 + 0.75 * Math.abs(Math.sin(S.t * 12 + i));
    const c = i ? CORAL : VIOLET;
    sticker(() => { blob(ctx, x - 13 * f, y - 8, 14 * f, 13, c, -0.5); blob(ctx, x + 13 * f, y - 8, 14 * f, 13, c, 0.5); blob(ctx, x - 9 * f, y + 9, 9 * f, 9, c); blob(ctx, x + 9 * f, y + 9, 9 * f, 9, c); stick(ctx, [[x, y - 14], [x, y + 14]], 7, NAVY); }); // two wing pairs and a body, so it reads as a butterfly
  }
}
/** A round pink pig with its feet on (x, y); dir 1 faces right; mud (0-1) adds brown spots. */
function pig(ctx, x, y, t, mood, k = 1, dir = 1, mud = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 70);
  ctx.strokeStyle = PIG_DARK; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-80, -82, 11, 0.3, 4.6 + Math.sin(t * 6) * 0.5); ctx.stroke(); // the tail curls
  sticker(() => {
    for (const lx of [-40, -14, 18, 44]) box(ctx, lx - 10, -34, 20, 38, 8, PIG_DARK);
    blob(ctx, 0, -66, 74, 50, PIG);
    shape(ctx, [[42, -124], [52, -158], [72, -122]], PIG_DARK); shape(ctx, [[80, -116], [98, -146], [104, -108]], PIG_DARK);
    blob(ctx, 66, -88, 44, 40, PIG);
    blob(ctx, 106, -80, 17, 14, PIG_DARK);
  });
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(101, -80, 3.5, 0, 7); ctx.arc(111, -80, 3.5, 0, 7); ctx.fill();
  if (mud > 0) { ctx.fillStyle = `rgba(155,106,69,${Math.min(1, mud) * 0.85})`; for (const [a, b, r] of [[-30, -50, 18], [10, -80, 12], [30, -40, 14], [-50, -84, 10], [70, -60, 9]]) { ctx.beginPath(); ctx.ellipse(a, b, r, r * 0.8, 0, 0, 7); ctx.fill(); } }
  ctx.scale(dir, 1); face(ctx, 60 * dir, -98, 32, mood, t, null);
  borderScale(was); ctx.restore();
}
/** The windmill tower, its hub at (360, 700). */
function windmill(ctx) {
  sticker(() => { shape(ctx, [[316, 906], [334, 700], [386, 700], [404, 906]], '#FFC98A'); box(ctx, 344, 830, 32, 76, 10, BARK); box(ctx, 348, 750, 24, 30, 8, SKY); });
}
/** A big tree on the left with a long branch out to the right, for the swing. */
function swingTree(ctx) {
  sticker(() => { box(ctx, 110, 620, 60, 286, 14, BARK); stick(ctx, [[150, 650], [540, 628]], 24, BARK); blob(ctx, 130, 600, 100, 62, '#1F9E6E'); blob(ctx, 60, 640, 52, 40, '#1F9E6E'); blob(ctx, 220, 628, 58, 40, '#27B07B'); });
}
/** A carrot as a closed outline, its tip down at (cx, ty). */
const carrotShape = (cx, ty) => curve([[cx, ty], [cx - 56, ty - 170], [cx, ty - 210], [cx + 56, ty - 170], [cx, ty]]);

// ---------- chapter 9: rescue friends ----------
const RESCUE_SKY = '#FFD9B8', KITTY = '#FFB35C', KITTY_DARK = '#E8862A', PUP = '#F2D4A8', PUP_EAR = '#A86A3D', MILK = '#FFFDF5', ROOF = '#E8484F', WALL_CREAM = '#FFE9C7', LILY = '#2FB57A', STREAM = '#4FC0F5';
/** The rescue meadow at golden hour: a low sun (sun false leaves it out), soft hills, a fence post with a heart sign. */
function rescue(ctx, sun = [610, 620], stream = false) {
  dots(ctx);
  if (sun) sticker(() => blob(ctx, sun[0], sun[1], 44, 44, SUNNY));
  ctx.fillStyle = '#9BE3B0'; ctx.beginPath(); ctx.ellipse(520, 900, 320, 96, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7AD69B'; ctx.beginPath(); ctx.ellipse(120, 900, 240, 70, 0, 0, 7); ctx.fill();
  sticker(() => box(ctx, -40, 896, 800, 500, 0, GRASS));
  if (stream) { sticker(() => box(ctx, 228, 896, 268, 500, 40, STREAM)); ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (const [x, y] of [[300, 980], [420, 1060], [330, 1160]]) { ctx.beginPath(); ctx.ellipse(x, y, 34, 7, 0, 0, 7); ctx.fill(); } }
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const [x, y, r] of [[110, 1030, 60], [600, 1120, 70]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.4, 0, 0, 7); ctx.fill(); }
  sticker(() => { tuft(ctx, 40, 896, MINT); tuft(ctx, 680, 896, MINT); bloom(ctx, 150, 1010, 15, SUNNY); bloom(ctx, 590, 1040, 16, CORAL); });
  front(ctx, MINT, BLUSH);
}
/** Little hearts rising from (x, y) after the win, starting at second from. */
function hearts(ctx, w, from, x, y) {
  for (let i = 0; i < 3; i++) { const a = w - from - i * 0.3; if (a > 0 && a < 1.4) { ctx.save(); ctx.globalAlpha = 1 - a / 1.4; sticker(() => heart(ctx, x + Math.sin(a * 5 + i) * 16, y - a * 120, 13 + i * 3, CORAL)); ctx.restore(); } }
}
/** An orange tabby kitten with its feet on (x, y); dir 1 faces right; tail (0-1) lifts its tail, lap bobs its head down. */
function kitten(ctx, x, y, t, mood, k = 1, dir = 1, tail = 0, lap = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 46);
  const tw = Math.sin(t * 3) * 8, hy = lap * 26;
  sticker(() => {
    stick(ctx, [[-36, -34], [-62, -52 - tail * 30], [-58 + tw, -84 - tail * 50]], 14, KITTY);
    for (const lx of [-30, -12, 12, 30]) box(ctx, lx - 8, -28, 16, 30, 7, KITTY);
    blob(ctx, 0, -42, 46, 32, KITTY);
    shape(ctx, [[2, -116 + hy], [10, -150 + hy], [26, -124 + hy]], KITTY); shape(ctx, [[40, -124 + hy], [56, -148 + hy], [62, -112 + hy]], KITTY);
    blob(ctx, 32, -94 + hy, 38, 34, KITTY);
  });
  ctx.strokeStyle = KITTY_DARK; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const sx of [-20, -2, 16]) { ctx.beginPath(); ctx.moveTo(sx, -72); ctx.lineTo(sx + 4, -52); ctx.stroke(); }
  ctx.fillStyle = BLUSH; ctx.beginPath(); ctx.moveTo(10, -122 + hy); ctx.lineTo(12, -138 + hy); ctx.lineTo(20, -124 + hy); ctx.fill(); ctx.beginPath(); ctx.moveTo(44, -124 + hy); ctx.lineTo(54, -138 + hy); ctx.lineTo(56, -118 + hy); ctx.fill();
  ctx.strokeStyle = NAVY; ctx.lineWidth = 3; for (const [a, b] of [[-6, 2], [6, -2]]) { ctx.beginPath(); ctx.moveTo(52, -80 + hy + b); ctx.lineTo(82, -84 + hy + a); ctx.stroke(); }
  ctx.scale(dir, 1); face(ctx, 30 * dir, -98 + hy, 30, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A floppy-eared puppy with its feet on (x, y); dir 1 faces right; mud (0-1) adds brown spots, wag speeds its tail. */
function puppy(ctx, x, y, t, mood, k = 1, dir = 1, mud = 0, wag = 0.3) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 60);
  const tw = Math.sin(t * (4 + wag * 16)) * (8 + wag * 14);
  sticker(() => {
    stick(ctx, [[-48, -56], [-70 + tw * 0.4, -86], [-64 + tw, -108]], 14, PUP);
    for (const lx of [-36, -14, 16, 38]) box(ctx, lx - 10, -32, 20, 34, 8, PUP);
    blob(ctx, 0, -50, 56, 36, PUP);
    blob(ctx, 40, -100, 42, 38, PUP);
    blob(ctx, 74, -88, 22, 16, MILK);
    blob(ctx, 14, -98, 14, 30, PUP_EAR, 0.35); blob(ctx, 64, -112, 13, 26, PUP_EAR, -0.9);
  });
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.ellipse(92, -92, 9, 7, 0, 0, 7); ctx.fill();
  if (mud > 0) { ctx.fillStyle = `rgba(155,106,69,${Math.min(1, mud) * 0.9})`; for (const [a, b, r] of [[-24, -48, 16], [14, -36, 12], [30, -62, 10], [-44, -30, 9], [40, -118, 9], [56, -92, 7]]) { ctx.beginPath(); ctx.ellipse(a, b, r, r * 0.8, 0, 0, 7); ctx.fill(); } }
  ctx.scale(dir, 1); face(ctx, 42 * dir, -104, 30, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A white mother duck with her feet on (x, y); dir 1 faces right. */
function duck(ctx, x, y, t, mood, k = 1, dir = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 56);
  const bob = Math.sin(t * 2.4) * 3;
  sticker(() => {
    stick(ctx, [[-14, -18], [-14, -2]], 9, ORANGE); stick(ctx, [[14, -18], [14, -2]], 9, ORANGE);
    shape(ctx, [[-60, -64], [-84, -86], [-56, -44]], WHITE);
    blob(ctx, 0, -48, 62, 36, WHITE);
    stick(ctx, [[30, -60], [38, -96 + bob]], 30, WHITE);
    blob(ctx, 42, -112 + bob, 30, 28, WHITE);
    shape(ctx, [[64, -116 + bob], [94, -106 + bob], [64, -98 + bob]], ORANGE);
  });
  ctx.fillStyle = '#E3E8FF'; ctx.beginPath(); ctx.ellipse(-8, -50, 32, 18, -0.2, 0, 7); ctx.fill();
  ctx.scale(dir, 1); face(ctx, 44 * dir, -114 + bob, 26, mood, t, null);
  borderScale(was); ctx.restore();
}
/** The big tree on the right with a long branch out to the left, where the kitten is stuck. */
function rescueTree(ctx) {
  sticker(() => { box(ctx, 560, 600, 60, 300, 14, BARK); stick(ctx, [[580, 660], [370, 640]], 22, BARK); blob(ctx, 600, 610, 96, 56, '#1F9E6E'); blob(ctx, 680, 650, 50, 40, '#27B07B'); });
}
/** The rescue home: cream walls with two windows; lit (0-1) warms the windows. */
function home(ctx, lit = 0) {
  sticker(() => box(ctx, 220, 720, 280, 180, 10, WALL_CREAM));
  ctx.fillStyle = lit > 0 ? `rgb(255,${Math.round(236 - 26 * lit)},${Math.round(160 - 100 * lit)})` : SKY;
  for (const wx of [244, 420]) box(ctx, wx, 748, 56, 56, 10, ctx.fillStyle);
}
/** A closed arched door, its bottom on (cx, by). */
/** Trace a closed path for clipping. */
function trace2(ctx, p) { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (const q of p) ctx.lineTo(q[0], q[1]); ctx.closePath(); }
const doorShape = (cx, by, w, h) => curve([[cx - w / 2, by], [cx - w / 2, by - h + w / 2], [cx - w / 3, by - h + 6], [cx, by - h], [cx + w / 3, by - h + 6], [cx + w / 2, by - h + w / 2], [cx + w / 2, by], [cx - w / 2, by]]);

// ---------- chapter 10: fix it up ----------
const TOWN_SKY = '#A8E4FF', STONE = '#EBD9BF', STONE_DARK = '#D6BE9C', BRICK = '#F0A27A', LAMP = '#2E7D6B', GLASS = '#BFE9FF', DUSK = '#6F63C9';
/** The town square: two little houses at the sides, a cobbled street, flower pots; dusk dims the sky light. */
function town(ctx, dusk = false) {
  dots(ctx);
  if (!dusk) sticker(() => { blob(ctx, 130, 572, 50, 22, WHITE); blob(ctx, 166, 558, 36, 20, WHITE); });
  sticker(() => {
    box(ctx, 10, 720, 150, 180, 8, '#FFD6E0'); shape(ctx, [[-6, 728], [85, 640], [176, 728]], ROOF);
    box(ctx, 560, 700, 150, 200, 8, '#D8F5E4'); shape(ctx, [[544, 708], [635, 616], [726, 708]], VIOLET);
  });
  const win = dusk ? '#FFE27A' : SKY;
  for (const [x, y] of [[34, 760], [104, 760], [584, 740], [654, 740]]) box(ctx, x, y, 40, 44, 8, win);
  sticker(() => box(ctx, -40, 896, 800, 500, 0, STONE));
  ctx.fillStyle = STONE_DARK; for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { ctx.beginPath(); ctx.ellipse(c * 92 + (r % 2) * 46 + 10, 940 + r * 64, 34, 13, 0, 0, 7); ctx.fill(); }
  sticker(() => { box(ctx, 26, 870, 44, 30, 8, CORAL); bloom(ctx, 48, 860, 12, SUNNY); box(ctx, 650, 870, 44, 30, 8, CORAL); bloom(ctx, 672, 860, 12, BLUSH); });
  front(ctx, MINT, BLUSH);
}
/**
 * The chapter's signature: until the picture comes alive, the town is faded and dusty; a finished first part keeps
 * its colour; on the win, colour washes back in a ring that grows from (cx, cy), trailing sparkles.
 * Call it at the end of live(), after everything in the scene; keep() redraws a finished first part in colour.
 */
/** The faded-town film: the game paints the same film on the tall-screen bands outside the scene, so they match. */
export const FILM = { colour: '#EDE8F2', alpha: 0.4 };
function restoreVeil(ctx, S, cx, cy, keep) {
  const w = S.won, R = 1500, r = w >= 0 ? R * ease(w / 0.9) : 0;
  if (r >= R) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(-80, -80, 880, 1440); if (r > 0) ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
  ctx.globalAlpha = FILM.alpha; ctx.fillStyle = FILM.colour; ctx.fill('evenodd'); // a pale, faded film (not a muddy grey one, so faces stay clear); a 'saturation' blend doubled the slow-phone frame time
  ctx.globalAlpha = 1; ctx.restore();
  if (w < 0) { // dust drifting in the old air, and the player's own lines stay bright
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; for (let i = 0; i < 8; i++) { const x = (i * 97 + S.t * (12 + i * 3)) % 720, y = 480 + ((i * 131 + S.t * 9) % 420); ctx.beginPath(); ctx.arc(x, y, 3 + (i % 3), 0, 7); ctx.fill(); }
    if (keep && S.lines[0]) keep();
    return;
  }
  const a = 1 - r / R; // the bright edge of the colour wave, with sparkles riding it
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = WHITE; ctx.lineWidth = 16 * a + 4; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2 + w * 2; sticker(() => star(ctx, cx + Math.cos(t) * r, cy + Math.sin(t) * r, 14 * a + 6, SUNNY, t)); }
  ctx.restore();
}
/** A teddy with a torn tummy (torn 1) leaking stuffing. */
function tear(ctx, x, y, torn) {
  if (torn <= 0) return;
  ctx.save(); ctx.globalAlpha = torn; ctx.fillStyle = '#6B3E22'; ctx.beginPath(); ctx.ellipse(x, y, 40, 34, 0.2, 0, 7); ctx.fill();
  ctx.fillStyle = WHITE; for (const [a, b, r] of [[-14, -8, 14], [10, 4, 16], [-2, 16, 12], [22, -14, 10]]) { ctx.beginPath(); ctx.arc(x + a, y + b, r, 0, 7); ctx.fill(); }
  ctx.restore();
}
/** The old stone fountain: a wide basin, a pillar and a top bowl with a spout on its right lip. */
function fountain(ctx, water) {
  sticker(() => { blob(ctx, 360, 884, 250, 48, '#C9D3E0'); box(ctx, 336, 650, 48, 230, 12, '#C9D3E0'); blob(ctx, 360, 650, 76, 22, '#C9D3E0'); blob(ctx, 404, 634, 14, 12, '#AEB9C8'); });
  ctx.fillStyle = water > 0 ? `rgba(79,192,245,${0.85 * water})` : '#A5ADB8'; ctx.beginPath(); ctx.ellipse(360, 880, 214 * (water > 0 ? 1 : 0.96), 30, 0, 0, 7); ctx.fill();
}
/** A pendulum clock tower in the middle of the square; open shows the dark pendulum window. */
function tower(ctx) {
  sticker(() => { box(ctx, 262, 470, 196, 430, 12, BRICK); shape(ctx, [[244, 484], [360, 380], [476, 484]], ROOF); box(ctx, 312, 672, 96, 206, 40, '#5A3B2E'); });
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; for (let y = 500; y < 880; y += 52) ctx.fillRect(262, y, 196, 6);
}
const windowShape = loop([[230, 620], [390, 620], [390, 760], [230, 760]]);


// ---------- chapter 11: dino land ----------
const DINO_SKY = '#9BE7D8', DINO = '#6FD36A', DINO_DARK = '#3FAE52', DINO_BELLY = '#F4F7B8', BABY = '#7FD3FF', BABY_DARK = '#3FA3E0', EGG = '#FFF4DA', EGG_SPOT = '#FFB35C', LAVA = '#FF6A2B', JUNGLE = '#2FB57A', DIRT = '#F2C98A';
/** The dino valley: a far blue volcano (smoke true puffs grey clouds), fern tufts, warm dirt ground. */
function valley(ctx, volcano = true) {
  dots(ctx);
  if (volcano) {
    sticker(() => shape(ctx, [[400, 700], [520, 520], [580, 520], [700, 700]], '#8FB8E8'));
    sticker(() => { blob(ctx, 550, 490, 34, 22, WHITE); blob(ctx, 580, 460, 26, 18, WHITE); });
  }
  sticker(() => { blob(ctx, 120, 700, 150, 60, JUNGLE); blob(ctx, 600, 712, 170, 60, JUNGLE); });
  sticker(() => box(ctx, -40, 900, 800, 500, 0, DIRT));
  ctx.fillStyle = '#E3B676'; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.ellipse((i * 173 + 40) % 720, 960 + (i * 61) % 180, 22, 8, 0, 0, 7); ctx.fill(); }
  for (const [x, y, k] of [[40, 900, 1], [680, 900, 1.1]]) fern(ctx, x, y, k);
  front(ctx, JUNGLE, SUNNY);
}
/** A fern: a fan of thick green fronds standing on (x, y). */
function fern(ctx, x, y, k = 1) {
  sticker(() => { for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) stick(ctx, [[x, y], [x + Math.sin(a) * 60 * k, y - Math.cos(a) * 90 * k], [x + Math.sin(a) * 90 * k, y - Math.cos(a) * 110 * k + 30 * k]], 16 * k, GRASS); });
}
/**
 * A round, friendly dinosaur with its feet on (x, y); dir 1 faces right. neck lifts the head (0 low, 1 tall),
 * spikes (0-1) grows back plates, color picks the skin (big green mum or the little blue baby).
 */
function dino(ctx, x, y, t, mood, k = 1, dir = 1, neck = 0, spikes = 0, color = DINO, dark = DINO_DARK) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 80);
  const sway = Math.sin(t * 2.2) * 6, hy = -150 - neck * 120;
  sticker(() => {
    stick(ctx, [[-60, -60], [-110, -50 + sway * 0.3], [-150, -30 + sway]], 30, color);
    for (const lx of [-40, -14, 24, 50]) box(ctx, lx - 13, -44, 26, 46, 12, color);
    if (spikes > 0) for (let i = 0; i < 4; i++) { const sx = -52 + i * 30, h = 34 * spikes; shape(ctx, [[sx - 14, -100 + Math.abs(sx) * 0.12], [sx, -100 - h + Math.abs(sx) * 0.12], [sx + 14, -100 + Math.abs(sx) * 0.12]], CORAL); }
    blob(ctx, 0, -66, 80, 52, color);
    stick(ctx, [[46, -86], [66, (hy - 86) / 2], [70, hy + 14]], 34, color);
    blob(ctx, 84, hy, 44, 34, color);
  });
  ctx.fillStyle = DINO_BELLY; ctx.beginPath(); ctx.ellipse(10, -50, 52, 26, 0, 0, 7); ctx.fill();
  ctx.fillStyle = dark; for (const [a, b, r] of [[-30, -92, 9], [-4, -100, 7], [-50, -74, 6]]) { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); }
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(118, hy - 4, 4, 0, 7); ctx.fill();
  ctx.scale(dir, 1); face(ctx, 84 * dir, hy - 4, 30, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A spotted dino egg standing on (x, y); crack (0-1) opens a zigzag; wob shakes it. */
function dinoEgg(ctx, x, y, crack, wob = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(wob * 20) * 0.12 * Math.min(1, wob * 4));
  sticker(() => blob(ctx, 0, -56, 44, 56, EGG));
  ctx.fillStyle = EGG_SPOT; for (const [a, b, r] of [[-16, -80, 9], [14, -50, 11], [-10, -30, 7], [20, -92, 6]]) { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); }
  if (crack > 0) { ctx.strokeStyle = NAVY; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); const n = Math.ceil(crack * 6); for (let i = 0; i <= n; i++) ctx.lineTo(-40 + i * 14, -62 + (i % 2 ? -10 : 8)); ctx.stroke(); }
  ctx.restore();
}
/** A short trail of hopping footprints from (x0) to (x1) at height y, shown up to share k. */
function prints(ctx, x0, x1, y, k) {
  ctx.fillStyle = 'rgba(155,106,69,0.45)'; const n = 6;
  for (let i = 0; i < n * k; i++) { const x = x0 + (x1 - x0) * i / (n - 1); ctx.beginPath(); ctx.ellipse(x, y + (i % 2 ? 8 : -8), 12, 7, 0, 0, 7); ctx.fill(); }
}
const eggShape = (cx, cy) => { const out = []; for (let i = 0; i <= 44; i++) { const a = -Math.PI / 2 + i / 44 * Math.PI * 2, s = Math.sin(a); out.push([cx + Math.cos(a) * 62, cy + s * (s < 0 ? 92 : 70)]); } return out; };
const volcanoShape = loop([[180, 900], [310, 620], [410, 620], [540, 900]]);

export const LEVELS = [
  // 1 -------- a bridge for the chick: one short, level line
  {
    bg: SKY, target: [[290, 700], [430, 700]], notes: [523, 659, 784, 1047],
    cues: [[1.6, 1500, 0.07, 'sine', 300], [1.75, 1700, 0.07, 'sine', 300], [1.95, 1500, 0.07, 'sine', 300]],
    back: (ctx) => pond(ctx),
    live(ctx, S) {
      const w = S.won;
      // a fish leaps in the gap when the bridge is up
      if (w > 0.3 && w < 1.5) {
        const k = (w - 0.3) / 1.2, fx = 330 + k * 60, fy = 1010 - Math.sin(k * Math.PI) * 190;
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(-1.2 + k * 2.4);
        sticker(() => { shape(ctx, [[-30, 0], [-52, -18], [-52, 18]], CORAL); blob(ctx, 0, 0, 34, 20, CORAL); });
        ctx.fillStyle = '#1F2A6B'; ctx.beginPath(); ctx.arc(14, -5, 4, 0, 7); ctx.fill();
        ctx.restore();
      }
      sticker(() => S.part(ctx, 26, ORANGE));
      planks(ctx, S.stroke);
      const cheer = w > 1.5 ? hop(w - 1.5, 8, 22) : 0;
      chick(ctx, 622, 700 - cheer, VIOLET, -1, w >= 0 ? 'happy' : 'wait', S.t + 1.3, null, w < 0 ? Math.sin(S.t * 1.7) * 0.04 : 0);
      let x = 170, y = 700 - (w < 0 ? hop(S.t, 2.2, 6) : 0), lean = S.mood === 'draw' ? 0.12 : 0;
      if (w >= 0) {
        // walk the player's own line, then on to the friend
        const road = [[170, 700], ...S.stroke, [425, 700]], k = ease((w - 0.35) / 1.1), p = pointAt(road, k);
        x = p[0]; y = p[1] - (k < 1 ? hop(k, 16, 24) : cheer); lean = k < 1 ? 0.1 : 0;
      }
      chick(ctx, x, y, SUNNY, 1, S.mood, S.t, S.look, lean);
      if (w > 1.55) {
        for (let i = 0; i < 3; i++) {
          const a = w - 1.55 - i * 0.28; if (a < 0 || a > 1.4) continue;
          ctx.save(); ctx.globalAlpha = 1 - a / 1.4;
          sticker(() => heart(ctx, 524 + Math.sin(a * 5 + i) * 16, 560 - a * 150, 13 + i * 3, CORAL));
          ctx.restore();
        }
      }
    },
  },
  // 2 -------- a shell for the snail: one closed round shape
  {
    bg: LIGHT_SKY, closed: true, target: circle(250, 705, 100), notes: [392, 523, 659, 880],
    cues: [[0.55, 240, 1.5, 'sine', 420]],
    back: meadow,
    live(ctx, S) {
      const w = S.won, dx = w >= 0 ? ease((w - 0.5) / 2.2) * 190 : 0, x = 250 + dx;
      const bob = w >= 0 ? Math.sin(w * 9) * 0.05 : 0;
      if (dx > 4) { ctx.save(); ctx.globalAlpha = 0.55; ctx.lineCap = 'round'; ctx.strokeStyle = '#A8F5D6'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(100, 850); ctx.lineTo(100 + dx, 850); ctx.stroke(); ctx.restore(); }
      shadow(ctx, x + 10, 852, 170);
      if (w >= 0) {
        ctx.save(); ctx.translate(x, 705); ctx.rotate(bob); ctx.translate(-250, -705);
        sticker(() => S.part(ctx, 24, VIOLET));
        // the spiral grows inside the shell the player drew
        const turns = spiral(250, 705, 62);
        ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#C9B6FF'; ctx.lineWidth = 12; ctx.beginPath();
        const shown = upTo(turns, ease((w - 0.2) / 0.8)); ctx.moveTo(shown[0][0], shown[0][1]); for (const p of shown) ctx.lineTo(p[0], p[1]); ctx.stroke();
        ctx.restore();
      }
      const nod = w < 0 ? Math.sin(S.t * 2) * 6 : hop(w, 6, 5), turn = S.mood === 'draw' ? -14 : 0, ox = x + 30;
      ctx.save(); ctx.translate(ox, 850); snail(ctx, S.mood, S.t, S.look && [S.look[0] - ox, S.look[1] - 850], nod, turn); ctx.restore();
    },
  },
  // 3 -------- water for the flower: a curve that joins two things
  {
    bg: LILAC_SKY, target: curve([[318, 500], [420, 470], [505, 590], [548, 790]]), notes: [587, 740, 880, 1175],
    cues: [[0.2, 1900, 0.05, 'sine', -500], [0.45, 2100, 0.05, 'sine', -500], [0.7, 1800, 0.05, 'sine', -500], [0.95, 2000, 0.05, 'sine', -500], [1.2, 1900, 0.05, 'sine', -500], [2.0, 1319, 0.5, 'triangle', 0]],
    back: garden,
    live(ctx, S) {
      const w = S.won, grow = ease((w - 0.7) / 1.3), tip = w >= 0 ? 0.1 : Math.sin(S.t * 1.6) * 0.03 + (S.mood === 'draw' ? 0.06 : 0);
      // the water is the player's line; drops run along it, and it runs dry once the flower is up
      const dry = w >= 0 ? ease((w - 2.1) / 0.6) : 0, wet = w >= 0 && dry < 1 ? upTo(S.stroke.slice().reverse(), 1 - dry).reverse() : null;
      if (wet && wet.length > 1) {
        sticker(() => stick(ctx, wet, 26, SKY));
        const len = pathLen(wet);
        sticker(() => { for (let i = 0; i < 4; i++) { const p = pointAt(wet, (w * 200 / Math.max(60, len) + i / 4) % 1); blob(ctx, p[0], p[1], 7, 7, WHITE); } });
      }
      // sprout, then stem and flower
      const top = 880 - 30 - 230 * grow, sway = w >= 0 ? Math.sin(w * 4) * 8 * grow : Math.sin(S.t * 2.2) * 3;
      sticker(() => {
        stick(ctx, [[548, 884], [548 + sway * 0.4, (884 + top) / 2], [548 + sway, top]], 14, GRASS);
        blob(ctx, 574 + sway * 0.3, 860 - 60 * grow, 24, 12, GRASS, -0.5);
        if (grow > 0.25) {
          const r = 38 * ease((grow - 0.25) / 0.6);
          for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + w * 0.6; blob(ctx, 548 + sway + Math.cos(a) * r * 1.25, top + Math.sin(a) * r * 1.25, r, r, CORAL); }
          blob(ctx, 548 + sway, top, r * 1.05, r * 1.05, WHITE);
          if (r > 30) face(ctx, 548 + sway, top - 6, 30, 'happy', S.t, null);
        }
      });
      if (grow > 0.92) S.once('bloom', () => S.burst(548, top, 40));
      can(ctx, S, tip); // the watering can tips forward when the water flows
    },
  },
  // 4 -------- a rainbow over the chicks: one big arc
  {
    bg: SKY, target: curve([[130, 660], [190, 470], [360, 390], [530, 470], [590, 660]]), notes: [523, 659, 784, 988],
    cues: [[0.9, 1500, 0.07, 'sine', 300], [1.05, 1700, 0.07, 'sine', 300], [1.6, 1319, 0.4, 'triangle', 0]],
    back: hills,
    live(ctx, S) {
      const w = S.won, clear = w >= 0 ? ease(w / 1.2) : 0;
      // the sun comes out as the cloud drifts off
      if (clear > 0) sticker(() => blob(ctx, 110, 330 + (1 - clear) * 120, 62 * clear, 62 * clear, SUNNY));
      if (w >= 0) rainbow(ctx, S.stroke);
      rainCloud(ctx, S, 330 + clear * 520, clear, w >= 0, null);
      const j = w > 0.9 ? hop(w - 0.9, 7, 30) : 0, shiver = w < 0 ? Math.sin(S.t * 30) * 2 : 0;
      chick(ctx, 250 + shiver, 860 - j, SUNNY, 1, S.mood, S.t, S.look);
      chick(ctx, 480 - shiver, 860 - (w > 1.05 ? hop(w - 1.05, 7, 30) : 0), VIOLET, -1, w >= 0 ? 'happy' : 'wait', S.t + 1.3, S.look);
    },
  },
  // 5 -------- a ramp for the snail, who wears the shell the player drew: one sloping line
  {
    bg: LIGHT_SKY, target: [[300, 846], [470, 600]], notes: [392, 523, 659, 784, 1047],
    cues: [[0.5, 260, 1.6, 'sine', 500], [2.5, 1319, 0.12, 'triangle', 0], [2.65, 1568, 0.3, 'triangle', 0]],
    back: rock,
    live(ctx, S) {
      const w = S.won;
      sticker(() => S.part(ctx, 26, ORANGE));
      planks(ctx, S.stroke);
      // the strawberry on the rock, eaten at the end
      const left = w > 2.5 ? 1 - ease((w - 2.5) / 0.4) : 1, bobble = Math.sin(S.t * 3) * 3;
      if (left > 0.02) sticker(() => { blob(ctx, 672, 560 + bobble, 34 * left, 40 * left, CORAL); shape(ctx, [[656, 524 + bobble], [672, 506 + bobble], [688, 524 + bobble]].map((p) => [672 + (p[0] - 672) * left, p[1]]), GRASS); });
      // the snail crawls to the ramp, up the player's line and on to the berry
      let p = [150, 850], rot = 0;
      if (w >= 0) {
        const road = [[150, 850], [280, 850], ...S.stroke, [585, 600]], k = ease((w - 0.4) / 2.2);
        p = pointAt(road, k); const q = pointAt(road, Math.min(1, k + 0.03)); rot = k < 1 ? Math.atan2(q[1] - p[1], q[0] - p[0]) : 0;
      }
      shelled(ctx, S, p[0], p[1], rot);
    },
  },
  // ======== chapter 2: the same places, a different part missing ========
  // 6 -------- the sun over the pond: a closed round shape
  {
    bg: SKY, closed: true, target: circle(590, 410, 76), notes: [523, 659, 784, 1047],
    cues: [[0.4, 880, 0.3, 'triangle', 300], [1.5, 1319, 0.12, 'triangle', 0], [1.65, 1568, 0.3, 'triangle', 0]],
    back(ctx) { pond(ctx, false); sticker(() => stick(ctx, [[290, 700], [430, 700]], 26, ORANGE)); planks(ctx, [[290, 700], [360, 700], [430, 700]]); },
    live(ctx, S) {
      const w = S.won, cold = w < 0 ? Math.sin(S.t * 30) * 2 : 0;
      if (w >= 0) {
        const [cx, cy] = sunRays(ctx, S.stroke, S.t, ease(w / 0.6));
        sticker(() => { S.part(ctx, 0, SUNNY); face(ctx, cx, cy, 46, 'happy', S.t, null); });
      }
      // the chicks shiver until the sun is out, then meet on the bridge
      const k = ease((w - 0.6) / 1.2), j = w > 1.9 ? hop(w - 1.9, 7, 24) : 0;
      chick(ctx, 170 + k * 140 + cold, 700 - j, SUNNY, 1, S.mood, S.t, S.look);
      chick(ctx, 600 - k * 150 - cold, 700 - (w > 2 ? hop(w - 2, 7, 24) : 0), VIOLET, -1, w >= 0 ? 'happy' : 'wait', S.t + 1.3, S.look);
    },
  },
  // 7 -------- a leaf for the snail to eat: a closed flat shape
  {
    bg: LIGHT_SKY, closed: true, target: oval(530, 790, 100, 50), notes: [392, 523, 659, 880],
    cues: [[1.1, 300, 0.08, 'square', -100], [1.4, 300, 0.08, 'square', -100], [1.7, 300, 0.08, 'square', -100], [2.2, 1319, 0.3, 'triangle', 0]],
    back: meadow,
    live(ctx, S) {
      const w = S.won, eat = ease((w - 1.0) / 1.1), x = 200 + ease((w - 0.3) / 0.7) * 90;
      shelled(ctx, S, x, 850, 0, 0.8);
      if (w >= 0 && eat < 0.98) { // in front of the snail: the leaf shrinks into its mouth (face at (154, -141) in its frame, scaled 0.8)
        const [cx, cy] = centroid(S.stroke), mx = x + 154 * 0.8, my = 850 - 141 * 0.8;
        const leaf = moved(S.stroke, cx, cy, 1 - eat, (mx - cx) * eat, (my - cy) * eat);
        sticker(() => shape(ctx, leaf, '#A6E85A'));
        const [lx, ly] = centroid(leaf); ctx.strokeStyle = '#5FB82E'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(lx - 60 * (1 - eat), ly); ctx.lineTo(lx + 60 * (1 - eat), ly); ctx.stroke();
      }
      if (w > 2.1) S.once('yum', () => S.burst(400, 700, 30));
      if (w > 2.1) { const a = Math.min(1, w - 2.1); ctx.save(); ctx.globalAlpha = 1 - a; sticker(() => heart(ctx, 330, 640 - a * 120, 18, CORAL)); ctx.restore(); }
    },
  },
  // 8 -------- a stem for the flower: one line straight up
  {
    bg: LILAC_SKY, target: [[548, 872], [548, 610]], notes: [587, 740, 880, 1175],
    cues: [[0.4, 600, 0.6, 'sine', 600], [1.4, 1319, 0.5, 'triangle', 0]],
    back: garden,
    live(ctx, S) {
      const w = S.won;
      if (w >= 0) {
        sticker(() => {
          S.part(ctx, 14, GRASS);
          for (const [k, d] of [[0.35, 1], [0.6, -1]]) { const p = pointAt(S.stroke, k), g = ease((w - 0.3) / 0.5); blob(ctx, p[0] + d * 22 * g, p[1] - 4, 24 * g, 11 * g, GRASS, d * -0.5); }
        });
      }
      // the flower head lies by the pot, then flies up to the top of the player's stem and opens
      const top = w >= 0 ? S.stroke[S.stroke.length - 1] : [548, 610], fly = ease((w - 0.3) / 0.8), open = ease((w - 1.0) / 0.6);
      const hx = 400 + (top[0] - 400) * fly, hy = 975 + (top[1] - 975) * fly - Math.sin(fly * Math.PI) * 80, r = 22 + 16 * open;
      sticker(() => {
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + S.t * 0.6 * open; blob(ctx, hx + Math.cos(a) * r * 1.25, hy + Math.sin(a) * r * 1.25, r, r, CORAL); }
        blob(ctx, hx, hy, r * 1.05, r * 1.05, WHITE);
        face(ctx, hx, hy - 4, 26, w >= 0 ? 'happy' : S.mood === 'draw' ? 'draw' : 'sad', S.t, null);
      });
      if (open > 0.9) S.once('bloom', () => S.burst(hx, hy, 40));
      can(ctx, S, w >= 0 ? 0.1 : Math.sin(S.t * 1.6) * 0.03);
    },
  },
  // 9 -------- an umbrella over the chicks: a small arc
  {
    bg: SKY, target: curve([[180, 690], [230, 580], [365, 535], [500, 580], [550, 690]]), notes: [523, 659, 784, 988],
    cues: [[0.3, 700, 0.06, 'sine', 0], [0.5, 760, 0.06, 'sine', 0], [0.7, 700, 0.06, 'sine', 0], [2.0, 1319, 0.4, 'triangle', 0]],
    back: hills,
    live(ctx, S) {
      const w = S.won, clear = w >= 0 ? ease((w - 1.4) / 1.0) : 0;
      if (clear > 0) sticker(() => blob(ctx, 110, 330 + (1 - clear) * 120, 62 * clear, 62 * clear, SUNNY));
      rainCloud(ctx, S, 330 + clear * 520, clear, w > 1.4, w >= 0 ? (x) => topAt(S.stroke, x) : null);
      if (w >= 0) {
        const tip = S.stroke.reduce((a, q) => (q[1] < a[1] ? q : a));
        sticker(() => { stick(ctx, [tip, [tip[0], 800], [tip[0] + 22, 822]], 12, ORANGE); shape(ctx, S.stroke, CORAL); });
        ctx.strokeStyle = WHITE; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (const k of [0.25, 0.5, 0.75]) { const p = pointAt(S.stroke, k); ctx.beginPath(); ctx.moveTo(tip[0], tip[1] + 8); ctx.lineTo(p[0], p[1]); ctx.stroke(); }
      }
      const shiver = w < 0 ? Math.sin(S.t * 30) * 2 : 0, j = w > 2 ? hop(w - 2, 7, 26) : 0;
      chick(ctx, 280 + shiver, 860 - j, SUNNY, 1, S.mood, S.t, S.look);
      chick(ctx, 450 - shiver, 860 - (w > 2.1 ? hop(w - 2.1, 7, 26) : 0), VIOLET, -1, w >= 0 ? 'happy' : 'wait', S.t + 1.3, S.look);
    },
  },
  // 10 -------- a slide off the rock: one curve down
  {
    bg: LIGHT_SKY, target: curve([[470, 612], [420, 650], [340, 760], [250, 846]]), notes: [784, 659, 523, 392, 1047],
    cues: [[0.5, 900, 1.0, 'sine', -600], [2.1, 1319, 0.12, 'triangle', 0], [2.25, 1568, 0.3, 'triangle', 0]],
    back: rock,
    live(ctx, S) {
      const w = S.won;
      if (w >= 0) sticker(() => S.part(ctx, 26, CORAL));
      berry(ctx, 110, 820 + Math.sin(S.t * 3) * 3, w > 1.9 ? 1 - ease((w - 1.9) / 0.4) : 1);
      let p = [600, 600], rot = 0;
      if (w >= 0) {
        const path = [[600, 600], [480, 600], ...S.stroke, [220, 850]], k = ease((w - 0.4) / 1.3);
        p = pointAt(path, k); const q = pointAt(path, Math.min(1, k + 0.03)); rot = k < 1 ? Math.atan2(p[1] - q[1], p[0] - q[0]) : 0;
      }
      shelled(ctx, S, p[0], p[1], rot, 0.62, -1);
    },
  },
  // ======== chapter 3: two parts to draw ========
  // 11 -------- a balloon and its string
  {
    bg: SKY, notes: [523, 659, 784, 1047],
    parts: [{ target: circle(330, 430, 90), closed: true }, { target: curve([[330, 522], [355, 640], [325, 760], [342, 878]]) }],
    cues: [[0.4, 500, 1.2, 'sine', 500], [1.8, 1319, 0.3, 'triangle', 0]],
    back: park,
    live(ctx, S) {
      const w = S.won, lift = w >= 0 ? -ease((w - 0.4) / 1.4) * 70 + Math.sin(w * 3) * 8 : 0;
      ctx.save(); ctx.translate(0, lift);
      if (S.lines[1]) sticker(() => S.part(ctx, 7, NAVY, 1));
      if (S.lines[0]) { sticker(() => S.part(ctx, 0, CORAL, 0)); const [cx, cy] = centroid(S.lines[0]); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(cx - 34, cy - 34, 14, 22, 0.6, 0, 7); ctx.fill(); }
      chick(ctx, 380, 950, SUNNY, 1, S.mood, S.t, S.look, w >= 0 ? Math.sin(w * 3) * 0.08 : 0);
      ctx.restore();
      if (w > 1.8) S.once('up', () => S.burst(360, 700, 30));
    },
  },
  // 12 -------- two wheels for the bike
  {
    bg: SKY, notes: [440, 554, 659, 880],
    parts: [{ target: circle(230, 830, 72), closed: true }, { target: circle(490, 830, 72), closed: true }],
    cues: [[0.3, 900, 0.08, 'square', 0], [0.45, 900, 0.08, 'square', 0], [1.5, 1319, 0.3, 'triangle', 0]],
    back: road,
    live(ctx, S) {
      const w = S.won, roll = w >= 0 ? w * 7 : 0, bob = w >= 0 ? Math.abs(Math.sin(w * 9)) * 4 : 0;
      // road dashes run past once the bike rides
      ctx.fillStyle = WHITE; for (let i = 0; i < 6; i++) { const x = ((i * 160 - roll * 60) % 960 + 960) % 960 - 120; ctx.fillRect(x, 928, 70, 10); }
      ctx.save(); ctx.translate(0, -bob);
      sticker(() => {
        stick(ctx, [[230, 830], [330, 730], [450, 730], [490, 830]], 14, CORAL); stick(ctx, [[330, 730], [370, 830], [230, 830]], 14, CORAL);
        stick(ctx, [[450, 730], [440, 680], [470, 672]], 12, CORAL); box(ctx, 300, 712, 64, 18, 9, NAVY);
      });
      for (let k = 0; k < 2; k++) {
        if (!S.lines[k]) continue;
        const [cx, cy] = centroid(S.lines[k]), a = roll, c = Math.cos(a), sn = Math.sin(a), wheel = S.lines[k].map((q) => [cx + (q[0] - cx) * c - (q[1] - cy) * sn, cy + (q[0] - cx) * sn + (q[1] - cy) * c]);
        sticker(() => stick(ctx, wheel, 18, VIOLET));
        ctx.strokeStyle = '#C9B6FF'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) { const b = a + i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(cx - Math.cos(b) * 54, cy - Math.sin(b) * 54); ctx.lineTo(cx + Math.cos(b) * 54, cy + Math.sin(b) * 54); ctx.stroke(); }
        sticker(() => blob(ctx, cx, cy, 10, 10, WHITE));
      }
      chick(ctx, 330, 722, SUNNY, 1, S.mood, S.t, S.look, w >= 0 ? 0.12 : 0);
      ctx.restore();
      if (w > 0.6 && w < 2.2) { ctx.strokeStyle = WHITE; ctx.lineWidth = 6; for (let i = 0; i < 3; i++) { const y = 660 + i * 50, x = 120 - ((w * 400 + i * 90) % 200); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 60, y); ctx.stroke(); } }
    },
  },
  // 13 -------- two bridges across the pond
  {
    bg: SKY, notes: [523, 659, 784, 1047],
    parts: [{ target: [[200, 700], [300, 700]] }, { target: [[420, 700], [520, 700]] }],
    cues: [[1.6, 1500, 0.07, 'sine', 300], [1.75, 1700, 0.07, 'sine', 300]],
    back: (ctx) => pond(ctx, true, [[-40, 240], [300, 120], [520, 240]], [40, 360, 700]),
    live(ctx, S) {
      const w = S.won;
      for (let k = 0; k < 2; k++) if (S.lines[k]) { sticker(() => S.part(ctx, 26, ORANGE, k)); planks(ctx, S.lines[k]); }
      chick(ctx, 640, 700 - (w > 1.5 ? hop(w - 1.5, 8, 22) : 0), VIOLET, -1, w >= 0 ? 'happy' : 'wait', S.t + 1.3, null);
      // the chick crosses the first bridge as soon as it is drawn, and the second at the end
      let x = 100, y = 700 - (S.lines[0] ? 0 : hop(S.t, 2.2, 6));
      if (S.lines[0]) {
        const a = ease(S.age(0) / 1.1), r1 = [[100, 700], ...S.lines[0], [340, 700]], p = pointAt(r1, a);
        x = p[0]; y = p[1] - (a < 1 ? hop(a, 14, 20) : 0);
      }
      const wait = Math.max(0, 1.1 - (S.age(0) - w)); // the first crossing finishes before the second starts
      if (w >= 0 && w > 0.3 + wait) {
        const b = ease((w - 0.3 - wait) / 1.1), p = pointAt([[340, 700], ...S.lines[1], [585, 700]], b);
        x = p[0]; y = p[1] - (b < 1 ? hop(b, 14, 20) : 0);
      }
      chick(ctx, x, y, SUNNY, 1, S.mood, S.t, S.look);
    },
  },
  // 14 -------- a shell for the baby snail: one small closed shape
  {
    bg: LIGHT_SKY, closed: true, target: circle(455, 777, 52), notes: [392, 523, 659, 880],
    cues: [[0.55, 300, 1.4, 'sine', 400], [2.0, 1319, 0.3, 'triangle', 0]],
    back: meadow,
    live(ctx, S) {
      const w = S.won, go = w >= 0 ? ease((w - 0.8) / 1.8) * 110 : 0, K = 0.5;
      shelled(ctx, S, 170 + go, 850, 0, 0.75);
      ctx.save(); ctx.translate(go, 0);
      if (w >= 0) { const [cx, cy] = centroid(S.stroke); sticker(() => S.part(ctx, 0, SUNNY)); swirl(ctx, spiral(cx, cy, 30), '#FFF0B3', 9); }
      ctx.save(); ctx.translate(470, 850); ctx.scale(K, K); const was = borderScale(1 / K);
      snail(ctx, w >= 0 ? 'happy' : S.mood === 'draw' ? 'draw' : 'sad', S.t, null, w < 0 ? Math.sin(S.t * 2.4) * 6 : hop(w, 6, 5), 0);
      borderScale(was); ctx.restore(); ctx.restore();
      if (w > 0.4 && w < 2) { const a = (w - 0.4) / 1.6; ctx.save(); ctx.globalAlpha = 1 - a; sticker(() => heart(ctx, 360, 620 - a * 120, 16, CORAL)); ctx.restore(); }
    },
  },
  // 15 -------- glasses for the big chick: two round lenses
  {
    bg: BLUSH, notes: [523, 659, 784, 1047],
    parts: [{ target: circle(288, 640, 60), closed: true }, { target: circle(432, 640, 60), closed: true }],
    cues: [[0.3, 1200, 0.1, 'triangle', 400], [1.4, 1319, 0.3, 'triangle', 0]],
    back: room,
    live(ctx, S) {
      const w = S.won, bob = Math.sin(S.t * 2) * 4;
      // a butterfly flutters round; the chick follows it once it can see
      const bt = S.t * 0.9, bx = 360 + Math.cos(bt) * 250, by = 420 + Math.sin(bt * 2) * 70, flap = Math.abs(Math.sin(S.t * 14));
      ctx.save(); ctx.translate(0, bob);
      sticker(() => {
        stick(ctx, [[300, 990], [300, 1010]], 16, ORANGE); stick(ctx, [[420, 990], [420, 1010]], 16, ORANGE);
        blob(ctx, 360, 780, 230, 220, SUNNY); blob(ctx, 360, 860, 140, 110, '#FFF0B3');
        blob(ctx, 140, 820, 40, 80, '#F2A91F', 0.3); blob(ctx, 580, 820, 40, 80, '#F2A91F', -0.3);
        stick(ctx, [[350, 560], [330, 520]], 12, SUNNY); stick(ctx, [[370, 560], [384, 516]], 12, SUNNY);
        face(ctx, 360, 640, 200, w >= 0 ? 'draw' : S.mood === 'sad' ? 'sad' : 'wait', S.t, w >= 0 ? [bx, by] : null);
        shape(ctx, [[318, 696], [402, 696], [360, 752]], ORANGE); // the beak covers the mouth
      });
      ctx.strokeStyle = NAVY; ctx.lineCap = 'round';
      for (let k = 0; k < 2; k++) if (S.lines[k]) { sticker(() => stick(ctx, S.lines[k], 14, VIOLET)); const [cx, cy] = centroid(S.lines[k]); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, 36, 3.6, 4.4); ctx.stroke(); }
      if (S.lines[0] && S.lines[1]) { const a = centroid(S.lines[0]), b = centroid(S.lines[1]); sticker(() => stick(ctx, [[a[0] + 56, a[1] - 6], [360, a[1] - 18], [b[0] - 56, b[1] - 6]], 10, VIOLET)); }
      ctx.restore();
      sticker(() => { blob(ctx, bx - 16, by, 18, 22 * flap + 4, CORAL, 0.4); blob(ctx, bx + 16, by, 18, 22 * flap + 4, CORAL, -0.4); blob(ctx, bx, by, 5, 14, NAVY); });
      if (w > 0.5 && w < 2.2) { const a = (w - 0.5) / 1.7; ctx.save(); ctx.globalAlpha = 1 - a; sticker(() => { heart(ctx, 150, 500 - a * 140, 16, CORAL); heart(ctx, 570, 480 - a * 150, 14, CORAL); }); ctx.restore(); }
    },
  },
  // ======== chapter 4: two parts, bigger scenes ========
  // 16 -------- a mast and a sail for the boat
  {
    bg: SKY, notes: [392, 494, 587, 784],
    parts: [{ target: [[360, 790], [360, 470]] }, { target: loop([[380, 490], [560, 760], [380, 760]]), closed: true }],
    cues: [[0.4, 500, 1.0, 'sine', 300], [1.6, 1319, 0.3, 'triangle', 0]],
    back: sea,
    live(ctx, S) {
      const w = S.won, rock = Math.sin(S.t * 1.8) * (w >= 0 ? 0.05 : 0.02), wave = S.t * (w >= 0 ? 160 : 40);
      ctx.save(); ctx.translate(360, 840); ctx.rotate(rock); ctx.translate(-360, -840);
      if (S.lines[0]) sticker(() => S.part(ctx, 16, ORANGE, 0));
      if (S.lines[1]) {
        // the sail fills with wind: it swells sideways from the mast
        const puff = w >= 0 ? 1.06 + Math.sin(w * 4) * 0.05 : 1, sail = S.lines[1].map((q) => [375 + (q[0] - 375) * puff, q[1]]);
        sticker(() => shape(ctx, sail, '#FFF0B3'));
        ctx.save(); ctx.beginPath(); ctx.moveTo(sail[0][0], sail[0][1]); for (const q of sail) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.clip();
        ctx.fillStyle = CORAL; ctx.fillRect(300, 620, 300, 26); ctx.fillRect(300, 690, 300, 26); ctx.restore();
      }
      chick(ctx, 250, 800, SUNNY, 1, S.mood, S.t, S.look);
      sticker(() => { shape(ctx, [[180, 790], [560, 790], [500, 880], [240, 880]], CORAL); box(ctx, 220, 806, 300, 14, 7, WHITE); });
      ctx.restore();
      // waves scroll past; faster once the boat sails
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const x = ((i * 130 - wave) % 910 + 910) % 910 - 100; ctx.beginPath(); ctx.arc(x, 880, 26, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
      if (w > 0.8) { const a = ((w - 0.8) % 2.4) / 1.2; if (a < 1) { const fx = 560 + a * 120, fy = 960 - Math.sin(a * Math.PI) * 140; sticker(() => blob(ctx, fx, fy, 26, 16, ORANGE, -1 + a * 2)); } }
    },
  },
  // 17 -------- up the rock and down the other side: a ramp and a slide
  {
    bg: LIGHT_SKY, notes: [392, 523, 659, 784, 1047],
    parts: [{ target: [[200, 846], [330, 676]] }, { target: curve([[500, 676], [545, 710], [585, 790], [610, 846]]) }],
    cues: [[0.5, 260, 1.2, 'sine', 500], [1.8, 900, 0.9, 'sine', -600], [3.0, 1319, 0.12, 'triangle', 0], [3.15, 1568, 0.3, 'triangle', 0]],
    back(ctx) {
      dots(ctx);
      sticker(() => blob(ctx, 600, 300, 62, 62, SUNNY));
      sticker(() => box(ctx, -40, 850, 800, 500, 0, GRASS));
      sticker(() => box(ctx, 330, 670, 170, 250, 30, ROCK)); // lilac, clear of the blue sky
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; for (const [x, y, r] of [[390, 760, 30], [450, 820, 24], [330, 1080, 70]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.5, 0, 0, 7); ctx.fill(); }
      sticker(() => { tuft(ctx, 460, 670, MINT); bloom(ctx, 250, 985, 15, SUNNY); bloom(ctx, 470, 980, 16, ORANGE); });
      front(ctx, MINT, CORAL);
    },
    live(ctx, S) {
      const w = S.won;
      for (let k = 0; k < 2; k++) if (S.lines[k]) { sticker(() => S.part(ctx, 26, k ? CORAL : ORANGE, k)); if (!k) planks(ctx, S.lines[0]); }
      berry(ctx, 670, 820 + Math.sin(S.t * 3) * 3, w > 2.9 ? 1 - ease((w - 2.9) / 0.4) : 1);
      let p = [40, 850], rot = 0;
      if (w >= 0) {
        const path = [[40, 850], ...S.lines[0], [415, 668], ...S.lines[1], [560, 850]], k = ease((w - 0.4) / 2.4);
        p = pointAt(path, k); const q = pointAt(path, Math.min(1, k + 0.03)); rot = k < 1 ? Math.atan2(q[1] - p[1], q[0] - p[0]) : 0;
      }
      shelled(ctx, S, p[0], p[1], rot, 0.55);
    },
  },
  // 18 -------- a rainbow, then the sun
  {
    bg: SKY, notes: [523, 659, 784, 988, 1319],
    parts: [{ target: curve([[130, 660], [190, 470], [360, 390], [530, 470], [590, 660]]) }, { target: circle(96, 390, 56), closed: true }],
    cues: [[0.9, 1500, 0.07, 'sine', 300], [1.05, 1700, 0.07, 'sine', 300], [1.6, 1319, 0.4, 'triangle', 0]],
    back: hills,
    live(ctx, S) {
      const w = S.won, clear = w >= 0 ? ease(w / 1.2) : 0;
      if (S.lines[0]) rainbow(ctx, S.lines[0]);
      if (w >= 0) { const [cx, cy] = sunRays(ctx, S.lines[1], S.t, ease(w / 0.6)); sticker(() => { S.part(ctx, 0, SUNNY, 1); face(ctx, cx, cy, 40, 'happy', S.t, null); }); }
      rainCloud(ctx, S, 330 + clear * 560, clear, w >= 0, S.lines[0] ? (x) => topAt(S.lines[0], x) : null);
      const j = w > 0.9 ? hop(w - 0.9, 7, 30) : 0, shiver = w < 0 && !S.lines[0] ? Math.sin(S.t * 30) * 2 : 0;
      chick(ctx, 250 + shiver, 860 - j, SUNNY, 1, S.mood, S.t, S.look);
      chick(ctx, 480 - shiver, 860 - (w > 1.05 ? hop(w - 1.05, 7, 30) : 0), VIOLET, -1, w >= 0 || S.lines[0] ? 'happy' : 'wait', S.t + 1.3, S.look);
    },
  },
  // 19 -------- a kite and its string
  {
    bg: SKY, notes: [587, 740, 880, 1175],
    parts: [{ target: loop([[500, 330], [590, 450], [500, 570], [410, 450]]), closed: true }, { target: curve([[500, 572], [440, 680], [330, 760], [262, 882]]) }],
    cues: [[0.4, 700, 1.0, 'sine', 500], [1.6, 1319, 0.3, 'triangle', 0]],
    back: park,
    live(ctx, S) {
      const w = S.won, sx = w >= 0 ? Math.sin(w * 2.2) * 40 : 0, sy = w >= 0 ? Math.cos(w * 3) * 12 : 0;
      if (S.lines[1]) { const n = S.lines[1].length, str = S.lines[1].map((q, i) => [q[0] + sx * (1 - i / n), q[1] + sy * (1 - i / n)]); sticker(() => stick(ctx, str, 6, NAVY)); }
      if (S.lines[0]) {
        const kite = moved(S.lines[0], 0, 0, 1, sx, sy), [cx, cy] = centroid(kite), bottom = kite.reduce((a, q) => (q[1] > a[1] ? q : a));
        const tail = [0, 1, 2, 3].map((i) => [bottom[0] + 30 + i * 28 + Math.sin(S.t * 4 + i) * 10, bottom[1] + 20 + i * 34]); // the tail trails away from the string
        sticker(() => { stick(ctx, [bottom, ...tail], 5, NAVY); for (const q of tail) shape(ctx, [[q[0] - 14, q[1] - 10], [q[0] + 14, q[1] + 10], [q[0] + 14, q[1] - 10], [q[0] - 14, q[1] + 10]], CORAL); shape(ctx, kite, VIOLET); });
        ctx.strokeStyle = '#C9B6FF'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, cy - 100); ctx.lineTo(cx, cy + 100); ctx.moveTo(cx - 80, cy); ctx.lineTo(cx + 80, cy); ctx.stroke();
        if (w >= 0) sticker(() => face(ctx, cx, cy, 36, 'happy', S.t, null));
      }
      chick(ctx, 300, 950 - (w > 1 ? hop(w - 1, 6, 20) : 0), SUNNY, 1, S.mood, S.t, S.look, w >= 0 ? -0.08 : 0);
    },
  },
  // 20 -------- the party: a table, then the cake
  {
    bg: LIGHT_SKY, notes: [523, 659, 784, 1047, 1319],
    parts: [{ target: [[200, 800], [520, 800]] }, { target: loop([[270, 786], [270, 650], [450, 650], [450, 786]]), closed: true }],
    cues: [[0.5, 1047, 0.15, 'triangle', 0], [0.7, 1319, 0.15, 'triangle', 0], [0.9, 1568, 0.3, 'triangle', 0], [2.0, 2093, 0.4, 'triangle', 0]],
    back: party,
    live(ctx, S) {
      const w = S.won;
      if (S.lines[0]) {
        const a = pointAt(S.lines[0], 0.15), b = pointAt(S.lines[0], 0.85);
        sticker(() => { stick(ctx, [a, [a[0], 900]], 18, ORANGE); stick(ctx, [b, [b[0], 900]], 18, ORANGE); S.part(ctx, 26, ORANGE, 0); });
      }
      if (S.lines[1]) {
        const cake = S.lines[1], top = Math.min(...cake.map((q) => q[1])), xs = cake.map((q) => q[0]), l = Math.min(...xs), r = Math.max(...xs);
        sticker(() => S.part(ctx, 0, BLUSH, 1));
        ctx.save(); ctx.beginPath(); ctx.moveTo(cake[0][0], cake[0][1]); for (const q of cake) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.clip();
        ctx.fillStyle = WHITE; ctx.beginPath(); ctx.moveTo(l - 20, top - 20); ctx.lineTo(r + 20, top - 20);
        for (let x = r + 20; x >= l - 20; x -= 20) ctx.lineTo(x, top + 30 + Math.sin(x * 0.12) * 10);
        ctx.fill(); ctx.restore();
        if (w >= 0) {
          const lit = ease(w / 0.5);
          sticker(() => { for (let i = 0; i < 3; i++) { const x = l + (r - l) * (0.25 + i * 0.25); box(ctx, x - 8, top - 50, 16, 50, 6, [SKY, MINT, VIOLET][i]); blob(ctx, x, top - 64 + Math.sin(S.t * 12 + i) * 2, 9 * lit, 15 * lit, ORANGE); } });
        }
      }
      const j = w > 0.9 ? hop(w - 0.9, 7, 30) : 0;
      chick(ctx, 80, 900 - j, SUNNY, 1, S.mood, S.t, S.look);
      chick(ctx, 640, 900 - (w > 1 ? hop(w - 1, 7, 30) : 0), VIOLET, -1, w >= 0 ? 'happy' : 'wait', S.t + 1.3, S.look);
      if (w > 0.6) S.once('pop1', () => S.burst(200, 500, 40));
      if (w > 1.1) S.once('pop2', () => S.burst(520, 480, 40));
    },
  },
  // ======== chapter 5: Snowy Day ========
  // 21 -------- a scarf for a chilly snowman
  {
    bg: WINTER, target: curve([[263, 676], [306, 711], [360, 694], [414, 711], [457, 676]]), notes: [659, 784, 988, 1319],
    back(ctx) { winterScenery(ctx); },
    live(ctx, S) {
      const w = S.won, bob = w >= 0 ? Math.sin(w * 8) * 5 : Math.sin(S.t * 2) * 2;
      snowman(ctx, S.t, w >= 0, bob);
      if (S.lines[0]) sticker(() => S.part(ctx, 24, CORAL));
      if (w > 1.2) S.once('snowman', () => S.burst(360, 630, 28));
      winterLiveWeather(ctx, S);
    },
  },
  // 22 -------- a sled hill for a sliding penguin
  {
    bg: WINTER, target: curve([[150, 790], [255, 860], [370, 872], [495, 824], [610, 710]]), notes: [784, 659, 523, 1047],
    back(ctx) { winterScenery(ctx); pineTree(ctx, 350, 930, 0.82); },
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      if (line) sticker(() => S.part(ctx, 34, ICE));
      let p = [150, 790], rot = 0;
      if (w >= 0 && line) { const k = ease((w - 0.25) / 2.2); p = pointAt(line, k); const q = pointAt(line, Math.min(1, k + 0.025)); rot = Math.atan2(q[1] - p[1], q[0] - p[0]); }
      const bob = w >= 0 ? Math.abs(Math.sin(w * 10)) * 5 : 0;
      ctx.save(); ctx.translate(p[0], p[1] - 68 - bob); ctx.rotate(rot);
      sticker(() => { stick(ctx, [[-48, 0], [42, 0], [56, -8]], 12, CORAL); stick(ctx, [[-38, 10], [40, 10]], 6, WHITE); });
      penguin(ctx, 0, 0, 0, w >= 0); ctx.restore();
      if (w > 1.2) S.once('slide', () => S.burst(p[0], p[1], 24));
      winterLiveWeather(ctx, S);
    },
  },
  // 23 -------- a chimney so the cozy house can breathe smoke
  {
    bg: WINTER, target: [[518, 626], [518, 426]], notes: [523, 659, 784, 1175],
    back(ctx) {
      snowGround(ctx);
      sticker(() => { box(ctx, 175, 630, 370, 285, 28, '#F7B56B'); shape(ctx, [[145, 642], [360, 418], [575, 642]], CORAL); box(ctx, 310, 750, 100, 165, 14, '#A86B46'); box(ctx, 215, 690, 76, 76, 12, SKY); box(ctx, 430, 690, 76, 76, 12, SKY); });
      stick(ctx, [[150, 638], [360, 415], [570, 638]], 18, WHITE);
      sticker(() => { blob(ctx, 248, 723, 8, 8, SUNNY); blob(ctx, 468, 723, 8, 8, SUNNY); });
    },
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      if (line) {
        sticker(() => S.part(ctx, 34, ORANGE));
        const top = line.reduce((a, p) => p[1] < a[1] ? p : a);
        for (let i = 0; i < 3; i++) { const age = Math.max(0, w - 0.45 - i * 0.3), y = top[1] - age * 105; if (w > 0.4 && age < 1.5) { ctx.save(); ctx.globalAlpha = 1 - age / 1.5; sticker(() => blob(ctx, top[0] + Math.sin(age * 3 + i) * 16, y, 16 + age * 3, 22 + age * 4, WHITE)); ctx.restore(); } }
      }
      winterLiveWeather(ctx, S);
    },
  },
  // 24 -------- a string of lights between snowy trees
  {
    bg: WINTER, target: curve([[128, 565], [238, 634], [360, 654], [482, 632], [592, 565]]), notes: [659, 784, 988, 1319, 1568],
    back(ctx) { snowGround(ctx); pineTree(ctx, 112, 940, 1.18); pineTree(ctx, 608, 940, 1.18); pineTree(ctx, 360, 955, 0.7); },
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      if (line) {
        sticker(() => S.part(ctx, 9, NAVY));
        sticker(() => { const cs = [CORAL, SUNNY, SKY, VIOLET, MINT, ORANGE, CORAL]; for (let i = 0; i < 7; i++) { const p = pointAt(line, (i + 0.5) / 7), glow = w >= 0 ? 1 + Math.sin(w * 8 + i) * 0.16 : 1; stick(ctx, [p, [p[0], p[1] + 20]], 5, NAVY); blob(ctx, p[0], p[1] + 29, 13 * glow, 17 * glow, cs[i]); } });
      }
      winterLiveWeather(ctx, S);
    },
  },
  // 25 -------- a frozen pond line for a skating duck
  {
    bg: WINTER, target: curve([[160, 822], [260, 792], [390, 806], [535, 770]]), notes: [587, 740, 880, 1175, 1568],
    back(ctx) {
      snowGround(ctx);
      ctx.fillStyle = '#8DE1F3'; ctx.beginPath(); ctx.ellipse(355, 910, 270, 155, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = WHITE; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(355, 910, 270, 155, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.58)'; for (const [x, y, r] of [[210, 890, 28], [430, 960, 36], [535, 865, 22]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.35, -0.15, 0, 7); ctx.fill(); }
    },
    live(ctx, S) {
      const w = S.won, line = S.lines[0]; if (line) sticker(() => S.part(ctx, 20, WHITE));
      let p = w >= 0 ? [160, 822] : [84, 1045], rot = 0; // waits clear of the start dot
      if (w >= 0 && line) { const k = ease((w - 0.2) / 2.2); p = pointAt(line, k); const q = pointAt(line, Math.min(1, k + 0.03)); rot = Math.atan2(q[1] - p[1], q[0] - p[0]); }
      chick(ctx, p[0], p[1] - 12, SUNNY, 1, w >= 0 ? 'happy' : S.mood, S.t, null, rot * 0.22);
      if (w > 1.5) { ctx.fillStyle = WHITE; for (let i = 0; i < 4; i++) { const q = pointAt(line || target, (w * 0.18 + i / 4) % 1); blob(ctx, q[0], q[1] + 15, 5, 5, WHITE); } }
      winterLiveWeather(ctx, S);
    },
  },

  // ======== chapter 6: Under the Sea ========
  // 26 -------- sea grass for the little fish to play in: one wavy line upwards
  {
    bg: SEA, target: curve([[360, 940], [318, 850], [402, 760], [318, 670], [360, 580]]), notes: [587, 698, 880, 1175],
    cues: [[0.4, 900, 0.08, 'sine', 600], [0.6, 1100, 0.08, 'sine', 600], [0.8, 1300, 0.08, 'sine', 600], [1.8, 1568, 0.3, 'triangle', 0]],
    back: (ctx) => reef(ctx),
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      if (line) {
        ctx.save(); swayAt(ctx, line[0][0], line[0][1], Math.sin(S.t * 1.8) * (w >= 0 ? 0.12 : 0.04));
        sticker(() => S.part(ctx, 30, SEAWEED));
        if (w > 0.2) sticker(() => { for (let i = 1; i < 4; i++) { const p = pointAt(line, i / 4), k = ease((w - 0.2 - i * 0.15) / 0.4); if (k > 0) blob(ctx, p[0] + (i % 2 ? 22 : -22), p[1], 22 * k, 10 * k, '#36C995', i % 2 ? -0.5 : 0.5); } });
        ctx.restore();
      }
      // two little fish wait nervously, then play round the player's sea grass
      if (w >= 0 && line) {
        const k = ease(w / 0.8), [cx] = centroid(line), cy = 740;
        for (let j = 0; j < 2; j++) {
          const a = S.t * 1.6 + j * Math.PI, fx = cx + Math.cos(a) * 130 * k + (1 - k) * (j ? 560 - cx : 160 - cx), fy = cy + Math.sin(a * 2) * 70 * k + (1 - k) * 60;
          fish(ctx, fx, fy, -Math.sin(a) >= 0 ? 1 : -1, j ? SUNNY : ORANGE, S.t + j, 'happy', 0.9);
        }
        if (w > 0.9) S.once('kelp', () => S.burst(line[line.length - 1][0], line[line.length - 1][1], 30));
      } else {
        fish(ctx, 160 + Math.sin(S.t * 1.3) * 14, 800, 1, ORANGE, S.t, S.mood, 0.9);
        fish(ctx, 560 - Math.sin(S.t * 1.1) * 14, 860, -1, SUNNY, S.t + 1, w >= 0 ? 'happy' : 'wait', 0.9);
      }
      seaBubbles(ctx, S);
    },
  },
  // 27 -------- a bubble for the crab, who wants to see the top: one closed round shape
  {
    bg: SEA, closed: true, target: circle(360, 720, 118), notes: [523, 659, 784, 1047],
    cues: [[0.5, 300, 1.6, 'sine', 700], [2.6, 1319, 0.25, 'triangle', 0]],
    back(ctx) { reef(ctx); sticker(() => box(ctx, 250, 830, 220, 150, 40, ROCK)); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(330, 870, 40, 14, 0, 0, 7); ctx.fill(); },
    live(ctx, S) {
      const w = S.won, line = S.lines[0], up = w >= 0 ? ease((w - 0.5) / 1.4) * 90 + Math.sin(w * 2) * 10 : 0, sx = w >= 0 ? Math.sin((w - 0.5) * 1.3) * 150 * Math.min(1, up / 60) : 0; // floats up off the rock and drifts, below the stars
      ctx.save(); ctx.translate(sx, -up);
      crab(ctx, 360, 830, S.t, w >= 0 ? 'happy' : S.mood, w >= 0 ? 1 : 0.3);
      if (line) {
        // the player's bubble: clear, with a white rim and a shine, so the crab shows through
        const age = S.age(0), pop = age < 0.3 ? 1 + Math.sin(age / 0.3 * Math.PI) * 0.08 : 1 + Math.sin(S.t * 3) * 0.02, [cx, cy] = centroid(line), b = moved(line, cx, cy, pop);
        ctx.beginPath(); ctx.moveTo(b[0][0], b[0][1]); for (const q of b) ctx.lineTo(q[0], q[1]); ctx.closePath();
        ctx.fillStyle = 'rgba(200,240,255,0.28)'; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = age < 0.15 ? PEN : WHITE; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx - 30, cy - 30, 60, Math.PI * 1.05, Math.PI * 1.4); ctx.stroke();
      }
      ctx.restore();
      if (w > 1.6) S.once('peek', () => S.burst(360 + sx, 620 - up, 30));
      fish(ctx, w >= 0 ? 760 - ((w * 120) % 900) : 600, 470, -1, SUNNY, S.t, 'happy', 0.7);
      seaBubbles(ctx, S);
    },
  },
  // 28 -------- a path for the sea turtle: one long S-curve
  {
    bg: SEA, target: curve([[120, 830], [240, 640], [480, 800], [610, 600]]), notes: [440, 587, 740, 880, 1175],
    cues: [[0.3, 500, 1.4, 'sine', 300], [2.6, 1319, 0.12, 'triangle', 0], [2.75, 1568, 0.3, 'triangle', 0]],
    back: (ctx) => reef(ctx),
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      if (line) {
        sticker(() => S.part(ctx, 22, '#BDF0FF'));
        ctx.save(); ctx.strokeStyle = 'rgba(62,197,255,0.9)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.setLineDash([14, 26]); ctx.lineDashOffset = -S.t * 60; // the current flows along the line
        ctx.beginPath(); ctx.moveTo(line[0][0], line[0][1]); for (const q of line) ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.restore();
      }
      const at = (k) => { const p = pointAt(line, k), q = pointAt(line, Math.min(1, k + 0.03)); return [p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0])]; };
      if (w >= 0 && line) {
        const k = ease((w - 0.3) / 2.4);
        for (const [lag, sz] of [[0.8, 0.42], [0.4, 0.48]]) { const kk = ease((w - 0.3 - lag) / 2.4), [x, y, r] = at(kk); turtle(ctx, x, y - 10, kk < 1 ? r : 0, S.t + lag * 9, 'happy', sz); } // the little ones follow
        const [x, y, r] = at(k); turtle(ctx, x, y - 10, k < 1 ? r : 0, S.t, 'happy', 0.85);
        if (k >= 1) S.once('home', () => S.burst(x, y - 40, 34));
      } else {
        turtle(ctx, 96, 975 + Math.sin(S.t * 1.5) * 6, -0.2, S.t, S.mood, 0.8);
        turtle(ctx, 410, 1005 + Math.sin(S.t * 1.2) * 6, 0, S.t, 'wait', 0.42); turtle(ctx, 200, 1045 + Math.sin(S.t * 1.4) * 6, 0, S.t + 1, 'wait', 0.42);
      }
      seaBubbles(ctx, S);
    },
  },
  // 29 -------- the lantern fish in the deep: its stalk, then its light, and the dark sea lights up
  {
    bg: DEEP, dark: true, notes: [392, 523, 659, 784, 1047],
    parts: [{ target: curve([[300, 672], [300, 590], [360, 525], [446, 524]]) }, { target: circle(452, 566, 42), closed: true }],
    cues: [[0.3, 660, 1.4, 'sine', 600], [1.5, 1319, 0.2, 'triangle', 0], [1.8, 1760, 0.4, 'triangle', 0]],
    back: (ctx) => reef(ctx, true),
    live(ctx, S) {
      const w = S.won, lit = w >= 0 ? ease(w / 1.4) : 0, lamp = S.lines[1] ? centroid(S.lines[1]) : [452, 566];
      // the friends hiding in the dark; the light finds them
      const cheer = w > 1.2 ? hop(w - 1.2, 6, 18) : 0;
      jelly(ctx, 600, 480 - cheer, S.t, BLUSH); jelly(ctx, 130, 520 - (w > 1.4 ? hop(w - 1.4, 6, 18) : 0), S.t + 1, '#B49BFF');
      starfish(ctx, 600, 1000, S.t); fish(ctx, 150, 980 - cheer, 1, SUNNY, S.t, 'happy', 0.7);
      // the dark: a shade with a hole that grows from the lamp
      const r = 40 + lit * 1100;
      const dk = ctx.createRadialGradient(lamp[0], lamp[1], r * 0.35, lamp[0], lamp[1], r);
      const shade = 0.62 * (1 - lit); S.shade = shade; // the game shades the screen past the scene to match
      dk.addColorStop(0, 'rgba(31,42,107,0)'); dk.addColorStop(1, `rgba(31,42,107,${shade})`);
      ctx.fillStyle = S.lines[1] ? dk : `rgba(31,42,107,${shade})`; ctx.fillRect(-20, -20, 760, 1320);
      lanternFish(ctx, 250, 770, S.t, S.mood, S.look);
      if (S.lines[0]) sticker(() => S.part(ctx, 12, '#5A2FE0', 0));
      if (S.lines[1]) { lampGlow(ctx, lamp[0], lamp[1], 42, lit + Math.sin(S.t * 4) * 0.15); sticker(() => S.part(ctx, 0, SUNNY, 1)); }
      if (w > 1.3) S.once('lit', () => S.burst(lamp[0], lamp[1], 40));
      seaBubbles(ctx, S);
    },
  },
  // 30 -------- the whale wakes: a smile, then its spout, and the whole reef cheers
  {
    bg: SEA, notes: [523, 659, 784, 1047, 1319],
    parts: [{ target: curve([[314, 856], [350, 890], [412, 890], [450, 856]]) }, { target: [[380, 714], [380, 540]] }],
    cues: [[0.2, 400, 1.2, 'sine', 900], [1.2, 1047, 0.15, 'triangle', 0], [1.4, 1319, 0.15, 'triangle', 0], [1.6, 1568, 0.3, 'triangle', 0], [2.4, 2093, 0.4, 'triangle', 0]],
    back: (ctx) => reef(ctx),
    live(ctx, S) {
      const w = S.won, smile = S.lines[0], spout = S.lines[1], bob = w >= 0 ? Math.sin(w * 3) * 10 : Math.sin(S.t * 1.2) * 5;
      whale(ctx, S, !!smile, bob);
      if (!smile) snooze(ctx, 500, 700, S.t);
      ctx.save(); ctx.translate(0, bob);
      if (smile) sticker(() => S.part(ctx, 14, NAVY, 0));
      if (spout) {
        const top = spout.reduce((a, p) => (p[1] < a[1] ? p : a));
        sticker(() => S.part(ctx, 30, SKY, 1));
        if (w >= 0) sticker(() => { for (let i = 0; i < 14; i++) { const p = (w * 0.9 + i / 14) % 1, vx = ((i % 7) - 3) * 60; blob(ctx, top[0] + vx * p * 1.4, top[1] - 160 * p + 420 * p * p, 11 - p * 4, 14 - p * 5, SKY); } });
      }
      ctx.restore();
      // friends gather and cheer once the fountain is up
      const k = w >= 0 ? ease((w - 0.6) / 1.2) : 0, j = (d) => (w > 1.6 + d ? hop(w - 1.6 - d, 7, 26) : 0);
      fish(ctx, -60 + k * 200, 600 - j(0), 1, ORANGE, S.t, 'happy', 0.75);
      fish(ctx, 780 - k * 190, 640 - j(0.1), -1, SUNNY, S.t + 1, 'happy', 0.7);
      crab(ctx, 610, 1050 - j(0.2), S.t, w >= 0 ? 'happy' : 'wait', w > 1.6 ? 1 : 0.2);
      turtle(ctx, 90, 1030 - j(0.3), -0.1, S.t, w >= 0 ? 'happy' : 'wait', 0.5);
      if (w > 0.5) S.once('spout1', () => S.burst(380, 540, 40));
      if (w > 1.6) S.once('spout2', () => S.burst(380, 640, 50));
      seaBubbles(ctx, S);
    },
  },
  // ======== chapter 7: Starry Night ========
  // 31 -------- a tent for the sleepy bunny: one pointed roof line
  {
    bg: NIGHT, dark: true, target: [[220, 880], [360, 640], [500, 880]], notes: [523, 659, 784, 1047],
    cues: [[0.3, 700, 0.12, 'sine', 300], [0.7, 800, 0.12, 'sine', 300], [1.1, 900, 0.12, 'sine', 300], [1.8, 1568, 0.4, 'triangle', 0]],
    back(ctx) { camp(ctx); campTree(ctx, 90, 900, 260); },
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      nightLife(ctx, S);
      if (line) {
        const [cx, cy] = centroid(line), base = Math.max(...line.map((q) => q[1]));
        sticker(() => { shape(ctx, line, TENT); });
        ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.moveTo(line[0][0], line[0][1]); for (const q of line) ctx.lineTo(q[0] + (cx - q[0]) * 0.55, q[1] + (base - q[1]) * 0.1); ctx.fill(); // a lighter middle panel
        const open = w >= 0 ? ease(w / 0.5) : 0;
        ctx.fillStyle = '#7A2E10'; ctx.beginPath(); ctx.moveTo(cx - 52 * open - 4, base); ctx.lineTo(cx, cy - 10); ctx.lineTo(cx + 52 * open + 4, base); ctx.fill(); // the door opens
        if (w > 1.2) glow(ctx, cx, base - 50, 150, '255,214,120', 0.55 * ease((w - 1.2) / 0.6) + Math.sin(S.t * 5) * 0.04); // the lantern inside
        sticker(() => S.part(ctx, 18, '#D9690A'));
      }
      // the sleepy bunny hops in and peeks out of the door, waving an ear
      if (w >= 0 && line) {
        const [cx] = centroid(line), base = Math.max(...line.map((q) => q[1])), k = ease(w / 1.2), x = 600 + (cx - 600) * k;
        bunny(ctx, x, base + 8 - hop(w, 9, 30) * (1 - k), S.t, 'happy', 0.75 - 0.15 * k, -1, w > 1.4 ? Math.sin(w * 8) * 0.3 : 0);
        if (w > 1.2) S.once('lamp', () => S.burst(cx, base - 120, 30));
      } else { bunny(ctx, 600, 900, S.t, S.mood === 'sad' ? 'sad' : 'wait', 0.75, -1); snooze(ctx, 620, 780, S.t); }
    },
  },
  // 32 -------- a flame for the campfire: one closed teardrop
  {
    bg: NIGHT, dark: true, closed: true, target: flameShape(360, 860, 170, 230), notes: [440, 554, 659, 880],
    cues: [[0.2, 200, 1.4, 'sawtooth', 120], [1.4, 1175, 0.2, 'triangle', 0], [1.7, 1568, 0.3, 'triangle', 0]],
    back(ctx) { camp(ctx); sticker(() => { stick(ctx, [[280, 900], [440, 860]], 28, BARK); stick(ctx, [[280, 860], [440, 900]], 28, '#B4744A'); }); },
    live(ctx, S) {
      const w = S.won, line = S.lines[0], warm = w >= 0 ? ease(w / 1) : 0;
      nightLife(ctx, S);
      if (line) {
        const [cx, cy] = centroid(line), base = Math.max(...line.map((q) => q[1])), fl = 1 + Math.sin(S.t * 13) * 0.04 + Math.sin(S.t * 7) * 0.03;
        glow(ctx, cx, cy + 40, 250 + warm * 90, '255,170,80', 0.35 + warm * 0.35); // fades out before the scene's edges (tablets show past them)
        ctx.save(); ctx.translate(cx, base); ctx.scale(2 - fl, fl); ctx.translate(-cx, -base);
        sticker(() => S.part(ctx, 0, ORANGE)); sticker(() => shape(ctx, line, ORANGE));
        shape(ctx, moved(line, cx, base, 0.6), SUNNY); shape(ctx, moved(line, cx, base, 0.3), '#FFF6D0');
        ctx.restore();
        if (w >= 0) for (let i = 0; i < 6; i++) { const p = (w * 0.7 + i / 6) % 1; glow(ctx, cx + Math.sin(i * 2.3 + w * 3) * 50 * p, base - 200 - p * 260, 10, '255,210,90', 0.9 * (1 - p)); } // sparks rise
      }
      // friends warm up by the fire; the bear toasts a marshmallow
      const shiver = w >= 0 ? 0 : Math.sin(S.t * 40) * 2, mood = w >= 0 ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait';
      bear(ctx, 150 + shiver, 910, S.t, mood, 0.9, 0.5);
      const toast = w >= 0 ? ease((w - 0.4) / 1.6) : 0, mx = 262, my = 760;
      sticker(() => { stick(ctx, [[196, 830], [mx, my]], 7, BARK); blob(ctx, mx + 10, my - 8, 20, 16, toast > 0.5 ? '#E9B07A' : WHITE); });
      bunny(ctx, 570 - shiver, 910, S.t, mood, 0.8, -1);
      if (w > 1.6) S.once('toast', () => S.burst(mx + 10, my - 20, 24));
    },
  },
  // 33 -------- the moon wakes the owl: one closed round shape
  {
    bg: NIGHT, dark: true, closed: true, target: circle(480, 650, 82), notes: [392, 494, 587, 784],
    cues: [[0.8, 440, 0.25, 'sine', -60], [1.2, 392, 0.35, 'sine', -60], [2.2, 1319, 0.3, 'triangle', 0]],
    back(ctx) { camp(ctx); sticker(() => { box(ctx, 120, 560, 40, 346, 12, BARK); stick(ctx, [[150, 760], [330, 730]], 26, BARK); blob(ctx, 110, 618, 92, 70, '#1F9E6E'); blob(ctx, 60, 660, 52, 40, '#1F9E6E'); blob(ctx, 168, 652, 56, 42, '#27B07B'); }); }, // crown kept below the picture count
    live(ctx, S) {
      const w = S.won, line = S.lines[0], lit = w >= 0 ? ease(w / 0.8) : 0;
      nightLife(ctx, S, lit);
      if (line) {
        const [cx, cy] = centroid(line);
        glow(ctx, cx, cy, 150 + lit * 80, '255,246,200', 0.2 + lit * 0.35); // fades out before the right edge
        sticker(() => shape(ctx, line, '#FFF3B0')); sticker(() => S.part(ctx, 0, '#FFF3B0'));
        ctx.fillStyle = 'rgba(232,201,120,0.6)'; for (const [a, b, c] of [[-26, -18, 16], [22, 24, 11], [30, -30, 8]]) { ctx.beginPath(); ctx.arc(cx + a, cy + b, c, 0, 7); ctx.fill(); }
        if (w >= 0) face(ctx, cx, cy - 4, 46, 'happy', S.t, null);
      }
      // the owl wakes, hoots twice and flies a loop round the new moon, then lands again
      const fly = w >= 0 ? clamp01((w - 1.2) / 1.6) : 0, a = fly * Math.PI * 2, home = [260, 742];
      const ox = fly > 0 && fly < 1 ? 480 + Math.cos(a + Math.PI) * 150 * Math.sin(fly * Math.PI) + (home[0] - 330) * (1 - Math.sin(fly * Math.PI)) : home[0];
      const oy = fly > 0 && fly < 1 ? home[1] + (720 - home[1]) * Math.sin(fly * Math.PI) + Math.sin(a) * 50 * Math.sin(fly * Math.PI) : home[1]; // stays below the stars and the picture count
      owl(ctx, ox, oy, S.t, w >= 0.6, fly > 0 && fly < 1 ? Math.sin(S.t * 18) * 0.5 : w >= 0.6 && w < 1.2 ? Math.sin(w * 20) * 0.2 : 0);
      if (w < 0.6) snooze(ctx, 300, 640, S.t);
      bunny(ctx, 600, 980, S.t, w >= 0 ? 'happy' : 'wait', 0.6, -1, w > 1 ? Math.sin(w * 8) * 0.3 : 0);
      if (w > 0.5) S.once('moon', () => S.burst(480, 650, 34));
    },
  },
  // 34 -------- a hammock for the bear, then a shooting star to wish on
  {
    bg: NIGHT, dark: true, notes: [523, 659, 784, 988, 1175],
    parts: [{ target: curve([[180, 720], [270, 830], [450, 830], [540, 720]]) }, { target: [[440, 560], [290, 630]] }],
    cues: [[0.1, 1760, 0.9, 'sine', -900], [1.0, 1319, 0.2, 'triangle', 0], [1.3, 1568, 0.2, 'triangle', 0], [1.6, 2093, 0.4, 'triangle', 0]],
    back(ctx) { camp(ctx); campTree(ctx, 140, 900, 260); campTree(ctx, 580, 900, 260); },
    live(ctx, S) {
      const w = S.won, net = S.lines[0], streak = S.lines[1];
      nightLife(ctx, S, w >= 0 ? 0.5 : 0);
      const sw = net ? Math.sin(S.t * 1.6) * 0.04 : 0;
      if (net) {
        const low = net.reduce((a, p) => (p[1] > a[1] ? p : a)), lie = ease(S.age(0) / 0.9);
        ctx.save(); ctx.translate(360, 700); ctx.rotate(sw); ctx.translate(-360, -700);
        bear(ctx, 660 + (low[0] - 660) * lie, 900 + (low[1] + 10 - 900) * lie - hop(S.age(0), 6, 60) * (1 - lie), S.t, 'happy', 0.8 - 0.1 * lie, streak && w >= 0 ? 1 : 0);
        sticker(() => S.part(ctx, 22, CORAL, 0));
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4; ctx.beginPath(); for (const q of offsetPath(net, -8)) ctx.lineTo(q[0], q[1]); ctx.stroke();
        ctx.restore();
      } else bear(ctx, 660, 900, S.t, S.mood === 'sad' ? 'sad' : 'wait', 0.8);
      if (streak) {
        sticker(() => S.part(ctx, 10, '#FFF3B0', 1));
        const p = w >= 0 ? (w * 0.6) % 1 : 1, hd = pointAt(streak, p);
        glow(ctx, hd[0], hd[1], 60, '255,246,200', 0.8);
        sticker(() => star(ctx, hd[0], hd[1], 26, SUNNY, S.t * 3));
        if (w > 0.8) sticker(() => heart(ctx, 600, 640 - (w - 0.8) * 40 % 120, 18, CORAL));
      }
      if (w > 0.3) S.once('wish', () => S.burst(streak ? streak[streak.length - 1][0] : 360, streak ? streak[streak.length - 1][1] : 650, 40));
    },
  },
  // 35 -------- join the stars into a dog, then give it a tail: the sky dog runs and the camp cheers
  {
    bg: NIGHT, dark: true, ownGlow: true, notes: [523, 659, 784, 1047, 1319],
    parts: [{ target: [[230, 720], [330, 690], [440, 700], [520, 630], [590, 660]] }, { target: curve([[230, 720], [180, 670], [190, 600]]) }],
    cues: [[0.2, 880, 0.12, 'triangle', 0], [0.35, 1047, 0.12, 'triangle', 0], [0.5, 1319, 0.12, 'triangle', 0], [0.65, 1568, 0.12, 'triangle', 0], [1.4, 2093, 0.5, 'triangle', 0]],
    back: (ctx) => camp(ctx),
    live(ctx, S) {
      const w = S.won, body = S.lines[0], tail = S.lines[1], run = w >= 0 ? ease(w / 0.6) : 0, bob = w >= 0 ? -hop(w, 7, 24) : 0;
      nightLife(ctx, S, run);
      ctx.save(); ctx.translate(0, bob);
      if (body) {
        glow(ctx, 410, 680, 220, '200,210,255', 0.25 + run * 0.3);
        // legs, an ear and a nose appear once the dog wakes; the legs run in place
        if (w >= 0) {
          const leg = Math.sin(w * 14) * 18 * run;
          ctx.strokeStyle = 'rgba(255,246,200,0.9)'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath();
          for (const [k, d] of [[0.05, 1], [0.25, -1], [0.55, 1], [0.7, -1]]) { const p = pointAt(body, k); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + leg * d, p[1] + 80 * run); }
          const hd = pointAt(body, 0.82); ctx.moveTo(hd[0], hd[1]); ctx.lineTo(hd[0] - 10, hd[1] - 60 * run); ctx.lineTo(hd[0] + 22, hd[1] - 20 * run); ctx.stroke();
        }
        sticker(() => S.part(ctx, 12, '#FFF3B0', 0));
      }
      if (tail) {
        ctx.save(); swayAt(ctx, tail[0][0], tail[0][1], w >= 0 ? Math.sin(w * 16) * 0.5 : 0);
        sticker(() => S.part(ctx, 12, '#FFF3B0', 1)); ctx.restore();
      }
      const pts = [[230, 720], [330, 690], [440, 700], [520, 630], [590, 660], [190, 600]]; // the stars to join, bright on the dark sky
      // each star glows until they are joined; then the dog's own glow lights them all
      for (const [i, [x, y]] of pts.entries()) { if (w < 0) glow(ctx, x, y, 44, '255,246,200', 0.6 + 0.2 * Math.sin(S.t * 3 + i)); sticker(() => star(ctx, x, y, 22, SUNNY, Math.sin(S.t + i) * 0.2)); }
      if (w >= 0) face(ctx, 560, 645, 34, 'happy', S.t, null);
      ctx.restore();
      // the camp below cheers the sky dog
      const j = (d) => (w > 0.6 + d ? hop(w - 0.6 - d, 7, 26) : 0), mood = w >= 0 ? 'happy' : 'wait';
      bunny(ctx, 130, 960 - j(0), S.t, mood, 0.65, 1, w > 0.8 ? Math.sin(w * 8) * 0.3 : 0);
      bear(ctx, 590, 960 - j(0.15), S.t, mood, 0.7, w >= 0 ? 1 : 0.3);
      owl(ctx, 360, 1000 - j(0.3), S.t, true, w > 0.6 ? Math.sin(w * 18) * 0.3 : 0);
      if (w > 0.6) S.once('dog', () => S.burst(410, 640, 50));
    },
  },
  // 36 -------- a mud puddle for the pig: one closed flat shape on the ground
  {
    bg: FARM_SKY, closed: true, target: oval(330, 912, 140, 36), notes: [392, 494, 587, 784],
    cues: [[0.6, 160, 0.3, 'sine', -60], [0.9, 120, 0.4, 'sine', -40], [1.6, 988, 0.15, 'triangle', 0], [1.8, 1319, 0.3, 'triangle', 0]],
    back: (ctx) => farm(ctx),
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      farmLife(ctx, S);
      if (line) { sticker(() => shape(ctx, line, MUD)); sticker(() => S.part(ctx, 0, MUD)); ctx.fillStyle = 'rgba(255,255,255,0.25)'; const [cx, cy] = centroid(line); ctx.beginPath(); ctx.ellipse(cx - 40, cy - 6, 40, 8, 0, 0, 7); ctx.fill(); }
      // the pig trots over, jumps in, splashes and rolls happily
      const go = w >= 0 ? ease(w / 0.7) : 0, jump = w >= 0.7 && w < 1.1 ? Math.sin((w - 0.7) / 0.4 * Math.PI) * 90 : 0, roll = w >= 1.1 ? Math.sin(w * 6) * 0.15 : 0;
      const [px, py] = line ? centroid(line) : [330, 912], x = 610 + (px - 610) * go, y = (w >= 0 ? 912 + (py + 10 - 912) * go : 912) - jump - (w < 0 ? hop(S.t, 2, 6) : 0);
      ctx.save(); ctx.translate(x, y); ctx.rotate(roll); ctx.translate(-x, -y);
      pig(ctx, x, y, S.t, w >= 0 ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait', 0.9, -1, w >= 1.1 ? ease((w - 1.1) / 0.6) : 0);
      ctx.restore();
      if (w > 1.05) S.once('splash', () => { S.burst(px - 80, py - 20, 18); S.burst(px + 80, py - 20, 18); });
      chick(ctx, 120, 900 - (w > 1.2 ? hop(w - 1.2, 8, 22) : 0), SUNNY, 1, w >= 0 ? 'happy' : 'wait', S.t + 0.7, null, w < 0 ? Math.sin(S.t * 1.7) * 0.04 : 0);
    },
  },
  // 37 -------- a carrot for the hungry bunny: one closed pointed shape
  {
    bg: FARM_SKY, closed: true, target: carrotShape(330, 930), notes: [523, 659, 784, 1047],
    cues: [[0.9, 1600, 0.05, 'square', 0], [1.15, 1500, 0.05, 'square', 0], [1.4, 1700, 0.05, 'square', 0], [2.0, 1319, 0.4, 'triangle', 0]],
    back: (ctx) => farm(ctx, true, [110, 600], [470, 580]),
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      farmLife(ctx, S);
      // bites come off the top of the carrot the player drew
      const bites = w >= 0.8 ? Math.min(3, Math.floor((w - 0.8) / 0.25) + 1) : 0;
      if (line) {
        const top = Math.min(...line.map((q) => q[1])), [cx] = centroid(line);
        ctx.save(); if (bites) { ctx.beginPath(); ctx.rect(0, top + bites * 34, 720, 1280); ctx.clip(); }
        sticker(() => shape(ctx, line, CARROT)); sticker(() => S.part(ctx, 0, CARROT));
        ctx.strokeStyle = '#D9690A'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (const d of [60, 100, 140]) { ctx.beginPath(); ctx.moveTo(cx - 22, top + d); ctx.lineTo(cx + 4, top + d + 6); ctx.stroke(); }
        ctx.restore();
        if (!bites) sticker(() => { for (const a of [-0.5, 0, 0.5]) stick(ctx, [[cx, top + 4], [cx + Math.sin(a) * 50, top - 60 + Math.abs(a) * 20]], 12, GRASS); });
      }
      const go = w >= 0 ? ease(w / 0.7) : 0, chew = bites ? Math.sin(w * 30) * 3 : 0;
      bunny(ctx, 560 - 120 * go, 930 - (w < 0 ? hop(S.t, 2.4, 10) : 0) + chew, S.t, w >= 0 ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait', 0.85, -1, w > 1.8 ? Math.sin(w * 8) * 0.3 : 0);
      pig(ctx, 140, 930, S.t, w >= 0 ? 'happy' : 'wait', 0.7, 1);
      if (w > 1.7) S.once('crunch', () => S.burst(400, 760, 30));
    },
  },
  // 38 -------- sails for the windmill: one line through the hub, and the wind wakes up
  {
    bg: FARM_SKY, target: [[250, 590], [470, 810]], notes: [587, 740, 880, 1175],
    cues: [[0.3, 300, 1.6, 'sawtooth', 500], [1.6, 1175, 0.2, 'triangle', 0], [1.9, 1568, 0.3, 'triangle', 0]],
    back(ctx) { farm(ctx, false, [620, 600], [70, 585]); windmill(ctx); },
    live(ctx, S) {
      const w = S.won, line = S.lines[0], spin = w >= 0 ? (w * w * 0.8 + w * 2) : 0;
      farmLife(ctx, S);
      if (line) {
        const [cx, cy] = centroid(line);
        for (const extra of w >= 0 ? [0, Math.PI / 2] : [0]) {
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(spin + extra); ctx.translate(-cx, -cy);
          sticker(() => S.part(ctx, 26, extra ? CORAL : ORANGE)); ctx.restore();
        }
        sticker(() => blob(ctx, cx, cy, 20, 20, SUNNY));
      }
      // the wind: streaks blow past and the chicks' feathers ruffle
      if (w > 0.5) for (let i = 0; i < 3; i++) { const p = (w * 0.8 + i / 3) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - p)})`; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(40 + p * 640, 640 + i * 90); ctx.lineTo(120 + p * 640, 640 + i * 90); ctx.stroke(); }
      const j = (d) => (w > 1 + d ? hop(w - 1 - d, 8, 24) : 0), mood = w >= 0 ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait';
      chick(ctx, 140, 940 - j(0), SUNNY, 1, mood, S.t, S.look, w > 0.5 && w < 1 ? -0.15 : 0);
      chick(ctx, 590, 940 - j(0.2), VIOLET, -1, mood, S.t + 1.1, S.look, w > 0.5 && w < 1 ? 0.15 : 0);
      if (w > 1) S.once('wind', () => S.burst(360, 700, 30));
    },
  },
  // 39 -------- a nest, then an egg: the egg wobbles, cracks and a baby chick says hello
  {
    bg: FARM_SKY, notes: [523, 659, 784, 988, 1175],
    parts: [{ target: curve([[240, 860], [290, 940], [430, 940], [480, 860]]) }, { target: oval(360, 850, 46, 58), closed: true }],
    cues: [[0.4, 900, 0.05, 'square', 0], [0.7, 950, 0.05, 'square', 0], [1.0, 1000, 0.05, 'square', 0], [1.3, 1400, 0.12, 'triangle', 600], [1.6, 1600, 0.12, 'triangle', 600]],
    back: (ctx) => farm(ctx),
    live(ctx, S) {
      const w = S.won, nest = S.lines[0], egg = S.lines[1], hatch = w >= 1.2 ? ease((w - 1.2) / 0.6) : 0;
      farmLife(ctx, S);
      const mood = w >= 0 ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait';
      bunny(ctx, 120, 960, S.t, mood, 0.7, 1, w > 1.6 ? Math.sin(w * 8) * 0.3 : 0);
      pig(ctx, 600, 960, S.t, mood, 0.65, -1);
      if (egg) {
        const [cx, cy] = centroid(egg), bot = Math.max(...egg.map((q) => q[1])), wob = w >= 0 && w < 1.2 ? Math.sin(w * 26) * 0.12 * Math.min(1, w * 2) : 0;
        if (hatch > 0) chick(ctx, cx, bot - 4 - hatch * 50, SUNNY, 1, 'happy', S.t, null, 0); // the chick rises out of the shell
        for (const half of hatch > 0 ? [-1, 1] : [0]) {
          ctx.save(); ctx.translate(cx, bot); ctx.rotate(wob); ctx.translate(-cx, -bot);
          if (half) { ctx.beginPath(); if (half < 0) ctx.rect(0, cy, 720, 600); else ctx.rect(0, 0, 720, cy); ctx.clip(); }
          if (half > 0) { ctx.translate(cx, cy); ctx.rotate(-hatch * 0.9); ctx.translate(-cx - hatch * 60, -cy - hatch * 120); }
          sticker(() => shape(ctx, egg, '#FFF6E0')); sticker(() => S.part(ctx, 0, '#FFF6E0', 1));
          if (w >= 0.9 && !half) { ctx.strokeStyle = NAVY; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 30, cy); ctx.lineTo(cx - 12, cy - 12); ctx.lineTo(cx + 4, cy + 4); ctx.lineTo(cx + 20, cy - 10); ctx.stroke(); }
          ctx.restore();
        }
      }
      if (nest) { sticker(() => S.part(ctx, 22, '#C9873F', 0)); ctx.strokeStyle = '#FFCF5C'; ctx.lineWidth = 4; ctx.beginPath(); for (const q of offsetPath(nest, -6)) ctx.lineTo(q[0], q[1]); ctx.stroke(); }
      if (w > 1.3) S.once('hatch', () => S.burst(360, 780, 40));
    },
  },
  // 40 -------- a rope for a swing, then its seat: the pig swings high and the whole farm cheers
  {
    bg: FARM_SKY, notes: [523, 659, 784, 1047, 1319],
    parts: [{ target: [[470, 636], [470, 850]] }, { target: [[410, 860], [530, 860]] }],
    cues: [[0.3, 600, 0.3, 'sine', 300], [1.1, 600, 0.3, 'sine', 300], [1.9, 2093, 0.5, 'triangle', 0]],
    back(ctx) { farm(ctx, false, [630, 590], null); swingTree(ctx); },
    live(ctx, S) {
      const w = S.won, rope = S.lines[0], seat = S.lines[1], sw = w >= 0 ? Math.sin(w * 3.2) * 0.45 * Math.min(1, w) : 0;
      farmLife(ctx, S);
      const top = rope ? rope[0][1] < rope[rope.length - 1][1] ? rope[0] : rope[rope.length - 1] : [470, 636];
      ctx.save(); ctx.translate(top[0], top[1]); ctx.rotate(sw); ctx.translate(-top[0], -top[1]);
      if (rope) sticker(() => S.part(ctx, 10, '#C9873F', 0));
      if (seat && rope) {
        // a second rope from the same knot to the far end of the board, so the seat hangs in a V
        const bot = rope[0][1] < rope[rope.length - 1][1] ? rope[rope.length - 1] : rope[0];
        const far = Math.abs(seat[0][0] - bot[0]) > Math.abs(seat[seat.length - 1][0] - bot[0]) ? seat[0] : seat[seat.length - 1];
        sticker(() => stick(ctx, [top, far], 10, '#C9873F'));
      }
      if (seat) {
        const [sx, sy] = centroid(seat), on = w >= 0 ? ease(w / 0.5) : 0;
        pig(ctx, 640 + (sx - 640) * on, 930 + (sy + 14 - 930) * on - (on < 1 ? hop(on, 3, 80) : 0), S.t, 'happy', 0.6, -1); // feet just over the board's edge: it sits on it
        sticker(() => S.part(ctx, 20, ORANGE, 1));
      }
      ctx.restore();
      if (!seat) pig(ctx, 640, 930, S.t, S.mood === 'sad' ? 'sad' : 'wait', 0.6, -1);
      const j = (d) => (w > 0.8 + d ? hop(w - 0.8 - d, 7, 26) : 0), mood = w >= 0 ? 'happy' : 'wait';
      chick(ctx, 260, 960 - j(0), SUNNY, 1, mood, S.t, null, 0);
      bunny(ctx, 120, 990 - j(0.15), S.t, mood, 0.6, 1, w > 0.8 ? Math.sin(w * 8) * 0.3 : 0);
      if (w > 1.2) for (let i = 0; i < 3; i++) { const a = (w - 1.2 - i * 0.3); if (a > 0 && a < 1.4) { ctx.save(); ctx.globalAlpha = 1 - a / 1.4; sticker(() => heart(ctx, 600 + Math.sin(a * 5 + i) * 16, 780 - a * 140, 14 + i * 3, CORAL)); ctx.restore(); } }
      if (w > 0.6) S.once('swing', () => S.burst(470, 760, 50));
    },
  },
  // ======== chapter 9: Rescue Friends ========
  // 41 -------- a ladder for the kitten stuck on a branch: one sloping line, and she climbs down to her friend
  {
    bg: RESCUE_SKY, target: [[300, 890], [410, 660]], notes: [523, 659, 784, 1047],
    cues: [[0.4, 1200, 0.05, 'triangle', 0], [0.7, 1100, 0.05, 'triangle', 0], [1.0, 1000, 0.05, 'triangle', 0], [1.3, 900, 0.05, 'triangle', 0], [2.0, 1319, 0.4, 'triangle', 0]],
    back(ctx) { rescue(ctx, [110, 640]); rescueTree(ctx); },
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      if (line) {
        const down = line[0][1] < line[line.length - 1][1] ? line : line.slice().reverse();
        sticker(() => { stick(ctx, offsetPath(down, 16), 9, '#C9873F'); stick(ctx, offsetPath(down, -16), 9, '#C9873F'); });
        ctx.strokeStyle = '#C9873F'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        const pts = resample(down, 38);
        for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, q = pts[i]; ctx.beginPath(); ctx.moveTo(q[0] + dy / L * 16, q[1] - dx / L * 16); ctx.lineTo(q[0] - dy / L * 16, q[1] + dx / L * 16); ctx.stroke(); }
      }
      // the kitten shivers on the branch, then climbs down the player's ladder and runs to the puppy
      let x = 450, y = 630, mood = S.mood === 'sad' ? 'sad' : 'wait';
      if (w < 0) x += Math.sin(S.t * 28) * 1.5;
      else {
        const down = line[0][1] < line[line.length - 1][1] ? line : line.slice().reverse(), road = [[450, 630], ...down, [230, 896]], k = ease((w - 0.3) / 1.6), p = pointAt(road, k);
        x = p[0]; y = p[1] - (k > 0.9 ? hop(w, 8, 16) : 0); mood = k < 1 ? 'draw' : 'happy';
      }
      kitten(ctx, x, y, S.t, mood, 0.72, -1, w > 1.9 ? 1 : 0);
      puppy(ctx, 110, 896 - (w > 1.9 ? hop(w - 1.9, 8, 24) : 0), S.t + 0.6, w > 1.9 ? 'happy' : 'wait', 0.78, 1, 0, w > 1.9 ? 1 : 0.2);
      hearts(ctx, w, 2.0, 180, 770);
      if (w > 1.95) S.once('safe', () => S.burst(200, 800, 40));
    },
  },
  // 42 -------- a bowl for the hungry kitten: one cupped line, milk fills it and she laps it up
  {
    bg: RESCUE_SKY, target: curve([[270, 830], [292, 912], [428, 912], [450, 830]]), notes: [392, 523, 659, 880],
    cues: [[0.3, 700, 0.6, 'sine', 300], [1.3, 1500, 0.04, 'sine', 0], [1.55, 1500, 0.04, 'sine', 0], [1.8, 1500, 0.04, 'sine', 0], [2.3, 1319, 0.3, 'triangle', 0]],
    back: (ctx) => rescue(ctx),
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      const go = w >= 0 ? ease((w - 0.9) / 0.5) : 0, lap = w >= 1.3 ? Math.max(0, Math.sin((w - 1.3) * 12)) : 0;
      kitten(ctx, 620 - 120 * go, 900 - (w < 0 ? hop(S.t, 2, 4) : 0), S.t, w >= 0 ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait', 0.82, -1, w > 1.3 ? 1 : 0, lap * (w < 2.3 ? 1 : 0));
      if (line) {
        sticker(() => shape(ctx, line, '#BFE9FF'));
        const top = Math.min(...line.map((q) => q[1])), bot = Math.max(...line.map((q) => q[1])), fillK = w >= 0 ? ease((w - 0.3) / 0.6) * (1 - 0.3 * clamp01((w - 1.3) / 1.2)) : 0;
        if (fillK > 0) { ctx.save(); trace2(ctx, line); ctx.clip(); ctx.fillStyle = MILK; ctx.fillRect(0, bot - (bot - top) * fillK * 0.85, 720, 400); ctx.restore(); }
        sticker(() => S.part(ctx, 22, SKY));
      }
      if (w >= 0.3 && w < 0.9) { const a = clamp01((w - 0.3) / 0.6); ctx.save(); ctx.globalAlpha = 1 - a; ctx.fillStyle = MILK; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(360 + Math.sin(i * 2) * 10, 720 + ((w * 400 + i * 40) % 140), 8, 0, 7); ctx.fill(); } ctx.restore(); }
      puppy(ctx, 120, 900 - (w > 2.2 ? hop(w - 2.2, 8, 20) : 0), S.t + 0.4, w > 2.2 ? 'happy' : 'wait', 0.75, 1, 0, w > 2.2 ? 1 : 0.3);
      hearts(ctx, w, 2.3, 500, 770);
      if (w > 2.25) S.once('full', () => S.burst(480, 790, 36));
    },
  },
  // 43 -------- a path of lily pads across the stream: the lost duckling hops home to its mother
  {
    bg: RESCUE_SKY, target: curve([[200, 884], [280, 910], [360, 876], [440, 910], [520, 884]]), notes: [587, 740, 880, 1175],
    cues: [[0.5, 1300, 0.05, 'sine', 400], [0.75, 1400, 0.05, 'sine', 400], [1.0, 1500, 0.05, 'sine', 400], [1.25, 1600, 0.05, 'sine', 400], [1.9, 1568, 0.4, 'triangle', 0]],
    back: (ctx) => rescue(ctx, [620, 640], true),
    live(ctx, S) {
      const w = S.won, line = S.lines[0];
      if (line) {
        const pads = resample(line, 58), bob = (i) => Math.sin(S.t * 2 + i) * 3;
        sticker(() => pads.forEach((q, i) => blob(ctx, q[0], q[1] + bob(i), 28, 13, LILY)));
        ctx.strokeStyle = '#1F9E6E'; ctx.lineWidth = 4; pads.forEach((q, i) => { ctx.beginPath(); ctx.moveTo(q[0], q[1] + bob(i)); ctx.lineTo(q[0] + 20, q[1] - 5 + bob(i)); ctx.stroke(); }); // a vein on each pad
        if (w >= 0.3) sticker(() => pads.forEach((q, i) => { if (i % 2) bloom(ctx, q[0] - 8, q[1] - 6 + bob(i), 8, BLUSH); }));
      }
      let x = 140, y = 896, mood = S.mood === 'sad' ? 'sad' : 'wait', lean = 0;
      if (w >= 0) {
        const path = line[0][0] < line[line.length - 1][0] ? line : line.slice().reverse(), road = [[140, 896], ...path, [516, 896]], k = ease((w - 0.4) / 1.4), p = pointAt(road, k);
        x = p[0]; y = p[1] - (k < 1 ? hop(k, 14, 34) : hop(w, 8, 14)); mood = 'happy'; lean = k < 1 ? 0.1 : 0;
      } else y -= hop(S.t, 2.4, 6);
      duck(ctx, 616, 896 - (w > 1.8 ? hop(w - 1.8, 6, 12) : 0), S.t, w > 1.8 ? 'happy' : 'wait', 1.5, -1);
      chick(ctx, x, y, SUNNY, 1, mood, S.t, w < 0 ? [616, 780] : null, lean);
      hearts(ctx, w, 1.9, 580, 740);
      if (w > 1.85) S.once('home', () => S.burst(570, 790, 40));
    },
  },
  // 44 -------- a tub, then a soap bubble: the muddy puppy jumps in and comes out clean
  {
    bg: RESCUE_SKY, notes: [523, 659, 784, 988, 1175],
    parts: [{ target: curve([[240, 770], [262, 904], [458, 904], [480, 770]]) }, { target: circle(570, 640, 48), closed: true }],
    cues: [[0.4, 500, 0.3, 'sine', -200], [0.9, 180, 0.4, 'sine', -80], [1.4, 1800, 0.05, 'sine', 600], [1.6, 2000, 0.05, 'sine', 600], [1.8, 2200, 0.05, 'sine', 600], [2.4, 1568, 0.4, 'triangle', 0]],
    back: (ctx) => rescue(ctx, [110, 640]),
    live(ctx, S) {
      const w = S.won, tub = S.lines[0], bub = S.lines[1];
      // the puppy jumps in at 0.6-0.9 s, the mud washes off, it pops out clean at 2.0 s and shakes dry
      const jump = w >= 0.5 ? ease((w - 0.5) / 0.4) : 0, out = w >= 2.0 ? ease((w - 2.0) / 0.4) : 0, clean = w >= 0 ? 1 - clamp01((w - 1.0) / 0.9) : 1;
      let px = 110 + 250 * jump - 140 * out, py = 900 - Math.sin(jump * Math.PI) * 160 - (jump >= 1 && out === 0 ? 70 : 0) - Math.sin(out * Math.PI) * 120;
      if (w < 0) py -= hop(S.t, 2, 4);
      const wash = jump >= 1 && out === 0 ? Math.sin(w * 10) * 0.08 : 0;
      ctx.save(); ctx.translate(px, py); ctx.rotate(wash); ctx.translate(-px, -py);
      puppy(ctx, px, py, S.t, w >= 0 ? (w > 2.0 ? 'happy' : 'draw') : S.mood === 'sad' ? 'sad' : 'wait', 0.8, 1, clean, w > 2.0 ? 1 : 0.1);
      ctx.restore();
      if (tub) {
        const top = Math.min(...tub.map((q) => q[1])), bot = Math.max(...tub.map((q) => q[1]));
        if (w >= 0) { ctx.save(); trace2(ctx, tub); ctx.clip(); ctx.fillStyle = 'rgba(79,192,245,0.85)'; ctx.fillRect(0, bot - (bot - top) * 0.7 * ease(w / 0.4), 720, 400); ctx.restore(); }
        sticker(() => S.part(ctx, 24, '#FF9EC4', 0));
        if (w >= 0.9) sticker(() => { const [cx] = centroid(tub); for (let i = 0; i < 5; i++) blob(ctx, cx - 100 + i * 50, top + (bot - top) * 0.3 + Math.sin(S.t * 3 + i) * 4, 26, 18, WHITE); });
      }
      if (bub) {
        const [bx, by] = centroid(bub);
        if (w < 0.3) { ctx.save(); ctx.globalAlpha = 0.9; sticker(() => S.part(ctx, 10, '#C9F0FF', 1)); ctx.restore(); }
        // copies of the player's bubble rise from the tub and pop before they reach the stars
        if (w >= 0.3) for (let i = 0; i < 5; i++) {
          const a = (w - 0.3 - i * 0.35); if (a < 0 || a > 1.6) continue;
          const k = 0.35 + (i % 3) * 0.12, cx = 300 + i * 40 + Math.sin(a * 4 + i) * 14, cy = 820 - a * 170;
          ctx.save(); ctx.globalAlpha = Math.min(1, (1.6 - a) * 2) * 0.85; ctx.strokeStyle = '#7FD3FF'; ctx.lineWidth = 6; ctx.beginPath();
          for (const q of moved(bub, bx, by, k, cx - bx, cy - by)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(cx - 10 * k * 2, cy - 12 * k * 2, 6, 0, 7); ctx.fill(); ctx.restore();
        }
      }
      kitten(ctx, 640, 900 - (w > 2.3 ? hop(w - 2.3, 8, 20) : 0), S.t + 0.5, w > 2.3 ? 'happy' : 'wait', 0.7, -1, w > 2.3 ? 1 : 0);
      if (w > 2.1) S.once('shake', () => { S.burst(px, py - 80, 24); });
      hearts(ctx, w, 2.4, 240, 760);
    },
  },
  // 45 -------- a roof, then a door: the rescue home is finished and every friend moves in
  {
    bg: RESCUE_SKY, notes: [523, 659, 784, 1047, 1319],
    parts: [{ target: [[190, 730], [360, 592], [530, 730]] }, { target: doorShape(360, 898, 84, 124), closed: true }],
    cues: [[0.3, 784, 0.2, 'triangle', 0], [0.9, 1047, 0.1, 'sine', 0], [1.2, 1175, 0.1, 'sine', 0], [1.5, 1319, 0.1, 'sine', 0], [2.0, 2093, 0.5, 'triangle', 0]],
    back: (ctx) => rescue(ctx, [630, 640]),
    live(ctx, S) {
      const w = S.won, roof = S.lines[0], door = S.lines[1], lit = w >= 0 ? ease((w - 0.2) / 0.5) : 0;
      home(ctx, lit);
      if (roof) { sticker(() => shape(ctx, roof, ROOF)); sticker(() => S.part(ctx, 20, ROOF, 0)); sticker(() => box(ctx, 440, 640, 30, 50, 6, '#B8323A')); }
      if (door) { sticker(() => shape(ctx, door, '#C9873F')); sticker(() => S.part(ctx, 0, '#C9873F', 1)); ctx.fillStyle = SUNNY; const [dx, dy] = centroid(door); ctx.beginPath(); ctx.arc(dx + 22, dy + 10, 7, 0, 7); ctx.fill(); }
      // friends in the windows once they are inside
      if (w >= 1.2) { ctx.save(); ctx.beginPath(); ctx.rect(244, 748, 56, 56); ctx.clip(); kitten(ctx, 262, 836, S.t, 'happy', 0.5, 1, 0); ctx.restore(); }
      if (w >= 1.5) { ctx.save(); ctx.beginPath(); ctx.rect(420, 748, 56, 56); ctx.clip(); puppy(ctx, 430, 840, S.t, 'happy', 0.5, 1); ctx.restore(); }
      // each friend walks to the door and goes in
      const walk = (at, x0) => { const k = w >= 0 ? clamp01((w - at) / 0.6) : 0; return { k, x: x0 + (360 - x0) * ease(k) }; };
      const mood = w >= 0 ? 'happy' : 'wait', kt = walk(0.5, 110), pu = walk(0.8, 610), ch = walk(1.1, 160);
      if (kt.k < 1) kitten(ctx, kt.x, 900 - (w < 0 ? 0 : hop(w, 9, 12)), S.t, mood, 0.62, 1);
      if (pu.k < 1) puppy(ctx, pu.x, 900 - (w < 0 ? 0 : hop(w, 9, 12)), S.t + 0.3, mood, 0.62, -1, 0, w >= 0 ? 1 : 0.3);
      if (ch.k < 1) chick(ctx, ch.x, 920 - (w < 0 ? hop(S.t, 2.2, 6) : hop(w, 9, 12)), SUNNY, 1, mood, S.t + 0.8, w < 0 ? [360, 700] : null);
      for (let i = 0; i < 3; i++) { const a = w - 1.8 - i * 0.3; if (a > 0 && a < 1.2) { ctx.save(); ctx.globalAlpha = 1 - a / 1.2; sticker(() => heart(ctx, 455 + Math.sin(a * 5 + i) * 12, 620 - a * 70, 12 + i * 3, CORAL)); ctx.restore(); } }
      if (w > 1.8) S.once('home', () => S.burst(360, 760, 60));
    },
  },
  // ======== chapter 10: Fix It Up ========
  // 46 -------- a patch for the torn teddy: one closed round shape, and the old toy shop shines again
  {
    bg: TOWN_SKY, target: circle(360, 862, 44), closed: true, notes: [523, 659, 784, 1047],
    cues: [[0.05, 600, 0.6, 'sine', 900], [0.5, 1200, 0.05, 'triangle', 0], [0.7, 1350, 0.05, 'triangle', 0], [0.9, 1500, 0.05, 'triangle', 0], [1.6, 1319, 0.4, 'triangle', 0]],
    back: (ctx) => town(ctx),
    live(ctx, S) {
      const w = S.won, line = S.lines[0], happy = w >= 0.5;
      const bob = happy ? hop(w, 6, 18) : 0, arm = happy ? 0.5 + Math.sin(w * 8) * 0.5 : 0;
      bear(ctx, 360, 944 - bob, S.t, happy ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait', 1.5, arm);
      tear(ctx, 360, 862 - bob, line ? 0 : 1);
      if (line) {
        ctx.save(); ctx.translate(0, -bob);
        sticker(() => shape(ctx, line, BLUSH)); sticker(() => S.part(ctx, 16, BLUSH));
        ctx.setLineDash([10, 12]); ctx.strokeStyle = WHITE; ctx.lineWidth = 5; ctx.beginPath(); const [cx, cy] = centroid(line);
        for (const q of moved(line, cx, cy, 0.8)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
      }
      kitten(ctx, 140, 900 - (w > 1.2 ? hop(w - 1.2, 8, 20) : 0), S.t + 0.3, w > 1.2 ? 'happy' : 'wait', 0.7, 1, w > 1.2 ? 1 : 0);
      hearts(ctx, w, 1.5, 470, 720);
      if (w > 1.5) S.once('hug', () => S.burst(360, 760, 44));
      restoreVeil(ctx, S, 360, 862);
    },
  },
  // 47 -------- water for the dry fountain: a curve from the spout down into the basin
  {
    bg: TOWN_SKY, target: curve([[410, 632], [500, 590], [560, 700], [566, 856]]), notes: [587, 740, 880, 1175],
    cues: [[0.05, 600, 0.6, 'sine', 900], [0.4, 900, 0.5, 'sine', -300], [1.0, 1500, 0.04, 'sine', 0], [1.2, 1700, 0.04, 'sine', 0], [1.4, 1500, 0.04, 'sine', 0], [1.9, 1568, 0.4, 'triangle', 0]],
    back: (ctx) => town(ctx),
    live(ctx, S) {
      const w = S.won, line = S.lines[0], fill = w >= 0 ? ease((w - 0.3) / 0.8) : 0;
      fountain(ctx, fill);
      if (line) {
        const down = line[0][1] < line[line.length - 1][1] ? line : line.slice().reverse(), twin = down.map((q) => [720 - q[0], q[1]]);
        sticker(() => S.part(ctx, 20, SKY));
        if (w >= 0) {
          ctx.save(); ctx.lineCap = 'round'; ctx.setLineDash([14, 22]); ctx.lineDashOffset = -w * 160; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 7;
          for (const p of [down, twin]) { if (p === twin) { ctx.globalAlpha = clamp01((w - 0.4) / 0.4); sticker(() => stick(ctx, p, 20, SKY)); } ctx.beginPath(); p.forEach((q) => ctx.lineTo(q[0], q[1])); ctx.stroke(); }
          ctx.setLineDash([]); ctx.restore();
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          for (const p of [down, twin]) { const e = p[p.length - 1]; for (let i = 0; i < 4; i++) { const a = (w * 2 + i / 4) % 1; ctx.beginPath(); ctx.arc(e[0] + (i - 1.5) * 16 * a * 2, e[1] - Math.sin(a * Math.PI) * 40, 6 * (1 - a) + 2, 0, 7); ctx.fill(); } }
        }
      }
      // two chicks wait on the rim, then splash in the full basin
      const splash = w > 1.4;
      chick(ctx, 252, 912 - (splash ? hop(w, 7, 26) : hop(S.t, 2, 3)), SUNNY, 1, splash ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait', S.t, w < 0 ? [404, 634] : null);
      chick(ctx, 468, 916 - (splash ? hop(w + 0.3, 7, 22) : 0), '#FFF0B3', -1, splash ? 'happy' : 'wait', S.t + 0.4, null);
      hearts(ctx, w, 1.6, 360, 780);
      if (w > 1.4) S.once('splash', () => S.burst(360, 850, 36));
      restoreVeil(ctx, S, 404, 634);
    },
  },
  // 48 -------- a window for the old house: one closed box, the lights come on and the kitten looks out
  {
    bg: TOWN_SKY, target: windowShape, closed: true, notes: [523, 659, 784, 988],
    cues: [[0.05, 600, 0.6, 'sine', 900], [0.5, 1047, 0.1, 'triangle', 0], [0.9, 784, 0.3, 'sine', 200], [1.6, 1319, 0.4, 'triangle', 0]],
    back(ctx) {
      town(ctx);
      sticker(() => { box(ctx, 160, 570, 400, 330, 10, '#FFE0B8'); shape(ctx, [[130, 582], [360, 440], [590, 582]], ROOF); box(ctx, 440, 760, 84, 140, 30, '#C9873F'); });
      ctx.fillStyle = SUNNY; ctx.beginPath(); ctx.arc(506, 836, 7, 0, 7); ctx.fill();
    },
    live(ctx, S) {
      const w = S.won, line = S.lines[0], lit = w >= 0 ? ease((w - 0.3) / 0.5) : 0, open = w >= 0 ? ease((w - 0.6) / 0.6) : 0;
      if (line) {
        const ys = line.map((q) => q[1]), xs = line.map((q) => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        ctx.save(); trace2(ctx, line); ctx.clip();
        ctx.fillStyle = lit > 0 ? `rgb(255,${Math.round(233 - 10 * lit)},${Math.round(191 - 80 * lit)})` : GLASS; ctx.fillRect(x0 - 20, y0 - 20, x1 - x0 + 40, y1 - y0 + 40);
        if (open > 0.3) kitten(ctx, (x0 + x1) / 2 + 10, y1 + 70 - 70 * ease((open - 0.3) / 0.7), S.t, 'happy', 0.8, 1, 1);
        const cw = (x1 - x0) / 2 * (1 - open * 0.75); ctx.fillStyle = CORAL_PINK; ctx.fillRect(x0 - 4, y0 - 4, cw, y1 - y0 + 8); ctx.fillRect(x1 + 4 - cw, y0 - 4, cw, y1 - y0 + 8);
        ctx.restore();
        sticker(() => stick(ctx, [...line, line[0]], 16, '#8C5A3C'));
        ctx.strokeStyle = '#8C5A3C'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo((x0 + x1) / 2, y0 + 6); ctx.lineTo((x0 + x1) / 2, y1 - 6); ctx.moveTo(x0 + 6, (y0 + y1) / 2); ctx.lineTo(x1 - 6, (y0 + y1) / 2); ctx.stroke();
        sticker(() => { box(ctx, x0 - 14, y1 + 10, x1 - x0 + 28, 26, 8, CORAL); if (w > 1.1) for (let i = 0; i < 3; i++) bloom(ctx, x0 + 20 + i * (x1 - x0 - 40) / 2, y1 + 4 - 10 * ease((w - 1.1 - i * 0.15) / 0.3), 13, [SUNNY, BLUSH, VIOLET][i]); });
        if (lit > 0) glow(ctx, (x0 + x1) / 2, (y0 + y1) / 2, 170, '255,226,122', 0.35 * lit);
      }
      bunny(ctx, 600, 920 - (w > 1.3 ? hop(w - 1.3, 8, 20) : 0), S.t, w > 1.3 ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait', 0.62, -1, w > 1.3 ? Math.sin(w * 10) * 0.3 : 0);
      hearts(ctx, w, 1.4, 360, 600);
      if (w > 1.3) S.once('home', () => S.burst(310, 700, 40));
      restoreVeil(ctx, S, 310, 690);
    },
  },
  // 49 -------- at dusk: a lamp post, then its lamp: the street lights up and the friends dance in the light
  {
    bg: DUSK, dark: true, notes: [523, 659, 784, 1047, 1319],
    parts: [{ target: [[210, 896], [210, 640]] }, { target: circle(210, 590, 42), closed: true }],
    cues: [[0.05, 600, 0.6, 'sine', 900], [0.3, 1568, 0.3, 'sine', 300], [1.0, 1175, 0.08, 'triangle', 0], [1.3, 1319, 0.08, 'triangle', 0], [1.6, 1568, 0.08, 'triangle', 0], [2.0, 2093, 0.4, 'triangle', 0]],
    back: (ctx) => town(ctx, true),
    live(ctx, S) {
      const w = S.won, post = S.lines[0], lamp = S.lines[1], on = w >= 0 ? ease((w - 0.2) / 0.5) * (0.92 + Math.sin(S.t * 9) * 0.04) : 0;
      if (on > 0 && lamp) { const [lx, ly] = centroid(lamp); ctx.save(); ctx.globalAlpha = 0.28 * on; ctx.fillStyle = '#FFE27A'; ctx.beginPath(); ctx.moveTo(lx - 30, ly + 20); ctx.lineTo(lx - 150, 920); ctx.lineTo(lx + 330, 920); ctx.lineTo(lx + 30, ly + 20); ctx.fill(); ctx.restore(); }
      const drawPost = () => { const b = post[0][1] > post[post.length - 1][1] ? post[0] : post[post.length - 1]; sticker(() => { S.part(ctx, 18, LAMP, 0); box(ctx, b[0] - 26, b[1] - 20, 52, 24, 8, LAMP); }); };
      if (post) drawPost();
      if (lamp) {
        const [lx, ly] = centroid(lamp);
        sticker(() => { shape(ctx, lamp, on > 0 ? '#FFF3B0' : GLASS); stick(ctx, [...lamp, lamp[0]], 12, LAMP); });
        if (on > 0) glow(ctx, lx, ly, 130, '255,226,122', 0.7 * on);
        if (on > 0) { ctx.fillStyle = '#FFF3B0'; for (let i = 0; i < 6; i++) { const a = S.t * (1 + i * 0.2) + i; ctx.beginPath(); ctx.arc(lx + Math.cos(a) * (60 + i * 8), ly + Math.sin(a * 1.3) * 40, 4, 0, 7); ctx.fill(); } }
      }
      const dance = w > 1.0, sway = dance ? Math.sin(w * 7) * 0.12 : 0;
      ctx.save(); ctx.translate(380, 900); ctx.rotate(sway); ctx.translate(-380, -900);
      puppy(ctx, 380, 900 - (dance ? hop(w, 7, 22) : 0), S.t, dance ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait', 0.7, 1, 0, dance ? 1 : 0.1);
      ctx.restore();
      bunny(ctx, 540, 916 - (dance ? hop(w + 0.25, 7, 22) : 0), S.t + 0.5, dance ? 'happy' : 'wait', 0.6, -1, dance ? Math.sin(w * 10) * 0.3 : 0);
      hearts(ctx, w, 2.0, 460, 720);
      if (w > 1.9) S.once('lit', () => S.burst(450, 780, 44));
      restoreVeil(ctx, S, 210, 590, drawPost);
    },
  },
  // 50 -------- the clock tower: a clock face, then the pendulum: it swings, the bell rings and the whole town cheers
  {
    bg: TOWN_SKY, notes: [523, 659, 784, 1047, 1319],
    parts: [{ target: circle(360, 580, 66), closed: true }, { target: [[360, 690], [360, 850]] }],
    cues: [[0.05, 600, 0.6, 'sine', 900], [0.6, 392, 0.7, 'triangle', -20], [1.3, 392, 0.7, 'triangle', -20], [2.0, 523, 0.8, 'triangle', -20], [2.4, 2093, 0.5, 'triangle', 0]],
    back(ctx) { town(ctx); tower(ctx); },
    live(ctx, S) {
      const w = S.won, face0 = S.lines[0], pend = S.lines[1];
      if (pend) {
        const top = pend[0][1] < pend[pend.length - 1][1] ? pend[0] : pend[pend.length - 1], bot = top === pend[0] ? pend[pend.length - 1] : pend[0], swing = w >= 0 ? Math.sin(w * 4.2) * 0.32 * Math.min(1, w / 0.4) : 0;
        ctx.save(); ctx.translate(top[0], top[1]); ctx.rotate(swing); ctx.translate(-top[0], -top[1]);
        sticker(() => { S.part(ctx, 12, SUNNY, 1); blob(ctx, bot[0], bot[1], 26, 26, SUNNY); });
        ctx.restore();
      }
      const clock = () => {
        const [cx, cy] = centroid(face0), spin = w >= 0 ? ease(w / 1.2) : 0;
        sticker(() => { shape(ctx, face0, '#FFF6E0'); stick(ctx, [...face0, face0[0]], 14, '#8C5A3C'); });
        ctx.fillStyle = NAVY; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 46, cy + Math.sin(a) * 46, i % 3 ? 3 : 6, 0, 7); ctx.fill(); }
        ctx.strokeStyle = NAVY; ctx.lineCap = 'round';
        const hand = (a, L, lw) => { ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(a) * L, cy - Math.cos(a) * L); ctx.stroke(); };
        hand(2.4 + spin * (Math.PI * 4 - 2.4), 40, 7); hand(4 + spin * (Math.PI * 2 - 4), 28, 9);
        ctx.fillStyle = CORAL; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill();
      };
      if (face0) clock();
      // every friend from the chapters waits in the square, then jumps for joy on each bell
      const joy = w > 0.6, j = (o) => (joy ? hop(w + o, 6, 24) : 0), mood = joy ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait';
      kitten(ctx, 80, 920 - j(0), S.t, mood, 0.6, 1, joy ? 1 : 0);
      chick(ctx, 196, 940 - j(0.2), SUNNY, 1, mood, S.t + 0.3, w < 0 ? [360, 580] : null);
      puppy(ctx, 548, 920 - j(0.4), S.t + 0.6, mood, 0.6, -1, 0, joy ? 1 : 0.1);
      bunny(ctx, 664, 930 - j(0.1), S.t + 0.9, mood, 0.5, -1);
      for (let i = 0; i < 3; i++) { const a = w - 0.6 - i * 0.7; if (a > 0 && a < 0.8) { ctx.save(); ctx.globalAlpha = 1 - a / 0.8; ctx.strokeStyle = WHITE; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(360, 580, 80 + a * 160, 0, 7); ctx.stroke(); ctx.restore(); } } // each bell rings out
      hearts(ctx, w, 2.2, 360, 470);
      if (w > 2.0) S.once('town', () => { S.burst(200, 760, 50); S.burst(520, 760, 50); });
      restoreVeil(ctx, S, 360, 580, clock);
    },
  },
  // ======== chapter 11: Dino Land ========
  // 51 -------- an egg for the empty nest: one closed oval; it wobbles, cracks and a baby dino pops out
  {
    bg: DINO_SKY, target: eggShape(360, 790), closed: true, notes: [523, 659, 784, 1047],
    cues: [[0.05, 600, 0.6, 'sine', 900], [0.4, 300, 0.08, 'triangle', 0], [0.7, 320, 0.08, 'triangle', 0], [1.0, 340, 0.08, 'triangle', 0], [1.3, 1200, 0.2, 'square', -600], [1.6, 1319, 0.4, 'triangle', 0]],
    back(ctx) { valley(ctx); sticker(() => { blob(ctx, 360, 878, 150, 34, '#C9873F'); }); ctx.strokeStyle = '#8C5A3C'; ctx.lineWidth = 6; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(230 + i * 30, 860); ctx.lineTo(250 + i * 30, 896); ctx.stroke(); } },
    live(ctx, S) {
      const w = S.won, line = S.lines[0], hatch = w > 1.3;
      if (line && !hatch) {
        const wob = w >= 0 ? w : 0;
        ctx.save(); ctx.translate(360, 860); ctx.rotate(Math.sin(wob * 20) * 0.1 * Math.min(1, wob * 3)); ctx.translate(-360, -860);
        sticker(() => shape(ctx, line, EGG)); sticker(() => S.part(ctx, 12, EGG));
        ctx.fillStyle = EGG_SPOT; const [cx, cy] = centroid(line); for (const [a, b, r] of [[-22, -30, 12], [18, 10, 14], [-12, 34, 9]]) { ctx.beginPath(); ctx.arc(cx + a, cy + b, r, 0, 7); ctx.fill(); }
        if (w > 0.4) { ctx.strokeStyle = NAVY; ctx.lineWidth = 5; ctx.beginPath(); const n = Math.min(6, Math.ceil((w - 0.4) * 8)); for (let i = 0; i <= n; i++) ctx.lineTo(cx - 50 + i * 17, cy - 10 + (i % 2 ? -12 : 10)); ctx.stroke(); }
        ctx.restore();
      }
      if (hatch) {
        const up = ease((w - 1.3) / 0.5), j = w > 1.8 ? hop(w, 6, 22) : 0;
        sticker(() => { shape(ctx, [[300, 880], [306, 820], [330, 836], [352, 812], [374, 836], [400, 814], [420, 880]], EGG); });
        dino(ctx, 360, 870 - up * 20 - j, S.t, 'happy', 0.7 * up + 0.01, 1, 0, 0, BABY, BABY_DARK);
        const fly = clamp01((w - 1.3) / 0.9); // the top half of the shell pops off, spins away and fades
        if (fly < 1) { ctx.save(); ctx.globalAlpha = 1 - fly; ctx.translate(420 + fly * 160, 740 - fly * 220); ctx.rotate(fly * 5); sticker(() => shape(ctx, [[-60, 30], [-40, -20], [-14, 0], [10, -28], [36, -4], [60, 30]], EGG)); ctx.restore(); }
      }
      dino(ctx, 140, 940, S.t, hatch ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait', 0.75, 1, w > 1.6 ? 0.4 : 0);
      hearts(ctx, w, 1.7, 360, 640);
      if (w > 1.3) S.once('hatch', () => S.burst(360, 780, 44));
    },
  },
  // 52 -------- a long neck for the hungry dino: a curve up to the tree top; it reaches the leaves and munches
  {
    bg: DINO_SKY, target: curve([[300, 830], [320, 700], [380, 590], [470, 520]]), notes: [587, 740, 880, 1175],
    cues: [[0.05, 600, 0.6, 'sine', 900], [0.5, 220, 0.12, 'square', 0], [0.75, 240, 0.12, 'square', 0], [1.0, 220, 0.12, 'square', 0], [1.6, 1568, 0.4, 'triangle', 0]],
    back(ctx) {
      valley(ctx, false);
      sticker(() => { box(ctx, 540, 560, 40, 340, 14, '#9B5E3C'); blob(ctx, 560, 520, 110, 70, JUNGLE); blob(ctx, 500, 500, 60, 46, GRASS); blob(ctx, 620, 480, 60, 46, GRASS); });
    },
    live(ctx, S) {
      const w = S.won, line = S.lines[0], munch = w > 0.4;
      ctx.save(); ctx.translate(250, 940);
      sticker(() => { stick(ctx, [[-60, -60], [-120, -40], [-160, -20 + Math.sin(S.t * 2) * 6]], 34, DINO); for (const lx of [-40, -14, 24, 50]) box(ctx, lx - 14, -50, 28, 52, 12, DINO); blob(ctx, 0, -76, 90, 58, DINO); });
      ctx.fillStyle = DINO_BELLY; ctx.beginPath(); ctx.ellipse(10, -56, 58, 28, 0, 0, 7); ctx.fill();
      ctx.restore();
      if (line) {
        const top = line[0][1] < line[line.length - 1][1] ? line[0] : line[line.length - 1], nod = munch ? Math.sin(w * 9) * 6 : 0;
        sticker(() => S.part(ctx, 40, DINO));
        sticker(() => blob(ctx, top[0] + 10, top[1] + nod, 46, 34, DINO));
        ctx.save(); ctx.scale(1, 1); face(ctx, top[0] + 10, top[1] - 4 + nod, 30, munch ? 'happy' : 'draw', S.t, null); ctx.restore();
        if (munch) for (let i = 0; i < 5; i++) { const a = (w * 1.2 + i / 5) % 1; ctx.save(); ctx.globalAlpha = 1 - a; sticker(() => blob(ctx, top[0] + 40 + i * 12, top[1] + 20 + a * 260, 12, 7, GRASS, a * 6)); ctx.restore(); }
      } else face(ctx, 330, 840, 30, S.mood === 'sad' ? 'sad' : 'wait', S.t, [470, 520]);
      dino(ctx, 600, 960 - (w > 1.2 ? hop(w, 6, 20) : 0), S.t + 0.5, w > 1.2 ? 'happy' : 'wait', 0.45, -1, 0, 0, BABY, BABY_DARK);
      hearts(ctx, w, 1.4, 420, 620);
      if (w > 1.2) S.once('munch', () => S.burst(480, 560, 36));
    },
  },
  // 53 -------- back plates for the plain dino: a zigzag along its back; the plates pop up and it struts
  {
    bg: DINO_SKY, target: [[190, 780], [240, 720], [290, 770], [340, 700], [390, 760], [440, 700], [490, 770], [540, 730]], notes: [523, 659, 784, 988],
    cues: [[0.05, 600, 0.6, 'sine', 900], [0.3, 700, 0.06, 'square', 0], [0.45, 800, 0.06, 'square', 0], [0.6, 900, 0.06, 'square', 0], [0.75, 1000, 0.06, 'square', 0], [1.5, 1319, 0.4, 'triangle', 0]],
    back: (ctx) => valley(ctx),
    live(ctx, S) {
      const w = S.won, line = S.lines[0], strut = w > 0.8, dx = strut ? Math.sin((w - 0.8) * 2.4) * 60 : 0, b = strut ? hop(w, 5, 14) : 0;
      ctx.save(); ctx.translate(dx, -b);
      if (line) { const k = w >= 0 ? Math.min(1, w / 0.6) : 0.6; sticker(() => S.part(ctx, 26 * k + 4, CORAL)); }
      ctx.save(); ctx.translate(360, 940); ctx.scale(1.25, 1.25); const was = borderScale(1 / 1.25);
      sticker(() => { stick(ctx, [[-100, -70], [-180, -50], [-230, -20 + Math.sin(S.t * 2) * 6]], 36, DINO); for (const lx of [-70, -30, 40, 80]) box(ctx, lx - 15, -54, 30, 56, 12, DINO); blob(ctx, 0, -110, 150, 72, DINO); blob(ctx, 170, -110, 54, 40, DINO); });
      ctx.fillStyle = DINO_BELLY; ctx.beginPath(); ctx.ellipse(20, -78, 100, 30, 0, 0, 7); ctx.fill();
      face(ctx, 172, -114, 34, strut ? 'happy' : S.mood === 'sad' ? 'sad' : line ? 'draw' : 'wait', S.t, null);
      borderScale(was); ctx.restore();
      ctx.restore();
      dino(ctx, 640, 960 - (strut ? hop(w + 0.2, 7, 22) : 0), S.t + 0.3, strut ? 'happy' : 'wait', 0.42, -1, 0, 0, BABY, BABY_DARK);
      hearts(ctx, w, 1.3, 360, 600);
      if (w > 0.8) S.once('plates', () => S.burst(360, 700, 40));
    },
  },
  // 54 -------- a tail for the big dino, then a ball: the tail swats the ball and the baby catches it
  {
    bg: DINO_SKY, notes: [587, 740, 880, 1175, 1397],
    parts: [{ target: curve([[300, 860], [220, 860], [150, 820], [100, 740]]) }, { target: circle(560, 600, 50), closed: true }],
    cues: [[0.05, 600, 0.6, 'sine', 900], [0.4, 180, 0.15, 'square', 300], [0.6, 900, 0.3, 'sine', 400], [1.3, 600, 0.1, 'triangle', 0], [1.8, 1397, 0.4, 'triangle', 0]],
    back: (ctx) => valley(ctx),
    live(ctx, S) {
      const w = S.won, tail = S.lines[0], ball = S.lines[1], swat = w >= 0 ? Math.sin(Math.min(1, w / 0.5) * Math.PI) * 0.3 : 0;
      if (tail) { ctx.save(); ctx.translate(320, 860); ctx.rotate(-swat); ctx.translate(-320, -860); sticker(() => S.part(ctx, 34, DINO, 0)); ctx.restore(); }
      ctx.save(); ctx.translate(440, 940);
      sticker(() => { for (const lx of [-70, -30, 40, 80]) box(ctx, lx - 15, -54, 30, 56, 12, DINO); blob(ctx, 0, -110, 140, 74, DINO); stick(ctx, [[90, -150], [120, -230], [130, -280]], 40, DINO); blob(ctx, 150, -300, 54, 40, DINO); });
      ctx.fillStyle = DINO_BELLY; ctx.beginPath(); ctx.ellipse(20, -80, 96, 30, 0, 0, 7); ctx.fill();
      face(ctx, 152, -304, 34, w > 0.5 ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait', S.t, ball ? null : [560, 600]);
      ctx.restore();
      if (ball) {
        const [bx, by] = centroid(ball), f = w >= 0 ? ease(Math.min(1, w / 1.3)) : 0, px = bx + (150 - bx) * f, py = by + (700 - by) * f - Math.sin(f * Math.PI) * 220;
        ctx.save(); ctx.translate(px - bx, py - by); ctx.translate(bx, by); ctx.rotate(f * 8); ctx.translate(-bx, -by);
        sticker(() => shape(ctx, ball, CORAL)); ctx.strokeStyle = WHITE; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(bx, by, 26, 0.3, 2.6); ctx.stroke();
        ctx.restore();
      }
      dino(ctx, 160, 960 - (w > 1.3 ? hop(w, 6, 26) : 0), S.t + 0.4, w > 1.3 ? 'happy' : 'wait', 0.5, 1, 0.3, 0, BABY, BABY_DARK);
      hearts(ctx, w, 1.6, 200, 620);
      if (w > 1.3) S.once('catch', () => S.burst(160, 700, 40));
    },
  },
  // 55 -------- the volcano, then its plume: it puffs a rainbow of sparks and every dino dances
  {
    bg: DINO_SKY, notes: [523, 659, 784, 1047, 1319],
    parts: [{ target: volcanoShape, closed: true }, { target: curve([[360, 610], [330, 540], [390, 480], [360, 410]]) }],
    cues: [[0.05, 600, 0.6, 'sine', 900], [0.3, 110, 0.6, 'sawtooth', 200], [0.9, 1047, 0.2, 'triangle', 0], [1.1, 1319, 0.2, 'triangle', 0], [1.3, 1568, 0.2, 'triangle', 0], [1.8, 2093, 0.5, 'triangle', 0]],
    back: (ctx) => valley(ctx, false),
    live(ctx, S) {
      const w = S.won, cone = S.lines[0], plume = S.lines[1], party = w > 0.8;
      if (cone) {
        sticker(() => shape(ctx, cone, '#B07A5A'));
        ctx.fillStyle = LAVA; ctx.beginPath(); ctx.moveTo(320, 628); ctx.lineTo(400, 628); ctx.lineTo(380, 700); ctx.lineTo(360, 660); ctx.lineTo(340, 720); ctx.closePath(); ctx.fill();
      }
      if (plume) {
        const k = w >= 0 ? 1 + Math.sin(w * 6) * 0.08 : 1;
        sticker(() => S.part(ctx, 30 * k, '#E6E9F2', 1));
        if (w >= 0) {
          const cols = [CORAL, SUNNY, MINT, SKY, VIOLET, BLUSH];
          for (let i = 0; i < 18; i++) { const a = (w * 0.9 + i / 18) % 1, ang = -Math.PI / 2 + Math.sin(i * 2.3) * 1.1, r = a * 320; ctx.save(); ctx.globalAlpha = 1 - a; sticker(() => star(ctx, 360 + Math.cos(ang) * r, 420 + Math.sin(ang) * r * 0.6 + a * a * 260, 12, cols[i % 6], a * 4)); ctx.restore(); }
        }
      }
      const mood = party ? 'happy' : S.mood === 'sad' ? 'sad' : 'wait', j = (o) => (party ? hop(w + o, 6, 24) : 0);
      dino(ctx, 110, 960 - j(0), S.t, mood, 0.55, 1, 0.3, 1);
      dino(ctx, 250, 980 - j(0.3), S.t + 0.3, mood, 0.4, 1, 0, 0, BABY, BABY_DARK);
      dino(ctx, 600, 960 - j(0.15), S.t + 0.6, mood, 0.55, -1, 0.6, 0);
      dino(ctx, 470, 990 - j(0.45), S.t + 0.9, mood, 0.38, -1, 0, 0, BABY, BABY_DARK);
      hearts(ctx, w, 2.0, 360, 520);
      if (w > 0.8) S.once('erupt', () => { S.burst(220, 700, 44); S.burst(500, 700, 44); });
    },
  },
];
