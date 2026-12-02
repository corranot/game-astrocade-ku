import assert from 'node:assert/strict';
import { LEVELS } from '../modules/levels.js';
import { effectiveLevelDefinition, extendProgressArray, normalizePrefs, starsForSolvedLevel, validateLevels, dailyLevel, dayKey, weekKey, nextDayKey, giftMeter, dayGift, qualityStep, goldenLevel, TUNE } from '../modules/rules.js';
import { LEVEL_ASSETS } from '../modules/levels.js';
import { readFileSync } from 'node:fs';
import { TABLES, setLang, t } from '../modules/strings.js';
import { fitLines } from '../modules/util.js';

assert.equal(LEVELS.length, 72, 'the campaign should contain 60 original levels plus six Snow World and six Candy World levels');
assert.deepEqual(validateLevels(LEVELS), [], 'all levels should satisfy the scene data contract');
assert.deepEqual(LEVELS.slice(60).map((level) => level.n), [61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72]);
assert.ok(LEVELS.slice(66).every((level) => level.bg.includes('candy') && level.things.filter((q) => q.role === 'target').length === 1 && level.things.filter((q) => q.role === 'decoy').length === 2));
assert.ok(LEVELS.slice(60, 66).every((level) => level.bg.includes('snow') && level.things.filter((q) => q.role === 'target').length === 1 && level.things.filter((q) => q.role === 'decoy').length === 2));
const assetMap = JSON.parse(readFileSync(new URL('../asset_map.json', import.meta.url), 'utf8'));
for (const levelAssets of LEVEL_ASSETS.slice(60)) for (const asset of levelAssets) assert.ok(assetMap[asset], `asset_map should include ${asset}`);
const oldStars = Array(60).fill(0); oldStars[59] = 3;
const migratedStars = extendProgressArray(oldStars, 72, 3);
assert.equal(migratedStars[59], 3, 'migration must preserve a completed level 60');
assert.deepEqual(migratedStars.slice(60), Array(12).fill(0), 'new levels should start with safe zero progress');

