// PROTOTYPE - NOT FOR PRODUCTION
// First-person tool rig (Vacuum, Pressure Washer, Arc-Welder, Paint Sprayer, Golden Shears) with breathing, walk bob,
// a 0.32 s spin-swap, and the pooled particle system every effect in the game shares (water, sparks, paint mist,
// dust, confetti, starbursts). No per-frame upload while no particle is alive.

import { Builder, M, sweep, roundBox, lathe, kitMaterial } from './staticMerge.js';

/** Pooled soft-sprite particles in one draw call (additive or normal blending). */
export class Particles {
  constructor(scene, n, additive, tex) {
    const T = THREE; this.n = n; this.active = 0; this.next = 0;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.size = new Float32Array(n); this.alpha = new Float32Array(n);
    this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.grav = new Float32Array(n); this.drag = new Float32Array(n); this.s0 = new Float32Array(n); this.grow = new Float32Array(n);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('color', new T.BufferAttribute(this.col, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('size', new T.BufferAttribute(this.size, 1).setUsage(T.DynamicDrawUsage));
    g.setAttribute('alpha', new T.BufferAttribute(this.alpha, 1).setUsage(T.DynamicDrawUsage));
    this.mat = new T.ShaderMaterial({
      uniforms: { uTex: { value: tex }, uScale: { value: 400 } }, transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, toneMapped: false,
      vertexShader: 'attribute float size; attribute float alpha; varying vec3 vC; varying float vA; uniform float uScale; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); vA = alpha * smoothstep(0.5, 1.7, -mv.z); gl_PointSize = size * uScale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D uTex; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); if (t.a * vA < 0.01) discard; gl_FragColor = vec4(vC * t.rgb, t.a * vA); }',
      vertexColors: true,
    });
    this.points = new T.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 5; this.points.visible = false; scene.add(this.points);
  }
  /** Emits one particle. */
  emit(x, y, z, vx, vy, vz, life, size, r, g, b, grav = 0, drag = 0, grow = 0) {
    const i = this.next; this.next = (this.next + 1) % this.n;
    if (this.life[i] <= 0) this.active++;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.life[i] = life; this.max[i] = life; this.s0[i] = size; this.size[i] = size; this.col[i * 3] = r; this.col[i * 3 + 1] = g; this.col[i * 3 + 2] = b;
    this.grav[i] = grav; this.drag[i] = drag; this.grow[i] = grow; this.alpha[i] = 1; this.points.visible = true;
  }
  /** A radial burst of n particles. */
  burst(x, y, z, n, speed, life, size, color, grav = 0, up = 0) {
    const c = typeof color === 'number' ? [((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255] : color;
    for (let k = 0; k < n; k++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), sp = speed * (0.5 + Math.random() * 0.6);
      this.emit(x, y, z, Math.cos(a) * s * sp, u * sp + up, Math.sin(a) * s * sp, life * (0.7 + Math.random() * 0.5), size * (0.7 + Math.random() * 0.6), c[0], c[1], c[2], grav, 1.2);
    }
  }
  update(dt) {
    if (this.active <= 0) { this.active = 0; this.points.visible = false; return; } // idle pool costs no draw
    let alive = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.alpha[i] = 0; this.size[i] = 0; continue; }
      alive++;
      const d = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[i * 3] *= d; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d - this.grav[i] * dt; this.vel[i * 3 + 2] *= d;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      if (this.grav[i] > 0 && this.pos[i * 3 + 1] < 0.05) { this.pos[i * 3 + 1] = 0.05; this.vel[i * 3 + 1] *= -0.4; this.vel[i * 3] *= 0.7; this.vel[i * 3 + 2] *= 0.7; }
      const k = this.life[i] / this.max[i];
      this.alpha[i] = Math.min(1, k * 3); this.size[i] = this.s0[i] * (1 + (1 - k) * this.grow[i]);
    }
    this.active = alive;
    const a = this.points.geometry.attributes; a.position.needsUpdate = a.color.needsUpdate = a.size.needsUpdate = a.alpha.needsUpdate = true;
  }
}

const TOOLS = ['vac', 'wash', 'weld', 'paint', 'shears'];

export class ToolRig {
  constructor(camera, mats, tex) {
    const T = THREE; this.camera = camera; this.mats = mats; this.tex = tex;
    this.pivot = new T.Group(); this.pivot.scale.setScalar(0.82); camera.add(this.pivot);
    this.tools = {}; this.current = 'vac'; this.swapT = 1; this.pending = null; this.t = 0; this.kick = 0; this.firing = 0; this.bob = 0;
    this.kitMat = kitMaterial(mats.gloss); // lit parts of a tool share one draw (glow stays unlit)
    const mk = (fn) => { const b = new Builder(); fn(b); b.kit(['metal', 'gloss', 'matte', 'rubber']); const g = b.finish({ kit: this.kitMat, glow: mats.glow, can: mats.gloss }, { cast: false, receive: false, dynamic: true }); g.visible = false; this.pivot.add(g); for (const c of g.children) { c.renderOrder = 10; } return g; };
    this.tools.vac = mk((b) => {
      b.add('gloss', roundBox(0.12, 0.12, 0.34, 0.05), M(0, -0.02, 0.05), 0x18c2b4);
      b.add('metal', lathe([[0.03, 0], [0.05, 0.05], [0.07, 0.24], [0.1, 0.28]], 14), M(0, 0.02, -0.12, -Math.PI / 2, 0, 0), 0xd8d8d8);
      b.add('matte', sweep([[0.05, 0.02, 0.2], [0.12, -0.05, 0.3], [0.16, -0.15, 0.32]], 0.025, 6), null, 0x2a2a30);
      b.add('matte', roundBox(0.05, 0.14, 0.06, 0.02), M(0, -0.12, 0.12, 0.3, 0, 0), 0x2a2a30);
      b.add('glow', new T.TorusGeometry(0.095, 0.01, 6, 18), M(0, 0.02, -0.405), 0x7fffe6);
    });
    this.tools.wash = mk((b) => {
      b.add('gloss', roundBox(0.07, 0.16, 0.08, 0.025), M(0, -0.1, 0.12, 0.35, 0, 0), 0xffc23a);
      b.add('gloss', roundBox(0.09, 0.08, 0.22, 0.03), M(0, -0.01, 0.06), 0xffc23a);
      b.add('metal', new T.CylinderGeometry(0.012, 0.016, 0.42, 10), M(0, 0.01, -0.22, Math.PI / 2, 0, 0), 0xe8e8e8);
      b.add('metal', lathe([[0.02, 0], [0.028, 0.03], [0.018, 0.07]], 10), M(0, 0.01, -0.44, -Math.PI / 2, 0, 0), 0xd8b25a);
      b.add('matte', sweep([[0, -0.15, 0.15], [0.06, -0.25, 0.25], [0.12, -0.4, 0.3]], 0.016, 6), null, 0x222228);
    });
    this.tools.weld = mk((b) => {
      b.add('gloss', roundBox(0.06, 0.06, 0.24, 0.025), M(0, -0.02, 0.06), 0x4a6a8a);
      b.add('gloss', new T.CylinderGeometry(0.035, 0.035, 0.2, 14), M(0.06, -0.06, 0.1, Math.PI / 2, 0, 0), 0x2fb7a8);
      b.add('metal', lathe([[0.035, 0], [0.02, 0.025], [0.01, 0.04]], 10), M(0.06, -0.06, -0.0, -Math.PI / 2, 0, 0), 0xd8b25a);
      b.add('gloss', roundBox(0.065, 0.065, 0.06, 0.02), M(0, -0.02, -0.04), 0xff5a2a);
      b.add('metal', sweep([[0, -0.02, -0.07], [0, -0.01, -0.2], [0, -0.04, -0.3]], 0.018, 8), null, 0xc87a3a);
      b.add('metal', lathe([[0.022, 0], [0.026, 0.04], [0.012, 0.07]], 10), M(0, -0.045, -0.31, -Math.PI / 2 - 0.3, 0, 0), 0xd8b25a);
      b.add('glow', new T.SphereGeometry(0.012, 8, 6), M(0, -0.06, -0.37), 0x9fe6ff);
    });
    this.tools.paint = mk((b) => {
      b.add('can', new T.CylinderGeometry(0.055, 0.055, 0.2, 16), M(0, -0.03, 0.04), 0xffffff);
      b.add('metal', lathe([[0.055, 0], [0.04, 0.03], [0.015, 0.05]], 14), M(0, 0.07, 0.04), 0xdddddd);
      b.add('matte', roundBox(0.04, 0.05, 0.08, 0.015), M(0, 0.1, 0.0), 0x2a2a30);
      b.add('metal', new T.CylinderGeometry(0.008, 0.008, 0.06, 8), M(0, 0.1, -0.06, Math.PI / 2, 0, 0), 0xdddddd);
    });
    this.paintCan = this.tools.paint.children.find((c) => c.name === 'can');
    if (this.paintCan) this.paintCan.material = this.paintCan.material.clone();
    this.tools.shears = mk((b) => {
      for (const s of [-1, 1]) b.add('metal', new T.ConeGeometry(0.03, 0.34, 4), M(s * 0.012, 0, -0.2, -Math.PI / 2, 0, s * 0.05, [1, 1, 0.25]), 0xffd24a);
      for (const s of [-1, 1]) b.add('gloss', new T.TorusGeometry(0.04, 0.012, 6, 14), M(s * 0.045, -0.02, 0.02, Math.PI / 2, 0, 0), 0xd81b3c);
      b.add('metal', new T.CylinderGeometry(0.012, 0.012, 0.03, 10), M(0, 0, -0.03, Math.PI / 2, 0, 0), 0xffffff);
    });
    // effects attached to the world: washer jet, suction cone, weld arc + light
    // water stream: a tube rebuilt each frame along a curve from the nozzle tip to the hit point (leaves along the wand)
    const sc = document.createElement('canvas'); sc.width = 32; sc.height = 128; const sg = sc.getContext('2d');
    for (let y = 0; y < 128; y++) for (let x = 0; x < 32; x++) {
      const edge = Math.sin((x + 0.5) / 32 * Math.PI), streak = 0.55 + 0.45 * Math.sin(x * 1.9 + Math.sin(y * 0.21 + x) * 2.2) * Math.sin(y * 0.33 + x * 0.7);
      sg.fillStyle = `rgba(255,255,255,${(edge * edge * (0.35 + 0.65 * streak)).toFixed(3)})`; sg.fillRect(x, y, 1, 1);
    }
    this.jetTex = new T.CanvasTexture(sc); this.jetTex.wrapS = this.jetTex.wrapT = T.RepeatWrapping; this.jetTex.repeat.set(1, 3);
    this.JR = 8; this.JL = 18;
    const jg = new T.BufferGeometry(), jn = (this.JR + 1) * (this.JL + 1), jp = new Float32Array(jn * 3), juv = new Float32Array(jn * 2), ji = [];
    for (let l = 0; l <= this.JL; l++) for (let r = 0; r <= this.JR; r++) { const i = l * (this.JR + 1) + r; juv[i * 2] = r / this.JR; juv[i * 2 + 1] = l / this.JL; }
    for (let l = 0; l < this.JL; l++) for (let r = 0; r < this.JR; r++) { const a = l * (this.JR + 1) + r, b = a + this.JR + 1; ji.push(a, b, a + 1, b, b + 1, a + 1); }
    jg.setAttribute('position', new T.BufferAttribute(jp, 3).setUsage(T.DynamicDrawUsage)); jg.setAttribute('uv', new T.BufferAttribute(juv, 2)); jg.setIndex(ji);
    this.jet = new T.Mesh(jg, new T.MeshBasicMaterial({ map: this.jetTex, color: 0xd8f2ff, transparent: true, opacity: 0.62, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
    this.jet.frustumCulled = false; this.jet.visible = false; this.jet.renderOrder = 6;
    // paint mist: the same tube shape, drawn as a soft cone of colour from the can's nozzle
    this.mist = new T.Mesh(jg, new T.MeshBasicMaterial({ map: this.jetTex, color: 0xff5a5f, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide }));
    this.mist.frustumCulled = false; this.mist.visible = false; this.mist.renderOrder = 6;
    // wet ring where the stream lands
    this.splash = new T.Mesh(new T.RingGeometry(0.18, 0.42, 24), new T.MeshBasicMaterial({ map: tex.drop, color: 0xbfe6ff, transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.splash.geometry.rotateX(-Math.PI / 2); this.splash.frustumCulled = false; this.splash.visible = false;
    this._c0 = new T.Vector3(); this._c1 = new T.Vector3(); this._c2 = new T.Vector3(); this._tn = new T.Vector3(); this._bx = new T.Vector3(); this._by = new T.Vector3(); this._pt = new T.Vector3();
    this.cone = new T.Mesh(new T.ConeGeometry(0.5, 1, 18, 1, true), new T.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false, forceSinglePass: true }));
    this.cone.geometry.translate(0, -0.5, 0); this.cone.geometry.rotateX(-Math.PI / 2); this.cone.frustumCulled = false; this.cone.visible = false; // apex at the nozzle, mouth along +Z (lookAt)
    const ag = new T.BufferGeometry(); ag.setAttribute('position', new T.BufferAttribute(new Float32Array(10 * 3), 3));
    this.arc = new T.Line(ag, new T.LineBasicMaterial({ color: 0xbfefff, toneMapped: false })); this.arc.frustumCulled = false; this.arc.visible = false;
    this.light = new T.PointLight(0x9fd8ff, 0, 7, 2);
    this.show('vac', true);
  }
  addToScene(scene) { scene.add(this.jet, this.mist, this.splash, this.cone, this.arc, this.light); }

  /** Direction the active tool's nozzle points (world, into out). */
  nozzleDir(out) {
    const g = this.tools[this.current]; if (!g) return out.set(0, 0, -1);
    return out.set(0, 0, -1).transformDirection(g.matrixWorld);
  }
  /** Point on the stream at u in 0..1 (quadratic curve: leaves along the nozzle, lands on the hit point). */
  streamAt(u, out) {
    const a = this._c0, b = this._c1, c = this._c2, v = 1 - u;
    return out.set(a.x * v * v + 2 * b.x * v * u + c.x * u * u, a.y * v * v + 2 * b.y * v * u + c.y * u * u, a.z * v * v + 2 * b.z * v * u + c.z * u * u);
  }
  /** Asks for the water stream (or a paint cone when paintHex is set) from the nozzle to (x, y, z) this frame. The
   *  geometry is built in lateUpdate(), after the camera has moved, so the stream never lags behind the nozzle. */
  setStream(x, y, z, t, paintHex) { this._s = this._s || {}; Object.assign(this._s, { on: true, x, y, z, t, paint: paintHex || null }); }
  /** Builds the stream as a straight tube from the nozzle tip to the target, fanning out as it travels. */
  _buildStream() {
    const S = this._s, paint = !!S.paint, x = S.x, y = S.y, z = S.z, t = S.t;
    const tip = this.tip(this._c0); this._c2.set(x, y, z); this._c1.copy(tip).lerp(this._c2, 0.5); // straight: the curve's control sits on the line
    const pos = this.jet.geometry.attributes.position.array, R = this.JR, up = this._by, side = this._bx, p = this._pt, tan = this._tn;
    tan.copy(this._c2).sub(tip).normalize();
    side.set(0, 1, 0).cross(tan); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); up.crossVectors(tan, side);
    for (let l = 0; l <= this.JL; l++) {
      const u = l / this.JL; p.copy(tip).lerp(this._c2, u);
      const rad = paint ? (0.008 + 0.2 * u) * (1 + Math.sin(t * 37 + u * 9) * 0.1) : (0.014 + 0.07 * u * u) * (1 + Math.sin(t * 47 + u * 13) * 0.1); // tight at the nozzle, fans out as it travels
      for (let r = 0; r <= R; r++) {
        const a = r / R * Math.PI * 2, cs = Math.cos(a) * rad, sn = Math.sin(a) * rad, i = (l * (R + 1) + r) * 3;
        pos[i] = p.x + side.x * cs + up.x * sn; pos[i + 1] = p.y + side.y * cs + up.y * sn; pos[i + 2] = p.z + side.z * cs + up.z * sn;
      }
    }
    this.jet.geometry.attributes.position.needsUpdate = true; this.jet.geometry.computeBoundingSphere(); this.jetTex.offset.y = -t * 6;
    if (paint) { this.mist.visible = true; this.mist.material.color.set(S.paint); this.jet.visible = false; this.splash.visible = false; return; }
    this.jet.visible = true; this.mist.visible = false;
    this.splash.visible = true; this.splash.position.set(x, y + 0.02, z);
    const k = 1 + Math.sin(t * 23) * 0.12; this.splash.scale.set(k, 1, k); this.splash.material.opacity = 0.32 + Math.sin(t * 31) * 0.08;
  }
  /** Rebuilds the nozzle effects from this frame's camera and tool pose; call after the camera's world matrix updates. */
  lateUpdate() {
    this.pivot.updateWorldMatrix(true, true);
    if (this._s && this._s.on) this._buildStream();
    if (this._suck && this._suck.on) this._buildSuction();
  }
  /** Asks for the suction cone from the vacuum nozzle to point p this frame (null hides it); built in lateUpdate(). */
  setSuction(p, t) {
    this._suck = this._suck || { p: new THREE.Vector3() };
    if (!p) { this._suck.on = false; this.cone.visible = false; return; }
    this._suck.on = true; this._suck.p.copy(p); this._suck.t = t;
  }
  _buildSuction() {
    const p = this._suck.p, t = this._suck.t, tip = this.tip(this._pt), d = Math.hypot(p.x - tip.x, p.y - tip.y, p.z - tip.z);
    this.cone.visible = true; this.cone.position.copy(tip); this.cone.lookAt(p.x, p.y, p.z);
    const w = Math.min(0.6, 0.15 + d * 0.06) * (1 + Math.sin(t * 18) * 0.06); this.cone.scale.set(w, w, d);
  }
  hideStream() { if (this._s) this._s.on = false; this.jet.visible = false; this.splash.visible = false; this.mist.visible = false; }

  /** Animated spin-swap to another tool ('none' hides the rig). */
  show(name, instant) {
    if (instant) { for (const k of TOOLS) this.tools[k].visible = k === name; this.current = name; this.swapT = 1; return; }
    if (name === this.current) return; this.pending = name; this.swapT = 0;
  }
  setPaintColor(hex) { if (this.paintCan) this.paintCan.material.color.set(hex); this.paintHex = hex; }

  /** World position of the active nozzle tip (into out). */
  tip(out) {
    const T = THREE, g = this.tools[this.current]; if (!g) return out.set(0, 0, 0);
    const local = { vac: [0, 0.02, -0.42], wash: [0, 0.01, -0.5], weld: [0, -0.06, -0.37], paint: [0, 0.1, -0.1], shears: [0, 0, -0.36] }[this.current] || [0, 0, -0.4];
    return out.set(local[0], local[1], local[2]).applyMatrix4(g.matrixWorld);
  }

  update(dt, t, moving, aspect) {
    const T = THREE; this.t = t;
    // keep the rig inside the lower-right corner on every aspect (portrait narrows the horizontal view)
    const hf = Math.atan(Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * aspect);
    const z = -0.62, x = Math.min(0.27, -z * Math.tan(hf) * 0.56);
    this.bob += (moving ? dt * 9 : 0);
    const breath = Math.sin(t * 2.1) * 0.008, walk = moving ? Math.sin(this.bob) * 0.012 : 0;
    this.kick = Math.max(0, this.kick - dt * 6);
    let swapY = 0, swapR = 0;
    if (this.swapT < 1) {
      this.swapT = Math.min(1, this.swapT + dt / 0.32);
      const k = this.swapT; swapY = -Math.sin(k * Math.PI) * 0.35; swapR = k * Math.PI * 2;
      if (k >= 0.5 && this.pending) { for (const n of TOOLS) this.tools[n].visible = n === this.pending; this.current = this.pending; this.pending = null; }
    }
    const vib = this.current === 'wash' || this.current === 'paint' ? this.firing : 0; // pressure buzz in the hand while spraying
    const jx = vib * Math.sin(t * 71) * 0.0035, jy = vib * Math.sin(t * 63 + 1.3) * 0.0035;
    this.pivot.position.set(x + jx, -0.31 + breath + walk + swapY - this.kick * 0.02 + jy, z + this.kick * 0.06 + vib * 0.012);
    this.pivot.rotation.set(0.02 + this.kick * 0.25 + Math.abs(walk) * 0.5, 0.3, swapR * 0.15);
    const sh = this.tools.shears;
    if (sh.visible) sh.rotation.z = (0.25 + Math.max(0, Math.sin(t * 10)) * 0.25 * this.firing) * 0.2;
  }
}
