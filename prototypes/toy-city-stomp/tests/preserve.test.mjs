import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const cfg = JSON.parse(await readFile(new URL('../game_config.json', import.meta.url), 'utf8'));
assert.deepEqual(cfg.growth, { base: 150, ratio: 1.7, stages: 8, baseScale: 1.7, scaleRatio: 1.25 }, 'growth rules and all eight stages stay unchanged');
assert.deepEqual(cfg.persistent_storage_config.leaderboard, { sort_ascending: false }, 'leaderboard declaration remains unchanged');
assert.equal(cfg.moves.length + 1, 10, 'the basic stomp plus nine shop moves remain available');
for (const lang of ['en', 'id', 'ar', 'es', 'vi', 'hi', 'bn']) {
  for (const key of ['share', 'shareScore', 'shareStage']) assert.ok(cfg.strings[lang][key], `${lang} has ${key}`);
}
console.log('preservation checks passed');
