// Astrocade entry point: queue host run calls, then load the ES-module game runtime after Three helpers are ready.
window.__runQ = window.__runQ || [];
function run(mode) {
  return new Promise((resolve, reject) => {
    window.__runQ.push([mode, resolve]);
    window.__gameRuntimeReady?.catch(reject);
  });
}
window.__gameRuntimeReady = new Promise((resolve, reject) => {
  const started = performance.now();
  const waitForHelpers = () => {
    if (window.__ADD && window.__THREE) return resolve();
    if (performance.now() - started > 12000) return reject(new Error('Three helpers did not become ready'));
    setTimeout(waitForHelpers, 12);
  };
  waitForHelpers();
})
  .then(() => import('./src/pro-logic.js'))
  .then((module) => {
    window.__PRO_LOGIC = module.PRO_LOGIC;
    return import('./src/game-runtime.js');
  })
  .catch((error) => {
    window.__gameRuntimeError = String(error && (error.stack || error));
    try {
      window.lib?.log?.('game runtime failed: ' + window.__gameRuntimeError);
    } catch (_) {}
    throw error;
  });
window.__gameRuntimeReady.catch(() => {});
// Buttons answer a touch the browser marks non-primary (another finger, or one whose lift was lost, still down),
// which fires no click: a short tap on a button clicks it on lift.
if (!window.__tapShim) {
  window.__tapShim = new Map();
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || e.isPrimary) return; const b = e.target.closest && e.target.closest('button'); if (b) window.__tapShim.set(e.pointerId, { b, x: e.clientX, y: e.clientY }); }, true);
  addEventListener('pointerup', (e) => { const q = window.__tapShim.get(e.pointerId); if (!q) return; window.__tapShim.delete(e.pointerId); if (q.b.isConnected && !q.b.disabled && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 24) q.b.click(); }, true);
  addEventListener('pointercancel', (e) => window.__tapShim.delete(e.pointerId), true);
}
window.run = run;
