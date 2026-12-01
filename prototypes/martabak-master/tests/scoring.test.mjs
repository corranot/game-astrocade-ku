import assert from 'node:assert/strict';
import {
  cutPrecisionScore,
  gradeAxes,
  scoreTier,
  sugarTimingScore,
} from '../core/scoring.mjs';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≉ ${expected}`);

// Sugar's ideal window is inclusive at both edges and decays smoothly outside it.
assert.equal(sugarTimingScore(0.5, [0.5, 0.8]), 1);
assert.equal(sugarTimingScore(0.8, [0.5, 0.8]), 1);
near(sugarTimingScore(0.25, [0.5, 0.8]), 0.5125);
near(sugarTimingScore(1.25, [0.5, 0.8]), 0.3);
assert.equal(sugarTimingScore(Number.NaN, [0.5, 0.8]), 0.3);

// Grade bars are rounded/clamped before they are summed; total has the game's 50-point floor.
assert.deepEqual(gradeAxes([25, 25, 25, 25]), { axes: [25, 25, 25, 25], total: 100, tier: 1 });
assert.deepEqual(gradeAxes([22.6, 21.5, 18, 18]), { axes: [23, 22, 18, 18], total: 81, tier: 2 });
assert.deepEqual(gradeAxes([20, 15, 15, 15]), { axes: [20, 15, 15, 15], total: 65, tier: 3 });
assert.deepEqual(gradeAxes([10, 10, 10, 10]), { axes: [10, 10, 10, 10], total: 50, tier: 4 });
assert.deepEqual(gradeAxes([Infinity, -10, 28, 24.4]), { axes: [0, 0, 25, 24], total: 50, tier: 4 });
assert.deepEqual([scoreTier(92), scoreTier(80), scoreTier(65), scoreTier(64)], [1, 2, 3, 4]);

// Perfect cuts earn 25; a uniform 10px offset loses proportionally. Incomplete/invalid cuts are safe.
assert.equal(cutPrecisionScore([-50, 0, 50], 4, 100), 25);
near(cutPrecisionScore([-40, 10, 60], 4, 100), 18);
assert.equal(cutPrecisionScore([], 4, 100), 0);
assert.equal(cutPrecisionScore([0, Number.NaN, 3], 4, 100), 0);
assert.equal(cutPrecisionScore([0], 1, 100), 0);

console.log('scoring rules: all tests passed');
