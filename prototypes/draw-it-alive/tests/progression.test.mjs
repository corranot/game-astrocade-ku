import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LEVELS } from '../levels.js';
import { STICKERS } from '../art.js';
import { migrateLegacyLevel, migrateV2Level, migrateV3Level, migrateV4Level, migrateV5Level, migrateV6Level, migrateV7Level, stickerChoices } from '../progress.js';

test('legacy completed chapter four flows into the new chapter without losing its milestone', () => {
  assert.equal(migrateLegacyLevel(19), 19);
  assert.equal(migrateLegacyLevel(20), 20);
  assert.equal(migrateLegacyLevel(21), 26);
  assert.equal(migrateLegacyLevel(39), 44);
  assert.equal(migrateLegacyLevel(40), 50);
  assert.equal(migrateLegacyLevel(-2), 0);
});

test('version 2 saves past Snowy Day go straight into Under the Sea; earlier levels are kept', () => {
  assert.equal(migrateV2Level(0), 0);
  assert.equal(migrateV2Level(24), 24);
  assert.equal(migrateV2Level(25), 25);
  assert.equal(migrateV2Level(37), 25);
  assert.equal(migrateV2Level(80), 25);
  assert.equal(migrateV2Level(-1), 0);
  assert.equal(migrateV2Level(migrateLegacyLevel(40)), 25);
});

test('the sea chapter adds five puzzles after Snowy Day, two of them with two parts', () => {
  assert.equal(LEVELS.length, 55);
  const sea = LEVELS.slice(25, 30);
  assert.ok(sea.every((lv) => typeof lv.back === 'function' && typeof lv.live === 'function'));
  assert.equal(sea.filter((lv) => Array.isArray(lv.parts) && lv.parts.length === 2).length, 2);
  assert.ok(sea.every((lv) => (lv.parts || [{ target: lv.target }]).every((p) => p.target.every(([x, y]) => x > 60 && x < 660 && y > 400 && y < 960))), 'every part sits in the play area, clear of the HUD');
});

test('the original twenty puzzles remain first, followed by five winter puzzles', () => {
  assert.ok(LEVELS.slice(20, 25).every((lv) => Array.isArray(lv.target) && lv.target.length > 1));
  assert.ok(LEVELS.slice(20, 25).every((lv) => typeof lv.back === 'function' && typeof lv.live === 'function'));
});

test('deep-sea stickers come only after the first 30 are complete', () => {
  assert.equal(STICKERS.length, 36);
  assert.deepEqual(stickerChoices(Array.from({ length: 30 }, (_, i) => i), STICKERS.length), [30, 31, 32, 33, 34, 35]);
});

test('winter stickers unlock only after the original 24 are complete', () => {
  assert.deepEqual(stickerChoices(Array.from({ length: 24 }, (_, i) => i), STICKERS.length), [24, 25, 26, 27, 28, 29]);
  assert.deepEqual(stickerChoices(Array.from({ length: 36 }, (_, i) => i), STICKERS.length), []);
});

