// PROTOTYPE - NOT FOR PRODUCTION
// Voxel guests in 5 instanced batches (block torso, head with a pixel face, hair, arms x2, legs x2): pelvis-rooted rig
// with hip/shoulder swings clamped to natural ranges. State machine: enter (jump-wave under the arch, pays the ticket)
// -> stroll / queue + ride the coaster (seated in the cars, arms up on the drops) / queue + ride a Ferris cabin /
// snack at a stall / watch fireworks (look up and clap) -> exit. Routing walks around landmark boxes (Liang-Barsky).

import { Builder, M, roundBox, kitMaterial } from './staticMerge.js';
import { firstBlock, detour } from './economy.js';
import { LANDMARKS } from './parks.js';
import { FERRIS } from './ferrisWheel.js';

const MAXG = 20;
const SHIRTS = [0xff5a5f, 0x18c2b4, 0xffb400, 0x8b5cf6, 0x34d399, 0xff7ac6, 0x3a8ee6, 0xffffff];
const PANTS = [0x2a3a6a, 0x3a2a2a, 0x5a4a3a, 0x24506a, 0xe8dcc8, 0x403060];
const SKIN = [0xffd9b8, 0xf1c09a, 0xd39a6e, 0xa8714a, 0x7a4e32, 0xffe2cc];
const HAIR = [0x2a1a10, 0x6a3a1a, 0xd8a040, 0x1a1a1a, 0xb04a2a, 0xff5a5f];
const SNACKS = [{ id: 'popcorn', x: 6.7, z: -0.4 }, { id: 'candy', x: -8.9, z: 11 }, { id: 'balloon', x: -8.9, z: 7.6 }];
const STROLL = [[-3, 8], [3, 9], [-2, 4], [2.5, 3.6], [-8, 2], [-13, 0.8], [8, 3], [9.5, 8], [-9, 13], [7.5, 13], [0, 6.5], [-4, -10.5], [6.5, -9], [8.5, -4]];
const GATE_IN = [0, 17.5], GATE = [0, 12.2], COASTER_Q = [10.6, 5.4], FERRIS_Q = [FERRIS.x, FERRIS.z + 3.0];

/**
 * Shoulder angles for one arm (side sd = -1 left, +1 right). The guest faces -z and the arm hangs down -y, so a
 * positive x rotation lifts the arm forward. Raised arms (cheer, coaster drop) go up and a little in front of the
 * head (about 2.95 rad, 11 deg forward of vertical; 2.85 while clapping) in a wide V (about 33 deg out to the side) so
 * the hands frame the head and never cover the face; never past vertical toward the back. Shoulder range: forward
 * flexion up to 3.0 rad, backward extension at most 0.9 rad; spread (z) 0..0.6 outward.
 * @returns {[number, number]} [rx, rz]
 */
/** Head pitch while cheering: a little up (positive x tips the face up), toward the raised hands, never down under them. */
export const CHEER_HEAD_PITCH = 0.18;

export function armPose(sd, up, clap, clapSw, seated, sw) {
  const rest = seated && !up ? 0.6 : sd * sw;
  const rx = Math.max(-0.9, Math.min(3.0, rest * (1 - up) + up * (clap ? 2.85 : 2.95)));
  const rz = sd * (0.08 + (clap ? 0.42 - clapSw * 0.5 : up * 0.5)); // the cheer waves the V open and shut a little, never across the face
  return [rx, rz];
}

