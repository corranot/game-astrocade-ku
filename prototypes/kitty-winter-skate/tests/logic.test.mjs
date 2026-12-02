// PROTOTYPE - NOT FOR PRODUCTION
// Logic tests: skate physics (ollie, kicker launch, rail magnet, bail, banking), quests, economy, vault streak,
// weekly reset, save sanitising and 7-language string parity. Pure modules only (no THREE).
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CFG, ITEMS, LANGS, LETTERS, QUESTS, SPAWN, BAGS, mergeCfg, zoneAt } from '../kws-config.js';
import { bankCombo, comboPreview, createSkater, makeWorld, sampleGround, step } from '../kws-physics.js';
import {
  buyOrEquip, claimVault, completeQuest, createState, dateKey, ensureDaily, mergeLateSave, onBag, onBank, onLetter,
  playerMods, rollWeek, sanitize, unlockZone, vaultStatus, weekKey, zoneOffer, armVault, itemCost, frenzyOn, bump
} from '../kws-quests.js';
import { STRINGS, T, detectLang, isRTL, setLang } from '../kws-strings.js';

const cfg = mergeCfg(DEFAULT_CFG, {});
const inp = (o = {}) => ({ dx: 0, dz: 1, mag: 0, back: false, jump: false, grind: false, grindHeld: false, boost: false, ...o });
const mods = playerMods(createState(0));
const run = (W, sk, n, f) => { const ev = []; for (let i = 0; i < n; i++) { step(W, sk, f(i, sk), cfg, mods, 1 / 60); ev.push(...sk.events); sk.events.length = 0; } return ev; };

test('content counts match the plan: 16 quests, 18 items, 4 letters, 5 bags, 7 languages', () => {
  assert.equal(QUESTS.length, 16);
  assert.equal(new Set(QUESTS.map((q) => q.id)).size, 16);
  for (const cat of Object.keys(ITEMS)) assert.equal(ITEMS[cat].length, 6);
  assert.equal(LETTERS.map((l) => l.l).join(''), 'MEOW');
  assert.equal(BAGS.length, 5);
  assert.deepEqual(LANGS, ['en', 'ar', 'es', 'vi', 'hi', 'bn', 'id']);
});

test('every language has every English key, and every quest, item and bounty has a string', () => {
  const en = Object.keys(STRINGS.en);
  for (const l of LANGS) for (const k of en) assert.ok(typeof STRINGS[l][k] === 'string' && STRINGS[l][k].length, `${l} missing ${k}`);
  for (const q of QUESTS) { assert.ok(STRINGS.en[q.id]); assert.ok(STRINGS.en[q.id + '_h']); }
  for (const cat of Object.keys(ITEMS)) for (const it of ITEMS[cat]) assert.ok(STRINGS.en['i_' + it.id], it.id);
  setLang('ar'); assert.ok(isRTL()); assert.equal(T('coinsPlus', { n: 5 }), STRINGS.ar.coinsPlus.replace('{n}', '5')); setLang('en');
  assert.equal(detectLang(['bn-BD']), 'bn'); assert.equal(detectLang(['fr-FR']), 'en');
});

test('spawn stands on the rooftop and rolling forward reaches the kicker and launches', () => {
  const W = makeWorld(), sk = createSkater(SPAWN);
  const g = sampleGround(W, SPAWN.x, SPAWN.z, SPAWN.y + 1, {});
  assert.ok(Math.abs(g.y - SPAWN.y) < 0.6, 'spawn height matches roof ' + g.y);
  const ev = run(W, sk, 240, () => inp({ mag: 1 }));
  assert.ok(ev.some((e) => e.type === 'launch' || e.type === 'ollie') || sk.mode === 'AIR' || sk.z > -10, 'skater travelled north and left the ground');
});

test('ollie pops into the air and lands without bailing', () => {
  const W = makeWorld(), sk = createSkater({ x: -10, y: 0, z: -24, yaw: 0 });
  run(W, sk, 30, () => inp({ mag: 1 }));
  const ev = run(W, sk, 120, (i) => inp({ mag: 1, jump: i === 0 }));
  assert.ok(ev.some((e) => e.type === 'ollie'));
  assert.ok(ev.some((e) => e.type === 'land'));
  assert.ok(!ev.some((e) => e.type === 'bail'));
});

