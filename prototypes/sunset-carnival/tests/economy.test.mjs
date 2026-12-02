// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { newEconomy, buyUpgrade, buyDecor, upgradeCost, rating, ticketFee, guestCap, earn, liangBarsky, firstBlock, detour, TOTAL_UPGRADE_COST, DECOR, MAX_DECOR, START_CASH } from '../economy.js';

test('catalogue and upgrade sink match the design', () => {
  assert.equal(DECOR.length, 10); assert.equal(TOTAL_UPGRADE_COST, 3650); assert.equal(START_CASH, 400);
  assert.deepEqual(DECOR.map((d) => d.price), [45, 35, 60, 90, 75, 40, 30, 110, 140, 120]);
});
test('upgrades cost, level and max out', () => {
  const e = newEconomy(); e.cash = 5000;
  for (let i = 0; i < 3; i++) assert.ok(buyUpgrade(e, 'vip').ok);
  assert.equal(upgradeCost(e, 'vip'), null); assert.equal(buyUpgrade(e, 'vip').reason, 'max');
  assert.equal(e.cash, 5000 - 1000); assert.equal(ticketFee(e), 27); assert.equal(guestCap(e, 5), 20);
  const p = newEconomy(); p.cash = 10; assert.deepEqual(buyUpgrade(p, 'coaster'), { ok: false, reason: 'cash', need: 200 });
});
test('decor purchase respects cash and the cap; rating grows and clamps', () => {
  const e = newEconomy(), list = [];
  assert.ok(buyDecor(e, list, 'bench').ok); assert.equal(e.cash, 365);
  assert.equal(buyDecor(e, list, 'nope').ok, false);
  const full = new Array(MAX_DECOR).fill({ t: 'bench' }); assert.equal(buyDecor(e, full, 'bench').reason, 'full');
  assert.equal(rating([], newEconomy()), 1);
  assert.ok(rating([{ t: 'bench' }, { t: 'palm' }], newEconomy()) > 1.5);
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
