import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const hud = html.match(/<style id="hud-ux-polish">([\s\S]*?)<\/style>/)?.[1];
assert.ok(hud, 'the HUD layout overrides should stay in their named style block');

const menu = hud.match(/#rCol\s*\{([^}]*)\}/)?.[1] ?? '';
const tile = hud.match(/#rCol\s*>\s*\.tile\s*\{([^}]*)\}/)?.[1] ?? '';
assert.match(menu, /grid-template-columns:\s*repeat\(2,\s*56px\)/,
  'quick actions should stay in a compact two-column grid');
assert.match(tile, /width:\s*56px/);
assert.match(tile, /height:\s*56px/,
  '56 stage pixels scale to a thumb-friendly ~100px touch target in the 720px game frame');
assert.match(hud, /#toasts\s*\{[^}]*top:\s*236px/,
  'toast notices must keep their reserved lane');
assert.match(hud, /#pops\s*\{[^}]*top:\s*330px/,
  'reward cards must stay below the toast lane');
assert.match(hud, /#toasts \.toast\s*\{[^}]*width:\s*fit-content/,
  'each toast card should size to its own text instead of stretching to a fixed lane width');
assert.match(hud, /#toasts \.toast\s*\{[^}]*font-size:\s*10px/,
  'toast copy should stay compact and readable even when it wraps');
assert.match(hud, /#pops \.pop\s*\{[^}]*width:\s*fit-content/,
  'each reward popup should size to its title/subtitle, subject to its wrap limit');
assert.match(hud, /#banner\s*\{[^}]*width:\s*fit-content/,
  'banner pills should fit short labels and wrap longer ones within the safe width');
assert.match(hud, /#banner\s*\{[^}]*overflow-wrap:\s*anywhere[^}]*text-wrap:\s*balance/,
  'long banner text should wrap safely and keep balanced lines');
assert.match(hud, /#pops \.pop1\s*\{[^}]*font-size:\s*22px/,
  'reward titles should not dominate the play view');
assert.match(hud, /#pops \.pop2\s*\{[^}]*font-size:\s*15px/,
  'reward subtitles should remain secondary to the title');
assert.match(hud, /#pops \.pop\.small \.pop1\s*\{[^}]*font-size:\s*18px/,
  'compact reward notices should have a distinct smaller title size');
assert.match(hud, /#banner\s*\{[^}]*font-size:\s*18px/,
  'event banners should not outsize the notification lane around them');
assert.match(hud, /#cutT\s*\{[^}]*font-size:\s*36px/,
  'full-screen reward callouts should stay emphatic without overwhelming the game view');
assert.match(hud, /#cut\.k-card #cutT\s*\{[^}]*font-size:\s*32px/,
  'reward-card titles should use the more compact title size');
assert.match(hud, /#cut\.k-card #cutS\s*\{[^}]*font-size:\s*18px/,
  'reward-card details should remain visibly secondary to their title');
assert.match(hud, /#meter\s*\{[^}]*width:\s*min\(150px/,
  'the reel meter must stay clear of edge-positioned action buttons');
assert.match(hud, /#meter\s*\{[^}]*bottom:\s*238px/,
  'the meter must sit above the contextual hold/reel prompt');
assert.match(hud, /#hint\s*\{[^}]*bottom:\s*124px/,
  'the hint lane should leave a readable gap above the mission plate');
assert.match(hud, /#hotbar:after\s*\{[^}]*right:\s*calc\(100% \+ 6px\)[^}]*top:\s*50%/,
  'the inventory-count badge should sit beside, not on top of, the mission plate');
const ui = await readFile(new URL('../js/80_ui.js', import.meta.url), 'utf8');
assert.match(ui, /style\.bottom=76\+\$\("plate"\)\.offsetHeight\+8\+"px"/,
  'dynamic hint spacing must remain clear when the mission plate changes size');
assert.match(ui, /function positionNotificationLanes\(\)/,
  'notification lanes must adapt to the actual wrapped height of active messages');
assert.match(ui, /pops\.style\.top=Math\.max\(330,\(bottom-sr\.top\)\/k\+8\)\+"px"/,
  'reward popups must begin below all stacked toasts');
assert.match(ui, /positionNotificationLanes\(\),setTimeout\(\(\)=>\{d\.remove\(\),positionNotificationLanes\(\)\}/,
  'removing a toast must restore the popup lane without stale spacing');
assert.match(html, /\.panel\{[^}]*z-index:40/,
  'open panels must cover HUD buttons, coach prompts and transient reward text rather than collide with panel content');
assert.match(html, /\.grid\{[^}]*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/,
  'the Codex four-column grid must shrink tracks to its available panel width');
assert.match(html, /\.grid>\.card\{[^}]*min-width:0/,
  'Codex cards must be allowed to wrap long names instead of forcing horizontal overflow');
assert.match(html, /id="pMis"[^>]*role="button"[^>]*tabindex="0"/,
  'the mission pill must be keyboard accessible');
assert.match(ui, /m\.addEventListener\("pointerup"/,
  'mission activation must work on touch even when compatibility click is suppressed');
assert.match(ui, /m\.addEventListener\("keydown"/,
  'the mission button must also respond to Enter and Space');
assert.match(ui, /e\.stopPropagation\(\),run\(\)/,
  'keyboard mission activation must not bubble Space into the fishing cast handler');
assert.match(ui, /p\.addEventListener\("click",e=>\{e\.target===p&&performance\.now\(\)-at<500&&\(e\.preventDefault\(\),e\.stopImmediatePropagation\(\)\)\},!0\)/,
  'the compatibility click from a touch must not immediately close the mission panel backdrop');

console.log('HUD targets, notification lanes, and mission input stay accessible');
