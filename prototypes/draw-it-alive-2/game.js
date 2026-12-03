// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Fix & Rescue. A drawing puzzle game for kids (finish-the-picture, creative, casual):
 * draw the one missing part with a finger and the scene comes alive, using the line you drew.
 *
 * There is no menu. Words are few and short: one command per part, praise, and labels on the box, the wall and
 * the book, in the device's language (seven languages, Arabic right to left; the globe in the sticker book
 * changes it). Level 1 is on screen at once, with a dashed outline of the missing part,
 * a pulsing start dot and a ghost hand that shows the gesture; the hand comes back whenever the player
 * waits. A stroke is compared with the level's hidden path when the finger lifts. A miss never ends
 * anything: the line fades, the hand shows the way again, and after a few misses the player's line slides
 * into place by itself. From chapter 3 a level has two parts, drawn one after the other. Stars: 3 for a first
 * try, 2 with retries, 1 when helped. The next level starts by itself; a tap skips the end of a celebration.
 * Each chapter of five ends on the wall of the player's own pictures, which plays each picture once in turn and
 * then opens the next chapter. Every star is a paint drop for the jar; a full jar gives a surprise box with a
 * sticker the player does not have yet (six sets of six), kept in the sticker book behind the jar. The first
 * win of a new day gives extra drops; a tap on the padlock opens the next chapter; a tapped picture on the
 * wall is shown large. A share button (top right) sends the game to a friend and nods once at a peak moment. Levels 51-100 show every scene mirrored.
 * Two little tasks sit on the bottom row (pictures, stars, perfect pictures); a finished one pays paint drops by
 * itself and the next takes its place. The first win of a day pays that day's gift from a seven-day strip (days
 * played count, a missed day loses nothing). Every button carries a short word, and the wall's way on says
 * "Next" inside a ring that fills while the pictures play.
 *
 * The 720 x 1280 scene is drawn by code (art.js). What never moves is drawn once per level into a
 * back layer; only the moving pieces, the stroke and the particles are drawn each frame. The wall shows
 * cached cards and animates one at a time. Tunable numbers live in game_config.json.
 */
import { sticker, stick, shape, star, box, blob, heart, pointAt, dots, tuft, bloom, GRASS, borderScale, colourPass, resample, chaikin, pathLen, dist, upTo, face, centroid, moved, STICKERS, WHITE, PEN, NAVY, SUNNY, CORAL, MINT, VIOLET, SKY, ORANGE } from './art.js';
import { LEVELS, DAILY, pineTree, seaweed, coral, RARES, TOWN_KINDS, RESIDENT_OF } from './levels.js';
import * as town from './town.js';
import { SAVE_ID, isOwnSave, stickerChoices } from './progress.js';
import { keepTasks, taskAdd, taskNext, takeDaily, dailyNext, cleanRetain } from './retain.js';

const W = 720, H = 1280, STEP = 8, CHAPTER = 5, SET = 6;
const STICKER_BG = '#CFC2FF'; // behind every sticker (box and book): a lilac no sticker is drawn in, so white and pink ones show
const DEBUG = location.search.includes('local');
const CONFETTI = [SUNNY, CORAL, MINT, VIOLET, SKY, WHITE];
// HUD on one 8 px grid: every button 96 px, 24 px from the sides; the top row 64 px from the top, its centres (y 112)
// in line with the chapter pips; the task chips sit on the plain ground above the front grass and flowers
const MUTE = { x: 600, y: 64, s: 96 }; // sound button, top right corner, on the top row with the jar and share
const WALLB = { x: 144, y: 64, s: 96 }; // button to the wall, beside the jar: two buttons each side of the pips
const JAR = { x: 24, y: 64, s: 96 }; // the paint jar, top left; it opens the sticker book
const BACK = { x: 312, y: 1080, s: 96 }; // the way back out of the sticker book
const SHAREB = { x: 480, y: 64, s: 96 }; // left of the sound button, one 24 px gap
const SKIPB = { x: 312, y: 1064, s: 96 }; // skips the tutorial spotlights; only while one shows // share, top right, mirrors the jar; stays until the player leaves the level
const LANGB = { x: 140, y: 64, w: 440, h: 96 }; // the language button at the top of the sticker book
const CARD = { k: 0.4, w: 288, h: 320, top: 280, border: 1.6, pad: 30 }; // a wall card shows the scene at 0.4, cropped from y = 280
const SKIN = '#FFD8B5';
let WORDS_Y = 240, STARS_Y = 360, ALBUM_Y = 472; // the command or praise, the stars and the picture count, stacked under the labelled top row
const CHIP = { x: 40, y: 1096, w: 316, h: 64, gap: 8 }; // two little-task chips on the bottom row, bottom edge in line with the wall button
const STRIP = { x: 40, y: 928, w: 640, h: 152 }; // the seven-day gift strip, above the chips
const ease = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
// A tall phone (9:19.5) gets a taller canvas, not bands: the 720 x 1280 stage sits in its middle (OY below the top),
// the scene carries on above and below it, and the top and bottom HUD rows move out to the canvas's own edges.
let OY = 0, TH = H, tall = null;
const TOPS = [MUTE, WALLB, JAR, SHAREB, LANGB], BOTS = [BACK, SKIPB, CHIP, STRIP], Y0 = new Map([...TOPS, ...BOTS].map((b) => [b, b.y]));
/** Size the canvas to the screen's shape and move the HUD rows with it. */
function fitTall() {
  const th = Math.max(H, Math.min(cfg.tallMax, Math.round(W * innerHeight / Math.max(1, innerWidth) / 2) * 2));
  if (th === TH && cv.height === th) return;
  TH = th; OY = (TH - H) / 2;
  for (const b of TOPS) b.y = Y0.get(b) - OY; for (const b of BOTS) b.y = Y0.get(b) + OY;
  WORDS_Y = 240 - OY; STARS_Y = 360 - OY; ALBUM_Y = 472 - OY; PILL.y = 212 - OY;
  cv.height = TH; cv.style.width = `min(100vw, ${(W / TH * 100).toFixed(3)}vh)`; cv.style.height = `min(100vh, ${(TH / W * 100).toFixed(3)}vw)`;
  g.setTransform(1, 0, 0, 1, 0, 0); tall = null; bgFor = '';
}
/** The scene as tall as the canvas: its sky mirrored upwards, its ground carried on below with a few fresh tufts and
 *  flowers (never the scene's own objects, which would show upside down). Painted once per picture and screen shape. */
function tallBack() {
  if (!OY) return back;
  if (tall && tall.v === backVer && tall.h === TH) return tall.c;
  const c = (tall && tall.c) || document.createElement('canvas'); c.width = W; c.height = TH; tall = { c, v: backVer, h: TH };
  const b = c.getContext('2d');
  b.save(); b.translate(0, OY); b.scale(1, -1); b.drawImage(back, 0, 0, W, OY, 0, 0, W, OY); b.restore(); // the sky, mirrored up
  b.drawImage(back, 0, OY);
  b.drawImage(columnStrip(back, H - 300, 300), 0, 0, W, 1, 0, OY + H, W, OY); // the ground, carried on column by column (a stream runs on)
  const was = g; g = b; b.translate(0, OY + H); const d = S.lv.decor;
  for (let i = 0; i < 5; i++) {
    const x = 70 + i * 145 + (i % 2) * 20, y = 30 + (i % 2) * 50;
    if (d === 'sea') sticker(() => seaweed(b, x, y + 50, 0.6));
    else if (d !== 'snow') sticker(() => { tuft(b, x, y + 20, GRASS); bloom(b, x + 50, y + 40, 12, i % 2 ? SUNNY : CORAL); });
  }
  g = was; return c;
}

let cv, g, cfg, mode, raf = 0, last = 0, runs = 0;
let save = { level: 0, stars: {}, art: {}, muted: false, drops: 0, stickers: [], lang: null, day: 0, game: SAVE_ID, progressVersion: 1, ftue: {}, gold: -1, rt: null, town: null }, saveRead = false, muteTouched = false;
let view = 'play', wall = null, gift = null, book = null, hero = null; // 'play' a level, 'wall' the finished pictures, 'box' a surprise box, 'book' the stickers
let lang = 'en', said = { key: '', t: 0 }; // the language shown; the command on screen and when it appeared
let jarShown = 0, flyers = [], dropsSince = 0, dropsMerged = false; // drops in the jar as drawn, drops on their way to it, drops earned (less boxes opened) before the stored count was merged
let S = null, target = [], targetLen = 0, closed = false, back = null, bits = [];
let pointerDown = false, touched = false, bound = false, press = null, finger = null, fingerAt = 0, stillAt = -1; // stillAt: the still moment already checked; finger: the one pointer the game follows
let ac = null, lastTick = 0, timers = [];
let quality = 0, frameTimes = [], slow = 0, fast = 0; // 0 full, 1 fewer particles, 2 also a still wall
const cardBacks = [], cardImgs = [];
let wallBack = null;

// ---------- words ----------
/** Player-facing text for key k in the current language; English when the language lacks it. All text lives in cfg.strings. */
const T = (k) => (cfg.strings[lang] && cfg.strings[lang][k]) || cfg.strings.en[k] || k;
/** The first device language the game has text for, else English. */
function detectLang() {
  for (const l of navigator.languages || [navigator.language || 'en']) { const base = String(l).toLowerCase().split('-')[0]; if (cfg.strings[base]) return base; }
  return 'en';
}
const rtl = () => (cfg.rtl || []).includes(lang);
/** Text centred on (x, y), bold, shrunk until it fits in maxW. Returns the width drawn. */
function words(str, x, y, size, maxW, color) {
  g.direction = rtl() && !/^[\d+\/ ]+$/.test(str) ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle'; // counts and rewards read left to right in every language
  let px = size; g.font = `bold ${px}px system-ui, 'Noto Sans', sans-serif`;
  while (px > 18 && g.measureText(str).width > maxW) { px -= 2; g.font = `bold ${px}px system-ui, 'Noto Sans', sans-serif`; }
  g.fillStyle = color; g.fillText(str, x, y);
  return Math.min(maxW, g.measureText(str).width);
}
/** A white pill with words in it, centred at (x, y); pop scales it for a bounce. */
/** Layout check hook: when window.__rects is an array, each label, pill and round button drawn this frame is listed in canvas pixels. */
function rec(kind, str, x0, y0, x1, y1) {
  if (!window.__rects) return;
  const m = g.getTransform(), a = m.transformPoint({ x: x0, y: y0 }), b = m.transformPoint({ x: x1, y: y1 });
  window.__rects.push({ kind, str, x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y), alpha: g.globalAlpha });
}
function banner(str, x, y, size, maxW, color = NAVY, pop = 1) {
  g.save(); g.translate(x, y); g.scale(pop, pop);
  g.font = `bold ${size}px system-ui, 'Noto Sans', sans-serif`;
  const w = Math.min(maxW, g.measureText(str).width) + 64, h = size + 34;
  rec('pill', str, -w / 2, -h / 2, w / 2, h / 2);
  box(g, -w / 2, -h / 2 + 6, w, h, h / 2, 'rgba(31,42,107,0.22)');
  box(g, -w / 2, -h / 2, w, h, h / 2, WHITE);
  words(str, 0, 2, size, maxW, color);
  g.restore();
}
/** A short word under a round button (or centred at cx, y): dark on a light edge, so it reads on any sky or ground.
 *  Each word is painted once and then copied: outlined text every frame is slow on phones. */
const tags = new Map();
function tag(str, b, fill = NAVY, edge = WHITE, size = 26, maxW = 104) {
  let cx = b.s ? b.x + b.s / 2 : b.x; const y = b.s ? b.y + b.s + 18 : b.y, key = str + fill + edge + size + maxW;
  let c = tags.get(key);
  if (!c) {
    if (tags.size > 80) tags.clear(); // languages changed many times
    c = document.createElement('canvas'); c.width = maxW + 16; c.height = size + 20; tags.set(key, c);
    const t = c.getContext('2d'); t.lineJoin = 'round'; t.direction = rtl() ? 'rtl' : 'ltr'; t.textAlign = 'center'; t.textBaseline = 'middle';
    let px = size; t.font = `bold ${px}px system-ui, 'Noto Sans', sans-serif`;
    while (px > 18 && t.measureText(str).width > maxW) { px -= 2; t.font = `bold ${px}px system-ui, 'Noto Sans', sans-serif`; }
    t.lineWidth = 7; t.strokeStyle = edge; t.strokeText(str, c.width / 2, c.height / 2); t.fillStyle = fill; t.fillText(str, c.width / 2, c.height / 2);
    c.half = Math.min(maxW, t.measureText(str).width) / 2 + 4; // half the drawn word with its outline
  }
  if (b.clamp) cx = Math.max(c.half + 24, Math.min(W - c.half - 24, cx)); // a label near the screen's edge slides in, never cut (24 px margin)
  g.drawImage(c, Math.round(cx - c.width / 2), Math.round(y - c.height / 2));
  rec('label', str, cx - c.half, y - size / 2 - 4, cx + c.half, y + size / 2 + 4);
}
const popIn = (age) => (age < 0.35 ? 0.6 + 0.4 * ease(age / 0.35) + Math.sin(Math.min(1, age / 0.35) * Math.PI) * 0.12 : 1);

/** The command for the part being drawn, or "try again" just after a miss; praise once the level is done. */
function drawWords() {
  // while the share pill shows, the banner centres in the space left of it, so neither covers the other
  const pl = pill >= 0 && view === 'play' ? layoutPill().x - 8 : 0, bx = pl ? (24 + pl) / 2 : W / 2, bw = (m) => (pl ? Math.min(m, pl - 24 - 64) : m);
  const hud = tour(); if (hud === 'jar' || hud === 'town') return; // the spotlight's own line says what to do now; the hand would cover the command
  if (S.won < 0) {
    const key = S.gag ? 'miss_' + S.gag.kind : S.mood === 'sad' && S.sadFor > 0 ? 'miss' : S.dailyPic ? 'D_' + S.lv.prop : 'L' + (S.i % LEVELS.length + 1) + (S.k ? 'b' : '');
    if (said.key !== key) said = { key, t: S.t };
    banner(T(key), bx, WORDS_Y, 46, bw(560), key.startsWith('miss') ? CORAL : NAVY, popIn(S.t - said.t));
  } else if (S.daily && S.won > 1.5) banner(T('daily'), bx, WORDS_Y, 52, bw(560), CORAL, popIn(S.won - 1.5));
  else if (S.dailyPic && S.won > starsDone()) banner(T(S.newFriend ? 'rareFriend' : 'p' + S.stars), bx, WORDS_Y, 52, bw(520), ORANGE, popIn(S.won - starsDone()));
  else if (S.won > starsDone()) banner(T('p' + S.stars), bx, WORDS_Y, 52, bw(520), ORANGE, popIn(S.won - starsDone()));
}

// ---------- host calls that must never stop the game ----------
const buzz = (kind) => { try { if (lib.haptics && lib.haptics.play) lib.haptics.play(kind); } catch (e) { /* no vibration here */ } };
/** Write the save, but only after the player's own save has been read, so it can never overwrite it. */
const persist = () => { if (mode === 'play' && saveRead) Promise.resolve().then(() => lib.saveUserGameState(save)).catch(() => {}); };
/** The weekly board ranks players by every star they have earned; posted after each win and on each start, so a new week counts too. */
const postScore = () => { const n = Object.values(save.stars).reduce((a, b) => a + b, 0); if (mode === 'play' && saveRead && n > 0) Promise.resolve().then(() => lib.addPlayerScoreToLeaderboard(n)).catch(() => {}); };

// ---------- sound (synthesized; starts on the first touch) ----------
function beep(freq, len, type = 'sine', vol = 0.1, slide = 0) {
  if (!ac || save.muted || ac.state !== 'running') return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.linearRampToValueAtTime(Math.max(40, freq + slide), t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}
let scratchBuffer = null;
function startAudio() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { ac = new AC(); scratchBuffer = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const samples = scratchBuffer.getChannelData(0); for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1; }
  }
  if (ac && ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {});
}
/** A tiny filtered-noise crayon rasp, synthesized once the player has touched the game. */
function crayonScratch() {
  if (!ac || !scratchBuffer || save.muted || ac.state !== 'running') return;
  const t = ac.currentTime, src = ac.createBufferSource(), filter = ac.createBiquadFilter(), gain = ac.createGain();
  src.buffer = scratchBuffer; filter.type = 'lowpass'; filter.frequency.setValueAtTime(1500, t);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(0.014, t + 0.006); gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
  src.connect(filter).connect(gain).connect(ac.destination); src.start(t, Math.random() * 0.8, 0.055); src.stop(t + 0.06);
}
/** A note sequence; pending notes are dropped when the level or the screen changes. */
function tune(notes, gap, len, vol) { notes.forEach((f, i) => timers.push(setTimeout(() => beep(f, len, 'triangle', vol), i * gap))); }
function hush() { for (const t of timers) clearTimeout(t); timers = []; }

