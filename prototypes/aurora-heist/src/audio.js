// Tiny WebAudio synth for juicy SFX + looping background music asset.
let ctx = null, master = null, music = null, musicOn = true;
const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5]; // Do Re Mi Fa Sol La Ti Do

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch (e) { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.3, slide = 0, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.2, hp = 1000, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource(); s.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = ctx.createGain(); g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}

export const sfx = {
  chime(step) { const f = SCALE[step % 8] * (step >= 8 ? 2 : 1); tone(f, 0.35, 'triangle', 0.28); tone(f * 2, 0.25, 'sine', 0.08, 0, 0.02); },
  coin(i) { tone(1200 + (i % 8) * 90, 0.08, 'square', 0.05); },
  grab(tier) { tone(420 + tier * 80, 0.12, 'triangle', 0.25, 300); tone(700 + tier * 100, 0.1, 'sine', 0.12, 200, 0.06); },
  wobble(height = 4) { const f = Math.max(95, 260 - height * 22); tone(f, 0.18, 'triangle', 0.085, -55); tone(f * 1.48, 0.13, 'sine', 0.04, -35, 0.035); },
  tumble() { tone(520, 0.12, 'triangle', 0.12, -180); tone(330, 0.18, 'triangle', 0.12, -200, 0.08); tone(180, 0.24, 'sine', 0.09, -70, 0.19); noise(0.18, 0.08, 900, 0.08); },
  throw() { noise(0.12, 0.15, 2500); tone(500, 0.1, 'sine', 0.1, -200); },
  freeze() { noise(0.25, 0.25, 3500); tone(1800, 0.25, 'triangle', 0.12, -900); tone(2400, 0.2, 'sine', 0.08, 600, 0.05); },
  iceCrack() { noise(0.075, 0.34, 2200); tone(2800, 0.07, 'triangle', 0.16, -1800); tone(1400, 0.13, 'sine', 0.12, -900, 0.035); },
  shatter() { noise(0.3, 0.3, 4000); },
  dash() { noise(0.2, 0.18, 800); tone(300, 0.2, 'sawtooth', 0.06, 500); },
  caught() { tone(300, 0.3, 'square', 0.15, -180); tone(200, 0.35, 'square', 0.12, -120, 0.12); },
  alert() { tone(880, 0.09, 'square', 0.08); tone(1175, 0.12, 'square', 0.08, 0, 0.1); },
  upgrade() { [0, 2, 4, 7].forEach((s, i) => tone(SCALE[s], 0.25, 'triangle', 0.22, 0, i * 0.07)); },
  hatch() { [4, 2, 4, 7].forEach((s, i) => tone(SCALE[s] * 1.5, 0.2, 'triangle', 0.2, 0, i * 0.09)); },
  mythic() { [0, 2, 4, 7, 4, 7].forEach((s, i) => { tone(SCALE[s], 0.5, 'sawtooth', 0.08, 0, i * 0.09); tone(SCALE[s] * 2, 0.4, 'triangle', 0.15, 0, i * 0.09); }); },
  pad() { tone(900, 0.05, 'sine', 0.05); },
  shield() { tone(600, 0.4, 'sine', 0.2, 600); tone(900, 0.4, 'triangle', 0.1, 600, 0.05); },
  whistle() { tone(1900, 0.09, 'sine', 0.22, 700); tone(2600, 0.16, 'sine', 0.2, -500, 0.11); tone(2300, 0.05, 'square', 0.04, 0, 0.11); },
  knock() { tone(220, 0.15, 'square', 0.18, -120); noise(0.15, 0.25, 600); [7, 4, 2].forEach((x, i) => tone(523.25 * Math.pow(2, x / 12) * 2, 0.1, 'triangle', 0.12, 0, 0.08 + i * 0.06)); },
  blizzard() { noise(1.2, 0.18, 300); [0, 4, 7, 12, 16].forEach((x, i) => tone(261.6 * Math.pow(2, x / 12), 0.7, 'sawtooth', 0.06, 0, i * 0.12)); [12, 16, 19, 24].forEach((x, i) => tone(261.6 * Math.pow(2, x / 12), 0.5, 'triangle', 0.16, 0, 0.6 + i * 0.1)); },
  stolen() { tone(500, 0.2, 'triangle', 0.15, -250); },
};

export function setMusic(url, on) {
  musicOn = on;
  if (!music && url) {
    music = new Audio(url); music.loop = true; music.volume = 0.35;
  }
  if (!music) return;
  if (on) music.play().catch(() => {}); else music.pause();
}
export function stopAll() { if (music) { music.pause(); } }
