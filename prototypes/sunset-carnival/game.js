// Fix a Theme Park! Ride Coasters. Boot (procedural textures, no downloads), first-person restoration in 7 stages
// (clear -> wash -> repair -> paint -> power -> test ride -> grand opening), then a living tycoon park with guests,
// decor, upgrades, night fireworks, photos, Ferris and coaster rides, a weekly speedrun, the daily vault and tasks.
// Host entry: window.run('play' | 'edit'), window.destroy(). Saves only through lib.saveUserGameState after a read.

import './boot.js'; // lost-lift tap shim: first, before any button exists
import { t, setLang, getLang, isRTL, detectLang, LANGS, LANG_NAME } from './i18n.js';
import { bakeTextures } from './proceduralPBR.js';
import { consolidateStatic, GEO, toLite, shareMaterials, mergeUnpinned, unifyVariants, KIT_MATS, clearKitMats, cutUniforms, hookCutaway } from './staticMerge.js';
import { World, createMaterials } from './world.js';
import { Coaster } from './coasterTrack.js';
import { FerrisWheel, FERRIS } from './ferrisWheel.js';
import { Carousel, CAROUSEL } from './carousel.js';
import { Stalls } from './stalls.js';
import { Props } from './props.js';
import { Ambient } from './ambientAnim.js';
import { NightLights } from './nightFireworks.js';
import { Decorations } from './decorations.js';
import { Visitors } from './visitors.js';
import { ToolRig, Particles } from './toolRig.js';
import { HUD, ico, fmtCash, fmtNum } from './hud.js';
import { Input, onTap } from './input.js';
import { Audio } from './audio.js';
import { PostFX } from './postFX.js';
import { grab, polaroid, splitPolaroid, beforeAfter } from './photoReveal.js';
import { DirtGrid, combinedFraction, sprayUV } from './dirtGrid.js';
import { DirtSurface } from './dirtSurface.js';
import { stepWalker, clampPitch, wrapAngle } from './playerMotion.js';
import { Progression, STAGES, AUTO_FINISH, TOAST_OF } from './progression.js';
import { MiniEvents, nextEvent, EVENT_PAY } from './events.js';
import { DECOR, DECOR_BY_ID, MAX_DECOR, UPGRADE_IDS, upgradeCost, buyUpgrade, buyDecor, rating, ticketFee, guestCap, rideTip, coasterSpeed, coasterEvo, vipStar, vipHiFive, snackSpend, earn, offlineEarnings, newMilestones, payMult, PARTY_GAIN, PARTY_SECS, debrisCash } from './economy.js';
import { vaultStatus, claimVault, rushOn, ensureTasks, bumpTask, STREAK_CASH, streakShown } from './retention.js';
import { encodeSpeedrunScore, decodeSpeedrunScore, fmtTime, SpeedrunTimer, recordRun, weekKey } from './speedrun.js';
import { detectTier, AdaptiveResolution, TIERS, gpuName } from './performance.js';
import { defaultSave, mergeLateSave, canPlace, PARKS, DECK } from './parks.js';

const DEFAULT_CFG = {
  washer: { sprayPower: 10, sprayRadius: 1.2, range: 9.5 },
  player: { moveSpeed: 3.1, lookSensitivity: 0.005, idleLevelSec: 2.5, idlePitch: 0.2, idleLevelRate: 1.2 },
  stall: { lv1: 8, lv2: 16, lv3: 26 },
  repair: { holdSeconds: 0.65 },
  paint: { colors: ['#ff5a5f', '#ffb400', '#18c2b4', '#ff7ac6', '#8b5cf6', '#34d399'], flowStep: 0.05, flowRate: 1 },
  quality: { tier: 'auto', bloomStrength: 0.42, bloomThreshold: 0.86 },
  photo: { droneRadius: 28, droneHeight: 18, droneLook: 4.5 },
  offline: { share: 0.25, capHours: 8, minSecs: 120, guestEvery: 3.2 },
};
const COL_KEYS = ['col_coral', 'col_gold', 'col_teal', 'col_pink', 'col_violet', 'col_mint'];
const STAR_GOLD = '#ffd86a';
/** Magnetic paint cone: [angle rad, right, up]: 3 deg left/right/up/down and 6 deg on the two lower diagonals. */
const PAINT_CONE = [[0.0524, 1, 0], [0.0524, -1, 0], [0.0524, 0, 1], [0.0524, 0, -1], [0.1047, 0.7071, -0.7071], [0.1047, -0.7071, -0.7071]];
const FTUE_N = 16; // 16-step end-to-end spotlight guide (restoration + every park feature); >= FTUE_N completes it
const FTUE_CASH = 20; // each tutorial step pays a little, so the first upgrade and decor are in reach at steps 10-11
const EYE = 1.65, START = { x: 0, z: 11.5 };
const OPEN_CROWD = [[-2.2, 4.6], [-0.7, 3.6], [0.9, 4.2], [2.3, 3.2], [-1.6, 2.2], [1.5, 1.8]]; // the opening crowd in the mid-ground, 8-11 m ahead: the rides stay in frame
const ARCH = new THREE_V(0, 1.3, 13.5), TOWER = new THREE_V(-6.5, 1.6, 5.7), GATE = new THREE_V(11.1, 1.0, 5.4), DOCK = new THREE_V(FERRIS.x, 1.0, FERRIS.z + 3.4);
function THREE_V(x, y, z) { return { x, y, z }; }
const deep = (a, b) => { const o = JSON.parse(JSON.stringify(a)); if (b && typeof b === 'object') for (const k of Object.keys(b)) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] ? deep(o[k], b[k]) : b[k]; return o; };
const HAPTIC_PRESETS = new Set(['tick', 'tap', 'thud', 'success', 'warning', 'error']);
let hapticAt = 0;
/** One haptic per physical moment through lib.haptics (presets or an effect object), at most one per 50 ms. */
const haptic = (k) => {
  if (typeof lib === 'undefined' || !(HAPTIC_PRESETS.has(k) || (k && typeof k === 'object'))) return;
  const now = performance.now(); if (now - hapticAt < 50) return; hapticAt = now;
  try { lib.haptics.play(k); } catch (e) { /* host without haptics */ }
};

