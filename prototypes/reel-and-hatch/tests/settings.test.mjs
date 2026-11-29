// Settings survive load/save, including older save files that predate the accessibility toggles.
import assert from 'node:assert';
import fs from 'node:fs';
import { normalizeSettings } from '../js/settings.js';
const core = fs.readFileSync(new URL('../js/00_core.js', import.meta.url), 'utf8');
assert.ok(core.includes('normalizeSettings(st)'), 'saved settings use the pure normalizer');

assert.deepStrictEqual(normalizeSettings(), { sfx: 1, sens: 1, showFps: false, vib: 1, shake: 1 });
assert.deepStrictEqual(normalizeSettings({ sfx: 0, sens: 0.5, showFps: true, vib: 0, shake: 0 }),
  { sfx: 0, sens: 0.5, showFps: true, vib: 0, shake: 0 });
assert.deepStrictEqual(normalizeSettings({ sfx: -8, sens: 99, vib: 2, shake: -1 }),
  { sfx: 0, sens: 2.5, showFps: false, vib: 1, shake: 0 });
assert.deepStrictEqual(normalizeSettings({ sfx: NaN, sens: 'bad', vib: null, shake: Infinity }),
  { sfx: 1, sens: 1, showFps: false, vib: 1, shake: 1 });
console.log('settings ok');
