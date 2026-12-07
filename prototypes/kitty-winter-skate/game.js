// Snow Skate Park 3D: Flip & Grind. App shell: renderer, fixed-step loop, touch and keyboard input, follow camera with
// cinematic beats, pickups and quests, HUD, spotlight tutorial, modals (Quests, Gear, Rank, Vault), save and leaderboard.

import './kws-boot.js';
import {
  BAGS, COCOA, DEFAULT_CFG, GATES, ITEMS, LANGS, LETTERS, QUESTS, RAILS, RING, SOCCER, SPAWN, SURFACES, UNLOCK_PADS,
  VAULT_POS, WATERFALL, mergeCfg, zoneAt
} from './kws-config.js';
import { comboPreview, createSkater, makeWorld, nearestRail, sampleGround, step } from './kws-physics.js';
import {
  bump, buyOrEquip, claimVault, dateKey, completeQuest, createState, ensureDaily, frenzyOn, itemCost, onBag, onBank,
  onLetter, playerMods, rollWeek, unlockZone, vaultStatus, zoneOffer
} from './kws-quests.js';
import { LANG_LABEL, T, detectLang, isRTL, setLang } from './kws-strings.js';
import { SaveBridge } from './kws-save.js';
import { SoundEngine } from './kws-audio.js';
import { GhostSkaters, SnowPark, groundYAt, prebakeGround } from './kws-world.js';
import { Skater } from './kws-chibi.js';
import { VFX } from './kws-vfx.js';
import { JuiceDirector, SecondOrderSpring, prefersReducedMotion } from './fx-juice.js';
import { ICON_PATHS } from './hud-tactile.js';
import { createBlobShadow, prewarmScene, resolveToneMapping } from './render-preset.js';

const DT = 1 / 60;
const NF = new Intl.NumberFormat('en-US'); // one formatter: toLocaleString builds a new one per call
const fmt = (n) => NF.format(Math.round(n));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** GPU name from a WebGL context ('' when the browser hides it). */
export function gpuName(gl) {
  try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''); } catch (err) { return ''; }
}
/** Low-end mobile and software GPUs: low = cap DPR and drop shadows; ultra = the weakest, DPR 1. */
export function lowGpu(name) {
  const n = String(name || '');
  return {
    low: /Mali-(4\d\d|T[678]\d\d|G3\d|G5[127]|G68|G7[12])\b|Adreno \(TM\) (3\d\d|4\d\d|5\d\d|61[02689]|620)\b|PowerVR|\bIMG\b|SwiftShader|llvmpipe|Mesa/i.test(n),
    ultra: /PowerVR|\bIMG\b|Mali-(4\d\d|G3\d)\b|Adreno \(TM\) (3\d\d|4\d\d|50\d)\b|SwiftShader|llvmpipe/i.test(n)
  };
}
const BIG = { backflip: 1, dbackflip: 1, aurora: 1, impossible: 1 };
const ICON = {
  coin: '<circle cx="12" cy="12" r="9.5" fill="#ffca28"/><circle cx="12" cy="12" r="6.6" fill="#ffe27a" stroke="none"/><ellipse cx="12" cy="14.2" rx="2.9" ry="2.3" fill="#c98500" stroke="none"/><circle cx="8.6" cy="11" r="1.15" fill="#c98500" stroke="none"/><circle cx="10.8" cy="9.3" r="1.15" fill="#c98500" stroke="none"/><circle cx="13.2" cy="9.3" r="1.15" fill="#c98500" stroke="none"/><circle cx="15.4" cy="11" r="1.15" fill="#c98500" stroke="none"/>',
  trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0z" fill="#ffca28"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" stroke="#ffca28" stroke-width="2" fill="none"/><path d="M10 14h4l1 4H9z" fill="#ffe066"/><rect x="7" y="18" width="10" height="3" rx="1" fill="#ffca28"/>',
  list: '<rect x="4" y="3" width="16" height="18" rx="3" fill="#7ce8ff"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#133554" stroke-width="2"/>',
  shirt: '<path d="M8 3l4 2 4-2 5 4-3 3-2-1v12H8V9L6 10 3 7z" fill="#ff7eb3"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="#7ce8ff"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" stroke="#7ce8ff" stroke-width="2" fill="none"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="#8fb3cc"/><path d="M16 9l5 6M21 9l-5 6" stroke="#ff6b57" stroke-width="2.2"/>',
  globe: '<circle cx="12" cy="12" r="9" fill="none" stroke="#7ce8ff" stroke-width="2"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" stroke="#7ce8ff" stroke-width="1.6" fill="none"/>',
  gem: '<path d="M6 4h12l4 6-10 11L2 10z" fill="#b9a6ff"/><path d="M2 10h20M9 4l3 17 3-17" stroke="#fff" stroke-width="1.2" fill="none" opacity=".7"/>',
  bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z" fill="#ffe066"/>',
  settings: '<path fill-rule="evenodd" d="M12 2.5l1.6 2.5 2.9-.5.7 2.9 2.7 1.2-1.1 2.7 1.1 2.7-2.7 1.2-.7 2.9-2.9-.5L12 21.5l-1.6-2.5-2.9.5-.7-2.9-2.7-1.2 1.1-2.7-1.1-2.7 2.7-1.2.7-2.9 2.9.5zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z" fill="#7ce8ff"/>',
  up: '<path d="M12 3l8 9h-5v9H9v-9H4z" fill="#fff"/>',
  rail: '<path d="M3 15h18" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M7 15v5M17 15v5" stroke="#fff" stroke-width="2"/><rect x="6" y="8" width="12" height="3" rx="1.5" fill="#ffe066"/>',
  reset: '<path d="M12 4a8 8 0 1 1-7.4 5" stroke="#ffca28" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M3 4v6h6z" fill="#ffca28"/>',
};
/**
 * Menu-button tap that works in every finger mode: fires on a matching pointerup inside the button (held fingers get no
 * click), or on click (mouse, keyboard, and the lost-lift shim when no lift ever comes); the second of the pair is dropped.
 * Returns an unbind function.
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
const svg = (k) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><g class="ink">${ICON[k]}</g></svg>`;
/** A kit glyph (hud-tactile ICON_PATHS) drawn in one ink colour, for toast badges and menu buttons. */
const glyph = (k, cls = 'gly') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="currentColor" stroke-width="0" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[k]}</svg>`;
/** Restarts a one-shot CSS animation class on an element. */
const replay = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const TOAST_ICON = { quest: 'star', zone: 'map', rank: 'trophy', best: 'crown', vault: 'gift' };

/** Where each quest's guide points, and what the goal line says. */
function questTarget(q, app) {
  const s = app.s, rail = (id) => { const r = RAILS.find((x) => x.id === id); return { x: r.pts[0][0], y: r.pts[0][1], z: r.pts[0][2] }; };
  switch (q.id) {
    case 'q1_meow': { const L = LETTERS.find((l) => !s.letters.includes(l.l)); /* spelling order */ return L && { ...L, text: T('gLetter', { l: L.l }), tag: T('tLetter', { l: L.l }) }; }
    case 'q2_combo3': return { ...rail('r1'), text: T('q2_combo3_h'), tag: T('tRail') };
    case 'q3_bags': { const i = app.nearestIdx(BAGS, (b, k) => !s.bags.includes(k) && !app.W.locked[zoneAt(b.x, b.z)]); return i >= 0 && { ...BAGS[i], text: T('gBag', { n: s.bags.length + 1 }), tag: T('tBag') }; }
    case 'q4_plaza_score': return { x: 0, y: 0, z: -6, text: T('q4_plaza_score_h'), tag: T('tRamp') };
    case 'q5_timetrial': return { x: GATES[0].x, y: 1, z: GATES[0].z, text: T('gGate', { n: 1 }), tag: T('tGate', { n: 1 }) };
    case 'q6_delivery': return { x: COCOA.pick.x, y: 1, z: COCOA.pick.z, text: T('gCocoa'), tag: T('tCocoa') };
    case 'q7_zone2': case 'q8_zone3': {
      const z = q.id === 'q7_zone2' ? 2 : 3, p = UNLOCK_PADS.find((u) => u.zone === z), o = zoneOffer(s, app.cfg, z);
      if (o.needZone2) return null;
      return { x: p.x, y: 0, z: p.z, text: o.can ? T('gPad') : T('gCoins', { n: o.cost }), tag: T('openZone', { z: T('zone' + z) }), pad: true };
    }
    case 'c1_crane': return { ...rail('r5'), text: T('c1_crane_h'), tag: T('tCrane') };
    case 'c2_waterfall': { const r = SURFACES.find((x) => x.id === WATERFALL.rampId); return { x: r.x0, y: 0, z: r.z0, text: T('c2_waterfall_h'), tag: T('tFall') }; }
    case 'c3_spiral': return { ...rail('r6'), text: T('c3_spiral_h'), tag: T('tRail') };
    case 'c4_soccer': { const b = app.park.ballState; return { x: b.x, y: 1, z: b.z, text: T('gSoccer'), tag: T('tBall') }; }
    case 'c5_aurora': { const r = SURFACES.find((x) => x.id === 'megaRamp'); return { x: r.x0, y: 0, z: r.z0, text: T('gRing'), tag: T('tRing') }; }
    case 'c6_transfer': return { ...rail('r7'), text: T('c6_transfer_h'), tag: T('tRail') };
    default: return { x: 0, y: 0, z: -6, text: T(q.id + '_h'), tag: T('tRamp') };
  }
}

class KittySkateApp {
  constructor(root, cfg, mode) {
    const T3 = window.THREE;
    this.root = root; this.cfg = cfg; this.edit = mode === 'edit'; this.destroyed = false;
    this.offs = []; this.hitStop = 0; this.slowT = 0; this.shake = 0; this.beatQ = []; this.beatCool = 0; this.curBeat = null;
    this.toastT = 0; this.toastQ = []; this.msgCool = {}; this.flight = null; this.trial = null; this.carry = null; this.pinned = null;
    this.did = { move: false, trick: false, grind: false }; this.comboShowT = 0; this.lastTrick = ''; this.rank = null;
    this.stick = null; this.keys = {}; this.press = { jump: false, grind: false, boost: false }; this.grindHold = null;
    this.modalKind = null; this.frame = 0; this.fpsT = 0; this.fpsN = 0; this.time = 0; this.acc = 0; this.weekT = 0;
    this.camYaw = SPAWN.yaw; this.prevYaw = 0; this.goalT = null; this.camPitch = cfg.camera.pitch; this.camDrag = null; this.camManualT = -1e9;
    this.juice = new JuiceDirector({ maxTranslate: 0.3, maxRoll: 0, traumaDecay: 2.2 }); this.reduced = prefersReducedMotion();
    this.coinSpring = new SecondOrderSpring(2.2, 1, 0, 0); this.flyPend = 0; this.coinShown = -1;

    // state
    this.s = createState(); this.bridge = new SaveBridge();
    setLang(detectLang()); this.s.lang = '';
    ensureDaily(this.s, Date.now());

    // renderer
    const coarse = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    this.canvas = root.querySelector('#cv');
    // phones draw without MSAA (their pixel ratio does the smoothing); desktops keep it
    const r = this.renderer = new T3.WebGLRenderer({ canvas: this.canvas, antialias: !coarse && (window.devicePixelRatio || 1) < 1.75, powerPreference: 'high-performance' });
    r.outputColorSpace = T3.SRGBColorSpace; r.toneMapping = resolveToneMapping(T3, 'neutral'); r.toneMappingExposure = cfg.quality.exposure;
    this.ctxLost = false; this._rumbleMode = '';
    this.bindContextEvents();
    // tier picked once at boot from the GPU name (read from the renderer's own context: no extra context, no boot cost),
    // cores and memory; the pixel ratio is capped cleanly here and never moves mid-play (no sudden blur)
    const gpu = this.gpu = gpuName(r.getContext()), lg = lowGpu(gpu);
    this.quality = lg.low || cores <= 4 || mem <= 3 ? 'low' : coarse ? 'med' : 'high';
    this.flagship = /Adreno \(TM\) (6[4-9]\d|[78]\d\d)|Immortalis|Mali-G(7[1-9]\d|[89]\d\d)|Apple/i.test(gpu);
    this.dprCap = this.dprMax = this.quality === 'low' ? (lg.ultra ? 1 : 1.25) : this.quality === 'med' ? 1.5 : 2;
    r.shadowMap.enabled = this.quality !== 'low'; r.shadowMap.type = T3.PCFShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    this.fastN = 0; this.slowN = 0;
    this.scene = new T3.Scene(); const L = cfg.look; this.scene.fog = new T3.Fog(L.fogColor, L.fogNear, L.fogFar);
    this.camera = new T3.PerspectiveCamera(cfg.camera.fov, 1, 1.0, 420);
    this.scene.add(new T3.HemisphereLight(L.hemiSky, L.hemiGround, L.hemiIntensity));
    const sun = this.sun = new T3.DirectionalLight(L.sunColor, L.sunIntensity); sun.castShadow = this.quality !== 'low';
    const sz = this.quality === 'high' ? 1024 : 512; sun.shadow.mapSize.set(sz, sz);
    if (this.quality === 'med') this.shadowEvery = 3;
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 80 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    this.scene.add(sun, sun.target);

    // world
    const bootT0 = performance.now();
    this.W = makeWorld();
    this.park = new SnowPark(this.scene, this.W, this.quality, L.haloOpacity);
    this.ghosts = new GhostSkaters(this.scene, this.W, this.quality === 'low' ? 4 : 6); // NPC riders: 4 on the low tier
    this.sk = createSkater(SPAWN);
    this.skater = new Skater(this.scene, this.s.equipped);
    // single-quad soft contact shadow (2 triangles, zero 14x overdraw) for tiers without sun shadows
    this.blob = createBlobShadow(T3, { radius: 0.9, opacity: 0.45, yOffset: 0.04 });
    this.blob.material.polygonOffset = true;
    this.blob.material.polygonOffsetFactor = -2;
    this.blob.material.polygonOffsetUnits = -2;
    this.blob.visible = false;
    this.scene.add(this.blob);
    this.vfx = new VFX(this.scene, this.quality);
    if (this.quality !== 'high') this.park.pines.castShadow = false;
    this.ghosts.setShadows(this.quality === 'high');
    this.ghosts.onGrind = (x, y, z, yaw) => { if (this.frame % 2 === 0 && this.camera.position.distanceToSquared(this.v3g.set(x, y, z)) < 625) this.vfx.grind(x, y, z, yaw); }; // sparks only near the lens
    this.vfx.groundY = groundYAt;
    const gb = {}; this.vfx.guideY = (x, z, y) => Math.max(groundYAt(x, z), sampleGround(this.W, x, z, y + 0.6, gb).y);
    this.audio = new SoundEngine();
    this.mods = playerMods(this.s);
    this.v3 = new T3.Vector3(); this.v3g = new T3.Vector3(); this.camPos = new T3.Vector3(SPAWN.x, SPAWN.y + 5, SPAWN.z - 9); this.camLook = new T3.Vector3(SPAWN.x, SPAWN.y + 1, SPAWN.z + 3);
    this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);

    this.buildHud();
    this.applyState(false);
    this.unifyPrograms();
    this.bootMs = performance.now() - bootT0; // CPU probe: building the world is fixed work, so its time says how fast this phone is
    // a slow phone (the world took longer than potatoBootMs to build) starts at the floor tier, so its first seconds are
    // already smooth instead of stepping down after a slow warm-up; a fast window later wins shadows back (adaptQuality)
    if (this.quality !== 'low' && this.bootMs > cfg.quality.potatoBootMs) { // a slow build on a GPU we did not know: low tier before the first frame
      this.quality = 'low'; this.dprCap = Math.min(this.dprCap, 1.25); this.renderer.shadowMap.enabled = false; this.sun.castShadow = false;
      this.park.pines.castShadow = false; this.ghosts.setShadows(false); this.ghosts.setCount(4); this.vfx.setTier('low');
      (this.qLog = []).push({ t: 0, k: 'probe-floor', boot: Math.round(this.bootMs) });
    }
    // low: Lambert and lite snow from the start (compiled once, never swapped mid-play); med: lite snow unless a flagship GPU
    if (this.quality === 'low') { this.potato = true; this.liteSnow = true; this.park.setLiteSnow(true); this.setLambert(true); }
    else if (this.quality === 'med' && !this.flagship) { this.liteSnow = true; this.park.setLiteSnow(true); }
    // CPU glint points run only when the fragment shader's per-pixel glints are off (med + liteSnow), avoiding duplicate sparkles
    this.vfx.setTier(this.quality, !!this.liteSnow);
    this._hasLetter = (l) => this.s.letters.includes(l);
    this._hasBag = (i) => this.s.bags.includes(i);
    this._tags = [];
    this._letterTag = { x: 0, y: 0, z: 0, tag: '', l: '' };
    this._vaultTag = { x: VAULT_POS.x, y: 4.5, z: VAULT_POS.z, tag: '' };
    root.classList.toggle('low-tier', this.quality === 'low');
    const sg = this.skater.setGear.bind(this.skater); // new gear brings new materials: keep them on the current tier
    this.skater.setGear = (eq) => { sg(eq); if (this.lambert) this.setLambert(true); };
    this.resize();
    this.on(window, 'resize', () => this.resize());
    // the app can resize the game box with no window resize event: a stale buffer would be stretched (a blur)
    if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(root); }
    this.dprSeen = window.devicePixelRatio || 1;
    // fonts arrive after the first picture: re-fit the pill labels once they swap in
    if (document.fonts) this.on(document.fonts, 'loadingdone', () => { const lbl = (b) => b.querySelector('.lbl'), e = this.el; for (const b of [e.coins, e.quests, e.gear, e.opts]) this.fit(lbl(b)); });
    this.on(document, 'visibilitychange', () => this.onVisibility());
    if (!this.edit) {
      this.bindInput();
      this.bridge.loadInto(() => this.s, (m) => { this.s = m; this.applyState(true); this.welcomeBack(); if (m.weeklyScore > 0) this.bridge.getLeaderboard(1, (r) => this.setRank(r, true)).catch(() => {}); }); // the Rank pill shows the saved week's rank, not Go
    } else {
      this.hud.classList.add('edit');
      this.bindEditInput();
    }
    window.__started = true;
    // Prewarm every shader program and upload procedural textures behind the boot splash so frame 1 never hitches;
    // a driver that never resolves still starts after 4 s.
    const go = () => { if (this.destroyed || this.raf || this.ctxLost) return; this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.loop(t)); };
    const par = this.renderer.compileAsync && this.renderer.extensions.has('KHR_parallel_shader_compile');
    if (par) { prewarmScene(T3, this.renderer, this.scene, this.camera).catch(() => {}).then(go); setTimeout(go, 4000); }
    else { prewarmScene(T3, this.renderer, this.scene, this.camera).catch(() => {}); go(); }
  }

  /** Handles mobile WebGL context loss/restore cleanly without leaving a black screen. */
  bindContextEvents() {
    this.on(this.canvas, 'webglcontextlost', (ev) => {
      if (this.destroyed) return;
      ev.preventDefault();
      this.ctxLost = true;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.stopRumble();
      this.audio.suspend();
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
      if (!this.paused) this.audio.resume();
      this.last = performance.now();
      if (!this.raf) this.raf = requestAnimationFrame((t) => this.loop(t));
    });
  }

  startRumble(mode, level) {
    if (this.edit) return;
    this._rumbleMode = mode;
    this.bridge.hapticStart(level);
  }

  stopRumble() {
    if (!this._rumbleMode) return;
    this._rumbleMode = '';
    this.bridge.hapticStop();
  }

  /**
   * Potato floor tier: every standard (PBR) material becomes a Lambert one with the same colours, vertex gradients,
   * emissive glow, rim hooks and flags, so a weak phone's GPU builds simpler shaders (a faster first frame and cheaper
   * frames); false restores the PBR materials when a fast window wins the full look back. Every field that held an old
   * material is pointed at its twin, so pulses and fades keep working.
   */
  setLambert(on) {
    const T3 = window.THREE, map = this.matTwin || (this.matTwin = new Map());
    const KEYS = ['name', 'color', 'emissive', 'emissiveIntensity', 'emissiveMap', 'map', 'alphaMap', 'aoMap', 'aoMapIntensity', 'lightMap', 'normalMap', 'bumpMap', 'vertexColors', 'transparent', 'opacity', 'side', 'shadowSide', 'depthWrite', 'depthTest', 'blending', 'alphaTest', 'alphaToCoverage', 'forceSinglePass', 'fog', 'flatShading', 'toneMapped', 'visible', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'colorWrite', 'premultipliedAlpha', 'dithering', 'userData', 'onBeforeCompile', 'customProgramCacheKey'];
    const twin = (m) => {
      if (!m || (on ? m.type !== 'MeshStandardMaterial' : m.type !== 'MeshLambertMaterial')) return m;
      let t = map.get(m);
      if (!t) {
        t = on ? new T3.MeshLambertMaterial() : null;
        if (!t) return m;
        for (const k of KEYS) if (m[k] !== undefined) t[k] = m[k]; // colours are shared objects, so a tint on either shows
        t.defines = Object.assign({}, m.defines); delete t.defines.STANDARD; delete t.defines.PHYSICAL; // PBR-only defines would pull PBR chunks into the Lambert shader
        map.set(m, t); map.set(t, m);
      }
      return t;
    };
    this.scene.traverse((o) => { if (o.material && !Array.isArray(o.material)) o.material = twin(o.material); });
    for (const holder of [this, this.park, this.skater, this.vfx, this.ghosts]) for (const k of Object.keys(holder || {})) {
      const v = holder[k];
      if (v && v.isMaterial) holder[k] = twin(v);
      else if (Array.isArray(v) && v.length && v[0] && v[0].isMaterial) holder[k] = v.map(twin);
    }
    this.lambert = on;
  }

  /**
   * Fewer shader programs, same look: a standard material without vertex colours gets white ones, and an instanced
   * mesh without instance colours gets white ones, so these meshes share the programs of their coloured siblings
   * (white times the material colour is the material colour); flat-shaded ones get their face normals baked into the
   * geometry. Each program costs a compile, on the first frame or, worse, mid-play when the object first comes into view.
   */
  unifyPrograms() {
    const T3 = window.THREE, base = new T3.Material().onBeforeCompile; // the shared default: a material with its own hook is left alone
    this.scene.traverse((o) => {
      const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || m.type !== 'MeshStandardMaterial' || m.onBeforeCompile !== base) return;
      let g = o.geometry;
      if (m.flatShading) { g = o.geometry = (g.index ? g.toNonIndexed() : g.clone()); g.deleteAttribute('normal'); g.computeVertexNormals(); m.flatShading = false; m.needsUpdate = true; } // face normals baked: same facets
      if (!m.vertexColors && !g.attributes.color) { g.setAttribute('color', new T3.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); m.vertexColors = true; m.needsUpdate = true; }
      if (o.isInstancedMesh && !o.instanceColor && m.vertexColors) o.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(o.instanceMatrix.count * 3).fill(1), 3);
    });
  }

  on(el, ev, fn, opt) { el.addEventListener(ev, fn, opt); this.offs.push(() => el.removeEventListener(ev, fn, opt)); }

  /** Re-applies a (possibly merged) save: language, zones, gear, mute, tutorial. */
  applyState(merged) {
    const s = this.s;
    if (s.lang) setLang(s.lang);
    this.root.dir = 'ltr'; this.root.classList.toggle('txt-rtl', isRTL()); // RTL text, LTR layout
    for (const z of [2, 3]) { const lk = !s.zonesUnlocked.includes(z); if (this.W.locked[z] !== lk) { this.W.locked[z] = lk; this.park.setLocked(z, lk, false); } }
    if (merged) this.skater.setGear(s.equipped);
    this.coinSpring.reset(s.coins); this.flyPend = 0;
    this.mods = playerMods(s, frenzyOn(s, Date.now()));
    this.audio.setMuted(s.muted);
    ensureDaily(s, Date.now());
    this.refreshTexts();
  }

  /** Returning player: say the Frost Vault is ready and point at it. */
  welcomeBack() {
    if (this.edit || this.welcomed || vaultStatus(this.s, this.cfg, Date.now()) !== 'ready') return;
    this.welcomed = true; this.showToast(T('welcomeVault'), false, false, 3.6, 3); this.audio.play('unlock');
  }

  save() { if (!this.edit) this.bridge.scheduleSave(this.s); }

  // ---------------------------------------------------------------- HUD
  buildHud() {
    const h = this.hud = this.root.querySelector('#hud');
    const btn = (id, ico, val) => `<button class="hud-btn" id="${id}">${svg(ico)}<span class="stack"><span class="lbl"></span>${val ? '<span class="val"></span>' : ''}</span></button>`;
    h.innerHTML = `
