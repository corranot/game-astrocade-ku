// 8-Horse Golden Carousel: chamfered stone stage (its top is a washable surface in world.js), mirrored octagonal
// column, 16-facet scalloped canopy (paintable), spinning crown finial, brass poles and 8 sculpted multi-part horses
// (3 instanced meshes) galloping in staggered sine waves. Two horses lie tilted off their poles until welded.

import { Builder, M, sweep, roundBox, lathe, mergeGeos, kitMaterial } from './staticMerge.js';
import { DirtGrid } from './dirtGrid.js';
import { DirtSurface } from './dirtSurface.js';

export const CAROUSEL = { x: 1, z: -2.5, r: 3.2, stage: 4.6, top: 0.42 };
export const BROKEN_HORSES = [0, 7];

function horseParts() {
  const T = THREE, b = new Builder();
  // body, chest and rump (local: forward -z, saddle at y 0)
  b.add('body', new T.SphereGeometry(1, 9, 7), M(0, 0, 0, 0, 0, 0, [0.3, 0.33, 0.66]), 0xffffff);
  b.add('body', new T.SphereGeometry(1, 8, 6), M(0, 0.06, -0.42, 0, 0, 0, [0.28, 0.32, 0.34]), 0xffffff);
  b.add('body', new T.SphereGeometry(1, 8, 6), M(0, 0.04, 0.42, 0, 0, 0, [0.29, 0.31, 0.32]), 0xffffff);
  b.add('body', new T.CylinderGeometry(0.13, 0.19, 0.62, 7), M(0, 0.42, -0.7, -0.75, 0, 0), 0xffffff);
  b.add('body', new T.SphereGeometry(1, 8, 6), M(0, 0.78, -0.9, -0.5, 0, 0, [0.14, 0.15, 0.3]), 0xffffff);
  b.add('body', new T.SphereGeometry(1, 7, 5), M(0, 0.66, -1.12, -0.5, 0, 0, [0.11, 0.1, 0.13]), 0xffffff);
  for (const x of [-0.07, 0.07]) b.add('body', new T.ConeGeometry(0.04, 0.14, 6), M(x, 0.97, -0.84, -0.3, 0, 0), 0xffffff);
  // legs in a gallop pose: fronts tucked, hinds reaching back (upper + lower segments)
  const leg = (x, z, a1, a2) => {
    const top = [x, -0.12, z], k = [x, -0.12 - Math.cos(a1) * 0.34, z + Math.sin(a1) * 0.34], f = [k[0], k[1] - Math.cos(a2) * 0.34, k[2] + Math.sin(a2) * 0.34];
    b.add('body', sweep([top, k], 0.07, 6), null, 0xffffff); b.add('body', sweep([k, f], 0.055, 6), null, 0xffffff);
    b.add('gold', new T.CylinderGeometry(0.06, 0.07, 0.07, 8), M(f[0], f[1] - 0.02, f[2]), 0xffffff);
  };
  leg(-0.13, -0.38, -1.1, 0.6); leg(0.13, -0.36, -0.7, 1.4); leg(-0.13, 0.4, 0.5, -0.2); leg(0.13, 0.42, 0.9, 0.2);
  // mane along the neck and a flowing tail
  for (let i = 0; i < 6; i++) b.add('gold', new T.SphereGeometry(1, 8, 6), M(0, 0.32 + i * 0.1, -0.52 - i * 0.07, -0.6, 0, 0, [0.05, 0.11, 0.08]), 0xffffff);
  b.add('gold', sweep([[0, 0.1, 0.62], [0, 0.05, 0.8], [0, -0.2, 0.92], [0, -0.45, 0.88]], (i) => 0.08 - i * 0.015, 6), null, 0xffffff);
  // saddle, blanket and bridle
  b.add('saddle', roundBox(0.5, 0.1, 0.46, 0.05), M(0, 0.33, 0.02), 0xffffff);
  b.add('saddle', roundBox(0.68, 0.04, 0.56, 0.02), M(0, 0.27, 0.02), 0xffffff);
  b.add('gold', new T.TorusGeometry(0.15, 0.015, 5, 14), M(0, 0.74, -0.96, 0, Math.PI / 2, 0), 0xffffff);
  const saddle = b.geometry('saddle'); b.kit(['body', 'gold'], ['body']); // pastel body + brass pole: one draw
  return { body: b.geometry('kit'), saddle };
}

