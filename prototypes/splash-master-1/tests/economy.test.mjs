// Pacing check on the live tower table: a rough model of a greedy player (snack, dive, buy) must reach every tower,
// the top one within ~3 h on a first run, each step taking longer than the last, and a rebirth must speed things up.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const block = html.match(/const TOWERS = \[([\s\S]*?)\n\s*\];/)[1];
const T = [...block.matchAll(/\{ h: (\d+), c: (\d+) \}/g)].map((m) => [+m[1], +m[2]]);
assert.strictEqual(T.length, 8, '8 towers');
for (let i = 1; i < T.length; i++) {
  assert.ok(T[i][0] > T[i - 1][0], 'heights rise');
  assert.ok(T[i][1] > T[i - 1][1], 'costs rise');
}
const UP = { belly: [30, 1.5], feast: [45, 1.55], force: [60, 1.6] };
function minutesToTowers(rb) {
  const up = { belly: 0, feast: 0, force: 0 };
  let coins = 0, owned = 0, t = 0;
  const reach = [];
  while (t < 6 * 3600 && owned < T.length - 1) {
    const cap = 30 * 1.35 ** up.belly, H = T[owned][0];
    t += cap / (1.6 * (1 + 0.25 * up.feast) * (1 + 0.15 * rb)) + 12 + H * 0.15;
    coins += (2 + cap * 1.2 * (H / 5) ** 0.6) * 1.3 * 1.25 * (1 + 0.5 * rb) * 1.4;
    for (;;) {
      const next = T[owned + 1][1];
      if (coins >= next) { coins -= next; owned++; reach.push(t / 60); if (owned >= T.length - 1) break; continue; }
      const k = Object.keys(UP).reduce((a, b) => (UP[a][0] * UP[a][1] ** up[a] <= UP[b][0] * UP[b][1] ** up[b] ? a : b));
      const c = UP[k][0] * UP[k][1] ** up[k];
      if (c < next * 0.25 && coins >= c) { coins -= c; up[k]++; } else break;
    }
  }
  return reach;
}
const first = minutesToTowers(0), reborn = minutesToTowers(1);
assert.strictEqual(first.length, 7, 'every tower is reachable');
assert.ok(first[0] < 3, 'first tower within a few minutes: ' + first[0]);
assert.ok(first[6] < 200, 'top tower within ~3 h: ' + first[6].toFixed(0));
for (let i = 2; i < first.length; i++)
  assert.ok(first[i] - first[i - 1] >= (first[i - 1] - first[i - 2]) * 0.8, 'each step a bit longer');
assert.ok(reborn[6] < first[6] * 0.7, 'a rebirth clearly speeds the climb');
console.log('economy tests passed', first.map((m) => m.toFixed(0)).join(' / '), 'min');
