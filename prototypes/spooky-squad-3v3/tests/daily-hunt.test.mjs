import assert from 'node:assert/strict';
import { pureSource } from './_pure.mjs';

const { wantedMonster, normalizeHunt, recordHuntKO } = new Function(
  pureSource('dailyHunt') + '\nreturn { wantedMonster, normalizeHunt, recordHuntKO };'
)();
const total = 5, goal = 5, reward = 50;

// Legacy saves receive a deterministic zero-progress hunt without touching any older fields.
const oldSave = { cash: 123, wins: 7, hunt: undefined };
const start = normalizeHunt(oldSave.hunt, 20_000, total, goal);
assert.deepEqual(start, { d: 20_000, h: wantedMonster(20_000, total), k: 0, c: 0 });
assert.equal(oldSave.cash, 123);
assert.equal(oldSave.wins, 7);
assert.equal(wantedMonster(20_000, total), wantedMonster(20_000, total), 'same day is stable');
assert.notEqual(wantedMonster(20_000, total), wantedMonster(20_001, total), 'target rotates daily');

// Off-target KOs do nothing; five matching KOs pay exactly once.
let hunt = start;
const offTarget = (hunt.h + 1) % total;
let step = recordHuntKO(hunt, hunt.d, offTarget, total, goal, reward);
assert.equal(step.advanced, false);
assert.equal(step.state.k, 0);
for (let i = 1; i <= goal; i++) {
  step = recordHuntKO(hunt, hunt.d, hunt.h, total, goal, reward);
  hunt = step.state;
  assert.equal(hunt.k, i);
  assert.equal(step.reward, i === goal ? reward : 0);
}
assert.equal(hunt.c, 1);
step = recordHuntKO(hunt, hunt.d, hunt.h, total, goal, reward);
assert.equal(step.advanced, false);
assert.equal(step.reward, 0, 'claimed reward cannot be paid twice');

// A new day discards only the new feature's progress and starts the newly selected target.
step = recordHuntKO(hunt, hunt.d + 1, hunt.h, total, goal, reward);
assert.deepEqual(step.state, { d: hunt.d + 1, h: wantedMonster(hunt.d + 1, total), k: 0, c: 0 });
assert.equal(step.reward, 0);
assert.deepEqual(normalizeHunt({ d: hunt.d, h: hunt.h, k: 2, c: 1 }, hunt.d, total, goal),
  { d: hunt.d, h: hunt.h, k: goal, c: 1 }, 'claimed state is safely repaired');
console.log('daily hunt tests passed');
