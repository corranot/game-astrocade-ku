// PROTOTYPE - NOT FOR PRODUCTION
// Genre: step-by-step food maker / rolled ice cream ASMR for kids (ages 5-12), one finger.
// Ice Cream Roll Art: pour the milk on an ice-cold steel plate, add and chop fruit, spread it thin, draw on it with
// syrup, freeze it, then scrape it into real spiral rolls that carry your drawing inside, stand them in a cup, add
// toppings and serve cute animal customers for stars and coins. Coins unlock flavours, fruit, toppings and syrups.
// Modules: logic.js (rules), roll.js (spiral math), sheet.js (the painted cream sheet), scene.js (the 3D stall).
/* global THREE */ // Three.js r187, loaded by index.html (import map) and set on window before run()
import * as R from './logic.js';
import { createSheet, RECT, stencilPath } from './sheet.js';
import { createScene, PW } from './scene.js';
import { spiralTheta } from './roll.js';
import { boxAdd, boxFill, keepTasks, taskAdd, taskNext, takeDaily, dailyNext, cleanRetain, mergeRetain } from './retain.js';

const LANGS = ['en', 'ar', 'es', 'fr', 'vi', 'hi', 'bn', 'id'];
const FULL = ['pour', 'fruit', 'chop', 'spread', 'draw', 'freeze', 'roll', 'cup', 'topping', 'serve'];
const HOOK = ['roll', 'cup', 'topping', 'serve'];
const STEP_ICONS = { pour: '🥛', fruit: '🍓', chop: '🔪', spread: '🌀', draw: '🎨', freeze: '❄️', roll: '🍥', topping: '🍒' };
const buzz = (kind) => { try { lib.haptics.play(kind); } catch (e) { /* no vibration here */ } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- sound: recorded ASMR clips, synthesised stand-ins
const Sound = (() => {
  let ctx = null, master = null, muted = false, noise = null; const buf = {}, gain = {}; let asked = false;
  const ensure = () => { if (ctx) return ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination); } catch (e) { ctx = null; } return ctx; };
  function load(cfg) {
    if (asked || !ctx) return; asked = true;
    for (const [id, [skip, peak]] of Object.entries(cfg.sounds || {})) {
      gain[id] = { skip, k: Math.pow(10, (-3 - peak) / 20) };
      let a = null; try { a = lib.getAsset(id); } catch (e) { /* no asset map */ }
      if (!a || !a.url) continue;
      fetch(a.url).then((r) => r.arrayBuffer()).then((d) => ctx.decodeAudioData(d)).then((b) => { buf[id] = b; }).catch(() => { /* stays synthesised */ });
    }
  }
  function synth(kind) {
    if (!ctx) return; const t = ctx.currentTime;
    if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (kind === 'sfx_winter') {
      // A tiny warm, bell-like winter arpeggio, synthesised locally so no new audio request is made.
      [659.25, 783.99, 987.77, 1174.66].forEach((hz, i) => {
        const start = t + i * 0.095, o = ctx.createOscillator(), g = ctx.createGain(); o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.setValueAtTime(hz, start); o.connect(g).connect(master);
        g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(0.11, start + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, start + 0.42); o.start(start); o.stop(start + 0.45);
      });
      return;
    }
    const o = ctx.createOscillator(), g = ctx.createGain(); o.connect(g).connect(master);
    const f = { sfx_pop: [520, 900, 0.09], sfx_coin: [988, 1480, 0.18], sfx_win: [523, 1046, 0.5], sfx_chop: [180, 90, 0.06] }[kind] || [300, 200, 0.08];
    o.type = kind === 'sfx_coin' || kind === 'sfx_win' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f[0], t); o.frequency.exponentialRampToValueAtTime(f[1], t + f[2]);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + f[2] + 0.05); o.start(t); o.stop(t + f[2] + 0.08);
  }
  /** Play clip id once at volume vol and speed rate. */
  function play(id, vol = 0.6, rate = 1) {
    if (!ctx || muted) return;
    if (!buf[id]) { synth(id); return; }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[id]; s.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
    g.gain.value = vol * (gain[id] ? gain[id].k : 1); s.connect(g).connect(master); s.start(0, gain[id] ? gain[id].skip : 0);
  }
  /** A looping clip that runs while `on` is true; returns a setter. */
  function loop(id, vol = 0.5) {
    let src = null, g = null;
    return (on) => {
      if (on && !src && ctx && !muted && buf[id]) { src = ctx.createBufferSource(); g = ctx.createGain(); src.buffer = buf[id]; src.loop = true; src.loopStart = gain[id] ? gain[id].skip : 0; g.gain.value = vol * (gain[id] ? gain[id].k : 1); src.connect(g).connect(master); src.start(0, src.loopStart); }
      else if ((!on || muted) && src) { try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); src.stop(ctx.currentTime + 0.2); } catch (e) { /* already stopped */ } src = null; }
    };
  }
  return {
    unlock(cfg) { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); load(cfg); },
    play, loop, get muted() { return muted; }, setMuted(v) { muted = !!v; },
    suspend(v) { if (!ctx) return; if (v) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); },
    get ready() { return Object.keys(buf).length; },
  };
})();

let app = null, pendingMode = null;
function showRetry() {
  const root = document.getElementById('app') || document.body;
  if (window.__load) window.__load.done();
  root.innerHTML = '<button style="position:absolute;inset:0;margin:auto;width:40%;aspect-ratio:1;border-radius:50%;border:6px solid #5b2a4a;background:#ff6fa8;color:#fff;font-size:12vmin;cursor:pointer" aria-label="Retry">↻</button>';
  root.querySelector('button').onclick = () => location.reload();
}
function run(mode) {
  // the host may call run() before Three.js has arrived from the CDN: start as soon as it is there
  if (!window.THREE) {
    const first = pendingMode === null; pendingMode = mode;
    if (first) {
      window.addEventListener('three-ready', () => { const m = pendingMode; pendingMode = null; run(m); }, { once: true });
      setTimeout(() => { if (!window.THREE) showRetry(); }, 12000); // never a blank screen forever
    }
    return;
  }
  if (app) app.destroy();
  try { app = startGame(mode === 'edit' ? 'edit' : 'play'); } catch (e) { app = null; console.error(e); showRetry(); return; }
  window.__game = app.debug;
}

