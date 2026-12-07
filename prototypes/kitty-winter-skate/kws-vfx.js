// Pooled instanced effects (no allocation per frame): snow spray, rail sparks, trick stars and confetti, frost
// shockwave rings, falling snow and the hero-to-goal ground chevrons.

const RAINBOW = ['#ff5f8f', '#ffca28', '#2fe0a0', '#4fb8ff', '#a77bff'];

class Pool {
  constructor(scene, geo, mat, n, opts = {}) {
    const T = window.THREE;
    this.n = n; this.mesh = new T.InstancedMesh(geo, mat, n); this.mesh.frustumCulled = false; this.mesh.count = n;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n);
    this.size = new Float32Array(n); this.grav = new Float32Array(n); this.rot = new Float32Array(n); this.col = []; this.next = 0;
    this.fade = opts.fade || 'scale'; this.stretch = opts.stretch || 0;
    const c = new T.Color(1, 1, 1); for (let i = 0; i < n; i++) { this.mesh.setColorAt(i, c); this.col.push(new T.Color()); }
    this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.vp = new T.Vector3(); this.vs = new T.Vector3(); this.tc = new T.Color(); this.up = new T.Vector3(0, 1, 0); this.dir = new T.Vector3();
    const zero = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, zero);
    scene.add(this.mesh);
  }
  spawn(x, y, z, vx, vy, vz, life, size, color, grav = -9) {
    const i = this.next; this.next = (this.next + 1) % this.n;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.life[i] = life; this.max[i] = life; this.size[i] = size; this.grav[i] = grav; this.rot[i] = Math.random() * 6; this.col[i].set(color);
  }
  update(dt) {
    // idle pools cost nothing: no buffer upload and no draw call while every particle is dead
    let alive = 0, dirty = false;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { if (this.max[i] > 0) { this.max[i] = 0; this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); dirty = true; } continue; }
      alive++; dirty = true;
      this.life[i] -= dt; const k = Math.max(0, this.life[i] / this.max[i]), j = i * 3;
      this.v[j + 1] += this.grav[i] * dt; const d = Math.pow(0.35, dt); this.v[j] *= d; this.v[j + 2] *= d;
      this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt;
      this.rot[i] += dt * 6;
      const s = this.size[i] * (this.fade === 'scale' ? Math.min(1, k * 2.5) : 1);
      this.vp.set(this.p[j], this.p[j + 1], this.p[j + 2]);
      if (this.stretch) { this.dir.set(this.v[j], this.v[j + 1], this.v[j + 2]); const sp = this.dir.length() || 1; this.dir.multiplyScalar(1 / sp); this.q.setFromUnitVectors(this.up, this.dir); this.vs.set(s, s * (1 + sp * this.stretch), s); }
      else { this.e.set(this.rot[i], this.rot[i] * 0.7, 0); this.q.setFromEuler(this.e); this.vs.set(s, s, s); }
      this.m.compose(this.vp, this.q, this.vs); this.mesh.setMatrixAt(i, this.m);
      if (this.fade === 'color') { this.tc.copy(this.col[i]).multiplyScalar(k); this.mesh.setColorAt(i, this.tc); } else this.mesh.setColorAt(i, this.col[i]);
    }
    if (dirty) { this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; }
    this.mesh.visible = alive > 0;
  }
  dispose() { this.mesh.parent && this.mesh.parent.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh.dispose && this.mesh.dispose(); }
}