class SunsetCarnival {
  constructor(root, cfg, mode) {
    const T = THREE; this.root = root; this.cfg = cfg; this.edit = mode === 'edit'; this.destroyed = false; this.offs = [];
    this.s = defaultSave(); this.readDone = false; this.dirty = false; this.saveT = 0; this.writeChain = Promise.resolve();
    // language: saved choice wins, then the device language
    setLang(detectLang(navigator.languages || [navigator.language || 'en']));
    // renderer + quality tier
    const ua = navigator.userAgent || '', dpr0 = window.devicePixelRatio || 1;
    let touchHost = false; try { touchHost = typeof lib !== 'undefined' && !!lib.shouldUseTouchControls(); } catch (e) { touchHost = false; }
    const isMobile = touchHost || /Mobi|Android|iPhone|iPad/i.test(ua) || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820) || !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    this.canvas = root.querySelector('#cv');
    // disable MSAA for crisp high-FPS fillrate across both phones and laptops (DPR 1.0..1.5 handles crispness cheaply)
    const r = this.renderer = new T.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
    // the tier is picked once at boot, GPU name first, before the first shader compiles
    this.gpu = gpuName(r.getContext());
    this.tier = detectTier({ deviceMemory: navigator.deviceMemory, hardwareConcurrency: navigator.hardwareConcurrency, mobile: isMobile, gpu: this.gpu }, cfg.quality.tier === 'auto' ? undefined : cfg.quality.tier);
    const TI = TIERS[this.tier];
    this.ar = new AdaptiveResolution(this.tier, dpr0);
    try { if (typeof lib !== 'undefined') lib.log('quality ' + this.tier + ' dpr ' + this.ar.dpr + ' gpu ' + (this.gpu || '?')); } catch (e) { /* no host log */ }
    r.setPixelRatio(this.ar.dpr); r.outputColorSpace = T.SRGBColorSpace;
    // three's per-program error check reads the info logs synchronously (a GPU round trip per shader) on the first
    // picture; the boot programs are checked once right after the first picture instead (_checkPrograms, when the GPU
    // is already being waited on), then three's own check is back on for programs made later
    r.debug.checkShaderErrors = false;
    r.shadowMap.enabled = TI.shadows; r.shadowMap.autoUpdate = false; r.shadowMap.type = T.PCFShadowMap; // r187 dropped the separate soft PCF type: PCFShadowMap is the soft filter now
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(70, 1, 0.12, 420); this.scene.add(this.camera);
    // world (mid & low tiers use fast 128-texel Lambert pipeline with zero PMREM/PBR overhead for locked 60 FPS)
    const lite = !!TI.lite;
    this.tex = bakeTextures(r, lite ? 128 : 256);
    this.mats = createMaterials(this.tex);
    GEO.lite = lite;
    this.world = new World(this.scene, this.mats, this.tex, Object.assign({}, cfg, { lite }));
    this.world.sun.castShadow = TI.shadows; if (TI.shadows) this.world.sun.shadow.mapSize.set(TI.shadowSize, TI.shadowSize);
    this.coaster = new Coaster(this.scene, this.mats, this.tex);
    this.ferris = new FerrisWheel(this.scene, this.mats, this.tex);
    this.events = new MiniEvents(this.scene, this.mats, this.tex.glow); // meshes built on the first event
    this.carousel = new Carousel(this.scene, this.mats, this.tex);
    this.stalls = new Stalls(this.scene, this.mats);
    this.archGrid = new DirtGrid({ w: 32, h: 16 });
    this.archPaint = new DirtSurface(this.archGrid, { mode: 'paint', map: this.tex.rust, grime: this.tex.grime, grimeRepeat: 3, rough: 0.5, metal: 0.4, env: this.tex.env, paintColor: '#ffb400' });
    this.world.finishArch(this.archPaint.material); this.archPaint.meshes.push(this.world.archPillars);
    this.stationMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2, envMap: this.tex.env, color: 0x8a8378 });
    this.coaster.finishStation(this.stationMat);
    this.props = new Props(this.scene, this.mats, this.coaster, this.ferris, this.carousel);
    this.ambient = new Ambient(this.scene, this.mats, this.tex);
    this.lights = new NightLights(this.scene, this.mats, this.tex, this.world, this.ferris, this.carousel, this.coaster);
    this.decor = new Decorations(this.scene, this.mats, this.tex);
    this.visitors = new Visitors(this.scene, this.mats);
    this.rig = new ToolRig(this.camera, this.mats, this.tex); this.rig.addToScene(this.scene);
    this.fxA = new Particles(this.scene, 700, true, this.tex.glow);
    this.fxN = new Particles(this.scene, 500, false, this.tex.drop);
    this.paintTargets = [
      { id: 'rails', mesh: this.coaster.rails, ds: this.coaster.railPaint, grid: this.coaster.railGrid, sx: this.coaster.track.L, sy: 1, ru: 3.2 / this.coaster.track.L, rv: 2, at: new T.Vector3(13, 6, -4) },
      { id: 'rims', mesh: this.ferris.rims, ds: this.ferris.paint, grid: this.ferris.grid, sx: 2 * Math.PI * FERRIS.R, sy: 1.1, ru: 0.06, rv: 0.6, at: new T.Vector3(FERRIS.x, FERRIS.hub, FERRIS.z) },
      { id: 'canopy', mesh: this.carousel.canopy, ds: this.carousel.paint, grid: this.carousel.canopyGrid, sx: 16, sy: 1, ru: 0.09, rv: 0.6, at: new T.Vector3(CAROUSEL.x, 6.2, CAROUSEL.z) },
      { id: 'arch', mesh: this.world.archPillars, ds: this.archPaint, grid: this.archGrid, sx: 1, sy: 1, ru: 0.3, rv: 0.22, at: new T.Vector3(0, 3.5, 13.5) },
    ];
    // ui + input + audio + post
    this.hud = new HUD(root.querySelector('#ui'), onTap);
    if (this.edit) root.querySelector('#ui').classList.add('edit'); else root.querySelector('#ui').classList.remove('edit');
    this.input = this.edit ? null : new Input(root, { actionBtn: this.hud.el.abtn, stickBase: this.hud.el.stick, stickKnob: this.hud.el.knob });
    if (this.input) {
      this.input.canPointerLock = () => !this.edit && !this.hud.modalOpen && !this.polEl && !this.closeBA && !this.hud.drawerOpen && (this.mode === 'walk' || this.mode === 'rideC' || this.mode === 'rideF');
      this.input.onPointerLock = (on) => {
        this.hud.ui.classList.toggle('plock', !!on);
        if (on && !this._plHinted) { this._plHinted = true; this.hud.hint(t('h_plock'), 3800); }
      };
      this.input.onWheel = (dir) => {
        if (this.mode === 'walk' && this.prog.stage === 'paint' && !this.hud.modalOpen && this.paintCols && this.paintCols.length) {
          this.paintSel = (this.paintSel + dir + this.paintCols.length) % this.paintCols.length;
          this._paintPicked = true; this.audio.play('rattle'); this._palette();
        }
      };
    }
    this.audio = new Audio();
    this.post = new PostFX(r, this.scene, this.camera, { bloom: TI.bloom && this.ar.bloom, strength: cfg.quality.bloomStrength, threshold: cfg.quality.bloomThreshold, radius: 0.55 });
    // state (pitch 0.04 frames both the iconic rides skyline and the glowing foreground debris for instant <3s TTF)
    this.prog = new Progression('clear'); this.player = { x: START.x, z: START.z, yaw: 0, pitch: 0.04 }; this.mode = 'walk';
    this.revive = 0; this.reviveTarget = 0; this.night = 0; this.nightTarget = 0; this.time = 0; this.timeScale = 1; this.slowT = 0; this.shake = 0; this.fovKick = 0;
    this.combo = 0; this.comboT = 0; this.holdT = 0; this.prevSpray = null; this.cascadeT = -1; this.beats = []; this.beatCd = 0; this.ftueStep = 0;
    this.paintSel = 0; this.ride = null; this.run = null; this.guestT = 1; this.payT = 0; this.bootT = performance.now();
    this._v = new T.Vector3(); this._v2 = new T.Vector3(); this._f = new T.Vector3(); this._ray = new T.Raycaster(); this._m = new T.Matrix4(); this._q = new T.Quaternion(); this._e = new T.Euler(0, 0, 0, 'YXZ');
    this.lights.onEvent = (k, x, z) => this._fireworkEvent(k, x, z);
    this.visitors.onPay = (kind, g) => this._guestPay(kind, g);
    this._wire();
    this.applyStage(true);
    this.world._amR = -1; // materials made after the World: the next frame tints them
    this.merged = TI.lite ? 0 : consolidateStatic(this.scene, { whole: true }); // fold static landmarks into one batch per material
    if (TI.lite) { this._liteShading(); const held = this._held(); this.shared = shareMaterials(this.scene, held.mats, new Set([...KIT_MATS, ...this.mats.tinted].filter((m) => m !== this.mats.wood && m !== this.rig.kitMat))); this.lowMerged = mergeUnpinned(this.scene, held.objs); this.unified = unifyVariants(this.scene); }
    // pure hardware Early-Z opaque rendering across the entire park (no global fragment discard)
    // paint guidance points sit on the real surface nearest the deck, so the chevron and the aim agree
    const anchors = [[8, 2.5, 2], [FERRIS.x, FERRIS.hub - FERRIS.R, FERRIS.z + 1], [CAROUSEL.x, 4.6, CAROUSEL.z + 4], [-3.6, 2.5, 13.5]];
    this.paintTargets.forEach((p, k) => {
      const m = p.mesh, pos = m.geometry.attributes.position, v = new T.Vector3(), a = new T.Vector3(...anchors[k]); let bd = 1e9; m.updateWorldMatrix(true, false);
      for (let i = 0; i < pos.count; i += 2) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); const d = v.distanceToSquared(a); if (d < bd) { bd = d; p.at.copy(v); } }
    });
    this.gen = 0; this.hidden = false; this.ctxLost = false;
    this._paintMeshes = this.paintTargets.map((p) => p.mesh); this._tmpCol = new T.Color(); this._goalV = new T.Vector3();
    this.hud.onPalette = () => { this._palRect = null; };
    this.resize();
    this.offs.push(on(window, 'resize', () => this.resize()));
    if (typeof ResizeObserver !== 'undefined') { this.ro = new ResizeObserver(() => { if (!this.destroyed) this.resize(); }); this.ro.observe(this.root); } // the host can resize the view with no window event
    // app hidden, blurred or left: pause audio and rumble, drop held fingers, write the save; back: resume
    const away = (save) => { this.hidden = true; this.stopRumble(); this.audio.suspend(); if (this.input) { this.input.unlockPointer(); this.input.clearAll(); } if (save) this.flush(); };
    const back = () => { if (document.hidden) return; this.hidden = false; this.audio.resume(); this.last = performance.now(); };
    this.offs.push(on(document, 'visibilitychange', () => { if (document.hidden) away(true); else back(); }));
    this.offs.push(on(window, 'blur', () => away(false)));
    this.offs.push(on(window, 'pagehide', () => away(true)));
    this.offs.push(on(window, 'focus', back));
    this.bindContextEvents();
    if (this.input) this.input.onGesture = () => { this.audio.unlock(); this.hadInput = true; };
    // any first touch anywhere (a HUD button too, which never reaches the input layer) wakes the audio in the same gesture
    this.offs.push(on(this.root, 'pointerdown', () => this.audio.unlock(), { capture: true }));
    if (this.edit) { this._editShowcase(); this._editDrag(); }
    else {
      // the derelict "before" shot for the grand-opening wipe is taken when the ribbon is cut (_cutRibbon), not here:
      // a full aerial render + pixel read at boot cost the first picture seconds on a phone
      this.loadSave();
    }
    // shaders compile off the main thread where the GPU driver allows it (KHR_parallel_shader_compile) while the
    // splash stays up; the loop starts when they are ready (or after 2.5 s, compiling the rest on first use)
    // upload the canvas-made textures now, not on first use mid-play (the worker-baked maps upload when they land)
    for (const tx of [this.tex.glow, this.tex.drop, this.tex.skyTex, this.world.shaftMat && this.world.shaftMat.map, this.rig.jetTex, this.rig.arcTex, this.world.signMat?.map, ...(this.stalls.signs || []).map((m) => m.material && m.material.map), this.visitors.emoteTex, ...new Set([...(this.world.surfaces || []).map((sf) => sf.ds.mask), ...this.paintTargets.map((p) => p.ds.mask)])]) if (tx && tx.isTexture) try { r.initTexture(tx); } catch (e) { /* uploads on first use */ }
    const start = () => { if (this.destroyed || this.raf) return; this.last = performance.now(); this.raf = requestAnimationFrame((n) => this.frame(n)); };
    const t0 = performance.now(), ca = r.compileAsync ? r.compileAsync(this.scene, this.camera).then(() => { this.compileMs = Math.round(performance.now() - t0); }) : null;
    Promise.race([Promise.all([ca, this.tex.ready]), new Promise((k) => setTimeout(k, 900))]).catch(() => {}).then(start); // fast 900 ms cap for <3s first interactive frame
    window.__started = true;
  }

  /** Reports any shader program that failed to link (three's own synchronous check is off, see the renderer setup). */
  _checkPrograms() {
    const r = this.renderer, gl = r.getContext(), seen = this._progSeen || (this._progSeen = new WeakSet());
    for (const p of r.info.programs || []) {
      if (seen.has(p) || !p.program) continue; seen.add(p);
      if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) console.error('shader program failed: ' + p.name + ' ' + (gl.getProgramInfoLog(p.program) || '').slice(0, 300));
    }
  }

  /** GPU context lost (a phone reclaims memory): stop drawing, show a retry; restored: carry on where it was. */
  bindContextEvents() {
    const cv = this.canvas;
    this.offs.push(on(cv, 'webglcontextlost', (ev) => {
      ev.preventDefault(); this.ctxLost = true; cancelAnimationFrame(this.raf); this.raf = 0; this.stopRumble(); this.audio.suspend();
      if (this.root.querySelector('#ctx-lost')) return;
      const el = document.createElement('div'); el.id = 'ctx-lost';
      el.innerHTML = '<button aria-label="retry">&#8635;</button><div class="lbl"></div>'; el.querySelector('.lbl').textContent = t('ctx_lost'); el.querySelector('button').setAttribute('aria-label', t('ctx_lost')); this.root.appendChild(el);
      onTap(el.querySelector('button'), () => { if (window.__retry) window.__retry(); });
    }));
    this.offs.push(on(cv, 'webglcontextrestored', () => {
      const el = this.root.querySelector('#ctx-lost'); if (el) el.remove();
      this.ctxLost = false; this.resize(); if (!document.hidden) this.audio.resume();
      this.last = performance.now(); if (!this.destroyed && !this.raf) this.raf = requestAnimationFrame((n) => this.frame(n));
    }));
  }

  /** Continuous rumble for a held tool, refreshed every 4 s (the host ends a rumble 5 s after its last start). */
  startRumble(mode, level) {
    if (typeof lib === 'undefined' || document.hidden) return;
    const now = performance.now(), R = this._rumble;
    if (R && R.mode === mode && now - R.at < 4000 && Math.abs(R.i - level.intensity) < 0.08) return;
    this._rumble = { mode, at: now, i: level.intensity };
    try { lib.haptics.start(level); } catch (e) { /* host without haptics */ }
  }
  stopRumble() {
    if (!this._rumble) return; this._rumble = null;
    if (typeof lib === 'undefined') return;
    try { lib.haptics.stop(); } catch (e) { /* host without haptics */ }
  }
  /** A delayed callback that never lands on a later stage, run or game (gen moves on every stage change and reset). */
  later(ms, fn) { const gen = this.gen; return setTimeout(() => { if (this.destroyed || this.gen !== gen) return; fn(); }, ms); }

  // ---------- save
  loadSave() {
    const read = async () => {
      let raw = null, ok = false;
      for (let a = 0; a < 2 && !ok; a++) {
        try { if (typeof lib !== 'undefined' && lib.getUserGameState) { const res = await lib.getUserGameState(); raw = res && (res.state !== undefined ? res.state : (res.data && res.data.state !== undefined ? res.data.state : res)); } ok = true; }
        catch (e) { if (a === 0) await new Promise((r) => setTimeout(r, 600)); }
      }
      if (this.destroyed) return;
      if (!ok) { this.saveRetry = setTimeout(read, 5000); return; } // keep retrying; saves flush once a read lands
      this.readDone = true;
      if (raw && typeof raw === 'object' && Object.keys(raw).length) {
        const live = this.s; live.stage = this.prog.stage;
        const merged = mergeLateSave(live, raw);
        const moved = STAGES.indexOf(merged.stage) !== this.prog.index;
        this.s = merged; if (this.s.lang) setLang(this.s.lang);
        if (moved && !this.run) { this.prog = new Progression(merged.stage); this.applyStage(true); if (this.prog.index > 0) this._toPlayerStart(); }
        this.audio.setMuted(this.s.mute); this._langApply(); this.decor.rebuild(this.s.decor); this.visitors.decorChanged(this.s.decor); this._applyUpgrades();
        if (this.s.opened) this._welcomeBack();
      }
      ensureTasks(this.s.retention, Date.now());
      if (this.dirty) { this.dirty = false; this.flush(); }
    };
    read();
  }
  save(now) { if (this.edit || this.run || this.resetting) return; this.s.stage = this.prog.stage; if (!this.readDone) { this.dirty = true; return; } clearTimeout(this.saveT); if (now) this.flush(); else this.saveT = setTimeout(() => this.flush(), 350); }
  flush() {
    if (this.edit || !this.readDone || this.run || this.resetting) return; // a reset never writes the old park back
    this.s.stage = this.prog.stage; this.s.seen = Date.now(); const snap = JSON.parse(JSON.stringify(this.s));
    if (this.decorEdit) snap.decor.splice(Math.min(this.decorEdit.idx, snap.decor.length), 0, JSON.parse(JSON.stringify(this.decorEdit.item))); // a piece being moved is saved at its old spot
    this.writeChain = this.writeChain.then(async () => { try { if (typeof lib !== 'undefined' && lib.saveUserGameState) await lib.saveUserGameState(snap); } catch (e) { /* guest or offline */ } });
  }

  // ---------- stage visuals
  /** Puts every system in the state of the current stage (load, speedrun reset, after the run). */
  applyStage(instant) {
    this.gen = (this.gen || 0) + 1; this.stopRumble();
    const i = this.prog.index, st = this.prog.stage;
    // debris + repairs
    this.props.setState(i > 0, i > 2);
    // wash surfaces
    this._washStep = undefined; this._painted = null;
    for (const s of this.world.surfaces) { s._clean = i > 1; if (i > 1) { s.grid.finishAll(); s.ds.upload(true); s.ds.simplify(); } else s.ds.reset(); }
    this.world.trimMat.color.set(i > 1 ? '#ffffff' : '#8f8a80');
    // paint
    this.paintTargets.forEach((p, k) => {
      if (i > 3) { p.grid.finishAll(); p.ds.setPaint(this.s.paint[k] || '#ff5a5f'); p.ds.upload(true); p.ds.simplify(); }
      else { p.ds.reset(); p.ds.setPaint(this.cfg.paint.colors[k] || '#ff5a5f'); }
    });
    this.stationMat.color.set(i > 3 ? this.s.paint[0] || '#ff5a5f' : '#8a8378');
    // power
    const on = i > 4 ? 1 : 0;
    this.lights.power.arch = this.lights.power.carousel = this.lights.power.ferris = this.lights.power.station = on;
    this.world.setPower(on); this.stalls.setPower(on); this.decor.setPower(on);
    this.carousel.targetSpeed = on ? 0.55 : 0; this.ferris.targetSpeed = on ? 0.18 : 0;
    if (instant) { this.carousel.speed = this.carousel.targetSpeed; this.ferris.speed = this.ferris.targetSpeed; this.carousel.lift = on; }
    this.coaster.running = !!on; this.coaster.hold = st === 'testride'; this.coaster.speedMul = coasterSpeed(this.s.eco);
    if (!on) { this.coaster.sim.reset(); this.coaster.sim.phase = 'idle'; }
    this.world.powerT = on ? 10 : -1; this.world.lever.rotation.x = on ? 0.75 : -0.75; this.world.needle.rotation.z = on ? -1.8 : 2.2;
    this.audio.music(!!on && !this.edit);
    // ribbon
    if (i > 6) { this.world.ribbon.visible = false; this.world.ribbonCut = 0; } else this.world.restoreRibbon();
    this.reviveTarget = i >= 5 ? 1 : [0, 0.08, 0.16, 0.24, 0.3][i] ?? 1; if (instant) this.revive = this.reviveTarget;
    this.nightTarget = st === 'done' && this.s.night ? 1 : 0; if (instant) this.night = this.nightTarget;
    if (st !== 'done') this.visitors.clear();
    this.rig.show(this.toolFor(), true);
    this._refreshHUD(true);
  }
  toolFor() {
    if (this.mode === 'rideC' || this.mode === 'rideF' || this.mode === 'decor' || this.mode === 'photo') return 'none';
    if (this.prog.stage === 'done' && this.events && this.events.kind === 'cleanup') return 'vac';
    return { clear: 'vac', wash: 'wash', repair: 'weld', paint: 'paint', power: 'none', testride: 'none', open: 'shears', done: 'none' }[this.prog.stage];
  }
  _toPlayerStart() { this.player.x = START.x; this.player.z = START.z; this.player.yaw = 0; this.player.pitch = 0.2; } // a little up: the rides fill the portrait frame, not the deck
  _applyUpgrades() { const e = this.s.eco; this.coaster.speedMul = coasterSpeed(e); this.stalls.setLevel(e.up.stalls); this.coaster.setEvo(coasterEvo(e)); this.ferris.setStar(vipStar(e), this.tex.glow); }
  /** True when the Speedrun shortcut badge should call (3.0 stars, park open, no run this week yet). */
  _srCall() { const sr = this.s.speedrun || {}; return this.prog.stage === 'done' && !this.run && rating(this.s.decor, this.s.eco) >= 3 && !(sr.weekKey === weekKey(Date.now()) && sr.bestSec > 0); }

  // ---------- wiring of HUD buttons
  _wire() {
    const H = this.hud, E = H.el;
    H.tap(E.menu, () => { H.setDrawer(false); this.openMenu(); });
    H.tap(E.goal, () => this._faceGoal());
    H.tap(E.hint, () => { this.audio.play('tick'); H.hint(t(this.prog.hintKey()), 5000); });
    H.tap(E.shop, () => { H.setDrawer(false); this.openShop(); });
    H.tap(E.decor, () => { H.setDrawer(false); this.enterDecor(); });
    H.tap(E.night, () => { H.setDrawer(false); this.toggleNight(); });
    H.tap(E.photo, () => { H.setDrawer(false); this.enterPhoto(); });
    H.tap(E.ride, () => { H.setDrawer(false); this.openRide(); });
    H.tap(E.vault, () => { H.setDrawer(false); this.openVault(); });
    this._palette();
  }
  _palette() {
    const cols = this.cfg.paint.colors.map((hex, i) => ({ hex, key: COL_KEYS[i] || 'col_coral' }));
    if (this.s.retention.gold) cols.push({ hex: STAR_GOLD, key: 'col_star' });
    this.paintCols = cols;
    this.hud.palette(cols, this.paintSel, (i) => { this.paintSel = i; this._paintPicked = true; this.audio.play('rattle'); haptic('tick'); this._palette(); });
    if (this.rig) this.rig.setPaintColor(cols[Math.min(cols.length - 1, this.paintSel || 0)].hex);
  }

  // ---------- frame
  frame(now) {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame((n) => this.frame(n));
    if (document.hidden || this.ctxLost) { this.last = now; return; } // hidden or no GPU: no update, no draw, no dt spike on return
    if (!this.splashGone) {
      this.splashGone = true; if (this.post.want && window.loadFx) setTimeout(() => window.loadFx(), 1500); const sp = document.getElementById('splash'); if (sp) { sp.classList.add('out'); setTimeout(() => sp.remove(), 260); }
      if (!this.edit) {
        setTimeout(() => { if (!this.destroyed) this.audio.loadBgm(); }, 900); // defer BGM fetch past initial paint/save burst
        setTimeout(() => { if (!this.destroyed) this.audio.loadSfx(); }, 1400); // lazy-load crowd cheers, coaster woohoo & park ambience
      }
    }
    let dt = (now - this.last) / 1000; this.last = now;
    const act = this.ar.sample(dt);
    // shadows are never switched off mid-play (that recompiles every shader); slower shadow refresh and fewer effects instead
    if (act === 'bloom-off') this.post.setBloom(false);
    else if (act === 'down') { this.renderer.setPixelRatio(this.ar.dpr); this.resize(); }
    else if (act === 'shadow-off') { this.world.sun.castShadow = false; this.renderer.shadowMap.enabled = false; this.renderer.shadowMap.needsUpdate = false; }
    else if (act === 'lite-fx') { this.ambient.setLite(true); this.world.liteFx = true; if (this.world.shafts) this.world.shafts.visible = false; }
    dt = Math.min(0.05, Math.max(0, dt));
    if (this.slowT > 0) { this.slowT -= dt; this.timeScale = 0.35; } else this.timeScale += (1 - this.timeScale) * Math.min(1, dt * 6);
    let sdt = dt * this.timeScale; if (this.hitStop > 0) { this.hitStop -= dt; sdt = 0; } // 40 ms impact freeze: the world holds, the frame still draws
    this.time += sdt;
    if (this.input && this.input.pointerLocked && this.input.canPointerLock && !this.input.canPointerLock()) this.input.unlockPointer();
    if (!this.edit) this.update(sdt, dt);
    else this._editUpdate(sdt);
    this.hud.tick(dt);
    this.render(sdt);
    if (!this._progChecked) { this._progChecked = true; this._checkPrograms(); this.renderer.debug.checkShaderErrors = true; }
  }

  /** Tap on the goal pill: turn smoothly to face the current goal, pulse the pill and breadcrumbs, show the hint. */
  _faceGoal() {
    const P = this.player, gp = this.goalP;
    if (this.mode !== 'walk' || !gp || this.hud.modalOpen) return;
    const dx = gp.x - P.x, dz = gp.z - P.z, d = Math.hypot(dx, dz);
    this._face = { k: 0, y0: P.yaw, y1: Math.atan2(-dx, -dz), p0: P.pitch, p1: clampPitch(Math.atan2((gp.y ?? 1) - EYE, Math.max(0.5, d)) * 0.8) };
    this.hud.popGoal(); this.props.pulseTrail(); this.audio.play('tick'); haptic('tick');
    if (this.idleT > 2 && this.prog.stage !== 'done') this.hud.hint(t(this.prog.hintKey()), 3500);
  }
  update(dt, rdt) {
    const I = this.input, P = this.player, cfg = this.cfg;
    // look + move
    const look = I.takeLook(); const sens = cfg.player.lookSensitivity * (this.mode === 'decor' ? 0 : (this.mode === 'rideC' || this.mode === 'rideF') ? 1.15 : 1);
    if (this.mode !== 'decor') { P.yaw = wrapAngle(P.yaw - look.x * sens); P.pitch = clampPitch(P.pitch - look.y * sens); }
    if (this._face) { // goal pill tap: ease toward the goal over 0.45 s; any swipe or a mode change hands control straight back
      const F = this._face;
      if (look.x || look.y || this.mode !== 'walk' || this.hud.modalOpen) this._face = null;
      else { F.k = Math.min(1, F.k + rdt / 0.45); const e = 1 - (1 - F.k) * (1 - F.k); P.yaw = wrapAngle(F.y0 + wrapAngle(F.y1 - F.y0) * e); P.pitch = clampPitch(F.p0 + (F.p1 - F.p0) * e); this.idleT = 0; if (F.k >= 1) this._face = null; }
    }
    if (this.mode === 'rideC' && this.rideYaw0 !== undefined) P.yaw = wrapAngle(this.rideYaw0 + Math.max(-1.85, Math.min(1.85, wrapAngle(P.yaw - this.rideYaw0)))); // look around the car, never a dead zone past the clamp
    const mvRaw = I.moveVector();
    const walkOk = this.mode === 'walk' && !this.hud.modalOpen && this.cascadeT < 0;
    const tx = walkOk ? mvRaw.x : 0, ty = walkOk ? mvRaw.y : 0;
    const damp = 1 - Math.exp(-rdt * 14);
    this._mvx = (this._mvx || 0) + (tx - (this._mvx || 0)) * damp;
    this._mvy = (this._mvy || 0) + (ty - (this._mvy || 0)) * damp;
    if (Math.hypot(this._mvx, this._mvy) < 0.005 && !tx && !ty) { this._mvx = 0; this._mvy = 0; }
    const mv = { x: this._mvx, y: this._mvy }, mvMag = Math.hypot(mv.x, mv.y), moving = mvMag > 0.05;
    // open park, hands off: ease a downward look back up so the rides (not the plaza floor) fill the portrait frame
    this.idleT = (look.x || look.y || moving) ? 0 : (this.idleT || 0) + rdt;
    const pc = cfg.player, lv = pc.idlePitch ?? 0.2;
    if (this.mode === 'walk' && this.prog.stage === 'done' && !this.hud.modalOpen && this.idleT > (pc.idleLevelSec ?? 2.5) && P.pitch < lv) P.pitch = Math.min(lv, P.pitch + (pc.idleLevelRate ?? 1.2) * rdt * (lv - P.pitch + 0.05));
    if (walkOk) {
      const res = stepWalker(P, P.yaw, mv, rdt, cfg.player.moveSpeed, this.world.colliders, this.world.bounds); // real dt: celebrations never bog down walking
      P.x = res.x; P.z = res.z; if (moving) this.walkT = (this.walkT || 0) + rdt;
    }
    const presses = I.takePresses(), held = I.action;
    if (this.mode !== 'walk') { this.rig.hideStream(); this.rig.setSuction(null); this.rig.setArc(null); }
    if (this._rumble && (this.mode !== 'walk' || this.hud.modalOpen || !held)) this.stopRumble(); // released, a ride, a panel: the rumble ends at once
    if (this.mode === 'walk') this._stage(dt, presses, held);
    else if (this.mode === 'rideC') this._rideCoaster(dt, presses);
    else if (this.mode === 'rideF') this._rideFerris(dt, presses);
    else if (this.mode === 'decor') this._decorUpdate(dt, presses);
    else if (this.mode === 'photo') { /* buttons drive it */ }
    if (this.cascadeT >= 0) this._cascade(dt);
    this._tycoon(dt);
    this._ftue();
    if (this._ftueGradPending && !this.hud.modalOpen && this.mode === 'walk') {
      const k = this._ftueGradPending; this._ftueGradPending = null;
      this.hud.banner(t(k)); this.audio.play('fanfare'); this.audio.play('crowdCheer');
      const c = this._eye(); for (let i = 0; i < 48; i++) this.fxN.emit(c.x + this._f.x * 2, c.y + 0.6, c.z + this._f.z * 2, (Math.random() - 0.5) * 3.5, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 3.5, 1.5, 0.12, ...confetti(), 5, 0.6);
    }
    const walkDim = moving && this.mode === 'walk' && !this.hud.modalOpen && !this.ftueStep && !this.hud.drawerOpen;
    if (this._walkDim !== walkDim) { this._walkDim = walkDim; this.hud.ui.classList.toggle('walking', walkDim); }
    if (moving && this.hud.drawerOpen && !this.ftueStep) this.hud.setDrawer(false);
    const evFocus = !!(this.mode === 'walk' && this.events && (this.events.kind === 'balloons' || this.events.kind === 'cleanup'));
    if (this._evFocus !== evFocus) { this._evFocus = evFocus; this.hud.ui.classList.toggle('evfocus', evFocus); }
    // stuck hint: restoration stages only (never nag with drag-hand once the park is open)
    const busy = moving || look.x || look.y || presses || held;
    this.stallT = busy || this.mode !== 'walk' || this.prog.stage === 'done' || this.hud.modalOpen || this.ftueStep || this.cascadeT >= 0 ? 0 : (this.stallT || 0) + rdt;
    const sc = cfg.stall || { lv1: 8, lv2: 16, lv3: 26 }, stl = this.stallT >= sc.lv3 ? 3 : this.stallT >= sc.lv2 ? 2 : this.stallT >= sc.lv1 ? 1 : 0;
    this.hud.stall(stl, stl >= 3 ? t('h_' + this.prog.stage) : null);
    if (stl >= 1 && this.goalP && this.prog.stage !== 'done') this._coach('goal', 'hint', 'c_goal', 'cs_goal', 6500);
    if (this.run) { this.run.timer.tick(rdt); this.hud.setTimer(fmtTime(this.run.timer.t)); }
    // ambience blends
    this.revive += (this.reviveTarget - this.revive) * Math.min(1, dt * (this.cascadeT >= 0 ? 1.2 : 0.8));
    this.night += (this.nightTarget - this.night) * Math.min(1, dt * 1.4);
    this.rig.update(dt, this.time, moving && this.mode === 'walk', this.camera.aspect);
    this.audio.update(dt);
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }
  }

  // ---------- aiming helpers
  /** Eye position and look direction (world). */
  _eye() { const P = this.player; this._v.set(P.x, EYE, P.z); this._f.set(-Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), -Math.cos(P.yaw) * Math.cos(P.pitch)); return this._v; }
  /** Score of aiming at point p: cos of the angle, or -1 when out of range/cone. */
  _aim(p, range, halfDeg) {
    const e = this._eye(), dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z, d = Math.hypot(dx, dy, dz);
    if (d > range || d < 0.01) return -1;
    const c = (dx * this._f.x + dy * this._f.y + dz * this._f.z) / d;
    return c >= Math.cos(halfDeg * Math.PI / 180) ? c : -1;
  }
  _near(p, r) { return Math.hypot(this.player.x - p.x, this.player.z - p.z) < r; }

  // ---------- restoration stages
  _stage(dt, presses, held) {
    const st = this.prog.stage, H = this.hud, T = THREE;
    let hot = false, ring = 0, goalP = null, ground = true;
    this.rig.firing = 0; this.rig.clearAimTarget();
    const evClean = st === 'done' && this.events && this.events.kind === 'cleanup';
    if (st !== 'clear' && !evClean) this.rig.setSuction(null);
    if (st !== 'wash' && st !== 'paint') { this.rig.hideStream(); this.audio.loop('wash', false); this.audio.loop('paint', false); }
    if (st !== 'repair') { this.rig.setArc(null); this.audio.loop('weld', false); }
    if (this.rig.swapping) { held = false; presses = 0; } // let the tool swap finish before firing the new tool
    if (st === 'clear') {
      // aim assist 8.5 m / 20 deg; holding GRAB keeps sucking the next piece every 0.18 s
      let best = -1, bi = -1, near = null, nd = 1e9;
      this.props.debris.forEach((d, i) => {
        if (!d.alive || d.suck >= 0) return; d.pos.set(d.x, 0.35, d.z);
        const c = this._aim(d.pos, 8.5, 20); if (c > best) { best = c; bi = i; }
        const dd = Math.hypot(d.x - this.player.x, d.z - this.player.z); if (dd < nd) { nd = dd; near = d.pos; }
      });
      hot = bi >= 0; goalP = near;
      const hp = hot ? this.props.debris[bi].pos : null;
      this.rig.setSuction(hp, this.time); if (hp) this.rig.setAimTarget(hp.x, hp.y, hp.z);
      let fire = false;
      if (presses > 0) { fire = true; this.rig.kick = 1; this.audio.play('whoomp'); haptic('tap'); this.vacT = 0.18; }
      else if (held && hot && (this.vacT = (this.vacT ?? 0) - dt) <= 0) { fire = true; this.vacT = 0.18; this.rig.kick = 0.6; this.audio.play('whoomp'); }
      if (fire && hot) {
        this.props.grab(bi);
        const d = this.props.debris[bi];
        this.fxN.burst(d.x, 0.3, d.z, 14, 1.6, 0.8, 0.35, [0.7, 0.62, 0.5], 0.5, 0.6);
        this.later(260, () => this._grabbed(d));
      }
    } else if (st === 'wash') {
      this._wash(dt, held);
      goalP = this._dirtiest(); hot = held;
    } else if (st === 'repair') {
      let best = -1, bt = null, near = null, nd = 1e9;
      const pv = this._repV || (this._repV = new T.Vector3()), nv = this._repNear || (this._repNear = new T.Vector3());
      for (const tg of this.props.targets) {
        if (tg.done) continue; const p = this.props.targetPos(tg, pv);
        const c = this._aim(p, 8.5, 20); if (c > best) { best = c; bt = tg; }
        const dd = Math.hypot(p.x - this.player.x, p.z - this.player.z); if (dd < nd) { nd = dd; near = nv.copy(p); }
      }
      hot = !!bt; goalP = near; ground = false;
      if (bt) { const ap = this.props.targetPos(bt, this._v2); this.rig.setAimTarget(ap.x, ap.y, ap.z); }
      if (held && bt) {
        this.holdT += dt; ring = this.holdT / this.cfg.repair.holdSeconds; this.rig.firing = 1;
        const p = this.props.targetPos(bt, this._v2); this._weldFx(p);
        if (this.holdT >= this.cfg.repair.holdSeconds) { this.holdT = 0; this._repaired(bt, p.clone()); ring = 1; }
      } else { this.holdT = 0; this._weldFx(null); }
    } else if (st === 'paint') {
      this._paint(dt, held); goalP = this._unpainted(); ground = false; hot = held;
    } else if (st === 'power') {
      goalP = TOWER; hot = this._near(TOWER, 3.2) || this._aim(TOWER, 5, 30) > 0;
      if (presses > 0 && hot && this.cascadeT < 0) this._powerOn();
    } else if (st === 'testride') {
      goalP = GATE; hot = this._near(GATE, 3.2);
      if (presses > 0 && hot) this.boardCoaster();
    } else if (st === 'open') {
      goalP = ARCH; hot = this._near(ARCH, 4.2) && this.player.z < 13.5;
      if (hot) this.rig.setAimTarget(ARCH.x, ARCH.y + 0.2, ARCH.z);
      if (presses > 0) this.rig.snip();
      if (presses > 0 && hot && !this.ribbonDone) this._cutRibbon();
    } else {
      // tycoon: contextual action (supports hold-to-pop/grab during active mini-events)
      const ctx = this._context(); hot = !!ctx;
      if (ctx) H.setAction(ctx.key, ctx.icon, true); else H.setAction(null, null, false);
      if (ctx && ctx.key === 'a_greet' && !this.ftueStep) this._coach('greet', 'wave', 'c_greet', 'cs_greet', 6500);
      if (evClean) {
        const hp = ctx && ctx.ev && ctx.pos ? ctx.pos : null;
        this.rig.setSuction(hp, this.time); if (hp) this.rig.setAimTarget(hp.x, hp.y, hp.z);
      }
      if (ctx && presses > 0) { if (evClean) this.rig.kick = 1; this._evHoldT = 0.2; ctx.fn(); }
      else if (ctx && ctx.ev && held && (this._evHoldT = (this._evHoldT ?? 0) - dt) <= 0) { if (evClean) this.rig.kick = 0.6; this._evHoldT = 0.2; ctx.fn(); }
      goalP = this.goalHint || null;
    }
    if (this.mode !== 'walk') return; // BOARD just started a ride: the ride owns the action button and goal now
    const evAim = st === 'done' && (this.events.kind === 'balloons' || this.events.kind === 'cleanup');
    if (st !== 'done') H.setAction(this.prog.actionKey(), { clear: 'grab', wash: 'spray', repair: 'weld', paint: 'paint', power: 'power', testride: 'board', open: 'cut' }[st], st !== 'testride' && st !== 'power' && st !== 'open' ? true : hot);
    H.setActionHot(hot); H.setRing(ring); H.setXH((st !== 'done' && st !== 'testride') || evAim, hot);
    { const tl = evAim ? 'vac' : this.toolFor(); H.setXHMode(tl === 'vac' || tl === 'weld' || tl === 'wash' || tl === 'paint' ? tl : 'default', tl === 'paint' ? (this.paintCols[this.paintSel] || this.paintCols[0]).hex : null); }
    this.goalP = goalP; this.goalGround = ground;
  }

  _grabbed(d) {
    if (this.destroyed) return;
    this.combo = Math.min(10, this.combo + 1); this.comboT = 2.2;
    this.audio.play('pop', this.combo - 1); this.audio.play('marimba', this.combo - 1); haptic('tap');
    if (d) this._addCash(debrisCash(this.combo - 1), d.x, 0.6, d.z);
    const r = this.prog.onGrab(); this.hud.popGoal();
    if (this.ftueStep === 3) this._ftueDone(3);
    if (this.prog.cleared === 1) this.beat('first', 0.8);
    if (r.advanced) this._stageClear(r);
    this._refreshHUD();
  }

  /** Spray: the aim ray runs to the ground (or up to the washer's range when aimed level or up: the jet goes where
   *  the reticle points, never snapping down); the water falls on the stone under that point, stamped as a line. */
  _wash(dt, held) {
    const cfg = this.cfg.washer, e = this._eye(), f = this._f, rig = this.rig;
    if (!held) { this.prevSpray = null; this.washOn = false; rig.hideStream(); this.audio.loop('wash', false); this.stopRumble(); return; }
    if (!this.washOn) { this.washOn = true; rig.kick = 0.7; } // recoil on the press
    rig.firing = 1;
    let tHit = f.y < -1e-3 ? (e.y - 0.09) / -f.y : Infinity, hy = 0.09;
    if (f.y < -1e-3) {
      const tSt = (e.y - 0.42) / -f.y;
      if (tSt > 0 && tSt <= cfg.range && Math.hypot(e.x + f.x * tSt - CAROUSEL.x, e.z + f.z * tSt - CAROUSEL.z) < 4.6) { tHit = tSt; hy = 0.42; }
    }
    const tt = Math.min(cfg.range, tHit);
    const hx = e.x + f.x * tt, hz = e.z + f.z * tt;
    if (Math.hypot(hx - CAROUSEL.x, hz - CAROUSEL.z) < 4.6) hy = 0.42;
    const ax = hx, ay = Math.max(hy, e.y + f.y * tt), az = hz; // the aim point (jet end), never below the stone surface
    let removed = 0; const amt = cfg.sprayPower * dt * (tHit <= cfg.range ? 1 : 0.7), rr = cfg.sprayRadius; // aimed high: the water rains down a little softer
    const p0 = this.prevSpray || { x: hx, z: hz };
    for (const s of this.world.surfaces) removed += s.grid.sprayLine(p0.x, p0.z, hx, hz, rr, amt);
    this.prevSpray = { x: hx, z: hz };
    // jet from the nozzle to the aim point; splash ring + droplets on the stone under it (emitted after lateUpdate)
    this._gV = this._gV || new THREE.Vector3(); this._gV.set(hx, hy, hz);
    rig.setAimTarget(ax, ay, az); rig.setStream(ax, ay, az, this.time, null, this._gV);
    this._fx = { kind: 'wash', x: ax, y: ay, z: az, gx: hx, gy: hy, gz: hz, removed };
    const rate = Math.min(1, removed / (255 * 40));
    this.audio.loop('wash', true, rate); this.startRumble('wash', { intensity: Math.round((0.25 + rate * 0.3) * 20) / 20, sharpness: 0.55 });
    const f2 = combinedFraction(this.world.surfaces.map((s) => s.grid));
    this._washRewards(f2, hx, hz);
    if (this.ftueStep === 4 && (this.ftueHold = (this.ftueHold || 0) + dt) > 0.6) this._ftueDone(4);
    const r = this.prog.setWash(f2);
    if (r.advanced) {
      this.audio.loop('wash', false); rig.hideStream(); this.stopRumble();
      // golden shockwave across the rest, then cheap materials
      const c = this._eye();
      for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2; this.fxA.emit(c.x, 0.2, c.z, Math.cos(a) * 9, 0.4, Math.sin(a) * 9, 1.2, 0.7, 1, 0.8, 0.35, 0, 0.6); }
      for (const s of this.world.surfaces) { s.grid.finishAll(); s.ds.upload(true); }
      this.later(2000, () => { for (const s of this.world.surfaces) s.ds.simplify(); });
      this.world.trimMat.color.set('#ffffff');
      this._stageClear(r);
    }
    this._refreshHUD();
  }
  /** The largest dirty patch left (coarse cluster scan, refreshed every 0.4 s), or null when the plaza is clean. */
  _dirtiest() {
    const now = this.time; if (this._dirtC && now - this._dirtC.t < 0.4) return this._dirtC.p;
    let best = null, bd = 0;
    for (const s of this.world.surfaces) { if (s.grid.fraction() >= 0.97) continue; const d = s.grid.dirtiestPoint(4); if (d && d.dirt > bd) { bd = d.dirt; best = { x: d.x, y: s.def.y, z: d.z }; } }
    this._dirtC = { t: now, p: best }; return best;
  }

  /** Weld arc, audio loop and rumble while holding WELD on a broken part (null stops all three). */
  _weldFx(p) {
    const rig = this.rig;
    if (!p) { rig.setArc(null); rig.light.intensity = 0; this.audio.loop('weld', false); if (this._rumble && this._rumble.mode === 'weld') this.stopRumble(); return; }
    rig.setArc(p);
    this._fx = { kind: 'weld', x: p.x, y: p.y, z: p.z };
    this.audio.loop('weld', true); this.startRumble('weld', { intensity: 0.45, sharpness: 0.85 });
  }

  /** Nozzle particles, spawned after rig.lateUpdate() from this frame's nozzle along tan = normalize(target - tip). */
  _emitToolFx(dt) {
    const F = this._fx; this._fx = null; if (!F || this.mode !== 'walk') return;
    const rig = this.rig, tip = rig.tip(this._tipW || (this._tipW = new THREE.Vector3())), tan = (this._tanV || (this._tanV = new THREE.Vector3())).set(F.x - tip.x, F.y - tip.y, F.z - tip.z);
    const L = tan.length() || 1; tan.multiplyScalar(1 / L); const R = Math.random;
    if (F.kind === 'wash') {
      this.fxN.emit(tip.x, tip.y, tip.z, tan.x * 2.4 + (R() - 0.5) * 0.3, tan.y * 2.4 + (R() - 0.5) * 0.3, tan.z * 2.4 + (R() - 0.5) * 0.3, 0.18, 0.03, 0.9, 0.97, 1, 0, 3, 3); // nozzle mist along the jet
      const sp = this._v4 || (this._v4 = new THREE.Vector3());
      for (let k = 0; k < 2; k++) { rig.streamAt(0.25 + R() * 0.7, sp); this.fxN.emit(sp.x, sp.y, sp.z, tan.x * 1.5 + (R() - 0.5) * 0.6, tan.y * 1.5 + R() * 0.3, tan.z * 1.5 + (R() - 0.5) * 0.6, 0.22, 0.035, 0.88, 0.96, 1, 6, 1); } // droplets shed along the stream
      const gx = F.gx, gy = F.gy, gz = F.gz;
      for (let k = 0; k < 4; k++) this.fxN.emit(gx + (R() - 0.5) * 0.3, gy + 0.04, gz + (R() - 0.5) * 0.3, (R() - 0.5) * 2.6, 1.0 + R() * 1.8, (R() - 0.5) * 2.6, 0.45, 0.07, 0.86, 0.95, 1, 7, 0.4); // splash droplets bounce off the stone
      this.fxN.emit(gx, gy + 0.08, gz, (R() - 0.5) * 0.5, 0.35, (R() - 0.5) * 0.5, 0.6, 0.14, 0.9, 0.96, 1, 0, 1.5, 1.6); // spray mist hanging over the hit
      if (F.removed > 0) for (let k = 0; k < 2; k++) this.fxN.emit(gx + (R() - 0.5) * 0.5, gy + 0.04, gz + (R() - 0.5) * 0.5, (R() - 0.5) * 1.8, 0.8 + R() * 1.2, (R() - 0.5) * 1.8, 0.5, 0.06, 0.48, 0.38, 0.24, 7, 0.4); // muddy droplets
    } else if (F.kind === 'paint') {
      const sp = L / 0.3; // reaches the aim in 0.3 s, so turning never leaves a long stale trail
      for (let k = 0; k < 4; k++) { const r0 = R() * sp * Math.min(dt, 0.1); this.fxN.emit(tip.x + tan.x * r0, tip.y + tan.y * r0, tip.z + tan.z * r0, tan.x * sp + (R() - 0.5) * 0.8, tan.y * sp + (R() - 0.5) * 0.8, tan.z * sp + (R() - 0.5) * 0.8, 0.32, 0.025, F.r, F.g, F.b, 0, 0, 4); }
    } else if (F.kind === 'weld') {
      for (let k = 0; k < 3; k++) this.fxA.emit(F.x, F.y, F.z, (R() - 0.5) * 4 - tan.x, R() * 3.5, (R() - 0.5) * 4 - tan.z, 0.6 + R() * 0.4, 0.12, 1.4, 0.7, 0.25, 9.8, 0.2);
      this.fxA.emit(tip.x, tip.y, tip.z, tan.x * 0.6, tan.y * 0.6, tan.z * 0.6, 0.12, 0.08, 0.7, 0.9, 1.4, 0, 2); // torch flare at the nozzle
    }
  }
  _repaired(tg, p) {
    this.props.fixTarget(tg); this.audio.loop('weld', false); this.rig.setArc(null); this.rig.light.intensity = 0; this.stopRumble();
    this.audio.play('clang'); haptic('tap');
    this.hitStop = 0.04; this._addCash(30, p.x, p.y + 0.4, p.z); // the ring flashes gold to white as the joint sets
    const ab = this.hud.el.abtn; ab.classList.remove('wdone'); void ab.offsetWidth; ab.classList.add('wdone'); this.later(420, () => ab.classList.remove('wdone'));
    for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; this.fxA.emit(p.x, p.y, p.z, Math.cos(a) * 4, Math.sin(a) * 4, (Math.random() - 0.5) * 2, 0.7, 0.3, 1.5, 1.2, 0.5, 0, 2); }
    this.shake = 0.25; this.hud.popGoal(); this.beat('repair', 0.6, p);
    const r = this.prog.onRepair(); if (r.advanced) this._stageClear(r);
    this._refreshHUD();
  }

  /** Paint: raycast the four paintable attractions, stamp in their UV space, let wet lacquer creep a little. */
  /** 6-ray cone around the aim (3 and 6 deg, camera right/up and diagonals): the nearest paintable hit with UVs, or []. */
  _paintCone(e) {
    const T = THREE, m = this.camera.matrixWorld, R = this._coneR || (this._coneR = new T.Vector3()), U = this._coneU || (this._coneU = new T.Vector3()), D = this._coneD || (this._coneD = new T.Vector3());
    R.setFromMatrixColumn(m, 0).normalize(); U.setFromMatrixColumn(m, 1).normalize();
    let best = null;
    for (const [a, bx, by] of PAINT_CONE) {
      const k = Math.tan(a); D.copy(this._f).addScaledVector(R, bx * k).addScaledVector(U, by * k).normalize();
      this._ray.set(e, D); const h = this._ray.intersectObjects(this._paintMeshes, false)[0];
      if (h && h.uv) { best = h; break; } // stop on first valid hit: saves up to 5 raycasts per frame
    }
    this._ray.set(e, this._f);
    return best ? [best] : [];
  }
  _paint(dt, held) {
    const rig = this.rig;
    if (!held) { this.audio.loop('paint', false); rig.hideStream(); this.stopRumble(); return; }
    rig.firing = 1; this.startRumble('paint', { intensity: 0.2, sharpness: 0.65 });
    const e = this._eye(); this._ray.set(e, this._f); this._ray.far = 24;
    let hits;
    if (((this._pRayF = (this._pRayF || 0) + 1) & 1) === 1 || !this._pHits) {
      hits = this._ray.intersectObjects(this._paintMeshes, false);
      if (!hits.length || !hits[0].uv) hits = this._paintCone(e);
      this._pHits = hits;
    } else {
      hits = this._pHits;
    }
    const col = this.paintCols[this.paintSel] || this.paintCols[0];
    const c = this._tmpCol.set(col.hex);
    this._v4b = this._v4b || new THREE.Vector3();
    // the mist leaves the can's nozzle and travels to where the reticle lands (or 6 m ahead when it hits nothing)
    const aim = hits.length ? hits[0].point : this._v4b.copy(e).addScaledVector(this._f, 6);
    rig.setAimTarget(aim.x, aim.y, aim.z); rig.setStream(aim.x, aim.y, aim.z, this.time, col.hex);
    this._fx = { kind: 'paint', x: aim.x, y: aim.y, z: aim.z, r: c.r, g: c.g, b: c.b };
    this.audio.loop('paint', true);
    if (hits.length && hits[0].uv) {
      const h = hits[0], pt = this.paintTargets.find((p) => p.mesh === h.object);
      if (pt) {
        const k = this.paintTargets.indexOf(pt);
        if (this.s.paint[k] !== col.hex || pt.ds.uniforms.uPaint.value.getHexString() !== col.hex.slice(1)) { pt.ds.setPaint(col.hex); this.s.paint[k] = col.hex; if (k === 0) this.stationMat.color.lerp(c, 0.5); }
        sprayUV(pt.grid, h.uv.x / pt.sx, h.uv.y / pt.sy, pt.ru * 1.25, pt.rv * 1.25, 5.5 * dt); // a lush, forgiving brush
        const pc = this.cfg.paint; this._spreadT = (this._spreadT || 0) + dt; // wet lacquer flows along the ride from where it lands
        while (this._spreadT > (pc.flowStep || 0.05)) { this._spreadT -= pc.flowStep || 0.05; pt.grid.spread(pc.flowRate ?? 1); }
        for (let i = 0; i < 2; i++) this.fxA.emit(h.point.x, h.point.y, h.point.z, (Math.random() - 0.5) * 1.5, Math.random() * 1.2, (Math.random() - 0.5) * 1.5, 0.5, 0.25, c.r * 1.2, c.g * 1.2, c.b * 1.2, 0, 1, 1);
        if (k === 0) this.stationMat.color.lerp(c, dt * 0.3);
        if (!this._painted) this._painted = new Set(this.paintTargets.map((q, j) => (q.grid.fraction() >= 0.95 ? j : -1)).filter((j) => j >= 0));
        if (!this._painted.has(k) && pt.grid.fraction() >= 0.95) { // one landmark fully painted: a bright burst, a toast and cash
          this._painted.add(k); this._addCash(40, pt.at.x, pt.at.y, pt.at.z); this.hud.toast(t('t_ride_painted'), true); this.audio.play('chime'); haptic('success');
          for (let j = 0; j < 46; j++) this.fxA.emit(pt.at.x, pt.at.y, pt.at.z, (Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6, 1.0, 0.22, c.r * 1.5 + 0.3, c.g * 1.5 + 0.3, c.b * 1.5 + 0.3, 5, 0.6);
        }
      }
    }
    const f = this.paintTargets.reduce((a, p) => a + p.grid.fraction(), 0) / this.paintTargets.length;
    const r = this.prog.setPaint(f);
    if (r.advanced) {
      this.audio.loop('paint', false); rig.hideStream(); this.stopRumble();
      this.paintTargets.forEach((p) => { p.grid.finishAll(); p.ds.upload(true); });
      this.later(1800, () => this.paintTargets.forEach((p) => p.ds.simplify()));
      this.stationMat.color.set(this.s.paint[0]);
      this._stageClear(r);
    }
    this._refreshHUD();
  }
  _unpainted() {
    let best = null, bf = 2;
    for (const p of this.paintTargets) { const f = p.grid.fraction(); if (f < bf && f < 0.9) { bf = f; best = p; } }
    return best ? best.at : null;
  }

  _stageClear(r) {
    const key = TOAST_OF[r.from];
    // stop every old tool loop, beam and held trigger; if a finger is dragging the action button, keep panning smoothly
    for (const k of ['wash', 'weld', 'paint']) this.audio.loop(k, false);
    this.stopRumble(); this.prevSpray = null; this.washOn = false; this.holdT = 0; this._fx = null;
    if (this.input) this.input.releaseAction(true);
    this.hud.toast(t(key)); this.audio.play(r.from === 'clear' ? 'chime' : 'fanfare'); if (r.from !== 'clear') this.audio.play('yay', 0.55); haptic('success');
    this.beat('stage', 1.2);
    const tool = this.toolFor();
    if (tool !== 'none') { this.rig.show(tool); this.audio.play('swap'); this.later(900, () => this.hud.toast(t('t_tool', { n: t('tool_' + tool) }), true)); }
    else this.rig.show('none');
    if (r.to === 'wash') { this.player.pitch = Math.min(this.player.pitch, -0.32); this._ftueAdvanceToHold(); }
    if (r.to === 'paint') this.hud.showPalette(true);
    if (r.to === 'testride') this.coaster.hold = true;
    if (this.run && r.from === 'power') { /* handled in _powerOn */ }
    this.reviveTarget = this.prog.index >= 5 ? 1 : [0, 0.08, 0.16, 0.24, 0.3][this.prog.index];
    this.save(true);
    this.hud.hint(t(this.prog.hintKey()), 5000);
  }

  // ---------- power cascade (3.0 s, four waves)
  _powerOn() {
    this._ftueDone(7);
    this.cascadeT = 0; this.world.pullLever(); this.audio.play('clunk'); this.audio.play('spinup'); this.audio.loop('hum', true, 1); haptic('thud');
    this.shake = 0.6; this.beat('power', 2.6);
    const tp = this.world.towerPos; for (let k = 0; k < 50; k++) this.fxA.emit(tp.x, tp.y + 1.5, tp.z, (Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6, 0.8, 0.15, 1.2, 1, 0.6, 9.8, 0.3);
    this.cascadeWave = 0;
    if (this.run) { const sec = this.run.timer.stop(); this._runDone(sec); }
  }
  _cascade(dt) {
    this.cascadeT += dt; const c = this.cascadeT, L = this.lights;
    const ramp = (t0) => Math.max(0, Math.min(1, (c - t0) / 0.5));
    L.power.arch = ramp(0.2); this.world.setPower(L.power.arch);
    L.power.carousel = ramp(0.8); L.power.ferris = ramp(1.4); L.power.station = ramp(2.0);
    this.stalls.setPower(ramp(0.8)); this.decor.setPower(ramp(0.2));
    this.reviveTarget = Math.min(1, 0.3 + c / 3 * 0.7);
    if (c >= 0.2 && this.cascadeWave < 1) { this.cascadeWave = 1; this.audio.play('ignite'); }
    if (c >= 0.8 && this.cascadeWave < 2) { this.cascadeWave = 2; this.carousel.targetSpeed = 0.55; this.audio.music(true); this.audio.play('ignite'); }
    if (c >= 1.4 && this.cascadeWave < 3) { this.cascadeWave = 3; this.ferris.targetSpeed = 0.18; this.audio.play('ignite'); }
    if (c >= 2.0 && this.cascadeWave < 4) {
      this.cascadeWave = 4; this.lights.beamFlare = 1; this.coaster.running = true; this.coaster.hold = false; this.coaster.dispatch(); this.audio.play('horn'); this.audio.play('crowdCheer'); haptic('success');
      for (const x of [-4, 4]) for (let k = 0; k < 40; k++) this.fxN.emit(x, 1.2, 12.6, (Math.random() - 0.5) * 3 - x * 0.3, 7 + Math.random() * 4, -2 - Math.random() * 3, 2.6, 0.22, ...confetti(), 4, 0.8);
    }
    if (c >= 3.0) {
      this.cascadeT = -1; this.audio.loop('hum', false);
      if (this.run) { this._endRun(); return; }
      const r = this.prog.onPower(); this.coaster.hold = true;
      if (r.advanced) this._stageClear(r);
    }
  }

  // ---------- coaster ride (first person, front seat)
  boardCoaster() {
    if (this.mode !== 'walk') return;
    const sim = this.coaster.sim;
    if (sim.phase === 'ride') { this.root.querySelector('#flash').classList.remove('go'); void this.root.offsetWidth; this.root.querySelector('#flash').classList.add('go'); }
    this.coaster.hold = true; this.coaster.running = true; sim.reset(); sim.speedMul = this.coaster.speedMul;
    this.visitors.boardCoaster(true);
    if (this.s.ftue >= 8 && this.ftueStep === 14) this._ftueDone(14);
    this.mode = 'rideC'; this.rideYaw0 = this.player.yaw; this.ride = { look: { yaw: 0, pitch: 0.05 }, flashed: false, cheer: 0, v: 0 }; this.player.pitch = 0.05;
    this.input.clearAll(); this.input.lookOnly = true; // swipe anywhere on screen to look around while riding (no walk stick)
    this.rig.show('none', true); this.hud.subButtons([{ icon: 'exit', key: 'ride_exit', fn: () => this.exitRide(false) }]);
    this.hud.setAction('a_cheer', 'cheer', true); this.hud.setActionHot(false); this.hud.setRing(0); this.hud.setXH(false); this.hud.hint(t('ride_hint'), 3500); this.hud.showPalette(false);
    this.audio.play('tick'); haptic('tap'); this._refreshHUD();
  }
  _rideCoaster(dt, presses) {
    const R = this.ride, sim = this.coaster.sim; // swipe deltas are folded into the player yaw in update(); the camera clamps them
    R.dropT = Math.max(0, (R.dropT || 0) - dt);
    if (presses > 0 && (R.dropT > 0 || sim.v > 9) && (R.thrillCd = (R.thrillCd || 0)) <= this.time) { // cheering on a drop: Thrill Bonus, a streak and riders' hands up
      R.thrillCd = this.time + 0.6; R.streak = (R.streak || 0) + 1; this.visitors.coasterCheer();
      const n = 15 * Math.min(3, R.streak); this._addCash(n, null); this.hud.toast(t('t_thrill') + ' +$' + n + (R.streak > 1 ? ' x' + R.streak : ''), true); this.audio.play('marimba', R.streak + 2); this._partyAdd(PARTY_GAIN.cheer);
    }
    if (presses > 0) {
      R.cheer = 1.2; this.audio.play('cheer', R.streak || 0); haptic('tap');
      if (this.s.ftue < 8) this._ftueDone(8);
      const p = this.camera.position; for (let k = 0; k < 40; k++) this.fxN.emit(p.x, p.y + 0.5, p.z, (Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4, 1.6, 0.12, ...confetti(), 6, 0.6);
    }
    R.cheer = Math.max(0, R.cheer - dt);
    if (sim.phase === 'ride' && sim.s > 150 && !R.flashed) { R.flashed = true; this.root.querySelector('#flash').classList.remove('go'); void this.root.offsetWidth; this.root.querySelector('#flash').classList.add('go'); this.audio.play('shutter'); this.hud.toast(t('t_flash'), true); }
    this.audio.loop('wind', sim.phase === 'ride', Math.min(1, sim.v / 15));
    if (sim.phase === 'done' || (sim.phase === 'idle' && R.started)) this.exitRide(true);
    if (sim.phase === 'ride') R.started = true;
  }
  exitRide(finished) {
    if (this.mode !== 'rideC') return;
    this.mode = 'walk'; this.input.lookOnly = false; this.rideYaw0 = undefined; this.audio.loop('wind', false); this.hud.subButtons(null); this.hud.hideCoach();
    this.player.x = GATE.x - 0.4; this.player.z = GATE.z + 0.6; this.player.yaw = Math.PI / 2; this.player.pitch = -0.05;
    if (this.prog.stage === 'testride' && !finished) { this.coaster.hold = true; this.coaster.sim.reset(); this.coaster.sim.phase = 'idle'; } // early exit during test ride: keep train waiting at the gate
    else if (this.prog.stage !== 'testride') this.coaster.hold = false;
    let swapped = false;
    if (finished) {
      if (this.s.ftue < 8) this._ftueDone(8);
      this.s.stats.rides++; this._task('ride', 1);
      const r = this.prog.onRideDone(); if (r.advanced) { this._stageClear(r); this.coaster.hold = false; swapped = true; } else this.hud.toast(t('t_certified'), true);
    }
    if (!swapped) this.rig.show(this.toolFor(), true);
    this._refreshHUD(); this.save();
  }

  // ---------- Ferris ride (a scenic cabin for one turn)
  boardFerris() {
    if (this.mode !== 'walk' || this.ferris.speed < 0.05) return;
    const step = (Math.PI * 2) / FERRIS.cabins, b = ((Math.round(-this.ferris.angle / step) % 12) + 12) % 12;
    this.visitors.clearFerrisCabin(b);
    this.mode = 'rideF'; this.ride = { cabin: b, t: 0, yaw: 0, pitch: -0.12 }; this.player.yaw = -2.08; this.player.pitch = -0.12; this.visitors.playerCabin = b; this.ferris.rideCabin = b; // sweeping panoramic view over the entire park & sunset
    this.input.clearAll(); this.input.lookOnly = true; // swipe anywhere on screen to look around the panorama
    this.rig.show('none', true); this.hud.subButtons([{ icon: 'photo', key: 'b_snap', fn: () => this.snap() }, { icon: 'exit', key: 'ride_exit', fn: () => this.exitFerris() }]);
    this.hud.setAction('a_wave', 'wave', true); this.hud.setActionHot(false); this.hud.setRing(0); this.hud.setXH(false); this.hud.hint(t('ferris_hint'), 3500); this.audio.play('tick');
    if (this.ftueStep === 14) this._ftueDone(14);
    this._coach('ferris', 'ferris', 'c_ferris', 'cs_ferris', 6500);
    this._refreshHUD();
  }
  _rideFerris(dt, presses) {
    const R = this.ride; R.t += dt; R.waveCd = Math.max(0, (R.waveCd || 0) - dt);
    if (presses > 0 && R.waveCd <= 0) { // wave to the guests below and in the cabins around: hearts float up
      R.waveCd = 0.8; const n = this.visitors.waveFerris(R.cabin); this.audio.play('giggle'); haptic('tap');
      for (const g of this.visitors.list) if (!g.state.startsWith('ride') && Math.hypot(g.x - FERRIS.x, g.z - FERRIS.z) < 12 && Math.random() < 0.5) { g.wave = 1.4; this.visitors.emote(g, 'heart'); }
      const p = this.camera.position; for (let k = 0; k < 14; k++) this.fxN.emit(p.x + (Math.random() - 0.5), p.y - 0.4, p.z + (Math.random() - 0.5), (Math.random() - 0.5) * 1.2, 1 + Math.random(), (Math.random() - 0.5) * 1.2, 1.4, 0.14, 1, 0.35, 0.55, -0.6, 0.6);
      this._addCash(10, null); this._partyAdd(PARTY_GAIN.cheer * (n ? 1 : 0.5));
    }
    const rev = (Math.PI * 2) / Math.max(0.05, this.ferris.speed);
    if (R.t > rev && !this.polEl) this.exitFerris(true); // wait if the player is looking at a Polaroid snapshot
  }
  exitFerris(done) {
    if (this.mode !== 'rideF') return; this.mode = 'walk'; this.input.lookOnly = false; this.visitors.playerCabin = -1; this.ferris.rideCabin = -1; this.hud.subButtons(null); this.hud.hideCoach();
    this.player.x = DOCK.x; this.player.z = DOCK.z + 0.6; this.player.yaw = 0; this.player.pitch = 0;
    if (done) { this.s.stats.ferris++; this._task('ferris', 1); }
    this.rig.show(this.toolFor(), true); this._refreshHUD(); this.save();
  }

  // ---------- grand opening
  _cutRibbon() {
    this.ribbonDone = true; this._ftueDone(9); this.world.cutRibbon(); this.audio.play('snip'); this.rig.firing = 1; haptic('success');
    for (const x of [-4.2, 4.2]) for (let k = 0; k < 70; k++) this.fxN.emit(x, 0.6, 13.2, (Math.random() - 0.5) * 3, 6 + Math.random() * 5, (Math.random() - 0.5) * 3, 3, 0.2, ...confetti(), 4, 0.6);
    this.beat('ribbon', 1.6); this.hud.toast(t('t_open')); this.audio.play('fanfare'); this.audio.play('crowdCheer');
    this.later(1500, () => {
      const r = this.prog.onRibbon(); this.ribbonDone = false;
      this.world.ribbon.visible = false; this.world.ribbonCut = 0; // ribbon cut animation finishes cleanly before taking aerial photos
      let before = this.before;
      if (!before || this.beforeStale) before = this._derelictShot();
      const after = this._aerialShot();
      this.mode = 'reveal';
      this.closeBA = beforeAfter(this.root.querySelector('#ui'), before, after, { before: t('ba_before'), after: t('ba_after'), drag: t('ba_drag'), open: t('b_open'), share: t('b_share'), shareIco: ico('share') }, () => {
        this.closeBA(); this.closeBA = null; this.mode = 'walk'; this.s.opened = true;
        Object.assign(this.player, { x: START.x, z: START.z + 1, yaw: 0, pitch: 0.2 }); // face the revived park: guests stream in past the hero, rides fill the frame
        if (r.advanced) this._stageClear(r);
        OPEN_CROWD.forEach(([x, z], i) => this.visitors.spawnAt(x, z, 3.2 + i * 0.15)); // the first guests turn and cheer for the hero, then stroll off
        this.audio.play('crowdCheer');
        for (let i = 0; i < 4; i++) this.visitors.spawn(true);
        this._guestQuote();
        this.hud.hint(t('h_tycoon'), 5000); this._refreshHUD(true); this.save(true);
      }, onTap, (cut) => { // peak pride moment: the split card at the cut the player chose
        const card = splitPolaroid(before, after, t('ph_caption'), rating(this.s.decor, this.s.eco), { before: t('ba_before'), after: t('ba_after') }, cut);
        this._share(card); this.audio.play('chime'); haptic('tap');
      });
    });
  }
  /** One cheerful first-guest line on opening day in the player's language: flavour only, 5 s timeout, silent fallback. */
  _guestQuote() {
    if (typeof lib === 'undefined' || this.run) return;
    const gen = this.gen, lang = LANG_NAME[getLang()] || 'English';
    const ask = Promise.resolve().then(() => lib.llm({ systemPrompt: 'You are a happy first visitor at a restored seaside carnival at sunset. Reply with one short cheerful sentence, at most 8 words, no emoji, no quotes.', messages: [{ role: 'user', content: 'Say what you love about the reopened park, in ' + lang + '.' }], config: { temperature: 0.9, maxOutputTokens: 40 } }));
    Promise.race([ask, new Promise((k) => setTimeout(() => k(null), 5000))]).then((r) => {
      const line = r && typeof r.text === 'string' ? r.text.replace(/[\r\n"<>]+/g, ' ').trim().slice(0, 60) : '';
      if (line && !this.destroyed && this.gen === gen) this.hud.toast(line, true);
    }).catch(() => { /* no flavour line: the park still opens */ });
  }
  /** The "before" picture for the opening wipe: the derelict look is switched on just for one aerial render (dull
   *  light, muddy plaza, unpainted rusty rides, unlit bulbs, litter back, broken horses and cabins, intact closed ribbon)
   *  and restored right back, with no stage bump (gen) and nothing flickering on screen. */
  _derelictShot() {
    const L = this.lights.power, keep = { ...L }, rv = this.revive, stc = this.stationMat.color.getHex(), trim = this.world.trimMat.color.getHex();
    const pw = (v) => { L.arch = L.carousel = L.ferris = L.station = v; this.world.setPower(v); this.stalls.setPower(v); this.decor.setPower(v); };
    const surfs = [...new Set([...(this.world.surfaces || []).map((s) => s.ds), ...this.paintTargets.map((p) => p.ds), this.archPaint])];
    const savedSurfs = surfs.map((ds) => ({ ds, data: ds.data.slice(), mats: ds.meshes.map((m) => m.material) }));
    const neonVis = this.coaster.neon ? this.coaster.neon.visible : false;
    const starVis = this.ferris.star ? this.ferris.star[0].visible : false;
    const ribVis = this.world.ribbon.visible, ribCut = this.world.ribbonCut;
    let shot = null;
    try {
      for (const s of savedSurfs) { s.ds.data.fill(0); s.ds.mask.needsUpdate = true; for (const m of s.ds.meshes) m.material = s.ds.material; }
      if (this.coaster.neon) this.coaster.neon.visible = false;
      if (this.ferris.star) for (const sp of this.ferris.star) sp.visible = false;
      this.world.restoreRibbon();
      this.props.setState(false, false); pw(0); this.revive = 0; this.stationMat.color.set('#8a8378'); this.world.trimMat.color.set('#8f8a80');
      this.props.update(0, this.time, null); this.ferris.update(0, this.time); this.carousel.update(0, this.time);
      this.lights._initDone = false; this.lights.update(0, this.time, false);
      this.ambient.setMood(0, 0);
      shot = this._aerialShot();
    } finally {
      for (const s of savedSurfs) { s.ds.data.set(s.data); s.ds.mask.needsUpdate = true; s.ds.meshes.forEach((m, i) => { m.material = s.mats[i]; }); }
      if (this.coaster.neon) this.coaster.neon.visible = neonVis;
      if (this.ferris.star) for (const sp of this.ferris.star) sp.visible = starVis;
      this.world.ribbon.visible = ribVis; this.world.ribbonCut = ribCut;
      this.props.setState(true, true); pw(1); Object.assign(L, keep); this.revive = rv; this.stationMat.color.setHex(stc); this.world.trimMat.color.setHex(trim);
      this.props.update(0, this.time, null); this.ferris.update(0, this.time); this.carousel.update(0, this.time);
      this.lights._initDone = false; this.lights.update(0, this.time, false);
      this.ambient.setMood(this.revive, this.night);
      this.world.setAmbience(this.revive, this.night);
      this.renderer.toneMappingExposure = this.world.exposure || 1;
    }
    return shot;
  }
  _aerialShot() {
    const T = THREE, cam = new T.PerspectiveCamera(52, 1, 0.5, 420);
    cam.position.set(6, 26, 34); cam.lookAt(-1, 2, -4);
    const w = Math.max(240, Math.round(this.canvas.clientWidth)), h = Math.max(320, Math.round(this.canvas.clientHeight));
    const guides = [this.props.chevron, this.props.beacon, this.props.trail, this.props.pillar];
    const vis = guides.map((g) => g.visible);
    const prevExp = this.renderer.toneMappingExposure;
    for (const g of guides) g.visible = false; // never capture goal beacons, chevrons or sky pillars in Before/After photos
    try {
      this.world._amR = -1; this.world.setAmbience(this.revive, this.night);
      this.renderer.toneMappingExposure = this.world.exposure || 1;
      cutUniforms().uCutCfg.value.x = 0; // aerial shots stay 100% solid
      return grab(this.renderer, this.scene, cam, w, h);
    } finally {
      guides.forEach((g, i) => { g.visible = vis[i]; });
      this.renderer.toneMappingExposure = prevExp;
    }
  }

  // ---------- tycoon
  _context() {
    // the nearest thing the action button can do right now
    if (this._near(GATE, 3.2)) return { key: 'a_board', icon: 'board', fn: () => this.boardCoaster() };
    if (this._near(DOCK, 2.8) && this.ferris.speed > 0.05) return { key: 'a_board', icon: 'ferris', fn: () => this.boardFerris() };
    const ea = this._evAction(); if (ea) return ea;
    const g = this.visitors.nearest(this.player.x, this.player.z, 2.2);
    if (g) return { key: 'a_greet', icon: g.vip ? 'crown' : 'wave', fn: () => this._highFive(g) };
    for (const m of this.decor.of('firework_mortar')) if (this._aim({ x: m.x, y: 0.6, z: m.z }, 10, 22) > 0) return { key: 'a_launch', icon: 'launch', fn: () => { this.lights.launch(m.x, m.z); this.audio.play('tick'); haptic('tap'); } };
    return null;
  }
  _tycoon(dt) {
    const st = this.prog.stage, open = st === 'done' && !this.run;
    this.visitors.coasterOn = this.coaster.running; this.visitors.ferrisOn = this.ferris.speed > 0.05; this.visitors.carouselOn = this.carousel.speed > 0.1;
    if (open) {
      this.guestT -= dt;
      const cap = guestCap(this.s.eco, rating(this.s.decor, this.s.eco));
      if (this.guestT <= 0 && this.visitors.count < cap) { this.guestT = 2.4 + Math.random() * 1.6; this.visitors.spawn(true); }
      const now = Date.now();
      const rush = rushOn(this.s.retention, now);
      this.hud.setRush(rush && this.mode !== 'photo' ? '2x ' + fmtTime((this.s.retention.rushUntil - now) / 1000).replace(/\.\d$/, '') : '');
      this.hud.setCash(this.s.eco.cash);
      this.payT += dt; if (this.payT > 20) { this.payT = 0; this.save(); }
      // a VIP star guest about every 38 s: crown, sparkles, pays 3x, loves a high-five
      if ((this.vipT = (this.vipT ?? 20) - dt) <= 0) { this.vipT = (vipStar(this.s.eco) ? 22 : 34) + Math.random() * 8; if (!this.visitors.list.some((g) => g.vip) && this.visitors.spawn(true, true)) { this.hud.toast(t('t_vip'), true); this.audio.play('sparkle'); this.audio.play('yay', 0.45); } }
      for (const g of this.visitors.list) if (g.vip && Math.random() < dt * 10) this.fxA.emit(g.x + (Math.random() - 0.5) * 0.8, 1.2 + Math.random() * 1.2, g.z + (Math.random() - 0.5) * 0.8, 0, 0.6, 0, 0.8, 0.1, 1.4, 1.1, 0.4, -0.5, 1);
      this._partyTick(dt);
      this._evTick(dt);
      if ((this._crowdT = (this._crowdT || 0) - dt) <= 0) {
        this._crowdT = 0.5;
        const mul = this.mode === 'walk' ? 1 : this.mode === 'rideF' ? 0.65 : this.mode === 'rideC' ? 0.45 : this.mode === 'decor' ? 0.5 : 0;
        const partyBoost = this.partyT > 0 ? 0.35 : 0;
        this.audio.crowd(mul ? Math.min(1, (this.visitors.count / 14 + partyBoost) * mul) : 0);
      } // lively sunlit park crowd follows guests & swells during Carnival Party
      if ((this._vaultT = (this._vaultT || 0) - dt) <= 0) {
        this._vaultT = 1;
        const vr = vaultStatus(this.s.retention, now).ready;
        this.hud.setBadge(this.hud.el.vault, vr);
        this.hud.setBadge(this.hud.el.more, vr && !this.hud.drawerOpen);
        this.hud.setBadge(this.hud.el.menu, this._srCall());
      }
    }
    if (!open) {
      if (this.audio._crowd) this.audio.crowd(0); // closed park or a speedrun: no murmur
      if (this.events && this.events.kind) { this.events.end(); this.hud.setEventGoal(null); if (this.mode === 'walk') this.rig.show(this.toolFor(), true); }
    }
    // coaster riders + events
    const ph0 = this.coaster.sim.phase;
    const ev = this.coaster.update(dt, this.time) || {};
    if (this._goldTrail > 0) { this._goldTrail -= dt; const m = this.coaster.carMatrix(2, this._trailM || (this._trailM = new THREE.Matrix4())).elements; for (let i = 0; i < 2; i++) this.fxA.emit(m[12] + (Math.random() - 0.5) * 0.8, m[13] + 0.3, m[14] + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.6, 0.4 + Math.random() * 0.6, (Math.random() - 0.5) * 0.6, 0.9, 0.18, 1, 0.82, 0.29, 0, 0.6); } // Golden Express sparkle trail on drops
    if (ph0 !== 'board' && this.coaster.sim.phase === 'board' && this.mode !== 'rideC') this.visitors.boardCoaster(false);
    if (ev.chain && Math.random() < dt * 9 && (this.mode === 'rideC' || this._nearCoaster())) { this.audio.play('clack'); if (this.mode === 'rideC') haptic('tick'); }
    if (ev.drop) {
      if (this.coaster.evo >= 2) this._goldTrail = 1.6;
      const riders = this.visitors.coasterCheer();
      if (this.mode === 'rideC') { this.audio.play('whee'); haptic('success'); this.beat('drop', 1.0); if (this.ride) this.ride.dropT = 2.4; }
      else if (open && riders > 0 && (this.mode === 'walk' || this.mode === 'rideF')) this.audio.play('distantWhee'); // hear happy riders shouting woohoo on the drop!
    }
    if (ev.done) {
      if (this.mode === 'rideC') { this.audio.play('brake'); this.audio.play('yay', 0.62); }
      const unloaded = this.visitors.unloadCoaster();
      if (open && this.mode === 'walk' && unloaded > 0 && this._nearCoaster()) this.audio.play('yay', 0.3);
    }
    this.visitors.avoid = this.mode === 'walk' ? this.player : null;
    this.visitors.update(dt, this.time, this.coaster, this.ferris, this.carousel);
    // fireworks at night
    const auto = this.night > 0.8 && st === 'done';
    this.lights.update(dt, this.time, auto && !this.run);
    // fountains + candy carts puff
    if (st === 'done' && Math.random() < 0.5) {
      for (const f of this.decor.of('golden_fountain')) this.fxA.emit(f.x + (Math.random() - 0.5) * 0.1, 1.9, f.z + (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 1.2, 2.2 + Math.random(), (Math.random() - 0.5) * 1.2, 1.0, 0.16, 0.7, 0.85, 1, 6, 0.2);
    }
  }
  _nearCoaster() { return this.player.x > 6 || this.player.z < -6; }
  _guestPay(kind, g) {
    if (this.prog.stage !== 'done' || this.run) return;
    const eco = this.s.eco, rush = rushOn(this.s.retention, Date.now());
    const base = kind === 'fountain' ? 8 : kind === 'ticket' ? ticketFee(eco) : kind === 'ride' ? rideTip(eco) : kind === 'ferris' ? 3 + rideTip(eco) / 2 : kind === 'carousel' ? 2 + Math.round(rideTip(eco) / 3) : 2 + snackSpend(eco);
    const a = earn(eco, base * payMult(g && g.vip, this.partyT > 0), rush); this._task('earn', a);
    this._partyAdd(kind === 'ticket' || kind === 'snack' ? PARTY_GAIN.pay : PARTY_GAIN.ride);
    const p = this._project(g.x, 1.9, g.z);
    if (p.on && (kind === 'ticket' || kind === 'fountain' || Math.random() < 0.7)) { this.hud.pop(p.x, p.y, '+' + fmtCash(a)); if (kind === 'ticket' || kind === 'fountain') this.audio.play('coin'); }
    if (kind === 'fountain' && g.dec) for (let k = 0; k < 18; k++) this.fxA.emit(g.dec.x + (Math.random() - 0.5) * 0.8, 0.5, g.dec.z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 1.4, 1.6 + Math.random() * 1.4, (Math.random() - 0.5) * 1.4, 1.0, 0.18, 1.0, 0.85, 0.3, 5, 0.3); // golden wish sparkle
    this.hud.setCash(eco.cash);
  }
  /** Adds cash anywhere in the game (restoration too): the pill counts up and, with a world point, a coin flies to it. */
  _addCash(n, x, y, z) {
    if (this.run || !(n > 0)) return;
    const eco = this.s.eco; eco.cash += n; eco.earned += n; this.hud.setCash(eco.cash);
    if (this.prog.stage === 'done') this._task('earn', n);
    let p = { on: false }; if (x !== null && x !== undefined) p = this._project(x, y, z);
    if (!p.on) p = { on: true, x: this._cw * 0.5, y: this._ch * 0.42 };
    this.hud.pop(p.x, p.y, '+' + fmtCash(n)); this.audio.play('coin');
  }
  /** Wash rewards: every 15% of the plaza a sparkle + $15; each zone that reaches 95% a Zone Clear + $40. */
  _washRewards(f, hx, hz) {
    const step = Math.floor(f / 0.15 + 1e-6);
    if (this._washStep === undefined) { this._washStep = step; for (const sf of this.world.surfaces) if (sf.grid.fraction() >= 0.95) sf._clean = true; } // a resumed save pays nothing twice
    if (step > this._washStep) {
      this._washStep = step; this._addCash(15, hx, 0.5, hz); this.audio.play('sparkle');
      for (let k = 0; k < 24; k++) this.fxA.emit(hx + (Math.random() - 0.5) * 2, 0.3, hz + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.5, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 1.5, 0.9, 0.12, 1.3, 1.25, 0.9, 0, 1);
    }
    for (const sf of this.world.surfaces) {
      if (sf._clean || sf.grid.fraction() < 0.95) continue;
      sf._clean = true; const c = sf.def, cx = c.x0 + c.sx / 2, cz = c.z0 + c.sz / 2;
      this._addCash(40, cx, 0.6, cz); this.hud.toast(t('t_zone_clean'), true); this.audio.play('chime'); haptic('success');
      for (let k = 0; k < 40; k++) this.fxN.emit(cx, 0.6, cz, (Math.random() - 0.5) * 4, 3 + Math.random() * 3, (Math.random() - 0.5) * 4, 1.6, 0.12, ...confetti(), 6, 0.6);
    }
  }
  /** HIGH FIVE / CHEER with a guest: jump, confetti, a giggle and a small tip (a VIP tips $75). */
  _highFive(g) {
    if (!g || this.mode !== 'walk') return;
    this.visitors.highFive(g, this.player.x, this.player.z); this.audio.play('giggle'); haptic('tap'); this.s.stats.fives++;
    for (let k = 0; k < 30; k++) this.fxN.emit(g.x, 1.8, g.z, (Math.random() - 0.5) * 3, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 3, 1.4, 0.1, ...confetti(), 6, 0.6);
    if (g.vip && !g.greeted) { g.greeted = true; this.s.stats.vips++; const tip = vipHiFive(this.s.eco); this._addCash(tip, g.x, 2, g.z); this.hud.toast(t('t_vip_hi', { n: tip }), true); this.audio.play('fanfare'); this.audio.play('crowdCheer'); haptic('success'); this._partyAdd(PARTY_GAIN.vip); }
    else { this._addCash(5, g.x, 2, g.z); this._partyAdd(PARTY_GAIN.cheer); }
  }
  /** Party meter: fills from pay, rides, cheers, fireworks and decor; full starts a 15 s Carnival Party. */
  // ---------- mini-events (about every 65 s: balloons, golden cleanup, VIP parade)
  _evHud() {
    const E = this.events;
    if (!E || !E.kind) { this.hud.setEventGoal(null); return; }
    const s = Math.max(1, Math.ceil(E.t));
    if (E.kind === 'parade') this.hud.setEventGoal(t('ev_parade', { s }), Math.max(0, Math.min(1, E.t / 14)));
    else {
      const done = E.items.length - E.left, tot = Math.max(1, E.items.length);
      this.hud.setEventGoal(t('ev_' + E.kind, { n: done, t: tot, s }), done / tot);
    }
  }
  _evEnd() {
    const wasClean = this.events.kind === 'cleanup';
    this.events.end();
    this.hud.setEventGoal(null);
    if (wasClean && this.mode === 'walk') this.rig.show(this.toolFor());
  }
  _evTick(dt) {
    const E = this.events;
    if (E.kind) {
      if (this.mode !== 'walk' || this.run || this.hud.modalOpen) { this._evEnd(); return; } // any mode switch hides it
      E.update(dt, this.time);
      if (E.kind === 'parade') for (const g of this.visitors.list) if (g.parade && Math.random() < dt * 14) this.fxA.emit(g.x + (Math.random() - 0.5), 1 + Math.random() * 1.6, g.z + (Math.random() - 0.5), 0, 0.8, 0, 0.9, 0.12, 1.5, 1.15, 0.35, -0.5, 1);
      if ((this._evHudT = (this._evHudT || 0) - dt) <= 0) { this._evHudT = 0.25; this._evHud(); }
      if (E.t <= 0) this._evEnd();
      return;
    }
    const ok = this.prog.stage === 'done' && !this.run && this.mode === 'walk' && !this.hud.modalOpen && !(this.partyT > 0) && this.s.ftue >= FTUE_N;
    if (!ok) return;
    if ((this._evT = (this._evT ?? 65) - dt) > 0) return;
    this._evT = 65;
    const kind = nextEvent(E.last), P = this.player;
    if (kind === 'parade') {
      E.kind = 'parade'; E.t = 14; E.last = 'parade';
      for (let i = 0; i < 3; i++) this.later(i * 900, () => { const g = this.visitors.spawn(true, true, true); if (g && typeof g === 'object') g.parade = true; });
    } else if (!E.start(kind, P.x, P.z, (x, z, r) => canPlace(x, z, r, this.s.decor, (tt) => DECOR_BY_ID[tt].r))) { this._evT = 8; return; }
    if (kind === 'cleanup') { this.rig.show('vac'); this.audio.play('swap'); }
    this.hud.setDrawer(false);
    this._evHudT = 0.25; this._evHud();
    this.audio.play('sparkle'); if (kind === 'parade') this.audio.play('crowdCheer'); else this.audio.play('yay', 0.5); haptic('tap');
    const coached = this._coach('ev_' + kind, kind === 'balloons' ? 'star' : kind === 'cleanup' ? 'grab' : 'crown', 'c_ev_' + kind, 'cs_ev_' + kind, 6200);
    if (!coached) this.hud.banner(t('t_ev_' + kind)); // single notification slot: never stack banner + coach together
  }
  _evAction() {
    const E = this.events; if (!E.kind || this.mode !== 'walk') return null;
    if (E.kind === 'balloons') {
      let bi = -1, best = -1; E.items.forEach((o, i) => { if (!o.alive) return; const c = this._aim({ x: o.px ?? o.x, y: o.py ?? o.y, z: o.z }, 12, 20); if (c > best) { best = c; bi = i; } });
      if (bi >= 0) return { key: 'a_pop', icon: 'star', ev: true, fn: () => this._evTake(bi) };
    } else if (E.kind === 'cleanup') {
      let bi = -1, best = -1; E.items.forEach((o, i) => { if (!o.alive) return; const near = this._near(o, 2.4) ? 2 : this._aim(o, 8.5, 20); if (near > best) { best = near; bi = i; } });
      if (bi >= 0) { const o = E.items[bi]; return { key: 'a_grab', icon: 'grab', ev: true, pos: o, fn: () => this._evTake(bi) }; }
    }
    return null;
  }
  _evTake(i) {
    const E = this.events, kind = E.kind, o = E.items[i]; if (!o || !E.take(i)) return;
    const x = o.px ?? o.x, y = o.py ?? o.y, z = o.z, ball = kind === 'balloons';
    this._addCash(ball ? EVENT_PAY.pop : EVENT_PAY.gold, x, y + 0.4, z); this.audio.play(ball ? 'pop' : 'whoomp', i); if (!ball) this.audio.play('marimba', Math.max(0, E.items.length - E.left)); haptic(ball ? 'tap' : 'success');
    if (ball) this._partyAdd(0.05);
    for (let k = 0; k < 26; k++) (ball ? this.fxN : this.fxA).emit(x, y, z, (Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4, 0.9, ball ? 0.14 : 0.1, ...(ball ? confetti() : [1.5, 1.15, 0.35]), 5, 0.6);
    if (!E.left) { const bonus = ball ? EVENT_PAY.popAll : EVENT_PAY.goldAll; this._addCash(bonus, x, y + 1, z); this.hud.banner(t('t_ev_clear', { n: bonus })); this.audio.play('fanfare'); this.audio.play('crowdCheer'); haptic('success'); this.beat('milestone', 0.8); this._evEnd(); }
    else this._evHud();
    this.save();
  }
  _partyAdd(x) {
    if (this.prog.stage !== 'done' || this.run || this.partyT > 0) return;
    this.partyM = Math.min(1, (this.partyM || 0) + x);
    if (this.partyM >= 0.45 && !this.ftueStep) this._coach('party', 'party', 'c_party', 'cs_party', 6500);
    if (this.partyM >= 1) {
      this.partyM = 0; this.partyT = PARTY_SECS; this.partyFw = 0.2; this.s.stats.parties++; this.visitors.party = true;
      this.hud.banner(t('t_party')); this.audio.play('fanfare'); this.audio.play('crowdCheer'); haptic('success'); this.beat('party', 1.0);
    }
  }
  _partyTick(dt) {
    if (this.partyT > 0) {
      this.partyT -= dt; this.partyFw -= dt;
      if (this.partyFw <= 0) { this.partyFw = 2.0; this.lights.launch(); } // fireworks every 2 s, day or night
      if (this.partyT <= 0) { this.partyT = 0; this.visitors.party = false; }
    }
    this.hud.setParty(this.partyT > 0 ? this.partyT / PARTY_SECS : this.partyM || 0, this.partyT > 0, true);
  }
  /** Star milestones (2.5 .. 5.0): each pays once, with a banner, confetti and fireworks. */
  _milestones() {
    if (this.prog.stage !== 'done' || this.run) return;
    const stars = rating(this.s.decor, this.s.eco);
    for (const m of newMilestones(stars, this.s.milestones)) {
      this.s.milestones.push(m.m); this.s.eco.cash += m.cash; this.s.eco.earned += m.cash; this.hud.setCash(this.s.eco.cash);
      this.hud.banner(t('t_milestone', { n: m.m.toFixed(1), c: m.cash })); this.audio.play('fanfare'); this.audio.play('crowdCheer'); haptic('success'); this.beat('milestone', 1.0);
      const c = this._eye(); for (let i = 0; i < 50; i++) this.fxN.emit(c.x + this._f.x * 2, c.y + 0.6, c.z + this._f.z * 2, (Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3, 1.4, 0.1, ...confetti(), 5, 0.6);
      for (let i = 0; i < 3; i++) this.later(300 + i * 450, () => this.lights.launch());
      if (m.m >= 5) this.later(1600, () => this._trophy());
    }
    this.save();
  }
  /** 5.0 stars: Master Park Trophy celebration, then a one-tap invite to the Weekly Speedrun (always dismissible). */
  _trophy() {
    if (this.destroyed || this.run || this.mode !== 'walk' || this.hud.modalOpen) return;
    this.audio.play('fanfare'); haptic('success'); for (let i = 0; i < 6; i++) this.later(i * 260, () => this.lights.launch());
    const t0 = performance.now();
    this.hud.modal('tr_title', (body) => {
      const d = document.createElement('div'); d.className = 'trophy'; d.innerHTML = `<span class="tico">${ico('star')}</span><div class="mtxt">${t('tr_text')}</div><div class="mtxt">${t('t_speedrun_invite')}</div>`; body.appendChild(d);
      const row = document.createElement('div'); row.className = 'grid2'; body.appendChild(row);
      const later = document.createElement('button'); later.className = 'lang'; later.innerHTML = `<span class="lbl">${t('b_later')}</span>`; row.appendChild(later);
      const go = document.createElement('button'); go.className = 'lang on'; go.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*6)'; go.innerHTML = ico('run') + `<span class="lbl">${t('b_speedrun')}</span>`; row.appendChild(go);
      this.hud.tap(later, () => { if (performance.now() - t0 > 300) this.hud.closeModal(); });
      this.hud.tap(go, () => { if (performance.now() - t0 < 300) return; this.hud.closeModal(); this.startRun(); });
    });
  }
  _fireworkEvent(k) {
    if (k === 'whistle') this.audio.play('whistle');
    if (k === 'boom') {
      this.audio.play('boom'); haptic('thud'); this.visitors.cheerFireworks(); this.s.stats.fireworks++; this._task('fireworks', 1);
      if (!(this.partyT > 0)) this._partyAdd(PARTY_GAIN.firework);
      if (this.prog.stage === 'done' && !this.run && this.time - (this._fwCheerT || 0) > 6.5) { this._fwCheerT = this.time; this.later(220, () => { if (!this.destroyed) this.audio.play('yay', 0.36); }); }
    }
  }
  _task(id, n) {
    if (this.prog.stage !== 'done' || this.run) return;
    ensureTasks(this.s.retention, Date.now());
    for (const tk of bumpTask(this.s.retention, id, n)) {
      this.s.eco.cash += tk.cash; this.hud.toast(t('t_task', { n: tk.cash })); this.audio.play('chime'); haptic('success'); this.beat('task', 0.8);
      const c = this._eye(); for (let i = 0; i < 40; i++) this.fxN.emit(c.x + this._f.x * 2, c.y + 0.6, c.z + this._f.z * 2, (Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3, 1.4, 0.1, ...confetti(), 5, 0.6);
      this.save();
    }
  }
  _welcomeBack() {
    const away = this.s.seen ? (Date.now() - this.s.seen) / 1000 : 0, n = this.s.stage === 'done' ? offlineEarnings(this.s.eco, away, this.cfg.offline) : 0;
    if (n > 0) { // "while you were away": the park kept earning, collected with one tap
      this.hud.modal('away_title', (body) => {
        const tx = document.createElement('div'); tx.className = 'mtxt'; tx.textContent = t('away_text', { h: Math.max(1, Math.round(Math.min(away, this.cfg.offline.capHours * 3600) / 3600)) }); body.appendChild(tx);
        const c = document.createElement('div'); c.className = 'mtxt num away'; c.innerHTML = ico('coin') + `<span>+${fmtCash(n)}</span>`; body.appendChild(c);
        const b = document.createElement('button'); b.className = 'big'; b.innerHTML = ico('coin') + `<span class="lbl">${t('b_collect')}</span>`; body.appendChild(b);
        this.hud.tap(b, () => this.hud.closeModal());
      }, () => { this.s.eco.cash += n; this.hud.setCash(this.s.eco.cash); this.audio.play('fanfare'); haptic('success'); this.beat('vault', 1.0); this.save(true); });
      return;
    }
    if (vaultStatus(this.s.retention, Date.now()).ready) this.hud.toast(t('vault_title') + ': ' + t('vault_ready'), true); // a solid toast in the stack, never a floating pill in the sky
  }

  // ---------- night
  toggleNight() {
    this.s.night = !this.s.night; this.nightTarget = this.s.night ? 1 : 0; this.hud.setNightBtn(this.s.night); this.audio.play('tick'); haptic('tick');
    if (this.s.night) { this.lights.autoT = 1.6; this.beat('night', 1.4); }
    if (this.ftueStep === 12) this._ftueDone(12);
    this.save();
  }

  // ---------- decorate mode (smart elevated camera)
  enterDecor() {
    if (this.mode !== 'walk') return;
    this.mode = 'decor'; this.decorSel = null; this.decorRot = 0; this.camBlend = 0; this.audio.play('tick'); this.rig.show('none', true);
    this._decorUndo = []; this.decorEdit = null; // session undo stack of placed entries; the placed piece being moved
    const P = this.player;
    const clampDecor = (x, z) => ({ x: Math.max(DECK.x0 + 0.8, Math.min(DECK.x1 - 0.8, x)), z: Math.max(DECK.z0 + 0.8, Math.min(DECK.z1 - 3.0, z)) });
    let at = clampDecor(P.x - Math.sin(P.yaw) * 4.2, P.z - Math.cos(P.yaw) * 4.2);
    const fits = (x, z, r = 1.0) => canPlace(x, z, r, this.s.decor, (tt) => DECOR_BY_ID[tt].r);
    if (!fits(at.x, at.z)) {
      outer: for (const rad of [1.5, 3, 4.5, 6, 8]) for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2, c = clampDecor(at.x + Math.cos(a) * rad, at.z + Math.sin(a) * rad);
        if (fits(c.x, c.z)) { at = c; break outer; }
      }
      if (!fits(at.x, at.z) && fits(0, 7.5)) at = { x: 0, z: 7.5 };
    }
    this.decorAt = at;
    const q = Math.floor(P.yaw / (Math.PI / 2));
    this.decorYawTarget = wrapAngle(q * (Math.PI / 2) + Math.PI / 4); // nearest 3/4 diagonal diorama angle
    this.decorYaw = P.yaw;
    this._decorFrom = { x: P.x, y: EYE, z: P.z, yaw: P.yaw, pitch: P.pitch };
    this.input.clearAll(); this.input.drag = true;
    // the piece follows the finger by how far it moved on the ground (the camera follows the piece, so absolute
    // positions would run away)
    this.input.onDrag = (p, end) => {
      if (!p) { this._dragLast = null; if (end && Math.hypot(end.x - end.sx, end.y - end.sy) < 14) this._decorTap(end.x, end.y); return; }
      const last = this._dragLast; this._dragLast = { x: p.x, y: p.y }; if (!last) return;
      const a = this._groundAt(last.x, last.y), b = this._groundAt(p.x, p.y); if (!a || !b) return;
      this.decorAt.x = Math.max(DECK.x0 + 0.5, Math.min(DECK.x1 - 0.5, this.decorAt.x + b.x - a.x));
      this.decorAt.z = Math.max(DECK.z0 + 0.5, Math.min(DECK.z1 - 2.9, this.decorAt.z + b.z - a.z));
    };
    const bar = this.hud.el.dbar; this.hud.clearScope('bar'); bar.innerHTML = ''; bar.hidden = false;
    // smooth horizontal scroll: native pan-x on touch (with zero-jump JS fallback if WebView ignores pan-x), direct drag + wheel on mouse
    let dDrag = null, dDraggedAt = 0, nativeScroll = false, jsScroll = false;
    const onBarScroll = () => { if (!jsScroll) nativeScroll = true; };
    const onBarDown = (e) => { nativeScroll = false; dDrag = { id: e.pointerId, x: e.clientX, sl: bar.scrollLeft, moved: false, js: e.pointerType === 'mouse' }; };
    const onBarMove = (e) => {
      if (!dDrag || e.pointerId !== dDrag.id) return;
      const dx = e.clientX - dDrag.x;
      if (!dDrag.moved && Math.abs(dx) < 6) return;
      dDrag.moved = true;
      if (!dDrag.js) {
        if (nativeScroll || bar.scrollLeft !== dDrag.sl) return; // native touch scroll is active: never fight it
        if (Math.abs(dx) < 14) return;
        dDrag.js = true; dDrag.x = e.clientX; dDrag.sl = bar.scrollLeft; return; // seamless fallback anchor
      }
      jsScroll = true; bar.scrollLeft = dDrag.sl - (e.clientX - dDrag.x); jsScroll = false;
    };
    const onBarUp = (e) => { if (!dDrag || e.pointerId !== dDrag.id) return; if (dDrag.moved) dDraggedAt = performance.now(); dDrag = null; };
    const onBarWheel = (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { bar.scrollLeft += e.deltaY; e.preventDefault(); } };
    this.hud._barOffs.push(
      on(bar, 'scroll', onBarScroll, { passive: true }),
      on(bar, 'pointerdown', onBarDown, { passive: true }),
      on(window, 'pointermove', onBarMove, { passive: true }),
      on(window, 'pointerup', onBarUp, { passive: true }),
      on(window, 'pointercancel', onBarUp, { passive: true }),
      on(bar, 'wheel', onBarWheel, { passive: false }),
    );
    for (const d of DECOR) {
      const b = document.createElement('button'); b.className = 'dc'; b.dataset.id = d.id;
      b.innerHTML = `${ico('d_' + d.id)}<span class="lbl">${t('d_' + d.id)}</span><span class="pr">${fmtCash(d.price)}</span>`;
      bar.appendChild(b); this.hud.tap(b, () => {
        if (performance.now() - dDraggedAt < 250) return; // ignore trailing click after horizontal drag-scroll
        if (this.decorEdit) this._decorEditEnd(true);
        this.decorSel = d.id; this.decor.showGhost(d.id);
        for (const x of bar.children) x.classList.toggle('on', x.dataset.id === d.id);
        // only nudge into view if the tapped card is partially clipped, preserving symmetric edge padding
        const pad = Math.round(10 * (this._u || 1.1));
        const left = b.offsetLeft - pad, right = b.offsetLeft + b.offsetWidth + pad;
        if (left < bar.scrollLeft) bar.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
        else if (right > bar.scrollLeft + bar.clientWidth) bar.scrollTo({ left: right - bar.clientWidth, behavior: 'smooth' });
        this.audio.play('tick'); this.hud.hint(t('place_hint'), 3000);
      });
    }
    bar.scrollLeft = 0;
    this._decorButtons();
    if (this.ftueStep === 11 && (this.s.decor.length >= MAX_DECOR || DECOR.every((d) => d.price > this.s.eco.cash))) this._ftueDone(11);
    this.hud.setAction('a_place', 'place', true); this._refreshHUD();
  }
  /** Decor sub-buttons: Undo (when something was placed this visit), Turn, View, Done; Turn, Remove, Done while moving a placed piece. */
  _decorButtons() {
    const turn = { icon: 'turn', key: 'b_rotate', fn: () => { this.decorRot += Math.PI / 4; this.audio.play('tick'); haptic('tick'); } };
    const done = { icon: 'done', key: 'b_done', fn: () => this.exitDecor() };
    if (this.decorEdit) { this.hud.subButtons([turn, { icon: 'trash', key: 'b_remove', fn: () => this._decorRemove() }, done]); return; }
    const list = [turn, { icon: 'eye', key: 'b_view', fn: () => { this.decorYawTarget = wrapAngle(this.decorYawTarget + Math.PI / 2); this.audio.play('tick'); haptic('tick'); } }, done];
    if (this._decorUndo && this._decorUndo.length) list.unshift({ icon: 'undo', key: 'b_undo', fn: () => this._decorUndoLast() });
    this.hud.subButtons(list);
  }
  /** A still tap on the park in decor mode picks up the nearest placed piece under the finger for a free move. */
  _decorTap(sx, sy) {
    const p = this._groundAt(sx, sy); if (!p) return;
    let best = -1, bd = Infinity;
    this.s.decor.forEach((d, i) => { const r = Math.max(1.2, DECOR_BY_ID[d.t].r + 0.5), dd = Math.hypot(d.x - p.x, d.z - p.z); if (dd < r && dd < bd) { bd = dd; best = i; } });
    if (best < 0) return;
    if (this.decorEdit) this._decorEditEnd(true);
    const item = this.s.decor.splice(best, 1)[0];
    this.decorEdit = { item, idx: best }; this.decorSel = item.t; this.decorAt = { x: item.x, z: item.z }; this.decorRot = item.r || 0;
    this.decor.rebuild(this.s.decor); this.decor.showGhost(item.t); this.visitors.decorChanged(this.s.decor);
    for (const x of this.hud.el.dbar.children) x.classList.remove('on');
    this._decorButtons(); this.audio.play('tick'); haptic('tick'); this.hud.hint(t('h_move'), 2500);
  }
  /** Ends a move: restore puts the piece back where it was (never lost); otherwise it is placed at the ghost. */
  _decorEditEnd(restore) {
    const e = this.decorEdit; if (!e) return; this.decorEdit = null;
    if (restore) this.s.decor.splice(Math.min(e.idx, this.s.decor.length), 0, e.item);
    else { e.item.x = Math.round(this.decorAt.x * 10) / 10; e.item.z = Math.round(this.decorAt.z * 10) / 10; e.item.r = this.decorRot % (Math.PI * 2); this.s.decor.splice(Math.min(e.idx, this.s.decor.length), 0, e.item); }
    this.decorSel = null; this.decor.showGhost(null); this.decor.rebuild(this.s.decor); this.visitors.decorChanged(this.s.decor);
    if (this.mode === 'decor') this._decorButtons();
  }
  /** Sells the piece being moved back for its full price. */
  _decorRemove() {
    const e = this.decorEdit; if (!e) return; this.decorEdit = null;
    const u = this._decorUndo.indexOf(e.item); if (u >= 0) this._decorUndo.splice(u, 1);
    this._decorRefund(e.item); this.decorSel = null; this.decor.showGhost(null); this._decorButtons();
  }
  /** Removes the last piece placed this visit and gives back its full price. */
  _decorUndoLast() {
    while (this._decorUndo.length) {
      const item = this._decorUndo.pop(), i = this.s.decor.indexOf(item); if (i < 0) continue;
      this.s.decor.splice(i, 1); this._decorRefund(item); break;
    }
    this._decorButtons();
  }
  _decorRefund(item) {
    const price = DECOR_BY_ID[item.t].price, eco = this.s.eco; eco.cash += price; // 100% back; not counted as earnings
    this.decor.rebuild(this.s.decor); this.visitors.decorChanged(this.s.decor);
    const p = this._project(item.x, 1.2, item.z); this.hud.pop(p.on ? p.x : this._cw * 0.5, p.on ? p.y : this._ch * 0.42, '+' + fmtCash(price));
    this.audio.play('coin'); this.audio.play('chime'); haptic('success');
    this.hud.setCash(eco.cash); this.hud.setRating(rating(this.s.decor, this.s.eco)); this.hud.toast(t('t_refund', { n: fmtNum(price) }), true); this.save();
  }
  exitDecor() {
    if (this.mode !== 'decor') return;
    if (this.decorEdit) this._decorEditEnd(true); this._decorUndo = [];
    this.mode = 'walk'; this.input.drag = false; this.input.onDrag = null;
    this.decor.showGhost(null); this.hud.clearScope('bar'); this.hud.el.dbar.innerHTML = ''; this.hud.el.dbar.hidden = true; this.hud.subButtons(null); this.hud.hideCoach(); this.rig.show(this.toolFor(), true); this._refreshHUD();
  }
  _decorUpdate(dt, presses) {
    if (this.decorEdit) { // moving a placed piece: free, only the spot must be clear
      const d = DECOR_BY_ID[this.decorSel], ok = canPlace(this.decorAt.x, this.decorAt.z, d.r, this.s.decor, (tt) => DECOR_BY_ID[tt].r);
      this.decor.setGhost(this.decorAt.x, this.decorAt.z, this.decorRot, ok); this.hud.setActionHot(ok);
      if (presses > 0) {
        if (!ok) { this.hud.toast(t('t_nofree'), true); this.audio.play('error'); return; }
        this._decorEditEnd(false); this.audio.play('pop', 4); haptic('tap'); this.hud.toast(t('t_moved'), true); if (this.ftueStep === 11) this._ftueDone(11); this.save();
      }
      return;
    }
    const ok = !!this.decorSel && canPlace(this.decorAt.x, this.decorAt.z, DECOR_BY_ID[this.decorSel].r, this.s.decor, (tt) => DECOR_BY_ID[tt].r) && this.s.eco.cash >= DECOR_BY_ID[this.decorSel].price;
    if (this.decorSel) this.decor.setGhost(this.decorAt.x, this.decorAt.z, this.decorRot, ok);
    this.hud.setActionHot(ok);
    if (presses > 0 && this.decorSel) {
      const d = DECOR_BY_ID[this.decorSel];
      if (!canPlace(this.decorAt.x, this.decorAt.z, d.r, this.s.decor, (tt) => DECOR_BY_ID[tt].r)) { this.hud.toast(t('t_nofree'), true); this.audio.play('error'); return; }
      const r = buyDecor(this.s.eco, this.s.decor, d.id);
      if (!r.ok) { this.hud.toast(r.reason === 'full' ? t('t_full') : t('t_poor', { n: fmtNum(r.need) }) + ' · ' + t('t_earn'), true); this.audio.play('error'); return; }
      const item = { t: d.id, x: Math.round(this.decorAt.x * 10) / 10, z: Math.round(this.decorAt.z * 10) / 10, r: this.decorRot % (Math.PI * 2), c: null };
      this.s.decor.push(item); this._decorUndo.push(item); if (this._decorUndo.length === 1) this._decorButtons();
      this.decor.rebuild(this.s.decor); this.visitors.decorChanged(this.s.decor); this.audio.play('pop', 4); haptic('tap');
      for (let k = 0; k < 30; k++) this.fxA.emit(this.decorAt.x, 0.3, this.decorAt.z, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.8, 0.22, 1.2, 1, 0.5, 4, 1);
      this.hud.toast(t('t_bought', { n: t('d_' + d.id) }), true); this._task('decor', 1); this.hud.setRating(rating(this.s.decor, this.s.eco)); this._ftueDone(11); this._partyAdd(0.08); this._milestones(); this.save();
      this._coach('decor_pro', 'decor', 'c_decor_pro', 'cs_decor_pro', 7000);
    }
  }
  _groundAt(sx, sy) {
    const r = this.canvas.getBoundingClientRect(), x = ((sx - r.left) / r.width) * 2 - 1, y = -((sy - r.top) / r.height) * 2 + 1;
    this._ray.setFromCamera({ x, y }, this.camera); const o = this._ray.ray.origin, d = this._ray.ray.direction;
    if (d.y > -0.01) return null; const k = (0.09 - o.y) / d.y; return { x: o.x + d.x * k, z: o.z + d.z * k };
  }

  // ---------- photo mode
  enterPhoto() {
    if (this.mode !== 'walk') return;
    this.mode = 'photo'; this.photoDrone = true; this._droneK = 0; // starts on the drone: the whole park fits the Polaroid
    this.audio.play('tick'); this.rig.show('none', true);
    const bar = this.hud.el.pbar; this.hud.clearScope('bar'); bar.hidden = false;
    const mk = (icon, key, fn, cls) => { const b = document.createElement('button'); b.className = 'hb ' + (cls || ''); b.innerHTML = ico(icon) + `<span class="lbl">${t(key)}</span>`; bar.appendChild(b); this.hud.tap(b, fn); return b; };
    const draw = () => {
      this.hud.clearScope('bar'); bar.innerHTML = '';
      mk(this.photoDrone ? 'eye' : 'drone', this.photoDrone ? 'b_eye' : 'b_drone', () => { this.photoDrone = !this.photoDrone; this._droneK = 0; draw(); });
      mk(this.s.night ? 'day' : 'night', this.s.night ? 'b_day' : 'b_night', () => { this.toggleNight(); draw(); });
      mk('photo', 'b_snap', () => this.snap(), 'snap');
      mk('exit', 'b_exit', () => this.exitPhoto());
    };
    draw(); this._refreshHUD();
  }
  exitPhoto() { if (this.mode !== 'photo') return; this.mode = 'walk'; this.hud.clearScope('bar'); this.hud.el.pbar.innerHTML = ''; this.hud.el.pbar.hidden = true; this.hud.hideCoach(); this.rig.show(this.toolFor(), true); this._refreshHUD(); }
  snap() {
    const fl = this.root.querySelector('#flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); this.audio.play('shutter'); haptic('tap');
    this.render(0.016); cutUniforms().uCutCfg.value.x = 0; const photo = grab(this.renderer, this.scene, this.camera, 600, 900); // enough pixels for the 720x1080 share card
    const card = polaroid(photo, t('ph_caption'), rating(this.s.decor, this.s.eco));
    this.s.stats.photos++; this._task('photo', 1); if (this.ftueStep === 13) this._ftueDone(13); this.save();
    const el = document.createElement('div'); el.className = 'pol';
    el.innerHTML = `<div class="card"><img alt=""><div class="cap">${ico('ferris')} ${t('ph_caption')} · ★ ${rating(this.s.decor, this.s.eco).toFixed(1)}</div></div><div class="btns"><button class="big" id="pol-share">${ico('share')}<span class="lbl">${t('b_share')}</span></button><button class="big off" id="pol-close">${ico('close')}<span class="lbl">${t('b_close')}</span></button></div>`;
    el.querySelector('img').src = photo.toDataURL('image/jpeg', 0.88);
    this.root.querySelector('#ui').appendChild(el); this.polEl = el;
    const close = () => { el.remove(); this.polEl = null; this.hud.clearScope('pol'); };
    this.hud.clearScope('pol');
    this.hud.tap(el.querySelector('#pol-share'), () => { this._share(card); this.audio.play('chime'); }, 'pol');
    this.hud.tap(el.querySelector('#pol-close'), close, 'pol');
    this.hud.outside(el, { contains: (n) => !!(n.closest && n.closest('.card,.btns')) }, close);
  }

  /** lib.share with the 720x1080 card; a host that refuses the image gets one retry without it, never a silent fail. */
  _share(card) {
    if (typeof lib === 'undefined') return;
    const txt = t('ph_share_text'), base = { title: t('ph_share_title').slice(0, 48), description: txt.slice(0, 120), text: txt.slice(0, 140) };
    const noImg = () => { try { return Promise.resolve(lib.share?.(base)).catch((e) => console.warn('share failed', e)); } catch (e) { console.warn('share failed', e); return null; } };
    try { Promise.resolve(lib.share?.(Object.assign({ image: card }, base))).catch(noImg); } catch (e) { noImg(); }
  }

  // ---------- modals
  openShop() {
    this.audio.play('tick');
    const draw = (body) => {
      this.hud.clearScope('modal'); body.innerHTML = ''; const list = document.createElement('div'); list.className = 'list'; body.appendChild(list);
      let lead = this.ftueStep === 10; // tutorial: a pulsing gold ring on the first Buy the player can afford
      for (const id of UPGRADE_IDS) {
        const lv = this.s.eco.up[id], cost = upgradeCost(this.s.eco, id);
        const row = document.createElement('div'); row.className = 'row' + (cost === null ? ' done' : '');
        row.innerHTML = `<span class="ricon">${ico({ coaster: 'ride', stalls: 'shop', vip: 'star' }[id])}</span><div class="rinfo"><span class="rname">${t('up_' + id)} · ${t('lvl', { n: lv })}</span><span class="rsub">${t('up_' + id + '_d')}</span></div>`;
        const b = document.createElement('button'); b.className = 'rb' + (cost === null ? ' ok' : this.s.eco.cash < cost ? ' off' : '');
        if (lead && cost !== null && this.s.eco.cash >= cost) { b.classList.add('fhl'); lead = false; }
        b.innerHTML = cost === null ? `<span class="lbl">${t('b_max')}</span>` : `${ico('coin')}<span class="lbl num">${fmtCash(cost)}</span>`;
        row.appendChild(b); list.appendChild(row);
        this.hud.tap(b, () => {
          const ev0 = coasterEvo(this.s.eco), st0 = vipStar(this.s.eco), r = buyUpgrade(this.s.eco, id);
          if (!r.ok) { if (r.reason === 'cash') { this.hud.toast(t('t_poor', { n: fmtNum(r.need) }) + ' · ' + t('t_earn'), true); this.audio.play('error'); } return; }
          this.audio.play('fanfare'); haptic('success'); this._applyUpgrades(); this.hud.setCash(this.s.eco.cash); this.hud.setModalCash(this.s.eco.cash); this.hud.setRating(rating(this.s.decor, this.s.eco));
          const ev1 = coasterEvo(this.s.eco); if (ev1 > ev0) { this.hud.banner(t(ev1 >= 2 ? 't_coaster_gold' : 't_coaster_neon')); this.audio.play('sparkle'); } if (vipStar(this.s.eco) && !st0) { this.hud.banner(t('t_vip_star')); this.audio.play('sparkle'); }
          this.hud.toast(t('t_bought', { n: t('up_' + id) })); this.beat('upgrade', 0.8); this._ftueDone(10); this._milestones(); this.save(); draw(body);
        });
      }
      if (this.ftueStep === 10 && UPGRADE_IDS.every((id) => { const c = upgradeCost(this.s.eco, id); return c === null || c > this.s.eco.cash; })) this._ftueDone(10); // maxed or cannot afford right now: never soft-lock guide
    };
    this.hud.modal('shop_title', draw, null, { cash: this.s.eco.cash });
  }
  openRide() {
    this.audio.play('tick');
    this.hud.modal('b_ride', (body) => {
      const g = document.createElement('div'); g.className = 'grid2 ridegrid'; body.appendChild(g);
      const mk = (icon, key, fn) => { const b = document.createElement('button'); b.className = 'big' + (this.ftueStep === 14 ? ' fhl' : ''); b.innerHTML = ico(icon) + `<span class="lbl">${t(key)}</span>`; g.appendChild(b); this.hud.tap(b, () => { this.hud.closeModal(); if (this.ftueStep === 14) this._ftueDone(14); fn(); }); };
      mk('ride', 'b_coaster', () => { this.player.x = GATE.x - 0.4; this.player.z = GATE.z + 0.6; this.boardCoaster(); });
      mk('ferris', 'b_ferris', () => { this.player.x = DOCK.x; this.player.z = DOCK.z + 0.4; this.boardFerris(); });
    });
  }
  openVault() {
    this.audio.play('tick'); ensureTasks(this.s.retention, Date.now());
    if (this.ftueStep === 15 && !vaultStatus(this.s.retention, Date.now()).ready) this._ftueDone(15); // already claimed today: nothing to press
    const draw = (body) => {
      this.hud.clearScope('modal'); body.innerHTML = ''; const R = this.s.retention, now = Date.now(), vs = vaultStatus(R, now);
      const shown = streakShown(R, now), keep = shown > 0;
      const chest = document.createElement('div'); chest.className = 'chest' + (vs.ready ? ' ready' : ''); chest.innerHTML = ico(vs.ready ? 'gift' : 'lock'); body.appendChild(chest);
      const dots = document.createElement('div'); dots.className = 'dots'; for (let i = 1; i <= 7; i++) { const d = document.createElement('i'); d.className = i <= shown ? 'on' : ''; d.textContent = i; dots.appendChild(d); } body.appendChild(dots);
      const tx = document.createElement('div'); tx.className = 'mtxt';
      tx.textContent = vs.ready ? t('vault_ready') + ' ' + t('vault_reward', { n: fmtNum(STREAK_CASH[keep ? R.streak % 7 : 0]) }) : t('vault_wait', { t: (() => { const z = Math.ceil(vs.wait / 1000), h = Math.floor(z / 3600), m = Math.floor(z / 60) % 60, sc = z % 60, p = (n) => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(sc)}` : `${m}:${p(sc)}`; })() });
      body.appendChild(tx);
      const b = document.createElement('button'); b.className = 'big' + (this.ftueStep === 15 ? ' fhl' : ''); b.innerHTML = ico('gift') + `<span class="lbl">${t('b_claim')}</span>`; if (vs.ready) body.appendChild(b); // claimed: only the countdown shows
      this.hud.tap(b, () => {
        const res = claimVault(this.s.retention, Date.now()); if (!res) { this.audio.play('error'); return; }
        this.s.eco.cash += res.cash; this.hud.setCash(this.s.eco.cash); chest.innerHTML = ico('coin'); chest.classList.add('open'); this.audio.play('fanfare'); haptic('success'); this.beat('vault', 1.0); this._ftueDone(15);
        const c = this._eye(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; this.fxA.emit(c.x + this._f.x * 2, c.y, c.z + this._f.z * 2, Math.cos(a) * 3, 3 + Math.random() * 2, Math.sin(a) * 3, 1.2, 0.25, 1.4, 1.1, 0.3, 8, 0.4); }
        this.hud.toast(t('t_rush')); if (res.gold) { this.hud.toast(t('vault_gold'), true); this._palette(); }
        this.save(true); this.later(700, () => this.hud.modalOpen && body.isConnected && draw(body));
      });
      const h = document.createElement('div'); h.className = 'mtitle'; h.style.fontSize = 'calc(var(--u)*15)'; h.textContent = t('tasks_title'); body.appendChild(h);
      const list = document.createElement('div'); list.className = 'list'; body.appendChild(list);
      R.tasks.forEach((tk, i) => {
        const done = R.tasksDone.includes(i), row = document.createElement('div'); row.className = 'row' + (done ? ' done' : '');
        row.innerHTML = `<div class="rinfo"><span class="rname">${t(tk.key, { n: tk.n })}</span><span class="rsub num">${Math.min(tk.n, Math.floor(tk.prog || 0))}/${tk.n} · +$${tk.cash}</span></div><span class="rstat${done ? ' ok' : ''}">${done ? ico('done') + t('task_done') : `<i style="--p:${Math.round(100 * Math.min(1, (tk.prog || 0) / tk.n))}%"></i>`}</span>`;
        list.appendChild(row);
      });
    };
    this.hud.modal('vault_title', draw);
  }
  openMenu() {
    this.audio.play('tick');
    const fromGuide = this.ftueStep === 16;
    if (fromGuide) this._ftueDone(16);
    this.hud.modal('menu_title', (body) => {
      const g = document.createElement('div'); g.className = 'grid2'; body.appendChild(g);
      const mk = (icon, key, fn) => { const b = document.createElement('button'); b.className = 'lang'; b.style.display = 'flex'; b.style.alignItems = 'center'; b.style.justifyContent = 'center'; b.style.gap = 'calc(var(--u)*6)'; b.innerHTML = ico(icon) + `<span class="lbl">${t(key)}</span>`; g.appendChild(b); this.hud.tap(b, fn); return b; };
      mk(this.s.mute ? 'mute' : 'sound', this.s.mute ? 'b_mute' : 'b_sound', () => { this.s.mute = !this.s.mute; this.audio.setMuted(this.s.mute); this.save(); this.openMenu(); });
      mk('map', 'b_map', () => this.openMap()).classList.toggle('fhl', fromGuide);
      if (this.prog.stage === 'done' || this.run) { const rk = mk('rank', 'b_rank', () => this.openRank()); rk.classList.toggle('badge', this._srCall()); if (fromGuide) rk.classList.add('fhl'); }
      if (this.prog.stage === 'done') mk('tasks', 'b_tasks', () => this.openVault());
      if (!this.run) mk('hint', 'b_guide', () => { this.hud.closeModal(); this._replayGuide(); });
      if (this.run) mk('exit', 'b_quit', () => { this.hud.closeModal(); this._endRun(true); });
      // reset: the first tap arms it for 3 s (the label asks again), the second wipes the save and restarts here
      const rb = mk('reset', 'b_reset', () => {
        if (!rb.dataset.armed) { rb.dataset.armed = '1'; rb.classList.add('warn'); rb.querySelector('.lbl').textContent = t('b_reset_confirm'); this.audio.play('error'); haptic('warning'); clearTimeout(this._resetArm); this._resetArm = setTimeout(() => { if (rb.isConnected) { delete rb.dataset.armed; rb.classList.remove('warn'); rb.querySelector('.lbl').textContent = t('b_reset'); } }, 3000); return; }
        clearTimeout(this._resetArm); this.resetProgress();
      });
      const h = document.createElement('div'); h.className = 'mtitle'; h.style.fontSize = 'calc(var(--u)*15)'; h.textContent = t('b_lang'); body.appendChild(h);
      const lg = document.createElement('div'); lg.className = 'grid2'; body.appendChild(lg);
      for (const l of LANGS) {
        const b = document.createElement('button'); b.className = 'lang' + (l === getLang() ? ' on' : ''); b.innerHTML = `<span class="lbl">${LANG_NAME[l]}</span>`; b.lang = l; lg.appendChild(b);
        this.hud.tap(b, () => { setLang(l); this.s.lang = l; this._langApply(); this.save(); this.openMenu(); });
      }
    });
  }
  /** Wipes the host save and starts the game again in place, back to the tutorial (the sandbox blocks a page reload). */
  resetProgress() {
    if (this.resetting) return; this.resetting = true; this.gen++;
    this.stopRumble(); this.hud.closeModal(); clearTimeout(this.saveT);
    const fresh = defaultSave();
    this.writeChain.then(async () => {
      try { if (typeof lib !== 'undefined' && lib.deleteUserGameState) await lib.deleteUserGameState(); } catch (e) { /* guest */ }
      try { if (typeof lib !== 'undefined' && lib.saveUserGameState) await lib.saveUserGameState(fresh); } catch (e) { /* guest */ }
    }).then(() => { if (window.run) window.run('play'); });
  }
  openMap() {
    this.audio.play('tick');
    this.hud.modal('map_title', (body) => {
      for (const p of PARKS) {
        const d = document.createElement('div'); d.className = 'park p' + p.id;
        d.innerHTML = `<b>${ico(p.id === 1 ? 'ferris' : 'snow')} ${t(p.key)}</b><span>${p.locked ? t('park_soon') : t('park_active')}</span>`;
        body.appendChild(d);
      }
    });
  }
  openRank() {
    this.audio.play('tick');
    this.hud.modal('lb_title', (body) => {
      const info = document.createElement('div'); info.className = 'mtxt'; info.textContent = t('lb_info'); body.appendChild(info);
      const sr = this.s.speedrun, best = sr.weekKey === weekKey(Date.now()) && sr.bestSec > 0 ? sr.bestSec : 0;
      const me = document.createElement('div'); me.className = 'row lb me'; me.innerHTML = `<div class="rinfo"><span class="rname">${best ? t('lb_best', { t: fmtTime(best) }) : t('lb_none')}</span></div>`; body.appendChild(me);
      const list = document.createElement('div'); list.className = 'list'; body.appendChild(list);
      const b = document.createElement('button'); b.className = 'big'; b.innerHTML = ico('run') + `<span class="lbl">${t('b_start')}</span>`; body.appendChild(b);
      this.hud.tap(b, () => { this.hud.closeModal(); this.startRun(); });
      try {
        if (typeof lib !== 'undefined' && lib.getTopNEntriesFromLeaderboard) Promise.resolve(lib.getTopNEntriesFromLeaderboard(5)).then((res) => {
          const rows = Array.isArray(res) ? res : (res && (res.entries || (res.data && res.data.entries))) || [];
          if (!rows.length) { list.innerHTML = `<div class="mtxt">${t('lb_empty')}</div>`; return; }
          rows.slice(0, 5).forEach((e, i) => { const sec = decodeSpeedrunScore(e.score); const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<div class="rinfo"><span class="rname num">#${e.rank || i + 1} ${String(e.username || '').slice(0, 16).replace(/[<>&]/g, '')}</span></div><span class="rname num">${sec ? fmtTime(sec) : '-'}</span>`; list.appendChild(r); });
        }).catch(() => { list.innerHTML = `<div class="mtxt">${t('lb_empty')}</div>`; });
      } catch (e) { /* leaderboard unavailable */ }
    });
  }

  // ---------- weekly speedrun (a fresh park; the saved park is never touched)
  startRun() {
    if (this.mode !== 'walk' || this.run) return;
    if (this.events) { this.events.end(); this.hud.setEventGoal(null); }
    this.hud.hideCoach();
    this.flush(); this.gen++;
    this.run = { timer: new SpeedrunTimer(), keep: this.prog.stage, paint: JSON.parse(JSON.stringify(this.s.paint || null)) };
    this.prog = new Progression('clear'); this.s.night = this.s.night; this.nightTarget = 0;
    this.applyStage(true); this._toPlayerStart(); this.visitors.clear();
    this.run.timer.start(); this.hud.toast(t('b_run')); this.audio.play('horn'); this._refreshHUD(true);
  }
  _runDone(sec) {
    const r = recordRun(this.s.speedrun, sec, Date.now());
    this.hud.toast(t('sr_done', { t: fmtTime(sec) })); if (r.isNew) { const g = this.gen; setTimeout(() => { if (!this.destroyed && this.gen <= g + 2) this.hud.toast(t('t_newbest'), true); }, 1200); } // survives the run's own end
    const score = encodeSpeedrunScore(sec);
    try { if (score > 0 && typeof lib !== 'undefined' && lib.addPlayerScoreToLeaderboard) Promise.resolve(lib.addPlayerScoreToLeaderboard(score)).catch(() => {}); } catch (e) { /* guest */ }
  }
  _endRun() {
    if (!this.run) return; this.gen++; this.stopRumble(); const keep = this.run.keep; this.s.paint = this.run.paint; this.run = null; // the run's paint never reaches the saved park
    for (const k of ['wash', 'weld', 'paint']) this.audio.loop(k, false);
    const rg = this.rig; rg.hideStream(); rg.setSuction(null); rg.setArc(null); rg.jet.visible = rg.cone.visible = false; rg.light.intensity = 0; this.input.clearAll(); this.prevSpray = null;
    this.prog = new Progression(keep); this.cascadeT = -1; this.audio.loop('hum', false);
    this.applyStage(true); this._toPlayerStart(); this.save(true);
  }

  /** Replays the interactive guide from the current phase (restoration or full tycoon tour) + resets smart feature coaches. */
  _replayGuide() {
    const first = { clear: 0, wash: 3, repair: 4, paint: 5, power: 6, testride: 7, open: 8, done: 9 }[this.prog.stage] ?? 0;
    this.s.ftue = first; this.s.tips = []; this._ftSpot = null; this._paintPicked = false;
    this.hud.toast(t('t_guide_on'), true); this.audio.play('chime'); haptic('tap'); this.save();
  }
  /** Shows a one-time contextual feature coach pill (persisted in s.tips, non-blocking). */
  _coach(id, icon, titleKey, subKey, ms = 6200) {
    if (this.edit || this.run || this.hud.modalOpen || this.polEl || (this.s.ftue || 0) >= 99) return false;
    if (!this.s.tips) this.s.tips = [];
    if (this.s.tips.includes(id)) return false;
    this.s.tips.push(id); this.save();
    this.hud.coach(icon, t(titleKey), t(subKey), ms);
    return true;
  }

  // ---------- tutorial spotlight (16 end-to-end interactive steps, educational sub-tips, skippable, replayable)
  _ftue() {
    // 16 steps: walk, look, GRAB, SPRAY, WELD, PAINT(color+spray), POWER, BOARD+CHEER, CUT, Shop, Decor(pick+place), Night, Photo(snap), Ride, Vault, Menu
    if (this.edit || this.run || this.s.ftue >= FTUE_N) {
      if (this.ftueStep || (this.hud.el.ftue && !this.hud.el.ftue.hidden)) { this.ftueStep = 0; this._ftSpot = null; this.hud.ftue(null); }
      return;
    }
    const st = this.prog.stage, w = this._cw, h = this._ch, I = this.input, f = this.s.ftue;
    const first = { clear: 1, wash: 4, repair: 5, paint: 6, power: 7, testride: 8, open: 9, done: 10 }[st] || 10;
    if (f < first - 1) this.s.ftue = first - 1; // a stage already past: its steps are done
    const last = { clear: 3, wash: 4, repair: 5, paint: 6, power: 7, testride: 8, open: 9, done: FTUE_N }[st] || 0;
    let step = this.s.ftue + 1; if (step > last) step = 0;
    if (step === 1 && (I.moved > 25 || this.walkT > 0.5)) { this._ftueDone(1); return; }
    if (step === 2 && I.looked > 90) { this._ftueDone(2); return; }
    if (step === 3 && this.prog.cleared > 0) { this._ftueDone(3); return; }
    if (step === 4 && this.prog.wash > 0.04) { this._ftueDone(4); return; }
    if (step === 5 && this.prog.repaired > 0) { this._ftueDone(5); return; }
    if (step === 6 && this.prog.paint > 0.04) { this._ftueDone(6); return; }
    this.ftueStep = step;
    const decorStep = step === 11 && this.mode === 'decor';
    const photoStep = step === 13 && this.mode === 'photo';
    const rideStep = step === 8 && this.mode === 'rideC';
    if (!step || this.hud.modalOpen || this.polEl || (this.mode !== 'walk' && !decorStep && !photoStep && !rideStep)) { this._ftSpot = null; this.hud.ftue(null); return; }
    const E = this.hud.el, rtl = isRTL(), u = this._u || 1.1;
    // far from the tower / gate / arch: the ring rides the target on screen (or the edge arrow), the card stays up
    const far = step >= 7 && step <= 9 && !rideStep && E.abtn.hidden;
    const paintCol = step === 6 && !this._paintPicked && !E.pal.hidden;
    const sub = decorStep ? (this.decorSel ? 'place' : 'pick') : photoStep ? 'snap' : rideStep ? 'cheer' : paintCol ? 'col' : far ? 'far' : '';
    // layout reads force a reflow: reuse the spot for 1 s (or 50 ms when tracking a moving world target)
    const now = performance.now(), C = this._ftSpot;
    if (C && C.step === step && C.sub === sub && C.w === w && C.h === h && now - C.at < (far ? 50 : 1000)) return;
    const rr = this.rootRc || this.root.getBoundingClientRect(), at = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); if (!r.width || el.closest('[hidden]')) return null; return [r.left - rr.left + r.width / 2, r.top - rr.top + r.height / 2, Math.max(r.width, r.height) * 0.62]; };
    let spot, key = ['', 'ftue_move', 'ftue_look', 'ftue_act', 'ftue_hold', 'ftue_weld', 'ftue_paint', 'ftue_power', 'ftue_board', 'ftue_cut', 'ftue_shop', 'ftue_decor', 'ftue_night', 'ftue_photo', 'ftue_ride', 'ftue_vault', 'ftue_menu'][step];
    let subKey = ['', 'fs_move', 'fs_look', 'fs_grab', 'fs_wash', 'fs_weld', 'fs_paint', 'fs_power', 'fs_board', 'fs_cut', 'fs_shop', 'fs_decor', 'fs_night', 'fs_photo', 'fs_ride', 'fs_vault', 'fs_menu'][step];
    let glyph = step === 1 ? 'drag' : step === 2 ? 'swipe' : [3, 4, 6].includes(step) ? 'hold-drag' : step === 5 ? 'hold' : far ? '' : 'tap';
    let icon = ['', 'map', 'eye', 'grab', 'spray', 'weld', 'paint', 'power', 'board', 'cut', 'shop', 'decor', 'night', 'photo', 'ride', 'vault', 'menu'][step];
    let topCard = decorStep || photoStep || rideStep;
    if (step === 1) {
      const cardTop = h - (12 + 96 + 24) * u - 60 * u;
      spot = [w * (rtl ? 0.76 : 0.24), Math.max(140 * u, Math.min(h * 0.72, cardTop - 70 * 0.8 - 16)), 70];
    } else if (step === 2) {
      spot = [w * (rtl ? 0.3 : 0.7), h * 0.5, 80];
    } else if (paintCol) {
      const sws = E.pal.querySelectorAll('.sw'), sw = sws[1] || sws[0];
      spot = at(sw); key = 'ftue_paint_col'; subKey = 'fs_paint_col'; glyph = 'tap';
    } else if (rideStep) {
      spot = at(E.abtn); key = 'ftue_ride_cheer'; subKey = 'fs_ride_cheer'; glyph = 'tap'; icon = 'cheer';
    } else if (far) {
      const tg = [TOWER, GATE, ARCH][step - 7], p = this._project(tg.x, tg.y + 0.6, tg.z);
      if (p.on && p.x > 24 * u && p.x < w - 24 * u && p.y > 130 * u && p.y < h - 160 * u) spot = [p.x, p.y, 46];
      else if (this._edgeXY) spot = [this._edgeXY[0], this._edgeXY[1], 34];
      key = ['ftue_power_go', 'ftue_board_go', 'ftue_cut_go'][step - 7];
      subKey = ['fs_power_go', 'fs_board_go', 'fs_cut_go'][step - 7];
    } else if (decorStep) {
      if (this.decorSel) { spot = at(E.abtn); key = 'ftue_place'; subKey = 'fs_place'; glyph = 'tap'; icon = 'place'; }
      else {
        const cards = [...E.dbar.children], c = cards.find((x) => DECOR_BY_ID[x.dataset.id] && DECOR_BY_ID[x.dataset.id].price <= this.s.eco.cash) || cards[0];
        if (c && (c.offsetLeft < E.dbar.scrollLeft || c.offsetLeft + c.offsetWidth > E.dbar.scrollLeft + E.dbar.clientWidth)) E.dbar.scrollLeft = Math.max(0, c.offsetLeft - Math.round(10 * u));
        spot = at(c); key = 'ftue_pick'; subKey = 'fs_pick'; glyph = 'tap';
      }
    } else if (photoStep) {
      const sn = E.pbar.querySelector('.snap') || E.pbar.children[2];
      spot = at(sn); key = 'ftue_snap'; subKey = 'fs_snap'; glyph = 'tap'; icon = 'photo';
    } else if (step >= 10) {
      if (step >= 12 && step <= 15) this.hud.setDrawer(true);
      else if (step === 16 && this.hud.drawerOpen) this.hud.setDrawer(false);
      const el = [E.shop, E.decor, E.night, E.photo, E.ride, E.vault, E.menu][step - 10];
      spot = at(el);
    } else {
      spot = at(E.abtn);
    }
    if (!spot) { this._ftSpot = null; this.hud.ftue(null); return; }
    if (topCard) { this.hud.hideHint(); this.hud.hideCoach(); }
    E.ftue.classList.remove('sidecard'); E.ftue.classList.toggle('topcard', topCard);
    this._ftSpot = { step, sub, w, h, at: now };
    const reward = step > (this.s.ftuePaid || 0) ? (step === FTUE_N ? 50 : FTUE_CASH) : 0;
    this.hud.ftue(step, spot[0], spot[1], spot[2], t(key), step, FTUE_N, () => { this.s.ftue = 99; this.ftueStep = 0; this._ftSpot = null; this.hud.ftue(null); this.hud.hideCoach(); this.save(true); }, glyph, icon, reward, subKey ? t(subKey) : '');
  }
  /** A tutorial step done by the real action: a check and a short cheer in the ring, a chime, and at the end a grand celebration. */
  _ftueDone(n) {
    if (this.s.ftue >= n) return;
    const shown = this.ftueStep === n && !this.hud.el.ftue.hidden;
    this.s.ftue = n; this.ftueStep = 0; this._ftSpot = null; this.hud.ftue(null);
    const fresh = n > (this.s.ftuePaid || 0), pay = fresh ? (n === FTUE_N ? 50 : FTUE_CASH) : 0;
    if (fresh) this.s.ftuePaid = Math.max(this.s.ftuePaid || 0, n);
    if (pay > 0) { this.s.eco.cash += pay; this.hud.setCash(this.s.eco.cash); }
    this.save(n >= FTUE_N);
    const fx = this.hud._fx ?? this._cw / 2, fy = this.hud._fy ?? this._ch / 2;
    if (pay > 0) this.hud.pop(fx, fy, '+$' + pay);
    if (shown) { this.hud.ftueCelebrate(t('ftue_ok')); this.audio.play('chime'); if (pay > 0) this.audio.play('coin'); haptic('success'); } else if (pay > 0) { this.audio.play('coin'); haptic('tap'); }
    if (n === FTUE_N) this._ftueGradPending = pay > 0 ? 'ftue_grad' : 'ftue_fin';
  }
  _ftueAdvanceToHold() { if (this.s.ftue < 3) this.s.ftue = 3; }

  // ---------- cinematic beats (priority + cooldown, never block input)
  beat(name, dur, focus) {
    const pr = { first: 1, repair: 1, task: 1, upgrade: 1, vault: 2, drop: 2, night: 2, party: 2, milestone: 3, stage: 3, ribbon: 4, power: 4 }[name] || 1;
    if (this.beatCd > 0 && pr < 3) return;
    this.beatCd = pr >= 3 ? 1.0 : 2.5; this.beatT = dur; this.fovKick = pr >= 3 ? 6 : 3; this.slowT = pr >= 3 ? 0.22 : 0.12;
    this.root.querySelector('#cine').classList.add('on');
  }

  // ---------- render
  render(dt) {
    const T = THREE, cam = this.camera, P = this.player;
    // shadows refresh only on high tier when enabled
    this._sf = (this._sf || 0) + 1;
    this.renderer.shadowMap.needsUpdate = this.renderer.shadowMap.enabled && this.ar.shadowEvery > 0 && (this._sf % this.ar.shadowEvery === 1);
    // world systems (shared by play and edit)
    this.world.setAmbience(this.revive, this.night);
    this.renderer.toneMappingExposure = (this.world.exposure || 1) * (1 + this.lights.flash * 0.12);
    this.world.update(dt, this.time);
    this.ferris.update(dt, this.time); this.carousel.update(dt, this.time);
    // background life (flags, gulls, motes, stall details) alternates at 30 Hz on all tiers: smooth visually, halves per-frame upload cost
    const odd = (this._sf & 1) === 1; this._bgDt = (this._bgDt || 0) + dt; this._bgDt2 = (this._bgDt2 || 0) + dt;
    if (odd) { this.stalls.update(this._bgDt, this.time); this._bgDt = 0; }
    else { this.ambient.setMood(this.revive, this.night); this.ambient.update(this._bgDt2, this.time, cam.position); this._bgDt2 = 0; }
    this.lights.night = this.night; this.post.setNight(this.night); this.decor.update(dt, this.time);
    if (this.beatT > 0) { this.beatT -= dt; if (this.beatT <= 0) this.root.querySelector('#cine').classList.remove('on'); }
    this.beatCd = Math.max(0, this.beatCd - dt);
    // camera
    let fov = this.baseFov || 70;
    if (this.edit) { /* set in _editUpdate */ }
    else if (this.mode === 'rideC') {
      const sim = this.coaster.sim; this.coaster.seatMatrix(0, 0, this._m);
      this._m.decompose(cam.position, this._q, this._v2);
      cam.position.add(this._v2.set(0, 0.95, 0.1).applyQuaternion(this._q));
      const dyaw = Math.max(-1.85, Math.min(1.85, wrapAngle(P.yaw - (this.rideYaw0 ?? (this.rideYaw0 = P.yaw)))));
      const qq = this._qq || (this._qq = new T.Quaternion());
      qq.setFromEuler(this._e.set(Math.max(-0.75, Math.min(0.85, P.pitch)), dyaw, 0, 'YXZ'));
      cam.quaternion.copy(this._q).multiply(qq);
      fov = (this.baseFov || 70) + Math.min(20, Math.max(0, sim.v - 4) * 2.0);
    } else if (this.mode === 'rideF') {
      // open-air panoramic balcony on the player's gondola (clear of roof, posts & front steel rim), swaying gently with the ride
      this.ferris.cabinMatrix(this.ride.cabin, this._m); cam.position.set(0, -1.28, 0.92).applyMatrix4(this._m);
      this._e.set(P.pitch, P.yaw, 0, 'YXZ'); cam.quaternion.setFromEuler(this._e);
    } else if (this.mode === 'decor') {
      this.camBlend = Math.min(1, this.camBlend + dt / 0.45); const k = ease(this.camBlend);
      const dy = wrapAngle(this.decorYawTarget - this.decorYaw);
      this.decorYaw = wrapAngle(this.decorYaw + dy * Math.min(1, dt * 8));
      // 3/4 diagonal diorama POV: shows full 3D depth, rides and golden sunset; blocking landmarks auto-cutaway transparently
      const dist = 9.4, ty = 6.6;
      const tx = this.decorAt.x + Math.sin(this.decorYaw) * dist, tz = this.decorAt.z + Math.cos(this.decorYaw) * dist;
      const F = this._decorFrom || { x: P.x, y: EYE, z: P.z, yaw: P.yaw, pitch: P.pitch };
      cam.position.set(F.x + (tx - F.x) * k, F.y + (ty - F.y) * k, F.z + (tz - F.z) * k);
      const cyaw = wrapAngle(F.yaw + wrapAngle(this.decorYaw - F.yaw) * k);
      this._e.set(F.pitch + (-0.70 - F.pitch) * k, cyaw, 0, 'YXZ'); cam.quaternion.setFromEuler(this._e);
    } else if (this.mode === 'photo' && this.photoDrone) {
      // aerial orbit around the deck centre along the hero's heading: the whole park, never the arch sign up close
      this._droneK = Math.min(1, (this._droneK || 0) + dt / 0.6); const k = ease(this._droneK), D = this.cfg.photo || DEFAULT_CFG.photo;
      const tx = Math.sin(P.yaw) * D.droneRadius, tz = 0.75 + Math.cos(P.yaw) * D.droneRadius;
      cam.position.set(P.x + (tx - P.x) * k, EYE + (D.droneHeight - EYE) * k, P.z + (tz - P.z) * k);
      this._v3 = this._v3 || new THREE.Vector3(); this._v3.set((P.x - Math.sin(P.yaw) * 8) * (1 - k), D.droneLook * k + EYE * (1 - k), 0.75 * k + (P.z - Math.cos(P.yaw) * 8) * (1 - k));
      cam.lookAt(this._v3);
    } else {
      if (this.mode !== 'rideC') this.rideYaw0 = undefined;
      const sp = Math.min(1, Math.hypot(this._mvx || 0, this._mvy || 0));
      const bob = sp > 0.05 ? Math.sin(this.time * 7.2) * 0.024 * sp : 0;
      cam.position.set(P.x, EYE + bob, P.z); this._e.set(P.pitch, P.yaw, 0, 'YXZ'); cam.quaternion.setFromEuler(this._e);
    }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.6); const s = this.shake * this.shake * 0.12; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; }
    this.fovKick = Math.max(0, this.fovKick - dt * 10);
    const f = fov + this.fovKick; if (Math.abs(cam.fov - f) > 0.05) { cam.fov += (f - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();
    const cu = cutUniforms();
    cu.uCutCam.value.copy(cam.position);
    if (this.mode === 'decor') {
      cu.uCutFocus.value.set(this.decorAt.x, 0.9, this.decorAt.z);
      cu.uCutCfg.value.set(1.0, 2.8, 2.3, 0.28); // flexible auto-transparent sightline & lens clearance
    } else if (this.mode === 'walk' && !this.edit && this.tier !== 'low') { // low tier: no near-lens discard while walking (mobile early-Z)
      cu.uCutFocus.value.copy(cam.position);
      cu.uCutCfg.value.set(0.95, 0.0, 0.68, 0.30); // soft near-lens cutaway if backing into an arch, post or stall
    } else {
      cu.uCutCfg.value.set(0.0, 0.0, 0.0, 0.28);
    }
    if (this.rig && !this.edit) { this.rig.lateUpdate(); this._emitToolFx(dt); } // nozzle effects follow this frame's camera, never last frame's
    this.fxA.update(dt); this.fxN.update(dt); // updated after _emitToolFx so new nozzle mist and weld sparks draw on this frame
    // guidance before props.update so the bouncing chevron, floor breadcrumbs and sky pillar stay on this frame
    if (!this.edit) this._guide();
    this.props.update(dt, this.time, cam, this.edit ? null : this.rig.tip(this._tipV || (this._tipV = new T.Vector3()))); // debris flies into the live nozzle
    this.post.render();
  }
  _guide() {
    const way = this.mode === 'walk' && !this.hud.modalOpen && !this.polEl, g = way ? this.goalP : null, P = this.player;
    this.props.mark(g ? this._goalV.set(g.x, g.y ?? 0.5, g.z) : null, this.goalGround);
    // floor breadcrumbs from the hero (far goals only), a sky pillar over the power / ride / arch goals and far repairs
    const st = this.prog.stage, d = g ? Math.hypot(g.x - P.x, g.z - P.z) : 0;
    this.props.setTrail(P.x, P.z, g);
    this.props.setPillar(g && (st === 'power' || st === 'testride' || st === 'open' || ((st === 'repair' || st === 'paint') && d > 9)) ? g : null);
    this._edgeXY = null;
    if (!g) { this.hud.edge(null); this.hud.dist(null); return; }
    const p = this._project(g.x, (g.y ?? 0.5) + 0.9, g.z), w = this._cw, h = this._ch;
    // layout boxes are read on resize and when the palette shows or hides, never per frame (no forced reflow)
    const pal = this.hud.el.pal; if (this._palRect === null || this._palRect === undefined) this._palRect = !pal.hidden && pal.offsetParent ? pal.getBoundingClientRect() : false;
    const pr = this._palRect || null, rr0 = pr ? this.rootRc : null;
    const u = this._u || 1.1, m = Math.round(28 * u), top = Math.round(134 * u), bottom = Math.max(top + 40, h - Math.round(160 * u)), ml = pr ? (isRTL() ? m : pr.right - rr0.left + 28) : m, mr = pr && isRTL() ? w - (pr.left - rr0.left) + 28 : m; // scaled to --u: clear of row2, palette, stick, tutorial card and action button
    if (p.on && p.x > m && p.x < w - m && p.y > top && p.y < bottom) { this.hud.edge(null); this.hud.dist(null); return; }
    let dx = p.x - w / 2, dy = p.y - h / 2; if (p.behind) { dx = -dx; dy = -dy; if (Math.abs(dx) < 1) dx = 1; }
    const cx = (ml + w - mr) / 2, a = Math.atan2(dy, dx), sx = ((w - mr - ml) / 2) / Math.max(1e-3, Math.abs(Math.cos(a))), sy = ((bottom - top) / 2) / Math.max(1e-3, Math.abs(Math.sin(a)));
    const k = Math.min(sx, sy), ex = cx + Math.cos(a) * k, ey = (top + bottom) / 2 + Math.sin(a) * k;
    this.hud.edge(ex, ey, a); this._edgeXY = [ex, ey];
    // distance pill under the arrow: brighter while the hero turns toward the goal
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), facing = d > 0.01 && ((g.x - P.x) * fx + (g.z - P.z) * fz) / d > 0.82;
    this.hud.dist(ex, ey, Math.max(1, Math.round(d)) + 'm', facing);
  }
  /** World -> screen pixels inside the game root. */
  _project(x, y, z) {
    const v = this._v2.set(x, y, z).project(this.camera), w = this._cw, h = this._ch;
    const behind = v.z > 1; return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, on: !behind && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1, behind };
  }

  // ---------- HUD state
  _refreshHUD(full) {
    const H = this.hud, st = this.prog.stage, done = st === 'done' && !this.run;
    const g = this.mode === 'rideC' ? { key: 'g_ride', p: null } : this.mode === 'rideF' ? { key: 'g_ferris', p: null } : this.prog.goal();
    const frac = this.mode === 'rideC' || this.mode === 'rideF' ? -1 : st === 'clear' ? this.prog.cleared / 10 : st === 'wash' ? Math.min(1, this.prog.wash / AUTO_FINISH) : st === 'repair' ? this.prog.repaired / 8 : st === 'paint' ? Math.min(1, this.prog.paint / AUTO_FINISH) : -1;
    const ride = this.mode === 'rideC' || this.mode === 'rideF';
    // reward beats at 25/50/75% of a restoration stage (a stage entered or a save reloaded mid-way never fires the past ones)
    if (frac >= 0 && !this.run) {
      const m = frac >= 0.75 ? 3 : frac >= 0.5 ? 2 : frac >= 0.25 ? 1 : 0;
      if (this.mileSt !== st) { this.mileSt = st; this.mile = m; }
      else if (m > this.mile && frac < 1) { this.mile = m; H.toast(t('m_' + [0, 25, 50, 75][m]), true); this.audio.play('chime'); haptic('tap'); }
    }
    H.setGoal(this.run && st !== 'done' ? t(g.key, g.p) : t(g.key, g.p), frac);
    H.setRight(this.run ? 'timer' : 'cash'); H.setRow2(done); H.setRideTop(ride); // Tycoon uses the single-row top bar
    H.showRow2(!done && this.mode === 'walk'); H.showSide(done && this.mode === 'walk');
    H.ui.classList.toggle('decoron', this.mode === 'decor');
    H.showPalette(st === 'paint' && this.mode === 'walk');
    H.el.top.hidden = this.mode === 'photo';
    if (this.mode === 'photo') { H.setAction(null, null, false); H.setXH(false); H.el.rush.hidden = true; }
    H.setCash(this.s.eco.cash); if (done) { H.setRating(rating(this.s.decor, this.s.eco)); H.setNightBtn(this.s.night); }
    if (ride) H.setXH(false);
    if (this.events && this.events.kind && done && this.mode === 'walk') this._evHud();
    if (full) H.refresh();
  }
  _langApply() {
    const ui = this.root.querySelector('#ui'); ui.dir = isRTL() ? 'rtl' : 'ltr'; if (this.input) this.input.stickRight = isRTL(); document.documentElement.lang = getLang();
    this.hud.refresh(); this._palette(); this._refreshHUD(true);
  }

  // ---------- edit-mode showcase (no input, no saves)
  _editShowcase() {
    this.prog = new Progression('done'); this.s.decor = [
      { t: 'umbrella', x: -3.2, z: 8.6, r: 0, c: null }, { t: 'golden_fountain', x: 1.6, z: 7.4, r: 0, c: null }, { t: 'palm', x: -8.6, z: 12.6, r: 0, c: null },
      { t: 'bench', x: 3.4, z: 10.6, r: 1.2, c: null }, { t: 'balloon_cluster', x: -1.2, z: 5.0, r: 0, c: null }, { t: 'flower_arch', x: -9.5, z: 3.2, r: 0.6, c: null }];
    this.decor.rebuild(this.s.decor); this.visitors.decorChanged(this.s.decor); this.applyStage(true);
    this.coaster.hold = false; this.coaster.running = true; this.coaster.dispatch(); this.coaster.sim.s = 26; this.coaster.sim.phase = 'ride'; this.coaster.sim.v = 3.2;
    for (let i = 0; i < 10; i++) this.visitors.spawn(false);
    this.visitors.coasterOn = true; this.visitors.ferrisOn = true; this.visitors.carouselOn = true; this.audio.music(false);
  }
  /** Edit mode: the creator drags to orbit and tilt the showcase camera; the slow auto orbit pauses while dragging. */
  _editDrag() {
    const E = this.ed = { a: 0.6, h: 12, drag: null };
    this.offs.push(on(this.canvas, 'pointerdown', (e) => { E.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; }));
    this.offs.push(on(window, 'pointermove', (e) => {
      const d = E.drag; if (!d || e.pointerId !== d.id) return;
      E.a -= (e.clientX - d.x) * 0.006; E.h = Math.max(4, Math.min(30, E.h + (e.clientY - d.y) * 0.05)); d.x = e.clientX; d.y = e.clientY;
    }));
    const up = (e) => { if (E.drag && e.pointerId === E.drag.id) E.drag = null; };
    this.offs.push(on(window, 'pointerup', up)); this.offs.push(on(window, 'pointercancel', up));
  }
  _editUpdate(dt) {
    const E = this.ed || { a: 0.6, h: 12 }, cam = this.camera;
    if (!E.drag) E.a += dt * 0.06;
    const a = E.a, bob = E.drag ? 0 : Math.sin(this.time * 0.15) * 1.5;
    cam.position.set(Math.sin(a) * 25 + 1, E.h + bob, Math.cos(a) * 25 + 2); cam.lookAt(-1, 4.5, -4);
    if (Math.abs(cam.fov - 60) > 0.01) { cam.fov = 60; cam.updateProjectionMatrix(); }
    this.coaster.update(dt, this.time); this.visitors.update(dt, this.time, this.coaster, this.ferris, this.carousel); this.lights.update(dt, this.time, false);
  }

  /**
   * Low-tier phones: plain PBR surfaces shade with the cheaper Lambert model (same colours, maps, bump, glow and
   * reflections, no specular lobe). Each material is switched in place before its first compile, so every later
   * colour or glow change the game makes still lands; hooked materials keep their hooks (see toLite).
   */
  /** What the game keeps a handle on: `mats` it may recolour at runtime, `objs` it may move, hide or swap. */
  _held() {
    // meshes whose own material is recoloured or swapped through the mesh (grep: \.material\.(color|opacity), \.material = )
    const LIVE_MESH = /^(ghostRing|meshes|beacon|signs|mist|splash|jet|paintCan|ribbon|ribbonHalves|arc|spray|spark|cone|trail|pillar|emotes)$/;
    // material fields the game recolours (grep: Mat\.(color|emissive|opacity), mats.tinted, world.setAmbience)
    const LIVE_MAT = /^(trimMat|stationMat|ghostMat|lampMat|glowMat|dMat|signMat|hillMat|shaftMat|beamMat|tinted|matte|metal|gloss|wood|stripe|stone|grass)$/;
    const live = new Set(KIT_MATS), objs = new Set(), seen = new Set();
    const walk = (v, d, key) => {
      if (!v || typeof v !== 'object' || d > 4) return;
      // a module's root group sits still in the scene; anything else held may move (rotors, cars, broken parts)
      if (v.isObject3D) { if (!v.isScene && !(key === 'group' && v.parent === this.scene)) objs.add(v); if (LIVE_MESH.test(key)) for (const m of [].concat(v.material)) if (m) live.add(m); return; }
      if (seen.has(v)) return; seen.add(v);
      if (v.isMaterial) { if (LIVE_MAT.test(key)) { live.add(v); v.userData.liveKey = key; } else seen.delete(v); return; }
      if (v.isBufferGeometry || v.isTexture || ArrayBuffer.isView(v) || (typeof Node !== 'undefined' && v instanceof Node)) return;
      if (Array.isArray(v)) { for (const x of v) walk(x, d + 1, key); return; }
      if (v instanceof Map || v instanceof Set) { for (const x of v.values()) walk(x, d + 1, key); return; }
      for (const k in v) walk(v[k], d + 1, k);
    };
    for (const k in this) if (k !== 'scene' && k !== 'renderer' && k !== 'camera') walk(this[k], 0, k);
    objs.add(this.camera);
    return { mats: live, objs };
  }
  _liteShading() {
    const done = new Set();
    this.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (!done.has(m)) { done.add(m); toLite(m); } });
  }
  /** Installs flexible screen-door auto-transparency on every landmark, ride, stall, sign and decor material (never floor, sky, tools or markers). */
  _installCutaway() {
    const skip = new Set([
      this.world.skyMat, this.world.shaftMat, this.world.groundMat, this.world.hillMat, this.world.waterMat, this.world.trimMat,
      this.decor.ghostMat, this.decor.ghostRing.material,
      this.props.chevron.material, this.props.beacon.material, this.props.trail.material, this.props.pillar.material,
      this.rig.kitMat, this.rig.glowMat,
    ]);
    for (const s of this.world.surfaces || []) { skip.add(s.ds.material); if (s.ds.plain) skip.add(s.ds.plain); }
    this.rig.pivot.traverse((o) => { for (const m of [].concat(o.material || [])) if (m) skip.add(m); });
    for (const o of [this.rig.jet, this.rig.spray, this.rig.mist, this.rig.splash, this.rig.cone, this.rig.arc, this.rig.spark]) if (o && o.material) skip.add(o.material);
    const seen = new Set();
    const hook = (m) => { if (!m || seen.has(m) || skip.has(m)) return; seen.add(m); if (m.transparent && m !== this.ferris.glassMat && m !== this.decor.waterMat) return; hookCutaway(m); };
    this.scene.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material || [])) hook(m); });
    for (const m of Object.values(this.decor.matMap || {})) hook(m);
  }

  resize() {
    const w = Math.max(1, this.root.clientWidth), h = Math.max(1, this.root.clientHeight);
    this.hud && this.hud.invalidateLayout();
    this.renderer.setPixelRatio(this.ar.dpr); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.post.resize(w, h);
    // point sprites are sized in device pixels: scale them with the drawing buffer so 360x640 and 720x1280 match
    const ps = Math.max(260, Math.round(h * this.ar.dpr * 0.42));
    for (const fx of [this.fxA, this.fxN, this.lights && this.lights.fx]) if (fx && fx.mat) fx.mat.uniforms.uScale.value = ps;
    if (this.lights && this.lights.starMat) this.lights.starMat.uniforms.uDpr.value = this.ar.dpr;
    // portrait phones: widen the vertical view so the sideways view stays near 50 degrees
    this.baseFov = Math.max(70, Math.min(76, 2 * Math.atan(Math.tan(0.5) / Math.max(0.3, w / h)) * 180 / Math.PI));
    this.input && (this.input.stickR = Math.min(46, Math.max(36, w * 0.12)));
    this._cw = this.canvas.clientWidth || w; this._ch = this.canvas.clientHeight || h; // per-frame code reads these, never the DOM (no forced layout)
    this._u = Math.min(2, Math.max(1.1, Math.min(innerWidth * 0.00278, innerHeight * 0.0015))); // the CSS --u unit
    this.rootRc = this.root.getBoundingClientRect(); this._palRect = null;
    this.hud.relayout && this.hud.relayout();
  }

  destroy() {
    if (this.destroyed) return;
    if (!this.edit) this.flush();
    this.destroyed = true; this.gen++; cancelAnimationFrame(this.raf); clearTimeout(this.saveT); clearTimeout(this.saveRetry);
    this.tex.cancel?.();
    this.stopRumble(); if (this.ro) this.ro.disconnect();
    const cl = this.root.querySelector('#ctx-lost'); if (cl) cl.remove();
    for (const f of this.offs) f();
    if (this.input) this.input.dispose(); this.audio.dispose(); this.post.dispose(); this.hud.dispose();
    if (this.closeBA) this.closeBA();
    this.root.querySelector('#ui').classList.remove('edit'); this.root.querySelector('#cine').classList.remove('on');
    try { this._disposeGpu(); } catch (e) { console.warn('dispose', e); }
    clearKitMats();
    this.renderer.dispose(); try { this.renderer.forceContextLoss(); } catch (e) { /* headless */ }
  }
  /**
   * Frees every GPU resource the game made: each geometry, each unique material and the textures on it, instanced
   * meshes, the baked textures (PMREM env, sky, glow, drop, data maps), the dirt/paint surfaces, and materials and
   * meshes held outside the scene graph (decor ghosts, hidden tool parts), so run() after run() never grows memory.
   */
  _disposeGpu() {
    try { this.decor.dispose(); } catch (e) { /* freed */ } // batch, piece cache, ghosts
    try { this.coaster.disposeEvo(); this.ferris.disposeStar(); } catch (e) { /* freed */ }
    try { if (this.events) this.events.dispose(); } catch (e) { /* freed */ }
    const geos = new Set(), mats = new Set(), texs = new Set(), seen = new Set();
    const TEX_KEYS = ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'envMap', 'aoMap', 'lightMap'];
    const addMat = (m) => { if (!m || mats.has(m)) return; mats.add(m); for (const k of TEX_KEYS) if (m[k] && m[k].isTexture) texs.add(m[k]); if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) texs.add(u.value); };
    const addObj = (root) => root.traverse((o) => {
      if (o.geometry) geos.add(o.geometry);
      for (const m of [].concat(o.material || [])) addMat(m);
      if (o.customDepthMaterial) addMat(o.customDepthMaterial);
      if (o.isInstancedMesh) try { o.dispose(); } catch (e) { /* already freed */ }
    });
    addObj(this.scene);
    const walk = (v, d) => {
      if (!v || typeof v !== 'object' || d > 4 || seen.has(v)) return; seen.add(v);
      if (v.isObject3D) { if (!v.parent) addObj(v); return; }
      if (v.isMaterial) { addMat(v); return; }
      if (v.isTexture) { texs.add(v); return; }
      if (v.isBufferGeometry) { geos.add(v); return; }
      if (v.isWebGLRenderer || ArrayBuffer.isView(v) || (typeof Node !== 'undefined' && v instanceof Node)) return;
      if (Array.isArray(v)) { for (const x of v) walk(x, d + 1); return; }
      if (v instanceof Map || v instanceof Set) { for (const x of v.values()) walk(x, d + 1); return; }
      for (const k in v) walk(v[k], d + 1);
    };
    for (const k of ['tex', 'mats', 'world', 'coaster', 'ferris', 'carousel', 'stalls', 'props', 'ambient', 'lights', 'decor', 'visitors', 'rig', 'fxA', 'fxN', 'stationMat']) walk(this[k], 0);
    // dirt and paint surfaces own their mask, shader material and plain material
    const surfs = new Set([...(this.world.surfaces || []).map((s) => s.ds), ...this.paintTargets.map((p) => p.ds), this.archPaint]);
    for (const ds of surfs) if (ds && ds.dispose) { mats.delete(ds.material); if (ds.plain) mats.delete(ds.plain); texs.delete(ds.mask); try { ds.dispose(); } catch (e) { /* freed */ } }
    for (const g of geos) try { g.dispose(); } catch (e) { /* freed */ }
    for (const m of mats) try { m.dispose(); } catch (e) { /* freed */ }
    for (const t of texs) try { t.dispose(); } catch (e) { /* freed */ }
  }
}

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const confetti = () => { const c = [[1, 0.35, 0.37], [1, 0.75, 0.2], [0.1, 0.8, 0.72], [1, 0.48, 0.78], [0.55, 0.36, 0.96], [0.2, 0.85, 0.6]][(Math.random() * 6) | 0]; return c; };
function on(t, ty, f, o) { t.addEventListener(ty, f, o); return () => t.removeEventListener(ty, f, o); }

