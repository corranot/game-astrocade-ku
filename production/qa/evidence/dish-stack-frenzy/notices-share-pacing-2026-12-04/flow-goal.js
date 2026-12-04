module.exports = async (A) => {
  await A.wait(800);
  await A.probe(() => { const G = window.__game; G.endFtue(true); G.s.ftueDone = true; G.s.shiftsCleared = 1; G.shiftNo = 6; G.pickLoadGoal(); G.lgoal = { kind: 'trips', n: 2, c: 80, got: 0, done: false }; });
  await A.wait(2600); await A.check('goal-trips');
  await A.probe(() => { const G = window.__game; G.lgoal = { kind: 'stack', t: 'bowl', n: 5, c: 80, got: 0, done: false }; G.toast(G.goalLine(), 'cool'); });
  await A.wait(800); await A.check('goal-stack');
  await A.probe(() => { const G = window.__game; G.closeModal && G.modal && G.closeModal(); G.shareAsk = { moment: 'best', n: 9 }; G.openModal('share'); });
  await A.wait(900); await A.check('share-sheet');
};
