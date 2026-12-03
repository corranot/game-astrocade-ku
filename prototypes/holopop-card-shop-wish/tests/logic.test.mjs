import assert from 'node:assert/strict';
import { CARDS, SERIES } from '../src/cards/catalog.js';
import * as L from '../src/gameplay/shopLogic.js';
import * as C from '../src/gameplay/clash.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
}
const rng = L.mulberry32(42);

test('catalog has 36 cards in 6 series, power 1..12, two mythics', () => {
  assert.equal(CARDS.length, 36);
  assert.equal(SERIES.length, 6);
  assert.ok(CARDS.every((c) => c.power >= 1 && c.power <= 12));
  assert.equal(CARDS.filter((c) => c.rarity === 'mythic').length, 2);
});

test('starter pack is free and first pack ends with an epic Frame Break', () => {
  const s = L.createState();
  assert.equal(L.buyPack(s, 0), 'free');
  const { results } = L.openPack(s, 0, rng);
  assert.equal(results.length, 4);
  const last = CARDS[results[3].id];
  assert.ok(last.rarity === 'epic' || last.rarity === 'mythic');
  assert.ok(results[3].tier >= 2);
  assert.equal(s.packs, 1);
  assert.equal(L.buyPack(s, 0), 'paid'); // 40 starting coins
  assert.equal(L.buyPack(s, 0), false); // now broke
});

test('pity: every 7th pack has a rainbow foil, every pack has something good', () => {
  const s = L.createState();
  for (let i = 0; i < 14; i++) {
    const pulls = L.rollPack(s, 0, rng);
    assert.ok(pulls.some((p) => s.owned[p.id][0] === 0 || CARDS[p.id].rarity !== 'common'));
    if ((s.packs + 1) % 7 === 0) assert.equal(pulls[3].tier, 5);
    L.applyPulls(s, pulls);
  }
});

test('duplicates give starflakes and become sellable spares', () => {
  const s = L.createState();
  L.applyPulls(s, [{ id: 0, tier: 1 }, { id: 0, tier: 1 }]);
  assert.equal(s.owned[0][0], 2);
  assert.equal(s.flakes, 4);
  const cust = { who: 0, want: 0, offer: 20 };
  assert.ok(L.canSell(s, cust));
  const r = L.sell(s, cust);
  assert.equal(r.coins, 20);
  assert.equal(s.owned[0][0], 1);
  assert.ok(!L.canSell(s, cust)); // never sells your last copy
});

test('display stands add tips', () => {
  const s = L.createState();
  s.owned[5] = [1, 3];
  L.setDisplay(s, 0, 5);
  assert.ok(L.displayTip(s) > 0);
  L.setDisplay(s, 1, 5);
  assert.deepEqual(s.display, [-1, 5, -1]);
});

test('haggle raise either raises once or the customer leaves', () => {
  const c = { offer: 100, raised: false };
  assert.equal(L.haggleRaise(c, () => 0.1), 'up');
  assert.equal(c.offer, 135);
  assert.equal(L.haggleRaise(c, () => 0.1), 'leave');
  assert.equal(L.haggleRaise({ offer: 10 }, () => 0.99), 'leave');
});

test('polish costs flakes and caps at tier 6', () => {
  const s = L.createState();
  s.owned[1] = [1, 1];
  assert.equal(L.polish(s, 1), null);
  s.flakes = 1000;
  for (let t = 2; t <= 6; t++) assert.equal(L.polish(s, 1), t);
  assert.equal(L.polish(s, 1), null);
  assert.equal(s.flakes, 1000 - (6 + 14 + 28 + 45 + 70));
});

test('level ups unlock series', () => {
  const s = L.createState();
  assert.deepEqual(L.unlockedSeries(s), [0]);
  L.addXp(s, 100000);
  assert.ok(s.level >= 10);
  assert.equal(L.unlockedSeries(s).length, SERIES.length);
});

test('prism box matures to Mythic Gold after configured hours', () => {
  const s = L.createState();
  s.owned[3] = [1, 1];
  assert.ok(L.putInPrism(s, 3, 0));
  assert.equal(L.claimPrism(s, 1000, 1), -1);
  assert.equal(L.claimPrism(s, 3600 * 1000, 1), 3);
  assert.equal(s.owned[3][1], 6);
});

test('VIP festival is cumulative and once per day', () => {
  const s = L.createState();
  assert.equal(L.pendingVip(s, 'd1'), 0);
  L.claimVip(s, 'd1');
  assert.equal(L.pendingVip(s, 'd1'), -1);
  assert.equal(s.freePacks[0], 2);
  L.claimVip(s, 'd5'); // skipped days are not lost
  assert.equal(s.vip.day, 2);
  for (let d = 0; d < 5; d++) L.claimVip(s, 'x' + d);
  assert.equal(s.owned[29][1], 6);
  assert.equal(L.pendingVip(s, 'zz'), -1);
});

test('album chest once per completed series', () => {
  const s = L.createState();
  for (let i = 0; i < 6; i++) s.owned[i] = [1, 1];
  const r = L.claimChest(s, 0);
  assert.ok(r.coins > 0);
  assert.equal(L.claimChest(s, 0), null);
});

test('normalizeState repairs broken saves', () => {
  const s = L.normalizeState({ coins: 99, owned: [[2, 9]] });
  assert.equal(s.coins, 99);
  assert.equal(s.owned.length, 36);
  assert.deepEqual(s.owned[0], [2, 6]);
});

