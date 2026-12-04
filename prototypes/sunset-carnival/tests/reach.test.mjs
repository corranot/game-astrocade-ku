// PROTOTYPE - NOT FOR PRODUCTION
// Reachability: walk the deck from the spawn (flood fill on a 0.25 m grid, player radius 0.35, landmark boxes and the
// deck edge as walls) and check every restoration target can be acted on from a walkable spot: within its action
// range, and at a look angle the camera allows (pitch -1.1 .. 0.75 rad). A target outside the walkable deck can not be
// finished (Larisha, 4 Dec 2026: quests out at the far corners). Wash cells, carousel horses and Ferris cabins need
// THREE; they sit inside the deck and are covered by the touch audit's honest play-through.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LANDMARKS, DECK, DEBRIS, JOINT_S } from '../parks.js';
import { buildTrack, frameAt } from '../coasterRide.js';
import { PITCH_MIN, PITCH_MAX } from '../playerMotion.js';

const EYE = 1.65, R = 0.35, S = 0.25, START = [0, 11.5];
const B = { x0: DECK.x0 + 0.2, z0: DECK.z0 + 0.2, x1: DECK.x1 - 0.2, z1: DECK.z1 - 0.2 };
const free = (x, z) => x >= B.x0 + R && x <= B.x1 - R && z >= B.z0 + R && z <= B.z1 - R
  && !LANDMARKS.some((c) => x > c.x0 - R && x < c.x1 + R && z > c.z0 - R && z < c.z1 + R);
function walkable() {
  const seen = new Set(), q = [[Math.round(START[0] / S), Math.round(START[1] / S)]], pts = [];
  seen.add(q[0].join());
  while (q.length) { const [i, j] = q.shift(); pts.push([i * S, j * S]);
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const k = a + ',' + b; if (seen.has(k)) continue; seen.add(k); if (free(a * S, b * S)) q.push([a, b]); } }
  return pts;
}
/** Best spot for a target: nearest walkable eye position whose look angle the camera allows. */
function best(pts, p) { let d = 1e9; for (const [x, z] of pts) { const h = Math.hypot(x - p.x, z - p.z), v = p.y - EYE, a = Math.atan2(v, h); if (a > PITCH_MAX || a < PITCH_MIN) continue; d = Math.min(d, Math.hypot(h, v)); } return d; }

const pts = walkable();

test('the spawn is on open deck and the walkable area spans the park', () => {
  assert.ok(free(...START)); assert.ok(pts.length > 5000, `only ${pts.length} walkable cells`);
});

test('every cracked coaster joint can be welded from the deck (range 8.5 m, 1 m margin)', () => {
  const t = buildTrack(720);
  for (const s of JOINT_S) { const f = frameAt(t, s, {}); const d = best(pts, f);
    assert.ok(d < 7.5, `joint at s=${s} (${f.x.toFixed(1)}, ${f.y.toFixed(1)}, ${f.z.toFixed(1)}) is ${d.toFixed(2)} m from the nearest walkable spot`); }
});

test('every piece of debris can be vacuumed (range 7.5 m, 1 m margin)', () => {
  for (const [x, z] of DEBRIS) { const d = best(pts, { x, y: 0.35, z }); assert.ok(d < 6.5, `debris at (${x}, ${z}) is ${d.toFixed(2)} m away`); }
});

test('power tower, coaster gate and ribbon arch are walkable to', () => {
  for (const [n, x, z, r] of [['tower', -6.5, 5.7, 3.2], ['gate', 11.1, 5.4, 3.2], ['arch', 0, 13.5, 4.2]]) {
    let d = 1e9; for (const [px, pz] of pts) d = Math.min(d, Math.hypot(px - x, pz - z)); assert.ok(d < r - 1, `${n} is ${d.toFixed(2)} m away`); }
});
