// Exercise the actual save sanitizer to guard legacy-save compatibility without booting Three.js.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRO_LOGIC } from '../src/pro-logic.js';
const runtime = readFileSync(new URL('../src/game-runtime.js', import.meta.url), 'utf8');
const start = runtime.indexOf('const SAVE_V = 1;');
const end = runtime.indexOf('function withTimeout(', start);
assert.ok(start >= 0 && end > start, 'save sanitizer block exists');
const fragment = runtime.slice(start, end);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const { sanitize } = new Function('PRO_LOGIC', 'clamp', `${fragment}\nreturn { sanitize };`)(PRO_LOGIC, clamp);
const existing = {
  schemaVersion: 1, coins: 1234, life: 5678, lv: { tank: 2, suck: 3, speed: 4 }, gates: 5,
  left: [0.9, 0.8, 0.7, 0.6, 0.5, 1, 1, 1, 1, 1], unloads: 42,
  gold: [1, 2, 3, 4, 5, 0, 0, 0, 0, 0], own: ['p2', 'h3'], paint: 2, hat: 3,
  day: 20000, streak: 4, settings: { music: 0.2, sfx: 0.3, showFps: true },
};
const migrated = sanitize(existing);
assert.equal(migrated.coins, 1234);
assert.equal(migrated.life, 5678);
assert.deepEqual(migrated.lv, existing.lv);
assert.equal(migrated.gates, 5);
assert.deepEqual(migrated.left, existing.left);
assert.deepEqual(migrated.gold, existing.gold);
assert.deepEqual(migrated.own, existing.own);
assert.equal(migrated.paint, 2);
assert.equal(migrated.hat, 3);
assert.deepEqual({ firstLaunchSeen: migrated.firstLaunchSeen, sweetDay: migrated.sweetDay, sweetType: migrated.sweetType, sweetCount: migrated.sweetCount },
  { firstLaunchSeen: false, sweetDay: -1, sweetType: 0, sweetCount: 0 });
assert.equal(migrated.settings.haptics, true);
const recent = sanitize({ ...existing, firstLaunchSeen: true, sweetDay: 20001, sweetType: 3, sweetCount: 7 });
assert.deepEqual([recent.firstLaunchSeen, recent.sweetDay, recent.sweetType, recent.sweetCount], [true, 20001, 3, 7]);
console.log('save migration tests: ok');
