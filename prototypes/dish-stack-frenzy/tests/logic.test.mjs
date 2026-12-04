// PROTOTYPE - NOT FOR PRODUCTION
// Node unit tests for Dish Stack Frenzy's pure modules: rules, wobble, economy, progression, save repair and strings.
// Run: node --test prototypes/dish-stack-frenzy/tests/logic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CFG, DISHES, KITCHENS, LANGS, SETS, UPGRADES, mergeCfg, mult } from '../dsf-config.js';
import {
  LOWER, SLOTS, createShift, deliver, dropStack, makeRng, makeWave, minTrips, rackLeft, stackHeight, stackValue, startFever,
  stepShift, tapSlot, loadStars
} from '../dsf-logic.js';
import {
  buyOrEquipSet, buyUpgrade, bumpDaily, claimVault, createState, dateKey, ensureDaily, mergeLateSave, nextKitchen, playerMods,
  prevKey, rollWeek, sanitize, setKitchen, tickFrenzy, unlockKitchen, unlockVault, upgradeCost, vaultReward, vaultStatus, weekKey
} from '../dsf-progress.js';
import { STRINGS, T, detectLang, setLang } from '../dsf-strings.js';

const mods0 = () => playerMods(createState());
const never = () => 0.999; // rng that never triggers the magnet
const ev = {};
const tick = (sh, mods, sec) => { let spills = 0; for (let i = 0; i < Math.round(sec * 60); i++) { stepShift(sh, 1 / 60, mods, ev); if (ev.spill) spills++; } return spills; };
const firstShift = (mods = mods0()) => createShift({ kitchen: 1, no: 1, first: true, mods, rnd: makeRng(1) });
const slotsOf = (sh, type) => sh.slots.map((d, i) => (d && d.type === type ? i : -1)).filter((i) => i >= 0);

test('stack multiplier table matches the design (60 pts per dish)', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 12].map((n) => mult(n)), [1, 1.5, 2, 3, 4.5, 6, 8, 10, 14]);
  assert.equal(mult(20), 14);
  const pts = [1, 2, 3, 4, 5, 6].map((n) => 60 * n * mult(n));
  assert.deepEqual(pts, [60, 180, 360, 720, 1350, 2160]);
});

test('first load puts 3 plates in the front row, 6 bowls and 3 mugs', () => {
  const sh = firstShift();
  assert.deepEqual(slotsOf(sh, 'plate'), [8, 9, 10]);
  assert.equal(slotsOf(sh, 'bowl').length, 6);
  assert.equal(slotsOf(sh, 'mug').length, 3);
  assert.equal(sh.trips, 5);
});

test('every generated load is solvable within its trips for all 4 kitchens (500 seeds each)', () => {
  for (const k of KITCHENS) for (let seed = 1; seed <= 500; seed++) {
    for (const no of [1, 2, 3, 6]) {
      const mods = mods0(), sh = createShift({ kitchen: k.id, no, mods, rnd: makeRng(seed * 7 + no) });
      const waves = [sh.slots.filter(Boolean).map((d) => d.type), ...sh.waves];
      waves.forEach((w, i) => assert.ok(minTrips(w, mods.safeHeight) <= (i === 0 ? sh.trips - 1 : DEFAULT_CFG.shift.rushWaveTrips), `k${k.id} seed ${seed} wave ${i}`));
      for (const d of sh.slots.filter(Boolean)) assert.ok(k.types.includes(d.type) || (k.gold && d.type === 'gold'));
    }
  }
});

test('kitchen 1 has 12 slots, kitchens 2-4 add the 4-slot upper tray', () => {
  for (const k of KITCHENS) {
    const sh = createShift({ kitchen: k.id, no: 1, mods: mods0(), rnd: makeRng(3) });
    assert.equal(sh.slots.filter(Boolean).length, k.upper ? SLOTS : LOWER);
  }
});

