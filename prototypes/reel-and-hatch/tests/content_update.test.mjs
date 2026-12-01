import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadData, core, seeded } from './load_data.mjs';
import { FESTIVAL_START_MS, FESTIVAL_DURATION_MS } from '../js/event_rules.js';

const D = await loadData();
assert.equal(D.BIOMES.length, 11);
assert.deepEqual(D.EGGS.filter(e => e.id <= 40).map(e => e.id), Array.from({ length: 40 }, (_, i) => i + 1));
assert.deepEqual(D.CRS.slice(0, 59).map(c => c.id), Array.from({ length: 59 }, (_, i) => i + 1));
for (const rarity of [...new Set(D.CRS.slice(0, 59).map(c => c.rarity))]) {
  const legacy = D.CRS.filter(c => c.id <= 59 && c.rarity === rarity);
  legacy.forEach((c, i) => assert.equal(c.tp, legacy.length > 1 ? i / (legacy.length - 1) : 0, `legacy income tier ${c.name} is unchanged`));
}
assert.equal(D.EGGS.filter(e => e.biome === 11 && !e.event).length, 6);
assert.deepEqual(D.EGGS.filter(e => e.event).map(e => e.id), [47]);
assert.deepEqual(D.CRS.filter(c => c.event).map(c => c.id), [67, 68, 69, 70, 71]);
assert.deepEqual(D.BIOMES[10].pool, [41, 42, 43, 44, 45, 46, 38, 39, 40]);
assert.equal(D.MONSTERS.length, 11);
assert.equal(D.bossMove(11), 'shatter');
assert.equal(D.seaTrait(11).luck, 1.25);

// The legacy egg algorithm, restricted to the original 40 egg records, must match exactly
// for every old sea. This catches even subtle accidental weight drift from appended content.
function oldRoll(b, d01, perfect, luck, island, tl, rnd) {
  const R = D.ROLL, home = island ? 0 : R.HOME[b.n - 1], up = island ? R.ISLAND_UP : R.UP;
  const a = Math.max(0, Math.min(1, d01 + (perfect ? R.PERFECT_DIST : 0))), L = !island && luck > 1 ? luck - 1 : 0, tier = [];
  for (let f = 0; f < 6; f++) { const u = f - home, base = u >= 0 ? up ** u : R.DOWN ** -u; tier.push(base * (u > 0 ? 1 + L * R.LUCK_SCALE[f] : 1) * Math.max(R.FLOOR, 1 + a * R.DIST_GAIN[f])); }
  const tsum = tier.reduce((s, v) => s + v, 0), top = island ? 0 : D.topShare(b.n, tl), div = top * R.DIVINE_OF_TOP[b.n - 1], sec = top - div, rest = 1 - top, pool = new Set(b.pool), topPool = new Set(D.POOL_TOP[b.n - 1]), list = [];
  const share = (rarity, total, picks) => { const eggs = D.EGGS.filter(e => e.id <= 40 && e.rarity === rarity), w = e => e.weight * (picks.has(e.id) ? R.POOL_BONUS : 1), sum = eggs.reduce((s, e) => s + w(e), 0); for (const e of eggs) list.push([e, sum ? total * w(e) / sum : 0]); };
  for (let f = 0; f < 6; f++) share(D.RAR[f].key, rest * tier[f] / tsum, pool);
  share('secret', sec, topPool); share('divine', div, topPool);
  let x = rnd() * list.reduce((s, v) => s + v[1], 0);
  for (const [egg, weight] of list) if ((x -= weight) < 0) return egg;
  return list[0][0];
}
for (let sea = 1; sea <= 10; sea++) for (let i = 0; i < 80; i++) {
  const seed = 8123 + sea * 101 + i, b = D.BIOMES[sea - 1], d = (i % 17) / 16, luck = 1 + i % 4, topLuck = luck * 1.5;
  core.S.festivalStart = FESTIVAL_START_MS;
  core.rnd = seeded(seed); const actual = D.rollEgg(b, d, i % 3 === 0, luck, false, topLuck).id;
  const expected = oldRoll(b, d, i % 3 === 0, luck, false, topLuck, seeded(seed)).id;
  assert.equal(actual, expected, `legacy sea ${sea} roll ${i} stays identical`);
}

