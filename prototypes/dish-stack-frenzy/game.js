// Wobbly Dish Tower 3D: Kitchen. App shell: renderer, fixed-step loop, HUD-aware camera framing, touch/mouse/keyboard
// input (tap to stack, swipe up or tap the cabinet / SHELF IT! to deliver), dish animation, cinematic beats, HUD,
// spotlight tutorial, modals (Kitchens, Upgrades, Sets, Rank, Vault), save, weekly leaderboard and share.

import './dsf-boot.js';
import { DEFAULT_CFG, DISHES, KITCHENS, LANGS, MAX_LEVEL, SETS, UPGRADES, BOUNTIES, gpuName, mergeCfg, pickTier } from './dsf-config.js';
import {
  LOWER, SLOTS, createShift, deliver, dishesLeft, dropStack, makeRng, stackHeight, stackValue, startFever, stepShift,
  tapSlot, wobbleLevel, loadStars
} from './dsf-logic.js';
import {
  buyOrEquipSet, buyUpgrade, bumpDaily, claimVault, createState, ensureDaily, nextKitchen, playerMods, rollWeek, setKitchen,
  tickFrenzy, unlockKitchen, unlockVault, upgradeCost, vaultReward, vaultStatus
} from './dsf-progress.js';
import { LANG_LABEL, T, detectLang, getLang, isRTL, setLang } from './dsf-strings.js';
import { SaveBridge } from './dsf-save.js';
import { SoundEngine } from './dsf-audio.js';
import { DishField, Kitchen, LAYOUT, PROF, STACK_DY, TEX, restPos } from './dsf-world.js';
/** Outer radius of each dish type (world units), for a tap fallback no larger than the dish itself. */
const DISH_R = Object.fromEntries(Object.entries(PROF).map(([k, P]) => [k, Math.max(...P.map((p) => p[0]))]));
import { VFX } from './dsf-vfx.js';
import { JuiceDirector, easeOutCubic } from './fx-juice.js';

const DT = 1 / 60;
const NF = new Intl.NumberFormat('en-US'), fmt = (n) => NF.format(Math.round(n));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = (k) => 1 - (1 - k) ** 3;
const ICON = {
  down: '<path d="M6 9l6 6 6-6" fill="none" stroke="#c4572a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  coin: '<circle cx="12" cy="12" r="9" fill="#ffc83d" stroke="#fff0b0" stroke-width="2"/><circle cx="12" cy="12" r="5.8" fill="#f3b21f" stroke="#b77a06" stroke-width="1.4"/><path d="M12 8.4l1.05 2.15 2.35.35-1.7 1.65.4 2.35-2.1-1.1-2.1 1.1.4-2.35-1.7-1.65 2.35-.35z" fill="#fff6d0"/>',
  plate: '<circle cx="12" cy="12" r="9" fill="#fff4e3" stroke="#e86352" stroke-width="2.4"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#e8c9a8" stroke-width="1.5"/>',
  home: '<path d="M3 11l9-7 9 7v9H3z" fill="#f2a33a"/><rect x="9" y="13" width="6" height="7" fill="#fff4e3"/>',
  trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0z" fill="#ffc83d"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" stroke="#ffc83d" stroke-width="2" fill="none"/><path d="M10 14h4l1 4H9z" fill="#ffe08a"/><rect x="7" y="18" width="10" height="3" rx="1" fill="#ffc83d"/>',
  spark: '<path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6z" fill="#ffd04a"/>',
  up: '<path d="M12 3l8 9h-5v9H9v-9H4z" fill="#7fe0c4"/>',
  vault: '<rect x="3" y="5" width="18" height="15" rx="3" fill="#c9d3da"/><circle cx="12" cy="12.5" r="4" fill="none" stroke="#5d666e" stroke-width="2"/><path d="M12 9v2" stroke="#5d666e" stroke-width="2"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2s.5-2 2-2H18a3 3 0 0 0 3-3c0-6-4-11-9-11z" fill="#f6dcbc"/><circle cx="8" cy="10" r="1.6" fill="#e86352"/><circle cx="12" cy="7" r="1.6" fill="#3ab09e"/><circle cx="16" cy="10" r="1.6" fill="#3d8ce0"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="#f6dcbc"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" stroke="#f6dcbc" stroke-width="2" fill="none"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="#b9a48c"/><path d="M16 9l5 6M21 9l-5 6" stroke="#ff6b57" stroke-width="2.2"/>',
  menu: '<ellipse cx="12" cy="6.5" rx="8" ry="2.6" fill="#fff4e3" stroke="#f2a33a" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="8" ry="2.6" fill="#fff4e3" stroke="#3ab09e" stroke-width="1.6"/><ellipse cx="12" cy="17.5" rx="8" ry="2.6" fill="#fff4e3" stroke="#3d8ce0" stroke-width="1.6"/>',
  globe: '<circle cx="12" cy="12" r="9" fill="none" stroke="#f6dcbc" stroke-width="2"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" stroke="#f6dcbc" stroke-width="1.6" fill="none"/>',
  shelf: '<path d="M12 3l7 7h-4v6H9v-6H5z" fill="#fff"/><rect x="5" y="18" width="14" height="3" rx="1" fill="#fff"/>',
  back: '<path d="M10 5L3 12l7 7v-4h5a4 4 0 0 0 0-8h-5z" fill="#fff"/>',
  tray: '<rect x="3" y="8" width="18" height="8" rx="2" fill="none" stroke="#fff" stroke-width="2"/><path d="M8 12h8" stroke="#fff" stroke-width="2"/>',
  alert: '<path d="M12 3l10 17H2z" fill="#fff3c4"/><path d="M12 9v5" stroke="#c44236" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="17" r="1.5" fill="#c44236"/>',
  info: '<circle cx="12" cy="12" r="10" fill="#fff3c4"/><path d="M12 11v6" stroke="#c4572a" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="7.5" r="1.6" fill="#c4572a"/>',
  hand: '<path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11V4.5a1.5 1.5 0 0 1 3 0V11V5.5a1.5 1.5 0 0 1 3 0V12V8.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7l-2.6-4a1.6 1.6 0 0 1 2.6-1.8z" fill="#ffd9b0" stroke="#c4572a" stroke-width="1.3"/>',
  gem: '<path d="M6 3h12l4 6-10 12L2 9z" fill="#9fe3ff"/><path d="M2 9h20M9 3l3 6 3-6M12 9v12" stroke="#3d8ce0" stroke-width="1.3" fill="none"/>',
  magnet: '<path d="M5 3h5v9a2 2 0 0 0 4 0V3h5v9a7 7 0 0 1-14 0z" fill="#e86352"/><rect x="5" y="3" width="5" height="4" fill="#e9eef2"/><rect x="14" y="3" width="5" height="4" fill="#e9eef2"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2.5" fill="#b9a48c"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke="#8a7660" stroke-width="2.4" fill="none"/><circle cx="12" cy="15.5" r="1.6" fill="#6b5845"/>',
  share: '<circle cx="6" cy="12" r="3" fill="#fff"/><circle cx="18" cy="6" r="3" fill="#fff"/><circle cx="18" cy="18" r="3" fill="#fff"/><path d="M8.5 10.5l7-3.5M8.5 13.5l7 3.5" stroke="#fff" stroke-width="2"/>'
};
const HAND = '<svg class="hand-svg" viewBox="0 0 32 32" aria-hidden="true"><path d="M12 3.5a2.5 2.5 0 0 1 5 0V14l1-.2a2.3 2.3 0 0 1 2.7 1.5l.3-.1a2.3 2.3 0 0 1 2.8 1.6 2.3 2.3 0 0 1 3 2.1V22a8 8 0 0 1-8 8h-2.5a7 7 0 0 1-5.6-2.8L5.3 21a2.4 2.4 0 0 1 3.6-3.1L12 20.5z" fill="#fff" stroke="#3b2a1e" stroke-width="1.8" stroke-linejoin="round"/><path d="M17 14v5M20.7 15.2V19M23.5 16.8V19.5" stroke="#d8c2a4" stroke-width="1.3" stroke-linecap="round"/></svg>';
const UP_ICON = { steady: 'hand', trips: 'plate', fever: 'spark', polish: 'gem', magnet: 'magnet' };
const svg = (k) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
/** Text colour on a fill: white while it keeps >= 3:1, dark ink on fills too light for it (amber, gold, sky). */
const inkOn = (hex) => { const c = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); const L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return 1.05 / (L + 0.05) >= 3 ? '#fff' : '#3b2a1e'; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * Menu-button tap that works in every finger mode: fires on a matching pointerup inside the button (held fingers get no
 * click), or on click (mouse, keyboard, and the lost-lift shim when no lift ever comes); the second of the pair is
 * dropped. Returns an unbind function.
 */
let pressSeq = 0, firedSeq = -1, keySeq = -1, panelGuardAt = -1e9;
// One action per press: every pointerdown or key press starts a new press, and only the first tap handler of a press
// fires. A long press (the lost-lift shim's click at 450 ms, then the real lift or click) and a button re-rendered under
// the finger (a buy row) would otherwise fire twice. Registered after the shim, so its click for the previous press
// still counts for that press.
addEventListener('pointerdown', () => { pressSeq++; }, true);
addEventListener('keydown', () => { pressSeq++; keySeq = pressSeq; }, true);
let PANEL_GUARD_MS = 300;
/** Call when a panel or card appears by itself: presses that start in the next 0.3 s press nothing on it. */
function armPanelGuard() { panelGuardAt = performance.now(); }
/** A button fires only for a press that started on it: its own pointerdown (not inside the panel guard) and its lift
 * or click in the same press. The browser's click after a touch lands on whatever is under the finger at the lift, so
 * a sheet or card that appears mid-tap would otherwise take a press the player meant for the game. Keyboard clicks
 * (Enter/Space) pass on their own key press. */
function onTap(el, fn) {
  let down = null, downSeq = -1;
  const fire = (e) => {
    down = null;
    const own = downSeq === pressSeq || (keySeq === pressSeq && e && e.type === 'click' && !e.detail);
    if (!own || firedSeq === pressSeq) return;
    firedSeq = pressSeq; fn(e); // no time window: fast taps on different presses all count
  };
  const pd = (e) => { if (performance.now() - panelGuardAt < PANEL_GUARD_MS) { down = null; downSeq = -1; return; } down = e.pointerId; downSeq = pressSeq; };
  const pu = (e) => {
    if (down === null || e.pointerId !== down) return; down = null;
    const r = el.getBoundingClientRect();
    if (e.clientX >= r.left - 12 && e.clientX <= r.right + 12 && e.clientY >= r.top - 12 && e.clientY <= r.bottom + 12) fire(e);
  };
  const pc = () => { down = null; };
  el.addEventListener('pointerdown', pd); el.addEventListener('pointerup', pu); el.addEventListener('pointercancel', pc); el.addEventListener('click', fire);
  return () => { el.removeEventListener('pointerdown', pd); el.removeEventListener('pointerup', pu); el.removeEventListener('pointercancel', pc); el.removeEventListener('click', fire); };
}


