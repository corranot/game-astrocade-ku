import assert from 'node:assert/strict';
import { isMega, megaGoldSlots, MEGA } from '../src/mega.js';

assert.equal(isMega(0), false);
assert.equal(isMega(8), false);
assert.equal(isMega(9), true);
assert.equal(isMega(19), true);
assert.equal(isMega(20), false);
const slots = [{ kind: 'base' }, { kind: 'wall' }, { kind: 'wall', gold: true }, { kind: 'roof' }, { kind: 'win' }, { kind: 'door' }];
const g = megaGoldSlots(slots, MEGA.gold, 9);
assert.equal(g.length, 3);
assert.ok(!g.includes(0) && !g.includes(2));
assert.deepEqual(g, megaGoldSlots(slots, MEGA.gold, 9));
assert.equal(megaGoldSlots([{ kind: 'base' }], 3, 1).length, 0);
console.log('mega tests ok');
