// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: the 35-second Mini-Clash table. Three glowing coasters (each with a labelled bonus), the
// rival's three cards above (one shown), your hand of four below. Tap a card, then a coaster; Duel! flips the
// rival cards one by one, the bigger number wins the lane with a burst, two lanes win the clash. Time running
// out fills empty lanes for you. Losing still pays.
// THREE is the global the page's library script sets (window.THREE), read only at call time.
import { Card25D } from './Card25DEntity.js';
import { CARDS, ELEMENTS } from './CardCatalog.js';
import { CLASH_SECONDS, createClash, place, autoFill, resolve } from './MiniClashEngine.js';
import { t } from './LocaleManager.js';
import { esc } from './LayeredHud.js';

function coasterTex(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  r.addColorStop(0, 'rgba(255,255,255,.35)');
  r.addColorStop(0.62, color + 'cc');
  r.addColorStop(0.78, '#ffffff');
  r.addColorStop(0.86, color);
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.beginPath();
  g.arc(128, 128, 128, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,.6)';
  g.setLineDash([10, 12]);
  g.lineWidth = 4;
  g.beginPath();
  g.arc(128, 128, 84, 0, Math.PI * 2);
  g.stroke();
  const t2 = new THREE.CanvasTexture(c);
  t2.colorSpace = THREE.SRGBColorSpace;
  return t2;
}

