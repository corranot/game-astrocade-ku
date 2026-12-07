import assert from 'node:assert/strict';
import { readSettings, tameTuning, hapticFor, tameRumble, DEFAULTS } from '../src/logic.js';

// settings: defaults, clamping, junk
assert.deepEqual(readSettings({}), { ...DEFAULTS });
const s = readSettings({ settings: { difficulty: 'nope', flightSpeed: 9, gemBoost: 'x', vibration: false } });
assert.equal(s.difficulty, 'normal');
assert.equal(s.flightSpeed, 1.6);
assert.equal(s.gemBoost, 1);
assert.equal(s.vibration, false);

// tuning: newcomers get a wider red window than veterans; hard is tighter than easy
const n = readSettings({});
const fresh = tameTuning(n, 0), vet = tameTuning(n, 500);
assert.ok(fresh.redWin > vet.redWin && fresh.rateMul > vet.rateMul);
assert.ok(vet.redWin - 0.3 >= 0.4, 'veteran normal still leaves >= 0.4 s to react');
const easy = tameTuning({ ...n, difficulty: 'easy' }, 30), hard = tameTuning({ ...n, difficulty: 'hard' }, 30);
assert.ok(easy.redWin > hard.redWin && easy.rateMul > hard.rateMul && easy.penalty < hard.penalty);
assert.ok(tameTuning({ ...n, difficulty: 'hard' }, 1e6).redWin > 0.3, 'hard always has a let-go window');
// adaptive off = fixed mid curve
assert.deepEqual(tameTuning({ ...n, adaptive: false }, 0), tameTuning({ ...n, adaptive: false }, 999));

// haptics: mapped, throttled, disabled
const last = {};
assert.equal(hapticFor('tameOk', 0, last, true), 'success');
assert.ok(hapticFor('gem', 0, last, true));
assert.equal(hapticFor('gem', 30, last, true), null, 'gem trail is throttled');
assert.ok(hapticFor('gem', 100, last, true));
assert.equal(hapticFor('flap', 0, {}, true), null, 'flaps never vibrate');
assert.equal(hapticFor('hit', 0, {}, false), null, 'vibration off');

// rumble grows with the bond; red is strongest
assert.ok(tameRumble(1, false).intensity > tameRumble(0, false).intensity);
assert.ok(tameRumble(0.2, true).intensity > tameRumble(1, false).intensity);
console.log('logic tests passed');

// progressive HUD tiers
import { hudTier } from '../src/logic.js';
assert.equal(hudTier(0), 0);
assert.equal(hudTier(1), 1);
assert.equal(hudTier(2), 2);
assert.equal(hudTier(9), 2);
assert.equal(hudTier(undefined), 0);
console.log('hud tier tests passed');

// personalities
import { personality, surgeSpeed, TEMPERAMENTS } from '../src/logic.js';
assert.equal(personality(0).k, 'gentle');
assert.equal(personality(17).k, 'jittery');
assert.equal(personality(29).k, 'trickster');
assert.equal(personality(999).k, 'trickster', 'out-of-range clamps to last island');
assert.deepEqual(personality(7), personality(7), 'deterministic');
for (let sp = 0; sp < 30; sp++) {
  const p = personality(sp);
  assert.ok(p.pitch >= 0.7 && p.pitch <= 1.2, 'pitch in range');
  if (sp % 5 >= 3) assert.ok(p.surge, 'rare roles always surge');
}
assert.ok(new Set(TEMPERAMENTS.map((t) => t.k)).size === 6);
assert.ok(surgeSpeed(10, 20, 1) === 14 && surgeSpeed(18, 20, 1) === 19, 'surge capped below player cruise');
console.log('personality tests passed');

// session rhythm
import { sessionGoalTarget, sessionGoalReward, bigMomentDue, bigMomentKey, nextStreakDay } from '../src/logic.js';
assert.deepEqual([0, 1, 2, 3, 9].map(sessionGoalTarget), [3, 4, 5, 5, 5]);
assert.equal(sessionGoalReward(0), 60);
assert.ok(sessionGoalReward(1) > sessionGoalReward(0) && sessionGoalReward(0, 2.8) > sessionGoalReward(0));
assert.equal(sessionGoalReward(3, 1.9) % 5, 0);
assert.equal(bigMomentDue(299, false, false), false);
assert.equal(bigMomentDue(300, false, false), true);
assert.equal(bigMomentDue(400, true, false), false, 'once per session');
assert.equal(bigMomentDue(400, false, true), false, 'waits for the current event');
assert.equal(bigMomentKey(true), 'elder');
assert.equal(bigMomentKey(false), 'golden');
assert.deepEqual([0, 3, 7].map(nextStreakDay), [1, 4, 1]);
console.log('session rhythm tests passed');

// economy formula extraction: same original formulas, boundaries, and monotonic costs
import { upgradePrice, evolutionCost, ascendCost, xpRequired, islandMultiplier } from '../src/economy.js';
assert.equal(upgradePrice(50, 0), 50);
assert.equal(upgradePrice(50, 1), 70);
assert.equal(upgradePrice(70, 0), 70);
assert.ok(upgradePrice(50, 10) > upgradePrice(50, 9));
assert.deepEqual(evolutionCost(0, 0), { fr: 15, gm: 60 });
assert.deepEqual(evolutionCost(2, 1), { fr: 203, gm: 1824 });
assert.ok(evolutionCost(3, 4).gm > evolutionCost(2, 4).gm);
assert.equal(islandMultiplier(5), 5.5);
assert.equal(ascendCost(0), 12000);
assert.equal(ascendCost(1), 96000);
assert.equal(xpRequired(1), 100);
assert.equal(xpRequired(2), 130);

