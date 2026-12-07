import assert from 'node:assert/strict';
import { DECOR, sanitizeDecor, canBuyDecor, decorLayout } from '../src/decor.js';
import { townLots } from '../src/town.js';

assert.deepEqual(sanitizeDecor(['lamps', 'lamps', 'bogus', 3]), ['lamps']);
assert.deepEqual(sanitizeDecor(null), []);
assert.equal(canBuyDecor([], 'flowers', 500).ok, true);
assert.equal(canBuyDecor(['flowers'], 'flowers', 500).reason, 'owned');
assert.equal(canBuyDecor([], 'windmill', 10).reason, 'coins');
assert.equal(canBuyDecor([], 'windmill', 10).need, 790);
assert.equal(canBuyDecor([], 'nope', 1e9).reason, 'unknown');

// layout: behind the plot, outside it, and clear of every town house
for (const clear of [1.5, 3, 5.5]) {
  const lots = townLots(30, clear);
  for (const d of DECOR) {
    for (const p of decorLayout(d.id, clear)) {
      assert.ok(p.z < 0, `${d.id} behind the plot`);
      assert.ok(Math.hypot(p.x, p.z) > clear + 1.5, `${d.id} outside the plot`);
      for (const l of lots)
        assert.ok(Math.hypot(p.x - l.x, p.z - l.z) > p.r + l.w * 0.75, `${d.id} vs house @clear ${clear}`);
    }
  }
}
// decor pieces never overlap each other
for (const clear of [1.5, 3, 5.5]) {
  const all = DECOR.flatMap((d) => decorLayout(d.id, clear).map((p) => ({ ...p, id: d.id })));
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++)
      assert.ok(
        Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z) > all[i].r + all[j].r,
        `${all[i].id} vs ${all[j].id} @clear ${clear}`
      );
}
console.log('decor tests ok');
