import assert from 'node:assert/strict';
import { orderFor, orderProgress, orderDone, ORDER_FROM } from '../src/orders.js';

assert.equal(orderFor(0, 10), null);
assert.equal(orderFor(ORDER_FROM - 1, 10), null);
const o = orderFor(5, 12, 42);
assert.deepEqual(o, orderFor(5, 12, 42));
assert.ok(['perfect', 'combo', 'speed'].includes(o.type));
const types = new Set();
for (let i = 2; i < 60; i++) types.add(orderFor(i, 12, 7).type);
assert.equal(types.size, 3, 'all order types appear');
for (let i = 2; i < 60; i++) {
  const x = orderFor(i, 3 + (i % 20), 9);
  assert.ok(x.reward > 0 && x.n >= 2);
  if (x.type !== 'speed') assert.ok(x.n <= 3 + (i % 20), 'reachable with the piece count');
}
const p = { type: 'perfect', n: 3 };
assert.deepEqual(orderProgress(p, { perfects: 1 }), { cur: 1, need: 3, done: false });
assert.equal(orderProgress(p, { perfects: 5 }).cur, 3);
assert.equal(orderDone(p, { perfects: 3 }, 99, 10), true);
const c = { type: 'combo', n: 4 };
assert.equal(orderDone(c, { maxCombo: 3 }, 1, 100), false);
assert.equal(orderDone(c, { maxCombo: 4 }, 1, 100), true);
const s = { type: 'speed', n: 80 };
assert.equal(orderDone(s, {}, 40, 50), true);
assert.equal(orderDone(s, {}, 41, 50), false);
assert.equal(orderDone(null, {}, 0, 0), false);
console.log('orders tests ok');
