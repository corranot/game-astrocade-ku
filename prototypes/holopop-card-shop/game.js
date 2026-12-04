// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: host entry and the game director. A cozy first-person card shop: rip packs, sell to visitors
// at the window with a 3-icon haggle, polish cards up six visual tiers, fill the album, show off on three stands,
// duel in a 35 s Mini-Clash, and come back for the Prism Box and the 7-day VIP week.
// Host entry: window.run('play' | 'edit'), window.destroy(). Saves only through lib.saveUserGameState after a read.
// THREE is the global the page's library script sets (window.THREE), read only at call time.
import { t, setLang, detectLang } from './LocaleManager.js';
import { Stage } from './Scene25DManager.js';
import { Hud, img, esc, fmt } from './LayeredHud.js';
import { ico } from './HoloIcons.js';
import { AsmrAudio } from './AsmrAudioEngine.js';
import { Cinematics } from './CinematicBeats.js';
import { Card25D } from './Card25DEntity.js';
import { Visitor, VISITORS, bubbleHtml } from './CustomerCounter.js';
import { PackOpening } from './PackRipSystem.js';
import { PolishBench } from './PolishBenchSystem.js';
import { AlbumView, InspectView } from './AlbumView.js';
import { ClashView } from './ClashView.js';
import { clashReward } from './MiniClashEngine.js';
import { drawPoster } from './PhotoShareStudio.js';
import { texture, assetUrl } from './AssetBank.js';
import { CARDS, SERIES, RARITY_COLOR, MAX_TIER } from './CardCatalog.js';
import * as P from './ProgressionStore.js';

const DEFAULT_CFG = {
  quality: { maxDpr: 1.5, particles: 520, fxScale: 1 },
  pack: { ripDistance: 0.62, cardWidth: 260 },
  polish: { cardWidth: 320, brush: 0.22, revealAt: 0.8 },
  album: { cardWidth: 150 },
  inspect: { cardWidth: 330 },
  clash: { seconds: 35, cardWidth: 118 },
  showcase: { cardWidth: 104 },
  economy: { priceMult: 1, packMult: 1, visitorGap: 1.6, clashChance: 0.22 },
  audio: { music: 0.42, sfx: 0.8 },
  cooldown: 3.5,
  dragDwellMs: 450, // a dragged card held over its drop place this long drops itself
  help: { popMs: 6000, handMs: 12000, spotMs: 22000, afterSkipMs: 1200 }, // stuck help steps (ms with no touch)
};
const DECOR = [ // fx: fraction of the visible frame, or bx: of the painting; fy: of the painting (counter edge 0.56, sill 0.47)
  { key: 'decor_lamp', fx: 0.76, fy: 0.562, h: 0.125 },
  { key: 'decor_cocoa', bx: 0.39, fy: 0.472, h: 0.055 },
  { key: 'decor_register', fx: 0.91, fy: 0.563, h: 0.075 },
  { key: 'decor_cloud', bx: 0.68, fy: 0.474, h: 0.07 },
];
const HAPTIC = { light: 'tick', medium: 'tap', success: 'success', heavy: 'thud' };
const deep = (a, b) => {
  const o = JSON.parse(JSON.stringify(a));
  if (b && typeof b === 'object') for (const k of Object.keys(b)) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && o[k] ? deep(o[k], b[k]) : b[k];
  return o;
};
const hasLib = () => typeof lib !== 'undefined' && lib;

class HoloPopShop {
  constructor(root, cfg, mode) {
    this.root = root;
    this.cfg = cfg;
    this.edit = mode === 'edit';
    this.destroyed = false;
    this.offs = [];
    this.rng = Math.random;
    // any press resets the stuck help; the first press in a pack after a tutorial Skip ends the early hand
    const touch = () => { this.lastTouch = performance.now(); if (this.mode === 'pack') this.helpUsed = true; };
    window.addEventListener('pointerdown', touch, true);
    this.offs.push(() => window.removeEventListener('pointerdown', touch, true));
    setLang(detectLang(navigator.languages || [navigator.language || 'en']));
    this.s = P.createState();
    this.readDone = false;
    this.dirty = false;
    this.writeChain = Promise.resolve();
    this.ui = root.querySelector('#ui');
    this.audio = new AsmrAudio(cfg.audio);
    this.hud = new Hud(this.ui, this.audio);
    this.stage = new Stage(root.querySelector('#cv'), cfg);
    this.cine = new Cinematics(this.stage, this.hud, cfg);
    this.u = 1;
    this.mode = 'title';
    this.view = null;
    this.cu = null;
    this.visitor = new Visitor(this.stage);
    this.visitorWait = 0.6;
    this.stands = [null, null, null];
    this.decorMeshes = [];
    this.buildDim();
    this.buildStands();
    this.bindInput();
    this.onHide = () => {
      if (document.hidden) this.save(true);
    };
    document.addEventListener('visibilitychange', this.onHide);
    this.onResize = () => this.resize();
    window.addEventListener('resize', this.onResize);
    this.resize();
    this.buildChrome();
    this.title();
    this.loadSave();
    this.last = performance.now();
    this.raf = requestAnimationFrame((n) => this.frame(n));
    window.__started = true;
  }

  haptic(k) {
    try {
      if (hasLib() && lib.haptics && lib.haptics.play) lib.haptics.play(HAPTIC[k] || k);
    } catch (e) { /* web: unsupported */ }
  }

  // ---------- save
  loadSave() {
    const read = async () => {
      let raw = null, ok = false;
      for (let a = 0; a < 2 && !ok; a++) {
        try {
          if (hasLib() && lib.getUserGameState) {
            const res = await lib.getUserGameState();
            raw = res && (res.state !== undefined ? res.state : res.data && res.data.state !== undefined ? res.data.state : res);
          }
          ok = true;
        } catch (e) {
          if (a === 0) await new Promise((r) => setTimeout(r, 600));
        }
      }
      if (this.destroyed) return;
      if (!ok) {
        this.saveRetry = setTimeout(read, 5000);
        return;
      }
      this.readDone = true;
      if (raw && typeof raw === 'object' && raw.v === P.SAVE_VERSION && this.mode === 'title') {
        this.s = P.normalizeState(raw);
        this.audio.setMuted(!!this.s.mute);
        this.syncStands(true);
        this.syncDecor(true);
        this.syncCounts();
      }
      if (this.dirty) {
        this.dirty = false;
        this.flush();
      }
      this.loaded = true;
      this.titleReady();
    };
    read();
  }
  save(now) {
    if (this.edit) return;
    if (!this.readDone) {
      this.dirty = true;
      return;
    }
    clearTimeout(this.saveT);
    if (now) this.flush();
    else this.saveT = setTimeout(() => this.flush(), 400);
  }
  flush() {
    if (this.edit || !this.readDone) return;
    this.s.lastSeen = Date.now();
    const snap = JSON.parse(JSON.stringify(this.s));
    this.writeChain = this.writeChain.then(async () => {
      try {
        if (hasLib() && lib.saveUserGameState) await lib.saveUserGameState(snap);
      } catch (e) { /* guest or offline */ }
    });
    this.submitScore();
  }
  submitScore() {
    const p = P.collectorPower(this.s);
    if (p <= this.s.best || this.edit) return;
    this.s.best = p;
    clearTimeout(this.lbT);
    this.lbT = setTimeout(() => {
      try {
        if (hasLib() && lib.addPlayerScoreToLeaderboard) Promise.resolve(lib.addPlayerScoreToLeaderboard(this.s.best)).catch(() => {});
      } catch (e) { /* guest */ }
    }, 1500);
  }

  // ---------- layout
  resize() {
    this.stage.resize();
    const w = this.root.clientWidth;
    this.u = Math.max(1, Math.min(2, w * 0.00278 * (w > 0 ? 1 : 1)));
    // u in CSS px, mirroring --u
    const probe = getComputedStyle(this.ui).getPropertyValue('--u');
    const pu = parseFloat(probe);
    if (pu) this.u = pu;
    this.visitor.layout();
    this.layoutStands();
    this.layoutDecor();
    this.layoutDim();
    if (this.mode === 'shop' && this.cu) this.renderCounter();
    if (this.view && this.view.renderUi && this.mode !== 'pack') this.view.renderUi();
  }

  buildDim() {
    this.dim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x1a0836, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
    this.stage.layer(26).add(this.dim);
    this.dimTarget = 0;
  }
  layoutDim() {
    this.dim.scale.set(this.stage.FW * 1.6, this.stage.FH * 1.6, 1);
  }

