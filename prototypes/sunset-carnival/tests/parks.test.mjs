// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, sanitizeSave, mergeLateSave, PARKS, LANDMARKS, DECK, boxesOverlap, canPlace, SAVE_V } from '../parks.js';
import { buildTrack } from '../coasterRide.js';

test('save v1 keeps the World 2 slot and old saves without new fields load', () => {
  const s = defaultSave(); assert.equal(s.v, SAVE_V); assert.equal(s.p2, null);
  const p2 = { stage: 'clear', theme: 'frost' };
  assert.deepEqual(sanitizeSave({ stage: 'done', p2 }).p2, p2);
  const old = sanitizeSave({ stage: 'paint', eco: { cash: 50 } });
  assert.equal(old.stage, 'paint'); assert.equal(old.eco.cash, 50); assert.equal(old.eco.up.vip, 0); assert.ok(Array.isArray(old.decor));
  assert.equal(PARKS[1].locked, true);
});
test('garbage is cleaned and numbers are clamped', () => {
  const s = sanitizeSave({ stage: 'x', eco: { cash: 'NaN', up: { vip: 99 } }, decor: [{ t: 'bench', x: 999, z: 0 }, { t: 'rocket' }], paint: ['#zzz'] });
  assert.equal(s.stage, 'clear'); assert.equal(s.eco.up.vip, 25); assert.equal(s.decor.length, 1); assert.equal(s.decor[0].x, DECK.x1);
  assert.equal(sanitizeSave(null).stage, 'clear'); assert.equal(sanitizeSave('x').v, 1);
});
test('late read merge keeps the further park and the richer numbers', () => {
  const live = defaultSave(); live.eco.cash = 900;
  const stored = defaultSave(); stored.stage = 'done'; stored.decor = [{ t: 'palm', x: 1, z: 9 }];
  const m = mergeLateSave(live, stored); assert.equal(m.stage, 'done'); assert.equal(m.eco.cash, 900); assert.equal(m.decor.length, 1);
});
test('landmark footprints never overlap each other or the coaster track (zero clipping)', () => {
  for (let i = 0; i < LANDMARKS.length; i++) for (let j = i + 1; j < LANDMARKS.length; j++) if (!(LANDMARKS[i].id.startsWith('track') || LANDMARKS[j].id.startsWith('track'))) assert.ok(!boxesOverlap(LANDMARKS[i], LANDMARKS[j]), LANDMARKS[i].id + '/' + LANDMARKS[j].id);
  const T = buildTrack();
  for (let i = 0; i < T.N; i++) {
    const x = T.pos[i * 3], y = T.pos[i * 3 + 1], z = T.pos[i * 3 + 2];
    for (const L of LANDMARKS) {
      if (L.id === 'station' || L.id.startsWith('track')) continue; // built around the track on purpose
      const inside = x > L.x0 - 0.6 && x < L.x1 + 0.6 && z > L.z0 - 0.6 && z < L.z1 + 0.6 && y < L.h + 1;
      assert.ok(!inside, `track sample ${i} hits ${L.id}`);
    }
  }
});
test('decor placement refuses landmarks, the deck edge and other decor', () => {
  const R = () => 1; assert.ok(canPlace(-9, 0, 0.8, [], R)); assert.ok(!canPlace(1, -2.5, 0.8, [], R)); assert.ok(!canPlace(16.9, 0, 0.8, [], R));
  assert.ok(!canPlace(-9, 0.5, 0.8, [{ t: 'bench', x: -9, z: 0 }], R));
});
