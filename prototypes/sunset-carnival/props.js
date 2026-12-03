// PROTOTYPE - NOT FOR PRODUCTION
// Stage props: 10 sculpted derelict debris pieces (prize crate, fallen pennant pole, crushed popcorn bucket, tangled
// marquee cable) drawn as instanced batches, the 8 repair targets (4 cracked coaster joints as instanced splint
// sleeves, 2 crooked Ferris cabins, 2 fallen carousel horses), and the bouncing golden goal chevron + beacon ring.

import { Builder, M, sweep, roundBox, lathe, kitMaterial } from './staticMerge.js';
import { frameAt } from './coasterRide.js';
import { BROKEN_CABINS } from './ferrisWheel.js';

/** Debris spots on the front plaza [x, z, yaw, type]. Types: 0 crate, 1 pole, 2 bucket, 3 cable. */
export const DEBRIS = [
  [-2.4, 10.2, 0.4, 0], [2.9, 9.3, 1.9, 1], [-3.7, 6.9, 2.6, 2], [1.1, 7.3, 0.9, 3], [3.9, 4.7, 2.2, 0],
  [-1.3, 4.1, 0.3, 2], [4.3, 11.6, 1.2, 3], [-4.2, 11.8, 2.9, 1], [0.3, 3.2, 1.5, 0], [-0.6, 8.4, 0.8, 2],
];
/** Arc-length spots of the 4 cracked coaster joints (all within reach of the deck). */
export const JOINT_S = [11, 168, 176, 188];

function debrisKinds() {
  const T = THREE, kinds = [];
  // 0 rusty prize crate: slatted box, corner irons, a star stencil and a spilled plush ball
  let b = new Builder();
  for (let i = 0; i < 4; i++) b.add('wood', roundBox(0.72, 0.13, 0.62, 0.03, 1), M(0, 0.1 + i * 0.16, 0), i % 2 ? 0xb07a44 : 0xa06a3a);
  for (const x of [-0.34, 0.34]) for (const z of [-0.29, 0.29]) b.add('metal', roundBox(0.06, 0.66, 0.06, 0.02, 1), M(x, 0.33, z), 0x5a4a3e);
  b.add('gloss', new T.SphereGeometry(0.16, 12, 9), M(0.5, 0.16, 0.2), 0xd84a6a);
  b.add('gloss', new T.CircleGeometry(0.14, 5), M(0, 0.36, 0.315), 0xffc84a);
  kinds.push(b);
  // 1 fallen striped pennant pole with a torn flag and brass finial
  b = new Builder();
  b.add('gloss', new T.CylinderGeometry(0.05, 0.06, 2.4, 10), M(0, 0.08, 0, 0, 0, Math.PI / 2), 0xf2e4cc);
  for (let i = 0; i < 5; i++) b.add('gloss', new T.CylinderGeometry(0.063, 0.063, 0.14, 10), M(-0.9 + i * 0.45, 0.08, 0, 0, 0, Math.PI / 2), 0xd8344a);
  b.add('metal', lathe([[0, 0], [0.09, 0.05], [0.05, 0.16], [0, 0.24]], 10), M(1.2, 0.08, 0, 0, 0, -Math.PI / 2), 0xc9a24a);
  b.add('wood', new T.PlaneGeometry(0.7, 0.42, 3, 1), M(0.9, 0.06, 0.24, -Math.PI / 2 + 0.2, 0, 0.1), 0x2aa89a);
  b.add('metal', lathe([[0.18, 0], [0.18, 0.06], [0.1, 0.1]], 12), M(-1.2, 0.0, 0, 0, 0, 0), 0x4a4a50);
  kinds.push(b);
  // 2 crushed popcorn bucket (lathe with a dent) + spilled kernels
  b = new Builder();
  const bucket = lathe([[0.16, 0], [0.24, 0.5], [0.26, 0.54], [0.25, 0.56]], 14);
  const p = bucket.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getX(i) > 0.1) p.setX(i, p.getX(i) * 0.6); }
  b.add('gloss', bucket, M(0, 0.2, 0, Math.PI / 2 - 0.15, 0, 0.3), 0xffffff);
  for (let i = 0; i < 4; i++) b.add('gloss', new T.CylinderGeometry(0.245, 0.17, 0.07, 14, 1, true), M(0, 0.2, 0.05 + i * 0.12, Math.PI / 2 - 0.15, 0, 0.3), i % 2 ? 0xd8344a : 0xffffff);
  for (let i = 0; i < 7; i++) b.add('matte', new T.IcosahedronGeometry(0.05, 0), M(Math.sin(i * 2.4) * 0.35, 0.04, 0.45 + Math.cos(i * 2.4) * 0.18), 0xfff2b0);
  kinds.push(b);
  // 3 tangled marquee cable: a looping swept cable with dead bulbs and a junction box
  b = new Builder();
  const pts = []; for (let i = 0; i < 26; i++) { const a = i * 0.55; pts.push([Math.cos(a) * (0.35 + (i % 5) * 0.03) + i * 0.02, 0.06 + Math.abs(Math.sin(a * 0.7)) * 0.16, Math.sin(a) * 0.32]); }
  b.add('matte', sweep(pts, 0.03, 5), null, 0x2a2a30);
  for (let i = 2; i < 26; i += 4) b.add('gloss', new T.SphereGeometry(0.06, 8, 6), M(pts[i][0], pts[i][1] + 0.05, pts[i][2]), 0xe8e2c8);
  b.add('metal', roundBox(0.3, 0.2, 0.22, 0.04), M(-0.55, 0.1, 0.1, 0, 0.4, 0), 0x6a5a48);
  kinds.push(b);
  return kinds;
}