  // ---------- showcase stands
  buildStands() {
    const g = this.stage.layer(30);
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 180;
    const x = c.getContext('2d');
    x.strokeStyle = 'rgba(255,240,200,.95)';
    x.setLineDash([12, 10]);
    x.lineWidth = 6;
    x.beginPath();
    x.roundRect(8, 8, 112, 164, 16);
    x.stroke();
    x.fillStyle = 'rgba(255,230,255,.18)';
    x.fill();
    x.setLineDash([]);
    x.fillStyle = 'rgba(255,255,255,.95)';
    x.fillRect(56, 66, 16, 48);
    x.fillRect(40, 82, 48, 16);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.standSlots = [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
      m.renderOrder = 1;
      m.visible = false; // shown only in the shop, never behind the title
      g.add(m);
      this.stage.addPick(m, { kind: 'stand', slot: i, order: 2 });
      // a little easel shadow under each stand
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.stage.soft, color: 0x2a0a10, transparent: true, opacity: 0.4, depthTest: false, depthWrite: false }));
      sh.renderOrder = 0;
      sh.visible = false;
      g.add(sh);
      m.shadow = sh;
      return m;
    });
  }
  layoutStands() {
    const w = this.cfg.showcase.cardWidth, h = w * 1.4;
    this.standPos = [0.12, 0.34, 0.56].map((fx, i) => { // the right side stays free for the visitor's bubble
      const p = this.stage.bgPos(0.5 + (fx - 0.5) * (this.stage.FW / this.stage.bgW), 0.558);
      return { x: p.x, y: p.y + h / 2 + 4 };
    });
    this.standSlots.forEach((m, i) => {
      const p = this.standPos[i];
      m.position.set(p.x, p.y, 0);
      m.scale.set(w, h, 1);
      m.shadow.position.set(p.x, p.y - h / 2, -1);
      m.shadow.scale.set(w * 1.5, 26, 1);
    });
    this.stands.forEach((c, i) => c && c.group.position.set(this.standPos[i].x, this.standPos[i].y, 0));
  }
  syncStands(instant) {
    this.s.display.forEach((id, i) => {
      const cur = this.stands[i];
      const tier = id >= 0 ? this.s.owned[id][1] : 0;
      if (cur && (cur.id !== id || cur.tier !== tier)) {
        this.stage.removePick(cur.hit);
        cur.dispose();
        this.stands[i] = null;
      }
      if (id >= 0 && !this.stands[i]) {
        const c = new Card25D(id, tier, this.cfg.showcase.cardWidth, { name: false });
        c.group.renderOrder = 31 + i;
        c.pop = instant ? 1 : 0;
        this.stage.layer(30).add(c.group);
        this.stage.addPick(c.hit, { kind: 'stand', slot: i, order: 3 });
        this.stands[i] = c;
      }
      this.standSlots[i].visible = id < 0 && this.mode === 'shop';
      if (this.stands[i]) this.stands[i].group.visible = this.mode === 'shop' && !this.inspectView;
    });
    this.layoutStands();
  }

  // ---------- decor
  syncDecor(instant) {
    this.s.decor.forEach((on, i) => {
      if (!on || this.decorMeshes[i]) return;
      const d = DECOR[i];
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, opacity: 0 }));
      m.renderOrder = i;
      m.userData = { ar: 1, pop: instant ? 1 : 0, d };
      this.stage.layer(29).add(m);
      this.decorMeshes[i] = m;
      texture(d.key, (tex) => {
        if (!tex) return;
        m.material.map = tex;
        m.material.needsUpdate = true;
        m.userData.ar = tex.image.width / tex.image.height;
        this.layoutDecor();
      }, 512);
    });
    this.layoutDecor();
  }
  layoutDecor() {
    this.decorMeshes.forEach((m) => {
      if (!m) return;
      const d = m.userData.d;
      const h = this.stage.bgH * d.h;
      const p = { x: d.bx != null ? this.stage.bgPos(d.bx, 0).x : this.stage.framePos(d.fx, 0).x, y: this.stage.bgPos(0, d.fy).y };
      m.userData.base = { x: p.x, y: p.y + h / 2, w: h * m.userData.ar, h };
    });
  }

  // ---------- chrome
  buildChrome() {
    const hud = this.hud;
    // a light HUD: VIP (the week's event) and More in the top bar; Decor, Rank, Photo and Sound live in the More sheet, and the
    // Prism Box sits on the mat beside the held card
    hud.setTools([], []);
    hud.setTabs([
      { k: 'shop', icon: '🛍️', label: t('tab_shop'), fn: () => this.go('shop') },
      { k: 'packs', icon: '🎁', label: t('tab_packs'), fn: () => this.sheetPacks() },
      { k: 'album', icon: '📖', label: t('tab_album'), fn: () => this.go('album') },
      { k: 'polish', icon: '✨', label: t('tab_polish'), fn: () => this.go('polish') },
    ], 'shop');
    // More closes the top bar on the right, where Sound used to sit
    // VIP (the week's event, with its ready dot) and More close the top bar on the right: one row of chrome, nothing on the sides
    const vip = hud.button('pill snd', '🎉', t('t_vip'), () => this.sheetVip());
    vip.dataset.k = 'vip';
    const more = hud.button('pill snd', 'more', t('t_more'), () => this.sheetMore());
    more.dataset.k = 'more';
    this.ui.querySelector('.top').append(vip, more);
  }
  /** The More sheet: Decor, Rank, Photo and Sound as big labelled tiles. */
  sheetMore() {
    const tiles = [
      ['decor', '🪴', t('t_decor')], ['rank', '🏆', t('t_rank')], ['photo', '📸', t('t_photo')],
      ['sound', this.s.mute ? '🔇' : '🔊', t(this.s.mute ? 't_mute' : 't_sound')],
    ].map(([k, i, l]) => `<button class="tool more-t" data-m="${k}"><span class="i">${i}</span><span class="lbl">${esc(l)}</span></button>`).join('');
    const body = this.hud.sheet(t('t_more'), `<div class="moregrid">${tiles}</div>`);
    body.querySelectorAll('[data-m]').forEach((b) => this.hud.tap(b, () => {
      const k = b.dataset.m;
      if (k === 'sound') { this.toggleMute(); this.sheetMore(); return; }
      this.hud.closeSheet(true);
      if (k === 'decor') this.sheetDecor();
      else if (k === 'rank') this.sheetRank();
      else this.sharePoster(this.bestCard());
    }));
  }
  toggleMute() {
    this.s.mute = !this.s.mute;
    this.audio.setMuted(this.s.mute);
    this.save();
  }
  syncCounts() {
    const s = this.s;
    this.hud.setCounts(s.coins, s.flakes, s.level, s.xp / P.xpForLevel(s.level), s.xp, P.xpForLevel(s.level));
    const key = P.todayKey();
    // at most one red dot at a time, the most valuable thing to do next
    const want = [
      ['vip', P.pendingVip(s, key) >= 0],
      ['box', s.prism.card >= 0 && P.prismProgress(s, Date.now()) >= 1],
      ['album', [0, 1, 2, 3, 4].some((sid) => P.canClaimChest(s, sid))],
      ['packs', s.coins >= P.packCost(0, this.cfg.economy.packMult) && this.mode === 'shop' && !this.cu],
    ];
    const pick = (want.find((w) => w[1]) || [''])[0];
    want.forEach(([k]) => this.hud.dot(k, k === pick));
  }

  // ---------- title
  title() {
    this.mode = 'title';
    this.hud.chrome(false);
    this.dimTarget = 0.35;
    const ids = [1, 5, 9];
    const tiers = [5, 6, 4];
    this.titleCards = ids.map((id, i) => {
      const c = new Card25D(id, tiers[i], i === 1 ? 270 : 196);
      c.group.renderOrder = 80 + (i === 1 ? 5 : i);
      this.stage.layer(80).add(c.group);
      return c;
    });
    this.titleEl = this.hud.add(`<div class="title">
      <div class="logo"><div class="a">HoloPop</div><div class="b">Card Shop</div></div>
      <div class="feats">${[['🎁', 'tab_packs'], ['🤝', 'h_sell'], ['✨', 'tab_polish'], ['⚔️', 'duel']].map(([i, k]) => `<div class="feat"><span class="i">${i}</span><span class="lbl">${esc(t(k))}</span></div>`).join('')}</div>
      <div class="load" id="ld"><b></b></div>
      <button class="play" id="play" hidden><span>▶</span><span class="lbl">${esc(t('play'))}</span></button>
      <div class="loadt" id="ldt"><span class="lbl">${esc(t('loading'))}</span></div>
    </div>`);
    this.hud.tap(this.titleEl.querySelector('#play'), () => this.start());
    // the play button needs the first three card arts and the shop painting in, or a short timeout
    let n = 0;
    const need = ['bg_shop2', 'c_toast_pup', 'c_honey_bear', 'c_volt_raptor', 'foil_pack']; // the first pack's cards stream in while it is ripped
    need.forEach((k) => texture(k, () => {
      n++;
      const b = this.titleEl && this.titleEl.querySelector('#ld b');
      if (b) b.style.width = `${Math.round((n / need.length) * 100)}%`;
      if (n >= need.length) {
        this.artReady = true;
        this.titleReady();
      }
    }, k === 'bg_shop2' ? 1400 : k === 'foil_pack' ? 768 : 512));
    setTimeout(() => {
      this.artReady = true;
      this.titleReady();
    }, 6000);
  }
  titleReady() {
    if (!this.artReady || !this.loaded || !this.titleEl || this.mode !== 'title') return;
    this.titleEl.querySelector('#ld').hidden = true;
    this.titleEl.querySelector('#ldt').hidden = true;
    this.titleEl.querySelector('#play').hidden = false;
    if (!this.loadDone) {
      this.loadDone = true;
      try { window.__load && window.__load.done && window.__load.done(); } catch (e) { /* load timing hook only */ }
    }
    // warm the rest of the series-1 art in the background
    CARDS.slice(0, 6).forEach((c) => texture(c.art));
  }
  start() {
    if (this.mode !== 'title') return;
    this.audio.unlock();
    this.audio.playMusic('music_shop');
    this.audio.play('sfx_sparkle', { vol: 0.7 });
    this.titleCards.forEach((c) => c.dispose());
    this.titleCards = null;
    this.titleEl.remove();
    this.titleEl = null;
    this.hud.chrome(true);
    this.mode = 'shop';
    const away = this.s.lastSeen ? Date.now() - this.s.lastSeen : 0;
    if (this.s.packsOpened === 0) {
      // the very first minute: a free welcome pack
      const res = P.rollPack(this.s, 0, this.rng);
      const out = P.openPack(this.s, res);
      this.save();
      this.go('pack', { sid: 0, results: out.results, levels: out.levels });
    } else {
      this.go('shop');
      if (away > 6 * 3600000) this.hud.toast(t('welcome'));
    }
  }

  // ---------- modes
  go(mode, opts = {}) {
    if (this.mode === 'title') return;
    if (this.mode === 'pack' && mode !== 'pack' && this.view && this.view.phase !== 'done') return; // finish the pack first
    if (this.mode === 'clash' && this.view && this.view.phase !== 'end') return;
    this.hud.closeSheet(true);
    if (this.view) this.view.dispose();
    if (this.inspectView) {
      this.inspectView.dispose();
      this.inspectView = null;
    }
    this.ui.classList.remove('insp');
    this.view = null;
    this.hud.clearLayer();
    this.mode = mode;
    const tab = { shop: 'shop', pack: 'packs', polish: 'polish', album: 'album', clash: 'shop' }[mode];
    this.hud.setTabOn(tab);
    const shop = mode === 'shop';
    this.hud.sides(shop);
    this.ui.querySelector('#tabs').style.visibility = mode === 'pack' || mode === 'clash' ? 'hidden' : '';
    this.dimTarget = shop ? 0 : mode === 'pack' ? 0.45 : 0.55;
    this.standSlots.forEach((m, i) => (m.visible = shop && this.s.display[i] < 0));
    this.standSlots.forEach((m) => (m.shadow.visible = shop));
    this.stands.forEach((c) => c && (c.group.visible = shop));
    if (mode === 'shop') {
      if (this.s.pendingPacks.length) this.openPendingSoon();
      if (this.cu && this.visitor.here) this.renderCounter();
      else if (!this.cu) this.waitGoal();
      this.renderStandTags();
    } else if (mode === 'pack') {
      this.view = new PackOpening(this, opts.sid, opts.results, () => this.afterPack(opts));
    } else if (mode === 'polish') {
      if (!CARDS.some((c) => this.s.owned[c.id][0] > 0)) return this.go('shop');
      this.view = new PolishBench(this, opts.id != null ? opts.id : this.polishPick());
      this.hud.setGoal(t('g_polish'), '✨');
    } else if (mode === 'album') {
      this.view = new AlbumView(this, opts.sid != null ? opts.sid : this.albumPick());
    } else if (mode === 'clash') {
      this.view = new ClashView(this, (res) => this.afterClash(res));
    }
    this.syncCounts();
  }
  polishPick() {
    const own = CARDS.filter((c) => this.s.owned[c.id][0] > 0 && this.s.owned[c.id][1] < MAX_TIER);
    const cheap = own.filter((c) => P.canPolish(this.s, c.id));
    return (cheap[0] || own[0] || CARDS.find((c) => this.s.owned[c.id][0] > 0)).id;
  }
  albumPick() {
    for (let sid = 0; sid < 5; sid++) if (P.canClaimChest(this.s, sid)) return sid;
    let best = 0;
    for (let sid = 0; sid < 5; sid++) if (P.isSeriesUnlocked(this.s, sid)) best = sid;
    return best;
  }

  inspect(id, from) {
    if (this.inspectView) this.inspectView.dispose();
    this.inspectFrom = from;
    if (this.view && this.view.ui) this.view.ui.style.visibility = 'hidden';
    if (this.view && this.view.group) this.view.group.visible = false;
    this.inspectView = new InspectView(this, id);
    this.hud.sides(false); // the Back button takes the tool column's corner
    this.ui.classList.add('insp');
    this.dimTarget = 0.8;
  }
  closeInspect() {
    if (!this.inspectView) return;
    this.inspectView.dispose();
    this.inspectView = null;
    if (this.view && this.view.ui) this.view.ui.style.visibility = '';
    if (this.view && this.view.group) this.view.group.visible = true;
    if (this.view && this.view.build) this.view.build();
    this.hud.sides(this.mode === 'shop');
    this.ui.classList.remove('insp');
    this.dimTarget = this.mode === 'shop' ? 0 : 0.55;
  }

  afterPack(opts) {
    this.view = null;
    this.mode = 'shop';
    this.handleLevels(opts.levels);
    this.go('shop');
    if (!this.s.tut.rip) {
      this.s.tut.rip = true;
      this.save();
    }
  }

  // ---------- counter loop
  nextVisitor() {
    if (this.cu || this.visitor.state !== 'away') return;
    const key = P.todayKey();
    const vipDay = P.pendingVip(this.s, key);
    if (vipDay >= 0 && this.s.tut.sold) {
      this.cu = { vip: vipDay };
      this.visitor.arrive(P.VIP[vipDay].who, () => this.renderCounter());
      return;
    }
    this.rematched = false; // a new visitor brings a new duel offer, with its own rematch
    this.cu = P.makeCustomer(this.s, this.rng, { visitors: 3, priceMult: this.cfg.economy.priceMult, clashChance: this.cfg.economy.clashChance });
    if (this.s.packsOpened < 2 || !this.s.tut.sold) this.cu.clash = false;
    if (this.cu.clash) this.s.duelSeen = true;
    const met = P.VIP.slice(0, Math.min(P.VIP.length, this.s.vip.day)).map((v) => v.who);
    const pool = ['cust_bunny', 'cust_panda', 'cust_owl', ...met];
    let who = pool[Math.floor(this.rng() * pool.length)];
    if (who === this.lastWho && pool.length > 1) who = pool[(pool.indexOf(who) + 1) % pool.length];
    this.lastWho = who;
    this.visitor.arrive(who, () => {
      this.audio.play('sfx_bell', { vol: 0.6 });
      this.renderCounter();
    });
  }

  /** The bubble, the held card and the haggle row for the visitor at the window. */
  renderCounter() {
    if (this.mode !== 'shop' || !this.cu || !this.visitor.here) return;
    const hud = this.hud;
    [...hud.L.querySelectorAll('.bubble,.haggle,.duel,.vipcard')].forEach((e) => e.remove());
    const a = this.visitor.anchor();
    const sp = this.stage.toScreen(a.x, a.y);
    if (this.cu.vip != null) {
      const v = P.VIP[this.cu.vip];
      const pre = (this.vipPre = this.vipPre || {});
      if (!pre[v.who] && assetUrl(v.who)) (pre[v.who] = new Image()).src = assetUrl(v.who); // the gift sheet's portrait is ready when it opens
      const el = hud.add(`<div class="bubble in vipcard"><div class="vipbig">${ico('gift')}</div><div class="tag">${esc(t('vip_day', { n: this.cu.vip + 1 }))}</div></div>`);
      this.placeBubble(el, sp);
      const row = hud.add('<div class="haggle"></div>');
      row.appendChild(hud.button('hg gift', 'gift', t('vip_claim'), () => this.claimVip()));
      hud.setGoal(t('vip_hello'), '🎉');
      if (this.s.packsOpened > 0) {
        this.holdCard(this.bestCard()); // the counter shows off your best card to the VIP
        this.heldFeatured = true;
      } else this.holdCard(-1);
      return;
    }
    const have = P.spare(this.s, this.cu.want);
    const el = hud.add(bubbleHtml(this.cu, have));
    this.placeBubble(el, sp);
    const row = hud.add('<div class="haggle"></div>');
    const can = have > 0;
    if (can) row.appendChild(hud.button('hg ok', '🤝', t('h_sell'), () => this.doSell()));
    else row.appendChild(hud.button('hg ok', '🎁', t('h_packs'), () => this.sheetPacks()));
    row.appendChild(hud.button('hg up' + (this.cu.raised || !can ? ' off' : ''), '💬', t('h_more'), () => this.doRaise()));
    row.appendChild(hud.button('hg sw', '🔄', t('h_swap'), () => this.doSwap()));
    if (this.cu.clash && can) {
      hud.L.querySelectorAll('.matprop.pad').forEach((e) => e.remove()); // the duel offer takes the pad's corner
      const d = hud.add(`<button class="duel"><span class="i">⚔️</span><span class="lbl">${esc(t('duel'))}</span></button>`);
      hud.tap(d, () => this.go('clash'));
    }
    hud.setGoal(can ? t('g_sell') : t('g_buy'), can ? '🤝' : '🎁');
    this.holdCard(can ? this.cu.want : -1);
  }
  placeBubble(el, sp) {
    const W = this.ui.clientWidth;
    const bw = el.offsetWidth || this.u * 124;
    const tools = this.ui.querySelector('#side-r').getBoundingClientRect();
    const top = Math.max(sp.y - this.u * 40, tools.bottom - this.ui.getBoundingClientRect().top + this.u * 8);
    el.style.left = `${W - bw - this.u * 8}px`; // pinned to the right margin, clear of the stands
    el.style.top = `${top}px`;
  }

  /** The card the shopkeeper holds up on the mat for the visitor. */
  holdCard(id) {
    if (this.held && this.held.id === id && !this.held.leaving) return;
    if (this.held && !this.held.leaving) {
      const h = this.held;
      h.leaving = { t: 0, to: null };
    }
    if (id < 0) {
      this.held = null;
      return;
    }
    this.heldFeatured = false;
    const c = new Card25D(id, this.s.owned[id][1], Math.min(230, Math.round(this.heldHome().h / 1.4)));
    c.group.renderOrder = 45;
    this.stage.layer(40).add(c.group);
    c.enter = 0;
    c.id = id;
    this.held = c;
    (this.heldAll = this.heldAll || []).push(c);
  }
  /** Centre of the held card: midway between the stand labels and the haggle row, on any screen height. */
  /** The idle goal line: a full album turns it into the Rainbow Foil chase, so the finished collector always has a goal. */
  waitGoal() {
    const own = CARDS.filter((c) => this.s.owned[c.id][0] > 0);
    if (own.length < CARDS.length) return this.hud.setGoal(t('g_wait'), '🔔');
    const top = own.filter((c) => this.s.owned[c.id][1] >= MAX_TIER).length;
    this.hud.setGoal(`${t('tier6')} ${top}/${CARDS.length}`, '🌈');
  }
  heldHome() {
    const top = this.stage.bgPos(0, 0.558).y - 44;
    const bottom = -this.stage.FH / 2 + (136 + 8) * 2;
    return { x: 0, y: (top + bottom) / 2, h: top - bottom - 12 };
  }

  doSell() {
    const cu = this.cu;
    if (!cu || !this.visitor.here) return;
    const first = this.s.sales === 0;
    const res = P.sell(this.s, cu);
    if (!res) return;
    this.cu = null;
    const card = this.held;
    if (card) card.leaving = { t: 0, to: this.visitor.anchor() };
    this.held = null;
    [...this.hud.L.querySelectorAll('.bubble,.haggle,.duel')].forEach((e) => e.remove());
    this.visitor.happy();
    const a = this.stage.toScreen(this.visitor.anchor().x, this.visitor.anchor().y);
    this.hud.float(`+${res.coins} ${img('icon_coin', 'fi')}`, a.x, a.y, '#ffe28a');
    if (res.tip) setTimeout(() => this.hud.float(`${esc(t('tip', { n: res.tip }))}`, a.x, a.y + 30, '#9effc8'), 250);
    this.audio.play('sfx_coins', { vol: 0.9 });
    this.haptic('success');
    const hp = this.heldHome();
    this.stage.burst(hp.x, hp.y + 120, { n: 26, colors: ['#ffe28a', '#ffc23a', '#ffffff'], speed: 380, size: 24 });
    if (first) {
      this.cine.beat({ x: this.visitor.x, y: this.visitor.home.y + this.visitor.hgt * 0.7, zoom: 1.3, dur: 1.3, prio: 2, slow: 0.6, onPeak: () => this.hud.toast(t('sold')) });
      this.s.tut.sold = true;
    } else this.hud.toast(t('sold'));
    this.handleLevels(res.levels);
    this.save();
    setTimeout(() => this.visitor.leave(() => (this.visitorWait = this.cfg.economy.visitorGap)), 700);
    this.syncCounts();
  }
  doRaise() {
    const cu = this.cu;
    if (!cu || cu.raised || P.spare(this.s, cu.want) <= 0) return;
    const r = P.haggleRaise(cu, this.rng);
    const off = this.ui.querySelector('#offer');
    if (r === 'up') {
      this.visitor.happy();
      this.audio.play('sfx_coins', { vol: 0.5, rate: 1.3 });
      this.hud.toast(t('raise_up', { n: cu.offer }), '#9effc8');
      if (off) {
        off.textContent = cu.offer;
        off.animate([{ transform: 'scale(1.6)', color: '#1f9e5a' }, { transform: 'scale(1)' }], { duration: 400 });
      }
    } else {
      this.visitor.droop();
      this.audio.tick(330);
      this.hud.toast(t('raise_kept'), '#ffd0e0');
    }
    this.renderCounter();
  }
  doSwap() {
    const cu = this.cu;
    if (!cu) return;
    if (P.swapRequest(this.s, cu, this.rng, this.cfg.economy.priceMult)) {
      this.audio.play('sfx_whoosh', { vol: 0.5, rate: 1.3 });
      this.visitor.happy();
      this.hud.toast(t('swap_ok'));
      this.renderCounter();
    } else this.hud.toast(t('swap_no'), '#ffd0e0');
  }
  claimVip() {
    const key = P.todayKey();
    const r = P.claimVip(this.s, key);
    if (!r) return;
    [...this.hud.L.querySelectorAll('.bubble,.haggle')].forEach((e) => e.remove());
    this.visitor.happy();
    this.cine.beat({ x: this.visitor.x, y: this.visitor.home.y + this.visitor.hgt * 0.7, zoom: 1.3, dur: 1.4, prio: 3, slow: 0.5, onPeak: () => {
      this.stage.burst(this.visitor.x, this.visitor.home.y + this.visitor.hgt * 0.7, { n: 60, colors: ['#ff9ad5', '#ffe28a', '#9ee7ff', '#ffffff'], speed: 560, size: 26 });
      this.audio.play('sfx_levelup', { vol: 0.9 });
      this.haptic('success');
    } });
    // every gift is listed on the sheet (the pack itself is saved as owed, so closing the app never loses it)
    const parts = this.rewardParts(r);
    if (r.decor != null) this.syncDecor(false);
    setTimeout(() => {
      this.syncStands();
      this.rewardSheet(t('vip_title'), parts, r.pack != null ? () => this.openFreePack(r.pack) : null, P.VIP[r.day].who);
    }, 900);
    this.cu = null;
    this.save();
    this.syncCounts();
    setTimeout(() => this.visitor.leave(() => (this.visitorWait = this.cfg.economy.visitorGap)), 1600);
  }
  /** Short labelled lines for a reward: coins, starflakes, a pack, a card and its tier, a decor piece. */
  rewardParts(r) {
    const parts = [];
    if (r.coins) parts.push(`${img('icon_coin', 'fi')} +${r.coins}`);
    if (r.flakes) parts.push(`${img('icon_flake', 'fi')} ${esc('+' + t('r_flakes', { n: r.flakes }))}`);
    if (r.pack != null && r.pack >= 0) parts.push(`${img('foil_pack', 'fi')} ${esc(t('r_pack', { s: t('s_' + SERIES[r.pack].key) }))}`);
    if (r.card != null) parts.push(`${img(CARDS[r.card].art, 'fi')} ${esc(CARDS[r.card].name)} · ${esc(t('tier' + this.s.owned[r.card][1]))}`);
    if (r.decor != null) parts.push(`${img(['decor_lamp', 'decor_cocoa', 'decor_register', 'decor_cloud'][r.decor], 'fi')} ${esc(t('dec_' + r.decor))}`);
    return parts;
  }
  /** Opens the first owed gift pack when the shop is calm (after a reload, or a reward sheet closed another way). */
  openPendingSoon() {
    clearTimeout(this.pendT);
    this.pendT = setTimeout(() => {
      if (this.mode === 'shop' && this.s.pendingPacks.length && !this.hud.sheetOpen && !this.inspectView && !this.cine.busy) this.openFreePack(this.s.pendingPacks[0]);
    }, 700);
  }
  openFreePack(sid) {
    P.takePendingPack(this.s, sid);
    const res = P.rollPack(this.s, sid, this.rng);
    const out = P.openPack(this.s, res);
    this.save();
    this.mode = 'shop';
    this.go('pack', { sid, results: out.results, levels: out.levels });
  }

  afterClash(res) {
    const rw = clashReward(this.s, res);
    this.s.coins += rw.coins;
    this.s.flakes += rw.flakes;
    const foilId = res.win && rw.foil ? P.foilBest(this.s) : -1; // the first win turns your best card Rainbow Foil
    if (res.win) {
      this.s.clashWins += 1;
      this.s.pendingPacks.push(rw.pack); // owed until opened, saved now
    }
    const lv = P.addXp(this.s, P.DEFAULTS.xpClash);
    this.save();
    if (foilId >= 0) this.syncStands();
    const parts = this.rewardParts({ coins: rw.coins, flakes: rw.flakes, pack: res.win ? rw.pack : -1, card: foilId >= 0 ? foilId : null });
    const cu = this.cu;
    if (cu) cu.clash = false;
    this.view.phase = 'end';
    this.mode = 'clash';
    if (res.win) {
      this.audio.play('sfx_win', { vol: 1 });
      this.stage.burst(0, 0, { n: 80, colors: ['#ffe28a', '#ff9ad5', '#9effc8', '#9ee7ff'], speed: 720, size: 30, life: 1.3 });
      this.haptic('success');
    }
    this.dimTarget = 0.3; // both rows of the duel stay readable behind the result
    // a loss says why and how to win next time, and offers one rematch (once per duel offer, so it is no coin farm)
    let again = false;
    this.rewardSheet(res.win ? t('cl_win') : t('cl_lose'), parts, () => {
      this.handleLevels(lv);
      this.mode = 'shop';
      if (this.view) this.view.dispose();
      this.view = null;
      if (again) return this.go('clash');
      this.go('shop');
      if (res.win) this.openFreePack(rw.pack);
    }, null, true);
    if (!res.win) {
      const c = this.view && this.view.c, lost = res.lanes.findIndex((r, l) => !r.win && c && c.lanes[l].kind === 'element');
      const tip = lost >= 0 ? t('cl_tip_elem', { e: t('el_' + c.lanes[lost].element) }) : t('cl_tip_pow');
      const rw2 = this.hud.S.querySelector('.reward');
      if (rw2) {
        rw2.insertAdjacentHTML('afterbegin', `<div class="cl-hint"><span class="i">${ico('bolt')}</span><span class="lbl">${esc(tip)}</span></div>`);
        if (!this.rematched) {
          const b = document.createElement('button');
          b.className = 'big violet cl-again';
          b.innerHTML = `<span class="i">${ico('swords')}</span><span class="lbl">${esc(t('cl_again'))}</span>`;
          rw2.appendChild(b);
          this.hud.tap(b, () => { this.rematched = true; again = true; this.hud.closeSheet(); });
        }
      }
    }
    // on short screens the board slides up so the score row stays clear of the result sheet
    const sh = this.hud.S.querySelector('.sheet');
    const pills = this.view && this.view.ui ? [...this.view.ui.querySelectorAll('.vs')] : [];
    if (sh && pills.length) {
      const cl = sh.querySelector('.close');
      const top = this.hud.S.getBoundingClientRect().top + sh.offsetTop + Math.min(0, cl ? cl.offsetTop : 0); // the Close tab overhangs the sheet
      const foot = Math.max(...pills.map((e) => e.getBoundingClientRect().bottom));
      const d = foot + this.u * 8 - top;
      if (d > 0) this.view.lift(d);
    }
  }

  handleLevels(levels) {
    if (!levels || !levels.length) return;
    const lv = levels[levels.length - 1];
    const unlocked = SERIES.find((s) => s.unlock === lv);
    setTimeout(() => {
      this.cine.beat({ x: 0, y: this.stage.FH * 0.38, zoom: 1.12, dur: 1.2, prio: 2, slow: 0.7, onPeak: () => {
        this.hud.toast(t('levelup', { n: lv }), '#ffe28a');
        this.audio.play('sfx_levelup', { vol: 1 });
        this.audio.duck(1.2);
        this.stage.burst(0, this.stage.FH * 0.38, { n: 50, colors: ['#ffe28a', '#ff9ad5', '#ffffff'], speed: 600, size: 26 });
        const lvEl = this.ui.querySelector('#p-lvl');
        if (lvEl) {
          lvEl.classList.remove('bump');
          void lvEl.offsetWidth;
          lvEl.classList.add('bump');
        }
      } });
      if (unlocked) setTimeout(() => this.hud.toast(t('unlocked'), '#9ee7ff'), 1500);
    }, 400);
    this.syncCounts();
  }

  // ---------- sheets
  rewardSheet(title, parts, onClose, portrait, low = false) {
    const where = low ? { bottom: 'calc(var(--u)*24 + env(safe-area-inset-bottom,0px))' } : { top: 'calc(var(--u)*200 + env(safe-area-inset-top,0px))' };
    const body = this.hud.sheet(title, `<div class="reward">${portrait ? img(portrait, 'por') : ''}<div class="items">${parts.map((p) => `<div class="it">${p}</div>`).join('')}</div><button class="big gold" id="rok"><span class="lbl">${esc(t('collect'))}</span></button></div>`, { onClose, ...where });
    this.hud.tap(body.querySelector('#rok'), () => this.hud.closeSheet());
  }

  sheetPacks() {
    if (this.mode === 'pack' || this.mode === 'clash' || this.mode === 'title') return;
    const s = this.s;
    const rows = SERIES.map((ser) => {
      const un = P.isSeriesUnlocked(s, ser.id);
      const cost = P.packCost(ser.id, this.cfg.economy.packMult);
      const n = P.seriesOwnedCount(s, ser.id);
      const tint = `rgb(${ser.tint.map((v) => Math.round(v * 255)).join(',')})`;
      return `<div class="row"><span class="packwrap" style="--pc:${tint}">${img('foil_pack', 'packimg')}</span>
        <div class="grow"><div class="t1">${esc(t('s_' + ser.key))}</div><div class="t2">${esc(t('p_4cards'))} · ${esc(t('alb_count', { a: n, b: 6 }))}</div></div>
        <button class="big ${un ? (s.coins >= cost ? 'gold' : 'off') : 'off'}" data-sid="${ser.id}">${un ? `${img('icon_coin')}<span class="num">${cost}</span>` : `🔒 <span class="lbl">${esc(t('locked', { n: ser.unlock }))}</span>`}</button></div>`;
    }).join('');
    const body = this.hud.sheet(t('packs_title'), `<div class="scroll packs">${rows}</div>`);
    body.querySelectorAll('[data-sid]').forEach((b) => this.hud.tap(b, () => {
      const sid = +b.dataset.sid;
      if (!P.isSeriesUnlocked(s, sid)) return;
      if (!P.buyPack(s, sid, this.cfg.economy.packMult)) {
        this.hud.toast(t('no_coins'), '#ffd0e0');
        return;
      }
      this.audio.play('sfx_coins', { vol: 0.6, rate: 0.9 });
      const res = P.rollPack(s, sid, this.rng);
      const out = P.openPack(s, res);
      this.save();
      this.hud.closeSheet(true);
      if (this.inspectView) this.closeInspect();
      if (this.mode !== 'shop') this.go('shop');
      this.go('pack', { sid, results: out.results, levels: out.levels });
    }));
  }

  /** Puts card id on a stand (first empty one, or the one showing the weakest card). */
  pickStand(id, slot) {
    const s = this.s;
    if (slot == null) {
      slot = s.display.indexOf(-1);
      if (slot < 0) {
        let lo = 1e9;
        s.display.forEach((d, i) => {
          const v = CARDS[d].power * s.owned[d][1];
          if (v < lo) {
            lo = v;
            slot = i;
          }
        });
      }
    }
    P.setDisplay(s, slot, id);
    if (!s.tut.show) s.tut.show = true;
    this.save();
    this.hud.closeSheet(true);
    if (this.inspectView) this.closeInspect();
    if (this.mode !== 'shop') this.go('shop');
    this.syncStands();
    const p = this.standPos[slot];
    this.cine.beat({ x: p.x, y: p.y, zoom: 1.35, dur: 1.1, prio: 2, slow: 0.7, bars: 0.6, onPeak: () => {
      this.stage.ring(p.x, p.y, 300, RARITY_COLOR[CARDS[id].rarity], 0.5);
      this.stage.burst(p.x, p.y, { n: 30, colors: [RARITY_COLOR[CARDS[id].rarity], '#ffffff'], speed: 360, size: 20 });
      this.audio.play('sfx_sparkle', { vol: 0.7 });
      this.hud.float(`${esc(t('tip', { n: P.displayTip(s) }))}`, this.stage.toScreen(p.x, p.y).x, this.stage.toScreen(p.x, p.y).y - 40, '#9effc8');
    } });
    this.renderStandTags();
  }
  sheetStand(slot) {
    const s = this.s;
    const own = CARDS.filter((c) => s.owned[c.id][0] > 0).sort((a, b) => b.power * s.owned[b.id][1] - a.power * s.owned[a.id][1]);
    const cells = own.map((c) => `<button class="cell" data-id="${c.id}" style="--rc:${RARITY_COLOR[c.rarity]}">${img(c.art)}<span class="cn">${esc(c.name)}</span><span class="ctier">${esc(t('tier' + s.owned[c.id][1]))}</span></button>`).join('');
    const body = this.hud.sheet(t('a_show'), `<div class="cardgrid scroll">${cells}</div>`);
    body.querySelectorAll('[data-id]').forEach((b) => this.hud.tap(b, () => this.pickStand(+b.dataset.id, slot)));
  }
  renderStandTags() {
    [...this.hud.L.querySelectorAll('.standtag,.matprop')].forEach((e) => e.remove());
    if (this.mode !== 'shop') return;
    // the Prism Box (left) and the polish pad (right) live on the mat beside the held card, once the basics are learnt
    if (this.s.tut.polish || this.s.tut.skip) {
      const hh = this.heldHome();
      const cw = hh.h / 1.4;
      [[-1, 'box', img('prism_box') || `<span class="pad">${ico('gem')}</span>`, t('t_box'), () => this.sheetPrism()],
        [1, 'pad', `<span class="pad">${ico('sparkle')}</span>`, t('tab_polish'), () => this.go('polish')]].forEach(([side, k, art, label, fn]) => {
        if (k === 'pad' && this.hud.L.querySelector('.duel')) return; // the duel offer takes that corner of the mat
        const sp = this.stage.toScreen(side * (cw / 2 + (360 - cw / 2) / 2), hh.y);
        const el = this.hud.button(`matprop ${k}`, art, label, fn);
        el.dataset.k = k; // the Prism Box on the mat carries its own ready dot
        this.hud.L.appendChild(el);
        el.style.left = `${sp.x}px`;
        el.style.top = `${sp.y}px`;
      });
    }
    const empty = this.s.display.map((id, i) => (id < 0 ? i : -1)).filter((i) => i >= 0);
    const showTag = empty.length === this.s.display.length ? empty[Math.floor(empty.length / 2)] : empty[0]; // one "Showcase" label per row of empty stands
    this.s.display.forEach((id, i) => {
      // an empty stand says what it is for (one label for the row); a filled one names its card in readable type under it
      if (id < 0 && i !== showTag) return;
      const p = this.standPos[i];
      const sp = this.stage.toScreen(p.x, p.y - this.cfg.showcase.cardWidth * 0.7 - 4);
      const el = this.hud.add(`<div class="standtag${id >= 0 ? ' named' : ''}"><span class="lbl">${esc(id >= 0 ? CARDS[id].name : t('a_show'))}</span></div>`);
      el.dataset.i = i;
      el.style.left = `${sp.x}px`;
      el.style.top = `${sp.y}px`;
    });
  }

  sheetVip() {
    const s = this.s;
    const key = P.todayKey();
    const pend = P.pendingVip(s, key);
    // one row per day with its gifts, so the Day 7 Mythic Gold card is in view from the first day
    const done = s.vip.day % P.VIP.length; // days claimed this week
    const rows = P.VIP.map((v, i) => {
      const pv = P.vipPreview(s, i);
      const gifts = [];
      if (pv.coins) gifts.push(`${img('icon_coin', 'gi')}<span class="num">${pv.coins}</span>`);
      if (pv.pack != null) gifts.push(`${img('foil_pack', 'gi')}<span>${esc(t('r_pack', { s: t('s_' + SERIES[pv.pack].key) }))}</span>`);
      if (pv.flakes) gifts.push(`${img('icon_flake', 'gi')}<span>${esc(t('r_flakes', { n: pv.flakes }))}</span>`);
      if (pv.card != null) gifts.push(`${img(CARDS[pv.card].art, 'gi')}<span>${esc(CARDS[pv.card].name)} · ${esc(t('tier' + pv.tier))}</span>`);
      if (pv.foil) gifts.push(`<span>🌈 ${esc(t('tier5'))}</span>`);
      if (pv.decor != null) gifts.push(`${img(['decor_lamp', 'decor_cocoa', 'decor_register', 'decor_cloud'][pv.decor], 'gi')}<span>${esc(t('dec_' + pv.decor))}</span>`);
      const state = i < done ? 'got' : i === pend ? 'next' : '';
      const mark = i < done ? '<span class="vok">✓</span>' : i === pend ? `<span class="vtoday">${esc(t('today'))}</span>` : '';
      return `<div class="row vrow ${state} ${i === 6 ? 'big7' : ''}">${img(v.who, 'vpor')}<div class="grow"><div class="t2">${esc(t('vip_day', { n: i + 1 }))}</div><div class="gifts">${gifts.map((g) => `<span class="g">${g}</span>`).join('')}</div></div>${mark}</div>`;
    }).join('');
    const msg = pend >= 0 ? t('vip_hello') : t('vip_come');
    this.hud.sheet(`${t('vip_title')} · ${t('vip_week', { n: P.vipWeek(s) })}`, `<div class="scroll vlist">${rows}</div><div class="vipmsg">${esc(msg)}</div>`);
  }

  /** The Prism Box keeps a card for 12 hours with no undo, so the choice is confirmed first. */
  confirmPrism(id) {
    const s = this.s, c = CARDS[id];
    const body = this.hud.sheet(t('prism_title'), `<div class="prismtop">${img(c.art, 'prismimg')}<div class="t1">${esc(c.name)}</div><div class="t2">${esc(t('prism_sure', { c: c.name }))}</div></div>
      <div class="pairbtn"><button class="big off2" id="pno"><span class="lbl">${esc(t('cancel'))}</span></button><button class="big gold" id="pyes"><span class="i">💎</span><span class="lbl">${esc(t('prism_put'))}</span></button></div>`);
    this.hud.tap(body.querySelector('#pno'), () => this.sheetPrism());
    this.hud.tap(body.querySelector('#pyes'), () => {
      if (P.putInPrism(s, id, Date.now())) {
        this.audio.play('sfx_sparkle', { vol: 0.6 });
        this.save();
        this.sheetPrism();
      }
    });
  }
  sheetPrism() {
    const s = this.s;
    const now = Date.now();
    if (s.prism.card < 0) {
      const own = CARDS.filter((c) => s.owned[c.id][0] > 0 && s.owned[c.id][1] < MAX_TIER);
      const cells = own.map((c) => `<button class="cell" data-id="${c.id}" style="--rc:${RARITY_COLOR[c.rarity]}">${img(c.art)}<span class="cn">${esc(c.name)}</span><span class="ctier">${esc(t('tier' + s.owned[c.id][1]))}</span></button>`).join('');
      const body = this.hud.sheet(t('prism_title'), `<div class="prismtop">${img('prism_box', 'prismimg')}<div class="t2">${esc(t('prism_hint'))}</div><div class="t1">${esc(t('prism_empty'))}</div></div><div class="cardgrid scroll short">${cells}</div>`);
      body.querySelectorAll('[data-id]').forEach((b) => this.hud.tap(b, () => this.confirmPrism(+b.dataset.id)));
      return;
    }
    const k = P.prismProgress(s, now);
    const left = Math.max(0, P.DEFAULTS.prismHours * 3600000 * (1 - k));
    const mins = Math.ceil(left / 60000), hh = Math.floor(mins / 60), mm = mins % 60;
    const c = CARDS[s.prism.card];
    const body = this.hud.sheet(t('prism_title'), `<div class="prismtop">${img('prism_box', 'prismimg glow')}<div class="t1">${esc(c.name)}</div>
      <div class="bar"><b style="width:${Math.round(k * 100)}%"></b></div>
      <div class="t2">${k >= 1 ? '✨' : esc(t('prism_wait', { t: `${hh}h ${mm}m` }))}</div>
      <button class="big ${k >= 1 ? 'gold' : 'off'}" id="pop"><span class="i">💎</span><span class="lbl">${esc(t('prism_open'))}</span></button></div>`);
    this.hud.tap(body.querySelector('#pop'), () => {
      const id = P.claimPrism(s, Date.now());
      if (id < 0) return;
      this.save();
      this.hud.closeSheet(true);
      if (this.mode !== 'shop') this.go('shop');
      this.inspect(id, 'shop');
      const p = this.stage.framePos(0.5, 0.46);
      this.cine.beat({ x: p.x, y: p.y, zoom: 1.2, dur: 1.6, prio: 4, stop: 0.1, slow: 0.4, onPeak: () => {
        this.stage.showRays(p.x, p.y, 900, '#ffcf3d', 1.6);
        this.stage.ring(p.x, p.y, 800, '#ffe28a', 0.8);
        this.stage.burst(p.x, p.y, { n: 80, colors: ['#ffe28a', '#ffcf3d', '#ffffff'], speed: 700, size: 30, life: 1.3 });
        this.audio.play('sfx_rare', { vol: 1 });
        this.audio.duck(1.6);
        this.haptic('success');
        this.hud.toast(t('tier6'), '#ffcf3d');
      } });
      this.syncStands();
      this.syncCounts();
    });
  }

  sheetDecor() {
    const s = this.s;
    const names = ['decor_lamp', 'decor_cocoa', 'decor_register', 'decor_cloud'];
    const rows = names.map((k, i) => {
      const own = s.decor[i];
      const cost = P.DEFAULTS.decorCost[i];
      return `<div class="row">${img(k, 'decimg')}<div class="grow"><div class="t1">${esc(t('dec_' + i))}</div><div class="t2">${esc(t('decor_tip'))}</div></div>
        <button class="big ${own ? 'green off' : s.coins >= cost ? 'gold' : 'off'}" data-i="${i}">${own ? `✓ <span class="lbl">${esc(t('owned'))}</span>` : `${img('icon_coin')}<span class="num">${cost}</span>`}</button></div>`;
    }).join('');
    const body = this.hud.sheet(t('decor_title'), `<div class="scroll">${rows}</div>`);
    body.querySelectorAll('[data-i]').forEach((b) => this.hud.tap(b, () => {
      const i = +b.dataset.i;
      if (s.decor[i]) return;
      if (!P.buyDecor(s, i)) {
        this.hud.toast(t('no_coins'), '#ffd0e0');
        return;
      }
      this.audio.play('sfx_coins', { vol: 0.7 });
      this.save();
      this.hud.closeSheet(true);
      this.syncDecor(false);
      const m = this.decorMeshes[i];
      setTimeout(() => {
        const bs = m.userData.base;
        if (!bs) return;
        this.cine.beat({ x: bs.x, y: bs.y, zoom: 1.3, dur: 1, prio: 2, slow: 0.7, bars: 0.5, onPeak: () => {
          this.stage.burst(bs.x, bs.y, { n: 30, colors: ['#ffe28a', '#ff9ad5', '#ffffff'], speed: 380, size: 20 });
          this.audio.play('sfx_sparkle', { vol: 0.7 });
        } });
      }, 200);
      this.syncCounts();
    }));
  }

  sheetRank() {
    const s = this.s;
    const mine = P.collectorPower(s);
    const body = this.hud.sheet(t('rank_title'), `<div class="board"><div class="row me"><span class="rk">⭐</span><div class="grow"><div class="t1">${esc(t('you'))}</div></div><span class="num pw">${fmt(mine)}</span></div><div id="lbrows"><div class="lbnote">${esc(t('loading'))}…</div></div></div>`);
    // only the platform's real weekly board is shown; nothing is made up when it is empty or unreachable
    const box = body.querySelector('#lbrows');
    const empty = () => {
      if (box.isConnected) box.innerHTML = `<div class="lbnote">${esc(t('rank_empty'))}</div>`;
    };
    try {
      if (!hasLib() || !lib.getTopNEntriesFromLeaderboard) return empty();
      Promise.resolve(lib.getTopNEntriesFromLeaderboard(5)).then((res) => {
        const list = res && (res.entries || res.data || res);
        const rows = Array.isArray(list) ? list.filter((e) => e && Number.isFinite(+e.score)).slice(0, 5) : [];
        if (!box.isConnected) return;
        if (!rows.length) return empty();
        box.innerHTML = rows.map((e, i) => `<div class="row"><span class="rk num">${e.rank || i + 1}</span><div class="grow"><div class="t1">${esc(e.username || e.name || '—')}</div></div><span class="num pw">${fmt(+e.score)}</span></div>`).join('');
      }, empty);
    } catch (e) {
      empty();
    }
  }

  bestCard() {
    const own = CARDS.filter((c) => this.s.owned[c.id][0] > 0);
    if (!own.length) return 1;
    return own.sort((a, b) => b.power * this.s.owned[b.id][1] - a.power * this.s.owned[a.id][1])[0].id;
  }
  sharePoster(id) {
    const poster = drawPoster(this.s, id, fmt(P.collectorPower(this.s)));
    this.audio.play('sfx_camera', { vol: 0.9 });
    this.flash();
    try {
      if (hasLib() && lib.share) Promise.resolve(lib.share({ image: poster, title: t('share_title'), text: t('share_text') })).catch(() => {});
    } catch (e) { /* share unavailable */ }
  }
  flash() {
    const f = this.hud.add('<div class="flash"></div>', this.hud.F);
    setTimeout(() => f.remove(), 500);
  }

  claimChest(sid) {
    const r = P.claimChest(this.s, sid);
    if (!r) return;
    this.save();
    const p = this.stage.framePos(0.5, 0.5);
    this.cine.beat({ x: p.x, y: p.y, zoom: 1.15, dur: 1.4, prio: 3, slow: 0.5, onPeak: () => {
      this.stage.showRays(p.x, p.y, 900, '#ffe28a', 1.3);
      this.stage.burst(p.x, p.y, { n: 70, colors: ['#ffe28a', '#ff9ad5', '#9ee7ff', '#ffffff'], speed: 680, size: 28 });
      this.audio.play('sfx_win', { vol: 0.9 });
      this.haptic('success');
    } });
    this.rewardSheet(t('chest'), [`+${r.coins} ${img('icon_coin', 'fi')}`, `+${r.flakes} ${img('icon_flake', 'fi')}`], () => {
      this.handleLevels(r.levels);
      if (this.view && this.view.renderUi) this.view.renderUi();
    });
    this.syncCounts();
  }

  /** The bench calls this when a rub completes; the first polish of the tutorial is free. */
  doPolish(id) {
    if (this.tutPolishFree() && !P.canPolish(this.s, id)) {
      const c = P.polishCost(this.s, id);
      if (c != null) this.s.flakes += c - this.s.flakes > 0 ? c - this.s.flakes : 0;
    }
    const r = P.polish(this.s, id);
    if (!r) return null;
    if (!this.s.tut.polish) this.s.tut.polish = true;
    this.save();
    this.syncStands();
    this.syncCounts();
    this.handleLevels(r.levels);
    return r;
  }
  tutPolishFree() {
    return !this.s.tut.polish && !this.s.tut.skip;
  }

  // ---------- tutorial
  onTut(ev) {
    this.tutEv = ev;
  }
  tutStep() {
    const s = this.s;
    if (s.tut.skip || this.mode === 'title') return null;
    if (this.cine.busy || this.stage.camFocus.k > 0.04 || this.hud.sheetOpen && !(this.mode === 'shop' && !s.tut.show && this.hud.S.querySelector('.cardgrid'))) return null;
    if (this.mode === 'pack' && this.view && !s.tut.rip) {
      if (this.view.phase === 'rip') return { rect: () => this.view.tearRect(), text: t('g_rip'), n: 1, g: 'swipe' };
      if (this.view.phase === 'peel' && this.view.next < this.view.cards.length) return { rect: () => this.view.cardRect(), text: t('g_peel'), n: 2, g: 'tap' };
      if (this.view.collectEl) return { rect: () => this.hud.rectOf(this.view.collectEl), text: t('collect'), n: 3 };
      return null;
    }
    if (this.mode === 'shop' && !s.tut.sold) {
      // learn the gesture: the hand drags the card up to the visitor (the Sell button still works too)
      if (this.cu && this.cu.vip == null && P.spare(s, this.cu.want) > 0 && this.held && !this.held.leaving) return { rect: () => this.sellPath(), text: t('g_drag_sell'), n: 4, g: 'drag' };
      return null;
    }
    if (this.mode === 'shop' && !s.tut.show && !this.cu && s.tut.sold) {
      const grid = this.hud.S.querySelector('.cardgrid .cell');
      if (grid) return { rect: () => this.hud.rectOf(grid), text: t('a_show'), below: true, n: 5 }; // the sheet title sits above
      return { rect: () => this.standRect(1), text: t('g_show'), n: 5, g: 'tap' };
    }
    if (!s.tut.polish && s.tut.show) {
      if (this.mode === 'shop' && !this.cu) return { rect: () => this.hud.rectOf(this.hud.el('polish')), text: t('g_polish'), n: 6 };
      if (this.mode === 'polish' && this.view && !this.inspectView) return { rect: () => this.view.cardRect(), text: t('g_polish'), below: true, n: 6, g: 'rub' };
    }
    return null;
  }
  standRect(i) {
    const p = this.standPos[i];
    const w = this.cfg.showcase.cardWidth, h = w * 1.4;
    const a = this.stage.toScreen(p.x - w / 2, p.y + h / 2), b = this.stage.toScreen(p.x + w / 2, p.y - h / 2);
    const r = { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
    // the spotlight takes in the stand's name tag too, so its ring never cuts through the label
    const tg = this.hud.L.querySelector(`.standtag[data-i="${i}"]`), q = tg && this.hud.rectOf(tg);
    if (!q) return r;
    const x = Math.min(r.x, q.x), y = Math.min(r.y, q.y);
    return { x, y, w: Math.max(r.x + r.w, q.x + q.w) - x, h: Math.max(r.y + r.h, q.y + q.h) - y };
  }
  updateTut() {
    const st = this.tutStep();
    const key = st ? `${this.mode}|${st.text}` : null; // same tip on a new target still moves the spotlight
    if (key !== this.tutKey) {
      this.tutKey = key;
      // learning by doing: each step done gets a small cheer where it happened; the last one a big one
      const prev = this.tutPrev;
      let cheer = false;
      if (prev && st && st.n > prev.n && !this.s.tut.skip) {
        cheer = true; // "Nice!" heads the next tip card, so it never lands on a button
        const r = this.hud.lastSpot; // where the finished step last was on screen
        if (r) {
          const u = this.hud.ui.getBoundingClientRect();
          const w = this.stage.toWorld(u.left + r.x + r.w / 2, u.top + r.y + r.h / 2);
          this.stage.burst(w.x, w.y, { n: 14, colors: ['#9effc8', '#ffe28a', '#ffffff'], speed: 260, size: 18 });
        }
        this.audio.chime(Math.min(6, prev.n + 1));
      }
      if (st) this.tutPrev = st;
      if (st) this.hud.spot(st.rect, st.text, () => this.skipTut(), !!st.below, { n: st.n, total: 6, g: st.g, cheer: cheer ? t('tut_nice') : '' });
      else this.hud.unspot();
      if (!st && prev && this.s.tut.polish && !this.s.tut.skip && !this.tutCheered) {
        this.tutCheered = true;
        this.tutPrev = null;
        setTimeout(() => {
          this.hud.toast(t('tut_done'), '#ffe28a');
          this.audio.play('sfx_rare', { vol: 0.7 });
          this.haptic('success');
        }, 1700);
      }
    }
    this.hud.follow();
    this.updateNudge();
  }
  /** After the tutorial: the one control that moves the shop forward right now breathes with a soft gold glow. */
  updateNudge() {
    const s = this.s;
    let el = null;
    if (this.mode === 'shop' && (s.tut.polish || s.tut.skip) && !this.hud.sheetOpen && !this.inspectView && !this.cine.busy) {
      const sell = this.ui.querySelector('.hg.ok:not(.off)');
      el = (sell && this.cu && P.spare(s, this.cu.want) > 0 && sell) || this.ui.querySelector('.duel') || (this.ui.querySelector('.pill .dot, .tool .dot, .tab .dot') || {}).parentElement || null;
    }
    if (el === this.nudged) return;
    if (this.nudged) this.nudged.classList.remove('nudge');
    this.nudged = el;
    if (el) el.classList.add('nudge');
  }
  /**
   * Stuck detector, every mode: no touch for 6 s pops the goal line and pulses the next control, 12 s brings an
   * animated hand doing the move, 22 s a soft spotlight and one sentence. After a tutorial Skip the first pack's
   * hand comes at once, so skipping the dim never skips the help. Any press clears it.
   */
  updateStuck(now) {
    const s = this.s, H = this.cfg.help;
    if (!this.lastTouch) this.lastTouch = now;
    const quiet = this.mode === 'title' || this.tutKey || this.hud.sheetOpen || this.cine.busy || this.inspectView;
    const tg = quiet ? null : this.helpTarget();
    const idle = now - this.lastTouch;
    const early = this.mode === 'pack' && s.tut.skip && !this.helpUsed; // just skipped: show the move straight away
    // after a skip the hand is up at once, so the spotlight comes one step sooner (at handMs) for a player still stuck
    const lv = quiet ? 0 : idle >= (early ? H.handMs : H.spotMs) ? 3 : idle >= H.handMs || (early && idle >= H.afterSkipMs) ? 2 : idle >= H.popMs ? 1 : 0;
    if (lv !== this.helpLv || lv >= 2) this.hud.idleHelp(lv, tg && tg.rect, tg ? tg.text : '', tg ? tg.g : 'tap', this.nudged || null);
    this.helpLv = lv;
  }
  /** What the stuck help points at in the current mode: { rect(), text, g } or null (then only the goal line pops). */
  helpTarget() {
    const goal = () => (this.ui.querySelector('#goal-t') || {}).textContent || '';
    const dom = (el, g = 'tap') => el && { rect: () => this.hud.rectOf(el), text: goal(), g };
    const v = this.view;
    if (this.mode === 'pack' && v) {
      if (v.phase === 'rip') return { rect: () => v.tearRect(), text: t('g_rip'), g: 'swipe' };
      if (v.phase === 'peel' && v.next < v.cards.length) return { rect: () => v.cardRect(), text: t('g_peel'), g: 'tap' };
      if (v.collectEl) return { rect: () => this.hud.rectOf(v.collectEl), text: t('collect'), g: 'tap' };
      return null;
    }
    if (this.mode === 'polish' && v && v.cardRect) return { rect: () => v.cardRect(), text: t('g_polish'), g: 'rub' };
    if (this.mode === 'clash' && v && v.phase === 'place') return v.goEl ? dom(v.goEl) : { rect: () => v.handRect(), text: goal(), g: 'tap' };
    if (this.mode === 'shop' && this.cu && this.cu.vip == null && P.spare(this.s, this.cu.want) > 0 && this.heldRect()) return { rect: () => this.sellPath(), text: t('g_drag_sell'), g: 'drag' };
    if (this.mode === 'shop') return dom(this.nudged || this.ui.querySelector('.hg.ok:not(.off)') || this.hud.el('packs'));
    return null;
  }
  skipTut() {
    Object.assign(this.s.tut, { rip: true, sold: true, show: true, polish: true, skip: true });
    this.save();
    this.hud.unspot();
    this.tutKey = null;
    this.helpUsed = false; // the Skip press itself is not the move: the hand still shows it
  }

  // ---------- drag the counter card: up onto the visitor to sell, onto a stand to show it off
  /** Where the held card can go now: the visitor while it wants this card, the stands between visitors. */
  dropZones() {
    const c = this.drag && this.drag.c, cu = this.cu, st = this.stage;
    if (!c || c !== this.held) return [];
    if (cu && cu.vip == null && !this.heldFeatured && this.visitor.here && P.spare(this.s, cu.want) > 0) {
      const v = this.visitor, hw = v.hgt * v.ar * 0.42;
      const a = st.toScreen(v.x - hw, v.home.y + v.hgt), b = st.toScreen(v.x + hw, v.home.y + v.hgt * 0.3);
      return [{ key: 'sell', label: t('drop_sell'), r: { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y } }];
    }
    if (!cu && this.heldFeatured) return this.standPos.map((_, i) => ({ key: i, label: t('drop_show'), r: this.standRect(i) }));
    return [];
  }
  moveDrag(e, w) {
    const d = this.drag, c = d.c, u = this.ui.getBoundingClientRect();
    const dx = w.x - d.w0.x, dy = w.y - d.w0.y;
    if (!d.moved && Math.hypot(dx, dy) < 10) return;
    if (!d.moved) {
      d.moved = true;
      d.zones = this.dropZones();
      // each place the card can go lights up, labelled, while the card is in the hand
      d.els = d.zones.map((z) => {
        const el = this.hud.add(`<div class="dropz"><span class="lbl">${esc(z.label)}</span></div>`, this.hud.T); // above the tutorial dim
        Object.assign(el.style, { left: `${z.r.x - 6}px`, top: `${z.r.y - 6}px`, width: `${z.r.w + 12}px`, height: `${z.r.h + 12}px` });
        return el;
      });
      this.audio.play('sfx_whoosh', { vol: 0.35, rate: 1.4 });
      this.ui.classList.add('dragging'); // the tutorial hand steps aside while the real finger does the move
    }
    c.dx = dx;
    c.dy = dy;
    // the foil leans into the move, so the holo sheen slides under the finger
    const vx = w.x - d.px;
    d.px = w.x;
    c.setTilt(Math.max(-1, Math.min(1, vx / 14)), Math.max(-1, Math.min(1, dy / 260)));
    if (Math.random() < 0.35) this.stage.glints(this.heldHome().x + dx, this.heldHome().y + dy, c.w * 0.6, c.h * 0.6, 1);
    const x = e.clientX - u.left, y = e.clientY - u.top;
    const hit = d.zones.findIndex((z) => x > z.r.x - 20 && x < z.r.x + z.r.w + 20 && y > z.r.y - 20 && y < z.r.y + z.r.h + 20);
    const tgt = hit >= 0 ? d.zones[hit].key : null;
    if (tgt !== d.tgt) {
      d.tgt = tgt;
      d.tgtAt = performance.now();
      d.els.forEach((el, i) => el.classList.toggle('hot', i === hit));
      if (tgt != null) {
        this.audio.tick(990);
        this.haptic('medium');
      }
    }
  }
  /**
   * Ends a card drag. `lift` is a real finger lift: dropped on a lit place, the card is sold or shown off; lifted
   * without moving, it was a tap (the featured card opens for a closer look). Returns true when that tap opened it.
   */
  endDrag(lift) {
    const d = this.drag;
    if (!d) return false;
    if (!d.moved && !lift && this.heldFeatured && !this.cu && d.c === this.held) lift = true; // a lost lift after a still press was a tap
    this.drag = null;
    (d.els || []).forEach((el) => el.remove());
    this.ui.classList.remove('dragging');
    const c = d.c;
    if (d.moved && lift && d.tgt != null && c === this.held) {
      c.press = 1;
      if (d.tgt === 'sell') this.doSell(); // the card flies on from where it was dropped
      else {
        this.pickStand(c.id, d.tgt);
        c.dx = 0;
        c.dy = 0;
      }
      return false;
    }
    if (!d.moved && this.heldFeatured && !this.cu && c === this.held) {
      this.inspect(c.id, 'shop');
      return true;
    }
    if (d.moved) this.audio.play('sfx_whoosh', { vol: 0.25, rate: 0.9 }); // springs back to the counter
    return false;
  }
  /** The card and the visitor in one rect: the drag tutorial lights the whole path, the hand runs up it. */
  sellPath() {
    const r = this.heldRect(), v = this.visitor;
    if (!r || !v.here) return r;
    const hw = v.hgt * v.ar * 0.42, a = this.stage.toScreen(v.x - hw, v.home.y + v.hgt * 0.95);
    const x = Math.min(r.x, a.x), y = Math.min(r.y, a.y), x2 = Math.max(r.x + r.w, this.stage.toScreen(v.x + hw, 0).x);
    return { x, y, w: x2 - x, h: r.y + r.h - y, cardH: r.h, cardX: r.x + r.w / 2 };
  }
  /** The held card's rect on screen. */
  heldRect() {
    const c = this.held, h = this.heldHome();
    if (!c || c.leaving) return null;
    const a = this.stage.toScreen(h.x - c.w / 2, h.y + c.h / 2), b = this.stage.toScreen(h.x + c.w / 2, h.y - c.h / 2);
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  }

  // ---------- input
  bindInput() {
    const cv = this.root.querySelector('#cv');
    const on = (ty, f) => {
      cv.addEventListener(ty, f);
      this.offs.push(() => cv.removeEventListener(ty, f));
    };
    on('pointerdown', (e) => {
      // every press starts fresh: a finger the browser never released is simply replaced
      this.ptr = e.pointerId;
      this.audio.unlock();
      if (this.hud.sheetOpen) return;
      const w = this.stage.toWorld(e.clientX, e.clientY);
      const v = this.inspectView || this.view;
      if (v && v.down) {
        v.down(e, w);
        return;
      }
      if (this.mode === 'shop') {
        const hit = this.stage.pick(e.clientX, e.clientY);
        if (hit && hit.kind === 'stand') {
          this.sheetStand(hit.slot);
          return;
        }
        // a drag the browser never lifted ends here: held over a lit place it drops there, a still one was a tap
        // (look closer), any other goes home
        if (this.drag && this.endDrag(this.drag.tgt != null)) return;
        const c = this.held, h = this.heldHome();
        if (c && !c.leaving && Math.abs(w.x - h.x) < c.w / 2 + 12 && Math.abs(w.y - h.y) < c.h / 2 + 12) {
          c.press = 1;
          this.drag = { c, w0: w, px: w.x, moved: false, tgt: null, zones: null };
          try { e.target.setPointerCapture(e.pointerId); } catch (err) { /* the finger may already be gone */ } // moves over the bubble still reach the drag
          this.audio.tick(620);
          this.haptic('light');
        }
      }
    });
    on('pointermove', (e) => {
      const w = this.stage.toWorld(e.clientX, e.clientY);
      const v = this.inspectView || this.view;
      if (v && v.move) v.move(e, w);
      else if (this.drag) this.moveDrag(e, w);
      else if (this.mode === 'shop') {
        if (this.held) this.held.setTilt((w.x - this.heldHome().x) / 300, (w.y - this.heldHome().y) / 400);
        this.visitor.lookX = Math.max(-14, Math.min(14, (w.x - this.visitor.home.x) * 0.03));
      }
    });
    const up = (e) => {
      const v = this.inspectView || this.view;
      if (v && v.up) v.up(e);
      else if (this.drag && e.type !== 'lostpointercapture') this.endDrag(e.type === 'pointerup'); // a lost capture is not a lift: the drag goes on
    };
    on('pointerup', up);
    on('pointercancel', up);
    on('lostpointercapture', up);
  }

  // ---------- frame
  frame(now) {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame((n) => this.frame(n));
    const rawDt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const scale = this.cine.update(rawDt) * this.stage.timeScale;
    const dt = rawDt * scale;
    const time = this.stage.time;
    // dim veil
    const d = this.dim.material;
    d.opacity += (this.dimTarget - d.opacity) * Math.min(1, rawDt * 8);
    this.dim.visible = d.opacity > 0.01;
    this.stage.focus = Math.min(1, d.opacity * 2); // the room blurs behind whatever the counter is showing
    Card25D.lite = this.stage.low;
    // visitors
    if (this.mode === 'shop' && !this.cu) {
      const s = this.s;
      if ((s.tut.polish || s.tut.skip) && !this.inspectView && !this.hud.L.querySelector('.matprop.pad')) this.renderStandTags(); // the pad comes back once a duel offer has gone
      if (s.tut.sold && !s.tut.show) this.hud.setGoal(t('g_show'), '🖼️');
      else if (s.tut.show && !s.tut.polish && !s.tut.skip) this.hud.setGoal(t('g_polish'), '✨');
      else this.waitGoal();
    }
    if (this.mode === 'shop' && !this.cu && this.visitor.state === 'away' && !this.inspectView) {
      this.visitorWait -= rawDt;
      if (this.visitorWait <= 0) this.nextVisitor();
    }
    this.visitor.update(dt, time);
    // no visitor at the window: the best card fills the counter instead of an empty mat
    if (this.mode === 'shop' && !this.cu && !this.held && !this.inspectView && this.s.packsOpened > 0) {
      this.holdCard(this.bestCard());
      this.heldFeatured = true;
    }
    // a card held still over a lit place for a moment drops itself (a phone that loses the lift still sells)
    if (this.drag && this.drag.tgt != null && now - this.drag.tgtAt > this.cfg.dragDwellMs) this.endDrag(true);
    // held card
    (this.heldAll || []).forEach((c) => {
      const h = this.heldHome();
      c.enter = Math.min(1, (c.enter || 0) + dt / 0.4);
      const e = 1 - Math.pow(1 - c.enter, 3);
      c.press = Math.max(0, (c.press || 0) - dt * 4);
      if (c.leaving) {
        const L = c.leaving;
        L.t = Math.min(1, L.t + dt / 0.6);
        const k = L.t * L.t;
        const to = L.to || { x: h.x, y: h.y - 400 };
        const fx = h.x + (c.dx || 0), fy = h.y + (c.dy || 0); // from where it was let go
        c.group.position.set(fx + (to.x - fx) * k, fy + (to.y - fy) * k + Math.sin(L.t * Math.PI) * 80, 0);
        c.group.scale.setScalar(1 - 0.7 * k);
        c.setAlpha(1 - Math.max(0, L.t - 0.6) / 0.4);
        if (L.t >= 1) {
          c.dispose();
          c.dead = true;
        }
      } else {
        // a dragged card rides the finger; let go, it springs back to the counter
        if (!this.drag || this.drag.c !== c) {
          const k = Math.exp(-rawDt * 14);
          c.dx = (c.dx || 0) * k;
          c.dy = (c.dy || 0) * k;
        }
        const lift = this.drag && this.drag.c === c && this.drag.moved ? (this.drag.tgt != null ? 1.12 : 1.06) : 1;
        c.group.position.set(h.x + (c.dx || 0), h.y + (c.dy || 0) - (1 - e) * 220 + Math.sin(time * 1.5) * 5, 0);
        c.group.scale.setScalar((0.7 + 0.3 * e) * (1 - c.press * 0.05) * lift);
        // the showpiece card steps aside while a camera beat frames something else
        c.group.visible = this.mode === 'shop' && !this.inspectView && !(this.heldFeatured && c === this.held && this.cine.busy);
        if (Math.random() < dt * (c.tier >= 3 ? 6 : 2)) this.stage.glints(h.x, h.y, c.w, c.h, 1);
      }
      c.update(dt, time);
    });
    if (this.heldAll) this.heldAll = this.heldAll.filter((c) => !c.dead);
    // stands
    this.stands.forEach((c, i) => {
      if (!c) return;
      c.pop = Math.min(1, (c.pop || 0) + dt / 0.5);
      const s = c.pop < 1 ? 1 - Math.pow(1 - c.pop, 3) : 1;
      c.group.scale.setScalar(s * (1 + Math.sin(c.pop * Math.PI) * 0.1));
      c.setTilt(Math.sin(time * 0.7 + i * 2) * 0.35, Math.cos(time * 0.5 + i) * 0.15);
      c.update(dt, time);
    });
    this.standSlots.forEach((m, i) => (m.material.opacity = 0.6 + 0.4 * Math.sin(time * 3 + i)));
    // decor pops in
    this.decorMeshes.forEach((m, i) => {
      if (!m || !m.userData.base || !m.material.map) return;
      const b = m.userData.base;
      m.userData.pop = Math.min(1, m.userData.pop + dt / 0.5);
      const e = 1 - Math.pow(1 - m.userData.pop, 3);
      const sway = 0;
      m.position.set(b.x + sway, b.y, 0);
      m.scale.set(b.w * (0.6 + 0.4 * e), b.h * (0.6 + 0.4 * e) * (1 + Math.sin(m.userData.pop * Math.PI) * 0.12), 1);
      m.material.opacity = e;
      m.visible = this.mode === 'shop';
    });
    // title cards
    if (this.titleCards) {
      this.titleCards.forEach((c, i) => {
        // side cards sit clear of the middle one so every name reads, and inside the screen edge
        // the fan lives in the band between the logo and the feature row, scaled down on short screens
        if (i === 0 && this.titleEl && (!this.titleBand || now - this.titleBand.t > 500)) {
          const lg = this.titleEl.querySelector('.logo').getBoundingClientRect();
          const ft = this.titleEl.querySelector('.feats').getBoundingClientRect();
          const a = this.stage.toWorld(0, lg.bottom), b = this.stage.toWorld(0, ft.top);
          const h = a.y - b.y; // world height of the free band
          const fit = (h - 36) / (270 * 1.4 + 24); // a tall phone has room for a bigger hero card, so the band never reads empty
          this.titleBand = { t: now, y: a.y - h * 0.52, s: Math.max(0.5, Math.min(1, fit)), m: Math.max(0.5, Math.min(1.24, fit)) };
        }
        const band = this.titleBand || { y: 0, s: 1 };
        const p = this.stage.framePos([0.5 - 0.33 * band.s, 0.5, 0.5 + 0.33 * band.s][i], 0.5);
        p.y = band.y - (i === 1 ? 0 : 24 * band.s);
        c.group.scale.setScalar(i === 1 ? band.m || band.s : band.s);
        c.group.position.set(p.x, p.y + Math.sin(time * 1.2 + i) * 8 * band.s, 0);
        c.group.rotation.z = [0.07, 0, -0.07][i];
        c.setTilt(Math.sin(time * 0.8 + i * 1.7) * 0.6, Math.cos(time * 0.6 + i) * 0.3);
        c.update(dt, time);
        if (Math.random() < dt * 4) this.stage.glints(p.x, p.y, c.w, c.h, 1);
      });
    }
    if (this.view) this.view.update(dt);
    if (this.inspectView) this.inspectView.update(dt);
    this.stage.update(dt, rawDt);
    this.updateTut();
    this.updateStuck(now);
    if (!this.countT || now - this.countT > 250) {
      this.countT = now;
      this.syncCounts();
    }
    this.stage.render();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.saveT);
    clearTimeout(this.saveRetry);
    this.flush();
    this.offs.forEach((f) => f());
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onHide);
    if (this.view) this.view.dispose();
    this.audio.dispose();
    this.stage.dispose();
    this.ui.innerHTML = '';
  }
}

