import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, bundle, source] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../game.js', import.meta.url), 'utf8'),
  readFile(new URL('../src/game.entry.js', import.meta.url), 'utf8'),
]);

assert.match(html, /<script\s+src=["']\.\/game\.js["']\s*>/,
  'the classic-script bundle must be loaded by the page');
assert.doesNotMatch(bundle, /(?:^|[;\n])\s*import(?:\s|["'{*])/,
  'the runtime bundle must not contain static imports');
assert.match(bundle, /window\.run\s*=\s*run\s*;/,
  'the host-facing run function must remain explicitly assigned');
assert.match(source, /\bimport\s+["'{*]/,
  'the source entry should retain the modules that the build bundles');

console.log('classic bundle entry wiring ok');
