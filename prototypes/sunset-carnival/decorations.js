// The 10 sculpted carnival decorations (umbrella, bench, cypress, palm, flower arch, lamp, balloon cluster, candy
// cart, golden fountain, firework mortar). Placed decor is merged per material into one batch (rebuilt only when the
// list changes); balloons sway in the vertex shader; a translucent green/red ghost shows placement in decorate mode.

import { Builder, M, sweep, roundBox, lathe, mergeGeos, palmFrond } from './staticMerge.js';
import { DECOR_BY_ID } from './economy.js';

function build(b, t, c) {
  const T = THREE, tint = c ? new T.Color(c).getHex() : null;
  switch (t) {
    case 'umbrella': {
      b.add('metal', lathe([[0.32, 0], [0.3, 0.08], [0.12, 0.14], [0.05, 0.2]], 14), null, 0x3a3238);
      b.add('metal', new T.CylinderGeometry(0.035, 0.035, 2.3, 8), M(0, 1.15, 0), 0xe8e2d4);
      const cone = new T.ConeGeometry(1.05, 0.55, 16, 1, true); b.add('stripe', cone, M(0, 2.35, 0), tint ?? 0xff8a8a);
      for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2; b.add('stripe', new T.CircleGeometry(0.2, 8, Math.PI, Math.PI), M(Math.sin(a) * 1.02, 2.08, Math.cos(a) * 1.02, 0, a, 0), tint ?? 0xff8a8a); }
      b.add('metal', lathe([[0, 0], [0.07, 0.04], [0.03, 0.14], [0, 0.18]], 8), M(0, 2.6, 0), 0xd8b25a);
      break;
    }
    case 'bench': {
      for (let i = 0; i < 4; i++) b.add('wood', roundBox(1.5, 0.05, 0.11, 0.02, 1), M(0, 0.45, -0.18 + i * 0.12), 0xffffff);
      for (let i = 0; i < 3; i++) b.add('wood', roundBox(1.5, 0.11, 0.05, 0.02, 1), M(0, 0.62 + i * 0.14, 0.27, -0.15, 0, 0), 0xffffff);
      for (const x of [-0.62, 0.62]) b.add('metal', sweep([[x, 0, -0.22], [x, 0.43, -0.2], [x, 0.44, 0.24], [x, 0.95, 0.32], [x, 1.0, 0.25]], 0.035, 5), null, 0x2e2a30);
      for (const x of [-0.62, 0.62]) b.add('metal', sweep([[x, 0, 0.22], [x, 0.43, 0.2]], 0.035, 5), null, 0x2e2a30);
      break;
    }
    case 'cypress': {
      // terracotta planter pot + visible trunk + 4 crisp tiered Mediterranean cypress whorls
      b.add('wood', lathe([[0.32, 0], [0.38, 0.34], [0.42, 0.36], [0.42, 0.42], [0.34, 0.42], [0.34, 0.36], [0, 0.36]], 14), null, 0xb87648);
      b.add('wood', new T.CylinderGeometry(0.08, 0.1, 0.42, 8), M(0, 0.55, 0), 0x6b4a32);
      b.add('leaf', lathe([[0.0, 0.62], [0.46, 0.94], [0.34, 1.48], [0.0, 1.62]], 11), null, 0x2f6b32);
      b.add('leaf', lathe([[0.0, 1.22], [0.42, 1.56], [0.30, 2.15], [0.0, 2.3]], 11), null, 0x3b7f3a);
      b.add('leaf', lathe([[0.0, 1.88], [0.34, 2.2], [0.20, 2.82], [0.0, 2.98]], 10), null, 0x479142);
      b.add('leaf', lathe([[0.0, 2.58], [0.22, 2.85], [0.08, 3.3], [0.0, 3.55]], 9), null, 0x54a24a);
      break;
    }
    case 'palm': {
      // planter pot + gently curved tapered trunk + coconuts + 9 smooth arched V-creased palm fronds
      b.add('wood', lathe([[0.36, 0], [0.44, 0.36], [0.48, 0.38], [0.48, 0.44], [0.38, 0.44], [0.38, 0.38], [0, 0.38]], 14), null, 0xb87648);
      const pts = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([Math.sin(u * 1.1) * 0.24, 0.36 + u * 2.74, 0]); }
      b.add('wood', sweep(pts, (i) => 0.16 - (i / 8) * 0.065, 8), null, 0x8a6544);
      const top = pts[pts.length - 1];
      for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; b.add('wood', new T.SphereGeometry(0.1, 8, 6), M(top[0] + Math.cos(a) * 0.12, top[1] - 0.12, top[2] + Math.sin(a) * 0.12), 0x5c3b20); }
      const lowFrond = palmFrond(1.58, 0.32, 0.46, 0.88, 6);
      const hiFrond = palmFrond(1.24, 0.26, 0.64, 0.54, 5);
      for (let f = 0; f < 5; f++) { const a = (f / 5) * Math.PI * 2; b.add('leaf', lowFrond, M(top[0], top[1] - 0.03, top[2], 0, -a, 0), 0x3f8c38); }
      for (let f = 0; f < 4; f++) { const a = ((f + 0.5) / 4) * Math.PI * 2; b.add('leaf', hiFrond, M(top[0], top[1] + 0.03, top[2], 0, -a, 0), 0x55a846); }
      lowFrond.dispose(); hiFrond.dispose();
      break;
    }
    case 'flower_arch': {
      const arc = []; for (let i = 0; i <= 16; i++) { const u = i / 16; arc.push([-0.95 + u * 1.9, 1.9 + Math.sin(u * Math.PI) * 0.55, 0]); }
      for (const x of [-0.95, 0.95]) b.add('wood', sweep([[x, 0, 0], [x, 1.9, 0]], 0.06, 6), null, 0xf1e4c8);
      b.add('wood', sweep(arc, 0.06, 6), null, 0xf1e4c8);
      for (let i = 0; i < 26; i++) { const p = i < 16 ? arc[i % 17] : [i % 2 ? -0.95 : 0.95, 0.3 + (i - 16) * 0.17, 0]; b.add('gloss', new T.IcosahedronGeometry(0.1 + (i % 3) * 0.02, 0), M(p[0], p[1], p[2] + 0.05, i, i, 0), [0xff5a8a, 0xffd23a, 0xffffff, 0xff7a3a][i % 4]); }
      for (let i = 0; i < 20; i++) { const p = arc[(i * 3) % 17]; b.add('leaf', new T.IcosahedronGeometry(0.09, 0), M(p[0] + 0.05, p[1] - 0.05, -0.06), 0x4f9a42); }
      break;
    }
    case 'lantern_lamp': {
      b.add('metal', lathe([[0.16, 0], [0.12, 0.15], [0.05, 0.3], [0.045, 2.3], [0.08, 2.38], [0.04, 2.45]], 10), null, 0x2e2a30);
      // open 6-post lantern cage so the glowing bulb inside is clearly visible from every angle
      b.add('metal', lathe([[0.0, 0], [0.18, 0.04], [0.2, 0.08], [0.0, 0.09]], 6), M(0, 2.42, 0), 0x2e2a30);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; b.add('metal', new T.CylinderGeometry(0.015, 0.015, 0.34, 4), M(Math.cos(a) * 0.16, 2.66, Math.sin(a) * 0.16), 0x2e2a30); }
      b.add('metal', lathe([[0.0, 0], [0.22, 0.0], [0.22, 0.04], [0.12, 0.14], [0.03, 0.22], [0.0, 0.24]], 6), M(0, 2.82, 0), 0x2e2a30);
      b.add('glow', new T.SphereGeometry(0.12, 10, 8), M(0, 2.66, 0), 0xffe8b0);
      break;
    }
    case 'balloon_cluster': {
      b.add('metal', lathe([[0.2, 0], [0.18, 0.12], [0.06, 0.2]], 12), null, 0xd8b25a);
      const cols = [0xff5a5f, 0x18c2b4, 0xffb400, 0x8b5cf6, 0xff7ac6];
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3, y = 1.9 + (i % 3) * 0.28;
        b.add('balloon', new T.SphereGeometry(0.24, 14, 10), M(x, y, z, 0, 0, 0, [1, 1.18, 1]), cols[i]);
        b.add('balloon', new T.ConeGeometry(0.045, 0.07, 6), M(x, y - 0.29, z), cols[i]);
        b.add('matte', sweep([[0, 0.2, 0], [x * 0.5, y * 0.5, z * 0.5], [x, y - 0.32, z]], 0.006, 3), null, 0xeeeeee);
      }
      break;
    }
    case 'cotton_cart': {
      // wheels rest flush on ground (outer r = 0.24 + 0.04 = 0.28 -> center y = 0.28), with hubs, spokes & axles
      b.add('gloss', roundBox(1.3, 0.75, 0.75, 0.08), M(0, 0.72, 0), tint ?? 0xff7ac6);
      b.add('wood', roundBox(1.4, 0.08, 0.85, 0.03), M(0, 1.12, 0), 0xffffff);
      for (const x of [-0.45, 0.45]) {
        b.add('metal', new T.CylinderGeometry(0.025, 0.025, 0.86, 6), M(x, 0.28, 0, Math.PI / 2, 0, 0), 0x4a4248);
        for (const z of [-0.4, 0.4]) {
          b.add('metal', new T.TorusGeometry(0.24, 0.04, 6, 16), M(x, 0.28, z), 0x3a3238);
          b.add('metal', new T.CylinderGeometry(0.06, 0.06, 0.05, 8), M(x, 0.28, z, Math.PI / 2, 0, 0), 0xd8b25a);
          for (let k = 0; k < 2; k++) b.add('metal', new T.BoxGeometry(0.44, 0.025, 0.025), M(x, 0.28, z, 0, 0, k * Math.PI / 2), 0xd8b25a);
        }
      }
      for (const x of [-0.6, 0.6]) b.add('metal', new T.CylinderGeometry(0.025, 0.025, 1.0, 6), M(x, 1.64, 0), 0xd8b25a);
      b.add('stripe', new T.ConeGeometry(0.95, 0.4, 12, 1, true), M(0, 2.29, 0), 0xffffff);
      b.add('metal', lathe([[0, 0], [0.32, 0.05], [0.36, 0.22], [0.3, 0.26]], 14), M(0, 1.16, 0), 0xe0e0e0);
      for (let i = 0; i < 5; i++) b.add('gloss', new T.IcosahedronGeometry(0.16, 1), M(Math.cos(i * 1.3) * 0.12, 1.49 + i * 0.05, Math.sin(i * 1.3) * 0.12), 0xffb3d9);
      break;
    }
    case 'golden_fountain':
      b.add('metal', lathe([[1.2, 0], [1.25, 0.12], [1.18, 0.45], [1.05, 0.5], [0.95, 0.15], [0.3, 0.15], [0.25, 1.0], [0.6, 1.05], [0.62, 1.2], [0.5, 1.22], [0.15, 1.1], [0.12, 1.7], [0.25, 1.75], [0.05, 1.95]], 24), null, 0xffc84a);
      b.add('water', new T.CircleGeometry(1.0, 24), M(0, 0.4, 0, -Math.PI / 2, 0, 0), 0xffffff);
      b.add('water', new T.CircleGeometry(0.5, 16), M(0, 1.15, 0, -Math.PI / 2, 0, 0), 0xffffff);
      break;
    case 'firework_mortar':
      b.add('wood', roundBox(0.9, 0.35, 0.9, 0.05), M(0, 0.18, 0), 0xffffff);
      for (const [x, z, rx, rz, col] of [[-0.2, -0.15, 0.15, 0.1, 0xff5a5f], [0.2, -0.1, 0.1, -0.15, 0x18c2b4], [0, 0.2, -0.15, 0, 0xffb400]]) {
        b.add('gloss', new T.CylinderGeometry(0.13, 0.14, 0.8, 12), M(x, 0.7, z, rx, 0, rz), col);
        b.add('metal', new T.TorusGeometry(0.14, 0.025, 6, 14), M(x + rz * -0.3, 1.08, z + rx * 0.3, Math.PI / 2 + rx, 0, rz), 0xd8b25a);
      }
      b.add('glow', new T.SphereGeometry(0.05, 8, 6), M(0.38, 0.42, 0.38), 0xffa040);
      break;
    default: break;
  }
}

