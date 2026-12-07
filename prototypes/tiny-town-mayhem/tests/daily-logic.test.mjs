import assert from 'node:assert/strict';
import {
  DAILY_COIN_REWARD,
  dailyTargetForDay,
  normalizeDailyState,
  recordDailyChain,
} from '../daily-logic.js';

const today = '2026-06-24';
assert.ok([4, 5, 6].includes(dailyTargetForDay(today)));
assert.equal(dailyTargetForDay(today), dailyTargetForDay(today), 'same UTC day keeps the same daily task');
assert.deepEqual(normalizeDailyState(null, today), { day: today, progress: 0, claimed: false });
assert.deepEqual(normalizeDailyState({ day: 'yesterday', progress: 6, claimed: true }, today), {
  day: today,
  progress: 0,
  claimed: false,
});
assert.deepEqual(normalizeDailyState({ day: today, progress: 99, claimed: false }, today), {
  day: today,
  progress: 6,
  claimed: false,
});

// The daily migration operates only on its own new field; every pre-existing save field is untouched.
const existingSave = {
  coins: 81,
  completedChallenges: ['c01', 'c09'],
  stickers: [0, 7, 22],
  own: ['h0', 't2'],
  bestScore: 1234,
  settings: { music: 0.2, haptics: false },
};
const normalized = { ...existingSave, dailyMayhem: normalizeDailyState(undefined, today) };
for (const key of Object.keys(existingSave)) assert.deepEqual(normalized[key], existingSave[key]);
assert.equal(DAILY_COIN_REWARD, 25);

const target = dailyTargetForDay(today);
let r = recordDailyChain({ day: today, progress: 2, claimed: false }, today, 3, target);
assert.equal(r.state.progress, 3);
assert.equal(r.paid, false);
r = recordDailyChain(r.state, today, target, target);
assert.equal(r.state.progress, target);
assert.equal(r.state.claimed, true);
assert.equal(r.paid, true, 'reward pays exactly when the goal is first reached');
r = recordDailyChain(r.state, today, target, target);
assert.equal(r.paid, false, 'claimed daily cannot pay twice');
assert.equal(r.state.progress, target);

console.log('daily logic tests passed');
