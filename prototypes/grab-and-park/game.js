// Grab and Park — 3D car-collector/idle tycoon. The compiled core in index.html is deliberately untouched.
// Existing core game state/events are read by the outer polish/share/missions layers only.
import { installPolish } from './polish.js';
import { installShareCard } from './share_card.js';
import { installMissions } from './missions.js';
import { installOnboarding } from './onboarding.js';

// Buttons answer a touch the browser marks non-primary (another finger, or one whose lift was lost, still down),
// which fires no click: a short tap on a button clicks it on lift.
if (!window.__tapShim) {
  window.__tapShim = new Map();
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || e.isPrimary) return; const b = e.target.closest && e.target.closest('button'); if (b) window.__tapShim.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); }, true);
  addEventListener('pointerup', (e) => { const q = window.__tapShim.get(e.pointerId); if (!q) return; window.__tapShim.delete(e.pointerId); if (q.b.isConnected && !q.b.disabled && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 24) q.b.click(); }, true);
  addEventListener('pointercancel', (e) => window.__tapShim.delete(e.pointerId), true);
}
const bootRun = window.run;
function install() {
  installPolish();
  installShareCard();
  installMissions();
  installOnboarding();
}
function run(mode) {
  install();
  return typeof bootRun === 'function' ? bootRun(mode) : undefined;
}
install();
window.run = run;
