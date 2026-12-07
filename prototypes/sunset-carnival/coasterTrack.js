// Roller coaster visuals: twin tubular running rails + spine (one paintable mesh), instanced cross-ties, A-frame
// pylons and footings, the Victorian boarding station, and the 3-car train (instanced bodies, nose cone, lap bars,
// headlights). The train rides the pure RideSim from coasterRide.js.

import { buildTrack, frameAt, pylonSpots, RideSim, CAR_GAP, CARS } from './coasterRide.js';
import { Builder, M, sweep, roundBox, lathe, mergeGeos, bake, kitMaterial, GEO } from './staticMerge.js';
import { DirtGrid } from './dirtGrid.js';
import { DirtSurface } from './dirtSurface.js';

const GAUGE = 0.45;

const NO_EV = Object.freeze({});

export class Coaster {
  constructor(scene, mats, tex) {
    const T = THREE; this.mats = mats; this.tex = tex;
    this.track = buildTrack(720); const t = this.track;
    this.group = new T.Group(); scene.add(this.group);
    this.f = {}; this._m = new T.Matrix4(); this._q = new T.Quaternion();
    // --- rails + spine, sampled every 3rd point, one geometry with uv.x = metres along the loop
    const step = 4, lp = [], rp = [], sp = [];
    for (let i = 0; i < t.N; i += step) {
      const f = frameAt(t, i * t.ds, {});
      lp.push([f.x - f.rx * GAUGE, f.y - f.ry * GAUGE, f.z - f.rz * GAUGE]);
      rp.push([f.x + f.rx * GAUGE, f.y + f.ry * GAUGE, f.z + f.rz * GAUGE]);
      sp.push([f.x - f.ux * 0.32, f.y - f.uy * 0.32, f.z - f.uz * 0.32]);
    }
    const L = t.L;
    const rs = 5, geos = [sweep(lp, 0.08, rs, true), sweep(rp, 0.08, rs, true), sweep(sp, 0.14, rs, true)];
    for (const g of geos) { g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); }
    const railGeo = mergeGeos(geos);
    this.railGrid = new DirtGrid({ w: 256, h: 1 });
    this.railPaint = new DirtSurface(this.railGrid, { mode: 'paint', map: tex.rust, grime: tex.grime, grimeRepeat: 40, rough: 0.55, metal: 0.55, env: tex.env, uvScaleX: L, uvScaleY: 1, paintColor: '#ff5a5f' });
    this.rails = new T.Mesh(railGeo); this.railPaint.attach(this.rails); this.rails.castShadow = true; this.rails.receiveShadow = false; this.rails.name = 'coaster-rails';
    this.group.add(this.rails);
    this._lp = lp; this._rp = rp; this.evo = 0; // neon sleeve built on first unlock (Lv5+)
    // --- cross-ties every ~1.1 m (12-tri boxes instead of 200-tri bevelled extrusions: saves ~34k tris!)
    const tieStep = Math.max(1, Math.round(1.1 / t.ds)), nTies = Math.floor(t.N / tieStep);
    const tieGeo = bake(new T.BoxGeometry(0.16, 0.1, 1.15), null, 0xffffff);
    this.ties = new T.InstancedMesh(tieGeo, mats.wood, nTies); this.ties.castShadow = false;
    const m = new T.Matrix4(), basis = new T.Matrix4();
    for (let k = 0; k < nTies; k++) {
      const f = frameAt(t, k * tieStep * t.ds, {});
      basis.makeBasis(new T.Vector3(f.tx, f.ty, f.tz), new T.Vector3(f.ux, f.uy, f.uz), new T.Vector3(f.rx, f.ry, f.rz));
      basis.setPosition(f.x - f.ux * 0.12, f.y - f.uy * 0.12, f.z - f.uz * 0.12);
      this.ties.setMatrixAt(k, basis);
    }
    this.ties.userData.still = true; this.group.add(this.ties);
    // --- pylons: legs + braces as one instanced cylinder, footings instanced
    const spots = pylonSpots(t); const legs = [], foots = [];
    for (const p of spots) {
      for (let j = 0; j < p.top.length; j++) { legs.push([p.top[j], p.foot[j], p.kind === 'a' ? 0.09 : 0.11]); foots.push(p.foot[j]); }
      if (p.kind === 'a') { const a = p.top[0], b = p.top[1], ya = a[1] * 0.45; legs.push([[a[0] + (p.foot[0][0] - a[0]) * 0.55, ya, a[2] + (p.foot[0][2] - a[2]) * 0.55], [b[0] + (p.foot[1][0] - b[0]) * 0.55, ya, b[2] + (p.foot[1][2] - b[2]) * 0.55], 0.06]); }
    }
    const cyl = bake(new T.CylinderGeometry(1, 1, 1, 6, 1), null, 0xffffff);
    this.legs = new T.InstancedMesh(cyl, mats.metal, legs.length); this.legs.castShadow = false;
    const up = new T.Vector3(0, 1, 0);
    legs.forEach(([a, b, r], k) => {
      const va = new T.Vector3(...a), vb = new T.Vector3(...b), d = vb.clone().sub(va), len = d.length();
      const q = new T.Quaternion().setFromUnitVectors(up, d.normalize());
      m.compose(va.clone().lerp(vb, 0.5), q, new T.Vector3(r, len, r)); this.legs.setMatrixAt(k, m);
      this.legs.setColorAt(k, new T.Color(0xf2efe8));
    });
    this.legs.userData.still = true; this.group.add(this.legs);
    const footGeo = bake(lathe([[0.42, 0], [0.42, 0.18], [0.3, 0.26], [0.16, 0.32]], GEO.lite ? 7 : 10), null, 0xd8d0c0);
    this.foots = new T.InstancedMesh(footGeo, mats.matte, foots.length); this.foots.receiveShadow = true;
    foots.forEach((p, k) => { m.makeTranslation(p[0], 0, p[2]); this.foots.setMatrixAt(k, m); });
    this.foots.userData.still = true; this.group.add(this.foots);
    this._station();
    this._train();
    // the simulated dispatch + ride state
    this.sim = new RideSim(t, { dwell: 4 }); this.sim.phase = 'idle'; this.running = false; this.speedMul = 1;
    this.bulbAnchors = this.stationBulbs;
  }

  _station() {
    const T = THREE, mats = this.mats, b = new Builder();
    const x0 = 11.5, x1 = 14.9, z0 = 1.6, z1 = 10.4, yr = 4.4;
    // platform deck (wood) and track bed
    b.add('wood', roundBox(1.1, 0.9, z1 - z0, 0.05), M(12.1, 0.45, (z0 + z1) / 2), 0xffffff);
    b.add('matte', roundBox(2.3, 1.2, z1 - z0, 0.05), M(13.8, 0.6, (z0 + z1) / 2), 0x8a7a6a); // top 1.2: just under the lowest station tie (track 1.38 - 0.17), so ties sit on it and never cut into it
    // posts (turned) and brackets
    for (const x of [x0, x1]) for (const z of [z0 + 0.2, (z0 + z1) / 2, z1 - 0.2]) {
      b.add('paint', lathe([[0.16, 0], [0.16, 0.3], [0.1, 0.4], [0.09, yr - 0.4], [0.14, yr - 0.25], [0.12, yr]], 10), M(x, 0, z), 0xf4ead8);
    }
    // gable roof (extruded triangle) with stripe canvas, scalloped valance and a ridge finial
    const sh = new T.Shape(); sh.moveTo(-2.2, 0); sh.lineTo(2.2, 0); sh.lineTo(0, 1.5); sh.lineTo(-2.2, 0);
    const roof = new T.ExtrudeGeometry(sh, { depth: z1 - z0 + 0.8, bevelEnabled: false });
    const rp = roof.attributes.position, ru = new Float32Array(rp.count * 2); for (let i = 0; i < rp.count; i++) { ru[i * 2] = rp.getX(i) / 1.1 + rp.getY(i) * 0.6; ru[i * 2 + 1] = rp.getZ(i) / 1.1; }
    roof.setAttribute('uv', new T.BufferAttribute(ru, 2));
    b.add('stripe', roof, M((x0 + x1) / 2, yr, z0 - 0.4), 0xffffff);
    for (let i = 0; i < 16; i++) for (const x of [x0 - 0.68, x1 + 0.68]) b.add('stripe', new T.CircleGeometry(0.28, 10, Math.PI, Math.PI), M(x, yr + 0.02, z0 - 0.15 + i * 0.6, 0, Math.PI / 2, 0), 0xffffff);
    b.add('metal', lathe([[0.12, 0], [0.18, 0.2], [0.05, 0.5], [0.08, 0.6], [0, 0.75]], 10), M((x0 + x1) / 2, yr + 1.5, (z0 + z1) / 2), 0xd8b25a);
    // BOARD gate arch + turnstile on the boarding plaza side
    const gx = 12.0, gz = 5.4;
    b.add('metal', sweep([[gx - 0.3, 0, gz - 0.9], [gx - 0.3, 2.4, gz - 0.9], [gx - 0.3, 2.9, gz], [gx - 0.3, 2.4, gz + 0.9], [gx - 0.3, 0, gz + 0.9]], 0.07, 6), null, 0xd8b25a);
    b.add('gloss', roundBox(0.12, 0.5, 1.4, 0.05), M(gx - 0.32, 2.62, gz), 0x1f8a6a);
    b.add('metal', new T.CylinderGeometry(0.1, 0.12, 0.9, 10), M(gx - 0.6, 0.45, gz - 0.5), 0x9a9a9a);
    for (let k = 0; k < 3; k++) b.add('metal', new T.CylinderGeometry(0.03, 0.03, 0.7, 6), M(gx - 0.6, 0.85, gz - 0.5, 0, k * 2.1, Math.PI / 2), 0xc0c0c0);
    this.paintMat = mats.gloss;
    this._stationB = b;
    this.gatePos = new T.Vector3(gx - 0.9, 0, gz);
    this.stationBulbs = [];
    for (let i = 0; i < 16; i++) for (const x of [x0 - 0.7, x1 + 0.7]) this.stationBulbs.push([x, yr - 0.1, z0 - 0.2 + i * 0.6]);
  }

  /** Finishes the station with the paint material for the posts. */
  finishStation(stationPaint) {
    const g = this._stationB.finish({ wood: this.mats.wood, matte: this.mats.matte, paint: stationPaint || this.mats.gloss, stripe: this.mats.stripe, metal: this.mats.metal, gloss: this.mats.gloss }, { merge: true });
    this.group.add(g);
  }

  _train() {
    const T = THREE, mats = this.mats, body = new Builder();
    // car in local space: forward -z, up +y, floor at y 0
    body.add('gloss', roundBox(1.15, 0.5, 1.9, 0.18, 2), M(0, 0.42, 0), 0xffffff);
    body.add('gloss', roundBox(1.2, 0.12, 2.0, 0.05), M(0, 0.18, 0), 0xffffff);
    for (const z of [-0.45, 0.4]) {
      body.add('seat', roundBox(0.95, 0.18, 0.5, 0.07), M(0, 0.62, z), 0x7a1428);
      body.add('seat', roundBox(0.95, 0.62, 0.14, 0.07), M(0, 0.92, z + 0.24, -0.12, 0, 0), 0x8c1a30);
    }
    for (const x of [-0.62, 0.62]) body.add('metal', sweep([[x, 0.55, 0.9], [x, 0.7, 0], [x, 0.55, -0.95]], 0.04, 5), null, 0xd8b25a);
    for (const z of [-0.6, 0.6]) for (const x of [-0.42, 0.42]) body.add('metal', new T.CylinderGeometry(0.13, 0.13, 0.12, 12), M(x, 0.02, z, 0, 0, Math.PI / 2), 0x3a3a3a);
    body.kit(['gloss', 'seat', 'metal'], ['gloss']); // painted shell, velvet seats, brass: one draw per train
    this.carGeo = { kit: body.geometry('kit') };
    this.carMeshes = [
      new T.InstancedMesh(this.carGeo.kit, kitMaterial(mats.gloss), CARS),
    ];
    this.carCols = [0xffb11f, 0x18c2b4, 0xff5a5f];
    for (let i = 0; i < CARS; i++) { this.carMeshes[0].setColorAt(i, new T.Color(this.carCols[i])); }
    // the train culls against the whole loop (rails sphere + a car's size), not per car position
    if (!this.rails.geometry.boundingSphere) this.rails.geometry.computeBoundingSphere();
    const loop = this.rails.geometry.boundingSphere.clone(); loop.radius += 2;
    for (const im of this.carMeshes) { im.castShadow = true; im.boundingSphere = loop; im.instanceMatrix.setUsage(T.DynamicDrawUsage); this.group.add(im); }
    // nose cone + headlights on the lead car
    const nose = new Builder();
    // lathe +y maps to -z (forward): the wide base sits flush on the car front (z -0.98), the rounded tip points ahead (z -1.5)
    nose.add('gloss', lathe([[0.56, 0], [0.55, 0.15], [0.5, 0.35], [0.38, 0.55], [0.2, 0.66], [0.0, 0.7]], 14), M(0, 0.36, -0.98, -Math.PI / 2, 0, 0, [0.95, 0.75, 0.55]), 0xffb11f);
    for (const x of [-0.4, 0.4]) nose.add('glow', new T.SphereGeometry(0.09, 10, 8), M(x, 0.5, -1.18), 0xfff6d0); // on the front cheeks, half out of the hull
    nose.add('metal', new T.TorusGeometry(1, 0.06, 6, 28), M(0, 0.36, -1.0, 0, 0, 0, [0.55, 0.33, 1]), 0xd8b25a); // brass collar hugging the nose base
    this.nose = nose.finish({ gloss: mats.gloss, glow: mats.glow, metal: mats.metal }, { dynamic: true }); this.nose.matrixAutoUpdate = false;
    this.group.add(this.nose);
    // lap bars (two per car), pivot in front of each bench: up (0.15 rad) when open, down over the laps toward +z (1.05 rad) when locked
    const bar = bake(new T.TorusGeometry(0.36, 0.04, 6, 16, Math.PI), M(0, 0, 0, 0, 0, 0), 0xd8b25a);
    this.bars = new T.InstancedMesh(bar, mats.metal, CARS * 2); this.bars.boundingSphere = loop; this.group.add(this.bars);
    this.barDown = 1; this._car = new T.Object3D();
    // per-frame scratch (zero allocations in carMatrix, seatMatrix and update)
    this._fwd = new T.Vector3(); this._upv = new T.Vector3(); this._right = new T.Vector3(); this._offM = new T.Matrix4(); this._bm = new T.Matrix4();
    this._barM = new T.Matrix4(); this._barPos = new T.Vector3(); this._barQ = new T.Quaternion(); this._barE = new T.Euler(); this._one = new T.Vector3(1, 1, 1);
  }

  /** World matrix of car k at the current train position into out (forward = -z local). */
  carMatrix(k, out, s) {
    const t = this.track, f = frameAt(t, (s ?? this.sim.s) - k * CAR_GAP, this.f);
    const back = this._fwd.set(-f.tx, -f.ty, -f.tz), upv = this._upv.set(f.ux, f.uy, f.uz), right = this._right.set(f.rx, f.ry, f.rz);
    out.makeBasis(right, upv, back);
    out.setPosition(f.x + f.ux * 0.12, f.y + f.uy * 0.12, f.z + f.uz * 0.12);
    return out;
  }

  /** Seat transform (k car, j 0..3) for riders. */
  seatMatrix(k, j, out) {
    this.carMatrix(k, out);
    return out.multiply(this._offM.makeTranslation(j % 2 ? 0.24 : -0.24, 0.7, j < 2 ? -0.45 : 0.4));
  }

  /**
   * Ride evolution: 0 base, 1 Neon Rainbow Rails (a glowing rainbow sleeve that chases along both running rails),
   * 2 Golden Express (neon + gold cars). The sleeve is a hair wider than the rail tube (0.1 vs 0.08 m), so it never
   * shares a surface with it.
   */
  setEvo(n) {
    const T = THREE; n = n | 0; if (n === this.evo) return; this.evo = n;
    if (n >= 1 && !this.neon) {
      const W = 32, d = new Uint8Array(W * 4), c = new T.Color();
      for (let i = 0; i < W; i++) { c.setHSL(i / W, 1, 0.58); d[i * 4] = c.r * 255; d[i * 4 + 1] = c.g * 255; d[i * 4 + 2] = c.b * 255; d[i * 4 + 3] = 255; }
      const tx = new T.DataTexture(d, W, 1); tx.wrapS = T.RepeatWrapping; tx.magFilter = T.LinearFilter; tx.colorSpace = T.SRGBColorSpace; tx.repeat.set(1 / 12, 1); tx.needsUpdate = true;
      const sg = [sweep(this._lp, 0.1, 5, true), sweep(this._rp, 0.1, 5, true)];
      const g = mergeGeos(sg); for (const x of sg) x.dispose();
      this.neonMat = new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
      this.neon = new T.Mesh(g, this.neonMat); this.neon.name = 'coaster-neon'; this.neon.renderOrder = 2; this.group.add(this.neon);
    }
    if (this.neon) this.neon.visible = n >= 1;
    const col = new T.Color();
    for (let i = 0; i < CARS; i++) this.carMeshes[0].setColorAt(i, col.setHex(n >= 2 ? 0xffd24a : this.carCols[i]));
    this.carMeshes[0].instanceColor.needsUpdate = true;
  }
  /** Frees the neon sleeve (the rest of the coaster belongs to the scene's own dispose). */
  disposeEvo() { if (this.neon) { this.group.remove(this.neon); this.neon.geometry.dispose(); this.neonMat.map.dispose(); this.neonMat.dispose(); this.neon = null; } this.evo = 0; }

  dispatch() { if (this.sim.phase === 'idle' || this.sim.phase === 'done') { this.sim.reset(); this.sim.speedMul = this.speedMul; } }

  update(dt, t) {
    const ev = this.running ? this.sim.step(dt) : NO_EV;
    if (this.running && this.sim.phase === 'done' && !this.hold) { this.sim.phase = 'idle'; this.idleT = 0; }
    if (this.running && this.sim.phase === 'idle' && !this.hold) { this.idleT = (this.idleT || 0) + dt; if (this.idleT > 2.5) this.dispatch(); }
    // lap bars down while riding; skip matrix uploads while train and bars sit still at station
    const target = this.sim.phase === 'ride' ? 1 : 0, prevBar = this.barDown;
    this.barDown += (target - this.barDown) * Math.min(1, dt * 5);
    const moved = !this._cInit || this.sim.phase === 'ride' || Math.abs(this.barDown - prevBar) > 1e-4 || this.sim.s !== this._lastS;
    if (moved) {
      this._cInit = true; this._lastS = this.sim.s;
      const m = this._m, bm = this._bm, barQ = this._barQ.setFromEuler(this._barE.set(0.15 + this.barDown * 0.9, 0, 0));
      for (let k = 0; k < CARS; k++) {
        this.carMatrix(k, m);
        for (const im of this.carMeshes) im.setMatrixAt(k, m);
        for (let j = 0; j < 2; j++) {
          bm.copy(m).multiply(this._barM.compose(this._barPos.set(0, 0.74, j ? 0.16 : -0.72), barQ, this._one));
          this.bars.setMatrixAt(k * 2 + j, bm);
        }
        if (k === 0) { this.nose.matrix.copy(m); this.nose.matrixWorldNeedsUpdate = true; }
      }
      for (const im of this.carMeshes) im.instanceMatrix.needsUpdate = true;
      this.bars.instanceMatrix.needsUpdate = true;
    }
    this.railPaint.update(dt);
    if (this.neon && this.neon.visible) { const m = this.neonMat.map; m.offset.x = (m.offset.x - dt * (this.sim.phase === 'ride' ? 0.9 : 0.25)) % 1; this.neonMat.opacity = 0.45 + 0.15 * Math.sin(t * 3); } // chasing glow, faster while the train runs
    return ev;
  }
}
