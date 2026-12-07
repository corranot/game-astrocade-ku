import assert from 'node:assert/strict';
import { isUnguarded, pickGuideTarget, introPose, smoothstep } from '../src/logic/guide.js';

const guards = [{ x: 0, z: 0, frozen: 0 }];
assert.equal(isUnguarded(2, 0, guards), false);
assert.equal(isUnguarded(20, 0, guards), true);
assert.equal(isUnguarded(2, 0, [{ x: 0, z: 0, frozen: 1 }]), true);

const home = { x: 0, z: 40 };
const eggs = [{ x: 1, z: 1 }, { x: 15, z: 0 }];
// empty hands: nearest unguarded egg, skipping the guarded closer one
let t = pickGuideTarget({ px: 5, pz: 0, carried: 0, home, eggs, guards });
assert.equal(t.kind, 'egg'); assert.equal(t.x, 15);
// carrying: normally home; only first-play guidance may point at one more starter.
t = pickGuideTarget({ px: 5, pz: 0, carried: 1, home, eggs, guards });
assert.deepEqual(t, { kind: 'home', x: 0, z: 40, egg: null });
const secondStarter = { x: 2, z: 3, state: 'nest' };
t = pickGuideTarget({ px: 5, pz: 0, carried: 1, home, eggs, guards, preferred: secondStarter, preferWhileCarrying: true });
assert.equal(t.kind, 'egg'); assert.strictEqual(t.egg, secondStarter);
// all guarded: falls back to nearest
t = pickGuideTarget({ px: 5, pz: 0, carried: 0, home, eggs: [eggs[0]], guards });
assert.equal(t.x, 1);
// preferred starter egg wins
t = pickGuideTarget({ px: 5, pz: 0, carried: 0, home, eggs, guards, preferred: { x: 3, z: 3 } });
assert.equal(t.x, 3);
const reuse = { kind: '', x: 0, z: 0, egg: null };
assert.strictEqual(pickGuideTarget({ px: 5, pz: 0, carried: 1, home, eggs, guards }, reuse), reuse);
assert.deepEqual(reuse, { kind: 'home', x: 0, z: 40, egg: null });
const selfNest = { state: 'home', x: 0, z: 40, homeBase: 'mine' };
assert.equal(pickGuideTarget({ px: 0, pz: 0, carried: 0, home, homeBase: 'mine', eggs: [selfNest], guards }), null);
assert.equal(pickGuideTarget({ px: 0, pz: 0, carried: 0, home, homeBase: 'mine', eggs: [selfNest], guards, preferred: { x: 3, z: 3 } }).x, 3);
assert.equal(pickGuideTarget({ px: 0, pz: 0, carried: 0, home, eggs: [], guards }), null);

// intro pose: starts at start, passes the fountain, ends at end
const A = { px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 }, F = { px: 10, py: 10, pz: 10, lx: 1, ly: 1, lz: 1 }, E = { px: 20, py: 5, pz: 30, lx: 2, ly: 0, lz: 3 };
assert.deepEqual(introPose(0, A, F, E), A);
assert.deepEqual(introPose(0.8, A, F, E), F);
assert.deepEqual(introPose(2, A, F, E), E);
assert.equal(smoothstep(0.5), 0.5);

console.log('guide tests passed');
