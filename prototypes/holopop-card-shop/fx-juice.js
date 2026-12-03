// PROTOTYPE - NOT FOR PRODUCTION
// (this header line is dropped from the upload set; the copy in each game must stay byte-identical to tools/kit/fx-juice.js)
// Shared zero-allocation game feel, reactive motion, and layered mobile VFX kit: deterministic timeline curves,
// second-order spring dynamics (1D/3D), trauma-squared camera shake, hit-stop, volume-preserving squash-and-stretch,
// emissive hit-flash, GPU instanced burst pool, fwidth-antialiased shockwave rings, ribbon trails, and cinematic beats.

export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const remap = (x, inMin, inMax) => (inMax === inMin ? (x >= inMax ? 1 : 0) : clamp01((x - inMin) / (inMax - inMin)));
export const smoothstep = (e0, e1, x) => { const t = remap(x, e0, e1); return t * t * (3 - 2 * t); };
export const easeInQuad = (t) => { const c = clamp01(t); return c * c; };
export const easeOutQuad = (t) => { const c = clamp01(t); return 1 - (1 - c) * (1 - c); };
export const easeInCubic = (t) => { const c = clamp01(t); return c * c * c; };
export const easeOutCubic = (t) => { const c = 1 - clamp01(t); return 1 - c * c * c; };
export const easeOutExpo = (t) => { const c = clamp01(t); return c >= 1 ? 1 : 1 - Math.pow(2, -10 * c); };
export const easeInExpo = (t) => { const c = clamp01(t); return c <= 0 ? 0 : Math.pow(2, 10 * c - 10); };
export const easeOutBack = (t) => { const c1 = 1.70158; const x = clamp01(t) - 1; return 1 + (c1 + 1) * x * x * x + c1 * x * x; };

/** Symmetric attack-hold-decay envelope in [0..1] over a local [start, end] window. */
export function pulseEnvelope(t, start, peakStart, peakEnd, end) {
  if (t <= start || t >= end) return 0;
  if (t < peakStart) return smoothstep(start, peakStart, t);
  if (t <= peakEnd) return 1;
  return 1 - smoothstep(peakEnd, end, t);
}

/** Deterministic LCG PRNG in [0, 1). Keeps VFX and game feel repeatable without Math.random(). */
export function createSeededRng(seed = 1337) {
  let state = seed | 0;
  return () => {
    state = (state * 1664525 + 1013904223) | 0;
    return ((state >>> 0) % 1000000) / 1000000;
  };
}

/** Collects one-shot cues crossed between prevTime and currTime without duplicates on pause or jump. */
export function collectCrossedCues(cues, prevTime, currTime, maxStep = 0.25) {
  if (currTime <= prevTime || currTime - prevTime > maxStep) return [];
  const fired = [];
  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    if (prevTime < cue.at && currTime >= cue.at) fired.push(cue);
  }
  return fired;
}

export const SPRING_PRESETS = Object.freeze({
  camera: Object.freeze({ f: 2.4, z: 0.88, r: 0.4 }),
  bouncy: Object.freeze({ f: 4.5, z: 0.45, r: 1.4 }),
  anticipation: Object.freeze({ f: 3.0, z: 0.6, r: -0.75 }),
  wobble: Object.freeze({ f: 3.8, z: 0.32, r: 1.0 }),
});

/** Second-order spring dynamics (f = frequency, z = damping, r = response) with pole-clamped stability. */
export class SecondOrderSpring {
  constructor(f = 3.5, z = 0.55, r = 1.0, x0 = 0) {
    this._k1 = z / (Math.PI * f);
    this._k2 = 1 / ((2 * Math.PI * f) ** 2);
    this._k3 = (r * z) / (2 * Math.PI * f);
    this._xp = x0;
    this._y = x0;
    this._yd = 0;
  }

  getValue() { return this._y; }

  reset(x0 = 0) {
    this._xp = x0;
    this._y = x0;
    this._yd = 0;
    return x0;
  }

  step(dt, target) {
    const T = Math.min(Math.max(dt || 0, 1e-4), 0.05);
    const xd = (target - this._xp) / T;
    this._xp = target;
    const k2Stable = Math.max(this._k2, (T * T) / 2 + (T * this._k1) / 2, T * this._k1);
    this._y += T * this._yd;
    this._yd += (T * (target + this._k3 * xd - this._y - this._k1 * this._yd)) / k2Stable;
    return this._y;
  }
}