export class Props {
  constructor(scene, mats, coaster, ferris, carousel) {
    const T = THREE; this.scene = scene; this.coaster = coaster; this.ferris = ferris; this.carousel = carousel;
    // debris materials pulse a warm highlight (own clones so the rest of the park never glows)
    // one kit material for every debris surface (wood/metal/gloss/matte per vertex): one draw per kind of debris
    this.dMat = kitMaterial(mats.gloss, { emissive: new T.Color(0xffb84a), emissiveIntensity: 0 });
    this.batches = [];
    const kinds = debrisKinds();
    kinds.forEach((b, type) => {
      const ids = DEBRIS.map((d, i) => (d[3] === type ? i : -1)).filter((i) => i >= 0);
      b.kit([...b.parts.keys()]);
      const im = new T.InstancedMesh(b.geometry('kit'), this.dMat, ids.length);
      im.castShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(im);
      this.batches.push({ im, ids });
    });
    this.debris = DEBRIS.map(([x, z, yaw, type]) => ({ x, z, yaw, type, y: 0.06, alive: true, suck: -1, wob: 0, pos: new T.Vector3(x, 0.5, z) }));
    // coaster joint splints: sleeve (metal, orange-hot cracks until welded) + glow crack ring
    const sl = new Builder();
    sl.add('m', new T.CylinderGeometry(0.17, 0.17, 0.7, 12, 1, true), M(0, 0, 0, Math.PI / 2, 0, 0), 0xffffff);
    for (const z of [-0.3, 0, 0.3]) sl.add('m', new T.TorusGeometry(0.17, 0.035, 6, 14), M(0, 0, z), 0xffffff);
    for (let k = 0; k < 4; k++) sl.add('m', new T.CylinderGeometry(0.03, 0.03, 0.12, 6), M(Math.cos(k * 1.57) * 0.19, Math.sin(k * 1.57) * 0.19, 0.15, 0, 0, k * 1.57 + Math.PI / 2), 0xffffff);
    this.sleeves = new T.InstancedMesh(sl.geometry('m'), mats.metal, 4); this.sleeves.castShadow = true;
    const cr = new Builder(); cr.add('g', new T.TorusGeometry(0.2, 0.03, 5, 16, 5.2), M(0, 0, 0.05), 0xffffff);
    this.cracks = new T.InstancedMesh(cr.geometry('g'), new T.MeshBasicMaterial({ toneMapped: false }), 4);
    this.joints = JOINT_S.map((s) => ({ s, fixed: false, anim: 0, m: new T.Matrix4(), pos: new T.Vector3() }));
    this.joints.forEach((j, i) => {
      const f = frameAt(coaster.track, j.s, {});
      const fwd = new T.Vector3(f.tx, f.ty, f.tz), up = new T.Vector3(f.ux, f.uy, f.uz), right = new T.Vector3(f.rx, f.ry, f.rz);
      j.base = new T.Matrix4().makeBasis(right, up, fwd.clone().negate()); j.base.setPosition(f.x + right.x * 0.45, f.y + right.y * 0.45, f.z + right.z * 0.45);
      j.pos.set(f.x, f.y, f.z);
      this.cracks.setColorAt(i, new T.Color(0xff7a1a));
    });
    for (const im of [this.sleeves, this.cracks]) { im.frustumCulled = false; scene.add(im); }
    this.cracks.instanceColor.needsUpdate = true;
    // repair targets in order of the walk route: joints near the station first, then carousel, then Ferris
    this.targets = [
      ...this.joints.map((j, i) => ({ kind: 'joint', i, done: false })),
      ...[0, 7].map((i) => ({ kind: 'horse', i, done: false })),
      ...BROKEN_CABINS.map((i) => ({ kind: 'cabin', i, done: false })),
    ];
    // goal chevron (bouncing gold arrow) + soft beacon ring on the ground
    const ch = new T.Shape(); ch.moveTo(-0.42, 0.3); ch.lineTo(0, -0.12); ch.lineTo(0.42, 0.3); ch.lineTo(0.42, 0.06); ch.lineTo(0, -0.36); ch.lineTo(-0.42, 0.06); ch.closePath();
    const cg = new T.ExtrudeGeometry(ch, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }); cg.translate(0, 0, -0.06);
    this.chevron = new T.Mesh(cg, new T.MeshStandardMaterial({ color: 0xffc23a, emissive: 0xff9a1a, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.3 }));
    this.chevron.visible = false; scene.add(this.chevron);
    const rg = new T.RingGeometry(0.75, 1.05, 40); rg.rotateX(-Math.PI / 2);
    this.beacon = new T.Mesh(rg, new T.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    this.beacon.visible = false; scene.add(this.beacon);
    this._o = new T.Object3D(); this.t = 0;
    this.update(0, 0, null);
  }