test('new chapter, share and puzzle words exist in every existing language', async () => {
  const cfg = JSON.parse(await readFile(new URL('../game_config.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(cfg.strings).sort(), ['ar', 'bn', 'en', 'es', 'fr', 'hi', 'id', 'vi']);
  for (const words of Object.values(cfg.strings)) {
    for (const key of ['share', 'shareText', 'myDrawing', 'snowChapter', 'winterSet', 'snowOpen', 'L21', 'L22', 'L23', 'L24', 'L25', 'L26', 'L27', 'L28', 'L29', 'L29b', 'L30', 'L30b', 'seaOpen', 'seaSet', 'L31', 'L32', 'L33', 'L34', 'L34b', 'L35', 'L35b', 'nightOpen', 'shareCount', 'L36', 'L37', 'L38', 'L39', 'L39b', 'L40', 'L40b', 'farmOpen', 'L41', 'L42', 'L43', 'L44', 'L44b', 'L45', 'L45b', 'rescueOpen', 'showFriend', 'L46', 'L47', 'L48', 'L49', 'L49b', 'L50', 'L50b', 'fixOpen', 'L51', 'L52', 'L53', 'L54', 'L54b', 'L55', 'L55b', 'dinoOpen']) {
      assert.equal(typeof words[key], 'string', `missing ${key}`);
      assert.ok(words[key].length > 0, `empty ${key}`);
    }
  }
});

test('version 3 saves past Under the Sea resume at Starry Night, others keep their level', () => {
  assert.equal(migrateV3Level(0), 0);
  assert.equal(migrateV3Level(29), 29);
  assert.equal(migrateV3Level(30), 30);
  assert.equal(migrateV3Level(47), 30);
  assert.equal(migrateV3Level(-3), 0);
  assert.equal(migrateV3Level(migrateV2Level(37)), 25);
});

test('Starry Night adds five dark puzzles after the sea, two of them with two parts, clear of the HUD', () => {
  const night = LEVELS.slice(30, 35);
  assert.equal(night.length, 5);
  assert.ok(night.every((lv) => lv.dark && typeof lv.back === 'function' && typeof lv.live === 'function'));
  assert.equal(night.filter((lv) => Array.isArray(lv.parts) && lv.parts.length === 2).length, 2);
  assert.ok(night.every((lv) => (lv.parts || [{ target: lv.target }]).every((p) => p.target.every(([x, y]) => x > 60 && x < 660 && y > 540 && y < 960))));
});

test('version 4 saves past Starry Night resume at Sunny Farm, others keep their level', () => {
  assert.equal(migrateV4Level(34), 34);
  assert.equal(migrateV4Level(35), 35);
  assert.equal(migrateV4Level(52), 35);
  assert.equal(migrateV4Level(-1), 0);
  assert.equal(migrateV4Level(migrateV3Level(41)), 30);
});

test('Sunny Farm adds five daytime puzzles after the night, two of them with two parts, clear of the HUD', () => {
  const farm = LEVELS.slice(35, 40);
  assert.equal(farm.length, 5);
  assert.ok(farm.every((lv) => !lv.dark && typeof lv.back === 'function' && typeof lv.live === 'function'));
  assert.equal(farm.filter((lv) => Array.isArray(lv.parts) && lv.parts.length === 2).length, 2);
  assert.ok(farm.every((lv) => (lv.parts || [{ target: lv.target }]).every((p) => p.target.every(([x, y]) => x > 60 && x < 660 && y > 540 && y < 960))));
});

test('version 5 saves past Sunny Farm resume at Rescue Friends, others keep their level', () => {
  assert.equal(migrateV5Level(39), 39);
  assert.equal(migrateV5Level(40), 40);
  assert.equal(migrateV5Level(63), 40);
  assert.equal(migrateV5Level(-1), 0);
  assert.equal(migrateV5Level(migrateV4Level(52)), 35);
});

test('Rescue Friends adds five daytime puzzles after the farm, two of them with two parts, clear of the HUD', () => {
  const rescue = LEVELS.slice(40, 45);
  assert.equal(rescue.length, 5);
  assert.ok(rescue.every((lv) => !lv.dark && typeof lv.back === 'function' && typeof lv.live === 'function'));
  assert.equal(rescue.filter((lv) => Array.isArray(lv.parts) && lv.parts.length === 2).length, 2);
  assert.ok(rescue.every((lv) => (lv.parts || [{ target: lv.target }]).every((p) => p.target.every(([x, y]) => x > 60 && x < 660 && y > 540 && y < 960))));
});

test('version 6 saves past Rescue Friends go straight into Fix It Up; earlier levels are kept', () => {
  assert.equal(migrateV6Level(44), 44);
  assert.equal(migrateV6Level(45), 45);
  assert.equal(migrateV6Level(60), 45);
  assert.equal(migrateV6Level(-3), 0);
  assert.equal(migrateV6Level(1.5), 0);
});

test('Fix It Up adds five puzzles, two with two parts, all inside the play area', () => {
  const fix = LEVELS.slice(45, 50);
  assert.ok(fix.every((lv) => typeof lv.back === 'function' && typeof lv.live === 'function'));
  assert.equal(fix.filter((lv) => Array.isArray(lv.parts) && lv.parts.length === 2).length, 2);
  assert.ok(fix.every((lv) => (lv.parts || [{ target: lv.target }]).every((p) => p.target.every(([x, y]) => x > 60 && x < 660 && y > 400 && y < 960))));
});

test('version 7 saves past Fix It Up go straight into Dino Land; earlier levels are kept', () => {
  assert.equal(migrateV7Level(0), 0);
  assert.equal(migrateV7Level(49), 49);
  assert.equal(migrateV7Level(50), 50);
  assert.equal(migrateV7Level(83), 50);
  assert.equal(migrateV7Level(-3), 0);
});

test('Dino Land adds five puzzles after Fix It Up, two of them with two parts, inside the play area', () => {
  const dino = LEVELS.slice(50, 55);
  assert.ok(dino.every((lv) => typeof lv.back === 'function' && typeof lv.live === 'function'));
  assert.equal(dino.filter((lv) => Array.isArray(lv.parts) && lv.parts.length === 2).length, 2);
  assert.ok(dino.every((lv) => (lv.parts || [{ target: lv.target }]).every((p) => p.target.every(([x, y]) => x > 60 && x < 660 && y > 400 && y < 960))));
});
