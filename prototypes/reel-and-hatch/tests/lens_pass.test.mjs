import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const atmosphere = await readFile(new URL('../js/53_atmos.js', import.meta.url), 'utf8');
const rendererModules = await Promise.all(
  ['../js/53_atmos.js', '../js/83_aura.js'].map(path =>
    readFile(new URL(path, import.meta.url), 'utf8')),
);

assert.match(atmosphere, /_lnOrigin=new THREE\.Vector2\(0,0\)/,
  'lens capture must define the framebuffer copy origin');
assert.match(atmosphere, /copyFramebufferToTexture\(_lnOrigin,LENS\.tex\)/,
  'lens capture must pass position before texture, per the Three.js renderer API');
assert.doesNotMatch(atmosphere, /copyFramebufferToTexture\(LENS\.tex\)/,
  'lens capture must not pass the texture as the position argument');

const copyCalls = rendererModules.flatMap(source =>
  [...source.matchAll(/copyFramebufferToTexture\(([^()]*)\)/g)].map(match => match[1]));
assert.ok(copyCalls.length >= 3, 'expected all lens and bloom framebuffer copies to be checked');
for (const args of copyCalls) {
  assert.ok(args.includes(','), `copyFramebufferToTexture must receive position and texture: ${args}`);
}

console.log('framebuffer copy calls pass position and texture');