// ---------- level ----------
/** State of one scene: the level being played, or a card on the wall. */
function scene(lv, i) {
  const s = {
    i, lv, t: 0, won: -1, mood: 'wait', look: null, pen: null, liftAt: 0, morph: null, misses: 0, k: 0, partMisses: 0, quality: 0,
    lines: [], done: [], // the player's line for each part, and the scene time it was drawn
    faded: null, sadFor: 0, assisted: false, stars: 0, starsShown: 0, freeze: 0, cue: 0, did: {}, quiet: false, idle: 0, dotPop: 0, daily: 0,
    get stroke() { return s.lines[0] || null; },
    once(key, fn) { if (!s.did[key]) { s.did[key] = true; fn(); } },
    burst(x, y, n) { if (!s.quiet) confetti(x, y, n); },
    art(n) { return save.art[n] || null; },
    age(k) { return s.done[k] != null ? s.t - s.done[k] : 99; },
    part(ctx, width, color, k = 0) {
      const line = s.lines[k]; if (!line) return;
      const age = s.done[k] != null ? s.t - s.done[k] : s.won, pop = age < 0.3 ? 1 + Math.sin(age / 0.3 * Math.PI) * 0.25 : 1, c = age < 0.15 ? PEN : color;
      const shine = s.won >= 0 ? 1 - s.won / cfg.lineGlowSeconds : 0; // the win lights the lines for a moment, then they settle into the picture with no halo
      const glow = shine > 0 && colourPass() && !lv.ownGlow; // a level that lights its own lines skips the costly blur
      if (glow) { ctx.save(); ctx.shadowColor = `rgba(255,46,147,${(0.42 * shine).toFixed(3)})`; ctx.shadowBlur = 14; }
      if (partsOf(lv)[k].closed) shape(ctx, line, c); else stick(ctx, line, width * pop, c);
      if (glow) ctx.restore();
      if (colourPass() && quality < 2 && !lv.ownGlow && !partsOf(lv)[k].closed) { ctx.save(); ctx.globalAlpha = 0.4; ctx.translate(0, -width * 0.18); stick(ctx, line, width * 0.25, WHITE); ctx.restore(); }
    },
  };
  return s;
}

/** A level's parts in drawing order; a one-part level lists its own target. */
const partsOf = (lv) => lv.parts || [{ target: lv.target, closed: lv.closed }];
/** Where part k of level n is kept in the save: the level number for the first part, "n.k" after it. */
const artKey = (n, k) => (k ? n + '.' + k : String(n));
const chapterOf = (i) => Math.floor((i % LEVELS.length) / CHAPTER);
const drawnAll = (n) => partsOf(LEVELS[n]).every((_, k) => save.art[artKey(n, k)]);
const chapterDrawn = (c) => { for (let n = c * CHAPTER; n < (c + 1) * CHAPTER; n++) if (!drawnAll(n)) return false; return true; };

/** Make part k the one being drawn. */
function setPart(k) {
  const p = partsOf(S.lv)[k];
  S.k = k; S.partMisses = 0; target = resample(p.target, STEP); targetLen = pathLen(target); closed = !!p.closed;
}

/** Start level i: build its hidden path and its back layer. */
let backVer = 0;
function newLevel(i, daily = null) {
  const lv = daily ? DAILY[daily.pic] : LEVELS[i % LEVELS.length]; backVer++;
  hush(); view = 'play'; wall = null; gift = null; book = null; press = null; pointerDown = false; nudge = -1;
  S = scene(lv, i); S.flip = !daily && Math.floor(i / LEVELS.length) % 2 === 1; S.dailyPic = daily; S.friend = town.friend; setPart(0); // the picture of the day is its own picture; S.friend draws its rare friend // ay round
  bits = [];
  back = back || document.createElement('canvas'); back.width = W; back.height = H;
  const b = back.getContext('2d'); b.fillStyle = lv.bg; b.fillRect(0, 0, W, H); if (S.flip) { b.translate(W, 0); b.scale(-1, 1); } lv.back(b);
}

/** Every other round shows the scenes mirrored, so a second pass through the chapters is a fresh picture.
 *  The level's own drawing, its hidden path and the stored lines stay in the level's frame; only the
 *  finger, the confetti and the words are in the screen's frame. */
const mirror = (p) => p.map((q) => [W - q[0], q[1]]);
const toLevel = (p) => (S.flip ? mirror(p) : p);

const easy = () => S.i % LEVELS.length < cfg.easyLevels; // a later round starts gently again too

// ---------- the wall: every picture the player finished, alive, with the player's own lines ----------
const cardAt = (n) => ({ x: 48 + (n % 2) * 336, y: 170 + Math.floor(n / 2) * 360 });

/** A card in its white frame with its shadow, at the origin. */
function frameCard(ctx, c, won) {
  box(ctx, -12, 0, CARD.w + 24, CARD.h + 24, 34, 'rgba(31,42,107,0.25)');
  box(ctx, -12, -12, CARD.w + 24, CARD.h + 24, 34, c.s.i % LEVELS.length === save.gold ? SUNNY : WHITE); // today's picture wears gold
  ctx.save(); box(ctx, 0, 0, CARD.w, CARD.h, 24, c.s.lv.bg); ctx.clip(); cardScene(ctx, c, won); ctx.restore(); // the rounded card is the current path, so it can clip
}

/** Draw one card's scene into ctx at card scale; won is the payoff time to show. */
function cardScene(ctx, c, won) {
  const s = c.s; s.won = won; s.t = wall.t; s.done = s.lines.map(() => s.t - won); // on a card every part was drawn as the replay starts
  ctx.drawImage(cardBacks[s.i % LEVELS.length], 0, -CARD.top * CARD.k);
  if (!s.lines.length) { ctx.fillStyle = 'rgba(31,42,107,0.45)'; ctx.fillRect(0, 0, CARD.w, CARD.h); return; }
  ctx.save(); ctx.scale(CARD.k, CARD.k); ctx.translate(0, -CARD.top); const was = borderScale(CARD.border);
  s.lv.live(ctx, s);
  borderScale(was); ctx.restore();
}

/** Level n's background at card scale; backgrounds never change, so each is drawn once per game. */
function cardBack(n) {
  if (!cardBacks[n]) {
    const lv = LEVELS[n], c = cardBacks[n] = document.createElement('canvas'); c.width = Math.round(W * CARD.k); c.height = Math.round(H * CARD.k);
    const b = c.getContext('2d'); b.scale(CARD.k, CARD.k); b.fillStyle = lv.bg; b.fillRect(0, 0, W, H); lv.back(b);
  }
  return cardBacks[n];
}

/** The wall of chapter c. next is the level the arrow leads to; opens is true when it leads into a new chapter. */
function openWall(c = 0, next = 0, opens = false) {
  if (mode === 'play') (save.ftue || (save.ftue = {})).wall = true; // the player has seen the wall
  hush(); view = 'wall'; bits = []; pointerDown = false; press = null; gift = null; book = null;
  if (!wallBack) { wallBack = document.createElement('canvas'); wallBack.width = W; wallBack.height = H; const b = wallBack.getContext('2d'); b.fillStyle = VIOLET; b.fillRect(0, 0, W, H); dots(b); }
  wall = { t: 0, rest: 0, c, next, opens, unlocked: opens ? -1 : 0, turn: -1, started: new Set(), cards: [], big: -1, bigAt: 0 }; // big: the card shown large to show it off
  cardBack(next % LEVELS.length);
  for (let j = 0; j < CHAPTER; j++) {
    const n = c * CHAPTER + j, lv = LEVELS[n]; cardBack(n);
    const s = scene(lv, n); s.quiet = true; s.mood = 'happy';
    if (drawnAll(n)) s.lines = partsOf(lv).map((_, k) => save.art[artKey(n, k)]);
    const img = cardImgs[j] = cardImgs[j] || document.createElement('canvas'); img.width = CARD.w + 2 * CARD.pad; img.height = CARD.h + 2 * CARD.pad;
    const card = { s, img, t0: -99, pop: 0 };
    // the finished picture in its tilted frame, drawn once: turning images every frame is what slows phones down
    const b = img.getContext('2d');
    b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, img.width, img.height);
    b.translate(img.width / 2, img.height / 2); b.rotate((j % 2 ? 1 : -1) * 0.025); b.translate(-CARD.w / 2, -CARD.h / 2);
    frameCard(b, card, cfg.cardRestSeconds);
    wall.cards.push(card);
  }
  tune([659, 784, 988, 1319], 110, 0.25, 0.09);
  unlock(); // the way on is never locked: Next works at once
}

/** Play card n's scene from the start. */
function playCard(n) { for (const o of wall.cards) o.t0 = -99; const c = wall.cards[n]; c.t0 = wall.t; c.pop = 1; wall.turn = n; wall.started.add(n); }

/** The lock on the way into the next chapter springs open. */
function unlock() { if (wall.unlocked < 0) { wall.unlocked = wall.t; const a = cardAt(CHAPTER); confetti(a.x + CARD.w / 2, a.y + CARD.h / 2, cfg.confetti); tune([784, 988, 1175, 1568], 90, 0.25, 0.1); buzz('success'); } }

function wallTap(p) {
  if (wall.big >= 0) { wall.big = -1; beep(660, 0.06, 'triangle'); return; } // any tap puts the big picture back
  const nx = cardAt(CHAPTER);
  if (Math.hypot(p[0] - nx.x - CARD.w / 2, p[1] - nx.y - CARD.h / 2) < 130) {
    beep(880, 0.1, 'triangle'); buzz('tap'); return leaveWall(); }
  wall.cards.forEach((c, n) => {
    const { x, y } = cardAt(n);
    if (!c.s.lines.length || p[0] < x || p[0] > x + CARD.w || p[1] < y || p[1] > y + CARD.h) return;
    playCard(n); buzz('success'); hush(); wall.big = n; wall.bigAt = wall.t; beep(1800, 0.05, 'square', 0.04); tune(c.s.lv.notes, 90, 0.2, 0.09); // a camera flash, then the picture plays large
  });
}

function updateWall(dt) {
  wall.t += dt; moveBits(dt);
  for (const c of wall.cards) c.pop = Math.max(0, c.pop - dt * 3);
  if (wall.big >= 0) { if (wall.t - wall.bigAt < cfg.cardRestSeconds + cfg.bigExtra) { wall.rest = 0; return; } wall.big = -1; }
  // at a chapter's end the way on opens within seconds and the game goes on by itself, so no one waits long with nothing to do
  if (wall.opens && cfg.wallSeconds && wall.t >= cfg.wallSeconds) return leaveWall();
  // every finished picture plays its scene at the same time, and again while the wall stays open (a slow phone keeps them still)
  if (quality < 2 && !wall.cards.some((c) => wall.t - c.t0 < cfg.cardRestSeconds)) wall.cards.forEach((c, n) => { if (c.s.lines.length) { c.t0 = wall.t; c.pop = 1; wall.started.add(n); } });
  // the game carries on by itself once the pictures have played twice (a slow phone's still wall waits a set time)
  if (wall.opens && !cfg.wallSeconds) return; // the open way on waits for the player's tap on Next
  wall.rest += dt;
  if (wall.rest > cfg.cardRestSeconds * 2 + (quality < 2 ? cfg.wallEndPause : 0)) leaveWall();
}

/** 0..1: how far the wall is through playing its pictures; 1 once the way on is open. */
function wallProgress() {
  if (wall.unlocked >= 0) return 1;
  const n = wall.cards.filter((c) => c.s.lines.length).length || 1, cur = wall.cards[wall.turn], left = cur ? Math.max(0, 1 - (wall.t - cur.t0) / cfg.cardRestSeconds) : 0;
  return Math.max(0, Math.min(1, (wall.started.size - left) / n));
}

/** The card the player tapped, large in the middle with its stars: a picture to show someone. */
let bigImg = null, bigFor = -1, handAt = null, liveImgs = [], liveTurn = 0; // liveImgs: each playing wall card's latest painting
function drawBig() {
  const c = wall.cards[wall.big], a = wall.t - wall.bigAt, from = cardAt(wall.big);
  if (quality >= 2) { // slow phone: the finished picture, drawn large once, then only copied
    if (!bigImg) { bigImg = document.createElement('canvas'); bigImg.width = Math.ceil((CARD.w + 2 * CARD.pad) * 2.1); bigImg.height = Math.ceil((CARD.h + 2 * CARD.pad) * 2.1); }
    if (bigFor !== wall.big) { const b = bigImg.getContext('2d'); b.setTransform(2.1, 0, 0, 2.1, 0, 0); b.clearRect(0, 0, bigImg.width, bigImg.height); b.drawImage(c.img, 0, 0); bigFor = wall.big; }
    g.globalAlpha = cfg.bigDim; g.fillStyle = VIOLET; g.fillRect(0, -OY, W, TH); g.globalAlpha = 1;
    g.drawImage(bigImg, Math.round(W / 2 - bigImg.width / 2), Math.round(590 - bigImg.height / 2));
    for (let j = 0; j < 3; j++) sticker(() => star(g, W / 2 + (j - 1) * 110, 1010, 44, j < (save.stars[c.s.i] || 0) ? ORANGE : '#D9CCFF', (j - 1) * 0.18));
    drawShareButton();
    return;
  }
  bigFor = -1;
  const grow = ease(a / 0.3);
  const k = 1 + grow * 1.1, cx = from.x + CARD.w / 2 + (W / 2 - from.x - CARD.w / 2) * grow, cy = from.y + CARD.h / 2 + (590 - from.y - CARD.h / 2) * grow;
  g.globalAlpha = cfg.bigDim * grow; g.fillStyle = VIOLET; g.fillRect(0, -OY, W, TH); g.globalAlpha = 1;
  g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-CARD.w / 2, -CARD.h / 2); frameCard(g, c, a); g.restore();
  for (let j = 0; j < 3; j++) sticker(() => star(g, W / 2 + (j - 1) * 110, 1010 + (1 - grow) * 200, 44, j < (save.stars[c.s.i] || 0) ? ORANGE : '#D9CCFF', (j - 1) * 0.18));
  if (a < 0.3) { g.globalAlpha = 0.85 * (1 - a / 0.3); g.fillStyle = WHITE; g.fillRect(0, -OY, W, TH); g.globalAlpha = 1; } // the flash
  drawShareButton();
}

function drawWall() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (OY) { g.fillStyle = VIOLET; g.fillRect(0, -OY, W, TH); dots(g, -OY, TH); } else g.drawImage(wallBack, 0, 0);
  // all the playing cards move together; to keep slow phones smooth only cfg.wallRepaints of them (on average; half on a slower phone) are
  // repainted each frame, in turn, and the others show their last painting (a card starting a play is always painted at once)
  const isLive = (c, n) => wall.t - c.t0 < cfg.cardRestSeconds && wall.big !== n; // the big copy plays instead
  wall.credit = (wall.credit || 0) + cfg.wallRepaints / (quality ? 2 : 1); let left = Math.floor(wall.credit), last = -1; wall.credit -= left; // a fraction carries over: 1.5 is three repaints every two frames
  for (let k = 0; k < wall.cards.length; k++) {
    const n = (liveTurn + k) % wall.cards.length, c = wall.cards[n];
    if (!isLive(c, n) || (left <= 0 && c.paintedFor === c.t0)) continue;
    if (!liveImgs[n]) { liveImgs[n] = document.createElement('canvas'); liveImgs[n].width = CARD.w + 2 * CARD.pad; liveImgs[n].height = CARD.h + 2 * CARD.pad; } // sized once: resizing a canvas every frame reallocates it
    const b = liveImgs[n].getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, liveImgs[n].width, liveImgs[n].height); b.translate(CARD.pad, CARD.pad); frameCard(b, c, wall.t - c.t0); c.paintedFor = c.t0; left--; last = n;
  }
  if (last >= 0) liveTurn = last + 1;
  wall.cards.forEach((c, n) => {
    const { x, y } = cardAt(n), live = isLive(c, n);
    if (live) g.drawImage(liveImgs[n], x - CARD.pad, Math.round(y - CARD.pad - 8 - c.pop * 10)); // a playing card stands up straight and lifts (a plain copy: scaling five cards a frame is slow on phones)
    else g.drawImage(c.img, x - CARD.pad, y - CARD.pad);
    if (c.s.lines.length) { // stars on a white tab along the bottom of the card
      box(g, x + CARD.w / 2 - 78, y + CARD.h - 52, 156, 44, 22, WHITE);
      for (let j = 0; j < 3; j++) star(g, x + CARD.w / 2 + (j - 1) * 46, y + CARD.h - 30, 16, j < (save.stars[c.s.i] || 0) ? ORANGE : '#D9CCFF');
    }
  });
  // the way on: a round window onto the next level with a big arrow, open from the start
  const nx = cardAt(CHAPTER), cx = nx.x + CARD.w / 2, cy = nx.y + CARD.h / 2, r = 104 + Math.sin(wall.t * 5) * 7, peek = cardBacks[wall.next % LEVELS.length];
  g.fillStyle = 'rgba(31,42,107,0.25)'; g.beginPath(); g.arc(cx, cy + 8, r + 10, 0, 7); g.fill();
  g.fillStyle = WHITE; g.beginPath(); g.arc(cx, cy, r + 10, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, r - 4, 0, 7); g.clip(); if (Math.floor(wall.next / LEVELS.length) % 2) { g.translate(2 * cx, 0); g.scale(-1, 1); } g.drawImage(peek, cx - peek.width / 2, cy - peek.height * 0.55); g.restore(); // a mirrored round peeks mirrored
  const locked = wall.unlocked < 0;
  if (!locked || !wall.opens) {
    g.fillStyle = WHITE; g.beginPath(); g.arc(cx, cy, 62, 0, 7); g.fill();
    g.fillStyle = MINT; g.beginPath(); g.moveTo(cx - 24, cy - 38); g.lineTo(cx + 40, cy); g.lineTo(cx - 24, cy + 38); g.closePath(); g.fill();
  }
  // a ring fills while the pictures play, so it is clear the game goes on by itself; the word says a tap goes on now
  g.lineWidth = 10; g.lineCap = 'round'; g.strokeStyle = SUNNY; g.beginPath(); g.arc(cx, cy, 134, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * wallProgress()); g.stroke();
  tag(T('next'), { x: cx, y: cy + 172 }, WHITE, NAVY, 36, 240);
  if (wall.opens && !locked && !cfg.wallSeconds) hand(cx + 56, cy + 30 + Math.abs(Math.sin(wall.t * 4)) * 18); // the way on waits for a tap: a hand taps it
  for (const b of bits) { g.globalAlpha = Math.min(1, b.life * 3); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.s, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  if (wall.big >= 0) drawBig();
  if (wall.big >= 0) return; // the big picture and its Share button own the top; the chapter line comes back when it closes
  if (wall.opens && wall.unlocked >= 0 && wall.next % LEVELS.length > 0) {
    const text = T('open').replace('{n}', chapterOf(wall.next) + 1);
    banner(text, W / 2, 84, 46, 600, VIOLET, popIn(wall.t - wall.unlocked));
  } else drawAlbum(W / 2, 84); // the long goal: pictures alive so far
}

