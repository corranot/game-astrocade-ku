import assert from 'node:assert/strict';
import { canShowUnlockCard, firstHatchBusy, hotbarSlotForKind, rollDueStep, shouldUnlockTraining } from '../js/tutorial_rules.js';

const STEPS = { BRIDGE: 0, CAST: 1, HOME: 2, HATCH: 3, PLACE: 4, UPGRADE: 5, SPEED: 6, DONE: 7 };
assert.equal(firstHatchBusy(STEPS.HATCH, STEPS), true, 'no unlock card while the first egg hatches');
assert.equal(firstHatchBusy(STEPS.PLACE, STEPS), true, 'no unlock card while the first pet is placed');
for (const t of [STEPS.BRIDGE, STEPS.CAST, STEPS.HOME, STEPS.UPGRADE, STEPS.SPEED, STEPS.DONE]) assert.equal(firstHatchBusy(t, STEPS), false, `cards may show at step ${t}`);
assert.equal(rollDueStep(STEPS), STEPS.DONE, 'the free Aura Roll waits for the tutorial finish');

const ready = {
  queued: 1,
  cutActive: false,
  thumbBusy: false,
  criticalAction: false,
  panelOpen: false,
  now: 20,
  lastCutAt: 10,
  gap: 6,
};

assert.equal(canShowUnlockCard(ready), true);
for (const blocked of ['cutActive', 'thumbBusy', 'criticalAction', 'panelOpen']) {
  assert.equal(canShowUnlockCard({ ...ready, [blocked]: true }), false, `${blocked} blocks cards`);
}
assert.equal(canShowUnlockCard({ ...ready, queued: 0 }), false);
assert.equal(canShowUnlockCard({ ...ready, now: 15 }), false, 'respects the cutscene gap');
assert.equal(canShowUnlockCard({ ...ready, lastCutAt: undefined }), true, 'first card is eligible immediately');

const hand = [{ kind: 'egg' }, { kind: 'cr' }];
assert.equal(hotbarSlotForKind(hand, 0, 'egg'), 1, 'points to the egg hotbar slot when another item is selected');
assert.equal(hotbarSlotForKind(hand, 1, 'egg'), 0, 'does not point away from an already-selected egg');
assert.equal(hotbarSlotForKind(hand, 1, 'cr'), 2, 'finds the matching pet slot');
assert.equal(hotbarSlotForKind(hand, 0, 'rod'), 0, 'returns no slot for an absent item kind');

assert.equal(shouldUnlockTraining({ firstRodBought: true }), true, 'the first rod opens the free treadmill route');
assert.equal(shouldUnlockTraining({ gateReached: true }), true, 'reaching a speed gate still opens training');
assert.equal(shouldUnlockTraining({ missionsUnlocked: true, completedMissions: 3 }), true, 'the legacy mission progression still opens training');
assert.equal(shouldUnlockTraining({ missionsUnlocked: true, completedMissions: 2 }), false, 'missions alone do not unlock too early');

console.log('tutorial card and hotbar guidance ok');
