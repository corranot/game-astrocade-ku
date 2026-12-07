// App shell: screens (title, game), input, main loop, save and load.
import { WORLD_W, WORLD_H } from './geometry.js';
import { LEVELS, isNovel, potsToBlame, snowWorldUnlocked } from './levels.js';
import { createSim, threadMode, useMainThread } from './simthread.js';
import { sfx, unlock, prepare as prepareSound, setSound, setMusic, startMusic } from './audio.js';
import { frameTime } from './performance.js';
import * as R from './render.js';
import { FONT_NAME, FONT_DATA } from './font.js';
import * as FX from './fx.js';
import { lowQuality } from './performance.js';

const WORDS = {
  en: { play: 'TAP TO PLAY', next: 'NEXT', level: 'LEVEL', win: 'BLOOM!', garden: 'GARDEN', wow: 'WOW!', fresh: 'NEW!', snowGarden: 'SNOW GARDEN', snowLocked: 'SNOW GARDEN LOCKED', snowParty: 'SNOW PARTY!', share: 'SHARE', shareTitle: 'MY GARDEN', starTotal: 'STARS', sharePrompt: 'LOOK AT MY GARDEN!' },
  id: { play: 'KETUK UNTUK MAIN', next: 'LANJUT', level: 'LEVEL', win: 'MEKAR!', garden: 'TAMAN', wow: 'WAH!', fresh: 'BARU!', snowGarden: 'TAMAN SALJU', snowLocked: 'TAMAN SALJU TERKUNCI', snowParty: 'PESTA SALJU!', share: 'BAGIKAN', shareTitle: 'TAMAN SAYA', starTotal: 'BINTANG', sharePrompt: 'LIHAT TAMAN SAYA!' },
  es: { play: 'TOCA PARA JUGAR', next: 'SIGUIENTE', level: 'NIVEL', win: '¡FLORECE!', garden: 'JARDÍN', wow: '¡GUAU!', fresh: '¡NUEVO!', snowGarden: 'JARDÍN NEVADO', snowLocked: 'JARDÍN NEVADO CERRADO', snowParty: '¡FIESTA DE NIEVE!', share: 'COMPARTIR', shareTitle: 'MI JARDÍN', starTotal: 'ESTRELLAS', sharePrompt: '¡MIRA MI JARDÍN!' },
  pt: { play: 'TOQUE PARA JOGAR', next: 'PRÓXIMO', level: 'NÍVEL', win: 'FLORIU!', garden: 'JARDIM', wow: 'UAU!', fresh: 'NOVO!', snowGarden: 'JARDIM DE NEVE', snowLocked: 'JARDIM DE NEVE FECHADO', snowParty: 'FESTA DE NEVE!', share: 'COMPARTILHAR', shareTitle: 'MEU JARDIM', starTotal: 'ESTRELAS', sharePrompt: 'VEJA MEU JARDIM!' },
  fr: { play: 'ON JOUE!', next: 'SUIVANT', level: 'NIVEAU', win: 'FLEURI!', garden: 'JARDIN', wow: 'WAOUH!', fresh: 'NOUVEAU', snowGarden: 'JARDIN ENNEIGÉ', snowLocked: 'JARDIN ENNEIGÉ FERMÉ', snowParty: 'FÊTE DE NEIGE!', share: 'PARTAGER', shareTitle: 'MON JARDIN', starTotal: 'ÉTOILES', sharePrompt: 'VOIS MON JARDIN!' },
  ar: { play: 'اضغط للعب', next: 'التالي', level: 'المستوى', win: 'أزهرت!', garden: 'الحديقة', wow: 'رائع!', fresh: 'جديد!', snowGarden: 'حديقة الثلج', snowLocked: 'حديقة الثلج مقفلة', snowParty: 'حفلة الثلج!', share: 'مشاركة', shareTitle: 'حديقتي', starTotal: 'النجوم', sharePrompt: 'انظر إلى حديقتي!' }
};
const LANG = (navigator.language || 'en').slice(0, 2).toLowerCase();
const W = WORDS[LANG] || WORDS.en;
if (W === WORDS.ar) { try { document.documentElement.dir = 'rtl'; document.documentElement.lang = 'ar'; } catch (e) { } } // Arabic reads right to left; the play field is not mirrored
const STEP = 1 / 60, MAIN = { x: 330, y: 1150, w: 360, h: 130 }, KUBO = { x: 600, y: 1235 }, RESTART = { x: 640, y: 96, r: 60 }, GARDEN = { x: 630, y: 110, r: 80 };
const GOLD = [1, 0.9, 0.45];
const totalStars = () => S.progress.stars.reduce((a, b) => a + (b || 0), 0);
const cfg = () => window.gameConfig || {};
const S = { screen: 'boot', mode: 'play', t: 0, levelIdx: 0, levelT: 0, world: null, lvl: null, overlay: null, press: '', acc: 0,
  progress: { unlocked: 1, done: [], stars: [], snowUnlocked: false }, loaded: false, dirty: false, busy: false, freeze: 0, fade: 0, pulse: 0, bubbleT: 0, ended: false, fails: 0, retryT: 0, bonus: null, poke: -1, pokeT: 0, why: null, pick: -1, pickT: 0, punch: 0, gardenSnow: false, shareCanvas: null, shareNext: -1, sharePending: false, snowLandSeen: 0, snowMeltSeen: 0, snowSoundAt: -10 };
