// PROTOTYPE - NOT FOR PRODUCTION
// Honest pacing: a simulated player sprays and paints at 60 fps with the shipped tuning (no finishAll), so the wash and
// paint stages stay inside the planned 45-60 s of play each (red team 3 Dec 2026: ~290 s and ~590 s before the fix).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DirtGrid, combinedFraction, sprayUV } from '../dirtGrid.js';
import { WASH_DEFS } from '../world.js';
import { AUTO_FINISH } from '../progression.js';

const CFG = JSON.parse(readFileSync(new URL('../game_config.json', import.meta.url)));
const DT = 1 / 60, WALK = CFG.player.moveSpeed; // m/s

test('washing every surface by walking rows takes 8-30 s (fast first-minute wash)', () => {
  const { sprayPower, sprayRadius } = CFG.washer, cpm = 6;
  const grids = WASH_DEFS.map((w) => new DirtGrid({ w: Math.round(w.sx * cpm), h: Math.round(w.sz * cpm), x0: w.x0, z0: w.z0, sx: w.sx, sz: w.sz, inside: w.round ? (u, v) => Math.hypot(u - 0.5, v - 0.5) < 0.5 : null }));
  let t = 0, px = 0, pz = 9;
  const done = () => combinedFraction(grids) >= AUTO_FINISH;
  for (const w of WASH_DEFS) { // walk to the surface, then mow it in rows 2 m apart with the jet swaying 1.4 m left-right
    if (done()) break;
    t += Math.hypot(w.x0 - px, w.z0 - pz) / WALK; px = w.x0; pz = w.z0;
    let prev = null;
    for (let row = 0; row * 2 < w.sz + 1 && !done(); row++) {
      const z = w.z0 + 1 + row * 2, dir = row % 2 ? -1 : 1;
      for (let s = 0; s <= w.sx / (WALK * DT) && !done(); s++) {
        const x = (dir > 0 ? w.x0 : w.x0 + w.sx) + dir * s * WALK * DT, hz = z + Math.sin(t * 6) * 1.4;
        for (const g of grids) g.sprayLine(prev ? prev[0] : x, prev ? prev[1] : hz, x, hz, sprayRadius, sprayPower * DT);
        prev = [x, hz]; t += DT;
      }
      prev = null;
    }
  }
  assert.ok(done(), 'the rows reach the auto-finish');
  assert.ok(t >= 8 && t <= 30, `wash took ${t.toFixed(1)} s`);
});

test('painting the four rides (aim, hold, walk on) takes 30-70 s', () => {
  const { flowStep, flowRate } = CFG.paint;
  const targets = [ // grid sizes and brush from game.js paintTargets
    { g: new DirtGrid({ w: 256, h: 1 }), ru: 0.02, rv: 2 }, { g: new DirtGrid({ w: 128, h: 4 }), ru: 0.06, rv: 0.6 },
    { g: new DirtGrid({ w: 64, h: 8 }), ru: 0.09, rv: 0.6 }, { g: new DirtGrid({ w: 32, h: 16 }), ru: 0.3, rv: 0.22 },
  ];
  const avg = () => targets.reduce((a, p) => a + p.g.fraction(), 0) / targets.length;
  let t = 0;
  for (const p of targets) {
    t += 6; // walk to the ride and aim
    let flow = 0;
    while (p.g.fraction() < 0.9 && avg() < AUTO_FINISH) {
      sprayUV(p.g, 0.5 + Math.sin(t * 2) * 0.04, 0.5, p.ru, p.rv, 5.5 * DT);
      for (flow += DT; flow > flowStep; flow -= flowStep) p.g.spread(flowRate);
      t += DT;
    }
  }
  assert.ok(avg() >= AUTO_FINISH, 'the rides reach the auto-finish');
  assert.ok(t >= 30 && t <= 70, `paint took ${t.toFixed(1)} s`);
});