export class Visitors {
  constructor(scene, mats) {
    const T = THREE; this.list = []; this.t = 0; this.boxes = LANDMARKS; this.onPay = null; this.spawnT = 1;
    // each batch is one kit draw: the tinted keys take the guest's own shirt / skin / hair / pants colour, the rest
    // (eyes, brows, mouth, sneakers) keep their true colours
    const part = (fn, tint) => { const b = new Builder(); fn(b); b.kit(['skin', 'cloth', 'hair', 'eye', 'shoe'], tint); return b.geometry('kit'); };
    // voxel guests: square blocks with a pixel face (1 px = 0.06 m on the 8x8 head); faces look down -z
    const box = (w, h, d) => roundBox(w, h, d, 0.018, 1), px = (w, h) => new T.BoxGeometry(w * 0.06, h * 0.06, 0.016);
    const torso = part((b) => { // t-shirt block with short-sleeve caps over the shoulders and a belt
      b.add('cloth', box(0.44, 0.5, 0.26), M(0, 0.93, 0), 0xffffff);
      for (const s of [-1, 1]) b.add('cloth', box(0.21, 0.17, 0.27), M(s * 0.315, 1.095, 0), 0xffffff);
      b.add('shoe', box(0.45, 0.08, 0.27), M(0, 0.66, 0), 0x3a2a24);
      b.add('shoe', new T.BoxGeometry(0.08, 0.06, 0.02), M(0, 0.66, -0.137), 0xe8c060); // buckle
    }, ['cloth']);
    const head = part((b) => { // pivot at the neck (y 1.18): an 8x8-pixel face on the front
      b.add('skin', box(0.48, 0.48, 0.48), M(0, 0.24, 0), 0xffffff);
      const at = (c, r, w, h) => M(-0.24 + (c + w / 2) * 0.06, 0.48 - (r + h / 2) * 0.06, -0.246);
      for (const [c, k] of [[1, 2], [5, 5]]) { // eyes 2x2: white outer column, dark pupil inner column, a catch light
        b.add('eye', px(2, 2), at(c, 3, 2, 2), 0xfbfbf6);
        b.add('eye', px(1, 2), at(k, 3, 1, 2).multiply(M(0, 0, -0.002)), 0x2a2050);
        b.add('eye', px(0.5, 0.5), at(k + 0.25, 3.25, 0.5, 0.5).multiply(M(0, 0, -0.004)), 0xffffff);
        b.add('eye', px(1, 1), at(c === 1 ? 1 : 6, 5, 1, 1), 0xff9a8a); // blush
      }
      b.add('eye', px(2, 1), at(3, 6, 2, 1), 0x9a3a32); // mouth
      b.add('eye', px(2, 0.5), at(1, 2.3, 2, 0.5), 0x3a2414); b.add('eye', px(2, 0.5), at(5, 2.3, 2, 0.5), 0x3a2414); // brows
    }, ['skin']);
    const hair = part((b) => { // top slab, fringe rows 0-1, sideburns and the back: the face stays open
      b.add('hair', box(0.52, 0.1, 0.52), M(0, 0.52, 0), 0xffffff);
      b.add('hair', new T.BoxGeometry(0.5, 0.12, 0.03), M(0, 0.42, -0.245), 0xffffff);
      for (const s of [-1, 1]) { b.add('hair', new T.BoxGeometry(0.03, 0.18, 0.5), M(s * 0.245, 0.39, 0.0), 0xffffff); b.add('hair', new T.BoxGeometry(0.06, 0.06, 0.03), M(s * 0.21, 0.33, -0.245), 0xffffff); }
      b.add('hair', new T.BoxGeometry(0.5, 0.36, 0.03), M(0, 0.3, 0.245), 0xffffff);
    }, ['hair']);
    const arm = part((b) => { // pivot at the shoulder, hangs down -y: bare forearm block, hand a shade darker
      b.add('skin', box(0.18, 0.46, 0.2), M(0, -0.25, 0), 0xffffff);
      b.add('skin', box(0.185, 0.1, 0.205), M(0, -0.52, 0), 0xe6d6cc);
    }, ['skin']);
    const leg = part((b) => { // pivot at the hip: pants block + chunky sneaker
      b.add('cloth', box(0.21, 0.52, 0.24), M(0, -0.26, 0), 0xffffff);
      b.add('shoe', box(0.22, 0.09, 0.3), M(0, -0.565, -0.03), 0xf4f1ea);
      b.add('shoe', new T.BoxGeometry(0.225, 0.025, 0.305), M(0, -0.61, -0.03), 0x3a2a2a);
    }, ['cloth']);
    const kitM = this.kitMat = kitMaterial(mats.matte);
    const mk = (g, mat, n) => { const im = new T.InstancedMesh(g, mat, n); im.castShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.count = 0; im.visible = false; scene.add(im); return im; };
    this.mTorso = mk(torso, kitM, MAXG); this.mHead = mk(head, kitM, MAXG); this.mHair = mk(hair, kitM, MAXG);
    this.mArm = mk(arm, kitM, MAXG * 2); this.mLeg = mk(leg, kitM, MAXG * 2);
    this._root = new T.Matrix4(); this._m = new T.Matrix4(); this._q = new T.Quaternion(); this._e = new T.Euler(); this._v = new T.Vector3(); this._s = new T.Vector3(1, 1, 1); this._c = new T.Color();
    this.coasterSeats = new Array(12).fill(null); this.ferrisSeats = new Array(12).fill(0);
  }

  get count() { return this.list.length; }

  /** Adds an already-paid guest at (x, z) who turns to the hero (+z) and cheers for `cheer` s, then strolls off. */
  spawnAt(x, z, cheer = 0) {
    const g = this.spawn(false); if (!g) return null;
    g.x = x; g.z = z; g.yaw = Math.PI; g.path.length = 0; g.clap = cheer; g.jump = cheer ? 0.8 : 0; this._next(g); return g;
  }

