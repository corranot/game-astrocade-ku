// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Ice Chip Rescue. An ASMR rescue craft game for kids (satisfying, animals, winter, casual): cute animals arrive
 * frozen inside blocks of ice. The player chips the ice away outside each friend's outline, rubs the friend warm
 * until its colour comes back, dresses it in something cosy and gives it a hot cocoa bath, earning 1-3 stars.
 * Every saved friend moves into the player's snowy village.
 *
 * Each drag peels curly shavings that fall and pile up on the table; a cut that frees a piece of soap drops it
 * as a chunk; some soaps hide a toy charm in the waste soap. Stars give coins; coins buy new soap marbles,
 * glitter and gems, and the next order asks for what was just bought. The last 12 soaps stand on the player's
 * shelf; after 6 orders, free carve opens. There is no fail. A helper hand shows each gesture on the first
 * soap and whenever the player waits. Text is a short command per step in the device's language (7 languages,
 * Arabic right to left; the globe on the shelf screen changes it). Tunable numbers live in game_config.json.
 */
import { PLUM, PINK, GREEN, tint, glossDisc, glossPill, panel, rays, vignette, roundRect } from './ui.js';
import { loadSprites, loadRest, loadedN, previewIn, ready, settled, cellCanvas, drawCell, drawCellAt, drawTable, drawBowl, image, want } from './sprites.js';
import { rng, makeSoap, markDirty, carve, trimRows, carvedShare, sponge, edgeCells, meanRough, takeIslands, islandSprite, shapeScore, sparkleScore, verdict, soapCount, encodeMask, decodeMask, marbleAlbedo, attachPaint, paint, stamp as pressStamp } from './soap.js';
import { POT, MAKE_STEPS, initMake, isMake, makeState, makeTray, makeDown, makeMove, makeUp, makeUpdate, makeProgress, drawMake, drawMakeTray, drawMakeTool, makeHand, perfectAge, makeStop, fillShare, potSide, landAt, fillCentre } from './make.js';
import { createFx, ribbonShape, strokeCurl } from './fx.js';
import { orderShape, winterMarble } from './winter.js';
import { boxAdd, boxNeed, keepTasks, taskAdd, taskNext, takeDaily, dailyNext, cleanRetain } from './retain.js';

const DEBUG = location.search.includes('local');
const W = 720, H = 1280, TAU = Math.PI * 2, LANGS = ['en', 'ar', 'es', 'fr', 'vi', 'hi', 'bn', 'id'];
const FONT = "'Baloo 2', 'Baloo Da 2', 'Baloo Bhaijaan 2', system-ui, 'Noto Sans', 'Noto Sans Arabic', 'Noto Sans Devanagari', 'Noto Sans Bengali', sans-serif";
// the recipes: the first soap is short (carving on the very first touch); every later soap is made from scratch
const SHORT = ['carve', 'smooth', 'stamp', 'bath'], READY = ['carve', 'smooth', 'stamp', 'bath'], FULL = [...MAKE_STEPS, ...READY];
const TOOL_CELL = { carve: 0, smooth: 1, sparkle: 2 }; // tools_sheet cells for the step icons
const MOOD = { calm: 0, happy: 1, wow: 2, oops: 3 };
const CONF = ['#FF5FA2', '#FFD23F', '#3DDC97', '#3EC5FF', '#B57BFF', '#FF9F1C'];
const ease = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
const back3 = (k) => { k = Math.max(0, Math.min(1, k)); const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

let cv, g, cfg, mode, raf = 0, last = 0, runs = 0, base = null, tables = [], ti = 0, fx = null, vig = null, chrome = null, chromeKey = '';
const SAVE_ID = 'ice'; // own save: a save from another game is never merged
let save = { game: SAVE_ID, progressVersion: 1, n: 0, coins: 0, stars: 0, buys: 0, gifts: 0, giftDue: false, learned: [], owned: { marbles: [], glitters: [], gems: [], stamps: [] }, shelf: [], charms: [], fresh: null, lang: null, muted: false, winterSeen: [], made: [], ftue: false, box: 0, boxes: 0, tasks: [], taskN: 0, dg: { day: 0, ymd: 0 }, wore: {}, rareAt: [], rareDay: 0, firstDay: 0 }; // wore: what each rescued friend wore, by id; rareAt: the n of each friend of the day
let saveRead = false, merged = false, muteTouched = false, touched = false;
let view = 'play', S = null, lang = 'en', pen = null, penId = null, coinShown = 0, coinPulse = 0, wiggle = null, shake = 0, freeNext = false;
// tall phones: the canvas grows to HV high and the 1280-high game sits in the middle, OFF below the top;
// the table art fills the extra height and the top HUD row moves up to the screen edge
let HV = 1280, OFF = 0;
let coinShake = 0, quality = 0, frameTimes = [], slow = 0, fast = 0, RES = 1, bootT = 0, photoSel = -1, coinsFlying = [];
let ac = null, noiseBuf = null, fizzNode = null, gift = null, giftPop = 9, claim = null;
const ALB = new Map(), ALB_SMALL = new Map(), THUMBS = new WeakMap(), throttle = {};
const R = rng(12345); // looks only (curls, sparkles); rules are seeded per order
const every = (key, ms) => { const t = performance.now(); if (t - (throttle[key] || 0) < ms) return false; throttle[key] = t; return true; };
/** Colour a moved toward colour b by k (0..1), as rgb(). */
const mix = (a, b, k) => { const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; };
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

// ---------- words ----------
/** Player-facing text for key k in the current language; English when the language lacks it. */
const T = (k) => (cfg.strings[lang] && cfg.strings[lang][k]) || cfg.strings.en[k] || k;
/** The first device language the game has text for, else English. */
function detectLang() {
  for (const l of navigator.languages || [navigator.language || 'en']) { const b = String(l).toLowerCase().split('-')[0]; if (cfg.strings[b]) return b; }
  return 'en';
}
const rtl = () => (cfg.rtl || []).includes(lang);
/** x of a box of width w laid out from the left, mirrored for right-to-left languages. */
const mx = (x, w = 0) => (rtl() ? W - x - w : x);
/** Bold text centred on (x, y), shrunk until it fits maxW. */
function words(str, x, y, size, maxW, color, stroke) {
  g.direction = rtl() ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let px = size; g.font = `800 ${px}px ${FONT}`;
  while (px > 18 && g.measureText(str).width > maxW) { px -= 2; g.font = `800 ${px}px ${FONT}`; }
  if (stroke) { g.lineWidth = Math.max(4, px * 0.16); g.lineJoin = 'round'; g.strokeStyle = stroke; g.strokeText(str, x, y); }
  g.fillStyle = color; g.fillText(str, x, y); g.direction = 'ltr';
}
/** A glossy white pill with words, centred on (x, y); pop scales it for a bounce. */
function banner(str, x, y, size, maxW, color = PLUM, pop = 1, base = '#FFFFFF', fixW = 0) {
  g.save(); g.translate(x, y); g.scale(pop, pop);
  g.font = `800 ${size}px ${FONT}`;
  const w = fixW || Math.min(maxW, g.measureText(str).width) + 60, h = size + 32;
  glossPill(g, -w / 2, -h / 2, w, h, base, '#FF9CC8');
  words(str, 0, 3, size, maxW, color);
  g.restore();
}
const popIn = (age) => (age < 0.35 ? 0.6 + 0.4 * ease(age / 0.35) + Math.sin(Math.min(1, age / 0.35) * Math.PI) * 0.12 : 1);

// ---------- the rounded Baloo family, from the asset map (no outside requests); the system font shows until it lands ----------
const FONTS = [
  ['font_baloo2_latin', 'Baloo 2', 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'],
  ['font_baloo2_latin_ext', 'Baloo 2', 'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'],
  ['font_baloo2_vietnamese', 'Baloo 2', 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB'],
  ['font_baloo2_devanagari', 'Baloo 2', 'U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09'],
  ['font_baloo_da2_bengali', 'Baloo Da 2', 'U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0,U+1CD2,U+1CD5-1CD6,U+1CD8,U+1CE1,U+1CEA,U+1CED,U+1CF2,U+1CF5-1CF7,U+200C-200D,U+20B9,U+25CC,U+A8F1'],
  ['font_baloo_bhaijaan2_arabic', 'Baloo Bhaijaan 2', 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0898-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC'],
];
let fontsAdded = false;
function loadFonts() {
  if (fontsAdded || typeof FontFace === 'undefined' || !document.fonts) return; fontsAdded = true;
  for (const [id, family, unicodeRange] of FONTS) {
    let a = null; try { a = lib.getAsset(id); } catch (e) { /* no asset map */ }
    if (a && a.url) try { document.fonts.add(new FontFace(family, `url(${a.url}) format('woff2')`, { weight: '800', display: 'swap', unicodeRange })); } catch (e) { /* bad face: fallback font */ }
  }
}

// ---------- first-time spotlight: the table dims except what to touch next; it moves on when the player does it ----------
const SKIPB = () => ({ x: mx(24, 96), y: 296, s: 96 }); // second row of the top grid, under the prompt's left edge
/** The hole of the spotlight for the current step, or null when there is nothing to teach. */
function spotRect() {
  if (mode !== 'play' || view !== 'play' || save.ftue || !S || S.enter > 0 || S.trim || S.k === 'bath') return null;
  if (S.stepUsed || save.learned.includes(S.k)) return null;
  const b = cfg.bar, pad = 28; let x0 = b.x - pad, y0 = b.y - pad, x1 = b.x + b.w + pad, y1 = b.y + b.h + pad;
  if (isMake(S.k)) { const ps = potSide(); x0 = Math.min(x0, POT.x - POT.r - pad, ps.x - ps.r - 8); x1 = Math.max(x1, POT.x + POT.r + pad, ps.x + ps.r + 8); y0 = Math.min(y0, POT.y - POT.r - pad, ps.y - ps.r - 8); y1 = Math.max(y1, POT.y + POT.r + pad); }
  if (trayShown()) { y1 = 1090 + TRAY_DY; x0 = 8; x1 = W - 8; } // the tray of glitter, gems, cubes or flowers is part of the lesson
  return { x: Math.max(8, x0), y: y0, w: Math.min(W - 8, x1) - Math.max(8, x0), h: y1 - y0 };
}
const spotOn = () => !!spotRect() || (!save.ftue && mode === 'play' && view === 'play' && S && S.k === 'bath' && S.reveal && S.reveal.t > 1.5);
function drawSpot() {
  const r = spotRect(); if (!r) return;
  const a = Math.min(1, (S.t - (S.promptAt || 0)) * 3), k = 1 + Math.sin(S.t * 4) * 0.012;
  g.save(); g.fillStyle = `rgba(16,28,44,${0.3 * a})`; // a light, neutral dim: the lesson stays readable around the hole
  g.beginPath(); g.rect(0, -OFF, W, HV);
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, w = r.w * k, h = r.h * k, x = cx - w / 2, y = cy - h / 2, q = 44;
  g.moveTo(x + q, y); g.arcTo(x, y, x, y + h, q); g.arcTo(x, y + h, x + w, y + h, q); g.arcTo(x + w, y + h, x + w, y, q); g.arcTo(x + w, y, x, y, q); g.closePath(); // the hole, wound the other way
  g.fill('evenodd');
  g.lineWidth = 6; g.strokeStyle = `rgba(255,255,255,${0.85 * a})`; roundRect(g, x, y, w, h, q); g.stroke();
  g.restore();
}
/** The favourite mark: a small pink heart with a white edge (a plain dot reads as a notification badge). */
function favHeart(x, y, s) {
  g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, s * 0.95); g.bezierCurveTo(-s * 1.25, s * 0.1, -s * 0.95, -s * 0.95, 0, -s * 0.35); g.bezierCurveTo(s * 0.95, -s * 0.95, s * 1.25, s * 0.1, 0, s * 0.95); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = Math.max(3, s * 0.35); g.strokeStyle = '#FFFFFF'; g.stroke(); g.fillStyle = PINK; g.fill(); g.restore();
}
/** The ring that points at the big next button on the first result, and the skip button while the lesson runs. */
function drawSpotTop() {
  if (!spotOn()) return;
  if (S.k === 'bath') { const p = (S.t * 1.2) % 1; g.save(); g.beginPath(); g.rect(0, 950, W, HV); g.clip(); g.strokeStyle = `rgba(255,255,255,${1 - p})`; g.lineWidth = 8; g.beginPath(); g.arc(NEXT.x, NEXT.y, NEXT.r + 10 + p * 40, 0, TAU); g.stroke(); g.restore(); } // the ripple stays below the result panel
  if (S.k === 'bath') return;
  const b = SKIPB(); glossDisc(g, b.x + b.s / 2, b.y + b.s / 2, b.s / 2, '#FFFFFF', '#FF9CC8');
  g.fillStyle = PLUM; for (const dx of [-13, 7]) { const x = b.x + b.s / 2 + dx, y = b.y + b.s / 2 - 12; g.beginPath(); g.moveTo(x - 7, y - 13); g.lineTo(x + 9, y); g.lineTo(x - 7, y + 13); g.closePath(); g.fill(); } // skip: two arrows and the word
  words(T('lSkip'), b.x + b.s / 2, b.y + b.s / 2 + 27, 20, b.s - 28, PLUM);
}

// ---------- cinematic beats: on a key moment the camera eases in, frames it with a brief slow-down, then eases back ----------
// One beat at a time from a priority queue with a cooldown, so they never pile up; input is never blocked.
let cine = null, cineCool = 0, cineSlow = 0;
const cineQ = [];
/** Ask for the beat kind (cfg.cine) at world point (x, y). */
function beat(kind, x, y) {
  const c = cfg.cine[kind]; if (!c || reduced()) return;
  if ((cineCool > 0 || cine) && !c.always) return;
  cineQ.push({ kind, x, y, ...c, t: 0 }); cineQ.sort((a, b) => b.prio - a.prio);
}
/** Real-time step of the beat; returns the factor game time runs at (below 1 during a slow-down). */
function stepCine(dt) {
  cineCool = Math.max(0, cineCool - dt);
  if (!cine && cineQ.length) { cine = cineQ.shift(); cineQ.length = 0; cineSlow = cine.slow || 0; if (cine.sting) SFX.sting(); }
  if (cine && (cine.t += dt) >= cine.dur) { cine = null; cineCool = cfg.cineCooldown; }
  if (cineSlow > 0) { cineSlow -= dt; return cfg.cineSlowRate; }
  return 1;
}
/** How far in the camera is now, 0..1: eases in, holds, eases out. */
const cineK = () => (!cine ? 0 : cine.t < cine.ease ? ease(cine.t / cine.ease) : cine.t > cine.dur - cine.ease ? ease(Math.max(0, cine.dur - cine.t) / cine.ease) : 1);
/** The camera of the beat around the world layer, and its soft vignette after. */
function cineCamera() {
  const k = cineK(); if (!k) return;
  const z = 1 + (cine.zoom - 1) * k, fx0 = 360 + (cine.x - 360) * k, fy0 = 640 + (cine.y - 640) * k; // the focus slides to the centre as it zooms
  g.translate(360, 640); g.scale(z, z); g.translate(-fx0, -fy0);
  return true;
}
function cineVignette() {
  const k = cineK(); if (!k) return;
  if (cine.kind === 'region') { g.fillStyle = `rgba(30,12,40,${0.9 * k})`; g.fillRect(0, -OFF, W, 70 * k); g.fillRect(0, 1280 + OFF - 70 * k, W, 70 * k); } // letterbox bars
  const v = g.createRadialGradient(360, 640, 330, 360, 640, 820); v.addColorStop(0, 'rgba(60,20,70,0)'); v.addColorStop(1, `rgba(60,20,70,${0.42 * k})`);
  g.fillStyle = v; g.fillRect(0, -OFF, W, HV);
}

// ---------- host calls that must never stop the game ----------
const buzz = (kind) => { try { lib.haptics.play(kind); } catch (e) { /* no vibration here */ } };
/** Write the save, only after the player's stored save was read, so it can never be overwritten blind. */
const persist = () => { if (mode === 'play' && saveRead) Promise.resolve().then(() => lib.saveUserGameState(save)).catch(() => {}); };
const submitScore = () => { if (mode === 'play' && saveRead) Promise.resolve().then(() => lib.addPlayerScoreToLeaderboard(save.stars)).catch(() => {}); };

// ---------- sound (synthesized; starts on the first touch) ----------
// ---------- recorded sounds from the asset map; the synthesized ones stay as the fallback ----------
const REC = {}; let ext = null, restAsked = false, tipShown = false, recAsked = false, musicNode = null, pourNode = null;
function loadRecorded() {
  if (recAsked || !ac) return; recAsked = true;
  for (const id of Object.keys(cfg.sounds || {})) {
    let a = null; try { a = lib.getAsset(id); } catch (e) { /* no asset map */ }
    if (!a || !a.url) continue;
    fetch(a.url).then((r) => r.arrayBuffer()).then((b) => new Promise((res, rej) => ac.decodeAudioData(b, res, rej)))
      .then((buf) => { REC[id] = buf; if (id === 'music_studio') music(true); }).catch(() => { /* the synthesized sound plays instead */ });
  }
}
/**
 * Play recorded sound id from its measured start (cfg.sounds: skip, gain). len > 0 plays a slice of that length,
 * from a random place when random. Returns whether the recording exists (true even when muted, so the fallback stays quiet).
 */
function rec(id, { vol = 1, rate = 1, len = 0, random = false } = {}) {
  const buf = REC[id]; if (!buf) return false; if (!live()) return true;
  const c = cfg.sounds[id], s = ac.createBufferSource(), v = ac.createGain(), t = ac.currentTime, g = c.gain * vol;
  const room = Math.max(0, buf.duration - c.skip - (len || 0)), off = c.skip + (random ? Math.random() * room : 0);
  s.buffer = buf; s.playbackRate.value = rate; v.gain.setValueAtTime(g, t);
  if (len) { v.gain.setValueAtTime(g, t + len * 0.7); v.gain.linearRampToValueAtTime(0.0001, t + len); } // a soft end, no click
  s.connect(v).connect(ac.destination); s.start(t, off, len || undefined);
  return true;
}
/** The studio music, quiet under everything, while the sound is on. */
function music(on) {
  if (musicNode && (!on || save.muted)) { try { musicNode.stop(); } catch (e) { /* stopped */ } musicNode = null; }
  if (!on || musicNode || save.muted || !REC.music_studio || !live()) return;
  const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = REC.music_studio; s.loop = true;
  v.gain.value = cfg.sounds.music_studio.gain * 0.22; s.connect(v).connect(ac.destination); s.start(0, cfg.sounds.music_studio.skip); musicNode = s;
}
/** The pour sound runs exactly while the pot pours. Returns whether a recording is used. */
function pourLoop(on) {
  if (!REC.sfx_pour) return false;
  if (!on || !live()) { if (pourNode) { try { pourNode.stop(); } catch (e) { /* stopped */ } pourNode = null; } return true; }
  if (pourNode) return true;
  const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = REC.sfx_pour; s.loop = true;
  v.gain.value = cfg.sounds.sfx_pour.gain * 0.8; s.connect(v).connect(ac.destination); s.start(0, cfg.sounds.sfx_pour.skip); pourNode = s;
  return true;
}
function startAudio() {
  if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { ac = new AC(); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0), r = rng(9); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; } }
  if (ac && ac.state === 'suspended' && !document.hidden) ac.resume().then(() => music(true)).catch(() => {});
  loadRecorded(); music(true);
}
const live = () => ac && !save.muted && ac.state === 'running';
function beep(freq, len, type = 'sine', vol = 0.1, slide = 0, delay = 0) {
  if (!live()) return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.linearRampToValueAtTime(Math.max(40, freq + slide), t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
}
/** A burst of filtered noise. */
function hiss(len, vol, freq, q = 1, type = 'bandpass', delay = 0) {
  if (!live()) return;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime + delay;
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.006); v.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(v).connect(ac.destination); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
}
const tune = (notes, gap, len = 0.22, vol = 0.09) => notes.forEach((f, i) => beep(f, len, 'triangle', vol, 0, i * gap / 1000));
const SFX = {
  crunch: (sp) => rec('sfx_ice_chip', { len: 0.14, random: true, rate: 0.95 + Math.min(1, sp / 1600) * 0.3 + Math.random() * 0.1, vol: 0.9 }) || SFX.crunchSynth(sp),
  crunchSynth: (sp) => { const k = Math.min(1, sp / 1600); hiss(0.07 + k * 0.03, 0.22, 900 + k * 1500 + Math.random() * 300, 1.4); hiss(0.04, 0.1, 4200, 2, 'bandpass', 0.015); beep(140 + Math.random() * 40, 0.04, 'triangle', 0.05, -40); },
  curl: () => beep(2600 + Math.random() * 900, 0.03, 'sine', 0.025, 600),
  skid: () => { beep(1500, 0.09, 'sine', 0.04, 500); hiss(0.08, 0.05, 6000, 3); },
  thud: () => { if (rec('sfx_ice_crack', { vol: 1, rate: 0.92 + Math.random() * 0.16 })) return; beep(110, 0.25, 'sine', 0.2, -60); hiss(0.18, 0.12, 400, 0.8, 'lowpass'); beep(70, 0.2, 'triangle', 0.1, -20, 0.12); },
  oops: () => { beep(520, 0.12, 'triangle', 0.09, -120); beep(380, 0.18, 'triangle', 0.09, -100, 0.11); },
  squeak: () => rec('sfx_squeak', { len: 0.22, random: true, rate: 0.95 + Math.random() * 0.12 }) || SFX.squeakSynth(),
  squeakSynth: () => { beep(1100 + Math.random() * 400, 0.07, 'sine', 0.035, 450); hiss(0.07, 0.05, 3000, 1.5); },
  pop: () => beep(700 + Math.random() * 600, 0.05, 'sine', 0.05, 500),
  shimmer: () => { for (let i = 0; i < 3; i++) beep(2200 + Math.random() * 1800, 0.08, 'triangle', 0.025, 0, i * 0.03); },
  clink: () => { beep(2400, 0.18, 'sine', 0.07); beep(3300, 0.14, 'sine', 0.05, 0, 0.02); },
  plop: () => rec('sfx_plop') || SFX.plopSynth(),
  plopSynth: () => { beep(320, 0.18, 'sine', 0.16, -220); hiss(0.4, 0.12, 1800, 0.6); },
  step: () => tune([659, 880, 1175], 80, 0.18, 0.08),
  pick: () => beep(990, 0.06, 'triangle', 0.07),
  slide: (k) => beep(520 + k * 300, 0.07, 'sine', 0.03, 60), // the before/after handle: a soft note that rises as it crosses
  no: () => { beep(220, 0.12, 'square', 0.05); beep(180, 0.14, 'square', 0.05, 0, 0.1); },
  unlock: () => tune([784, 988, 1175, 1568], 85, 0.25, 0.1),
  fill: (k) => tune([523 + k * 120, 659 + k * 120, 784 + k * 120], 60, 0.14, 0.06),
  star: (k) => beep(880 + k * 220, 0.28, 'triangle', 0.1),
  coin: () => { beep(1568, 0.05, 'square', 0.03); beep(2093, 0.09, 'square', 0.03, 0, 0.05); },
  wow: () => rec('sfx_win') || SFX.wowSynth(),
  sting: () => { [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.22, 'triangle', 0.06, 0, i * 0.07)); beep(1568, 0.5, 'sine', 0.03, 0, 0.3); },
  wowSynth: () => { tune([523, 659, 784, 1047, 1319], 95, 0.3, 0.09); hiss(0.4, 0.05, 6000, 0.5); },
  charm: () => tune([1047, 1319, 1568, 2093], 70, 0.2, 0.08),
  winter: () => tune([1175, 1568, 1976], 58, 0.09, 0.035),
  swish: () => hiss(0.22, 0.08, 700 + Math.random() * 300, 0.8),
  crackle: () => { hiss(0.05, 0.09, 5200, 3); hiss(0.04, 0.06, 7000, 3, 'bandpass', 0.05); },
  pour: () => hiss(0.16, 0.08, 1100 + Math.random() * 400, 0.7),
  chop: () => rec('sfx_chop', { rate: 0.95 + Math.random() * 0.1 }) || SFX.crunchSynth(1200),
  glitter: () => rec('sfx_glitter', { len: 0.3, random: true }) || SFX.shimmer(),
  plopSmall: () => rec('sfx_plop', { len: 0.35, vol: 0.5, rate: 1.3 }) || beep(320, 0.12, 'sine', 0.1, -200),
  shutter: () => { hiss(0.05, 0.2, 3000, 0.7); beep(1800, 0.03, 'square', 0.04, 0, 0.04); },
  pourLoop,
  stamp: () => { beep(160, 0.16, 'sine', 0.16, -60); hiss(0.1, 0.1, 900, 0.8); beep(1200, 0.06, 'triangle', 0.04, 0, 0.12); },
};
function fizz(on) {
  if (fizzNode) { try { fizzNode.stop(); } catch (e) { /* stopped */ } fizzNode = null; }
  if (!on || !live() || REC.sfx_plop) return; // the recorded plop carries its own fizz
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime;
  s.buffer = noiseBuf; s.loop = true; f.type = 'highpass'; f.frequency.value = 3500;
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.05, t + 0.3); v.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
  s.connect(f).connect(v).connect(ac.destination); s.start(); s.stop(t + 2.7); fizzNode = s;
}

// ---------- owned things, prices and orders ----------
const MARBLE = (id) => cfg.marbles.find((m) => m.id === id) || cfg.marbles[0];
const owns = (kind, id) => { const list = cfg[kind], it = list.find((x) => x.id === id); return !!it && (!it.shop || save.owned[kind].includes(id)); };
const price = () => cfg.priceBase + cfg.priceStep * save.buys;
const shapeOf = (id) => cfg.shapes.find((s) => s.id === id) || cfg.shapes[0];
const isWinterShape = (id) => !!(cfg.shapes.find((s) => s.id === id) || {}).winter;

/** The steps of order o: the first soap is short, every scratchEvery-th soap is made from scratch first
 *  (a few quick making steps, from cfg.quickMake), the rest arrive as a ready bar. ready: always start at the knife (a fresh load). */
const stepsOf = (o, ready) => {
  if (o.n === 0) return SHORT;
  // dev:start
  if (window.__fullRecipe) return FULL; // tests: every making gesture in one soap
  // dev:end
  if (!o.scratch || ready) return READY;
  const sets = cfg.quickMake, i = Math.floor(o.n / cfg.scratchEvery) % sets.length; // the sets take turns, so every making step still comes round
  return [...sets[i], ...READY];
};
/** The order for soap n: always the same for the same n and the same things owned. */
function makeOrder(n) {
  const r = rng(1000 + n * 7919), pick = (a) => a[Math.floor(r() * a.length) % a.length];
  const plain = cfg.marbles.filter((m) => m.id !== 'gold' && (n >= cfg.freeAfter || !['frost', 'candy_cane'].includes(m.id)) && owns('marbles', m.id)).map((m) => m.id);
  const golden = n % 4 === 3, freeCarve = freeNext;
  let marble = 'ice'; // every block is clear ice; golden blocks become Sparkle friends
  const ri = (save.rareAt || []).indexOf(n), rare = ri >= 0 || (n === save.n && rareDue()), rs = RARES();
  const friend = rare ? rs[(ri >= 0 ? ri : save.rareAt.length) % rs.length].id : REGS()[regIdx(n) % REGS().length].id; // the friend of the day takes its turn without moving the regular line
  // Six familiar soaps first; four winter silhouettes then arrive one by one. Free carve uses
  // them as a guide while retaining its original no-fail, player-made outline.
  const shape = freeCarve ? orderShape(n, freeCarve, cfg.freeAfter, cfg.shapes, (length) => Math.floor(r() * length)) : 'friend';
  const o = { n, shape, friend, rare, marble, golden: (golden || rare) && !freeCarve, customer: cfg.customers[n % cfg.customers.length], charm: null, glitter: null, gem: null, stamp: null, simple: n < 2, free: freeCarve, scratch: !freeCarve && n % cfg.scratchEvery === cfg.scratchEvery - 1 };
  if (n % 5 === 4) { const left = [...Array(8).keys()].filter((c) => !save.charms.includes(c)); o.charm = left.length ? left[Math.floor(r() * left.length) % left.length] : Math.floor(r() * 8) % 8; }
  const f = save.fresh;
  if (f && f.k === 'glitters' && owns('glitters', f.id)) o.glitter = f.id;
  if (f && f.k === 'gems' && owns('gems', f.id)) o.gem = f.id;
  if (f && f.k === 'stamps' && owns('stamps', f.id)) o.stamp = f.id;
  return o;
}