test('kitchen 1 load 3 escalates to a two-wave rush and load 2 stays a normal load', () => {
  const mods = mods0(), rnd = makeRng(5);
  const rush = createShift({ kitchen: 1, no: 3, mods, rnd });
  assert.ok(rush.rush);
  assert.equal(rush.total, 20);
  assert.ok(!createShift({ kitchen: 1, no: 2, mods, rnd }).rush);
});

test('kitchen 4 every 3rd load is a 20-dish Master Rush in two waves', () => {
  const mods = mods0(), rnd = makeRng(9);
  const sh = createShift({ kitchen: 4, no: 3, mods, rnd });
  assert.ok(sh.rush);
  assert.equal(sh.total, 20);
  const normal = createShift({ kitchen: 4, no: 2, mods, rnd });
  assert.ok(!normal.rush);
});

test('tapping a matching dish stacks it; a different type does not and costs nothing', () => {
  const mods = mods0(), sh = firstShift(mods);
  assert.equal(tapSlot(sh, 8, mods, never).kind, 'add');
  assert.equal(sh.stackType, 'plate');
  const r = tapSlot(sh, 0, mods, never); // a bowl
  assert.equal(r.kind, 'mismatch');
  assert.equal(r.need, 'plate');
  assert.equal(sh.stack.length, 1);
  assert.equal(sh.trips, 5);
});

test('a stack at the safe height never spills, whatever the tap rhythm', () => {
  const mods = mods0();
  for (const gap of [0.05, 0.15, 0.3, 0.5, 0.8, 1.2]) {
    const sh = firstShift(mods), bowls = slotsOf(sh, 'bowl');
    let spills = 0;
    for (let k = 0; k < mods.safeHeight; k++) { assert.equal(tapSlot(sh, bowls[k], mods, never).spill, null); spills += tick(sh, mods, gap); }
    spills += tick(sh, mods, 3);
    assert.equal(spills, 0, 'gap ' + gap);
    assert.equal(sh.stack.length, 4);
  }
});

test('beyond safe + 2 the stack soft-spills: top dishes hop back, never a game over', () => {
  const mods = mods0(), sh = firstShift(mods), bowls = slotsOf(sh, 'bowl');
  for (let k = 0; k < 6; k++) tapSlot(sh, bowls[k], mods, never);
  assert.equal(sh.stack.length, 6);
  // the 7th bowl does not exist in the first load; add plates via a fresh state instead
  const s2 = createShift({ kitchen: 1, no: 1, first: true, mods, rnd: makeRng(1) });
  s2.slots = s2.slots.map(() => ({ type: 'bowl', golden: false }));
  let spill = null;
  for (let k = 0; k < 7 && !spill; k++) spill = tapSlot(s2, k, mods, never).spill;
  assert.ok(spill, 'spills at 7');
  assert.equal(spill.dropped.length, 2);
  assert.equal(s2.stack.length, 5);
  assert.equal(s2.phase, 'play');
  for (const d of spill.dropped) assert.ok(s2.slots[d.to]);
});

test('an over-tall stack spills when left wobbling (wobble physics drive the soft spill)', () => {
  const mods = mods0(), sh = firstShift(mods), bowls = slotsOf(sh, 'bowl');
  for (let k = 0; k < 6; k++) { tapSlot(sh, bowls[k], mods, never); tick(sh, mods, 0.3); }
  const spills = tick(sh, mods, 4);
  assert.ok(spills >= 1);
  assert.ok(sh.stack.length >= 4 && sh.stack.length <= 5);
});

test('Sparkle Fever locks the wobble, allows 10-tall stacks and makes trips free', () => {
  const mods = mods0(), sh = firstShift(mods);
  sh.slots = sh.slots.map(() => ({ type: 'bowl', golden: false }));
  sh.fever.charge = 1;
  assert.ok(startFever(sh, mods));
  for (let k = 0; k < 10; k++) assert.equal(tapSlot(sh, k, mods, never).kind, 'add');
  assert.equal(tapSlot(sh, 10, mods, never).kind, 'full');
  assert.equal(tick(sh, mods, 2), 0);
  const tripsBefore = sh.trips;
  const r = deliver(sh, mods, makeRng(1));
  assert.ok(r.freeTrip);
  assert.equal(sh.trips, tripsBefore + 1); // free trip plus the bonus trip for 5+
  assert.equal(r.points, Math.round(60 * 10 * mult(10) * 2));
});

