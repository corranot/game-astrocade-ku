// Balance rules: first-run + comeback assist, pity timer, calendar events, funnel milestones.
import assert from 'node:assert';
import { guardScale, FTUE_STEALS, applyPity, nextSinceMut, PITY, eventFor, markFunnel, firstTripSpeed } from '../src/balance.js';

// instant-start movement aid expires after first progress; unrelated to mama movement settings
assert.strictEqual(firstTripSpeed(0, 0, 0), 1.65);
assert.strictEqual(firstTripSpeed(1, 0, 0), 1);
assert.strictEqual(firstTripSpeed(0, 1, 0), 1);

// assist: new players get a slower chase that fades out; losing streaks soften it; switch-off = 1
assert.ok(guardScale(0, 0) < guardScale(1, 0) && guardScale(1, 0) < guardScale(FTUE_STEALS, 0));
assert.strictEqual(guardScale(FTUE_STEALS, 0), 1);
assert.strictEqual(guardScale(50, 1), 1, 'one catch changes nothing');
assert.ok(guardScale(50, 3) < guardScale(50, 2) && guardScale(50, 2) < 1);
assert.strictEqual(guardScale(50, 99), 0.82, 'comeback assist capped');
assert.ok(guardScale(0, 99) >= 0.7, 'never below 70 %');
assert.strictEqual(guardScale(0, 9, false), 1);

// pity: the PITY-th dry hatch is forced Gold; real mutations reset the counter
let since = 0, forced = -1;
for (let i = 0; i < 100 && forced < 0; i++) {
  const m = applyPity(0, since);
  if (m) forced = i;
  since = nextSinceMut(m, since);
}
assert.strictEqual(forced, PITY - 1);
assert.strictEqual(since, 0);
assert.strictEqual(applyPity(3, 99), 3, 'pity never downgrades a better roll');
assert.strictEqual(nextSinceMut(2, 10), 0);

// calendar events (2024-06-01 is a Saturday, 06-05 Wednesday, 06-04 Tuesday)
assert.strictEqual(eventFor(new Date(2024, 5, 1)).coin, 2);
assert.strictEqual(eventFor(new Date(2024, 5, 5)).luck, 2);
assert.deepStrictEqual(eventFor(new Date(2024, 5, 4)), { id: '', coin: 1, luck: 1 });

// funnel: each milestone fires once
let r = markFunnel(0, 'grab');
assert.ok(r.fresh);
r = markFunnel(r.mask, 'grab');
assert.ok(!r.fresh);
assert.ok(!markFunnel(0, 'nope').fresh);
console.log('balance tests passed');
