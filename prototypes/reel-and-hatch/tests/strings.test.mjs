// Language packs: the slim strings module picks the same language as 00_core and every pack is mapped.
import assert from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import { LANGS, STR, STR_MORE, PACK, pickLangFrom } from '../js/strings.js';

assert.deepStrictEqual(LANGS, ['en']);
assert.ok(Object.keys(STR).length > 500, 'English table present');
for (const k in STR) assert.ok(typeof STR[k][0] === 'string', 'english row ' + k);
assert.strictEqual(Object.keys(STR_MORE).length, 46);
for (const l of Object.keys(STR_MORE)) assert.ok(PACK[l] || Object.keys(STR_MORE[l]).length > 500, 'pack url or built-in text for ' + l);
for (const l of ['id', 'es', 'pt']) {
  assert.ok(!PACK[l] && Object.keys(STR_MORE[l]).length > 500, l + ' built in');
  for (const k of Object.keys(STR)) assert.ok(STR_MORE[l][k] != null || STR[k][0] != null, `${l} translation/fallback for ${k}`);
}

// Every literal shown through TX, plus static data-tx labels, must have an Indonesian translation.
const uiKey = text => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return 'u_' + h.toString(36);
};
const uiStrings = new Set();
const txLiteral = /\bTX\((?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')/g;
for (const file of readdirSync(new URL('../js/', import.meta.url)).filter(name => name.endsWith('.js'))) {
  const source = readFileSync(new URL(`../js/${file}`, import.meta.url), 'utf8');
  for (const match of source.matchAll(txLiteral)) {
    const encoded = match[1] !== undefined
      ? `"${match[1]}"`
      : `"${match[2].replace(/"/g, '\\"').replace(/\\'/g, "'")}"`;
    try { uiStrings.add(JSON.parse(encoded)); } catch {}
  }
}
const pageHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
for (const match of pageHtml.matchAll(/data-tx="([^"]+)"/g)) uiStrings.add(match[1]);
for (const text of uiStrings) {
  const key = uiKey(text);
  assert.ok(STR[key] || STR_MORE.id[key] != null, `Indonesian UI string missing: ${text}`);
  assert.ok(STR_MORE.id[key] != null, `Indonesian UI translation missing for: ${text}`);
}

assert.strictEqual(pickLangFrom(['id-ID']), 'id');
assert.strictEqual(pickLangFrom(['in']), 'id');
assert.strictEqual(pickLangFrom(['zh-TW']), 'zh-Hant');
assert.strictEqual(pickLangFrom(['zh-CN']), 'zh');
assert.strictEqual(pickLangFrom(['xx', 'fr-FR']), 'fr');
assert.strictEqual(pickLangFrom(['xx']), 'en');
assert.strictEqual(pickLangFrom(['en-US']), 'en');
console.log('strings ok');
