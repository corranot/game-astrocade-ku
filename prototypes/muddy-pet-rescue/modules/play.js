// PROTOTYPE - NOT FOR PRODUCTION
/**
 * The game flow: the first frame is pet 1 in the rain; each pet runs its recipe of
 * one-verb steps; adoption, the before/after card and the pan to the next pet follow with no menu between
 * pets. Also the camera, beats, weather, HUD, panels and the spotlight tutorial.
 */
import * as A from './assets.js';
import * as AU from './audio.js';
import * as FX from './fx.js';
import * as SV from './save.js';
import * as ST from './steps.js';
import { tune } from './config.js';
import { PETS, FAMILIES, LOOKS, LOOK_SETS } from './pets.js';
import { makePet, makeFilm, erase, animate, draw as drawPet, toLocal, toWorld, bounds, snapshot } from './pet.js';
import { makeFamily, animate as animFamily, draw as drawFamily, hugPoint, hugger, armsBox } from './family.js';
import { t as T, setLang, detect, lang, LANGS, isRtl } from './strings.js';
import { pill, text, icon, hand, rr, INK, CREAM, ACCENT, ROSE, SKY, LEAF } from './draw.js';
import { rng, clamp, lerp, easeOut, easeInOut, backOut, TAU, dayNumber } from './util.js';

const W = 720, U = 2, M = 16 * U, BTN = 56 * U;
let cv, g, H = 1280, raf = 0, last = 0, playMode = 'play';
let S = null;
const R = rng(tune('seed') * 9973);
FX.setRng(R);

const FIRST = ['bg_rainy_street', 'pet_biscuit', 'obj_box'];
const LATER = ['tool_sponge', 'tool_shower', 'looks_atlas', 'fam_ayu', 'fam_dad', 'pet_mochi', 'obj_car', 'tool_towel', 'tool_dryer', 'fam_grandma'];
const ROSTER = PETS.filter((p) => p.art);

// ---------------------------------------------------------------- setup

function fit() {
  const ar = innerHeight / Math.max(1, innerWidth);
  H = Math.round(clamp(W * ar, 1280, 1640) / 2) * 2;
  cv.width = W; cv.height = H;
  cv.style.width = Math.min(innerWidth, innerHeight * (W / H)) + 'px';
  cv.style.height = Math.min(innerHeight, innerWidth * (H / W)) + 'px';
  if (S) layout();
}

/** Start the game in 'play' or 'edit' mode. */
export async function start(mode) {
  playMode = mode;
  cv = document.getElementById('c'); g = cv.getContext('2d');
  fit(); addEventListener('resize', fit);
  A.loadFonts();
  const day = dayNumber(Date.now());
  const savePromise = playMode === 'play' ? Promise.race([SV.load(day), new Promise((r) => setTimeout(() => r(null), 600))]) : Promise.resolve(null);
  await A.loadAll(FIRST);
  const save = (await savePromise) || SV.fresh(day);
  save.lastDay = day;
  setLang(save.prefs.lang || detect());
  S = {
    t: 0, slow: 1, save, day, hap: 0, cam: { x: 360, y: 640, z: 1, sh: 0 }, camT: { x: 360, y: 640, z: 1 },
    phase: 'free', run: null, idle: 0, P: null, F: null, next: null, petNo: 0, tool: null, ptr: { down: false, x: 0, y: 0, id: null },
    cards: null, praise: null, ribbon: null, sticker: null, card: null, pan: null, beat: null, beatCool: 0, panel: null, toast: null,
    tut: !save.tutorialDone, hintForce: 0, rain: [], ripples: [], birds: [], frame: [], tier: 1, bump: 0, giftPulse: 0, ready: false,
    reduce: !!save.prefs.reduceMotion, firstTouch: false, albumScroll: 0, sinceInput: 0,
  };
  AU.setOn('music', save.prefs.music); AU.setOn('sounds', save.prefs.sounds);
  buildBackground();
  for (let i = 0; i < 110; i++) S.rain.push({ x: R() * W, y: R() * H, v: 900 + R() * 500, l: 18 + R() * 26 });
  layout();
  S.petNo = save.pet % ROSTER.length;
  // pet 1 art is in FIRST; a saved later pet may need its art first
  if (S.petNo !== 0) { await A.loadAll([ROSTER[S.petNo].art, ...(ROSTER[S.petNo].free.kind === 'car' ? ['obj_car'] : [])]); }
  S.P = station(S.petNo);
  beginPet();
  snapCamera();
  bindInput();
  const hide = () => { if (document.visibilityState === 'hidden' && S && playMode === 'play') SV.flush(S.save); };
  document.addEventListener('visibilitychange', hide); addEventListener('pagehide', () => S && playMode === 'play' && SV.flush(S.save));
  last = performance.now(); raf = requestAnimationFrame(frame);
  // everything else streams in after the first frame
  requestAnimationFrame(() => setTimeout(() => A.loadAll(LATER).then(() => { S.ready = true; }), 50));
}

/** Positions that depend on the screen height. */
function layout() {
  S.ground = H - 300;
  S.petH = Math.min(560, (H - 384) * 0.62);
  S.playTop = M + BTN + M + 72 + M;
  S.playBot = H - M - BTN - M;
  S.anchorY = (S.playTop + S.playBot) / 2;
}

/** A cold (rainy) version of the background: darker, bluer, less saturated. Made once. */
function buildBackground() {
  const im = A.get('bg_rainy_street');
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const q = c.getContext('2d'); q.drawImage(im, 0, 0);
  const d = q.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const l = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
    p[i] = (l * 0.72 + p[i] * 0.28) * 0.62; p[i + 1] = (l * 0.72 + p[i + 1] * 0.28) * 0.7; p[i + 2] = (l * 0.72 + p[i + 2] * 0.28) * 0.86 + 18;
  }
  q.putImageData(d, 0, 0);
  S.bgCold = c; S.bgWarm = im;
}

// ---------------------------------------------------------------- pets and steps

function station(no) {
  const def = ROSTER[no % ROSTER.length];
  const P = makePet(def, tune('seed') * 131 + no * 7);
  P.s = S.petH / P.ch; P.x = 360; P.y = S.ground;
  P.free = { kind: def.free.kind, t: 0, done: false, x: 0, gone: 0 };
  return P;
}

function beginPet() {
  const P = S.P, def = P.def;
  S.run = ST.startPet(ST.parseRecipe(def.recipe));
  S.hap = 0; P.happy = 0; S.phase = 'free'; S.idle = 0; S.card = null; S.F = null; S.tool = null;
  if (P.free.kind === 'box') { P.offY = P.ch * P.s * 0.36; P.shiverAmt = 1.2; }
  if (P.free.kind === 'car') { P.offY = -S.petH * 0.05; P.offX = 0; }
  AU.music('music_rainy_street');
}

const petGoal = () => (S.P.def.species === 'cat' ? 'goal.free.cat' : 'goal.free.dog');
const goalKey = () => ({ free: petGoal(), mud: 'goal.mud', rinse: 'goal.rinse', fluff: 'goal.fluff', look: 'goal.look', adopt: 'goal.adopt' })[S.phase];

function nextStep() {
  const id = ST.advance(S.run);
  S.idle = 0; S.hintForce = 0;
  if (!id) return;
  S.phase = id;
  const P = S.P;
  if (id === 'mud') { S.tool = { kind: 'tool_sponge', x: P.x + 170, y: P.y - S.petH * 0.5, show: 0 }; }
  if (id === 'rinse') { makeFilm(P, R); S.tool = { kind: 'tool_shower', x: P.x + 200, y: P.y - S.petH * 0.9, show: 0, rest: [P.x + 200, P.y - S.petH * 0.9] }; AU.SFX.card(); }
  if (id === 'fluff') { S.tool = { kind: 'tool_towel', x: P.x + 180, y: P.y - S.petH * 0.4, show: 0 }; S.fluffDist = 0; S.fluffStage = 0; }
  if (id === 'look') { S.tool = null; openCards(); }
  if (id === 'adopt') { S.tool = null; startFamily(); }
  if (!S.save.learned.includes(id) && ST.TEACH[id] > 1) S.newStep = { id, t: 0 };
}

function learned(id) { if (!S.save.learned.includes(id)) { S.save.learned.push(id); SV.save(S.save); } if (S.newStep && S.newStep.id === id) S.newStep = null; }

function setHappy(v) { S.hapTarget = Math.max(S.hapTarget || 0, v); }

// FREE ---------------------------------------------------------
function doFree() {
  const P = S.P; if (P.free.done) return;
  P.free.done = true; P.free.t = 0;
  ST.report(S.run, 1);
  if (P.free.kind === 'box') {
    AU.SFX.box(); haptic('tap');
    P.hop = { t: 0, dur: 0.6, h: 190, fromY: P.offY };
    FX.emit('drop', P.x, P.y - S.petH * 0.5, 14, { speed: 420, g: 1200, color: '#9fd3ff', size: 8, life: 0.6 });
  } else {
    AU.SFX.beep(); haptic('tap');
    P.hop = { t: 0, dur: 0.5, h: 80, fromY: P.offY };
  }
  setTimeout(() => { AU.voice(P.def.voice, 0.7, 0.9); }, 350);
  setHappy(0.12); learned('free');
  if (S.tut && S.petNo === 0) tutNext();
  setTimeout(nextStep, 700);
}

