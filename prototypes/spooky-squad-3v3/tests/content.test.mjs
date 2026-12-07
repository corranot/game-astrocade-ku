import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HTML } from './_pure.mjs';

// every language carries every English string (no raw keys on screen)
const starts = [...HTML.matchAll(/\n {8}(en|id|hi|vi|es|bn|ar): \{\n/g)];
assert.equal(starts.length, 7, 'seven language tables');
const keys = (from) => {
  const body = HTML.slice(from, HTML.indexOf('\n        },', from));
  return new Set([...body.matchAll(/\n {10}([A-Za-z0-9_]+):/g)].map((m) => m[1]));
};
const tables = Object.fromEntries(starts.map((m) => [m[1], keys(m.index)]));
for (const [lang, ks] of Object.entries(tables)) {
  const missing = [...tables.en].filter((k) => !ks.has(k));
  assert.deepEqual(missing, [], lang + ' is missing strings');
}

// store metadata is valid and consistent
const ld = JSON.parse(HTML.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const meta = HTML.match(/name="description"\s+content="([^"]+)"/)[1];
assert.equal(ld.description, meta);
assert.equal(ld.playMode, 'SinglePlayer');
JSON.parse(readFileSync(new URL('../game_config.json', import.meta.url), 'utf8'));

// the platform hook is defined before any module script, and raw vibration is gone
assert.ok(HTML.indexOf('window.run = function (mode)') < HTML.indexOf('<script type="module">'));
assert.ok(!HTML.includes('navigator.vibrate'));
assert.ok(!HTML.includes('id="rapierB64"') && !HTML.includes('RAPIER: '), 'physics wasm payload + glue removed');
console.log('content tests passed');
