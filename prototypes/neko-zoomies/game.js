// NEKO ZOOMIES: The Great Toyroom Caper — 3D toyroom sandbox for kids: play Mochi the calico kitten, pounce and
// swipe toys off the furniture for combos, collect glowing yarn orbs, fill the Purr-Meter for MEGA ZOOMIES, climb from
// the rug to the cloud mobiles for golden fish, and earn five costumes. No fail states. Three.js (global THREE);
// every model, texture and sound is made in code.
// Sections: helpers · AudioEngine · Particles · WorldBuilder · collision · PhysicsProps · CatController · CameraRig ·
// Orbs · Dominoes · PawPrints · Ribbon · UIManager · Game (loop, rules, save, quality) · run().

import { advanceWelcomePounce, mergePlayerSave } from './welcome-logic.mjs';
import { fillDefaults } from './config-defaults.js';

const LANGS = ['en', 'ar', 'es', 'fr', 'vi', 'hi', 'bn', 'id'];
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** Times a fixed bit of math (best of 3, about 1.5 ms on a desktop, 6 on a mid phone, 15 on a low-end one) so a slow
 *  phone starts in its light quality tier before the first shader compiles, instead of stepping down mid-play. */
function cpuBenchMs() {
  let best = 1e9, x = 0;
  for (let k = 0; k < 3; k++) { const t = performance.now(); for (let i = 0; i < 60000; i++) x += Math.sqrt(i * 1.3) * Math.sin(i); best = Math.min(best, performance.now() - t); }
  return x === 0.5 ? 0 : best;
}
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const angDiff = (a, b) => ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI;

/** First supported language in the device list, else English. */
function detectLang(list) {
  for (const l of list || []) { const b = String(l || '').toLowerCase().split('-')[0]; if (LANGS.includes(b)) return b; }
  return 'en';
}

const buzz = (kind) => { try { lib.haptics.play(kind); } catch (e) { /* no vibration here */ } };
const CONFETTI = ['#ff6f91', '#6ac8ff', '#ffd23f', '#7fe08a', '#b28dff', '#ff9f43'];
const BACK_ITEMS = ['wings', 'jetpack'];

// ---------------------------------------------------------------- icons (SVG, same on every phone)
const SVG = {
  star: '<svg viewBox="0 0 64 64"><path d="M32 5l8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 24l19-2z" fill="#ffd23f" stroke="#c77800" stroke-width="4" stroke-linejoin="round"/></svg>',
  yarn: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="25" fill="#ff6fa8" stroke="#b62d68" stroke-width="4"/><path d="M12 26c10 2 24 14 28 28M17 44c8-12 18-22 34-24M24 10c10 8 22 20 28 36" stroke="#b62d68" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M44 8l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#ffe27a" stroke="#c77800" stroke-width="2"/></svg>',
  sound: '<svg viewBox="0 0 64 64"><path d="M10 24h10l14-12v40L20 40H10z" fill="#4a2a3a"/><path d="M42 22c5 5 5 15 0 20M48 16c9 9 9 23 0 32" stroke="#4a2a3a" stroke-width="5" fill="none" stroke-linecap="round"/></svg>',
  mute: '<svg viewBox="0 0 64 64"><path d="M10 24h10l14-12v40L20 40H10z" fill="#4a2a3a"/><path d="M42 24l16 16M58 24L42 40" stroke="#e0435f" stroke-width="5" stroke-linecap="round"/></svg>',
  cam: '<svg viewBox="0 0 64 64"><rect x="8" y="20" width="48" height="32" rx="8" fill="#4a2a3a"/><path d="M22 20l4-8h12l4 8z" fill="#4a2a3a"/><circle cx="32" cy="36" r="10" fill="#fff"/><path d="M27 36a5 5 0 1 1 5 5" stroke="#4a2a3a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M33 44l-4-3 4-3z" fill="#4a2a3a"/></svg>',
  paw: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="42" rx="14" ry="12" fill="#ff8fb3"/><circle cx="14" cy="28" r="6.5" fill="#ff8fb3"/><circle cx="24" cy="17" r="6.5" fill="#ff8fb3"/><circle cx="40" cy="17" r="6.5" fill="#ff8fb3"/><circle cx="50" cy="28" r="6.5" fill="#ff8fb3"/></svg>',
  swipe: '<svg viewBox="0 0 64 64"><path d="M10 18c14-8 34-4 42 12M12 32c12-6 28-4 36 8M16 46c10-4 20-2 28 4" stroke="#ff7a3d" stroke-width="6" fill="none" stroke-linecap="round"/></svg>',
  face: '<svg viewBox="0 0 64 64"><path d="M10 26L12 6l14 10zM54 26L52 6 38 16z" fill="#f5a04a" stroke="#4a2a3a" stroke-width="3" stroke-linejoin="round"/><ellipse cx="32" cy="36" rx="24" ry="22" fill="#fff8ee" stroke="#4a2a3a" stroke-width="3"/><circle cx="20" cy="24" r="8" fill="#f5a04a"/><circle cx="46" cy="22" r="6" fill="#5a4038"/><circle cx="23" cy="36" r="4" fill="#4a2a3a"/><circle cx="41" cy="36" r="4" fill="#4a2a3a"/><circle cx="24.4" cy="34.6" r="1.4" fill="#fff"/><circle cx="42.4" cy="34.6" r="1.4" fill="#fff"/><path d="M29 43h6l-3 3z" fill="#ff7a9c"/></svg>',
  dot: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="#ff2d4a" opacity=".35"/><circle cx="32" cy="32" r="12" fill="#ff2d4a"/></svg>',
  bubble: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#bfeaff" stroke="#3d9ad9" stroke-width="4"/><path d="M20 26c2-6 8-10 14-10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></svg>',
  fish: '<svg viewBox="0 0 64 64"><path d="M6 32c8-13 22-18 34-14l14-9-3 23 3 23-14-9C28 50 14 45 6 32z" fill="#ffb11f" stroke="#a65a00" stroke-width="4" stroke-linejoin="round"/><circle cx="20" cy="29" r="4" fill="#4a2a3a"/></svg>',
  shark: '<svg viewBox="0 0 64 64"><path d="M30 6c10 10 16 24 16 40H14c2-14 8-28 16-40z" fill="#6f9fc8" stroke="#2d5478" stroke-width="3.5" stroke-linejoin="round"/><path d="M6 46h52v6a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill="#8fc0e6" stroke="#2d5478" stroke-width="3.5"/></svg>',
  wizard: '<svg viewBox="0 0 64 64"><path d="M32 4L18 46h28z" fill="#7a5cff" stroke="#3d2a8a" stroke-width="3" stroke-linejoin="round"/><ellipse cx="32" cy="48" rx="24" ry="7" fill="#5b3fd8" stroke="#3d2a8a" stroke-width="3"/><path d="M30 22l2-5 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3z" fill="#ffe27a"/></svg>',
  wings: '<svg viewBox="0 0 64 64"><path d="M32 30C22 6 4 10 8 26c2 8 14 10 24 6zM32 30C42 6 60 10 56 26c-2 8-14 10-24 6z" fill="#7fd8ff" stroke="#2c88c0" stroke-width="3"/><path d="M32 32c-8 4-18 10-14 18 3 5 11 1 14-10 3 11 11 15 14 10 4-8-6-14-14-18z" fill="#ff9ef0" stroke="#c0459f" stroke-width="3"/></svg>',
  crown: '<svg viewBox="0 0 64 64"><path d="M8 46l4-28 12 12 8-18 8 18 12-12 4 28z" fill="#ffd23f" stroke="#b07a00" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="38" r="4.5" fill="#ff4d7a"/><rect x="8" y="46" width="48" height="7" rx="2" fill="#ffb11f" stroke="#b07a00" stroke-width="3"/></svg>',
  jetpack: '<svg viewBox="0 0 64 64"><path d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" fill="#ff5d6c" stroke="#8a2030" stroke-width="3.5" stroke-linejoin="round"/><circle cx="32" cy="22" r="6" fill="#bfeaff" stroke="#8a2030" stroke-width="3"/><path d="M20 30l-10 12h12zM44 30l10 12H42z" fill="#3bb6ff" stroke="#8a2030" stroke-width="3" stroke-linejoin="round"/><path d="M26 40h12l-6 20z" fill="#ffb11f" stroke="#c75a00" stroke-width="3" stroke-linejoin="round"/></svg>',
};

// ---------------------------------------------------------------- AudioEngine
/** All sound is synthesised with Web Audio; the context starts on the first gesture. */
class AudioEngine {
  constructor() { this.ctx = null; this.muted = false; this.next = 0; this.step = 0; this.mel = 5; this.bar = 0; this.fever = false; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
    this.master.connect(comp); comp.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.85; this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = 0.15; this.mus.connect(this.master);
    const n = c.createBuffer(1, Math.floor(c.sampleRate * 0.6), c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = n;
    this.next = c.currentTime + 0.15;
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.04); }
  suspend(hidden) { if (!this.ctx) return; (hidden ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  get live() { return !!this.ctx && !this.muted && this.ctx.state === 'running'; }
  close() { if (this.ctx) this.ctx.close().catch(() => {}); this.ctx = null; }
  /** One enveloped oscillator, optional pitch glide and low-pass. */
  osc(type, f0, f1, t, dur, vol, out, lp) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.9);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); node = f; }
    node.connect(g); g.connect(out || this.sfx); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  noise(t, dur, vol, type, freq, q, f1) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.05);
  }
  /** Kitten meow: two detuned voices sweep up then down through a warm low-pass. */
  meow() {
    if (!this.live) return;
    const c = this.ctx, t = c.currentTime, p = rand(0.92, 1.1), d = rand(0.42, 0.55);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5;
    f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2600, t + 0.12); f.frequency.exponentialRampToValueAtTime(700, t + d);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.04); g.gain.setValueAtTime(0.3, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    f.connect(g); g.connect(this.sfx);
    for (const [type, det, v] of [['sawtooth', 1, 0.5], ['triangle', 1.006, 0.9]]) {
      const o = c.createOscillator(), og = c.createGain(); o.type = type; og.gain.value = v;
      o.frequency.setValueAtTime(520 * p * det, t); o.frequency.linearRampToValueAtTime(880 * p * det, t + 0.13); o.frequency.exponentialRampToValueAtTime(470 * p * det, t + d);
      o.connect(og); og.connect(f); o.start(t); o.stop(t + d + 0.05);
    }
  }
  thud(k) { if (!this.live) return; const t = this.ctx.currentTime, v = clamp(k, 0.15, 1); this.osc('sine', rand(130, 160), 60, t, 0.16, 0.35 * v); this.noise(t, 0.09, 0.22 * v, 'lowpass', 500, 1); }
  /** Marimba note n on the pentatonic ladder (rises with the combo). */
  chime(n) {
    if (!this.live) return;
    const sc = [0, 2, 4, 7, 9], o = Math.floor(n / 5), f = 523.25 * Math.pow(2, (sc[((n % 5) + 5) % 5] + 12 * Math.min(o, 2)) / 12), t = this.ctx.currentTime;
    this.osc('sine', f, f, t, 0.5, 0.28); this.osc('sine', f * 4, f * 4, t, 0.12, 0.06);
  }
  pop() { if (!this.live) return; const t = this.ctx.currentTime; this.osc('sine', 420, 1350, t, 0.11, 0.35); this.osc('triangle', 900, 1800, t + 0.05, 0.12, 0.15); }
  boing(k) { if (!this.live) return; const t = this.ctx.currentTime, b = rand(0.9, 1.1) * (k || 1); const o = this.osc('sine', 160 * b, 520 * b, t, 0.42, 0.33); const l = this.ctx.createOscillator(), lg = this.ctx.createGain(); l.frequency.value = 22; lg.gain.value = 40; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 0.45); }
  squeak() { if (!this.live) return; const t = this.ctx.currentTime; this.osc('square', 1100, 1900, t, 0.12, 0.12, null, 2600); this.osc('square', 1800, 1000, t + 0.12, 0.16, 0.12, null, 2600); }
  swish() { if (!this.live) return; this.noise(this.ctx.currentTime, 0.18, 0.18, 'bandpass', 600, 2, 3200); }
  splash() { if (!this.live) return; const t = this.ctx.currentTime; this.noise(t, 0.45, 0.32, 'lowpass', 2400, 0.7, 400); this.osc('sine', 300, 900, t, 0.1, 0.12); }
  rustle() { if (!this.live) return; this.noise(this.ctx.currentTime, 0.3, 0.16, 'highpass', 2500, 0.5); }
  snore() { if (!this.live) return; const t = this.ctx.currentTime; this.osc('sawtooth', 70, 90, t, 0.6, 0.08, null, 350); }
  fanfare() { if (!this.live) return; const t = this.ctx.currentTime; [0, 4, 7, 12, 16].forEach((s, i) => { const f = 523.25 * Math.pow(2, s / 12); this.osc('triangle', f, f, t + i * 0.09, 0.45, 0.2); this.osc('sine', f * 2, f * 2, t + i * 0.09, 0.3, 0.07); }); }
  sparkle() { if (!this.live) return; const t = this.ctx.currentTime; for (let i = 0; i < 4; i++) { const f = 1568 * Math.pow(2, i * 4 / 12); this.osc('sine', f, f, t + i * 0.05, 0.25, 0.08); } }
  /** Generative pentatonic kalimba: a random walk melody over a four-chord bass, scheduled ahead. */
  music() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx, beat = 60 / (this.fever ? 138 : 104) / 2;
    if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.25) {
      const t = this.next, s = this.step % 8, roots = [130.81, 110, 87.31, 98];
      if (s === 0) this.bar++;
      const root = roots[this.bar % 4];
      if (s === 0 || s === 4) this.kal(root, t, 0.22, 1.2);
      const dense = (Math.floor(this.bar / 8) % 3) === 1 ? 0.8 : 0.6;
      if (s === 0 || Math.random() < dense) {
        this.mel = clamp(this.mel + pick([-2, -1, -1, 1, 1, 2, 0]), 0, 9);
        const sc = [0, 2, 4, 7, 9], f = 392 * Math.pow(2, (sc[this.mel % 5] + 12 * Math.floor(this.mel / 5)) / 12);
        this.kal(f, t, 0.16, 0.9);
        if (Math.random() < 0.12) this.kal(f * 2, t + beat * 0.5, 0.06, 0.6);
      }
      // plucked off-beat bass, and the lead line during the fever
      if (s === 2 || s === 6) this.osc('triangle', root * 2, root * 2, t, 0.12, 0.1, this.mus, 900);
      if (this.fever && s % 2 === 0) this.lead(t);
      this.next += beat; this.step++;
    }
  }
  kal(f, t, v, dur) { this.osc('sine', f, f, t, dur, v, this.mus); this.osc('triangle', f * 3.01, f * 3.01, t, dur * 0.25, v * 0.18, this.mus); }
  /** One key of the floor piano: a soft struck tone with two overtones. */
  piano(f) { if (!this.live) return; const t = this.ctx.currentTime; this.osc('triangle', f, f, t, 0.9, 0.3); this.osc('sine', f * 2, f * 2, t, 0.5, 0.1); this.osc('sine', f * 3, f * 3, t, 0.2, 0.04); }
  /** Wooden marimba clack for tumbling blocks: a random pentatonic bar with a bright knock on top. */
  clack(k) {
    if (!this.live) return;
    const t = this.ctx.currentTime, v = clamp(k, 0.2, 1), f = 392 * Math.pow(2, pick([0, 2, 4, 7, 9, 12]) / 12);
    this.osc('sine', f, f, t, 0.3, 0.3 * v); this.osc('sine', f * 3.9, f * 3.9, t, 0.07, 0.1 * v); this.noise(t, 0.03, 0.12 * v, 'bandpass', 1800, 2);
  }
  /** Short questioning chirp. */
  mrrp() { if (!this.live) return; const t = this.ctx.currentTime, p = rand(0.95, 1.15); this.osc('triangle', 430 * p, 840 * p, t, 0.2, 0.3, null, 2400); this.osc('sawtooth', 432 * p, 846 * p, t, 0.2, 0.1, null, 1800); }
  /** Purr: a low rattle switched on and off 24 times a second. */
  purr() {
    if (!this.live) return;
    const c = this.ctx, t = c.currentTime, o = this.osc('sawtooth', 52, 48, t, 1.3, 0.2, null, 260);
    const l = c.createOscillator(), lg = c.createGain(); l.type = 'square'; l.frequency.value = 24; lg.gain.value = 14; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + 1.35);
  }
  /** Bright lead line that joins the music during MEGA ZOOMIES. */
  lead(t) {
    const sc = [0, 2, 4, 7, 9], n = (this.step * 3 + this.bar) % 10, f = 783.99 * Math.pow(2, (sc[n % 5] + 12 * Math.floor(n / 5)) / 12);
    this.osc('square', f, f, t, 0.13, 0.05, this.mus, 2600);
  }
}

