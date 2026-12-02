// PROTOTYPE - NOT FOR PRODUCTION
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CFG, LANGS, UPGRADES, ZONES, mergeCfg } from '../wi-config.js';
import { STRINGS, T, detectLang, isRTL } from '../wi-strings.js';
import {
  addShine,
  buyUpgrade,
  canClaimDaily,
  claimDaily,
  createInitialState,
  currentGoal,
  isoWeekKey,
  localDateKey,
  mergeLateSave,
  playerStats,
  rollWeekIfNeeded,
  sanitizeSave,
  totalCleanRatio,
  upgradeCost
} from '../wi-logic.js';

test('7-language completeness and RTL detection', () => {
  const enKeys = Object.keys(STRINGS.en);
  for (const lang of LANGS) {
    assert.ok(STRINGS[lang], `missing lang ${lang}`);
    for (const k of enKeys) {
      assert.ok(typeof STRINGS[lang][k] === 'string' && STRINGS[lang][k].length > 0, `missing ${lang}.${k}`);
    }
  }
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

test('daily gift uses strict YYYYMMDD and blocks clock rollback', () => {
  const day1 = new Date(2026, 11, 2, 10, 0, 0);
  const day2 = new Date(2026, 11, 3, 10, 0, 0);
  const rollback = new Date(2026, 11, 1, 10, 0, 0);
  const st = createInitialState(day1, 'en');
  assert.equal(canClaimDaily(st, day1), true);
  const r1 = claimDaily(st, DEFAULT_CFG, day1);
  assert.equal(r1.claimed, true);
  assert.equal(r1.streak, 1);
  assert.equal(st.lastDailyKey, localDateKey(day1));

  // Same day or clock moved backward never pays again.
  assert.equal(claimDaily(st, DEFAULT_CFG, day1).claimed, false);
  assert.equal(claimDaily(st, DEFAULT_CFG, rollback).claimed, false);

  // Next day advances streak.
  const r2 = claimDaily(st, DEFAULT_CFG, day2);
  assert.equal(r2.claimed, true);
  assert.equal(r2.streak, 2);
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

test('sanitizeSave clamps corrupted input and mergeLateSave preserves progress', () => {
  const now = new Date('2026-12-02T00:00:00Z');
  const bad = sanitizeSave({ coins: -500, lang: 'xx', upgrades: { nozzle: 999 }, zones: { fountain: { cleaned: 999 } } }, now, 'id');
  assert.equal(bad.coins, 0);
  assert.equal(bad.lang, 'id');
  assert.equal(bad.upgrades.nozzle, 5);
  assert.equal(bad.zones.fountain.cleaned, ZONES[0].patchCount);

  const live = createInitialState(now, 'en');
  live.coins = 120;
  live.zones.fountain.petRescued = true;
  const merged = mergeLateSave(live, { coins: 40, zones: { fountain: { cleaned: 10 } }, upgrades: { boots: 3 } }, now);
  assert.equal(merged.coins, 120);
  assert.equal(merged.zones.fountain.petRescued, true);
  assert.equal(merged.zones.fountain.cleaned, 10);
  assert.equal(merged.upgrades.boots, 3);
});

test('goal progression guides pet -> mud -> build -> upgrade -> zone 2', () => {
  const st = createInitialState(new Date('2026-12-02T00:00:00Z'), 'en');
  assert.equal(currentGoal(st).kind, 'pet');
  st.zones.fountain.petRescued = true;
  assert.equal(currentGoal(st).kind, 'mud');
  st.zones.fountain.cleaned = st.zones.fountain.total;
  assert.equal(currentGoal(st).kind, 'build');
  st.zones.fountain.built = true;
  st.coins = 100;
  assert.equal(currentGoal(st).kind, 'upgrade');
  st.upgrades.nozzle = 2;
  assert.equal(currentGoal(st).zoneId, 'slide');
  assert.ok(totalCleanRatio(st) > 0.4);
});
