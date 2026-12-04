// The baked collision grids must match a fresh build of the seeded world (tools/bake-solid.mjs --check), else the hero
// walks through new scenery or bumps into removed scenery. Needs Playwright's Chromium; skipped where it is missing.
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { test } from 'node:test';
const require = createRequire(import.meta.url);
let pw = null; try { pw = require.resolve('playwright'); } catch {}
test('collision bake is up to date', { skip: !pw && 'playwright not installed', timeout: 180000 }, () => {
  const out = execFileSync('node', [new URL('../tools/bake-solid.mjs', import.meta.url).pathname, '--check'], { encoding: 'utf8' });
  assert.match(out, /up to date/);
});