const snowUnlocked = () => snowWorldUnlocked(S.progress);
const availableLevels = () => Math.max(S.progress.unlocked, snowUnlocked() ? 41 : 1);
const ease = k => { k = Math.max(0, Math.min(1, k)); return 1 - (1 - k) ** 3; };
const PLAY = { x: 360, y: 1110, w: 440, h: 130 }, SHARE_BTN = { x: 205, y: 1150, w: 250, h: 102 }, SHARE_NEXT = { x: 520, y: 1150, w: 250, h: 102 };
const GX = i => 88 + (i % 5) * 136, GY = i => 330 + (i / 5 | 0) * 116, BX = i => 100 + i * 130;
const OFF = [0, 0], many = n => lowQuality() ? Math.ceil(n / 2) : n;
let canvas, last = 0, started = false;

const haptic = p => { try { window.lib?.haptics?.play?.(p); } catch (e) { } };

// Save rules: nothing is saved before the real save was read; a late read merges this session's gains.
function merge(st) {
  if (st && st.unlocked) {
    const done = Array.isArray(st.done) ? st.done.filter(i => Number.isInteger(i) && i >= 0 && i < LEVELS.length) : [];
    S.progress.done = [...new Set([...S.progress.done, ...done])].sort((a, b) => a - b);
    S.progress.unlocked = Math.min(LEVELS.length, Math.max(S.progress.unlocked, st.unlocked | 0, 1));
    if (Array.isArray(st.stars)) for (let i = 0; i < LEVELS.length; i++) S.progress.stars[i] = Math.max(S.progress.stars[i] || 0, Math.min(3, st.stars[i] | 0));
    S.progress.snowUnlocked = !!(S.progress.snowUnlocked || snowWorldUnlocked({ snowUnlocked: st.snowUnlocked, done, unlocked: st.unlocked }));
  }
  S.loaded = true; if (S.dirty) save();
}
function load(tryNo = 1) {
  let finished = false;
  const fail = () => { if (finished) return; finished = true; setTimeout(() => load(tryNo + 1), tryNo < 3 ? 500 : 30000); };
  const timer = setTimeout(fail, 11500);
  try {
    window.lib.getUserGameState().then(r => {
      if (finished) return; clearTimeout(timer);
      if (!r || r.error || r.success === false) return fail();
      finished = true; merge(r.state);
    }).catch(() => { clearTimeout(timer); fail(); });
  } catch (e) { clearTimeout(timer); fail(); }
}
function save() {
  if (!S.loaded) { S.dirty = true; return; }
  S.dirty = false;
  try {
    window.lib?.saveUserGameState?.({ unlocked: S.progress.unlocked, done: S.progress.done, stars: S.progress.stars.slice(0, LEVELS.length), last: S.levelIdx, snowUnlocked: snowUnlocked() });
    window.lib?.addPlayerScoreToLeaderboard?.(totalStars(), 10)?.catch?.(() => { });
  } catch (e) { }
}

// The texts a level shows, so that they are painted before the level starts.
const labelsOf = i => [[W.level + ' ' + (i + 1), 54]];
// The next level is built in small parts while the win panel or the rain party is on the screen.
function prepareNext() { const n = S.levelIdx + 1; if (n < LEVELS.length) R.prepareLevel(n, LEVELS[n], labelsOf(n)); }
function loadLevel(i) {
  const next = ((i % LEVELS.length) + LEVELS.length) % LEVELS.length; if (next !== S.levelIdx || !S.world) S.fails = 0;
  if (wantCanvas) { reboot(next); return; }
  S.levelIdx = next;
  S.lvl = LEVELS[S.levelIdx];
  S.world = createSim(S.lvl, { gravity: cfg().physics?.gravity }, () => loadLevel(S.levelIdx));
  S.label = W.level + ' ' + (S.levelIdx + 1); S.count = S.progress.done.length + '/' + LEVELS.length; S.snowLandSeen = 0; S.snowMeltSeen = 0; S.snowSoundAt = S.t - 10;
  R.setTheme(S.levelIdx); R.setLevel(S.lvl, S.levelIdx, labelsOf(S.levelIdx));
  S.overlay = null; S.levelT = 0; S.readyNext = false; S.screen = 'game'; S.fade = 1; S.freeze = 0; S.pulse = 0; S.ended = false; FX.clear();
}
// The win panel: stars for this level, a flower for the garden, and the save.
function finish() {
  const max = S.fails === 0 ? 3 : S.fails === 1 ? 2 : 1, gift = (S.levelIdx + 1) % 5 === 0;
  S.overlay = { t: 0, stars: 0, max, gift, saved: false, prepared: false };
  sfx.win(); sfx.yay(); if (S.levelIdx >= 40) sfx.snowBloom(); haptic('success');
  S.progress.stars[S.levelIdx] = Math.max(S.progress.stars[S.levelIdx] || 0, max);
  if (gift) for (let i = 0; i < 4; i++) FX.spawn(2, 120 + i * 160, 300, many(14), 520, 3.1, 1.57, 1.6);
  if (!S.progress.done.includes(S.levelIdx)) S.progress.done.push(S.levelIdx);
  S.progress.unlocked = Math.max(S.progress.unlocked, Math.min(LEVELS.length, S.levelIdx + 2));
  if (S.levelIdx === 39) S.progress.snowUnlocked = true;
  S.count = S.progress.done.length + '/' + LEVELS.length;
}

