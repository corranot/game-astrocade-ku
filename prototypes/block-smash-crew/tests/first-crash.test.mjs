import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as Logic from '../logic.js';
import * as World from '../world.js';

const cfg = JSON.parse(await readFile(new URL('../game_config.json', import.meta.url), 'utf8'));

// A missing state is genuinely new; an older saved object is a returning player, and is never mutated here.
assert.equal(Logic.firstCrashDoneFromSave(null), false);
const oldSave = { level: 0, coins: 123, owned: ['hammer', 'bomb'] };
assert.equal(Logic.firstCrashDoneFromSave(oldSave), true);
assert.deepEqual(oldSave, { level: 0, coins: 123, owned: ['hammer', 'bomb'] });
assert.equal(Logic.firstCrashDoneFromSave({ level: 0, firstCrashDone: false }), false);
assert.equal(Logic.tutorialTargetOnFirstTap(null, true), null);
assert.deepEqual(Logic.tutorialTargetOnFirstTap({ tutorial: { target: { x: 4, y: 1, z: 9 }, hits: 0 } }, true), { type: 'block', x: 4, y: 1, z: 9 });
assert.equal(Logic.tutorialTargetOnFirstTap({ tutorial: { target: { x: 4, y: 1, z: 9 }, hits: 0 } }, false), null);
assert.equal(Logic.tutorialTargetOnFirstTap({ tutorial: { target: { x: 4, y: 1, z: 9 }, hits: 1 } }, true), null);
assert.equal(Logic.shouldShowCrashShare(0.799, 0, 3), false);
assert.equal(Logic.shouldShowCrashShare(0.8, 0, 3), true);
assert.equal(Logic.shouldShowCrashShare(0.2, 3, 3), true);

const intro = World.createWorld(cfg, 0, { firstCrash: true });
assert.ok(intro.tutorial, 'brand-new first level includes its practice tower');
assert.equal(intro.hero.yaw, Math.PI);
assert.equal(intro.tutorial.target.x, Math.floor(cfg.level.W / 2));
assert.equal(intro.tutorial.target.y, 1);
assert.equal(intro.tutorial.tower.z, intro.hero.z - 2, 'tower base is two world blocks ahead');
assert.equal(intro.g.get(intro.tutorial.tower.x, intro.tutorial.tower.height - 1, intro.tutorial.tower.z), intro.ids.star, 'roof star is on the tower');
assert.equal(World.createWorld(cfg, 0).tutorial, null, 'ordinary and returning levels keep their normal layout');
assert.equal(World.createWorld(cfg, 1, { firstCrash: true }).tutorial, null, 'intro is only level zero');

const target = intro.tutorial.target;
const strike = () => {
  assert.equal(World.hitBlock(intro, { type: 'block', ...target }), true);
  const events = [];
  for (let i = 0; i < 12; i++) events.push(...World.step(intro, 0.05));
  return events;
};
const firstEvents = strike();
assert.ok(firstEvents.some((e) => e.type === 'tutorialWobble'), 'first bonk makes the tower wobble');
assert.equal(intro.tutorial.hits, 1);
assert.equal(intro.tutorial.toppled, false);
assert.equal(intro.g.get(target.x, 0, target.z) !== 0, true, 'first bonk leaves the base standing');

const secondEvents = strike();
assert.equal(intro.tutorial.toppled, true, 'second bonk releases the tower');
assert.ok(secondEvents.some((e) => e.type === 'topple'), 'the tower tips using the normal falling-piece physics');
assert.ok(intro.falls.length > 0);

let elapsed = 0;
while (elapsed < 8 && intro.got === 0) {
  World.step(intro, 0.05);
  elapsed += 0.05;
}
assert.equal(intro.got, 1, 'the roof star tumbles down and is collected');
assert.ok(elapsed + 1.2 < 40, 'crash and star arrive comfortably before the 40-second goal');

console.log('first-crash onboarding, save defaults, share threshold, tower physics: ok');
