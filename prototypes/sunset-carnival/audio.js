// PROTOTYPE - NOT FOR PRODUCTION
// Procedural Web Audio: no files. One-shots (marimba pops, whoomp, clang, clunk, spin-up, ignition arpeggio, air horn,
// chain clack, whee chord, brake hiss, firework whistle/boom/crackle, shutter, coin, snip) and held loops (washer hiss
// with the reactive grime-crunch band, welder buzz, paint aerosol, ride wind, power hum) plus the background music:
// one recorded golden-hour carnival loop (asset bgm_sunset_carnival), fetched after the first frame and played as one
// gapless loop at its own tempo and pitch (playbackRate is always 1). Unlocked on the first gesture; mute is instant.
// Mix: one-shots -> glue compressor; music -> bgm level -> music bus -> glue; glue -> -1 dB limiter -> master (1.0).

const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

export class Audio {
  constructor() { this.ctx = null; this.muted = false; this.loops = {}; this.musicOn = false; this.bgmBytes = null; this.bgmSrc = null; this.bgmEl = null; this.disposed = false; this.duckT = 0; }

  /** Creates/resumes the context inside a user gesture. */
  unlock() {
    try {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 1; this.master.connect(this.ctx.destination);
        // full volume by default; loudness is kept safe by a brick-wall limiter at -1 dB, never by a lower default
        this.limiter = this.ctx.createDynamicsCompressor(); const L = this.limiter;
        L.threshold.value = -1; L.knee.value = 0; L.ratio.value = 20; L.attack.value = 0.002; L.release.value = 0.12; L.connect(this.master);
        this.comp = this.ctx.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.connect(L);
        this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 1; this.musicGain.connect(this.comp); // the music bus stays at 1.0
        this.bgmGain = this.ctx.createGain(); this.bgmGain.gain.value = this._bgmLevel(); this.bgmGain.connect(this.musicGain);
        const n = this.ctx.sampleRate * 1.5, b = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this.noise = b;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      this._startBgm();
    } catch (e) { this.ctx = null; }
  }
  setMuted(m) { this.muted = m; if (m && this._crowd) this._crowd.g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02); if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.02); if (this.bgmEl) this.bgmEl.muted = m; }
  suspend() { try { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); } catch (e) { /* closed */ } try { if (this.bgmEl) this.bgmEl.pause(); } catch (e) { /* gone */ } }
  resume() { try { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { /* closed */ } try { if (this.bgmEl && this.bgmEl.paused) { const p = this.bgmEl.play(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* gone */ } }

  // ---------- background music (recorded loop, constant tempo and pitch)
  /** Fetches the music after the first frame; offline or a missing asset leaves the game silent of music, no errors. */
  loadBgm() {
    if (this.bgmAsked || this.disposed) return; this.bgmAsked = true;
    let a = null; try { a = typeof lib !== 'undefined' && lib.getAsset ? lib.getAsset('bgm_sunset_carnival') : null; } catch (e) { a = null; }
    if (!a || !a.url) return;
    this.bgmUrl = a.url;
    try {
      fetch(a.url, { mode: 'cors' }).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { if (!b || this.disposed) return; this.bgmBytes = b; this._startBgm(); }).catch(() => {});
    } catch (e) { /* no fetch: stays silent */ }
  }
  _bgmLevel() { return this.musicOn ? 0.62 : 0.38; } // soft while the park is derelict, fuller once it has power
  /** Decodes and starts the loop once both the bytes and an unlocked context exist; never two at once. */
  _startBgm() {
    const c = this.ctx; if (!c || this.disposed || this.bgmSrc || this.bgmEl || this.bgmDecoding) return;
    if (this.bgmBuf) { this._playBuf(); return; }
    if (!this.bgmBytes) return;
    this.bgmDecoding = true; const bytes = this.bgmBytes; this.bgmBytes = null;
    const ok = (buf) => { this.bgmDecoding = false; if (this.disposed || !this.ctx) return; this.bgmBuf = buf; this._playBuf(); };
    const bad = () => { this.bgmDecoding = false; this._bgmElement(); };
    try { const p = c.decodeAudioData(bytes, ok, bad); if (p && p.catch) p.catch(() => {}); } catch (e) { bad(); }
  }
  _playBuf() {
    const c = this.ctx; if (!c || this.bgmSrc || !this.bgmBuf) return;
    const s = c.createBufferSource(); s.buffer = this.bgmBuf; s.loop = true; s.playbackRate.value = 1; // tempo and pitch never change
    s.connect(this.bgmGain); s.start(); this.bgmSrc = s;
  }
  /** Fallback when the browser cannot decode the file: a looping <audio> routed through the same music bus. */
  _bgmElement() {
    const c = this.ctx; if (!c || this.bgmEl || this.disposed || !this.bgmUrl) return;
    try {
      const el = new window.Audio(); el.crossOrigin = 'anonymous'; el.loop = true; el.preload = 'auto'; el.src = this.bgmUrl; el.muted = this.muted;
      this.bgmElSrc = c.createMediaElementSource(el); this.bgmElSrc.connect(this.bgmGain); this.bgmEl = el;
      const p = el.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) { this.bgmEl = null; }
  }
  /** A short dip of the music under a fanfare; the bgm level returns to its own value, the bus is never touched. */
  _duck(sec) {
    if (!this.bgmGain) return; const t = this.ctx.currentTime, g = this.bgmGain.gain, lv = this._bgmLevel();
    g.cancelScheduledValues(t); g.setTargetAtTime(lv * 0.45, t, 0.04); g.setTargetAtTime(lv, t + sec, 0.3);
  }

  _ok() { return this.ctx && this.ctx.state === 'running' && !this.muted; }
  _env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  _tone(f, type, peak, a, dec, t0 = 0, f2) {
    const c = this.ctx, t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + dec);
    this._env(g, t, a, peak, dec); o.connect(g); g.connect(this.comp); o.start(t); o.stop(t + a + dec + 0.05);
  }
  _noise(fc, q, peak, a, dec, t0 = 0, type = 'bandpass', fc2) {
    const c = this.ctx, t = c.currentTime + t0, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(fc, t); if (fc2) f.frequency.exponentialRampToValueAtTime(fc2, t + a + dec); f.Q.value = q;
    this._env(g, t, a, peak, dec); s.connect(f); f.connect(g); g.connect(this.comp); s.start(t, Math.random()); s.stop(t + a + dec + 0.05);
  }

  /** One-shot by name; `k` is an optional index (combo step). */
  play(name, k = 0) {
    if (!this._ok()) return;
    switch (name) {
      case 'whoomp': this._noise(300, 1.2, 0.5, 0.01, 0.22, 0, 'bandpass', 1400); this._tone(90, 'sine', 0.35, 0.005, 0.15); break;
      case 'pop': { const f = PENTA[k % PENTA.length]; this._tone(f, 'sine', 0.45, 0.004, 0.32); this._tone(f * 4, 'sine', 0.08, 0.002, 0.08); this._noise(1800, 2, 0.12, 0.002, 0.05); break; }
      case 'chime': [0, 4, 7, 12].forEach((s, i) => this._tone(659.25 * Math.pow(2, s / 12), 'triangle', 0.22, 0.004, 0.6, i * 0.07)); break;
      case 'fanfare': this._duck(0.9); [[0, 0], [4, 0.12], [7, 0.24], [12, 0.36], [7, 0.52], [12, 0.6]].forEach(([s, d]) => { this._tone(392 * Math.pow(2, s / 12), 'sawtooth', 0.09, 0.01, 0.5, d); this._tone(392 * Math.pow(2, s / 12), 'triangle', 0.18, 0.01, 0.6, d); }); break;
      case 'clang': this._tone(880, 'triangle', 0.3, 0.002, 0.9); this._tone(1318, 'sine', 0.18, 0.002, 1.2); this._tone(2093, 'sine', 0.08, 0.002, 0.7); this._noise(4000, 6, 0.15, 0.001, 0.06); break;
      case 'clunk': this._tone(70, 'square', 0.4, 0.004, 0.25, 0, 40); this._noise(500, 1, 0.6, 0.002, 0.18); this._tone(55, 'sine', 0.5, 0.01, 0.6); break;
      case 'spinup': this._tone(50, 'sawtooth', 0.12, 0.3, 1.6, 0, 220); this._tone(100, 'sine', 0.18, 0.3, 1.6, 0, 440); break;
      case 'ignite': for (let i = 0; i < 8; i++) this._tone(PENTA[i % PENTA.length] * (i > 4 ? 2 : 1), 'triangle', 0.14, 0.004, 0.3, i * 0.07); break;
      case 'horn': [349.23, 440, 523.25].forEach((f) => this._tone(f, 'sawtooth', 0.1, 0.04, 0.7)); break;
      case 'clack': this._noise(2400, 8, 0.25, 0.001, 0.03); this._tone(1200, 'square', 0.05, 0.001, 0.02); break;
      case 'whee': [523.25, 659.25, 783.99].forEach((f, i) => this._tone(f, 'triangle', 0.12, 0.05, 0.9, i * 0.03, f * 1.25)); break;
      case 'brake': this._noise(3000, 0.7, 0.35, 0.05, 1.2, 0, 'highpass', 900); break;
      case 'whistle': this._tone(400, 'sine', 0.08, 0.05, 0.9, 0, 1400); break;
      case 'boom': this._tone(65, 'sine', 0.7, 0.004, 0.9, 0, 35); this._noise(200, 0.7, 0.5, 0.004, 0.6, 0, 'lowpass', 80); for (let i = 0; i < 6; i++) this._noise(5000, 3, 0.08, 0.001, 0.05, 0.4 + Math.random() * 0.6); break;
      case 'shutter': this._noise(3000, 2, 0.4, 0.001, 0.04); this._noise(1500, 2, 0.3, 0.001, 0.05, 0.07); break;
      case 'coin': this._tone(1318.5, 'square', 0.06, 0.002, 0.08); this._tone(1975.5, 'square', 0.06, 0.002, 0.18, 0.07); break;
      case 'tick': this._tone(1800, 'sine', 0.1, 0.001, 0.04); break;
      case 'snip': this._noise(6000, 4, 0.4, 0.001, 0.05); this._noise(4000, 4, 0.3, 0.001, 0.06, 0.08); break;
      case 'rattle': for (let i = 0; i < 5; i++) this._noise(2200, 5, 0.12, 0.001, 0.03, i * 0.05); break;
      case 'cheer': this._noise(1400, 0.8, 0.25, 0.08, 1.0); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this._tone(f, 'triangle', 0.08, 0.02, 0.5, i * 0.05)); break;
      case 'error': this._tone(220, 'square', 0.08, 0.005, 0.15); this._tone(196, 'square', 0.08, 0.005, 0.18, 0.12); break;
      case 'marimba': { const f = PENTA[k % PENTA.length] * (k >= PENTA.length ? 2 : 1); this._tone(f, 'sine', 0.4, 0.002, 0.28); this._tone(f * 4, 'sine', 0.1, 0.001, 0.06); this._tone(f * 10, 'sine', 0.03, 0.001, 0.03); break; } // pentatonic mallet: climbs with the combo
      case 'giggle': for (let i = 0; i < 4; i++) this._tone(880 + i * 60 + Math.random() * 40, 'triangle', 0.08, 0.01, 0.07, i * 0.08, 1100 + i * 60); break;
      case 'sparkle': for (let i = 0; i < 5; i++) this._tone(1567.98 * Math.pow(2, (i * 2) / 12), 'sine', 0.06, 0.002, 0.25, i * 0.045); break;
      case 'swap': this._noise(1200, 2, 0.18, 0.01, 0.2, 0, 'bandpass', 3000); break;
      default: break;
    }
  }

  /** Held loop on/off with a 0..1 parameter (wash: grime rate, wind: speed, hum: level). */
  loop(name, on, param = 0) {
    if (!this.ctx) return;
    let L = this.loops[name];
    if (on && !L) {
      const c = this.ctx, g = c.createGain(); g.gain.value = 0.0001; g.connect(this.comp);
      const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const f = c.createBiquadFilter(); L = { g, src, f, nodes: [] };
      if (name === 'wash') { f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.9; const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 750; f2.Q.value = 6; const g2 = c.createGain(); g2.gain.value = 0; src.connect(f2); f2.connect(g2); g2.connect(g); L.crunch = g2; L.cf = f2; }
      else if (name === 'paint') { f.type = 'highpass'; f.frequency.value = 3500; }
      else if (name === 'wind') { f.type = 'lowpass'; f.frequency.value = 600; }
      else if (name === 'weld') { f.type = 'highpass'; f.frequency.value = 5000; const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120; const og = c.createGain(); og.gain.value = 0.35; o.connect(og); og.connect(g); o.start(); L.nodes.push(o); L.osc = o; }
      else if (name === 'hum') { f.type = 'lowpass'; f.frequency.value = 200; const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 55; const og = c.createGain(); og.gain.value = 0.6; o.connect(og); og.connect(g); o.start(); L.nodes.push(o); }
      src.connect(f); f.connect(g); src.start(); this.loops[name] = L;
    }
    if (!L) return;
    const t = this.ctx.currentTime;
    if (!on || this.muted) {
      L.g.gain.setTargetAtTime(0.0001, t, 0.05);
      clearTimeout(L.kill); L.kill = setTimeout(() => { try { L.src.stop(); for (const n of L.nodes) n.stop(); L.g.disconnect(); } catch (e) { /* stopped */ } if (this.loops[name] === L) delete this.loops[name]; }, 400);
      return;
    }
    clearTimeout(L.kill);
    const base = { wash: 0.22, paint: 0.14, wind: 0.05 + 0.4 * param * param, weld: 0.12, hum: 0.12 * param }[name] ?? 0.1;
    L.g.gain.setTargetAtTime(base, t, 0.04);
    if (name === 'wash') { L.crunch.gain.setTargetAtTime(Math.min(1.6, param * 2.2), t, 0.03); L.cf.frequency.setTargetAtTime(600 + param * 500, t, 0.05); }
    if (name === 'wind') L.f.frequency.setTargetAtTime(500 + param * 2200, t, 0.1);
    if (name === 'weld') { L.osc.frequency.setTargetAtTime(110 + Math.random() * 30, t, 0.01); }
  }

  /**
   * Crowd murmur under the park (level 0..1 = guests / 16): looped noise through two band-passes (450 and 900 Hz),
   * gain 0.025..0.055 with a slow swell. level 0 fades it out; mute silences it; suspend() pauses it with the context.
   */
  crowd(level) {
    if (!this.ctx || this.disposed) return;
    const c = this.ctx, t = c.currentTime, on = level > 0 && !this.muted;
    if (on && !this._crowd) {
      const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const g = c.createGain(); g.gain.value = 0.0001; g.connect(this.comp);
      const sw = c.createGain(); sw.gain.value = 1; sw.connect(g);
      const fs = [450, 900].map((fc) => { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = 1.4; src.connect(f); f.connect(sw); return f; });
      const lfo = c.createOscillator(); lfo.frequency.value = 0.11; const lg = c.createGain(); lg.gain.value = 0.25; lfo.connect(lg); lg.connect(sw.gain); // slow swell
      src.start(); lfo.start(); this._crowd = { src, g, sw, fs, lfo, lg };
    }
    const C = this._crowd; if (!C) return;
    const k = Math.max(0, Math.min(1, level));
    C.g.gain.setTargetAtTime(on ? 0.025 + 0.03 * k : 0.0001, t, 0.6);
  }
  _crowdOff() { const C = this._crowd; if (!C) return; this._crowd = null; try { C.src.stop(); C.lfo.stop(); for (const n of [C.src, C.g, C.sw, C.lfo, C.lg, ...C.fs]) n.disconnect(); } catch (e) { /* stopped */ } }

  /** Park power: the music lifts from soft to full (level only; tempo and pitch stay as recorded). */
  music(on) {
    this.musicOn = !!on;
    if (this.bgmGain) { const t = this.ctx.currentTime; this.bgmGain.gain.cancelScheduledValues(t); this.bgmGain.gain.setTargetAtTime(this._bgmLevel(), t, 0.8); }
  }
  update() { /* the recorded loop plays by itself */ }
  dispose() {
    this.disposed = true;
    for (const k of Object.keys(this.loops)) this.loop(k, false);
    this._crowdOff();
    try { if (this.bgmSrc) { this.bgmSrc.stop(); this.bgmSrc.disconnect(); } } catch (e) { /* stopped */ }
    try { if (this.bgmEl) { this.bgmEl.pause(); this.bgmEl.removeAttribute('src'); this.bgmEl.load(); } if (this.bgmElSrc) this.bgmElSrc.disconnect(); } catch (e) { /* gone */ }
    this.bgmSrc = null; this.bgmEl = null; this.bgmElSrc = null; this.bgmBuf = null; this.bgmBytes = null;
    try { if (this.ctx) this.ctx.close(); } catch (e) { /* closed */ }
    this.ctx = null;
  }
}