// ---------- judging ----------
/** Share of points in a that lie within reach of path b. */
function near(a, b, reach) {
  let hit = 0;
  for (const p of a) { for (const q of b) if (Math.abs(p[0] - q[0]) <= reach && Math.abs(p[1] - q[1]) <= reach && dist(p, q) <= reach) { hit++; break; } }
  return a.length ? hit / a.length : 0;
}
const longEnough = (pen) => pathLen(pen) >= targetLen * cfg.minStrokeShare;
const tol = () => cfg.tolerance * (S.lenient || 1); // a near miss makes the next try a little kinder
const passes = (pen) => near(target, pen, tol()) >= cfg.passCoverage && near(pen, target, tol() * cfg.precisionReach) >= cfg.passPrecision;

/** Compare the finished stroke with the hidden path: win, miss, or (too short) a nudge. */
function judge() {
  const shown = resample(S.pen, STEP), pen = toLevel(shown); S.pen = null; S.liftAt = 0;
  if (!longEnough(pen)) { // a dab shows the way again; a short line wriggles off like a little worm
    S.mood = 'wait'; S.dotPop = 1; S.idle = 99;
    if (pathLen(pen) >= cfg.wormMin) return gag('worm', shown, pen);
    beep(660, 0.08, 'sine', 0.06); return;
  }
  if (passes(pen)) return win(pen, null);
  S.misses++; S.partMisses++;
  if (S.partMisses > (easy() ? cfg.assistAfterEasy : cfg.assistAfter)) { S.assisted = true; return win(target, pen); }
  const cov = near(target, pen, tol()), prec = near(pen, target, tol() * cfg.precisionReach);
  gag(pathLen(pen) > targetLen * 3 && prec < 0.3 ? 'sneeze' : cov < 0.3 ? 'eyes' : 'jelly', shown, pen);
}

/** A wrong line never fails: it becomes a short funny moment, then the hand shows the way.
 *  worm: too short, it wriggles off; eyes: in the wrong place, it waves and pops; sneeze: a scribble puffs into a
 *  sneezing cloud; jelly: close, it wobbles and melts into the outline, and the next try is a little kinder. */
function gag(kind, shown, pen) {
  const [cx, cy] = centroid(shown);
  S.gag = { kind, pts: shown, age: 0, c: [cx, cy], dir: cx < W / 2 ? -1 : 1, to: kind === 'jelly' ? resample(toLevel(target), Math.max(8, pathLen(target) / Math.max(1, shown.length - 1))) : null };
  S.faded = null; S.idle = 99; S.sadFor = 0.9; S.mood = kind === 'eyes' || kind === 'sneeze' ? 'happy' : 'wait'; // friends giggle, never frown
  if (kind === 'jelly') S.lenient = cfg.closeLenient;
  buzz('tap');
  if (kind === 'worm') [0, 160, 320].forEach((d) => timers.push(setTimeout(() => beep(900 + d, 0.05, 'square', 0.04, 400), d + 250)));
  else if (kind === 'eyes') { beep(700, 0.12, 'sine', 0.06, 300); timers.push(setTimeout(() => beep(1400, 0.06, 'triangle', 0.06), 950)); }
  else if (kind === 'sneeze') { beep(520, 0.08, 'sine', 0.05, 200); timers.push(setTimeout(() => beep(260, 0.25, 'sawtooth', 0.05, -160), 520)); }
  else beep(330, 0.35, 'sine', 0.06, 90);
}

/** Throw n pieces of confetti from (x, y). */
function confetti(x, y, n) {
  if (view === 'play' && S && S.flip) x = W - x; // the level's points are in its own frame
  n = Math.round(n * (quality ? 0.5 : 1));
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 250 + Math.random() * 520;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 380, g: 1500, c: CONFETTI[i % CONFETTI.length], s: 5 + Math.random() * 5, life: 1.1 + Math.random() * 0.7 });
  }
}

/** The line becomes the part. from is the player's own line when the game helped. After the last part the
 *  scene comes alive; after an earlier one the next part is shown. */
function win(pen, from) {
  let line = resample(chaikin(resample(pen, 14), 2), 10); // smooth, and few enough points to draw thick lines fast
  if (dist(line[0], target[0]) > dist(line[line.length - 1], target[0])) line = line.slice().reverse(); // payoffs run from the path's start
  if (S.morph) S.lines[S.morph.k] = S.morph.to; // a slide still under way finishes first
  const k = S.k, last = k === partsOf(S.lv).length - 1;
  S.lines[k] = line; S.done[k] = S.t; S.morph = null; S.mood = 'happy'; S.look = null; S.faded = null; S.freeze = 0.09; S.idle = 0;
  if (from && from.length > 1) { // the player's own line slides into place
    let f = resample(from, STEP); if (dist(f[0], line[0]) > dist(f[f.length - 1], line[0])) f = f.slice().reverse();
    S.morph = { k, from: line.map((_, i) => f[Math.round(i / Math.max(1, line.length - 1) * (f.length - 1))]), to: line };
    S.lines[k] = S.morph.from;
  }
  if (!last) { // one part done: a small cheer, then the next part's start dot pops and the hand shows it soon
    confetti(line[line.length - 1][0], line[line.length - 1][1], cfg.confetti / 3);
    tune(S.lv.notes.slice(0, 2), 90, 0.18, 0.09); buzz('tap');
    setPart(k + 1); S.sadFor = 0.9; S.dotPop = 1; S.idle = (easy() ? cfg.ghostIdleEasy : cfg.ghostIdle) - 1;
    return;
  }
  S.won = 0;
  S.stars = S.assisted ? 1 : S.misses === 0 ? 3 : 2;
  confetti(line[line.length - 1][0], line[line.length - 1][1], cfg.confetti);
  // sparkles rise off the whole line as it turns into the part
  if (!quality) for (const p of resample(toLevel(line), 24)) bits.push({ x: p[0], y: p[1], vx: (Math.random() - 0.5) * 120, vy: -120 - Math.random() * 160, g: -60, c: WHITE, s: 5, life: 0.5 + Math.random() * 0.5 });
  tune(S.lv.notes, 90, 0.22, 0.1);
  // A warm rising ta-da.
  tune([659, 784, 988, 1319], 95, 0.2, 0.045);
  swell(); // the before/after reveal: a soft riser that lands on a warm chord
  buzz('success');
  // keep the lines and the stars for the wall and for later scenes; help never replaces the player's own picture
  const n = S.i % LEVELS.length, daily = S.dailyPic;
  S.newFriend = daily ? !tw().rares.includes(daily.rare) : !drawnAll(n);
  if (daily) { tw().dd = today(); if (S.newFriend) tw().rares.push(daily.rare); }
  else save.stars[n] = Math.max(save.stars[n] || 0, S.stars);
  const mine = !daily && (!S.assisted || !drawnAll(n));
  // up to 90 points whatever the length, so a long line is kept whole
  if (mine) S.lines.forEach((l, j) => { const m = S.morph && S.morph.k === j ? S.morph.to : l; save.art[artKey(n, j)] = resample(m, Math.max(12, pathLen(m) / 89)).slice(0, 90).map((p) => [Math.round(p[0]), Math.round(p[1])]); });
  if (!daily) save.level = Math.max(save.level, S.i + 1);
  // every star is a paint drop that flies to the jar (twice over on the picture of the day)
  const paid = S.stars * (daily ? cfg.dailyPicDrops : 1); save.drops += paid; dropsSince += paid;
  for (let j = 0; j < paid; j++) flyers.push({ x: W / 2 + ((j % 3) - 1) * 112, y: STARS_Y, t: -0.55 - j * 0.25 });
  // the first win of a new day brings a gift of extra drops; a clock turned back gives nothing
  // (the very first picture ever stays short: day 1 of the seven-day strip comes with the second one)
  const td = today();
  if (saveRead && td >= save.day && !daily) {
    const gift = save.day > 0 ? takeDaily(cfg.retain, rt(), td) : null;
    if (gift) { save.gold = n; S.daily = gift.drops; S.dailyDay = gift.day; save.drops += S.daily; dropsSince += S.daily; for (let j = 0; j < S.daily; j++) flyers.push({ x: W / 2 + (j - (S.daily - 1) / 2) * 56, y: STARS_Y - 20, t: -1.7 - j * 0.12 }); }
    save.day = td;
  }
  // little tasks count the picture, its stars and a perfect one; a finished task pays by itself
  countTask('pic', 1); countTask('star', S.stars); if (S.stars === 3) countTask('perfect', 1);
  persist(); if (!daily) postScore();
}

// ---------- input ----------
function point(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * TH - OY]; }
const onButton = (b, p) => Math.hypot(p[0] - b.x - b.s / 2, p[1] - b.y - b.s / 2) <= b.s / 2 + 8;

/** What a press at p would trigger, or null for drawing. */
function pressTarget(p) {
  if (view === 'town') return 'town';
  if (view === 'wall') return shareShown() && onButton(SHAREB, p) ? 'share' : 'wall';
  if (view === 'box') return 'box';
  if (view === 'hero') return 'hero';
  if (view === 'book') return 'book';
  if (!S.lines.length && tour() && tour() !== 'draw' && onButton(SKIPB, p)) return 'skipTour';
  if (shareShown() && (onButton(SHAREB, p) || onPill(p))) return 'share';
  if (townOpen() && onButton(WALLB, p)) return 'toTown';
  if (townBusy() && onButton(WALLB, p)) return 'townBusy';
  if (muteShown() && onButton(JAR, p)) return 'jar';
  if (muteShown() && onButton(MUTE, p)) return 'mute';
  if (S.won >= 0) return 'skip';
  return null;
}

/** Buttons act on release with little travel, so a swipe to the next game or a gripping thumb does nothing. */
function release(p) {
  const pr = press; press = null;
  if (pr && pr.what === 'town') { town.up(); if (dist(p, pr.p) <= cfg.tapTravel) town.tap(p); return; }
  if (!pr || dist(p, pr.p) > cfg.tapTravel) return;
  if (pr.what === 'share' && (onButton(SHAREB, p) || onPill(p))) return shareGame();
  if (pr.what === 'wall') return wallTap(p);
  if (pr.what === 'skipTour' && onButton(SKIPB, p)) { (save.ftue || (save.ftue = {})).skip = true; persist(); return; }
  if (pr.what === 'townBusy') { townPop = 0.001; beep(392, 0.08, 'triangle', 0.05); return; } // finish the picture first: a little wiggle, nothing is lost
  if (pr.what === 'toTown' && onButton(WALLB, p)) { beep(880, 0.1, 'triangle'); buzz('tap'); return openTown(() => { view = 'play'; S.idle = 0; }); }
  if (pr.what === 'jar' && onButton(JAR, p)) { if (!(save.ftue || {}).jar) { (save.ftue || (save.ftue = {})).jar = true; persist(); } return openBook(); }
  if (pr.what === 'hero') return heroTap();
  if (pr.what === 'box') return gift.open < 0 ? popBox() : gift.t - gift.open > cfg.skipAfter * 0.5 ? gift.then() : undefined;
  if (pr.what === 'book') {
    if (p[0] > LANGB.x && p[0] < LANGB.x + LANGB.w && p[1] > LANGB.y && p[1] < LANGB.y + LANGB.h) { const all = Object.keys(cfg.strings); lang = save.lang = all[(all.indexOf(lang) + 1) % all.length]; persist(); beep(760, 0.07); return; }
    if (onButton(BACK, p)) { beep(700, 0.08); view = 'play'; book = null; S.idle = 0; } return; }
  if (pr.what === 'mute' && onButton(MUTE, p)) { save.muted = !save.muted; muteTouched = true; beep(700, 0.08); persist(); return; }
  if (pr.what === 'skip' && S.won > cfg.skipAfter + (S.daily ? 1 : 0)) { S.won = 99; S.cue = (S.lv.cues || []).length; S.starsShown = S.stars; } // skip the sounds still to come too
}

function bindInput() {
  if (bound) return; bound = true;
  cv.addEventListener('pointerdown', (e) => {
    if (mode !== 'play') return;
    // Every new touch takes over: a finger whose lift never arrived (the app can swallow it) is lifted first,
    // so its line is judged, or waits to be carried on, as after a real lift.
    if (finger !== null) up({ pointerId: finger, type: 'pointerup' });
    if (press && press.what === 'town') town.up();
    finger = e.pointerId; fingerAt = performance.now(); press = null;
    e.preventDefault(); startAudio(); touched = true;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
    const p = point(e), what = pressTarget(p);
    // buttons act on the press, so a tap whose lift is lost still works; the town itself still pans and taps on the lift
    if (what === 'town' && town.onHud(p)) { town.tap(p); return; }
    if (what) { press = { what, p }; if (what === 'town') town.down(p); else release(p); return; }
    pointerDown = true; S.look = p; S.mood = 'draw'; S.sadFor = 0; S.idle = 0;
    // a finger that lifts and comes back near the end of the line carries on with it
    if (S.pen && S.liftAt && dist(p, S.pen[S.pen.length - 1]) <= cfg.liftReach) S.liftAt = 0;
    else { S.pen = [p]; S.faded = null; S.gag = null; S.liftAt = 0; }
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger) return;
    fingerAt = performance.now();
    if (press && press.what === 'town') return town.move(point(e));
    if (!pointerDown || !S.pen) return;
    const p = point(e); p[0] = Math.max(0, Math.min(W, p[0])); p[1] = Math.max(-OY, Math.min(H + OY, p[1]));
    S.look = p;
    if (S.pen.length < 600 && dist(p, S.pen[S.pen.length - 1]) >= 4) {
      S.pen.push(p);
      // A soft crayon rasp follows the moving line; the existing mute button silences it.
      if (S.t - lastTick > 0.075) { lastTick = S.t; crayonScratch(); }
    }
  });
  const up = (e) => {
    if (e.pointerId !== finger || mode !== 'play') return;
    finger = null;
    if (e.type === 'pointerup') startAudio(); // phones count the lift, not the press, as the gesture that may start sound
    if (press) return release(point(e));
    if (!pointerDown) return;
    pointerDown = false;
    if (!S.pen) return;
    // a line that already fits is judged at once; anything else waits a moment in case the finger comes back
    const pen = toLevel(resample(S.pen, STEP));
    if (e.type === 'pointerup' && longEnough(pen) && passes(pen)) judge(); else S.liftAt = performance.now();
  };
  const cancel = (e) => { if (e.pointerId !== finger) return; if (view === 'town') town.up(); press = null; up(e); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', cancel); cv.addEventListener('lostpointercapture', cancel);
  addEventListener('blur', () => { if (finger === null) return; if (view === 'town') town.up(); press = null; finger = null; if (pointerDown) { pointerDown = false; if (S.pen) S.liftAt = performance.now(); } });
  document.addEventListener('visibilitychange', () => { if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); });
}

// ---------- frame ----------
/** The sound button shows once the first level is behind the player. */
/** The jar shows once the first level is behind the player, and while drops fly to it. */
const jarShown_ = () => mode === 'play' && view === 'play' && (S.i > 0 || save.level > 0 || flyers.length > 0);
const muteShown = () => mode === 'play' && view === 'play' && (S.i > 0 || (save.level > 0 && S.won < 0)); // not popping in mid-celebration on level 1

/** The newest chapter, up to the current one, whose pictures are all drawn; -1 when there is none yet. */
function wallChapter() { for (let c = chapterOf(S.i); c >= 0; c--) if (chapterDrawn(c)) return c; return -1; }