test('Fever auto-fires 1.2 s after the meter fills and ends after its duration', () => {
  const mods = mods0(), sh = firstShift(mods);
  sh.fever.charge = 1;
  tick(sh, mods, 1.0);
  assert.ok(!sh.fever.on);
  tick(sh, mods, 0.3);
  assert.ok(sh.fever.on);
  tick(sh, mods, mods.feverDur + 0.1);
  assert.ok(!sh.fever.on);
});

test('delivery spends a trip, 5+ stacks earn a bonus trip, coins follow points / 18', () => {
  const mods = mods0(), sh = firstShift(mods), bowls = slotsOf(sh, 'bowl');
  for (let k = 0; k < 3; k++) tapSlot(sh, bowls[k], mods, never);
  const v = stackValue(sh, mods);
  const r = deliver(sh, mods, makeRng(1));
  assert.equal(r.points, 360);
  assert.equal(r.coins, Math.floor(360 / 18));
  assert.equal(v.points, 360);
  assert.equal(sh.trips, 4);
  assert.ok(!r.bonusTrip);
  for (let k = 3; k < 6; k++) tapSlot(sh, bowls[k], mods, never);
  for (const p of slotsOf(sh, 'plate')) assert.equal(tapSlot(sh, p, mods, never).kind, 'mismatch');
  const r2 = deliver(sh, mods, makeRng(1));
  assert.equal(r2.n, 3);
  const s3 = firstShift(mods); s3.slots = s3.slots.map(() => ({ type: 'mug', golden: false }));
  for (let k = 0; k < 5; k++) tapSlot(s3, k, mods, never);
  const r3 = deliver(s3, mods, makeRng(1));
  assert.ok(r3.bonusTrip && r3.mega);
  assert.equal(s3.trips, 5);
});

test('clearing the rack ends the load with a clear bonus; running out of trips wraps (never a hard fail)', () => {
  const mods = mods0(), sh = firstShift(mods);
  for (const t of ['plate', 'mug']) { for (const i of slotsOf(sh, t)) tapSlot(sh, i, mods, never); deliver(sh, mods, makeRng(1)); }
  for (const i of slotsOf(sh, 'bowl').slice(0, 4)) tapSlot(sh, i, mods, never);
  deliver(sh, mods, makeRng(1));
  for (const i of slotsOf(sh, 'bowl')) tapSlot(sh, i, mods, never);
  const r = deliver(sh, mods, makeRng(1));
  assert.equal(r.end, 'clear');
  assert.equal(sh.phase, 'clear');
  assert.equal(r.clearCoins, 60 + 20 * sh.trips);
  const w = firstShift(mods);
  for (let k = 0; k < 5; k++) { const i = w.slots.findIndex(Boolean); tapSlot(w, i, mods, never); const rr = deliver(w, mods, makeRng(1)); if (k === 4) assert.equal(rr.end, 'wrap'); }
  assert.equal(w.phase, 'wrap');
  assert.ok(rackLeft(w) > 0);
});

test('Drop returns the stack to the rack at no trip cost', () => {
  const mods = mods0(), sh = firstShift(mods);
  tapSlot(sh, 8, mods, never); tapSlot(sh, 9, mods, never);
  const back = dropStack(sh);
  assert.deepEqual(back.sort(), [8, 9]);
  assert.equal(sh.stack.length, 0);
  assert.equal(sh.trips, 5);
  assert.equal(rackLeft(sh), 12);
});

