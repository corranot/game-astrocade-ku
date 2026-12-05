// PROTOTYPE - NOT FOR PRODUCTION
// Living environment layer: rippling pennant bunting (one InstancedMesh + one line batch), swaying cypress and palm
// trees with marigold beds (vertex-shader sway, one mesh per material), 140 drifting motes (dust when derelict,
// iridescent bubbles when revived) and circling gulls by day. Everything here is decoration: no gameplay state.

import { Builder, M, lathe } from './staticMerge.js';

const GARLANDS = [
  [[-6, 4.3, 10], [6, 4.3, 10], 0.54], [[-6, 4.3, 4], [6, 4.3, 4], 0.54], [[-6, 4.3, 15], [-4.6, 5.1, 13.6], 0.18],
  [[4.6, 5.1, 13.6], [6, 4.3, 15], 0.18], [[-4, 4.3, -9.5], [7, 4.3, -6], 0.55], [[-15, 4.3, 1.5], [-6, 4.3, 4], 0.42],
  [[6, 4.3, 4], [10.5, 4.3, 11.5], 0.36], [[-6, 4.3, 10], [-6, 4.3, 15], 0.24], [[6, 4.3, 10], [6, 4.3, 15], 0.24],
];
const FLAG_COLS = [0xff5a5f, 0xffc23a, 0x18c2b4, 0xff7ac6, 0x8b5cf6, 0xffffff];

