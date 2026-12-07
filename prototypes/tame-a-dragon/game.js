// Tame a Dragon: Sky Riders — code entry.
// Fly a dragon across 6 sky islands, hold TAME behind wild dragons to bond with them
// (let go when the button flashes RED), collect 30 species and evolve them to Mythic.
//
// The 3D game itself (Three.js + Rapier) lives in the large inline module in index.html,
// which defines run(mode). This entry loads first and publishes the pure, unit-tested
// logic (src/logic.js) plus the platform glue (settings panel, haptics) on window.TAD
// for the inline game to use.
import * as logic from './src/logic.js';
import * as economy from './src/economy.js';
import * as collection from './src/collection.js';
import * as progress from './src/progress.js';
import * as save from './src/save.js';

const cfg = () => window.gameConfig || (window.gameConfig = {});
const settings = () => logic.readSettings(cfg());

/** Registers the creator's Game Settings panel (works in Play and Edit). */
function registerSettings() {
  const l = window.lib;
  if (!l || !l.showGameParameters) return;
  const c = cfg();
  c.settings = Object.assign({}, logic.DEFAULTS, c.settings || {});
  try {
    l.showGameParameters({
      name: 'Dragon Settings',
      params: {
        'Tame difficulty': {
          key: 'settings.difficulty',
          type: 'dropdown',
          options: [
            { label: 'Easy', value: 'easy' },
            { label: 'Normal', value: 'normal' },
            { label: 'Hard', value: 'hard' },
          ],
        },
        'Adaptive difficulty': { key: 'settings.adaptive', type: 'checkbox' },
        'Flight speed': { key: 'settings.flightSpeed', type: 'slider', min: 0.6, max: 1.6, step: 0.05 },
        'Gem reward boost': { key: 'settings.gemBoost', type: 'slider', min: 1, max: 5, step: 0.5 },
        Vibration: { key: 'settings.vibration', type: 'checkbox' },
      },
    });
  } catch (e) {}
}

const lastHaptic = {};
let rumbleOn = false,
  rumbleAt = 0;
const hapt = () => {
  const l = window.lib;
  return l && l.haptics ? l.haptics : null;
};

/** Vibrates for a game sound event (called from sfx). */
function hapticSfx(name) {
  const h = hapt();
  if (!h) return;
  const fx = logic.hapticFor(name, performance.now(), lastHaptic, settings().vibration);
  if (fx) {
    try {
      h.play(fx);
    } catch (e) {}
  }
}

/** Held-TAME rumble: call each frame with active/bond/red; only talks to lib on change or every ~3 s. */
let lastLvl = '';
function tameRumble(active, bond, red) {
  const h = hapt();
  if (!h) return;
  try {
    if (!active || !settings().vibration) {
      if (rumbleOn) h.stop();
      rumbleOn = false;
      lastLvl = '';
      return;
    }
    const lv = logic.tameRumble(bond, red);
    const key = lv.intensity.toFixed(1) + (red ? 'r' : '');
    const now = performance.now();
    if (!rumbleOn || key !== lastLvl || now - rumbleAt > 3000) {
      h.start(lv);
      rumbleOn = true;
      lastLvl = key;
      rumbleAt = now;
    }
  } catch (e) {}
}

window.TAD = { logic, economy, collection, progress, save, settings, registerSettings, hapticSfx, tameRumble };
