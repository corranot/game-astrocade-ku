// PROTOTYPE - NOT FOR PRODUCTION
// Guest arm poses stay inside a natural shoulder range and never cover the face (owner report, 4 Dec 2026: cheering
// arms looked bent backwards; review: the first fix put the hands in front of the face). Raised arms go up, slightly
// in front of the head, in a wide V; the head looks a little up while cheering.
import test from 'node:test';
import assert from 'node:assert/strict';
import { armPose, CHEER_HEAD_PITCH } from '../visitors.js';

// rig numbers from visitors.js: shoulder pivot (+-0.315, 1.12, 0), arm 0.57 long (hand centre 0.52), forearm block
// 0.18 x 0.2; head pivot y 1.18, a 0.48 cube, face on its -z side.
const SH = 0.315, SY = 1.12, NY = 1.18, HALF = 0.24;

/** Direction of the hand from the shoulder (arm hangs -y), Euler XYZ (three.js default order). */
function armDir(rx, rz) {
  const x0 = Math.sin(rz), y0 = -Math.cos(rz); // Rz on (0,-1,0)
  return { x: x0, y: y0 * Math.cos(rx), z: y0 * Math.sin(rx) }; // then Rx
}
/** A head-local point (y up from the neck, z) after the head pitch about x. */
function headPt(x, y, z, pitch) { return { x, y: NY + y * Math.cos(pitch) - z * Math.sin(pitch), z: y * Math.sin(pitch) + z * Math.cos(pitch) }; }

/**
 * Worst screen gap between any arm sample (forearm and hand, radius 0.12) in front of the face and the face itself,
 * for level cameras from 60 deg left to 60 deg right of straight on (orthographic, the gameplay camera stands
 * 5-10 m away at about head height). Negative = an arm covers part of the face.
 */
function faceGap(pose, pitch) {
  let worst = Infinity;
  const face = [];
  for (const fx of [-HALF, HALF]) for (const fy of [0, 2 * HALF]) face.push(headPt(fx, fy, -HALF, pitch));
  for (let deg = -60; deg <= 60; deg += 5) {
    const a = deg * Math.PI / 180, sx = (p) => p.x * Math.cos(a) + p.z * Math.sin(a), dep = (p) => p.x * Math.sin(a) - p.z * Math.cos(a);
    const fxs = face.map(sx), fys = face.map((p) => p.y), fl = Math.min(...fxs), fr = Math.max(...fxs), fb = Math.min(...fys), ft = Math.max(...fys);
    const faceDep = Math.min(...face.map(dep));
    for (const sd of [-1, 1]) {
      const [rx, rz] = pose(sd), d = armDir(rx, rz);
      for (let k = 0.2; k <= 0.57; k += 0.05) {
        const p = { x: sd * SH + d.x * k, y: SY + d.y * k, z: d.z * k }, r = 0.12;
        if (dep(p) <= faceDep) continue; // behind the face plane: hidden by the head, cannot cover the face
        const ox = Math.min(fr, sx(p) + r) - Math.max(fl, sx(p) - r), oy = Math.min(ft, p.y + r) - Math.max(fb, p.y - r);
        worst = Math.min(worst, ox > 0 && oy > 0 ? -Math.min(ox, oy) : Math.max(-ox, -oy));
      }
    }
  }
  return worst;
}

test('raised arms point up, slightly in front, spread outward', () => {
  for (const sd of [-1, 1]) for (const clap of [0, 1]) for (const csw of [-0.25, 0, 0.25]) for (const seated of [false, true]) {
    const [rx, rz] = armPose(sd, 1, clap, clap ? csw : 0, seated, 0);
    const d = armDir(rx, rz);
    assert.ok(d.y > 0.6, `arm up: y ${d.y.toFixed(2)}`);
    assert.ok(d.z < -0.05 && d.z > -0.45, `slightly in front (-z): z ${d.z.toFixed(2)}`);
    assert.ok(Math.sign(d.x) === sd && Math.abs(d.x) > 0.2, `opens outward to the side: x ${d.x.toFixed(2)}`);
  }
});

test('raised arms never cover the face from any level gameplay view (+-60 deg)', () => {
  for (const clap of [0, 1]) for (const csw of [-0.25, 0, 0.25]) {
    const gap = faceGap((sd) => armPose(sd, 1, clap, clap ? csw : 0, false, 0), clap ? CHEER_HEAD_PITCH : 0);
    assert.ok(gap >= 0, `arm over the face by ${(-gap).toFixed(3)} m (clap ${clap}, swing ${csw})`);
  }
});

test('the cheering head looks up, toward the hands, never down under them', () => {
  assert.ok(CHEER_HEAD_PITCH > 0 && CHEER_HEAD_PITCH < 0.4);
});

test('every pose stays inside the shoulder range (forward <= 3.0 rad, back <= 0.9 rad)', () => {
  for (const sd of [-1, 1]) for (let up = 0; up <= 1.0001; up += 0.1) for (const sw of [-0.45, 0, 0.45]) for (const seated of [false, true]) for (const clap of [0, 1]) {
    const [rx] = armPose(sd, up, clap, 0, seated, sw);
    assert.ok(rx <= 3.0 && rx >= -0.9, `rx ${rx}`);
    const d = armDir(rx, 0);
    assert.ok(!(d.y > 0.3 && d.z > 0.05), `a raised arm never points behind: y ${d.y.toFixed(2)} z ${d.z.toFixed(2)}`);
  }
});