test('upper tray: a tap on a closed tray opens it; dishes there stack once open', () => {
  const mods = mods0(), sh = createShift({ kitchen: 2, no: 1, mods, rnd: makeRng(5) });
  const r = tapSlot(sh, 12, mods, never);
  assert.equal(r.kind, 'tray');
  assert.ok(sh.trayOpen);
  assert.equal(tapSlot(sh, 12, mods, never).kind, 'add');
});

test('a tap moves only the touched espresso cup (no second cup comes along), and a cup counts half a height unit', () => {
  const mods = mods0(), sh = createShift({ kitchen: 3, no: 1, mods, rnd: makeRng(5) });
  sh.slots = sh.slots.map((d, i) => (i < 12 ? { type: 'espresso', golden: false } : null));
  const r = tapSlot(sh, 0, mods, never);
  assert.deepEqual(r.moved, [0]);
  assert.equal(stackHeight(sh), 0.5);
});

test('crystal scores 1.8x and wobbles more; gold chef plates are wild and pay 2.5x coins', () => {
  assert.equal(DISHES.crystal.pts, 1.8);
  assert.ok(DISHES.crystal.instab > 1);
  const mods = mods0(), sh = createShift({ kitchen: 4, no: 1, mods, rnd: makeRng(5) });
  sh.slots = sh.slots.map((d, i) => (i < 12 ? { type: i === 1 ? 'gold' : 'bowl', golden: false } : null));
  tapSlot(sh, 0, mods, never);
  assert.equal(tapSlot(sh, 1, mods, never).kind, 'add');
  assert.equal(sh.stackType, 'bowl');
  const v = stackValue(sh, mods);
  assert.equal(v.gold, 1);
  assert.ok(v.coins > Math.floor(v.points / 18));
});

test('magnet shelf pulls an extra matching dish when it triggers', () => {
  const s = createState(); s.upgrades.magnet = 5;
  const mods = playerMods(s), sh = firstShift(mods);
  const r = tapSlot(sh, 8, mods, () => 0);
  assert.equal(r.moved.length, 2);
  assert.equal(sh.slots[r.moved[1]], null);
});

test('upgrade curves: costs, max level 5 and their effects', () => {
  const s = createState(); s.coins = 1e6;
  for (const u of UPGRADES) { for (let lv = 2; lv <= 5; lv++) { assert.equal(upgradeCost(s, u.id), u.cost[lv - 2]); assert.equal(buyUpgrade(s, u.id), lv); } assert.equal(upgradeCost(s, u.id), null); assert.equal(buyUpgrade(s, u.id), 0); }
  const m = playerMods(s), m0 = mods0();
  assert.equal(m.safeHeight, 8);
  assert.equal(m.startTrips, 8);
  assert.equal(m.bonusThreshold, 4);
  assert.ok(Math.abs(m.feverDur - 11.6) < 1e-9);
  assert.ok(Math.abs(m.coinMul - 1.72) < 1e-9);
  assert.equal(m.magnet, 0.65);
  assert.equal(m.spillDrop, 1);
  assert.ok(m.impulseMul < m0.impulseMul);
  assert.equal(m0.startTrips, 5);
  const poor = createState();
  assert.equal(buyUpgrade(poor, 'steady'), 0);
});

test('12 dish sets: buy, equip, perks; cannot buy without coins', () => {
  assert.equal(SETS.length, 12);
  const s = createState();
  assert.equal(buyOrEquipSet(s, 'cobalt'), '');
  s.coins = 120;
  assert.equal(buyOrEquipSet(s, 'cobalt'), 'bought');
  assert.equal(s.coins, 0);
  assert.equal(playerMods(s).scoreMul, 1.05);
  assert.equal(buyOrEquipSet(s, 'classic'), 'equipped');
  s.ownedSets.push('royal'); buyOrEquipSet(s, 'royal');
  const m = playerMods(s);
  assert.ok(Math.abs(m.coinMul - 1.18) < 1e-9 && Math.abs(m.scoreMul - 1.18) < 1e-9);
});