test('clash: lane bonuses, boost, shield ties', () => {
  const lanes = [C.LANE_POOL[0], C.LANE_POOL[3], C.LANE_POOL[4]]; // fire+2, star x2, first+3
  const toast = { id: 1, tier: 1 }; // fire, spark: 1+1 power
  const berry = { id: 2, tier: 1 }; // star, boost
  const p = C.sidePowers([toast, berry, toast], lanes, 2);
  const tp = CARDS[1].power + 1;
  assert.equal(p[0], tp + 2 + 2);
  assert.equal(p[1], CARDS[2].power * 2);
  assert.equal(p[2], tp + 3 + 2);
  const frog = { id: 3, tier: 1 }; // shield
  const r = C.resolveClash([frog, null, null], [{ id: 3, tier: 1 }, null, null], lanes);
  assert.equal(r.lanes[0].winner, 'tie');
  const r2 = C.resolveClash([frog, toast, toast], [{ id: 0, tier: 1 }, null, null], [C.LANE_POOL[4], C.LANE_POOL[4], C.LANE_POOL[4]]);
  assert.ok(r2.win);
});

test('clash rewards: pack only for 3/3 or first win of the day, losses still pay', () => {
  const s = L.createState();
  const lose = C.clashReward(s, { win: false, wins: 1 }, 'd1');
  assert.ok(lose.coins > 0 && lose.flakes > 0);
  assert.equal(C.clashReward(s, { win: true, wins: 2 }, 'd1').pack, 0); // first win today
  assert.equal(C.clashReward(s, { win: true, wins: 2 }, 'd1').pack, -1); // coins instead
  assert.equal(C.clashReward(s, { win: true, wins: 3 }, 'd1').pack, 0); // flawless
  assert.equal(s.freePacks[0], 3);
});

test('clash hand copies stay distinct objects even with a tiny collection', () => {
  const s = L.createState();
  s.owned[0] = [1, 1];
  const hand = C.dealHand(s, rng);
  assert.equal(hand.length, 4);
  assert.equal(new Set(hand).size, 4);
});

test('clash opponents scale their tier with shop level', () => {
  const s = L.createState();
  s.level = 9;
  const opp = C.makeOpponent(s, rng, [{ id: 0, tier: 1 }]);
  assert.ok(opp.every((o) => o.tier >= 4));
});

test('daily missions: 3 per day, progress, claim once', () => {
  const s = L.createState();
  assert.ok(L.ensureMissions(s, 'd1', rng));
  assert.equal(s.missions.list.length, 3);
  assert.equal(L.ensureMissions(s, 'd1', rng), false);
  const m = s.missions.list[0];
  L.trackMission(s, m.k, 99);
  assert.equal(m.n, m.goal);
  const before = s.coins;
  assert.ok(L.claimMission(s, 0));
  assert.ok(s.coins > before);
  assert.equal(L.claimMission(s, 0), null);
  assert.equal(L.claimMission(s, 1), null); // not finished
});

test('offline income is capped at 8 hours and skipped for short breaks', () => {
  const s = L.createState();
  s.packs = 1;
  s.lastSeen = 1000;
  assert.equal(L.offlineEarnings(s, 1000 + 60000), 0);
  const eight = L.offlineEarnings(s, 1000 + 8 * 3600000);
  assert.ok(eight > 0);
  assert.equal(L.offlineEarnings(s, 1000 + 48 * 3600000), eight);
});

test('collector customer buys your last copy for 3x; featured series pays more', () => {
  const s = L.createState();
  s.packs = 5;
  s.owned[2] = [1, 1];
  const c = L.makeCustomer(s, () => 0.01);
  assert.ok(c.collector);
  assert.ok(L.canSell(s, c));
  L.sell(s, c);
  assert.equal(s.owned[2][0], 0);
  const s2 = L.createState();
  const base = L.makeCustomer(s2, () => 0.5, { noCollector: true });
  const feat = L.makeCustomer(s2, () => 0.5, { noCollector: true, featured: 0 });
  assert.ok(feat.offer > base.offer && feat.featured);
  assert.equal(L.featuredSeries(s2, Date.now()), 0);
});

test('decor costs coins once and boosts showcase tips', () => {
  const s = L.createState();
  s.owned[5] = [1, 3];
  L.setDisplay(s, 0, 5);
  const base = L.displayTip(s);
  assert.equal(L.buyDecor(s, 0), false); // 40 coins only
  s.coins = 1000;
  assert.ok(L.buyDecor(s, 0));
  assert.equal(L.buyDecor(s, 0), false);
  assert.ok(L.displayTip(s) > base);
  assert.equal(s.coins, 880);
});

test('VIP gifts grant decor', () => {
  const s = L.createState();
  const r = L.claimVip(s, 'd1');
  assert.ok(r.newDecor);
  assert.equal(s.decor[0], true);
});

test('locale: 8 languages share the same keys, unknown falls back to en', async () => {
  const Lc = await import('../src/i18n/locale.js');
  assert.equal(Lc.LANGUAGES.length, 8);
  const keys = Object.keys(Lc.allStrings('en')).sort();
  for (const code of Lc.LANGUAGES) {
    assert.deepEqual(Object.keys(Lc.allStrings(code)).sort(), keys, code);
    assert.equal(Lc.allStrings(code).tiers.length, 6);
    assert.equal(Lc.allStrings(code).series.length, 6);
  }
  assert.equal(Lc.resolveLanguage('pt-BR'), 'en');
  assert.equal(Lc.setLanguage('ar-EG'), 'ar');
  assert.ok(Lc.isRtl());
  assert.equal(Lc.tierName(6), 'ذهب أسطوري');
  Lc.setLanguage('en');
});

console.log(`ok - ${passed} tests passed`);
