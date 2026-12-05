// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { newEconomy, buyUpgrade, buyDecor, upgradeCost, rating, ticketFee, guestCap, earn, liangBarsky, firstBlock, detour, TOTAL_UPGRADE_COST, MAX_LEVEL, offlineEarnings, coasterSpeed, DECOR, MAX_DECOR, START_CASH } from '../economy.js';

test('catalogue and upgrade sink match the design', () => {
  assert.equal(DECOR.length, 10); assert.equal(TOTAL_UPGRADE_COST, 3650); assert.equal(START_CASH, 100);
  assert.deepEqual(DECOR.map((d) => d.price), [45, 35, 60, 90, 75, 40, 30, 110, 140, 120]);
});
test('upgrades cost, level and max out', () => {
  const e = newEconomy(); e.cash = 5000;
  for (let i = 0; i < 3; i++) assert.ok(buyUpgrade(e, 'vip').ok);
  assert.equal(upgradeCost(e, 'vip'), 930);
  assert.equal(e.cash, 5000 - 1000); assert.equal(ticketFee(e), 27); assert.equal(guestCap(e, 5), 20);
  const p = newEconomy(); p.cash = 10; assert.deepEqual(buyUpgrade(p, 'coaster'), { ok: false, reason: 'cash', need: 200 });
});
test('decor purchase respects cash and the cap; rating grows and clamps', () => {
  const e = newEconomy(), list = [];
  assert.ok(buyDecor(e, list, 'bench').ok); assert.equal(e.cash, START_CASH - 35);
  assert.equal(buyDecor(e, list, 'nope').ok, false);
  const full = new Array(MAX_DECOR).fill({ t: 'bench' }); assert.equal(buyDecor(e, full, 'bench').reason, 'full');
  assert.equal(rating([], newEconomy()), 2);
  assert.ok(rating([{ t: 'bench' }, { t: 'palm' }], newEconomy()) > 2.5);
  assert.equal(rating(full.concat(DECOR.map((d) => ({ t: d.id }))), { up: { coaster: 3, stalls: 3, vip: 3 } }), 5);
});
test('golden rush doubles income', () => {
  const e = newEconomy(); assert.equal(earn(e, 15, true), 30); assert.equal(e.earned, 30);
});
test('Liang-Barsky clipping and detours route around boxes', () => {
  const box = { x0: -1, z0: -1, x1: 1, z1: 1 };
  assert.deepEqual(liangBarsky(-2, 0, 2, 0, box), [0.25, 0.75]);
  assert.equal(liangBarsky(-2, 3, 2, 3, box), null);
  const b = firstBlock(-3, 0, 3, 0, [box]); assert.equal(b, box);
  const c = detour(-3, 0, 3, 0, box); assert.ok(Math.abs(c.x) > 1 && Math.abs(c.z) > 1);
  assert.equal(firstBlock(-3, 0, 3, 0, []), null);
});
test('upgrades stay a sink past level 3 (D8-D30) and coaster speed stays rideable', () => {
  const e = newEconomy(); e.cash = 1e9; let last = 0;
  for (let lv = 0; lv < MAX_LEVEL; lv++) { const c = upgradeCost(e, 'coaster'); assert.ok(c > last); last = c; assert.ok(buyUpgrade(e, 'coaster').ok); }
  assert.equal(upgradeCost(e, 'coaster'), null); assert.equal(coasterSpeed(e), 1.3);
  let sum = 0; const f = newEconomy(); f.cash = 1e12; for (const id of ['coaster', 'stalls', 'vip']) while (upgradeCost(f, id) !== null) sum += buyUpgrade(f, id).cost;
  assert.ok(sum > 3e6, 'total sink ' + sum); // far past the 25-30 min of the old 3,650 ceiling
  const v = newEconomy(); v.up.vip = 5; assert.equal(ticketFee(v), 35);
});
test('offline earnings pay a capped share for time away', () => {
  const e = newEconomy();
  assert.equal(offlineEarnings(e, 60), 0); assert.equal(offlineEarnings(e, NaN), 0);
  assert.equal(offlineEarnings(e, 3600), Math.round((3600 / 3.2) * 12 * 0.25));
  assert.equal(offlineEarnings(e, 48 * 3600), offlineEarnings(e, 8 * 3600));
});
