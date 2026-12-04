// PROTOTYPE - NOT FOR PRODUCTION
// Unit tests for the pure economy and clash rules. Run: node tests/logic.test.mjs
import assert from 'node:assert/strict';
import * as P from '../ProgressionStore.js';
import * as C from '../MiniClashEngine.js';
import { CARDS, SERIES } from '../CardCatalog.js';

let n = 0;
const test = (name, f) => { f(); n++; };
const seq = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };

test('catalog has 30 cards in 5 series of 6 with one epic and one mythic each', () => {
  assert.equal(CARDS.length, 30);
  for (let s = 0; s < 5; s++) {
    const cs = CARDS.filter((c) => c.series === s);
    assert.equal(cs.length, 6);
    assert.equal(cs.filter((c) => c.rarity === 'epic').length, 1);
    assert.equal(cs.filter((c) => c.rarity === 'mythic').length, 1);
    cs.forEach((c) => assert.ok(c.power >= 1 && c.power <= 12));
  }
  assert.deepEqual(SERIES.map((s) => s.unlock), [1, 2, 4, 6, 8]);
});

test('first pack is scripted: a duplicate common and an epic at Frame Break', () => {
  const s = P.createState();
  const r = P.rollPack(s, 0, Math.random);
  assert.equal(r[0].id, r[2].id);
  assert.equal(CARDS[r[3].id].rarity, 'epic');
  assert.equal(r[3].tier, 2);
  const o = P.openPack(s, r);
  assert.equal(o.results[2].isNew, false);
  assert.ok(s.flakes > 0, 'the duplicate gives starflakes');
  assert.equal(P.spare(s, r[0].id), 1);
});

test('first customer wants the duplicate and pays enough for the next pack', () => {
  const s = P.createState();
  P.openPack(s, P.rollPack(s, 0, Math.random));
  const cu = P.makeCustomer(s, seq([0.1, 0.5, 0.5, 0.9]));
  assert.ok(P.canSell(s, cu));
  P.sell(s, cu);
  const cu2 = { ...P.makeCustomer(s, seq([0.1])), want: cu.want };
  assert.equal(P.canSell(s, cu2), false, 'the last copy is never sold');
});

test('pity: every pack has something new or rare+, every 3rd an epic+ at Frame Break, 7th a foil', () => {
  const s = P.createState();
  P.openPack(s, P.rollPack(s, 0, Math.random));
  const rng = seq([0.01, 0.02, 0.03, 0.04, 0.05, 0.06]); // always commons
  for (let k = 2; k <= 7; k++) {
    const r = P.rollPack(s, 0, rng);
    assert.ok(r.some((x) => !s.owned[x.id][0] || CARDS[x.id].rarity !== 'common'), 'pack ' + k);
    if (k % 3 === 0) assert.ok(r[3].tier === 2 && ['epic', 'mythic'].includes(CARDS[r[3].id].rarity));
    if (k === 7) assert.ok(r.some((x) => x.tier === 5 || CARDS[x.id].rarity === 'mythic'));
    P.openPack(s, r);
  }
});

test('tiers only go up; polishing costs starflakes and stops at Mythic Gold', () => {
  const s = P.createState();
  s.owned[0] = [1, 1];
  s.flakes = 1000;
  for (let t = 2; t <= 6; t++) assert.equal(P.polish(s, 0).tier, t);
  assert.equal(P.polish(s, 0), null);
  assert.equal(P.polishCost(s, 0), null);
  P.openPack(s, [{ id: 0, tier: 1 }]);
  assert.equal(s.owned[0][1], 6);
});

test('haggle raise never loses the sale', () => {
  const cu = { offer: 10, raised: false };
  assert.equal(P.haggleRaise(cu, () => 0.99, 0.7), 'kept');
  assert.equal(cu.offer, 10);
  const cu2 = { offer: 10, raised: false };
  assert.equal(P.haggleRaise(cu2, () => 0.1, 0.7), 'up');
  assert.equal(cu2.offer, 13);
  assert.equal(P.haggleRaise(cu2, () => 0.1, 0.7), 'done');
});

test('levels unlock series and give coins', () => {
  const s = P.createState();
  const g = P.addXp(s, 40);
  assert.deepEqual(g, [2]);
  assert.ok(P.isSeriesUnlocked(s, 1));
  assert.ok(!P.isSeriesUnlocked(s, 2));
});

test('prism box finishes after its hours and lifts the card to tier 6', () => {
  const s = P.createState();
  s.owned[3] = [1, 2];
  assert.ok(P.putInPrism(s, 3, 1000));
  assert.equal(P.claimPrism(s, 1000 + 3600000, 12), -1);
  assert.equal(P.claimPrism(s, 1000 + 12 * 3600000, 12), 3);
  assert.equal(s.owned[3][1], 6);
});