export class Decorations {
  constructor(scene, mats, tex) {
    const T = THREE; this.scene = scene; this.mats = mats; this.t = { value: 0 };
    this.balloonMat = mats.gloss.clone();
    this.balloonMat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = this.t;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec4 wp = modelMatrix * vec4(position, 1.0); float h = max(0.0, position.y - 0.4);
  transformed.x += sin(uT * 1.6 + wp.x * 1.3 + wp.z) * 0.06 * h; transformed.y += sin(uT * 2.1 + wp.z * 1.7) * 0.05 * h * 0.5; transformed.z += cos(uT * 1.3 + wp.x) * 0.05 * h; }`);
    };
    this.balloonMat.customProgramCacheKey = () => 'balloon';
    // the balloons' shadows bob with them: a depth material with the same vertex sway
    this.balloonDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    this.balloonDepth.onBeforeCompile = (sh) => {
      sh.uniforms.uT = this.t;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
{ vec4 wp = modelMatrix * vec4(position, 1.0); float h = max(0.0, position.y - 0.4);
  transformed.x += sin(uT * 1.6 + wp.x * 1.3 + wp.z) * 0.06 * h; transformed.y += sin(uT * 2.1 + wp.z * 1.7) * 0.05 * h * 0.5; transformed.z += cos(uT * 1.3 + wp.x) * 0.05 * h; }`);
    };
    this.balloonDepth.customProgramCacheKey = () => 'balloon-depth';
    this.waterMat = new T.MeshStandardMaterial({ color: 0x9fe0ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.75, envMap: tex.env, envMapIntensity: 1.3 });
    this.lampMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: 0x777777 });
    this.leafMat = mats.matte;
    this.matMap = { matte: mats.matte, metal: mats.metal, gloss: mats.gloss, wood: mats.wood, stripe: mats.stripe, glow: this.lampMat, leaf: mats.matte, balloon: this.balloonMat, water: this.waterMat };
    this.group = null; this.list = [];
    this.ghostMat = new T.MeshBasicMaterial({ color: 0x5aff8a, transparent: true, opacity: 0.45, depthWrite: false });
    this.ghostMat.userData.noUnify = true; // low tier: never pick up dark baked vertex colours
    this.ghost = new T.Mesh(new T.BufferGeometry(), this.ghostMat); this.ghost.visible = false; this.ghost.renderOrder = 4; scene.add(this.ghost);
    const rg = new T.RingGeometry(0.9, 1.0, 40); rg.rotateX(-Math.PI / 2);
    this.ghostRing = new T.Mesh(rg, new T.MeshBasicMaterial({ color: 0x5aff8a, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); this.ghostRing.material.userData.noUnify = true; this.ghostRing.visible = false; scene.add(this.ghostRing);
    this.ghostType = null; this._proto = new Map();
  }

  /** Rebuilds the merged decor batch from the save list [{t, x, z, r, c}]. */
  rebuild(list) {
    this.list = list;
    if (this.group) { this.scene.remove(this.group); this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); this.group = null; }
    if (!list.length) return;
    const b = new Builder();
    for (const d of list) {
      const parts = this._parts(d.t, d.c), m = M(d.x, 0.09, d.z, 0, d.r || 0, 0); // flush on top of deck (0.068) and stone plaza (0.09), matching the placement ghost
      for (const [key, geos] of parts) { if (!b.parts.has(key)) b.parts.set(key, []); for (const g of geos) { const c = g.clone(); c.applyMatrix4(m); b.parts.get(key).push(c); } }
    }
    this.group = b.finish(this.matMap, { noCast: ['glow', 'water'] });
    this.group.traverse((o) => { if (o.isMesh && o.material === this.balloonMat) o.customDepthMaterial = this.balloonDepth; });
    this.scene.add(this.group);
  }

  /** Built parts of type t: untinted types are built once and cached (cloned per placement), so placing or undoing one
   * piece never re-runs lathe / roundBox / sweep for the whole park. */
  _parts(t, c) {
    if (c) { const sub = new Builder(); build(sub, t, c); return sub.parts; }
    let p = this._proto.get(t);
    if (!p) { const sub = new Builder(); build(sub, t, null); p = sub.parts; this._proto.set(t, p); }
    return p;
  }
  /** Frees the batch, the piece cache, the ghost and the own materials. */
  dispose() {
    if (this.group) { this.scene.remove(this.group); this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); this.group = null; }
    for (const parts of this._proto.values()) for (const geos of parts.values()) for (const g of geos) g.dispose();
    this._proto.clear();
    this.ghost.geometry.dispose(); this.ghostRing.geometry.dispose();
    for (const m of [this.ghostMat, this.ghostRing.material, this.balloonMat, this.balloonDepth, this.waterMat, this.lampMat]) m.dispose();
  }

  /** Shows the placement ghost of type t (null hides it). */
  showGhost(t) {
    this.ghost.visible = this.ghostRing.visible = !!t;
    if (!t || t === this.ghostType) return;
    this.ghostType = t; const parts = this._parts(t, null);
    const geos = []; for (const [, list] of parts) geos.push(...list);
    this.ghost.geometry.dispose(); this.ghost.geometry = mergeGeos(geos);
    const r = DECOR_BY_ID[t].r; this.ghostRing.scale.setScalar(r);
  }
  setGhost(x, z, rot, ok) {
    this.ghost.position.set(x, 0.09, z); this.ghost.rotation.y = rot; this.ghostRing.position.set(x, 0.12, z);
    const c = ok ? 0x5aff8a : 0xff5a5a; this.ghostMat.color.setHex(c); this.ghostRing.material.color.setHex(c);
  }
  /** Placed items of a type (for mortars, fountains and carts). */
  of(t) { return this.list.filter((d) => d.t === t); }
  setPower(level) { this.lampMat.color.setScalar(0.35 + 0.9 * level); }
  update(dt, t) { this.t.value = t; this.ghostMat.opacity = 0.35 + 0.15 * Math.sin(t * 6); }
}
