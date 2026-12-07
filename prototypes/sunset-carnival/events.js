// Park mini-events (about every 65 s once the park is open): a balloon swarm to pop, golden litter to sweep up, and a
// VIP parade. This module owns only the event meshes and their timers; payouts, the action button and banners live
// in game.js. Built on first use, hidden on any mode switch, freed by dispose().

import { DECK } from './parks.js';

export const EVENT_KINDS = ['balloons', 'cleanup', 'parade'];
export const EVENT_SECS = { balloons: 18, cleanup: 22, parade: 14 };
export const BALLOONS = 7, GOLD_PIECES = 3;
export const EVENT_PAY = { pop: 25, popAll: 100, gold: 50, goldAll: 75 };
const BALLOON_COLS = [0xff5a5f, 0xffb11f, 0x18c2b4, 0x8a5cf6, 0xff7ac8, 0x4cc96a, 0x3aa0ff];

/** Next event in the rotation after `last` (balloons -> cleanup -> parade -> balloons). */
export function nextEvent(last) { const i = EVENT_KINDS.indexOf(last); return EVENT_KINDS[(i + 1) % EVENT_KINDS.length]; }

export class MiniEvents {
  constructor(scene, mats, glowTex) {
    this.scene = scene; this.mats = mats; this.glowTex = glowTex;
    this.kind = null; this.t = 0; this.items = []; this.last = null;
    this._m = null;
  }
  _build() {
    if (this.balloons) return;
    const T = THREE;
    this._m = new T.Matrix4(); this._q = new T.Quaternion(); this._s = new T.Vector3(); this._p = new T.Vector3();
    const white = (geo) => { geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3)); return geo; }; // the shared gloss material reads vertex colours
    const bg = white(new T.SphereGeometry(0.42, 14, 10)); bg.scale(1, 1.22, 1);
    this.balloons = new T.InstancedMesh(bg, this.mats.gloss, BALLOONS); this.balloons.name = 'ev-balloons';
    this.balloons.instanceMatrix.setUsage(T.DynamicDrawUsage); this.balloons.frustumCulled = false;
    const c = new T.Color(); for (let i = 0; i < BALLOONS; i++) this.balloons.setColorAt(i, c.setHex(BALLOON_COLS[i]));
    const gg = white(new T.IcosahedronGeometry(0.3, 0));
    this.gold = new T.InstancedMesh(gg, this.mats.gloss, GOLD_PIECES); this.gold.name = 'ev-gold';
    this.gold.instanceMatrix.setUsage(T.DynamicDrawUsage); this.gold.frustumCulled = false;
    for (let i = 0; i < GOLD_PIECES; i++) this.gold.setColorAt(i, c.setHex(0xffd24a));
    this.glows = [];
    for (let i = 0; i < GOLD_PIECES; i++) {
      const m = new T.SpriteMaterial({ map: this.glowTex, color: 0xffc84a, transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
      const s = new T.Sprite(m); s.scale.setScalar(1.6); s.visible = false; this.glows.push(s); this.scene.add(s);
    }
    this.balloons.visible = this.gold.visible = false;
    this.scene.add(this.balloons, this.gold);
  }
  /**
   * Starts an event. place(x, z, r) says whether a ground spot is free; (px, pz) is the player. Returns false when it
   * found no room (the caller tries again later).
   */
  start(kind, px, pz, place, rand = Math.random) {
    this.end(); this._build();
    const items = [];
    if (kind === 'balloons') {
      for (let i = 0; i < BALLOONS; i++) {
        const a = rand() * Math.PI * 2, d = 4.5 + rand() * 5.5;
        const x = Math.max(DECK.x0 + 2, Math.min(DECK.x1 - 2, px + Math.cos(a) * d));
        const z = Math.max(DECK.z0 + 2, Math.min(DECK.z1 - 2.5, pz + Math.sin(a) * d));
        items.push({ x, y: 2 + rand() * 2.2, z, ph: rand() * 6, alive: true });
      }
    } else if (kind === 'cleanup') {
      for (let k = 0; k < 40 && items.length < GOLD_PIECES; k++) {
        const a = rand() * Math.PI * 2, d = 3 + rand() * 6, x = px + Math.cos(a) * d, z = pz + Math.sin(a) * d;
        if (place(x, z, 0.6) && items.every((o) => Math.hypot(o.x - x, o.z - z) > 1.6)) items.push({ x, y: 0.32, z, ph: rand() * 6, alive: true });
      }
      if (items.length < GOLD_PIECES) return false;
    }
    this.kind = kind; this.t = EVENT_SECS[kind]; this.items = items; this.last = kind;
    this._sync(0);
    return true;
  }
  get left() { return this.items.reduce((n, o) => n + (o.alive ? 1 : 0), 0); }
  /** Marks item i as collected and hides it. */
  take(i) { const o = this.items[i]; if (!o || !o.alive) return false; o.alive = false; this._sync(this._time || 0); return true; }
  update(dt, time) { if (!this.kind) return; this.t -= dt; this._time = time; this._sync(time); }
  _sync(time) {
    const T = THREE, m = this._m, q = this._q, s = this._s, p = this._p;
    const on = this.kind === 'balloons', g = this.kind === 'cleanup';
    this.balloons.visible = on; this.gold.visible = g;
    for (let i = 0; i < GOLD_PIECES; i++) this.glows[i].visible = false;
    if (on) {
      for (let i = 0; i < BALLOONS; i++) {
        const o = this.items[i]; const k = o.alive ? 1 : 0;
        p.set(o.x + Math.sin(time * 0.7 + o.ph) * 0.2, o.y + Math.sin(time * 1.3 + o.ph) * 0.18, o.z);
        q.setFromAxisAngle(T.Object3D.DEFAULT_UP, 0); s.setScalar(k ? 1 + Math.sin(time * 3 + o.ph) * 0.03 : 0.0001);
        this.balloons.setMatrixAt(i, m.compose(p, q, s)); o.py = p.y; o.px = p.x;
      }
      this.balloons.instanceMatrix.needsUpdate = true;
    }
    if (g) {
      for (let i = 0; i < GOLD_PIECES; i++) {
        const o = this.items[i];
        p.set(o.x, o.y + Math.sin(time * 2 + o.ph) * 0.08, o.z); q.setFromAxisAngle(T.Object3D.DEFAULT_UP, time * 1.5 + o.ph); s.setScalar(o.alive ? 1 : 0.0001);
        this.gold.setMatrixAt(i, m.compose(p, q, s));
        const gl = this.glows[i]; gl.visible = o.alive; gl.position.set(o.x, o.y + 0.1, o.z); gl.material.opacity = 0.5 + 0.25 * Math.sin(time * 4 + o.ph);
      }
      this.gold.instanceMatrix.needsUpdate = true;
    }
  }
  /** Ends the event and hides every event object. */
  end() {
    this.kind = null; this.t = 0; this.items = [];
    if (this.balloons) { this.balloons.visible = this.gold.visible = false; for (const s of this.glows) s.visible = false; }
  }
  dispose() {
    this.end();
    if (!this.balloons) return;
    for (const im of [this.balloons, this.gold]) { this.scene.remove(im); im.geometry.dispose(); im.dispose(); }
    for (const s of this.glows) { this.scene.remove(s); s.material.dispose(); }
    this.balloons = this.gold = null; this.glows = [];
  }
}
