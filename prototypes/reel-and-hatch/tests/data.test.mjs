// Core formulas from js/05_data.js: egg rolls, luck, hatching, income, sea progression, and the creator multipliers.
import assert from 'node:assert';
import { loadData, core, seeded } from './load_data.mjs';

const D = await loadData();
const now = Date.now();

// Eleven seas, with Crystal Reef appended after the original ten.
assert.strictEqual(D.BIOMES.length, 11);
assert.deepStrictEqual(D.BIOMES.slice(0, 10).map((b) => b.name), ['Sunbeam Shallows','Sandbar Bay','Coral Gardens','Kelp Jungle','Wreck Harbor','Icefloe Run','Glowjelly Lagoon','Thunder Sea','Midnight Trench','Golden Tide']);
assert.strictEqual(D.BIOMES[10].name, 'Crystal Reef');
assert.strictEqual(D.BIOME_REQ[10], 1.8e8);
for (let i = 1; i < D.BIOMES.length; i++) assert.ok(D.BIOMES[i].req > D.BIOMES[i - 1].req, 'sea ' + (i + 1) + ' req rises');

// Rolls always give a real egg, and luck makes rare eggs more common.
const rareShare = (luck) => {
  core.rnd = seeded(7);
  let rare = 0;
  for (let i = 0; i < 4000; i++) {
    const e = D.rollEgg(D.BIOMES[0], 0.5, false, luck, false);
    assert.ok(D.EGG_BY.get(e.id), 'rolled egg exists');
    if (D.rar(e.rarity).index >= 2) rare++;
  }
  return rare / 4000;
};
const base = rareShare(1), lucky = rareShare(4);
assert.ok(lucky > base, `luck raises rare share (${base.toFixed(3)} -> ${lucky.toFixed(3)})`);

// Egg quality stays in 0..1.
core.rnd = seeded(3);
for (let i = 0; i < 500; i++) { const q = D.eggQuality(1 + (i % 5), i % 2 === 0); assert.ok(q >= 0 && q <= 1); }

// Hatching only keeps or upgrades the rarity and returns a real creature.
core.rnd = seeded(11);
for (const e of D.EGGS) {
  const c = D.hatchCreature(e, 2);
  assert.ok(D.CR_BY.get(c.id), 'creature exists for ' + e.name);
  if (e.event) assert.ok(c.event, 'festival egg yields a permanent event creature');
  else assert.ok(c.rank >= D.rar(e.rarity).index || D.rar(e.rarity).index > 5, 'no downgrade for ' + e.name);
}

// Better quality creatures earn more.
const cr = D.CRS[0];
assert.ok(D.crIncome(cr, 1) > D.crIncome(cr, 0.5) && D.crIncome(cr, 0.5) > 0);

// Creator multipliers from the settings panel.
const egg = D.EGGS[0], t1 = D.hatchSeconds(egg), l1 = D.luckOf(now);
core.CFG.farm.hatchMul = 0.5; assert.strictEqual(D.hatchSeconds(egg), Math.max(1, Math.round(t1 * 0.5)));
core.CFG.farm.hatchMul = 0.01; assert.ok(D.hatchSeconds(egg) >= 1, 'hatch never below 1 s');
core.CFG.farm.hatchMul = 1;
core.CFG.eggs.luckMul = 3; assert.strictEqual(D.luckOf(now), Math.round(l1 * 3 * 100) / 100);
core.CFG.eggs.luckMul = 1;

console.log('data ok', { base: +base.toFixed(3), lucky: +lucky.toFixed(3) });

// Sea bosses: never during the first catches, likelier with rare eggs, and the escape pay grows with the sea.
assert.strictEqual(D.bossChance(0, 5), 0);
assert.ok(D.bossChance(20, 4) > D.bossChance(20, 0) && D.bossChance(20, 0) > 0);
assert.ok(D.bossPay(5, 0) > D.bossPay(1, 0) && D.bossPay(1, 0) >= 100);
assert.strictEqual(D.bossPay(1, 1000), 1000 * D.BOSS.PAY_S);
assert.ok(D.BOSS.SPEED < 1.1, 'boss stays escapable');
assert.deepStrictEqual(Array.from({ length: 11 }, (_, i) => D.bossMove(i + 1)),
  ['pounce', 'feint', 'rush', 'pounce', 'feint', 'rush', 'pounce', 'feint', 'rush', 'pounce', 'shatter']);