test('kitchens unlock in order for their cost and can be switched', () => {
  const s = createState();
  assert.equal(nextKitchen(s).id, 2);
  assert.ok(!unlockKitchen(s, 2));
  s.coins = 320;
  assert.ok(!unlockKitchen(s, 3));
  assert.ok(unlockKitchen(s, 2));
  assert.equal(s.activeKitchen, 2);
  assert.ok(setKitchen(s, 1));
  assert.ok(!setKitchen(s, 4));
  assert.deepEqual(KITCHENS.map((k) => k.cost), [0, 320, 850, 1700]);
});

test('weekly score resets on Monday 00:00 UTC, never on a clock set back', () => {
  const sun = Date.UTC(2026, 11, 6, 23, 59), mon = Date.UTC(2026, 11, 7, 0, 0);
  assert.equal(weekKey(Date.UTC(2026, 11, 2, 12)), '2026-W49');
  assert.equal(weekKey(sun), '2026-W49');
  assert.equal(weekKey(mon), '2026-W50');
  assert.equal(weekKey(Date.UTC(2027, 0, 1)), '2026-W53');
  const s = createState();
  rollWeek(s, sun); s.weeklyScore = 500;
  assert.ok(!rollWeek(s, sun));
  assert.ok(rollWeek(s, mon));
  assert.equal(s.weeklyScore, 0);
  s.weeklyScore = 9;
  assert.ok(!rollWeek(s, sun));
  assert.equal(s.weeklyScore, 9);
});

test('Daily Rinse Vault: locked until shift 2, ready next calendar day, 7-day streak, rollback-safe', () => {
  const s = createState(), d1 = new Date(2026, 11, 2, 20, 0).getTime();
  assert.equal(vaultStatus(s, d1), 'locked');
  unlockVault(s, d1);
  assert.equal(vaultStatus(s, d1 + 3600e3), 'wait');
  const d2 = new Date(2026, 11, 3, 8, 0).getTime();
  assert.equal(vaultStatus(s, d2), 'ready');
  assert.equal(claimVault(s, d2), 250);
  assert.equal(s.vault.frenzyLeft, 300);
  assert.equal(claimVault(s, d2), 0);
  // the clock set back a day: no claim
  assert.equal(vaultStatus(s, d1), 'wait');
  let day = d2;
  for (let k = 2; k <= 8; k++) { day += 86400e3; assert.equal(claimVault(s, day), vaultReward(k)); }
  assert.equal(vaultReward(7), 700);
  assert.equal(vaultReward(9), 700);
  // a missed day restarts the streak
  assert.equal(claimVault(s, day + 3 * 86400e3), 250);
  assert.equal(prevKey('20270101'), '20261231');
  tickFrenzy(s, 100);
  assert.equal(s.vault.frenzyLeft, 200);
  assert.ok(playerMods(s).frenzy);
});

test('vault also opens 16 h after the last claim on the same calendar day', () => {
  const s = createState(), t0 = new Date(2026, 11, 2, 0, 30).getTime();
  unlockVault(s, t0);
  assert.equal(vaultStatus(s, t0 + 15.9 * 3600e3), 'wait');
  assert.equal(vaultStatus(s, t0 + 16 * 3600e3), 'ready');
});

test('3 daily bounties per date, deterministic, paid once', () => {
  const s = createState(), now = new Date(2026, 11, 2, 12).getTime();
  ensureDaily(s, now);
  assert.equal(s.daily.ids.length, 3);
  assert.equal(new Set(s.daily.ids).size, 3);
  const again = createState(); ensureDaily(again, now);
  assert.deepEqual(again.daily.ids, s.daily.ids);
  s.daily.ids = ['mega', 'loads', 'fever'];
  bumpDaily(s, 'mega', 2);
  assert.equal(s.coins, 0);
  const got = bumpDaily(s, 'mega', 1);
  assert.equal(got.length, 1);
  assert.equal(s.coins, 160);
  assert.equal(s.weeklyScore, 1500);
  assert.equal(bumpDaily(s, 'mega', 5).length, 0);
  assert.ok(!ensureDaily(s, now - 86400e3));
  assert.equal(dateKey(now), '20261202');
});

