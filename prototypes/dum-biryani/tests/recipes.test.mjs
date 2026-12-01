import assert from 'node:assert/strict';
import { RECIPES, RECIPE_COUNT, validateRecipes } from '../src/recipes.js';
assert.equal(validateRecipes(), true);
assert.equal(RECIPES.length, 8);
assert.equal(RECIPE_COUNT, 8);
assert.equal(new Set(RECIPES.map((r) => r.id)).size, 8);
// the first six keep their original timing; new dishes are appended, never inserted (saves store a count)
assert.deepEqual(RECIPES.map((r) => r.win), [1, 0.92, 0.84, 0.76, 0.7, 0.64, 0.58, 0.54]);
assert.deepEqual(RECIPES.map((r) => r.id), ['hyd', 'dha', 'kol', 'luc', 'man', 'nas', 'sin', 'mal']);
assert.equal(RECIPES.find((r) => r.id === 'sin').potatoes, 6);
assert.equal(validateRecipes(RECIPES.slice(0, 6)), false);
assert.equal(RECIPES.find((r) => r.id === 'kol').potatoes, 8);
assert.equal(validateRecipes([{ ...RECIPES[0], id: 'hyd' }, { ...RECIPES[0], id: 'hyd' }]), false);
assert.equal(validateRecipes(RECIPES.map((r, i) => i === 3 ? { ...r, win: 0.99 } : r)), false);
assert.equal(Object.isFrozen(RECIPES) && RECIPES.every(Object.isFrozen), true);
console.log('recipe tests passed');
