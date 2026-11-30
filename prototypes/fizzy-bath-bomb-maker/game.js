/*
 * Fizzy Bath Bomb Maker
 * Make a bath bomb in six steps: pour powder, add color, stir, press, decorate,
 * then drop it in the bath. It fizzes away and a surprise toy pops out.
 *
 * Reasons to make another one:
 *  - a customer orders a shape and a color; filling the order pays extra coins;
 *  - every mold x color made is a new page in the recipe book (25 recipes);
 *  - toys fill a 16-slot album; a full album switches to gold toys;
 *  - a reward bar in the HUD always shows the next unlock and how close it is;
 *  - coins buy bathtubs in the shop, and every third bomb ends with a bubble-popping bonus round;
 *  - decorating fills a Luck meter; duplicate toys pay stars toward a golden bomb;
 *  - from the second bomb each step earns 1-3 craft stars (rules in logic.js); the grade adds luck and a customer tip;
 *  - spa decor (book tab 4) pays every bomb, a daily streak pays the first bomb of the day, every few orders is a VIP.
 * First minutes: the first bomb is a short one; the HUD chips, the customer, the Luck meter and the
 * shop appear one at a time, each introduced by a spotlight that waits for one tap; a ghost hand shows
 * the gesture on the real object during the first bomb and whenever the player is idle.
 * There is no fail state: a step that is not finished only asks for a bit more.
 *
 * Layout: the 720 x 1280 screen is cut into fixed lanes (LANE below). Every UI
 * element lives in one lane, so nothing can cover anything else.
 *
 * The game shows the player's device language when it has strings for it
 * (cfg.strings), else English. Tunable numbers and all player-facing text live
 * in game_config.json. Art and sound come from asset_map.json when an asset
 * exists; otherwise the game draws emoji and synthesizes sound.
 */
import { pourStars, inPourZone, colorStars, isSmoothStir, stirStars, isPerfectPress, pressPhase, pressStars, topStars, craftGrade, tipCoins, gradeLuck, isVip, dailyCheck, decorIncome, spaScore, rushRemaining, rushBombPoints, clampSceneLayout } from './logic.js';
import { COLORS, TOPS, MOLDS, CUSTOMERS, SKINS, RARITY, DECOR, TOYS, IMAGE_IDS, FIRST_IMAGE_IDS, SOUND_IDS, hexRgb } from './game-data.js';

const W = 720, H = 1280, TAU = Math.PI * 2;
// The canvas fills the whole screen: CW x CH is its size in game units, and the 720 x 1280 play area sits centred at
// (OX, OY). Backgrounds bleed to the edges; all play content and input stay in play-area units.
let CW = W, CH = H, OX = 0, OY = 0, fitKey = '', runTok = 0;
// Lanes, top to bottom: HUD, step bar, instruction, toast, customer order, play area (430-915), choice row, action button.
const LANE = { hud: 70, steps: 140, say: 205, toast: 283, order: 375, row: 985, btn: 1150 };
const BOWL = { x: 360, y: 720 }, BALL = { x: 360, y: 672, r: 180 }, WATER_Y = 690, PRESS_Y = 690;
const DEBUG = location.search.includes('local');
const TABS = ['toys', 'recipes', 'shop', 'decor', 'rush'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let cv, g, cfg, mode, S, raf = 0, last = 0, bound = false, touched = false, board = null;
let ac = null, master = null, lang = 'en', quality = 1, slow = 0, grouped = 0;
let save = { owned: [], gold: [], recipes: [], skins: [0], skin: 0, made: 0, stars: 0, dupes: 0, coins: 0, muted: false, lang: null, seen: {}, decor: [], earned: 0, daily: null, bestRush: 0 };
const IMG = {}, SKIN = {}, BACK = {}, GOLD = {}, BUF = {}, LOOPS = {}, BOXES = [];

const rnd = (a, b) => a + Math.random() * (b - a);
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const backOut = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
/** Player-facing text for key `k` in the current language; English when the language lacks it. All text lives in cfg.strings. */
const T = k => (cfg.strings[lang] && cfg.strings[lang][k]) || cfg.strings.en[k] || k;
/** The first device language the game has strings for, else English. */
function detectLang() {
  for (const l of navigator.languages || [navigator.language || 'en']) { const base = String(l).toLowerCase().split('-')[0]; if (cfg.strings[base]) return base; }
  return 'en';
}
const rtl = () => cfg.rtl.includes(lang);
/** A signed amount that reads "+20" in both directions (an RTL canvas would otherwise show "20+"). */
const plus = n => rtl() ? n + '+' : '+' + n;
/** Mirror an x position (mx) or the left edge of a box of width w (hx) for right-to-left languages. */
const mx = x => rtl() ? W - x : x;
const hx = (x, w) => rtl() ? W - x - w : x;
const slotX = i => mx(104 + i * 128);
const slotAt = p => Math.abs(p.y - LANE.row) < 70 ? Math.round((mx(p.x) - 104) / 128) : -1;
const inBtn = p => Math.abs(p.x - 360) < 200 && Math.abs(p.y - LANE.btn) < 72;
const fillRule = kind => kind === 3 ? 'evenodd' : 'nonzero';
const albumDone = () => save.owned.length >= TOYS.length;
/** Bombs still to make before a mold, color, topping or charm opens. 0 means it is open. */
const bombsUntil = (kind, i) => Math.max(0, ...cfg.unlocks.filter(u => u.kind === kind && u.i === i).map(u => u.at - save.made));
const isOpen = (kind, i) => bombsUntil(kind, i) === 0;
const perk = i => cfg.unlocks.some(u => u.kind === 'perk' && u.i === i) && isOpen('perk', i) ? 2 : 1;
const luck = () => Math.min(1, S.tops.length / cfg.luckToppings);
/** Later bombs pour and stir faster, so the loop does not drag once the player knows it. */
/** The guided first-bomb spotlight is on until the first bomb is made or the player skips it. */
const guiding = () => save.made === 0 && !seen('ftue');
const SKIP = { w: 152, h: 84, y: 28 };
// Sound button: a labelled pill in the HUD row, between the reward bar and the toy book.
const MUTE = { x: 404, w: 118 };
const pace = () => save.made >= cfg.fastAfter ? cfg.fastFactor : 1;
/** Craft skill (stars per step, the press ring, the pour line) starts with the second bomb; the first one stays a guided success. */
const skill = () => save.made >= 1;
/** Rumble while a held action runs (pour, stir), started and stopped only on change. */
function rumble(on, level = { intensity: 0.22, sharpness: 0.3 }) {
  if (on === S.rumble) return; S.rumble = on;
  if (on) lib.haptics.start(level); else lib.haptics.stop();
}
const recipeKey = (mold, color) => mold + '-' + color;
/** True once feature `k` has been introduced to this player. A save from before introductions existed has no `seen` at all. */
const seen = k => !!(save.seen && save.seen[k]);
/**
 * A step length. The very first bomb uses the shorter cfg.first values, so the first toy arrives in about 15 seconds;
 * the second bomb uses cfg.second, a halfway ramp, so the second toy also comes quickly before full-length bombs.
 */
const need = k => save.made === 0 && cfg.first[k] !== undefined ? cfg.first[k] : save.made === 1 && cfg.second && cfg.second[k] !== undefined ? cfg.second[k] : cfg[k];
/** The reward the HUD bar is filling toward: the next unlock, or a coin gift every cfg.giftEvery bombs once unlocks run out. */
function nextReward(made = save.made) {
  const ats = cfg.unlocks.map(u => u.at).sort((a, b) => a - b), lastAt = ats[ats.length - 1] || 0;
  const u = cfg.unlocks.filter(x => x.at > made).sort((a, b) => a.at - b.at)[0];
  if (u) return { ...u, from: Math.max(0, ...ats.filter(a => a <= made)) };
  const at = (Math.floor(made / cfg.giftEvery) + 1) * cfg.giftEvery;
  return { kind: 'coins', at, from: Math.max(lastAt, at - cfg.giftEvery) };
}
/** What finishing bomb number `made` unlocks, if anything. */
const rewardAt = made => cfg.unlocks.find(u => u.at === made) || (made > Math.max(0, ...cfg.unlocks.map(u => u.at)) && made % cfg.giftEvery === 0 ? { kind: 'coins' } : null);

/** Combine two saves so a late load never drops anything won in this session. */
function mergeSave(a, b) {
  const union = (x, y) => [...new Set([...(x || []), ...(y || [])])], max = k => Math.max(a[k] || 0, b[k] || 0);
  return {
    owned: union(a.owned, b.owned), gold: union(a.gold, b.gold), recipes: union(a.recipes, b.recipes), skins: union([0], union(a.skins, b.skins)), skin: a.skin || b.skin || 0, seen: { ...(b.seen || {}), ...(a.seen || {}) },
    made: max('made'), stars: max('stars'), dupes: max('dupes'), coins: max('coins'), muted: !!(a.muted || b.muted), lang: a.lang || b.lang || null,
    decor: union(a.decor, b.decor), earned: max('earned'), bestRush: max('bestRush'), daily: [a.daily, b.daily].filter(Boolean).sort((x, y) => String(y.last).localeCompare(String(x.last)))[0] || null,
  };
}
const persist = () => { lib.saveUserGameState(save).catch(() => {}); };

/** A customer's order: a mold and a color among the open ones, preferring a recipe not made yet. The first bomb has no customer: orders arrive from the second. */
function newOrder(random = Math.random) {
  if (!save.made) return null;
  const all = [];
  for (let m = 0; m < MOLDS; m++) for (let c = 0; c < COLORS.length; c++) if (isOpen('mold', m) && isOpen('color', c)) all.push({ mold: m, color: c });
  const fresh = all.filter(o => !save.recipes.includes(recipeKey(o.mold, o.color))), pool = fresh.length ? fresh : all;
  return { who: random() * CUSTOMERS.length | 0, ...pool[random() * pool.length | 0] };
}
/** True when the bomb being made has the ordered shape and contains the ordered color. */
const orderMet = () => !!S.order && S.mold === S.order.mold && S.cols.includes(S.order.color);

/** Start a fresh bath bomb. Progress in `save` is kept. Enough stars buy a golden bomb. */
function newBomb() {
  const rush = S && S.rush && S.rush.active ? S.rush : null;
  let mold = 0;
  for (let i = 0; i < MOLDS; i++) if (isOpen('mold', i)) mold = i; // newest mold first, so the next bomb looks new
  let golden = false;
  if (save.made >= 1) {
    if (save.stars >= cfg.starsForGolden) { save.stars -= cfg.starsForGolden; golden = true; }
    else golden = Math.random() < cfg.goldenChance * perk(1);
  }
  stopLoops();
  // A feature seen for the first time is introduced alone: the game waits for one tap on it.
  const intro = seen('ftue') ? null : save.made === 1 && !seen('order') ? 'order' : save.made >= 2 && !seen('shop') && SKINS.some((_, i) => !save.skins.includes(i) && save.coins >= cfg.skinPrices[i]) ? 'shop' : null;
  S = {
    step: 0, prog: 0, ok: false, okT: 0, t: 0, shake: 0, idle: 0, acted: false, intro: null, introT: 0, gift: false, pulse: 0, enter: 0,
    col: -1, cols: [], drops: 0, spots: [], falling: [], tops: [], top: 0, mold, golden, order: newOrder(),
    jar: 0, pourT: 0, tick: 0, swirl: 0, squash: 0, lastStamp: null, poke: 0,
    ball: { x: 360, y: 520, vy: 0, r: 78, held: false, loose: false, wet: false },
    fizz: 0, pop: null, popDone: false, popCoins: 0, prizes: null, earned: null, unlock: null, note: '', reveal: 0, book: null,
    ptr: { x: 0, y: 0, down: false }, P: [], F: [],
    marks: [], smooth: 0, stirDist: 0, moveT: 0, perfect: 0, presses: 0, grade: 3, pre: null, rumble: false, ring: 0, shock: 0, coinsIn: 0, rush,
  };
  if (S.order) S.order.vip = isVip(save.made, cfg.vipEvery);
  S.intro = intro;
}
/** The bomb's main paint (the last color dropped), white before any color. */
const paint = () => S.col < 0 ? [255, 255, 255] : COLORS[S.col];

/**
 * Pick a toy from `pool`. Rarity comes from cfg.rarityWeights; luck (0..1) scales the
 * rare tiers by up to 1 + cfg.luckBoost; minTier removes the tiers below it. When the
 * pool has no toy of the rolled tier, any toy of the pool is returned.
 * @param {() => number} random source of numbers in [0, 1)
 */
function pickToy(random = Math.random, luckNow = 0, minTier = 0, pool = TOYS) {
  const w = cfg.rarityWeights.map((v, i) => i < minTier ? 0 : i ? v * (1 + luckNow * cfg.luckBoost) : v);
  let r = random() * w.reduce((a, b) => a + b, 0), tier = minTier;
  while (tier < 3 && (r -= w[tier]) > 0) tier++;
  const same = pool.filter(t => t.r === tier), from = same.length ? same : pool;
  return from[random() * from.length | 0];
}
/**
 * Decide the prize of one bomb. A full album switches to the gold set. A toy already
 * owned gets one free reroll, and after cfg.pityDupes duplicates in a row the prize is
 * drawn only from the toys still missing.
 */
function drawPrize(random = Math.random) {
  const gold = albumDone(), have = gold ? save.gold : save.owned;
  const missing = TOYS.filter(t => !have.includes(t.e)), minTier = S.golden ? 1 : 0;
  const pity = save.dupes >= cfg.pityDupes && missing.length > 0;
  const lk = Math.min(1, luck() + gradeLuck(S.grade));
  let toy = pickToy(random, lk, minTier, pity ? missing : TOYS);
  if (!pity && have.includes(toy.e)) toy = pickToy(random, lk, minTier);
  return { toy, gold, isNew: !have.includes(toy.e) };
}

/* ---------- sound ---------- */
function initAudio() {
  if (ac) return;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
  master = ac.createGain(); master.gain.value = save.muted ? 0 : 1; master.connect(ac.destination);
  for (const id of SOUND_IDS) {
    const a = lib.getAsset(id);
    if (!a) continue;
    fetch(a.url).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(buf => { BUF[id] = buf; if (id === 'music' && touched) hum('music', true, 0.3); }).catch(() => {});
  }
}
function beep(f, d = 0.08, type = 'sine', v = 0.12, slide = 0) {
  if (!ac) return;
  const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.linearRampToValueAtTime(f + slide, t + d);
  a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(a).connect(master); o.start(t); o.stop(t + d);
}
function voice(id, vol, loop) {
  const src = ac.createBufferSource(), a = ac.createGain();
  src.buffer = BUF[id]; a.gain.value = vol;
  if (!loop && id !== 'sfx_win') src.playbackRate.value = rnd(0.9, 1.12); // a little pitch drift, so repeated sounds never feel copy-pasted
  // shortcut: mp3 decoding leaves a few ms of silence at both ends, so loops skip 40 ms each side; re-export as wav if a seam is still audible
  if (loop) { src.loop = true; src.loopStart = 0.04; src.loopEnd = Math.max(0.1, BUF[id].duration - 0.04); }
  src.connect(a).connect(master); src.start();
  return src;
}
/** Play a recorded sound if it is loaded, else the synthesized fallback. */
function sfx(id, fallback, vol = 0.8) { if (ac && BUF[id]) voice(id, vol, false); else fallback(); }
/** Keep a looping sound running while `on` is true. Returns false when the sound is not loaded. */
function hum(id, on, vol = 0.6) {
  if (!ac || !BUF[id]) return false;
  if (on && !LOOPS[id]) LOOPS[id] = voice(id, vol, true);
  else if (!on && LOOPS[id]) { LOOPS[id].stop(); delete LOOPS[id]; }
  return true;
}
function stopLoops() { for (const id of Object.keys(LOOPS)) if (id !== 'music') hum(id, false); lib.haptics.stop(); if (S) S.rumble = false; }
function setMuted(m) { save.muted = m; if (master) master.gain.value = m ? 0 : 1; }

/* ---------- feedback ---------- */
const toast = (txt, c = '#ff2d8a') => { S.F = [{ txt, c, life: 1.3 }]; };
function burst(x, y, n, col, speed = 320, grav = 700, r = 9) {
  n = Math.ceil(n * quality);
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), v = rnd(0.3, 1) * speed;
    S.P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, g: grav, r: rnd(0.5, 1) * r, c: col || rgb(COLORS[i % 5]), life: rnd(0.5, 1), max: 1, s: col ? 0 : i % 3, a: rnd(0, TAU) });
  }
}
/** Gold star shapes thrown out in a ring (a perfect press, a reward). */
function starPop(x, y, n, speed = 520) {
  n = Math.ceil(n * quality);
  for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd(-0.2, 0.2), v = speed * rnd(0.7, 1); S.P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 500, r: rnd(10, 16), c: i % 2 ? '#ffd000' : '#fff3a0', life: rnd(0.5, 0.8), max: 0.8, s: 2, a: rnd(0, TAU) }); }
}
/** Paper confetti strips that flutter down slowly over the whole screen (the toy reveal). */
function confetti(n) {
  n = Math.ceil(n * quality);
  for (let i = 0; i < n; i++) S.P.push({ x: -OX + rnd(0, CW), y: -OY - rnd(0, 300), vx: rnd(-60, 60), vy: rnd(120, 260), g: 60, r: rnd(7, 11), c: rgb(COLORS[i % 5]), life: rnd(2.2, 3.2), max: 3.2, strip: true, a: rnd(0, TAU) });
}
const fanfare = n => [523, 659, 784, 1047, 1319].slice(0, n).forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle', 0.14), i * 85));
/** The stars the step just finished earned (0 when craft skill is not on yet, or for decorating, which is graded when the player moves on). */
function stepStars() {
  if (!skill()) return 0;
  return [pourStars(S.prog), colorStars(S.cols), stirStars(S.smooth, S.stirDist), pressStars(S.perfect, S.presses), 0][S.step] || 0;
}
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function complete() {
  S.ok = true; S.okT = 0; S.acted = false; S.idle = 0; rumble(false);
  const gold = S.step === 3 && S.golden, st = stepStars();
  if (st) S.marks.push(st);
  toast(gold ? T('goldenBomb') : st ? `${T('g' + st)} ${starText(st)}` : T('d' + S.step), gold ? '#ffb800' : st === 3 ? '#ff9d00' : '#ff2d8a');
  if (st === 3) burst(360, 560, 30, '#ffd000', 460);
  burst(360, 660, gold ? 90 : 40, gold ? '#ffd000' : null, 520);
  sfx('sfx_pop', () => fanfare(gold ? 5 : 3));
  lib.haptics.play('success');
}
function advance() {
  hum('sfx_pour', false); hum('sfx_stir', false); rumble(false);
  if (S.step === 4 && skill()) { const st = topStars(S.tops); S.marks.push(st); toast(`${T('g' + st)} ${starText(st)}`, st === 3 ? '#ff9d00' : '#ff2d8a'); }
  S.step++; S.prog = 0; S.ok = false; S.okT = 0; S.acted = false; S.idle = 0; S.enter = 0;
  if (S.step === 4 && save.made >= 1 && !seen('luck') && !seen('ftue')) { S.intro = 'luck'; S.introT = 0; }
  beep(880, 0.1, 'triangle', 0.1, 300);
}
/**
 * Where help is needed right now, as a box plus the gesture to show there; null when none is.
 * Help shows for a feature being introduced, during the first bomb until the player acts on a step,
 * and on any bomb after cfg.idleHelp seconds without a touch.
 */
