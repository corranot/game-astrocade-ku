// Mission progress is event-driven and should not silently switch objectives while the player is working on them.
import assert from 'node:assert';
import fs from 'node:fs';
import { advanceMissionProgress, mergeMissionProgress, nextEventRewardCycle } from '../js/mission_rules.js';

assert.deepStrictEqual(advanceMissionProgress('sell', 0, 2, 'catch'),
  { matched: false, advanced: false, have: 0, completed: false });
assert.deepStrictEqual(advanceMissionProgress('sell', 0, 2, 'sell'),
  { matched: true, advanced: true, have: 1, completed: false });
assert.deepStrictEqual(advanceMissionProgress('sell', 1, 2, 'sell', 8),
  { matched: true, advanced: true, have: 2, completed: true });
assert.deepStrictEqual(advanceMissionProgress('catch', 0, 1, 'catch', 0),
  { matched: true, advanced: false, have: 0, completed: false });
assert.strictEqual(nextEventRewardCycle(2, 0), null, 'no event reward before three completed missions');
assert.strictEqual(nextEventRewardCycle(3, 0), 1, 'reward once at event transition');
assert.strictEqual(nextEventRewardCycle(3, 1), null, 'reload cannot repeat the same event reward');
assert.strictEqual(nextEventRewardCycle(6, 1), 2, 'next event cycle grants the next reward');
assert.deepStrictEqual(mergeMissionProgress({ n: 4, k: 'sell', have: 1, need: 2 }, { n: 4, k: 'sell', have: 2, need: 2 }),
  { n: 4, k: 'sell', have: 2, need: 2 }, 'same-mission local progress survives a late save load');
assert.deepStrictEqual(mergeMissionProgress({ n: 4, k: 'sell', have: 2, need: 2 }, { n: 3, k: 'catch', have: 1, need: 1 }),
  { n: 4, k: 'sell', have: 2, need: 2 }, 'higher completed mission index wins');
assert.deepStrictEqual(mergeMissionProgress({ n: 4, k: 'sell', have: 1, need: 2 }, { n: 4, k: 'home', have: 0, need: 1 }),
  { n: 4, k: 'home', have: 0, need: 1 }, 'current objective wins a same-index stale objective conflict');
assert.deepStrictEqual(mergeMissionProgress({ n: 4, k: 'sell', have: 1, need: 2 }, { n: 4, k: '', have: 0, need: 1 }),
  { n: 4, k: 'sell', have: 1, need: 2 }, 'empty local default does not erase a saved objective');
for (const kind of ['catch', 'home', 'place', 'hatch', 'sell', 'train']) {
  assert.ok(advanceMissionProgress(kind, 0, 1, kind).completed, kind + ' mission event completes');
}

const shop = fs.readFileSync(new URL('../js/65_shop.js', import.meta.url), 'utf8');
const farm = fs.readFileSync(new URL('../js/60_farm.js', import.meta.url), 'utf8');
const missions = fs.readFileSync(new URL('../js/57_mission.js', import.meta.url), 'utf8');
const extras = fs.readFileSync(new URL('../js/75_extra.js', import.meta.url), 'utf8');
assert.ok(shop.includes('misEv("sell",1)'), 'selling one pet advances the sell mission');
const renderMis = shop.slice(shop.indexOf('function renderMis('), shop.indexOf('const A11Y_TX'));
assert.ok(renderMis.includes('l.innerHTML!==h&&(l.innerHTML=h)'),
  'periodic HUD refreshes must not rebuild an unchanged open mission panel and replay its row animations');
assert.ok(shop.includes('misEv("sell",nIn-left)'), 'sell-all advances by the number of pets sold');
assert.ok(farm.includes('misEv("sell",1)'), 'trading/upgrading a duplicate farm pet counts as one sale');
assert.ok(!missions.includes('STALE_S'), 'an active objective is not silently replaced by a timeout');
assert.ok(missions.includes('if(!p.completed){saveSoon();'), 'partial mission progress is saved before return');
const core = fs.readFileSync(new URL('../js/00_core.js', import.meta.url), 'utf8');
assert.ok(core.includes('sv.mis=mergeMissionProgress(sv.mis,L.mis)'), 'late save loads merge mission progress instead of dropping it');
assert.ok(core.includes('sv.eventRewardCycle=Math.max'), 'event reward cycle cannot be claimed twice after a late save load');
assert.ok(core.includes('eventRewardCycle:0') && core.includes('d.eventRewardCycle=num(raw.eventRewardCycle'), 'progression reward cycle is saved and migrated');
assert.ok(extras.includes('if(S.dDay>=d||GAME.phase!=="play")return'), 'moving the clock backwards cannot replay the daily claim');
assert.ok(extras.includes('VOYAGE_BOOST') && !extras.includes('WEEK_BOOST'), 'progression boosts are no longer date-selected');
const voyageBoosts = JSON.parse(extras.match(/const VOYAGE_BOOST=(\[[^\]]+\])/)[1]);
assert.deepStrictEqual([1, 2, 3, 4].map((cycle) => voyageBoosts[cycle % voyageBoosts.length]),
  ['cash2', 'speed2', 'cash2', 'luck2'], 'the transition reward matches the new event cycle');
console.log('missions ok');
