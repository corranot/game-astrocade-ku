// Animated midway booths: Cotton Candy (spinning bowl puffing pink floss), Popcorn Kettle (glass dome of bouncing
// kernels) and Balloons (bobbing glossy cluster). Each booth: wood counter with warm under-glow, turned posts,
// scalloped striped awning, icon sign. Midway Stalls upgrades add flags, a golden crest and an ice cream cart (Lv3).

import { Builder, M, sweep, roundBox, lathe } from './staticMerge.js';
import { textCanvas } from './proceduralPBR.js';

export const STALLS = [
  { id: 'popcorn', x: 8.8, z: -0.4, yaw: -Math.PI / 2 },
  { id: 'candy', x: -11, z: 11, yaw: Math.PI / 2 },
  { id: 'balloon', x: -11, z: 7.6, yaw: Math.PI / 2 },
];

function signTexture(kind) {
  return textCanvas(128, 64, (g, w, h) => {
    g.fillStyle = '#7a1f3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffc84a'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
    g.translate(w / 2, h / 2);
    if (kind === 'popcorn') { g.fillStyle = '#ff4a5a'; g.fillRect(-14, -6, 28, 26); g.fillStyle = '#fff'; g.fillRect(-6, -6, 6, 26); g.fillStyle = '#ffe9a0'; for (const [x, y] of [[-10, -10], [0, -14], [10, -10], [-5, -18], [6, -19]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } }
    if (kind === 'candy') { g.fillStyle = '#ffb3d9'; for (const [x, y, r] of [[0, -8, 15], [-11, -2, 10], [11, -2, 10]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#f6efe2'; g.fillRect(-2, 6, 4, 18); }
    if (kind === 'balloon') { for (const [x, c] of [[-14, '#ff5a5f'], [0, '#18c2b4'], [14, '#ffb400']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, -6, 9, 12, 0, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 6); g.lineTo(0, 24); g.stroke(); } }
  }).tex;
}

export class Stalls {
  constructor(scene, mats) {
    const T = THREE; this.mats = mats; this.group = new T.Group(); scene.add(this.group);
    this.on = 0; this.level = 0; this.t = 0;
    // upgrade extras share two groups (first stall at Lv1, the rest at Lv2), so each level shows one batch, not one per stall
    const b = new Builder(), exs = [new Builder(), new Builder()]; this.extras = [];
    this.kernels = null; this.balloons = null; this.candy = null;
    const glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: 0x444444 }); this.glowMat = glowMat;
    for (const s of STALLS) {
      const base = new T.Matrix4().makeRotationY(s.yaw).setPosition(s.x, 0, s.z);
      const at = (x, y, z, rx = 0, ry = 0, rz = 0, sc = 1) => base.clone().multiply(M(x, y, z, rx, ry, rz, sc));
      b.add('wood', roundBox(2.4, 1.0, 1.0, 0.06), at(0, 0.5, 0.2), 0xffffff);
      b.add('gloss', roundBox(2.6, 0.1, 1.15, 0.04), at(0, 1.05, 0.2), 0xf6efe2);
      b.add('wood', roundBox(2.4, 2.4, 0.12, 0.04), at(0, 1.2, -0.9), 0xe8d8c0);
      b.add('glow', roundBox(2.2, 0.06, 0.06, 0.02), at(0, 0.98, 0.78), 0xffc870);
      for (const x of [-1.15, 1.15]) for (const z of [-0.85, 0.65]) b.add('metal', lathe([[0.07, 0], [0.07, 2.5], [0.1, 2.56], [0.05, 2.62]], 8), at(x, 0, z), 0xf6efe2);
      // awning: tilted striped canvas + scallops
      const aw = new T.PlaneGeometry(2.8, 1.9, 1, 1); const ap = aw.attributes.position, au = aw.attributes.uv; for (let i = 0; i < ap.count; i++) au.setXY(i, (ap.getX(i) + 1.4) / 2.8, (ap.getY(i) + 0.95) / 1.9 * 0.3);
      b.add('stripe', aw, at(0, 2.72, 0.0, -Math.PI / 2 + 0.28, 0, 0), 0xffffff);
      for (let i = 0; i < 7; i++) b.add('stripe', new T.CircleGeometry(0.2, 10, Math.PI, Math.PI), at(-1.2 + i * 0.4, 2.47, 0.92), 0xffffff);
      b.add('metal', roundBox(1.3, 0.62, 0.08, 0.04), at(0, 3.25, -0.6), 0xd8b25a);
      const sign = new T.Mesh(new T.PlaneGeometry(1.2, 0.56), new T.MeshBasicMaterial({ map: signTexture(s.id), toneMapped: false, color: 0x8a8a8a }));
      sign.applyMatrix4(at(0, 3.25, -0.55)); this.group.add(sign); (this.signs = this.signs || []).push(sign);
      // upgrade extras: bunting flags + a golden crest
      const ex = exs[Math.min(STALLS.indexOf(s), 1)];
      for (let i = 0; i < 5; i++) ex.add('flag', new T.ConeGeometry(0.12, 0.3, 3), at(-1.0 + i * 0.5, 2.38, 0.98, Math.PI, 0, 0), [0xff5a5f, 0xffb400, 0x18c2b4, 0xff7ac6, 0x8b5cf6][i]);
      ex.add('gold', lathe([[0, 0], [0.25, 0.05], [0.15, 0.3], [0.22, 0.4], [0, 0.6]], 10), at(0, 3.56, -0.6), 0xffc84a);
      if (s.id === 'candy') {
        b.add('metal', lathe([[0.0, 0], [0.42, 0.02], [0.5, 0.25], [0.46, 0.3]], 18), at(0, 1.1, 0.25), 0xe0e6ea);
        const puff = new Builder(); for (const [x, y, z, r] of [[0, 0.42, 0, 0.32], [0.22, 0.36, 0.1, 0.22], [-0.2, 0.38, -0.08, 0.24], [0.05, 0.58, -0.05, 0.2]]) puff.add('p', new T.SphereGeometry(r, 12, 9), M(x, y, z), 0xffb3d9);
        this.candy = puff.finish({ p: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: 0x552233, emissiveIntensity: 0.4 }) }, { dynamic: true });
        this.candy.applyMatrix4(at(0, 1.1, 0.25)); this.candyBase = this.candy.position.clone(); this.group.add(this.candy);
      }
      if (s.id === 'popcorn') {
        b.add('gloss', roundBox(0.9, 0.55, 0.7, 0.06), at(0, 1.38, 0.15), 0xd81b3c);
        b.add('metal', lathe([[0.36, 0], [0.38, 0.05], [0.36, 0.1]], 14), at(0, 1.66, 0.15), 0xd8b25a);
        const dome = new T.Mesh(lathe([[0.36, 0], [0.38, 0.35], [0.3, 0.62], [0.0, 0.7]], 16), mats.glass); dome.applyMatrix4(at(0, 1.72, 0.15)); this.group.add(dome);
        const kg = new T.SphereGeometry(0.045, 6, 5);
        this.kernels = new T.InstancedMesh(kg, new T.MeshStandardMaterial({ color: 0xfff1c0, roughness: 0.8, emissive: 0x332200 }), 26); this.kernelBase = at(0, 1.76, 0.15); this.group.add(this.kernels);
        // Lv3 ice cream cart beside the booth: 4 spoked wheels resting cleanly on deck top (y=0.07 + r=0.245 -> 0.315) & proper parasol
        const ic = new Builder();
        ic.add('cart', roundBox(1.1, 0.78, 0.7, 0.1), at(1.9, 0.78, 0.6), 0xffe1ec); ic.add('cart', roundBox(1.2, 0.08, 0.8, 0.03), at(1.9, 1.2, 0.6), 0xffffff);
        for (const x of [1.5, 2.3]) {
          ic.add('metal', new T.CylinderGeometry(0.025, 0.025, 0.82, 6), at(x, 0.315, 0.6, Math.PI / 2, 0, 0), 0x4a4248);
          for (const z of [0.22, 0.98]) {
            ic.add('metal', new T.TorusGeometry(0.2, 0.045, 6, 14), at(x, 0.315, z), 0x444444);
            ic.add('metal', new T.CylinderGeometry(0.055, 0.055, 0.045, 8), at(x, 0.315, z, Math.PI / 2, 0, 0), 0xd8b25a);
            for (let k = 0; k < 2; k++) ic.add('metal', new T.BoxGeometry(0.36, 0.022, 0.022), at(x, 0.315, z, 0, 0, k * Math.PI / 2), 0xd8b25a);
          }
        }
        ic.add('metal', new T.CylinderGeometry(0.03, 0.03, 0.92, 6), at(1.9, 1.66, 0.6), 0xe0e0e0);
        ic.add('cart', lathe([[0.64, 0], [0.56, 0.12], [0.34, 0.24], [0, 0.32]], 14), at(1.9, 2.04, 0.6), 0x18c2b4);
        ic.add('metal', new T.SphereGeometry(0.05, 8, 6), at(1.9, 2.38, 0.6), 0xd8b25a);
        for (const [x, c] of [[1.65, 0xff7ac6], [1.9, 0xfff1c0], [2.15, 0x8b5a3a]]) ic.add('cart', new T.SphereGeometry(0.11, 10, 8), at(x, 1.32, 0.6), c);
        this.iceCart = ic.finish({ cart: mats.gloss, metal: mats.metal }); this.iceCart.visible = false; this.group.add(this.iceCart);
      }
      if (s.id === 'balloon') {
        // brass anchor weight sitting squarely on the counter top; balloons float cleanly under the striped awning
        b.add('metal', lathe([[0.22, 0], [0.18, 0.1], [0.07, 0.18], [0, 0.2]], 12), at(0, 1.1, 0.25), 0xd8b25a);
        const bg = new T.SphereGeometry(1, 14, 10); bg.scale(0.21, 0.26, 0.21);
        this.balloons = new T.InstancedMesh(bg, new T.MeshStandardMaterial({ roughness: 0.18, metalness: 0.05, envMap: mats.gloss.envMap, envMapIntensity: 1.0 }), 9);
        const cols = [0xff5a5f, 0xffb400, 0x18c2b4, 0xff7ac6, 0x8b5cf6, 0x34d399, 0xff5a5f, 0xffb400, 0x18c2b4];
        for (let i = 0; i < 9; i++) this.balloons.setColorAt(i, new T.Color(cols[i]));
        this.balloonBase = at(0, 1.26, 0.25); this.group.add(this.balloons);
        const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(9 * 6), 3));
        this.strings = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xf6efe2, transparent: true, opacity: 0.7 })); this.strings.frustumCulled = false; this.group.add(this.strings);
      }
    }
    for (const ex of exs) { const exg = ex.finish({ flag: mats.gloss, gold: mats.metal }); exg.visible = false; this.group.add(exg); this.extras.push(exg); }
    this.group.add(b.finish({ wood: mats.wood, gloss: mats.gloss, metal: mats.metal, stripe: mats.stripe, glow: glowMat }, { noCast: ['glow'], merge: true }));
    this._o = new THREE.Object3D(); this._v = new THREE.Vector3(); this.update(0, 0);
  }

  setLevel(lv) { this.level = lv; this.extras.forEach((e, i) => { e.visible = lv >= 1 + Math.min(i, 1); }); if (this.iceCart) this.iceCart.visible = lv >= 3; }
  setPower(level) { this.on = level; this.glowMat.color.setScalar(0.25 + 0.95 * level); for (const s of this.signs) s.material.color.setScalar(0.5 + 0.5 * level); }

  update(dt, t) {
    this.t = t; const on = this.on, o = this._o;
    if (this.candy) { this.candy.rotation.y = t * 2.2 * on; const sc = 1 + Math.sin(t * 3) * 0.05 * on; this.candy.scale.set(sc * (0.6 + 0.4 * on), sc * (0.6 + 0.4 * on), sc * (0.6 + 0.4 * on)); }
    if (this.kernels && (on > 0.001 || !this._kInit)) { // unpowered stall: the kernels lie still, one upload then none
      this._kInit = true;
      for (let i = 0; i < 26; i++) {
        const ph = (t * (1.4 + (i % 5) * 0.23) + i * 0.37) % 1, hop = on * Math.sin(ph * Math.PI) * (0.18 + (i % 3) * 0.06);
        const a = i * 2.39, r = 0.08 + (i % 4) * 0.06;
        o.position.set(Math.cos(a) * r, 0.02 + (i % 2) * 0.05 + hop, Math.sin(a) * r); o.rotation.set(t * 3 * on + i, i, 0); o.updateMatrix();
        o.matrix.premultiply(this.kernelBase); this.kernels.setMatrixAt(i, o.matrix);
      }
      this.kernels.instanceMatrix.needsUpdate = true;
    }
    if (this.balloons) {
      const s = this.strings.geometry.attributes.position.array, v = this._v;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, r = 0.16 + (i % 3) * 0.11, y = 0.42 + (i % 3) * 0.18 + Math.sin(t * 1.6 + i) * 0.04;
        o.position.set(Math.cos(a) * r + Math.sin(t * 0.9 + i) * 0.035, y, Math.sin(a) * r); o.rotation.set(Math.sin(t + i) * 0.12, 0, Math.cos(t * 1.2 + i) * 0.12); o.updateMatrix();
        o.matrix.premultiply(this.balloonBase); this.balloons.setMatrixAt(i, o.matrix);
        v.set(0, -0.25, 0).applyMatrix4(o.matrix); s[i * 6] = v.x; s[i * 6 + 1] = v.y; s[i * 6 + 2] = v.z;
        v.set(0, 0, 0).applyMatrix4(this.balloonBase); s[i * 6 + 3] = v.x; s[i * 6 + 4] = v.y; s[i * 6 + 5] = v.z;
      }
      this.balloons.instanceMatrix.needsUpdate = true; this.strings.geometry.attributes.position.needsUpdate = true;
    }
  }
}