function helpTarget() {
  if (S.book || S.prizes) return null;
  if (S.intro === 'order') return { x: 130, y: LANE.order - 46, w: 460, h: 92, hand: 'tap' };
  if (S.intro === 'luck') return { x: mx(56) - 34, y: 438, w: 68, h: 462, hand: 'tap' };
  if (S.intro === 'shop') return { x: hx(536, 170), y: 28, w: 170, h: 84, hand: 'tap' };
  if (S.pop || !((guiding() && !S.acted) || S.idle > cfg.idleHelp)) return null;
  if (S.ok) return S.step === 1 || S.step === 4 ? { x: 170, y: LANE.btn - 65, w: 380, h: 130, hand: 'tap' } : null;
  return [
    { x: 120, y: 440, w: 480, h: 462, hand: 'hold' }, { x: slotX(0) - 70, y: LANE.row - 70, w: 140, h: 140, hand: 'tap' },
    { x: 110, y: 640, w: 500, h: 270, hand: 'stir' }, { x: 200, y: 440, w: 320, h: 420, hand: 'tap' },
    { x: 150, y: 462, w: 420, h: 424, hand: 'tap' }, S.ball.wet ? { x: 60, y: 640, w: 600, h: 270, hand: 'tap' } : { x: 60, y: 432, w: 600, h: 478, hand: 'drag' },
  ][S.step];
}
/** Skip the guided first bomb (and the later one-tap feature intros); saved so it never shows again. */
function skipGuide() {
  save.seen = { ...(save.seen || {}), ftue: true, order: true, luck: true, shop: true }; S.intro = null; S.idle = 0; persist();
  beep(520, 0.06);
}
/** The share button sits right of MAKE ANOTHER on the reveal screen. */
// Reveal screen: MAKE ANOTHER (380 wide) and SHARE (200 wide) share one row, 16 px apart, centred as a group.
const REVEAL_AGAIN_X = 252, REVEAL_SHARE_X = 558;
const inShare = p => Math.abs(p.x - mx(REVEAL_SHARE_X)) < 100 && Math.abs(p.y - LANE.btn) < 65;
/**
 * Reveal screen rows under the toy: stats chips, then the unlock/gift/note pill, then the order card,
 * 16 px apart. Missing rows close up, and the whole toy-and-rows block slides down (in 8 px steps) so the rows
 * always end just above the button row: one bottom band, no empty hole between them.
 */
const CHIP_H = 100; // result stat chip: value on top, its word underneath
function revealLayout() {
  const note = !!S.note, order = !!S.order, chipsY = 760, noteY = chipsY + CHIP_H + 16, orderY = (note ? noteY + 96 : noteY) + 46;
  const bottom = chipsY + CHIP_H + (note ? 96 : 0) + (order ? 108 : 0), slack = LANE.btn - 65 - 24 - bottom;
  return { shift: Math.max(0, Math.floor(slack / 8) * 8), chipsY, noteY, orderY };
}
const inAgain = p => Math.abs(p.x - mx(REVEAL_AGAIN_X)) < 190 && Math.abs(p.y - LANE.btn) < 65;
/** The reveal buttons wait cfg.revealButtonDelay, and a moment more after the gift opens, so mashing never skips what was won. */
const againReady = () => !S.gift && S.reveal > cfg.revealButtonDelay && S.reveal > (S.giftAt || 0) + (cfg.giftButtonDelay || 0);
/** Share the toy that just popped out. Fire-and-forget from the tap; the host's card shows the game picture. */
function shareBomb() {
  const toy = S.prizes && S.prizes[0] && S.prizes[0].toy;
  try {
    const r = lib.share({ title: T('shareTitle'), text: `${toy ? toy.e + ' ' : ''}${T('shareTitle')}` });
    if (r && typeof r.catch === 'function') r.catch(() => {});
  } catch (e) { /* sharing is optional */ }
}
function endIntro(tapped) {
  const t = helpTarget(), what = S.intro;
  save.seen = { ...(save.seen || {}), [what]: true }; S.intro = null; S.idle = 0; persist();
  if (tapped) { burst(t.x + t.w / 2, t.y + t.h / 2, 30, null, 420); fanfare(3); lib.haptics.play('success'); if (what === 'shop') openBook('shop'); }
}
function locked(kind, i) { toast('🔒 ' + bombsUntil(kind, i), '#7a3cff'); beep(200, 0.1, 'square', 0.06); }

/* ---------- creator edit mode: drag the stage, preview each step, nudge its scale ---------- */
function sceneLayout() {
  return clampSceneLayout(cfg.editorLayout || { x: 0, y: 0, scale: 1 });
}
function storeSceneLayout(patch) {
  const next = clampSceneLayout({ ...sceneLayout(), ...patch });
  cfg.editorLayout = next;
  window.gameConfig.editorLayout = { ...next }; // serializable creator-editable state
}
function mapScenePoint(p) {
  if (p.y < 430 || p.y > 955) return p; // HUD, order, choice row and action button stay in their fixed lanes
  const l = sceneLayout();
  return { ...p, x: (p.x - 360 - l.x) / l.scale + 360, y: (p.y - 660 - l.y) / l.scale + 660 };
}
function editorPreview(i) {
  S.step = i; S.prog = 0.62; S.ok = false; S.okT = 0; S.drops = 3; S.col = 2; S.cols = [0, 1, 2];
  S.spots = [{ x: -80, y: 4, c: COLORS[0] }, { x: 15, y: -4, c: COLORS[1] }, { x: 95, y: 6, c: COLORS[2] }];
  S.tops = [0, 1, 2].map((n, k) => ({ i: n, dx: [-0.4, 0.05, 0.42][k], dy: [0.2, -0.35, 0.18][k], rot: 0, pop: 0 }));
  S.ball = { x: 360, y: 720, vy: 0, r: 78, held: false, loose: false, wet: i === 5 };
  S.fizz = i === 5 ? 0.42 : 0; S.pop = null; S.prizes = null; S.ptr = { x: 0, y: 0, down: false };
  S.intro = null; S.book = null;
}
function editorDown(p) {
  if (p.y >= 920 && p.y <= 1085) {
    let best = -1, dist = Infinity;
    for (let i = 0; i < 6; i++) { const d = Math.abs(p.x - mx(74 + i * 114)); if (d < dist) { dist = d; best = i; } }
    if (best >= 0 && dist < 54) editorPreview(best);
    return;
  }
  if (p.y > 1090) {
    if (p.x < 250) storeSceneLayout({ scale: clamp(sceneLayout().scale - 0.05, 0.85, 1.04) });
    else if (p.x > 470) storeSceneLayout({ scale: clamp(sceneLayout().scale + 0.02, 0.85, 1.04) });
    else storeSceneLayout({ x: 0, y: 0, scale: 1 });
    return;
  }
  if (p.y > 360 && p.y < 920) S.editorDrag = { x: p.x, y: p.y };
}
function editorMove(p) {
  if (!S.editorDrag) return;
  const dx = p.x - S.editorDrag.x, dy = p.y - S.editorDrag.y; S.editorDrag = { x: p.x, y: p.y };
  const l = sceneLayout();
  storeSceneLayout({ x: l.x + dx, y: l.y + dy });
}
function editorUp() { S.editorDrag = null; }
function drawEditorTools() {
  g.fillStyle = 'rgba(255,255,255,0.94)'; rr(20, 920, 680, 340, 38); g.fill();
  txt(T('editorTitle'), 360, 955, 32, '#5a1e86', null, 12, 600);
  txt(T('editorPreview'), 360, 991, 22, '#7a3cff', null, 12, 600);
  for (let i = 0; i < 6; i++) {
    const x = mx(74 + i * 114), active = S.step === i;
    g.fillStyle = active ? '#ffb3d9' : '#f3ecff'; rr(x - 44, 1018, 88, 76, 28); g.fill();
    g.lineWidth = active ? 6 : 4; g.strokeStyle = active ? '#ff2d8a' : '#cfc4dc'; g.stroke();
    txt(String(i + 1), x, 1058, 34, active ? '#a21c78' : '#7a3cff', null, 12, 64);
  }
  const l = sceneLayout();
  buttonAt('−', '#ff8fc4', 184, 1190, 120, 100);
  buttonAt(T('reset'), '#7a3cff', 360, 1190, 190, 100);
  buttonAt('+', '#35d07f', 536, 1190, 120, 100);
  txt(`${T('editorDrag')} · ${Math.round(l.scale * 100)}%`, 360, 1114, 24, '#7a3cff', null, 12, 620);
  box('editor tools', 20, 920, 680, 340);
}
function drawRushResult() {
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fff5c9'); bg.addColorStop(1, '#ffd8ef'); g.fillStyle = bg; g.fillRect(-OX, -OY, CW, CH);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = 300; g.fillStyle = i % 2 ? 'rgba(255,143,196,0.15)' : 'rgba(255,208,0,0.12)'; g.beginPath(); g.moveTo(360, 460); g.lineTo(360 + Math.cos(a - 0.08) * r, 460 + Math.sin(a - 0.08) * r); g.lineTo(360 + Math.cos(a + 0.08) * r, 460 + Math.sin(a + 0.08) * r); g.fill(); }
  emo('⏱️', 360, 260, 96); txt(T('rushOver'), 360, 365, 56, '#7a3cff', '#fff', 10, 620);
  txt(String(S.rush.score), 360, 510, 112, '#ff2d8a', '#fff', 14, 620);
  txt(`${T('rushBombs')}: ${S.rush.bombs}`, 360, 610, 38, '#5a1e86', null, 12, 580);
  txt(`${T('rushBest')}: ${save.bestRush || 0}`, 360, 670, 38, '#7a3cff', null, 12, 580);
  drawParticles();
  buttonAt(T('rushAgain'), '#35d07f', 360, 930, 440, 126);
  buttonAt(T('rushBack'), '#a98bff', 360, 1092, 440, 126);
}

