// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Fix & Rescue pictures, five to a chapter. Each picture starts broken, faded or with a friend in trouble; the
 * game lays a dusty film over it until it comes alive (game.js). Each picture has one or two parts missing; the player draws them
 * one after the other and the scene comes alive using the player's own lines.
 *   bg      background colour
 *   target  the hidden path the stroke is compared with (array of [x, y])
 *   closed  true when the part is a closed shape
 *   parts   for a level with more than one part: [{ target, closed }] in drawing order
 *   dark    a night or deep scene: light progress dots
 *   ownGlow the level lights the player's lines itself, so the game adds no blur or shine to them
 *   notes   the win jingle, as frequencies
 *   slow    seconds after the win when the payoff's peak plays at half speed for a moment (the slow-motion beat)
 *   decor   'snow', 'sea' or 'night': what the side margins of a wide screen show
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
function starfish(ctx, x, y, t, color = ORANGE, mood = 'happy', k = 1) { sticker(() => star(ctx, x, y, 34 * k, color, Math.sin(t * 2) * 0.1)); face(ctx, x, y + 2 * k, 20 * k, mood, t, null); }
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
function bear(ctx, x, y, t, mood, k = 1, arm = 0, ear = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 60);
  const ax = 58 + arm * 14, ay = -60 - arm * 70;
  sticker(() => {
    blob(ctx, -40, -132, 20, 20, BEAR); if (ear > 0) blob(ctx, 40, -132, 20 * ear, 20 * ear, BEAR);
    blob(ctx, -26, -8, 24, 14, BEAR); blob(ctx, 26, -8, 24, 14, BEAR);
    stick(ctx, [[-44, -66], [-60, -36]], 26, BEAR); stick(ctx, [[44, -70], [ax, ay]], 26, BEAR);
    blob(ctx, 0, -50, 56, 52, BEAR); blob(ctx, 0, -108, 54, 46, BEAR);
  });
  ctx.fillStyle = MUZZLE; ctx.beginPath(); ctx.ellipse(0, -36, 34, 28, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -94, 22, 15, 0, 0, 7); ctx.fill();
  for (const sx of ear > 0 ? [-40, 40] : [-40]) { ctx.beginPath(); ctx.arc(sx, -132, sx > 0 ? 9 * ear : 9, 0, 7); ctx.fill(); }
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
  if (barn) { const bx = barn === true ? 570 : barn; sticker(() => { box(ctx, bx, 700, 190, 200, 8, BARN); shape(ctx, [[bx - 20, 712], [bx + 95, 616], [bx + 210, 712]], '#B8323A'); box(ctx, bx + 50, 790, 70, 112, 6, FENCE); }); }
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
function kitten(ctx, x, y, t, mood, k = 1, dir = 1, tail = 0, lap = 0, fur = KITTY, dark = KITTY_DARK) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 46);
  const tw = Math.sin(t * 3) * 8, hy = lap * 26;
  sticker(() => {
    stick(ctx, [[-36, -34], [-62, -52 - tail * 30], [-58 + tw, -84 - tail * 50]], 14, fur);
    for (const lx of [-30, -12, 12, 30]) box(ctx, lx - 8, -28, 16, 30, 7, fur);
    blob(ctx, 0, -42, 46, 32, fur);
    shape(ctx, [[2, -116 + hy], [10, -150 + hy], [26, -124 + hy]], fur); shape(ctx, [[40, -124 + hy], [56, -148 + hy], [62, -112 + hy]], fur);
    blob(ctx, 32, -94 + hy, 38, 34, fur);
  });
  ctx.strokeStyle = dark; ctx.lineWidth = 6; ctx.lineCap = 'round';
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
function restoreVeil(ctx, S, cx, cy, keep) {
  const w = S.won, R = 1500, r = w >= 0 ? R * ease(w / 0.9) : 0;
  if (r >= R) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(-80, -80, 880, 1440); if (r > 0) ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
  ctx.globalAlpha = 0.55; ctx.fillStyle = '#B9AE9E'; ctx.fill('evenodd'); // a dusty film; a 'saturation' blend looked greyer but doubled the slow-phone frame time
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


// ======================================================================================================
// Fix & Rescue
// ======================================================================================================
const HAND = '#FFD8B5', TOY_GREY = '#B8C2D6', TOY_DARK = '#7D89A6', WOOD = '#D99A5B', WOOD_DARK = '#B97A42', WALL_WARM = '#FFE7C7', RAIL = '#8A5A3B';
const PARK_SKY = '#9FE3FF', ROOM = '#FFE7C7';
/** The face a friend shows before its picture is fixed: sad, or watching while the player draws. */
const before = (S) => (S.mood === 'draw' ? 'draw' : 'sad');
/** A friend's face: happy once the picture is alive, else its before face. */
const moodOf = (S, from = 0) => (S.won >= from ? 'happy' : before(S));

/** Patch, the cream puppy of Brightbrook: the puppy with a blue plaster on its front paw. */
function patch(ctx, x, y, t, mood, k = 1, dir = 1, wag = 0.3) {
  puppy(ctx, x, y, t, mood, k, dir, 0, wag);
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k);
  ctx.fillStyle = SKY; ctx.beginPath(); ctx.ellipse(38, -14, 13, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = WHITE; ctx.fillRect(34, -17, 2, 6); ctx.fillRect(40, -17, 2, 6);
  ctx.restore();
}
/** The owner's arm reaching in from the right edge, hand at (hx, hy). */
function ownerHand(ctx, hx, hy) {
  sticker(() => { stick(ctx, [[780, hy - 80], [hx + 40, hy - 6]], 58, VIOLET); blob(ctx, hx + 6, hy, 34, 28, HAND, 0.2); blob(ctx, hx - 24, hy - 14, 12, 18, HAND, -0.5); });
}
/** Little "z"s drifting up from (x, y) while something sleeps. */
function snore(ctx, t, x, y) {
  ctx.save(); ctx.fillStyle = NAVY; ctx.textAlign = 'center';
  for (let i = 0; i < 3; i++) { const a = (t * 0.6 + i / 3) % 1; ctx.globalAlpha = Math.sin(a * Math.PI); ctx.font = `bold ${26 + a * 22}px sans-serif`; ctx.fillText('z', x + a * 50 + Math.sin(a * 6) * 8, y - a * 130); }
  ctx.restore();
}
/** A musical note glyph at (x, y). */
function note(ctx, x, y, s, color) { sticker(() => { blob(ctx, x, y, s * 0.55, s * 0.42, color, -0.4); stick(ctx, [[x + s * 0.45, y - s * 0.1], [x + s * 0.45, y - s * 1.4], [x + s * 0.95, y - s * 1.1]], s * 0.22, color); }); }

/** The playroom: a warm wall with a window, a wooden floor and a round rug. */
function playroom(ctx) {
  sticker(() => { box(ctx, 470, 360, 190, 170, 16, SKY); });
  ctx.fillStyle = WHITE; ctx.fillRect(560, 360, 10, 170); ctx.fillRect(470, 440, 190, 10);
  sticker(() => blob(ctx, 520, 410, 30, 16, WHITE));
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let x = 20; x < 720; x += 90) ctx.fillRect(x, 230, 34, 660);
  sticker(() => box(ctx, -40, 880, 800, 500, 0, WOOD));
  ctx.fillStyle = WOOD_DARK; for (let y = 950; y < 1280; y += 70) ctx.fillRect(0, y, 720, 5);
  ctx.fillStyle = '#FF9EC4'; ctx.beginPath(); ctx.ellipse(360, 1010, 300, 60, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#FFC3DA'; ctx.beginPath(); ctx.ellipse(360, 1010, 220, 40, 0, 0, 7); ctx.fill();
  sticker(() => { box(ctx, 40, 780, 70, 100, 10, SUNNY); box(ctx, 50, 720, 50, 60, 10, MINT); blob(ctx, 660, 850, 30, 30, CORAL); });
}
/** A grey wind-up mouse with its wheels on (x, y); dir 1 faces right. */
function windupMouse(ctx, x, y, t, mood, dir = 1, roll = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  shadow(ctx, 0, 4, 90);
  sticker(() => {
    stick(ctx, [[-86, -40], [-130, -30], [-140, -60], [-118, -76]], 9, BLUSH);
    for (const wx of [-48, 48]) blob(ctx, wx, -14, 18, 18, TOY_DARK);
    blob(ctx, 0, -62, 96, 58, TOY_GREY);
    blob(ctx, 52, -112, 30, 30, TOY_GREY); blob(ctx, 52, -112, 17, 17, BLUSH);
    shape(ctx, [[70, -82], [126, -56], [72, -40]], TOY_GREY);
  });
  ctx.fillStyle = BLUSH; ctx.beginPath(); ctx.arc(126, -56, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = WHITE; ctx.lineWidth = 4; for (const wx of [-48, 48]) { ctx.beginPath(); ctx.moveTo(wx, -14); ctx.lineTo(wx + Math.cos(roll) * 14, -14 + Math.sin(roll) * 14); ctx.stroke(); }
  ctx.scale(dir, 1); face(ctx, 74 * dir, -70, 30, mood, t, null);
  ctx.restore();
}
/** A toy robot standing on (x, y) with its left arm; eyes light up when on. */
function robot(ctx, x, y, t, mood, on = 0) {
  ctx.save(); ctx.translate(x, y);
  shadow(ctx, 0, 4, 90);
  sticker(() => {
    box(ctx, -60, -60, 40, 60, 10, TOY_DARK); box(ctx, 20, -60, 40, 60, 10, TOY_DARK);
    stick(ctx, [[-80, -210], [-130, -110]], 26, TOY_GREY);
    box(ctx, -80, -250, 160, 200, 22, TOY_GREY);
    box(ctx, -60, -370, 120, 110, 24, TOY_GREY);
    stick(ctx, [[0, -370], [0, -410]], 8, TOY_DARK); blob(ctx, 0, -418, 14, 14, on ? CORAL : TOY_DARK);
  });
  for (let i = 0; i < 3; i++) { const lit = on && Math.floor(t * 4 + i) % 3 === 0; box(ctx, -44 + i * 32, -200, 24, 24, 6, lit ? [MINT, SUNNY, CORAL][i] : TOY_DARK); }
  box(ctx, -46, -350, 92, 60, 16, on ? '#2A3A6B' : '#5A6480');
  face(ctx, 0, -330, 46, mood, t, null);
  ctx.restore();
}
/** A music box with its lid open; spin turns the dancer on top. */
function musicBox(ctx, t, spin, mood) {
  shadow(ctx, 360, 902, 170);
  sticker(() => { box(ctx, 220, 760, 280, 140, 18, CORAL); shape(ctx, [[220, 760], [250, 600], [530, 600], [500, 760]], '#FF7FB0'); });
  ctx.fillStyle = SUNNY; ctx.fillRect(220, 800, 280, 12); ctx.beginPath(); ctx.arc(360, 850, 16, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(360, 760); ctx.scale(Math.cos(spin) || 0.01, 1);
  sticker(() => { stick(ctx, [[0, 0], [0, -40]], 8, HAND); shape(ctx, [[-46, -40], [46, -40], [14, -72], [-14, -72]], BLUSH); box(ctx, -12, -110, 24, 42, 10, BLUSH); stick(ctx, [[-10, -100], [-40, -130]], 7, HAND); stick(ctx, [[10, -100], [40, -130]], 7, HAND); blob(ctx, 0, -134, 22, 22, HAND); });
  ctx.restore();
  face(ctx, 360, -134 + 760, 22, mood, t, null);
}
/** A toy steam train centred at (x, y), tilted by rot; dir 1 faces right. */
function toyTrain(ctx, x, y, rot, t, mood) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  shadow(ctx, 0, 6, 100);
  sticker(() => {
    for (const wx of [-60, 0, 60]) blob(ctx, wx, -10, 22, 22, NAVY);
    box(ctx, -100, -100, 200, 80, 16, CORAL); box(ctx, -100, -170, 80, 80, 12, SKY); box(ctx, 34, -150, 34, 52, 8, NAVY);
    blob(ctx, 100, -60, 30, 36, SUNNY);
  });
  face(ctx, 100, -64, 30, mood, t, null);
  ctx.restore();
}
/** The chimney top of a toy train placed at (x, y) with tilt rot. */
const chimneyOf = (x, y, rot) => [x + Math.cos(rot) * 51 - Math.sin(rot) * -150, y + Math.sin(rot) * 51 + Math.cos(rot) * -150];

// ---------- chapter 3: a cosy house and its backyard ----------
const COSY = '#FFDCC4', RAIN_SKY = '#C7C2EE', CARDBOARD = '#E2A86A', CARDBOARD_DARK = '#B97A42';
const GREY_FUR = '#B8C2D6', GREY_DARK = '#8C97B0', CREAM_FUR = '#FFF1D6', CREAM_DARK = '#E8C98F', LILAC_FUR = '#CDB8FF', LILAC_DARK = '#A68CF0', WHITE_FUR = '#FFFFFF';
/** A cosy room: peach wall with lilac stripes, a lilac curtained window, a wooden floor from y = 900 and a round rug. */
function cosy(ctx) {
  ctx.fillStyle = 'rgba(183,155,255,0.18)'; for (let x = 30; x < 720; x += 110) ctx.fillRect(x, 220, 40, 680);
  sticker(() => { box(ctx, 90, 330, 190, 170, 18, '#BFE9FF'); }); ctx.fillStyle = WHITE; ctx.fillRect(180, 330, 10, 170); ctx.fillRect(90, 410, 190, 10);
  sticker(() => { shape(ctx, [[70, 310], [150, 310], [110, 520], [70, 520]], '#B79BFF'); shape(ctx, [[220, 310], [300, 310], [300, 520], [260, 520]], '#B79BFF'); box(ctx, 56, 296, 258, 22, 10, WOOD_DARK); });
  sticker(() => box(ctx, -40, 900, 800, 500, 0, WOOD));
  ctx.fillStyle = WOOD_DARK; for (let y = 960; y < 1280; y += 70) ctx.fillRect(0, y, 720, 5);
  ctx.fillStyle = '#C9A6FF'; ctx.beginPath(); ctx.ellipse(360, 1030, 290, 58, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#E2D2FF'; ctx.beginPath(); ctx.ellipse(360, 1030, 210, 38, 0, 0, 7); ctx.fill();
  sticker(() => { box(ctx, 610, 800, 70, 100, 12, '#FF9EC4'); blob(ctx, 645, 780, 30, 22, MINT); blob(ctx, 630, 760, 16, 12, MINT); });
}
/** The backyard: a lilac sky, a picket fence, grass from y = 900; wet adds puddles. */
function backyard(ctx, wet = true) {
  dots(ctx);
  ctx.fillStyle = '#B5E8C8'; ctx.beginPath(); ctx.ellipse(500, 900, 330, 90, 0, 0, 7); ctx.fill();
  sticker(() => { stick(ctx, [[-20, 820], [740, 820]], 10, FENCE); for (let x = 40; x < 720; x += 90) box(ctx, x - 9, 760, 18, 140, 7, FENCE); });
  sticker(() => box(ctx, -40, 900, 800, 500, 0, GRASS));
  if (wet) { ctx.fillStyle = 'rgba(150,140,230,0.45)'; for (const [x, y, r] of [[140, 1020, 70], [560, 1100, 90]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, 7); ctx.fill(); } }
  sticker(() => { tuft(ctx, 40, 900, MINT); tuft(ctx, 680, 900, MINT); bloom(ctx, 160, 1150, 15, '#B79BFF'); bloom(ctx, 600, 1010, 16, CORAL); });
  front(ctx, MINT, '#B79BFF');
}
/** Little purr waves rising beside a happy cat. */
function purr(ctx, w, x, y) { ctx.strokeStyle = 'rgba(138,107,240,0.8)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = (w * 0.8 + i / 3) % 1; ctx.globalAlpha = 1 - a; ctx.beginPath(); ctx.arc(x + a * 20, y - a * 60, 10 + i * 4, -0.8, 0.8); ctx.stroke(); } ctx.globalAlpha = 1; }

// ---------- chapter 4: a rainy day that turns sunny ----------
const RAINY = '#AFC0E2', FROG = '#5FD068', FROG_DARK = '#2FA24A', BOOT = '#FF5C6C', COAT = '#FFD23D', PUDDLE = 'rgba(79,160,245,0.55)';
/** A round green frog with its feet on (x, y); dir 1 faces right; jump (0-1) stretches its legs. */
function frog(ctx, x, y, t, mood, k = 1, dir = 1, jump = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 50);
  sticker(() => {
    for (const s of [-1, 1]) { blob(ctx, s * 38, -14 + jump * 10, 22, 12 + jump * 10, FROG_DARK); }
    blob(ctx, 0, -46, 52, 40, FROG);
    for (const s of [-1, 1]) blob(ctx, s * 24, -86, 20, 20, FROG);
  });
  for (const s of [-1, 1]) { ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(s * 24, -88, 12, 0, 7); ctx.fill(); ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(s * 24 + 3, -86, 6, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#C8F5B8'; ctx.beginPath(); ctx.ellipse(0, -34, 32, 20, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = NAVY; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); if (mood === 'happy') ctx.arc(0, -60, 16, 0.3, Math.PI - 0.3); else ctx.arc(0, -46, 12, Math.PI + 0.4, -0.4); ctx.stroke();
  ctx.fillStyle = BLUSH; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 34, -58, 7, 4, 0, 0, 7); ctx.fill(); }
  borderScale(was); ctx.restore();
}
/** A rainy street: a blue-grey sky, a house wall on the left with a roof edge, a pavement and road from y = 900. */
function rainyStreet(ctx, house = true) {
  dots(ctx);
  if (house) sticker(() => { box(ctx, -30, 420, 220, 480, 10, '#FFE9C7'); shape(ctx, [[-50, 440], [210, 440], [190, 400], [-30, 400]], '#7E8BC9'); box(ctx, 40, 560, 90, 90, 12, '#BFE9FF'); });
  sticker(() => box(ctx, -40, 900, 800, 500, 0, '#8FD4A0'));
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; for (const [x, y, r] of [[200, 1040, 80], [560, 1120, 90]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, 7); ctx.fill(); }
  sticker(() => { tuft(ctx, 690, 900, MINT); bloom(ctx, 620, 1020, 15, SUNNY); bloom(ctx, 90, 1150, 14, CORAL); });
  front(ctx, MINT, SKY);
}
/** The sun coming out once the rain stops (a: 0-1). */
function sunOut(ctx, a, x = 600, y = 560) { if (a <= 0) return; ctx.globalAlpha = a; sticker(() => blob(ctx, x, y + (1 - a) * 80, 52, 52, SUNNY)); ctx.globalAlpha = 1; }
/** Rain falling over [x0, x1] (fade 0-1 stops it); stop(x) is the top of a roof at x, or null. */
function rainOver(ctx, S, x0, x1, fade, stop) {
  if (fade >= 1) return; ctx.fillStyle = '#4F8FE6'; ctx.globalAlpha = 1 - fade;
  for (let i = 0; i < 14; i++) { const x = x0 + (i + 0.5) * (x1 - x0) / 14, y = 300 + (S.t * 560 + i * 131) % 620, r = stop && stop(x); if (r != null && y > r - 10) continue; if (y > 905) continue; ctx.beginPath(); ctx.ellipse(x, y, 5, 12, 0, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}
/** A small child in a yellow raincoat with its feet on (0, 0); wave (0-1) lifts an arm. */
function kid(ctx, t, mood, wave = 0, coat = COAT) {
  shadow(ctx, 0, 4, 50);
  const a = wave ? -1.2 - Math.sin(t * 8) * 0.4 * wave : 0.3;
  sticker(() => {
    box(ctx, -26, -40, 20, 42, 8, NAVY); box(ctx, 6, -40, 20, 42, 8, NAVY);
    shape(ctx, [[-40, -40], [40, -40], [30, -130], [-30, -130]], coat);
    stick(ctx, [[-26, -120], [-50, -70]], 16, coat);
    stick(ctx, [[26, -120], [26 + Math.cos(a) * 52, -120 + Math.sin(a) * 52]], 16, coat);
    blob(ctx, 0, -168, 42, 42, '#FFD8B5');
    shape(ctx, [[-46, -170], [0, -222], [46, -170]], coat);
  });
  face(ctx, 0, -160, 40, mood, t, null);
}

// ---------- chapter 5: beach clean-up (noon, turquoise and sand) ----------
const BEACH_SKY = '#6FE0F0', SEA_BAND = '#36B8E8', CASTLE = '#F2C46B', CASTLE_DARK = '#D9A24A', DRY_STAR = '#E9B98E';
/** The beach at noon: a turquoise sky, the sea from y = 660, sand from y = 880; dune adds a sand hill on the left. */
function beach(ctx, dune = false) {
  dots(ctx);
  sticker(() => blob(ctx, 600, 540, 50, 50, SUNNY));
  sticker(() => { blob(ctx, 150, 580, 60, 26, WHITE); blob(ctx, 196, 566, 44, 30, WHITE); });
  ctx.fillStyle = SEA_BAND; ctx.fillRect(0, 660, 720, 240);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; for (const [x, y, r] of [[120, 700, 50], [420, 740, 70], [640, 690, 40], [260, 800, 44]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.16, 0, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-40, 1400); ctx.lineTo(-40, 890); for (let x = -40; x <= 760; x += 40) ctx.quadraticCurveTo(x + 20, 872, x + 40, 884); ctx.lineTo(760, 1400); ctx.closePath(); ctx.fillStyle = SAND; ctx.fill();
  ctx.strokeStyle = WHITE; ctx.lineWidth = 6; ctx.stroke();
  if (dune) sticker(() => blob(ctx, 40, 880, 210, 82, SAND));
  ctx.fillStyle = 'rgba(217,162,74,0.25)'; for (const [x, y, r] of [[150, 1020, 60], [520, 1110, 80], [640, 980, 40]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, 7); ctx.fill(); }
  sticker(() => { shellPink(ctx, 120, 1060); shellPink(ctx, 600, 1150); blob(ctx, 330, 1180, 14, 10, '#FFC9A3'); });
  front(ctx, '#F7C873', CORAL);
}
/** A side-view sea turtle with its feet on (x, y), facing right; roll 1 lies it on its back. */
function seaTurtle(ctx, x, y, t, mood, k = 1, roll = 0) {
  const cy = y - 44 * k, a = roll * Math.PI, wig = roll > 0.5 ? Math.sin(t * 14) * 0.5 : Math.sin(t * 4) * 0.2;
  ctx.save(); ctx.translate(x, cy); ctx.rotate(a); ctx.scale(k, k); const was = borderScale(1 / k);
  if (roll < 0.5) shadow(ctx, 0, 44, 70);
  sticker(() => {
    blob(ctx, -50, 30, 28, 12, MINT, 0.5 + wig); blob(ctx, 46, 32, 30, 12, MINT, -0.5 - wig);
    blob(ctx, 84, 6, 28, 24, MINT);
    blob(ctx, 0, 0, 74, 46, SEAWEED); box(ctx, -70, 10, 140, 26, 12, '#FFE9A8');
  });
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; for (const [a2, b] of [[0, -18], [-34, -6], [34, -6]]) { ctx.beginPath(); ctx.ellipse(a2, b, 16, 11, 0, 0, 7); ctx.fill(); }
  borderScale(was); ctx.restore();
  const hx = 86 * k, hy = 2 * k;
  face(ctx, x + hx * Math.cos(a) - hy * Math.sin(a), cy + hx * Math.sin(a) + hy * Math.cos(a), 24 * k, mood, t, null);
}
/** A standing seagull with its feet on (x, y); dir 1 faces right; flap beats its wing, salute lifts it to its brow. */
function gull(ctx, x, y, t, mood, k = 1, dir = 1, flap = 0, salute = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 40);
  sticker(() => {
    stick(ctx, [[-10, -34], [-10, 0]], 7, ORANGE); stick(ctx, [[10, -34], [10, 0]], 7, ORANGE);
    shape(ctx, [[-40, -70], [-78, -86], [-68, -54]], TOY_GREY);
    blob(ctx, 0, -66, 46, 34, WHITE);
    blob(ctx, 30, -112, 28, 26, WHITE);
    shape(ctx, [[52, -114], [84, -104], [52, -98]], SUNNY);
    ctx.save(); ctx.translate(-6, -76); ctx.rotate(-0.2 - flap * Math.abs(Math.sin(t * 14)) * 0.9 - salute * 2.2); blob(ctx, -22, 8, 36, 16, TOY_GREY, 0.2); ctx.restore();
  });
  ctx.scale(dir, 1); face(ctx, 32 * dir, -112, 26, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A yellow duck swim ring floating at (x, y). */
function duckFloat(ctx, x, y) {
  sticker(() => { blob(ctx, x, y, 52, 18, SUNNY); blob(ctx, x + 44, y - 30, 18, 18, SUNNY); shape(ctx, [[x + 58, y - 34], [x + 78, y - 28], [x + 58, y - 22]], ORANGE); });
  ctx.fillStyle = SEA_BAND; ctx.beginPath(); ctx.ellipse(x - 4, y - 3, 24, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(x + 48, y - 34, 4, 0, 7); ctx.fill();
}
/** Litter: 0 a can, 1 a paper ball, 2 a bottle, centred on (0, 0). */
function litter(ctx, kind) {
  sticker(() => { if (kind === 0) { box(ctx, -14, -22, 28, 44, 8, TOY_GREY); box(ctx, -14, -6, 28, 12, 0, CORAL); } else if (kind === 1) blob(ctx, 0, 0, 20, 18, WHITE); else { box(ctx, -11, -26, 22, 50, 8, '#8FE3C0'); box(ctx, -6, -36, 12, 14, 4, '#8FE3C0'); } });
}

// ---------- chapter 6: garden glow-up (spring, pink and leaf green) ----------
const SPRING_SKY = '#C6F0FF', LEAF = '#8EDB6E', PINKY = '#FF8FC8', SOIL = '#C9A77C', PETAL = '#FFC93D', SEED = '#8B5A3C';
/** The spring garden: a pale sky, a soft hill, flower beds and grass from y = 900. */
function springGarden(ctx, sun = [600, 540]) {
  dots(ctx);
  if (sun) sticker(() => blob(ctx, sun[0], sun[1], 48, 48, SUNNY));
  sticker(() => { blob(ctx, 150, 600, 58, 26, WHITE); blob(ctx, 196, 586, 44, 30, WHITE); });
  ctx.fillStyle = '#B5E8A0'; ctx.beginPath(); ctx.ellipse(520, 900, 340, 120, 0, 0, 7); ctx.fill();
  sticker(() => box(ctx, -40, 900, 800, 500, 0, LEAF));
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; for (const [x, y, r] of [[130, 1020, 60], [480, 1120, 80], [650, 990, 40]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.35, 0, 0, 7); ctx.fill(); }
  sticker(() => { tuft(ctx, 40, 900, GRASS); tuft(ctx, 690, 900, GRASS); bloom(ctx, 120, 1000, 15, PINKY); bloom(ctx, 590, 1040, 16, SUNNY); bloom(ctx, 330, 1150, 14, VIOLET); });
  front(ctx, GRASS, PINKY);
}
/** A small songbird sitting with its feet on (x, y); dir 1 faces right; flap beats its wing, sing opens its beak. */
function songbird(ctx, x, y, t, color, mood, dir = 1, flap = 0, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  sticker(() => {
    stick(ctx, [[-6, -14], [-6, 0]], 5, ORANGE); stick(ctx, [[6, -14], [6, 0]], 5, ORANGE);
    shape(ctx, [[-22, -32], [-50, -46], [-46, -22]], color);
    blob(ctx, 0, -32, 28, 22, color); blob(ctx, 18, -60, 20, 19, color);
    shape(ctx, [[34, -64], [50, -58], [34, -52]], ORANGE);
    ctx.save(); ctx.translate(-4, -40); ctx.rotate(-0.2 - flap * Math.abs(Math.sin(t * 16)) * 1.1); blob(ctx, -12, 6, 20, 11, WHITE); ctx.restore();
  });
  ctx.scale(dir, 1); face(ctx, 18 * dir, -60, 20, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A sunflower head at (x, y), turned by rot. */
function sunflowerHead(ctx, x, y, r, t, mood, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  sticker(() => { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + Math.sin(t * 2) * 0.03; blob(ctx, Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.42, r * 0.2, PETAL, a); } blob(ctx, 0, 0, r * 0.62, r * 0.62, SEED); });
  ctx.rotate(-rot * 0.4); face(ctx, 0, 0, r * 0.7, mood, t, null); ctx.restore();
}
/** A garden fence: two rails and posts; low false leaves the lower rail out between x 240 and 480. */
function gardenFence(ctx, low = true) {
  sticker(() => {
    stick(ctx, [[-20, 790], [740, 790]], 18, FENCE);
    if (low) stick(ctx, [[-20, 850], [740, 850]], 18, FENCE); else { stick(ctx, [[-20, 850], [250, 850]], 18, FENCE); stick(ctx, [[470, 850], [740, 850]], 18, FENCE); }
    for (const x of [100, 240, 480, 620]) { box(ctx, x - 14, 740, 28, 168, 8, FENCE); shape(ctx, [[x - 14, 742], [x, 722], [x + 14, 742]], FENCE); }
  });
}
/** A little striped bee at (x, y). */
function bee(ctx, x, y, t, mood) {
  sticker(() => { blob(ctx, x - 8, y - 18, 12, 16, WHITE, -0.4 + Math.sin(t * 30) * 0.4); blob(ctx, x + 8, y - 18, 12, 16, WHITE, 0.4 - Math.sin(t * 30) * 0.4); blob(ctx, x, y, 22, 17, SUNNY); });
  ctx.fillStyle = NAVY; ctx.fillRect(x - 8, y - 15, 6, 30); ctx.fillRect(x + 4, y - 15, 6, 30);
  face(ctx, x + 12, y - 2, 14, mood, t, null);
}
/** A lily pad with a pink flower opening (open 0-1). */
function lily(ctx, x, y, open, r = 34) {
  sticker(() => blob(ctx, x, y, r, r * 0.42, GRASS));
  if (open > 0) sticker(() => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5 * open; blob(ctx, x + Math.cos(a) * 12 * open, y - 8 + Math.sin(a) * 12 * open, 9, 15 * open + 4, PINKY, a + Math.PI / 2); } });
}

// ---------- chapter 7: farm friends (golden afternoon) ----------
const GOLD_SKY = '#FFE0A3', FARM_GRASS = '#9CCF5E', HAY = '#F5C842', HAY_DARK = '#D9A21F', PONY = '#D9925A', MANE = '#7A4A2A', COW_SPOT = '#3B3552';
/** The farm in the golden afternoon: a low sun, a hill, the red barn at barnX (or none), grass from y = 900. */
function goldenFarm(ctx, barnX = null) {
  dots(ctx);
  ctx.fillStyle = 'rgba(255,190,90,0.35)'; ctx.beginPath(); ctx.arc(610, 560, 120, 0, 7); ctx.fill();
  sticker(() => blob(ctx, 610, 560, 50, 50, '#FFB347'));
  sticker(() => { blob(ctx, 140, 590, 56, 24, WHITE); blob(ctx, 184, 576, 42, 28, WHITE); });
  ctx.fillStyle = '#B9DB7A'; ctx.beginPath(); ctx.ellipse(220, 900, 320, 110, 0, 0, 7); ctx.fill();
  if (barnX != null) sticker(() => { box(ctx, barnX, 720, 170, 180, 8, BARN); shape(ctx, [[barnX - 18, 732], [barnX + 85, 640], [barnX + 188, 732]], '#B8323A'); box(ctx, barnX + 50, 800, 70, 100, 6, FENCE); stick(ctx, [[barnX + 50, 800], [barnX + 120, 900]], 6, '#B8323A'); stick(ctx, [[barnX + 120, 800], [barnX + 50, 900]], 6, '#B8323A'); });
  sticker(() => box(ctx, -40, 900, 800, 500, 0, FARM_GRASS));
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; for (const [x, y, r] of [[120, 1010, 60], [470, 1120, 80], [640, 980, 44]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.4, 0, 0, 7); ctx.fill(); }
  sticker(() => { tuft(ctx, 60, 900, GRASS); tuft(ctx, 420, 900, GRASS); bloom(ctx, 140, 1000, 15, SUNNY); bloom(ctx, 560, 1030, 16, CORAL); });
  front(ctx, GRASS, SUNNY);
}
/** A black-and-white cow with its feet on (x, y), facing right; chew (0-1) bobs its head down to eat. */
function cow(ctx, x, y, t, mood, k = 1, dir = 1, chew = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 80);
  const hy = chew * (30 + Math.sin(t * 8) * 6);
  ctx.strokeStyle = WHITE; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-82, -100); ctx.quadraticCurveTo(-110, -70 + Math.sin(t * 3) * 10, -100, -40); ctx.stroke();
  sticker(() => {
    for (const lx of [-56, -28, 30, 56]) box(ctx, lx - 11, -50, 22, 52, 8, WHITE);
    blob(ctx, 0, -86, 90, 50, WHITE);
    shape(ctx, [[60, -150 + hy], [52, -176 + hy], [74, -152 + hy]], '#FFE9A8'); shape(ctx, [[104, -150 + hy], [114, -176 + hy], [118, -148 + hy]], '#FFE9A8');
    blob(ctx, 88, -118 + hy, 42, 38, WHITE); blob(ctx, 62, -140 + hy, 18, 9, WHITE, -0.5);
    blob(ctx, 100, -94 + hy, 30, 20, '#FFC2D1');
  });
  ctx.fillStyle = COW_SPOT; for (const [a, b, r] of [[-40, -96, 22], [12, -70, 16], [40, -110, 12], [-66, -70, 10]]) { ctx.beginPath(); ctx.ellipse(a, b, r, r * 0.8, 0.3, 0, 7); ctx.fill(); }
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(94, -94 + hy, 3.5, 0, 7); ctx.arc(108, -94 + hy, 3.5, 0, 7); ctx.fill();
  ctx.scale(dir, 1); face(ctx, 82 * dir, -124 + hy, 30, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A pony with its hooves on (x, y), facing right; prance (0-1) lifts its front legs; limp bends one hoof up. */
function pony(ctx, x, y, t, mood, k = 1, dir = 1, prance = 0, limp = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 76);
  const lift = prance * Math.abs(Math.sin(t * 7)) * 30;
  ctx.save(); ctx.translate(0, -lift * 0.4); ctx.rotate(-prance * 0.08);
  sticker(() => {
    stick(ctx, [[-70, -100], [-104, -60 + Math.sin(t * 4) * 8], [-96, -30]], 18, MANE);
    box(ctx, -60, -70, 20, 70, 8, PONY); box(ctx, -34, -70, 20, 70, 8, PONY);
    box(ctx, 34, -70 - lift, 20, 70 - limp * 22, 8, PONY); box(ctx, 58, -70 - lift * 0.6, 20, 70, 8, PONY);
    blob(ctx, 0, -100, 82, 42, PONY);
    stick(ctx, [[54, -110], [84, -170]], 40, PONY);
    blob(ctx, 104, -176, 40, 30, PONY, 0.5); blob(ctx, 126, -158, 22, 18, '#F2C1A0');
    shape(ctx, [[76, -204], [82, -236], [96, -206]], PONY);
    stick(ctx, [[70, -200], [56, -160], [50, -120]], 16, MANE);
  });
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(130, -160, 3, 0, 7); ctx.fill();
  ctx.scale(dir, 1); face(ctx, 100 * dir, -182, 26, mood, t, null); ctx.restore();
  borderScale(was); ctx.restore();
}
/** A farm water pump at x 160: its body, the spout over x 260 and a pivot at (200, 640). */
function pump(ctx) {
  sticker(() => { box(ctx, 130, 640, 60, 270, 14, '#5B8FD9'); box(ctx, 120, 620, 80, 40, 14, '#3F6FB8'); stick(ctx, [[190, 700], [250, 700], [256, 730]], 20, '#3F6FB8'); blob(ctx, 200, 636, 12, 12, NAVY); });
}

// ---------- chapter 8: snowy fix (dusk, warm windows) ----------
const DUSK_SKY = '#7C8FE0', SNOW = '#F2F7FF', SNOW_SHADE = '#D5E2F7', WARM = '#FFB347', SCARF = '#FF5C6C', BLUEBIRD = '#6FB8FF';
/** A snowy evening: a dusk sky, far houses with warm windows, snow from y = 900; slope [x0, y0, x1, y1] adds a hill. */
function duskSnow(ctx, slope = null) {
  const g = ctx.createLinearGradient(0, 300, 0, 900); g.addColorStop(0, DUSK_SKY); g.addColorStop(1, '#C9B6F0'); ctx.fillStyle = g; ctx.fillRect(0, 300, 720, 600);
  dots(ctx);
  sticker(() => blob(ctx, 600, 520, 40, 40, '#FFF3C4'));
  sticker(() => { for (const [x, h] of [[60, 120], [180, 90], [520, 110], [650, 80]]) { box(ctx, x - 50, 900 - h, 100, h, 8, '#9C8FD9'); shape(ctx, [[x - 60, 908 - h], [x, 860 - h], [x + 60, 908 - h]], '#6F63C9'); } });
  ctx.fillStyle = WARM; for (const [x, h] of [[60, 120], [180, 90], [520, 110], [650, 80]]) { ctx.fillRect(x - 30, 930 - h, 22, 22); ctx.fillRect(x + 8, 930 - h, 22, 22); }
  sticker(() => box(ctx, -40, 900, 800, 500, 0, SNOW));
  if (slope) { const [x0, y0, x1, y1] = slope; sticker(() => shape(ctx, [[-40, y0], [x0, y0], [x1, y1], [760, y1], [760, 1400], [-40, 1400]], SNOW)); }
  ctx.fillStyle = 'rgba(160,180,230,0.35)'; for (const [x, y, r] of [[140, 1030, 70], [500, 1120, 90], [640, 990, 44]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.25, 0, 0, 7); ctx.fill(); }
  front(ctx, '#9FD3C7', SCARF);
}
/** A snowman with its base on (x, y), no arms; hat tips the hat (0-1). */
function snowman2(ctx, x, y, t, mood, k = 1, tip = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 90);
  sticker(() => { blob(ctx, 0, -80, 92, 82, WHITE); blob(ctx, 0, -210, 68, 62, WHITE); blob(ctx, 0, -318, 52, 48, WHITE); stick(ctx, [[-44, -262], [44, -262]], 18, SCARF); stick(ctx, [[30, -258], [44, -210]], 16, SCARF); });
  ctx.fillStyle = NAVY; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, -230 + i * 34, 6, 0, 7); ctx.fill(); }
  sticker(() => shape(ctx, [[2, -318], [52, -306], [2, -300]], ORANGE));
  ctx.save(); ctx.translate(0, -356 - tip * 40); ctx.rotate(-tip * 0.5); sticker(() => { box(ctx, -50, -6, 100, 14, 6, NAVY); box(ctx, -32, -62, 64, 60, 8, NAVY); box(ctx, -32, -22, 64, 12, 0, SCARF); }); ctx.restore();
  face(ctx, -6, -326, 40, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A woolly hat (a beanie) whose rim is on (0, 0), w wide. */
function beanie(ctx, w, color = SCARF) {
  sticker(() => { blob(ctx, 0, -w * 0.32, w * 0.5, w * 0.42, color); box(ctx, -w * 0.55, -w * 0.12, w * 1.1, w * 0.24, w * 0.1, WHITE); blob(ctx, 0, -w * 0.78, w * 0.16, w * 0.16, WHITE); });
}
/** A snowflake with six arms, its middle at (x, y). */
function flake(ctx, x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  for (const [c, lw] of [[WHITE, 18], ['#9FD8FF', 8]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate(i * Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r); ctx.moveTo(0, -r * 0.55); ctx.lineTo(-r * 0.25, -r * 0.8); ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.25, -r * 0.8); ctx.stroke(); ctx.restore(); } }
  ctx.restore();
}

// ---------- chapter 9: ocean rescue (under the sea, then the lighthouse at night) ----------
const OCEAN = '#4FC0F5', NIGHT_SEA = '#22306E', GLASS_SEA = 'rgba(200,240,255,0.55)', DOLPHIN = '#6FA8E8', OCTO = '#FF7FB0', SUB = '#FFC93D';
/** The sea seen from above the water: sky, the sea from y = 700; night darkens it and adds stars; rocks adds rocks on the right. */
function openSea(ctx, night = false, rocks = false) {
  const g = ctx.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, night ? '#1B2257' : '#8FE3FF'); g.addColorStop(1, night ? '#3A3F8F' : '#C9F2FF'); ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 700);
  if (night) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 22; i++) { ctx.beginPath(); ctx.arc((i * 197 + 40) % 720, 330 + (i * 131) % 330, 2 + i % 3, 0, 7); ctx.fill(); } sticker(() => blob(ctx, 600, 470, 34, 34, '#FFF3C4')); }
  else { dots(ctx, 0, 700); sticker(() => blob(ctx, 600, 520, 46, 46, SUNNY)); sticker(() => { blob(ctx, 150, 560, 56, 24, WHITE); blob(ctx, 194, 546, 42, 28, WHITE); }); }
  const s = ctx.createLinearGradient(0, 700, 0, 1280); s.addColorStop(0, night ? '#2B3C8F' : '#36B8E8'); s.addColorStop(1, night ? NIGHT_SEA : '#1F7FD0'); ctx.fillStyle = s; ctx.fillRect(0, 700, 720, 580);
  ctx.fillStyle = night ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.25)'; for (const [x, y, r] of [[120, 760, 60], [430, 820, 80], [640, 900, 50], [250, 1000, 70], [560, 1120, 60]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.14, 0, 0, 7); ctx.fill(); }
  if (rocks) sticker(() => { blob(ctx, 660, 720, 90, 60, '#8C97B0'); blob(ctx, 580, 730, 50, 36, '#A8B2C8'); });
}
/** A little sailing boat floating at (x, y) with a sailor; rock (radians) tilts it. */
function boat(ctx, x, y, t, mood, rock = 0, cheer = 0, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rock); ctx.scale(k, k); const was = borderScale(1 / k);
  sticker(() => { stick(ctx, [[0, -40], [0, -210]], 8, WOOD_DARK); shape(ctx, [[6, -200], [86, -70], [6, -70]], WHITE); shape(ctx, [[-6, -180], [-60, -80], [-6, -80]], '#E8F2FF'); });
  ctx.save(); ctx.translate(-40, -30); ctx.scale(0.42, 0.42); kid(ctx, t, mood, cheer, BLUEBIRD); ctx.restore();
  sticker(() => { shape(ctx, [[-110, -40], [110, -40], [80, 20], [-80, 20]], CORAL); });
  ctx.fillStyle = WHITE; ctx.fillRect(-96, -22, 186, 8);
  borderScale(was); ctx.restore();
}
/** A dolphin with its middle at (x, y), heading along rot. */
function dolphin(ctx, x, y, rot, t, mood, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); const was = borderScale(1 / k);
  const flick = Math.sin(t * 8) * 0.25;
  sticker(() => {
    shape(ctx, [[-6, -28], [-36, -68], [24, -30]], DOLPHIN);
    ctx.save(); ctx.translate(-92, 0); ctx.rotate(flick); shape(ctx, [[0, 0], [-40, -30], [-30, 0], [-40, 30]], DOLPHIN); ctx.restore();
    blob(ctx, 0, 0, 96, 34, DOLPHIN); blob(ctx, 98, 8, 30, 12, DOLPHIN, 0.15);
    blob(ctx, 6, 20, 26, 10, DOLPHIN, 0.6);
  });
  ctx.fillStyle = '#D7ECFF'; ctx.beginPath(); ctx.ellipse(20, 16, 70, 14, 0, 0, 7); ctx.fill();
  borderScale(was); ctx.restore();
  face(ctx, x + Math.cos(rot) * 56 * k - Math.sin(rot) * -6 * k, y + Math.sin(rot) * 56 * k + Math.cos(rot) * -6 * k, 26 * k, mood, t, null);
}
/** A pink octopus sitting on (x, y); hug (0-1) wraps its arms round what sits in front of it. */
function octopus(ctx, x, y, t, mood, k = 1, hug = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 90);
  sticker(() => {
    for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, j = i % 4, ax = s * (30 + j * 22), wave = Math.sin(t * 3 + i) * 10 * (1 - hug);
      const out = [[ax * 0.5, -60], [ax * 1.1 + wave, -20], [ax * 1.6 + wave, 0], [ax * 1.9, -20 + wave]], wrap = [[ax * 0.5, -60], [s * (60 + j * 8), -60 - j * 22], [-s * 10, -40 - j * 24], [-s * 40, -60 - j * 20]];
      stick(ctx, out.map((p, q) => [p[0] + (wrap[q][0] - p[0]) * hug, p[1] + (wrap[q][1] - p[1]) * hug]), 22 - j * 2, OCTO); }
    blob(ctx, 0, -120, 74, 72, OCTO);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (const [a, b, r] of [[-30, -160, 12], [26, -168, 9], [0, -184, 7]]) { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); }
  face(ctx, 0, -110, 50, mood, t, null);
  borderScale(was); ctx.restore();
}
/** The lighthouse on its rock, its lamp at (130, 520); on lights the lamp. */
function lighthouse(ctx, on) {
  sticker(() => { blob(ctx, 120, 760, 150, 70, '#5B6480'); shape(ctx, [[80, 720], [96, 560], [164, 560], [180, 720]], WHITE); box(ctx, 90, 500, 80, 64, 12, on ? '#FFE27A' : '#5B6480'); shape(ctx, [[80, 504], [130, 450], [180, 504]], CORAL); });
  ctx.fillStyle = CORAL; ctx.fillRect(88, 620, 84, 26); ctx.fillRect(84, 680, 92, 24);
}

