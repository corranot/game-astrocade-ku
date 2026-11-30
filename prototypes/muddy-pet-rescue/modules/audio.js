// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Sound. Music and animal voices are recorded assets; every other effect is synthesized with
 * WebAudio so it costs no download. Sound starts on the first touch (browser rule). Loops (rub squelch,
 * shower hiss, dryer) are steered every frame by set*(level). Each one-shot gets a little random pitch.
 */
import { tune } from './config.js';
import { rng } from './util.js';

let ac = null, master = null, sfxBus = null, musicEl = null, noise = null, on = { music: true, sounds: true };
const buffers = {}, loops = {};
const R = rng(77);

/** Create the audio graph; call from the first touch. Returns false when audio is unavailable. */
export function start() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ac = new AC();
  master = ac.createGain(); master.gain.value = 1; master.connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.gain.value = on.sounds ? tune('audio.sfx') : 0; sfxBus.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
  for (const id of ['sfx_puppy', 'sfx_kitten']) loadBuffer(id);
  return true;
}

function assetUrl(id) { try { const a = window.lib && window.lib.getAsset(id); return a && a.url; } catch (e) { return null; } }

async function loadBuffer(id) {
  const url = assetUrl(id); if (!url || buffers[id]) return;
  buffers[id] = 'loading';
  try { const r = await fetch(url); buffers[id] = await ac.decodeAudioData(await r.arrayBuffer()); } catch (e) { buffers[id] = null; }
}

/** Background music for a place (a looping recorded track), faded in. */
export function music(id) {
  if (!on.music) { if (musicEl) musicEl.pause(); return; }
  const url = assetUrl(id); if (!url) return;
  if (!musicEl) { musicEl = new Audio(); musicEl.loop = true; musicEl.crossOrigin = 'anonymous'; }
  if (musicEl.dataset.id !== id) { musicEl.src = url; musicEl.dataset.id = id; }
  musicEl.volume = 0; const p = musicEl.play(); if (p && p.catch) p.catch(() => {});
  const target = tune('audio.music'); let v = 0;
  const step = () => { v = Math.min(target, v + 0.02); if (musicEl) musicEl.volume = v * duckLevel; if (v < target) setTimeout(step, 60); };
  step();
}
let duckLevel = 1;
/** Lower the music for a sting (0..1), back to 1 after secs. */
export function duck(level = 0.5, secs = 1.6) {
  duckLevel = level; if (musicEl) musicEl.volume = tune('audio.music') * duckLevel;
  clearTimeout(duck.t); duck.t = setTimeout(() => { duckLevel = 1; if (musicEl) musicEl.volume = on.music ? tune('audio.music') : 0; }, secs * 1000);
}

/** Turn music or sounds on/off. */
export function setOn(kind, val) {
  on[kind] = !!val;
  if (kind === 'sounds' && sfxBus) sfxBus.gain.value = val ? tune('audio.sfx') : 0;
  if (kind === 'music') { if (!val && musicEl) musicEl.pause(); else if (val && musicEl && musicEl.dataset.id) music(musicEl.dataset.id); }
}
export const isOn = (k) => on[k];

/** Play a recorded voice (an animal) with a little pitch variety. */
export function voice(id, vol = 0.9, rate = 1) {
  if (!ac) return; const b = buffers[id];
  if (!b || b === 'loading') { loadBuffer(id); return; }
  const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (0.96 + R() * 0.08);
  const g = ac.createGain(); g.gain.value = vol; s.connect(g); g.connect(sfxBus); s.start();
}

function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }

/** A sine/triangle blip; slide is the pitch ratio at the end. */
export function tone(freq, len = 0.15, type = 'sine', vol = 0.25, slide = 1, delay = 0) {
  if (!ac) return; const t = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  const f = freq * (0.97 + R() * 0.06);
  o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
  env(g, t, 0.008, vol, len); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + len + 0.05);
}

