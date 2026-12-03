// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeSpeedrunScore, decodeSpeedrunScore, weekKey, fmtTime, SpeedrunTimer, recordRun } from '../speedrun.js';

test('faster runs score higher and decode back exactly', () => {
  const a = encodeSpeedrunScore(342.4), b = encodeSpeedrunScore(400);
  assert.ok(a > b); assert.equal(decodeSpeedrunScore(a), 342.4);
  assert.equal(encodeSpeedrunScore(0), 0); assert.equal(encodeSpeedrunScore(-3), 0); assert.equal(encodeSpeedrunScore(1200), 0);
  assert.equal(decodeSpeedrunScore(0), null); assert.equal(decodeSpeedrunScore(10000), null);
});
test('single-park scores keep strict order for every time (no packing bias)', () => {
  let prev = Infinity; for (let s = 0.1; s < 999; s += 7.3) { const k = encodeSpeedrunScore(s); assert.ok(k < prev); prev = k; }
});
test('week key rolls over on Monday 00:00 UTC', () => {
  assert.equal(weekKey(Date.parse('2026-12-06T23:59:59Z')), '2026-W49');
  assert.equal(weekKey(Date.parse('2026-12-07T00:00:00Z')), '2026-W50');
  assert.equal(weekKey(Date.parse('2027-01-01T00:00:00Z')), '2026-W53');
});
test('timer ignores long gaps; best time per week', () => {
  const t = new SpeedrunTimer(); t.start(); t.tick(5); t.tick(0.05); assert.ok(Math.abs(t.stop() - 0.15) < 1e-9);
  assert.equal(fmtTime(342.4), '5:42.4');
  const sr = { weekKey: '', bestSec: 0 }, now = Date.parse('2026-12-02T00:00:00Z');
  assert.ok(recordRun(sr, 300, now).isNew); assert.ok(!recordRun(sr, 310, now).isNew); assert.ok(recordRun(sr, 290.04, now).isNew);
  assert.equal(sr.bestSec, 290); assert.ok(recordRun(sr, 500, Date.parse('2026-12-08T00:00:00Z')).isNew);
});
