// Shell layer added on top of the inline game (index.html): creator settings panel, lib.haptics feedback,
// and the danger vignette + heartbeat while the Golem closes in. The inline game talks to it via window.__ENH.
import {
  readTuning,
  dangerLevel,
  createHeartbeat,
  hapticForSfx,
  hapticForFeel,
  golemCapFrac,
} from './tuning.js';
import { buildStudio, applyTexts } from './studio.js';

export function createEnhancements() {
  let tune = readTuning(window.gameConfig);
  let mode = 'play';
  let vig = null;
  let lastTick = 0;
  let level = 0;
  let pulse = 0;
  const beat = createHeartbeat();
  let panelShown = false;
  let studioOk = false;
  let preview = 0;

  function vibrate(effect) {
    if (!effect || !tune.haptics || mode !== 'play') return;
    try {
      lib.haptics.play(effect);
    } catch (e) {}
  }

  function ensureVignette() {
    if (vig) return vig;
    const stage = document.getElementById('stage');
    if (!stage) return null;
    vig = document.createElement('div');
    vig.id = 'dangerVig';
    vig.style.cssText =
      'position:absolute;inset:0;pointer-events:none;z-index:3;opacity:0;will-change:opacity;' +
      'background:radial-gradient(ellipse at 50% 55%,rgba(255,40,20,0) 52%,rgba(220,20,10,.38) 80%,rgba(150,0,0,.72) 100%)';
    const cv = stage.querySelector('canvas');
    if (cv && cv.parentNode === stage) cv.after(vig);
    else stage.prepend(vig);
    return vig;
  }

  return {
    init(m) {
      mode = m === 'edit' ? 'edit' : 'play';
      if (panelShown) return;
      panelShown = true;
      try {
        lib.showGameParameters({
          name: 'Pengaturan Game',
          params: {
            'Kecepatan Golem': { key: 'tuning.golemSpeed', type: 'slider', min: 0.6, max: 1.4, step: 0.05 },
            'Kecepatan Pencuri': { key: 'tuning.heroSpeed', type: 'slider', min: 0.8, max: 1.3, step: 0.05 },
            'Bonus Koin (x)': { key: 'tuning.coinBoost', type: 'slider', min: 1, max: 5, step: 0.5 },
            'Koin Awal Pemain Baru': { key: 'tuning.startCoins', type: 'slider', min: 0, max: 5000, step: 100 },
            'Judul (baris 1)': { key: 'texts.title', type: 'string' },
            'Judul (baris 2)': { key: 'texts.subtitle', type: 'string' },
            'Efek Bahaya (layar merah + detak jantung)': { key: 'tuning.dangerFx', type: 'checkbox' },
            'Getaran HP': { key: 'tuning.haptics', type: 'checkbox' },
          },
        });
      } catch (e) {}
    },
    /** current clamped tuning (refreshed every frame so settings-panel changes apply live) */
    tune: () => tune,
    golemCap: () => golemCapFrac(tune.golemSpeed),
    sfx(name, soundOn) {
      if (!soundOn) return;
      const h = hapticForSfx(name);
      if (!h) return;
      if (name === 'coin') {
        const now = performance.now();
        if (now - lastTick < 60) return;
        lastTick = now;
      }
      vibrate(h);
    },
    feel(kind, soundOn) {
      if (soundOn) vibrate(hapticForFeel(kind));
    },
    /** calm = the player's reduce-shake setting; dist = Golem distance while chasing the carrying hero, Infinity otherwise */
    frame(dt, dist, soundOn, calm) {
      tune = readTuning(window.gameConfig);
      applyTexts();
      if (mode === 'edit' && !studioOk) studioOk = buildStudio(() => (preview = 2.2));
      preview = Math.max(0, preview - dt);
      const target = preview > 0 ? Math.min(1, preview) : tune.dangerFx && mode === 'play' ? dangerLevel(dist) : 0;
      level += (target - level) * Math.min(1, dt * 8);
      if (beat.tick(dt, target)) {
        pulse = 1;
        if (soundOn) vibrate({ intensity: 0.25 + 0.45 * target, sharpness: 0.15 });
      }
      pulse = Math.max(0, pulse - dt * 3.2);
      const v = ensureVignette();
      if (v) {
        const o = level < 0.01 ? 0 : calm ? level * 0.55 : Math.min(1, level * (0.75 + 0.25 * pulse)); // calm: no pulsing
        const s = o.toFixed(3);
        if (v.style.opacity !== s) v.style.opacity = s;
      }
    },
  };
}
