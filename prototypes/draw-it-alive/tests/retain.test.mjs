// PROTOTYPE - NOT FOR PRODUCTION
// Unit tests of the little tasks and daily gift rules. Run: node tests/retain.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { newTask, keepTasks, taskAdd, taskNext, dailyGift, takeDaily, dailyNext, cleanRetain } from '../retain.js';

const cfg = JSON.parse(fs.readFileSync(new URL('../game_config.json', import.meta.url), 'utf8')), R = cfg.retain;
const fresh = () => cleanRetain(R, null);

// tasks: two different kinds on show, counting, payout tiers, always a next one
{ const s = fresh(); keepTasks(R, s); assert.equal(s.tasks.length, 2); assert.notEqual(s.tasks[0].k, s.tasks[1].k);
  assert.deepEqual(s.tasks[0], { k: R.tasks[0].k, n: 0, of: R.tasks[0].of[0], drops: R.taskDrops[0] });
  assert.deepEqual(taskAdd(s, 'nothing', 5), []);
  const done = taskAdd(s, s.tasks[0].k, 99); assert.equal(done.length, 1); assert.equal(done[0].n, done[0].of);
  assert.deepEqual(taskAdd(s, done[0].k, 1), [], 'a full task counts no further');
  for (let i = 0; i < 40; i++) { const t = s.tasks[i % 2], nt = taskNext(R, s, t); assert.ok(nt && nt.n === 0 && nt.of > 0 && nt.drops > 0); assert.notEqual(s.tasks[0].k, s.tasks[1].k, 'never two of a kind'); }
  assert.equal(s.tasks[0].drops, R.taskDrops[2], 'later tasks pay the top tier');
  assert.equal(taskNext(R, s, { k: 'x' }), null); }
{ const t = newTask(R, 0, R.tasks[0].k); assert.equal(t.k, R.tasks[1].k, 'skips the kind on show'); }

// daily gift: one a day, seven days round, a missed day loses nothing, a clock turned back pays nothing
{ const s = fresh(); assert.deepEqual(dailyGift(R, s, 20261129), { day: 1, drops: R.dailyDrops[0] }); assert.equal(dailyNext(R, s), R.dailyDrops[0]);
  assert.deepEqual(takeDaily(R, s, 20261129), { day: 1, drops: R.dailyDrops[0] }); assert.equal(takeDaily(R, s, 20261129), null); assert.equal(takeDaily(R, s, 20261128), null);
  assert.equal(dailyNext(R, s), R.dailyDrops[1]);
  assert.equal(takeDaily(R, s, 20261205).day, 2, 'days played count, not days in a row');
  for (let d = 3; d <= 7; d++) assert.equal(takeDaily(R, s, 20261205 + d).day, d);
  assert.equal(takeDaily(R, s, 20270101).day, 1, 'after day 7 the strip starts again'); }
assert.equal(R.dailyDrops.length, 7);

// stored values are checked
{ const s = cleanRetain(R, { taskN: 'x', tasks: [{ k: R.tasks[0].k, n: 99, of: 3, drops: 2 }, { k: 'bogus', n: 1, of: 1 }, null], dg: { day: 12, ymd: NaN } });
  assert.equal(s.taskN, 0); assert.deepEqual(s.tasks, [{ k: R.tasks[0].k, n: 3, of: 3, drops: 2 }]); assert.deepEqual(s.dg, { day: 7, ymd: 0 }); }

// every language has every string English has, and each task kind has its word
for (const [l, m] of Object.entries(cfg.strings)) for (const k of Object.keys(cfg.strings.en)) assert.ok(typeof m[k] === 'string' && m[k].length, `${l} lacks "${k}"`);
for (const t of R.tasks) assert.ok(cfg.strings.en['t_' + t.k], 'no word for task ' + t.k);
console.log('retain: all ok');
