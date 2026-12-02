// PROTOTYPE - NOT FOR PRODUCTION
// Procedural Web Audio engine: audible warm tropical marimba music + pitch-varied water, pop, coin, and fanfare SFX.

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
const MUSIC_NOTES = [
  523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 880.0, 783.99,
  659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33, 659.25
];
const BASS_NOTES = [261.63, 261.63, 196.0, 196.0, 220.0, 220.0, 174.61, 196.0];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
    this.musicTimer = 0;
    this.musicIdx = 0;
    this.sprayGain = null;
    this.sprayFilter = null;
    this.sprayActive = false;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.master = null;
  }

  unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.72;
      this.master.connect(this.ctx.destination);
      this.buildSprayLoop();
      this.unlocked = true;
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    } catch (e) {
      this.ctx = null;
    }
  }

  suspend() {
    this.setSpraying(false, 0, false);
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    if (this.unlocked && this.ctx && !this.muted && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
  }

  buildSprayLoop() {
    if (!this.ctx || !this.master) return;
    const len = this.ctx.sampleRate * 1.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * 0.5;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1450;
    filter.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
    this.spraySrc = src;
    this.sprayFilter = filter;
    this.sprayGain = gain;
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
  }

  setSpraying(active, progress01 = 0, surge = false) {
    this.sprayActive = Boolean(active);
    if (!this.ctx || !this.sprayGain || !this.sprayFilter) return;
    const t = this.ctx.currentTime;
    const targetGain = (this.sprayActive && !this.muted) ? (surge ? 0.24 : 0.14) : 0;
    const freq = (surge ? 1950 : 1250) + progress01 * 900;
    this.sprayGain.gain.setTargetAtTime(targetGain, t, 0.05);
    this.sprayFilter.frequency.setTargetAtTime(freq, t, 0.06);
  }

  tone(freq, dur, type = 'triangle', vol = 0.2, delay = 0, slideTo = 0) {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  tick(dt, playing) {
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (!playing || !this.unlocked || !this.ctx || this.muted || this.ctx.state !== 'running') return;
    this.musicTimer -= dt;
    if (this.musicTimer <= 0) {
      this.musicTimer = 0.26;
      const idx = this.musicIdx % MUSIC_NOTES.length;
      const note = MUSIC_NOTES[idx];
      // Audible warm marimba pulse on phone speakers without overpowering SFX.
      this.tone(note, 0.19, 'triangle', 0.11, 0);
      this.tone(note * 2, 0.08, 'sine', 0.035, 0);
      if (idx % 2 === 0) {
        const bass = BASS_NOTES[(idx >> 1) % BASS_NOTES.length];
        this.tone(bass, 0.28, 'sine', 0.10, 0);
      }
      this.musicIdx++;
    }
  }

  playPop() {
    const jitter = 0.9 + Math.random() * 0.2;
    this.tone(360 * jitter, 0.09, 'sine', 0.22, 0, 740 * jitter);
  }

  playCoin() {
    const note = PENTATONIC[this.comboCount % PENTATONIC.length];
    this.comboCount = Math.min(12, this.comboCount + 1);
    this.comboTimer = 1.6;
    const jitter = 0.96 + Math.random() * 0.08;
    this.tone(note * jitter, 0.14, 'triangle', 0.24, 0);
    this.tone(note * 1.5 * jitter, 0.11, 'sine', 0.12, 0.04);
  }

  playPetRescue() {
    this.tone(587.33, 0.14, 'triangle', 0.26, 0, 783.99);
    this.tone(783.99, 0.16, 'triangle', 0.26, 0.10, 1046.5);
    this.tone(1046.5, 0.28, 'sine', 0.24, 0.20, 1318.5);
  }

  playRestore() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      this.tone(f, 0.34, 'triangle', 0.24, i * 0.075);
      this.tone(f * 0.5, 0.38, 'sine', 0.14, i * 0.075);
    });
  }

  playUpgrade() {
    this.tone(440, 0.10, 'square', 0.10, 0, 660);
    this.tone(660, 0.16, 'triangle', 0.24, 0.07, 990);
    this.tone(1320, 0.20, 'sine', 0.18, 0.14);
  }

  playSurge() {
    this.tone(320, 0.32, 'sawtooth', 0.12, 0, 960);
    this.tone(640, 0.28, 'triangle', 0.22, 0.08, 1280);
  }

  playTap() {
    this.tone(520 + Math.random() * 60, 0.06, 'sine', 0.14, 0, 640);
  }

  dispose() {
    try {
      if (this.spraySrc) this.spraySrc.stop();
      if (this.ctx) this.ctx.close();
    } catch (e) { /* already closed */ }
    this.ctx = null;
    this.master = null;
    this.sprayGain = null;
    this.sprayFilter = null;
    this.spraySrc = null;
    this.unlocked = false;
  }
}
