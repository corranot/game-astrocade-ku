// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { stickVector, clampPitch, stepWalker, inCone, wrapAngle, PITCH_MAX } from '../playerMotion.js';

test('stick deadzone and full deflection', () => {
  assert.deepEqual(stickVector(3, 2, 60), { x: 0, y: 0 });
  const v = stickVector(120, 0, 60); assert.ok(Math.abs(v.x - 1) < 1e-9 && Math.abs(v.y) < 1e-9);
});
test('pitch clamps and angles wrap', () => {
  assert.equal(clampPitch(5), PITCH_MAX); assert.ok(clampPitch(-5) < 0);
  assert.ok(Math.abs(wrapAngle(Math.PI * 3) - Math.PI) < 1e-9 || Math.abs(wrapAngle(Math.PI * 3) + Math.PI) < 1e-9);
});
test('walking forward at yaw 0 goes to -z, and right goes to +x', () => {
  const p = stepWalker({ x: 0, z: 0 }, 0, { x: 0, y: -1 }, 1, 2, [], null);
  assert.ok(Math.abs(p.x) < 1e-9 && Math.abs(p.z + 2) < 1e-9);
  const r = stepWalker({ x: 0, z: 0 }, 0, { x: 1, y: 0 }, 1, 2, [], null);
  assert.ok(Math.abs(r.x - 2) < 1e-9);
});
test('colliders push the walker out and bounds hold', () => {
  const c = [{ kind: 'circle', x: 0, z: -1, r: 1 }, { kind: 'box', x0: 3, z0: -1, x1: 5, z1: 1 }];
  const p = stepWalker({ x: 0, z: 1 }, 0, { x: 0, y: -1 }, 1, 1, c, null);
  assert.ok(Math.hypot(p.x, p.z + 1) >= 1.35 - 1e-6 && p.bumped);
  const b = stepWalker({ x: 2.5, z: 0 }, 0, { x: 1, y: 0 }, 1, 1, c, null);
  assert.ok(b.x <= 3 - 0.35 + 1e-6, String(b.x));
  const w = stepWalker({ x: 0, z: 0 }, 0, { x: 0, y: -1 }, 10, 5, [], { x0: -5, z0: -5, x1: 5, z1: 5 });
  assert.ok(w.z >= -5 + 0.35 - 1e-9);
});
test('view cone', () => {
  assert.ok(inCone(0, 0, 0, 0, -5, 7.5, 0.28));
  assert.ok(!inCone(0, 0, 0, 3, -5, 7.5, 0.28));
  assert.ok(!inCone(0, 0, 0, 0, -9, 7.5, 0.28));
});
