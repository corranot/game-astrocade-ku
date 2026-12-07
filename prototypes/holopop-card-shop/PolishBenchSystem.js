// HoloPop Card Shop: the polish bench. The chosen card lies on the mat; the next visual tier sits on top of it,
// hidden by a rub mask (a small canvas the finger paints into). Rubbing reveals the new tier where the finger
// goes, with glints, a rub sound that follows finger speed and light haptics. At the reveal threshold the rest
// wipes in and a tier-up beat plays. Prev and Next pick another owned card.
// THREE is the global the page's library script sets (window.THREE), read only at call time.
import { Card25D } from './Card25DEntity.js';
import { CARDS, MAX_TIER, RARITY_COLOR } from './CardCatalog.js';
import { polishCost, canPolish, polish } from './ProgressionStore.js';
import { t } from './LocaleManager.js';
import { esc, img } from './LayeredHud.js';
import { iconize } from './HoloIcons.js';

const MW = 64, MH = 90;

export class PolishBench {
  constructor(app, startId) {
    this.app = app;
    this.st = app.stage;
    this.time = 0;
    this.disposed = false;
    this._loadT = 0;
    this.group = new THREE.Group();
    this.group.renderOrder = 60;
    this.st.scene.add(this.group);
    this.mask = document.createElement('canvas');
    this.mask.width = MW;
    this.mask.height = MH;
    this.mctx = this.mask.getContext('2d');
    this.mtex = new THREE.CanvasTexture(this.mask);
    this.mtex.minFilter = THREE.LinearFilter;
    this.mtex.generateMipmaps = false;
    this.covGrid = new Uint8Array(MW * MH);
    this.covOn = 0;
    this.ui = app.hud.add('<div class="polui"></div>');
    this.list = this.owned();
    this.idx = Math.max(0, this.list.indexOf(startId));
    this.load();
  }

  owned() {
    const s = this.app.s;
    return CARDS.filter((c) => s.owned[c.id][0] > 0).map((c) => c.id);
  }

  load() {
    if (this.disposed) return;
    clearTimeout(this._loadT);
    this.clearCards();
    const id = this.list[this.idx];
    if (id == null) return;
    const s = this.app.s;
    const tier = s.owned[id][1];
    const w = this.app.cfg.polish.cardWidth;
    const c = this.st.framePos(0.5, 0.5);
    this.pos = c;
    this.cur = new Card25D(id, tier, w);
    this.cur.group.renderOrder = 61;
    this.cur.group.position.set(c.x, c.y, 0);
    this.group.add(this.cur.group);
    this.st.addPick(this.cur.hit, { kind: 'polish', order: 3 });
    if (tier < MAX_TIER) {
      this.nxt = new Card25D(id, tier + 1, w);
      this.nxt.group.renderOrder = 62;
      this.nxt.group.position.set(c.x, c.y, 1);
      this.group.add(this.nxt.group);
      this.mctx.fillStyle = '#000';
      this.mctx.fillRect(0, 0, MW, MH);
      this.mtex.needsUpdate = true;
      this.nxt.setMask(this.mtex);
      this.nxt.seed = this.cur.seed; // the same idle sway, so the two tiers stay in register
    }
    this.covGrid.fill(0);
    this.covOn = 0;
    this.cov = 0;
    this.done = false;
    this.renderUi();
  }

  clearCards() {
    [this.cur, this.nxt].forEach((c) => {
      if (!c) return;
      this.st.removePick(c.hit);
      c.dispose();
    });
    this.cur = this.nxt = null;
  }

