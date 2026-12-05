// PROTOTYPE - NOT FOR PRODUCTION
// (this header line is dropped from the upload set; the copy in each game must stay byte-identical to tools/kit/audio-synth.js)
// Shared zero-dependency 3-layer Web Audio engine: procedural ZzFX synth (MIT, Frank Force), pentatonic combo pitch
// ladder, micro pitch jitter, master DynamicsCompressorNode anti-clipping, polyphony voice limiter, BGM sidechain
// ducking, zero-KB filtered-noise ambience, tab visibility suspension, clean destroy(), and safe optional haptics.

export const PENTATONIC_SEMITONES = Object.freeze([0, 2, 4, 7, 9, 12, 14, 16, 19]);

/** Maps streak index 0..N to a musical major pentatonic playbackRate so rising combos never sound dissonant. */
export function comboPitchRate(streakIndex = 0) {
  const idx = Math.max(0, Math.min(PENTATONIC_SEMITONES.length - 1, streakIndex | 0));
  return Math.pow(2, PENTATONIC_SEMITONES[idx] / 12);
}

/** Curated ZzFX parameter presets: [vol, rand, freq, attack, sustain, release, shape, shapeCurve, slide, dSlide, pitchJump, pjTime, repeat, noise, mod, bitCrush, delay, sustainVol, decay, tremolo] */
export const SFX_PRESETS = Object.freeze({
  tap: Object.freeze([0.55, 0.04, 520, 0.005, 0.02, 0.06, 0, 1.2, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.01, 0]),
  coin: Object.freeze([0.65, 0.02, 987, 0.006, 0.04, 0.14, 0, 1.0, 0, 0, 330, 0.05, 0, 0, 0, 0, 0, 0.8, 0.02, 0]),
  sparkle: Object.freeze([0.55, 0.05, 1320, 0.01, 0.05, 0.22, 0, 0.8, 8, 0, 220, 0.06, 0.06, 0, 0, 0, 0, 0.7, 0.03, 0]),
  impact: Object.freeze([0.85, 0.05, 165, 0.005, 0.03, 0.16, 3, 1.4, -7, 0, 0, 0, 0, 0.8, 0, 0, 0, 0.8, 0.03, 0]),
  pop: Object.freeze([0.65, 0.04, 340, 0.004, 0.025, 0.08, 0, 1.1, 14, 0, 0, 0, 0, 0, 0, 0, 0, 0.85, 0.01, 0]),
  whoosh: Object.freeze([0.5, 0.05, 220, 0.03, 0.08, 0.18, 4, 0.9, -4, 0, 0, 0, 0, 1.1, 0, 0, 0, 0.65, 0.04, 0]),
  upgrade: Object.freeze([0.75, 0.02, 523, 0.01, 0.09, 0.28, 1, 1.2, 2, 0, 262, 0.09, 0.09, 0, 0, 0, 0, 0.8, 0.04, 0]),
  fanfare: Object.freeze([0.8, 0.01, 587, 0.01, 0.18, 0.42, 1, 1.1, 0, 0, 293, 0.12, 0.12, 0, 0, 0, 0, 0.85, 0.06, 0]),
  error: Object.freeze([0.6, 0.02, 185, 0.008, 0.06, 0.14, 2, 1.3, -5, 0, -40, 0.06, 0, 0.1, 0, 0, 0, 0.75, 0.02, 0]),
  splash: Object.freeze([0.55, 0.06, 420, 0.01, 0.04, 0.18, 4, 0.8, -6, 0, 0, 0, 0, 1.4, 0, 0, 0, 0.6, 0.04, 0]),
  unlock: Object.freeze([0.75, 0.02, 660, 0.008, 0.1, 0.32, 0, 1.0, 3, 0, 330, 0.08, 0.08, 0, 0, 0, 0, 0.85, 0.05, 0]),
  tick: Object.freeze([0.4, 0.03, 760, 0.002, 0.01, 0.03, 0, 1.0, 0, 0, 0, 0, 0, 0.05, 0, 0, 0, 0.6, 0.005, 0]),
});

function nextSeeded(stateBox) {
  stateBox.s = (stateBox.s * 1664525 + 1013904223) | 0;
  return ((stateBox.s >>> 0) % 1000000) / 1000000;
}

/**
 * Generates bounded [-1, 1] mono PCM samples from ZzFX parameters (pure deterministic math, zero browser dependency).
 */
