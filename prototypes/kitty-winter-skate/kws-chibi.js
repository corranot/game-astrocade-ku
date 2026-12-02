// PROTOTYPE - NOT FOR PRODUCTION
// The skater: the shared anatomical chibi (chibi.js, 31 bones, clamped joints) in a cat-mouth puffer look, six
// helmets/hats on the head bone, a procedural skateboard on its own pivot (flips spin it under tucked knees) and a
// skate pose solver for cruise, push, turn lean, air tuck, cat grab, grind balance, manual, bail and cheer.

import { ITEMS } from './kws-config.js';
import { POSES, animateChibi, buildChibi } from './chibi.js';

const C = (h) => new window.THREE.Color(h);
const HEADC = 0.2;
const P = { crouch: 0.3, arms: 0.3, tuck: 0, grab: 0, cheer: 0, push: 0, side: 0, t: 0 };

// skate stance on top of idle: knees bent, legs apart along the board, arms out for balance
POSES.skate = (B, w, t) => {
  const cr = P.crouch, tk = P.tuck;
  for (const [k, m] of [['L', 1], ['R', -1]]) {
    B['thigh' + k].rotation.x = -(0.35 + cr * 0.6 + tk * 1.1) * w; B['thigh' + k].rotation.z = m * (0.32 - tk * 0.15) * w;
    B['shin' + k].rotation.x = (0.55 + cr * 0.9 + tk * 1.3) * w; B['foot' + k].rotation.x = -(0.15 + cr * 0.3 + tk * 0.2) * w;
    B['upperArm' + k].rotation.z = m * (0.27 + (0.5 + P.arms * 0.9) * w); B['upperArm' + k].rotation.x = -0.2 * w;
    B['forearm' + k].rotation.x = -0.35 * w; B['fingers' + k].rotation.z = -m * 0.4;
  }
  B.spine1.rotation.x = (0.12 + cr * 0.25 + tk * 0.3) * w; B.spine2.rotation.x = (0.06 + tk * 0.15) * w; B.neck.rotation.x = -(0.1 + cr * 0.2) * w;
  if (P.push > 0) { const s = Math.sin(P.t * 9); B.thighR.rotation.x = -0.2 + s * 0.55 * P.push; B.shinR.rotation.x = 0.4 + Math.max(0, -s) * 0.6 * P.push; }
  if (P.grab > 0) { const g = P.grab; B.upperArmR.rotation.set(-0.9 * g, 0, -0.3 - 0.2 * g); B.forearmR.rotation.x = -0.25 * g; B.fingersR.rotation.z = 0.6 * g; B.spine1.rotation.x += 0.3 * g; }
  if (P.cheer > 0) { const c = P.cheer; B.upperArmL.rotation.z = 0.27 + 1.6 * c; B.upperArmL.rotation.x = -0.2 * c; B.forearmL.rotation.x = -0.9 * c - Math.sin(t * 16) * 0.3 * c; B.fingersL.rotation.z = -1.4 * c; }
  if (P.side) { B.spine2.rotation.z = P.side * 0.12; B.neck.rotation.z = -P.side * 0.15; }
};

/** Cap that covers the head (no hair under it, so nothing clips). */
function capGeo(T, scale = 1.15, cut = 0.56) {
  const g = new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * cut);
  g.scale(0.3 * scale, 0.29 * scale, 0.275 * scale * 1.04); g.rotateX(-0.2); g.translate(0, HEADC + 0.03, -0.01);
  return g;
}

