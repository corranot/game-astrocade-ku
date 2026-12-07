// Tiny Town Mayhem — module entry.
// The 3D sandbox itself stays inline in index.html; tested pure systems are exposed for it
// through window globals after the bundler loads these small ES modules.
import * as JUICE from './juice.js';
import * as CHAIN_LOGIC from './chain-logic.js';
import * as DAILY_LOGIC from './daily-logic.js';

// A finger the browser still holds (its lift was lost) makes every later touch non-primary, and non-primary touches
// get no click: replay the click when such a touch starts and ends on the same button.
{
  const T = {};
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || e.isPrimary || !e.target || !e.target.closest) return;
    const b = e.target.closest('button,[role=button]'); if (b) T[e.pointerId] = { b, x: e.clientX, y: e.clientY };
  }, true);
  addEventListener('pointerup', (e) => {
    const t = T[e.pointerId]; if (!t) return; delete T[e.pointerId];
    if (Math.abs(e.clientX - t.x) + Math.abs(e.clientY - t.y) > 24 || !t.b.isConnected || t.b.disabled) return;
    const at = document.elementFromPoint(e.clientX, e.clientY); if (!at || !t.b.contains(at)) return;
    t.b.__replayAt = performance.now(); t.b.click();
  }, true);
  addEventListener('pointercancel', (e) => { delete T[e.pointerId]; }, true);
  // if the browser does send its own click as well, keep only one
  addEventListener('click', (e) => {
    const b = e.isTrusted && e.target && e.target.closest && e.target.closest('button,[role=button]');
    if (b && b.__replayAt && performance.now() - b.__replayAt < 600) { e.stopImmediatePropagation(); e.preventDefault(); b.__replayAt = 0; }
  }, true);
}

window.TTM_JUICE = JUICE;
window.TTM_CHAIN_LOGIC = CHAIN_LOGIC;
window.TTM_DAILY_LOGIC = DAILY_LOGIC;

// The inline game installs window.__ttmRun once it is ready; until then calls queue up.
function run(mode) {
  if (window.__ttmRun) return window.__ttmRun(mode);
  return new Promise((res) => (window.__runQ = window.__runQ || []).push([mode, res]));
}

window.run = run;