// ---------- chapter 10: bakery repair (warm interior, cream and strawberry) ----------
const CREAM = '#FFF1DC', COUNTER = '#E8B98A', COUNTER_DARK = '#C98F5E', BERRY = '#FF5C7A', MOUSE = '#C9C2D6', DOUGH = '#FFE3B0', CRUST = '#E8A24A', CHOC = '#6B3E2E';
/** The bakery inside: a cream wall with strawberry stripes, a shelf of bread, a counter from y = 900. */
function bakery(ctx, oven = false) {
  ctx.fillStyle = 'rgba(255,92,122,0.10)'; for (let x = 20; x < 720; x += 90) ctx.fillRect(x, 200, 44, 700);
  dots(ctx);
  sticker(() => { box(ctx, 60, 560, 250, 18, 6, COUNTER_DARK); blob(ctx, 110, 536, 40, 24, CRUST); blob(ctx, 200, 534, 46, 26, '#F2C27A'); blob(ctx, 270, 540, 30, 20, CRUST); });
  if (oven) sticker(() => { box(ctx, 520, 560, 180, 340, 22, '#B8C2D6'); box(ctx, 544, 680, 132, 120, 16, '#3B3552'); box(ctx, 560, 600, 100, 20, 8, '#7D89A6'); });
  sticker(() => { box(ctx, -40, 900, 800, 60, 10, COUNTER); box(ctx, -40, 950, 800, 400, 0, COUNTER_DARK); });
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; for (let x = 40; x < 720; x += 160) ctx.fillRect(x, 980, 100, 180);
  front(ctx, '#F2C27A', BERRY);
}
/** A grey baker mouse with its feet on (x, y), wearing a chef's hat; dir 1 faces right; lift (0-1) raises its paws. */
function bakerMouse(ctx, x, y, t, mood, k = 1, dir = 1, lift = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 50);
  ctx.strokeStyle = '#E8A0B4'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-40, -30); ctx.quadraticCurveTo(-90, -40 + Math.sin(t * 3) * 10, -80, -90); ctx.stroke();
  sticker(() => {
    blob(ctx, -20, -6, 18, 10, MOUSE); blob(ctx, 20, -6, 18, 10, MOUSE);
    blob(ctx, 0, -60, 46, 56, MOUSE); box(ctx, -30, -90, 60, 70, 16, WHITE);
    stick(ctx, [[30, -80], [44 + lift * 10, -60 - lift * 50]], 14, MOUSE);
    blob(ctx, -34, -170, 26, 26, MOUSE); blob(ctx, 34, -170, 26, 26, MOUSE);
    blob(ctx, 0, -134, 44, 40, MOUSE);
    blob(ctx, 0, -186, 34, 18, WHITE); blob(ctx, -16, -200, 18, 16, WHITE); blob(ctx, 14, -204, 20, 18, WHITE);
  });
  ctx.fillStyle = '#FFC2D1'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 34, -170, 14, 0, 7); ctx.fill(); }
  ctx.fillStyle = BERRY; ctx.beginPath(); ctx.arc(40, -126, 7, 0, 7); ctx.fill();
  ctx.scale(dir, 1); face(ctx, 6 * dir, -132, 34, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A cupcake with its base on (x, y). */
function cupcake(ctx, x, y, k = 1) {
  sticker(() => { shape(ctx, [[x - 60 * k, y - 80 * k], [x + 60 * k, y - 80 * k], [x + 44 * k, y], [x - 44 * k, y]], BERRY); blob(ctx, x, y - 96 * k, 72 * k, 34 * k, '#FFE7F0'); blob(ctx, x, y - 124 * k, 50 * k, 26 * k, '#FFE7F0'); blob(ctx, x, y - 146 * k, 26 * k, 16 * k, '#FFE7F0'); });
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4 * k; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 20 * k, y - 76 * k); ctx.lineTo(x + i * 15 * k, y - 4 * k); ctx.stroke(); }
}
/** A shop front from the street: cream wall, a striped awning, a window and a door with a bell; lit lights the window. */
function shopFront(ctx, lit) {
  dots(ctx);
  sticker(() => { box(ctx, 40, 360, 640, 560, 16, CREAM); box(ctx, 470, 700, 140, 210, 20, COUNTER_DARK); box(ctx, 90, 680, 300, 170, 16, lit ? '#FFE27A' : '#BFE9FF'); });
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? WHITE : BERRY; ctx.beginPath(); ctx.moveTo(40 + i * 80, 610); ctx.lineTo(120 + i * 80, 610); ctx.lineTo(110 + i * 80, 660); ctx.arc(80 + i * 80, 660, 30, 0, Math.PI); ctx.closePath(); ctx.fill(); }
  sticker(() => { blob(ctx, 170, 820, 40, 22, CRUST); blob(ctx, 290, 818, 44, 24, '#F2C27A'); box(ctx, 214, 760, 46, 40, 10, BERRY); });
  sticker(() => { box(ctx, -40, 900, 800, 500, 0, '#E2D2F5'); box(ctx, 340, 380, 40, 20, 6, CHOC); });
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; for (let x = 0; x < 720; x += 120) ctx.fillRect(x, 960, 4, 300);
  front(ctx, MINT, BERRY);
}

// ---------- chapter 11: forest helpers (after a storm, moss green and amber) ----------
const FOREST_SKY = '#BFE8C5', MOSS = '#5DAA5A', AMBER = '#F2A91F', FOX = '#FF8A3D', SQUIRREL = '#C0703A', HEDGE = '#9B6A45', BROOK = '#5FC8F5', CAP = '#E8484F';
/** The forest after a storm: soft light, tall trees behind, moss from y = 900; stream cuts water between x 250 and 470. */
function forest(ctx, stream = false) {
  ctx.fillStyle = 'rgba(255,240,180,0.25)'; for (const [x, w] of [[120, 80], [380, 120], [600, 70]]) { ctx.beginPath(); ctx.moveTo(x, 300); ctx.lineTo(x + w, 300); ctx.lineTo(x + w + 140, 900); ctx.lineTo(x + 60, 900); ctx.fill(); }
  dots(ctx);
  sticker(() => { for (const [x, h, c] of [[60, 420, '#3E9150'], [300, 380, '#4FA862'], [520, 440, '#3E9150'], [680, 360, '#4FA862']]) { box(ctx, x - 16, 900 - h + 120, 32, h - 120, 8, BARK); blob(ctx, x, 900 - h + 80, 90, 110, c); } });
  sticker(() => box(ctx, -40, 900, 800, 500, 0, MOSS));
  if (stream) { ctx.fillStyle = BROOK; ctx.beginPath(); ctx.moveTo(250, 900); ctx.quadraticCurveTo(250, 960, 230, 1300); ctx.lineTo(500, 1300); ctx.quadraticCurveTo(470, 960, 470, 900); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; for (const y of [940, 1000, 1080]) { ctx.beginPath(); ctx.ellipse(360, y, 50, 6, 0, 0, 7); ctx.fill(); } }
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; for (const [x, y, r] of [[120, 1030, 50], [600, 1100, 70]]) { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.35, 0, 0, 7); ctx.fill(); }
  sticker(() => { for (const [x, y, a] of [[100, 960, 0.4], [620, 1000, -0.6], [180, 1150, 1.2]]) blob(ctx, x, y, 16, 8, AMBER, a); tuft(ctx, 40, 900, GRASS); tuft(ctx, 680, 900, GRASS); });
  front(ctx, GRASS, AMBER);
}
/** A fox with its feet on (x, y), facing right; step (0-1) swings its legs. */
function fox(ctx, x, y, t, mood, k = 1, dir = 1, step = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 60);
  const sw = Math.sin(t * 10) * 10 * step;
  sticker(() => {
    blob(ctx, -82, -70, 50, 22, FOX, -0.5 + Math.sin(t * 3) * 0.1); blob(ctx, -118, -92, 18, 14, WHITE, -0.5);
    for (const [lx, s] of [[-36, 1], [-14, -1], [24, 1], [46, -1]]) stick(ctx, [[lx, -40], [lx + sw * s, 0]], 14, '#6B3E2E');
    blob(ctx, 0, -60, 64, 32, FOX); blob(ctx, 10, -48, 34, 14, WHITE);
    shape(ctx, [[44, -110], [52, -150], [72, -112]], FOX); shape(ctx, [[84, -108], [98, -146], [108, -104]], FOX);
    blob(ctx, 72, -90, 40, 32, FOX); shape(ctx, [[100, -94], [134, -74], [100, -66]], WHITE);
  });
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(133, -74, 5, 0, 7); ctx.fill();
  ctx.scale(dir, 1); face(ctx, 72 * dir, -94, 28, mood, t, null);
  borderScale(was); ctx.restore();
}
/** A squirrel with its feet on (x, y), facing right, with a big bushy tail; hug (0-1) folds its paws in. */
function squirrel(ctx, x, y, t, mood, k = 1, dir = 1, hug = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 40);
  sticker(() => {
    blob(ctx, -44, -90, 34, 66, SQUIRREL, -0.3 + Math.sin(t * 3) * 0.08); blob(ctx, -30, -150, 30, 26, SQUIRREL);
    blob(ctx, 0, -50, 36, 46, SQUIRREL); blob(ctx, 6, -44, 20, 30, '#F6CFA4');
    stick(ctx, [[18, -70], [30 - hug * 16, -50]], 10, SQUIRREL);
    shape(ctx, [[-4, -124], [0, -150], [16, -126]], SQUIRREL);
    blob(ctx, 14, -104, 30, 26, SQUIRREL);
  });
  face(ctx, 18, -104, 24, mood, t, null);
  if (hug > 0.5) { ctx.fillStyle = 'rgba(255,140,120,0.5)'; ctx.beginPath(); ctx.arc(32, -96, 9, 0, 7); ctx.fill(); }
  borderScale(was); ctx.restore();
}
/** A hedgehog with its feet on (x, y), facing right; curl (0-1) rolls it into a ball. */
function hedgehog(ctx, x, y, t, mood, k = 1, curl = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const was = borderScale(1 / k);
  shadow(ctx, 0, 4, 50);
  sticker(() => {
    for (let i = 0; i < 9; i++) { const a = Math.PI + 0.25 + i * (Math.PI - 0.5) / 8; shape(ctx, [[Math.cos(a - 0.15) * 46, -40 + Math.sin(a - 0.15) * 40], [Math.cos(a) * (70 + curl * 6), -40 + Math.sin(a) * (64 + curl * 6)], [Math.cos(a + 0.15) * 46, -40 + Math.sin(a + 0.15) * 40]], HEDGE); }
    blob(ctx, 0, -38, 54, 40, HEDGE);
    if (curl < 0.5) { blob(ctx, 44, -30, 26, 22, '#F6CFA4'); blob(ctx, 70, -30, 8, 7, NAVY); }
  });
  if (curl < 0.5) face(ctx, 40, -36, 22, mood, t, null); else face(ctx, 10, -34, 22, mood, t, null);
  borderScale(was); ctx.restore();
}

// ---------- chapter 12: town festival (night lights, the finale) ----------
const FEST_SKY = '#3C3A8F', SQUARE = '#5B4BB0', GOLD = '#FFD34E', FLAGS = [CORAL, GOLD, MINT, SKY, VIOLET, ORANGE];
/** The festival square at night: stars, houses with lit windows, a tiled square from y = 900. */
function festival(ctx) {
  const g = ctx.createLinearGradient(0, 200, 0, 900); g.addColorStop(0, '#2A2870'); g.addColorStop(1, FEST_SKY); ctx.fillStyle = g; ctx.fillRect(0, 200, 720, 700);
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc((i * 211 + 30) % 720, 320 + (i * 137) % 360, 1.5 + i % 3, 0, 7); ctx.fill(); }
  sticker(() => { for (const [x, h, c] of [[40, 200, '#6F63C9'], [160, 150, '#8A7FE0'], [560, 180, '#8A7FE0'], [680, 220, '#6F63C9']]) { box(ctx, x - 60, 900 - h, 120, h, 8, c); shape(ctx, [[x - 70, 908 - h], [x, 850 - h], [x + 70, 908 - h]], '#4A44B0'); } });
  ctx.fillStyle = WARM; for (const [x, h] of [[40, 200], [160, 150], [560, 180], [680, 220]]) { ctx.fillRect(x - 36, 940 - h, 24, 24); ctx.fillRect(x + 12, 940 - h, 24, 24); }
  sticker(() => box(ctx, -40, 900, 800, 500, 0, SQUARE));
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 3; for (let y = 960; y < 1280; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(720, y); ctx.stroke(); }
  front(ctx, '#8FE3C0', GOLD);
}
/** A string of party lights across the sky that twinkle. */
function partyLights(ctx, S, y = 440) {
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, y); ctx.quadraticCurveTo(360, y + 70, 730, y); ctx.stroke();
  for (let i = 0; i < 12; i++) { const q = (i + 0.5) / 12, x = q * 720, yy = y + 140 * q * (1 - q) * 0.5 * 2 * 0.5 + 4, on = Math.sin(S.t * 3 + i * 1.3) > -0.3; ctx.fillStyle = on ? FLAGS[i % 6] : 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(x, yy + 10, 9, 0, 7); ctx.fill(); }
}
/** A firework burst at (x, y), age a (0-1). */
function firework(ctx, x, y, a, color) {
  if (a <= 0 || a >= 1) return; ctx.save(); ctx.globalAlpha = 1 - a; ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const ang = i / 12 * Math.PI * 2, r0 = a * 50, r1 = 20 + a * 90; ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0); ctx.lineTo(x + Math.cos(ang) * r1, y + Math.sin(ang) * r1); ctx.stroke(); }
  ctx.restore();
}

