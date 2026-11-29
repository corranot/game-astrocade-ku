// PROTOTYPE - NOT FOR PRODUCTION
// Unit tests of the gift box, little tasks and daily gift rules. Run: node retain.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { boxAdd, boxNeed, newTask, keepTasks, taskAdd, taskNext, dailyGift, takeDaily, dailyNext, cleanRetain, ymdOf } from './retain.js';

const R = JSON.parse(fs.readFileSync(new URL('./game_config.json', import.meta.url), 'utf8')).retain;
const fresh = () => cleanRetain(R, null);

// gift box: the first fills sooner, a fill starts it again from empty, no time or negative time adds nothing
{ const s = fresh(); assert.equal(boxNeed(R, s), R.boxFirstS); assert.equal(boxAdd(R, s, R.boxFirstS - 1), false); assert.equal(boxAdd(R, s, -5), false); assert.equal(boxAdd(R, s, NaN), false);
  assert.equal(s.box, R.boxFirstS - 1); assert.equal(boxAdd(R, s, 1), true);
  assert.equal(s.box, 0); assert.equal(s.boxes, 1); assert.equal(boxNeed(R, s), R.boxEveryS); assert.equal(boxAdd(R, s, R.boxEveryS - 0.5), false); assert.equal(boxAdd(R, s, 0.5), true); }

// tasks: two different kinds on show, counting, payout tiers, always a next one
{ const s = fresh(); keepTasks(R, s); assert.equal(s.tasks.length, 2); assert.notEqual(s.tasks[0].k, s.tasks[1].k);
  assert.deepEqual(s.tasks[0], { k: R.tasks[0].k, n: 0, of: R.tasks[0].of[0], fish: R.taskFish[0] });
  assert.deepEqual(taskAdd(s, 'nothing', 5), []);
  const done = taskAdd(s, s.tasks[0].k, 999); assert.equal(done.length, 1); assert.equal(done[0].n, done[0].of);
  assert.deepEqual(taskAdd(s, done[0].k, 1), [], 'a full task counts no further');
  for (let i = 0; i < 60; i++) { const t = s.tasks[i % 2], nt = taskNext(R, s, t); assert.ok(nt && nt.n === 0 && nt.of > 0 && nt.fish > 0); assert.notEqual(s.tasks[0].k, s.tasks[1].k, 'never two of a kind'); }
  assert.equal(s.tasks[0].fish, R.taskFish[2], 'later tasks pay the top tier');
  assert.equal(taskNext(R, s, { k: 'x' }), null); }
{ const t = newTask(R, 0, R.tasks[0].k); assert.equal(t.k, R.tasks[1].k, 'skips the kind on show'); }
{ const seen = new Set(); const s = fresh(); keepTasks(R, s); for (let i = 0; i < R.tasks.length * 2; i++) { seen.add(s.tasks[0].k); seen.add(s.tasks[1].k); taskNext(R, s, s.tasks[i % 2]); }
  assert.equal(seen.size, R.tasks.length, 'every kind comes round'); }

// daily gift: one a day, seven days round, a missed day loses nothing, a clock turned back pays nothing
{ const s = fresh(); assert.deepEqual(dailyGift(R, s, 20261129), { day: 1, fish: R.dailyFish[0] }); assert.equal(dailyNext(R, s), R.dailyFish[0]);
  assert.deepEqual(takeDaily(R, s, 20261129), { day: 1, fish: R.dailyFish[0] }); assert.equal(takeDaily(R, s, 20261129), null); assert.equal(takeDaily(R, s, 20261128), null);
  assert.equal(dailyNext(R, s), R.dailyFish[1]);
  assert.equal(takeDaily(R, s, 20261205).day, 2, 'days played count, not days in a row');
  for (let d = 3; d <= 7; d++) assert.equal(takeDaily(R, s, 20261205 + d).day, d);
  assert.equal(takeDaily(R, s, 20270101).day, 1, 'after day 7 the strip starts again'); }
assert.equal(ymdOf(new Date(2026, 10, 29, 23, 59)), 20261129);

// stored values are checked; an old save without the part starts fresh
{ const s = cleanRetain(R, { box: 1e9, boxes: -3, taskN: 'x', tasks: [{ k: 'dot', n: 99, of: 3, fish: 2 }, { k: 'bogus', n: 1, of: 1 }, null], dg: { day: 12, ymd: NaN } });
  assert.equal(s.box, R.boxEveryS); assert.equal(s.boxes, 0); assert.equal(s.taskN, 0); assert.deepEqual(s.tasks, [{ k: 'dot', n: 3, of: 3, fish: 2 }]); assert.deepEqual(s.dg, { day: 7, ymd: 0 }); }
assert.deepEqual(cleanRetain(R, undefined), { box: 0, boxes: 0, taskN: 0, tasks: [], dg: { day: 0, ymd: 0 } });
assert.deepEqual(cleanRetain(R, 'junk'), cleanRetain(R, null));
console.log('retain: all ok');
