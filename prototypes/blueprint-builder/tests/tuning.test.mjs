import assert from 'node:assert/strict';
import { readTuning, petBonus, rollRarity, hapticFor, TUNING_DEFAULTS } from '../src/tuning.js';

// tuning sanitize
assert.deepEqual(readTuning(undefined), { ...TUNING_DEFAULTS });
const t = readTuning({ tuning: { coinMul: 99, parMul: '1.5', magnetMul: 'x', shake: -1, haptics: false } });
assert.equal(t.coinMul, 5);
assert.equal(t.parMul, 1.5);
assert.equal(t.magnetMul, 1);
assert.equal(t.shake, 0);
assert.equal(t.haptics, false);

// pet perks
const PETS = [{ id: 0, r: 'common' }, { id: 1, r: 'rare' }, { id: 2, r: 'epic' }, { id: 3, r: 'legendary' }];
assert.equal(petBonus([], PETS), 0);
assert.equal(petBonus([0, 0, 1], PETS), 0.06);
assert.equal(petBonus([0, 1, 2, 3], PETS), 0.29);
assert.equal(petBonus(Array.from({ length: 20 }, (_, i) => i), Array.from({ length: 20 }, (_, i) => ({ id: i, r: 'legendary' }))), 1);

// rarity: luck 1 keeps the original 5/15/30/50 split
assert.equal(rollRarity(0.04), 'legendary');
assert.equal(rollRarity(0.1), 'epic');
assert.equal(rollRarity(0.3), 'rare');
assert.equal(rollRarity(0.6), 'common');
assert.equal(rollRarity(0.08, 2), 'legendary');
const count = (luck) => { let n = 0; for (let i = 0; i < 1000; i++) if (rollRarity(i / 1000, luck) === 'legendary') n++; return n; };
assert.ok(count(3) > count(1));

// haptics
assert.equal(hapticFor('coin'), null);
assert.equal(hapticFor('complete'), 'success');
assert.ok(Array.isArray(hapticFor('snap', 0, true)));
assert.ok(hapticFor('snap', 10).intensity <= 1);
assert.ok(hapticFor('snap', 4).intensity > hapticFor('snap', 0).intensity);
console.log('tuning tests ok');