function startBonus() { prepareNext(); S.world = null; S.overlay = null; S.screen = 'bonus'; S.fade = 1; S.bonus = { grow: [0, 0, 0, 0, 0], bloom: [0, 0, 0, 0, 0], squash: [0, 0, 0, 0, 0], doneT: -1, t: 0 }; FX.clear(); }
function afterBonus() {
  S.shareNext = S.levelIdx + 1;
  S.shareCanvas = R.gardenShareCard(S.progress.done, S.progress.stars, { title: W.shareTitle, subtitle: 'PIN & BLOOM · ' + (S.levelIdx >= 40 ? W.snowGarden : W.garden), stars: W.starTotal });
  S.sharePending = false; S.screen = 'share'; S.fade = 1;
}
function continueAfterShare() {
  const next = S.shareNext; if (S.shareCanvas) R.forgetImage(S.shareCanvas); S.shareCanvas = null; S.shareNext = -1;
  if (next >= LEVELS.length) { S.gardenSnow = true; S.screen = 'garden'; S.fade = 1; return; }
  loadLevel(Math.max(0, next));
}
function shareGarden() {
  if (S.sharePending || !S.shareCanvas) return;
  S.sharePending = true;
  try {
    const result = window.lib?.share?.({ title: W.shareTitle, description: W.sharePrompt, text: W.sharePrompt });
    if (result && typeof result.then === 'function') result.catch(() => {}).finally(() => { S.sharePending = false; });
    else S.sharePending = false;
  } catch (_) { S.sharePending = false; }
}
function tapBonus(x, y) {
  const b = S.bonus; if (b.doneT >= 0) { if (b.doneT > 1 && inBox(MAIN, x, y)) { sfx.click(); haptic('tick'); afterBonus(); } return; }
  let i = Math.max(0, Math.min(4, Math.round((x - BX(0)) / 130))); if (b.grow[i] >= 1) { const k = b.grow.findIndex(v => v < 1); if (k >= 0 && Math.abs(x - BX(i)) > 40) i = k; }
  if (b.grow[i] >= 1) return;
  b.grow[i] = Math.min(1, b.grow[i] + 0.34); b.squash[i] = 1; sfx.drop(0.8 + b.grow[i] * 1.2); haptic('tap'); FX.spawn(1, BX(i), 420, many(10), 220, 0.9, 1.57, 0.9);
  if (b.grow[i] >= 1) { b.bloom[i] = 0.01; sfx.star(i); haptic('thud'); FX.spawn(2, BX(i), 900, many(12), 520, 2.6, -1.57, 1.2); }
  if (b.grow.every(v => v >= 1)) { b.doneT = 0; sfx.win(); sfx.yay(); haptic('success'); for (let k = 0; k < 5; k++) FX.spawn(2, BX(k), 300, many(10), 480, 3.1, 1.57, 1.6); }
}

function toWorld(e) { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * WORLD_W, (e.clientY - r.top) / r.height * WORLD_H]; }
const inBox = (b, x, y) => Math.abs(x - b.x) < b.w / 2 + 10 && Math.abs(y - b.y) < b.h / 2 + 16;
function onDown(e) {
  if (S.screen === 'boot' || boot.probe <= PROBE) return;
  unlock();
  const [x, y] = toWorld(e);
  startMusic();
  if (S.screen === 'bonus') { tapBonus(x, y); return; }
  if (S.screen === 'share') { if (inBox(SHARE_BTN, x, y)) S.press = 'share'; else if (inBox(SHARE_NEXT, x, y)) S.press = 'shareNext'; return; }
  if (S.screen === 'garden') { // tap a flower twice to replay; tap the header to switch gardens.
    if (Math.hypot(x - 80, y - 110) < 90) { sfx.click(); haptic('tick'); S.screen = 'title'; S.fade = 0.6; return; }
    if (x > 145 && x < 555 && y > 55 && y < 165) { if (snowUnlocked()) { S.gardenSnow = !S.gardenSnow; S.pick = -1; S.pickT = 0; sfx.click(); haptic('tick'); } return; }
    const base = S.gardenSnow ? 40 : 0, count = S.gardenSnow ? 20 : 40;
    for (let slot = 0; slot < count; slot++) { const i = base + slot, gx = GX(slot), gy = GY(slot);
      if (S.progress.done.includes(i) && Math.abs(x - gx) < 66 && Math.abs(y - (gy - 50)) < 62) {
        if (S.pick === i && S.pickT > 0) { sfx.click(); haptic('tick'); S.pick = -1; S.pickT = 0; loadLevel(i); return; }
        S.pick = i; S.pickT = 2.5; S.poke = i; S.pokeT = 0.6; sfx.star(i % 3); sfx.drop(1 + (i % 7) * 0.2); haptic('tap'); FX.spawn(0, gx, gy - 60, many(6), 260, 6.28, 0, 0.5); break;
      }
    }
    return;
  }
  if (S.screen === 'title') {
    sfx.click(); haptic('tick');
    if (Math.hypot(x - GARDEN.x, y - GARDEN.y) < GARDEN.r) { S.gardenSnow = false; S.screen = 'garden'; S.fade = 0.6; return; }
    const first = S.progress.done.length >= LEVELS.length ? 0 : Math.min(availableLevels() - 1, LEVELS.length - 1);
    loadLevel(first); return;
  }
  if (S.overlay) { if (S.overlay.t > 0.5 && inBox(MAIN, x, y)) S.press = 'main'; return; }
  if (Math.hypot(x - RESTART.x, y - RESTART.y) < RESTART.r) { S.press = 'restart'; return; }
  let best = -1, bd = 100; // a wide touch area for small fingers
  for (let i = 0; i < S.world.pins.length; i++) { const p = S.world.pins[i]; if (p.state !== 'in') continue; const d = Math.hypot(x - p.ring[0], y - p.ring[1]); if (d < bd) { bd = d; best = i; } }
  if (best >= 0 && S.world.pull(best)) {
    const p = S.world.pins[best]; sfx.pin(); haptic('tap'); FX.shake(0.35); S.punch = 1;
    FX.spawn(0, p.a[0], p.a[1], many(8), 320, 6.28, 0, 0.45); FX.spawn(0, p.b[0], p.b[1], many(6), 260, 6.28, 0, 0.4);
  }
}
function onUp() {
  const p = S.press; S.press = '';
  if (p === 'share') { shareGarden(); return; }
  if (p === 'shareNext') { sfx.click(); haptic('tick'); continueAfterShare(); return; }
  if (p === 'restart') { sfx.click(); haptic('tick'); loadLevel(S.levelIdx); }
  if (p === 'main' && S.overlay) {
    sfx.click(); haptic('tick');
    if (S.overlay.gift) startBonus(); // every fifth level: a rain party
    else if (S.levelIdx === LEVELS.length - 1) { S.world = null; S.overlay = null; S.gardenSnow = true; S.screen = 'garden'; S.fade = 1; }
    else loadLevel(S.levelIdx + 1);
  }
}

