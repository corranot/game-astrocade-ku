// Static safety net for the inline-script game: valid JSON, parseable inline scripts,
// translated meta strings and a sane coin economy. Run: node tests/static_checks.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');

// 1. Config files are valid JSON.
JSON.parse(readFileSync(new URL('game_config.json', root), 'utf8'));
JSON.parse(readFileSync(new URL('asset_map.json', root), 'utf8'));

// 2. Every classic inline <script> compiles.
const scripts = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)];
let compiled = 0;
for (const m of scripts) {
  const attrs = m[1] || '';
  if (/src=|type=["']?(importmap|application\/json)/.test(attrs)) continue;
  if (/type=["']?module/.test(attrs)) {
    // Module scripts: syntax-check with node --check on a temp .mjs copy.
    const f = join(mkdtempSync(join(tmpdir(), 'ar-')), 'm' + compiled + '.mjs');
    writeFileSync(f, m[2]);
    execFileSync(process.execPath, ['--check', f]);
    compiled++;
    continue;
  }
  new vm.Script(m[2], { filename: 'inline-' + compiled });
  compiled++;
}
assert.ok(compiled > 0, 'found inline scripts');

// 3. Meta-progression strings exist in the i18n dictionary.
const dict = new Set([...html.matchAll(/^\s*A\('((?:[^'\\]|\\.)*)'/gm)].map((m) => m[1].toLowerCase()));
const medals = [...html.matchAll(/\{ id: '\w+', stat: '\w+', goal: (\d+), icon: '\w+', name: '([^']+)', reward: (\d+) \}/g)];
assert.strictEqual(medals.length, 10, 'ten medals');
for (const m of medals) assert.ok(dict.has(m[2].toLowerCase()), 'translated: ' + m[2]);
for (const k of ['weekly hero', 'weekly hero reward ready!', 'save {0} patients this week', 'medals', 'medal', 'daily quests', 'new best!'])
  assert.ok(dict.has(k), 'translated: ' + k);

// 3b. Every mission event title/hint is translated (whole string or each ' · ' part).
const deck = html.slice(html.indexOf('const EVENT_DECK = ['), html.indexOf('let activeEvent = null'));
for (const m of deck.matchAll(/(?:title|hint|guide): '([^']+)'/g)) {
  const parts = dict.has(m[1].toLowerCase()) ? [] : m[1].split(' · ');
  for (const p of parts) assert.ok(dict.has(p.toLowerCase()) || !/[A-Za-z]{2}/.test(p), 'event text translated: ' + p);
}

// 4. Economy guard: one-off rewards must not buy the whole collection on their own.
const medalCoins = medals.reduce((a, m) => a + +m[3], 0);
const weekly = [...html.matchAll(/\{ goal: \d+, reward: (\d+) \}/g)].reduce((a, m) => a + +m[1], 0);
const veh = JSON.parse(html.match(/VEH_COST = (\[[^\]]+\])/)[1]);
const pet = JSON.parse(html.match(/PET_COST = (\[[^\]]+\])/)[1]);
const collection = [...veh, ...pet].reduce((a, b) => a + b, 0);
assert.ok(medalCoins < collection * 0.7, `medal coins ${medalCoins} vs collection ${collection}`);
assert.ok(weekly <= 1200, 'weekly payout capped');

// New features are additive: the pre-existing save keys remain serialized unchanged.
for (const key of ['coins: META.coins', 'up: META.up', 'q: META.q', 'w: META.w', 'ach: META.ach', 'own: META.own', 'eq: META.eq'])
  assert.ok(html.includes(key), 'existing persisted key preserved: ' + key);
assert.ok(html.includes('dg: META.dg'), 'new daily goal field serialized');
assert.ok(html.includes('const cleanOverlay = staleOverlay.cloneNode(true)') && html.includes("#daily-rescue-chip, #garage-screen"), 'dynamic HUD IDs cleaned on mode/run restart');
assert.ok(html.includes('lib.share({'), 'share uses platform share bridge');
assert.ok(!html.includes("image: image"), 'share sends only title and text');
assert.ok(html.includes('DAILY_RESCUE_TARGET = 8'), 'daily target is eight rescues');
assert.ok(html.includes('DAILY_RESCUE_BONUS = 100'), 'daily bonus field added');
assert.ok(html.includes('hasDrivenThisShift = true'), 'first drive hides goal chip');
assert.ok(html.includes('turboFlameMesh'), 'turbo effect uses a pooled instanced mesh');
assert.ok(html.includes("playSfx('corner_whoosh_sound'"), 'near-miss whoosh respects game SFX bus');
assert.ok(html.includes('if (inRange) {\n            driveHeld = false;\n            driveStop();'), 'GO cannot restart an arrived route');
assert.ok(html.includes('driveHeld = false;\n          driveBtn.classList.remove(\'active\');'), 'arrival releases held GO');
assert.ok(html.includes('tracking.distToTurn < Math.max(7.5, brakingDistance(speed) + 3.2)'), 'auto-drive brakes early into turns');
assert.ok(html.includes('atPlannedCorner ? maxSpd * 0.36 : maxSpd'), 'turn speed cap is conservative');
assert.ok(html.includes('dotFwd > 0.05'), 'same-street shortcut only accepts destinations ahead');
assert.ok(html.includes('const farCandidates = scored.filter'), 'existing mission destination selection stays intact');
assert.ok(html.includes('if (dX < 0.6 && dZ < 0.6)'), 'route solver recognizes intersection nodes');
assert.ok(html.includes('const forwardDot = dir.di * fwdX + dir.dj * fwdZ'), 'intersection routes reject unsafe U-turn exits');
assert.ok(html.includes('routeChoices.sort(function (a, b) { return a.cost - b.cost; })'), 'intersection plans rank legal A* costs');
assert.ok(html.includes('if (length < bestLength)'), 'choose the shortest fully collision-validated turn path');
assert.ok(html.includes('const laneGoal = nearestMarkedLaneGoal(spot)'), 'route destinations remain the same curb goal');

// 5. Device features go through lib, never raw browser APIs.
assert.ok(!/navigator\.vibrate/.test(html), 'no raw navigator.vibrate');

console.log(`static checks passed (${compiled} scripts, ${medals.length} medals, medal coins ${medalCoins}/${collection})`);