/** 3D second-order spring reusing a single output tuple (zero allocations per frame). */
export class SecondOrderSpring3 {
  constructor(f = 3.0, z = 0.75, r = 0.6, x0 = 0, y0 = 0, z0 = 0) {
    this._sx = new SecondOrderSpring(f, z, r, x0);
    this._sy = new SecondOrderSpring(f, z, r, y0);
    this._sz = new SecondOrderSpring(f, z, r, z0);
    this._out = { x: x0, y: y0, z: z0 };
  }

  reset(x = 0, y = 0, z = 0) {
    this._out.x = this._sx.reset(x);
    this._out.y = this._sy.reset(y);
    this._out.z = this._sz.reset(z);
    return this._out;
  }

  step(dt, tx, ty, tz) {
    this._out.x = this._sx.step(dt, tx);
    this._out.y = this._sy.step(dt, ty);
    this._out.z = this._sz.step(dt, tz);
    return this._out;
  }
}

/** Checks prefers-reduced-motion safely in both browser and headless Node contexts. */
export function prefersReducedMotion() {
  return Boolean(globalThis.matchMedia && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Coordinates 5-beat impact feel: hit-stop (freezes simDt while particles & camera continue), trauma-squared
 * harmonic camera shake (rotation > translation, zero raw jitter), volume-preserving squash-and-stretch, and
 * self-restoring emissive hit flashes.
 */
export class JuiceDirector {
  constructor(opts = {}) {
    this._trauma = 0;
    this._traumaDecay = opts.traumaDecay ?? 2.3;
    this._maxTranslate = opts.maxTranslate ?? 0.16;
    this._maxRoll = opts.maxRoll ?? 0.032;
    this._hitStopLeft = 0;
    this._dirX = 0;
    this._dirY = -1;
    this._phase = 0;
    this._flashes = [];
    this._reducedMotion = opts.reducedMotion ?? null;
    this._frameOut = { simDt: 0, vfxDt: 0, offsetX: 0, offsetY: 0, roll: 0, trauma: 0 };
  }

  triggerHit(opts = {}) {
    const reduced = this._reducedMotion !== null ? this._reducedMotion : prefersReducedMotion();
    const tAdd = (opts.trauma ?? 0.42) * (reduced ? 0.2 : 1);
    this._trauma = Math.min(1, this._trauma + tAdd);
    const hs = Math.min(opts.hitStop ?? 0.05, 0.12) * (reduced ? 0.35 : 1);
    if (hs > this._hitStopLeft) this._hitStopLeft = hs;
    if (opts.dirX !== undefined) this._dirX = opts.dirX;
    if (opts.dirY !== undefined) this._dirY = opts.dirY;
  }

  flashEmissive(mesh, colorHex = 0xffffff, durationSec = 0.075, intensity = 1.6) {
    if (!mesh || !mesh.material || !mesh.material.emissive) return;
    if (this._reducedMotion === true || (this._reducedMotion === null && prefersReducedMotion())) return;
    const mat = mesh.material;
    let entry = null;
    for (let i = 0; i < this._flashes.length; i++) {
      if (this._flashes[i].mat === mat) { entry = this._flashes[i]; break; }
    }
    if (!entry) {
      entry = {
        mat,
        origHex: mat.emissive.getHex(),
        origIntensity: mat.emissiveIntensity ?? 1,
        left: 0,
      };
      this._flashes.push(entry);
    }
    mat.emissive.setHex(colorHex);
    mat.emissiveIntensity = intensity;
    entry.left = Math.max(entry.left, durationSec);
  }

  clearFlashes() {
    for (let i = 0; i < this._flashes.length; i++) {
      const f = this._flashes[i];
      f.mat.emissive.setHex(f.origHex);
      f.mat.emissiveIntensity = f.origIntensity;
    }
    this._flashes.length = 0;
  }

  reset() {
    this._trauma = 0;
    this._hitStopLeft = 0;
    this._phase = 0;
    this.clearFlashes();
  }

  stepFrame(rawDt) {
    const dt = Math.min(Math.max(rawDt || 0, 0), 0.05);
    this._phase += dt * 39;
    this._trauma = Math.max(0, this._trauma - dt * this._traumaDecay);

    for (let i = this._flashes.length - 1; i >= 0; i--) {
      const f = this._flashes[i];
      f.left -= dt;
      if (f.left <= 0) {
        f.mat.emissive.setHex(f.origHex);
        f.mat.emissiveIntensity = f.origIntensity;
        this._flashes.splice(i, 1);
      }
    }

    const shake = this._trauma * this._trauma;
    const nX = Math.sin(this._phase * 1.13) * 0.55 + Math.cos(this._phase * 2.17) * 0.45;
    const nY = Math.cos(this._phase * 1.29) * 0.55 + Math.sin(this._phase * 1.91) * 0.45;
    const nR = Math.sin(this._phase * 0.97);

    this._frameOut.vfxDt = dt;
    this._frameOut.trauma = this._trauma;
    this._frameOut.offsetX = (this._dirX * 0.45 + nX * 0.55) * shake * this._maxTranslate;
    this._frameOut.offsetY = (this._dirY * 0.45 + nY * 0.55) * shake * this._maxTranslate;
    this._frameOut.roll = nR * shake * this._maxRoll;

    if (this._hitStopLeft > 0) {
      this._hitStopLeft = Math.max(0, this._hitStopLeft - dt);
      this._frameOut.simDt = 0;
    } else {
      this._frameOut.simDt = dt;
    }
    return this._frameOut;
  }
}

/** Volume-preserving squash-and-stretch helper: when Y stretches, X and Z narrow by 1 / sqrt(Y). */
export function applySquashStretch(target, scaleY, baseScale = 1) {
  const sy = Math.max(0.35, Math.min(2.2, scaleY));
  const xz = 1 / Math.sqrt(sy);
  target.scale.set(xz * baseScale, sy * baseScale, xz * baseScale);
  return target.scale;
}

/**
 * Zero-allocation GPU InstancedMesh particle ring-buffer pool (1 draw call for all bursts, sparks, confetti, puffs).
 */
export class InstancedBurstPool {
  constructor(THREE, scene, opts = {}) {
    this._THREE = THREE;
    this._cap = opts.capacity || 128;
    this._rng = createSeededRng(opts.seed || 4201);
    const geo = opts.geometry || new THREE.OctahedronGeometry(opts.baseRadius ?? 0.14, 0);
    const mat = opts.material || new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: opts.opacity ?? 0.92,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: !opts.additive,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, this._cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this._life = new Float32Array(this._cap);
    this._maxLife = new Float32Array(this._cap);
    this._pos = new Float32Array(this._cap * 3);
    this._vel = new Float32Array(this._cap * 3);
    this._size = new Float32Array(this._cap);
    this._grav = new Float32Array(this._cap);
    this._cursor = 0;
    this._active = 0;

    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();
    this._zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < this._cap; i++) {
      this.mesh.setMatrixAt(i, this._zeroMat);
      this.mesh.setColorAt(i, this._color.setHex(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    if (scene) scene.add(this.mesh);
  }

  getActiveCount() { return this._active; }

  emitBurst(x, y, z, opts = {}) {
    const count = Math.min(opts.count ?? 14, this._cap);
    const speedMin = opts.speedMin ?? 2.2;
    const speedMax = opts.speedMax ?? 6.0;
    const upBias = opts.upBias ?? 2.6;
    const lifeMin = opts.lifeMin ?? 0.28;
    const lifeMax = opts.lifeMax ?? 0.56;
    const size = opts.size ?? 1.0;
    const gravity = opts.gravity ?? -11.0;
    const colors = opts.colors || [0xffe066, 0xff7b54, 0xffffff];

    for (let k = 0; k < count; k++) {
      const i = this._cursor;
      this._cursor = (this._cursor + 1) % this._cap;
      const a = this._rng() * Math.PI * 2;
      const spd = lerp(speedMin, speedMax, this._rng());
      const spread = 0.4 + this._rng() * 0.6;
      const i3 = i * 3;
      this._pos[i3] = x;
      this._pos[i3 + 1] = y;
      this._pos[i3 + 2] = z;
      this._vel[i3] = Math.cos(a) * spd * spread;
      this._vel[i3 + 1] = upBias + this._rng() * spd * 0.65;
      this._vel[i3 + 2] = Math.sin(a) * spd * spread;
      const lt = lerp(lifeMin, lifeMax, this._rng());
      this._life[i] = lt;
      this._maxLife[i] = lt;
      this._size[i] = size * (0.65 + this._rng() * 0.7);
      this._grav[i] = gravity;
      const hex = colors[Math.floor(this._rng() * colors.length)];
      this.mesh.setColorAt(i, this._color.setHex(hex));
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(rawDt) {
    const dt = Math.min(Math.max(rawDt || 0, 0), 0.05);
    let alive = 0;
    let dirty = false;
    for (let i = 0; i < this._cap; i++) {
      if (this._life[i] <= 0) continue;
      dirty = true;
      this._life[i] -= dt;
      if (this._life[i] <= 0) {
        this._life[i] = 0;
        this.mesh.setMatrixAt(i, this._zeroMat);
        continue;
      }
      alive++;
      const i3 = i * 3;
      this._vel[i3 + 1] += this._grav[i] * dt;
      this._pos[i3] += this._vel[i3] * dt;
      this._pos[i3 + 1] += this._vel[i3 + 1] * dt;
      this._pos[i3 + 2] += this._vel[i3 + 2] * dt;

      const t = 1 - this._life[i] / this._maxLife[i];
      const sc = this._size[i] * (1 - easeInQuad(t));
      const spd = Math.hypot(this._vel[i3], this._vel[i3 + 1], this._vel[i3 + 2]);
      const stretch = Math.min(2.4, 1 + spd * 0.12);
      this._dummy.position.set(this._pos[i3], this._pos[i3 + 1], this._pos[i3 + 2]);
      this._dummy.rotation.set(t * 5, i * 0.7, t * 4);
      this._dummy.scale.set(sc, sc * stretch, sc);
      this._dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this._dummy.matrix);
    }
    this._active = alive;
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    if (this.mesh.parent) this.mesh.parent.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/**
 * Pooled ground/impact shockwave rings using fwidth(d) anti-aliased SDF edges so thin rings never shimmer on phones.
 */
export class ShockwaveRingPool {
  constructor(THREE, scene, opts = {}) {
    this._cap = opts.capacity || 8;
    const geo = new THREE.PlaneGeometry(2, 2);
    geo.rotateX(-Math.PI / 2);
    this._slots = [];
    for (let i = 0; i < this._cap; i++) {
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(0xfff0a6) },
          uProgress: { value: 1 },
          uOpacity: { value: 0 },
        },
        vertexShader: 'varying vec2 vUv;\nvoid main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          precision mediump float;
          uniform vec3 uColor; uniform float uProgress; uniform float uOpacity;
          varying vec2 vUv;
          void main() {
            float d = length(vUv);
            float r = mix(0.15, 0.92, uProgress);
            float w = mix(0.14, 0.035, uProgress);
            float fw = max(fwidth(d), 0.008);
            float ring = 1.0 - smoothstep(w - fw, w + fw, abs(d - r));
            float a = ring * uOpacity * (1.0 - uProgress);
            if (a <= 0.004) discard;
            gl_FragColor = vec4(uColor, a);
          }
        `,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      if (scene) scene.add(mesh);
      this._slots.push({ mesh, mat, age: 0, dur: 0.32, maxScale: 2.2 });
    }
    this._cursor = 0;
  }

  spawn(x, y, z, opts = {}) {
    const s = this._slots[this._cursor];
    this._cursor = (this._cursor + 1) % this._cap;
    s.age = 0;
    s.dur = opts.duration ?? 0.3;
    s.maxScale = opts.radius ?? 2.2;
    s.mat.uniforms.uColor.value.setHex(opts.color ?? 0xfff0a6);
    s.mat.uniforms.uProgress.value = 0;
    s.mat.uniforms.uOpacity.value = Math.min(opts.opacity ?? 0.65, 0.72);
    s.mesh.position.set(x, y + 0.03, z);
    s.mesh.scale.setScalar(s.maxScale);
    s.mesh.visible = true;
  }

  update(rawDt) {
    const dt = Math.min(Math.max(rawDt || 0, 0), 0.05);
    for (let i = 0; i < this._slots.length; i++) {
      const s = this._slots[i];
      if (!s.mesh.visible) continue;
      s.age += dt;
      const p = clamp01(s.age / s.dur);
      s.mat.uniforms.uProgress.value = easeOutExpo(p);
      if (p >= 1) s.mesh.visible = false;
    }
  }

  dispose() {
    for (let i = 0; i < this._slots.length; i++) {
      const s = this._slots[i];
      if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
      s.mat.dispose();
    }
    if (this._slots[0]) this._slots[0].mesh.geometry.dispose();
  }
}

/** One-call 5-beat impact helper tying hit-stop, trauma shake, emissive flash, sparks, shockwave, and audio cue. */
export function spawnImpact5Beat(ctx, pos, opts = {}) {
  if (ctx.juice) {
    ctx.juice.triggerHit({
      trauma: opts.trauma ?? 0.45,
      hitStop: opts.hitStop ?? 0.05,
      dirX: opts.dirX ?? 0,
      dirY: opts.dirY ?? -1,
    });
    if (opts.targetMesh) ctx.juice.flashEmissive(opts.targetMesh, opts.flashColor ?? 0xffffff, opts.flashDuration ?? 0.075);
  }
  if (ctx.burstPool) ctx.burstPool.emitBurst(pos.x, pos.y, pos.z, opts.burst || { count: 16 });
  if (ctx.ringPool) ctx.ringPool.spawn(pos.x, pos.y, pos.z, opts.ring || { radius: 2.0 });
  if (ctx.audio && typeof ctx.audio.playPreset === 'function') ctx.audio.playPreset(opts.sfx || 'impact');
}

/**
 * Priority + cooldown queue for short (0.6-2.0 s) non-blocking cinematic camera/vignette beats so moments never pile
 * up in the core loop and never draw opaque letterbox bars over HUD corner controls.
 */
export class CinematicBeatQueue {
  constructor(opts = {}) {
    this._cooldownSec = opts.cooldownSec ?? 1.8;
    this._maxVignette = Math.min(opts.maxVignette ?? 0.12, 0.12);
    this._active = null;
    this._pending = null;
    this._cooldown = 0;
    this._state = { active: false, id: null, timeScale: 1, vignetteAlpha: 0, cameraWeight: 0, focus: null };
  }

  enqueue(beat) {
    const norm = {
      id: beat.id || 'beat',
      priority: beat.priority ?? 1,
      duration: Math.max(0.6, Math.min(2.0, beat.duration ?? 1.1)),
      slowMo: Math.max(0.35, Math.min(1.0, beat.slowMo ?? 0.72)),
      focus: beat.focus || null,
      age: 0,
    };
    if (!this._active && this._cooldown <= 0) {
      this._active = norm;
      return true;
    }
    if (this._active && norm.priority > this._active.priority) {
      this._active = norm;
      this._pending = null;
      return true;
    }
    if (!this._pending || norm.priority > this._pending.priority) {
      this._pending = norm;
      return true;
    }
    return false;
  }

  reset() {
    this._active = null;
    this._pending = null;
    this._cooldown = 0;
    this._state.active = false;
    this._state.id = null;
    this._state.timeScale = 1;
    this._state.vignetteAlpha = 0;
    this._state.cameraWeight = 0;
    this._state.focus = null;
  }

  step(rawDt) {
    const dt = Math.min(Math.max(rawDt || 0, 0), 0.05);
    if (!this._active) {
      if (this._cooldown > 0) this._cooldown = Math.max(0, this._cooldown - dt);
      if (this._cooldown <= 0 && this._pending) {
        this._active = this._pending;
        this._pending = null;
      }
    }
    if (!this._active) {
      this._state.active = false;
      this._state.id = null;
      this._state.timeScale = 1;
      this._state.vignetteAlpha = 0;
      this._state.cameraWeight = 0;
      this._state.focus = null;
      return this._state;
    }

    this._active.age += dt;
    const p = clamp01(this._active.age / this._active.duration);
    const env = pulseEnvelope(p, 0, 0.2, 0.72, 1);
    this._state.active = true;
    this._state.id = this._active.id;
    this._state.timeScale = lerp(1, this._active.slowMo, env);
    this._state.vignetteAlpha = env * this._maxVignette;
    this._state.cameraWeight = env;
    this._state.focus = this._active.focus;

    if (p >= 1) {
      this._active = null;
      this._cooldown = this._cooldownSec;
    }
    return this._state;
  }
}
