// PROTOTYPE - NOT FOR PRODUCTION
// Procedural Web Audio for Dish Stack Frenzy (no audio files): a cozy marimba/nylon bossa loop (Cmaj7-Am7-Dm7-G7,
// 104 BPM, 122 BPM in Sparkle Fever) with shaker and bass, and synthesized ceramic foley: pentatonic stack clinks,
// whoosh, cabinet latch, wobble rattle, soft-spill boing, shift-clear arpeggio and coin cascade.
// Starts on the first pointerdown (browser autoplay rule); scheduled from the game loop, no timers.

import { SFX_PRESETS, zzfxSamples } from './audio-synth.js';

const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const CHORDS = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [293.66, 349.23, 440, 523.25], [196, 246.94, 293.66, 349.23]];
const MELODY = [4, -1, 3, 2, -1, 4, 5, -1, 3, -1, 2, 0, -1, 1, 2, -1];

export class SoundEngine {
  constructor() { this.ctx = null; this.muted = false; this.fever = false; this.nextT = 0; this.step = 0; this.duckT = 0; this.rattleT = 0; }

  /** Creates the audio graph on the first user gesture. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
    const c = this.ctx;
    this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 4;
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 1;
    this.music = c.createGain(); this.music.gain.value = 1;
    this.sfx = c.createGain(); this.sfx.gain.value = 1; // default volume is 100% for music and SFX
    this.music.connect(this.comp); this.sfx.connect(this.comp); this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -1; this.lim.ratio.value = 20; this.lim.attack.value = 0.002; this.comp.connect(this.lim); this.lim.connect(this.master); this.master.connect(c.destination);
    const len = c.sampleRate * 0.5, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let s = 7; for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    this.noiseBuf = buf; this.nextT = c.currentTime + 0.1;
    if (c.state === 'suspended') c.resume().catch(() => {});
  }

  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.05); }
  setFever(on) { this.fever = on; }
  /** Silences everything while the page is hidden (another app, a closed tab) and picks up again when it returns. */
  setHidden(h) {
    const c = this.ctx; if (!c) return;
    this.hidden = h;
    if (h) { if (c.state === 'running') c.suspend().then(() => { if (!this.hidden) c.resume().catch(() => {}); }).catch(() => {}); }
    else if (c.state !== 'running' && c.state !== 'closed') c.resume().catch(() => {}); // also iOS 'interrupted'
  }

