// PROTOTYPE - NOT FOR PRODUCTION
// Web Audio for Dish Stack Frenzy: the background track (asset bgm_cozy_kitchen, a seamless bossa nova loop, a little
// faster in Sparkle Fever) plus synthesized ceramic foley: pentatonic stack clinks, whoosh, cabinet latch, wobble
// rattle, soft-spill boing, shift-clear arpeggio and coin cascade. Starts on the first pointerdown (autoplay rule).

import { SFX_PRESETS, zzfxSamples } from './audio-synth.js';

const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const BGM_ID = 'bgm_cozy_kitchen', BGM_GAIN = 0.65, BGM_DUCK = 0.28, FEVER_RATE = 1.08;

export class SoundEngine {
  constructor() {
    this.ctx = null; this.muted = false; this.fever = false; this.duckT = 0; this.rattleT = 0; this.disposed = false;
    this.bgmBytes = null; this.bgmSrc = null; this.bgmEl = null; this.bgmUrl = ''; this.bgmAsked = false; this.bgmDecodeFailed = false;
  }

  /**
   * Fetches the background track; called after the first picture, so it costs the boot nothing. Its URL comes from the
   * asset map; offline or without the asset the game stays silent with no error. Playback starts once a gesture has
   * made the audio context.
   */
  loadBgm() {
    if (this.bgmAsked || this.disposed) return; this.bgmAsked = true;
    let a = null; try { a = typeof lib !== 'undefined' && lib.getAsset ? lib.getAsset(BGM_ID) : null; } catch (e) { a = null; }
    if (!a || !a.url || typeof fetch !== 'function') return;
    this.bgmUrl = a.url;
    fetch(a.url, { mode: 'cors' }).then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((b) => { if (this.disposed || !b) return; this.bgmBytes = b; this.startBgm(); })
      .catch(() => { this.bgmUrl = ''; }); // offline: silent, no retry, no element that would fail again
  }

  /** Decodes and loops the track gaplessly through bgmGain -> music bus; one source at most. */
  startBgm() {
    const c = this.ctx; if (!c || this.disposed || this.bgmSrc || this.bgmEl || !this.bgmBytes) return;
    const bytes = this.bgmBytes; this.bgmBytes = null;
    const ok = (buf) => {
      if (this.disposed || this.bgmSrc || !this.ctx) return;
      const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = this.fever ? FEVER_RATE : 1;
      s.connect(this.bgmGain); s.start(this.ctx.currentTime + 0.05); this.bgmSrc = s;
    };
    const bad = () => { this.bgmDecodeFailed = true; this.bgmFallback(); };
    try { const pr = c.decodeAudioData(bytes, ok, bad); if (pr && pr.catch) pr.catch(bad); } catch (e) { bad(); }
  }

  /** The track as an <audio loop> element through the same bus, only when decoding is not possible. */
  bgmFallback() {
    if (this.disposed || this.bgmSrc || this.bgmEl || !this.bgmUrl || !this.ctx || typeof Audio === 'undefined') return;
    try {
      const el = new Audio(); el.crossOrigin = 'anonymous'; el.loop = true; el.preload = 'auto'; el.src = this.bgmUrl;
      this.ctx.createMediaElementSource(el).connect(this.bgmGain); this.bgmEl = el;
      const p = el.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) { this.bgmEl = null; }
  }

  /** Creates the audio graph on the first user gesture. */
  unlock() {
    if (this.disposed) return;
    // a gesture on a visible page means the game has focus again (a blur may have muted it)
    if (this.hidden && !(typeof document !== 'undefined' && document.hidden)) this.setHidden(false);
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.hidden) this.ctx.resume().catch(() => {}); return; }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { this.ctx = null; return; }
    const c = this.ctx;
    // Buses at full volume (music, effects, master 1.0); loudness kept safe by a glue compressor and a -1 dB limiter.
    this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 4;
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 1;
    this.music = c.createGain(); this.music.gain.value = 1;
    this.sfx = c.createGain(); this.sfx.gain.value = 1;
    this.bgmGain = c.createGain(); this.bgmGain.gain.value = BGM_GAIN; this.bgmGain.connect(this.music);
    this.music.connect(this.comp); this.sfx.connect(this.comp); this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -1; this.lim.ratio.value = 20; this.lim.attack.value = 0.002; this.comp.connect(this.lim); this.lim.connect(this.master); this.master.connect(c.destination);
    const len = c.sampleRate * 0.5, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let s = 7; for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    this.noiseBuf = buf;
    if (c.state === 'suspended') c.resume().catch(() => {});
    if (this.bgmBytes) this.startBgm(); else if (this.bgmDecodeFailed) this.bgmFallback();
  }

  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.05); }
  /** Sparkle Fever plays the track a little faster (1.08x), eased in and out. */
  setFever(on) {
    this.fever = on;
    if (this.bgmSrc && this.ctx) this.bgmSrc.playbackRate.setTargetAtTime(on ? FEVER_RATE : 1, this.ctx.currentTime, 0.25);
    if (this.bgmEl) this.bgmEl.playbackRate = on ? FEVER_RATE : 1;
  }
  /** Silences everything while the page is hidden or loses focus (another app, a closed tab) and picks up on return. */
  setHidden(h) {
    this.hidden = h;
    if (this.bgmEl) { if (h) this.bgmEl.pause(); else { const p = this.bgmEl.play(); if (p && p.catch) p.catch(() => {}); } }
    const c = this.ctx; if (!c) return;
    if (h) { if (c.state === 'running') c.suspend().then(() => { if (!this.hidden && this.ctx) c.resume().catch(() => {}); }).catch(() => {}); }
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
  marimba(f, t, gain, bus = this.sfx) { this.tone(f, t, 0.42, gain, 'sine', bus); this.tone(f * 3.98, t, 0.08, gain * 0.25, 'sine', bus); }

  /** Per-frame timers: the fanfare's music duck and the rattle cooldown. */
  update(dt) {
    if (this.rattleT > 0) this.rattleT -= dt;
    if (this.duckT > 0) { this.duckT -= dt; if (this.duckT <= 0 && this.bgmGain) this.bgmGain.gain.setTargetAtTime(BGM_GAIN, this.ctx.currentTime, 0.2); }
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
    this.bgmGain.gain.setTargetAtTime(BGM_DUCK, t, 0.05); this.duckT = 1.3; // the track dips under the fanfare, then returns to 0.65
    [523.25, 659.25, 783.99].forEach((f) => this.marimba(f, t, 0.16, this.sfx));
    [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => this.marimba(f, t + 0.12 + i * 0.08, 0.17, this.sfx));
  }

  /** Stops and releases the track and the context, so a restart never stacks two tracks. */
  dispose() {
    this.disposed = true; this.bgmBytes = null;
    try { if (this.bgmSrc) { this.bgmSrc.stop(); this.bgmSrc.disconnect(); } } catch (e) { /* not started */ }
    if (this.bgmEl) { this.bgmEl.pause(); this.bgmEl.removeAttribute('src'); try { this.bgmEl.load(); } catch (e) { /* detached */ } }
    this.bgmSrc = null; this.bgmEl = null;
    if (this.ctx) { try { this.ctx.close(); } catch (e) { /* already closed */ } this.ctx = null; }
  }
}
