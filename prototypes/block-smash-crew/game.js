// PROTOTYPE - NOT FOR PRODUCTION
// Genre: first-person smashing, exploding, destruction action for kids (ages 5-12), 3D, portrait, phone and computer.
// Block Smash Crew: Smash & Destroy Buildings. A demolition kid in a hard hat smashes cheerful block buildings (cottage, candy
// shop, castle, lighthouse, toy factory, ice palace, jungle temple, space base) to find 3 stars in each: one in the
// treasure chest inside a steel vault, one high up, one deep inside. First person with the hammer in hand; the device
// is found by itself: phone = stick + drag to look + HIT button, computer = WASD + mouse + click/Space. Only the stick
// or the keys walk; a tap smashes a block in reach. Anything left without support falls and shatters.
// Tools: hammer, bomb, rocket, wrecking ball, black hole, meteor. All stars found = SMASH TIME (every tool, no wait,
// double coins). Stars for wrecking 50% and 80%; coins unlock tools. No timer, no losing. 7 languages.
// Modules: voxels.js (grid, mesher, collapse), levels.js (buildings), world.js (play rules), logic.js (numbers),
// scene.js (3D look; Three.js r187 loaded by index.html).
/* global THREE */ // set on window by index.html before run() starts the game
import * as L from './logic.js';
import * as WD from './world.js';
import { createScene } from './scene.js';
import * as UI from './ui.js';

const LANGS = ['en', 'ar', 'es', 'fr', 'vi', 'hi', 'bn', 'id'];
const STAR_SVG = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7b0"/><stop offset=".5" stop-color="#ffd21f"/><stop offset="1" stop-color="#ff9f00"/></linearGradient></defs><path d="M50 6 61 37 94 37 67 57 77 90 50 70 23 90 33 57 6 37 39 37Z" fill="url(#g)" stroke="#7a4a00" stroke-width="7" stroke-linejoin="round"/><ellipse cx="40" cy="34" rx="7" ry="4" fill="#fff" opacity=".7" transform="rotate(-35 40 34)"/></svg>');
const TROPHY_SVG = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset=".55" stop-color="#ffc21f"/><stop offset="1" stop-color="#e08a00"/></linearGradient></defs><g stroke="#7a4a00" stroke-width="6" stroke-linejoin="round" fill="url(#t)"><path d="M26 12h48v22c0 16-10 28-24 28S26 50 26 34z"/><path d="M26 18H12c0 16 8 24 18 24M74 18h14c0 16-8 24-18 24" fill="none"/><path d="M44 60h12v14H44z"/><path d="M30 76h40v12H30z"/></g><ellipse cx="40" cy="26" rx="5" ry="9" fill="#fff" opacity=".6"/></svg>');
const buzz = (kind) => { try { lib.haptics.play(kind); } catch (e) { /* no vibration here */ } };

// ---------------------------------------------------------------- sound: all made in code, no files to load
const Sound = (() => {
  let ctx = null, master = null, music = null, muted = false, noise = null, seq = 0, step = 0, nextT = 0, tempo = 118, lastCoin = 0;
  // det: the pitch of the code-made sound being started (1 = as written); lastRate: the last hammer hit's pitch
  let det = 1, lastRate = 1, comp = null;
  const buf = {}; let loading = false, song = null; // recorded sounds (from the asset map), the music loop playing
  const ensure = (cfg) => {
    if (ctx) return ctx;
    // the music gain starts at 0 for a muted save (setMuted may have run before the context existed)
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.75; limit(cfg); music = ctx.createGain(); music.gain.value = muted ? 0 : 0.13; music.connect(master); } catch (e) { ctx = null; }
    if (ctx) { noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return ctx;
  };
  /** The master bus ends in a limiter (feel.mix.limiter): stacked layers and chains of blasts cannot clip. */
  function limit(cfg) {
    const M = cfg && cfg.feel && cfg.feel.mix && cfg.feel.mix.limiter;
    if (!M || !ctx.createDynamicsCompressor) { master.connect(ctx.destination); return; }
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = M.threshold; comp.knee.value = M.knee; comp.ratio.value = M.ratio; comp.attack.value = M.attack; comp.release.value = M.release;
    master.connect(comp); comp.connect(ctx.destination);
  }
  function tone(type, f0, f1, dur, vol, at = 0, dest = master) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0 * det, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * det), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  function hiss(f0, f1, dur, vol, type = 'bandpass', at = 0, q = 1.2) {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = type; f.frequency.setValueAtTime(f0 * det, t); f.frequency.exponentialRampToValueAtTime(f1 * det, t + dur); f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const fx = {
    // a toy robot knocked flying: a springy boing over a tin clank; back on its feet: a happy rising beep
    // (k: the pitch, 1 = as it is; the boss's boing is lower)
    boing(a, k = 1) { tone('sine', 180 * k, 720 * k, 0.28, 0.45); tone('triangle', 900 * k, 300 * k, 0.12, 0.18); hiss(2500 * k, 900 * k, 0.08, 0.16); },
    reboot() { [660, 880, 1320].forEach((f, i) => tone('square', f, f, 0.07, 0.07, i * 0.07)); },
    swing(k = 1) { hiss(500, 2200, 0.14, 0.12 * k); },
    wood(k) { hiss(900, 300, 0.16, 0.45 * k); tone('sine', 190, 80, 0.12, 0.5 * k); },
    brick(k) { hiss(1300, 200, 0.22, 0.5 * k, 'lowpass'); tone('sine', 120, 50, 0.16, 0.55 * k); },
    glass(k) { hiss(5000, 3000, 0.25, 0.25 * k, 'highpass'); for (let i = 0; i < 4; i++) tone('sine', 1800 + Math.random() * 1800, 1500, 0.18, 0.12 * k, i * 0.035); },
    metal() { [523, 784, 1175].forEach((f, i) => tone('triangle', f, f * 0.99, 0.5, 0.18 / (i + 1))); hiss(3000, 1500, 0.08, 0.2); },
    soft(k) { hiss(1700, 180, 0.16, 0.42 * k, 'lowpass'); tone('triangle', 240, 68, 0.15, 0.55 * k); tone('square', 125, 78, 0.07, 0.12 * k, 0.02); },
    coinS() { tone('triangle', 1319, 1319, 0.06, 0.12); tone('triangle', 1760, 1760, 0.12, 0.12, 0.05); },
    gem() { [1047, 1319, 1568, 2093].forEach((f, i) => tone('sine', f, f, 0.14, 0.2, i * 0.05)); },
    boom(k) { hiss(1600, 60, 0.6 + k * 0.5, 0.75, 'lowpass', 0, 0.8); tone('sine', 90, 30, 0.5 + k * 0.4, 0.8); tone('square', 60, 30, 0.2, 0.15); },
    crash(k) { hiss(900, 70, 0.5 + k * 0.6, 0.6 * Math.min(1, 0.5 + k), 'lowpass', 0, 0.7); tone('sine', 70, 35, 0.4, 0.6); for (let i = 0; i < 4; i++) hiss(1500, 400, 0.12, 0.25, 'bandpass', 0.05 + i * 0.07); },
    star() { [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, f, 0.18, 0.28, i * 0.07)); },
    treasure() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, 0.22, 0.3, i * 0.08)); hiss(6000, 3000, 0.6, 0.12, 'highpass', 0.1); },
    fever() { for (let i = 0; i < 8; i++) tone('square', 400 + i * 120, 500 + i * 140, 0.08, 0.12, i * 0.05); },
    clear() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, 0.22, 0.3, i * 0.1)); },
    fanfare() { [784, 988, 1175, 1568, 1319, 1568].forEach((f, i) => tone('square', f, f, 0.16, 0.09, i * 0.08)); [392, 523].forEach((f, i) => tone('triangle', f, f, 0.6, 0.25, i * 0.16)); hiss(7000, 4000, 0.7, 0.1, 'highpass', 0.2); },
    horn() { [392, 392, 523].forEach((f, i) => tone('sawtooth', f, f * 1.01, 0.18, 0.07, i * 0.2)); },
    blip(f = 660) { tone('square', f, f, 0.06, 0.1); },
    unlock() { [659, 784, 988, 1319, 1568].forEach((f, i) => tone('sine', f, f * 1.01, 0.16, 0.3, i * 0.06)); },
    no() { tone('square', 220, 160, 0.14, 0.12); },
    throwS() { hiss(700, 1800, 0.18, 0.18); },
    rocket() { hiss(400, 3000, 0.5, 0.3); },
    roll() { tone('sine', 55, 45, 0.25, 0.3); hiss(400, 200, 0.2, 0.2, 'lowpass'); },
    hole() { tone('sine', 120, 40, 1.6, 0.4); tone('sine', 600, 90, 1.4, 0.12); },
    meteor() { tone('sine', 2200, 300, 0.85, 0.15); },
    step() { hiss(600, 300, 0.05, 0.06); },
    timber() { tone('sawtooth', 140, 90, 0.5, 0.08); hiss(900, 200, 1.1, 0.25, 'lowpass', 0.4); },
    fuse() { hiss(4000, 2500, 0.5, 0.12, 'highpass'); },
  };
  // a bouncy loop: bass on the beat, a marimba-ish melody
  const BASS = [45, 45, 52, 52, 50, 50, 47, 52], MEL = [69, 0, 72, 76, 0, 72, 69, 0, 71, 0, 74, 79, 0, 76, 74, 0];
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function tick() {
    if (!ctx || muted || ctx.state !== 'running' || song) return; // the recorded music plays instead
    const spb = 60 / tempo / 2;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.3) {
      const at = nextT - ctx.currentTime, s = step % 16;
      if (s % 2 === 0) tone('triangle', midi(BASS[(step >> 2) % 8] - 12), midi(BASS[(step >> 2) % 8] - 12), spb * 1.6, 0.5, at, music);
      if (MEL[s]) tone('sine', midi(MEL[s]), midi(MEL[s]), spb * 1.2, 0.3, at, music);
      if (s % 4 === 0) tone('sine', 120, 45, 0.12, 0.6, at, music);
      if (s % 4 === 2) { const t = ctx.currentTime + at, src = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); src.buffer = noise; f.type = 'highpass'; f.frequency.value = 6000; g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); src.connect(f).connect(g).connect(music); src.start(t); src.stop(t + 0.06); }
      nextT += spb; step++;
    }
  }
  /** Loads the recorded sounds named in cfg.sounds; until one arrives (or if it never does) its sound is made in code. */
  function load(cfg) {
    if (loading || !ctx || !cfg.sounds) return; loading = true;
    for (const [name, sd] of Object.entries(cfg.sounds)) {
      let a = null; try { a = lib.getAsset(sd.id); } catch (e) { /* no asset map */ }
      if (!a || !a.url) continue;
      fetch(a.url).then((r) => r.arrayBuffer()).then((b) => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej))).then((b) => { buf[name] = { b, ...sd }; if (name === 'music') startSong(); }).catch(() => { /* keep the code-made sound */ });
    }
  }
  function playBuf(id, vol, rate) {
    const sd = buf[id], src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = sd.b; src.playbackRate.value = rate || 0.94 + Math.random() * 0.12; g.gain.value = sd.gain * Math.min(1.2, vol);
    src.connect(g).connect(master);
    const end = sd.end ? sd.end - sd.skip : undefined;
    // end is buffer time: at playback rate r the source stops after end / r seconds, so the fade-out is timed by that
    if (end) { const t = ctx.currentTime, r = src.playbackRate.value; g.gain.setValueAtTime(sd.gain * Math.min(1.2, vol), t + end * 0.8 / r); g.gain.linearRampToValueAtTime(0.0001, t + end / r); }
    src.start(0, sd.skip || 0, end);
  }
  /**
   * The hammer landing, in three layers: a sharp click, the body of the material hit (its recorded sound, or the
   * code-made one), and a low thump that grows with the n blocks broken. Each hit gets its own pitch within
   * ±H.pitch, never the last hit's. H = cfg.feel.hammer.sound; clang = it bounced off steel.
   */
  function hammer(H, body, n, clang) {
    let rate = 1 + (Math.random() * 2 - 1) * H.pitch;
    if (Math.abs(rate - lastRate) < H.pitch * 0.3) rate += (rate >= lastRate ? 1 : -1) * H.pitch * 0.45;
    lastRate = rate;
    const C = H.click, T = H.thump, k = clang ? H.clang.body : H.body;
    // the pitch is put back even when a layer throws (it would detune every code-made sound after it)
    det = rate;
    try {
      // 1. the click: a few milliseconds of bright noise and a tick
      hiss(C.f * 1.6, C.f, C.dur, C.gain, 'highpass'); tone('square', C.f * 0.5, C.f * 0.22, C.dur, C.gain * 0.5);
      // 2. the body
      if (buf[body]) playBuf(body, k, rate); else fx[body](k);
      // 3. the thump: low, longer and louder the more blocks broke
      const g = clang ? H.clang.thump : Math.min(T.max, T.gain + T.per * n), d = Math.min(T.durMax, T.dur + T.durPer * n);
      tone('sine', T.f0, T.f1, d, g); if (n > 6) hiss(260, 70, d, g * 0.5, 'lowpass');
    } finally { det = 1; }
  }
  /**
   * A sound made of layers from config (S = {pitch, layers}): each layer is a tone, a filtered noise, or a sound id
   * (recorded if it has arrived, else code-made). k (0..1, a blast's size) scales the layers marked k. The whole
   * sound gets its own pitch within ±S.pitch, never the last one's.
   */
  function layers(S, k) {
    let rate = 1 + (Math.random() * 2 - 1) * S.pitch;
    if (Math.abs(rate - lastRate) < S.pitch * 0.3) rate += (rate >= lastRate ? 1 : -1) * S.pitch * 0.45;
    lastRate = rate; det = rate;
    try {
      for (const l of S.layers) {
        const g = l.g * (l.k ? k : 1), d = l.d ? l.d * (l.k ? 0.6 + 0.8 * k : 1) : 0;
        if (l.t === 'tone') tone(l.w || 'sine', l.f0, l.f1, d, Math.max(0.0002, g), l.at || 0);
        else if (l.t === 'hiss') hiss(l.f0, l.f1, d, Math.max(0.0002, g), l.ft || 'bandpass', l.at || 0, l.q || 1.2);
        else if (buf[l.id]) playBuf(l.id, g, rate);
        else if (fx[l.id]) fx[l.id](g);
      }
    } finally { det = 1; }
  }
  function startSong() {
    if (!buf.music || song || !ctx) return;
    song = ctx.createBufferSource(); song.buffer = buf.music.b; song.loop = true; song.playbackRate.value = tempo / 118;
    const g = ctx.createGain(); g.gain.value = buf.music.gain * 0.5; song.connect(g).connect(music); song.start();
  }
  // one sound of a kind per frame: the same sound asked for again before the frame is over is not made twice
  const seen = new Set();
  const once = (k) => { if (seen.has(k)) return false; if (!seen.size) setTimeout(() => seen.clear(), 0); seen.add(k); return true; };
  return {
    unlock(cfg) { ensure(cfg); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); if (ctx && !seq) seq = setInterval(tick, 100); if (cfg) load(cfg); if (buf.music && !song) startSong(); }, // after run() again the recorded music comes back
    play(id, a = 1, rate) { if (!ctx || muted || ctx.state !== 'running' || !once(id)) return; if (id === 'coinS') { const n = ctx.currentTime; if (n - lastCoin < 0.05) return; lastCoin = n; } if (buf[id]) playBuf(id, a, rate); else fx[id](a, rate); },
    /** The hammer's hit sound (see hammer above); silent like play() while muted or before the first touch. */
    hammer(H, body, n = 0, clang = false) { if (!ctx || muted || ctx.state !== 'running' || !once('hammer:' + body)) return; hammer(H, body, n, clang); },
    get lastRate() { return lastRate; },
    /** A layered sound from config (see layers above); silent like play() while muted or before the first touch. */
    layers(S, k = 1) { if (!ctx || muted || ctx.state !== 'running' || !S || !once(S)) return; layers(S, k); },
    /** The limiter on the master bus: its settings and how many dB it is taking off right now (null without one). */
    get limiter() { return comp ? { threshold: comp.threshold.value, knee: comp.knee.value, ratio: comp.ratio.value, attack: comp.attack.value, release: comp.release.value, reduction: comp.reduction } : null; },
    setTempo(t) { tempo = t; if (song) song.playbackRate.value = t / 118; },
    get recorded() { return Object.keys(buf).length; },
    get musicLevel() { return music ? music.gain.value : null; }, get songOn() { return !!song; },
    get muted() { return muted; },
    setMuted(v) { muted = !!v; if (music && ctx) music.gain.setTargetAtTime(muted ? 0 : 0.13, ctx.currentTime, 0.05); },
    suspend(v) { if (!ctx) return; if (v) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); },
    stop() { clearInterval(seq); seq = 0; if (song) { try { song.stop(); } catch (e) { /* stopped */ } song = null; } },
    get running() { return !!ctx && ctx.state === 'running'; },
  };
})();

let app = null, pendingMode = null;
function showRetry() {
  const root = document.getElementById('app') || document.body;
  if (window.__load) window.__load.done();
  root.innerHTML = '<button style="position:absolute;inset:0;margin:auto;width:40%;aspect-ratio:1;border-radius:50%;border:6px solid #fff;background:#ff6a2a;color:#fff;font-size:12vmin;cursor:pointer" aria-label="Retry">↻</button>';
  root.querySelector('button').onclick = () => location.reload();
}
/** Host entry: 'play' or 'edit'; may come before Three.js has arrived and may come more than once. */
function run(mode) {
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
  // dev:start
  window.__game = app.debug;
  // dev:end
}

