// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { BIOMES, DAILY_VISITORS, DEFAULT_CFG, LANGS, UPGRADES, ZONES, mergeCfg } from '../wi-config.js';
import { STRINGS, T, detectLang, isRTL } from '../wi-strings.js';
import {
  addShine,
  allIslandPets,
  builtZoneCount,
  buyUpgrade,
  canClaimDaily,
  claimDaily,
  createInitialState,
  currentGoal,
  dailyVisitorForDate,
  isoWeekKey,
  localDateKey,
  mergeLateSave,
  playerStats,
  rescuedPetCount,
  rollWeekIfNeeded,
  sanitizeSave,
  startNextStormWave,
  totalCleanRatio,
  upgradeCost
} from '../wi-logic.js';

test('island config defines 3 biomes, 8 zones, 24 active pets, and 8 daily rare visitors', () => {
  assert.equal(BIOMES.length, 3);
  assert.equal(ZONES.length, 8);
  assert.equal(allIslandPets().length, 24);
  assert.equal(DAILY_VISITORS.length, 8);
  const petIds = new Set(allIslandPets().map((p) => p.id));
  assert.equal(petIds.size, 24, 'all 24 pet IDs must be unique');
  for (const z of ZONES) {
    assert.ok(z.pets.some((p) => p.hero), `zone ${z.id} needs a hero pet`);
  }
});

test('7-language completeness across all zones, biomes, pets, visitors, and RTL detection', () => {
  const enKeys = Object.keys(STRINGS.en);
  for (const lang of LANGS) {
    assert.ok(STRINGS[lang], `missing lang ${lang}`);
    for (const k of enKeys) {
      assert.ok(typeof STRINGS[lang][k] === 'string' && STRINGS[lang][k].length > 0, `missing ${lang}.${k}`);
    }
  }
  for (const z of ZONES) {
    assert.ok(STRINGS.en['z_' + z.id] && STRINGS.en['zs_' + z.id], `missing zone labels for ${z.id}`);
    for (const p of z.pets) assert.ok(STRINGS.en['p_' + p.id], `missing pet label for ${p.id}`);
  }
  for (const v of DAILY_VISITORS) assert.ok(STRINGS.en['v_' + v.id], `missing visitor label for ${v.id}`);
  assert.equal(detectLang(['id-ID', 'en-US']), 'id');
  assert.equal(detectLang(['fr-FR']), 'en');
  assert.equal(isRTL('ar'), true);
  assert.equal(isRTL('en'), false);
  assert.equal(T('en', 'dailySub', { n: 3 }), 'Day 3 Streak');
});

test('mergeCfg never mutates frozen host config', () => {
  const frozen = Object.freeze({ player: Object.freeze({ baseSpeed: 7.5 }) });
  const merged = mergeCfg(DEFAULT_CFG, frozen);
  assert.equal(merged.player.baseSpeed, 7.5);
  assert.equal(merged.player.sprayRange, DEFAULT_CFG.player.sprayRange);
  merged.player.baseSpeed = 99;
  assert.equal(frozen.player.baseSpeed, 7.5);
});

test('weekly Shine resets on Monday UTC ISO week rollover', () => {
  const sun = new Date('2026-12-06T23:55:00Z');
  const mon = new Date('2026-12-07T00:05:00Z');
  assert.notEqual(isoWeekKey(sun), isoWeekKey(mon));
  const st = createInitialState(sun, 'en');
  addShine(st, 350, sun);
  assert.equal(st.weeklyShine, 350);
  rollWeekIfNeeded(st, mon);
  assert.equal(st.weeklyShine, 0);
  assert.equal(st.weekKey, isoWeekKey(mon));
});

test('daily gift uses strict YYYYMMDD, unlocks rotating rare visitor, and blocks clock rollback', () => {
  const day1 = new Date(2026, 11, 2, 10, 0, 0);
  const day2 = new Date(2026, 11, 3, 10, 0, 0);
  const rollback = new Date(2026, 11, 1, 10, 0, 0);
  const st = createInitialState(day1, 'en');
  assert.equal(canClaimDaily(st, day1), true);
  const r1 = claimDaily(st, DEFAULT_CFG, day1);
  assert.equal(r1.claimed, true);
  assert.equal(r1.streak, 1);
  assert.equal(r1.visitor.id, dailyVisitorForDate(day1).id);
  assert.ok(st.dailyVisitors.includes(r1.visitor.id));
  assert.equal(st.lastDailyKey, localDateKey(day1));

  // Same day or clock moved backward never pays again.
  assert.equal(claimDaily(st, DEFAULT_CFG, day1).claimed, false);
  assert.equal(claimDaily(st, DEFAULT_CFG, rollback).claimed, false);

  // Next day advances streak and unlocks a different visitor.
  const r2 = claimDaily(st, DEFAULT_CFG, day2);
  assert.equal(r2.claimed, true);
  assert.equal(r2.streak, 2);
  assert.notEqual(r2.visitor.id, r1.visitor.id);
  assert.equal(st.dailyVisitors.length, 2);
  assert.ok(r2.coins > r1.coins);
});

