// Kingdom wiring: rushed gems must not be counted twice for the leaderboard. Run: node tests/kingdom.test.mjs
import assert from 'node:assert/strict';
import { EventBus, freshState, makeRng } from '../m0-orchestrator.js';
import { createKingdom } from '../m4-kingdom-critters.js';
import cfg from '../game_config.json' with { type: 'json' };

globalThis.window = { lib: {} };
const bus = new EventBus();
const world = { bus, cfg, rng: makeRng(1), state: freshState(1), mode: 'play', saver: { now() {}, soon() {} }, gameplay: { addGrove() {}, setHelpers() {} } };
const K = createKingdom(world);
bus.on('orb', (o) => bus.emit('orb:arrive', o)); // orbs land instantly
world.state.starGems = 100; world.state.stats.lifetime = 100;
K.rush();
assert.equal(world.state.stats.lifetime, 100, 'rush must not add lifetime');
assert.equal(world.state.landmarks[0].gems, 100);
K.loot(0, 0, 'gem', 50);
assert.ok(Math.abs(world.state.stats.lifetime - 150) < 1e-6);
console.log('ok kingdom');
