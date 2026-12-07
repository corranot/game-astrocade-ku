import assert from 'node:assert/strict';
import { pure } from './_pure.mjs';

// physics: ball-vs-box slide
const slideMove = pure('slideMove');
const wall = [{ x0: -1, z0: -5, x1: 1, z1: 5 }];
{
  const p = slideMove({ x: -3, z: 0 }, 5, 0, 0.5, wall, 20, 20);
  assert.ok(p.x <= -1.5 + 1e-6, 'ball stops at the wall face, never inside');
}
{
  const p = slideMove({ x: -1.5, z: 0 }, 0.5, 2, 0.5, wall, 20, 20);
  assert.ok(Math.abs(p.x + 1.5) < 1e-6 && Math.abs(p.z - 2) < 1e-6, 'diagonal push slides along the wall');
}
{
  const p = slideMove({ x: 0, z: 0 }, 50, 50, 0.5, [], 10, 8);
  assert.deepEqual([p.x, p.z], [9.5, 7.5], 'arena bounds clamp the ball');
}
{
  const p = slideMove({ x: 0.9, z: 0 }, 0, 0, 0.5, wall, 20, 20);
  assert.ok(p.x >= 1.5 - 1e-6, 'a ball spawned inside a box leaves by the nearest side');
}

// newcomer match ramp
const matchRule = pure('matchRule');
assert.deepEqual(matchRule(0), { ko: 20, minT: 90 });
assert.deepEqual(matchRule(1), { ko: 35, minT: 180 });
assert.deepEqual(matchRule(7), { ko: 50, minT: 300 });

// haptics mapping
const hapticFx = pure('hapticFx');
assert.equal(hapticFx('success'), 'success');
assert.equal(hapticFx(12).duration, 0, 'short ms = a single tap');
const pat = hapticFx([30, 40, 60]);
assert.equal(pat.length, 2);
assert.equal(pat[1].delay, 40);
assert.ok(pat.every((e) => e.intensity <= 1 && e.duration <= 1000));
console.log('logic tests passed');
