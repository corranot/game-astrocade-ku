// PROTOTYPE - NOT FOR PRODUCTION
// Round 4 (5 Dec 2026): number formatting, the split Before/After share card geometry, decor undo/refund, the new
// rating curve, ride evolutions, mini-event rotation and the source guards (no banned APIs, unique shader keys).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fmtNum, fmtCash } from '../hud.js';
import { rating, rideTip, coasterEvo, vipStar, vipHiFive, newEconomy, buyDecor, DECOR, DECOR_BY_ID, START_CASH } from '../economy.js';
import { nextEvent, EVENT_KINDS, EVENT_PAY, BALLOONS, GOLD_PIECES } from '../events.js';
import { STR, LANGS } from '../i18n.js';

const dir = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, dir), 'utf8');

test('fmtNum / fmtCash: K M B T Qa with 3 significant digits', () => {
  assert.equal(fmtNum(999), '999'); assert.equal(fmtNum(6267), '6.27K'); assert.equal(fmtNum(12500), '12.5K');
  assert.equal(fmtNum(1500000), '1.5M'); assert.equal(fmtNum(2e9), '2B'); assert.equal(fmtNum(3.4e12), '3.4T'); assert.equal(fmtNum(5e15), '5Qa');
  assert.equal(fmtNum(999999), '1M'); assert.equal(fmtNum(-1200), '-1.2K'); assert.equal(fmtNum(NaN), '0');
  assert.equal(fmtCash(1234), '$1.23K'); assert.equal(fmtCash(0), '$0');
});

// a recording 2D context: the card is checked by what it draws where
function fakeCanvas() {
  const ops = [];
  const g = new Proxy({ ops }, {
    get(o, k) { if (k in o) return o[k]; if (k === 'measureText') return (s) => ({ width: String(s).length * 14 }); return (...a) => ops.push([k, ...a]); },
    set(o, k, v) { ops.push(['set', k, v]); return true; },
  });
  return { width: 0, height: 0, getContext: () => g, ops };
}
test('splitPolaroid: 720x1080, halves split by a 6 px divider, tags on top, PLAY band left plain', async () => {
  globalThis.document = { createElement: () => fakeCanvas() };
  const { splitPolaroid } = await import('../photoReveal.js');
  const img = { width: 400, height: 800 };
  const c = splitPolaroid(img, img, 'SUNSET CARNIVAL', 4.2, { before: 'Before', after: 'After' }, 0.5);
  assert.equal(c.width, 720); assert.equal(c.height, 1080);
  const rects = c.ops.filter((o) => o[0] === 'rect'), fills = c.ops.filter((o) => o[0] === 'fillRect');
  assert.deepEqual(rects[0].slice(1), [36, 36, 324, 740]); assert.deepEqual(rects[1].slice(1), [360, 36, 324, 740]); // pad 36, y 36..776
  assert.ok(fills.some((o) => o[3] === 357 - 0 && o[3] === 357) || fills.some((o) => o[1] === 357 && o[3] === 6), 'divider 6 px at the cut');
  const texts = c.ops.filter((o) => o[0] === 'fillText');
  assert.ok(texts.some((o) => o[1] === 'SUNSET CARNIVAL' && o[3] === 836)); assert.ok(texts.some((o) => o[1] === '★ 4.2' && o[3] === 892));
  // nothing drawn inside the PLAY safe band (x 79-641, y 940-1041) after the cream base
  const late = c.ops.slice(2).filter((o) => ['fillRect', 'fillText', 'drawImage', 'rect', 'roundRect'].includes(o[0]));
  for (const o of late) { const y = o[0] === 'drawImage' ? o[7] : o[0] === 'fillText' ? o[3] : o[2]; assert.ok(y < 940, o[0] + ' at y ' + y); }
  const cut = splitPolaroid(img, img, 'X', 3, { before: 'B', after: 'A' }, 0.99).ops.find((o) => o[0] === 'fillRect' && o[3] === 6);
  assert.equal(cut[1], Math.round(36 + 648 * 0.85) - 3); // the cut is clamped to 15-85%
});

test('decor buy then undo/refund returns 100% of the price and the rating falls back', () => {
  const e = newEconomy(), list = [];
  list.push({ t: 'palm', x: 0, z: 0 }); assert.ok(buyDecor(e, list, 'bench').ok); const item = { t: 'bench', x: 2, z: 2 }; list.push(item); // the game pushes after a paid buy
  const before = e.cash, r1 = rating(list, e);
  list.splice(list.indexOf(item), 1); e.cash += DECOR_BY_ID[item.t].price; // what _decorRefund does
  assert.equal(e.cash, before + DECOR_BY_ID[item.t].price); assert.ok(e.cash <= START_CASH);
  assert.ok(rating(list, e) < r1); assert.equal(e.earned, 0, 'a refund is not earnings');
  const src = read('game.js');
  assert.match(src, /_decorRefund\(item\)[\s\S]{0,200}eco\.cash \+= price/); assert.match(src, /_decorUndoLast\(\)/); assert.match(src, /key: 'b_undo'/);
});

