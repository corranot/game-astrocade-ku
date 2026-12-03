// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { newRetention, vaultStatus, claimVault, rushOn, dailyTasks, ensureTasks, bumpTask, STREAK_CASH, RUSH_MS } from '../retention.js';

const D = (s) => Date.parse(s);
test('first vault is ready and grants day 1 cash plus a 5 minute rush', () => {
  const r = newRetention(), now = D('2026-12-02T10:00:00Z');
  const c = claimVault(r, now); assert.equal(c.cash, STREAK_CASH[0]); assert.equal(c.streak, 1);
  assert.ok(rushOn(r, now + RUSH_MS - 1)); assert.ok(!rushOn(r, now + RUSH_MS));
  assert.equal(claimVault(r, now + 3600e3), null);
});
test('vault reopens on the next UTC day or after 16 h, whichever first', () => {
  const r = newRetention(); claimVault(r, D('2026-12-02T23:00:00Z'));
  assert.ok(vaultStatus(r, D('2026-12-03T00:00:01Z')).ready, 'next UTC day');
  const q = newRetention(); claimVault(q, D('2026-12-02T01:00:00Z'));
  assert.ok(!vaultStatus(q, D('2026-12-02T16:59:00Z')).ready); assert.ok(vaultStatus(q, D('2026-12-02T17:00:00Z')).ready, '16 h');
});
test('streak counts consecutive days, resets after a gap, awards gold on day 7 once', () => {
  const r = newRetention(); let gold = 0;
  for (let d = 1; d <= 8; d++) { const c = claimVault(r, D(`2026-12-${String(d).padStart(2, '0')}T12:00:00Z`)); if (c.gold) gold++; if (d === 7) assert.equal(c.cash, 1500); }
  assert.equal(r.streak, 1, 'wraps after 7'); assert.equal(gold, 1);
  claimVault(r, D('2026-12-12T12:00:00Z')); assert.equal(r.streak, 1, 'gap resets');
});
test('a clock set backwards never pays', () => {
  const r = newRetention(); claimVault(r, D('2026-12-05T12:00:00Z'));
  assert.equal(vaultStatus(r, D('2026-12-01T12:00:00Z')).ready, false);
});
test('daily tasks are 3 distinct, deterministic per seed, and track progress', () => {
  const a = dailyTasks('20261202'), b = dailyTasks('20261202'), c = dailyTasks('20261203');
  assert.deepEqual(a, b); assert.equal(new Set(a.map((t) => t.id)).size, 3); assert.notDeepEqual(a.map((t) => t.id + t.n), c.map((t) => t.id + t.n));
  const r = newRetention(); ensureTasks(r, D('2026-12-02T08:00:00Z'));
  const t = r.tasks[0]; const done = bumpTask(r, t.id, t.n); assert.equal(done.length, 1); assert.equal(bumpTask(r, t.id, 1).length, 0);
  assert.equal(ensureTasks(r, D('2026-12-02T20:00:00Z')), false); assert.equal(ensureTasks(r, D('2026-12-03T00:00:00Z')), true);
});
test('vault streak shown resets to zero after a missed day (dots match the day-1 reward)', async () => {
  const { streakShown } = await import('../retention.js');
  const r = newRetention(); claimVault(r, D('2026-12-01T10:00:00Z')); claimVault(r, D('2026-12-02T10:00:00Z'));
  assert.equal(streakShown(r, D('2026-12-03T10:00:00Z')), 2, 'yesterday claimed: streak kept');
  assert.equal(streakShown(r, D('2026-12-05T10:00:00Z')), 0, 'a day missed: no dots lit');
});