// ---------- shapes ----------
/** An SVG path (0..100 box) for a shape: its own path, or a star or flower built from [points, inner radius]. */
function shapeD(sh) {
  if (sh.snowflake) {
    const poly = (pts) => 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L') + ' Z';
    const out = ['M50 31 C39 31 31 39 31 50 C31 61 39 69 50 69 C61 69 69 61 69 50 C69 39 61 31 50 31 Z'];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 3, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux, half = 7, len = 44;
      out.push(poly([[50 + px * half, 50 + py * half], [50 + ux * len + px * half, 50 + uy * len + py * half], [50 + ux * len - px * half, 50 + uy * len - py * half], [50 - px * half, 50 - py * half]]));
      for (const side of [-1, 1]) {
        const ba = a + side * 0.82, bx = 50 + ux * 25, by = 50 + uy * 25, bux = Math.cos(ba), buy = Math.sin(ba), bpx = -buy, bpy = bux, bl = 17, bh = 4.4;
        out.push(poly([[bx + bpx * bh, by + bpy * bh], [bx + bux * bl + bpx * bh, by + buy * bl + bpy * bh], [bx + bux * bl - bpx * bh, by + buy * bl - bpy * bh], [bx - bpx * bh, by - bpy * bh]]));
      }
    }
    return out.join(' ');
  }
  if (sh.d) return sh.d;
  const [n, inner] = sh.star || sh.flower, cx = 50, cy = sh.star ? 53 : 50, Ro = 48, pts = [];
  if (sh.star) { for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, k = i % 2 ? Ro * inner : Ro; pts.push(`${(cx + Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k).toFixed(1)}`); } return 'M' + pts.join(' L') + ' Z'; }
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = -Math.PI / 2 + i * TAU / n, a1 = a0 + TAU / n, am = (a0 + a1) / 2, ri = Ro * inner * 1.05, rc = Ro * 1.32;
    const p0 = [cx + Math.cos(a0) * ri, cy + Math.sin(a0) * ri], p1 = [cx + Math.cos(a1) * ri, cy + Math.sin(a1) * ri];
    const c0 = [cx + Math.cos(am - 0.42) * rc, cy + Math.sin(am - 0.42) * rc], c1 = [cx + Math.cos(am + 0.42) * rc, cy + Math.sin(am + 0.42) * rc];
    d += (i ? ' ' : `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}`) + ` C${c0[0].toFixed(1)} ${c0[1].toFixed(1)} ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
  }
  return d + ' Z';
}
const PATHS = {};
const pathOf = (id) => PATHS[id] || (PATHS[id] = new Path2D(id === 'free' ? 'M20 20 C40 5 60 5 80 20 C95 40 95 60 80 80 C60 95 40 95 20 80 C5 60 5 40 20 20 Z' : shapeD(shapeOf(id))));
/** Fit of the 0..100 shape box inside the bar: scale and offset in bar cells. */
function fitOf(id) {
  const b = cfg.bar, pad = id === 'free' ? 140 : 26, s = Math.min((b.w - pad * 2) / 100, (b.h - pad * 2) / 100);
  return { s, ox: (b.w - 100 * s) / 2, oy: (b.h - 100 * s) / 2 };
}
/** A shape drawn into a w x h grid of cells (1 inside). */
function rasterize(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d');
  draw(q); const d = q.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  return out;
}
/** A marble's colours at w x h, cached: full-size bars and shelf thumbnails in separate caches, so one never evicts the other. */
const albedoOf = (id, w, h) => {
  const big = w === cfg.bar.w, C = big ? ALB : ALB_SMALL, key = id + '@' + w;
  if (!C.has(key)) { if (C.size >= (big ? 4 : 12)) C.delete(C.keys().next().value); C.set(key, marbleAlbedo(MARBLE(id), w, h, 7 + cfg.marbles.indexOf(MARBLE(id)))); }
  return C.get(key);
};

// ---------- friends ----------
const friendOf = (id) => cfg.friends.find((f) => f.id === id) || cfg.friends[0];
const REGS = () => cfg.friends.filter((f) => !f.rare), RARES = () => cfg.friends.filter((f) => f.rare);
/** The regular friend number of rescue n: rescues made by friends of the day are not counted. */
const regIdx = (n) => n - (save.rareAt || []).filter((x) => x < n).length;
/** The region (0-5) regular rescue number i belongs to; it stays on the last one after the finale. */
const regionAt = (i) => cfg.regions[Math.min(cfg.regions.length - 1, Math.floor((i % REGS().length) / 6))];
const regionOfN = (n) => regionAt(regIdx(n));
/** A friend of the day waits: after the first region, once per local day from the second day, until all rares are home. */
const rareDue = () => !!cfg.regions && RARES().length > 0 && regIdx(save.n) >= 6 && save.rareDay !== today() && today() > (save.firstDay || today()) && (save.rareAt || []).length < RARES().length;
/** Where friend f sits in the block: scale and top-left in block cells, leaving room for its ice margin. */
function friendFit(f, im) {
  const b = cfg.bar, pad = f.margin + 26, s = Math.min((b.w - pad * 2) / im.naturalWidth, (b.h - pad * 2) / im.naturalHeight);
  return { s, w: im.naturalWidth * s, h: im.naturalHeight * s, x: (b.w - im.naturalWidth * s) / 2, y: (b.h - im.naturalHeight * s) / 2 + 6 };
}
const FROZEN = new Map();
/** The friend's frozen look: faded, cool blue, with frosty light fur tips. Made once per friend and size. */
function frozenOf(f, im, fit) {
  const key = f.id + '@' + Math.round(fit.w); if (FROZEN.has(key)) return FROZEN.get(key);
  const c = document.createElement('canvas'); c.width = Math.ceil(fit.w); c.height = Math.ceil(fit.h);
  const q = c.getContext('2d'); q.drawImage(im, 0, 0, c.width, c.height);
  const d = q.getImageData(0, 0, c.width, c.height), px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    const l = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11, k = 0.28; // keep 28% of the colour
    px[i] = (l + (px[i] - l) * k) * 0.78 + 26; px[i + 1] = (l + (px[i + 1] - l) * k) * 0.86 + 34; px[i + 2] = (l + (px[i + 2] - l) * k) * 0.9 + 62;
  }
  q.putImageData(d, 0, 0);
  FROZEN.set(key, c); return c;
}
/** The outline the pick stops at: the friend's shape grown by its margin, as block cells (1 inside). */
function friendTemplate(f, im, fit) {
  const b = cfg.bar, m = f.margin;
  return rasterize(b.w, b.h, (q) => {
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16; q.drawImage(im, fit.x + Math.cos(a) * m, fit.y + Math.sin(a) * m, fit.w, fit.h); }
    q.drawImage(im, fit.x, fit.y, fit.w, fit.h);
  });
}

// ---------- warm: a frost map over the ice that the mitten melts, letting the friend's colour back ----------
const FROST_CELL = 12;
/** Start the Warm step: frost 1 on every cell where the ice canvas still shows; the friend's own cells are measured. */
function initWarm() {
  const sc = S.soap.canvas, C = FROST_CELL, fw = Math.ceil(sc.width / C), fh = Math.ceil(sc.height / C), mg = cfg.margin;
  const a = sc.getContext('2d').getImageData(0, 0, sc.width, sc.height).data, fr = new Float32Array(fw * fh), body = [];
  for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) {
    let on = 0; for (let y = j * C; y < Math.min(sc.height, (j + 1) * C) && !on; y += 2) for (let x = i * C; x < Math.min(sc.width, (i + 1) * C); x += 2) if (a[(y * sc.width + x) * 4 + 3] > 20) { on = 1; break; }
    fr[j * fw + i] = on;
    const bx = (i + 0.5) * C - mg, by = (j + 0.5) * C - mg, s = S.soap; // the friend's cells: inside the outline template
    if (on && bx >= 0 && by >= 0 && bx < s.w && by < s.h && s.t[(by | 0) * s.w + (bx | 0)]) body.push(j * fw + i);
  }
  const cv = document.createElement('canvas'); cv.width = fw; cv.height = fh;
  const layer = document.createElement('canvas'); layer.width = sc.width; layer.height = sc.height;
  S.warm = { fw, fh, fr, body, cv, layer, mean: 1, dirty: true }; S.rubT = 0;
}
/** The mitten rubs from (x0, y0) to (x1, y1) on screen: frost under it melts, with steam and drips. */
function warmRub(x0, y0, x1, y1) {
  const Wm = S.warm, d = Math.hypot(x1 - x0, y1 - y0); if (!Wm || d < 0.5) return;
  const C = FROST_CELL, mg = cfg.margin, cx = x1 - cfg.bar.x + mg, cy = y1 - cfg.bar.y + mg, Rr = cfg.mittenR, amt = Math.min(0.5, d * cfg.warmRate);
  let took = 0;
  for (let j = Math.max(0, Math.floor((cy - Rr) / C)); j <= Math.min(Wm.fh - 1, Math.floor((cy + Rr) / C)); j++)
    for (let i = Math.max(0, Math.floor((cx - Rr) / C)); i <= Math.min(Wm.fw - 1, Math.floor((cx + Rr) / C)); i++) {
      const k = j * Wm.fw + i, f = Wm.fr[k]; if (f <= 0) continue;
      const dd = Math.hypot((i + 0.5) * C - cx, (j + 0.5) * C - cy); if (dd > Rr) continue;
      const nv = Math.max(0, f - amt * (1 - (dd / Rr) * 0.6)); took += f - nv; Wm.fr[k] = nv;
    }
  S.rubD = (S.rubD || 0) + d; if (d > 1) S.rubDir = Math.atan2(y1 - y0, x1 - x0);
  if (took <= 0) return;
  Wm.dirty = true; S.stepUsed = true;
  if (every('steam', 70)) fx.bubble(x1 + (R() - 0.5) * Rr, y1 - 10, 6 + R() * 10, -70 - R() * 60, 0.9 + R() * 0.6); // steam curls up off the melt
  if (every('drip', 160)) { fx.speck(x1 + (R() - 0.5) * Rr, y1 + 10, 0, 0, 160 + R() * 80, '#BFEAFF', 5); const q = fx.P[fx.P.length - 1]; if (q) q.vz = 40; }
  if (every('melt', 240)) SFX.shimmer();
  if (every('tick', 140)) buzz('tick');
  if (S.mood !== 'wow') setMood('happy', 0.6);
}
/** Mean frost left on the friend (0 = all warm). */
function warmMean() { const Wm = S.warm; if (!Wm || !Wm.body.length) return 0; let s = 0; for (const k of Wm.body) s += Wm.fr[k]; return s / Wm.body.length; }
/** The thawing friend: full colour, under the frozen look and the ice skin that the frost map still holds. */
function drawWarm(oy) {
  const b = cfg.bar, f = S.ffit, Wm = S.warm, im = happyIm(S.friend); if (!im || !f) return;
  const hop = S.thaw != null ? Math.sin(Math.min(1, (S.t - S.thaw) / 0.5) * Math.PI) : 0, sq = 1 + hop * 0.06;
  g.save(); g.translate(b.x + f.x + f.w / 2, b.y + f.y + f.h + oy - hop * 36); g.scale(1 / sq, sq); g.drawImage(im, -f.w / 2, -f.h, f.w, f.h); g.restore();
  if (!Wm) return;
  if (Wm.dirty) {
    const q = Wm.cv.getContext('2d'), d = q.createImageData(Wm.fw, Wm.fh);
    for (let k = 0; k < Wm.fr.length; k++) { d.data[k * 4] = d.data[k * 4 + 1] = d.data[k * 4 + 2] = 255; d.data[k * 4 + 3] = Math.round(Math.min(1, Wm.fr[k] * 1.15) * 255); }
    q.putImageData(d, 0, 0);
    const L = Wm.layer.getContext('2d'); L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, Wm.layer.width, Wm.layer.height);
    L.drawImage(S.frozen, cfg.margin + f.x, cfg.margin + f.y); L.drawImage(S.soap.canvas, 0, 0);
    L.globalCompositeOperation = 'destination-in'; L.imageSmoothingEnabled = true; L.drawImage(Wm.cv, 0, 0, Wm.fw * FROST_CELL, Wm.fh * FROST_CELL); L.globalCompositeOperation = 'source-over';
    Wm.dirty = false;
  }
  const fade = S.thaw != null ? Math.max(0, 1 - (S.t - S.thaw) / 0.4) : 1;
  if (fade > 0) { g.globalAlpha = fade; g.drawImage(Wm.layer, b.x - cfg.margin, b.y - cfg.margin + oy); g.globalAlpha = 1; }
}
function finishWarm() {
  if (S.thaw != null) return;
  S.score.smooth = Math.max(0, Math.min(1, 1 - warmMean())); S.thaw = S.t; S.chunkAt = S.t; // the friend hops, Tug hops with it
  const b = cfg.bar, f = S.ffit, cx = b.x + f.x + f.w / 2, cy = b.y + f.y + f.h * 0.4;
  SFX.wow(); buzz('success'); setMood('wow', 1.4); burst(cx, cy, 20, false); fx.ring(cx, cy, 90, 0.8);
  for (let i = 0; i < (quality ? 6 : 12); i++) { const a = R() * TAU; fx.twinkle(cx + Math.cos(a) * f.w * 0.45, cy + Math.sin(a) * f.h * 0.45, 14 + R() * 12, 0.7, i % 2 ? '#FF8FC0' : '#FFFFFF'); }
  S.praise = { key: 'wThaw', t: 0 };
  if (save.n === 0) beat('thaw', cx, cy); // the very first friend free: the camera leans in
}

// ---------- dress: cosy items from the tray pop onto the friend ----------
const dressOf = (id) => cfg.dress.find((d) => d.id === id);
/** The items friend fr can wear: a fish has no feet for boots, a narwhal no ears for earmuffs. */
const dressFor = (fr) => cfg.dress.filter((d) => !(fr && fr.skip || []).includes(d.id));
/** The friend's smiling picture once it is warm (its plain one until that art arrives). */
const HAPPY = new Map();
/** The smiling picture fitted onto the frozen picture's frame (bottom centre), so it lands exactly where the frozen one was. */
function happyIm(fr) {
  const base = image(fr.sprite), hp = image(fr.sprite + '_happy'); if (!base || !hp) return base;
  let c = HAPPY.get(fr.id); if (c) return c;
  c = document.createElement('canvas'); c.width = base.naturalWidth; c.height = base.naturalHeight;
  const k = Math.min(c.width / hp.naturalWidth, c.height / hp.naturalHeight), w = hp.naturalWidth * k, h = hp.naturalHeight * k, q = c.getContext('2d'); q.imageSmoothingQuality = 'high';
  q.drawImage(hp, (c.width - w) / 2, c.height - h, w, h); c.naturalWidth = c.width; c.naturalHeight = c.height;
  HAPPY.set(fr.id, c); return c;
}
const FACES = new Map();
/** A friend's smiling picture scaled to fit a box of size s (cached). */
function faceOf(fr, s) {
  const im = happyIm(fr); if (!im) return null; const key = fr.id + (im === image(fr.sprite) ? '0' : '1') + '@' + Math.round(s); let c = FACES.get(key);
  if (!c) { const k = s / Math.max(im.naturalWidth, im.naturalHeight); c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, c.width, c.height); if (FACES.size > 120) FACES.clear(); FACES.set(key, c); }
  return c;
}
/** Draw the items in worn (ids, or {id, t} with a pop age) on friend fr drawn at x, y, w x h, into context q. */
function drawWornOn(q, fr, worn, x, y, w, h) {
  for (const it of worn) {
    const id = it.id || it, d = dressOf(id), a = d && fr.at && fr.at[d.slot]; if (!a || (fr.skip || []).includes(id)) continue;
    const s = a[2] * w * (d.k || 1) * (it.t != null ? popIn(it.t) : 1);
    if (s > 2) drawCell(q, 'dress_sheet', d.cell, x + a[0] * w, y + a[1] * h + (d.dy || 0) * a[2] * w * (d.k || 1), s); // dy: the item's own offset from its slot, in its size
  }
}
/** A friend's picture with what it wears, height h, in a new canvas with room for a hat (null while its art loads). */
function dressedFriend(fr, worn, h) {
  const im = happyIm(fr); if (!im) return null;
  const w = Math.round(im.naturalWidth * h / im.naturalHeight), pad = Math.round(h * 0.14), c = document.createElement('canvas');
  c.width = w + pad * 2; c.height = h + pad * 2; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high';
  q.drawImage(im, pad, pad, w, h); drawWornOn(q, fr, worn, pad, pad, w, h); return c;
}
/** Put item id on the friend; one per body slot, at most cfg.dressMax. */
function wear(id) {
  const d = dressOf(id); if (!d || !dressFor(S.friend).includes(d)) return;
  const same = S.stamps.findIndex((q) => dressOf(q.id).slot === d.slot);
  if (same >= 0) S.stamps.splice(same, 1); else if (S.stamps.length >= cfg.dressMax) S.stamps.shift();
  S.stamps.push({ id, t: 0 }); S.stepUsed = true; S.used = true; S.lastAct = S.t;
  const b = cfg.bar, f = S.ffit, a = S.friend.at[d.slot], x = b.x + f.x + a[0] * f.w, y = b.y + f.y + a[1] * f.h;
  SFX.plop(); buzz('tap'); burst(x, y, 10, false); fx.ring(x, y, 50, 0.5); setMood('happy', 1.2);
  if (id === S.friend.fav) { setMood('wow', 1.4); for (let i = 0; i < 6; i++) fx.twinkle(x + (R() - 0.5) * 120, y + (R() - 0.5) * 80, 16, 0.7, '#FF8FC0'); }
}
/** The warm friend after Warm: full colour with what it wears, a little bounce when it gets something. */
function drawDressed(oy) {
  const b = cfg.bar, f = S.ffit, im = happyIm(S.friend); if (!im || !f) return;
  const last = S.stamps.length ? S.stamps[S.stamps.length - 1].t : 9, joy = Math.pow(Math.max(0, Math.sin(S.t * 2.2)), 10) * 0.55; // a happy little hop every few seconds
  const hop = (last < 0.4 ? Math.sin(last / 0.4 * Math.PI) : 0) + joy, breathe = 1 + Math.sin(S.t * 2.4) * 0.012 + joy * 0.05;
  g.save(); g.translate(b.x + f.x + f.w / 2, b.y + f.y + f.h + oy - hop * 18); g.scale(1 / breathe, breathe); g.translate(-f.w / 2, -f.h);
  g.drawImage(im, 0, 0, f.w, f.h); drawWornOn(g, S.friend, S.stamps, 0, 0, f.w, f.h); g.restore();
}

// ---------- a new soap ----------
function newOrder(n, enter, ready = false) {
  if (cfg.regions) { want(regionOfN(n + 1).bg); const nf = friendOf(makeOrder(n + 1).friend); want(nf.sprite); want(nf.sprite + '_happy'); } // what comes next starts loading now
  const o = makeOrder(n), b = cfg.bar, fit = fitOf(o.shape), fr = o.shape === 'friend' ? friendOf(o.friend) : null, fim = fr && image(fr.sprite), ffit = fim && friendFit(fr, fim);
  freeNext = false;
  const bar = rasterize(b.w, b.h, (q) => { roundRect(q, 0, 0, b.w, b.h, b.r); q.fill(); });
  const tpl = ffit ? friendTemplate(fr, fim, ffit) : rasterize(b.w, b.h, (q) => { q.translate(fit.ox, fit.oy); q.scale(fit.s, fit.s); q.fill(pathOf(fr ? 'free' : o.shape)); }); // a friend still loading: a soft oval until it arrives
  // free carve: everything but the small hidden core may go, so the player's own shape is the result
  const K = { protect: o.free ? cfg.core : cfg.protect, core: cfg.core, tol: o.simple ? cfg.simpleTol : cfg.tol, bevel: cfg.bevel, depth: cfg.depth, margin: cfg.margin, shadowX: cfg.shadowX, shadowY: cfg.shadowY, ice: cfg.iceAlpha, iceFog: cfg.iceFog };
  const soap = makeSoap(b.w, b.h, bar, tpl, K);
  const mb = MARBLE(o.marble);
  const sc = (S && S.soap && S.soap.canvas) || document.createElement('canvas');
  attachPaint(soap, sc, albedoOf(mb.id, b.w, b.h), mb.inner);
  const glit = (S && S.glitLayer) || document.createElement('canvas');
  glit.width = sc.width; glit.height = sc.height;
  if (enter) { ti = 1 - ti; fx.setPile(tables[ti]); } // the old pile fades out on the other table
  freshTable(tables[ti]);
  S = {
    n, order: o, friend: fr, outline: ffit ? outlineOf(tpl, b.w, b.h) : null, frozen: ffit ? frozenOf(fr, fim, ffit) : null, ffit, waitFriend: !!fr && !fim, steps: stepsOf(o, ready), si: 0, k: stepsOf(o, ready)[0], soap, fit, make: null, stamps: [], stampAnim: null, scent: null,
    stampSel: Math.max(0, cfg.stamps.findIndex((x) => x.id === o.stamp)), enter: enter ? 0.7 : 0, t: 0, idle: 0, used: false, stepUsed: false, shaveAcc: 0, islandT: 0, dirtyIsl: false,
    score: { shape: 0, smooth: 0, sparkle: 0, v: 0, stars: 0 }, edges: null, rough: 1, trim: null, glitLayer: glit, specks: [], glitCount: 0,
    gems: [], gemSel: -1, glitSel: owns('glitters', o.glitter) ? cfg.glitters.findIndex((x) => x.id === o.glitter) : ['honey', 'gold'].includes(o.marble) ? 2 : 1, lastAct: 0, added: false, // glitSel: a glitter that stands out on this soap
    charm: o.charm === null ? null : placeCharm(soap, n, o.charm), mood: 'calm', moodT: 0, reveal: null, photo: null, oopsT: 9, pileFade: enter ? 1 : 0, speed: 0, done: false,
  };
  if (isMake(S.k)) S.make = makeState(S);
  if (cfg.regions && fr) S.note = !o.rare && regIdx(n) === 12 ? { key: 'lChisel', t: 0 } : null; // the chisel's first block (a friend of the day has its gold banner)
  if (isWinterShape(o.shape) && !save.winterSeen.includes(o.shape)) {
    S.winterNew = true;
    save.winterSeen.push(o.shape);
    persist();
  }
}
/** A hidden charm: a point deep in the waste soap, and the cells around it that hide it. */
function placeCharm(soap, n, id) {
  const r = rng(77 + n), { w, h, sd } = soap;
  for (let k = 0; k < 400; k++) {
    const x = 30 + Math.floor(r() * (w - 60)), y = 30 + Math.floor(r() * (h - 60));
    if (sd[y * w + x] < -30 && soap.m[y * w + x]) {
      const cells = []; for (let yy = y - 18; yy <= y + 18; yy++) for (let xx = x - 18; xx <= x + 18; xx++) if ((xx - x) ** 2 + (yy - y) ** 2 <= 324 && soap.m[yy * w + xx]) cells.push(yy * w + xx);
      return { id, x, y, cells, state: 'hidden', t: 0 };
    }
  }
  return null;
}

// ---------- particles that need the game ----------
function burst(x, y, n, conf) {
  const k = quality ? 0.5 : 1;
  for (let i = 0; i < n * k; i++) {
    const a = R() * TAU, s = 150 + R() * 450;
    if (conf) fx.confetti(x, y, Math.cos(a) * s, Math.sin(a) * s - 300, CONF[i % CONF.length], R);
    else fx.twinkle(x + Math.cos(a) * s * 0.15, y + Math.sin(a) * s * 0.15, 10 + R() * 14, 0.5 + R() * 0.4, i % 3 ? '#FFFFFF' : '#FFE27A');
  }
}
const barXY = (x, y) => [x - cfg.bar.x, y - cfg.bar.y]; // screen → bar cells
const albAt = (cx, cy) => { const s = S.soap, i = (Math.max(0, Math.min(s.h - 1, cy | 0)) * s.w + Math.max(0, Math.min(s.w - 1, cx | 0))) * 3; return `rgb(${s.alb[i]},${s.alb[i + 1]},${s.alb[i + 2]})`; };
/** A resting place for something peeled at screen (sx, sy): beside or below the bar, never on it. */
function landing(sx, sy, dirx, diry) {
  const b = cfg.bar;
  let tx = sx + dirx * 60 + (R() - 0.5) * 120, ty = sy + diry * 40 + 40 + R() * 80;
  // land beside or below the bar, never on it
  if (tx > b.x - 10 && tx < b.x + b.w + 10 && ty < b.y + b.h + cfg.depth + 20) {
    const toL = tx - b.x, toR = b.x + b.w - tx, toB = b.y + b.h + cfg.depth - ty;
    if (toB < Math.min(toL, toR) * 1.6) ty = b.y + b.h + cfg.depth + 30 + R() * 140;
    else if (toL < toR) tx = b.x - 30 - R() * 120; else tx = b.x + b.w + 30 + R() * 120;
  }
  return [Math.max(24, Math.min(W - 24, tx)), Math.max(b.y + 10, Math.min(1230, ty))];
}
/** An ice chip flying from block cell (cx, cy) to a resting place off the block. */
/** An ice chip from block cell (cx, cy). A pick chip sprays back from the pick point, a short hop, and mostly melts
 *  away on landing; far: a chunk's break throws it clear of the block, where it rests on the deck. */
function spawnShard(cx, cy, dirx, diry, far = false) {
  const b = cfg.bar, sx = b.x + cx, sy = b.y + cy;
  let tx, ty;
  if (far) [tx, ty] = landing(sx, sy, dirx, diry);
  else { const a = Math.atan2(-diry, -dirx) + (R() - 0.5) * 1.8, d = 26 + R() * 64; tx = sx + Math.cos(a) * d; ty = sy + Math.sin(a) * d * 0.6 + 18; }
  const T = far ? 0.42 + R() * 0.2 : 0.3 + R() * 0.14;
  fx.shard(sx, sy, (tx - sx) / T, (ty - sy) / T, R() < 0.5 ? '#FFFFFF' : R() < 0.5 ? '#D6F4FF' : '#A9E2F7', R, (quality ? 0.8 : 1) * (far ? 1 : 0.85), far || R() < cfg.shardKeep);
}
/** A curl flying from bar cell (cx, cy) to a resting place off the soap. */
function spawnCurl(cx, cy, dirx, diry) {
  const b = cfg.bar, sx = b.x + cx, sy = b.y + cy, [tx, ty] = landing(sx, sy, dirx, diry);
  const z0 = 18, vz = 170 + R() * 120, T = (vz + Math.sqrt(vz * vz + 2 * 900 * z0)) / 900;
  const inner = S.soap.inner, c2 = `rgb(${inner[0] * 0.8 | 0},${inner[1] * 0.8 | 0},${inner[2] * 0.8 | 0})`;
  fx.curl(sx, sy, (tx - sx) / T, (ty - sy) / T, albAt(cx, cy), c2, R, quality ? 0.85 : 1);
  const p = fx.P[fx.P.length - 1]; if (p && p.k === 'curl') { p.z = z0; p.vz = vz; }
}

// ---------- steps ----------
function carveAlong(ax, ay, bx, by, dt) {
  const s = S.soap, step = cfg.knifeStep, d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / step));
  S.speed = S.speed * 0.6 + (dt > 0 ? d / dt : 0) * 0.4;
  if (d > 2) { const want = Math.max(-0.45, Math.min(0.45, Math.sin(Math.atan2(by - ay, bx - ax) + Math.PI / 4) * 0.45)); S.lean = (S.lean || 0) * 0.7 + want * 0.3; } // the blade leans into the stroke
  const fastNow = S.speed > cfg.insideSpeed && !S.order.free;
  let removed = 0, skid = 0, nick = 0, lx = ax, ly = ay;
  for (let i = 1; i <= n; i++) {
    const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n, [cx0, cy0] = barXY(lx, ly), [cx1, cy1] = barXY(x, y);
    const res = carve(s, cx0, cy0, cx1, cy1, cfg.knifeR * (cfg.regions && !S.order.rare && cfg.regions.indexOf(regionOfN(S.n)) >= 2 ? cfg.chiselK : 1), fastNow); // from the Ice Cave on, the chisel takes bigger chips
    removed += res.removed; skid += res.skid; nick += res.nick; lx = x; ly = y;
    if (res.removed) {
      S.shaveAcc += res.removed;
      const dx = (bx - ax) / (d || 1), dy = (by - ay) / (d || 1);
      while (S.shaveAcc >= cfg.shardEvery) { S.shaveAcc -= cfg.shardEvery; spawnShard(res.cx, res.cy, dx, dy); } // ice chips spray off the pick
      if (every('puff', 90)) { const sx = cfg.bar.x + res.cx, sy = cfg.bar.y + res.cy; fx.twinkle(sx + (R() - 0.5) * 30, sy + (R() - 0.5) * 30, 8 + R() * 10, 0.35, '#FFFFFF'); }
      if (R() < 0.03) { const sx = cfg.bar.x + res.cx, sy = cfg.bar.y + res.cy, [tx, ty] = landing(sx, sy, dx, dy); fx.speck(sx, sy, 0, (tx - sx) / 0.42, (ty - sy) / 0.42, albAt(res.cx, res.cy), 7 + R() * 4); const q = fx.P[fx.P.length - 1]; if (q) q.vz = 190; } // crumbs
    }
  }
  if (removed) {
    S.dirtyIsl = true; S.stepUsed = true;
    if (every('crunch', 45)) SFX.crunch(S.speed);
    if (every('curl', 140)) SFX.curl();
    if (every('tick', 110)) buzz('tick');
    if (S.mood !== 'oops' && S.mood !== 'wow') setMood('happy', 0.6);
    checkCharm();
  }
  if (skid && !removed && every('skid', 220)) SFX.skid();
  if (nick && S.oopsT > 1) { S.oopsT = 0; SFX.oops(); buzz('warning'); setMood('oops', 1.2); shake = Math.max(shake, 0.2); }
}
function setMood(m, secs) { S.mood = m; S.moodT = secs; }
function checkCharm() {
  const c = S.charm; if (!c || c.state !== 'hidden') return;
  let gone = 0; for (const i of c.cells) if (!S.soap.m[i]) gone++;
  if (gone >= c.cells.length * 0.3) popCharm();
}
function popCharm() {
  const c = S.charm; c.state = 'out'; c.t = 0;
  for (const i of c.cells) if (S.soap.m[i]) { S.soap.m[i] = 0; if (S.soap.sd[i] < 0) S.soap.removedOut++; } // the charm's hollow comes out with it
  markDirty(S.soap, c.x - 20, c.y - 20, c.x + 20, c.y + 20); S.dirtyIsl = true;
  SFX.charm(); buzz('success'); setMood('wow', 1.6); beat('charm', cfg.bar.x + c.x, cfg.bar.y + c.y); burst(cfg.bar.x + c.x, cfg.bar.y + c.y, 24, false);
  if (!save.charms.includes(c.id)) save.charms.push(c.id);
}
function dropIslands() {
  S.dirtyIsl = false;
  const isl = takeIslands(S.soap, (list) => {
    for (const it of list) {
      // a crumb or two for a small piece; specks of the blade's edge just vanish
      if (it.cells.length < 60) { const sx = cfg.bar.x + (it.x0 + it.x1) / 2, sy = cfg.bar.y + (it.y0 + it.y1) / 2; for (let k = 0; k < Math.floor(it.cells.length / 25); k++) { const [tx, ty] = landing(sx, sy, 0, 1); fx.speck(sx, sy, 0, (tx - sx) / 0.42, (ty - sy) / 0.42, albAt(it.x0, it.y0), 6); const q = fx.P[fx.P.length - 1]; if (q) q.vz = 190; } continue; }
      const sp = islandSprite(S.soap, it), sx = cfg.bar.x - cfg.margin + sp.x, sy = cfg.bar.y - cfg.margin + sp.y;
      const b = cfg.bar, cw = sp.canvas.width, ch = sp.canvas.height, cx = sx + cw / 2, cy = sy + ch / 2, out = cx < b.x + b.w / 2 ? -1 : 1;
      // a narrow piece rests beside the bar, a wide one below it; never on the soap that is left
      let [tx, ty] = cw < 130 ? landing(cx, cy, out, 0) : [cx + out * 40, b.y + b.h + cfg.depth + 30 + ch * 0.3 + R() * 70];
      tx = Math.max(cw / 2 + 6, Math.min(W - cw / 2 - 6, tx)); ty = Math.min(1180, ty);
      const vz = 150 + R() * 50, T = (vz + Math.sqrt(vz * vz + 2 * 900 * 6)) / 900;
      fx.chunk(sp.canvas, sx, sy, (tx - cx) / T, (ty - cy) / T, R, vz);
    }
  });
  const big = isl.filter((it) => it.cells.length >= 60);
  if (big.length) {
    SFX.thud(); buzz('thud'); shake = Math.max(shake, Math.min(0.5, 0.15 + big[0].cells.length / 30000)); setMood('wow', 1.2); S.chunkAt = S.t;
    const it = big[0], cx = cfg.bar.x + (it.x0 + it.x1) / 2, cy = cfg.bar.y + (it.y0 + it.y1) / 2; // a crack flash and a spray of chips where it broke
    fx.ring(cx, cy, 40, 0.35); for (let k = 0; k < (quality ? 4 : 8); k++) { const a = R() * TAU; spawnShard(it.x0 + (it.x1 - it.x0) * R(), it.y0 + (it.y1 - it.y0) * R(), Math.cos(a), Math.sin(a), true); }
  }
  if (isl.length) checkCharm();
}
/** A tuning value, with the first soap's lighter override (cfg.firstSoap) so the very first order ends in about 40 s. */
function tuneOf(k) { const f = cfg.firstSoap; return S.order && S.order.n === 0 && f && f[k] != null ? f[k] : cfg[k]; }
function finishCarve() {
  if (S.trim) return;
  if (S.dirtyIsl) dropIslands();
  const sh = shapeScore(S.soap); S.score.shape = S.order.free ? 1 : sh.shape;
  if (isWinterShape(S.order.shape) && !S.winterJingled) { S.winterJingled = true; SFX.winter(); }
  dropRibbon(); pen = null;
  if (S.order.free) { if (S.charm && S.charm.state === 'hidden') popCharm(); nextStep(); return; } // the player's shape stays as carved
  S.trim = { y: -1, t: 0 }; SFX.step();
}
function stepTrim(dt) {
  const tr = S.trim; tr.t += dt;
  const ny = Math.min(S.soap.h, Math.floor(S.soap.h * tr.t / 0.7));
  if (ny > tr.y) {
    const n = trimRows(S.soap, tr.y + 1, ny);
    for (let k = 0; k < Math.min(4, Math.ceil(n / 400)); k++) {
      for (let tries = 0; tries < 8; tries++) { const x = Math.floor(R() * S.soap.w), y = Math.min(S.soap.h - 1, ny); if (S.soap.sd[y * S.soap.w + x] < 0) { spawnShard(x, y, x < S.soap.w / 2 ? -1 : 1, 0.3); break; } }
    }
    if (n && every('crunch', 60)) SFX.crunch(900);
    if (every('trimTw', 70)) fx.twinkle(cfg.bar.x - cfg.margin + R() * (cfg.bar.w + cfg.margin * 2), cfg.bar.y + ny, 10 + R() * 8, 0.5); // glints along the sweep
    tr.y = ny;
  }
  if (tr.t >= 0.75) {
    if (S.order.n === 0) S.score.shape = shapeScore(S.soap).shape; // the first soap's trim finishes the carving, so the shape is scored on what it leaves
    S.trim = null; if (S.charm && S.charm.state === 'hidden') popCharm(); nextStep(); }
}
/** On to the next step of the recipe: a chime, a burst and a coin from the finished step, then its own setup. */
function nextStep() {
  const [x, y] = stepPos(S.k);
  if (!save.learned.includes(S.k)) save.learned.push(S.k); // the hand teaches each gesture until it has been done once
  if (S.k === 'smooth') S.warm = null; // the ice is gone: from here the friend is drawn warm
  S.si = Math.min(S.steps.length - 1, S.si + 1); S.k = S.steps[S.si];
  S.idle = 0; S.stepUsed = false; S.lastAct = S.t; pen = null; SFX.step(); buzz('success');
  burst(x, y, 12, false);
  if (S.make) S.make.stepT = 0;
  pourLoop(false);
  if (S.k !== 'bath') reward(x, y, cfg.stepCoins);
  if (S.k === 'smooth' && S.friend && S.ffit) { initWarm(); for (let i = fx.P.length - 1; i >= 0; i--) { const q = fx.P[i]; if (q.k === 'shard' || q.k === 'chunk') { fx.P.splice(i, 1); fx.bake(q); } } ti = 1 - ti; freshTable(tables[ti]); fx.setPile(tables[ti]); S.pileFade = 1; SFX.swish(); } // the chips are swept off the deck
  else if (S.k === 'smooth') {
    S.edges = edgeCells(S.soap); S.rough = meanRough(S.soap, S.edges); S.rubT = 0; roughSpots();
    for (let i = fx.P.length - 1; i >= 0; i--) { const q = fx.P[i]; if (q.k === 'curl' || q.k === 'chunk') { fx.P.splice(i, 1); fx.bake(q); } } // scraps still in the air go with the old table
    ti = 1 - ti; freshTable(tables[ti]); fx.setPile(tables[ti]); S.pileFade = 1; SFX.swish(); // the scraps are swept off the table
  }
  if (S.k === 'bath') startReveal(); else persist(); // coins and learned gestures are kept even if the player leaves mid-soap
}
/** Edge cells still rough (sampled), for the chalky hint and the helper hand. */
function roughSpots() {
  const s = S.soap, out = []; let sx = 0, sy = 0;
  for (let i = 0; i < S.edges.length; i += 5) { const c = S.edges[i]; if (s.m[c] && s.rough[c] > 0.3) { const x = c % s.w, y = (c - x) / s.w; out.push([x, y, (x * 7 + y * 13) % 10 / 10]); sx += x; sy += y; } }
  const mx0 = sx / out.length, my0 = sy / out.length; // the spot nearest the middle: the middle itself may be smooth soap
  S.spots = out; S.spotC = out.length ? out.reduce((b, q) => Math.hypot(q[0] - mx0, q[1] - my0) < Math.hypot(b[0] - mx0, b[1] - my0) ? q : b) : null;
}
/** Today as a number YYYYMMDD in the player's own time zone. */
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
/** A word of praise at eye level, with a chime and sparkles. */
function praise(key) { S.praise = { key, t: 0 }; SFX.fill(2); buzz('success'); burst(cfg.bar.x + cfg.bar.w / 2, cfg.bar.y + cfg.bar.h / 2, 18, false); }
/** n coins flying from (x, y) to the counter: a small reward the player sees land. */
function reward(x, y, n) {
  if (!n || mode !== 'play') return;
  save.coins += n; coinsFlying.push({ x, y, t: 0, v: n });
}
function finishSmooth() { S.score.smooth = 1 - meanRough(S.soap, S.edges); nextStep(); }
function finishSparkle() {
  const dens = S.glitCount / Math.max(1, soapCount(S.soap) / 1000);
  S.score.sparkle = sparkleScore(dens, S.gems.length, cfg.glitterTarget);
  nextStep();
}
/** A stamp's raised picture as a size x size grid of 0..1, softened at the edges (cached). */
const STAMPS = new Map();
function stampShape(shape, size) {
  const key = shape + '@' + size; if (STAMPS.has(key)) return STAMPS.get(key);
  const m = rasterize(size, size, (q) => { const k = size * 0.86 / 100; q.translate(size * 0.07, size * 0.07); q.scale(k, k); q.fill(pathOf(shape)); });
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let s = 0, c = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const xx = x + i, yy = y + j; if (xx >= 0 && yy >= 0 && xx < size && yy < size) { s += m[yy * size + xx]; c++; } } out[y * size + x] = s / c; }
  STAMPS.set(key, out); return out;
}
/** The middle of the soap that is left (cells). */
function soapCentre(s) { let x = 0, y = 0, n = 0; for (let i = 0; i < s.m.length; i += 7) if (s.m[i]) { x += i % s.w; y += Math.floor(i / s.w); n++; } return n ? [x / n, y / n] : [s.w / 2, s.h / 2]; }
function stampTap(p) {
  const s = S.soap; let [cx, cy] = barXY(p[0], p[1]);
  if (cx < 0 || cy < 0 || cx >= s.w || cy >= s.h || !s.m[(cy | 0) * s.w + (cx | 0)]) return;
  if (S.stamps.length >= cfg.stampMax) { wiggle = { k: 'stampsfull', t: 0 }; SFX.no(); return; }
  const st = cfg.stamps[S.stampSel] || cfg.stamps[0], sh = stampShape(st.shape, cfg.stampSize), z = cfg.stampSize;
  const on = (x, y) => { let a = 0, n = 0; for (let j = 0; j < z; j += 6) for (let i = 0; i < z; i += 6) if (sh[j * z + i] > 0.5) { n++; const X = Math.round(x - z / 2 + i), Y = Math.round(y - z / 2 + j); if (X >= 0 && Y >= 0 && X < s.w && Y < s.h && s.m[Y * s.w + X]) a++; } return n ? a / n : 0; };
  for (let k = 0; k < 24 && on(cx, cy) < 0.95; k++) { const c = S.soapC || (S.soapC = soapCentre(s)); cx += (c[0] - cx) * 0.12; cy += (c[1] - cy) * 0.12; } // nudged inward so the whole picture lands on soap
  p = [cfg.bar.x + cx, cfg.bar.y + cy];
  pressStamp(s, sh, z, cx, cy);
  S.stamps.push({ id: st.id, x: cx, y: cy }); S.stampAnim = { x: p[0], y: p[1], t: 0, shape: st.shape };
  S.stepUsed = true; S.lastAct = S.t; SFX.stamp(); buzz('thud'); burst(p[0], p[1], 10, false); shake = Math.max(shake, 0.12);
}
const checkShown = () => mode === 'play' && view === 'play' && S.enter <= 0 && !S.trim && (
  (S.k === 'carve' && carvedShare(S.soap) >= (S.order.free ? 0.15 : cfg.carveCheck)) ||
  (S.k === 'smooth' && S.warm && S.thaw == null && (S.warm.mean <= cfg.warmCheck || S.rubT > cfg.warmCheckSecs)) ||
  (S.k === 'smooth' && !S.warm && (S.rough <= cfg.smoothCheck || S.rubT > cfg.smoothCheckSecs)) || (S.k === 'sparkle' && S.added) || (S.k === 'stamp' && S.stamps.length > 0));

// ---------- the bath reveal ----------
function startReveal() {
  const sc = S.soap.canvas, ph = document.createElement('canvas'); ph.width = sc.width; ph.height = sc.height;
  const q = ph.getContext('2d'); q.drawImage(sc, 0, 0); q.drawImage(S.glitLayer, 0, 0);
  for (const gm of S.gems) drawCell(q, 'gems_sheet', gemCell(gm.id), gm.x + cfg.margin, gm.y + cfg.margin, 62);
  S.photo = ph;
  if (S.friend) { const fav = S.stamps.some((q) => q.id === S.friend.fav); S.score.sparkle = Math.min(1, 0.7 + 0.12 * S.stamps.length + (fav ? 0.18 : 0)); } // Cosy: what it wears, more for its favourite
  const v = verdict(S.score.shape, S.score.smooth, S.score.sparkle);
  S.score.v = v.v; S.score.stars = S.order.free ? 0 : v.stars;
  const daily = takeDaily(cfg.retain, save, today()); // the first soap of the day also pays the daily gift
  const coins = (S.order.free ? cfg.coinPerStar : cfg.coinPerStar * v.stars * (S.order.golden ? 2 : 1)) + (daily ? daily.coins : 0);
  // a small copy for the bowl and the shelf, scaled once
  const k = 1, sm = document.createElement('canvas'); sm.width = Math.round(ph.width * k); sm.height = Math.round(ph.height * k);
  const sq = sm.getContext('2d'); sq.imageSmoothingQuality = 'high'; sq.drawImage(ph, 0, 0, sm.width, sm.height);
  // foam where the soap meets the water: the outermost edge cell in each of 56 directions, two or three bubbles each
  const e = edgeCells(S.soap), w = S.soap.w, best = new Array(56).fill(null); let mxx = 0, myy = 0;
  for (const c of e) { mxx += c % w; myy += (c - (c % w)) / w; } mxx /= e.length || 1; myy /= e.length || 1;
  for (const c of e) { const x = c % w, y = (c - x) / w, a = Math.floor(((Math.atan2(y - myy, x - mxx) + Math.PI) / TAU) * 56) % 56, d = (x - mxx) ** 2 + (y - myy) ** 2; if (!best[a] || d > best[a][2]) best[a] = [x, y, d]; }
  const foam = [];
  for (const b of best) if (b) for (let j = 0; j < 2 + (R() < 0.5); j++) { const ang = Math.atan2(b[1] - myy, b[0] - mxx), o = 4 + R() * 12; foam.push([(b[0] + Math.cos(ang) * o + cfg.margin) * k, (b[1] + Math.sin(ang) * o + cfg.margin + cfg.depth * 0.7) * k, 5 + R() * 9]); }
  const fim = S.friend && image(S.friend.sprite), dressed = fim && dressedFriend(S.friend, S.stamps.map((q) => q.id), Math.min(270, 250 * fim.naturalHeight / fim.naturalWidth)); // tall friends are not taller than the tub's room
  S.reveal = { t: 0, coins, small: dressed || sm, k, foam: dressed ? [] : foam, paid: false, stars: 0, bars: 0, daily, cocoa: !!dressed };
  // the save, written once per soap
  save.n++; save.coins += coins; save.stars += S.score.stars;
  if (!save.firstDay) save.firstDay = today();
  if (S.friend) save.wore[S.friend.id] = S.stamps.map((q) => q.id); // the village keeps every friend in what it wore
  if (S.order.rare) { save.rareAt.push(S.n); save.rareDay = today(); }
  if (!S.order.free && !save.made.includes(S.order.shape)) save.made.push(S.order.shape);
  S.tip = !tipShown; tipShown = true; // once a session: tomorrow brings a gift
  const entry = { fr: S.friend ? S.friend.id : undefined, wn: S.friend ? S.stamps.map((q) => q.id) : undefined, m: encodeMask(S.soap), mb: S.order.marble, g: S.glitSel, gc: S.glitCount, gems: S.gems.map((gm) => [gm.id, Math.round(gm.x), Math.round(gm.y)]), st: S.stamps.map((q) => [q.id, Math.round(q.x), Math.round(q.y)]), s: S.score.stars, sh: S.order.shape, cu: S.order.customer };
  THUMBS.set(entry, thumbFrom(dressed || sm));
  save.shelf.unshift(entry); if (save.shelf.length > 12) save.shelf.length = 12;
  if (save.fresh && ((save.fresh.k === 'marbles' && S.order.marble === save.fresh.id) || (save.fresh.k === 'glitters' && S.order.glitter === save.fresh.id) || (save.fresh.k === 'gems' && S.order.gem === save.fresh.id) || (save.fresh.k === 'stamps' && S.order.stamp === save.fresh.id))) save.fresh = null;
  save.day = Math.max(save.day || 0, today());
  taskAdd(save, 'soap', 1); taskAdd(save, 'star', S.score.stars); if (S.score.stars === 3) taskAdd(save, 'three', 1);
  persist(); submitScore();
  fizz(true);
}
const thumbFrom = (src) => { const c = document.createElement('canvas'), k = 150 / Math.max(src.width, src.height); c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(src, 0, 0, c.width, c.height); return c; };
/** Share the game: title and text only, so the host's card shows the game's current thumbnail. */
function shareGame() {
  try {
    const result = lib.share({ title: 'Ice Chip Rescue', text: T('shareDesc') });
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch (e) { /* Sharing is optional and never interrupts carving. */ }
}
const BOWL = { x: 360, y: 612, d: 520 }; // leaves three clear rows above it: stars, the verdict, the daily gift
/** Centre lines of the result's three top rows; a tall screen spreads them into the room above. */
const RES_Y = () => [158 - OFF * 0.55, 246 - OFF * 0.4, 318 - OFF * 0.2];
function stepReveal(dt) {
  const rv = S.reveal, t0 = rv.t; rv.t += dt; const t = rv.t;
  const at = (s) => t0 < s && t >= s;
  if (at(0.5)) { const st = S.score.stars, k = save.n === 1 ? 'first' : S.winterNew ? 'newShape' : st === 3 ? 'perfect' : null; if (k) beat(k, BOWL.x, BOWL.y); }
  if (at(3.0) && S.friend && !S.order.rare && regIdx(S.n) % 6 === 5) { // the sixth friend home: the region is saved; the 36th warms the whole valley
    rv.region = regionOfN(S.n); rv.finale = regIdx(S.n) === REGS().length - 1; beat(rv.finale ? 'finale' : 'region', 360, 640); SFX.winter(); burst(360, 400, cfg.confetti, true);
    if (rv.finale) { rv.hold = true; for (let i = 0; i < 3; i++) setTimeout(() => { if (S && S.reveal === rv) { burst(160 + i * 200, 300 + (i % 2) * 120, cfg.confetti, true); SFX.wow(); } }, 700 + i * 650); }
  }
  if (at(1.0) && S.order.rare) { burst(360, 420, cfg.confetti, true); SFX.wow(); } // a friend of the day: gold confetti
  // the cocoa gets no soap bubbles or water rings: over the mug or the friend's face they read as a film
  if (at(0.55)) { SFX.plop(); buzz('thud'); if (rv.cocoa) { for (let i = 0; i < 10; i++) fx.twinkle(BOWL.x - 40 + (R() - 0.5) * 360, BOWL.y - 60 + (R() - 0.5) * 40, 14 + R() * 8, 0.7, i % 2 ? '#FFE27A' : '#FFFFFF'); } else { fx.ring(BOWL.x, BOWL.y, 120, 1.2); fx.ring(BOWL.x, BOWL.y, 80, 0.9); for (let i = 0; i < 18; i++) fx.bubble(BOWL.x + (R() - 0.5) * 300, BOWL.y + 60 + R() * 120, 6 + R() * 12, -40 - R() * 80, 1.4 + R()); } }
  if (t > 0.6 && t < 3.5 && !rv.cocoa && every('bub', 90)) { fx.bubble(BOWL.x + (R() - 0.5) * 340, BOWL.y + 100 + R() * 80, 5 + R() * 12, -50 - R() * 70, 1.5 + R()); if (R() < 0.4) SFX.pop(); }
  if (t > 0.8 && !rv.cocoa && every('ring', 900)) fx.ring(BOWL.x, BOWL.y, 150 + R() * 30, 1.4);
  if (S.order.free) { if (at(1.0)) { setMood('wow', 9); SFX.wow(); burst(360, 520, cfg.confetti, true); } }
  else {
    if (at(1.0)) setMood(S.score.stars >= 2 ? 'happy' : 'calm', 9);
    for (let i = 0; i < 3; i++) if (at(1.1 + i * 0.45)) { rv.bars = i + 1; SFX.fill(i); }
    for (let i = 0; i < S.score.stars; i++) if (at(2.6 + i * 0.28)) { rv.stars = i + 1; SFX.star(i); buzz('tap'); burst(starXY(i)[0], starXY(i)[1], 10, false); }
    if (at(2.6 + S.score.stars * 0.28 + 0.1) && S.score.stars >= 2) { SFX.wow(); burst(360, 300, cfg.confetti * (S.score.stars === 3 ? 1 : 0.5), true); buzz('success'); }
  }
  if (at(3.4)) { const n = Math.min(12, Math.ceil(rv.coins / 5)); for (let i = 0; i < n; i++) coinsFlying.push({ x: 360 + (R() - 0.5) * 80, y: RES_Y()[2], t: -i * 0.06, v: rv.coins / n }); rv.paid = true; }
  if (at(3.9)) { rv.flash = 0; SFX.shutter(); buzz('tap'); } // a photo for the shelf
  if (rv.flash !== undefined) rv.flash += dt;
  if (t > Math.max(3.4, rv.from || 0) + tuneOf('revealSeconds') && view === 'play' && !rv.hold) nextOrder(); // stars and coins take 3.4 s, then the soap is shown off; letting go of the handle starts the wait again
}
const DAILY_TEXT = 212; // room for the daily gift's words between its seven dots and its coin
const starXY = (i) => [360 + (i - 1) * 110, RES_Y()[0]];
function nextOrder() {
  fizz(false);
  if (!save.ftue) { save.ftue = true; persist(); } // the first soap went all the way round: the lesson is done
  if (save.giftDue) return showGift();
  newOrder(save.n, true);
}
function showGift() { gift = { taps: 0, t: 0, open: -1, item: null }; view = 'gift'; pen = null; }
/** Dots filled on the gift pill: all of them while a gift waits. */
const giftDots = () => (save.giftDue ? cfg.giftEvery : Math.floor(cfg.giftEvery * save.box / boxNeed(cfg.retain, save)));
/** What the gift box holds: by turns the next locked thing (stamps, glitter, gems, marbles in turn) and coins. */
function pickGift() {
  if (save.gifts % 2) return { k: 'coins', n: cfg.retain.boxCoins };
  const kinds = ['stamps', 'glitters', 'gems', 'marbles'];
  for (let i = 0; i < 4; i++) { const k = kinds[(save.gifts + i) % 4], it = cfg[k].find((x) => x.shop && !owns(k, x.id)); if (it) return { k, id: it.id }; }
  return { k: 'coins', n: cfg.giftCoins };
}
function openGift() {
  const it = pickGift(); gift.item = it; gift.open = 0; beat('gift', 360, 640); save.gifts++; save.giftDue = false;
  if (it.k === 'coins') { save.coins += it.n; coinShown = save.coins; } else { save.owned[it.k].push(it.id); save.fresh = { k: it.k, id: it.id }; }
  SFX.unlock(); SFX.wow(); buzz('success'); burst(360, 600, cfg.confetti, true); persist();
}
function giftTap() {
  if (gift.open < 0) { gift.taps++; gift.hit = 0; SFX.pop(); buzz('tap'); shake = Math.max(shake, 0.15); burst(360, 640, 8, false); if (gift.taps >= 3) openGift(); return; }
  if (gift.open > 0.8) { view = 'play'; gift = null; SFX.pick(); newOrder(save.n, true); }
}

// ---------- layout ----------
// the top row sits on one 8 px grid: 16 px margins and gaps all round, every pill and button 96 tall, centred on y 64
const MUTE = () => ({ x: mx(608, 96), y: 16 - OFF, s: 96 }), SHELFB = () => ({ x: mx(496, 96), y: 16 - OFF, s: 96 });
const CHECK = () => ({ x: mx(564, 112), y: 740, s: 112 });
const NEXT = { x: 360, y: 1028, r: 56 }, GIFT_NEXT = { x: 360, y: 960, r: 56 }; // the result row's centre line (y 1028): share | next | peek
/** The icons of the current part of the recipe (making, or finishing) and where step k's icon sits. */
const phaseList = (k = S.k) => S.steps.filter((q) => isMake(q) === isMake(k));
const STEP_Y = 151, STEP_R = (n, on) => (n > 5 ? (on ? 28 : 24) : on ? 30 : 26); // icon row and its word row fit between the top row and the prompt
const STEP_KEY = (k) => 's' + k[0].toUpperCase() + k.slice(1);
const stepPos = (k) => { const list = phaseList(k), n = list.length, i = Math.max(0, list.indexOf(k)), sp = Math.min(96, 560 / Math.max(1, n - 1)); return [mx(360 + (i - (n - 1) / 2) * sp), STEP_Y]; };
const GIFTB = () => ({ x: mx(248, 232), y: 16 - OFF, w: 232, h: 96 });
const SHAREB = () => (view === 'photo' ? { x: 240, y: 984, w: 240, h: 84 } : { x: mx(24, 240), y: 986, w: 240, h: 84 }); // beside the big next button (centred under a shelf photo), above the bottom 15%
const TRAY_DY = 80; // the tray and the task chips sit lower under the taller ice block
const slotXY = (row, j) => [mx(146 + j * 98), (row ? 1041 : 955) + TRAY_DY]; // six slots after an 84 px column for each row's word; two 78 px rows, 8 px apart
const TRAY_R = { stamps: 40, glitters: 34, gems: 35, dress: 40 };
const oneRow = (it) => it.k === 'stamps' || it.k === 'dress'; // a single tray row, centred
/** Where one tray item is drawn, as rectangles [x0, y0, x1, y1]: its 98x78 cell, its picture, and for a locked one its padlock and price (picture above, price below, all inside the cell). */
function trayCell(row, it) {
  const [x0, y0] = slotXY(row, it.j), x = it.k === 'dress' ? mx(dressPanel().cx + (it.j - (dressFor(S.friend).length - 1) / 2) * 118) : x0, y = it.k === 'stamps' || it.k === 'dress' ? 998 + TRAY_DY : y0, r = it.locked ? 22 : TRAY_R[it.k], cy = it.locked ? y - 13 : y;
  const c = { x, y, cy, sc: r / TRAY_R[it.k], cell: [x - 49, y - (oneRow(it) ? 43 : 39), x + 49, y + (oneRow(it) ? 43 : 39)], icon: [x - r, cy - r, x + r, cy + r] };
  if (it.locked) { c.lock = [x + 12, cy - 22, x + 32, cy]; c.tag = [x - 40, y + 9, x + 40, y + 39]; }
  return c;
}
/** The tray panel for a dress row: a full row of five fills the tray; fewer items get a panel sized to them, centred,
 * so a short row never leaves an empty band between the word and the items. */
function dressPanel() {
  const n = S && S.friend ? dressFor(S.friend).length : 5; if (n >= 5) return { x: 14, w: 692, cx: 388 };
  const w = 128 + n * 118, x = 360 - w / 2; return { x, w, cx: x + 104 + n * 59 };
}
/** Every item of the tray on show with its rectangles (for the layout checks). */
const trayRects = () => trayItems().flatMap((list, row) => list.map((it) => ({ id: it.k + ':' + it.id, ...trayCell(row, it) })));
const ORDER = () => ({ x: mx(480, 216), y: 208, w: 216, h: 176 }); // right column of the top grid, clear of the board
/** The shelf screen's rows are placed for a 720x1280 screen; a taller screen spreads them upward to fill the height (the buttons stay put). */
const SHELF_END = 1108;
const SY = (y) => 1088 - (1088 - y) * (942 + OFF) / 942;
const SHELF_CELL = (i) => [mx(30 + (i % 4) * 168, 150), SY(204 + Math.floor(i / 4) * 182)];
const CHARM_XY = (i) => [mx(80 + i * 80), SY(828)], SHOP_XY = (j) => [mx(150 + j * 140), SY(936)];
const LANGB = () => (cfg.regions ? GIFTB() : { x: freeOpen() ? mx(30, 300) : 210, y: 1004, w: 300, h: 84 }), // the village keeps it in the top row, where the gift pill sits during play
  FREEB = () => ({ x: mx(390, 300), y: 1004, w: 300, h: 84 }); // alone, the language button sits in the middle
const inDisc = (b, p) => Math.hypot(p[0] - b.x - b.s / 2, p[1] - b.y - b.s / 2) <= b.s / 2 + 8;
const inRect = (b, p) => p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h;
const gemCell = (id) => { const gm = cfg.gems.find((x) => x.id === id); return gm ? gm.cell : 0; };
const trayShown = () => mode === 'play' && view === 'play' && S.enter <= 0 && (S.k === 'sparkle' || S.k === 'stamp' || makeTray(S.k));
const freeOpen = () => !cfg.friends && save.n >= cfg.freeAfter; // the ice game has no free carve

// ---------- little tasks: two chips under the board, each with a next one; a finished chip pays by itself ----------
/** Chip i of the task row: two equal pills on the 16 px grid, in the tray's place while no tray shows. */
const TASKB = (i) => ({ x: mx(16 + i * 352, 336), y: 976 + TRAY_DY + OFF * 0.35, w: 336, h: 96 });
/** Columns inside a chip, as offsets from its leading edge: icon, words and bar, coin, pay. 16 px clear at both ends. */
const TASK_COL = { icon: 52, text: [88, 232], bar: [88, 188], count: 212, coin: 252, pay: [270, 320] };
const TASK_KEY = { soap: 'tSoap', star: 'tStar', gem: 'tGem', three: 'tThree' };
const tasksShown = () => view === 'play' && save.ftue && S && S.k !== 'bath' && !trayShown();
function stepTasks(dt) {
  if (claim) { claim.t += dt; if (claim.t > 1.3) claim = null; return; }
  if (!tasksShown() || S.enter > 0) return;
  const i = save.tasks.findIndex((t) => t.n >= t.of); if (i < 0) return;
  const t = save.tasks[i], b = TASKB(i), n = Math.min(8, Math.ceil(t.coins / 5));
  claim = { i, t: 0, old: t }; save.coins += t.coins; taskNext(cfg.retain, save, t); persist(); // paid and replaced at once, so a reload can never pay twice; the chip shows the finished one a moment longer
  for (let j = 0; j < n; j++) coinsFlying.push({ x: b.x + b.w / 2 + (R() - 0.5) * 120, y: b.y + b.h / 2, t: -j * 0.06, v: t.coins / n });
  SFX.step(); buzz('success'); burst(b.x + b.w / 2, b.y + b.h / 2, 16, true); fx.ring(b.x + b.w / 2, b.y + b.h / 2, 70, 0.7);
}
function taskIcon(k, x, y, r) {
  if (k === 'gem') { if (!drawCell(g, 'gems_sheet', 0, x, y, r * 2)) glossDisc(g, x, y, r * 0.7, '#FF4D6D'); return; }
  if (k === 'soap' && cellCanvas('friend_pip', 0, r * 2.6)) { const c = cellCanvas('friend_pip', 0, r * 2.6); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#D6F0FF'; g.fill(); g.clip(); g.drawImage(c, x - c.width / 2, y - r * 1.05); g.restore(); return; } // a friend to free
  if (k === 'soap') { g.fillStyle = '#E2589A'; roundRect(g, x - r * 0.8, y - r * 0.5 + 5, r * 1.6, r * 1.1, r * 0.3); g.fill(); g.fillStyle = '#FF9EC4'; roundRect(g, x - r * 0.8, y - r * 0.6, r * 1.6, r * 1.1, r * 0.3); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; roundRect(g, x - r * 0.55, y - r * 0.42, r * 0.7, r * 0.22, r * 0.11); g.fill(); return; }
  starPath(x, y + 1, r); g.fillStyle = '#FFD23F'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#E59A00'; g.stroke();
  if (k === 'three') words('3', x, y + 3, 24, 30, '#8A5200');
}
/** The bottom strip: the next friend waiting on Tug's sled, frozen, and the region's six-friend progress. */
const SLED = () => ({ x: 16, y: 1176 + OFF * 0.6, w: 688, h: 88 });
function drawSled() {
  const b = SLED(), no = S.order.rare && !save.rareAt.includes(S.n) ? { ...makeOrder(S.n + 1), friend: REGS()[regIdx(S.n) % REGS().length].id, rare: false } : makeOrder(S.n + 1), nf = friendOf(no.friend), cy = b.y + b.h / 2, at = (dx) => (rtl() ? b.x + b.w - dx : b.x + dx);
  glossPill(g, b.x, b.y, b.w, b.h, no.rare ? '#FFF3C4' : '#FFFFFF', no.rare ? '#FFD23F' : '#9FDCF5'); // a friend of the day rides a golden sled
  const c = cellCanvas(nf.sprite, 0, 60), px = at(56); // the next friend in a small ice cube
  g.save(); roundRect(g, px - 32, cy - 32, 64, 64, 14); g.fillStyle = '#CDEFFF'; g.fill(); g.clip(); if (c) g.drawImage(c, px - c.width / 2, cy - 28); g.fillStyle = 'rgba(150,210,240,0.5)'; g.fillRect(px - 32, cy - 32, 64, 64); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(px - 26, cy - 26, 8, 30); g.restore();
  g.lineWidth = 3; g.strokeStyle = '#FFFFFF'; roundRect(g, px - 32, cy - 32, 64, 64, 14); g.stroke();
  words(T(no.rare ? 'fotd' : 'lNextFr'), at(212), cy - 15, 20, 220, no.rare ? '#C07A00' : '#2B78B8'); words(T(nf.name), at(212), cy + 17, 26, 220, PLUM);
  const rg = regionOfN(S.n), done = regIdx(S.n) % 6; // six friends to a region; dots fill as they are saved
  words(T(rg.name), at(560), cy - 15, 20, 220, '#2B78B8');
  for (let i = 0; i < 6; i++) { const dx = at(560 + (i - 2.5) * 30); g.fillStyle = i < done ? '#3EC5FF' : i === done ? '#FFFFFF' : 'rgba(74,35,102,0.16)'; g.beginPath(); g.arc(dx, cy + 18, i === done ? 11 : 9, 0, TAU); g.fill(); if (i === done) { g.lineWidth = 3; g.strokeStyle = '#3EC5FF'; g.stroke(); } }
}
/** Under the result: the Snowy Yard with this region's rescued friends, and the new friend walking in to join them. */
const YARD = new Map();
function drawYard(t) {
  const sb = SLED(), y0 = 1112, b = { x: 16, y: y0, w: 688, h: sb.y + sb.h - y0 }, ri = regIdx(S.n), rg = S.order.rare ? null : regionAt(ri), done = rg ? ri % 6 : 0, hh = Math.min(170, b.h - 92); // tall enough to read, short enough to stay under the Snowy Yard label
  g.save(); g.globalAlpha = Math.min(1, (t - 1.2) * 3);
  const bg = image(rg ? rg.bg : 'bg_snowy_yard') || image('bg_snowy_yard'), yl = rg ? T(rg.name) : T('fotd'); g.save(); roundRect(g, b.x, b.y, b.w, b.h, 28); g.fillStyle = '#E8F6FF'; g.fill(); g.clip();
  if (bg) { const k = b.w / bg.naturalWidth, ih = bg.naturalHeight * k; g.drawImage(bg, b.x, b.y - ih * 0.3, b.w, ih); } // the yard's own snowy cabin and fence behind the friends
  const snow = g.createLinearGradient(0, b.y + b.h - 70, 0, b.y + b.h); snow.addColorStop(0, 'rgba(255,255,255,0)'); snow.addColorStop(0.5, 'rgba(255,255,255,0.9)'); snow.addColorStop(1, '#F2FAFF');
  g.fillStyle = snow; g.fillRect(b.x, b.y + b.h - 70, b.w, 70); g.restore();
  g.lineWidth = 5; g.strokeStyle = '#FFFFFF'; roundRect(g, b.x, b.y, b.w, b.h, 28); g.stroke();
  g.font = `800 22px ${FONT}`; const lw = Math.min(320, g.measureText(yl).width + 48); glossPill(g, b.x + b.w / 2 - lw / 2, b.y + 8, lw, 40, rg ? '#FFFFFF' : '#FFE27A', '#9FDCF5'); words(yl, b.x + b.w / 2, b.y + 29, 22, lw - 32, rg ? '#2B78B8' : PLUM);
  const gap = Math.min(112, (b.w - 90) / (done + 1)), gx = (i) => b.x + b.w / 2 + (i - done / 2) * gap * (rtl() ? -1 : 1), foot = b.y + b.h - 14;
  for (let i = 0; i < done; i++) { // friends already home in this yard, cheering
    const fr = REGS()[(ri - done + i) % REGS().length]; if (!fr) continue;
    const wn = save.wore[fr.id] || [], key = fr.id + '|' + wn.join() + '|' + hh; // in what it wore when it was saved
    if (!YARD.has(key)) { const c0 = dressedFriend(fr, wn, hh); if (!c0) continue; YARD.set(key, c0); }
    const c = YARD.get(key), j = Math.max(0, Math.sin(t * 4 + i * 1.3)) * (t > 2.6 && t < 4 ? 10 : 2), ch = hh * 1.28, cw = c.width * ch / c.height;
    g.drawImage(c, Math.round(gx(i) - cw / 2), Math.round(foot - ch + hh * 0.14 - j), cw, ch);
  }
  const sm = S.reveal.small, wk = ease(Math.min(1, Math.max(0, (t - 1.4) / 1.4))), from = rtl() ? b.x - 60 : b.x + b.w + 60, x = from + (gx(done) - from) * wk; // the new friend walks in
  if (sm) { const h2 = hh * 1.28, w2 = sm.width * h2 / sm.height, step = wk < 1 ? Math.abs(Math.sin(t * 10)) * 8 : Math.max(0, Math.sin(t * 4)) * 4;
    g.save(); g.beginPath(); g.rect(b.x + 6, b.y, b.w - 12, b.h); g.clip(); g.translate(x, foot - step + hh * 0.14); g.rotate(wk < 1 ? Math.sin(t * 10) * 0.06 : 0); g.drawImage(sm, -w2 / 2, -h2, w2, h2); g.restore(); }
  g.restore();
}
function drawTasks() {
  for (let i = 0; i < save.tasks.length; i++) {
    const cl = claim && claim.i === i ? claim : null, t = cl && cl.t < 1.0 ? cl.old : save.tasks[i], b = TASKB(i), done = t.n >= t.of, C = TASK_COL;
    const at = (dx) => (rtl() ? b.x + b.w - dx : b.x + dx), cy = b.y + b.h / 2, pop = cl ? (cl.t < 1.0 ? 1 + Math.sin(Math.min(1, cl.t / 0.3) * Math.PI) * 0.08 : popIn(cl.t - 1.0)) : 1;
    g.save(); g.translate(b.x + b.w / 2, cy); g.scale(pop, pop); g.translate(-b.x - b.w / 2, -cy);
    glossPill(g, b.x, b.y, b.w, b.h, done ? '#D6F8E0' : '#FFFFFF', done ? GREEN : '#FF9CC8');
    taskIcon(t.k, at(C.icon), cy, 26);
    words(T(TASK_KEY[t.k]), at((C.text[0] + C.text[1]) / 2), b.y + 34, 24, C.text[1] - C.text[0], PLUM);
    const bw = C.bar[1] - C.bar[0], bx = rtl() ? at(C.bar[1]) : at(C.bar[0]), k = t.n / t.of;
    g.fillStyle = 'rgba(74,35,102,0.14)'; roundRect(g, bx, b.y + 56, bw, 16, 8); g.fill();
    if (k > 0) { g.fillStyle = done ? GREEN : PINK; roundRect(g, rtl() ? bx + bw - bw * k : bx, b.y + 56, Math.max(16, bw * k), 16, 8); g.fill(); }
    g.direction = 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 22px ${FONT}`; g.fillStyle = PLUM; g.fillText(`${t.n}/${t.of}`, at(C.count), b.y + 65);
    coinIcon(at(C.coin), cy, 14);
    g.font = `800 26px ${FONT}`; g.fillStyle = done ? '#1F9C4B' : PLUM; g.fillText('+' + t.coins, at((C.pay[0] + C.pay[1]) / 2), cy + 2);
    g.restore();
  }
}

