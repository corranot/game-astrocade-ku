import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { shouldStartChase } from '../js/chase_rules.js';

assert.equal(shouldStartChase(true, false, 'idle'), true,
  'a successful egg catch in open water should summon its biome monster');
assert.equal(shouldStartChase(false, false, 'idle'), false,
  'catches outside open water should not start a sea-monster chase');
assert.equal(shouldStartChase(true, true, 'chase'), false,
  'do not start a second monster while one is already active');
assert.equal(shouldStartChase(true, true, 'sink'), true,
  'a new catch may start a chase after the old monster sinks');

const fish = await readFile(new URL('../js/50_fish.js', import.meta.url), 'utf8');
const start = fish.indexOf('function finishCaught(');
const end = fish.indexOf('function deliverCatch(', start);
assert.ok(start >= 0 && end > start, 'fish module must wire successful catches');
const finishCaught = fish.slice(start, end);
assert.match(finishCaught, /chaseStart\(egg,x,z\)/,
  'every successful catch must pass its water target to the chase starter');
assert.doesNotMatch(finishCaught, /hyp\(/,
  'a cast-distance check must not suppress the chase after the egg is reeled in');

console.log('egg catches trigger the water-monster chase at any cast distance');
