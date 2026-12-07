// Giant 12-cabin Sunset Ferris Wheel: riveted A-frame legs, brass starburst hub, double lattice rims and spokes (one
// paintable mesh), 12 counter-levelled cabins with pendulum sway (3 instanced meshes), boarding dock, rim bulbs, and a
// first-person scenic ride. Two cabins hang crooked until welded.

import { Builder, M, sweep, roundBox, lathe, mergeGeos, bake, kitMaterial } from './staticMerge.js';
import { DirtGrid } from './dirtGrid.js';
import { DirtSurface } from './dirtSurface.js';

export const FERRIS = { x: -13, z: -6, hub: 9.8, R: 7.2, cabins: 12 };
export const BROKEN_CABINS = [1, 11]; // cabins hanging at -60 and -120 degrees when the wheel rests at 0

export class FerrisWheel {
  constructor(scene, mats, tex) {
    const T = THREE, F = FERRIS; this.mats = mats; this.tex = tex;
    this.group = new T.Group(); this.group.position.set(F.x, 0, F.z); scene.add(this.group);
    this.angle = 0; this.speed = 0; this.targetSpeed = 0; this.t = 0;
    this.broken = new Set(BROKEN_CABINS); this.tilt = new Float32Array(F.cabins); this.rotZ = new Float32Array(F.cabins); this.fixAnim = new Float32Array(F.cabins);
    for (const i of BROKEN_CABINS) this.tilt[i] = 0.55;
    // legs, axle and dock (static)
    const b = new Builder();
    for (const zs of [-1.35, 1.35]) {
      for (const xs of [-1, 1]) b.add('metal', sweep([[xs * 4.6, 0, zs * 1.5], [xs * 0.3, F.hub, zs]], 0.2, 8), null, 0xece6dc);
      for (let k = 1; k < 5; k++) { const y = (k / 5) * F.hub, w = 4.6 * (1 - k / 5) + 0.3 * (k / 5); b.add('metal', sweep([[-w, y, zs * (1.5 - 0.5 * k / 5)], [w, y, zs * (1.5 - 0.5 * k / 5)]], 0.07, 5), null, 0xd8d0c4); }
      for (const xs of [-1, 1]) b.add('matte', roundBox(1.3, 0.3, 1.0, 0.06), M(xs * 4.6, 0.15, zs * 1.5), 0xcfc4b0);
    }
    b.add('metal', new T.CylinderGeometry(0.32, 0.32, 3.0, 16), M(0, F.hub, 0, Math.PI / 2, 0, 0), 0x9a8a7a);
    // boarding dock with railings and steps
    b.add('wood', roundBox(3.4, 0.5, 1.6, 0.05), M(0, 0.35, 2.15), 0xffffff);
    for (let k = 0; k < 3; k++) b.add('wood', roundBox(1.4, 0.18, 0.4, 0.03), M(0, 0.09 + k * 0.13, 3.15 + (2 - k) * 0.28), 0xffffff);
    for (const xs of [-1.6, 1.6]) b.add('metal', sweep([[xs, 0.6, 1.4], [xs, 1.5, 1.4], [xs, 1.5, 2.9], [xs, 0.6, 2.9]], 0.04, 5), null, 0xd8b25a);
    this.group.add(b.finish({ metal: mats.metal, matte: mats.matte, wood: mats.wood }, { merge: true }));
    // rotating wheel
    this.wheel = new T.Group(); this.wheel.position.set(0, F.hub, 0); this.group.add(this.wheel);
    const wg = [], R = F.R, Ri = R - 0.85;
    const circle = (r, z, n = 44) => { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.push([Math.cos(a) * r, Math.sin(a) * r, z]); } return p; };
    for (const z of [-0.6, 0.6]) {
      wg.push(sweep(circle(R, z), 0.11, 5, true), sweep(circle(Ri, z), 0.08, 4, true));
      for (let i = 0; i < 24; i++) { const a0 = (i / 24) * Math.PI * 2, a1 = ((i + 0.5) / 24) * Math.PI * 2; wg.push(sweep([[Math.cos(a0) * R, Math.sin(a0) * R, z], [Math.cos(a1) * Ri, Math.sin(a1) * Ri, z]], 0.04, 4)); wg.push(sweep([[Math.cos(a1) * Ri, Math.sin(a1) * Ri, z], [Math.cos(a0 + Math.PI * 2 / 24) * R, Math.sin(a0 + Math.PI * 2 / 24) * R, z]], 0.04, 4)); }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; wg.push(sweep([[Math.cos(a) * 0.5, Math.sin(a) * 0.5, z * 0.6], [Math.cos(a) * Ri, Math.sin(a) * Ri, z]], 0.07, 4)); }
    }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; wg.push(sweep([[Math.cos(a) * R, Math.sin(a) * R, -0.6], [Math.cos(a) * R, Math.sin(a) * R, 0.6]], 0.06, 5)); }
    const C = 2 * Math.PI * R;
    for (const g of wg) {
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { let a = Math.atan2(p.getY(i), p.getX(i)); if (a < 0) a += Math.PI * 2; uv.setXY(i, (a / (Math.PI * 2)) * C, Math.hypot(p.getX(i), p.getY(i)) / R); }
      g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
    }
    this.grid = new DirtGrid({ w: 128, h: 4 });
    this.paint = new DirtSurface(this.grid, { mode: 'paint', map: tex.rust, grime: tex.grime, grimeRepeat: 30, rough: 0.55, metal: 0.55, env: tex.env, uvScaleX: C, uvScaleY: 1.1, paintColor: '#ffb400' });
    this.rims = new T.Mesh(mergeGeos(wg)); this.paint.attach(this.rims); this.rims.castShadow = false; this.rims.name = 'ferris-rims';
    this.wheel.add(this.rims);
    const hub = new Builder();
    hub.add('metal', lathe([[0.0, -0.75], [0.9, -0.7], [1.0, -0.5], [0.7, -0.3], [0.75, 0.3], [1.0, 0.5], [0.9, 0.7], [0.0, 0.75]], 20), M(0, 0, 0, Math.PI / 2, 0, 0), 0xd8b25a);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; hub.add('metal', new T.ConeGeometry(0.22, 1.2, 6), M(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0.8, 0, 0, a - Math.PI / 2), 0xffc84a); }
    this.wheel.add(hub.finish({ metal: mats.metal }, { dynamic: true }));
    // cabins: hang point at the origin, body below
    const cb = new Builder();
    cb.add('body', roundBox(1.5, 0.62, 1.3, 0.2, 2), M(0, -1.89, 0), 0xffffff); // low tub: riders show head and shoulders
    cb.add('body', lathe([[0.8, 0.0], [0.78, 0.1], [0.55, 0.3], [0.0, 0.42]], 16), M(0, -1.08, 0, 0, 0, 0, [1, 1, 0.85]), 0xffffff); // bottom-to-top profile: outward normals so roof shades cleanly outside and never blocks inside view
    cb.add('frame', roundBox(1.58, 0.1, 1.38, 0.04), M(0, -1.58, 0), 0xf6efe2);
    cb.add('frame', roundBox(1.58, 0.1, 1.38, 0.04), M(0, -2.18, 0), 0xf6efe2);
    cb.add('frame', new T.CylinderGeometry(0.05, 0.05, 0.75, 6), M(0, -0.4, 0), 0xd8b25a);
    cb.add('frame', lathe([[0.0, 0], [0.12, 0.05], [0.06, 0.16], [0, 0.2]], 8), M(0, -0.68, 0), 0xffc84a); // finial on the roof apex (-1.08 + 0.42)
    for (const x of [-0.72, 0.72]) for (const z of [-0.62, 0.62]) cb.add('frame', new T.CylinderGeometry(0.035, 0.035, 0.56, 5), M(x, -1.33, z), 0xf6efe2); // corner posts hold the roof
    cb.add('glass', roundBox(1.42, 0.24, 1.22, 0.06, 1), M(0, -1.46, 0), 0xffffff); // waist-high glazing in the open band above the tub rim
    const glass = cb.geometry('glass'); cb.kit(['body', 'frame'], ['body']); // painted tub + brass frame: one draw
    this.cabinGeo = { body: cb.geometry('kit'), glass };
    const n = F.cabins;
    this.glassMat = mats.glass.clone(); this.glassMat.side = T.DoubleSide; this.glassMat.forceSinglePass = true; // seen from inside the cabin too
    this.cabins = [new T.InstancedMesh(this.cabinGeo.body, kitMaterial(mats.gloss), n), new T.InstancedMesh(this.cabinGeo.glass, this.glassMat, n)];
    const cols = [0xff5a5f, 0xffb400, 0x18c2b4, 0xff7ac6, 0x8b5cf6, 0x34d399];
    for (let i = 0; i < n; i++) this.cabins[0].setColorAt(i, new T.Color(cols[i % 6]));
    // one fixed sphere around the whole wheel, so the cabins are culled when the camera looks away
    const wheel = new T.Sphere(new T.Vector3(0, F.hub, 0), F.R + 1.8);
    for (const im of this.cabins) { im.castShadow = false; im.boundingSphere = wheel; im.instanceMatrix.setUsage(T.DynamicDrawUsage); this.group.add(im); }
    this.cabins[1].renderOrder = 2;
    this.dockPos = new T.Vector3(F.x, 0, F.z + 3.4);
    this._o = new T.Object3D(); this._h = new T.Vector3(); this.rideCabin = -1;
    this.update(0, 0);
  }

  /** World-space hinge point of cabin i (writes into out). */
  cabinHinge(i, out) {
    const a = this.angle + (i / FERRIS.cabins) * Math.PI * 2 - Math.PI / 2;
    return out.set(FERRIS.x + Math.cos(a) * FERRIS.R, FERRIS.hub + Math.sin(a) * FERRIS.R, FERRIS.z);
  }
  /** World transform of cabin i's hinge, including its live tilt and pendulum sway (writes into out). */
  cabinMatrix(i, out) {
    const a = this.angle + (i / FERRIS.cabins) * Math.PI * 2 - Math.PI / 2;
    out.makeRotationZ(this.rotZ[i]);
    return out.setPosition(FERRIS.x + Math.cos(a) * FERRIS.R, FERRIS.hub + Math.sin(a) * FERRIS.R, FERRIS.z);
  }
  /** Rim bulb anchors (72) in world space, written into a Float32Array. */
  bulbAnchors(out, offset) {
    for (let i = 0; i < 72; i++) {
      const a = this.angle + (i / 72) * Math.PI * 2, o = (offset + i) * 3;
      out[o] = FERRIS.x + Math.cos(a) * (FERRIS.R + 0.16); out[o + 1] = FERRIS.hub + Math.sin(a) * (FERRIS.R + 0.16); out[o + 2] = FERRIS.z + 0.72;
    }
    return 72;
  }
  fix(i) { if (!this.broken.has(i)) return false; this.broken.delete(i); this.fixAnim[i] = 0.0001; return true; }
  breakAll() { for (const i of BROKEN_CABINS) { this.broken.add(i); this.tilt[i] = 0.55; this.fixAnim[i] = 0; } }
  fixAll() { for (const i of BROKEN_CABINS) { this.broken.delete(i); this.tilt[i] = 0; this.fixAnim[i] = 0; } }

  /** VIP Lv5+ Golden Starburst: two counter-spinning gold glow sprites on the hub front (built on first unlock). */
  setStar(on, glowTex) {
    const T = THREE;
    if (on && !this.star && glowTex) {
      this.star = [0, 1].map((i) => { const m = new T.SpriteMaterial({ map: glowTex, color: i ? 0xffe28a : 0xffb52e, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }); const sp = new T.Sprite(m); sp.position.set(0, 0, 1.0 + i * 0.05); sp.scale.setScalar(i ? 3.2 : 4.6); sp.renderOrder = 3; this.wheel.add(sp); return sp; });
    }
    if (this.star) for (const sp of this.star) sp.visible = !!on;
  }
  /** Frees the starburst sprites (the texture is shared and stays). */
  disposeStar() { if (this.star) { for (const sp of this.star) { this.wheel.remove(sp); sp.material.dispose(); } this.star = null; } }

  update(dt, t) {
    this.t = t;
    if (this.star && this.star[0].visible) { const k = 1 + 0.12 * Math.sin(t * 2.4); this.star[0].material.rotation = t * 0.6; this.star[1].material.rotation = -t * 0.9; this.star[0].scale.setScalar(4.6 * k); this.star[1].scale.setScalar(3.2 * (2 - k)); }
    this.speed += (this.targetSpeed - this.speed) * Math.min(1, dt * 0.8);
    this.angle += this.speed * dt;
    this.wheel.rotation.z = this.angle;
    const o = this._o, h = this._h;
    for (let i = 0; i < FERRIS.cabins; i++) {
      if (this.fixAnim[i] > 0) { this.fixAnim[i] += dt; const k = Math.min(1, this.fixAnim[i] / 0.7); this.tilt[i] = 0.55 * (1 - k) - Math.sin(k * Math.PI) * 0.22 * (1 - k); if (k >= 1) { this.fixAnim[i] = 0; this.tilt[i] = 0; } }
      this.cabinHinge(i, h);
      o.position.set(h.x - FERRIS.x, h.y, h.z - FERRIS.z);
      const sway = Math.sin(t * 1.3 + i * 0.7) * 0.04 * (0.4 + Math.min(1, Math.abs(this.speed) * 5));
      this.rotZ[i] = this.tilt[i] + sway; o.rotation.set(0, 0, this.rotZ[i]);
      o.scale.setScalar(i === this.rideCabin ? 0 : 1); // hide the player's own cabin shell while riding so 360° scenery is 100% unobstructed
      o.updateMatrix();
      for (const im of this.cabins) im.setMatrixAt(i, o.matrix);
    }
    for (const im of this.cabins) im.instanceMatrix.needsUpdate = true;
    this.paint.update(dt);
  }
}