export const LEVELS = [
  // ======== chapter 1: Puppy Park (rescue) ========
  // 1 -------- Patch's leash snapped: draw a leash from his collar to the owner's hand (one easy line)
  {
    bg: PARK_SKY, target: curve([[214, 818], [330, 834], [460, 792], [556, 714]]), notes: [523, 659, 784, 1047], slow: 1.0,
    cues: [[0.9, 700, 0.08, 'square', 300], [1.1, 760, 0.08, 'square', 300], [1.8, 1319, 0.3, 'triangle', 0]],
    back: (ctx) => rescue(ctx, [600, 380]),
    live(ctx, S) {
      const w = S.won, walk = w >= 0 ? ease((w - 0.7) / 1.3) : 0, dx = walk * 150;
      const pat = w > 1.9 ? Math.abs(Math.sin((w - 1.9) * 9)) * 22 : 0;
      ownerHand(ctx, 562, 708 + (w < 0 ? Math.sin(S.t * 1.8) * 6 : pat));
      if (S.stroke) { // the leash is the player's own line; its collar end follows Patch
        const n = S.stroke.length - 1, leash = S.stroke.map((p, i) => [p[0] + dx * (1 - i / n), p[1] - (w >= 0 ? hop(w, 8, 6) * (1 - i / n) : 0)]);
        sticker(() => stick(ctx, leash, 12, CORAL));
      } else sticker(() => stick(ctx, [[214, 818], [226, 850]], 12, CORAL)); // the snapped end
      const y = 900 - (w >= 0 && walk < 1 ? hop(walk, 14, 14) : 0);
      patch(ctx, 170 + dx, y, S.t, moodOf(S), 1.1, 1, w >= 0 ? 1 : 0.05);
      hearts(ctx, w, 1.6, 300 + dx * 0.5, 680);
      if (w > 1.5) S.once('yay', () => S.burst(250 + dx, 760, 36));
    },
  },
  // 2 -------- nothing to play with: draw a frisbee (a closed round shape) and Patch leaps to catch it
  {
    bg: PARK_SKY, closed: true, target: circle(500, 600, 64), notes: [392, 523, 659, 880], slow: 1.15,
    cues: [[0.5, 500, 0.6, 'sine', 700], [1.2, 1500, 0.06, 'triangle', 0], [1.9, 1319, 0.3, 'triangle', 0]],
    back: (ctx) => rescue(ctx, [120, 380]),
    live(ctx, S) {
      const w = S.won, fly = w >= 0 ? ease((w - 0.45) / 0.85) : 0, jump = w > 0.85 && w < 1.65 ? Math.sin((w - 0.85) / 0.8 * Math.PI) : 0;
      const px = 220 + (w > 0.85 ? ease((w - 0.85) / 0.8) * 70 : 0), py = 900 - jump * 170;
      patch(ctx, px, py, S.t, moodOf(S), 1.1, 1, w >= 0 ? 1 : 0.05);
      if (S.stroke) {
        const [cx, cy] = centroid(S.stroke), mouth = [px + 104, py - 116];
        const tx = cx + (mouth[0] - cx) * fly, ty = cy + (mouth[1] - cy) * fly - Math.sin(fly * Math.PI) * 120, k = 1 - fly * 0.45;
        ctx.save(); ctx.translate(tx, ty); ctx.rotate(fly * 7); ctx.scale(k, k * (w >= 0 && fly < 1 ? 0.75 : 1)); ctx.translate(-cx, -cy); const was = borderScale(1 / k);
        sticker(() => S.part(ctx, 0, CORAL));
        ctx.strokeStyle = WHITE; ctx.lineWidth = 6; ctx.beginPath(); for (const q of moved(S.stroke, cx, cy, 0.62)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.stroke();
        borderScale(was); ctx.restore();
      }
      hearts(ctx, w, 1.8, px + 60, py - 180);
      if (w > 1.65) S.once('land', () => S.burst(px, 900, 30));
    },
  },
  // 3 -------- the dog bowl is dry and the tap is far: draw a hose from the tap down into the bowl
  {
    bg: PARK_SKY, target: curve([[150, 612], [300, 570], [470, 660], [540, 846]]), notes: [587, 740, 880, 1175], slow: 1.1,
    cues: [[0.2, 1900, 0.05, 'sine', -500], [0.45, 2100, 0.05, 'sine', -500], [0.7, 1800, 0.05, 'sine', -500], [1.3, 600, 0.12, 'sine', 200], [1.5, 600, 0.12, 'sine', 200], [2.0, 1319, 0.4, 'triangle', 0]],
    back(ctx) {
      rescue(ctx, [380, 360]);
      sticker(() => { box(ctx, 40, 520, 90, 380, 12, BRICK); stick(ctx, [[120, 600], [152, 600], [152, 616]], 20, TOY_GREY); blob(ctx, 120, 576, 18, 10, CORAL); });
      sticker(() => { shape(ctx, [[460, 860], [620, 860], [600, 900], [480, 900]], SKY); });
    },
    live(ctx, S) {
      const w = S.won, fill = w >= 0 ? ease((w - 0.4) / 0.9) : 0;
      ctx.fillStyle = fill > 0 ? `rgba(79,192,245,${0.4 + 0.6 * fill})` : '#C9B08A'; ctx.beginPath(); ctx.ellipse(540, 862, 74 * (0.6 + 0.4 * fill), 10, 0, 0, 7); ctx.fill();
      if (S.stroke) {
        sticker(() => S.part(ctx, 20, GRASS));
        if (w >= 0 && w < 2.4) { const len = pathLen(S.stroke); sticker(() => { for (let i = 0; i < 4; i++) { const p = pointAt(S.stroke, (w * 260 / Math.max(80, len) + i / 4) % 1); blob(ctx, p[0], p[1], 7, 7, WHITE); } }); }
      }
      const lap = w > 1.2 ? Math.abs(Math.sin((w - 1.2) * 7)) * 10 : 0, pant = w < 0 ? Math.sin(S.t * 9) * 2 : 0;
      patch(ctx, 660, 904 + lap + pant, S.t, moodOf(S, 1.1), 0.95, -1, w > 1.2 ? 1 : 0.05);
      if (w > 0.9) S.once('splash', () => S.burst(540, 850, 30));
      hearts(ctx, w, 1.9, 640, 720);
    },
  },
  // 4 -------- a sleepy puppy shivers on the hard ground: draw a pillow and it flops onto it
  {
    bg: PARK_SKY, closed: true, target: oval(470, 846, 132, 48), notes: [392, 494, 587, 784], slow: 1.2,
    cues: [[0.6, 400, 0.4, 'sine', 600], [1.3, 220, 0.25, 'sine', -60], [2.0, 988, 0.35, 'triangle', 0]],
    back: (ctx) => rescue(ctx, [610, 400]),
    live(ctx, S) {
      const w = S.won, hopK = w >= 0 ? ease((w - 0.55) / 0.75) : 0, landed = w >= 1.3;
      const squash = landed && w < 1.7 ? 1 - Math.sin((w - 1.3) / 0.4 * Math.PI) * 0.22 : 1;
      if (S.stroke) {
        ctx.save(); ctx.translate(0, 894); ctx.scale(1, squash); ctx.translate(0, -894);
        sticker(() => S.part(ctx, 0, BLUSH));
        const [cx, cy] = centroid(S.stroke); ctx.strokeStyle = WHITE; ctx.lineWidth = 5; ctx.setLineDash([12, 12]); ctx.beginPath(); for (const q of moved(S.stroke, cx, cy, 0.75)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
      }
      const x = 190 + hopK * 280, y = 900 - Math.sin(hopK * Math.PI) * 190 - (landed ? 56 * squash : hopK * 56), shiver = w < 0 ? Math.sin(S.t * 40) * 3 : 0;
      puppy(ctx, x + shiver, y, S.t, landed ? 'happy' : before(S), 0.9, 1, 0, landed ? 0.1 : 0.05);
      if (landed) snore(ctx, w, x + 70, y - 120);
      if (w > 1.3) S.once('flop', () => S.burst(470, 840, 24));
    },
  },
  // 5 -------- the agility course is broken: draw a tunnel, then a flag; the puppies race through
  {
    bg: PARK_SKY, notes: [523, 659, 784, 1047, 1319], slow: 1.0,
    parts: [{ target: curve([[190, 896], [196, 740], [310, 666], [424, 740], [430, 896]]) }, { target: [[600, 896], [600, 640]] }],
    cues: [[0.5, 900, 0.06, 'square', 200], [0.8, 900, 0.06, 'square', 200], [1.1, 900, 0.06, 'square', 200], [2.2, 1568, 0.4, 'triangle', 0]],
    back: (ctx) => rescue(ctx, [120, 380]),
    live(ctx, S) {
      const w = S.won, run = (lag) => (w >= 0 ? ease((w - 0.3 - lag) / 1.7) : 0);
      // the little one stops inside the arch, framed by it; Patch runs out and stops short of the flagpole, never under it
      const pup = (lag, k, t0, far) => { const r = run(lag), x = 80 + r * far, y = 900 - (r > 0 && r < 1 ? hop(r, 22, 18) : 0); puppy(ctx, x, y, S.t + t0, w >= 0 ? 'happy' : before(S), k, 1, 0, w >= 0 ? 1 : 0.05); return [x, y]; };
      const a = pup(0.3, 0.75, 1.1, 216), b = pup(0, 0.85, 0, 400);
      if (S.lines[0]) { sticker(() => S.part(ctx, 56, ORANGE, 0)); ctx.save(); ctx.setLineDash([22, 26]); ctx.strokeStyle = SUNNY; ctx.lineWidth = 30; ctx.lineCap = 'butt'; ctx.beginPath(); S.lines[0].forEach((q) => ctx.lineTo(q[0], q[1])); ctx.stroke(); ctx.restore(); }
      if (S.lines[1]) {
        sticker(() => S.part(ctx, 12, NAVY, 1));
        const top = S.lines[1].reduce((m, q) => (q[1] < m[1] ? q : m)), flap = Math.sin(S.t * 6) * (w >= 0 ? 14 : 5);
        sticker(() => shape(ctx, [[top[0], top[1]], [top[0] + 96, top[1] + 30 + flap], [top[0], top[1] + 64]], MINT));
      }
      if (w > 2.1) { const m = ease((w - 2.1) / 0.4); sticker(() => { stick(ctx, [[b[0] + 40, b[1] - 120], [b[0] + 40, b[1] - 170 * m]], 6, CORAL); star(ctx, b[0] + 40, b[1] - 190 * m, 30 * m, SUNNY); }); S.once('medal', () => S.burst(b[0] + 40, b[1] - 190, 40)); }
      hearts(ctx, w, 2.0, a[0] + 40, a[1] - 160);
    },
  },
  // ======== chapter 2: Broken Toys (fix) ========
  // 6 -------- the wind-up mouse has no key: draw the key's loop and it zooms around the room
  {
    bg: ROOM, closed: true, target: circle(232, 742, 46), notes: [659, 784, 988, 1319], slow: 1.5,
    cues: [[0.2, 1200, 0.04, 'square', 0], [0.35, 1000, 0.04, 'square', 0], [0.5, 1200, 0.04, 'square', 0], [0.7, 300, 1.6, 'sawtooth', 500], [2.6, 1319, 0.3, 'triangle', 0]],
    back: playroom,
    live(ctx, S) {
      const w = S.won, k = w >= 0 ? ease((w - 0.7) / 2.0) : 0, road = [[300, 900], [600, 900], [130, 900], [300, 900]];
      const p = pointAt(road, k), q = pointAt(road, Math.min(1, k + 0.02)), dir = k > 0 && k < 1 ? Math.sign(q[0] - p[0]) || 1 : 1, dx = p[0] - 300;
      windupMouse(ctx, p[0], 900 - (k > 0 && k < 1 ? hop(k, 30, 6) : 0), S.t, moodOf(S, 0.7), dir, k * 60);
      sticker(() => stick(ctx, [[232 + dx * 1, 820], [232 + dx, 790]], 12, SUNNY));
      if (S.stroke) {
        const [cx, cy] = centroid(S.stroke), turn = w >= 0 ? Math.cos(w * 9) : 1;
        ctx.save(); ctx.translate(cx + dx, cy); ctx.scale(Math.abs(turn) < 0.08 ? 0.08 : turn, 1); ctx.translate(-cx, -cy);
        sticker(() => S.part(ctx, 0, SUNNY));
        ctx.fillStyle = ROOM; ctx.beginPath(); ctx.ellipse(cx, cy, 16, 16, 0, 0, 7); ctx.fill();
        ctx.restore();
      }
      if (w > 2.7) S.once('stop', () => S.burst(300, 840, 30));
      hearts(ctx, w, 2.7, 360, 720);
    },
  },
  // 7 -------- the teddy has lost an ear: draw a round ear; it boings into place and wiggles
  {
    bg: ROOM, closed: true, target: circle(424, 733, 34), notes: [523, 659, 784, 1047], slow: 0.8,
    cues: [[0.3, 300, 0.3, 'sine', 700], [0.9, 1500, 0.05, 'triangle', 0], [1.1, 1700, 0.05, 'triangle', 0], [1.8, 1319, 0.35, 'triangle', 0]],
    back: playroom,
    live(ctx, S) {
      const w = S.won, happy = w >= 0.5, bob = happy ? hop(w, 6, 14) : 0;
      bear(ctx, 360, 944 - bob, S.t, happy ? 'happy' : before(S), 1.6, happy ? 0.5 + Math.sin(w * 8) * 0.5 : 0, 0);
      if (S.stroke) {
        const [cx, cy] = centroid(S.stroke), pop = w >= 0 && w < 0.6 ? 1 + Math.sin(w / 0.6 * Math.PI) * 0.35 : 1, wig = happy ? Math.sin(w * 10) * 0.25 * Math.max(0, 1 - (w - 0.5) / 1.5) : 0;
        ctx.save(); ctx.translate(cx, cy + 20 - bob); ctx.rotate(wig); ctx.scale(pop, pop); ctx.translate(-cx, -cy - 20);
        sticker(() => S.part(ctx, 0, BEAR));
        ctx.fillStyle = MUZZLE; ctx.beginPath(); for (const q of moved(S.stroke, cx, cy, 0.5)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      hearts(ctx, w, 1.4, 470, 640);
      if (w > 1.4) S.once('hug', () => S.burst(360, 760, 40));
    },
  },
  // 8 -------- the robot has one arm and can't wave: draw an arm; it tests it and waves hello
  {
    bg: ROOM, target: [[414, 690], [560, 600]], notes: [784, 988, 1175, 1568], slow: 1.0,
    cues: [[0.4, 880, 0.08, 'square', 0], [0.55, 1320, 0.08, 'square', 0], [0.7, 1760, 0.12, 'square', 0], [1.6, 1047, 0.08, 'square', 0], [1.75, 1319, 0.08, 'square', 0], [2.2, 1568, 0.3, 'triangle', 0]],
    back: playroom,
    live(ctx, S) {
      const w = S.won, on = w >= 0 ? 1 : 0;
      robot(ctx, 330, 900, S.t, moodOf(S, 0.3), on);
      if (S.stroke) {
        const sh = S.stroke[0], wave = w > 0.8 ? Math.sin((w - 0.8) * 9) * 0.4 : 0;
        ctx.save(); ctx.translate(sh[0], sh[1]); ctx.rotate(wave); ctx.translate(-sh[0], -sh[1]);
        sticker(() => S.part(ctx, 26, TOY_GREY));
        const e = S.stroke[S.stroke.length - 1], b = S.stroke[Math.max(0, S.stroke.length - 3)], d = Math.atan2(e[1] - b[1], e[0] - b[0]); // a short stored line has fewer than three points
        sticker(() => { for (const s of [-0.6, 0.6]) stick(ctx, [[e[0], e[1]], [e[0] + Math.cos(d + s) * 34, e[1] + Math.sin(d + s) * 34]], 12, TOY_DARK); });
        ctx.restore();
      }
      if (w > 0.3) S.once('on', () => S.burst(330, 500, 24));
      hearts(ctx, w, 1.8, 250, 460);
    },
  },
  // 9 -------- the music box is silent: draw its crank (a zigzag); it turns and the dancer spins
  {
    bg: ROOM, target: [[500, 820], [560, 820], [560, 760], [612, 760]], notes: [659, 784, 880, 1047, 1319], slow: 1.2,
    cues: [[0.5, 1047, 0.2, 'triangle', 0], [0.8, 1319, 0.2, 'triangle', 0], [1.1, 1568, 0.2, 'triangle', 0], [1.4, 1319, 0.2, 'triangle', 0], [1.7, 1175, 0.2, 'triangle', 0], [2.0, 1047, 0.4, 'triangle', 0]],
    back: playroom,
    live(ctx, S) {
      const w = S.won, spin = w >= 0 ? w * 5 : 0;
      musicBox(ctx, S.t, spin, moodOf(S, 0.4));
      if (S.stroke) {
        const pin = S.stroke[0];
        ctx.save(); ctx.translate(pin[0], pin[1]); ctx.rotate(w >= 0 ? w * 4 : 0); ctx.translate(-pin[0], -pin[1]);
        sticker(() => S.part(ctx, 16, SUNNY)); ctx.restore();
      }
      if (w >= 0.3) for (let i = 0; i < 4; i++) { const a = (w * 0.5 + i / 4) % 1; ctx.save(); ctx.globalAlpha = Math.sin(a * Math.PI); note(ctx, 300 + i * 50 + Math.sin(a * 6 + i) * 30, 600 - a * 260, 24, [VIOLET, CORAL, SKY, MINT][i]); ctx.restore(); }
      hearts(ctx, w, 2.0, 360, 560);
    },
  },
  // 10 -------- the toy train's track is broken: draw the track, then its smoke; it runs your track puffing your smoke
  {
    bg: ROOM, notes: [523, 659, 784, 1047, 1319], slow: 1.4,
    parts: [{ target: curve([[70, 880], [230, 830], [430, 900], [650, 850]]) }, { target: curve([[162, 690], [210, 610], [170, 540], [236, 460]]) }],
    cues: [[0.5, 300, 0.1, 'square', 0], [0.8, 300, 0.1, 'square', 0], [1.1, 300, 0.1, 'square', 0], [1.5, 880, 0.3, 'square', -200], [2.4, 1319, 0.4, 'triangle', 0]],
    back(ctx) {
      playroom(ctx);
    },
    live(ctx, S) {
      const w = S.won, track = S.lines[0], tidy = track ? clamp01(w >= 0 ? w / 0.5 : 0) : 0;
      if (tidy < 1) { // the broken rails lie solid on the floor and are swept up once the new track is in
        ctx.save(); ctx.globalAlpha = 1 - tidy; sticker(() => { for (const [x, y, r] of [[300, 930, 0.4], [470, 960, -0.3], [560, 925, 0.8]]) { ctx.save(); ctx.translate(x, y + tidy * 20); ctx.rotate(r); box(ctx, -40, -8, 80, 16, 6, RAIL); ctx.restore(); } }); ctx.restore();
      }
      if (track) { planks(ctx, track); sticker(() => S.part(ctx, 12, RAIL, 0)); }
      let x = 120, y = 870, rot = 0;
      if (track && w >= 0) { const k = 0.02 + ease((w - 0.4) / 2.0) * 0.7, p = pointAt(track, k), q = pointAt(track, Math.min(1, k + 0.02)); x = p[0]; y = p[1] - 14; rot = Math.atan2(q[1] - p[1], q[0] - p[0]) * 0.6; }
      else if (track) { const p = pointAt(track, 0.02); x = p[0] + 40; y = p[1] - 14; }
      const smoke = S.lines[1], ch = chimneyOf(x, y, rot);
      if (smoke) {
        const o = [ch[0] - smoke[0][0], ch[1] - smoke[0][1]], path = smoke.map((q) => [q[0] + o[0], q[1] + o[1]]);
        if (w < 0) sticker(() => S.part(ctx, 18, WHITE, 1));
        else sticker(() => { for (let i = 0; i < 5; i++) { const a = (w * 0.9 + i / 5) % 1, p = pointAt(path, a); blob(ctx, p[0], p[1], 16 + a * 26, 14 + a * 22, WHITE); } });
      }
      toyTrain(ctx, x, y, rot, S.t, moodOf(S, 0.3));
      if (w > 2.3) S.once('arrive', () => S.burst(x, y - 100, 40));
      hearts(ctx, w, 2.4, x - 40, y - 220);
    },
  },
  // ======== chapter 3: Kitten Rescue (rescue, a cosy house and its backyard, peach and lilac) ========
  // 11 -------- a kitten clings to a high shelf: draw a cushion and it drops onto it, bounces and purrs
  {
    bg: COSY, closed: true, target: oval(450, 862, 124, 42), notes: [523, 659, 784, 1047], slow: 1.2,
    cues: [[0.5, 900, 0.3, 'sine', -500], [1.1, 260, 0.2, 'sine', -60], [1.6, 330, 0.5, 'triangle', 40], [2.2, 1319, 0.3, 'triangle', 0]],
    back(ctx) { cosy(ctx); sticker(() => { box(ctx, 380, 560, 280, 26, 10, WOOD_DARK); for (const [x, h, c] of [[560, 70, CORAL], [592, 86, SKY], [626, 62, SUNNY]]) box(ctx, x, 560 - h, 28, h, 6, c); }); },
    live(ctx, S) {
      const w = S.won, k = w >= 0 ? ease((w - 0.35) / 0.7) : 0, landed = w >= 1.05, sq = landed && w < 1.5 ? 1 - Math.sin((w - 1.05) / 0.45 * Math.PI) * 0.24 : 1;
      if (S.stroke) { ctx.save(); ctx.translate(0, 900); ctx.scale(1, sq); ctx.translate(0, -900); sticker(() => S.part(ctx, 0, '#C9A6FF')); const [cx, cy] = centroid(S.stroke); ctx.strokeStyle = WHITE; ctx.lineWidth = 5; ctx.setLineDash([12, 12]); ctx.beginPath(); for (const q of moved(S.stroke, cx, cy, 0.72)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
      const shiver = w < 0 ? Math.sin(S.t * 38) * 3 : 0, bounce = landed ? hop(w - 1.05, 5, 26) * Math.max(0, 1 - (w - 1.05) / 1.2) : 0;
      const x = 470 - k * 20, y = 560 + k * (856 - 560) - bounce;
      kitten(ctx, x + shiver, y, S.t, landed ? 'happy' : before(S), 0.95, -1, landed ? 0.4 : 0, 0);
      if (landed) { purr(ctx, w, x + 70, y - 150); S.obj = [450, 970]; }
      hearts(ctx, w, 1.5, 420, 680);
      if (landed) S.once('flop', () => S.burst(450, 850, 26));
    },
  },
  // 12 -------- a kitten sits sadly with nothing to play: draw a yarn ball and it rolls, the kitten pounces
  {
    bg: COSY, closed: true, target: circle(470, 836, 56), notes: [587, 698, 880, 1175], slow: 1.0,
    cues: [[0.4, 500, 0.4, 'triangle', -200], [0.9, 1200, 0.08, 'square', 0], [1.5, 1400, 0.08, 'square', 0], [2.0, 1568, 0.3, 'triangle', 0]],
    back: (ctx) => cosy(ctx),
    live(ctx, S) {
      const w = S.won; let bx = 470, by = 836, r = 56;
      if (S.stroke) {
        const [cx, cy] = centroid(S.stroke); r = S.stroke.reduce((a, q) => a + Math.hypot(q[0] - cx, q[1] - cy), 0) / S.stroke.length;
        const roll = w >= 0 ? Math.sin(Math.max(0, w - 0.3) * 1.6) * 150 : 0, dy = w >= 0 ? (900 - r - cy) * Math.min(1, w / 0.3) : 0;
        bx = cx + roll; by = cy + dy;
        ctx.save(); ctx.translate(bx, by); ctx.rotate(roll / Math.max(20, r)); ctx.translate(-cx, -cy);
        sticker(() => S.part(ctx, 0, '#B79BFF'));
        ctx.save(); ctx.beginPath(); S.stroke.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.clip();
        ctx.strokeStyle = '#8A6BF0'; ctx.lineWidth = 5; for (const a of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.1, r * 0.45, a + 0.9, 0, 7); ctx.stroke(); }
        ctx.restore(); ctx.restore();
        if (w >= 0) { ctx.strokeStyle = '#B79BFF'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(bx - r * 0.7, by + r * 0.6); ctx.quadraticCurveTo(bx - r * 1.6, 906, bx - r * 2.6, 900); ctx.stroke(); } // a loose thread trails behind
        S.obj = [bx, 990];
      }
      const chase = w >= 0.3, kx = chase ? Math.max(130, Math.min(600, bx - 150)) : 200, ky = 900 - (chase ? hop(w, 4.5, 34) : 0);
      kitten(ctx, kx, ky, S.t, moodOf(S), 0.95, 1, chase ? 0.8 : 0, 0, GREY_FUR, GREY_DARK);
      hearts(ctx, w, 1.6, kx + 40, ky - 230);
      if (w > 0.3) S.once('pounce', () => S.burst(bx, 880, 22));
    },
  },
  // 13 -------- a kitten shivers in the rain: draw a box round it; the box lands over it and the kitten peeks out dry
  {
    bg: RAIN_SKY, closed: true, target: loop([[280, 700], [450, 700], [450, 890], [280, 890]]), notes: [440, 554, 659, 880], slow: 1.2,
    cues: [[0.4, 700, 0.2, 'sine', -400], [0.9, 180, 0.15, 'square', 0], [1.4, 880, 0.2, 'triangle', 0], [2.1, 1175, 0.3, 'triangle', 0]],
    back: (ctx) => backyard(ctx),
    live(ctx, S) {
      const w = S.won, drop = w >= 0 ? ease(w / 0.6) : 0, top = S.stroke ? S.stroke.reduce((a, q) => Math.min(a, q[1]), 1e9) : 700, peek = w > 0.8 ? ease((w - 0.8) / 0.5) : 0;
      rainCloud(ctx, S, 360 + (w > 1.6 ? ease((w - 1.6) / 0.8) : 0) * 320, w > 1.6 ? ease((w - 1.6) / 0.8) : 0, w > 0.8, S.stroke ? (x) => (x > 270 && x < 460 ? top - (1 - drop) * 220 : null) : null);
      const shiver = w < 0 ? Math.sin(S.t * 40) * 3 : 0;
      if (!S.stroke || w < 0) kitten(ctx, 364 + shiver, 890, S.t, before(S), 0.9, 1, 0, 0, CREAM_FUR, CREAM_DARK);
      if (S.stroke) {
        ctx.save(); ctx.translate(0, -(1 - drop) * 220);
        sticker(() => S.part(ctx, 0, CARDBOARD));
        ctx.strokeStyle = CARDBOARD_DARK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(300, top + 40); ctx.lineTo(430, top + 40); ctx.stroke();
        sticker(() => { shape(ctx, [[282, top + 2], [250, top - 34], [330, top - 30], [352, top + 2]], CARDBOARD); shape(ctx, [[378, top + 2], [400, top - 30], [480, top - 34], [448, top + 2]], CARDBOARD); }); // the open flaps
        ctx.restore();
        if (w >= 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 720, top + 30); ctx.clip(); kitten(ctx, 364, top + 150 - peek * 60, S.t, peek > 0.5 ? 'happy' : 'sad', 0.9, 1, 0, 0, CREAM_FUR, CREAM_DARK); ctx.restore(); S.obj = [365, 990]; }
      }
      hearts(ctx, w, 1.4, 420, top - 120);
      if (w > 0.6) S.once('thump', () => S.burst(365, 890, 26));
    },
  },
  // 14 -------- a kitten is stuck in a drain pipe: draw a pipe down to the grass and it slides out, then sneezes
  {
    bg: RAIN_SKY, target: curve([[200, 600], [320, 640], [440, 800], [570, 890]]), notes: [523, 622, 784, 1047], slow: 1.1,
    cues: [[0.4, 600, 0.6, 'sine', 500], [1.4, 300, 0.2, 'square', -100], [1.8, 1400, 0.1, 'triangle', 0], [2.2, 1319, 0.3, 'triangle', 0]],
    back(ctx) { backyard(ctx, true); sticker(() => { box(ctx, -20, 420, 120, 480, 12, WALL_CREAM); box(ctx, 60, 560, 140, 76, 30, TOY_GREY); }); ctx.fillStyle = '#5B6480'; ctx.beginPath(); ctx.ellipse(196, 598, 16, 34, 0, 0, 7); ctx.fill(); },
    live(ctx, S) {
      const w = S.won, k = w >= 0 ? ease((w - 0.3) / 1.0) : 0; let x = 186, y = 640, rot = 0;
      if (S.stroke) { sticker(() => S.part(ctx, 34, TOY_GREY)); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 6; ctx.beginPath(); S.stroke.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1] - 8) : ctx.moveTo(q[0], q[1] - 8))); ctx.stroke(); }
      if (S.stroke && k > 0) { const l = S.stroke[0][0] <= S.stroke[S.stroke.length - 1][0] ? S.stroke : S.stroke.slice().reverse(), p = pointAt(l, Math.min(1, k)), q = pointAt(l, Math.min(1, k + 0.05)); x = p[0]; y = p[1] - 14; rot = Math.atan2(q[1] - p[1], q[0] - p[0]) * 0.5; }
      if (w > 1.3) { x = Math.min(600, x + (w - 1.3) * 40); y = 890; rot = 0; }
      const peek = w < 0 ? Math.sin(S.t * 2) * 6 : 0;
      ctx.save(); ctx.translate(x + peek, y); ctx.rotate(rot); kitten(ctx, 0, 0, S.t, w > 1.3 ? 'happy' : before(S), 0.85, 1, 0, 0, LILAC_FUR, LILAC_DARK); ctx.restore();
      if (w > 1.4 && w < 2.2) { ctx.globalAlpha = 1 - (w - 1.4) / 0.8; sticker(() => { blob(ctx, x + 80, y - 120, 22, 16, WHITE); blob(ctx, x + 110, y - 140, 14, 10, WHITE); }); ctx.globalAlpha = 1; } // a sneeze
      if (S.stroke) S.obj = [440, 990];
      hearts(ctx, w, 1.8, 520, 700);
      if (w > 1.3) S.once('out', () => S.burst(560, 880, 28));
    },
  },
  // 15 -------- three kittens have nowhere to climb: draw a post, then a bed on top; they climb and the last curls up
  {
    bg: COSY, notes: [523, 659, 784, 1047, 1319], slow: 1.3,
    parts: [{ target: [[470, 890], [470, 610]] }, { target: oval(470, 580, 96, 32), closed: true }],
    cues: [[0.5, 700, 0.08, 'square', 200], [0.8, 800, 0.08, 'square', 200], [1.1, 900, 0.08, 'square', 200], [1.8, 330, 0.5, 'triangle', 40], [2.4, 1568, 0.4, 'triangle', 0]],
    back: (ctx) => cosy(ctx),
    live(ctx, S) {
      const w = S.won, post = S.lines[0], bed = S.lines[1];
      if (post) { sticker(() => S.part(ctx, 30, WOOD, 0)); ctx.strokeStyle = WOOD_DARK; ctx.lineWidth = 4; const n = Math.floor(pathLen(post) / 26); for (let i = 1; i < n; i++) { const p = pointAt(post, i / n); ctx.beginPath(); ctx.moveTo(p[0] - 15, p[1] - 4); ctx.lineTo(p[0] + 15, p[1] + 4); ctx.stroke(); } }
      if (bed) { sticker(() => S.part(ctx, 0, '#FFB0D9', 1)); const [cx, cy] = centroid(bed); ctx.fillStyle = '#FFD3EA'; ctx.beginPath(); ctx.ellipse(cx, cy - 4, 60, 14, 0, 0, 7); ctx.fill(); }
      const top = post ? Math.min(post[0][1], post[post.length - 1][1]) : 610, px = post ? (post[0][0] + post[post.length - 1][0]) / 2 : 470;
      const mid = (top + 900) / 2;
      // grey climbs halfway and clings to the post, cream trots to the foot of it and waves, white climbs into the bed
      const go = (i) => (w >= 0 ? clamp01((w - 0.3 - i * 0.3) / 0.9) : 0);
      const g0 = go(0), g1 = go(1), g2 = go(2);
      let gx = 150 + (px - 22 - 150) * clamp01(g0 / 0.4), gy = 900, gr = 0; if (g0 > 0.4) { const up = (g0 - 0.4) / 0.6; gy = 900 - up * (900 - mid - 40); gr = -1.2 * clamp01(up * 3); }
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(gr); kitten(ctx, 0, 0, S.t, moodOf(S), 0.72, 1, 0.5, 0, GREY_FUR, GREY_DARK); ctx.restore();
      const cx2 = 250 + (px + 70 - 250) * g1; kitten(ctx, cx2, 900 - (g1 > 0 && g1 < 1 ? hop(g1, 9, 14) : 0), S.t + 1, moodOf(S), 0.72, g1 >= 1 ? -1 : 1, g1 >= 1 ? 0.9 : 0.4, 0, CREAM_FUR, CREAM_DARK);
      let wx = 90 + (px - 90) * clamp01(g2 / 0.35), wy = 900, wr = 0; if (g2 > 0.35) { const up = (g2 - 0.35) / 0.65; wy = 900 - up * (900 - top + 8); wr = up < 1 ? -1.2 : 0; }
      const curled = w > 1.9; if (curled) { wx = px; wy = top - 8; wr = 0; }
      ctx.save(); ctx.translate(wx, wy); ctx.rotate(wr); kitten(ctx, 0, 0, S.t + 2, curled ? 'happy' : moodOf(S), 0.72, 1, 0.5, curled ? 0.4 : 0, WHITE_FUR, KITTY); ctx.restore();
      if (w > 1.9) purr(ctx, w, px + 60, top - 140);
      if (bed) S.obj = [470, 990];
      hearts(ctx, w, 2.0, px - 60, top - 160);
      if (w > 1.9) S.once('curl', () => S.burst(px, top - 20, 30));
    },
  },
  // ======== chapter 4: Rainy Day (fix, blue-grey turning sunny) ========
  // 16 -------- rain pours from the roof onto the flowerbed: draw a gutter and the water runs away from the flowers
  {
    bg: RAINY, target: [[150, 452], [600, 520]], notes: [523, 659, 784, 1047], slow: 1.1,
    cues: [[0.3, 1500, 0.05, 'sine', -400], [0.6, 1700, 0.05, 'sine', -400], [0.9, 1300, 0.05, 'sine', -400], [1.4, 660, 0.3, 'triangle', 200], [2.0, 1319, 0.3, 'triangle', 0]],
    back(ctx) { rainyStreet(ctx); sticker(() => { box(ctx, 600, 520, 30, 380, 10, TOY_GREY); box(ctx, 200, 860, 330, 50, 18, '#9B6A45'); }); },
    live(ctx, S) {
      const w = S.won, up = w >= 0 ? ease((w - 0.9) / 0.8) : 0, g = S.stroke;
      rainOver(ctx, S, 160, 560, w >= 0 ? clamp01((w - 1.4) / 0.6) : 0, g ? () => 470 : null);
      if (g) { sticker(() => S.part(ctx, 22, TOY_GREY)); if (w >= 0 && w < 2.4) sticker(() => { for (let i = 0; i < 5; i++) { const p = pointAt(g[0][0] <= g[g.length - 1][0] ? g : g.slice().reverse(), (w * 0.9 + i / 5) % 1); blob(ctx, p[0], p[1] - 4, 9, 7, '#7FC8FF'); } }); }
      if (w >= 0) { ctx.fillStyle = PUDDLE; ctx.beginPath(); ctx.ellipse(640, 912, 40 + up * 30, 10, 0, 0, 7); ctx.fill(); }
      [250, 330, 410, 490].forEach((x, i) => { const droop = 1 - up, sway = Math.sin(S.t * 2 + i) * 3; ctx.save(); ctx.translate(x, 862); ctx.rotate((droop * 0.9 + sway * 0.02) * (i % 2 ? 1 : -1)); sticker(() => { stick(ctx, [[0, 0], [0, -90]], 8, GRASS); bloom(ctx, 0, -100, 20, [CORAL, SUNNY, '#FF9EC4', VIOLET][i]); }); ctx.restore(); });
      sunOut(ctx, w >= 0 ? clamp01((w - 1.5) / 0.6) : 0);
      hearts(ctx, w, 1.8, 370, 700);
      if (w > 1.0) S.once('lift', () => S.burst(370, 760, 28));
    },
  },
  // 17 -------- a frog wants to splash but has no boot: draw a boot; the frog hops in and splashes a big puddle
  {
    bg: RAINY, closed: true, target: loop([[380, 700], [470, 700], [470, 830], [560, 846], [560, 900], [380, 900]]), notes: [392, 523, 659, 784], slow: 1.3,
    cues: [[0.5, 300, 0.3, 'sine', 500], [1.1, 200, 0.3, 'sine', -80], [1.3, 1600, 0.06, 'sine', -600], [2.0, 1047, 0.3, 'triangle', 0]],
    back(ctx) { rainyStreet(ctx, false); ctx.fillStyle = PUDDLE; ctx.beginPath(); ctx.ellipse(470, 920, 170, 26, 0, 0, 7); ctx.fill(); },
    live(ctx, S) {
      const w = S.won, k = w >= 0 ? ease((w - 0.4) / 0.6) : 0, inBoot = w >= 1.0, b = S.stroke;
      rainOver(ctx, S, 80, 660, w >= 0 ? clamp01((w - 1.6) / 0.6) : 0, null);
      const top = b ? b.reduce((a, q) => Math.min(a, q[1]), 1e9) : 700, bx = b ? (b.reduce((a, q) => Math.min(a, q[0]), 1e9) + 45) : 425;
      const stomp = inBoot ? hop(w - 1.0, 4, 26) : 0;
      if (!inBoot) frog(ctx, 180 + k * (bx - 180), 900 - Math.sin(k * Math.PI) * 220 - (k > 0.9 ? (top + 30 - 900) * (k - 0.9) * 10 : 0), S.t, moodOf(S), 1, 1, k > 0 && k < 1 ? 1 : 0);
      if (b) { ctx.save(); ctx.translate(0, -stomp); sticker(() => S.part(ctx, 0, BOOT)); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx - 34, top + 24, 70, 10); ctx.restore(); }
      if (inBoot) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 720, top + 16 - stomp); ctx.clip(); frog(ctx, bx, top + 70 - stomp, S.t, 'happy', 1, 1, 0); ctx.restore(); }
      if (inBoot && stomp < 3) S.once('splash', () => S.burst(470, 900, 30));
      if (inBoot) { ctx.fillStyle = '#7FC8FF'; for (let i = 0; i < 6; i++) { const a = ((w - 1.0) * 1.2 + i / 6) % 1, s = i % 2 ? 1 : -1; ctx.globalAlpha = 1 - a; ctx.beginPath(); ctx.arc(470 + s * (60 + a * 140), 900 - Math.sin(a * Math.PI) * 120, 9, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
      sunOut(ctx, w >= 0 ? clamp01((w - 1.6) / 0.6) : 0, 140, 560);
      hearts(ctx, w, 1.6, 520, top - 130);
    },
  },
  // 18 -------- the washing lies in the mud: draw a washing line between the poles; the clothes hop on and flap dry
  {
    bg: RAINY, target: curve([[140, 560], [360, 630], [580, 560]]), notes: [587, 740, 880, 1175], slow: 1.0,
    cues: [[0.4, 800, 0.06, 'square', 200], [0.7, 900, 0.06, 'square', 200], [1.0, 1000, 0.06, 'square', 200], [1.6, 1400, 0.2, 'triangle', 0], [2.2, 1568, 0.3, 'triangle', 0]],
    back(ctx) { rainyStreet(ctx, false); sticker(() => { box(ctx, 120, 540, 22, 360, 8, WOOD_DARK); box(ctx, 578, 540, 22, 360, 8, WOOD_DARK); }); ctx.fillStyle = 'rgba(155,106,69,0.6)'; ctx.beginPath(); ctx.ellipse(360, 930, 220, 30, 0, 0, 7); ctx.fill(); },
    live(ctx, S) {
      const w = S.won, l = S.stroke;
      if (l) sticker(() => S.part(ctx, 8, WHITE));
      const clothes = [[CORAL, 'shirt'], [SKY, 'sock'], [SUNNY, 'shirt'], [VIOLET, 'sock'], [MINT, 'shirt']];
      clothes.forEach(([c, kind], i) => {
        const at = (i + 1) / 6, go = w >= 0 ? ease((w - 0.3 - i * 0.18) / 0.5) : 0, line = l ? (l[0][0] <= l[l.length - 1][0] ? l : l.slice().reverse()) : null;
        const hang = line ? pointAt(line, at) : [140 + at * 440, 600], gx = 200 + i * 80, gy = 920;
        const x = gx + (hang[0] - gx) * go, y = gy + (hang[1] + 6 - gy) * go - Math.sin(go * Math.PI) * 120, flap = go >= 1 ? Math.sin(S.t * 6 + i) * 0.18 : 0, spin = kind === 'sock' && i === 3 && w > 1.6 ? (w - 1.6) * 8 : 0;
        ctx.save(); ctx.translate(x, y); ctx.rotate(go >= 1 ? flap + spin : go < 0.01 ? 1.4 * (i % 2 ? 1 : -1) : 0);
        sticker(() => { if (kind === 'shirt') shape(ctx, [[-34, 0], [34, 0], [44, 24], [26, 30], [26, 80], [-26, 80], [-26, 30], [-44, 24]], go < 0.3 ? '#B08B6A' : c); else { box(ctx, -10, 0, 22, 54, 8, go < 0.3 ? '#B08B6A' : c); box(ctx, -10, 40, 40, 20, 9, go < 0.3 ? '#B08B6A' : c); } });
        if (go >= 1) { ctx.fillStyle = WOOD_DARK; ctx.fillRect(-4, -8, 8, 14); }
        ctx.restore();
      });
      sunOut(ctx, w >= 0 ? clamp01((w - 1.2) / 0.6) : 0, 360, 420);
      hearts(ctx, w, 1.8, 360, 760);
      if (w > 1.3) S.once('dry', () => S.burst(360, 600, 30));
    },
  },
  // 19 -------- a duckling is drenched and sneezing: draw a raincoat round it; it quacks and stomps in the puddles
  {
    bg: RAINY, closed: true, target: loop([[312, 780], [408, 780], [448, 900], [272, 900]]), notes: [523, 659, 784, 1047], slow: 1.2,
    cues: [[0.5, 900, 0.12, 'square', -300], [0.9, 900, 0.12, 'square', -300], [1.4, 220, 0.2, 'sine', -60], [2.0, 1319, 0.3, 'triangle', 0]],
    back(ctx) { rainyStreet(ctx, false); ctx.fillStyle = PUDDLE; for (const [x, r] of [[200, 90], [520, 110]]) { ctx.beginPath(); ctx.ellipse(x, 918, r, 18, 0, 0, 7); ctx.fill(); } },
    live(ctx, S) {
      const w = S.won, c = S.stroke, dressed = w >= 0.5, stomp = w > 1.0 ? Math.sin((w - 1.0) * 5) : 0, dx = w > 1.0 ? Math.sin((w - 1.0) * 1.4) * 120 : 0;
      rainOver(ctx, S, 120, 600, w >= 0 ? clamp01((w - 1.8) / 0.6) : 0, c ? (x) => (Math.abs(x - 360 - dx) < 90 ? 780 : null) : null);
      const shiver = w < 0 ? Math.sin(S.t * 40) * 3 : 0, x = 360 + dx + shiver, y = 900 - Math.max(0, stomp) * 18;
      const duckling = () => { ctx.save(); ctx.translate(x, y); ctx.scale(0.95, 0.95); chick(ctx, 0, 0, SUNNY, dx >= 0 ? 1 : -1, dressed ? 'happy' : before(S), S.t, null); ctx.restore(); };
      duckling();
      if (c) { const [cx, cy] = centroid(c); ctx.save(); ctx.translate(x - 360, y - 900); if (!dressed) { ctx.translate(cx, cy); ctx.scale(1 + (0.5 - Math.max(0, w)) * 0.3, 1); ctx.translate(-cx, -cy); } ctx.globalAlpha = 0.92; sticker(() => S.part(ctx, 0, COAT)); ctx.globalAlpha = 1; ctx.fillStyle = WHITE; for (const yy of [820, 852, 884]) { ctx.beginPath(); ctx.arc(cx, yy, 6, 0, 7); ctx.fill(); } ctx.restore();
        const ct = c.reduce((a, q) => Math.min(a, q[1]), 1e9) + (y - 900); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 720, ct + 64); ctx.clip(); duckling(); ctx.restore(); } // its head pokes out of the coat
      if (w < 0 && Math.sin(S.t * 1.3) > 0.9) { sticker(() => blob(ctx, 420, 780, 14, 10, WHITE)); } // a sneeze
      if (stomp > 0.95) S.once('stomp' + Math.floor((w - 1.0) * 5 / Math.PI), () => S.burst(x, 905, 12));
      sunOut(ctx, w >= 0 ? clamp01((w - 1.8) / 0.6) : 0, 600, 560);
      hearts(ctx, w, 1.4, x + 40, 640);
    },
  },
  // 20 -------- the street floods and a paper boat is stuck: draw the drain, then a paper boat; it floats to a child
  {
    bg: RAINY, notes: [523, 659, 784, 1047, 1319], slow: 1.4,
    parts: [{ target: oval(200, 1000, 64, 24), closed: true }, { target: loop([[380, 860], [560, 860], [520, 912], [420, 912]]), closed: true }],
    cues: [[0.4, 500, 0.8, 'sine', -300], [1.3, 900, 0.1, 'triangle', 0], [1.6, 1100, 0.1, 'triangle', 0], [2.3, 1568, 0.4, 'triangle', 0]],
    back(ctx) { rainyStreet(ctx, false); },
    live(ctx, S) {
      const w = S.won, drain = S.lines[0], boat = S.lines[1], low = S.age(0) >= 0 && drain ? clamp01(S.age(0) / 1.6) : 0;
      ctx.fillStyle = PUDDLE; ctx.beginPath(); ctx.ellipse(380, 930, 330 - low * 120, 60 - low * 30, 0, 0, 7); ctx.fill();
      if (drain) { sticker(() => S.part(ctx, 0, '#5B6480', 0)); ctx.strokeStyle = TOY_GREY; ctx.lineWidth = 5; const [cx, cy] = centroid(drain); for (const d of [-24, 0, 24]) { ctx.beginPath(); ctx.moveTo(cx + d, cy - 16); ctx.lineTo(cx + d, cy + 16); ctx.stroke(); } if (low < 1) { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(cx, cy, 30, S.t * 6, S.t * 6 + 4); ctx.stroke(); } }
      const float = w >= 0 ? ease((w - 0.5) / 1.3) : 0;
      if (boat) { const [bx] = centroid(boat), tx = 460 - bx; ctx.save(); ctx.translate(tx * float, Math.sin(S.t * 3) * 4); ctx.rotate(Math.sin(S.t * 2) * 0.04); sticker(() => S.part(ctx, 0, WHITE, 1)); sticker(() => shape(ctx, [[bx - 6, 860], [bx + 4, 790], [bx + 46, 860]], '#E8F2FF')); ctx.restore(); }
      const happy = w > 1.6; ctx.save(); ctx.translate(575, 900); ctx.scale(-0.85, 0.85); kid(ctx, S.t, happy ? 'happy' : 'sad', happy ? 0.8 : 0); ctx.restore();
      sunOut(ctx, w >= 0 ? clamp01((w - 1.4) / 0.6) : 0, 140, 540);
      hearts(ctx, w, 1.8, 540, 680);
      if (w > 1.7) S.once('catch', () => S.burst(480, 860, 30));
    },
  },  // ======== chapter 5: Beach Clean-up (rescue, noon, turquoise and sand) ========
  // 21 -------- a turtle is stuck on its back: draw a wave; it rolls in, flips the turtle, and the turtle swims off
  {
    bg: BEACH_SKY, target: curve([[120, 900], [190, 770], [320, 740], [430, 820]]), notes: [523, 659, 784, 1047], slow: 1.0,
    cues: [[0.2, 300, 0.9, 'sine', -200], [0.9, 700, 0.15, 'triangle', 300], [1.5, 1047, 0.2, 'triangle', 0], [2.1, 1319, 0.3, 'triangle', 0]],
    back(ctx) { beach(ctx); },
    live(ctx, S) {
      const w = S.won, l = S.stroke, roll = w >= 0 ? 1 - ease((w - 0.7) / 0.5) : 1, go = w >= 0 ? ease((w - 1.3) / 1.0) : 0;
      if (l) { const dx = w >= 0 ? Math.sin(clamp01(w / 1.4) * Math.PI) * 80 : 0; ctx.save(); ctx.translate(dx, Math.sin(S.t * 2) * 5); sticker(() => S.part(ctx, 30, '#4FC8F0')); S.part(ctx, 8, WHITE); ctx.restore(); }
      const x = 470 + go * 120, y = 900 - go * 70 - (roll > 0 && roll < 1 ? Math.sin(roll * Math.PI) * 70 : 0);
      seaTurtle(ctx, x, y + Math.sin(S.t * 2) * 4 * go, S.t, w > 0.9 ? 'happy' : before(S), 1, roll);
      if (go > 0.5) { ctx.fillStyle = 'rgba(79,200,240,0.6)'; ctx.beginPath(); ctx.ellipse(x, y - 4, 130, 22, 0, 0, 7); ctx.fill(); }
      if (w > 0.8) S.once('flip', () => S.burst(470, 860, 24));
      hearts(ctx, w, 1.6, x, y - 150);
    },
  },
  // 22 -------- a crab has nowhere to hide from the gulls: draw a sandcastle; it scuttles up and waves from the top
  {
    bg: BEACH_SKY, closed: true, target: loop([[280, 900], [300, 760], [390, 680], [480, 760], [500, 900]]), notes: [440, 554, 659, 880], slow: 1.2,
    cues: [[0.4, 900, 0.05, 'square', 0], [0.55, 950, 0.05, 'square', 0], [0.7, 1000, 0.05, 'square', 0], [1.4, 1319, 0.25, 'triangle', 0], [2.0, 1568, 0.3, 'triangle', 0]],
    back(ctx) { beach(ctx); },
    live(ctx, S) {
      const w = S.won, c = S.stroke, safe = w >= 0 ? ease((w - 0.3) / 0.9) : 0, top = c ? c.reduce((a, q) => (q[1] < a[1] ? q : a), [0, 1e9]) : [390, 680];
      for (let i = 0; i < 2; i++) { const a = S.t * 1.4 + i * Math.PI, gx = 360 + Math.cos(a) * 200 + safe * (i ? 500 : -500), gy = 430 + Math.sin(a) * 50 - safe * 200; gull(ctx, gx, gy, S.t + i, safe > 0.3 ? 'happy' : 'draw', 0.6, Math.sin(a) > 0 ? -1 : 1, 1); }
      if (c) { sticker(() => S.part(ctx, 0, CASTLE)); ctx.fillStyle = CASTLE_DARK; const [cx, cy] = centroid(c); box(ctx, cx - 26, cy + 30, 52, 60, 26, CASTLE_DARK); for (const [a, b] of [[-50, -20], [40, -10], [-10, -60]]) { ctx.beginPath(); ctx.ellipse(cx + a, cy + b, 12, 6, 0, 0, 7); ctx.fill(); }
        sticker(() => { stick(ctx, [[top[0], top[1]], [top[0], top[1] - 70]], 6, WOOD_DARK); shape(ctx, [[top[0], top[1] - 70], [top[0] + 44, top[1] - 58 + Math.sin(S.t * 6) * 4], [top[0], top[1] - 46]], CORAL); }); }
      const shake = w < 0 ? Math.sin(S.t * 30) * 3 : 0, cx0 = 150 + shake, k = w >= 0 ? ease((w - 0.4) / 0.9) : 0;
      const x = cx0 + (top[0] - 60 - cx0) * k, y = 920 + (top[1] + 40 - 920) * k - Math.sin(k * Math.PI) * 120;
      ctx.save(); ctx.translate(x, y); ctx.scale(0.8, 0.8); crab(ctx, 0, 0, S.t, moodOf(S, 0.6), w > 1.3 ? 1 : 0); ctx.restore();
      hearts(ctx, w, 1.4, top[0] + 60, top[1] - 120);
      if (w > 1.3) S.once('top', () => S.burst(top[0], top[1], 26));
    },
  },
  // 23 -------- litter blows around a seagull: draw a bin; the litter flies in and the gull salutes
  {
    bg: BEACH_SKY, closed: true, target: loop([[430, 740], [570, 740], [550, 900], [450, 900]]), notes: [392, 494, 587, 784], slow: 1.0,
    cues: [[0.4, 600, 0.08, 'square', -200], [0.7, 650, 0.08, 'square', -200], [1.0, 700, 0.08, 'square', -200], [1.6, 1175, 0.3, 'triangle', 0], [2.1, 1568, 0.3, 'triangle', 0]],
    back(ctx) { beach(ctx); },
    live(ctx, S) {
      const w = S.won, b = S.stroke, mouth = b ? [centroid(b)[0], b.reduce((a, q) => Math.min(a, q[1]), 1e9)] : [500, 740];
      if (b) { sticker(() => S.part(ctx, 0, MINT)); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(mouth[0] - 50, mouth[1] + 20, 100, 10); sticker(() => { blob(ctx, mouth[0], mouth[1] + 80, 22, 22, WHITE); blob(ctx, mouth[0], mouth[1] + 80, 8, 14, GRASS, 0.5); }); }
      for (let i = 0; i < 4; i++) {
        const go = w >= 0 ? ease((w - 0.3 - i * 0.25) / 0.45) : 0, a = S.t * (1.6 + i * 0.2) + i * 1.6, fx = 220 + Math.cos(a) * 130, fy = 740 + Math.sin(a * 1.3) * 60;
        if (go >= 1) continue;
        ctx.save(); ctx.translate(fx + (mouth[0] - fx) * go, fy + (mouth[1] + 20 - fy) * go - Math.sin(go * Math.PI) * 140); ctx.rotate(S.t * 3 + i); litter(ctx, i % 3); ctx.restore();
      }
      const salute = w >= 0 ? ease((w - 1.4) / 0.3) : 0;
      gull(ctx, 220, 905, S.t, moodOf(S, 1.2), 1.15, 1, w < 0 ? 1 : 0, salute);
      hearts(ctx, w, 1.6, 260, 700);
      if (w > 1.4) S.once('salute', () => S.burst(mouth[0], mouth[1], 26));
    },
  },
  // 24 -------- a starfish dries out on the hot sand: draw a pool; it fills, the starfish splashes in and smiles
  {
    bg: BEACH_SKY, closed: true, target: oval(470, 940, 140, 46), notes: [523, 659, 784, 988], slow: 1.2,
    cues: [[0.3, 400, 0.8, 'sine', 300], [1.2, 900, 0.1, 'triangle', -400], [1.3, 300, 0.4, 'sine', -100], [2.0, 1319, 0.3, 'triangle', 0]],
    back(ctx) { beach(ctx); },
    live(ctx, S) {
      const w = S.won, p = S.stroke, fill = w >= 0 ? ease(w / 0.9) : 0, k = w >= 0 ? ease((w - 0.9) / 0.5) : 0;
      if (w < 0) { ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4; for (let i = 0; i < 3; i++) { ctx.beginPath(); const x = 160 + i * 50, y = 800 - ((S.t * 40 + i * 20) % 60); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10, y - 15, x, y - 30); ctx.stroke(); } }
      let box2 = null;
      if (p) { sticker(() => S.part(ctx, 0, '#E8C27E')); const ys = p.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys); box2 = [centroid(p)[0], (y0 + y1) / 2];
        ctx.save(); trace2(ctx, p); ctx.clip(); ctx.fillStyle = '#5FD0F5'; ctx.fillRect(0, y1 - (y1 - y0) * fill, 720, 400); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(box2[0] - 30, y0 + 16, 50, 6, 0, 0, 7); ctx.fill(); ctx.restore(); }
      const tx = box2 ? box2[0] : 470, ty = box2 ? box2[1] : 940, x = 200 + (tx - 200) * k, y = 900 + (ty - 900) * k - Math.sin(k * Math.PI) * 160;
      const wet = k >= 1, sz = 1.5 + (wet ? Math.sin(S.t * 3) * 0.05 : 0), wilt = w < 0 ? Math.sin(S.t * 2) * 0.1 : 0;
      ctx.save(); ctx.translate(x, y); ctx.rotate(wilt + (k > 0 && k < 1 ? k * 6 : 0)); starfish(ctx, 0, 0, S.t, wet || w > 0.9 ? ORANGE : DRY_STAR, wet ? 'happy' : before(S), sz); ctx.restore();
      if (wet) { ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4; for (let i = 0; i < 2; i++) { const a = ((w - 1.4) * 0.7 + i / 2) % 1; ctx.globalAlpha = 1 - a; ctx.beginPath(); ctx.ellipse(tx, ty, 40 + a * 80, 10 + a * 20, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; }
      if (wet) S.once('plop', () => S.burst(tx, ty, 30));
      hearts(ctx, w, 1.6, tx + 70, ty - 140);
    },
  },
  // 25 -------- a child's float drifts away and the pier is broken: draw a lifebuoy, then the pier; the child walks out
  {
    bg: BEACH_SKY, notes: [523, 659, 784, 1047, 1319], slow: 1.4,
    parts: [{ target: circle(250, 612, 46), closed: true }, { target: [[180, 800], [600, 800]] }],
    cues: [[0.3, 600, 0.1, 'triangle', 0], [0.6, 700, 0.1, 'triangle', 0], [0.9, 800, 0.1, 'triangle', 0], [1.6, 1175, 0.2, 'triangle', 0], [2.2, 1568, 0.4, 'triangle', 0]],
    back(ctx) { beach(ctx, true); sticker(() => { for (const x of [300, 450, 590]) box(ctx, x - 9, 800, 18, 90, 6, WOOD_DARK); box(ctx, 241, 560, 18, 330, 6, WOOD_DARK); stick(ctx, [[250, 568], [250, 556]], 8, NAVY); }); },
    live(ctx, S) {
      const w = S.won, ring = S.lines[0], pier = S.lines[1], a0 = ring ? S.age(0) : -1, thrown = a0 >= 0 ? ease(a0 / 0.9) : 0;
      const fx = thrown > 0 ? 560 : 560 + Math.sin(S.t * 0.6) * 40, fy = 860 + Math.sin(S.t * 2) * 5;
      const lift = w >= 0 ? ease((w - 1.6) / 0.4) : 0, kx = w >= 0 ? 110 + ease((w - 0.3) / 1.3) * 380 : 110;
      const deck = pier ? (topAt(pier, kx) ?? 800) : 800, ky = kx <= 180 ? 815 : deck - 12;
      if (pier) { sticker(() => S.part(ctx, 26, WOOD, 1)); planks(ctx, pier); }
      if (lift < 1) duckFloat(ctx, fx, fy);
      if (ring) { const [cx, cy] = centroid(ring), tx = 610, ty = fy - 2, rx = cx + (tx - cx) * thrown, ry = cy + (ty - cy) * thrown - Math.sin(thrown * Math.PI) * 160;
        ctx.save(); ctx.translate(rx, ry); ctx.rotate(thrown * 6.28); ctx.scale(1 - thrown * 0.25, 1 - thrown * 0.55); ctx.translate(-cx, -cy); sticker(() => stick(ctx, [...ring, ring[0]], 20, WHITE)); for (let i = 0; i < 4; i++) { const q = pointAt(ring, i / 4 + 0.06); ctx.fillStyle = CORAL; ctx.beginPath(); ctx.arc(q[0], q[1], 9, 0, 7); ctx.fill(); } ctx.restore(); }
      ctx.save(); ctx.translate(kx, ky); ctx.scale(0.8, 0.8); kid(ctx, S.t, moodOf(S, 1.6), lift, CORAL); ctx.restore();
      if (lift >= 1) { ctx.save(); ctx.translate(kx + 40, ky - 70); ctx.scale(0.7, 0.7); duckFloat(ctx, 0, 0); ctx.restore(); }
      if (thrown >= 1) S.once('ring', () => S.burst(610, fy, 16));
      if (lift >= 1) S.once('got', () => S.burst(kx + 40, ky - 80, 30));
      hearts(ctx, w, 1.8, kx, ky - 230);
    },
  },
  // ======== chapter 6: Garden Glow-up (fix, spring, pink and leaf green) ========
  // 26 -------- the fence has a gap and a bunny keeps escaping: draw a plank; the bunny pops back over and nuzzles it
  {
    bg: SPRING_SKY, target: [[250, 850], [470, 850]], notes: [523, 659, 784, 1047], slow: 1.0,
    cues: [[0.3, 500, 0.08, 'square', 0], [0.5, 520, 0.08, 'square', 0], [1.0, 700, 0.3, 'sine', 500], [1.7, 1319, 0.3, 'triangle', 0]],
    back(ctx) { springGarden(ctx); sticker(() => { for (const [x, c] of [[160, PINKY], [300, SUNNY], [430, VIOLET], [570, CORAL]]) { stick(ctx, [[x, 800], [x, 720]], 7, GRASS); bloom(ctx, x, 712, 16, c); } }); },
    live(ctx, S) {
      const w = S.won, k = w >= 0 ? ease((w - 0.3) / 0.8) : 0, behind = k > 0.55;
      const x0 = 360 + Math.sin(S.t * 1.2) * 220, bx = w >= 0 ? x0 + (360 - x0) * k : x0, by = 990 + (835 - 990) * k - Math.sin(k * Math.PI) * 220 - (w < 0 ? hop(S.t, 4, 30) : 0);
      const draw = () => { ctx.save(); ctx.translate(bx, by); ctx.rotate(behind && w > 1.2 ? Math.sin(S.t * 5) * 0.12 : 0); bunny(ctx, 0, 0, S.t, moodOf(S, 0.9), 1, w < 0 ? (Math.cos(S.t * 1.2) >= 0 ? 1 : -1) : 1, behind ? Math.sin(S.t * 6) * 0.2 : 0); ctx.restore(); };
      if (behind) draw();
      gardenFence(ctx, false);
      if (S.stroke) sticker(() => S.part(ctx, 18, FENCE));
      if (!behind) draw();
      hearts(ctx, w, 1.4, 420, 640);
      if (k >= 1) S.once('home', () => S.burst(360, 760, 26));
    },
  },
  // 27 -------- a sunflower droops, too heavy: draw a stake; the stem straightens along it and the flower grins at the sun
  {
    bg: SPRING_SKY, target: [[470, 900], [470, 560]], notes: [440, 554, 659, 880], slow: 1.1,
    cues: [[0.4, 300, 0.6, 'sine', 400], [1.1, 880, 0.1, 'triangle', 0], [1.3, 1047, 0.1, 'triangle', 0], [1.9, 1319, 0.3, 'triangle', 0]],
    back(ctx) { springGarden(ctx, [140, 560]); sticker(() => box(ctx, 330, 880, 200, 40, 18, SOIL)); },
    live(ctx, S) {
      const w = S.won, u = w >= 0 ? ease((w - 0.3) / 1.0) : Math.sin(S.t * 1.5) * 0.04, l = S.stroke;
      const sx = l ? centroid(l)[0] : 470, lerp = (a, b) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      const stem = curve([[420, 900], lerp([430, 760], [sx - 30, 760]), lerp([520, 700], [sx - 30, 640]), lerp([570, 790], [sx - 30, 560])]);
      if (l) sticker(() => S.part(ctx, 14, WOOD));
      sticker(() => { stick(ctx, stem, 16, GRASS); const m = pointAt(stem, 0.45); blob(ctx, m[0] - 30, m[1], 30, 13, GRASS, -0.5); blob(ctx, m[0] + 30, m[1] + 20, 30, 13, GRASS, 0.5); });
      if (u > 0.8) sticker(() => { for (const y of [780, 650]) stick(ctx, [[sx - 34, y], [sx + 4, y]], 8, CORAL); });
      const h = stem[stem.length - 1], turn = 2.2 * (1 - u) - (w > 1.3 ? 0.25 : 0);
      sunflowerHead(ctx, h[0] + 20 * (1 - u), h[1] + 40 * (1 - u), 56, S.t, moodOf(S, 1.0), turn);
      hearts(ctx, w, 1.5, h[0] + 80, h[1] - 90);
      if (u >= 1) S.once('up', () => S.burst(h[0], h[1], 30));
    },
  },
  // 28 -------- a bird house has nowhere to land: draw a perch; two birds land on it and sing a duet
  {
    bg: SPRING_SKY, target: [[300, 664], [420, 664]], notes: [659, 784, 988, 1319], slow: 1.0,
    cues: [[0.6, 1319, 0.12, 'triangle', 200], [0.8, 1568, 0.12, 'triangle', 200], [1.3, 1175, 0.15, 'triangle', 0], [1.5, 1568, 0.15, 'triangle', 0], [1.7, 1319, 0.15, 'triangle', 0], [2.1, 1760, 0.3, 'triangle', 0]],
    back(ctx) { springGarden(ctx); sticker(() => { box(ctx, 352, 680, 16, 230, 6, WOOD_DARK); box(ctx, 290, 540, 140, 140, 18, PINKY); shape(ctx, [[268, 552], [360, 464], [452, 552]], VIOLET); }); ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(360, 600, 22, 0, 7); ctx.fill(); },
    live(ctx, S) {
      const w = S.won, l = S.stroke, perch = l ? l.reduce((a, q) => a + q[1], 0) / l.length : 664;
      if (l) sticker(() => S.part(ctx, 12, WOOD));
      [[SKY, 318, -1], [CORAL, 402, 1]].forEach(([c, px, side], i) => {
        const k = w >= 0 ? ease((w - 0.3 - i * 0.25) / 0.6) : 0, a = S.t * 1.6 + i * Math.PI, fx = 360 + Math.cos(a) * 220, fy = 470 + Math.sin(a * 2) * 40;
        const x = fx + (px - fx) * k, y = fy + (perch - 6 - fy) * k, sing = w > 1.2 && Math.sin(S.t * 6 + i * Math.PI) > 0;
        songbird(ctx, x, y, S.t + i, c, moodOf(S, 0.9), k >= 1 ? -side : (Math.sin(a) > 0 ? -1 : 1), k < 1 ? 1 : 0, 1.1);
        if (sing) note(ctx, x + side * 50, y - 110 - ((S.t * 60) % 40), 22, c);
      });
      hearts(ctx, w, 1.6, 520, 520);
      if (w > 1.0) S.once('land', () => S.burst(360, perch - 40, 24));
    },
  },
  // 29 -------- the garden pond is dry and cracked: draw the pond; it fills, lilies open and a frog lands with a plop
  {
    bg: SPRING_SKY, closed: true, target: oval(380, 960, 190, 56), notes: [392, 494, 587, 784], slow: 1.3,
    cues: [[0.2, 200, 1.0, 'sine', 200], [1.3, 700, 0.1, 'triangle', -500], [1.4, 250, 0.3, 'sine', -80], [2.0, 1175, 0.3, 'triangle', 0]],
    back(ctx) { springGarden(ctx); ctx.fillStyle = SOIL; ctx.beginPath(); ctx.ellipse(380, 960, 210, 64, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#A88560'; ctx.lineWidth = 4; for (const p of [[[260, 950], [300, 940], [320, 970]], [[400, 930], [430, 960], [470, 950]], [[340, 990], [380, 975], [420, 1000]]]) { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (const q of p) ctx.lineTo(q[0], q[1]); ctx.stroke(); } },
    live(ctx, S) {
      const w = S.won, p = S.stroke, fill = w >= 0 ? ease(w / 0.9) : 0, open = w >= 0 ? ease((w - 0.8) / 0.6) : 0, k = w >= 0 ? ease((w - 1.0) / 0.5) : 0;
      let c = [380, 960];
      if (p) { c = centroid(p); const ys = p.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
        ctx.save(); trace2(ctx, p); ctx.clip(); ctx.fillStyle = '#5FC8F5'; ctx.fillRect(0, y1 - (y1 - y0) * fill, 720, 400); ctx.restore(); sticker(() => S.part(ctx, 10, '#A88560'));
        if (fill > 0.8) { lily(ctx, c[0] - 90, c[1] + 4, open); lily(ctx, c[0] + 20, c[1] - 10, open, 40); lily(ctx, c[0] + 110, c[1] + 10, open * 0.8, 28); } }
      const fx = 110 + (c[0] + 20 - 110) * k, fy = 900 + (c[1] - 10 - 900) * k - Math.sin(k * Math.PI) * 200;
      frog(ctx, fx, fy, S.t, moodOf(S, 1.3), 0.85, 1, k > 0 && k < 1 ? 1 : 0);
      if (k >= 1) { S.once('plop', () => S.burst(c[0] + 20, c[1] - 20, 28)); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4; const a = ((w - 1.5) * 0.8) % 1; ctx.globalAlpha = 1 - a; ctx.beginPath(); ctx.ellipse(c[0] + 20, c[1], 40 + a * 90, 10 + a * 22, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      hearts(ctx, w, 1.6, c[0] + 120, c[1] - 160);
    },
  },
  // 30 -------- a bare garden arch looks sad: draw an arch, then a vine; leaves grow along it and roses bloom one by one
  {
    bg: SPRING_SKY, notes: [523, 659, 784, 1047, 1319], slow: 1.5,
    parts: [{ target: curve([[220, 900], [228, 660], [360, 560], [492, 660], [500, 900]]) }, { target: curve([[200, 860], [270, 760], [250, 660], [330, 590], [420, 600], [480, 680], [520, 780]]) }],
    cues: [[0.4, 784, 0.1, 'triangle', 0], [0.7, 880, 0.1, 'triangle', 0], [1.0, 988, 0.1, 'triangle', 0], [1.3, 1175, 0.1, 'triangle', 0], [1.6, 1319, 0.1, 'triangle', 0], [2.2, 1568, 0.4, 'triangle', 0]],
    back(ctx) { springGarden(ctx); },
    live(ctx, S) {
      // stepping stones lead through the arch; drawn here, not in back(), because a tall screen repeats each column's main ground colour below the picture
      sticker(() => { for (const [x, y, rx, ry] of [[362, 950, 40, 14], [352, 1012, 48, 16], [366, 1080, 56, 18], [350, 1156, 64, 20]]) blob(ctx, x, y, rx, ry, '#F2E3C6', 0); });
      const w = S.won, arch = S.lines[0], vine = S.lines[1], grow = w >= 0 ? ease(w / 1.0) : 0;
      if (arch) sticker(() => S.part(ctx, 24, WHITE, 0));
      if (vine) { const v = upTo(vine, Math.max(0.02, grow)); sticker(() => stick(ctx, v, 10, GRASS)); for (let i = 1; i < 12; i++) { const f = i / 12; if (f > grow) break; const q = pointAt(vine, f); sticker(() => blob(ctx, q[0] + (i % 2 ? 14 : -14), q[1], 15, 8, GRASS, i % 2 ? 0.6 : -0.6)); } }
      if (vine) for (let i = 0; i < 6; i++) { const f = 0.08 + i * 0.17, o = w >= 0 ? ease((w - 0.6 - i * 0.2) / 0.3) : 0; if (o <= 0) continue; const q = pointAt(vine, f); sticker(() => bloom(ctx, q[0], q[1], 14 * o, i % 2 ? PINKY : CORAL)); if (o >= 1) S.once('rose' + i, () => S.burst(q[0], q[1], 8)); }
      const happy = w > 1.4, bx = happy ? 360 + Math.cos(S.t * 1.5) * 150 : 560 + Math.sin(S.t * 0.8) * 30, by = happy ? 650 + Math.sin(S.t * 3) * 60 : 840 + Math.sin(S.t * 2) * 10;
      bee(ctx, bx, by, S.t, moodOf(S, 1.4));
      hearts(ctx, w, 2.0, 360, 500);
    },
  },
  // ======== chapter 7: Farm Friends (rescue, golden afternoon) ========
  // 31 -------- sheep are stuck outside their field: draw a gate; it swings open and the sheep bound through one by one
  {
    bg: GOLD_SKY, closed: true, target: loop([[300, 760], [440, 760], [440, 900], [300, 900]]), notes: [392, 494, 587, 784], slow: 1.2,
    cues: [[0.4, 300, 0.3, 'sawtooth', -100], [0.9, 700, 0.12, 'triangle', 300], [1.2, 760, 0.12, 'triangle', 300], [1.5, 820, 0.12, 'triangle', 300], [2.0, 1175, 0.3, 'triangle', 0]],
    back(ctx) { goldenFarm(ctx, 520); },
    live(ctx, S) {
      const w = S.won, g = S.stroke, open = w >= 0 ? ease((w - 0.3) / 0.5) : 0;
      const fence = () => sticker(() => { stick(ctx, [[-20, 800], [290, 800]], 14, FENCE); stick(ctx, [[-20, 860], [290, 860]], 14, FENCE); stick(ctx, [[450, 800], [740, 800]], 14, FENCE); stick(ctx, [[450, 860], [740, 860]], 14, FENCE); for (const x of [40, 160, 290, 450, 580, 700]) box(ctx, x - 10, 760, 20, 150, 6, FENCE); });
      const sheepAt = (i) => { const go = w >= 0 ? ease((w - 0.8 - i * 0.35) / 0.6) : 0, sx = 520 + i * 60 - go * (210 + i * 30), sy = 1010 - i * 20 - go * (150 - i * 20) - Math.sin(go * Math.PI) * 120 - (w < 0 ? hop(S.t + i, 3, 10) : 0); return [go, sx, sy]; };
      for (let i = 0; i < 3; i++) { const [go, sx, sy] = sheepAt(i); if (go > 0.6) { ctx.save(); ctx.translate(sx, sy); ctx.scale(-0.7, 0.7); sheep(ctx, S.t + i, 'happy', 1); ctx.restore(); } }
      fence();
      if (g) { const x0 = g.reduce((a, q) => Math.min(a, q[0]), 1e9); ctx.save(); ctx.translate(x0, 0); ctx.scale(1 - open * 0.75, 1); ctx.translate(-x0, 0); sticker(() => S.part(ctx, 0, WOOD)); const [cx, cy] = centroid(g); ctx.strokeStyle = WOOD_DARK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx - 50, cy - 50); ctx.lineTo(cx + 50, cy + 50); ctx.stroke(); ctx.restore(); }
      for (let i = 0; i < 3; i++) { const [go, sx, sy] = sheepAt(i); if (go <= 0.6) { ctx.save(); ctx.translate(sx, sy); ctx.scale(-0.8, 0.8); sheep(ctx, S.t + i, go > 0 ? 'happy' : before(S), go > 0 ? 1 : 0); ctx.restore(); } }
      hearts(ctx, w, 2.0, 370, 640);
      if (w > 2.0) S.once('in', () => S.burst(370, 760, 26));
    },
  },
  // 32 -------- chicks are scattered in the long grass: draw a basket; the chicks hop in and peep in a chord
  {
    bg: GOLD_SKY, closed: true, target: loop([[290, 820], [296, 866], [340, 900], [420, 900], [464, 866], [470, 820]]), notes: [659, 784, 988, 1319], slow: 1.2,
    cues: [[0.5, 1568, 0.08, 'triangle', 300], [0.8, 1760, 0.08, 'triangle', 300], [1.1, 1976, 0.08, 'triangle', 300], [1.4, 2093, 0.08, 'triangle', 300], [1.9, 1319, 0.3, 'triangle', 0]],
    back(ctx) { goldenFarm(ctx, 540); sticker(() => { for (const x of [80, 200, 560, 660]) tuft(ctx, x, 960, GRASS); }); },
    live(ctx, S) {
      const w = S.won, b = S.stroke, rim = b ? b.reduce((a, q) => Math.min(a, q[1]), 1e9) : 820, [cx] = b ? centroid(b) : [380];
      if (b) sticker(() => { const x0 = b.reduce((a, q) => Math.min(a, q[0]), 1e9), x1 = b.reduce((a, q) => Math.max(a, q[0]), 0); stick(ctx, curve([[x0 + 10, rim], [cx, rim - 110], [x1 - 10, rim]]), 12, WOOD_DARK); });
      const spots = [[110, 980], [230, 1040], [560, 1000], [650, 1060]]; // they land two at the back and two in front, facing each other
      spots.forEach(([x0, y0], i) => { const k = w >= 0 ? ease((w - 0.3 - i * 0.3) / 0.45) : 0, tx = cx + [-50, 50, -26, 26][i], ty = rim + [10, 10, 34, 34][i], x = x0 + (tx - x0) * k, y = y0 + (ty - y0) * k - Math.sin(k * Math.PI) * 160 - (w < 0 ? hop(S.t + i, 5, 12) : 0);
        const sz = 1 - 0.28 * k; ctx.save(); ctx.translate(x, y); ctx.scale(sz, sz); // they shrink a little into the basket so all four heads show
        chick(ctx, 0, 0, SUNNY, k < 1 ? (x0 < 380 ? 1 : -1) : tx < cx ? 1 : -1, k > 0 ? 'happy' : before(S), S.t + i, null, k >= 1 ? Math.sin(S.t * 6 + i) * 0.1 : 0); ctx.restore();
        if (k >= 1) S.once('in' + i, () => S.burst(tx, ty - 40, 8)); });
      if (b) { sticker(() => S.part(ctx, 0, '#E8B464')); ctx.save(); trace2(ctx, b); ctx.clip(); ctx.strokeStyle = '#C98F3E'; ctx.lineWidth = 5; for (let y = rim + 16; y < rim + 100; y += 18) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(720, y); ctx.stroke(); } for (let x = 0; x < 720; x += 26) { ctx.beginPath(); ctx.moveTo(x, rim); ctx.lineTo(x + 8, rim + 120); ctx.stroke(); } ctx.restore(); }
      hearts(ctx, w, 1.8, cx + 90, rim - 160);
    },
  },
  // 33 -------- the cow is hungry and the field is bare: draw a haystack; the cow munches it and moos
  {
    bg: GOLD_SKY, closed: true, target: loop([[380, 900], [396, 800], [470, 750], [544, 800], [560, 900]]), notes: [262, 330, 392, 523], slow: 1.1,
    cues: [[0.5, 180, 0.9, 'sawtooth', -40], [1.5, 600, 0.05, 'square', 0], [1.7, 600, 0.05, 'square', 0], [1.9, 600, 0.05, 'square', 0], [2.4, 1047, 0.3, 'triangle', 0]],
    back(ctx) { goldenFarm(ctx); ctx.fillStyle = 'rgba(155,106,69,0.35)'; ctx.beginPath(); ctx.ellipse(380, 930, 300, 40, 0, 0, 7); ctx.fill(); },
    live(ctx, S) {
      const w = S.won, h = S.stroke, eat = w >= 0 ? clamp01((w - 0.6) / 1.4) : 0, chew = w >= 0.6 && w < 2.2 ? 1 : 0;
      if (h) { const [cx] = centroid(h), base = h.reduce((a, q) => Math.max(a, q[1]), 0), s = 1 - eat * 0.18; ctx.save(); ctx.translate(cx, base); ctx.scale(s, s); ctx.translate(-cx, -base); sticker(() => S.part(ctx, 0, HAY)); ctx.strokeStyle = HAY_DARK; ctx.lineWidth = 4; for (let i = 0; i < 7; i++) { const x = cx - 60 + i * 20; ctx.beginPath(); ctx.moveTo(x, base - 10); ctx.lineTo(x + 6, base - 90 + Math.abs(i - 3) * 14); ctx.stroke(); } ctx.restore();
        if (chew) for (let i = 0; i < 4; i++) { const a = ((w - 0.6) * 1.3 + i / 4) % 1; ctx.save(); ctx.globalAlpha = 1 - a; ctx.translate(cx - 70 - a * 60, 800 - Math.sin(a * Math.PI) * 80); ctx.rotate(a * 6 + i); ctx.fillStyle = HAY_DARK; ctx.fillRect(-12, -2, 24, 4); ctx.restore(); } }
      const walk = w >= 0 ? ease(w / 0.6) : 0, x = 170 + walk * 70;
      cow(ctx, x, 930, S.t, moodOf(S, 0.6), 1, 1, chew ? 0.6 : (w < 0 ? 0.15 + Math.sin(S.t) * 0.1 : 0));
      if (w > 2.2) { const m = Math.min(1, (w - 2.2) / 0.3); note(ctx, x + 110, 700 - m * 40, 28, MANE); note(ctx, x + 160, 660 - m * 60, 22, MANE); }
      hearts(ctx, w, 2.3, x - 40, 680);
      if (w > 2.2) S.once('moo', () => S.burst(x + 80, 760, 24));
    },
  },
  // 34 -------- the pony limps, a shoe is lost: draw a horseshoe; it clicks on and the pony prances
  {
    bg: GOLD_SKY, target: curve([[290, 600], [292, 700], [360, 750], [428, 700], [430, 600]]), notes: [523, 659, 784, 1047], slow: 1.2,
    cues: [[0.6, 1500, 0.06, 'square', 0], [1.1, 600, 0.06, 'square', 0], [1.3, 650, 0.06, 'square', 0], [1.5, 600, 0.06, 'square', 0], [1.7, 650, 0.06, 'square', 0], [2.1, 1319, 0.3, 'triangle', 0]],
    back(ctx) { goldenFarm(ctx); },
    live(ctx, S) {
      const w = S.won, s = S.stroke, fly = w >= 0 ? ease(w / 0.6) : 0, on = fly >= 1, prance = w >= 0 ? ease((w - 0.8) / 0.4) : 0;
      const px = 330 + (w > 1.2 ? Math.sin((w - 1.2) * 1.5) * 90 : 0), limp = on ? 0 : 1, bob = !on ? Math.abs(Math.sin(S.t * 3)) * 6 : 0;
      pony(ctx, px, 920 - bob, S.t, moodOf(S, 0.7), 1, w > 1.2 && Math.cos((w - 1.2) * 1.5) < 0 ? -1 : 1, prance, limp);
      if (s && !on) { const [cx, cy] = centroid(s), tx = px + 44, ty = 912; ctx.save(); ctx.translate(cx + (tx - cx) * fly, cy + (ty - cy) * fly - Math.sin(fly * Math.PI) * 80); ctx.scale(1 - fly * 0.82, 1 - fly * 0.82); ctx.translate(-cx, -cy); sticker(() => S.part(ctx, 22, TOY_GREY)); ctx.restore(); }
      if (on) { S.once('click', () => S.burst(px + 44, 900, 24)); const d = w > 1.2 && Math.cos((w - 1.2) * 1.5) < 0 ? -1 : 1; sticker(() => stick(ctx, curve([[px + d * 34, 914 - prance * 12], [px + d * 44, 924 - prance * 12], [px + d * 54, 914 - prance * 12]]), 7, TOY_GREY)); }
      hearts(ctx, w, 1.6, px + 90, 620);
    },
  },
  // 35 -------- the animals are thirsty and the pump is broken: draw a trough, then the handle; water fills it and everyone drinks
  {
    bg: GOLD_SKY, notes: [392, 494, 587, 784, 988], slow: 1.4,
    parts: [{ target: loop([[300, 840], [600, 840], [580, 910], [320, 910]]), closed: true }, { target: [[200, 636], [320, 580]] }],
    cues: [[0.3, 300, 0.15, 'square', 200], [0.7, 300, 0.15, 'square', 200], [1.1, 300, 0.15, 'square', 200], [1.4, 500, 0.6, 'sine', -200], [2.2, 1319, 0.4, 'triangle', 0]],
    back(ctx) { goldenFarm(ctx, 540); pump(ctx); },
    live(ctx, S) {
      const w = S.won, tr = S.lines[0], hd = S.lines[1], pumpA = w >= 0 && w < 1.6 ? Math.sin(w * 8) * 0.35 : 0, fill = w >= 0 ? ease((w - 0.4) / 1.2) : 0, come = w >= 0 ? ease((w - 1.0) / 0.8) : 0;
      if (hd) { ctx.save(); ctx.translate(200, 636); ctx.rotate(pumpA); ctx.translate(-200, -636); sticker(() => S.part(ctx, 16, '#3F6FB8', 1)); ctx.restore(); }
      if (w >= 0 && w < 1.8) { ctx.fillStyle = '#7FC8FF'; ctx.fillRect(250, 736, 12, (tr ? tr.reduce((a, q) => Math.min(a, q[1]), 1e9) : 840) - 736 + 20); }
      const drinkers = [[(x, y) => { ctx.save(); ctx.translate(x, y); ctx.scale(-0.6, 0.6); sheep(ctx, S.t, come >= 1 ? 'happy' : before(S), come > 0 ? 1 : 0); ctx.restore(); }, 500, 1100], [(x, y) => pig(ctx, x, y, S.t, come >= 1 ? 'happy' : before(S), 0.6, -1, 0), 640, 1020], [(x, y) => { ctx.save(); ctx.translate(x, y); ctx.scale(0.7, 0.7); chick(ctx, 0, 0, SUNNY, -1, come >= 1 ? 'happy' : before(S), S.t, null, come >= 1 ? 0.3 : 0); ctx.restore(); }, 590, 950]];
      drinkers.forEach(([draw, x0, y0], i) => { const tx = [560, 420, 270][i], ty = [1020, 1030, 1010][i], q = clamp01(come * 1.3 - i * 0.15); draw(x0 + (tx - x0) * q, y0 + (ty - y0) * q - (q > 0 && q < 1 ? hop(w, 6, 20) : 0)); });
      if (tr) { sticker(() => S.part(ctx, 0, WOOD, 0)); const ys = tr.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys); ctx.save(); trace2(ctx, tr); ctx.clip(); ctx.fillStyle = '#5FC8F5'; ctx.fillRect(0, y1 - (y1 - y0) * fill * 0.8, 720, 300); ctx.restore(); }
      hearts(ctx, w, 2.0, 450, 680);
      if (w > 1.6) S.once('drink', () => S.burst(450, 840, 30));
    },
  },
  // ======== chapter 8: Snowy Fix (fix, dusk with warm windows) ========
  // 36 -------- a snowman has no arms and can't sweep: draw a broom; it sweeps the path clear and tips its hat
  {
    bg: DUSK_SKY, dark: true, decor: 'snow', target: [[470, 600], [560, 900]], notes: [523, 659, 784, 1047], slow: 1.1,
    cues: [[0.4, 500, 0.3, 'sawtooth', -300], [0.8, 500, 0.3, 'sawtooth', -300], [1.2, 500, 0.3, 'sawtooth', -300], [1.9, 1319, 0.3, 'triangle', 0]],
    back(ctx) { duskSnow(ctx); },
    live(ctx, S) {
      const w = S.won, b = S.stroke, sweep = w >= 0 && w < 1.6 ? Math.sin(w * 7) * 0.35 : 0, clear = w >= 0 ? ease(w / 1.5) : 0, tip = w >= 0 ? clamp01(Math.sin(clamp01((w - 1.7) / 0.8) * Math.PI)) : 0;
      ctx.fillStyle = '#C9B6F0'; ctx.beginPath(); ctx.ellipse(470, 1010, 230, 40, 0, 0, 7); ctx.fill();
      ctx.fillStyle = SNOW; ctx.globalAlpha = 1 - clear; ctx.beginPath(); ctx.ellipse(470, 1010, 236, 46, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      if (clear > 0 && clear < 1) for (let i = 0; i < 6; i++) { const a = (w * 1.6 + i / 6) % 1; ctx.fillStyle = WHITE; ctx.globalAlpha = 1 - a; ctx.beginPath(); ctx.arc(560 + a * 120, 980 - Math.sin(a * Math.PI) * 90, 10, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      snowman2(ctx, 300, 930, S.t, moodOf(S, 0.5), 0.95, tip);
      if (b) { const top = b[0][1] < b[b.length - 1][1] ? b[0] : b[b.length - 1], low = top === b[0] ? b[b.length - 1] : b[0]; ctx.save(); ctx.translate(top[0], top[1]); ctx.rotate(sweep); ctx.translate(-top[0], -top[1]); sticker(() => { S.part(ctx, 12, WOOD); ctx.save(); ctx.translate(low[0], low[1]); ctx.rotate(Math.atan2(low[1] - top[1], low[0] - top[0]) - Math.PI / 2); shape(ctx, [[-16, -10], [16, -10], [34, 50], [-34, 50]], HAY); ctx.restore(); }); ctx.restore();
        if (w >= 0) sticker(() => stick(ctx, [[360, 720], [top[0] + 10, top[1] + 60]], 10, WOOD_DARK)); }
      winterLiveWeather(ctx, S);
      hearts(ctx, w, 1.8, 300, 520);
      if (tip > 0.9) S.once('tip', () => S.burst(300, 560, 24));
    },
  },
  // 37 -------- a penguin keeps slipping on the slope: draw a rail; it slides down holding on and whoops
  {
    bg: DUSK_SKY, dark: true, decor: 'snow', target: [[120, 610], [600, 850]], notes: [587, 740, 880, 1175], slow: 1.0,
    cues: [[0.3, 400, 0.8, 'sine', 900], [1.2, 1175, 0.15, 'triangle', 0], [1.4, 1568, 0.25, 'triangle', 0]],
    back(ctx) { duskSnow(ctx, [60, 700, 640, 930]); sticker(() => { box(ctx, 112, 600, 14, 110, 5, WOOD_DARK); box(ctx, 592, 840, 14, 100, 5, WOOD_DARK); }); },
    live(ctx, S) {
      const w = S.won, r = S.stroke, slip = w < 0 ? (S.t * 0.5) % 1 : 0, ride = w >= 0 ? ease(w / 1.6) : 0;
      if (r) sticker(() => S.part(ctx, 12, SCARF));
      let x, y, rot;
      if (w < 0) { x = 120 + slip * 120; y = 700 + slip * 50; rot = Math.sin(S.t * 10) * 0.4; }
      else { x = 130 + ride * 440; y = 704 + ride * 220; rot = -0.4 * (1 - ride) + (ride >= 1 ? Math.sin(S.t * 4) * 0.1 : 0); }
      penguin(ctx, x, y, w >= 0 && ride < 1 ? 0.45 : rot, w >= 0.2);
      if (w >= 0 && ride < 1) { sticker(() => stick(ctx, [[x + 10, y - 70], [x + 26, y - 104]], 12, NAVY)); for (let i = 0; i < 4; i++) { const a = (w * 2 + i / 4) % 1; ctx.fillStyle = WHITE; ctx.globalAlpha = 1 - a; ctx.beginPath(); ctx.arc(x - 30 - a * 60, y - a * 50, 8, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
      if (ride >= 1) S.once('whee', () => S.burst(x, y - 80, 28));
      winterLiveWeather(ctx, S);
      hearts(ctx, w, 1.6, 560, 660);
    },
  },
  // 38 -------- a small bird is cold on a branch: draw a hat; it lands on the bird, which fluffs up warm and chirps
  {
    bg: DUSK_SKY, dark: true, decor: 'snow', closed: true, target: loop([[300, 560], [310, 500], [360, 460], [410, 500], [420, 560]]), notes: [784, 988, 1175, 1568], slow: 1.0,
    cues: [[0.5, 600, 0.2, 'sine', -300], [1.1, 1568, 0.08, 'triangle', 300], [1.3, 1760, 0.08, 'triangle', 300], [1.5, 2093, 0.15, 'triangle', 0]],
    back(ctx) { duskSnow(ctx); sticker(() => { stick(ctx, [[-20, 770], [300, 750], [520, 770]], 26, BARK); stick(ctx, [[300, 750], [380, 700]], 14, BARK); blob(ctx, 120, 752, 70, 14, WHITE); blob(ctx, 430, 758, 50, 12, WHITE); }); },
    live(ctx, S) {
      const w = S.won, h = S.stroke, land = w >= 0 ? ease(w / 0.7) : 0, puff = w >= 0 ? 1 + ease((w - 0.7) / 0.4) * 0.15 : 1, shiver = w < 0 ? Math.sin(S.t * 40) * 2 : 0;
      ctx.save(); ctx.translate(270 + shiver, 756); ctx.scale(puff, puff); songbird(ctx, 0, 0, S.t, BLUEBIRD, moodOf(S, 0.7), 1, 0, 1.2); ctx.restore();
      if (h) { const [cx, cy] = centroid(h), tx = 290, ty = 756 - 84 * puff, s = 1 - land * 0.5; ctx.save(); ctx.translate(cx + (tx - cx) * land, cy + (ty - cy) * land - Math.sin(land * Math.PI) * 60); ctx.rotate(land * 0.25); ctx.scale(s, s); ctx.translate(-cx, -cy); sticker(() => S.part(ctx, 0, SCARF)); const bot = h.reduce((a, q) => Math.max(a, q[1]), 0); sticker(() => { box(ctx, cx - 70, bot - 22, 140, 26, 12, WHITE); blob(ctx, cx, h.reduce((a, q) => Math.min(a, q[1]), 1e9) - 10, 18, 18, WHITE); }); ctx.restore(); }
      if (w > 1.1 && Math.sin(S.t * 6) > 0) note(ctx, 360, 640 - ((S.t * 50) % 40), 24, BLUEBIRD);
      if (land >= 1) S.once('warm', () => S.burst(290, 680, 24));
      winterLiveWeather(ctx, S);
      hearts(ctx, w, 1.5, 420, 600);
    },
  },
  // 39 -------- kids can't go down the hill: draw a sled; two kids ride it down and the snow sprays
  {
    bg: DUSK_SKY, dark: true, decor: 'snow', closed: true, target: loop([[150, 690], [330, 690], [350, 740], [150, 740]]), notes: [523, 659, 784, 1047], slow: 1.2,
    cues: [[0.4, 700, 0.08, 'square', 0], [0.6, 800, 0.08, 'square', 0], [0.8, 300, 1.0, 'sine', 600], [1.9, 1319, 0.3, 'triangle', 0]],
    back(ctx) { duskSnow(ctx, [380, 760, 660, 940]); },
    live(ctx, S) {
      const w = S.won, s = S.stroke, board = w >= 0 ? ease(w / 0.5) : 0, ride = w >= 0 ? ease((w - 0.6) / 1.2) : 0;
      const [cx, cy] = s ? centroid(s) : [250, 715], dx = ride * 300, dy = ride * 190 + (ride > 0 ? Math.max(0, (cx + dx) - 380) * 0 : 0), rot = ride > 0 && ride < 1 ? 0.6 : 0;
      ctx.save(); ctx.translate(cx + dx, cy + dy); ctx.rotate(rot * Math.min(1, ride * 6)); ctx.translate(-cx, -cy);
      if (s) { sticker(() => S.part(ctx, 0, SCARF)); const bot = s.reduce((a, q) => Math.max(a, q[1]), 0), x0 = s.reduce((a, q) => Math.min(a, q[0]), 1e9), x1 = s.reduce((a, q) => Math.max(a, q[0]), 0); sticker(() => stick(ctx, [[x0, bot + 12], [x1, bot + 12], [x1 + 24, bot - 10]], 8, TOY_GREY)); }
      for (let i = 0; i < 2; i++) { const kx0 = 100 + i * 80, ky0 = 800, tx = cx - 40 + i * 70, ty = cy + 6, kx = kx0 + (tx - kx0) * board, ky = ky0 + (ty - ky0) * board - Math.sin(board * Math.PI) * 60; ctx.save(); ctx.translate(kx, ky); ctx.scale(0.6, board > 0.9 ? 0.48 : 0.6); kid(ctx, S.t + i, moodOf(S, 0.5), ride > 0 ? 1 : 0, i ? BLUEBIRD : SCARF); ctx.restore(); }
      ctx.restore();
      if (ride > 0 && ride < 1) for (let i = 0; i < 6; i++) { const a = (w * 2.5 + i / 6) % 1; ctx.fillStyle = WHITE; ctx.globalAlpha = 1 - a; ctx.beginPath(); ctx.arc(cx + dx - 120 - a * 80, cy + dy + 30 - Math.sin(a * Math.PI) * 70, 9, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      if (ride >= 1) S.once('bottom', () => S.burst(cx + dx, cy + dy, 30));
      winterLiveWeather(ctx, S);
      hearts(ctx, w, 1.9, cx + dx, cy + dy - 180);
    },
  },
  // 40 -------- a family has nowhere warm: draw an igloo, then a snowflake; the igloo glows and the flake spins down
  // (the drawn zigzag fades out as the flake falls, so no stray line stays in the sky)
  {
    bg: DUSK_SKY, dark: true, decor: 'snow', notes: [523, 659, 784, 1047, 1319], slow: 1.5,
    parts: [{ target: curve([[200, 900], [222, 760], [360, 680], [498, 760], [520, 900]]) }, { target: [[250, 520], [300, 450], [350, 520], [400, 450], [450, 520], [500, 450]] }],
    cues: [[0.3, 900, 0.3, 'triangle', 0], [0.8, 1200, 0.2, 'triangle', -200], [1.3, 1568, 0.15, 'triangle', 0], [1.6, 2093, 0.4, 'triangle', 0]],
    back(ctx) { duskSnow(ctx); },
    live(ctx, S) {
      const w = S.won, dome = S.lines[0], fl = S.lines[1], glowA = w >= 0 ? ease(w / 0.8) : 0, inside = w >= 0 ? ease((w - 0.6) / 0.8) : 0;
      if (dome) { sticker(() => S.part(ctx, 0, SNOW, 0)); ctx.save(); trace2(ctx, dome); ctx.clip(); ctx.strokeStyle = SNOW_SHADE; ctx.lineWidth = 5; for (let y = 880; y > 640; y -= 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(720, y); ctx.stroke(); for (let x = (y / 44 % 2) * 40; x < 720; x += 80) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 44); ctx.stroke(); } } ctx.restore(); sticker(() => S.part(ctx, 10, WHITE, 0));
        const [dx] = centroid(dome); sticker(() => box(ctx, dx - 50, 820, 100, 84, 46, glowA > 0 ? WARM : '#3B3A7A')); if (glowA > 0) { ctx.save(); ctx.globalAlpha = glowA * 0.45; ctx.fillStyle = '#FFE27A'; ctx.beginPath(); ctx.ellipse(dx, 860, 160, 70, 0, 0, 7); ctx.fill(); ctx.restore(); } }
      const fam = [[560, 1.0], [630, 0.7], [470, 0.6]];
      fam.forEach(([x0, k], i) => { const dx = dome ? centroid(dome)[0] : 360, tx = dx - 30 + i * 40, x = x0 + (tx - x0) * inside, y = 930 - inside * 20, shiver = w < 0 ? Math.sin(S.t * 30 + i) * 2 : 0; if (inside >= 1 && i > 0) return; ctx.save(); ctx.translate(x + shiver, y); ctx.scale(k * 0.8, k * 0.8); penguin(ctx, 0, 0, inside > 0 && inside < 1 ? Math.sin(S.t * 10) * 0.1 : 0, w >= 0); ctx.restore(); });
      if (fl) { const [fx, fy] = centroid(fl), drop = w >= 0 ? ease((w - 0.4) / 1.4) : 0, r = Math.max(50, pathLen(fl) / 8); const ga = 0.35 * Math.max(0, 1 - drop * 4); if (ga > 0) { ctx.save(); ctx.globalAlpha = ga; S.part(ctx, 8, WHITE, 1); ctx.restore(); } flake(ctx, fx, fy + drop * 140, r * (1 - drop * 0.3), S.t * 0.8); if (drop >= 1) S.once('sparkle', () => S.burst(fx, fy + 140, 34)); }
      winterLiveWeather(ctx, S);
      hearts(ctx, w, 2.0, 560, 640);
    },
  },
  // ======== chapter 9: Ocean Rescue (rescue, under the sea to the lighthouse) ========
  // 41 -------- a fish is trapped in a bottle: draw a crack; the bottle splits along it and the fish wiggles free
  {
    bg: OCEAN, decor: 'sea', target: [[290, 800], [320, 870], [350, 800], [380, 870], [410, 800], [440, 870]], notes: [523, 659, 784, 1047], slow: 1.0,
    cues: [[0.2, 1800, 0.08, 'square', -900], [0.35, 1500, 0.08, 'square', -800], [0.8, 600, 0.3, 'sine', 400], [1.6, 1319, 0.3, 'triangle', 0]],
    back(ctx) { reef(ctx); },
    live(ctx, S) {
      const w = S.won, c = S.stroke, split = w >= 0 ? ease(w / 0.6) : 0, swim = w >= 0 ? ease((w - 0.5) / 1.0) : 0, mid = c ? centroid(c)[0] : 365;
      seaBubbles(ctx, S);
      const half = (side) => { ctx.save(); ctx.translate(side * split * 120, split * 60); ctx.rotate(side * split * 0.5); ctx.beginPath(); if (side < 0) ctx.rect(0, 0, mid, 1280); else ctx.rect(mid, 0, 720 - mid, 1280); ctx.clip();
        sticker(() => { box(ctx, 220, 780, 300, 120, 50, GLASS_SEA); box(ctx, 520, 812, 70, 56, 16, GLASS_SEA); box(ctx, 584, 806, 22, 68, 8, '#C98F3E'); }); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(250, 796, 200, 10); ctx.restore(); };
      half(-1); half(1);
      const fx = 360 + swim * Math.sin(S.t * 1.2) * 180, fy = 840 - swim * 240 + Math.sin(S.t * 2) * 10 * swim, wig = w < 0 ? Math.sin(S.t * 12) * 0.15 : 0;
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(wig); fish(ctx, 0, 0, swim > 0 && Math.cos(S.t * 1.2) < 0 ? -1 : 1, ORANGE, S.t, moodOf(S, 0.5), 1.1); ctx.restore();
      if (c && split < 1) sticker(() => S.part(ctx, 8, WHITE));
      if (split >= 1) S.once('free', () => S.burst(360, 820, 28));
      hearts(ctx, w, 1.5, fx + 60, fy - 110);
    },
  },
  // 42 -------- a little boat drifts toward the rocks: draw an anchor; it drops, the boat stops and the sailor cheers
  {
    bg: '#8FE3FF', target: curve([[260, 820], [276, 900], [340, 940], [404, 900], [420, 820]]), notes: [392, 494, 587, 784], slow: 1.1,
    cues: [[0.2, 400, 0.6, 'sine', -250], [0.9, 150, 0.4, 'sine', -50], [1.4, 1175, 0.2, 'triangle', 0], [1.8, 1568, 0.3, 'triangle', 0]],
    back(ctx) { openSea(ctx, false, true); },
    live(ctx, S) {
      const w = S.won, a = S.stroke, drop = w >= 0 ? ease(w / 0.9) : 0, cheer = w >= 0 ? ease((w - 1.1) / 0.3) : 0;
      const bx = w >= 0 ? 340 : 330 + Math.sin(S.t * 0.7) * 50, by = 710 + Math.sin(S.t * 2) * 6, rock = Math.sin(S.t * 1.6) * (w < 0 ? 0.08 : 0.03);
      if (a) { const [ax, ay] = centroid(a), top = a.reduce((m, q) => Math.min(m, q[1]), 1e9), dy = drop * 160; ctx.strokeStyle = TOY_DARK; ctx.lineWidth = 6; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.moveTo(bx + 60, by - 10); ctx.lineTo(ax, top - 90 + dy); ctx.stroke(); ctx.setLineDash([]);
        ctx.save(); ctx.translate(0, dy); sticker(() => { S.part(ctx, 16, TOY_GREY); stick(ctx, [[ax, top - 80], [ax, a.reduce((m, q) => Math.max(m, q[1]), 0) - 4]], 14, TOY_GREY); stick(ctx, [[ax - 36, top - 40], [ax + 36, top - 40]], 12, TOY_GREY); }); ctx.strokeStyle = TOY_GREY; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(ax, top - 96, 14, 0, 7); ctx.stroke(); ctx.restore(); }
      boat(ctx, bx, by, S.t, moodOf(S, 0.9), rock, cheer);
      if (drop >= 1) S.once('stop', () => S.burst(bx, 720, 24));
      hearts(ctx, w, 1.4, bx + 120, 520);
    },
  },
  // 43 -------- a dolphin wants to play: draw a hoop; it leaps through in slow motion and splashes down
  {
    bg: '#8FE3FF', closed: true, target: circle(400, 560, 80), notes: [523, 659, 784, 1047, 1319], slow: 0.8,
    cues: [[0.2, 500, 0.5, 'sine', 600], [0.8, 1568, 0.3, 'triangle', 0], [1.4, 300, 0.4, 'sine', -150], [2.0, 1319, 0.3, 'triangle', 0]],
    back(ctx) { openSea(ctx); },
    live(ctx, S) {
      const w = S.won, h = S.stroke, [hx, hy] = h ? centroid(h) : [400, 560], k = w >= 0 ? clamp01(w / 1.5) : 0;
      const ring = () => { sticker(() => stick(ctx, [...h, h[0]], 20, CORAL)); for (let i = 0; i < 6; i++) { const q = pointAt(h, i / 6); ctx.fillStyle = SUNNY; ctx.beginPath(); ctx.arc(q[0], q[1], 6, 0, 7); ctx.fill(); } };
      if (h) ring();
      let x, y, rot;
      if (w < 0) { x = 200 + Math.sin(S.t * 0.8) * 60; y = 760 + Math.sin(S.t * 2.4) * 30; rot = Math.cos(S.t * 2.4) * 0.3; }
      else if (k < 1) { x = 120 + k * 440; const top = hy, base = 780; y = base - (base - top) * 4 * k * (1 - k); rot = Math.atan2((top - base) * 4 * (1 - 2 * k), 440); }
      else { x = 560 + Math.sin(S.t) * 20; y = 760 + Math.sin(S.t * 2) * 10; rot = 0; }
      if (w >= 0 && k < 1 && Math.abs(x - hx) < 40) S.once('thru', () => S.burst(hx, hy, 30));
      dolphin(ctx, x, y, rot, S.t, moodOf(S, 0.1), 1);
      if (h && w >= 0 && k < 1) { ctx.save(); ctx.beginPath(); ctx.rect(0, hy, 720, 400); ctx.clip(); ring(); ctx.restore(); } // the hoop's front half passes in front of the dolphin
      if (k >= 1) S.once('splash', () => S.burst(560, 740, 30));
      ctx.fillStyle = 'rgba(54,184,232,0.85)'; ctx.fillRect(0, 776, 720, 30);
      hearts(ctx, w, 1.6, 560, 560);
    },
  },
  // 44 -------- a boat is lost in the dark: draw a beam; the lighthouse light follows it and the boat finds the harbour
  {
    bg: '#1B2257', dark: true, target: [[170, 530], [560, 740]], notes: [440, 554, 659, 880], slow: 1.2, ownGlow: true,
    cues: [[0.2, 880, 0.6, 'sine', 300], [1.0, 600, 0.6, 'sine', -100], [1.9, 1319, 0.3, 'triangle', 0]],
    back(ctx) { openSea(ctx, true); },
    live(ctx, S) {
      const w = S.won, b = S.stroke, on = w >= 0 ? ease(w / 0.4) : 0, come = w >= 0 ? ease((w - 0.4) / 1.4) : 0;
      lighthouse(ctx, on > 0);
      if (b && on > 0) { const end = b[0][0] > b[b.length - 1][0] ? b[0] : b[b.length - 1], dx = end[0] - 130, dy = end[1] - 524, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, spread = 70 * on;
        const fall = ctx.createLinearGradient(130, 524, end[0], end[1]); fall.addColorStop(0, 'rgba(255,200,60,0.85)'); fall.addColorStop(1, 'rgba(255,190,60,0.1)'); // added light that fades with distance, never a flat grey strip
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = fall; ctx.beginPath(); ctx.moveTo(130, 524); ctx.lineTo(end[0] + nx * spread, end[1] + ny * spread); ctx.lineTo(end[0] - nx * spread, end[1] - ny * spread); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.save(); ctx.globalAlpha = 0.35; S.part(ctx, 10, '#FFF3C4'); ctx.restore(); }
      sticker(() => { box(ctx, 200, 790, 150, 18, 6, WOOD); for (const x of [214, 334]) box(ctx, x - 6, 800, 12, 60, 4, WOOD_DARK); });
      const bx = 560 - come * 220, by = 790 + Math.sin(S.t * 2) * 5, lost = w < 0 ? Math.sin(S.t * 0.9) * 0.12 : 0;
      boat(ctx, bx + Math.sin(S.t * 0.5) * 20 * (1 - come), by, S.t, moodOf(S, 1.6), lost, come >= 1 ? 1 : 0, 0.8);
      if (come >= 1) S.once('home', () => S.burst(bx, 720, 28));
      hearts(ctx, w, 1.8, bx, 560);
    },
  },
  // 45 -------- an octopus is lonely on the sea floor: draw a submarine, then a periscope; it visits and gets a big hug
  {
    bg: OCEAN, decor: 'sea', notes: [392, 494, 587, 784, 988], slow: 1.5,
    parts: [{ target: oval(320, 640, 150, 66), closed: true }, { target: [[340, 574], [340, 470]] }],
    cues: [[0.3, 300, 0.8, 'sine', 100], [1.2, 784, 0.12, 'triangle', 0], [1.4, 988, 0.12, 'triangle', 0], [1.6, 1175, 0.12, 'triangle', 0], [2.2, 1568, 0.4, 'triangle', 0]],
    back(ctx) { reef(ctx); },
    live(ctx, S) {
      const w = S.won, sub = S.lines[0], per = S.lines[1], go = w >= 0 ? ease(w / 1.2) : 0, hug = w >= 0 ? ease((w - 1.2) / 0.5) : 0;
      seaBubbles(ctx, S);
      // the sub parks beside the octopus, nose to its cheek, so its face stays in view; two arms then wrap the sub's tail
      const dx = go * 10, dy = go * 212 + Math.sin(S.t * 1.5) * 6;
      octopus(ctx, 570, 960, S.t, moodOf(S, 1.2), 0.9, 0);
      if (sub) { ctx.save(); ctx.translate(dx, dy); sticker(() => S.part(ctx, 0, SUB, 0)); const [cx, cy] = centroid(sub); for (const x of [-60, 0, 60]) { sticker(() => blob(ctx, cx + x, cy, 18, 18, '#BFE9FF')); } sticker(() => shape(ctx, [[cx - 170, cy], [cx - 200, cy - 30], [cx - 200, cy + 30]], ORANGE)); if (per) sticker(() => { S.part(ctx, 12, TOY_GREY, 1); const t0 = per[0][1] < per[per.length - 1][1] ? per[0] : per[per.length - 1]; stick(ctx, [[t0[0], t0[1]], [t0[0] + 34, t0[1]]], 14, TOY_GREY); }); ctx.restore(); }
      if (hug > 0) { ctx.save(); ctx.translate(570, 960); ctx.scale(0.9, 0.9); const was = borderScale(1 / 0.9); sticker(() => { for (const [y0, y1] of [[-150, -200], [-90, -40]]) stick(ctx, [[-50, y0], [-90, y0 + (y1 - y0) * 0.6], [-90 - 60 * hug, y1]], 18, OCTO); }); borderScale(was); ctx.restore(); }
      if (hug >= 1) S.once('hug', () => S.burst(480, 820, 34));
      hearts(ctx, w, 1.6, 640, 700);
    },
  },
  // ======== chapter 10: Bakery Repair (fix, warm interior, cream and strawberry) ========
  // 46 -------- a mug has lost its handle and the baker mouse can't lift it: draw a handle; it lifts, sips and blushes
  {
    bg: CREAM, target: curve([[460, 780], [520, 784], [534, 834], [462, 862]]), notes: [523, 659, 784, 1047], slow: 1.1,
    cues: [[0.4, 600, 0.2, 'triangle', 300], [1.0, 300, 0.3, 'sine', -60], [1.3, 300, 0.3, 'sine', -60], [1.9, 1319, 0.3, 'triangle', 0]],
    back(ctx) { bakery(ctx); },
    live(ctx, S) {
      const w = S.won, h = S.stroke, lift = w >= 0 ? ease((w - 0.3) / 0.6) : 0, sip = w >= 0.9 && w < 2.0, blush = w >= 0 ? clamp01((w - 1.3) / 0.4) : 0;
      const mx = 220, mug = [400 - lift * 100, 900 - lift * 110], tilt = sip ? -0.35 : 0;
      bakerMouse(ctx, mx, 900, S.t, moodOf(S, 0.6), 1.05, 1, lift);
      ctx.save(); ctx.translate(mug[0], mug[1]); ctx.rotate(tilt); ctx.translate(-400, -900);
      sticker(() => { box(ctx, 340, 760, 120, 140, 22, '#7FC8FF'); }); ctx.fillStyle = WHITE; ctx.fillRect(352, 800, 96, 10);
      ctx.fillStyle = CHOC; ctx.beginPath(); ctx.ellipse(400, 768, 52, 8, 0, 0, 7); ctx.fill();
      if (h) sticker(() => S.part(ctx, 20, '#7FC8FF'));
      if (w < 0 || lift < 1) for (let i = 0; i < 2; i++) { const a = (S.t * 0.6 + i / 2) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - a)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(390 + i * 20, 750 - a * 80); ctx.quadraticCurveTo(410 + i * 20, 730 - a * 80, 390 + i * 20, 710 - a * 80); ctx.stroke(); }
      ctx.restore();
      if (blush > 0) { ctx.fillStyle = `rgba(255,92,122,${0.5 * blush})`; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(mx + 6 + s * 30, 900 - 1.05 * 120, 14, 8, 0, 0, 7); ctx.fill(); } }
      hearts(ctx, w, 1.4, mx + 20, 620);
      if (lift >= 1) S.once('lift', () => S.burst(mug[0], mug[1] - 140, 24));
    },
  },
  // 47 -------- a cupcake looks plain: draw a cherry; it plops on top and sprinkles rain
  {
    bg: CREAM, closed: true, target: circle(380, 620, 40), notes: [659, 784, 988, 1319], slow: 1.0,
    cues: [[0.3, 900, 0.15, 'sine', -500], [0.7, 1500, 0.05, 'triangle', 0], [0.9, 1700, 0.05, 'triangle', 0], [1.1, 1900, 0.05, 'triangle', 0], [1.7, 1568, 0.3, 'triangle', 0]],
    back(ctx) { bakery(ctx); sticker(() => box(ctx, 250, 880, 220, 24, 10, WHITE)); },
    live(ctx, S) {
      const w = S.won, c = S.stroke, drop = w >= 0 ? ease(w / 0.5) : 0, rain = w >= 0 ? clamp01((w - 0.5) / 1.0) : 0;
      ctx.save(); ctx.translate(360, 880); ctx.scale(1 + Math.sin(S.t * 2) * 0.01, 1); ctx.translate(-360, -880); cupcake(ctx, 360, 880, 1.6); ctx.restore();
      const cols = [BERRY, MINT, SKY, SUNNY, VIOLET];
      for (let i = 0; i < 22; i++) { const sx = 280 + (i * 37) % 160, land = 880 - 1.6 * (96 + (i % 3) * 18) + (i % 4) * 6, fall = clamp01(rain * 1.6 - (i % 7) / 10), y = 420 + (land - 420) * fall; if (fall <= 0) continue; ctx.save(); ctx.translate(sx, y); ctx.rotate(i); ctx.fillStyle = cols[i % 5]; ctx.fillRect(-8, -3, 16, 6); ctx.restore(); }
      if (c) { const [cx, cy] = centroid(c), tx = 360, ty = 880 - 1.6 * 146 - 40, x = cx + (tx - cx) * drop, y = cy + (ty - cy) * drop; ctx.save(); ctx.translate(x - cx, y - cy); sticker(() => { S.part(ctx, 0, BERRY); stick(ctx, [[cx, cy - 30], [cx + 16, cy - 70]], 6, GRASS); }); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(cx - 12, cy - 10, 8, 0, 7); ctx.fill(); ctx.restore(); }
      face(ctx, 360, 880 - 1.6 * 40, 44, moodOf(S, 0.5), S.t, null);
      if (drop >= 1) S.once('plop', () => S.burst(360, 560, 24));
      hearts(ctx, w, 1.5, 500, 560);
    },
  },
  // 48 -------- the cookie jar is empty and a child is sad: draw a cookie; chips appear and the child munches it
  {
    bg: CREAM, closed: true, target: circle(300, 640, 74), notes: [523, 659, 784, 1047], slow: 1.1,
    cues: [[0.4, 1200, 0.05, 'square', 0], [0.6, 1300, 0.05, 'square', 0], [1.1, 300, 0.08, 'square', -100], [1.4, 300, 0.08, 'square', -100], [1.7, 300, 0.08, 'square', -100], [2.2, 1319, 0.3, 'triangle', 0]],
    back(ctx) { bakery(ctx); sticker(() => { box(ctx, 470, 720, 150, 180, 40, 'rgba(200,240,255,0.7)'); box(ctx, 490, 696, 110, 34, 12, BERRY); }); },
    live(ctx, S) {
      const w = S.won, c = S.stroke, chips = w >= 0 ? ease(w / 0.6) : 0, eat = w >= 0 ? clamp01((w - 0.8) / 1.2) : 0, toKid = w >= 0 ? ease((w - 0.5) / 0.4) : 0;
      const kx = 210, ky = 1000;
      ctx.save(); ctx.translate(kx, ky); ctx.scale(0.95, 0.95); kid(ctx, S.t, moodOf(S, 0.8), 0, BERRY); ctx.restore();
      if (c) { const [cx, cy] = centroid(c), tx = kx + 70, ty = ky - 170, x = cx + (tx - cx) * toKid, y = cy + (ty - cy) * toKid, s = 1 - toKid * 0.45;
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-cx, -cy);
        ctx.save(); if (eat > 0) { ctx.beginPath(); ctx.rect(0, 0, 720, 1400); for (let b = 0; b < Math.floor(eat * 3); b++) ctx.arc(cx - 70 + b * 22, cy - 40 + b * 30, 34, 0, 7, true); ctx.clip('evenodd'); }
        sticker(() => S.part(ctx, 0, '#E8B464')); ctx.fillStyle = CHOC; for (let i = 0; i < 7; i++) { if (i / 7 > chips) break; const a = i * 2.4, r = 20 + (i * 13) % 40; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 9, 0, 7); ctx.fill(); }
        ctx.restore(); ctx.restore();
        if (eat > 0 && eat < 1) for (let i = 0; i < 5; i++) { const a = (w * 1.5 + i / 5) % 1; ctx.fillStyle = '#E8B464'; ctx.globalAlpha = 1 - a; ctx.beginPath(); ctx.arc(tx - 20 + i * 12, ty + a * 120, 6, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
      if (eat >= 1) S.once('yum', () => S.burst(kx, ky - 200, 26));
      hearts(ctx, w, 2.0, kx, 720);
    },
  },
  // 49 -------- the bakery sign has fallen: draw a sign; it swings up, the lights come on and the door bell rings
  {
    bg: '#FFD9B8', closed: true, target: oval(360, 520, 150, 56), notes: [784, 988, 1175, 1568], slow: 1.0,
    cues: [[0.3, 500, 0.4, 'triangle', 300], [0.9, 2093, 0.2, 'triangle', 0], [1.0, 2637, 0.3, 'triangle', 0], [1.6, 1568, 0.3, 'triangle', 0]],
    back(ctx) { shopFront(ctx, false); },
    live(ctx, S) {
      const w = S.won, sg = S.stroke, up = w >= 0 ? ease(w / 0.6) : 0, lit = w >= 0 ? clamp01((w - 0.7) / 0.3) : 0, ring = w >= 0.9 && w < 1.8 ? Math.sin(w * 30) * 0.4 : 0;
      if (lit > 0) { ctx.save(); ctx.globalAlpha = lit; ctx.fillStyle = '#FFE27A'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(90, 680, 300, 170, 16) : ctx.rect(90, 680, 300, 170); ctx.fill(); ctx.restore(); sticker(() => { blob(ctx, 170, 820, 40, 22, CRUST); blob(ctx, 290, 818, 44, 24, '#F2C27A'); box(ctx, 214, 760, 46, 40, 10, BERRY); }); ctx.save(); ctx.globalAlpha = 0.35 * lit; ctx.fillStyle = '#FFE27A'; ctx.beginPath(); ctx.ellipse(240, 940, 200, 30, 0, 0, 7); ctx.fill(); ctx.restore(); }
      if (!sg) { ctx.save(); ctx.translate(330, 950); ctx.rotate(0.25); sticker(() => blob(ctx, 0, 0, 110, 34, '#C9B0B8')); ctx.restore(); } // the old sign lies on the pavement
      if (sg) { const [cx, cy] = centroid(sg), swing = Math.sin(S.t * 2) * 0.05 * up; ctx.save(); ctx.translate(cx, 400); ctx.rotate((1 - up) * 1.3 + swing); ctx.translate(-cx, -400); ctx.translate(0, (1 - up) * 300);
        ctx.strokeStyle = CHOC; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx - 80, 400); ctx.lineTo(cx - 80, cy - 40); ctx.moveTo(cx + 80, 400); ctx.lineTo(cx + 80, cy - 40); ctx.stroke();
        sticker(() => S.part(ctx, 0, BERRY)); ctx.save(); ctx.translate(cx, cy + 34); ctx.scale(0.42, 0.42); cupcake(ctx, 0, 0, 1); ctx.restore(); ctx.restore(); }
      ctx.save(); ctx.translate(540, 712); ctx.rotate(ring); sticker(() => { blob(ctx, 0, 14, 18, 16, SUNNY); stick(ctx, [[0, -4], [0, -16]], 4, CHOC); }); ctx.restore();
      if (ring) for (let i = 0; i < 2; i++) { ctx.strokeStyle = SUNNY; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(540, 726, 30 + i * 14, -0.8, 0.8); ctx.stroke(); }
      bakerMouse(ctx, 620, 960, S.t, moodOf(S, 0.7), 0.8, -1, w > 1.0 ? Math.abs(Math.sin(S.t * 6)) : 0);
      if (up >= 1) S.once('up', () => S.burst(360, 520, 26));
      hearts(ctx, w, 1.4, 620, 760);
    },
  },
  // 50 -------- the oven is cold and there's no pie for the party: draw a rolling pin, then a pie; it bakes golden
  {
    bg: CREAM, notes: [523, 659, 784, 1047, 1319], slow: 1.5,
    parts: [{ target: [[160, 770], [420, 770]] }, { target: oval(300, 870, 130, 34), closed: true }],
    cues: [[0.3, 200, 0.4, 'sawtooth', 0], [0.8, 200, 0.4, 'sawtooth', 0], [1.4, 600, 0.6, 'sine', 300], [2.2, 1568, 0.4, 'triangle', 0]],
    back(ctx) { bakery(ctx, true); },
    live(ctx, S) {
      const w = S.won, pin = S.lines[0], pie = S.lines[1], a0 = pin ? S.age(0) : -1, roll = a0 >= 0 && !pie ? Math.sin(a0 * 3) * 60 : 0, bake = w >= 0 ? ease((w - 0.3) / 1.2) : 0, heat = w >= 0 ? clamp01(w / 0.5) : 0;
      if (heat > 0) { ctx.save(); ctx.globalAlpha = heat; ctx.fillStyle = '#FF8A3D'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(544, 680, 132, 120, 16) : ctx.rect(544, 680, 132, 120); ctx.fill(); ctx.fillStyle = '#FFD23D'; ctx.beginPath(); ctx.ellipse(610, 780, 40 + Math.sin(S.t * 8) * 4, 14, 0, 0, 7); ctx.fill(); ctx.restore(); }
      if (!pie) { sticker(() => blob(ctx, 300, 880, 130 + (a0 >= 0 ? 20 : 0), 26 - (a0 >= 0 ? 6 : 0), DOUGH)); }
      if (pie) { const [px, py] = centroid(pie); sticker(() => S.part(ctx, 0, '#FFE9C7', 1)); ctx.save(); trace2(ctx, pie); ctx.clip(); ctx.fillStyle = CRUST; ctx.globalAlpha = bake; ctx.fillRect(0, 0, 720, 1400); ctx.globalAlpha = 1; ctx.strokeStyle = bake > 0.5 ? '#C97A2A' : '#F2D2A0'; ctx.lineWidth = 8; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(px + i * 34 - 40, py - 40); ctx.lineTo(px + i * 34 + 40, py + 40); ctx.stroke(); } ctx.restore();
        if (bake >= 1) { S.once('baked', () => S.burst(px, py - 30, 34)); for (let i = 0; i < 3; i++) { const a = ((w - 1.5) * 0.5 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - a; heart(ctx, px - 60 + i * 60, py - 60 - a * 220, 18, WHITE); ctx.restore(); } } }
      if (pin) { ctx.save(); ctx.translate(roll, pie ? -40 : 0); sticker(() => { S.part(ctx, 26, '#F2C27A', 0); const l = pin[0][0] < pin[pin.length - 1][0] ? pin[0] : pin[pin.length - 1], r = l === pin[0] ? pin[pin.length - 1] : pin[0]; stick(ctx, [[l[0] - 30, l[1]], [l[0], l[1]]], 14, COUNTER_DARK); stick(ctx, [[r[0], r[1]], [r[0] + 30, r[1]]], 14, COUNTER_DARK); }); ctx.restore(); }
      bakerMouse(ctx, 470, 900, S.t, moodOf(S, 1.4), 0.8, -1, a0 >= 0 && !pie ? 0.6 : (w > 1.5 ? Math.abs(Math.sin(S.t * 5)) : 0));
      hearts(ctx, w, 2.0, 470, 640);
    },
  },
  // ======== chapter 11: Forest Helpers (rescue, after a storm, moss green and amber) ========
  // 51 -------- a fox can't cross the stream after the storm: draw a log; it rolls into place and the fox tiptoes across
  {
    bg: FOREST_SKY, closed: true, target: oval(360, 890, 140, 28), notes: [392, 494, 587, 784], slow: 1.2,
    cues: [[0.2, 200, 0.6, 'sine', 50], [1.0, 1200, 0.05, 'square', 0], [1.2, 1300, 0.05, 'square', 0], [1.4, 1200, 0.05, 'square', 0], [2.1, 1175, 0.3, 'triangle', 0]],
    back(ctx) { forest(ctx, true); },
    live(ctx, S) {
      const w = S.won, l = S.stroke, roll = w >= 0 ? ease(w / 0.6) : 0, cross = w >= 0 ? ease((w - 0.7) / 1.4) : 0;
      if (l) { const [cx, cy] = centroid(l); ctx.save(); ctx.translate((1 - roll) * -120, 0); sticker(() => S.part(ctx, 0, BARK)); ctx.strokeStyle = '#6B3E2E'; ctx.lineWidth = 4; for (let i = -3; i <= 3; i++) { const x = cx + i * 32 + ((roll * 120) % 32); ctx.beginPath(); ctx.moveTo(x, cy - 18); ctx.lineTo(x, cy + 18); ctx.stroke(); } sticker(() => blob(ctx, cx + 130, cy, 14, 22, '#D9A26E')); ctx.restore(); }
      const top = l ? l.reduce((a, q) => Math.min(a, q[1]), 1e9) : 870, fx = 150 + cross * 390, onLog = fx > 230 && fx < 490, fy = onLog ? top + 4 : 900;
      fox(ctx, fx, fy - (w < 0 ? hop(S.t, 2, 6) : 0), S.t, moodOf(S, 0.7), 0.95, w < 0 ? (Math.sin(S.t * 0.8) > 0 ? 1 : -1) : 1, cross > 0 && cross < 1 ? 1 : 0);
      if (cross >= 1) S.once('across', () => S.burst(540, 820, 26));
      hearts(ctx, w, 2.0, 560, 680);
    },
  },
  // 52 -------- a squirrel has lost its acorns: draw an acorn; it hugs it, puffs its cheeks and runs up the tree
  {
    bg: FOREST_SKY, closed: true, target: loop([[316, 640], [404, 640], [400, 690], [360, 744], [320, 690]]), notes: [523, 659, 784, 1047], slow: 1.0,
    cues: [[0.4, 1500, 0.06, 'square', 0], [1.0, 900, 0.05, 'square', 300], [1.15, 1000, 0.05, 'square', 300], [1.3, 1100, 0.05, 'square', 300], [1.9, 1319, 0.3, 'triangle', 0]],
    back(ctx) { forest(ctx); sticker(() => { box(ctx, 560, 420, 64, 490, 14, BARK); blob(ctx, 592, 400, 120, 90, '#3E9150'); blob(ctx, 592, 560, 26, 26, '#6B3E2E'); }); },
    live(ctx, S) {
      const w = S.won, a = S.stroke, grab = w >= 0 ? ease(w / 0.6) : 0, run = w >= 0 ? ease((w - 1.0) / 0.9) : 0;
      const sx = 220 + run * 330, sy = 900 - run * 330, look = w < 0 ? Math.sin(S.t * 2) : 0;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(-run * 1.4 * (run < 1 ? 1 : 0.9)); squirrel(ctx, 0, 0, S.t, moodOf(S, 0.5), 1.1, w < 0 ? (look > 0 ? 1 : -1) : 1, grab); ctx.restore();
      if (a) { const [cx, cy] = centroid(a), tx = sx + 40, ty = sy - 60, x = cx + (tx - cx) * grab, y = cy + (ty - cy) * grab, s = 1 - grab * 0.45; ctx.save(); ctx.translate(x, y); ctx.rotate(-run * 1.3); ctx.scale(s, s); ctx.translate(-cx, -cy); sticker(() => S.part(ctx, 0, '#C98F3E')); const top = a.reduce((m, q) => Math.min(m, q[1]), 1e9); ctx.save(); trace2(ctx, a); ctx.clip(); ctx.fillStyle = '#7A4A2A'; ctx.fillRect(0, 0, 720, top + 34); ctx.restore(); sticker(() => stick(ctx, [[cx, top], [cx + 4, top - 22]], 8, '#7A4A2A')); ctx.restore(); }
      if (run >= 1) S.once('hole', () => S.burst(592, 560, 26));
      hearts(ctx, w, 1.6, 470, 560);
    },
  },
  // 53 -------- an owl's branch has snapped: draw a branch; the owl lands, swivels its head and hoots
  {
    bg: FOREST_SKY, target: [[190, 650], [470, 610]], notes: [330, 392, 494, 659], slow: 1.1,
    cues: [[0.3, 600, 0.3, 'sine', -100], [1.2, 330, 0.3, 'sine', -60], [1.6, 294, 0.4, 'sine', -60], [2.2, 1175, 0.3, 'triangle', 0]],
    back(ctx) { forest(ctx); sticker(() => { box(ctx, 120, 380, 80, 530, 16, BARK); blob(ctx, 160, 360, 120, 90, '#3E9150'); stick(ctx, [[240, 960], [330, 940]], 14, BARK); blob(ctx, 350, 936, 26, 14, '#3E9150'); }); },
    live(ctx, S) {
      const w = S.won, b = S.stroke, land = w >= 0 ? ease(w / 0.8) : 0, swivel = w > 1.0 && w < 2.0 ? Math.sin((w - 1.0) * Math.PI * 2) * 0.5 : 0;
      if (b) sticker(() => { S.part(ctx, 18, BARK); const e = b[0][0] > b[b.length - 1][0] ? b[0] : b[b.length - 1]; blob(ctx, e[0] - 10, e[1] - 16, 26, 14, MOSS); });
      const perch = b ? (topAt(b, 380) ?? 630) : 630, x0 = 560, y0 = 520 + Math.sin(S.t * 2) * 20, x = w >= 0 ? x0 + (380 - x0) * land : x0 + Math.sin(S.t * 1.3) * 60, y = w >= 0 ? y0 + (perch - 8 - y0) * land : y0;
      ctx.save(); ctx.translate(x, y); ctx.rotate(swivel * 0.3); owl(ctx, 0, 0, S.t, w >= 0.6, land < 1 ? Math.abs(Math.sin(S.t * 10)) : 0); ctx.restore();
      if (w > 1.2 && w < 2.4) { const m = (w - 1.2) / 1.2; note(ctx, x + 70, y - 140 - m * 40, 26, VIOLET); }
      if (land >= 1) S.once('land', () => S.burst(x, y - 60, 24));
      hearts(ctx, w, 2.0, x - 90, y - 160);
    },
  },
  // 54 -------- the bees' hive has fallen: draw a beehive; the bees zip home in a line, a bear waves and honey drips
  {
    bg: FOREST_SKY, closed: true, target: loop([[300, 560], [420, 560], [452, 630], [410, 700], [310, 700], [268, 630]]), notes: [523, 659, 784, 988], slow: 1.1,
    cues: [[0.3, 220, 1.0, 'sawtooth', 40], [1.4, 600, 0.3, 'sine', -100], [2.0, 1319, 0.3, 'triangle', 0]],
    back(ctx) { forest(ctx); sticker(() => { box(ctx, 590, 380, 60, 530, 14, BARK); stick(ctx, [[600, 520], [300, 520]], 18, BARK); blob(ctx, 620, 360, 110, 90, '#3E9150'); }); },
    live(ctx, S) {
      const w = S.won, h = S.stroke, home = w >= 0 ? clamp01(w / 1.2) : 0, wave = w >= 0 ? ease((w - 1.0) / 0.3) : 0;
      const [hx, hy] = h ? centroid(h) : [360, 630];
      if (h) { sticker(() => { stick(ctx, [[hx, 520], [hx, hy - 60]], 8, BARK); S.part(ctx, 0, AMBER); }); ctx.save(); trace2(ctx, h); ctx.clip(); ctx.strokeStyle = '#D9901A'; ctx.lineWidth = 6; for (let y = hy - 50; y < hy + 80; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(720, y); ctx.stroke(); } ctx.restore(); sticker(() => box(ctx, hx - 16, hy + 14, 32, 26, 13, '#6B3E2E'));
        if (w > 1.2) { const d = ((w - 1.2) * 0.6) % 1; sticker(() => blob(ctx, hx + 30, hy + 70 + d * 120, 10, 14 + d * 6, AMBER)); } }
      for (let i = 0; i < 5; i++) { const q = clamp01(home * 1.6 - i * 0.15), wx = 120 + Math.sin(S.t * 3 + i * 1.7) * 80, wy = 760 + Math.cos(S.t * 2.6 + i) * 60 + i * 20, x = wx + (hx - wx) * q, y = wy + (hy + 26 - wy) * q; if (q >= 1) continue; ctx.save(); ctx.translate(x, y); ctx.scale(0.8, 0.8); bee(ctx, 0, 0, S.t + i, w >= 0 ? 'happy' : before(S)); ctx.restore(); }
      bear(ctx, 560, 960, S.t, moodOf(S, 1.0), 0.95, wave ? 0.5 + 0.5 * Math.sin(S.t * 8) : 0);
      if (home >= 1) S.once('home', () => S.burst(hx, hy, 28));
      hearts(ctx, w, 1.6, 560, 700);
    },
  },
  // 55 -------- a hedgehog has nowhere to sleep: draw a leaf pile, then a mushroom; it curls up underneath and snores
  {
    bg: FOREST_SKY, notes: [392, 494, 587, 784, 988], slow: 1.5,
    parts: [{ target: loop([[180, 900], [220, 840], [330, 800], [440, 840], [480, 900]]), closed: true }, { target: loop([[400, 700], [440, 636], [520, 616], [600, 636], [640, 700]]), closed: true }],
    cues: [[0.3, 500, 0.3, 'sine', -200], [0.8, 300, 0.5, 'sine', -100], [1.6, 200, 0.6, 'sine', -50], [2.3, 1047, 0.4, 'triangle', 0]],
    back(ctx) { forest(ctx); },
    live(ctx, S) {
      const w = S.won, pile = S.lines[0], cap = S.lines[1], go = w >= 0 ? ease(w / 0.9) : 0, curl = w >= 0 ? ease((w - 0.9) / 0.4) : 0;
      if (cap) { const [cx] = centroid(cap), bot = cap.reduce((a, q) => Math.max(a, q[1]), 0); sticker(() => box(ctx, cx - 26, bot - 4, 52, 906 - bot, 16, '#FFF1DC')); sticker(() => S.part(ctx, 0, CAP, 1)); ctx.fillStyle = WHITE; for (const [a, b] of [[-50, -26], [10, -40], [60, -20]]) { ctx.beginPath(); ctx.arc(cx + a, bot + b, 10, 0, 7); ctx.fill(); } }
      const [px, py] = pile ? centroid(pile) : [330, 860], hx = 120 + (px - 120) * go, hy = 920 + (py + 30 - 920) * go;
      if (pile) { sticker(() => S.part(ctx, 0, '#E8902A', 0)); ctx.save(); trace2(ctx, pile); ctx.clip(); sticker(() => { for (let i = 0; i < 9; i++) blob(ctx, px - 120 + (i * 37) % 240, py - 30 + (i * 23) % 60, 22, 11, [AMBER, CORAL, '#C0703A'][i % 3], i); }); ctx.restore(); }
      hedgehog(ctx, hx, hy, S.t, curl > 0.5 ? 'wait' : moodOf(S, 0.6), 1, curl);
      if (curl >= 1) { snore(ctx, S.t, hx + 40, hy - 100); S.once('sleep', () => S.burst(hx, hy - 60, 26)); }
      hearts(ctx, w, 2.0, 560, 560);
    },
  },
  // ======== chapter 12: Town Festival (fix, night lights, the finale) ========
  // 56 -------- the festival square is bare: draw the bunting; the flags flutter along it and the music starts
  {
    bg: FEST_SKY, dark: true, target: [[110, 560], [190, 640], [270, 560], [350, 640], [430, 560], [510, 640], [590, 560]], notes: [523, 659, 784, 1047], slow: 1.0, ownGlow: true,
    cues: [[0.4, 523, 0.15, 'triangle', 0], [0.6, 659, 0.15, 'triangle', 0], [0.8, 784, 0.15, 'triangle', 0], [1.0, 1047, 0.3, 'triangle', 0], [1.6, 784, 0.15, 'triangle', 0], [1.8, 1047, 0.3, 'triangle', 0]],
    back(ctx) { festival(ctx); sticker(() => { box(ctx, 92, 540, 16, 370, 6, WOOD_DARK); box(ctx, 592, 540, 16, 370, 6, WOOD_DARK); }); },
    live(ctx, S) {
      const w = S.won, b = S.stroke, flags = w >= 0 ? ease(w / 0.8) : 0, dance = w > 0.8;
      if (b) { sticker(() => S.part(ctx, 6, WHITE)); const n = 14; for (let i = 0; i < n; i++) { if ((i + 1) / n > flags + 0.01) break; const p = pointAt(b, (i + 0.5) / n), fl = Math.sin(S.t * 6 + i) * 0.2; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(fl); sticker(() => shape(ctx, [[-16, 0], [16, 0], [0, 40]], FLAGS[i % 6])); ctx.restore(); } }
      const hopK = (i) => (dance ? hop(S.t + i * 0.5, 5, 30) : 0);
      kitten(ctx, 220, 960 - hopK(0), S.t, moodOf(S, 0.8), 0.8, 1, dance ? 1 : 0);
      ctx.save(); ctx.translate(500, 960 - hopK(1)); ctx.rotate(dance ? Math.sin(S.t * 5) * 0.12 : 0); patch(ctx, 0, 0, S.t, moodOf(S, 0.8), 0.8, -1, dance ? 1.2 : 0.2); ctx.restore();
      if (dance) for (let i = 0; i < 3; i++) { const a = ((w - 0.8) * 0.6 + i / 3) % 1; ctx.save(); ctx.globalAlpha = 1 - a; note(ctx, 300 + i * 70, 820 - a * 200, 24, FLAGS[i]); ctx.restore(); }
      if (flags >= 1) S.once('flags', () => S.burst(360, 600, 30));
      hearts(ctx, w, 1.6, 360, 720);
    },
  },
  // 57 -------- the parade has no flag: draw a flag; it waves on its pole and the parade marches
  {
    bg: FEST_SKY, dark: true, closed: true, target: loop([[380, 470], [560, 520], [380, 570]]), notes: [392, 523, 659, 784], slow: 1.1,
    cues: [[0.4, 200, 0.1, 'square', 0], [0.8, 200, 0.1, 'square', 0], [1.2, 200, 0.1, 'square', 0], [1.6, 200, 0.1, 'square', 0], [2.0, 1319, 0.3, 'triangle', 0]],
    back(ctx) { festival(ctx); },
    live(ctx, S) {
      const w = S.won, f = S.stroke, march = w >= 0 ? clamp01((w - 0.4) / 2.0) : 0, step = w >= 0.4 ? hop(S.t, 6, 12) : 0, dx = march * 80 - 40 * (w >= 0 ? 1 : 0);
      partyLights(ctx, S);
      const kx = 360 + dx; sticker(() => stick(ctx, [[kx + 20, 930 - step], [kx + 20, 450 - step]], 10, WOOD_DARK));
      if (f) { ctx.save(); ctx.translate(dx, -step); const wave = w >= 0 ? Math.sin(S.t * 5) * 0.12 : 0; ctx.translate(380, 520); ctx.transform(1, wave, 0, 1, 0, 0); ctx.translate(-380, -520); sticker(() => S.part(ctx, 0, GOLD)); const [cx, cy] = centroid(f); star(ctx, cx, cy, 18, CORAL, 0); ctx.restore(); }
      ctx.save(); ctx.translate(kx, 960 - step); ctx.scale(0.9, 0.9); kid(ctx, S.t, moodOf(S, 0.4), 0, VIOLET); ctx.restore();
      if (w >= 0.4) { ctx.save(); ctx.translate(kx - 180, 960 - hop(S.t + 0.3, 6, 12)); ctx.scale(0.75, 0.75); duck(ctx, 0, 0, S.t, 'happy', 1, 1); ctx.restore(); patch(ctx, kx + 170, 960 - hop(S.t + 0.6, 6, 12), S.t, 'happy', 0.7, 1, 1); }
      hearts(ctx, w, 1.5, kx + 120, 640);
      if (w > 1.0) S.once('march', () => S.burst(kx, 600, 26));
    },
  },
  // 58 -------- a carousel horse has fallen off: draw a pole; the horse rises on it and the carousel turns
  {
    bg: FEST_SKY, dark: true, target: [[360, 580], [360, 860]], notes: [523, 659, 784, 1047, 1319], slow: 1.2,
    cues: [[0.4, 600, 0.6, 'sine', 300], [1.2, 784, 0.2, 'triangle', 0], [1.5, 988, 0.2, 'triangle', 0], [1.8, 1175, 0.2, 'triangle', 0], [2.2, 1568, 0.3, 'triangle', 0]],
    back(ctx) { festival(ctx); sticker(() => { box(ctx, 100, 880, 520, 40, 16, GOLD); for (const x of [130, 590]) box(ctx, x - 8, 560, 16, 330, 6, GOLD); }); },
    live(ctx, S) {
      const w = S.won, p = S.stroke, rise = w >= 0 ? ease(w / 0.8) : 0, spin = w >= 0 ? Math.max(0, w - 0.8) : 0;
      sticker(() => { shape(ctx, [[60, 580], [360, 440], [660, 580]], CORAL); box(ctx, 60, 570, 600, 30, 10, GOLD); }); for (let i = 0; i < 8; i++) { const x = 80 + i * 80 + ((spin * 60) % 80); if (x > 650) continue; ctx.fillStyle = Math.sin(S.t * 4 + i) > 0 ? WHITE : GOLD; ctx.beginPath(); ctx.arc(x, 590, 7, 0, 7); ctx.fill(); }
      for (let i = 0; i < 2; i++) { const ph = spin * 1.2 + i * Math.PI, x = 360 + Math.sin(ph) * 220, depth = Math.cos(ph); if (spin <= 0 || Math.abs(x - 360) < 60) continue; ctx.save(); sticker(() => stick(ctx, [[x, 600], [x, 880]], 8, GOLD)); pony(ctx, x, 800 + Math.sin(S.t * 3 + i) * 20, S.t, 'happy', depth > 0 ? 0.55 : 0.45, Math.cos(ph) > 0 ? 1 : -1); ctx.restore(); } // the far side is smaller, never see-through
      if (p) sticker(() => S.part(ctx, 10, GOLD));
      const hy = 867 - rise * 77 + (rise >= 1 ? Math.sin(S.t * 3) * 20 : 0), hx = 488 - rise * 128; // off its pole it waits standing on the floor beside the gap, upright (a tipped horse read as broken art)
      pony(ctx, hx, hy, S.t, moodOf(S, 0.6), 0.7, rise < 0.5 ? -1 : 1, rise >= 1 ? 0.3 : 0);
      if (rise >= 1) S.once('up', () => S.burst(360, 700, 28));
      hearts(ctx, w, 1.8, 520, 680);
    },
  },
  // 59 -------- the band has no drum: draw a drum; it booms and everyone dances
  {
    bg: FEST_SKY, dark: true, closed: true, target: circle(360, 790, 84), notes: [262, 330, 392, 523], slow: 1.0,
    cues: [[0.3, 80, 0.3, 'sine', -30], [0.6, 80, 0.3, 'sine', -30], [0.9, 80, 0.3, 'sine', -30], [1.2, 80, 0.3, 'sine', -30], [1.5, 1047, 0.2, 'triangle', 0], [2.0, 1319, 0.3, 'triangle', 0]],
    back(ctx) { festival(ctx); },
    live(ctx, S) {
      const w = S.won, d = S.stroke, beat = w >= 0 ? Math.max(0, Math.sin(w * Math.PI / 0.3)) : 0, dance = w > 0.3;
      partyLights(ctx, S);
      if (d) { const [cx, cy] = centroid(d); ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + beat * 0.06, 1 + beat * 0.06); ctx.translate(-cx, -cy); sticker(() => S.part(ctx, 0, CORAL)); ctx.fillStyle = WHITE; ctx.beginPath(); ctx.ellipse(cx, cy, 62, 62, 0, 0, 7); ctx.fill(); star(ctx, cx, cy, 26, GOLD, 0); ctx.restore();
        sticker(() => { stick(ctx, [[cx + 70, cy - 120 + beat * 40], [cx + 20, cy - 20 + beat * 20]], 8, WOOD); blob(ctx, cx + 20, cy - 20 + beat * 20, 12, 12, WHITE); });
        if (beat > 0.9) for (let i = 0; i < 2; i++) { ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, 100 + i * 20, -0.6, 0.6); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 100 + i * 20, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke(); } }
      const j = (i) => (dance ? hop(S.t + i * 0.4, 6, 26) : 0);
      bear(ctx, 150, 960 - j(0), S.t, moodOf(S, 0.3), 0.8, dance ? Math.abs(Math.sin(S.t * 6)) : 0);
      bunny(ctx, 580, 960 - j(1), S.t, moodOf(S, 0.3), 0.8, -1, dance ? Math.sin(S.t * 6) * 0.3 : 0);
      ctx.save(); ctx.translate(360, 1010 - j(2)); ctx.scale(0.6, 0.6); chick(ctx, 0, 0, SUNNY, 1, moodOf(S, 0.3), S.t, null, dance ? Math.sin(S.t * 6) * 0.2 : 0); ctx.restore();
      if (w > 1.2) S.once('boom', () => S.burst(360, 760, 30));
      hearts(ctx, w, 1.5, 360, 620);
    },
  },
  // 60 -------- the show can't start: draw a stage, then the fireworks; every friend walks on and fireworks burst along the line
  {
    bg: FEST_SKY, dark: true, notes: [523, 659, 784, 1047, 1319, 1568], slow: 1.8, ownGlow: true,
    parts: [{ target: [[140, 820], [580, 820]] }, { target: curve([[180, 700], [260, 470], [460, 440], [560, 660]]) }],
    cues: [[0.3, 600, 0.3, 'sine', 600], [0.8, 1200, 0.4, 'sawtooth', -900], [1.1, 1500, 0.4, 'sawtooth', -1100], [1.4, 1800, 0.4, 'sawtooth', -1300], [2.0, 1047, 0.2, 'triangle', 0], [2.2, 1319, 0.2, 'triangle', 0], [2.4, 1568, 0.5, 'triangle', 0]],
    back(ctx) { festival(ctx); },
    live(ctx, S) {
      const w = S.won, st = S.lines[0], fw = S.lines[1], walk = w >= 0 ? ease(w / 1.4) : 0;
      partyLights(ctx, S, 400);
      const deck = st ? st.reduce((a, q) => a + q[1], 0) / st.length : 820;
      if (st) { sticker(() => { box(ctx, 140, deck + 6, 440, 900 - deck + 10, 10, CORAL); S.part(ctx, 22, WOOD, 0); }); ctx.fillStyle = GOLD; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(160 + i * 50, deck + 40, 7, 0, 7); ctx.fill(); } }
      // the fuse line burns away as the fireworks go up
      if (fw) { ctx.save(); ctx.globalAlpha = w >= 0 ? Math.max(0, 0.5 - w * 0.4) : 0.5; S.part(ctx, 6, GOLD, 1); ctx.restore(); for (let i = 0; i < 5; i++) { const a = w >= 0 ? ((w - 0.6 - i * 0.25) * 0.8) % 1.4 : -1, p = pointAt(fw, (i + 0.5) / 5); firework(ctx, p[0], p[1], a, FLAGS[i]); if (a > 0.05 && a < 0.2) S.once('fw' + i + Math.floor((w - 0.6 - i * 0.25) * 0.8 / 1.4), () => S.burst(p[0], p[1], 12)); } }
      // the cast lines up in two rows: back row first, the front row a step lower
      const cast = [(x, y) => patch(ctx, x, y, S.t, 'happy', 0.5, 1, 1), (x, y) => kitten(ctx, x, y, S.t, 'happy', 0.5, 1, 1), (x, y) => bunny(ctx, x, y, S.t, 'happy', 0.5, 1, 0.2), (x, y) => duck(ctx, x, y, S.t, 'happy', 0.5, -1), (x, y) => bear(ctx, x, y, S.t, 'happy', 0.5, Math.abs(Math.sin(S.t * 5))), (x, y) => fox(ctx, x, y, S.t, 'happy', 0.46, -1, 0)];
      [0, 2, 4, 1, 3, 5].forEach((i) => { const draw = cast[i], side = i < 3 ? -1 : 1, tx = 180 + i * 72, row = i % 2 ? 16 : 0, x0 = side < 0 ? -80 - i * 40 : 800 + (i - 3) * 40, q = clamp01(walk * 1.4 - i * 0.07), x = x0 + (tx - x0) * q, y = (q >= 1 ? deck - 4 + row : 960) - (q >= 1 ? hop(S.t + i * 0.4, 5, 18) : hop(S.t + i, 8, 8)); if (!st || w < 0) return; draw(x, y); });
      if (w < 0) { ctx.save(); ctx.translate(360, 980); ctx.scale(0.8, 0.8); kid(ctx, S.t, before(S), 0, GOLD); ctx.restore(); }
      hearts(ctx, w, 2.4, 360, 560);
    },
  },
];

// ---------- My Town: who each picture brings to Brightbrook ----------
/** The friend each picture of chapters 1-2 sends to My Town, in level order. */
export const RESIDENT_OF = ['patch', 'zip', 'splash', 'snooze', 'dash', 'mouse', 'teddy', 'robot', 'musicbox', 'train',
  'shelfKitten', 'yarnKitten', 'boxKitten', 'pipeKitten', 'catTree',
  'flowerbed', 'frogBoot', 'washing', 'duckling', 'paperBoat',
  'seaTurtle', 'crabCastle', 'gull', 'starPool', 'lifebuoy',
  'plankBunny', 'sunflower', 'birdHouse', 'gardenPond', 'roseArch',
  'sheepGate', 'chickBasket', 'cow', 'pony', 'waterPump',
  'snowman', 'railPenguin', 'hatBird', 'sled', 'igloo',
  'bottleFish', 'anchorBoat', 'dolphin', 'lighthouse', 'octopus',
  'bakerMouse', 'cupcake', 'cookieJar', 'bakerySign', 'pie',
  'logFox', 'squirrel', 'branchOwl', 'beehive', 'hedgehog',
  'bunting', 'paradeFlag', 'carousel', 'drum', 'festivalStage'];
/** Every plain friend the town can show (for later chapters' pictures and for checks of a full town). */
export const TOWN_KINDS = [...RESIDENT_OF, 'kitten', 'bunny', 'turtle', 'owl', 'fish', 'penguin', 'snail', 'piglet', 'duck', 'crab', 'sheep', 'chick'];
/** The rare friends of the picture of the day (the pool grows with the chapters). */
export const RARES = ['goldPuppy', 'rainbowKitten', 'starryBunny', 'pearlTurtle', 'moonOwl', 'cometFish', 'honeyBear',
  'auroraPenguin', 'crystalSnail', 'candyPiglet', 'blossomDuck', 'rubyCrab', 'cloudSheep', 'sunnyChick'];
/** The colour a rare friend is washed with, and the colour of its halo. */
export const RARE_TINT = { goldPuppy: '#FFC23D', rainbowKitten: 'rainbow', starryBunny: '#9B8CFF', pearlTurtle: '#F3EEFF', moonOwl: '#7F93FF', cometFish: '#7FE8FF', honeyBear: '#FFB347',
  auroraPenguin: '#5EF0C8', crystalSnail: '#9FE8FF', candyPiglet: '#FF8FCB', blossomDuck: '#FFB0D9', rubyCrab: '#FF3D6E', cloudSheep: '#E3F1FF', sunnyChick: '#FFE45C' };

/** A woolly sheep with its feet on (0, 0), facing right. */
function sheep(ctx, t, mood, act) {
  shadow(ctx, 0, 4, 64);
  const hy = -Math.abs(Math.sin(t * 3)) * act * 8;
  sticker(() => {
    for (const lx of [-34, -12, 14, 36]) box(ctx, lx - 7, -44, 14, 46, 6, '#5A4A6E');
    for (const [x, y, r] of [[-46, -74, 30], [-16, -98, 34], [20, -94, 32], [46, -70, 28], [0, -62, 42], [-30, -52, 26], [30, -50, 26]]) blob(ctx, x, y, r, r * 0.9, WHITE);
    blob(ctx, 60, -104 + hy, 30, 34, '#FFE1D2'); blob(ctx, 34, -118 + hy, 14, 9, '#FFE1D2', -0.5); blob(ctx, 86, -118 + hy, 14, 9, '#FFE1D2', 0.5);
    blob(ctx, 60, -134 + hy, 22, 14, WHITE);
  });
  face(ctx, 62, -100 + hy, 26, mood, t, null);
}

/**
 * Draws a town friend standing with its feet on (0, 0), facing right, about 180 px tall.
 * act (0-1) is its reaction to a tap or an arrival: a bigger wag, a wave, a spin.
 */
export function resident(ctx, kind, t, mood, act = 0) {
  const k = 0.95;
  switch (kind) {
    case 'patch': case 'goldPuppy': patch(ctx, 0, 0, t, mood, k * 1.05, 1, 0.3 + act); break;
    case 'zip': sticker(() => blob(ctx, -96, -8, 34, 11, CORAL)); ctx.fillStyle = WHITE; ctx.beginPath(); ctx.ellipse(-96, -10, 16, 4, 0, 0, 7); ctx.fill(); kitten(ctx, 10, 0, t, mood, k * 0.95, 1, 0.6 + act); break;
    case 'splash': sticker(() => { box(ctx, 54, -34, 76, 34, 12, SKY); }); ctx.fillStyle = '#BFEFFF'; ctx.beginPath(); ctx.ellipse(92, -32, 30, 6, 0, 0, 7); ctx.fill(); duck(ctx, -20, 0, t, mood, k * 0.9, 1); break;
    case 'snooze': sticker(() => blob(ctx, 0, -8, 96, 24, '#FF9EC4')); bunny(ctx, 0, -6, t * (act ? 1 : 0.3), act ? 'happy' : 'wait', k * 0.9, 1, act * 0.4); if (!act) snore(ctx, t, 60, -150); break;
    case 'dash': sticker(() => stick(ctx, [[-130, 0], [-130, -110], [-60, -150], [0, -110], [0, 0]], 26, ORANGE)); pig(ctx, 40, 0, t, mood, k * 0.8, 1, 0); break;
    case 'mouse': ctx.save(); ctx.scale(0.75, 0.75); windupMouse(ctx, 0, 0, t, mood, 1, t * (2 + act * 10)); ctx.restore(); break;
    case 'teddy': case 'honeyBear': bear(ctx, 0, 0, t, mood, k, act, 1); break;
    case 'robot': ctx.save(); ctx.scale(0.46, 0.46); robot(ctx, 0, 0, t, mood, 1); ctx.restore(); break;
    case 'musicbox': ctx.save(); ctx.scale(0.62, 0.62); ctx.translate(-360, -902); musicBox(ctx, t, t * (0.8 + act * 6), mood); ctx.restore(); break;
    case 'train': ctx.save(); ctx.scale(0.8, 0.8); toyTrain(ctx, 0, -10, Math.sin(t * 9) * act * 0.08, t, mood); ctx.restore(); break;
    case 'shelfKitten': sticker(() => blob(ctx, 0, -10, 92, 24, '#C9A6FF')); kitten(ctx, 0, -16, t, mood, k * 0.9, 1, 0.4 + act * 0.4, 0); break;
    case 'yarnKitten': sticker(() => blob(ctx, 80, -30, 30, 30, '#B79BFF')); kitten(ctx, -20, 0, t, mood, k * 0.9, 1, 0.6 + act * 0.4, 0, GREY_FUR, GREY_DARK); break;
    case 'boxKitten': kitten(ctx, 0, -40 - act * 10, t, mood, k * 0.85, 1, 0, 0, CREAM_FUR, CREAM_DARK); sticker(() => { box(ctx, -80, -90, 160, 92, 8, CARDBOARD); shape(ctx, [[-80, -88], [-104, -120], [-30, -116], [-14, -88]], CARDBOARD); }); break;
    case 'pipeKitten': sticker(() => box(ctx, -110, -40, 70, 38, 18, TOY_GREY)); kitten(ctx, 20, 0, t, mood, k * 0.9, 1, act * 0.6, 0, LILAC_FUR, LILAC_DARK); break;
    case 'catTree': sticker(() => { box(ctx, -14, -150, 28, 150, 8, WOOD); blob(ctx, 0, -150, 70, 22, '#FFB0D9'); }); kitten(ctx, 0, -156, t, mood, k * 0.6, 1, 0.4, 0.4, WHITE_FUR, KITTY); break;
    case 'flowerbed': sticker(() => box(ctx, -100, -30, 200, 34, 14, '#9B6A45')); [-66, -22, 22, 66].forEach((x, i) => { const sw = Math.sin(t * 2 + i) * 0.08 + act * Math.sin(t * 9 + i) * 0.2; ctx.save(); ctx.translate(x, -28); ctx.rotate(sw); sticker(() => { stick(ctx, [[0, 0], [0, -90]], 8, GRASS); bloom(ctx, 0, -100, 20, [CORAL, SUNNY, '#FF9EC4', VIOLET][i]); }); ctx.restore(); }); face(ctx, -22, -100, 22, mood, t, null); break;
    case 'frogBoot': sticker(() => shape(ctx, [[-50, -120], [30, -120], [30, -40], [90, -30], [90, 0], [-50, 0]], BOOT)); ctx.save(); ctx.beginPath(); ctx.rect(-200, -400, 400, 284); ctx.clip(); frog(ctx, -10, -60 - act * 20, t, mood, 0.9, 1, 0); ctx.restore(); break;
    case 'washing': sticker(() => { box(ctx, -110, -200, 12, 200, 6, WOOD_DARK); box(ctx, 98, -200, 12, 200, 6, WOOD_DARK); }); ctx.strokeStyle = WHITE; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-104, -190); ctx.quadraticCurveTo(0, -160, 104, -190); ctx.stroke(); [[-60, CORAL], [0, SKY], [56, SUNNY]].forEach(([x, c], i) => { ctx.save(); ctx.translate(x, -176); ctx.rotate(Math.sin(t * 5 + i) * 0.15); sticker(() => shape(ctx, [[-22, 0], [22, 0], [28, 16], [16, 20], [16, 56], [-16, 56], [-16, 20], [-28, 16]], c)); ctx.restore(); }); break;
    case 'duckling': ctx.save(); ctx.scale(0.75, 0.75); chick(ctx, 0, 0, SUNNY, 1, mood, t, null, act * Math.sin(t * 8) * 0.1); ctx.restore(); sticker(() => shape(ctx, [[-38, -42], [38, -42], [54, 0], [-54, 0]], COAT)); ctx.fillStyle = WHITE; for (const y of [-30, -12]) { ctx.beginPath(); ctx.arc(0, y, 5, 0, 7); ctx.fill(); } break;
    case 'paperBoat': ctx.fillStyle = PUDDLE; ctx.beginPath(); ctx.ellipse(0, -6, 110, 16, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(0, Math.sin(t * 3) * 4); sticker(() => { shape(ctx, [[-70, -50], [70, -50], [46, -10], [-46, -10]], WHITE); shape(ctx, [[-6, -50], [4, -120], [46, -50]], '#E8F2FF'); }); ctx.restore(); frog(ctx, -40, -50, t, mood, 0.5, 1, act); break;
    case 'seaTurtle': sticker(() => stick(ctx, [[-130, -6], [-104, -44], [-76, -14], [-50, -40]], 14, '#4FC8F0')); seaTurtle(ctx, 20, 0, t, mood, 0.95, act * Math.abs(Math.sin(t * 3)) * 0.15); break;
    case 'crabCastle': sticker(() => { shape(ctx, [[-130, 0], [-118, -110], [-50, -170], [18, -110], [30, 0]], CASTLE); stick(ctx, [[-50, -170], [-50, -230]], 6, WOOD_DARK); shape(ctx, [[-50, -230], [-10, -218 + Math.sin(t * 6) * 4], [-50, -206]], CORAL); }); box(ctx, -70, -60, 40, 60, 20, CASTLE_DARK); ctx.save(); ctx.translate(80, 0); ctx.scale(0.8, 0.8); crab(ctx, 0, 0, t, mood, 0.4 + act * 0.6); ctx.restore(); break;
    case 'gull': sticker(() => shape(ctx, [[60, -110], [130, -110], [120, 0], [70, 0]], MINT)); gull(ctx, -20, 0, t, mood, 1.25, 1, act, 0.3 + 0.7 * Math.abs(Math.sin(t * 1.5))); break;
    case 'starPool': sticker(() => blob(ctx, 0, -20, 120, 30, '#E8C27E')); ctx.fillStyle = '#5FD0F5'; ctx.beginPath(); ctx.ellipse(0, -20, 112, 24, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(0, -80 - act * 20); ctx.rotate(Math.sin(t * 2) * 0.15 + act * t * 4); starfish(ctx, 0, 0, t, ORANGE, mood, 1.6); ctx.restore(); break;
    case 'lifebuoy': sticker(() => { box(ctx, -9, -200, 18, 200, 6, WOOD_DARK); stick(ctx, [[0, -196], [0, -188]], 8, NAVY); }); ctx.save(); ctx.translate(0, -140); ctx.rotate(Math.sin(t * 2) * 0.12 + act * Math.sin(t * 9) * 0.2); sticker(() => stick(ctx, circle(0, 0, 39), 26, WHITE)); ctx.strokeStyle = CORAL; ctx.lineWidth = 26; ctx.lineCap = 'butt'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 0, 39, i * Math.PI / 2, i * Math.PI / 2 + 0.6); ctx.stroke(); } ctx.restore(); duckFloat(ctx, 70, -18); break;
    case 'plankBunny': bunny(ctx, 10, -20, t, mood, 0.85, 1, act * 0.4 + Math.sin(t * 4) * 0.05); sticker(() => { stick(ctx, [[-120, -100], [120, -100]], 16, FENCE); stick(ctx, [[-120, -48], [120, -48]], 16, FENCE); for (const x of [-100, 100]) box(ctx, x - 12, -140, 24, 140, 8, FENCE); }); break;
    case 'sunflower': sticker(() => { box(ctx, 26, -200, 12, 200, 5, WOOD); stick(ctx, [[0, 0], [6, -170]], 14, GRASS); blob(ctx, -26, -80, 26, 11, GRASS, -0.5); stick(ctx, [[2, -120], [32, -120]], 7, CORAL); }); sunflowerHead(ctx, 6, -190, 46, t, mood, Math.sin(t * 1.5) * 0.15 + act * Math.sin(t * 8) * 0.3); break;
    case 'birdHouse': sticker(() => { box(ctx, -8, -120, 16, 120, 6, WOOD_DARK); box(ctx, -56, -230, 112, 110, 16, PINKY); shape(ctx, [[-74, -222], [0, -290], [74, -222]], VIOLET); stick(ctx, [[-54, -110], [54, -110]], 10, WOOD); }); ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(0, -180, 17, 0, 7); ctx.fill(); songbird(ctx, -30, -114, t, SKY, mood, 1, act, 0.8); songbird(ctx, 30, -114, t + 1, CORAL, mood, -1, act, 0.8); break;
    case 'gardenPond': sticker(() => blob(ctx, 0, -20, 130, 34, '#A88560')); ctx.fillStyle = '#5FC8F5'; ctx.beginPath(); ctx.ellipse(0, -20, 120, 28, 0, 0, 7); ctx.fill(); lily(ctx, -60, -16, 1, 30); lily(ctx, 40, -22, 1, 36); frog(ctx, 40, -24 - act * 30, t, mood, 0.7, -1, act); break;
    case 'roseArch': sticker(() => stick(ctx, curve([[-90, 0], [-86, -150], [0, -210], [86, -150], [90, 0]]), 18, WHITE)); sticker(() => stick(ctx, curve([[-100, -20], [-70, -120], [-40, -190], [30, -200], [80, -130], [100, -40]]), 7, GRASS)); [[-84, -100], [-40, -186], [30, -200], [84, -120], [-90, -30], [94, -40]].forEach(([x, y], i) => sticker(() => bloom(ctx, x, y, 12 + Math.sin(t * 3 + i) * 1.5, i % 2 ? PINKY : CORAL))); bee(ctx, Math.cos(t * 1.5) * 50, -110 + Math.sin(t * 3) * 20, t, mood); break;
    case 'sheepGate': sticker(() => { box(ctx, -130, -110, 16, 110, 6, FENCE); stick(ctx, [[-122, -90], [-40, -70]], 12, WOOD); stick(ctx, [[-122, -40], [-40, -30]], 12, WOOD); }); ctx.save(); ctx.translate(30, 0); ctx.scale(0.85, 0.85); sheep(ctx, t, mood, act); ctx.restore(); break;
    case 'chickBasket': ctx.save(); ctx.scale(0.75, 0.75); chick(ctx, -40, -70, SUNNY, 1, mood, t, null, Math.sin(t * 5) * 0.1); chick(ctx, 40, -76, SUNNY, -1, mood, t + 1, null, Math.sin(t * 5 + 1) * 0.1 + act * 0.3); ctx.restore(); sticker(() => { stick(ctx, curve([[-80, -60], [0, -190], [80, -60]]), 10, WOOD_DARK); shape(ctx, [[-90, -64], [90, -64], [70, 0], [-70, 0]], '#E8B464'); }); break;
    case 'cow': cow(ctx, -20, 0, t, mood, 0.8, 1, act * 0.5); break;
    case 'pony': pony(ctx, -30, 0, t, mood, 0.8, 1, act); break;
    case 'waterPump': ctx.save(); ctx.scale(0.55, 0.55); ctx.translate(-200, -910); pump(ctx); ctx.restore(); sticker(() => shape(ctx, [[10, -60], [130, -60], [120, 0], [20, 0]], WOOD)); ctx.fillStyle = '#5FC8F5'; ctx.fillRect(20, -54, 100, 16); if (act || Math.sin(t * 2) > 0.3) { ctx.fillStyle = '#7FC8FF'; ctx.fillRect(28, -92, 8, 36); } break;
    case 'snowman': snowman2(ctx, 0, 0, t, mood, 0.52, act * Math.abs(Math.sin(t * 4))); sticker(() => { stick(ctx, [[30, -120], [80, -20]], 8, WOOD); shape(ctx, [[70, -30], [92, -30], [102, 6], [62, 6]], HAY); }); break;
    case 'railPenguin': sticker(() => { box(ctx, -110, -110, 10, 110, 4, WOOD_DARK); box(ctx, 100, -60, 10, 60, 4, WOOD_DARK); stick(ctx, [[-106, -104], [106, -54]], 10, SCARF); }); ctx.save(); ctx.scale(0.8, 0.8); penguin(ctx, 0, -10, -0.25 + Math.sin(t * 3) * 0.06 * (1 + act), true); sticker(() => stick(ctx, [[-30, -96], [26, -96]], 12, SCARF)); ctx.restore(); break;
    case 'hatBird': sticker(() => stick(ctx, [[-110, -10], [110, -20]], 18, BARK)); ctx.save(); ctx.translate(0, -14); ctx.scale(1.3 + act * 0.1, 1.3 + act * 0.1); songbird(ctx, 0, 0, t, BLUEBIRD, mood, 1, act, 1); ctx.translate(18, -74); ctx.rotate(0.2); beanie(ctx, 46); ctx.restore(); break;
    case 'sled': sticker(() => { box(ctx, -110, -40, 220, 30, 12, SCARF); stick(ctx, [[-110, -2], [110, -2], [132, -24]], 8, TOY_GREY); }); ctx.save(); ctx.translate(-30, -36); ctx.scale(0.5, 0.42); kid(ctx, t, mood, act, SCARF); ctx.restore(); ctx.save(); ctx.translate(40, -36); ctx.scale(0.5, 0.42); kid(ctx, t + 1, mood, act, BLUEBIRD); ctx.restore(); break;
    case 'igloo': ctx.save(); ctx.beginPath(); ctx.rect(-200, -300, 400, 300); ctx.clip(); sticker(() => blob(ctx, 0, 0, 120, 120, SNOW)); ctx.restore(); ctx.strokeStyle = SNOW_SHADE; ctx.lineWidth = 4; for (const y of [-40, -80]) { ctx.beginPath(); ctx.moveTo(-110, y); ctx.lineTo(110, y); ctx.stroke(); } sticker(() => box(ctx, -36, -70, 72, 70, 34, WARM)); ctx.save(); ctx.translate(0, -4); ctx.scale(0.5, 0.5); penguin(ctx, 0, 0, Math.sin(t * 2) * 0.1 * (1 + act), true); ctx.restore(); flake(ctx, 90, -150 + Math.sin(t * 2) * 8, 22, t); break;
    case 'bottleFish': sticker(() => { box(ctx, -130, -60, 90, 56, 26, GLASS_SEA); box(ctx, 40, -50, 80, 50, 24, GLASS_SEA); }); fish(ctx, 0, -110 + Math.sin(t * 2) * 10, 1, ORANGE, t, mood, 1.1 + act * 0.2); break;
    case 'anchorBoat': ctx.fillStyle = 'rgba(79,200,240,0.6)'; ctx.beginPath(); ctx.ellipse(0, -6, 130, 16, 0, 0, 7); ctx.fill(); boat(ctx, 0, -30 + Math.sin(t * 2) * 4, t, mood, Math.sin(t * 1.5) * 0.05, act, 0.75); sticker(() => { stick(ctx, curve([[80, -30], [86, 0], [110, 10], [134, 0], [140, -30]]), 8, TOY_GREY); stick(ctx, [[110, -60], [110, 8]], 8, TOY_GREY); }); break;
    case 'dolphin': ctx.fillStyle = 'rgba(79,200,240,0.6)'; ctx.beginPath(); ctx.ellipse(0, -6, 120, 16, 0, 0, 7); ctx.fill(); dolphin(ctx, 0, -90 - act * 40 + Math.sin(t * 2) * 10, -0.35 + Math.sin(t * 2) * 0.1, t, mood, 0.85); break;
    case 'lighthouse': ctx.save(); ctx.scale(0.62, 0.62); ctx.translate(-130, -800); lighthouse(ctx, Math.sin(t * 2) > -0.5 || act); ctx.restore(); boat(ctx, 90, -10, t, mood, Math.sin(t * 1.5) * 0.05, act, 0.45); break;
    case 'octopus': octopus(ctx, 0, 0, t, mood, 0.7, 0.4 + act * 0.6); sticker(() => { blob(ctx, 0, -50, 46, 24, SUB); blob(ctx, 0, -50, 9, 9, '#BFE9FF'); }); break;
    case 'bakerMouse': bakerMouse(ctx, -20, 0, t, mood, 0.85, 1, 0.6 + act * 0.4); sticker(() => box(ctx, 26, -150, 50, 56, 12, '#7FC8FF')); sticker(() => stick(ctx, curve([[76, -140], [100, -136], [104, -112], [76, -100]]), 10, '#7FC8FF')); break;
    case 'cupcake': ctx.save(); ctx.rotate(Math.sin(t * 3) * 0.05 * (1 + act * 3)); cupcake(ctx, 0, 0, 1.05); sticker(() => { blob(ctx, 0, -176, 18, 18, BERRY); stick(ctx, [[0, -192], [10, -218]], 5, GRASS); }); face(ctx, 0, -40, 32, mood, t, null); ctx.restore(); break;
    case 'cookieJar': sticker(() => { box(ctx, -60, -140, 120, 140, 34, 'rgba(200,240,255,0.8)'); box(ctx, -46, -160, 92, 28, 10, BERRY); }); for (const [x, y] of [[-24, -40], [20, -70], [-10, -100]]) { sticker(() => blob(ctx, x, y, 26, 26, '#E8B464')); ctx.fillStyle = CHOC; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - 8 + i * 8, y - 6 + (i % 2) * 10, 4, 0, 7); ctx.fill(); } } face(ctx, 0, -60, 30, mood, t, null); break;
    case 'bakerySign': sticker(() => { box(ctx, -8, -230, 16, 230, 6, CHOC); stick(ctx, [[0, -220], [80, -220]], 10, CHOC); }); ctx.save(); ctx.translate(80, -214); ctx.rotate(Math.sin(t * 2) * 0.1 + act * Math.sin(t * 9) * 0.2); sticker(() => blob(ctx, 0, 60, 70, 34, BERRY)); ctx.save(); ctx.translate(0, 84); ctx.scale(0.3, 0.3); cupcake(ctx, 0, 0, 1); ctx.restore(); ctx.restore(); break;
    case 'pie': sticker(() => { box(ctx, -12, -60, 24, 60, 6, WHITE); blob(ctx, 0, -64, 90, 16, WHITE); blob(ctx, 0, -84, 80, 26, CRUST); }); ctx.strokeStyle = '#C97A2A'; ctx.lineWidth = 6; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 28 - 16, -104); ctx.lineTo(i * 28 + 16, -66); ctx.stroke(); } for (let i = 0; i < 2; i++) { const a = (t * 0.4 + i / 2) % 1; ctx.save(); ctx.globalAlpha = 1 - a; heart(ctx, -20 + i * 40, -130 - a * 80, 14, BERRY); ctx.restore(); } face(ctx, 0, -84, 26, mood, t, null); break;
    case 'logFox': sticker(() => blob(ctx, 0, -14, 120, 22, BARK)); ctx.fillStyle = '#D9A26E'; ctx.beginPath(); ctx.ellipse(118, -14, 10, 18, 0, 0, 7); ctx.fill(); fox(ctx, -10, -30, t, mood, 0.85, 1, act); break;
    case 'squirrel': ctx.save(); ctx.scale(0.85, 0.85); squirrel(ctx, 0, 0, t, mood, 1.1, 1, 1); sticker(() => { blob(ctx, 36, -66, 18, 22, '#C98F3E'); blob(ctx, 36, -84, 20, 10, '#7A4A2A'); }); ctx.restore(); break;
    case 'branchOwl': sticker(() => stick(ctx, [[-110, -20], [110, -34]], 16, BARK)); ctx.save(); ctx.translate(0, -30); ctx.rotate(Math.sin(t * 1.2) * 0.2 + act * 0.3); owl(ctx, 0, 0, t, true, act * Math.abs(Math.sin(t * 9))); ctx.restore(); break;
    case 'beehive': sticker(() => { box(ctx, -8, -240, 16, 240, 6, BARK); stick(ctx, [[0, -230], [-70, -230]], 10, BARK); shape(ctx, [[-110, -210], [-30, -210], [-14, -160], [-40, -110], [-100, -110], [-126, -160]], AMBER); }); for (let i = 0; i < 2; i++) { ctx.save(); ctx.translate(-70 + Math.cos(t * 2 + i * 3) * 70, -170 + Math.sin(t * 3 + i) * 40); ctx.scale(0.6, 0.6); bee(ctx, 0, 0, t, mood); ctx.restore(); } bear(ctx, 60, 0, t, mood, 0.7, act); break;
    case 'hedgehog': sticker(() => { box(ctx, 70, -120, 30, 120, 12, '#FFF1DC'); blob(ctx, 85, -126, 70, 34, CAP); blob(ctx, -10, -24, 96, 30, '#E8902A'); }); hedgehog(ctx, -10, -10, t, act ? 'happy' : 'wait', 0.8, act ? 0 : 1); if (!act) snore(ctx, t, 20, -100); break;
    case 'bunting': sticker(() => { box(ctx, -120, -200, 12, 200, 5, WOOD_DARK); box(ctx, 108, -200, 12, 200, 5, WOOD_DARK); }); ctx.strokeStyle = WHITE; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-114, -190); ctx.quadraticCurveTo(0, -140, 114, -190); ctx.stroke(); for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6, x = -114 + q * 228, y = -190 + 100 * q * (1 - q); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 5 + i) * 0.2 * (1 + act)); sticker(() => shape(ctx, [[-14, 0], [14, 0], [0, 34]], FLAGS[i])); ctx.restore(); } break;
    case 'paradeFlag': sticker(() => stick(ctx, [[40, -10], [40, -260]], 8, WOOD_DARK)); ctx.save(); ctx.translate(40, -250); ctx.transform(1, Math.sin(t * 5) * 0.12, 0, 1, 0, 0); sticker(() => shape(ctx, [[0, 0], [100, 30], [0, 60]], GOLD)); star(ctx, 34, 30, 12, CORAL, 0); ctx.restore(); ctx.save(); ctx.scale(0.62, 0.62); kid(ctx, t, mood, act, VIOLET); ctx.restore(); break;
    case 'carousel': sticker(() => { shape(ctx, [[-120, -230], [0, -280], [120, -230]], CORAL); box(ctx, -120, -236, 240, 18, 6, GOLD); box(ctx, -110, -20, 220, 20, 8, GOLD); stick(ctx, [[0, -220], [0, -20]], 8, GOLD); }); pony(ctx, 0, -50 + Math.sin(t * 3) * 14, t, mood, 0.5, Math.sin(t * 0.8) > 0 ? 1 : -1, act); break;
    case 'drum': { const b = Math.max(0, Math.sin(t * 6)) * (0.5 + act * 0.5); ctx.save(); ctx.translate(0, -70); ctx.scale(1 + b * 0.06, 1 + b * 0.06); sticker(() => blob(ctx, 0, 0, 70, 70, CORAL)); ctx.fillStyle = WHITE; ctx.beginPath(); ctx.arc(0, 0, 52, 0, 7); ctx.fill(); star(ctx, 0, 0, 22, GOLD, 0); ctx.restore(); sticker(() => stick(ctx, [[90, -150 + b * 30], [40, -90 + b * 20]], 7, WOOD)); face(ctx, 0, -40, 26, mood, t, null); break; }
    case 'festivalStage': sticker(() => { box(ctx, -120, -70, 240, 70, 10, CORAL); box(ctx, -130, -84, 260, 18, 6, WOOD); }); ctx.fillStyle = GOLD; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-90 + i * 45, -36, 6, 0, 7); ctx.fill(); } ctx.save(); ctx.translate(0, -84); ctx.scale(0.55, 0.55); patch(ctx, 0, 0, t, mood, 1, 1, 1 + act); ctx.restore(); ctx.save(); ctx.scale(0.7, 0.7); firework(ctx, -110, -250, 0.35, GOLD); firework(ctx, 120, -280, 0.55, CORAL); ctx.restore(); break;
    case 'rainbowKitten': case 'kitten': kitten(ctx, 0, 0, t, mood, k * 1.1, 1, act); break;
    case 'starryBunny': case 'bunny': bunny(ctx, 0, 0, t, mood, k, 1, act * 0.4); break;
    case 'pearlTurtle': case 'turtle': turtle(ctx, 0, -40, 0, t, mood, k * 0.9); break;
    case 'moonOwl': case 'owl': owl(ctx, 0, -10, t, true, act * 0.6); break;
    case 'cometFish': case 'fish': fish(ctx, 0, -90 + Math.sin(t * 2) * 8, 1, SKY, t, mood, 1.2); break;
    case 'auroraPenguin': case 'penguin': ctx.save(); ctx.scale(1.1, 1.1); penguin(ctx, 0, -22, Math.sin(t * 2) * 0.05 * act, mood !== 'sad'); ctx.restore(); break;
    case 'crystalSnail': case 'snail': ctx.save(); ctx.scale(0.5, 0.5); sticker(() => blob(ctx, -30, -150, 104, 98, VIOLET)); swirl(ctx, spiral(-30, -150, 58)); snail(ctx, mood, t, null, act * Math.sin(t * 8) * 6, 0); ctx.restore(); break;
    case 'candyPiglet': case 'piglet': pig(ctx, 0, 0, t, mood, k * 0.9, 1, 0); break;
    case 'blossomDuck': case 'duck': duck(ctx, 0, 0, t, mood, k * 0.95, 1); break;
    case 'rubyCrab': case 'crab': crab(ctx, 0, 0, t, mood, act); break;
    case 'cloudSheep': case 'sheep': sheep(ctx, t, mood, act); break;
    case 'sunnyChick': case 'chick': chick(ctx, 0, 0, SUNNY, 1, mood, t, null, Math.sin(t * 3) * 0.06 * act); break;
    default: puppy(ctx, 0, 0, t, mood, k);
  }
}

