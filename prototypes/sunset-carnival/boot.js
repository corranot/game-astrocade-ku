// PROTOTYPE - NOT FOR PRODUCTION
// Boot module, imported first by game.js so it runs before any button exists.
// Lost-lift tap shim: a touch on a button whose lift never arrives (the Android app can lose it) still presses the
// button. On a touch pointerdown over a button the shim waits for that finger's pointerup; if none comes within 450 ms,
// or the next pointerdown comes first, the button gets el.click(). A click on that button after that (the late real
// one, or another shim's) is dropped until a new press starts, so the button never fires twice. Installed once, first.
(function () {
  if (typeof window === 'undefined' || !window.addEventListener || window.__lostLiftTap) return; window.__lostLiftTap = 1;
  const addEventListener = window.addEventListener.bind(window);
  const SEL = 'button,[role=button],a[href],input[type=button],input[type=submit],summary';
  let wait = null, block = null, firing = false, timer = 0;
  const fire = () => {
    clearTimeout(timer); const w = wait; wait = null;
    if (!w || !w.el.isConnected || w.el.disabled) return;
    firing = true; try { w.el.click(); } finally { firing = false; }
    block = { el: w.el, until: performance.now() + 10000 };
  };
  addEventListener('pointerdown', (e) => {
    if (wait) fire();
    block = null;
    if (e.pointerType !== 'touch') return;
    const el = e.target && e.target.closest && e.target.closest(SEL); if (!el || el.closest('[data-hold]')) return; // a hold control (the action button) acts on the press itself, never a synthetic click
    wait = { el, id: e.pointerId, x: e.clientX, y: e.clientY }; timer = setTimeout(fire, 450);
  }, true);
  const lift = (e) => { if (wait && e.pointerId === wait.id) { clearTimeout(timer); wait = null; } };
  addEventListener('pointerup', lift, true); addEventListener('pointercancel', lift, true);
  addEventListener('pointermove', (e) => { if (wait && e.pointerId === wait.id && Math.hypot(e.clientX - wait.x, e.clientY - wait.y) > 24) { clearTimeout(timer); wait = null; } }, true);
  addEventListener('click', (e) => {
    if (firing || !block || performance.now() > block.until || !block.el.contains(e.target)) return;
    e.stopImmediatePropagation(); e.preventDefault();
  }, true);
})();