export class ClashView {
  constructor(app, onEnd) {
    this.app = app;
    this.st = app.stage;
    this.onEnd = onEnd;
    this.time = 0;
    this.left = app.cfg.clash.seconds || CLASH_SECONDS;
    this.c = createClash(app.s, app.rng);
    this.sel = -1;
    this.phase = 'place'; // place | reveal | end
    this.group = new THREE.Group();
    this.group.renderOrder = 60;
    this.st.scene.add(this.group);
    const cw = app.cfg.clash.cardWidth;
    // coasters
    this.lanes = this.c.lanes.map((b, l) => {
      const col = b.kind === 'element' ? ELEMENTS[b.element].color : '#ff9ad5';
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: coasterTex(col), transparent: true, depthTest: false, depthWrite: false }));
      const p = this.st.framePos(0.2 + l * 0.3, 0.52);
      m.position.set(p.x, p.y, 0);
      m.scale.setScalar(cw * 1.55);
      m.renderOrder = 61;
      m.home = p;
      this.group.add(m);
      this.st.addPick(m, { kind: 'lane', l, order: 1 });
      return m;
    });
    // rival cards
    this.foe = this.c.foe.map((f, l) => {
      const card = new Card25D(f.id, f.tier, cw);
      const p = this.st.framePos(0.2 + l * 0.3, 0.32);
      card.home = p;
      card.flip(l === this.c.shown, true);
      card.group.position.set(p.x, p.y + 300, 0);
      card.group.renderOrder = 62 + l;
      this.group.add(card.group);
      return card;
    });
    // your hand
    this.hand = this.c.hand.map((h, i) => {
      const card = new Card25D(h.id, h.tier, cw);
      const p = this.st.framePos(0.14 + i * 0.24, 0.8);
      card.home = p;
      card.at = { x: p.x, y: p.y - 300 };
      card.group.position.set(p.x, p.y - 300, 0);
      card.group.renderOrder = 70 + i;
      this.group.add(card.group);
      this.st.addPick(card.hit, { kind: 'hand', i, order: 3 });
      return card;
    });
    this.ui = app.hud.add('<div class="clui"></div>');
    this.renderUi();
    app.hud.setGoal(t('cl_pick'), '⚔️');
    app.audio.playMusic('music_clash');
  }

  laneLabel(b) {
    if (b.kind === 'first') return `🥇 ${t('lb_first')}`;
    if (b.mul) return `${ELEMENTS.star.glyph} ${t('lb_star')}`; // star lanes double
    return `${ELEMENTS[b.element].glyph} ${t('lb_elem', { e: t('el_' + b.element) })}`;
  }

  renderUi() {
    const y = (fy) => this.st.toScreen(0, this.st.framePos(0, fy).y).y;
    const labels = this.c.lanes.map((b, l) => {
      const p = this.st.toScreen(this.lanes[l].home.x, this.lanes[l].home.y - this.app.cfg.clash.cardWidth * 0.82);
      return `<div class="lanel" style="left:${p.x}px;top:${p.y}px"><span class="lbl">${esc(this.laneLabel(b))}</span></div>`;
    }).join('');
    // the timer sits one grid step under the goal line; the Rival tag sits under the rival's cards, clear of both
    const u = this.app.u;
    const g = this.app.hud.rectOf(this.app.hud.goalEl);
    const timerY = Math.max(y(0.13), g ? g.y + g.h + u * 8 : 0);
    const foeY = this.st.toScreen(0, this.foe[0].home.y - this.foe[0].h / 2).y + u * 8;
    this.ui.innerHTML = `
      <div class="timer" id="tm" style="top:${timerY}px"><span class="i">⏱</span><span class="num" id="tmv">${Math.ceil(this.left)}</span></div>
      <div class="sidel foe" style="top:${foeY}px"><span class="lbl">${esc(t('foe'))}</span></div>
      <div class="sidel you" style="top:${y(0.69)}px"><span class="lbl">${esc(t('you'))}</span></div>
      ${labels}
      <div class="nums" id="nums"></div>`;
    this.tmv = this.ui.querySelector('#tmv');
  }

  handRect() {
    const c = this.hand.find((h, i) => !this.c.placed.includes(i));
    if (!c) return null;
    const p = c.group.position;
    const a = this.st.toScreen(p.x - c.w / 2, p.y + c.h / 2), b = this.st.toScreen(p.x + c.w / 2, p.y - c.h / 2);
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  }

  down(e) {
    if (this.phase !== 'place') return;
    const hit = this.st.pick(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.kind === 'hand') {
      this.sel = this.sel === hit.i ? -1 : hit.i;
      this.app.audio.play('sfx_flip', { vol: 0.5, rate: 1.25 });
      this.app.haptic('light');
      // a card already on a lane goes back to the hand when tapped again
      const at = this.c.placed.indexOf(hit.i);
      if (at >= 0 && this.sel === -1) {
        this.c.placed[at] = null;
        this.c.order = this.c.order.filter((x) => x !== hit.i);
      }
    } else if (hit.kind === 'lane') {
      let h = this.sel;
      if (h < 0) h = [0, 1, 2, 3].find((i) => !this.c.placed.includes(i));
      if (h == null || h < 0) return;
      if (this.c.placed[hit.l] != null && this.c.placed[hit.l] !== h) {
        // swap out whatever sat there
        this.c.placed[hit.l] = null;
      }
      place(this.c, h, hit.l);
      this.sel = -1;
      const p = this.lanes[hit.l].home;
      this.st.ring(p.x, p.y, 260, '#ffffff', 0.4);
      this.st.burst(p.x, p.y, { n: 12, color: '#ffe28a', speed: 260, size: 18 });
      this.app.audio.play('sfx_tap', { vol: 0.8, rate: 0.8 });
      this.app.haptic('medium');
    }
    this.syncGo();
  }
  move() {}
  up() {}

  syncGo() {
    const full = this.c.placed.every((p) => p != null);
    if (full && !this.goEl) {
      this.goEl = this.app.hud.add(`<button class="big gold gobtn"><span class="i">⚔️</span><span class="lbl">${esc(t('duel'))}</span></button>`, this.ui);
      this.goEl.style.top = `${this.st.toScreen(0, this.st.framePos(0, 0.925).y).y}px`;
      this.app.hud.tap(this.goEl, () => this.go());
    } else if (!full && this.goEl) {
      this.goEl.remove();
      this.goEl = null;
    }
  }

  go() {
    if (this.phase !== 'place') return;
    autoFill(this.c);
    this.phase = 'reveal';
    if (this.goEl) this.goEl.remove();
    this.res = resolve(this.c);
    this.app.audio.play('sfx_whoosh', { vol: 0.6 });
    const nums = this.ui.querySelector('#nums');
    this.res.lanes.forEach((r, l) => {
      setTimeout(() => {
        if (this.phase === 'end') return;
        const foe = this.foe[l];
        if (!foe.faceUp) foe.flip(true);
        this.app.audio.play('sfx_flip', { vol: 0.8 });
        const p = this.lanes[l].home;
        // the score takes the lane label's place under the cards, never on top of them
        const cw = this.app.cfg.clash.cardWidth;
        const a = this.st.toScreen(p.x, p.y - cw * 0.7 * 1.12); // the card's foot, popped scale included
        const lab = this.ui.querySelectorAll('.lanel')[l];
        if (lab) lab.style.visibility = 'hidden';
        nums.insertAdjacentHTML('beforeend', `<div class="vs ${r.win ? 'w' : 'l'}" style="left:${a.x}px;top:${a.y + this.app.u * 8}px"><span class="num">${r.me}</span><span class="x">:</span><span class="num">${r.foe}</span></div>`);
        setTimeout(() => {
          const winCard = r.win ? this.hand[this.c.placed[l]] : foe;
          winCard.pop = 1;
          this.st.ring(p.x, p.y, 380, r.win ? '#7dffb0' : '#ff8a8a', 0.5);
          this.st.burst(p.x, p.y, { n: r.win ? 30 : 10, colors: r.win ? ['#7dffb0', '#ffe28a', '#ffffff'] : ['#ffb0b0'], speed: 420, size: 24 });
          this.app.audio.play(r.win ? 'sfx_sparkle' : 'sfx_tap', { vol: r.win ? 0.8 : 0.5, rate: r.win ? 1 : 0.7 });
          this.app.haptic(r.win ? 'success' : 'light');
          this.st.kick(r.win ? 0.35 : 0.15);
        }, 350);
      }, 300 + l * 800);
    });
    setTimeout(() => this.end(), 300 + 3 * 800 + 500);
  }

  end() {
    if (this.phase === 'end') return;
    this.phase = 'end';
    const tm = this.ui.querySelector('#tm');
    if (tm) tm.style.visibility = 'hidden'; // the clock is over: the result line takes the goal
    // the cards left in hand and the You tag make way for the result sheet at the foot of the screen
    this.hand.forEach((c, i) => { if (!this.c.placed.includes(i)) c.group.visible = false; });
    const you = this.ui.querySelector('.sidel.you');
    if (you) you.style.visibility = 'hidden';
    this.app.hud.setGoal(t(this.res && this.res.win ? 'cl_win' : 'cl_lose'), this.res && this.res.win ? '🏆' : '⚔️');
    this.app.audio.playMusic('music_shop');
    this.onEnd(this.res);
  }

  update(dt) {
    this.time += dt;
    if (this.phase === 'place') {
      this.left -= dt;
      if (this.tmv) {
        const v = Math.max(0, Math.ceil(this.left));
        if (this.tmv.textContent !== String(v)) {
          this.tmv.textContent = v;
          if (v <= 5) {
            this.app.audio.tick(660);
            this.ui.querySelector('#tm').classList.add('hurry');
          }
        }
      }
      if (this.left <= 0) this.go();
    }
    // rival cards drop in, coasters pulse
    this.foe.forEach((c, l) => {
      const k = Math.min(1, this.time / (0.45 + l * 0.08));
      const e = 1 - Math.pow(1 - k, 3);
      c.pop = Math.max(0, (c.pop || 0) - dt * 2);
      c.group.position.set(c.home.x, c.home.y + (1 - e) * 300, 0);
      c.group.scale.setScalar(1 + Math.sin(c.pop * Math.PI) * 0.15);
      c.setTilt(Math.sin(this.time + l) * 0.2, 0.1);
      c.update(dt, this.time);
    });
    this.lanes.forEach((m, l) => {
      const filled = this.c.placed[l] != null;
      m.material.opacity = 0.75 + 0.25 * Math.sin(this.time * 3 + l) * (filled ? 0.3 : 1);
      m.rotation.z += dt * 0.3;
    });
    this.hand.forEach((c, i) => {
      const lane = this.c.placed.indexOf(i);
      const target = lane >= 0 ? { x: this.lanes[lane].home.x, y: this.lanes[lane].home.y } : { x: c.home.x, y: c.home.y + (this.sel === i ? 40 : 0) };
      c.at.x += (target.x - c.at.x) * Math.min(1, dt * 12);
      c.at.y += (target.y - c.at.y) * Math.min(1, dt * 12);
      c.pop = Math.max(0, (c.pop || 0) - dt * 2);
      c.group.position.set(c.at.x, c.at.y, lane >= 0 ? 2 : 0);
      c.group.scale.setScalar((this.sel === i ? 1.1 : 1) * (1 + Math.sin(c.pop * Math.PI) * 0.15));
      c.setTilt(this.sel === i ? Math.sin(this.time * 6) * 0.3 : 0, 0);
      c.update(dt, this.time);
    });
  }

  /** Slides the whole board (cards and its labels) up by px CSS pixels. */
  lift(px) {
    this.group.position.y += (px * this.st.FH) / this.st.vh;
    this.ui.querySelectorAll('[style*="top"]').forEach((e) => (e.style.top = `${parseFloat(e.style.top) - px}px`));
  }

  dispose() {
    this.phase = 'end';
    this.lanes.forEach((m) => {
      this.st.removePick(m);
      m.material.map.dispose();
      m.material.dispose();
      m.geometry.dispose();
    });
    this.hand.forEach((c) => {
      this.st.removePick(c.hit);
      c.dispose();
    });
    this.foe.forEach((c) => c.dispose());
    this.ui.remove();
    this.group.removeFromParent();
  }
}