  /** Adds one guest at the entrance (returns it). */
  spawn(atGate = true) {
    if (this.list.length >= MAXG) return null;
    const r = Math.random, g = {
      x: atGate ? GATE_IN[0] + (r() - 0.5) * 2 : STROLL[(r() * STROLL.length) | 0][0], z: atGate ? GATE_IN[1] : STROLL[(r() * STROLL.length) | 0][1], yaw: Math.PI, speed: 1.15 + r() * 0.35, phase: r() * 6,
      state: atGate ? 'enter' : 'stroll', path: [], wait: 0, todo: 3 + ((r() * 3) | 0), arms: 0, armsUp: 0, clap: 0, seat: -1, jump: 0, paid: !atGate, s: 0.92 + r() * 0.16,
      shirt: SHIRTS[(r() * SHIRTS.length) | 0], pants: PANTS[(r() * PANTS.length) | 0], skin: SKIN[(r() * SKIN.length) | 0], hair: HAIR[(r() * HAIR.length) | 0], look: 0,
    };
    if (atGate) this._go(g, GATE[0] + (r() - 0.5) * 2, GATE[1]); else this._next(g);
    this.list.push(g); this._tint(this.list.length - 1); return g;
  }
  _tint(i) {
    const g = this.list[i], c = this._c;
    this.mTorso.setColorAt(i, c.set(g.shirt)); this.mHead.setColorAt(i, c.set(g.skin)); this.mHair.setColorAt(i, c.set(g.hair));
    this.mArm.setColorAt(i * 2, c.set(g.skin)); this.mArm.setColorAt(i * 2 + 1, c.set(g.skin));
    this.mLeg.setColorAt(i * 2, c.set(g.pants)); this.mLeg.setColorAt(i * 2 + 1, c.set(g.pants));
    for (const im of [this.mTorso, this.mHead, this.mHair, this.mArm, this.mLeg]) if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  clear() { this.list.length = 0; this.coasterSeats.fill(null); this.ferrisSeats.fill(0); this._sync(); }

  /** Plans a walk to (x, z), adding detour corners around landmarks. */
  _go(g, x, z) {
    const path = []; let ax = g.x, az = g.z;
    for (let k = 0; k < 4; k++) {
      const b = firstBlock(ax, az, x, z, this.boxes, 0.45); if (!b) break;
      const c = detour(ax, az, x, z, b, 0.9); path.push([c.x, c.z]); ax = c.x; az = c.z;
    }
    path.push([x, z]); g.path = path;
  }
  _next(g) {
    const r = Math.random();
    if (g.todo <= 0) { g.state = 'exit'; this._go(g, GATE_IN[0], GATE_IN[1] + 1); return; }
    g.todo--;
    if (this.coasterOn && r < 0.32) { g.state = 'toCoaster'; this._go(g, COASTER_Q[0] + (Math.random() - 0.5) * 0.8, COASTER_Q[1] + (Math.random() - 0.5) * 2.4); }
    else if (this.ferrisOn && r < 0.55) { g.state = 'toFerris'; this._go(g, FERRIS_Q[0] + (Math.random() - 0.5) * 2, FERRIS_Q[1] + Math.random() * 0.8); }
    else if (r < 0.75) { const s = SNACKS[(Math.random() * SNACKS.length) | 0]; g.snack = s.id; g.state = 'toSnack'; this._go(g, s.x + (Math.random() - 0.5) * 0.4, s.z + (Math.random() - 0.5) * 1.2); }
    else { const p = STROLL[(Math.random() * STROLL.length) | 0]; g.state = 'stroll'; this._go(g, p[0] + (Math.random() - 0.5), p[1] + (Math.random() - 0.5)); }
  }

  /** Coaster dispatch: seats queued guests (seat 0 stays free when the player rides). Returns riders seated. */
  boardCoaster(playerRides) {
    let n = 0;
    for (const g of this.list) {
      if (g.state !== 'queueC') continue;
      const seat = this.coasterSeats.findIndex((s, i) => s === null && !(playerRides && i === 0)); if (seat < 0) break;
      this.coasterSeats[seat] = g; g.state = 'rideC'; g.seat = seat; n++;
    }
    return n;
  }
  /** Coaster back at the station: riders step off at the gate; returns how many. */
  unloadCoaster() {
    let n = 0;
    this.coasterSeats.forEach((g, i) => { if (!g) return; this.coasterSeats[i] = null; g.state = 'idle'; g.seat = -1; g.x = 11.0; g.z = 6.2 + (i % 4) * 0.4; g.wait = 0.2; n++; if (this.onPay) this.onPay('ride', g); });
    return n;
  }
  /** Firework burst: guests nearby stop to look up and clap. */
  cheerFireworks() { for (const g of this.list) if ((g.state === 'stroll' || g.state === 'idle' || g.state === 'snack') && Math.random() < 0.8) g.clap = 3 + Math.random(); }

  update(dt, t, coaster, ferris) {
    this.t = t; const r = Math.random;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const g = this.list[i]; g.phase += dt;
      if (g.clap > 0) g.clap -= dt;
      if (g.state === 'rideC' || g.state === 'rideF') continue;
      if (g.clap > 0 && g.state !== 'enter' && g.state !== 'exit') continue;
      if (g.wait > 0) { g.wait -= dt; if (g.wait <= 0) { if (g.state === 'snack' && this.onPay) this.onPay('snack', g); if (g.state === 'idle' || g.state === 'snack') this._next(g); } continue; }
      if (g.state === 'queueC') { g.yaw = Math.atan2(-(13 - g.x), -(5.4 - g.z)); continue; }
      if (g.state === 'queueF') {
        if (ferris && Math.abs(ferris.speed) > 0.05) {
          const step = (Math.PI * 2) / FERRIS.cabins, b = ((Math.round(-ferris.angle / step) % 12) + 12) % 12;
          const a = ferris.angle + b * step - Math.PI / 2;
          if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.06 && this.ferrisSeats[b] < 2 && !(this.playerCabin === b)) {
            g.state = 'rideF'; g.cabin = b; g.side = this.ferrisSeats[b]++; g.rideT = 0; continue;
          }
        }
        g.yaw = Math.atan2(-(FERRIS.x - g.x), -(FERRIS.z - g.z)); continue;
      }
      // walking
      if (!g.path.length) {
        if (g.state === 'enter') { g.jump = 0.8; g.wait = 0.9; g.state = 'idle'; if (this.onPay) this.onPay('ticket', g); }
        else if (g.state === 'toCoaster') g.state = 'queueC';
        else if (g.state === 'toFerris') g.state = 'queueF';
        else if (g.state === 'toSnack') { g.state = 'snack'; g.wait = 2.5 + r() * 1.5; g.yaw = g.snack === 'popcorn' ? -Math.PI / 2 : Math.PI / 2; }
        else if (g.state === 'exit') { this.list.splice(i, 1); this._retint(); continue; }
        else { g.state = 'idle'; g.wait = 1.5 + r() * 3; }
        continue;
      }
      const [tx, tz] = g.path[0], dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { g.path.shift(); continue; }
      const st = Math.min(d, g.speed * dt); g.x += (dx / d) * st; g.z += (dz / d) * st;
      // step around the player instead of walking through the camera
      if (this.avoid) { const ax = g.x - this.avoid.x, az = g.z - this.avoid.z, ad = Math.hypot(ax, az); if (ad < 2.8 && ad > 1e-3) { g.x += (ax / ad) * (2.8 - ad); g.z += (az / ad) * (2.8 - ad); } }
      const want = Math.atan2(-dx, -dz); let dy = want - g.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.yaw += dy * Math.min(1, dt * 8);
      g.walking = true;
    }
    // guests keep a body width apart (no two people standing inside each other)
    const L = this.list, onGround = (g) => g.state !== 'rideC' && g.state !== 'rideF';
    for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
      const A = L[a], B = L[b]; if (!onGround(A) || !onGround(B)) continue;
      const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz), min = 0.62;
      if (d < min) { const ux = d > 1e-4 ? dx / d : Math.cos(a + b), uz = d > 1e-4 ? dz / d : Math.sin(a + b), k = (min - d) * 0.5; A.x -= ux * k; A.z -= uz * k; B.x += ux * k; B.z += uz * k; }
    }
    // ferris riders: one revolution, then step off when their cabin is back at the bottom
    for (const g of this.list) if (g.state === 'rideF') {
      g.rideT += dt;
      const rev = ferris && Math.abs(ferris.speed) > 0.01 ? (Math.PI * 2) / Math.abs(ferris.speed) : 1e9;
      const a = ferris.angle + g.cabin * ((Math.PI * 2) / FERRIS.cabins) - Math.PI / 2;
      if (g.rideT > rev * 0.9 && Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.08) {
        this.ferrisSeats[g.cabin] = Math.max(0, this.ferrisSeats[g.cabin] - 1); g.state = 'idle'; g.wait = 0.4; g.x = FERRIS.x + (g.side ? 0.6 : -0.6); g.z = FERRIS.z + 3.2; if (this.onPay) this.onPay('ferris', g);
      }
    }
    this._pose(coaster, ferris);
  }
  _retint() { for (let i = 0; i < this.list.length; i++) this._tint(i); }

  /** Builds the instance matrices from each guest's state (pelvis root + clamped joint swings). */
  _pose(coaster, ferris) {
    const T = THREE, R = this._root, M4 = this._m, q = this._q, e = this._e, v = this._v, s = this._s, t = this.t;
    const set = (im, idx, local) => { M4.multiplyMatrices(R, local); im.setMatrixAt(idx, M4); };
    const L = new T.Matrix4();
    const limb = (px, py, pz, rx, rz) => { e.set(rx, 0, rz); q.setFromEuler(e); v.set(px, py, pz); return L.compose(v, q, s); };
    this.list.forEach((g, i) => {
      let seated = false, armsUp = 0, clap = g.clap > 0 ? 1 : 0;
      if (g.state === 'rideC' && coaster) {
        const k = Math.floor(g.seat / 4), j = g.seat % 4;
        coaster.seatMatrix(k, j, R); R.multiply(new T.Matrix4().makeTranslation(0, -0.24, 0.05)).multiply(new T.Matrix4().makeScale(0.6, 0.6, 0.6)); // the blocky guests sit two to a 0.95 m bench, shoulders above the car rim
        seated = true; armsUp = coaster.sim.v > 7.5 || coaster.sim.dropped && coaster.sim.v > 6 ? 1 : 0;
      } else if (g.state === 'rideF' && ferris) {
        ferris.cabinHinge(g.cabin, v); const tl = ferris.tilt[g.cabin];
        R.makeRotationZ(tl); R.setPosition(v.x + (g.side ? 0.34 : -0.34), v.y - 2.21, v.z - 0.1); R.multiply(new T.Matrix4().makeRotationY(Math.PI + (g.side ? -0.4 : 0.4))).multiply(new T.Matrix4().makeScale(0.68, 0.68, 0.68)); // head and shoulders in the open band between the low tub and the roof
        seated = true; armsUp = Math.sin(t * 0.8 + i) > 0.85 ? 1 : 0;
      } else {
        const moving = !!(g.path.length && g.wait <= 0 && !(g.clap > 0)) && g.state !== 'queueC' && g.state !== 'queueF' && g.state !== 'snack' && g.state !== 'idle';
        const bob = moving ? Math.abs(Math.sin(g.phase * 7)) * 0.05 : 0;
        if (g.jump > 0) g.jump = Math.max(0, g.jump - 0.016);
        const jy = g.jump > 0 ? Math.sin((0.8 - g.jump) / 0.8 * Math.PI) * 0.35 : 0;
        q.setFromEuler(e.set(0, g.yaw, 0)); v.set(g.x, 0.02 + bob + jy, g.z); s.setScalar(g.s); R.compose(v, q, s); s.setScalar(1);
        g.moving = moving;
      }
      g.armsUp += ((clap || armsUp ? 1 : 0) - g.armsUp) * 0.2;
      set(this.mTorso, i, L.identity()); set(this.mHead, i, limb(0, 1.18, 0, clap ? CHEER_HEAD_PITCH : (Math.sin(t * 0.7 + i) * 0.08), Math.sin(t * 0.43 + i * 1.7) * 0.06)); set(this.mHair, i, L);
      const sw = g.moving ? Math.sin(g.phase * 7) * 0.45 : 0;
      for (const sd of [-1, 1]) {
        const up = g.armsUp, clapSw = clap ? Math.sin(t * 16) * 0.25 : 0;
        const [rx, rz] = armPose(sd, up, clap, clapSw, seated, sw);
        set(this.mArm, i * 2 + (sd > 0 ? 1 : 0), limb(sd * 0.315, 1.12, 0, rx, rz));
        const lx = seated ? 1.3 : -sd * sw; // straight block legs: a little under 90 deg keeps the sneakers inside the car
        set(this.mLeg, i * 2 + (sd > 0 ? 1 : 0), limb(sd * 0.11, 0.62, 0, Math.max(-0.7, Math.min(1.6, lx)), 0));
      }
    });
    this._sync();
  }
  _sync() {
    const n = this.list.length;
    this.mTorso.count = this.mHead.count = this.mHair.count = n; this.mArm.count = this.mLeg.count = n * 2;
    for (const im of [this.mTorso, this.mHead, this.mHair, this.mArm, this.mLeg]) { im.instanceMatrix.needsUpdate = true; im.visible = n > 0; }
  }
}