test('VIP festival is cumulative: one day per calendar day, never lost', () => {
  const s = P.createState();
  assert.equal(P.pendingVip(s, 'd1'), 0);
  P.claimVip(s, 'd1');
  assert.equal(P.pendingVip(s, 'd1'), -1);
  assert.equal(P.pendingVip(s, 'd5'), 1, 'a gap of days still gives day 2 next');
  for (let d = 2; d <= 7; d++) P.claimVip(s, 'x' + d);
  assert.equal(s.vip.day, 7);
  assert.equal(s.owned[29][1], 6, 'day 7 gives Crown Astral at Mythic Gold');
  assert.equal(P.pendingVip(s, 'later'), 0, 'after day 7 a new VIP week starts');
});

test('album chest only once per completed series', () => {
  const s = P.createState();
  for (let i = 0; i < 6; i++) s.owned[i] = [1, 1];
  assert.ok(P.claimChest(s, 0));
  assert.equal(P.claimChest(s, 0), null);
});

test('normalizeState repairs broken saves and keeps good ones', () => {
  assert.equal(P.normalizeState(null).coins, 0);
  const s = P.createState();
  s.coins = 77;
  s.owned[4] = [2, 3];
  s.display = [4, 99, -1];
  const back = P.normalizeState(JSON.parse(JSON.stringify(s)));
  assert.equal(back.coins, 77);
  assert.deepEqual(back.owned[4], [2, 3]);
  assert.deepEqual(back.display, [4, -1, -1]);
  assert.equal(P.normalizeState({ v: 1, owned: 'x', level: -3 }).level, 1);
});

test('clash: lanes, hand of 4, winnable, losing still pays', () => {
  const s = P.createState();
  s.owned[0] = [1, 3];
  s.owned[4] = [1, 2];
  const cl = C.createClash(s, seq([0.3, 0.6, 0.1, 0.2, 0.5, 0.7, 0.9, 0.4]));
  assert.equal(cl.lanes.length, 3);
  assert.equal(cl.hand.length, 4);
  C.place(cl, 0, 0);
  C.place(cl, 0, 1); // moving a card frees its old lane
  assert.equal(cl.placed[0], null);
  C.autoFill(cl);
  assert.ok(cl.placed.every((p) => p != null));
  const r = C.resolve(cl);
  assert.equal(r.lanes.length, 3);
  const lose = C.clashReward(s, { win: false, wins: 0 });
  assert.ok(lose.coins > 0 && lose.flakes > 0 && lose.pack === -1);
  assert.equal(C.clashReward(s, { win: true, wins: 2 }).pack, 0);
});

test('collector power grows with tiers', () => {
  const s = P.createState();
  s.owned[5] = [1, 1];
  const a = P.collectorPower(s);
  s.owned[5][1] = 4;
  assert.ok(P.collectorPower(s) > a);
});

test('VIP gift packs are saved as owed with the claim and the week repeats after day 7', () => {
  const s = P.createState();
  const r = P.claimVip(s, 'd1');
  assert.equal(r.pack, 0);
  assert.deepEqual(s.pendingPacks, [0]);
  const back = P.normalizeState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(back.pendingPacks, [0]); // closing the app before Collect keeps the pack
  assert.ok(P.takePendingPack(back, 0));
  assert.equal(P.takePendingPack(back, 0), false);
  for (let d = 2; d <= 8; d++) assert.ok(P.claimVip(s, 'd' + d));
  assert.equal(P.vipWeek(s), 2);
  assert.ok(P.claimVip(s, 'd9').coins > 0); // week 2 day 2 still gives something
});

test('collector power keeps growing after the album is maxed', () => {
  const s = P.createState();
  s.owned = s.owned.map(() => [1, 6]);
  s.chests = [1, 1, 1, 1, 1];
  const a = P.collectorPower(s);
  s.sales += 10;
  s.clashWins += 1;
  assert.ok(P.collectorPower(s) > a);
});

test('first duel is scripted at level 2; the rival is matched close to the hand; first win adds Rainbow Foil', () => {
  const s = P.createState();
  s.level = 2;
  s.packsOpened = 3;
  s.owned[1] = [2, 1];
  assert.ok(P.makeCustomer(s, () => 0.99, { clashChance: 0 }).clash);
  s.duelSeen = true;
  assert.equal(P.makeCustomer(s, () => 0.99, { clashChance: 0 }).clash, false);
  s.owned[10] = [1, 3];
  s.owned[11] = [1, 2];
  s.owned[5] = [1, 2];
  const cl = C.createClash(s, seq([0.1, 0.5, 0.9, 0.3, 0.7]));
  cl.foe.forEach((f, i) => {
    const mine = C.cardPower(cl.hand[i].id, cl.hand[i].tier), foe = C.cardPower(f.id, f.tier);
    assert.ok(foe <= mine && foe >= Math.floor(mine * 0.7) - 1, `lane ${i}: ${foe} vs ${mine}`);
  });
  assert.equal(C.clashReward(s, { win: true, wins: 2 }).foil, true);
  s.clashWins = 1;
  assert.equal(C.clashReward(s, { win: true, wins: 2 }).foil, false);
});

console.log(`ok - ${n} tests passed`);
