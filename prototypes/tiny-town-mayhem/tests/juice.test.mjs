import assert from 'node:assert/strict';
import {
  hapticFor,
  createHapticGate,
  landingHaptic,
  engineLevel,
  createWarp,
  warpTrigger,
  warpStep,
  chainMilestone,
  milestoneBeat,
  HAPTIC_RANGE,
  coalesceScorePop,
} from '../juice.js';

// haptics: mapped sounds vibrate, silent ones never do, far ones never do, throttle holds
{
  const g = createHapticGate();
  assert.equal(hapticFor('step', 1, null, 0, g), null);
  const e = hapticFor('thunk', 1, null, 1, g);
  assert.ok(e.intensity > 0.9 && e.sharpness < 0.5);
  assert.equal(hapticFor('thunk', 1, null, 1.01, g), null, 'throttled');
  assert.equal(hapticFor('pop', 1, HAPTIC_RANGE + 1, 2, g), null, 'out of range');
  const near = hapticFor('boing', 0.8, 1, 3, createHapticGate());
  const far = hapticFor('boing', 0.8, 12, 3, createHapticGate());
  assert.ok(near.intensity > far.intensity);
  assert.equal(hapticFor('jingle', 0.9, null, 5, g), 'success');
}

// landing + engine
assert.equal(landingHaptic(1, false), null);
assert.ok(landingHaptic(6, false).intensity > landingHaptic(3, false).intensity);
assert.ok(landingHaptic(0, true));
assert.equal(engineLevel(0.1, 8), null);
assert.ok(engineLevel(8, 8).intensity > engineLevel(2, 8).intensity);
assert.ok(engineLevel(-4, 8)); // reverse rumbles too

// warp: idle = 1, dips to low, returns to exactly 1, never above 1 or below low
{
  const w = createWarp();
  assert.equal(warpStep(w, 0.016), 1);
  warpTrigger(w, 0.3, 0.5);
  let min = 1,
    t = 0,
    last = 0;
  while (t < 0.6) {
    last = warpStep(w, 0.01);
    assert.ok(last >= 0.3 - 1e-9 && last <= 1);
    min = Math.min(min, last);
    t += 0.01;
  }
  assert.equal(min, 0.3);
  assert.equal(last, 1);
  // a weaker trigger mid-beat does not weaken a stronger one
  warpTrigger(w, 0.3, 0.5);
  warpStep(w, 0.05);
  warpTrigger(w, 0.8, 0.1);
  assert.equal(warpStep(w, 0.01), 0.3);
}

// chain milestones
assert.equal(chainMilestone(2), 0);
assert.equal(chainMilestone(3), 1);
assert.equal(chainMilestone(9), 3);
assert.equal(milestoneBeat(0), null);
assert.ok(milestoneBeat(4).low < milestoneBeat(1).low);
assert.ok(Array.isArray(milestoneBeat(3).haptic));

// Nearby score labels coalesce while preserving the reward sum and the stronger visual tier.
assert.deepEqual(coalesceScorePop('+50', '+25', true, false), { text: '+75', big: true });
assert.deepEqual(coalesceScorePop('+5', '+10', false, false), { text: '+15', big: false });
assert.equal(coalesceScorePop('×1.5', '+5', false, false), null, 'ordinary pop does not replace a non-score label');
assert.deepEqual(coalesceScorePop('Sticker!', '+100', false, true), { text: '+100', big: true });

console.log('juice tests passed');