  tone(f, t, dur, gain, type = 'sine', bus = this.sfx, attack = 0.004) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
    return o;
  }
  noise(t, dur, gain, ftype, freq, bus = this.sfx, q = 1) {
    const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noiseBuf; f.type = ftype; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(bus); src.start(t, Math.random() * 0.3); src.stop(t + dur + 0.02);
    return f;
  }
  marimba(f, t, gain, bus = this.music) { this.tone(f, t, 0.42, gain, 'sine', bus); this.tone(f * 3.98, t, 0.08, gain * 0.25, 'sine', bus); }
  pluck(f, t, gain) { const c = this.ctx, o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.5); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75); o.connect(lp); lp.connect(g); g.connect(this.music); o.start(t); o.stop(t + 0.8); }

  /** Schedules the music loop ahead of time; call every frame. */
  update(dt) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const c = this.ctx, bpm = this.fever ? 122 : 104, s16 = 60 / bpm / 4;
    if (this.duckT > 0) { this.duckT -= dt; if (this.duckT <= 0) this.music.gain.setTargetAtTime(0.34, c.currentTime, 0.2); }
    if (this.rattleT > 0) this.rattleT -= dt;
    if (this.nextT < c.currentTime - 0.3) this.nextT = c.currentTime + 0.05;
    while (this.nextT < c.currentTime + 0.18) {
      const t = this.nextT, st = this.step % 16, bar = Math.floor(this.step / 16) % 4, ch = CHORDS[bar];
      if (st === 0 || st === 8) this.tone(ch[0] / 2, t, 0.45, 0.22, 'triangle', this.music);
      if (st === 6 || st === 14) this.tone(ch[2] / 2, t, 0.3, 0.13, 'triangle', this.music);
      if (st === 0 || st === 3 || st === 6 || st === 10 || st === 12) ch.forEach((f, i) => this.pluck(f, t + i * 0.012, 0.055));
      if (st % 2 === 0) this.noise(t, 0.05, st % 4 === 2 ? 0.05 : 0.025, 'highpass', 6500, this.music);
      if (bar % 2 === 1 && st % 2 === 0) { const m = MELODY[(st / 2 + (bar === 3 ? 8 : 0)) % 16]; if (m >= 0) this.marimba(PENTA[m], t, this.fever ? 0.16 : 0.12); }
      if (this.fever && st % 4 === 2) this.marimba(PENTA[(st + bar) % 8] * 2, t, 0.05);
      this.nextT += s16; this.step++;
    }
  }

  ok() { return this.ctx && this.ctx.state === 'running'; }
  now() { return this.ctx.currentTime + 0.005; }

  /** Ceramic clink for the n-th dish of a stack (rises up the pentatonic scale). */
  clink(n) {
    if (!this.ok()) return; const t = this.now(), f = PENTA[Math.max(0, Math.min(7, n - 1))] * (0.98 + Math.random() * 0.04);
    this.tone(f, t, 0.34, 0.3); this.tone(f * 2.76, t, 0.12, 0.09); this.tone(f * 5.4, t, 0.05, 0.04);
    this.noise(t, 0.03, 0.12, 'bandpass', 5200, this.sfx, 3);
  }
  pop() { if (!this.ok()) return; const t = this.now(), o = this.tone(880, t, 0.09, 0.14); o.frequency.exponentialRampToValueAtTime(480, t + 0.08); }
  whoosh() {
    if (!this.ok()) return; const t = this.now(), f = this.noise(t, 0.22, 0.3, 'bandpass', 500, this.sfx, 1.4);
    f.frequency.exponentialRampToValueAtTime(2600, t + 0.16);
  }
  latch(n) {
    if (!this.ok()) return; const t = this.now() + 0.16;
    this.noise(t, 0.03, 0.25, 'lowpass', 1800); this.tone(210, t, 0.08, 0.18, 'triangle');
    const base = n >= 6 ? [1046.5, 1318.51, 1567.98, 2093] : [1046.5, 1318.51, 1567.98];
    base.forEach((f, i) => this.tone(f, t + 0.03 + i * 0.045, 0.35, 0.12));
  }
  rattle() {
    if (!this.ok() || this.rattleT > 0) return; this.rattleT = 0.45; const t = this.now();
    for (let i = 0; i < 3; i++) this.tone(380 + i * 40, t + i * 0.06, 0.06, 0.09, 'triangle');
  }
  spill() {
    if (!this.ok()) return; const t = this.now();
    for (let i = 0; i < 4; i++) { this.tone(PENTA[(i * 3) % 8] * 1.5, t + i * 0.05, 0.12, 0.12); this.noise(t + i * 0.05, 0.05, 0.12, 'bandpass', 4200, this.sfx, 2); }
    const o = this.tone(320, t + 0.08, 0.4, 0.18); o.frequency.exponentialRampToValueAtTime(110, t + 0.45);
  }
  mismatch() { if (!this.ok()) return; const t = this.now(); this.tone(392, t, 0.12, 0.12, 'triangle'); this.tone(330, t + 0.11, 0.16, 0.12, 'triangle'); }
  ui() { this.kit('tap', 0.32); }
  /** Plays a shared ZzFX preset (tap, coin, sparkle, pop, whoosh, upgrade, error, tick...) on the SFX bus. Each preset
   * is rendered once into a buffer on this context; at most 6 play at a time and each gets a small pitch variation. */
  kit(name, gain = 0.4, rate = 1) {
    if (!this.ok() || !SFX_PRESETS[name] || (this.kitN | 0) >= 6) return;
    const c = this.ctx, bufs = this.kitBuf || (this.kitBuf = {});
    let b = bufs[name];
    if (!b) { const d = zzfxSamples(SFX_PRESETS[name], c.sampleRate); b = c.createBuffer(1, d.length, c.sampleRate); b.getChannelData(0).set(d); bufs[name] = b; }
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = b; src.playbackRate.value = rate * (0.97 + Math.random() * 0.06); g.gain.value = gain;
    src.connect(g); g.connect(this.sfx); this.kitN = (this.kitN | 0) + 1;
    src.onended = () => { this.kitN--; try { src.disconnect(); g.disconnect(); } catch (e) { /* gone */ } };
    src.start();
  }
  tray() { if (!this.ok()) return; const t = this.now(); this.noise(t, 0.2, 0.12, 'bandpass', 900, this.sfx, 2); this.tone(260, t + 0.18, 0.06, 0.12, 'triangle'); }
  arpeggio() {
    if (!this.ok()) return; const t = this.now();
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => this.marimba(f, t + i * 0.07, 0.2, this.sfx));
    for (let i = 0; i < 8; i++) this.tone(2000 + Math.random() * 1500, t + 0.3 + i * 0.045, 0.08, 0.05);
  }
  coins(n = 5) { if (!this.ok()) return; const t = this.now(); for (let i = 0; i < n; i++) this.tone(1800 + i * 120, t + i * 0.05, 0.08, 0.05); }
  fanfare() {
    if (!this.ok()) return; const t = this.now();
    this.music.gain.setTargetAtTime(0.19, t, 0.05); this.duckT = 1.3;
    [523.25, 659.25, 783.99].forEach((f) => this.marimba(f, t, 0.16, this.sfx));
    [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => this.marimba(f, t + 0.12 + i * 0.08, 0.17, this.sfx));
  }

  dispose() { if (this.ctx) { try { this.ctx.close(); } catch (e) { /* already closed */ } this.ctx = null; } }
}
