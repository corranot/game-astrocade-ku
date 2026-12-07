// Static guardrails for the new optional daily goal and splash sharing feature.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const dailyFields = ['dailySplashDay', 'dailySplashTarget', 'dailySplashClaim'];
for (const k of dailyFields) {
  assert.ok(html.includes(`${k}: 0`), `${k} has a safe default for old saves`);
  assert.ok(html.includes(`S.${k} = Math.floor(num(o.${k}`), `${k} is sanitized without touching old progress`);
  assert.ok(html.includes(`${k}: S.${k}`), `${k} is collected for persistence`);
}
// Existing save fields are still present in both state collection and sanitization.
for (const k of ['coins', 'total', 'towers', 'pets', 'world', 'worlds', 'rebirths', 'quests', 'best', 'sound', 'lang', 'eq']) {
  assert.ok(html.includes(`S.${k}`), `legacy progress remains in code: ${k}`);
}
assert.ok(html.includes('lib.share({ title'), 'use Astrocade built-in sharing');
assert.ok(!html.includes('lib.share({ image'), 'share sends only title and text');
assert.ok(html.includes("$('rShare').addEventListener('click'"), 'share works as a button action');
assert.ok(html.includes('shareSplash(); return;'), 'share hit area is routed before dive-again gesture');
assert.ok(html.includes('splash.t >= 0.20'), 'capture keeps the near-peak splash frame');
assert.ok(html.includes("S.tickets.push(0)"), 'daily splash grants a free egg ticket');
assert.ok(html.includes('S.dailySplashClaim === today'), 'daily goal is claimable only once per day');
for (const k of ['shareBtn', 'shareSize', 'dailySplashTitle', 'dailySplashTarget', 'dailySplashDone', 'dailySplashReward']) {
  const m = html.match(new RegExp(`${k}: \\[(.*?)\\]`, 's'));
  assert.ok(m, `${k} translated`);
  assert.strictEqual((m[1].match(/(?<!\\)'/g) || []).length / 2, 8, `${k} has all eight locales`);
}
assert.ok(!html.includes('__tmpQa') && !html.includes('__ftState'), 'temporary QA hooks removed');
console.log('daily/share tests passed');
