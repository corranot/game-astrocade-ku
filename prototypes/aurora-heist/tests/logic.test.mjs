import assert from 'node:assert/strict';
import { upgradeCost, capacityFor, moveSpeed, bankValue, coinMultiplier, addPet, addHomeEgg, rebirthCost, rollTier, alertLevel, passiveRate, MAX_PETS, HOME_SLOTS } from '../src/logic/economy.js';
import { rankEntries, gapToNext, fmt } from '../src/logic/standings.js';
import { resolveCollisions, angleDiff, dirTo, springStep, springStepStable } from '../src/logic/steer.js';

// upgrades
assert.equal(upgradeCost('speed', 0), 30);
assert.ok(upgradeCost('speed', 3) > upgradeCost('speed', 2));
assert.equal(upgradeCost('capacity', 3), Infinity);
assert.equal(capacityFor(0), 2);
assert.equal(capacityFor(3), 5);
assert.equal(capacityFor(9), 5);

// heavier stacks slow you, upgrades speed you up
assert.ok(moveSpeed(9, 0, [4, 4, 4]) < moveSpeed(9, 0, [0]));
assert.ok(moveSpeed(9, 3, []) > moveSpeed(9, 0, []));
assert.ok(moveSpeed(9, 0, [5, 5, 5, 5, 5]) >= 9 * 0.6 - 1e-9);
assert.equal(alertLevel([]), 0);
assert.ok(alertLevel([5]) > alertLevel([0]));

// banking: combo + multiplier
assert.equal(bankValue([0], 1), 10);
assert.equal(bankValue([0, 0], 1), Math.round(20 * 1.25));
assert.equal(bankValue([1], 2), 50);
assert.equal(coinMultiplier(0, []), 1);
assert.equal(coinMultiplier(1, []), 1.5);
assert.ok(coinMultiplier(0, [4]) > coinMultiplier(0, [2]));
assert.ok(passiveRate([4], 1) > passiveRate([0], 1));

// pets and home slots keep the best
assert.deepEqual(addPet([2, 2, 3, 4], 5), [5, 4, 3, 2]);
assert.equal(addPet([2, 2, 2, 2], 2).length, MAX_PETS);
let home = [];
for (let i = 0; i < 12; i++) home = addHomeEgg(home, i % 6);
assert.equal(home.length, HOME_SLOTS);
assert.equal(home[0], 5);

assert.ok(rebirthCost(1) > rebirthCost(0));
assert.equal(rollTier(2, 0.5), 2);
assert.equal(rollTier(2, 0.01), 3);
assert.equal(rollTier(5, 0.01), 5);

// standings
const e = [{ id: 'you', name: 'You', score: 100 }, { id: 'a', name: 'A', score: 150 }, { id: 'b', name: 'B', score: 50 }];
assert.deepEqual(rankEntries(e).map((x) => x.id), ['a', 'you', 'b']);
assert.deepEqual(gapToNext(e, 'you'), { rank: 2, gap: 51, target: 'A' });
assert.equal(gapToNext([{ id: 'you', name: 'You', score: 9 }], 'you').gap, 0);
assert.equal(fmt(999), '999');
assert.equal(fmt(1500), '1.5K');
assert.equal(fmt(25000), '25K');

// collisions
const p = resolveCollisions({ x: 0.5, z: 0 }, 0.5, [{ x: 0, z: 0, r: 1 }], 50);
assert.ok(Math.hypot(p.x, p.z) >= 1.5 - 1e-9);
const q = resolveCollisions({ x: 100, z: 0 }, 1, [], 50);
assert.ok(Math.abs(q.x - 49) < 1e-9);
assert.ok(Math.abs(angleDiff(0.1, Math.PI * 2 - 0.1) + 0.2) < 1e-9);
const dirOut = {};
assert.strictEqual(dirTo(0, 0, 3, 4, dirOut), dirOut);
assert.deepEqual(dirOut, { x: 0.6, z: 0.8, d: 5 });
let s = [0, 0]; for (let i = 0; i < 200; i++) s = springStep(s[0], s[1], 1, 140, 11, 1 / 60);
assert.ok(Math.abs(s[0] - 1) < 0.01);
const droppedFrameSpring = springStepStable(0, -8, 0, 220, 9, 0.11);
assert.ok(droppedFrameSpring[0] < -0.1 && Math.abs(droppedFrameSpring[0]) < 0.5, 'substepped spring keeps the first squash visible and stable on a slow frame');
let ss = droppedFrameSpring; for (let i = 0; i < 120; i++) ss = springStepStable(ss[0], ss[1], 0, 220, 9, 1 / 60);
assert.ok(Math.abs(ss[0]) < 0.01);

console.log('all tests passed');