// ---------- input ----------
function point(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * HV - OFF]; }
/** Where the tool works: a touch works a little above the finger, so the finger never hides it. */
const tipOf = (p, touch) => (touch && (S.k === 'carve' || S.k === 'smooth') ? [p[0], p[1] - 56] : p);
function down(p, touch) {
  startAudio(); touched = true; S.idle = 0; S.ribbon = null; // a new touch starts with a clean blade
  if (view === 'photo') { if (inRect(SHAREB(), p)) { shareGame(); return; } view = 'shelf'; photoSel = -1; SFX.pick(); return; }
  if (inDisc(MUTE(), p)) { save.muted = !save.muted; muteTouched = true; if (save.muted) { fizz(false); pourLoop(false); } music(!save.muted); SFX.pick(); persist(); return; }
  if (spotRect() && inDisc(SKIPB(), p)) { save.ftue = true; SFX.pick(); persist(); return; } // skip the lesson
  if (view === 'gift') return giftTap(); // the gift screen holds every tap until the box is opened and closed
  if (inDisc(SHELFB(), p)) { view = view === 'shelf' ? 'play' : 'shelf'; pen = null; SFX.pick(); if (view === 'shelf' && cfg.regions) openVillage(); if (view === 'shelf' && cfg.friends && save.n >= 6 && !save.learned.includes('village')) { save.learned.push('village'); persist(); } return; }
  if (view === 'shelf') return shelfTap(p);
  if (S.enter > 0 || S.trim) return;
  if (S.k === 'bath') { if (S.reveal.t > 3.5 && inRect(SHAREB(), p)) { S.reveal.from = Infinity; shareGame(); return; } /* after Share the bath waits for Next */ if (wipeGrab(p)) { S.reveal.hold = S.reveal.noAuto = true; S.reveal.wk = wipeK(p); SFX.pick(); return; } if (S.reveal.t > 1.5) { SFX.pick(); nextOrder(); } return; }
  if (checkShown() && inDisc(CHECK(), p)) { SFX.pick(); if (S.k === 'carve') finishCarve(); else if (S.k === 'smooth') { if (S.warm) finishWarm(); else finishSmooth(); } else if (S.k === 'stamp') nextStep(); else finishSparkle(); return; }
  if (isMake(S.k)) { // making: taps on the tray things, or a drag (stir, cool, swipe), or a hold (pour)
    S.used = true; S.stepUsed = true; S.lastAct = S.t;
    makeDown(S, p); if (makeTray(S.k)) return;
    pen = { x: p[0], y: p[1], px: p[0], py: p[1], t: performance.now(), touch, fx: p[0], fy: p[1] };
    return;
  }
  if (trayShown() && p[1] > 905 + TRAY_DY) return trayTap(p);
  S.used = true; S.lastAct = S.t;
  if (S.k === 'stamp' && S.friend) { setMood('happy', 0.8); SFX.pop(); return; } // a tap on the friend: a giggle
  if (S.k === 'stamp') return stampTap(p);
  if (S.k === 'sparkle') { const hit = S.gems.findIndex((gm) => Math.hypot(cfg.bar.x + gm.x - p[0], cfg.bar.y + gm.y - p[1]) < 34); if (hit >= 0) { S.gems.splice(hit, 1); SFX.pick(); return; } }
  if (S.k === 'sparkle' && S.gemSel >= 0) return gemTap(p);
  const tp = tipOf(p, touch);
  pen = { x: tp[0], y: tp[1], px: tp[0], py: tp[1], t: performance.now(), touch, fx: p[0], fy: p[1] };
  gesture(0);
}
/** The finger moved to p at time ts (the event's own time: several events can arrive in one frame on fast screens). */
function move(p, ts = performance.now()) {
  if (S && S.reveal && S.reveal.hold) { const rv = S.reveal; rv.wk = wipeK(p); if (Math.abs(rv.wk - (rv.wtick ?? rv.wk + 1)) > 0.045) { rv.wtick = rv.wk; SFX.slide(rv.wk); } return; }
  if (!pen) return;
  const tp = tipOf(p, pen.touch), now = ts, dt = Math.max(1 / 240, (now - pen.t) / 1000);
  pen.px = pen.x; pen.py = pen.y; pen.x = tp[0]; pen.y = tp[1]; pen.fx = p[0]; pen.fy = p[1]; pen.t = now; S.idle = 0; S.lastAct = S.t;
  if (DEBUG) { const a = performance.now(); gesture(dt); const pr = window.__prof; if (pr) { pr.g = (pr.g || 0) + performance.now() - a; pr.ge = (pr.ge || 0) + 1; } } else gesture(dt);
}
function up() { if (S && S.reveal) { if (S.reveal.hold && S.reveal.from !== Infinity) S.reveal.from = S.reveal.t; S.reveal.hold = false; } if (pen && S && S.k === 'carve') { if (S.dirtyIsl) dropIslands(); dropRibbon(); } if (S && isMake(S.k)) makeUp(S); pen = null; }
/** The shaving on the blade breaks off and falls to the pile. */
function dropRibbon() {
  const rb = S && S.ribbon; S.ribbon = null; if (!rb || rb.len < 18 || !pen) return;
  const sh = ribbonShape(rb.len, rb.back, 9 + Math.min(5, rb.len / 30)), inner = S.soap.inner, c2 = `rgb(${inner[0] * 0.78 | 0},${inner[1] * 0.78 | 0},${inner[2] * 0.78 | 0})`;
  const [tx, ty] = landing(pen.x, pen.y, -Math.cos(rb.back), -Math.sin(rb.back)), T = 0.5;
  fx.curl(pen.x, pen.y, (tx - pen.x) / T, (ty - pen.y) / T, rb.c, c2, R, 1, sh); SFX.curl();
}
/** The shaving still on the blade, peeling back from the tip. */
function drawRibbon() {
  const rb = S.ribbon; if (!rb || !pen || S.k !== 'carve' || rb.len < 6) return;
  const inner = S.soap.inner, c2 = `rgb(${inner[0] * 0.78 | 0},${inner[1] * 0.78 | 0},${inner[2] * 0.78 | 0})`;
  strokeCurl(g, { pts: ribbonShape(rb.len, rb.back, 0).pts, rot: 0, c: rb.c, c2, wide: 9 + Math.min(5, rb.len / 30) }, pen.x, pen.y, 1);
}
function gesture(dt) {
  if (isMake(S.k)) makeMove(S, pen.px, pen.py, pen.x, pen.y, dt);
  else if (S.k === 'carve') carveAlong(pen.px, pen.py, pen.x, pen.y, dt);
  else if (S.k === 'smooth' && S.warm) warmRub(pen.px, pen.py, pen.x, pen.y);
  else if (S.k === 'smooth') {
    const d = Math.hypot(pen.x - pen.px, pen.y - pen.py), [cx, cy] = barXY(pen.x, pen.y);
    S.rubD = (S.rubD || 0) + d; if (d > 1) S.rubDir = Math.atan2(pen.y - pen.py, pen.x - pen.px); // the squash follows the distance rubbed per frame
    const took = sponge(S.soap, cx, cy, cfg.spongeR, cfg.spongeRate, Math.min(0.06, d / 500));
    if (took > 0) {
      S.stepUsed = true;
      if (every('foam', 50)) fx.foam(pen.x + (R() - 0.5) * cfg.spongeR * 1.4, pen.y + (R() - 0.5) * cfg.spongeR * 1.4, 7 + R() * 9, 0.9 + R() * 0.8);
      if (every('squeak', 160)) SFX.squeak();
      if (every('tick', 140)) buzz('tick');
      if (every('shine', 260)) { const e = S.edges, i = e[Math.floor(R() * e.length)], x = i % S.soap.w, y = (i - x) / S.soap.w; if (Math.hypot(x - cx, y - cy) < cfg.spongeR * 1.6 && S.soap.rough[i] < 0.3) { fx.twinkle(cfg.bar.x + x, cfg.bar.y + y, 18, 0.6); SFX.shimmer(); } }
    }
  } else if (S.k === 'sparkle') {
    if (!every('shake', 35)) return;
    const gl = cfg.glitters[S.glitSel] || cfg.glitters[0];
    for (let k = 0; k < (quality ? 6 : 10); k++) { // out of the mouth, MOUTH_UP above the finger, scattering as it falls
      const a = R() * TAU, sp = Math.sqrt(R()) * 110; // spread evenly over a disc, not bunched in the middle
      fx.speck(pen.x + (R() - 0.5) * 8, pen.y + (R() - 0.5) * 8, MOUTH_UP, Math.cos(a) * sp, Math.sin(a) * sp, gl.c, 5, (lx, ly) => landGlitter(lx, ly, gl.c));
    }
    if (every('shim', 200)) SFX.glitter();
    if (every('tick', 160)) buzz('tick');
  }
}
function paintGlitterMark(q, gx, gy, c, z, winter = false) {
  const st = (ox, oy) => { q.beginPath(); q.moveTo(gx + ox, gy - z + oy); q.quadraticCurveTo(gx + ox, gy + oy, gx + z + ox, gy + oy); q.quadraticCurveTo(gx + ox, gy + oy, gx + ox, gy + z + oy); q.quadraticCurveTo(gx + ox, gy + oy, gx - z + ox, gy + oy); q.quadraticCurveTo(gx + ox, gy + oy, gx + ox, gy - z + oy); q.fill(); };
  q.fillStyle = 'rgba(74,35,102,0.28)'; st(1, 1); q.fillStyle = c; st(0, 0);
  if (winter && ((gx * 13 + gy * 7) % 3 | 0) === 0) {
    q.save(); q.strokeStyle = 'rgba(235,251,255,0.95)'; q.lineWidth = 1.15; q.lineCap = 'round'; q.beginPath();
    for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3; q.moveTo(gx + Math.cos(a) * z * 0.34, gy + Math.sin(a) * z * 0.34); q.lineTo(gx + Math.cos(a) * z * 1.18, gy + Math.sin(a) * z * 1.18); }
    q.stroke(); q.restore();
  }
  q.fillStyle = 'rgba(255,255,255,0.95)'; q.fillRect(gx - 0.8, gy - z * 0.6, 1.6, 1.6);
}
function landGlitter(x, y, c) {
  if (!S || S.k !== 'sparkle') return;
  const [cx, cy] = barXY(x, y), s = S.soap, i = (cy | 0) * s.w + (cx | 0);
  if (cx >= 0 && cy >= 0 && cx < s.w && cy < s.h && s.m[i] && s.emb[i] < 0.3) { // glitter keeps off the stamped picture
    const q = S.glitLayer.getContext('2d'), gx = cx + cfg.margin, gy = cy + cfg.margin;
    paintGlitterMark(q, gx, gy, c, 3.5 + R() * 3, isWinterShape(S.order.shape));
    S.glitCount++; S.added = true; S.stepUsed = true; if (S.specks.length < 1500) S.specks.push([x, y]);
  } else if (R() < 0.25) { const q = fx.pile.getContext('2d'); q.fillStyle = c; q.fillRect(x - 1.5, y - 1.5, 3, 3); }
}
function gemTap(p) {
  const s = S.soap, [cx, cy] = barXY(p[0], p[1]), i = (cy | 0) * s.w + (cx | 0);
  if (cx < 0 || cy < 0 || cx >= s.w || cy >= s.h || !s.m[i]) { S.gemSel = -1; return; } // a tap off the soap puts the tweezers down
  if (S.gems.length >= 3) { wiggle = { k: 'gemsfull', t: 0 }; SFX.no(); return; }
  S.gems.push({ id: cfg.gems[S.gemSel].id, x: cx, y: cy, t: 0 }); S.added = true; S.stepUsed = true; S.lastAct = S.t;
  SFX.clink(); buzz('tap'); fx.twinkle(p[0], p[1], 26, 0.6); burst(p[0], p[1], 6, false); taskAdd(save, 'gem', 1);
}
/** The two tray rows: glitter colours and gems; locked ones show a price. */
function trayItems() {
  if (S.k === 'stamp' && S.friend) return [dressFor(S.friend).map((x, j) => ({ k: 'dress', id: x.id, j, locked: false })), []];
  if (S.k === 'stamp') return [cfg.stamps.map((x, j) => ({ k: 'stamps', id: x.id, j, locked: !owns('stamps', x.id) })), []];
  return [cfg.glitters.map((x, j) => ({ k: 'glitters', id: x.id, j, locked: !owns('glitters', x.id) })), cfg.gems.map((x, j) => ({ k: 'gems', id: x.id, j, locked: !owns('gems', x.id) }))];
}
function trayTap(p) {
  const rows = trayItems();
  for (let row = 0; row < 2; row++) for (const it of rows[row]) {
    const c = trayCell(row, it); if (Math.abs(p[0] - c.x) > 49 || Math.abs(p[1] - c.y) > (oneRow(it) ? 52 : 43)) continue; // the whole cell is the button
    if (it.locked) return buy(it.k, it.id, () => select(it));
    return select(it);
  }
}
function select(it) {
  S.lastAct = S.t;
  if (it.k === 'dress') return wear(it.id);
  if (it.k === 'stamps') S.stampSel = it.j;
  else if (it.k === 'glitters') { S.glitSel = it.j; S.gemSel = -1; } else S.gemSel = it.j;
  S.used = true; SFX.pick(); buzz('tap');
}
/** Buy item id of kind for the current price, or wiggle when coins are short. */
function buy(kind, id, then) {
  const c = price();
  if (S) S.lastAct = S.t;
  if (save.coins < c) { wiggle = { k: kind + id, t: 0 }; coinPulse = 1; coinShake = 0.5; SFX.no(); buzz('error'); return false; }
  save.coins -= c; coinShown = save.coins; save.buys++; save.owned[kind].push(id); save.fresh = { k: kind, id };
  SFX.unlock(); buzz('success'); burst(360, 640, 30, true); persist();
  if (then) then();
  return true;
}
function shelfTap(p) {
  if (cfg.friends && villageTap(p)) return;
  if (inRect(LANGB(), p)) { lang = save.lang = LANGS[(LANGS.indexOf(lang) + 1) % LANGS.length]; SFX.pick(); persist(); return; }
  if (freeOpen() && inRect(FREEB(), p)) { freeNext = true; view = 'play'; SFX.unlock(); if (S.si === 0 && !S.used) newOrder(save.n, true); return; } // an untouched soap turns free now, else the next one
  const shop = cfg.marbles.filter((m) => m.shop);
  for (let j = 0; j < shop.length; j++) { const [x, y] = SHOP_XY(j); if (Math.hypot(p[0] - x, p[1] - y) < 52 && !owns('marbles', shop[j].id)) return buy('marbles', shop[j].id); }
  for (let i = 0; i < save.shelf.length; i++) { const [x, y] = SHELF_CELL(i); if (Math.abs(p[0] - x - 75) < 80 && Math.abs(p[1] - y - 70) < 90) { photoSel = i; view = 'photo'; SFX.pick(); return; } }
}
function bindInput() {
  if (cv.__bound) return; cv.__bound = true;
  // a finger whose lift never arrived (the app took the gesture) must not lock out every later touch; any new finger
  // takes over, since the browser may still count the lost one as down
  // a second pointerdown while one is held means its lift was lost; Android then reuses the same id for the next finger,
  // so even a down with the held id is a new touch
  cv.addEventListener('pointerdown', (e) => { if (mode !== 'play') return; if (penId !== null) { penId = null; up(); } penId = e.pointerId; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } down(point(e), e.pointerType !== 'mouse'); });
  cv.addEventListener('pointermove', (e) => { if (e.pointerId !== penId || mode !== 'play') return; const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (evs.length > 1) for (const c of evs) move(point(c), c.timeStamp); else move(point(e), e.timeStamp); });
  const end = (e) => { if (e.pointerId !== penId) return; penId = null; up(); startAudio(); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
  addEventListener('blur', () => { if (penId !== null) { penId = null; up(); } }); // the page lost focus mid-touch: the lift will never come
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });
}

