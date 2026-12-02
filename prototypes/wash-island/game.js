// PROTOTYPE - NOT FOR PRODUCTION
// Wash Island — 3D island restoration and pet-rescue sanctuary for Astrocade (8 zones, 3 biomes, 24 pets).
// Three.js arrives as global window.THREE via the host/index importmap (never touched at module top level).

import { BIOMES, DAILY_VISITORS, DEFAULT_CFG, GOLDEN_SPOT, GOLDEN_STORM_PATCHES, KIOSK_POS, LANGS, UPGRADES, ZONES, mergeCfg } from './wi-config.js';
import { T, detectLang, isRTL } from './wi-strings.js';
import {
  addShine,
  builtZoneCount,
  buyUpgrade,
  canClaimDaily,
  claimDaily,
  createInitialState,
  currentGoal,
  formatCompact,
  localDateKey,
  playerStats,
  previewDaily,
  rescuedPetCount,
  startNextStormWave,
  totalCleanRatio,
  upgradeCost,
  zoneRescuedCount
} from './wi-logic.js';
import { SoundEngine } from './wi-audio.js';
import { SaveBridge } from './wi-save.js';
import { VFXSystem } from './wi-vfx.js';
import { IslandWorld } from './wi-world.js';

const SVG_ICONS = {
  coin: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#ffd54f" stroke="#9a6000" stroke-width="2"/><circle cx="12" cy="12" r="5" fill="#fff1a8"/></svg>',
  clean: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4Z" fill="#7ef2ff" stroke="#0c5c7a" stroke-width="1.5"/></svg>',
  rank: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 4h12v5a6 6 0 0 1-12 0V4zm-3 2h3v3H4a1 1 0 0 1-1-1V6zm15 0h3v2a1 1 0 0 1-1 1h-2V6zm-7 9h2v4h4v2H7v-2h4v-4z" fill="#ffd54f"/></svg>',
  up: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 3l7 8h-4v10H9V11H5l7-8z" fill="#7dffb3"/></svg>',
  pet: '<svg class="ico" viewBox="0 0 24 24"><circle cx="7" cy="9" r="2.3" fill="#ffd59e"/><circle cx="12" cy="6.5" r="2.3" fill="#ffd59e"/><circle cx="17" cy="9" r="2.3" fill="#ffd59e"/><ellipse cx="12" cy="15.5" rx="5.2" ry="4.2" fill="#ffd59e"/></svg>',
  snd: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4V9zm12.5-1.5a6 6 0 0 1 0 9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mute: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4V9zm11 1l5 5m0-5l-5 5" fill="none" stroke="#ff9e9e" stroke-width="2.2" stroke-linecap="round"/></svg>',
  lang: '<svg class="ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#aeeeff" stroke-width="2"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" fill="none" stroke="#aeeeff" stroke-width="1.6"/></svg>',
  surge: '<svg class="ico" viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" fill="#ffe66d" stroke="#102b46" stroke-width="1.4"/></svg>',
  share: '<svg class="ico" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3" fill="#fff"/><circle cx="6" cy="12" r="3" fill="#fff"/><circle cx="18" cy="19" r="3" fill="#fff"/><path d="M8.7 10.7l6.6-4.4M8.7 13.3l6.6 4.4" stroke="#fff" stroke-width="2"/></svg>'
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Binds a button cleanly to matching pointerdown/pointerup inside its rect (mouse, touch, and STUCK=1 safe). */
function bindTap(el, handler) {
  let downId = null;
  let lastFire = 0;
  el.addEventListener('pointerdown', (e) => {
    downId = e.pointerId;
  });
  el.addEventListener('pointercancel', () => {
    downId = null;
  });
  el.addEventListener('pointerup', (e) => {
    if (downId === null || downId !== e.pointerId) return;
    downId = null;
    const r = el.getBoundingClientRect();
    const pad = 12;
    if (e.clientX < r.left - pad || e.clientX > r.right + pad || e.clientY < r.top - pad || e.clientY > r.bottom + pad) {
      return;
    }
    const now = performance.now();
    if (now - lastFire < 140) return;
    lastFire = now;
    if (el.blur) el.blur();
    handler(e);
  });
  el.addEventListener('keydown', (e) => {
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      e.stopPropagation();
      handler(e);
    }
  });
}

class WashIslandApp {
  constructor(root, cfg, mode) {
    this.root = root;
    this.cfg = cfg;
    this.mode = mode;
    this.destroyed = false;
    this.startedAt = performance.now();

    const initLang = detectLang(typeof navigator !== 'undefined' ? (navigator.languages || [navigator.language]) : ['en']);
    this.state = createInitialState(new Date(), initLang);

    this.canvas = root.querySelector('#cv');
    this.hud = root.querySelector('#hud');
    this.vignette = root.querySelector('#vignette');

    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.cfg.quality.exposure;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.4, 175);

    this.world = new IslandWorld(this.scene, this.cfg);
    this.vfx = new VFXSystem(this.scene);
    this.sound = new SoundEngine();
    this.save = new SaveBridge();

    // Runtime gameplay state.
    this.qualityTier = 'high';
    this.fpsWindow = [];
    this.frameCounter = 0;
    this.sessionSec = 0;
    this.startedWithBuiltZone = false;
    this.surgeTimer = 0;
    this.helperTimer = 0;
    this.pendingVisualCoins = 0;
    this.pendingRestoreCard = null;
    this.postModalCooldown = 0;
    this.softLockGoldenCooldown = 0;
    this.kioskVisited = false;
    this.tapTarget = null;
    this.activeModal = null;
    this.toastTimer = 0;
    this.toastQueue = [];
    this.dailyOffered = false;
    this.hasInteracted = false;

    // Input state (hardened against lost lifts, mouse hover, and STUCK=1 held browser fingers).
    this.keys = new Set();
    this.stick = { active: false, id: null, ox: 0, oy: 0, cx: 0, cy: 0, dx: 0, dy: 0, lastMoveAt: 0 };
    this.camPos = new THREE.Vector3(0, this.cfg.camera.offsetY, 2.8 + this.cfg.camera.offsetZ);
    this.camLook = new THREE.Vector3(0, 0.8, 0.8);
    this.projVec = new THREE.Vector3();

    // Cached layout & HUD values (zero per-frame layout reflows or redundant DOM writes).
    this.btnUpCenter = [300, 46];
    this.hudCache = { coins: '', clean: -1, rank: '', goal: '', surgePct: -1, surgeReady: false, upgradeHot: false, ftueHint: '', vignetteOp: '0' };

    this.buildHUD();
    this.applyLanguage();
    this.world.syncState(this.state);
    this.updateHUD(true);
    this.handleResize();

    this.onResizeBound = () => this.handleResize();
    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onKeyUpBound = (e) => this.handleKeyUp(e);
    this.onBlurBound = () => { this.releaseStick(); this.keys.clear(); };
    this.onHideBound = () => {
      if (document.visibilityState === 'hidden' || !document.visibilityState) {
        this.sound.suspend();
        this.save.flush(this.state);
      } else {
        this.sound.resume();
      }
    };
    this.onPointerDownBound = (e) => this.handlePointerDown(e);
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerUpBound = (e) => this.handlePointerUp(e);

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('blur', this.onBlurBound);
    if (this.mode === 'play') {
      document.addEventListener('visibilitychange', this.onHideBound);
      window.addEventListener('pagehide', this.onHideBound);
      window.addEventListener('keydown', this.onKeyDownBound);
      window.addEventListener('keyup', this.onKeyUpBound);
      this.canvas.addEventListener('pointerdown', this.onPointerDownBound);
      window.addEventListener('pointermove', this.onPointerMoveBound);
      window.addEventListener('pointerup', this.onPointerUpBound);
      window.addEventListener('pointercancel', this.onPointerUpBound);
      this.canvas.addEventListener('lostpointercapture', this.onBlurBound);
    }