function startGame(mode) {
  const cfg = window.gameConfig || {};
  if (window.__load) window.__load.step(70);
  const root = document.getElementById('app') || document.body;
  root.innerHTML = HTML;
  const $ = (id) => root.querySelector('#' + id);
  const qs = new URLSearchParams(location.search);
  const speed = Number(qs.get('speed')) || 1;
  let alive = true, raf = 0, last = performance.now();

  // ---- language
  let lang = R.detectLang(typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : [], LANGS);
  const T = (k) => ((cfg.strings[lang] || {})[k] || cfg.strings.en[k] || k);
  const setDir = () => { root.dir = lang === 'ar' ? 'rtl' : 'ltr'; root.lang = lang; };
  setDir();

  // ---- save (one slot, read before any write)
  const save = { coins: 0, cups: 0, owned: [], learned: {}, lastDaily: 0, lang: null, muted: false, shelf: [], cupStyle: 'pink', todayDone: 0, winterTrials: [], rt: null, book: [], bookDone: false };
  const RC = cfg.retain; save.rt = cleanRetain(RC, null); keepTasks(RC, save.rt);
  const snaps = []; // photos of this session's cups (the save keeps only the recipes)
  let saveLoaded = false;
  const persist = () => { if (mode === 'play' && saveLoaded) Promise.resolve().then(() => lib.saveUserGameState(JSON.parse(JSON.stringify(save)))).catch(() => {}); };
  const postScore = () => { if (mode === 'play' && saveLoaded) Promise.resolve().then(() => lib.addPlayerScoreToLeaderboard(save.cups)).catch(() => {}); };

  // ---- scene
  const sheet = createSheet();
  const scene = createScene($('cv'), cfg, sheet);
  const thumbs = scene.thumbs();
  const custImg = {};
  for (const id of cfg.customers) { let a = null; try { a = lib.getAsset(id); } catch (e) { /* none */ } if (a && a.url) custImg[id] = a.url; }
  { let a = null; try { a = lib.getAsset('shop_bg'); } catch (e) { /* none */ } if (a && a.url) $('shop').style.backgroundImage = `url("${a.url}")`; }

  // ---- state
  const rng = R.mulberry32((Date.now() & 0xffff) || 1);
  let S = null;
  const loops = { pour: Sound.loop('sfx_pour', 0.55), freeze: Sound.loop('sfx_freeze', 0.6) };
  const syrupById = Object.fromEntries(cfg.syrups.map((s) => [s.id, s]));
  const fruitById = Object.fromEntries(cfg.fruits.map((f) => [f.id, f]));
  const baseById = Object.fromEntries(cfg.bases.map((b) => [b.id, b]));
  const owned = (list, id) => { const it = (cfg[list] || []).find((x) => x.id === id); return !!it && (!it.cost || save.owned.includes(id) || (S && S.trial.includes(id))); };
  const winterTrialIds = new Set(['hotcocoa', 'peppermint', 'gingerbread', 'snowflakes', 'snowy']);
  const winterLabelIds = new Set(['hotcocoa', 'peppermint', 'gingerbread', 'marshmallow', 'snowflakes', 'snowy']);
  const winterCup = (cup) => !!cup && (cup.order?.winter || winterTrialIds.has(cup.made?.base) || (cup.made?.toppings || []).some((id) => id === 'snowflakes' || id === 'marshmallow') || cup.style === 'snowy');

  function newCup() {
    const n = save.cups, today = R.dayNum(new Date());
    let order = R.makeOrder(cfg, save.owned, n, rng);
    // once a day (from the third cup, never on a VIP cup) the order is today's special, the same for everyone
    if (saveLoaded && n >= 2 && !order.special && (Number(save.todayDone) || 0) < today) order = R.dailyOrder(cfg, today);
    // every few cups a named recipe from the book not learned yet (waits for the save, where the book lives)
    if (saveLoaded && !order.special) order = R.recipeOrder(cfg, save.owned, save.book, n) || order;
    S = {
      n, order, steps: n === 0 ? HOOK : FULL, si: 0, step: null, t: 0, idle: 0, busy: false, trial: [],
      made: { base: order.base, fruits: [], pour: 0, cover: 0, rolls: 1, toppings: [], art: null },
      pouring: false, at: null, chopT: 0, combo: 0, syrup: cfg.syrups[0].id, stencil: null, drawing: false, freezing: false,
      lane: null, rolled: 0, hops: [], show: 0, served: false, result: null, scrapeT: 0, squeezeT: 0, fleck: null, mix: null,
      tune: R.tuned(cfg, save.learned, n), style: null,
    };
    applyStyle(save.cupStyle);
    scene.setCreamFlavor(S.made.base);
    sheet.reset(n + 1); scene.clearFruit(); scene.clearLanes(); scene.clearToppings();
    // the cup comes out when the rolls are ready for it
    scene.cup.visible = false; scene.cup.position.copy(scene.cupHome); scene.cup.rotation.set(0, 0, 0); scene.cup.scale.setScalar(1);
    scene.frostMat.opacity = S.order.winter ? 0.045 : 0; scene.setCreamFlavor(S.made.base); scene.pose('plate'); scene.orbit(false);
    for (const t of [scene.jug, scene.stream, scene.spatA, scene.spatB, scene.scraper, scene.bottle]) t.visible = false;
    if (n === 0) {
      const col = R.creamColour(cfg, 'strawberry', ['strawberry']);
      sheet.preset(col, fruitById.strawberry.flesh, syrupById.chocsyrup.color, 'heart'); S.creamCol = col; scene.setCreamFlavor('strawberry');
      S.made = { base: 'strawberry', fruits: ['strawberry', 'strawberry', 'strawberry'], pour: 1, cover: 1, rolls: 1, toppings: [], art: 'heart' };
      scene.frostMat.opacity = 0.15; scene.creamMat.roughness = 0.8;
    }
    $('panel').hidden = true;
    renderOrder(); setMood(0); go(0); renderGoals();
    if (order.special) { pop(T(order.special), 'gold'); Sound.play('sfx_coin', 0.5, 1.2); }
    else if (order.winter) pop(T('winterOrder'), 'blue');
  }
  /** Paint the cup with a style (a free try counts for this cup only). */
  function applyStyle(id) {
    const st = (cfg.cupStyles || []).find((c) => c.id === id) || (cfg.cupStyles || [])[0];
    if (!st || (S && S.style === st.id)) return;
    if (S) S.style = st.id; scene.paintStripes(st.cols, st.id);
  }

  // ---------------------------------------------------------------- steps
  function go(i) {
    S.si = i; S.step = S.steps[i]; S.t = 0; S.idle = 0; S.busy = false; S.wait = undefined; S.slow = false;
    // a finger still down from the last step starts nothing in this one
    S.pouring = S.spreading = S.drawing = S.freezing = S.holdBtn = false; S.lane = null; sheet.lift(); loops.pour(false); loops.freeze(false);
    if (window.__trace) window.__trace.push([S.n, S.step, Math.round(performance.now()), new Error().stack.split('\n')[2].trim()]);
    hideHint(); $('bar').hidden = true; $('action').hidden = true; $('hold').hidden = true; setTray([]);
    for (const t of [scene.jug, scene.stream, scene.spatA, scene.spatB, scene.scraper, scene.bottle]) t.visible = false;
    renderSteps(); renderOrder();
    const st = S.step;
    banner(st === 'serve' ? '' : T(st));
    if (st === 'pour') { setTray(cfg.bases.map((b) => ({ id: b.id, list: 'bases', html: bottleIcon(b.color), on: b.id === S.made.base }))); scene.jug.visible = true; jugColour(); showBar(0); }
    if (st === 'fruit') setTray(trayList('fruits').map((f) => ({ id: f.id, list: 'fruits', img: thumbs[f.id] })));
    if (st === 'chop') { scene.spatA.visible = scene.spatB.visible = true; }
    if (st === 'spread') { S.mix = S.creamCol = R.creamColour(cfg, S.made.base, S.made.fruits); S.fleck = (fruitById[S.made.fruits[0]] || cfg.fruits[0]).flesh; scene.spatA.visible = true; scene.spatB.visible = false; showBar(0); }
    if (st === 'draw') {
      // start with the syrup that stands out most on this cream
      S.syrup = R.bestSyrup(cfg, S.mix || R.creamColour(cfg, S.made.base, S.made.fruits), cfg.syrups.filter((x) => owned('syrups', x.id)).map((x) => x.id), S.made.base === 'chocolate' ? ['chocsyrup'] : []);
      setTray([...cfg.syrups.map((s) => ({ id: s.id, list: 'syrups', html: dropIcon(s.color), on: s.id === S.syrup })), ...cfg.stencils.map((id) => ({ id, list: 'stencils', html: stencilIcon(id) }))]);
      showAction(T('done'), () => go(S.si + 1)); scene.bottle.visible = true; bottleColour();
    }
    if (st === 'freeze') { $('hold').hidden = false; fitAll([$('hold').querySelector('.lbl')]); showBar(0); }
    if (st === 'roll') { scene.spatA.visible = scene.spatB.visible = false; scene.buildLanes(); scene.cup.visible = true; S.cupIn = 0; S.stand = []; }
    if (st === 'cup') { startCup(); setMood(3); }
    if (st === 'topping') { setTray(trayList('toppings').map((t) => ({ id: t.id, list: 'toppings', img: thumbs['t_' + t.id] }))); }
    if (st === 'serve') startServe();
  }
  const next = (delay = 0.5) => { S.busy = true; S.wait = delay; };
  /** What a tray shows: everything the player can use, then the cheapest locked ones as teasers, six at most. */
  function trayList(list) {
    const all = cfg[list] || [], open = all.filter((it) => owned(list, it.id)), shut = all.filter((it) => !owned(list, it.id)).sort((a, b) => a.cost - b.cost);
    const requested = list === 'toppings' ? (S.order.toppings || []) : list === 'bases' ? [S.order.base] : [];
    const required = requested.map((id) => all.find((it) => it.id === id)).filter((it) => it && !open.some((x) => x.id === it.id));
    const rest = shut.filter((it) => !required.some((x) => x.id === it.id));
    return [...open, ...required, ...rest.slice(0, Math.max(0, 6 - open.length - required.length))];
  }

  /** Pop a big word at eye level (centre of the plate area). */
  function pop(text, cls = '') {
    // one big word at a time: a new one replaces what is still showing (two overlapping words read as garbage)
    for (const old of [...$('pops').children]) if (!old.classList.contains('small') || cls !== 'small') old.remove();
    const el = document.createElement('div'); el.className = 'pop out ' + cls; el.textContent = text; $('pops').appendChild(el);
    const len = [...text].length; if (len > 11) el.style.fontSize = `calc(var(--u)*${Math.max(34, Math.round((cls === 'small' ? 50 : 76) * 11 / len))}px)`;
    setTimeout(() => el.remove(), 1100);
  }

  // ---------------------------------------------------------------- input
  let pid = null;
  function down(e) {
    if (mode !== 'play' || !S) return;
    Sound.unlock(cfg);
    if (e.target && e.target.closest && e.target.closest('button')) return; // buttons keep their own click (no capture)
    // a new press ends any tracked one, even with the same id (a lost pointerup)
    if (pid !== null) up({ pointerId: pid });
    pid = e.pointerId; try { root.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ }
    S.idle = 0; hideHint();
    const p = scene.pick(e.clientX, e.clientY); S.at = p;
    const on = p && p.u > 0.02 && p.u < 0.98 && p.v > 0.02 && p.v < 0.98;
    const st = S.step;
    if (S.busy) return;
    if (st === 'pour' && on) S.pouring = true;
    if (st === 'chop' && on) chop(p);
    if (st === 'spread' && on) { S.spreading = true; spreadAt(p); }
    if (st === 'draw' && on && !S.stencil) { S.drawing = true; sheet.lift(); drawAt(p); }
    if (st === 'freeze' && on) S.freezing = true;
    if (st === 'roll' && on) grabLane(p);
  }
  function move(e) {
    if (e.pointerId !== pid || !S) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs.length ? evs : [e]) {
      const p = scene.pick(ev.clientX, ev.clientY); if (!p) continue; S.at = p;
      if (S.spreading) spreadAt(p);
      if (S.drawing) drawAt(p);
      if (S.lane) dragLane(p);
    }
    S.idle = 0;
  }
  function up(e) {
    if (e.pointerId !== pid) return; pid = null;
    if (!S) return;
    if (S.pouring) { S.pouring = false; endPour(); }
    if (S.spreading) { S.spreading = false; sheet.lift(); }
    if (S.drawing) { S.drawing = false; sheet.lift(); }
    S.freezing = false;
    if (S.lane) { S.lane.auto = true; S.lane = null; }
  }

  // ---- pour
  function jugColour() { const c = baseById[S.made.base].color; scene.jug.userData.liquid.material.color.set(c); scene.stream.material.color.set(c); }
  function updatePour(dt) {
    const pouring = S.pouring && !S.busy && S.at;
    loops.pour(pouring);
    const target = S.at ? { u: clamp(S.at.u, 0.25, 0.75), v: clamp(S.at.v, 0.25, 0.75) } : { u: 0.5, v: 0.5 };
    const wp = scene.uvToWorld(target.u, target.v);
    const jug = scene.jug; const tilt = pouring ? -1.15 : -0.25;
    jug.rotation.z += (tilt - jug.rotation.z) * Math.min(1, dt * 10);
    const goal = new THREE.Vector3(wp.x - 0.7, pouring ? 1.05 : 1.25, wp.z + 0.25);
    jug.position.lerp(goal, Math.min(1, dt * 12));
    jug.userData.liquid.scale.y = Math.max(0.15, 1 - S.made.pour / cfg.pour.max);
    if (pouring) {
      S.made.pour = Math.min(cfg.pour.max, S.made.pour + S.tune.pourRate * dt);
      const rad = cfg.pour.blob + cfg.pour.blobGrow * Math.min(1, S.made.pour);
      sheet.pourAt(target.u + (Math.random() - 0.5) * 0.02, target.v + (Math.random() - 0.5) * 0.02, baseById[S.made.base].color, rad);
      sheet.compose();
      jug.updateMatrixWorld();
      const spout = jug.localToWorld(new THREE.Vector3(0.5, 0.86, 0)); const end = new THREE.Vector3(wp.x, 0.02, wp.z);
      const mid = spout.clone().add(end).multiplyScalar(0.5), len = spout.distanceTo(end);
      scene.stream.visible = true; scene.stream.position.copy(mid); scene.stream.scale.set(1 + Math.sin(S.t * 30) * 0.08, len, 1);
      scene.stream.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), spout.clone().sub(end).normalize());
      showBar(S.made.pour / cfg.pour.max);
      if (S.made.pour >= cfg.pour.max) { S.pouring = false; endPour(); }
    } else scene.stream.visible = false;
  }
  function endPour() {
    scene.stream.visible = false; loops.pour(false);
    const p = S.made.pour, b = cfg.pour.band;
    if (p < b[0]) { if (p > 0.05) pop(T('more')); return; }
    if (p <= b[1]) { count('pour', 1); pop(T('perfect'), 'gold'); buzz('success'); Sound.play('sfx_coin', 0.4); scene.sparkle(new THREE.Vector3(0, 0.3, 0), 16); react(2, '✨'); }
    else { pop(T('tooMuch')); buzz('tick'); react(2, '😮'); }
    learn('pour'); next(0.7);
  }

  // ---- fruit
  function slotUV(k, n) {
    if (n === 3) return [[0.36, 0.42], [0.64, 0.42], [0.5, 0.64]][k];
    return [[0.37, 0.4], [0.63, 0.4], [0.37, 0.63], [0.63, 0.63]][k] || [0.5, 0.5];
  }
  const totalPieces = () => S.order.fruits.length * R.piecesFor(S.order);
  function addFruit(id) {
    const n = totalPieces(); if (S.made.fruits.length >= n) return;
    const [u, v] = slotUV(S.made.fruits.length, n);
    scene.dropFruit(id, u, v); S.made.fruits.push(id); if (S.made.fruits.length === 1) react(3, '😋');
    Sound.play('sfx_pop', 0.6, 0.9 + S.made.fruits.length * 0.08); buzz('tap');
    renderOrder();
    if (S.made.fruits.length >= n) { learn('fruit'); next(0.9); }
  }

  // ---- chop
  function chop(p) {
    const left = scene.placed.filter((f) => !f.burst && f.y <= 0.001); if (!left.length) return;
    let best = left[0], bd = 1e9; for (const f of left) { const d = (f.u - p.u) ** 2 + (f.v - p.v) ** 2; if (d < bd) { bd = d; best = f; } }
    best.hits++; best.sq = 1; S.chopT = 0.18; S.chopAt = best; S.chopSide = !S.chopSide; S.combo++;
    Sound.play('sfx_chop', 0.7, 0.9 + Math.random() * 0.25); buzz('tap');
    const f = fruitById[best.id]; const wp = scene.uvToWorld(best.u, best.v);
    scene.spawnChunks(wp, [f.flesh, f.cream], 2);
    if (best.hits >= S.tune.chopHits) {
      best.burst = true; best.m.visible = false;
      scene.spawnChunks(wp, [f.flesh, f.cream, '#ffffff'], 16); sheet.splat(best.u, best.v, f.cream, 0.07); sheet.compose();
      scene.sparkle(wp.clone().setY(0.3), 6); Sound.play('sfx_pop', 0.5, 0.8); react(1, '');
    }
    if (S.combo % 3 === 0) pop(T('chopWord') + ' ×' + S.combo, 'small');
    if (scene.placed.every((x) => x.burst)) { learn('chop'); pop(T('great'), 'gold'); buzz('success'); next(0.7); }
  }
  function updateChop(dt) {
    S.chopT = Math.max(0, S.chopT - dt);
    const tgt = S.chopAt || scene.placed.find((f) => !f.burst) || { u: 0.5, v: 0.5 };
    const wp = scene.uvToWorld(tgt.u, tgt.v);
    const k = S.chopT / 0.18, lift = (s) => (s ? 0.05 + (1 - k) * 0.5 : 0.55 + Math.sin(S.t * 6) * 0.04);
    for (const [sp, side] of [[scene.spatA, true], [scene.spatB, false]]) {
      const hitting = S.chopT > 0 && S.chopSide === side;
      sp.position.set(wp.x + (side ? -0.32 : 0.32), hitting ? lift(true) : lift(false), wp.z + 0.32);
      sp.rotation.set(0.25, side ? 0.5 : -0.5, side ? -1.25 : 1.25);
    }
  }

  // ---- spread
  function spreadAt(p) {
    if (S.step !== 'spread') return;
    const cov = sheet.spreadAt(p.u, p.v, S.mix, S.fleck, cfg.spread.brush);
    const wp = scene.uvToWorld(p.u, p.v); scene.absorbChunks(wp.x, wp.z, cfg.spread.brush * PW * 1.3);
    S.made.cover = cov; showBar(cov / S.tune.spreadDone);
    if (S.scrapeT <= 0) { Sound.play('sfx_scrape', 0.25, 1.2); S.scrapeT = 0.28; }
    if (cov >= S.tune.spreadDone && !S.busy) finishSpread();
  }
  function finishSpread() {
    sheet.finishSpread(S.mix, S.fleck, S.made.base); scene.absorbChunks(0, 0, 99); sheet.compose(); S.made.cover = 1; showBar(1);
    pop(T('perfect'), 'gold'); buzz('success'); scene.sparkle(new THREE.Vector3(0, 0.2, 0), 18); learn('spread'); react(2, '👍'); next(0.6);
  }
  function updateSpread(dt) {
    S.scrapeT -= dt;
    const p = S.at || { u: 0.5, v: 0.6 }; const wp = scene.uvToWorld(p.u, p.v);
    const sp = scene.spatA; const y = S.spreading ? 0.03 : 0.35;
    sp.position.lerp(new THREE.Vector3(wp.x, y, wp.z + 0.3), Math.min(1, dt * 18)); sp.rotation.set(0.35, 0, 0);
    if (scene.chunkCount) sheet.compose();
    // kids who keep going get there: after a while most-covered counts as done
    if (!S.busy && S.t > 14 && S.made.cover > 0.6) finishSpread();
  }

  // ---- draw
  function bottleColour() { const c = syrupById[S.syrup].color; scene.bottle.userData.body.material.color.set(c === 'rainbow' ? '#ff6fd0' : c); }
  function drawAt(p) {
    sheet.strokeTo(p.u, p.v, syrupById[S.syrup].color); sheet.compose();
    if (!S.made.art) S.made.art = 'free';
    if (S.squeezeT <= 0) { Sound.play('sfx_squeeze', 0.3); S.squeezeT = 0.35; }
  }
  function updateDraw(dt) {
    S.squeezeT -= dt;
    let tgt = S.at;
    if (S.stencil) {
      S.stencil.t += dt / 1.1;
      sheet.stencil(S.stencil.id, syrupById[S.syrup].color, S.stencil.t); sheet.compose();
      const pts = stencilPath(S.stencil.id), q = pts[Math.min(pts.length - 1, Math.floor(pts.length * Math.min(1, S.stencil.t)))];
      tgt = { u: 0.5 + q[0] * 0.3, v: 0.5 + q[1] * 0.3 };
      if (S.stencil.t >= 1) { S.stencil = null; pop(T('great'), 'gold'); scene.sparkle(new THREE.Vector3(0, 0.2, 0), 10); react(2, '💖'); }
    }
    const wp = scene.uvToWorld((tgt || { u: 0.75 }).u, (tgt || { v: 0.75 }).v);
    const low = S.drawing || S.stencil;
    scene.bottle.position.lerp(new THREE.Vector3(wp.x, low ? 0.03 : 0.5, wp.z), Math.min(1, dt * 20));
    scene.bottle.rotation.set(0.25, 0, 0);
  }
  function useStencil(id) {
    if (S.stencil) return;
    sheet.clearArt(); S.stencil = { id, t: 0 }; S.made.art = id; Sound.play('sfx_squeeze', 0.5); buzz('tap'); learn('draw');
  }

  // ---- freeze
  function updateFreeze(dt) {
    const on = (S.freezing || S.holdBtn) && !S.busy;
    loops.freeze(on);
    if (on) {
      const f = Math.min(1, sheet.freeze + dt / S.tune.freezeTime);
      sheet.setFreeze(f); sheet.compose(); showBar(f);
      scene.frostMat.opacity = (S.order.winter ? 0.28 : 0.22) * f; if (S.order.winter && Math.random() < dt * 12) scene.fog(new THREE.Vector3((Math.random() - 0.5) * 2.4, 0.08, (Math.random() - 0.5) * 2.4)); scene.creamMat.roughness = S.made.base === 'hotcocoa' ? 0.16 + 0.35 * f : 0.32 + 0.5 * f;
      if (Math.random() < dt * 24) { const a = Math.random() * Math.PI * 2; scene.fog(new THREE.Vector3(Math.cos(a) * 1.8, 0.1, Math.sin(a) * 1.8)); }
      if (Math.random() < dt * 6) buzz('tick');
      if (f >= 1) { loops.freeze(false); pop(T('frozen'), 'blue'); buzz('success'); Sound.play('sfx_pop', 0.5, 1.3); scene.sparkle(new THREE.Vector3(0, 0.3, 0), 18, [0xffffff, 0xbfe9ff, 0x8fd8ff]); learn('freeze'); react(2, '❄️'); next(0.6); }
    }
  }

  // ---- roll
  function laneAt(p) {
    if (p.v < RECT.v0 - 0.05 || p.v > RECT.v1 + 0.08) return null;
    const i = Math.floor(((p.u - RECT.u0) / (RECT.u1 - RECT.u0)) * scene.lanes.length);
    return scene.lanes[clamp(i, 0, scene.lanes.length - 1)];
  }
  function grabLane(p) {
    let ln = laneAt(p);
    if (!ln || ln.done || ln.auto) ln = scene.lanes.find((l) => !l.done && !l.auto && Math.abs(l.x - scene.uvToWorld(p.u, p.v).x) < scene.laneW * 1.2) || null;
    if (!ln) return;
    S.lane = ln; ln.grab = (RECT.v1 - p.v) * PW - ln.p; ln.target = Math.max(ln.target || 0, ln.p); buzz('tap');
  }
  function dragLane(p) {
    const ln = S.lane; const want = clamp((RECT.v1 - p.v) * PW - Math.max(0, ln.grab), 0, scene.L);
    ln.target = Math.max(ln.target || 0, want);
  }
  /** Move a lane's scraper to p: shavings fly, the scrape sound follows the speed, a tick for every full turn. */
  function advance(ln, p, dt) {
    const dp = p - ln.p; if (dp <= 0) return;
    const RA = cfg.roll.inner, RB = cfg.roll.thick / (2 * Math.PI);
    const turns0 = Math.floor(spiralTheta(ln.p, RA, RB) / (2 * Math.PI));
    scene.setLane(ln, p);
    const z = (RECT.v1 - 0.5) * PW - p;
    for (let i = 0, n = Math.min(4, Math.round(dp * 18 + Math.random())); i < n; i++) scene.shave(new THREE.Vector3(ln.x + (Math.random() - 0.5) * scene.laneW, 0.06, z), Math.random() < 0.5 ? 0xffffff : (S.creamCol || '#ffd1e6'));
    if (Math.floor(spiralTheta(p, RA, RB) / (2 * Math.PI)) > turns0) buzz('tick');
    const speedNow = dp / Math.max(dt, 1 / 240);
    if (S.scrapeT <= 0) { Sound.play('sfx_scrape', 0.4 + Math.min(0.3, speedNow * 0.06), 0.85 + Math.min(0.5, speedNow * 0.12)); S.scrapeT = 0.26; }
  }
  function updateRoll(dt) {
    S.scrapeT -= dt;
    let shown = null;
    // before the first touch the first lane curls and uncurls by itself, so the screen is alive at once
    if (S.n === 0 && !S.touched && scene.lanes[0] && !scene.lanes[0].done && !scene.lanes[0].auto && scene.lanes[0].p <= scene.L * 0.31) {
      const ln = scene.lanes[0]; scene.setLane(ln, scene.L * 0.3 * (0.5 - 0.5 * Math.cos(S.t * 1.7))); shown = ln; S.attract = true;
      if (Math.random() < dt * 3) { const a = Math.random() * Math.PI * 2; scene.fog(new THREE.Vector3(Math.cos(a) * 1.9, 0.1, Math.sin(a) * 1.9)); }
    } else if (S.attract) { S.attract = false; const l0 = scene.lanes[0]; if (!l0.done && !l0.auto && S.lane !== l0 && l0.p <= scene.L * 0.31) scene.setLane(l0, 0); }
    for (const ln of scene.lanes) {
      if (ln.done) continue;
      if (ln.auto) advance(ln, Math.min(scene.L, Math.max(ln.p + cfg.roll.speed * dt, ln.target || 0)), dt);
      else if (ln.target > ln.p) advance(ln, ln.p + (ln.target - ln.p) * Math.min(1, dt * cfg.roll.follow), dt);
      // the last roll goes slow-motion with the camera leaning in
      if (S.rolled === scene.lanes.length - 1 && ln.p > scene.L * 0.55 && !S.slowDone) { if (!S.slow) scene.pose('last'); S.slow = true; }
      if (ln === S.lane || ln.auto) shown = ln;
      if (ln.p >= scene.L - 1e-4) {
        ln.done = true; ln.auto = false; if (S.lane === ln) S.lane = null; S.rolled++;
        scene.liftLane(ln); scene.sparkle(ln.pivot.position.clone(), 10); S.stand.push({ pv: ln.pivot, t: 0, y0: ln.pivot.position.y }); Sound.play('sfx_pop', 0.6, 1 + S.rolled * 0.1); buzz('success');
        pop(S.rolled === scene.lanes.length ? T('perfect') : ['', T('great'), T('yummy'), T('great')][S.rolled % 4] || T('great'), S.rolled === scene.lanes.length ? 'gold' : 'small');
        react(1, S.rolled === scene.lanes.length ? '😍' : '');
        if (S.rolled === scene.lanes.length) { learn('roll'); S.slow = false; S.slowDone = true; S.busy = true; S.peek = 0; }
      }
    }
    // a finished roll hops up and stands on its end, spiral to the sky
    for (const st of S.stand) {
      if (st.t >= 1) continue; st.t = Math.min(1, st.t + dt * 3.2); const e = 1 - Math.pow(1 - st.t, 3);
      st.pv.rotation.set(0, 0, e * Math.PI / 2, 'YXZ'); st.pv.position.y = st.y0 + (scene.laneW * 0.48 - st.y0 + 0.008) * e + Math.sin(st.t * Math.PI) * 0.45;
    }
    // all rolled: a close look at the spirals (the drawing is inside), then on to the cup
    if (S.peek !== undefined) {
      const t0 = S.peek; S.peek += dt;
      if (t0 < 0.35 && S.peek >= 0.35) { scene.pose('peek'); banner(''); hideHint(); pop(T('look'), 'gold'); buzz('success'); }
      if (t0 < 1.9 && S.peek >= 1.9) { scene.pose('plate'); S.peek = undefined; next(0.35); }
    }
    S.cupIn = Math.min(1, (S.cupIn || 0) + dt * 2.5); { const e = S.cupIn; scene.cup.scale.setScalar(Math.max(0.01, e < 1 ? e * (1 + Math.sin(e * Math.PI) * 0.25) : 1)); }
    const sc = scene.scraper;
    if (shown) { sc.visible = true; const z0 = (RECT.v1 - 0.5) * PW; sc.position.set(shown.x, 0.03, z0 - shown.p + 0.47); sc.rotation.set(0.3, 0, 0); }
    else sc.visible = false;
  }

  // ---- cup
  function startCup() {
    scene.scraper.visible = false;
    const cup = scene.cup; cup.visible = true; S.cupPop = 0;
    const n = scene.lanes.length;
    S.hops = scene.lanes.filter((ln) => ln.pivot).map((ln, k) => ({ ln, k, t: -0.35 - k * 0.28, from: ln.pivot.position.clone(), r0: ln.pivot.rotation.clone(), landed: false }));
    S.hopN = n;
  }
  function updateCup(dt) {
    const cup = scene.cup; S.cupPop = Math.min(1, S.cupPop + dt * 3);
    cup.scale.setScalar(1 + Math.sin(S.cupPop * Math.PI) * 0.12);
    let done = true;
    for (const h of S.hops) {
      if (h.landed) continue; done = false;
      h.t += dt / 0.55; if (h.t < 0) continue;
      const t = Math.min(1, h.t), sl = cup.localToWorld(scene.slot(h.k, S.hopN).add(new THREE.Vector3(0, scene.laneW * 0.48, 0)));
      const p = h.from.clone().lerp(sl, t); p.y += Math.sin(t * Math.PI) * 1.3;
      const pv = h.ln.pivot; pv.position.copy(p); pv.rotation.set(0, t * Math.PI * 2 + h.k * 0.6 * t, Math.PI / 2, 'YXZ');
      if (t >= 1) {
        h.landed = true; cup.attach(pv); pv.scale.set(1.15, 0.85, 1.15); h.sq = 1;
        Sound.play('sfx_pop', 0.6, 1.1 + h.k * 0.08); buzz('tap'); scene.sparkle(sl.clone(), 6);
      }
    }
    for (const h of S.hops) if (h.landed && h.sq > 0) { h.sq = Math.max(0, h.sq - dt * 5); h.ln.pivot.scale.set(1 + h.sq * 0.15, 1 - h.sq * 0.15, 1 + h.sq * 0.15); }
    if (done && !S.busy) { pop(T('yummy'), 'gold'); scene.shake(0.35); scene.pose('cup'); next(0.7); }
  }

  // ---- toppings
  function addTop(id) {
    if (S.made.toppings.includes(id)) { buzz('tick'); return; }
    S.made.toppings.push(id); scene.addTopping(id, S.made.fruits[0] || 'strawberry'); count('top', 1);
    Sound.play({ whip: 'sfx_whip', choco: 'sfx_squeeze', berrysauce: 'sfx_squeeze', sprinkles: 'sfx_sprinkle' }[id] || 'sfx_pop', 0.6); buzz('tap');
    renderOrder(); learn('topping');
    showAction(T('serve'), () => go(S.si + 1));
  }

  // ---- serve and rating
  function startServe() {
    hideHint(); banner(''); setTray([]); S.show = 0; S.result = R.scoreCup(cfg, S.order, S.made);
    scene.pose('share'); scene.orbit(true); setMood(2); pop(T('yummy'), 'gold'); Sound.play('sfx_win', 0.6); buzz('success');
    scene.sparkle(scene.cup.localToWorld(new THREE.Vector3(0, 1, 0)), 30); scene.shake(0.3);
  }
  function updateServe(dt) {
    S.show += dt; const cup = scene.cup;
    cup.rotation.y += dt * 1.4;
    if (S.show > 0.4 && S.show < 1.6 && Math.random() < dt * 5) scene.sparkle(cup.localToWorld(new THREE.Vector3(0, 1.1, 0)), 8);
    if (S.show > 0.9 && !S.snapped) {
      // a photo for the shelf, with a camera flash
      S.snapped = true; try { const img = scene.snapshotCup(); const node = new Image(); node.src = img; snaps.unshift({ img, node, s: S.result.stars, n: S.n }); snaps.length = Math.min(snaps.length, 8); } catch (e) { /* no photo this time */ }
      const fl = document.createElement('div'); fl.className = 'flash'; $('hud').appendChild(fl); setTimeout(() => fl.remove(), 450); Sound.play('sfx_pop', 0.5, 1.7);
    }
    if (S.show > 1.3 && !S.backOut) { S.backOut = true; scene.orbit(false); scene.pose('cup'); }
    if (S.show > 1.9) {
      // the cup flies to the customer and shrinks, drawn in front of them
      const k = clamp((S.show - 1.9) / 0.7, 0, 1), e = k * k * (3 - 2 * k);
      if (!S.flyTo) { const r = root.querySelector('#cust').getBoundingClientRect(), c = root.getBoundingClientRect(); S.flyTo = scene.worldAt((r.left + r.width / 2 - c.left) / c.width, (r.top + r.height * 0.6 - c.top) / c.height, 4.5); }
      cup.position.lerpVectors(scene.cupHome, S.flyTo, e); cup.scale.setScalar(1 - e * 0.75);
      if (k >= 1 && !S.served) { S.served = true; cup.visible = false; react(1, '😋'); buzz('success'); Sound.play('sfx_pop', 0.6, 0.8); finishCup(); }
    }
  }
  function finishCup() {
    const res = S.result, drew = !!S.made.art;
    const coins = R.coinsFor(cfg, res.stars, drew && S.n > 0, S.order.special);
    save.coins += coins; save.cups += 1;
    if (S.order.special === 'today') save.todayDone = Math.max(Number(save.todayDone) || 0, R.dayNum(new Date()));
    // a recipe cup with enough stars goes into the book; the last recipe pays the full-book bonus once
    S.learnt = null;
    if (S.order.special === 'recipe') {
      const id = S.order.recipe, ok = R.recipeLearned(cfg, res.stars) && !save.book.includes(id);
      if (ok) save.book.push(id);
      const full = ok && !save.bookDone && save.book.length >= cfg.recipes.length;
      if (full) { save.bookDone = true; save.coins += cfg.coins.bookBonus || 0; }
      S.learnt = { id, ok, full };
    }
    save.shelf = [...(save.shelf || []), { b: S.made.base, f: S.made.fruits[0], s: res.stars, a: S.made.art, c: S.style, n: S.n }].slice(-24);
    if (snaps[0] && S.snapped) snaps[0].saved = true;
    if (winterCup(S)) Sound.play('sfx_winter');
    // the daily gift: the first cup of a day pays it on the rating card (it waits for the save, where its day mark lives)
    const today = R.dayNum(new Date()); S.daily = null;
    if (saveLoaded && R.dailyDue(today, save.lastDaily, save.cups, cfg.coins.dailyFrom || 1)) { S.daily = takeDaily(RC, save.rt); save.lastDaily = today; save.coins += S.daily.coins; }
    count('cup', 1); count('star', res.stars); if (drew) count('art', 1);
    persist(); postScore();
    // a short beat for the customer to enjoy it before the card comes up
    const cupNow = S; setTimeout(() => { if (alive && S === cupNow) showRating(res, coins); }, 550);
  }
  // drawn, not a font glyph: the box is the shape on every phone (a glyph's ink sits differently in each fallback font)
  const STAR = '<svg viewBox="1.75 1.45 20.5 19.6" aria-hidden="true"><path d="M12 2.2l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17l-5.9 3.3 1.3-6.6L2.5 9.1l6.6-.8z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  /** Next button label; the arrow points the way the text reads (left in Arabic). */
  const nextLabel = () => T('next') + (lang === 'ar' ? ' ◀' : ' ▶');
  function shareStar(g, x, y, r, on) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.46 : r; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (!i) g.moveTo(px, py); else g.lineTo(px, py); }
    g.closePath(); g.fillStyle = on ? '#ffd13d' : '#f0dce6'; g.strokeStyle = on ? '#d99a18' : '#d8c2cd'; g.lineWidth = 1.5; g.fill(); g.stroke();
  }
  /** Compose the finished share artwork on demand; the shelf's regular photo remains the pre-captured cup shot. */
  function makeShareImage(source, stars, customer, winter) {
    const c = document.createElement('canvas'); c.width = 360; c.height = 540;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 360, 540); bg.addColorStop(0, '#fffaf2'); bg.addColorStop(0.58, '#ffe5f1'); bg.addColorStop(1, '#dff6ff'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = 'rgba(255,255,255,.96)'; g.beginPath(); g.roundRect(14, 14, 332, 512, 26); g.fill();
    g.save(); g.beginPath(); g.roundRect(28, 28, 304, 408, 22); g.clip(); g.fillStyle = '#fff3f8'; g.fillRect(28, 28, 304, 408);
    if (source && source.complete && source.naturalWidth) {
      const scale = Math.max(304 / source.naturalWidth, 408 / source.naturalHeight), w = source.naturalWidth * scale, h = source.naturalHeight * scale;
      g.drawImage(source, (360 - w) / 2, 28 + (408 - h) / 2, w, h);
    } else {
      // Defensive fallback: a clear, hand-drawn cup keeps sharing usable if the shelf image is still decoding.
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(105, 185, 150, 190, 22); g.fill();
      g.fillStyle = '#ff8fbd'; g.fillRect(112, 216, 136, 145);
      for (let i = 0; i < 4; i++) { g.fillStyle = '#fff9f2'; g.beginPath(); g.ellipse(136 + i * 29, 205, 12, 48, 0.05, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#d8a3a8'; g.lineWidth = 2; g.beginPath(); g.arc(136 + i * 29, 166, 10, 0, Math.PI * 2); g.stroke(); }
    }
    g.restore();
    g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.beginPath(); g.roundRect(28, 28, 304, 408, 22); g.stroke();
    for (let i = 0; i < 3; i++) shareStar(g, 132 + i * 48, 466, 20, i < stars);
    g.fillStyle = '#fff8fc'; g.beginPath(); g.arc(180, 507, 25, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#f2b4d0'; g.lineWidth = 2; g.stroke();
    const animal = { customer_bunny: '🐰', customer_panda: '🐼', customer_kitty: '😺', customer_pup: '🐶' }[customer] || '😊';
    g.font = '38px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(animal, 180, 508);
    if (winter) { g.fillStyle = '#79c9ef'; g.beginPath(); g.moveTo(158, 486); g.quadraticCurveTo(174, 468, 194, 486); g.lineTo(190, 491); g.lineTo(160, 491); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(177, 472, 5, 0, Math.PI * 2); g.fill(); }
    return c;
  }
  function shareCup(e) {
    e.stopPropagation(); if (!S || !S.ratingUp) return;
    const snap = snaps.find((x) => x.n === S.n) || snaps[0];
    const canvas = makeShareImage(snap && snap.node, S.result.stars, S.order.customer, !!S.order.winter);
    // Call the platform share bridge from this tap. It handles sharing and previews; no network asset is fetched by the game.
    try { if (typeof lib.share === 'function') lib.share({ title: T('shareTitle'), description: T('shareCaption') }); } catch (err) { /* keep the rating and next-cup flow available */ }
    try {
      const photo = canvas.toDataURL('image/jpeg', 0.88);
      if (snap) { snap.img = photo; snap.shared = true; }
      const entry = [...(save.shelf || [])].reverse().find((x) => x.n === S.n);
      if (entry) {
        entry.photo = photo;
        let kept = 0; for (let i = save.shelf.length - 1; i >= 0; i--) if (save.shelf[i].photo && ++kept > 8) delete save.shelf[i].photo;
        persist();
      }
      const preview = $('ratingPhoto'); if (preview) preview.src = photo;
    } catch (err) { /* a photo export failure must never interrupt play */ }
  }
  /** The Next button inside a countdown ring that runs down while the card waits (it moves on by itself). */
  const nextHtml = () => `<span class="nextw"><button id="nextBtn" class="big gloss out">${nextLabel()}</button><svg class="ring" aria-hidden="true"><rect class="rt"/><rect class="rf" pathLength="100"/></svg></span>`;
  function armRing() {
    const w = root.querySelector('#panel .nextw'), b = $('nextBtn'); if (!w || !b) return;
    const k = unit(), pad = 12 * k, sw = 8 * k, bw = b.offsetWidth, bh = b.offsetHeight, svg = w.querySelector('svg');
    svg.setAttribute('width', bw + pad * 2); svg.setAttribute('height', bh + pad * 2); svg.style.left = svg.style.top = -pad + 'px';
    for (const r of svg.querySelectorAll('rect')) { r.setAttribute('x', pad); r.setAttribute('y', pad); r.setAttribute('width', bw); r.setAttribute('height', bh); r.setAttribute('rx', bh / 2); r.style.strokeWidth = sw + 'px'; }
    const f = svg.querySelector('.rf'); f.style.animation = `ringdown ${cfg.ratingAutoNext || 6}s linear forwards`;
  }
  function showRating(res, coins) {
    S.ratingUp = true; const p = $('panel'); p.hidden = false;
    const cell = custCell(S.order.customer, 1), snap = snaps.find((x) => x.n === S.n) || snaps[0];
    const photo = snap ? `<div class="rating-photo"><img id="ratingPhoto" src="${snap.img}" alt=""></div>` : '';
    // today's gift on its day of the seven, or once it is taken, what tomorrow brings
    const today = R.dayNum(new Date()), pips = (d) => `<span class="pips">${[1, 2, 3, 4, 5, 6, 7].map((i) => `<i class="${i < d ? 'got' : i === d ? 'now' : ''}"></i>`).join('')}</span>`;
    const daily = S.daily ? `<div class="daily now"><span class="dg">🎁</span><b class="lbl">${T('day')} ${S.daily.day}</b>${pips(S.daily.day)}<span class="dc"><i class="coin"></i>+${S.daily.coins}</span></div>`
      : saveLoaded && S.n > 0 && Number(save.lastDaily) >= today ? `<div class="daily"><span class="dg">🎁</span><b class="lbl">${T('tmr')}</b>${pips(save.rt.day % 7 + 1)}<span class="dc"><i class="coin"></i>+${dailyNext(RC, save.rt)}</span></div>` : '';
    // the recipe book: the recipe's name, learned or not, and the book's progress as one pip per recipe
    const L = S.learnt, nb = (cfg.recipes || []).length;
    const book = L ? `<div class="daily book${L.ok ? ' now' : ''}"><span class="dg">📖</span><span class="bk"><b class="lbl bn">${T(L.ok ? (L.full ? 'bookFull' : 'learnNew') : 'learnTry')}</b><b class="lbl rn">${T(L.id)}</b></span><span class="pips">${cfg.recipes.map((r) => `<i class="${save.book.includes(r.id) ? (r.id === L.id && L.ok ? 'now' : 'got') : ''}"></i>`).join('')}</span><span class="dc">${L.full ? `<i class="coin"></i>+${cfg.coins.bookBonus}` : `${save.book.length}/${nb}`}</span></div>` : '';
    p.innerHTML = `<div class="card fit"><div class="rays"></div><div class="face" style="${cell}"></div>${photo}
      <div class="stars">${[0, 1, 2].map((i) => `<span class="star ${i < res.stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.22}s">${STAR}</span>`).join('')}</div>
      <div class="parts" style="--cols:${((n) => (n <= 5 ? n : Math.ceil(n / 2)))(S.order.fruits.length + S.order.toppings.length + (S.order.art ? 1 : 0) + 3)}">${partsHtml(res.parts)}</div>
      <div class="legend"><span><i class="ok">✓</i>${T('okL')}</span><span><i class="no">✗</i>${T('noL')}</span></div>
      <div class="earn out"><i class="coin"></i>+<b id="earnN">0</b></div>${book}${daily}
      <div class="rating-actions"><button id="shareBtn" class="share-btn gloss out">${T('share')}</button>${nextHtml()}</div></div>`;
    fitAll(p.querySelectorAll('.daily .lbl, .parts .lbl'));
    if (L && L.ok) setTimeout(() => { if (alive) { Sound.play('sfx_win', 0.55, 1.1); buzz('success'); react(1, '📖'); } }, 1100);
    if (S.daily) setTimeout(() => { if (alive) { Sound.play('sfx_coin', 0.6, 1.3); buzz('success'); } }, 1000);
    for (let i = 0; i < res.stars; i++) setTimeout(() => { if (alive) { Sound.play('sfx_coin', 0.5, 1 + i * 0.15); buzz('tick'); } }, 250 + i * 220);
    let shown = 0; const step = () => { if (!alive || $('panel').hidden) return; shown = Math.min(coins, shown + Math.ceil(coins / 12)); const el = $('earnN'); if (el) el.textContent = shown; if (shown < coins) setTimeout(step, 50); };
    setTimeout(step, 600);
    renderCoins();
    $('shareBtn').addEventListener('click', shareCup);
    let gone = false; const goOn = () => { if (gone || !alive) return; gone = true; afterRating(); };
    $('nextBtn').addEventListener('click', (e) => { e.stopPropagation(); goOn(); });
    // The rating card still advances itself (the ring round Next runs down); sharing never holds up the next cup.
    armRing(); const cupNow = S; setTimeout(() => { if (S === cupNow && !$('panel').hidden && $('nextBtn')) goOn(); }, (cfg.ratingAutoNext || 6) * 1000);
  }
  /** One round icon per thing the customer checks, with a tick or a cross. */
  // the customer's own order, item by item (the topping they asked for, not a generic icon): what was right, what was missed
  /** An item's name for a small tile: a short form where the full one cannot fit (Marshmallow -> Mallow). */
  function short(id, base) { const L = cfg.strings[lang] || {}; return (base && L['bs_' + id]) || L['is_' + id] || T('i_' + id); }
  function partsHtml(pt) {
    const o = S.order, got = new Set(S.made.toppings), img = (src) => `<img src="${src}" alt="">`;
    const each = (S.result && S.result.fruitEach) || {};
    const list = [[bottleIcon(baseById[o.base].color), Math.min(pt.base, pt.pour), short(o.base, true)], ...o.fruits.map((f) => [img(thumbs[f]), each[f] === undefined ? pt.fruit : each[f], short(f)]), ['🌀', pt.spread, T('p_spread')], ['🍥', pt.rolls, T('p_rolls')],
      ...o.toppings.map((t) => [img(thumbs['t_' + t]), got.has(t) ? 1 : 0, short(t)])];
    if (o.art) list.push([stencilIcon(o.art), pt.art, short(o.art)]);
    return list.map(([ic, v, w]) => `<span class="pt"><span class="part ${v >= 0.85 ? 'ok' : 'no'}">${ic}<i>${v >= 0.85 ? '✓' : '✗'}</i></span><b class="lbl" data-w="84">${w}</b></span>`).join('');
  }
  function afterRating() {
    // a full gift box first, then the next cup at once
    // the gift box filled while playing: it opens between cups (the daily gift came on the rating card)
    if (save.rt.ready && !S.giftShown) { S.giftShown = true; save.rt.ready = false; renderGoals(); return showGift(R.giftContent(cfg, save.owned), T('gift')); }
    const first = S.n === 0;
    newCup();
    if (first) pop(T('makeOwn'), 'gold');
  }
  function showGift(g, title) {
    // paid now, in the same save as its day mark: closing before it is opened loses nothing
    if (g.kind === 'item') { if (!save.owned.includes(g.id)) save.owned.push(g.id); } else save.coins += g.amount;
    persist();
    const p = $('panel'); p.hidden = false;
    // closed and open share one frame (title, 260-unit stage, 100-unit action row), so the card keeps its size when the gift opens
    p.innerHTML = `<div class="card fit"><div class="rays"></div><div class="gtitle out">${title}</div><div class="stage"><button id="giftBox" class="giftbox" aria-label="gift">🎁</button></div><button id="openBtn" class="big gloss out tap">${T('tapOpen')}</button></div>`;
    let opened = false;
    const open = () => {
      if (opened || !alive) return; opened = true; Sound.play('sfx_win', 0.5); buzz('success');
      const inner = g.kind === 'item' ? itemIcon(g.list, g.id) : `<span class="earn out"><i class="coin"></i>+${g.amount}</span>`;
      renderCoins();
      p.querySelector('.card').innerHTML = `<div class="rays"></div><div class="gtitle out">${g.kind === 'item' ? T('new') : title}</div><div class="stage"><div class="prize"><span class="pi">${inner}</span></div></div>${nextHtml()}`;
      let gone = false; const goOn = () => { if (gone || !alive) return; gone = true; afterRating(); };
      $('nextBtn').addEventListener('click', (e) => { e.stopPropagation(); goOn(); });
      armRing(); const cupNow = S; setTimeout(() => { if (S === cupNow && !$('panel').hidden && $('nextBtn')) goOn(); }, (cfg.ratingAutoNext || 6) * 1000);
    };
    for (const id of ['giftBox', 'openBtn']) $(id).addEventListener('click', (e) => { e.stopPropagation(); open(); });
    setTimeout(open, 3000); // a gift opens itself after a few seconds
  }

  // ---------------------------------------------------------------- HUD
  function bottleIcon(col) { return `<span class="bottle" style="--c:${col}"></span>`; }
  function dropIcon(col) { return `<span class="drop" style="--c:${col === 'rainbow' ? '#ff6fd0' : col};${col === 'rainbow' ? 'background:conic-gradient(#ff4f6b,#ffc93c,#5fd16b,#4fa8ff,#b27bff,#ff4f6b)' : ''}"></span>`; }
  function stencilIcon(id) { return `<span class="sten">${{ heart: '❤', star: '★', smile: '☺' }[id]}</span>`; }
  function itemIcon(list, id) {
    if (list === 'fruits') return `<img src="${thumbs[id]}" alt="">`;
    if (list === 'toppings') return `<img src="${thumbs['t_' + id]}" alt="">`;
    if (list === 'bases') return bottleIcon(baseById[id].color);
    if (list === 'syrups') return dropIcon(syrupById[id].color);
    if (list === 'cupStyles') return styleIcon(id);
    return '';
  }
  function styleIcon(id) {
    const st = (cfg.cupStyles || []).find((c) => c.id === id); if (!st) return '';
    const stops = st.cols.map((c, i) => `${c} ${i * 7}px ${(i + 1) * 7}px`).join(',');
    return `<span class="cupico" style="background:repeating-linear-gradient(90deg,${stops})"></span>`;
  }
  function setTray(items) {
    // stencils sit beside the Done button; everything else in the tray row
    const tr = $('tray'), sten = $('stencils'); tr.innerHTML = ''; sten.innerHTML = ''; S && (S.trayItems = items);
    for (const it of items) {
      // the highlight always follows the current choice (a re-render after a language change must not move it)
      const on = it.list === 'bases' ? S && it.id === S.made.base : it.list === 'syrups' ? S && it.id === S.syrup : it.on;
      const b = document.createElement('button'); b.className = 'slot gloss' + (on ? ' on' : ''); b.dataset.id = it.id;
      const def = (cfg[it.list] || []).find((x) => x.id === it.id), locked = def && def.cost && !owned(it.list, it.id);
      const itemName = winterLabelIds.has(it.id) ? T(it.id) : '';
      if (itemName) b.setAttribute('aria-label', itemName);
      const lockText = winterTrialIds.has(it.id) && save.winterTrials.includes(it.id) ? T('winterUsed') : save.coins >= (def && def.cost || Infinity) ? def && def.cost : T('try');
      // every choice carries its name under the picture
      b.innerHTML = `<span class="si">${it.img ? `<img src="${it.img}" alt="">` : it.html}</span><b class="lbl" data-w="96">${short(it.id, it.list === 'bases')}</b>` + (locked ? `<span class="lock">🔒<b>${lockText}</b></span>` : '');
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', (e) => { e.stopPropagation(); Sound.unlock(cfg); trayTap(it, b); });
      (it.list === 'stencils' ? sten : tr).appendChild(b);
    }
    fitAll(root.querySelectorAll('#hud .slot .lbl'));
    tr.classList.toggle('many', tr.children.length > 6);
  }
  function trayTap(it, b0) {
    let b = b0;
    if (!S || S.busy || mode !== 'play') return;
    S.idle = 0; hideHint();
    const def = (cfg[it.list] || []).find((x) => x.id === it.id);
    // a tap that cannot do anything now spends nothing (pouring started, fruit count full, topping already on)
    const st0 = S.step;
    const usable = st0 === 'pour' ? it.list === 'bases' && S.made.pour === 0 : st0 === 'fruit' ? it.list === 'fruits' && S.made.fruits.length < totalPieces()
      : st0 === 'draw' ? it.list === 'syrups' || it.list === 'stencils' : st0 === 'topping' ? it.list === 'toppings' && !S.made.toppings.includes(it.id) : false;
    if (!usable) { buzz('tick'); return; }
    if (def && def.cost && !owned(it.list, it.id)) {
      // Buy as usual; only newly added winter items use a persistent one-time free try.
      const left = R.buy(cfg, it.list, it.id, save.coins, save.owned);
      if (left >= 0) { save.coins = left; save.owned.push(it.id); persist(); renderCoins(); pop(T('new'), 'gold'); Sound.play('sfx_coin', 0.6); }
      else if (winterTrialIds.has(it.id)) {
        if (save.winterTrials.includes(it.id)) { pop(T('winterUsed'), 'small'); buzz('tick'); return; }
        save.winterTrials.push(it.id); S.trial.push(it.id); persist(); pop(T('try'), 'small'); Sound.play('sfx_pop', 0.5);
      } else { S.trial.push(it.id); pop(T('try'), 'small'); Sound.play('sfx_pop', 0.5); }
      // every price label is redrawn against the new coin count
      buzz('success'); setTray(S.trayItems || []);
      b = root.querySelector(`#hud .slot[data-id="${it.id}"]`) || b;
    }
    b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
    const st = S.step;
    if (st === 'pour' && it.list === 'bases') { if (S.made.pour > 0) return; S.made.base = it.id; jugColour(); scene.setCreamFlavor(it.id); scene.frostMat.opacity = def && def.winter ? 0.045 : 0; for (const x of $('tray').children) x.classList.toggle('on', x.dataset.id === it.id); Sound.play('sfx_pop', 0.4); }
    if (st === 'fruit' && it.list === 'fruits') addFruit(it.id);
    if (st === 'draw' && it.list === 'syrups') { S.syrup = it.id; bottleColour(); for (const x of $('tray').children) if (cfg.syrups.some((s) => s.id === x.dataset.id)) x.classList.toggle('on', x.dataset.id === it.id); Sound.play('sfx_pop', 0.4); }
    if (st === 'draw' && it.list === 'stencils') useStencil(it.id);
    if (st === 'topping' && it.list === 'toppings') addTop(it.id);
  }
  function showAction(text, fn) { const a = $('action'); a.hidden = false; a.textContent = text + ' ✓'; a.onclick = (e) => { e.stopPropagation(); if (!S.busy && !S.stencil) { Sound.play('sfx_pop', 0.5); fn(); } }; }
  /** The bar's word says what it measures in this step. */
  function barWord() { if (S) $('bar').querySelector('.lbl').textContent = T(S.step === 'pour' ? 'barPour' : S.step === 'spread' ? 'barSpread' : 'barFreeze'); }
  function showBar(k) { const b = $('bar'); b.hidden = false; barWord(); b.querySelector('i').style.width = clamp(k, 0, 1) * 100 + '%'; const band = b.querySelector('em'); band.hidden = S.step !== 'pour'; if (S.step === 'pour') { band.style.insetInlineStart = (cfg.pour.band[0] / cfg.pour.max) * 100 + '%'; band.style.width = ((cfg.pour.band[1] - cfg.pour.band[0]) / cfg.pour.max) * 100 + '%'; } }
  function banner(text) { const b = $('banner'); b.hidden = !text; b.textContent = text; b.style.fontSize = ''; if (text) { const len = [...text].length; if (len > 18) b.style.fontSize = `calc(var(--u)*${Math.max(30, 44 - (len - 18) * 1.2)}px)`; } }
  function renderSteps() {
    const list = S.steps.filter((s) => STEP_ICONS[s]);
    $('steps').innerHTML = list.map((s) => { const i = S.steps.indexOf(s); return `<span class="${i < S.si ? 'done' : i === S.si ? 'now' : ''}">${STEP_ICONS[s]}</span>`; }).join('');
  }
  function renderCoins() { $('coins').querySelector('b').textContent = save.coins; renderUnlock(); }
  /** The next thing to unlock, with how close the coins are: always a goal in sight. */
  function renderUnlock() {
    const u = R.nextUnlock(cfg, save.owned, ['cupStyles']), el = $('unlock');
    el.hidden = !u || mode !== 'play'; if (!u) return;
    const k = Math.min(1, save.coins / u.cost);
    el.innerHTML = `<span class="ui">${itemIcon(u.list, u.id)}</span><i><b style="width:${k * 100}%"></b></i><span class="cap out">${T('unlockC')}</span>`; fitAll([el.querySelector('.cap')]);
    el.classList.toggle('ready', k >= 1);
  }
  /** My cups: photos of this session's cups, the older ones as recipe cards, cup styles to pick, the top makers. */
  function openShelf() {
    // not while a cup is being served: the rating card is about to take the panel
    if (!$('panel').hidden || mode !== 'play' || (S && S.step === 'serve' && !S.ratingUp)) return;
    const p = $('panel'); p.hidden = false;
    const older = (save.shelf || []).slice(-8).reverse().slice(snaps.filter((x) => x.saved).length);
    const cards = [...snaps.map((x) => `<div class="cell"><img src="${x.img}" alt=""><span class="cs">${'★'.repeat(x.s)}</span></div>`),
      ...older.map((x) => x.photo ? `<div class="cell"><img src="${x.photo}" alt=""><span class="cs">${'★'.repeat(Math.max(1, Math.min(3, Number(x.s) || 1)))}</span></div>` : `<div class="cell rec">${baseById[x.b] ? bottleIcon(baseById[x.b].color) : ''}${thumbs[x.f] ? `<img src="${thumbs[x.f]}" alt="">` : ''}<span class="cs">${'★'.repeat(Math.max(1, Math.min(3, Number(x.s) || 1)))}</span></div>`)].slice(0, 8);
    while (cards.length < 8) cards.push('<div class="cell empty"></div>');
    const styles = (cfg.cupStyles || []).map((st) => { const own = !st.cost || save.owned.includes(st.id), on = (S && S.style) === st.id, label = winterLabelIds.has(st.id) ? T(st.id) : '';
      return `<button class="sw gloss${on ? ' on' : ''}" data-st="${st.id}"${label ? ` aria-label="${label}"` : ''}>${styleIcon(st.id)}<b class="lbl">${T('c_' + st.id)}</b>${own ? '' : `<span class="lock">🔒<b>${winterTrialIds.has(st.id) && save.winterTrials.includes(st.id) ? T('winterUsed') : st.cost}</b></span>`}</button>`; }).join('');
    p.innerHTML = `<div class="card shelf"><div class="gtitle out">${T('shelf')}</div><div class="grid">${cards.join('')}</div><div class="styles">${styles}</div><ol id="board" class="board" hidden></ol><button id="closeShelf" class="round gloss close" aria-label="close"><span class="ico">✕</span><b class="lbl">${T('close')}</b></button></div>`;
    fitAll(p.querySelectorAll('.lbl'));
    $('closeShelf').addEventListener('click', (e) => { e.stopPropagation(); p.hidden = true; p.innerHTML = ''; Sound.play('sfx_pop', 0.4); });
    p.querySelector('.styles').addEventListener('click', (e) => {
      const b = e.target.closest('[data-st]'); if (!b) return; e.stopPropagation();
      const id = b.dataset.st, st = cfg.cupStyles.find((c) => c.id === id);
      if (st.cost && !save.owned.includes(id)) {
        // Locked styles still buy with coins; snowy has one persistent free trial.
        const left = R.buy(cfg, 'cupStyles', id, save.coins, save.owned);
        if (left >= 0) { save.coins = left; save.owned.push(id); save.cupStyle = id; pop(T('new'), 'gold'); Sound.play('sfx_coin', 0.6); }
        else if (winterTrialIds.has(id)) {
          if (save.winterTrials.includes(id)) { pop(T('winterUsed'), 'small'); buzz('tick'); return; }
          save.winterTrials.push(id); persist(); pop(T('try'), 'small'); Sound.play('sfx_pop', 0.5); if (S) S.styleTry = id;
        } else { pop(T('try'), 'small'); Sound.play('sfx_pop', 0.5); if (S) S.styleTry = id; }
      } else { save.cupStyle = id; if (S) S.styleTry = null; Sound.play('sfx_pop', 0.5); }
      if (S) S.style = null; applyStyle(id); buzz('success'); persist(); renderCoins(); p.hidden = true; openShelf();
    });
    Promise.resolve().then(() => lib.getTopNEntriesFromLeaderboard(3)).then((res) => {
      const list = res && Array.isArray(res.entries) ? res.entries.slice(0, 3) : [], box = $('board');
      if (!alive || !box || !list.length) return;
      box.innerHTML = `<li class="bt">${T('top')}</li>`;
      list.forEach((en, i) => { const li = document.createElement('li'), nm = document.createElement('span'), sc = document.createElement('b'); nm.textContent = ['🥇', '🥈', '🥉'][i] + ' ' + Array.from(String(en.username || '?')).slice(0, 14).join(''); nm.dir = 'auto'; sc.textContent = String(Number(en.score) || 0); sc.dir = 'ltr'; li.append(nm, sc); box.appendChild(li); });
      box.hidden = false;
    }).catch(() => {});
  }
  function custCell(id, mood) {
    const sp = cfg.sprites[id]; const url = custImg[id];
    if (!sp || !url) return 'background:radial-gradient(circle at 40% 35%,#fff,#ffd1e6);border-radius:50%';
    const [x, y, w, h] = sp.cells[mood];
    return `aspect-ratio:${w}/${h};background-image:url('${url}');background-size:${(sp.w / w) * 100}% ${(sp.h / h) * 100}%;background-position:${(x / Math.max(1, sp.w - w)) * 100}% ${(y / Math.max(1, sp.h - h)) * 100}%`;
  }
  /** The customer reacts: a face, and an emoji that floats up from them. */
  function react(m, emo) {
    setMood(m);
    if (!emo) return;
    const el = document.createElement('div'); el.className = 'emo'; el.textContent = emo; $('hud').appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }
  function setMood(m) { const c = $('cust'); c.setAttribute('style', custCell(S.order.customer, m)); c.classList.toggle('winter-hat', !!S.order.winter); c.classList.remove('bob'); void c.offsetWidth; c.classList.add('bob'); }
  function renderOrder() {
    const o = S.order, per = R.piecesFor(o);
    // the item the current step is about pulses, so the order reads as a to-do list
    const st = S.step, now = (k, ok) => (ok ? 'ok' : st === k ? 'now' : '');
    // a count sits on the tile's top corner, clear of the art and the name; the done tick takes that corner later
    const tile = (cls, icon, id, cnt, base) => `<span class="oi ${cls}">${cnt && cls !== 'ok' ? `<b class="cnt">${cnt}</b>` : ''}<span class="oic">${icon}</span><b class="lbl" data-w="82">${short(id, base)}</b></span>`;
    const fruitHtml = o.fruits.map((f) => { const got = S.made.fruits.filter((x) => x === f).length; return tile(now('fruit', got >= per), `<img src="${thumbs[f]}" alt="">`, f, `${Math.min(got, per)}/${per}`); }).join('');
    const topHtml = o.toppings.map((t) => tile(now('topping', S.made.toppings.includes(t)), `<img src="${thumbs['t_' + t]}" alt="">`, t)).join('');
    const art = o.art ? tile(now('draw', S.made.art === o.art), stencilIcon(o.art), o.art) : '';
    const baseOk = S.made.base === o.base && S.made.pour >= cfg.pour.band[0];
    const badgeOf = (ic, w) => `<span class="badge ${o.special || 'winter'}"><span>${ic}</span><b class="lbl">${T(w)}</b></span>`;
    const badge = o.special === 'recipe' ? badgeOf('📖', o.recipe) : o.special ? badgeOf(o.special === 'vip' ? '👑' : '⭐', o.special === 'vip' ? 'vipB' : 'todayB') : o.winter ? badgeOf('❄️', 'winterB') : '';
    const n = 1 + o.fruits.length + o.toppings.length + (o.art ? 1 : 0), b = $('bubble');
    b.innerHTML = `${badge}<div class="oitems" style="--cols:${n <= 4 ? n : Math.ceil(n / 2)}">${tile(now('pour', baseOk), bottleIcon(baseById[o.base].color), o.base, '', true)}${fruitHtml}${topHtml}${art}</div>`;
    fitAll(b.querySelectorAll('.lbl'));
    // the pour bar sits a gap under the bubble, whatever its height, and takes its width
    root.style.setProperty('--bub-real', b.offsetHeight + 'px'); root.style.setProperty('--bub-w', b.offsetWidth + 'px');
    // the plate keeps 8 px clear under the bubble and its bar (short screens ease the plate down a little)
    const cv = $('cv').getBoundingClientRect(), bb = b.getBoundingClientRect(), u = unit();
    if (cv.height > 0) scene.fitPlate((bb.bottom + 16 * u + 36 * u + 8 - cv.top) / cv.height);
  }
  function learn(k) { if (!save.learned[k]) { save.learned[k] = 1; persist(); } }

  // ---- little tasks and the gift box (rules in retain.js, numbers in game_config.json "retain")
  /** Shrinks a label's font until it fits its box (long words in some languages), never below 70 %. */
  function fitAll(els) {
    for (const el of els) {
      if (!el) continue; el.style.fontSize = '';
      const max = el.dataset.w ? parseFloat(el.dataset.w) * unit() : el.parentElement.clientWidth - 4, f0 = parseFloat(getComputedStyle(el).fontSize);
      for (let f = f0, lo = Math.max(f0 * (parseFloat(el.dataset.min) || 0.7), 18 * unit()); el.scrollWidth > max + 0.5 && f > lo; f -= f0 * 0.05) el.style.fontSize = f + 'px';
    }
  }
  const TASK_ICON = { cup: '🍨', star: '⭐', top: '🍒', pour: '🥛', art: '🎨' };
  const paying = [null, null]; // a chip showing a paid task for a moment: { t, until }
  /** Counts play toward the little tasks (not in the short first cup); a finished task pays at once and the next one takes its place. */
  function count(k, amount) {
    if (mode !== 'play' || !S || S.n === 0) return;
    for (const t of taskAdd(save.rt, k, amount)) {
      const i = save.rt.tasks.indexOf(t), old = { ...t };
      save.coins += t.coins; taskNext(RC, save.rt, t); persist(); // paid and replaced in the same save: a reload never pays twice
      paying[i] = { t: old, at: 0 }; // shown (with its sound) once the chip is in view: a task finished by serving waits for the rating card to close
    }
    renderGoals();
  }
  /** Each frame: a paid chip shows its payout for a moment, then the next task slides in. */
  function tickGoals(now) {
    if (mode !== 'play' || !S || S.n === 0 || S.step === 'serve' || !$('panel').hidden) return; // shown once play is back in view
    for (let i = 0; i < 2; i++) {
      const q = paying[i]; if (!q) continue;
      if (!q.at) {
        q.at = now; renderGoals(true); Sound.play('sfx_coin', 0.6, 1.25); setTimeout(() => alive && Sound.play('sfx_pop', 0.4, 1.6), 140); buzz('success'); renderCoins();
        const pill = $('coins'); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
        // the payout rises off the chip toward the coins
        const c = $('chip' + i), r = c.getBoundingClientRect(), h = $('hud').getBoundingClientRect(), fx = document.createElement('div');
        fx.className = 'chipfx out'; fx.innerHTML = `<i class="coin"></i>+${q.t.coins}`; fx.style.left = (r.left - h.left + r.width / 2 - 40 * unit()) + 'px'; fx.style.top = (r.top - h.top - 10 * unit()) + 'px';
        $('hud').appendChild(fx); setTimeout(() => fx.remove(), 1150);
      }
      else if (now - q.at > (RC.payShowS || 1.2) * 1000) { paying[i] = null; renderGoals(true, i); }
    }
  }
  function chipHtml(t, paid) {
    const k = Math.min(1, t.n / t.of);
    return `<span class="ci">${paid ? '✔' : TASK_ICON[t.k]}</span><span class="ct"><b class="lbl" data-w="184">${T('t_' + t.k)}</b><span class="cl"><i class="cb"><b style="width:${k * 100}%"></b></i><span class="cn">${t.n}/${t.of}</span><span class="cr"><i class="coin"></i>+${t.coins}</span></span></span>`;
  }
  let goalsKey = '';
  /** The bottom row: the gift box filling with play, then two little tasks (each always has a next one). */
  function renderGoals(force, slideIn) {
    const g = $('goals'); if (!g) return;
    const show = mode === 'play' && !!S && S.n > 0, was = g.hidden; g.hidden = !show; if (!show) return;
    if (was) { force = true; boxShown = -1; }
    const key = JSON.stringify([save.rt.tasks, paying.map((x) => x && x.t), lang]);
    if (key !== goalsKey || force) {
      goalsKey = key;
      for (let i = 0; i < 2; i++) {
        const c = $('chip' + i), t = paying[i] ? paying[i].t : save.rt.tasks[i]; if (!t) continue;
        c.className = 'chip gloss' + (paying[i] ? ' paid' : '') + (slideIn === i ? ' slide' : ''); c.innerHTML = chipHtml(t, !!paying[i]);
      }
      fitAll(g.querySelectorAll('.lbl'));
    }
    renderBox();
  }
  let boxShown = -1;
  function renderBox() {
    const f = boxFill(RC, save.rt), q = save.rt.ready ? 1 : Math.floor(f * 100) / 100; if (q === boxShown) return; boxShown = q;
    const el = $('giftT'); el.classList.toggle('ready', !!save.rt.ready);
    el.querySelector('.rf').style.strokeDashoffset = String(100 - q * 100);
    el.querySelector('.lbl').textContent = T(save.rt.ready ? 'giftReady' : 'giftC'); fitAll([el.querySelector('.lbl')]);
  }
  /** Active play fills the gift box (an idle player's does not); a full box waits and opens after this cup. */
  function fillBox(dt) {
    if (mode !== 'play' || !S || S.n === 0 || !$('panel').hidden || S.idle >= (RC.idleS || 10)) return; // from the first full cup, like the row it shows in
    if (boxAdd(RC, save.rt, dt)) { persist(); Sound.play('sfx_coin', 0.5, 1.5); buzz('success'); const el = $('giftT'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    renderBox();
  }
  /** Words under the top-bar buttons, in the player's language. */
  function renderCaps() {
    for (const [id, k] of [['coins', 'coinsC'], ['shelfBtn', 'shelfC'], ['langBtn', 'langC'], ['mute', 'soundC']]) { const c = $(id).querySelector('.cap'); c.textContent = T(k); }
    const h = $('hold').querySelector('.lbl'); h.textContent = T('freezeB');
    fitAll(root.querySelectorAll('#hud .top .cap, #hold .lbl'));
    const rc = ['shelfBtn', 'langBtn', 'mute'].map((id) => $(id).querySelector('.cap')), fmin = Math.min(...rc.map((c) => parseFloat(getComputedStyle(c).fontSize)));
    for (const c of rc) c.style.fontSize = fmin + 'px'; // one caption size across the round buttons
    // a caption wider than its round button gets matching side room, so neighbouring captions never touch
    for (const id of ['shelfBtn', 'langBtn', 'mute']) { const b = $(id), c = b.querySelector('.cap'); b.style.marginInline = ''; const over = Math.max(0, (c.scrollWidth - b.clientWidth) / 2); b.style.marginInline = over + 4 + 'px'; } // >= 8 px between captions
    renderUnlock(); barWord(); goalsKey = ''; boxShown = -1; renderGoals();
    if (S && S.order && $('bubble').innerHTML) renderOrder(); // the order's item names follow the language too
  }

  // ---- hint hand: shown on new gestures and after a few idle seconds; it never blocks a tap
  function hideHint() { $('hand').hidden = true; }
  function hint() {
    if (!S || S.busy || mode !== 'play' || !$('panel').hidden) return hideHint();
    const st = S.step; const learned = save.learned[st] && S.n > 0;
    if (S.idle < (learned ? cfg.hintAfter : 0.6)) return hideHint();
    const h = $('hand'), r = root.getBoundingClientRect();
    const at = (fx, fy, cls) => { h.hidden = false; h.className = 'hand h-' + cls; h.style.left = fx * 100 + '%'; h.style.top = fy * 100 + '%'; };
    const sc = (u, v) => scene.screenOf(scene.uvToWorld(u, v));
    const btn = (id) => { const b = root.querySelector(`#hud .slot[data-id="${id}"]`); if (!b) return null; const q = b.getBoundingClientRect(); return [(q.left + q.width * 0.6 - r.left) / r.width, (q.top + q.height * 0.6 - r.top) / r.height]; };
    const elAt = (el) => { const q = el.getBoundingClientRect(); return [(q.left + q.width * 0.6 - r.left) / r.width, (q.top + q.height * 0.55 - r.top) / r.height]; };
    if (st === 'pour') { const [x, y] = sc(0.5, 0.5); at(x, y, 'hold'); }
    else if (st === 'fruit') { const need = S.order.fruits.find((f) => S.made.fruits.filter((x) => x === f).length < R.piecesFor(S.order)); const p = need && btn(need); if (p) at(p[0], p[1], 'tap'); }
    else if (st === 'chop') { const f = scene.placed.find((x) => !x.burst); if (f) { const [x, y] = sc(f.u, f.v); at(x, y, 'tap'); } }
    else if (st === 'spread') { const [x, y] = sc(0.5, 0.5); at(x, y, 'swipe-x'); }
    else if (st === 'draw') { const p = S.order.art && S.made.art !== S.order.art ? btn(S.order.art) : null; if (p) at(p[0], p[1], 'tap'); else if (!S.made.art) { const [x, y] = sc(0.5, 0.5); at(x, y, 'swipe-x'); } else { const [x, y] = elAt($('action')); at(x, y, 'tap'); } }
    else if (st === 'freeze') { const [x, y] = elAt($('hold')); at(x, y, 'hold'); }
    else if (st === 'roll') { const ln = scene.lanes.find((l) => !l.done && !l.auto); if (ln) { const u = ln.x / PW + 0.5; const [x, y] = sc(u, RECT.v1 - 0.08); at(x, y, 'swipe-up'); } }
    else if (st === 'topping') { const t = S.order.toppings.find((x) => !S.made.toppings.includes(x)); const p = t ? btn(t) : null; if (p) at(p[0], p[1], 'tap'); else if (!$('action').hidden) { const [x, y] = elAt($('action')); at(x, y, 'tap'); } }
    else hideHint();
  }

  // ---------------------------------------------------------------- loop
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const rawDt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; // never backwards (a frame stamp can precede the start)
    const dt = rawDt * speed * (S && S.slow ? cfg.roll.slowMo || 0.4 : 1);
    if (S && mode === 'play') {
      S.t += dt; S.idle = S.pouring || S.freezing || S.holdBtn || S.drawing || S.spreading || S.lane || S.stencil ? 0 : S.idle + dt;
      if (S.busy && S.wait !== undefined) { S.wait -= dt; if (S.wait <= 0) { S.wait = undefined; go(S.si + 1); } }
      const st = S.step;
      if (st === 'pour') updatePour(dt);
      if (st === 'chop') updateChop(dt);
      if (st === 'spread') updateSpread(dt);
      if (st === 'draw') updateDraw(dt);
      if (st === 'freeze') updateFreeze(dt);
      if (st === 'roll') updateRoll(dt);
      if (st === 'cup') updateCup(dt);
      if (st === 'serve') updateServe(dt);
      hint(); fillBox(rawDt * speed); tickGoals(now);
    }
    if (mode === 'edit') scene.cup.rotation.y += rawDt * 0.6;
    scene.frame(dt);
  }

  // ---------------------------------------------------------------- wiring
  const onDown = (e) => down(e), onMove = (e) => move(e), onUp = (e) => up(e);
  const noMenu = (e) => e.preventDefault();
  root.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
  root.addEventListener('contextmenu', noMenu);
  const onVis = () => {
    Sound.suspend(document.hidden);
    if (document.hidden && S) {
      // the page went away mid-gesture: end it as if the finger lifted (a lost pointerup must not lock the plate)
      if (pid !== null) up({ pointerId: pid });
      S.pouring = false; S.freezing = false; S.holdBtn = false; loops.pour(false); loops.freeze(false);
    }
  };
  const onLost = (e) => { if (e.pointerId === pid) up(e); };
  root.addEventListener('lostpointercapture', onLost);
  const onBlur = () => { if (pid !== null) up({ pointerId: pid }); };
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', onVis);
  const onResize = () => { scene.resize(); fit(); renderCaps(); }; // captions refit to the new unit
  window.addEventListener('resize', onResize);
  /** One design unit: the 720x1280 layout scaled to fit inside the screen; the app itself fills the whole screen. */
  function fit() { const r = root.getBoundingClientRect(); root.style.setProperty('--u', String(Math.min(r.width / 720, r.height / 1280))); if (S && S.order && $('bubble').innerHTML) renderOrder(); }
  function unit() { return parseFloat(root.style.getPropertyValue('--u')) || Math.min(root.getBoundingClientRect().width / 720, root.getBoundingClientRect().height / 1280) || 1; }
  const hold = $('hold');
  hold.addEventListener('pointerdown', (e) => { e.stopPropagation(); Sound.unlock(cfg); if (S && S.step === 'freeze') { S.holdBtn = true; S.idle = 0; hideHint(); try { hold.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ } } });
  const holdOff = () => { if (S) S.holdBtn = false; };
  hold.addEventListener('pointerup', holdOff); hold.addEventListener('pointercancel', holdOff);
  $('mute').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('mute').querySelector('.ico').textContent = Sound.muted ? '🔇' : '🔊'; save.muted = Sound.muted; let muteTouched = false;
  $('mute').addEventListener('click', (e) => { e.stopPropagation(); muteTouched = true; Sound.unlock(cfg); Sound.setMuted(!Sound.muted); loops.pour(false); loops.freeze(false); save.muted = Sound.muted; $('mute').querySelector('.ico').textContent = Sound.muted ? '🔇' : '🔊'; persist(); });
  $('langBtn').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('langBtn').addEventListener('click', (e) => { e.stopPropagation(); const m = $('langs'); m.hidden = !m.hidden; });
  $('langs').innerHTML = LANGS.map((l) => `<button data-l="${l}" class="gloss">${cfg.langNames[l]}</button>`).join('');
  $('langs').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('langs').addEventListener('click', (e) => { e.stopPropagation(); const l = e.target.dataset && e.target.dataset.l; if (!l) return; lang = l; save.lang = l; setDir(); $('langs').hidden = true; persist(); if (S) { banner(S.step === 'serve' || S.peek !== undefined ? '' : T(S.step)); if (S.step === 'draw' || S.step === 'topping') showAction(T(S.step === 'draw' ? 'done' : 'serve'), () => go(S.si + 1)); if (S.step === 'topping' && !S.made.toppings.length) $('action').hidden = true; setTray(S.trayItems || []); const shareButton = $('shareBtn'); if (shareButton) shareButton.textContent = T('share'); const nextButton = $('nextBtn'); if (nextButton) nextButton.textContent = nextLabel(); } renderCaps(); });
  $('panel').addEventListener('pointerdown', (e) => e.stopPropagation());
  for (const id of ['shelfBtn', 'unlock']) { $(id).addEventListener('pointerdown', (e) => e.stopPropagation()); $(id).addEventListener('click', (e) => { e.stopPropagation(); Sound.unlock(cfg); Sound.play('sfx_pop', 0.4); openShelf(); }); }
  fit(); scene.resize(); renderCaps();

  try {
    lib.showGameParameters({ name: 'Ice Cream Roll Art', params: {
      'Pour speed': { key: 'pour.rate', type: 'slider', min: 0.2, max: 1, step: 0.02 },
      'Chops per fruit': { key: 'chop.hits', type: 'slider', min: 1, max: 6, step: 1 },
      'Freeze time (s)': { key: 'freeze.time', type: 'slider', min: 0.8, max: 5, step: 0.2 },
      'Roll lanes': { key: 'roll.lanes', type: 'slider', min: 3, max: 5, step: 1 },
      'Coins per star': { key: 'coins.perStar', type: 'slider', min: 1, max: 20, step: 1 },
    } });
  } catch (e) { /* host without a settings panel */ }

  if (mode === 'edit') {
    // a still showcase: the frozen sheet with a heart, and a finished cup beside nothing interactive
    newCup(); $('hud').classList.add('edit');
  } else {
    newCup();
    // the player's save: coins earned before it arrived are added on top, never overwritten
    const read = (tries) => Promise.resolve().then(() => lib.getUserGameState()).then((r) => {
      if (!alive) return;
      const st = r && r.state; const earned = save.coins, cups = save.cups, picked = save.lang, ownedBefore = save.owned.slice(), learnedBefore = { ...save.learned }, lastDailyBefore = Number(save.lastDaily) || 0, shelfBefore = (save.shelf || []).slice(), todayBefore = Number(save.todayDone) || 0, styleBefore = save.cupStyle, styleTouched = save.cupStyle !== 'pink', rtBefore = JSON.parse(JSON.stringify(save.rt)), winterTrialsBefore = R.normalizeWinterTrials(save.winterTrials), bookBefore = save.book.slice(), bookDoneBefore = save.bookDone;
      if (st && typeof st === 'object') {
        Object.assign(save, st);
        save.coins = (Number(st.coins) || 0) + earned; save.cups = (Number(st.cups) || 0) + cups;
        save.owned = [...new Set([...(Array.isArray(st.owned) ? st.owned : []), ...ownedBefore])];
        save.winterTrials = R.normalizeWinterTrials([...(Array.isArray(st.winterTrials) ? st.winterTrials : []), ...winterTrialsBefore]);
        save.learned = { ...(st.learned && typeof st.learned === 'object' ? st.learned : {}), ...learnedBefore };
        save.shelf = [...(Array.isArray(st.shelf) ? st.shelf : []), ...shelfBefore].slice(-24);
        if (picked) save.lang = picked;
        if (save.lang && LANGS.includes(save.lang)) { lang = save.lang; setDir(); if (S) { banner(S.step === 'serve' || S.peek !== undefined ? '' : T(S.step)); setTray(S.trayItems || []); } }
        if (muteTouched) save.muted = Sound.muted; else { Sound.setMuted(!!st.muted); $('mute').querySelector('.ico').textContent = Sound.muted ? '🔇' : '🔊'; }
        save.lastDaily = Math.max(Number(st.lastDaily) || 0, lastDailyBefore);
        save.todayDone = Math.max(Number(st.todayDone) || 0, todayBefore);
        save.book = R.cleanBook(cfg, [...(Array.isArray(st.book) ? st.book : []), ...bookBefore]); save.bookDone = st.bookDone === true || bookDoneBefore;
        save.rt = mergeRetain(RC, st.rt, rtBefore); // gifts and tasks: the stored ones lead, play before the save arrived counts on top
        if (styleTouched) save.cupStyle = styleBefore; else if (!(cfg.cupStyles || []).some((c) => c.id === save.cupStyle)) save.cupStyle = 'pink';
        if (S) { S.style = null; applyStyle(S.styleTry || save.cupStyle); }
        // a returning player who has not touched yet skips the short first cup
        // the save is in from here on, so the returning cup can be today's special or a recipe
        if (cups === 0 && save.cups > 0 && S && S.n === 0 && S.t < 30 && !S.touched) { saveLoaded = true; newCup(); }
      }
      saveLoaded = true; renderCoins(); if (S && S.trayItems) setTray(S.trayItems); renderCaps();
      if (earned || cups || picked || winterTrialsBefore.length) persist();
    }).catch(() => { if (alive) setTimeout(() => read(tries + 1), Math.min(6000, 1500 * (tries + 1))); /* never write blind; keep asking (a host slow for 15 s used to leave the whole session unsaved) */ });
    read(0);
  }
  const onTouched = () => { if (S) S.touched = true; };
  root.addEventListener('pointerdown', onTouched, true);
  if (window.__load) window.__load.done();
  raf = requestAnimationFrame((t) => { last = t; frame(t); });

  return {
    destroy() {
      alive = false; cancelAnimationFrame(raf); loops.pour(false); loops.freeze(false);
      root.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
      root.removeEventListener('contextmenu', noMenu); root.removeEventListener('pointerdown', onTouched, true); root.removeEventListener('lostpointercapture', onLost); window.removeEventListener('blur', onBlur); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('resize', onResize);
      scene.dispose(); root.innerHTML = '';
    },
    debug: {
      get S() { return S; }, get save() { return save; }, get lang() { return lang; }, scene, sheet, T, Sound, newCup, go, addFruit, addTop, useStencil, shareCup, makeShareImage, count, renderGoals, get rt() { return save.rt; }, RC,
      setLang(l) { lang = l; setDir(); renderCaps(); if (S && S.trayItems) setTray(S.trayItems); }, get saveLoaded() { return saveLoaded; }, openShelf, get snaps() { return snaps; },
      /** Client coordinates of plate point (u, v), for tests that touch like a finger. */
      client(u, v) { const [x, y] = scene.screenOf(scene.uvToWorld(u, v)); const r = root.querySelector('#cv').getBoundingClientRect(); return [r.left + x * r.width, r.top + y * r.height]; },
      get textures() { return scene.renderer.info.memory.textures; }, get geometries() { return scene.renderer.info.memory.geometries; },
    },
  };
}

const HTML = `
<div id="shop"><div id="cust" class="cust"></div><div id="bubble" class="bubble"></div></div>
<canvas id="cv"></canvas>
<div id="hud" class="hud">
  <div class="top"><div id="coins" class="pill gloss"><i class="coin"></i><b>0</b><span class="cap out"></span></div><button id="unlock" class="unlock gloss" aria-label="next unlock" hidden></button><span class="sp"></span><button id="shelfBtn" class="round gloss" aria-label="my cups"><span class="ico">🍨</span><span class="cap out" data-w="96"></span></button><button id="langBtn" class="round gloss" aria-label="language"><span class="ico">🌐</span><span class="cap out" data-w="96"></span></button><button id="mute" class="round gloss" aria-label="sound"><span class="ico">🔊</span><span class="cap out" data-w="96"></span></button></div>
  <div id="langs" class="langs" hidden></div>
  <div id="pops" class="pops"></div>
  <div id="bar" class="bar" hidden><em></em><i></i><b class="lbl"></b></div>
  <div class="low">
    <div id="steps" class="steps"></div>
    <div id="banner" class="banner out"></div>
    <div class="say"><div id="stencils" class="tray"></div><button id="action" class="big gloss out" hidden></button></div>
    <div id="tray" class="tray"></div>
    <button id="hold" class="hold gloss" hidden aria-label="freeze"><span class="ico">❄️</span><b class="lbl"></b></button>
  </div>
  <div id="goals" class="goals" hidden><div id="giftT" class="gtile gloss"><svg class="gring" viewBox="0 0 72 72" aria-hidden="true"><circle class="rt" cx="36" cy="36" r="31"/><circle class="rf" cx="36" cy="36" r="31" pathLength="100"/></svg><span class="gi">🎁</span><b class="lbl" data-w="104"></b></div><div id="chip0" class="chip gloss"></div><div id="chip1" class="chip gloss"></div></div>
  <div id="hand" class="hand" hidden>👆</div>
  <div id="panel" class="panel" hidden></div>
</div>`;

window.run = run;

// Outside Astrocade (?local): stand in for the host, read the config file and start.
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('local') && !window.lib) {
  const none = async () => ({});
  const store = { state: window.__preset || null };
  window.lib = { showGameParameters() {}, log() {}, getUserGameState: async () => (window.__saveFails ? Promise.reject(new Error('offline')) : { state: store.state }),
    saveUserGameState: async (s) => { store.state = s; (window.__writes = window.__writes || []).push(s); }, addPlayerScoreToLeaderboard: none, getTopNEntriesFromLeaderboard: none,
    share: async (o) => { window.__shared = o; }, shouldUseTouchControls: () => matchMedia('(pointer: coarse)').matches, haptics: { play() {}, start() {}, stop() {} } };
  Promise.all([fetch('./game_config.json').then((r) => r.json()), fetch('./asset_map.json').then((r) => r.json()).catch(() => ({}))]).then(([c, assets]) => {
    window.lib.getAsset = (id) => (window.__noAssets ? undefined : assets[id] ? { ...assets[id], url: './' + id + (assets[id].type === 'audio' ? '.mp3' : '.webp') } : undefined);
    window.gameConfig = c; run(new URLSearchParams(location.search).get('mode') || 'play');
  });
}