export function zzfxSamples(params = SFX_PRESETS.pop, sampleRate = 44100, seed = 9001) {
  const [
    volume = 0.7, randomness = 0.05, frequency = 220, attack = 0, sustain = 0, release = 0.1,
    shape = 0, shapeCurve = 1, slide = 0, deltaSlide = 0, pitchJump = 0, pitchJumpTime = 0,
    repeatTime = 0, noise = 0, modulation = 0, bitCrush = 0, delay = 0, sustainVolume = 1,
    decay = 0, tremolo = 0,
  ] = params;

  const rngBox = { s: seed | 0 };
  const PI2 = Math.PI * 2;
  const startSlide = (slide * 500 * PI2) / (sampleRate * sampleRate);
  const startFreq = (frequency * (1 + randomness * 2 * nextSeeded(rngBox) - randomness) * PI2) / sampleRate;
  const aS = Math.max(1, (attack * sampleRate + 9) | 0);
  const dS = (decay * sampleRate) | 0;
  const sS = (sustain * sampleRate) | 0;
  const rS = (release * sampleRate) | 0;
  const delS = (delay * sampleRate) | 0;
  const length = Math.max(1, Math.min(sampleRate * 3, aS + dS + sS + rS + delS));

  const out = new Float32Array(length);
  const dSlide = (deltaSlide * 500 * PI2) / (sampleRate ** 3);
  const pJump = (pitchJump * PI2) / sampleRate;
  const pjTime = (pitchJumpTime * sampleRate) | 0;
  const repTime = (repeatTime * sampleRate) | 0;
  const modStep = (modulation * PI2) / sampleRate;

  let b = 0, t = 0, tm = 0, i = 0, j = 1, r = 0, c = 0, s = 0, f = startFreq, sl = startSlide;
  for (; i < length; out[i++] = Math.max(-1, Math.min(1, s * volume))) {
    if (++c > ((bitCrush * 100) | 0)) {
      c = 0;
      s = shape === 0 ? Math.sin(t)
        : shape === 1 ? Math.sin(t) * Math.abs(Math.sin(t))
        : shape === 2 ? (t % PI2) / PI2 * 2 - 1
        : shape === 3 ? (Math.sin(t) > 0 ? 1 : -1)
        : (nextSeeded(rngBox) * 2 - 1);
      if (shapeCurve !== 1) s = (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), shapeCurve);
      if (noise > 0) s += (nextSeeded(rngBox) * 2 - 1) * noise * 0.4;
      const env = i < aS ? i / aS
        : i < aS + dS ? 1 - ((i - aS) / Math.max(1, dS)) * (1 - sustainVolume)
        : i < aS + dS + sS ? sustainVolume
        : i < length - delS ? (1 - (i - aS - dS - sS) / Math.max(1, rS)) * sustainVolume
        : 0;
      s *= env;
      if (delS > 0 && i >= delS) s = (s + out[i - delS] * 0.45) * 0.7;
    }
    f += (sl += dSlide);
    t += f + (noise > 0 ? Math.sin(tm) * noise * 0.002 : 0);
    tm += modStep;
    if (tremolo > 0) s *= 1 - tremolo * 0.5 * (1 + Math.sin((i * PI2 * 8) / sampleRate));
    if (j && ++j > pjTime && pJump) { f += pJump; j = 0; }
    if (repTime && !(++r % repTime)) { f = startFreq; sl = startSlide; j = j || 1; }
    b = s;
  }
  void b;
  return out;
}

/** 3-layer Web Audio engine with voice cap, master compressor, BGM ducking, and zero-KB procedural ambience. */
export class StudioAudioEngine {
  constructor(opts = {}) {
    this._maxVoices = opts.maxVoices ?? 6;
    this._seedBox = { s: (opts.seed ?? 2026) | 0 };
    this._muted = false;
    this._ctx = null;
    this._master = null;
    this._comp = null;
    this._sfxBus = null;
    this._bgmBus = null;
    this._ambBus = null;
    this._ambNode = null;
    this._buffers = new Map();
    this._activeVoices = 0;
    this._audioCtxCtor = opts.AudioContext || globalThis.AudioContext || globalThis.webkitAudioContext || null;
    this._onVis = null;
  }

  unlock() {
    if (!this._audioCtxCtor) return false;
    if (!this._ctx) {
      this._ctx = new this._audioCtxCtor();
      this._master = this._ctx.createGain();
      this._master.gain.value = this._muted ? 0 : 1;
      this._comp = this._ctx.createDynamicsCompressor();
      this._comp.threshold.value = -12;
      this._comp.ratio.value = 8;
      this._comp.attack.value = 0.003;
      this._comp.release.value = 0.15;
      this._sfxBus = this._ctx.createGain();
      this._bgmBus = this._ctx.createGain();
      this._ambBus = this._ctx.createGain();
      this._ambBus.gain.value = 0.16;

      this._sfxBus.connect(this._comp);
      this._bgmBus.connect(this._comp);
      this._ambBus.connect(this._comp);
      this._comp.connect(this._master);
      this._master.connect(this._ctx.destination);

      if (globalThis.document && !this._onVis) {
        this._onVis = () => {
          if (!this._ctx) return;
          if (globalThis.document.hidden) this._ctx.suspend().catch(() => {});
          else if (!this._muted) this._ctx.resume().catch(() => {});
        };
        globalThis.document.addEventListener('visibilitychange', this._onVis);
      }
    }
    if (this._ctx.state === 'suspended' && !this._muted) {
      this._ctx.resume().catch(() => {});
    }
    return true;
  }

  getBgmBus() { this.unlock(); return this._bgmBus; }
  getActiveVoices() { return this._activeVoices; }
  isMuted() { return this._muted; }

  setMuted(muted) {
    this._muted = Boolean(muted);
    if (this._master && this._ctx) {
      this._master.gain.setTargetAtTime(this._muted ? 0 : 1, this._ctx.currentTime, 0.015);
    }
  }