// The pin the hand points at: the next pin of the solution, while the pulls so far follow the solution.
function hintPin() {
  const w = S.world; if (!w || w.status !== 'playing' || (S.levelIdx !== 0 && S.levelIdx !== 40 && S.fails < 2)) return -1;
  const sol = S.lvl.solution, out = w.pins.filter(p => p.state === 'out').length;
  for (let k = 0; k < out; k++) if (w.pins[sol[k]]?.state !== 'out') return -1;
  return out < sol.length ? sol[out] : -1;
}

function update(dt) {
  S.t += dt; S.fade = Math.max(0, S.fade - dt * (S.screen === 'game' ? 2.2 : 4)); S.pulse = Math.max(0, S.pulse - dt * 4); S.pokeT = Math.max(0, S.pokeT - dt); S.pickT = Math.max(0, S.pickT - dt); S.punch = Math.max(0, S.punch - dt * 5);
  // Work is spread over frames: a frame with an event (a star, a sound, a win) does no building.
  if (S.busy) S.busy = false; else R.prepareStep();
  if (S.overlay) { const o = S.overlay; if (!o.saved && o.t > 0.18) { o.saved = true; save(); S.busy = true; } else if (!o.prepared && o.t > 0.26) { o.prepared = true; prepareNext(); } }
  else if (S.screen === 'game' && S.world && !S.readyNext && S.levelT > 0.8) { S.readyNext = true; prepareNext(); } // the next level is built while the player thinks
  if (S.screen === 'bonus' || S.screen === 'garden') FX.update(dt);
  if (S.screen === 'bonus') { const b = S.bonus; b.t += dt; if (b.doneT >= 0) b.doneT += dt; for (let i = 0; i < 5; i++) { b.squash[i] = Math.max(0, b.squash[i] - dt * 5); if (b.bloom[i] > 0) b.bloom[i] = Math.min(1, b.bloom[i] + dt * 1.8); } }
  const w = S.world; if (!w || S.screen !== 'game') return;
  FX.update(dt);
  if (S.freeze > 0) { S.freeze -= dt; return; } // a very short stop makes the win land
  S.levelT += dt; S.acc += (w.status === 'won' && w.endT < 0.6) || (w.status === 'lost' && w.endT < 0.5) ? dt * 0.45 : dt; // time slows for a moment when the water arrives
  const before = w.puffN, deliv = w.delivered;
  if (S.overlay && S.overlay.t > 0.8) S.acc = 0; // the win panel is up and the water is at rest: no more physics
  else if (S.levelIdx === 40 && w.pins.every(p => p.state === 'in')) S.acc = 0; // hold the one-pin snow-and-lava demo still until its hand-tap
  else { let n = 0; while (S.acc >= STEP) { n++; S.acc -= STEP; } w.step(Math.min(n, 6), STEP); } // one batch for the physics thread
  if (w.puffN > before) { sfx.hiss(); FX.shake(0.12); }
  if (S.levelIdx >= 40) {
    if (w.snowMelted > S.snowMeltSeen && S.t - S.snowSoundAt > 0.32) { sfx.snowMelt(); S.snowSoundAt = S.t; }
    if (w.snowLandings > S.snowLandSeen && S.t - S.snowSoundAt > 0.32) { sfx.snowCrunch(); S.snowSoundAt = S.t; }
    S.snowMeltSeen = w.snowMelted || 0; S.snowLandSeen = w.snowLandings || 0;
  }
  if (w.delivered > deliv) {
    S.pulse = 1;
    if (w.delivered % 4 === 0) { sfx.drop(1 + w.delivered / w.need); const pt = w.pots[Math.random() * w.pots.length | 0]; FX.spawn(1, (pt.x0 + pt.x1) / 2 + (Math.random() - 0.5) * 150, pt.y1 - 50, many(3), 300, 1.6, -1.57, 0.5); }
  }
  S.bubbleT -= dt;
  if (S.bubbleT <= 0 && w.moved > 2) { // bubbles rise inside moving water
    S.bubbleT = 0.09; const i = Math.random() * w.n | 0;
    if (w.alive[i] && w.type[i] === 0) FX.spawn(4, w.x[i], w.y[i], 1, 0, 0, 0, 0.7);
  }
  for (let k = 0; k < w.puffN * 4; k += 4) { w.puffs[k + 2] += dt; if (w.puffs[k + 2] > 0.6) { w.puffs.copyWithin(k, k + 4, w.puffN * 4); w.puffN--; k -= 4; } }
  if (w.status !== 'playing' && !S.ended) { // the moment the level ends
    S.ended = true;
    if (w.status === 'won') { S.freeze = 0.09; FX.shake(0.5); haptic('thud'); for (const pt of w.pots) { const px = (pt.x0 + pt.x1) / 2; FX.spawn(2, px, pt.y1 - 120, many(26), 620, 2.6, -1.57, 1.3); FX.spawn(0, px, pt.y1 - 120, many(8), 380, 6.28, 0, 0.5); } }
    else { // a funny miss: a puff, a wobble, and the level starts again by itself
      S.fails++; S.why = potsToBlame(w); S.retryT = cfg().retryDelay ?? 1.5; FX.shake(0.3); haptic('warning'); sfx.oops();
      for (const pt of w.pots) FX.spawn(3, (pt.x0 + pt.x1) / 2, pt.y1 - 60, many(8), 60, 6.28, 0, 1.1);
    }
  }
  if (w.status === 'won' && !S.overlay && w.endT > (cfg().winPanelDelay ?? 1.2)) { finish(); S.busy = true; }
  if (w.status === 'lost') { S.retryT -= dt; if (S.retryT <= 0) { loadLevel(S.levelIdx); return; } }
  if (S.overlay) { const o = S.overlay; o.t += dt; while (o.stars < o.max && o.t > 0.35 + o.stars * 0.28) { S.busy = true; sfx.star(o.stars); haptic('tick'); FX.spawn(0, 360 + (o.stars - 1) * 180, o.stars === 1 ? 520 : 560, many(8), 340, 6.28, 0, 0.5); o.stars++; } }
}

