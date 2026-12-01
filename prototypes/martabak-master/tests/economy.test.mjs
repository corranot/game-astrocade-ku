import assert from 'node:assert/strict';
import {
  calculateOrderTip,
  chefLevelForTotal,
  customersPerNight,
  levelProgress,
  levelStart,
  starUpgradePrice,
  upgradePrice,
} from '../core/economy.mjs';

assert.equal(chefLevelForTotal(-50), 1);
assert.equal(chefLevelForTotal(149), 1);
assert.equal(chefLevelForTotal(150), 2);
assert.equal(chefLevelForTotal(599), 2);
assert.equal(chefLevelForTotal(600), 3);
assert.equal(chefLevelForTotal(1350), 4);
assert.equal(levelStart(1), 0);
assert.equal(levelStart(3), 600);
assert.equal(levelProgress(600, 3), 0);
assert.equal(levelProgress(975, 3), 0.5);
assert.equal(levelProgress(1350, 3), 1);
assert.equal(levelProgress(0, 0), 0);

assert.deepEqual([upgradePrice(0), upgradePrice(1), upgradePrice(2)], [150, 195, 254]);
assert.deepEqual([starUpgradePrice(0), starUpgradePrice(1), starUpgradePrice(2)], [2000, 5000, 12500]);

assert.equal(customersPerNight(3, 1), 3);
assert.equal(customersPerNight(3, 2), 3);
assert.equal(customersPerNight(3, 3), 4);
assert.equal(customersPerNight(3, 11), 6);
assert.equal(customersPerNight(3, 11, true), 7);
assert.equal(customersPerNight(0, 1), 1);
assert.equal(customersPerNight(12, 1), 6);

// Baseline, VIP thresholds, celebrity thresholds, and streak state transition.
assert.deepEqual(calculateOrderTip({ total: 80 }), { tip: 28, streak: 0, streakBonus: 0, multiplier: 1 });
assert.equal(calculateOrderTip({ total: 79, vip: true }).tip, 41);
assert.equal(calculateOrderTip({ total: 80, vip: true }).tip, 83);
assert.equal(calculateOrderTip({ total: 84, celebrity: true }).tip, 34);
assert.equal(calculateOrderTip({ total: 85, celebrity: true }).tip, 72);
assert.deepEqual(calculateOrderTip({ total: 85, previousStreak: 0 }), {
  tip: 29,
  streak: 1,
  streakBonus: 0,
  multiplier: 1,
});
assert.deepEqual(calculateOrderTip({ total: 85, previousStreak: 1 }), {
  tip: 32,
  streak: 2,
  streakBonus: 0.1,
  multiplier: 1.1,
});
assert.equal(calculateOrderTip({ total: 85, previousStreak: 20 }).streakBonus, 0.5);
assert.equal(calculateOrderTip({ total: 84, previousStreak: 5 }).streak, 0);

// All bonus factors compose and the caps/penalty remain explicit.
const boosted = calculateOrderTip({
  total: 100,
  tipMultiplier: 2,
  orderMultiplier: 1.25,
  styleMultiplier: 1.1,
  eventMultiplier: 1.2,
  dishMultiplier: 1.5,
  gold: true,
  vip: true,
  celebrity: true,
  upgrades: 2,
  stars: 1,
  pops: 99,
  dailyTopBonus: true,
});
assert.equal(boosted.streak, 1);
assert.equal(boosted.streakBonus, 0);
assert.equal(boosted.multiplier, 2 * 1.25 * 1.1 * 1.2 * 1.5 * 2 * 3 * 2.5 * 1.12 * 1.25 * 1.2 * 1.3);
assert.equal(boosted.tip, Math.round(32 * boosted.multiplier));
assert.equal(calculateOrderTip({ total: 80, cheesePenalty: true }).tip, 23);

console.log('economy rules: all tests passed');
