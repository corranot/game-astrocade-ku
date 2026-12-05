// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { detectTier, AdaptiveResolution, lowGpu } from '../performance.js';

test('tier detection', () => {
  assert.equal(detectTier({ deviceMemory: 3, hardwareConcurrency: 8, mobile: true }), 'low');
  assert.equal(detectTier({ deviceMemory: 8, hardwareConcurrency: 8, mobile: false }), 'high');
  assert.equal(detectTier({ deviceMemory: 6, hardwareConcurrency: 6, mobile: true }), 'mid');
  assert.equal(detectTier({ deviceMemory: 8, hardwareConcurrency: 8, mobile: true }), 'mid'); // a strong phone still starts below DPR 2 + bloom
  assert.equal(detectTier({}, 'low'), 'low');
});
test('a budget GPU is low tier even on an 8-core phone', () => {
  for (const g of ['Mali-G52 MC2', 'Mali-G57', 'Adreno (TM) 610', 'Adreno (TM) 506', 'PowerVR Rogue GE8320', 'Google SwiftShader', 'llvmpipe (LLVM 15)'])
    assert.equal(detectTier({ deviceMemory: 8, hardwareConcurrency: 8, mobile: true, gpu: g }), 'low', g);
  assert.equal(lowGpu('Adreno (TM) 730'), false); assert.equal(lowGpu('Mali-G710'), false); assert.equal(lowGpu(''), false);
});
test('boot DPR per tier: low 1.0-1.25, mid 1.5, high 2.0', () => {
  assert.equal(new AdaptiveResolution('low', 3).dpr, 1); assert.equal(new AdaptiveResolution('mid', 3).dpr, 1.5); assert.equal(new AdaptiveResolution('high', 3).dpr, 2);
  assert.equal(new AdaptiveResolution('low', 0.8).dpr, 1);
});
test('slow frames shed bloom, then shadow refresh, then effects; shadows are never switched off; DPR never moves at 35 FPS', () => {
  const a = new AdaptiveResolution('high', 2);
  for (let i = 0; i < 50; i++) assert.equal(a.sample(0.5), null);
  const ev = []; for (let i = 0; i < 2000; i++) { const e = a.sample(1 / 35); if (e) ev.push(e); }
  assert.deepEqual(ev, ['bloom-off', 'shadow-lazy', 'shadow-slower', 'lite-fx']);
  assert.equal(a.shadows, true); assert.equal(a.shadowEvery, 6); assert.equal(a.dpr, 2);
});
test('one emergency DPR step after 4 s under 28 FPS, never back up', () => {
  const a = new AdaptiveResolution('mid', 2); const ev = [];
  for (let t = 0; t < 3.9; t += 1 / 20) { const e = a.sample(1 / 20); if (e) ev.push(e); }
  assert.ok(!ev.includes('down')); assert.equal(a.dpr, 1.5);
  for (let t = 0; t < 30; t += 1 / 20) { const e = a.sample(1 / 20); if (e) ev.push(e); }
  assert.equal(ev.filter((e) => e === 'down').length, 1); assert.equal(a.dpr, 1);
  for (let i = 0; i < 60 * 60; i++) a.sample(1 / 60); assert.equal(a.dpr, 1);
});