export class Carousel {
  constructor(scene, mats, tex) {
    const T = THREE, C = CAROUSEL; this.mats = mats;
    this.group = new T.Group(); this.group.position.set(C.x, 0, C.z); scene.add(this.group);
    this.rot = 0; this.speed = 0; this.targetSpeed = 0; this.lift = 0; this.t = 0;
    this.broken = new Set(BROKEN_HORSES); this.fall = new Float32Array(8); this.fixAnim = new Float32Array(8);
    for (const i of BROKEN_HORSES) this.fall[i] = 1;
    // stage skirt + steps (static)
    const s = new Builder();
    s.add('stone', lathe([[C.stage + 0.2, 0], [C.stage + 0.2, 0.08], [C.stage + 0.05, 0.12], [C.stage + 0.05, 0.34], [C.stage + 0.16, 0.38], [C.stage + 0.12, 0.43], [C.stage - 0.02, 0.43]], 48), null, 0xf1e4c8);
    s.add('gold', new T.TorusGeometry(C.stage + 0.06, 0.04, 6, 64), M(0, 0.25, 0, Math.PI / 2, 0, 0), 0xffc84a);
    this.group.add(s.finish({ stone: mats.stone, gold: mats.metal }, { merge: true }));
    // rotating crown: column, canopy, poles, horses
    this.spin = new T.Group(); this.group.add(this.spin);
    const r = new Builder();
    r.add('gold', new T.CylinderGeometry(0.72, 0.8, 4.9, 8), M(0, C.top + 2.45, 0), 0xdfe8f0);
    for (const y of [0.6, 2.4, 4.6]) r.add('gold', new T.CylinderGeometry(0.86, 0.86, 0.16, 16), M(0, C.top + y, 0), 0xffc84a);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; r.add('gold', new T.CylinderGeometry(0.035, 0.035, 5.1, 8), M(Math.sin(a) * C.r, C.top + 2.55, Math.cos(a) * C.r), 0xffd86a); }
    r.add('gold', new T.TorusGeometry(C.stage - 0.2, 0.08, 6, 48), M(0, 5.35, 0, Math.PI / 2, 0, 0), 0xffc84a);
    r.add('gold', lathe([[0.0, 0], [0.32, 0.05], [0.22, 0.3], [0.3, 0.42], [0.08, 0.7], [0.14, 0.82], [0.0, 1.05]], 12), M(0, 7.0, 0), 0xffc84a);
    this.spin.add(r.finish({ mirror: mats.metal, gold: mats.metal }, { dynamic: true }));
    // canopy: 16-facet cone + scalloped valance, one paintable mesh with uv = (angle * radius, slant)
    const cone = new T.ConeGeometry(C.stage + 0.1, 1.7, 16, 3, true); cone.translate(0, 6.2, 0);
    const val = []; for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * Math.PI * 2; const g = new T.CircleGeometry(0.62, 10, Math.PI, Math.PI); g.applyMatrix4(M(Math.sin(a) * (C.stage + 0.02), 5.36, Math.cos(a) * (C.stage + 0.02), 0, a, 0)); val.push(g); }
    const cg = [cone, ...val].map((g) => { const ng = g.index ? g.toNonIndexed() : g; ng.setAttribute('color', new T.BufferAttribute(new Float32Array(ng.attributes.position.count * 3).fill(1), 3)); return ng; });
    for (const g of cg) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { let a = Math.atan2(p.getX(i), p.getZ(i)); if (a < 0) a += Math.PI * 2; uv.setXY(i, (a / (Math.PI * 2)) * 16, (7.05 - p.getY(i)) / 1.8); } }
    this.canopyGrid = new DirtGrid({ w: 64, h: 8 });
    this.paint = new DirtSurface(this.canopyGrid, { mode: 'paint', map: tex.stripe, grime: tex.grime, grimeRepeat: 4, rough: 0.6, uvScaleX: 16, uvScaleY: 1, paintColor: '#ff5a5f', dirtTint: '#8a7a6a' });
    const cgeo = mergeGeos(cg);
    this.canopy = new T.Mesh(cgeo); this.paint.attach(this.canopy); this.canopy.castShadow = true; this.canopy.name = 'carousel-canopy';
    this.spin.add(this.canopy);
    // underside: the same shell seen from below, lit warm by its own bulbs (the sun never reaches it, so it read black)
    this.under = new T.Mesh(cgeo, new T.MeshStandardMaterial({ map: tex.stripe, color: 0xffd2a0, emissive: 0xff9a5a, emissiveMap: tex.stripe, emissiveIntensity: 0.55, roughness: 0.7, side: T.BackSide }));
    this.under.name = 'carousel-underside'; this.spin.add(this.under);
    // horses
    const hp = horseParts();
    this.horses = [new T.InstancedMesh(hp.body, kitMaterial(mats.gloss), 8), new T.InstancedMesh(hp.saddle, mats.gloss, 8)];
    const bodyCols = [0xfff6ea, 0xffe1ec, 0xe6f4ff, 0xfff1c8, 0xf4e8ff, 0xe8fff0, 0xfff6ea, 0xffe8d6], sad = [0xd81b3c, 0x18c2b4, 0x8b5cf6, 0xff7a3a];
    for (let i = 0; i < 8; i++) { this.horses[0].setColorAt(i, new T.Color(bodyCols[i])); this.horses[1].setColorAt(i, new T.Color(sad[i % 4])); }
    // one fixed sphere around the whole horse ring, so the ride is culled when the camera looks away (it was drawn every frame)
    const ring = new T.Sphere(new T.Vector3(0, C.top + 1.35, 0), C.r + 1.8);
    for (const im of this.horses) { im.castShadow = false; im.boundingSphere = ring; im.instanceMatrix.setUsage(T.DynamicDrawUsage); this.group.add(im); }
    this._o = new T.Object3D();
    this.update(0, 0);
  }

  /** World position of horse i's saddle (aim target for repairs). */
  horsePos(i, out) {
    const a = this.rot + (i / 8) * Math.PI * 2, C = CAROUSEL;
    return out.set(C.x + Math.sin(a) * C.r, C.top + 1.35 + this.bob(i) - this.fall[i] * 0.55, C.z + Math.cos(a) * C.r);
  }
  bob(i) { return Math.sin(this.t * 2.2 + i * 0.78) * 0.28 * this.lift; }
  /** Canopy rim bulbs (48) in world space. */
  bulbAnchors(out, offset) {
    const C = CAROUSEL;
    for (let i = 0; i < 48; i++) { const a = this.rot + (i / 48) * Math.PI * 2, o = (offset + i) * 3; out[o] = C.x + Math.sin(a) * (C.stage + 0.12); out[o + 1] = 5.5; out[o + 2] = C.z + Math.cos(a) * (C.stage + 0.12); }
    return 48;
  }
  fix(i) { if (!this.broken.has(i)) return false; this.broken.delete(i); this.fixAnim[i] = 0.0001; return true; }
  breakAll() { for (const i of BROKEN_HORSES) { this.broken.add(i); this.fall[i] = 1; this.fixAnim[i] = 0; } }
  fixAll() { for (const i of BROKEN_HORSES) { this.broken.delete(i); this.fall[i] = 0; this.fixAnim[i] = 0; } }

  update(dt, t) {
    this.t = t; this.speed += (this.targetSpeed - this.speed) * Math.min(1, dt * 1.2);
    this.lift += ((this.targetSpeed > 0 ? 1 : 0) - this.lift) * Math.min(1, dt * 1.5);
    this.rot += this.speed * dt; this.spin.rotation.y = this.rot;
    const o = this._o, C = CAROUSEL;
    let animating = false; for (let i = 0; i < 8; i++) if (this.fixAnim[i] > 0) { animating = true; break; }
    if (!this._hInit || this.speed > 0.001 || this.lift > 0.001 || animating) {
      this._hInit = true;
      for (let i = 0; i < 8; i++) {
        if (this.fixAnim[i] > 0) { this.fixAnim[i] += dt; const k = Math.min(1, this.fixAnim[i] / 0.7); this.fall[i] = (1 - k) * (1 - Math.sin(k * Math.PI) * 0.22); if (k >= 1) { this.fixAnim[i] = 0; this.fall[i] = 0; } }
        const a = this.rot + (i / 8) * Math.PI * 2, f = this.fall[i];
        o.position.set(Math.sin(a) * C.r, C.top + 1.35 + this.bob(i) - f * 0.55, Math.cos(a) * C.r);
        o.rotation.set(Math.cos(this.t * 2.2 + i * 0.78) * 0.08 * this.lift, a - Math.PI / 2, f * 0.62, 'YXZ');
        o.updateMatrix();
        for (const im of this.horses) im.setMatrixAt(i, o.matrix);
      }
      for (const im of this.horses) im.instanceMatrix.needsUpdate = true;
    }
    this.paint.update(dt);
  }
}
