import assert from 'node:assert/strict';
import { advanceWelcomePounce, mergePlayerSave } from '../welcome-logic.mjs';

const max = 100;
let state = { hits: 0, combo: 0, comboRemaining: 0, purr: 0 };
state = advanceWelcomePounce(state, max);
assert.deepEqual(state, { hits: 1, combo: 1, comboRemaining: 10, purr: 34 });
state = advanceWelcomePounce(state, max);
assert.equal(state.combo, 2);
assert.equal(state.purr, 68);
state = advanceWelcomePounce(state, max);
assert.equal(state.combo, 3);
assert.equal(state.purr, 100, 'three first-play pounces fill, but do not change, the meter threshold');
assert.equal(state.hits, 3);

const restarted = advanceWelcomePounce({ hits: 2, combo: 2, comboRemaining: 0, purr: 99 }, max);
assert.equal(restarted.combo, 1, 'a timed-out combo starts over');
assert.equal(restarted.purr, 100, 'the welcome boost clamps at the configured meter maximum');
assert.equal(advanceWelcomePounce({ hits: 0, combo: 0, comboRemaining: 0, purr: 0 }, 101).purr, 34);

const defaults = { v: 1, stars: 0, muted: false, introZoomiesClaimed: true };
const legacy = mergePlayerSave(defaults, { v: 1, stars: 842, muted: true, legacyNote: 'keep me' }, 3);
assert.deepEqual(legacy.state, { v: 1, stars: 845, muted: true, introZoomiesClaimed: true, legacyNote: 'keep me' });
assert.equal(legacy.hasSave, true);
const fresh = mergePlayerSave(defaults, null);
assert.equal(fresh.state.introZoomiesClaimed, false, 'only an empty save slot gets onboarding');
assert.equal(fresh.state.stars, 0);
assert.equal(mergePlayerSave(defaults, {}).state.introZoomiesClaimed, false, 'an empty host stub also counts as a new save');
const resumed = mergePlayerSave(defaults, { v: 1, stars: 12, muted: false, introZoomiesClaimed: false });
assert.equal(resumed.state.stars, 12);
assert.equal(resumed.state.introZoomiesClaimed, false, 'an interrupted first-play boost resumes without resetting stars');
console.log('welcome-logic: ok');