/** Builds one hat as a single vertex-coloured mesh in head-bone space. */
function hatMesh(id, mat) {
  const T = window.THREE, it = ITEMS.hats.find((h) => h.id === id) || ITEMS.hats[0], a = C(it.col), b = C(it.col2), parts = [];
  const add = (g, col, m) => { if (m) g.applyMatrix4(m); const n = g.index ? g.toNonIndexed() : g; const c = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b; } n.setAttribute('color', new T.BufferAttribute(c, 3)); n.deleteAttribute('uv'); parts.push(n); };
  const at = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s));
  const top = HEADC + 0.29 * 1.15;
  if (id === 'cat') {
    add(capGeo(T), a); add(new T.TorusGeometry(0.3 * 1.13, 0.025, 6, 28), C('#ffffff'), at(0, HEADC + 0.04, -0.01, Math.PI / 2 - 0.2));
    for (const s of [-1, 1]) { add(new T.ConeGeometry(0.1, 0.2, 4), a, at(s * 0.19, top - 0.02, -0.02, 0, Math.PI / 4, -s * 0.38)); add(new T.ConeGeometry(0.06, 0.13, 4), b, at(s * 0.185, top - 0.01, 0.015, 0, Math.PI / 4, -s * 0.38)); }
  } else if (id === 'bear') {
    add(capGeo(T, 1.16, 0.6), a);
    for (const s of [-1, 1]) { add(new T.SphereGeometry(0.095, 12, 8), a, at(s * 0.24, top - 0.06, -0.03)); add(new T.SphereGeometry(0.055, 10, 6), C('#f2c49b'), at(s * 0.24, top - 0.06, 0.02, 0, 0, 0, 1)); }
  } else if (id === 'shark') {
    add(capGeo(T, 1.16, 0.58), a);
    add(new T.ConeGeometry(0.11, 0.3, 4), a, at(0, top + 0.08, -0.1, -0.35, 0, 0, 1)); // fin
    for (let i = 0; i < 9; i++) { const ang = -0.9 + i * 0.225; add(new T.ConeGeometry(0.03, 0.06, 3), b, at(Math.sin(ang) * 0.33, HEADC + 0.02, Math.cos(ang) * 0.31, Math.PI, 0, 0)); }
  } else if (id === 'beanie') {
    add(capGeo(T, 1.14, 0.55), a); add(new T.TorusGeometry(0.3 * 1.1, 0.05, 8, 28), b, at(0, HEADC + 0.05, -0.01, Math.PI / 2 - 0.2));
    for (let i = 0; i < 3; i++) add(new T.TorusGeometry(0.3 * (1.06 - i * 0.12), 0.012, 4, 24), b, at(0, HEADC + 0.13 + i * 0.07, -0.02 - i * 0.015, Math.PI / 2 - 0.2));
    add(new T.IcosahedronGeometry(0.1, 2), b, at(0, top + 0.06, -0.08));
  } else if (id === 'mohawk') {
    add(capGeo(T, 1.15, 0.55), C('#2a2140'));
    for (let i = 0; i < 6; i++) { const ang = -0.75 + i * 0.3; add(new T.ConeGeometry(0.05, 0.2, 5), i % 2 ? b : a, at(0, HEADC + Math.cos(ang) * 0.33 + 0.04, Math.sin(ang) * 0.32 - 0.02, ang)); }
  } else if (id === 'crown') {
    add(capGeo(T, 1.14, 0.55), C('#3a6fd8')); add(new T.CylinderGeometry(0.2, 0.22, 0.1, 18, 1, true), a, at(0, top - 0.04, -0.03));
    for (let i = 0; i < 6; i++) { const ang = i / 6 * Math.PI * 2; add(new T.ConeGeometry(0.045, 0.14, 4), a, at(Math.sin(ang) * 0.2, top + 0.07, Math.cos(ang) * 0.2 - 0.03)); add(new T.OctahedronGeometry(0.03, 0), b, at(Math.sin(ang) * 0.215, top - 0.04, Math.cos(ang) * 0.215 - 0.03)); }
  }
  // merge
  let count = 0; for (const p of parts) count += p.attributes.position.count;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3); let o = 0;
  for (const p of parts) { if (!p.attributes.normal) p.computeVertexNormals(); pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); col.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; p.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
  const mesh = new T.Mesh(g, mat); mesh.castShadow = true;
  return mesh;
}

