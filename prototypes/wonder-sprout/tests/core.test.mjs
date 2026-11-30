// Unit tests for the pure game logic. Run: node tests/core.test.mjs
import assert from 'node:assert/strict';
import { validateState, freshState, readConfig, frameDt } from '../m0-orchestrator.js';
import { launchVelocity, isSweet, stepBody, collide, classifyTouch } from '../m3-physics-gameplay.js';
import { landmarkCost, evolveCost, rollSpecies, offlineGems, comboBonus, gardenStars } from '../m4-kingdom-critters.js';
import { goalAt } from '../m7-garden-goals.js';
import cfgJson from '../game_config.json' with { type: 'json' };

const P = cfgJson.physics, E = cfgJson.economy, R = cfgJson.rhythm;
let n = 0; const t = (name, fn) => { fn(); n++; };

t('damaged saves never crash and get clamped', () => {
  const s = validateState({ schemaVersion: 1, starGems: -5, critters: [{ id: 'x' }], heroId: 99, eggs: [{ kind: 'bogus' }, { kind: 'meadow', warm: NaN }] }, 1000);
  assert.equal(s.starGems, 0); assert.equal(s.critters.length, 1); assert.equal(s.heroId, s.critters[0].id);
  assert.deepEqual(s.eggs, [{ kind: 'meadow', warm: 0, taps: 0 }]);
  assert.equal(validateState(null, 0).schemaVersion, 1);
  const f = freshState(5); assert.deepEqual(validateState(JSON.parse(JSON.stringify(f)), 5).landmarks, f.landmarks);
});
t('config merge keeps defaults', () => { const c = readConfig({ a: { x: 1, y: 2 } }, { a: { y: 3 } }); assert.deepEqual(c.a, { x: 1, y: 3 }); });
t('frame dt is clamped', () => { assert.equal(frameDt(5), 0.05); assert.equal(frameDt(-1), 0); assert.equal(frameDt(NaN), 0); });
t('launch flies opposite the pull and is capped', () => {
  const v = launchVelocity(0, 1000, P); assert.ok(v.vy < 0); assert.ok(Math.hypot(v.vx, v.vy) <= P.maxSpeed + 1e-6);
});
t('tap vs drag', () => { assert.equal(classifyTouch(2, 100, true, P), 'tap'); assert.equal(classifyTouch(40, 100, true, P), 'drag'); assert.equal(classifyTouch(2, 100, false, P), 'drag'); });
t('ring sweet spot at end of period', () => { assert.ok(isSweet(R.period * 0.99, R)); assert.ok(!isSweet(R.period * 0.5, R)); });
t('body bounces inside the box', () => {
  const b = { x: 50, y: 500, vx: -2000, vy: 0, r: 30 }; const w = stepBody(b, 0.05, { l: 36, r: 684, t: 140, b: 968 }, P);
  assert.equal(w, 1); assert.ok(b.vx > 0); assert.ok(b.x >= 66);
});
t('collide pushes out and reflects', () => { const b = { x: 0, y: 50, vx: 0, vy: -100, r: 30 }; assert.ok(collide(b, 0, 0, 40, 1)); assert.ok(b.vy > 0); assert.equal(b.y, 70); });
t('economy formulas', () => {
  assert.equal(landmarkCost(0, E).gems, E.landmarkGems); assert.ok(landmarkCost(1, E).gems > landmarkCost(0, E).gems);
  assert.equal(evolveCost(3, 'fox', E), Infinity); assert.equal(rollSpecies('meadow', () => 0.9, 0), 'bunny');
  assert.equal(offlineGems(30, E, true), 0); assert.equal(offlineGems(1e9, E, true), Math.floor(E.offlineCapHours * 3600 * E.ferrisGemsPerSec * E.offlineShare));
  assert.equal(comboBonus(100), 2); assert.equal(gardenStars(99), 9);
});
t('goals cycle and grow', () => { const a = goalAt(0, E), b = goalAt(8, E); assert.equal(a.ev, b.ev); assert.ok(b.n > a.n); assert.ok(goalAt(5, E).egg); });
console.log(`ok ${n} tests`);
