// PROTOTYPE - NOT FOR PRODUCTION
// Kitty Winter Skate: 3D Snow Park. App shell: renderer, fixed-step loop, touch and keyboard input, follow camera with
// cinematic beats, pickups and quests, HUD, spotlight tutorial, modals (Quests, Gear, Rank, Vault), save and leaderboard.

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
import { GhostSkaters, SnowPark } from './kws-world.js';
import { Skater } from './kws-chibi.js';
import { VFX } from './kws-vfx.js';

const DT = 1 / 60;
const NF = new Intl.NumberFormat('en-US'); // one formatter: toLocaleString builds a new one per call
const fmt = (n) => NF.format(Math.round(n));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const BIG = { backflip: 1, dbackflip: 1, aurora: 1, impossible: 1 };
const ICON = {
  coin: '<circle cx="12" cy="12" r="9" fill="#ffca28" stroke="#fff3b0" stroke-width="2"/><path d="M12 7v10M9 9.5h4.5a2 2 0 0 1 0 4H10a2 2 0 0 0 0 4h4.5" stroke="#8a5a00" stroke-width="1.8" fill="none"/>',
  trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0z" fill="#ffca28"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" stroke="#ffca28" stroke-width="2" fill="none"/><path d="M10 14h4l1 4H9z" fill="#ffe066"/><rect x="7" y="18" width="10" height="3" rx="1" fill="#ffca28"/>',
  list: '<rect x="4" y="3" width="16" height="18" rx="3" fill="#7ce8ff"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#133554" stroke-width="2"/>',
  shirt: '<path d="M8 3l4 2 4-2 5 4-3 3-2-1v12H8V9L6 10 3 7z" fill="#ff7eb3"/>',
  sound: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="#7ce8ff"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13" stroke="#7ce8ff" stroke-width="2" fill="none"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="#8fb3cc"/><path d="M16 9l5 6M21 9l-5 6" stroke="#ff6b57" stroke-width="2.2"/>',
  globe: '<circle cx="12" cy="12" r="9" fill="none" stroke="#7ce8ff" stroke-width="2"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" stroke="#7ce8ff" stroke-width="1.6" fill="none"/>',
  gem: '<path d="M6 4h12l4 6-10 11L2 10z" fill="#b9a6ff"/><path d="M2 10h20M9 4l3 17 3-17" stroke="#fff" stroke-width="1.2" fill="none" opacity=".7"/>',
  bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6z" fill="#ffe066"/>',
  up: '<path d="M12 3l8 9h-5v9H9v-9H4z" fill="#fff"/>',
  rail: '<path d="M3 15h18" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M7 15v5M17 15v5" stroke="#fff" stroke-width="2"/><rect x="6" y="8" width="12" height="3" rx="1.5" fill="#ffe066"/>'
};
/**
 * Menu-button tap that works in every finger mode: fires on a matching pointerup inside the button (held fingers get no
 * click), or on click (mouse, keyboard, and the lost-lift shim when no lift ever comes); the second of the pair is dropped.
 * Returns an unbind function.
 */
