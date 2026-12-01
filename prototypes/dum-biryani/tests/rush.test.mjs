import assert from 'node:assert/strict';
import { TUNING_DEFAULTS, resolveTuning, rushBonus } from '../src/tuning.js';

assert.equal(rushBonus(60, 3), 80);
assert.equal(rushBonus(60, 2), 40);
assert.equal(rushBonus(150, 3), 0);
assert.equal(rushBonus(30, 1), 0);
assert.equal(rushBonus(60, 3, { ...TUNING_DEFAULTS, chefRush: false }), 0);
assert.equal(rushBonus(-1, 3), 0);
assert.equal(rushBonus(Infinity, 3), 0);
assert.equal(rushBonus(30, 3, { ...TUNING_DEFAULTS, rushFastSeconds: 30, rushSlowSeconds: 90, rushMaxCoins: 120 }), 120);
assert.equal(rushBonus(60, 3, { ...TUNING_DEFAULTS, rushFastSeconds: 30, rushSlowSeconds: 90, rushMaxCoins: 120 }), 60);
const t = resolveTuning({ tuning: { rushFastSeconds: 200, rushSlowSeconds: 1, rushMaxCoins: -20 } });
assert.equal(t.rushFastSeconds, 120);
assert.equal(t.rushSlowSeconds, 140, 'minimum fade gap is enforced');
assert.equal(t.rushMaxCoins, 0);
console.log('rush tuning tests passed');
