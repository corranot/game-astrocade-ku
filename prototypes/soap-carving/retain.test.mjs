// PROTOTYPE - NOT FOR PRODUCTION
// Unit tests of the gift box, little tasks and daily gift rules. Run: node retain.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { boxAdd, boxNeed, newTask, keepTasks, taskAdd, taskNext, dailyGift, takeDaily, dailyNext, cleanRetain } from './retain.js';

const R = JSON.parse(fs.readFileSync(new URL('./game_config.json', import.meta.url), 'utf8')).retain;
const fresh = () => cleanRetain(R, null);

// gift box: the first fills sooner, a fill starts it again from empty
{ const s = fresh(); assert.equal(boxNeed(R, s), R.boxFirstS); assert.equal(boxAdd(R, s, R.boxFirstS - 1), false); assert.equal(boxAdd(R, s, 1), true);
  assert.equal(s.box, 0); assert.equal(s.boxes, 1); assert.equal(boxNeed(R, s), R.boxEveryS); assert.equal(boxAdd(R, s, R.boxEveryS - 0.5), false); assert.equal(boxAdd(R, s, 0.5), true); }

// tasks: two different kinds on show, counting, payout tiers, always a next one
{ const s = fresh(); keepTasks(R, s); assert.equal(s.tasks.length, 2); assert.notEqual(s.tasks[0].k, s.tasks[1].k);
  assert.deepEqual(s.tasks[0], { k: R.tasks[0].k, n: 0, of: R.tasks[0].of[0], coins: R.taskCoins[0] });
  assert.deepEqual(taskAdd(s, 'nothing', 5), []);
  const done = taskAdd(s, s.tasks[0].k, 99); assert.equal(done.length, 1); assert.equal(done[0].n, done[0].of);
  assert.deepEqual(taskAdd(s, done[0].k, 1), [], 'a full task counts no further');
  for (let i = 0; i < 40; i++) { const t = s.tasks[i % 2], nt = taskNext(R, s, t); assert.ok(nt && nt.n === 0 && nt.of > 0 && nt.coins > 0); assert.notEqual(s.tasks[0].k, s.tasks[1].k, 'never two of a kind'); }
  assert.equal(s.tasks[0].coins, R.taskCoins[2], 'later tasks pay the top tier');
  assert.equal(taskNext(R, s, { k: 'x' }), null); }
{ const t = newTask(R, 0, R.tasks[0].k); assert.equal(t.k, R.tasks[1].k, 'skips the kind on show'); }

// daily gift: one a day, seven days round, a missed day loses nothing, a clock turned back pays nothing
{ const s = fresh(); assert.deepEqual(dailyGift(R, s, 20261129), { day: 1, coins: R.dailyCoins[0] }); assert.equal(dailyNext(R, s), R.dailyCoins[0]);
  assert.deepEqual(takeDaily(R, s, 20261129), { day: 1, coins: R.dailyCoins[0] }); assert.equal(takeDaily(R, s, 20261129), null); assert.equal(takeDaily(R, s, 20261128), null);
  assert.equal(dailyNext(R, s), R.dailyCoins[1]);
  assert.equal(takeDaily(R, s, 20261205).day, 2, 'days played count, not days in a row');
  for (let d = 3; d <= 7; d++) assert.equal(takeDaily(R, s, 20261205 + d).day, d);
  assert.equal(takeDaily(R, s, 20270101).day, 1, 'after day 7 the strip starts again'); }

// stored values are checked
{ const s = cleanRetain(R, { box: 1e9, boxes: -3, taskN: 'x', tasks: [{ k: 'soap', n: 99, of: 3, coins: 15 }, { k: 'bogus', n: 1, of: 1 }, null], dg: { day: 12, ymd: NaN } });
  assert.equal(s.box, R.boxEveryS); assert.equal(s.boxes, 0); assert.equal(s.taskN, 0); assert.deepEqual(s.tasks, [{ k: 'soap', n: 3, of: 3, coins: 15 }]); assert.deepEqual(s.dg, { day: 7, ymd: 0 }); }
console.log('retain: all ok');

// the week: Monday starts it, the board and the album start again then
{ const { weekOf, dayOfWeek, weekRoll, setAdd, todaySoap } = await import('./retain.js');
  assert.equal(weekOf(20261130), 20261130, 'Mon 30 Nov 2026'); assert.equal(weekOf(20261206), 20261130, 'Sun 6 Dec'); assert.equal(weekOf(20261207), 20261207);
  assert.equal(weekOf(20270101), 20261228, 'across the year'); assert.equal(dayOfWeek(20261130), 0); assert.equal(dayOfWeek(20261206), 6);
  const s = fresh(); assert.deepEqual(s.set, { n: 0 }); assert.deepEqual(s.wk, { id: 0, days: 0, stars: 0 });
  for (let i = 0; i < R.setLen - 1; i++) assert.equal(setAdd(R, s, 20261201, 3), null);
  assert.deepEqual(setAdd(R, s, 20261201, 2), { first: true, coins: R.setCoins }, 'fifth soap: today\'s soap');
  assert.equal(s.set.n, 0); assert.equal(s.wk.days, 1 << 1); assert.equal(s.wk.stars, 3 * (R.setLen - 1) + 2);
  for (let i = 0; i < R.setLen - 1; i++) setAdd(R, s, 20261201, 1);
  assert.deepEqual(setAdd(R, s, 20261201, 1), { first: false, coins: R.setMoreCoins }, 'a second set the same day');
  setAdd(R, s, 20261207, 3); assert.deepEqual(s.wk, { id: 20261207, days: 0, stars: 3 }, 'a new week: stars and album start again'); assert.equal(s.set.n, 1, 'the set carries over');
  weekRoll(s, 20261207); assert.equal(s.wk.stars, 3, 'same week: nothing lost');
  const ids = ['a', 'b', 'c'], ms = ['x', 'y']; assert.deepEqual(todaySoap(ids, ms, 20261201), todaySoap(ids, ms, 20261201), 'same day, same soap');
  const seen = new Set(); for (let d = 1; d <= 28; d++) { const t = todaySoap(ids, ms, 20261200 + d); assert.ok(ids.includes(t.shape) && ms.includes(t.marble)); seen.add(t.shape + t.marble); } assert.ok(seen.size >= 5, 'days differ');
  const c = cleanRetain(R, { set: { n: 99 }, wk: { id: 'x', days: 999, stars: -4 } }); assert.deepEqual(c.set, { n: R.setLen - 1 }); assert.deepEqual(c.wk, { id: 0, days: 127, stars: 0 }); }
console.log('retain: week, set and today\'s soap ok');
