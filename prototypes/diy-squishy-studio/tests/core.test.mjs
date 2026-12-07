// Pure rules used by the inline game: combos, mixed orders, sticker bounds, safe upgrades and onboarding coverage.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const keys = (name) => {
  const m = src.match(new RegExp('const ' + name + ' = \\{([\\s\\S]*?)\\n      \\};'));
  assert.ok(m, name + ' table found');
  return [...m[1].matchAll(/^\s+(\w+):/gm)].map((x) => x[1]);
};
const en = keys('STR'), id = keys('STR_ID');
for (const k of id) assert.ok(en.includes(k), 'STR_ID.' + k + ' has an English base');
for (const k of [
  'combo', 'deep', 'nextShape', 'allShapes', 'tipShape', 'tipPaint', 'tipSticker', 'tipSqueeze',
  'stickerDragTip', 'toolUndo', 'toolTurn', 'toolSmall', 'toolBig', 'toolDone', 'mixOff', 'mixOn',
  'mixSecond', 'mixGold', 'orderA11y', 'motion', 'studioTitle', 'studioPrice', 'needCoins', 'lang', 'vibrate',
  'dailyOrder', 'dailyShort', 'dailyBloom', 'dailyBerry', 'dailyOcean', 'dailySunshine', 'dailyTap', 'dailySelected', 'dailyDone', 'dailyBonus',
  'shareBrand', 'shareBtn', 'shareCaption', 'shareName', 'shareHappy', 'shareColors',
]) assert.ok(id.includes(k), 'translated: ' + k);
assert.match(src, /FT\('stage', st\)/, 'stage funnel is recorded locally');
assert.match(src, /if \(S\.sold === 1\) FT\('first_sale'\)/, 'first sale milestone is recorded');
assert.match(src, /if \(tip && S\.sold === 0\)/, 'coach marks are limited to a new player first toy');
assert.match(src, /settings: \{ music: 0\.6, sfx: 0\.85, showFps: false, lang: '', haptics: true, reducedMotion: false \}/);
assert.match(src, /dailyDay: 0/);
assert.match(src, /d\.dailyDay = num\(raw\.dailyDay, 0, 1e7, 0\) \| 0/);
assert.match(src, /sv\.dailyDay = Math\.max\(sv\.dailyDay, L\.dailyDay\)/);
assert.match(src, /window\.lib\.share\(\{\s*title:/s, 'share uses the built-in platform sheet with the generated card');
assert.match(src, /function makeShareCard\(rec, customerName\)/);
assert.match(src, /#dailyOrder\{position:absolute;left:12px;top:148px;width:130px;height:96px/);
assert.match(src, /#shareOffer\{position:absolute;right:12px;top:198px;width:210px;height:86px/, 'share offer stays compact and non-blocking');
assert.match(src, /studioMask: 1/);
const extract = (name) => {
  const m = src.match(new RegExp('const ' + name + ' = (\\([^;]+?\\) => [^;]+);'));
  assert.ok(m, name + ' rule exists');
  return eval(m[1]);
};
const comboMul = extract('comboMul');
assert.equal(comboMul(0), 1); assert.equal(comboMul(3), 1.3); assert.equal(comboMul(50), 2); assert.equal(comboMul(-1), 1);
const mixSaleMultiplier = extract('mixSaleMultiplier');
assert.equal(mixSaleMultiplier(-1), 1); assert.equal(mixSaleMultiplier(3), 1.15);
const orderColorMatch = extract('orderColorMatch');
assert.equal(orderColorMatch(2, -1, 2), true); assert.equal(orderColorMatch(2, 4, 4), true); assert.equal(orderColorMatch(2, 4, 7), false);
const dailyOrderFor = extract('dailyOrderFor');
const dailyA = dailyOrderFor(20600, 3, 4), dailyB = dailyOrderFor(20601, 3, 4);
assert.deepEqual(dailyA, dailyOrderFor(20600, 3, 4), 'daily order is deterministic for a date');
assert.notEqual(dailyA.theme, dailyB.theme, 'daily theme rotates');
assert.ok(dailyA.s >= 0 && dailyA.s < 3 && dailyA.c >= 0 && dailyA.c < 4, 'daily items stay within unlocked stock');
const dailyOrderMatches = extract('dailyOrderMatches');
assert.equal(dailyOrderMatches({ s: 1, c: 2, mix: -1, g: 0 }, { s: 1, c: 2 }), true);
assert.equal(dailyOrderMatches({ s: 1, c: 0, mix: 2, g: 0 }, { s: 1, c: 2 }), true, 'either blended color may match');
assert.equal(dailyOrderMatches({ s: 1, c: 2, mix: -1, g: 1 }, { s: 1, c: 2 }), false, 'gold does not masquerade as a daily paint');
assert.equal(dailyOrderMatches({ s: 0, c: 2, mix: -1, g: 0 }, { s: 1, c: 2 }), false);
const dailyDoublePay = extract('dailyDoublePay');
assert.equal(dailyDoublePay(25, false), 25);
assert.equal(dailyDoublePay(25, true), 50);
const dailyMayPay = extract('dailyMayPay');
assert.equal(dailyMayPay(20600, 20600), false, 'a second daily claim is blocked');
assert.equal(dailyMayPay(20600, 20601), true, 'the next date becomes eligible');
const resizeSticker = extract('resizeSticker');
assert.equal(resizeSticker(1, 0.15), 1.15); assert.equal(resizeSticker(0.55, -1), 0.55); assert.equal(resizeSticker(1.6, 1), 1.6);
assert.match(src, /function finishStickers\(/, 'sticker work can be explicitly completed');
assert.match(src, /function dragSticker\(/, 'placed stickers can be repositioned');
assert.match(src, /id="pnStudio"/, 'cosmetic studio panel exists');
assert.match(src, /reduce-motion \*/, 'reduced motion disables CSS animation');
console.log('ok');
