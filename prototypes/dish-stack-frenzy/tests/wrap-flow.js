// ui-lint FLOW: opens the session-end wrap card with the record line, the next-kitchen bar and tomorrow's gift.
// FLOW=prototypes/dish-stack-frenzy/tests/wrap-flow.js node tools/ui-lint.js prototypes/dish-stack-frenzy/
module.exports = async (A) => {
  await A.wait(6000);
  await A.probe(() => {
    const g = window.__game; g.endFtue(true, false);
    const s = g.s, d = new Date(); s.bestStack = 9; s.coins = 260;
    s.vault.unlockedAt = 1; s.vault.streak = 2; s.vault.lastClaimAt = Date.now();
    s.vault.lastClaimDate = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    g.shift.bestN = 7; g.chefLine = 'Lovely work, chef! Those plates are sparkling clean.'; g.wrapOpen = true; g.wrapT = 999; g.wrapFresh = true; g.renderWrap();
  });
  await A.wait(1500); await A.check('wrap');
};