test('upgrades respect bounds, coins, and scale player stats', () => {
  const st = createInitialState(new Date('2026-12-02T00:00:00Z'), 'en');
  const c1 = upgradeCost('nozzle', 1);
  assert.equal(buyUpgrade(st, 'nozzle'), false);
  st.coins = c1;
  assert.equal(buyUpgrade(st, 'nozzle'), true);
  assert.equal(st.upgrades.nozzle, 2);
  assert.equal(st.coins, 0);
  const s1 = playerStats(st, DEFAULT_CFG, false);
  const sSurge = playerStats(st, DEFAULT_CFG, true);
  assert.ok(sSurge.width > s1.width);
  assert.ok(sSurge.power > s1.power);
  for (const u of UPGRADES) assert.ok(upgradeCost(u.id, u.maxLv) === Infinity);
});

test('sanitizeSave migrates v1 saves, clamps corruption, and mergeLateSave preserves progress', () => {
  const now = new Date('2026-12-02T00:00:00Z');
  // v1 save had per-zone petRescued instead of top-level pets map.
  const v1 = sanitizeSave({
    v: 1,
    coins: -500,
    lang: 'xx',
    upgrades: { nozzle: 999 },
    zones: { fountain: { cleaned: 999, petRescued: true, built: true } }
  }, now, 'id');
  assert.equal(v1.coins, 0);
  assert.equal(v1.lang, 'id');
  assert.equal(v1.upgrades.nozzle, 5);
  assert.equal(v1.zones.fountain.cleaned, ZONES[0].patchCount);
  assert.equal(v1.pets.golden_pup.rescued, true);

  const live = createInitialState(now, 'en');
  live.coins = 120;
  live.pets.golden_pup.rescued = true;
  const merged = mergeLateSave(live, {
    coins: 40,
    zones: { fountain: { cleaned: 10 } },
    pets: { river_otter: { rescued: true, clean: 1 } },
    dailyVisitors: ['crown_penguin'],
    upgrades: { boots: 3 }
  }, now);
  assert.equal(merged.coins, 120);
  assert.equal(merged.pets.golden_pup.rescued, true);
  assert.equal(merged.pets.river_otter.rescued, true);
  assert.equal(merged.zones.fountain.cleaned, 10);
  assert.equal(merged.upgrades.boots, 3);
  assert.deepEqual(merged.dailyVisitors, ['crown_penguin']);
});

test('full 8-zone progression reaches 24 pets, 100% clean, and repeatable Golden Storm waves', () => {
  const st = createInitialState(new Date('2026-12-02T00:00:00Z'), 'en');
  assert.equal(currentGoal(st).kind, 'pet');
  assert.equal(currentGoal(st).petId, 'golden_pup');

  // Complete Zone 1 -> upgrade -> Zones 2..8.
  st.pets.golden_pup.rescued = true;
  assert.equal(currentGoal(st).kind, 'mud');
  st.zones.fountain.cleaned = st.zones.fountain.total;
  assert.equal(currentGoal(st).kind, 'build');
  st.zones.fountain.built = true;
  st.coins = 100;
  assert.equal(currentGoal(st).kind, 'upgrade');
  st.upgrades.nozzle = 2;
  assert.equal(currentGoal(st).zoneId, 'slide');

  // Verify economy yields enough coins across all 8 zones to afford every build cost without dead-ends.
  let earned = 0;
  for (const z of ZONES) {
    earned += z.patchCount * z.patchCoins + z.petCoins * (1 + (z.pets.length - 1) * 0.7);
    assert.ok(earned >= z.buildCost, `zone ${z.id} economy shortfall (${earned} < ${z.buildCost})`);
    earned = earned - z.buildCost + z.rewardCoins;
    st.zones[z.id].cleaned = z.patchCount;
    st.zones[z.id].built = true;
    for (const p of z.pets) st.pets[p.id] = { clean: 1, rescued: true };
  }

  assert.equal(builtZoneCount(st), 8);
  assert.equal(rescuedPetCount(st), 24);
  assert.equal(totalCleanRatio(st), 1);

  const endGoal = currentGoal(st);
  assert.equal(endGoal.kind, 'storm');
  assert.equal(startNextStormWave(st), 1);
  assert.equal(startNextStormWave(st), 2);
});
