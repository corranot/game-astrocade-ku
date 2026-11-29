// PROTOTYPE - NOT FOR PRODUCTION
// Unit tests of the gift box, little tasks and daily gift rules. Run: node retain.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { boxAdd, boxNeed, boxFill, newTask, keepTasks, taskAdd, taskNext, dailyGift, takeDaily, dailyNext, cleanRetain, mergeRetain } from './retain.js';

const R = JSON.parse(fs.readFileSync(new URL('./game_config.json', import.meta.url), 'utf8')).retain;
const fresh = () => cleanRetain(R, null);

// gift box: the first fills sooner, a full box waits (ready) and does not fill on, no time runs backwards
{ const s = fresh(); assert.equal(boxNeed(R, s), R.boxFirstS); assert.equal(boxAdd(R, s, -5), false); assert.equal(boxAdd(R, s, NaN), false); assert.equal(s.box, 0);
  assert.equal(boxAdd(R, s, R.boxFirstS - 1), false); assert.ok(boxFill(R, s) > 0.9 && boxFill(R, s) < 1); assert.equal(boxAdd(R, s, 1), true);
  assert.equal(s.ready, true); assert.equal(boxFill(R, s), 1); assert.equal(boxAdd(R, s, 999), false, 'a waiting box does not fill on'); assert.equal(s.boxes, 1);
  s.ready = false; assert.equal(s.box, 0); assert.equal(boxNeed(R, s), R.boxEveryS); assert.equal(boxAdd(R, s, R.boxEveryS - 0.5), false); assert.equal(boxAdd(R, s, 0.5), true); }

// tasks: two different kinds on show, counting, payout tiers, always a next one
{ const s = fresh(); keepTasks(R, s); assert.equal(s.tasks.length, 2); assert.notEqual(s.tasks[0].k, s.tasks[1].k);
  assert.deepEqual(s.tasks[0], { k: R.tasks[0].k, n: 0, of: R.tasks[0].of[0], coins: R.taskCoins[0] });
  assert.deepEqual(taskAdd(s, 'nothing', 5), []); assert.deepEqual(taskAdd(s, s.tasks[0].k, 0), []);
  const done = taskAdd(s, s.tasks[0].k, 99); assert.equal(done.length, 1); assert.equal(done[0].n, done[0].of);
  assert.deepEqual(taskAdd(s, done[0].k, 1), [], 'a full task counts no further');
  for (let i = 0; i < 60; i++) { const t = s.tasks[i % 2], nt = taskNext(R, s, t); assert.ok(nt && nt.n === 0 && nt.of > 0 && nt.coins > 0); assert.notEqual(s.tasks[0].k, s.tasks[1].k, 'never two of a kind'); }
  assert.equal(s.tasks[0].coins, R.taskCoins[2], 'later tasks pay the top tier');
  assert.equal(taskNext(R, s, { k: 'x' }), null); }
{ const t = newTask(R, 0, R.tasks[0].k); assert.equal(t.k, R.tasks[1].k, 'skips the kind on show'); }

// daily gift: seven days round, days played count (no streak to lose)
{ const s = fresh(); assert.deepEqual(dailyGift(R, s), { day: 1, coins: R.dailyCoins[0] }); assert.equal(dailyNext(R, s), R.dailyCoins[0]);
  assert.deepEqual(takeDaily(R, s), { day: 1, coins: R.dailyCoins[0] }); assert.equal(dailyNext(R, s), R.dailyCoins[1]);
  for (let d = 2; d <= 7; d++) assert.equal(takeDaily(R, s).day, d);
  assert.equal(dailyNext(R, s), R.dailyCoins[0]); assert.equal(takeDaily(R, s).day, 1, 'after day 7 the strip starts again'); }

// stored values are checked; an old save without the part starts fresh
{ const s = cleanRetain(R, { box: 1e9, boxes: -3, ready: 'yes', taskN: 'x', tasks: [{ k: 'cup', n: 99, of: 3, coins: 15 }, { k: 'bogus', n: 1, of: 1 }, null], day: 12 });
  assert.equal(s.box, R.boxEveryS); assert.equal(s.boxes, 0); assert.equal(s.ready, false); assert.equal(s.taskN, 0); assert.deepEqual(s.tasks, [{ k: 'cup', n: 3, of: 3, coins: 15 }]); assert.equal(s.day, 7);
  assert.deepEqual(cleanRetain(R, undefined), { box: 0, boxes: 0, ready: false, taskN: 0, tasks: [], day: 0 }); }

// a late save: the stored part leads, play before it arrived counts on top
{ const stored = { box: 30, boxes: 2, ready: false, taskN: 4, tasks: [{ k: 'star', n: 1, of: 6, coins: 25 }, { k: 'top', n: 0, of: 6, coins: 25 }], day: 3 };
  const mine = fresh(); keepTasks(R, mine); taskAdd(mine, 'star', 2); mine.box = 10;
  const m = mergeRetain(R, stored, mine); assert.equal(m.box, 30); assert.equal(m.boxes, 2); assert.equal(m.day, 3); assert.equal(m.taskN, 4); assert.equal(m.tasks[0].n, 3);
  const m2 = mergeRetain(R, null, mine); assert.equal(m2.tasks.length, 2); assert.equal(m2.tasks[1].n, 2, 'with nothing stored, play so far stays'); }
console.log('retain: all ok');