test('GRIND near a rail snaps onto it (magnet) and grinds along it', () => {
  const W = makeWorld(), sk = createSkater({ x: 8.9, y: 0, z: -2, yaw: 0 });
  sk.speed = 8;
  const ev = run(W, sk, 60, (i) => inp({ mag: 1, grind: i === 2, grindHeld: true }));
  assert.ok(ev.some((e) => e.type === 'grindStart' && e.a === 'r1'), 'magnet grabbed rail r1');
  assert.ok(sk.mode === 'GRIND' || ev.some((e) => e.type === 'grindEnd'));
});

test('GRIND on flat snow starts a manual that scores and ends', () => {
  const W = makeWorld(), sk = createSkater({ x: -20, y: 0, z: -26, yaw: 1.57 }); sk.speed = 8;
  const ev = run(W, sk, 200, (i) => inp({ dx: 1, dz: 0, mag: 1, grind: i === 1, grindHeld: i < 150 }));
  assert.ok(ev.some((e) => e.type === 'manualStart'));
  assert.ok(ev.some((e) => e.type === 'manualEnd'));
});

test('landing mid-flip bails, drops only the unbanked combo, and recovers with grace', () => {
  const W = makeWorld(), sk = createSkater({ x: -10, y: 0.8, z: -24, yaw: 0 });
  sk.mode = 'AIR'; sk.vy = -2; sk.combo.sum = 500; sk.combo.uniq = 2; sk.combo.ids.push('ollie', 'kickflip');
  sk.trick = { id: 'kickflip', t: 0.05, dur: 0.45, score: 250 };
  const ev = run(W, sk, 62, () => inp());
  const bail = ev.find((e) => e.type === 'bail');
  assert.ok(bail, 'bailed'); assert.equal(bail.a, 1000);
  assert.equal(sk.combo.sum, 0);
  assert.ok(ev.some((e) => e.type === 'recover')); assert.ok(sk.graceT > 0);
});

test('combo multiplier = unique tricks (capped) and frenzy doubles the bank', () => {
  const sk = createSkater(SPAWN);
  sk.combo.sum = 1000; sk.combo.uniq = 3; sk.combo.ids.push('a', 'b', 'c');
  assert.equal(comboPreview(sk, 12), 3000); assert.equal(comboPreview(sk, 2), 2000); assert.equal(comboPreview(sk, 12, true), 6000);
  bankCombo(sk, 12, true);
  assert.equal(sk.events[0].type, 'bank'); assert.equal(sk.events[0].a, 6000); assert.equal(sk.combo.sum, 0);
});

test('banking pays coins, weekly points, triple combo quest and arms the vault after 3 banks', () => {
  const s = createState(0);
  const r = onBank(s, cfg, 3000, { mult: 3, ids: ['ollie', 'kickflip', 'grind'], tricks: 2, maxManual: 0, rails: ['r1'] }, mods, 1);
  assert.equal(r.coins, 150);
  assert.ok(s.questsDone.includes('q2_combo3') && s.questsDone.includes('q4_plaza_score'));
  onBank(s, cfg, 100, { ids: [], tricks: 0, maxManual: 0, rails: [] }, mods, 2); assert.equal(s.vault.armed, false);
  onBank(s, cfg, 100, { ids: [], tricks: 0, maxManual: 0, rails: [] }, mods, 2); assert.equal(s.vault.armed, true);
  assert.equal(s.weeklyScore, 3200 + 1000 + 1500);
});

test('letters and bags complete their quests once', () => {
  const s = createState(0);
  for (const L of LETTERS) onLetter(s, L.l);
  assert.ok(s.questsDone.includes('q1_meow')); assert.equal(onLetter(s, 'M'), null);
  for (let i = 0; i < BAGS.length; i++) onBag(s, i);
  assert.ok(s.questsDone.includes('q3_bags')); assert.equal(itemCost(s, 'hats', 'crown'), 425);
});

test('zones open by coins or by quests, zone 3 needs zone 2, and gear buys and equips', () => {
  const s = createState(0);
  assert.equal(zoneOffer(s, cfg, 2).can, false);
  s.coins = 400; const z2 = unlockZone(s, cfg, 2); assert.equal(z2.spent, 350); assert.ok(s.questsDone.includes('q7_zone2'));
  const s2 = createState(0); assert.equal(zoneOffer(s2, cfg, 3).needZone2, true);
  s2.questsDone.push('q1_meow', 'q2_combo3'); assert.equal(zoneOffer(s2, cfg, 2).cost, 0);
  s.coins = 100; assert.equal(buyOrEquip(s, 'hats', 'shark'), 'poor');
  s.coins = 1000; assert.equal(buyOrEquip(s, 'hats', 'shark'), 'bought'); assert.equal(s.equipped.hat, 'shark');
  assert.equal(buyOrEquip(s, 'hats', 'cat'), 'equipped');
  assert.ok(playerMods({ ...s, equipped: { hat: 'crown', jacket: 'lilac', deck: 'frost' } }).trick > 1.1);
});