/** Skateboard: kicked deck with grip and painted underside, trucks and wheels; one mesh. */
function boardMesh(deckId, mat) {
  const T = window.THREE, it = ITEMS.decks.find((d) => d.id === deckId) || ITEMS.decks[0], a = C(it.col), b = C(it.col2);
  const g = new T.BoxGeometry(0.42, 0.05, 1.36, 2, 1, 24), P = g.attributes.position, col = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), az = Math.abs(z);
    const kick = az > 0.5 ? (az - 0.5) * (az - 0.5) * 1.6 : 0; P.setY(i, y + kick);
    const w = az > 0.56 ? Math.sqrt(Math.max(0, 1 - ((az - 0.56) / 0.12) ** 2)) : 1; P.setX(i, x * Math.max(0.45, w));
    let c = y > 0 ? C('#26303d') : (Math.sin(z * (deckId === 'candy' ? 22 : 9) + x * 6) > 0 ? a : b);
    if (y > 0 && Math.abs(x) > 0.19) c = a;
    if (deckId === 'paw' && y < 0 && Math.hypot(Math.abs(x) - 0.08, (z * 4 % 1) - 0.5) < 0.12) c = b;
    if (deckId === 'star' && y < 0 && Math.sin(z * 30) * Math.sin(x * 40) > 0.6) c = C('#ffffff');
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals(); g.translate(0, 0.17, 0);
  const parts = [g.toNonIndexed()]; g.dispose();
  const colorize = (geo, c, m) => { geo.applyMatrix4(m); const n = geo.index ? geo.toNonIndexed() : geo; const cc = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < cc.length; i += 3) { cc[i] = c.r; cc[i + 1] = c.g; cc[i + 2] = c.b; } n.setAttribute('color', new T.BufferAttribute(cc, 3)); n.deleteAttribute('uv'); parts.push(n); };
  const at = (x, y, z, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, 0, rz)), new T.Vector3(1, 1, 1));
  for (const z of [-0.42, 0.42]) {
    colorize(new T.BoxGeometry(0.36, 0.05, 0.1), C('#b8c6d4'), at(0, 0.11, z));
    for (const x of [-0.19, 0.19]) colorize(new T.CylinderGeometry(0.065, 0.065, 0.07, 12), deckId === 'neon' ? C('#ff4fd8') : C('#ffd23f'), at(x, 0.065, z, Math.PI / 2));
  }
  let count = 0; for (const p of parts) count += p.attributes.position.count;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), cl = new Float32Array(count * 3); let o = 0;
  for (const p of parts) { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); cl.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; p.dispose(); }
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('color', new T.BufferAttribute(cl, 3));
  const mesh = new T.Mesh(out, mat); mesh.castShadow = true;
  return mesh;
}

const TWO_PI = Math.PI * 2;

export class Skater {
  constructor(scene, equipped) {
    const T = window.THREE;
    this.scene = scene; this.mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
    this.root = new T.Group(); this.tilt = new T.Group(); this.tilt.position.y = 0.9; this.inner = new T.Group(); this.inner.position.y = -0.9;
    this.root.add(this.tilt); this.tilt.add(this.inner);
    this.boardPivot = new T.Group(); this.boardPivot.position.y = 0.14; this.inner.add(this.boardPivot);
    this.wrap = new T.Group(); this.wrap.position.y = 0.17; this.wrap.rotation.y = 1.0; this.inner.add(this.wrap);
    scene.add(this.root);
    this.t = 0; this.squash = 0; this.cheerT = 0; this.lean = 0; this.boardSpin = 0; this.look = -1;
    this.setGear(equipped);
  }