const BLACK = [0.09, 0.07, 0.05], CREAM = [1, 0.98, 0.92];
function draw() {
  R.begin();
  if (S.screen === 'boot') return;
  if (S.screen === 'warm') { // boot only: every flower kind at each size in use, and Kubo at each size and pose
    R.roundIcon(-200, -200, false, 'play'); for (const r of ['lava', 'mud', 'dry', 'stuck']) R.why(-300, -300, r, 1, 0); R.sponge({ x: -300, y: -300, w: 224, h: 72, absorbed: 0 }); R.sponge({ x: -300, y: -300, w: 224, h: 72, absorbed: 1 }); for (let k = 0; k <= 5; k++) R.ice({ x: -300, y: -300, w: 224, h: 48, absorbed: Math.round(k * 32 / 5), meltRequired: 32, melted: false });
    for (let v = 0; v < 7; v++) { R.plant({ x0: 0, x1: 200 + v * 80, y1: 700 }, 1, 1, 0, 0, v); R.codePlant(100 + v * 80, 1000, 1, 1, 0, v); R.bigFlower(100 + v * 80, 400, 92, 0, v); }
    for (const h of [260, 240, 230, 170, 112, 380, 360]) { let x = 60; for (const [m, pose] of [[0, ''], [0, 'point'], [0, 'wave'], [0, 'water'], [1, ''], [-1, '']]) { R.kubo(x, 1200, m, 0.3, h, pose); x += 110; } }
    return;
  }
  if (S.screen === 'title') {
    if (R.currentTheme() === 'snow') R.setTheme(0); // the winter scarf and flakes stay within Snow Garden
    R.camera(1.025 + Math.sin(S.t * 0.35) * 0.02, 360, 760); // the camera breathes
    R.background('home_bg');
    R.life(S.t, true); // the sun, clouds and butterflies stay behind the logo
    const drop = Math.max(0, 1 - S.t * 2.2), bounce = 1 + Math.sin(Math.min(1, S.t * 2.2) * 3.1416) * 0.12;
    R.text('PIN &', 360, 190 - drop * 260, 120, '#fff', undefined, 18, bounce);
    R.text('BLOOM', 360, 320 - drop * 320, 150, '#f6c12c', '#7a3d10', 20, bounce);
    R.dot(210, 700, 230, [1, 0.92, 0.5], 0.28 + Math.sin(S.t * 2) * 0.06, true);
    R.bigFlower(170, 960, 380, S.t, 0);
    R.kubo(520, 980, S.t % 6 < 2.2 ? 1 : 0, S.t, 380, S.t % 6 < 2.2 ? '' : 'wave');
    R.camera(1);
    R.button(PLAY, W.play, '#4dbb52', '#2f8a3a', false, 1 + Math.sin(S.t * 5) * 0.04);
    R.roundIcon(GARDEN.x, GARDEN.y, false, 'garden');
    if (S.progress.done.length) R.text(S.progress.done.length + '/' + LEVELS.length, GARDEN.x, GARDEN.y + 84, 40);
    if (S.fade > 0) R.dim(CREAM, S.fade * 0.9);
    return;
  }
  if (S.screen === 'garden') { // the original garden plus a separately switchable snowy flower row
    R.setTheme(S.gardenSnow ? 40 : 0); R.background(S.gardenSnow ? 'snow' : 'home_bg'); if (S.gardenSnow) R.life(S.t, false); else R.dim(BLACK, 0.35);
    if (S.gardenSnow) for (let row = 0; row < 4; row++) R.box(360, GY(row) - 20, 720, 112, 0, row % 2 ? [0.76, 0.9, 0.98] : [0.84, 0.94, 0.99], 0.38);
    R.panel(350, 110, S.gardenSnow ? 402 : 400, 110, S.gardenSnow ? '#78bde0' : '#4dbb52');
    const gardenDone = S.progress.done.filter(i => S.gardenSnow ? i >= 40 : i < 40).length;
    R.text((S.gardenSnow ? W.snowGarden : W.garden) + '  ' + gardenDone + '/' + (S.gardenSnow ? 20 : 40), 350, 92, 36);
    R.text(S.gardenSnow ? W.garden + ' ↑' : snowUnlocked() ? W.snowGarden + ' ↓' : W.snowLocked, 350, 136, 25, '#fff', undefined, 7);
    R.roundIcon(80, 110, false, 'back');
    const base = S.gardenSnow ? 40 : 0, count = S.gardenSnow ? 20 : 40;
    for (let slot = 0; slot < count; slot++) {
      const i = base + slot, x = GX(slot), y = GY(slot), have = S.warmAll || S.progress.done.includes(i), gold = (i + 1) % 5 === 0, hop = S.poke === i ? Math.abs(Math.sin(S.pokeT * 16)) * 26 * (S.pokeT / 0.6) : 0;
      R.dot(x, y + 4, 44, S.gardenSnow ? [0.62, 0.77, 0.82] : [0.36, 0.23, 0.13], 0.9, false);
      if (!have) { R.dot(x, y - 4, 9, S.gardenSnow ? [0.7, 0.84, 0.9] : [0.55, 0.4, 0.25], 0.9, false); continue; }
      if (gold) R.dot(x, y - 60, 70, GOLD, 0.35 + Math.sin(S.t * 3 + i) * 0.1, true);
      R.bigFlower(x, y - hop, 92 + (S.poke === i ? S.pokeT * 30 : 0), S.t, gold ? 0 : S.gardenSnow ? 6 : i % 6 + 1);
      for (let k = 0; k < (S.progress.stars[i] || 1); k++) R.dot(x - 16 + k * 16, y + 20, 6, GOLD, 1, false);
    }
    if (S.pickT > 0 && S.pick >= 0) { const slot = S.gardenSnow ? S.pick - 40 : S.pick, a = Math.min(1, S.pickT * 4, (2.5 - S.pickT) * 6); R.roundIcon(GX(slot), GY(slot) - 58, false, 'play', 0.78 * (0.9 + 0.1 * a + Math.sin(S.t * 6) * 0.03), a); }
    FX.draw(R); R.kubo(652, 176, S.pokeT > 0 ? 1 : 0, S.t, 112, S.pokeT > 0 ? '' : 'wave');
    if (S.fade > 0) R.dim(CREAM, S.fade * 0.9); return;
  }
  if (S.screen === 'share') {
    R.setTheme(S.levelIdx); R.background(R.currentTheme()); R.life(S.t, false);
    R.panel(360, 94, 520, 112, '#4a9be0'); R.text(W.shareTitle, 360, 86, 48); R.text(W.sharePrompt, 360, 127, 24, '#fff', undefined, 7);
    if (S.shareCanvas) R.image(S.shareCanvas, 360, 560, 510, 765);
    R.button(SHARE_BTN, W.share, '#4dbb52', '#2f8a3a', S.press === 'share', 1);
    R.button(SHARE_NEXT, W.next, '#4a9be0', '#286a9e', S.press === 'shareNext', 1);
    if (S.fade > 0) R.dim(CREAM, S.fade * 0.9); return;
  }
  if (S.screen === 'bonus') {
    const b = S.bonus; R.setTheme(S.levelIdx); R.background(R.currentTheme()); R.life(S.t, false);
    for (let i = 0; i < 5; i++) {
      R.dot(BX(i), 1004, 56, [0.36, 0.23, 0.13], 0.9, false);
      R.codePlant(BX(i), 1000, b.grow[i], b.bloom[i], S.t, S.levelIdx + i);
      R.rainCloud(BX(i), 330 + Math.sin(S.t * 2 + i) * 10, b.grow[i] >= 1, b.squash[i]);
    }
    const next = b.grow.findIndex(v => v < 1); if (next >= 0 && b.t > 0.5) R.hand(BX(next) - 10, 330, S.t);
    R.kubo(648, 1268, b.doneT >= 0 ? 1 : 0, S.t, 170, b.doneT >= 0 ? '' : 'point', [0, -1]);
    FX.draw(R);
    if (b.doneT >= 0) { const k = Math.min(1, b.doneT * 3), back = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; R.ribbon(360, 620, 640, S.levelIdx >= 40 ? W.snowParty : W.wow, back); if (b.doneT > 1) R.button(MAIN, W.next, '#4dbb52', '#2f8a3a', false, 1 + Math.sin(S.t * 5) * 0.02); }
    if (S.fade > 0) R.dim(CREAM, S.fade * 0.9);
    return;
  }
  const w = S.world, won = w.status === 'won', lost = w.status === 'lost';
  w.blend(S.overlay && S.overlay.t > 0.8 ? 1 : Math.min(1, S.acc / STEP)); // the positions between two physics steps
  const bloom = won ? Math.min(1, w.endT * 1.8) : 0, sadK = lost ? Math.min(1, w.endT * 2) : 0;
  const px = w.pots.length > 1 ? 360 : (w.pots[0].x0 + w.pots[0].x1) / 2;
  const camZ = 1 + 0.07 * (1 - ease(S.levelT * 1.6)) + S.punch * 0.018 + (won ? 0.08 * ease(w.endT / 1.1) : 0), camX = won ? px : 360, camY = won ? 860 : 640;
  R.camera(camZ, camX, camY); // a push at the start, a small punch on a pull, a push-in on the flower
  FX.shakeOffset(OFF); R.shake(OFF[0], OFF[1]);
  R.levelBack(); if (!(S.overlay && R.isCanvas())) R.life(S.t, false); R.liquid(w, S.t); R.levelFront();
  R.sponge(w.sponge);
  R.ice(w.ice);
  for (let k = 0; k < w.pots.length; k++) R.plant(w.pots[k], Math.min(1, w.got[k] / w.pots[k].need) + S.pulse * 0.25, bloom, sadK, S.t, S.levelIdx);
  for (let k = 0; k < w.puffN * 4; k += 4) { const a = w.puffs[k + 2] / 0.6, curl = Math.sin(a * 5 + k) * 7; R.dot(w.puffs[k] + curl, w.puffs[k + 1] - a * 48, 14 + a * 26, [1, 1, 1], (1 - a) * 0.76, false); }
  const hint = hintPin();
  for (let i = 0; i < w.pins.length; i++) R.pin(w.pins[i], i === hint ? (Math.sin(S.t * 6) + 1) / 2 : 0, cfg().pins?.pullSpeed ?? 1800, S.t);
  if (lost && S.why) for (const k of S.why) { const pt = w.pots[k]; R.why((pt.x0 + pt.x1) / 2, pt.y0 - 16, w.reason, (w.endT - 0.15) * 3.5, S.t); } // on top of the pins: why the sprout lost
  const two = w.pots.length > 1; if (!S.overlay) R.kubo(two ? 360 : KUBO.x, two ? 1250 : KUBO.y, won ? 1 : lost ? -1 : 0, S.t, two ? 230 : 260, !won && !lost && (hint >= 0 || S.levelT % 7 > 4.5) ? 'point' : '', hint >= 0 ? [-0.8, -0.6] : null);
  FX.draw(R); R.shake(0, 0); R.camera(1);
  const slide = Math.max(0, 1 - S.levelT * 4);
  R.panel(360, 96 - slide * 200, 330, 96, '#4a9be0'); R.text(S.label, 360, 98 - slide * 200, 54);
  R.roundIcon(RESTART.x, RESTART.y - slide * 200, S.press === 'restart');
  if (hint >= 0 && S.levelT > 0.4) R.hand(w.pins[hint].ring[0], w.pins[hint].ring[1], S.t);
  if (S.overlay) {
    const o = S.overlay, k = Math.min(1, o.t * 3), back = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
    R.dim(BLACK, 0.55 * k);
    R.camera(camZ, camX, camY); for (let i = 0; i < w.pots.length; i++) R.plant(w.pots[i], 1, 1, 0, S.t, S.levelIdx); R.camera(1); // the flowers stay bright over the dim layer, in the same camera
    const spout = R.kubo(626, KUBO.y, o.t < 1.4 ? 0 : 1, S.t, 240, o.t < 1.4 ? 'water' : ''); if (spout && o.t < 1.4 && Math.random() < 0.5) FX.spawn(1, spout[0], spout[1], 1, 160, 0.8, 2.2, 0.5);
    R.ribbon(360, 330, 640, o.gift ? W.wow : W.win, back);
    for (let i = 0; i < 3; i++) R.star(360 + (i - 1) * 180, i === 1 ? 520 : 560, 84, i < o.stars, o.t - (0.35 + i * 0.28));
    R.text(S.count, 360, 700, 46, o.gift ? '#f6c12c' : '#fff');
    FX.draw(R);
    if (o.t > 0.5) { const q = Math.min(1, (o.t - 0.5) * 5), bb = 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2; R.button(MAIN, W.next, '#4dbb52', '#2f8a3a', S.press === 'main', bb * (1 + Math.sin(S.t * 5) * 0.02));
      if (!o.gift && isNovel(S.levelIdx + 1)) R.text(W.fresh, MAIN.x - MAIN.w / 2 + 52, MAIN.y - MAIN.h / 2 - 4, 40, '#f6c12c', undefined, 10, bb * (1 + Math.sin(S.t * 8) * 0.06)); } // a teaser: the next level has something new
  }
  if (S.fade > 0) R.iris(1 - S.fade, px, 880); // the level opens from the sprout
}

