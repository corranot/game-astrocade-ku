import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG_DEFAULTS, fillDefaults } from '../config-defaults.js';

// an old saved snapshot without the newer `perf` block and string keys starts cleanly
const stale = { cat: { speed: 9 }, strings: { en: { title1: 'MY TITLE' } } };
fillDefaults(stale);
assert.equal(stale.perf.potatoMs, CONFIG_DEFAULTS.perf.potatoMs);
assert.equal(stale.cat.speed, 9, "the creator's own values win");
assert.equal(stale.cat.jump, CONFIG_DEFAULTS.cat.jump);
assert.equal(stale.strings.en.title1, 'MY TITLE');
assert.equal(stale.strings.en.share, CONFIG_DEFAULTS.strings.en.share);
assert.deepEqual(stale.hats, CONFIG_DEFAULTS.hats);
stale.hats[0].at = 1; assert.equal(CONFIG_DEFAULTS.hats[0].at, 100, 'defaults are copied, never shared');

// the defaults module stays in step with game_config.json
const cfg = JSON.parse(readFileSync(new URL('../game_config.json', import.meta.url)));
delete cfg.persistent_storage_config;
assert.deepEqual(CONFIG_DEFAULTS, cfg, 'config-defaults.js must match game_config.json');
console.log('config-defaults: ok');
