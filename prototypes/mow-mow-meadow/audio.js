// PROTOTYPE - NOT FOR PRODUCTION
// Sound, made in the browser with Web Audio (no files). A music bed plays from the first touch: each district has
// its own band (lead, bass, chords, light drums) on a 32-bar song form with a new middle part every time round.
// The lawn joins in: every square metre cut plays a note in the bed's key, on its beat. A sparkle layer comes in as
// the garden nears its gate, more percussion with Flow. Effects are short synth voices with a little pitch
// variation, rate-limited, under a limiter. The graph is created on the first gesture.

const PENTA = [0, 2, 4, 7, 9];
const KEYS = [60, 62, 57, 65]; // district keys: C, D, A, and F for the daily garden (major pentatonic)
const CHORDS = [[0, 4, 7], [9, 0, 4], [5, 9, 0], [7, 11, 2], [2, 5, 9]]; // I vi IV V ii, as semitones above the key
// the song form: four parts of eight bars, a chord index per bar
const FORM = [[0, 0, 1, 1, 2, 2, 3, 3], [0, 0, 1, 1, 2, 2, 3, 3], [2, 2, 0, 0, 4, 4, 3, 3], [0, 0, 1, 1, 2, 3, 0, 0]];
// rhythm cells for two bars of eighth notes (x: a note starts, -: it holds)
const CELLS = [['x-xxx-x-x-xxx---', 'xx-xx-x-xxx-x---', 'x--xx-x-x--xx-x-', 'x-x-xxx-x-x-x---'], ['x--xx-x-x---x-x-', 'x-x-x--xx-----x-', 'x---x-xxx---x---', 'xx--x---x-x-x---'], ['x---x-x-x-------', 'x-----x-x---x---', 'x---x---x-x-----', 'x-x-----x---x---']];
// each district's band: 0 bouncy mallets, 1 warm whistle, 2 calm bells, 3 (the daily garden) bouncy again
const BAND = [{ lead: 'mallet', feel: 0, swing: 0.14 }, { lead: 'whistle', feel: 1, swing: 0.06 }, { lead: 'bell', feel: 2, swing: 0 }, { lead: 'mallet', feel: 0, swing: 0.14 }];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** Builds the sound engine. Every method is safe to call before `unlock()`: it does nothing until then. */
export function createAudio(cfg, rnd = Math.random) {
  const A = cfg.audio; let ctx = null, master, musicBus, sfxBus, noiseBuf, eng = null, mute = false, music = true, district = 0;
  let melody = [], mi = 0, lastNote = 0, beat = 0, nextBeat = 0, flowLv = 0, moving = 0, counts = {}, countT = 0, ambT = 2, duck = 1;
  let musicLp = null, meter = null, meterBuf = null, fade = 1, nextD = -1, menu = false, nearLv = 0, songs = {}, lastLead = 4, timer = 0;

  function makeMelody(d) {
    // a 64-step phrase that walks the pentatonic scale in small steps, with a lift every eighth step
    const out = []; let deg = 2 + d, s = 7 + d * 13; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let i = 0; i < 64; i++) { const k = r(); deg += k < 0.34 ? 1 : k < 0.68 ? -1 : k < 0.8 ? 2 : k < 0.92 ? -2 : 0; if (i % 8 === 7) deg += 1; if (i % 16 === 15) deg = 2 + Math.floor(r() * 3); deg = Math.max(0, Math.min(9, deg)); out.push(deg); }
    return out;
  }
  const degToMidi = (deg) => KEYS[district] + 12 * Math.floor(deg / 5) + PENTA[deg % 5];

  /** One part's tune: 64 eighth-note steps of [scale degree, length in steps] or null, seeded so it is the same every time. */
  function makePart(d, part, turn) {
    const feel = BAND[d].feel, cells = CELLS[feel], out = new Array(64).fill(null); let s = 31 + d * 977 + (part === 2 ? 7919 * (1 + turn % 3) : 0);
    const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const tones = (ch) => CHORDS[ch].filter((x) => PENTA.includes(x)).map((x) => PENTA.indexOf(x)); // the chord's notes that sit in the scale
    const near = (deg, ch) => { let best = deg, bd = 99; for (const t of tones(ch)) for (const o of [0, 5, 10]) { const dd = Math.abs(t + o - deg); if (dd < bd && t + o >= 3 && t + o <= 11) { bd = dd; best = t + o; } } return best; };
    let deg = 5 + Math.floor(r() * 3); const cellA = cells[Math.floor(r() * cells.length)], cellB = cells[Math.floor(r() * cells.length)], motif = [];
    for (let two = 0; two < 4; two++) { // two bars at a time: tune, tune again on the new chord, an answer, a close
      const cell = two === 2 ? cellB : cellA, base = two * 16, last = two === 3;
      for (let i = 0; i < 16; i++) {
        if (cell[i] !== 'x') continue; let len = 1; while (i + len < 16 && cell[i + len] === '-') len++;
        const ch = FORM[part][Math.floor((base + i) / 8)], strong = i % 4 === 0;
        if (two === 1 && motif[i] !== undefined) deg = near(motif[i], ch); // the tune again, moved onto the new chord
        else if (strong) deg = near(deg + (r() < 0.5 ? 1 : -1), ch);
        else { const k = r(); deg += k < 0.4 ? 1 : k < 0.8 ? -1 : k < 0.9 ? 2 : -2; deg = Math.max(3, Math.min(11, deg)); }
        if (two === 0) motif[i] = deg;
        if (last && i >= 8) { out[base + i] = [part === 2 ? near(7, 3) : 5, 16 - i]; break; } // the close: a long note home (or on the fifth before the tune returns)
        out[base + i] = [deg, len];
      }
    }
    return out;
  }
  const song = (d, part, turn) => { const k = d + '.' + part + '.' + (part === 2 ? turn % 3 : 0); return songs[k] || (songs[k] = makePart(d, part, turn)); };

  /** Schedules the band's notes a little ahead of the clock; called every frame and from a timer, so the music keeps time when frames are slow. */
  function playBand(t) {
    const spb = 60 / A.bpm[district] / 2; // eighth notes
    if (nextBeat < t - 0.3) nextBeat = t + 0.05; // back from a pause: pick the beat up from now, never a burst of old notes
    while (nextBeat < t + 0.3) {
      const b = beat++, step = b % 64, bar = Math.floor(b / 8), part = Math.floor(bar / 8) % 4, turn = Math.floor(bar / 32), band = BAND[district], k = KEYS[district];
      const ch = CHORDS[FORM[part][bar % 8]], e = b % 8, at = nextBeat + (e % 2 ? band.swing * spb : 0); nextBeat += spb;
      if (nextD >= 0 || !music || mute) continue;
      const root = k + ch[0] - (ch[0] > 6 ? 12 : 0), M = musicBus;
      // lead
      const n = song(district, part, turn)[step];
      if (n) {
        const f = mtof(k + 12 * Math.floor(n[0] / 5) + PENTA[n[0] % 5]), len = n[1] * spb; lastLead = n[0];
        if (band.lead === 'mallet') { tone(f, at, Math.min(0.5, len + 0.12), 'triangle', 0.15, { bus: M, lp: 3200 }); tone(f * 2, at, 0.09, 'sine', 0.05, { bus: M }); if (part === 1) tone(f * 2, at, Math.min(0.4, len), 'sine', 0.045, { bus: M }); }
        else if (band.lead === 'whistle') { tone(f * 2, at, len * 0.95 + 0.08, 'sine', 0.1, { bus: M, att: 0.03 }); tone(f * 2.006, at, len * 0.95 + 0.08, 'sine', 0.04, { bus: M, att: 0.05 }); if (part === 1) tone(f, at, len, 'triangle', 0.05, { bus: M, lp: 1800, att: 0.02 }); }
        else { tone(f * 2, at, Math.max(0.9, len + 0.5), 'sine', 0.12, { bus: M }); tone(f * 6.02, at, 0.35, 'sine', 0.018, { bus: M }); if (part === 1) tone(f, at, Math.max(0.7, len), 'sine', 0.05, { bus: M, att: 0.02 }); }
        if (nearLv > 0.2) tone(f * 4, at, 0.22, 'sine', 0.04 * nearLv, { bus: M }); // the sparkle layer near the gate
      }
      // bass, chords and drums by feel
      if (band.feel === 0) {
        if (e === 0 || e === 4) { tone(mtof(root - 24 + (e === 4 ? 7 : 0)), at, spb * 1.5, 'triangle', 0.2, { bus: M, lp: 500 }); tone(110, at, 0.11, 'sine', 0.2, { to: 48, bus: M }); }
        if (e === 2 || e === 6) for (let i = 0; i < 3; i++) tone(mtof(k + ch[i] - (ch[i] > 7 ? 12 : 0)), at, 0.13, 'triangle', 0.05, { bus: M, lp: 2200 });
        noise(at, 0.03, e % 2 ? 0.034 : 0.018, { f: 7500, q: 1, type: 'highpass', bus: M });
      } else if (band.feel === 1) {
        if (e === 0 || e === 5) tone(mtof(root - 24), at, spb * (e ? 2.6 : 4.4), 'triangle', 0.19, { bus: M, lp: 420, att: 0.02 });
        { const i = [0, 1, 2, 1, 0, 2, 1, 2][e]; tone(mtof(k + ch[i] - (ch[i] > 7 ? 12 : 0) + (e > 3 && i === 0 ? 12 : 0)), at, spb * 1.7, 'triangle', 0.055, { bus: M, lp: 1700 }); }
        if (e === 0) tone(100, at, 0.1, 'sine', 0.13, { to: 50, bus: M }); if (e === 2 || e === 6) noise(at, 0.09, 0.03, { f: 3200, q: 0.7, bus: M, att: 0.012 });
      } else {
        if (e === 0) { tone(mtof(root - 24), at, spb * 7.6, 'sine', 0.2, { bus: M, att: 0.05 }); for (let i = 0; i < 3; i++) tone(mtof(k + ch[i] - (ch[i] > 7 ? 12 : 0)), at, spb * 8.6, 'triangle', 0.045, { att: 0.6, bus: M, lp: 1200 }); }
        if (e === 2 || e === 4 || e === 6) { const i = e / 2 - 1; tone(mtof(k + ch[i] + 12), at, 0.8, 'sine', 0.03, { bus: M }); }
        if (e === 4) noise(at, 0.05, 0.012, { f: 6000, q: 1, type: 'highpass', bus: M });
      }
      if (nearLv > 0.5 && (e === 2 || e === 6)) noise(at, 0.07, 0.03 * nearLv, { f: 8500, q: 2, type: 'highpass', bus: M });
      if (flowLv > 0.35 && e % 2 === 1) noise(at, 0.04, 0.03 * flowLv, { f: 7000, q: 1.5, type: 'highpass', bus: M });
      if (flowLv > 0.7 && (e === 3 || e === 7)) tone(900, at, 0.05, 'sine', 0.045 * flowLv, { to: 700, bus: M });
    }
  }

  function unlock() {
    if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 10; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = mute ? 0 : A.master; master.connect(lim); lim.connect(ctx.destination);
    musicLp = ctx.createBiquadFilter(); musicLp.type = 'lowpass'; musicLp.frequency.value = 18000; musicLp.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = music ? A.music : 0; musicBus.connect(musicLp);
    meter = ctx.createAnalyser(); meter.fftSize = 32768; meterBuf = new Float32Array(32768); lim.connect(meter);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // engine: a low purr (filtered noise plus a soft tone)
    const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180; const g = ctx.createGain(); g.gain.value = 0;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 55; const og = ctx.createGain(); og.gain.value = 0.5; o.connect(og); og.connect(f); n.connect(f); f.connect(g); g.connect(sfxBus); n.start(); o.start();
    eng = { f, g, o };
    melody = makeMelody(district); nextBeat = ctx.currentTime + 0.1;
    timer = setInterval(() => { if (ctx && ctx.state === 'running') playBand(ctx.currentTime); }, 70);
  }

  function tone(freq, t0, dur, type = 'sine', gain = 0.2, o = {}) {
    if (!ctx) return; const osc = ctx.createOscillator(), g = ctx.createGain(), bus = o.bus || sfxBus;
    osc.type = type; osc.frequency.setValueAtTime(freq, t0); if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(gain, t0 + (o.att || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc; if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); node = f; }
    node.connect(g); g.connect(bus); osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, gain = 0.2, o = {}) {
    if (!ctx) return; const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noiseBuf; n.loop = true;
    f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t0); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur); f.Q.value = o.q || 1;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(gain, t0 + (o.att || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    n.connect(f); f.connect(g); g.connect(o.bus || sfxBus); n.start(t0, Math.random() * 0.5); n.stop(t0 + dur + 0.05);
  }
  /** At most A.maxPerS of one effect per second. */
  function allow(name, max = A.maxPerS) { counts[name] = (counts[name] || 0) + 1; return counts[name] <= max; }
  const v = (amt = 0.1) => 1 + (rnd() - 0.5) * 2 * amt;

  const SFX = {
    bump(t) { tone(120 * v(0.1), t, 0.13, 'sine', 0.26, { to: 62 }); noise(t, 0.05, 0.1, { f: 700, q: 0.7 }); },
    cut(t) { noise(t, 0.07, 0.05, { f: 3800 * v(0.2), q: 0.8, type: 'highpass' }); },
    bale(t) { tone(160, t, 0.16, 'sawtooth', 0.05, { to: 240, lp: 900 }); tone(190 * v(), t + 0.16, 0.22, 'sine', 0.32, { to: 90 }); noise(t + 0.16, 0.12, 0.12, { f: 500, q: 0.7 }); tone(150, t + 0.42, 0.1, 'sine', 0.12, { to: 100 }); tone(140, t + 0.58, 0.08, 'sine', 0.07, { to: 100 }); },
    coin(t, o) { const k = Math.min(10, o.i || 0); tone(mtof(84 + PENTA[k % 5] + 12 * Math.floor(k / 5)) * v(0.01), t, 0.16, 'sine', 0.12); tone(mtof(96 + PENTA[k % 5]), t, 0.08, 'triangle', 0.04); },
    friend(t) { noise(t, 0.15, 0.08, { f: 2600, q: 0.6, to: 5000 }); const b = 900 * v(0.12); tone(b, t + 0.1, 0.09, 'sine', 0.16, { to: b * 1.4 }); tone(b * 1.5, t + 0.22, 0.12, 'sine', 0.16, { to: b * 1.9 }); for (let i = 0; i < 5; i++) tone(mtof(degToMidi(i + 2) + 12), t + 0.34 + i * 0.055, 0.3, 'triangle', 0.07); },
    toy(t) { tone(240 * v(), t, 0.3, 'sine', 0.2, { to: 620 }); tone(480, t, 0.3, 'triangle', 0.05, { to: 1240 }); for (let i = 0; i < 4; i++) noise(t + 0.3 + i * 0.045, 0.03, 0.06, { f: 3200 + i * 300, q: 3 }); },
    rare(t) { for (let i = 0; i < 3; i++) tone(mtof(KEYS[district] + CHORDS[0][i] + 12), t + i * 0.09, 1.4, 'sine', 0.1, { att: 0.25 }); noise(t, 1.2, 0.05, { f: 6000, q: 2, to: 9000, att: 0.4 }); for (let i = 0; i < 8; i++) tone(mtof(degToMidi(i) + 24), t + 0.3 + i * 0.07, 0.25, 'sine', 0.035); },
    chime(t) { for (let i = 0; i < 3; i++) tone(mtof(KEYS[district] + CHORDS[0][i] + 12), t + i * 0.04, 0.7, 'triangle', 0.09); },
    gate(t) { noise(t, 0.03, 0.14, { f: 2400, q: 4 }); tone(120, t + 0.05, 0.5, 'sawtooth', 0.04, { to: 180, lp: 700 }); const k = KEYS[district]; for (const [i, m] of [0, 4, 7, 12].entries()) { tone(mtof(k + m + 12), t + 0.25 + i * 0.12, i === 3 ? 0.9 : 0.3, 'triangle', 0.14); tone(mtof(k + m), t + 0.25 + i * 0.12, i === 3 ? 0.8 : 0.25, 'square', 0.035, { lp: 1500 }); } for (const m of [0, 4, 7]) tone(mtof(k + m), t + 0.61, 0.9, 'sine', 0.07, { att: 0.03 }); },
    star(t) { tone(150, t, 0.14, 'sine', 0.3, { to: 70 }); noise(t, 0.06, 0.1, { f: 900, q: 0.6 }); tone(mtof(degToMidi(4) + 12), t + 0.02, 0.35, 'triangle', 0.08); },
    upgrade(t) { for (let i = 0; i < 6; i++) noise(t + i * 0.05, 0.025, 0.08, { f: 2200 + i * 150, q: 5 }); noise(t + 0.34, 0.3, 0.1, { f: 700, q: 0.5, to: 300 }); tone(mtof(KEYS[district] - 5), t + 0.6, 0.16, 'square', 0.07, { lp: 1400 }); tone(mtof(KEYS[district]), t + 0.78, 0.34, 'square', 0.08, { lp: 1600 }); },
    oops(t) { tone(420, t, 0.16, 'sine', 0.1, { to: 300 }); noise(t, 0.12, 0.04, { f: 3000, q: 0.5 }); },
    honk(t) { tone(330, t, 0.2, 'square', 0.09, { lp: 1200, to: 300 }); tone(415, t, 0.2, 'square', 0.07, { lp: 1200, to: 380 }); },
    click(t) { tone(600, t, 0.05, 'sine', 0.1, { to: 380 }); },
    rustle(t) { noise(t, 0.2, 0.07, { f: 3200, q: 0.4, to: 1800, att: 0.05 }); },
    pop(t) { tone(500 * v(), t, 0.09, 'sine', 0.15, { to: 900 }); },
    ribbon(t) { tone(mtof(degToMidi(4) + 12), t, 0.3, 'triangle', 0.1); tone(mtof(degToMidi(6) + 12), t + 0.09, 0.4, 'triangle', 0.1); },
    apple(t) { tone(300 * v(), t, 0.1, 'sine', 0.14, { to: 160 }); },
    splash(t) { noise(t, 0.25, 0.1, { f: 1500, q: 0.6, to: 500 }); },
    party(t) { const k = KEYS[district]; for (let i = 0; i < 8; i++) tone(mtof(degToMidi(i) + 12), t + i * 0.09, 0.5, 'triangle', 0.1); for (const [i, m] of [7, 7, 9, 7, 12].entries()) tone(mtof(k + m), t + 0.72 + [0, 0.14, 0.28, 0.42, 0.6][i], i === 4 ? 1.2 : 0.16, 'square', 0.05, { lp: 1800 }); for (let i = 0; i < 3; i++) tone(mtof(k + CHORDS[0][i]), t + 1.32, 1.5, 'sine', 0.1, { att: 0.05 }); for (let i = 0; i < 6; i++) noise(t + 1.32 + i * 0.07, 0.05, 0.05, { f: 7000 + i * 300, q: 2, type: 'highpass' }); },
    whoosh(t) { noise(t, 0.35, 0.08, { f: 600, q: 0.8, to: 2400, att: 0.12 }); },
    grow(t) { tone(200, t, 0.5, 'sine', 0.06, { to: 520, att: 0.1 }); },
  };

  return {
    unlock,
    /** Plays an effect by name; opts are passed to it. */
    sfx(name, o = {}) {
      if (!ctx || mute || !SFX[name] || !allow(name)) return; const big = name === 'rare' || name === 'party' || name === 'gate' || name === 'upgrade', t = ctx.currentTime;
      if (big) duck = 0.45; // the band steps back under a fanfare, and the fanfare lands on its next beat
      SFX[name]((big && music && nextBeat > t ? nextBeat : t) + (o.delay || 0), o);
    },
    /** The band steps back for a moment (a receipt, a big camera beat) and comes up again by itself. */
    duck(k = 0.5) { duck = Math.min(duck, k); },
    /** A lighter, softer mix while a sheet is open. */
    setMenu(v) { menu = !!v; },
    /** Pauses the sound while the page is hidden, and picks it up when it shows again. */
    setHidden(h) { if (!ctx) return; if (h) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); },
    /** The output level right now in dBFS (RMS), and what the music is doing: for the sound checks. */
    probe() { if (!ctx) return { state: 'none', db: -120 }; meter.getFloatTimeDomainData(meterBuf); let q = 0; for (let i = 0; i < meterBuf.length; i++) q += meterBuf[i] * meterBuf[i]; return { state: ctx.state, db: 10 * Math.log10(q / meterBuf.length + 1e-12), music: musicBus.gain.value, district, beat, on: music && !mute }; },
    /** The melody's next note: called once per square metre cut. */
    note() {
      if (!ctx || mute) return; const now = ctx.currentTime; if (now - lastNote < 1 / A.maxPerS) return; lastNote = now;
      const g16 = 60 / A.bpm[district] / 4, t = music && nextBeat > now ? nextBeat - Math.floor((nextBeat - now) / g16) * g16 : now; // on the band's next sixteenth, so the lawn plays in time
      const m = degToMidi(melody[mi++ % melody.length]) + 12, f = mtof(m);
      if (district === 2) { tone(f * 2, t, 0.5, 'sine', 0.1); tone(f * 4.01, t, 0.2, 'sine', 0.025); } else { tone(f, t, 0.32, 'triangle', 0.13, { lp: 2600 }); tone(f * 2, t, 0.12, 'sine', 0.03); }
    },
    /** Per frame: engine pitch from speed (0..1), layers from Flow (0..1) and from `near` (0..1 as the garden nears its gate), the band and the ambience. */
    tick(dt, speed01, flow, cutting, near = 0) {
      countT += dt; if (countT > 1) { countT = 0; counts = {}; }
      if (!ctx) return; const t = ctx.currentTime;
      flowLv += (flow - flowLv) * Math.min(1, dt * 2); moving += ((speed01 > 0.1 ? 1 : 0) - moving) * Math.min(1, dt * 1.5); duck += (1 - duck) * Math.min(1, dt * 0.8);
      eng.g.gain.setTargetAtTime(mute ? 0 : 0.035 + 0.05 * speed01 + 0.02 * cutting, t, 0.08); eng.f.frequency.setTargetAtTime(150 + 260 * speed01 + (flow >= 1 ? 60 : 0), t, 0.1); eng.o.frequency.setTargetAtTime(48 + 34 * speed01 + (flow >= 1 ? 6 * Math.sin(t * 30) : 0), t, 0.05);
      // a change of district fades the band out, swaps it, and fades the new one in from its first bar
      if (nextD >= 0) { fade = Math.max(0, fade - dt / 0.35); if (fade <= 0) { district = nextD; nextD = -1; melody = makeMelody(district); mi = 0; beat = 0; nextBeat = t + 0.08; } } else fade = Math.min(1, fade + dt / 0.5);
      nearLv += (near - nearLv) * Math.min(1, dt * 1.2);
      musicBus.gain.setTargetAtTime(music && !mute ? A.music * duck * fade * (menu ? 0.75 : 1) : 0, t, 0.12); musicLp.frequency.setTargetAtTime(menu ? 1500 : 18000, t, 0.15);
      playBand(t);
      // ambience: birds in the morning, crickets in the afternoon, frogs and chimes at dusk
      ambT -= dt;
      if (ambT <= 0 && !mute) {
        ambT = 2.5 + Math.random() * 5;
        if (district === 0) { const f = 2400 + Math.random() * 1400; for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) tone(f * (1 + i * 0.06), t + i * 0.11, 0.08, 'sine', 0.025, { to: f * 1.25 }); }
        else if (district === 1) { for (let i = 0; i < 6; i++) tone(4300, t + i * 0.05, 0.03, 'sine', 0.012); }
        else { if (Math.random() < 0.5) tone(170, t, 0.22, 'square', 0.02, { to: 120, lp: 600 }); else tone(mtof(degToMidi(Math.floor(Math.random() * 5)) + 24), t, 1.4, 'sine', 0.02); }
      }
    },
    setDistrict(d) { d = Math.max(0, Math.min(KEYS.length - 1, Math.min(A.bpm.length - 1, d | 0))); if (d === (nextD >= 0 ? nextD : district)) return; if (!ctx) { district = d; return; } nextD = d; },
    setMute(m) { mute = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : A.master, ctx.currentTime, 0.05); },
    setMusic(m) { music = m; },
    get ready() { return !!ctx; },
    destroy() { clearInterval(timer); if (ctx) { try { ctx.close(); } catch (e) { /* closing */ } ctx = null; } },
  };
}
