import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadData } from './load_data.mjs';
import {
  canSkipTour,
  FIRST_RUN_TOUR_DURATIONS,
  firstRunTourSeconds,

  REPEAT_TOUR_DURATION,
  TOUR_SKIP_AFTER_SECONDS,
} from '../js/intro_rules.js';
import {
  FIRST_CAST_CHARGE_SECONDS,
  FIRST_CAST_TARGET_SECONDS,
  FIRST_RUN_BOOST_SPEED,
  FIRST_RUN_GOLDEN_RUN_SECONDS,
  FIRST_EGG_HATCH_SECONDS,
  FIRST_EGG_TARGET_SECONDS,
  FIRST_SAFE_EGG_REWARD,
  FIRST_UPGRADE_TARGET_SECONDS,
} from '../js/experience_rules.js';

const D = await loadData();
assert.equal(FIRST_RUN_TOUR_DURATIONS.length, 5, 'the first-run tour keeps its five story beats');
assert.ok(Math.abs(firstRunTourSeconds() - 3) < 1e-9, 'the first-run tour completes in 3 seconds, inside the first 5-second input window');
assert.ok(firstRunTourSeconds() < 5, 'a player who never taps still reaches play before the first 5-second input window ends');
assert.equal(REPEAT_TOUR_DURATION, 1.1, 'returning players keep a brief landing beat');
assert.equal(FIRST_EGG_HATCH_SECONDS, 3, 'the first successful hatch stays delightfully quick');
assert.equal(FIRST_SAFE_EGG_REWARD, D.RODS.find((rod) => rod.id === 2).price, 'the first safe-egg reward covers the next rod, preventing an early currency dead-end');
const waterWaypointZ = D.BIOMES[0].z0 - 3;
const routeMeters = D.SPAWN.z - waterWaypointZ;
const newPlayerCastEstimate = firstRunTourSeconds() + routeMeters / D.walkMps(FIRST_RUN_BOOST_SPEED) + FIRST_CAST_CHARGE_SECONDS;
const returningPlayerCastEstimate = REPEAT_TOUR_DURATION + routeMeters / D.walkMps(D.WALK.START) + FIRST_CAST_CHARGE_SECONDS;
assert.ok(newPlayerCastEstimate <= FIRST_CAST_TARGET_SECONDS, 'the first-run Golden Run fits the 15-second first-cast target');
assert.ok(returningPlayerCastEstimate <= FIRST_CAST_TARGET_SECONDS, 'returning players can reach the first cast within 15 seconds at base speed');
assert.ok(FIRST_RUN_GOLDEN_RUN_SECONDS >= FIRST_CAST_TARGET_SECONDS, 'the temporary first-run boost covers the first-cast target window');
assert.ok(FIRST_EGG_TARGET_SECONDS > FIRST_CAST_TARGET_SECONDS && FIRST_UPGRADE_TARGET_SECONDS >= 90, 'session targets are ordered as milestones, not random timers');
assert.equal(canSkipTour(false, 1), false, 'a finished tour cannot be skipped again');
assert.equal(canSkipTour(true, TOUR_SKIP_AFTER_SECONDS - 0.001), false, 'skip input is gated against the start tap');
assert.equal(canSkipTour(true, TOUR_SKIP_AFTER_SECONDS), true, 'a second tap can skip the tour');

const intro = fs.readFileSync(new URL('../js/78a_intro.js', import.meta.url), 'utf8');
const home = fs.readFileSync(new URL('../js/56_home.js', import.meta.url), 'utf8');
const farm = fs.readFileSync(new URL('../js/60_farm.js', import.meta.url), 'utf8');
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.ok(intro.includes('canSkipTour(TOUR.on,TOUR.t)&&tourEnd()'), 'skip input ends the camera tour immediately');
assert.ok(intro.includes('TX("SKIP")'), 'the skip label follows the selected UI language');
assert.ok(home.includes('STARTER:FIRST_SAFE_EGG_REWARD'), 'home reward uses the tested shared first-rod amount');
assert.ok(farm.includes('FIRST_HATCH_S=FIRST_EGG_HATCH_SECONDS'), 'the first hatch uses the tested shared welcome timer');
assert.ok(html.includes('id="tourSkipHint"'), 'the tour has a visible skip hint');

console.log('first-session onboarding timing and skip rules ok');