// MUD ----------------------------------------------------------
function rubMud(ax, ay, bx, by) {
  const P = S.P, rW = 44 * U * 0.5 * (tune('step.mud.brushPx') / 44) / S.cam.z, rL = rW / P.s;
  const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / (rW * 0.35)));
  let cleared = 0;
  for (let i = 1; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n, y = ay + ((by - ay) * i) / n;
    const [lx, ly] = toLocal(P, x, y);
    if (P.alphaAt(lx, ly) < 0.1) continue;
    erase(P.dirt, lx, ly, rL); cleared += P.dirtCov.stamp(lx, ly, rL * 0.95);
  }
  const speed = d / Math.max(1e-3, S.dt);
  if (cleared > 0 || d > 2) {
    P.dirty = true; P.giggle = Math.min(1, P.giggle + 0.06);
    if (cleared) {
      const dir = Math.atan2(by - ay, bx - ax);
      FX.emit('chunk', bx, by, Math.min(6, 1 + cleared), { dir, spread: 1.6, speed: 380, g: 1300, color: ['#5b3a1e', '#6b4424', '#76502e'], size: 9, life: 0.7, spin: 14 });
      if (R() < 0.35) FX.emit('puff', bx, by, 1, { speed: 40, g: -30, color: '#8a6a4a', size: 18, life: 0.5 });
    }
  }
  AU.loop('squelch', clamp(speed / 2200, 0, 1));
  const pct = P.dirtCov.pct();
  if (Math.floor(pct * 10) > (S.shine || 0)) { S.shine = Math.floor(pct * 10); S.shineT = 0; }
  if (ST.report(S.run, pct, tune('step.mud.clearPct') / 100)) finishMud();
  setHappy(0.12 + pct * 0.3);
}

function finishMud() {
  const P = S.P; S.ptr.down = false; AU.loop('squelch', 0);
  S.autoFade = { layer: 'dirt', t: 0 };
  const [bx, by, bw, bh] = bounds(P);
  for (let i = 0; i < 18; i++) FX.emit('spark', bx + bw * (0.2 + R() * 0.6), by + bh * (0.15 + R() * 0.75), 1, { speed: 60, g: -40, color: '#fff6c8', size: 16, life: 0.9, noScale: true });
  AU.SFX.chime(); haptic('success');
  praise('praise.clean');
  beat('reveal', 2);
  learned('mud');
  if (S.tut && S.petNo === 0) tutNext();
  setTimeout(nextStep, 650);
}

// RINSE --------------------------------------------------------
function spray(x, y) {
  const P = S.P, rW = tune('step.rinse.sprayPx') * U * 0.5 / S.cam.z * 1.0, rL = rW / P.s;
  const [lx, ly] = toLocal(P, x, y);
  let n = 0;
  if (P.film && P.filmCov) { erase(P.film, lx, ly, rL * 1.1); n = P.filmCov.stamp(lx, ly, rL); P.dirty = true; }
  P.eyesClosed = 0.85; P.dirty = true;
  const pct = P.filmCov ? P.filmCov.pct() : 1;
  if (ST.report(S.run, pct, tune('step.rinse.clearPct') / 100)) finishRinse();
  setHappy(0.42 + pct * 0.2);
  return n;
}

function finishRinse() {
  const P = S.P; S.ptr.down = false; AU.loop('hiss', 0);
  S.autoFade = { layer: 'film', t: 0 };
  P.eyesClosed = 0; P.dirty = true;
  const next = S.run.steps[S.run.i + 1];
  if (next === 'fluff') { P.wet = 1; P.sy = 0.97; P.shiverAmt = 0.7; AU.SFX.splash(); }
  else {
    P.shake = 0.9; AU.SFX.splash(); haptic('success');
    FX.emit('drop', P.x, P.y - S.petH * 0.55, 34, { speed: 700, g: 1400, color: ['#bfe6ff', '#9fd3ff', '#ffffff'], size: 9, life: 0.8, spread: Math.PI * 1.6 });
    praise('praise.clean'); P.shiverAmt = 0;
  }
  learned('rinse');
  if (S.tut && S.petNo === 0) tutNext();
  setTimeout(nextStep, 700);
}

// FLUFF --------------------------------------------------------
function rubFluff(ax, ay, bx, by) {
  const P = S.P, [x0, y0, w0, h0] = bounds(P);
  if (bx < x0 || bx > x0 + w0 || by < y0 || by > y0 + h0) return;
  const d = Math.hypot(bx - ax, by - ay);
  S.fluffDist += d * S.cam.z;
  const k = clamp(S.fluffDist / (tune('step.fluff.rubPx') * U));
  P.wet = 1 - k; P.dirty = true; P.giggle = Math.min(1, P.giggle + 0.05);
  if (k > 0.5 && S.tool && S.tool.kind === 'tool_towel') { S.tool.kind = 'tool_dryer'; AU.SFX.poof(); FX.emit('fluff', bx, by, 6, { speed: 160, g: -60, color: '#ffffff', size: 16, life: 0.9 }); }
  if (S.tool && S.tool.kind === 'tool_dryer') { AU.loop('whirr', 1); if (R() < 0.5) FX.emit('fluff', bx, by, 1, { dir: Math.PI, spread: 0.8, speed: 260, g: -40, color: '#fff7ea', size: 10, life: 0.7 }); }
  else { AU.loop('squelch', clamp(d / S.dt / 4000, 0, 0.5)); if (R() < 0.3) FX.emit('drop', bx, by, 1, { speed: 160, g: 900, color: '#bfe6ff', size: 6, life: 0.5 }); }
  const stage = Math.floor(k * 3 + 1e-6);
  if (stage > S.fluffStage) {
    S.fluffStage = stage; P.fluffPop = 1; P.fluff = stage / 3; AU.SFX.poof(); haptic('tap');
    const [cx, cy] = [P.x, P.y - S.petH * 0.5];
    FX.emit('fluff', cx, cy, 14, { speed: 380, g: -80, color: ['#ffffff', '#fff4e0'], size: 18, life: 1.0 });
  }
  setHappy(0.6 + k * 0.15);
  if (ST.report(S.run, k)) finishFluff();
}

function finishFluff() {
  const P = S.P; S.ptr.down = false; AU.loop('whirr', 0); AU.loop('squelch', 0);
  P.wet = 0; P.fluff = 1; P.sy = 1; P.shiverAmt = 0; P.dirty = true; S.tool = null;
  praise('praise.fluffy'); AU.SFX.sparkle(); haptic('success');
  learned('fluff');
  setTimeout(nextStep, 650);
}

// LOOK ---------------------------------------------------------
function openCards() {
  const ids = (LOOK_SETS[S.P.def.id] || ['bow_red', 'collar_blue', 'bandana_yellow']).slice();
  const fresh = S.save.looksUnlocked.filter((id) => !ids.includes(id));
  if (fresh.length) ids[2] = fresh[fresh.length - 1];
  S.cards = { t: 0, ids, picked: -1, fresh: fresh.length ? ids[2] : null };
  AU.SFX.card();
}

function cardRects() {
  const cw = 192, ch = 224, gap = 32, total = cw * 3 + gap * 2, x0 = (W - total) / 2, y = S.playBot - ch - 8;
  return [0, 1, 2].map((i) => [x0 + i * (cw + gap), y, cw, ch]);
}

function pickLook(i) {
  const C = S.cards; if (!C || C.picked >= 0) return;
  C.picked = i; C.pt = 0;
  const P = S.P; P.look = C.ids[i]; P.lookT = 0; P.dirty = true; P.spin = 1;
  AU.SFX.sparkle(); AU.SFX.chime(); haptic('success');
  const [x, y] = [P.x, P.y - S.petH * 0.8];
  FX.emit('spark', x, y, 22, { speed: 420, g: 120, color: ['#fff3a8', '#ffd0e8', '#ffffff'], size: 16, life: 0.9 });
  FX.emit('ring', x, y, 1, { speed: 0, g: 0, color: '#ffffff', size: 40, life: 0.6, noScale: true });
  praise('praise.cute'); setHappy(0.9);
  learned('look');
  if (S.tut && S.petNo === 0) tutNext();
  setTimeout(() => { S.cards = null; S.P.after = snapshot(S.P); nextStep(); }, 1000);
}

// ADOPT --------------------------------------------------------
function startFamily() {
  const fam = FAMILIES[S.petNo % FAMILIES.length];
  S.F = makeFamily(fam, S.ground + 20, Math.min(820, S.petH * 1.5));
  const M0 = S.F.members[0];
  M0.x = 900; M0.tx = 470;
  if (S.F.members[1]) { S.F.members[1].x = 1080; S.F.members[1].tx = 640; }
  S.petShift = { from: S.P.x, to: 200, t: 0 };
  AU.SFX.hum();
}