function startGame(mode) {
  const cfg = window.gameConfig || {};
  const root = document.getElementById('app') || document.body;
  // the opening that index.html painted (its backdrop and the title, marked data-keep) stays where it is: the game is built under it
  for (const c of [...root.children]) if (!c.hasAttribute('data-keep')) c.remove();
  root.insertAdjacentHTML('afterbegin', HTML);
  if (!root.querySelector('#title')) root.insertAdjacentHTML('beforeend', '<div id="title" class="title" data-keep></div>');
  // titlePre: the opening's title is up (showTitle keeps its words). Its class pre goes only once the HUD's attract state is set
  // (newLevel): a style pass in between would hide it for a moment and its words would land again
  let titlePre = root.querySelector('#title').classList.contains('pre');
  if (window.__boot) window.__boot.live = true;
  const $ = (id) => root.querySelector('#' + id);
  const qs = new URLSearchParams(location.search);
  // the world's clock multiplier (1 in play)
  let speed = 1;
  // dev:start
  speed = Number(qs.get('speed')) || 1;
  // dev:end
  // ?tier=high (dev only) pins the high quality tier: no weak-phone start, no automatic stepping (for captures on a slow test GPU)
  let tierPin = '';
  // dev:start
  tierPin = qs.get('tier') || '';
  // dev:end
  let alive = true, raf = 0, last = performance.now();

  // ---- language
  let lang = L.detectLang(typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : [], LANGS);
  const T = (k, v) => String((cfg.strings[lang] || {})[k] || cfg.strings.en[k] || k).replace('{n}', v);
  const setDir = () => { root.dir = lang === 'ar' ? 'rtl' : 'ltr'; root.lang = lang; const np = root.querySelector('#nextpill'); if (np && !np.firstChild) np.innerHTML = UI.icon('play', 'flip') + UI.icon('play', 'flip'); };
  setDir();

  // ---- save: one slot; nothing is written until the player's own save has been read
  const LESSONS = ['bomb', 'drag', 'shop', 'walk', 'hit'];
  const save = { v: 1, coins: 0, total: 0, level: 0, best: {}, owned: ['hammer', 'bomb'], lv: {}, learned: { bomb: false, drag: false, shop: false, walk: false, hit: false }, muted: false, lang: null, blocks: 0, levels: 0, day: 0, dailyDone: 0, teaseDay: 0, bestBlast: 0, firstCrashDone: false };
  // three small missions at a time (cfg.missions); their progress lives in the save
  save.missions = L.missionsFill(cfg, null, save.owned);
  let saveLoaded = false, persistT = 0, dirtySave = false;
  const persist = () => { if (mode === 'play' && saveLoaded) { dirtySave = false; Promise.resolve().then(() => lib.saveUserGameState(JSON.parse(JSON.stringify(save)))).catch(() => {}); } };
  const persistSoon = () => { dirtySave = true; };

  // ---- scene and world
  const cv = $('cv'), scene = createScene(cv, cfg);
  const signLang = () => scene.setSignLang(lang, (cfg.signs || {})[lang] || (cfg.signs || {}).en || []);
  signLang();
  let W = null, demo = true, touched = false, sel = 'hammer', resultsOpen = false, paidStars = null, levelPaid = 0, lastLevelShown = -1, demoT = 0, tipKey = null, hardHint = null, dailyChecked = false;
  // the chain (cfg.flow): buildings follow one another without a card; the card comes every flow.cardEvery buildings,
  // and never before flow.cardAfterSec of play. playT = seconds played since the first touch; chain = the buildings
  // finished since the last card; chainT = seconds until the next building starts by itself (-1: not waiting)
  let playT = 0, chainT = -1, chainBonus = 0;
  // what this building's end has paid so far (the result card shows it again when it is opened again)
  let paidBonus = 0;
  const chain = { n: 0, coins: 0, smashed: 0 };
  function newLevel(n, opts = {}) {
    celGen++; celAt = 0; chainT = -1;
    W = WD.createWorld(cfg, n, { demo: !!opts.demo, owned: save.owned, lv: save.lv, daily: !!opts.daily, coinMult: opts.daily ? cfg.daily.mult : 1, firstCrash: !!opts.firstCrash });
    demo = !!opts.demo;
    // the attract show starts its script over on every building; the HUD is put away while it runs
    if (demo) { showT = 0; showI = 0; showAll = 0; if (!opts.cut) { showHome = n; showN = 0; } }
    $('hud').classList.toggle('attract', demo && mode === 'play'); $('title').classList.remove('pre');
    if (demo && mode === 'play') showTitle(); else titleOn = false;
    scene.setLevel(W);
    sel = 'hammer'; resultsOpen = false; paidStars = null; levelPaid = 0; paidBonus = 0; hardHint = null; idleT = 0; firstTap = false;
    $('crashShare').hidden = true; crashImage = null; $('tutorialLabel').hidden = true;
    // a finger from the last level does not steer this one; in a chain the thumb stays where it is: the stick and a
    // held HIT go on in the next building (the player never let go)
    if (!opts.chain) { ptr = null; stick = null; hitHeld = false; if ($('stick')) { $('stick').hidden = true; $('stickHome').hidden = false; } }
    toolEls.bomb.classList.remove('hint');
    // (the settings stay open over the attract show: its next building, or a save that came late, is no reason to close them)
    $('panel').hidden = true; $('shop').hidden = true; if (!demo) $('settings').hidden = true; $('nextpill').hidden = true; $('fever').hidden = true; $('ftime').hidden = true;
    Sound.setTempo(118);
    renderTools(); renderTop();
    if (!demo && lastLevelShown !== n && W.boss) setTimeout(() => { if (alive && W && W.n === n) Sound.play('fever'); }, 500);
    if (!demo && (lastLevelShown !== n || W.daily)) { lastLevelShown = n; levelCard(n); }
    coachK = '-'; showCoach(null); walkD = 0; walkT = 0; aimT = 0; lostT = 0; starsFlown = 0; lastHX = W.hero.x; lastHZ = W.hero.z;
    setTip(demo ? 'tap' : 'find');
  }

  // ---- HUD
  const toolEls = {};
  const TN_W = 64; // a tool name's widest run (frame units): the 96-unit inside of a tool less 16 units (8 px) each side
  $('tools').innerHTML = cfg.tools.map((t) => `<button class="tool gloss" data-t="${t.id}" aria-label="${t.id}"><span class="ic">${UI.icon(t.id)}</span><span class="tn"></span><i class="cd"></i><i class="tp" hidden><b></b></i><span class="free" hidden></span><span class="lock" hidden><i class="coin"></i><b></b></span></button>`).join('');
  for (const b of $('tools').querySelectorAll('.tool')) toolEls[b.dataset.t] = b;
  // the HIT button's verb follows the tool (BONK, BOOM, FIRE, SWING, PULL, CRASH); its ready pulse is tuned in the config
  const VERB = { hammer: 'vHammer', bomb: 'vBomb', rocket: 'vRocket', ball: 'vBall', hole: 'vHole', meteor: 'vMeteor' };
  root.style.setProperty('--fev-pulse', cfg.fever.pulseSec + 's');
  { const hp = cfg.hitPulse; root.style.setProperty('--wave-dur', cfg.waves.banner + 's'); root.style.setProperty('--tp-dur', cfg.toolBar.pulse + 's'); root.style.setProperty('--hp-cycle', hp.cycle + 's'); root.style.setProperty('--hp-glow', String(hp.glow)); root.style.setProperty('--hp-bright', String(hp.bright)); root.style.setProperty('--hp-dim', String(hp.dim)); }
  let hitLabel = '';
  function labelHit() { const el = $('hit').querySelector('.hl'), t = T(VERB[sel] || 'vHammer'); if (hitLabel === t + lang) return; hitLabel = t + lang; el.textContent = t; fitText(el, 132, 30); const g = $('gearL'); g.textContent = T('settings'); fitText(g, 150, 20); }
  $('stars').innerHTML = '<img class="st" alt=""><img class="st" alt=""><img class="st" alt="">';
  $('stars').querySelectorAll('img').forEach((i) => { i.src = STAR_SVG; });
  $('bar').innerHTML = `<b></b><i style="left:${cfg.stars.wreck1 * 100}%"></i><i style="left:${cfg.stars.wreck2 * 100}%"></i><span class="pct"></span>`;
  $('bar').querySelectorAll('i').forEach((i) => { const im = document.createElement('img'); im.src = TROPHY_SVG; im.style.width = '100%'; i.appendChild(im); });
  const shown = { coins: -1, got: -1, wreck: -1, tools: '' };
  // the top bar is looked at when an event or the coins ask for it (and a few times a second in any case)
  let topDirty = true, topT = 0, bumpAt = 0;
  /** A panel that pauses the world is open (the shop and album, the settings). */
  const modalOpen = () => !$('shop').hidden || !$('settings').hidden;
  const usable = (id) => save.owned.includes(id) || (W && (W.fever > 0 || !W.tried.has(id)));
  function renderTools() {
    // the next tool to unlock (the rule of the result card's meter) carries a thin bar: coins in hand / its price
    const nt = L.nextTool(cfg, save.owned, save.coins), full = !!nt && nt.have >= nt.need;
    for (const t of cfg.tools) {
      const el = toolEls[t.id], owned = save.owned.includes(t.id), fever = W && W.fever > 0;
      const tp = el.querySelector('.tp'), next = !!nt && nt.tool.id === t.id;
      tp.hidden = !next; if (next) tp.firstChild.style.width = Math.round(nt.have / nt.need * 100) + '%';
      // one pulse at the moment the coins reach the price (not when a level starts with enough)
      if (next && full && shown.nt === t.id + ':0' && !demo) { tp.classList.remove('go'); void tp.offsetWidth; tp.classList.add('go'); }
      el.classList.toggle('sel', sel === t.id);
      el.classList.toggle('locked', !owned && !fever);
      const lock = el.querySelector('.lock'); lock.hidden = owned || fever; lock.querySelector('b').textContent = fmt(t.cost);
      const free = el.querySelector('.free'); free.hidden = owned || fever || !W || W.tried.has(t.id); if (free.textContent !== T('tryFree')) free.textContent = T('tryFree');
      // fitted once per language, when it shows (a badge hidden during a language change keeps no stale size)
      if (!free.hidden && free.dataset.l !== lang) { free.dataset.l = lang; fitText(free, 100, 18); }
      el.classList.toggle('can', !owned && save.coins >= t.cost);
    }
    // each tool's name under its icon, all at one size: the longest name sets it (fitted once per language)
    if (shown.tnL !== lang) {
      shown.tnL = lang; const names = cfg.tools.map((t) => { const n = toolEls[t.id].querySelector('.tn'); n.textContent = T('tn_' + t.id); n.style.fontSize = ''; return n; });
      const k = unit(), over = () => names.some((n) => n.scrollWidth / k > TN_W + 0.5);
      for (let f = 18; over() && f > 18 * 0.7; ) { f = Math.max(18 * 0.7, f * 0.94); for (const n of names) n.style.fontSize = `calc(var(--u)*${f.toFixed(1)}px)`; }
    }
    shown.nt = nt ? nt.tool.id + (full ? ':1' : ':0') : '';
    labelHit();
  }
  function renderTop() {
    const coins = save.coins;
    // something to buy: a red "!" on the coins (always), and the pulse until the shop has been opened once
    if (coins !== shown.coins || shown.dot === undefined) { const can = saveLoaded && L.canBuy(cfg, save.owned, save.lv, coins); $('coins').classList.toggle('can', can && !save.learned.shop); $('dot').hidden = !can; shown.dot = can; }
    if (coins !== shown.coins) { const el = $('coins'), s = fmt(coins); if (s !== shown.coinsS) { shown.coinsS = s; el.querySelector('b').textContent = s; } if (shown.coins >= 0 && coins > shown.coins && performance.now() >= bumpAt) { bumpAt = performance.now() + cfg.words.bumpGap * 1000; if (el.classList.contains('bump')) { el.classList.remove('bump'); requestAnimationFrame(() => el.classList.add('bump')); } else el.classList.add('bump'); } shown.coins = coins; renderTools(); }
    const got = W ? Math.min(3, W.got) : 0;
    if (got !== shown.got) { $('stars').querySelectorAll('img').forEach((im, i) => im.classList.toggle('on', i < got)); shown.got = got; }
    const wr = W ? Math.round(WD.wreck(W) * 100) : 0;
    if (wr !== shown.wreck) { const bar = $('bar'); bar.querySelector('b').style.width = wr + '%'; bar.querySelector('.pct').textContent = wr + '%'; const is = bar.querySelectorAll('i'); is[0].classList.toggle('on', wr >= cfg.stars.wreck1 * 100); is[1].classList.toggle('on', wr >= cfg.stars.wreck2 * 100); if (shown.wreck >= 0 && W && !demo) { if (shown.wreck < cfg.stars.wreck1 * 100 && wr >= cfg.stars.wreck1 * 100) starPop(); if (shown.wreck < cfg.stars.wreck2 * 100 && wr >= cfg.stars.wreck2 * 100) starPop(); } shown.wreck = wr; }
  }
  const fmt = (n) => (n >= 1e6 ? (Math.floor(n / 1e5) / 10).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : n >= 10000 ? (Math.floor(n / 100) / 10).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n));
  /** A whole number with thousands commas (1,234), for the brag line. */
  const commas = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  // ---- words at eye level share the view. Each new one takes the free place nearest to where it belongs: clear of
  // the crosshair, of the status lines under the top bar, of the coach's label, of the controls and of every word
  // still up (its way up included). A word with no free place waits a moment and tries again; a coin count is dropped
  // at once, a small word after its last try. Words never stand on each other: the big word that must be seen and
  // still has no place takes it, and the words under it go.
  const WORDS = { top: 156, bottom: 920, side: 12, gap: 8, rise: 0.4, life: 950, wait: 220, tries: 4, cross: { l: 270, t: 566, r: 450, b: 714 }, up: [] };
  /** Screen pixels per frame unit. */
  // the root's box is measured in fit() (the start, a resize, a turn of the phone) and read from here
  let rootBox = null;
  const rootRect = () => rootBox || (rootBox = root.getBoundingClientRect());
  const unit = () => rootRect().width / 720 || 1;
  // a word's fitted size, measured once per language, class and text (forgotten when the screen or a font changes)
  const wordSize = new Map();
  // a text's width in screen pixels in a CSS font, from a canvas (no layout)
  let textCtx = null, textFont = '';
  const textW = (font, t) => { if (!textCtx) textCtx = document.createElement('canvas').getContext('2d'); if (textFont !== font) { textFont = font; textCtx.font = font; } return textCtx.measureText(t).width; };
  // while the world steps, words and coin counts wait for the end of the step (hudFlush)
  let inStep = false, wordQ = [], coinAcc = null;
  /** A status line's box in frame units, from its layout (its entrance scale does not count). */
  let chipAway = 0;
  const laneBox = (el) => { const k = unit(), ln = $('lane'), l = (ln.offsetLeft + el.offsetLeft) / k, t = (ln.offsetTop + el.offsetTop) / k; return { l, t, r: l + el.offsetWidth / k, b: t + el.offsetHeight / k }; };
  // where the status column ends, in frame units (0 when it is empty); kept up to date as its lines come and go
  let laneBottom = 0;
  // the status lines' boxes, read once a frame (before the frame's words come into the page) and again when the lines change
  let laneNow = null, arrowsNow = null;
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { const ln = $('lane'); laneNow = null; laneBottom = ln.offsetHeight ? (ln.offsetTop + ln.offsetHeight) / unit() : 0; }).observe($('lane'));
  /**
   * The free place for a w × h word wanted at (x, y): its centre [x, y] and its box, or null when the view is full.
   * `loose` 1 = it may pass over the arrows to stars (a big word is as wide as the frame), 2 = over other words too
   * (no word asks for it any more): never over the crosshair, the status lines or the coach's label;
   * 3 = over the status lines and the coach's label but not over other words; 4 = over everything but the crosshair
   * (a word the player must see is never dropped).
   */
  function wordPlace(x, y, w, h, loose = 0) {
    const G = WORDS, now = performance.now(), up = h * G.rise, pad = G.gap - 0.5;
    // a place is free again when its time is up and its word is gone (a late frame can keep the word a moment longer)
    for (let i = G.up.length - 1; i >= 0; i--) if (G.up[i].until <= now && !(G.up[i].el && G.up[i].el.isConnected)) G.up.splice(i, 1);
    const taken = loose === 2 || loose >= 4 ? [G.cross] : [G.cross, ...G.up];
    // many words at once, or one as wide as the frame, need the mission chip's place: it steps aside at once and
    // stays away for a word's life (chipShow brings it back)
    if (WORDS.up.length >= cfg.missions.chip.yieldWords || w >= cfg.missions.chip.yieldWidth) { if (!$('mchip').hidden) laneNow = null; $('mchip').hidden = true; chipAway = performance.now() + WORDS.life; }
    if (loose < 3) { if (!laneNow) laneNow = [...$('lane').children].filter((el) => !el.hidden).map(laneBox); taken.push(...laneNow); }
    // (the arrows to stars too: they move once a frame, after the words)
    if (!loose) { if (!arrowsNow) arrowsNow = [...$('arrows').children].map((el) => { const r = frameRect(el); return { l: r.x - r.w / 2, r: r.x + r.w / 2, t: r.y - r.h / 2, b: r.y + r.h / 2 }; }); taken.push(...arrowsNow); }
    if (loose < 3 && !$('coach').hidden) { const r = frameRect($('coach').querySelector('.clabel')); taken.push({ l: r.x - r.w / 2, r: r.x + r.w / 2, t: r.y - r.h / 2, b: r.y + r.h / 2 }); }
    const cx = Math.max(w / 2 + G.side, Math.min(720 - G.side - w / 2, x)), cy = Math.max(G.top + up + h / 2, Math.min(G.bottom - h / 2, y));
    const sx = w + G.gap, sy = h + up + G.gap, spots = [];
    // up and down in quarter steps (a tall word must be able to slide into a band only just its size)
    for (let b = -20; b <= 20; b++) for (let a = -2; a <= 2; a++) spots.push([a * sx, b * sy / 4]);
    // nearest first; of two as near, the upper one
    spots.sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1]) || p[1] - q[1]);
    for (const [dx, dy] of spots) {
      const r = { l: cx + dx - w / 2, r: cx + dx + w / 2, t: cy + dy - h / 2 - up, b: cy + dy + h / 2 };
      if (r.l < G.side - 0.5 || r.r > 720 - G.side + 0.5 || r.t < G.top - 0.5 || r.b > G.bottom + 0.5) continue;
      if (taken.some((o) => r.l < o.r + pad && r.r > o.l - pad && r.t < o.b + pad && r.b > o.t - pad)) continue;
      const box = { ...r, until: now + G.life }; G.up.push(box);
      return [cx + dx, cy + dy, box];
    }
    return null;
  }
  /** Puts a finished word element in its free place; false (and the element removed) when there is none. */
  function wordShow(p, x, y, loose = 0) {
    const k = unit(), s = p._sz, at = wordPlace(x, y, s ? s.w : p.offsetWidth / k, s ? s.h : p.offsetHeight / k, loose);
    if (!at) { p.remove(); return false; }
    // (a word whose size was known comes into the page here, already in its place)
    if (!p.isConnected) $('pops').appendChild(p);
    p.style.left = `calc(var(--u)*${at[0].toFixed(1)}px)`; p.style.top = `calc(var(--u)*${at[1].toFixed(1)}px)`;
    p._box = at[2]; p._box.el = p; p._x = x; p._y = y;
    setTimeout(() => p.remove(), WORDS.life);
    return true;
  }
  /** A status line appeared or grew: a word standing where it now is moves to the next free place (or goes). */
  function wordsYield() {
    laneNow = null;
    const lane = [...$('lane').children].filter((el) => !el.hidden).map(laneBox), pad = WORDS.gap - 0.5;
    for (const p of [...$('pops').children]) {
      const b = p._box; if (!b || !lane.some((o) => b.l < o.r + pad && b.r > o.l - pad && b.t < o.b + pad && b.b > o.t - pad)) continue;
      const i = WORDS.up.indexOf(b); if (i >= 0) WORDS.up.splice(i, 1);
      const at = wordPlace(p._x, p._y, b.r - b.l, (b.b - b.t) / (1 + WORDS.rise));
      // nowhere to go at its size: it is made again from its one-line try on (a big word then fits under the crosshair)
      if (!at) { const a = p._args; p.remove(); if (a) pop(a[0], a[1], a[2], a[3], a[4], a[5], 0, 1); continue; }
      p.style.left = `calc(var(--u)*${at[0].toFixed(1)}px)`; p.style.top = `calc(var(--u)*${at[1].toFixed(1)}px)`; p._box = at[2]; p._box.el = p;
    }
  }
  /** A trophy won: the cup under the crosshair. */
  function starPop() { const p = document.createElement('img'); p.src = TROPHY_SVG; p.className = 'pop trophy'; $('pops').appendChild(p); wordShow(p, 360, 830); Sound.play('star'); buzz('success'); }
  /** A word at frame point (x, y), with one of the game's icons before it when `ic` names one. */
  function pop(text, x, y, cls = '', color, ic = '', turn = 0, stage = 0) {
    if (inStep && !turn && !stage) { wordQ.push([text, x, y, cls, color, ic]); return; }
    const p = document.createElement('div'); p.className = `pop out ${cls}`;
    if (ic) { p.classList.add('p-row'); p.innerHTML = UI.icon(ic); p.appendChild(Object.assign(document.createElement('span'), { textContent: text })); } else p.textContent = text;
    if (color) p.style.color = color;
    p._args = [text, x, y, cls, color, ic];
    // a big word is never dropped. Its tries, at once and in this order: two lines in a free place; one line (half
    // the height: it fits under the crosshair); two lines over the status lines (it comes with its fanfare, not a
    // second later). Other words are waited for; only its very last try may take their place.
    const big = cls.includes('p-big'), last = turn >= WORDS.tries, oneLine = big && stage === 1 && !last;
    // (on one line a big word takes the middle size, so a long one still fits the frame's width)
    const base = oneLine ? 60 : big ? 88 : cls.includes('p-mid') ? 60 : 44, rows = big && !oneLine ? 2 : 1, key = [lang, cls, ic, base, rows, text].join('|');
    // a word seen before takes its fitted size from wordSize: nothing is measured, and it is laid out once, in its place
    let sz = wordSize.get(key);
    // a coin count (its digits change every time) takes its height from the first one measured in the page, and its
    // width from the canvas plus what that first one had around its text
    const gk = !sz && !ic && cls === 'p-coin' && /^[+\d.,kM]+$/.test(text) ? 'n|' + lang : '', g = gk && wordSize.get(gk);
    if (g) { const w = g.extra + textW(g.font, text) / unit(); if (w <= 690) sz = { ...g.sz, w }; }
    if (sz) { p.style.fontSize = sz.fs; p.style.whiteSpace = sz.ws; p.style.maxWidth = sz.mw; p.style.width = sz.wd; if (sz.wrap) p.classList.add('wrap'); }
    else {
      $('pops').appendChild(p); fitText(p, 690, base, rows);
      const k = unit(); sz = { w: p.offsetWidth / k, h: p.offsetHeight / k, fs: p.style.fontSize, ws: p.style.whiteSpace, mw: p.style.maxWidth, wd: p.style.width, wrap: p.classList.contains('wrap') };
      if (sz.w > 0 && sz.h > 0) {
        if (wordSize.size > 300) wordSize.clear(); wordSize.set(key, sz);
        if (gk && !sz.fs) { const cs = getComputedStyle(p), font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if (cs.letterSpacing === 'normal' || parseFloat(cs.letterSpacing) === 0) wordSize.set(gk, { sz, font, extra: sz.w - textW(font, text) / k }); }
      }
    }
    p._sz = sz;
    // a small word never stands on another: one that still has no place on its last try goes
    const loose = big ? (last ? 4 : stage === 2 ? 3 : 1) : 0;
    // its very last try: first over other words only (the status lines stay clear), and only then over everything
    const up = loose === 4 ? wordShow(p, x, y, 2) || ($('pops').appendChild(p), wordShow(p, x, y, 4)) : wordShow(p, x, y, loose);
    // the big word that took its place over other words: the words under it go
    if (up && loose === 4) { const b = p._box, pad = WORDS.gap - 0.5; for (const q of [...$('pops').children]) { const o = q._box; if (q !== p && o && b.l < o.r + pad && b.r > o.l - pad && b.t < o.b + pad && b.b > o.t - pad) { q.remove(); const i = WORDS.up.indexOf(o); if (i >= 0) WORDS.up.splice(i, 1); } } }
    if (up || cls.includes('p-coin') || last) return;
    if (big && stage < 2) { pop(text, x, y, cls, color, ic, turn, stage + 1); return; }
    const gen = celGen; setTimeout(() => { if (alive && gen === celGen) pop(text, x, y, cls, color, ic, turn + 1, 0); }, WORDS.wait);
  }
  /** One of the game's own icons, big, at frame point (x, y). */
  function popIcon(name, x, y) { const p = document.createElement('div'); p.className = 'pop p-ico'; p.innerHTML = UI.icon(name); $('pops').appendChild(p); wordShow(p, x, y); }
  /** A big word in the middle of the view, just above the crosshair. */
  const banner = (text, cls = 'p-big', dy = 0) => pop(text, 360, 510 + dy / 2, cls);
  /**
   * Fits a text to its room, the box following its text: one line when it fits in maxW frame units; else (lines > 1)
   * balanced lines inside maxW; only then a smaller font, never below `floor` of base (70%; long translations).
   */
  function fitText(el, maxW, base, lines = 1, floor = 0.7) {
    const k = unit();
    el.style.fontSize = ''; el.style.whiteSpace = 'nowrap'; el.style.maxWidth = ''; el.classList.remove('wrap');
    if (el.style.width === 'max-content') el.style.width = '';
    if (el.offsetWidth / k <= maxW + 0.5 && el.scrollWidth <= el.clientWidth + 1) return;
    // a box centred with left:50% only gets half the frame when it wraps: max-content up to maxW gives it the full room
    if (lines > 1) { el.style.whiteSpace = 'normal'; el.style.maxWidth = `calc(var(--u)*${maxW}px)`; if (!el.style.width) el.style.width = 'max-content'; el.classList.add('wrap'); }
    // lines counted from the text's own height (a button's min-height would read as extra lines)
    const rows = () => { const mh = el.style.minHeight; el.style.minHeight = '0'; const cs = getComputedStyle(el), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2, n = Math.round((el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / lh); el.style.minHeight = mh; return n; };
    const over = () => el.scrollWidth > el.clientWidth + 1 || el.offsetWidth / k > maxW + 0.5 || (lines > 1 && rows() > lines);
    for (let f = base; over() && f > base * floor; ) { f = Math.max(base * floor, f * 0.94); el.style.fontSize = `calc(var(--u)*${f.toFixed(1)}px)`; }
  }
  /** One row of buttons or tabs that must fit side by side: all shrink together (same size), at most to 70%. */
  function fitRow(row, items, base) {
    for (const b of items) b.style.fontSize = '';
    for (let f = base; row.scrollWidth > row.clientWidth + 1 && f > base * 0.7; ) { f = Math.max(base * 0.7, f * 0.94); for (const b of items) b.style.fontSize = `calc(var(--u)*${f.toFixed(1)}px)`; }
  }
  let coinPopT = 0;
  const coinPop = (n, x, y, z) => {
    // in the world's step the frame's coins add up: one count, where the first of them was, shows their sum
    if (inStep) { if (n) { if (!coinAcc) coinAcc = { n: 0, x, y, z }; coinAcc.n += n; } return; }
    if (!n || coinPopT > 0) return; coinPopT = 0.12; const [sx, sy, behind] = scene.screenOf(x, y, z); if (behind) return;
    pop('+' + fmt(n), sx, sy - 40, 'p-coin');
    // a coin flies into the coins pill (one every quarter second at most)
    if (coinFlyT <= 0) { coinFlyT = 0.25; fly('<i class="coin"></i>', sx, sy - 40, $('coins')); }
  };
  let coinFlyT = 0;
  /**
   * The end of the world's step: the frame's coins as one count, then one word, the biggest asked for. A big word
   * that was not shown waits for the next frame (it is never dropped); the smaller ones go.
   */
  function hudFlush() {
    inStep = false;
    if (coinAcc) { const c = coinAcc; coinAcc = null; coinPop(c.n, c.x, c.y, c.z); }
    if (!wordQ.length) return;
    const rank = (a) => (a[3].includes('p-big') ? 2 : a[3].includes('p-mid') ? 1 : 0);
    let b = 0; for (let i = 1; i < wordQ.length; i++) if (rank(wordQ[i]) > rank(wordQ[b])) b = i;
    const a = wordQ.splice(b, 1)[0]; wordQ = wordQ.filter((q) => rank(q) === 2);
    pop(...a);
  }
  function setTip(k) {
    tipKey = k; const tip = $('tip'), hand = $('hand');
    // 600 of the 680 wide column: room for its pulse
    tip.hidden = !k; if (k) { tip.textContent = T(k); fitText(tip, 600, 52, 2); }
    // the attract show's call to action in the bottom band: the same words, in the player's language, on one line
    // (its box follows its text; long translations may shrink to demo.cta.min of the size)
    { const cta = $('cta'), CT = cfg.demo.cta; cta.style.setProperty('--cb', CT.bottom); cta.style.setProperty('--cs', CT.size); cta.textContent = T('tap'); if ($('hud').classList.contains('attract')) fitText(cta, CT.width, CT.size, 1, CT.min); }
    if (coachK && coachK !== '-') tip.hidden = true;
    hand.hidden = !(k === 'tap' || k === 'tooHard');
    wordsYield();
  }

  // ---- input, picked by device: phone/tablet = stick (lower left) + look by dragging + HIT button;
  // desktop = WASD + mouse look (pointer lock when allowed) + click. On both, only the stick or the keys walk: a tap
  // smashes a block in reach (a far one nudges the stick) or throws a tool there, and holding keeps smashing.
  const toFrame = (e) => { const r = root.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 720, (e.clientY - r.top) / r.width * 720 - OFF]; };
  let touchUI = false; try { touchUI = typeof lib !== 'undefined' && typeof lib.shouldUseTouchControls === 'function' ? !!lib.shouldUseTouchControls() : matchMedia('(pointer: coarse)').matches; } catch (e) { touchUI = false; }
  root.classList.toggle('touch', touchUI); root.classList.toggle('desk', !touchUI);
  let idleT = 0; // seconds since the last smash in a level still hunting stars (the hand then points at a star)
  let queuedStart = false; // first input can arrive before the save read; wait for it rather than guessing a fresh slot
  let ptr = null; // the look/tap finger {id, x, y, sx, sy, cx, cy, drag, t, hold}
  let stick = null; // the walking thumb {id, bx, by, dx, dy}
  let hitHeld = false, hitId = null, locked = false, usedKeys = false, lockRefused = false;
  let firstTap = false; // the touch that ended the demo: its tap is the first boom
  const keys = new Set();
  const STICK_R = 80;
  // the stick zone ends just above the tool bar (the tools sit at the bottom edge)
  // frame units: y 0..1280 is the 9:16 frame; a taller screen adds OFF rows above and below it (set in fit)
  let OFF = 0;
  const STICK_Y1 = 1126; // the walking thumb's zone ends here (+ OFF: the stick sits on the bottom edge)
  function firstTouch() {
    if (!demo) return true;
    // Never assume an unread slot is new: wait briefly for the existing save, then start without changing its progress.
    if (!saveLoaded) { queuedStart = true; return false; }
    queuedStart = false;
    const firstCrash = !save.firstCrashDone && save.level === 0;
    save.firstCrashDone = true; persist();
    // the demo becomes the real game on the level the player is at
    touched = true;
    // a quick white flash covers the cut from the show to first person
    flashCut(cfg.demo.cut.flash);
    newLevel(save.level, { firstCrash });
    firstTap = true;
    scene.follow = false;
    return true;
  }
  function onDown(e) {
    // a press with the hit button's own id, or a first finger while it is held, means its lift was lost: let go of it
    if (hitHeld && (e.pointerId === hitId || e.isPrimary)) hitUp();
    // a first finger while a still tap waits for its lift: that lift was lost, so the tap fires now
    if (e.isPrimary && W) { if (ptr) ptrTap(ptr); if (stick) stickTap(stick); }
    if (mode !== 'play' || !W) return;
    // a press with a tracked finger's own id means that finger's lift was lost: end it first, even on a button
    if (stick && stick.id === e.pointerId) { stick = null; showStick(); }
    if (ptr && ptr.id === e.pointerId) { ptr = null; WD.release(W); }
    if (e.target.closest && e.target.closest('button, #settings, #panel, #shop, .pill')) return; // the coins pill opens the shop, it is not a tap on the world
    Sound.unlock(cfg); $('settings').hidden = true;
    const [x, y] = toFrame(e);
    if (demo && !firstTouch()) { e.preventDefault(); return; }
    if (touchUI && e.pointerType !== 'mouse' && (!stick || stick.id !== e.pointerId) && x < 360 && y > 600 && y < STICK_Y1 + OFF) { // the walking thumb
      // shown once it moves: a still touch here is a tap
      const st = stick = { id: e.pointerId, bx: x, by: y, dx: 0, dy: 0, t: performance.now(), moved: false, cx: e.clientX, cy: e.clientY };
      // a still touch with no lift is a tap after TAP_WAIT; only with the hammer, so a resting thumb never throws a tool
      setTimeout(() => { if (stick === st && sel === 'hammer') stickTap(st); }, TAP_WAIT);
      if (tipKey === 'find' || tipKey === 'tap') setTip(null);
      e.preventDefault(); return;
    }
    // mouse look once the player walks with the keys; before that a click is a tap
    if (!touchUI && usedKeys && e.pointerType === 'mouse' && !locked && cv.requestPointerLock) {
      // this click only asks for the lock: it makes no finger (its pointerup may come after the lock)
      let asked = false; try { const r = cv.requestPointerLock(); asked = true; if (r && r.catch) r.catch(() => { lockRefused = true; }); } catch (er) { lockRefused = true; }
      if (asked && !lockRefused) { e.preventDefault(); return; }
    }
    if (locked) { onHitDown(); e.preventDefault(); return; }
    if (ptr && W) WD.release(W); // a new finger takes over: an earlier lift the app swallowed must not lock every tap
    const p = ptr = { id: e.pointerId, x, y, sx: x, sy: y, cx: e.clientX, cy: e.clientY, drag: false, t: performance.now() };
    setTimeout(() => { if (ptr === p) ptrTap(p); }, TAP_WAIT); // a still touch whose lift never comes still taps
    if (sel === 'hammer' && (tipKey === 'find' || tipKey === 'tap')) setTip(null);
    // the hammer waits: a quick tap aims on release, a still hold after 120 ms; a drag only looks (it never swings)
    e.preventDefault();
  }
  function onMove(e) {
    if (locked && e.pointerType === 'mouse') { scene.look(-(e.movementX || 0) * cfg.camera.lookMouse, -(e.movementY || 0) * cfg.camera.lookMouse); if (!save.learned.drag && Math.abs(e.movementX || 0) > 2) { save.learned.drag = true; persistSoon(); } return; }
    if (stick && e.pointerId === stick.id) { const [x, y] = toFrame(e); let dx = x - stick.bx, dy = y - stick.by; const d = Math.hypot(dx, dy); if (d > 18 && !stick.moved) { stick.moved = true; firstTap = false; } if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; } stick.dx = dx; stick.dy = dy; showStick(); return; }
    if (!ptr || e.pointerId !== ptr.id || !W) return;
    const [x, y] = toFrame(e), dx = x - ptr.x, dy = y - ptr.y;
    ptr.cx = e.clientX; ptr.cy = e.clientY;
    if (!ptr.drag && Math.hypot(x - ptr.sx, y - ptr.sy) > 26) { ptr.drag = true; firstTap = false; WD.aimHammer(W, null); if (!save.learned.drag) { save.learned.drag = true; persistSoon(); } }
    if (ptr.drag) scene.look(-dx * cfg.camera.lookTouch, -dy * cfg.camera.lookTouch);
    ptr.x = x; ptr.y = y;
  }
  function onUp(e) {
    if (stick && e.pointerId === stick.id) {
      const st = stick; stick = null; showStick();
      // a quick still touch in the stick zone is a tap on what is under it (taps are the main control on phones)
      if (!st.moved && !st.done && performance.now() - st.t < 400 && W && !resultsOpen) tapWorld(st.cx, st.cy);
      firstTap = false; return;
    }
    if (locked && e.pointerType === 'mouse') { hitHeld = false; return; }
    if (!ptr || e.pointerId !== ptr.id) return;
    const p = ptr; ptr = null;
    if (!W) return;
    WD.release(W);
    if (!p.drag && !p.held && !p.done && !resultsOpen) tapWorld(e.clientX, e.clientY);
    firstTap = false;
  }
  // a world tap fires once: on its lift, or after TAP_WAIT ms still with no lift, or when the next press comes first
  const TAP_WAIT = 450;
  function ptrTap(p) { if (p.drag || p.held || p.done || resultsOpen) return; p.done = true; tapWorld(p.cx, p.cy); }
  function stickTap(st) { if (st.moved || st.done || resultsOpen) return; st.done = true; tapWorld(st.cx, st.cy); }
  /** A tap on the world: the hammer smashes a block in reach (never walks); a tool is thrown there. */
  function tapWorld(cx, cy) {
    // The tutorial's opening tap goes straight to its marked block: the nearby keg's blast could otherwise topple it early.
    const introTarget = L.tutorialTargetOnFirstTap(W, firstTap);
    if (sel === 'hammer' && introTarget) {
      WD.aimHammer(W, introTarget, false, false);
      firstTap = false;
      if (!save.learned.hit) { save.learned.hit = true; persistSoon(); }
      return;
    }
    // a tap on (or near) a shining star throws a free star bomb at it: what children tap first
    const r = root.getBoundingClientRect(), fx = (cx - r.left) / r.width * 720, fy = (cy - r.top) / r.width * 720 - OFF;
    const mk = scene.starMarks().find((m) => Math.hypot(m.x - fx, m.y - fy) < 80);
    if (mk && WD.starShot(W, mk.cell)) { idleT = 0; return; }
    if (sel !== 'hammer') { useSelected(cx, cy); return; }
    const t = scene.pick(cx, cy);
    // a bot in reach: the hammer swings at it (a far one, like a far block: nothing walks, the stick pulses)
    if (t && t.type === 'bot' && !firstTap) { if (t.dist <= cfg.hero.reach + 0.6) { WD.swingBot(W, t.i); firstTap = false; if (!save.learned.hit) { save.learned.hit = true; persistSoon(); } return; } }
    else if (t && t.type !== 'bot') WD.aimHammer(W, t, false, false);
    if (W.hero.aim && !firstTap && !save.learned.hit) { save.learned.hit = true; persistSoon(); }
    // the very first tap of the game is a boom: the hammer swings at the boom barrel straight ahead (in reach of the start)
    if (!W.hero.aim && firstTap) { const c = frontKeg(); if (c) WD.aimHammer(W, { type: 'block', ...c, nx: 0, ny: 0, nz: 1 }, false, false); }
    firstTap = false;
    // too far for the hammer: the stick at home pulses (walk there with it)
    if (!W.hero.aim) { const el = $(touchUI ? 'stickHome' : 'keys'); el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); walkAsked = true; }
  }
  /** The boom barrel cell nearest the hero, when it is still there and in reach of the hammer. */
  function frontKeg() {
    const h = W.hero; let best = null, bd = cfg.hero.reach;
    for (const c of W.kegCells) { if (W.g.get(c.x, c.y, c.z) !== W.ids.keg) continue; const d = Math.hypot(c.x + 0.5 - h.x, c.y + 0.5 - (h.y + 1.3), c.z + 0.5 - h.z); if (d <= bd) { bd = d; best = c; } }
    return best;
  }
  function showStick() {
    const el = $('stick'); el.hidden = !stick || !stick.moved; $('stickHome').hidden = !el.hidden; if (el.hidden) return;
    el.style.left = `calc(var(--u)*${stick.bx}px)`; el.style.top = `calc(var(--u)*${stick.by}px)`;
    el.querySelector('i').style.transform = `translate(calc(var(--u)*${stick.dx}px),calc(var(--u)*${stick.dy}px))`;
  }
  /** HIT (button, held mouse, space): the hammer swings at the crosshair while held; a tool is thrown there once. */
  function onHitDown() { if (mode !== 'play' || !W || resultsOpen || modalOpen()) return; Sound.unlock(cfg); if (demo && !firstTouch()) return; firstTap = false; if (!demo && !save.learned.hit) { save.learned.hit = true; persistSoon(); } if (sel === 'hammer') hitHeld = true; else useCrosshair(); if (tipKey === 'find' || tipKey === 'tap') setTip(null); }
  function useCrosshair() {
    const t = scene.target || scene.pickCenter(); if (!t) return;
    const id = sel, wasOwned = save.owned.includes(id);
    if (WD.useTool(W, id, t.p)) { if (id === 'bomb' && !save.learned.bomb) { save.learned.bomb = true; persistSoon(); } if (tipKey === 'tooHard') setTip(null); if (W.fever <= 0) sel = 'hammer'; renderTools(); }
    else { Sound.play('no'); const el = toolEls[id]; el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); }
    void wasOwned;
  }
  function hammerAtCrosshair() {
    const t = scene.target;
    if (t && t.type === 'bot') { if (t.dist <= cfg.hero.reach + 0.6) WD.swingBot(W, t.i); else WD.hitBlock(W, null); return; }
    if (t && t.type === 'block' && W.g.get(t.x, t.y, t.z) === W.ids.star && t.dist > cfg.hero.reach && WD.starShot(W, t)) return; // aiming at a far star: the star bomb
    WD.hitBlock(W, t && t.type === 'block' && t.dist <= cfg.hero.reach ? t : null);
  }
  function useSelected(cx, cy) {
    const t = scene.pick(cx, cy); if (!t) return;
    const id = sel, wasOwned = save.owned.includes(id);
    if (WD.useTool(W, id, t.p)) {
      if (id === 'bomb' && !save.learned.bomb) { save.learned.bomb = true; persistSoon(); }
      if (tipKey === 'tooHard') setTip(null);
      if (!wasOwned && W.fever <= 0) { sel = 'hammer'; }
      else if (W.fever <= 0) sel = 'hammer'; // one throw, then back to the hammer (smash time keeps the tool)
      renderTools();
    } else { Sound.play('no'); const el = toolEls[id]; el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); }
  }
  function pickTool(id) {
    if (mode !== 'play' || !W || resultsOpen) return; // nothing is bought or picked behind the result card
    Sound.unlock(cfg); if (demo && !firstTouch()) return;
    const t = cfg.tools.find((x) => x.id === id), owned = save.owned.includes(id);
    if (!owned && !usable(id) && save.coins >= t.cost && saveLoaded) { // buy it, only once its free try is used (and never in smash time, which lends it)
      save.coins -= t.cost; save.owned.push(id); W.owned.push(id); persist();
      Sound.play('unlock'); buzz('success'); banner(T('newTool'), 'p-mid'); popIcon(t.id, 360, 830);
      root.appendChild(Object.assign(document.createElement('div'), { className: 'flash' })); setTimeout(() => { const f = root.querySelector('.flash'); if (f) f.remove(); }, 460);
      sel = id; renderTools(); renderTop(); return;
    }
    if (!usable(id)) { Sound.play('no'); const el = toolEls[id]; el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); return; }
    sel = sel === id && id !== 'hammer' ? 'hammer' : id; Sound.play('blip', 760); buzz('tap');
    toolEls[id].classList.remove('hint');
    renderTools();
  }
  $('tools').addEventListener('click', (e) => { const b = e.target.closest('.tool'); if (!b) return; e.stopPropagation(); try { b.blur(); } catch (er) { /* fine */ } pickTool(b.dataset.t); });
  const hitBtn = $('hit');
  hitBtn.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); hitId = e.pointerId; hitBtn.classList.add('down'); onHitDown(); });
  const hitUp = () => { hitHeld = false; hitBtn.classList.remove('down'); };
  hitBtn.addEventListener('pointerup', hitUp); hitBtn.addEventListener('pointercancel', hitUp); hitBtn.addEventListener('pointerleave', hitUp);
  const onCancel = (e) => { if (stick && e.pointerId === stick.id) { stick = null; showStick(); } if (!ptr || e.pointerId !== ptr.id) return; ptr = null; if (W) WD.release(W); }; // a cancelled touch never fires a tool
  const onLock = () => { locked = document.pointerLockElement === cv; if (!locked) hitHeld = false; else if (ptr) { ptr = null; if (W) { WD.release(W); WD.aimHammer(W, null); } } };
  // two thumbs: a browser recognises a tap (and sends its click) for one finger only. While one thumb is on the stick
  // or turning the view, the other thumb's tap on a button is made into that click here (a slide off the button is not one)
  const taps = new Map();
  const tapDown = (e) => { if (e.pointerType !== 'touch' || e.isPrimary !== false) return; const b = e.target.closest && e.target.closest('button, .pill'); if (b && b !== hitBtn) taps.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); };
  const tapUp = (e) => { const t = taps.get(e.pointerId); if (!t) return; taps.delete(e.pointerId); if (e.type === 'pointerup' && t.b.isConnected && !t.b.disabled && Math.hypot(e.clientX - t.x, e.clientY - t.y) < cfg.touch.tapSlop * unit()) t.b.click(); };
  root.addEventListener('pointerdown', tapDown, true); window.addEventListener('pointerup', tapUp, true); window.addEventListener('pointercancel', tapUp, true);
  root.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onCancel);
  document.addEventListener('pointerlockchange', onLock);
  // a host that refuses the lock: clicks are taps and a drag looks, from now on
  const onLockError = () => { lockRefused = true; };
  document.addEventListener('pointerlockerror', onLockError);
  const noMenu = (e) => e.preventDefault(); root.addEventListener('contextmenu', noMenu);
  const onWheel = (e) => { if (mode !== 'play' || !W || modalOpen()) return; const ids = cfg.tools.map((t) => t.id).filter(usable); const i = ids.indexOf(sel); if (ids.length) pickTool(ids[(i + (e.deltaY > 0 ? 1 : -1) + ids.length) % ids.length]); };
  root.addEventListener('wheel', onWheel, { passive: true });
  const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'];
  const onKey = (e) => {
    // physical keys (e.code): an Arabic or any other layout still walks with the W A S D positions
    const CODE = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright', ShiftLeft: 'shift', ShiftRight: 'shift', Space: ' ' };
    const k = CODE[e.code] || (e.key || '').toLowerCase();
    if (e.type === 'keyup') { keys.delete(k); if (k === ' ') hitHeld = false; return; }
    if (mode !== 'play' || !W) return;
    // Escape closes the open shop or settings panel
    if (e.code === 'Escape' && modalOpen()) { for (const id of ['shop', 'settings']) if (!$(id).hidden) hidePanel($(id)); Sound.play('blip'); renderTop(); e.preventDefault(); return; }
    if (MOVE_KEYS.includes(k)) { if (demo && !firstTouch()) { e.preventDefault(); return; } keys.add(k); usedKeys = true; firstTap = false; Sound.unlock(cfg); e.preventDefault(); return; }
    if (k === ' ') { e.preventDefault(); if (!e.repeat) onHitDown(); return; }
    // nothing is picked or bought behind an open panel
    if (modalOpen()) return;
    const dm = /^Digit([1-6])$/.exec(e.code || ''), i = dm ? Number(dm[1]) - 1 : '123456'.indexOf(e.key); if (i >= 0 && cfg.tools[i]) { pickTool(cfg.tools[i].id); e.preventDefault(); }
  };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  const onBlur = () => { keys.clear(); hitHeld = false; if (stick) { stick = null; showStick(); } if (ptr) { ptr = null; if (W) WD.release(W); } }; // a touch held when focus left never lifts
  window.addEventListener('blur', onBlur);

  // ---- world events → sounds, words, coins
  let hitSnd = 0, beepT = 0, bonkT = 0;
  /** Hit-stop: the world runs at feel.stopScale for a moment sized by the tool (hammer short, ball and meteor long). */
  const hitStop = (kind) => { if (!demo) stopT = Math.max(stopT, cfg.feel.stop[kind] || cfg.feel.stop.bomb); };
  /** A batch of n blocks: the biggest ever (from a minimum size on) is a new record. */
  function recordCheck(n) {
    // a new record beats the old one by a margin (no fanfare for every slightly bigger blast)
    if (demo || !saveLoaded || n < cfg.celebrate.recordMin || n < save.bestBlast * cfg.celebrate.recordMargin) return;
    save.bestBlast = n; persistSoon(); celebrate(T('record', commas(n)), 'record');
  }
  // ---- big moments: fanfare, big words at eye level, confetti, a buzz and the score on the leaderboard
  let celAt = 0, boardAt = -1e9, celGen = 0;
  function celebrate(text, kind) {
    if (demo) return;
    const now = performance.now(), at = Math.max(now, celAt + cfg.celebrate.gap * 1000), gen = celGen;
    // never a long queue: one waiting too long is dropped
    if (at - now > cfg.celebrate.maxWait * 1000) return;
    celAt = at;
    // a celebration still waiting when the level changes or the result card opens is dropped
    const go = () => { if (!alive || gen !== celGen || resultsOpen) return; Sound.play('fanfare'); buzz('success'); banner(text, 'p-big', -40); confetti(); lastCelebration = kind; board(); };
    if (at <= now) go(); else setTimeout(go, at - now);
  }
  let lastCelebration = '';
  /** The blocks smashed so far go to the leaderboard (at most once every boardGap seconds). */
  function board() { const now = performance.now(); if (!saveLoaded || now - boardAt < cfg.celebrate.boardGap * 1000) return; boardAt = now; try { Promise.resolve(lib.addPlayerScoreToLeaderboard(save.blocks)).catch(() => {}); } catch (er) { /* no board here */ } }
  /** A burst of paper confetti from the middle of the view (a fixed pool of pieces, moved with translate). */
  function confetti() {
    const box = $('confetti'), N = cfg.celebrate.confetti, cols = ['#ff5fa8', '#ffd23c', '#4fd1c5', '#7aa8ff', '#9be15d', '#ff9a3c'];
    while (box.children.length < N) box.appendChild(document.createElement('i'));
    [...box.children].forEach((el, i) => {
      const a = (i / N) * Math.PI * 2 + Math.random() * 0.4, d = 180 + Math.random() * 220;
      el.style.setProperty('--dx', String(Math.round(Math.cos(a) * d))); el.style.setProperty('--dy', String(Math.round(Math.sin(a) * d * 0.7 - 120))); el.style.setProperty('--r', Math.round(Math.random() * 720 - 360) + 'deg');
      el.style.background = cols[i % cols.length]; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    });
    box.hidden = false; clearTimeout(confetti.t); confetti.t = setTimeout(() => { box.hidden = true; }, 1700);
  }
  /** WAVE n ARRIVING! for a few seconds at eye level. */
  function waveBanner(n) {
    const el = $('wavebn'); el.textContent = T('wave', n); el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); fitText(el, 640, 60, 2);
    clearTimeout(waveBanner.t); waveBanner.t = setTimeout(() => { el.hidden = true; }, cfg.waves.banner * 1000);
    wordsYield();
  }
  /** One event of the world. Its words and coin counts show at the end of the step (at once when called outside it). */
  function onEvent(e) {
    const was = inStep; inStep = true; topDirty = true;
    try { onEvent1(e); } finally { inStep = was; }
    if (!was) hudFlush();
  }
  function onEvent1(e) {
    scene.event(e);
    if (!demo) { const x = L.missionEvent(e); if (x) missionGain(x); }
    if (e.type === 'smash') {
      idleT = 0;
      const n = e.removed.length, mat = cfg.materials[(e.removed[0] || {}).m - 1] || {};
      if (e.by === 'hammer') { Sound.hammer(cfg.feel.hammer.sound, mat.snd === 'wood' || mat.snd === 'glass' || mat.snd === 'soft' ? mat.snd : 'brick', n); buzz('tap'); }
      else if (e.by === 'hole' || e.by === 'ball') { if ((hitSnd -= 1) <= 0) { hitSnd = 3; Sound.play('brick', 0.5); } }
      if (mat.snd === 'glass' && e.by !== 'hammer') Sound.play('glass', 0.7);
      if (e.gold) Sound.play('gem');
      recordCheck(n);
      if (!demo) {
        save.coins += e.coins; save.total += e.coins; save.blocks += n; persistSoon();
        coinPop(e.coins, e.x, e.y, e.z);
        if (e.word && e.by !== 'hole') { const [sx, sy] = scene.screenOf(e.x, e.y, e.z); pop(T(e.word) + (e.mult > 1 ? ` ×${e.mult}` : ''), sx, sy - 120, e.word === 'mega' ? 'p-big' : 'p-mid', e.word === 'mega' ? '#ff6ad5' : e.word === 'kaboom' ? '#ffb02e' : '#fff'); }
        else if (e.mult >= 3 && e.by === 'hammer') { const [sx, sy] = scene.screenOf(e.x, e.y, e.z); pop(`×${e.mult}`, sx + 60, sy - 90, 'p-mid', '#ffe14a'); }
        if (!dailyChecked && saveLoaded) daily();
      }
    } else if (e.type === 'swing') Sound.play('swing', W.hero.swingCell || W.hero.swingBot ? 1 : cfg.feel.hammer.sound.whiff);
    else if (e.type === 'hit') { if (e.n > 0 && !demo) hitStop('hammer'); }
    else if (e.type === 'topple') { Sound.play('timber'); buzz('warning'); if (!demo) { slowT = Math.max(slowT, cfg.feel.toppleSlow); banner(T('timber'), 'p-big', -80); } }
    else if (e.type === 'tutorialWobble') { Sound.hammer(cfg.feel.hammer.sound, 'wood', 1); buzz('thud'); }
    else if (e.type === 'fuse') Sound.play('fuse');
    else if (e.type === 'detonate') { buzz('success'); if (!demo && e.n > 0) banner(T('kaboom'), 'p-big', -80); }
    else if (e.type === 'clang') { Sound.hammer(cfg.feel.hammer.sound, 'metal', 0, true); buzz('warning'); }
    else if (e.type === 'super') { Sound.play('boom', 0.5); buzz('success'); const [sx, sy] = scene.screenOf(e.x, e.y, e.z); pop(T('super'), sx, sy - 110, 'p-mid', '#ffd23c'); toolEls.bomb.classList.remove('hint'); if (tipKey === 'tooHard') setTip(null); }
    else if (e.type === 'tooHard') {
      if (demo) return;
      const teach = sel === 'hammer' && usable('bomb') && !save.learned.bomb; // the first times: the tip line + hand say it
      if (!teach) { const [sx, sy] = scene.screenOf(e.x, e.y, e.z); pop(T('tooHard'), sx, sy - 100, 'p-mid', '#ffd0d0'); }
      if (sel === 'hammer' && usable('bomb')) { toolEls.bomb.classList.add('hint'); hardHint = { x: e.x, y: e.y, z: e.z, t: 4 }; if (teach) setTip('tooHard'); }
    } else if (e.type === 'boom') { const ts = cfg.feel[e.kind] && cfg.feel[e.kind].sound; if (ts) Sound.layers(ts.impact, Math.min(1, e.r / 5)); else Sound.play('boom', Math.min(1, e.r / 5)); buzz('thud'); hitStop(e.kind); }
    else if (e.type === 'throw') { const ts = !e.shot.from && cfg.feel[e.shot.kind] && cfg.feel[e.shot.kind].sound; if (ts) Sound.layers(ts.launch); else Sound.play(e.shot.kind === 'rocket' ? 'rocket' : e.shot.kind === 'hole' ? 'hole' : e.shot.kind === 'meteor' ? 'meteor' : 'throwS'); toolEls.bomb.classList.remove('hint'); }
    else if (e.type === 'roll') { if (e.first) Sound.layers(cfg.feel.ball.sound.impact); else Sound.play('roll'); if (e.first) hitStop('ball'); }
    else if (e.type === 'ballLand' || e.type === 'ballBounce') { Sound.layers(cfg.feel.ball.sound.thud, Math.min(1, e.fall / cfg.feel.ball.thud.full)); buzz('thud'); }
    else if (e.type === 'fall') { /* the crash comes when it lands */ }
    else if (e.type === 'land') {
      Sound.play('crash', Math.min(1, e.n / 300)); buzz('thud'); if (!demo && e.n >= 120) slowT = Math.max(slowT, cfg.feel.landSlow);
      recordCheck(e.n);
      if (!demo) { save.coins += e.coins; save.total += e.coins; save.blocks += e.n; persistSoon(); const [sx, sy] = scene.screenOf(e.x, e.y, e.z); if (e.n >= 12) pop(T('crash'), sx, sy - 120, e.n > 120 ? 'p-big' : 'p-mid', '#ffb02e'); coinPop(e.coins, e.x, e.y + 1, e.z); }
    } else if (e.type === 'step') Sound.play('step');
    else if (e.type === 'treasure') { Sound.play('treasure'); buzz('success'); if (!demo) { save.coins += e.coins; save.total += e.coins; persistSoon(); banner(T('treasure'), 'p-big', -40); } }
    else if (e.type === 'bossHit' || e.type === 'bossDown') {
      // the boss robot: a low boing; a stagger says BONK! over its crown and pays; the last knock is a big moment
      // (BOSS DOWN!, the fanfare, confetti, coins flying to the pill, slow motion, the strongest buzz)
      const down = e.type === 'bossDown';
      Sound.play('boing', 1, cfg.boss.hitPitch); buzz(down ? 'success' : 'thud'); if (e.by === 'hammer') hitStop('hammer');
      if (!demo) {
        save.coins += e.coins; save.total += e.coins; persistSoon(); idleT = 0;
        if (down) { Sound.play('fanfare'); slowT = Math.max(slowT, cfg.feel.toppleSlow); banner(T('bossDown'), 'p-big', -40); confetti(); lastCelebration = 'boss'; flyBonus(e.coins, 640); }
        else { const [sx, sy, behind] = scene.screenOf(e.hx, e.hy, e.hz); if (!behind) pop(T('bonk'), sx, sy - 60, 'p-mid', '#ffd23c'); coinPop(e.coins, e.x, e.y, e.z); }
      }
    }
    else if (e.type === 'bonk') {
      Sound.play('boing', e.again ? 0.6 : 1); buzz(e.again ? 'tap' : 'thud'); if (e.by === 'hammer' && !e.again) hitStop('hammer');
      if (!demo && !e.again) {
        save.coins += e.coins; save.total += e.coins; persistSoon(); idleT = 0;
        const [sx, sy, behind] = scene.screenOf(e.x, e.y, e.z); if (!behind) {
          // one BONK word at a time when many robots fall together (their coins all show)
          if (bonkT <= 0) { bonkT = cfg.words.bonkGap; pop(T('bonk'), sx, sy - 110, 'p-mid', '#7dfcff'); }
          coinPop(e.coins, e.x, e.y, e.z);
        }
      }
    }
    else if (e.type === 'reboot') {
      if (demo) return; Sound.play('reboot', 0.7);
      // back up and happy: BEEP! (one word at a time when many get up together)
      if (beepT <= 0) { const [sx, sy, behind] = scene.screenOf(e.x, e.y + 1, e.z); if (!behind && sx > 0 && sx < 720 && sy > 0 && sy < 1280) { beepT = 0.4; pop(T('beep'), sx, sy - 60, 'p-coin', '#7dfcff'); } }
    }
    else if (e.type === 'wave') { if (!demo && e.n > 1) { waveBanner(e.n); Sound.play('horn'); buzz('warning'); } }
    else if (e.type === 'waveClear') { if (!demo) { save.coins += e.coins; save.total += e.coins; persistSoon(); celebrate(T('waveClear'), 'wave'); setTimeout(() => { if (alive) pop('+' + fmt(e.coins), 360, 780, 'p-mid', '#ffe14a'); }, 300); } }
    else if (e.type === 'star') { if (!demo) { Sound.play('star'); Sound.play('fanfare'); buzz('success'); confetti(); const [sx, sy] = scene.screenOf(e.x, e.y, e.z); if (!e.chest) pop(T('star'), sx, sy - 80, 'p-mid', '#ffe14a'); flyStar(sx, sy); persist(); } } // the chest's star: TREASURE! says it
    else if (e.type === 'fever') { Sound.play('fever'); Sound.setTempo(150); celebrate(T('smashTime'), 'fever'); $('fever').hidden = false; $('ftime').hidden = false; sel = 'bomb'; renderTools(); setTip(null); wordsYield(); }
    else if (e.type === 'flat') { if (!demo) { save.coins += e.coins; save.total += e.coins; persistSoon(); Sound.play('fanfare'); buzz('success'); banner(T('flat'), 'p-big', -40); confetti(); lastCelebration = 'flat'; flyBonus(e.coins, 640); } }
    else if (e.type === 'clear') { $('fever').hidden = true; $('ftime').hidden = true; Sound.setTempo(118); sel = 'hammer'; renderTools(); levelEnd(); }
    else if (e.type === 'pop') { if (e.kind === 'hole') Sound.layers(cfg.feel.hole.sound.impact); }
  }
  // ---- missions (cfg.missions, rules in logic.js): a goal is always in view; a finished one pays and the next comes
  const missionView = (x) => ({ ic: x.def.kind === 'tool' ? x.def.tool : cfg.missions.icon[x.def.kind], short: x.def.kind === 'tool' ? T(NAME[x.def.tool]) : T('ml' + x.def.kind[0].toUpperCase() + x.def.kind.slice(1)), text: x.def.kind === 'tool' ? T('mTool', T(NAME[x.def.tool])) : T(cfg.missions.text[x.def.kind]), have: x.have, n: x.def.n });
  /** Counts { kind, n, tool } on the missions; a finished one pays its coins with a word and flying coins. */
  function missionGain(x) {
    const got = L.missionsAdd(cfg, save.missions, save.owned, x.kind, x.n, x.tool);
    for (const d of got) {
      save.coins += d.coins; save.total += d.coins; lastMission = d.id;
      // the word comes a moment later, and not at all under a card that this same event opened (the card lists the missions)
      setTimeout(() => { if (!alive || !$('panel').hidden) return; const at = cfg.missions.chip.doneAt; Sound.play('gem'); buzz('success'); pop(T('mDone'), at[0], at[1], 'p-mid', '#7dff9a', 'check'); flyBonus(d.coins, at[1] + 100); }, 0);
    }
    persistSoon(); renderMission(got.length > 0);
  }
  let chipKey = '', chipN = '', lastMission = null;
  /** The chip in the status column: the mission nearest to its goal (icon, words, count, a thin bar). */
  function renderMission(bump) {
    const el = $('mchip'), x = L.missionChip(cfg, save.missions); if (!x) { chipKey = ''; return; }
    const v = missionView(x), key = x.def.id + lang;
    if (key !== chipKey) { chipKey = key; chipN = ''; el.innerHTML = UI.missionChip(v); fitText(el.querySelector('.tx'), cfg.missions.chip.width, 20); }
    else { const s = v.have + '/' + v.n; if (s !== chipN) { chipN = s; el.querySelector('.mn').textContent = s; el.querySelector('.mbar b').style.width = Math.round(v.have / v.n * 100) + '%'; } }
    if (bump) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  /** The chip keeps quiet: it shows in play, and waits while the level card, a wave banner, smash time or the coach has the column, and while many words are up (they need its place). */
  function chipShow() {
    const off = demo || !W || mode !== 'play' || W.fever > 0 || WORDS.up.length >= cfg.missions.chip.yieldWords || performance.now() < chipAway || !$('lvcard').hidden || !$('wavebn').hidden || !$('ftime').hidden || (coachK && coachK !== '-'); const el = $('mchip');
    // it comes back only into free room: never under a word that stands just below the status lines
    const top = laneBottom || WORDS.top, busy = el.hidden && !off && WORDS.up.some((b) => b.t < top + cfg.missions.chip.room && b.b > top);
    if (el.hidden !== !!(off || busy)) el.hidden = !!(off || busy);
  }
  renderMission();
  function daily() {
    dailyChecked = true;
    const today = L.dayNum(new Date());
    if (!save.day) { save.day = today; persistSoon(); return; } // never on the first day
    if (L.dailyDue(save.day, today)) { const gift = L.dailyGift(cfg, save.owned, save.lv); save.day = today; save.coins += gift; save.total += gift; persist(); setTimeout(() => { if (alive) { banner(T('daily'), 'p-mid', -120); pop('+' + fmt(gift), 360, 560, 'p-big', '#ffe14a'); Sound.play('unlock'); } }, 600); }
  }

  // ---- panels: the result card, the shop and album, the settings share one shell (ui.js) and one way in and out
  /** Closes a panel at once (the game reads `hidden`); a copy without ids plays the way out and is then removed. */
  function hidePanel(el) {
    if (el.hidden) return;
    const gh = el.cloneNode(true); gh.removeAttribute('id'); for (const n of gh.querySelectorAll('[id]')) n.removeAttribute('id');
    gh.classList.add('ghost'); gh.setAttribute('aria-hidden', 'true'); el.hidden = true; el.after(gh);
    setTimeout(() => gh.remove(), 180);
  }
  /** The room inside an element, in frame units (its width without its padding). */
  const roomIn = (el) => { const cs = getComputedStyle(el); return (el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / unit(); };
  /** Fits every element matching sel inside box to the room of its parent (or its own box when it fills a row). */
  const fitAll = (box, sel, base, lines = 1, own = false) => { for (const n of box.querySelectorAll(sel)) if (n.textContent) fitText(n, own ? roomIn(n) : roomIn(n.parentElement), base, lines); };
  const NAME = { hammer: 'nHammer', bomb: 'nBomb', rocket: 'nRocket', ball: 'nBall', hole: 'nHole', meteor: 'nMeteor' };

  // ---- results: stars, coins, the wreck figure, the next tool, NEXT and the quiet row under it
  /** A bonus shown where the eye is: the amount as a word and a few coins flying into the coins pill. */
  function flyBonus(coins, y) {
    if (!(coins > 0)) return;
    pop('+' + fmt(coins), 360, y, 'p-mid', '#ffe14a');
    for (let i = 0; i < cfg.flow.coinsFly; i++) setTimeout(() => { if (alive) fly('<i class="coin"></i>', 300 + i * 30, y - 30, $('coins')); }, i * 90);
  }
  /**
   * Smash time is over. Mostly the next building simply follows (the bonus is paid, a big word, coins, then
   * flow.nextDelay later the next level under the white flash, no panel). The result card comes every
   * flow.cardEvery buildings once flow.cardAfterSec have been played, and after every daily challenge.
   */
  function levelEnd() {
    if (!W || demo) return;
    if (W.daily || (chain.n + 1 >= cfg.flow.cardEvery && playT >= cfg.flow.cardAfterSec)) { results(); return; }
    const { bonus } = payLevel(); chainBonus = bonus;
    // a flat building already has its own big word
    if (!W.flat) { Sound.play('clear'); buzz('success'); banner(T('clear'), 'p-big', -40); confetti(); }
    flyBonus(bonus, W.flat ? 720 : 640);
    chainT = cfg.flow.nextDelay;
  }
  /** The next building of a chain starts by itself; what this one earned is kept for the next card. */
  function chainNext() {
    chainT = -1;
    if (!W || demo || resultsOpen) return;
    chain.n++; chain.coins += W.coins + chainBonus; chain.smashed += W.smashed; chainBonus = 0;
    const n = Math.max(W.n + 1, save.level);
    Sound.play('blip', 880); wipeTo(() => newLevel(n, { chain: true }));
  }
  /** The level's end, paid and saved (once: later calls only add what more trophies bring). */
  function payLevel() {
    // trophies for wrecking 50% and 80%
    const wr = WD.wreck(W), stars = L.starsFor(cfg, wr), cups = stars.filter(Boolean).length - 1;
    // the level bonus is paid once; later visits (after smashing more) only add the stars' difference
    // (it follows the trophies and what the building has earned: smashing on after the card can only add to it)
    const bonus = Math.max(0, L.levelBonus(cfg, W.n, stars, W.coins) - levelPaid);
    paidStars = stars; levelPaid += bonus;
    save.coins += bonus; save.total += bonus; paidBonus += bonus;
    // today's challenge: done for today
    if (W.daily) { if (save.dailyDone < L.dayNum(new Date())) save.dailyDone = L.dayNum(new Date()); }
    else { const key = String(W.n % WD.KINDS.length); save.best[key] = Math.max(save.best[key] || 0, cups); if (save.level <= W.n) { save.level = W.n + 1; save.levels++; } }
    persist(); renderTop();
    try { if (saveLoaded) lib.addPlayerScoreToLeaderboard(save.blocks).catch(() => {}); } catch (er) { /* no board here */ }
    return { wr, stars, bonus };
  }
  /**
   * The result card's goal: the next tool to unlock or, once all are owned, the cheapest upgrade ("HAMMER Lv 7 → 8"),
   * with its price (or what is missing) and the coins in hand as a bar. It is a button: see goalTap.
   */
  function goalRow() {
    const gl = L.nextGoal(cfg, save.owned, save.lv, save.coins); if (!gl) return '';
    const miss = gl.need - gl.have, name = T(NAME[gl.tool.id]);
    const label = gl.kind === 'up' ? `${name} <bdi>${T('lv', gl.lv)}</bdi>${UI.icon('arrow', 'flip')}<b dir="ltr">${gl.lv + 1}</b>` : name;
    const value = miss > 0 ? `${UI.COIN}<bdi>${T('need', fmt(miss))}</bdi>` : `${UI.icon('check')}${UI.COIN}<b>${fmt(gl.need)}</b>`;
    return UI.goal({ id: 'goalBtn', ic: gl.tool.id, label, value, part: gl.have / gl.need, can: miss <= 0, buy: gl.tool.id });
  }
  /** A tap on the goal: with the coins in hand it is bought on the card (the shop's purchase), else the shop opens over the card. */
  function goalTap() {
    const b = $('goalBtn'); if (!b || !resultsOpen) return;
    // the row changes to the next goal under the finger: a second tap right after a purchase buys nothing
    if (performance.now() - boughtAt < cfg.flow.goalGap * 1000) return;
    Sound.unlock(cfg);
    if (b.classList.contains('can')) buyOrUpgrade(b.dataset.buy); else openShop('tools', true);
  }
  /** The goal row drawn again after a purchase (on the card or in the shop over it). */
  function goalRefresh() {
    const b = $('goalBtn'); if (!b || !resultsOpen) return;
    const html = goalRow(); if (!html) { b.remove(); return; }
    b.outerHTML = html; fitAll($('panel'), '.goal .mlab', 24, 1, true);
  }
  function results() {
    if (!W || demo) return;
    chainT = -1;
    $('shop').hidden = true; $('settings').hidden = true;
    // a finger, key or stick still down stops behind the card
    WD.aimHammer(W, null); WD.release(W); WD.setMove(W, 0, 0); hitHeld = false;
    // the cursor comes back for NEXT
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (er) { /* fine */ }
    // (a flattened building's card says so: its big word would stand under the card)
    const { wr, stars } = payLevel();
    // the card sums the buildings of the chain since the last card (a daily challenge shows only itself)
    const sum = W.daily ? { coins: 0, smashed: 0 } : chain, cardCoins = sum.coins + W.coins + paidBonus, cardBlocks = sum.smashed + W.smashed;
    const share = typeof lib !== 'undefined' && typeof lib.share === 'function';
    // the building that NEXT leads to (a reason to press it: its name, and BOSS when it is one)
    const up = WD.levelInfo(nextN());
    // the wreck figure: its name, the share wrecked, and a bar with the two trophies standing at their thresholds
    const marks = `<span class="cups">${[1, 2].map((i) => `<img src="${TROPHY_SVG}" class="${stars[i] ? 'on' : ''}" style="inset-inline-start:${cfg.stars['wreck' + i] * 100}%;animation-delay:${0.6 + i * 0.2}s" alt="">`).join('')}</span>`;
    const quiet = [UI.secondary('keepBtn', 'hammer', T('keep'))];
    if (!W.daily && save.level >= 2 && save.dailyDone < L.dayNum(new Date())) quiet.push(UI.secondary('dailyBtn', 'calendar', T('dailyGo')));
    if (share) quiet.push(UI.secondary('shareBtn', 'plane', T('shareCta')));
    $('panel').innerHTML = `<div class="card rcard"><div class="rays"></div>
      <div class="title out">${T(W.flat ? 'flat' : 'clear')}</div>
      <div class="bigstars">${[0, 1, 2].map((i) => `<img src="${STAR_SVG}" class="on" style="animation-delay:${0.15 + i * 0.15}s" alt="">`).join('')}</div>
      <div class="stat out">${UI.COIN}+<b class="cnt">${fmt(cardCoins)}</b></div>
      <div class="brag">${T('brag', commas(cardBlocks))}</div>
      ${UI.meter({ ic: 'burst', label: T('wrecked'), value: `<b>${Math.round(wr * 100)}%</b>`, part: wr, marks })}
      ${goalRow()}
      ${UI.missions(L.missionsList(cfg, save.missions).map(missionView))}
      <div class="btns">${UI.primary('nextBtn', `${T('next')}<small class="nx-up${up.boss ? ' boss' : ''}">${up.boss ? UI.icon('crown') : ''}${T(up.boss ? 'upBoss' : 'upNext', T(up.kind))}</small>`, UI.icon('play', 'flip'))}<div class="brow">${quiet.join('')}</div></div></div>`;
    $('panel').hidden = false; resultsOpen = true; $('nextpill').hidden = true;
    Sound.play('clear'); buzz('success');
    countUp($('panel').querySelector('.cnt'), cardCoins);
    layoutCard($('panel'));
    $('nextBtn').addEventListener('click', (ev) => { ev.stopPropagation(); nextLevel(); });
    if ($('dailyBtn')) $('dailyBtn').addEventListener('click', (ev) => { ev.stopPropagation(); startDaily(); });
    $('keepBtn').addEventListener('click', (ev) => { ev.stopPropagation(); hidePanel($('panel')); resultsOpen = false; $('nextpill').hidden = false; wordsYield(); Sound.play('blip'); });
    if (share) $('shareBtn').addEventListener('click', (ev) => { ev.stopPropagation(); Promise.resolve().then(() => lib.share({ text: T('brag', commas(cardBlocks)) + ' ' + T('share') })).catch(() => {}); });
  }
  // a save that came late still counts; after the daily, back to the path
  const nextN = () => (W.daily ? save.level : Math.max(W.n + 1, save.level));
  function nextLevel() { if (!W) return; if (!W.daily) chainReset(); Sound.unlock(cfg); Sound.play('blip', 880); const n = nextN(); tease = true; wipeTo(() => newLevel(n)); }
  /** The next level card after a result card may say once a day that tomorrow brings a free gift. */
  let tease = false;
  /** The card has been read: the next card counts from here. */
  function chainReset() { chain.n = 0; chain.coins = 0; chain.smashed = 0; chainBonus = 0; }
  function startDaily() { chainReset(); Sound.unlock(cfg); Sound.play('unlock'); const n = L.dailyLevel(cfg, L.dayNum(new Date())); wipeTo(() => newLevel(n, { daily: true })); }

  // ---- the shop (tap the coins): a card per tool to unlock and upgrade, and the album of buildings
  let shopTab = 'tools';
  const lvOf = (id) => L.clampLv(cfg, save.lv[id] || 1);
  /** Two numbers as text with just enough decimals to tell them apart ([now, next]; next null when there is none). */
  const pair = (a, b) => { if (b == null) return [String(+a.toFixed(1)), null]; for (const d of [1, 2, 3]) if (a.toFixed(d) !== b.toFixed(d)) return [a.toFixed(d), b.toFixed(d)]; return [a.toFixed(1), null]; };
  /**
   * One tool's card: icon, name, level, what the next level changes (size, wait, coins: now → next) and the price
   * button in one of its states: can pay (green), too expensive (grey, says how much is missing), max.
   * A locked tool shows the same three lines at level 1, its lock, and its state where an owned one shows its level:
   * the tool bar's FREE badge while its free try of this level is unused, LOCKED after it.
   */
  function shopCard(t) {
    const owned = save.owned.includes(t.id), lv = lvOf(t.id), cost = owned ? L.upgradeCost(cfg, t.id, lv) : t.cost;
    const now = L.toolAt(cfg, t, owned ? lv : 1), nx = owned && cost !== null ? L.toolAt(cfg, t, lv + 1) : null;
    const times = (p) => '×' + (+p.toFixed(1));
    const fx = UI.change('size', ...pair(now.r, nx && nx.r)) + UI.change('clock', ...pair(now.cd, nx && nx.cd)) + UI.change(UI.COIN, times(now.power), nx && times(nx.power));
    // a locked tool: FREE while this level's try is unused (the tool bar's badge), LOCKED after it
    const canTry = !owned && W && W.fever <= 0 && !W.tried.has(t.id), tryIt = owned ? '' : `<span class="stry${canTry ? '' : ' off'}">${T(canTry ? 'tryFree' : 'locked')}</span>`;
    const miss = cost === null ? 0 : cost - save.coins, lead = UI.icon(owned ? 'up' : 'lock');
    const btn = cost === null ? `<span class="pbtn max">${UI.icon('check')}<span class="tx">${T('max')}</span></span>`
      : miss <= 0 ? `<button class="btn pbtn can" data-buy="${t.id}">${lead}${UI.COIN}<b>${fmt(cost)}</b></button>`
        : `<button class="btn pbtn no" data-buy="${t.id}"><span class="pl">${lead}${UI.COIN}<b>${fmt(cost)}</b></span><span class="need"><bdi>${T('need', fmt(miss))}</bdi></span></button>`;
    // the level as a number (30 levels: pips would not fit), with a thin bar towards the top
    const level = owned ? `<b>${T('lv', lv)}</b><i><u style="width:${Math.round(lv / cfg.upgrade.max * 100)}%"></u></i>` : '';
    return `<div class="srow tile${owned ? '' : ' locked'}"><span class="sic">${UI.icon(t.id)}${owned ? '' : `<i class="slock">${UI.icon('lock')}</i>`}</span><span class="slv">${level}${tryIt}</span><span class="sinfo"><span class="snm">${T(NAME[t.id])}</span><span class="sfx">${fx}</span></span>${btn}</div>`;
  }
  function openShop(tab, over = false) {
    // nothing is bought before the save is read: a late save would undo it; over the result card only when the card's
    // goal asks for it (over), and then it stays open through its own tabs and purchases
    if (mode !== 'play' || !W || !saveLoaded || (resultsOpen && !over && $('shop').hidden)) return;
    shopTab = tab || shopTab; save.learned.shop = true; $('coins').classList.remove('can');
    let body = '';
    if (shopTab === 'tools') body = `<div class="sgrid">${cfg.tools.map(shopCard).join('')}</div>`;
    else {
      const seen = {}; for (const [k, v] of Object.entries(save.best)) { const n = Number(k); if (!Number.isFinite(n)) continue; const kind = WD.KINDS[n % WD.KINDS.length]; seen[kind] = Math.max(seen[kind] || 0, v); }
      body = `<div class="agrid">${WD.KINDS.map((k) => { const has = k in seen; return `<div class="atile tile ${has ? '' : 'off'}"><span class="aic">${UI.icon(has ? k : 'unknown')}</span><span class="ainfo"><span class="anm">${has ? T(k) : ''}</span><span class="acups">${[1, 2].map((i) => `<img src="${TROPHY_SVG}" class="${has && seen[k] >= i ? 'on' : ''}" alt="">`).join('')}</span></span></div>`; }).join('')}</div>`;
    }
    const sh = $('shop'), still = !sh.hidden;
    $('settings').hidden = true;
    sh.innerHTML = UI.panel({ head: UI.tabs([{ id: 'tools', icon: 'hammer', text: T('tools'), on: shopTab === 'tools' }, { id: 'album', icon: 'book', text: T('album'), on: shopTab === 'album' }]) + UI.balance(fmt(save.coins)), body, closeId: 'shopX', cls: 'shopcard', still });
    sh.hidden = false; Sound.play('blip');
    const tabsEl = sh.querySelector('.tabs'); fitRow(tabsEl, [...tabsEl.querySelectorAll('.tab')], 24);
    // a tool's name stays on one line (every card has three stat lines under it); an album name may take two
    fitAll(sh, '.snm', 24); fitAll(sh, '.anm', 24, 2); fitAll(sh, '.slv b', 20); for (const n of sh.querySelectorAll('.stry')) fitText(n, 100, 18); fitAll(sh, '.need', 18); fitAll(sh, '.pbtn.max .tx', 30);
  }
  let boughtAt = -1e9, boughtId = null;
  function buyOrUpgrade(id) {
    // a double tap lands on the fresh button of the same tool: one purchase per tap, not two (another tool is free to buy)
    if (id === boughtId && performance.now() - boughtAt < 350) return false;
    const t = cfg.tools.find((x) => x.id === id), owned = save.owned.includes(id), lv = lvOf(id), cost = owned ? L.upgradeCost(cfg, id, lv) : t.cost;
    if (cost === null || save.coins < cost) { Sound.play('no'); const b = $('shop').querySelector(`[data-buy="${id}"]`); if (b) { b.classList.remove('shk'); void b.offsetWidth; b.classList.add('shk'); } return false; }
    save.coins -= cost; boughtAt = performance.now(); boughtId = id;
    if (!owned) { save.owned.push(id); W.owned.push(id); } else { save.lv[id] = lv + 1; Object.assign(W.cfg.tools.find((x) => x.id === id), L.toolAt(cfg, t, lv + 1)); }
    persist(); Sound.play('unlock'); buzz('success'); renderTools(); renderTop(); openShop('tools'); goalRefresh();
    return true;
  }
  $('shop').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('shop').addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('button'); if (!b) { if (!e.target.closest('.card')) hidePanel($('shop')); return; }
    try { b.blur(); } catch (er) { /* fine */ }
    if (b.id === 'shopX') { hidePanel($('shop')); Sound.play('blip'); return; }
    if (b.dataset.tab) { openShop(b.dataset.tab); return; }
    if (b.dataset.buy) buyOrUpgrade(b.dataset.buy);
  });
  $('coins').addEventListener('click', (e) => { e.stopPropagation(); Sound.unlock(cfg); if (demo && !firstTouch()) return; openShop('tools'); });
  $('nextpill').addEventListener('click', (e) => { e.stopPropagation(); results(); });
  $('panel').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('panel').addEventListener('click', (e) => { if (e.target.closest('#goalBtn')) { e.stopPropagation(); goalTap(); } });

  // ---- settings (the gear): sound and the language, in the same panel shell
  let muteTouched = false;
  /** The sound button shows the sound's state. */
  function syncMute() { const m = $('mute'); if (m) m.querySelector('.ico').outerHTML = UI.icon(Sound.muted ? 'soundOff' : 'soundOn'); }
  function openSettings() {
    const st = $('settings'), still = !st.hidden;
    $('shop').hidden = true;
    const body = `<button id="mute" class="btn sec wide" aria-label="sound">${UI.icon(Sound.muted ? 'soundOff' : 'soundOn')}<span class="tx">${T('sound')}</span></button>
      <div class="plabel">${UI.icon('globe')}<span class="tx">${T('language')}</span></div>
      <div id="langs" class="langs">${LANGS.map((l) => `<button data-l="${l}" class="btn sec${l === lang ? ' on' : ''}"><span class="tx">${cfg.langNames[l]}</span></button>`).join('')}</div>`;
    st.innerHTML = UI.panel({ head: UI.title(T('settings'), 'gear'), body, closeId: 'setX', cls: 'setcard', still });
    st.hidden = false;
    fitAll(st, '.ptitle .tx', 44); fitAll(st, '#mute .tx', 30); fitAll(st, '.plabel .tx', 24); fitAll(st, '.langs .tx', 30);
  }
  $('gear').addEventListener('click', (e) => { e.stopPropagation(); try { e.currentTarget.blur(); } catch (er) { /* fine */ } Sound.unlock(cfg); Sound.play('blip'); if ($('settings').hidden) openSettings(); else hidePanel($('settings')); renderTop(); });
  $('settings').addEventListener('pointerdown', (e) => e.stopPropagation());
  $('settings').addEventListener('click', (e) => {
    e.stopPropagation();
    const b = e.target.closest('button'); if (!b) { if (!e.target.closest('.card')) hidePanel($('settings')); return; }
    try { b.blur(); } catch (er) { /* fine */ }
    if (b.id === 'setX') { hidePanel($('settings')); Sound.play('blip'); return; }
    if (b.id === 'mute') { muteTouched = true; Sound.unlock(cfg); Sound.setMuted(!Sound.muted); save.muted = Sound.muted; syncMute(); persist(); return; }
    const l = b.dataset.l; if (!l) return;
    lang = l; save.lang = l; setDir(); signLang(); hidePanel($('settings')); renderTools(); renderTop(); if (tipKey) setTip(tipKey); relabel(); renderMission(); refreshCrashShare(); persist();
  });

  // ---- one-tap, non-modal wreck share card (captured once, from the current game canvas)
  let crashImage = null;
  function drawShareStar(ctx, x, y, r, on) {
    ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (!i) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fillStyle = on ? '#ffd21f' : 'rgba(255,255,255,.28)'; ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 4; ctx.fill(); ctx.stroke();
  }
  function makeCrashImage(percent, stars) {
    const image = document.createElement('canvas'); image.width = 720; image.height = 1080;
    const ctx = image.getContext('2d'); if (!ctx) return null;
    try {
      const sw = cv.width, sh = cv.height, target = 2 / 3; let sx = 0, sy = 0, cw = sw, ch = sh;
      if (sw / sh > target) { cw = sh * target; sx = (sw - cw) / 2; } else { ch = sw / target; sy = (sh - ch) / 2; }
      ctx.drawImage(cv, sx, sy, cw, ch, 0, 0, image.width, image.height); ctx.getImageData(0, 0, 1, 1);
    } catch (e) {
      // A local toy-block fallback keeps the built-in share image usable on a restricted WebGL canvas.
      const g = ctx.createLinearGradient(0, 0, 0, 1080); g.addColorStop(0, '#1598ed'); g.addColorStop(.68, '#bcefff'); g.addColorStop(1, '#54c64e'); ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 1080);
      for (let i = 0; i < 36; i++) { const x = 110 + (i * 83 % 500), y = 260 + (i * 137 % 550), s = 45 + (i * 17 % 50); ctx.fillStyle = ['#e0503c', '#ffd21f', '#2f5bff', '#6fe8c4'][i % 4]; ctx.fillRect(x, y, s, s); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 5; ctx.strokeRect(x, y, s, s); }
    }
    // A soft drifting dust veil sits over the snapped ruins, matching the in-game pooled dust burst.
    for (let i = 0; i < 16; i++) { const x = 40 + Math.random() * 640, y = 180 + Math.random() * 600, r = 24 + Math.random() * 70, a = 0.07 + Math.random() * 0.12; const d = ctx.createRadialGradient(x, y, 1, x, y, r); d.addColorStop(0, `rgba(238,226,205,${a})`); d.addColorStop(1, 'rgba(238,226,205,0)'); ctx.fillStyle = d; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 42; i++) { ctx.fillStyle = `rgba(255,245,220,${0.18 + Math.random() * 0.35})`; ctx.beginPath(); ctx.arc(Math.random() * 720, 180 + Math.random() * 620, 1 + Math.random() * 3, 0, Math.PI * 2); ctx.fill(); }
    const shade = ctx.createLinearGradient(0, 690, 0, 1080); shade.addColorStop(0, 'rgba(25,34,71,0)'); shade.addColorStop(.26, 'rgba(25,34,71,.76)'); shade.addColorStop(1, 'rgba(25,34,71,.96)'); ctx.fillStyle = shade; ctx.fillRect(0, 680, 720, 400);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = lang === 'ar' ? 'rtl' : 'ltr'; ctx.lineJoin = 'round';
    ctx.font = '800 58px "Baloo 2", system-ui, sans-serif'; ctx.lineWidth = 10; ctx.strokeStyle = '#2b1d4f'; ctx.fillStyle = '#ffe14a'; ctx.strokeText('BLOCK SMASH CREW', 360, 792, 660); ctx.fillText('BLOCK SMASH CREW', 360, 792, 660);
    ctx.font = '800 42px "Baloo 2", system-ui, sans-serif'; ctx.lineWidth = 7; ctx.strokeStyle = '#2b1d4f'; ctx.fillStyle = '#fff'; const label = `${T('wrecked')} ${percent}%`; ctx.strokeText(label, 360, 864, 650); ctx.fillText(label, 360, 864, 650);
    for (let i = 0; i < 3; i++) drawShareStar(ctx, 300 + i * 60, 956, 25, i < stars);
    ctx.direction = 'ltr'; ctx.font = '800 34px "Baloo 2", system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(`${stars}/3`, 360, 1014);
    return image;
  }
  function refreshCrashShare() {
    if (!W || $('crashShare').hidden) return;
    const percent = Math.round(WD.wreck(W) * 100), stars = Math.min(3, W.got);
    $('crashWreck').textContent = `${T('wrecked')} ${percent}%`;
    $('crashStars').innerHTML = [0, 1, 2].map((i) => `<img src="${STAR_SVG}" class="${i < stars ? 'on' : ''}" alt="">`).join('') + `<b class="cs-count">${stars}/3</b>`;
    $('crashShareBtn').innerHTML = `${UI.icon('plane')}<span>${T('shareNow')}</span>`;
  }
  function maybeShowCrashShare() {
    if (!W || demo || W.shareShown || mode !== 'play' || !L.shouldShowCrashShare(WD.wreck(W), W.got, W.need)) return;
    W.shareShown = true;
    scene.shareDust();
    const percent = Math.round(WD.wreck(W) * 100), stars = Math.min(3, W.got);
    crashImage = makeCrashImage(percent, stars);
    $('crashShare').hidden = false; refreshCrashShare();
  }
  function placeTutorialLabel() {
    const el = $('tutorialLabel'), I = W && W.tutorial;
    if (!I || demo || resultsOpen || modalOpen() || I.toppled || !W.g.get(I.target.x, I.target.y, I.target.z) || !$('lvcard').hidden) { el.hidden = true; return; }
    const [x, y, behind] = scene.screenOf(I.target.x + 0.5, I.target.y + 0.5, I.target.z + 0.5);
    if (behind || x < 60 || x > 660 || y < 310 || y > 900) { el.hidden = true; return; }
    const text = T(I.hits ? 'oneMore' : 'smashHere');
    if (el.textContent !== text) { el.textContent = text; fitText(el, 640, 30); }
    el.hidden = false;
    const half = el.offsetWidth / (2 * unit());
    const left = Math.max(half + 16, Math.min(720 - half - 16, x));
    el.style.left = `calc(var(--u)*${Math.round(left)}px)`; el.style.top = `calc(var(--u)*${Math.round(y - 92)}px)`;
  }
  $('crashShareBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!crashImage || typeof lib === 'undefined' || typeof lib.share !== 'function') return;
    try { lib.share({ title: 'Block Smash Crew', description: `${T('wrecked')} ${Math.round(WD.wreck(W) * 100)}% · ${Math.min(3, W.got)}/3`, text: `${T('share')} ${T('wrecked')} ${Math.round(WD.wreck(W) * 100)}%` }); } catch (er) { /* sharing is optional on a host without a share sheet */ }
  });

  // ---- frame loop
  let stopT = 0, slowT = 0;
  let qT = 0, qN = 0, qH = 0, qW = null, glowLost = false, glowN = 0, coinTickT = 0, arrowKey = '', hitState = '';
  // quality: a weak phone starts on the low tier (no shadows, half the particles, a lower resolution); everywhere the
  // resolution follows the average frame over a window: slow → down a step, fast → up a step
  const Q = cfg.quality; let qs8 = { dpr: scene.dpr, max: scene.dprBase, low: false, capped: false, dropped: null, slow: 0 };
  { let weak = false; try { weak = touchUI && ((navigator.hardwareConcurrency || 8) <= Q.weakCores || (navigator.deviceMemory || 8) <= Q.weakMemory); } catch (e) { weak = false; } if ((weak || qs.has('low')) && tierPin !== 'high') { qs8.low = true; qs8.max = Math.min(scene.dprBase, Q.lowMax); qs8.dpr = Math.min(qs8.max, Q.minDpr); scene.setLow(true); scene.setDpr(qs8.dpr); } }
  // (a pinned high tier, for captures, has the glow from the start)
  if (tierPin === 'high') scene.setGlow(true);
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const real = Math.min(0.1, (now - last) / 1000); last = now;
    if (document.hidden) return;
    qT += real; qN++; if (real * 1000 > Q.hitch.ms) qH++;
    // a new level starts a new window (the frame that built it does not count) and may earn the glow again
    if (W !== qW) { qW = W; glowLost = false; qT = 0; qN = 0; qH = 0; }
    if (qT >= Q.window) {
      // slow: the average, or quality.hitch.count frames over quality.hitch.ms in an otherwise smooth window
      const avg = qT / qN, hit = qH, slow = avg > Q.slow || hit >= Q.hitch.count; qT = 0; qN = 0; qH = 0;
      // the glow pass is earned: quality.glow.windows smooth windows in a row at full resolution switch it on; one
      // slow window switches it off for the rest of the level, and only a window that is slow without it steps the
      // resolution down
      if (tierPin !== 'high') {
        const full = !qs8.low && qs8.dpr >= scene.dprBase - 0.01, had = glowN >= Q.glow.windows;
        glowN = full && !glowLost && !slow && avg <= Q.glow.ms ? glowN + 1 : 0; if (had && glowN < Q.glow.windows) glowLost = true; scene.setGlow(glowN >= Q.glow.windows);
        if (!(had && slow)) { qs8 = L.qualityStep(Q, qs8, avg, hit); scene.setDpr(qs8.dpr); if (qs8.low !== scene.low) scene.setLow(qs8.low); }
      }
    }
    // hit-stop on a solid hit (time slowed to feel.stopScale), slow motion while a tower tips and as a big piece lands
    if (stopT > 0) stopT -= real; if (slowT > 0) slowT -= real;
    const dt = real * speed * (stopT > 0 ? cfg.feel.stopScale : slowT > 0 ? 0.4 : 1);
    beepT -= real; bonkT -= real;
    coinPopT -= dt; coinFlyT -= dt;
    // the play clock runs from the first touch; the next building of a chain waits for an open shop or settings
    if (mode === 'play' && W && !demo) {
      playT += real;
      if (chainT > 0 && !resultsOpen && !modalOpen() && (chainT -= real) <= 0) chainNext();
    }
    if (mode === 'play' && W) {
      if (demo) {
        // attract: the show (cfg.demo). A panel pauses the world: the show waits too (it would pile up shots)
        if (!modalOpen()) showStep(dt);
      } else if (resultsOpen) WD.setMove(W, 0, 0);
      else {
        // walking: the stick or the keys, turned by where the view looks
        let fx = 0, sx = 0;
        if (stick) { sx = stick.dx / STICK_R; fx = -stick.dy / STICK_R; }
        if (keys.has('w') || keys.has('arrowup')) fx += 1; if (keys.has('s') || keys.has('arrowdown')) fx -= 1;
        if (keys.has('d') || keys.has('arrowright')) sx += 1; if (keys.has('a') || keys.has('arrowleft')) sx -= 1;
        const len = Math.hypot(fx, sx), run = keys.has('shift') ? 1.35 : 1;
        if (len > 0.08) { const y = scene.yaw, k = Math.min(1, len) / len * run; WD.setMove(W, (Math.cos(y) * sx - Math.sin(y) * fx) * k, (-Math.sin(y) * sx - Math.cos(y) * fx) * k); scene.follow = false; } else WD.setMove(W, 0, 0);
        // a tap walk is over: the view stays where it ended up
        if (scene.follow && !ptr && !W.hero.goal && !W.hero.aim && W.hero.swingT < 0) scene.follow = false;
        if (!scene.follow) W.hero.yaw = scene.yaw + Math.PI; // the hero faces where the player looks
        if (hitHeld && sel === 'hammer') hammerAtCrosshair();
      }
      if (ptr && sel === 'hammer' && !ptr.drag && !resultsOpen && performance.now() - ptr.t > 120) { // holding on a block: keep aiming at what is under the finger
        // only a block in reach makes it a hold: a slow press on a far block or a star is still a tap on release
        const t = scene.pick(ptr.cx, ptr.cy);
        if (t && t.type === 'bot' && t.dist <= cfg.hero.reach + 0.6) { WD.swingBot(W, t.i); ptr.held = true; if (!save.learned.hit) { save.learned.hit = true; persistSoon(); } }
        else if (t) { WD.aimHammer(W, t, true, false); if (W.hero.aim) { ptr.held = true; if (!save.learned.hit) { save.learned.hit = true; persistSoon(); } } }
      }
      const sub = dt > 1 / 45 ? 2 : 1;
      // the shop pauses the world (smash time does not run out behind it)
      W.frozen = stopT > 0;
      if (!modalOpen()) { inStep = true; try { for (let i = 0; i < sub; i++) for (const e of WD.step(W, dt / sub)) onEvent(e); } finally { hudFlush(); } }
      if (W.fever > 0) { const s = String(Math.ceil(W.fever)), el = $('ftime').lastElementChild; if (el.textContent !== s) el.textContent = s; }
      // the last fever.warnSec seconds of smash time: the red layer of the frame comes in (index.html .fever.warn)
      { const fv = $('fever'), warn = W.fever > 0 && W.fever <= cfg.fever.warnSec; if (fv._w !== warn) { fv._w = warn; fv.classList.toggle('warn', warn); } }
      // cooldown rings
      for (const t of cfg.tools) { const c = W.cool[t.id] ? W.cool[t.id] / L.cooldownOf(W.cfg, t.id, W.fever > 0) : 0; const el = toolEls[t.id], v = Math.round(Math.min(1, c) * 30) / 30; if (el._c !== v) { el._c = v; el.style.setProperty('--c', String(v)); } }
      // HIT pulses when the tool is ready, dims while it cools down
      const hs = W.phase === 'done' || resultsOpen ? '' : sel === 'hammer' || ((W.cool[sel] || 0) <= 0 && usable(sel)) ? 'ready' : 'cool';
      if (hs !== hitState) { hitState = hs; hitBtn.classList.toggle('ready', hs === 'ready'); hitBtn.classList.toggle('cool', hs === 'cool'); }
      if (hardHint) { hardHint.t -= dt; if (hardHint.t <= 0) { hardHint = null; toolEls.bomb.classList.remove('hint'); } }
      idleT = W.phase === 'play' && !demo ? idleT + dt : 0;
      placeHand(); placeArrows(); coachTick(dt); chipShow();
      if (dirtySave && (persistT -= dt) <= 0) { persistT = 2; persist(); }
    }
    scene.tool = sel;
    scene.update(W, mode === 'play' ? dt : real * 0.3);
    if (mode === 'play' && !demo && W) { placeTutorialLabel(); maybeShowCrashShare(); }
    coinTickT -= dt; if (scene.coinArrive && coinTickT <= 0) { coinTickT = 0.05; Sound.play('coinS'); }
    if ((topT -= real) <= 0 || topDirty || save.coins !== shown.coins) { topT = 0.25; topDirty = false; renderTop(); }
    laneNow = null; arrowsNow = null;
  }
  // ---- the attract show: beats from cfg.demo.show fired in turn with the world's own tools (nothing pays in a demo)
  let showT = 0, showI = 0, showAll = 0, showN = 0, showHome = 0;
  /** Where a beat goes: 'bot' = the robot strolling in the yard, 'box' = the BOOM box, [u, v, w] = across, up and into the building. */
  function showAim(at) {
    const b = W.box;
    if (at === 'bot') {
      // just in front of it (towards the hero): the blast throws it away, towards the building and the sky
      const bot = W.bots.find((o) => o.state === 'walk' && Math.hypot(o.x - W.hero.x, o.z - W.hero.z) < 12);
      if (bot) { const dx = bot.x - W.hero.x, dz = bot.z - W.hero.z, d = Math.hypot(dx, dz) || 1; return { x: bot.x - dx / d * 0.7, y: 0.7, z: bot.z - dz / d * 0.7 }; }
      at = [0.5, 0.3, 0];
    }
    if (at === 'box') { const c = W.boomBox; if (c && W.g.get(c.x, c.y, c.z) === W.ids.boomBox) return { x: c.x + 0.5, y: c.y + 0.5, z: c.z + 0.5 }; at = [0.5, 0.6, 0]; }
    const x = Math.floor(b.x0 + at[0] * (b.x1 - b.x0)), z0 = Math.floor(b.z1 - at[2] * (b.z1 - b.z0)), y0 = Math.min(W.g.H - 1, Math.floor(at[1] * (W.top || W.g.H)));
    // the first block from that point inwards and down; bare ground when that part is already gone
    for (let z = z0; z >= b.z0; z--) for (let y = y0; y >= 0; y--) if (W.g.get(x, y, z)) return { x: x + 0.5, y: y + 0.5, z: z + 0.5 };
    return { x: x + 0.5, y: 0.6, z: z0 + 0.5 };
  }
  // the game's name in the top band: built once per attract session, each word slams in at its time (cfg.demo.title)
  // titleLead: seconds the title's own clock is ahead of the show's (the opening had it up before the show began)
  let titleOn = false, titleI = 0, titleLead = 0;
  function showTitle() {
    if (titleOn) return; titleOn = true; titleI = 0; titleLead = 0;
    const TI = cfg.demo.title, el = $('title'); let k = 0;
    // the opening's title goes on as it is: no word lands twice, and the words that have landed do not flash again
    if (titlePre) {
      titlePre = false;
      const w = el.querySelector('.tw'), an = w && w.getAnimations ? w.getAnimations()[0] : null, B = window.__boot;
      const ms = an && an.currentTime != null ? Number(an.currentTime) : B ? performance.now() - B.t0 : 0;
      // the show's clock has the first word at TI.at[0]; the opening started it at its own delay
      titleLead = ms / 1000 - (w ? parseFloat(w.style.animationDelay) || 0 : 0) + TI.at[0];
      while (titleI < TI.at.length && (!an || TI.at[titleI] + 0.25 <= titleLead)) titleI++;
      return;
    }
    el.style.setProperty('--ts', TI.size); el.style.setProperty('--tt', TI.top);
    el.innerHTML = TI.lines.map((ws) => `<span class="tl">${ws.map((w) => `<span class="tw" style="animation-delay:${TI.at[Math.min(k++, TI.at.length - 1)]}s">${w}</span>`).join(' ')}</span>`).join(' ');
  }
  /** One frame of the show: the beats that are due, the script over again at its end, and a cut to the next building when this one is mostly gone or has had its time. */
  function showStep(dt) {
    const S = cfg.demo; showT += dt; showAll += dt;
    // each word of the title lands with a flash of its own (the show's pulse rule still holds: never two close together)
    while (showN === 0 && titleI < S.title.at.length && S.title.at[titleI] + 0.25 <= showAll + titleLead) { titleI++; scene.pulse(S.title.color); }
    while (showI < S.show.length && S.show[showI].t <= showT) { const bt = S.show[showI++]; W.cool[bt.tool] = 0; WD.useTool(W, bt.tool, showAim(bt.at)); }
    if (showI >= S.show.length && showT >= S.loop) { showT -= S.loop; showI = 0; }
    if (showAll >= S.cut.after || WD.wreck(W) >= S.cut.wreck) { showN++; flashCut(S.cut.flash); newLevel(showHome + showN, { demo: true, cut: true }); }
  }
  /** A quick white flash over the whole view (the cut between buildings of the show, and from the show to play). */
  function flashCut(sec) {
    const w = $('wipe'); w.hidden = false; w.classList.remove('go'); w.style.animationDuration = sec + 's'; void w.offsetWidth; w.classList.add('go');
    clearTimeout(wipeTo.t); wipeTo.t = setTimeout(() => { w.hidden = true; w.style.animationDuration = ''; }, sec * 1000 + 40);
  }
  function placeHand() {
    const hand = $('hand');
    if (coachK) { hand.hidden = true; hand._k = ''; return; }
    // stuck for a while: the hand points at a shining star (tapping it throws a star bomb)
    const help = idleT > 8 && !demo && tipKey !== 'tooHard' ? scene.starMarks()[0] : null;
    if (help) { hand.hidden = false; const k = `s${Math.round(help.x / 4)},${Math.round(help.y / 4)}`; if (hand._k !== k) { hand._k = k; hand.style.translate = `calc(var(--u)*${help.x}px) calc(var(--u)*${help.y + 30}px)`; } return; }
    if (hand._k && hand._k[0] === 's') { hand._k = ''; hand.hidden = !(tipKey === 'tap' || tipKey === 'tooHard'); }
    if (hand.hidden) return;
    let x, y;
    if (tipKey === 'tooHard') { const r = toolEls.bomb.getBoundingClientRect(), a = rootRect(); x = (r.left + r.width / 2 - a.left) / a.width * 720; y = (r.top - a.top) / a.width * 720 - OFF - 10; }
    else { x = 400; y = 560; } // first person: point at the middle of the view
    const k = `${Math.round(x / 4)},${Math.round(y / 4)}`; if (hand._k !== k) { hand._k = k; hand.style.translate = `calc(var(--u)*${x}px) calc(var(--u)*${y}px)`; }
  }
  // ---- coach: the first times, a spotlight shows each control (walk, look, smash, bomb) until it has been used once
  // or for cfg.coach.maxSec at most: a step that timed out is done for this session (the save's lesson stays open).
  // The walk step waits until the player taps something out of reach (a child who only taps never needs it).
  let coachK = null, coachHeld = null, walkD = 0, walkT = 0, lastHX = 0, lastHZ = 0, aimT = 0, lostT = 0, coachSince = 0, walkAsked = false;
  const coachDone = {}, coachShown = {};
  /** An element's centre and size in frame units. */
  const frameRect = (el) => { const r = el.getBoundingClientRect(), a = rootRect(), k = 720 / (a.width || 720); return { x: (r.left - a.left + r.width / 2) * k, y: (r.top - a.top + r.height / 2) * k - OFF, w: r.width * k, h: r.height * k }; };
  /** Shows the coach step k (null hides it): a dimmed screen with a lit hole on the control, a label and a moving hand. */
  function showCoach(k) {
    if (coachK === k) return;
    coachK = k; const c = $('coach');
    if (!k) { c.hidden = true; if (tipKey) $('tip').hidden = false; return; }
    const desk = !touchUI; let cx, cy, cr, hx, hy, text, how;
    if (k === 'walk') { const r = frameRect($(desk ? 'keys' : 'stickHome')); cx = r.x; cy = r.y; cr = desk ? r.w / 2 + 24 : 118; hx = cx; hy = cy + (desk ? 10 : 30); text = T(desk ? 'cWalkKeys' : 'cWalk'); how = desk ? 'press' : 'drag'; }
    else if (k === 'look') { cx = 360; cy = 620; cr = 180; hx = 400; hy = 660; text = T(desk ? 'cLookMouse' : 'cLook'); how = 'swipe'; }
    else if (k === 'hit') { const r = frameRect($(desk ? 'cross' : 'hit')); cx = r.x; cy = r.y; cr = desk ? 90 : r.w / 2 + 26; hx = cx; hy = cy + 20; text = T(desk ? 'cHitClick' : 'cHit'); how = 'press'; }
    else { const r = frameRect(toolEls.bomb); cx = r.x; cy = r.y; cr = r.w / 2 + 22; hx = cx; hy = cy - 10; text = T('tooHard'); how = 'press'; }
    // the look label stands under the status column (a two-line wave banner ends at 292), above its ring
    const ly = k === 'look' ? 364 : Math.max(330, Math.min(860, cy - cr - 70));
    for (const [n, v] of [['cx', cx], ['cy', cy + OFF], ['cr', cr], ['hx', hx], ['hy', hy + OFF], ['ly', ly + OFF]]) c.style.setProperty('--' + n, String(Math.round(v)));
    c.style.setProperty('--dim', String(cfg.coach.dim));
    c.className = 'coach ' + how; const lb = c.querySelector('.clabel'); lb.textContent = text;
    c.hidden = false; fitText(lb, 600, 44, 2); $('tip').hidden = true;
  }
  function coachTick(dt) {
    // a test holds one step on screen to measure and look at it
    if (coachHeld) { showCoach(coachHeld); return; }
    if (demo || resultsOpen || modalOpen() || W.phase === 'free' || W.tutorial && (!W.tutorial.toppled || W.got < 1)) { showCoach(null); return; }
    const h = W.hero, d = Math.hypot(h.x - lastHX, h.z - lastHZ); lastHX = h.x; lastHZ = h.z;
    if (h.move && (h.move.x || h.move.z)) { walkD += Math.min(d, 1); walkT += dt; }
    // the lesson is using the stick: a walk into the intro tower's rubble (or any wall) counts after a second of pushing
    if (!save.learned.walk && (walkD > 2 || walkT > cfg.coach.walkSec)) { save.learned.walk = true; persistSoon(); }
    const t = scene.target, near = t && ((t.type === 'block' && t.dist <= cfg.hero.reach) || (t.type === 'bot' && t.dist <= cfg.hero.reach + 0.6));
    aimT = near ? aimT + dt : 0; lostT = near ? 0 : lostT + dt;
    let k = null;
    if (tipKey === 'tooHard' && !save.learned.bomb && !coachDone.bomb && sel === 'hammer' && usable('bomb')) k = 'bomb';
    // not while the level card is up: the look step's label would stand on it
    else if (W.phase !== 'play' || W.t < 1.2 || !$('lvcard').hidden) k = null;
    else if (walkAsked && !save.learned.walk && !coachDone.walk) k = 'walk';
    else if (!save.learned.drag && !coachDone.look) k = 'look';
    // the smash step stays up while the target only flickers away (a block breaking under the crosshair)
    else if (!save.learned.hit && !coachDone.hit && (aimT > 0.6 || (coachK === 'hit' && lostT < 0.6))) k = 'hit';
    // a step that has been up for coach.maxSec goes by itself (real seconds: slow motion does not stretch it)
    const now = performance.now();
    // (its time on screen is added up: a step that leaves and comes back does not get a fresh coach.maxSec)
    const shownFor = now - coachSince; coachSince = now;
    if (k && k === coachK) { coachShown[k] = (coachShown[k] || 0) + Math.min(shownFor, 250); if (coachShown[k] >= cfg.coach.maxSec * 1000) { coachDone[k] = true; k = null; } }
    // the step on screen was just done: a thumbs-up
    if (coachK && coachK !== k && ['walk', 'look', 'hit', 'bomb'].includes(coachK) && save.learned[coachK === 'look' ? 'drag' : coachK]) cheer();
    showCoach(k);
  }
  /** A lesson done: a thumbs-up and a bright note. */
  /** The coach step on screen, drawn again (a new language). */
  function relabel() { if (coachK && coachK !== '-') { const k = coachK; coachK = '-'; showCoach(k); } }
  function cheer() { pop(T('great'), 360, 470, 'p-mid', '#7dff9a', 'thumb'); Sound.play('blip', 990); buzz('tap'); }
  /** A new level: a card with the building's icon, its number and name (and BOSS / DAILY). */
  function levelCard(n) {
    const el = $('lvcard'), tagOf = (ic, text, cls) => `<span class="lvtag${cls}">${UI.icon(ic)}<span class="tx">${text}</span></span>`, today = L.dayNum(new Date()), gift = tease && !W.daily && (save.teaseDay || 0) < today,
      tag = L.levelTag({ daily: W.daily, boss: W.boss, gift, fresh: !(String(W.n % WD.KINDS.length) in save.best), bossNext: WD.levelInfo(W.n + 1).boss });
    // a gift tag outranked (a boss after the card) waits for the next level card
    tease = gift && tag !== 'gift'; if (tag === 'gift') { save.teaseDay = today; persistSoon(); }
    const TAG = { daily: ['calendar', 'dailyGo', ' d'], boss: ['crown', 'boss', ''], gift: ['chest', 'giftTomorrow', ' g'], fresh: ['burst', 'newKind', ' n'], bossNext: ['crown', 'bossNext', ''] }[tag];
    el.innerHTML = `<span class="lvic">${UI.icon(W.kind in UI.ICONS ? W.kind : 'cottage')}</span><b class="out">${T('level', n + 1)}</b><span class="lvnm">${T(W.kind)}</span>${TAG ? tagOf(TAG[0], T(TAG[1]), TAG[2]) : ''}`;
    el.hidden = false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
    clearTimeout(levelCard.t); levelCard.t = setTimeout(() => { el.hidden = true; }, 2300);
    for (const x of el.querySelectorAll('b, .lvnm, .lvtag')) fitText(x, 600, x.tagName === 'B' ? 72 : x.classList.contains('lvnm') ? 44 : 30, x.classList.contains('lvnm') ? 2 : 1);
    wordsYield();
  }
  /** Builds the next level at once under a white flash that fades away. */
  function wipeTo(fn) { $('panel').hidden = true; fn(); const w = $('wipe'); w.style.animationDuration = ''; w.hidden = false; w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); clearTimeout(wipeTo.t); wipeTo.t = setTimeout(() => { w.hidden = true; }, 650); }
  /** Something flies from frame point (sx, sy) into a HUD element, which bumps when it lands. */
  function fly(html, sx, sy, target, land = 'bump') {
    const r = frameRect(target), el = document.createElement('div'); el.className = 'fly'; el.innerHTML = html;
    el.style.left = `calc(var(--u)*${Math.round(sx)}px)`; el.style.top = `calc(var(--u)*${Math.round(sy)}px)`;
    el.style.setProperty('--dx', String(Math.round(r.x - sx))); el.style.setProperty('--dy', String(Math.round(r.y - sy)));
    $('flies').appendChild(el);
    setTimeout(() => { el.remove(); target.classList.remove(land); void target.offsetWidth; target.classList.add(land); }, 620);
  }
  // each found star has its own slot, even when two are found in one step
  let starsFlown = 0;
  const flyStar = (sx, sy) => { const slots = $('stars').querySelectorAll('img'), i = Math.min(2, starsFlown++); fly(`<img class="fst" src="${STAR_SVG}" alt="">`, sx, sy, slots[i], 'land'); };
  /**
   * The result card's text follows its length: the title and the brag line fit the card, a meter's label fits beside
   * its value, NEXT fits the card, and the quiet buttons (equal shares of one row) wrap their words in two lines.
   */
  function layoutCard(panel) {
    const card = panel.querySelector('.card'); if (!card) return;
    const inner = roomIn(card);
    const title = card.querySelector('.title'); if (title) fitText(title, inner, 60, 2);
    const brag = card.querySelector('.brag'); if (brag) fitText(brag, inner, 30, 2);
    fitAll(card, '.mlab', 24, 1, true);
    for (const x of card.querySelectorAll('.mcell .mshort')) fitText(x, roomIn(x.parentElement), 22, 1, 0.82);
    const nx = card.querySelector('.pri .tx'); if (nx) fitText(nx, roomIn(nx.parentElement) - 60, 52);
    fitAll(card, '.brow .tx', 24, 2);
  }
  /** The result card's coins count up from 0. */
  function countUp(el, to) {
    if (!el || to <= 0) return; const t0 = performance.now() + 450, dur = 700;
    // on the way up it passes 9999 and 99.9k, which can be wider than where it ends
    let wide = 0; for (const s of [fmt(to), to >= 1e4 ? '9999' : '', to >= 1e5 ? '99.9k' : '', to >= 1e6 ? '999k' : '']) if (s) { el.textContent = s; wide = Math.max(wide, el.offsetWidth); }
    if (wide) el.style.minWidth = `calc(var(--u)*${(wide / unit()).toFixed(1)}px)`;
    el.textContent = '0';
    const tick = () => { if (!alive || !el.isConnected) return; const k = Math.max(0, Math.min(1, (performance.now() - t0) / dur)); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  /** An arrow at the frame's edge towards each star that is out of view. */
  function placeArrows() {
    const box = $('arrows'), list = [];
    // one thing at a time: no arrows under the level card or a coach step (their labels stand where arrows go)
    if (!demo && W.phase === 'play' && $('lvcard').hidden && (!coachK || coachK === '-')) {
      // the arrows' ring: x 60..660, y from under the status lines (350 at least, 480 at most) down to 770:
      // clear of the top bar, the tip line, the stick and HIT
      const upRoom = 560 - Math.max(350, Math.min(480, laneBottom ? laneBottom + 94 : 0));
      const pts = W.starCells.filter((c) => W.g.get(c.x, c.y, c.z) === W.ids.star).map((c) => [c.x + 0.5, c.y + 0.5, c.z + 0.5]);
      if (!W.chest.open) pts.push([W.chest.x, 0.8, W.chest.z]);
      for (const [x, y, z] of pts) {
        let [sx, sy, behind] = scene.screenOf(x, y, z);
        if (!behind && sx > 30 && sx < 690 && sy > 60 && sy < 1100) continue; // in view: its beacon shows it
        if (behind) { sx = 720 - sx; sy = 1280 - sy; }
        const dx = sx - 360, dy = sy - 560, a = Math.atan2(dy, dx), k = Math.min(300 / Math.abs(Math.cos(a) || 1e-3), (dy < 0 ? upRoom : 210) / Math.abs(Math.sin(a) || 1e-3));
        list.push([Math.round(360 + Math.cos(a) * k), Math.round(560 + Math.sin(a) * k), Math.round(a * 180 / Math.PI + 90)]);
      }
    }
    const key = list.map((l) => l.map((v) => Math.round(v / 6)).join(',')).join(';');
    if (key === arrowKey) return; arrowKey = key;
    // a pool of arrows moved with translate (no new elements, no left/top while the view turns)
    while (box.children.length < list.length) box.insertAdjacentHTML('beforeend', `<div class="arrow"><i></i><img src="${STAR_SVG}" alt=""></div>`);
    [...box.children].forEach((el, i) => { const l = list[i]; el.hidden = !l; if (l) { el.style.translate = `calc(var(--u)*${l[0]}px) calc(var(--u)*${l[1]}px)`; el.style.setProperty('--a', l[2] + 'deg'); } });
  }

  function fit() { const r = rootBox = root.getBoundingClientRect(); wordSize.clear(); const tall = Math.max(1, r.height / r.width * 720 / 1280); OFF = 640 * (tall - 1); root.style.setProperty('--u', String(r.width / 720)); root.style.setProperty('--oy', OFF.toFixed(1)); scene.resize(r.width, r.height, tall); }
  const onResize = () => fit();
  window.addEventListener('resize', onResize); window.addEventListener('orientationchange', onResize);
  const onVis = () => { Sound.suspend(document.hidden); if (document.hidden && dirtySave) persist(); };
  document.addEventListener('visibilitychange', onVis);

  try {
    lib.showGameParameters({ name: 'Block Smash Crew', params: {
      'Hammer size': { key: 'tools.0.r', type: 'slider', min: 0.8, max: 3, step: 0.05 },
      'Bomb size': { key: 'tools.1.r', type: 'slider', min: 1.5, max: 6, step: 0.1 },
      'Hero speed': { key: 'hero.speed', type: 'slider', min: 2, max: 10, step: 0.1 },
      'Smash time (s)': { key: 'fever.dur', type: 'slider', min: 3, max: 20, step: 1 },
      'Coins per level': { key: 'coins.level', type: 'slider', min: 0, max: 5000, step: 50 },
      'Wreck for star 3 (%)': { key: 'stars.wreck2', type: 'slider', min: 0.5, max: 1, step: 0.05 },
      'Robots per wave': { key: 'waves.count', type: 'slider', min: 5, max: 20, step: 1 },
      'Next wave (s)': { key: 'waves.every', type: 'slider', min: 12, max: 60, step: 1 },
    } });
  } catch (e) { /* host without a settings panel */ }

  fit();
  if (mode === 'edit') {
    // a still showcase: the first building and the hero, nothing moves or counts
    newLevel(0, { demo: true }); $('hud').classList.add('edit'); setTip(null);
  } else {
    scene.attract = true;
    newLevel(0, { demo: true });
    let localGain = false;
    const read = (tries) => Promise.resolve().then(() => lib.getUserGameState()).then((r) => {
      if (!alive) return;
      const st = r && r.state;
      if (st && typeof st === 'object') {
        // what was earned before the save arrived is added on top, never lost
        const earned = save.coins, earnedTotal = save.total, blocks = save.blocks, owned = save.owned.slice(), picked = save.lang, learned = { ...save.learned }, mutedLocal = Sound.muted, levelLocal = save.level, levelsLocal = save.levels, best = { ...save.best }, dayLocal = save.day, dailyLocal = save.dailyDone, lvLocal = { ...save.lv }, bestLocal = save.bestBlast;
        const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
        save.coins = Math.max(0, num(st.coins)) + earned; save.total = num(st.total) + earnedTotal; save.blocks = num(st.blocks) + blocks;
        save.level = Math.max(num(st.level), levelLocal); save.levels = num(st.levels) + levelsLocal; save.firstCrashDone = L.firstCrashDoneFromSave(st);
        save.owned = [...new Set(['hammer', 'bomb', ...(Array.isArray(st.owned) ? st.owned : []), ...owned])].filter((id) => cfg.tools.some((t) => t.id === id));
        save.best = { ...(st.best && typeof st.best === 'object' ? st.best : {}) }; for (const [k, v] of Object.entries(best)) save.best[k] = Math.max(num(save.best[k]), v);
        // trophies are kept per building kind (8 entries at most, however many levels are played)
        { const f = {}; for (const [k, v] of Object.entries(save.best)) { const n = Number(k); if (Number.isFinite(n) && n >= 0) f[n % WD.KINDS.length] = Math.max(f[n % WD.KINDS.length] || 0, num(v)); } save.best = f; }
        // every lesson learned on either side stays learned (the coach never comes back for it)
        save.learned = {}; for (const k of LESSONS) save.learned[k] = !!(st.learned && st.learned[k]) || !!learned[k];
        save.day = Math.max(num(st.day), dayLocal); save.teaseDay = Math.max(num(st.teaseDay), num(save.teaseDay)); save.dailyDone = Math.max(num(st.dailyDone), dailyLocal); save.bestBlast = Math.max(num(st.bestBlast), bestLocal);
        save.lv = { ...(st.lv && typeof st.lv === 'object' ? st.lv : {}) }; for (const [k, v] of Object.entries(lvLocal)) save.lv[k] = Math.max(num(save.lv[k]) || 1, v);
        // a save from the 5-level shop keeps its levels; only known tools, whole levels inside 1..max (bounded)
        { const f = {}; for (const t of cfg.tools) if (save.lv[t.id] != null) f[t.id] = L.clampLv(cfg, num(save.lv[t.id])); save.lv = f; }
        // lessons learned on another day: the coach on screen goes quietly (no thumbs-up for them)
        // the saved missions come back; what was done before the save arrived counts on top
        { const loc = save.missions; save.missions = L.missionsFill(cfg, st.missions || loc, save.owned); if (st.missions) for (const a of loc.on) { const d = L.missionOf(cfg, a.id); if (a.have > 0) missionGain({ kind: d.kind, n: a.have, tool: d.tool }); } renderMission(); }
        coachK = '-'; showCoach(null);
        save.lang = picked || (LANGS.includes(st.lang) ? st.lang : null);
        if (save.lang) { lang = save.lang; setDir(); signLang(); }
        renderMission();
        save.muted = muteTouched ? mutedLocal : !!st.muted; Sound.setMuted(save.muted); syncMute();
        if (W) { for (const id of save.owned) if (!W.owned.includes(id)) W.owned.push(id); for (const t of W.cfg.tools) Object.assign(t, L.toolAt(cfg, cfg.tools.find((x) => x.id === t.id), save.lv[t.id] || 1)); } // the saved upgrades apply to the level already running
        localGain = earnedTotal > 0 || levelsLocal > 0 || blocks > 0;
      }
      saveLoaded = true;
      if (demo && !touched && save.level !== W.n) newLevel(save.level, { demo: true }); // the attract mode shows the player's next building
      if (demo && queuedStart) firstTouch();
      renderTools(); renderTop(); if (tipKey) setTip(tipKey);
      // settings left open while the save came: the panel in the save's language
      if (!$('settings').hidden) openSettings();
      if (localGain) persist(); // only what was earned before the save came needs writing (never during the attract mode)
    }).catch(() => { if (alive) setTimeout(() => read(tries + 1), Math.min(10000, 1500 * (tries + 1))); /* keep trying; never write blind */ });
    read(0);
  }
  scene.compile();
  // measure again with the real font (its stylesheets come without blocking the first paint: also whenever a face arrives later)
  const onFonts = () => { if (!alive) return; wordSize.clear(); if (tipKey) setTip(tipKey); scene.redrawSigns(); hitLabel = ''; shown.tnL = ''; renderTools(); };
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(onFonts); if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', onFonts); }
  renderTop(); renderTools();
  // a touch during the opening (before the game could listen) starts the game now
  if (window.__boot && window.__boot.touch) { window.__boot.touch = false; if (demo && mode === 'play') { Sound.unlock(cfg); firstTouch(); } }
  // the opening's backdrop (index.html) goes at a cut with the first drawn frame
  raf = requestAnimationFrame((t) => { last = t; frame(t); if (window.__load) window.__load.done(); });

  return {
    destroy() {
      alive = false; cancelAnimationFrame(raf); Sound.stop();
      if (dirtySave) persist();
      root.removeEventListener('pointerdown', tapDown, true); window.removeEventListener('pointerup', tapUp, true); window.removeEventListener('pointercancel', tapUp, true);
      root.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onCancel);
      root.removeEventListener('contextmenu', noMenu); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('blur', onBlur); root.removeEventListener('wheel', onWheel); document.removeEventListener('pointerlockchange', onLock); document.removeEventListener('pointerlockerror', onLockError); try { if (document.pointerLockElement === cv) document.exitPointerLock(); } catch (er) { /* fine */ }
      window.removeEventListener('resize', onResize); window.removeEventListener('orientationchange', onResize); document.removeEventListener('visibilitychange', onVis);
      if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener('loadingdone', onFonts);
      scene.dispose(); root.innerHTML = '';
    },
    // dev:start
    debug: {
      get W() { return W; }, get demo() { return demo; }, get save() { return save; }, get saveLoaded() { return saveLoaded; }, get lang() { return lang; }, get sel() { return sel; }, get resultsOpen() { return resultsOpen; }, get flow() { return { playT, chainT, n: chain.n, coins: chain.coins, smashed: chain.smashed }; }, cardDue() { chain.n = Math.max(chain.n, cfg.flow.cardEvery - 1); playT = Math.max(playT, cfg.flow.cardAfterSec); }, setPlayT(v) { playT = v; },
      fitText, scene, T, Sound, WD, newLevel, results, nextLevel, pickTool, onEvent, pop, banner, popIcon, starPop, waveBanner, setTip, words: WORDS, coachHold(k) { coachHeld = k; }, setLang(l) { lang = l; setDir(); signLang(); renderTools(); renderTop(); if (tipKey) setTip(tipKey); relabel(); renderMission(); }, chipShow, renderMission, missionGain, get lastMission() { return lastMission; }, missionSet(list) { save.missions = L.missionsFill(cfg, { on: list, next: save.missions.next, done: save.missions.done }, save.owned); renderMission(); }, celebrate, get lastCelebration() { return lastCelebration; }, canBuy: () => L.canBuy(cfg, save.owned, save.lv, save.coins),
      /** Client position of a frame point, for tests that touch like a finger. */
      client(x, y) { const r = root.getBoundingClientRect(); return [r.left + x / 720 * r.width, r.top + (y + OFF) / 720 * r.width]; },
      get hitState() { return hitState; }, get stopT() { return stopT; }, get quality() { return { ...qs8, base: scene.dprBase }; },
      get cfg() { return cfg; }, get textures() { return scene.renderer.info.memory.textures; }, get geometries() { return scene.renderer.info.memory.geometries; },
    },
    // dev:end
  };
}