<div class="top-bar">
  <div class="col">
    <div class="pill" id="p-coins">${svg('coin')}<span class="stack"><span class="lbl"></span><span class="val"></span></span></div>
    ${btn('btn-gear', 'shirt')}
  </div>
  <div class="mid">
    <div class="goal" id="goal"><i class="goal-dot"></i><span class="goal-t"></span><div class="meow" id="meow"><b>M</b><b>E</b><b>O</b><b>W</b><span class="num"></span></div></div>
    <div class="pill frenzy" id="p-frenzy" hidden>${svg('bolt')}<span class="stack"><span class="lbl"></span><span class="val"></span></span></div>
  </div>
  <div class="col">${btn('btn-quests', 'list')}${btn('btn-opts', 'settings')}</div>
</div>
<div class="act">
  <button id="btn-boost"><span class="fill"></span><span class="in">${svg('bolt')}<span class="t"></span></span></button>
  <button id="btn-grind">${svg('rail')}<span class="t"></span></button>
  <button id="btn-jump">${svg('up')}<span class="t"></span></button>
</div>
<div class="combo" id="combo" hidden><div class="tn"></div></div>
<div class="toast" id="toast" hidden><span class="tico"></span><span class="tt"></span><button class="sh" id="btn-share-t" hidden></button></div>
<div class="stick" id="stick" hidden><div class="stick-knob"></div></div>
<div class="tag" hidden></div><div class="tag" hidden></div><div class="tag" hidden></div>
<div class="ftue-layer" id="ftue" hidden><div class="ftue-ring"></div><div class="ftue-guide"><span class="ftue-tap"></span><span class="ftue-tap t2"></span><svg class="ftue-hand" viewBox="0 0 48 52" aria-hidden="true"><path d="M18 6a4 4 0 0 1 8 0v14h1a4 4 0 0 1 7 1.5h.5a4 4 0 0 1 7 2.5v10c0 8-5 14-13 14h-3c-5 0-8-3-10-7l-6.5-10.5a3.6 3.6 0 0 1 5.8-4.2L18 30z"/><path class="cuff" d="M17 41l15 0" /></svg></div><div class="ftue-card"><span class="st num"></span><span class="tx"></span><button class="ftue-skip" id="btn-skip"></button></div><div class="ftue-nice" aria-hidden="true"></div></div>
<div class="stick-rest" id="stick-rest" aria-hidden="true"><i></i></div>
<div class="idle-hint" id="idle-hint" hidden><div class="hint-stick"><i class="hint-knob"></i><svg class="hint-hand" viewBox="0 0 48 52" aria-hidden="true"><path d="M18 6a4 4 0 0 1 8 0v14h1a4 4 0 0 1 7 1.5h.5a4 4 0 0 1 7 2.5v10c0 8-5 14-13 14h-3c-5 0-8-3-10-7l-6.5-10.5a3.6 3.6 0 0 1 5.8-4.2L18 30z"/><path class="cuff" d="M17 41l15 0" /></svg><span class="hint-say"></span></div></div>
<div id="modal-root"></div><div id="fly-root"></div>`;
    const q = (sel) => h.querySelector(sel);
    this.el = {
      coins: q('#p-coins'), frenzy: q('#p-frenzy'), goal: q('#goal .goal-t'), meow: q('#meow'),
      quests: q('#btn-quests'), gear: q('#btn-gear'), opts: q('#btn-opts'), boost: q('#btn-boost'), grind: q('#btn-grind'),
      jump: q('#btn-jump'), combo: q('#combo'), fly: q('#fly-root'), toast: q('#toast'), shareT: q('#btn-share-t'), stick: q('#stick'), knob: q('.stick-knob'),
      tags: [...h.querySelectorAll('.tag')], boostFill: q('#btn-boost .fill'), ftue: q('#ftue'), skip: q('#btn-skip'), idle: q('#idle-hint'), rest: q('#stick-rest'), modal: q('#modal-root')
    };
    this.txt = new Map();
  }

  /** Writes text only when it changed (keeps layout work low every frame). */
  setT(el, v) { if (this.txt.get(el) !== v) { this.txt.set(el, v); el.textContent = v; } }

  /** Shrinks a label until it fits its box (min 70%). */
  fit(el) {
    el.style.fontSize = '';
    const base = parseFloat(getComputedStyle(el).fontSize) || 12;
    for (let f = base; f > base * 0.7 && el.scrollWidth > el.clientWidth + 1; f -= 0.5) el.style.fontSize = f + 'px';
  }

  refreshTexts() {
    const e = this.el, lbl = (b) => b.querySelector('.lbl');
    this.setT(lbl(e.coins), T('coins')); this.setT(lbl(e.frenzy), T('frenzy'));
    this.setT(lbl(e.quests), T('quests')); this.setT(lbl(e.gear), T('gear')); this.setT(lbl(e.opts), T('opts'));
    this.setT(e.boost.querySelector('.t'), T('boost')); this.setT(e.skip, T('skip')); this.setT(e.shareT, T('share'));
    this.txt.delete(e.jump.querySelector('.t')); this.txt.delete(e.grind.querySelector('.t'));
    this.goalKey = '';
    requestAnimationFrame(() => { if (this.destroyed) return; for (const b of [e.coins, e.quests, e.gear, e.opts]) this.fit(lbl(b)); });
    if (this.modalKind) this.openModal(this.modalKind, true);
  }

  langNow() { return this.s.lang || detectLang(); }

  /** Per-frame HUD values. */
  updateHud(now) {
    const s = this.s, e = this.el, sk = this.sk;
    if (this.flyPend && this.time > this.flyUntil) this.flyPend = 0; // a lost animation never freezes the counter
    const ct = Math.max(0, s.coins - this.flyPend), cv = this.reduced ? ct : this.coinSpring.step(this.dtFrame || DT, ct);
    const shown = Math.abs(cv - ct) < 0.5 ? ct : Math.round(cv);
    if (shown !== this.coinShown) { this.coinShown = shown; this.setT(e.coins.querySelector('.val'), fmt(shown)); }
    // Rank and the Frost Vault live in the Menu; the Menu button glows when the vault is ready
    e.opts.classList.toggle('hi', vaultStatus(s, this.cfg, now) === 'ready');
    const fr = frenzyOn(s, now);
    e.frenzy.hidden = !fr;
    if (fr) { const l = Math.ceil((s.vault.frenzyUntil - now) / 1000); this.setT(e.frenzy.querySelector('.val'), `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`); }
    if (fr !== this.mods.frenzy) this.mods = playerMods(s, fr);
    // meow letters
    // the letter tracker shows only while letters are the goal, or for 3 s after a letter is grabbed
    if (!s.questsDone.includes('q1_meow')) { const bs = e.meow.querySelectorAll('b'); LETTERS.forEach((L, i) => { const on = s.letters.includes(L.l); if (on && !bs[i].classList.contains('on') && this.frame > 30) { replay(bs[i], 'got'); this.meowShowT = this.time + 3; } bs[i].classList.toggle('on', on); }); this.setT(e.meow.querySelector('.num'), `${s.letters.length}/4`); }
    e.meow.hidden = s.questsDone.includes('q1_meow') || !((this.goalT && this.goalT.l) || this.time < (this.meowShowT || 0));
    // gear pulse when something new is affordable
    if (this.frame % 20 === 0) e.gear.classList.toggle('hi', Object.keys(ITEMS).some((cat) => ITEMS[cat].some((it) => !s.owned[cat].includes(it.id) && s.coins >= itemCost(s, cat, it.id))));
    // action buttons
    const air = sk.mode === 'AIR';
    e.jump.classList.toggle('air', air);
    this.setT(e.jump.querySelector('.t'), air ? T('trick') : T('jump'));
    const nearRail = this.nearRail();
    this.setT(e.grind.querySelector('.t'), nearRail || air || sk.mode === 'GRIND' ? T('grind') : T('manual'));
    const bf = sk.boost.toFixed(2); if (bf !== this._bf) { this._bf = bf; e.boost.style.setProperty('--c', bf); }
    e.boost.classList.toggle('ready', sk.boost >= 1); e.boost.classList.toggle('low', sk.boost < 0.25);
    // combo banner
    const live = comboPreview(sk, this.cfg.scoring.comboMultCap, this.mods.frenzy);
    const show = this.comboShowT > 0; // a small trick name only: no multiplier box, no points or coins text in play
    e.combo.hidden = !show;
    if (show) { const tier = live > 0 ? (sk.combo.uniq >= 6 ? '3' : sk.combo.uniq >= 3 ? '2' : '1') : 'b'; if (e.combo.dataset.t !== tier) e.combo.dataset.t = tier; this.setT(e.combo.querySelector('.tn'), this.lastTrick); }
    this.tickShareAsk();
    // toast
    if (!this.modalKind && this.toastQ.length) { const q = this.toastQ; this.toastQ = []; for (const m of q) this.showToast(m.text, m.cool, m.share, m.dur, m.pri, m.icon); }
    if (this.toastT > 0) {
      this.toastT -= this.dtFrame;
      const live = this.toastParts ? this.toastParts.filter((p) => p.until > this.time) : [];
      if (this.toastT <= 0 || !live.length) { this.toastParts = null; this.toastT = 0; this.hideToast(); }
      else if (live.length < this.toastParts.length) { this.toastParts = live; this.renderToast(); }
    }
    // 2x Frenzy just ended
    if (this.wasFrenzy && !fr) this.showToast(T('frenzyEnd'), true, false, 2);
    this.wasFrenzy = fr;
  }

  nearRail() {
    if (!this._rn) this._rn = { rail: -1, s: 0, x: 0, y: 0, z: 0, dist: 0 };
    const sk = this.sk; nearestRail(this.W, sk.x, sk.y, sk.z, this.cfg.skate.railMagnetXZ * 1.6, this.cfg.skate.railMagnetY * 1.6, this._rn);
    return this._rn.rail >= 0;
  }

  /**
   * Eye-level message. pri: 3 big reward (quest, zone, vault), 2 record or rank, 1 small news. share: false or a
   * share context ({ kind, ... }) that adds a Share button for that moment. Messages that arrive while one is showing
   * join it at once (biggest first, at most 3 parts), so nothing waits in a line and nothing big is overwritten.
   * While a menu is open they wait and show when it closes.
   */
  showToast(text, cool = false, share = false, dur = 2.2, pri = 1, icon = '') {
    if (share && !this.edit) this.queueShareAsk(share);
    const m = { text, cool, share, pri, icon: icon || (share && TOAST_ICON[share.kind]) || '', dur: share ? Math.max(dur, 3.6) : dur };
    if (this.modalKind) { this.toastQ.push(m); this.toastQ.sort((a, b) => b.pri - a.pri); this.toastQ.length = Math.min(this.toastQ.length, 3); return; }
    m.until = this.time + m.dur;
    const parts = this.toastT > 0 && this.toastParts ? this.toastParts : [];
    parts.unshift(m); parts.sort((a, b) => b.pri - a.pri); if (parts.length > 3) parts.length = 3; // newest first among equals
    this.toastParts = parts; this.renderToast();
  }

  /** Draws the visible parts, one line each; each part leaves on its own time. */
  renderToast() {
    const e = this.el, parts = this.toastParts, sh = parts.find((p) => p.share), tt = e.toast.querySelector('.tt');
    const key = parts.map((p) => p.text).join('\n');
    if (tt.dataset.k !== key) {
      tt.dataset.k = key; tt.textContent = '';
      for (const p of parts) { const d = document.createElement('span'); d.className = 'tp'; d.textContent = p.text; tt.appendChild(d); }
    }
    e.toast.classList.toggle('cool', parts.every((p) => p.cool)); e.toast.classList.toggle('multi', parts.length > 1);
    const top = parts[0], ic = top.icon || (!top.cool && top.pri >= 2 ? 'star' : '');
    if (e.toast.dataset.ic !== ic) { e.toast.dataset.ic = ic; e.toast.querySelector('.tico').innerHTML = ic ? glyph(ic) : ''; }
    const big = top.pri >= 3 && !top.cool, fresh = e.toast.hidden || e.toast.classList.contains('out');
    clearTimeout(this.toastHideT); e.toast.classList.remove('out'); e.toast.classList.toggle('big', big);
    this.toastShare = sh ? sh.share : null; e.shareT.hidden = !sh || this.edit; e.toast.hidden = false;
    if (fresh || this.toastTop !== top) { replay(e.toast, 'in'); if (!this.edit) this.audio.play(big ? 'fanfare' : 'toast'); }
    this.toastTop = top;
    this.toastT = Math.max(...parts.map((p) => p.until)) - this.time;
    // a compact banner one grid step under the top bar (the bar's height changes with the goal text and language)
    const rr = this.root.getBoundingClientRect(), tb = this.root.querySelector('.top-bar').getBoundingClientRect(), u = Math.min(2, Math.max(1, rr.width * 0.0027));
    e.toast.style.top = `${Math.round(tb.bottom - rr.top + 8 * u)}px`;
    const r = e.toast.getBoundingClientRect(); // once per change: world tags keep out of this band
    this.toastBand = [r.top - rr.top, r.bottom - rr.top, r.left - rr.left, r.right - rr.left];
  }

  /** Plays the toast's exit (lift and fade), then hides it; a new toast during the exit takes it back. */
  hideToast() {
    const t = this.el.toast; if (t.hidden || t.classList.contains('out')) return;
    t.classList.add('out'); clearTimeout(this.toastHideT);
    this.toastHideT = setTimeout(() => { if (t.classList.contains('out')) { t.hidden = true; t.classList.remove('out'); } }, this.reduced ? 0 : 200);
  }

  /**
   * Reward pop: coins fly from a screen point (the hero, or a button) into the Coins pill; the counter counts up as
   * each lands, with a rising coin note. amount is already in the save; flyPend holds it back from the counter.
   */
  flyCoins(amount, from) {
    if (this.edit || !amount) return;
    const e = this.el, rr = this.root.getBoundingClientRect(), ir = e.coins.querySelector('.ico').getBoundingClientRect();
    let x0, y0;
    if (from && from.getBoundingClientRect) { const r = from.getBoundingClientRect(); x0 = r.left + r.width / 2 - rr.left; y0 = r.top + r.height / 2 - rr.top; }
    else { this.v3.set(this.sk.x, this.sk.y + 1.4, this.sk.z).project(this.camera); x0 = (this.v3.x * 0.5 + 0.5) * this.vw; y0 = (-this.v3.y * 0.5 + 0.5) * this.vh; }
    const x1 = ir.left + ir.width / 2 - rr.left, y1 = ir.top + ir.height / 2 - rr.top;
    if (this.reduced || !e.fly.animate || x0 !== x0) { this.bumpCoins(); return; }
    const n = clamp(Math.round(amount / 25), 3, 8), share = amount / n;
    this.flyPend += amount; this.flyUntil = this.time + 2.5;
    e.fly.classList.toggle('over', !!from); // world coins dive under the glass pills; coins from a menu fly over it
    for (let i = 0; i < n; i++) {
      const c = document.createElement('div'); c.className = 'fly-coin'; c.innerHTML = svg('coin'); e.fly.appendChild(c);
      const a = (i / n) * Math.PI * 2 + 0.4, sx = x0 + Math.cos(a) * 26, sy = y0 + Math.sin(a) * 18, mx = (sx + x1) / 2 + Math.cos(a) * 60, my = Math.min(sy, y1) + (sy - y1) * 0.15 - 40;
      const anim = c.animate([
        { transform: `translate(${x0}px,${y0}px) scale(.3)`, opacity: 0 },
        { transform: `translate(${sx}px,${sy}px) scale(1.15)`, opacity: 1, offset: 0.22 },
        { transform: `translate(${mx}px,${my}px) scale(1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${x1}px,${y1}px) scale(.7)`, opacity: 1 }
      ], { duration: 720 + i * 40, delay: i * 55, easing: 'cubic-bezier(.45,0,.7,1)', fill: 'backwards' });
      const land = () => { c.remove(); if (this.destroyed) return; this.flyPend = Math.max(0, this.flyPend - share); this.audio.play('coin', i + 2); this.bumpCoins(); };
      anim.onfinish = land; anim.oncancel = land;
    }
  }

  bumpCoins() { const e = this.el; replay(e.coins, 'bump'); replay(e.coins.querySelector('.ico'), 'spin'); }

  /** A short message at most once per cooldown window. */
  hint(key, text, cd = 4, cool = true) {
    if ((this.msgCool[key] || 0) > this.time) return;
    this.msgCool[key] = this.time + cd; this.showToast(text, cool);
  }

  // ---------------------------------------------------------------- input
  /** Edit-mode camera orbit: lets the creator inspect the park while gameplay physics/scoring stay disabled. */
  bindEditInput() {
    const R = this.root;
    this.on(R, 'pointerdown', (ev) => {
      const rc = this.rootRc;
      this.camDrag = { id: ev.pointerId, x: ev.clientX - rc.left, y: ev.clientY - rc.top };
    });
    this.on(R, 'pointermove', (ev) => {
      const cd = this.camDrag; if (!cd || ev.pointerId !== cd.id) return;
      const rc = this.rootRc, x = ev.clientX - rc.left, y = ev.clientY - rc.top, C = this.cfg.camera;
      this.camYaw = wrapA(this.camYaw - (x - cd.x) * C.swipeYaw);
      this.camPitch = clamp(this.camPitch + (y - cd.y) * C.swipePitch, C.pitchMin, C.pitchMax);
      cd.x = x; cd.y = y; this.camManualT = this.time;
    });
    const up = (ev) => { if (this.camDrag && ev.pointerId === this.camDrag.id) this.endCamDrag(); };
    this.on(R, 'pointerup', up); this.on(R, 'pointercancel', up);
  }

  bindInput() {
    // An outside tap closes a panel on its lift; the browser's follow-up click
    // must not land on whatever sits under the closed backdrop.
    this.on(window, 'click', (ev) => {
      const e = this.eatClick;
      if (!e || performance.now() > e.until || Math.hypot(ev.clientX - e.x, ev.clientY - e.y) > 40) return;
      this.eatClick = null; ev.stopImmediatePropagation(); ev.preventDefault();
    }, true);
    const R = this.root, e = this.el;
    const unlock = () => this.audio.unlock();
    // Two fingers at once: the stick (lower-left zone only) and a camera swipe (anywhere else that is not a button) each
    // follow their own pointer id. A new touch replaces the stick only when it lands in the stick zone or reuses the
    // stick's id (the app's lost-lift case); an empty-area tap never jumps (JUMP is the button).
    const dn = (ev) => {
      unlock(); this.idleT = 0; this.lastDownId = ev.pointerId;
      // any new press ends a tracked grind hold from the same (or a lost) finger
      if (this.grindHold && ev.pointerId === this.grindHold.id && !ev.target.closest('#btn-grind')) this.grindHold = null;
      if (this.stick && ev.pointerId === this.stick.id) this.endStick(); // same id: that finger lifted without telling us
      if (this.camDrag && ev.pointerId === this.camDrag.id) this.endCamDrag();
      if (this.modalKind || ev.target.closest('button') || this.edit) return;
      const rc = this.rootRc, x = ev.clientX - rc.left, y = ev.clientY - rc.top; // cached on resize: no forced layout per touch
      if (this.inStickZone(x, y)) { // same layout in every language
        this.endStick();
        this.stick = { id: ev.pointerId, x0: x, y0: y, x, y, t: this.time, lastMove: this.time, refYaw: this.camYaw };
        e.stick.style.left = x + 'px'; e.stick.style.top = y + 'px'; e.knob.style.transform = ''; e.stick.hidden = false;
      } else this.camDrag = { id: ev.pointerId, x, y };
    };
    // a lost stick finger: when a new touch starts and the browser lists no other finger, a still stick is a ghost
    this.on(R, 'touchstart', (ev) => { const st = this.stick; if (st && st.id !== this.lastDownId && ev.touches.length <= 1 && this.time - st.lastMove > 0.5) this.endStick(); }, { passive: true });
    const mv = (ev) => {
      const rc = this.rootRc, cd = this.camDrag;
      if (cd && ev.pointerId === cd.id) {
        const x = ev.clientX - rc.left, y = ev.clientY - rc.top, C = this.cfg.camera;
        this.camYaw = wrapA(this.camYaw - (x - cd.x) * C.swipeYaw); this.camPitch = clamp(this.camPitch + (y - cd.y) * C.swipePitch, C.pitchMin, C.pitchMax);
        cd.x = x; cd.y = y; this.camManualT = this.time; this.camHome = false; this.did.look = true;
        return;
      }
      const st = this.stick; if (!st || ev.pointerId !== st.id) return;
      st.x = ev.clientX - rc.left; st.y = ev.clientY - rc.top; st.lastMove = this.time;
      const R0 = this.stickR(), dx = st.x - st.x0, dy = st.y - st.y0, d = Math.hypot(dx, dy), k = d > R0 ? R0 / d : 1;
      e.knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    };
    const up = (ev) => {
      if (this.stick && ev.pointerId === this.stick.id) this.endStick();
      if (this.camDrag && ev.pointerId === this.camDrag.id) this.endCamDrag();
      if (this.grindHold && ev.pointerId === this.grindHold.id) this.grindHold = null;
    };
    this.on(R, 'pointerdown', dn); this.on(R, 'pointermove', mv); this.on(R, 'pointerup', up); this.on(R, 'pointercancel', up);
    this.on(R, 'lostpointercapture', up);
    const drop = () => { this.endStick(); this.endCamDrag(); this.grindHold = null; this.keys = {}; this.stopRumble(); };
    this.on(window, 'blur', () => { drop(); this.audio.suspend(); }); // the app went to the background: music and effects pause
    this.on(window, 'focus', () => { if (!document.hidden) this.audio.resume(); });
    this.on(window, 'pagehide', () => { drop(); this.audio.suspend(); }); // an app pause ends any followed finger
    // desktop: a mouse drag anywhere off the buttons turns the camera (handled above: a mouse press outside the stick zone)
    const act = (el, fn) => this.on(el, 'pointerdown', (ev) => { el.classList.add('down'); setTimeout(() => el.classList.remove('down'), 140); fn(ev); });
    act(e.jump, () => { this.press.jump = true; });
    act(e.grind, (ev) => { this.press.grind = true; this.grindHold = { id: ev.pointerId, until: this.time + this.cfg.skate.manualMaxTime }; });
    act(e.boost, () => { this.press.boost = true; });
    const click = (el, fn) => this.offs.push(onTap(el, () => { unlock(); this.audio.play('ui'); fn(); }));
    click(e.quests, () => this.openModal('quests')); click(e.gear, () => this.openModal('gear'));
    click(e.opts, () => this.openModal('opts'));
    click(e.skip, () => this.finishFtue(true));
    click(e.shareT, () => this.share(this.toastShare));
    this.on(window, 'keydown', (ev) => {
      this.idleT = 0;
      unlock();
      const k = ev.key.toLowerCase();
      if (!this.keys[k]) {
        if (k === ' ') this.press.jump = true;
        if (k === 'e' || k === 'shift') this.press.grind = true;
        if (k === 'f') this.press.boost = true;
        if (k === 'q') this.openModal('quests'); if (k === 'g') this.openModal('gear'); if (k === 'l') this.cycleLang(); if (k === 'm') this.toggleMute();
        if (k === 'escape') this.closeModal();
      }
      this.keys[k] = true;
      if (k === ' ' || k.startsWith('arrow')) ev.preventDefault();
    });
    this.on(window, 'keyup', (ev) => { this.keys[ev.key.toLowerCase()] = false; });
  }

  /** The stick zone: the lower-left part of the screen (where the resting stick sits). */
  inStickZone(x, y) { return x < this.vw * 0.46 && y > this.vh * 0.5; }
  endCamDrag() { if (this.camDrag) this.camManualT = this.time; this.camDrag = null; }

  stickR() { return Math.max(36, this.vw * 0.12); } // vw/vh are cached on resize: a clientWidth read per step forced a layout per frame
  endStick() { if (this.stick) this.stickEndT = this.time; this.stick = null; this.el.stick.hidden = true; }

  /** Reads this step's input from stick, keys and button presses. */
  readInput() {
    const k = this.keys, inp = this._inp || (this._inp = { dx: 0, dz: 0, mag: 0, back: false, jump: false, grind: false, grindHeld: false, boost: false });
    let sx = 0, sy = 0, yaw = this.camYaw;
    if (this.stick) { const st = this.stick, R0 = this.stickR(); sx = (st.x - st.x0) / R0; sy = (st.y - st.y0) / R0; } // relative to the camera as it is now
    const kx = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), ky = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0);
    if (kx || ky) { sx = kx; sy = ky; yaw = this.camYaw; if (ky === 0) sy = -0.35; }
    const m = Math.min(1, Math.hypot(sx, sy));
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;
    let wx = rx * sx - fx * sy, wz = rz * sx - fz * sy;
    // thumb 1:1 ON SCREEN: map the drag through the camera projection at the skater's spot, so a diagonal drag is a
    // diagonal on screen too (a plain yaw basis bends it by the camera's tilt). Carving stays a visual lean only.
    if (this.stick && m > 0.05) {
      const c = this.camera, h = this.sk, P = this._pj || (this._pj = [0, 1, 2].map(() => new window.THREE.Vector3()));
      c.updateMatrixWorld(); P[0].set(h.x, h.y, h.z).project(c); P[1].set(h.x + rx, h.y, h.z + rz).project(c); P[2].set(h.x + fx, h.y, h.z + fz).project(c);
      const W2 = this.vw, H2 = this.vh, ax = (P[1].x - P[0].x) * W2, ay = (P[0].y - P[1].y) * H2, bx = (P[2].x - P[0].x) * W2, by = (P[0].y - P[2].y) * H2, det = ax * by - ay * bx;
      if (P[0].z < 1 && Math.abs(det) > 1e-6) { const a = (sx * by - sy * bx) / det, bb = (ax * sy - ay * sx) / det; wx = rx * a + fx * bb; wz = rz * a + fz * bb; }
    }
    const wl = Math.hypot(wx, wz) || 1;
    inp.dx = wx / wl; inp.dz = wz / wl; inp.mag = m < 0.12 ? 0 : m;
    inp.back = sy > 0.45 || (this.flight && this.flight.surf === WATERFALL.rampId);
    inp.jump = this.press.jump; inp.grind = this.press.grind; inp.boost = this.press.boost;
    if (this.grindHold && this.time > this.grindHold.until) this.grindHold = null;
    inp.grindHeld = !!this.grindHold || !!(k.e || k.shift);
    this.press.jump = this.press.grind = this.press.boost = false;
    return inp;
  }

  // ---------------------------------------------------------------- loop
  loop(tms) {
    if (this.destroyed || this.ctxLost) return;
    this.raf = requestAnimationFrame((t) => this.loop(t));
    if (this.paused) { this.last = tms; return; }
    let dt = Math.min(0.1, (tms - this.last) / 1000); this.last = tms;
    this.time += dt; this.frame++; this.dtFrame = dt;
    this.adaptQuality(dt);
    if (((this.dprTick = (this.dprTick || 0) + dt) > 0.5)) { this.dprTick = 0; const d = window.devicePixelRatio || 1; if (d !== this.dprSeen) { this.dprSeen = d; this.resize(); } } // moved to another screen or zoomed
    const now = Date.now(), frenzy = frenzyOn(this.s, now);
    if (this.slowT > 0) { this.slowT -= dt; dt *= 0.35; }
    if (this.hitStop > 0) this.hitStop -= dt;
    else if (!this.modalKind && !this.edit) {
      this.acc += dt; let n = 0;
      while (this.acc >= DT && n < this.cfg.quality.maxSubsteps) {
        const inp = this.readInput();
        this.prevYaw = this.sk.yaw;
        step(this.W, this.sk, inp, this.cfg, this.mods, DT, frenzy);
        this.handleEvents(frenzy);
        this.acc -= DT; n++;
        if (this.hitStop > 0) { this.acc = 0; break; }
      }
      if (n >= this.cfg.quality.maxSubsteps) this.acc = 0; // a very slow frame runs the world a touch slower instead of spiralling
    }
    const sk = this.sk;
    if (this._rumbleMode === 'boost' && sk.boostT <= 0) this.stopRumble();
    if (!this.edit && (sk.y < -6 || Math.abs(sk.x) > 72 || Math.abs(sk.z) > 72)) this.respawn();
    if (!this.edit) { this.world(dt, now); this.updateFtue(); this.updateIdleHint(dt); }
    this.comboShowT = Math.max(0, this.comboShowT - dt);
    // visuals
    const turn = this.edit ? 0 : wrapA(sk.yaw - this.prevYaw) / DT;
    const pushing = !this.edit && !!(this.stick || this.keys.w || this.keys.arrowup) && sk.speed < this.cfg.skate.baseCruiseSpeed * this.mods.speed - 0.3;
    this.skater.update(sk, dt, { turn, pushing, frenzy });
    if (!this.sun.castShadow && sk.mode !== 'GRIND') {
      const gy = sampleGround(this.W, sk.x, sk.z, sk.y + 0.3, this._bg || (this._bg = {})).y, h = Math.max(0, sk.y - gy), k = Math.max(0.35, 1 - h / 4);
      this.blob.position.set(sk.x, gy + 0.04, sk.z);
      this.blob.scale.set(k, k, 1);
      this.blob.material.opacity = 0.72 * k;
      this.blob.visible = true;
    } else this.blob.visible = false;
    const menu = !!this.modalKind; // behind an open menu the world is frozen: no effect updates, a picture every 3rd frame
    if (!menu && !this.edit) this.ghosts.update(dt, this.time, sk.x, sk.y, sk.z);
    const s = this.s;
    if (!this.padStates || this.frame % 10 === 0) this.padStates = UNLOCK_PADS.map((p) => (s.zonesUnlocked.includes(p.zone) ? 'open' : zoneOffer(s, this.cfg, p.zone).can ? 'ready' : 'locked'));
    const padStates = this.padStates;
    if (!menu) this.park.update(dt, this.time, this._hasLetter, this._hasBag, this.trial ? this.trial.next : -1, padStates);
    if (sk.mode === 'GROUND' && sk.speed > 4 && this.frame % 2 === 0) this.vfx.spray(sk.x, sk.y, sk.z, sk.yaw, clamp(sk.speed / 16, 0, 1), frenzy || sk.boostT > 0);
    if (sk.mode === 'GRIND') this.vfx.grind(sk.x, sk.y, sk.z, sk.yaw);
    // board tracks every ~0.4 m of ground riding
    if ((sk.mode === 'GROUND' || sk.mode === 'MANUAL') && sk.speed > 1.5 && Math.hypot(sk.gx || 0, sk.gz || 0) < 0.05) { const lt = this.lastTrack || (this.lastTrack = { x: sk.x, z: sk.z }); const d = Math.hypot(sk.x - lt.x, sk.z - lt.z); if (d > 3) { lt.x = sk.x; lt.z = sk.z; } else if (d > 0.4) { const n = Math.min(6, Math.floor(d / 0.4)); for (let i = 1; i <= n; i++) { const f = i * 0.4 / d, tx = lt.x + (sk.x - lt.x) * f, tz = lt.z + (sk.z - lt.z) * f; if (Math.hypot(tx, tz - 2) < 22.2 && tz > -16.2) continue; /* stone plaza: no snow tracks */ this.vfx.track(lt.x + (sk.x - lt.x) * f, sk.y, lt.z + (sk.z - lt.z) * f, sk.yaw); } lt.x += (sk.x - lt.x) * n * 0.4 / d; lt.z += (sk.z - lt.z) * n * 0.4 / d; } }
    if (this.carry) this.park.cocoa.position.set(sk.x, sk.y + 2.55, sk.z);
    this.updateCamera(dt);
    if (!menu) this.vfx.update(dt, this.time, this.camera);
    this.audio.update(sk.speed, sk.mode === 'GROUND' || sk.mode === 'MANUAL', sk.mode === 'GRIND', sk.combo.uniq);
    if (!this.edit) { this.updateGoal(); this.updateHud(now); }
    if (menu && this.frame > 3 && this.frame % 3) return;
    if (!menu && (this.frame < 3 || this.frame % (this.shadowEvery || this.cfg.quality.shadowRefreshFrames) === 0)) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    if (this.frame === 1) { // first picture is on screen: the boot splash fades out
      if (window.__load && window.__load.done) window.__load.done();
      if (!this.edit) this.audio.loadBgm(); // the music downloads after the first picture: no boot cost
      const b = document.getElementById('boot'); if (b) { b.classList.add('out'); setTimeout(() => b.remove(), 400); }
    }
  }

  respawn() {
    this.stopRumble();
    const sk = createSkater(SPAWN); sk.boost = this.sk.boost; this.sk = sk; this.flight = null; this.camHomeNow();
    if (this.carry) { this.carry = null; this.dropCocoa(true); }
  }

  /**
   * Keeps frames smooth on any phone: every 0.75 s (after a warm-up that skips shader compiles) a slow window steps
   * down one rung (render scale, then rarer shadow refresh, then no sun shadows); steady fast windows win back render
   * scale. this.qLog records each step for checks.
   */
  adaptQuality(dt) {
    const Q = this.cfg.quality;
    if (this.time < Q.warmupSec) return;
    if (this.modalKind) { this.fpsT = 0; this.fpsN = 0; this.slowN = 0; return; } // a menu is not play
    this.fpsT += dt; this.fpsN++;
    if (this.fpsT < Q.adaptWindow) return;
    const fps = this.fpsN / this.fpsT; this.fpsT = 0; this.fpsN = 0; this.fpsNow = fps;
    const log = (k) => (this.qLog || (this.qLog = [])).push({ t: +this.time.toFixed(1), fps: +fps.toFixed(1), k, dpr: +this.dprCap.toFixed(2) });
    // emergency, once per session and one way: after 4 s of play two windows in a row under 28 FPS lower DPR,
    // shadow update cadence, VFX, NPC count and HUD loops — zero shader defines or shadowMap toggles (zero recompile freeze)
    this.slowN = fps < Q.emergencyFps ? this.slowN + 1 : 0;
    if (!this.emergency && this.time >= 4 && this.slowN >= 2) {
      this.emergency = true; this.dprCap = Math.min(this.dprCap, 1.0); this.resize();
      if (this.sun.castShadow) this.shadowEvery = 6;
      this.vfx.setTier('low', false);
      this.ghosts.setCount(3);
      this.root.classList.add('low-tier');
      log('emergency'); return;
    }
    if (fps < Q.lowFps) {
      this.fastN = 0;
      // Only recompile-free steps mid-play: rarer shadow refresh, lighter VFX tier, fewer NPCs (never flip shader defines)
      if (this.shadowEvery !== 4 && this.sun.castShadow) { this.shadowEvery = 4; log('shadow-rate'); }
      else if (this.vfx.tier !== 'low') { this.vfx.setTier('low', false); log('vfx-low'); }
      else if (this.ghosts.n > 4) { this.ghosts.setCount(4); log('npc-4'); }
    }
    // a phone that booted at the floor tier keeps its floor shaders for the session (it still wins back render scale):
    // switching to PBR, sun shadows and full snow mid-play compiles a dozen shaders at once, a visible freeze
  }

  resize() {
    this.ftueLay = null; this.rootRc = this.root.getBoundingClientRect();
    const w = this.vw = this.root.clientWidth || 360, h = this.vh = this.root.clientHeight || 780;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.dprCap));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  onVisibility() {
    this.paused = document.hidden;
    if (this.paused) { this.stopRumble(); this.audio.suspend(); if (!this.edit) this.bridge.flush(this.s); this.endStick(); this.endCamDrag(); this.grindHold = null; this.keys = {}; } else this.audio.resume();
  }

  // ---------------------------------------------------------------- camera + beats
  /** Queues a short cinematic beat (frames a point, optional letterbox and slow motion). Lower priority waits or drops. */
  beat(x, y, z, dur, pri = 1, slow = false) {
    if (this.edit || (pri < 2 && this.beatCool > this.time)) return;
    if (this.curBeat && this.curBeat.pri >= pri) { if (pri >= 2 && this.beatQ.length < 2) this.beatQ.push({ x, y, z, dur, pri, slow }); return; }
    this.curBeat = { x, y, z, dur, pri, slow, t: 0 }; this.beatCool = this.time + 5;
    if (slow) this.slowT = 0.3;
    this.root.querySelector('#lbox-t').classList.add('on'); this.root.querySelector('#lbox-b').classList.add('on');
  }

  /**
   * Third-person camera behind the hero's heading (camera.up stays world up: no roll). Yaw eases behind sk.yaw at most
   * C.maxAutoYaw rad/s; it holds while a thumb steers the stick (so the drag stays 1:1 on screen), for C.manualHold s after
   * a camera swipe, and for a moment after a 180 degree bounce (no whip). Pitch is clamped to [C.pitchMin, C.pitchMax].
   * A spring arm sweeps the line from the pivot (head height) to the lens over the height field (12 samples) and every
   * solid: it pulls in fast when blocked and lets out slowly, never shorter than C.minDist (it tilts up instead), and the
   * lens stays C.groundClear m above the ground under it. Props that merely cross the line dissolve (park.seeU).
   */
  updateCamera(dt) {
    const T3 = window.THREE, sk = this.sk, C = this.cfg.camera, cam = this.camera;
    const dYaw = wrapA(sk.yaw - (this.lastSkYaw ?? sk.yaw)); this.lastSkYaw = sk.yaw;
    if (Math.abs(dYaw) > 2) this.camFlipT = this.time + 0.6; // a bounce or revert turned the board around: wait, then swing
    const steering = !!this.stick || this.time < (this.stickEndT ?? -1e9) + C.recenterDelay;
    const manual = !!this.camDrag || this.time < (this.camManualT ?? -1e9) + C.manualHold;
    let want = this.camYaw;
    if (this.edit) want = manual ? this.camYaw : sk.yaw + Math.sin(this.time * 0.25) * 0.5;
    else if (this.camHome) { want = sk.yaw; if (Math.abs(wrapA(want - this.camYaw)) < 0.03) this.camHome = false; }
    else if (!manual && this.time > (this.camFlipT ?? -1) && (sk.mode === 'GRIND' || (!steering && sk.speed > 1.5))) want = sk.mode === 'AIR' && Math.hypot(sk.vx || 0, sk.vz || 0) > 1 ? Math.atan2(sk.vx, sk.vz) : sk.yaw;
    const rate = sk.mode === 'AIR' ? 1.2 : sk.mode === 'GRIND' ? 3 : 2.4 + sk.speed * 0.08, mx = C.maxAutoYaw * dt;
    this.camYaw = wrapA(this.camYaw + clamp(wrapA(want - this.camYaw) * Math.min(1, dt * rate), -mx, mx));
    // pitch: the player's swipe, easing back to the default once the swipe hold is over; the arm tilts up when it is blocked
    if (!manual && !this.camDrag) this.camPitch += (C.pitch - this.camPitch) * Math.min(1, dt * 1.2);
    this.camPitch = clamp(this.camPitch, C.pitchMin, C.pitchMax);
    const sp = clamp(sk.speed / 16, 0, 1), L0 = Math.max(C.minDist, C.distance / Math.cos(C.pitch) + sp * 0.6 + (sk.mode === 'AIR' ? 1 : 0));
    const pitch = clamp(this.camPitch + (this.pitchLift || 0) + (sk.mode === 'AIR' ? 0.05 : 0), C.pitchMin, C.pitchMax);
    const fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw), cp = Math.cos(pitch), spn = Math.sin(pitch);
    const py = sk.y + 1.35; this.pivY = this.pivY == null || Math.abs(py - this.pivY) > 6 ? py : this.pivY + (py - this.pivY) * Math.min(1, dt * 8);
    const hx = sk.x, hy = this.pivY, hz = sk.z, ux = -fx * cp, uy = spn, uz = -fz * cp; // pivot and arm direction
    // sweep: height field (12 samples) then the solids
    const cg = this._cg || (this._cg = {}); let f = 1;
    for (let i = 1; i <= 12; i++) {
      const k = i / 12, x = hx + ux * L0 * k, y = hy + uy * L0 * k, z = hz + uz * L0 * k;
      if (sampleGround(this.W, x, z, 60, cg).y > y - 0.35) { f = (i - 1) / 12; break; }
    }
    const ideal = this._ci || (this._ci = new T3.Vector3()); ideal.set(hx + ux * L0, hy + uy * L0, hz + uz * L0);
    f = Math.min(f, this.armFit(hx, hy, hz, ideal));
    const need = Math.max(C.minDist, f * L0 - 0.25);
    // blocked closer than the minimum: tilt the arm up (over the wall) instead of going closer than C.minDist
    const lt = f * L0 < C.minDist + 0.6 ? C.pitchMax - this.camPitch : 0, pl = this.pitchLift || 0;
    this.pitchLift = pl + (lt - pl) * Math.min(1, dt * (lt > pl ? 3 : 0.8));
    const al = this.armLen ?? L0; this.armLen = al + (need - al) * Math.min(1, dt * (need < al ? 12 : 2)); // in fast, out slow
    if (this.armLen < C.minDist) this.armLen = C.minDist;
    cam.position.set(hx + ux * this.armLen, hy + uy * this.armLen, hz + uz * this.armLen);
    this.lensOut(cam.position);
    const gq = sampleGround(this.W, cam.position.x, cam.position.z, 60, cg); if (cam.position.y < gq.y + C.groundClear) cam.position.y = gq.y + C.groundClear;
    this.camPos.copy(cam.position);
    const ahead = 2.2 * Math.min(1, this.armLen / L0);
    this.camLook.x = sk.x + fx * ahead; this.camLook.z = sk.z + fz * ahead; this.camLook.y += (sk.y + 1.1 - this.camLook.y) * Math.min(1, dt * 6);
    const look = this.v3.copy(this.camLook);
    // a key moment only nods the view toward it (letterbox, slow motion); the camera never leaves its place behind the hero
    const b = this.curBeat;
    if (b) {
      b.t += dt; const q = b.t / b.dur, e = q < 0.25 ? q / 0.25 : q > 0.75 ? (1 - q) / 0.25 : 1, s = e * e * (3 - 2 * e);
      if (Math.hypot(b.x - sk.x, b.z - sk.z) < 30) look.lerp((this._bv || (this._bv = new T3.Vector3())).set(b.x, b.y, b.z), s * 0.15);
      if (q >= 1) {
        this.curBeat = null;
        this.root.querySelector('#lbox-t').classList.remove('on'); this.root.querySelector('#lbox-b').classList.remove('on');
        if (this.beatQ.length) { const n = this.beatQ.shift(); this.beat(n.x, n.y, n.z, n.dur, n.pri, n.slow); }
      }
    }
    if (this.shake > 0) { this.juice.triggerHit({ trauma: this.shake, hitStop: 0 }); this.shake = 0; } // trauma in, smooth harmonic shake out
    const jf = this.juice.stepFrame(dt);
    cam.position.x += jf.offsetX; cam.position.y += jf.offsetY;
    cam.up.set(0, 1, 0); cam.lookAt(look);
    this.park.occlude(cam.position, sk.x, sk.y + 1, sk.z, dt);
    this.park.seeU.uKwsCam.value.copy(cam.position); this.park.seeU.uKwsHero.value.set(sk.x, sk.y + 0.9, sk.z);
    // comfort: no camera roll, and the speed and boost widening together stay within C.fovMax degrees
    const fov = C.fov + Math.min(C.fovMax, (sk.boostT > 0 ? C.boostFov - C.fov : 0) + sp * 2);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
    this.sun.position.set(sk.x - 16, sk.y + 30, sk.z - 10); this.sun.target.position.set(sk.x, sk.y, sk.z);
  }

  /** Moves a lens that ended up inside a solid out of it: out of a post or trunk sideways, above a roof. */
  lensOut(c) {
    const S = this.W.solids; if (!S) return;
    for (const o of S.c) {
      if ((o.zone && this.W.locked[o.zone]) || c.y > o.y1 + 0.3) continue;
      const dx = c.x - o.x, dz = c.z - o.z, R = o.r + 0.3, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 1e-3; c.x = o.x + dx / d * R; c.z = o.z + dz / d * R;
    }
    for (const o of S.b) if (c.x > o.x0 - 0.3 && c.x < o.x1 + 0.3 && c.z > o.z0 - 0.3 && c.z < o.z1 + 0.3 && c.y < o.y1 + 0.4) c.y = o.y1 + 0.4;
  }

  /** Swings the camera home behind the hero at the default pitch (respawn, reset). */
  camHomeNow() { this.camHome = true; this.camManualT = -1e9; this.camDrag = null; this.camFlipT = -1; this.pivY = null; this.pitchLift = 0; this.camPitch = this.cfg.camera.pitch; }

  armFit(hx, hy, hz, c) {
    const S = this.W.solids; if (!S) return 1;
    const dx = c.x - hx, dy = c.y - hy, dz = c.z - hz, m = 0.4; let f = 1;
    for (const o of S.c) {
      const ox = c.x - o.x, oz = c.z - o.z, R = o.r + m; if (ox * ox + oz * oz >= R * R || c.y < o.y0 - m || c.y > o.y1 + m) continue;
      // first f where the arm leaves the circle, walking from the lens back toward her: solve |h + d f - o| = R
      const px = hx - o.x, pz = hz - o.z, a = dx * dx + dz * dz || 1e-6, b = px * dx + pz * dz, k = px * px + pz * pz - R * R, D = b * b - a * k;
      if (D > 0) f = Math.min(f, (-b - Math.sqrt(D)) / a);
    }
    for (const o of S.b) {
      if (c.x < o.x0 - m || c.x > o.x1 + m || c.z < o.z0 - m || c.z > o.z1 + m || c.y > o.y1 + m) continue;
      for (let i = 20; i >= 0; i--) { const g = i / 20, x = hx + dx * g, z = hz + dz * g; if (!(x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m)) { f = Math.min(f, g); break; } }
    }
    return Math.max(0.3, f);
  }

  // ---------------------------------------------------------------- events
  handleEvents(frenzy) {
    const sk = this.sk, s = this.s, ev = sk.events;
    for (let i = 0; i < ev.length; i++) {
      const { type, a, b } = ev[i];
      switch (type) {
        case 'boost': this.audio.play('boost'); this.vfx.ring(sk.x, sk.y + 0.3, sk.z, 3, '#7ff0ff'); this.bridge.haptic('tap'); this.startRumble('boost', { intensity: 0.42, sharpness: 0.55 }); break;
        case 'ollie': this.audio.play('pop'); this.vfx.pop(sk.x, sk.y, sk.z); this.bridge.haptic('tick'); this.flight = this.flight || { surf: sk.launchSurf && sk.launchSurf.id, back: false, ring: false, x0: sk.x }; break;
        case 'launch': this.flight = { surf: b, back: false, ring: false, x0: sk.x }; this.shake = Math.max(this.shake, 0.25); if (b === 'bowl2' && a > 6) this.hint('hop', T('hopOut'), 30); break;
        case 'trick': {
          const name = T(a); this.lastTrick = name; this.comboShowT = 1.4; this.popCombo();
          this.audio.play(BIG[a] ? 'big' : 'trick', sk.combo.uniq); this.vfx.trick(sk.x, sk.y, sk.z, !!BIG[a]); this.hitStop = 0.055; this.bridge.haptic(BIG[a] ? { intensity: 0.75, sharpness: 0.8 } : 'tap');
          if (a.endsWith('backflip') && this.flight) this.flight.back = true;
          if (a === 'kickflip') { s.stats.kickflip++; this.bumpB('kickflip', 1); }
          s.stats.airTricks++; this.bumpB('airTricks', 1);
          this.did.trick = true; this.bailRun = 0;
          if (a === 'dbackflip' || a === 'aurora') this.beat(sk.x, sk.y + 1, sk.z, 0.9, 1, true);
          break;
        }
        case 'grindStart': this.audio.play('grindStart'); this.bridge.haptic('tick'); this.startRumble('grind', { intensity: 0.28, sharpness: 0.85 }); this.lastTrick = T('grindT'); this.comboShowT = 1; this.popCombo(); this.did.grind = true; this.flight = null; break;
        case 'grindEnd': {
          if (this._rumbleMode === 'grind') this.stopRumble();
          s.stats.grindM += Math.round(b); this.bumpB('grindM', Math.round(b));
          const r = this.W.rails.find((x) => x.id === a);
          if (a === 'r5' && r && sk.railS >= r.len - 0.8) this.quest('c1_crane');
          if (a === 'r6' && b >= 20) this.quest('c3_spiral');
          break;
        }
        case 'manualStart': this.lastTrick = T('manualT'); this.comboShowT = 1; this.popCombo(); break;
        case 'manualEnd': this.bumpB('manualS', a); break;
        case 'bank': this.onBanked(a, b); this.bridge.haptic(b && b.mult >= 4 ? 'success' : 'tap'); break;
        case 'bail':
          this.stopRumble();
          this.audio.play('bail'); this.vfx.bail(sk.x, sk.y, sk.z); this.shake = 0.6; this.bridge.haptic('thud');
          // the toast says how to land it; three bails in a row turn on a one-landing assist
          this.bailRun = (this.bailRun || 0) + 1;
          if (this.bailRun >= 3) { this.bailRun = 0; sk.assist = true; this.showToast(T('assistOn'), true, false, 2.4, 2, 'star'); }
          else this.showToast(T('bail'), true, false, 2.2);
          this.lastTrick = ''; this.flight = null;
          if (this.carry) { this.carry = null; this.dropCocoa(true); }
          break;
        case 'land': {
          const k = clamp(a / 14, 0, 1); this.vfx.land(sk.x, sk.y, sk.z, k); this.audio.play('land'); this.skater.landSquash(k); this.shake = Math.max(this.shake, k * 0.4); this.bridge.haptic(k >= 0.45 ? 'thud' : 'tick');
          const f = this.flight;
          if (f && f.surf === WATERFALL.rampId && f.back && sk.x >= WATERFALL.landX - 1) this.quest('c2_waterfall');
          if (f && f.ring && b >= 2) this.quest('c5_aurora');
          if (b >= 2) this.skater.cheer();
          this.flight = null;
          break;
        }
        case 'bump': this.audio.play('bump'); this.lockedHint(); break;
        default: break;
      }
    }
    ev.length = 0;
    void frenzy;
  }

  popCombo() { const c = this.el.combo; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }

  lockedHint() {
    const sk = this.sk, z = zoneAt(sk.x + Math.sin(sk.yaw) * 2, sk.z + Math.cos(sk.yaw) * 2);
    if (this.W.locked[z]) this.hint('lock', T('lockedZone'), 5);
  }

  onBanked(total, info) {
    const s = this.s, prevBest = s.bestCombo, d0 = s.daily.done.length, armed = s.vault.armed;
    const r = onBank(s, this.cfg, total, info, this.mods, zoneAt(this.sk.x, this.sk.z));
    this.audio.play('bank'); // the coins fly to the Coins pill: no coin toast or banner in play
    this.vfx.burst(this.sk.x, this.sk.y + 1.4, this.sk.z, 10, '#ffd23f', 4, this.vfx.sparks, 1.2, 0);
    this.flyCoins(r.coins); if (total >= 2000) this.shake = Math.max(this.shake, 0.35);
    for (const q of r.quests) this.questDone(q);
    for (const id of s.daily.done.slice(d0)) this.bountyDone(id);
    // a record is news once per session, then only when it beats the last announced one by 25 %
    if (prevBest > 0 && total > prevBest && total >= 1000 && total >= (this.bestToldAt || 0) * 1.25) {
      this.bestToldAt = total; this.showToast(`${T('newBest')} ${fmt(total)}`, false, { kind: 'best', n: total }, 3.6, 2); this.beat(this.sk.x, this.sk.y + 1, this.sk.z, 0.8, 1);
    }
    if (!armed && s.vault.armed) { this.showToast(`${T('vaultTitle')}: ${T('vaultWait')}`, true, false, 2.6, 2); this.beat(VAULT_POS.x, 3, VAULT_POS.z, 1.2, 2); }
    this.bridge.submitScore(s.weeklyScore, (rk) => this.setRank(rk));
    this.save();
  }

  bumpB(stat, n) { for (const id of bump(this.s, stat, n, this.cfg)) this.bountyDone(id); }

  bountyDone(id) { this.audio.play('quest'); this.flyCoins(this.cfg.economy.bountyCoins); this.showToast(T('bountyNamed', { b: T(id), n: this.cfg.economy.bountyCoins }), false, false, 2.4, 1, 'check'); }

  /** Weekly rank from the leaderboard; a better rank than the last one told gets a Rank up toast (45 s apart). */
  setRank(r, quiet = false) {
    const prev = this.rank; this.rank = r;
    if (r && r !== prev && prev) { replay(this.el.opts, 'bump'); replay(this.el.opts.querySelector('.ico'), 'wig'); }
    if (quiet || !r || !prev || r >= prev || (this.rankToldT || -1e9) + 45 > this.time) return;
    this.rankToldT = this.time; this.audio.play('gate', 2);
    this.showToast(T('rankUp', { n: r }), false, { kind: 'rank', n: r }, 3.6, 2);
  }



  quest(id) { const q = completeQuest(this.s, id); if (q) this.questDone(q); }

  questDone(q) {
    if (!q || !q.coins) return;
    this.audio.play('quest'); this.skater.cheer(); this.bridge.haptic('success'); this.flyCoins(q.coins); this.shake = Math.max(this.shake, 0.3);
    this.vfx.confettiBurst(this.sk.x, this.sk.y + 2, this.sk.z, 40);
    this.showToast(`${T('questClear')} ${T(q.id)} ${T('coinsPlus', { n: q.coins })}`, false, { kind: 'quest', id: q.id }, 3.6, 3);
    this.beat(this.sk.x, this.sk.y + 1, this.sk.z, 1.0, 1);
    if (this.pinned === q.id) this.pinned = null;
    this.bridge.submitScore(this.s.weeklyScore, (rk) => this.setRank(rk), true);
    this.save();
  }

  // ---------------------------------------------------------------- world interactions
  world(dt, now) {
    if (this.modalKind) return; // timers and pickups pause with the physics while a menu is open
    const s = this.s, sk = this.sk, cfg = this.cfg, near = (x, y, z, r) => (sk.x - x) ** 2 + (sk.y + 0.8 - y) ** 2 + (sk.z - z) ** 2 < r * r;
    // coins
    for (const c of this.park.coins) if (!c.taken && !c.hidden && near(c.x, c.y, c.z, 1.4)) {
      c.taken = true; c.back = this.time + cfg.scoring.coinRespawnSec;
      s.coins += Math.round(cfg.scoring.coinPickup * this.mods.coins); this.coinN = (this.coinN || 0) + 1;
      this.audio.play('coin', this.coinN); this.bridge.haptic('tick'); this.vfx.coin(c.x, c.y, c.z); this.bumpCoins(); this.bumpB('pickups', 1); this.save();
    }
    // letters
    for (const L of LETTERS) if (!s.letters.includes(L.l) && near(L.x, L.y, L.z, 2)) {
      const r = onLetter(s, L.l); this.audio.play('letter', s.letters.length); this.bridge.haptic('tap'); this.vfx.confettiBurst(L.x, L.y, L.z, 24); this.skater.cheer();
      this.showToast(`${T('tLetter', { l: L.l })}  ${s.letters.length}/4`, true, false, 1.4);
      if (r && r.coins) this.questDone(r); this.save();
    }
    // snow bags
    BAGS.forEach((b, i) => {
      if (s.bags.includes(i) || this.W.locked[zoneAt(b.x, b.z)] || !near(b.x, b.y, b.z, 1.8)) return;
      const r = onBag(s, i); this.audio.play('letter', i); this.bridge.haptic('tap'); this.vfx.confettiBurst(b.x, b.y, b.z, 30);
      this.showToast(`${T('tBag')}  ${s.bags.length}/5`, true, false, 1.4);
      if (r && r.coins) this.questDone(r); this.save();
    });
    // time trial gates
    const tr = this.trial;
    if (tr) {
      tr.t -= dt;
      const g = GATES[tr.next];
      if (Math.hypot(sk.x - g.x, sk.z - g.z) < 2.6 && sk.y < 4) {
        tr.next++; this.audio.play('gate', tr.next); this.bridge.haptic('tick'); this.vfx.ring(g.x, 1.2, g.z, 3, '#3fe6ff');
        if (tr.next >= GATES.length) { this.trial = null; this.quest('q5_timetrial'); this.vfx.confettiBurst(g.x, 2, g.z); }
      } else if (tr.t <= 0) { this.trial = null; this.showToast(T('trialFail'), true); this.audio.play('bail'); }
    } else if (Math.hypot(sk.x - GATES[0].x, sk.z - GATES[0].z) < 2.6 && sk.y < 4 && (this.msgCool.trial || 0) < this.time) {
      this.trial = { next: 1, t: 45 }; this.msgCool.trial = this.time + 3; this.audio.play('gate', 0); this.bridge.haptic('tick'); this.showToast(T('trialGo'), true);
    }
    // cocoa delivery
    if (this.carry) {
      this.carry.t -= dt;
      if (Math.hypot(sk.x - COCOA.drop.x, sk.z - COCOA.drop.z) < COCOA.drop.r) { this.carry = null; this.dropCocoa(false); this.quest('q6_delivery'); }
      else if (this.carry.t <= 0) { this.carry = null; this.dropCocoa(true); }
    } else if (Math.hypot(sk.x - COCOA.pick.x, sk.z - COCOA.pick.z) < 1.8 && sk.y < 3 && (this.msgCool.cocoa || 0) < this.time) {
      this.carry = { t: COCOA.limit }; this.audio.play('buy'); this.bridge.haptic('tick');
    }
    // unlock pads
    for (const p of UNLOCK_PADS) {
      if (s.zonesUnlocked.includes(p.zone) || Math.hypot(sk.x - p.x, sk.z - p.z) > p.r || sk.y > 1.5) continue;
      const res = unlockZone(s, cfg, p.zone);
      if (res) this.zoneOpened(p.zone, res);
      else { const o = zoneOffer(s, cfg, p.zone); this.hint('pad' + p.zone, o.needZone2 ? T('needZone2') : T('need', { n: fmt(o.cost) }), 4); }
    }
    // vault kiosk
    if (!this.trial && !this.carry && Math.hypot(sk.x - VAULT_POS.x, sk.z - VAULT_POS.z) < 3.2 && vaultStatus(s, cfg, now) === 'ready' && (this.msgCool.vault || 0) < this.time) { this.msgCool.vault = this.time + 20; this.openModal('vault', false, true); }
    // aurora ring
    if (this.flight && !this.flight.ring && Math.abs(sk.z - RING.z) < 1.2 && Math.hypot(sk.x - RING.x, sk.y + 0.8 - RING.y) < RING.r) {
      this.flight.ring = true; this.vfx.confettiBurst(RING.x, RING.y, RING.z, 50); this.audio.play('big', 3); this.beat(RING.x, RING.y, RING.z, 1.0, 2, true);
    }
    // soccer
    const on = sk.mode === 'GROUND' || sk.mode === 'MANUAL';
    if (this.park.updateBall(dt, sk.x, sk.z, Math.sin(sk.yaw) * sk.speed, Math.cos(sk.yaw) * sk.speed, on)) {
      this.audio.play('goal'); this.vfx.confettiBurst(SOCCER.goal.x0 + 3, 2, SOCCER.goal.z0, 60); this.showToast(T('goalScored'), false, false, 1.5);
      this.beat((SOCCER.goal.x0 + SOCCER.goal.x1) / 2, 1.5, SOCCER.goal.z0, 1.2, 2); this.quest('c4_soccer');
    }
    // weekly roll-over check
    this.weekT += dt;
    if (this.weekT > 10) { this.weekT = 0; if (rollWeek(s, now)) this.save(); }
    if (this.did.move === false && sk.moved > 3) this.did.move = true;
  }

  dropCocoa(fail) {
    this.park.cocoa.position.set(COCOA.pick.x, 1.05, COCOA.pick.z);
    if (fail) { this.showToast(T('cocoaFail'), true); this.msgCool.cocoa = this.time + 2; } else this.vfx.confettiBurst(COCOA.drop.x, 3, COCOA.drop.z, 40);
  }

  zoneOpened(zone, res) {
    this.W.locked[zone] = false; this.park.setLocked(zone, false, true);
    this.audio.play('unlock'); this.bridge.haptic('success');
    const c = zone === 2 ? { x: 44, y: 3, z: 0 } : { x: 0, y: 4, z: 44 };
    this.vfx.confettiBurst(c.x, c.y + 2, c.z, 70); this.beat(c.x, c.y, c.z, 1.6, 3, false);
    this.showToast(T('zoneOpen', { z: T('zone' + zone) }), false, { kind: 'zone', zone }, 3.6, 3);
    if (res.quest) this.questDone(res.quest);
    this.save();
  }

  // ---------------------------------------------------------------- goal + guidance
  nearestIdx(list, ok) { let bi = -1, bd = 1e9; list.forEach((p, i) => { if (!ok(p, i)) return; const d = Math.hypot(p.x - this.sk.x, p.z - this.sk.z); if (d < bd) { bd = d; bi = i; } }); return bi; }

  /** Picks what the player should do now (one goal line, a world tag and the hero-to-goal chevrons). */
  pickGoal() {
    const s = this.s, now = Date.now();
    if (this.carry) return { ...COCOA.drop, y: 2, text: T('gDeliver', { n: Math.ceil(this.carry.t) }), tag: T('tGlobe') };
    if (this.trial) { const g = GATES[this.trial.next]; return { x: g.x, y: 1, z: g.z, text: T('gGate', { n: this.trial.next + 1 }), tag: T('tGate', { n: this.trial.next + 1 }) }; }
    if (vaultStatus(s, this.cfg, now) === 'ready') return { ...VAULT_POS, y: 3, text: T('gVault'), tag: T('tVault') };
    if (!this.ftueOver() && s.ftueStep >= 2) { const r = RAILS[1].pts[0]; return { x: r[0], y: r[1], z: r[2], text: T('gRail'), tag: T('tRail') }; } // the candy rail ahead of the spawn
    const open = (q) => !s.questsDone.includes(q.id) && !this.W.locked[q.zone];
    if (this.pinned) { const q = QUESTS.find((x) => x.id === this.pinned); const g = q && open(q) && questTarget(q, this); if (g) return g; }
    for (const z of [2, 3]) if (!s.zonesUnlocked.includes(z) && zoneOffer(s, this.cfg, z).can) return questTarget(QUESTS.find((q) => q.id === (z === 2 ? 'q7_zone2' : 'q8_zone3')), this);
    for (const q of QUESTS) if (open(q)) { const g = questTarget(q, this); if (g) return g; }
    return { x: 0, y: 0, z: -6, text: T('gFree'), tag: T('tRamp'), free: true };
  }

  updateGoal() {
    if (this.frame % 6 === 0 || !this.goalT) this.goalT = this.pickGoal();
    const g = this.goalT, sk = this.sk, e = this.el;
    if (this.goalKey !== g.text) { this.goalKey = g.text; this.setT(e.goal, g.text); }
    const gk = (g.tag || '') + (g.free ? 'f' : '');
    if (this.goalTag !== gk) { if (this.goalTag !== undefined && this.frame > 30) { replay(e.goal.parentNode, 'flash'); this.audio.play('gate', 4); } this.goalTag = gk; }
    this.vfx.guide(sk.x, sk.y, sk.z, g.x, g.z, this.time, !g.free && sk.mode !== 'AIR' && !this.modalKind); // the only world indicator
    // world tags: the goal, plus nearby labelled pickups (pre-allocated array & objects: zero per-frame garbage)
    const tags = this._tags; tags.length = 0; tags.push(g);
    for (const L of LETTERS) if (!this.s.letters.includes(L.l) && L.l !== g.l && Math.hypot(L.x - sk.x, L.z - sk.z) < 22) {
      const lt = this._letterTag; lt.x = L.x; lt.y = L.y; lt.z = L.z; lt.l = L.l; lt.tag = T('tLetter', { l: L.l }); tags.push(lt); break;
    }
    if (vaultStatus(this.s, this.cfg, Date.now()) !== 'off' && g.tag !== T('tVault') && Math.hypot(VAULT_POS.x - sk.x, VAULT_POS.z - sk.z) < 22) {
      this._vaultTag.tag = T('tVault'); tags.push(this._vaultTag);
    }
    const w = this.vw, h = this.vh; // cached on resize: reading clientWidth here forced a layout every frame
    e.tags.forEach((el, i) => {
      const t = tags[i];
      if (!t || g.free && i === 0) { el.hidden = true; return; }
      this.v3.set(t.x, (t.y || 0) + 2.4, t.z).project(this.camera);
      const behind = this.v3.z > 1, x = (this.v3.x * 0.5 + 0.5) * w, y = (-this.v3.y * 0.5 + 0.5) * h;
      const tb = !e.toast.hidden && this.toastBand; // a tag never sits under the toast
      const off = behind || x < 24 || x > w - 24 || y < h * 0.18 || y > h - 24 || (tb && y > tb[0] && y - 34 < tb[1] && x > tb[2] - 60 && x < tb[3] + 60);
      el.hidden = off; if (off) return;
      el.classList.toggle('pad', !!t.pad); this.setT(el, t.tag);
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%)`;
    });
  }

  // ---------------------------------------------------------------- tutorial
  ftueOver() { return this.s.ftueDone; }

  updateFtue() {
    const s = this.s, e = this.el;
    this.root.classList.toggle('ftue-on', !s.ftueDone);
    if (s.ftueDone || this.modalKind) { e.ftue.hidden = true; return; }
    const doneFlags = [this.did.move, this.did.trick, this.did.grind];
    let st = s.ftueStep;
    while (st < 3 && doneFlags[st]) st++;
    if (st !== s.ftueStep) { const from = s.ftueStep; s.ftueStep = st; this.audio.play('gate', st); this.save(); if (st > from) this.ftueCheer(); }
    if (st >= 3) { this.finishFtue(false); return; }
    e.ftue.hidden = false;
    if (this.frame % 6 && this.ftueSt === st) return;
    if (this.ftueSt === undefined) requestAnimationFrame(() => this.el.ftue.classList.add('glide'));
    this.ftueSt = st;
    // layout reads force a style pass, so the button and card boxes are read twice a second, not every 6th frame
    let L = this.ftueLay;
    if (!L || L.st !== st || this.frame - L.f >= 30) {
      const rc = this.root.getBoundingClientRect(), bb = st > 0 ? (st === 1 ? e.jump : e.grind).getBoundingClientRect() : null;
      L = this.ftueLay = { st, f: this.frame, rc, b: bb && { left: bb.left - rc.left, top: bb.top - rc.top, width: bb.width, height: bb.height }, cardTop: e.ftue.querySelector('.ftue-card').getBoundingClientRect().top - rc.top };
    }
    const rc = L.rc;
    let fx, fy;
    if (st === 0) { this.v3.set(this.sk.x, this.sk.y + 1, this.sk.z).project(this.camera); fx = (this.v3.x * 0.5 + 0.5) * rc.width; fy = (-this.v3.y * 0.5 + 0.5) * rc.height; }
    else { fx = L.b.left + L.b.width / 2; fy = L.b.top + L.b.height / 2; }
    let fs = ['calc(var(--u)*120)', 'calc(var(--u)*92)', 'calc(var(--u)*74)'][st];
    if (st === 0) { // short phones: shrink the hero ring so it ends 8 px above the hint card instead of under it
      const u = Math.min(2, Math.max(1, rc.width * 0.0027)), top = L.cardTop;
      if (top > fy) fs = Math.max(56, Math.min(120 * u, 2 * (top - 8 - fy))).toFixed(0) + 'px';
    }
    e.ftue.style.setProperty('--fs', fs); e.ftue.style.setProperty('--fx', fx.toFixed(0) + 'px'); e.ftue.style.setProperty('--fy', fy.toFixed(0) + 'px');
    // the demo hand acts out the move: a thumb drag on the left for step 1, a double tap on JUMP, a tap on GRIND
    let hx = fx, hy = fy;
    let tdy = 0, ts = '';
    if (st > 0) { // the hand hovers above the button and points down at its rim; the tap ring pulses on the button itself
      const b = L.b; hx = b.left + b.width * 0.5; hy = b.top - 4;
      tdy = b.height / 2 + 4; ts = (b.width * 0.9).toFixed(0) + 'px';
    }
    e.ftue.style.setProperty('--tdy', tdy.toFixed(0) + 'px'); if (ts) e.ftue.style.setProperty('--ts', ts); else e.ftue.style.removeProperty('--ts');
    if (st === 0) { hx = rc.width * 0.24; hy = Math.max(fy + 40, L.cardTop - 24); }
    e.ftue.style.setProperty('--hx', hx.toFixed(0) + 'px'); e.ftue.style.setProperty('--hy', hy.toFixed(0) + 'px');
    e.ftue.dataset.a = ['drag', 'double', 'tap'][st];
    this.setT(e.ftue.querySelector('.st'), T('step', { n: st + 1 }));
    this.setT(e.ftue.querySelector('.tx'), T(['ftueDrag', 'ftueJump', 'ftueGrind'][st]));
  }

  /**
   * Stuck-player guidance after the tutorial. With no touch for a while it escalates, one level at a time, and any
   * press clears it at once: L1 (cfg.guide.l1 s) the resting stick pulses with "Drag here to skate" and the goal pill
   * pops; L2 (l2) a thumb drags the stick toward the goal; L3 (l3) a soft ring marks the goal on screen.
   * The resting stick ring is always shown under the thumb spot, so a new player sees where to drag.
   */
  updateIdleHint(dt) {
    const e = this.el, G = this.cfg.guide, sk = this.sk;
    const live = this.ftueOver() && !this.modalKind && !this.stick && sk.mode !== 'AIR';
    e.rest.hidden = !this.ftueOver() || !!this.modalKind || !!this.stick;
    this.idleT = live ? (this.idleT || 0) + dt : 0;
    const L = this.idleT >= G.l3 ? 3 : this.idleT >= G.l2 ? 2 : this.idleT >= G.l1 ? 1 : 0;
    if (L !== this.idleL) {
      this.idleL = L; e.idle.hidden = !L; e.idle.dataset.l = L;
      if (L) { this.setT(e.idle.querySelector('.hint-say'), T('hintDrag')); replay(e.goal.parentNode, 'flash'); this.audio.play('gate', 4); }
    }
    if (!L || this.frame % 4) return;
    const w = this.vw, h = this.vh, rx = w * 0.25, ry = h * 0.77;
    e.idle.style.setProperty('--rx', rx.toFixed(0) + 'px'); e.idle.style.setProperty('--ry', ry.toFixed(0) + 'px');
    // the drag the thumb should make: from the hero toward the goal on screen (the stick is 1:1 with the screen)
    const g = this.goalT; if (!g) return;
    this.v3.set(sk.x, sk.y + 1, sk.z).project(this.camera); const hx = this.v3.x, hy = this.v3.y;
    this.v3.set(g.x, (g.y || 0) + 1, g.z).project(this.camera);
    const behind = this.v3.z > 1, gx = behind ? -this.v3.x : this.v3.x, gy = behind ? -this.v3.y : this.v3.y;
    let ax = (gx - hx) * w, ay = -(gy - hy) * h; if (behind) ay = Math.abs(ay) + h; // behind the lens: drag back toward it
    const a = Math.atan2(ay, ax), r = Math.min(w, h) * 0.13;
    e.idle.style.setProperty('--dx', (Math.cos(a) * r).toFixed(0) + 'px'); e.idle.style.setProperty('--dy', (Math.sin(a) * r).toFixed(0) + 'px');
  }

  /** Celebrates one finished tutorial step: card flash with a check, a popping word, a small burst and a cheer. */
  ftueCheer() {
    const e = this.el.ftue, nice = e.querySelector('.ftue-nice');
    this.setT(nice, T('nice')); replay(nice, 'go'); replay(e.querySelector('.ftue-card'), 'ok'); this.bridge.haptic('success'); // the first payoff (8-15 s) is felt, not only seen
    this.vfx.confettiBurst(this.sk.x, this.sk.y + 2, this.sk.z, 14); this.skater.cheer();
    if (!this.reduced) this.shake = Math.max(this.shake, 0.18);
  }

  finishFtue(skipped) {
    const s = this.s; if (s.ftueDone) return;
    s.ftueDone = true; s.ftueStep = 3; this.el.ftue.hidden = true;
    if (!skipped) { this.audio.play('quest'); this.vfx.confettiBurst(this.sk.x, this.sk.y + 2, this.sk.z, 36); this.skater.cheer(); }
    // hand over to the always-on guidance: goal line, world tag and the ground chevrons
    this.showToast(T('ftueDone'), false, false, 2.6, 2, 'map');
    replay(this.el.goal.parentNode, 'flash');
    this.save();
  }

  // ---------------------------------------------------------------- modals
  openModal(kind, refresh = false, auto = false) {
    this.endCamDrag();
    if (this.edit) return;
    if (this.modalKind && !refresh && this.modalKind === kind) return;
    const opening = !this.modalKind;
    this.modalKind = kind; this.endStick(); this.grindHold = null; this.stopRumble(); this.el.toast.hidden = true; this.toastT = 0;
    if (opening && auto) armPanelGuard(); // a sheet that opens by itself ignores a press already under way; a tapped one does not (a lost lift's late click must not eat the next tap)
    this.hud.classList.add('panel-on'); // HUD behind the dim fades out fully: no half-visible pills or round buttons
    const m = this.el.modal, title = { share: T('shareAsk'), quests: T('quests'), gear: T('gear'), rank: T('weeklyTitle'), vault: T('vaultTitle'), opts: T('opts') }[kind];
    const ico = { share: 'trophy', quests: 'list', gear: 'shirt', rank: 'trophy', vault: 'gem', opts: 'settings' }[kind];
    m.innerHTML = `<div class="modal-bg${opening ? ' enter' : ''}"><div class="modal" role="dialog"><div class="modal-head"><span class="modal-title">${svg(ico)}<span></span></span><button class="close-btn" id="m-close">${glyph('close')}<span></span></button></div><div class="m-body" style="display:flex;flex-direction:column;gap:calc(var(--u)*10);min-height:0"></div></div></div>`;
    m.querySelector('.modal-title span').textContent = title; m.querySelector('#m-close span').textContent = T('close');
    if (opening) this.audio.play('open');
    const bg = m.querySelector('.modal-bg');
    const shut = () => this.closeModal();
    onTap(m.querySelector('#m-close'), shut);
    // a tap anywhere outside the panel closes it and does nothing else (the backdrop covers the whole game). It closes
    // on the lift (Chrome can retarget the opening tap's click here); a lift the app swallows closes after 450 ms,
    // and a finger that drags away (a scroll that slipped off the panel) does not close it.
    let bgDown = null, bgT = 0;
    const bgClose = () => { clearTimeout(bgT); if (bgDown) this.eatClick = { x: bgDown.x, y: bgDown.y, until: performance.now() + 600 }; bgDown = null; if (this.modalKind === kind) shut(); };
    bg.addEventListener('pointerdown', (ev) => { clearTimeout(bgT); bgDown = ev.target === bg ? { x: ev.clientX, y: ev.clientY } : null; if (bgDown) bgT = setTimeout(bgClose, 450); });
    bg.addEventListener('pointermove', (ev) => { if (bgDown && Math.hypot(ev.clientX - bgDown.x, ev.clientY - bgDown.y) > 24) { clearTimeout(bgT); bgDown = null; } });
    bg.addEventListener('pointerup', (ev) => { if (bgDown && ev.target === bg) bgClose(); else { clearTimeout(bgT); bgDown = null; } });
    bg.addEventListener('pointercancel', () => { clearTimeout(bgT); bgDown = null; });
    const body = m.querySelector('.m-body');
    if (kind === 'quests') this.questsBody(body);
    if (kind === 'gear') this.gearBody(body);
    if (kind === 'rank') this.rankBody(body);
    if (kind === 'vault') this.vaultBody(body);
    if (kind === 'opts') this.optsBody(body);
    if (kind === 'share') this.shareBody(body);
    body.querySelectorAll('.row').forEach((r, i) => r.style.setProperty('--i', Math.min(i, 8)));
    // a list that still cuts a row fades at its foot; a list that fits keeps its last row crisp
    // (row layout boxes, not scrollHeight: a row still sliding in would count as overflow)
    requestAnimationFrame(() => body.querySelectorAll('.list').forEach((l) => { const r = l.lastElementChild; l.classList.toggle('scrolls', !!r && r.offsetTop + r.offsetHeight > l.clientHeight + 2); }));
  }

  /** Gameplay resumes at once; the sheet plays a short exit with no pointer events, so it never blocks a tap. */
  closeModal() {
    this.modalKind = null; const m = this.el.modal, bg = m.querySelector('.modal-bg'); this.hud.classList.remove('panel-on');
    if (!bg || this.reduced) { m.innerHTML = ''; return; }
    bg.className = 'modal-out'; this.audio.play('close');
    setTimeout(() => { if (!this.modalKind && bg.isConnected) bg.remove(); }, 180);
  }

  row(name, sub, right, cls = '', sw = '') {
    const r = document.createElement('div'); r.className = 'row ' + cls;
    r.innerHTML = `${sw ? `<i class="sw" style="background:${sw}"></i>` : ''}<div class="row-info"><span class="row-name"></span><span class="row-sub"></span></div>`;
    r.querySelector('.row-name').textContent = name; r.querySelector('.row-sub').textContent = sub;
    if (right) r.appendChild(right);
    return r;
  }

  rb(text, cls, fn) {
    const b = document.createElement('button'); b.className = 'rb ' + (cls || ''); b.textContent = text;
    if (fn) onTap(b, () => fn(b));
    return b;
  }

  questsBody(body) {
    const s = this.s, list = document.createElement('div'); list.className = 'list';
    for (const q of QUESTS) {
      const done = s.questsDone.includes(q.id), locked = this.W.locked[q.zone];
      const right = done ? this.rb(T('done'), 'ok') : locked ? this.rb(T('locked'), 'off') : this.rb(T('go'), '', () => { this.pinned = q.id; this.goalT = null; this.closeModal(); });
      list.appendChild(this.row(T(q.id), `${T(q.id + '_h')}  ·  +${q.coins}`, right, done ? 'done' : ''));
    }
    body.appendChild(list);
  }

  gearBody(body) {
    const s = this.s; this.gearTab = this.gearTab || 'hats';
    const tabs = document.createElement('div'); tabs.className = 'tabs';
    for (const cat of ['hats', 'jackets', 'decks']) {
      const t = document.createElement('button'); t.className = 'tab' + (cat === this.gearTab ? ' on' : ''); t.id = 'tab-' + cat;
      t.textContent = T({ hats: 'tabHats', jackets: 'tabJackets', decks: 'tabDecks' }[cat]);
      onTap(t, () => { this.gearTab = cat; this.audio.play('ui'); this.openModal('gear', true); });
      tabs.appendChild(t);
    }
    body.appendChild(tabs);
    const list = document.createElement('div'); list.className = 'list'; const cat = this.gearTab, slot = { hats: 'hat', jackets: 'jacket', decks: 'deck' }[cat];
    for (const it of ITEMS[cat]) {
      const owned = s.owned[cat].includes(it.id), on = s.equipped[slot] === it.id, cost = itemCost(s, cat, it.id);
      const perk = it.perk ? T('perk_' + it.perk.k, { n: Math.round(it.perk.v * 100) }) : T('perk_none');
      const right = on ? this.rb(T('equipped'), 'eq') : this.rb(owned ? T('equip') : `${T('buy')} ${fmt(cost)}`, owned || s.coins >= cost ? '' : 'off', () => {
        const res = buyOrEquip(s, cat, it.id);
        if (res === 'poor') { this.audio.play('bump'); this.showToast(T('need', { n: fmt(cost) }), true); return; }
        this.audio.play(res === 'bought' ? 'buy' : 'ui'); this.skater.setGear(s.equipped); this.mods = playerMods(s, frenzyOn(s, Date.now()));
        this.vfx.confettiBurst(this.sk.x, this.sk.y + 1.5, this.sk.z, 24); this.skater.cheer(); this.save(); this.openModal('gear', true);
      });
      list.appendChild(this.row(T('i_' + it.id), perk, right, on ? 'done' : '', `linear-gradient(135deg,${it.col} 55%,${it.col2} 55%)`));
    }
    body.appendChild(list);
  }

  rankBody(body) {
    const s = this.s, stat = (k, v) => { const d = document.createElement('div'); d.className = 'stat'; d.innerHTML = '<span></span><span class="num"></span>'; d.children[0].textContent = k; d.children[1].textContent = v; return d; };
    body.appendChild(stat(T('weekly'), fmt(s.weeklyScore)));
    body.appendChild(stat(T('best'), fmt(s.bestCombo)));
    const rk = stat(T('yourRank'), this.rank ? '#' + this.rank : '—'); body.appendChild(rk);
    const list = document.createElement('div'); list.className = 'list'; body.appendChild(list);
    const sh = document.createElement('button'); sh.className = 'big-btn'; sh.id = 'm-share'; sh.innerHTML = svg('up') + '<span></span>'; sh.lastChild.textContent = T('share');
    onTap(sh, () => { this.audio.play('ui'); this.share(); }); body.appendChild(sh);
    if (s.weeklyScore <= 0) list.appendChild(this.row(T('noRank'), '', null));
    this.bridge.submitScore(s.weeklyScore, (r) => this.setRank(r, true), true);
    this.bridge.getLeaderboard(5, (r) => this.setRank(r, true)).then((rows) => {
      if (this.modalKind !== 'rank' || !list.isConnected) return;
      rk.children[1].textContent = this.rank ? '#' + this.rank : '—';
      rows.forEach((en, i) => { const nm = String(en.username || en.name || en.displayName || '—').slice(0, 18); const sc = document.createElement('span'); sc.className = 'rb ok num'; sc.textContent = fmt(en.score || 0); list.appendChild(this.row(`#${en.rank || i + 1}  ${nm}`, '', sc)); });
    });
  }

  /** Options: sound and language, kept off the HUD so the top bar stays light. */
  optsBody(body) {
    const row = (id, ico, text, fn) => {
      const b = document.createElement('button'); b.className = 'big-btn opt'; b.id = id; b.innerHTML = svg(ico) + '<span></span>'; b.lastChild.textContent = text;
      onTap(b, () => { this.audio.play('ui'); fn(); }); body.appendChild(b);
    };
    const s = this.s, now = Date.now(), vs = vaultStatus(s, this.cfg, now);
    row('m-rank', 'trophy', T('rank') + ' ' + (this.rank ? '#' + this.rank : '—'), () => this.openModal('rank'));
    if (vs !== 'off') {
      const mid = new Date(now); mid.setHours(24, 0, 0, 0);
      const by = s.vault.lastClaimDate === dateKey(now) ? mid.getTime() : Math.min(mid.getTime(), s.vault.armedAt + this.cfg.economy.vaultHours * 36e5);
      const left = Math.max(0, by - now);
      row('m-vault', 'gem', T('vault') + ': ' + (vs === 'ready' ? T('go') : `${Math.floor(left / 36e5)}h ${Math.floor(left / 6e4) % 60}m`), () => this.openModal('vault'));
      if (vs === 'ready') body.lastChild.classList.add('hi');
    }
    row('btn-snd', this.s.muted ? 'mute' : 'sound', this.s.muted ? T('muted') : T('sound'), () => this.toggleMute());
    row('btn-lang', 'globe', T('langRow') + ': ' + LANG_LABEL[this.langNow()], () => this.cycleLang());
    // Reset progress: a second tap within 3 s confirms; the game rebuilds in place (the host frame blocks a reload)
    row('btn-reset', 'reset', T('reset'), () => {
      const b = body.querySelector('#btn-reset');
      if (!this.resetArm || this.resetArm < performance.now()) { this.resetArm = performance.now() + 3000; b.classList.add('warn'); b.lastChild.textContent = T('resetConfirm'); return; }
      this.resetProgress();
    });
  }

  vaultBody(body) {
    const s = this.s, now = Date.now(), vs = vaultStatus(s, this.cfg, now);
    const dots = document.createElement('div'); dots.className = 'dots';
    for (let i = 1; i <= 7; i++) { const d = document.createElement('i'); d.textContent = i; if (i <= Math.min(7, s.vault.streak)) d.className = 'on'; dots.appendChild(d); }
    body.appendChild(dots);
    const info = document.createElement('div'); info.className = 'stat'; info.innerHTML = '<span></span><span class="num"></span>';
    info.children[0].textContent = vs === 'ready' ? T('vaultReady') : vs === 'wait' ? T('vaultWait') : T('vaultOff');
    info.children[1].textContent = s.vault.streak ? T('streak', { n: s.vault.streak }) : ''; body.appendChild(info);
    const b = document.createElement('button'); b.className = 'big-btn' + (vs === 'ready' ? '' : ' off'); b.id = 'm-claim'; b.innerHTML = svg('gem') + '<span></span>'; b.lastChild.textContent = T('vaultClaim');
    onTap(b, () => {
      const r = claimVault(s, this.cfg, Date.now());
      if (!r) { this.audio.play('bump'); return; }
      this.audio.play('unlock'); this.mods = playerMods(s, true); this.flyCoins(r.coins, b);
      this.showToast(T('vaultGot', { n: r.coins }), false, { kind: 'best' , n: Math.max(s.weeklyBest, s.bestCombo) }, 3, 3); this.save(); this.openModal('vault', true);
      this.vfx.confettiBurst(VAULT_POS.x, 4, VAULT_POS.z, 60);
    });
    body.appendChild(b);
    const t = document.createElement('div'); t.className = 'row-sub'; t.textContent = T('dailyTitle'); body.appendChild(t);
    const list = document.createElement('div'); list.className = 'list';
    for (const id of s.daily.ids) {
      const done = s.daily.done.includes(id), goal = { b_kick5: 5, b_grind60: 60, b_score5k: 5000, b_manual10: 10, b_coins30: 30, b_air10: 10 }[id] || 1;
      const p = Math.min(goal, Math.floor(s.daily.progress[id] || 0));
      const r = this.row(T(id), `${fmt(p)}/${fmt(goal)}  ·  +${this.cfg.economy.bountyCoins}`, done ? this.rb(T('done'), 'ok') : null, done ? 'done' : '');
      const bar = document.createElement('div'); bar.className = 'bar'; bar.innerHTML = `<b style="width:${(p / goal * 100).toFixed(0)}%"></b>`; r.querySelector('.row-info').appendChild(bar);
      list.appendChild(r);
    }
    body.appendChild(list);
  }

  /** Shares the moment the Share button belongs to (quest, zone, rank, record) as a picture card; falls back to the best combo. */
  share(ctx) {
    const n = Math.max(this.s.weeklyBest, this.s.bestCombo), k = ctx && ctx.kind;
    const text = k === 'quest' ? T('shareQuest', { q: T(ctx.id) }) : k === 'zone' ? T('shareZone', { z: T('zone' + ctx.zone) })
      : k === 'rank' ? T('shareRank', { n: ctx.n }) : T('shareText', { n: fmt(k === 'best' ? ctx.n : n) });
    let image = null; try { image = this.shareCard(ctx); } catch (e) { /* the share still goes out without the card */ }
    const title = T('shareTitle');
    this.bridge.shareMoment({ ...(image ? { image } : {}), title: title.slice(0, 48), description: text.slice(0, 120), text: text.slice(0, 140) });
    this.shareAsk = null;
  }

  /** The moment's ribbon line on the card and sheet. */
  shareHead(ctx) {
    const k = ctx && ctx.kind;
    return k === 'quest' ? T('questClear') : k === 'zone' ? T('zoneOpen', { z: T('zone' + ctx.zone) }) : k === 'rank' ? T('rankUp', { n: ctx.n }) : T('newBest');
  }

  /** 720x1080 share card: title, a live render of the park framed on the skater, the moment ribbon, best combo and this
   * week's score with labels, and a challenge line; the band y 940-1041 stays clear for the preview's PLAY button. */
  shareCard(ctx) {
    const W = 720, H = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), font = (w, px) => `${w} ${px}px "Baloo 2","Baloo Da 2","Baloo Bhaijaan 2","Noto Sans",sans-serif`;
    const fitText = (t, x, y, maxW, w, px, fill, stroke) => { let p = px; c.font = font(w, p); while (c.measureText(t).width > maxW && p > 18) c.font = font(w, --p); if (stroke) { c.lineWidth = Math.max(4, p / 6); c.strokeStyle = stroke; c.lineJoin = 'round'; c.strokeText(t, x, y); } c.fillStyle = fill; c.fillText(t, x, y); };
    const round = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    const flake = (x, y, r) => { c.save(); c.translate(x, y); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(2, r / 5); c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke(); } c.restore(); };
    c.direction = isRTL() ? 'rtl' : 'ltr'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a2a82'); g.addColorStop(0.5, '#7a5cc8'); g.addColorStop(1, '#f2c6dc'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const rg = c.createRadialGradient(W / 2, 420, 60, W / 2, 420, 480); rg.addColorStop(0, 'rgba(255,214,240,.55)'); rg.addColorStop(1, 'rgba(255,214,240,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H);
    fitText(T('shareTitle'), W / 2, 72, W - 80, 800, 64, '#fff', '#2a1a60');
    // the park, rendered now (same task, so the frame is not blank) and cover-cropped on the skater
    this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement, fx = 52, fy = 176, fw = 616, fh = 480;
    const sc = Math.max(fw / src.width, fh / src.height), sw = fw / sc, sh = fh / sc;
    const p = this.v3.set(this.sk.x, this.sk.y + 1, this.sk.z).project(this.camera), k = src.height;
    const sx = Math.min(Math.max(0, src.width - sw), Math.max(0, (p.x * 0.5 + 0.5) * src.width - sw / 2));
    const sy = Math.min(Math.max(0, src.height - sh), Math.max(0, (0.5 - p.y * 0.5) * k - sh * 0.55));
    c.save(); c.shadowColor = 'rgba(26,16,64,.5)'; c.shadowBlur = 30; c.shadowOffsetY = 12; c.fillStyle = '#fff'; round(fx - 10, fy - 10, fw + 20, fh + 20, 44); c.fill(); c.restore();
    c.save(); round(fx, fy, fw, fh, 36); c.clip(); c.drawImage(src, sx, sy, sw, sh, fx, fy, fw, fh); c.restore();
    const ry = 152, rw = 560, rx = (W - rw) / 2;
    c.fillStyle = '#b8336a'; round(rx, ry, rw, 72, 14); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; round(rx + 8, ry + 6, rw - 16, 22, 10); c.fill();
    fitText(this.shareHead(ctx), W / 2, ry + 38, rw - 60, 800, 42, '#fff', '#5a1236');
    for (const [x, y, r] of [[54, 196, 20], [668, 244, 24], [34, 610, 16], [688, 566, 18], [140, 694, 12], [604, 124, 14]]) flake(x, y, r);
    const pill = (x, w, label, val, big) => { c.fillStyle = '#1a1040'; round(x, 714, w, 172, 32); c.fill(); c.fillStyle = big ? '#ffe9a8' : '#f4ecff'; round(x, 704, w, 172, 32); c.fill();
      fitText(label, x + w / 2, 746, w - 40, 700, 30, '#4a3a8a'); fitText(val, x + w / 2, 818, w - 40, 800, big ? 80 : 62, '#7a3ac8', big ? '#fff' : ''); };
    pill(40, 300, T('best'), fmt(Math.max(this.s.weeklyBest, this.s.bestCombo)), true); pill(380, 300, T('weekly'), fmt(this.s.weeklyScore));
    fitText(T('shareBeat'), W / 2, 912, W - 120, 800, 40, '#fff', '#3a2a82');
    return cv;
  }

  /** After a peak moment's celebration, offer a Share sheet once the thumb is free (spaced 90 s, never in the first
   * minute or the tutorial); it never shares by itself and Later, Close or a tap outside closes it. */
  queueShareAsk(ctx) {
    if (this.edit || !this.s.ftueDone || this.time < 60 || (this.shareAskAt || -1e9) > this.time - 90) return;
    this.shareAskPend = { ctx, at: this.time + 1.8, until: this.time + 12 };
  }

  tickShareAsk() {
    const q = this.shareAskPend; if (!q) return;
    if (this.time > q.until) { this.shareAskPend = null; return; }
    if (this.time < q.at || this.modalKind || this.stick || this.sk.mode === 'AIR' || this.sk.mode === 'GRIND') return;
    this.shareAskPend = null; this.shareAskAt = this.time; this.shareAsk = q.ctx; this.openModal('share', false, true);
  }

  shareBody(body) {
    const ctx = this.shareAsk;
    let src = ''; try { src = this.shareCard(ctx).toDataURL('image/jpeg', 0.8); } catch (e) { /* the sheet still works without a preview */ }
    if (src) { const im = document.createElement('img'); im.className = 'share-prev'; im.alt = ''; im.src = src; body.appendChild(im); }
    const b = document.createElement('button'); b.className = 'big-btn brag'; b.id = 'm-share'; b.innerHTML = svg('trophy') + '<span></span>'; b.lastChild.textContent = T('share');
    onTap(b, () => { this.audio.play('ui'); this.share(ctx); this.closeModal(); }); body.appendChild(b);
    const l = document.createElement('button'); l.className = 'big-btn later off'; l.id = 'm-later'; l.innerHTML = '<span></span>'; l.lastChild.textContent = T('later');
    onTap(l, () => { this.audio.play('ui'); this.closeModal(); }); body.appendChild(l);
  }

  /** Wipes the save to a fresh one (language kept, sound back at 100%) and restarts the game in place at the tutorial. */
  resetProgress() {
    if (this.modalKind) this.closeModal(); // the restart must not inherit the open Menu's dim (HUD at opacity 0)
    this.camHomeNow();
    const fresh = createState(); fresh.lang = this.s.lang; this.s = fresh;
    // delete + write the fresh save (also when the first read failed); the old instance writes nothing after this
    this.bridge.reset(fresh).then(() => { if (window.run) window.run('play'); });
  }

  toggleMute() { this.s.muted = !this.s.muted; this.audio.setMuted(this.s.muted); this.refreshTexts(); this.save(); }

  cycleLang() {
    const cur = this.langNow(), next = LANGS[(LANGS.indexOf(cur) + 1) % LANGS.length];
    this.s.lang = next; setLang(next); this.root.dir = 'ltr'; this.root.classList.toggle('txt-rtl', isRTL()); this.goalT = null; this.refreshTexts(); this.save(); // RTL text, LTR layout
  }

  destroy() {
    if (this.destroyed) return;
    if (!this.edit) this.bridge.flush(this.s);
    this.stopRumble();
    this.destroyed = true; cancelAnimationFrame(this.raf); if (this.ro) this.ro.disconnect();
    const cl = document.getElementById('ctx-lost'); if (cl) cl.remove();
    for (const off of this.offs) off();
    this.bridge.dispose(); this.audio.dispose();
    if (this.blob) {
      this.scene.remove(this.blob);
      this.blob.geometry.dispose();
      if (this.blob.material.map) this.blob.material.map.dispose();
      this.blob.material.dispose();
    }
    if (this.matTwin) {
      const seen = new Set();
      for (const m of this.matTwin.values()) {
        if (m && m.type === 'MeshLambertMaterial' && !seen.has(m)) { seen.add(m); m.dispose(); }
      }
      this.matTwin.clear();
    }
    this.skater.dispose(); this.ghosts.dispose(); this.vfx.dispose(); this.park.dispose();
    this.hud.innerHTML = ''; this.hud.classList.remove('edit', 'panel-on');
    for (const id of ['#lbox-t', '#lbox-b']) this.root.querySelector(id).classList.remove('on');
    this.renderer.dispose();
    try { this.renderer.forceContextLoss(); } catch (e) { /* headless context */ }
  }
}

