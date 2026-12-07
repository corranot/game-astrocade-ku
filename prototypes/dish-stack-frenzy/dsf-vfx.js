// Pooled effects for Dish Stack Frenzy (no allocation per frame): soft puffs (steam, dust, gleams), soap bubbles,
// star confetti, flat landing rings and the flowing chevrons that point from the stack to its cabinet.
// Each pool is one InstancedMesh, so all effects cost 5 draw calls.

const T = () => window.THREE;

function spriteTex(ring) {
  const THREE = T(), c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, ring ? 18 : 0, 32, 32, 31);
  if (ring) { gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Adds a per-instance alpha attribute (aAlpha) to a basic material. */
function withAlpha(mat, mesh, n) {
  const THREE = T();
  const a = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); a.setUsage(THREE.DynamicDrawUsage);
  mesh.geometry.setAttribute('aAlpha', a);
  mat.customProgramCacheKey = () => 'dsf-instanced-alpha';
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAlpha;\nvarying float vAlpha;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlpha = aAlpha;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlpha;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vAlpha;');
  };
  return a;
}

class Pool {
  constructor(scene, geo, mat, n, alpha) {
    const THREE = T();
    this.mesh = new THREE.InstancedMesh(geo, mat, n); this.mesh.frustumCulled = false; this.mesh.count = 0;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) this.mesh.setColorAt(i, new THREE.Color(1, 1, 1));
    this.alpha = alpha ? withAlpha(mat, this.mesh, n) : null;
    this.p = []; for (let i = 0; i < n; i++) this.p.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: 0, max: 1, s0: 1, s1: 1, rx: 0, ry: 0, rz: 0, spin: 0, a0: 1, col: new THREE.Color(), drag: 0 });
    this.next = 0; this.lastN = -1; scene.add(this.mesh); this.scene = scene;
  }
  spawn() { const p = this.p[this.next]; this.next = (this.next + 1) % this.p.length; p.on = true; p.life = 0; return p; }
}

