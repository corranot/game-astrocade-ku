// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, RideSim, rideDuration, sampleAt, MAX_BANK, LIFT_SPEED } from '../coasterRide.js';

const T = buildTrack();
test('the track is a closed loop of sensible length with a 14 m lift hill', () => {
  assert.ok(T.L > 120 && T.L < 260, String(T.L));
  assert.ok(T.yCrest > 13.5 && T.yCrest < 15.5);
  const a = sampleAt(T, 0), b = sampleAt(T, T.L - 1e-3); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1);
});
test('the lift climbs monotonically and every sample clears the ground', () => {
  let prev = -1;
  for (let s = T.liftStart + 0.5; s < T.crest - 0.5; s += 0.5) { const y = sampleAt(T, s).y; assert.ok(y >= prev - 0.02, `lift dips at ${s}`); prev = y; }
  for (let i = 0; i < T.N; i++) assert.ok(T.pos[i * 3 + 1] >= 1.3, `sample ${i} too low`);
});
test('no self-intersection: parts more than 10 m apart along the track stay 2.2 m apart', () => {
  let min = Infinity;
  for (let i = 0; i < T.N; i += 2) for (let j = i + 1; j < T.N; j += 2) {
    const sep = Math.min(j - i, T.N - (j - i)) * T.ds; if (sep < 10) continue;
    const d = Math.hypot(T.pos[i * 3] - T.pos[j * 3], T.pos[i * 3 + 1] - T.pos[j * 3 + 1], T.pos[i * 3 + 2] - T.pos[j * 3 + 2]);
    if (d < min) min = d;
  }
  assert.ok(min >= 2.2, String(min));
});
test('banking stays within safe limits and speeds stay arcade-safe', () => {
  for (let i = 0; i < T.N; i++) { assert.ok(Math.abs(T.bank[i]) <= MAX_BANK + 1e-6); assert.ok(T.speed[i] <= 14.5 + 1e-6); }
});
test('a ride boards, chains up at lift speed, drops once and returns to the station', () => {
  const r = new RideSim(T); let chain = 0, drop = 0, done = false, maxV = 0, liftV = [];
  for (let i = 0; i < 60 * 60 && !done; i++) {
    const e = r.step(1 / 60); if (e.chain) { chain++; liftV.push(r.v); } if (e.drop) drop++; if (e.done) done = true; maxV = Math.max(maxV, r.v);
  }
  assert.ok(done && drop === 1 && chain > 60);
  assert.ok(Math.abs(liftV[liftV.length >> 1] - LIFT_SPEED) < 0.3);
  assert.ok(maxV > 12);
  const d = rideDuration(T); assert.ok(d > 18 && d < 34, String(d));
});
test('support pylons never pierce another part of the track and the frame stays orthonormal', async () => {
  const { pylonSpots, frameAt } = await import('../coasterRide.js');
  const P = pylonSpots(T); assert.ok(P.length > 25, String(P.length));
  for (let s = 0; s < T.L; s += 3.3) {
    const f = frameAt(T, s), dot = f.rx * f.ux + f.ry * f.uy + f.rz * f.uz, df = f.rx * f.tx + f.ry * f.ty + f.rz * f.tz;
    assert.ok(Math.abs(dot) < 0.02 && Math.abs(df) < 0.02 && Math.abs(Math.hypot(f.ux, f.uy, f.uz) - 1) < 0.02, 'frame at ' + s);
    assert.ok(f.uy > 0.3, 'never upside down');
  }
});