const HTML = `
<canvas id="cv"></canvas>
<div id="hud" class="hud">
  <div class="top">
    <div id="coins" class="pill coins gloss"><i class="coin"></i><b>0</b><span id="dot" class="dot" hidden>!</span></div>
    <div class="mid"><div id="stars" class="pill stars gloss"></div><div id="bar" class="bar"></div><button id="nextpill" class="nextpill out" hidden></button></div>
    <button id="gear" class="btn ibtn" aria-label="settings">${UI.icon('gear')}<span id="gearL" class="glab out"></span></button>
  </div>
  <div id="fever" class="fever" hidden></div>
  <div id="stickHome" class="stick home"><i></i></div>
  <button id="hit" class="hitbtn gloss" aria-label="hit"><span class="hic">${UI.icon('burst')}</span><span class="hl out"></span></button>
  <div id="keys" class="keys out"><span>WASD</span>${UI.icon('mouse')}<span>1-6</span></div>
  <div id="tools" class="tools"></div>
  <div id="coach" class="coach" hidden><i class="cring"></i><div class="clabel"></div><div class="chand">${UI.icon('hand')}</div></div>
  <div id="lane" class="lane"><div id="ftime" class="ftime pill gloss" hidden>${UI.icon('timer')}<b></b></div><div id="tip" class="tip out" hidden></div><div id="wavebn" class="wavebn out" hidden></div><div id="lvcard" class="lvcard" hidden></div><div id="mchip" class="mchip" hidden></div></div>
  <div id="fmid" class="fmid">
  <div id="arrows"></div>
  <div id="tutorialLabel" class="tutorial-label" hidden></div>
  <div id="cross" class="cross"></div>
  <div id="stick" class="stick" hidden><i></i></div>
  <div id="pops" class="pops"></div>
  <div id="confetti" class="confetti" hidden></div>
  <div id="flies" class="flies"></div>
  <div id="hand" class="hand" hidden>${UI.icon('hand')}</div>
  <div id="crashShare" class="crash-share" hidden><div class="cs-copy"><b class="cs-percent" id="crashWreck"></b><div class="cs-stars" id="crashStars"></div></div><button id="crashShareBtn" type="button"></button></div>
  </div>
  <div id="cta" class="cta"></div>
  <div id="panel" class="panel" hidden></div>
  <div id="shop" class="panel" hidden></div>
  <div id="settings" class="panel" hidden></div>
  <div id="wipe" class="wipe" hidden></div>
</div>`;