function familyReady() { const M0 = S.F && S.F.members[0]; return M0 && Math.abs(M0.x - M0.tx) < 3; }

function doAdopt() {
  if (S.adoptT != null || !familyReady()) return;
  S.adoptT = 0; const P = S.P;
  const [hx, hy] = hugPoint(S.F);
  P.jump = { t: 0, dur: 0.55, fx: P.x, fy: P.y + P.offY, tx: hx, ty: hy + S.petH * 0.55 * 0.72 };
  AU.voice(P.def.voice, 0.9, 1.05);
  hugger(S.F).gasp = 1;
  learned('adopt');
}

function adoptHug() {
  const P = S.P, [hx, hy] = hugPoint(S.F);
  hugger(S.F).hugTarget = 1;
  FX.emit('ring', hx, hy, 1, { speed: 0, g: 0, color: '#ff8fb1', size: 60, life: 0.9, noScale: true });
  FX.emit('heart', hx, hy, 8, { speed: 300, g: -160, color: ['#ff6f91', '#ff9ab3', '#ffc2d4'], size: 22, life: 1.4 });
  FX.emit('confetti', W / 2, S.playTop + 40, 34, { dir: Math.PI / 2, spread: 2.4, speed: 520, g: 520, color: ['#ff6f91', '#ffd24a', '#5cc46f', '#4fb3e8', '#ff9a3c'], size: 16, life: 2.0, drag: 1.2 });
  AU.SFX.sting(); AU.duck(0.45, 2); haptic('success');
  S.ribbon = { t: 0 }; beat('adopt', 3);
  // save the rescue
  const id = P.def.id;
  S.save.adopted.push({ id, look: P.look, day: S.day });
  S.save.pet = (S.petNo + 1) % ROSTER.length;
  if (S.tut) { S.tut = false; S.save.tutorialDone = true; }
  SV.save(S.save);
  const ab = albumRect();
  const [sx, sy] = [P.x, P.y - S.petH * 0.4];
  setTimeout(() => { S.sticker = { t: 0, from: worldToScreen(sx, sy), to: [ab[0] + ab[2] / 2, ab[1] + ab[3] / 2], img: P.after || snapshot(P) }; AU.SFX.whoosh(); }, 650);
  setHappy(1);
}

function afterAdopt() {
  // the family walks off with the pet, then the before/after card
  const F = S.F; for (const m of F.members) m.tx = -420;
  setTimeout(() => {
    S.card = { t: 0, wipe: 1, held: false, auto: tune('next.autoS') + 1.5, drag: false, before: S.P.before, after: S.P.after || snapshot(S.P) };
    AU.SFX.card();
    S.next = station((S.petNo + 1) % ROSTER.length); S.next.x = 360 + W; S.next.offY = S.next.free.kind === 'box' ? S.next.ch * S.next.s * 0.36 : -S.petH * 0.05;
  }, 900);
}

function goNext() {
  if (S.pan) return; S.card = null;
  S.pan = { t: 0, dur: 0.9 }; AU.SFX.whoosh();
}

function finishPan() {
  S.pan = null; S.petNo = (S.petNo + 1) % ROSTER.length; S.P = S.next; S.next = null; S.P.x = 360; S.F = null; S.adoptT = null; S.hapTarget = 0;
  beginPet();
}

// ---------------------------------------------------------------- beats, praise, camera

function beat(kind, prio) {
  if (S.reduce) return;
  if (S.beat && S.beat.prio > prio) return;
  if (prio < 3 && S.beatCool > 0) return;
  S.beat = { kind, prio, t: 0, dur: kind === 'adopt' ? 2.0 : 1.0 };
  S.beatCool = tune('beat.cooldownS');
}

function praise(key) { S.praise = { text: T(key), t: 0 }; }
function haptic(k) { if (!S.save.prefs.haptics) return; try { window.lib.haptics.play(k); } catch (e) { /* no haptics */ } }

function camTarget() {
  const P = S.P;
  if (S.phase === 'adopt' || S.pan) return { x: 360, y: S.anchorY, z: 1 };
  const look = S.phase === 'look' ? 90 : 0;
  return { x: P.x, y: P.y - S.petH * 0.5 + look, z: tune('cam.workZoom') };
}
function snapCamera() { const c = camTarget(); Object.assign(S.cam, c); }

function worldToScreen(x, y) { const c = S.cam; return [(x - c.x) * c.z + 360, (y - c.y) * c.z + S.anchorY]; }
function screenToWorld(x, y) { const c = S.cam; return [(x - 360) / c.z + c.x, (y - S.anchorY) / c.z + c.y]; }
function boxToScreen(b) { const [x, y] = worldToScreen(b[0], b[1]); return [x, y, b[2] * S.cam.z, b[3] * S.cam.z]; }

// ---------------------------------------------------------------- HUD geometry

const homeRect = () => [M, M, BTN, BTN];
const albumRect = () => [W - M - BTN, M, BTN, BTN];
const placeRect = () => [M + BTN + M, M, W - 2 * (M + BTN + M), BTN];
const goalRect = () => [M, M + BTN + M, W - 2 * M, 72];
const settingsRect = () => [M, H - M - BTN, BTN, BTN];
const giftRect = () => [(W - BTN) / 2, H - M - BTN, BTN, BTN];
const hintRect = () => [W - M - BTN, H - M - BTN, BTN, BTN];
const skipRect = () => [W - M - 176, M + BTN + M + 72 + M, 176, 72];
const inR = (p, r) => p[0] >= r[0] && p[0] <= r[0] + r[2] && p[1] >= r[1] && p[1] <= r[1] + r[3];
const mirror = (r) => (isRtl() ? [W - r[0] - r[2], r[1], r[2], r[3]] : r);

// ---------------------------------------------------------------- input