let activeGame = null;
let pendingGo = null;

/** Updates a dotted path on an object in place (returns false if object is read-only). */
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
      if (apply) apply(activeGame, num);
    }
  };
  if (typeof lib !== 'undefined' && lib.showGameParameters) { // both modes: the host lists the tunables in play too
    try {
      lib.showGameParameters({
        name: 'Snow Skate Park 3D',
        params: {
          'Cruise Speed': { key: 'skate.baseCruiseSpeed', type: 'slider', min: 7, max: 14, step: 0.5, onChange: liveParam('skate.baseCruiseSpeed') },
          'Jump Power': { key: 'skate.ollieImpulse', type: 'slider', min: 8, max: 14, step: 0.2, onChange: liveParam('skate.ollieImpulse') },
          'Coin Pickup': { key: 'scoring.coinPickup', type: 'slider', min: 1, max: 20, step: 1, onChange: liveParam('scoring.coinPickup') },
          'Camera Distance': { key: 'camera.distance', type: 'slider', min: 5, max: 14, step: 0.5, onChange: liveParam('camera.distance') },
          'Camera FOV': { key: 'camera.fov', type: 'slider', min: 48, max: 72, step: 1, onChange: liveParam('camera.fov', (g, n) => { g.camera.fov = n; g.camera.updateProjectionMatrix(); }) },
          'Exposure': { key: 'quality.exposure', type: 'slider', min: 0.6, max: 1.4, step: 0.02, onChange: liveParam('quality.exposure', (g, n) => { g.renderer.toneMappingExposure = n; }) }
        }
      });
    } catch (e) { /* optional */ }
  }
  const go = () => {
    if (activeGame) { activeGame.destroy(); activeGame = null; }
    const root = document.getElementById('app');
    try {
      // a fresh canvas each run: a lost context cannot be reused
      const old = root.querySelector('#cv'), cv = document.createElement('canvas'); cv.id = 'cv'; old.replaceWith(cv);
      activeGame = new KittySkateApp(root, mergeCfg(DEFAULT_CFG, window.gameConfig), isEdit ? 'edit' : 'play');
    } catch (e) {
      const at = String((e && e.stack) || '').split('\n').find((l) => /:\d+:\d+/.test(l)) || '';
      const why = 'E3 ' + ((e && e.message) || String(e)) + (at ? ' @' + at.trim().split('/').pop().replace(/\)$/, '') : '');
      console.warn('start failed', e);
      activeGame = null;
      if (window.__bootFail) window.__bootFail(why);
    }
    // dev:start
    window.__game = activeGame;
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
// the ground heights need no three.js: bake them now, often while three.js is still downloading
try { prebakeGround(); } catch (e) { console.warn('ground prebake', e); }
window.destroy = () => { if (activeGame) { activeGame.destroy(); activeGame = null; } };

// dev:start
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('local') && !window.lib) {
  const store = { state: window.__preset || window.__saved || null };
  window.lib = {
    showGameParameters() {},
    log() {},
    getUserGameState: async () => ({ state: store.state }),
    saveUserGameState: async (s) => { store.state = s; (window.__writes = window.__writes || []).push(s); },
    addPlayerScoreToLeaderboard: async (score) => ((window.__scores = window.__scores || []).push(score), { userRank: Math.max(1, 80 - Math.floor(score / 400)) }),
    getTopNEntriesFromLeaderboard: async () => ({
      userRank: 12,
      entries: [{ rank: 1, username: 'FrostPaws', score: 48500 }, { rank: 2, username: 'MittenFlip', score: 34200 }, { rank: 3, username: 'SnowWhisker', score: 21900 }]
    }),
    share: async (payload) => { (window.__shares = window.__shares || []).push(payload); },
    haptics: { play() {} },
    getAsset: (id) => (window.__assets || {})[id]
  };
  fetch('./game_config.json').then((r) => r.json()).then((c) => {
    window.gameConfig = c;
    run(new URLSearchParams(location.search).get('mode') || 'play');
  });
}
// dev:end