const original = LEVELS[2].things[0].x;
const edited = effectiveLevelDefinition(LEVELS, 3, { levelEdits: { 3: { 0: { x: 500, y: 620, w: 190 } } } });
assert.equal(edited.things[0].x, 500, 'editor override should apply by stable thing index');
assert.equal(LEVELS[2].things[0].x, original, 'play-safe clone must not mutate authored levels');
assert.notEqual(edited, LEVELS[2], 'effective level must be a copy');
const clamped = effectiveLevelDefinition(LEVELS, 3, { levelEdits: { 3: { 0: { x: 9000, y: -50, w: 9999 } } } });
assert.ok(clamped.things[0].x <= 705 && clamped.things[0].y >= 160 && clamped.things[0].w <= 620, 'malformed editor values must be bounded');
assert.equal(starsForSolvedLevel(), 3, 'solving earns full stars regardless of optional exploration');
assert.deepEqual(normalizePrefs({ music: false, effects: true }, { haptics: false }), {
  music: false, effects: true, haptics: false, reduceMotion: false,
});
const textMetrics = { font: '', direction: 'ltr', measureText(text) { const size = Number((this.font.match(/(\\d+)px/) || [0, 28])[1]); return { width: Array.from(text).length * size * 0.55 }; } };
for (const [language, table] of Object.entries(TABLES)) {
  const snowTab = fitLines(textMetrics, table.world_snow, 34, 140, true);
  assert.ok(snowTab.lines.length <= 2 && snowTab.size >= 20, `${language} Snow World map label should fit the shared tab at a readable size`);
  const candyTab = fitLines(textMetrics, table.world_candy, 34, 140, true);
  assert.ok(candyTab.lines.length <= 2 && candyTab.size >= 20, `${language} Candy World map label should fit the shared tab at a readable size`);
  for (const key of ['settings', 'music', 'effects', 'haptics', 'reduce_motion', 'on', 'off', 'back', 'move', 'resize', 'reset', 'world_snow', 'world_candy', 'new_badge', 'share', 'world_share',
    'hint', 'stars', 'stickers', 'gift_word', 'day_n', 'daily_short', 'daily_got', 'daily_tomorrow', 'tomorrow', 'gift', 'gift_got', 'world_done', 'skip', 'golden', 'perfect', 'record', 'rec_fast', 'rec_day']) {
    assert.ok(typeof table[key] === 'string' && table[key].length > 0, `${language} should translate ${key}`);
  }
  for (const level of LEVELS) {
    assert.ok(table[level.prompt] && table[level.win], `${language} should translate level ${level.n} prompt and win text`);
  }
}
// today's picture: a stable level per local day, never the same two days running, every level reached within a cycle
const seen = new Set(); let key = '2026-11-26', prev = 0;
for (let i = 0; i < LEVELS.length; i++) { const n = dailyLevel(key, LEVELS.length); assert.ok(n >= 1 && n <= LEVELS.length); assert.notEqual(n, prev, 'daily level must change day to day'); seen.add(n); prev = n; key = nextDayKey(key); }
assert.equal(seen.size, LEVELS.length, 'daily picture cycles through every level');
assert.equal(dailyLevel('2026-11-26', 72), dailyLevel('2026-11-26', 72), 'daily level is deterministic');
assert.equal(nextDayKey('2026-12-31'), '2027-01-01');
assert.match(dayKey(new Date(2026, 10, 26, 23, 59)), /^2026-11-26$/);
// play-time gift box: the first fills in TUNE.giftFirstSec of play, later ones in TUNE.giftThenSec; it is due only when full and never overfills
assert.deepEqual(giftMeter(0, 0), { need: TUNE.giftFirstSec, frac: 0, due: false });
assert.equal(giftMeter(TUNE.giftFirstSec / 2, 0).frac, 0.5); assert.equal(giftMeter(TUNE.giftFirstSec - 1, 0).due, false);
assert.equal(giftMeter(TUNE.giftFirstSec, 0).due, true); assert.equal(giftMeter(9999, 0).frac, 1);
assert.equal(giftMeter(TUNE.giftFirstSec, 1).due, false); assert.equal(giftMeter(TUNE.giftThenSec, 1).due, true);
// seven-day gift strip: days played map to day 1..7 and wrap; every day pays at least one hint, day 7 the most; a skipped day changes nothing (only the count is passed)
assert.deepEqual([1, 2, 7, 8, 14, 15].map((d) => dayGift(d).day), [1, 2, 7, 1, 7, 1]);
assert.ok(TUNE.dayHints.length === 7 && TUNE.dayHints.every((h) => h >= 1) && dayGift(7).hints === Math.max(...TUNE.dayHints));
assert.equal(dayGift(0).day, 1);
// adaptive quality only steps down, one step per slow window
assert.equal(qualityStep(2, 0), 2); assert.equal(qualityStep(2, TUNE.fpsWindow), 1); assert.equal(qualityStep(0, 99), 0);
// golden pictures: one in TUNE.goldenEvery, evenly spaced, never levels 1-2 or a world's last level, a different set tomorrow
const gold = (k) => LEVELS.map((l) => l.n).filter((n) => goldenLevel(n, k));
assert.ok(gold('2026-11-26').every((n) => n >= 3 && n % 6 !== 0));
assert.ok(gold('2026-11-26').length >= 5 && gold('2026-11-26').length <= 9, 'about one level in eight is golden');
assert.notDeepEqual(gold('2026-11-26'), gold('2026-11-27'), 'golden levels shift each day');
setLang('id'); assert.equal(t('settings'), 'SETELAN');
setLang('ar'); assert.ok(t('settings').length > 0);
// before/after handle: a word for each side in every language, and a sweep that ends inside the picture
for (const [code, tb] of Object.entries(TABLES)) assert.ok(tb.before && tb.after && tb.before !== tb.after, code + ' names both sides of the handle');
assert.ok(TUNE.wipeRest > 0.04 && TUNE.wipeRest < TUNE.wipePeek && TUNE.wipePeek <= 0.96 && TUNE.wipeSec > 0 && TUNE.wipeAt > 1.6, 'the handle rests inside the picture, after the card has settled');
// result card flows on: NEXT opens by itself only after the before/after handle has finished its sweep
assert.ok(1.1 + TUNE.autoNext > TUNE.wipeAt + TUNE.wipeSec && TUNE.autoNextWorld >= TUNE.autoNext, 'auto NEXT waits for the handle');
// weekly board: the week is keyed by its UTC Monday; no passive wait between pictures reaches 5 s
assert.equal(weekKey(new Date(Date.UTC(2026, 11, 1, 12))), '2026-11-30');
assert.equal(weekKey(new Date(Date.UTC(2026, 10, 30, 0, 0))), '2026-11-30');
assert.equal(weekKey(new Date(Date.UTC(2026, 11, 6, 23, 59))), '2026-11-30');
assert.equal(weekKey(new Date(Date.UTC(2026, 11, 7, 0, 0))), '2026-12-07');
assert.ok(1.1 + TUNE.autoNext < 5 && 1.1 + TUNE.autoNextWorld < 5, 'last rub to the next picture stays under 5 s');
for (const [code, tb] of Object.entries(TABLES)) assert.ok(tb.week_n.includes('{n}') && tb.week_share.includes('{n}') && tb.week_share.length <= 140, code + ' has the weekly lines');
{
  const saved = { reached: 5, week: { k: '2026-11-30', n: 7 } };
  globalThis.window = { lib: { getUserGameState: async () => ({ state: saved }), saveUserGameState: async () => ({}), log() {} } };
  const SV = await import('../modules/save.js');
  SV.S.week = { k: '2026-11-30', n: 9 }; await SV.startRead();
  assert.deepEqual(SV.S.week, { k: '2026-11-30', n: 9 }, 'same week keeps the larger count');
}
console.log('Core rules, all 72 levels/assets, save migration defaults, and eight-language labels passed.');