let lastTap = -1e9; // shared: a click that a layout change retargets onto another button is still the same tap
function onTap(el, fn) {
  let down = null;
  const fire = (e) => { down = null; const t = performance.now(); if (t - lastTap < 450) return; lastTap = t; fn(e); };
  const pd = (e) => { down = e.pointerId; };
  const pu = (e) => {
    if (down === null || e.pointerId !== down) return; down = null;
    const r = el.getBoundingClientRect();
    if (e.clientX >= r.left - 12 && e.clientX <= r.right + 12 && e.clientY >= r.top - 12 && e.clientY <= r.bottom + 12) fire(e);
  };
  const pc = () => { down = null; };
  el.addEventListener('pointerdown', pd); el.addEventListener('pointerup', pu); el.addEventListener('pointercancel', pc); el.addEventListener('click', fire);
  return () => { el.removeEventListener('pointerdown', pd); el.removeEventListener('pointerup', pu); el.removeEventListener('pointercancel', pc); el.removeEventListener('click', fire); };
}
const svg = (k) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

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
    this.camYaw = 0; this.prevYaw = 0; this.goalT = null;

    // state
    this.s = createState(); this.bridge = new SaveBridge();
    setLang(detectLang()); this.s.lang = '';
    ensureDaily(this.s, Date.now());

    // renderer
    const coarse = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    this.quality = cores <= 4 || mem <= 3 ? 'low' : coarse ? 'med' : 'high';
    this.canvas = root.querySelector('#cv');
    const r = this.renderer = new T3.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = T3.SRGBColorSpace; r.toneMapping = T3.ACESFilmicToneMapping; r.toneMappingExposure = cfg.quality.exposure;
    r.shadowMap.enabled = true; r.shadowMap.type = T3.PCFShadowMap; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true;
    this.dprCap = { high: cfg.quality.maxDprHigh, med: cfg.quality.maxDprMed, low: cfg.quality.maxDprLow }[this.quality];
    this.scene = new T3.Scene(); const L = cfg.look; this.scene.fog = new T3.Fog(L.fogColor, L.fogNear, L.fogFar);
    this.camera = new T3.PerspectiveCamera(cfg.camera.fov, 1, 0.3, 400);
    this.scene.add(new T3.HemisphereLight(L.hemiSky, L.hemiGround, L.hemiIntensity));
    const sun = this.sun = new T3.DirectionalLight(L.sunColor, L.sunIntensity); sun.castShadow = true;
    const sz = this.quality === 'low' ? 512 : 1024; sun.shadow.mapSize.set(sz, sz);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 80 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    this.scene.add(sun, sun.target);

    // world
    this.W = makeWorld();
    this.park = new SnowPark(this.scene, this.W, this.quality, L.haloOpacity);
    this.ghosts = new GhostSkaters(this.scene, this.W);
    this.sk = createSkater(SPAWN);
    this.skater = new Skater(this.scene, this.s.equipped);
    this.vfx = new VFX(this.scene, this.quality);
    this.audio = new SoundEngine();
    this.mods = playerMods(this.s);
    this.v3 = new T3.Vector3(); this.camPos = new T3.Vector3(SPAWN.x, SPAWN.y + 5, SPAWN.z - 9); this.camLook = new T3.Vector3(SPAWN.x, SPAWN.y + 1, SPAWN.z + 3);
    this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);

    this.buildHud();
    this.applyState(false);
    this.resize();
    this.on(window, 'resize', () => this.resize());
    // fonts arrive after the first picture: re-fit the pill labels once they swap in
    if (document.fonts) this.on(document.fonts, 'loadingdone', () => { const lbl = (b) => b.querySelector('.lbl'), e = this.el; for (const b of [e.coins, e.rank, e.vault, e.quests, e.gear, e.snd, e.lang]) this.fit(lbl(b)); });
    this.on(document, 'visibilitychange', () => this.onVisibility());
    if (!this.edit) {
      this.bindInput();
      this.bridge.loadInto(() => this.s, (m) => { this.s = m; this.applyState(true); this.welcomeBack(); if (m.weeklyScore > 0) this.bridge.getLeaderboard(1, (r) => this.setRank(r, true)).catch(() => {}); }); // the Rank pill shows the saved week's rank, not Go
    } else this.hud.classList.add('edit');
    window.__started = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  on(el, ev, fn, opt) { el.addEventListener(ev, fn, opt); this.offs.push(() => el.removeEventListener(ev, fn, opt)); }

  /** Re-applies a (possibly merged) save: language, zones, gear, mute, tutorial. */
  applyState(merged) {
    const s = this.s;
    if (s.lang) setLang(s.lang);
    this.root.dir = isRTL() ? 'rtl' : 'ltr';
    for (const z of [2, 3]) { const lk = !s.zonesUnlocked.includes(z); if (this.W.locked[z] !== lk) { this.W.locked[z] = lk; this.park.setLocked(z, lk, false); } }
    if (merged) this.skater.setGear(s.equipped);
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
    ${btn('btn-rank', 'trophy', 1)}
    ${btn('btn-vault', 'gem', 1)}
    <div class="pill frenzy" id="p-frenzy" hidden>${svg('bolt')}<span class="stack"><span class="lbl"></span><span class="val"></span></span></div>
  </div>
  <div class="mid">
    <div class="goal" id="goal"><i class="goal-dot"></i><span class="goal-t"></span></div>
    <div class="meow" id="meow"><b>M</b><b>E</b><b>O</b><b>W</b><span class="num"></span></div>
  </div>
  <div class="col">${btn('btn-quests', 'list')}${btn('btn-gear', 'shirt')}${btn('btn-snd', 'sound')}${btn('btn-lang', 'globe')}</div>
</div>
<div class="act">
  <button id="btn-boost"><span class="fill"></span><span class="in">${svg('bolt')}<span class="t"></span></span></button>
  <button id="btn-grind">${svg('rail')}<span class="t"></span></button>
  <button id="btn-jump">${svg('up')}<span class="t"></span></button>
</div>
<div class="combo" id="combo" hidden><div class="tn"></div><div class="tc num"></div></div>
<div class="toast" id="toast" hidden><span class="tt"></span><button class="sh" id="btn-share-t" hidden></button></div>
<div class="stick" id="stick" hidden><div class="stick-knob"></div></div>
<div class="tag" hidden></div><div class="tag" hidden></div><div class="tag" hidden></div>
<div class="edge" id="edge" hidden><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#ffca28" stroke="#fff" stroke-width="3"/><path d="M13 13l11 7-11 7z" fill="#102b46"/></svg></div>
<div class="ftue-layer" id="ftue" hidden><div class="ftue-ring"></div><div class="ftue-card"><span class="st num"></span><span class="tx"></span><button class="ftue-skip" id="btn-skip"></button></div></div>
<div id="modal-root"></div>`;
    const q = (sel) => h.querySelector(sel);
    this.el = {
      coins: q('#p-coins'), rank: q('#btn-rank'), vault: q('#btn-vault'), frenzy: q('#p-frenzy'), goal: q('#goal .goal-t'), meow: q('#meow'),
      quests: q('#btn-quests'), gear: q('#btn-gear'), snd: q('#btn-snd'), lang: q('#btn-lang'), boost: q('#btn-boost'), grind: q('#btn-grind'),
      jump: q('#btn-jump'), combo: q('#combo'), toast: q('#toast'), shareT: q('#btn-share-t'), stick: q('#stick'), knob: q('.stick-knob'),
      tags: [...h.querySelectorAll('.tag')], boostFill: q('#btn-boost .fill'), edge: q('#edge'), ftue: q('#ftue'), skip: q('#btn-skip'), modal: q('#modal-root')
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
    this.setT(lbl(e.coins), T('coins')); this.setT(lbl(e.rank), T('rank')); this.setT(lbl(e.vault), T('vault')); this.setT(lbl(e.frenzy), T('frenzy'));
    this.setT(lbl(e.quests), T('quests')); this.setT(lbl(e.gear), T('gear')); this.setT(lbl(e.lang), LANG_LABEL[this.langNow()]);
    this.setT(lbl(e.snd), this.s.muted ? T('muted') : T('sound'));
    e.snd.querySelector('.ico').innerHTML = ICON[this.s.muted ? 'mute' : 'sound'];
    this.setT(e.boost.querySelector('.t'), T('boost')); this.setT(e.skip, T('skip')); this.setT(e.shareT, T('share'));
    this.txt.delete(e.jump.querySelector('.t')); this.txt.delete(e.grind.querySelector('.t'));
    this.goalKey = '';
    requestAnimationFrame(() => { if (this.destroyed) return; for (const b of [e.coins, e.rank, e.vault, e.quests, e.gear, e.snd, e.lang]) this.fit(lbl(b)); });
    if (this.modalKind) this.openModal(this.modalKind, true);
  }

  langNow() { return this.s.lang || detectLang(); }

  /** Per-frame HUD values. */
  updateHud(now) {
    const s = this.s, e = this.el, sk = this.sk;
    this.setT(e.coins.querySelector('.val'), fmt(s.coins));
    this.setT(e.rank.querySelector('.val'), this.rank ? '#' + this.rank : T('go'));
    const vs = vaultStatus(s, this.cfg, now);
    e.vault.hidden = vs === 'off';
    if (vs !== 'off') {
      const mid = new Date(now); mid.setHours(24, 0, 0, 0);
      const by = s.vault.lastClaimDate === dateKey(now) ? mid.getTime() : Math.min(mid.getTime(), s.vault.armedAt + this.cfg.economy.vaultHours * 36e5);
      const left = Math.max(0, by - now);
      this.setT(e.vault.querySelector('.val'), vs === 'ready' ? T('go') : `${Math.floor(left / 36e5)}h ${Math.floor(left / 6e4) % 60}m`);
      e.vault.classList.toggle('hi', vs === 'ready');
    }
    const fr = frenzyOn(s, now);
    e.frenzy.hidden = !fr;
    if (fr) { const l = Math.ceil((s.vault.frenzyUntil - now) / 1000); this.setT(e.frenzy.querySelector('.val'), `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`); }
    if (fr !== this.mods.frenzy) this.mods = playerMods(s, fr);
    // meow letters
    e.meow.hidden = s.questsDone.includes('q1_meow');
    if (!e.meow.hidden) { const bs = e.meow.querySelectorAll('b'); LETTERS.forEach((L, i) => bs[i].classList.toggle('on', s.letters.includes(L.l))); this.setT(e.meow.querySelector('.num'), `${s.letters.length}/4`); }
    // gear pulse when something new is affordable
    if (this.frame % 20 === 0) e.gear.classList.toggle('hi', Object.keys(ITEMS).some((cat) => ITEMS[cat].some((it) => !s.owned[cat].includes(it.id) && s.coins >= itemCost(s, cat, it.id))));
    // action buttons
    const air = sk.mode === 'AIR';
    e.jump.classList.toggle('air', air);
    this.setT(e.jump.querySelector('.t'), air ? T('trick') : T('jump'));
    const nearRail = this.nearRail();
    this.setT(e.grind.querySelector('.t'), nearRail || air || sk.mode === 'GRIND' ? T('grind') : T('manual'));
    const bf = sk.boost.toFixed(2); if (bf !== this._bf) { this._bf = bf; e.boostFill.style.transform = `scaleX(${bf})`; }
    e.boost.classList.toggle('ready', sk.boost >= 1);
    // combo banner
    const live = comboPreview(sk, this.cfg.scoring.comboMultCap, this.mods.frenzy);
    const show = live > 0 || this.comboShowT > 0;
    e.combo.hidden = !show;
    if (show) { this.setT(e.combo.querySelector('.tn'), this.lastTrick); this.setT(e.combo.querySelector('.tc'), live > 0 ? `×${Math.max(1, sk.combo.uniq)} · ${fmt(live)}` : this.bankText || ''); }
    // toast
    if (!this.modalKind && this.toastQ.length) { const q = this.toastQ; this.toastQ = []; for (const m of q) this.showToast(m.text, m.cool, m.share, m.dur, m.pri); }
    if (this.toastT > 0) {
      this.toastT -= this.dtFrame;
      const live = this.toastParts ? this.toastParts.filter((p) => p.until > this.time) : [];
      if (this.toastT <= 0 || !live.length) { e.toast.hidden = true; this.toastParts = null; this.toastT = 0; }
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
  showToast(text, cool = false, share = false, dur = 2.2, pri = 1) {
    const m = { text, cool, share, pri, dur: share ? Math.max(dur, 3.6) : dur };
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
    this.toastShare = sh ? sh.share : null; e.shareT.hidden = !sh || this.edit; e.toast.hidden = false;
    this.toastT = Math.max(...parts.map((p) => p.until)) - this.time;
    const r = e.toast.getBoundingClientRect(), rr = this.root.getBoundingClientRect(); // once per change: world tags keep out of this band
    this.toastBand = [r.top - rr.top, r.bottom - rr.top, r.left - rr.left, r.right - rr.left];
  }

  /** A short message at most once per cooldown window. */
  hint(key, text, cd = 4, cool = true) {
    if ((this.msgCool[key] || 0) > this.time) return;
    this.msgCool[key] = this.time + cd; this.showToast(text, cool);
  }

  // ---------------------------------------------------------------- input
  bindInput() {
    const R = this.root, e = this.el;
    const unlock = () => this.audio.unlock();
    const dn = (ev) => {
      unlock();
      // any new press ends a tracked grind hold and a stick from the same (or a lost) finger
      if (this.grindHold && ev.pointerId === this.grindHold.id && !ev.target.closest('#btn-grind')) this.grindHold = null;
      // same finger id, or a stick that has not moved for a while (a lost finger in held mode) ends on any new press
      if (this.stick && (ev.pointerId === this.stick.id || this.time - this.stick.lastMove > 1.2)) this.endStick();
      if (this.modalKind || ev.target.closest('button') || this.edit) return;
      const rc = R.getBoundingClientRect(), x = ev.clientX - rc.left, y = ev.clientY - rc.top;
      const joy = isRTL() ? x > rc.width * 0.45 : x < rc.width * 0.55;
      if (joy) {
        this.endStick();
        this.stick = { id: ev.pointerId, x0: x, y0: y, x, y, t: this.time, lastMove: this.time, refYaw: this.camYaw };
        e.stick.style.left = x + 'px'; e.stick.style.top = y + 'px'; e.knob.style.transform = ''; e.stick.hidden = false;
      } else this.press.jump = true;
    };
    const mv = (ev) => {
      const st = this.stick; if (!st || ev.pointerId !== st.id) return;
      const rc = R.getBoundingClientRect(); st.x = ev.clientX - rc.left; st.y = ev.clientY - rc.top; st.lastMove = this.time;
      const R0 = this.stickR(), dx = st.x - st.x0, dy = st.y - st.y0, d = Math.hypot(dx, dy), k = d > R0 ? R0 / d : 1;
      e.knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    };
    const up = (ev) => {
      const st = this.stick;
      if (st && ev.pointerId === st.id) {
        if (this.time - st.t < 0.24 && Math.hypot(st.x - st.x0, st.y - st.y0) < 12) this.press.jump = true; // quick tap = jump
        this.endStick();
      }
      if (this.grindHold && ev.pointerId === this.grindHold.id) this.grindHold = null;
    };
    this.on(R, 'pointerdown', dn); this.on(R, 'pointermove', mv); this.on(R, 'pointerup', up); this.on(R, 'pointercancel', up);
    this.on(R, 'lostpointercapture', up);
    this.on(window, 'blur', () => { this.endStick(); this.grindHold = null; this.keys = {}; });
    const act = (el, fn) => this.on(el, 'pointerdown', (ev) => { el.classList.add('down'); setTimeout(() => el.classList.remove('down'), 140); fn(ev); });
    act(e.jump, () => { this.press.jump = true; });
    act(e.grind, (ev) => { this.press.grind = true; this.grindHold = { id: ev.pointerId, until: this.time + this.cfg.skate.manualMaxTime }; });
    act(e.boost, () => { this.press.boost = true; });
    const click = (el, fn) => this.offs.push(onTap(el, () => { unlock(); this.audio.play('ui'); fn(); }));
    click(e.quests, () => this.openModal('quests')); click(e.gear, () => this.openModal('gear')); click(e.rank, () => this.openModal('rank'));
    click(e.vault, () => this.openModal('vault'));
    click(e.snd, () => this.toggleMute()); click(e.lang, () => this.cycleLang());
    click(e.skip, () => this.finishFtue(true));
    click(e.shareT, () => this.share(this.toastShare));
    this.on(window, 'keydown', (ev) => {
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

  stickR() { return Math.max(36, this.root.clientWidth * 0.12); }
  endStick() { this.stick = null; this.el.stick.hidden = true; }

  /** Builds this step's input from stick, keys and button presses. */
  readInput() {
    const k = this.keys, inp = this._inp || (this._inp = { dx: 0, dz: 0, mag: 0, back: false, jump: false, grind: false, grindHeld: false, boost: false });
    let sx = 0, sy = 0, yaw = this.camYaw;
    if (this.stick) { const st = this.stick, R0 = this.stickR(); sx = (st.x - st.x0) / R0; sy = (st.y - st.y0) / R0; yaw = st.refYaw; }
    const kx = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), ky = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0);
    if (kx || ky) { sx = kx; sy = ky; yaw = this.camYaw; if (ky === 0) sy = -0.35; }
    const m = Math.min(1, Math.hypot(sx, sy));
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx, wx = rx * sx - fx * sy, wz = rz * sx - fz * sy, wl = Math.hypot(wx, wz) || 1;
    inp.dx = wx / wl; inp.dz = wz / wl; inp.mag = m < 0.12 ? 0 : m;
    inp.back = sy > 0.45 || (this.flight && this.flight.surf === WATERFALL.rampId);
    inp.jump = this.press.jump; inp.grind = this.press.grind; inp.boost = this.press.boost;
    if (this.grindHold && this.time > this.grindHold.until) this.grindHold = null;
    inp.grindHeld = !!this.grindHold || !!(k.e || k.shift);
    // tutorial step 3: rolling onto a rail grinds by itself, so a missed GRIND press never stalls the tutorial
    if (!this.s.ftueDone && this.s.ftueStep === 2 && this.sk.mode === 'GROUND' && this.nearRail()) inp.grindHeld = true;
    this.press.jump = this.press.grind = this.press.boost = false;
    return inp;
  }

  /** Edit-mode demo: rides a loop through the plaza with jumps, tricks and the rail. */
  autoInput() {
    const sk = this.sk, inp = this._inp || (this._inp = {});
    const WP = [[0, -14], [6, -4], [8, 8], [0, 20], [-12, 12], [-14, -4], [-4, -12]];
    this.wp = this.wp || 0; const [tx, tz] = WP[this.wp % WP.length];
    if (Math.hypot(tx - sk.x, tz - sk.z) < 4) this.wp++;
    const dx = tx - sk.x, dz = tz - sk.z, d = Math.hypot(dx, dz) || 1;
    Object.assign(inp, { dx: dx / d, dz: dz / d, mag: 1, back: false, boost: false, grindHeld: false, grind: false, jump: false });
    this.demoT = (this.demoT || 0) + DT;
    if (sk.mode === 'GROUND' && this.demoT > 2.6) { inp.jump = true; this.demoT = 0; }
    if (sk.mode === 'AIR' && sk.airTime > 0.15 && !sk.trick && sk.airTricks === 0) inp.jump = true;
    if (sk.mode !== 'GRIND' && this.nearRail() && sk.mode === 'GROUND') inp.grind = true;
    return inp;
  }

  // ---------------------------------------------------------------- loop
  loop(tms) {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame((t) => this.loop(t));
    if (this.paused) { this.last = tms; return; }
    let dt = Math.min(0.1, (tms - this.last) / 1000); this.last = tms;
    this.time += dt; this.frame++; this.dtFrame = dt;
    this.adaptQuality(dt);
    const now = Date.now(), frenzy = frenzyOn(this.s, now);
    if (this.slowT > 0) { this.slowT -= dt; dt *= 0.35; }
    if (this.hitStop > 0) this.hitStop -= dt;
    else if (!this.modalKind) {
      this.acc += dt; let n = 0;
      while (this.acc >= DT && n < 5) {
        const inp = this.edit ? this.autoInput() : this.readInput();
        this.prevYaw = this.sk.yaw;
        step(this.W, this.sk, inp, this.cfg, this.mods, DT, frenzy);
        this.handleEvents(frenzy);
        this.acc -= DT; n++;
        if (this.hitStop > 0) { this.acc = 0; break; }
      }
      if (n >= 5) this.acc = 0;
    }
    const sk = this.sk;
    if (sk.y < -6 || Math.abs(sk.x) > 72 || Math.abs(sk.z) > 72) this.respawn();
    if (!this.edit) { this.world(dt, now); this.updateFtue(); }
    this.comboShowT = Math.max(0, this.comboShowT - dt);
    // visuals
    const turn = wrapA(sk.yaw - this.prevYaw) / DT;
    const pushing = !!(this.stick || this.keys.w || this.keys.arrowup) && sk.speed < this.cfg.skate.baseCruiseSpeed * this.mods.speed - 0.3;
    this.skater.update(sk, dt, { turn, pushing, frenzy });
    this.ghosts.update(dt, this.time);
    const s = this.s;
    if (!this.padStates || this.frame % 10 === 0) this.padStates = UNLOCK_PADS.map((p) => (s.zonesUnlocked.includes(p.zone) ? 'open' : zoneOffer(s, this.cfg, p.zone).can ? 'ready' : 'locked'));
    const padStates = this.padStates;
    this.park.update(dt, this.time, (l) => s.letters.includes(l), (i) => s.bags.includes(i), this.trial ? this.trial.next : -1, padStates);
    if (sk.mode === 'GROUND' && sk.speed > 4 && this.frame % 2 === 0) this.vfx.spray(sk.x, sk.y, sk.z, sk.yaw, clamp(sk.speed / 16, 0, 1), frenzy || sk.boostT > 0);
    if (sk.mode === 'GRIND') this.vfx.grind(sk.x, sk.y, sk.z, sk.yaw);
    if (this.carry) this.park.cocoa.position.set(sk.x, sk.y + 2.55, sk.z);
    this.updateCamera(dt);
    this.vfx.update(dt, this.time, this.camera);
    this.audio.update(sk.speed, sk.mode === 'GROUND' || sk.mode === 'MANUAL', sk.mode === 'GRIND', sk.combo.uniq);
    if (!this.edit) { this.updateGoal(); this.updateHud(now); }
    if (this.frame < 3 || this.frame % this.cfg.quality.shadowRefreshFrames === 0) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    if (this.frame === 1 && window.__load && window.__load.done) window.__load.done(); // first picture is on screen
  }

  respawn() {
    const sk = createSkater(SPAWN); sk.boost = this.sk.boost; this.sk = sk; this.flight = null;
    if (this.carry) { this.carry = null; this.dropCocoa(true); }
  }

  adaptQuality(dt) {
    this.fpsT += dt; this.fpsN++;
    if (this.fpsT < 2.5) return;
    const fps = this.fpsN / this.fpsT; this.fpsT = 0; this.fpsN = 0;
    if (fps < this.cfg.quality.lowFps && this.dprCap > 0.75) { this.dprCap = Math.max(0.75, this.dprCap - 0.2); this.resize(); }
  }

  resize() {
    const w = this.vw = this.root.clientWidth || 360, h = this.vh = this.root.clientHeight || 780;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.dprCap));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }

  onVisibility() {
    this.paused = document.hidden;
    if (this.paused) { this.audio.suspend(); if (!this.edit) this.bridge.flush(this.s); this.endStick(); this.grindHold = null; this.keys = {}; } else this.audio.resume();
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

  updateCamera(dt) {
    const T3 = window.THREE, sk = this.sk, C = this.cfg.camera, cam = this.camera;
    const yawRate = sk.mode === 'AIR' ? 1.2 : sk.mode === 'GRIND' ? 3 : 2.4 + sk.speed * 0.08;
    const want = this.edit ? sk.yaw + Math.sin(this.time * 0.25) * 0.5 : sk.yaw;
    this.camYaw += wrapA(want - this.camYaw) * Math.min(1, dt * yawRate);
    const sp = clamp(sk.speed / 16, 0, 1), dist = C.distance + sp * 0.6 + (sk.mode === 'AIR' ? 1.2 : 0), hgt = C.height + (sk.mode === 'AIR' ? 0.8 : 0);
    const fx = Math.sin(this.camYaw), fz = Math.cos(this.camYaw);
    const px = sk.x - fx * dist, pz = sk.z - fz * dist, py = sk.y + hgt, lx = sk.x + fx * 2.2, ly = sk.y + 1.1, lz = sk.z + fz * 2.2;
    const k = Math.min(1, dt * 6);
    this.camPos.x += (px - this.camPos.x) * k; this.camPos.z += (pz - this.camPos.z) * k; this.camPos.y += (py - this.camPos.y) * Math.min(1, dt * 4);
    this.camLook.x += (lx - this.camLook.x) * Math.min(1, dt * 10); this.camLook.y += (ly - this.camLook.y) * Math.min(1, dt * 5); this.camLook.z += (lz - this.camLook.z) * Math.min(1, dt * 10);
    // keep the lens above whatever stands under it (spines, ramps, roofs)
    const gq = sampleGround(this.W, this.camPos.x, this.camPos.z, 60, this._cg || (this._cg = {}));
    if (this.camPos.y < gq.y + 1.6) this.camPos.y = gq.y + 1.6;
    cam.position.copy(this.camPos);
    const look = this.v3.copy(this.camLook);
    const b = this.curBeat;
    if (b) {
      b.t += dt; const f = b.t / b.dur, e = f < 0.25 ? f / 0.25 : f > 0.75 ? (1 - f) / 0.25 : 1, s = e * e * (3 - 2 * e);
      look.lerp((this._bv || (this._bv = new T3.Vector3())).set(b.x, b.y, b.z), s * 0.85);
      const bx = b.x - fx * 14, bz = b.z - fz * 14; cam.position.lerp(this._bv.set(bx, b.y + 7, bz), s * 0.6);
      if (f >= 1) {
        this.curBeat = null;
        this.root.querySelector('#lbox-t').classList.remove('on'); this.root.querySelector('#lbox-b').classList.remove('on');
        if (this.beatQ.length) { const n = this.beatQ.shift(); this.beat(n.x, n.y, n.z, n.dur, n.pri, n.slow); }
      }
    }
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2.5); const a = this.shake * this.shake * 0.35; cam.position.x += (Math.random() - 0.5) * a; cam.position.y += (Math.random() - 0.5) * a; }
    cam.lookAt(look);
    const fov = C.fov + (sk.boostT > 0 ? C.boostFov - C.fov : 0) + sp * 2;
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
    this.sun.position.set(sk.x - 16, sk.y + 30, sk.z - 10); this.sun.target.position.set(sk.x, sk.y, sk.z);
  }

  // ---------------------------------------------------------------- events
  handleEvents(frenzy) {
    const sk = this.sk, s = this.s, ev = sk.events;
    for (let i = 0; i < ev.length; i++) {
      const { type, a, b } = ev[i];
      switch (type) {
        case 'boost': this.audio.play('boost'); this.vfx.ring(sk.x, sk.y + 0.3, sk.z, 3, '#7ff0ff'); this.bridge.haptic('light'); break;
        case 'ollie': this.audio.play('pop'); this.vfx.pop(sk.x, sk.y, sk.z); this.flight = this.flight || { surf: sk.launchSurf && sk.launchSurf.id, back: false, ring: false, x0: sk.x }; break;
        case 'launch': this.flight = { surf: b, back: false, ring: false, x0: sk.x }; this.shake = Math.max(this.shake, 0.25); if (b === 'bowl2' && a > 6) this.hint('hop', T('hopOut'), 30); break;
        case 'trick': {
          const name = T(a); this.lastTrick = `${name} +${fmt(b)}`; this.comboShowT = 1.4; this.popCombo();
          this.audio.play(BIG[a] ? 'big' : 'trick', sk.combo.uniq); this.vfx.trick(sk.x, sk.y, sk.z, !!BIG[a]); this.hitStop = 0.055;
          if (a.endsWith('backflip') && this.flight) this.flight.back = true;
          if (a === 'kickflip') { s.stats.kickflip++; this.bumpB('kickflip', 1); }
          s.stats.airTricks++; this.bumpB('airTricks', 1);
          this.did.trick = true;
          if (a === 'dbackflip' || a === 'aurora') this.beat(sk.x, sk.y + 1, sk.z, 0.9, 1, true);
          break;
        }
        case 'grindStart': this.audio.play('grindStart'); this.lastTrick = T('grindT'); this.comboShowT = 1; this.popCombo(); this.did.grind = true; this.flight = null; break;
        case 'grindEnd': {
          s.stats.grindM += Math.round(b); this.bumpB('grindM', Math.round(b));
          const r = this.W.rails.find((x) => x.id === a);
          if (a === 'r5' && r && sk.railS >= r.len - 0.8) this.quest('c1_crane');
          if (a === 'r6' && b >= 20) this.quest('c3_spiral');
          break;
        }
        case 'manualStart': this.lastTrick = T('manualT'); this.comboShowT = 1; this.popCombo(); break;
        case 'manualEnd': this.bumpB('manualS', a); break;
        case 'bank': this.onBanked(a, b); break;
        case 'bail':
          this.audio.play('bail'); this.vfx.bail(sk.x, sk.y, sk.z); this.shake = 0.6; this.bridge.haptic('medium');
          this.showToast(T('bail'), true, false, 1.2); this.lastTrick = ''; this.flight = null;
          if (this.carry) { this.carry = null; this.dropCocoa(true); }
          break;
        case 'land': {
          const k = clamp(a / 14, 0, 1); this.vfx.land(sk.x, sk.y, sk.z, k); this.audio.play('land'); this.skater.landSquash(k); this.shake = Math.max(this.shake, k * 0.4);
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
    this.audio.play('bank'); this.bankText = `+${fmt(total)} · +${r.coins} ${T('coins')}`; this.comboShowT = 1.6;
    this.vfx.burst(this.sk.x, this.sk.y + 1.4, this.sk.z, 10, '#ffd23f', 4, this.vfx.sparks, 1.2, 0);
    this.pulse(this.el.coins);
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

  bountyDone(id) { this.audio.play('quest'); this.showToast(T('bountyNamed', { b: T(id), n: this.cfg.economy.bountyCoins }), true, false, 2.4, 1); }

  /** Weekly rank from the leaderboard; a better rank than the last one told gets a Rank up toast (45 s apart). */
  setRank(r, quiet = false) {
    const prev = this.rank; this.rank = r;
    if (quiet || !r || !prev || r >= prev || (this.rankToldT || -1e9) + 45 > this.time) return;
    this.rankToldT = this.time; this.audio.play('gate', 2);
    this.showToast(T('rankUp', { n: r }), false, { kind: 'rank', n: r }, 3.6, 2);
  }

  pulse(el) { el.classList.add('hi'); clearTimeout(el._p); el._p = setTimeout(() => el.classList.remove('hi'), 420); }

  quest(id) { const q = completeQuest(this.s, id); if (q) this.questDone(q); }

  questDone(q) {
    if (!q || !q.coins) return;
    this.audio.play('quest'); this.skater.cheer(); this.bridge.haptic('success');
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
      this.audio.play('coin', this.coinN); this.vfx.coin(c.x, c.y, c.z); this.pulse(this.el.coins); this.bumpB('pickups', 1); this.save();
    }
    // letters
    for (const L of LETTERS) if (!s.letters.includes(L.l) && near(L.x, L.y, L.z, 2)) {
      const r = onLetter(s, L.l); this.audio.play('letter', s.letters.length); this.vfx.confettiBurst(L.x, L.y, L.z, 24); this.skater.cheer();
      this.showToast(`${T('tLetter', { l: L.l })}  ${s.letters.length}/4`, true, false, 1.4);
      if (r && r.coins) this.questDone(r); this.save();
    }
    // snow bags
    BAGS.forEach((b, i) => {
      if (s.bags.includes(i) || this.W.locked[zoneAt(b.x, b.z)] || !near(b.x, b.y, b.z, 1.8)) return;
      const r = onBag(s, i); this.audio.play('letter', i); this.vfx.confettiBurst(b.x, b.y, b.z, 30);
      this.showToast(`${T('tBag')}  ${s.bags.length}/5`, true, false, 1.4);
      if (r && r.coins) this.questDone(r); this.save();
    });
    // time trial gates
    const tr = this.trial;
    if (tr) {
      tr.t -= dt;
      const g = GATES[tr.next];
      if (Math.hypot(sk.x - g.x, sk.z - g.z) < 2.6 && sk.y < 4) {
        tr.next++; this.audio.play('gate', tr.next); this.vfx.ring(g.x, 1.2, g.z, 3, '#3fe6ff');
        if (tr.next >= GATES.length) { this.trial = null; this.quest('q5_timetrial'); this.vfx.confettiBurst(g.x, 2, g.z); }
      } else if (tr.t <= 0) { this.trial = null; this.showToast(T('trialFail'), true); this.audio.play('bail'); }
    } else if (Math.hypot(sk.x - GATES[0].x, sk.z - GATES[0].z) < 2.6 && sk.y < 4 && (this.msgCool.trial || 0) < this.time) {
      this.trial = { next: 1, t: 45 }; this.msgCool.trial = this.time + 3; this.audio.play('gate', 0); this.showToast(T('trialGo'), true);
    }
    // cocoa delivery
    if (this.carry) {
      this.carry.t -= dt;
      if (Math.hypot(sk.x - COCOA.drop.x, sk.z - COCOA.drop.z) < COCOA.drop.r) { this.carry = null; this.dropCocoa(false); this.quest('q6_delivery'); }
      else if (this.carry.t <= 0) { this.carry = null; this.dropCocoa(true); }
    } else if (Math.hypot(sk.x - COCOA.pick.x, sk.z - COCOA.pick.z) < 1.8 && sk.y < 3 && (this.msgCool.cocoa || 0) < this.time) {
      this.carry = { t: COCOA.limit }; this.audio.play('buy');
    }
    // unlock pads
    for (const p of UNLOCK_PADS) {
      if (s.zonesUnlocked.includes(p.zone) || Math.hypot(sk.x - p.x, sk.z - p.z) > p.r || sk.y > 1.5) continue;
      const res = unlockZone(s, cfg, p.zone);
      if (res) this.zoneOpened(p.zone, res);
      else { const o = zoneOffer(s, cfg, p.zone); this.hint('pad' + p.zone, o.needZone2 ? T('needZone2') : T('need', { n: fmt(o.cost) }), 4); }
    }
    // vault kiosk
    if (!this.trial && !this.carry && Math.hypot(sk.x - VAULT_POS.x, sk.z - VAULT_POS.z) < 3.2 && vaultStatus(s, cfg, now) === 'ready' && (this.msgCool.vault || 0) < this.time) { this.msgCool.vault = this.time + 20; this.openModal('vault'); }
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
    if (!this.ftueOver() && s.ftueStep >= 2) { const r = RAILS[0].pts[0]; return { x: r[0], y: r[1], z: r[2], text: T('gRail'), tag: T('tRail') }; }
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
    this.vfx.guide(sk.x, sk.y, sk.z, g.x, g.z, this.time, !g.free && sk.mode !== 'AIR');
    // world tags: the goal, plus nearby labelled pickups
    const tags = [g];
    for (const L of LETTERS) if (!this.s.letters.includes(L.l) && L.l !== g.l && Math.hypot(L.x - sk.x, L.z - sk.z) < 22) { tags.push({ ...L, tag: T('tLetter', { l: L.l }) }); break; }
    if (vaultStatus(this.s, this.cfg, Date.now()) !== 'off' && g.tag !== T('tVault') && Math.hypot(VAULT_POS.x - sk.x, VAULT_POS.z - sk.z) < 22) tags.push({ ...VAULT_POS, y: 4.5, tag: T('tVault') });
    const w = this.vw, h = this.vh; // cached on resize: reading clientWidth here forced a layout every frame
    let goalOff = false, gsx = 0, gsy = 0;
    e.tags.forEach((el, i) => {
      const t = tags[i];
      if (!t || g.free && i === 0) { el.hidden = true; return; }
      this.v3.set(t.x, (t.y || 0) + 2.4, t.z).project(this.camera);
      const behind = this.v3.z > 1, x = (this.v3.x * 0.5 + 0.5) * w, y = (-this.v3.y * 0.5 + 0.5) * h;
      const tb = !e.toast.hidden && this.toastBand; // a tag never sits under the toast
      const off = behind || x < 24 || x > w - 24 || y < h * 0.18 || y > h - 24 || (tb && y > tb[0] && y - 34 < tb[1] && x > tb[2] - 60 && x < tb[3] + 60);
      if (i === 0) { goalOff = off; gsx = behind ? -this.v3.x : this.v3.x; gsy = behind ? this.v3.y : -this.v3.y; }
      el.hidden = off; if (off) return;
      el.classList.toggle('pad', !!t.pad); this.setT(el, t.tag);
      el.style.left = x.toFixed(1) + 'px'; el.style.top = y.toFixed(1) + 'px';
    });
    // off-screen arrow on the hero's side of the screen, pointing toward the goal
    const showEdge = goalOff && !g.free;
    e.edge.hidden = !showEdge;
    if (showEdge) {
      this.v3.set(sk.x, sk.y + 1, sk.z).project(this.camera);
      const hx = (this.v3.x * 0.5 + 0.5) * w, hy = (-this.v3.y * 0.5 + 0.5) * h;
      let ax = gsx * w * 0.5 + w * 0.5 - hx, ay = gsy * h * 0.5 + h * 0.5 - hy;
      if (Math.hypot(ax, ay) < 1) { ax = 0; ay = -1; }
      const ang = Math.atan2(ay, ax), r = Math.min(w, h) * 0.3;
      const ex = clamp(hx + Math.cos(ang) * r, 28, w - 28), ey = clamp(hy + Math.sin(ang) * r, h * 0.2, h - 140);
      e.edge.style.left = ex + 'px'; e.edge.style.top = ey + 'px'; e.edge.style.transform = `rotate(${ang}rad)`;
    }
  }

  // ---------------------------------------------------------------- tutorial
  ftueOver() { return this.s.ftueDone; }

  updateFtue() {
    const s = this.s, e = this.el;
    if (s.ftueDone || this.modalKind) { e.ftue.hidden = true; return; }
    const doneFlags = [this.did.move, this.did.trick, this.did.grind];
    let st = s.ftueStep;
    while (st < 3 && doneFlags[st]) st++;
    if (st !== s.ftueStep) { s.ftueStep = st; this.audio.play('gate', st); this.save(); }
    if (st >= 3) { this.finishFtue(false); return; }
    e.ftue.hidden = false;
    if (this.frame % 6 && this.ftueSt === st) return;
    this.ftueSt = st;
    const rc = this.root.getBoundingClientRect();
    let fx, fy;
    if (st === 0) { this.v3.set(this.sk.x, this.sk.y + 1, this.sk.z).project(this.camera); fx = (this.v3.x * 0.5 + 0.5) * rc.width; fy = (-this.v3.y * 0.5 + 0.5) * rc.height; }
    else { const b = (st === 1 ? e.jump : e.grind).getBoundingClientRect(); fx = b.left + b.width / 2 - rc.left; fy = b.top + b.height / 2 - rc.top; }
    let fs = ['calc(var(--u)*120)', 'calc(var(--u)*92)', 'calc(var(--u)*74)'][st];
    if (st === 0) { // short phones: shrink the hero ring so it ends 8 px above the hint card instead of under it
      const u = Math.min(2, Math.max(1, rc.width * 0.0027)), top = e.ftue.querySelector('.ftue-card').getBoundingClientRect().top - rc.top;
      if (top > fy) fs = Math.max(56, Math.min(120 * u, 2 * (top - 8 - fy))).toFixed(0) + 'px';
    }
    e.ftue.style.setProperty('--fs', fs); e.ftue.style.setProperty('--fx', fx.toFixed(0) + 'px'); e.ftue.style.setProperty('--fy', fy.toFixed(0) + 'px');
    this.setT(e.ftue.querySelector('.st'), T('step', { n: st + 1 }));
    this.setT(e.ftue.querySelector('.tx'), T(['ftueDrag', 'ftueJump', 'ftueGrind'][st]));
  }

  finishFtue(skipped) {
    const s = this.s; if (s.ftueDone) return;
    s.ftueDone = true; s.ftueStep = 3; this.el.ftue.hidden = true;
    if (!skipped) { this.audio.play('quest'); this.vfx.confettiBurst(this.sk.x, this.sk.y + 2, this.sk.z, 36); this.skater.cheer(); }
    this.save();
  }

  // ---------------------------------------------------------------- modals
  openModal(kind, refresh = false) {
    if (this.edit) return;
    if (this.modalKind && !refresh && this.modalKind === kind) return;
    this.modalKind = kind; this.endStick(); this.grindHold = null; this.el.toast.hidden = true; this.toastT = 0;
    const m = this.el.modal, title = { quests: T('quests'), gear: T('gear'), rank: T('weeklyTitle'), vault: T('vaultTitle') }[kind];
    m.innerHTML = `<div class="modal-bg"><div class="modal" role="dialog"><div class="modal-head"><span class="modal-title"></span><button class="close-btn" id="m-close"></button></div><div class="m-body" style="display:flex;flex-direction:column;gap:calc(var(--u)*10);min-height:0"></div></div></div>`;
    m.querySelector('.modal-title').textContent = title; m.querySelector('#m-close').textContent = T('close');
    const bg = m.querySelector('.modal-bg');
    const shut = () => { this.audio.play('ui'); this.closeModal(); };
    onTap(m.querySelector('#m-close'), shut);
    // a tap on the dimmed backdrop closes too (pointer pair only: Chrome can retarget the opening tap's click here)
    let bgDown = false;
    bg.addEventListener('pointerdown', (ev) => { bgDown = ev.target === bg; });
    bg.addEventListener('pointerup', (ev) => { if (bgDown && ev.target === bg) shut(); bgDown = false; });
    const body = m.querySelector('.m-body');
    if (kind === 'quests') this.questsBody(body);
    if (kind === 'gear') this.gearBody(body);
    if (kind === 'rank') this.rankBody(body);
    if (kind === 'vault') this.vaultBody(body);
  }

  closeModal() { this.modalKind = null; this.el.modal.innerHTML = ''; }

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
      this.audio.play('unlock'); this.mods = playerMods(s, true); this.pulse(this.el.coins);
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

  /** Shares the moment the Share button belongs to (quest, zone, rank, record); falls back to the best combo. */
  share(ctx) {
    const n = Math.max(this.s.weeklyBest, this.s.bestCombo), k = ctx && ctx.kind;
    const text = k === 'quest' ? T('shareQuest', { q: T(ctx.id) }) : k === 'zone' ? T('shareZone', { z: T('zone' + ctx.zone) })
      : k === 'rank' ? T('shareRank', { n: ctx.n }) : T('shareText', { n: fmt(k === 'best' ? ctx.n : n) });
    this.bridge.shareMoment(T('shareTitle'), text);
  }

  toggleMute() { this.s.muted = !this.s.muted; this.audio.setMuted(this.s.muted); this.refreshTexts(); this.save(); }

  cycleLang() {
    const cur = this.langNow(), next = LANGS[(LANGS.indexOf(cur) + 1) % LANGS.length];
    this.s.lang = next; setLang(next); this.root.dir = isRTL() ? 'rtl' : 'ltr'; this.goalT = null; this.refreshTexts(); this.save();
  }

  destroy() {
    if (this.destroyed) return;
    if (!this.edit) this.bridge.flush(this.s);
    this.destroyed = true; cancelAnimationFrame(this.raf);
    for (const off of this.offs) off();
    this.bridge.dispose(); this.audio.dispose();
    this.skater.dispose(); this.ghosts.dispose(); this.vfx.dispose(); this.park.dispose();
    this.hud.innerHTML = ''; this.hud.classList.remove('edit');
    for (const id of ['#lbox-t', '#lbox-b']) this.root.querySelector(id).classList.remove('on');
    this.renderer.dispose();
    try { this.renderer.forceContextLoss(); } catch (e) { /* headless context */ }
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
        name: 'Kitty Winter Skate',
        params: {
          'Cruise Speed': { key: 'skate.baseCruiseSpeed', type: 'slider', min: 7, max: 14, step: 0.5 },
          'Jump Power': { key: 'skate.ollieImpulse', type: 'slider', min: 8, max: 14, step: 0.2 },
          'Coin Pickup': { key: 'scoring.coinPickup', type: 'slider', min: 1, max: 20, step: 1 }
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
    haptics: { play() {} }
  };
  fetch('./game_config.json').then((r) => r.json()).then((c) => {
    window.gameConfig = c;
    run(new URLSearchParams(location.search).get('mode') || 'play');
  });
}
// dev:end