function bindInput() {
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  cv.addEventListener('pointerdown', (e) => { if (playMode !== 'play') return; const p = pos(e); S.ptr.id = e.pointerId; onDown(p); });
  cv.addEventListener('pointermove', (e) => { if (playMode !== 'play' || e.pointerId !== S.ptr.id) return; onMove(pos(e)); });
  const up = (e) => { if (e.pointerId !== S.ptr.id) return; onUp(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}

function onDown(p) {
  S.sinceInput = 0; S.idle = 0; S.hintForce = 0;
  if (!S.firstTouch) { S.firstTouch = true; AU.start(); AU.music('music_rainy_street'); }
  if (S.panel) { panelTap(p); return; }
  if (S.card && cardTap(p)) return;
  if (S.tut && inR(p, mirror(skipRect())) && !S.save.tutorialDone) { S.tut = false; S.save.tutorialDone = true; SV.save(S.save); AU.SFX.tick(); return; }
  if (inR(p, mirror(homeRect())) || inR(p, mirror(albumRect()))) { S.panel = { kind: 'album', t: 0 }; AU.SFX.card(); return; }
  if (inR(p, mirror(settingsRect()))) { S.panel = { kind: 'settings', t: 0 }; AU.SFX.card(); return; }
  if (inR(p, giftRect())) { openGift(); return; }
  if (inR(p, mirror(hintRect()))) { S.hintForce = 3; AU.SFX.tick(); return; }
  if (S.pan) return;
  const w = screenToWorld(p[0], p[1]);
  S.ptr.down = true; S.ptr.x = w[0]; S.ptr.y = w[1]; S.ptr.sx = p[0]; S.ptr.sy = p[1];
  if (S.phase === 'free') { doFree(); S.ptr.down = false; return; }
  if (S.phase === 'look' && S.cards) { const rs = cardRects(); rs.forEach((r, i) => { if (inR(p, r)) pickLook(i); }); S.ptr.down = false; return; }
  if (S.phase === 'adopt') { doAdopt(); S.ptr.down = false; return; }
  if (S.phase === 'mud') rubMud(w[0], w[1], w[0], w[1]);
  if (S.phase === 'rinse') { S.tool.held = true; }
  if (!S.P.tapT || S.P.t - S.P.tapT > 1.5) { S.P.tapT = S.P.t; }
}

function onMove(p) {
  if (S.card && S.card.drag) { const r = cardPhotoRect(); S.card.wipe = clamp((p[0] - r[0]) / r[2]); S.card.held = true; return; }
  if (S.panel && S.panel.kind === 'album' && S.panel.drag != null) { S.albumScroll = clamp(S.panel.scroll0 + (S.panel.drag - p[1]), 0, S.panel.maxScroll || 0); return; }
  if (!S.ptr.down) return;
  S.sinceInput = 0; S.idle = 0;
  const w = screenToWorld(p[0], p[1]);
  const ax = S.ptr.x, ay = S.ptr.y; S.ptr.x = w[0]; S.ptr.y = w[1];
  if (S.phase === 'mud') rubMud(ax, ay, w[0], w[1]);
  if (S.phase === 'fluff') rubFluff(ax, ay, w[0], w[1]);
}

function onUp() {
  S.ptr.down = false; S.ptr.id = null;
  AU.loop('squelch', 0); AU.loop('hiss', 0); AU.loop('whirr', 0);
  if (S.tool) S.tool.held = false;
  if (S.card) S.card.drag = false;
  if (S.panel) S.panel.drag = null;
  if (S.P) S.P.eyesClosed = 0, S.P.dirty = true;
}

// ---------------------------------------------------------------- gift and panels

function giftNeed() { return S.save.gift.segments ? tune('gift.everyS') : tune('gift.firstS'); }
function openGift() {
  const k = S.save.gift.playS / giftNeed();
  if (k < 1) { S.toast = { text: Math.ceil(giftNeed() - S.save.gift.playS) + 's', t: 0 }; AU.SFX.tick(); S.giftPulse = 1; return; }
  const pool = LOOKS.map((l) => l.id).filter((id) => !S.save.looksUnlocked.includes(id));
  const id = pool.length ? pool[0] : LOOKS[Math.floor(R() * LOOKS.length)].id;
  if (!S.save.looksUnlocked.includes(id)) S.save.looksUnlocked.push(id);
  S.save.gift.segments++; S.save.gift.playS = 0; SV.save(S.save);
  S.toast = { text: T(LOOKS.find((l) => l.id === id).label), look: id, t: 0, big: true };
  const r = giftRect(); FX.emit('spark', r[0] + r[2] / 2, r[1], 20, { speed: 380, g: 300, color: ['#fff3a8', '#ffd0e8'], size: 16, life: 0.9, noScale: true });
  AU.SFX.chime(); haptic('success');
}

function panelRect() {
  if (S.panel.kind === 'settings') { const h = 136 + 5 * 128 + BTN + 64; return [64, (H - h) / 2, W - 128, h]; }
  return [M, S.playTop - 72 - M, W - 2 * M, H - (S.playTop - 72 - M) - M];
}

function settingsRows() {
  const [x, y, w] = panelRect();
  return ['music', 'sounds', 'haptics', 'reduceMotion', 'lang'].map((k, i) => ({ k, r: [x + 32, y + 136 + i * 128, w - 64, BTN] }));
}
const closeRect = () => { const [x, y, w, h] = panelRect(); return [x + (w - 240) / 2, y + h - BTN - 32, 240, BTN]; };

function panelTap(p) {
  const pr = panelRect();
  if (!inR(p, pr) || inR(p, closeRect())) { S.panel = null; AU.SFX.tick(); return; }
  if (S.panel.kind === 'settings') {
    for (const row of settingsRows()) if (inR(p, row.r)) {
      const pf = S.save.prefs;
      if (row.k === 'lang') { const i = LANGS.indexOf(lang()); pf.lang = setLang(LANGS[(i + 1) % LANGS.length]); }
      else { pf[row.k] = !pf[row.k]; }
      if (row.k === 'music') AU.setOn('music', pf.music);
      if (row.k === 'sounds') AU.setOn('sounds', pf.sounds);
      if (row.k === 'reduceMotion') S.reduce = pf.reduceMotion;
      SV.save(S.save); AU.SFX.tick();
    }
  } else { S.panel.drag = p[1]; S.panel.scroll0 = S.albumScroll; }
}

// before/after card
function cardRectFull() { const w = W - 2 * M - 48, h = 24 + 470 + 24 + BTN + 24; return [(W - w) / 2, S.playTop + 8, w, h]; }
function cardPhotoRect() { const [x, y, w] = cardRectFull(); return [x + 20, y + 24, w - 40, 470]; }
function cardButtons() { const [x, y, w, h] = cardRectFull(); const bw = (w - 40 - 16) / 2; return { share: [x + 20, y + h - 24 - BTN, bw, BTN], next: [x + 20 + bw + 16, y + h - 24 - BTN, bw, BTN] }; }
function cardTap(p) {
  const C = S.card; if (!C || C.t < 0.2) return false;
  const b = cardButtons();
  if (inR(p, b.next)) { AU.SFX.tick(); goNext(); return true; }
  if (inR(p, b.share)) { share(); C.held = true; return true; }
  if (inR(p, cardPhotoRect())) { C.drag = true; C.held = true; return true; }
  if (inR(p, cardRectFull())) { C.held = true; return true; }
  return false;
}

function share() {
  AU.SFX.tick();
  try { const f = window.lib && window.lib.share; if (f) window.lib.share({ title: T('share.title', { name: S.P.def.name }), text: T('share.text') }); } catch (e) { /* no share on this host */ }
}

// ---------------------------------------------------------------- tutorial

function tutNext() { S.tutPulse = 0; }

function spotTarget() {
  if (!S.tut && !S.newStep) return null;
  if (S.pan || S.card || S.panel) return null;
  const P = S.P;
  const ph = S.phase;
  if (S.newStep && S.newStep.id === ph && !S.tut) {
    if (ph === 'fluff') return { rect: boxToScreen(bounds(P)), key: 'tut.fluff', hand: 'rub' };
    return null;
  }
  if (!S.tut || S.petNo !== 0) return null;
  if (ph === 'free') { const b = bounds(P); return { rect: boxToScreen([b[0] - 40, b[1] + b[3] * 0.1, b[2] + 80, b[3] * 0.9]), key: 'tut.tapBox', hand: 'tap' }; }
  if (ph === 'mud') return { rect: boxToScreen(bounds(P)), key: 'tut.rub', hand: 'rub' };
  if (ph === 'rinse' && S.tool) { const b = bounds(P); const ts = worldToScreen(S.tool.x, S.tool.y); const bs = boxToScreen(b); const x0 = Math.min(bs[0], ts[0] - 90), y0 = Math.min(bs[1], ts[1] - 120); return { rect: [x0, y0, Math.max(bs[0] + bs[2], ts[0] + 90) - x0, bs[1] + bs[3] - y0], key: 'tut.drag', hand: 'drag' }; }
  if (ph === 'look' && S.cards) { const rs = cardRects(); return { rect: [rs[0][0] - 12, rs[0][1] - 12, rs[2][0] + rs[2][2] - rs[0][0] + 24, rs[0][3] + 24], key: 'tut.look', hand: 'tapCard' }; }
  if (ph === 'adopt' && S.F && familyReady() && S.adoptT == null) return { rect: boxToScreen(armsBox(S.F)), key: 'tut.adopt', hand: 'tap' };
  return null;
}

// ---------------------------------------------------------------- frame

function frame(now) {
  raf = requestAnimationFrame(frame);
  let dt = Math.min(0.11, (now - last) / 1000); last = now;
  // adaptive quality: rolling frame time
  S.frame.push(dt * 1000); if (S.frame.length > 60) S.frame.shift();
  if (S.frame.length === 60 && S.t > 3) {
    const avg = S.frame.reduce((a, b) => a + b, 0) / 60;
    if (avg > tune('perf.slowMs') && S.tier > 0.35) { S.tier = S.tier > 0.6 ? 0.6 : 0.35; FX.setTier(S.tier); S.frame.length = 0; }
    else if (avg < 14 && S.tier < 1) { S.tier = S.tier < 0.6 ? 0.6 : 1; FX.setTier(S.tier); S.frame.length = 0; }
  }
  S.dt = dt;
  let k = 1;
  if (S.beat) { S.beat.t += dt; const b = S.beat; const p = b.t / b.dur; k = p < 0.35 ? lerp(1, 0.6, easeOut(p / 0.35)) : lerp(0.6, 1, easeOut((p - 0.35) / 0.65)); if (b.t >= b.dur) S.beat = null; }
  S.slow = k;
  update(dt * k, dt);
  render();
}

function update(dt, rdt) {
  S.t += rdt; S.beatCool = Math.max(0, S.beatCool - rdt); S.sinceInput += rdt;
  const P = S.P;
  if (S.firstTouch && !S.panel) { S.save.gift.playS = Math.min(giftNeed(), S.save.gift.playS + rdt); }
  if (!S.ptr.down && !S.cards && !S.panel) S.idle += rdt;
  S.hintForce = Math.max(0, S.hintForce - rdt);
  // happiness eases towards its target
  S.hap += ((S.hapTarget || 0) - S.hap) * Math.min(1, rdt * 1.6);
  P.happy = S.hap;
  // camera
  const ct = camTarget(); const ce = Math.min(1, rdt * 3.2);
  S.cam.x += (ct.x - S.cam.x) * ce; S.cam.y += (ct.y - S.cam.y) * ce; S.cam.z += (ct.z - S.cam.z) * ce;
  if (S.beat) { const b = S.beat, p = b.t / b.dur, push = Math.sin(Math.PI * clamp(p)) * (b.kind === 'adopt' ? 0.1 : 0.05); S.cam.zb = push; } else S.cam.zb = 0;
  // pet: free animation
  if (P.hop) {
    P.hop.t += dt; const kk = clamp(P.hop.t / P.hop.dur);
    P.offY = lerp(P.hop.fromY, 0, easeOut(kk));
    if (kk >= 1) { P.hop = null; AU.SFX.plop(); FX.emit('puff', P.x, P.y, 6, { speed: 120, g: -20, color: '#c9d6e3', size: 22, life: 0.6 }); }
  }
  if (P.free.done) { P.free.t += dt; }
  if (P.free.kind === 'car' && P.free.done) { P.free.x -= dt * (200 + P.free.t * 1600); if (R() < 0.4 && P.free.x > -900) FX.emit('puff', P.x + P.free.x + 330, P.y - 30, 1, { speed: 60, g: -40, color: '#d7dde5', size: 20, life: 0.8 }); }
  if (P.free.kind === 'car' && P.free.done) P.offX += (0 - P.offX) * Math.min(1, dt * 3);
  if (P.spin > 0) P.spin = Math.max(0, P.spin - dt * 1.8);
  // pet moves aside when the family comes
  if (S.petShift) { S.petShift.t += dt; const kk = easeInOut(clamp(S.petShift.t / 0.9)); P.x = lerp(S.petShift.from, S.petShift.to, kk); if (kk >= 1) S.petShift = null; }
  // the adopt jump and hug
  if (P.jump) {
    const J = P.jump; J.t += dt; const kk = clamp(J.t / J.dur);
    P.x = lerp(J.fx, J.tx, kk); const y = lerp(J.fy, J.ty, kk) - Math.sin(kk * Math.PI) * 180; P.offY = y - P.y;
    P.sx = P.sy = lerp(1, 0.72, kk);
    if (kk >= 1) { P.jump = null; P.held = true; adoptHug(); }
  }
  if (P.held && S.F) { const [hx, hy] = hugPoint(S.F); P.x = hx; P.offY = hy + S.petH * 0.55 * 0.72 - P.y; P.sx = P.sy = 0.72; }
  if (S.adoptT != null) { const was = S.adoptT; S.adoptT += dt; if (was < 2.6 && S.adoptT >= 2.6) afterAdopt(); }
  if (S.F) { for (const m of S.F.members) { if (m.hugTarget) m.hug = Math.min(1, m.hug + dt * 3); } animFamily(S.F, dt); }
  // auto-fade of the last specks
  if (S.autoFade) { const A2 = S.autoFade; A2.t += dt; const v = 1 - clamp(A2.t / 0.5); if (A2.layer === 'dirt') P.dirtFade = v; else P.filmFade = v; P.dirty = true; if (v <= 0) S.autoFade = null; }
  // tool follows the finger
  if (S.tool) {
    S.tool.show = Math.min(1, S.tool.show + dt * 3);
    if (S.ptr.down) {
      const off = S.tool.kind === 'tool_shower' ? [70, -150] : [26, -36];
      S.tool.x += (S.ptr.x + off[0] / S.cam.z - S.tool.x) * Math.min(1, dt * 25); S.tool.y += (S.ptr.y + off[1] / S.cam.z - S.tool.y) * Math.min(1, dt * 25);
      if (S.phase === 'rinse') {
        const n = spray(S.ptr.x, S.ptr.y); AU.loop('hiss', 1);
        const nz = [S.tool.x - 60 / S.cam.z, S.tool.y - 40 / S.cam.z];
        FX.emit('drop', nz[0], nz[1], 3, { dir: Math.atan2(S.ptr.y - nz[1], S.ptr.x - nz[0]), spread: 0.35, speed: 900, g: 900, color: ['#cdeeff', '#9fd3ff', '#ffffff'], size: 7, life: 0.35 });
        if (R() < 0.5) FX.emit('drop', S.ptr.x, S.ptr.y, 2, { dir: -Math.PI / 2, spread: 2.2, speed: 260, g: 1400, color: '#bfe6ff', size: 6, life: 0.5 });
        void n;
      }
    } else if (S.tool.rest && S.phase === 'rinse') {
      S.tool.x += (S.tool.rest[0] + Math.sin(S.t * 2) * 6 - S.tool.x) * Math.min(1, dt * 4); S.tool.y += (S.tool.rest[1] + Math.cos(S.t * 2.4) * 8 - S.tool.y) * Math.min(1, dt * 4);
    }
  }
  if (S.ptr.down && S.phase === 'fluff' && S.tool) { /* rubbing handled on move */ }
  // looks at the finger (or the tool, or the camera)
  const lookAt = S.ptr.down ? [S.ptr.x, S.ptr.y] : S.tool ? [S.tool.x, S.tool.y] : S.F ? [hugger(S.F).x, S.ground - 500] : [P.x, P.y - 200];
  animate(P, dt, lookAt, S.reduce);
  if (S.next) animate(S.next, dt, [S.next.x - 200, S.next.y - 200], S.reduce);
  if (S.cards) S.cards.t += rdt;
  if (S.praise) { S.praise.t += rdt; if (S.praise.t > 1.4) S.praise = null; }
  if (S.ribbon) { S.ribbon.t += rdt; if (S.ribbon.t > 2.6) S.ribbon = null; }
  if (S.toast) { S.toast.t += rdt; if (S.toast.t > (S.toast.big ? 2.2 : 1.2)) S.toast = null; }
  if (S.sticker) { S.sticker.t += rdt; if (S.sticker.t >= 0.75) { S.sticker = null; S.bump = 1; AU.SFX.tick(); } }
  S.bump = Math.max(0, S.bump - rdt * 3); S.giftPulse = Math.max(0, S.giftPulse - rdt * 2);
  if (S.card) {
    const C = S.card; C.t += rdt;
    if (!C.drag && !C.held) C.wipe = 1 - 0.82 * easeInOut(clamp((C.t - 0.5) / 1.2));
    if (!C.held && C.t > C.auto) goNext();
  }
  if (S.pan) {
    S.pan.t += rdt; const kk = easeInOut(clamp(S.pan.t / S.pan.dur));
    S.panK = kk;
    if (S.pan.t >= S.pan.dur) finishPan();
  } else S.panK = 0;
  if (S.panel) S.panel.t += rdt;
  // rain, ripples, birds
  const rainAmt = 1 - S.hap;
  for (const d of S.rain) { d.y += d.v * rdt; d.x -= d.v * 0.18 * rdt; if (d.y > H) { d.y = -40; d.x = R() * (W + 200); } }
  if (R() < rainAmt * rdt * 18) S.ripples.push({ x: R() * W, y: S.ground - 40 + R() * (H - S.ground + 40), t: 0 });
  S.ripples = S.ripples.filter((r) => (r.t += rdt) < 0.9);
  if (S.hap > 0.75 && R() < rdt * 0.25 && S.birds.length < 2) S.birds.push({ x: -40, y: S.playTop + 40 + R() * 160, t: 0, v: 120 + R() * 60 });
  S.birds = S.birds.filter((b) => { b.t += rdt; b.x += b.v * rdt; return b.x < W + 60; });
  if (S.shineT != null) S.shineT += rdt;
  FX.update(dt);
}

// ---------------------------------------------------------------- render

function render() {
  const P = S.P, h = S.hap;
  g.setTransform(1, 0, 0, 1, 0, 0);
  // background: cold and warm painted street, slight parallax with the camera, panning with the station
  const bw = H * (S.bgWarm.width / S.bgWarm.height);
  const par = (S.cam.x - 360) * -0.15 - S.panK * 360;
  const bx = (W - bw) / 2 + par;
  const drawBg = (im, a) => { g.globalAlpha = a; g.drawImage(im, bx, 0, bw, H); if (bx + bw < W) { g.save(); g.translate(bx + bw * 2, 0); g.scale(-1, 1); g.drawImage(im, 0, 0, bw, H); g.restore(); } };
  drawBg(S.bgCold, 1); drawBg(S.bgWarm, clamp(h * 1.15)); g.globalAlpha = 1;
  // dark rain clouds fading out, sun beam fading in
  if (h < 1) { const gr = g.createLinearGradient(0, 0, 0, H * 0.5); gr.addColorStop(0, `rgba(40,52,74,${0.55 * (1 - h)})`); gr.addColorStop(1, 'rgba(40,52,74,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H * 0.5); }
  if (h > 0.05) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(tune('fx.glowMax'), h * 0.32);
    const gr = g.createLinearGradient(W, 0, W * 0.3, H * 0.8); gr.addColorStop(0, 'rgba(255,214,140,0.9)'); gr.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(W * 0.62, 0); g.lineTo(W, 0); g.lineTo(W * 0.5, H); g.lineTo(W * 0.05, H); g.closePath(); g.fill(); g.restore();
  }
  // puddle ripples
  g.strokeStyle = 'rgba(220,235,255,0.5)'; g.lineWidth = 2;
  for (const r of S.ripples) { g.globalAlpha = (1 - r.t / 0.9) * 0.7; g.beginPath(); g.ellipse(r.x, r.y, 6 + r.t * 40, 2 + r.t * 10, 0, 0, TAU); g.stroke(); }
  g.globalAlpha = 1;
  for (const b of S.birds) { g.save(); g.translate(b.x, b.y + Math.sin(b.t * 3) * 10); g.strokeStyle = '#4a3a30'; g.lineWidth = 4; g.lineCap = 'round'; const f = Math.sin(b.t * 14) * 8; g.beginPath(); g.moveTo(-14, -f); g.quadraticCurveTo(-6, -4, 0, 2); g.quadraticCurveTo(6, -4, 14, -f); g.stroke(); g.restore(); }

  // world
  const z = S.cam.z * (1 + (S.cam.zb || 0));
  g.setTransform(z, 0, 0, z, 360 - S.cam.x * z, S.anchorY - S.cam.y * z);
  const shift = -S.panK * W;
  g.save(); g.translate(shift, 0);
  drawStation(P, true);
  if (S.F) {
    drawFamily(g, S.F);
    if (P.held) drawPet(g, P, A.get('looks_atlas'));
  }
  g.restore();
  if (S.next) { g.save(); g.translate(shift, 0); drawStation(S.next, false); g.restore(); }
  drawTool();
  FX.draw(g, tune('fx.glowMax'));

  // screen-space overlays
  g.setTransform(1, 0, 0, 1, 0, 0);
  // rain on top
  const ra = 1 - h;
  if (ra > 0.02) { g.strokeStyle = `rgba(210,225,245,${0.38 * ra})`; g.lineWidth = 2.5; g.beginPath(); for (const d of S.rain) { g.moveTo(d.x, d.y); g.lineTo(d.x - d.l * 0.18, d.y + d.l); } g.stroke(); }
  // vignette (warm) and letterbox during beats
  const vg = g.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.75);
  vg.addColorStop(0, 'rgba(60,30,10,0)'); vg.addColorStop(1, `rgba(60,30,10,${0.18 + (S.beat ? 0.08 : 0)})`); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (S.beat && S.beat.kind === 'adopt') { const p = S.beat.t / S.beat.dur, a = Math.sin(Math.PI * clamp(p)); g.fillStyle = '#1d120a'; g.fillRect(0, 0, W, H * 0.06 * a); g.fillRect(0, H - H * 0.06 * a, W, H * 0.06 * a); }

  drawHUD();
  if (S.cards) drawCards();
  if (S.praise) drawPraise();
  if (S.ribbon) drawRibbon();
  if (S.sticker) drawSticker();
  if (S.card) drawCard();
  drawSpot();
  drawIdleHint();
  if (S.toast) drawToast();
  if (S.panel) drawPanel();
}

function drawStation(P, current) {
  const f = P.free;
  // obstacles behind or around the pet
  if (f.kind === 'box') {
    const im = A.get('obj_box'); if (im) {
      const bw = P.cw * P.s * 1.15, bh = bw * (im.height / im.width);
      const gone = f.done ? easeOut(clamp(f.t / 0.7)) : 0;
      const x = P.x - bw / 2 - gone * 420, y = P.y - bh + 30 + gone * 40;
      g.save(); g.globalAlpha = 1 - gone; g.translate(x + bw / 2, y + bh); g.rotate(-gone * 0.6); g.translate(-(x + bw / 2), -(y + bh));
      if (!f.done) { const wob = Math.sin(S.t * 3) * 0.01; g.translate(x + bw / 2, y + bh); g.rotate(wob); g.translate(-(x + bw / 2), -(y + bh)); }
      g.drawImage(im, x, y, bw, bh); g.restore();
      // inside the box nothing shows below its bottom edge
      g.save(); if (gone < 1) { g.beginPath(); g.rect(-4000, -4000, 8720, y + bh * 0.96 + 4000); g.clip(); }
      drawPet(g, P, A.get('looks_atlas')); g.restore();
      // the box front stays in front of the pet while it is inside
      if (gone < 1) {
        g.save(); g.globalAlpha = 1 - gone; g.translate(x + bw / 2, y + bh); g.rotate(-gone * 0.6); g.translate(-(x + bw / 2), -(y + bh));
        const sy0 = im.height * 0.4; g.drawImage(im, 0, sy0, im.width, im.height - sy0, x, y + bh * 0.4, bw, bh * 0.6); g.restore();
      }
      return;
    }
  }
  const hide = f.kind === 'car' && !f.done; // behind the car, nothing shows below its wheels
  if (hide) { g.save(); g.beginPath(); g.rect(-4000, -4000, 8720, P.y - 70 + 4000); g.clip(); }
  if (!P.held || !current) drawPet(g, P, A.get('looks_atlas'));
  if (hide) g.restore();
  if (f.kind === 'car') {
    const im = A.get('obj_car'); if (im && f.x > -1400) {
      const cw = 680, ch = cw * (im.height / im.width);
      g.drawImage(im, P.x - cw * 0.56 + f.x, P.y - ch + 20 + (f.done ? Math.sin(S.t * 30) * 2 : 0), cw, ch);
    }
  }
}

function drawTool() {
  const T0 = S.tool; if (!T0 || S.pan) return;
  const im = A.get(T0.kind); if (!im) return;
  const sz = { tool_sponge: 130, tool_shower: 170, tool_towel: 170, tool_dryer: 160 }[T0.kind] / S.cam.z * 1.0;
  const w = sz, h = sz * (im.height / im.width), k = backOut(T0.show);
  const rub = S.ptr.down ? Math.sin(S.t * 30) * 0.08 : Math.sin(S.t * 3) * 0.05;
  g.save(); g.translate(T0.x, T0.y); g.scale(k, k); g.rotate(rub);
  if (T0.kind === 'tool_shower') g.rotate(-0.2);
  g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
}

// ---------------------------------------------------------------- HUD drawing

function btn(r, ic, label, o = {}) {
  r = mirror(r);
  const [x, y, w, h] = r, sc = 1 + (o.bump || 0) * 0.12;
  g.save(); g.translate(x + w / 2, y + h / 2); g.scale(sc, sc); g.translate(-(x + w / 2), -(y + h / 2));
  pill(g, x, y, w, h, { r: 32 });
  icon(g, ic, x + w / 2, y + 44, 48);
  text(g, label, x + w / 2, y + h - 22, 22, w - 16, { min: 16 });
  if (o.ring != null) {
    g.lineWidth = 7; g.strokeStyle = 'rgba(90,52,24,0.18)'; g.beginPath(); g.arc(x + w / 2, y + 44, 34, 0, TAU); g.stroke();
    g.strokeStyle = o.ring >= 1 ? '#ff6f91' : '#ffb84a'; g.beginPath(); g.arc(x + w / 2, y + 44, 34, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(o.ring)); g.stroke();
  }
  if (o.badge) { g.fillStyle = '#ff4f6d'; g.beginPath(); g.arc(x + w - 12, y + 12, 15, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); text(g, o.badge, x + w - 12, y + 13, 20, 26, { color: '#fff' }); }
  g.restore();
}

function drawHUD() {
  const ap = S.firstTouch || S.t > 0.3 ? clamp((S.t - 0.0) / 0.3) : 0; if (ap <= 0) return;
  g.globalAlpha = ap;
  btn(homeRect(), 'home', T('ui.home'));
  btn(albumRect(), 'album', `${S.save.adopted.length}/40`, { bump: S.bump });
  // place pill: name + one long progress bar over the place's five pets (current pet fills as its steps go)
  const pr = placeRect(); pill(g, pr[0], pr[1], pr[2], pr[3], { r: 32 });
  text(g, T('ui.place.rainy'), pr[0] + pr[2] / 2, pr[1] + 34, 26, pr[2] - 40);
  const bx = pr[0] + 28, by = pr[1] + 64, bw = pr[2] - 56, bh = 26, seg = 5, gap = 8, sw = (bw - gap * (seg - 1)) / seg;
  const inPlace = S.save.adopted.length % 5;
  const curK = S.run ? (S.run.i + (S.run.done ? 0 : S.run.progress)) / S.run.steps.length : 0;
  for (let i = 0; i < seg; i++) {
    const x = bx + i * (sw + gap); g.fillStyle = 'rgba(90,52,24,0.16)'; rr(g, x, by, sw, bh, bh / 2); g.fill();
    let f = i < inPlace ? 1 : i === inPlace && S.adoptT == null ? curK : 0;
    if (S.adoptT != null && i === (inPlace + 4) % 5) f = 1;
    if (f > 0) { const gr = g.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#9be07a'); gr.addColorStop(1, '#4fb34f'); g.fillStyle = gr; rr(g, x, by, Math.max(bh, sw * f), bh, bh / 2); g.fill(); }
    g.lineWidth = 3; g.strokeStyle = INK; rr(g, x, by, sw, bh, bh / 2); g.stroke();
    if (isRtl()) { /* the bar reads right to left */ }
  }
  // goal line
  const key = goalKey();
  if (key && !S.card && !S.pan) {
    const gr0 = goalRect(); const str = T(key);
    g.font = `800 30px 'Baloo 2', system-ui, sans-serif`; const tw = Math.min(gr0[2] - 48, g.measureText(str).width + 64);
    const pulse = S.idle > tune('hint.idleS') ? 1 + Math.sin(S.t * 6) * 0.03 : 1;
    const x = (W - tw) / 2;
    g.save(); g.translate(W / 2, gr0[1] + 36); g.scale(pulse, pulse); g.translate(-W / 2, -(gr0[1] + 36));
    pill(g, x, gr0[1], tw, gr0[3], { top: '#ffffff', bottom: '#fff3d6' });
    text(g, str, W / 2, gr0[1] + 37, 30, tw - 40, { min: 24 });
    g.restore();
  }
  const giftK = S.save.gift.playS / giftNeed();
  btn(settingsRect(), 'gear', T('ui.settings'));
  btn(giftRect(), 'gift', T('ui.gift'), { ring: giftK, bump: giftK >= 1 ? 0.5 + 0.5 * Math.sin(S.t * 6) : S.giftPulse, badge: giftK >= 1 ? '!' : null });
  btn(hintRect(), 'hint', T('ui.hint'));
  if (S.tut && !S.save.tutorialDone && !S.card) { const r = mirror(skipRect()); pill(g, r[0], r[1], r[2], r[3]); text(g, T('ui.skip'), r[0] + r[2] / 2, r[1] + r[3] / 2 + 1, 26, r[2] - 32); }
  g.globalAlpha = 1;
}

function drawCards() {
  const C = S.cards, rs = cardRects(), atlas = A.get('looks_atlas');
  C.ids.forEach((id, i) => {
    const [x, y, w, h] = rs[i];
    const k = backOut(clamp((C.t - i * 0.08) / 0.4)); const off = (1 - k) * 300;
    const picked = C.picked === i, faded = C.picked >= 0 && !picked;
    g.save(); g.globalAlpha = faded ? 0.4 : 1; g.translate(0, off + (picked ? -20 : Math.sin(S.t * 3 + i) * 4));
    pill(g, x, y, w, h, { r: 28, top: picked ? '#fff3b0' : '#ffffff', bottom: picked ? '#ffd86a' : '#ffeccc' });
    const L = LOOKS.find((l) => l.id === id);
    if (atlas && L) { const s = Math.min((w - 40) / L.rect[2], 120 / L.rect[3]); const iw = L.rect[2] * s, ih = L.rect[3] * s; g.drawImage(atlas, L.rect[0], L.rect[1], L.rect[2], L.rect[3], x + (w - iw) / 2, y + 22 + (130 - ih) / 2, iw, ih); }
    text(g, T(L.label), x + w / 2, y + h - 34, 26, w - 24);
    if (C.fresh === id) { g.fillStyle = '#ff4f6d'; rr(g, x + w - 84, y - 14, 92, 40, 20); g.fill(); text(g, 'NEW', x + w - 38, y + 6, 22, 80, { color: '#fff' }); }
    g.restore();
  });
}

function drawPraise() {
  const p = S.praise, k = p.t;
  const sc = k < 0.25 ? backOut(k / 0.25) : 1, a = k > 1.1 ? 1 - (k - 1.1) / 0.3 : 1;
  g.save(); g.globalAlpha = clamp(a); g.translate(W / 2, S.playTop + 70 - Math.min(0.3, k) * 40); g.scale(sc, sc); g.rotate(-0.04);
  text(g, p.text, 0, 0, 64, W - 120, { color: '#ff8a3c', stroke: '#ffffff', strokeW: 14 });
  g.restore();
}

function drawRibbon() {
  const k = S.ribbon.t, a = k > 2.2 ? 1 - (k - 2.2) / 0.4 : 1, drop = backOut(clamp(k / 0.45));
  const y = S.playTop + 40 - (1 - drop) * 220;
  g.save(); g.globalAlpha = clamp(a);
  const w = 500, x = (W - w) / 2, h = 104;
  g.fillStyle = '#c23d5c'; g.beginPath(); g.moveTo(x - 40, y + 20); g.lineTo(x + 30, y + 20); g.lineTo(x + 30, y + h + 10); g.lineTo(x - 40, y + h + 10); g.lineTo(x - 14, y + h / 2 + 15); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(x + w + 40, y + 20); g.lineTo(x + w - 30, y + 20); g.lineTo(x + w - 30, y + h + 10); g.lineTo(x + w + 40, y + h + 10); g.lineTo(x + w + 14, y + h / 2 + 15); g.closePath(); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#ff7a9a'); gr.addColorStop(1, '#ff4f78');
  g.fillStyle = gr; rr(g, x, y, w, h, 22); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  text(g, T('ui.adopted'), W / 2, y + h / 2 + 3, 58, w - 60, { color: '#fff', stroke: '#8a2440', strokeW: 10 });
  g.restore();
}

function drawSticker() {
  const s = S.sticker, k = easeInOut(clamp(s.t / 0.75));
  const x = lerp(s.from[0], s.to[0], k), y = lerp(s.from[1], s.to[1], k) - Math.sin(k * Math.PI) * 160;
  const sz = lerp(200, 70, k);
  g.save(); g.translate(x, y); g.rotate(Math.sin(k * Math.PI) * 0.3);
  g.fillStyle = '#fff'; rr(g, -sz * 0.42, -sz * 0.55, sz * 0.84, sz * 1.1, 10); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.drawImage(s.img, -sz * 0.36, -sz * 0.5, sz * 0.72, sz * 0.96); g.restore();
}

function drawCard() {
  const C = S.card, [x, y, w, h] = cardRectFull(), k = backOut(clamp(C.t / 0.4));
  g.save(); g.translate(W / 2, y + h / 2); g.scale(k, k); g.rotate(-0.02); g.translate(-W / 2, -(y + h / 2));
  pill(g, x, y, w, h, { r: 26, top: '#ffffff', bottom: '#fff6e4' });
  const [px, py, pw, ph] = cardPhotoRect();
  g.save(); rr(g, px, py, pw, ph, 14); g.clip();
  const sky = g.createLinearGradient(0, py, 0, py + ph); sky.addColorStop(0, '#cfe9ff'); sky.addColorStop(1, '#fff1d6'); g.fillStyle = sky; g.fillRect(px, py, pw, ph);
  const s = Math.min(pw / 240, ph / 320), iw = 240 * s, ih = 320 * s, ix = px + (pw - iw) / 2, iy = py + ph - ih;
  const split = px + pw * C.wipe;
  g.save(); g.beginPath(); g.rect(px, py, split - px, ph); g.clip(); g.fillStyle = '#8796a8'; g.fillRect(px, py, pw, ph); g.drawImage(C.before, ix, iy, iw, ih); g.restore();
  g.save(); g.beginPath(); g.rect(split, py, px + pw - split, ph); g.clip(); g.drawImage(C.after, ix, iy, iw, ih); g.restore();
  g.restore();
  // divider and handle
  g.fillStyle = '#fff'; g.fillRect(split - 3, py, 6, ph);
  g.beginPath(); g.arc(split, py + ph / 2, 26, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.beginPath(); g.moveTo(split - 6, py + ph / 2 - 10); g.lineTo(split - 16, py + ph / 2); g.lineTo(split - 6, py + ph / 2 + 10); g.fill();
  g.beginPath(); g.moveTo(split + 6, py + ph / 2 - 10); g.lineTo(split + 16, py + ph / 2); g.lineTo(split + 6, py + ph / 2 + 10); g.fill();
  g.lineWidth = 5; g.strokeStyle = INK; rr(g, px, py, pw, ph, 14); g.stroke();
  const tag = (str, tx, col) => { g.font = "800 22px 'Baloo 2', sans-serif"; const tw = g.measureText(str).width + 28; pill(g, tx - tw / 2, py + 14, tw, 40, { top: col, bottom: col, lw: 3 }); text(g, str, tx, py + 35, 22, tw - 16, { color: '#fff' }); };
  tag(T('ui.before'), px + 70, '#7f8ea3'); tag(T('ui.after'), px + pw - 70, '#ff8a3c');
  const b = cardButtons();
  pill(g, b.share[0], b.share[1], b.share[2], b.share[3], { r: 30, top: '#7fd0ff', bottom: '#3fa9e8' });
  icon(g, 'share', b.share[0] + 44, b.share[1] + BTN / 2, 34, '#fff'); text(g, T('ui.share'), b.share[0] + b.share[2] / 2 + 22, b.share[1] + BTN / 2 + 2, 30, b.share[2] - 84, { color: '#fff', min: 20 });
  pill(g, b.next[0], b.next[1], b.next[2], b.next[3], { r: 30, top: '#9be07a', bottom: '#4fb34f' });
  icon(g, 'next', b.next[0] + b.next[2] - 36, b.next[1] + BTN / 2, 30, '#fff'); text(g, T('ui.next'), b.next[0] + b.next[2] / 2 - 16, b.next[1] + BTN / 2 + 2, 30, b.next[2] - 76, { color: '#fff', min: 20 });
  if (!C.held) { const rem = clamp(1 - (C.t - 0) / C.auto); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(b.next[0] + b.next[2] - 36, b.next[1] + BTN / 2, 26, -Math.PI / 2, -Math.PI / 2 + TAU * rem); g.stroke(); }
  g.restore();
}

function drawToast() {
  const tt = S.toast, k = tt.t, a = k > (tt.big ? 1.8 : 0.9) ? 0 : 1;
  const r = giftRect(); const y = r[1] - 70 - Math.min(0.3, k) * 60;
  g.save(); g.globalAlpha = a || clamp(1 - (k - (tt.big ? 1.8 : 0.9)) / 0.3);
  g.font = "800 28px 'Baloo 2', sans-serif"; const w = Math.max(160, g.measureText(tt.text).width + (tt.look ? 140 : 60));
  pill(g, (W - w) / 2, y - 36, w, 72, { top: '#ffffff', bottom: '#fff0d0' });
  if (tt.look) { const L = LOOKS.find((l) => l.id === tt.look), atlas = A.get('looks_atlas'); if (atlas) { const s = 54 / L.rect[3]; g.drawImage(atlas, L.rect[0], L.rect[1], L.rect[2], L.rect[3], (W - w) / 2 + 24, y - 27, L.rect[2] * s, 54); } }
  text(g, tt.text, W / 2 + (tt.look ? 40 : 0), y + 1, 28, w - 60);
  g.restore();
}

function drawPanel() {
  const P0 = S.panel, [x, y, w, h] = panelRect(), k = backOut(clamp(P0.t / 0.3));
  g.fillStyle = `rgba(30,18,8,${0.45 * clamp(P0.t / 0.2)})`; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-W / 2, -H / 2);
  pill(g, x, y, w, h, { r: 32 });
  if (P0.kind === 'settings') {
    const pf = S.save.prefs;
    text(g, T('ui.settings'), W / 2, y + 64, 40, w - 80);
    for (const row of settingsRows()) {
      const [rx, ry, rw, rh] = row.r;
      const label = { music: 'ui.music', sounds: 'ui.sounds', haptics: 'ui.haptics', reduceMotion: 'ui.motion', lang: 'ui.language' }[row.k];
      text(g, T(label), isRtl() ? rx + rw - 8 : rx + 8, ry + rh / 2, 30, rw * 0.5, { align: isRtl() ? 'right' : 'left' });
      const val = row.k === 'lang' ? T('lang.name') : pf[row.k] ? T('ui.on') : T('ui.off');
      const on = row.k === 'lang' || pf[row.k];
      const tw = 220, tx = isRtl() ? rx : rx + rw - tw;
      pill(g, tx, ry + 8, tw, rh - 16, { top: on ? '#9be07a' : '#e3d8c6', bottom: on ? '#4fb34f' : '#cbbca6', r: 40 });
      text(g, val, tx + tw / 2, ry + rh / 2 + 2, 28, tw - 32, { color: on ? '#fff' : INK });
    }
  } else {
    // the album: five stickers per place row, rescued pets in their look, the rest as silhouettes
    text(g, T('ui.rescued', { n: S.save.adopted.length }), W / 2, y + 56, 40, w - 80);
    const cols = 5, gap = 16, sw = (w - 64 - gap * (cols - 1)) / cols, sh = sw * 1.3, top = y + 110;
    P0.maxScroll = Math.max(0, 8 * (sh + gap) + 40 - (h - 110 - BTN - 64));
    g.save(); g.beginPath(); g.rect(x + 8, top - 8, w - 16, h - 110 - BTN - 40); g.clip();
    const done = {}; for (const a of S.save.adopted) done[a.id] = a;
    for (let i = 0; i < 40; i++) {
      const c = i % cols, r = Math.floor(i / cols), sx = x + 32 + c * (sw + gap), sy = top + r * (sh + gap) - S.albumScroll;
      const def = PETS[i];
      g.fillStyle = done[def && def.id] ? '#fffdf6' : 'rgba(90,52,24,0.1)'; rr(g, sx, sy, sw, sh, 14); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(90,52,24,0.45)'; g.stroke();
      if (def && def.art && A.get(def.art)) {
        const im = A.get(def.art), s = Math.min((sw - 16) / im.width, (sh - 44) / im.height);
        g.save(); if (!done[def.id]) { g.globalAlpha = 0.25; g.filter = 'brightness(0)'; }
        g.drawImage(im, sx + (sw - im.width * s) / 2, sy + 8, im.width * s, im.height * s); g.restore(); g.filter = 'none';
        if (done[def.id]) text(g, def.name, sx + sw / 2, sy + sh - 20, 20, sw - 8);
      } else { icon(g, 'paw', sx + sw / 2, sy + sh / 2 - 8, 40, 'rgba(90,52,24,0.3)'); }
    }
    g.restore();
  }
  const cr = closeRect(); pill(g, cr[0], cr[1], cr[2], cr[3], { top: '#ffd27a', bottom: '#ff9a3c' }); text(g, T('ui.close'), cr[0] + cr[2] / 2, cr[1] + cr[3] / 2 + 2, 30, cr[2] - 32);
  g.restore();
}

function drawSpot() {
  const s = spotTarget(); if (!s) { S.spotA = Math.max(0, (S.spotA || 0) - S.dt * 4); return; }
  S.spotA = Math.min(1, (S.spotA || 0) + S.dt * 3);
  let [x, y, w, h] = s.rect; const pad = 16; x -= pad; y -= pad; w += pad * 2; h += pad * 2;
  x = clamp(x, 8, W - 16); y = clamp(y, S.playTop - 8, H - 16); w = Math.min(w, W - 8 - x); h = Math.min(h, S.playBot + 8 - y);
  const a = 0.55 * S.spotA;
  // dim everything except a soft rounded cutout
  g.save(); g.fillStyle = `rgba(20,12,6,${a})`; g.beginPath(); g.rect(0, 0, W, H); rr(g, x, y, w, h, 40); g.fill('evenodd');
  g.strokeStyle = `rgba(255,255,255,${0.8 * S.spotA})`; g.lineWidth = 5; g.setLineDash([16, 12]); g.lineDashOffset = -S.t * 40; rr(g, x, y, w, h, 40); g.stroke(); g.setLineDash([]);
  g.restore();
  // the hint bubble, above or below the cutout
  const str = T(s.key); g.font = "800 30px 'Baloo 2', sans-serif"; const tw = Math.min(W - 80, g.measureText(str).width + 60);
  const by = y > S.playTop + 120 ? y - 92 : Math.min(y + h + 20, S.playBot - 80);
  g.globalAlpha = S.spotA; pill(g, (W - tw) / 2, by, tw, 72, { top: '#ffffff', bottom: '#fff3d6' }); text(g, str, W / 2, by + 37, 30, tw - 40, { min: 22 }); g.globalAlpha = 1;
  drawHandFor(s.hand, [x, y, w, h]);
}

function drawHandFor(kind, r) {
  const t = S.t, [x, y, w, h] = r;
  if (kind === 'tap' || kind === 'tapCard') { const cx = kind === 'tapCard' ? x + w / 2 : x + w * 0.55, cy = y + h * (kind === 'tapCard' ? 0.2 : 0.5); const p = Math.max(0, Math.sin(t * 5)); hand(g, cx + 10, cy + 10 - p * 22, 110, p); if (p > 0.95) { g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 30, 0, TAU); g.stroke(); } }
  if (kind === 'rub') { const cx = x + w / 2 + Math.sin(t * 5) * w * 0.25, cy = y + h * 0.45 + Math.sin(t * 10) * 14; hand(g, cx, cy, 110, 0.5); }
  if (kind === 'drag' && S.tool) {
    const [tx, ty] = worldToScreen(S.tool.x, S.tool.y); const b = boxToScreen(bounds(S.P)); const ex = b[0] + b[2] * 0.5, ey = b[1] + b[3] * 0.5;
    const k = (t * 0.7) % 1, e = easeInOut(clamp(k * 1.3));
    g.save(); g.setLineDash([10, 12]); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 6; g.beginPath(); g.moveTo(tx, ty + 40); g.lineTo(ex, ey); g.stroke(); g.restore();
    hand(g, lerp(tx, ex, e), lerp(ty + 40, ey, e), 110, 0.6);
  }
}

function drawIdleHint() {
  if (S.panel || S.card || S.pan || spotTarget()) return;
  const show = S.hintForce > 0 || (S.idle > tune('hint.idleS') && S.firstTouch);
  if (!show) return;
  const P = S.P;
  if (S.phase === 'mud' && P.dirtCov) { const c = P.dirtCov.remainingCentre(); if (c) { const [wx, wy] = toWorld(P, c[0], c[1]); const [sx, sy] = worldToScreen(wx, wy); hand(g, sx + Math.sin(S.t * 6) * 40, sy, 100, 0.5); } }
  else if (S.phase === 'rinse' || S.phase === 'fluff') drawHandFor(S.phase === 'rinse' ? 'drag' : 'rub', boxToScreen(bounds(P)));
  else if (S.phase === 'free') drawHandFor('tap', boxToScreen(bounds(P)));
  else if (S.phase === 'look' && S.cards) { const rs = cardRects(); drawHandFor('tapCard', rs[1]); }
  else if (S.phase === 'adopt' && S.F && familyReady()) drawHandFor('tap', boxToScreen(armsBox(S.F)));
}

/** Debug hooks for automated checks. */
export const debug = { state: () => S, worldToScreen: (x, y) => worldToScreen(x, y), bounds: () => bounds(S.P), cardRects, cardButtons: () => cardButtons(), giftRect, homeRect };
