// PROTOTYPE - NOT FOR PRODUCTION
// Round 2 (5 Dec 2026): FTUE has 12 steps, the wash guide finds the dirtiest patch, star milestones / party / VIP
// stats survive sanitize and merge, reward helpers pay what the spec says, and guests stay off landmarks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DirtGrid, dirtiestPoint } from '../dirtGrid.js';
import { defaultSave, sanitizeSave, mergeLateSave, LANDMARKS, DECK } from '../parks.js';
import { newMilestones, MILESTONES, MILESTONE_CASH, payMult, debrisCash, PARTY_GAIN, PARTY_SECS } from '../economy.js';
import { TOOL_OF } from '../progression.js';
import { emoteScale, clampGround, EMOTES, armPose } from '../visitors.js';

const src = readFileSync(new URL('../game.js', import.meta.url), 'utf8');

test('FTUE has 12 steps, each pays $20, and the new cut/shop/decor/vault steps are wired', () => {
  assert.match(src, /const FTUE_N = 12\b/);
  assert.match(src, /FTUE_CASH = 20\b/);
  for (const n of [9, 10, 11, 12]) assert.match(src, new RegExp(`_ftueDone\\(${n}\\)`), `step ${n} completes on its real action`);
});

test('power needs no tool', () => { assert.equal(TOOL_OF.power, 'none'); assert.match(src, /power: 'none'/); });

test('dirtiestPoint finds the dirty block and returns null when clean', () => {
  const g = new DirtGrid({ w: 32, h: 32, x0: 0, z0: 0, sx: 8, sz: 8 });
  const p = g.dirtiestPoint(4); assert.ok(p && p.dirt > 0);
  g.finishAll(); assert.equal(g.dirtiestPoint(4), null);
  const g2 = new DirtGrid({ w: 32, h: 32, x0: 0, z0: 0, sx: 8, sz: 8 });
  for (let z = 0.25; z < 8; z += 0.5) g2.sprayLine(0.2, z, 3.8, z, 0.6, 1); // clean the west half
  const q = dirtiestPoint(g2, 4); assert.ok(q.x > 3, `dirtiest point on the dirty east side, got x=${q.x}`);
});

test('milestones, party and VIP stats survive sanitize and merge, never pay twice', () => {
  const d = defaultSave(); assert.deepEqual(d.milestones, []); assert.equal(d.stats.vips, 0); assert.equal(d.stats.parties, 0); assert.equal(d.stats.fives, 0);
  const s = sanitizeSave({ milestones: [3, 2.5, 'x', 9, 3], stats: { vips: 2, parties: 1, fives: 4 } });
  assert.deepEqual(s.milestones, [2.5, 3]); assert.equal(s.stats.vips, 2); assert.equal(s.stats.parties, 1);
  const m = mergeLateSave({ milestones: [2.5] }, { milestones: [3, 3.5] }); assert.deepEqual(m.milestones, [2.5, 3, 3.5]);
  assert.deepEqual(newMilestones(3.2, [2.5]).map((x) => x.m), [3]);
  assert.deepEqual(newMilestones(5, []).map((x) => x.cash), MILESTONE_CASH);
  assert.deepEqual(MILESTONES, [2.5, 3, 3.5, 4, 4.5, 5]); assert.deepEqual(MILESTONE_CASH.slice(1), [150, 200, 300, 400, 500]);
});

test('reward helpers: debris $10 + 2 x combo, VIP 3x, party 2x, 15 s party', () => {
  assert.equal(debrisCash(0), 10); assert.equal(debrisCash(4), 18);
  assert.equal(payMult(true, false), 3); assert.equal(payMult(false, true), 2); assert.equal(payMult(true, true), 6); assert.equal(payMult(false, false), 1);
  assert.equal(PARTY_SECS, 15); for (const v of Object.values(PARTY_GAIN)) assert.ok(v > 0 && v < 0.2);
});

test('visitors: emote pop overshoots then fades, 8 atlas cells, ground clamp keeps guests off landmarks and the deck', () => {
  assert.equal(Object.keys(EMOTES).length, 8);
  assert.ok(emoteScale(0.2) > 1 || emoteScale(0.25) > 0.99); assert.equal(emoteScale(1), 1); assert.equal(emoteScale(5), 0); assert.ok(emoteScale(1.8) < 1);
  const L = LANDMARKS[0], g = { x: (L.x0 + L.x1) / 2, z: (L.z0 + L.z1) / 2 };
  assert.ok(clampGround(g)); assert.ok(!(g.x > L.x0 && g.x < L.x1 && g.z > L.z0 && g.z < L.z1), 'pushed out of the carousel box');
  const h = { x: DECK.x1 + 5, z: 0 }; clampGround(h); assert.ok(h.x < DECK.x1);
});

test('visitors pose: no per-frame Matrix4 allocation, dt-based jump and exponential arm lerp', () => {
  const v = readFileSync(new URL('../visitors.js', import.meta.url), 'utf8');
  const pose = v.slice(v.indexOf('  _pose('), v.indexOf('  _sync()'));
  assert.doesNotMatch(pose, /new T\.Matrix4|new THREE\.Matrix4/);
  assert.match(v, /g\.jump = Math\.max\(0, g\.jump - dt\)/);
  assert.match(pose, /1 - Math\.exp\(-dt \* 12\)/);
  const [rx] = armPose(1, 1, 0, 0, false, 0); assert.ok(rx > 2.5 && rx <= 3.0);
});