    // Read persisted host save without blocking frame 1.
    if (this.mode === 'play') {
      this.save.loadInto(
        () => this.state,
        (merged) => {
          this.state = merged;
          this.startedWithBuiltZone = builtZoneCount(this.state) >= 1;
          this.sound.setMuted(this.state.muted);
          this.world.syncState(this.state);
          this.applyLanguage();
          this.updateHUD(true);
          if (this.state.weeklyShine > 0) {
            this.save.submitScore(this.state.weeklyShine, (r) => this.onRankUpdate(r), true);
          }
        }
      );
    }

    // Render first playable frame immediately.
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    window.__started = true;

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  t(key, vars) {
    return T(this.state.lang, key, vars);
  }

  formatGoalText(goal) {
    if (goal.vars && goal.vars.z) return this.t(goal.key, { name: this.t('zs_' + goal.vars.z) });
    if (goal.vars && goal.vars.p) {
      const zDef = ZONES.find((z) => z.id === goal.zoneId);
      const pDef = zDef && zDef.pets.find((p) => p.id === goal.vars.p);
      const label = pDef ? this.t('ps_' + pDef.kind) : this.t('p_' + goal.vars.p);
      return this.t(goal.key, { name: label });
    }
    return this.t(goal.key);
  }

  buildHUD() {
    this.hud.className = this.mode === 'edit' ? 'hud edit' : 'hud';
    this.hud.innerHTML = `
      <div class="top-bar">
        <div class="col left">
          <div class="pill" data-id="coins">${SVG_ICONS.coin}<span class="val" id="v-coins">0</span><span class="lbl" id="l-coins"></span></div>
          <div class="pill" data-id="clean">${SVG_ICONS.clean}<span class="val" id="v-clean">0%</span><span class="lbl" id="l-clean"></span></div>
          <button type="button" class="pill btn-pill" id="btn-rank" data-id="rank">${SVG_ICONS.rank}<span class="val" id="v-rank">#-</span><span class="lbl" id="l-rank"></span></button>
        </div>
        <div class="goal-pill" id="goal-pill"><span class="goal-dot"></span><span id="v-goal"></span></div>
        <div class="col right">
          <button type="button" class="hud-btn" id="btn-up">${SVG_ICONS.up}<span class="lbl" id="l-up"></span></button>
          <button type="button" class="hud-btn" id="btn-pets">${SVG_ICONS.pet}<span class="lbl" id="l-pets"></span></button>
          <button type="button" class="hud-btn" id="btn-snd">${SVG_ICONS.snd}<span class="lbl" id="l-snd"></span></button>
          <button type="button" class="hud-btn" id="btn-lang">${SVG_ICONS.lang}<span class="lbl" id="l-lang"></span></button>
        </div>
      </div>
      <div class="surge-wrap">
        <button type="button" class="surge-btn" id="btn-surge">
          <span class="fill" id="v-surge-fill"></span>
          <span class="inner">${SVG_ICONS.surge}<span id="l-surge"></span></span>
        </button>
      </div>
      <div class="stick" id="stick" hidden><div class="stick-knob" id="stick-knob"></div></div>
      <div class="pad-tag" id="pad-tag" hidden></div>
      <div class="toast" id="toast" hidden></div>
      <div class="ftue-layer" id="ftue" hidden>
        <div class="ftue-ring" id="ftue-ring"></div>
        <div class="ftue-card"><span id="ftue-text"></span><button type="button" class="ftue-skip" id="btn-skip"></button></div>
      </div>
      <div class="modal-bg" id="modal-bg" hidden><div class="modal" id="modal"></div></div>
    `;

    this.el = {
      vCoins: this.hud.querySelector('#v-coins'),
      vClean: this.hud.querySelector('#v-clean'),
      vRank: this.hud.querySelector('#v-rank'),
      vGoal: this.hud.querySelector('#v-goal'),
      lCoins: this.hud.querySelector('#l-coins'),
      lClean: this.hud.querySelector('#l-clean'),
      lRank: this.hud.querySelector('#l-rank'),
      lUp: this.hud.querySelector('#l-up'),
      lPets: this.hud.querySelector('#l-pets'),
      lSnd: this.hud.querySelector('#l-snd'),
      lLang: this.hud.querySelector('#l-lang'),
      lSurge: this.hud.querySelector('#l-surge'),
      btnRank: this.hud.querySelector('#btn-rank'),
      btnUp: this.hud.querySelector('#btn-up'),
      btnPets: this.hud.querySelector('#btn-pets'),
      btnSnd: this.hud.querySelector('#btn-snd'),
      btnLang: this.hud.querySelector('#btn-lang'),
      btnSurge: this.hud.querySelector('#btn-surge'),
      surgeFill: this.hud.querySelector('#v-surge-fill'),
      stick: this.hud.querySelector('#stick'),
      stickKnob: this.hud.querySelector('#stick-knob'),
      padTag: this.hud.querySelector('#pad-tag'),
      toast: this.hud.querySelector('#toast'),
      ftue: this.hud.querySelector('#ftue'),
      ftueRing: this.hud.querySelector('#ftue-ring'),
      ftueText: this.hud.querySelector('#ftue-text'),
      btnSkip: this.hud.querySelector('#btn-skip'),
      modalBg: this.hud.querySelector('#modal-bg'),
      modal: this.hud.querySelector('#modal')
    };

    bindTap(this.el.btnRank, () => { this.onUserInteract(); this.sound.playTap(); this.openBoardModal(); });
    bindTap(this.el.btnUp, () => { this.onUserInteract(); this.sound.playTap(); this.openUpgradesModal(); });
    bindTap(this.el.btnPets, () => { this.onUserInteract(); this.sound.playTap(); this.openPetsModal(); });
    bindTap(this.el.btnSnd, () => {
      this.onUserInteract();
      this.state.muted = !this.state.muted;
      this.sound.setMuted(this.state.muted);
      if (!this.state.muted) this.sound.playTap();
      this.applyLanguage();
      this.save.scheduleSave(this.state);
    });
    bindTap(this.el.btnLang, () => {
      this.onUserInteract();
      this.sound.playTap();
      const idx = (LANGS.indexOf(this.state.lang) + 1) % LANGS.length;
      this.state.lang = LANGS[idx];
      this.applyLanguage();
      this.updateHUD(true);
      this.save.scheduleSave(this.state);
    });
    bindTap(this.el.btnSurge, () => { this.onUserInteract(); this.triggerSurge(); });
    bindTap(this.el.btnSkip, () => {
      this.onUserInteract();
      this.sound.playTap();
      this.state.ftueDone = true;
      this.state.ftueStep = 3;
      this.el.ftue.hidden = true;
      this.save.scheduleSave(this.state);
    });
  }