/* ---------- input ---------- */
function onDown(p) {
  if (mode === 'edit') return editorDown(p);
  if (S.rush && S.rush.ended) return rushResultTap(p);
  if (!S.book && !S.prizes && !S.intro) p = mapScenePoint(p);
  if (ac && ac.state === 'suspended') ac.resume();
  if (!touched) { touched = true; if (S.step === 0 && save.made > 0) S.prog = 0; hum('music', true, 0.3); } // the first bomb keeps the demo powder, so the first touch never empties the bowl
  S.ptr = { ...p, down: true }; S.idle = 0;
  if (S.book) return bookTap(p);
  if (p.y < 125) {
    if (Math.abs(p.x - mx(MUTE.x + MUTE.w / 2)) < MUTE.w / 2 + 4) { setMuted(!save.muted); persist(); beep(700, 0.06); return; }
    if (!S.intro && save.made >= 1 && Math.abs(p.x - mx(621)) < 90) { openBook('toys'); return; }
    if (guiding() && Math.abs(p.x - (hx(552, SKIP.w) + SKIP.w / 2)) < SKIP.w / 2 + 8) { skipGuide(); return; }
  }
  // While a feature is being introduced only that feature (and the mute button above) answers.
  if (S.intro) {
    const t = helpTarget();
    if (p.x > t.x - 24 && p.x < t.x + t.w + 24 && p.y > t.y - 24 && p.y < t.y + t.h + 24) { endIntro(true); return; }
    // A tap anywhere else closes the introduction and still plays: an introduction never blocks the craft.
    endIntro(false); if (!S.book && !S.prizes) p = mapScenePoint(p); S.ptr = { ...p, down: true };
    if (S.book) return bookTap(p);
  }
  if (S.prizes) {
    // Any tap opens the gift (the pill says so), so the reveal never looks like a dead end.
    if (S.gift) { const L = revealLayout(), gy = L.noteY + 40 + L.shift; if (S.reveal > 0.8) { S.gift = false; S.giftAt = S.reveal; S.idle = 0; burst(360, gy - L.shift, 50, null, 520); fanfare(4); lib.haptics.play('success'); } return; }
    if (againReady() && inShare(p)) { shareBomb(); beep(760, 0.08, 'triangle', 0.1, 300); return; }
    if (againReady() && inAgain(p)) { newBomb(); beep(660, 0.12, 'triangle', 0.12, 400); }
    else if (S.reveal > 0.3) { S.poke = 1; burst(360, 470, 12, 'rgba(120,210,255,0.9)', 300, 500, 10); sfx('sfx_squeak', () => beep(900, 0.12, 'square', 0.08, 500)); lib.haptics.play('tap'); }
    return;
  }
  if (S.ok && (S.step === 1 || S.step === 4) && inBtn(p)) { advance(); return; }
  S.acted = true;
  const slot = slotAt(p);
  if (S.step === 0 && !S.ok) S.pourT = cfg.tapPourSeconds; // a quick tap pours too: small kids tap, they do not hold
  else if (S.step === 1 && slot >= 0 && slot < COLORS.length) {
    if (!isOpen('color', slot)) return locked('color', slot);
    if (S.drops + S.falling.length >= cfg.maxDrops) return toast(T('bowlFull'), '#7a3cff');
    S.falling.push({ x: 360, y: 445, vy: 0, i: slot }); beep(500 + slot * 60, 0.07);
  } else if (S.step === 3 && !S.ok) {
    if (slot >= 0 && slot < MOLDS) { if (!isOpen('mold', slot)) return locked('mold', slot); S.mold = slot; beep(600 + slot * 70, 0.06); return; }
    const perfect = skill() && isPerfectPress(S.t, cfg.pressPeriod);
    S.presses++; if (perfect) { S.perfect++; S.ring = 1; S.shock = 1; burst(360, PRESS_Y - 40, 18, '#ffd000', 360, 400, 9); starPop(360, PRESS_Y, 10); beep(1200, 0.08, 'triangle', 0.09, 300); }
    S.prog += 1 / need('pressTaps'); S.squash = 1; S.shake = perfect ? 12 : 8;
    burst(360, PRESS_Y - 40, 10, rgb(paint()), 260, 500, 7);
    sfx('sfx_press', () => beep(180 + S.prog * 200, 0.1, 'square', 0.1)); lib.haptics.play('tap');
    if (S.prog > 0.999) { S.prog = 1; complete(); } // six taps of 1/6 sum to just under 1
  } else if (S.step === 4) {
    if (slot >= 0 && slot < TOPS.length) { if (!isOpen('top', slot)) return locked('top', slot); S.top = slot; beep(600 + slot * 70, 0.06); }
    else stamp(p);
  } else if (S.step === 5) {
    if (S.pop) popAt(p);
    else if (S.ball.wet) { S.fizz += cfg.tapFizzBoost; burst(S.ball.x, S.ball.y, 14, 'rgba(255,255,255,0.9)', 300, -500, 10); beep(rnd(900, 1500), 0.05, 'sine', 0.08); }
    else S.ball.held = true;
  }
}
function onMove(p) {
  if (mode === 'edit') return editorMove(p);
  p = mapScenePoint(p);
  if (!S.ptr.down) return;
  const dist = Math.hypot(p.x - S.ptr.x, p.y - S.ptr.y);
  S.ptr.x = p.x; S.ptr.y = p.y; S.idle = 0;
  if (S.book || S.prizes || S.intro) return;
  if (S.step === 2 && !S.ok && Math.hypot(p.x - BOWL.x, p.y - BOWL.y) < 420) {
    // Any movement near the bowl stirs: circles and back-and-forth scrubbing both count.
    const now = performance.now(), gap = (now - S.moveT) / 1000; S.moveT = now;
    if (gap > 0 && gap < 0.25) { S.stirDist += dist; S.smoothNow = isSmoothStir(dist / gap); if (S.smoothNow) S.smooth += dist; }
    rumble(true, { intensity: S.smoothNow ? 0.3 : 0.15, sharpness: 0.25 });
    S.swirl += dist / 120; S.prog = Math.min(1, S.prog + dist / (TAU * 120 * need('mixTurns') * pace()));
    if (!hum('sfx_stir', true) && (S.tick += dist) > 90) { S.tick = 0; beep(300 + S.prog * 300, 0.05, 'sine', 0.06); }
    if (S.prog >= 1) complete();
  } else if (S.step === 4) stamp(p);
}
function onUp() {
  if (mode === 'edit') return editorUp();
  if (!S.ptr.down) return;
  S.ptr.down = false; S.lastStamp = null; S.moveT = 0; S.smoothNow = false; hum('sfx_stir', false); if (S.step === 2) rumble(false);
  if (S.book || S.prizes || S.intro) return;
  if (S.step === 0 && !S.ok && S.prog > 0 && !(skill() && inPourZone(S.prog, cfg.pourZone))) toast(T('keepPouring'), '#7a3cff');
  if (S.step === 2 && !S.ok && S.prog > 0) toast(T('keepStirring'), '#7a3cff');
  if (S.step === 5 && S.ball.held) { S.ball.held = false; S.ball.loose = true; }
}
function stamp(p) {
  shapePath(S.mold, BALL.x, BALL.y, BALL.r * 0.92);
  if (!g.isPointInPath(p.x, p.y, fillRule(S.mold))) return;
  if (S.lastStamp && Math.hypot(p.x - S.lastStamp.x, p.y - S.lastStamp.y) < 46) return;
  S.lastStamp = { x: p.x, y: p.y };
  const before = luck();
  S.pulse = 1;
  S.tops.push({ i: S.top, dx: (p.x - BALL.x) / BALL.r, dy: (p.y - BALL.y) / BALL.r, rot: rnd(-0.5, 0.5), pop: 1 });
  burst(p.x, p.y, 5, '#fff', 160, 300, 5); sfx('sfx_drop', () => beep(rnd(700, 1100), 0.05, 'triangle', 0.08), 0.5); lib.haptics.play('tick');
  if (!S.ok && S.tops.length >= need('toppingsNeeded')) complete();
  else if (before < 1 && luck() >= 1) { toast(T('maxLuck'), '#22b455'); burst(360, 660, 40, '#35d07f', 420); fanfare(4); }
}
function openBook(tab) {
  S.book = tab; beep(700, 0.06);
  lib.getTopNEntriesFromLeaderboard(3).then(r => { if (r && Array.isArray(r.entries)) board = r.entries.slice(0, 3); }).catch(() => {});
}
/** Taps inside the book: the tabs on top, the language and close buttons at the bottom. */
function bookTap(p) {
  if (p.y < 150) { const i = Math.round((mx(p.x) - 72) / 144); if (i >= 0 && i < TABS.length) { S.book = TABS[i]; beep(600 + i * 80, 0.06); } }
  else if (S.book === 'rush' && p.y > 850 && p.y < 1085 && Math.abs(p.x - 360) < 235) startRush();
  else if (S.book === 'shop' && p.y > 290 && p.y < 1070) shopTap((p.y - 290) / 260 | 0, mx(p.x) < 360 ? 0 : 1);
  else if (S.book === 'decor' && p.y > 290 && p.y < 810) decorTap((p.y - 290) / 260 | 0, mx(p.x) < 360 ? 0 : 1);
  else if (p.y > 1125) {
    if (Math.abs(p.x - mx(625)) < 70) { S.book = null; beep(500, 0.06); }
    else if (Math.abs(p.x - mx(250)) < 230) { const all = Object.keys(cfg.strings); lang = save.lang = all[(all.indexOf(lang) + 1) % all.length]; persist(); beep(700, 0.06); }
  }
}
/** Start an opt-in, 60-second sprint. Results are separate from the persistent collection loop. */
function startRush() {
  S.rush = { active: true, ended: false, time: cfg.rushSeconds, score: 0, bombs: 0 };
  S.book = null; newBomb();
  burst(360, 600, 36, '#ffd000', 480); lib.haptics.play('success');
}
function finishRush() {
  if (!S.rush || S.rush.ended) return;
  S.rush.time = 0; S.rush.active = false; S.rush.ended = true;
  save.bestRush = Math.max(save.bestRush || 0, S.rush.score);
  stopLoops(); persist();
}
function rushResultTap(p) {
  if (Math.abs(p.x - 360) > 230) return;
  if (p.y > 860 && p.y < 1010) startRush();
  else if (p.y > 1020 && p.y < 1170) { S.rush = null; newBomb(); }
}
/** Tap a bathtub in the shop: use it if owned, buy it if the coins are there, otherwise nothing is lost. */
function shopTap(row, col) {
  const i = row * 2 + col;
  if (i < 0 || i >= SKINS.length) return;
  if (!save.skins.includes(i)) {
    if (save.coins < cfg.skinPrices[i]) { beep(200, 0.1, 'square', 0.06); S.shake = 6; return; }
    save.coins -= cfg.skinPrices[i]; save.skins.push(i); fanfare(4); lib.haptics.play('success');
  } else beep(700, 0.06);
  save.skin = i; persist();
}
/** Tap a decor item: buy it when the coins are there. Bought decor stays in the bathroom and pays every bomb. */
function decorTap(row, col) {
  const i = row * 2 + col;
  if (i < 0 || i >= DECOR.length) return;
  save.decor = save.decor || [];
  if (save.decor.includes(i)) { beep(700, 0.06); return; }
  if (save.coins < cfg.decorPrices[i]) { beep(200, 0.1, 'square', 0.06); S.shake = 6; return; }
  save.coins -= cfg.decorPrices[i]; save.decor.push(i); fanfare(5); lib.haptics.play('success');
  burst(mx(200 + col * 320), 290 + row * 260 + 100, 40, null, 420); persist();
}
function bindInput() {
  if (bound) return; bound = true;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * CW / r.width - OX, y: (e.clientY - r.top) * CH / r.height - OY }; };
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic pointer */ } onDown(pos(e)); });
  cv.addEventListener('pointermove', e => onMove(pos(e)));
  cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);
  // Leaving the game silences it; coming back resumes.
  document.addEventListener('visibilitychange', () => { if (ac) { if (document.hidden) ac.suspend(); else ac.resume(); } });
}

/* ---------- update ---------- */
function update(dt) {
  S.t += dt; S.idle += dt;
  if (S.rush && S.rush.active && !S.rush.ended && !S.prizes && !S.book) {
    S.rush.time = rushRemaining(S.rush.time, dt);
    if (S.rush.time <= 0) finishRush();
  }
  if (S.rush && S.rush.ended) return; S.pulse *= Math.pow(0.0005, dt); S.enter = Math.min(1, S.enter + dt / 0.4); S.shake *= Math.pow(0.001, dt);
  if (S.intro && (S.introT += dt) > cfg.introSeconds) endIntro(false); // never leave a child stuck on an introduction
  S.squash *= Math.pow(0.0005, dt); S.poke *= Math.pow(0.002, dt); S.ring *= Math.pow(0.004, dt); S.shock = Math.max(0, S.shock - dt / (cfg.shockSeconds || 0.45));
  if (S.ok) { S.okT += dt; if (S.okT > 0.9 && [0, 2, 3].includes(S.step)) advance(); }
  if (S.step === 0) {
    // Before the first touch the jar pours by itself in a loop, so the game looks alive behind the Play card.
    const cycle = (S.t % 3) / 3, demo = !touched && cycle < 0.6;
    if (!touched) S.prog = Math.min(cycle, 0.6);
    S.pourT = Math.max(0, S.pourT - dt);
    const pouring = (S.ptr.down || S.pourT > 0 || demo) && !S.ok && !S.book && !S.intro;
    S.jar += ((pouring ? 2.2 : 0) - S.jar) * Math.min(1, dt * 14);
    const flowing = pouring && S.jar > 1.2;
    if (flowing) {
      if (touched) S.prog = Math.min(skill() ? 1.15 : 1, S.prog + dt / (need('pourSeconds') * pace()));
      for (let i = 0; i < 4 * quality; i++) S.P.push({ x: 367 + rnd(-10, 10), y: 622, vx: rnd(-40, 40), vy: rnd(250, 380), g: 900, r: rnd(4, 9), c: '#ffffff', life: 0.3, max: 0.3 });
      if (S.prog >= (skill() ? 1.15 : 1)) complete(); // with craft skill on, pouring past the line overflows and finishes with 1 star
    } else if (skill() && touched && !S.ok && !pouring && !S.book && !S.intro && inPourZone(S.prog, cfg.pourZone)) complete(); // the flow stopped on the line
    rumble(flowing && touched && !S.ok);
    if (!hum('sfx_pour', flowing && touched) && flowing && touched && (S.tick += dt) > 0.07) { S.tick = 0; beep(rnd(500, 900), 0.04, 'sine', 0.05); }
  }
  for (const d of S.falling) { d.vy += 2400 * dt; d.y += d.vy * dt; }
  S.falling = S.falling.filter(d => {
    if (d.y < BOWL.y - 10) return true;
    // Averaging three paints gives mud, so the bomb keeps its last three colors as bright stripes instead.
    S.col = d.i; S.cols = [...S.cols.filter(c => c !== d.i), d.i].slice(-3); S.drops++;
    S.spots.push({ x: rnd(-150, 150), y: rnd(-18, 18), c: COLORS[d.i] });
    burst(360, BOWL.y, 16, rgb(COLORS[d.i]), 300, 800, 10); sfx('sfx_drop', () => beep(400, 0.12, 'sine', 0.12, -200)); lib.haptics.play('tap');
    if (S.drops <= need('dropsNeeded')) toast(`${S.drops}/${need('dropsNeeded')}`, rgb(COLORS[d.i]));
    if (!S.ok && S.step === 1 && S.drops >= need('dropsNeeded')) complete();
    return false;
  });
  for (const t of S.tops) t.pop *= Math.pow(0.001, dt);
  if (S.step === 5) updateBath(dt);
  for (let i = 0, n = S.P.length; i < n; i++) {
    const p = S.P[i]; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    if (p.b && p.life <= 0 && p.r > 12) for (let k = 0; k < 4; k++) S.P.push({ x: p.x, y: p.y, vx: Math.cos(k * 1.57 + p.a) * 140, vy: Math.sin(k * 1.57 + p.a) * 140, g: 0, r: 4, c: '#ffffff', life: 0.18, max: 0.18 }); // a big bubble pops with a tiny sparkle
  }
  S.P = S.P.filter(p => p.life > 0);
  if (S.P.length > 600) S.P.splice(0, S.P.length - 600);
  for (const f of S.F) f.life -= dt;
  S.F = S.F.filter(f => f.life > 0);
}
function updateBath(dt) {
  const b = S.ball;
  if (S.prizes) {
    S.reveal += dt;
    // Coins fly from the toy into the coins chip; each one that lands ticks and pulses the chip.
    const n = coinFlyCount(), landed = Math.min(n, Math.max(0, Math.floor((S.reveal - COIN_FLY.start - COIN_FLY.dur) / COIN_FLY.gap) + 1));
    if (landed > S.coinsIn) { S.coinsIn = landed; beep(1400 + landed * 60, 0.05, 'triangle', 0.07); }
    return;
  }
  if (S.pop) return updatePop(dt);
  if (b.wet) {
    b.y += (800 + Math.sin(S.t * 5) * 8 - b.y) * Math.min(1, dt * 6);
    S.fizz = Math.min(1, S.fizz + dt / need('fizzSeconds'));
    b.r = 78 * (1 - S.fizz * 0.8);
    const tier = S.pre ? S.pre.toy.r : 0, build = Math.max(0, (S.fizz - 0.6) / 0.4);
    S.shake = Math.max(S.shake, 3 + build * tier * 4); // rarer prizes make the last stretch of the fizz shake harder
    if (build > 0 && !S.built) { S.built = true; lib.haptics.start({ intensity: 0.3 + tier * 0.2, sharpness: 0.8 }); }
    for (let i = 0; i < 3 * quality; i++) S.P.push({ x: b.x + rnd(-b.r, b.r), y: b.y, vx: rnd(-60, 60), vy: rnd(-240, -110), g: -200, r: rnd(5, 15), c: Math.random() < 0.5 ? 'rgba(255,255,255,0.85)' : rgb(S.golden ? [255, 208, 0] : paint(), 0.8), life: rnd(0.3, 0.7), max: 0.7 });
    // Clear soap bubbles of many sizes rise out of the fizz, wobble, and the big ones pop with a sparkle.
    if (Math.random() < 0.5 * quality) { const r = Math.random() < 0.25 ? rnd(16, 28) : rnd(5, 13); S.P.push({ x: b.x + rnd(-b.r * 1.4, b.r * 1.4), y: b.y - 10, vx: rnd(-20, 20), vy: -rnd(90, 170), g: -30, r, c: rgb(mix([210, 240, 255], S.golden ? [255, 208, 0] : paint(), 0.25), 0.35), life: rnd(0.7, 1.3), max: 1.3, b: true, a: rnd(0, TAU) }); }
    if (!hum('sfx_fizz', true) && (S.tick += dt) > 0.06) { S.tick = 0; beep(rnd(1200, 2600), 0.03, 'sine', 0.04); }
    // Every cfg.bubbleEvery-th bomb ends with a bubble-popping bonus round before the prize.
    if (S.fizz >= 1) { if (!S.popDone && (save.made + 1) % cfg.bubbleEvery === 0) S.pop = { t: cfg.bubbleSeconds, next: 0, list: [] }; else reveal(); }
    return;
  }
  if (b.held) { b.x += (S.ptr.x - b.x) * Math.min(1, dt * 18); b.y += (S.ptr.y - b.y) * Math.min(1, dt * 18); b.vy = 0; }
  else if (b.loose) { b.vy += 2600 * dt; b.y += b.vy * dt; }
  else b.y = 520 + Math.sin(S.t * 3) * 10;
  b.x = Math.max(170, Math.min(550, b.x)); b.y = Math.max(480, b.y);
  if (b.y > WATER_Y) {
    b.wet = true; b.held = false; S.shake = 22;
    // All crafting is done: grade it, and roll the prize now so the fizz can hint at its rarity.
    S.grade = craftGrade(S.marks); S.pre = drawPrize();
    burst(b.x, WATER_Y, 40, 'rgba(255,255,255,0.95)', 560, 1100, 12);
    sfx('sfx_splash', () => beep(220, 0.3, 'sine', 0.2, -150)); lib.haptics.play('thud'); lib.haptics.start({ intensity: 0.3, sharpness: 0.8 });
  }
}
function updatePop(dt) {
  const q = S.pop;
  q.t -= dt; q.next -= dt;
  if (q.next <= 0 && q.t > 1) { q.next = cfg.bubbleGap; q.list.push({ x: rnd(100, 620), y: 860, vy: -rnd(110, 170), w: rnd(0, 6) }); }
  for (const u of q.list) { u.y += u.vy * dt; u.x += Math.sin(S.t * 3 + u.w) * 30 * dt; }
  q.list = q.list.filter(u => u.y > 492);
  if (q.t <= 0) { S.pop = null; S.popDone = true; reveal(); }
}
/** Pop the bubble under the finger: each one pays cfg.bubbleCoins. */
function popAt(p) {
  const i = S.pop.list.findIndex(u => Math.hypot(u.x - p.x, u.y - p.y) < 62);
  if (i < 0) return;
  const u = S.pop.list.splice(i, 1)[0];
  S.popCoins += cfg.bubbleCoins;
  burst(u.x, u.y, 14, 'rgba(255,255,255,0.95)', 300, 300, 9); beep(rnd(900, 1500), 0.07, 'sine', 0.1, 400); lib.haptics.play('tick');
  toast(plus(S.popCoins), '#c97a00');
}
/** The bomb has fizzed away: hand out the prize(s), pay coins, update album, recipes, stars and unlocks, and save. */
function reveal() {
  const wasDone = albumDone();
  if (!S.marks.length || S.grade === undefined) S.grade = craftGrade(S.marks);
  S.prizes = [S.pre || drawPrize()];
  if (save.made >= 2 && Math.random() < cfg.twinChance * perk(0)) {
    let second = drawPrize();
    for (let i = 0; i < 8 && second.toy === S.prizes[0].toy; i++) second = drawPrize(); // a double is two different toys
    if (second.toy !== S.prizes[0].toy) S.prizes.push(second);
  }
  for (const p of S.prizes) {
    const have = p.gold ? save.gold : save.owned;
    if (have.includes(p.toy.e)) { p.isNew = false; save.stars++; save.dupes++; } else { p.isNew = true; have.push(p.toy.e); save.dupes = 0; }
  }
  const key = recipeKey(S.mold, Math.max(0, S.col)), newRecipe = !save.recipes.includes(key), met = orderMet();
  if (newRecipe) save.recipes.push(key);
  save.made++;
  S.unlock = rewardAt(save.made);
  const vip = !!(S.order && S.order.vip), tip = S.order && skill() ? tipCoins(S.grade, cfg.tipCoins, vip) : 0;
  const dc = dailyCheck(save.daily, new Date().toLocaleDateString('en-CA'), cfg.dailyCoins); save.daily = dc.daily;
  const decor = decorIncome(save.decor, cfg.decorCoins);
  const coins = cfg.coinsPerBomb + (met ? cfg.orderCoins * (vip ? 2 : 1) : 0) + (newRecipe ? cfg.recipeCoins : 0) + (S.unlock && S.unlock.kind === 'coins' ? cfg.giftCoins : 0) + S.popCoins + tip + dc.bonus + decor;
  save.coins += coins; save.earned = (save.earned || 0) + coins;
  S.earned = { coins, met, newRecipe, tip, daily: dc.bonus, streak: dc.daily.streak };
  S.gift = !!S.unlock; // an unlock arrives as a gift box the player taps open
  S.note = !wasDone && albumDone() ? T('albumDone') + ' 👑' : S.unlock ? '🔓' : save.stars >= cfg.starsForGolden ? T('nextGolden') : '';
  S.reveal = 0; S.shake = 18;
  stopLoops(); lib.haptics.play('success');
  burst(360, 470, S.note ? 140 : 90, null, 760, 800, 12); confetti(cfg.confettiStrips || 40); starPop(360, 470, 12, 620);
  sfx('sfx_win', () => fanfare(3 + Math.max(...S.prizes.map(p => p.toy.r))));
  if (S.rush && S.rush.active) {
    S.rush.bombs++;
    S.rush.score += rushBombPoints(S.grade, met, S.prizes.filter(p => p.isNew).length);
  }
  persist();
  lib.addPlayerScoreToLeaderboard(spaScore(save.earned, save.owned.length + save.gold.length)).catch(() => {}); // guests cannot post a score
}

