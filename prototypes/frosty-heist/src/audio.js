// Web Audio wrapper: decodes assets from the asset map once, plays one-shots and the music loop.
const SOUND_IDS = ['music', 'sfx_step', 'sfx_pop', 'sfx_score', 'sfx_snowball', 'sfx_alert', 'sfx_buy', 'sfx_dash', 'sfx_whistle', 'sfx_blizzard', 'sfx_bonk'];

export function createAudio(lib) {
  let ctx = null;
  const buffers = {};
  let musicSrc = null;
  let master = null;
  let loading = null;
  const chimeVoices = [];
  let chimeIndex = 0;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      // Prewarm all chime voices once; score notes only schedule AudioParams during play.
      for (let i = 0; i < 12; i++) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine'; gain.gain.value = 0;
        osc.connect(gain); gain.connect(master); osc.start();
        chimeVoices.push({ osc, gain });
      }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function load() {
    if (loading) return loading;
    if (!ensure()) return Promise.resolve();
    loading = Promise.all(SOUND_IDS.map(async (id) => {
      try {
        const a = lib.getAsset(id);
        if (!a) return;
        const res = await fetch(a.url);
        const ab = await res.arrayBuffer();
        buffers[id] = await new Promise((ok, bad) => ctx.decodeAudioData(ab, ok, bad));
      } catch (e) { /* missing sound is fine */ }
    }));
    return loading;
  }

  function play(id, { volume = 1, rate = 1 } = {}) {
    if (!ctx || !buffers[id]) return;
    const src = ctx.createBufferSource();
    src.buffer = buffers[id];
    src.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = volume;
    src.connect(g); g.connect(master);
    src.start();
  }

  async function startMusic() {
    ensure();
    await load();
    if (musicSrc || !buffers.music) return;
    musicSrc = ctx.createBufferSource();
    musicSrc.buffer = buffers.music; musicSrc.loop = true;
    const g = ctx.createGain(); g.gain.value = 0.45;
    musicSrc.connect(g); g.connect(master);
    musicSrc.start();
  }

  function stopMusic() {
    if (musicSrc) { try { musicSrc.stop(); } catch (e) {} musicSrc = null; }
  }

  // Short ascending coin chime notes; coin flight order is note order, combo nudges the octave up.
  function coinChime(index = 0, combo = 1) {
    const c = ensure();
    if (!c) return;
    const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1396.91, 1567.98, 1760, 1975.53];
    const freq = notes[Math.min(notes.length - 1, Math.max(0, index | 0))] * Math.pow(2, Math.min(0.35, Math.max(0, combo - 1) * 0.035));
    const now = c.currentTime;
    const voice = chimeVoices[chimeIndex++ % chimeVoices.length];
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setValueAtTime(0.0001, now);
    voice.gain.gain.exponentialRampToValueAtTime(0.14, now + 0.012);
    voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    voice.osc.frequency.setValueAtTime(freq, now);
  }

  return { unlock: () => { ensure(); load(); }, play, startMusic, stopMusic, coinChime };
}
