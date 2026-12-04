// PROTOTYPE - NOT FOR PRODUCTION
// Guest arm poses stay inside a natural shoulder range: raised arms go up and slightly in front of the head (the
// guest faces -z), never swung back past vertical (owner report, 4 Dec 2026: cheering arms looked bent backwards).
import test from 'node:test';
import assert from 'node:assert/strict';
import { armPose } from '../visitors.js';

/** Direction of the hand from the shoulder (arm hangs -y), Euler XYZ (three.js default order). */
function armDir(rx, rz) {
  const x0 = Math.sin(rz), y0 = -Math.cos(rz); // Rz on (0,-1,0)
  return { x: x0, y: y0 * Math.cos(rx), z: y0 * Math.sin(rx) }; // then Rx
}

test('raised arms point up and slightly forward, never behind the head', () => {
  for (const sd of [-1, 1]) for (const clap of [0, 1]) for (const csw of [-0.25, 0, 0.25]) for (const seated of [false, true]) {
    const [rx, rz] = armPose(sd, 1, clap, clap ? csw : 0, seated, 0);
    const d = armDir(rx, rz);
    assert.ok(d.y > 0.75, `arm up: y ${d.y.toFixed(2)}`);
    assert.ok(d.z < -0.15 && d.z > -0.6, `slightly in front (-z): z ${d.z.toFixed(2)}`);
    if (clap) assert.ok(Math.abs(d.x) < 0.4, 'clapping hands meet over the head, never cross far'); else assert.ok(Math.sign(d.x) === sd, 'spreads outward, not across the body');
  }
});

test('every pose stays inside the shoulder range (forward <= 3.0 rad, back <= 0.9 rad)', () => {
  for (const sd of [-1, 1]) for (let up = 0; up <= 1.0001; up += 0.1) for (const sw of [-0.45, 0, 0.45]) for (const seated of [false, true]) for (const clap of [0, 1]) {
    const [rx] = armPose(sd, up, clap, 0, seated, sw);
    assert.ok(rx <= 3.0 && rx >= -0.9, `rx ${rx}`);
    const d = armDir(rx, 0);
    assert.ok(!(d.y > 0.3 && d.z > 0.05), `a raised arm never points behind: y ${d.y.toFixed(2)} z ${d.z.toFixed(2)}`);
  }
});