/** The wall button shows once a whole chapter is drawn. */

// ---------- My Town and the picture of the day ----------
/** The town part of the save: friends already greeted ('n3' a picture's friend, 'r2' a rare one), buildings raised,
 *  rare friends owned, and the last day the picture of the day was fixed. */
const tw = () => save.town || (save.town = { seen: [], blds: 0, rares: [], dd: 0 });
function mergeTown(o) {
  if (!o || typeof o !== 'object') return; const m = tw();
  if (Array.isArray(o.seen)) for (const k of o.seen) if (typeof k === 'string' && /^[nr]\d{1,3}$/.test(k) && !m.seen.includes(k)) m.seen.push(k);
  if (Number.isInteger(o.blds)) m.blds = Math.max(m.blds, Math.min(LEVELS.length / CHAPTER, Math.max(0, o.blds)));
  if (Array.isArray(o.rares)) for (const r of o.rares) if (Number.isInteger(r) && r >= 0 && r < RARES.length && !m.rares.includes(r)) m.rares.push(r);
  if (Number.isInteger(o.dd) && o.dd > m.dd && o.dd < 30000000) m.dd = o.dd;
}
/** The town button shows from the first friend on (also through a celebration, where the "+1" flies to it), and stays
 *  in its place mid-picture, dimmed, so the HUD row never opens a hole. */
const townShown = () => mode === 'play' && view === 'play' && save.level > 0 && !S.dailyPic;
/** Mid-picture (a part already drawn) the button waits: a tap on it only wiggles it, never draws there. */
const townBusy = () => townShown() && S.won < 0 && S.lines.length > 0;
/** ...and opens only between pictures: leaving mid-picture would lose a drawn part. */
const townOpen = () => townShown() && S.won < 0 && !S.lines.length;
/** 'open' when today's picture of the day waits, 'done' once fixed today, null before chapter 2 is finished. */
const dailyState = () => (chapterDrawn(cfg.dailyFromChapter) ? (tw().dd >= today() ? 'done' : 'open') : null);

/** Opens My Town; then runs when the player leaves it. New friends hop in, a finished chapter's building rises. */
function openTown(then) {
  hush(); view = 'town'; bits = []; flyers = []; pointerDown = false; press = null; gift = null; book = null; townThen = then;
  (save.ftue || (save.ftue = {})).town = true;
  const chapters = Math.min(LEVELS.length / CHAPTER, chapterOf(Math.min(save.level, LEVELS.length - 1)) + 1);
  const drawn = LEVELS.map((_, n) => drawnAll(n)), done = Array.from({ length: chapters }, (_, c) => chapterDrawn(c));
  const L = town.layout(drawn, chapters, done, tw().rares), m = tw(), key = (it) => (it.rare >= 0 ? 'r' + it.rare : 'n' + it.n);
  const built = done.filter(Boolean).length, raise = built > m.blds ? done.findIndex((d, c) => d && c >= m.blds) : -1;
  const isNew = (it) => it.type === 'res' && !m.seen.includes(key(it));
  town.open({ ...L, fresh: L.items.map(isNew), raise, daily: dailyState(), wallOpen: wallChapter() >= 0, hour: new Date().getHours() });
  for (const it of L.items) if (it.type === 'res' && !m.seen.includes(key(it))) m.seen.push(key(it));
  m.blds = Math.max(m.blds, built); persist();
}
let townThen = null;
/** The wall leads on through the town when a finished chapter's building has not risen yet. */
function leaveWall() {
  const next = wall.next, built = Array.from({ length: LEVELS.length / CHAPTER }, (_, c) => chapterDrawn(c)).filter(Boolean).length;
  const go = next === LEVELS.length && !(save.ftue || {}).hero ? () => openHero(() => newLevel(next)) : () => newLevel(next); // the last picture: the Town Hero medal and the credits, once
  if (built > tw().blds) return openTown(go);
  go();
}
/** Today's picture of the day: one of fourteen pictures, the same for everyone today, with its rare friend in trouble. */
function playDaily() {
  const d = town.dailyPick(today(), DAILY.length);
  newLevel(save.level, { rare: d, pic: d });
}
/** A gold frame round the whole screen says this picture is special; "Rare friend!" floats over the friend until the
 *  picture comes alive, kept inside the screen. Drawn in the stage's frame. */
function drawDailyPic() {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  if (S.won < 0 && S.at) tag(T('rareFriend'), { x: S.at[0], y: S.at[1] - 232, clamp: true }, ORANGE, WHITE, 28, 220);
  if (S.won > 0.9 && S.obj) { const k = Math.min(1, (S.won - 0.9) / 0.25); banner(T('R_' + S.lv.prop), Math.max(190, Math.min(W - 190, S.obj[0])), S.obj[1], 34, 240, MINT, 0.6 + 0.4 * k); } // a pill on the grass says what the drawing became, clear of the result card and inside the screen
  g.lineWidth = 14; g.strokeStyle = SUNNY; g.strokeRect(7, 7 - OY, W - 14, TH - 14); g.lineWidth = 4; g.strokeStyle = WHITE; g.strokeRect(18, 18 - OY, W - 36, TH - 36);
  g.restore();
}

/** The My Town button: a little house with Patch at the door. It bounces when a "+1" lands; a gold dot says today's
 *  picture waits. */
let townPop = 0;
function drawTownButton() {
  if (!townShown() && tour() !== 'town') return;
  const b = WALLB, cx = b.x + b.s / 2, cy = b.y + b.s / 2, k = 1 + Math.sin(Math.min(1, townPop) * Math.PI) * 0.18;
  g.save(); g.translate(cx, b.y + b.s); g.scale(k, k); g.translate(-cx, -b.y - b.s); // the pop grows up from the disc's foot, so it never covers its word
  if (townBusy()) g.globalAlpha = 0.5;
  disc(b);
  box(g, b.x + 22, b.y + 44, 52, 34, 6, SUNNY);
  g.fillStyle = CORAL; g.beginPath(); g.moveTo(b.x + 14, b.y + 48); g.lineTo(cx, b.y + 18); g.lineTo(b.x + 82, b.y + 48); g.closePath(); g.fill();
  g.fillStyle = '#F2D4A8'; g.beginPath(); g.arc(cx, b.y + 64, 12, 0, 7); g.fill(); // Patch looks out of the door
  g.fillStyle = '#A86A3D'; g.beginPath(); g.ellipse(cx - 11, b.y + 62, 5, 9, 0.4, 0, 7); g.fill(); g.fillStyle = SKY; g.beginPath(); g.ellipse(cx + 11, b.y + 62, 5, 9, -0.4, 0, 7); g.fill();
  g.fillStyle = NAVY; g.beginPath(); g.arc(cx - 4, b.y + 62, 2, 0, 7); g.arc(cx + 4, b.y + 62, 2, 0, 7); g.fill();
  g.restore();
  // today's picture waits in the town: a small gold star on the corner (a plain dot read as a notification badge)
  if (dailyState() === 'open' && townShown() && !townBusy()) sticker(() => star(g, b.x + b.s - 8, b.y + 12 + Math.sin(S.t * 3) * 2, 17, SUNNY, 0.2));
  tag(T('town'), b);
}
/** After a win that brings a new friend, a "+1 My Town" pill flies from the picture to the town button; Patch cheers. */
function drawPlusOne() {
  if (view !== 'play' || S.won < 0 || !S.newFriend || S.dailyPic) return;
  const k = (S.won - cfg.plusOneAt) / 0.8; if (k < 0) return;
  if (k >= 1) { S.once('plus1', () => { townPop = 0.001; beep(1175, 0.08, 'triangle', 0.08); timers.push(setTimeout(() => beep(1568, 0.1, 'triangle', 0.07), 90)); buzz('tap'); }); return; }
  const e = ease(k), x0 = W / 2, y0 = ALBUM_Y + 96, x1 = WALLB.x + WALLB.s / 2, y1 = WALLB.y + WALLB.s / 2;
  banner(T('plus1'), x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - Math.sin(e * Math.PI) * 120, 30, 260, MINT, 1 - e * 0.5);
}

const celebrate = () => (S.i === 0 ? cfg.celebrateSeconds : cfg.celebrateLater) + (S.daily ? cfg.retain.dailySeconds : 0);
/** Today as a number (20261119), from the device calendar, so a new day starts at local midnight. */
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

/** After a celebration: a surprise box when the jar is full, then the next level, or the wall at a chapter's end. */
function finish() {
  if (S.dailyPic) { const back_ = () => newLevel(save.level); return saveRead && save.drops >= cfg.jarDrops && save.stickers.length < STICKERS.length ? openBox(() => openTown(back_)) : openTown(back_); }
  const next = S.i + 1, go = next % CHAPTER === 0 ? () => openWall(chapterOf(S.i), next, true) : () => newLevel(next);
  if (saveRead && save.drops >= cfg.jarDrops && save.stickers.length < STICKERS.length) openBox(go); else go();
}

// ---------- surprise box and sticker book ----------
/** A sticker the player does not have: from the first set not yet complete. */
function pickSticker() {
  const left = stickerChoices(save.stickers, STICKERS.length, SET);
  return left.length ? left[Math.floor(Math.random() * left.length)] : -1;
}
const setDone = (s0) => { for (let id = s0; id < s0 + SET; id++) if (!save.stickers.includes(id)) return false; return true; };

/** The box opens on a tap, or by itself after a moment; the sticker is saved as soon as the box appears. */
function openBox(then) {
  const id = pickSticker(); if (id < 0) return then();
  save.stickers.push(id); save.drops -= cfg.jarDrops; dropsSince -= cfg.jarDrops; jarShown = Math.min(cfg.jarDrops, save.drops); persist();
  hush(); view = 'box'; press = null; pointerDown = false; bits = []; flyers = [];
  gift = { t: 0, open: -1, id, then, full: setDone(id - id % SET) };
  tune([392, 494, 587], 120, 0.2, 0.08);
}

function updateBox(dt) {
  gift.t += dt; moveBits(dt);
  // 0 for either wait means the box waits for the player's tap: no stretch of watching with nothing to do
  if (cfg.boxAutoOpen && gift.open < 0 && gift.t > cfg.boxAutoOpen) popBox();
  if (cfg.boxShowSeconds && gift.open >= 0 && gift.t - gift.open > cfg.boxShowSeconds) gift.then();
}
function popBox() {
  if (gift.open >= 0) return;
  gift.open = gift.t; confetti(W / 2, 700, cfg.confetti); buzz('success');
  if (!(save.ftue || {}).box) { (save.ftue || (save.ftue = {})).box = true; persist(); } // the box step of the tutorial is done
  tune(gift.full ? [523, 659, 784, 1047, 1319, 1568] : [659, 784, 1047, 1319], 90, 0.25, 0.1);
}

function drawBox() {
  const a = gift.open < 0 ? 0 : gift.t - gift.open, cx = W / 2, cy = 760;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = VIOLET; g.fillRect(0, -OY, W, TH); dots(g, -OY, TH); // a full panel, bright and not see-through
  // rays behind the box, then the box: it wobbles, its lid flies off, the sticker rises out
  g.save(); g.translate(cx, cy - 120); g.rotate(gift.t * 0.6); g.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-60, -560); g.lineTo(60, -560); g.fill(); }
  g.restore();
  const wob = gift.open < 0 ? Math.sin(gift.t * 16) * 0.06 * (gift.t % 1 < 0.5 ? 1 : 0.3) : 0, sq = gift.open < 0 ? 1 + Math.sin(gift.t * 8) * 0.03 : 1;
  g.save(); g.translate(cx, cy + 140); g.rotate(wob); g.scale(1 / sq, sq);
  sticker(() => { box(g, -130, -200, 260, 200, 24, CORAL); box(g, -24, -200, 48, 200, 8, SUNNY); });
  const lid = ease(a / 0.4);
  g.translate(lid * 220, -lid * 380); g.rotate(lid * 1.4);
  sticker(() => { box(g, -150, -250, 300, 66, 20, CORAL); box(g, -24, -250, 48, 66, 8, SUNNY); blob(g, -40, -270, 40, 26, SUNNY, 0.4); blob(g, 40, -270, 40, 26, SUNNY, -0.4); });
  g.restore();
  if (gift.open >= 0) {
    const up = ease(a / 0.6), r = 120 * up * (1 + Math.max(0, 0.3 - Math.abs(a - 0.6)) * 0.8), y = cy - 40 - up * 260;
    g.fillStyle = STICKER_BG; g.beginPath(); g.arc(cx, y, r * 1.25, 0, 7); g.fill();
    STICKERS[gift.id](g, cx, y, r);
    // the set it belongs to: six slots, the new one glowing
    banner(T(gift.full ? 'setDone' : 'sticker'), W / 2, 214, 52, 520, gift.full ? ORANGE : VIOLET, popIn(a - 0.3));
    const s0 = gift.id - gift.id % SET;
    for (let j = 0; j < SET; j++) {
      const id = s0 + j, x = cx + (j - 2.5) * 104, yy = 1060, has = save.stickers.includes(id);
      if (gift.full) { g.fillStyle = SUNNY; g.beginPath(); g.arc(x, yy, 54, 0, 7); g.fill(); } // a finished set gets gold rings
      g.fillStyle = STICKER_BG; g.beginPath(); g.arc(x, yy, 46, 0, 7); g.fill();
      if (has) STICKERS[id](g, x, yy, id === gift.id ? 34 + Math.sin(a * 10) * 3 : 34); else { g.fillStyle = WHITE; g.beginPath(); g.arc(x, yy, 26, 0, 7); g.fill(); }
    }
    if (a > cfg.skipAfter * 0.5) { // once a tap goes on: a pulsing word and a hand say so
      banner(T('tap'), W / 2, 1196, 46, 320, CORAL, popIn(a - cfg.skipAfter * 0.5) * (1 + Math.sin(a * 6) * 0.06));
      hand(W / 2 + 150, 1170 + Math.abs(Math.sin(a * 4)) * 16);
    }
  } else { // the first box: a spotlight on it, one line saying what to do and a hand that taps it; later boxes keep the line and the hand
    if (!(save.ftue || {}).box) spot(cx, cy + 40, 230, cfg.spotDim * Math.min(1, gift.t / 0.4));
    banner(T('hintBox'), W / 2, 420, 46, 560, CORAL, popIn(gift.t));
    hand(cx + 40, cy - 20 + Math.abs(Math.sin(gift.t * 4)) * 20);
  }
  for (const b of bits) { g.globalAlpha = Math.min(1, b.life * 3); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.s, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}

/** Book: four panels of one set each, two by two; a panel holds three rows of two. */
const panelAt = (s) => { const n = Math.min(3, STICKERS.length / SET - Math.floor(s / 3) * 3), w = 212, gap = 20; return { x: (W - n * w - (n - 1) * gap) / 2 + (s % 3) * (w + gap), y: 212 + Math.floor(s / 3) * 436, w, h: 392 }; }; // rows of three, a short last row centred
const slotAt = (id) => { const p = panelAt(Math.floor(id / SET)), j = id % SET; return { x: p.x + p.w / 2 + (j % 2 ? 52 : -52), y: p.y + 88 + Math.floor(j / 2) * 112 }; };

function openBook() { hush(); S.pen = null; S.liftAt = 0; view = 'book'; press = null; pointerDown = false; book = { t: 0 }; beep(880, 0.1, 'triangle'); }