  renderUi() {
    const s = this.app.s;
    const id = this.list[this.idx];
    const card = CARDS[id];
    const tier = s.owned[id][1];
    const cost = polishCost(s, id);
    const can = canPolish(s, id) || (cost != null && this.app.tutPolishFree());
    this.can = can;
    const capTop = 0; // placed below, once its height is known
    const max = tier >= MAX_TIER;
    const line = max ? t('a_max') : can ? t('pol_rub') : t('pol_need', { n: cost });
    this.ui.innerHTML = iconize(`
      <div class="caption" style="top:${capTop}px"><div class="cn">${esc(card.name)}</div>
        <div class="ct"><span style="color:${RARITY_COLOR[card.rarity]}">${esc(t('tier' + tier))}</span>${max ? '' : ` → <b>${esc(t('tier' + (tier + 1)))}</b>`}</div></div>
      <div class="hint polh ${can ? '' : 'need'}"><span class="lbl">${max ? '👑' : can ? '👆' : img('icon_flake', 'hi') || '✨'} ${esc(line)}${!max && cost && can ? ` <span class="cost">${img('icon_flake', 'hi') || '✨'}<span class="num">${cost}</span></span>` : ''}</span></div>
      <div class="acts polacts">
        <button class="big blue" id="pv"><span class="i">◀</span><span class="lbl">${esc(t('prev'))}</span></button>
        <button class="big violet" id="pinsp"><span class="i">🖼️</span><span class="lbl">${esc(t('a_show'))}</span></button>
        <button class="big blue" id="pn"><span class="i">▶</span><span class="lbl">${esc(t('next'))}</span></button>
      </div>`);
    const hud = this.app.hud;
    const gRect = hud.rectOf(hud.goalEl);
    const topFloor = gRect ? gRect.y + gRect.h + this.app.u * 6 : this.app.u * 96;
    const step = (d) => {
      if (this.list.length < 2) return;
      this.idx = (this.idx + d + this.list.length) % this.list.length;
      this.app.audio.play('sfx_whoosh', { vol: 0.35, rate: 1.3 });
      this.load();
    };
    hud.tap(this.ui.querySelector('#pv'), () => step(-1));
    hud.tap(this.ui.querySelector('#pn'), () => step(1));
    hud.tap(this.ui.querySelector('#pinsp'), () => this.app.pickStand(id));
    // the caption sits clear above the card, Frame Break heads included (they rise up to 0.24 of the card's height)
    const capEl = this.ui.querySelector('.caption');
    const headroom = tier + (max ? 0 : 1) >= 2 ? this.cur.h * 0.25 : 6;
    const capFoot = this.st.toScreen(0, this.pos.y + this.cur.h / 2 + headroom).y - this.app.u * 4;
    capEl.style.top = `${Math.max(topFloor, capFoot - capEl.offsetHeight)}px`;
    const b = this.st.toScreen(0, this.pos.y - this.cur.h / 2 - 16).y;
    const actsTop = Math.min(this.app.hud.ui.clientHeight - this.app.u * 136, b + this.app.u * 48);
    this.ui.querySelector('.polh').style.top = `${Math.min(actsTop - this.app.u * 38, b)}px`;
    this.ui.querySelector('.polacts').style.top = `${actsTop}px`;
  }

  /** Screen rect of the card, for the tutorial spotlight. */
  cardRect() {
    if (!this.cur) return null;
    const p = this.cur.group.position;
    const a = this.st.toScreen(p.x - this.cur.w / 2, p.y + this.cur.h / 2), b = this.st.toScreen(p.x + this.cur.w / 2, p.y - this.cur.h / 2);
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  }

  down(e, w) {
    this.drag = { x: w.x, y: w.y, tm: performance.now() };
    this.rubAt(w);
  }
  move(e, w) {
    if (!this.drag) {
      if (this.cur) this.cur.setTilt((w.x - this.pos.x) / 260, (w.y - this.pos.y) / 320);
      return;
    }
    const now = performance.now();
    const d = Math.hypot(w.x - this.drag.x, w.y - this.drag.y);
    const sp = Math.min(1, d / Math.max(1, now - this.drag.tm) / 1.2);
    // paint along the stroke so fast swipes leave no gaps
    const n = Math.max(1, Math.ceil(d / 14));
    for (let i = 1; i <= n; i++) this.rubAt({ x: this.drag.x + ((w.x - this.drag.x) * i) / n, y: this.drag.y + ((w.y - this.drag.y) * i) / n }, i === n ? sp : 0);
    this.drag = { x: w.x, y: w.y, tm: now };
  }
  up() {
    this.drag = null;
    this.app.audio.stopRub();
  }