/* ---------- drawing helpers ---------- */
/** Record the box of a top-level UI element (debug only). */
function box(n, x, y, w, h) { if (DEBUG && !grouped) BOXES.push({ n, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }); }
/** One UI element made of several drawn parts: record its outer box once, not each part. */
function group(n, x, y, w, h, drawParts) { box(n, x, y, w, h); grouped++; drawParts(); grouped--; }
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
/** Centred text. A string wider than maxW is drawn smaller, so a long translation never runs off its space. */
function txt(s, x, y, size, fill = '#5a1e86', stroke = '#fff', sw = 12, maxW = 660) {
  const font = px => `900 ${px}px "Trebuchet MS", "Arial Rounded MT Bold", Arial, sans-serif`;
  g.font = font(size);
  let wide = g.measureText(s).width;
  if (wide > maxW) { size *= maxW / wide; g.font = font(size); wide = maxW; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (stroke) { g.lineWidth = sw; g.strokeStyle = stroke; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
  box('text ' + s, x - wide / 2, y - size * 0.55, wide, size * 1.1);
}
function emo(s, x, y, size, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore();
}
const ready = id => IMG[id] && IMG[id].complete && IMG[id].naturalWidth > 0;
/** A gold-tinted copy of image `id`, made once on an offscreen canvas. */
function goldCopy(id) {
  if (GOLD[id]) return GOLD[id];
  const im = IMG[id], c = document.createElement('canvas'), k = c.getContext('2d');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  k.drawImage(im, 0, 0); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(255,190,0,0.62)'; k.fillRect(0, 0, c.width, c.height);
  return GOLD[id] = c;
}
/** Draw image asset `id` centred at x,y (or the emoji fallback). o: sx, sy scale, rot, gold tint. */
function pic(id, fallback, x, y, size, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(o.sx || 1, o.sy || 1);
  if (ready(id)) {
    const im = o.gold ? goldCopy(id) : IMG[id], k = size * 1.15 / Math.max(im.width, im.height);
    g.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
  } else { emo(fallback, 0, 0, size); if (o.gold) emo('✨', size * 0.4, -size * 0.4, size * 0.4); }
  g.restore();
}
/** Particles: plain dots for powder and bubbles, stars and hearts mixed in for celebrations. */
function drawParticles() {
  for (const p of S.P) {
    g.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 2)); g.fillStyle = p.c;
    if (p.strip) { g.save(); g.translate(p.x + Math.sin(p.life * 5 + p.a) * 14, p.y); g.rotate(p.a + p.life * 3); g.scale(1, Math.cos(p.life * 7 + p.a)); g.fillRect(-p.r, -p.r * 0.35, p.r * 2, p.r * 0.7); g.restore(); }
    else if (p.b) { const x = p.x + Math.sin(p.life * 9 + p.a) * 6; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.fillStyle = p.c; g.beginPath(); g.arc(x, p.y, p.r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.22, 0, TAU); g.fill(); }
    else if (p.s) { g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.life * 4); shapePath(p.s, 0, 0, Math.max(0, p.r) * 1.5); g.fill(); g.restore(); }
    else { g.beginPath(); g.arc(p.x, p.y, Math.max(0, p.r), 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1;
}
/** A soft shadow on the table under an object, so it sits in the scene instead of floating. */
function shadow(x, y, rx, ry = rx * 0.16) { g.fillStyle = 'rgba(90,30,134,0.18)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
/** A drawn coin, so the currency looks the same on every device (the coin emoji is missing on older phones). */
function coin(x, y, r) {
  g.fillStyle = '#e09a00'; g.beginPath(); g.arc(x, y + r * 0.08, r, 0, TAU); g.fill();
  g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(x, y - r * 0.06, r * 0.94, 0, TAU); g.fill();
  g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.3, r * 0.3, 0, TAU); g.fill();
  g.lineWidth = r * 0.14; g.strokeStyle = '#e09a00'; g.beginPath(); g.arc(x, y - r * 0.06, r * 0.6, 0, TAU); g.stroke();
}
/** Trace the outline of mold `kind` (0 ball, 1 heart, 2 star, 3 donut, 4 flower). Fill with fillRule(kind). */
function shapePath(kind, x, y, r) {
  g.beginPath();
  if (kind === 1) {
    g.moveTo(x, y + r * 0.95);
    g.bezierCurveTo(x - r * 1.55, y - r * 0.05, x - r * 0.8, y - r * 1.2, x, y - r * 0.45);
    g.bezierCurveTo(x + r * 0.8, y - r * 1.2, x + r * 1.55, y - r * 0.05, x, y + r * 0.95);
  } else if (kind === 2) {
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.58 : r * 1.1; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath();
  } else if (kind === 4) {
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6, px = x + Math.cos(a) * r * 0.58, py = y + Math.sin(a) * r * 0.58; g.moveTo(px + r * 0.48, py); g.arc(px, py, r * 0.48, 0, TAU); }
    g.moveTo(x + r * 0.5, y); g.arc(x, y, r * 0.5, 0, TAU);
  } else {
    g.arc(x, y, r, 0, TAU);
    if (kind === 3) { g.moveTo(x + r * 0.3, y); g.arc(x, y, r * 0.3, 0, TAU); }
  }
}
/** A small mold shape filled with one color: the picture of a recipe or an order. */
function recipeIcon(mold, color, x, y, r) {
  shapePath(mold, x, y + (mold === 1 ? r * 0.12 : 0), r); g.lineJoin = 'round';
  g.lineWidth = r * 0.22; g.strokeStyle = rgb(mix(COLORS[color], [90, 30, 134], 0.35)); g.stroke();
  g.fillStyle = rgb(COLORS[color]); g.fill(fillRule(mold));
}
function buttonAt(label, col, cx, cy, width = 380, height = 130) {
  group('button ' + label, cx - width / 2, cy - height / 2, width, height, () => {
    const k = 1 + Math.sin(S.t * 6) * 0.03;
    g.save(); g.translate(cx, cy); g.scale(k, k);
    g.fillStyle = 'rgba(90,30,134,0.35)'; rr(-width / 2, -height / 2 + 10, width, height - 10, height / 2); g.fill();
    const skin = skinFor('ui_pill_skin', col, width, height - 10, 0.5);
    if (skin) g.drawImage(skin, -width / 2, -height / 2); else { g.fillStyle = col; rr(-width / 2, -height / 2, width, height - 10, height / 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.3)'; rr(-width / 2 + 20, -height / 2 + 7, width - 40, height * 0.32, height * 0.16); g.fill();
    txt(label, 0, 2, Math.min(56, height * 0.44), '#fff', '#5a1e86', 10, width - 55); g.restore();
  });
}
function button(label, col) { buttonAt(label, col, 360, LANE.btn, 380, 130); }
/** A white pill with a dark outline: the base of every HUD chip. */
function pill(x, y, w, h, line = '#5a1e86', fill = '#fff') {
  g.fillStyle = 'rgba(90,30,134,0.2)'; rr(x, y + 6, w, h, h / 2); g.fill();
  const skin = skinFor('ui_pill_skin', fill, w, h, 0.5);
  if (skin) g.drawImage(skin, x, y, w, h); else { g.fillStyle = fill; rr(x, y, w, h, h / 2); g.fill(); }
  g.lineWidth = 6; g.strokeStyle = line; rr(x, y, w, h, h / 2); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.55)'; rr(x + h * 0.3, y + 7, w - h * 0.6, h * 0.22, h * 0.11); g.fill();
}
/** A painted UI skin drawn three-slice (caps keep their shape, the middle stretches) and tinted by `tint`,
 *  baked once per tint and size into a small canvas so a frame only blits it. `cap` is the cap width as a share of the source height. */
function skinFor(id, tint, w, h, cap) {
  if (!ready(id)) return null;
  const key = id + tint + w + 'x' + h; if (SKIN[key]) return SKIN[key];
  if (Object.keys(SKIN).length > 48) for (const k in SKIN) delete SKIN[k];
  const im = IMG[id], iw = im.naturalWidth, ih = im.naturalHeight, sc = ih * cap, dc = Math.min(w / 2, h * cap);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const o = c.getContext('2d');
  const slices = () => { o.drawImage(im, 0, 0, sc, ih, 0, 0, dc, h); o.drawImage(im, sc, 0, iw - 2 * sc, ih, dc, 0, w - 2 * dc, h); o.drawImage(im, iw - sc, 0, sc, ih, w - dc, 0, dc, h); };
  slices();
  if (tint && tint !== '#fff' && tint !== '#ffffff') {
    // Tint: multiply the colour over the white skin, then cut it back to the skin's own shape in one pass
    // (destination-in with several draws would erase all but the last slice).
    const m = document.createElement('canvas'); m.width = w; m.height = h; const mo = m.getContext('2d'); mo.drawImage(c, 0, 0);
    o.globalCompositeOperation = 'multiply'; o.fillStyle = tint; o.fillRect(0, 0, w, h);
    o.globalCompositeOperation = 'destination-in'; o.drawImage(m, 0, 0); o.globalCompositeOperation = 'source-over';
  }
  return (SKIN[key] = c);
}
function bombBall(x, y, r) {
  const cols = S.cols.length ? S.cols.map(i => COLORS[i]) : [paint()], gr = g.createLinearGradient(x - r, y - r, x + r, y + r);
  cols.forEach((c, i) => { gr.addColorStop(i / cols.length, rgb(c)); gr.addColorStop((i + 0.999) / cols.length, rgb(mix(c, [255, 255, 255], 0.25))); });
  shapePath(S.mold, x, y, r); g.lineJoin = 'round';
  g.lineWidth = S.golden ? 22 : 12; g.strokeStyle = S.golden ? '#ffc400' : rgb(mix(paint(), [90, 30, 134], 0.35)); g.stroke();
  g.fillStyle = gr; g.fill(fillRule(S.mold)); // fill after stroke so the flower's inner petal lines stay hidden
  const shine = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x - r * 0.35, y - r * 0.4, r * 0.9);
  shine.addColorStop(0, 'rgba(255,255,255,0.55)'); shine.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = shine; g.fill(fillRule(S.mold));
  // Volume and powder: a darker far side and a scatter of fixed specks, both clipped to the shape.
  const shade = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.4, x, y, r * 1.25);
  shade.addColorStop(0, 'rgba(90,30,134,0)'); shade.addColorStop(1, 'rgba(90,30,134,0.32)'); g.fillStyle = shade; g.fill(fillRule(S.mold));
  g.save(); g.clip(fillRule(S.mold));
  // Rim light from the lower right and a crisp specular dot: reads as a glossy, round bomb.
  const rim = g.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.8, x - r * 0.25, y - r * 0.25, r * 1.35);
  rim.addColorStop(0, 'rgba(255,214,150,0)'); rim.addColorStop(1, 'rgba(255,214,150,0.75)'); g.fillStyle = rim; g.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6);
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(x - r * 0.42, y - r * 0.5, r * 0.13, r * 0.08, -0.6, 0, TAU); g.fill();
  for (let i = 0; i < 34; i++) { const a = i * 2.399, d = Math.sqrt((i + 0.5) / 34) * r; g.fillStyle = i % 2 ? 'rgba(255,255,255,0.3)' : 'rgba(90,30,134,0.12)'; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.018 + (i % 3) * 0.008), 0, TAU); g.fill(); }
  g.restore();
  for (const t of S.tops) pic(TOPS[t.i].id, TOPS[t.i].e, x + t.dx * r, y + t.dy * r, r * 0.3 * (1 + t.pop * 0.8), { rot: t.rot });
  if (S.golden) for (let i = 0; i < 4; i++) emo('✨', x + Math.cos(S.t * 2 + i * 1.57) * r * 0.95, y + Math.sin(S.t * 2 + i * 1.57) * r * 0.95, r * 0.28);
}
/** Top or bottom half of the press mold, in the shape of the chosen mold. */
function moldHalf(top, y) {
  g.save(); g.beginPath(); g.rect(0, top ? y - 400 : y, W, 400); g.clip();
  shapePath(S.mold, 360, y, 138); g.lineJoin = 'round';
  g.lineWidth = 12; g.strokeStyle = '#5c74e6'; g.stroke();
  const mg = g.createLinearGradient(220, y - 140, 500, y + 140); mg.addColorStop(0, '#c4d2ff'); mg.addColorStop(1, '#7f97f5');
  g.fillStyle = mg; g.fill('nonzero');
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(300, top ? y - 70 : y + 40, 22, 46, 0.5, 0, TAU); g.fill(); g.restore();
  g.lineWidth = 10; g.strokeStyle = '#5c74e6'; g.beginPath(); g.moveTo(200, y); g.lineTo(520, y); g.stroke();
}
/** The choice row lane: five round buttons. `face(i, x)` draws what is inside button i; a locked one shows how many bombs to go. */
function choiceRow(n, selected, kind, face) {
  group('choice row', 40, LANE.row - 64, 640, 128, () => {
    for (let i = 0; i < n; i++) {
      const x = slotX(i), left = bombsUntil(kind, i);
      const r = i === selected ? 62 : 56, fill = left ? '#e6dcef' : i === selected ? '#ffd000' : '#fff', skin = skinFor('ui_pill_skin', fill, r * 2, r * 2, 0.5);
      if (skin) g.drawImage(skin, x - r, LANE.row - r); else { g.fillStyle = fill; g.beginPath(); g.arc(x, LANE.row, r, 0, TAU); g.fill(); }
      g.beginPath(); g.arc(x, LANE.row, r, 0, TAU);
      g.lineWidth = 5; g.strokeStyle = left ? '#cfc4dc' : '#5a1e86'; g.stroke();
      if (!left) face(i, x); else { emo('🔒', x, LANE.row - 12, 42); txt(String(left), x, LANE.row + 30, 34, '#7a3cff', null); }
    }
  });
}
/** An animated finger showing one gesture (hold, tap, stir, drag) centred at cx, cy. */
function ghostHand(kind, cx, cy, size) {
  const t = S.t; let fx = cx, fy = cy + 8;
  g.strokeStyle = '#ff2d8a'; g.lineWidth = 8; g.lineCap = 'round';
  if (kind === 'hold') { const k = (t % 1.4) / 1.4; g.globalAlpha = 1 - k; g.beginPath(); g.arc(cx, cy - 26, 20 + k * 46, 0, TAU); g.stroke(); g.globalAlpha = 1; fy += Math.min(1, k * 4) * 6; }
  else if (kind === 'stir') { g.globalAlpha = 0.5; g.beginPath(); g.ellipse(cx, cy - 20, 70, 34, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; fx = cx + Math.cos(t * 4) * 70; fy = cy + 18 + Math.sin(t * 4) * 34; }
  else if (kind === 'drag') { const k = (t % 1.2) / 1.2; fy = cy - 50 + k * 100; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(cx - 70, cy - 40); g.lineTo(cx - 70, cy + 40); g.lineTo(cx - 88, cy + 20); g.moveTo(cx - 70, cy + 40); g.lineTo(cx - 52, cy + 20); g.stroke(); g.globalAlpha = 1; }
  else { const k = (t % 0.7) / 0.7; g.globalAlpha = 1 - k; g.beginPath(); g.arc(cx, cy - 26, 14 + k * 34, 0, TAU); g.stroke(); g.globalAlpha = 1; fy += Math.sin(k * Math.PI) * -14; }
  emo('👆', fx, fy, size);
}
/** The gesture coach in its own lane, so on later bombs the hint never covers the thing to touch. */
function coach(kind, x, y, w, h) {
  group('coach', x, y, w, h, () => { g.fillStyle = 'rgba(255,255,255,0.7)'; rr(x, y, w, h, 40); g.fill(); ghostHand(kind, x + w / 2, y + h / 2, Math.min(96, h * 0.72)); });
}
/** Spotlight: dim the screen except the thing to touch, and show the gesture right on it. An overlay by design, so it records no box. */
function drawHelp() {
  const t = helpTarget();
  if (!t) return;
  g.fillStyle = 'rgba(60,20,90,0.5)'; g.beginPath(); g.rect(-OX, -OY, CW, CH); g.roundRect(t.x - 12, t.y - 12, t.w + 24, t.h + 24, 44); g.fill('evenodd');
  g.lineWidth = 8; g.strokeStyle = `rgba(255,255,255,${0.6 + Math.sin(S.t * 6) * 0.35})`; rr(t.x - 12, t.y - 12, t.w + 24, t.h + 24, 44); g.stroke();
  let cx = t.x + t.w / 2, cy = t.y + t.h / 2;
  if (t.hand === 'hold') { cx = 270; cy = 590; } else if (t.hand === 'drag') { cx = S.ball.x + 90; cy = 600; } else if (t.w < 120) cy = t.y + t.h * 0.6;
  ghostHand(t.hand, cx, cy + 30, 104);
  grouped++; txt(T(S.pop ? 'pop' : 's' + S.step), 360, LANE.say, 54); grouped--; // the instruction stays bright above the dimming
}
/** What a bomb unlocked or the HUD bar is filling toward, as a picture instead of words. */
function rewardIcon(u, x, y, r) {
  if (u.kind === 'mold') { shapePath(u.i, x, y + (u.i === 1 ? r * 0.12 : 0), r * 0.8); g.fillStyle = '#ff2d8a'; g.fill(fillRule(u.i)); }
  else if (u.kind === 'color') { g.fillStyle = rgb(COLORS[u.i]); g.beginPath(); g.arc(x, y, r * 0.85, 0, TAU); g.fill(); }
  else if (u.kind === 'top') pic(TOPS[u.i].id, TOPS[u.i].e, x, y, r * 1.6);
  else if (u.kind === 'coins') coin(x, y, r * 0.85);
  else emo(u.i ? '✨' : '🍀', x, y + 2, r * 1.5);
}

/* ---------- lanes ---------- */
function drawHud() {
  if (save.coins > 0 || save.made > 0) group('coins', hx(16, 160), 28, 160, 84, () => {
    const x = hx(16, 160); pill(x, 28, 160, 84, '#e09a00', '#fff3c4'); coin(x + 40, 56, 20); txt(String(save.coins), x + 102, 58, 30, '#5a1e86', null, 12, 100);
    txt(T('lCoins'), x + 80, 94, 22, '#a86a00', null, 8, 144);
  });
  if (S.rush && S.rush.active) group('rush timer', hx(190, 230), 28, 230, 84, () => {
    const x = hx(190, 230), left = Math.ceil(S.rush.time), urgent = left <= 10;
    pill(x, 28, 230, 84, urgent ? '#ff2d8a' : '#22b455', urgent ? '#fff0f7' : '#effff4');
    emo('⏱️', x + 52, 66, 42); txt(`${left}s`, x + 150, 65, 38, urgent ? '#ff2d8a' : '#22b455', null, 12, 86);
    txt(`★ ${S.rush.score}`, x + 150, 97, 20, '#7a3cff', null, 8, 115);
  });
  else if (save.made >= 1) group('reward bar', hx(190, 200), 28, 200, 84, () => {
    const x = hx(190, 200), nx = nextReward(), p = (save.made - nx.from) / (nx.at - nx.from), bw = 104 * Math.max(0.2, Math.min(1, p));
    pill(x, 28, 200, 84, '#22b455', '#effff4');
    g.fillStyle = '#ece6f2'; rr(x + 18, 46, 104, 20, 10); g.fill();
    if (p > 0) { g.fillStyle = '#35d07f'; rr(rtl() ? x + 18 + 104 - bw : x + 18, 46, bw, 20, 10); g.fill(); } // nothing earned yet shows an empty track, not a sliver
    g.fillStyle = '#fff7d6'; g.beginPath(); g.arc(x + 160, 56, 22, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = '#ffb800'; g.stroke();
    rewardIcon(nx, x + 160, 56, 18);
    txt(T('lNext'), x + 100, 94, 22, '#1d8a45', null, 8, 184);
  });
  group('mute', hx(MUTE.x, MUTE.w), 28, MUTE.w, 84, () => {
    const x = hx(MUTE.x, MUTE.w), cx = x + MUTE.w / 2; pill(x, 28, MUTE.w, 84, '#5a1e86', '#fff');
    emo(save.muted ? '🔇' : '🔊', cx, 56, 34); txt(T('lSound'), cx, 94, 22, '#5a1e86', null, 8, MUTE.w - 16);
  });
  if (save.made >= 1) group('book chip', hx(536, 170), 28, 170, 84, () => {
    const x = hx(536, 170); pill(x, 28, 170, 84, '#7a3cff', '#f3ecff'); emo(albumDone() ? '👑' : '🎁', x + 42, 58, 34);
    txt(`${albumDone() ? save.gold.length : save.owned.length}/${TOYS.length}`, x + 112, 58, 30, '#5a1e86', null, 12, 100);
    txt(T('lToys'), x + 85, 94, 22, '#7a3cff', null, 8, 154);
  });
  // Step bar: six segments; the current one fills with the progress of the step.
  group('step bar', 40, LANE.steps - 14, 640, 28, () => {
    const p = S.step === 1 ? S.drops / need('dropsNeeded') : S.step === 4 ? S.tops.length / need('toppingsNeeded') : S.pop ? S.pop.t / cfg.bubbleSeconds : S.step === 5 ? S.fizz : S.prog;
    for (let i = 0; i < 6; i++) {
      const x = hx(40 + i * 108, 100), f = i < S.step || S.prizes ? 1 : i === S.step ? Math.min(1, p) : 0;
      const base = skinFor('ui_pill_skin', '#fff', 100, 28, 0.5), fc = i === S.step && !S.prizes ? '#ff2d8a' : '#35d07f';
      if (base) g.drawImage(base, x, LANE.steps - 14); else { g.fillStyle = '#fff'; rr(x, LANE.steps - 14, 100, 28, 14); g.fill(); }
      if (f > 0) {
        const fw = Math.max(28, 100 * f), fx = rtl() ? x + 100 - fw : x, fs = skinFor('ui_pill_skin', fc, 100, 28, 0.5);
        if (fs) { g.save(); rr(fx, LANE.steps - 14, fw, 28, 14); g.clip(); g.drawImage(fs, x, LANE.steps - 14); g.restore(); } else { g.fillStyle = fc; rr(fx, LANE.steps - 14, fw, 28, 14); g.fill(); }
      }
      g.lineWidth = 5; g.strokeStyle = '#5a1e86'; rr(x, LANE.steps - 14, 100, 28, 14); g.stroke();
      if (S.marks[i]) txt(starText(S.marks[i]), x + 50, LANE.steps + 1, 22, '#fff7b0', '#5a1e86', 5, 88);
    }
  });
}
/** The customer lane: who is asking, the bomb they want (shape in color), and the coins it pays. A tick shows when the bomb matches. */
function drawOrder(y) {
  if (S.order) group('order', 130, y - 46, 460, 92, () => {
    pill(130, y - 46, 460, 92, '#ff8fc4', '#fff6fb');
    // The customer bobs while waiting and bounces with hearts once the bomb matches the order.
    const who = CUSTOMERS[S.order.who], glad = S.cols.length > 0 && orderMet() && S.step >= 3;
    pic(who.id, who.e, mx(196), y - 2 - Math.abs(Math.sin(S.t * (glad ? 7 : 2.5))) * (glad ? 10 : 4), 76);
    if (S.order.vip) emo('👑', mx(170), y - 40, 34, -0.3);
    if (S.prizes && skill()) emo(['🙂', '😊', '😍'][S.grade - 1], mx(232), y - 40, 36);
    if (glad) emo('💗', mx(160), y - 30 - (S.t * 30) % 14, 26);
    g.fillStyle = '#ff8fc4'; g.beginPath(); g.moveTo(mx(246), y); g.lineTo(mx(270), y - 12); g.lineTo(mx(270), y + 12); g.fill();
    recipeIcon(S.order.mold, S.order.color, mx(326), y, 28);
    if (S.cols.length && orderMet() && (S.step > 3 || S.prizes || (S.step === 3 && !S.ok))) { g.fillStyle = '#22b455'; g.beginPath(); g.arc(mx(358), y - 24, 18, 0, TAU); g.fill(); txt('✓', mx(358), y - 22, 24, '#fff', null); }
    txt(plus(cfg.orderCoins * (S.order.vip ? 2 : 1)), mx(450), y + 2, 40, '#c97a00', null, 12, 90); coin(mx(528), y, 24);
  });
}
function drawScene() {
  if (S.step <= 2) {
    box('scene', 110, 432, 500, 470);
    const { x, y } = BOWL, bim = ready('bowl_body') && IMG.bowl_body, bk = cfg.bowlScale || 0.3;
    if (bim) {
      // Painted bowl: drawn behind the contents, which are clipped to its opening, so nothing can spill over the lip.
      // Proportions of the painted bowl: rim centre 8% of its width below the top, opening 0.497 x 0.08 of its width.
      const bw = 1400 * bk, bh = bw * bim.naturalHeight / bim.naturalWidth, top = y - bw * 0.08;
      shadow(x, top + bh - 6, bw * 0.3, bw * 0.035); g.drawImage(bim, x - bw / 2, top, bw, bh);
      const ga = Math.PI * (1.08 + ((S.t * (cfg.glintSpeed || 0.25)) % 1) * 0.84);
      g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(x, y, bw * 0.493, bw * 0.078, 0, ga, ga + 0.2); g.stroke();
      g.save(); g.beginPath(); g.ellipse(x, y, bw * 0.483, bw * 0.071, 0, 0, TAU); g.clip();
      g.translate(x, y + 5); g.scale(bw * 0.483 / 230, bw * 0.071 / 44); g.translate(-x, -(y + 5));
    } else {
    shadow(x, y + 172, 210);
    const body = g.createLinearGradient(x - 240, y, x + 240, y + 170); body.addColorStop(0, '#ff8cc6'); body.addColorStop(0.55, '#ff5fa8'); body.addColorStop(1, '#e23f8c');
    g.fillStyle = body; g.beginPath(); g.moveTo(x - 240, y);
    g.bezierCurveTo(x - 230, y + 128, x - 165, y + 170, x - 115, y + 170); g.lineTo(x + 115, y + 170);
    g.bezierCurveTo(x + 165, y + 170, x + 230, y + 128, x + 240, y); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x - 145, y + 78, 24, 52, 0.4, 0, TAU); g.fill();
    g.fillStyle = '#ffe3f1'; g.beginPath(); g.ellipse(x, y, 240, 52, 0, 0, TAU); g.fill();
    g.lineWidth = 12; g.strokeStyle = '#ff5fa8'; g.stroke();
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(x, y - 3, 236, 50, 0, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
    // Rim light down the bowl's right side and a glint that slides along the rim.
    g.lineWidth = 7; g.strokeStyle = 'rgba(255,235,248,0.55)'; g.beginPath(); g.moveTo(x + 232, y + 12); g.bezierCurveTo(x + 222, y + 122, x + 162, y + 160, x + 112, y + 162); g.stroke();
    const ga = Math.PI * (1.08 + ((S.t * (cfg.glintSpeed || 0.25)) % 1) * 0.84);
    g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(x, y - 2, 236, 50, 0, ga, ga + 0.22); g.stroke();
    }
    const fill = S.step === 0 ? Math.min(S.prog, 1.06) : 1;
    if (S.step === 0 && skill() && !S.ok) {
      // The gold fill line: stop pouring on it for 3 stars.
      const on = inPourZone(S.prog, cfg.pourZone) && S.prog <= 1.12;
      g.save(); g.setLineDash([18, 12]); g.lineDashOffset = -S.t * 40; g.lineWidth = on ? 9 : 6;
      g.strokeStyle = on ? '#ffc400' : 'rgba(255,184,0,0.75)'; g.beginPath(); g.ellipse(x, y + 5, 220, 41, 0, 0, TAU); g.stroke(); g.restore();
    }
    if (fill > 0.02) {
      const even = S.step === 2 ? S.prog : 0;
      g.fillStyle = rgb(mix([255, 255, 255], paint(), even)); g.beginPath(); g.ellipse(x, y + 5, 48 + 172 * fill, 9 + 32 * fill, 0, 0, TAU); g.fill();
      for (const s of S.spots) { g.fillStyle = rgb(s.c, 1 - even); g.beginPath(); g.ellipse(x + s.x, y + 5 + s.y, 42, 15, 0, 0, TAU); g.fill(); }
      if (S.step === 2) { g.lineWidth = S.smoothNow ? 10 : 8; g.strokeStyle = S.smoothNow && skill() ? 'rgba(255,214,56,0.95)' : 'rgba(255,255,255,0.8)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x, y + 5, 66 + i * 52, 11 + i * 9, 0, S.swirl + i * 2, S.swirl + i * 2 + 1.6); g.stroke(); } }
    }
    if (bim) g.restore();
  }
  if (S.step === 0) {
    g.save(); g.translate(270, 545 + Math.sin(S.t * 3) * 5); g.rotate(S.jar);
    if (ready('jar_powder')) { const jh = 150 * IMG.jar_powder.naturalHeight / IMG.jar_powder.naturalWidth; g.drawImage(IMG.jar_powder, -75, -jh / 2, 150, jh); }
    else { g.fillStyle = '#38c6ff'; rr(-70, -95, 140, 190, 28); g.fill(); g.fillStyle = '#fff'; rr(-50, -38, 100, 92, 16); g.fill(); emo('✨', 0, 10, 58); g.fillStyle = '#ffd000'; rr(-56, -120, 112, 32, 12); g.fill(); }
    g.restore();
  } else if (S.step === 1) {
    for (const d of S.falling) { g.fillStyle = rgb(COLORS[d.i]); g.beginPath(); g.arc(d.x, d.y, 22, 0, TAU); g.fill(); }
  } else if (S.step === 2) {
    // The spoon rests in the bowl until it is grabbed, so the tool is visible before the first touch.
    const grab = S.ptr.down && !S.book, sx = grab ? S.ptr.x : BOWL.x + 90, sy = grab ? Math.min(S.ptr.y, 880) : BOWL.y + 10;
    g.lineCap = 'round'; g.lineWidth = 24; g.strokeStyle = '#e8a800';
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 64, sy - 170); g.stroke();
    g.lineWidth = 16; g.strokeStyle = '#ffd638'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 64, sy - 170); g.stroke();
    g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.moveTo(sx + 10, sy - 40); g.lineTo(sx + 56, sy - 160); g.stroke();
    g.fillStyle = '#e8a800'; g.beginPath(); g.ellipse(sx, sy + 3, 40, 28, 0.3, 0, TAU); g.fill();
    g.fillStyle = '#ffd638'; g.beginPath(); g.ellipse(sx, sy, 38, 26, 0.3, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(sx - 10, sy - 8, 14, 8, 0.3, 0, TAU); g.fill();
  } else if (S.step === 3) {
    box('scene', 200, 440, 320, 420);
    shadow(360, PRESS_Y + 150, 150);
    const open = S.ok ? Math.min(1, S.okT * 2) * 60 : 0, gap = 100 * (1 - S.prog), cy = PRESS_Y + S.squash * 12;
    if (S.ok) bombBall(360, cy - 20, 128 * Math.min(1, backOut(Math.min(1, S.okT * 2))));
    else { g.fillStyle = rgb(paint()); rr(262, cy - gap - 16, 196, gap + 32, 36); g.fill(); moldHalf(false, cy); moldHalf(true, cy - gap - S.squash * 16); }
    if (S.ok && open < 60) { g.globalAlpha = 1 - open / 60; moldHalf(false, cy + open); moldHalf(true, cy - open); g.globalAlpha = 1; }
    if (skill() && !S.ok) {
      // Timing ring: it closes in on the mold; a tap while it is gold is a perfect press.
      const k = pressPhase(S.t, cfg.pressPeriod), hot = isPerfectPress(S.t, cfg.pressPeriod), r = 300 - k * 140;
      g.save(); g.setLineDash([14, 10]); g.lineWidth = 5; g.strokeStyle = 'rgba(255,196,0,0.8)'; g.beginPath(); g.arc(360, PRESS_Y, 166, 0, TAU); g.stroke(); g.restore();
      // Anticipation, visual only: as the ring nears the gold zone a soft glow builds on the mold; in the zone sparkles circle it.
      const pre = Math.max(0, Math.min(1, (k - 0.45) / 0.27));
      if (pre > 0) { const gl = g.createRadialGradient(360, PRESS_Y, 120, 360, PRESS_Y, 200); gl.addColorStop(0, 'rgba(255,214,56,0)'); gl.addColorStop(1, `rgba(255,214,56,${0.35 * pre})`); g.fillStyle = gl; g.beginPath(); g.arc(360, PRESS_Y, 200, 0, TAU); g.fill(); }
      if (hot) bloom(360, PRESS_Y, 260, [255, 226, 120], 0.55); // soft bloom only while the gold zone is open
      if (hot) for (let i = 0; i < 6; i++) { const a = S.t * 5 + i * TAU / 6; emo('✨', 360 + Math.cos(a) * 166, PRESS_Y + Math.sin(a) * 166, 30); }
      g.globalAlpha = 0.35 + k * 0.65; g.lineWidth = hot ? 12 : 8; g.strokeStyle = hot ? '#ffc400' : '#ffffff'; g.beginPath(); g.arc(360, PRESS_Y, r, 0, TAU); g.stroke(); g.globalAlpha = 1;
      if (S.shock > 0) { shockRing(); }
      if (S.ring > 0.05) { g.globalAlpha = S.ring; g.lineWidth = 16; g.strokeStyle = '#ffd000'; g.beginPath(); g.arc(360, PRESS_Y, 166 + (1 - S.ring) * 60, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    }
    if (S.ok && S.shock > 0) { shockRing(); }
  } else if (S.step === 4) {
    box('scene', 160, 468, 400, 410);
    shadow(BALL.x, BALL.y + BALL.r * 1.06, BALL.r * 0.8);
    bombBall(BALL.x, BALL.y, BALL.r * (1 + S.pulse * 0.05));
    // Luck meter beside the bomb: a clover at the bottom, the rarest toy on top, filling upward as toppings go on.
    if (save.made >= 1) group('luck', mx(56) - 34, 438, 68, 462, () => {
      const p = luck(), x = mx(56);
      g.fillStyle = '#fff'; rr(x - 17, 500, 34, 340, 17); g.fill();
      g.fillStyle = p >= 1 ? '#ffc400' : '#35d07f'; rr(x - 17, 840 - 340 * p, 34, Math.max(34, 340 * p), 17); g.fill();
      g.lineWidth = 6; g.strokeStyle = '#5a1e86'; rr(x - 17, 500, 34, 340, 17); g.stroke();
      emo('🍀', x, 872, 48); pic('toy_diamond', '💎', x, 468, 46 + p * 10 + (p >= 1 ? Math.sin(S.t * 8) * 4 : 0));
    });
  } else if (S.step === 5) {
    box('scene', 60, 440, 600, 468);
    const water = mix([110, 215, 255], S.golden ? [255, 208, 0] : paint(), S.fizz * 0.75);
    if (!S.ball.wet) bombBall(S.ball.x, S.ball.y, S.ball.r);
    // In the last stretch of the fizz a glow builds under the bomb: the prize is coming.
    tub(60, 650, 600, 255, save.skin, water, S.fizz);
    if (S.fizz > 0.6 && !S.pop) {
      // The glow takes the color of the prize's rarity: blue, purple, orange or gold — a peek before the reveal.
      const q = (S.fizz - 0.6) / 0.4, hue = S.pre && S.pre.toy.r ? hexRgb(RARITY[S.pre.toy.r]) : [255, 255, 255], gl = g.createRadialGradient(S.ball.x, 800, 10, S.ball.x, 800, 60 + q * 220);
      gl.addColorStop(0, `rgba(255,255,255,${0.9 * q})`); gl.addColorStop(0.35, rgb(hue, 0.7 * q)); gl.addColorStop(1, rgb(hue, 0)); g.fillStyle = gl; g.fillRect(60, 560, 600, 360); }
    // The player's newest toys float in their bath, so the collection is part of the scene.
    save.owned.slice(-4).forEach((e, i) => { const t = TOYS.find(o => o.e === e); pic(t.id, t.e, [140, 235, 485, 580][i], WATER_Y + 26 + Math.sin(S.t * 2.5 + i * 2) * 6, 64); });
    if (S.ball.wet && !S.pop) {
      const O = tubOpening(60, 650, 600), clip = ready('tub_body');
      if (clip) { g.save(); g.beginPath(); g.ellipse(O.cx, O.cy, O.rx, O.ry, 0, 0, TAU); g.clip(); } // the bomb sits in the water, inside the rim
      bombBall(S.ball.x, S.ball.y, S.ball.r);
      // A foam rim rings the bomb where it meets the water, swelling as it fizzes.
      const fr = S.ball.r + 26 + S.fizz * 40, n = 14;
      g.fillStyle = 'rgba(255,255,255,0.92)';
      for (let i = 0; i < n; i++) { const a = i * TAU / n + S.t * 0.8, bx = S.ball.x + Math.cos(a) * fr, by = WATER_Y + 18 + Math.sin(a) * fr * 0.22; g.beginPath(); g.arc(bx, by, 11 + ((i * 7) % 5) * 3 + Math.sin(S.t * 6 + i) * 2, 0, TAU); g.fill(); }
      if (clip) g.restore();
    }
    if (S.pop) for (const u of S.pop.list) {
      g.fillStyle = 'rgba(170,225,255,0.55)'; g.beginPath(); g.arc(u.x, u.y, 48, 0, TAU); g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(u.x - 16, u.y - 18, 11, 0, TAU); g.fill();
    }
  }
}
/** The spa decor the player bought, each at its own spot outside the play area, gently bobbing. */
/** Living light on the bathroom art: the window glows and breathes, and a soft sunbeam sweeps across now and then. Cheap 2D gradients. */
function drawRoomLight(bx, by, bw, bh) {
  const L = cfg.roomLight || {}, wx = bx + bw * 0.5, wy = by + bh * 0.273, wr = bw * 0.34, breathe = 0.8 + 0.2 * Math.sin(S.t * 1.3), a = (L.glow || 0.22) * breathe;
  const wg = g.createRadialGradient(wx, wy, wr * 0.15, wx, wy, wr); wg.addColorStop(0, `rgba(255,240,196,${a})`); wg.addColorStop(1, 'rgba(255,240,196,0)');
  g.globalCompositeOperation = 'screen'; // light adds to the pastel art instead of greying it
  g.fillStyle = wg; g.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
  // Three fixed sunbeams fall from the window onto the counter, breathing slowly: readable in any still frame.
  const sa = (L.shafts || 0) * breathe;
  if (sa > 0) for (let i = 0; i < 3; i++) {
    const x0 = wx - wr * 0.35 + i * wr * 0.32, w0 = wr * (0.14 + 0.05 * (i % 2)), drift = Math.sin(S.t * 0.4 + i * 1.7) * 14, len = by + bh * 0.86 - wy;
    const sg = g.createLinearGradient(0, wy, 0, wy + len); sg.addColorStop(0, `rgba(255,244,205,${sa})`); sg.addColorStop(1, 'rgba(255,244,205,0)');
    g.fillStyle = sg; g.beginPath(); g.moveTo(x0, wy); g.lineTo(x0 + w0, wy); g.lineTo(x0 + w0 * 2.4 - len * 0.32 + drift, wy + len); g.lineTo(x0 - len * 0.32 + drift, wy + len); g.fill();
  }
  // Where the beams land, a warm pool of light on the counter. A slow device (quality < 1) keeps the glow and beams only.
  if (quality < 1) { g.globalCompositeOperation = 'source-over'; return; }
  if (sa > 0) { const py = by + bh * 0.86, pr = wr * 1.3, pg = g.createRadialGradient(wx - wr * 0.3, py, 0, wx - wr * 0.3, py, pr); pg.addColorStop(0, `rgba(255,226,170,${sa * 0.9})`); pg.addColorStop(1, 'rgba(255,226,170,0)'); g.save(); g.translate(0, py); g.scale(1, 0.28); g.translate(0, -py); g.fillStyle = pg; g.fillRect(wx - wr * 0.3 - pr, py - pr, pr * 2, pr * 2); g.restore(); }
  const period = L.sweepSeconds || 7, p = (S.t % period) / period, sx = -OX - 300 + p * (CW + 900), hw = L.sweepWidth || 90;
  if (sx < -OX - hw * 2 || sx > -OX + CW + hw * 2 + CH * 0.4) { g.globalCompositeOperation = 'source-over'; return; } // the sweep is off screen
  g.save(); g.translate(sx, -OY); g.rotate(0.35);
  const sg = g.createLinearGradient(-hw, 0, hw, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, `rgba(255,250,228,${L.sweep || 0.16})`); sg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sg; g.fillRect(-hw, -200, hw * 2, CH + 600); g.restore();
  g.globalCompositeOperation = 'source-over';
}
/** The backdrop baked once per screen size: bathroom art, the light veil and the counter props (once their art lands),
 *  so a frame draws one unscaled image instead of a scaled one plus a full-screen fill. */
function backdrop(im, bx, by, bw, bh) {
  const props = ['counter_props_left', 'counter_props_right'].filter(ready), key = CW + 'x' + CH + ':' + props.length;
  if (BACK.key === key) return BACK.c;
  const c = BACK.c || document.createElement('canvas'); c.width = CW; c.height = CH; const o = c.getContext('2d'), keep = g;
  o.setTransform(1, 0, 0, 1, OX, OY); o.drawImage(im, bx, by, bw, bh);
  o.fillStyle = 'rgba(255,255,255,0.18)'; o.fillRect(-OX, -OY, CW, CH); // a light veil so the game reads first
  // The shadow side: the room darkens gently away from the window (multiply), so the sunbeams read by contrast.
  const sh = (cfg.roomLight || {}).shade || 0, wx = bx + bw * 0.5, wy = by + bh * 0.273;
  if (sh > 0) {
    const R = Math.hypot(CW, CH) * 0.62, vg = o.createRadialGradient(wx, wy, R * 0.35, wx, wy, R);
    vg.addColorStop(0, 'rgba(255,255,255,1)'); vg.addColorStop(1, `rgb(${255 - 120 * sh | 0},${255 - 150 * sh | 0},${255 - 90 * sh | 0})`);
    o.globalCompositeOperation = 'multiply'; o.fillStyle = vg; o.fillRect(-OX, -OY, CW, CH); o.globalCompositeOperation = 'source-over';
  }
  // Counter props at both sides of the counter, clear of the button lane; drawn only once their art has arrived.
  const base = by + bh * 0.85, room = base - (LANE.row + 90), pw0 = Math.min(cfg.propWidth || 160, CW * 0.24); // room: counter top up to just under the tray
  g = o;
  for (const id of props) {
    const p = IMG[id], pw = Math.min(pw0, room * p.naturalWidth / p.naturalHeight), ph = pw * p.naturalHeight / p.naturalWidth, x = id.endsWith('right') ? -OX + CW - pw - 8 : -OX + 8;
    shadow(x + pw / 2, base - 6, pw * 0.42); o.drawImage(p, x, base - ph, pw, ph);
  }
  g = keep; BACK.key = key; BACK.c = c; return c;
}
/** The perfect-press shockwave: a gold ring with a white core racing outward, over a short bloom. */
function shockRing() {
  const q = 1 - S.shock, r = 166 + q * 230;
  bloom(360, PRESS_Y, r + 60, [255, 220, 90], 0.6 * S.shock);
  g.globalAlpha = S.shock; g.lineWidth = 10 + 30 * S.shock; g.strokeStyle = '#ffc400'; g.beginPath(); g.arc(360, PRESS_Y, r, 0, TAU); g.stroke();
  g.lineWidth = 4 + 12 * S.shock; g.strokeStyle = '#fffbe6'; g.stroke(); g.globalAlpha = 1;
}
/** A soft additive glow (screen blend), used only on rewards and the gold zone so the pastel scene stays calm. */
function bloom(x, y, r, c, a) {
  if (a <= 0.01) return;
  const gl = g.createRadialGradient(x, y, 0, x, y, r); gl.addColorStop(0, rgb(c, a)); gl.addColorStop(0.45, rgb(c, a * 0.45)); gl.addColorStop(1, rgb(c, 0));
  g.globalCompositeOperation = 'screen'; g.fillStyle = gl; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
}
/** Soap bubbles drifting up the whole screen behind a full-screen panel; positions come from S.t, so nothing is allocated. */
function softBubbles(n) {
  g.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const r = 16 + (i * 37 % 5) * 8, sp = 34 + (i % 4) * 14, span = CH + 2 * r;
    const x = -OX + ((i * 0.618) % 1) * CW + Math.sin(S.t * 0.8 + i) * 18, y = -OY + CH + r - ((S.t * sp + i * 211) % span);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.strokeStyle = 'rgba(160,190,255,0.55)';
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.18, 0, TAU); g.fill();
  }
}
function drawDecor() {
  (save.decor || []).forEach(i => { const d = DECOR[i]; if (!d) return; shadow(mx(d.x), d.y + 34, 28, 6); emo(d.e, mx(d.x), d.y + Math.sin(S.t * 2 + i) * 3, 58); });
}
/** A bathtub in shop style `skin`, filled with water of color `water`. */
/** Where the painted tub's opening sits for a tub drawn `w` wide with its top edge at `y` (fractions of the art's width). */
const tubOpening = (x, y, w) => ({ cx: x + w / 2, cy: y - w * 0.007 + w * 0.175, rx: w * 0.425, ry: w * 0.13 });
/** The painted tub, tinted with the shop skin's body colour and baked once per skin and width. */
function tubSkin(skin, w) {
  if (!ready('tub_body')) return null;
  const key = 'tub' + skin + 'x' + w; if (SKIN[key]) return SKIN[key];
  const im = IMG.tub_body, h = Math.round(w * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h;
  const o = c.getContext('2d'); o.drawImage(im, 0, 0, w, h);
  const body = SKINS[skin][0];
  if (body !== '#ffffff') { const m = document.createElement('canvas'); m.width = w; m.height = h; m.getContext('2d').drawImage(c, 0, 0); o.globalCompositeOperation = 'multiply'; o.fillStyle = body; o.fillRect(0, 0, w, h); o.globalCompositeOperation = 'destination-in'; o.drawImage(m, 0, 0); o.globalCompositeOperation = 'source-over'; }
  return (SKIN[key] = c);
}
function tub(x, y, w, h, skin, water, foam = 0) {
  const art = tubSkin(skin, w);
  if (art) {
    // Painted tub first, then the water inside its opening, clipped so it can never spill over the rim.
    const top = y - w * 0.007, O = tubOpening(x, y, w), k = w / 600, trim = SKINS[skin][1];
    shadow(O.cx, top + art.height - 8 * k, w * 0.36, w * 0.03); g.drawImage(art, x, top);
    g.save(); g.beginPath(); g.ellipse(O.cx, O.cy, O.rx, O.ry, 0, 0, TAU); g.clip();
    const wg = g.createLinearGradient(0, O.cy - O.ry, 0, O.cy + O.ry); wg.addColorStop(0, rgb(mix(water, [255, 255, 255], 0.45))); wg.addColorStop(1, rgb(water));
    g.fillStyle = wg; g.fillRect(O.cx - O.rx, O.cy - O.ry, O.rx * 2, O.ry * 2);
    g.lineWidth = 3 * k; g.strokeStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 3; i++) { const p = (S.t * 0.25 + i / 3) % 1; g.globalAlpha = 1 - p; g.beginPath(); g.ellipse(O.cx, O.cy + O.ry * 0.1, O.rx * (0.3 + p * 0.7), O.ry * (0.3 + p * 0.7), 0, 0, TAU); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 6 + foam * 22; i++) { const a = Math.PI * (1.02 + ((i * 0.618) % 1) * 0.96), r = (8 + (i % 4) * 4 + foam * 6) * k; g.beginPath(); g.arc(O.cx + Math.cos(a) * O.rx * 0.97, O.cy + Math.sin(a) * O.ry * 0.85 + Math.sin(S.t * 2.4 + i) * 3 * k, r, 0, TAU); g.fill(); }
    g.restore();
    g.lineWidth = Math.max(2, 5 * k); g.strokeStyle = skin === 5 ? '#7a3cff' : trim; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(O.cx, O.cy, O.rx + 2 * k, O.ry + 2 * k, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
    return;
  }
  const [body, trim] = SKINS[skin], k = w / 600;
  const tg = g.createLinearGradient(x, y, x, y + h); tg.addColorStop(0, body); tg.addColorStop(1, rgb(mix([255, 255, 255], [200, 190, 230], 0.5)));
  g.fillStyle = 'rgba(90,30,134,0.16)'; rr(x + 10 * k, y + 14 * k, w - 20 * k, h, 60 * k); g.fill();
  g.fillStyle = tg; rr(x, y, w, h, 60 * k); g.fill(); g.lineWidth = Math.max(3, 8 * k); g.strokeStyle = trim; g.stroke();
  if (skin === 5) { const gr = g.createLinearGradient(x, y, x + w, y); COLORS.forEach((c, i) => gr.addColorStop(i / 4, rgb(c))); g.strokeStyle = gr; g.stroke(); }
  const wx = x + 22 * k, wy = y + 40 * k, ww = w - 44 * k, wh = h - 62 * k;
  g.save(); rr(wx, wy, ww, wh, 42 * k); g.clip();
  g.fillStyle = rgb(water); g.beginPath(); g.moveTo(wx, wy + wh);
  for (let i = 0; i <= 24; i++) g.lineTo(wx + ww * i / 24, wy + (7 + Math.sin(S.t * 2.4 + i * 0.9) * 5) * k);
  g.lineTo(wx + ww, wy + wh); g.fill();
  g.fillStyle = rgb(mix(water, [255, 255, 255], 0.35)); g.beginPath(); g.moveTo(wx, wy + wh * 0.5);
  for (let i = 0; i <= 24; i++) g.lineTo(wx + ww * i / 24, wy + wh * 0.5 + Math.sin(S.t * 1.7 + i * 0.7) * 6 * k);
  g.lineTo(wx + ww, wy + wh); g.lineTo(wx, wy + wh); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 6 + foam * 22; i++) { g.beginPath(); g.arc(wx + ((i * 97) % 100) / 100 * ww, wy + (8 + Math.sin(S.t * 2.4 + i) * 4) * k, (8 + (i % 4) * 4 + foam * 6) * k, 0, TAU); g.fill(); }
  g.restore();
}
/** Everything below the play area: the choice row and, under it, either the action button or the gesture coach. */
function drawControls() {
  // A slim painted tray behind the choice row only, so the counter and its props stay visible under the button; steps without a row have no tray.
  const tray = S.step === 1 || (S.step === 3 && !S.ok) || S.step === 4;
  if (tray) {
    const T0 = LANE.row - 84, th = 168, skin = skinFor('ui_tray', '', 696, th, 0.62);
    g.fillStyle = 'rgba(90,30,134,0.16)'; rr(24, T0 + 12, 672, th, 60); g.fill();
    if (skin) g.drawImage(skin, 12, T0, 696, th); else { g.fillStyle = 'rgba(255,255,255,0.85)'; rr(20, T0, 680, th, 60); g.fill(); }
  }
  if (S.step === 1) choiceRow(COLORS.length, -1, 'color', (i, x) => {
    g.fillStyle = rgb(COLORS[i]); g.beginPath(); g.arc(x, LANE.row, 44, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(x - 15, LANE.row - 16, 12, 0, TAU); g.fill();
  });
  if (S.step === 3 && !S.ok) choiceRow(MOLDS, S.mold, 'mold', (i, x) => { shapePath(i, x, LANE.row + (i === 1 ? 4 : 0), 28); g.fillStyle = '#ff2d8a'; g.fill(fillRule(i)); });
  if (S.step === 4) choiceRow(TOPS.length, S.top, 'top', (i, x) => pic(TOPS[i].id, TOPS[i].e, x, LANE.row + 2, 60));
  if (S.ok && S.step === 1) button(T('next'), '#35d07f');
  else if (S.ok && S.step === 4) button(T('dropIt'), '#ff2d8a');
  else if (!S.ok && !helpTarget()) {
    const rowed = S.step === 1 || S.step === 3 || S.step === 4, kind = ['hold', 'tap', 'stir', 'tap', 'tap', S.ball.wet ? 'tap' : 'drag'][S.step];
    if (rowed) coach(kind, 250, LANE.btn - 62, 220, 124); else coach(kind, 250, 980, 220, 200); // a small gesture card, no empty panel
  }
}
const COIN_FLY = { start: 0.75, gap: 0.07, dur: 0.5 };
const coinFlyCount = () => S.earned && S.earned.coins > 0 ? Math.min(8, 3 + Math.floor(S.earned.coins / 10)) : 0;
function drawPrizeScreen() {
  const k = Math.min(1, S.reveal * 1.8), top = Math.max(...S.prizes.map(p => p.toy.r)), two = S.prizes.length > 1;
  const anyNew = S.prizes.some(p => p.isNew), dupes = S.prizes.filter(p => !p.isNew).length, gold = S.prizes[0].gold, tint = gold ? '#f08a00' : RARITY[top];
  // A full panel of its own: nothing from the bath scene shows through.
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fff8e0'); bg.addColorStop(1, '#ffe3f3'); g.fillStyle = bg; g.fillRect(-OX, -OY, CW, CH);
  softBubbles(cfg.prizeBubbles || 0);
  const L = revealLayout(); g.save(); g.translate(0, L.shift);
  g.save(); g.translate(360, 470); g.rotate(S.t * 0.6); g.fillStyle = tint; g.globalAlpha = 0.22 * k;
  for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(-40, -300); g.lineTo(40, -300); g.fill(); }
  g.restore();
  // A second, finer set of rays turning the other way, and a soft bloom in the prize's rarity colour.
  g.save(); g.translate(360, 470); g.rotate(-S.t * 0.35); g.fillStyle = '#fff'; g.globalAlpha = 0.35 * k;
  for (let i = 0; i < 18; i++) { g.rotate(TAU / 18); g.beginPath(); g.moveTo(0, 0); g.lineTo(-12, -340); g.lineTo(12, -340); g.fill(); }
  g.restore();
  bloom(360, 470, 330, hexRgb(tint), 0.45 * k * (0.85 + 0.15 * Math.sin(S.t * 3)));
  txt((gold ? T('gold') + ' · ' : '') + T('r' + top), 360, 215, 58, tint, '#fff', 14);
  if (skill() && S.marks.length) txt(starText(S.grade), 360, 282, 50, '#ffb800', '#5a1e86', 8, 300); // the craft grade of this bomb
  box('prize toys', 90, 300, 540, 340);
  const size = (two ? 200 : 280) * Math.max(0.01, backOut(k));
  const leap = (1 - backOut(k)) * 300, halo = g.createRadialGradient(360, 470, 20, 360, 470, 260);
  halo.addColorStop(0, 'rgba(255,255,255,0.95)'); halo.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = halo; g.fillRect(60, 200, 600, 540);
  // Soft bounce as the toy lands: a damped squash and stretch on top of the tap poke.
  const land = Math.max(0, S.reveal - 0.5), sq = Math.sin(land * 16) * Math.exp(-land * 5) * 0.12;
  S.prizes.forEach((p, i) => pic(p.toy.id, p.toy.e, 360 + (two ? (i ? 140 : -140) : 0), 470 + leap + Math.sin(S.t * 4 + i) * 8, size, { sx: 1 + S.poke * 0.25 + sq, sy: 1 - S.poke * 0.3 - sq, gold: p.gold }));
  // A ring of sparkles opens around the toy and keeps turning.
  const ring = 150 + 70 * backOut(Math.min(1, S.reveal * 1.5));
  for (let i = 0; i < 10; i++) { const a = S.t * 0.9 + i * TAU / 10; emo('✨', 360 + Math.cos(a) * ring * (two ? 1.5 : 1), 470 + Math.sin(a) * ring * 0.8, 26 + 8 * Math.sin(S.t * 5 + i), 0); }
  drawParticles();
  g.globalAlpha = 1;
  if (S.reveal > 0.5) {
    // A duplicate is never a loss: it pays a star toward a golden bomb.
    txt(two ? T('doubleToy') : anyNew ? T('newToy') : plus(1) + ' ⭐', 360, 700, 64, anyNew || two ? '#ff2d8a' : '#ff9d00');
    const chips = [{ t: `${albumDone() ? '👑 ' + save.gold.length : '🎁 ' + save.owned.length}/${TOYS.length}`, l: 'lToys', hot: anyNew }, { t: `📖 ${save.recipes.length}/${MOLDS * COLORS.length}`, l: 'lRecipes', hot: S.earned.newRecipe }, { t: plus(S.earned.coins), l: 'lCoins' /* the plus reads first in right-to-left too */, coin: true, hot: true }];
    if (save.stars || dupes) chips.push({ t: `⭐ ${save.stars}/${cfg.starsForGolden}`, l: 'lStars', hot: dupes > 0 });
    if (S.earned.daily) chips.push({ t: `🔥 ${S.earned.streak}`, l: 'lStreak', hot: true });
    const gap = 12, cw = Math.min(152, (680 - gap * (chips.length - 1)) / chips.length), x0 = 360 - (chips.length * cw + (chips.length - 1) * gap) / 2;
    const ci = chips.findIndex(c => c.coin), cx = hx(x0 + ci * (cw + gap), cw) + 34, cy = L.chipsY + 38, ft = S.reveal - COIN_FLY.start - COIN_FLY.dur, pulse = ft >= 0 && ft < coinFlyCount() * COIN_FLY.gap + 0.15 ? 1 - (ft % COIN_FLY.gap) / COIN_FLY.gap : 0;
    chips.forEach((c, i) => {
      const x = hx(x0 + i * (cw + gap), cw);
      group('chip ' + c.t, x, L.chipsY, cw, CHIP_H, () => {
        pill(x, L.chipsY, cw, CHIP_H, c.hot ? '#ffb800' : '#cfc4dc', c.hot ? '#fff7d6' : '#fff');
        if (c.coin) { if (S.coinsIn) bloom(x + 34, L.chipsY + 38, 60, [255, 210, 80], 0.5 * pulse); coin(x + 34, L.chipsY + 38, 20 * (1 + 0.2 * pulse)); txt(c.t, x + 34 + (cw - 34) / 2 + 6, L.chipsY + 40, 32, '#c97a00', null, 12, cw - 66); } else txt(c.t, x + cw / 2, L.chipsY + 40, 30, '#5a1e86', null, 12, cw - 24);
        txt(T(c.l), x + cw / 2, L.chipsY + 76, 22, '#7a4fa0', null, 6, cw - 16); // the chip's word, 8 px inside each edge
      });
    });
    for (let i = 0, n = coinFlyCount(); i < n; i++) {
      const q = (S.reveal - COIN_FLY.start - i * COIN_FLY.gap) / COIN_FLY.dur;
      if (q <= 0 || q >= 1) continue;
      // The path leaves from the toy's side nearest the chip and swings wide around the headline, so no coin crosses the words.
      const side = cx > 360 ? 1 : -1, e = q * q * (3 - 2 * q), sx = 360 + side * (130 + (i % 3) * 14), sy = 520 + (i % 3) * 16, mx2 = 360 + side * 330, my2 = 710;
      const px = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * mx2 + e * e * cx, py = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * my2 + e * e * cy;
      coin(px, py, 22 - 6 * e);
    }
    if (S.note) {
      // One labelled pill straight under the stats: the gift to open, what it unlocked, or a short note.
      const y = L.noteY, cy = y + 40;
      if (S.gift) group('gift', 140, y, 440, 80, () => {
        pill(140, y, 440, 80, '#ff2d8a', '#fff0f7'); emo('🎁', mx(196), cy + 2, 58, Math.sin(S.t * 9) * 0.08);
        txt(T('openGift'), mx(384), cy + 2, 36, '#ff2d8a', null, 12, 240);
        emo('👆', mx(550), cy + 30 + Math.sin(S.t * 6) * 6, 44);
      });
      else if (S.unlock) group('unlock', 140, y, 440, 80, () => {
        pill(140, y, 440, 80, '#22b455', '#effff4'); emo('🔓', mx(184), cy + 2, 40); rewardIcon(S.unlock, mx(244), cy, 26);
        const k = S.unlock.kind, label = k === 'coins' ? plus(cfg.giftCoins) : T({ mold: 'uMold', top: 'uTop', color: 'uColor' }[k] || 'uPerk');
        txt(label, mx(412), cy + 2, 32, '#178a40', null, 12, 300);
      });
      else txt(S.note, 360, cy + 2, 44, '#22b455', '#fff', 14, 640);
    }
    drawOrder(L.orderY);
  }
  g.restore();
  if (againReady()) {
    buttonAt(T('again'), '#35d07f', mx(REVEAL_AGAIN_X), LANE.btn, 380, 130);
    buttonAt('📤 ' + T('shareAction'), '#27a8ff', mx(REVEAL_SHARE_X), LANE.btn, 200, 130);
    // Point at the next bomb once the player has had a moment to admire the toy (at once on the very first toy).
    const wait = save.made <= 1 ? 0.4 : cfg.againNudge || 2.5;
    if (S.reveal > (S.giftAt || 0) + (cfg.giftButtonDelay || 0) + wait && S.reveal > cfg.revealButtonDelay + wait && S.idle > wait) ghostHand('tap', mx(REVEAL_AGAIN_X + 120), LANE.btn + 80, 80); // under the label, never on it
  }
  if (S.reveal < 0.4) { g.fillStyle = `rgba(255,255,255,${1 - S.reveal / 0.4})`; g.fillRect(-OX, -OY, CW, CH); } // the flash the toy bursts out of
}
/** The book: a full screen with two tabs (toy album, recipe book), the language button and a close button. */
function drawBook() {
  g.fillStyle = '#efe6ff'; g.fillRect(-OX, -OY, CW, CH);
  ['🎁', '📖', '🛁', '🪴', '⏱️'].forEach((e, i) => {
    const on = S.book === TABS[i], w = 132, x = hx(6 + i * 142, w); // hx mirrors the whole tab box in right-to-left languages
    group('tab ' + i, x, 30, w, 100, () => { pill(x, 30, w, 100, on ? '#ff2d8a' : '#cfc4dc', on ? '#fff' : '#f7f2ff'); emo(e, x + w / 2, 82, 54); });
  });
  if (S.book === 'toys') {
    txt(`${T('myToys')} ${save.owned.length}/${TOYS.length}`, 360, 205, 52, '#5a1e86', null, 12, 600);
    group('toy grid', 60, 262, 600, 586, () => TOYS.forEach((t, i) => {
      const x = mx(135 + (i % 4) * 150), y = 330 + (i / 4 | 0) * 150, has = save.owned.includes(t.e), gold = save.gold.includes(t.e);
      g.fillStyle = gold ? '#ffe680' : has ? '#fff3c4' : '#fff'; rr(x - 64, y - 64, 128, 128, 26); g.fill();
      g.lineWidth = gold ? 10 : 6; g.strokeStyle = gold ? '#ffb800' : has ? RARITY[t.r] : '#cfc4dc'; g.stroke();
      if (has) pic(t.id, t.e, x, y + 4, 90, { gold }); else txt('?', x, y + 4, 64, '#b9aacb', null);
    }));
    txt(albumDone() ? `👑 ${T('gold')} ${save.gold.length}/${TOYS.length}` : `⭐ ${save.stars}/${cfg.starsForGolden} = ${T('goldenBomb')}`, 360, 900, 38, '#ff9d00', null, 12, 600);
    if (board && board.length) {
      txt(T('top'), 360, 958, 32, '#5a1e86', null, 12, 600);
      board.forEach((e, i) => txt(`${i + 1}. ${String(e.username).slice(0, 14)}  ${e.score}`, 360, 1000 + i * 38, 28, '#7a3cff', null, 12, 600));
    }
  } else if (S.book === 'decor') {
    group('decor coins', 240, 164, 240, 84, () => { pill(240, 164, 240, 84); coin(mx(296), 206, 26); txt(String(save.coins), mx(390), 208, 40, '#5a1e86', null, 12, 130); });
    DECOR.forEach((d, i) => {
      const x = mx(200 + (i % 2) * 320) - 140, y = 290 + (i / 2 | 0) * 260, own = (save.decor || []).includes(i), price = cfg.decorPrices[i], can = save.coins >= price;
      group('decor ' + i, x, y, 280, 240, () => {
        g.fillStyle = own ? '#fff7d6' : '#fff'; rr(x, y, 280, 240, 34); g.fill(); g.lineWidth = own ? 9 : 6; g.strokeStyle = own ? '#ffb800' : '#cfc4dc'; g.stroke();
        emo(d.e, x + 140, y + 84, 96);
        // What it pays every bomb, in the card's top corner.
        g.fillStyle = '#effff4'; rr(x + 14, y + 14, 92, 44, 22); g.fill(); g.lineWidth = 4; g.strokeStyle = '#22b455'; g.stroke();
        txt(plus(cfg.decorCoins), x + 46, y + 37, 26, '#22b455', null, 12, 50); coin(x + 84, y + 36, 13);
        if (own) { g.fillStyle = '#22b455'; g.beginPath(); g.arc(x + 140, y + 182, 34, 0, TAU); g.fill(); txt('✓', x + 140, y + 184, 44, '#fff', null); }
        else { pill(x + 50, y + 146, 180, 72, can ? '#ffb800' : '#cfc4dc', can ? '#fff7d6' : '#f3eff7'); coin(x + 92, y + 182, 22); txt(String(price), x + 162, y + 184, 36, can ? '#c97a00' : '#a79bb5', null, 12, 96); }
      });
    });
    txt(`🌟 ${spaScore(save.earned, save.owned.length + save.gold.length)}`, 360, 880, 44, '#7a3cff', null, 12, 600);
  } else if (S.book === 'shop') {
    group('shop coins', 240, 164, 240, 84, () => { pill(240, 164, 240, 84); coin(mx(296), 206, 26); txt(String(save.coins), mx(390), 208, 40, '#5a1e86', null, 12, 130); });
    SKINS.forEach((sk, i) => {
      const x = mx(200 + (i % 2) * 320) - 140, y = 290 + (i / 2 | 0) * 260, own = save.skins.includes(i), on = save.skin === i, price = cfg.skinPrices[i];
      group('skin ' + i, x, y, 280, 240, () => {
        g.fillStyle = on ? '#fff7d6' : '#fff'; rr(x, y, 280, 240, 34); g.fill(); g.lineWidth = on ? 9 : 6; g.strokeStyle = on ? '#ffb800' : '#cfc4dc'; g.stroke();
        tub(x + 40, y + 28, 200, 96, i, [110, 215, 255]);
        if (on) { g.fillStyle = '#22b455'; g.beginPath(); g.arc(x + 140, y + 182, 34, 0, TAU); g.fill(); txt('✓', x + 140, y + 184, 44, '#fff', null); }
        else if (own) { g.lineWidth = 7; g.strokeStyle = '#cfc4dc'; g.beginPath(); g.arc(x + 140, y + 182, 30, 0, TAU); g.stroke(); }
        else { pill(x + 50, y + 146, 180, 72, save.coins >= price ? '#ffb800' : '#cfc4dc', save.coins >= price ? '#fff7d6' : '#f3eff7'); coin(x + 92, y + 182, 22); txt(String(price), x + 162, y + 184, 36, save.coins >= price ? '#c97a00' : '#a79bb5', null, 12, 96); }
      });
    });
  } else if (S.book === 'recipes') {
    txt(`${T('recipes')} ${save.recipes.length}/${MOLDS * COLORS.length}`, 360, 205, 52, '#5a1e86', null, 12, 600);
    // Rows are molds, columns are colors; a made recipe shows its bomb, a locked row or column shows a padlock.
    group('recipe grid', 54, 264, 612, 632, () => {
      for (let m = 0; m < MOLDS; m++) for (let c = 0; c < COLORS.length; c++) {
        const x = mx(120 + c * 120), y = 330 + m * 125, made = save.recipes.includes(recipeKey(m, c)), shut = !isOpen('mold', m) || !isOpen('color', c);
        g.fillStyle = made ? '#fff7d6' : '#fff'; rr(x - 52, y - 52, 104, 104, 22); g.fill(); g.lineWidth = 5; g.strokeStyle = made ? '#ffb800' : '#cfc4dc'; g.stroke();
        if (made) recipeIcon(m, c, x, y, 30); else if (shut) emo('🔒', x, y + 2, 40); else txt('?', x, y + 3, 52, '#b9aacb', null);
      }
    });
    group('recipe coins', 250, 930, 220, 76, () => { pill(250, 930, 220, 76, '#ffb800', '#fff7d6'); txt('📖 +' + cfg.recipeCoins, mx(330), 970, 34, '#c97a00', null, 12, 120); coin(mx(430), 968, 22); });
  } else {
    txt(T('rushMode'), 360, 205, 54, '#5a1e86', null, 12, 620);
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(360, 440, 142, 0, TAU); g.fill();
    g.lineWidth = 16; g.strokeStyle = '#ff8fc4'; g.beginPath(); g.arc(360, 440, 124, -Math.PI / 2, Math.PI * 1.5); g.stroke();
    emo('⏱️', 360, 400, 92); txt(cfg.rushSeconds + 's', 360, 490, 56, '#7a3cff', null, 12, 220);
    pill(130, 630, 460, 108, '#ffb800', '#fff7d6'); emo('🏆', 215, 684, 52); txt(`${T('rushBest')}  ${save.bestRush || 0}`, 405, 685, 42, '#7a3cff', null, 12, 300);
    txt(T('rushDesc'), 360, 805, 34, '#5a1e86', null, 8, 600);
    buttonAt(T('startRush'), '#35d07f', 360, 960, 440, 130);
  }
  // Language is detected from the device; this button steps through the others. The round button closes the book.
  group('language', hx(40, 420), 1140, 420, 96, () => { const x = hx(40, 420); pill(x, 1140, 420, 96, '#27a8ff', '#eef7ff'); txt('🌐 ' + T('name'), x + 210, 1190, 42, '#1877c9', null, 12, 360); });
  group('close', mx(625) - 52, 1136, 104, 104, () => { g.fillStyle = '#ff2d8a'; g.beginPath(); g.arc(mx(625), 1188, 52, 0, TAU); g.fill(); txt('✕', mx(625), 1190, 56, '#fff', null); });
}
function drawTransformedScene() {
  const l = sceneLayout();
  const enter = mode === 'play' ? (1 - backOut(S.enter)) * (rtl() ? -W : W) : 0;
  g.save(); g.translate(rnd(-1, 1) * S.shake + enter, rnd(-1, 1) * S.shake);
  g.translate(360 + l.x, 660 + l.y); g.scale(l.scale, l.scale); g.translate(-360, -660);
  drawScene(); drawParticles(); g.globalAlpha = 1; g.restore();
}
function draw() {
  BOXES.length = 0;
  g.direction = rtl() ? 'rtl' : 'ltr';
  if (S.rush && S.rush.ended) { drawRushResult(); return debugOut(); }
  if (S.book) { drawBook(); return debugOut(); }
  if (S.prizes) { drawPrizeScreen(); return debugOut(); }
  // Fallback in the bathroom's own colours, so the backdrop never flashes a different scene before the art lands.
  if (!ready('bg_bathroom')) {
    const bg = g.createLinearGradient(0, -OY, 0, CH - OY);
    for (const [at, c] of cfg.bgFallback || [[0, '#dbbab9'], [1, '#e4a46f']]) bg.addColorStop(at, c);
    g.fillStyle = bg; g.fillRect(-OX, -OY, CW, CH);
  }
  // The bathroom covers the whole screen (full bleed), its counter on the screen's bottom edge.
  if (ready('bg_bathroom')) {
    const im = IMG.bg_bathroom, k = Math.max(CW / im.naturalWidth, CH / im.naturalHeight), bw = im.naturalWidth * k, bh = im.naturalHeight * k, bx = -OX + (CW - bw) / 2, by = -OY + CH - bh;
    g.drawImage(backdrop(im, bx, by, bw, bh), -OX, -OY);
    drawRoomLight(bx, by, bw, bh);
  }
  drawDecor();
  if (mode !== 'edit') drawControls();
  drawTransformedScene();
  if (mode === 'edit') { drawEditorTools(); return debugOut(); }
  drawHud();
  txt(T(S.pop ? 'pop' : 's' + S.step), 360, LANE.say, 54);
  drawOrder(LANE.order);
  for (const f of S.F) {
    const k = Math.min(1, (1.3 - f.life) * 6);
    g.save(); g.globalAlpha = Math.min(1, f.life * 3); g.translate(360, LANE.toast); g.scale(backOut(k), backOut(k));
    grouped++; txt(f.txt, 0, 0, 56, f.c, '#fff', 14, 600); grouped--; g.restore();
    g.font = '900 56px "Trebuchet MS", "Arial Rounded MT Bold", Arial, sans-serif';
    const wide = Math.min(600, g.measureText(f.txt).width); box('toast', 360 - wide / 2, LANE.toast - 32, wide, 64);
  }
  drawHelp();
  if (guiding()) group('skip', hx(552, SKIP.w), SKIP.y, SKIP.w, SKIP.h, () => { const x = hx(552, SKIP.w); pill(x, SKIP.y, SKIP.w, SKIP.h, '#5a1e86', '#fff'); txt(T('skip') + ' ⏭', x + SKIP.w / 2, SKIP.y + 44, 30, '#5a1e86', null, 8, SKIP.w - 24); });
  debugOut();
}
function debugOut() {
  if (!DEBUG) return;
  window.__boxes = BOXES.slice();
  Object.assign(cv.dataset, { step: S.step, toy: S.prizes ? S.prizes.map(p => p.toy.n).join('+') : '', made: save.made, muted: save.muted ? 1 : 0, prog: S.prog.toFixed(3), lang, rtl: rtl() ? 1 : 0, quality, coins: save.coins, ox: OX, oy: OY, cw: CW, ch: CH });
}
/** Size the canvas to the screen's shape (never stretched) and centre the 9:16 play area in it. */
function fit() {
  const vw = cv.clientWidth || W, vh = cv.clientHeight || H, key = vw + 'x' + vh;
  if (key === fitKey) return; fitKey = key;
  const a = vw / vh;
  if (a < W / H) { CW = W; CH = Math.min(Math.round(W / a), H * 2); } else { CH = H; CW = Math.min(Math.round(H * a), W * 3); }
  OX = (CW - W) / 2; OY = (CH - H) / 2;
  if (cv.width !== CW) cv.width = CW;
  if (cv.height !== CH) cv.height = CH;
}
function frame(now) {
  const dt = Math.max(0, Math.min((now - last) / 1000, 0.11)); last = now;
  // Auto-detect a slow device: under 40 FPS for cfg.lowFpsSeconds halves particles.
  // shortcut: quality never climbs back in a session; add a recovery timer if a brief stall proves too costly.
  slow = dt > 1 / 40 ? slow + dt : Math.max(0, slow - dt);
  if (slow > cfg.lowFpsSeconds) quality = 0.5;
  if (mode === 'play') update(dt); else S.t += dt; // edit mode: a live picture, no gameplay
  fit(); g.setTransform(1, 0, 0, 1, OX, OY);
  draw();
  raf = requestAnimationFrame(frame);
}
/** Cache every image that asset_map.json provides. Missing ones fall back to emoji. */
function loadImages(ids = IMAGE_IDS) {
  for (const id of ids) { const a = lib.getAsset(id); if (a && !IMG[id]) { IMG[id] = new Image(); IMG[id].src = a.url; } }
}

/** Entry point. The host calls this on start and on every reload. */
function run(m) {
  mode = m; cfg = window.gameConfig;
  cv = document.getElementById('game') || document.body.appendChild(Object.assign(document.createElement('canvas'), { id: 'game' }));
  cv.style.touchAction = 'none'; fitKey = ''; fit();
  g = cv.getContext('2d');
  const slider = (key, min, max, step) => ({ key, type: 'slider', min, max, step });
  lib.showGameParameters({
    name: 'Bath Bomb Settings',
    params: {
      'Pour time (s)': slider('pourSeconds', 1, 6, 0.5), 'Color drops needed': slider('dropsNeeded', 1, 6, 1),
      'Stir turns': slider('mixTurns', 1, 8, 1), 'Press taps': slider('pressTaps', 2, 12, 1),
      'Toppings needed': slider('toppingsNeeded', 1, 15, 1), 'Toppings for max luck': slider('luckToppings', 5, 40, 1),
      'Fizz time (s)': slider('fizzSeconds', 1, 8, 0.5), 'Golden bomb chance': slider('goldenChance', 0, 1, 0.01),
      'Double toy chance': slider('twinChance', 0, 1, 0.01), 'Stars for a golden bomb': slider('starsForGolden', 1, 10, 1),
      'Duplicates before a sure new toy': slider('pityDupes', 1, 10, 1), 'Coins per bomb': slider('coinsPerBomb', 0, 50, 5),
      'Coins for a filled order': slider('orderCoins', 0, 100, 5), 'Coins for a new recipe': slider('recipeCoins', 0, 50, 5),
      'Bubble round every N bombs': slider('bubbleEvery', 1, 10, 1), 'Bubble round length (s)': slider('bubbleSeconds', 3, 20, 1), 'Coins per bubble': slider('bubbleCoins', 1, 10, 1),
      'Press ring speed (s)': slider('pressPeriod', 0.5, 2, 0.1), 'Pour line tolerance': slider('pourZone', 0.7, 0.98, 0.01),
      'VIP every N bombs': slider('vipEvery', 2, 10, 1), 'Daily streak coins per day': slider('dailyCoins', 0, 50, 5), 'Coins per decor per bomb': slider('decorCoins', 0, 10, 1), 'Rush challenge seconds': slider('rushSeconds', 30, 120, 5),
    },
  });
  lang = save.lang || detectLang();
  loadImages(FIRST_IMAGE_IDS);
  if (mode === 'edit' && !cfg.editorLayout) { cfg.editorLayout = { x: 0, y: 0, scale: 1 }; window.gameConfig.editorLayout = { ...cfg.editorLayout }; }
  cancelAnimationFrame(raf); newBomb();
  if (mode === 'edit') editorPreview(0);
  bindInput();
  if (mode === 'play') {
    initAudio();
    lib.getUserGameState().then(r => {
      if (!(r && r.state && Array.isArray(r.state.owned))) return;
      save = mergeSave(save, r.state); setMuted(save.muted); lang = save.lang || detectLang();
      if (!touched) newBomb(); // pick up what this player has already unlocked
    }).catch(() => {});
  }
  // Hold the first frame until the bathroom art is decoded (at most cfg.bgWaitMs); the page CSS shows matching colours meanwhile.
  const tok = ++runTok, go = () => { if (tok !== runTok) return; runTok++; cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); setTimeout(() => loadImages(), 0); };
  const bgIm = IMG.bg_bathroom;
  if (bgIm && !ready('bg_bathroom')) { (bgIm.decode ? bgIm.decode() : Promise.reject()).then(go, go); setTimeout(go, cfg.bgWaitMs || 800); } else go();
}
window.run = run;

// Local preview outside Astrocade: open index.html?local to stub the host.
if (DEBUG) {
  const none = async () => ({});
  window.lib = { showGameParameters() {}, log() {}, getAsset: id => window.__assets[id], getUserGameState: none, saveUserGameState: none, addPlayerScoreToLeaderboard: none, getTopNEntriesFromLeaderboard: none, haptics: { play() {}, start() {}, stop() {} } };
  window.__game = { pickToy, drawPrize, mergeSave, newBomb, newOrder, nextReward, rewardAt, bombsUntil, detectLang, toast, T, openBook, shopTap, helpTarget, setLang(l) { lang = save.lang = l; }, get S() { return S; }, get save() { return save; }, set save(v) { save = v; } };
  const q = new URLSearchParams(location.search);
  Promise.all(['game_config.json', 'asset_map.json'].map(f => fetch(f).then(r => r.json()))).then(([c, assets]) => {
    window.__assets = q.has('noassets') ? {} : assets;
    window.gameConfig = { ...c, ...JSON.parse(q.get('cfg') || '{}') };
    run(q.get('mode') || 'play');
  });
}