let active = null;
/** Host entry point: run('play') or run('edit'); safe to call more than once. */
function run(mode) {
  if (active) {
    active.destroy();
    active = null;
  }
  window.__runCalled = true;
  const isEdit = mode === 'edit';
  if (isEdit && hasLib() && lib.showGameParameters) {
    try {
      lib.showGameParameters({ name: 'HoloPop Card Shop', params: {
        'Pack Price': { key: 'economy.packMult', type: 'slider', min: 0.5, max: 2, step: 0.05 },
        'Visitor Offers': { key: 'economy.priceMult', type: 'slider', min: 0.5, max: 2, step: 0.05 },
        'Duel Seconds': { key: 'clash.seconds', type: 'slider', min: 20, max: 60, step: 1 },
        'Rub Needed': { key: 'polish.revealAt', type: 'slider', min: 0.5, max: 0.95, step: 0.01 },
      } });
    } catch (e) { /* optional */ }
  }
  const go = () => {
    if (active) active.destroy();
    const root = document.getElementById('app');
    const old = root.querySelector('#cv'), cv = document.createElement('canvas');
    cv.id = 'cv';
    old.replaceWith(cv);
    active = new HoloPopShop(root, deep(DEFAULT_CFG, window.gameConfig), isEdit ? 'edit' : 'play');
    // dev:start
    window.__hp = active;
    // dev:end
  };
  if (window.THREE) go();
  else window.addEventListener('three-ready', go, { once: true });
}
window.run = run;
window.destroy = () => {
  if (active) {
    active.destroy();
    active = null;
  }
};

// dev:start
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('local') && !window.lib) {
  const store = { state: window.__preset || window.__saved || null };
  const map = window.__assetMap || {};
  window.lib = {
    showGameParameters() {}, log() {},
    getAsset: (id) => (map[id] ? { url: map[id].url } : null),
    getUserGameState: async () => ({ state: store.state }),
    saveUserGameState: async (s) => { store.state = s; (window.__writes = window.__writes || []).push(s); },
    addPlayerScoreToLeaderboard: async (score) => ((window.__scores = window.__scores || []).push(score), { userRank: 7 }),
    getTopNEntriesFromLeaderboard: async () => ({ entries: window.__lb || [] }),
    share: async (payload) => { (window.__shares = window.__shares || []).push({ title: payload.title, text: payload.text, image: !!payload.image }); },
    haptics: { play() {} },
  };
  Promise.all([fetch('./game_config.json').then((r) => r.json()), fetch('./asset_map.json').then((r) => r.json())]).then(([c, m]) => {
    Object.assign(map, m);
    window.gameConfig = c;
    run(new URLSearchParams(location.search).get('mode') || 'play');
  });
}
// dev:end