// ---------- update ----------
function update(dt) {
  bootT += dt;
  if (!restAsked && (bootT > 3 || ready('bg_snowy_yard'))) { restAsked = true; loadRest(); } // the rest waits until the first picture is in
  if (!S) return;
  if (fx) fx.step(dt);
  if (shake > 0) shake = Math.max(0, shake - dt * 1.8);
  coinPulse = Math.max(0, coinPulse - dt * 2.5); if (wiggle && (wiggle.t += dt) > 0.5) wiggle = null;
  for (let i = coinsFlying.length - 1; i >= 0; i--) { const c = coinsFlying[i]; c.t += dt; if (c.t > 0.7) { coinsFlying.splice(i, 1); coinShown = Math.min(save.coins, coinShown + c.v); coinPulse = 1; SFX.coin(); } }
  if ((!coinsFlying.length && !(S.reveal && !S.reveal.paid)) || view !== 'play') coinShown = save.coins;
  coinShake = Math.max(0, coinShake - dt);
  if (mode !== 'play') { S.t += dt; return; }
  if (S.waitFriend && !S.used && S.enter <= 0 && image(S.friend.sprite)) { newOrder(S.n, false, true); chromeKey = ''; } // the friend's picture arrived: build its real outline
  S.t += dt; S.oopsT += dt;
  if (S.pileFade > 0) S.pileFade = Math.max(0, S.pileFade - dt * 2);
  if (S.charm && S.charm.state === 'out') S.charm.t += dt;
  if (S.praise) S.praise.t += dt;
  if (S.note && S.enter <= 0) S.note.t += dt;
  S.rub = (S.rub || 0) * 0.7 + ((S.rubD || 0) / Math.max(dt, 1e-3)) * 0.3; S.rubD = 0; // the sponge springs back when the finger rests
  if (S.enter > 0) { S.enter = Math.max(0, S.enter - dt); return; }
  if (S.moodT > 0 && (S.moodT -= dt) <= 0 && S.k !== 'bath') S.mood = 'calm';
  if (vilTap) vilTap.t += dt;
  if (view === 'gift') { gift.t += dt; if (gift.open >= 0) gift.open += dt; gift.hit = (gift.hit ?? 1) + dt; }
  if (view !== 'play') { S.lastAct += dt; S.idle = 0; return; } // time on the shelf does not count as waiting
  if (!pen) S.idle += dt;
  // dev:start
  if (window.__noBox) save.box = 0; // tests: no gift box unless a test asks for one
  // dev:end
  if (S.idle < 10 && !save.giftDue && boxAdd(cfg.retain, save, dt)) { save.giftDue = true; giftPop = 0; SFX.unlock(); buzz('success'); } // the gift box fills while playing; it opens after this soap
  giftPop += dt; stepTasks(dt);
  if (S.trim) { stepTrim(dt); return; }
  if (isMake(S.k)) makeUpdate(S, dt);
  else if (S.k === 'carve') {
    if ((S.islandT += dt) > 0.25 && S.dirtyIsl) { S.islandT = 0; dropIslands(); }
    const cs = carvedShare(S.soap);
    if (!S.order.free && !S.trim) { if (cs >= 0.5 && !S.mile) { S.mile = 1; praise('great'); } else if (cs >= 0.8 && S.mile === 1) { S.mile = 2; praise('almost'); } }
    if (S.stepUsed && S.idle < 3) S.carveT = (S.carveT || 0) + dt; // carving time, for the first soap's time cap
    const capped = S.order.n === 0 && cfg.firstSoap && !pen && S.carveT >= cfg.firstSoap.carveSecs && cs >= cfg.firstSoap.carveMin; // only between strokes: a stroke in progress is never cut short
    if (capped && cs < tuneOf('carveDone')) praise('great'); // the first soap: the knife sweeps off what is left, with a cheer
    if (cs >= (S.order.free ? 2 : tuneOf('carveDone')) || capped) finishCarve();
  } else if (S.k === 'smooth' && S.warm) {
    if (pen) S.rubT += dt;
    if (every('warmMean', 120)) S.warm.mean = warmMean();
    if (S.thaw == null && S.warm.mean <= tuneOf('warmDone')) finishWarm();
    if (S.thaw != null && S.t - S.thaw > 0.9) nextStep();
  } else if (S.k === 'smooth') {
    if (every('rough', 150)) { S.rough = meanRough(S.soap, S.edges); roughSpots(); }
    if (pen) S.rubT += dt;
    if (S.rough <= tuneOf('smoothDone')) finishSmooth();
  } else if (S.k === 'stamp') {
    if (S.stampAnim) S.stampAnim.t += dt;
    if (S.friend) for (const q of S.stamps) q.t += dt;
    const most = S.friend ? cfg.dressMax : cfg.stampMax;
    if (S.stamps.length && !pen && S.t - S.lastAct > (S.stamps.length >= most ? 1.2 : cfg.sparkleAuto)) nextStep();
  } else if (S.k === 'sparkle') {
    if (S.added && !pen && S.t - S.lastAct > tuneOf('sparkleAuto')) finishSparkle();
    if (S.specks.length && every('twk', quality ? 120 : 50)) { const sp = S.specks[Math.floor(R() * S.specks.length)]; fx.twinkle(sp[0], sp[1], 6 + R() * 6, 0.45); }
    for (const gm of S.gems) gm.t += dt;
  } else if (S.k === 'bath') stepReveal(dt);
}