test('corrupt saves are clamped and repaired', () => {
  const bad = { coins: -5, upgrades: { steady: 99, trips: 'x', magnet: 0 }, ownedSets: ['nope', 'cobalt'], equippedSet: 'nope',
    kitchensUnlocked: [9, 2], activeKitchen: 4, vault: { streak: -3, frenzyLeft: 1e9, lastClaimDate: 'yesterday' }, lang: 'xx', weeklyKey: 5,
    daily: { date: '20261202', ids: ['mega', 'zzz'], done: ['zzz'], progress: { mega: -2 } } };
  const s = sanitize(bad);
  assert.equal(s.coins, 0);
  assert.deepEqual(s.upgrades, { steady: 5, trips: 1, fever: 1, polish: 1, magnet: 1 });
  assert.deepEqual(s.ownedSets, ['classic', 'cobalt']);
  assert.equal(s.equippedSet, 'classic');
  assert.deepEqual(s.kitchensUnlocked, [1, 2]);
  assert.equal(s.activeKitchen, 1);
  assert.equal(s.vault.frenzyLeft, 300);
  assert.equal(s.vault.lastClaimDate, '');
  assert.equal(s.lang, '');
  assert.deepEqual(s.daily.ids, ['mega']);
  assert.equal(s.daily.progress.mega, 0);
  for (const junk of [null, 42, 'x', [], undefined]) assert.deepEqual(sanitize(junk), createState());
});

test('a late save merges with progress made before it arrived', () => {
  const live = createState(); live.coins = 40; live.ftueDone = true; live.weeklyKey = '2026-W49'; live.weeklyScore = 700; live.bestStack = 3;
  const saved = createState(); saved.coins = 500; saved.upgrades.steady = 3; saved.weeklyKey = '2026-W49'; saved.weeklyScore = 1000; saved.bestStack = 6;
  const m = mergeLateSave(live, saved);
  assert.equal(m.coins, 540);
  assert.equal(m.upgrades.steady, 3);
  assert.equal(m.weeklyScore, 1700);
  assert.equal(m.bestStack, 6);
  assert.ok(m.ftueDone);
});

test('mergeCfg copies the host config without mutating a frozen one', () => {
  const host = Object.freeze({ stack: Object.freeze({ baseSafeHeight: 5, bogus: 1 }), shift: Object.freeze({ baseTrips: 'x' }) });
  const c = mergeCfg(DEFAULT_CFG, host);
  assert.equal(c.stack.baseSafeHeight, 5);
  assert.equal(c.shift.baseTrips, 5);
  c.stack.baseSafeHeight = 1;
  assert.equal(DEFAULT_CFG.stack.baseSafeHeight, 4);
  assert.equal(mergeCfg(DEFAULT_CFG, null).fever.durationSec, 8);
});

/** CIE76 colour distance. */
function dE(a, b) {
  const lab = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92));
    const x = (c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047, y = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722, z = (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  };
  const p = lab(a), q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

test('dish rim colours that share a kitchen differ by dE >= 22', () => {
  for (const k of KITCHENS) {
    const ts = [...k.types, ...(k.gold ? ['gold'] : [])];
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
      const d = dE(DISHES[ts[i]].col, DISHES[ts[j]].col);
      assert.ok(d >= 22, `${ts[i]} vs ${ts[j]} dE ${d.toFixed(1)}`);
    }
  }
});

