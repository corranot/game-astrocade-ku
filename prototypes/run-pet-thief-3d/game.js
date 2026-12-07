// RUN! Pet Thief 3D — steal rare pet statues from temple ruins, outrun the Stone Golem, and grow a coin-earning base.
// The core game (Three.js renderer, world, golem AI, UI, 8 languages) lives inline in index.html; it loads after this
// module, reads window.__ECON / __PROG / __MOOD / __COS (pure logic) and window.__ENH (settings panel, haptics, danger FX, edit-mode studio),
// registers itself as window.__coreRun and drains window.__astroRunQueue. Its run() also calls ENH.init(mode).
import { createEnhancements } from './src/enhance.js';
import * as ECON from './src/economy.js';
import * as PROG from './src/progress.js';
import * as MOOD from './src/golemMood.js';
import * as COS from './src/cosmetics.js';

window.__ECON = ECON;
window.__PROG = PROG;
window.__MOOD = MOOD;
window.__COS = COS;
window.__ENH = createEnhancements();

// calls that arrive before the inline core has loaded are queued for it
function run(mode) {
  if (window.__coreRun) window.__coreRun(mode);
  else (window.__astroRunQueue = window.__astroRunQueue || []).push(mode);
}

window.run = run;
