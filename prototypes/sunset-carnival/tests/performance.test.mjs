// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { detectTier, AdaptiveResolution } from '../performance.js';

test('tier detection', () => {
  assert.equal(detectTier({ deviceMemory: 4, hardwareConcurrency: 8, mobile: true }), 'low');
  assert.equal(detectTier({ deviceMemory: 8, hardwareConcurrency: 8, mobile: false }), 'high');
  assert.equal(detectTier({ deviceMemory: 6, hardwareConcurrency: 6, mobile: true }), 'mid');
  assert.equal(detectTier({ deviceMemory: 8, hardwareConcurrency: 8, mobile: true }), 'mid'); // a strong phone still starts below DPR 2 + bloom
  assert.equal(detectTier({}, 'low'), 'low');
});
test('slow frames drop bloom first, then DPR to the floor; background gaps are ignored', () => {
  const a = new AdaptiveResolution('high', 2);
  assert.equal(a.dpr, 2);
  for (let i = 0; i < 50; i++) assert.equal(a.sample(0.5), null);
  let ev = []; for (let i = 0; i < 2000; i++) { const e = a.sample(1 / 30); if (e) ev.push(e); }
  assert.equal(ev[0], 'bloom-off'); assert.ok(ev.includes('down')); assert.equal(a.dpr, 1.1);
  assert.equal(ev[ev.length - 2], 'shadow-lazy'); assert.equal(a.shadowEvery, 4);
  assert.equal(ev[ev.length - 1], 'shadow-off'); assert.equal(a.shadows, false); // the last step, once the floor is reached
});
test('recovery needs 12 s of fast frames and never passes the cap', () => {
  const a = new AdaptiveResolution('mid', 1); a.dpr = 0.9;
  for (let i = 0; i < 60 * 11; i++) a.sample(1 / 60); assert.equal(a.dpr, 0.9);
  for (let i = 0; i < 60 * 200; i++) a.sample(1 / 60); assert.equal(a.dpr, 1);
});
test('the first seconds react fast: a slow phone sheds bloom, DPR and shadows within 6 s', () => {
  const a = new AdaptiveResolution('high', 2.75); const ev = [];
  for (let t = 0; t < 6; t += 1 / 25) { const e = a.sample(1 / 25); if (e) ev.push(e); }
  assert.equal(ev[0], 'bloom-off'); assert.equal(a.dpr, a.floor); assert.ok(ev.includes('shadow-lazy'));
  const b = new AdaptiveResolution('mid', 2.75); for (let t = 0; t < 2.1; t += 1 / 25) b.sample(1 / 25); assert.ok(b.dpr < 1.5, 'mid drops DPR inside ~2 s of slow boot frames');
});