// A device that is slow with WebGL gets the 2D canvas. The first choice is made in the boot, behind the loading screen.
// In a level, slow frames (under 42 fps for 2 s) only set a flag; the change happens when the next level opens, behind the iris.
let slowT = 0, wantCanvas = false;
function watchSpeed(dt) {
  if (R.backend() !== 'webgl2' || S.screen !== 'game') { slowT = 0; return; }
  slowT = frameTime(0, true) > 24 ? slowT + dt : 0;
  if (slowT > 2) wantCanvas = true;
}
function toCanvas() {
  if (R.backend() !== 'webgl2') return;
  slowT = 0; wantCanvas = false; R.forgetLevels(); bindCanvas(R.init(true));
  try { window.lib?.log?.('renderer: 2D canvas (slow frames)'); } catch (e) { }
}

// ---- boot: every picture is painted, scaled and uploaded behind the loading screen, so no later frame is long ----
// Each step puts the game in one state; the real draw() runs for it; then the loading screen covers the result.
const BOOT = [
  () => { loadLevel(Math.min(S.progress.unlocked - 1, LEVELS.length - 1)); S.fade = 0.5; },                                   // a level at rest, the iris
  () => { const w = S.world; S.fade = 0; w.status = 'won'; w.endT = 2; for (let k = 0; k < w.pots.length; k++) w.got[k] = w.pots[k].need; S.overlay = { t: 3, stars: 3, max: 3, gift: true }; S.ended = true; }, // the win panel
  () => { const w = S.world; S.overlay = null; w.status = 'lost'; w.endT = 1; S.fails = 2; },                                 // a miss
  () => { const w = S.world; w.status = 'playing'; S.levelT = 1; },                                                           // the hint hand
  () => { startBonus(); S.fade = 0; const b = S.bonus; b.grow = [1, 1, 0.68, 0.34, 0]; b.bloom = [1, 0.5, 0, 0, 0]; b.doneT = 2; }, // the rain party
  () => { S.bonus = null; S.warmAll = true; S.screen = 'garden'; S.poke = 0; S.pokeT = 0.5; },                                // the garden with every flower
  () => { S.warmAll = false; S.screen = 'warm'; },                                                                            // every flower kind and every Kubo size
  () => { S.screen = 'title'; S.t = 1; }, () => { S.t = 4; },                                                                 // the title: cheer, then wave
];
const PROBE = 36, boot = { i: 0, probe: 0, sum: 0, long: 0, second: false, after: -1, total: BOOT.length + PROBE };
function bootFrame(ms) {
  R.warm(true);
  if (boot.i < BOOT.length) BOOT[boot.i++]();
  else { // then the speed test: 18 frames of the title screen (the heaviest picture), then 18 frames of a level with every fluid in motion
    if (boot.probe === 0) { S.screen = 'title'; S.t = 1; }
    if (boot.probe === 18) { loadLevel(Math.min(S.progress.unlocked - 1, LEVELS.length - 1)); S.fade = 0; for (let k = 0; k < S.world.pins.length; k++) S.world.pull(k); }
    if (boot.probe > 18) { S.world.step(1, STEP); S.levelT += STEP; } else S.t += STEP;
    if (boot.probe % 18 > 5) { boot.sum += ms; if (ms > 20) boot.long++; }
    boot.probe++;
  }
  draw();
  const done = boot.i + Math.min(PROBE, boot.probe);
  R.camera(1); R.background('home_bg'); R.text('PIN &', 360, 190, 120, '#fff', undefined, 18); R.text('BLOOM', 360, 320, 150, '#f6c12c', '#7a3d10', 20);
  R.panel(360, 1110, 440, 60, '#2f6fb5'); R.box(150 + 210 * done / boot.total, 1110, 420 * done / boot.total, 40, 0, [0.96, 0.76, 0.17], 1);
  R.text(Math.round(100 * done / boot.total) + '%', 360, 1040, 44);
  if (boot.probe <= PROBE) return;
  if (R.backend() === 'webgl2' && !boot.second && (boot.sum / 24 > 18.5 || boot.long >= 2)) { toCanvas(); boot.i = 0; boot.probe = 0; boot.sum = 0; boot.long = 0; boot.second = true; return; } // not a solid 60 fps: the 2D canvas, and warm again
  R.warm(false); S.world = null; S.overlay = null; S.bonus = null; S.fails = 0; S.poke = -1; S.pokeT = 0; S.ended = false; S.screen = 'title'; S.t = 0; S.fade = 0; FX.clear(); slowT = 0;
  if (boot.after >= 0) { const n = boot.after; boot.after = -1; loadLevel(n); } else if (S.mode === 'edit') loadLevel(0);
}
// The renderer changes in the middle of the game: the loading screen comes back for a moment. No frozen picture.
function reboot(nextLevel) { toCanvas(); boot.i = 0; boot.probe = 0; boot.sum = 0; boot.long = 0; boot.second = true; boot.after = nextLevel; S.screen = 'boot'; }
function bindCanvas(c) { canvas = c; canvas.addEventListener('pointerdown', onDown); }

