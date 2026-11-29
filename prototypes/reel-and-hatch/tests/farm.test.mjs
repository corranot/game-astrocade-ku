import assert from 'node:assert/strict';
import { creatureSaleValue, removeFarmCreature } from '../js/farm_rules.js';

const egg = { kind: 'egg', id: 3 };
const first = { kind: 'cr', id: 12, q: 0.6 };
const second = { kind: 'cr', id: 13, q: 0.2 };
const farm = [egg, first, second];

assert.equal(creatureSaleValue(12.34, 600), 7404);
assert.equal(creatureSaleValue(-1, 600), 0);
assert.deepEqual(removeFarmCreature(farm, first), [egg, second]);
assert.deepEqual(farm, [egg, first, second], 'removal helper leaves the saved farm array untouched');
assert.equal(removeFarmCreature(farm, egg), null, 'eggs cannot be removed through the creature-sale path');
assert.equal(removeFarmCreature(farm, { kind: 'cr', id: 12 }), null, 'unknown farm entries are rejected');

console.log('farm sale transactions ok');
