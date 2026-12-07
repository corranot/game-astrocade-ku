import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [atmosphere, aura, bundle] = await Promise.all([
  readFile(new URL('../js/53_atmos.js', import.meta.url), 'utf8'),
  readFile(new URL('../js/83_aura.js', import.meta.url), 'utf8'),
  readFile(new URL('../game.js', import.meta.url), 'utf8'),
]);

assert.doesNotMatch(atmosphere, /copyFramebufferToTexture/,
  'lens pass must not copy the WebGL framebuffer (avoids mobile tile flush and radial blur)');
assert.doesNotMatch(aura, /copyFramebufferToTexture/,
  'aura bloom must not copy the WebGL framebuffer or blur the full screen');
assert.doesNotMatch(bundle, /copyFramebufferToTexture/,
  'bundled game.js must remain free of framebuffer copy stalls');
assert.match(atmosphere, /document\.getElementById\("lensFx"\)/,
  'action cutscene lens tint must use the lightweight CSS #lensFx overlay');
assert.match(atmosphere, /#9beeff/,
  'atmosphere table must include the 11th biome (Crystal Reef)');

console.log('zero-blur CSS lens pass and zero framebuffer-copy guards ok');