// Dragon-dex helpers are immutable, bounded, and support all five stage bits
import { markStage, hasStage, countSpecies, countStages } from '../src/collection.js';
const emptyDex = Array(30).fill(0);
const dex1 = markStage(emptyDex, 7, 0), dex2 = markStage(dex1, 7, 4), dex3 = markStage(dex2, 29, 2);
assert.equal(emptyDex[7], 0, 'markStage does not mutate input');
assert.equal(dex3[7], 17);
assert.equal(hasStage(dex3, 7, 4), true);
assert.equal(hasStage(dex3, 7, 3), false);
assert.equal(hasStage(markStage(emptyDex, 100, 1), 100, 1), false);
assert.equal(countSpecies(dex3), 2);
assert.equal(countStages(dex3), 3);
console.log('economy and collection tests passed');

// pure quest progression: caps progress, reports one completion, leaves input unchanged
import { advanceQuests } from '../src/progress.js';
const daily0 = { streak: 2, q: [{ k: 'tame', n: 3, p: 1, c: false }, { k: 'gems', n: 10, p: 10, c: false }, { k: 'tame', n: 5, p: 5, c: true }] };
const adv = advanceQuests(daily0, 'tame', 2);
assert.equal(adv.daily.q[0].p, 3);
assert.equal(adv.completed, 1);
assert.equal(daily0.q[0].p, 1);
assert.equal(advanceQuests(daily0, 'none', 4).completed, 0);

// save normalization: bounds, malformed values, backwards-compatible language alias, safe array caps
import { sanitizeSave } from '../src/save.js';
const defaults = () => ({ gems:0, fruit:0, xp:0, lvl:1, best:0, tames:0, asc:0, up:{bond:0}, drs:[], ride:0, isl:0, islOpen:0, dex:Array(30).fill(0), roost:0, lastSeen:0, daily:null, eggs:[], elder:0, lang:null, langOrder:null, sfx:true, bgm:true, fps:false, rm:false, seen:0, tips:0, manRide:false, ftue:0, lastEv:-1, nid:1, look:null });
const clean = sanitizeSave({ gems:-50, lvl:5000, asc:99, drs:[{sp:30,st:99,id:4},{sp:2,st:3,id:90}], ride:8, isl:9, islOpen:20, dex:Array(30).fill(0), eggs:Array(8).fill({r:99,at:-1}), lang:'pt', langOrder:['bn','en','hi','vi','es','ar','pt'], ftue:20, look:{seed:7} }, { defaultState:defaults, upgrades:[{k:'bond',max:40}], languages:['en','hi','vi','es','bn','ar','xx'], islandCount:6, makeLook:(seed)=>({seed,validated:true}), sanitizeDaily:(d)=>({...d,checked:true}) });
assert.equal(clean.gems, 0);
assert.equal(clean.lvl, 999);
assert.equal(clean.asc, 40);
assert.equal(clean.drs.length, 2);
assert.equal(clean.ride, 1);
assert.equal(clean.isl, 5);
assert.equal(clean.dex[2] & (1 << 3), 1 << 3, 'owned dragon restores its dex stage');
assert.equal(clean.eggs.length, 3);
assert.equal(clean.eggs[0].r, 4);
assert.equal(clean.lang, 'bn');
assert.equal(clean.ftue, 9);
assert.deepEqual(clean.look, {seed:7,validated:true});
assert.equal(clean.nid, 91);
console.log('progress and save tests passed');

// additive festival fields never alter existing save progression; old saves get safe defaults
const legacy = sanitizeSave({
  gems:1234, fruit:56, tames:42, asc:2, elder:11,
  drs:[{sp:2,st:4,sh:1,id:17},{sp:9,st:2,sh:0,id:28}],
  up:{bond:4,spd:6}, daily:{streak:3,last:100,qDay:100,q:[],all:false},
}, { defaultState:defaults, upgrades:[{k:'bond',max:40},{k:'spd',max:999}], languages:['en'], islandCount:6 });
assert.equal(legacy.gems,1234);
assert.equal(legacy.fruit,56);
assert.equal(legacy.drs[0].st,4);
assert.equal(legacy.elder,11);
assert.equal(legacy.daily.streak,3);
assert.equal(legacy.festivalDay,-1);
assert.equal(legacy.festivalEndAt,0);
assert.equal(legacy.festivalIsland,0);
assert.equal(legacy.festivalSpawned,false);
assert.equal(legacy.festivalClaimDay,-1);
const resumedFestival = sanitizeSave({...legacy, festivalDay:22222, festivalEndAt:123456789, festivalIsland:4, festivalSpawned:true, festivalClaimDay:22222}, { defaultState:defaults, upgrades:[], languages:['en'], islandCount:6 });
assert.equal(resumedFestival.festivalDay,22222);
assert.equal(resumedFestival.festivalEndAt,123456789);
assert.equal(resumedFestival.festivalIsland,4);
assert.equal(resumedFestival.festivalSpawned,true);
console.log('legacy-save and festival migration tests passed');

// daily festival bonus: one claim per day, no cross-midnight carry-over
import { festivalRewardEligible } from '../src/logic.js';
assert.equal(festivalRewardEligible(true, 8, 8, 7), true);
assert.equal(festivalRewardEligible(true, 8, 8, 8), false);
assert.equal(festivalRewardEligible(true, 8, 9, 8), false);
assert.equal(festivalRewardEligible(false, 8, 8, 7), false);
console.log('festival reward tests passed');
