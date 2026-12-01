import assert from 'node:assert/strict';
import { RECIPES } from '../src/recipes.js';
import { DISH_SIGNATURES } from '../src/signature-garnish.js';
assert.equal(DISH_SIGNATURES.length, 8);
assert.deepEqual(DISH_SIGNATURES.map((x) => x.id), ['hyd', 'dha', 'kol', 'luc', 'man', 'nas', 'sin', 'mal']);
assert.equal(new Set(DISH_SIGNATURES.map((x) => x.kind)).size, 8);
assert.ok(DISH_SIGNATURES.every((x) => /^#[0-9a-f]{6}$/i.test(x.color)));
assert.deepEqual(DISH_SIGNATURES.map((x) => x.id), RECIPES.map((r) => r.id));
console.log('signature garnish tests passed');