// ---------- draw ----------
const booting = () => bootT < 2.5 && !settled() && !ready('bg_snowy_yard');
/** The table art with its vignette, made once (again when the painted table arrives). */
/** The scenery behind the block: the region of the friend being freed. */
const bgNow = () => (cfg.regions ? regionOfN(S ? S.n : save.n).bg : 'bg_snowy_yard');
function makeBase() {
  ext = ext || document.createElement('canvas'); ext.width = W; ext.height = HV;
  const q = ext.getContext('2d');
  const id = bgNow(), tb = drawTable(q, W, HV, id);
  if (!tb) { const gr = q.createLinearGradient(0, 0, 0, HV); gr.addColorStop(0, '#FFE1B8'); gr.addColorStop(1, '#F7C98F'); q.fillStyle = gr; q.fillRect(0, 0, W, HV); q.fillStyle = '#BFF0DD'; roundRect(q, 60, 300 + OFF, 600, 720, 40); q.fill(); }
  q.drawImage(vignette(W, HV), 0, 0);
  base = base || document.createElement('canvas'); base.width = W; base.height = H;
  base.getContext('2d').drawImage(ext, 0, -OFF); // the game's own 1280 high slice of the same picture, so there is no seam
  base.__prev = tb === 'preview'; base.__plain = tb !== true; base.__bg = id;
}
/** A table canvas back to the bare table: the pile of shavings lands on it. */
function freshTable(c) { if (!base) makeBase(); c.getContext('2d').drawImage(base, 0, 0); }
function drawBack() {
  if (!base || (base.__plain && (ready(bgNow()) || (base.__prev && ready('bg_snowy_yard')) || (!base.__prev && previewIn()))) || (base.__bg !== bgNow() && ready(bgNow()))) { makeBase(); for (const c of tables) freshTable(c); } // a new region's scenery swaps in once it has loaded
  g.drawImage(tables[ti], 0, 0);
  if (S && S.pileFade > 0) { g.globalAlpha = S.pileFade; g.drawImage(tables[1 - ti], 0, 0); g.globalAlpha = 1; }
}
function draw() {
  g.setTransform(RES, 0, 0, RES, 0, 0);
  if (!ext) makeBase(); g.drawImage(ext, 0, 0); // the table above and below the game, and under a moving camera
  g.setTransform(RES, 0, 0, RES, 0, OFF * RES);
  if (shake > 0 && !reduced()) { const k = shake * shake * 10; g.translate((R() - 0.5) * k, (R() - 0.5) * k); }
  if (cineCamera()) g.drawImage(ext, 0, -OFF); // a camera off centre shows past the game's edges
  drawBack();
  if (!S) return;
  if (S.k === 'bath') { drawBath(); drawWipe(); }
  else if (isMake(S.k)) { paint(S.soap); drawMake(g, S); }
  else drawWork();
  fx.draw(g);
  if (S.k !== 'bath' && view === 'play') { drawRibbon(); drawTool(); }
  g.setTransform(RES, 0, 0, RES, 0, OFF * RES);
  cineVignette();
  drawSpot();
  for (const c of coinsFlying) { if (c.t < 0) continue; const k = ease(c.t / 0.7), [tx, ty] = [rtl() ? mx(16, 216) + 180 : 52, 64 - OFF]; const end = Math.max(0, (k - 0.75) / 0.25); coinIcon(c.x + (tx - c.x) * k, c.y + (ty - c.y) * k - Math.sin(k * Math.PI) * 120, 22 - end * 8); } // drawn under the top row: a coin shrinks and slips behind the coin pill, never over it
  drawChrome();
  if (view === 'play') {
    if (S.k !== 'bath') drawRing();
    drawCharm(); drawPerfect();
    if (checkShown()) drawCheck();
    if (trayShown()) drawTray();
    if (tasksShown()) drawTasks();
    if (S.friend && S.k !== 'bath') drawSled();
    if (handShown()) drawHand();
    if (S.k === 'bath') drawResult();
  } else if (view === 'gift') drawGift();
  else drawShelf();
  drawSpotTop();
  drawVilHint();
}
/** FTUE steps 6 and 7: after the first region, a spotlight on the Friends button, then on a friend in the village. */
function vilHint() {
  if (mode !== 'play' || !S || save.n < 6 || !cfg.friends) return null;
  if (view === 'play' && !save.learned.includes('village') && (S.k === 'bath' ? S.reveal.t > (S.reveal.region ? 6.3 : 4.2) : !S.used && S.enter <= 0)) { const b = SHELFB(); return { x: b.x + b.s / 2, y: b.y + b.s / 2, r: 64, key: 'vSee', below: true }; }
  if (view === 'shelf' && !save.learned.includes('vilTap')) { const i = villageFriends().findIndex((f) => f.wn); if (i < 0) return null; const [x, fy, k] = villageSpots()[i]; return { x, y: fy - 110 * k, r: 130 * k, key: 'vTapFr', below: false }; }
  return null;
}
function drawVilHint() {
  const h = vilHint(); if (!h) return;
  const k = 1 + Math.sin(S.t * 4) * 0.03, r = h.r * k;
  // the Friends-button hint stays up while the player keeps playing, so it never dims the screen (a film over every
  // frozen friend and the result): it is a pulsing ring with a soft glow; the village step, a few seconds long, keeps the dim
  g.save(); if (h.key === 'vSee') { g.lineWidth = 16; g.strokeStyle = `rgba(255,156,200,${0.35 + Math.sin(S.t * 4) * 0.15})`; g.beginPath(); g.arc(h.x, h.y, r + 6, 0, TAU); g.stroke(); }
  else { g.fillStyle = 'rgba(16,28,44,0.3)'; g.beginPath(); g.rect(0, -OFF, W, HV); g.moveTo(h.x + r, h.y); g.arc(h.x, h.y, r, 0, TAU, true); g.fill('evenodd'); }
  g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(h.x, h.y, r, 0, TAU); g.stroke(); g.restore();
  if (h.key === 'vSee' && S && S.k === 'bath') { // on the result screen: a narrow two-line bubble under the button, clear of the stars
    const sx = starXY(2)[0] + 42 + 8, x0 = rtl() ? 16 : Math.max(sx, W - 16 - 200), x1 = rtl() ? Math.min(W - sx, 216) : W - 16, bw = x1 - x0, top = h.y + r + 12;
    const ws = T(h.key).split(/[ \u00a0]/), cut = Math.ceil(ws.length / 2), l1 = ws.slice(0, cut).join(' '), l2 = ws.slice(cut).join(' ');
    glossPill(g, x0, top, bw, l2 ? 96 : 64, '#FFFFFF', '#FF9CC8'); words(l1, x0 + bw / 2, top + (l2 ? 30 : 33), 28, bw - 32, PLUM); if (l2) words(l2, x0 + bw / 2, top + 66, 28, bw - 32, PLUM);
    return;
  }
  const tx = Math.max(180, Math.min(W - 180, h.x)), ty = h.below ? h.y + r + 52 : h.y - r - 40; g.font = `800 28px ${FONT}`; const tw = Math.min(340, g.measureText(T(h.key)).width + 56);
  glossPill(g, Math.max(16, Math.min(W - 16 - tw, tx - tw / 2)), ty - 32, tw, 64, '#FFFFFF', '#FF9CC8'); words(T(h.key), Math.max(16 + tw / 2, Math.min(W - 16 - tw / 2, tx)), ty + 1, 28, tw - 36, PLUM);
}
function drawWork() {
  const b = cfg.bar, k = S.enter > 0 ? back3(1 - S.enter / 0.7) : 1, oy = (1 - k) * -700;
  if (paint(S.soap) > 0 && DEBUG) window.__painted = (window.__painted || 0) + 1;
  if (S.k === 'carve' && !S.before && S.enter <= 0) { S.before = beforeCv || (beforeCv = document.createElement('canvas')); S.before.width = S.soap.canvas.width; S.before.height = S.soap.canvas.height; const bq = S.before.getContext('2d'); bq.clearRect(0, 0, S.before.width, S.before.height); if (S.frozen) bq.drawImage(S.frozen, cfg.margin + S.ffit.x, cfg.margin + S.ffit.y); bq.drawImage(S.soap.canvas, 0, 0); } // the block as it was, for the before/after handle in the bath
  if (S.friend && S.warm) { drawWarm(oy); drawTug(oy); return; }
  if (S.friend && S.ffit && S.k !== 'carve') { drawDressed(oy); drawTug(oy); return; }
  if (S.frozen) { const f = S.ffit, sh = S.k === 'carve' ? Math.sin(S.t * 75) * 1.2 : 0; g.drawImage(S.frozen, Math.round(b.x + f.x + sh), Math.round(b.y + f.y + oy)); } // shivering inside the ice
  g.drawImage(S.soap.canvas, b.x - cfg.margin, b.y - cfg.margin + oy);
  if (S.glitCount) g.drawImage(S.glitLayer, b.x - cfg.margin, b.y - cfg.margin + oy);
  const gw = wiggle && wiggle.k === 'gemsfull' ? Math.sin(wiggle.t * 40) * 5 : 0;
  for (const gm of S.gems) { const s = 62 * popIn(gm.t) + gw; g.fillStyle = 'rgba(92,52,70,0.25)'; g.beginPath(); g.ellipse(b.x + gm.x + 4, b.y + gm.y + 8, s * 0.4, s * 0.22, 0, 0, TAU); g.fill(); if (!drawCellAt(g, 'gems_sheet', gemCell(gm.id), b.x + gm.x, b.y + gm.y + oy, s, 62)) { glossDisc(g, b.x + gm.x, b.y + gm.y, s / 2.4, '#FF4D6D'); } }
  drawTug(oy);
  if (S.k === 'carve' && !S.order.free) drawOutline(oy);
  if (S.trim && S.trim.y >= 0) { // the finishing sweep: a band of light runs down the bar as the last of the outside falls away
    const y = b.y + S.trim.y + oy, w = b.w + cfg.margin * 2, gr = g.createLinearGradient(0, y - 22, 0, y + 22);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,250,220,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(b.x - cfg.margin, y - 22, w, 44);
  }
  if (S.k === 'smooth' && S.spots) { // chalky dust that pulses where the edge is still rough
    for (const [x, y, ph] of S.spots) { const a = 0.45 + 0.4 * Math.sin(S.t * 5 + ph * 6); g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(b.x + x - 2, b.y + y - 2, 4, 4); }
  }
  const sa = S.stampAnim; // the stamp lifting off after a press
  if (sa && sa.t < 0.45) { const k = Math.max(0, (sa.t - 0.1) / 0.35); stampTool(sa.x, sa.y, sa.shape, 1 - k * 0.3, k * 60); } // pressed for a beat, then lifted
}
/** Tug the husky sits at the bottom left of the block, bobbing and wagging, and hops when a chunk falls. */
function drawTug(oy) {
  const c = cellCanvas('tug_husky', 0, 190); if (!c) return;
  const b = cfg.bar, hop = Math.max(0, 1 - (S.t - (S.chunkAt ?? -9)) * 3), bob = Math.sin(S.t * 3.2) * 3 - Math.sin(Math.min(1, hop) * Math.PI) * 26;
  const x = mx(b.x - 150, c.width), y = b.y + b.h - c.height + 70 + bob + oy, sq = 1 + Math.sin(S.t * 6.4) * 0.015;
  g.fillStyle = 'rgba(40,80,120,0.2)'; g.beginPath(); g.ellipse(x + c.width / 2, b.y + b.h + 72 + oy, c.width * 0.42, 14, 0, 0, TAU); g.fill();
  g.save(); g.translate(x + c.width / 2, y + c.height); g.scale(rtl() ? -1 : 1, sq); g.drawImage(c, -c.width / 2, -c.height); g.restore();
}
/** "Perfect pour!" and the carving praise, at eye level. */
function drawPerfect() {
  const a = perfectAge(S); if (a >= 0 && a < 1.3 && isMake(S.k)) banner(T('perfect'), 360, 470, 44, 560, '#1E9E5A', popIn(a));
  // a short note (the chisel's first block) sits in the prompt's second row, clear of the ice block
  const nt = S.note; if (nt && nt.t < 2.8 && S.k === 'carve' && !(S.praise && S.praise.t < 1.1)) { g.globalAlpha = Math.min(1, (2.8 - nt.t) * 4); { const sk = !!spotRect(), cx = sk ? mx(300) : mx(244), bw = sk ? 268 : 380, y = S.order.golden ? 408 : 344; banner(T(nt.key), cx, y, 28, bw - 60, nt.gold ? PLUM : '#2B78B8', popIn(nt.t), nt.gold ? '#FFE27A' : '#FFFFFF', bw); } g.globalAlpha = 1; }
  const p = S.praise; if (p && p.t < 1.1 && (S.k === 'carve' || S.thaw != null)) { g.globalAlpha = Math.min(1, (1.1 - p.t) * 4); banner(T(p.key), 360, 470, 44, 560, '#1E9E5A', popIn(p.t)); g.globalAlpha = 1; }
}
/** A rubber stamp: a wooden knob, a pink base and the picture it presses. */
function stampTool(x, y, shape, a = 1, lift = 0) {
  g.save(); g.globalAlpha = a;
  const sh = 1 - Math.min(1, lift / 60) * 0.5; // the shadow shrinks as the stamp rises off the soap
  g.fillStyle = `rgba(92,52,70,${0.22 * sh})`; g.beginPath(); g.ellipse(x + 6, y + 10, 48 * sh + 10, 22 * sh + 6, 0, 0, TAU); g.fill();
  y -= lift;
  g.fillStyle = '#FF8FC0'; roundRect(g, x - 44, y - 22, 88, 44, 14); g.fill(); g.lineWidth = 4; g.strokeStyle = '#FFFFFF'; g.stroke(); // the face, centred on (x, y)
  g.fillStyle = '#E7B377'; g.beginPath(); g.ellipse(x, y - 46, 26, 30, 0, 0, TAU); g.fill(); g.strokeStyle = '#FFFFFF'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(x - 8, y - 56, 8, 10, -0.4, 0, TAU); g.fill();
  g.save(); g.translate(x - 16, y - 16); g.scale(0.32, 0.32); g.fillStyle = '#FFFFFF'; g.fill(pathOf(shape)); g.restore();
  g.restore();
}
/** A charm that just came out: it jumps up shining, then flies to the shelf button. Drawn above the HUD. */
function drawCharm() {
  const c = S.charm; if (!c || c.state !== 'out' || c.t > 2) return;
  const b = cfg.bar, t = c.t, home = SHELFB(), fly = Math.max(0, ease((t - 1.4) / 0.6)), sx = b.x + c.x, sy = b.y + c.y - Math.min(1, t * 3) * 60;
  const x = sx + (home.x + 46 - sx) * fly, y = sy + (home.y + 46 - sy) * fly, s = t < 1.4 ? 130 * popIn(t) * (1 + Math.sin(t * 8) * 0.05) : 130 * (1 - fly * 0.65);
  if (t < 1.4) rays(g, sx, sy, 130, t, 0.75);
  if (!drawCellAt(g, 'charms_sheet', c.id, x, y, s, 130)) glossDisc(g, x, y, s / 2.2, '#FFD23F');
  if (t > 0.15 && t < 1.4) banner(T('charm'), 360, Math.max(470, sy - 120), 38, 560, PLUM, popIn(t - 0.15));
}
/** The friend's outline as a ready-made dashed ring: white under, plum dashes over, one canvas per block. */
function outlineOf(tpl, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const q = c.getContext('2d'), d = q.createImageData(w, h), px = d.data;
  let cx = 0, cy = 0, n = 0; for (let i = 0; i < tpl.length; i += 3) if (tpl[i]) { cx += i % w; cy += (i / w) | 0; n++; } cx /= n || 1; cy /= n || 1;
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : tpl[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let edge = 99; // distance (in cells, up to 5) to the outside, for cells just inside the line
    if (!at(x, y)) continue;
    for (let r = 1; r <= 5 && edge === 99; r++) if (!at(x - r, y) || !at(x + r, y) || !at(x, y - r) || !at(x, y + r)) edge = r;
    if (edge > 5) continue;
    const a = Math.atan2(y - cy, x - cx), dist = Math.hypot(x - cx, y - cy), dash = Math.floor((a + Math.PI) * dist / 12) % 2 === 0;
    const o = (y * w + x) * 4;
    if (edge <= 3 && dash) { px[o] = 74; px[o + 1] = 35; px[o + 2] = 102; px[o + 3] = 255; } else { px[o] = 255; px[o + 1] = 255; px[o + 2] = 255; px[o + 3] = 215; }
  }
  q.putImageData(d, 0, 0); return c;
}
function drawOutline(oy) {
  const f = S.fit, b = cfg.bar;
  if (S.outline) { g.drawImage(S.outline, b.x, b.y + oy); return; }
  g.save(); g.translate(b.x + f.ox, b.y + f.oy + oy); g.scale(f.s, f.s);
  const lw = 1 / f.s, p = pathOf(S.order.shape);
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 10 * lw; g.stroke(p);
  g.setLineDash([14 * lw, 11 * lw]); g.lineDashOffset = -S.t * 30 * lw; g.strokeStyle = PLUM; g.lineWidth = 5 * lw; g.stroke(p);
  g.restore(); g.setLineDash([]);
}
// ---------- tools: each is drawn from the point where it works ----------
/** Points measured on the painted tools (fractions of the sprite's box): the knife's tip and heel, the shaker's mouth. */
const KNIFE = { cell: 0, size: 150, tip: [0.98, 0.01], heel: [0.04, 0.93] }, SHAKER = { cell: 2, size: 112, mouth: [0.484, 0.0] }, MOUTH_UP = 40;
/** Offset of a tools-sheet point (u, v) from the centre of the cell drawn at size s. */
function cellOffset(cell, s, u, v) { const [, , bw, bh] = cfg.sprites.tools_sheet.cells[cell], k = s / Math.max(bw, bh); return [(u - 0.5) * bw * k, (v - 0.5) * bh * k]; }
/** Draw a tool so its point (u, v) lands exactly on (x, y), turned by rot around that point. False while loading. */
function drawAnchored(gc, cell, s, u, v, x, y, rot, sx = 1, sy = 1) {
  const c = cellCanvas('tools_sheet', cell, s); if (!c) return false;
  const [ox, oy] = cellOffset(cell, s, u, v);
  gc.save(); gc.translate(x, y); gc.rotate(rot); gc.scale(sx, sy); gc.drawImage(c, -c.width / 2 - ox, -c.height / 2 - oy); gc.restore(); return true;
}
/** The knife with its tip on the cut point (x, y); it leans a little with the stroke. */
/** The ice pick, its steel tip on (x, y): a wooden handle up and to the right, a brass band and a shining spike. */
function drawPick(gc, x, y, lean) {
  gc.save(); gc.translate(x, y); gc.rotate(-0.75 + lean * 0.6);
  gc.fillStyle = 'rgba(30,60,90,0.18)'; gc.beginPath(); gc.ellipse(10, 22, 70, 10, 0.1, 0, TAU); gc.fill(); // shadow
  const sg = gc.createLinearGradient(0, -6, 0, 6); sg.addColorStop(0, '#FFFFFF'); sg.addColorStop(0.45, '#C9D6E3'); sg.addColorStop(1, '#6F8094');
  gc.fillStyle = sg; gc.beginPath(); gc.moveTo(0, 0); gc.lineTo(58, -5); gc.lineTo(58, 5); gc.closePath(); gc.fill(); // spike
  gc.fillStyle = '#E0A93B'; roundRect(gc, 54, -9, 16, 18, 4); gc.fill(); gc.fillStyle = 'rgba(255,255,255,0.6)'; gc.fillRect(56, -7, 12, 4); // brass band
  const wg = gc.createLinearGradient(0, -14, 0, 14); wg.addColorStop(0, '#E8A86A'); wg.addColorStop(0.5, '#B86A33'); wg.addColorStop(1, '#7A3F1C');
  gc.fillStyle = wg; roundRect(gc, 68, -14, 86, 28, 13); gc.fill(); gc.lineWidth = 3; gc.strokeStyle = '#FFFFFF'; gc.stroke();
  gc.strokeStyle = 'rgba(90,40,10,0.35)'; gc.lineWidth = 2; for (const yy of [-5, 4]) { gc.beginPath(); gc.moveTo(78, yy); gc.quadraticCurveTo(110, yy + 3, 146, yy - 1); gc.stroke(); } // wood grain
  gc.fillStyle = '#FFFFFF'; gc.beginPath(); gc.arc(2, 0, 2.5, 0, TAU); gc.fill(); // tip glint
  gc.restore();
}
function drawKnife(gc, x, y, lean) {
  if (S && S.friend) return drawPick(gc, x, y, lean);
  if (!drawAnchored(gc, KNIFE.cell, KNIFE.size, KNIFE.tip[0], KNIFE.tip[1], x, y, lean)) { gc.strokeStyle = '#C0C8D8'; gc.lineWidth = 10; gc.beginPath(); gc.moveTo(x, y); gc.lineTo(x - 60, y + 60); gc.stroke(); }
}
/** The glitter shaker upside down, its mouth MOUTH_UP above the spot (x, y) the glitter falls on; wob shakes it. */
function drawShaker(gc, x, y, wob) {
  if (!drawAnchored(gc, SHAKER.cell, SHAKER.size, SHAKER.mouth[0], SHAKER.mouth[1], x, y - MOUTH_UP, Math.PI * 0.86 + wob)) glossDisc(gc, x, y - MOUTH_UP - 34, 34, '#FF9CC8');
}
function drawTool() {
  let x, y;
  if (pen) { x = pen.x; y = pen.y; }
  else if (handShown()) { const h = handAt(); x = h[0]; y = h[1]; }
  else return;
  if (isMake(S.k)) { if (pen) drawMakeTool(g, S, x, y); return; }
  if (S.k === 'stamp' && S.friend) return;
  if (S.k === 'smooth' && S.warm) { // a red striped mitten, squashing along the rub
    const v = Math.min(1, (S.rub || 0) / 1500), a = S.rubDir || 0;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1 + 0.14 * v, 1 - 0.12 * v); g.rotate(-a - 0.25 + Math.sin(S.t * 14) * 0.05 * v);
    if (!drawCell(g, 'dress_sheet', 5, 0, 0, 120)) glossDisc(g, 0, 0, 44, '#E8424A');
    g.restore(); return;
  }
  if (S.k === 'stamp') { const st = cfg.stamps[S.stampSel] || cfg.stamps[0]; if (!S.stampAnim || S.stampAnim.t >= 0.45) stampTool(x, y, st.shape); return; }
  if (S.k === 'carve') drawKnife(g, x, y, S.lean || 0);
  else if (S.k === 'smooth') { // the sponge squashes along the way it is rubbed
    const v = Math.min(1, (S.rub || 0) / 1500), a = S.rubDir || 0;
    g.save(); g.translate(x, y); g.rotate(a); g.scale(1 + 0.14 * v, 1 - 0.12 * v); g.rotate(-a - 0.2);
    if (!drawCell(g, 'tools_sheet', 1, 0, 0, 118)) glossDisc(g, 0, 0, 44, '#FFE066');
    g.restore();
  } else if (S.k === 'sparkle' && S.gemSel < 0) drawShaker(g, x, y, pen ? Math.sin(S.t * 28) * 0.18 : 0);
}
function coinIcon(x, y, r) {
  const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r); gr.addColorStop(0, '#FFF6B0'); gr.addColorStop(0.6, '#FFC928'); gr.addColorStop(1, '#E59A00');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.lineWidth = Math.max(2, r * 0.12); g.strokeStyle = '#FFFFFF'; g.stroke();
  starPath(x, y + r * 0.04, r * 0.55); g.fillStyle = '#FFF3B8'; g.fill();
}
function starPath(x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.46 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); }
function iconSound(x, y, s, muted) {
  g.fillStyle = PLUM; g.beginPath(); g.moveTo(x - s * 0.32, y - s * 0.12); g.lineTo(x - s * 0.14, y - s * 0.12); g.lineTo(x + s * 0.08, y - s * 0.3); g.lineTo(x + s * 0.08, y + s * 0.3); g.lineTo(x - s * 0.14, y + s * 0.12); g.lineTo(x - s * 0.32, y + s * 0.12); g.closePath(); g.fill();
  g.strokeStyle = PLUM; g.lineWidth = s * 0.07; g.lineCap = 'round';
  if (muted) { g.strokeStyle = '#FF3D6E'; g.beginPath(); g.moveTo(x + s * 0.18, y - s * 0.16); g.lineTo(x + s * 0.4, y + s * 0.16); g.moveTo(x + s * 0.4, y - s * 0.16); g.lineTo(x + s * 0.18, y + s * 0.16); g.stroke(); }
  else { g.beginPath(); g.arc(x + s * 0.1, y, s * 0.18, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(x + s * 0.1, y, s * 0.32, -0.9, 0.9); g.stroke(); }
}
function iconShelf(x, y, s) {
  g.fillStyle = '#C98A4B'; roundRect(g, x - s * 0.38, y + s * 0.14, s * 0.76, s * 0.1, 3); g.fill();
  const cols = ['#FF9EC4', '#8FE8C8', '#FFD27A'];
  for (let i = 0; i < 3; i++) { g.fillStyle = cols[i]; roundRect(g, x - s * 0.34 + i * s * 0.24, y - s * 0.16 - (i === 1 ? s * 0.08 : 0), s * 0.2, s * 0.3 + (i === 1 ? s * 0.08 : 0), s * 0.06); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x - s * 0.31 + i * s * 0.24, y - s * 0.12 - (i === 1 ? s * 0.08 : 0), s * 0.05, s * 0.12); }
}
/** The Friends button: Pip's face in a round frame (the shelf drawing until the art arrives). */
function iconFriends(x, y, s) {
  const c = cellCanvas('friend_pip', 0, s * 1.5); if (!c) return iconShelf(x, y, s);
  g.save(); g.beginPath(); g.arc(x, y, s * 0.4, 0, TAU); g.fillStyle = '#D6F0FF'; g.fill(); g.clip(); g.drawImage(c, x - c.width / 2, y - s * 0.42); g.restore();
}
function iconX(x, y, s) { g.strokeStyle = PLUM; g.lineWidth = s * 0.12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - s * 0.22, y - s * 0.22); g.lineTo(x + s * 0.22, y + s * 0.22); g.moveTo(x + s * 0.22, y - s * 0.22); g.lineTo(x - s * 0.22, y + s * 0.22); g.stroke(); }
function iconGlobe(x, y, r) {
  g.fillStyle = '#3EC5FF'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.stroke();
  g.beginPath(); g.ellipse(x, y, r * 0.45, r, 0, 0, TAU); g.moveTo(x - r, y); g.lineTo(x + r, y); g.stroke();
}
function lock(x, y, s) {
  g.fillStyle = '#FFFFFF'; g.strokeStyle = PLUM; g.lineWidth = s * 0.12;
  g.beginPath(); g.arc(x, y - s * 0.12, s * 0.24, Math.PI, 0); g.stroke();
  roundRect(g, x - s * 0.36, y - s * 0.12, s * 0.72, s * 0.56, s * 0.1); g.fillStyle = '#FFC928'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#FFFFFF'; g.stroke();
}
/** A round HUD button: its picture in the upper part, its word under it. */
function disc(b, draw, label) { const r = b.s / 2; glossDisc(g, b.x + r, b.y + r, r, '#FFFFFF', '#FF9CC8'); draw(b.x + r, b.y + r - (label ? 12 : 0), b.s * (label ? 0.82 : 1)); if (label) words(label, b.x + r, b.y + r + 27, 20, b.s - 28, PLUM); }
function drawHud() {
  const x = mx(16, 216), wig = coinShake > 0 ? Math.sin(coinShake * 60) * 6 : 0, pop = 1 + coinPulse * 0.12;
  g.save(); g.translate(x + 108 + wig, 64 - OFF); g.scale(pop, pop);
  glossPill(g, -108, -48, 216, 96, '#FFFFFF', '#FFC94D'); coinIcon(rtl() ? 72 : -72, 0, 28);
  g.direction = 'ltr'; g.font = `800 42px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = PLUM; g.fillText(String(Math.floor(coinShown)), rtl() ? -22 : 22, 4);
  g.restore();
  disc(MUTE(), (cx, cy, s) => iconSound(cx, cy, s * 0.7, save.muted), T('lSound'));
  if (view !== 'gift') disc(SHELFB(), (cx, cy, s) => (view === 'play' ? iconFriends(cx, cy, s * 0.8) : iconX(cx, cy, s * 0.8)), T(view === 'play' ? 'lSoaps' : 'lClose'));
  if (view === 'play') { // how close the next gift box is
    const gb = GIFTB(), k = giftDots(), pop = save.giftDue ? 1 + Math.sin(Math.min(1, giftPop / 0.4) * Math.PI) * 0.1 + Math.sin(S.t * 5) * 0.015 : 1;
    g.save(); g.translate(gb.x + gb.w / 2, gb.y + gb.h / 2); g.scale(pop, pop); g.translate(-gb.x - gb.w / 2, -gb.y - gb.h / 2);
    glossPill(g, gb.x, gb.y, gb.w, gb.h, save.giftDue ? '#FFE9F3' : '#FFFFFF', '#FF9CC8'); giftIcon(rtl() ? gb.x + gb.w - 48 : gb.x + 48, gb.y + gb.h / 2, 24, save.giftDue ? (S.t % 1.2) : 0);
    for (let i = 0; i < cfg.giftEvery; i++) { const dx = rtl() ? gb.x + gb.w - 104 - i * 44 : gb.x + 104 + i * 44; g.fillStyle = i < k ? PINK : 'rgba(74,35,102,0.18)'; g.beginPath(); g.arc(dx, gb.y + 36, 12, 0, TAU); g.fill(); }
    words(T('lGift'), rtl() ? gb.x + gb.w - 148 : gb.x + 148, gb.y + 70, 20, 120, PLUM); // the dots fill while playing; the word sits under them
    g.restore();
  }
  if (view === 'play' && save.shelf.length && S.k === 'bath' && S.reveal && S.reveal.t > 3.5) { const b = SHELFB(); g.fillStyle = PINK; g.beginPath(); g.arc(b.x + b.s - 10, b.y + 12, 13, 0, TAU); g.fill(); }
}
/** HUD, step row, prompt and order card: drawn into one layer, again only when what they show changes. */
function drawChrome() {
  const live = S.enter > 0 || S.oopsT < 1.1 || S.t - (S.promptAt || 0) < 0.4 || coinPulse > 0 || wiggle || coinsFlying.length || view !== 'play' || S.k === 'bath';
  const key = [lang, view, S.n, S.k, !!S.trim, S.mood, Math.floor(coinShown), save.muted, S.gemSel >= 0, S.promptKey, save.shelf.length, save.n, save.giftDue, loadedN(), document.fonts ? document.fonts.status : ''].join('|'); // a sprite that arrives redraws the layer
  drawHud(); // the top row sits at the screen edge, outside the cached layer
  if (live) { if (view === 'play' && S.k !== 'bath') { drawSteps(); drawPrompt(); drawOrder(); } chromeKey = ''; return; }
  if (key !== chromeKey) {
    chromeKey = key;
    if (!chrome) { chrome = document.createElement('canvas'); chrome.width = W; chrome.height = 420; }
    const keep = g; g = chrome.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, 420);
    drawSteps(); drawPrompt(); drawOrder();
    g = keep;
  }
  g.drawImage(chrome, 0, 0);
}
/** The progress ring around the current step, drawn every frame over the cached step row. */
function drawRing() {
  if (S.trim || S.enter > 0) return;
  const [x, y] = stepPos(S.k), r = STEP_R(phaseList().length, true);
  const k = isMake(S.k) ? makeProgress(S) : S.k === 'carve' ? carvedShare(S.soap) / tuneOf('carveDone') : S.k === 'smooth' ? (S.warm ? (1 - S.warm.mean) / (1 - tuneOf('warmDone')) : (1 - S.rough) / (1 - tuneOf('smoothDone'))) : S.k === 'stamp' ? S.stamps.length / (S.friend ? cfg.dressMax : cfg.stampMax) : Math.min(1, S.glitCount / 400 + S.gems.length / 3);
  // a light full track first, so an empty ring never shows as a lone green dot (it read as a notification badge)
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, r + 5, 0, TAU); g.stroke();
  if (k > 0.04) { g.strokeStyle = GREEN; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, k) * (rtl() ? -1 : 1), rtl()); g.stroke(); }
}
function drawSteps() {
  const list = phaseList(), cur = list.indexOf(S.trim ? 'carve' : S.k), sp = Math.abs(stepPos(list[1] || list[0])[0] - stepPos(list[0])[0]) || 96;
  const a = stepPos(list[0]), z = stepPos(list[list.length - 1]);
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 8; g.beginPath(); g.moveTo(a[0], STEP_Y); g.lineTo(z[0], STEP_Y); g.stroke();
  list.forEach((k, i) => {
    const [x, y] = stepPos(k), on = i === cur, doneI = i < cur, r = STEP_R(list.length, on);
    glossDisc(g, x, y, r, doneI ? '#7BE495' : on ? '#FFFFFF' : '#F4E9FF', on ? '#FF5FA2' : '#FFFFFF');
    stepIcon(k, x, y, r);
    words(T(STEP_KEY(k)), x, STEP_Y + 49, 18, sp - 8, PLUM, '#FFFFFF'); // each step's word, under its picture
  });
}
/** The picture on a step's button: the painted tool where there is one, else a small drawing. */
function stepIcon(k, x, y, r) {
  if (S && S.friend) { // the rescue's own tools: pick, mitten, hat, cocoa
    if (k === 'carve') { g.save(); g.translate(x, y); g.scale(r / 70, r / 70); drawPick(g, -44, 42, 0.1); g.restore(); return; }
    const cell = { smooth: 5, stamp: 0 }[k];
    if (cell != null && drawCell(g, 'dress_sheet', cell, x, y, r * 1.45)) return;
    if (k === 'bath' && drawCell(g, 'cocoa_tub', 0, x, y + 2, r * 1.5)) return;
  }
  if (k in TOOL_CELL && drawCell(g, 'tools_sheet', TOOL_CELL[k], x, y, r * 1.5)) return;
  if (k === 'bath') { if (!drawBowl(g, x, y, r * 1.6)) glossDisc(g, x, y, r * 0.6, '#7FD6FF'); return; }
  const s = r * 0.62;
  g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 'chop') { g.fillStyle = '#FFFFFF'; roundRect(g, -s * 0.7, -s * 0.5, s * 1.1, s * 1.1, s * 0.2); g.fill(); g.strokeStyle = '#A9B4D0'; g.lineWidth = 3; g.stroke(); g.strokeStyle = '#8C93A8'; g.lineWidth = 5; g.beginPath(); g.moveTo(s * 0.2, -s); g.lineTo(s * 0.9, s * 0.3); g.stroke(); }
  else if (k === 'color') { g.fillStyle = '#FF5FA2'; g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.8, 0, s * 0.6, s * 0.4); g.arc(0, s * 0.35, s * 0.6, 0, Math.PI); g.quadraticCurveTo(-s * 0.8, 0, 0, -s); g.fill(); }
  else if (k === 'stir') { g.strokeStyle = '#3EC5FF'; g.lineWidth = 5; g.beginPath(); g.arc(0, s * 0.1, s * 0.75, 0.3, 5.6); g.stroke(); g.strokeStyle = '#DDA463'; g.lineWidth = 6; g.beginPath(); g.moveTo(-s * 0.2, s * 0.2); g.lineTo(s * 0.8, -s * 0.9); g.stroke(); }
  else if (k === 'scent') { for (let i = 0; i < 5; i++) { const a = i * TAU / 5; g.fillStyle = '#B57BFF'; g.beginPath(); g.arc(Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5, s * 0.38, 0, TAU); g.fill(); } g.fillStyle = '#FFD23F'; g.beginPath(); g.arc(0, 0, s * 0.3, 0, TAU); g.fill(); }
  else if (k === 'pour') { g.fillStyle = '#4FD1B0'; g.beginPath(); g.arc(-s * 0.2, -s * 0.2, s * 0.6, 0, TAU); g.fill(); g.fillStyle = '#FF9EC4'; roundRect(g, -s * 0.2, s * 0.25, s * 1.1, s * 0.6, s * 0.2); g.fill(); g.strokeStyle = '#FF9EC4'; g.lineWidth = 5; g.beginPath(); g.moveTo(s * 0.35, -s * 0.1); g.lineTo(s * 0.4, s * 0.3); g.stroke(); }
  else if (k === 'cool') { g.strokeStyle = '#3EC5FF'; g.lineWidth = 5; for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-s * 0.85, 0); g.lineTo(s * 0.85, 0); g.stroke(); } }
  else if (k === 'pop') { g.fillStyle = '#FF9EC4'; roundRect(g, -s * 0.8, -s * 0.1, s * 1.6, s * 0.9, s * 0.2); g.fill(); g.strokeStyle = '#4A2366'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, s * 0.3); g.lineTo(0, -s * 0.9); g.moveTo(-s * 0.35, -s * 0.55); g.lineTo(0, -s * 0.9); g.lineTo(s * 0.35, -s * 0.55); g.stroke(); }
  else if (k === 'stamp') { g.fillStyle = '#E7B377'; g.beginPath(); g.arc(0, -s * 0.45, s * 0.42, 0, TAU); g.fill(); g.fillStyle = '#FF8FC0'; roundRect(g, -s * 0.8, -s * 0.05, s * 1.6, s * 0.75, s * 0.2); g.fill(); }
  g.restore();
}
/** A wrapped gift box; hit (0..) squashes it after a tap. */
function giftIcon(x, y, r, hit) {
  const sq = hit < 0.25 ? 1 + Math.sin(hit / 0.25 * Math.PI) * 0.15 : 1;
  g.save(); g.translate(x, y); g.scale(1 / sq, sq);
  if (drawCellAt(g, 'gift_box', 0, 0, -r * 0.1, r * 2.5, r > 60 ? 380 : 60)) { g.restore(); return; } // the painted box; drawn in code until it arrives
  g.fillStyle = 'rgba(92,52,70,0.2)'; roundRect(g, -r + 4, -r * 0.6 + 8, r * 2, r * 1.6, r * 0.2); g.fill();
  g.fillStyle = '#FF5FA2'; roundRect(g, -r, -r * 0.6, r * 2, r * 1.6, r * 0.2); g.fill();
  g.fillStyle = '#FF86BC'; roundRect(g, -r * 1.1, -r * 0.85, r * 2.2, r * 0.5, r * 0.15); g.fill();
  g.fillStyle = '#FFD23F'; g.fillRect(-r * 0.18, -r * 0.85, r * 0.36, r * 1.85);
  g.beginPath(); g.ellipse(-r * 0.35, -r * 1.0, r * 0.35, r * 0.22, -0.5, 0, TAU); g.ellipse(r * 0.35, -r * 1.0, r * 0.35, r * 0.22, 0.5, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.45)'; roundRect(g, -r * 0.85, -r * 0.45, r * 0.3, r * 1.1, r * 0.1); g.fill();
  g.restore();
}
/** The gift screen: tap the box three times; it bursts open and shows what it held. */
function drawGift() {
  g.fillStyle = 'rgba(74,35,102,0.55)'; g.fillRect(0, -OFF, W, HV);
  const gf = gift, it = gf.item;
  rays(g, 360, 620, 460, S.t, gf.open >= 0 ? 0.85 : 0.35);
  if (gf.open < 0) {
    const wob = Math.sin(S.t * 10) * (0.04 + gf.taps * 0.03);
    g.save(); g.translate(360, 640); g.rotate(wob); g.translate(-360, -640); giftIcon(360, 660, 150, gf.hit ?? 1); g.restore();
    banner(T('gift'), 360, 330, 44, 600, PLUM, popIn(gf.t));
    for (let i = 0; i < 3; i++) { g.fillStyle = i < gf.taps ? '#FFD23F' : 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(300 + i * 60, 920, 16, 0, TAU); g.fill(); }
    if (gf.t > 1.2) { const k = (gf.t % 1) ; g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 8; g.beginPath(); g.arc(360, 650, 170 + k * 60, 0, TAU); g.stroke(); } // a pulse that says: tap me
    return;
  }
  const k = ease(gf.open / 0.5), s = 70 + 130 * popIn(gf.open);
  g.save(); g.globalAlpha = 1 - k; giftIcon(360, 660 + k * 200, 150, 1); g.restore();
  if (it.k === 'coins') coinIcon(360, 620, s * 0.6);
  else if (it.k === 'marbles') { const th = cellCanvasMarble(MARBLE(it.id)); g.save(); g.beginPath(); g.arc(360, 620, s * 0.7, 0, TAU); g.clip(); g.drawImage(th, 360 - s * 0.7, 620 - s * 0.7, s * 1.4, s * 1.4); g.restore(); }
  else if (it.k === 'glitters') { glossDisc(g, 360, 620, s * 0.6, cfg.glitters.find((x) => x.id === it.id).c); }
  else if (it.k === 'gems') { if (!drawCellAt(g, 'gems_sheet', gemCell(it.id), 360, 620, s * 1.2, 160)) glossDisc(g, 360, 620, s * 0.5, '#FF4D6D'); }
  else if (it.k === 'stamps') { // the stamp's picture, big, as it shows in the tray
    glossDisc(g, 360, 620, s * 0.62, '#FFE3EF'); const k = s * 1.0 / 100;
    g.save(); g.translate(360 - 50 * k, 620 - 50 * k); g.scale(k, k); g.fillStyle = '#FF5FA2'; g.fill(pathOf(cfg.stamps.find((x) => x.id === it.id).shape)); g.restore();
  }
  if (it.k !== 'coins') banner(T('new'), 360, 400, 52, 400, '#FFFFFF', popIn(gf.open), PINK);
  banner((it.k === 'coins' ? '+' + it.n + ' ' : '') + T('k' + it.k[0].toUpperCase() + it.k.slice(1)), 360, 812, 40, 520, PLUM, popIn(gf.open)); // what kind of thing it is, in words
  if (gf.open > 0.8) { const b = GIFT_NEXT, pu = 1 + Math.sin(S.t * 5) * 0.06; g.save(); g.translate(b.x, b.y); g.scale(pu, pu); glossDisc(g, 0, 0, b.r, GREEN); g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(-10, -30); g.lineTo(18, -12); g.lineTo(-10, 6); g.closePath(); g.fill(); words(T('lNext'), 0, 30, 22, b.r * 2 - 36, '#FFFFFF'); g.restore(); }
}
function drawPrompt() {
  const key = S.trim ? 'carve' : S.k, age = S.t - (S.promptAt || 0);
  if (S.promptKey !== key) { S.promptKey = key; S.promptAt = S.t; }
  const oops = S.oopsT < 1.1, txt = oops ? T('oops') : T(key === 'carve' && S.order.free ? 'carveFree' : key), cx = mx(244);
  banner(txt, cx, 248 + (oops ? Math.sin(S.oopsT * 30) * 3 : 0), 36, 380, oops ? '#E0245E' : PLUM, popIn(oops ? S.oopsT : age), '#FFFFFF', 440); // one fixed pill: its left edge is the skip's
  const sk = !!spotRect(), bx = sk ? mx(300) : cx, bw = sk ? 268 : 380; // second row: beside the skip when it shows
  if (S.order.golden && (S.k === 'carve' || isMake(S.k))) banner(T(S.order.rare ? 'fotd' : 'golden'), bx, 344, 28, bw - 60, '#B87400', 1, '#FFF4C2', bw);
  else if (S.k === 'sparkle' && S.gemSel >= 0) banner(T('gem'), bx, 344, 28, bw - 60, PLUM, 1, '#FFFFFF', bw);
}
function drawOrder() {
  const o = ORDER(), k = S.enter > 0 ? back3(1 - S.enter / 0.7) : 1, ox = (1 - k) * (rtl() ? -320 : 320);
  g.save(); g.translate(ox, 0);
  panel(g, o.x, o.y, o.w, o.h, 30);
  const fr = S.friend, px = rtl() ? o.x + o.w - 70 : o.x + 70;
  const face = fr && (S.k === 'carve' ? cellCanvas(fr.sprite, 0, 112) : faceOf(fr, 112));
  g.save(); roundRect(g, px - 58, o.y + 12, 116, 116, 22); g.fillStyle = '#E3F6FF'; g.fill(); g.clip();
  if (face) { const sh = S.k === 'carve' ? Math.sin(S.t * 60) : 0; g.drawImage(face, Math.round(px - face.width / 2 + sh), o.y + 16); g.fillStyle = S.k === 'carve' ? 'rgba(150,210,240,0.35)' : 'rgba(0,0,0,0)'; g.fillRect(px - 58, o.y + 12, 116, 116); }
  g.restore();
  // who it is: name, kind, and that they are frozen
  const sx = rtl() ? o.x + 48 : o.x + o.w - 48;
  words(T(S.reveal ? 'lRescued' : ({ carve: 'lWants', smooth: S.thaw != null ? 'lCosy' : 'lWarming', stamp: 'lCosy', bath: 'lRescued' })[S.k] || 'lWants'), sx, o.y + 24, 18, 84, S.k === 'carve' ? '#2B78B8' : S.reveal || S.k === 'bath' ? '#2E9E5B' : '#E0703A'); // how the friend is doing: frozen, warming, cosy, rescued
  if (fr) { words(T(fr.name), sx, o.y + 62, 24, 88, PLUM); words(T(fr.kind), sx, o.y + 92, 16, 88, '#7A5A8C'); }
  // reward and wishes
  // bottom row, one centred group: the word Pay, the coin, the amount
  if (fr && fr.fav) { const d = dressOf(fr.fav), hx = px + (rtl() ? -36 : 36), hy = o.y + 106; glossDisc(g, hx, hy, 20, '#FFFFFF', '#FF9CC8'); drawCell(g, 'dress_sheet', d.cell, hx, hy, 30); favHeart(hx + 15, hy - 15, 9); } // what it loves, on its picture
  const ry = o.y + o.h - 26, pay = '+' + String(S.order.free ? cfg.coinPerStar : cfg.coinPerStar * 3 * (S.order.golden ? 2 : 1)), dir = rtl() ? -1 : 1;
  g.font = `800 28px ${FONT}`; const nw = g.measureText(pay).width; g.font = `800 20px ${FONT}`; const lw = Math.min(84, g.measureText(T('lPay')).width), gw = lw + 8 + 32 + 6 + nw, gx = o.x + o.w / 2 - dir * gw / 2;
  words(T('lPay'), gx + dir * lw / 2, ry + 2, 20, 84, PLUM); coinIcon(gx + dir * (lw + 8 + 16), ry, 16);
  g.font = `800 28px ${FONT}`; g.fillStyle = PLUM; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText(pay, gx + dir * (lw + 8 + 32 + 6 + nw / 2), ry + 2);
  const wish = [], wsp = 28, wy = o.y + 112; // M2 brings the cosy item wish here
  wish.forEach((k, i) => { const wx = sx + (i - (wish.length - 1) / 2) * wsp;
    if (k === 'g') glossDisc(g, wx, wy, 13, cfg.glitters.find((x) => x.id === S.order.glitter).c);
    else if (k === 'm') drawCell(g, 'gems_sheet', gemCell(S.order.gem), wx, wy, 30);
    else if (k === 's') { g.save(); g.translate(wx - 13, wy - 13); g.scale(0.26, 0.26); g.fillStyle = '#FF8FC0'; g.fill(pathOf(cfg.stamps.find((x) => x.id === S.order.stamp).shape)); g.restore(); }
    else words('?', wx, wy + 1, 24, 24, '#FFFFFF', PINK); });
  if (S.winterNew) banner(T('new'), px, o.y + 24, 20, 80, '#FFFFFF', 1, PINK);
  g.restore();
}
function drawCheck() { const b = CHECK(), r = b.s / 2, p = 1 + Math.sin(S.t * 6) * 0.05; g.save(); g.translate(b.x + r, b.y + r); g.scale(p, p); glossDisc(g, 0, 0, r, GREEN); g.strokeStyle = '#FFFFFF'; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-r * 0.32, -14); g.lineTo(-r * 0.08, -14 + r * 0.24); g.lineTo(r * 0.34, -14 - r * 0.26); g.stroke(); words(T('lDone'), 0, 30, 22, b.s - 36, '#FFFFFF'); g.restore(); }
function drawTray() {
  const rows0 = makeTray(S.k) ? null : trayItems(), dp = rows0 && rows0[0].length && rows0[0][0].k === 'dress' && !rows0[1].length ? dressPanel() : { x: 14, w: 692 };
  panel(g, dp.x, 908 + TRAY_DY, dp.w, 180, 34);
  if (makeTray(S.k)) return drawMakeTray(g, S);
  const rows = rows0;
  for (let row = 0; row < 2; row++) if (rows[row].length) { const k = rows[row][0].k; words(T('k' + k[0].toUpperCase() + k.slice(1)), mx(dp.x + 44), trayCell(row, rows[row][0]).y, 18, 76, PLUM); } // each row says what it holds, on the row's centre line
  for (let row = 0; row < 2; row++) for (const it of rows[row]) {
    const shakeIt = wiggle && (wiggle.k === it.k + it.id || (wiggle.k === 'stampsfull' && it.k === 'stamps'));
    const c = trayCell(row, it), x = c.x, y = c.y, wig = shakeIt ? Math.sin(wiggle.t * 40) * 6 : 0; // one row of stamps sits in the middle
    const sel = it.k === 'dress' ? S.stamps.some((q) => q.id === it.id) : oneRow(it) ? S.stampSel === it.j : row === 0 ? S.gemSel < 0 && S.glitSel === it.j : S.gemSel === it.j;
    if (sel) { g.fillStyle = 'rgba(255,95,162,0.25)'; g.beginPath(); g.arc(x, y, oneRow(it) ? 48 : 40, 0, TAU); g.fill(); g.strokeStyle = PINK; g.lineWidth = 5; g.stroke(); }
    g.save(); g.translate(x + wig, c.cy); g.scale(c.sc, c.sc); // a locked one is drawn smaller, in the upper part of its cell, over its price
    if (it.k === 'dress') { glossDisc(g, 0, 0, 40, S.friend && S.friend.fav === it.id ? '#FFE3EF' : '#EAF7FF'); drawCell(g, 'dress_sheet', dressOf(it.id).cell, 0, 0, 64); if (S.friend && S.friend.fav === it.id) favHeart(29, -29, 13); }
    else if (it.k === 'stamps') { glossDisc(g, 0, 0, 40, '#FFE3EF'); g.save(); g.translate(-26, -26); g.scale(0.52, 0.52); g.fillStyle = '#FF5FA2'; g.fill(pathOf(cfg.stamps[it.j].shape)); g.restore(); }
    else if (row === 0) { glossDisc(g, 0, 0, 34, cfg.glitters[it.j].c, '#FFFFFF'); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(-14 + ((k * 37) % 28), -10 + ((k * 23) % 22), 3, 3); } }
    else if (!drawCell(g, 'gems_sheet', cfg.gems[it.j].cell, 0, 0, 70)) glossDisc(g, 0, 0, 30, '#FF4D6D');
    g.restore();
    if (it.locked) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(x, c.cy, 22, 0, TAU); g.fill(); lock((c.lock[0] + c.lock[2]) / 2, c.lock[3] - 10, 22); priceTag(x, (c.tag[1] + c.tag[3]) / 2); }
  }
}
function priceTag(x, y) { glossPill(g, x - 40, y - 15, 80, 30, '#FFFFFF', '#FFC94D'); coinIcon(x - 22, y, 11); g.font = `800 20px ${FONT}`; g.fillStyle = PLUM; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.fillText(String(price()), x + 10, y + 1); }

// ---------- helper hand ----------
const handShown = () => mode === 'play' && view === 'play' && S.k !== 'bath' && S.enter <= 0 && !S.trim && !pen && ((!S.stepUsed && !save.learned.includes(S.k)) || S.idle > cfg.idleHand);
/** Where the hand is now: it acts out the current step's gesture on a loop. */
/** Points just outside the shape's line, in order round it, on the stretch that still has soap (null: none left). */
function traceOf(S) {
  const sp = S.soap, off = cfg.knifeR + 10;
  if (!S.trace) {
    const pts = []; let cx = 0, cy = 0;
    for (let y = 4; y < sp.h - 4; y += 4) for (let x = 4; x < sp.w - 4; x += 4) { const d = sp.sd[y * sp.w + x]; if (Math.abs(d + off) < 2.5) { pts.push([x, y]); cx += x; cy += y; } }
    if (!pts.length) return (S.trace = []), null;
    cx /= pts.length; cy /= pts.length;
    S.trace = pts.map(([x, y]) => [x, y, (Math.atan2(y - cy, x - cx) + Math.PI * 2.5) % (Math.PI * 2)]).sort((a, c) => a[2] - c[2]); // from the top, clockwise
  }
  const left = S.trace.filter(([x, y]) => sp.m[y * sp.w + x]);
  return left.length > 6 ? left.slice(0, Math.max(6, Math.round(S.trace.length * 0.35))) : null;
}
function handAt() {
  const b = cfg.bar, t = (S.t % 1.6) / 1.6, f = S.fit;
  if (isMake(S.k)) return makeHand(S, t);
  if (S.k === 'stamp' && S.friend) { const j = Math.max(0, dressFor(S.friend).findIndex((d) => d.id === S.friend.fav)), c = trayCell(0, { k: 'dress', j, locked: false }); return [c.x, c.y]; } // tap the friend's favourite
  if (S.k === 'smooth' && S.warm && S.ffit) { const ff = S.ffit, a = Math.sin(t * TAU * 2); return [b.x + ff.x + ff.w / 2 + a * 46, b.y + ff.y + ff.h * 0.42 + Math.cos(t * TAU) * 30]; }
  if (S.k === 'stamp') return [b.x + b.w / 2 + Math.sin(t * TAU) * 40, b.y + b.h * 0.45];
  if (S.k === 'carve') { // trace just outside the dashed line where soap is left, so the knife shows the cut
    const tr = traceOf(S);
    if (tr) { const p = tr[Math.min(tr.length - 1, Math.floor(ease(t) * tr.length))]; return [b.x + p[0], b.y + p[1]]; }
    let y = b.y + Math.max(24, f.oy * 0.5);
    for (let yy = 16; yy < b.h - 16; yy += 12) { const row = yy * b.w; let n = 0; for (let x = 10; x < b.w - 10; x += 8) if (S.soap.m[row + x] && S.soap.sd[row + x] < -cfg.knifeR) n++; if (n > 6) { y = b.y + yy; break; } }
    return [b.x + 30 + (b.w - 60) * ease(t), y];
  }
  if (S.k === 'smooth' && S.spotC) { const a = Math.sin(t * TAU * 2); return [b.x + S.spotC[0] + a * 30, b.y + S.spotC[1] + Math.cos(t * TAU) * 20]; } // rub where it is still rough
  if (S.k === 'smooth') { const a = Math.sin(t * TAU * 2), y = b.y + f.oy + 30 * f.s; return [b.x + f.ox + 10 * f.s + a * 26, y + Math.cos(t * TAU) * 20]; }
  const [x, y] = [b.x + b.w / 2 + Math.sin(t * TAU) * 60, b.y + b.h * 0.42];
  return [x, y];
}
function drawHand() {
  const [x, y] = handAt(), press = S.k === 'carve' || S.k === 'smooth' || S.k === 'stir' || S.k === 'cool' || S.k === 'pour' || ((S.t % 1.6) / 1.6 > 0.5);
  g.save(); g.translate(x, y + (S.k === 'carve' || S.k === 'smooth' ? 56 : 0)); const k = press ? 0.92 : 1; g.scale(k, k); g.rotate(-0.35);
  g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-14, -10, 0, -12); g.quadraticCurveTo(14, -10, 12, 0); g.lineTo(14, 56); g.quadraticCurveTo(40, 54, 44, 74); g.quadraticCurveTo(46, 120, 18, 132); g.lineTo(-22, 132); g.quadraticCurveTo(-44, 110, -40, 78); g.quadraticCurveTo(-34, 60, -12, 62); g.closePath();
  g.fillStyle = 'rgba(74,35,102,0.25)'; g.translate(5, 6); g.fill(); g.translate(-5, -6);
  g.fillStyle = '#FFFFFF'; g.fill(); g.lineWidth = 6; g.strokeStyle = PLUM; g.stroke();
  g.restore();
}

// ---------- bath and result ----------
/** The cocoa tub: the friend drops into a mug of hot cocoa and sits in it to the waist, steam rising. */
function drawCocoa() {
  const rv = S.reveal, t = rv.t, rise = ease(t / 0.5), by = BOWL.y + 28 + (1 - rise) * 800, tub = cellCanvas('cocoa_tub', 0, 470); // a little low, so a hat never meets the result rows above
  if (t > 2.4 && S.score.stars >= 2) rays(g, BOWL.x, by, 420, t, Math.min(0.7, (t - 2.4) * 1.5));
  g.fillStyle = 'rgba(70,40,30,0.22)'; g.beginPath(); g.ellipse(BOWL.x, by + 222, 216, 28, 0, 0, TAU); g.fill();
  const th = tub ? tub.height : 520, top = by - th / 2, surf = top + th * 0.3;
  if (tub) g.drawImage(tub, Math.round(BOWL.x - tub.width / 2), Math.round(top)); else { glossDisc(g, BOWL.x, by, 250, '#FFF4E6'); glossDisc(g, BOWL.x, by - 60, 200, '#7A4A2E'); }
  const sm = rv.small, drop = ease((t - 0.1) / 0.45), bob = t > 0.55 ? Math.sin(t * 2.4) * 4 : 0, sc = t < 0.55 ? 1.2 - 0.2 * drop : 1 + Math.sin(Math.min(1, (t - 0.55) * 4) * Math.PI) * 0.05;
  if (t <= 0.1) return;
  const jt = (t - 1.05) / 0.6, jump = jt > 0 && jt < 1 ? Math.sin(jt * Math.PI) * 70 : 0, wig = t > 0.6 ? Math.sin(t * 5.2) * 0.035 : 0; // the big happy jump out of the cocoa, then a cosy wiggle
  if (jt >= 1 && !rv.splashed) { rv.splashed = true; for (let i = 0; i < 8; i++) fx.twinkle(BOWL.x + (R() - 0.5) * 300, surf + 10 + (R() - 0.5) * 30, 12 + R() * 8, 0.6, i % 2 ? '#FFE27A' : '#FFFFFF'); SFX.plop(); }
  const w = sm.width * sc, h = sm.height * sc, x = BOWL.x - w / 2, y = surf - h * 0.62 - (1 - drop) * 520 + bob - jump;
  // the friend sits in the cocoa behind the front row of marshmallows: it is cut along the near curve of the cocoa
  // (an ellipse on the mug's opening, in the tub image's own pixels), not along a straight line through the marshmallows
  const tk = th / 583, tl = Math.round(BOWL.x - (tub ? tub.width : th * 0.96) / 2), ox = tl + 232 * tk, oy = Math.round(top) + 186 * tk, orx = 190 * tk, ory = 26 * tk;
  g.save(); g.beginPath(); g.moveTo(-10, -OFF); g.lineTo(W + 10, -OFF); g.lineTo(W + 10, oy); g.lineTo(ox + orx, oy); g.ellipse(ox, oy, orx, ory, 0, 0, Math.PI, false); g.lineTo(-10, oy); g.closePath(); g.clip();
  g.translate(BOWL.x, y + h); g.rotate(wig); g.drawImage(sm, -w / 2, -h, w, h); g.restore();
  if (S.before && t > 1.6) { // before: the frozen block, pinned like a photo beside the cosy friend
    const p = popIn((t - 1.6) * 1.6), cw = 150, chh = 186, bx = mx(22, cw), byy = top + 20, bf = S.before, k = Math.min((cw - 20) / bf.width, (chh - 56) / bf.height);
    g.save(); g.translate(bx + cw / 2, byy + chh / 2); g.rotate((rtl() ? 1 : -1) * 0.1); g.scale(p, p);
    g.fillStyle = 'rgba(40,20,50,0.25)'; roundRect(g, -cw / 2 + 4, -chh / 2 + 6, cw, chh, 14); g.fill();
    g.fillStyle = '#FFFFFF'; roundRect(g, -cw / 2, -chh / 2, cw, chh, 14); g.fill();
    g.fillStyle = '#D6F0FF'; g.fillRect(-cw / 2 + 10, -chh / 2 + 10, cw - 20, chh - 56); g.drawImage(bf, -bf.width * k / 2, -chh / 2 + 10 + (chh - 56 - bf.height * k) / 2, bf.width * k, bf.height * k);
    words(T('before'), 0, chh / 2 - 23, 24, cw - 24, '#2B78B8'); g.restore();
  }
}
function drawBath() {
  if (S.reveal.cocoa) return drawCocoa();
  const rv = S.reveal, t = rv.t, rise = ease(t / 0.5), by = BOWL.y + (1 - rise) * 800;
  if (t > 2.4 && S.score.stars >= 2) rays(g, BOWL.x, by, 420, t, Math.min(0.7, (t - 2.4) * 1.5));
  g.fillStyle = 'rgba(92,52,70,0.22)'; g.beginPath(); g.ellipse(BOWL.x, by + BOWL.d * 0.46, BOWL.d * 0.42, 34, 0, 0, TAU); g.fill();
  if (!drawBowl(g, BOWL.x, by, BOWL.d)) { glossDisc(g, BOWL.x, by, BOWL.d / 2, '#FFFFFF'); glossDisc(g, BOWL.x, by, BOWL.d * 0.42, '#7FE0EA'); }
  const sm = rv.small, drop = ease((t - 0.1) / 0.45), bob = t > 0.55 ? Math.sin(t * 2.4) * 5 : 0, sc = t < 0.55 ? 1.35 - 0.35 * drop : 1 + Math.sin(Math.min(1, (t - 0.55) * 4) * Math.PI) * 0.04;
  const x = BOWL.x - sm.width * sc / 2, y = by - sm.height * sc / 2 - (1 - drop) * 420 + bob;
  if (t > 0.1) {
    if (sc !== 1) g.drawImage(sm, x, y, sm.width * sc, sm.height * sc); else g.drawImage(sm, Math.round(x), Math.round(y));
    if (t > 0.6) { // foam gathering around the soap where it meets the water
      const a = Math.min(1, (t - 0.6) * 1.2); g.globalAlpha = a;
      for (const [fx0, fy0, r0] of rv.foam) { const r = r0 * (0.6 + 0.4 * a) + Math.sin(t * 3 + fx0) * 1.5; g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(x + fx0, y + fy0, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(150,215,255,0.8)'; g.lineWidth = 1.5; g.stroke(); }
      g.globalAlpha = 1;
    }
  }
}
// ---------- before/after handle on the finished soap ----------
// The block as it was covers the reading-start side of the soap in the bowl up to a handle. The handle sweeps in once by
// itself, rests near the edge and follows a finger; holding it pauses the timed move to the next soap, and letting go starts the wait again. rv.wk is the covered share.
let beforeCv = null; // one canvas for every soap's "before" copy
const wipeOn = () => !!(view === 'play' && S && S.before && S.reveal && !S.reveal.cocoa && save.ftue && S.reveal.t > cfg.wipe.at); // shortcut: the frozen/warm compare comes back with the village (M3)
const wipeBox = () => { const sm = S.reveal.small; return { x: BOWL.x - sm.width / 2, y: BOWL.y - sm.height / 2, w: sm.width, h: sm.height }; };
const wipeX = () => { const b = wipeBox(), k = S.reveal.wk || 0; return b.x + b.w * (rtl() ? 1 - k : k); };
const wipeK = (p) => { const b = wipeBox(), k = Math.min(0.96, Math.max(0.04, (p[0] - b.x) / b.w)); return rtl() ? 1 - k : k; };
const wipeGrab = (p) => { if (!wipeOn()) return false; const b = wipeBox(); return Math.abs(p[0] - wipeX()) < 56 && p[1] > b.y - 30 && p[1] < Math.min(b.y + b.h + 30, 800); };
function drawWipe() {
  if (!wipeOn()) return;
  const rv = S.reveal, wp = cfg.wipe, u = (rv.t - wp.at) / wp.secs;
  if (!rv.hold && !rv.noAuto) rv.wk = u >= 1 ? wp.rest : u < 0.45 ? wp.peek * ease(u / 0.45) : wp.peek + (wp.rest - wp.peek) * ease((u - 0.45) / 0.55);
  const b = wipeBox(), x = wipeX(), bob = Math.sin(rv.t * 2.4) * 5, cy = b.y + b.h / 2 + bob;
  const rad = BOWL.d / 2 - 14, dx = Math.min(rad, Math.abs(x - BOWL.x)), half = Math.sqrt(rad * rad - dx * dx); // the block and the line stay inside the bowl's rim
  g.save(); g.beginPath(); g.arc(BOWL.x, BOWL.y, rad, 0, TAU); g.clip(); g.beginPath(); if (rtl()) g.rect(x, b.y - 20, b.x + b.w - x + 20, b.h + 60); else g.rect(b.x - 20, b.y - 20, x - b.x + 20, b.h + 60); g.clip();
  g.drawImage(S.before, Math.round(b.x), Math.round(b.y + bob)); g.restore();
  g.lineCap = 'round'; for (const [c, lw] of [[PLUM, 12], ['#FFFFFF', 6]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x, BOWL.y - half + 8); g.lineTo(x, Math.min(BOWL.y + half - 8, 800)); g.stroke(); }
  const tag = (key, cx, y, base) => { g.save(); g.translate(cx, y); g.font = `800 24px ${FONT}`; const w = Math.min(130, g.measureText(T(key)).width) + 36; glossPill(g, -w / 2, -24, w, 48, base, '#FFFFFF'); words(T(key), 0, 1, 24, 130, '#FFFFFF', PLUM); g.restore(); };
  const s = rtl() ? -1 : 1, top = BOWL.y - BOWL.d / 2 + 22; // one word per side, fixed on the mat at the bowl's top corners
  tag('before', BOWL.x - s * 228, top, '#9A86B8'); tag('after', BOWL.x + s * 228, top, GREEN);
  const p = rv.hold ? 1 : 1 + Math.sin(rv.t * 5) * 0.05; g.save(); g.translate(x, cy); g.scale(p, p); glossDisc(g, 0, 0, 40, '#FFFFFF');
  g.fillStyle = PINK; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 28, 0); g.lineTo(d * 9, -15); g.lineTo(d * 9, 15); g.closePath(); g.fill(); } g.restore();
}
function drawResult() {
  const rv = S.reveal, t = rv.t;
  if (S.order.free) { if (t > 1) banner(T('love'), 360, RES_Y()[1], 40, 600, PLUM, popIn(t - 1)); }
  else {
    for (let i = 0; i < 3; i++) { const [x, y] = starXY(i), on = i < rv.stars, s = on ? 42 * popIn(t - 2.6 - i * 0.28) : 34; starPath(x, y, s); g.fillStyle = on ? '#FFD23F' : 'rgba(255,255,255,0.6)'; g.fill(); g.lineWidth = 6; g.strokeStyle = on ? '#FFFFFF' : 'rgba(74,35,102,0.25)'; g.stroke(); }
    if (t > 2.6 + rv.stars * 0.28) banner(T(['p1', 'p1', 'p2', 'p3'][S.score.stars]), 360, RES_Y()[1], 34, 600, PLUM, popIn(t - 2.6 - rv.stars * 0.28));
    if ((rv.daily || S.tip) && t > 3.4) { // the daily gift: seven days of growing coins; today's is paid with this soap, tomorrow's is the reason to come back
      const p = popIn(t - 3.4), d = save.dg.day, w = 560, s = rtl() ? -1 : 1, str = rv.daily ? `${T('day')} ${rv.daily.day}  +${rv.daily.coins}` : `${T('tmr')}  +${dailyNext(cfg.retain, save)}`;
      g.save(); g.translate(360, RES_Y()[2]); g.scale(p, p);
      glossPill(g, -w / 2, -32, w, 64, '#FFFFFF', '#FF9CC8'); giftIcon(s * (-w / 2 + 44), 0, 20, 0);
      for (let i = 0; i < 7; i++) { const x = s * (-w / 2 + 88 + i * 28), on = i < d, now = rv.daily && i === d - 1; g.fillStyle = on ? (now ? '#FFC928' : PINK) : 'rgba(74,35,102,0.18)'; g.beginPath(); g.arc(x, 0, now ? 11 + Math.sin(t * 6) * 1.5 : 9, 0, TAU); g.fill(); }
      g.font = `800 26px ${FONT}`; const tw = Math.min(DAILY_TEXT, g.measureText(str).width); // words and coin sit together at the far end, 24 px in, as the gift sits 24 px in at the near end
      coinIcon(s * (w / 2 - 24 - 16), 0, 16); words(str, s * (w / 2 - 24 - 32 - 8 - tw / 2), 2, 26, DAILY_TEXT, PLUM);
      g.restore();
    }
  }
  // the customer and the three bars (the finale's plate takes their place)
  if (t > 0.9 && !(rv.finale && t > 3.2)) {
    const k = ease((t - 0.9) / 0.4), y0 = 824 + (1 - k) * 300; // ends at 942: the next button's ring keeps a clear gap below it
    panel(g, 20, y0, 680, 118, 30);
    const face = S.friend ? faceOf(S.friend, 150) : cellCanvas('customer_' + S.order.customer, MOOD[S.mood] ?? 0, 170), fxp = mx(24, 120);
    if (face) { g.save(); roundRect(g, fxp, y0 - 46, 120, 160, 24); g.clip(); g.drawImage(face, Math.round(fxp + 60 - face.width / 2), y0 - 50); g.restore(); } // the customer leans up out of the panel
    if (t > 1.2 && !S.order.free) { // what they say, in a bubble above their head (a free soap has its own banner)
      const say = T(S.score.stars >= 2 ? 'love' : 'thanks'), pop = popIn(t - 1.2);
      g.font = `800 24px ${FONT}`; const sp = say.split(' '), cut = Math.ceil(sp.length / 2); // it stays in the strip beside the bowl, never over the soap or the before/after handle: long words go on two lines at full size
      const rows = g.measureText(say).width > 110 && sp.length > 1 ? [sp.slice(0, cut).join(' '), sp.slice(cut).join(' ')] : [say];
      const bw = Math.min(110, Math.max(...rows.map((r) => g.measureText(r).width))) + 28, bh = rows.length * 30 + 22;
      g.save(); g.translate(mx(10, bw) + bw / 2, y0 - 34); g.scale(pop, pop);
      panel(g, -bw / 2, -bh, bw, bh, 24); g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(-12, -4); g.lineTo(0, 14); g.lineTo(12, -4); g.fill();
      rows.forEach((r, i) => words(r, 0, -bh + 27 + i * 30, 24, 110, PLUM)); g.restore();
    }
    if (S.order.free) words(T('thanks'), 400, y0 + 60, 40, 480, PLUM);
    else {
      const vals = [S.score.shape, S.score.smooth, S.score.sparkle], keys = ['shape', 'smoothBar', 'sparkleBar'], cols = ['#FF5FA2', '#3EC5FF', '#FFC928'];
      for (let i = 0; i < 3; i++) {
        const by = y0 + 22 + i * 32, bx = mx(156, 524), fill = i < rv.bars ? ease((t - 1.1 - i * 0.45) / 0.4) * vals[i] : 0;
        g.textAlign = rtl() ? 'right' : 'left'; g.direction = rtl() ? 'rtl' : 'ltr'; g.font = `800 22px ${FONT}`; g.fillStyle = PLUM; g.textBaseline = 'middle';
        g.fillText(T(keys[i]), rtl() ? bx + 524 : bx, by + 2); g.direction = 'ltr';
        const tx = mx(270, 400);
        g.fillStyle = 'rgba(74,35,102,0.12)'; roundRect(g, tx, by - 10, 400, 22, 11); g.fill();
        if (fill > 0) { g.fillStyle = cols[i]; roundRect(g, rtl() ? tx + 400 - 400 * fill : tx, by - 10, Math.max(22, 400 * fill), 22, 11); g.fill(); g.fillStyle = 'rgba(255,255,255,0.45)'; roundRect(g, rtl() ? tx + 400 - 400 * fill + 6 : tx + 6, by - 7, Math.max(10, 400 * fill - 12), 6, 3); g.fill(); }
      }
    }
  }
  if (rv.flash !== undefined && rv.flash < 1.3) { // the flash, then the photo card flies to the shelf button
    const f = rv.flash; if (f < 0.35) { g.fillStyle = `rgba(255,255,255,${0.85 * (1 - f / 0.35)})`; g.fillRect(0, -OFF, W, HV); }
    const th = save.shelf[0] && THUMBS.get(save.shelf[0]);
    if (th && f > 0.15) {
      // it shrinks as it slides to the screen's side, rises along the edge and drops into the shelf button, so it never crosses the result's words
      const k = Math.max(0, ease((f - 0.35) / 0.9)), sb = SHELFB(), sx = rtl() ? 28 : 692, top = 150 - OFF * 0.5, lerp = (a, b, q) => a + (b - a) * Math.min(1, Math.max(0, q));
      const x = k < 0.35 ? lerp(BOWL.x, sx, k / 0.35) : k < 0.75 ? sx : lerp(sx, sb.x + 46, (k - 0.75) / 0.25);
      const y = k < 0.35 ? BOWL.y : k < 0.75 ? lerp(BOWL.y, top, (k - 0.35) / 0.4) : lerp(top, sb.y + 46, (k - 0.75) / 0.25), sc = lerp(1.2, 0.22, k / 0.35);
      g.save(); g.translate(x, y); g.rotate(-0.12 + Math.max(0, k) * 0.5); g.scale(sc, sc);
      g.fillStyle = 'rgba(92,52,70,0.25)'; roundRect(g, -84, -94, 176, 196, 14); g.fill();
      g.fillStyle = '#FFFFFF'; roundRect(g, -90, -100, 180, 200, 14); g.fill();
      g.fillStyle = '#E9F7FF'; roundRect(g, -78, -88, 156, 156, 8); g.fill(); g.drawImage(th, -th.width / 2, -10 - th.height / 2);
      g.restore();
    }
  }
  if (t > 1.5) { // a peek at the next order: its shape in its colour, gold when it is a golden soap
    const no = makeOrder(save.n), nx = mx(546, 150), ny = 983, mb = MARBLE(no.marble), pop = popIn(t - 1.5);
    g.save(); g.translate(nx + 75, ny + 45); g.scale(pop, pop); glossPill(g, -75, -40, 150, 80, no.golden ? '#FFE27A' : '#FFFFFF', '#FF9CC8');
    if (no.shape === 'friend') { const nf = friendOf(no.friend), c = cellCanvas(nf.sprite, 0, 64); g.save(); roundRect(g, -68, -34, 60, 68, 14); g.fillStyle = '#D6F0FF'; g.fill(); g.clip(); if (c) g.drawImage(c, -38 - c.width / 2, -32); g.fillStyle = 'rgba(150,210,240,0.45)'; g.fillRect(-68, -34, 60, 68); g.restore(); words(T('lNext'), 30, -13, 20, 80, '#2B78B8'); words(T(nf.name), 30, 14, 22, 84, PLUM); g.restore(); }
    else if (no.shape !== 'free') { g.save(); g.translate(-62, -24); g.scale(0.48, 0.48); g.fillStyle = mb.kind === 'layers' ? '#FFB3E0' : mb.base; g.fill(pathOf(no.shape)); g.lineWidth = 6; g.strokeStyle = '#FFFFFF'; g.stroke(pathOf(no.shape)); g.restore(); }
    if (no.shape !== 'friend') { const tx = no.shape === 'free' ? 0 : 26; words(T('shape'), tx, -13, 20, 84, PLUM); words(`${save.made.length}/${cfg.shapes.length}`, tx, 14, 28, 84, PLUM); // shapes made so far: the long goal, with its word
    g.restore(); }
  }
  if (t > 1.5) { const p = 1 + Math.sin(t * 5) * 0.06; g.save(); g.translate(NEXT.x, NEXT.y); g.scale(p, p); glossDisc(g, 0, 0, NEXT.r, GREEN); g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(-10, -30); g.lineTo(18, -12); g.lineTo(-10, 6); g.closePath(); g.fill(); words(T('lNext'), 0, 30, 22, NEXT.r * 2 - 36, '#FFFFFF'); g.restore();
    const left = rv.hold ? 0 : 1 - (t - Math.max(3.4, rv.from || 0)) / tuneOf('revealSeconds'); if (t > 3.4 && left > 0 && left <= 1) { g.lineCap = 'round'; for (const [c, lw] of [['rgba(31,156,75,0.9)', 12], ['#FFFFFF', 7]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(NEXT.x, NEXT.y, NEXT.r + 7, -Math.PI / 2, -Math.PI / 2 + TAU * left); g.stroke(); } } } // the ring runs down, then the next soap starts by itself
  if (t > 3.5) drawShareButton();
  if (S.friend && t > 1.2) drawYard(t);
  if (rv.region && t > 3.0 && (rv.finale || t < 6.2)) { // the region-saved ribbon over a sun sweep (the finale's stays)
    const u = t - 3.0, a = rv.finale ? Math.min(1, u * 4) : Math.min(1, u * 4, (6.2 - t) * 3), sw = -200 + u / 1.6 * 1120;
    g.save(); g.globalAlpha = a * 0.5; const sg = g.createLinearGradient(sw - 160, 0, sw + 160, 0); sg.addColorStop(0, 'rgba(255,240,180,0)'); sg.addColorStop(0.5, 'rgba(255,240,180,0.9)'); sg.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = sg; g.fillRect(0, -OFF, W, HV); g.restore();
    if (rv.finale) { g.save(); g.globalAlpha = a; const pg = g.createLinearGradient(0, 640, 0, 956); pg.addColorStop(0, '#F4FAFF'); pg.addColorStop(1, '#DCEFFB'); g.fillStyle = pg; roundRect(g, 16, 640, 688, 316, 36); g.fill(); g.lineWidth = 4; g.strokeStyle = '#FFFFFF'; g.stroke(); g.restore(); } // a frosted plate so the parade reads over the result card
    g.save(); g.globalAlpha = a; const p = popIn(u * 1.2); g.translate(360, rv.finale ? 684 : 560); g.scale(p, p);
    const msg = rv.finale ? T('finale') : T('rDone').replace('{r}', T(rv.region.name)); g.font = `800 44px ${FONT}`; const tw = Math.min(660, g.measureText(msg).width + 96); glossPill(g, -tw / 2, -52, tw, 104, '#FFE27A', '#FFFFFF'); words(msg, 0, 2, 44, tw - 64, PLUM, '#FFFFFF');
    if (rv.finale) { g.font = `800 28px ${FONT}`; const t2 = T('finale2'), w2 = Math.min(560, g.measureText(t2).width + 64); glossPill(g, -w2 / 2, 66, w2, 60, '#FFFFFF', '#FFE27A'); words(t2, 0, 97, 28, w2 - 40, '#2B78B8'); }
    g.restore();
    if (rv.finale && u > 0.6) drawParade(u - 0.6);
  }
}
function drawShareButton() {
  const b = SHAREB(); glossPill(g, b.x, b.y, b.w, b.h, '#FF5FA2', '#FFFFFF');
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, icx = rtl() ? cx + 66 : cx - 66; g.strokeStyle = '#FFFFFF'; g.fillStyle = '#FFFFFF'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(icx - 22, cy); g.lineTo(icx + 10, cy - 18); g.moveTo(icx - 22, cy); g.lineTo(icx + 10, cy + 18); g.stroke();
  for (const [x, y] of [[icx - 22, cy], [icx + 12, cy - 19], [icx + 12, cy + 19]]) { g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); }
  words(T('share'), rtl() ? cx - 28 : cx + 28, cy + 1, 30, 124, '#FFFFFF', PLUM);
}

// ---------- shelf ----------
/** A small render of a saved soap for the shelf (made once, one per frame). */
function thumbOf(e) {
  if (THUMBS.has(e)) return THUMBS.get(e);
  if (e.fr) { const c = dressedFriend(friendOf(e.fr), e.wn || [], 150); if (!c) return null; const out = thumbFrom(c); THUMBS.set(e, out); return out; } // a rescued friend in what it wore
  if (thumbOf.busy === bootT) return null; thumbOf.busy = bootT;
  const b = cfg.bar, w = Math.round(b.w / 3), h = Math.round(b.h / 3), m = decodeMask(e.m, w, h);
  if (!m) { THUMBS.set(e, null); return null; }
  const K = { protect: 3, core: 8, tol: 10, bevel: 2, depth: 10, margin: 7, shadowX: 3, shadowY: 3 };
  const s = makeSoap(w, h, m, m, K), c = document.createElement('canvas'), mb = MARBLE(e.mb), ss = Math.round(cfg.stampSize / 3);
  for (const [id, x, y] of e.st || []) { const st = cfg.stamps.find((q) => q.id === id); if (st) pressStamp(s, stampShape(st.shape, ss), ss, x / 3, y / 3); }
  attachPaint(s, c, albedoOf(mb.id, w, h), mb.inner);
  const q = c.getContext('2d'), r = rng(e.gc + 5), gl = cfg.glitters[e.g] || cfg.glitters[0];
  for (let k = 0, n = Math.min(400, e.gc / 3); k < n; k++) { const x = Math.floor(r() * w), y = Math.floor(r() * h); if (m[y * w + x]) { q.fillStyle = gl.c; q.fillRect(x + K.margin, y + K.margin, 1.5, 1.5); } }
  for (const [id, x, y] of e.gems) { const cc = cellCanvas('gems_sheet', gemCell(id), 16); if (cc) q.drawImage(cc, x / 3 + K.margin - 8, y / 3 + K.margin - 8); }
  const out = thumbFrom(c); THUMBS.set(e, out); return out;
}
// ---------- the Snow Village: one page per region (its own scenery and building), then the rare friends ----------
/** Village y for a 720x1280 layout, stretched to the whole visible height on a taller screen. */
const VY = (y) => -OFF + y * (1280 + 2 * OFF) / 1280;
const VIL_SPOTS = [[130, 690, 0.94], [360, 670, 0.94], [590, 690, 0.94], [140, 1000, 1.1], [360, 1020, 1.1], [580, 1000, 1.1]]; // x, feet y, scale: a back row and a front row
const RARE_SPOTS = () => [...Array(14).keys()].map((i) => { const row = i < 8 ? Math.floor(i / 4) : 2 + Math.floor((i - 8) / 3), n = row < 2 ? 4 : 3, j = i < 8 ? i % 4 : (i - 8) % 3; return [360 + (j - (n - 1) / 2) * 168, 470 + row * 176, 0.62]; });
let vilTap = null, vilPage = 0, vilT = 0; // the friend tapped last (its hop and name), the page on show, time on this page
const villageSpots = () => (vilPage < cfg.regions.length ? VIL_SPOTS : RARE_SPOTS()).map(([x, y, k]) => [mx(x), VY(y), k]);
/** The friends of the page on show, each with the outfit it wore when it was saved (null while still frozen). */
function villageFriends() {
  const list = vilPage < cfg.regions.length ? REGS().slice(vilPage * 6, vilPage * 6 + 6) : RARES();
  return list.map((fr) => ({ fr, wn: save.wore[fr.id] || null }));
}
const savedIn = (p) => (p < cfg.regions.length ? REGS().slice(p * 6, p * 6 + 6) : RARES()).filter((f) => save.wore[f.id]).length;
/** The page to open on: where the newest friend lives. */
function openVillage() { const e = save.shelf[0], f = e && e.fr && cfg.friends.find((x) => x.id === e.fr); vilPage = f ? (f.rare ? cfg.regions.length : Math.floor(REGS().indexOf(f) / 6)) : 0; vilT = 0; vilTap = null; }
const PAGEB = (d) => ({ x: d < 0 ? mx(16, 96) : mx(608, 96), y: VY(150) - 16, s: 96 }); // the arrows beside the page's name
const CHIP = (i) => { const n = cfg.regions.length + 1, w = 88, gap = (688 - n * w) / (n - 1); return { x: mx(16 + i * (w + gap), w), y: VY(1150), w, h: 104 }; };
/** Falling snow, two depths, from time alone (no particles to keep). */
function snowfall(top, bot, t) {
  g.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 46; i++) { const sp = i % 2 ? 46 : 80, r = i % 2 ? 3.5 : 6, h = bot - top + 40, x = ((i * 157.3 + Math.sin(t * 0.8 + i) * 26) % W + W) % W, y = top - 20 + ((i * 97.1 + t * sp) % h); g.globalAlpha = i % 2 ? 0.55 : 0.85; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
}
function drawVillage() {
  const P = vilPage, rg = cfg.regions[P], bg = image(rg ? rg.bg : 'bg_snowy_yard') || image('bg_snowy_yard'), top = 120 - OFF, h = 1280 + OFF - top, t = S.t;
  if (rg && cfg.regions[P + 1]) want(cfg.regions[P + 1].bg); // the next page's scenery on its way
  if (bg) { const k = Math.max(W / bg.naturalWidth, h / bg.naturalHeight); g.save(); g.beginPath(); g.rect(0, top, W, h); g.clip(); g.drawImage(bg, (W - bg.naturalWidth * k) / 2, top, bg.naturalWidth * k, bg.naturalHeight * k); g.restore(); } else { g.fillStyle = '#E8F6FF'; g.fillRect(0, top, W, h); }
  if (!rg) { const gl = g.createRadialGradient(360, VY(640), 60, 360, VY(640), 620); gl.addColorStop(0, 'rgba(255,226,122,0.55)'); gl.addColorStop(1, 'rgba(255,226,122,0)'); g.fillStyle = gl; g.fillRect(0, top, W, h); } // the rare page glows gold
  if (rg && rg.smoke && bg) for (let i = 0; i < 5; i++) { const k = Math.max(W / bg.naturalWidth, h / bg.naturalHeight), u = ((t * 0.35 + i / 5) % 1), [sx, sy] = rg.smoke, x = (W - bg.naturalWidth * k) / 2 + sx * bg.naturalWidth / 720 * k + Math.sin(u * 5 + i) * 14 + u * 30, y = top + sy * bg.naturalHeight / 1280 * k - u * 140; g.fillStyle = `rgba(255,255,255,${0.5 * (1 - u)})`; g.beginPath(); g.arc(x, y, 12 + u * 26, 0, TAU); g.fill(); } // chimney smoke
  const sn = g.createLinearGradient(0, VY(520), 0, 1280 + OFF); sn.addColorStop(0, 'rgba(255,255,255,0)'); sn.addColorStop(0.3, 'rgba(248,252,255,0.45)'); sn.addColorStop(1, 'rgba(242,250,255,0.85)');
  g.fillStyle = sn; g.fillRect(0, VY(520), W, 1280 + OFF - VY(520)); // a snowy village green the friends stand on
  // title: the village, then the page with arrows either side, then this page's count; drawn after the snowfall, so no flake crosses a word
  const pn = rg ? T(rg.name) : T('rRare'); g.font = `800 40px ${FONT}`; const tw = Math.min(440, g.measureText(pn).width + 72);
  const fs = villageFriends(), m = fs.length, cnt = T('vCount').replace('{n}', fs.filter((f) => f.wn).length).replace('{m}', m); g.font = `800 24px ${FONT}`; const cw = Math.min(400, g.measureText(cnt).width + 56);
  const drawTitle = () => {
    glossPill(g, 360 - tw / 2, VY(150) - 4, tw, 72, rg ? '#FFFFFF' : '#FFE27A', '#9FDCF5'); words(pn, 360, VY(150) + 34, 40, tw - 48, PLUM);
    for (const d of [-1, 1]) { const pb = PAGEB(d), cx = pb.x + 48, cy = pb.y + 48; glossDisc(g, cx, cy, 48, '#FFFFFF', '#5DB8E8'); const dir = (rtl() ? -d : d); g.fillStyle = '#2B78B8'; g.beginPath(); g.moveTo(cx + dir * 16, cy); g.lineTo(cx - dir * 12, cy - 20); g.lineTo(cx - dir * 12, cy + 20); g.closePath(); g.fill(); const lb = T(d < 0 ? 'lBack' : 'lNext'); g.font = `800 24px ${FONT}`; const lw = Math.min(128, Math.max(96, g.measureText(lb).width + 32)); glossPill(g, cx - lw / 2, cy + 56, lw, 40, '#FFFFFF', '#5DB8E8'); words(lb, cx, cy + 77, 24, lw - 20, '#2B78B8'); } // both arrows always work: the pages wrap around
    glossPill(g, 360 - cw / 2, VY(244), cw, 48, '#E3F6FF', '#FFFFFF'); words(cnt, 360, VY(244) + 25, 24, cw - 32, '#2B78B8');
  };
  snowfall(top, 1280 + OFF, t); drawTitle(); // snow behind the words and the friends' name tags
  const sp = villageSpots(), newest = save.shelf[0] && save.shelf[0].fr, order = [...sp.keys()].sort((a, b) => sp[a][1] - sp[b][1]); // back row first
  for (const i of order) {
    const f = fs[i], [x, fy, k] = sp[i], hh = 240 * k;
    g.fillStyle = 'rgba(60,110,150,0.16)'; g.beginPath(); g.ellipse(x, fy, 70 * k, 14 * k, 0, 0, TAU); g.fill();
    if (f.fr.rare && f.wn) { g.save(); g.lineWidth = 6; g.strokeStyle = '#FFD23F'; g.fillStyle = 'rgba(255,226,122,0.35)'; g.beginPath(); g.ellipse(x, fy - hh * 0.45, 92 * k, hh * 0.62, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); } // a rare friend's gold rim
    if (!f.wn) { // still frozen: an ice block with its faint silhouette and a question mark
      const bw = 128 * k, bh = 168 * k; g.save(); roundRect(g, x - bw / 2, fy - bh, bw, bh, 20 * k); g.fillStyle = f.fr.rare ? 'rgba(255,240,190,0.9)' : 'rgba(205,239,255,0.9)'; g.fill(); g.clip();
      const c = cellCanvas(f.fr.sprite, 0, bh * 0.86); if (c) { g.globalAlpha = 0.2; g.filter = 'brightness(0.35)'; g.drawImage(c, x - c.width / 2, fy - bh * 0.93); g.filter = 'none'; g.globalAlpha = 1; } // the shape is there, the friend is a surprise
      const gl = (t * 0.4 + i * 0.23) % 1.6; if (gl < 1) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.save(); g.translate(x - bw / 2 + gl * (bw + 40) - 20, fy - bh); g.rotate(0.35); g.fillRect(0, -10, 14, bh + 30); g.restore(); } // a glint runs across
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x - bw / 2 + 10, fy - bh + 10, 10, bh - 20); g.restore();
      g.lineWidth = 4; g.strokeStyle = f.fr.rare ? '#FFD23F' : '#FFFFFF'; roundRect(g, x - bw / 2, fy - bh, bw, bh, 20 * k); g.stroke();
      words('?', x, fy - bh / 2, 52 * k, 60, '#FFFFFF', f.fr.rare ? '#E5A800' : '#5FB4E6'); continue;
    }
    const key = 'v|' + f.fr.id + '|' + f.wn.join() + '|' + Math.round(hh); if (!YARD.has(key)) { const c0 = dressedFriend(f.fr, f.wn, hh); if (!c0) continue; YARD.set(key, c0); }
    const c = YARD.get(key), ph = i * 1.7, tp = vilTap && vilTap.i === i ? vilTap.t : 9;
    const hop = Math.pow(Math.max(0, Math.sin(t * 1.6 + ph)), 12) * 14 + (tp < 0.5 ? Math.sin(tp / 0.5 * Math.PI) * 46 : 0), br = 1 + Math.sin(t * 2.2 + ph) * 0.015;
    const ch = c.height, cw2 = c.width; g.save(); g.translate(x, fy + hh * 0.14 - hop); g.scale(1 / br, br); g.rotate(tp < 0.8 ? Math.sin(tp * 18) * 0.08 * (1 - tp / 0.8) : Math.sin(t * 1.1 + ph) * 0.02); g.drawImage(c, -cw2 / 2, -ch); g.restore();
    if (f.fr.id === newest) banner(T('new'), Math.min(W - 80, x + 52 * k), fy - hh - 6, 20, 80, '#FFFFFF', 1, PINK);
    if (tp < 2.2) { const a = Math.min(1, (2.2 - tp) * 3); g.globalAlpha = a; g.font = `800 26px ${FONT}`; const nw = Math.min(260, g.measureText(T(f.fr.name)).width + 44); glossPill(g, Math.max(8, Math.min(W - 8 - nw, x - nw / 2)), fy - hh - 70, nw, 52, '#FFFFFF', '#FF9CC8'); words(T(f.fr.name), Math.max(8 + nw / 2, Math.min(W - 8 - nw / 2, x)), fy - hh - 43, 26, nw - 28, PLUM); g.globalAlpha = 1; }
  }
  const home = fs.filter((f) => f.wn); // one of this page's friends sleds across the snow now and then
  if (home.length) { const u = (t % 9) / 4.5; if (u < 1) { const f = home[Math.floor(t / 9) % home.length], c = dressedFriend(f.fr, f.wn, 110), y = VY(1098), x = rtl() ? W - 90 - u * (W - 180) : 90 + u * (W - 180), bob = Math.sin(u * 30) * 3, fade = Math.min(1, u * 6, (1 - u) * 6);
    if (c) { g.save(); g.globalAlpha = fade; g.translate(x, y + bob); g.rotate(-0.05); g.fillStyle = '#D9483B'; roundRect(g, -70, -6, 140, 22, 10); g.fill(); g.strokeStyle = '#8A3A1C'; g.lineWidth = 5; g.beginPath(); g.moveTo(-74, 22); g.lineTo(70, 22); g.quadraticCurveTo(92, 22, 86, 4); g.stroke(); g.drawImage(c, -c.width * 0.5, -c.height + 8, c.width, c.height); g.restore(); if (every('sledSnow', 60)) fx.speck(x - (rtl() ? -60 : 60), y + 16, rtl() ? 60 : -60, -30, 140, '#FFFFFF', 5); } } }
  for (let i = 0; i <= cfg.regions.length; i++) { // the pages as chips: a face and the count, the one on show raised
    const b = CHIP(i), on = i === vilPage, n = savedIn(i), all = i < cfg.regions.length ? 6 : RARES().length, lift = on ? 10 : 0, done = n === all;
    glossPill(g, b.x, b.y - lift, b.w, b.h, on ? '#FFFFFF' : done ? '#E8FFF0' : '#EAF6FF', on ? '#FF9CC8' : i < cfg.regions.length ? '#9FDCF5' : '#FFD23F');
    const fr = (i < cfg.regions.length ? REGS().slice(i * 6, i * 6 + 6) : RARES()).find((f) => save.wore[f.id]), fc = fr ? faceOf(fr, 52) : null;
    if (fc) g.drawImage(fc, b.x + b.w / 2 - fc.width / 2, b.y - lift + 10); else words(i < cfg.regions.length ? '?' : '★', b.x + b.w / 2, b.y - lift + 38, 34, 60, '#9FC6DD');
    words(n + '/' + all, b.x + b.w / 2, b.y - lift + 82, 20, b.w - 12, done ? '#1F9C4B' : PLUM);
  }
}
/** A tap in the village: the arrows and chips turn the page; a friend under the finger hops, giggles and says its name. Returns true when it hit something. */
function villageTap(p) {
  const go = (np) => { const n = cfg.regions.length + 1; np = ((np % n) + n) % n; if (np === vilPage) return; vilPage = np; vilT = 0; vilTap = null; SFX.pick(); buzz('tap'); };
  for (const d of [-1, 1]) { const pb = PAGEB(d); if (inDisc(pb, p)) { go(vilPage + d); return true; } }
  for (let i = 0; i <= cfg.regions.length; i++) if (inRect(CHIP(i), p)) { go(i); return true; }
  const fs = villageFriends(), sp = villageSpots();
  for (let i = sp.length - 1; i >= 0; i--) { const [x, fy, k] = sp[i]; if (Math.abs(p[0] - x) < 80 * k && p[1] < fy + 10 && p[1] > fy - 260 * k) {
    if (fs[i].wn) { vilTap = { i, t: 0 }; if (!save.learned.includes('vilTap')) { save.learned.push('vilTap'); persist(); } SFX.squeak(); buzz('tap'); burst(x, fy - 120 * k, 8, false); for (let j = 0; j < 4; j++) fx.twinkle(x + (R() - 0.5) * 120, fy - 100 * k - R() * 120, 16, 0.6, j % 2 ? '#FF8FC0' : '#FFFFFF'); } else { SFX.pick(); wiggle = { k: 'vil' + i, t: 0 }; }
    return true; } }
  return false;
}
/** The finale: every friend of the valley marches past, two rows, waving. */
function drawParade(u) { // every friend home, one hopping row across the finale's plate
  const fs = REGS(), sp = 92, len = fs.length * sp, y = 916;
  g.save(); roundRect(g, 16, 640, 688, 316, 36); g.clip();
  for (let i = 0; i < fs.length; i++) { const c = faceOf(fs[i], 76); if (!c) continue;
    const x = ((i * sp - u * 110) % len + len) % len - sp; if (x > W + sp || x < -sp) continue; const hop = Math.abs(Math.sin(u * 6 + i)) * 10;
    g.globalAlpha = Math.min(1, u * 2); g.drawImage(c, x - c.width / 2, y - c.height - hop); g.globalAlpha = 1; }
  g.restore();
}
function drawShelf() {
  if (cfg.friends) { // the ice game's Friends screen is the village
    drawVillage();
    const lb = LANGB(), tx = lb.x + lb.w / 2 + (rtl() ? -28 : 28); glossPill(g, lb.x, lb.y, lb.w, lb.h, '#FFFFFF', '#9BD8FF'); iconGlobe(rtl() ? lb.x + lb.w - 44 : lb.x + 44, lb.y + lb.h / 2, 24); words(T('lLang'), tx, lb.y + 30, 20, lb.w - 100, '#2B78B8'); words(T('lang'), tx, lb.y + 64, 26, lb.w - 100, PLUM); // in the top row, where the gift pill sits during play
    return;
  }
  const wall = g.createLinearGradient(0, 120 - OFF, 0, SHELF_END); wall.addColorStop(0, '#FFF3E6'); wall.addColorStop(1, '#FFE3EE');
  g.fillStyle = wall; g.fillRect(0, 120 - OFF, W, SHELF_END - 120 + OFF); // the wall ends on a ledge; the craft table shows below it
  const plank = (y) => { g.fillStyle = '#E3A869'; roundRect(g, 18, y, 684, 22, 10); g.fill(); g.fillStyle = '#C98345'; g.fillRect(26, y + 18, 668, 8); };
  plank(SHELF_END - 4);
  words(T('shelf'), 360, SY(156), 44, 600, PLUM, '#FFFFFF');
  for (let row = 0; row < 3; row++) plank(SHELF_CELL(row * 4)[1] + 150);
  if (view === 'photo' && save.shelf[photoSel]) {
    const e = save.shelf[photoSel], th = thumbOf(e);
    g.fillStyle = 'rgba(74,35,102,0.55)'; g.fillRect(0, -OFF, W, HV);
    rays(g, 360, 600, 420, S.t, 0.6);
    if (th) g.drawImage(th, 360 - th.width * 1.6, 600 - th.height * 1.6, th.width * 3.2, th.height * 3.2);
    for (let i = 0; i < 3; i++) { starPath(360 + (i - 1) * 100, 900, 42); g.fillStyle = i < e.s ? '#FFD23F' : 'rgba(255,255,255,0.4)'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#FFFFFF'; g.stroke(); }
    drawShareButton(); return;
  }
  for (let i = 0; i < 12; i++) {
    const [x, y] = SHELF_CELL(i), e = save.shelf[i];
    if (!e) { g.fillStyle = 'rgba(201,131,69,0.15)'; roundRect(g, x + 20, y + 40, 110, 110, 20); g.fill(); continue; }
    const th = thumbOf(e); if (th) g.drawImage(th, Math.round(x + 75 - th.width / 2), Math.round(y + 150 - th.height));
  }
  // charms found, under their word
  words(T('lCharms'), 360, CHARM_XY(0)[1] - 44, 22, 600, PLUM);
  for (let i = 0; i < 8; i++) {
    const [x, y] = CHARM_XY(i), got = save.charms.includes(i);
    glossDisc(g, x, y, 28, got ? '#FFFFFF' : '#EADCF5');
    if (got) drawCell(g, 'charms_sheet', i, x, y, 44); else words('?', x, y + 2, 28, 40, 'rgba(74,35,102,0.45)');
  }
  words(T('lColors'), 360, SHOP_XY(0)[1] - 56, 22, 600, PLUM);
  // soap marbles to buy
  const shop = cfg.marbles.filter((m) => m.shop);
  for (let j = 0; j < shop.length; j++) {
    const [x, y] = SHOP_XY(j), mb = shop[j], have = owns('marbles', mb.id), wig = wiggle && wiggle.k === 'marbles' + mb.id ? Math.sin(wiggle.t * 40) * 6 : 0;
    const th = cellCanvasMarble(mb); g.save(); g.beginPath(); g.arc(x + wig, y, 40, 0, TAU); g.clip(); g.drawImage(th, x + wig - 44, y - 44); g.restore();
    g.lineWidth = 5; g.strokeStyle = have ? GREEN : '#FFFFFF'; g.beginPath(); g.arc(x + wig, y, 40, 0, TAU); g.stroke();
    if (!have) { lock(x + 26, y - 24, 30); priceTag(x, y + 36); } else if (save.fresh && save.fresh.id === mb.id) words(T('new'), x, y + 36, 22, 120, '#FFFFFF', PINK);
  }
  const lb = LANGB(); glossPill(g, lb.x, lb.y, lb.w, lb.h, '#FFFFFF', '#9BD8FF'); iconGlobe(rtl() ? lb.x + lb.w - 44 : lb.x + 44, lb.y + lb.h / 2, 24); words(T('lLang'), lb.x + lb.w / 2 + (rtl() ? -24 : 24), lb.y + 24, 18, lb.w - 108, PLUM); words(T('lang'), lb.x + lb.w / 2 + (rtl() ? -24 : 24), lb.y + 54, 28, lb.w - 108, PLUM); // what the button does, then the language now
  if (freeOpen()) { const fb = FREEB(); glossPill(g, fb.x, fb.y, fb.w, fb.h, freeNext ? GREEN : '#FFFFFF', '#FF9CC8'); words(T('free'), fb.x + fb.w / 2, fb.y + fb.h / 2 + 3, 30, fb.w - 40, freeNext ? '#FFFFFF' : PLUM); }
}
const MARB_TH = new Map();
function cellCanvasMarble(mb) {
  if (MARB_TH.has(mb.id)) return MARB_TH.get(mb.id);
  const c = document.createElement('canvas'); c.width = c.height = 88; const q = c.getContext('2d'), img = q.createImageData(88, 88), a = marbleAlbedo(mb, 88, 88, 3);
  for (let i = 0; i < 88 * 88; i++) { img.data[i * 4] = a[i * 3]; img.data[i * 4 + 1] = a[i * 3 + 1]; img.data[i * 4 + 2] = a[i * 3 + 2]; img.data[i * 4 + 3] = 255; }
  q.putImageData(img, 0, 0);
  const gr = q.createRadialGradient(30, 26, 4, 44, 44, 60); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(74,35,102,0.25)'); q.fillStyle = gr; q.fillRect(0, 0, 88, 88);
  if (mb.kind === 'frost') {
    q.save(); q.globalCompositeOperation = 'screen';
    const sheen = q.createLinearGradient(8, 68, 74, 12); sheen.addColorStop(0, 'rgba(255,255,255,0)'); sheen.addColorStop(0.48, 'rgba(255,255,255,0.28)'); sheen.addColorStop(1, 'rgba(220,250,255,0)');
    q.strokeStyle = sheen; q.lineWidth = 5; q.beginPath(); q.ellipse(43, 43, 34, 17, -0.55, 0.25, 2.65); q.stroke();
    q.fillStyle = 'rgba(255,255,255,0.72)'; for (const [x, y, r] of [[22, 26, 2], [63, 37, 1.6], [34, 64, 1.8], [70, 59, 1.2]]) { q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); }
    q.restore();
  }
  MARB_TH.set(mb.id, c); return c;
}

// ---------- frame and speed ----------
function setRes(k) { if (k === RES) return; RES = k; cv.width = Math.round(W * k); cv.height = Math.round(HV * k); }
/** Fit the canvas to the screen: taller than 9:16 grows the height (up to cfg.maxHeight), wider keeps 9:16 with table sides. */
function fit() {
  const ar = innerHeight / Math.max(1, innerWidth), hv = Math.round(Math.min(cfg.maxHeight, Math.max(H, W * ar)) / 2) * 2;
  if (hv !== HV || !cv.style.width) {
    HV = hv; OFF = (HV - H) / 2; ext = null; if (base) makeBase(); chromeKey = ''; // the shavings pile stays as it is
    cv.width = Math.round(W * RES); cv.height = Math.round(HV * RES);
  }
  cv.style.cssText = `display:block;width:min(100vw,calc(100vh*${W}/${HV}));height:min(100vh,calc(100vw*${HV}/${W}));touch-action:none;margin:auto`;
}
/** Quality steps down after two slow half-seconds and back up after five fast ones. */
function watchSpeed(dt) {
  frameTimes.push(dt); if (frameTimes.length < 30) return;
  const mid = frameTimes.sort((a, b) => a - b)[15] * 1000; frameTimes = [];
  if (mid > cfg.slowFrameMs + quality * 5) { fast = 0; if (++slow >= 2 && quality < 2) { quality++; slow = 0; } }
  else if (mid < 18) { slow = 0; if (++fast >= 5 && quality > 0) { quality--; fast = 0; } }
  else slow = fast = 0;
  setRes([1, 0.8, 0.62][quality]);
}
function frame(now) {
  raf = requestAnimationFrame(frame);
  const rawDt = Math.max(0, (now - last) / 1000), dt = Math.min(0.05, rawDt); last = now;
  if (rawDt > 0 && rawDt < 1) watchSpeed(rawDt);
  const gdt = dt * stepCine(dt);
  if (DEBUG) { const a = performance.now(); update(gdt); const b = performance.now(); draw(); const c = performance.now(); const p = (window.__prof = window.__prof || { u: 0, d: 0, n: 0 }); p.u += b - a; p.d += c - b; p.n++; window.__frames = (window.__frames || 0) + 1; }
  else { update(gdt); draw(); }
  if (!drawn) { drawn = true; document.body.style.backgroundImage = 'none'; } // the canvas now shows the table: drop the page's stand-in
}
let drawn = false;

// ---------- save ----------
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
/** A stored shelf soap, or null when anything about it is wrong. */
function cleanEntry(e) {
  if (!e || typeof e !== 'object' || !decodeMask(e.m, 48, 60)) return null;
  if (!cfg.marbles.some((m) => m.id === e.mb) || int(e.g, 0, cfg.glitters.length - 1) === null || int(e.gc, 0, 100000) === null || int(e.s, 0, 3) === null) return null;
  const fr = e.sh === 'friend' && cfg.friends.some((f) => f.id === e.fr) ? e.fr : null;
  if (!(fr || e.sh === 'free' || cfg.shapes.some((s) => s.id === e.sh)) || !Array.isArray(e.gems) || e.gems.length > 3) return null;
  const gems = e.gems.filter((x) => Array.isArray(x) && cfg.gems.some((gm) => gm.id === x[0]) && int(x[1], 0, cfg.bar.w) !== null && int(x[2], 0, cfg.bar.h) !== null).map((x) => [x[0], x[1], x[2]]);
  const st = (Array.isArray(e.st) ? e.st : []).slice(0, cfg.stampMax).filter((x) => Array.isArray(x) && cfg.stamps.some((q) => q.id === x[0]) && int(x[1], 0, cfg.bar.w) !== null && int(x[2], 0, cfg.bar.h) !== null).map((x) => [x[0], x[1], x[2]]);
  const wn = fr && Array.isArray(e.wn) ? e.wn.filter((id) => cfg.dress.some((d) => d.id === id)).slice(0, cfg.dressMax) : undefined;
  return { fr: fr || undefined, wn, m: e.m, mb: e.mb, g: e.g, gc: e.gc, gems, st, s: e.s, sh: e.sh, cu: cfg.customers.includes(e.cu) ? e.cu : cfg.customers[0] };
}
/** Merge the stored save into the current one, once; progress made before it arrived is added on top. */
function applySave(st) {
  if (!st || typeof st !== 'object' || merged || st.game !== SAVE_ID) return;
  merged = true;
  const n0 = int(st.n, 0, 1e6) || 0, before = save.n;
  save.n = n0 + save.n; save.coins = (int(st.coins, 0, 1e7) || 0) + save.coins; save.stars = (int(st.stars, 0, 1e7) || 0) + save.stars; save.buys = (int(st.buys, 0, 1000) || 0) + save.buys; save.gifts = (int(st.gifts, 0, 1e5) || 0) + save.gifts; if (st.giftDue === true) save.giftDue = true;
  if (int(st.day, 20200101, 21001231)) save.day = Math.max(save.day || 0, st.day);
  const ow = st.owned && typeof st.owned === 'object' ? st.owned : {};
  for (const k of ['marbles', 'glitters', 'gems', 'stamps']) if (Array.isArray(ow[k])) for (const id of ow[k]) if (cfg[k].some((x) => x.id === id && x.shop) && !save.owned[k].includes(id)) save.owned[k].push(id);
  if (Array.isArray(st.shelf)) for (const e of st.shelf.slice(0, 12)) { const c = cleanEntry(e); if (c && save.shelf.length < 12) save.shelf.push(c); }
  if (Array.isArray(st.learned)) for (const k of st.learned) if ((FULL.includes(k) || k === 'village' || k === 'vilTap') && !save.learned.includes(k)) save.learned.push(k);
  if (st.wore && typeof st.wore === 'object') for (const [id, wn] of Object.entries(st.wore)) if (cfg.friends.some((f) => f.id === id) && Array.isArray(wn) && !save.wore[id]) save.wore[id] = wn.filter((x) => cfg.dress.some((d) => d.id === x)).slice(0, cfg.dressMax);
  for (const e of save.shelf) if (e.fr && !save.wore[e.fr]) save.wore[e.fr] = e.wn || []; // saves from before the village kept outfits
  if (Array.isArray(st.rareAt)) save.rareAt = [...new Set(st.rareAt.filter((x) => int(x, 0, 1e6) !== null && x < n0).concat(save.rareAt.map((x) => x + n0)))].sort((a, b) => a - b).slice(0, RARES().length);
  if (int(st.rareDay, 20200101, 21001231)) save.rareDay = Math.max(save.rareDay || 0, st.rareDay);
  if (int(st.firstDay, 20200101, 21001231)) save.firstDay = save.firstDay ? Math.min(save.firstDay, st.firstDay) : st.firstDay;
  if (Array.isArray(st.made)) for (const id of st.made) if (cfg.shapes.some((x) => x.id === id) && !save.made.includes(id)) save.made.push(id);
  save.ftue = save.ftue || st.ftue === true || n0 > 0; // a returning player has seen the basics
  if (Array.isArray(st.charms)) for (const c of st.charms) if (int(c, 0, 7) !== null && !save.charms.includes(c)) save.charms.push(c);
  if (Array.isArray(st.winterSeen)) for (const id of st.winterSeen) if (isWinterShape(id) && !save.winterSeen.includes(id)) save.winterSeen.push(id);
  if (st.fresh && ['marbles', 'glitters', 'gems', 'stamps'].includes(st.fresh.k) && cfg[st.fresh.k].some((x) => x.id === st.fresh.id) && !save.fresh) save.fresh = { k: st.fresh.k, id: st.fresh.id };
  if (!muteTouched && typeof st.muted === 'boolean') save.muted = st.muted;
  if (!save.lang && typeof st.lang === 'string' && cfg.strings[st.lang]) lang = save.lang = st.lang;
  const rt = cleanRetain(cfg.retain, st), mine = save.tasks; // gifts and tasks: what was done before the save arrived counts on top
  save.box = Math.max(save.box, rt.box); save.boxes += rt.boxes;
  if (rt.tasks.length) { save.tasks = rt.tasks; save.taskN = rt.taskN; for (const t of mine) taskAdd(save, t.k, t.n); }
  save.dg = save.dg.ymd > rt.dg.ymd ? { day: (rt.dg.day % 7) + 1, ymd: save.dg.ymd } : rt.dg;
  keepTasks(cfg.retain, save);
  coinShown = save.coins;
  if (n0 > 0 && before === 0 && !touched && view === 'play') newOrder(save.n, false, true); // a returning player meets their next customer
  if (save.giftDue && !touched && view === 'play' && S && S.si === 0 && !S.used) showGift(); // a gift left waiting before a reload
}

/** Entry point. The host calls this on start and on every reload. */
function run(m) {
  const me = ++runs;
  mode = m; cfg = window.gameConfig; keepTasks(cfg.retain, save);
  loadSprites(cfg.sprites, cfg.firstSprites, cfg.bgPreview); // first, so the table starts downloading before any set-up work
  cv = document.getElementById('game') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'game' }));
  cv.style.cssText = ''; fit(); if (!fit.on) { fit.on = true; addEventListener('resize', () => { if (cfg) fit(); }); }
  g = cv.getContext('2d');
  initMake({ cfg: () => cfg, get fx() { return fx; }, SFX, buzz, burst, R, drawCellAt, stopSign: (x, y) => banner(T('stop'), x, y, 26, 160, '#FFFFFF', 1 + Math.sin(S.t * 14) * 0.08, '#FF5F7E'), reward, drawKnife, done: () => nextStep(), roundRect, tint, mx, every, mix, shake: (v) => { shake = Math.max(shake, v); } });
  if (!fx) { tables = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: W, height: H })); fx = createFx(tables[0]); ti = 0; }
  bootT = 0;
  loadFonts();
  try { for (const f of ["800 40px 'Baloo 2'", "800 40px 'Baloo Da 2'", "800 40px 'Baloo Bhaijaan 2'"]) document.fonts.load(f); } catch (e) { /* fonts load when they can */ }
  const slider = (key, min, max, step) => ({ key, type: 'slider', min, max, step });
  try {
    lib.showGameParameters({
      name: 'Ice Chip Rescue Settings',
      params: {
        'Knife size (px)': slider('knifeR', 8, 30, 1), 'Soap carved to finish': slider('carveDone', 0.6, 1, 0.02), 'Slip speed inside the line (px/s)': slider('insideSpeed', 800, 4000, 100),
        'Soap per shaving (cells)': slider('shaveEvery', 60, 600, 20), 'Sponge size (px)': slider('spongeR', 20, 80, 2), 'Sponge strength': slider('spongeRate', 0.5, 6, 0.1),
        'Glitter for full sparkle': slider('glitterTarget', 5, 40, 1), 'Seconds before the hand helps': slider('idleHand', 1, 10, 0.5), 'Coins per star': slider('coinPerStar', 1, 30, 1),
        'First unlock price': slider('priceBase', 10, 200, 5), 'Confetti pieces': slider('confetti', 0, 200, 10),
      },
    });
  } catch (e) { /* settings panel not offered here */ }
  cancelAnimationFrame(raf); pen = null; penId = null; makeStop(S); pourLoop(false); // a pour or stir in progress lost its finger
  lang = save.lang || detectLang();
  // a soap in progress is kept through edit runs; edit mode only shows it, with no input
  if (!S || (S.edit && mode === 'play')) { view = 'play'; fx.clear(); newOrder(mode === 'play' ? save.n : 0, false, true); S.edit = mode !== 'play'; }
  if (mode === 'play') {
    bindInput();
    const read = (tries) => Promise.resolve().then(() => lib.getUserGameState()).then((r) => {
      if (me !== runs) return;
      applySave(r && r.state); saveRead = true; persist(); submitScore();
    }).catch(() => { if (me === runs) setTimeout(() => read(tries + 1), Math.min(30000, 4000 * tries)); }); // keep trying: writing blind could erase the player's save
    if (!saveRead) read(1);
  }
  last = performance.now(); raf = requestAnimationFrame(frame);
}
window.run = run;

// Local preview outside Astrocade: open index.html?local to stub the host.
if (DEBUG) {
  const none = async () => ({});
  const read = window.__slowSave ? () => new Promise((r) => { window.__resolveSave = r; }) : window.__saved ? async () => ({ state: window.__saved }) : none;
  window.lib = { showGameParameters() {}, log() {}, getAsset: (id) => (window.__noAssets ? undefined : /^(sfx|music)_/.test(id) ? { url: './' + id + '.mp3', type: 'audio' } : /^font_/.test(id) ? { url: './' + id + '.woff2', type: 'other' } : { url: './' + id + '.webp', type: 'image' }), getUserGameState: read, saveUserGameState: (s) => { (window.__writes = window.__writes || []).push(JSON.parse(JSON.stringify(s))); return none(); }, addPlayerScoreToLeaderboard: none, share: async (options) => { window.__shared = options; }, haptics: { play() {}, start() {}, stop() {} } };
  window.__game = {
    get S() { return S; }, villageSpots, openFriends() { view = 'shelf'; }, testShelf(k, ids, wn) { save.shelf = ids.slice(0, k).reverse().map((id, i) => ({ fr: id, wn: wn[k - 1 - i] || [], sh: 'friend', s: 3 })); save.wore = {}; ids.slice(0, k).forEach((id, i) => { save.wore[id] = wn[i] || []; }); save.n = k; openVillage(); }, set vilPage(v) { vilPage = v; }, get vilPage() { return vilPage; }, regIdx, rareDue, REGS, RARES, get save() { return save; }, set save(v) { save = v; }, get view() { return view; }, set view(v) { view = v; }, get cfg() { return cfg; }, get lang() { return lang; }, setLang(l) { lang = save.lang = l; },
    get quality() { return quality; }, set quality(q) { quality = q; }, get fx() { return fx; }, get pen() { return pen; }, get coinShown() { return coinShown; }, set coinShown(v) { coinShown = v; },
    booting, T, detectLang, applySave, nextStep, fillShare, potSide, giftDots, landAt, fillCentre, sounds: () => Object.keys(REC), get musicOn() { return !!musicNode; }, today, drawKnife, drawShaker, MOUTH_UP, isMake, makeProgress: () => makeProgress(S), stepPos, GIFTB, get gift() { return gift; }, newOrder, makeOrder, finishCarve, finishSmooth, finishSparkle, nextOrder, checkShown, handShown, wipeX, wipeBox, wipeOn, handAt, trayItems, price, carvedShare: () => carvedShare(S.soap),
    get OFF() { return OFF; }, trayRects, STEP_Y, STEP_R, STEP_KEY, RES_Y, DAILY_TEXT, GIFT_NEXT, CHARM_XY, SHELF_END, TASKB, TASK_COL, TASK_KEY, tasksShown, get claim() { return claim; }, measure: (str, px) => { g.font = `800 ${px}px ${FONT}`; return g.measureText(str).width; }, spotRect, spotOn, SKIPB, SHAREB, stepsOf, get cineOn() { return !!cine; },
    MUTE, SHELFB, CHECK, NEXT, ORDER, SLED, warmMean, dressedFriend, friendOf, slotXY, SHELF_CELL, SHOP_XY, LANGB, FREEB, BOWL, freeOpen, set freeNext(v) { freeNext = v; },
  };
  const q = new URLSearchParams(location.search);
  fetch('game_config.json').then((r) => r.json()).then((c) => { window.gameConfig = { ...c, ...JSON.parse(q.get('cfg') || '{}') }; run(q.get('mode') || 'play'); });
}