export class Ambient {
  constructor(scene, mats, tex) {
    const T = THREE; this.scene = scene; this.t = 0; this.revive = 0; this.night = 0;
    // --- bunting
    const flags = [], line = [];
    for (const [a, b, sag] of GARLANDS) {
      const len = Math.hypot(b[0] - a[0], b[2] - a[2], b[1] - a[1]), n = Math.max(4, Math.round(len / 0.55));
      const P = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u];
      for (let i = 0; i < 24; i++) line.push(...P(i / 24), ...P((i + 1) / 24));
      const dir = Math.atan2(b[0] - a[0], b[2] - a[2]);
      for (let i = 1; i < n; i++) flags.push({ p: P(i / n), yaw: dir, c: FLAG_COLS[flags.length % FLAG_COLS.length], ph: flags.length * 0.6 });
    }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(line, 3));
    this.strings = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x3a2a2a })); scene.add(this.strings);
    const fs = new T.Shape(); fs.moveTo(-0.2, 0); fs.lineTo(0.2, 0); fs.lineTo(0, -0.38); fs.closePath();
    const fg = new T.ShapeGeometry(fs); fg.rotateY(Math.PI / 2);
    this.flagMat = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.75, color: 0xffffff });
    this.flags = new T.InstancedMesh(fg, this.flagMat, flags.length); this.flags.frustumCulled = false; this.flags.castShadow = false;
    this.flagData = flags; this.flagBase = flags.map((f) => new T.Color(f.c));
    flags.forEach((f, i) => this.flags.setColorAt(i, this.flagBase[i]));
    scene.add(this.flags);
    // --- trees + flowerbeds outside the deck (sway in the vertex shader)
    const tb = new Builder();
    const trees = [[-19.5, 12, 'c'], [-20.5, 7, 'p'], [-19.8, 2, 'c'], [-20.6, -3, 'c'], [-19.6, -9, 'p'], [-12, 18.4, 'c'], [-8.5, 17.8, 'p'], [8.5, 17.8, 'p'],
      [12, 18.4, 'c'], [19.4, 18, 'c'], [-16, 18.6, 'p'], [16, 19.5, 'p'], [-3, -17, 'c'], [3.5, -16.5, 'p'], [-9, -16.4, 'c'], [-18.5, -14.5, 'c']];
    for (const [x, z, k] of trees) {
      const s = 0.9 + ((x * 7 + z * 3) % 3 + 3) % 3 * 0.12;
      if (k === 'c') {
        tb.add('bark', lathe([[0.16, 0], [0.12, 0.8], [0.0, 0.85]], 6), M(x, 0, z, 0, 0, 0, s), 0x6a4a32);
        tb.add('bark', lathe([[0.0, 0.5], [0.62, 1.2], [0.72, 2.2], [0.55, 3.6], [0.3, 4.6], [0.0, 5.3]], 9), M(x, 0, z, 0, 0, 0, s), 0x3f7a3a);
      } else {
        const tp = []; for (let i = 0; i <= 8; i++) tp.push([0.15 - i * 0.01, i * 0.55]);
        tb.add('bark', lathe(tp, 7), M(x, 0, z, 0, 0, 0.08, s), 0x8a6a48);
        for (let f = 0; f < 7; f++) { const a = f / 7 * Math.PI * 2; tb.add('bark', new T.ConeGeometry(0.35, 2.4, 4, 1), M(x + Math.cos(a) * 1.0 * s + 0.36, 4.45 * s, z + Math.sin(a) * 1.0 * s, Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25, [1, 1, 0.25]), 0x4f9a42); }
        for (let c = 0; c < 3; c++) tb.add('bark', new T.SphereGeometry(0.12, 6, 5), M(x + 0.36 + Math.cos(c * 2.1) * 0.15, 4.3 * s, z + Math.sin(c * 2.1) * 0.15), 0x7a5a2a);
      }
    }
    for (const [x, z] of [[-6.6, 14.6], [6.6, 14.6], [-10.5, 14.6], [10.5, 14.6]]) {
      tb.add('bark', lathe([[0.9, 0], [0.95, 0.25], [0.85, 0.3]], 14), M(x, 0, z), 0x9a7a5a);
      for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.25 + (i % 4) * 0.16; tb.add('bark', new T.IcosahedronGeometry(0.13, 0), M(x + Math.cos(a) * r, 0.36, z + Math.sin(a) * r), i % 3 ? 0xffa21a : 0xff5a2a); }
    }
    this.sway = { value: 0 };
    const swayMat = (base) => {
      const m = base.clone(); m.onBeforeCompile = (sh) => {
        sh.uniforms.uSway = this.sway;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSway;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ float h = max(0.0, position.y - 0.6); vec4 wp = modelMatrix * vec4(position, 1.0);
  transformed.x += sin(uSway * 1.1 + wp.x * 0.7 + wp.z * 0.3) * 0.022 * h * h * 0.5;
  transformed.z += sin(uSway * 1.7 + wp.z * 0.6) * 0.016 * h * h * 0.5; }`);
      }; m.customProgramCacheKey = () => 'sway'; return m;
    };
    this.barkMat = swayMat(mats.matte);
    this.trees = tb.finish({ bark: this.barkMat }); // trunks, crowns and flowerbeds: one swaying draw
    // the shadow sways with the crowns: a depth material with the same vertex sway
    const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), sway = this.sway;
    dm.onBeforeCompile = (sh) => {
      sh.uniforms.uSway = sway;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSway;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ float h = max(0.0, position.y - 0.6); vec4 wp = modelMatrix * vec4(position, 1.0);
  transformed.x += sin(uSway * 1.1 + wp.x * 0.7 + wp.z * 0.3) * 0.022 * h * h * 0.5;
  transformed.z += sin(uSway * 1.7 + wp.z * 0.6) * 0.016 * h * h * 0.5; }`);
    };
    dm.customProgramCacheKey = () => 'sway-depth';
    this.trees.traverse((o) => { if (o.isMesh) o.customDepthMaterial = dm; });
    scene.add(this.trees);
    // --- motes / bubbles
    const N = 140; this.mN = N; this.mp = new Float32Array(N * 3); this.mc = new Float32Array(N * 3); this.mv = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { this.mp[i * 3] = (Math.random() - 0.5) * 30; this.mp[i * 3 + 1] = Math.random() * 7; this.mp[i * 3 + 2] = (Math.random() - 0.5) * 28; this.mv[i * 3] = Math.random() * 6.28; }
    const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(this.mp, 3).setUsage(T.DynamicDrawUsage)); mg.setAttribute('color', new T.BufferAttribute(this.mc, 3));
    this.motes = new T.Points(mg, new T.PointsMaterial({ map: tex.glow, size: 0.16, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, opacity: 0.8 }));
    this.motes.frustumCulled = false; scene.add(this.motes);
    // --- gulls (body + two wings each)
    const gb = new Builder(); gb.add('g', lathe([[0, 0], [0.09, 0.12], [0.07, 0.42], [0, 0.55]], 6), M(0, 0, 0, Math.PI / 2, 0, 0), 0xf6f2ea);
    this.gullBody = new T.InstancedMesh(gb.geometry('g'), mats.matte, 3);
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.1, 0.62, 0.05, 0.05, 0, 0, 0.16], 3)); wg.computeVertexNormals(); // one triangle, DoubleSide shades the underside (a reversed twin on the same plane z-fought)
    this.gullWing = new T.InstancedMesh(wg, new T.MeshStandardMaterial({ color: 0xeeeae2, side: T.DoubleSide, roughness: 0.9 }), 6);
    for (const im of [this.gullBody, this.gullWing]) { im.frustumCulled = false; scene.add(im); }
    this._o = new T.Object3D(); this._m = new T.Matrix4();
    this.update(0, 0);
  }

  /** Slow phone: draw and move half the motes. */
  setLite(on) { this.liteFx = !!on; this.motes.geometry.setDrawRange(0, on ? this.mN >> 1 : this.mN); }

  /** Blend for derelict (0) -> revived (1) and night (0..1). */
  setMood(revive, night) {
    this.revive = revive; this.night = night;
    if (Math.abs(revive - (this._lastRev ?? -1)) < 1e-4 && Math.abs(night - (this._lastNight ?? -1)) < 1e-4) return; // settled: no colour upload
    this._lastRev = revive; this._lastNight = night;
    const grey = this._grey || (this._grey = new THREE.Color(0x8a8378)), tc = this._tmpCol || (this._tmpCol = new THREE.Color());
    this.flagData.forEach((f, i) => this.flags.setColorAt(i, tc.copy(grey).lerp(this.flagBase[i], 0.25 + 0.75 * revive)));
    this.flags.instanceColor.needsUpdate = true;
    this.gullBody.visible = this.gullWing.visible = night < 0.5 && revive > 0.3;
  }

  update(dt, t, camPos) {
    const T = THREE, o = this._o; this.t = t; this.sway.value = t;
    // bunting ripple (shared phase, small amplitude) - tattered and limp when derelict
    const amp = 0.08 + 0.1 * this.revive;
    this.flagData.forEach((f, i) => {
      o.position.set(f.p[0], f.p[1], f.p[2]);
      o.rotation.set(0, f.yaw, Math.sin(t * 2.4 * 2.2 + f.ph) * amp + 0.08 * Math.sin(t * 0.7 + f.ph * 0.3), 'YXZ');
      o.scale.set(1, 1 - 0.18 * (1 - this.revive) * ((i * 7) % 3 === 0 ? 1 : 0), 1); o.updateMatrix(); this.flags.setMatrixAt(i, o.matrix);
    });
    this.flags.instanceMatrix.needsUpdate = true;
    // motes: warm dust drifting (derelict) -> rising iridescent bubbles (revived) -> fireflies (night)
    const cx = camPos ? camPos.x : 0, cz = camPos ? camPos.z : 6, r = this.revive, n = this.night;
    const mN = this.liteFx ? this.mN >> 1 : this.mN; // lite effects: half the motes
    for (let i = 0; i < mN; i++) {
      const k = i * 3; this.mv[k] += dt;
      const ph = this.mv[k];
      this.mp[k] += (Math.sin(ph * 0.7 + i) * 0.25 + 0.12) * dt;
      this.mp[k + 1] += (0.05 + r * 0.45 * (i % 3 === 0 ? 1 : 0.35)) * dt;
      this.mp[k + 2] += Math.cos(ph * 0.5 + i * 1.3) * 0.2 * dt;
      if (this.mp[k + 1] > 8) this.mp[k + 1] = 0.2;
      // keep the cloud around the player
      if (this.mp[k] - cx > 15) this.mp[k] -= 30; else if (this.mp[k] - cx < -15) this.mp[k] += 30;
      if (this.mp[k + 2] - cz > 14) this.mp[k + 2] -= 28; else if (this.mp[k + 2] - cz < -14) this.mp[k + 2] += 28;
      const tw = 0.55 + 0.45 * Math.sin(ph * 3 + i);
      const bub = i % 3 === 0 ? r : 0;
      const cr = (1 - n) * (0.85 - 0.3 * bub + 0.2 * Math.sin(ph + i)) + n * 0.7, cg = (1 - n) * (0.7 + 0.25 * bub) + n * 1.0, cb = (1 - n) * (0.42 + 0.55 * bub * (0.5 + 0.5 * Math.cos(ph * 2 + i))) + n * 0.45;
      const lum = tw * (0.35 + 0.45 * r + 0.4 * n);
      this.mc[k] = cr * lum; this.mc[k + 1] = cg * lum; this.mc[k + 2] = cb * lum;
    }
    this.motes.geometry.attributes.position.needsUpdate = true; this.motes.geometry.attributes.color.needsUpdate = true;
    this.motes.material.size = 0.14 + 0.1 * r;
    // gulls circling high over the park
    if (this.gullBody.visible) {
      for (let g = 0; g < 3; g++) {
        const a = t * (0.16 + g * 0.03) + g * 2.1, R = 16 + g * 5, y = 21 + g * 3 + Math.sin(t * 0.5 + g) * 1.5;
        const x = Math.cos(a) * R - 2, z = Math.sin(a) * R - 6, yaw = -a;
        o.position.set(x, y, z); o.rotation.set(0, yaw, Math.sin(t + g) * 0.2); o.scale.setScalar(1.4); o.updateMatrix(); this.gullBody.setMatrixAt(g, o.matrix);
        const flap = Math.sin(t * 7 + g * 2) * 0.55;
        for (const s of [-1, 1]) { o.rotation.set(0, yaw, Math.sin(t + g) * 0.2 + s * flap); o.scale.set(s * 1.4, 1.4, 1.4); o.updateMatrix(); this.gullWing.setMatrixAt(g * 2 + (s > 0 ? 1 : 0), o.matrix); }
      }
      this.gullBody.instanceMatrix.needsUpdate = true; this.gullWing.instanceMatrix.needsUpdate = true;
    }
  }
}
