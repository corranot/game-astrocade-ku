// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { Progression, STAGES, DEBRIS_TOTAL, REPAIR_TOTAL, AUTO_FINISH } from '../progression.js';

test('full restoration walks every stage in order with an auto-finish at AUTO_FINISH', () => {
  const p = new Progression(); const seen = [p.stage];
  for (let i = 0; i < DEBRIS_TOTAL; i++) { const e = p.onGrab(); if (e.advanced) seen.push(e.to); }
  assert.equal(p.setWash(AUTO_FINISH * 0.6).advanced, false);
  const w = p.setWash(AUTO_FINISH); assert.ok(w.advanced && w.autoFinish); seen.push(p.stage);
  for (let i = 0; i < REPAIR_TOTAL; i++) { const e = p.onRepair(); if (e.advanced) seen.push(e.to); }
  seen.push(p.setPaint(0.9).to); seen.push(p.onPower().to); seen.push(p.onRideDone().to); seen.push(p.onRibbon().to);
  assert.deepEqual(seen, STAGES);
});
test('actions from the wrong stage do nothing', () => {
  const p = new Progression();
  assert.equal(p.onRepair().advanced, false); assert.equal(p.onPower().advanced, false); assert.equal(p.stage, 'clear');
  assert.equal(p.cleared, 0);
});
test('goal text params and resume from a saved stage', () => {
  const p = new Progression('wash');
  assert.equal(p.cleared, DEBRIS_TOTAL); p.setWash(AUTO_FINISH * 0.5);
  assert.deepEqual(p.goal(), { key: 'g_wash', p: { p: 50 } });
  const d = new Progression('done'); assert.equal(d.goal().key, 'g_tycoon'); assert.equal(d.overall(), 1);
  assert.equal(new Progression('bogus').stage, 'clear');
});