export class VFX {
  constructor(scene, quality) {
    const T = window.THREE, low = quality === 'low';
    this.scene = scene; this.scale = low ? 0.6 : 1;
    // snow glints: world-fixed sparkles on the snow ahead of the lens (one per 1.6 m cell, by hash), flashing on and off
    { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,236,250,.7)'); g.addColorStop(1, 'rgba(255,220,245,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32);
      x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(15, 2, 2, 28); x.fillRect(2, 15, 28, 2);
      const GN = 100, gg = new T.BufferGeometry(); this.glintPos = new Float32Array(GN * 3); 
      gg.setAttribute('position', new T.BufferAttribute(this.glintPos, 3));
      this.glints = new T.Points(gg, new T.PointsMaterial({ color: '#fff4fb', size: 0.17, map: new T.CanvasTexture(cv), alphaTest: 0.05, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      this.glints.frustumCulled = false; scene.add(this.glints); this.groundY = () => 0; }
    this.frame = 0;
    this.snow = new Pool(scene, new T.IcosahedronGeometry(0.12, 0), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, emissive: '#bfe9ff', emissiveIntensity: 0.25 }), low ? 100 : 170);
    this.sparks = new Pool(scene, new T.BoxGeometry(0.05, 0.05, 0.05), new T.MeshBasicMaterial({ color: '#ffffff', blending: T.AdditiveBlending, transparent: true, depthWrite: false }), low ? 80 : 130, { fade: 'color', stretch: 0.25 });
    this.confetti = new Pool(scene, new T.BoxGeometry(0.16, 0.02, 0.1), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, side: T.DoubleSide }), low ? 80 : 140);
    // shockwave rings (additive, fade by colour)
    const rg = new T.RingGeometry(0.85, 1, 40); rg.rotateX(-Math.PI / 2);
    this.rings = { mesh: new T.InstancedMesh(rg, new T.MeshBasicMaterial({ color: '#ffffff', blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }), 8), list: [] };
    this.rings.mesh.frustumCulled = false;
    for (let i = 0; i < 8; i++) { this.rings.list.push({ life: 0, max: 1, x: 0, y: 0, z: 0, r: 1, col: new T.Color() }); this.rings.mesh.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); this.rings.mesh.setColorAt(i, new T.Color(0, 0, 0)); }
    scene.add(this.rings.mesh); this.ringNext = 0;
    // falling snow around the camera
    const fn = quality === 'high' ? 90 : 54;
    this.flakes = new T.InstancedMesh(new T.CircleGeometry(0.055, 6), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide, forceSinglePass: true }), fn);
    this.flakes.frustumCulled = false; this.flakeData = [];
    for (let i = 0; i < fn; i++) this.flakeData.push([Math.random() * 40 - 20, Math.random() * 18, Math.random() * 40 - 20, 0.6 + Math.random() * 0.8, Math.random() * 6]);
    scene.add(this.flakes);
    this.setTier(quality);
    // ground chevrons from the hero toward the goal
    const sh = new T.Shape(); sh.moveTo(-0.55, -0.2); sh.lineTo(0, 0.35); sh.lineTo(0.55, -0.2); sh.lineTo(0.55, -0.5); sh.lineTo(0, -0.05); sh.lineTo(-0.55, -0.5); sh.closePath();
    const cg = new T.ShapeGeometry(sh); cg.rotateX(-Math.PI / 2); cg.rotateY(Math.PI);
    this.chev = new T.InstancedMesh(cg, new T.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.92, depthWrite: false }), 8);
    this.chev.frustumCulled = false; this.chev.renderOrder = 2; scene.add(this.chev);
    // board tracks: two thin cool-blue grooves pressed into the snow behind the board, narrowing away over ~5 s
    const tn = low ? 96 : 160, tg = new T.PlaneGeometry(0.075, 0.42); tg.rotateX(-Math.PI / 2);
    this.tracks = new T.InstancedMesh(tg, new T.MeshBasicMaterial({ color: '#b49ad6', transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), tn);
    this.tracks.frustumCulled = false; this.trackData = []; this.trackNext = 0;
    for (let i = 0; i < tn; i++) { this.trackData.push({ age: 99, x: 0, y: 0, z: 0, yaw: 0 }); this.tracks.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); }
    scene.add(this.tracks);
    this.m = new T.Matrix4(); this.q = new T.Quaternion(); this.e = new T.Euler(); this.v = new T.Vector3(); this.s = new T.Vector3(); this.c = new T.Color();
  }

  /** Lays one pair of board-track marks at the board (ground riding only). */
  track(x, y, z, yaw) {
    const ox = Math.cos(yaw) * 0.13, oz = -Math.sin(yaw) * 0.13;
    for (const sgn of [1, -1]) { const t = this.trackData[this.trackNext]; this.trackNext = (this.trackNext + 1) % this.trackData.length; Object.assign(t, { age: 0, x: x + ox * sgn, y: y + 0.03, z: z + oz * sgn, yaw }); }
  }

  ring(x, y, z, radius, color, life = 0.55) { const r = this.rings.list[this.ringNext]; this.ringNext = (this.ringNext + 1) % 8; Object.assign(r, { life, max: life, x, y, z, r: radius }); r.col.set(color); }

  /** Snow kicked up behind the wheels while carving (k = 0..1 by speed). */
  spray(x, y, z, yaw, k, rainbow) {
    if (Math.random() > k * this.scale) return;
    const bx = -Math.sin(yaw), bz = -Math.cos(yaw), sx = Math.cos(yaw), sz = -Math.sin(yaw);
    for (const side of [-1, 1]) {
      const v = 2 + Math.random() * 3 * k;
      this.snow.spawn(x + bx * 0.6 + sx * side * 0.2, y + 0.1, z + bz * 0.6 + sz * side * 0.2, bx * v + sx * side * 1.2, 1.5 + Math.random() * 2.5 * k, bz * v + sz * side * 1.2, 0.5, 0.6 + Math.random() * 0.6, '#ffffff', -7);
      if (rainbow) this.sparks.spawn(x + bx * 0.5, y + 0.25, z + bz * 0.5, bx * 2, 0.5, bz * 2, 0.6, 1.4, RAINBOW[(Math.random() * 5) | 0], 0);
    }
  }
  grind(x, y, z, yaw) {
    for (let i = 0; i < 2 * this.scale + 0.5; i++) {
      const a = yaw + Math.PI + (Math.random() - 0.5) * 1.4, v = 3 + Math.random() * 4;
      this.sparks.spawn(x, y + 0.05, z, Math.sin(a) * v, 1 + Math.random() * 3, Math.cos(a) * v, 0.35 + Math.random() * 0.25, 1, Math.random() < 0.6 ? '#7ff0ff' : '#ffd23f', -14);
    }
  }
  pop(x, y, z) { this.ring(x, y + 0.05, z, 2.2, '#bfefff', 0.45); this.burst(x, y + 0.2, z, 10, '#ffffff', 3, this.snow, 0.5); }
  trick(x, y, z, big) {
    this.burst(x, y + 0.9, z, big ? 22 : 12, '#ffd23f', big ? 7 : 5, this.sparks, 1.6, 0);
    this.ring(x, y + 0.9, z, big ? 3.2 : 2, big ? '#ff9ff0' : '#ffe680', 0.5);
  }
  land(x, y, z, k) { this.burst(x, y + 0.1, z, Math.round(8 + 8 * k), '#ffffff', 3 + 3 * k, this.snow, 0.7); this.ring(x, y + 0.05, z, 1.6 + k * 1.6, '#cfefff', 0.4); }
  bail(x, y, z) { this.burst(x, y + 0.5, z, 26, '#ffffff', 5, this.snow, 1.0); this.ring(x, y + 0.1, z, 2.6, '#ffffff', 0.5); }
  coin(x, y, z) { this.burst(x, y, z, 8, '#ffd23f', 4, this.sparks, 1.2, 0); }
  confettiBurst(x, y, z, n = 40) { for (let i = 0; i < n * this.scale; i++) { const a = Math.random() * 6.28, v = 3 + Math.random() * 6; this.confetti.spawn(x, y, z, Math.cos(a) * v, 5 + Math.random() * 7, Math.sin(a) * v, 1.6 + Math.random(), 1, RAINBOW[i % 5], -9); } this.ring(x, y, z, 4, '#ffe680', 0.7); }
  burst(x, y, z, n, color, speed, pool, size, grav = -9) {
    for (let i = 0; i < n * this.scale; i++) { const a = Math.random() * 6.28, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), v = speed * (0.5 + Math.random() * 0.6); pool.spawn(x, y, z, Math.cos(a) * r * v, Math.abs(u) * v + 1, Math.sin(a) * r * v, 0.5 + Math.random() * 0.4, size * (0.6 + Math.random() * 0.6), color, grav); }
  }

  /**
   * The one world indicator: chevrons on the ground from 1.2 m in front of the hero toward the goal, each sitting
   * 0.14 m over the ground under it (this.guideY(x, z, heroY), ramps included). Hidden when off, or the goal is < 2.2 m away.
   */
  guide(hx, hy, hz, gx, gz, t, on) {
    const dx = gx - hx, dz = gz - hz, d = Math.hypot(dx, dz), ux = dx / (d || 1), uz = dz / (d || 1), yaw = Math.atan2(ux, uz);
    const n = on && d >= 2.2 ? Math.max(1, Math.min(8, Math.floor((d - 1.2) / 1.6))) : 0;
    for (let i = 0; i < 8; i++) {
      if (i >= n) { this.m.makeScale(0, 0, 0); this.chev.setMatrixAt(i, this.m); continue; }
      const f = 1.2 + (i + (t * 2.2) % 1) * 1.6, pulse = 0.75 + 0.25 * Math.sin(t * 6 - i), cx = hx + ux * f, cz = hz + uz * f;
      const gy = this.guideY ? this.guideY(cx, cz, hy) : hy;
      this.e.set(0, yaw, 0); this.q.setFromEuler(this.e); this.v.set(cx, gy + 0.14, cz); this.s.set(pulse, 1, pulse);
      this.m.compose(this.v, this.q, this.s); this.chev.setMatrixAt(i, this.m);
    }
    this.chev.instanceMatrix.needsUpdate = true;
  }

  /** Effect budget per tier: low = no glints, 20 flakes moved every 2nd frame; med (liteSnow) = 6x6 glints every 3rd frame, 54 flakes.
   * When allowGlints is false (full snow shader already draws per-pixel glints), CPU glint points stay off to avoid double work. */
  setTier(q, allowGlints = q === 'med') {
    this.tier = q; this.glintG = !allowGlints || q === 'low' ? 0 : q === 'med' ? 6 : 10; this.glintEvery = q === 'high' ? 1 : 3; this.flakeEvery = q === 'low' ? 2 : 1;
    this.glints.visible = this.glintG > 0; this.glints.geometry.setDrawRange(0, this.glintG * this.glintG);
    this.flakes.count = Math.min(this.flakeData.length, q === 'low' ? 20 : this.flakeData.length);
  }

  update(dt, t, cam) {
    this.frame++;
    if (cam && this.glintG && this.frame % this.glintEvery === 0) { // glints: a 16x16 m window of 1.6 m cells centred 13 m ahead of the lens
      const e = cam.matrixWorld.elements, fl = Math.hypot(e[8], e[10]) || 1, cx = cam.position.x - e[8] / fl * 13, cz = cam.position.z - e[10] / fl * 13;
      const G = this.glintG, C = 16 / G, i0 = Math.floor(cx / C) - G / 2, j0 = Math.floor(cz / C) - G / 2, P = this.glintPos;
      for (let a = 0, n = 0; a < G; a++) for (let b = 0; b < G; b++, n++) {
        const i = i0 + a, j = j0 + b, h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453, r = h - Math.floor(h), r2 = (r * 7.31) % 1;
        const x = (i + r) * C, z = (j + r2) * C, tw = Math.max(0, Math.sin(t * (1.3 + r * 1.7) + r2 * 40)), dx = x - cam.position.x, dz = z - cam.position.z, v = r < 0.55 && dx * dx + dz * dz > 81 && tw > 0.8; // none within 9 m of the lens (they would read as blobs)
        P[n * 3] = x; P[n * 3 + 1] = v ? this.groundY(x, z) + 0.06 : -50; P[n * 3 + 2] = z; // a glint between flashes hides under the ground
      }
      this.glints.geometry.attributes.position.needsUpdate = true;
    }
    this.snow.update(dt); this.sparks.update(dt); this.confetti.update(dt);
    let ringsOn = 0, ringsDirty = false;
    for (let i = 0; i < 8; i++) {
      const r = this.rings.list[i];
      if (r.life <= 0) { if (r.max > 0) { r.max = 0; this.m.makeScale(0, 0, 0); this.rings.mesh.setMatrixAt(i, this.m); ringsDirty = true; } continue; }
      ringsOn++; ringsDirty = true;
      r.life -= dt; const k = Math.max(0, r.life / r.max), s = r.r * (1.2 - k);
      this.v.set(r.x, r.y, r.z); this.q.identity(); this.s.set(s, 1, s); this.m.compose(this.v, this.q, this.s); this.rings.mesh.setMatrixAt(i, this.m);
      this.c.copy(r.col).multiplyScalar(k * 0.9); this.rings.mesh.setColorAt(i, this.c);
    }
    if (ringsDirty) { this.rings.mesh.instanceMatrix.needsUpdate = true; this.rings.mesh.instanceColor.needsUpdate = true; }
    this.rings.mesh.visible = ringsOn > 0;
    this.flakeDt = (this.flakeDt || 0) + dt;
    if (this.frame % this.flakeEvery === 0) { const fdt = this.flakeDt; this.flakeDt = 0;
    for (let i = 0; i < this.flakes.count; i++) {
      const f = this.flakeData[i]; f[1] -= f[3] * fdt; if (f[1] < -2) f[1] += 20;
      const x = cam.position.x + ((f[0] + Math.sin(t * 0.7 + f[4]) * 0.8 - cam.position.x * 0) % 40), z = cam.position.z + f[2];
      const y = cam.position.y - 6 + f[1], near = (x - cam.position.x) ** 2 + (y - cam.position.y) ** 2 + (z - cam.position.z) ** 2 < 16; this.e.set(t + f[4], t * 0.6 + f[4], 0); this.q.setFromEuler(this.e); this.v.set(x, y, z); this.s.setScalar(near ? 0 : 1); // flakes right at the lens read as big squares
      this.m.compose(this.v, this.q, this.s); this.flakes.setMatrixAt(i, this.m);
    }
    this.flakes.instanceMatrix.needsUpdate = true; }
    let tracksOn = 0;
    for (let i = 0; i < this.trackData.length; i++) {
      const t = this.trackData[i]; if (t.age > 6) continue;
      tracksOn++;
      t.age += dt; const k = Math.max(0, 1 - t.age / 5.5);
      this.e.set(0, t.yaw, 0); this.q.setFromEuler(this.e); this.v.set(t.x, t.y, t.z); this.s.set(k, 1, k > 0 ? 1 : 0);
      this.m.compose(this.v, this.q, this.s); this.tracks.setMatrixAt(i, this.m);
    }
    if (tracksOn) this.tracks.instanceMatrix.needsUpdate = true;
    this.tracks.visible = tracksOn > 0;
  }

  dispose() {
    for (const p of [this.snow, this.sparks, this.confetti]) p.dispose();
    if (this.glints) {
      this.scene.remove(this.glints);
      this.glints.geometry.dispose();
      if (this.glints.material.map) this.glints.material.map.dispose();
      this.glints.material.dispose();
    }
    for (const im of [this.rings.mesh, this.flakes, this.chev, this.tracks]) {
      this.scene.remove(im);
      im.geometry.dispose();
      im.material.dispose();
      if (im.dispose) im.dispose();
    }
  }
}
