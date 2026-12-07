// Every Game Settings key and rival entry the game reads exists in game_config.json with a sane value.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const cfg = JSON.parse(readFileSync(new URL('../game_config.json', import.meta.url)));
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const get = (p) => p.split('.').reduce((o, k) => (o == null ? o : o[k]), cfg);
const keys = [...html.matchAll(/key: '([a-zA-Z.]+)'/g)].map((m) => m[1]);
assert.ok(keys.length >= 8, 'settings panel registers its params');
for (const k of keys) assert.notStrictEqual(get(k), undefined, 'missing config key ' + k);
for (const k of ['runSpeedMult', 'foodMult', 'coinMult']) {
  const v = cfg.settings[k];
  assert.ok(typeof v === 'number' && v >= 0.5 && v <= 5, k);
}
assert.ok(Array.isArray(cfg.npcs) && cfg.npcs.length <= 5, 'up to 5 rivals');
for (const n of cfg.npcs) {
  assert.ok(n.name && n.name.length <= 14, 'rival name');
  for (const kind of ['idle', 'eat', 'jump', 'splash', 'react_player'])
    assert.ok(Array.isArray(n.quotes[kind]) && n.quotes[kind].length, n.name + ' ' + kind);
}
assert.deepStrictEqual(cfg.persistent_storage_config, { leaderboard: { sort_ascending: false } });
assert.ok(!/navigator\.vibrate/.test(html), 'haptics go through lib');
console.log('config tests passed');
