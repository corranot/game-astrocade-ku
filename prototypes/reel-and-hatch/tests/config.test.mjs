// Game settings: every slider in 90_boot.js maps to a CFG_DEF default in 00_core.js and a seed in game_config.json.
import assert from 'node:assert';
import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync(new URL('../game_config.json', import.meta.url)));
const core = fs.readFileSync(new URL('../js/00_core.js', import.meta.url), 'utf8');
const boot = fs.readFileSync(new URL('../js/90_boot.js', import.meta.url), 'utf8');
const def = Function('return ' + core.match(/CFG_DEF=(\{.*?\}\})/)[1])();
const params = Function('return ' + boot.match(/const PARAMS=(\[\[.*?\]\]);/)[1])();
assert.ok(params.length >= 3);
for (const [label, key, min, max, step] of params) {
  const [a, b] = key.split('.');
  assert.strictEqual(typeof def[a][b], 'number', 'CFG_DEF has ' + key);
  assert.ok(cfg[a][b] > 0, 'game_config seeds ' + key);
  assert.ok(min > 0 && min <= def[a][b] && def[a][b] <= max && step > 0, label + ' range holds the default');
}
assert.ok(cfg.persistent_storage_config.leaderboard, 'leaderboard kept');
console.log('config ok');
