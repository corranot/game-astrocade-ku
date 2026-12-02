// PROTOTYPE - NOT FOR PRODUCTION
// Browser regression checks for bugs found by the fresh-eyes hunt (run with a returning-player save):
// MODE=plain node tools/touch-audit/audit.js prototypes/dish-stack-frenzy prototypes/dish-stack-frenzy/tests/regress-steps.js <out> en \
//   '{"v":1,"ftueDone":true,"shiftsCleared":1,"upgrades":{"steady":1,"trips":4,"fever":1,"polish":1,"magnet":1}}'
module.exports = async function steps(A) {
  const g = (f, a) => A.probe(f, a);
  await A.until(() => window.__game && window.__started, null, 30000);
  await A.wait(1500);

  // returning player: the first load is a normal load with the saved Extra Trips level, no tutorial
  const r = await g(() => { const G = window.__game; return { trips: G.shift.trips, start: G.mods.startTrips, ftue: G.ftue, first: G.shift.slots.slice(0, 12).map((d) => (d ? d.type[0] : '-')).join('') }; });
  A.check(r.trips === r.start && r.start > 5, 'returning player starts with the saved trips (' + r.trips + '/' + r.start + ')');
  A.check(r.ftue === 0, 'no tutorial for a returning player');
  await A.shot('returning');

  // the Golden Rinse 2x ends with its timer
  await g(() => { const G = window.__game; G.s.vault.unlockedAt = 1; G.s.vault.lastClaimDate = ''; G.modalAct('claim'); G.closeModal(); G.s.vault.frenzyLeft = 0.2; });
  A.check(await g(() => window.__game.mods.coinMul >= 2), 'the vault claim turns on 2x coins');
  await A.wait(1200);
  A.check(await g(() => window.__game.s.vault.frenzyLeft === 0 && window.__game.mods.coinMul < 2), 'the 2x coins end when the Golden Rinse timer runs out');

  // Fever look and music end when a new load replaces a fevered one
  await g(() => { const G = window.__game; G.shift.fever.charge = 1; G.fever(); });
  A.check(await g(() => document.getElementById('app').classList.contains('dsf-fever')), 'Fever turns on its look');
  await g(() => { window.__game.newShift(false); });
  await A.wait(300);
  A.check(await g(() => !document.getElementById('app').classList.contains('dsf-fever') && !window.__game.audio.fever), 'a new load ends the Fever look and music');

  // the vault unlocks from lifetime clears, not clears in this session
  await g(() => { const G = window.__game; G.s.vault.unlockedAt = 0; G.s.shiftsCleared = 1; G.sessionClears = 0; G.afterEnd('clear'); });
  A.check(await g(() => window.__game.s.vault.unlockedAt > 0), 'the vault unlocks on the 2nd lifetime clear');
  await A.wait(1500);
  await A.shot('after');
};