function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = now; return; }
  const ms = now - last || 16.7; last = now; frameTime(ms);
  if (S.screen === 'boot' || boot.probe <= PROBE) { bootFrame(ms); return; }
  const dt = Math.min(0.11, ms / 1000); update(dt); draw(); watchSpeed(dt);
}

export function start(mode) {
  S.mode = mode === 'edit' ? 'edit' : 'play';
  if (started) return; started = true;
  setSound(cfg().sound !== false); setMusic(cfg().sound !== false && cfg().music !== false); prepareSound();
  bindCanvas(R.init(cfg().renderer === 'canvas'));
  window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  try { const f = new FontFace(FONT_NAME, `url(${FONT_DATA})`, { weight: '700' }); document.fonts.add(f); f.load().then(() => R.fontLoaded()).catch(() => { }); } catch (e) { }
  try { window.lib?.showGameParameters?.({ name: 'Pin & Bloom', params: {
    'Gravity': { key: 'physics.gravity', type: 'slider', min: 800, max: 3000, step: 50 },
    'Pin pull speed': { key: 'pins.pullSpeed', type: 'slider', min: 600, max: 3000, step: 100 },
    'Win panel delay (s)': { key: 'winPanelDelay', type: 'slider', min: 0, max: 4, step: 0.1 },
    'Retry delay (s)': { key: 'retryDelay', type: 'slider', min: 0.5, max: 4, step: 0.1 },
    'Sound': { key: 'sound', type: 'checkbox' }, 'Music': { key: 'music', type: 'checkbox' } } }); } catch (e) { }
  load();
  window.__pin = { ready: () => boot.probe > PROBE && S.screen !== 'boot', S, LEVELS, loadLevel, startBonus, mergeState: merge, pull: i => S.world.pull(i), threads: threadMode, useMainThread, backend: () => R.backend(), force2d: () => { R.forgetLevels(); bindCanvas(R.init(true)); if (S.world) loadLevel(S.levelIdx); } };
  requestAnimationFrame(frame);
}
