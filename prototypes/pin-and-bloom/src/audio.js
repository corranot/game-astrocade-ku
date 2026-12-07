// Small WebAudio synth: every sound is made in code, so there are no audio files to load.
let ctx = null, on = true;
export function setSound(v) { on = !!v; }
// The sound engine is made in the boot (it starts asleep). The first tap only wakes it, so that tap makes no long frame.
export function prepare() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
export function unlock() {
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; }
}
function tone(f, t, len, vol = 0.15, to = f, type = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
}
const ok = () => on && ctx && ctx.state === 'running';
export const sfx = {
  click() { if (ok()) tone(520, ctx.currentTime, 0.08, 0.12, 760, 'triangle'); },
  pin() { if (ok()) { const t = ctx.currentTime; tone(900, t, 0.12, 0.14, 300, 'square'); tone(180, t + 0.05, 0.18, 0.12, 90); } },
  drop(p = 1) { if (ok()) { const f = (300 + Math.random() * 260) * p; tone(f, ctx.currentTime, 0.07, 0.05, f * 2.4); } },
  hiss() { if (ok()) tone(1800, ctx.currentTime, 0.2, 0.04, 500, 'sawtooth'); },
  snowCrunch() { if (ok()) { const t = ctx.currentTime; tone(760, t, 0.07, 0.055, 360, 'triangle'); tone(210, t + 0.015, 0.09, 0.035, 95, 'sine'); } },
  snowMelt() { if (ok()) { const t = ctx.currentTime; tone(1500, t, 0.16, 0.035, 620, 'sawtooth'); tone(1040, t + 0.025, 0.12, 0.035, 1380, 'triangle'); } },
  snowBloom() { if (ok()) { const t = ctx.currentTime; tone(1047, t, 0.3, 0.11, 1568, 'triangle'); tone(1568, t + 0.08, 0.38, 0.08, 2093, 'sine'); } },

  star(i) { if (ok()) { const f = [784, 988, 1175][i % 3], t = ctx.currentTime; tone(f, t, 0.3, 0.2, f, 'triangle'); tone(f * 2, t + 0.04, 0.25, 0.08); } },
  win() { if (ok()) [523, 659, 784, 1047].forEach((f, i) => tone(f, ctx.currentTime + i * 0.09, 0.22, 0.16, f, 'triangle')); },
  yay() { if (ok()) { const t = ctx.currentTime; tone(660, t, 0.12, 0.13, 990, 'triangle'); tone(990, t + 0.11, 0.2, 0.13, 1320, 'triangle'); } },
  oops() { if (ok()) { const t = ctx.currentTime; tone(520, t, 0.14, 0.14, 300, 'triangle'); tone(300, t + 0.13, 0.22, 0.14, 180, 'triangle'); } },
};

// Music: a short cheerful loop made in code. Notes are scheduled a little ahead of time.
const N = { C3: 131, F3: 175, G3: 196, A3: 220, C5: 523, D5: 587, E5: 659, G5: 784, A5: 880 };
const TUNE = ['C5', 'E5', 'G5', 'E5', 'A5', 'G5', 'E5', 'D5', 'C5', 'D5', 'E5', 'G5', 'E5', 'D5', 'C5', '', 'A5', 'G5', 'E5', 'G5', 'A5', 'G5', 'E5', 'C5', 'D5', 'E5', 'D5', 'C5', 'D5', 'E5', 'C5', ''];
const BASS = ['C3', 'A3', 'F3', 'G3', 'C3', 'A3', 'F3', 'G3'], BEAT = 60 / 104 / 2;
let musicOn = false, timer = 0, nextT = 0, stepI = 0;
export function setMusic(v) { musicOn = !!v; if (!musicOn && timer) { clearInterval(timer); timer = 0; } }
export function startMusic() {
  if (!musicOn || timer || !ctx) return;
  nextT = ctx.currentTime + 0.1; stepI = 0;
  timer = setInterval(() => {
    if (!ok()) return;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.3) {
      const n = TUNE[stepI % TUNE.length]; if (n) tone(N[n], nextT, BEAT * 0.9, 0.028, N[n], 'triangle');
      if (stepI % 4 === 0) tone(N[BASS[(stepI / 4 | 0) % BASS.length]], nextT, BEAT * 3.6, 0.05, N[BASS[(stepI / 4 | 0) % BASS.length]], 'sine');
      nextT += BEAT; stepI++;
    }
  }, 100);
}
document.addEventListener('visibilitychange', () => { try { if (ctx) { if (document.hidden) ctx.suspend(); else ctx.resume(); } } catch (e) { } });