  applyLanguage() {
    const rtl = isRTL(this.state.lang);
    this.root.setAttribute('dir', rtl ? 'rtl' : 'ltr');
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    }
    this.el.lCoins.textContent = this.t('coins');
    this.el.lClean.textContent = this.t('clean');
    this.el.lRank.textContent = this.t('rank');
    this.el.lUp.textContent = this.t('upgrades');
    this.el.lPets.textContent = this.t('pets');
    this.el.btnSnd.innerHTML = `${this.state.muted ? SVG_ICONS.mute : SVG_ICONS.snd}<span class="lbl" id="l-snd">${this.t('sound')}</span>`;
    this.el.lSnd = this.el.btnSnd.querySelector('#l-snd');
    this.el.lLang.textContent = this.t('langName');
    this.el.lSurge.textContent = this.t('surge');
    this.el.btnSkip.textContent = this.t('skip');
    this.el.padTag.textContent = this.t('build');
    this.hudCache.goal = '';
    this.hudCache.ftueHint = '';
    const goal = currentGoal(this.state);
    if (this.el.ftueText && !this.state.ftueDone) {
      const step = goal.ftueStep;
      const hintKey = step === 2 ? 'ftueUpgrade' : step === 1 ? 'ftueBuild' : (goal.kind === 'pet' ? 'ftueWash' : 'ftueWashZone');
      const txt = this.t(hintKey);
      this.el.ftueText.textContent = txt;
      this.hudCache.ftueHint = txt;
    }
    this.cacheBtnUpCenter();
    if (this.activeModal === 'upgrades') this.openUpgradesModal();
    else if (this.activeModal === 'pets') this.openPetsModal();
    else if (this.activeModal === 'board') this.openBoardModal();
  }

  cacheBtnUpCenter() {
    if (!this.el || !this.el.btnUp) return;
    const r = this.el.btnUp.getBoundingClientRect();
    const rr = this.root.getBoundingClientRect();
    if (r.width > 0 && rr.width > 0) {
      this.btnUpCenter = [r.left - rr.left + r.width / 2, Math.max(46, r.top - rr.top + r.height / 2)];
    }
  }

  onUserInteract() {
    this.hasInteracted = true;
    this.sound.unlock();
  }

  handleResize() {
    const w = Math.max(1, this.root.clientWidth || window.innerWidth || 720);
    const h = Math.max(1, this.root.clientHeight || window.innerHeight || 1280);
    const maxDpr = this.qualityTier === 'low' ? this.cfg.quality.maxDprLow
      : this.qualityTier === 'med' ? this.cfg.quality.maxDprMed : this.cfg.quality.maxDprHigh;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = h >= w ? this.cfg.camera.fovPortrait : this.cfg.camera.fovLandscape;
    this.camera.updateProjectionMatrix();
    this.cacheBtnUpCenter();
  }

  handleKeyDown(e) {
    this.onUserInteract();
    this.keys.add(e.code);
    if (e.code === 'Space') {
      e.preventDefault();
      this.triggerSurge();
    }
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  releaseStick() {
    this.stick.active = false;
    this.stick.id = null;
    this.stick.dx = 0;
    this.stick.dy = 0;
    this.el.stick.hidden = true;
  }

  handlePointerDown(e) {
    if (e.target && e.target.closest && e.target.closest('button, .modal')) return;
    this.onUserInteract();
    if (this.activeModal) return;

    const now = performance.now();
    // Immediate takeover if a NEW finger touches while a stuck/held pointer is quiet (> 60 ms), or any stale pointer (> 0.4 s).
    const idleMs = now - this.stick.lastMoveAt;
    const canTakeover = !this.stick.active
      || (e.pointerId !== this.stick.id && idleMs > 60)
      || idleMs > this.cfg.player.stuckTakeoverSec * 1000;
    if (canTakeover) {
      this.stick.active = true;
      this.stick.id = e.pointerId;
      this.stick.ox = e.clientX;
      this.stick.oy = e.clientY;
      this.stick.cx = e.clientX;
      this.stick.cy = e.clientY;
      this.stick.dx = 0;
      this.stick.dy = 0;
      this.stick.lastMoveAt = now;
      this.tapTarget = null;
      this.el.stick.hidden = false;
      this.el.stick.style.left = `${e.clientX}px`;
      this.el.stick.style.top = `${e.clientY}px`;
      this.el.stickKnob.style.transform = 'translate(0px,0px)';
    }
  }

  handlePointerMove(e) {
    if (!this.stick.active) return;
    if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) return;
    const now = performance.now();
    if (e.pointerId !== this.stick.id) {
      // Only allow another actively-pressed pointer to steal after full stale timeout (never on mouse hover or stray touch).
      if ((now - this.stick.lastMoveAt) > this.cfg.player.stuckTakeoverSec * 1000) {
        this.stick.id = e.pointerId;
        this.stick.ox = e.clientX;
        this.stick.oy = e.clientY;
        this.el.stick.style.left = `${e.clientX}px`;
        this.el.stick.style.top = `${e.clientY}px`;
      } else {
        return;
      }
    }
    this.stick.cx = e.clientX;
    this.stick.cy = e.clientY;
    this.stick.lastMoveAt = now;
    const rx = e.clientX - this.stick.ox;
    const ry = e.clientY - this.stick.oy;
    const len = Math.hypot(rx, ry);
    const scaleU = clamp((this.root.clientWidth || 360) / 370, 1, 2);
    const maxR = 42 * scaleU;
    const mag = Math.min(len, maxR);
    const nx = len > 4 ? rx / len : 0;
    const ny = len > 4 ? ry / len : 0;
    this.stick.dx = nx * (mag / maxR);
    this.stick.dy = ny * (mag / maxR);
    this.el.stickKnob.style.transform = `translate(${nx * mag}px,${ny * mag}px)`;
  }

  handlePointerUp(e) {
    if (!this.stick.active || e.pointerId !== this.stick.id) return;
    const moved = Math.hypot(e.clientX - this.stick.ox, e.clientY - this.stick.oy);
    this.releaseStick();
    if (moved < 12 && !this.activeModal) {
      this.setTapWalk(e.clientX, e.clientY);
    }
  }

  setTapWalk(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndcX = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ndcY = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(ground, hit)) {
      const lim = this.cfg.world.walkBound;
      const dist = Math.hypot(hit.x, hit.z);
      if (dist > lim) { hit.x = (hit.x / dist) * lim; hit.z = (hit.z / dist) * lim; }
      this.tapTarget = [hit.x, hit.z];
    }
  }

  triggerSurge() {
    if (this.activeModal || this.state.surgeCharge < this.cfg.surge.maxCharge || this.surgeTimer > 0) return;
    this.state.surgeCharge = 0;
    this.surgeTimer = this.cfg.surge.duration;
    this.sound.playSurge();
    this.save.haptic('success');
    this.vfx.triggerShockwave(this.world.heroX, 0.14, this.world.heroZ, 0xffe066, 0.6);
    this.vfx.addShake(0.28);
    this.updateHUD(true);
  }

  /** Credits exact coins immediately to saved state (zero save-loss/pool-drop), while flying visual coins tick HUD smoothly. */
  awardCoins(totalCoins, fxX, fxY, fxZ, visualCount = 1) {
    const amt = Math.max(0, Math.round(totalCoins || 0));
    if (amt <= 0) return;
    this.state.coins = Math.min(9999999, (this.state.coins || 0) + amt);
    const vis = this.vfx.spawnCoins(fxX, fxY, fxZ, visualCount, amt);
    this.pendingVisualCoins += vis;
    if (vis === 0) this.sound.playCoin();
    this.refreshUpgradeButtons();
  }

  refreshUpgradeButtons() {
    if (this.activeModal !== 'upgrades') return;
    for (const btn of this.el.modal.querySelectorAll('[data-up]')) {
      const id = btn.getAttribute('data-up');
      const def = UPGRADES.find((u) => u.id === id);
      const lv = this.state.upgrades[id] ?? (id === 'helper' ? 0 : 1);
      btn.classList.toggle('off', !def || lv >= def.maxLv || this.state.coins < upgradeCost(id, lv));
    }
  }

  queueToast(text) {
    this.toastQueue.push(text);
  }

  shareProgress() {
    const text = this.t('shareText', {
      zones: builtZoneCount(this.state),
      pets: rescuedPetCount(this.state),
      score: this.state.weeklyShine
    });
    return this.save.shareMoment(this.t('shareTitle'), text);
  }

  openModal(kind, html) {
    this.activeModal = kind;
    this.releaseStick();
    if (this.el.toast) { this.el.toast.hidden = true; this.toastTimer = 0; }
    this.el.modal.innerHTML = html;
    this.el.modalBg.hidden = false;
  }

  closeModal() {
    this.activeModal = null;
    this.postModalCooldown = 4.0;
    this.el.modalBg.hidden = true;
    this.el.modal.innerHTML = '';
  }

  openUpgradesModal() {
    const lvLbl = this.t('lv');
    const rows = UPGRADES.map((u) => {
      const lv = this.state.upgrades[u.id] ?? (u.id === 'helper' ? 0 : 1);
      const max = lv >= u.maxLv;
      const cost = upgradeCost(u.id, lv);
      const can = !max && this.state.coins >= cost;
      const label = max ? this.t('max') : `${SVG_ICONS.coin}<span>${cost}</span>`;
      return `<div class="row-item"><div class="row-info"><span class="row-name">${this.t('u_' + u.id)}</span><span class="row-sub">${lvLbl} <span class="num-ltr">${lv}/${u.maxLv}</span></span></div><button type="button" class="buy-btn ${can ? '' : 'off'}" data-up="${u.id}">${label}</button></div>`;
    }).join('');
    this.openModal('upgrades', `
      <div class="modal-head"><span class="modal-title">${this.t('upgradesTitle')}</span><button type="button" class="close-btn" id="m-close">${this.t('close')}</button></div>
      <div class="modal-list">${rows}</div>
    `);
    bindTap(this.el.modal.querySelector('#m-close'), () => { this.sound.playTap(); this.closeModal(); });
    for (const btn of this.el.modal.querySelectorAll('[data-up]')) {
      bindTap(btn, () => {
        const id = btn.getAttribute('data-up');
        if (buyUpgrade(this.state, id, new Date())) {
          this.sound.playUpgrade();
          this.save.haptic('success');
          // Never call full syncState() here — syncUpgrades() preserves live mud progress & buildAnim!
          this.world.syncUpgrades(this.state);
          this.world.heroWave = 1;
          this.vfx.burstRescue(this.world.heroX, 0.5, this.world.heroZ);
          this.save.submitScore(this.state.weeklyShine, (r) => this.onRankUpdate(r), true);
          this.save.scheduleSave(this.state);
          this.updateHUD(true);
          this.openUpgradesModal();
        }
      });
    }
  }

  openPetsModal() {
    const totalPets = ZONES.reduce((s, z) => s + z.pets.length, 0);
    const savedPets = rescuedPetCount(this.state);
    const savedVisitors = Array.isArray(this.state.dailyVisitors) ? this.state.dailyVisitors.length : 0;
    const sections = [];
    for (const b of BIOMES) {
      sections.push(`<div class="sec-head">${this.t('b_' + b.id)}</div>`);
      for (const z of ZONES) {
        if (z.biome !== b.id) continue;
        for (const p of z.pets) {
          const ps = this.state.pets[p.id];
          const ok = Boolean(ps && ps.rescued);
          sections.push(`<div class="row-item"><div class="row-info"><span class="row-name">${this.t('p_' + p.id)}</span><span class="row-sub">${this.t('z_' + z.id)}</span></div><span class="row-name" style="color:${ok ? '#7dffb3' : '#ffd59e'}">${ok ? this.t('happy') : this.t('waiting')}</span></div>`);
        }
      }
    }
    sections.push(`<div class="sec-head">${this.t('visitorsTitle')} (<span class="num-ltr">${savedVisitors}/${DAILY_VISITORS.length}</span>)</div>`);
    for (const v of DAILY_VISITORS) {
      const ok = Array.isArray(this.state.dailyVisitors) && this.state.dailyVisitors.includes(v.id);
      sections.push(`<div class="row-item"><div class="row-info"><span class="row-name">${this.t('v_' + v.id)}</span><span class="row-sub">${this.t('rare')}</span></div><span class="row-name" style="color:${ok ? '#ffe66d' : '#9bbbd4'}">${ok ? this.t('happy') : this.t('waiting')}</span></div>`);
    }
    this.openModal('pets', `
      <div class="modal-head"><span class="modal-title">${this.t('petsTitle')} <span class="num-ltr">${savedPets}/${totalPets}</span></span><button type="button" class="close-btn" id="m-close">${this.t('close')}</button></div>
      <div class="modal-list">${sections.join('')}</div>
    `);
    bindTap(this.el.modal.querySelector('#m-close'), () => { this.sound.playTap(); this.closeModal(); });
  }

  openBoardModal() {
    const rankLabel = this.save.rank ? `#${this.save.rank}` : '#-';
    this.openModal('board', `
      <div class="modal-head"><span class="modal-title">${this.t('boardTitle')}</span><button type="button" class="close-btn" id="m-close">${this.t('close')}</button></div>
      <div class="row-item"><div class="row-info"><span class="row-name">${this.t('boardYou')} (<span class="num-ltr" id="b-you-rank">${rankLabel}</span>)</span><span class="row-sub">${this.t('boardReset')}</span></div><span class="row-name num-ltr" style="color:#ffe66d">${this.state.weeklyShine}</span></div>
      <div class="modal-list" id="board-rows"><div class="row-item"><span class="row-sub">${this.t('boardEmpty')}</span></div></div>
      <div class="modal-actions"><button type="button" class="act-btn" id="m-share">${SVG_ICONS.share}<span>${this.t('share')}</span></button></div>
    `);
    bindTap(this.el.modal.querySelector('#m-close'), () => { this.sound.playTap(); this.closeModal(); });
    bindTap(this.el.modal.querySelector('#m-share'), () => {
      this.sound.playTap();
      this.shareProgress();
    });
    const fallbackName = this.t('playerLbl');
    this.save.getLeaderboard(5, (r) => {
      this.onRankUpdate(r);
      const yr = this.el.modal.querySelector('#b-you-rank');
      if (yr) yr.textContent = `#${r}`;
    }).then((entries) => {
      if (this.destroyed || this.activeModal !== 'board') return;
      const box = this.el.modal.querySelector('#board-rows');
      if (!box || !entries.length) return;
      box.innerHTML = entries.map((e, i) => {
        const rawName = String(e.playerName || e.username || e.name || '').trim().replace(/[<>&]/g, '');
        const name = (rawName || `${fallbackName} ${i + 1}`).slice(0, 16);
        const sc = Math.floor(Number(e.score || 0));
        return `<div class="row-item"><span class="row-name" dir="auto"><span class="num-ltr">#${e.rank || i + 1}</span> ${name}</span><span class="row-name num-ltr" style="color:#7dffb3">${sc}</span></div>`;
      }).join('');
    });
  }

  openRestoreCard(zoneDef) {
    const title = this.t('z_' + zoneDef.id);
    const saved = zoneRescuedCount(this.state, zoneDef.id);
    const zCoins = this.scaledZoneReward(zoneDef);
    this.openModal('restore', `
      <div class="modal-head"><span class="modal-title">${this.t('restored')} ${title}</span><button type="button" class="close-btn" id="m-close">${this.t('close')}</button></div>
      <div class="ba-grid">
        <div class="ba-box before"><div>${this.t('before')}</div><div class="num-ltr" style="font-size:22px;margin-top:4px">0%</div></div>
        <div class="ba-box after"><div>${this.t('after')}</div><div class="num-ltr" style="font-size:22px;margin-top:4px">100%</div></div>
      </div>
      <div class="row-item"><div class="row-info"><span class="row-name">${this.t('pets')}: <span class="num-ltr">${saved}/${zoneDef.pets.length}</span></span><span class="row-sub"><span class="num-ltr">+${zCoins}</span> ${this.t('coins')}</span></div><span class="row-name num-ltr" style="color:#ffe66d;display:inline-flex;align-items:center;gap:4px">${SVG_ICONS.rank}+${zoneDef.shinePoints}</span></div>
      <div class="modal-actions">
        <button type="button" class="act-btn" id="m-share">${SVG_ICONS.share}<span>${this.t('share')}</span></button>
        <button type="button" class="act-btn sec" id="m-ok"><span>${this.t('close')}</span></button>
      </div>
    `);
    bindTap(this.el.modal.querySelector('#m-close'), () => { this.sound.playTap(); this.closeModal(); });
    bindTap(this.el.modal.querySelector('#m-ok'), () => { this.sound.playTap(); this.closeModal(); });
    bindTap(this.el.modal.querySelector('#m-share'), () => {
      this.sound.playTap();
      this.shareProgress();
    });
  }

  openDailyModal() {
    const info = previewDaily(this.state, this.cfg, new Date());
    const vName = this.t('v_' + info.visitor.id);
    this.openModal('daily', `
      <div class="modal-head"><span class="modal-title">${this.t('dailyTitle')}</span><button type="button" class="close-btn" id="m-close">${this.t('close')}</button></div>
      <div class="row-item"><div class="row-info"><span class="row-name">${this.t('dailySub', { n: info.streak })}</span><span class="row-sub">${this.t('dailyVisitor', { name: vName })}</span></div><span class="row-name num-ltr" style="color:#ffe66d;display:inline-flex;align-items:center;gap:4px">${SVG_ICONS.coin}+${info.coins}</span></div>
      <div class="modal-actions"><button type="button" class="act-btn sec" id="m-claim"><span>${this.t('claim')}</span></button></div>
    `);
    bindTap(this.el.modal.querySelector('#m-close'), () => { this.sound.playTap(); this.closeModal(); });
    bindTap(this.el.modal.querySelector('#m-claim'), () => {
      const res = claimDaily(this.state, this.cfg, new Date());
      if (res.claimed) {
        this.sound.playUpgrade();
        this.save.haptic('success');
        if (res.visitor) this.world.ensureDailyVisitor(res.visitor);
        this.state.goldenDailyKey = localDateKey(new Date());
        this.world.spawnGoldenMud(3, GOLDEN_SPOT);
        this.queueToast(this.t('goldenToast'));
        this.vfx.spawnCoins(this.world.heroX, 0.5, this.world.heroZ, 6, 0);
        this.save.submitScore(this.state.weeklyShine, (r) => this.onRankUpdate(r), true);
        this.save.scheduleSave(this.state);
        this.updateHUD(true);
      }
      this.closeModal();
    });
  }

  onRankUpdate(rank) {
    this.hudCache.rank = '';
    this.el.vRank.textContent = `#${rank}`;
  }

  scaledPatchCoins(zoneDef) {
    const mul = (this.cfg.rewards.patchCoins || 6) / 6;
    return Math.max(1, Math.round(((zoneDef && zoneDef.patchCoins) || 6) * mul));
  }

  scaledPetCoins(zoneDef, isHero) {
    const mul = (this.cfg.rewards.petCoins || 65) / 65;
    const base = (zoneDef && zoneDef.petCoins) || 65;
    return Math.max(1, Math.round((isHero ? base : base * 0.7) * mul));
  }

  scaledZoneReward(zoneDef) {
    const mul = (this.cfg.rewards.zoneCoins || 160) / 160;
    return Math.max(1, Math.round(((zoneDef && zoneDef.rewardCoins) || 160) * mul));
  }

  goalWorldPos(goal) {
    const zDef = ZONES.find((z) => z.id === goal.zoneId) || ZONES[0];
    if (goal.kind === 'pet') {
      const pet = goal.petId && this.world.petsById[goal.petId];
      if (pet) return [pet.x, 0.8, pet.z];
      const pDef = zDef.pets.find((p) => p.id === goal.petId) || zDef.pets[0];
      return [pDef.pos[0], 0.8, pDef.pos[2]];
    }
    if (goal.kind === 'mud' || goal.kind === 'storm') {
      const targetZone = goal.kind === 'storm' ? 'golden' : zDef.id;
      let best = null, bestD = Infinity;
      for (const p of this.world.mudPatches) {
        if (p.zoneId !== targetZone || p.cleaned) continue;
        const d = Math.hypot(p.x - this.world.heroX, p.z - this.world.heroZ);
        if (d < bestD) { bestD = d; best = p; }
      }
      return best ? [best.x, best.y + 0.3, best.z] : [zDef.center[0], 0.5, zDef.center[2]];
    }
    if (goal.kind === 'build') return [zDef.padPos[0], 0.4, zDef.padPos[2]];
    if (goal.kind === 'upgrade') return [KIOSK_POS[0], 1.2, KIOSK_POS[2]];
    return null;
  }

  projectToScreen(wx, wy, wz) {
    this.projVec.set(wx, wy, wz).project(this.camera);
    const w = this.root.clientWidth || 360;
    const h = this.root.clientHeight || 780;
    return [
      (this.projVec.x * 0.5 + 0.5) * w,
      (-this.projVec.y * 0.5 + 0.5) * h,
      this.projVec.z < 1
    ];
  }

  updateHUD(force = false) {
    const shownCoins = Math.max(0, Math.floor((this.state.coins || 0) - this.pendingVisualCoins));
    const coinsStr = formatCompact(shownCoins);
    if (force || coinsStr !== this.hudCache.coins) {
      this.hudCache.coins = coinsStr;
      this.el.vCoins.textContent = coinsStr;
    }
    const pct = Math.round(totalCleanRatio(this.state) * 100);
    if (force || pct !== this.hudCache.clean) {
      this.hudCache.clean = pct;
      this.el.vClean.textContent = `${pct}%`;
    }
    const rankStr = this.save.rank ? `#${this.save.rank}` : (this.state.weeklyShine > 0 ? formatCompact(this.state.weeklyShine) : '#-');
    if (force || rankStr !== this.hudCache.rank) {
      this.hudCache.rank = rankStr;
      this.el.vRank.textContent = rankStr;
    }
    const goal = currentGoal(this.state);
    const goalText = this.formatGoalText(goal);
    if (force || goalText !== this.hudCache.goal) {
      this.hudCache.goal = goalText;
      this.el.vGoal.textContent = goalText;
    }
    const sPct = this.surgeTimer > 0 ? Math.round((this.surgeTimer / this.cfg.surge.duration) * 100)
      : Math.round((this.state.surgeCharge / this.cfg.surge.maxCharge) * 100);
    const ready = this.state.surgeCharge >= this.cfg.surge.maxCharge && this.surgeTimer <= 0;
    if (force || sPct !== this.hudCache.surgePct || ready !== this.hudCache.surgeReady) {
      this.hudCache.surgePct = sPct;
      this.hudCache.surgeReady = ready;
      this.el.surgeFill.style.transform = `scaleX(${clamp(sPct / 100, 0, 1)})`;
      this.el.btnSurge.classList.toggle('ready', ready);
    }
    const canBuyAny = UPGRADES.some((u) => {
      const lv = this.state.upgrades[u.id] ?? (u.id === 'helper' ? 0 : 1);
      return lv < u.maxLv && (this.state.coins || 0) >= upgradeCost(u.id, lv);
    });
    if (force || canBuyAny !== this.hudCache.upgradeHot) {
      this.hudCache.upgradeHot = canBuyAny;
      this.el.btnUp.classList.toggle('hi', canBuyAny);
    }
  }

  updateFTUE(goal, goalPos) {
    if (this.mode !== 'play' || this.state.ftueDone || this.activeModal) {
      if (!this.el.ftue.hidden) this.el.ftue.hidden = true;
      return;
    }
    const step = goal.ftueStep;
    if (step > 2) {
      this.state.ftueDone = true;
      this.el.ftue.hidden = true;
      return;
    }
    if (this.el.ftue.hidden) this.el.ftue.hidden = false;
    if (step === 2) {
      const fx = Math.round(this.btnUpCenter[0]);
      const fy = Math.round(this.btnUpCenter[1]);
      if (fx !== this.hudCache.fx || fy !== this.hudCache.fy) {
        this.hudCache.fx = fx; this.hudCache.fy = fy;
        this.el.ftueRing.style.left = `${fx}px`;
        this.el.ftueRing.style.top = `${fy}px`;
        this.el.ftue.style.setProperty('--fx', `${fx}px`);
        this.el.ftue.style.setProperty('--fy', `${fy}px`);
      }
      const txt = this.t('ftueUpgrade');
      if (txt !== this.hudCache.ftueHint) {
        this.hudCache.ftueHint = txt;
        this.el.ftueText.textContent = txt;
      }
      return;
    }
    if (goalPos) {
      const [sx, sy, inFront] = this.projectToScreen(goalPos[0], goalPos[1], goalPos[2]);
      const w = this.root.clientWidth || 360;
      const h = this.root.clientHeight || 780;
      const u = clamp(w / 370, 1, 2);
      const px = Math.round(inFront ? clamp(sx, 58 * u, w - 58 * u) : (sx < w / 2 ? w - 58 * u : 58 * u));
      const py = Math.round(inFront ? clamp(sy, 110 * u, h - 165 * u) : h - 165 * u);
      if (px !== this.hudCache.fx || py !== this.hudCache.fy) {
        this.hudCache.fx = px; this.hudCache.fy = py;
        this.el.ftueRing.style.left = `${px}px`;
        this.el.ftueRing.style.top = `${py}px`;
        this.el.ftue.style.setProperty('--fx', `${px}px`);
        this.el.ftue.style.setProperty('--fy', `${py}px`);
      }
      const hintKey = step === 0 ? (goal.kind === 'pet' ? 'ftueWash' : 'ftueWashZone') : 'ftueBuild';
      const txt = this.t(hintKey);
      if (txt !== this.hudCache.ftueHint) {
        this.hudCache.ftueHint = txt;
        this.el.ftueText.textContent = txt;
      }
    }
  }

  /** Resolves solid hero collision against all 8 attraction pedestals and the Upgrade Kiosk. */
  resolveHeroObstacles(x, z) {
    let hx = x;
    let hz = z;
    for (const zDef of ZONES) {
      const dx = hx - zDef.center[0];
      const dz = hz - zDef.center[2];
      const d = Math.hypot(dx, dz) || 0.01;
      const minR = 4.15;
      if (d < minR) {
        hx = zDef.center[0] + (dx / d) * minR;
        hz = zDef.center[2] + (dz / d) * minR;
      }
    }
    const kdx = hx - KIOSK_POS[0];
    const kdz = hz - KIOSK_POS[2];
    const kd = Math.hypot(kdx, kdz) || 0.01;
    if (kd < 1.85) {
      hx = KIOSK_POS[0] + (kdx / kd) * 1.85;
      hz = KIOSK_POS[2] + (kdz / kd) * 1.85;
    }
    const bound = this.cfg.world.walkBound;
    const r = Math.hypot(hx, hz);
    if (r > bound) {
      hx = (hx / r) * bound;
      hz = (hz / r) * bound;
    }
    return [hx, hz];
  }

  stepGameplay(dt) {
    if (!this.world.deferredBuilt && this.frameCounter >= 2) {
      this.world.buildDeferredZones(this.state);
    }
    if (this.hasInteracted && !this.activeModal) this.sessionSec += dt;
    if (this.postModalCooldown > 0) this.postModalCooldown = Math.max(0, this.postModalCooldown - dt);
    if (this.softLockGoldenCooldown > 0) this.softLockGoldenCooldown = Math.max(0, this.softLockGoldenCooldown - dt);

    // Delayed Restore Card opens AFTER player sees the 3D rebuild celebration beat!
    if (this.pendingRestoreCard) {
      this.pendingRestoreCard.timer -= dt;
      if (this.pendingRestoreCard.timer <= 0 && !this.activeModal) {
        const zDef = this.pendingRestoreCard.zoneDef;
        this.pendingRestoreCard = null;
        this.openRestoreCard(zDef);
      }
    }

    const stats = playerStats(this.state, this.cfg, this.surgeTimer > 0);
    if (this.surgeTimer > 0) this.surgeTimer = Math.max(0, this.surgeTimer - dt);

    let mx = this.stick.active ? this.stick.dx : 0;
    let mz = this.stick.active ? this.stick.dy : 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) mz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) mz += 1;

    if (mx !== 0 || mz !== 0) {
      this.tapTarget = null;
      const len = Math.hypot(mx, mz);
      if (len > 1) { mx /= len; mz /= len; }
    } else if (this.tapTarget) {
      const dx = this.tapTarget[0] - this.world.heroX;
      const dz = this.tapTarget[1] - this.world.heroZ;
      const d = Math.hypot(dx, dz);
      if (d < 0.35) {
        this.tapTarget = null;
      } else {
        mx = dx / d;
        mz = dz / d;
      }
    }

    const moving = Math.hypot(mx, mz) > 0.05;
    if (moving && !this.activeModal) {
      const [hx, hz] = this.resolveHeroObstacles(
        this.world.heroX + mx * stats.speed * dt,
        this.world.heroZ + mz * stats.speed * dt
      );
      this.world.heroX = hx;
      this.world.heroZ = hz;
      const targetYaw = Math.atan2(mx, mz);
      let diff = targetYaw - this.world.heroYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.world.heroYaw += diff * Math.min(1, dt * 12);
      this.world.heroSpeed01 = Math.min(1, Math.hypot(mx, mz));
    } else {
      this.world.heroSpeed01 *= Math.max(0, 1 - dt * 10);
    }

    // Walking right up to the 3D Upgrade Kiosk opens Upgrades directly (cooldown resets when walking away).
    const kioskDist = Math.hypot(this.world.heroX - KIOSK_POS[0], this.world.heroZ - KIOSK_POS[2]);
    if (kioskDist < 2.65 && !this.kioskVisited && !this.activeModal && this.hasInteracted && this.postModalCooldown <= 0) {
      this.kioskVisited = true;
      this.sound.playTap();
      this.openUpgradesModal();
    } else if (kioskDist > 3.9) {
      this.kioskVisited = false;
    }

    // Find nearest dirty target (prefer forward arc when moving so spray never shoots backwards through torso).
    let target = null;
    let bestScore = Infinity;
    const fwdX = Math.sin(this.world.heroYaw);
    const fwdZ = Math.cos(this.world.heroYaw);
    for (const pet of this.world.pets) {
      if (pet.rescued) continue;
      const dx = pet.x - this.world.heroX;
      const dz = pet.z - this.world.heroZ;
      const d = Math.hypot(dx, dz);
      if (d >= stats.range) continue;
      const dot = d > 0.1 ? (dx * fwdX + dz * fwdZ) / d : 1;
      if (moving && dot < -0.35 && d > 1.8) continue;
      const sc = d - dot * 0.6;
      if (sc < bestScore) { bestScore = sc; target = { type: 'pet', obj: pet, x: pet.x, y: 0.72, z: pet.z }; }
    }
    if (!target) {
      for (const p of this.world.mudPatches) {
        if (p.cleaned) continue;
        const dx = p.x - this.world.heroX;
        const dz = p.z - this.world.heroZ;
        const d = Math.hypot(dx, dz);
        if (d >= stats.range) continue;
        const dot = d > 0.1 ? (dx * fwdX + dz * fwdZ) / d : 1;
        if (moving && dot < -0.35 && d > 1.8) continue;
        const sc = d - dot * 0.6;
        if (sc < bestScore) { bestScore = sc; target = { type: 'mud', obj: p, x: p.x, y: p.y + 0.15, z: p.z }; }
      }
    }

    const spraying = Boolean(target && this.hasInteracted && !this.activeModal);
    if (spraying) {
      const aimYaw = Math.atan2(target.x - this.world.heroX, target.z - this.world.heroZ);
      let diff = aimYaw - this.world.heroYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.world.heroYaw += diff * Math.min(1, dt * (moving ? 5.5 : 10));

      const nPos = this.world.nozzleWorldPos();
      this.vfx.updateJet(true, nPos.x, nPos.y, nPos.z, target.x, target.y, target.z, stats.width * 0.72, this.surgeTimer > 0);
      if (this.frameCounter % 3 === 0) this.vfx.burstSpray(target.x, target.y, target.z, this.surgeTimer > 0);

      let progress01 = 0;
      if (target.type === 'pet') {
        const pet = target.obj;
        pet.clean = Math.min(1, pet.clean + stats.power * 0.42 * dt);
        progress01 = pet.clean;
        if (this.state.pets[pet.id]) this.state.pets[pet.id].clean = pet.clean;
        pet.mudGroup.scale.setScalar(Math.max(0.01, 1 - pet.clean));
        if (pet.clean >= 1 && !pet.rescued) this.completePetRescue(pet);
      } else {
        let mudChanged = false;
        const splashR = stats.width * 1.1;
        for (const p of this.world.mudPatches) {
          if (p.cleaned) continue;
          if (Math.hypot(p.x - target.x, p.z - target.z) <= splashR) {
            p.hp -= stats.power * 0.95 * dt;
            progress01 = Math.max(progress01, 1 - p.hp);
            mudChanged = true;
            if (p.hp <= 0) this.completeMudPatch(p);
          }
        }
        if (mudChanged) this.world.syncMudInstances();
      }
      this.sound.setSpraying(true, progress01, this.surgeTimer > 0);
    } else {
      this.vfx.updateJet(false, 0, 0, 0, 0, 0, 0, 1, false);
      this.sound.setSpraying(false, 0, false);
    }

    // Helper Bot washes nearby mud patches automatically once unlocked (pauses cleanly when any modal is open).
    if (stats.helperCount > 0 && this.hasInteracted && !this.activeModal) {
      this.helperTimer += dt;
      if (this.helperTimer >= Math.max(0.45, 1.3 - stats.helperCount * 0.22)) {
        this.helperTimer = 0;
        let near = null, nd = 5.8;
        for (const p of this.world.mudPatches) {
          if (p.cleaned) continue;
          const d = Math.hypot(p.x - this.world.bot.x, p.z - this.world.bot.z);
          if (d < nd) { nd = d; near = p; }
        }
        if (near) {
          near.hp -= 0.55;
          this.vfx.burstSpray(near.x, near.y + 0.15, near.z, false);
          if (near.hp <= 0) this.completeMudPatch(near);
          this.world.syncMudInstances();
        }
      }
    }

    // Check Build Pads across all 8 zones; also guard against coin soft-lock with Golden Mud bonus patches.
    let visiblePad = null;
    let bestPadDist = 26;
    const hasActiveGolden = this.world.goldenPatches.some((p) => !p.cleaned);
    for (const zDef of ZONES) {
      const zs = this.state.zones[zDef.id];
      const ps = this.world.padStates[zDef.id];
      if (zs.built) continue;
      const ready = zs.cleaned >= zs.total;
      const d = Math.hypot(this.world.heroX - zDef.padPos[0], this.world.heroZ - zDef.padPos[2]);
      if (ready && d < bestPadDist) {
        bestPadDist = d;
        visiblePad = zDef;
      }
      if (ready && d < 2.25 && this.state.coins >= zDef.buildCost && !this.activeModal) {
        ps.progress = Math.min(1, ps.progress + this.cfg.player.buildRate * dt);
        if (ps.progress >= 1) this.completeZoneBuild(zDef);
      } else {
        ps.progress = Math.max(0, ps.progress - dt * 1.4);
        if (ready && d < 6 && this.state.coins < zDef.buildCost && !hasActiveGolden && this.softLockGoldenCooldown <= 0 && this.hasInteracted) {
          this.softLockGoldenCooldown = 5.0;
          this.world.spawnGoldenMud(3, zDef.padPos);
          this.queueToast(this.t('goldenToast'));
        }
      }
    }

    // Repeatable Golden Storm loop once all 8 zones are rebuilt & all 24 pets are happy (never stops dead!).
    const goal = currentGoal(this.state);
    if (goal.kind === 'storm' && !hasActiveGolden && this.hasInteracted) {
      startNextStormWave(this.state);
      this.world.spawnGoldenMud(GOLDEN_STORM_PATCHES, [0, 0, -4.6]);
      this.queueToast(this.t('stormToast'));
      this.save.scheduleSave(this.state);
      this.updateHUD(true);
    }

    // Position floating Build! label over nearest ready pad (clamped inside viewport horizontally & vertically).
    if (visiblePad && !this.activeModal) {
      const [px, py, inFront] = this.projectToScreen(visiblePad.padPos[0], 1.2, visiblePad.padPos[2]);
      if (inFront) {
        const w = this.root.clientWidth || 360;
        const h = this.root.clientHeight || 780;
        this.el.padTag.hidden = false;
        this.el.padTag.style.left = `${clamp(px, 52, w - 52)}px`;
        this.el.padTag.style.top = `${clamp(py, 96, h - 96)}px`;
        const costStr = visiblePad.buildCost > 0 ? ` (${visiblePad.buildCost})` : '';
        this.el.padTag.textContent = `${this.t('build')}${costStr}`;
      } else {
        this.el.padTag.hidden = true;
      }
    } else {
      this.el.padTag.hidden = true;
    }

    // Offer Daily Gift cleanly: never interrupts 0-40 s for new players, never cancels frame-1 drag, never stacks back-to-back.
    const dailyDelay = this.startedWithBuiltZone ? 12 : 40;
    if (!this.dailyOffered && this.hasInteracted && builtZoneCount(this.state) >= 1
      && this.sessionSec >= dailyDelay && this.postModalCooldown <= 0
      && !this.pendingRestoreCard && !this.activeModal && canClaimDaily(this.state, new Date())) {
      this.dailyOffered = true;
      this.openDailyModal();
    }

    this.world.step(dt, this.state, spraying);
    this.vfx.step(dt, this.world.heroX, 0, this.world.heroZ, stats.magnet, (val) => {
      if (val > 0) {
        this.pendingVisualCoins = Math.max(0, this.pendingVisualCoins - val);
        this.sound.playCoin();
        this.updateHUD();
        this.refreshUpgradeButtons();
      }
    });
    this.sound.tick(dt, this.mode === 'play');

    const gPos = this.goalWorldPos(goal);
    this.world.updateTrail(this.mode === 'play' ? gPos : null);
    this.updateFTUE(goal, gPos);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.el.toast.hidden = true;
    } else if (this.toastQueue.length && !this.activeModal) {
      this.el.toast.textContent = this.toastQueue.shift();
      this.el.toast.hidden = false;
      this.toastTimer = 1.8;
    }

    // Smooth camera follow + hero-safe cinematic beat framing (keeps hero inside viewport across all 8 zones!).
    let tx = this.world.heroX;
    let tz = this.world.heroZ;
    let zoom = 1;
    let wantVigOp = '0';
    if (this.vfx.activeBeat) {
      const b = this.vfx.activeBeat;
      const env = Math.sin((b.elapsed / b.dur) * Math.PI);
      tx = this.world.heroX + (b.x - this.world.heroX) * 0.24 * env;
      tz = this.world.heroZ + (b.z - this.world.heroZ) * 0.24 * env;
      const safeZoom = Math.max(0.88, b.zoom);
      zoom = 1 - (1 - safeZoom) * env;
      this.vignette.style.background = b.tint || 'radial-gradient(circle,transparent 56%,rgba(255,213,79,.11) 100%)';
      wantVigOp = (0.9 * env).toFixed(3);
    }
    if (wantVigOp !== this.hudCache.vignetteOp) {
      this.hudCache.vignetteOp = wantVigOp;
      this.vignette.style.opacity = wantVigOp;
    }
    const [sx, sy] = this.vfx.shakeOffset();
    const wantX = tx + sx;
    const wantY = this.cfg.camera.offsetY * zoom + sy;
    const wantZ = tz + this.cfg.camera.offsetZ * zoom;
    const k = 1 - Math.exp(-this.cfg.camera.followDamp * dt);
    this.camPos.x += (wantX - this.camPos.x) * k;
    this.camPos.y += (wantY - this.camPos.y) * k;
    this.camPos.z += (wantZ - this.camPos.z) * k;
    this.camLook.x += (tx - this.camLook.x) * k;
    this.camLook.z += ((tz + this.cfg.camera.lookAheadZ) - this.camLook.z) * k;
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  completeMudPatch(patch) {
    patch.cleaned = true;
    patch.hp = 0;
    this.state.totalCleaned++;
    this.state.surgeCharge = Math.min(this.cfg.surge.maxCharge, this.state.surgeCharge + this.cfg.surge.chargePerPatch);

    let coinVal = this.cfg.rewards.patchCoins;
    let shineVal = this.cfg.rewards.patchShine;
    if (patch.isGolden) {
      const built = Math.max(1, builtZoneCount(this.state));
      const refZone = ZONES[Math.min(ZONES.length - 1, built)];
      coinVal = this.scaledPatchCoins(refZone) * this.cfg.rewards.goldenMul;
      shineVal = this.cfg.rewards.goldenShine;
      this.state.stormCleaned = Math.min(GOLDEN_STORM_PATCHES, (this.state.stormCleaned || 0) + 1);
      this.vfx.burstRescue(patch.x, patch.y + 0.1, patch.z);
    } else {
      const zDef = ZONES.find((z) => z.id === patch.zoneId);
      const zs = this.state.zones[patch.zoneId];
      if (zs) zs.cleaned = Math.min(zs.total, zs.cleaned + 1);
      coinVal = this.scaledPatchCoins(zDef);
      this.vfx.burstMud(patch.x, patch.y, patch.z, 8);
    }

    addShine(this.state, shineVal, new Date());
    this.awardCoins(coinVal, patch.x, patch.y, patch.z, patch.isGolden ? 3 : 1);
    this.sound.playPop();
    this.save.haptic('tap');
    this.save.submitScore(this.state.weeklyShine, (r) => this.onRankUpdate(r), false);
    this.save.scheduleSave(this.state);
    this.updateHUD();
  }

  completePetRescue(pet) {
    pet.rescued = true;
    pet.clean = 1;
    pet.mudGroup.visible = false;
    pet.celebrateTimer = 3.2;
    if (this.state.pets[pet.id]) {
      this.state.pets[pet.id].rescued = true;
      this.state.pets[pet.id].clean = 1;
    }
    const zDef = ZONES.find((z) => z.id === pet.zoneId);
    const coins = this.scaledPetCoins(zDef, pet.hero);
    addShine(this.state, this.cfg.rewards.petShine, new Date());
    this.awardCoins(coins, pet.x, 0.5, pet.z, 5);
    this.world.heroWave = 1;
    this.vfx.burstRescue(pet.x, 0.4, pet.z);
    this.vfx.queueBeat(pet.x, pet.z, 0.95, 0.88, 2, 'radial-gradient(circle,transparent 56%,rgba(255,140,185,.11) 100%)');
    this.sound.playPetRescue();
    this.save.haptic('success');
    this.queueToast(`${this.t('rescued')} ${this.t('p_' + pet.id)}`);
    this.save.submitScore(this.state.weeklyShine, (r) => this.onRankUpdate(r), true);
    this.save.scheduleSave(this.state);
    this.updateHUD(true);
  }

  completeZoneBuild(zoneDef) {
    const zs = this.state.zones[zoneDef.id];
    const zw = this.world.zones[zoneDef.id];
    if (zs.built) return;
    this.state.coins = Math.max(0, this.state.coins - zoneDef.buildCost);
    zs.built = true;
    this.world.padStates[zoneDef.id].visible = false;
    if (zw) {
      zw.built = true;
      zw.buildAnim = 0.01;
      if (zw.jets) zw.jets.visible = true;
    }
    if (!this.state.ftueDone && this.state.ftueStep < 2) this.state.ftueStep = 2;
    addShine(this.state, zoneDef.shinePoints, new Date());
    this.awardCoins(this.scaledZoneReward(zoneDef), zoneDef.center[0], 0.8, zoneDef.center[2], 8);
    this.world.heroWave = 1;
    this.vfx.burstRestore(zoneDef.center[0], 0.8, zoneDef.center[2]);
    this.vfx.queueBeat(zoneDef.center[0], zoneDef.center[2], 1.25, 0.88, 3, 'radial-gradient(circle,transparent 54%,rgba(77,208,225,.11) 100%)');
    this.sound.playRestore();
    this.save.haptic('success');
    this.queueToast(`${this.t('restored')} ${this.t('z_' + zoneDef.id)}`);
    this.save.submitScore(this.state.weeklyShine, (r) => this.onRankUpdate(r), true);
    this.save.scheduleSave(this.state);
    this.updateHUD(true);
    // Let the 3D rebuild celebration beat play out visibly before presenting the Before & After card.
    this.pendingRestoreCard = { zoneDef, timer: 1.15 };
  }

  stepAdaptiveQuality(rawDt) {
    if (rawDt <= 0 || rawDt > 0.5) return;
    this.fpsWindow.push(1 / rawDt);
    if (this.fpsWindow.length < 45) return;
    const avg = this.fpsWindow.reduce((a, b) => a + b, 0) / this.fpsWindow.length;
    this.fpsWindow.length = 0;
    let next = this.qualityTier;
    if (avg < this.cfg.quality.fpsDropThreshold) {
      next = this.qualityTier === 'high' ? 'med' : 'low';
    } else if (avg > this.cfg.quality.fpsRecoverThreshold && this.qualityTier === 'low') {
      next = 'med';
    }
    if (next !== this.qualityTier) {
      this.qualityTier = next;
      this.vfx.setQualityCap(next);
      this.handleResize();
    }
  }

  loop(now) {
    if (this.destroyed) return;
    this.rafId = requestAnimationFrame((t) => this.loop(t));
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.stepAdaptiveQuality(rawDt);
    if (this.vfx.hitStop <= 0) {
      this.stepGameplay(dt);
    } else {
      this.vfx.hitStop = Math.max(0, this.vfx.hitStop - dt);
    }

    this.frameCounter++;
    const refreshEvery = this.qualityTier === 'low' ? 4 : this.cfg.quality.shadowRefreshFrames;
    if (this.frameCounter % refreshEvery === 0) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('blur', this.onBlurBound);
    document.removeEventListener('visibilitychange', this.onHideBound);
    window.removeEventListener('pagehide', this.onHideBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
      this.canvas.removeEventListener('lostpointercapture', this.onBlurBound);
    }
    this.save.dispose();
    this.sound.dispose();
    this.vfx.dispose();
    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.map) m.map.dispose();
          m.dispose();
        }
      }
    });
    try { this.renderer.forceContextLoss(); } catch (e) { /* headless context */ }
    this.renderer.dispose();
    if (this.canvas && this.canvas.parentNode) {
      const fresh = document.createElement('canvas');
      fresh.id = 'cv';
      this.canvas.replaceWith(fresh);
      this.canvas = fresh;
    }
  }
}