assert.strictEqual(D.bossMove(0), D.bossMove(1));
console.log('boss ok');

// One twist per sea: every sea has a trait, the twists stay mild, and they feed the boss odds and pay.
for (let n = 1; n <= 11; n++) {
  const t = D.seaTrait(n);
  assert.ok(t.luck >= 1 && t.luck <= 1.25 && t.mon > 0.9 && t.mon <= 1 && t.night >= 0 && t.night < 1, 'sea ' + n + ' trait mild');
  if (n > 1) assert.ok(t.ic, 'sea ' + n + ' shows a badge');
}
assert.deepStrictEqual(D.seaTrait(0), D.seaTrait(1));
const traitSignatures = Array.from({ length: 11 }, (_, i) => {
  const t = D.seaTrait(i + 1);
  return JSON.stringify(['luck', 'mon', 'boss', 'pay', 'rain', 'night', 'ic'].map((key) => t[key]));
});
assert.equal(new Set(traitSignatures).size, 11, 'each sea has its own mix of functional twists');
assert.equal(new Set(D.BIOMES.map((b) => b.water.deep)).size, 11, 'each sea has a distinct deep-water palette');
assert.ok(D.bossChance(20, 0, 5) > D.bossChance(20, 0, 1));
assert.ok(D.bossChance(20, 5, 8) <= 0.8);
assert.strictEqual(D.bossPay(10, 0), 100 * 10 * 10 * 2);
console.log('sea traits ok');

// Voyage events rotate on mission progress, not the device clock, so changing the date cannot switch bonuses.
const ids = [0, 3, 6, 9].map((n) => D.eventAtMission(n).id);
assert.deepStrictEqual(ids, ['egg', 'cash', 'swift', 'boss']);
assert.strictEqual(D.eventAtMission(0), D.eventAtMission(2), 'event stays for three mission steps');
assert.strictEqual(D.eventAtMission(12).id, 'egg', 'event cycle wraps');
for (const e of D.EVENTS) assert.ok((e.m || 1) <= 1.25 && (e.boss || 1) <= 2 && e.ic);
const evLuck = D.EVENTS.find((e) => e.ch === 'luck');
assert.strictEqual(D.eventMult('luck', 0), evLuck.m);
assert.strictEqual(D.eventMult('cash', 0), 1);
assert.ok(D.bossChance(20, 0, 1, 9) > D.bossChance(20, 0, 1, 0));
assert.ok(D.eventTitle(D.eventAtMission(0)) && D.eventTitle(D.eventAtMission(9)));

assert.deepStrictEqual(D.farmPerks([]), { cash: 1, luck: 1, hatch: 1, mon: 1 });
const many = D.CRS.flatMap((c) => Array(5).fill({ kind: 'cr', id: c.id }));
const P = D.farmPerks(many);
assert.ok(P.cash <= 1.5 && P.luck <= 1.4 && P.hatch >= 0.6 && P.mon >= 0.85, 'perks capped');
for (const c of D.CRS) assert.ok(/[+-]\d/.test(D.perkText(c)), 'perk label for ' + c.name);
core.S.farm = [{ kind: 'cr', id: D.CRS.find((c) => D.crPerk(c).k === 'hatch').id }];
assert.ok(D.hatchSeconds(egg) <= t1, 'hatch perk shortens hatching');
core.S.farm = [];

assert.strictEqual(D.reelPower(1), 1);
assert.ok(D.reelPower(10) > D.reelPower(2) && D.reelPower(999) <= 1.6);
assert.strictEqual(D.reelCombo(0, 10), 1, 'first / delayed tap starts a fresh rhythm');
assert.strictEqual(D.reelCombo(3, 0.1), 1, 'mashing too fast does not build a combo');
assert.strictEqual(D.reelCombo(3, 0.3), 4, 'steady rhythm builds combo');
assert.strictEqual(D.reelCombo(20, 0.3), 20, 'combo is capped');
assert.strictEqual(D.perkName(D.CRS[0]), 'Your farm pays more');
core.LG = 'id'; const DI = await loadData(); assert.strictEqual(DI.perkName(DI.CRS[0]), 'Kebunmu menghasilkan lebih banyak'); assert.strictEqual(DI.eventTitle(DI.eventAtMission(0)), 'Telur langka di setiap lemparan'); assert.strictEqual(DI.eventTitle(DI.eventAtMission(3)), 'Kebunmu menghasilkan lebih banyak'); core.LG = 'en';
console.log('events/perks/reel ok');