  /** Repair target world position (aim point) into out. */
  targetPos(tg, out) {
    if (tg.kind === 'joint') return out.copy(this.joints[tg.i].pos);
    if (tg.kind === 'horse') return this.carousel.horsePos(tg.i, out);
    this.ferris.cabinHinge(tg.i, out); out.y -= 1.75; return out;
  }
  /** Fixes a repair target: springs the part back with overshoot. */
  fixTarget(tg) {
    if (tg.done) return false; tg.done = true;
    if (tg.kind === 'joint') { this.joints[tg.i].fixed = true; this.joints[tg.i].anim = 0.0001; this.cracks.setColorAt(tg.i, new THREE.Color(0x000000)); this.cracks.instanceColor.needsUpdate = true; }
    else if (tg.kind === 'horse') this.carousel.fix(tg.i); else this.ferris.fix(tg.i);
    return true;
  }
  /** Sets every debris/target to a stage-consistent state (load or speedrun reset). */
  setState(cleared, repaired) {
    this.debris.forEach((d) => { d.alive = !cleared; d.suck = -1; });
    this.targets.forEach((tg) => { tg.done = repaired; });
    this.joints.forEach((j, i) => { j.fixed = repaired; j.anim = 0; this.cracks.setColorAt(i, new THREE.Color(repaired ? 0x000000 : 0xff7a1a)); });
    this.cracks.instanceColor.needsUpdate = true; this.cracks.visible = !repaired;
    if (repaired) { this.ferris.fixAll(); this.carousel.fixAll(); } else { this.ferris.breakAll(); this.carousel.breakAll(); }
  }
  /** Starts the suction of debris i toward the nozzle tip. */
  grab(i, tip) { const d = this.debris[i]; if (!d.alive || d.suck >= 0) return false; d.suck = 0; d.from = new THREE.Vector3(d.x, d.y, d.z); d.tip = tip.clone(); return true; }
  /** Places the goal chevron and beacon at p (null hides them). */
  mark(p, ground) {
    this.chevron.visible = !!p; this.beacon.visible = !!(p && ground);
    if (!p) return; this.markP = p.clone(); if (ground) this.beacon.position.set(p.x, 0.08, p.z);
  }