window.run = run;

// dev:start
// Outside Astrocade (?local): stand in for the host, read the config file and start.
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('local') && !window.lib) {
  const none = async () => ({});
  const store = { state: window.__preset || null };
  window.lib = { showGameParameters() {}, log() {}, getUserGameState: async () => { if (window.__saveDelay) await new Promise((r) => setTimeout(r, window.__saveDelay)); return window.__saveFails ? Promise.reject(new Error('offline')) : { state: store.state }; },
    saveUserGameState: async (s) => { store.state = s; (window.__writes = window.__writes || []).push(s); }, addPlayerScoreToLeaderboard: none, getTopNEntriesFromLeaderboard: none,
    shouldUseTouchControls: () => matchMedia('(pointer: coarse)').matches, ...(window.__share ? { share: async (o) => { (window.__shared = window.__shared || []).push(o); } } : {}), haptics: { play() {}, start() {}, stop() {} }, getAsset: () => undefined };
  Promise.all([fetch('./game_config.json').then((r) => r.json()), fetch('./asset_map.json').then((r) => r.json()).catch(() => ({}))]).then(([c, assets]) => {
    window.lib.getAsset = (id) => (window.__noAssets ? undefined : assets[id]);
    window.gameConfig = c; run(new URLSearchParams(location.search).get('mode') || 'play');
  });
}
// dev:end