function drawBook() {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = SKY; g.fillRect(0, -OY, W, TH); dots(g, -OY, TH);
  for (let s0 = 0; s0 < STICKERS.length; s0 += SET) {
    const P = panelAt(s0 / SET), top = P.y, gold = setDone(s0);
    box(g, P.x, top + 10, P.w, P.h, 36, 'rgba(31,42,107,0.22)');
    if (gold) box(g, P.x - 8, top - 8, P.w + 16, P.h + 16, 42, ORANGE); // a finished set gets a gold frame
    box(g, P.x, top, P.w, P.h, 36, STICKER_BG);
    if (gold) for (const x of [P.x + 34, P.x + P.w - 34]) sticker(() => star(g, x, top + 18, 22, SUNNY, Math.sin(book.t * 3) * 0.3));
    for (let id = s0; id < s0 + SET; id++) {
      const { x, y } = slotAt(id);
      if (save.stickers.includes(id)) STICKERS[id](g, x, y + Math.sin(book.t * 3 + id) * 3, 32);
      else { g.fillStyle = WHITE; g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill(); g.fillStyle = STICKER_BG; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
    }
    let n = 0; for (let id = s0; id < s0 + SET; id++) if (save.stickers.includes(id)) n++;
    tag(s0 / SET < 4 ? T('set' + s0 / SET) : s0 / SET === 4 ? T('winterSet') : T('seaSet'), { x: P.x + P.w / 2, y: top + P.h - 22 }, NAVY, STICKER_BG, 26, P.w - 32); // each set says what it is
    box(g, P.x + P.w / 2 - 62, top - 26, 124, 52, 26, gold ? ORANGE : VIOLET); words(n + '/' + SET, P.x + P.w / 2, top + 2, 34, 110, WHITE); // numbers are not mirrored
  }
  // the language button: a globe and the language's own name
  const L = LANGB; box(g, L.x, L.y + 6, L.w, L.h, L.h / 2, 'rgba(31,42,107,0.22)'); box(g, L.x, L.y, L.w, L.h, L.h / 2, WHITE);
  const gx = rtl() ? L.x + L.w - 54 : L.x + 54, gy = L.y + L.h / 2;
  g.strokeStyle = SKY; g.lineWidth = 6; g.beginPath(); g.arc(gx, gy, 26, 0, 7); g.moveTo(gx - 26, gy); g.lineTo(gx + 26, gy); g.moveTo(gx, gy - 26); g.lineTo(gx, gy + 26); g.stroke();
  g.beginPath(); g.ellipse(gx, gy, 12, 26, 0, 0, 7); g.stroke();
  words(T('language'), L.x + L.w / 2 + (rtl() ? -30 : 30), gy - 24, 24, L.w - 130, VIOLET); // a small word says what the pill is
  words(T('name'), L.x + L.w / 2 + (rtl() ? -30 : 30), gy + 16, 36, L.w - 130, NAVY);
  disc(BACK); const { x, y, s } = BACK;
  g.fillStyle = MINT; g.beginPath(); g.moveTo(x + s / 2 + 24, y + 22); g.lineTo(x + s / 2 - 30, y + s / 2); g.lineTo(x + s / 2 + 24, y + s - 22); g.closePath(); g.fill();
  tag(T('back'), BACK);
}

function update(dt) {
  if (townPop > 0 && (townPop += dt * 2.5) > 1) townPop = 0;
  clock += dt; updateNudge(dt); updateMusic(dt); updateChips(dt);
  if (view === 'town') return town.update(dt);
  if (view === 'wall') return updateWall(dt);
  if (view === 'box') return updateBox(dt);
  if (view === 'hero') return updateHero(dt);
  if (view === 'book') { book.t += dt; return; }
  S.quality = quality;
  if (S.freeze > 0) { S.freeze -= dt; return; } // a short hold on the hit
  S.t += dt;
  if (!S.pen && S.won < 0) S.idle += dt;
  if (S.dotPop > 0) S.dotPop = Math.max(0, S.dotPop - dt * 2.5);
  if (S.pen && S.liftAt && performance.now() - S.liftAt > cfg.liftGraceMs) judge();
  // a finger whose lift never arrives (the Android app can lose every lift) sends no more moves: a line that already
  // fits and has stood still for a moment is judged as if lifted, so the picture never waits for a lift that will not come
  if (S.pen && pointerDown && !S.liftAt && finger !== null && fingerAt !== stillAt && performance.now() - fingerAt > cfg.stillJudgeMs) {
    stillAt = fingerAt; const pen = toLevel(resample(S.pen, STEP));
    if (longEnough(pen) && passes(pen)) { finger = null; pointerDown = false; judge(); }
  }
  if (S.sadFor > 0 && (S.sadFor -= dt) <= 0 && S.won < 0 && S.mood !== 'draw') S.mood = 'wait';
  if (S.morph) {
    const m = S.morph, k = ease(S.age(m.k) / cfg.morphSeconds);
    S.lines[m.k] = k >= 1 ? m.to : m.to.map((q, i) => [m.from[i][0] + (q[0] - m.from[i][0]) * k, m.from[i][1] + (q[1] - m.from[i][1]) * k]);
    if (k >= 1) S.morph = null;
  }
  if (S.faded && (S.faded.age += dt) > 0.45) S.faded = null;
  if (S.gag && (S.gag.age += dt) > cfg.gagSeconds) S.gag = null;
  if (S.won >= 0) {
    const sl = S.lv.slow, slowNow = sl != null && S.won >= sl && S.won < sl + cfg.slowSeconds;
    if (slowNow) S.once('ahh', () => tune([880, 1109, 1319], 0, cfg.slowSeconds * 2, 0.025)); // a soft choir chord over the slow moment
    S.won += dt * (slowNow ? cfg.slowRate : 1);
    const cues = S.lv.cues || [];
    while (S.cue < cues.length && S.won >= cues[S.cue][0]) { const c = cues[S.cue++]; beep(c[1], c[2], c[3], 0.07, c[4]); }
    while (S.starsShown < S.stars && S.won >= 0.5 + S.starsShown * 0.25) { beep(880 + S.starsShown * 220, 0.14, 'triangle', 0.09); buzz('tap'); S.starsShown++; }
    if (S.won > celebrate()) return finish();
  }
  moveBits(dt);
}

// ---------- the finale: Town Hero ----------
/** After the last picture: a gold medal, every friend in a rolling cast list, then play goes on. Shown once. */
function openHero(then) {
  (save.ftue || (save.ftue = {})).hero = true; persist();
  hush(); view = 'hero'; press = null; pointerDown = false; bits = []; flyers = [];
  hero = { t: 0, then, bursts: 0 };
  tune([523, 659, 784, 1047, 1319, 1568, 2093], 110, 0.28, 0.1); buzz('success');
}
const HERO_ROW = 250, HERO_COLS = 3, HERO_SPEED = 260, HERO_CAST = () => Math.ceil(LEVELS.length / HERO_COLS);
/** Seconds until the cast list has rolled past. */
const heroEnd = () => cfg.heroIntro + (HERO_CAST() * HERO_ROW + 520) / HERO_SPEED;
function updateHero(dt) {
  hero.t += dt; moveBits(dt);
  if (hero.bursts < 4 && hero.t > hero.bursts * 0.7) { confetti(W * (0.2 + 0.6 * ((hero.bursts * 0.37) % 1)), 360, cfg.confetti); hero.bursts++; } // a few bursts, not a flood
  if (hero.t > heroEnd() + cfg.heroHold) hero.then();
}
/** A tap rolls the list to its end; a tap at the end plays on. */
function heroTap() {
  if (hero.t < 1.2) return;
  if (hero.t < heroEnd()) { hero.t = heroEnd(); beep(880, 0.08, 'triangle'); return; }
  beep(880, 0.1, 'triangle'); hero.then();
}
function drawHero() {
  const t = hero.t, cx = W / 2;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = VIOLET; g.fillRect(0, -OY, W, TH); dots(g, -OY, TH);
  // rays behind the medal, the ribbon, then the gold medal with its star; it drops in and bounces
  const drop = popIn(t), my = 470;
  g.save(); g.translate(cx, my); g.rotate(t * 0.4); g.fillStyle = 'rgba(255,255,255,0.16)';
  for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, -620); g.lineTo(70, -620); g.fill(); }
  g.restore();
  g.save(); g.translate(cx, my); g.scale(drop, drop); g.rotate(Math.sin(t * 2) * 0.05);
  sticker(() => { shape(g, [[-80, -230], [-20, -230], [30, -90], [-30, -90]], CORAL); shape(g, [[80, -230], [20, -230], [-30, -90], [30, -90]], SKY); });
  sticker(() => { g.fillStyle = SUNNY; g.beginPath(); g.arc(0, 0, 130, 0, 7); g.fill(); });
  g.fillStyle = ORANGE; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.fill();
  star(g, 0, 0, 74, SUNNY, Math.sin(t * 1.5) * 0.2);
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(-50, -60, 30, 14, -0.6, 0, 7); g.fill(); // a shine
  g.restore();
  banner(T('townHero'), cx, 180, 60, 560, ORANGE, popIn(t - 0.3));
  words(T('heroLine').replace('{n}', LEVELS.length), cx, 690, 36, 640, WHITE);
  // the cast: every friend with its name, rolling up from under the medal
  const top = 760, bot = H + OY - 30, roll = Math.max(0, t - cfg.heroIntro) * HERO_SPEED, end = t >= heroEnd();
  g.save(); g.beginPath(); g.rect(0, top, W, bot - top); g.clip();
  const y0 = bot + 40 - Math.min(roll, HERO_CAST() * HERO_ROW + 520);
  for (let n = 0; n < LEVELS.length; n++) {
    const y = y0 + Math.floor(n / HERO_COLS) * HERO_ROW, x = cx + ((n % HERO_COLS) - 1) * 220;
    if (y < top - 40 || y > bot + HERO_ROW) continue;
    town.friend(g, RESIDENT_OF[n], x, y + 170, t + n * 0.4, 'happy', Math.sin(t * 3 + n) > 0.6 ? 0.6 : 0, 0.7);
    words(T('r' + n), x, y + 204, 28, 210, WHITE);
  }
  const ty = y0 + HERO_CAST() * HERO_ROW + 120;
  if (ty > top && ty < bot + 60) banner(T('thanks'), cx, ty, 48, 520, VIOLET, 1);
  g.restore();
  if (end) { banner(T('heroTap'), cx, bot - 150, 34, 560, MINT, popIn(t - heroEnd())); hand(cx + 20, bot - 70 + Math.abs(Math.sin(t * 4)) * 16); } // the hand taps just under the line, never over its words
  for (const b of bits) { g.globalAlpha = Math.min(1, b.life * 3); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.s, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
function moveBits(dt) {
  let k = 0;
  for (const b of bits) { b.life -= dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.life > 0 && b.y < H + 40) bits[k++] = b; }
  bits.length = k;
  // drops fly to the jar after their star pops; the jar fills as each lands
  k = 0;
  for (const f of flyers) { f.t += dt; if (f.t < 0.6) flyers[k++] = f; else { jarShown = Math.min(cfg.jarDrops, jarShown + 1); beep(1200 + jarShown * 90, 0.06, 'sine', 0.05); } }
  flyers.length = k;
}

/** A pointing hand with its fingertip on (x, y). */
function hand(x, y) {
  g.fillStyle = 'rgba(31,42,107,0.22)'; g.beginPath(); g.ellipse(x + 40, y + 96, 36, 30, 0, 0, 7); g.fill();
  sticker(() => { stick(g, [[x, y], [x + 18, y + 50]], 26, SKIN); blob(g, x + 34, y + 84, 36, 32, SKIN, 0.3); blob(g, x + 4, y + 82, 14, 20, SKIN, -0.4); });
}

/** Dashed outline of the missing part, the start dot, and the ghost hand that shows the gesture. */
function drawGuide() {
  if (S.won >= 0) return;
  const ghost = !S.pen && ((S.i === 0 && !touched) || S.idle > (easy() ? cfg.ghostIdleEasy : cfg.ghostIdle));
  let line = null, tip = null;
  if (ghost) {
    const k = (S.t % cfg.ghostFingerSeconds) / cfg.ghostFingerSeconds;
    line = upTo(target, Math.min(1, k * 1.25)); tip = line[line.length - 1];
    g.save(); g.globalAlpha = 0.55; stick(g, line, 16, PEN); g.restore();
  }
  { // every picture always shows its dashed path, so the player always knows what to draw and where
    g.save(); g.setLineDash([16, 20]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(target[0][0], target[0][1]); for (const p of target) g.lineTo(p[0], p[1]);
    g.globalAlpha = cfg.guideShadeAlpha; g.strokeStyle = NAVY; g.lineWidth = 18; g.stroke(); // the dark under-stroke keeps the white dashes visible on light skies
    g.globalAlpha = 0.9 + Math.sin(S.t * 5.2) * 0.1; g.strokeStyle = WHITE; g.lineWidth = 10; g.stroke();
    g.restore();
    const end = target[target.length - 1];
    if (!closed) { g.lineWidth = 6; g.strokeStyle = WHITE; g.beginPath(); g.arc(end[0], end[1], 16, 0, 7); g.stroke(); }
  }
  if (S.pen) return;
  const [sx, sy] = target[0], r = 34 + Math.sin(S.t * 6) * 4 + S.dotPop * 16, ring = (S.t % 1.2) / 1.2;
  g.save(); g.globalAlpha = 1 - ring; g.lineWidth = 6; g.strokeStyle = WHITE; g.beginPath(); g.arc(sx, sy, r + ring * 40, 0, 7); g.stroke(); g.restore();
  g.fillStyle = WHITE; g.beginPath(); g.arc(sx, sy, r + 8, 0, 7); g.fill();
  g.fillStyle = PEN; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill();
  if (ghost) { if (S.flip) handAt = [W - tip[0], tip[1]]; else hand(tip[0], tip[1]); } // drawn after the mirror, so it is never a left hand
}

/** Progress pips at the top: one per level, the current one larger. */
function drawPips() {
  if (S.dailyPic) return tag(T('potd'), { x: W / 2, y: JAR.y + JAR.s / 2 }, ORANGE, WHITE, 34, 260); // the picture of the day is not part of a chapter
  const n = CHAPTER, gap = 36, x0 = W / 2 - (n - 1) * gap / 2;
  for (let i = 0; i < n; i++) {
    const cur = i === S.i % n, done = i < S.i % n || (cur && S.won >= 0);
    g.beginPath(); g.arc(rtl() ? W - x0 - i * gap : x0 + i * gap, JAR.y + JAR.s / 2, cur ? 15 : 10, 0, 7);
    const dark = S.lv.dark; // a dark scene (the deep sea) gets light dots and ring, so they never sink into the navy
    g.fillStyle = done ? WHITE : dark ? 'rgba(255,255,255,0.4)' : 'rgba(31,42,107,0.22)'; g.fill(); // levels still to come: a soft navy that shows on every light sky
    if (cur) { g.lineWidth = 5; g.strokeStyle = dark ? WHITE : NAVY; g.stroke(); }
  }
  tag(T('picture') + ' ' + (S.i % n + 1) + '/' + n, { x: W / 2, y: JAR.y + JAR.s + 18 }, NAVY, WHITE, 26, 208); // the dots' word, on the row of the buttons' words
}

/** Seconds after the win when the last earned star has popped; the praise waits for it, so it always matches. */
const starsDone = () => 0.5 + Math.max(1, S.stars) * 0.25;

/** Pictures brought to life so far, out of all of them: the long goal, shown on every win and on the wall. */
const aliveCount = () => { let n = 0; for (let i = 0; i < LEVELS.length; i++) if (drawnAll(i)) n++; return n; };
/** A pill with a little framed picture and "n / total"; the number pops when it has just gone up. */
function drawAlbum(cx, cy, pop = 1) {
  const n = aliveCount(), str = n + ' / ' + LEVELS.length, name = T('pictures'), h = 64, d = rtl() ? -1 : 1, GAP = 14, ICON = 44, key = name + str;
  if (albumFor !== key) { // painted once per count and language, then copied: the wall has little time to spare on slow phones
    albumFor = key; albumImg = albumImg || document.createElement('canvas'); const was = g; g = albumImg.getContext('2d');
    g.font = `bold 32px system-ui, 'Noto Sans', sans-serif`; const wn = Math.min(150, g.measureText(name).width), ws = g.measureText(str).width;
    const total = ICON + GAP + wn + GAP + ws, w = total + 48; // the pill fits its picture, word and count, centred as one group
    albumImg.width = Math.ceil(w) + 8; albumImg.height = h + 16; g.translate(albumImg.width / 2, h / 2 + 4);
    box(g, -w / 2, -h / 2 + 5, w, h, h / 2, 'rgba(31,42,107,0.22)');
    box(g, -w / 2, -h / 2, w, h, h / 2, WHITE);
    const ix = d * (-total / 2 + ICON / 2); // the little picture sits at the start of the line: left, or right in Arabic
    box(g, ix - 22, -18, 44, 36, 8, VIOLET);
    g.fillStyle = SUNNY; g.beginPath(); g.arc(ix + 8, -7, 6, 0, 7); g.fill();
    g.fillStyle = MINT; g.beginPath(); g.moveTo(ix - 18, 16); g.lineTo(ix - 4, 0); g.lineTo(ix + 10, 16); g.closePath(); g.fill();
    words(name, d * (-total / 2 + ICON + GAP + wn / 2), 2, 32, wn + 2, NAVY); words(str, d * (total / 2 - ws / 2), 2, 32, ws + 2, NAVY); // numbers are not mirrored
    g = was;
  }
  const w = albumImg.width * pop, hh = albumImg.height * pop;
  g.drawImage(albumImg, cx - w / 2, cy - (h / 2 + 4) * pop, w, hh);
}
let albumImg = null, albumFor = '';
/** On a win: the album count slides in under the stars once they have popped. */
function drawAlbumOnWin() {
  const t = S.won - starsDone() - 0.2; if (t < 0) return;
  drawAlbum(W / 2, ALBUM_Y, popIn(t));
}

/** Up to three stars, popping in one by one. */
function drawStars() {
  if (S.won < 0.5) return;
  for (let i = 0; i < 3; i++) {
    const age = S.won - 0.5 - i * 0.25, got = i < S.stars;
    if (got && age < 0) continue;
    const pop = got ? 1 + Math.max(0, 1 - age / 0.25) * 0.6 : 1, x = W / 2 + (i - 1) * 112, y = STARS_Y - (i === 1 ? 18 : 0);
    g.save(); g.globalAlpha = got ? 1 : 0.35;
    sticker(() => star(g, x, y, 44 * pop, got ? ORANGE : WHITE, (i - 1) * 0.18));
    g.restore();
  }
}

/** A round white button with its shadow. */
function disc(b) {
  rec('button', '', b.x, b.y, b.x + b.s, b.y + b.s);
  g.fillStyle = 'rgba(31,42,107,0.22)'; g.beginPath(); g.arc(b.x + b.s / 2, b.y + b.s / 2 + 5, b.s / 2, 0, 7); g.fill();
  g.fillStyle = WHITE; g.beginPath(); g.arc(b.x + b.s / 2, b.y + b.s / 2, b.s / 2, 0, 7); g.fill();
}

/** Sound button: a speaker, struck through when muted. */
function drawMute() {
  if (!muteShown()) return;
  const { x, y } = MUTE; disc(MUTE);
  g.fillStyle = NAVY; g.beginPath();
  g.moveTo(x + 26, y + 40); g.lineTo(x + 40, y + 40); g.lineTo(x + 56, y + 26); g.lineTo(x + 56, y + 70); g.lineTo(x + 40, y + 56); g.lineTo(x + 26, y + 56); g.closePath(); g.fill();
  g.strokeStyle = save.muted ? CORAL : NAVY; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
  if (save.muted) { g.moveTo(x + 24, y + 24); g.lineTo(x + 72, y + 72); } else g.arc(x + 56, y + 48, 16, -0.9, 0.9);
  g.stroke(); tag(T('sound'), MUTE);
}

/** Button to the wall: a little framed picture. */
function pictureIcon(b) {
  const { x, y } = b;
  box(g, x + 24, y + 28, 48, 40, 8, VIOLET);
  g.fillStyle = SUNNY; g.beginPath(); g.arc(x + 58, y + 42, 7, 0, 7); g.fill();
  g.fillStyle = MINT; g.beginPath(); g.moveTo(x + 28, y + 64); g.lineTo(x + 44, y + 46); g.lineTo(x + 60, y + 64); g.closePath(); g.fill();
}

/** The share button shows wherever the jar does, from the first win on, and on a picture opened big on the wall. */
const shareShown = () => mode === 'play' && ((view === 'play' && (muteShown() || S.won >= 0)) || (view === 'wall' && wall.big >= 0));
let nudge = -1, nudgedS = null, shared = false, pill = -1, pillS = null; // pill: seconds the "show a friend" pill has shown, -1 while hidden // the share button's nod as a picture comes alive (seconds since it began); stops once the player shares
/** Round share button: three linked dots. It nods with a ring and a heart each time a picture comes alive. */
function drawShareButton() {
  if (!shareShown()) return;
  const b = SHAREB, cx = b.x + b.s / 2, cy = b.y + b.s / 2, won = view === 'play' ? S.won : -1;
  let k = won >= 0 && won < 0.45 ? 1 + Math.sin(won / 0.45 * Math.PI) * 0.08 : 1;
  if (nudge >= 0) k *= 1 + Math.max(0, Math.sin(nudge * 7)) * 0.1 * Math.max(0, 1 - nudge / cfg.shareNudgeSeconds);
  g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy);
  if (nudge >= 0) { g.globalAlpha = Math.max(0, 1 - nudge / cfg.shareNudgeSeconds); g.lineWidth = 8; g.strokeStyle = ORANGE; g.beginPath(); g.arc(cx, cy, b.s / 2 + 6 + (nudge * 30) % 18, 0, 7); g.stroke(); g.globalAlpha = 1; }
  disc(b);
  g.strokeStyle = VIOLET; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 14, cy + 4); g.lineTo(cx + 12, cy - 12); g.moveTo(cx - 14, cy + 4); g.lineTo(cx + 12, cy + 18); g.stroke();
  for (const [x, y] of [[cx - 16, cy + 4], [cx + 14, cy - 14], [cx + 14, cy + 20]]) { g.fillStyle = SKY; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); }
  if (nudge >= 0) { const p = Math.min(1, nudge / 0.25); g.save(); g.translate(b.x + 10, b.y + 14); g.scale(p, p); sticker(() => heart(g, 0, 0, 16, CORAL)); g.restore(); }
  tag(T('share'), b);
  g.restore();
}
/** Advance the share nod; it starts as each picture comes alive, from the third level on, until the player has shared once this session. */
function updateNudge(dt) {
  if (nudge >= 0 && (nudge += dt) > cfg.shareNudgeSeconds) nudge = -1;
  if (pill >= 0 && ((pill += dt), view !== 'play' || pillS !== S)) pill = -1; // it stays until the level is left
  if (!shared && nudgedS !== S && view === 'play' && S.won > cfg.shareNudgeAt && S.i >= cfg.shareNudgeFromLevel) {
    nudgedS = S; nudge = 0;
    if (S.i === cfg.shareNudgeFromLevel || S.i % CHAPTER === CHAPTER - 1) { pill = 0; pillS = S; } // the first nod and each chapter's finale also say it in words
  }
}
/** The "show a friend" pill: under the share button's word, right on the 24 px margin, its arrow pointing up at
 *  share. It fits its words on one line (two only when a language needs it) and never covers another HUD element:
 *  while it shows, the praise banner centres in the space left of it. */
