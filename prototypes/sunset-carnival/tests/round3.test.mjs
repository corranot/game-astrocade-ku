// PROTOTYPE - NOT FOR PRODUCTION
// Round 3 (5 Dec 2026) visual fixes that a machine can check without a GPU: floor markers and guests stand on the
// surface they are over, the tool nozzle line passes through its target, and the scene sources carry the fixes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markerY } from '../props.js';
import { groundY, GROUND_Y } from '../visitors.js';
import { aimAngles, TIP } from '../toolRig.js';
import { CAROUSEL } from '../carousel.js';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('floor markers sit above the deck/plaza (0.09) and on top of the carousel stage (0.42)', () => {
  assert.ok(markerY(0, 8) > 0.09 && markerY(0, 8) < 0.2);
  assert.ok(markerY(CAROUSEL.x + 1, CAROUSEL.z) > CAROUSEL.top);
  assert.ok(markerY(CAROUSEL.x + CAROUSEL.stage + 0.5, CAROUSEL.z) < 0.2);
});

test('walking guests stand on the deck (0.068) or the stone slab (0.09), never sunk into it', () => {
  assert.ok(GROUND_Y > 0.068);
  assert.ok(groundY(0, 6) > 0.09, 'inside the plaza slab');
  assert.equal(groundY(40, 40), GROUND_Y);
});

test('nozzle line passes through the target for every tool, near feet and far (dot > 0.998)', () => {
  const rot = (tl, yaw, pitch) => { // R = Ry * Rx applied to (x, y, z)
    const [x, y, z] = tl, cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const ry = y * cp - z * sp, rz = y * sp + z * cp; return [x * cy + rz * sy, ry, -x * sy + rz * cy];
  };
  for (const k of Object.keys(TIP)) {
    const tl = TIP[k];
    for (const tgt of [[0.2, -0.7, -0.95], [-0.3, -0.4, -1.1], [0, 0.2, -4], [0.45, -0.55, -0.9]]) { // ~1.2 m and far, inside the wrist range (pitch -0.95..1.05)
      const { yaw, pitch } = aimAngles(...tgt, tl);
      const tip = rot(tl, yaw, pitch), dir = rot([0, 0, -1], yaw, pitch);
      const d = [tgt[0] - tip[0], tgt[1] - tip[1], tgt[2] - tip[2]], n = Math.hypot(...d);
      const dot = (d[0] * dir[0] + d[1] * dir[1] + d[2] * dir[2]) / n;
      assert.ok(dot > 0.998, `${k} -> ${tgt}: dot ${dot.toFixed(4)}`);
    }
  }
});

test('scene sources carry the round-3 fixes', () => {
  for (const f of ['visitors.js', 'toolRig.js', 'props.js', 'nightFireworks.js']) assert.match(read(f), /#include <colorspace_fragment>/, f);
  const fw = read('ferrisWheel.js');
  assert.match(fw, /cabinMatrix\(i, out\)/); assert.match(fw, /M\(0, -1\.46, 0\)/); assert.match(fw, /M\(0, -0\.68, 0\)/);
  const w = read('world.js');
  assert.match(w, /this\.sun\.position\.set\(-28, 12, -19\)/); assert.match(w, /M\(x, 4\.44, z\), 0xfff0c0/); assert.match(w, /Math\.cos\(ry\) \* w \* 0\.25/);
  assert.match(read('game.js'), /PerspectiveCamera\(70, 1, 0\.12, 420\)/);
  assert.match(read('game.js'), /cabinMatrix\(this\.ride\.cabin/);
  assert.doesNotMatch(read('coasterTrack.js'), /-1\.4 \+ this\.barDown/);
  assert.match(read('staticMerge.js'), /noUnify/); assert.match(read('decorations.js'), /noUnify = true/);
});

test('repo game.js keeps its dev blocks (pull_game strips them)', () => {
  const g = read('game.js');
  assert.match(g, /\/\/ dev:start\n\s*window\.__game = active;/);
  assert.match(g, /has\('local'\) && !window\.lib/);
});
