// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: the album (one series page of six live 3D cards, missing ones face down, a chest for a full
// page) and the inspect view (one big card that tilts under the finger, with Showcase, Polish and Share).
// THREE is the global the page's library script sets (window.THREE), read only at call time.
import { Card25D } from './Card25DEntity.js';
import { CARDS, SERIES, RARITY_COLOR, ELEMENTS, EFFECTS, cardsInSeries } from './CardCatalog.js';
import { seriesOwnedCount, canClaimChest, isSeriesUnlocked } from './ProgressionStore.js';
import { t } from './LocaleManager.js';
import { esc, img } from './LayeredHud.js';
import { iconize, ico } from './HoloIcons.js';

export class AlbumView {
  constructor(app, sid = 0) {
    this.app = app;
    this.st = app.stage;
    this.sid = sid;
    this.time = 0;
    this.group = new THREE.Group();
    this.group.renderOrder = 60;
    this.st.scene.add(this.group);
    this.cards = [];
    this.ui = app.hud.add('<div class="albui"></div>');
    this.build();
  }

  build() {
    this.cards.forEach((c) => {
      this.st.removePick(c.hit);
      c.dispose();
    });
    this.cards = [];
    const s = this.app.s;
    const list = cardsInSeries(this.sid);
    const w = this.app.cfg.album.cardWidth;
    const rows = [0.4, 0.64];
    list.forEach((card, i) => {
      const own = s.owned[card.id][0] > 0;
      const c = new Card25D(card.id, s.owned[card.id][1], w);
      if (!own) c.flip(false, true);
      const p = this.st.framePos(0.2 + (i % 3) * 0.3, rows[Math.floor(i / 3)]);
      c.home = p;
      c.group.position.set(p.x, p.y - 60, 0);
      c.enter = -i * 0.05;
      c.group.renderOrder = 61 + i;
      this.group.add(c.group);
      if (own) this.st.addPick(c.hit, { kind: 'album', id: card.id, order: 2 });
      this.cards.push(c);
    });
    this.renderUi();
  }

  renderUi() {
    const s = this.app.s;
    const ser = SERIES[this.sid];
    const n = seriesOwnedCount(s, this.sid);
    const unlocked = isSeriesUnlocked(s, this.sid);
    const chest = canClaimChest(s, this.sid);
    const done = s.chests[this.sid];
    const headY = this.st.toScreen(0, this.st.framePos(0, 0.2).y).y;
    const tagRows = this.cards.map((c) => {
      const own = s.owned[c.id][0];
      const p = this.st.toScreen(c.home.x, c.home.y - c.h / 2 - 4);
      return `<div class="ctag" style="left:${p.x}px;top:${p.y}px">${own ? `<span class="num">×${own}</span>` : '<span>?</span>'}</div>`;
    }).join('');
    const chestY = this.st.toScreen(0, this.st.framePos(0, 0.78).y).y;
    this.ui.innerHTML = iconize(`
      <div class="ahead" style="top:${headY}px">
        <button class="tool" id="ap"><span class="i">◀</span><span class="lbl">${esc(t('prev'))}</span></button>
        <div class="ttl"><div class="a">${esc(t('s_' + ser.key))}</div><div class="b">${esc(unlocked ? t('alb_count', { a: n, b: 6 }) : t('locked', { n: ser.unlock }))}</div>
          <div class="bar"><b style="width:${Math.round((n / 6) * 100)}%"></b></div></div>
        <button class="tool" id="an"><span class="i">▶</span><span class="lbl">${esc(t('next'))}</span></button>
      </div>
      ${tagRows}
      <div class="chestrow" style="top:${chestY}px">
        <button class="big ${chest ? 'gold' : 'off'}" id="ach"><span class="i">${ico(done ? 'check' : 'gift')}</span><span class="lbl">${esc(done ? t('owned') : chest ? t('chest') : t('chest_lock'))}</span></button>
      </div>`);
    const hud = this.app.hud;
    const step = (d) => {
      this.sid = (this.sid + d + SERIES.length) % SERIES.length;
      this.app.audio.play('sfx_whoosh', { vol: 0.35, rate: 1.2 });
      this.build();
    };
    hud.tap(this.ui.querySelector('#ap'), () => step(-1));
    hud.tap(this.ui.querySelector('#an'), () => step(1));
    hud.tap(this.ui.querySelector('#ach'), () => {
      if (chest) this.app.claimChest(this.sid);
    });
    if (chest) this.app.hud.setGoal(t('chest'), 'gift');
    else this.app.hud.setGoal(t('g_album'), '🔍');
  }

  firstOwnedRect() {
    const c = this.cards.find((x) => x.faceUp);
    if (!c) return null;
    const a = this.st.toScreen(c.home.x - c.w / 2, c.home.y + c.h / 2), b = this.st.toScreen(c.home.x + c.w / 2, c.home.y - c.h / 2);
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  }