  _getPresetBuffer(name, params) {
    if (this._buffers.has(name)) return this._buffers.get(name);
    const pcm = zzfxSamples(params, this._ctx.sampleRate, this._seedBox.s);
    const buf = this._ctx.createBuffer(1, pcm.length, this._ctx.sampleRate);
    buf.getChannelData(0).set(pcm);
    this._buffers.set(name, buf);
    return buf;
  }

  playPreset(name = 'pop', opts = {}) {
    if (this._muted || !this.unlock()) return false;
    if (this._activeVoices >= this._maxVoices) return false;
    const params = opts.params || SFX_PRESETS[name] || SFX_PRESETS.pop;
    const buf = this._getPresetBuffer(opts.params ? `${name}_custom` : name, params);

    const src = this._ctx.createBufferSource();
    src.buffer = buf;
    const jitter = opts.pitchJitter ?? 0.05;
    const jMul = 1 + (nextSeeded(this._seedBox) * 2 - 1) * jitter;
    src.playbackRate.value = (opts.rate ?? 1) * jMul;

    const gain = this._ctx.createGain();
    gain.gain.value = opts.volume ?? 1;
    src.connect(gain);
    gain.connect(this._sfxBus);

    this._activeVoices++;
    src.onended = () => {
      this._activeVoices = Math.max(0, this._activeVoices - 1);
      try { src.disconnect(); gain.disconnect(); } catch {}
    };
    src.start();
    return true;
  }

  playCombo(name = 'coin', streakIndex = 0, opts = {}) {
    return this.playPreset(name, { ...opts, rate: comboPitchRate(streakIndex), pitchJitter: 0.015 });
  }

  /** Ducks background music briefly under a win sting or unlock fanfare so key audio reads cleanly. */
  duckBGM(durationSec = 0.35, targetGain = 0.45) {
    if (!this._bgmBus || !this._ctx) return false;
    const t = this._ctx.currentTime;
    const g = this._bgmBus.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(targetGain, t + 0.04);
    g.linearRampToValueAtTime(1.0, t + Math.max(0.08, durationSec));
    return true;
  }

  /** Starts a zero-KB procedural filtered pink-noise ambient soundscape ('breeze' | 'water' | 'rain' | 'crowd'). */
  startAmbience(kind = 'breeze', level = 0.16) {
    if (!this.unlock()) return false;
    this.stopAmbience();
    const len = this._ctx.sampleRate * 2;
    const buf = this._ctx.createBuffer(1, len, this._ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = nextSeeded(this._seedBox) * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.02) * 0.8));
    }
    const src = this._ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this._ctx.createBiquadFilter();
    const cfg = kind === 'water' ? { type: 'bandpass', freq: 950, Q: 0.7 }
      : kind === 'rain' ? { type: 'highpass', freq: 1400, Q: 0.5 }
      : kind === 'crowd' ? { type: 'bandpass', freq: 620, Q: 1.2 }
      : { type: 'lowpass', freq: 420, Q: 0.6 };
    filter.type = cfg.type;
    filter.frequency.value = cfg.freq;
    filter.Q.value = cfg.Q;

    this._ambBus.gain.value = level;
    src.connect(filter);
    filter.connect(this._ambBus);
    src.start();
    this._ambNode = { src, filter };
    return true;
  }

  stopAmbience() {
    if (!this._ambNode) return;
    try { this._ambNode.src.stop(); this._ambNode.src.disconnect(); this._ambNode.filter.disconnect(); } catch {}
    this._ambNode = null;
  }

  destroy() {
    this.stopAmbience();
    if (globalThis.document && this._onVis) {
      globalThis.document.removeEventListener('visibilitychange', this._onVis);
      this._onVis = null;
    }
    if (this._ctx && typeof this._ctx.close === 'function') {
      this._ctx.close().catch(() => {});
    }
    this._ctx = null;
    this._buffers.clear();
    this._activeVoices = 0;
  }
}

/** Optional haptic hint: silent no-op on web/unsupported hosts (never requires device capabilities). Maps a hint
 * (milestone, impact, tap) to an Astrocade preset and plays it through lib.haptics.play; only the valid presets
 * (tick, tap, thud, success, warning, error) ever reach the host. */
export const HAPTIC_PRESETS = ['tick', 'tap', 'thud', 'success', 'warning', 'error'];
export function triggerOptionalHaptic(kind = 'tap') {
  const preset = HAPTIC_PRESETS.includes(kind) ? kind : kind === 'milestone' ? 'success' : kind === 'impact' ? 'thud' : 'tap';
  const pattern = preset === 'success' ? [18, 36, 28] : preset === 'thud' ? 18 : 10;
  try {
    if (typeof lib !== 'undefined' && lib.haptics && typeof lib.haptics.play === 'function') {
      lib.haptics.play(preset);
      return true;
    }
    if (globalThis.navigator && typeof globalThis.navigator.vibrate === 'function') {
      return Boolean(globalThis.navigator.vibrate(pattern));
    }
  } catch {}
  return false;
}
