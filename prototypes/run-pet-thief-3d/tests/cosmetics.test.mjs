import assert from 'node:assert/strict';
import { TRAILS, trailAction, hasTrail, trailById, consumeHeadStart } from '../src/cosmetics.js';
assert.equal(TRAILS.length, 2);
assert.equal(trailById(99), null);
const broke = trailAction({ coins: 1199 }, 1);
assert.equal(broke.changed, false);
assert.equal(broke.coins, 1199);
const bought = trailAction({ coins: 2000, unlocks: 0, active: 0 }, 1);
assert.equal(bought.coins, 800);
assert.ok(hasTrail(bought.unlocks, 1));
assert.equal(bought.active, 1);
const switched = trailAction({ ...bought, coins: 1 }, 1);
assert.equal(switched.coins, 1); // no duplicate purchase
assert.equal(switched.active, 1);
const aurora = trailAction({ coins: 5000, unlocks: bought.unlocks, active: 1 }, 2);
assert.equal(aurora.coins, 500);
assert.ok(hasTrail(aurora.unlocks, 2));
assert.equal(aurora.active, 2);
assert.equal(trailAction(aurora, 7).changed, false);
console.log('cosmetics tests ok');

assert.deepEqual(consumeHeadStart(2, 1), { charges: 1, delay: 2.5 });
assert.deepEqual(consumeHeadStart(2, 0), { charges: 2, delay: 0 });
assert.deepEqual(consumeHeadStart(0, 4), { charges: 0, delay: 0 });

import { DECORS, decorAction } from '../src/cosmetics.js';
assert.equal(DECORS.length, 3);
assert.equal(decorAction({ coins: 3499, owned: 0 }, 1).changed, false);
const decor1 = decorAction({ coins: 5000, owned: 4 }, 1);
assert.deepEqual(decor1, { coins: 1500, owned: 5, changed: true }); // preserve Everglow/other bit
assert.equal(decorAction(decor1, 1).changed, false); // one-time purchase only
assert.equal(decorAction({ coins: 10000, owned: 0 }, 2).owned, 2);
assert.equal(decorAction({ coins: 10000, owned: 0 }, 4).owned, 4);