let activeGame = null;
let pendingGo = null;

/** Host entry point: run('play') or run('edit'); safe when called more than once. */
function run(mode) {
  if (activeGame) { activeGame.destroy(); activeGame = null; }
  window.__runCalled = true;
  const isEdit = mode === 'edit';
  if (isEdit && typeof lib !== 'undefined' && lib.showGameParameters) {
    try {
      lib.showGameParameters({
        name: 'Wash Island',
        params: {
          'Run Speed': { key: 'player.baseSpeed', type: 'slider', min: 4.5, max: 9.5, step: 0.2 },
          'Spray Power': { key: 'player.basePower', type: 'slider', min: 0.8, max: 3.0, step: 0.1 },
          'Reward Coins': { key: 'rewards.patchCoins', type: 'slider', min: 4, max: 16, step: 1 }
        }
      });
    } catch (e) { /* optional */ }
  }
  const go = () => {
    if (activeGame) { activeGame.destroy(); activeGame = null; }
    const root = document.getElementById('app');
    try {
      activeGame = new WashIslandApp(root, mergeCfg(DEFAULT_CFG, window.gameConfig), isEdit ? 'edit' : 'play');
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
  if (window.THREE) {
    go();
  } else {
    window.removeEventListener('three-ready', pendingGo);
    pendingGo = go;
    window.addEventListener('three-ready', go, { once: true });
  }
}

window.run = run;

// dev:start
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('local') && !window.lib) {
  const store = { state: window.__preset || window.__saved || null };
  window.lib = {
    showGameParameters() {},
    log() {},
    getUserGameState: async () => ({ state: store.state }),
    saveUserGameState: async (s) => { store.state = s; (window.__writes = window.__writes || []).push(s); },
    addPlayerScoreToLeaderboard: async (score) => ({ userRank: Math.max(1, 50 - Math.floor(score / 40)) }),
    getTopNEntriesFromLeaderboard: async () => ({
      userRank: 12,
      entries: [
        { rank: 1, username: 'CoralHero', score: 4850 },
        { rank: 2, username: 'SunnyPup', score: 3420 },
        { rank: 3, username: 'WaveRider', score: 2190 }
      ]
    }),
    share: async (payload) => { (window.__shares = window.__shares || []).push(payload); },
    shouldUseTouchControls: () => matchMedia('(pointer: coarse)').matches,
    haptics: { play() {}, start() {}, stop() {} }
  };
  fetch('./game_config.json').then((r) => r.json()).then((c) => {
    window.gameConfig = c;
    run(new URLSearchParams(location.search).get('mode') || 'play');
  });
}
// dev:end
