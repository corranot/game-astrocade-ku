import assert from 'node:assert/strict';
import {
  TUNING_DEFAULTS,
  resolveTuning,
  scaleCoins,
  hapticForSound,
  hapticForVerdict,
  hapticGapMs,
  rushBonus,
  revealStrength,
} from '../src/tuning.js';

// Defaults when config is missing or junk
assert.deepEqual(resolveTuning(undefined), { ...TUNING_DEFAULTS });
assert.deepEqual(resolveTuning({ tuning: { coinMultiplier: 'abc' } }), { ...TUNING_DEFAULTS });

// Clamping + parsing
const t = resolveTuning({
  tuning: { coinMultiplier: 99, timingForgiveness: 0.1, dailyStreakBonus: '60', unlockAllDishes: true },
});
assert.equal(t.coinMultiplier, 5);
assert.equal(t.timingForgiveness, 0.5);
assert.equal(t.dailyStreakBonus, 60);
assert.equal(t.unlockAllDishes, true);
assert.equal(resolveTuning({ tuning: { unlockAllDishes: 'yes' } }).unlockAllDishes, false);

// Coin scaling
assert.equal(scaleCoins(101, { coinMultiplier: 1 }), 101);
assert.equal(scaleCoins(100, { coinMultiplier: 1.5 }), 150);
assert.equal(scaleCoins(-5, { coinMultiplier: 2 }), 0);

// Haptics: physical moments vibrate, ambient sounds don't
assert.equal(hapticForSound('thud'), 'thud');
assert.equal(hapticForSound('arp'), 'success');
assert.equal(hapticForSound('pop'), null);
assert.equal(hapticForSound('swoosh'), null);
assert.equal(hapticForVerdict('v_perfect'), 'success');
assert.equal(hapticForVerdict('v_burnt'), 'error');
assert.equal(hapticForVerdict('v_late'), 'warning');
assert.equal(hapticForVerdict('nonsense'), null);
assert.ok(hapticGapMs('success') >= 500, 'patterns respect the 500ms platform limit');

// Chef Rush speed bonus
assert.equal(rushBonus(45, 3), 80, 'fast perfect plate gets the full bonus');
assert.equal(rushBonus(45, 2), 40, '2 stars earn half');
assert.equal(rushBonus(45, 1), 0, 'sloppy plates earn nothing');
assert.equal(rushBonus(200, 3), 0, 'slow plates earn nothing');
assert.ok(rushBonus(100, 3) > 0 && rushBonus(100, 3) < 80);
assert.equal(rushBonus(45, 3, resolveTuning({ tuning: { chefRush: false } })), 0);
assert.ok(revealStrength(1) > revealStrength(3));

console.log('tuning tests passed');
