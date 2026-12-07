// HoloPop Card Shop: Web Audio mixer. Two music loops (shop, duel) with crossfades, one-shot SFX with light pitch
// variation so repeats never sound copied, a looping rub bed whose volume follows finger speed, and a tiny synth
// tick for taps before the samples arrive. Samples load after the first frame. Suspends when the tab is hidden.
import { assetUrl } from './AssetBank.js';

const SFX_WAVE1 = ['sfx_rip', 'sfx_flip', 'sfx_tap', 'sfx_sparkle', 'music_shop'];
const SFX_WAVE2 = ['sfx_coins', 'sfx_bell', 'sfx_rare', 'sfx_whoosh', 'sfx_rub', 'sfx_levelup', 'sfx_camera', 'sfx_win', 'music_clash'];

export class AsmrAudio {
  constructor(vol = { music: 0.42, sfx: 0.8 }) {
    this.vol = vol;
    this.ctx = null;
    this.buf = new Map();
    this._fetching = new Set();
    this.muted = false;
    this.music = null; // { key, src, gain }
    this.want = null;
    this.rub = null;
    this.disposed = false;
    this._timers = new Set();
    this.onVis = () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend().catch(() => {});
      else if (!this.muted) this.ctx.resume().catch(() => {});
    };
    this.onBlur = () => { if (this.ctx) this.ctx.suspend().catch(() => {}); };
    this.onFocus = () => { if (this.ctx && !document.hidden && !this.muted) this.ctx.resume().catch(() => {}); };
    document.addEventListener('visibilitychange', this.onVis);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('pagehide', this.onBlur);
    window.addEventListener('focus', this.onFocus);
  }
  _later(fn, ms) {
    if (this.disposed) return 0;
    const id = setTimeout(() => { this._timers.delete(id); if (!this.disposed) fn(); }, ms);
    this._timers.add(id);
    return id;
  }

  /** Creates the context on the first user gesture (browsers need one), then fetches every sample. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !document.hidden && !this.muted) this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.vol.sfx;
    this.sfxBus.connect(this.master);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.vol.music;
    this.musicBus.connect(this.master);
    this.load();
  }

  _fetchKey(k) {
    if (!this.ctx || this.disposed || this.buf.has(k) || this._fetching.has(k)) return;
    const url = assetUrl(k);
    if (!url) return;
    this._fetching.add(k);
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((a) => (a && this.ctx && !this.disposed ? this.ctx.decodeAudioData(a) : null))
      .then((b) => {
        if (!b || this.disposed) return;
        this.buf.set(k, b);
        if (this.want === k) this.playMusic(k);
      })
      .catch(() => { this._fetching.delete(k); });
  }

  /** Two-stage priority lazy load: first-10s pack-rip sounds first, secondary shop/clash audio 2.8s later (or on demand). */
  load() {
    SFX_WAVE1.forEach((k, i) => this._later(() => this._fetchKey(k), i * 110));
    SFX_WAVE2.forEach((k, i) => this._later(() => this._fetchKey(k), 2800 + i * 180));
  }

  setMuted(m) {
    this.muted = m;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.05);
    if (!m) this.ctx.resume().catch(() => {});
  }

  /** Crossfades to a music loop (music_shop or music_clash). */
  playMusic(key) {
    this.want = key;
    if (!this.ctx || (this.music && this.music.key === key)) return;
    const b = this.buf.get(key);
    if (!b) {
      this._fetchKey(key);
      return;
    }
    const now = this.ctx.currentTime;
    if (this.music) {
      const old = this.music;
      old.gain.gain.setTargetAtTime(0, now, 0.35);
      this._later(() => {
        try { old.src.stop(); } catch (e) { /* already stopped */ }
      }, 2000);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = b;
    src.loop = true;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(1, now, 0.5);
    src.connect(g).connect(this.musicBus);
    src.start();
    this.music = { key, src, gain: g };
  }

  /** Ducks the music under a big moment. */
  duck(sec = 1.2) {
    if (!this.ctx) return;
    const g = this.musicBus.gain, now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(this.vol.music * 0.35, now, 0.05);
    g.setTargetAtTime(this.vol.music, now + sec, 0.4);
  }

  /** One-shot; `rate` shifts pitch, a small random wobble keeps repeats fresh. */
  play(key, { vol = 1, rate = 1, wobble = 0.06 } = {}) {
    if (!this.ctx || this.muted) return;
    const b = this.buf.get(key);
    if (!b) {
      this._fetchKey(key);
      if (key === 'sfx_tap') this.tick();
      return;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * wobble);
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(this.sfxBus);
    src.start();
  }

  /** A soft synth blip, used until the tap sample is in. */
  tick(f = 880) {
    if (!this.ctx || this.muted) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime;
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.06);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.14);
  }

  /** A rising arpeggio for reveals; `steps` grows with rarity. */
  chime(steps = 3) {
    if (!this.ctx || this.muted) return;
    const base = [784, 988, 1175, 1568, 1976];
    for (let i = 0; i < steps; i++) this._later(() => this.tick(base[i % base.length]), i * 70);
  }

  /** The rub bed: speed 0..1 sets its loudness and brightness while the finger moves. */
  rubLevel(speed) {
    if (!this.ctx || this.muted) return;
    const b = this.buf.get('sfx_rub');
    if (!b) return;
    if (!this.rub) {
      const src = this.ctx.createBufferSource();
      src.buffer = b;
      src.loop = true;
      const g = this.ctx.createGain();
      g.gain.value = 0;
      src.connect(g).connect(this.sfxBus);
      src.start();
      this.rub = { src, g };
    }
    const now = this.ctx.currentTime;
    this.rub.g.gain.setTargetAtTime(Math.min(0.9, speed), now, 0.05);
    this.rub.src.playbackRate.setTargetAtTime(0.85 + speed * 0.4, now, 0.08);
  }

  stopRub() {
    if (!this.rub || !this.ctx) return;
    this.rub.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
  }

  dispose() {
    this.disposed = true;
    for (const id of this._timers) clearTimeout(id);
    this._timers.clear();
    document.removeEventListener('visibilitychange', this.onVis);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pagehide', this.onBlur);
    window.removeEventListener('focus', this.onFocus);
    try { if (this.music) this.music.src.stop(); } catch (e) { /* stopped */ }
    try { if (this.rub) this.rub.src.stop(); } catch (e) { /* stopped */ }
    this.music = null;
    this.rub = null;
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = null;
  }
}