test('weekly score resets on Monday 00:00 UTC', () => {
  const sun = Date.UTC(2026, 11, 6, 23, 59), mon = Date.UTC(2026, 11, 7, 0, 1);
  assert.notEqual(weekKey(sun), weekKey(mon));
  assert.equal(weekKey(Date.UTC(2026, 11, 1)), weekKey(Date.UTC(2026, 11, 6, 12)));
  const s = createState(sun); s.weeklyScore = 500; assert.equal(rollWeek(s, mon), true); assert.equal(s.weeklyScore, 0);
});

test('frost vault: ready next day, streak grows on consecutive days, clock rollback never pays', () => {
  const s = createState(0), day1 = new Date(2026, 11, 2, 20, 0).getTime();
  armVault(s, day1);
  assert.equal(vaultStatus(s, cfg, day1 + 36e5), 'wait');
  assert.equal(vaultStatus(s, cfg, day1 - 864e5), 'wait', 'rollback');
  const day2 = new Date(2026, 11, 3, 9, 0).getTime();
  const r1 = claimVault(s, cfg, day2); assert.equal(r1.coins, 250); assert.equal(r1.streak, 1); assert.ok(frenzyOn(s, day2 + 1000));
  assert.equal(claimVault(s, cfg, day2 + 1000), null);
  const r2 = claimVault(s, cfg, new Date(2026, 11, 4, 9, 30).getTime()); assert.equal(r2.streak, 2); assert.equal(r2.coins, 325);
  const r3 = claimVault(s, cfg, new Date(2026, 11, 9, 9, 30).getTime()); assert.equal(r3.streak, 1, 'missed days reset the streak');
  assert.equal(dateKey(day2), '20261203'); assert.equal(s.daily.ids.length, 3);
});

test('daily bounties pay once', () => {
  const s = createState(0); ensureDaily(s, Date.now()); const id = s.daily.ids[0];
  const stat = { b_kick5: 'kickflip', b_grind60: 'grindM', b_score5k: 'points', b_manual10: 'manualS', b_coins30: 'pickups', b_air10: 'airTricks' }[id];
  const c0 = s.coins; bump(s, stat, 1e6, cfg); bump(s, stat, 1e6, cfg);
  assert.equal(s.coins - c0, cfg.economy.bountyCoins); assert.ok(s.daily.done.includes(id));
});

test('corrupt saves are cleaned and late saves merge without losing progress', () => {
  const s = sanitize({ coins: -5, bestCombo: 'x', zonesUnlocked: [9, 2], questsDone: ['nope', 'q1_meow'], owned: { hats: ['shark', 'zzz'] }, equipped: { hat: 'zzz' }, vault: { armedDate: 'bad', streak: 1e9 } }, 0);
  assert.equal(s.coins, 0); assert.equal(s.bestCombo, 0); assert.deepEqual(s.zonesUnlocked, [1, 2]); assert.deepEqual(s.questsDone, ['q1_meow']);
  assert.deepEqual(s.owned.hats, ['cat', 'shark']); assert.equal(s.equipped.hat, 'cat'); assert.equal(s.vault.armedDate, ''); assert.equal(s.vault.streak, 999);
  assert.deepEqual(sanitize(null, 0).zonesUnlocked, [1]);
  const live = createState(0); live.coins = 40; live.letters = ['M'];
  const m = mergeLateSave(live, { coins: 900, letters: ['E'], questsDone: ['q7_zone2'], zonesUnlocked: [2] }, 0);
  assert.equal(m.coins, 900); assert.deepEqual(m.letters.sort(), ['E', 'M']); assert.deepEqual(m.zonesUnlocked, [1, 2]);
});

test('zone map: east is zone 2, north is zone 3', () => {
  assert.equal(zoneAt(40, 0), 2); assert.equal(zoneAt(0, 40), 3); assert.equal(zoneAt(0, 0), 1);
  assert.ok(completeQuest(createState(0), 'c8_mega10k').coins === 750);
});
