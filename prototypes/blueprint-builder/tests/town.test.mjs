import assert from 'node:assert/strict';
import { townLot, townLots, ambienceGap, TOWN_MAX } from '../src/town.js';

assert.equal(townLots(0).length, 0);
assert.equal(townLots(999).length, TOWN_MAX);
assert.deepEqual(townLot(5), townLot(5)); // deterministic
const lots = townLots(TOWN_MAX, 6);
for (const l of lots) {
  assert.ok(Math.hypot(l.x, l.z) >= 12, 'outside the plot');
  assert.ok(!(l.z > 2 && Math.abs(l.x) < 9), 'not in the camera-side yard');
}
for (let i = 0; i < lots.length; i++)
  for (let j = i + 1; j < lots.length; j++)
    assert.ok(Math.hypot(lots[i].x - lots[j].x, lots[i].z - lots[j].z) > 2.4, `lots ${i},${j} overlap`);
assert.ok(ambienceGap(0.5, true) < ambienceGap(0.5, false));
console.log('town tests ok');