  /** Rebuilds the body (jacket), hat and board for the equipped gear. */
  setGear(eq) {
    const jacket = ITEMS.jackets.find((j) => j.id === eq.jacket) || ITEMS.jackets[0];
    const g = this.gear;
    if (g && g.jacket === eq.jacket && g.hat === eq.hat && g.deck === eq.deck) return; // a rebuild costs ~0.3 s on a slow phone
    if (g && g.jacket === eq.jacket) { this.setTrim(eq); return; }
    if (this.c) { this.wrap.remove(this.c.group); this.c.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const m of this.c.mats || []) m.dispose && m.dispose(); }
    this.c = buildChibi({ mouth: 'cat', hair: { style: 'none', color: '#5a3424' }, top: { color: jacket.col, sleeve: 0.9 }, bottom: { color: '#24365e', length: 0.9 },
      shoes: '#f4fbff', mitts: '#ff7a6b', coat: { color: jacket.col, trim: jacket.col2 }, eyes: { color: '#3a6fd8', size: 1.05 } });
    this.c.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.wrap.add(this.c.group);
    this.setTrim(eq);
  }

  /** Swaps only the hat and the board (cheap). */
  setTrim(eq) {
    if (this.hat) { this.hat.parent && this.hat.parent.remove(this.hat); this.hat.geometry.dispose(); }
    this.hat = hatMesh(eq.hat, this.mat); this.c.bones.head.add(this.hat);
    if (this.board) { this.boardPivot.remove(this.board); this.board.geometry.dispose(); }
    this.board = boardMesh(eq.deck, this.mat); this.board.position.y = -0.14; this.boardPivot.add(this.board);
    this.gear = { ...eq };
  }

  cheer() { this.cheerT = 1.2; }
  landSquash(k) { this.squash = Math.min(1, k); }

  /**
   * Places and poses the skater from the physics state. view = { turn (yaw rate), pushing, frenzy }.
   */
  update(sk, dt, view) {
    this.t += dt; P.t = this.t;
    const T = window.THREE, r = this.root;
    r.position.set(sk.x, sk.y, sk.z);
    // visual yaw follows physics; in grind the body faces along the rail
    r.rotation.y = sk.yaw;
    this.lean += ((sk.mode === 'GROUND' ? -view.turn * 0.12 : 0) - this.lean) * Math.min(1, dt * 8);
    let pitch = 0, roll = this.lean, boardRx = 0, boardRy = 0, boardRz = 0;
    P.crouch = 0.3; P.arms = 0.3; P.tuck = 0; P.grab = 0; P.push = 0; P.side = this.lean * 3;
    P.cheer = Math.max(0, Math.min(1, this.cheerT)); this.cheerT = Math.max(0, this.cheerT - dt);
    if (sk.mode === 'GROUND') { P.push = view.pushing ? 1 : 0; P.crouch = 0.25 + this.squash * 0.6; }
    if (sk.mode === 'MANUAL') { pitch = 0.28; boardRx = 0; P.arms = 1; P.crouch = 0.2; }
    if (sk.mode === 'GRIND') { boardRy = Math.PI / 2 * 0.85; P.arms = 1.2; P.crouch = 0.55; roll += Math.sin(this.t * 7) * 0.05; }
    if (sk.mode === 'AIR') {
      P.tuck = Math.min(1, sk.airTime * 4); P.arms = 0.8; P.grab = sk.grabbing ? 1 : 0;
      const tr = sk.trick, f = tr ? Math.min(1, tr.t / tr.dur) : 0, e = f * f * (3 - 2 * f);
      if (tr) {
        if (tr.id === 'kickflip') boardRz = e * TWO_PI;
        else if (tr.id === 'heelflip') boardRz = -e * TWO_PI;
        else if (tr.id === 'shuvit') boardRy = e * TWO_PI;
        else if (tr.id === 'impossible') boardRx = e * TWO_PI;
        else if (tr.id.endsWith('backflip')) pitch = -e * TWO_PI;
        else if (tr.id === 'aurora') r.rotation.y = sk.yaw + e * TWO_PI * 2;
      }
    }
    if (sk.mode === 'BAIL') { const k = 1 - Math.max(0, sk.bailT) / 0.45; roll = Math.sin(k * Math.PI) * 1.1; P.crouch = 1; P.tuck = 0.4; }
    this.tilt.rotation.set(pitch, 0, roll);
    this.boardPivot.rotation.set(boardRx, boardRy, boardRz);
    this.squash = Math.max(0, this.squash - dt * 4);
    const sq = 1 - this.squash * 0.12; this.inner.scale.set(1 + this.squash * 0.06, sq, 1 + this.squash * 0.06);
    // look toward travel; during idle glance around
    const idle = sk.mode === 'GROUND' && sk.speed < 0.5;
    this.look = idle ? -0.6 + Math.sin(this.t * 0.7) * 0.5 : -1;
    animateChibi(this.c, this.t, dt, { look: this.look, pose: 'skate', poseW: 1 });
    // cat ears twitch on the helmet
    if (this.hat && this.gear.hat === 'cat') this.hat.rotation.z = Math.sin(this.t * 13) * 0.04 * (Math.sin(this.t * 0.9) > 0.7 ? 1 : 0);
    void T;
  }

  dispose() {
    this.scene.remove(this.root);
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    this.mat.dispose();
  }
}