// ---------- the picture of the day: 14 pictures, each with a rare friend in trouble ----------
/** Settings from the past chapters, each with the line its friends stand on (g). */
const DSET = {
  park: { bg: PARK_SKY, g: 896, back: (c) => rescue(c, [600, 380]) },
  stream: { bg: PARK_SKY, g: 896, back: (c) => rescue(c, [130, 360], true) },
  room: { bg: ROOM, g: 880, back: (c) => playroom(c) },
  farm: { bg: LIGHT_SKY, g: 900, back: (c) => farm(c, 470, [110, 430], [330, 390]) },
  camp: { bg: '#2E3290', g: 900, back: (c) => camp(c), dark: true, decor: 'night' },
  meadow: { bg: LIGHT_SKY, g: 850, back: (c) => meadow(c) },
  snow: { bg: LIGHT_SKY, g: 930, back: (c) => winterScenery(c, false), decor: 'snow' },
};
/** A paper kite with a bow tail, its middle on (x, y). */
function kite(ctx, x, y, rot, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  sticker(() => { shape(ctx, [[0, -70], [48, 0], [0, 80], [-48, 0]], CORAL); shape(ctx, [[0, -70], [48, 0], [0, 0]], SUNNY); shape(ctx, [[0, 80], [-48, 0], [0, 0]], SUNNY); });
  const tail = [[0, 80]]; for (let i = 1; i <= 4; i++) tail.push([Math.sin(t * 4 + i) * 16, 80 + i * 34]);
  ctx.strokeStyle = NAVY; ctx.lineWidth = 4; ctx.beginPath(); tail.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
  for (let i = 1; i <= 4; i++) sticker(() => blob(ctx, tail[i][0], tail[i][1], 10, 7, [VIOLET, MINT, SKY, ORANGE][i - 1]));
  ctx.restore();
}
/** The player's line, turned so it starts where the friend starts (first(line) is true when it already does). */
const ordered = (S, first) => S.stroke && (S.ord || (S.ord = first(S.stroke) ? S.stroke : S.stroke.slice().reverse()));
const leftFirst = (l) => l[0][0] <= l[l.length - 1][0], topFirst = (l) => l[0][1] <= l[l.length - 1][1];
/** What each kind of daily trouble needs drawn, and how the scene comes alive with it. f is the friend's kind. */
const PROPS = {
  kite: { target: (G) => curve([[262, G - 100], [300, G - 290], [430, 560], [520, 470]]),
    back() {},
    live(ctx, S, G, f) {
      const w = S.won, up = w >= 0 ? ease(w / 1.2) : 0, kx = 520 + up * (30 + Math.sin(w * 1.4) * 40), ky = 470 - up * 110 + (w >= 0 ? Math.cos(w * 2.1) * 24 : Math.sin(S.t * 2) * 12);
      const line = ordered(S, leftFirst);
      if (line) { const n = line.length - 1, d = [kx - 520, ky - 470]; sticker(() => stick(ctx, line.map((p, i) => [p[0] + d[0] * i / n, p[1] + d[1] * i / n]), 7, NAVY)); }
      S.obj = [kx, G + 70];
      kite(ctx, kx, ky, w >= 0 ? Math.sin(w * 2) * 0.25 : 0.9 + Math.sin(S.t * 2) * 0.1, S.t);
      S.friend(ctx, f, 210, G - (w >= 0 ? hop(w, 7, 18) : 0), S.t, moodOf(S), w >= 0 ? 0.6 : 0, 0.9); S.at = [210, G];
      hearts(ctx, w, 1.4, 260, G - 230);
      if (w > 0.6) S.once('fly', () => S.burst(kx, ky, 28));
    } },
  ball: { closed: true, target: (G) => circle(480, G - 110, 62),
    back() {},
    live(ctx, S, G, f) {
      const w = S.won;
      let bx = 480, fy = 0;
      if (S.stroke) {
        const [cx, cy] = centroid(S.stroke), r = S.stroke.reduce((a, q) => a + Math.hypot(q[0] - cx, q[1] - cy), 0) / S.stroke.length;
        const drop = w >= 0 ? Math.min(1, w / 0.35) : 0, roll = w >= 0.35 ? -Math.sin((w - 0.35) * 1.7) * 120 : 0;
        const dy = (G - r - cy) * drop * drop - (w >= 0.35 ? Math.abs(Math.sin((w - 0.35) * 3.4)) * 70 : 0); // lands on the grass, then bounces low
        bx = cx + roll;
        ctx.save(); ctx.translate(cx + roll, cy + dy); ctx.rotate(roll / Math.max(20, r)); ctx.translate(-cx, -cy);
        sticker(() => S.part(ctx, 0, VIOLET));
        ctx.save(); ctx.beginPath(); S.stroke.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.clip(); // beach-ball stripes inside the player's own shape
        for (const [o, c] of [[-0.7, SUNNY], [0, WHITE], [0.7, MINT]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(cx + o * r, cy, r * 0.22, r * 1.4, 0, 0, 7); ctx.fill(); }
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, cy - r * 0.4, r * 0.18, r * 0.11, -0.6, 0, 7); ctx.fill();
        ctx.restore();
        S.obj = [cx + roll, G + 70];
        if (w >= 0.35) fy = Math.max(0, 1 - Math.abs(cx + roll - 330) / 140) * 30; // the friend hops as the ball comes close
      }
      S.friend(ctx, f, 230, G - fy, S.t, moodOf(S), w >= 0 ? 0.6 : 0, 0.9); S.at = [230, G];
      hearts(ctx, w, 1.6, 300, G - 240);
      if (w > 0.35) S.once('bounce', () => S.burst(bx, G - 10, 24));
    } },
  bed: { closed: true, target: (G) => oval(470, G - 34, 130, 46),
    back() {},
    live(ctx, S, G, f) {
      const w = S.won, k = w >= 0 ? ease((w - 0.5) / 0.7) : 0, landed = w >= 1.2, sq = landed && w < 1.6 ? 1 - Math.sin((w - 1.2) / 0.4 * Math.PI) * 0.2 : 1;
      if (S.stroke) { ctx.save(); ctx.translate(0, G); ctx.scale(1, sq); ctx.translate(0, -G); sticker(() => S.part(ctx, 0, BLUSH)); const [cx, cy] = centroid(S.stroke); ctx.strokeStyle = WHITE; ctx.lineWidth = 5; ctx.setLineDash([12, 12]); ctx.beginPath(); for (const q of moved(S.stroke, cx, cy, 0.74)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
      const x = 200 + k * 270, y = G - Math.sin(k * Math.PI) * 180 - k * 50, shiver = w < 0 ? Math.sin(S.t * 40) * 3 : 0;
      S.friend(ctx, f, x + shiver, y, S.t, landed ? 'happy' : before(S), landed ? 0.6 : 0, 0.85); S.at = [x, G];
      if (landed) snore(ctx, w, x + 60, y - 170);
      S.obj = [470, G + 70];
      if (w > 1.2) S.once('flop', () => S.burst(470, G - 50, 24));
    } },
  umbrella: { target: (G) => curve([[320, G - 250], [370, G - 330], [490, G - 330], [540, G - 250]]),
    back() {},
    live(ctx, S, G, f) {
      const w = S.won, clear = w >= 0 ? ease((w - 0.9) / 0.8) : 0, line = S.stroke;
      const roof = line ? (x) => { if (x < line[0][0] - 10 || x > line[line.length - 1][0] + 10) return null; let y = 1e9; for (const p of line) if (Math.abs(p[0] - x) < 30) y = Math.min(y, p[1]); return y < 1e9 ? y : null; } : null;
      if (w > 1.2) { ctx.save(); ctx.globalAlpha = Math.min(1, (w - 1.2) / 0.5); rainbow(ctx, curve([[100, 560], [280, 340], [540, 360], [620, 560]])); ctx.restore(); }
      rainCloud(ctx, S, 430 + clear * 260, clear, w >= 0, roof);
      if (line) { const top = line.reduce((a, p) => (p[1] < a[1] ? p : a), line[0]); sticker(() => stick(ctx, [[top[0], top[1] + 10], [top[0], G - 110], [top[0] - 20, G - 96]], 10, NAVY)); sticker(() => S.part(ctx, 22, CORAL)); S.obj = [top[0], G + 70]; }
      S.friend(ctx, f, 430, G - (w > 1.2 ? hop(w, 6, 14) : 0), S.t, moodOf(S, 0.3), w > 1.2 ? 0.6 : 0, 0.9); S.at = [430, G];
      hearts(ctx, w, 1.6, 470, G - 230);
    } },
  swing: { target: () => [[380, 410], [380, 600], [380, 760]],
    back(c, G) { sticker(() => { box(c, 596, 340, 52, G - 340, 14, '#B97A42'); stick(c, [[260, 400], [630, 380]], 34, '#B97A42'); blob(c, 600, 320, 82, 80, GRASS); blob(c, 510, 340, 80, 60, GRASS); }); },
    live(ctx, S, G, f) {
      const w = S.won, a = w >= 0 ? Math.sin(w * 2.6) * 0.5 * Math.min(1, w / 0.8) : 0;
      if (S.stroke) {
        ctx.save(); ctx.translate(380, 410); ctx.rotate(a); ctx.translate(-380, -410);
        sticker(() => S.part(ctx, 10, '#B97A42')); const l = ordered(S, topFirst), end = l[l.length - 1];
        sticker(() => box(ctx, end[0] - 70, end[1] - 6, 140, 24, 10, CORAL));
        if (w >= 0) S.friend(ctx, f, end[0], end[1], S.t, 'happy', 0.6, 0.75);
        ctx.restore();
      }
      if (w < 0) S.friend(ctx, f, 380, G, S.t, before(S), 0, 0.9);
      S.at = [380, G]; S.obj = [380, G + 70];
      hearts(ctx, w, 1.4, 470, G - 300);
      if (w > 0.4) S.once('whee', () => S.burst(380, G - 220, 26));
    } },
  bridge: { target: (G) => curve([[196, G - 8], [360, G - 56], [528, G - 8]]),
    back() {},
    live(ctx, S, G, f) {
      const w = S.won, k = w >= 0 ? ease((w - 0.3) / 1.5) : 0; let x = 150, y = G;
      if (S.stroke) { sticker(() => S.part(ctx, 26, '#F5A04A')); planks(ctx, S.stroke); S.obj = [362, G + 70]; }
      const line = ordered(S, leftFirst);
      if (line && k > 0) { const L = 1.25; if (k * L < 1) { const p = pointAt(line, k * L); x = p[0]; y = p[1]; } else { const e = line[line.length - 1]; x = e[0] + (k * L - 1) / (L - 1) * 40; y = G; } x = k * L < 0.02 ? 150 + k * L * 2300 : x; }
      S.friend(ctx, f, x, y - (w >= 0 ? hop(w, 9, 12) : 0), S.t, moodOf(S), w >= 0 ? 0.6 : 0, 0.85); S.at = [x, G];
      hearts(ctx, w, 1.9, 560, G - 220);
      if (w > 1.8) S.once('over', () => S.burst(570, G - 40, 30));
    } },
  slide: { target: (G) => curve([[214, G - 330], [330, G - 250], [440, G - 80], [590, G - 8]]),
    back(c, G) { sticker(() => { box(c, 60, G - 330, 150, 330, 16, SUNNY); box(c, 50, G - 352, 170, 34, 12, CORAL); }); c.fillStyle = 'rgba(31,42,107,0.25)'; for (let y = G - 300; y < G; y += 50) c.fillRect(84, y, 102, 8); },
    live(ctx, S, G, f) {
      const w = S.won, k = w >= 0 ? ease((w - 0.3) / 1.0) : 0; let x = 135, y = G - 352, rot = 0;
      if (S.stroke) { S.obj = [430, G + 70]; sticker(() => S.part(ctx, 32, SKY)); if (k > 0) { const l = ordered(S, topFirst), p = pointAt(l, Math.min(1, k)), q = pointAt(l, Math.min(1, k + 0.05)); x = p[0]; y = p[1] - 14; rot = Math.atan2(q[1] - p[1], q[0] - p[0]) * 0.6; } }
      if (w > 1.3) { y = G - hop(w - 1.3, 6, 30); x = 600; }
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); S.friend(ctx, f, 0, 0, S.t, moodOf(S), w >= 0 ? 0.6 : 0, 0.8); ctx.restore(); S.at = [Math.max(150, Math.min(570, x)), Math.max(G - 330, y)];
      hearts(ctx, w, 1.4, 560, G - 220);
      if (w > 1.3) S.once('land', () => S.burst(600, G - 20, 30));
    } },
};
/** One picture of the day: a setting, a trouble and its rare friend (RARES[n]). */
function daily(n, prop, set) {
  const D = DSET[set], P = PROPS[prop], G = D.g, kind = RARES[n];
  return { bg: D.bg, dark: D.dark, decor: D.decor, prop, closed: !!P.closed, target: P.target(G), notes: [523, 659, 784, 1047, 1319], slow: 1.1,
    back(c) { D.back(c); P.back(c, G); },
    live(ctx, S) { if (D.dark) nightLife(ctx, S); P.live(ctx, S, G, kind); } };
}
/** Fourteen pictures of the day, one per rare friend, in RARES order. */
export const DAILY = [['kite', 'park'], ['ball', 'room'], ['bed', 'camp'], ['umbrella', 'meadow'], ['swing', 'camp'], ['kite', 'meadow'], ['bridge', 'stream'],
  ['slide', 'snow'], ['umbrella', 'park'], ['bed', 'farm'], ['bridge', 'stream'], ['slide', 'room'], ['ball', 'farm'], ['swing', 'park']].map(([p, s], n) => daily(n, p, s));