const PILL = { right: W - 24, y: 212, h: 64, pad: 24, size: 26, min: 160, max: 300 };
let pillBox = null; // { x, w, lines, px } of the pill as last laid out
function layoutPill() {
  const str = T('showFriend'); g.font = `bold ${PILL.size}px system-ui, 'Noto Sans', sans-serif`;
  const inner = PILL.max - 2 * PILL.pad; let px = PILL.size, lines = [str];
  while (px > 20 && g.measureText(str).width > inner) { px -= 2; g.font = `bold ${px}px system-ui, 'Noto Sans', sans-serif`; }
  if (g.measureText(str).width > inner) { const sp = str.lastIndexOf(' ', Math.ceil(str.length / 2) + 2); if (sp > 0) lines = [str.slice(0, sp), str.slice(sp + 1)]; }
  const tw = Math.max(...lines.map((l) => g.measureText(l).width)), w = Math.max(PILL.min, Math.min(PILL.max, Math.ceil(tw) + 2 * PILL.pad));
  return (pillBox = { x: PILL.right - w, w, lines, px, h: lines.length > 1 ? PILL.h + 24 : PILL.h });
}
const onPill = (p) => pill >= 0 && pillBox && p[0] > pillBox.x && p[0] < pillBox.x + pillBox.w && p[1] > PILL.y - 8 && p[1] < PILL.y + pillBox.h;
function drawSharePill() {
  const { x, w, lines, px, h } = layoutPill(), y = PILL.y, cx = x + w / 2, ax = SHAREB.x + SHAREB.s / 2;
  const pop = popIn(pill);
  g.save(); g.translate(ax, y); g.scale(pop, pop); g.translate(-ax, -y);
  box(g, x, y + 6, w, h, Math.min(h, 64) / 2, 'rgba(31,42,107,0.22)');
  g.fillStyle = CORAL; g.beginPath(); g.moveTo(ax - 14, y + 2); g.lineTo(ax, y - 12); g.lineTo(ax + 14, y + 2); g.fill(); // the arrow points up at share
  box(g, x, y, w, h, Math.min(h, 64) / 2, CORAL); box(g, x + 5, y + 5, w - 10, h - 10, Math.min(h, 64) / 2 - 5, WHITE);
  lines.forEach((l, i) => words(l, cx, y + h / 2 + (i - (lines.length - 1) / 2) * (px + 4) + 1, px, w - 2 * PILL.pad + 4, NAVY));
  g.restore();
}
let sharePending = false;
/** One-tap share of the game; the text counts the player's living pictures, the host's card shows the game's current picture. */
function shareGame() {
  if (sharePending || !lib.share) return;
  sharePending = true; nudge = -1; pill = -1; shared = true; setTimeout(() => { sharePending = false; }, 3000); // never a dead button if the sheet never answers
  beep(880, 0.08, 'triangle'); buzz('tap');
  const alive = LEVELS.filter((_, n) => drawnAll(n)).length;
  Promise.resolve().then(() => lib.share({ title: 'Fix It Doodle: Pet Rescue', text: alive >= 2 ? T('shareCount').replace('{n}', alive) : T('shareText') })).catch(() => {}).finally(() => { sharePending = false; });
}

let bgVeiled = false;
function draw() {
  if (window.__rects) window.__rects.length = 0;
  // the screen's side margins (a blurred copy of the scene) fade with the picture until it comes alive
  const veiled = view === 'play' && S.won < 0;
  if (bg && veiled !== bgVeiled) { bgVeiled = veiled; bg.style.transition = `filter ${cfg.veilSeconds}s`; bg.style.filter = veiled ? cfg.veilMargin : ''; }
  if (view === 'town') { g.setTransform(1, 0, 0, 1, 0, 0); return town.draw(g, { pictureIcon }); }
  if (view === 'wall') return drawWall();
  if (view === 'book') return drawBook();
  if (view === 'box') { drawBox(); drawJar(); return; }
  if (view === 'hero') return drawHero();
  const punch = S.won >= 0 && S.won < 0.3 ? 1 + Math.sin(S.won / 0.3 * Math.PI) * 0.035 : 1, b = beat(), z = punch * (1 + cfg.beatZoom * b);
  const [fx, fy] = b > 0 ? focus() : [W / 2, H / 2];
  g.setTransform(z, 0, 0, z, fx * (1 - z), fy * (1 - z));
  g.drawImage(tallBack(), 0, -OY);
  if (S.flip) { // the scene and its guide in the level's frame
    g.save(); g.translate(W, 0); g.scale(-1, 1); const look = S.look; if (look) S.look = [W - look[0], look[1]];
    S.lv.live(g, S); drawVeil(); drawShine(); drawSpot(); drawGuide(); S.look = look; g.restore();
    if (handAt) { hand(handAt[0], handAt[1]); handAt = null; }
  } else { S.lv.live(g, S); drawVeil(); drawShine(); drawSpot(); drawGuide(); }
  if (S.dailyPic) drawDailyPic();
  if (S.gag) drawGag();
  if (S.faded) { const k = S.faded.age / 0.45; g.save(); g.globalAlpha = 1 - k; g.translate(Math.sin(k * 30) * 6, 0); sticker(() => stick(g, S.faded.pts, 22, PEN)); g.restore(); }
  if (S.pen) {
    g.save(); g.shadowColor = 'rgba(255,46,147,0.62)'; g.shadowBlur = 16; sticker(() => stick(g, S.pen, 22, PEN)); g.restore();
    const tip = S.pen[S.pen.length - 1], halo = g.createRadialGradient(tip[0], tip[1], 2, tip[0], tip[1], 26);
    halo.addColorStop(0, 'rgba(255,255,255,0.85)'); halo.addColorStop(0.35, 'rgba(255,82,177,0.4)'); halo.addColorStop(1, 'rgba(255,82,177,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(tip[0], tip[1], 26, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(tip[0] - 15, tip[1]); g.lineTo(tip[0] + 15, tip[1]); g.moveTo(tip[0], tip[1] - 15); g.lineTo(tip[0], tip[1] + 15); g.stroke();
  }
  for (const b of bits) { g.globalAlpha = Math.min(1, b.life * 3); g.fillStyle = b.c; g.beginPath(); g.arc(b.x, b.y, b.s, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (b > 0) { // a soft vignette frames the moment
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.72);
    v.addColorStop(0, 'rgba(31,42,107,0)'); v.addColorStop(1, `rgba(31,42,107,${cfg.beatVignette * b})`); g.fillStyle = v; g.fillRect(0, -OY, W, TH);
  }
  drawStars(); drawAlbumOnWin(); drawPips(); drawMute(); drawTownButton(); drawChips(); drawJar(); drawGiftBadge(); drawWords(); drawDailyStrip(); if (pill >= 0 && view === 'play') drawSharePill();
  drawPlusOne(); drawShareButton(); drawHudSpot();
}

// ---------- the alive moment: a short camera beat on the player's line ----------
/** 0..1: eases in over 0.35 s after the win, holds, and eases out by beatSeconds. Off on slow phones. */
function beat() {
  const w = S.won; if (w < 0 || quality > 0 || w > cfg.beatSeconds) return 0;
  return Math.min(ease(w / 0.35), 1 - ease((w - cfg.beatSeconds + 0.6) / 0.6));
}
/** Middle of the lines the player drew, in the screen's frame, kept far enough in that the zoom never shows an edge. */
function focus() {
  let x = 0, y = 0, n = 0; for (const l of S.lines) if (l) for (const p of l) { x += p[0]; y += p[1]; n++; }
  if (!n) return [W / 2, H / 2]; x /= n; y /= n; if (S.flip) x = W - x;
  return [Math.max(160, Math.min(W - 160, x)), Math.max(320, Math.min(H - 320, y))];
}
/** Middle of the player's lines in the level's frame (the veil is drawn inside the level's own transform). */
function lineCentre() {
  let x = 0, y = 0, n = 0; for (const l of S.lines) if (l) for (const p of l) { x += p[0]; y += p[1]; n++; }
  return n ? [x / n, y / n] : [W / 2, H / 2];
}
/** Before/after: a dusty film lies over the picture until it comes alive; on the win, colour washes back in a ring
 *  from the player's line with sparkles on its edge. A plain alpha film: a 'saturation' blend doubled the slow-phone
 *  frame time (chapter 10 of the first game). */
function drawVeil() {
  const w = S.won, R = 1500, r = w >= 0 ? R * ease(w / cfg.veilSeconds) : 0;
  if (r >= R) return;
  const [cx, cy] = lineCentre();
  g.save(); g.beginPath(); g.rect(-80, -80 - OY, W + 160, TH + 160); if (r > 0) g.arc(cx, cy, r, 0, Math.PI * 2, true);
  g.globalAlpha = cfg.veilAlpha; g.fillStyle = cfg.veilColour; g.fill('evenodd'); g.restore(); // a light morning haze: every friend keeps its colours and crisp white outline before it wakes
  if (w < 0) { // dust drifts in the old air
    g.fillStyle = 'rgba(255,255,255,0.45)'; for (let i = 0; i < 8; i++) { const x = (i * 97 + S.t * (12 + i * 3)) % W, y = 420 + ((i * 131 + S.t * 9) % 480); g.beginPath(); g.arc(x, y, 3 + (i % 3), 0, 7); g.fill(); }
    return;
  }
  const a = 1 - r / R; g.save(); g.globalAlpha = a; g.strokeStyle = WHITE; g.lineWidth = 16 * a + 4; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  if (!quality) for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2 + w * 2; sticker(() => star(g, cx + Math.cos(t) * r, cy + Math.sin(t) * r, 14 * a + 6, SUNNY, t)); }
  g.restore();
}
/** The funny moment a wrong line makes (see gag()). Drawn in the screen's frame, like the line itself. */
function drawGag() {
  const G = S.gag, a = G.age, [cx, cy] = G.c, end = cfg.gagSeconds;
  const fade = Math.min(1, (end - a) / 0.3);
  g.save(); g.globalAlpha = Math.max(0, fade);
  if (G.kind === 'worm') { // hops twice, then wriggles off the nearest edge
    const go = Math.max(0, a - 0.35), dx = G.dir * go * go * 900, dy = -Math.abs(Math.sin(a * 9)) * 26;
    const pts = G.pts.map((p, i) => [p[0] + dx + Math.sin(i * 0.9 + a * 22) * 7, p[1] + dy + Math.cos(i * 0.9 + a * 22) * 7]);
    sticker(() => stick(g, pts, 22, PEN));
    const h = pts[G.dir > 0 ? pts.length - 1 : 0]; g.fillStyle = NAVY; g.beginPath(); g.arc(h[0], h[1] - 4, 4, 0, 7); g.fill();
  } else if (G.kind === 'eyes') { // grows googly eyes, waves, pops into confetti
    g.translate(cx, cy); g.rotate(Math.sin(a * 12) * 0.18); g.translate(-cx, -cy);
    if (a < 0.95) {
      sticker(() => stick(g, G.pts, 22, PEN));
      for (const s of [-1, 1]) { g.fillStyle = WHITE; g.beginPath(); g.arc(cx + s * 22, cy - 34, 17, 0, 7); g.fill(); g.strokeStyle = NAVY; g.lineWidth = 3; g.stroke(); g.fillStyle = NAVY; g.beginPath(); g.arc(cx + s * 22 + Math.sin(a * 14) * 6, cy - 34 + Math.cos(a * 11) * 4, 7, 0, 7); g.fill(); }
    } else S.once('gagpop' + S.misses, () => confetti(S.flip ? W - cx : cx, cy, 24));
  } else if (G.kind === 'sneeze') { // the scribble shrinks into a cloud, sneezes, drifts up
    const k = ease(a / 0.5), pts = moved(G.pts, cx, cy, 1 - k * 0.85);
    if (k < 1) sticker(() => stick(g, pts, 22, PEN));
    if (a > 0.4) { const up = (a - 0.4) * 120, puff = a > 0.55 && a < 0.75 ? 1.2 : 1; sticker(() => { blob(g, cx - 34, cy - up, 34 * puff, 26 * puff, '#C9CED9'); blob(g, cx + 6, cy - 16 - up, 42 * puff, 34 * puff, '#C9CED9'); blob(g, cx + 44, cy - up, 30 * puff, 24 * puff, '#C9CED9'); }); face(g, cx + 6, cy - 14 - up, 34, a > 0.55 && a < 0.8 ? 'draw' : 'happy', a, null); }
  } else { // jelly: wobbles, then melts into the dashed outline of the part
    const amp = 14 * Math.max(0, 1 - a / 1.1), k = G.to ? ease((a - 0.45) / 0.6) : 0;
    const pts = G.pts.map((p, i) => { const q = G.to ? G.to[Math.round(i / Math.max(1, G.pts.length - 1) * (G.to.length - 1))] : p; return [p[0] + (q[0] - p[0]) * k + Math.sin(i * 0.8 + a * 25) * amp, p[1] + (q[1] - p[1]) * k + Math.cos(i * 0.8 + a * 25) * amp]; });
    g.globalAlpha *= 1 - k * 0.6; sticker(() => stick(g, pts, 22, PEN));
  }
  g.restore();
  if (a < end - 0.2) banner(T('gag_' + G.kind), Math.max(150, Math.min(W - 150, cx)), Math.max(300, cy - 110), 34, 300, CORAL, popIn(a));
}
/** The reveal's music: a soft riser that lands on a warm chord as the colour spreads. */
function swell() {
  beep(330, 0.7, 'sine', 0.03, 330);
  timers.push(setTimeout(() => [262, 330, 392, 523].forEach((f) => beep(f, 1.1, 'triangle', 0.028)), 650));
}
/** A bright glint runs along each finished line as it turns into the part. */
function drawShine() {
  if (S.won < 0 || S.won > 0.75 || quality > 0) return;
  const k = ease(S.won / 0.75);
  for (const l of S.lines) if (l && l.length > 1) {
    const p = pointAt(l, k), r = 30 * (1 - k * 0.5), h = g.createRadialGradient(p[0], p[1], 2, p[0], p[1], r);
    h.addColorStop(0, 'rgba(255,255,255,0.95)'); h.addColorStop(0.4, 'rgba(255,240,170,0.6)'); h.addColorStop(1, 'rgba(255,240,170,0)');
    g.fillStyle = h; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill();
  }
}

// ---------- the daily gift, shown before it is won ----------
const giftDue = () => saveRead && save.day > 0 && today() >= save.day && rt().dg.ymd < today();
/** A small wrapped gift bobs beside the jar while today's gift is still waiting for the first win. */
/** Where the gift badge sits: on the jar button's top right corner, off the jar itself and well above its word. */
const badgeAt = () => ({ x: JAR.x + JAR.s - 22, y: JAR.y - 14, w: 36, h: 32 });
function drawGiftBadge() {
  if (!giftDue() || !jarShown_() || S.won >= 0) return;
  const B = badgeAt(), x = B.x + B.w / 2, y = B.y + B.h / 2 + Math.sin(S.t * 4) * 2;
  sticker(() => { box(g, x - 15, y - 6, 30, 22, 6, CORAL); box(g, x - 18, y - 14, 36, 10, 4, CORAL); box(g, x - 4, y - 14, 8, 30, 3, SUNNY); });
}

// ---------- tutorial spotlights: dim everything but the target; never blocks a touch ----------
/** The step showing now: 'draw' on the very first level until the first touch; then, once each, the jar and the wall button. */
function tour() {
  if (mode !== 'play' || view !== 'play' || S.won >= 0 || S.pen) return null;
  if (S.i === 0 && save.level === 0 && !touched) return 'draw';
  const F = save.ftue || (save.ftue = {});
  if (F.skip || !saveRead || S.t > cfg.spotSeconds) return null;
  const step = !F.jar && save.stickers.length && jarShown_() ? 'jar' : !F.town && townOpen() && save.level >= cfg.townHintFrom ? 'town' : null;
  if (!step) return null;
  if (spotLevels[step].last !== S.i) { spotLevels[step].last = S.i; spotLevels[step].n++; } // a level that shows it counts once
  if (spotLevels[step].n > cfg.spotLevels) { F[step] = true; persist(); return null; } // shown on a few levels: done for good, it never nags
  return step;
}
const spotLevels = { jar: { last: -1, n: 0 }, town: { last: -1, n: 0 } };
/** Dim with a soft round hole at (x, y), radius r; alpha fades in. */
let dim = 0, dimWas = 0; // the spotlight's shade this frame, carried past the picture's edges on tall and wide screens
function spot(x, y, r, a) {
  dim = Math.round(a * 50) / 50;
  g.save(); g.fillStyle = `rgba(31,42,107,${a})`; g.beginPath(); g.rect(0, -OY, W, TH); g.arc(x, y, r, 0, Math.PI * 2, true); g.fill('evenodd');
  g.globalAlpha = a; g.lineWidth = 6; g.strokeStyle = WHITE; g.beginPath(); g.arc(x, y, r + 3 + Math.sin(S.t * 5) * 3, 0, 7); g.stroke(); g.restore();
}
/** The first level's spotlight sits in the level's frame, around the part to draw. */
function drawSpot() {
  if (tour() !== 'draw') return;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of target) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  // the first picture stays bright for a moment (it is also the preview), then the rest dims gently
  spot((x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0, y1 - y0) / 2 + 110, cfg.spotDim * cfg.spotFirstDim * Math.max(0, Math.min(1, (S.t - cfg.spotFirstDelay) / 0.6)));
}
/** HUD spotlights: the jar after the first sticker, the wall button once a chapter is done; a hand taps it, skip below. */
function drawHudSpot() {
  const step = tour(); if (step !== 'jar' && step !== 'town') return;
  const b = step === 'jar' ? JAR : WALLB, cx = b.x + b.s / 2, cy = b.y + b.s / 2, a = cfg.spotDim * Math.min(1, S.t / 0.4);
  spot(cx, cy, b.s / 2 + 8, a); // tight, so the ring stays off the neighbouring button
  if (step === 'jar') { drawJar(); drawGiftBadge(); } else drawTownButton();
  const k = (S.t % 1.2) / 1.2, press = k < 0.3 ? Math.sin(k / 0.3 * Math.PI) * 14 : 0;
  hand(cx + 18 + press * 0.5, cy + 22 + press);
  tag(T(step === 'jar' ? 'stickers' : 'town'), b); // the button's word stays readable over the hand
  banner(T(step === 'jar' ? 'hintJar' : 'hintTown'), W / 2, 336 - OY, 40, 520, CORAL, popIn(S.t)); // one short line says what the lit button is
  disc(SKIPB); tag(T('skip'), SKIPB); g.strokeStyle = NAVY; g.lineWidth = 8; g.lineCap = 'round';
  const sx = SKIPB.x + SKIPB.s / 2, sy = SKIPB.y + SKIPB.s / 2; g.beginPath(); g.moveTo(sx - 16, sy - 16); g.lineTo(sx + 16, sy + 16); g.moveTo(sx + 16, sy - 16); g.lineTo(sx - 16, sy + 16); g.stroke();
}