class DishStackApp {
  constructor(root, cfg, mode) {
    const T3 = window.THREE;
    this.root = root; this.cfg = cfg; this.edit = mode === 'edit'; this.destroyed = false;
    this.offs = []; this.time = 0; this.acc = 0; this.frame = 0; this.hitStop = 0; this.slow = 1;
    this.juice = new JuiceDirector({ maxTranslate: 0.05, maxRoll: 0.01 }); this.cnt = {}; this.toastOut = 0;
    this.views = new Array(SLOTS).fill(null); this.stackViews = []; this.fly = []; this.piles = [];
    this.gesture = null; this.modal = null; this.wrapOpen = false; this.toastQ = []; this.toastT = 0; this.bannerT = 0; this.comboT = 0;
    this.beatQ = []; this.beat = null; this.beatCool = 0; this.shiftNo = 0; this.sessionClears = 0; this.transT = 0; this.wrapT = 0;
    this.ev = {}; this.txt = new Map(); this.rank = null; this.lb = null; this.ftue = 0; this.ftueHint = false; this.pulseCab = -1; this.pulseT = 0;
    this.weekT = 0; this.fpsT = 0; this.fpsN = 0; this.lowT = 0; this.qStep = 0; this.saveT = 0;
    this.gen = 0; this.ctxLost = false; this.editYaw = 0; this.editPitch = 0; this.editDrag = null;
    this.rnd = makeRng((Date.now() ^ 0x5bd1e995) >>> 0);

    this.s = createState(); this.bridge = new SaveBridge();
    setLang(detectLang());
    ensureDaily(this.s, Date.now()); rollWeek(this.s, Date.now());
    this.mods = playerMods(this.s, cfg);

    const coarse = typeof lib !== 'undefined' && typeof lib.shouldUseTouchControls === 'function' ? !!lib.shouldUseTouchControls() : typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    this.canvas = root.querySelector('#cv');
    // Phones draw without MSAA (their pixel ratio smooths the edges and a low-end GPU cannot spare the resolve);
    // desktops under DPR 1.75 keep it. Chosen with the context, before the tier is known.
    const aa = !coarse && (window.devicePixelRatio || 1) < 1.75;
    const r = this.renderer = new T3.WebGLRenderer({ canvas: this.canvas, antialias: aa, powerPreference: 'high-performance' });
    // One fixed look from the first frame to the last: the tier is picked once at boot from the GPU name (read from the
    // renderer's own context: no second WebGL context, no boot cost), cores and memory, and the pixel ratio is capped
    // cleanly here (low 1.0-1.25, med 1.5, high 2). It never rises mid-play; the only change is one emergency step
    // down (perf) on a phone that still runs under 28 FPS after 4 s of play.
    let forced = '';
    // dev:start
    forced = window.__forceTier || ''; // tests boot a chosen tier
    // dev:end
    const tier = pickTier({ gpu: (this.gpu = gpuName(r.getContext())), coarse, cores, mem, forced }, cfg.quality);
    this.quality = tier.quality; this.dprCap = tier.dprCap; this.ultra = tier.ultra; this.emergency = false; this.slowN = 0;
    this.qTop = this.quality === 'low' ? 2 : this.quality === 'med' ? 1 : 0; this.highT = 0;
    this.qStep = this.qTop;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    root.classList.toggle('lite', this.qStep >= 2);
    TEX.aniso = this.qStep >= 2 ? 1 : cfg.quality.aniso; // before the kitchen paints its textures
    r.outputColorSpace = T3.SRGBColorSpace;
    r.toneMapping = T3.NeutralToneMapping !== undefined ? T3.NeutralToneMapping : T3.ACESFilmicToneMapping;
    r.toneMappingExposure = cfg.quality.exposure;
    this.bindContextEvents();
    // Low tier: no shadow map (no second scene pass, no shadow lookups per pixel: about a third of a low-end GPU's
    // frame here, and the kitchen's soft shadows barely show at phone size). Chosen at boot, never switched.
    r.shadowMap.enabled = this.quality !== 'low'; r.shadowMap.type = T3.PCFShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    this.shadowEvery = this.quality === 'med' ? cfg.quality.medShadowEvery : 1; // phones refresh the 512 map every 2nd frame
    this.scene = new T3.Scene(); this.scene.background = new T3.Color('#C4B295');
    this.camera = new T3.PerspectiveCamera(cfg.camera.fov, 1, 1, 40); this.ray = new T3.Raycaster(); this.ndc = new T3.Vector2();
    this.hemi = new T3.HemisphereLight('#FFF5E4', '#B8A898', 0.95 * 2.2);
    const sun = this.sun = new T3.DirectionalLight('#FFF3DC', 1.15 * 2.4); sun.position.set(-5, 11, 6); sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 2, far: 30 });
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
    this.fill = new T3.DirectionalLight('#C9E4F5', 0.35 * 2.4); this.fill.position.set(6, 5, 8);
    this.scene.add(this.hemi, sun, sun.target, this.fill);

    this.kitchen = new Kitchen(this.scene, this.s.activeKitchen, this.quality);
    this.dishes = new DishField(this.scene, this.s.equippedSet, this.quality);
    this.vfx = new VFX(this.scene); this.vfx.lite = this.quality === 'low';
    this.audio = new SoundEngine();
    this.v3 = new T3.Vector3(); this.p3 = { x: 0, y: 0, z: 0 };
    this.camBase = new T3.Vector3(); this.camLook = new T3.Vector3(...cfg.camera.look); this.camOff = new T3.Vector3(); this.dir = new T3.Vector3();

    this.buildHud();
    this.resize();
    // labels fitted before their web font arrived (Hindi, Bengali, Arabic) are fitted again once it has
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.refit());
    // the font stylesheets load without blocking the first picture, so a face can also arrive after fonts.ready
    if (document.fonts && document.fonts.addEventListener) this.on(document.fonts, 'loadingdone', () => this.refit());
    this.newShift(true);
    this.on(window, 'resize', () => this.resize());
    // the app's web view can change the game's size (system bars, a card growing to full screen) without a window
    // resize event: a canvas buffer left at the old size is stretched, which reads as a sudden blur. Watch the box itself.
    if (typeof ResizeObserver === 'function') { this.ro = new ResizeObserver(() => { if (this.root.clientWidth !== this.W || this.root.clientHeight !== this.H) this.resize(); }); this.ro.observe(this.root); }
    // hidden page, lost focus or page hide: music and a running rumble stop; focus on a visible page brings music back
    const away = () => { this.away = true; this.audio.setHidden(true); this.rumble(false); };
    this.on(document, 'visibilitychange', () => { if (document.hidden) { away(); if (!this.edit) this.bridge.flush(this.s); } else { this.away = false; this.audio.setHidden(false); } });
    this.on(window, 'blur', away); this.on(window, 'pagehide', away);
    this.on(window, 'focus', () => { if (!document.hidden) { this.away = false; this.audio.setHidden(false); } });
    if (!this.edit) {
      this.bindInput();
      this.bridge.loadInto(() => this.s, (m) => this.adoptSave(m));
    } else {
      this.hud.classList.add('edit');
      this.bindEditInput();
    }
    window.__started = true;
    try { if (typeof lib !== 'undefined' && lib.log) lib.log('ready: ' + (this.edit ? 'edit' : 'play') + ', ' + this.quality); } catch (e) { /* optional */ }
    this.last = performance.now();
    this.setLambert(this.qStep >= 2); this.setAniso(); this.prewarm(); this.present();
    const sp = document.getElementById('splash'); if (sp) sp.remove(); // the static splash painted before any script ran
    try { if (window.__load && window.__load.done) window.__load.done(); } catch (e) { /* load probe */ }
    if (!this.edit) this.audio.loadBgm(); // the music downloads after the first picture: no boot cost
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); this.offs.push(() => t.removeEventListener(ev, fn, opt)); }

  /** Handles mobile WebGL context loss/restore cleanly without leaving a black screen. */
  bindContextEvents() {
    this.on(this.canvas, 'webglcontextlost', (ev) => {
      if (this.destroyed) return;
      ev.preventDefault();
      this.ctxLost = true;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.rumble(false);
      this.audio.setHidden(true);
      if (!document.getElementById('ctx-lost')) {
        const el = document.createElement('div');
        el.id = 'ctx-lost';
        el.innerHTML = '<button aria-label="reload">&#8635;</button><div style="font-size:15px">3D paused — tap to reload</div>';
        el.querySelector('button').addEventListener('click', () => { el.remove(); if (window.__retry) window.__retry(); });
        this.root.appendChild(el);
      }
    });
    this.on(this.canvas, 'webglcontextrestored', () => {
      if (this.destroyed) return;
      this.ctxLost = false;
      const el = document.getElementById('ctx-lost');
      if (el) el.remove();
      this.resize();
      if (!this.away) this.audio.setHidden(false);
      this.last = performance.now();
      if (!this.raf) this.raf = requestAnimationFrame((t) => this.loop(t));
    });
  }

  /** Edit-mode camera drag: lets the creator inspect the kitchen while gameplay/scoring stay disabled. */
  bindEditInput() {
    const root = this.root;
    this.on(root, 'pointerdown', (e) => { this.editDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    this.on(root, 'pointermove', (e) => {
      const d = this.editDrag; if (!d || e.pointerId !== d.id) return;
      this.editYaw = clamp(this.editYaw + (e.clientX - d.x) * 0.004, -0.5, 0.5);
      this.editPitch = clamp(this.editPitch + (e.clientY - d.y) * 0.003, -0.35, 0.35);
      d.x = e.clientX; d.y = e.clientY;
    });
    const end = (e) => { if (this.editDrag && e.pointerId === this.editDrag.id) this.editDrag = null; };
    this.on(root, 'pointerup', end); this.on(root, 'pointercancel', end);
  }

  // ---------- save ----------
  adoptSave(m) {
    const prevK = this.s.activeKitchen, prevSet = this.s.equippedSet;
    this.s = m; ensureDaily(this.s, Date.now()); rollWeek(this.s, Date.now());
    if (m.lang) setLang(m.lang);
    this.audio.setMuted(m.muted);
    this.mods = playerMods(this.s, this.cfg);
    if (this.s.equippedSet !== prevSet) this.dishes.setSet(this.s.equippedSet);
    if (this.s.ftueDone) this.endFtue(false);
    if (this.s.activeKitchen !== prevK) this.switchKitchen(this.s.activeKitchen, false);
    else if (this.shift && this.shift.delivered === 0 && !this.shift.stack.length) { this.shiftNo = 0; this.newShift(true); }
    this.applyLang();
    if (m.weeklyScore > 0) this.bridge.getLeaderboard(1, (r) => { this.rank = r; }).catch(() => {});
  }
  save() { if (!this.edit) this.bridge.scheduleSave(this.s); }

  // ---------- shifts and dish views ----------
  newShift(first) {
    this.gen++;
    this.shiftNo++;
    const firstEver = first && !this.s.ftueDone && this.s.activeKitchen === 1;
    const charge = this.shift ? (this.shift.fever.on ? 0 : this.shift.fever.charge) : 0;
    if (this.shift && this.shift.fever.on) { this.audio.setFever(false); this.root.classList.remove('dsf-fever'); }
    this.shift = createShift({ kitchen: this.s.activeKitchen, no: this.shiftNo, first: firstEver, mods: this.mods, rnd: this.rnd, cfg: this.cfg, feverCharge: charge });
    for (const v of this.views) if (v) this.dishes.release(v);
    for (const v of this.stackViews) this.dishes.release(v);
    this.views.fill(null); this.stackViews.length = 0;
    this.kitchen.trayTarget = 0;
    this.shift.slots.forEach((d, i) => { if (d) this.spawnSlot(i, d, 0.04 * i); });
    if (this.shift.rush) this.toast(T('masterRush'), 'warm');
    else if (this.shift.slots.some((d) => d && d.golden)) this.toast(T('goldenDish'), 'gold');
    this.pickLoadGoal();
    this.wrapOpen = false; this.renderWrap();
    this.pumpSheets(); // peak-moment and unlock sheets open at the load break, never under a tapping thumb
    if (this.ftue === 0 && !this.s.ftueDone && !this.edit && firstEver) this.setFtue(1);
  }
  spawnSlot(i, d, delay) {
    const v = this.dishes.add(d.type, d.golden);
    v.slot = i; v.s = 0; v.pop = -delay; v.anim = null;
    this.views[i] = v; this.placeSlot(v, i, true);
  }
  placeSlot(v, i, snap) {
    restPos(v.type, i, this.kitchen.trayK, this.p3);
    const tilt = this.dishes.rackTilt(v.type);
    v.tx = this.p3.x; v.ty = this.p3.y; v.tz = this.p3.z; v.trx = tilt; v.trz = 0;
    if (snap) { v.x = v.tx; v.y = v.ty; v.z = v.tz; v.rx = v.trx; v.rz = 0; }
  }
  stackBase() { const L = LAYOUT; return { x: L.stack.x, y: L.islandTop + 0.214, z: L.stack.z }; }
  /** Height of stack dish k (sum of the dishes below it). */
  stackH(k) { let h = 0; for (let i = 0; i < k; i++) h += STACK_DY[this.stackViews[i].type]; return h; }

  arc(v, to, dur, h, onLand) { v.anim = { fx: v.x, fy: v.y, fz: v.z, frx: v.rx, to, t: 0, dur, h, onLand }; }

  // ---------- actions ----------
  tapDish(i) {
    const sh = this.shift, before = sh.stack.length;
    const r = tapSlot(sh, i, this.mods, this.rnd, this.cfg);
    if (r.kind === 'tray') { this.setTray(true); return r; }
    if (r.kind === 'mismatch') { this.hintCab(sh.stackType, T('need', { t: T(sh.stackType) })); this.audio.mismatch(); this.haptic('warning'); return r; }
    if (r.kind === 'full') { this.toast(T('full')); this.audio.mismatch(); return r; }
    if (r.kind !== 'add') return r;
    this.audio.unlock();
    const gen = this.gen;
    r.moved.forEach((si, k) => {
      const v = this.views[si]; this.views[si] = null;
      if (!v) return;
      const n = before + k + 1;
      this.stackViews.push(v);
      v.squash = 0;
      this.vfx.ringAt(v.x, v.y + 0.02, v.z, 0.9, '#fff1c4', 0.35);
      v.sy = 0.86;
      setTimeout(() => { if (!this.destroyed && this.gen === gen) this.audio.clink(n); }, k * 60);
      this.arc(v, 'stack', 0.18 + k * 0.05, 0.9, () => {
        const b = this.stackBase(), y = b.y + this.stackH(this.stackViews.indexOf(v));
        this.vfx.bubbles(b.x, y + 0.1, b.z, 6, 0.6);
        this.vfx.glintAt(b.x + 0.3, y + 0.1, b.z + 0.3, 0.5);
        v.land = 0.18;
      });
    });
    this.audio.pop(); this.haptic('tap');
    if (r.spill) this.onSpill(r.spill);
    if (this.ftue === 1 && sh.stack.length >= 2) this.setFtue(2);
    this.save();
    return r;
  }

  shelfIt(fromCab = -1) {
    const sh = this.shift;
    if (sh.phase !== 'play') return false;
    if (!sh.stack.length) { if (fromCab >= 0) this.toast(T('tapDish')); return false; }
    const ci = sh.types.indexOf(sh.stackType);
    if (fromCab >= 0 && fromCab !== ci) { this.hintCab(sh.stackType, T('need', { t: T(sh.stackType) })); this.audio.mismatch(); this.haptic('warning'); return false; }
    const n = sh.stack.length, wasFever = sh.fever.on;
    const res = deliver(sh, this.mods, this.rnd, this.cfg);
    if (!res) return false;
    this.audio.unlock(); this.audio.whoosh(); this.audio.latch(n); this.haptic('success');
    const cab = this.kitchen.cabinetRect(ci), views = this.stackViews.splice(0);
    this.kitchen.setDoor(ci, 1);
    const pile = this.piles[ci] || (this.piles[ci] = []), gen = this.gen;
    views.forEach((v, k) => {
      const slot = pile.length; pile.push(v);
      const target = this.pilePos(ci, slot, v.type);
      v.anim = null;
      setTimeout(() => {
        if (this.destroyed || this.gen !== gen) return;
        this.arc(v, target, 0.34 + k * 0.03, 1.6, () => {
          if (this.destroyed || this.gen !== gen) return;
          if (k === views.length - 1) {
            this.kitchen.setDoor(ci, 0.06);
            this.vfx.confetti(cab.cx, 3.1, cab.z + 0.3, n >= 6 ? 22 : 14, ['#ffd04a', '#ffffff', DISHES[res.type].col, '#ff9fb3']);
            this.vfx.glintAt(cab.cx, 3.2, cab.z + 0.3, 1.6, '#ffe7a8', 0.5);
            this.vfx.ringAt(cab.cx, cab.y0 + 0.05, cab.z + 0.25, 1.6, '#ffd04a', 0.5);
            this.trimPile(ci);
          }
        });
      }, k * 30);
      if (k % 2 === 0) this.vfx.puffAt(v.x, v.y, v.z, { col: '#fff6e0', a: 0.35, life: 0.5, s0: 0.2, s1: 0.6, vy: 0.2 });
      for (let j = 1; j <= 3; j++) setTimeout(() => { if (!this.destroyed && this.gen === gen) this.vfx.glintAt(v.x, v.y + 0.1, v.z, 0.35 + 0.1 * j, '#fff4d6', 0.4); }, k * 30 + j * 90); // sparkle trail along the arc
    });
    // score, coins, weekly, stats
    this.s.coins += res.coins; this.s.weeklyScore += res.points; this.s.bestCombo = Math.max(this.s.bestCombo, res.points);
    const newBest = res.n > this.s.bestStack; if (newBest) { this.s.bestStack = res.n; sh.newRec = true; } sh.bestN = Math.max(sh.bestN || 0, res.n);
    this.flyCoins(Math.min(12, 5 + Math.floor(res.coins / 20)));
    this.combo(res, wasFever);
    if (res.m >= 2) this.juice.triggerHit({ trauma: Math.min(0.5, 0.15 + 0.08 * res.m), hitStop: 0 });
    const got = [...bumpDaily(this.s, 'points', res.points), ...bumpDaily(this.s, 'dishes', res.n)];
    if (res.mega) got.push(...bumpDaily(this.s, 'mega', 1));
    for (const b of got) this.toast(T('bountyDone', { c: b.coins }), 'cool');
    if (res.mega) this.queueBeat({ kind: 'mega', pri: 3, dur: 1.1, target: { x: cab.cx, y: 3.1, z: cab.z }, stop: 0.08, box: true });
    this.checkLoadGoal(res, '');
    if (newBest && res.n >= 5) { this.toast(T('newBest'), 'cool'); this.offerShare('best', res.n); }
    else if (res.mega) this.offerShare('mega', res.n);
    if (res.refill) { this.toast(T('rushWave', { n: this.cfg.shift.rushWaveTrips }), 'warm'); sh.slots.forEach((d, i) => { if (d && !this.views[i]) this.spawnSlot(i, d, 0.03 * i); }); }
    if (this.ftue === 2) this.setFtue(3);
    else if (this.ftue === 3) this.endFtue(true, true);
    this.afterEnd(res.end);
    this.bridge.submitScore(this.s.weeklyScore, (rk) => { this.rank = rk; });
    this.save();
    return true;
  }

  /** Where shelved dish k sits in cabinet ci: just above the shelf or the liner (4 mm), never sunk into it or sharing
   * its plane (z-fighting). */
  pilePos(ci, k, type) {
    const c = this.kitchen.cabinetRect(ci), L = LAYOUT, tall = type === 'mug' || type === 'crystal';
    const kk = k % 6;
    if (tall) {
      const shelf = kk < 3 ? 0 : 1, col = kk % 3;
      return { x: c.cx + (col - 1) * 0.48, y: (shelf ? 3.164 : L.cabBottom + 0.039), z: L.wallZ + 0.42, rx: 0 };
    }
    return { x: c.cx, y: L.cabBottom + 0.039 + kk * STACK_DY[type] * (type === 'espresso' ? 1 : 0.9), z: L.wallZ + 0.42, rx: 0 };
  }
  trimPile(ci) {
    const pile = this.piles[ci];
    while (pile && pile.length > 6) { const v = pile.shift(); this.vfx.glintAt(v.x, v.y, v.z, 0.4); this.dishes.release(v); }
    if (pile) pile.forEach((v, k) => { const p = this.pilePos(ci, k, v.type); if (!v.anim) { v.x = p.x; v.y = p.y; v.z = p.z; } v.tx = p.x; v.ty = p.y; v.tz = p.z; v.trx = 0; v.trz = 0; });
  }

  onSpill(sp) {
    const b = this.stackBase();
    this.audio.spill(); this.haptic('thud'); this.juice.triggerHit({ trauma: 0.55, hitStop: 0 });
    this.vfx.puffAt(b.x, b.y + 0.8, b.z, { col: '#d8c3a5', a: 0.45, life: 0.7, s0: 0.4, s1: 1.4, vy: 0.3 });
    sp.dropped.forEach((d) => {
      const v = this.stackViews.pop();
      if (!v) return;
      this.views[d.to] = v; v.slot = d.to;
      restPos(v.type, d.to, this.kitchen.trayK, this.p3);
      this.arc(v, { x: this.p3.x, y: this.p3.y, z: this.p3.z, rx: this.dishes.rackTilt(v.type) }, 0.42, 1.4, () => { this.vfx.ringAt(v.x, v.y + 0.02, v.z, 1, '#ff9f7a', 0.45); this.vfx.puffAt(v.x, v.y, v.z, { col: '#e0cdb0', a: 0.35, life: 0.5, s0: 0.2, s1: 0.7, vy: 0.2 }); v.land = 0.2; });
    });
    if (this.shift.trayOpen && !this.kitchen.trayTarget) this.setTray(true);
    this.toast(T('softSpill'), 'warm');
  }

  dropAll() {
    const sh = this.shift;
    if (sh.phase !== 'play' || !sh.stack.length) return;
    const to = dropStack(sh);
    to.forEach((si) => {
      const v = this.stackViews.pop(); if (!v) return;
      this.views[si] = v; v.slot = si;
      restPos(v.type, si, this.kitchen.trayK, this.p3);
      this.arc(v, { x: this.p3.x, y: this.p3.y, z: this.p3.z, rx: this.dishes.rackTilt(v.type) }, 0.3, 1.0, () => { v.land = 0.15; });
    });
    this.audio.tray(); this.haptic('tick');
    this.save();
  }

  setTray(open) {
    if (!this.kitchen.tray) return;
    this.shift.trayOpen = open; this.kitchen.trayTarget = open ? 1 : 0; this.audio.tray(); this.haptic('tick');
  }

  fever() {
    if (startFever(this.shift, this.mods)) this.onFeverStart();
  }
  onFeverStart() {
    this.audio.setFever(true); this.audio.fanfare(); this.haptic('success'); this.root.classList.add('dsf-fever'); this.juice.triggerHit({ trauma: 0.4, hitStop: 0 });
    const b = this.stackBase();
    this.vfx.bubbles(b.x, b.y + 0.6, b.z, 24, 3.5);
    this.vfx.confetti(b.x, b.y + 1.2, b.z, 30, ['#ffd04a', '#ff8a5b', '#ffffff', '#ffb347', '#ff9fb3'], 3.2);
    this.slam(T('feverReady'));
    this.queueBeat({ kind: 'fever', pri: 2, dur: 0.9, target: { x: b.x, y: b.y + 0.6, z: b.z }, fov: -3 });
    bumpDaily(this.s, 'fever', 1).forEach((bt) => this.toast(T('bountyDone', { c: bt.coins }), 'cool'));
  }

  afterEnd(end) {
    if (end) { this.checkLoadGoal(null, end); this.offerMeta(); }
    if (end === 'clear') {
      const sh = this.shift, bonus = sh.clearCoins;
      this.s.coins += bonus; this.s.shiftsCleared++; this.sessionClears++;
      bumpDaily(this.s, 'loads', 1).forEach((bt) => this.toast(T('bountyDone', { c: bt.coins }), 'cool'));
      const bn = [T('shiftClear', { n: this.shiftNo }), T('shiftClearSub', { c: bonus }), loadStars(sh.trips, this.cfg), sh.trips];
      if (this.comboT > 0) { this.pendingBanner = bn; this.comboT = Math.min(this.comboT, 0.9); } else this.banner(...bn); // stack pop first, then the clear card
      this.audio.arpeggio(); this.audio.coins(8); this.flyCoins(6);
      const r = LAYOUT.rack;
      for (let i = 0; i < 6; i++) this.vfx.puffAt((i - 2.5) * 0.8, r.y + 0.3, r.z0 + 0.8, { vy: 1.1, life: 1.3, s0: 0.4, s1: 1.6, a: 0.35 });
      this.queueBeat({ kind: 'clear', pri: 2, dur: 1.0, target: { x: 0, y: 0.8, z: r.z0 + 0.8 }, box: true });
      if (this.s.shiftsCleared >= 2 && unlockVault(this.s, Date.now())) this.toast(T('vaultPreview', { c: vaultReward(this.s.vault.streak + 1, this.cfg) }), 'cool');
      this.transT = this.cfg.shift.transitionSec;
      this.bridge.submitScore(this.s.weeklyScore, (rk) => { this.rank = rk; }, true);
    } else if (end === 'wrap') {
      this.rumble(false); // the load is over: no wobble rumble under the wrap card
      this.wrapOpen = true; this.wrapT = this.cfg.shift.wrapAutoSec; this.panelAt = performance.now(); armPanelGuard(); this.parkToast(); this.chefLine = ''; this.pendingShare = null; this.wrapFresh = true; this.renderWrap(); this.wrapFresh = false; this.askChef();
      const wb = this.el && this.el.wrap.firstElementChild; if (wb) wb.classList.add('enter');
      this.bridge.submitScore(this.s.weeklyScore, (rk) => { this.rank = rk; }, true);
    }
  }

  nextLoad() {
    if (!this.wrapOpen) return;
    if (this.el) this.leave(this.el.wrap);
    this.wrapOpen = false; this.renderWrap(); this.audio.ui(); this.newShift(false);
  }

  /** Moves to kitchen id; first = the new shift is the very first one (a progress reset starts the tutorial). */
  switchKitchen(id, fx = true, first = false) {
    if (!setKitchen(this.s, id)) return;
    for (const p of this.piles) if (p) for (const v of p) this.dishes.release(v);
    this.piles = [];
    for (const v of this.fly) this.dishes.release(v);
    this.fly.length = 0;
    if (this.shift && this.shift.fever.on) { this.audio.setFever(false); this.root.classList.remove('dsf-fever'); }
    this.gen++;
    this.disposeTwinsFor(this.kitchen.disp);
    this.kitchen.dispose();
    this.kitchen = new Kitchen(this.scene, id, this.quality);
    if (this.lambert) this.setLambert(true); // the new kitchen joins the current tier's materials
    this.setAniso();
    this.prewarm();
    this.shift = null; this.shiftNo = 0;
    this.newShift(first);
    this.buildLabels(); this.resize();
    if (fx) {
      const sw = this.el.sweep; sw.classList.remove('go'); void sw.offsetWidth; sw.classList.add('go');
      this.audio.arpeggio();
      this.queueBeat({ kind: 'kitchen', pri: 4, dur: 1.2, target: { x: 0, y: 2.6, z: -1.6 }, fov: 2, box: true });
    }
    this.save();
  }

  // ---------- frame loop ----------
  loop(t) {
    if (this.destroyed || this.ctxLost) return;
    this.raf = requestAnimationFrame((x) => this.loop(x));
    if (this.away && typeof document !== 'undefined' && document.hidden) { this.last = t; return; }
    let dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    this.perf(dt);
    if (this.hitStop > 0) { this.hitStop -= dt; dt *= 0.05; }
    const gdt = dt * this.slow;
    this.time += gdt;
    if (!this.edit && !this.modal) {
      this.acc += gdt;
      let n = 0;
      // fixed 60 Hz rules; the stack's sway is drawn between the last two steps so it glides on a 90/120 Hz screen
      // instead of moving on every other frame (the stutter seen on phones with fast screens)
      while (this.acc >= DT && n++ < 4) { this.acc -= DT; this.prevA = this.shift.a; this.tick(); }
      if (this.acc > DT) this.acc = 0;
      const sa = this.shift ? this.shift.a : 0, pa = this.prevA === undefined ? sa : this.prevA;
      this.drawA = pa + (sa - pa) * (this.acc / DT);
      const fz = this.s.vault.frenzyLeft > 0;
      tickFrenzy(this.s, gdt);
      if (fz && this.s.vault.frenzyLeft <= 0) { this.mods = playerMods(this.s, this.cfg); this.save(); }
    }
    this.timers(dt);
    this.animate(gdt);
    // Sparkle Fever keeps the kitchen's normal light: no screen tint (owner, 4 Dec); the HUD Fever pill shows it
    this.kitchen.update(gdt);
    this.vfx.ambient(gdt, true, () => this.gleamPos());
    this.camUpdate(dt);
    this.vfx.update(gdt, this.camera);
    this.dishes.sync();
    this.audio.update(dt);
    // under an open panel the kitchen sits behind a dim and nothing moves in it that the player reads: draw it every
    // other frame without a shadow pass, so a weak phone keeps its frame budget for the panel's own animations
    const f = ++this.frame, idle = this.modal && (f & 1);
    if (!idle) {
      if (!this.modal && f % this.shadowEvery === 0) this.renderer.shadowMap.needsUpdate = true;
      this.present();
    }
    if (!this.edit) this.refreshHud();
  }

  tick() {
    const sh = this.shift, ev = stepShift(sh, DT, this.mods, this.ev, this.cfg);
    if (ev.spill) this.onSpill(ev.spill);
    if (ev.feverStart) this.onFeverStart();
    if (ev.feverEnd) { this.audio.setFever(false); this.root.classList.remove('dsf-fever'); this.afterEnd(ev.end); if (!ev.end) this.offerShare('', this.s.bestStack); }
    if (sh.stack.length && Math.abs(sh.a) > 16) this.audio.rattle();
  }

  timers(dt) {
    if (this.transT > 0) { this.transT -= dt; if (this.transT <= 0) this.newShift(false); }
    if (this.wrapOpen && !this.modal) { this.wrapT -= dt; if (this.wrapT <= 0) this.nextLoad(); }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) { this.el.toast.classList.replace('in', 'out'); this.toastOut = 0.14; } }
    else if (this.toastOut > 0) { this.toastOut -= dt; if (this.toastOut <= 0) { this.el.toast.hidden = true; this.showToast(); } }
    else if (this.toastQ.length) this.showToast();
    if (this.bannerT > 0) { this.bannerT -= dt; if (this.bannerT <= 0) { this.el.banner.hidden = true; this.placeToast(); } }
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) { this.el.combo.hidden = true; if (this.pendingBanner) { const b = this.pendingBanner; this.pendingBanner = null; this.banner(...b); } } }
    if (this.pulseT > 0) { this.pulseT -= dt; if (this.pulseT <= 0) this.pulseCab = -1; }
    this.weekT -= dt;
    if (this.weekT <= 0) { this.weekT = 30; rollWeek(this.s, Date.now()); if (ensureDaily(this.s, Date.now())) this.save(); }
    this.saveT -= dt;
    if (this.saveT <= 0 && this.s.vault.frenzyLeft > 0) { this.saveT = 10; this.save(); }
  }

  /** Moves every dish view: arcs, rack slots (tray slide), stack with wobble, pop-in and landing squash. */
  animate(dt) {
    const sh = this.shift, b = this.stackBase(), a = ((this.drawA === undefined || this.modal || this.edit ? sh.a : this.drawA) * Math.PI) / 180;
    for (const v of this.dishes.views) {
      if (v.pop !== undefined && v.pop < 1) { v.pop += dt * 3.2; v.s = v.pop <= 0 ? 0 : ease(Math.min(1, v.pop)) * (1 + 0.15 * Math.sin(Math.min(1, v.pop) * Math.PI)); if (v.pop >= 1) v.s = 1; }
      if (v.land > 0) { v.land -= dt; const k = v.land / 0.2; v.sy = 1 - 0.14 * Math.sin(k * Math.PI); } else if (!v.anim) v.sy += (1 - v.sy) * Math.min(1, dt * 12);
      if (v.anim) {
        const an = v.anim; an.t += dt;
        const k = Math.min(1, an.t / an.dur), e = ease(k);
        let tx, ty, tz, trx = 0;
        if (an.to === 'stack') { const idx = this.stackViews.indexOf(v), h = this.stackH(Math.max(0, idx)); tx = b.x; ty = b.y + h; tz = b.z; }
        else { tx = an.to.x; ty = an.to.y; tz = an.to.z; trx = an.to.rx || 0; }
        v.x = an.fx + (tx - an.fx) * e; v.z = an.fz + (tz - an.fz) * e;
        v.y = an.fy + (ty - an.fy) * k + Math.sin(k * Math.PI) * an.h;
        v.rx = an.frx + (trx - an.frx) * e; v.rz = Math.sin(k * Math.PI) * 0.4;
        if (k >= 1) { v.anim = null; v.rz = 0; if (an.to !== 'stack') { v.tx = tx; v.ty = ty; v.tz = tz; v.trx = trx; } if (an.onLand) an.onLand(); }
        continue;
      }
      const si = this.stackViews.indexOf(v);
      if (si >= 0) {
        const h = this.stackH(si);
        v.x = b.x - Math.sin(a) * h; v.y = b.y + Math.cos(a) * h; v.z = b.z + Math.sin(a * 0.25) * h * 0.2;
        v.rz = a; v.rx = a * 0.25;
        continue;
      }
      if (v.slot !== undefined && this.views[v.slot] === v) {
        this.placeSlot(v, v.slot, false);
        const wob = this.shift.fever.on ? 0.02 * Math.sin(this.time * 7 + v.slot) : 0;
        v.x += (v.tx - v.x) * Math.min(1, dt * 14); v.y += (v.ty - v.y) * Math.min(1, dt * 14) + wob * dt; v.z += (v.tz - v.z) * Math.min(1, dt * 14);
        v.rx += (v.trx - v.rx) * Math.min(1, dt * 10); v.rz *= 0.8;
        if (v.golden && Math.random() < dt * 1.6) this.vfx.glintAt(v.x + (Math.random() - 0.5) * 0.5, v.y + 0.25, v.z, 0.55, '#ffe08a', 0.5);
      }
    }
    // cabinet glow and doors follow the held stack type
    const ci = sh.stack.length ? sh.types.indexOf(sh.stackType) : -1;
    for (let i = 0; i < sh.types.length; i++) {
      const hot = i === ci || i === this.pulseCab;
      this.kitchen.setGlow(i, hot ? 1 : 0);
      const d = this.kitchen.doors[i];
      if (d && d.target !== 1) this.kitchen.setDoor(i, i === ci ? 0.55 : 0.06);
    }
    if (ci >= 0) {
      const c = this.kitchen.cabinetRect(ci), top = this.stackH(this.stackViews.length);
      this.vfx.guide({ x: b.x - Math.sin(a) * top, y: b.y + top + 0.25, z: b.z }, { x: c.cx, y: c.y0 + 0.4, z: c.z + 0.3 });
    } else this.vfx.guide(null);
    if (sh.fever.on && Math.random() < dt * 14) { const r = Math.random; this.vfx.bubbles((r() - 0.5) * 8, 0.5 + r() * 2.5, 0.5 + r() * 3, 1, 0.5, r() < 0.45 ? 0.12 : undefined); }
  }

  gleamPos() {
    // no array per call: pick a random filled slot by walking from a random start
    const n = this.views.length; if (!n) return null;
    let v = null; for (let k = 0, i0 = Math.floor(Math.random() * n); k < n && !v; k++) v = this.views[(i0 + k) % n];
    if (!v) return null;
    return { x: v.x + 0.25, y: v.y + 0.12, z: v.z };
  }

  /** Disposes any Lambert twins paired with materials in `list` and removes them from this.matTwin. */
  disposeTwinsFor(list) {
    if (!this.matTwin || !list) return;
    for (const item of list) {
      if (!item || !item.isMaterial) continue;
      const twin = this.matTwin.get(item);
      if (twin) {
        if (twin.type === 'MeshLambertMaterial') twin.dispose();
        this.matTwin.delete(item);
        this.matTwin.delete(twin);
      }
    }
  }

  /**
   * Floor tier: plain trilinear filtering (anisotropic taps cost about a fifth of a software-GL frame on the potato
   * profile); other tiers: 4x anisotropic. Textures made later (a new kitchen) read TEX.aniso when they are built.
   */
  setAniso() {
    const a = this.qStep >= 2 ? 1 : this.cfg.quality.aniso;
    TEX.aniso = a;
    this.scene.traverse((o) => { const m = o.material; if (m && m.map && m.map.anisotropy !== a) { m.map.anisotropy = a; m.map.needsUpdate = true; } });
  }

  /**
   * Lite tiers draw with Lambert twins of every PBR material (same colours, maps, vertex and instance colours, emissive,
   * flags): a weak phone builds far simpler shaders, so its first frame comes sooner and its frames cost less. Every
   * holder field is pointed at the twin too, so pulses, tints and set swaps keep working. false restores the PBR look.
   */
  setLambert(on) {
    const T3 = window.THREE, map = this.matTwin || (this.matTwin = new Map());
    const KEYS = ['name', 'color', 'emissive', 'emissiveIntensity', 'emissiveMap', 'map', 'alphaMap', 'aoMap', 'aoMapIntensity', 'lightMap', 'normalMap', 'bumpMap', 'vertexColors', 'transparent', 'opacity', 'side', 'shadowSide', 'depthWrite', 'depthTest', 'blending', 'alphaTest', 'alphaToCoverage', 'forceSinglePass', 'fog', 'flatShading', 'toneMapped', 'visible', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'colorWrite', 'premultipliedAlpha', 'dithering', 'userData', 'onBeforeCompile', 'customProgramCacheKey'];
    const pbr = (m) => m.type === 'MeshStandardMaterial' || m.type === 'MeshPhysicalMaterial';
    const twin = (m) => {
      if (!m || !m.isMaterial) return m;
      if (on) {
        if (!pbr(m)) return m;
        let t = map.get(m);
        if (!t) {
          t = new T3.MeshLambertMaterial();
          for (const k of KEYS) if (m[k] !== undefined) t[k] = m[k]; // colour objects are shared, so a tint on either shows
          t.defines = Object.assign({}, m.defines); delete t.defines.STANDARD; delete t.defines.PHYSICAL; // PBR-only defines would pull PBR chunks into the Lambert shader
          if (m.metalness > 0.2) t.color = m.color.clone().multiplyScalar(1 - 0.6 * m.metalness); // metal has little diffuse: keep steel and gold from washing out pale
          map.set(m, t); map.set(t, m);
        }
        return t;
      }
      if (m.type !== 'MeshLambertMaterial' || !map.has(m)) return m;
      const o = map.get(m);
      if (o.map !== m.map) { o.map = m.map; o.needsUpdate = true; } // a dish set swapped while on the lite tier
      return o;
    };
    this.scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material = twin(o.material); });
    for (const h of [this.kitchen, this.dishes, this.vfx]) for (const k of Object.keys(h || {})) { const v = h[k]; if (v && v.isMaterial) h[k] = twin(v); }
    this.lambert = on;
  }

  /**
   * Builds every shader, shadow-depth ones included, before the first frame: each empty instanced batch draws one
   * (hidden under the splash) with a shadow refresh, then the real first frame redraws the shadows clean. Without it the
   * first shadow refresh after the tray is dealt compiled 5 shaders mid-play (potato gate hitch).
   */
  prewarm() {
    const empty = [], textures = new Set();
    const collectTex = (mat) => {
      if (!mat) return;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (mat[k]) textures.add(mat[k]);
    };
    this.scene.traverse((o) => {
      if (o.isInstancedMesh && o.count === 0) { empty.push(o); o.count = 1; }
      if (o.material) { if (Array.isArray(o.material)) o.material.forEach(collectTex); else collectTex(o.material); }
    });
    if (typeof this.renderer.initTexture === 'function') {
      for (const tex of textures) this.renderer.initTexture(tex);
    }
    this.renderer.shadowMap.needsUpdate = true; this.present();
    for (const o of empty) o.count = 0;
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** Draws the scene to the screen (tone mapping and sRGB applied in the materials). */
  present() { this.renderer.render(this.scene, this.camera); }

  // ---------- camera ----------
  /** Re-fits every HUD text the game wrote (after a font load or a resize). */
  refit() { if (this.el) for (const el of this.txt.keys()) if (el.nodeType === 1 && el.isConnected) this.fit(el); }
  resize() {
    this.rootRc = this.root.getBoundingClientRect();
    const w = Math.max(1, this.root.clientWidth), h = Math.max(1, this.root.clientHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    this.renderer.setPixelRatio(this.dpr); this.renderer.setSize(w, h, false);
    this.W = w; this.H = h;
    this.fitCamera();
    this.layoutWorldUi();
    this.refit();
  }

  /** Frames cabinets, stack and rack between the HUD and the bottom edge at any aspect. */
  fitCamera() {
    const T3 = window.THREE, cam = this.camera, cfg = this.cfg.camera, w = this.W, h = this.H;
    cam.aspect = w / h; cam.fov = cam.aspect < 0.62 ? cfg.fovMax : cfg.fov;
    const pos0 = new T3.Vector3(...cfg.pos), look = this.camLook;
    this.dir.subVectors(look, pos0).normalize();
    const hudBottom = this.edit ? 0 : this.hudBottom();
    const u = this.uiScale(), mpx = cfg.edgePx || 8;
    // The kitchen runs from under the HUD to the screen's bottom edge: the open door's lip may sit under the action bar,
    // the rack's dishes may not. Every cabinet (open doors included) stays whole with an edge margin.
    const yTop = 1 - 2 * (hudBottom + 6) / h, yDoor = 1 - 2 * (h - mpx) / h, yDish = 1 - 2 * (h - (this.edit ? mpx : 76 * u)) / h;
    const xLim = 1 - 2 * mpx / w;
    const { xs, w: cw } = this.kitchen.cab, L = LAYOUT;
    const pts = [], wpts = [], dpts = [];
    const ex = xs[xs.length - 1] + cw / 2, dw = cw - 0.12, a = 1.2566, tipX = ex - 0.06 - dw * Math.cos(a), tipZ = L.cabFront + 0.04 + dw * Math.sin(a);
    for (const sx of [-1, 1]) {
      for (const y of [L.cabBottom - 0.55, L.cabTop + 0.1]) { pts.push([sx * ex, y, L.cabFront]); wpts.push([sx * ex, y, L.cabFront]); }
      // open door tips may run off the side edge: framing the bodies, not the swung-out doors, draws the play larger
      for (const z of [L.door.z0, L.door.z1 + 0.1]) pts.push([sx * 2.65, 0.25, z]);
    }
    pts.push([0, L.islandTop + 2.3, L.stack.z]);
    const rx = 1.5 * L.rack.dx + 0.55, zf = L.rack.z0 + 2 * L.rack.dz + 0.45;
    for (const z of [L.rack.z0, zf]) wpts.push([-rx, L.rack.y, z], [rx, L.rack.y, z]);
    dpts.push([-rx, L.rack.y, zf], [rx, L.rack.y, zf], [0, L.rack.y, zf]);
    const v = this.v3;
    const measure = (d) => {
      cam.position.copy(look).addScaledVector(this.dir, -d); cam.lookAt(look); cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, yd = 1e9;
      for (const p of pts) { v.set(p[0], p[1], p[2]).project(cam); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      for (const p of wpts) { v.set(p[0], p[1], p[2]).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); }
      for (const p of dpts) { v.set(p[0], p[1], p[2]).project(cam); yd = Math.min(yd, v.y); }
      const sh = yTop - y1; // top-align under the HUD
      return { x0, x1, y0, y1, sh, slack: Math.min(y0 + sh - yDoor, yd + sh - yDish) };
    };
    const fitD = () => { let lo = 4, hi = 60; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2, mm = measure(mid); if (mm.x0 >= -xLim && mm.x1 <= xLim && mm.slack >= 0) hi = mid; else lo = mid; } return hi; };
    // A tall screen is width-bound and would leave empty floor: tilt the camera down (up to pitchMax degrees) and keep
    // the tilt that leaves the least empty space under the kitchen.
    const base = this.dir.clone(), p0 = Math.asin(-base.y), cp = Math.hypot(base.x, base.z) || 1, pmax = (cfg.pitchMax || 0) * Math.PI / 180;
    let best = null;
    const pmin = (cfg.pitchMin || 0) * Math.PI / 180;
    for (let k = -12; k <= 12; k++) {
      const p = p0 + (k < 0 ? pmin : pmax) * k / 12;
      this.dir.set(base.x / cp * Math.cos(p), -Math.sin(p), base.z / cp * Math.cos(p));
      const d = fitD(), mm = measure(d);
      if (!best || mm.slack < best.m.slack - 0.004) best = { p, d, m: mm };
    }
    this.dir.set(base.x / cp * Math.cos(best.p), -Math.sin(best.p), base.z / cp * Math.cos(best.p));
    const m = measure(best.d);
    // tight near/far around the kitchen: depth precision on phone GPUs is what keeps close surfaces from z-fighting
    cam.near = Math.max(0.5, best.d * 0.25); cam.far = best.d + 30;
    this.camBase.copy(cam.position);
    this.viewOff = (m.sh - m.slack) * h / 2; // spare height goes above the cabinets, never to empty floor
    cam.setViewOffset(w, h, 0, this.viewOff, w, h); cam.updateProjectionMatrix();
    this.baseFov = cam.fov;
  }

  camUpdate(dt) {
    const cam = this.camera;
    let k = 0, fov = 0, tgt = null;
    if (this.beat) {
      const bt = this.beat; bt.t += dt;
      const u = bt.t / bt.dur; k = u < 0.3 ? ease(u / 0.3) : u > 0.7 ? ease((1 - u) / 0.3) : 1;
      tgt = bt.target; fov = (bt.fov || -2) * k;
      if (u >= 1) { this.beat = null; this.setBox(false); this.beatCool = 1.6; }
    } else if (this.beatCool > 0) this.beatCool -= dt;
    else if (this.beatQ.length) this.startBeat(this.beatQ.shift());
    this.camOff.set(0, 0, 0);
    if (tgt) { this.camOff.set(tgt.x - this.camLook.x, tgt.y - this.camLook.y, tgt.z - this.camLook.z).multiplyScalar(0.12 * k); }
    cam.position.copy(this.camBase).add(this.camOff);
    const sway = this.edit ? 0 : Math.sin(this.time * 0.35) * 0.04;
    cam.position.x += sway + (this.edit ? this.editYaw * 3.2 : 0);
    cam.position.y += this.edit ? this.editPitch * 2.2 : 0;
    cam.lookAt(this.camLook.x + this.camOff.x, this.camLook.y + this.camOff.y, this.camLook.z + this.camOff.z);
    const j = this.juice.stepFrame(dt); // trauma shake: tiny, decays in ~0.4 s, never moves the HUD
    if (j.trauma > 0) { cam.position.x += j.offsetX; cam.position.y += j.offsetY; cam.rotateZ(j.roll); }
    const f = this.baseFov + fov;
    if (Math.abs(cam.fov - f) > 1e-3) { cam.fov = f; cam.updateProjectionMatrix(); }
  }

  queueBeat(b) {
    if (this.edit) return;
    if (this.beat && this.beat.pri >= b.pri) { if (this.beatQ.length < 1) this.beatQ.push(b); return; }
    this.startBeat(b);
  }
  startBeat(b) {
    this.beat = Object.assign({ t: 0 }, b);
    if (b.stop) this.hitStop = b.stop;
    if (b.box) this.setBox(true);
  }
  setBox(on) { for (const id of ['#lbox-t', '#lbox-b']) this.root.querySelector(id).classList.toggle('on', on); }

  /**
   * Frame-rate watch with hitch-free knobs only: sustained slow frames thin the particles (vfx.lite) and come back
   * after smooth seconds. Resolution, materials and textures never change mid-play (each change would itself stutter).
   */
  perf(dt) {
    const Q = this.cfg.quality;
    if (this.modal || this.wrapOpen) { this.fpsT = 0; this.fpsN = 0; this.slowN = 0; return; } // a sheet is not play
    this.playT = (this.playT || 0) + dt;
    this.fpsT += dt; this.fpsN++;
    if (this.fpsT < 0.5) return;
    const fps = this.fpsN / this.fpsT; this.fpsT = 0; this.fpsN = 0; this.fpsNow = fps;
    // Safety net, once per session and one way: after 4 s of play, two windows in a row under 28 FPS lower DPR,
    // shadow update cadence, VFX, light shaft and decorative CSS loops — zero shader recompiles mid-play.
    this.slowN = fps < Q.emergencyFps ? this.slowN + 1 : 0;
    if (!this.emergency && this.playT >= Q.emergencyAfterSec && this.slowN >= 2) {
      this.emergency = true; this.dprCap = Math.min(this.dprCap, Q.emergencyDpr); this.resize();
      if (this.renderer.shadowMap.enabled) this.shadowEvery = Math.max(this.shadowEvery, 6);
      this.vfx.lite = true;
      if (this.kitchen && this.kitchen.shaft) this.kitchen.shaft.visible = false;
      this.root.classList.add('lite');
      try { if (typeof lib !== 'undefined' && lib.log) lib.log('quality: emergency step-down at ' + fps.toFixed(1) + ' fps'); } catch (e) { /* optional */ }
      return;
    }
    if (Math.min(window.devicePixelRatio || 1, this.dprCap) !== this.dpr) this.resize(); // a moved window or zoom changed the pixel ratio: stay sharp
    if (fps < this.cfg.quality.lowFps) this.lowT += 0.5; else this.lowT = 0;
    if (fps >= this.cfg.quality.highFps) this.highT += 0.5; else this.highT = 0;
    if (this.lowT >= this.cfg.quality.lowFpsSec && !this.vfx.lite) { this.lowT = 0; this.vfx.lite = true; }
    if (this.highT >= this.cfg.quality.highFpsSec && this.vfx.lite && this.quality !== 'low' && !this.emergency) { this.highT = 0; this.vfx.lite = false; }
  }

  haptic(kind) { this.bridge.haptic(kind); }

  // ---------- input ----------
  bindInput() {
    const root = this.root;
    this.on(root, 'pointerdown', (e) => this.onDown(e));
    this.on(root, 'pointermove', (e) => this.onMove(e));
    this.on(root, 'pointerup', (e) => this.onUp(e));
    this.on(root, 'pointercancel', (e) => { if (this.gesture && e.pointerId === this.gesture.id) this.dropGesture(); });
    // an app pause or resume ends any finger the game was following, so a move after resume is never a stale swipe and
    // a press left pending never taps by itself
    const lose = () => this.dropGesture();
    this.on(window, 'blur', lose); this.on(document, 'visibilitychange', lose); this.on(window, 'pagehide', lose);
    this.on(window, 'keydown', (e) => this.onKey(e));
  }

  /**
   * Tap vs swipe, one gesture per press. A press on a dish or cabinet is a tap only while the finger stays within
   * tapSlop px: it fires on the lift, or after tapHoldMs still (a lost lift on Android), or when the next press starts
   * (fast tapping never waits). Moving past tapSlop makes it a swipe: nothing under the finger is picked. A swipe up past
   * swipeDy, or a quick upward flick (flickV px/ms) on the lift, shelves the stack. Every press starts a new gesture.
   */
  onDown(e) {
    this.flushTap(); // the previous press, still pending, was a tap
    this.gesture = null; this.lastInput = performance.now(); if (!this.ftue && this.el && !this.el.hand.hidden) this.el.hand.hidden = true;
    this.audio.unlock();
    if (this.away && !(typeof document !== 'undefined' && document.hidden)) this.away = false; // a blur with no focus back (app WebView)
    if (this.modal || this.wrapOpen) return;
    if (e.target && e.target.closest && e.target.closest('button,.modal,.modal-bg')) return;
    const r = this.rootRc || this.root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = performance.now();
    const g = this.gesture = { id: e.pointerId, x, y, t, lx: x, ly: y, lt: t, px: x, py: y, pt: t, done: false, moved: false, tap: null };
    if (this.shift.phase !== 'play') return;
    const cab = this.hitCabinet(x, y);
    if (cab >= 0) g.tap = { cab };
    else { const i = this.hitSlot(x, y); if (i >= 0) { g.tap = { slot: i }; const v = this.views[i]; if (v) v.sy = 0.92; } } // press feedback at once
    if (g.tap) g.timer = setTimeout(() => { if (this.gesture === g) this.flushTap(); }, this.cfg.input.tapHoldMs);
  }
  /** Fires the pending tap of the current gesture, once, if the finger never moved past tapSlop. */
  flushTap() {
    const g = this.gesture;
    if (!g || !g.tap || g.moved || g.done) return;
    const tap = g.tap; g.tap = null; clearTimeout(g.timer);
    if (this.shift.phase !== 'play' || this.modal || this.wrapOpen) return;
    if (tap.cab !== undefined) { g.done = true; this.shelfIt(tap.cab); }
    else if (this.shift.slots[tap.slot]) this.tapDish(tap.slot);
  }
  dropGesture() { const g = this.gesture; if (g) { clearTimeout(g.timer); this.gesture = null; } }
  onMove(e) {
    const g = this.gesture;
    if (!g || e.pointerId !== g.id) return;
    const r = this.rootRc || this.root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = performance.now();
    g.px = g.lx; g.py = g.ly; g.pt = g.lt; g.lx = x; g.ly = y; g.lt = t;
    if (g.timer && Math.hypot(x - g.x, y - g.y) > 3) { clearTimeout(g.timer); g.timer = 0; } // a moving finger is never a still hold
    if (!g.moved && Math.hypot(x - g.x, y - g.y) > this.cfg.input.tapSlop) { g.moved = true; g.tap = null; clearTimeout(g.timer); }
    if (g.done) return;
    if (y - g.y <= -this.cfg.input.swipeDy) { g.done = true; if (this.shift.stack.length) this.shelfIt(); }
  }
  onUp(e) {
    const g = this.gesture;
    if (!g || e.pointerId !== g.id) return;
    if (g.tap) { this.flushTap(); this.gesture = null; return; }
    if (!g.done && g.moved && this.shift.phase === 'play') {
      // velocity-aware: a short quick flick up counts as the swipe
      // speed over the last tracked move (the lift's own point can be stale on some touch stacks)
      const vy = (g.ly - g.py) / Math.max(8, g.lt - g.pt), fresh = performance.now() - g.lt < 120;
      if (fresh && g.ly - g.y <= -this.cfg.input.swipeDy * 0.5 && vy <= -this.cfg.input.flickV && this.shift.stack.length) this.shelfIt();
    }
    this.gesture = null;
  }
  onKey(e) {
    if (this.edit) return;
    const k = e.key.toLowerCase();
    if (this.modal) { if (k === 'escape') this.closeModal(); return; }
    if (this.wrapOpen) { if (k === 'enter' || k === ' ') { e.preventDefault(); this.nextLoad(); } return; }
    const sh = this.shift;
    if (k >= '1' && k <= '4') {
      const t = sh.types[Number(k) - 1];
      if (!t) return;
      let i = sh.slots.findIndex((d, j) => d && (d.type === t || (d.type === 'gold' && t === 'plate')) && (j < LOWER || sh.trayOpen));
      if (i < 0) i = sh.slots.findIndex((d, j) => d && d.type === t && j >= LOWER);
      if (i >= 0) this.tapDish(i);
    } else if (k === ' ' || k === 'enter') { e.preventDefault(); this.shelfIt(); }
    else if (k === 'tab') { e.preventDefault(); this.setTray(!sh.trayOpen); }
    else if (k === 'f') this.fever();
    else if (k === 'r') this.dropAll();
    else if (k === 'k') this.openModal('kitchens');
    else if (k === 'u') this.openModal('upgrades');
    else if (k === 'd') this.openModal('sets');
    else if (k === 'l') this.openModal('rank');
    else if (k === 'v') this.openModal('vault');
    else if (k === 'm') this.toggleMute();
  }

  project(x, y, z) {
    this.v3.set(x, y, z).project(this.camera);
    return { x: (this.v3.x + 1) / 2 * this.W, y: (1 - this.v3.y) / 2 * this.H };
  }
  hitCabinet(x, y) {
    const n = this.kitchen.cab.n;
    for (let i = 0; i < n; i++) {
      const c = this.kitchen.cabinetRect(i), a = this.project(c.x0, c.y1, c.z), b = this.project(c.x1, c.y0 - 0.1, c.z);
      if (x >= Math.min(a.x, b.x) && x <= Math.max(a.x, b.x) && y >= Math.min(a.y, b.y) && y <= Math.max(a.y, b.y)) return i;
    }
    return -1;
  }
  /** The dish under the finger, 1:1: the front-most dish whose drawn shape (rim, body, handle) is under the touch. A
   * touch in the gap between dishes falls back to the nearest dish within its own visual radius. Never a different dish
   * because it would match the stack (that made taps land on a dish the player did not touch). */
  hitSlot(x, y) {
    const sh = this.shift, R = this.cfg.input.hitRadius * this.uiScale();
    this.camera.updateMatrixWorld();
    this.ndc.set(x / this.W * 2 - 1, 1 - y / this.H * 2); this.ray.setFromCamera(this.ndc, this.camera);
    const hit = this.dishes.pick(this.ray, (v) => { const i = this.views.indexOf(v); return i >= 0 && !!sh.slots[i]; });
    if (hit) return this.views.indexOf(hit);
    let best = -1, bd = 1e9;
    for (let i = 0; i < SLOTS; i++) {
      const v = this.views[i];
      if (!v || !sh.slots[i]) continue;
      // the fallback circle is the dish's own drawn radius (small cups get a small circle), capped by hitRadius
      const k = v.type === 'platter' || v.type === 'gold' ? 'plate' : v.type, wr = (DISH_R[k] || 0.3) * (v.type === 'platter' ? 1.18 : 1);
      const p = this.project(v.x, v.y + 0.08, v.z), q = this.project(v.x + wr, v.y + 0.08, v.z), d = Math.hypot(p.x - x, p.y - y);
      if (d <= Math.min(R, Math.abs(q.x - p.x) + 4) && d < bd) { bd = d; best = i; }
    }
    return best;
  }
  uiScale() { return clamp(Math.min(this.W / 360, this.H / 780) * 1.15, 1.15, 2.3); } // matches index.html --u (UI 15% larger on phones)

  // ---------- HUD ----------
  buildHud() {
    const hud = this.hud = this.root.querySelector('#hud');
    hud.innerHTML = `
<div class="top">
  <div class="cell" id="c-coins">${svg('coin')}<div class="two"><span class="lbl" data-k="coins"></span><span class="val" id="v-coins">0</span></div></div>
  <div class="cell" id="c-trips">${svg('plate')}<div class="two"><span class="lbl" data-k="tripsLeft"></span><span class="val" id="v-trips">5</span></div></div>
  <button class="cell" id="c-fever"><span class="fill" id="f-fever"></span>${svg('spark')}<span class="one" id="t-fever"></span></button>
</div>
<div class="row4"><div class="goal"><span class="goal-dot"></span><span class="goal-t" id="goal"></span></div><button class="tile" id="b-up">${svg('up')}<span class="tl" data-k="upgrades"></span></button><button class="tile" id="b-menu">${svg('menu')}<span class="tl" data-k="menu"></span></button></div>
<div id="labels"></div>
<button class="act" id="b-drop" hidden>${svg('back')}<span data-k="drop"></span></button>
<button class="act" id="b-shelf" hidden>${svg('shelf')}<span data-k="shelfIt"></span></button>
<button class="act" id="b-tray" hidden>${svg('tray')}<span data-k="upperTray"></span></button>
<div class="chip" id="chip-n" hidden></div>
<div class="chip" id="chip-w" hidden></div>
<div class="combo" id="combo" hidden><div class="tn" id="combo-n"></div><div class="tc" id="combo-c"></div><div class="tb" id="combo-b" hidden></div></div>
<div class="banner" id="banner" role="status" aria-live="polite" hidden><div class="bt" id="banner-t"></div><div class="bst" id="banner-st" hidden></div><div class="bs" id="banner-s"></div></div>
<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
<div class="guide-spot" id="gspot" hidden><div class="gs-ring guide-ring"></div><div class="gs-t guide-tip" id="gspot-t"></div></div>
<div class="hand" id="hand" hidden><div class="hand-in">${HAND}<span class="hand-l" id="hand-l"></span></div></div>
<div class="ftue-layer" id="ftue" hidden><div class="ftue-ring"></div><div class="ftue-card" id="ftue-card"><span class="st" id="ftue-st"></span><span class="tx" id="ftue-tx"></span><button class="ftue-skip" id="ftue-skip"></button></div></div>
<div id="wrap"></div>
<div id="modal"></div>
<div class="sweep" id="sweep"></div>
<div class="slam" id="slam" hidden></div>`;
    const q = (s) => hud.querySelector(s);
    this.el = {
      coins: q('#v-coins'), trips: q('#v-trips'), tripsCell: q('#c-trips'), fever: q('#c-fever'), feverT: q('#t-fever'), feverF: q('#f-fever'),
      up: q('#b-up'), menu: q('#b-menu'), goal: q('#goal'),
      labels: q('#labels'), drop: q('#b-drop'), shelf: q('#b-shelf'), tray: q('#b-tray'), chipN: q('#chip-n'), chipW: q('#chip-w'),
      combo: q('#combo'), comboN: q('#combo-n'), comboC: q('#combo-c'), comboB: q('#combo-b'), banner: q('#banner'), bannerT: q('#banner-t'), bannerS: q('#banner-s'), bannerSt: q('#banner-st'),
      toast: q('#toast'), ftue: q('#ftue'), ftueSt: q('#ftue-st'), ftueTx: q('#ftue-tx'), ftueSkip: q('#ftue-skip'), ftueCard: q('#ftue-card'), hand: q('#hand'), handL: q('#hand-l'), gspot: q('#gspot'), gspotT: q('#gspot-t'), ftueOk: null,
      wrap: q('#wrap'), modal: q('#modal'), sweep: q('#sweep'), slam: q('#slam'), top: q('.top'), row4: q('.row4')
    };
    if (this.edit) return;
    // every button sinks onto its lip on the press and springs back (works with lost lifts: no :active needed)
    this.on(hud, 'pointerdown', (e) => {
      const b = e.target && e.target.closest && e.target.closest('button'); if (!b) return;
      b.classList.add('prs'); clearTimeout(b.prsT); b.prsT = setTimeout(() => b.classList.remove('prs'), 110);
    }, true);
    this.offs.push(onTap(this.el.up, () => this.openModal('upgrades')));
    this.offs.push(onTap(this.el.menu, () => this.openModal('menu')));
    this.offs.push(onTap(this.el.ftueSkip, () => this.endFtue(true)));
    this.lastInput = performance.now();
    // action buttons act on the press itself (no lift needed, so a lost lift or reused pointer id still works)
    const press = (el, fn) => this.on(el, 'pointerdown', (e) => { this.flushTap(); this.dropGesture(); if (e.button > 0) return; this.audio.unlock(); fn(); });
    press(this.el.shelf, () => { if (!this.shift.stack.length) this.toast(T('tapDish')); else this.shelfIt(); });
    press(this.el.drop, () => { if (!this.shift.stack.length) this.toast(T('tapDish')); else this.dropAll(); });
    press(this.el.tray, () => this.setTray(!this.shift.trayOpen));
    press(this.el.fever, () => { if (this.shift.fever.charge >= 1) this.fever(); else this.toast(T('gStack')); });
    this.buildLabels();
    this.applyLang();
  }

  buildLabels() {
    if (this.edit || !this.el) return;
    const n = this.kitchen.cab.n;
    this.el.labels.innerHTML = this.kitchen.k.types.map((t, i) => `<div class="wl" id="wl-${i}" style="--c:${DISHES[t].col};--ci:${inkOn(DISHES[t].col)}" data-k="${t}">${esc(T(t))}</div>`).join('');
    this.cabLabels = []; for (let i = 0; i < n; i++) this.cabLabels.push(this.el.labels.querySelector('#wl-' + i));
    this.el.tray.hidden = !this.kitchen.k.upper;
    this.layoutWorldUi();
  }

  /** Places world-anchored HUD (cabinet labels, stack buttons, tray handle, combo) after a resize or kitchen change. */
  layoutWorldUi() {
    if (this.edit || !this.el || !this.cabLabels) return;
    const L = LAYOUT, u = this.uiScale();
    this.camera.updateMatrixWorld();
    const xs = this.cabLabels.map((el, i) => { const c = this.kitchen.cabinetRect(i), p = this.project(c.cx, c.y0 - 0.02, c.z + 0.05); el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; return p.x; });
    // four cabinets and a long word (Arabic, French): the highlighted label no longer grows (glow only), and a label
    // that still does not fit between its neighbours shrinks on its own; an end label slides inward to stay on screen
    const tight = this.cabLabels.length >= 4, grow = tight ? 1 : 1.12, step = Math.min(...xs.slice(1).map((x, i) => x - xs[i])) - 6 * u;
    this.el.labels.classList.toggle('tight', tight);
    for (const el of this.cabLabels) { el.style.fontSize = ''; const w = el.offsetWidth * grow; if (w > step && step > 0) el.style.fontSize = Math.max(8, parseFloat(getComputedStyle(el).fontSize) * (step / w) * 0.97) + 'px'; }
    this.cabLabels.forEach((el, i) => { const hw = el.offsetWidth * grow / 2 + 8; el.style.left = Math.min(this.W - hw, Math.max(hw, xs[i])) + 'px'; });
    const sb = this.project(L.stack.x, L.islandTop + 0.5, L.stack.z), edge = this.project(-0.95, L.islandTop + 0.5, L.stack.z), edgeR = this.project(0.95, L.islandTop + 0.5, L.stack.z);
    const m = 8; // edge margin on the 8 px grid at every phone size, like the HUD's --m
    // one layout for every language: Arabic flips only its text, never the controls (owner, 4 Dec)
    const left = this.el.drop, right = this.el.shelf;
    // Drop, Upper Tray and SHELF IT! sit in one action bar along the bottom edge; the chips sit beside the stack.
    const by = this.H - m - 26 * u;
    for (const el of [left, right, this.el.tray]) { el.style.top = by + 'px'; el.style.maxWidth = ''; }
    const side = Math.max(m, (this.W - 420 * u) / 2); // wide screens keep the bar under the HUD's width
    left.style.left = side + 'px'; left.style.right = 'auto';
    right.style.right = side + 'px'; right.style.left = 'auto';
    this.el.tray.style.right = 'auto'; this.el.tray.style.transform = 'translate(-50%,-50%)';
    const lc = Math.max((m + edge.x) / 2, edge.x - 64 * u), rc = Math.min((edgeR.x + this.W - m) / 2, edgeR.x + 64 * u);
    this.el.chipN.style.left = rc + 'px'; this.el.chipN.style.top = (sb.y - 12 * u) + 'px';
    this.el.chipW.style.left = lc + 'px'; this.el.chipW.style.top = (sb.y - 12 * u) + 'px';
    const cb = this.project(0, L.cabBottom - 0.5, L.cabFront);
    const lb = Math.max(0, ...this.cabLabels.map((el) => el.offsetTop + el.offsetHeight));
    this.labelY = Math.max(cb.y, lb + 8 * u);
    this.el.combo.style.top = this.labelY + 'px';
    this.el.banner.style.top = this.labelY + 'px'; // 8 px under the cabinet labels, never over them
    // Toasts sit under the HUD when the wall above the cabinets has room; on short screens the cabinets touch the HUD,
    // so they drop to the drawer's back rim, under the island (and under the load-clear card when it shows).
    const ct = this.project(0, L.cabTop + 0.06, L.cabFront).y, th = this.el.toast.offsetHeight || 38 * u;
    this.toastHigh = this.hudBottom() + 8 * u + th + 4 * u <= ct;
    this.toastLowY = this.project(0, L.islandTop, L.islandFront).y + 4 * u;
    this.trayKey = '';
    this.placeTray();
  }

  /** Places Upper Tray in the bottom bar: between Drop and SHELF IT! while both show, on the free side while one shows,
   * else mid-screen. */
  placeTray() {
    const e = this.el; if (!e || e.tray.hidden) return;
    const both = !e.drop.hidden && !e.shelf.hidden, key = both + '|' + e.drop.hidden + '|' + e.shelf.hidden + '|' + this.W + '|' + getLang();
    if (this.trayKey === key) return; this.trayKey = key;
    const r0 = this.root.getBoundingClientRect(), m = 8, g = 8 * this.uiScale();
    let cx = this.W / 2, room = this.W - 2 * m;
    if (both) { const a = e.drop.getBoundingClientRect(), b = e.shelf.getBoundingClientRect(); const l = Math.min(a.right, b.right) - r0.left, r = Math.max(a.left, b.left) - r0.left; cx = (l + r) / 2; room = r - l - 2 * g; }
    else if (!e.drop.hidden || !e.shelf.hidden) {
      // only one of the pair shows: Upper Tray takes the free side of the bar, never over the button that shows
      const b = (e.shelf.hidden ? e.drop : e.shelf).getBoundingClientRect();
      cx = e.shelf.hidden ? (b.right - r0.left + this.W - m) / 2 : (m + b.left - r0.left) / 2;
      room = (e.shelf.hidden ? this.W - m - (b.right - r0.left) : b.left - r0.left - m) - 2 * g;
    }
    e.tray.style.left = cx + 'px';
    // a long label (Spanish "Bandeja alta") never runs under Drop or SHELF IT!: the button's text shrinks to its gap
    e.tray.style.fontSize = '';
    const w = e.tray.offsetWidth;
    if (w > room && room > 0) e.tray.style.fontSize = Math.max(8, parseFloat(getComputedStyle(e.tray).fontSize) * (room / w) * 0.97) + 'px';
  }

  hudBottom() {
    if (!this.el) return 0;
    const r = this.el.row4.getBoundingClientRect(), r0 = this.root.getBoundingClientRect();
    return r.bottom - r0.top;
  }

  setText(el, s) { if (this.txt.get(el) !== s) { this.txt.set(el, s); el.textContent = s; this.fit(el); } }
  setHtml(el, s) { if (this.txt.get(el) !== s) { this.txt.set(el, s); el.innerHTML = s; } }
  setCls(el, c, on) { const k = c + '#'; const key = el; const m = this.cls || (this.cls = new Map()); const id = (m.get(key) || {}); if (id[k] === on) return; id[k] = on; m.set(key, id); el.classList.toggle(c, on); }
  setHidden(el, h) { if (el.hidden !== h) el.hidden = h; }
  /** Shrinks the font of a text node that overflows its box (only when its text changes). */
  fit(el) {
    if (el.style.fontSize) el.style.fontSize = '';
    if ((el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1) || !el.clientWidth) return;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    // too wide: scale by the width; a wrapped line that runs out of height: by the square root (wrapping reflows)
    const k = Math.min(el.clientWidth / el.scrollWidth, Math.sqrt(el.clientHeight / Math.max(1, el.scrollHeight)));
    el.style.fontSize = Math.max(8, fs * k * 0.97) + 'px';
  }

  refreshHud() {
    const sh = this.shift, e = this.el, s = this.s;
    this.root.classList.toggle('panel-open', !!this.modal || this.wrapOpen); // the HUD behind a sheet fades back
    this.countUp('coins', e.coins, s.coins, '#c-coins');
    this.countUp('trips', e.trips, Math.max(0, sh.trips), '#c-trips');
    this.setCls(e.tripsCell, 'low', sh.phase === 'play' && sh.trips <= 1 && !sh.fever.on);
    const f = sh.fever;
    const ready = !f.on && f.charge >= 1;
    this.setCls(e.fever, 'ready', ready); this.setCls(e.fever, 'on', f.on);
    this.setText(e.feverT, f.on ? T('feverActive', { s: Math.ceil(f.t) }) : ready ? T('feverReady') : `${T('fever')} ${Math.floor(f.charge * 100)}%`);
    const fk = f.on ? f.t / f.dur : f.charge;
    const fq = Math.round(fk * 50) / 50;
    if (this.txt.get(e.feverF) !== fq) { this.txt.set(e.feverF, fq); e.feverF.style.transform = `scaleX(${fq})`; e.fever.style.setProperty('--fk', f.on ? 1 : fq); }
    const vs = vaultStatus(s, Date.now(), this.cfg);
    const rinse = s.vault.frenzyLeft > 0;
    this.setCls(e.menu, 'hi', vs === 'ready'); // a ready vault lights the Menu button (its Vault tile glows inside)
    if (this.modal === 'menu' && (this.menuKey || '') !== this.menuState()) this.renderModal(); // live timer / rank
    this.setCls(this.root, 'dsf-rinse', rinse);
    const canUp = UPGRADES.some((u) => { const c = upgradeCost(s, u.id); return c !== null && s.coins >= c; });
    this.setCls(e.up, 'hi', canUp && s.shiftsCleared >= 1);
    const gt = this.goalText(canUp, ready);
    if (this.txt.get(e.goal) !== gt && this.txt.has(e.goal)) { const g = e.goal.parentNode; g.classList.remove('new'); void g.offsetWidth; g.classList.add('new'); }
    this.setText(e.goal, gt);
    // stack controls
    const has = sh.stack.length > 0 && sh.phase === 'play';
    // the bar stays on screen; with no stack its buttons rest in a plain style and a press says what to do first
    const bar = sh.phase === 'play' && !this.wrapOpen;
    this.setHidden(e.drop, !bar || !has); this.setHidden(e.shelf, !bar); // Drop shows only when there is a stack to drop
    const chips = bar && has && !this.ftue; // the tutorial card owns that band while it shows
    this.setHidden(e.chipN, !chips); this.setHidden(e.chipW, !chips); // stack value and wobble chips beside the stack
    this.setCls(e.drop, 'idle', !has); this.setCls(e.shelf, 'idle', !has);
    if (!has) this.setCls(e.shelf, 'go', false);
    if (has) {
      const v = stackValue(sh, this.mods, this.cfg);
      this.setText(e.chipN, `×${v.m} · ${T('pcs', { n: v.n })}`);
      const wl = sh.fever.on ? 0 : stackHeight(sh) > this.mods.safeHeight ? Math.max(1, wobbleLevel(sh, this.cfg)) : wobbleLevel(sh, this.cfg);
      this.setText(e.chipW, wl ? T('wobbleWarn') : T('safe'));
      this.setCls(e.chipW, 'w1', wl === 1); this.setCls(e.chipW, 'w2', wl === 2);
      this.setCls(e.shelf, 'go', this.ftue === 2 || wl > 0 || sh.fever.on);
    }
    this.rumble(has && bar && !this.modal && !this.away && !sh.fever.on && stackHeight(sh) > this.mods.safeHeight && wobbleLevel(sh, this.cfg) === 2);
    if (this.kitchen.k.upper) {
      const up = sh.slots.slice(LOWER).some(Boolean);
      this.setHidden(e.tray, !up && !sh.trayOpen);
      this.setCls(e.tray, 'on', sh.trayOpen);
      this.placeTray();
    }
    if (this.cabLabels) {
      const ci = sh.stack.length ? sh.types.indexOf(sh.stackType) : -1;
      this.cabLabels.forEach((el, i) => this.setCls(el, 'hot', i === ci || i === this.pulseCab));
    }
    if (this.ftue) this.placeFtue(); else this.guide();
  }

  /** HUD numbers roll to their new value (0.55 s ease-out) with a soft tick; a gain or loss bumps the pill, flips its
   * icon and shows +N / -N on its label. */
  countUp(key, el, to, cellSel) {
    const c = this.cnt[key] || (this.cnt[key] = { shown: to, from: to, to, t0: 0 });
    const now = performance.now();
    if (to !== c.to) {
      const d = to - c.to, at = d > 0 && key === 'coins' && this.coinLand > now ? this.coinLand : now; // coins count up as the flying coins land
      c.from = c.shown; c.to = to; c.t0 = at;
      const cell = this.root.querySelector(cellSel);
      const fire = () => { if (this.destroyed) return; const k = d > 0 ? 'bump' : 'hurt'; cell.classList.remove('bump', 'hurt'); void cell.offsetWidth; cell.classList.add(k); this.delta(cell, d); };
      if (cell) { if (at > now) setTimeout(fire, at - now); else fire(); }
    }
    if (c.shown !== c.to) {
      const k = Math.max(0, Math.min(1, (now - c.t0) / 550)), v = Math.round(c.from + (c.to - c.from) * easeOutCubic(k));
      if (v !== c.shown && key === 'coins' && now - (this.tickT || 0) > 70) { this.tickT = now; this.audio.kit('tick', 0.12, 1 + 0.4 * k); }
      c.shown = v;
    }
    this.setText(el, fmt(c.shown));
  }
  /** The pill's small label shows the change (+N in mint, -N in coral) for a second, in place: nothing floats over
   * the number or the tile row. */
  delta(cell, d) {
    const l = cell.querySelector('.lbl'); if (this.edit || !d || !l) return;
    clearTimeout(l.dT); l.classList.remove('gain', 'loss'); void l.offsetWidth;
    l.textContent = (d > 0 ? '+' : '−') + fmt(Math.abs(d)); l.classList.add(d > 0 ? 'gain' : 'loss');
    l.dT = setTimeout(() => { l.classList.remove('gain', 'loss'); l.textContent = T(l.dataset.k); }, 1100);
  }

  goalText(canUp, ready) {
    const sh = this.shift, s = this.s;
    if (this.wrapOpen) return T('gWrap');
    if (sh.fever.on) return T('gFeverOn');
    if (ready) return T('gFever');
    if (sh.stack.length) return T('gShelf', { t: T(sh.stackType) });
    if (this.kitchen.k.upper && !sh.trayOpen && sh.slots.slice(LOWER).some(Boolean) && !sh.slots.slice(0, LOWER).some(Boolean)) return T('gTray');
    if (this.lgoal && !this.lgoal.done) return this.goalLine();
    if (canUp && s.shiftsCleared >= 1) return T('gUpgrade');
    const nk = nextKitchen(s);
    if (nk && s.shiftsCleared >= 1) return T('gKitchen', { k: T('k' + nk.id), c: fmt(Math.min(s.coins, nk.cost)), n: fmt(nk.cost) });
    return s.shiftsCleared ? T('gFree') : T('gStack');
  }

  applyLang() {
    if (this.edit || !this.el) return;
    this.root.dir = 'ltr'; this.root.classList.toggle('txt-rtl', isRTL()); // RTL text, LTR layout
    document.documentElement.lang = getLang();
    for (const n of this.hud.querySelectorAll('[data-k]')) { const s = T(n.dataset.k); if (n.textContent !== s) { n.textContent = s; } }
    this.el.ftueSkip.textContent = T('skip');
    this.txt.clear(); this.cls && this.cls.clear();
    for (const n of this.hud.querySelectorAll('.one,.lbl,.tl')) this.fit(n);
    if (this.ftue) this.setFtue(this.ftue);
    if (this.modal) this.renderModal();
    this.renderWrap();
    this.fitCamera(); this.layoutWorldUi();
  }
  cycleLang() {
    const cur = getLang(), next = LANGS[(LANGS.indexOf(cur) + 1) % LANGS.length];
    this.s.lang = next; setLang(next); this.audio.ui(); this.applyLang(); this.save();
  }
  /** One short, warm chef remark on the shift card, written for this run's numbers in the player's language. Optional:
   * the card is complete without it, so any failure or a slow reply (5 s) just leaves it out. */
  askChef() {
    if (typeof lib === 'undefined' || typeof lib.llm !== 'function' || this.edit) return;
    const sh = this.shift, id = this.shiftNo, name = { en: 'English', ar: 'Arabic', es: 'Spanish', vi: 'Vietnamese', hi: 'Hindi', bn: 'Bengali', id: 'Indonesian', fr: 'French' }[getLang()] || 'English';
    const facts = `Shift ${id}, ${Math.round((1 - dishesLeft(sh) / Math.max(1, sh.total)) * 100)}% of the dishes put away, ${dishesLeft(sh)} left, +${sh.coins} coins, best stack ever ${this.s.bestStack}.`;
    const ask = lib.llm({ messages: [{ role: 'user', content: facts }],
      systemPrompt: `You are the cheerful head chef of a cozy kitchen game where the player stacks dishes from a dishwasher onto shelves. Reply in ${name} with one short encouraging remark about this shift, at most 8 words, no emoji, no quotes.`,
      config: { temperature: 0.9, maxOutputTokens: 40 } });
    Promise.race([ask, new Promise((r) => setTimeout(() => r(null), 5000))]).then((res) => {
      const t = res && typeof res.text === 'string' ? res.text.replace(/["\u201c\u201d]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) : '';
      if (!this.destroyed && t && this.wrapOpen && this.shiftNo === id) { this.chefLine = t; this.renderWrap(); }
    }).catch(() => {});
  }

  /** Low rumble only while the stack is about to spill (coral wobble); stops the moment it is safe or gone. */
  rumble(on) {
    if (typeof lib === 'undefined') { this.rumbling = false; return; }
    const now = performance.now();
    if (on && (!this.rumbling || now - this.rumbleAt > 4000)) { this.rumbleAt = now; lib.haptics.start({ intensity: 0.35, sharpness: 0.3 }); }
    else if (!on && this.rumbling) lib.haptics.stop();
    this.rumbling = on;
  }

  /** First tap arms (3 s); the second wipes the save and restarts in place as a brand-new player (tutorial again,
   * sound on, current language kept). No page reload: the host frame may block it. */
  resetProgress() {
    if (!this.resetArmed) { this.resetArmed = true; this.renderModal(); clearTimeout(this.resetT); this.resetT = setTimeout(() => { this.resetArmed = false; if (this.modal === 'menu') this.renderModal(); }, 3000); return; }
    clearTimeout(this.resetT); this.resetArmed = false;
    this.rumble(false);
    const prevSet = this.s.equippedSet, lang = this.s.lang;
    this.closeModal(); this.endFtue(false); this.wrapOpen = false; this.renderWrap();
    if (this.shift && this.shift.fever.on) { this.audio.setFever(false); this.root.classList.remove('dsf-fever'); }
    this.s = createState(); this.s.lang = lang; ensureDaily(this.s, Date.now()); rollWeek(this.s, Date.now());
    this.rank = null; this.audio.setMuted(false); this.mods = playerMods(this.s, this.cfg);
    if (this.s.equippedSet !== prevSet) this.dishes.setSet(this.s.equippedSet);
    // session leftovers of the old run: sheets, share asks, goals, toasts and counters
    if (this.metaSeen) this.metaSeen.clear();
    this.pendingShare = null; this.pendingSheet = null; this.shareAskAt = -1e9; this.lgoal = null; this.chefLine = ''; this.pendingBanner = null;
    this.toastQ.length = 0; this.toastT = 0; this.toastOut = 0; if (this.el) this.el.toast.hidden = true; this.cnt = {};
    this.switchKitchen(1, false, true); // fresh kitchen and the first-ever shift (one newShift): the tutorial starts
    this.bridge.reset(this.s);
  }

  toggleMute() { this.s.muted = !this.s.muted; this.audio.unlock(); this.audio.setMuted(this.s.muted); this.save(); if (this.modal === 'menu') this.renderModal(); }
  /** Labels of the Menu sheet's tiles that change while it is open (vault timer, weekly place, sound, language). */
  menuState() {
    const s = this.s, rk = Number(this.rank), fl = s.vault.frenzyLeft, vs = vaultStatus(s, Date.now(), this.cfg);
    return [fl > 0 ? `2x ${Math.floor(fl / 60)}:${String(Math.floor(fl % 60)).padStart(2, '0')}` : T('vault'), vs === 'ready' ? 1 : 0,
      rk >= 1 ? '#' + (rk > 9999 ? '9999+' : fmt(rk)) : T('rank'), s.muted ? 1 : 0, getLang()].join('|');
  }

  toast(msg, kind = '') {
    if (this.edit) return;
    const el = this.el.toast;
    if (!el.hidden && el.textContent === msg && this.toastT > 0) { this.toastT = 1.6; return; } // the same message again: keep it up
    if (this.toastQ.some((x) => x.msg === msg)) return;
    // priority queue: warnings (warm) > rewards (cool) > hints; a higher one cuts a lower one short
    const pri = kind === 'warm' ? 2 : kind ? 1 : 0;
    let i = this.toastQ.findIndex((x) => x.pri < pri); if (i < 0) i = this.toastQ.length;
    this.toastQ.splice(i, 0, { msg, kind, pri, at: performance.now() }); if (this.toastQ.length > 4) this.toastQ.length = 4;
    if (!el.hidden && this.toastT > 0.6 && pri > (this.toastPri || 0)) this.toastT = 0.6; // a toast stays readable for >= 1 s
  }
  showToast() {
    const open = this.modal || this.wrapOpen, gi = open ? this.toastQ.findIndex((x) => x.at >= (this.panelAt || 0)) : 0; // play toasts wait for an open sheet; the sheet's own feedback shows
    if (gi < 0) return;
    const t = this.toastQ.splice(gi, 1)[0]; if (!t) return;
    const el = this.el.toast; this.toastPri = t.pri; this.toastCur = t;
    el.innerHTML = svg({ warm: 'alert', cool: 'spark', gold: 'coin' }[t.kind] || 'info') + `<span>${esc(t.msg)}</span>`;
    el.className = 'toast in' + (t.kind ? ' ' + t.kind : ''); el.hidden = false; this.toastT = 1.6;
    this.audio.kit({ cool: 'sparkle', gold: 'coin', warm: 'pop' }[t.kind] || 'tap', 0.2);
    this.placeToast();
  }
  /** A list taller than its box gets a labelled "Scroll for more" hint under it and a fade, both gone at the end. */
  listHints() {
    for (const l of this.el.modal.querySelectorAll('.list')) {
      if (l.scrollHeight <= l.clientHeight + 4) { l.classList.remove('fade'); continue; }
      const h = document.createElement('div'); h.className = 'more-hint'; h.innerHTML = `${svg('down')}<span>${esc(T('scrollMore'))}</span>`;
      l.after(h); l.classList.add('fade');
      const upd = () => { const end = l.scrollTop + l.clientHeight >= l.scrollHeight - 4; h.classList.toggle('gone', end); l.classList.toggle('fade', !end); };
      l.addEventListener('scroll', upd, { passive: true }); upd();
    }
  }
  /** A toast sits under the HUD (or under a top tutorial card); while a menu or card is open it sits over the dim, just
   * below that panel (or above it when there is no room), never behind it. */
  placeToast() {
    const el = this.el.toast; if (el.hidden) return;
    const u = this.uiScale(), panel = this.el.modal.querySelector('.modal') || this.el.wrap.querySelector('.modal'); // a menu can sit over the wrap card
    el.classList.toggle('over', !!panel);
    let top;
    if (panel) {
      const r = panel.getBoundingClientRect(), r0 = this.root.getBoundingClientRect(), h = el.offsetHeight;
      const below = r.bottom - r0.top + 16 * u;
      top = below + h <= this.H - 8 * u ? below : Math.max(8 * u, r.top - r0.top - 16 * u - h);
    } else {
      const c = this.el.ftueCard, card = this.ftue && !this.el.ftue.hidden && !c.classList.contains('bot');
      if (this.toastHigh) top = card && c.offsetTop < this.H / 3 ? c.offsetTop + c.offsetHeight + 8 * u : this.hudBottom() + 8 * u;
      else top = Math.max(this.toastLowY, ...[this.el.banner, this.el.combo].map((b) => b.hidden ? 0 : b.offsetTop + b.offsetHeight + 8 * u),
        card && c.offsetTop < this.toastLowY ? c.offsetTop + c.offsetHeight + 8 * u : 0);
    }
    el.style.top = this.freeY(el, top) + 'px';
  }
  /** A play toast still showing when a sheet opens goes back to the queue and returns after the sheet closes. */
  parkToast() {
    const el = this.el && this.el.toast, t = this.toastCur;
    if (!el || el.hidden || !t || this.toastT <= 0.2) return;
    this.toastQ.unshift({ ...t, at: 0 }); el.hidden = true; this.toastT = 0; this.toastOut = 0;
  }
  /** One notice manager: moves a notice (toast) down past anything it would cover or hide under (HUD, labels, banner,
   * combo pop, title slam, tutorial card, hand, action bar), or up when there is no room below. */
  freeY(el, top) {
    if (!el.offsetHeight) return top;
    const u = this.uiScale(), r0 = this.root.getBoundingClientRect(), h = el.offsetHeight, w = el.offsetWidth, x0 = this.W / 2 - w / 2, x1 = x0 + w;
    const bl = [];
    for (const n of this.hud.querySelectorAll('.top,.row4,#labels>*,#banner,#combo,#slam,#ftue-card,#gspot,#hand,#b-drop,#b-shelf,#b-tray,#chip-n,#chip-w,#wrap .modal,#modal .modal')) {
      if (n === el || n.hidden || n.closest('[hidden]')) continue; const r = n.getBoundingClientRect(); if (!r.width || r.right - r0.left < x0 || r.left - r0.left > x1) continue;
      bl.push([r.top - r0.top, r.bottom - r0.top]);
    }
    const hit = (y) => bl.find(([a, b]) => y < b + 4 * u && y + h > a - 4 * u);
    let y = top, b;
    for (let i = 0; i < 12 && (b = hit(y)); i++) y = b[1] + 8 * u;
    if (y + h <= this.H - 8 * u) return y;
    y = top; for (let i = 0; i < 12 && (b = hit(y)); i++) y = b[0] - 8 * u - h;
    return Math.max(8 * u, y);
  }
  /** Banner over the play area; with stars (1-3) it also shows a star row labelled with the trips left. */
  banner(title, sub, stars = 0, trips = 0) {
    if (this.edit) return;
    const e = this.el; e.bannerT.textContent = title; e.bannerS.textContent = sub; e.banner.hidden = false;
    e.bannerSt.hidden = !stars;
    if (stars) e.bannerSt.innerHTML = [0, 1, 2].map((i) => `<svg class="star${i < stars ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>`).join('') + `<span class="stl">${esc(T('tripsLeft'))}</span><b class="stn">${fmt(Math.max(0, trips))}</b>`;
    e.banner.classList.remove('in'); void e.banner.offsetWidth; e.banner.classList.add('in'); this.bannerT = 1.4;
    for (let i = 0; i < stars; i++) setTimeout(() => { if (!this.destroyed) this.audio.kit('sparkle', 0.25, 1 + i * 0.25); }, 150 + i * 140);
    this.placeCombo(); this.placeToast();
  }
  /** The combo pop sits under the cabinet labels, or under the banner while one shows, never behind it. */
  placeCombo() {
    const e = this.el, u = this.uiScale();
    e.combo.style.top = (e.banner.hidden ? this.labelY : e.banner.offsetTop + e.banner.offsetHeight + 8 * u) + 'px';
  }
  combo(res, fever) {
    if (this.edit) return;
    const e = this.el;
    e.comboN.textContent = `${T(res.label)} ×${res.m}`;
    e.comboC.textContent = `+0 · +0 ${T('coins')}`;
    const t0 = performance.now(), roll = () => { // the score card counts up from zero
      if (this.destroyed || e.combo.hidden) return;
      const k = easeOutCubic(Math.min(1, (performance.now() - t0) / 500));
      e.comboC.textContent = `+${fmt(res.points * k)} · +${fmt(res.coins * k)} ${T('coins')}`;
      if (k < 1) requestAnimationFrame(roll);
    };
    requestAnimationFrame(roll);
    const extra = res.bonusTrip ? T('bonusTrip') : fever ? T('freeTrip') : '';
    e.comboB.textContent = extra; e.comboB.hidden = !extra;
    e.combo.hidden = false; e.combo.classList.remove('pop'); void e.combo.offsetWidth; e.combo.classList.add('pop');
    this.comboT = 1.2;
    this.placeCombo(); this.placeToast();
  }
  hintCab(type, msg) {
    const ci = this.shift.types.indexOf(type);
    this.pulseCab = ci; this.pulseT = 0.9;
    const el = this.cabLabels && this.cabLabels[ci];
    if (el) { el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); }
    this.toast(msg);
  }
  /** Title slam (FEVER!): drops in big, lands with a bounce and a warm screen-edge pulse, gone in 1.2 s; never takes taps. */
  slam(msg) {
    if (this.edit || !this.el) return;
    const e = this.el.slam; e.textContent = msg; e.hidden = false;
    e.style.fontSize = Math.min(44, Math.floor(560 / Math.max(1, [...msg].length))) * this.uiScale() + 'px'; // long words fit the width
    e.classList.remove('go'); this.root.classList.remove('dsf-fpulse'); void e.offsetWidth; e.classList.add('go'); this.root.classList.add('dsf-fpulse');
    e.style.top = Math.round(this.hudBottom() + 20 * this.uiScale()) + 'px'; // over the back shelf, clear of the HUD, labels and combo card
    this.audio.kit('impact', 0.3, 0.8);
    clearTimeout(this.slamT); this.slamT = setTimeout(() => { if (!this.destroyed) { e.hidden = true; this.root.classList.remove('dsf-fpulse'); } }, 1200);
  }
  flyCoins(n) {
    if (this.edit || !this.el) return;
    const to = this.root.querySelector('#c-coins').getBoundingClientRect(), r0 = this.root.getBoundingClientRect();
    const from = this.project(LAYOUT.stack.x, LAYOUT.islandTop + 1, LAYOUT.stack.z);
    this.coinLand = performance.now() + 760;
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div'); c.className = 'coinfly'; c.innerHTML = svg('coin');
      this.hud.appendChild(c);
      const u = this.uiScale(), dx = ((i + 0.5) / n - 0.5) * 220 * u + (Math.random() - 0.5) * 24 * u, up = (90 + Math.random() * 50) * u;
      const a = c.animate([ // a fountain: coins burst up and out of the stack, hang, then stream to the coin counter
        { transform: `translate(${from.x}px,${from.y}px) scale(.5) rotate(0deg)`, opacity: 0 },
        { transform: `translate(${from.x + dx * 0.6}px,${from.y - up}px) scale(1.25) rotate(160deg)`, opacity: 1, offset: 0.32, easing: 'cubic-bezier(.3,0,.6,1)' },
        { transform: `translate(${from.x + dx}px,${from.y - up * 0.8}px) scale(1.1) rotate(260deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${to.left - r0.left + 10 * u}px,${to.top - r0.top + 10 * u}px) scale(.8) rotate(540deg)`, opacity: 0.9 }
      ], { duration: 820 + i * 55, delay: i * 25, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'backwards' });
      a.onfinish = () => c.remove();
    }
    setTimeout(() => { if (!this.destroyed) this.audio.coins(Math.min(6, n)); }, 600);
  }

  // ---------- tutorial ----------
  setFtue(step) {
    const prev = this.ftue; this.ftue = step;
    const e = this.el;
    e.ftue.hidden = false;
    e.ftueSt.innerHTML = `<span class="fp">${[1, 2, 3].map((i) => `<i class="${i < step ? 'ok' : i === step ? 'on' : ''}"></i>`).join('')}</span><b class="num">${step}/3</b>`;
    e.ftueTx.textContent = step === 1 ? T('ftue1') : step === 2 ? T('ftue2', { t: T(this.shift.stackType || 'plate') }) : T('ftue3');
    this.placeFtue(true);
    if (prev && step > prev) this.ftueCheer(false);
  }
  placeFtue(force) {
    const e = this.el, u = this.uiScale();
    let x = this.W / 2, y = this.H / 2, rad = 80 * u, cardTop = this.labelY;
    if (this.ftue === 1) {
      const ids = this.shift.slots.map((d, i) => (d && d.type === (this.shift.stackType || 'plate') && i < LOWER ? i : -1)).filter((i) => i >= 0).slice(0, 3);
      if (ids.some((i) => this.views[i])) {
        let sx = 0, sy = 0, mx = 0;
        const ps = ids.map((i) => { const v = this.views[i]; return v ? this.project(v.x, v.y, v.z) : null; }).filter(Boolean);
        for (const p of ps) { sx += p.x; sy += p.y; }
        x = sx / ps.length; y = sy / ps.length;
        for (const p of ps) mx = Math.max(mx, Math.hypot(p.x - x, p.y - y));
        rad = mx + 44 * u;
      }
      cardTop = this.labelY + 8 * u;
    } else if (this.ftue === 2) {
      const ci = Math.max(0, this.shift.types.indexOf(this.shift.stackType));
      const c = this.kitchen.cabinetRect(ci), p = this.project(c.cx, (c.y0 + c.y1) / 2, c.z), pt = this.project(c.cx, c.y1, c.z);
      // the ring hugs the cabinet and stays whole on screen; the label under it stays readable (labels sit above the dim)
      const ringR = Math.max(24 * u, Math.min(p.y - pt.y + 6 * u, p.x - 12 * u, this.W - p.x - 12 * u));
      x = p.x; y = p.y; rad = ringR / 0.85;
      cardTop = this.project(0, LAYOUT.rack.y, LAYOUT.rack.z0).y;
    } else {
      e.ftue.style.background = 'none';
      cardTop = this.hudBottom() + 8 * u;
    }
    this.ftueHand();
    const key = `${this.ftue}|${Math.round(x)}|${Math.round(y)}|${Math.round(rad)}|${Math.round(cardTop)}`;
    if (!force && this.txt.get(e.ftue) === key) return;
    this.txt.set(e.ftue, key);
    if (this.ftue !== 3) e.ftue.style.background = '';
    e.ftue.querySelector('.ftue-ring').hidden = this.ftue === 3;
    e.ftue.style.setProperty('--fx', x + 'px'); e.ftue.style.setProperty('--fy', y + 'px'); e.ftue.style.setProperty('--fr', rad + 'px');
    const bot = this.ftue === 2;
    e.ftueCard.classList.toggle('bot', bot);
    e.ftueCard.style.top = bot ? '' : cardTop + 'px';
  }
  /** The tutorial's hand: on step 1 it taps the next matching dish, on step 2 it swipes from the stack up to its shelf,
   * on step 3 it taps the next dish that grows the stack. It follows its target live. */
  ftueHand() {
    const sh = this.shift;
    if (this.ftue === 2) return this.handSwipe();
    const t = sh.stack.length ? sh.stackType : this.ftue === 1 ? (sh.stackType || 'plate') : null;
    return this.handTap(t);
  }
  /** Points the hand at the nearest-to-hand dish of type t (any dish when t is null); false when there is none. */
  handTap(t) {
    const sh = this.shift;
    const ok = (d, j) => d && this.views[j] && j < LOWER && (!t || d.type === t || (d.type === 'gold' && t === 'plate'));
    let best = null; // the match highest on screen, so the hand stays clear of the bottom buttons
    sh.slots.forEach((d, j) => { if (!ok(d, j)) return; const v = this.views[j], p = this.project(v.x, v.y + 0.05, v.z); if (!best || p.y < best.y) best = p; });
    if (!best) { this.el.hand.hidden = true; return false; }
    const flip = best.y > this.H - 150 * this.uiScale(); // too low for the hand under the finger: it comes from above
    this.showHand('tap' + (flip ? ' flip' : ''), best.x, best.y, 0, 0, T('hTap'));
    return true;
  }
  /** The hand drags from the top of the stack to the shelf it belongs on. */
  handSwipe() {
    const sh = this.shift; if (!sh.stack.length) { this.el.hand.hidden = true; return false; }
    const ci = Math.max(0, sh.types.indexOf(sh.stackType)), c = this.kitchen.cabinetRect(ci);
    const b = this.stackBase(), a = this.project(b.x, b.y + 0.3, b.z), p = this.project(c.cx, (c.y0 + c.y1) / 2, c.z);
    this.showHand('swipe', a.x, a.y, p.x - a.x, p.y - a.y, T('hSwipe'));
    return true;
  }
  showHand(mode, x, y, dx, dy, label) {
    const h = this.el.hand, key = `${mode}|${Math.round(x)}|${Math.round(y)}|${Math.round(dx)}|${Math.round(dy)}`;
    if (h.hidden) h.hidden = false;
    this.setText(this.el.handL, label);
    if (this.txt.get(h) === key) return;
    this.txt.set(h, key);
    h.className = 'hand ' + mode + (x > this.W * 0.55 ? ' lsd' : ''); this.handXY = [x, y];
    h.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
    h.style.setProperty('--dx', Math.round(dx) + 'px'); h.style.setProperty('--dy', Math.round(dy) + 'px');
  }
  /** Always-on guidance after the tutorial: 6 s without a touch in play brings the hand back on the next useful move. */
  guide() {
    if (this.edit || !this.el) return;
    const sh = this.shift, idle = performance.now() - (this.lastInput || 0) > 6000;
    if (!idle || this.modal || this.wrapOpen || sh.phase !== 'play' || !this.s.ftueDone) { if (!this.el.hand.hidden) this.el.hand.hidden = true; this.setHidden(this.el.gspot, true); return; }
    const shown = sh.stack.length >= 3 ? this.handSwipe() : this.handTap(sh.stack.length ? sh.stackType : null);
    // still stuck after 15 s: a soft spotlight rings the hand's target and one sentence says the move (taps pass through)
    const big = shown && performance.now() - this.lastInput > this.cfg.input.guideSpotMs && this.handXY;
    this.setHidden(this.el.gspot, !big);
    if (big) {
      this.el.gspot.style.transform = `translate3d(${Math.round(this.handXY[0])}px,${Math.round(this.handXY[1])}px,0)`;
      this.setCls(this.el.gspot, 'low', this.handXY[1] > this.H * 0.55);
      this.setText(this.el.gspotT, sh.stack.length >= 3 ? T('tipShelf') : T('tipStack')); // advice, not the goal line again
      { // keep the tip on screen: shift it from the hand's centre when the hand sits near an edge
        const tw = this.el.gspotT.offsetWidth, m = 8, x = this.handXY[0];
        const dx = Math.max(m - (x - tw / 2), Math.min(0, this.W - m - (x + tw / 2)));
        this.el.gspotT.style.setProperty('--dx', `${Math.round(dx)}px`);
      }
    }
  }
  /** A step done: the card pops with a check stamp, a sparkle and a chime; the last one also slams a title and confetti. */
  ftueCheer(last) {
    const e = this.el, c = e.ftueCard;
    if (last) { this.slam(T('ftueDone')); this.audio.kit('upgrade', 0.25, 1.2); return; }
    c.classList.remove('cheer'); void c.offsetWidth; c.classList.add('cheer');
    const ok = document.createElement('div'); ok.className = 'ftue-ok';
    ok.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#3ab09e"/><path d="M7 12.5l3.2 3.2L17 9" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${esc(T(last ? 'ftueDone' : 'ftueNice'))}</span>`;
    const r = c.getBoundingClientRect(), r0 = this.root.getBoundingClientRect();
    const u = this.uiScale(); // just under a top card, just over a bottom one: never on its text or the buttons
    ok.style.top = Math.round(c.classList.contains('bot') ? r.top - r0.top - 44 * u : r.bottom - r0.top + 8 * u) + 'px';
    this.hud.appendChild(ok); setTimeout(() => ok.remove(), 1100);
    const b = this.stackBase(); this.vfx.glintAt(b.x, b.y + 0.5, b.z, 0.9, '#fff4d6', 0.5);
    this.audio.kit('upgrade', 0.25, last ? 1.2 : 1);
  }
  endFtue(save, done) {
    if (done && this.ftue) { this.ftueCheer(true); const b = this.stackBase(); this.vfx.confetti(b.x, b.y + 1.2, b.z, 26, ['#ffd04a', '#3ab09e', '#ffffff', '#ff9fb3'], 3); }
    this.ftue = 0; this.el.ftue.hidden = true; this.el.hand.hidden = true; this.lastInput = performance.now();
    if (save) { this.s.ftueDone = true; this.save(); }
  }

  // ---------- wrap card ----------
  renderWrap() {
    if (this.edit || !this.el) return;
    if (!this.wrapOpen) { this.el.wrap.innerHTML = ''; this.placeToast(); return; }
    const sh = this.shift, pct = Math.round((1 - dishesLeft(sh) / Math.max(1, sh.total)) * 100);
    const tripC = upgradeCost(this.s, 'trips'), can = tripC !== null && this.s.coins >= tripC;
    // out of trips: the near miss, the one habit that fixes it, and the Extra Trips upgrade (always shown, with what it
    // costs and how to earn it when it is not affordable yet)
    const left = dishesLeft(sh);
    this.el.wrap.innerHTML = `<div class="modal-bg"><div class="modal" role="dialog">
      <div class="modal-title">${esc(T('shiftWrap', { p: pct }))}</div>
      ${this.chefLine ? `<div class="wrap-chef">${esc(this.chefLine)}</div>` : ''}
      <div class="wrap-stats"><div class="stat"><span>${esc(T('coins'))}</span><b class="num">+${fmt(sh.coins)}</b></div>
      <div class="stat"><span>${esc(T('weekScore'))}</span><b class="num">${fmt(this.s.weeklyScore)}</b></div></div>
      ${this.wrapMeta()}
      ${left ? `<div class="wrap-hint"><b>${esc(left <= Math.max(3, sh.total * 0.2) ? T('wrapLeft', { n: left }) : T('wrapLeftN', { n: left }))}</b><span>${esc(T('wrapTip'))}</span></div>` : ''}
      ${tripC !== null ? `<div class="wrap-up${can ? ' can' : ''}"><button class="big-btn alt${can ? '' : ' off'}" id="w-up">${svg('up')}<span>${esc(T('up_trips'))}</span><span class="cost">${svg('coin')}<span class="num">${fmt(tripC)}</span></span></button>${can ? '' : `<div class="wrap-earn">${esc(T('wrapEarn', { n: fmt(tripC - this.s.coins) }))}</div>`}</div>` : ''}
      <button class="big-btn" id="w-next">${esc(T('nextLoad'))}</button>
      <button class="big-btn alt brag" id="w-share">${svg('share')}<span>${esc(T('share'))}</span><span class="brag-n">${svg('plate')}<span class="num">${Math.max(1, this.s.bestStack)}</span></span></button>
    </div></div>`;
    this.placeToast();
    if (this.wrapFresh) { const bg = this.el.wrap.firstElementChild; bg.classList.add('enter'); for (const b of bg.querySelectorAll('.stat .num')) this.rollNum(b); }
    onTap(this.el.wrap.querySelector('#w-next'), () => this.nextLoad());
    this.outside(this.el.wrap, () => this.nextLoad());
    const up = this.el.wrap.querySelector('#w-up');
    if (up) onTap(up, () => { if (!can) { this.haptic('warning'); this.toast(T('wrapEarn', { n: fmt(tripC - this.s.coins) })); this.audio.kit('error', 0.2); return; } if (buyUpgrade(this.s, 'trips')) { this.haptic('success'); this.mods = playerMods(this.s, this.cfg); this.audio.arpeggio(); this.toast(T('upgraded', { u: T('up_trips'), n: this.s.upgrades.trips }), 'cool'); this.save(); } this.renderWrap(); });
    onTap(this.el.wrap.querySelector('#w-share'), () => this.share());
  }

  /** Session-end pull (owner rule: always one more step in view): how close this load came to the record stack, the
   * next kitchen as a filling bar, and tomorrow's gift once today's is claimed. Honest numbers only. */
  wrapMeta() {
    const sh = this.shift, s = this.s, n = sh.bestN || 0, out = [];
    if (n) out.push(`<div class="wrap-rec${sh.newRec ? ' new' : ''}">${esc(sh.newRec ? T('wrapRecNew', { n }) : T('wrapRec', { n, d: Math.max(1, s.bestStack + 1 - n) }))}</div>`);
    const nk = nextKitchen(s);
    if (nk) { const c = Math.min(s.coins, nk.cost), k = Math.round(c / nk.cost * 100);
      out.push(`<div class="wrap-bar"><span>${esc(T('gKitchen', { k: T('k' + nk.id), c: fmt(c), n: fmt(nk.cost) }))}</span><i><b style="width:${k}%"></b></i></div>`); }
    if (!this.chefLine && vaultStatus(s, Date.now(), this.cfg) === 'wait' && s.vault.streak) out.push(`<div class="wrap-tmr">${esc(T('wrapTmr', { n: s.vault.streak + 1, c: fmt(vaultReward(s.vault.streak + 1, this.cfg)) }))}</div>`);
    return out.join('');
  }
  /** Counts a number label up from 0 to its value in 0.6 s (eased), keeping its prefix and formatting. */
  rollNum(el) {
    const txt = el.textContent, to = Number(txt.replace(/[^0-9]/g, '')), pre = txt.startsWith('+') ? '+' : '';
    if (!to) return; const t0 = performance.now();
    const step = (t) => { if (!el.isConnected) return; const k = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + fmt(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); else el.textContent = txt; };
    el.textContent = pre + '0'; requestAnimationFrame(step);
  }

  /** Shares a card. `moment` is the peak that offered it: 'best' (new best stack), 'mega' (mega stack), 'fever' (Sparkle
   * Fever just ended), or none (the wrap card); `n` is the stack it brags about. */
  share(moment = '', n = 0) {
    n = Math.max(1, n || this.s.bestStack);
    const head = moment === 'best' ? T('newBest') : moment === 'mega' ? T('megaStack') : '';
    const text = T('shareText', { n, s: fmt(this.s.weeklyScore) }), title = (head ? head + ' ' : '') + T('shareHead', { n });
    let image = null; try { image = this.shareCard(n, head); } catch (e) { /* the share still goes out with the game's cover */ }
    this.bridge.shareMoment({ image, title: title.slice(0, 48), description: text.slice(0, 120), text: text.slice(0, 140) });
    this.audio.kit('sparkle', 0.3);
  }

  /** Every load from the 2nd has one small goal with a coin reward, rotating kinds and growing with the load number,
   * so each 20-30 s brings a fresh mini-target. Shown in the goal line; a toast and coins when done. */
  pickLoadGoal() {
    this.lgoal = null;
    if (this.edit || this.shiftNo < 2 || !this.s.ftueDone) return;
    const sh = this.shift, no = this.shiftNo, c = Math.min(80, 20 + 5 * no), kind = ['stack', 'combo', 'mega', 'trips'][no % 4];
    const cnt = {}; for (const d of sh.slots) if (d && d.type !== 'gold') cnt[d.type] = (cnt[d.type] || 0) + 1;
    const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    const g = { kind, c, got: 0, done: false };
    if (kind === 'stack') { g.t = top; g.n = Math.min(cnt[top] || 3, 3 + Math.floor(no / 4), this.mods.safeHeight + 1); }
    else if (kind === 'combo') g.n = Math.min(4, 2 + Math.floor(no / 6));
    else if (kind === 'trips') g.n = no < 8 ? 1 : 2;
    this.lgoal = g; this.toast(this.goalLine(), 'cool');
  }
  goalLine() {
    const g = this.lgoal; if (!g) return '';
    return g.kind === 'stack' ? T('lgStack', { n: g.n, d: T(g.t), c: g.c }) : g.kind === 'mega' ? T('lgMega', { c: g.c })
      : g.kind === 'trips' ? T('lgTrips', { n: g.n, c: g.c }) : T('lgCombo', { n: g.n, c: g.c });
  }
  /** Checks the load goal after a shelf (res) or at the load's end (end). */
  checkLoadGoal(res, end) {
    const g = this.lgoal; if (!g || g.done) return;
    let ok = false;
    if (res && g.kind === 'stack') ok = res.type === g.t && res.n >= g.n;
    else if (res && g.kind === 'mega') ok = res.n >= 5;
    else if (res && g.kind === 'combo' && res.n >= 3) ok = ++g.got >= g.n;
    else if (end === 'clear' && g.kind === 'trips') ok = this.shift.trips >= g.n;
    if (!ok) return;
    g.done = true; this.s.coins += g.c; this.flyCoins(5); this.audio.kit('sparkle', 0.3, 1.2);
    this.toast(T('goalDone', { c: g.c }), 'cool'); this.save();
  }
  /** Big moments of the meta game also come to the player: the first time a new kitchen (or an upgrade) is affordable
   * in a session, its sheet opens once after the load, and Close leaves it at that. */
  offerMeta() {
    if (this.edit || this.ftue) return;
    const nk = nextKitchen(this.s), seen = this.metaSeen || (this.metaSeen = new Set());
    if (nk && this.s.coins >= nk.cost && !seen.has('k' + nk.id)) { seen.add('k' + nk.id); this.pendingSheet = 'kitchens'; return; }
    if (!seen.has('up') && UPGRADES.some((u) => { const c = upgradeCost(this.s, u.id); return c !== null && this.s.coins >= c; })) { seen.add('up'); this.pendingSheet = 'upgrades'; }
  }

  /** At a peak moment (new best stack, mega stack, Sparkle Fever over) a Share sheet opens once the celebration has
   * played: a preview of the card, one big Share button and a clear Later. Never shares by itself; Later, X or a tap
   * outside closes it. It opens at the next load break (never mid-tap); mega and fever prompts wait 90 s after the
   * last prompt so it never nags. */
  offerShare(moment, n) {
    if (this.edit || !this.el || this.ftue) return;
    const now = performance.now();
    if (moment !== 'best' && now - (this.shareAskAt || -1e9) < 90000) return;
    this.pendingShare = { moment, n, at: now };
  }
  pumpShare() {
    const p = this.pendingShare; if (!p) return;
    if (this.wrapOpen) { this.pendingShare = null; return; } // the end card carries its own big Share button
    if (this.modal || this.ftue || (this.shift && this.shift.stack.length)) return;
    this.pendingShare = null; this.shareAskAt = performance.now(); this.shareAsk = p; this.openModal('share', true);
  }
  pumpSheets() {
    this.pumpShare();
    const k = this.pendingSheet; if (!k || this.pendingShare) return;
    if (this.wrapOpen || this.modal || this.ftue || (this.shift && this.shift.stack.length)) return;
    this.pendingSheet = null; this.openModal(k, true);
  }

  /** 720x1080 share card: title, a ribbon with the moment, a live shot of the kitchen under sun rays and sparkles, the
   * stack and this week's score, and a "beat it" line. The band y 940-1041 stays clear for the preview's PLAY button.
   * Rendered and copied in one task so the WebGL frame is not blank. Arabic only runs its text right-to-left. */
  shareCard(n, head = '') {
    const W = 720, H = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), rtl = isRTL(), font = (w, px) => `${w} ${px}px "Baloo 2","Baloo Da 2","Baloo Bhaijaan 2","Noto Sans",sans-serif`;
    const fitText = (t, x, y, maxW, w, px, fill, stroke) => { let p = px; c.font = font(w, p); while (c.measureText(t).width > maxW && p > 18) c.font = font(w, --p); if (stroke) { c.lineWidth = Math.max(4, p / 6); c.strokeStyle = stroke; c.lineJoin = 'round'; c.strokeText(t, x, y); } c.fillStyle = fill; c.fillText(t, x, y); };
    const round = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    const star = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.32 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
    c.direction = rtl ? 'rtl' : 'ltr'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ff9f43'); g.addColorStop(0.45, '#ffc977'); g.addColorStop(1, '#f3d9b0'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // sun rays from behind the frame, then a warm glow
    const cx = W / 2, cy = 420; c.save(); c.globalAlpha = 0.22; c.fillStyle = '#fff6d8';
    for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 900, a, a + Math.PI / 18); c.closePath(); c.fill(); }
    c.restore(); const rg = c.createRadialGradient(cx, cy, 60, cx, cy, 460); rg.addColorStop(0, 'rgba(255,248,214,.75)'); rg.addColorStop(1, 'rgba(255,248,214,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H);
    fitText(T('title'), W / 2, 70, W - 80, 800, 62, '#fff', '#a8461b');
    // the kitchen, rendered now and cover-cropped into a framed shot with a drop shadow
    this.present(); const src = this.renderer.domElement, fx = 52, fy = 168, fw = 616, fh = 480;
    const s = Math.max(fw / src.width, fh / src.height), sw = fw / s, sh = fh / s, sx = (src.width - sw) / 2,
      // framed on the counter stack (what the card brags about), not the bottom of the screen
      b0 = this.stackBase(), pb = this.project(b0.x, b0.y + 0.3, b0.z), k = src.height / Math.max(1, this.H),
      sy = Math.min(Math.max(0, src.height - sh), Math.max(0, pb.y * k - sh * 0.3));
    c.save(); c.shadowColor = 'rgba(90,40,10,.45)'; c.shadowBlur = 30; c.shadowOffsetY = 12; c.fillStyle = '#fff4e3'; round(fx - 10, fy - 10, fw + 20, fh + 20, 44); c.fill(); c.restore();
    c.save(); round(fx, fy, fw, fh, 36); c.clip(); c.drawImage(src, sx, sy, sw, sh, fx, fy, fw, fh); c.restore();
    // ribbon across the top of the frame: the moment (new best, mega) or the stack it brags about
    const ry = 150, rw = 560, rx = (W - rw) / 2;
    c.fillStyle = '#9c2f1c'; for (const sx2 of [rx - 34, rx + rw - 26]) { c.beginPath(); c.moveTo(sx2, ry + 12); c.lineTo(sx2 + 60, ry + 12); c.lineTo(sx2 + 60, ry + 82); c.lineTo(sx2, ry + 82); c.lineTo(sx2 + (sx2 < rx ? 18 : 42), ry + 47); c.closePath(); c.fill(); }
    c.fillStyle = '#e0503f'; round(rx, ry, rw, 72, 14); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; round(rx + 8, ry + 6, rw - 16, 22, 10); c.fill();
    fitText(head || T('shareHead', { n }), W / 2, ry + 38, rw - 60, 800, 44, '#fff', '#7a2213');
    // sparkles around the frame
    for (const [x, y, r] of [[60, 190, 22], [662, 236, 28], [36, 600, 18], [690, 560, 20], [140, 690, 14], [600, 120, 16]]) star(x, y, r, '#fffbe6');
    // two stat pills: the stack (big) and this week's score
    const pill = (x, w, label, val, big) => { c.fillStyle = '#4a2a16'; round(x, 710, w, 172, 32); c.fill(); c.fillStyle = big ? '#fff1b8' : '#fff4e3'; round(x, 700, w, 172, 32); c.fill();
      fitText(label, x + w / 2, 742, w - 40, 700, 30, '#7a4a2a'); fitText(val, x + w / 2, 816, w - 40, 800, big ? 86 : 64, '#c4572a', big ? '#fff' : ''); };
    pill(40, 300, T('best'), String(n), true); pill(380, 300, T('weekScore'), fmt(this.s.weeklyScore));
    fitText(T('shareBeat'), W / 2, 912, W - 120, 800, 40, '#fff', '#a8461b');
    return cv;
  }

  // ---------- modals ----------
  /** Opens a sheet. auto = it opened by itself (pumpShare, pumpSheets): only then do presses in its first 0.3 s press
   * nothing on it. A sheet the player tapped open takes the next tap at once (fast tappers, lost-lift reuse mode). */
  openModal(kind, auto = false) {
    if (this.wrapOpen) return;
    this.modal = kind; this.audio.ui(); this.gesture = null; this.panelAt = performance.now(); if (auto) armPanelGuard();
    this.rumble(false);
    this.parkToast();
    if (kind === 'rank') { this.lb = null; this.bridge.getLeaderboard(10, (r) => { this.rank = r; }).then((list) => { this.lb = list; if (this.modal === 'rank') this.renderModal(); }); }
    this.renderModal();
    const bg = this.el.modal.firstElementChild; if (bg) bg.classList.add('enter'); // only a fresh open animates, not a re-render
    this.audio.kit('whoosh', 0.18, 1.3);
  }
  closeModal() { this.leave(this.el.modal); this.modal = null; this.el.modal.innerHTML = ''; this.audio.ui(); this.placeToast(); }
  /** A press on the dim outside an open panel closes it (on the press, so a lost lift still works). The dim covers the
   * whole screen and gameplay ignores presses while a panel is open, so nothing underneath fires. Armed 0.4 s after the
   * panel opens, so a tap that was meant for the game as the panel appeared does not skip it. */
  outside(host, fn) {
    const bg = host.firstElementChild; if (!bg || this.edit) return;
    bg.addEventListener('pointerdown', (e) => {
      if (e.target !== bg || e.button > 0 || performance.now() - (this.panelAt || 0) < 400) return;
      e.preventDefault(); this.gesture = null; fn();
    });
  }
  /** Plays a closing panel's exit (fade + shrink, 0.14 s) on an inert copy, so the real layer is free at once. */
  leave(host) {
    const bg = host.firstElementChild; if (!bg || this.edit) return;
    const c = bg.cloneNode(true); c.classList.remove('enter'); c.classList.add('leave'); c.removeAttribute('id');
    for (const n of c.querySelectorAll('[id],[data-a]')) { n.removeAttribute('id'); n.removeAttribute('data-a'); }
    host.after(c); setTimeout(() => c.remove(), 160);
  }

  renderModal() {
    const s = this.s, kind = this.modal;
    if (!kind) return;
    let title = '', body = '';
    const head = { kitchens: 'home', upgrades: 'up', sets: 'palette', rank: 'trophy', vault: 'vault', menu: 'menu', share: 'share' }[kind];
    const row = (sw, name, sub, btn, on, extra = '', id = '', st = '') => `<div class="row${on ? ' on' : ''}${st ? ' ' + st : ''}${id && id === this.gotRow ? ' got' : ''}">${sw}<div class="row-info"><div class="row-name">${esc(name)}</div><div class="row-sub">${sub}</div>${extra}</div>${btn}</div>`;
    if (kind === 'share') {
      const a = this.shareAsk || {}, n = Math.max(1, a.n || s.bestStack), head = a.moment === 'best' ? T('newBest') : a.moment === 'mega' ? T('megaStack') : '';
      title = T('shareAsk');
      let src = ''; try { src = this.shareCard(n, head).toDataURL('image/jpeg', 0.8); } catch (e) { /* the sheet still works without a preview */ }
      body = `${src ? `<img class="share-prev" src="${src}" alt="">` : ''}<button class="big-btn alt brag" data-a="share-go">${svg('share')}<span>${esc(T('share'))}</span></button><button class="big-btn later" data-a="close">${esc(T('later'))}</button>`;
    } else if (kind === 'menu') {
      title = T('menu'); this.menuKey = this.menuState();
      const [vt, vr, rt] = this.menuKey.split('|');
      const tile = (id, ico, label, a, hi) => `<button class="tile${hi ? ' hi' : ''}" id="${id}" data-a="${a}">${ico}<span class="tl">${esc(label)}</span></button>`;
      body = `<div class="menu-grid">${[
        tile('b-kitchen', svg('home'), T('kitchen', { n: '' }).trim(), 'm-kitchens'),
        tile('b-sets', svg('palette'), T('sets'), 'm-sets'),
        tile('b-vault', svg('vault'), vt, 'm-vault', vr === '1'),
        tile('b-rank', svg('trophy'), rt, 'm-rank'),
        tile('b-snd', `<span id="i-snd">${svg(s.muted ? 'mute' : 'sound')}</span>`, s.muted ? T('muted') : T('sound'), 'm-snd'),
        tile('b-lang', svg('globe'), `${T('lang')} ${LANG_LABEL[getLang()]}`, 'm-lang'),
        tile('b-reset', svg('back'), this.resetArmed ? T('resetConfirm') : T('reset'), 'm-reset', this.resetArmed).replace('class="tile', 'class="tile wide')].join('')}</div>`;
    } else if (kind === 'kitchens') {
      title = T('kitchens');
      const nk = nextKitchen(s);
      body = `<div class="list">${KITCHENS.map((k) => {
        const own = s.kitchensUnlocked.includes(k.id), here = s.activeKitchen === k.id;
        let btn;
        if (here) btn = `<button class="rb done" disabled>${esc(T('active'))}</button>`;
        else if (own) btn = `<button class="rb eq" data-a="k-go" data-v="${k.id}">${esc(T('go'))}</button>`;
        else if (nk && nk.id === k.id) btn = `<button class="rb${s.coins >= k.cost ? '' : ' off'}" data-a="k-buy" data-v="${k.id}">${svg('coin')}<span class="num">${fmt(k.cost)}</span></button>`;
        else btn = `<button class="rb off" disabled>${svg('lock')}${esc(T('locked'))}</button>`;
        const st = own ? 'own' : nk && nk.id === k.id ? (s.coins >= k.cost ? 'can' : '') : 'lock';
        return row(`<span class="sw" style="--f:${k.pal.cab};--b:${k.pal.trim}">${st === 'lock' ? svg('lock') : ''}</span>`, T('k' + k.id), esc(T('k' + k.id + 't')), btn, here, '', '', st);
      }).join('')}</div>`;
    } else if (kind === 'upgrades') {
      title = T('upgrades');
      body = `<div class="list">${UPGRADES.map((u) => {
        const lv = s.upgrades[u.id], c = upgradeCost(s, u.id);
        const btn = c === null ? `<button class="rb done" disabled>${esc(T('max'))}</button>` : `<button class="rb${s.coins >= c ? '' : ' off'}" data-a="up" data-v="${u.id}">${svg('coin')}<span class="num">${fmt(c)}</span></button>`;
        const pips = `<div class="pips">${Array.from({ length: MAX_LEVEL }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>`;
        return row(`<span class="badge">${svg(UP_ICON[u.id] || 'up')}</span>`, `${T('up_' + u.id)}\u00a0·\u00a0${T('lv', { n: lv })}`, esc(T('up_' + u.id + '_d')), btn, false, pips, 'up-' + u.id, c === null ? 'max' : s.coins >= c ? 'can' : '');
      }).join('')}</div>`;
    } else if (kind === 'sets') {
      title = T('sets');
      body = `<div class="list fade" style="max-height:58vh">${SETS.map((st) => {
        const own = s.ownedSets.includes(st.id), on = s.equippedSet === st.id;
        const btn = on ? `<button class="rb done" disabled>${esc(T('equipped'))}</button>` : own ? `<button class="rb eq" data-a="set" data-v="${st.id}">${esc(T('equip'))}</button>`
          : `<button class="rb${s.coins >= st.cost ? '' : ' off'}" data-a="set" data-v="${st.id}">${svg('coin')}<span class="num">${fmt(st.cost)}</span></button>`;
        const rs = own ? 'own' : s.coins >= st.cost ? 'can' : '';
        const perk = st.perk[0] === 'none' ? T('perk_none') : T('perk_' + st.perk[0], { n: st.perk[1] });
        return row(`<span class="sw" style="--f:${st.body};--b:${st.band}"></span>`, T('set_' + st.id), esc(perk), btn, on, '', '', rs);
      }).join('')}</div>`;
    } else if (kind === 'rank') {
      title = T('weeklyTitle');
      const lines = (this.lb || []).slice(0, 10).map((en, i) => {
        const nm = (en && (en.username || en.name || en.displayName)) || '—', sc = en && (en.score ?? en.value ?? 0);
        return `<div class="stat"><span>#${(en && en.rank) || i + 1} ${esc(String(nm).slice(0, 16))}</span><b class="num">${fmt(Number(sc) || 0)}</b></div>`;
      }).join('');
      body = `<div class="stat"><span>${esc(T('yourRank'))}</span><b class="num">${this.rank ? '#' + this.rank : '—'}</b></div>
        <div class="stat"><span>${esc(T('weekScore'))}</span><b class="num">${fmt(s.weeklyScore)}</b></div>
        <div class="stat"><span>${esc(T('best'))}</span><b class="num">${T('pcs', { n: s.bestStack })}</b></div>
        ${lines ? `<div class="list" style="max-height:30vh">${lines}</div>` : `<div class="sec">${esc(T('noRank'))}</div>`}
        <button class="big-btn alt" data-a="share">${svg('share')}${esc(T('share'))}</button>`;
    } else if (kind === 'vault') {
      title = T('vaultTitle');
      const vs = vaultStatus(s, Date.now(), this.cfg), st = s.vault.streak;
      const dots = Array.from({ length: 7 }, (_, i) => `<i class="${i < Math.min(7, st) ? 'on' : ''}">${i + 1}</i>`).join('');
      const status = vs === 'locked' ? T('vaultLocked') : vs === 'ready' ? T('vaultReady') : T('vaultWait');
      const bounties = s.daily.ids.map((id) => {
        const b = BOUNTIES.find((x) => x.id === id), p = Math.min(b.target, s.daily.progress[b.stat] || 0), done = s.daily.done.includes(id);
        return row(`<span class="badge">${svg(done ? 'trophy' : 'spark')}</span>`, T('b_' + id, { n: fmt(b.target) }), `<span class="num">${fmt(p)}/${fmt(b.target)}</span> · +${b.coins}`, `<button class="rb ${done ? 'done' : 'off'}" disabled>${done ? '✓' : `+${b.coins}`}</button>`, done, `<div class="bar"><b style="width:${(p / b.target) * 100}%"></b></div>`);
      }).join('');
      body = `<div class="dots">${dots}</div>
        <div class="stat"><span>${esc(status)}</span><b class="num">${st ? esc(T('streak', { n: st })) : ''}</b></div>
        <div class="sec">${esc(T('vaultPreview', { c: vaultReward(st + 1, this.cfg) }))}</div>
        ${vs === 'ready' ? `<button class="big-btn" data-a="claim">${svg('vault')}${esc(T('vaultClaim'))}</button>` : ''}
        <div class="sec">${esc(T('dailyTitle'))}</div><div class="list">${bounties}</div>`;
    }
    this.el.modal.innerHTML = `<div class="modal-bg"><div class="modal" role="dialog"><div class="modal-head"><span class="mh-ico">${svg(head)}</span><div class="modal-title">${esc(title)}</div><button class="close-btn" data-a="close">${esc(T('close'))}</button></div>${body}</div></div>`;
    this.listHints();
    this.gotRow = '';
    this.placeToast();
    for (const b of this.el.modal.querySelectorAll('[data-a]')) onTap(b, () => this.modalAct(b.dataset.a, b.dataset.v));
    this.outside(this.el.modal, () => this.closeModal());
  }

  modalAct(a, v) {
    const s = this.s;
    if (a === 'close') return this.closeModal();
    if (a === 'share-go') { const p = this.shareAsk || {}; this.closeModal(); return this.share(p.moment, p.n); }
    if (a === 'm-snd') return this.toggleMute();
    if (a === 'm-lang') return this.cycleLang();
    if (a === 'm-reset') return this.resetProgress();
    if (a.startsWith('m-')) { this.modal = null; this.openModal(a.slice(2)); return; } // the sheet swaps in place
    if (a === 'k-go') { this.closeModal(); this.switchKitchen(Number(v)); return; }
    if (a === 'k-buy') {
      const id = Number(v), k = KITCHENS.find((x) => x.id === id);
      if (unlockKitchen(s, id)) { this.haptic('success'); this.closeModal(); s.activeKitchen = 1; this.switchKitchen(id); this.toast(T('kitchenUnlocked', { k: T('k' + id) }), 'cool'); }
      else this.toast(T('needCoins', { n: fmt(k.cost - s.coins) }));
      return;
    }
    if (a === 'up') {
      const lv = buyUpgrade(s, v);
      if (lv) { this.haptic('success'); this.gotRow = 'up-' + v; this.mods = playerMods(s, this.cfg); this.audio.arpeggio(); this.audio.kit('upgrade', 0.3); this.toast(T('upgraded', { u: T('up_' + v), n: lv }), 'cool'); this.queueBeat({ kind: 'up', pri: 1, dur: 0.6, target: this.stackBase(), fov: -1 }); this.save(); }
      else { const c = upgradeCost(s, v); if (c !== null) { this.toast(T('needCoins', { n: fmt(c - s.coins) })); this.audio.kit('error', 0.2); } }
      this.renderModal(); return;
    }
    if (a === 'set') {
      const r = buyOrEquipSet(s, v);
      if (r) { this.haptic('success'); this.dishes.setSet(s.equippedSet); this.mods = playerMods(s, this.cfg); this.audio.arpeggio(); this.toast(T('setOn', { s: T('set_' + v) }), 'cool'); this.save(); for (const vv of this.views) if (vv) this.vfx.glintAt(vv.x, vv.y + 0.1, vv.z, 0.4); }
      else { this.haptic('warning'); const st = SETS.find((x) => x.id === v); this.toast(T('needCoins', { n: fmt(st.cost - s.coins) })); }
      this.renderModal(); return;
    }
    if (a === 'claim') {
      const pay = claimVault(s, Date.now(), this.cfg);
      if (pay) { this.haptic('success'); this.mods = playerMods(s, this.cfg); this.audio.fanfare(); this.audio.coins(8); this.toast(T('vaultGot', { c: pay }), 'cool'); this.flyCoins(8); this.save(); }
      this.renderModal(); return;
    }
    if (a === 'share') this.share();
  }

  destroy() {
    if (this.destroyed) return;
    if (!this.edit) this.bridge.flush(this.s);
    this.rumble(false);
    this.destroyed = true; cancelAnimationFrame(this.raf); if (this.ro) this.ro.disconnect();
    const cl = document.getElementById('ctx-lost'); if (cl) cl.remove();
    for (const off of this.offs) off();
    this.bridge.dispose(); this.audio.dispose();
    if (this.matTwin) {
      const seen = new Set();
      for (const m of this.matTwin.values()) { if (m && m.dispose && !seen.has(m)) { seen.add(m); m.dispose(); } }
      this.matTwin.clear();
    }
    this.dishes.dispose(); this.vfx.dispose(); this.kitchen.dispose();
    this.hud.innerHTML = ''; this.hud.classList.remove('edit');
    this.root.classList.remove('dsf-fever', 'dsf-rinse', 'panel-open');
    for (const id of ['#lbox-t', '#lbox-b']) this.root.querySelector(id).classList.remove('on');
    this.renderer.dispose();
    try { this.renderer.forceContextLoss(); } catch (e) { /* headless context */ }
  }
}

let activeGame = null;
let pendingGo = null;

/** Updates a dotted path on an object in place (returns false if read-only). */
function setPath(obj, path, val) {
  if (!obj || typeof obj !== 'object') return false;
  const parts = path.split('.');
  let cur = obj;
  try {
    for (let i = 0; i < parts.length - 1; i++) {
      if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = val;
    return true;
  } catch (e) { return false; }
}

/** Host entry point: run('play') or run('edit'); safe when called more than once. */
function run(mode) {
  if (activeGame) { activeGame.destroy(); activeGame = null; }
  window.__runCalled = true;
  const isEdit = mode === 'edit';
  const liveParam = (key, apply) => (v) => {
    const num = Number(v);
    if (!Number.isFinite(num)) return;
    if (isEdit && window.gameConfig) setPath(window.gameConfig, key, num);
    if (activeGame) {
      setPath(activeGame.cfg, key, num);
      activeGame.mods = playerMods(activeGame.s, activeGame.cfg);
      if (apply) apply(activeGame, num);
    }
  };
  if (typeof lib !== 'undefined' && lib.showGameParameters) { // play and edit: the host decides where the sliders show
    try {
      lib.showGameParameters({
        name: 'Wobbly Dish Tower 3D',
        params: {
          'Safe Stack Height': { key: 'stack.baseSafeHeight', type: 'slider', min: 3, max: 7, step: 1, onChange: liveParam('stack.baseSafeHeight') },
          'Trips per Load': { key: 'shift.baseTrips', type: 'slider', min: 3, max: 9, step: 1, onChange: liveParam('shift.baseTrips') },
          'Fever Seconds': { key: 'fever.durationSec', type: 'slider', min: 4, max: 14, step: 0.5, onChange: liveParam('fever.durationSec') },
          'Camera FOV': { key: 'camera.fov', type: 'slider', min: 38, max: 58, step: 1, onChange: liveParam('camera.fov', (g) => { g.fitCamera(); g.layoutWorldUi(); }) },
          'Exposure': { key: 'quality.exposure', type: 'slider', min: 0.65, max: 1.35, step: 0.02, onChange: liveParam('quality.exposure', (g, n) => { g.renderer.toneMappingExposure = n; }) }
        }
      });
    } catch (e) { /* optional */ }
  }
  const go = () => {
    if (activeGame) { activeGame.destroy(); activeGame = null; }
    const root = document.getElementById('app');
    try {
      const old = root.querySelector('#cv'), cv = document.createElement('canvas'); cv.id = 'cv'; old.replaceWith(cv);
      activeGame = new DishStackApp(root, mergeCfg(DEFAULT_CFG, window.gameConfig), isEdit ? 'edit' : 'play');
    } catch (e) {
      const at = String((e && e.stack) || '').split('\n').find((l) => /:\d+:\d+/.test(l)) || '';
      const why = 'E3 ' + ((e && e.message) || String(e)) + (at ? ' @' + at.trim().split('/').pop().replace(/\)$/, '') : '');
      console.warn('start failed', e);
      activeGame = null;
      try { if (typeof lib !== 'undefined' && lib.log) lib.log('start failed: ' + why); } catch (e2) { /* optional */ }
      if (window.__bootFail) window.__bootFail(why);
    }
    // dev:start
    window.__game = activeGame; window.__armPanelGuard = armPanelGuard; window.__panelGuardMs = (ms) => { PANEL_GUARD_MS = ms; };
    // dev:end
  };
  if (window.THREE) go();
  else {
    window.removeEventListener('three-ready', pendingGo);
    pendingGo = go;
    window.addEventListener('three-ready', go, { once: true });
  }
}

window.run = run;
window.destroy = () => {
  if (pendingGo) { window.removeEventListener('three-ready', pendingGo); pendingGo = null; }
  if (activeGame) { activeGame.destroy(); activeGame = null; }
};

// dev:start
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('local') && !window.lib) {
  const store = { state: window.__preset || window.__saved || null };
  window.lib = {
    showGameParameters() {},
    log() {},
    getUserGameState: async () => ({ state: store.state }),
    saveUserGameState: async (s) => { store.state = s; (window.__writes = window.__writes || []).push(s); },
    addPlayerScoreToLeaderboard: async (score) => ((window.__scores = window.__scores || []).push(score), { userRank: Math.max(1, 80 - Math.floor(score / 900)) }),
    getTopNEntriesFromLeaderboard: async () => ({ userRank: 12, entries: [{ username: 'MugMaster', score: 48200 }, { username: 'PlateQueen', score: 39150 }, { username: 'BowlBoss', score: 30100 }] }),
    share: async (o) => { (window.__shares = window.__shares || []).push(o); },
    haptics: { supported: false, play() {} }
  };
  const go = () => { if (!window.__runCalled) run(new URLSearchParams(location.search).get('mode') || 'play'); };
  fetch('./game_config.json').then((r) => r.json()).then((c) => { window.gameConfig = c; go(); }).catch(go);
}
// dev:end
