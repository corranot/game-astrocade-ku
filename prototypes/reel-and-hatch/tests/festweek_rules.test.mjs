import assert from 'node:assert/strict';
import { FW_GOALS, fwDone, fwFor, fwFresh, fwHave, fwMerge, fwPlayDay, fwReady, fwReadyCount } from '../js/festweek_rules.js';

assert.deepEqual(fwFor(undefined, 4), fwFresh(4), 'old saves start an empty checklist');
assert.deepEqual(fwFor({ wk: 3, l: 2, h: 1, d: 7, got: 1 }, 4), fwFresh(4), 'a new festival week starts over');
const fw = fwFor({ wk: 4, l: 2, h: 0, d: 0, got: 0 }, 4);
assert.equal(fwReady(fw, 0), false, 'two of three Lantern creatures is not done');
fw.l = 3; assert.equal(fwReady(fw, 0), true, 'three Lantern creatures can be claimed');
fwPlayDay(fw, 0); fwPlayDay(fw, 0); fwPlayDay(fw, 2);
assert.equal(fwHave(fw, 2), 2, 'the same day twice counts once');
fwPlayDay(fw, 6); assert.equal(fwReady(fw, 2), true, 'three different days unlock the last reward');
fwPlayDay(fw, 9); assert.equal(fw.d, 0b1000101, 'days outside the week are ignored');
fw.got |= 1; assert.equal(fwDone(fw, 0), true, 'a claimed reward is done');
assert.equal(fwReady(fw, 0), false, 'a claimed reward is not claimable again');
assert.equal(fwReadyCount(fw), 1, 'one reward is waiting');
assert.equal(fwHave(fw, 0), FW_GOALS[0].need, 'progress never shows past the goal');
assert.deepEqual(fwMerge({ wk: 4, l: 1, h: 1, d: 1, got: 2 }, { wk: 4, l: 3, h: 0, d: 4, got: 1 }, 4),
  { wk: 4, l: 3, h: 1, d: 5, got: 3 }, 'two sessions in one week keep the best of both');
assert.deepEqual(fwFor({ wk: 4, l: -3, h: 1e9, d: 999, got: 99 }, 4), { wk: 4, l: 0, h: 999, d: 127, got: 7 }, 'junk is clamped');
console.log('festival week checklist rules ok');
