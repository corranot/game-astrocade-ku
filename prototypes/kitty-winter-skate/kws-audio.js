// PROTOTYPE - NOT FOR PRODUCTION
// Procedural Web Audio: a cozy 114 BPM winter groove (marimba lead, warm pad chords, soft kick and brush snare)
// plus speed-driven board roll, rail grind shimmer and pitch-jittered one-shot effects. No audio files.

const BEAT = 60 / 114;
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
const CHORDS = [[261.63, 329.63, 392], [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66]];
const LEAD = [0, 2, 4, 2, 3, 4, 5, 4, 2, 4, 6, 5, 4, 2, 1, 2];
const jit = () => 1 + (Math.random() * 2 - 1) * 0.08;

export class SoundEngine {
  constructor() { this.ctx = null; this.master = null; this.muted = false; this.nextBeat = 0; this.beat = 0; this.roll = null; this.grindG = null; this.noise = null; }

  /** Creates the context on the first gesture (browsers block audio before one). */
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try {
      const c = this.ctx = new AC();
      // Buses at full volume; loudness kept safe by a glue compressor and a brick-wall limiter on the master.
      this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 4;
      this.lim = c.createDynamicsCompressor(); this.lim.threshold.value = -1; this.lim.ratio.value = 20; this.lim.attack.value = 0.002;
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 1;
      this.comp.connect(this.lim); this.lim.connect(this.master); this.master.connect(c.destination);
      this.music = c.createGain(); this.music.gain.value = 1; this.music.connect(this.comp);
      this.sfx = c.createGain(); this.sfx.gain.value = 1; this.sfx.connect(this.comp);
      const len = c.sampleRate, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      // continuous roll (low filtered noise) and grind (bright band-passed noise + shimmer tone)
      const mk = (type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.sfx); s.start(); return { g, fl }; };
      this.roll = mk('lowpass', 420, 0.7); this.grind = mk('bandpass', 3200, 6);
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 1568; this.grindTone = o; const og = c.createGain(); og.gain.value = 0; o.connect(og); og.connect(this.sfx); o.start(); this.grindToneG = og;
      this.nextBeat = c.currentTime + 0.1;
      if (c.state !== 'running') c.resume().catch(() => {});
    } catch (e) { this.ctx = null; }
  }

  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.05); }
  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  resume() { if (this.ctx && !this.muted && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }

  /** Per-frame: schedules music ahead and drives the roll and grind loops from the skater's state. */
  update(speed, onGround, grinding, combo) {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    const t = c.currentTime;
    while (this.nextBeat < t + 0.25) { this.musicBeat(this.nextBeat, this.beat++); this.nextBeat += BEAT / 2; }
    this.roll.g.gain.setTargetAtTime(onGround && !grinding ? Math.min(0.5, speed / 30) : 0, t, 0.06);
    this.roll.fl.frequency.setTargetAtTime(260 + speed * 30, t, 0.1);
    const gg = grinding ? 0.22 : 0;
    this.grind.g.gain.setTargetAtTime(gg, t, 0.04); this.grindToneG.gain.setTargetAtTime(gg * 0.12, t, 0.04);
    this.grindTone.frequency.setTargetAtTime(1400 + Math.min(combo, 8) * 90, t, 0.1);
  }

  musicBeat(at, n) {
    const c = this.ctx, step = n % 16, bar = Math.floor(n / 16) % 4;
    if (step % 4 === 0) this.tone(at, 55 * 2, 'sine', 0.34, 0.22, this.music, 40); // soft kick
    if (step % 8 === 4) this.hiss(at, 0.12, 0.14, 2600, this.music); // brush snare
    if (step % 2 === 1) this.hiss(at, 0.03, 0.04, 8000, this.music);
    if (step === 0) for (const f of CHORDS[bar]) this.tone(at, f, 'triangle', 0.07, BEAT * 7.5, this.music, 0, 0.4);
    if (step % 2 === 0) this.tone(at, CHORDS[bar][0] / 2, 'sine', 0.14, BEAT * 0.9, this.music);
    const li = LEAD[(step + bar * 3) % 16];
    if (step % 2 === 0 || step % 4 === 3) this.marimba(at, SCALE[li] * (bar === 3 && step > 8 ? 1.125 : 1), 0.11, this.music);
    void c;
  }

  tone(at, f, type, vol, dur, dest, drop = 0, attack = 0.005) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (drop) o.frequency.exponentialRampToValueAtTime(drop, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(at); o.stop(at + dur + 0.02);
  }
  marimba(at, f, vol, dest) { this.tone(at, f, 'sine', vol, 0.35, dest); this.tone(at, f * 4, 'sine', vol * 0.25, 0.08, dest); }
  hiss(at, vol, dur, f, dest, q = 0.9) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(fl); fl.connect(g); g.connect(dest || this.sfx); s.start(at, Math.random() * 0.5); s.stop(at + dur + 0.02);
  }

  /** One-shot effects by name; n raises the pitch for chained rewards. */
  play(name, n = 0) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.muted) return;
    const t = c.currentTime, j = jit();
    switch (name) {
      case 'pop': this.tone(t, 180 * j, 'square', 0.18, 0.06, null, 90); this.hiss(t, 0.25, 0.05, 1800); break; // wooden tail snap
      case 'trick': this.tone(t, 520 * j, 'sawtooth', 0.06, 0.25, null, 1560); this.marimba(t + 0.05, SCALE[(n + 2) % 8] * j, 0.12); this.hiss(t, 0.08, 0.25, 5000, null, 0.5); break;
      case 'big': for (let i = 0; i < 4; i++) this.marimba(t + i * 0.07, SCALE[(n + i * 2) % 8] * 2, 0.12); this.tone(t, 300, 'sawtooth', 0.05, 0.5, null, 1800); break;
      case 'coin': this.marimba(t, SCALE[n % 8] * 2 * j, 0.13); break;
      case 'letter': for (let i = 0; i < 3; i++) this.marimba(t + i * 0.08, SCALE[(n + i * 2) % 8] * 2, 0.15); break;
      case 'land': this.tone(t, 90 * j, 'sine', 0.22, 0.12, null, 50); this.hiss(t, 0.18, 0.12, 900); break;
      case 'bank': for (let i = 0; i < 3; i++) this.tone(t + i * 0.06, [659.25, 783.99, 1046.5][i] * j, 'triangle', 0.13, 0.3); break;
      case 'quest': this.meow(t); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(t + 0.2 + i * 0.09, f, 'triangle', 0.15, 0.45)); break;
      case 'unlock': this.meow(t); [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(t + 0.15 + i * 0.1, f, 'square', 0.07, 0.5)); this.hiss(t + 0.15, 0.2, 0.9, 6000, null, 0.4); break;
      case 'bail': this.tone(t, 420, 'sine', 0.2, 0.35, null, 120); this.hiss(t, 0.25, 0.3, 700); break; // snow poof boing
      case 'bump': this.tone(t, 140 * j, 'sine', 0.16, 0.1, null, 70); break;
      case 'boost': this.hiss(t, 0.22, 0.6, 2400, null, 0.6); this.tone(t, 220, 'sawtooth', 0.06, 0.6, null, 880); break;
      case 'ui': this.marimba(t, 1046.5 * j, 0.1); break;
      case 'open': this.hiss(t, 0.1, 0.16, 2600, null, 0.8); this.marimba(t + 0.03, 783.99, 0.09); this.marimba(t + 0.08, 1174.66, 0.08); break; // sheet slides up
      case 'close': this.hiss(t, 0.07, 0.12, 1800, null, 0.8); this.marimba(t + 0.02, 659.25, 0.08); break;
      case 'toast': this.marimba(t, 1318.5, 0.07); this.marimba(t + 0.06, 1760, 0.06); break; // soft chime under the news line
      case 'fanfare': [783.99, 1046.5, 1318.5].forEach((f, i) => this.marimba(t + 0.32 + i * 0.07, f, 0.09)); break; // after the quest jingle
      case 'buy': this.marimba(t, 783.99, 0.12); this.marimba(t + 0.08, 1174.66, 0.12); break;
      case 'grindStart': this.hiss(t, 0.2, 0.15, 4200, null, 3); break;
      case 'gate': this.marimba(t, SCALE[(n + 3) % 8] * 2, 0.14); break;
      case 'goal': for (let i = 0; i < 5; i++) this.tone(t + i * 0.06, 523.25 * (1 + i * 0.25), 'square', 0.06, 0.3); break;
      default: break;
    }
  }
  meow(t) {
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(880, t + 0.08); o.frequency.exponentialRampToValueAtTime(520, t + 0.3);
    f.type = 'bandpass'; f.frequency.setValueAtTime(1200, t); f.frequency.linearRampToValueAtTime(2200, t + 0.1); f.frequency.linearRampToValueAtTime(900, t + 0.3); f.Q.value = 4;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(f); f.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.34);
  }

  dispose() { try { if (this.ctx) this.ctx.close(); } catch (e) { /* already closed */ } this.ctx = null; }
}
