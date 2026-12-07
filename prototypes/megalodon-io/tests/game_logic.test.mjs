import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRoundCoins,
  dailyMissionSlots,
  DEFAULT_TUNING,
  deepDiveForDate,
  DEEP_DIVE_BIOMES,
  normalizeTuning,
  playerSpawnShield,
} from '../game_logic.mjs';

test('tuning defaults and clamps protect runtime ranges', () => {
  assert.deepEqual(normalizeTuning(), DEFAULT_TUNING);
  assert.deepEqual(normalizeTuning({
    playerSpeed: -5, rivalSpeed: 99, rivals: 3.6, eventEvery: 1,
    aggression: 'bad', coinMul: 8,
  }), {
    playerSpeed: 0.5, rivalSpeed: 2, rivals: 4, eventEvery: 10,
    aggression: 1, coinMul: 5,
  });
});

test('daily mission slots are deterministic, unique and capped at three', () => {
  const keys = ['fish', 'rivals', 'tier', 'frenzy', 'coins', 'revenge'];
  const today = dailyMissionSlots('2026-06-08', keys);
  assert.deepEqual(today, dailyMissionSlots('2026-06-08', keys));
  assert.equal(today.length, 3);
  assert.equal(new Set(today.map((entry) => entry.t)).size, 3);
  assert.deepEqual(today.map((entry) => entry.lv), [0, 1, 2]);
  assert.equal(dailyMissionSlots('2026-06-08', []).length, 0);
  assert.equal(dailyMissionSlots('2026-06-08', ['only']).length, 1);
});

test('daily dive moods rotate in a predictable four-day cycle', () => {
  const moods = ['2026-06-08', '2026-06-09', '2026-06-10', '2026-06-11'].map(deepDiveForDate);
  assert.equal(new Set(moods).size, 4);
  assert.deepEqual(new Set(moods), new Set(Object.keys(DEEP_DIVE_BIOMES)));
  assert.equal(deepDiveForDate('not-a-date'), 'reef');
});

test('round coin formula preserves win, podium, jaw and daily bonuses', () => {
  assert.equal(calculateRoundCoins({ mass: 10, rank: 1 }), 76);
  assert.equal(calculateRoundCoins({ mass: 10, rank: 4 }), 16);
  assert.equal(calculateRoundCoins({ mass: 10, kills: 2, rank: 2, jaws: 2, dailyBonus: true }), 156);
});

test('first completed run gets a short learning shield, later runs use normal shield', () => {
  assert.equal(playerSpawnShield(0), 7);
  assert.equal(playerSpawnShield(1), 2.5);
  assert.equal(playerSpawnShield(10), 2.5);
});
