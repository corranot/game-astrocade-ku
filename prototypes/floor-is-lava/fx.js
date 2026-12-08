/**
 * Floor is Lava — pooled particles (one InstancedMesh) and a tiny procedural SFX synth.
 * Zero allocation per frame: particles live in fixed typed arrays.
 */

/** Pooled burst particles drawn with a single InstancedMesh. */
export class Bursts {
  constructor(THREE, scene, max = 160) {
    this.T = THREE; this.max = max;
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.08, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3);
    this.life = new Float32Array(max); this.size = new Float32Array(max); this.grav = new Float32Array(max);
    this.next = 0; this.m4 = new THREE.Matrix4(); this.col = new THREE.Color();
    for (let i = 0; i < max; i++) this.mesh.setColorAt(i, this.col.set(0xffffff));
  }
  /** Emit n particles at (x,y,z) with colour, speed, upward bias and gravity. */
  emit(x, y, z, n, color, speed = 3, up = 2, grav = 9, size = 1) {
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % this.max;
      const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.6);
      this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
      this.v[i * 3] = Math.cos(a) * s; this.v[i * 3 + 1] = up * (0.5 + Math.random()); this.v[i * 3 + 2] = Math.sin(a) * s;
      this.life[i] = 0.5 + Math.random() * 0.4; this.size[i] = size; this.grav[i] = grav;
      this.mesh.setColorAt(i, this.col.set(color));
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
  /** Advance and upload. */
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.m4.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m4); continue; }
      this.life[i] -= dt;
      this.v[i * 3 + 1] -= this.grav[i] * dt;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      const s = Math.max(0, Math.min(1, this.life[i] * 2)) * this.size[i];
      this.m4.makeScale(s, s, s).setPosition(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]);
      this.mesh.setMatrixAt(i, this.m4);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Procedural SFX through a master limiter; starts on the first press (autoplay rule). */
export class Sfx {
  constructor() { this.ctx = null; this.master = null; this.muted = false; }
  /** Create the audio graph on a user gesture. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    const lim = this.ctx.createDynamicsCompressor();
    lim.threshold.value = -6; lim.ratio.value = 12;
    this.master = this.ctx.createGain(); this.master.gain.value = 1.0;
    this.master.connect(lim); lim.connect(this.ctx.destination);
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; document.hidden ? this.ctx.suspend() : this.ctx.resume(); });
  }
  tone(type, f0, f1, dur, vol = 0.35, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, vol = 0.3, freq = 1800) {
    if (!this.ctx || this.muted) return;
    const n = Math.floor(this.ctx.sampleRate * dur), buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.buffer = buf; s.connect(f); f.connect(g); g.connect(this.master); s.start();
  }
  jump() { this.tone('square', 260 * (0.95 + Math.random() * 0.1), 620, 0.16, 0.18); }
  land() { this.tone('sine', 180, 70, 0.12, 0.4); }
  star(combo = 0) { const f = [523, 587, 659, 784, 880][combo % 5]; this.tone('triangle', f, f * 2, 0.18, 0.3); }
  sizzle() { this.noise(0.5, 0.4, 2600); this.tone('sawtooth', 500, 160, 0.35, 0.15); }
  win() { [523, 659, 784, 1046].forEach((f, i) => this.tone('triangle', f, f, 0.22, 0.3, i * 0.11)); }
  tick() { this.tone('sine', 880, 880, 0.06, 0.2); }
}