  update(dt, t, cam) {
    const T = THREE, o = this._o; this.t = t;
    const pulse = 0.25 + 0.25 * Math.sin(t * 4);
    this.dMat.emissiveIntensity = pulse;
    // debris
    for (const { im, ids } of this.batches) {
      im.visible = ids.some((id) => this.debris[id].alive); if (!im.visible) continue; // a cleared kind costs no draw
      ids.forEach((id, k) => {
        const d = this.debris[id];
        if (!d.alive) { o.scale.setScalar(0); o.position.set(0, -50, 0); }
        else if (d.suck >= 0) {
          const s = d.suck, k2 = Math.min(1, s / 0.5), e = k2 * k2;
          o.position.lerpVectors(d.from, d.tip, e); o.position.y += Math.sin(k2 * Math.PI) * 0.6;
          o.rotation.set(Math.sin(s * 30) * 0.4 * (1 - k2), d.yaw + s * 14, Math.cos(s * 26) * 0.3); o.scale.setScalar(Math.max(0.05, 1 - e * 0.92));
        } else { o.position.set(d.x, d.y, d.z); o.rotation.set(0, d.yaw, 0); o.scale.setScalar(1); }
        o.updateMatrix(); im.setMatrixAt(k, o.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    }
    for (const d of this.debris) if (d.suck >= 0 && d.alive) { d.suck += dt; if (d.suck >= 0.5) { d.alive = false; d.suck = -1; } }
    // joints: hot crack flicker until welded, then a springy chrome sleeve
    const tmp = new T.Matrix4(), sc = new T.Vector3();
    this.joints.forEach((j, i) => {
      let s = 1;
      if (j.anim > 0) { j.anim += dt; const k = Math.min(1, j.anim / 0.7); s = 1 + Math.sin(k * Math.PI) * 0.22 * (1 - k * 0.5); if (k >= 1) j.anim = 0; }
      const wob = j.fixed ? 0 : Math.sin(t * 9 + i) * 0.03;
      tmp.copy(j.base).multiply(new T.Matrix4().makeRotationZ(j.fixed ? 0 : 0.35 + wob)).multiply(new T.Matrix4().makeScale(s, s, s));
      this.sleeves.setMatrixAt(i, tmp);
      sc.setScalar(j.fixed ? 0 : 1); this.cracks.setMatrixAt(i, tmp.clone().multiply(new T.Matrix4().makeScale(sc.x, sc.y, sc.z)));
      if (!j.fixed) this.cracks.setColorAt(i, new T.Color(0xff6a10).multiplyScalar(0.7 + 0.5 * Math.abs(Math.sin(t * 7 + i * 1.7))));
    });
    this.sleeves.instanceMatrix.needsUpdate = true; this.cracks.instanceMatrix.needsUpdate = true; this.cracks.instanceColor.needsUpdate = true;
    // chevron bounce + face the camera
    if (this.chevron.visible && this.markP) {
      this.chevron.position.set(this.markP.x, this.markP.y + 0.9 + Math.abs(Math.sin(t * 3.2)) * 0.35, this.markP.z);
      if (cam) this.chevron.rotation.y = Math.atan2(cam.position.x - this.markP.x, cam.position.z - this.markP.z);
      const near = cam ? Math.min(1, Math.max(0.3, Math.hypot(cam.position.x - this.markP.x, cam.position.z - this.markP.z) / 7)) : 1;
      this.chevron.scale.setScalar(near * (1 + Math.sin(t * 6.4) * 0.05));
    }
    if (this.beacon.visible) { this.beacon.material.opacity = 0.35 + 0.3 * Math.sin(t * 4); this.beacon.scale.setScalar(1 + (t * 0.8 % 1) * 0.3); }
  }
}