// ---------- little tasks and the seven-day gift ----------
const chipImgs = [];
let clock = 0, chipFx = [], chipInk = [[], []]; // seconds played this visit; tasks just finished, shown on their chip for a moment; where each chip's words were drawn (for the layout check)
/** The player's tasks and gift days; made on first use, so a save from before they existed just gains them. */
function rt() { if (!save.rt) save.rt = cleanRetain(cfg.retain, null); keepTasks(cfg.retain, save.rt); return save.rt; }
const chipAt = (i) => ({ x: CHIP.x + i * (CHIP.w + CHIP.gap), y: CHIP.y, w: CHIP.w, h: CHIP.h });
/** The chips show with the jar, and step aside for a tutorial spotlight. */
const chipsShown = () => { if (!jarShown_() || S.dailyPic) return false; const step = tour(); return step !== 'jar' && step !== 'town'; };
/** Count amount toward tasks of kind k. A task that fills pays its drops to the jar by itself and the next one takes its place. */
function countTask(k, amount) {
  for (const t of taskAdd(rt(), k, amount)) {
    const i = save.rt.tasks.indexOf(t), c = chipAt(i);
    chipFx.push({ i, t: -1 - chipFx.length * 0.35, old: t, lvl: S.i }); // after the stars have popped, one chip at a time
    save.drops += t.drops; dropsSince += t.drops;
    for (let j = 0; j < t.drops; j++) flyers.push({ x: c.x + c.w / 2 + (j - (t.drops - 1) / 2) * 30, y: c.y + c.h / 2, t: -1.25 - chipFx.length * 0.35 - j * 0.12 });
    taskNext(cfg.retain, save.rt, t);
  }
}
function updateChips(dt) {
  for (const f of chipFx) { const was = f.t; f.t += dt; if (was < 0 && f.t >= 0 && view === 'play') { tune([988, 1319, 1568], 70, 0.16, 0.07); buzz('success'); const c = chipAt(f.i); if (chipsShown()) confetti(S.flip ? W - c.x - c.w / 2 : c.x + c.w / 2, c.y, cfg.confetti / 4); } }
  chipFx = chipFx.filter((f) => f.t < cfg.retain.chipSeconds || (view === 'play' && S.i === f.lvl && S.won >= 0)); // a finished task stays gold with its tick for the rest of the celebration; the next one shows with the next picture
}
/** A paint drop of radius r. */
function drop(x, y, r, color = CORAL) { g.fillStyle = color; g.beginPath(); g.arc(x, y + r * 0.2, r, 0, 7); g.moveTo(x - r * 0.8, y - r * 0.25); g.lineTo(x, y - r * 1.5); g.lineTo(x + r * 0.8, y - r * 0.25); g.fill(); }
/** Two chips: what to do, how far along, and the drops it pays. A finished one turns gold, pays, and the next pops in. */
function drawChips() {
  if (!chipsShown()) return;
  const tasks = rt().tasks, d = rtl() ? -1 : 1;
  for (let i = 0; i < 2; i++) {
    const c = chipAt(i), fx = chipFx.find((f) => f.i === i), done = fx && fx.t >= 0, t = fx ? fx.old : tasks[i], cx = c.x + c.w / 2, cy = c.y + c.h / 2, at = (x) => cx + d * (x - c.w / 2);
    const pop = done ? 1 + Math.sin(Math.min(1, fx.t / 0.3) * Math.PI) * 0.1 : 1, key = [lang, t.k, t.n, t.of, t.drops, done ? 1 : 0].join('|');
    const im = chipImgs[i] || (chipImgs[i] = { c: document.createElement('canvas'), key: '', ink: [] });
    if (im.key !== key) { // painted once per state, then copied each frame
    const ink = im.ink = []; im.key = key; im.c.width = c.w + 16; im.c.height = c.h + 16;
    const was = g; g = im.c.getContext('2d'); g.translate(8 - c.x, 4 - c.y);
    box(g, c.x, c.y + 5, c.w, c.h, c.h / 2, 'rgba(31,42,107,0.22)');
    box(g, c.x, c.y, c.w, c.h, c.h / 2, done ? SUNNY : WHITE);
    if (!done && t.n > 0) { // how far along, as a soft fill from the start of the line
      g.save(); g.clip(); const fw = c.w * t.n / t.of; g.fillStyle = '#C9F5E3'; g.fillRect(d > 0 ? c.x : c.x + c.w - fw, c.y, fw, c.h); g.restore();
    }
    // word, count (or a tick) and reward laid out as one centred group with even gaps; the type shrinks together when a language runs long
    const name = T('t_' + t.k), count = done ? '' : t.n + '/' + t.of, pay = '+' + t.drops, GAP = 14, DROP = 20, TICK = 32;
    let px = 28, wn, wc, wp, total;
    do { px -= 2; g.font = `bold ${px}px system-ui, 'Noto Sans', sans-serif`; wn = g.measureText(name).width; wc = done ? TICK : g.measureText(count).width; wp = g.measureText(pay).width; total = wn + GAP + wc + GAP + DROP + 6 + wp; } while (px > 18 && total > c.w - 40);
    let x = (c.w - total) / 2; const put = (wd) => { const mid = at(x + wd / 2); ink.push([mid - wd / 2, mid + wd / 2]); x += wd; return mid; };
    words(name, put(wn), cy + 2, px, wn + 2, NAVY); x += GAP;
    if (done) { const m = put(TICK); g.strokeStyle = NAVY; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(m - 14, cy); g.lineTo(m - 4, cy + 10); g.lineTo(m + 14, cy - 10); g.stroke(); }
    else words(count, put(wc), cy + 2, px, wc + 2, NAVY); // numbers are not mirrored
    x += GAP; drop(put(DROP), cy, 10, done ? CORAL : VIOLET); x += 6;
    words(pay, put(wp), cy + 2, px, wp + 2, done ? CORAL : VIOLET);
    g = was;
    }
    chipInk[i] = im.ink;
    g.drawImage(im.c, cx - (c.w / 2 + 8) * pop, cy - (c.h / 2 + 4) * pop, im.c.width * pop, im.c.height * pop);
  }
}
/** The seven-day gift strip on the first win of a day: days taken in gold, today's popping, what each day pays, and tomorrow's. */
function drawDailyStrip() {
  if (!S.daily || S.won < 1.5) return;
  const R = cfg.retain, { x, y, w, h } = STRIP, a = S.won - 1.5, pop = popIn(a), d = rtl() ? -1 : 1, mid = y + h / 2;
  g.save(); g.translate(W / 2, mid); g.scale(pop, pop); g.translate(-W / 2, -mid);
  box(g, x, y + 6, w, h, 36, 'rgba(31,42,107,0.22)'); box(g, x, y, w, h, 36, WHITE);
  for (let k = 1; k <= 7; k++) {
    const cx = W / 2 + d * (k - 4) * 88, cy = y + 46, now = k === S.dailyDay, got = k <= S.dailyDay, r = now ? 30 + Math.abs(Math.sin(a * 5)) * 4 : 30;
    g.fillStyle = now ? ORANGE : got ? SUNNY : '#E4DCFF'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    words(String(k), cx, cy + 2, 30, 44, got ? NAVY : VIOLET);
    words('+' + R.dailyDrops[k - 1], cx, cy + 48, 24, 72, got ? NAVY : VIOLET);
  }
  const lw = words(T('tomorrow'), W / 2 - d * 44, y + 126, 26, 360, NAVY); // the come-back line: tomorrow's gift
  drop(W / 2 - d * 44 + d * (lw / 2 + 24), y + 124, 10, VIOLET); words('+' + dailyNext(R, rt()), W / 2 - d * 44 + d * (lw / 2 + 62), y + 126, 26, 44, VIOLET);
  g.restore();
}

// ---------- music: a soft music-box loop under everything, synthesized ----------
let musicT = 0, musicStep = 0;
const MUSIC = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 659, 587];
function updateMusic(dt) {
  if (!ac || save.muted || ac.state !== 'running' || mode !== 'play') return;
  if ((musicT += dt) < cfg.musicBeat) return;
  musicT = 0; const n = MUSIC[musicStep % MUSIC.length];
  beep(n, cfg.musicBeat * 1.6, 'triangle', cfg.musicVolume);
  if (musicStep % 4 === 0) beep(n / 4, cfg.musicBeat * 3.5, 'sine', cfg.musicVolume * 1.4);
  musicStep++;
}

/** The paint jar: drops of every colour piled up to how full it is; it glows when a box is due. */
function drawJar() {
  if (!jarShown_() && view !== 'box') return;
  const { x, y, s } = JAR, cx = x + s / 2, glow = save.drops >= cfg.jarDrops && save.stickers.length < STICKERS.length;
  g.fillStyle = 'rgba(31,42,107,0.22)'; g.beginPath(); g.arc(cx, y + s / 2 + 5, s / 2, 0, 7); g.fill();
  g.fillStyle = WHITE; g.beginPath(); g.arc(cx, y + s / 2, s / 2, 0, 7); g.fill();
  if (glow) { g.lineWidth = 8; g.strokeStyle = ORANGE; g.beginPath(); g.arc(cx, y + s / 2, s / 2 - 4 + Math.sin(S.t * 8) * 3, 0, 7); g.stroke(); }
  box(g, x + 26, y + 28, s - 52, s - 42, 14, '#E6F7FF');
  box(g, x + 22, y + 18, s - 44, 14, 6, VIOLET);
  g.save(); box(g, x + 26, y + 28, s - 52, s - 42, 14, '#E6F7FF'); g.clip();
  const bottom = y + s - 14;
  for (let j = 0; j < jarShown; j++) { g.fillStyle = CONFETTI[j % 5]; g.beginPath(); g.arc(x + 38 + (j % 3) * 17, bottom - 8 - Math.floor(j / 3) * 15, 11, 0, 7); g.fill(); }
  g.restore();
  for (const f of flyers) { // drops on their way, from the stars down to the jar
    if (f.t < 0) continue; const k = ease(f.t / 0.6);
    g.fillStyle = CONFETTI[(f.x / 7 | 0) % 5]; g.beginPath(); g.arc(f.x + (cx - f.x) * k, f.y + (y + 40 - f.y) * k - Math.sin(k * Math.PI) * 80, 13, 0, 7); g.fill();
  }
  tag(T('stickers'), JAR);
}