  rubAt(w, speed = 0) {
    if (!this.nxt || this.done) return;
    if (!this.can) {
      if (!this.nagT || this.time - this.nagT > 1.2) {
        this.nagT = this.time;
        const h = this.ui.querySelector('.polh');
        if (h) h.animate([{ transform: 'translateX(-50%)' }, { transform: 'translateX(calc(-50% - 6px))' }, { transform: 'translateX(calc(-50% + 6px))' }, { transform: 'translateX(-50%)' }], { duration: 260 });
      }
      return;
    }
    const c = this.cur;
    const u = (w.x - this.pos.x) / c.w + 0.5;
    const v = (w.y - this.pos.y) / c.h + 0.5;
    if (u < -0.08 || u > 1.08 || v < -0.08 || v > 1.08) return;
    const g = this.mctx;
    const x = u * MW, y = (1 - v) * MH;
    const r = MW * this.app.cfg.polish.brush;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.6, 'rgba(255,255,255,.85)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    this.mtex.needsUpdate = true;
    if (Math.random() < 0.5) this.st.glints(w.x, w.y, 30, 30, 1, Math.random() < 0.5 ? '#fff6d0' : '#c8f0ff');
    if (speed > 0) {
      this.app.audio.rubLevel(0.25 + speed * 0.75);
      if (Math.random() < 0.25) this.app.haptic('tick');
    }
    // zero-readback CPU coverage stamp (replaces sync getImageData GPU stall)
    const rEff = r * 0.78, r2 = rEff * rEff;
    const x0 = Math.max(0, Math.floor(x - rEff)), x1 = Math.min(MW - 1, Math.ceil(x + rEff));
    const y0 = Math.max(0, Math.floor(y - rEff)), y1 = Math.min(MH - 1, Math.ceil(y + rEff));
    for (let py = y0; py <= y1; py++) {
      const dy = py + 0.5 - y;
      for (let px = x0; px <= x1; px++) {
        const dx = px + 0.5 - x;
        if (dx * dx + dy * dy <= r2) {
          const idx = py * MW + px;
          if (!this.covGrid[idx]) { this.covGrid[idx] = 1; this.covOn++; }
        }
      }
    }
    this.cov = this.covOn / (MW * MH);
    if (this.cov >= this.app.cfg.polish.revealAt) this.finish();
  }

  finish() {
    if (this.done) return;
    this.done = true;
    this.app.audio.stopRub();
    const id = this.list[this.idx];
    const res = this.app.doPolish(id);
    if (!res) {
      this.done = false;
      return;
    }
    this.wipe = 0;
    const p = this.pos;
    const col = RARITY_COLOR[CARDS[id].rarity];
    this.app.cine.beat({
      x: p.x, y: p.y, zoom: 1.2, dur: 1.4, prio: 3, stop: 0.07, slow: 0.5,
      onPeak: () => {
        this.st.showRays(p.x, p.y, 820, col, 1.3);
        this.st.ring(p.x, p.y, 700, '#ffffff', 0.7);
        this.st.burst(p.x, p.y, { n: 56, colors: ['#ffffff', col, '#ffe28a', '#9ee7ff'], speed: 600, size: 28, life: 1.1 });
        this.app.audio.play('sfx_sparkle', { vol: 1 });
        this.app.audio.chime(5);
        this.app.audio.duck(1.3);
        this.app.haptic('success');
        this.app.hud.toast(t('pol_done') + ' ' + t('tier' + res.tier), '#ffe28a');
      },
    });
  }

  update(dt) {
    this.time += dt;
    if (this.wipe != null && this.wipe < 1) {
      this.wipe = Math.min(1, this.wipe + dt / 0.5);
      const g = this.mctx;
      g.fillStyle = `rgba(255,255,255,${0.25 + this.wipe * 0.75})`;
      g.fillRect(0, 0, MW, MH);
      this.mtex.needsUpdate = true;
      if (this.wipe >= 1) {
        this.wipe = null;
        // the polished card becomes the base and the bench loads the next tier
        clearTimeout(this._loadT);
        this._loadT = setTimeout(() => { if (!this.disposed && this.app.mode === 'polish') this.load(); }, 700);
      }
    }
    [this.cur, this.nxt].forEach((c) => {
      if (!c) return;
      if (c === this.nxt) c.tiltTarget.copy(this.cur.tiltTarget);
      c.update(dt, this.time);
    });
    if (this.cur && !this.drag) this.cur.setTilt(Math.sin(this.time * 0.7) * 0.25, Math.cos(this.time * 0.5) * 0.15);
    if (this.cur && this.cur.tier >= 4 && Math.random() < dt * 5) this.st.glints(this.pos.x, this.pos.y, this.cur.w, this.cur.h, 1);
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this._loadT);
    this.clearCards();
    this.mtex.dispose();
    this.ui.remove();
    this.group.removeFromParent();
    this.app.audio.stopRub();
  }
}
