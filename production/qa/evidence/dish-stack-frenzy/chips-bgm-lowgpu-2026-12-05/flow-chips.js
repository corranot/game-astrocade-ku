// PROTOTYPE - NOT FOR PRODUCTION
// ui-lint FLOW: the stack chips (#chip-n value, #chip-w wobble) on screen with 1, 3 and 6 dishes, during the tutorial,
// and with the Upper Tray open in a kitchen that has one. Saves a shot of each check next to this file (shots/).
const path = require('path'), fs = require('fs');
const out = path.join(__dirname, 'shots'); fs.mkdirSync(out, { recursive: true });
const stackN = (A, n) => A.probe((n) => { const G = window.__game, sh = G.shift; for (let k = sh.stack.length; k < n; k++) { const t = sh.stack.length ? sh.stackType : null; const i = sh.slots.findIndex((d, j) => d && (!t || d.type === t) && (j < 12 || sh.trayOpen)); if (i < 0) break; G.tapDish(i); } return sh.stack.length; }, n);
module.exports = async (A) => {
  const tag = `${A.lang}-${A.size[1]}`, shot = (n) => A.page.screenshot({ path: path.join(out, `${tag}-${n}.jpg`), type: 'jpeg', quality: 70 });
  const snap = async (n) => { await A.wait(700); await A.check(n); if (['en', 'ar', 'hi', 'fr'].includes(A.lang)) await shot(n); };
  await A.wait(800);
  await stackN(A, 1); await snap('ftue-1');
  await A.probe(() => { const G = window.__game; G.endFtue(false); G.dropAll(); }); await A.wait(800);
  await stackN(A, 3); await snap('stack-3');
  await stackN(A, 6); await snap('stack-6');
  await A.probe(() => { window.__game.dropAll(); }); await A.wait(600);
  const up = await A.probe(() => { const G = window.__game; G.s.kitchensUnlocked.push(2); G.switchKitchen(2, false); return G.kitchen.k.upper ? 2 : 0; });
  await A.wait(1200);
  if (up) { await A.probe(() => { const G = window.__game; G.setTray(true); }); await A.wait(900); await stackN(A, 4); await snap('tray-open-4'); }
};
