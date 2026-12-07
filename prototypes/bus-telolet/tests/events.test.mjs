// Unit tests import the exact pure rules used by game.js.
import assert from 'node:assert/strict';
import logic from '../game-logic.js';
const { eventFor } = logic;

assert.equal(eventFor(2026, 8, 17)[0], 'ev_merdeka');
assert.equal(eventFor(2026, 8, 25), null);
assert.equal(eventFor(2026, 3, 12)[0], 'ev_mudik'); // 8 days before Eid 2026-3-20
assert.equal(eventFor(2026, 3, 23)[0], 'ev_mudik'); // 3 days after
assert.equal(eventFor(2026, 3, 24), null);
assert.equal(eventFor(2026, 12, 31)[0], 'ev_newyear');
assert.equal(eventFor(2027, 1, 2)[0], 'ev_newyear');
assert.equal(eventFor(2026, 6, 15), null);
for (const e of [eventFor(2026, 8, 17), eventFor(2026, 12, 31), eventFor(2026, 3, 20)]) assert.ok(e[2] > 1 && e[2] <= 1.25);
console.log('event tests passed');
