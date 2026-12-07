import assert from 'node:assert/strict';
import { isFreshPlayer, withStarterNestsNearHome } from '../src/logic/first-play.js';
import { pickGuideTarget } from '../src/logic/guide.js';

assert.equal(isFreshPlayer(null), true);
assert.equal(isFreshPlayer({ prefs: { snowfall: false } }), true);
assert.equal(isFreshPlayer({ coins: 20, tutorial: true }), false);
assert.equal(isFreshPlayer({ tutorial: false }), false);
assert.equal(isFreshPlayer({ home: [1], coins: 0 }), false);
assert.equal(isFreshPlayer({ coins: 0, home: [], pets: [], tutorial: true }), true);

const cfg = { settings: { snowfall: false }, world: { nests: [{ x: 9, z: 9, tier: 1 }, { x: -9, z: -9, tier: 0 }, { x: 1, z: 2, tier: 2 }] } };
const seeded = withStarterNestsNearHome(cfg);
assert.deepEqual(seeded.world.nests.map(({ x, z }) => [x, z]), [[-3.5, 34.5], [3.5, 34.5], [1, 2]]);
assert.equal(seeded.world.nests[0].timer, 0);
assert.deepEqual(cfg.world.nests.map(({ x, z }) => [x, z]), [[9, 9], [-9, -9], [1, 2]], 'existing creator config must not mutate');

const target = pickGuideTarget({ px: 0, pz: 0, carried: 1, home: { x: 0, z: 38 }, eggs: [], guards: [], preferred: seeded.world.nests[1], preferWhileCarrying: true });
assert.equal(target.kind, 'egg');
assert.deepEqual([target.x, target.z], [3.5, 34.5]);
console.log('first-play tests passed');