test('8 languages carry every English key with the same {slots}', () => {
  assert.deepEqual(Object.keys(STRINGS).sort(), [...LANGS].sort());
  const slots = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const l of LANGS) for (const k of Object.keys(STRINGS.en)) {
    assert.ok(typeof STRINGS[l][k] === 'string' && STRINGS[l][k].length, `${l}.${k}`);
    assert.equal(slots(STRINGS[l][k]), slots(STRINGS.en[k]), `${l}.${k} slots`);
  }
  for (const l of LANGS) assert.equal(Object.keys(STRINGS[l]).length, Object.keys(STRINGS.en).length, l);
  setLang('ar'); assert.equal(T('kitchen', { n: 2 }), 'مطبخ 2');
  setLang('zz'); assert.equal(T('coins'), 'Coins');
  assert.equal(detectLang(['bn-BD', 'en']), 'bn');
  assert.equal(detectLang(['fr-FR']), 'fr'); assert.equal(detectLang(['de-DE']), 'en');
  setLang('en');
});

test('makeWave falls back to an even split and stays within the dish count', () => {
  const w = makeWave(KITCHENS[0], 12, 4, 5, makeRng(2));
  assert.equal(w.length, 12);
  assert.ok(minTrips(w, 4) <= 4);
});

test('master rush waves are random and can hold golden plates (regression)', () => {
  const k4 = KITCHENS.find((k) => k.id === 4), mods = playerMods(createState(), DEFAULT_CFG);
  const seen = new Set();
  let gold = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const sh = createShift({ kitchen: 4, no: DEFAULT_CFG.shift.masterRushEvery, first: false, mods, rnd: makeRng(seed), cfg: DEFAULT_CFG });
    assert.ok(sh.rush && k4.rush);
    const list = sh.slots.filter(Boolean).map((d) => d.type).sort().join(',');
    seen.add(list);
    if (list.includes('gold')) gold++;
  }
  assert.ok(seen.size > 3, 'rush waves vary between loads (' + seen.size + ' layouts)');
  assert.ok(gold > 0, 'some rush waves hold golden plates');
});

test('a second vault claim on the same calendar day does not grow the streak (regression)', () => {
  const s = createState();
  s.vault.unlockedAt = 1;
  const day = new Date(2026, 11, 2, 0, 5).getTime();
  assert.ok(claimVault(s, day) > 0);
  assert.equal(s.vault.streak, 1);
  const pay2 = claimVault(s, day + 16 * 3600e3);
  assert.ok(pay2 > 0, 'the 16 h claim still pays');
  assert.equal(s.vault.streak, 1, 'streak stays on the same day');
  claimVault(s, new Date(2026, 11, 3, 9, 0).getTime());
  assert.equal(s.vault.streak, 2, 'next calendar day grows the streak');
});

test('a cleared load earns 1-3 stars from the trips left', () => {
  const [two, three] = DEFAULT_CFG.shift.starTrips;
  assert.equal(loadStars(0), 1, 'any clear earns 1 star');
  assert.equal(loadStars(two), 2);
  assert.equal(loadStars(three), 3);
  assert.equal(loadStars(three + 4), 3, 'never more than 3');
});

test('every dish type rests inside the rack walls and above its floor in every slot', async () => {
  // Arrange: the rack layout and dish shapes (her report: the green bowl poked through the tray's front edge)
  const { dishBox, rackBox, restPos, slotPos } = await import('../dsf-world.js');
  const types = Object.keys(DISHES), bad = [];
  for (const type of types) for (let i = 0; i < SLOTS; i++) for (const trayK of [0, 1]) {
    // Act: where the dish rests, and its box moved by the rest offset
    const slot = slotPos(i, trayK, {}), rest = restPos(type, i, trayK, {}), b = dishBox(type, i, trayK), r = rackBox(i, trayK);
    const dy = rest.y - slot.y, dz = rest.z - slot.z, eps = 1e-4;
    if (b.y0 + dy < r.y0 - eps) bad.push(`${type} slot ${i}: through the floor`);
    if (b.z1 + dz > r.z1 + eps) bad.push(`${type} slot ${i}: through the front wall`);
    if (b.z0 + dz < r.z0 - eps) bad.push(`${type} slot ${i}: through the back wall`);
    if (b.x0 < r.x0 - eps || b.x1 > r.x1 + eps) bad.push(`${type} slot ${i}: through a side wall`);
  }
  // Assert
  assert.deepEqual(bad, []);
});