/** A filtered noise burst. */
export function burst(len = 0.12, freq = 1200, q = 1, vol = 0.3, type = 'bandpass', delay = 0) {
  if (!ac) return; const t = ac.currentTime + delay;
  const s = ac.createBufferSource(); s.buffer = noise; s.playbackRate.value = 0.9 + R() * 0.2;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain(); env(g, t, 0.005, vol, len);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t, R()); s.stop(t + len + 0.05);
}

/** A continuous loop steered by level (0 = silent). kind: squelch, hiss, whirr, rain. */
export function loop(kind, level) {
  if (!ac) return;
  let L = loops[kind];
  if (!L) {
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true;
    const f = ac.createBiquadFilter(), g = ac.createGain(); g.gain.value = 0;
    if (kind === 'squelch') { f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 6; }
    if (kind === 'hiss') { f.type = 'highpass'; f.frequency.value = 2200; }
    if (kind === 'whirr') { f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8; }
    if (kind === 'rain') { f.type = 'highpass'; f.frequency.value = 1400; }
    s.connect(f); f.connect(g); g.connect(sfxBus); s.start();
    let o = null;
    if (kind === 'whirr') { o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 180; const og = ac.createGain(); og.gain.value = 0.05; o.connect(og); og.connect(g); o.start(); }
    L = loops[kind] = { s, f, g, o };
  }
  const t = ac.currentTime, vol = { squelch: 0.55, hiss: 0.22, whirr: 0.28, rain: 0.1 }[kind] * level;
  L.g.gain.setTargetAtTime(vol, t, 0.05);
  if (kind === 'squelch') L.f.frequency.setTargetAtTime(380 + level * 900 + Math.sin(t * 23) * 120, t, 0.03);
  if (kind === 'whirr' && L.o) L.o.frequency.setTargetAtTime(150 + level * 120, t, 0.1);
}

/** The game's named one-shot effects. */
export const SFX = {
  pop(step = 0) { tone(520 * Math.pow(1.122, step), 0.12, 'sine', 0.3, 1.6); burst(0.05, 3000, 2, 0.12); },
  box() { burst(0.18, 500, 1.5, 0.35, 'lowpass'); tone(220, 0.15, 'triangle', 0.2, 1.8, 0.02); },
  plop() { tone(300, 0.18, 'sine', 0.3, 0.45); burst(0.12, 900, 2, 0.2); },
  chime() { [0, 4, 7, 12].forEach((s, i) => tone(784 * Math.pow(2, s / 12), 0.5, 'sine', 0.18, 1, i * 0.07)); },
  sting() { [0, 4, 7, 11, 12].forEach((s, i) => tone(523 * Math.pow(2, s / 12), 0.7, 'triangle', 0.16, 1, i * 0.09)); tone(1046, 1.2, 'sine', 0.1, 1, 0.45); },
  sparkle() { for (let i = 0; i < 4; i++) tone(1400 + R() * 900, 0.12, 'sine', 0.08, 1.3, i * 0.04); },
  whoosh() { burst(0.35, 1800, 0.7, 0.18); },
  tick() { tone(1200, 0.05, 'square', 0.06); },
  card() { burst(0.1, 2400, 1.2, 0.12); tone(660, 0.08, 'sine', 0.08, 1.4); },
  splash() { burst(0.25, 1500, 0.8, 0.25); tone(500, 0.1, 'sine', 0.1, 0.6); },
  poof() { burst(0.22, 700, 0.9, 0.3, 'lowpass'); tone(240, 0.2, 'sine', 0.15, 1.5); },
  beep() { tone(880, 0.09, 'square', 0.08); tone(880, 0.09, 'square', 0.08, 1, 0.14); burst(0.6, 220, 1, 0.25, 'lowpass', 0.2); },
  hum() { tone(392, 0.5, 'sine', 0.08, 1.06); tone(494, 0.5, 'sine', 0.06, 1.04, 0.05); },
  giggle() { for (let i = 0; i < 3; i++) tone(900 + i * 80, 0.07, 'sine', 0.06, 1.3, i * 0.08); },
};