// ---------------------------------------------------------------- Particles
/** One pooled point cloud: stars, hearts, dust, confetti, sun motes. */
class Particles {
  constructor(scene, n) {
    this.n = n; this.limit = n; this.i = 0;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.c = new Float32Array(n * 3);
    this.s = new Float32Array(n); this.a = new Float32Array(n); this.k = new Float32Array(n);
    this.life = new Float32Array(n); this.max = new Float32Array(n); this.size0 = new Float32Array(n); this.g = new Float32Array(n);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('pcol', new THREE.BufferAttribute(this.c, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('psize', new THREE.BufferAttribute(this.s, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('palpha', new THREE.BufferAttribute(this.a, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('pkind', new THREE.BufferAttribute(this.k, 1));
    this.geo = geo;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { scale: { value: 600 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec3 pcol; attribute float psize; attribute float palpha; attribute float pkind; varying vec3 vC; varying float vA; varying float vK; uniform float scale;\nvoid main(){ vC=pcol; vA=palpha; vK=pkind; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=psize*scale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vC; varying float vA; varying float vK;\nvoid main(){ vec2 q=gl_PointCoord*2.0-1.0; float r=length(q); float a=atan(q.y,q.x); float lim = (vK>0.5 && vK<1.5) ? 0.5+0.5*pow(abs(cos(a*2.5+1.57)),2.0) : 1.0; float d=r/lim; if(vK>1.5 && vK<2.5){ vec2 h=vec2(q.x*1.2,-q.y*1.2+0.1); float e=dot(h,h)-1.0; d = (e*e*e-h.x*h.x*h.y*h.y*h.y)<0.0 ? 0.5 : 2.0; } if(vK>2.5) d=max(abs(q.x),abs(q.y)*1.7); float al=smoothstep(1.0,0.75,d)*vA; if(al<0.01) discard; vec3 col=mix(vC, vec3(1.0), (1.0-d)*0.35*step(0.5,vK)); gl_FragColor=vec4(col,al);\n#include <colorspace_fragment>\n}',
    });
    this.pts = new THREE.Points(geo, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5;
    scene.add(this.pts);
    this.col = new THREE.Color();
  }
  /** kind 0 = soft round, 1 = star, 2 = heart, 3 = confetti. */
  emit(x, y, z, count, o) {
    const n = Math.min(count, Math.ceil(count * this.limit / this.n));
    for (let j = 0; j < n; j++) {
      const i = this.i; this.i = (this.i + 1) % this.n;
      const sp = o.speed || 3, a = Math.random() * TAU, up = o.up != null ? o.up : 2;
      this.p[i * 3] = x + rand(-1, 1) * (o.spread || 0.2); this.p[i * 3 + 1] = y + rand(0, 1) * (o.spreadY || 0.1); this.p[i * 3 + 2] = z + rand(-1, 1) * (o.spread || 0.2);
      const h = sp * rand(0.3, 1);
      this.v[i * 3] = Math.cos(a) * h; this.v[i * 3 + 1] = up * rand(0.5, 1.3); this.v[i * 3 + 2] = Math.sin(a) * h;
      this.col.set(Array.isArray(o.color) ? pick(o.color) : o.color || '#ffffff');
      this.c[i * 3] = this.col.r; this.c[i * 3 + 1] = this.col.g; this.c[i * 3 + 2] = this.col.b;
      this.max[i] = this.life[i] = (o.life || 0.8) * rand(0.7, 1.2); this.size0[i] = (o.size || 0.25) * rand(0.7, 1.3); this.g[i] = o.g != null ? o.g : 6; this.k[i] = o.kind || 0;
    }
    this.geo.attributes.pkind.needsUpdate = true;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { if (this.a[i] !== 0) { this.a[i] = 0; this.s[i] = 0; } continue; }
      this.life[i] -= dt;
      this.v[i * 3 + 1] -= this.g[i] * dt;
      const fr = Math.exp(-1.2 * dt); this.v[i * 3] *= fr; this.v[i * 3 + 2] *= fr;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      if (this.p[i * 3 + 1] < 0.03) { this.p[i * 3 + 1] = 0.03; this.v[i * 3 + 1] *= -0.3; }
      const t = this.life[i] / this.max[i];
      this.a[i] = Math.min(1, t * 3); this.s[i] = this.size0[i] * (0.4 + 0.6 * Math.min(1, t * 2));
    }
    const at = this.geo.attributes;
    at.position.needsUpdate = true; at.pcol.needsUpdate = true; at.psize.needsUpdate = true; at.palpha.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- WorldBuilder
/** Collects many static pieces into one vertex-coloured mesh (one draw call). */
class Batch {
  constructor() { this.parts = []; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.c = new THREE.Color(); }
  add(geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
    this.q.setFromEuler(this.e.set(rx || 0, ry || 0, rz || 0));
    this.m.compose(new THREE.Vector3(x, y, z), this.q, new THREE.Vector3(sx || 1, sy || 1, sz || 1));
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(this.m);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    this.c.set(color);
    for (let i = 0; i < n; i++) { col[i * 3] = this.c.r; col[i * 3 + 1] = this.c.g; col[i * 3 + 2] = this.c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
  }
  build(mat) {
    let n = 0; for (const g of this.parts) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let o = 0;
    for (const g of this.parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    this.parts = [];
    return new THREE.Mesh(geo, mat);
  }
}

/** Rounded rectangle path; older browsers have no ctx.roundRect. */
function rrect(g, x, y, w, h, r) {
  if (g.roundRect) { g.roundRect(x, y, w, h, r); return; }
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** Light tier: big painted textures are drawn at half size (a quarter of the upload and mip work on a slow phone). */
let TEX_K = 1;
function canvasTex(w, h, draw, repeat) {
  const k = w * h >= 65536 ? TEX_K : 1, cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  const g = cv.getContext('2d'); if (k !== 1) g.scale(k, k);
  draw(g, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

/** Builds the toyroom: meshes and colliders for every piece of furniture, the piano mat and the whale. */
class WorldBuilder {
  constructor(scene, cfg) {
    this.scene = scene; this.cfg = cfg;
    this.colliders = []; this.disposables = [];
    const G = this.G = {
      box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 24), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
      sph: new THREE.SphereGeometry(1, 20, 14), lo: new THREE.SphereGeometry(1, 10, 7), cone: new THREE.ConeGeometry(1, 1, 18), torus: new THREE.TorusGeometry(1, 0.12, 10, 32),
    };
    for (const k in G) this.disposables.push(G[k]);
    this.solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
    this.shellMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
    this.disposables.push(this.solidMat, this.shellMat);
    this.solid = new Batch(); this.shell = new Batch();
  }
  mat(o) { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.6 }, o)); this.disposables.push(m); return m; }
  /** Solid box collider + optional batched look. */
  box(x0, x1, y0, y1, z0, z1, color, opt) {
    const o = opt || {};
    const c = { x0, x1, y0, y1, z0, z1, bounce: o.bounce || null, tag: o.tag || null };
    if (!o.noCollide) this.colliders.push(c);
    if (color) (o.shell ? this.shell : this.solid).add(this.G.box, color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, 0, x1 - x0, y1 - y0, z1 - z0);
    return c;
  }
  cylc(x, z, r, y0, y1, opt) { const o = opt || {}; const c = { cyl: true, x, z, r, y0, y1, bounce: o.bounce || null, tag: o.tag || null }; this.colliders.push(c); return c; }
  addMesh(m, cast) { m.castShadow = cast !== false; m.receiveShadow = true; this.scene.add(m); return m; }


  build() {
    const S = this.solid, H = this.shell, G = this.G, RH = this.cfg.room.height, D = this.disposables;
    const plane = (w, h, mat, x, y, z, rx, ry) => {
      const g = new THREE.PlaneGeometry(w, h); D.push(g);
      const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); m.receiveShadow = true; this.scene.add(m);
      return m;
    };
    // ---- warm oak floor: planks with grain
    const floorTex = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#d9a066'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = ['#dca56b', '#d39a5e', '#e0ab72', '#cf9558'][i % 4]; g.fillRect(0, i * 64, w, 62);
        g.strokeStyle = 'rgba(110,60,20,.16)'; g.lineWidth = 1.5;
        for (let k = 0; k < 5; k++) { const y = i * 64 + 8 + k * 11; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 5, w * 0.6, y - 5, w, y); g.stroke(); }
        g.fillStyle = 'rgba(90,45,15,.3)'; g.fillRect(0, i * 64 + 62, w, 2); g.fillRect(((i * 197) % 400) + 40, i * 64, 2, 62);
      }
    }, [6, 6]);
    D.push(floorTex);
    plane(24.8, 24.8, this.mat({ map: floorTex, bumpMap: floorTex, bumpScale: 0.6, roughness: 0.55 }), 0, 0, 0, -Math.PI / 2);
    // ---- woven pastel rug
    const rugTex = canvasTex(512, 512, (g, w) => {
      const cols = ['#9fd8ef', '#fff3e0', '#ffb3c7', '#fff3e0', '#b8e6b0', '#fff3e0', '#ffd98a'];
      for (let i = 0; i < cols.length; i++) { g.fillStyle = cols[i]; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - i * 34, 0, TAU); g.fill(); }
      g.fillStyle = '#ffb3c7'; for (let a = 0; a < 24; a++) { g.beginPath(); g.arc(w / 2 + Math.cos(a / 24 * TAU) * 226, w / 2 + Math.sin(a / 24 * TAU) * 226, 9, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(120,80,60,.10)'; g.lineWidth = 1;
      for (let i = 0; i < w; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    });
    D.push(rugTex);
    const rugGeo = new THREE.CircleGeometry(5, 48); D.push(rugGeo);
    const rug = new THREE.Mesh(rugGeo, this.mat({ map: rugTex, bumpMap: rugTex, bumpScale: 0.4, roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.015, 2); rug.receiveShadow = true; this.scene.add(rug);

    // ---- walls with star-and-dot wallpaper, white skirting, coral rail
    const wallTex = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#fff1dc'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,214,170,.35)' : 'rgba(255,236,205,.5)'; g.fillRect(i * 64, 0, 64, h); }
      const pc = ['#ffb3c7', '#9fd8ef', '#ffd98a', '#b8e6b0', '#cdb8ff'];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const x = c * 128 + (r % 2 ? 96 : 32), y = r * 128 + 64; g.fillStyle = pc[(r * 3 + c) % 5];
        if ((r + c) % 2) { g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); }
        else { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, rr = k % 2 ? 9 : 21; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
      }
    });
    D.push(wallTex);
    const wallMat = (rep) => { const t = wallTex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, RH / 4); t.needsUpdate = true; D.push(t); return this.mat({ map: t, roughness: 0.92 }); };
    const wm = wallMat(6);
    plane(24, RH, wm, 0, RH / 2, -11.99, 0, 0); plane(24, RH, wm, 0, RH / 2, 11.99, 0, Math.PI);
    plane(24, RH, wm, -11.99, RH / 2, 0, 0, Math.PI / 2); plane(24, RH, wm, 11.99, RH / 2, 0, 0, -Math.PI / 2);
    const ceilMat = new THREE.MeshBasicMaterial({ color: 0xfff3e2 }); D.push(ceilMat);
    plane(24.8, 24.8, ceilMat, 0, RH, 0, Math.PI / 2).receiveShadow = false;
    this.box(-12.6, -12, 0, RH, -12.6, 12.6, null); this.box(12, 12.6, 0, RH, -12.6, 12.6, null);
    this.box(-12.6, 12.6, 0, RH, 12, 12.6, null); this.box(-12.6, 12.6, 0, RH, -12.6, -12, null);
    for (const [x, z, sx, sz] of [[0, -11.95, 24, 0.1], [0, 11.95, 24, 0.1], [-11.95, 0, 0.1, 24], [11.95, 0, 0.1, 24]]) {
      H.add(G.box, '#ffffff', x, 0.25, z, 0, 0, 0, sx, 0.5, sz); H.add(G.box, '#ffb3a0', x, 3.05, z, 0, 0, 0, sx, 0.16, sz);
    }
    // bunting along the back wall
    for (let i = 0; i < 16; i++) H.add(G.cone, CONFETTI[i % 6], -9 + i * 1.2, 8.5 - Math.sin(i / 15 * Math.PI) * 0.5, -11.9, Math.PI, Math.PI / 4, 0, 0.32, 0.6, 0.04);
    // ---- window on the left wall: bright panes and sun shafts
    H.add(G.box, '#ffffff', -11.94, 5.6, 5, 0, 0, 0, 0.1, 4.4, 5.4);
    H.add(G.box, '#ffffff', -11.84, 5.6, 5, 0, 0, 0, 0.08, 4.0, 0.18); H.add(G.box, '#ffffff', -11.84, 5.6, 5, 0, 0, 0, 0.08, 0.18, 5.0);
    const paneMat = new THREE.MeshBasicMaterial({ color: 0xfff6c8 }); D.push(paneMat);
    plane(4.9, 3.9, paneMat, -11.86, 5.6, 5, 0, Math.PI / 2).receiveShadow = false;
    const shaftTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(255,240,190,${this.cfg.room.sunShaft})`); gr.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    D.push(shaftTex);
    const shaftMat = new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); D.push(shaftMat);
    const shaftGeo = new THREE.PlaneGeometry(4.6, 11); D.push(shaftGeo);
    this.shafts = [];
    for (let i = 0; i < 2; i++) {
      const sh = new THREE.Mesh(shaftGeo, shaftMat);
      sh.position.set(-7.6, 3.5, 4.9 + (i - 0.5) * 1.2); sh.rotation.set(0, Math.PI / 2 + (i ? 0.15 : -0.1), -0.95);
      sh.renderOrder = 4; this.scene.add(sh); this.shafts.push(sh);
    }

    // ---- level 1: floor cushions (bouncy)
    for (const [x, z, col, top] of [[-3, -3, '#ff9ec4', '#ffc7dc'], [-5.4, -5.6, '#9fd8ef', '#c9ecfa']]) {
      S.add(G.cyl, col, x, 0.2, z, 0, 0, 0, 1.15, 0.4, 1.15); S.add(G.sph, top, x, 0.36, z, 0, 0, 0, 1.08, 0.14, 1.08); S.add(G.sph, '#ffe27a', x, 0.5, z, 0, 0, 0, 0.16, 0.05, 0.16);
      this.cylc(x, z, 1.15, 0, 0.48, { bounce: 'cushion', tag: 'cushion' });
    }
    // ---- level 2: toy chest and the toy drum
    this.box(-8.5, -6, 0, 1.0, -10, -8, '#6ac8ff', { tag: 'chest' });
    this.box(-8.6, -5.9, 1.0, 1.2, -10.1, -7.9, '#ffd23f', { tag: 'chest' });
    S.add(G.box, '#ffd23f', -7.25, 0.62, -7.98, 0, 0, 0, 0.36, 0.3, 0.06);
    for (const dx of [-0.8, 0.8]) S.add(G.sph, '#ffffff', -7.25 + dx, 0.5, -7.99, 0, 0, 0, 0.16, 0.16, 0.03);
    S.add(G.cyl, '#ff5d6c', -2.5, 0.625, -8.3, 0, 0, 0, 0.8, 1.25, 0.8);
    S.add(G.cyl, '#fff3e0', -2.5, 1.22, -8.3, 0, 0, 0, 0.76, 0.07, 0.76);
    S.add(G.cyl, '#ffd23f', -2.5, 1.08, -8.3, 0, 0, 0, 0.82, 0.1, 0.82); S.add(G.cyl, '#ffd23f', -2.5, 0.12, -8.3, 0, 0, 0, 0.82, 0.1, 0.82);
    this.cylc(-2.5, -8.3, 0.82, 0, 1.25, { tag: 'drum' });
    // ---- low sofa along the left wall (bouncy seat)
    const sofa = '#ff8f80', sofaD = '#e86f64', cush = '#ffb8a8';
    this.box(-11.4, -9, 0, 0.7, -7, -1, sofaD);
    this.box(-11.4, -9, 0.7, 1.1, -7, -1, null, { bounce: 'sofa', tag: 'sofa' });
    for (let i = 0; i < 2; i++) S.add(G.box, cush, -10.2, 0.9, -5.5 + i * 3, 0, 0, 0, 2.3, 0.4, 2.9);
    this.box(-12, -11.4, 0, 2.3, -7.6, -0.4, sofa, { tag: 'sofaBack' });
    this.box(-11.4, -9, 0, 1.7, -7.6, -7, sofa); this.box(-11.4, -9, 0, 1.7, -1, -0.4, sofa);
    // ---- level 3: study desk with a kneehole and a lamp
    const wood = '#d9944f', woodD = '#b9763a';
    this.box(-5.2, 0, 2.25, 2.5, -12, -9.7, wood, { tag: 'desk' });
    this.box(-5.2, -3.7, 0, 2.25, -12, -9.7, woodD); this.box(-1.5, 0, 0, 2.25, -12, -9.7, woodD);
    for (const x of [-4.45, -0.75]) for (let r = 0; r < 3; r++) { S.add(G.box, wood, x, 0.45 + r * 0.7, -9.68, 0, 0, 0, 1.2, 0.56, 0.05); S.add(G.sph, '#ffd23f', x, 0.45 + r * 0.7, -9.62, 0, 0, 0, 0.07, 0.07, 0.07); }
    S.add(G.cyl, '#3bb6ff', -0.5, 2.54, -11.3, 0, 0, 0, 0.3, 0.08, 0.3); S.add(G.cyl8, '#3bb6ff', -0.5, 3.1, -11.3, 0, 0, 0, 0.04, 1.1, 0.04);
    S.add(G.cone, '#ffd23f', -0.5, 3.75, -11.3, 0, 0, 0, 0.4, 0.4, 0.4);
    this.cylc(-0.5, -11.3, 0.4, 2.5, 3.95, { tag: 'lamp' });
    // ---- levels 4 to 6: stepped bookshelves
    const shelfC = ['#c98a4b', '#d9944f', '#e0a35c'], bookC = CONFETTI;
    this.shelfTops = [];
    for (let i = 0; i < 3; i++) {
      const x0 = i * 2.3, x1 = x0 + 2.3, top = 3.6 + i * 1.1;
      this.shelfTops.push(top);
      this.box(x0, x1, 0, top, -12, -9.8, shelfC[i], { tag: 'shelf' + i });
      for (let r = 0; r * 1.1 + 0.9 < top - 0.2; r++) {
        const y = 0.25 + r * 1.1;
        S.add(G.box, '#8a5528', (x0 + x1) / 2, y + 0.82, -9.78, 0, 0, 0, 2.2, 0.08, 0.06);
        for (let b = 0; b < 6; b++) { const hh = 0.55 + ((b * 7 + i * 3 + r) % 4) * 0.08; S.add(G.box, bookC[(b + i + r) % 6], x0 + 0.26 + b * 0.36, y + hh / 2 + 0.05, -9.76, 0, 0, (b % 3 === 2 ? 0.12 : 0), 0.28, hh, 0.05); }
      }
    }
    // ---- levels 7 to 9: cloud mobiles hanging from the ceiling
    // each hangs by a string at its rim (the last two numbers say which side), so the string is never through the kitten
    this.clouds = [[8.8, -10.2, 1.2, 6.9, 0, -1], [10, -7, 1.1, 7.6, 1, 0], [7.6, -4.6, 1.1, 8.3, 1, 0]];
    for (const [x, z, r, top, ox, oz] of this.clouds) {
      const sx = x + ox * (r - 0.14), sz = z + oz * (r - 0.14);
      S.add(G.cyl, '#eef6ff', x, top - 0.2, z, 0, 0, 0, r, 0.4, r);
      for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; S.add(G.sph, k % 2 ? '#ffffff' : '#e3f0ff', x + Math.cos(a) * r * 0.78, top - 0.28, z + Math.sin(a) * r * 0.78, 0, 0, 0, r * 0.36, 0.26, r * 0.36); }
      S.add(G.cyl8, '#c9a7a0', sx, (RH + top) / 2, sz, 0, 0, 0, 0.025, RH - top, 0.025);
      S.add(G.sph, '#ffd23f', sx, RH - 0.1, sz, 0, 0, 0, 0.12, 0.12, 0.12);
      // solid to the kitten and to toys; too thin to hide the kitten, so the camera ignores it
      this.cylc(sx, sz, 0.05, top, RH, { tag: 'string' }).thin = true;
      this.cylc(x, z, r, top - 0.5, top, { tag: 'cloud' });
    }
    // ---- the toy whale (a trampoline; its spout blows bubbles during the bubble event)
    const wx = 8.5, wz = 2.5;
    S.add(G.sph, '#5bb8f5', wx, 0.72, wz, 0, 0, 0, 1.05, 0.72, 1.45); S.add(G.sph, '#d9f1ff', wx, 0.5, wz + 0.1, 0, 0, 0, 0.9, 0.5, 1.25);
    S.add(G.cone, '#5bb8f5', wx, 0.85, wz - 1.55, -1.25, 0, 0, 0.55, 0.9, 0.2);
    for (const sx of [-1, 1]) { S.add(G.sph, '#241826', wx + sx * 0.78, 0.88, wz + 0.8, 0, 0, 0, 0.09, 0.09, 0.09); S.add(G.sph, '#ff9ec4', wx + sx * 0.8, 0.6, wz + 0.75, 0, 0, 0, 0.14, 0.1, 0.14); }
    S.add(G.cyl, '#3d9ad9', wx, 1.44, wz, 0, 0, 0, 0.16, 0.1, 0.16);
    this.cylc(wx, wz, 1.05, 0, 1.42, { bounce: 'whale', tag: 'whale' });
    this.box(wx - 0.6, wx + 0.6, 0, 1.25, wz - 2.0, wz - 0.9, null, { tag: 'whaleTail' }); this.box(wx - 0.6, wx + 0.6, 0, 1.1, wz + 0.9, wz + 1.45, null, { tag: 'whaleNose' });
    this.whale = { x: wx, y: 1.5, z: wz };

    // ---- giant piano floor mat: 8 keys, C major
    const P = this.cfg.piano, pw = P.key * 8, pd = P.z1 - P.z0, rainbow = ['#ff5d6c', '#ff9f43', '#ffd23f', '#7fe08a', '#3bb6ff', '#6a7dff', '#b28dff', '#ff7ac8'];
    const pianoTex = canvasTex(1024, 320, (g, w, h) => {
      g.fillStyle = '#4a2a3a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        const x = 14 + i * (w - 28) / 8, kw = (w - 28) / 8 - 6;
        g.fillStyle = '#fffdf6'; g.beginPath(); rrect(g, x + 3, 14, kw, h - 28, 16); g.fill();
        g.fillStyle = rainbow[i]; g.beginPath(); rrect(g, x + 3, h - 96, kw, 82, 16); g.fill();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + 3 + kw / 2, h - 55, 17, 0, TAU); g.fill();
      }
      g.fillStyle = '#2e2b36';
      for (const i of [0, 1, 3, 4, 5]) { const x = 14 + (i + 1) * (w - 28) / 8; g.beginPath(); rrect(g, x - 34, 14, 68, 130, 12); g.fill(); }
    });
    D.push(pianoTex);
    plane(pw + 0.3, pd + 0.3, this.mat({ map: pianoTex, roughness: 0.6 }), P.x0 + pw / 2, 0.02, (P.z0 + P.z1) / 2, -Math.PI / 2);
    const keyGeo = new THREE.PlaneGeometry(P.key - 0.1, pd - 0.1); D.push(keyGeo);
    this.pianoKeys = [];
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(keyGeo, new THREE.MeshBasicMaterial({ color: rainbow[i], transparent: true, opacity: 0, depthWrite: false })); D.push(m.material);
      m.rotation.x = -Math.PI / 2; m.position.set(P.x0 + (i + 0.5) * P.key, 0.035, (P.z0 + P.z1) / 2); m.visible = false; this.scene.add(m);
      this.pianoKeys.push({ m, t: 0, last: -99 });
    }

    const solid = this.addMesh(this.solid.build(this.solidMat), true);
    const shell = this.addMesh(this.shell.build(this.shellMat), false);
    D.push(solid.geometry, shell.geometry);
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
  }
}

// ---------------------------------------------------------------- shared collision
/**
 * Moves body s ({x,y,z,vx,vy,vz,r,h,py}) out of solid colliders and onto the highest surface under it.
 * y is the body's bottom; py its bottom last frame. Returns the collider it stands on, FLOOR, or null.
 */
const FLOOR = { tag: 'floor', bounce: null, y1: 0 };
function collide(s, cols, stepUp, extra) {
  const list = extra ? cols.concat(extra) : cols;
  // sides first: anything whose top is above our step height (measured from where the feet were or are, whichever
  // is higher, so a long frame's fall below the floor does not make a small step a wall)
  const base = Math.max(s.y, Math.min(s.py, s.y + 0.5));
  for (let pass = 0; pass < 2; pass++) {
    for (const c of list) {
      if (c.y1 <= base + stepUp || c.y0 >= s.y + s.h) continue;
      if (c.cyl) {
        const dx = s.x - c.x, dz = s.z - c.z, d = Math.hypot(dx, dz), m = c.r + s.r;
        if (d < m && d > 1e-6) { const nx = dx / d, nz = dz / d; s.x = c.x + nx * m; s.z = c.z + nz * m; const vn = s.vx * nx + s.vz * nz; if (vn < 0) { s.vx -= vn * nx; s.vz -= vn * nz; } s.hit = c; }
        continue;
      }
      const cx = clamp(s.x, c.x0, c.x1), cz = clamp(s.z, c.z0, c.z1), dx = s.x - cx, dz = s.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= s.r * s.r) continue;
      s.hit = c;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d; s.x += nx * (s.r - d); s.z += nz * (s.r - d);
        const vn = s.vx * nx + s.vz * nz; if (vn < 0) { s.vx -= vn * nx; s.vz -= vn * nz; }
      } else {
        const l = s.x - c.x0, r = c.x1 - s.x, b = s.z - c.z0, f = c.z1 - s.z, m = Math.min(l, r, b, f);
        if (m === l) { s.x = c.x0 - s.r; s.vx = Math.min(0, s.vx); } else if (m === r) { s.x = c.x1 + s.r; s.vx = Math.max(0, s.vx); }
        else if (m === b) { s.z = c.z0 - s.r; s.vz = Math.min(0, s.vz); } else { s.z = c.z1 + s.r; s.vz = Math.max(0, s.vz); }
      }
    }
  }
  // then the surface under us: highest top we passed through this frame
  let best = FLOOR, top = 0;
  const reach = Math.max(s.py, s.y) + stepUp, foot = s.r * 0.55;
  for (const c of list) {
    if (c.y1 > reach || c.y1 <= top) continue;
    const over = c.cyl ? Math.hypot(s.x - c.x, s.z - c.z) < c.r + foot * 0.5 : s.x > c.x0 - foot && s.x < c.x1 + foot && s.z > c.z0 - foot && s.z < c.z1 + foot;
    if (over) { best = c; top = c.y1; }
  }
  s.support = top;
  if (s.y <= top + 0.001 && s.vy <= 0.001) { s.y = top; return best; }
  if (s.y < top) { s.y = top; return best; } // stepped up a small ledge
  return null;
}

// ---------------------------------------------------------------- PhysicsProps
const PROP_KINDS = {
  yarn: { r: 0.5, hh: 0.5, mass: 1, rest: 0.25, roll: true, sound: 'soft' },
  beach: { r: 0.62, hh: 0.62, mass: 0.45, rest: 0.72, roll: true, sound: 'boing' },
  block: { r: 0.38, cr: 0.44, hh: 0.38, mass: 0.7, rest: 0.25, roll: false, sound: 'wood' },
  plush: { r: 0.42, hh: 0.42, mass: 0.5, rest: 0.15, roll: false, sound: 'soft' },
  train: { r: 0.4, cr: 0.46, hh: 0.3, mass: 0.8, rest: 0.2, roll: false, sound: 'wood' },
  cup: { r: 0.26, hh: 0.34, mass: 0.3, rest: 0.2, roll: false, sound: 'paper' },
  pencil: { r: 0.16, cr: 0.5, hh: 0.13, mass: 0.4, rest: 0.3, roll: true, sound: 'wood', pencil: true },
};
const YARN_COLORS = ['#ff6fa8', '#6ac8ff', '#ffd23f', '#9b7bff', '#7fe08a', '#ff9f43'];

/** Light toy physics: gravity, surfaces, pushes, stacks that sleep until disturbed. */
class PhysicsProps {
  constructor(scene, world, cfg) {
    this.scene = scene; this.world = world; this.cfg = cfg; this.list = []; this.disposables = [];
    this.tmp = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, h: 0, py: 0 };
    this.q = new THREE.Quaternion(); this.v3 = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0);
    this.events = [];
    this.makeAssets();
  }
  makeAssets() {
    const D = this.disposables, A = this.A = {};
    const yarnTex = (col) => canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = col; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4;
      for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(Math.random() * w, 0); g.bezierCurveTo(Math.random() * w, h * 0.3, Math.random() * w, h * 0.7, Math.random() * w, h); g.stroke(); }
      g.strokeStyle = 'rgba(0,0,0,.14)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, Math.random() * h); g.lineTo(w, Math.random() * h); g.stroke(); }
    });
    A.yarnMats = YARN_COLORS.map((c) => { const t = yarnTex(c); D.push(t); const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); D.push(m); return m; });
    A.sphere = new THREE.SphereGeometry(1, 24, 16); D.push(A.sphere);
    const beachTex = canvasTex(256, 128, (g, w, h) => { const c = ['#ff5d6c', '#ffffff', '#ffd23f', '#ffffff', '#3bb6ff', '#ffffff']; for (let i = 0; i < 6; i++) { g.fillStyle = c[i]; g.fillRect(i * w / 6, 0, w / 6 + 1, h); } g.fillStyle = '#fff'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); });
    D.push(beachTex);
    A.beachMat = new THREE.MeshStandardMaterial({ map: beachTex, roughness: 0.35 }); D.push(A.beachMat);
    A.box = new THREE.BoxGeometry(1, 1, 1); D.push(A.box);
    const bc = ['#ff6f91', '#6ac8ff', '#ffd23f', '#7fe08a', '#b28dff', '#ff9f43'], letters = 'ABCDEF';
    A.blockMats = bc.map((c, i) => { const t = canvasTex(128, 128, (g, w) => { g.fillStyle = c; g.fillRect(0, 0, w, w); g.fillStyle = '#fff'; g.beginPath(); rrect(g, 14, 14, 100, 100, 18); g.fill(); g.fillStyle = c; g.font = 'bold 80px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letters[i], 64, 70); }); D.push(t); const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }); D.push(m); return m; });
    A.cupGeo = new THREE.CylinderGeometry(0.28, 0.2, 0.68, 18, 1, true); D.push(A.cupGeo);
    A.cupBot = new THREE.CircleGeometry(0.2, 18); D.push(A.cupBot);
    const cupTex = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff9ec4'; for (let i = 0; i < 8; i++) g.fillRect(i * 16, 0, 7, h); g.fillStyle = '#ffe27a'; g.fillRect(0, h - 10, w, 6); });
    D.push(cupTex);
    A.cupMat = new THREE.MeshStandardMaterial({ map: cupTex, roughness: 0.6, side: THREE.DoubleSide }); D.push(A.cupMat);
    A.pencilGeo = new THREE.CylinderGeometry(0.13, 0.13, 1.3, 6); D.push(A.pencilGeo);
    A.tipGeo = new THREE.ConeGeometry(0.13, 0.28, 6); D.push(A.tipGeo);
    A.pencilMats = ['#ffd23f', '#ff6f91', '#6ac8ff', '#7fe08a'].map((c) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, flatShading: true }); D.push(m); return m; });
    A.woodMat = new THREE.MeshStandardMaterial({ color: 0xf2c58a, roughness: 0.6 }); D.push(A.woodMat);
    A.handle = new THREE.TorusGeometry(0.13, 0.04, 6, 12); D.push(A.handle);
    A.plushMats = ['#c98a5b', '#ff9ec4', '#9fd8ef'].map((c) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }); D.push(m); return m; });
    A.trainMats = ['#ff5d6c', '#3bb6ff', '#7fe08a'].map((c) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }); D.push(m); return m; });
    A.darkMat = new THREE.MeshStandardMaterial({ color: 0x2e2b36, roughness: 0.4 }); D.push(A.darkMat);
    A.creamMat = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: 0.9 }); D.push(A.creamMat);
    A.wheel = new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12); D.push(A.wheel);
  }
  add(kind, x, y, z, o) {
    const k = PROP_KINDS[kind], A = this.A, opt = o || {};
    let mesh;
    if (kind === 'yarn') { mesh = new THREE.Mesh(A.sphere, A.yarnMats[opt.color || 0]); mesh.scale.setScalar(k.r); }
    else if (kind === 'beach') { mesh = new THREE.Mesh(A.sphere, A.beachMat); mesh.scale.setScalar(k.r); }
    else if (kind === 'block') { mesh = new THREE.Mesh(A.box, A.blockMats[(opt.color || 0) % 6]); mesh.scale.setScalar(k.r * 2); }
    else if (kind === 'cup') { mesh = new THREE.Group(); const w = new THREE.Mesh(A.cupGeo, A.cupMat); const b = new THREE.Mesh(A.cupBot, A.cupMat); b.rotation.x = -Math.PI / 2; b.position.y = -0.34; const hd = new THREE.Mesh(A.handle, A.cupMat); hd.position.set(0.3, 0, 0); mesh.add(w, b, hd); }
    else if (kind === 'plush') {
      mesh = new THREE.Group();
      const part = (mat, s, x, y, z) => { const m = new THREE.Mesh(A.sphere, mat); m.scale.setScalar(s); m.position.set(x, y, z); mesh.add(m); };
      const fur = A.plushMats[(opt.color || 0) % 3];
      part(fur, 0.34, 0, -0.08, 0); part(fur, 0.26, 0, 0.3, 0); part(fur, 0.1, -0.2, 0.5, 0); part(fur, 0.1, 0.2, 0.5, 0);
      part(A.creamMat, 0.11, 0, 0.26, 0.2); part(A.creamMat, 0.2, 0, -0.1, 0.2); part(A.darkMat, 0.035, -0.09, 0.36, 0.23); part(A.darkMat, 0.035, 0.09, 0.36, 0.23); part(A.darkMat, 0.04, 0, 0.29, 0.3);
    } else if (kind === 'train') {
      mesh = new THREE.Group();
      const col = A.trainMats[(opt.color || 0) % 3];
      const body = new THREE.Mesh(A.box, col); body.scale.set(0.44, 0.3, 0.74); body.position.y = 0.02;
      const cab = new THREE.Mesh(A.box, A.pencilMats[(opt.color || 0) % 4]); cab.scale.set(0.4, 0.22, 0.3); cab.position.set(0, 0.19, -0.18);
      mesh.add(body, cab);
      for (const [x, z] of [[-0.24, 0.22], [0.24, 0.22], [-0.24, -0.22], [0.24, -0.22]]) { const w = new THREE.Mesh(A.wheel, A.darkMat); w.rotation.z = Math.PI / 2; w.position.set(x, -0.17, z); mesh.add(w); }
    }
    else { mesh = new THREE.Group(); const p = new THREE.Mesh(A.pencilGeo, A.pencilMats[(opt.color || 0) % 4]); p.rotation.z = Math.PI / 2; const t = new THREE.Mesh(A.tipGeo, A.woodMat); t.rotation.z = -Math.PI / 2; t.position.x = 0.79; mesh.add(p, t); }
    if (!mesh.isMesh) mesh = this.mergeByMaterial(mesh);
    mesh.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    this.scene.add(mesh);
    const yaw = opt.yaw != null ? opt.yaw : rand(0, TAU);
    const p = {
      kind, k, mesh, x, y, z, vx: 0, vy: 0, vz: 0, r: k.cr || k.r, h: k.hh * 2, py: y,
      asleep: true, sleepT: 0, restY: y, home: { x, y, z, yaw }, yaw, q: new THREE.Quaternion().setFromAxisAngle(this.up, yaw),
      av: new THREE.Vector3(), roll: 0, support: null, grounded: true, floorT: 0, cd: 0, wig: 0, color: opt.color || 0, scored: false, hotT: -99, id: this.list.length,
    };
    p.mesh.quaternion.copy(p.q);
    this.list.push(p);
    this.place(p);
    return p;
  }
  /** A rigid toy built from parts becomes one mesh per material (a plush drew 9 times, a train 7): fewer draw calls. */
  mergeByMaterial(group) {
    group.updateMatrixWorld(true);
    const buckets = new Map(), out = new THREE.Group();
    group.traverse((o) => { if (o.isMesh) { if (!buckets.has(o.material)) buckets.set(o.material, []); buckets.get(o.material).push(o); } });
    for (const [mat, list] of buckets) {
      const names = ['position', 'normal', 'uv'].filter((n) => list.every((o) => o.geometry.attributes[n]));
      const parts = list.map((o) => { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); return g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]); });
      const geo = new THREE.BufferGeometry(); let vn = 0, idx = [];
      for (const n of names) { const it = parts[0].attributes[n].itemSize, arr = new Float32Array(parts.reduce((a, g) => a + g.attributes[n].count * it, 0)); let o = 0; for (const g of parts) { arr.set(g.attributes[n].array.subarray(0, g.attributes[n].count * it), o); o += g.attributes[n].count * it; } geo.setAttribute(n, new THREE.BufferAttribute(arr, it)); }
      for (const g of parts) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + vn); vn += g.attributes.position.count; g.dispose(); }
      geo.setIndex(idx); geo.computeBoundingSphere(); this.disposables.push(geo);
      out.add(new THREE.Mesh(geo, mat));
    }
    return out;
  }
  place(p) { p.mesh.position.set(p.x, p.y + p.k.hh, p.z); }
  /** Solid boxes for sleeping props, so stacks stay stacked and fallen toys can be stood on by other toys. */
  sleepers(except) {
    const out = [];
    for (const o of this.list) if (o.asleep && o !== except) { const f = o.r * (o.k.roll ? 0.7 : 0.95); out.push({ x0: o.x - f, x1: o.x + f, z0: o.z - f, z1: o.z + f, y0: o.y, y1: o.y + o.h, prop: o }); }
    return out;
  }
  /** How far a toy reaches toward walls: a turned block reaches further with its corners. */
  footprint(p) {
    if (p.kind !== 'block') return p.r;
    const e = this.eul || (this.eul = new THREE.Euler());
    e.setFromQuaternion(p.q, 'YXZ');
    const tilt = Math.min(1, Math.abs(e.x) + Math.abs(e.z));
    return p.k.hh * Math.min(1.42, (Math.abs(Math.cos(e.y)) + Math.abs(Math.sin(e.y))) * (1 + tilt * 0.3)) + 0.02;
  }
  wake(p) {
    if (!p.asleep) return;
    p.asleep = false; p.sleepT = 0;
    for (const o of this.list) if (o.asleep && o.support === p) { o.hotT = p.hotT; this.wake(o); }
  }
  impulse(p, vx, vy, vz) { this.wake(p); const m = Math.sqrt(p.k.mass); p.vx += vx / m; p.vy += vy / m; p.vz += vz / m; if (!p.k.roll) p.av.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(6 + Math.hypot(vx, vz)); }
  update(dt) {
    const C = this.cfg.props, s = this.tmp, cols = this.world.colliders;
    for (const p of this.list) {
      p.cd = Math.max(0, p.cd - dt); p.wig = Math.max(0, p.wig - dt);
      if (p.asleep) {
        // a sleeper whose support went away falls
        if (p.support && !p.support.asleep && Math.hypot(p.support.x - p.x, p.support.z - p.z) > 0.2) this.wake(p);
        if (!p.asleep) continue;
        p.floorT = p.y < 0.05 ? p.floorT + dt : 0;
        continue;
      }
      p.py = p.y;
      p.vy -= C.gravity * dt;
      Object.assign(s, { x: p.x + p.vx * dt, y: p.y + p.vy * dt, z: p.z + p.vz * dt, vx: p.vx, vy: p.vy, vz: p.vz, r: this.footprint(p), h: p.h, py: p.py, hit: null });
      const landVy = p.vy;
      const g = collide(s, cols, 0.12, this.sleepers(p));
      p.x = s.x; p.y = s.y; p.z = s.z; p.vx = s.vx; p.vz = s.vz;
      if (g) {
        if (!p.grounded && landVy < -2.2) {
          p.vy = -landVy * p.k.rest;
          this.events.push({ type: 'land', p, speed: -landVy });
          // a toy that came down from higher up counts as knocked off the moment it lands
          const drop = p.restY - p.y;
          if (drop > C.knockDrop) { this.events.push({ type: 'knock', p, drop }); p.restY = p.y; }
          if (p.vy < 1.2) p.vy = 0;
        } else p.vy = 0;
        p.grounded = p.vy === 0;
        p.support = g.prop || null;
        const fr = Math.exp(-(p.k.roll ? C.rollFriction : C.slideFriction) * dt);
        p.vx *= fr; p.vz *= fr;
        if (g.bounce && landVy < -4) { p.vy = Math.max(p.vy, -landVy * 0.6); p.grounded = false; }
      } else p.grounded = false;
      // spin: balls roll with travel, blocks tumble in the air and settle flat
      const sp = Math.hypot(p.vx, p.vz);
      if (p.k.pencil) { p.roll += (Math.cos(p.yaw) * p.vz - Math.sin(p.yaw) * p.vx) * dt / 0.13; p.q.setFromAxisAngle(this.up, p.yaw); this.v3.set(1, 0, 0); p.q.multiply(new THREE.Quaternion().setFromAxisAngle(this.v3, p.roll)); }
      else if (p.k.roll) { if (sp > 0.01) { this.v3.set(p.vz, 0, -p.vx).normalize(); this.q.setFromAxisAngle(this.v3, sp * dt / p.r); p.q.premultiply(this.q); } }
      else if (!p.grounded) { const a = p.av.length(); if (a > 0.01) { this.v3.copy(p.av).divideScalar(a); this.q.setFromAxisAngle(this.v3, a * dt); p.q.premultiply(this.q); } }
      else { p.av.multiplyScalar(0.8); const e = new THREE.Euler().setFromQuaternion(p.q, 'YXZ'); this.q.setFromAxisAngle(this.up, e.y); p.q.slerp(this.q, damp(10, dt)); }
      // sleep when still
      if (p.grounded && sp < C.sleepSpeed) { p.sleepT += dt; if (p.sleepT > C.sleepTime) this.sleep(p); } else p.sleepT = 0;
      if (p.y < -3 || Math.abs(p.x) > 13 || Math.abs(p.z) > 13) this.sendHome(p, false);
    }
    // toy against toy
    const L = this.list;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j];
      if (a.asleep && b.asleep) continue;
      const ay = a.y + a.k.hh, by = b.y + b.k.hh, dx = b.x - a.x, dy = by - ay, dz = b.z - a.z, d = Math.hypot(dx, dy, dz), m = a.r + b.r;
      if (d >= m || d < 1e-5) continue;
      // a toy set moving by the kitten passes that on to what it hits
      a.hotT = b.hotT = Math.max(a.hotT, b.hotT);
      const nx = dx / d, ny = dy / d, nz = dz / d, rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
      if (a.asleep || b.asleep) {
        const mover = a.asleep ? b : a, still = a.asleep ? a : b, sg = mover === b ? 1 : -1;
        if (Math.abs(rv) > 1.6) this.wake(still);
        else { mover.x += nx * sg * (m - d); mover.z += nz * sg * (m - d); if (rv < 0) { mover.vx -= sg * nx * rv * 1.2; mover.vz -= sg * nz * rv * 1.2; } continue; }
      }
      const ma = a.k.mass, mb = b.k.mass, tot = ma + mb, ov = m - d;
      a.x -= nx * ov * mb / tot; a.z -= nz * ov * mb / tot; b.x += nx * ov * ma / tot; b.z += nz * ov * ma / tot;
      if (rv < 0) {
        const jn = -(1.3) * rv / (1 / ma + 1 / mb);
        a.vx -= jn * nx / ma; a.vy -= jn * ny / ma; a.vz -= jn * nz / ma; b.vx += jn * nx / mb; b.vy += jn * ny / mb; b.vz += jn * nz / mb;
        if (-rv > 2) this.events.push({ type: 'clack', p: b, speed: -rv });
      }
    }
    for (const p of this.list) {
      if (p.asleep && p.wig <= 0) continue;
      this.place(p);
      p.mesh.quaternion.copy(p.q);
      if (p.wig > 0) { const w = Math.sin(p.wig * 40) * p.wig * 0.5; p.mesh.rotation.z += w; p.mesh.position.y += Math.abs(w) * 0.3; }
    }
  }
  sleep(p) {
    p.asleep = true; p.vx = p.vy = p.vz = 0; p.av.set(0, 0, 0);
    const drop = p.restY - p.y;
    if (drop > this.cfg.props.knockDrop) this.events.push({ type: 'knock', p, drop });
    p.restY = p.y;
    this.place(p); p.mesh.quaternion.copy(p.q);
  }
  /** Back to the toy's own spot, dropped in gently so stacks rebuild themselves. */
  sendHome(p, poof) {
    const h = p.home;
    if (poof) this.events.push({ type: 'poof', x: p.x, y: p.y, z: p.z });
    p.x = h.x; p.y = h.y + 0.25; p.z = h.z; p.vx = p.vy = p.vz = 0; p.yaw = h.yaw; p.q.setFromAxisAngle(this.up, h.yaw); p.roll = 0;
    p.restY = h.y; p.asleep = false; p.grounded = false; p.sleepT = 0; p.floorT = 0; p.scored = false; p.support = null;
    this.place(p);
    if (poof) this.events.push({ type: 'poof', x: h.x, y: h.y, z: h.z });
  }
  dispose() { for (const p of this.list) this.scene.remove(p.mesh); for (const d of this.disposables) d.dispose(); }
}

// ---------------------------------------------------------------- CatController
/** Mochi: procedural rig, controls with coyote time and jump buffer, pounce with soft aim, costumes. */
class CatController {
  constructor(scene, cfg) {
    this.scene = scene; this.cfg = cfg; this.C = cfg.cat; this.disposables = [];
    this.x = 0; this.y = 0; this.z = 4; this.vx = 0; this.vy = 0; this.vz = 0; this.py = 0;
    this.yaw = Math.PI; this.grounded = true; this.lastGround = 0; this.jumpAt = -9; this.peak = 0; this.ground = FLOOR;
    this.pounce = null; this.t = 0; this.meowT = 0; this.blinkT = 2; this.earT = 1.5; this.squash = 0; this.squashV = 0;
    this.phase = 0; this.run = 0; this.skinId = null; this.wearKey = ''; this.fever = false; this.swipeT = 0; this.puff = 1;
    this.build();
  }
  m(o) { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.55 }, o)); this.disposables.push(m); return m; }
  build() {
    const sph = new THREE.SphereGeometry(1, 22, 16), cone = new THREE.ConeGeometry(1, 1, 4), cyl = new THREE.CylinderGeometry(1, 1, 1, 10);
    this.disposables.push(sph, cone, cyl);
    this.mats = { body: this.m({ color: 0xffffff }), belly: this.m({ color: 0xfff3e0 }), point: this.m({ color: 0xf4a24c }), muzzle: this.m({ color: 0xfff3e0 }),
      pink: this.m({ color: 0xff8fb3, roughness: 0.4 }), eye: this.m({ color: 0x241826, roughness: 0.08, metalness: 0.1 }), white: new THREE.MeshBasicMaterial({ color: 0xffffff }), mouth: this.m({ color: 0xb8324f, roughness: 0.6 }), rim: this.m({ color: 0xfff6e6, roughness: 0.4 }) };
    this.disposables.push(this.mats.white);
    const M = this.mats, mesh = (g, m, sx, sy, sz, x, y, z, parent) => { const o = new THREE.Mesh(g, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; (parent || this.root).add(o); return o; };
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.body = new THREE.Group(); this.body.position.y = 0.48; this.root.add(this.body);
    this.torso = mesh(sph, M.body, 0.36, 0.33, 0.5, 0, 0, 0, this.body);
    mesh(sph, M.belly, 0.27, 0.24, 0.38, 0, -0.1, 0.06, this.body);
    // head
    this.head = new THREE.Group(); this.head.position.set(0, 0.42, 0.4); this.body.add(this.head);
    this.skull = mesh(sph, M.body, 0.36, 0.32, 0.33, 0, 0, 0, this.head);
    mesh(sph, M.muzzle, 0.11, 0.085, 0.09, -0.065, -0.1, 0.27, this.head); mesh(sph, M.muzzle, 0.11, 0.085, 0.09, 0.065, -0.1, 0.27, this.head);
    this.ears = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(sx * 0.19, 0.24, -0.02); e.rotation.z = -sx * 0.32; this.head.add(e);
      const outer = mesh(cone, M.point, 0.13, 0.27, 0.07, 0, 0.11, 0, e); outer.rotation.y = Math.PI / 4;
      const inner = mesh(cone, M.pink, 0.075, 0.17, 0.03, 0, 0.09, 0.035, e); inner.rotation.y = Math.PI / 4;
      this.ears.push(e);
    }
    // star eyes for MEGA ZOOMIES
    const ss = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? 0.036 : 0.088; if (i) ss.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ss.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    this.starGeo = new THREE.ShapeGeometry(ss); this.starMat = new THREE.MeshBasicMaterial({ color: 0xffe14d }); this.disposables.push(this.starGeo, this.starMat);
    this.starEyes = [];
    this.eyes = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(sx * 0.135, 0.03, 0.26); this.head.add(e);
      mesh(sph, M.rim, 0.1, 0.116, 0.05, 0, 0, -0.012, e);
      mesh(sph, M.eye, 0.085, 0.1, 0.06, 0, 0, 0, e);
      mesh(sph, M.white, 0.03, 0.03, 0.02, sx * 0.025 + 0.012, 0.035, 0.045, e);
      mesh(sph, M.white, 0.013, 0.013, 0.01, -sx * 0.02, -0.03, 0.05, e);
      const st = new THREE.Mesh(this.starGeo, this.starMat); st.position.z = 0.075; st.visible = false; e.add(st); this.starEyes.push(st);
      this.eyes.push(e);
    }
    mesh(sph, M.pink, 0.045, 0.03, 0.03, 0, -0.045, 0.33, this.head);
    this.mouth = mesh(sph, M.mouth, 0.05, 0.01, 0.03, 0, -0.15, 0.29, this.head);
    // whiskers
    const wp = [];
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { wp.push(sx * 0.1, -0.08, 0.3, sx * 0.42, -0.04 + (i - 1) * 0.06, 0.26); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); this.disposables.push(wg);
    const wm = new THREE.LineBasicMaterial({ color: 0xffffff }); this.disposables.push(wm);
    this.head.add(new THREE.LineSegments(wg, wm));
    // legs: hip pivots
    this.legs = [];
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const hip = new THREE.Group(); hip.position.set(sx * 0.17, 0.42, sz * 0.27); this.root.add(hip);
      mesh(cyl, M.body, 0.075, 0.3, 0.075, 0, -0.17, 0, hip);
      mesh(sph, M.point, 0.1, 0.075, 0.12, 0, -0.34, 0.02, hip);
      this.legs.push({ hip, front: sz > 0, side: sx });
    }
    // tail: a chain of segments
    this.tail = []; this.tailMesh = [];
    let parent = new THREE.Group(); parent.position.set(0, 0.06, -0.46); this.body.add(parent);
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Group(); seg.position.set(0, i ? 0.02 : 0, i ? -0.14 : 0); parent.add(seg);
      const r = 0.085 - i * 0.006;
      const tm = mesh(sph, i >= 4 ? M.point : M.body, r, r, 0.15, 0, 0, -0.07, seg); tm.userData.r = r; this.tailMesh.push(tm);
      this.tail.push(seg); parent = seg;
    }
    this.hatAnchor = new THREE.Group(); this.hatAnchor.position.set(0, 0.29, -0.02); this.head.add(this.hatAnchor);
    this.backAnchor = new THREE.Group(); this.backAnchor.position.set(0, 0.32, -0.08); this.body.add(this.backAnchor);
    this.hatCache = {}; this.texCache = {};
  }
  /** Fur pattern on a sphere: tabby stripes, calico patches or a starry galaxy. */
  skinTex(s) {
    if (this.texCache[s.id] !== undefined) return this.texCache[s.id];
    let t = null;
    if (s.pattern !== 'plain') {
      t = canvasTex(256, 128, (g, w, h) => {
        g.fillStyle = s.base; g.fillRect(0, 0, w, h);
        if (s.pattern === 'tabby') { g.fillStyle = s.stripe; for (let i = 0; i < 10; i++) { const x = i * w / 10; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 10, h * 0.35, x - 2, h * 0.62); g.lineTo(x + 7, h * 0.62); g.quadraticCurveTo(x + 18, h * 0.3, x + 9, 0); g.fill(); } }
        else if (s.pattern === 'patches') { for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? s.stripe : s.point; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h * 0.7, rand(14, 30), rand(10, 22), Math.random(), 0, TAU); g.fill(); } }
        else { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, s.base); gr.addColorStop(0.5, s.stripe); gr.addColorStop(1, s.base); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.fillStyle = i % 5 ? '#ffffff' : '#ffe27a'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rand(0.6, 2.2), 0, TAU); g.fill(); } }
      });
      this.disposables.push(t);
    }
    this.texCache[s.id] = t;
    return t;
  }
  setSkin(s) {
    if (this.skinId === s.id) return;
    this.skinId = s.id;
    const t = this.skinTex(s), M = this.mats;
    M.body.map = t; M.body.color.set(t ? '#ffffff' : s.base); M.body.needsUpdate = true;
    M.belly.color.set(s.belly); M.point.color.set(s.point); M.muzzle.color.set(s.muzzle || s.belly);
    M.body.emissive.set(s.pattern === 'galaxy' ? '#2a1a5a' : '#000000');
  }
  /** Shows exactly these costume pieces; each is made the first time it is worn and kept. */
  wear(ids) {
    const key = ids.join(',');
    if (this.wearKey === key) return;
    this.wearKey = key;
    for (const k in this.hatCache) this.hatCache[k].visible = false;
    for (const id of ids) { if (!this.hatCache[id]) this.hatCache[id] = this.makeHat(id); this.hatCache[id].visible = true; }
  }
  makeHat(id) {
    const g = new THREE.Group(), add = (geo, col, sx, sy, sz, x, y, z, rx, ry, rz, extra) => { const m = new THREE.Mesh(geo, this.m(Object.assign({ color: col }, extra))); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = true; g.add(m); this.disposables.push(geo); return m; };
    if (id === 'wizard') {
      add(new THREE.CylinderGeometry(1, 1, 1, 24), 0x5b3fd8, 0.36, 0.03, 0.36, 0, 0, 0);
      add(new THREE.ConeGeometry(1, 1, 20), 0x7a5cff, 0.22, 0.55, 0.22, 0, 0.28, 0, -0.15);
      add(new THREE.OctahedronGeometry(1), 0xffe27a, 0.05, 0.05, 0.05, 0, 0.32, 0.12, 0, 0, 0, { emissive: 0x806000 });
      add(new THREE.OctahedronGeometry(1), 0xffe27a, 0.035, 0.035, 0.035, 0.08, 0.12, 0.16, 0, 0, 0, { emissive: 0x806000 });
      this.hatAnchor.add(g);
    } else if (id === 'crown') {
      add(new THREE.CylinderGeometry(1, 1, 1, 16, 1, true), 0xffc93a, 0.2, 0.12, 0.2, 0, 0.06, 0, 0, 0, 0, { metalness: 0.6, roughness: 0.25, side: THREE.DoubleSide });
      const sp = new THREE.ConeGeometry(1, 1, 4);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add(sp, 0xffc93a, 0.045, 0.1, 0.045, Math.cos(a) * 0.19, 0.16, Math.sin(a) * 0.19, 0, 0, 0, { metalness: 0.6, roughness: 0.25 }); }
      add(new THREE.SphereGeometry(1, 10, 8), 0xff3d71, 0.04, 0.04, 0.03, 0, 0.07, 0.2, 0, 0, 0, { emissive: 0x500010 });
      this.hatAnchor.add(g);
    } else if (id === 'shark') {
      add(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2), 0x8fc0e6, 0.27, 0.15, 0.27, 0, -0.01, 0);
      add(new THREE.ConeGeometry(1, 1, 3), 0x6f9fc8, 0.19, 0.36, 0.05, 0, 0.26, -0.03, -0.3, Math.PI / 6, 0);
      for (const sx of [-1, 1]) { add(new THREE.SphereGeometry(1, 8, 6), 0xffffff, 0.04, 0.04, 0.02, sx * 0.13, 0.07, 0.21); add(new THREE.SphereGeometry(1, 8, 6), 0x241826, 0.02, 0.02, 0.015, sx * 0.13, 0.07, 0.225); }
      this.hatAnchor.add(g);
    } else if (id === 'jetpack') {
      g.userData.flames = [];
      for (const sx of [-1, 1]) {
        add(new THREE.CylinderGeometry(1, 1, 1, 14), 0xff5d6c, 0.085, 0.3, 0.085, sx * 0.11, 0.1, 0, 0, 0, 0, { metalness: 0.3, roughness: 0.3 });
        add(new THREE.ConeGeometry(1, 1, 14), 0xffd23f, 0.085, 0.13, 0.085, sx * 0.11, 0.315, 0);
        add(new THREE.CylinderGeometry(0.7, 1, 1, 10), 0x555555, 0.06, 0.06, 0.06, sx * 0.11, -0.08, 0);
        g.userData.flames.push(add(new THREE.ConeGeometry(1, 1, 8), 0xffb11f, 0.05, 0.2, 0.05, sx * 0.11, -0.21, 0, Math.PI, 0, 0, { emissive: 0xff7a00, emissiveIntensity: 1 }));
      }
      add(new THREE.BoxGeometry(1, 1, 1), 0x3bb6ff, 0.3, 0.08, 0.06, 0, 0.12, 0.04);
      g.rotation.x = 1.0; g.position.set(0, 0.04, -0.12);
      this.backAnchor.add(g);
    } else if (id === 'wings') {
      const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.bezierCurveTo(0.1, 0.5, 0.6, 0.6, 0.55, 0.2); shape.bezierCurveTo(0.6, -0.1, 0.3, -0.35, 0, 0);
      const geo = new THREE.ShapeGeometry(shape, 10); this.disposables.push(geo);
      const mat = this.m({ color: 0x7fd8ff, side: THREE.DoubleSide, transparent: true, opacity: 0.9, emissive: 0x1a4060 });
      const mat2 = this.m({ color: 0xff9ef0, side: THREE.DoubleSide, transparent: true, opacity: 0.9, emissive: 0x401040 });
      g.userData.wings = [];
      for (const sx of [-1, 1]) {
        const piv = new THREE.Group(); g.add(piv);
        const w1 = new THREE.Mesh(geo, mat); w1.scale.set(sx * 0.9, 0.9, 1); w1.position.y = 0.02; piv.add(w1);
        const w2 = new THREE.Mesh(geo, mat2); w2.scale.set(sx * 0.6, -0.6, 1); piv.add(w2);
        piv.rotation.x = -Math.PI / 2 + 0.3;
        g.userData.wings.push({ piv, sx });
      }
      this.backAnchor.add(g);
    }
    return g;
  }
  get pos() { return { x: this.x, y: this.y, z: this.z }; }
  /** Jump if allowed now or within the buffer; returns true when the kitten left the ground. */
  tryJump(now) {
    const C = this.C;
    if (now - this.jumpAt > C.buffer) return false;
    if (!(this.grounded || now - this.lastGround < C.coyote)) return false;
    this.vy = C.jump; this.grounded = false; this.lastGround = -9; this.jumpAt = -9;
    // a squat that springs into a stretch as the kitten leaves the ground
    this.squash = -2.2; this.squashV = 14;
    return true;
  }
  /** Leap to a point, arriving in a short arc. */
  pounceTo(tx, ty, tz, now) {
    if (!(this.grounded || now - this.lastGround < this.C.coyote)) return false;
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), g = this.C.gravity;
    const T = clamp(d / 7.5, 0.32, 0.62), dy = ty - this.y;
    this.vy = clamp((dy + 0.5 * g * T * T) / T, 4.5, 12.5);
    const hv = Math.min(d / T, 10.5);
    this.vx = d > 0.01 ? dx / d * hv : 0; this.vz = d > 0.01 ? dz / d * hv : 0;
    this.pounce = { tx, ty, tz, t: T + 0.15 };
    this.yaw = Math.atan2(dx, dz);
    this.grounded = false; this.lastGround = -9; this.squashV = 7;
    return true;
  }
  /** Movement and collision; returns landing info for effects. */
  step(dt, ix, iz, cols, now) {
    const C = this.C;
    this.py = this.y;
    const want = Math.hypot(ix, iz);
    if (this.pounce) {
      this.pounce.t -= dt;
      if (this.pounce.t <= 0) this.pounce = null;
    } else {
      const ctl = this.grounded ? 1 : C.airControl, a = C.accel * ctl * dt;
      const tvx = ix * C.speed, tvz = iz * C.speed;
      this.vx += clamp(tvx - this.vx, -a, a); this.vz += clamp(tvz - this.vz, -a, a);
      // on the ground the kitten heads where the stick points at once (1:1); only its speed eases in
      if (this.grounded && want > 0.1) { const sp = Math.hypot(this.vx, this.vz); this.vx = ix / want * sp; this.vz = iz / want * sp; }
      if (want > 0.1) this.yaw = this.turn(this.yaw, Math.atan2(ix, iz), dt * 12);
    }
    if (this.pounce) this.yaw = this.turn(this.yaw, Math.atan2(this.vx, this.vz), dt * 14);
    this.vy -= C.gravity * dt;
    const s = { x: this.x + this.vx * dt, y: this.y + this.vy * dt, z: this.z + this.vz * dt, vx: this.vx, vy: this.vy, vz: this.vz, r: C.radius, h: C.height, py: this.py, hit: null };
    const wasGround = this.grounded, landVy = this.vy;
    const g = collide(s, cols, this.grounded ? C.stepUp : 0.18);
    this.x = s.x; this.y = s.y; this.z = s.z; this.vx = s.vx; this.vz = s.vz;
    const hx = this.x + Math.sin(this.yaw) * C.headReach, hz = this.z + Math.cos(this.yaw) * C.headReach;
    const hs = { x: hx, y: this.y, z: hz, vx: this.vx, vy: 0, vz: this.vz, r: C.headRadius, h: C.headHeight, py: this.y, hit: null };
    // the head is up high: only things that reach its height can stop it
    collide(hs, cols, Math.max(C.stepUp, C.headLow));
    if (hs.hit) { this.x += hs.x - hx; this.z += hs.z - hz; this.vx = hs.vx; this.vz = hs.vz; s.hit = s.hit || hs.hit; }
    const tx = this.x - Math.sin(this.yaw) * C.tailReach, tz = this.z - Math.cos(this.yaw) * C.tailReach;
    const ts = { x: tx, y: this.y, z: tz, vx: this.vx, vy: 0, vz: this.vz, r: C.tailRadius, h: 0.8, py: this.y, hit: null };
    // the tail never shoves the kitten: with something behind it, the tail curls up out of the way
    collide(ts, cols, Math.max(C.stepUp, C.tailLow));
    this.tailBlocked = !!ts.hit;
    let ev = null;
    if (g) {
      this.vy = 0; this.grounded = true; this.lastGround = now; this.ground = g;
      if (!wasGround) {
        const fall = this.peak - this.y;
        // the fall is over: a rebound from here starts counting from this height, not from the old one
        this.peak = this.y;
        ev = { type: 'land', fall, speed: -landVy, g };
        this.squashV = -clamp(-landVy * 0.6, 2, 9);
        this.pounce = null;
        const B = this.cfg.bounce;
        if (g.bounce && -landVy > 2.5) { this.vy = B[g.bounce]; this.grounded = false; ev.bounce = g.bounce; this.squashV = 8; }
        else if (g === FLOOR && fall > C.softFall) { this.vy = C.softBounce; this.grounded = false; ev.soft = true; }
      }
    } else {
      if (wasGround) this.peak = this.y;
      this.grounded = false;
    }
    if (!this.grounded) this.peak = Math.max(this.peak, this.y); else this.peak = this.y;
    if (this.grounded && !this.pounce) { const f = want > 0.1 ? 1 : Math.exp(-14 * dt); this.vx *= f; this.vz *= f; }
    // a kitten that somehow left the room comes back in
    if (!(this.y > -4) || !isFinite(this.x) || !isFinite(this.z) || Math.abs(this.x) > 12 || Math.abs(this.z) > 12) { this.x = 0; this.y = 0.5; this.z = 4; this.vx = this.vy = this.vz = 0; this.pounce = null; }
    this.hit = s.hit;
    return ev;
  }
  turn(a, b, k) { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * Math.min(1, k); }
  meow() { this.meowT = 0.55; }
  /** Procedural animation: breathing, ears, blinking, run cycle, squash & stretch, tail sway, meow. */
  animate(dt) {
    this.t += dt;
    const t = this.t, sp = Math.hypot(this.vx, this.vz);
    this.run = lerp(this.run, this.grounded ? clamp(sp / this.C.speed, 0, 1) : 0, damp(10, dt));
    const run = this.run;
    this.phase += dt * (4 + sp * 2.2);
    // squash & stretch spring
    this.squashV += (-180 * this.squash - 16 * this.squashV) * dt; this.squash += this.squashV * dt;
    const k = clamp(this.squash * 0.09 + (this.grounded ? 0 : Math.abs(this.vy) * 0.012), -0.32, 0.32), br = Math.sin(t * 2.4) * 0.025 * (1 - run);
    this.root.position.set(this.x, this.y, this.z);
    // a paw swipe is one full spin
    this.swipeT = Math.max(0, this.swipeT - dt);
    this.root.rotation.y = this.yaw + (this.swipeT > 0 ? (1 - this.swipeT / 0.32) * TAU : 0);
    // squash and stretch keep the volume: what the height gains, the width gives up
    const sy = 1 + k, sxz = 1 / Math.sqrt(sy);
    this.root.scale.set(sxz, sy + br, sxz);
    this.body.rotation.x = run * 0.14 + (this.grounded ? 0 : clamp(-this.vy * 0.04, -0.35, 0.35));
    this.body.position.y = 0.48 + Math.abs(Math.sin(this.phase)) * 0.07 * run;
    // legs
    const air = this.grounded ? 0 : 1;
    for (const L of this.legs) {
      const ph = this.phase + (L.front === (L.side > 0) ? 0 : Math.PI);
      const tuck = L.front ? -0.9 : 0.8;
      L.hip.rotation.x = lerp(Math.sin(ph) * 0.9 * run, tuck, air * 0.8);
    }
    // head: look a little, meow tilts it back and opens the mouth
    this.meowT = Math.max(0, this.meowT - dt);
    const mw = this.meowT > 0 ? Math.sin((1 - this.meowT / 0.55) * Math.PI) : 0;
    this.head.rotation.x = -mw * 0.55 + Math.sin(t * 0.7) * 0.05;
    this.head.rotation.y = Math.sin(t * 0.45) * 0.18 * (1 - run);
    this.mouth.scale.y = 0.01 + mw * 0.09;
    // blink
    this.blinkT -= dt;
    if (this.blinkT < 0) this.blinkT = rand(2, 5);
    const bl = this.blinkT < 0.12 ? 0.12 : 1;
    const fv = this.fever;
    for (const e of this.eyes) e.scale.y = fv ? 1 : bl;
    for (const s of this.starEyes) { s.visible = fv; s.rotation.z = Math.sin(t * 6) * 0.4; s.scale.setScalar(1 + Math.sin(t * 12) * 0.15); }
    // ear twitches
    this.earT -= dt;
    if (this.earT < 0) { this.earT = rand(1.5, 4); this.earFlick = 0.25; this.earSide = Math.random() < 0.5 ? 0 : 1; }
    this.earFlick = Math.max(0, (this.earFlick || 0) - dt);
    this.ears.forEach((e, i) => { e.rotation.x = (i === this.earSide && this.earFlick > 0 ? Math.sin(this.earFlick * 40) * 0.35 : 0) - mw * 0.3; });
    // tail: lazy figure-eight when idle, quick wave when running
    this.curl = lerp(this.curl || 0, this.tailBlocked ? 1 : 0, damp(this.tailBlocked ? 14 : 4, dt));
    const cu = this.curl;
    this.tail.forEach((s, i) => {
      const x = (i === 0 ? -0.9 : 0.12) + Math.sin(t * 3.2 + i * 0.6) * 0.1 * (1 - run) - run * (i === 0 ? -0.4 : 0.02);
      s.rotation.x = lerp(x, i === 0 ? -1.75 : -0.12, cu);
      s.rotation.y = (Math.sin(t * 1.6 + i * 0.5) * 0.28 * (1 - run) + Math.sin(t * 10 + i * 0.8) * 0.22 * run) * (1 - cu * 0.85);
    });
    // the tail puffs up like a bottle brush during the fever
    this.puff = lerp(this.puff, fv ? 2.3 : 1, damp(8, dt));
    for (const m of this.tailMesh) { m.scale.x = m.scale.y = m.userData.r * this.puff; }
    // costume pieces that move
    for (const id in this.hatCache) {
      const h = this.hatCache[id];
      if (!h.visible) continue;
      if (h.userData.wings) for (const w of h.userData.wings) w.piv.rotation.y = w.sx * (0.4 + Math.sin(t * (air ? 18 : 5)) * (air ? 0.6 : 0.25));
      if (h.userData.flames) for (const f of h.userData.flames) { f.scale.y = (air ? 0.34 : 0.14) * (0.8 + Math.sin(t * 40 + f.position.x * 9) * 0.25); f.position.y = -0.11 - f.scale.y / 2; }
    }
  }
  dispose() { this.scene.remove(this.root); for (const d of this.disposables) d.dispose(); }
}

// ---------------------------------------------------------------- CameraRig
/** Damped third-person follow with drag orbit, gentle auto-align and height-aware pitch. */
// ---------------------------------------------------------------- camera bounds
/** Pull a camera spot toward the look target until it is inside the box. Shortening along the line, instead of
 *  clamping each axis, keeps the camera's heading, so a wall never turns the view under the player's thumb. */
function fitRay(c, t, x0, x1, z0, z1, y1) {
  let k = 1; const dx = c.x - t.x, dy = c.y - t.y, dz = c.z - t.z;
  if (t.x + dx > x1 && dx > 0) k = Math.min(k, (x1 - t.x) / dx); if (t.x + dx < x0 && dx < 0) k = Math.min(k, (x0 - t.x) / dx);
  if (t.z + dz > z1 && dz > 0) k = Math.min(k, (z1 - t.z) / dz); if (t.z + dz < z0 && dz < 0) k = Math.min(k, (z0 - t.z) / dz);
  if (t.y + dy > y1 && dy > 0) k = Math.min(k, (y1 - t.y) / dy);
  k = Math.max(k, 0.05); c.set(t.x + dx * k, t.y + dy * k, t.z + dz * k); return c;
}

class CameraRig {
  constructor(camera, cfg) {
    this.cam = camera; this.C = cfg.camera; this.yaw = 0; this.pitch = this.C.pitch; this.dist = this.C.dist;
    this.target = new THREE.Vector3(0, 1, 4); this.pos = new THREE.Vector3(0, 4, 12); this.trauma = 0; this.dragT = 9; this.t = 0;
    this.want = new THREE.Vector3(); this.cand = new THREE.Vector3();
  }
  drag(dx, dy) { this.yaw -= dx * this.C.dragSpeed; this.pitchOff = clamp((this.pitchOff || 0) + dy * this.C.dragSpeed * 0.6, -0.2, 0.45); this.dragT = 0; }
  shake(k) { this.trauma = Math.min(0.6, this.trauma + k); }
  /** Pulls the camera in front of any solid between it and the kitten, and out of any toy. */
  unblock(world, props) {
    const o = this.target, p = this.pos;
    const outOfToys = () => { for (const q of props || []) {
      const cx = p.x - q.x, cy = p.y - (q.y + q.k.hh), cz = p.z - q.z, d = Math.hypot(cx, cy, cz), r = q.r + 0.35;
      if (d < r && d > 1e-6) { p.x += cx / d * (r - d); p.y += cy / d * (r - d); p.z += cz / d * (r - d); }
    } };
    outOfToys();
    const tHit = this.cast(world, o, p), dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z;
    if (tHit < 1) p.set(o.x + dx * tHit, o.y + dy * tHit, o.z + dz * tHit);
    outOfToys();
  }
  /** Fraction of the way from o to p that is clear of every solid (1 = all clear), with a 0.3 m margin. */
  cast(world, o, p) {
    const dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z;
    let tHit = 1;
    for (const c of world.colliders) {
      if (c.thin) continue;
      // keep 0.3 m clear of solids; for one the kitten stands right against, test its true size
      const near = c.cyl ? Math.hypot(o.x - c.x, o.z - c.z) < c.r + 0.3 && o.y > c.y0 - 0.3 && o.y < c.y1 + 0.3 : o.x > c.x0 - 0.3 && o.x < c.x1 + 0.3 && o.z > c.z0 - 0.3 && o.z < c.z1 + 0.3 && o.y > c.y0 - 0.3 && o.y < c.y1 + 0.3;
      const m = near ? 0.15 : 0.3;
      if (c.cyl) {
        // vertical cylinder: circle in x/z, slab in y
        const R2 = (c.r + m) * (c.r + m), ox = o.x - c.x, oz = o.z - c.z, y0 = c.y0 - m, y1 = c.y1 + m;
        if (ox * ox + oz * oz < R2 && o.y > y0 && o.y < y1) continue;
        const A = dx * dx + dz * dz, B = 2 * (ox * dx + oz * dz), Cc = ox * ox + oz * oz - R2;
        let ta = 0, tb = 1;
        if (A > 1e-9) { const disc = B * B - 4 * A * Cc; if (disc < 0) continue; const sq = Math.sqrt(disc); ta = Math.max(ta, (-B - sq) / (2 * A)); tb = Math.min(tb, (-B + sq) / (2 * A)); }
        else if (Cc > 0) continue;
        if (Math.abs(dy) > 1e-9) { let ya = (y0 - o.y) / dy, yb = (y1 - o.y) / dy; if (ya > yb) { const q = ya; ya = yb; yb = q; } ta = Math.max(ta, ya); tb = Math.min(tb, yb); }
        else if (o.y < y0 || o.y > y1) continue;
        if (ta <= tb && ta < tHit) tHit = ta;
        continue;
      }
      const x0 = (c.cyl ? c.x - c.r : c.x0) - m, x1 = (c.cyl ? c.x + c.r : c.x1) + m, z0 = (c.cyl ? c.z - c.r : c.z0) - m, z1 = (c.cyl ? c.z + c.r : c.z1) + m, y0 = c.y0 - m, y1 = c.y1 + m;
      if (o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1 && o.z > z0 && o.z < z1) continue;
      let t0 = 0, t1 = 1, ok = true;
      for (const [a, d, lo, hi] of [[o.x, dx, x0, x1], [o.y, dy, y0, y1], [o.z, dz, z0, z1]]) {
        if (Math.abs(d) < 1e-9) { if (a < lo || a > hi) { ok = false; break; } continue; }
        let ta = (lo - a) / d, tb = (hi - a) / d; if (ta > tb) { const q = ta; ta = tb; tb = q; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 < tHit) tHit = t0;
    }
    return tHit;
  }
  update(dt, cat, moving, snap, world, props) {
    const C = this.C;
    this.t += dt; this.dragT += dt;
    if (moving && this.dragT > 1.5) { const behind = cat.yaw + Math.PI; let d = ((behind - this.yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; if (Math.abs(d) < 2.2) this.yaw += d * damp(C.autoAlign, dt); }
    const high = clamp((cat.y - 1) / 4, 0, 1);
    const pitch = lerp(C.pitch, C.pitchHigh, high) + (this.pitchOff || 0), dist = lerp(C.dist, C.distHigh, high);
    this.target.x = lerp(this.target.x, cat.x, snap ? 1 : damp(10, dt));
    this.target.z = lerp(this.target.z, cat.z, snap ? 1 : damp(10, dt));
    this.target.y = lerp(this.target.y, cat.y + 1.0, snap ? 1 : damp(cat.grounded ? 5 : 2.2, dt));
    // the wanted spot behind the kitten; if walls or furniture cut the view short, look from higher up instead
    const w = this.want, tg = this.target;
    let best = -1;
    for (const pc of [pitch, pitch + 0.3, pitch + 0.6, 0.95, 1.15]) {
      const cand = this.cand.set(tg.x + Math.sin(this.yaw) * Math.cos(pc) * dist, tg.y + Math.sin(pc) * dist, tg.z + Math.cos(this.yaw) * Math.cos(pc) * dist);
      // stay inside the space the kitten is in, under the ceiling
      { fitRay(cand, tg, -11.6, 11.6, -11.6, 11.6, C.maxY); }
      const clear = world ? this.cast(world, tg, cand) * cand.distanceTo(tg) : cand.distanceTo(tg);
      if (clear > best + 0.4) { best = clear; w.copy(cand); }
      if (clear >= Math.min(dist * 0.8, 4.5)) break;
    }
    // boxed in behind (a wall or the treehouse hut right at the kitten's back): swing round to the nearest clear side
    // never while the player steers: a camera that swings under the thumb bends the 1:1 stick
    if (world && best < 2.2 && this.dragT > 1 && !this.steering) {
      for (const off of [0.7, -0.7, 1.4, -1.4, 2.1, -2.1, Math.PI]) {
        const yw = this.yaw + off, pc = pitch + 0.3;
        const cand = this.cand.set(tg.x + Math.sin(yw) * Math.cos(pc) * dist, tg.y + Math.sin(pc) * dist, tg.z + Math.cos(yw) * Math.cos(pc) * dist);
        { fitRay(cand, tg, -11.6, 11.6, -11.6, 11.6, C.maxY); }
        if (this.cast(world, tg, cand) * cand.distanceTo(tg) >= Math.min(dist * 0.7, 4)) { this.yaw += off * damp(snap ? 60 : 4, dt); break; }
      }
    }
    this.pos.lerp(w, snap ? 1 : damp(this.steering ? Math.max(C.follow, 14) : C.follow, dt)); // steering: the view travels with the hero, never turns behind it
    if (world) this.unblock(world, props);
    this.cam.position.copy(this.pos);
    this.trauma = Math.max(0, this.trauma - dt * 1.4);
    const s = this.trauma * this.trauma * 0.25;
    this.cam.position.x += (Math.sin(this.t * 37) + Math.sin(this.t * 23.3)) * s; this.cam.position.y += (Math.sin(this.t * 31.7) + Math.sin(this.t * 19.1)) * s;
    this.cam.lookAt(this.target);
  }
}

// ---------------------------------------------------------------- Orbs
/** Glowing yarn orbs: collected on touch, pulled in during MEGA ZOOMIES, back after a short while. Two draw calls. */
class Orbs {
  constructor(scene, cfg) {
    this.scene = scene; this.cfg = cfg;
    this.list = cfg.orbs.spots.map(([x, y, z], i) => ({ hx: x, hy: y, hz: z, x, y, z, on: true, t: 0, ph: i * 1.7, pop: 1, color: i % YARN_COLORS.length }));
    const n = this.list.length;
    this.geo = new THREE.SphereGeometry(0.3, 14, 10);
    this.tex = canvasTex(128, 64, (g, w, h) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 3;
      for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, i * 9 - 20); g.bezierCurveTo(w * 0.3, i * 9 + 14, w * 0.7, i * 9 - 24, w, i * 9 - 20); g.stroke(); }
    });
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex });
    this.glowMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending });
    this.core = new THREE.InstancedMesh(this.geo, this.mat, n); this.glow = new THREE.InstancedMesh(this.geo, this.glowMat, n);
    this.core.frustumCulled = false; this.glow.frustumCulled = false; this.glow.renderOrder = 4;
    const c = new THREE.Color();
    this.list.forEach((o, i) => { c.set(YARN_COLORS[o.color]); this.core.setColorAt(i, c); this.glow.setColorAt(i, c); });
    scene.add(this.core, this.glow);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
  }
  /** Light tier: the orbs (about 20 px across on a phone) switch to a coarser sphere, a third of the triangles. */
  lite() { const g = new THREE.SphereGeometry(0.3, 10, 7); this.core.geometry = this.glow.geometry = g; this.geo.dispose(); this.geo = g; }
  /** magnet: pull radius in metres, 0 when off. Collected orbs are reported through ev. */
  /** occl(o) says an orb sits between the lens and the kitten where it would cover play or the thumbs. */
  update(dt, t, cat, magnet, ev, occl) {
    const C = this.cfg.orbs, cy = cat.y + 0.5, pull = this.cfg.fever.magnetSpeed * dt;
    for (let i = 0; i < this.list.length; i++) {
      const o = this.list[i];
      if (!o.on) { o.t -= dt; if (o.t <= 0) { o.on = true; o.x = o.hx; o.y = o.hy; o.z = o.hz; o.pop = 0; } }
      let sc = 0;
      if (o.on) {
        o.pop = Math.min(1, o.pop + dt * 3);
        const dx = cat.x - o.x, dy = cy - o.y, dz = cat.z - o.z, d = Math.hypot(dx, dy, dz);
        if (magnet > 0 && d < magnet && d > 1e-4) { const k = Math.min(d, pull) / d; o.x += dx * k; o.y += dy * k; o.z += dz * k; }
        else if (o.x !== o.hx || o.y !== o.hy || o.z !== o.hz) { const hx = o.hx - o.x, hy = o.hy - o.y, hz = o.hz - o.z, h = Math.hypot(hx, hy, hz), k = h > 1e-4 ? Math.min(1, 6 * dt / h) : 1; o.x += hx * k; o.y += hy * k; o.z += hz * k; if (k === 1) { o.x = o.hx; o.y = o.hy; o.z = o.hz; } }
        if (d < C.radius) { o.on = false; o.t = C.respawn; ev.push({ type: 'orb', x: o.x, y: o.y, z: o.z, color: o.color }); }
        else sc = o.pop * (1 + Math.sin(t * 4 + o.ph) * 0.08);
        // an orb in the way shrinks away (eased) and grows back once the camera has moved on
        o.hid = clamp((o.hid || 0) + (occl && occl(o) ? dt : -dt) * 5, 0, 1); sc *= 1 - o.hid;
      }
      this.p.set(o.x, o.y + Math.sin(t * 2.2 + o.ph) * 0.12, o.z); this.q.setFromEuler(this.e.set(0, t * 1.5 + o.ph, 0.4));
      this.m.compose(this.p, this.q, this.s.setScalar(sc)); this.core.setMatrixAt(i, this.m);
      this.m.compose(this.p, this.q, this.s.setScalar(sc * 1.45)); this.glow.setMatrixAt(i, this.m);
    }
    this.core.instanceMatrix.needsUpdate = true; this.glow.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.scene.remove(this.core, this.glow); this.core.dispose(); this.glow.dispose(); this.geo.dispose(); this.tex.dispose(); this.mat.dispose(); this.glowMat.dispose(); }
}

// ---------------------------------------------------------------- Dominoes
/** A row of standing books that topple one into the next when touched, and stand up again later. One draw call. */
class Dominoes {
  constructor(scene, cfg) {
    const D = cfg.dominoes; this.scene = scene; this.D = D; this.list = [];
    this.dx = Math.sin(D.yaw); this.dz = Math.cos(D.yaw);
    // st: 0 standing, 1 about to fall, 2 falling, 3 down, 4 standing up
    for (let i = 0; i < D.count; i++) this.list.push({ x: D.x + this.dx * i * D.gap, z: D.z + this.dz * i * D.gap, ang: 0, v: 0, st: 0, wait: 0, dir: 1, down: 0, passed: false });
    this.geo = new THREE.BoxGeometry(0.62, 0.95, 0.13); this.geo.translate(0, 0.475, 0);
    this.mat = new THREE.MeshStandardMaterial({ roughness: 0.55 });
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, D.count); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    const c = new THREE.Color();
    for (let i = 0; i < D.count; i++) this.mesh.setColorAt(i, c.set(CONFETTI[i % CONFETTI.length]));
    scene.add(this.mesh);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.p = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
    this.draw();
  }
  push(i, dir, wait) { const d = this.list[i]; if (!d || d.st !== 0) return; d.st = 1; d.dir = dir; d.wait = wait || 0; }
  /** Everything standing within r of a point falls away from it. */
  hit(x, z, r) { this.list.forEach((d, i) => { const ox = d.x - x, oz = d.z - z; if (Math.hypot(ox, oz) < r) this.push(i, ox * this.dx + oz * this.dz >= 0 ? 1 : -1); }); }
  /** pushers: bodies ({x,y,z,r}) that knock a book over by touching it. */
  update(dt, pushers, cat, ev) {
    let moved = false;
    for (let i = 0; i < this.list.length; i++) {
      const d = this.list[i];
      if (d.st === 0) { for (const p of pushers) { if (p.y > 0.9) continue; const ox = d.x - p.x, oz = d.z - p.z; if (Math.hypot(ox, oz) < p.r + 0.2) this.push(i, ox * this.dx + oz * this.dz >= 0 ? 1 : -1); } continue; }
      moved = true;
      if (d.st === 1) { d.wait -= dt; if (d.wait <= 0) d.st = 2; }
      else if (d.st === 2) {
        d.v += 16 * dt; d.ang += d.v * dt;
        const lim = this.list[i + d.dir] ? 1.3 : 1.5;
        if (d.ang > 0.5 && !d.passed) { d.passed = true; this.push(i + d.dir, d.dir, 0.02); }
        if (d.ang >= lim) { d.ang = lim; d.st = 3; d.down = 0; ev.push({ type: 'domino', x: d.x, z: d.z }); }
      } else if (d.st === 3) { d.down += dt; if (d.down > this.D.reset && Math.hypot(cat.x - d.x, cat.z - d.z) > 5) d.st = 4; }
      else { d.ang -= dt * 3; if (d.ang <= 0) { d.ang = 0; d.v = 0; d.st = 0; d.passed = false; } }
    }
    if (moved) this.draw();
  }
  draw() {
    this.list.forEach((d, i) => { this.q.setFromEuler(this.e.set(d.ang * d.dir, this.D.yaw, 0)); this.m.compose(this.p.set(d.x, 0, d.z), this.q, this.one); this.mesh.setMatrixAt(i, this.m); });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.scene.remove(this.mesh); this.mesh.dispose(); this.geo.dispose(); this.mat.dispose(); }
}

// ---------------------------------------------------------------- PawPrints
/** Pooled paw-print decals that fade out; all in one mesh. */
class PawPrints {
  constructor(scene, n) {
    this.scene = scene; this.n = n; this.i = 0; this.life = new Float32Array(n); this.live = false;
    this.pos = new Float32Array(n * 12); this.col = new Float32Array(n * 16);
    const uv = new Float32Array(n * 8), idx = [];
    for (let k = 0; k < n; k++) { uv.set([0, 0, 0, 1, 1, 1, 1, 0], k * 8); const b = k * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.geo.setIndex(idx);
    this.tex = canvasTex(64, 64, (g) => {
      g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(32, 42, 14, 12, 0, 0, TAU); g.fill();
      for (const [x, y] of [[14, 26], [25, 15], [39, 15], [50, 26]]) { g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.fill(); }
    });
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; scene.add(this.mesh);
    this.c = new THREE.Color();
  }
  stamp(x, y, z, yaw, color) {
    const k = this.i; this.i = (this.i + 1) % this.n;
    // the canvas top (the toes) is v = 1, so local +z (forward) carries the toes
    const s = 0.15, cs = Math.cos(yaw), sn = Math.sin(yaw), L = [[-s, -s], [-s, s], [s, s], [s, -s]];
    L.forEach(([lx, lz], j) => { this.pos[k * 12 + j * 3] = x + lx * cs + lz * sn; this.pos[k * 12 + j * 3 + 1] = y; this.pos[k * 12 + j * 3 + 2] = z - lx * sn + lz * cs; });
    this.c.set(color);
    for (let j = 0; j < 4; j++) { this.col[k * 16 + j * 4] = this.c.r; this.col[k * 16 + j * 4 + 1] = this.c.g; this.col[k * 16 + j * 4 + 2] = this.c.b; this.col[k * 16 + j * 4 + 3] = 0.7; }
    this.life[k] = 1; this.live = true;
    this.geo.attributes.position.needsUpdate = true;
  }
  update(dt) {
    if (!this.live) return;
    this.live = false;
    for (let k = 0; k < this.n; k++) {
      if (this.life[k] <= 0) continue;
      this.life[k] = Math.max(0, this.life[k] - dt / 3.5);
      const a = Math.min(0.7, this.life[k] * 1.4);
      for (let j = 0; j < 4; j++) this.col[k * 16 + j * 4 + 3] = a;
      if (this.life[k] > 0) this.live = true;
    }
    this.geo.attributes.color.needsUpdate = true;
  }
  dispose() { this.scene.remove(this.mesh); this.geo.dispose(); this.tex.dispose(); this.mat.dispose(); }
}

// ---------------------------------------------------------------- Ribbon
/** Rainbow comet ribbon behind the tail during MEGA ZOOMIES: one strip with a fixed buffer. */
class Ribbon {
  constructor(scene, n) {
    this.scene = scene; this.n = n; this.fade = 0;
    this.pos = new Float32Array(n * 6); this.col = new Float32Array(n * 8);
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    this.geo.setIndex(idx);
    this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
    this.c = new THREE.Color();
  }
  reset(x, y, z) { for (let i = 0; i < this.n * 2; i++) { this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; } }
  /** Adds the newest point (x,y,z) with its sideways direction (sx,sz); on = the fever is running. */
  update(dt, t, x, y, z, sx, sz, on) {
    this.fade = clamp(this.fade + (on ? dt * 6 : -dt * 2.5), 0, 1);
    this.mesh.visible = this.fade > 0;
    if (!this.mesh.visible) return;
    const w = 0.24;
    this.pos.copyWithin(6, 0, (this.n - 1) * 6);
    this.pos[0] = x - sx * w; this.pos[1] = y; this.pos[2] = z - sz * w; this.pos[3] = x + sx * w; this.pos[4] = y; this.pos[5] = z + sz * w;
    for (let i = 0; i < this.n; i++) {
      this.c.setHSL((t * 0.9 + i / this.n * 2) % 1, 1, 0.6);
      const a = (1 - i / (this.n - 1)) * 0.85 * this.fade;
      for (let j = 0; j < 2; j++) { const o = (i * 2 + j) * 4; this.col[o] = this.c.r; this.col[o + 1] = this.c.g; this.col[o + 2] = this.c.b; this.col[o + 3] = a; }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
  }
  dispose() { this.scene.remove(this.mesh); this.geo.dispose(); this.mat.dispose(); }
}

// ---------------------------------------------------------------- UIManager
const HTML = `
<canvas id="cv"></canvas>
<div class="nz-pulse" id="pulse"></div><div class="nz-lines" id="lines"></div>
<div class="hud" id="hud">
  <div class="ftue-dim" id="ftueDim" hidden></div>
  <div class="top">
    <div class="stats">
      <div class="pill starpill" id="starPill">${SVG.yarn}<span id="starN">0</span></div>
      <div class="pill hatbar" id="hatBar"><div class="meter"><span class="mcap" id="hatCap"></span><div class="track"><div class="fill" id="hatFill"></div></div></div><div class="sil" id="hatSil"></div></div>
    </div>
    <div class="combo out" id="combo"></div>
    <div class="right">
      <button class="pill icon" id="camBtn" aria-label="camera">${SVG.cam}<span class="cap" id="capCam"></span></button>
      <button class="pill icon" id="muteBtn" aria-label="sound"><span class="mi" id="muteI">${SVG.sound}</span><span class="cap" id="capMute"></span></button>
    </div>
  </div>
  <div class="pill ftue-card" id="ftue" hidden><span class="fs" id="ftueN"></span><span class="fi" id="ftueI"></span><span class="ft" id="ftueT"></span><button class="ftue-skip" id="ftueSkip"></button></div>
  <div class="banner" id="banner"><div class="ico" id="banI"></div><div class="t out" id="banT"></div></div>
  <div id="floats"></div>
  <div class="purr" id="purr"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="bg"/><circle cx="60" cy="60" r="50" class="fg" id="purrFg" pathLength="100"/></svg><div class="face">${SVG.face}</div><span class="cap" id="capPurr"></span></div>
  <div class="stick" id="stick"><div class="base" id="stickBase"><div class="knob" id="knob"></div></div></div>
  <button class="btn swipe" id="swipeBtn" aria-label="swipe">${SVG.swipe}<span class="cap" id="capSwipe"></span></button>
  <button class="btn jump" id="jumpBtn" aria-label="pounce">${SVG.paw}<span class="cap" id="capJump"></span></button>
  <div class="title keep" id="title"><div class="t1 out" id="t1"></div><div class="t2 out" id="t2"></div><button class="play" id="playBtn"></button><div class="tap out" id="tapT"></div></div>
  <div class="share-card" id="shareCard" hidden><img id="sharePreview" alt=""><button id="shareBtn" aria-label="Share"></button></div>
</div>`;

/** DOM HUD: yarn star counter, next-hat bar, combo banner, Purr-Meter ring, floating +N and the touch controls. */
class UIManager {
  constructor(root, game) {
    this.root = root; this.game = game;
    root.innerHTML = HTML;
    this.$ = (id) => root.querySelector('#' + id);
    this.floats = [];
    const fl = this.$('floats');
    for (let i = 0; i < 14; i++) { const d = document.createElement('div'); d.className = 'float out'; fl.appendChild(d); this.floats.push({ el: d, t: 0, x: 0, y: 0, z: 0 }); }
    this.fi = 0; this.shown = {}; this.v3 = new THREE.Vector3(); this.shareTimer = 0;
  }
  T(k) { const g = this.game, tab = g.cfg.strings[g.lang] || {}; return String(tab[k] || g.cfg.strings.en[k] || k); }
  texts() {
    const $ = this.$;
    $('t1').textContent = this.T('title1'); $('t2').textContent = this.T('title2'); $('playBtn').textContent = this.T('play'); $('tapT').textContent = this.T('tap');
    for (const [id, k] of [['capCam', 'cap_cam'], ['capPurr', 'cap_purr'], ['capSwipe', 'cap_swish'], ['capJump', 'cap_jump'], ['hatCap', this.shown.hatI && !/true$/.test(this.shown.hatI) ? 'cap_bonus' : 'cap_next']]) $(id).textContent = this.T(k);
    if (this.game.S) $('capMute').textContent = this.T(this.game.S.muted ? 'cap_muted' : 'cap_sound');
    this.root.dir = this.game.lang === 'ar' ? 'rtl' : 'ltr'; this.root.lang = this.game.lang;
    this.fitTitle();
  }
  /** Long titles shrink to fit the frame. */
  fitTitle() {
    // all writes, then all reads, then all writes: one layout instead of one per line (a slow phone paid ~170 ms at boot)
    const L = [['t1', 88], ['t2', 44], ['banT', 72]].map(([id, base]) => { const el = this.$(id); el.style.fontSize = ''; return [el, base]; });
    const u = (this.game.w || this.root.getBoundingClientRect().width) / 720 || 1, max = 660 * u;
    for (const x of L.map(([el, base]) => [el, base, el.scrollWidth])) if (x[2] > max) x[0].style.fontSize = Math.max(x[1] * 0.5, x[1] * max / x[2]) * u + 'px';
  }
  set(id, v) { if (this.shown[id] === v) return false; this.shown[id] = v; return true; }
  /** Restarts a CSS animation class without forcing a layout (removed now, added next frame). */
  replay(el, c) { el.classList.remove(c); requestAnimationFrame(() => el.classList.add(c)); }
  bump(id) { this.replay(this.$(id), 'bump'); }
  stars(n, bump) { if (this.set('stars', n)) { this.$('starN').textContent = String(n); if (bump) this.bump('starPill'); } }
  /** Next costume as a dark silhouette beside its progress bar; once all are worn, a star toward the next bonus. */
  hat(icon, f, locked) {
    if (this.set('hatI', icon + locked)) { const s = this.$('hatSil'); s.innerHTML = SVG[icon]; s.classList.toggle('locked', locked); this.$('hatCap').textContent = this.T(locked ? 'cap_next' : 'cap_bonus'); this.bump('hatBar'); }
    if (this.set('hatF', Math.round(f * 100))) this.$('hatFill').style.transform = `scaleX(${clamp(f, 0, 1)})`;
  }
  purr(f, fever) {
    if (this.set('purr', Math.round(f * 100))) this.$('purrFg').style.strokeDashoffset = String(100 - clamp(f, 0, 1) * 100);
    if (this.set('fever', fever)) { this.$('purr').classList.toggle('fever', fever); this.$('lines').classList.toggle('on', fever); this.$('pulse').classList.toggle('on', fever); }
  }
  combo(mul) {
    const el = this.$('combo');
    el.textContent = 'x' + mul + '!'; el.dataset.m = String(mul);
    this.replay(el, 'go');
  }
  banner(text, icon) {
    const t = this.$('banT'), i = this.$('banI');
    t.textContent = text || ''; i.innerHTML = icon ? SVG[icon] : '';
    for (const el of [t, i]) this.replay(el, 'go');
    this.fitTitle();
  }
  /** First-play coach card: step n of 3, its icon and one short line; null hides it and the spotlight. */
  ftue(stage, n) {
    const card = this.$('ftue'), dim = this.$('ftueDim');
    if (!stage) { card.hidden = true; dim.hidden = true; this.ftueStage = this.ftueKey = null; return; }
    const key = stage + ':' + this.game.lang; if (this.ftueKey === key) return; // a language change re-renders
    const first = !this.ftueStage || this.ftueStage === stage; this.ftueStage = stage; this.ftueKey = key;
    this.$('ftueN').textContent = n + '/3'; this.$('ftueI').innerHTML = SVG[stage === 'run' ? 'yarn' : stage === 'pounce' ? 'paw' : 'face'];
    this.$('ftueT').textContent = this.T('f_' + stage); this.$('ftueSkip').textContent = this.T('f_skip');
    card.hidden = false; dim.hidden = false;
    // a finished step is praised right in the card ("Nice!" with a pink flash) before the next line shows
    clearTimeout(this.ftueNiceT); card.classList.remove('nice');
    if (!first) {
      const t = this.$('ftueT'), next = t.textContent; t.textContent = this.T('f_nice'); card.classList.add('nice');
      this.replay(card, 'pop');
      this.ftueNiceT = setTimeout(() => { if (this.ftueKey === key) { t.textContent = next; card.classList.remove('nice'); } }, 800);
    }
  }
  /** Soft spotlight: the toyroom dims except a round window on the current target (a world point or a HUD element). */
  ftueSpot(camera, pos, w, h, el, alt) {
    const dim = this.$('ftueDim'); if (dim.hidden) return;
    const k = w / 720 || 1;
    let x, y, r = 150 * k;
    if (el) { if (this.spotElW !== w) { this.spotElW = w; this.spotEl = [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2, el.offsetWidth * 0.75]; } [x, y, r] = this.spotEl; }
    else if (pos) {
      this.v3.set(pos.x, pos.y, pos.z).project(camera);
      // a target behind the camera or off screen: light Mochi instead, the arrow at her feet shows the way
      if ((this.v3.z > 1 || Math.abs(this.v3.x) > 0.95 || Math.abs(this.v3.y) > 0.95) && alt) this.v3.set(alt.x, alt.y + 0.5, alt.z).project(camera);
      x = (this.v3.x * 0.5 + 0.5) * w; y = (-this.v3.y * 0.5 + 0.5) * h;
    }
    else { this.spotAt(dim, w / 2, h / 2, '200vmax', w, h); return; }
    this.spotAt(dim, x, y, r, w, h);
  }
  /** Moves the spotlight hole with a compositor-only transform; the gradient repaints only when its radius changes. */
  spotAt(dim, x, y, r, w, h) {
    const rs = typeof r === 'string' ? r : Math.round(r) + 'px';
    if (this.spotR !== rs) { this.spotR = rs; dim.style.setProperty('--sr', rs); }
    if (Math.abs(x - (this.spotX ?? -1e9)) < 0.5 && Math.abs(y - (this.spotY ?? -1e9)) < 0.5) return;
    this.spotX = x; this.spotY = y;
    dim.style.transform = `translate3d(${(x - 1.5 * w).toFixed(1)}px,${(y - 1.5 * h).toFixed(1)}px,0)`;
  }
  /** Floating "+N" at a world point. */
  float(x, y, z, html) {
    // one pop at a time: a newer pop retires the older one so numbers never stack on each other
    for (const o of this.floats) if (o.t > 0) { o.t = 0; o.el.style.opacity = '0'; }
    const f = this.floats[this.fi]; this.fi = (this.fi + 1) % this.floats.length;
    f.el.innerHTML = html; f.t = 1; f.x = x; f.y = y; f.z = z;
  }
  showShareCard(canvas) {
    const card = this.$('shareCard'), image = this.$('sharePreview'), button = this.$('shareBtn');
    try { image.src = canvas.toDataURL('image/jpeg', 0.88); } catch (e) { image.removeAttribute('src'); }
    button.textContent = this.T('share'); button.setAttribute('aria-label', this.T('share'));
    card.hidden = false; card.classList.remove('leaving');
    clearTimeout(this.shareTimer);
    this.shareTimer = setTimeout(() => { card.classList.add('leaving'); setTimeout(() => { card.hidden = true; card.classList.remove('leaving'); }, 420); }, 9000);
  }
  hideShareCard() { clearTimeout(this.shareTimer); const card = this.$('shareCard'); card.hidden = true; card.classList.remove('leaving'); }
  updateFloats(dt, camera, w, h) {
    for (const f of this.floats) {
      if (f.t <= 0) continue;
      f.t -= dt;
      if (f.t <= 0) { f.el.style.opacity = '0'; continue; }
      this.v3.set(f.x, f.y + (1 - f.t) * 1.4, f.z).project(camera);
      if (this.v3.z > 1) { f.el.style.opacity = '0'; continue; }
      const sx = (this.v3.x * 0.5 + 0.5) * w, sy = (-this.v3.y * 0.5 + 0.5) * h, sc = f.t > 0.85 ? 1 + (f.t - 0.85) * 3 : 1;
      f.el.style.transform = `translate(${sx}px,${sy}px) translate(-50%,-50%) scale(${sc})`;
      f.el.style.opacity = String(Math.min(1, f.t * 3));
    }
  }
}

// ---------------------------------------------------------------- Game
let app = null, pendingStart = null, lastWrite = Promise.resolve();

function run(mode) {
  if (app) { app.destroy(); app = null; }
  if (pendingStart) window.removeEventListener('three-ready', pendingStart);
  const start = () => {
    pendingStart = null;
    if (app) { app.destroy(); app = null; }
    try { app = new Game(mode === 'edit' ? 'edit' : 'play'); window.__started = true; }
    catch (e) { console.error('NEKO ZOOMIES could not start: ' + String((e && (e.stack || e.message)) || e)); app = null; }
    // dev:start
    window.__game = app;
    // dev:end
  };
  if (window.THREE) start(); else { pendingStart = start; window.addEventListener('three-ready', start, { once: true }); }
}

/** The whole session: loop, input, rules, save, quality. */
class Game {
  constructor(mode) {
    this.mode = mode; this.alive = true;
    // a saved config may predate newer settings: fill what it lacks (in edit mode into gameConfig itself, so it is saved)
    const raw = window.gameConfig && typeof window.gameConfig === 'object' ? window.gameConfig : {};
    this.cfg = fillDefaults(mode === 'edit' ? raw : JSON.parse(JSON.stringify(raw)));
    const cfg = this.cfg;
    this.root = document.getElementById('app') || document.body;
    this.qs = new URLSearchParams(location.search);
    this.speed = Number(this.qs.get('speed')) || 1;
    this.lang = detectLang(typeof navigator !== 'undefined' ? navigator.languages || [navigator.language] : []);
    this.reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // save: one slot; nothing is written until the player's own save was read
    this.S = { v: 1, stars: 0, muted: false, introZoomiesClaimed: true };
    this.pend = { stars: 0 };
    this.loaded = false; this.saveDue = 0; this.localPrefs = {};
    this.started = mode !== 'play'; this.demo = mode === 'play';
    this.now = 0; this.purr = 0; this.fever = 0; this.combo = 0; this.comboT = 0; this.freeze = 0; this.hatN = -1;
    this.welcomeActive = false; this.welcomeHits = 0; this.welcomeToys = []; this.welcomeOrbs = []; this.welcomeHintT = 0; this.shareCanvas = null;
    this.ftueStage = null; this.stillT = 0;
    this.idleT = 0; this.tilt = 0; this.lastYaw = 0; this.stepDist = 0; this.pawSide = 1; this.keyOn = -1; this.orbStreak = 0; this.orbT = 0;
    this.swipeAt = -9; this.lastTap = -9; this.moteT = 0; this.sentBoard = 0;
    this.event = null; this.eventT = cfg.events.first; this.eventN = 0;
    this.pianoLog = [];
    this.pusher = { x: 0, y: 0, z: 0, r: cfg.cat.radius }; this.pushers = [this.pusher];
    this.input = { x: 0, z: 0, keys: {}, stick: null, cam: null };
    this.ui = new UIManager(this.root, this);
    this.audio = new AudioEngine();
    // a low-end phone gets the light tier from the first frame: no MSAA, no shadow pass, 1x pixels, half the particles
    this.potato = cpuBenchMs() > this.cfg.perf.potatoMs;
    TEX_K = this.potato ? 0.5 : 1;
    this.setupRenderer();
    const pre = new Set(this.scene.children); this.trims = [];
    this.world = new WorldBuilder(this.scene, cfg); this.world.build();
    // the room never moves: its matrices are computed once, so a frame skips them (a slow phone spent ~10% of a frame here)
    for (const o of this.scene.children) if (!pre.has(o)) {
      o.updateMatrixWorld(true); o.traverse((x) => { x.matrixAutoUpdate = false; });  o.matrixWorldAutoUpdate = false;
      // light tier: the room's smallest trims (knobs, rivets, tiny books) are dropped, each was a draw call of a few pixels
      o.traverse((x) => { if (!x.isMesh || x.isInstancedMesh) return; if (!x.geometry.boundingSphere) x.geometry.computeBoundingSphere();
        if (x.geometry.boundingSphere.radius * x.matrixWorld.getMaxScaleOnAxis() < cfg.perf.potatoMinR) this.trims.push(x); });
    }
    this.props = new PhysicsProps(this.scene, this.world, cfg); this.makeProps();
    this.cat = new CatController(this.scene, cfg); this.cat.setSkin(cfg.skin);
    this.rig = new CameraRig(this.camera, cfg);
    this.orbs = new Orbs(this.scene, cfg);
    this.dominoes = new Dominoes(this.scene, cfg);
    this.paws = new PawPrints(this.scene, 28);
    this.ribbon = new Ribbon(this.scene, 36);
    this.fx = new Particles(this.scene, 520);
    this.disposables = [];
    this.rings = [];
    // guide arrow: a little yarn-pink cone that floats beside Mochi and points at the next yarn when the kitten stalls
    const gg = new THREE.ConeGeometry(0.2, 0.46, 12), gm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xff6fa8, emissiveIntensity: 0.55, roughness: 0.4 });
    this.disposables.push(gg, gm); this.guide = new THREE.Mesh(gg, gm); this.guide.name = 'guide-arrow'; this.guide.visible = false; this.scene.add(this.guide);
    const rg = new THREE.RingGeometry(0.82, 1, 40); this.disposables.push(rg);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 3; this.scene.add(m); this.disposables.push(m.material); this.rings.push({ m, t: 0, size: 3 });
    }
    this.makeRobot(); this.makeFish(); this.makeEvents();
    // small room details (knobs, books, trims) drop out of the shadow pass: it drew ~200 calls, these were most of them
    this.scene.updateMatrixWorld(true);
    const keep = new Set([this.cat.root, this.robot && this.robot.g]); for (const p of this.props.list) keep.add(p.mesh);
    const trim = (o) => { if (keep.has(o)) return; for (const c of o.children) trim(c); if (!o.isMesh || !o.castShadow || o.isInstancedMesh) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < this.cfg.perf.shadowMinR) o.castShadow = false; };
    trim(this.scene);
    // a grouped toy (train, plush, cup) keeps one shadow, from its biggest part; the kitten drops its tiniest bits
    const R = (o) => { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); };
    for (const p of this.props.list) { if (p.mesh.isMesh) { p.shadowMesh = p.mesh; continue; } let big = null, br = -1; p.mesh.traverse((o) => { if (o.isMesh && o.castShadow) { const r = R(o); if (r > br) { br = r; big = o; } o.castShadow = false; } }); if (big) big.castShadow = true; p.shadowMesh = big; }
    this.cat.root.traverse((o) => { if (o.isMesh && o.castShadow && R(o) < this.cfg.perf.catShadowMinR) o.castShadow = false; });
    this.ui.texts();
    this.syncHats(false); this.refreshHud();
    let touch = false;
    try { touch = !!lib.shouldUseTouchControls(); } catch (e) { touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; }
    this.ui.$('hud').classList.toggle('touch', touch);
    if (mode === 'edit') { this.ui.$('hud').classList.add('edit'); this.ui.$('title').classList.add('gone'); }
    else { this.bindInput(); this.loadSave(0); }
    this.showParams();
    this.onResize = () => this.fit(); window.addEventListener('resize', this.onResize);
    this.onVis = () => { this.audio.suspend(document.hidden); if (document.hidden) this.flushSave(); };
    document.addEventListener('visibilitychange', this.onVis);
    this.fit();
    // light tier: surface detail that costs a slow GPU most per pixel (bump lookups, anisotropic taps) is dropped
    if (this.potato) { this.lighten(); this.setLambert(); }
    // prewarm every program now, hidden effects included, so none compiles mid-play
    const hid = []; this.scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } });
    this.renderer.compile(this.scene, this.camera); for (const o of hid) o.visible = false;
    this.last = performance.now(); this.perf = { acc: 0, n: 0, slow: 0, tier: this.potato ? 0 : 2 }; if (this.potato) this.fx.limit = this.fx.n / 2;
    this.frame = this.frame.bind(this);
    this.raf = requestAnimationFrame(this.frame);
    this.debug = this.makeDebug();
  }

  setupRenderer() {
    const cv = this.root.querySelector('#cv');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !this.potato, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
    // PCFShadowMap is the soft filter in this Three.js release
    r.shadowMap.enabled = !this.potato; r.shadowMap.type = THREE.PCFShadowMap; r.debug.checkShaderErrors = false;
    this.dpr = this.potato ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.5); r.setPixelRatio(this.dpr);
    const sc = this.scene = new THREE.Scene(); sc.background = new THREE.Color(0xffe9c9);
    sc.fog = new THREE.FogExp2(0xffecd2, 0.011);
    this.camera = new THREE.PerspectiveCamera(this.cfg.camera.fov, 9 / 16, 0.1, 120);
    sc.add(new THREE.HemisphereLight(0xfff8e7, 0xd8b4e2, 1.55));
    const sun = this.sun = new THREE.DirectionalLight(0xffdca8, 2.6);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    const s2 = sun.shadow.camera; s2.left = -14; s2.right = 14; s2.top = 14; s2.bottom = -14; s2.near = 1; s2.far = 50; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    sc.add(sun); sc.add(sun.target);
    const rim = new THREE.DirectionalLight(0xa9d8ff, 0.9); rim.position.set(6, 6, -12); sc.add(rim);
  }
  makeProps() {
    const P = this.props, s = 0.76, sx = 0.9;
    let c = 0;
    const stack = (x, y, z, n, yaw) => { const t = []; for (let i = 0; i < n; i++) t.push(P.add('block', x, y + i * s, z, { color: c++, yaw })); for (let i = 1; i < n; i++) t[i].support = t[i - 1]; };
    // block pyramid and a tower on the rug
    const pyr = [];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) pyr.push(P.add('block', 1.5 + (i - (2 - row) / 2) * sx, row * s, 1.2, { color: c++, yaw: 0 }));
    for (const b of pyr) if (b.y > 0) b.support = pyr.find((o) => o.y === b.y - s && Math.abs(o.x - b.x) < sx * 0.6) || pyr.find((o) => o.y === b.y - s);
    stack(-0.9, 0, 0.2, 4, 0.2);
    // chest: toy train and a plush
    for (let i = 0; i < 3; i++) P.add('train', -8.0 + i * 0.85, 1.2, -9.4, { color: i, yaw: Math.PI / 2 });
    P.add('plush', -6.5, 1.2, -8.5, { color: 0, yaw: 0.4 });
    // sofa back: plushies waiting to be swatted
    P.add('plush', -11.7, 2.3, -5.2, { color: 1, yaw: Math.PI / 2 }); P.add('plush', -11.7, 2.3, -2.8, { color: 2, yaw: Math.PI / 2 });
    // desk: block tower, mugs on the edge, pencils
    stack(-4.4, 2.5, -10.9, 3, -0.3);
    P.add('cup', -3.0, 2.5, -9.98, { yaw: 0.5 }); P.add('cup', -1.9, 2.5, -9.98, { yaw: 2 }); P.add('cup', -0.6, 2.5, -9.98, { yaw: 4 });
    for (let i = 0; i < 3; i++) P.add('pencil', -3.2 + i * 0.5, 2.5, -10.8 + (i % 2) * 0.25, { color: i, yaw: 0.2 * i });
    // shelves: something on every edge
    const T = this.world.shelfTops;
    P.add('plush', 0.7, T[0], -10.25, { color: 2, yaw: 0 }); P.add('cup', 1.8, T[0], -10.05, { yaw: 1 });
    P.add('block', 2.9, T[1], -10.2, { color: c++, yaw: 0 }); P.add('cup', 3.6, T[1], -10.05, { yaw: 3 }); P.add('block', 4.25, T[1], -10.2, { color: c++, yaw: 0 });
    P.add('train', 5.3, T[2], -10.2, { color: 1, yaw: 0 }); P.add('cup', 6.4, T[2], -10.05, { yaw: 5 });
    // floor: balls and yarn
    [[1, -3], [-6, 8.6], [9.8, -1.2]].forEach(([x, z]) => P.add('beach', x, 0, z));
    [[4.6, 5.2], [-1.2, 5.6], [5.4, -5.6]].forEach(([x, z], i) => P.add('yarn', x, 0, z, { color: i }));
    P.add('beach', 8.8, this.world.clouds[0][3], -10.2);
  }
  /** A wind-up robot that trundles round the room and shoves the toys in its way. */
  makeRobot() {
    const g = new THREE.Group(), D = this.disposables;
    const add = (geo, color, sx, sy, sz, x, y, z, extra) => { const mat = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.4 }, extra)); D.push(geo, mat); const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    add(new THREE.CylinderGeometry(1, 1, 1, 20), 0x3bd6c6, 0.52, 0.42, 0.52, 0, 0.26, 0);
    add(new THREE.SphereGeometry(1, 18, 10, 0, TAU, 0, Math.PI / 2), 0xd9f7ff, 0.4, 0.3, 0.4, 0, 0.46, 0, { transparent: true, opacity: 0.85 });
    add(new THREE.CylinderGeometry(1, 1, 1, 20), 0xff9f43, 0.55, 0.1, 0.55, 0, 0.08, 0);
    for (const sx of [-1, 1]) add(new THREE.SphereGeometry(1, 10, 8), 0x241826, 0.07, 0.07, 0.04, sx * 0.17, 0.34, 0.5);
    add(new THREE.CylinderGeometry(1, 1, 1, 6), 0x555555, 0.015, 0.2, 0.015, 0, 0.84, 0);
    this.robotLamp = add(new THREE.SphereGeometry(1, 10, 8), 0xff3d71, 0.06, 0.06, 0.06, 0, 0.96, 0, { emissive: 0xff3d71, emissiveIntensity: 0.6 });
    this.scene.add(g);
    const [x, z] = this.cfg.robot.path[0];
    this.robot = { g, x, y: 0, z, r: 0.55, i: 1, yaw: 0, col: this.world.cylc(x, z, 0.55, 0, 0.76, { tag: 'robot' }) };
  }
  updateRobot(dt) {
    const R = this.robot, C = this.cfg.robot, [tx, tz] = C.path[R.i], dx = tx - R.x, dz = tz - R.z, d = Math.hypot(dx, dz);
    if (d < 0.2) R.i = (R.i + 1) % C.path.length;
    else {
      const nx = dx / d, nz = dz / d, c = this.cat, st = C.speed * dt;
      // it waits rather than drive into the kitten
      const ahead = (c.x - R.x) * nx + (c.z - R.z) * nz, side = Math.abs((c.x - R.x) * nz - (c.z - R.z) * nx);
      if (!(ahead > 0 && ahead < 1.5 && side < 1 && c.y < 0.8)) { R.x += nx * st; R.z += nz * st; }
      R.yaw = c.turn(R.yaw, Math.atan2(nx, nz), dt * 4);
    }
    R.col.x = R.x; R.col.z = R.z;
    R.g.position.set(R.x, Math.abs(Math.sin(this.now * 9)) * 0.02, R.z); R.g.rotation.y = R.yaw;
    this.robotLamp.material.emissiveIntensity = 0.4 + Math.sin(this.now * 6) * 0.4;
    for (const p of this.props.list) {
      if (p.y > 0.8) continue;
      const ox = p.x - R.x, oz = p.z - R.z, o = Math.hypot(ox, oz), m = R.r + p.r;
      if (o >= m || o < 1e-4) continue;
      this.props.wake(p); p.x += ox / o * (m - o); p.z += oz / o * (m - o);
      if (p.cd <= 0) { p.cd = 1; this.props.impulse(p, ox / o * 3, 2.2, oz / o * 3); }
    }
  }
  /** Giant golden fish trophies on the three highest perches. */
  makeFish() {
    const D = this.disposables, body = new THREE.SphereGeometry(1, 16, 12), tail = new THREE.ConeGeometry(1, 1, 3);
    const gold = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0x9a6a00, roughness: 0.2, metalness: 0.5 });
    D.push(body, tail, gold);
    this.fish = this.cfg.fish.spots.map(([x, y, z], i) => {
      const g = new THREE.Group(); g.position.set(x, y, z);
      const b = new THREE.Mesh(body, gold); b.scale.set(0.5, 0.34, 0.18); g.add(b);
      const tl = new THREE.Mesh(tail, gold); tl.scale.set(0.27, 0.34, 0.12); tl.rotation.z = Math.PI / 2; tl.position.x = -0.6; g.add(tl);
      g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
      this.scene.add(g);
      return { g, x, y, z, on: true, t: 0, ph: i * 2 };
    });
  }
  updateFish(dt) {
    const c = this.cat;
    for (const f of this.fish) {
      if (!f.on) { f.t -= dt; if (f.t <= 0) { f.on = true; f.g.visible = true; } continue; }
      f.g.rotation.y += dt * 1.6; f.g.position.y = f.y + Math.sin(this.now * 2 + f.ph) * 0.12;
      if (this.demo || Math.hypot(c.x - f.x, c.y + 0.5 - f.y, c.z - f.z) > 1.15) continue;
      f.on = false; f.g.visible = false; f.t = this.cfg.fish.respawn;
      this.gain(this.cfg.score.fish, f.x, f.y + 0.4, f.z); this.addPurr(this.cfg.purr.knock * 2);
      this.ui.banner('', 'fish'); this.audio.fanfare(); this.audio.meow(); c.meow(); buzz('success'); this.rig.shake(0.2);
      this.fx.emit(f.x, f.y, f.z, 40, { color: ['#ffd23f', '#ffffff', '#ffb11f'], kind: 1, speed: 4.5, up: 5, life: 1.3, size: 0.42 });
      this.fx.emit(f.x, f.y, f.z, 30, { color: CONFETTI, kind: 3, speed: 4, up: 6, life: 1.5, size: 0.26, g: 8 });
    }
  }
  /** The two visiting events: a red laser dot to catch, and bubbles from the whale. */
  makeEvents() {
    const D = this.disposables;
    const g = new THREE.Group(), dotG = new THREE.CircleGeometry(0.2, 20), dotM = new THREE.MeshBasicMaterial({ color: 0xff1a3c });
    const glowG = new THREE.CircleGeometry(0.6, 24), glowM = new THREE.MeshBasicMaterial({ color: 0xff3355, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
    D.push(dotG, dotM, glowG, glowM);
    const dot = new THREE.Mesh(dotG, dotM), glow = new THREE.Mesh(glowG, glowM);
    dot.rotation.x = -Math.PI / 2; glow.rotation.x = -Math.PI / 2; dot.position.y = 0.045; glow.position.y = 0.04; g.add(glow, dot); g.visible = false; this.scene.add(g);
    this.laserMesh = g; this.laserGlow = glow;
    const ag = new THREE.ConeGeometry(0.34, 0.7, 4), am = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0x9a6a00, roughness: 0.4 }); D.push(ag, am);
    this.arrow = new THREE.Mesh(ag, am); this.arrow.rotation.x = Math.PI; this.arrow.visible = false; this.scene.add(this.arrow);
    const bg = new THREE.SphereGeometry(0.34, 14, 10), bm = new THREE.MeshBasicMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.55, depthWrite: false }); D.push(bg, bm);
    this.bubbleMesh = new THREE.InstancedMesh(bg, bm, 12); this.bubbleMesh.frustumCulled = false; this.bubbleMesh.renderOrder = 4; this.scene.add(this.bubbleMesh);
    this.bubbles = []; for (let i = 0; i < 12; i++) this.bubbles.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vz: 0, ph: i });
    this.bm4 = new THREE.Matrix4(); this.bq = new THREE.Quaternion(); this.bp = new THREE.Vector3(); this.bs = new THREE.Vector3();
    this.drawBubbles();
  }
  drawBubbles() {
    this.bubbles.forEach((b, i) => { this.bm4.compose(this.bp.set(b.x, b.y, b.z), this.bq, this.bs.setScalar(b.on ? 1 + Math.sin(this.now * 5 + b.ph) * 0.08 : 0)); this.bubbleMesh.setMatrixAt(i, this.bm4); });
    this.bubbleMesh.instanceMatrix.needsUpdate = true;
  }
  /** A random spot of open floor at least minD from (x,z). */
  floorSpot(x, z, minD) {
    for (let k = 0; k < 30; k++) {
      const px = rand(-10.5, 10.5), pz = rand(-9, 10.5);
      if (Math.hypot(px - x, pz - z) < minD) continue;
      if (this.floorFree(px, pz)) return { x: px, z: pz };
    }
    return { x: 0, z: 4 };
  }
  floorFree(px, pz) {
    for (const c of this.world.colliders) {
      if (c.y0 > 0.6) continue;
      if (c.cyl ? Math.hypot(px - c.x, pz - c.z) < c.r + 0.6 : px > c.x0 - 0.6 && px < c.x1 + 0.6 && pz > c.z0 - 0.6 && pz < c.z1 + 0.6) return false;
    }
    return true;
  }
  startEvent(kind) {
    const E = this.cfg.events, c = this.cat;
    if (kind === 'laser') { const s = this.floorSpot(c.x, c.z, 4); this.event = { kind, life: E.laserLife, x: s.x, z: s.z, tx: s.x, tz: s.z, darts: E.darts, wander: 1, fast: false }; }
    else { this.event = { kind, life: E.bubbleLife, next: 0 }; }
    this.ui.banner('', kind === 'laser' ? 'dot' : 'bubble'); this.audio.sparkle();
  }
  endEvent() { this.event = null; this.eventT = this.cfg.events.every; this.laserMesh.visible = false; this.arrow.visible = false; }
  updateEvents(dt) {
    const E = this.cfg.events, c = this.cat, ev = this.event, W = this.world.whale;
    if (!ev) {
      if (!this.demo && this.mode === 'play') { this.eventT -= dt; if (this.eventT <= 0) this.startEvent(this.eventN++ % 2 ? 'bubbles' : 'laser'); }
    } else {
      ev.life -= dt;
      let ax = W.x, ay = W.y + 1.6, az = W.z;
      if (ev.kind === 'laser') {
        const d = Math.hypot(c.x - ev.x, c.z - ev.z), far = Math.hypot(ev.tx - ev.x, ev.tz - ev.z);
        if (far < 0.3) ev.fast = false;
        if (d < E.catchDist && c.y < 1 && !ev.fast) {
          this.gain(this.cfg.score.laser, ev.x, 1, ev.z); this.addPurr(this.cfg.purr.knock * 2);
          this.fx.emit(ev.x, 0.3, ev.z, 36, { color: ['#ff2d4a', '#ffffff', '#ffd23f'], kind: 1, speed: 4, up: 5, life: 1.1, size: 0.38 });
          this.audio.fanfare(); this.audio.meow(); c.meow(); buzz('success'); this.shock(ev.x, 0.05, ev.z, 0xff5d6c, 3.5);
          this.endEvent(); return;
        }
        if (d < E.flee && ev.darts > 0 && !ev.fast) { ev.darts--; ev.fast = true; const s = this.floorSpot(c.x, c.z, 4.5); ev.tx = s.x; ev.tz = s.z; this.audio.pop(); }
        else if (far < 0.3) { ev.wander -= dt; if (ev.wander <= 0) { ev.wander = rand(1, 2.2); const wx = ev.x + rand(-2, 2), wz = ev.z + rand(-2, 2); if (this.floorFree(wx, wz)) { ev.tx = wx; ev.tz = wz; } } }
        if (far > 1e-3) { const st = Math.min(far, (ev.fast ? 11 : 2.2) * dt); ev.x += (ev.tx - ev.x) / far * st; ev.z += (ev.tz - ev.z) / far * st; }
        this.laserMesh.visible = true; this.laserMesh.position.set(ev.x, 0, ev.z); this.laserGlow.scale.setScalar(1 + Math.sin(this.now * 10) * 0.2);
        ax = ev.x; ay = 1.5; az = ev.z;
      } else {
        ev.next -= dt;
        if (ev.next <= 0) { ev.next = E.bubbleEvery; const b = this.bubbles.find((o) => !o.on); if (b) { const a = rand(0, TAU); Object.assign(b, { on: true, x: W.x, y: W.y, z: W.z, vx: Math.cos(a) * rand(0.1, 0.7), vz: Math.sin(a) * rand(0.1, 0.7) }); } }
      }
      this.arrow.visible = true; this.arrow.position.set(ax, ay + Math.abs(Math.sin(this.now * 4)) * 0.4, az); this.arrow.rotation.y = this.now * 2;
      if (ev.life <= 0) this.endEvent();
    }
    // bubbles keep rising after the event ends
    let any = false;
    for (const b of this.bubbles) {
      if (!b.on) continue;
      any = true;
      b.y += 1.5 * dt; b.x += b.vx * dt; b.z += b.vz * dt;
      const hit = Math.hypot(c.x - b.x, c.y + 0.5 - b.y, c.z - b.z) < 0.95;
      if (hit || b.y > 7) {
        b.on = false; this.fx.emit(b.x, b.y, b.z, 8, { color: ['#bfeaff', '#ffffff'], speed: 2.5, up: 1.5, life: 0.5, size: 0.2 });
        if (hit) { this.audio.pop(); this.gain(this.cfg.score.bubble, b.x, b.y + 0.3, b.z); this.addPurr(this.cfg.purr.bat); }
      }
    }
    if (any || this.bubblesDrawn) this.drawBubbles();
    this.bubblesDrawn = any;
  }

  // ---------------- save
  loadSave(tries) {
    // a read that never answers counts as failed after 8 s and is tried again; the last write of a previous run() goes first
    const read = () => Promise.race([Promise.resolve().then(() => lib.getUserGameState()), new Promise((res, rej) => setTimeout(() => rej(new Error('save read timed out')), 8000))]);
    lastWrite.then(read).then((r) => {
      if (!this.alive) return;
      const st = r && r.state, merged = mergePlayerSave(this.S, st, this.pend.stars);
      this.S = merged.state; this.pend.stars = 0;
      const S = this.S;
      // a choice made before the save arrived wins over the saved one
      Object.assign(S, this.localPrefs);
      this.loaded = true;
      this.audio.setMuted(S.muted);
      this.syncHats(false); this.refreshHud();
      this.sentBoard = Math.floor(this.stars / this.cfg.score.boardEvery);
      if (this.started && !S.introZoomiesClaimed) this.armWelcome();
    }).catch(() => { if (this.alive) setTimeout(() => this.loadSave(tries + 1), Math.min(8000, 600 * (tries + 1))); });
  }
  get stars() { return this.S.stars + this.pend.stars; }
  flushSave() {
    this.saveDue = 0;
    if (!this.loaded || this.mode !== 'play' || this.demo) return;
    const snap = JSON.parse(JSON.stringify(this.S));
    lastWrite = lastWrite.then(() => lib.saveUserGameState(snap)).catch(() => {});
  }
  board() { try { Promise.resolve(lib.addPlayerScoreToLeaderboard(this.stars)).catch(() => {}); } catch (e) { /* no board here */ } }
  showParams() {
    try {
      lib.showGameParameters({ name: 'Neko Zoomies', params: {
        'Kitten speed': { key: 'cat.speed', type: 'slider', min: 3, max: 10, step: 0.1 },
        'Jump power': { key: 'cat.jump', type: 'slider', min: 6, max: 12, step: 0.1 },
        'Stars per yarn orb': { key: 'score.orb', type: 'slider', min: 1, max: 10, step: 1 },
        'Purr per yarn orb': { key: 'purr.orb', type: 'slider', min: 1, max: 20, step: 0.5 },
        'Zoomies seconds': { key: 'fever.time', type: 'slider', min: 5, max: 30, step: 1 },
        'Seconds between events': { key: 'events.every', type: 'slider', min: 30, max: 180, step: 5 },
      } });
    } catch (e) { /* host without a settings panel */ }
  }

  // ---------------- rules
  /** Yarn stars: the one number everything pays into. Nothing counts during the attract show. */
  gain(n, x, y, z) {
    if (this.demo || this.mode !== 'play') return;
    (this.loaded ? this.S : this.pend).stars += n; this.saveDue = this.saveDue || this.now + 2;
    this.ui.stars(this.stars, true);
    if (x !== undefined) this.ui.float(x, y, z, `${SVG.star}+${n}`);
    this.syncHats(true);
    const b = Math.floor(this.stars / this.cfg.score.boardEvery);
    if (this.loaded && b !== this.sentBoard) { this.sentBoard = b; this.board(); }
  }
  addPurr(n) {
    if (this.demo || this.fever > 0 || this.mode !== 'play') return;
    this.purr = Math.min(this.cfg.purr.max, this.purr + n);
    if (this.purr >= this.cfg.purr.max) this.startFever();
  }
  startFever() {
    const c = this.cat;
    if (this.welcomeActive) {
      this.welcomeActive = false; this.ftueStage = null; this.S.introZoomiesClaimed = true; this.saveDue = this.now + 0.5;
    }
    // speed and jump height double (height goes with the square of take-off speed); the soft-fall height follows
    const K = this.cfg.cat, F = this.cfg.fever;
    c.C = Object.assign({}, K, { speed: K.speed * F.speedMul, accel: K.accel * F.speedMul, jump: K.jump * Math.sqrt(F.jumpMul), softFall: K.softFall * F.jumpMul });
    this.fever = F.time; c.fever = true; this.audio.fever = true;
    this.ui.banner(this.ui.T('zoomies')); this.audio.fanfare(); this.audio.meow(); c.meow(); buzz('success');
    const tip = this.tailTip();
    this.ribbon.reset(tip.x, tip.y, tip.z);
    this.shock(c.x, c.y + 0.05, c.z, 0xffe14d, 6);
    this.fx.emit(c.x, c.y + 0.6, c.z, 50, { color: CONFETTI, kind: 3, speed: 5, up: 7, life: 1.5, size: 0.26, g: 8 });
  }
  endFever() {
    const c = this.cat; this.fever = 0; this.purr = 0; c.C = this.cfg.cat; c.fever = false; this.audio.fever = false;
    if (this.mode === 'play' && !this.demo) this.showShareMoment(this.ui.T('shareCombo'));
  }
  /** Works out which costumes the star total has earned, wears the newest head and back items, and feeds the HUD bar. */
  syncHats(celebrate) {
    const H = this.cfg.hats, n = this.stars, B = this.cfg.score.bonusEvery;
    let k = 0; while (k < H.length && n >= H[k].at) k++;
    if (k !== this.hatN) {
      const up = k > this.hatN && this.hatN >= 0; this.hatN = k;
      const own = H.slice(0, k).map((h) => h.id), head = own.filter((id) => !BACK_ITEMS.includes(id)).pop(), back = own.filter((id) => BACK_ITEMS.includes(id)).pop();
      this.cat.wear([head, back].filter(Boolean));
      if (up && celebrate) this.celebrate(H[k - 1].id);
    }
    if (k < H.length) { const prev = k ? H[k - 1].at : 0; this.ui.hat(H[k].id, (n - prev) / (H[k].at - prev), true); return; }
    const last = H[H.length - 1].at, b = Math.floor((n - last) / B);
    if (this.bonusN !== undefined && b > this.bonusN && celebrate) this.celebrate(null);
    this.bonusN = b;
    this.ui.hat('star', (n - last - b * B) / B, false);
  }
  /** New costume (or, after the last one, a star bonus): fanfare, confetti, hearts. */
  celebrate(id) {
    const c = this.cat;
    this.ui.banner(id ? this.ui.T('hat_' + id) : '', id || 'star');
    this.audio.fanfare(); this.audio.meow(); c.meow(); c.squashV = 9; buzz('success');
    this.shock(c.x, c.y + 0.05, c.z, 0xff9ef0, 5);
    this.fx.emit(c.x, c.y + 1, c.z, 60, { color: CONFETTI, kind: 3, speed: 5, up: 8, life: 1.8, size: 0.28, g: 8 });
    this.fx.emit(c.x, c.y + 1, c.z, 16, { color: ['#ff6f91', '#ff9ec4'], kind: 2, speed: 2.5, up: 4, life: 1.4, size: 0.5, g: 2 });
    if (id) this.showShareMoment(this.ui.T('hat_' + id));
    this.flushSave();
  }
  /** A toy fell off something: combo multiplier, star burst, hit-stop. */
  knock(e) {
    const Sc = this.cfg.score, p = e.p;
    // toys the robot or the tidy-up dropped pay nothing
    if (this.now - p.hotT > Sc.knockMemory) return;
    this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = Sc.comboWindow;
    const mul = Sc.comboMul[Math.min(this.combo, Sc.comboMul.length) - 1], high = e.drop > Sc.highDrop;
    this.gain((high ? Sc.knockHigh : Sc.knock) * mul, p.x, p.y + 0.9, p.z); this.addPurr(this.cfg.purr.knock);
    if (mul > 1 && !this.demo) this.ui.combo(mul);
    this.freeze = Sc.hitStop;
    this.audio.chime(this.combo + 2); buzz('tap');
    this.fx.emit(p.x, p.y + 0.3, p.z, 12 + mul * 4, { color: ['#ffd23f', '#ffffff', '#ff9f43'], kind: 1, speed: 3.5, up: 4, life: 0.9, size: 0.36 });
    if (mul >= 3) this.fx.emit(p.x, p.y + 0.5, p.z, 6, { color: ['#ff6f91', '#ff9ec4'], kind: 2, speed: 2, up: 3.5, life: 1.2, size: 0.45, g: 2 });
    if (mul >= 5) this.fx.emit(p.x, p.y + 0.5, p.z, 24, { color: CONFETTI, kind: 3, speed: 4, up: 6, life: 1.4, size: 0.24, g: 8 });
    if (high) this.rig.shake(0.12);
  }
  /** A toy was batted, shoved or swiped. */
  bat(p) {
    if (p.cd > 0) return;
    p.cd = 1.2;
    this.gain(this.cfg.score.bat, p.x, p.y + p.k.hh + 0.5, p.z); this.addPurr(this.cfg.purr.bat);
    this.fx.emit(p.x, p.y + p.k.hh, p.z, 5, { color: ['#ffffff', '#ffe27a'], kind: 1, speed: 2, up: 2, life: 0.5, size: 0.26 });
    if (this.fever > 0) this.fx.emit(p.x, p.y + p.k.hh, p.z, 14, { color: CONFETTI, kind: 3, speed: 4, up: 5, life: 1.1, size: 0.22, g: 8 });
  }
  /** Expanding ring on the ground. */
  shock(x, y, z, color, size) {
    const r = this.rings.find((o) => o.t <= 0) || this.rings[0];
    r.t = 0.5; r.size = size; r.m.visible = true; r.m.position.set(x, y, z); r.m.material.color.set(color);
  }
  updateRings(dt) {
    for (const r of this.rings) {
      if (r.t <= 0) { r.m.visible = false; continue; }
      r.t -= dt;
      const k = 1 - Math.max(0, r.t) / 0.5;
      r.m.scale.setScalar(0.3 + k * r.size); r.m.material.opacity = (1 - k) * 0.75;
    }
  }
  tailTip() { const v = this.tipV || (this.tipV = new THREE.Vector3()); this.cat.tail[5].getWorldPosition(v); return v; }
  refreshHud() {
    this.ui.stars(this.stars, false);
    this.ui.$('muteI').innerHTML = this.S.muted ? SVG.mute : SVG.sound;
    this.ui.$('capMute').textContent = this.ui.T(this.S.muted ? 'cap_muted' : 'cap_sound'); this.ui.$('muteBtn').classList.toggle('off', !!this.S.muted);
  }

  // ---------------- input
  bindInput() {
    const $ = this.ui.$, root = this.root, inp = this.input;
    const u = () => (this.w || 720) / 720; // fit() keeps this.w; a rect read on every pointermove forced a layout
    this.listeners = [];
    const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); this.listeners.push([el, ev, fn, o]); };
    // with the share card open, a press outside it only closes it: swallowed here, first of all listeners, so it never
    // steers, pounces or hits a button under it (and its click is eaten too)
    on(root, 'pointerdown', (e) => {
      const card = $('shareCard');
      if (card.hidden || card.contains(e.target)) return;
      e.preventDefault(); e.stopImmediatePropagation(); this.gesture(); this.swallowAt = performance.now(); this.ui.hideShareCard();
    }, true);
    on(root, 'click', (e) => { if (performance.now() - (this.swallowAt || -1e9) < 700) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    // buttons act on the finger going down, so they also work while another finger holds the stick
    const tapBtn = (id, fn) => on($(id), 'pointerdown', (e) => { this.gesture(); e.preventDefault(); const b = $(id); b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120); fn(e); });
    tapBtn('jumpBtn', () => { this.cat.jumpAt = this.now; });
    tapBtn('ftueSkip', () => this.skipWelcome());
    tapBtn('swipeBtn', () => this.swipe());
    tapBtn('playBtn', () => { if (!this.welcomeActive) this.cat.jumpAt = this.now; });
    tapBtn('muteBtn', () => this.toggleMute());
    tapBtn('camBtn', () => this.resetCamera());
    on($('shareBtn'), 'pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.gesture(); this.shareMoment(); });
    // stick: floating base inside the bottom-left zone (finger or mouse drag)
    const stick = $('stick'), base = $('stickBase'), knob = $('knob');
    const restBase = () => { base.style.left = 170 * u() + 'px'; base.style.top = 250 * u() + 'px'; knob.style.transform = ''; stick.classList.remove('held'); };
    restBase(); this.restBase = restBase;
    on(stick, 'pointerdown', (e) => {
      this.gesture(); e.preventDefault();
      // a press with the camera finger's id means that finger's lift was lost: end the drag first
      if (inp.cam && inp.cam.id === e.pointerId) inp.cam = null;
      const r = stick.getBoundingClientRect(), k = u();
      const cx = clamp(e.clientX - r.left, 100 * k, r.width - 60 * k), cy = clamp(e.clientY - r.top, 100 * k, r.height - 100 * k);
      inp.stick = { id: e.pointerId, cx, cy, r };
      base.style.left = cx + 'px'; base.style.top = cy + 'px'; stick.classList.add('held');
      try { stick.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
    });
    const stickMove = (e) => {
      const s = inp.stick; if (!s || s.id !== e.pointerId) return;
      const k = u(), dx = e.clientX - s.r.left - s.cx, dy = e.clientY - s.r.top - s.cy, d = Math.hypot(dx, dy), m = 72 * k, cl = Math.min(d, m);
      const nx = d > 0 ? dx / d * cl : 0, ny = d > 0 ? dy / d * cl : 0;
      knob.style.transform = `translate(${nx}px,${ny}px)`;
      const mag = cl / m < 0.15 ? 0 : cl / m;
      s.vx = d > 0 ? dx / d * mag : 0; s.vy = d > 0 ? dy / d * mag : 0;
    };
    const stickUp = (e) => { const s = inp.stick; if (!s || s.id !== e.pointerId) return; inp.stick = null; restBase(); };
    on(stick, 'pointermove', stickMove); on(stick, 'pointerup', stickUp); on(stick, 'pointercancel', stickUp); on(stick, 'lostpointercapture', stickUp);
    // the rest of the frame: drag = turn the camera, tap = pounce, double tap = paw swipe
    on(root, 'pointerdown', (e) => {
      // the press that starts the game from the title only starts it: it never also pounces or turns the camera
      const fresh = !this.started; this.gesture(); if (fresh && this.started) return;
      // while the title fades out (a second tap on where PLAY was) a press never pounces
      if (performance.now() - (this.startedWall || 0) < 600) return;
      // a press with a tracked finger's id means that finger's lift was lost: release the stick, end the drag (a quick
      // still touch still counts as its tap)
      if (inp.stick && inp.stick.id === e.pointerId && !e.target.closest('#stick')) stickUp(e);
      if (inp.cam && inp.cam.id === e.pointerId) { const c = inp.cam; camUp({ pointerId: c.id, clientX: c.x, clientY: c.y }, false); inp.cam = null; }
      if (e.target.closest('button') || e.target.closest('#stick')) return;
      const c0 = inp.cam = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, btn: e.button };
      try { root.setPointerCapture(e.pointerId); } catch (er) { /* fine */ }
      // a tap whose lift never arrives still pounces: a finger still in place after 450 ms counts as a tap once
      setTimeout(() => { if (inp.cam === c0 && c0.moved <= 10 * u() && c0.btn === 0) { c0.btn = -1; tapAction(c0.x, c0.y); } }, 450);
    });
    on(root, 'pointermove', (e) => {
      const c = inp.cam; if (!c || c.id !== e.pointerId) return;
      const dx = e.clientX - c.x, dy = e.clientY - c.y; c.x = e.clientX; c.y = e.clientY; c.moved += Math.hypot(dx, dy);
      if (c.moved > 10 * u()) this.rig.drag(dx / u(), dy / u());
    });
    const camUp = (e, cancel) => {
      const c = inp.cam; if (!c || c.id !== e.pointerId) return;
      inp.cam = null;
      if (cancel || c.moved > 10 * u() || performance.now() - c.t >= 450 || c.btn !== 0) return;
      tapAction(e.clientX, e.clientY);
    };
    const tapAction = (x, y) => {
      const t = performance.now();
      if (t - this.lastTap < 320) { this.lastTap = -9; this.swipe(); } else { this.lastTap = t; this.tapAt(x, y); }
    };
    on(root, 'pointerup', (e) => camUp(e, false)); on(root, 'pointercancel', (e) => camUp(e, true)); on(root, 'lostpointercapture', (e) => camUp(e, true));
    on(root, 'contextmenu', (e) => e.preventDefault());
    on(window, 'keydown', (e) => {
      const once = ['Space', 'KeyE', 'ShiftLeft', 'ShiftRight', 'KeyM', 'KeyR'];
      if (e.repeat && once.includes(e.code)) return;
      inp.keys[e.code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      this.gesture();
      if (e.code === 'Space') this.cat.jumpAt = this.now;
      if (e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.swipe();
      if (e.code === 'KeyM') this.toggleMute();
      if (e.code === 'KeyR') this.resetCamera();
    });
    on(window, 'keyup', (e) => { inp.keys[e.code] = false; });
    on(window, 'blur', () => { inp.keys = {}; inp.cam = null; if (inp.stick) { inp.stick = null; restBase(); } });
  }
  toggleMute() {
    this.S.muted = !this.S.muted; if (!this.loaded) this.localPrefs.muted = this.S.muted;
    this.audio.setMuted(this.S.muted); this.refreshHud(); this.saveDue = this.now + 0.5;
  }
  resetCamera() { this.rig.yaw = this.cat.yaw + Math.PI; this.rig.pitchOff = 0; this.rig.dragT = 9; }
  /** Every gesture: sound on, and the first one turns the attract show into the player's game. */
  gesture() {
    this.audio.unlock();
    if (this.mode !== 'play' || this.started) return;
    this.started = true; this.demo = false; this.startedWall = performance.now();
    this.ui.$('title').classList.add('gone');
    this.cat.pounce = null; this.pounceTarget = null; this.demoT = 0; this.combo = 0; this.comboT = 0; this.idleT = 0;
    this.resetCamera();
    if (this.loaded && !this.S.introZoomiesClaimed) this.armWelcome();
  }
  /** First-play-only rug setup; established saves keep the familiar start and receive no tutorial toys. */
  armWelcome() {
    if (!this.alive || this.mode !== 'play' || this.demo || this.S.introZoomiesClaimed || this.welcomeActive || this.welcomeToys.length) return;
    const c = this.cat;
    c.x = 0; c.y = 0; c.z = 4; c.vx = c.vy = c.vz = 0; c.py = 0; c.yaw = Math.PI;
    c.grounded = true; c.lastGround = this.now; c.jumpAt = -9; c.peak = 0; c.pounce = null; c.ground = FLOOR;
    c.squash = 0; c.squashV = 0; c.swipeT = 0;
    this.pounceTarget = null; this.purr = 0; this.combo = 0; this.comboT = 0;
    c.animate(0);
    // Three bright, light balls make a clear pounce row on the rug, just ahead of Mochi.
    this.welcomeToys = [
      this.props.add('beach', -2.4, 0, 2.7, { yaw: 0.2 }),
      this.props.add('beach', -1.2, 0, 2.7, { yaw: 1.1 }),
      this.props.add('beach', 0, 0, 2.7, { yaw: 2.0 }),
    ];
    // Re-home existing orbs into a visible rug trail without adding or changing any yarn rewards. The trail runs behind
    // the ball row, so step 1 (run to the yarn) ends with the three balls right in front of Mochi for step 2.
    const trail = [[-0.6, 0.7, 4.5], [-1.2, 0.7, 4.6], [-1.8, 0.7, 4.6], [-2.4, 0.7, 4.5], [-3.0, 0.7, 4.4]];
    this.welcomeOrbs = this.orbs.list.slice(0, trail.length);
    this.welcomeOrbs.forEach((o, i) => { [o.hx, o.hy, o.hz] = trail[i]; o.x = o.hx; o.y = o.hy; o.z = o.hz; o.on = true; o.t = 0; o.pop = 1; });
    this.welcomeActive = true; this.welcomeHits = 0; this.welcomeHintT = 0.1; this.ftueStage = 'run';
    this.resetCamera();
    this.saveDue = this.now + 2;
  }
  /** Successful toy pounces make a short, rising x3 combo and gently fast-track the first meter. */
  welcomePounce(p) {
    if (!this.welcomeActive) return;
    const next = advanceWelcomePounce({ hits: this.welcomeHits, combo: this.combo, comboRemaining: this.comboT, purr: this.purr }, this.cfg.purr.max);
    this.welcomeHits = next.hits; this.combo = next.combo; this.comboT = next.comboRemaining; this.purr = next.purr;
    this.ftueStep('purr');
    if (this.combo > 1) this.ui.combo(this.cfg.score.comboMul[Math.min(this.combo, this.cfg.score.comboMul.length) - 1]);
    this.audio.clack(Math.min(1, 0.28 + this.welcomeHits * 0.18)); this.audio.chime(this.welcomeHits + 2);
    this.fx.emit(p.x, p.y + p.k.hh + 0.45, p.z, 8, { color: ['#ffd23f', '#ffffff', '#ff9f43'], kind: 1, speed: 2.8, up: 3.8, life: 0.8, size: 0.34 });
    if (this.purr >= this.cfg.purr.max) this.startFever();
  }
  /** Each finished step is praised: a sparkle sound and burst over Mochi, and "Nice!" in the hopping coach card. */
  ftueStep(stage) {
    if (!this.welcomeActive || this.ftueStage === stage || this.ftueStage === 'purr') return;
    this.ftueStage = stage; this.audio.sparkle();
    const c = this.cat; this.fx.emit(c.x, c.y + 1.2, c.z, 14, { color: ['#ff7ac8', '#ffe27a', '#ffffff'], kind: 1, speed: 2.4, up: 3, life: 0.8, size: 0.3 });
  }
  /** Skip: the player knows the game. The tutorial ends for good (saved); the toys and yarn stay as normal play. */
  skipWelcome() {
    if (!this.welcomeActive) return;
    this.welcomeActive = false; this.ftueStage = null; this.S.introZoomiesClaimed = true; this.saveDue = this.now + 0.3; this.audio.pop();
  }
  /** Freeze a single mid-leap scene into a local share card. No capture or image leaves the device except on Share tap. */
  showShareMoment(label) {
    if (this.mode !== 'play' || this.demo || !this.started) return;
    try {
      const card = document.createElement('canvas'); card.width = 720; card.height = 1280;
      const ctx = card.getContext('2d');
      const source = document.createElement('canvas');
      const c = this.cat, saved = { y: c.y, vy: c.vy, grounded: c.grounded, fever: c.fever, puff: c.puff, ribbonFade: this.ribbon.fade };
      let pixels = null, pw = 0, ph = 0;
      try {
        // Pose just for the still: Mochi's live body, costume and rainbow ribbon are retained.
        c.y += 1.25; c.vy = 4.5; c.grounded = false; c.fever = true; c.puff = 2.3; c.animate(0.016);
        const tip = this.tailTip(); this.ribbon.fade = 1;
        if (saved.ribbonFade <= 0.02) {
          const backX = tip.x - Math.sin(c.yaw) * 1.5, backZ = tip.z - Math.cos(c.yaw) * 1.5;
          this.ribbon.reset(backX, tip.y, backZ);
          for (let i = 0; i < this.ribbon.n; i++) {
            const k = i / (this.ribbon.n - 1);
            this.ribbon.update(0, this.now, lerp(backX, tip.x, k), tip.y, lerp(backZ, tip.z, k), Math.cos(c.yaw), -Math.sin(c.yaw), true);
          }
        }
        this.ribbon.update(0, this.now, tip.x, tip.y, tip.z, Math.cos(c.yaw), -Math.sin(c.yaw), true);
        this.renderer.render(this.scene, this.camera);
        const gl = this.renderer.getContext(); pw = gl.drawingBufferWidth; ph = gl.drawingBufferHeight;
        const raw = new Uint8Array(pw * ph * 4); gl.readPixels(0, 0, pw, ph, gl.RGBA, gl.UNSIGNED_BYTE, raw);
        const topDown = new Uint8ClampedArray(raw.length), stride = pw * 4;
        for (let y = 0; y < ph; y++) topDown.set(raw.subarray((ph - 1 - y) * stride, (ph - y) * stride), y * stride);
        pixels = new ImageData(topDown, pw, ph);
      } finally {
        c.y = saved.y; c.vy = saved.vy; c.grounded = saved.grounded; c.fever = saved.fever; c.puff = saved.puff; c.animate(0);
        this.ribbon.fade = saved.ribbonFade;
        const restoredTip = this.tailTip(); this.ribbon.update(0, this.now, restoredTip.x, restoredTip.y, restoredTip.z, Math.cos(c.yaw), -Math.sin(c.yaw), this.fever > 0);
      }
      if (pixels) {
        source.width = pw; source.height = ph; source.getContext('2d').putImageData(pixels, 0, 0);
        ctx.drawImage(source, 0, 0, card.width, card.height);
      } else this.drawShareFallback(ctx);
      this.composeShareCard(ctx, label);
      this.shareCaption = label; this.shareCanvas = card; this.ui.showShareCard(card);
    } catch (e) {
      // Even if a phone cannot read back its WebGL frame, the local illustrated card remains shareable.
      try {
        const card = document.createElement('canvas'); card.width = 720; card.height = 1280;
        const ctx = card.getContext('2d'); this.drawShareFallback(ctx); this.composeShareCard(ctx, label);
        this.shareCaption = label; this.shareCanvas = card; this.ui.showShareCard(card);
      } catch (ignored) { /* sharing is optional on a host without canvas support */ }
    }
  }
  drawShareFallback(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 1280); g.addColorStop(0, '#8bd7ff'); g.addColorStop(0.62, '#ffe4ac'); g.addColorStop(1, '#dfaa70');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 720, 1280);
    ctx.fillStyle = '#fff7df'; ctx.fillRect(0, 740, 720, 540);
    ctx.fillStyle = '#ffb3c7'; ctx.beginPath(); ctx.ellipse(360, 1070, 285, 180, 0, 0, TAU); ctx.fill();
    // Rainbow tail behind a leaping, calico Mochi.
    const colors = ['#ff5d6c', '#ff9f43', '#ffd23f', '#7fe08a', '#3bb6ff', '#8b6cff'];
    for (let i = 0; i < colors.length; i++) { ctx.strokeStyle = colors[i]; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(400, 720 + i * 3); ctx.bezierCurveTo(570, 470 - i * 8, 540, 320 + i * 12, 430, 390 + i * 9); ctx.stroke(); }
    ctx.save(); ctx.translate(350, 630); ctx.rotate(-0.23);
    ctx.fillStyle = '#fff8ee'; ctx.beginPath(); ctx.ellipse(0, 95, 145, 185, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f5a04a'; ctx.beginPath(); ctx.ellipse(-85, 45, 68, 95, -0.35, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a4038'; ctx.beginPath(); ctx.ellipse(78, 20, 58, 78, 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff8ee'; ctx.beginPath(); ctx.arc(0, -80, 125, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f5a04a'; ctx.beginPath(); ctx.moveTo(-115, -150); ctx.lineTo(-118, -290); ctx.lineTo(-25, -205); ctx.fill();
    ctx.beginPath(); ctx.moveTo(36, -205); ctx.lineTo(126, -292); ctx.lineTo(116, -143); ctx.fill();
    ctx.fillStyle = '#241826'; for (const x of [-48, 48]) { ctx.beginPath(); ctx.ellipse(x, -82, 23, 32, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 7, -94, 8, 0, TAU); ctx.fill(); ctx.fillStyle = '#241826'; }
    ctx.fillStyle = '#ff8fb3'; ctx.beginPath(); ctx.arc(0, -38, 14, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff8ee'; ctx.beginPath(); ctx.ellipse(-120, 190, 50, 30, -0.5, 0, TAU); ctx.ellipse(125, 175, 52, 30, 0.45, 0, TAU); ctx.fill();
    ctx.restore();
    for (let i = 0; i < 18; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#ffd23f'; ctx.beginPath(); ctx.arc((i * 113 + 47) % 720, (i * 173 + 65) % 720, 5 + (i % 3) * 2, 0, TAU); ctx.fill(); }
  }
  composeShareCard(ctx, label) {
    const top = ctx.createLinearGradient(0, 0, 0, 230); top.addColorStop(0, 'rgba(37,24,38,.62)'); top.addColorStop(1, 'rgba(37,24,38,0)'); ctx.fillStyle = top; ctx.fillRect(0, 0, 720, 240);
    const bottom = ctx.createLinearGradient(0, 830, 0, 1280); bottom.addColorStop(0, 'rgba(37,24,38,0)'); bottom.addColorStop(1, 'rgba(37,24,38,.82)'); ctx.fillStyle = bottom; ctx.fillRect(0, 830, 720, 450);
    ctx.textAlign = 'center'; ctx.direction = this.lang === 'ar' ? 'rtl' : 'ltr';
    ctx.fillStyle = '#ffe27a'; ctx.font = '900 68px system-ui, sans-serif'; ctx.shadowColor = '#4a2a3a'; ctx.shadowBlur = 9; ctx.fillText('NEKO ZOOMIES', 360, 118, 650);
    ctx.fillStyle = '#fff'; ctx.font = '900 56px system-ui, sans-serif'; ctx.fillText(label, 360, 1110, 660);
    ctx.shadowBlur = 0; ctx.fillStyle = '#fff8ee'; ctx.font = '800 32px system-ui, sans-serif'; ctx.fillText(this.ui.T('title2'), 360, 1174, 660);
  }
  shareMoment() {
    if (!this.shareCanvas || typeof lib.share !== 'function') return;
    try { Promise.resolve(lib.share({ title: this.ui.T('title1'), description: this.shareCaption, text: this.shareCaption })).catch(() => {}); }
    catch (e) { /* a missing share sheet never interrupts play */ }
  }
  /** A tap pounces at the toy under the finger, or straight up when there is none. */
  tapAt(cx, cy) {
    const r = this.root.getBoundingClientRect();
    const ndc = this.ndc || (this.ndc = new THREE.Vector2()), ray = this.ray || (this.ray = new THREE.Raycaster()), v = this.tapV || (this.tapV = new THREE.Vector3());
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, this.camera);
    let best = null, bd = 1e9;
    const c = this.cat, maxR = this.cfg.cat.pickRange;
    for (const p of this.props.list) {
      if (Math.hypot(p.x - c.x, p.z - c.z) > maxR) continue;
      const rr = Math.max(0.55, p.r * 1.3), d = ray.ray.distanceSqToPoint(v.set(p.x, p.y + p.k.hh, p.z));
      if (d < rr * rr && d < bd) { bd = d; best = p; }
    }
    if (best && !this.cat.grounded) { this.pendingPounce = { p: best, until: this.now + 0.9 }; return; }
    if (!best || !this.pounceAt(best)) this.cat.jumpAt = this.now;
  }
  pounceAt(p) {
    if (this.mode !== 'play') return false;
    const c = this.cat;
    // lead a toy that is still rolling (a ball batted a moment ago): aim where it will be when the leap lands, so a
    // tap on a moving ball still catches it
    const T = clamp(Math.hypot(p.x - c.x, p.z - c.z) / 7.5, 0.32, 0.62) + 0.1;
    const ax = p.x + clamp((p.vx || 0) * T, -2.5, 2.5), az = p.z + clamp((p.vz || 0) * T, -2.5, 2.5);
    const d = Math.max(0.3, Math.hypot(ax - c.x, az - c.z));
    if (!c.pounceTo(ax - (ax - c.x) * 0.25 / d, Math.max(p.y, c.y - 1), az - (az - c.z) * 0.25 / d, this.now)) return false;
    this.pounceTarget = p; this.onJump();
    return true;
  }
  onJump() {
    const c = this.cat;
    this.audio.swish(); this.idleT = 0;
    if (Math.random() < 0.45) { if (Math.random() < 0.5) this.audio.meow(); else this.audio.mrrp(); c.meow(); }
    this.fx.emit(c.x, c.y + 0.05, c.z, 8, { color: '#ffffff', speed: 2, up: 1, life: 0.5, size: 0.3 });
  }
  /** Paw swipe: a spin that sends a shockwave through every toy around the kitten. */
  swipe() {
    if (this.mode !== 'play' || this.now - this.swipeAt < this.cfg.cat.swipeCooldown) return;
    const c = this.cat, C = this.cfg.cat, k = this.fever > 0 ? 1.5 : 1;
    this.swipeAt = this.now; this.idleT = 0; c.swipeT = 0.32; c.squashV = -5;
    this.audio.swish(); this.audio.thud(0.5); buzz('tap');
    this.shock(c.x, c.y + 0.06, c.z, this.fever > 0 ? 0xffe14d : 0xffffff, C.swipeRange * 2);
    this.fx.emit(c.x, c.y + 0.2, c.z, 12, { color: ['#ffffff', '#ffe27a'], kind: 1, speed: 5, up: 1.5, life: 0.5, size: 0.3 });
    for (const p of this.props.list) {
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
      if (d > C.swipeRange * k + p.r || Math.abs(p.y + p.k.hh - (c.y + 0.4)) > 1.4) continue;
      const nx = d > 0.01 ? dx / d : Math.sin(c.yaw), nz = d > 0.01 ? dz / d : Math.cos(c.yaw);
      p.hotT = this.now;
      this.props.impulse(p, nx * C.swipePower * k, C.swipeUp, nz * C.swipePower * k);
      this.bat(p);
    }
    if (c.y < 0.9) this.dominoes.hit(c.x, c.z, C.swipeRange * k);
  }

  // ---------------- loop
  frame(now) {
    if (!this.alive) return;
    this.raf = requestAnimationFrame(this.frame);
    const raw = (now - this.last) / 1000; this.last = now;
    let dt = Math.min(Math.max(raw, 0), 0.05) * this.speed;
    // hit-stop: the world holds still for a few hundredths of a second on a knock
    if (this.freeze > 0) { this.freeze -= Math.max(raw, 0.001); dt = 0; }
    if (dt > 0) this.update(dt);
    // a quality step resizes the canvas, which clears it: step before drawing so no frame is presented blank
    this.tunePerf(raw);
    this.render();
  }
  readMove() {
    const k = this.input.keys, s = this.input.stick;
    let ix = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), iy = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    if (s && s.vx !== undefined) { ix = s.vx; iy = -s.vy; }
    const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
    if (m < 1e-3) return { x: 0, z: 0, fwd: false };
    // 1:1 stick: the kitten moves on screen exactly the way the thumb points. The thumb's screen direction is cast
    // from the kitten's own spot on screen onto the ground it stands on, through the camera that draws this frame,
    // so camera yaw, tilt and perspective never bend it. No chase-camera auto-swing while steering (fwd false).
    const d = this.screenToGround(ix / m, -iy / m);
    return { x: d.x * Math.min(m, 1), z: d.z * Math.min(m, 1), fwd: false };
  }
  /** Ground direction (unit x/z) that the camera shows as screen direction (sx, sy), y down, at the kitten. */
  screenToGround(sx, sy) {
    const c = this.cat, cam = this.camera, v = this._sgA || (this._sgA = new THREE.Vector3()), w = this._sgB || (this._sgB = new THREE.Vector3()), o = this._sgC || (this._sgC = new THREE.Vector3());
    cam.updateMatrixWorld(); cam.getWorldPosition(o);
    v.set(c.x, c.y, c.z).project(cam);
    // a small equal-pixel step: NDC x spans the drawn width, y its height (the canvas as shown, not cam.aspect)
    // this.w/h come from fit(); reading clientWidth here forced a layout every frame
    const e = 0.02, ar = (this.w && this.h ? this.w / this.h : 0) || cam.aspect || 1;
    w.set(v.x + sx * e / ar, v.y - sy * e, v.z).unproject(cam).sub(o);
    const t = (c.y - o.y) / w.y;
    let dx, dz;
    if (t > 0 && isFinite(t)) { dx = o.x + w.x * t - c.x; dz = o.z + w.z * t - c.z; }
    if (!(dx * dx + dz * dz > 1e-10)) { // camera level with the kitten: fall back to the camera's ground basis
      const yaw = this.rig.yaw; dx = Math.cos(yaw) * sx + Math.sin(yaw) * sy; dz = -Math.sin(yaw) * sx + Math.cos(yaw) * sy;
    }
    const L = Math.hypot(dx, dz); return { x: dx / L, z: dz / L };
  }
  /** Attract show before the first touch: Mochi trots between yarn orbs and bats nearby toys by itself. */
  demoThink(dt) {
    const c = this.cat; this.demoT = (this.demoT || 0) - dt; this.demoCd = (this.demoCd || 0) - dt;
    if (!this.demoGoal || this.demoT <= 0 || this.demoGoal.on === false) {
      const near = this.orbs.list.filter((o) => o.on && o.hy < 1 && Math.hypot(o.x - c.x, o.z - c.z) > 1.5 && Math.hypot(o.x - c.x, o.z - c.z) < 8 && Math.hypot(o.x, o.z - 2) < 6);
      this.demoGoal = near.length ? pick(near) : { x: rand(-3, 3), z: rand(0, 4) }; this.demoT = 4;
    }
    if (c.grounded && this.demoCd <= 0) {
      const p = this.props.list.find((o) => o.y < 1 && Math.hypot(o.x - c.x, o.z - c.z) < 2.6);
      if (p) { this.demoCd = 2.2; this.pounceAt(p); }
    }
    const dx = this.demoGoal.x - c.x, dz = this.demoGoal.z - c.z, d = Math.hypot(dx, dz);
    if (d < 0.6) this.demoT = 0;
    return d > 0.6 ? { x: dx / d * 0.8, z: dz / d * 0.8, fwd: false } : { x: 0, z: 0, fwd: false };
  }
  update(dt) {
    this.now += dt;
    const c = this.cat, C = this.cfg, play = this.mode === 'play', ev = [];
    let mv = { x: 0, z: 0, fwd: false };
    if (play) mv = this.demo ? this.demoThink(dt) : this.readMove();
    if (play && c.tryJump(this.now)) this.onJump();
    this.updateRobot(dt);
    const land = c.step(dt, mv.x, mv.z, this.world.colliders, this.now);
    // the ceiling
    const top = C.room.height - 1.3;
    if (c.y > top) { c.y = top; c.vy = Math.min(c.vy, 0); }
    if (land) this.onLand(land);
    // a toy tapped while the kitten was still in the air is pounced the moment she lands, never dropped
    const pp = this.pendingPounce;
    if (pp && c.grounded) { this.pendingPounce = null; if (play && this.now < pp.until) this.pounceAt(pp.p); }
    c.animate(dt);
    this.pushProps();
    this.props.update(dt);
    this.handleProps();
    this.orbs.update(dt, this.now, c, this.fever > 0 ? C.fever.magnet : 0, ev, this.occl || (this.occl = (o) => this.inTheWay(o.x, o.y, o.z, 0.4)));
    this.pusher.x = c.x; this.pusher.y = c.y; this.pusher.z = c.z;
    this.dominoes.update(dt, this.pushers, c, ev);
    for (const e of ev) this.onPickup(e);
    this.updatePiano(dt);
    this.updateFish(dt);
    this.updateEvents(dt);
    // MEGA ZOOMIES
    if (this.fever > 0) {
      this.fever -= dt;
      if (Math.random() < dt * 30) this.fx.emit(c.x, c.y + 0.4, c.z, 1, { color: ['#ffe14d', '#ffffff', '#ff9ef0'], kind: 1, speed: 1.5, up: 1.5, life: 0.7, size: 0.3, g: 1 });
      if (this.fever <= 0) this.endFever();
    }
    const tip = this.tailTip();
    this.ribbon.update(dt, this.now, tip.x, tip.y, tip.z, Math.cos(c.yaw), -Math.sin(c.yaw), this.fever > 0);
    this.comboT = Math.max(0, this.comboT - dt);
    this.updatePaws(dt, mv);
    this.updateRings(dt);
    // dust motes drifting in the sunbeam
    this.moteT -= dt;
    if (this.moteT <= 0) { this.moteT = 0.22; this.fx.emit(rand(-11, -4.5), rand(0.6, 6), rand(2.5, 7.5), 1, { color: '#fff3c4', speed: 0.2, up: 0.08, life: 5, size: 0.09, g: 0.03 }); }
    if (this.welcomeActive) {
      this.welcomeHintT -= dt;
      if (this.welcomeHintT <= 0) {
        this.welcomeHintT = 0.62;
        for (const p of this.welcomeToys) if (p.y < 1.2) this.fx.emit(p.x, p.y + p.k.hh + 0.7, p.z, 2, { color: ['#ffffff', '#ffe27a'], kind: 1, speed: 0.65, up: 1.2, life: 0.55, size: 0.24, g: 1 });
      }
    }
    // step 1 is done once Mochi has really run a couple of metres from the rug start
    if (this.welcomeActive && this.ftueStage === 'run' && Math.hypot(c.x, c.z - 4) > 1.8) this.ftueStep('pounce');
    this.fx.update(dt);
    if (this.demo) { this.rig.yaw += dt * 0.22; this.rig.dragT = 0; }
    this.rig.steering = !this.demo && Math.hypot(mv.x, mv.z) > 0.1;
    this.rig.update(dt, c, mv.fwd && Math.hypot(c.vx, c.vz) > 1, this.now < 0.05, this.world, this.props.list);
    // wider view during the fever, and a small lean into turns
    // taller-than-9:16 phones keep the 9:16 side-to-side view: the vertical FOV opens up instead of the sides cropping
    const cam = this.camera, f0 = this.fever > 0 ? C.camera.fovFever : C.camera.fov, ka = Math.max(1, 9 / 16 / (cam.aspect || 9 / 16));
    const fov = ka > 1 ? 2 * Math.atan(Math.tan(f0 * Math.PI / 360) * ka) * 180 / Math.PI : f0;
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = lerp(cam.fov, fov, damp(4, dt)); cam.updateProjectionMatrix(); }
    const turn = angDiff(this.lastYaw, c.yaw) / dt; this.lastYaw = c.yaw;
    this.tilt = lerp(this.tilt, this.reduced || this.demo ? 0 : clamp(-turn * 0.008, -C.camera.tilt, C.camera.tilt), damp(4, dt));
    cam.rotateZ(this.tilt);
    this.sun.position.set(c.x - 9, 15, c.z + 6); this.sun.target.position.set(c.x, 0, c.z);
    this.ui.updateFloats(dt, cam, this.w || 1, this.h || 1);
    this.ui.purr(this.fever > 0 ? this.fever / C.fever.time : this.purr / C.purr.max, this.fever > 0);
    // coach card + spotlight on the current target: the yarn trail, then a ball to pounce, then the Purr-Meter
    const fs = play && this.started && !this.demo && this.welcomeActive ? this.ftueStage : null;
    this.ui.ftue(fs, fs === 'run' ? 1 : fs === 'pounce' ? 2 : 3);
    const near = (list, ok) => { let b = null, bd = 1e9; for (const o of list) if (ok(o)) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < bd) { bd = d; b = o; } } return b; };
    const yarn = near(fs === 'run' ? this.welcomeOrbs : this.orbs.list, (o) => o.on && o.hy < 1.2 && Math.hypot(o.x - c.x, o.z - c.z) < 12);
    const ball = fs === 'pounce' || fs === 'purr' ? near(this.welcomeToys, (p) => p.y < 1.2) : null;
    if (fs) this.ui.ftueSpot(cam, fs === 'run' ? yarn : ball && { x: ball.x, y: ball.y + ball.k.hh, z: ball.z }, this.w || 1, this.h || 1, fs === 'purr' ? this.ui.$('purr') : null, c);
    // always-on guidance: the arrow at Mochi points at the next yarn during step 1 and whenever the kitten stands still
    this.stillT = Math.hypot(mv.x, mv.z) > 0.1 || !c.grounded ? 0 : this.stillT + dt;
    const goal = fs === 'pounce' || fs === 'purr' ? ball : yarn, G = this.guide;
    const gd = goal ? Math.hypot(goal.x - c.x, goal.z - c.z) : 0;
    G.visible = !!goal && play && this.started && !this.demo && this.fever <= 0 && gd > 1.6 && (!!fs || this.stillT > 1.5);
    if (G.visible) {
      const nx = (goal.x - c.x) / gd, nz = (goal.z - c.z) / gd, bob = this.reduced ? 0 : Math.sin(this.now * 5) * 0.06;
      G.position.set(c.x + nx * 1.25, c.y + 0.45 + bob, c.z + nz * 1.25);
      G.rotation.set(0, 0, 0); G.rotateY(Math.atan2(nx, nz)); G.rotateX(Math.PI / 2);
    }
    // a kitten left alone purrs
    this.idleT = Math.hypot(mv.x, mv.z) > 0.1 || !c.grounded ? 0 : this.idleT + dt;
    if (this.idleT > 3 && !this.demo && play && !this.welcomeActive) { this.idleT = -4; this.ui.banner(this.ui.T('welcome'), 'star'); this.audio.purr(); this.fx.emit(c.x, c.y + 1.2, c.z, 3, { color: ['#ff6f91', '#ff9ec4'], kind: 2, speed: 0.6, up: 1.4, life: 1.4, size: 0.42, g: 0.5 }); }
    if (play && !this.demo) this.audio.music();
    if (this.saveDue && this.now >= this.saveDue) this.flushSave();
  }
  onPickup(e) {
    const Sc = this.cfg.score;
    if (e.type === 'orb') {
      this.orbStreak = this.now - this.orbT < 1.6 ? this.orbStreak + 1 : 0; this.orbT = this.now;
      this.audio.chime(this.orbStreak); if (this.orbStreak % 4 === 3) this.audio.sparkle();
      this.fx.emit(e.x, e.y, e.z, 9, { color: [YARN_COLORS[e.color], '#ffffff'], kind: 1, speed: 2.6, up: 2.5, life: 0.7, size: 0.32 });
      this.gain(Sc.orb, e.x, e.y + 0.4, e.z); this.addPurr(this.cfg.purr.orb);
    } else if (e.type === 'domino') {
      this.audio.clack(0.7);
      this.fx.emit(e.x, 0.2, e.z, 4, { color: '#ffffff', speed: 1.6, up: 1.2, life: 0.4, size: 0.24 });
      this.gain(Sc.domino, e.x, 0.9, e.z); this.addPurr(this.cfg.purr.bat);
    }
  }
  /** The floor piano: a key sounds once each time Mochi steps onto it. */
  updatePiano(dt) {
    const P = this.cfg.piano, c = this.cat, K = this.world.pianoKeys;
    let i = -1;
    if (c.grounded && c.y < 0.1 && c.z > P.z0 && c.z < P.z1) { i = Math.floor((c.x - P.x0) / P.key); if (i < 0 || i >= K.length) i = -1; }
    if (i !== this.keyOn) {
      this.keyOn = i;
      if (i >= 0) {
        const k = K[i];
        this.audio.piano(P.notes[i]); k.t = 1;
        this.pianoLog.push(i); if (this.pianoLog.length > 32) this.pianoLog.shift();
        this.fx.emit(k.m.position.x, 0.2, c.z, 4, { color: '#' + k.m.material.color.getHexString(), kind: 1, speed: 1.5, up: 3, life: 0.6, size: 0.3 });
        if (this.now - k.last > P.cooldown) { k.last = this.now; this.gain(this.cfg.score.piano, k.m.position.x, 0.9, c.z); this.addPurr(this.cfg.purr.bat); }
      }
    }
    const feverGlow = this.fever > 0 ? 0.12 + (0.5 + 0.5 * Math.sin(this.now * 8)) * 0.17 : 0;
    for (const k of K) {
      if (k.t > 0) k.t = Math.max(0, k.t - dt * 2.2);
      k.m.visible = k.t > 0 || feverGlow > 0;
      k.m.material.opacity = Math.max(k.t * 0.8, feverGlow);
    }
  }
  /** Paw prints behind a running kitten: dusty normally, golden during the fever. */
  updatePaws(dt, mv) {
    const c = this.cat;
    if (c.grounded) {
      this.stepDist += Math.hypot(c.vx, c.vz) * dt;
      if (this.stepDist > 0.55) {
        this.stepDist = 0; this.pawSide = -this.pawSide;
        this.paws.stamp(c.x + Math.cos(c.yaw) * 0.16 * this.pawSide, c.y + 0.025, c.z - Math.sin(c.yaw) * 0.16 * this.pawSide, c.yaw, this.fever > 0 ? '#ffd23f' : '#9a6a45');
      }
    }
    this.paws.update(dt);
  }
  onLand(e) {
    const c = this.cat;
    if (e.bounce) {
      this.audio.boing(e.bounce === 'whale' ? 0.8 : 1.1);
      if (e.bounce === 'whale' && this.event && this.event.kind === 'bubbles') c.vy = this.cfg.bounce.whaleEvent;
      this.fx.emit(c.x, c.y + 0.1, c.z, 14, { color: e.bounce === 'whale' ? ['#6fd3ff', '#ffffff'] : ['#ffffff', '#ffd9b0'], speed: 3, up: 3, life: 0.6, size: 0.3, kind: e.bounce === 'whale' ? 0 : 1 });
      buzz('tap');
    } else if (e.soft) {
      this.audio.squeak(); this.rig.shake(0.2);
      this.fx.emit(c.x, c.y + 0.05, c.z, 18, { color: ['#ffffff', '#ffe27a'], kind: 1, speed: 3.5, up: 3, life: 0.8, size: 0.35 });
    } else if (e.speed > 4) {
      this.audio.thud(e.speed / 12);
      this.fx.emit(c.x, c.y + 0.05, c.z, 8, { color: '#e9d2b4', speed: 2.2, up: 1.2, life: 0.5, size: 0.28 });
    }
    // a landing from high up sends a ring across the ground
    if (e.fall > 1.4 || this.pounceTarget) this.shock(c.x, c.y + 0.05, c.z, 0xffffff, clamp(e.fall * 1.6, 2.4, 6));
    // a pounce that lands next to a toy bats it
    const p = this.pounceTarget; this.pounceTarget = null;
    if (p) {
      // during the first-play tutorial a batted toy rolls only half as far, so the next pounce is still close by
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1, pw = this.cfg.cat.swipePower * (this.welcomeActive ? 0.5 : 1);
      if (d < 1.6 + p.r && Math.abs(p.y - c.y) < 1.5) {
        p.hotT = this.now; this.props.impulse(p, dx / d * pw, 3.5, dz / d * pw); this.bat(p);
        if (this.welcomeActive) this.welcomePounce(p); // any toy pounced counts toward the first Purr-Meter
      }
    }
  }
  /** The kitten shoves the toys it runs into; during the fever it sends them flying. */
  pushProps() {
    const c = this.cat, C = this.cfg, fv = this.fever > 0 ? C.fever.push : 1;
    for (const p of this.props.list) {
      const py = p.y + p.k.hh;
      if (py < c.y - 0.3 || p.y > c.y + C.cat.height) continue;
      const hx = c.x + Math.sin(c.yaw) * C.cat.headReach, hz = c.z + Math.cos(c.yaw) * C.cat.headReach;
      let dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = C.cat.radius + p.r;
      const hdx = p.x - hx, hdz = p.z - hz, hd = Math.hypot(hdx, hdz), hm = C.cat.headRadius + p.r;
      if (d >= m && hd < hm) { dx = hdx; dz = hdz; d = hd; m = hm; }
      if (d >= m || d < 1e-4) continue;
      const nx = dx / d, nz = dz / d, rel = c.vx * nx + c.vz * nz - (p.vx * nx + p.vz * nz);
      p.hotT = this.now;
      this.props.wake(p);
      p.x += nx * (m - d) * 0.8; p.z += nz * (m - d) * 0.8;
      if (rel > 0) {
        const k = 1.3 * fv / Math.sqrt(p.k.mass); p.vx += nx * rel * k; p.vz += nz * rel * k; p.vy += rel * 0.25 * fv;
        // capped so a fever shove cannot carry a toy through a wall in one step
        const sp = Math.hypot(p.vx, p.vz), mx = C.props.maxPush;
        if (sp > mx) { p.vx *= mx / sp; p.vz *= mx / sp; }
        p.vy = Math.min(p.vy, mx * 0.5);
      }
      if (rel > C.props.pushStar || (fv > 1 && rel > 0.5)) this.bat(p);
    }
  }
  handleProps() {
    const ev = this.props.events, C = this.cfg, cat = this.cat;
    for (const e of ev) {
      if (e.type === 'land' || e.type === 'clack') {
        const snd = e.p.k.sound, k = clamp(e.speed / 10, 0, 1);
        if (snd === 'boing') this.audio.boing(1.3); else if (snd === 'wood') this.audio.clack(k); else this.audio.thud(k * 0.6);
        if (e.type === 'land' && e.speed > 5) this.fx.emit(e.p.x, e.p.y + 0.05, e.p.z, 5, { color: '#e9d2b4', speed: 1.8, up: 1, life: 0.4, size: 0.24 });
      } else if (e.type === 'knock') this.knock(e);
      else if (e.type === 'poof') this.fx.emit(e.x, e.y + 0.3, e.z, 10, { color: ['#ffffff', '#ffe9f5'], speed: 1.5, up: 2, life: 0.7, size: 0.4, g: 1 });
    }
    ev.length = 0;
    // toys left on the floor far from home go back, so there is always something to knock down
    // first play: a welcome ball knocked far off (behind the sofa) pops back home, so a ball is always in reach
    if (this.welcomeActive) for (const p of this.welcomeToys) if (p.asleep && Math.hypot(p.x - p.home.x, p.z - p.home.z) > C.props.welcomeHomeR && Math.hypot(p.x - cat.x, p.z - cat.z) > 2) this.props.sendHome(p, true);
    for (const p of this.props.list) {
      if (p.asleep && p.floorT > C.props.tidyAfter && Math.hypot(p.x - p.home.x, p.z - p.home.z) > 2 && Math.hypot(p.x - cat.x, p.z - cat.z) > C.props.tidyFar) this.props.sendHome(p, true);
    }
  }
  render() {
    // the camera keeps out of toys (CameraRig.unblock); one still around the lens is skipped rather than cut open
    // a toy between the lens and the kitten, close to the lens, turns see-through so it never covers the kitten or
    // the thumb controls (props share materials, so a ghost twin of each material is swapped in)
    const cp = this.camera.position;
    for (const p of this.props.list) {
      p.mesh.visible = Math.hypot(p.x - cp.x, p.y + p.k.hh - cp.y, p.z - cp.z) > p.r + 0.12;
      this.ghost(p, p.mesh.visible && !(this.welcomeActive && this.welcomeToys.includes(p)) && this.inTheWay(p.x, p.y + p.k.hh, p.z, p.r));
    }
    if (this.shadowEvery) this.renderer.shadowMap.needsUpdate = (this._shF = (this._shF || 0) + 1) % this.shadowEvery === 0;
    if (this.lowShadow && this.renderer.shadowMap.needsUpdate) { const c = this.cat, R2 = this.cfg.perf.lowShadowR ** 2; for (const p of this.props.list) if (p.shadowMesh) p.shadowMesh.castShadow = (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < R2; }
    this.renderer.render(this.scene, this.camera);
  }
  /** True when a thing of radius r at (x, y, z) sits between the lens and the kitten and either near the lens or low
   *  on screen, where the thumbs and the action buttons are. */
  inTheWay(x, y, z, r) {
    const cp = this.camera.position, c = this.cat, P = this.cfg.perf;
    const kx = c.x - cp.x, ky = c.y + 0.4 - cp.y, kz = c.z - cp.z, kd = Math.hypot(kx, ky, kz) || 1;
    const px = x - cp.x, py = y - cp.y, pz = z - cp.z, along = (px * kx + py * ky + pz * kz) / kd;
    if (along > 0 && Math.hypot(px, py, pz) < P.lensNear + r) return true; // right beside the lens, whatever its depth
    if (!(along > 0 && along < kd - r - 0.3)) return false;
    if (Math.hypot(px, py, pz) < P.ghostNear) return true;
    const v = this._gv || (this._gv = new THREE.Vector3());
    return v.set(x, y, z).project(this.camera).y < P.ghostBandY;
  }
  /** Hides a toy that sits between the camera and the kitten (mesh and shadow), or shows it again. A half-faded toy
   *  over the controls reads as a blur blob, so it goes fully clear: layer 1 is never rendered (the camera, the shadow
   *  cameras and the tap raycaster all use layer 0). */
  ghost(p, on) {
    if (!!p.ghosted === on) return; p.ghosted = on;
    p.mesh.traverse((o) => { o.layers.set(on ? 1 : 0); });
  }
  /**
   * Potato floor tier (boot only): every standard (PBR) material becomes a Lambert twin with the same colours, maps,
   * vertex colours, emissive and flags, so a weak phone builds simpler shaders and pays less per pixel. Colour objects
   * are shared; fields that held a PBR material (rig colour sets, pools) are pointed at its twin so tints keep working.
   */
  setLambert() {
    const T3 = THREE, twins = new Map();
    const KEYS = ['name', 'color', 'emissive', 'emissiveIntensity', 'emissiveMap', 'map', 'alphaMap', 'aoMap', 'aoMapIntensity', 'lightMap', 'normalMap', 'vertexColors', 'transparent', 'opacity', 'side', 'shadowSide', 'depthWrite', 'depthTest', 'blending', 'alphaTest', 'alphaToCoverage', 'fog', 'flatShading', 'toneMapped', 'visible', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'colorWrite', 'premultipliedAlpha', 'userData', 'onBeforeCompile', 'customProgramCacheKey'];
    const twin = (m) => {
      if (!m || !m.isMaterial || m.type !== 'MeshStandardMaterial') return m;
      let t = twins.get(m);
      if (!t) { t = new T3.MeshLambertMaterial(); for (const k of KEYS) if (m[k] !== undefined) t[k] = m[k]; t.defines = Object.assign({}, m.defines); delete t.defines.STANDARD; t.flatShading = false; twins.set(m, t); }
      return t;
    };
    // a flat-shaded part keeps its facets as baked face normals, so it shares the smooth program (one program fewer to link)
    const facets = new Map(), flat = (geo) => { let f = facets.get(geo); if (!f) { f = geo.index ? geo.toNonIndexed() : geo.clone(); f.computeVertexNormals(); facets.set(geo, f); } return f; };
    this.scene.traverse((o) => { if (!o.material) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && [].concat(o.material).some((m) => m.flatShading && m.type === 'MeshStandardMaterial')) o.geometry = flat(o.geometry);
      o.material = Array.isArray(o.material) ? o.material.map(twin) : twin(o.material); });
    // fields that keep a material for later tints: the game, its systems, and their plain material sets, two levels deep
    const seen = new Set();
    // only plain game data is walked: never a window (the listener list holds one, and its parent frames are
    // cross-origin, so even reading a property throws), a DOM node, an event target or a typed array
    const plain = (h) => { try { return !!h && typeof h === 'object' && !(typeof Window !== 'undefined' && h instanceof Window) && !(typeof EventTarget !== 'undefined' && h instanceof EventTarget) && !h.nodeType && !ArrayBuffer.isView(h); } catch (e) { return false; } };
    const isMat = (v) => { try { return plain(v) && !!v.isMaterial; } catch (e) { return false; } };
    const fix = (h, depth) => {
      if (!plain(h) || seen.has(h) || h.isObject3D || h.isWebGLRenderer) return; seen.add(h);
      for (const k of Object.keys(h)) { let v; try { v = h[k]; } catch (e) { continue; }
        if (isMat(v)) h[k] = twin(v);
        else if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) if (isMat(v[i])) v[i] = twin(v[i]); else if (depth) fix(v[i], depth - 1); }
        else if (depth && plain(v) && !v.isTexture && !v.isBufferGeometry) fix(v, depth - 1); }
    };
    fix(this, 2);
    this.lambert = true;
  }
  /** Light tier surface pass: drops the per-pixel detail a slow GPU pays most for (bump lookups, anisotropic taps) and the room's tiniest trims. */
  lighten() {
    this.scene.traverse((o) => { const ms = !o.material ? [] : Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) { if (m.bumpMap) { m.bumpMap = null; m.needsUpdate = true; } if (m.map && m.map.anisotropy > 1) { m.map.anisotropy = 1; m.map.needsUpdate = true; } } });
    for (const o of this.trims) o.visible = false;
    if (!this.orbsLite) { this.orbsLite = true; this.orbs.lite(); }
  }
  /** Quality steps down on slow devices: resolution, then shadows, then particles. */
  tunePerf(raw) {
    const P = this.perf;
    // one-second windows from the first second on: a slow phone reaches its lighter tier within a few seconds
    if (raw <= 0 || raw > 0.5 || this.now < 1) return;
    P.acc += raw; P.n++;
    if (P.acc < 1) return;
    const fps = P.n / P.acc; P.acc = 0; P.n = 0; P.fps = fps;
    P.slow = fps < 38 ? P.slow + 1 : 0;
    // a very slow second (under 24 FPS) steps at once and straight to the light tier: a low-end phone should not spend
    // its first seconds at full quality
    const crawl = fps < 24;
    if ((P.slow >= 2 || (P.slow && crawl)) && P.tier > 0) for (let k = crawl ? P.tier : 1; k > 0; k--) {
      P.slow = 0; P.tier--;
      if (P.tier === 1) { this.dpr = Math.max(0.75, this.dpr * 0.75); this.renderer.setPixelRatio(this.dpr); this.fit(); }
      else {
        // the shadow pass stops (a slow GPU's biggest cost after pixels, and half the draw calls): nothing casts and one
        // last pass clears the map, so no shader recompiles and no stale shadow stays behind
        this.scene.traverse((o) => { if (o.castShadow) o.castShadow = false; }); this.lighten();
        this.renderer.shadowMap.autoUpdate = false; this.renderer.shadowMap.needsUpdate = true; this.shadowEvery = 0; this.lowShadow = false;
        this.fx.limit = this.fx.n / 2; this.dpr = Math.max(0.6, Math.min(0.75, this.dpr * 0.85)); this.renderer.setPixelRatio(this.dpr); this.fit();
      }
    }
  }
  fit() {
    const r = this.root.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height);
    this.w = w; this.h = h;
    this.root.style.setProperty('--u', String(w / 720));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.fx.mat.uniforms.scale.value = h * this.dpr * 0.5;
    if (this.restBase) this.restBase();
    this.ui.fitTitle();
  }
  makeDebug() {
    const g = this;
    return {
      get S() { return g.S; }, get cat() { return g.cat; }, get props() { return g.props.list; }, get world() { return g.world; }, get orbs() { return g.orbs.list; },
      get dominoes() { return g.dominoes.list; }, get fish() { return g.fish; }, get robot() { return g.robot; }, get event() { return g.event; }, get piano() { return g.pianoLog; },
      get state() { return { demo: g.demo, started: g.started, loaded: g.loaded, stars: g.stars, purr: g.purr, fever: g.fever, combo: g.combo, hats: g.hatN, worn: g.cat.wearKey, event: g.event ? g.event.kind : null, tier: g.perf.tier, fps: g.perf.fps, now: g.now, fov: g.camera.fov, tilt: g.tilt, freeze: g.freeze }; },
      tp(x, y, z) { const c = g.cat; c.x = x; c.y = y; c.z = z; c.vx = c.vy = c.vz = 0; c.py = y; c.pounce = null; },
      give(n) { g.gain(n); }, addPurr(n) { g.addPurr(n); }, eventNow(kind) { if (g.event) g.endEvent(); g.startEvent(kind); }, swipe() { g.swipe(); },
      info() { return { geometries: g.renderer.info.memory.geometries, textures: g.renderer.info.memory.textures, calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles }; },
      setYaw(y) { g.rig.yaw = y; g.rig.dragT = 0; },
      /** Opens the share card the way a combo or a new hat does. */
      share() { g.showShareMoment(g.ui.T('shareCombo')); },
      screen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(g.camera); return [(v.x * 0.5 + 0.5) * g.w, (-v.y * 0.5 + 0.5) * g.h, v.z]; },
      /** Share of the 3D picture that is nearly white (every channel above 240 of 255). */
      glare() {
        const gl = g.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
        g.renderer.render(g.scene, g.camera); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 240 && px[i + 1] > 240 && px[i + 2] > 240) n++;
        return n / (w * h);
      },
      tailTip() { const v = new THREE.Vector3(); g.cat.tail[5].getWorldPosition(v); return { x: v.x, y: v.y, z: v.z }; },
      headTip() { const v = new THREE.Vector3(0, 0, 0.36); g.cat.head.localToWorld(v); return { x: v.x, y: v.y, z: v.z }; },
      get cam() { const c = g.camera.position, t = g.rig.target; return { x: c.x, y: c.y, z: c.z, tx: t.x, ty: t.y, tz: t.z }; },
      get input() { return g.input; },
    };
  }
  destroy() {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    this.flushSave();
    for (const [el, ev, fn, o] of this.listeners || []) el.removeEventListener(ev, fn, o);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVis);
    this.audio.close();
    this.props.dispose(); this.cat.dispose(); this.world.dispose(); this.orbs.dispose(); this.dominoes.dispose(); this.paws.dispose(); this.ribbon.dispose();
    this.bubbleMesh.dispose();
    this.fx.geo.dispose(); this.fx.mat.dispose();
    for (const d of this.disposables) d.dispose();
    this.renderer.dispose(); try { this.renderer.forceContextLoss(); } catch (e) { /* already gone */ }
    this.root.innerHTML = '';
  }
}

window.run = run;


// dev:start
// Outside the host (?local): stand in for it, read the config file and start.
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('local') && !window.lib) {
  const none = async () => ({});
  const store = { state: window.__preset || null };
  window.lib = { showGameParameters() {}, log() {}, getUserGameState: async () => ({ state: store.state }), saveUserGameState: async (s) => { store.state = s; },
    addPlayerScoreToLeaderboard: none, getTopNEntriesFromLeaderboard: none, shouldUseTouchControls: () => matchMedia('(pointer: coarse)').matches,
    haptics: { play() {}, start() {}, stop() {} }, getAsset: () => undefined };
  fetch('./game_config.json').then((r) => r.json()).then((c) => { window.gameConfig = c; run(new URLSearchParams(location.search).get('mode') || 'play'); });
}
// dev:end