test('a stacked dish never pokes through the one below it (cross-sections clear at every stack step)', async () => {
  const { PROF, STACK_DY } = await import('../dsf-world.js');
  const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  for (const type of Object.keys(STACK_DY)) {
    const P = PROF[type === 'platter' || type === 'gold' ? 'plate' : type], dy = STACK_DY[type];
    const ymax = Math.max(...P.map((p) => p[1])), rmax = Math.max(...P.map((p) => p[0]));
    const tall = type === 'mug' || type === 'crystal'; // cabinet piles stand tall ones side by side
    for (const step of tall ? [dy] : [dy, type === 'espresso' ? dy : dy * 0.9]) { // the stack, and the cabinet pile
      let clash = 0;
      for (let x = 0.002; x < rmax; x += 0.004) for (let y = step; y < ymax + step; y += 0.003) if (inside(P, x, y - step) && inside(P, x, y)) clash++;
      assert.equal(clash, 0, `${type} at step ${step.toFixed(3)} overlaps the dish below`);
    }
  }
});

test('the upper tray clears every lower dish (open and closed) and, closed, sits inside the island', async () => {
  const { LAYOUT, dishBox, restPos, slotPos } = await import('../dsf-world.js');
  const u = LAYOUT.upper, types = Object.keys(DISHES);
  for (const trayK of [0, 1]) {
    const z = u.zClosed + (u.zOpen - u.zClosed) * trayK, tz0 = z - 0.52, tz1 = z + 0.6, bottom = u.y - 0.06 + u.lift * trayK;
    for (const type of types) for (let i = 0; i < LOWER; i++) {
      const b = dishBox(type, i, 0), c = slotPos(i, 0, { x: 0, y: 0, z: 0 }), p = restPos(type, i, 0, { x: 0, y: 0, z: 0 });
      const y1 = b.y1 + (p.y - c.y), z0 = b.z0 + (p.z - c.z), z1 = b.z1 + (p.z - c.z);
      if (z1 < tz0 || z0 > tz1) continue; // not under the tray
      assert.ok(y1 < bottom - 0.01, `${type} in lower slot ${i} reaches ${y1.toFixed(3)}, tray bottom ${bottom} (trayK ${trayK})`);
    }
  }
  for (const type of types) for (let i = LOWER; i < SLOTS; i++) {
    const b = dishBox(type, i, 0), c = slotPos(i, 0, { x: 0, y: 0, z: 0 }), p = restPos(type, i, 0, { x: 0, y: 0, z: 0 });
    assert.ok(b.z1 + (p.z - c.z) < LAYOUT.islandFront - 0.01, `${type} in upper slot ${i} sticks out of the closed island`);
    assert.ok(b.y1 + (p.y - c.y) < LAYOUT.islandTop - 0.01, `${type} in upper slot ${i} pokes through the countertop when closed`);
  }
});

test('dish rim bands hug the outer glaze, never the inner wall of a thin mug', async () => {
  // Arrange: the smoothed mug body and its middle band outline (outer wall, y 0.1 to 0.3)
  const { PROF, smoothProfile, bandProfile } = await import('../dsf-world.js');
  const body = smoothProfile(PROF.mug);
  // Act
  const band = bandProfile(body, [[0.203, 0.1], [0.206, 0.2], [0.209, 0.3]]);
  // Assert: every band point sits just outside the outer wall and inside the band's height
  for (const [x, y] of band) { assert.ok(x > 0.2, `band x ${x} on the outer wall`); assert.ok(y >= 0.09 && y <= 0.31, `band y ${y}`); }
  // and the smoothing keeps every profile inside the stacking height used for nesting
  for (const k of Object.keys(PROF)) assert.ok(Math.max(...smoothProfile(PROF[k]).map(p => p[1])) <= Math.max(...PROF[k].map(p => p[1])));
});
