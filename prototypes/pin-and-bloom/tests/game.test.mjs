// Plays every level without a screen: each `solution` must win, each `bad` order must lose.
import assert from 'node:assert/strict';
import { createWorld, pullPin, step } from '../src/sim.js';
import { LEVELS, SNOW_LEVELS, isNovel, potsToBlame, snowWorldUnlocked } from '../src/levels.js';

const DT = 1 / 60;
function play(level, order) {
  const w = createWorld(level, { gravity: 1800 });
  for (const i of order) {
    pullPin(w, i);
    // wait until the fluid settles, as a player watches it fall before the next pull
    for (let t = 0; t < 6 && w.status === 'playing' && (t < 0.6 || w.moved > 2); t += DT) step(w, DT);
  }
  for (let t = 0; t < 20 && w.status === 'playing'; t += DT) step(w, DT);
  return w;
}

let fails = 0;
assert.equal(LEVELS.length, 60, '40 existing levels plus 20 Snow Garden levels');
assert.equal(SNOW_LEVELS.length, 20);
assert.equal(LEVELS[40].pins.length, 1, 'level 41 introduces snow with a single pin');
assert.ok(LEVELS[40].fluids.some(f => f.type === 3));
LEVELS.forEach((lv, n) => {
  const won = play(lv, lv.solution);
  try {
    assert.equal(won.status, 'won', `level ${n + 1} solution ${lv.solution} -> ${won.status} (${won.reason})`);
    if (n >= 40) { assert.ok(lv.fluids.some(f => f.type === 3), `level ${n + 1} includes snow`); assert.ok(won.snowMelted > 0, `level ${n + 1} thaws snow`); }
  } catch (e) { fails++; console.error(e.message); }
  for (const bad of lv.bad) {
    const w = play(lv, bad);
    try {
      assert.equal(w.status, 'lost', `level ${n + 1} bad order ${bad} -> ${w.status}`);
      const blame = potsToBlame(w); assert.ok(blame.length >= 1 && blame.every(k => k >= 0 && k < lv.pots.length), `level ${n + 1}: miss bubble on a real pot`);
    } catch (e) { fails++; console.error(e.message); }
  }
});
// Novelty checks: new fluids, multi-pot layouts and the new sponge/ice toys are signposted.
try {
  assert.equal(isNovel(0), false);
  assert.equal(isNovel(20), true, 'first sponge level is novel');
  const spongeLevel = LEVELS[20], filtered = play(spongeLevel, spongeLevel.solution), unfiltered = play({ ...spongeLevel, sponge: null }, spongeLevel.solution);
  assert.equal(filtered.status, 'won', 'mud sponge lets the water reach the sprout');
  assert.ok(filtered.sponge.absorbed > 0, 'the sponge actually absorbs mud');
  assert.equal(unfiltered.status, 'lost', 'without the sponge this order dirties the sprout');
  assert.equal(unfiltered.reason, 'mud');
  assert.equal(isNovel(21), true, 'first ice level is novel');
  assert.equal(isNovel(40), true, 'first snow level is novel');
  const legacy = { unlocked: 40, done: Array.from({ length: 40 }, (_, i) => i), stars: Array.from({ length: 40 }, () => 3) }, legacyCopy = structuredClone(legacy);
  assert.equal(snowWorldUnlocked(legacy), true, 'a completed level 40 unlocks Snow Garden in an old save');
  assert.deepEqual(legacy, legacyCopy, 'unlock derivation does not rewrite old progress');
  const iceLevel = LEVELS[21], melted = play(iceLevel, iceLevel.solution), frozen = play({ ...iceLevel, ice: null }, iceLevel.solution);
  assert.equal(melted.status, 'won', 'lava melts the ice gate so water can pass');
  assert.equal(melted.ice.melted, true, 'lava really removes the barrier');
  assert.ok(melted.ice.absorbed >= iceLevel.ice.meltRequired, 'the ice consumes its melting lava');
  assert.notEqual(frozen.status, 'won', 'without melted ice the tutorial route cannot win');
  const steam = createWorld({ ...LEVELS[40], pots: LEVELS[40].pots.map(p => ({ ...p, need: 1 })), fluids: [
    { type: 0, at: new Float32Array([330, 500]) }, { type: 1, at: new Float32Array([340, 500]) }, { type: 3, at: new Float32Array([350, 500]) }
  ] }, { gravity: 1800 });
  step(steam, 1 / 60);
  assert.ok(steam.snowMelted > 0 && steam.type[2] === 0, 'steam from water plus lava melts snow into usable water');
  const firstLava = LEVELS.findIndex(l => l.fluids.some(f => f.type === LEVELS[6].fluids.find(g => !LEVELS.slice(0, 6).some(m => m.fluids.some(h => h.type === g.type)))?.type));
  assert.ok(isNovel(firstLava), 'first level with a new fluid is novel');
  assert.ok(isNovel(LEVELS.findIndex(l => l.pots.length > 1)), 'first two-pot level is novel');
  assert.equal(isNovel(LEVELS.length), false);
} catch (e) { fails++; console.error(e.message); }
console.log(fails ? `FAIL: ${fails}` : `ok: ${LEVELS.length} levels`);
process.exit(fails ? 1 : 0);
