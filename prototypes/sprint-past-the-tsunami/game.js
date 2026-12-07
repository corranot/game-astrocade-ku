// Sprint Past the Tsunami — entry module.
// The 3D game itself lives inline in index.html (it predates the workspace layout); this module
// publishes the pure game-feel logic (combo, near-miss, surge, power-ups, daily missions) on
// window.SPT_LOGIC, which the inline game waits for during boot.
import * as L from './logic.js';

window.SPT_LOGIC = L;

function run(mode) {
  // the inline game in index.html defines the real host entry (window.run); keep it if present
  if (window.__sptRun) return window.__sptRun(mode);
}
if (!window.run) window.run = run;