let active = null;
/** Writes value at a dotted path ('player.moveSpeed') inside obj, creating the branches it needs. */
function setPath(obj, key, value) {
  const ks = key.split('.'); let o = obj;
  for (let i = 0; i < ks.length - 1; i++) { if (!o[ks[i]] || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
  o[ks[ks.length - 1]] = value;
}
/** The creator's settings panel, in play and edit: every slider updates the running game at once (and gameConfig in edit). */
function showParams(isEdit) {
  if (typeof lib === 'undefined') return;
  const live = (key, after) => (v) => {
    const n = Number(v); if (!Number.isFinite(n)) return;
    if (active) { setPath(active.cfg, key, n); if (after) after(active, n); }
    if (isEdit) { try { if (!window.gameConfig || typeof window.gameConfig !== 'object') window.gameConfig = {}; setPath(window.gameConfig, key, n); } catch (e) { /* frozen host config: the panel keeps its own copy */ } }
  };
  const P = (key, min, max, step, after) => ({ key, type: 'slider', min, max, step, onChange: live(key, after) });
  try {
    lib.showGameParameters({ name: 'Fix a Theme Park!', params: {
      'Walk Speed': P('player.moveSpeed', 1.5, 6.5, 0.1),
      'Washer Power': P('washer.sprayPower', 4, 16, 0.5),
      'Spray Radius': P('washer.sprayRadius', 0.6, 2.2, 0.1),
      'Repair Hold Sec': P('repair.holdSeconds', 0.3, 1.5, 0.05),
      'Bloom Strength': P('quality.bloomStrength', 0, 1.0, 0.02, (g, n) => { g.post.opts.strength = n; g.post.setNight(g.night); }),
    } });
  } catch (e) { /* settings panel unavailable */ }
}
/** Host entry point: run('play') or run('edit'); safe to call more than once. */
function run(mode) {
  if (active) { active.destroy(); active = null; }
  window.__runCalled = true;
  const isEdit = mode === 'edit';
  showParams(isEdit);
  const go = () => {
    if (active) { active.destroy(); active = null; }
    const root = document.getElementById('app');
    try {
      const old = root.querySelector('#cv'), cv = document.createElement('canvas'); cv.id = 'cv'; old.replaceWith(cv);
      active = new SunsetCarnival(root, deep(DEFAULT_CFG, window.gameConfig), isEdit ? 'edit' : 'play');
    } catch (e) {
      const at = String((e && e.stack) || '').split('\n').find((l) => /:\d+:\d+/.test(l)) || '';
      console.warn('start failed', e); active = null;
      if (window.__bootFail) window.__bootFail('E3 ' + ((e && e.message) || String(e)) + (at ? ' @' + at.trim().split('/').pop().replace(/\)$/, '') : ''));
    }
    // dev:start
    window.__game = active;
    // dev:end
  };
  if (window.THREE) go(); else window.addEventListener('three-ready', go, { once: true });
}
window.run = run;
window.destroy = () => { if (active) { active.destroy(); active = null; } };

// dev:start
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('local') && !window.lib) {
  const store = { state: window.__preset || window.__saved || null };
  window.lib = {
    showGameParameters() {}, log() {},
    getUserGameState: async () => ({ state: store.state }),
    saveUserGameState: async (s) => { store.state = s; (window.__writes = window.__writes || []).push(s); },
    addPlayerScoreToLeaderboard: async (score) => ((window.__scores = window.__scores || []).push(score), { userRank: 7 }),
    getTopNEntriesFromLeaderboard: async () => ({ userRank: 7, entries: [{ rank: 1, username: 'RideQueen', score: 7712 }, { rank: 2, username: 'CoasterKid', score: 7390 }, { rank: 3, username: 'SunnyBolt', score: 7004 }] }),
    share: async (payload) => { (window.__shares = window.__shares || []).push({ title: payload.title, text: payload.text, image: !!payload.image }); },
    haptics: { play() {} },
  };
  fetch('./game_config.json').then((r) => r.json()).then((c) => { window.gameConfig = c; run(new URLSearchParams(location.search).get('mode') || 'play'); });
}
// dev:end
