// HoloPop Card Shop: rip and peel. A foil pack (tinted per series, with a moving sheen) waits on the play mat; a
// swipe across its top tears the strip off along the finger (sparks follow the tear), the strip flies away, the
// pack drops and four cards rise face down. Each tap flips the next card; Frame Break and rare pulls get a camera
// beat with light rays, a shockwave and a chime. Revealed cards line up below with NEW! or +starflakes tags.
// THREE is the global the page's library script sets (window.THREE), read only at call time.
import { texture } from './AssetBank.js';
import { Card25D } from './Card25DEntity.js';
import { CARDS, SERIES, RARITY_COLOR } from './CardCatalog.js';
import { t } from './LocaleManager.js';
import { esc } from './LayeredHud.js';

const SHEEN = `uniform sampler2D map; uniform vec3 tint; uniform float time; uniform float alpha; uniform vec2 crop; varying vec2 vUv;
void main(){ vec2 uv=vec2(vUv.x, crop.x+vUv.y*(crop.y-crop.x)); vec4 c=texture2D(map,uv); if(c.a<.03) discard;
  float l=dot(c.rgb,vec3(.33)); vec3 col=mix(c.rgb, c.rgb*tint*1.25, .55);
  float s=sin((uv.x*1.6+uv.y*.8)*6.0 - time*2.4); s=pow(max(0.,s),14.)*.55;
  vec3 hue=.5+.5*cos(6.28*(uv.y*1.2+uv.x*.4+time*.12+vec3(0.,.33,.67)));
  col+= s*hue + .12*hue*l;
  gl_FragColor=vec4(col, c.a*alpha); }`;
const VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
// The tear strip bends: the part already torn (left of the tear front) curls up and back around the tear line,
// showing its silver inside; once ripped off it is fully curled and flutters away.
const STRIP_VERT = `uniform float curl; uniform float hgt; varying vec2 vUv; varying float vF;
void main(){ vUv=uv; vec3 p=position;
  float f=clamp((curl*1.18-(p.x+0.5))*4.0,0.0,1.0); f=f*f*(3.0-2.0*f); vF=f;
  float a=f*1.9; float r=p.y+0.5;
  p.y=-0.5+r*cos(a); p.z=r*sin(a)*hgt; p.x+=f*r*0.04;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const STRIP_FRAG = SHEEN.replace('varying vec2 vUv;', 'varying vec2 vUv; varying float vF;').replace('gl_FragColor=vec4(col, c.a*alpha);', 'col=mix(col, vec3(.86,.86,.95)+s*.6, vF*.55); gl_FragColor=vec4(col, c.a*alpha);');

function packMat(tint, crop, strip = false) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, tint: { value: new THREE.Vector3(...tint) }, time: { value: 0 }, alpha: { value: 1 }, crop: { value: new THREE.Vector2(...crop) }, curl: { value: 0 }, hgt: { value: 80 } },
    vertexShader: strip ? STRIP_VERT : VERT, fragmentShader: strip ? STRIP_FRAG : SHEEN, transparent: true, depthTest: false, depthWrite: false, side: strip ? THREE.DoubleSide : THREE.FrontSide,
  });
}

const TOP = 0.82; // the tear line, as a fraction of pack height from the bottom

export class PackOpening {
  /** results: [{ id, tier, isNew, flakes }] */
  constructor(app, sid, results, onDone) {
    this.app = app;
    this.st = app.stage;
    this.sid = sid;
    this.results = results;
    this.onDone = onDone;
    this.phase = 'rip'; // rip | rise | peel | done
    this.prog = 0;
    this.time = 0;
    this._ts = [];
    this.disposed = false;
    this.group = new THREE.Group();
    this.group.renderOrder = 60;
    this.st.scene.add(this.group);
    const c = this.st.framePos(0.5, 0.6);
    this.cx = c.x;
    this.cy = c.y;
    this.pw = 300;
    this.ph = 450;
    const tint = SERIES[sid].tint;
    this.body = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), packMat(tint, [0, TOP]));
    this.strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 4), packMat(tint, [TOP, 1], true));
    this.body.renderOrder = 61;
    this.strip.renderOrder = 62;
    this.group.add(this.body, this.strip);
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.st.soft, color: new THREE.Color(tint[0], tint[1], tint[2]), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }));
    this.halo.renderOrder = 59;
    this.group.add(this.halo);
    texture('foil_pack', (tex) => {
      if (!tex) return;
      const ar = tex.image.width / tex.image.height;
      this.ph = this.pw / ar;
      this.body.material.uniforms.map.value = tex;
      this.strip.material.uniforms.map.value = tex;
      this.layoutPack();
    }, 768);
    this.layoutPack();
    this.strip.userData.v = null;
    this.drop = 0;
    this.cards = [];
    this.next = 0;
    this.st.addPick(this.body, { kind: 'pack', order: 5 });
    this.st.addPick(this.strip, { kind: 'pack', order: 5 });
    this.hint = app.hud.add(`<div class="hint riph"><span class="lbl">👉 ${esc(t('g_rip'))}</span></div>`);
    if (!app.s.tut.rip && !app.s.tut.skip) this.hint.style.visibility = 'hidden'; // the tutorial tip says it
    this.placeHint();
    app.hud.setGoal(t('g_rip'), '✂️');
    this.enter = 0;
  }

  layoutPack() {
    const bh = this.ph * TOP, sh = this.ph * (1 - TOP);
    this.body.scale.set(this.pw, bh, 1);
    this.body.position.set(0, -this.ph / 2 + bh / 2, 0);
    if (!this.strip.userData.v) {
      this.strip.scale.set(this.pw, sh, 1);
      this.strip.position.set(0, this.ph / 2 - sh / 2, 0.5);
      this.strip.material.uniforms.hgt.value = sh;
    }
    this.halo.scale.set(this.pw * 2.2, this.ph * 1.7, 1);
    this.halo.position.set(0, 0, -2);
  }

  placeHint() {
    const p = this.st.toScreen(this.cx, this.cy + this.ph / 2 + 30);
    const gRect = this.app.hud.rectOf(this.app.hud.goalEl);
    const minY = gRect ? gRect.y + gRect.h + this.app.u * 6 : this.app.u * 96;
    const maxY = this.app.hud.ui.clientHeight - this.app.u * 132;
    this.hint.style.top = `${Math.max(minY, Math.min(maxY, p.y - 40))}px`;
  }

  /** Screen rect of the tear zone, for the tutorial spotlight. */
  tearRect() {
    if (this.phase !== 'rip') return null;
    const a = this.st.toScreen(this.cx - this.pw / 2, this.cy + this.ph / 2 + 10);
    const b = this.st.toScreen(this.cx + this.pw / 2, this.cy + this.ph / 2 - this.ph * (1 - TOP) - 26);
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  }
  cardRect() {
    if (this.phase !== 'peel') return null;
    const c = this.cards[this.next] || this.cards[this.cards.length - 1];
    if (!c) return null;
    const p = c.group.position;
    const a = this.st.toScreen(p.x - c.w / 2, p.y + c.h / 2), b = this.st.toScreen(p.x + c.w / 2, p.y - c.h / 2);
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  }

  down(e, w) {
    this.app.audio.unlock();
    if (this.phase === 'rip') {
      const top = this.cy + this.ph / 2;
      if (w.y > top - this.ph * 0.45 && w.y < top + 60 && Math.abs(w.x - this.cx) < this.pw * 0.7) {
        this.drag = { x0: w.x, last: w.x };
        if (this.prog < 0.02) this.app.audio.play('sfx_rip', { vol: 0.75, rate: 1.05 });
      }
    } else if (this.phase === 'peel') this.peelNext();
  }
  move(e, w) {
    if (this.phase === 'rip' && this.drag) {
      const d = Math.abs(w.x - this.drag.x0) / this.pw;
      if (d > this.prog) {
        const step = d - this.prog;
        this.prog = Math.min(1, d);
        const top = this.cy + this.ph / 2 - this.ph * (1 - TOP);
        for (let i = 0; i < Math.min(6, 1 + step * 40); i++) {
          this.st.fx.emit({ x: w.x, y: top + (Math.random() - 0.5) * 8, z: 70, vx: (Math.random() - 0.5) * 160, vy: 60 + Math.random() * 160, grav: 420, life: 0.6, size: 14 + Math.random() * 10, color: [1, 0.9, 0.6], drag: 0.94, tw: 30 });
        }
        this.app.haptic('tick');
      }
      this.drag.last = w.x;
      this.lean = Math.max(-1, Math.min(1, (w.x - this.cx) / this.pw));
      if (this.prog >= this.app.cfg.pack.ripDistance) this.tear();
    } else if (this.phase === 'peel') {
      const c = this.cards[this.next - 1];
      if (c) c.setTilt((w.x - c.group.position.x) / 180, (w.y - c.group.position.y) / 220);
    }
  }
  up() {
    this.drag = null;
  }

  tear() {
    if (this.phase !== 'rip') return;
    this.phase = 'rise';
    this.drag = null;
    this.hint.remove();
    this.st.removePick(this.body);
    this.st.removePick(this.strip);
    this.strip.userData.v = { vx: 380, vy: 620, vr: -5 };
    const top = this.cy + this.ph / 2 - this.ph * (1 - TOP);
    const tc = SERIES[this.sid].tint;
    const tint = '#' + new THREE.Color(tc[0], tc[1], tc[2]).getHexString();
    this.st.ring(this.cx, top, 520, '#fff2c0', 0.55);
    this.st.ring(this.cx, top, 300, tint, 0.4);
    this.st.burst(this.cx, top, { n: 40, colors: ['#ffe28a', '#ff9ad5', '#9ee7ff', '#ffffff'], speed: 520, size: 26 });
    this.st.shardBurst(this.cx, top, { n: 46, colors: [tint, '#ffffff', '#ffe28a', '#9ee7ff'], speed: 620 });
    this.st.showRays(this.cx, top + 40, 620, tint, 0.8);
    this.st.impact(0.5, 0.06);
    this.app.audio.play('sfx_rip', { vol: 1, rate: 1.15 });
    this.app.audio.play('sfx_whoosh', { vol: 0.5 });
    this.app.haptic('tap');
    this.app.onTut('rip');
    // cards rise out of the pack
    const w = this.app.cfg.pack.cardWidth;
    this.results.forEach((r, i) => {
      const c = new Card25D(r.id, r.tier, w);
      c.flip(false, true);
      c.group.renderOrder = 70 + (this.results.length - i);
      c.group.position.set(this.cx, this.cy - 40, 5 + (this.results.length - i));
      c.rise = { from: this.cy - 60, to: this.cy - 10 + i * 3, t: -i * 0.08, x: this.cx + (i - 1.5) * 6, r: (i - 1.5) * 0.03 };
      this.st.layer(70).add(c.group);
      this.cards.push(c);
    });
    this.riseT = 0;
  }

  peelNext() {
    if (this.peelLock > 0) {
      this.peelQueued = true; // a fast tap during the flip is kept, never swallowed
      return;
    }
    this.peelQueued = false;
    const prev = this.cards[this.next - 1];
    if (prev && !prev.toRow) this.sendToRow(prev, this.next - 1);
    if (this.next >= this.cards.length) return;
    const c = this.cards[this.next];
    const r = this.results[this.next];
    this.next += 1;
    c.flip(true);
    c.group.renderOrder = 90;
    c.pop = 0;
    this.peelLock = 0.32;
    const card = CARDS[r.id];
    const big = r.tier >= 2 || card.rarity === 'epic' || card.rarity === 'mythic';
    const col = RARITY_COLOR[card.rarity];
    const p = c.group.position;
    this.app.audio.play('sfx_flip', { vol: 0.8 });
    if (big) {
      this.app.cine.beat({
        x: p.x, y: p.y, zoom: 1.35, dur: 1.5, prio: 3, stop: 0.08, slow: 0.4,
        onPeak: () => {
          this.st.showRays(p.x, p.y, 760, col, 1.4);
          this.st.ring(p.x, p.y, 640, col, 0.7);
          this.st.burst(p.x, p.y, { n: 60, colors: [col, '#ffffff', '#ffe28a'], speed: 640, size: 30, life: 1.1 });
          this.st.kick(0.6);
          this.app.audio.play('sfx_rare', { vol: 1 });
          this.app.audio.duck(1.4);
          this.app.haptic('success');
        },
      });
      this.app.hud.toast(t(r.tier >= 2 ? 'tier' + r.tier : card.rarity), col);
    } else {
      this.st.burst(p.x, p.y, { n: 16, color: col, speed: 320, size: 20 });
      this.app.audio.chime(card.rarity === 'rare' ? 3 : 2);
      this.app.haptic('tick');
    }
    if (this.next >= this.cards.length) {
      this._ts.push(setTimeout(() => { if (!this.disposed) this.showCollect(); }, big ? 1300 : 500));
    }
  }

  sendToRow(c, i) {
    const n = this.cards.length;
    const slot = this.st.framePos(0.14 + (0.72 * i) / (n - 1), 0.835);
    c.toRow = { x0: c.group.position.x, y0: c.group.position.y, x: slot.x, y: slot.y, t: 0, s: 0.36 };
    c.setTilt(0, 0);
    const r = this.results[i];
    const tag = r.isNew ? `<span class="tagnew">${esc(t('new'))}</span>` : `<span class="tagdup">${esc(t('flakes_n', { n: r.flakes }))}</span>`;
    this._ts.push(setTimeout(() => {
      if (this.phase === 'done' || this.disposed) return;
      const s = this.st.toScreen(slot.x, slot.y + (c.h * 0.36) / 2);
      const el = this.app.hud.add(`<div class="rowtag">${tag}</div>`);
      el.style.left = `${s.x}px`;
      el.style.top = `${s.y - el.offsetHeight - 4}px`; // above the mini card, never over it
      (this.tags = this.tags || []).push(el);
    }, 380));
  }

  showCollect() {
    if (this.phase === 'done' || this.collectEl) return;
    // the whole pull lines up big in the middle of the mat, tags above each card, clear of the Collect button
    const n = this.cards.length;
    (this.tags || []).forEach((e) => e.remove());
    this.tags = [];
    const gap = Math.min(0.24, 0.9 / n);
    const s = Math.min(0.6, (gap * 720 - 16) / this.app.cfg.pack.cardWidth); // as big as the row allows
    this.cards.forEach((c, i) => {
      const slot = this.st.framePos(0.5 + (i - (n - 1) / 2) * gap, 0.6);
      c.toRow = { x0: c.group.position.x, y0: c.group.position.y, x: slot.x, y: slot.y, t: 0, s, sf: c.group.scale.x };
      c.setTilt(0, 0);
      const r = this.results[i];
      const tag = r.isNew ? `<span class="tagnew">${esc(t('new'))}</span>` : `<span class="tagdup">${esc(t('flakes_n', { n: r.flakes }))}</span>`;
      this._ts.push(setTimeout(() => {
        if (this.phase === 'done' || this.disposed) return;
        const p = this.st.toScreen(slot.x, slot.y + (c.h * s) / 2);
        const el = this.app.hud.add(`<div class="rowtag">${tag}</div>`);
        el.style.left = `${p.x}px`;
        el.style.top = `${p.y - el.offsetHeight - 6}px`;
        this.tags.push(el);
      }, 400));
    });
    this.app.hud.setGoal(t('collect'), '📖');
    this.collectEl = this.app.hud.add(`<button class="big gold collect"><span class="i">📖</span><span class="lbl">${esc(t('collect'))}</span></button>`);
    this.app.hud.tap(this.collectEl, () => this.collect());
  }

  collect() {
    if (this.phase === 'done') return;
    const last = this.cards[this.cards.length - 1];
    if (last && !last.toRow) this.sendToRow(last, this.cards.length - 1);
    this.phase = 'done';
    if (this.collectEl) this.collectEl.remove();
    (this.tags || []).forEach((e) => e.remove());
    // cards fly to the album tab
    const tab = this.app.hud.el('album');
    let target = this.st.framePos(0.375, 0.97);
    if (tab) {
      const r = tab.getBoundingClientRect(), u = this.app.ui.getBoundingClientRect();
      target = this.st.toWorld(r.left + r.width / 2 - u.left + u.left, r.top + r.height / 2);
    }
    this.cards.forEach((c, i) => {
      c.fly = { x0: c.group.position.x, y0: c.group.position.y, x: target.x, y: target.y, t: -i * 0.07, s0: c.group.scale.x };
    });
    this.app.audio.play('sfx_whoosh', { vol: 0.6 });
    this._ts.push(setTimeout(() => {
      if (this.disposed) return;
      this.dispose();
      this.onDone();
    }, 750));
  }

  update(dt) {
    this.time += dt;
    this.enter = Math.min(1, this.enter + dt / 0.45);
    const e = 1 - Math.pow(1 - this.enter, 3);
    [this.body, this.strip].forEach((m) => (m.material.uniforms.time.value = this.time));
    // pack idles with a soft float until ripped; it drops away after
    if (this.phase === 'rip') {
      this.group.position.set(this.cx, this.cy - (1 - e) * 200 + Math.sin(this.time * 2) * 6, 0);
      this.group.rotation.z = Math.sin(this.time * 1.3) * 0.03;
      this.group.scale.setScalar(0.6 + 0.4 * e);
      this.strip.rotation.z = -this.prog * 0.06;
      this.strip.position.x = this.prog * 8;
      this.strip.material.uniforms.curl.value = this.prog;
      // the pack leans toward the tearing finger and eases back
      this.leanV = (this.leanV || 0) + (((this.drag && this.lean) || 0) - (this.leanV || 0)) * Math.min(1, dt * 10);
      this.group.rotation.y = this.leanV * 0.28;
      this.group.rotation.x = -0.05 * Math.abs(this.leanV);
      if (Math.random() < dt * 3) this.st.glints(this.cx, this.cy, this.pw, this.ph, 1);
    } else {
      this.drop = Math.min(1, this.drop + dt / 0.6);
      const v = this.strip.userData.v;
      if (v) {
        v.vy -= 1500 * dt;
        this.strip.position.x += v.vx * dt;
        this.strip.position.y += v.vy * dt;
        this.strip.rotation.z += v.vr * dt;
        this.strip.rotation.x += dt * 7; // foil flutters as it flies
        this.strip.rotation.y = Math.sin(this.time * 14) * 0.5;
        const cu = this.strip.material.uniforms.curl;
        cu.value = Math.min(1.2, cu.value + dt * 3);
        this.strip.material.uniforms.alpha.value = Math.max(0, 1 - this.drop * 1.3);
      }
      this.body.position.y = -this.ph / 2 + (this.ph * TOP) / 2 - this.drop * this.drop * 420;
      this.body.material.uniforms.alpha.value = Math.max(0, 1 - this.drop * 1.4);
      this.halo.material.opacity = 0.55 * (1 - this.drop);
    }
    // cards
    this.peelLock = Math.max(0, (this.peelLock || 0) - dt);
    if (this.peelQueued && this.peelLock === 0 && this.phase === 'peel') this.peelNext();
    if (this.phase !== 'rip') this.riseT += dt;
    this.cards.forEach((c, i) => {
      if (c.fly) {
        const f = c.fly;
        f.t = Math.min(1, f.t + dt / 0.55);
        const k = Math.max(0, f.t);
        const ek = k * k;
        c.group.position.set(f.x0 + (f.x - f.x0) * ek, f.y0 + (f.y - f.y0) * ek + Math.sin(k * Math.PI) * 120, 5);
        c.group.scale.setScalar(f.s0 * (1 - 0.85 * ek));
        c.setAlpha(1 - Math.max(0, k - 0.7) / 0.3);
      } else if (c.toRow) {
        const r = c.toRow;
        r.t = Math.min(1, r.t + dt / 0.38);
        const k = 1 - Math.pow(1 - r.t, 3);
        c.group.position.set(r.x0 + (r.x - r.x0) * k, r.y0 + (r.y - r.y0) * k, 4);
        const sf = r.sf ?? 1;
        c.group.scale.setScalar(sf + (r.s - sf) * k);
        c.group.rotation.z = 0;
        c.group.renderOrder = 75 + i;
      } else if (c.rise) {
        const r = c.rise;
        const k = Math.min(1, Math.max(0, (this.riseT + r.t) / 0.5));
        const ek = 1 - Math.pow(1 - k, 3);
        if (this.phase === 'rise' && i === 0 && k >= 1) {
          this.phase = 'peel';
          this.app.hud.setGoal(t('g_peel'), '👆');
          this.app.onTut('risen');
        }
        const lift = c.faceUp ? 1 : 0;
        c.pop = Math.min(1, (c.pop ?? 1) + dt / 0.3);
        const popS = 1 + Math.sin(c.pop * Math.PI) * 0.08;
        c.group.position.set(r.x + (this.cx - r.x) * lift, r.from + (r.to - r.from) * ek + lift * 20, 5);
        c.group.rotation.z = r.r * (1 - lift);
        c.group.scale.setScalar(popS);
        if (c.faceUp && Math.random() < dt * (c.tier >= 4 ? 10 : 4)) this.st.glints(c.group.position.x, c.group.position.y, c.w, c.h, 1);
      }
      c.update(dt, this.time);
    });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.phase = 'done';
    (this._ts || []).forEach((id) => clearTimeout(id));
    this._ts = [];
    if (this.hint) this.hint.remove();
    if (this.collectEl) this.collectEl.remove();
    (this.tags || []).forEach((e) => e.remove());
    this.st.removePick(this.body);
    this.st.removePick(this.strip);
    this.cards.forEach((c) => c.dispose());
    [this.body, this.strip].forEach((m) => {
      m.geometry.dispose();
      m.material.dispose();
    });
    if (this.halo) {
      if (this.halo.geometry) this.halo.geometry.dispose();
      if (this.halo.material) this.halo.material.dispose();
    }
    this.group.removeFromParent();
  }
}