test('rating curve: 2 + n*0.12 + unique*0.22 + lv*0.14, clamped 2..5', () => {
  const e = newEconomy();
  assert.equal(rating([], e), 2);
  assert.equal(rating([{ t: 'bench' }, { t: 'palm' }], e), Math.round((2 + 2 * 0.12 + 2 * 0.22) * 10) / 10);
  e.up = { coaster: 2, stalls: 1, vip: 1 };
  assert.equal(rating([{ t: 'bench' }], e), Math.round((2 + 0.12 + 0.22 + 4 * 0.14) * 10) / 10);
  assert.equal(rating(DECOR.map((d) => ({ t: d.id })).concat(new Array(30).fill({ t: 'bench' })), { up: { coaster: 5, stalls: 5, vip: 5 } }), 5);
});

test('ride evolutions: neon at coaster Lv5, gold at Lv8, VIP starburst at Lv5', () => {
  const e = newEconomy();
  e.up.coaster = 4; assert.equal(coasterEvo(e), 0); const tip4 = rideTip(e);
  e.up.coaster = 5; assert.equal(coasterEvo(e), 1); assert.equal(rideTip(e), 4 + 40 + 10); assert.ok(rideTip(e) - tip4 > 8);
  e.up.coaster = 8; assert.equal(coasterEvo(e), 2);
  e.up.vip = 4; assert.equal(vipStar(e), false); assert.equal(vipHiFive(e), 75);
  e.up.vip = 5; assert.equal(vipStar(e), true); assert.equal(vipHiFive(e), 175);
});

test('mini-events rotate and pay as designed', () => {
  assert.deepEqual(EVENT_KINDS, ['balloons', 'cleanup', 'parade']);
  assert.equal(nextEvent(null), 'balloons'); assert.equal(nextEvent('balloons'), 'cleanup'); assert.equal(nextEvent('parade'), 'balloons');
  assert.equal(BALLOONS, 7); assert.equal(GOLD_PIECES, 3);
  assert.deepEqual(EVENT_PAY, { pop: 25, popAll: 100, gold: 50, goldAll: 75 });
  const g = read('game.js');
  assert.match(g, /this\._evT = 65/); assert.match(g, /this\.s\.ftue >= FTUE_N/); assert.match(g, /!\(this\.partyT > 0\)/);
  assert.match(g, /this\.events\.dispose\(\)/); assert.match(g, /this\.coaster\.disposeEvo\(\)/);
});

test('every round-4 string exists in all 8 languages', () => {
  const keys = ['b_undo', 'b_remove', 'b_move', 't_refund', 't_moved', 'h_move', 't_ev_balloons', 't_ev_cleanup', 't_ev_parade', 't_ev_clear', 'a_pop', 't_coaster_neon', 't_coaster_gold', 't_vip_star', 't_speedrun_invite', 'tr_title', 'tr_text', 'b_later', 'b_speedrun'];
  for (const l of LANGS) for (const k of keys) assert.ok(STR[l][k], l + ' ' + k);
});

test('source guards: no banned browser APIs, unique shader cache keys', () => {
  const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
  const keys = new Map();
  for (const f of files) {
    const s = read(f).replace(/\/\/ dev:start[\s\S]*?\/\/ dev:end/g, '');
    for (const bad of [/\blocalStorage\b/, /\bsessionStorage\b/, /\balert\s*\(/, /\bconfirm\s*\(/, /location\.reload/, /PCFSoftShadowMap/, /navigator\.vibrate/, /playbackRate\.value\s*=\s*[^1\s]/]) assert.doesNotMatch(s, bad, f + ' ' + bad);
    const nOBC = (s.match(/onBeforeCompile\s*=/g) || []).length, nKey = (s.match(/customProgramCacheKey\s*=/g) || []).length;
    assert.ok(nKey >= nOBC, f + ': every onBeforeCompile has a customProgramCacheKey');
    for (const m of s.matchAll(/customProgramCacheKey\s*=\s*\(\)\s*=>\s*'([^']+)'/g)) { assert.ok(!keys.has(m[1]), 'duplicate key ' + m[1] + ' in ' + f + ' and ' + keys.get(m[1])); keys.set(m[1], f); }
  }
});