// The rolls above run before the tutorial is done (S.tut 0), so no Lantern Egg can appear there.
// After the tutorial the weekly festival drops Lantern Eggs in every sea, and an egg's sea picks its creature.
core.S.tut = 7; core.S.festivalStart = FESTIVAL_START_MS; core.rnd = () => 0.001;
assert.equal(D.rollEgg(D.BIOMES[10], .5, false, 1, false).id, 47);
assert.equal(D.rollEgg(D.BIOMES[0], .5, false, 1, false).id, 47, 'Lantern Eggs reach the first sea');
core.S.festivalStart = FESTIVAL_START_MS - 1000; core.S.codex = [];
core.rnd = () => 0.99;
assert.equal(D.hatchCreature(D.EGG_BY.get(47), 1).id, 69, 'a Lantern Egg with no recorded sea keeps the Crystal Reef odds');
assert.equal(D.hatchCreature(D.EGG_BY.get(47), 1, 1).id, 71, 'a first-sea Lantern Egg hatches a first-sea creature');
// Pity: a player with no festival creature gets a Lantern Egg after five missed rolls.
let got = 0; core.rnd = () => 0.5;
for (let i = 0; i < 6; i++) got += D.rollEgg(D.BIOMES[0], .5, false, 1, false).id === 47 ? 1 : 0;
assert.equal(got, 1, 'pity gives exactly one Lantern Egg in six rolls');
core.S.codex = [70]; got = 0;
for (let i = 0; i < 12; i++) got += D.rollEgg(D.BIOMES[0], .5, false, 1, false).id === 47 ? 1 : 0;
assert.equal(got, 0, 'no pity once a festival creature is owned');
core.S.tut = 0; core.S.codex = [];
assert.equal(D.hatchCreature(D.EGG_BY.get(41), 1, 11).biome, 11);

// Save compatibility: prior fields remain in place; only the optional sea/event fields are appended.
const coreSrc = fs.readFileSync(new URL('../js/00_core.js', import.meta.url), 'utf8');
assert.match(coreSrc, /const SAVE_V=1/);
assert.match(coreSrc, /festivalStart:0/);
assert.match(coreSrc, /d\.festivalStart=num\(raw\.festivalStart,0,1e15,0\)/);
assert.match(coreSrc, /sv\.festivalStart=Math\.max\(sv\.festivalStart\|\|0,L\.festivalStart\|\|0\)/);
assert.match(coreSrc, /sea:num\(it\.sea,0,11,0\)\|0/);
assert.match(coreSrc, /d\.codex=ids\(raw\.codex,80,x=>CR_BY\.has\(x\)\)/);

const Strings = await import('../js/strings.js');
assert.equal(Strings.STR.n_crystal_reef[0], 'Crystal Reef');
assert.equal(Strings.STR_MORE.id.n_crystal_reef, 'Terumbu Kristal');
assert.equal(Strings.STR_MORE.ar.n_prism_leviathan, 'ليفياثان المنشور');
const uiHash = text => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul((h ^ text.charCodeAt(i)) >>> 0, 16777619) >>> 0; return 'u_' + h.toString(36); };
assert.equal(Strings.STR[uiHash('Share')][0], 'Share');
assert.equal(Strings.STR_MORE.id[uiHash('Share')], 'Bagikan');
assert.equal(Strings.STR_MORE.ar[uiHash('Festival of Lights · {d}d left')], 'مهرجان الأضواء · تبقّى {d} أيام');

console.log('11th sea, legacy odds, event persistence, save compatibility, and EN/ID/AR text ok');
