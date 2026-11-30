// PROTOTYPE - NOT FOR PRODUCTION
// Unit tests for the pure modules: step machine, coverage grid, save migration, content and strings.
// Run: node --test prototypes/muddy-pet-rescue/tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import * as ST from '../modules/steps.js';
import { Coverage } from '../modules/rub.js';
import { fresh, migrate, VERSION } from '../modules/save.js';
import { PETS, LOOKS, LOOK_SETS, FAMILIES } from '../modules/pets.js';
import { LANGS, KEYS, table, setLang, t, detect, isRtl } from '../modules/strings.js';
import { CONFIG, tune } from '../modules/config.js';
import { rng } from '../modules/util.js';
import { readFileSync } from 'node:fs';

test('recipes parse in the fixed step order', () => {
  assert.deepEqual(ST.parseRecipe('F M R L A'), ['free', 'mud', 'rinse', 'look', 'adopt']);
  assert.deepEqual(ST.parseRecipe('A L R M F'), ['free', 'mud', 'rinse', 'look', 'adopt']);
  assert.throws(() => ST.parseRecipe('F X A'));
});

test('every playable pet recipe is valid for its place in the roster', () => {
  PETS.forEach((p, i) => assert.deepEqual(ST.recipeProblems(ST.parseRecipe(p.recipe), i + 1), [], p.id));
});

test('progress never goes back and completes once', () => {
  const run = ST.startPet(['free', 'mud', 'look', 'adopt']);
  assert.equal(ST.current(run), 'free');
  assert.equal(ST.report(run, 1), true);
  assert.equal(ST.report(run, 1), false);
  assert.equal(ST.advance(run), 'mud');
  ST.report(run, 0.6, 0.92); ST.report(run, 0.2, 0.92);
  assert.equal(run.progress, 0.6);
  assert.equal(ST.report(run, 0.95, 0.92), true);
  ST.advance(run); assert.equal(ST.advance(run), 'adopt');
  assert.equal(ST.advance(run), null); assert.equal(run.done, true); assert.equal(ST.current(run), null);
});

test('golden pets: never the first two, always the third on day one, seeded after', () => {
  assert.equal(ST.isGolden(0, 5, 5, 1, rng), false);
  assert.equal(ST.isGolden(1, 5, 5, 1, rng), false);
  assert.equal(ST.isGolden(2, 5, 5, 0, rng), true);
  assert.equal(ST.isGolden(7, 9, 5, 0.3, rng), ST.isGolden(7, 9, 5, 0.3, rng));
  assert.equal(ST.isGolden(7, 9, 5, 0, rng), false);
});

test('coverage counts live cells and reaches 100%', () => {
  const c = new Coverage(100, 100, 10, 10);
  assert.equal(c.fill((x) => (x < 50 ? 1 : 0)), 50);
  assert.equal(c.stamp(75, 50, 30), 0); // nothing live on the right
  c.stamp(25, 50, 80);
  assert.equal(c.pct(), 1);
  assert.equal(c.remainingCentre(), null);
  const e = new Coverage(10, 10, 2, 2); e.fill(() => 0); assert.equal(e.pct(), 1);
});

test('save migration survives broken and old input', () => {
  for (const bad of [null, 3, 'x', [], { adopted: 'no', pet: -4, prefs: 7 }]) {
    const s = migrate(bad, 10);
    assert.equal(s.v, VERSION); assert.ok(Array.isArray(s.adopted)); assert.ok(s.pet >= 0); assert.equal(typeof s.prefs.music, 'boolean');
  }
  const kept = migrate({ pet: 3, adopted: [{ id: 'biscuit' }, { nope: 1 }], prefs: { music: false } }, 1);
  assert.equal(kept.pet, 3); assert.equal(kept.adopted.length, 1); assert.equal(kept.prefs.music, false); assert.equal(kept.prefs.sounds, true);
  assert.equal(fresh(4).firstDay, 4);
});

test('looks and families referenced by pets exist', () => {
  const ids = new Set(LOOKS.map((l) => l.id));
  for (const [pet, set] of Object.entries(LOOK_SETS)) { assert.ok(PETS.find((p) => p.id === pet), pet); for (const id of set) assert.ok(ids.has(id), id); }
  for (const l of LOOKS) { assert.equal(l.rect.length, 4); assert.ok(KEYS.includes(l.label), l.label); }
  assert.ok(FAMILIES.length >= 2);
  for (const p of PETS.filter((q) => q.art)) { assert.ok(p.eyes.length >= 2, p.id); assert.ok(p.anchors && p.anchors.neck, p.id); }
});

test('every string exists in all languages and fills its vars', () => {
  for (const k of KEYS) { assert.equal(table[k].length, LANGS.length, k); for (const s of table[k]) assert.ok(s && s.trim(), k); }
  setLang('id'); assert.equal(t('share.title', { name: 'Biscuit' }), 'Aku menyelamatkan Biscuit!');
  setLang('ar'); assert.equal(isRtl(), true);
  setLang('zz'); assert.equal(t('lang.name'), 'English');
  assert.equal(detect({ languages: ['fr-FR'], language: 'fr' }), 'fr');
  assert.equal(detect({ languages: ['de'], language: 'de' }), 'en');
});

test('tuning overrides only apply in range', () => {
  for (const [k, c] of Object.entries(CONFIG)) assert.ok(c.min <= c.value && c.value <= c.max, k);
  assert.equal(tune('hint.idleS', { tuning: { 'hint.idleS': 6 } }), 6);
  assert.equal(tune('hint.idleS', { tuning: { 'hint.idleS': 99 } }), CONFIG['hint.idleS'].value);
  assert.throws(() => tune('nope', {}));
});

test('places 1-2: ten playable pets, each with art, rig, eyes, look set and a known obstacle', () => {
  const play = PETS.filter((p) => p.art);
  assert.equal(play.length, 10);
  const map = JSON.parse(readFileSync(new URL('../asset_map.json', import.meta.url)));
  for (const p of play) {
    assert.ok(map[p.art], p.id + ' art in asset map');
    assert.ok(['box', 'car', 'behind', 'sunk', 'top'].includes(p.free.kind), p.id);
    if (p.free.obj) assert.ok(map[p.free.obj], p.id + ' obstacle in asset map');
    assert.equal(p.eyes.length, 2, p.id);
    assert.equal(LOOK_SETS[p.id].length, 3, p.id);
    for (const l of LOOK_SETS[p.id]) assert.ok(LOOKS.find((x) => x.id === l), l);
    const steps = ST.parseRecipe(p.recipe);
    if (steps.includes('burrs')) assert.ok(p.burrs > 0, p.id + ' burrs count');
    if (steps.includes('patch')) assert.ok(p.sore, p.id + ' sore spot');
    assert.ok(['kibble', 'fish', 'carrot', 'apple', 'seeds', 'grass', 'milk'].includes(p.food), p.id);
    assert.ok(KEYS.includes('goal.free.' + p.species), p.id + ' free goal');
    assert.ok(KEYS.includes('ui.place.' + p.place), p.place);
  }
  for (const s of ST.STEPS.filter((x) => x !== 'free')) assert.ok(KEYS.includes('goal.' + s), 'goal.' + s);
  for (const s of ['burrs', 'shampoo', 'snack', 'patch', 'fluff']) assert.notEqual(t('tut.' + s), t('goal.' + s));
});