/** All effect pools; call update(dt, camera) once per frame. `lite` trims spawn counts (adaptive quality). */
export class VFX {
  constructor(scene) {
    const THREE = T();
    this.scene = scene; this.lite = false;
    this.tex = spriteTex(false); this.ringTex = spriteTex(true);
    this.puff = new Pool(scene, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false }), 64, true);
    this.glint = new Pool(scene, new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 32, true);
    this.bub = new Pool(scene, new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0.1, emissive: '#2a3340', depthWrite: false }), 48, false);
    const star = new THREE.OctahedronGeometry(0.5, 0); star.scale(1, 1, 0.35);
    this.conf = new Pool(scene, star, new THREE.MeshBasicMaterial({}), 80, false);
    const ringG = new THREE.PlaneGeometry(1, 1); ringG.rotateX(-Math.PI / 2);
    this.ring = new Pool(scene, ringG, new THREE.MeshBasicMaterial({ map: this.ringTex, transparent: true, depthWrite: false }), 16, true);
    const chev = new THREE.ConeGeometry(0.16, 0.34, 3); chev.scale(1, 1, 0.35);
    this.chev = new THREE.InstancedMesh(chev, new THREE.MeshBasicMaterial({ color: '#FFD24A' }), 8);
    this.chev.frustumCulled = false; this.chev.count = 0; scene.add(this.chev);
    this.chevOn = false; this.chevA = null; this.chevB = null; this.chevT = 0;
    this.d = new THREE.Object3D(); this.v = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
    this.steamT = 0; this.gleamT = 0;
  }

  /** Soft puff: steam (rises), dust (spreads), coloured burst. */
  puffAt(x, y, z, o = {}) {
    const p = this.puff.spawn();
    Object.assign(p, { x, y, z, vx: o.vx || 0, vy: o.vy ?? 0.6, vz: o.vz || 0, g: o.g || 0, max: o.life || 1.2, s0: o.s0 ?? 0.3, s1: o.s1 ?? 1.0, a0: o.a ?? 0.5, drag: o.drag ?? 0.5, spin: 0 });
    p.col.set(o.col || '#ffffff');
  }
  glintAt(x, y, z, s = 0.5, col = '#fff4d6', life = 0.45) {
    const p = this.glint.spawn();
    Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, g: 0, max: life, s0: s * 0.2, s1: s, a0: 0.55, drag: 0 }); p.col.set(col);
  }
  bubbles(x, y, z, n, spread = 0.4, col) {
    const k = this.lite ? Math.ceil(n * 0.6) : n;
    for (let i = 0; i < k; i++) {
      const p = this.bub.spawn(), r = Math.random;
      Object.assign(p, { x: x + (r() - 0.5) * spread, y: y + (r() - 0.5) * spread * 0.5, z: z + (r() - 0.5) * spread, vx: (r() - 0.5) * 0.6, vy: 0.5 + r() * 0.8, vz: (r() - 0.5) * 0.6, g: -0.1, max: 0.9 + r() * 0.8, s0: 0.06 + r() * 0.08, s1: 0.1 + r() * 0.1, drag: 0.6 });
      p.col.setHSL(col !== undefined ? col : r(), 0.5, 0.8);
    }
  }
  confetti(x, y, z, n, cols, power = 2.6) {
    const k = this.lite ? Math.ceil(n * 0.6) : n;
    for (let i = 0; i < k; i++) {
      const p = this.conf.spawn(), r = Math.random, a = r() * Math.PI * 2, s = power * (0.5 + r() * 0.6);
      Object.assign(p, { x, y, z, vx: Math.cos(a) * s * 0.7, vy: 1.2 + r() * s, vz: Math.sin(a) * s * 0.4, g: -6.5, max: 0.8 + r() * 0.6, s0: 0.12 + r() * 0.06, s1: 0.06, drag: 1.4, rx: r() * 6, ry: r() * 6, rz: 0, spin: 4 + r() * 8 });
      p.col.set(cols[i % cols.length]);
    }
  }
  ringAt(x, y, z, s = 1, col = '#ffe08a', life = 0.45) {
    const p = this.ring.spawn();
    Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, g: 0, max: life, s0: s * 0.3, s1: s, a0: 0.8, drag: 0 }); p.col.set(col);
  }

  /** Chevrons flowing from point a toward b (world), or off when a is null. */
  guide(a, b) { this.chevOn = !!a; if (a) { this.chevA = a; this.chevB = b; } }

  /** Ambient life: steam over the dishwasher, gleams on random dishes (`gleamAt` picks a position). */
  ambient(dt, steamOn, gleamAt) {
    this.steamT -= dt;
    if (steamOn && this.steamT <= 0) {
      this.steamT = this.lite ? 0.5 : 0.28;
      const r = Math.random;
      this.puffAt((r() - 0.5) * 4.4, 0.7, 2.1 + r() * 2.2, { vy: 0.35 + r() * 0.25, vx: (r() - 0.5) * 0.15, life: 2.6, s0: 0.25, s1: 1.25, a: 0.16, col: '#ffffff', drag: 0.2 });
    }
    this.gleamT -= dt;
    if (gleamAt && this.gleamT <= 0) { this.gleamT = 0.7 + Math.random() * 0.9; const g = gleamAt(); if (g) this.glintAt(g.x, g.y, g.z, 0.35, '#fff6e0', 0.5); }
  }

  update(dt, camera) {
    const d = this.d, cq = camera.quaternion;
    const run = (pool, bill, fade) => {
      let n = 0;
      for (const p of pool.p) {
        if (!p.on) continue;
        p.life += dt;
        if (p.life >= p.max) { p.on = false; continue; }
        const k = p.life / p.max, dr = Math.max(0, 1 - p.drag * dt);
        p.vx *= dr; p.vz *= dr; p.vy = p.vy * dr + p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rx += p.spin * dt; p.ry += p.spin * 0.7 * dt;
        const s = p.s0 + (p.s1 - p.s0) * k;
        d.position.set(p.x, p.y, p.z);
        if (bill) d.quaternion.copy(cq); else d.rotation.set(p.rx, p.ry, p.rz);
        d.scale.setScalar(Math.max(0.001, s)); d.updateMatrix();
        pool.mesh.setMatrixAt(n, d.matrix); pool.mesh.setColorAt(n, p.col);
        if (pool.alpha) pool.alpha.setX(n, fade ? p.a0 * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85) : p.a0);
        n++;
      }
      pool.mesh.count = n;
      if (n > 0 || pool.lastN > 0) {
        pool.mesh.instanceMatrix.needsUpdate = true;
        if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
        if (pool.alpha) pool.alpha.needsUpdate = true;
      }
      pool.lastN = n;
    };
    run(this.puff, true, true); run(this.glint, true, true); run(this.bub, false, false); run(this.conf, false, false); run(this.ring, false, true);
    // chevrons along a raised arc from the stack to the cabinet, flowing toward the cabinet
    this.chevT += dt;
    if (this.chevOn) {
      const a = this.chevA, b = this.chevB, N = 7;
      for (let i = 0; i < N; i++) {
        const u = ((i + (this.chevT * 1.4) % 1) / N);
        const lift = Math.sin(u * Math.PI) * 0.9;
        const x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u + lift, z = a.z + (b.z - a.z) * u;
        const u2 = Math.min(1, u + 0.02), x2 = a.x + (b.x - a.x) * u2, y2 = a.y + (b.y - a.y) * u2 + Math.sin(u2 * Math.PI) * 0.9, z2 = a.z + (b.z - a.z) * u2;
        d.position.set(x, y, z); this.v.set(x2 - x, y2 - y, z2 - z).normalize();
        d.quaternion.setFromUnitVectors(this.up, this.v);
        d.scale.setScalar(0.75 + 0.5 * Math.sin(u * Math.PI)); d.updateMatrix(); this.chev.setMatrixAt(i, d.matrix);
      }
      this.chev.count = N; this.chev.instanceMatrix.needsUpdate = true;
    } else this.chev.count = 0;
  }

  dispose() {
    for (const pool of [this.puff, this.glint, this.bub, this.conf, this.ring]) { this.scene.remove(pool.mesh); pool.mesh.geometry.dispose(); pool.mesh.material.dispose(); pool.mesh.dispose(); }
    this.scene.remove(this.chev); this.chev.geometry.dispose(); this.chev.material.dispose(); this.chev.dispose();
    this.tex.dispose(); this.ringTex.dispose();
  }
}
