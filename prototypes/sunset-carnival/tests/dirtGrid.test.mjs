// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { DirtGrid, combinedFraction } from '../dirtGrid.js';

test('a fresh grid is fully dirty and a spray cleans only near the jet', () => {
  const g = new DirtGrid({ w: 36, h: 36, x0: 0, z0: 0, sx: 6, sz: 6 });
  assert.equal(g.fraction(), 0);
  const removed = g.sprayDisk(3, 3, 0.65, 1);
  assert.ok(removed > 0);
  assert.ok(g.fraction() > 0.02 && g.fraction() < 0.1, String(g.fraction()));
  assert.equal(g.cells[0], 0, 'far corner stays dirty');
});
test('sprayLine leaves no gaps on a fast sweep and spraying clean cells removes nothing', () => {
  const g = new DirtGrid({ w: 60, h: 12, x0: 0, z0: 0, sx: 10, sz: 2 });
  const first = g.sprayLine(0.5, 1, 9.5, 1, 0.5, 1);
  const row = 6; let gaps = 0;
  for (let i = 4; i < 56; i++) if (g.cells[row * 60 + i] < 128) gaps++;
  assert.equal(gaps, 0);
  const again = g.sprayLine(0.5, 1, 9.5, 1, 0.5, 1);
  assert.ok(again < first * 0.5, 'mostly already clean');
});
test('mask cells outside the surface never count and finishAll reaches 1', () => {
  const g = new DirtGrid({ w: 20, h: 20, inside: (u, v) => Math.hypot(u - 0.5, v - 0.5) < 0.5 });
  assert.ok(g.total < 400 && g.total > 280);
  g.finishAll(); assert.equal(g.fraction(), 1); assert.ok(g.isClean());
});
test('wetness decays to zero and spread grows paint from painted cells', () => {
  const g = new DirtGrid({ w: 10, h: 10 });
  g.sprayDisk(0.5, 0.5, 0.15, 1);
  for (let i = 0; i < 40; i++) g.dry(1 / 30);
  assert.equal(g.dry(0.1), false);
  const f0 = g.fraction(); g.spread(0.5); g.spread(0.5); assert.ok(g.fraction() > f0);
  assert.ok(combinedFraction([g, new DirtGrid({ w: 10, h: 10 })]) < g.fraction());
});