/** Quality steps down after two slow seconds and back up after five fast ones. */
function watchSpeed(dt) {
  frameTimes.push(dt); if (frameTimes.length < 60) return;
  const mid = frameTimes.sort((a, b) => a - b)[30] * 1000; frameTimes = [];
  if (mid > cfg.slowFrameMs + quality * 5) { fast = 0; if (++slow >= 2 && quality < 2) { quality++; slow = 0; } }
  else if (mid < 18) { slow = 0; if (++fast >= 5 && quality > 0) { quality--; fast = 0; } }
  else slow = fast = 0;
  // shortcut: no step renders the canvas at a lower resolution; add one if real phones still drop below 40 FPS
}

// ---------- backdrop: the scene's sky and ground carried out to the screen's edges on any shape of screen ----------
let bg = null, bgFor = '';
/** Most common colour in each of n slices of a strip of pixels, as an n-pixel strip. */
function edgeStrip(src, sx, sy, sw, sh, n) {
  const d = src.getContext('2d').getImageData(sx, sy, sw, sh).data, len = d.length / 4, out = new ImageData(n, 1);
  for (let b = 0; b < n; b++) {
    const count = new Map(); let best = 0, top = 0;
    for (let k = Math.floor(b * len / n); k < Math.floor((b + 1) * len / n); k++) { const c = ((d[k * 4] >> 3) << 10) | ((d[k * 4 + 1] >> 3) << 5) | (d[k * 4 + 2] >> 3), v = (count.get(c) || 0) + 1; count.set(c, v); if (v > top) { top = v; best = k; } }
    out.data.set([d[best * 4], d[best * 4 + 1], d[best * 4 + 2], 255], b * 4);
  }
  const t = document.createElement('canvas'); t.width = n; t.height = 1; t.getContext('2d').putImageData(out, 0, 0); return t;
}
/** The most common colour of each column over h rows from y: the ground under the scene's front tufts and flowers. */
function columnStrip(src, y, h) {
  const d = src.getContext('2d').getImageData(0, y, W, h).data, out = new ImageData(W, 1);
  for (let x = 0; x < W; x++) {
    const count = new Map(); let best = 0, top = 0;
    for (let r = 0; r < h; r++) { const k = (r * W + x) * 4, c = (d[k] << 16) | (d[k + 1] << 8) | d[k + 2], v = (count.get(c) || 0) + 1; count.set(c, v); if (v > top) { top = v; best = k; } }
    out.data.set([d[best], d[best + 1], d[best + 2], 255], x * 4);
  }
  const t = document.createElement('canvas'); t.width = W; t.height = 1; t.getContext('2d').putImageData(out, 0, 0); return t;
}
/** Background colour of each row at one edge of the scene: the edge pixel when that colour fills a good share of
 *  its row and reaches the other edge too (sky, hills, ground), else the colour of the row above, so an object cut by the edge is never carried on. */
function edgeProfile(src, x) {
  const d = src.getContext('2d').getImageData(0, 0, W, H).data, out = new Uint8ClampedArray(H * 4), q = (k) => (d[k] << 16) | (d[k + 1] << 8) | d[k + 2]; // exact colours: backgrounds are flat fills
  let cur = [d[x * 4], d[x * 4 + 1], d[x * 4 + 2]];
  for (let y = 0; y < H; y++) {
    const e = (y * W + x) * 4, want = q(e); let same = 0;
    for (let i = 0; i < W; i += 8) if (q((y * W + i) * 4) === want) same++;
    // a band runs edge to edge (a sun or a tree touches one edge only) and fills a good share of its row
    if (q((y * W + W - 1 - x) * 4) === want && same >= W / 8 * cfg.backdropRowShare) cur = [d[e], d[e + 1], d[e + 2]];
    out.set([cur[0], cur[1], cur[2], 255], y * 4);
  }
  const t = document.createElement('canvas'); t.width = 1; t.height = H; t.getContext('2d').putImageData(new ImageData(out, 1, H), 0, 0); return t;
}
/** Each side of a wide screen: the scene's sky, hill and ground bands carried straight out, then a little fresh
 *  decor of the same kind (a cloud, grass, flowers, or snowy pines in the snow chapter). */
function paintSides(c, src, r, k, decor) {
  c.imageSmoothingEnabled = false;
  const sw = r.left / k + 2, ground = H - 1;
  for (const [x, at] of [[0, -sw], [W - 1, W]]) c.drawImage(edgeProfile(src, x), 0, 0, 1, H, r.left + at * k, r.top, sw * k, r.height);
  c.imageSmoothingEnabled = true;
  if (!decor) return;
  // the horizon: the first row from the top whose band colour is the ground's
  const prof = edgeProfile(src, 0).getContext('2d').getImageData(0, 0, 1, H).data, gnd = prof.slice(ground * 4, ground * 4 + 3);
  let hz = H - 200; for (let y = 200; y < H; y++) { const e = y * 4; if (Math.abs(prof[e] - gnd[0]) + Math.abs(prof[e + 1] - gnd[1]) + Math.abs(prof[e + 2] - gnd[2]) < 12) { hz = y; break; } }
  const snow = S.lv.decor === 'snow', sea = S.lv.decor === 'sea', night = S.lv.decor === 'night', was = g; g = c; // the scenery helpers draw on the context passed to them
  c.save(); c.translate(r.left, r.top); c.scale(k, k);
  for (const side of [-1, 1]) {
    const mid = side < 0 ? -sw / 2 : W + sw / 2;
    if (night) sticker(() => { star(c, mid - 20, 260, 14, SUNNY); star(c, mid + 24, 420, 10, SUNNY); }); // stars, not clouds, at night
    else if (!sea) sticker(() => { blob(c, mid - 14, 300, 40, 20, WHITE); blob(c, mid + 16, 288, 30, 22, WHITE); }); // no clouds under the sea
    if (snow) pineTree(c, mid, hz + 40, Math.min(0.6, sw / 230));
    else if (sea) { const kk = Math.min(0.9, sw / 200); sticker(() => { seaweed(c, mid - 20, hz + 60, kk); coral(c, mid + 24, hz + 70, kk * 0.7, side < 0 ? '#FF7FB0' : VIOLET); }); }
    else {
      sticker(() => { tuft(c, mid - 26, hz, GRASS); tuft(c, mid + 30, hz + 4, GRASS); });
      sticker(() => { bloom(c, mid - 10, hz + 150, 14, side < 0 ? SUNNY : CORAL); bloom(c, mid + 22, hz + 330, 12, side < 0 ? CORAL : SUNNY); });
    }
  }
  c.restore(); g = was;
}

/** Repaint the backdrop when the scene, the screen or the window changes. The scene's own painting is mirrored out
 *  past its edges (sky above, scenery to the sides), so the seam is invisible and nothing is stretched; below the
 *  scene the ground carries on as one flat colour, so flowers are never shown upside down. */
function paintBackdrop() {
  if (!bg) return;
  const scene = view === 'play' ? back : view === 'wall' ? wallBack : null, src = scene || cv, w = innerWidth, h = innerHeight;
  const key = view + '|' + (view === 'play' ? S.i : view === 'town' ? town.state().night : wall ? wall.c : '') + '|' + w + 'x' + h;
  if (key === bgFor) return; bgFor = key;
  bg.width = w; bg.height = h; const c = bg.getContext('2d'), cr = cv.getBoundingClientRect(), k = cr.width / W, r = { left: cr.left, top: cr.top + OY * k, width: cr.width, height: H * k }; // the stage's rectangle
  if (view === 'town') { const n = town.state().night; c.fillStyle = n ? '#2A2F7A' : '#7FD8FF'; c.fillRect(0, 0, w, h / 2); c.fillStyle = n ? '#3E9A6A' : '#5DD39A'; c.fillRect(0, h / 2, w, h - h / 2); return; } // the town's sky above, its grass below
  if (!scene) { c.drawImage(edgeStrip(src, 0, 0, 24, H, 1), 0, 0, 1, 1, 0, 0, w, h); return; } // book and box: their panel colour
  c.drawImage(edgeStrip(src, 0, H - 120, W, 120, 1), 0, 0, 1, 1, 0, 0, w, h); // ground everywhere first
  const sw = Math.min(W, Math.ceil(r.left / k) + 2), sh = Math.min(H, Math.ceil(r.top / k) + 2);
  if (r.left > 0.5) paintSides(c, src, r, k, view === 'play'); // wide screen: background bands and fresh decor, never the level's objects
  if (r.top > 0.5) { // tall screen: the sky mirrored upwards; the ground below stays the flat colour painted above
    c.save(); c.translate(r.left, r.top); c.scale(k, -k); c.drawImage(src, 0, 0, W, sh, 0, 0, W, sh); c.restore();
  }
}

function frame(now) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (dt > 0 && dt < 0.25) watchSpeed(dt);
  dim = 0; update(dt); draw(); paintBackdrop();
  if (view === 'play' && S.shade > 0) dim = Math.max(dim, Math.round(S.shade * 50) / 50); // a dark scene (the deep sea) darkens the screen past it too
  if (dim !== dimWas) { dimWas = dim; cv.style.boxShadow = dim ? `0 0 0 100vmax rgba(31,42,107,${dim})` : ''; }
  if (DEBUG) window.__frames = (window.__frames || 0) + 1;
}

/** Keep only a well-formed line from a stored save. */
const goodLine = (p) => Array.isArray(p) && p.length > 1 && p.length <= 200 && p.every((q) => Array.isArray(q) && q.length === 2 && Number.isFinite(q[0]) && Number.isFinite(q[1]));

/** Merge the stored save into the current one; progress made before it arrived is kept. */
function applySave(st) {
  if (!isOwnSave(st)) return; // a save this game did not write (none, or another game's) starts the player fresh
  if (st.stars && typeof st.stars === 'object') for (const [n, v] of Object.entries(st.stars)) { const k = Math.max(0, Math.min(3, Math.round(Number(v)) || 0)); if (k) save.stars[n] = Math.max(save.stars[n] || 0, k); }
  if (st.art && typeof st.art === 'object') for (const [n, pts] of Object.entries(st.art)) if (!save.art[n] && goodLine(pts)) save.art[n] = pts;
  if (!muteTouched && typeof st.muted === 'boolean') save.muted = st.muted;
  if (!save.lang && typeof st.lang === 'string' && cfg.strings[st.lang]) lang = save.lang = st.lang;
  if (Array.isArray(st.stickers)) for (const id of st.stickers) if (Number.isInteger(id) && id >= 0 && id < STICKERS.length && !save.stickers.includes(id)) save.stickers.push(id);
  if (!dropsMerged && Number.isInteger(st.drops) && st.drops >= 0) { dropsMerged = true; save.drops = Math.max(0, Math.min(99, st.drops + dropsSince)); jarShown = Math.min(cfg.jarDrops, Math.max(0, save.drops - flyers.length)); } // drops still flying land on top
  if (Number.isInteger(st.day) && st.day > save.day && st.day < 30000000) save.day = st.day;
  mergeTown(st.town);
  if (st.ftue && typeof st.ftue === 'object') for (const k of ['jar', 'wall', 'town', 'skip', 'box', 'hero']) if (st.ftue[k] === true) (save.ftue || (save.ftue = {}))[k] = true;
  if (!(save.gold >= 0) && Number.isInteger(st.gold) && st.gold >= 0 && st.gold < LEVELS.length) save.gold = st.gold;
  if (Number.isInteger(st.level)) {
    const incoming = Math.max(0, st.level);
    if (incoming > save.level) { save.level = incoming; if (!touched && view === 'play') newLevel(incoming); }
  }
  // tasks and gift days: the stored ones win when they are further along; an older save's last gift day is carried over
  const mine = rt(), sum = (r) => r.tasks.reduce((n, t) => n + t.n, 0);
  if (st.rt && typeof st.rt === 'object') {
    const r = cleanRetain(cfg.retain, st.rt);
    if (r.taskN > mine.taskN || (r.taskN === mine.taskN && sum(r) > sum(mine))) { mine.taskN = r.taskN; mine.tasks = r.tasks; }
    if (r.dg.ymd > mine.dg.ymd) mine.dg = r.dg;
  } else if (Number.isInteger(st.day) && st.day > mine.dg.ymd && st.day < 30000000) mine.dg.ymd = st.day;
  rt();
  save.game = SAVE_ID; save.progressVersion = 1;
}

/** Entry point. The host calls this on start and on every reload. */
function run(m) {
  const me = ++runs; // a reply that belongs to an earlier run is ignored
  mode = m; cfg = window.gameConfig;
  cv = document.getElementById('game') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'game' }));
  cv.width = W; cv.height = H; cv.style.touchAction = 'none'; cv.style.position = 'relative'; cv.style.zIndex = '1';
  if (!bg) { bg = document.getElementById('backdrop') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'backdrop' })); bg.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:0;pointer-events:none'; addEventListener('resize', () => { bgFor = ''; fitTall(); }); }
  bgFor = '';
  g = cv.getContext('2d', { alpha: false });
  if (!g.tallBase) { const raw = g.setTransform.bind(g); g.setTransform = (a, b, c, d, e, f) => raw(a, b, c, d, e, f + OY); g.tallBase = true; } // stage coordinates everywhere
  fitTall();
  const slider = (key, min, max, step) => ({ key, type: 'slider', min, max, step });
  try {
    lib.showGameParameters({
      name: 'Game Settings',
      params: {
        'How close the line must be (px)': slider('tolerance', 30, 140, 5), 'Share of the part to cover': slider('passCoverage', 0.4, 0.95, 0.05),
        'Share of the line on the part': slider('passPrecision', 0.4, 0.95, 0.05), 'Misses before help (first levels)': slider('assistAfterEasy', 0, 5, 1),
        'Misses before help (later levels)': slider('assistAfter', 1, 8, 1), 'Celebration on level 1 (s)': slider('celebrateSeconds', 1.5, 6, 0.1),
        'Celebration after level 1 (s)': slider('celebrateLater', 1.5, 6, 0.1), 'Wait before the hand shows again (s)': slider('ghostIdleEasy', 1, 10, 0.5),
        'Confetti pieces': slider('confetti', 0, 200, 10),
      },
    });
  } catch (e) { /* settings panel not offered here */ }
  town.init({ T, banner, tag, disc, words, beep, tune, buzz, oy: () => OY, quality: () => quality, back: () => { const f = townThen; townThen = null; (f || (() => newLevel(save.level)))(); }, toWall: () => openWall(wallChapter(), save.level, false), playDaily });
  cancelAnimationFrame(raf); hush(); pointerDown = false; touched = false; press = null; flyers = []; chipFx = []; rt(); jarShown = Math.min(cfg.jarDrops, save.drops);
  lang = save.lang || detectLang();
  if (mode !== 'play' || !((view === 'box' && gift) || (view === 'wall' && wall))) newLevel(mode === 'play' ? save.level : 0); // a second start resumes where the player is (an open box or wall stays: it leads on by itself); edit mode shows level 1
  if (mode === 'play') {
    bindInput();
    const read = (tries) => Promise.resolve().then(() => lib.getUserGameState()).then((r) => {
      if (me !== runs) return;
      saveRead = true; // from now on the save may be written
      applySave(r && r.state);
      persist(); // progress made before the read arrived is written now, merged with the stored one
      postScore();
    }).catch(() => { if (me === runs) setTimeout(() => read(tries + 1), Math.min(30000, 4000 * tries)); }); // never give up: writing blind could erase the player's real save
    read(1);
  }
  last = performance.now(); raf = requestAnimationFrame(frame);
}
window.run = run;

// Local preview outside Astrocade: open index.html?local to stub the host.
if (DEBUG) {
  const none = async () => ({});
  window.lib = { showGameParameters() {}, log() {}, getUserGameState: none, saveUserGameState: none, haptics: { play() {}, start() {}, stop() {} } };
  window.__game = { discColour: STICKER_BG, panelColour: STICKER_BG, today, LEVELS, newLevel, get backLayer() { return back; }, get S() { return S; }, get target() { return S.flip ? mirror(target) : target; }, get quality() { return quality; }, set quality(q) { quality = q; }, get save() { return save; }, set save(v) { save = v; }, applySave, get view() { return view; }, get wall() { return wall; }, get gift() { return gift; }, get lang() { return lang; }, setLang(l) { lang = save.lang = l; }, detectLang, T, LANGB, get jarShown() { return jarShown; }, MUTE, WALLB, JAR, BACK, CARD, CHAPTER, STICKERS, cardAt, slotAt, openWall, openBox, openBook, openHero, get hero() { return hero; }, partsOf, CHIP, STRIP, panelAt, badgeAt, SHAREB, SKIPB, chipAt, rt, countTask, get chipInk() { return chipInk; }, get chipFx() { return chipFx; }, wallProgress, artKey, openTown, playDaily, dailyState, tw, town, RARES, TOWN_KINDS, townTest(v) { hush(); view = 'town'; press = null; town.open(v); }, get OY() { return OY; }, get TH() { return TH; }, DAILY, get cfg() { return cfg; }, get canvases() { return cardImgs.length + cardBacks.length; } };
  const q = new URLSearchParams(location.search);
  fetch('game_config.json').then((r) => r.json()).then((c) => { window.gameConfig = { ...c, ...JSON.parse(q.get('cfg') || '{}') }; run(q.get('mode') || 'play'); });
}
