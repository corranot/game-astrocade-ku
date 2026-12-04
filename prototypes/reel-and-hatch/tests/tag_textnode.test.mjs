// Potato play pass (4 Dec 2026): world tags with a countdown must not rewrite innerHTML or force a layout each tick.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const rd = (f) => fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
const core = rd('00_core.js'), farm = rd('60_farm.js'), nb = rd('62_neighbors.js');
assert.match(core, /tagSet=\(el,head,big,tail\)=>\{[^}]*_bt\.nodeValue=big/, 'tagSet updates only the countdown text node');
for (const [name, src] of [['farm', farm], ['neighbours', nb]]) {
  assert.match(src, /tagSet\(/, name + ' egg tags go through tagSet');
  assert.doesNotMatch(src, /it\.tag\.innerHTML=html|v\.tag\.innerHTML=html,v\.last=html,v\.w=0\)/, name + ' never rewrites a countdown tag with innerHTML');
  assert.match(src, /tag\._w\?\(/, name + ' reads tag sizes from the ResizeObserver cache');
}
console.log('tag text-node checks ok');
