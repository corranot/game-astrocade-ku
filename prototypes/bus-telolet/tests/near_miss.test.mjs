// Unit tests import the exact pure rules used by game.js.
import assert from 'node:assert/strict';
import logic from '../game-logic.js';
const { nearMissTier, nearMissPay } = logic;

// car (wid 1.8) adjacent-lane centre 3.5 away: side gap 1.35 -> ordinary overtake, no bonus
assert.equal(nearMissTier(1, -0.1, 3.5, 1.8, 17, 10), 0);
// weaving car 2.9 away: gap 0.75 -> close call
assert.equal(nearMissTier(1, -0.1, 2.9, 1.8, 17, 10), 1);
// razor: gap 0.3
assert.equal(nearMissTier(1, -0.1, -2.45, 1.8, 17, 10), 2);
// overlap = a crash, not a near miss
assert.equal(nearMissTier(1, -0.1, 2.0, 1.8, 17, 10), 0);
// must actually pass (sign change), and be fast relative to traffic
assert.equal(nearMissTier(-1, -1.2, 2.9, 1.8, 17, 10), 0);
assert.equal(nearMissTier(1, -0.1, 2.9, 1.8, 8, 2), 0);
assert.equal(nearMissTier(1, -0.1, 2.9, 1.8, 17, 16), 0);
// pay grows with chain, capped at x8
assert.equal(nearMissPay(1, 1), 80);
assert.equal(nearMissPay(3, 2), 450);
assert.equal(nearMissPay(20, 1), nearMissPay(8, 1));
console.log('near_miss tests passed');