  down(e, w) {
    let hit = this.st.pick(e.clientX, e.clientY);
    if (!hit || hit.kind !== 'album') {
      // a tap while the page is still sliding in lands on where the card is going
      const c = this.cards.find((x) => x.faceUp && Math.abs(w.x - x.home.x) < x.w / 2 && Math.abs(w.y - x.home.y) < x.h / 2);
      if (c) hit = { kind: 'album', id: c.id };
    }
    if (hit && hit.kind === 'album') {
      const c = this.cards.find((x) => x.id === hit.id);
      if (c) {
        c.press = 1;
        this.st.burst(c.home.x, c.home.y, { n: 10, color: RARITY_COLOR[c.card.rarity], speed: 220, size: 16 });
      }
      this.app.audio.play('sfx_flip', { vol: 0.5, rate: 1.2 });
      this.app.inspect(hit.id, 'album');
    }
  }
  move(e, w) {
    this.cards.forEach((c) => c.setTilt((w.x - c.home.x) / 400, (w.y - c.home.y) / 500));
  }
  up() {}

  update(dt) {
    this.time += dt;
    this.cards.forEach((c, i) => {
      c.enter = Math.min(1, c.enter + dt / 0.35);
      const k = Math.max(0, c.enter);
      const e = 1 - Math.pow(1 - k, 3);
      c.press = Math.max(0, (c.press || 0) - dt * 4);
      const bob = Math.sin(this.time * 1.4 + i) * 3;
      c.group.position.set(c.home.x, c.home.y - (1 - e) * 60 + bob, 0);
      c.group.scale.setScalar((0.85 + 0.15 * e) * (1 - c.press * 0.06));
      c.setAlpha(e);
      c.update(dt, this.time);
    });
  }

  dispose() {
    this.cards.forEach((c) => {
      this.st.removePick(c.hit);
      c.dispose();
    });
    this.ui.remove();
    this.group.removeFromParent();
  }
}

export class InspectView {
  constructor(app, id, back) {
    this.app = app;
    this.st = app.stage;
    this.id = id;
    this.back = back;
    this.time = 0;
    const s = app.s;
    this.card = new Card25D(id, s.owned[id][1], app.cfg.inspect.cardWidth);
    this.card.group.renderOrder = 80;
    this.home = this.st.framePos(0.5, 0.46);
    this.card.group.position.set(this.home.x, this.home.y, 0);
    this.card.group.scale.setScalar(0.6);
    this.st.scene.add(this.card.group);
    this.enter = 0;
    this.ui = app.hud.add('<div class="insui"></div>');
    this.renderUi();
  }

  renderUi() {
    const s = this.app.s;
    const c = CARDS[this.id];
    const tier = s.owned[this.id][1];
    const capY = this.st.toScreen(0, this.home.y - this.card.h / 2 - 20).y;
    const el = ELEMENTS[c.element], ef = EFFECTS[c.effect];
    this.ui.innerHTML = iconize(`
      <button class="close insclose"><span>✕</span><span class="lbl">${esc(t('a_back'))}</span></button>
      <div class="caption" style="top:${capY}px">
        <div class="cn">${esc(c.name)}</div>
        <div class="ct"><span style="color:${RARITY_COLOR[c.rarity]}">${esc(t(c.rarity))}</span> · ${esc(t('tier' + tier))}</div>
        <div class="cs"><span>${el.glyph}</span> <span class="num">${c.power}</span> ${esc(t('power'))} · <span>${ef.glyph}</span></div>
      </div>
      <div class="acts insacts" style="top:${capY + this.app.u * 84}px">
        <button class="big violet" id="ia"><span class="i">🖼️</span><span class="lbl">${esc(t('a_show'))}</span></button>
        <button class="big gold" id="ib"><span class="i">✨</span><span class="lbl">${esc(t('a_polish'))}</span></button>
        <button class="big blue" id="ic"><span class="i">📸</span><span class="lbl">${esc(t('a_share'))}</span></button>
      </div>`);
    const hud = this.app.hud;
    hud.tap(this.ui.querySelector('.insclose'), () => this.app.closeInspect());
    hud.tap(this.ui.querySelector('#ia'), () => this.app.pickStand(this.id));
    hud.tap(this.ui.querySelector('#ib'), () => this.app.go('polish', { id: this.id }));
    hud.tap(this.ui.querySelector('#ic'), () => this.app.sharePoster(this.id));
  }

  down(e, w) {
    this.drag = true;
    this.move(e, w);
  }
  move(e, w) {
    if (!this.drag) return;
    this.card.setTilt((w.x - this.home.x) / 200, (w.y - this.home.y) / 260);
    if (Math.random() < 0.3) this.st.glints(w.x, w.y, 20, 20, 1);
  }
  up() {
    this.drag = false;
  }

  update(dt) {
    this.time += dt;
    this.enter = Math.min(1, this.enter + dt / 0.4);
    const e = 1 - Math.pow(1 - this.enter, 3);
    const back = 1 + Math.sin(e * Math.PI) * 0.06;
    this.card.group.scale.setScalar((0.6 + 0.4 * e) * back);
    this.card.group.position.y = this.home.y + Math.sin(this.time * 1.2) * 6;
    if (!this.drag) this.card.setTilt(Math.sin(this.time * 0.8) * 0.35, Math.cos(this.time * 0.6) * 0.2);
    if (this.card.tier >= 3 && Math.random() < dt * 6) this.st.glints(this.home.x, this.home.y, this.card.w, this.card.h, 1);
    this.card.update(dt, this.time);
  }

  dispose() {
    this.card.dispose();
    this.ui.remove();
  }
}
