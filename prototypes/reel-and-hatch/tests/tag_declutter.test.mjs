// PROTOTYPE - NOT FOR PRODUCTION
// Regression: neighbour-farm egg tags skipped the declutter pass, so they overlapped each other and own-farm tags.
// World tags from both farms must go through one declutter pass per frame, with at least 8 CSS px between kept tags.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const farm = fs.readFileSync(new URL('../js/60_farm.js', import.meta.url), 'utf8');
const nb = fs.readFileSync(new URL('../js/62_neighbors.js', import.meta.url), 'utf8');
const boot = fs.readFileSync(new URL('../js/90_boot.js', import.meta.url), 'utf8');

// neighbour egg tags join the shared list and the one pass runs after them
assert.match(nb, /TAGS\.push\(it,/, 'neighbour tags are pushed into the shared declutter list');
assert.match(nb, /tagDeclutter\(\)\}export/, 'nbUpdate ends with the single declutter pass');
assert.equal((farm.match(/(?<!function )tagDeclutter\(\)/g) || []).length, 0, 'farmUpdate leaves the pass to nbUpdate, so both farms are judged together');
assert.ok(/farmUpdate\((dt|dv),t\),nbUpdate\(\1,t\)/.test(boot), 'nbUpdate runs right after farmUpdate in play');

// gap: each side pads by TAG_GAP stage px; the 405 px stage is 360 CSS px on the test phone (scale 0.889)
const gap = +farm.match(/TAG_GAP=(\d+)/)[1];
assert.ok(gap * 2 * (360 / 405) >= 8, `kept tags are at least 8 CSS px apart (TAG_GAP ${gap})`);
console.log('tag declutter ok');

// rival runner name tags: the nearer one wins and the other hides unless their boxes are 10 stage px apart
const play = fs.readFileSync(new URL('../js/70_play.js', import.meta.url), 'utf8');
assert.match(play, /Math\.abs\(a\.tag\._x-b\.tag\._x\)<\(\(a\.tag\._w\|\|60\)\+\(b\.tag\._w\|\|60\)\)\/2\+10/, 'runner tags compare real widths plus a 10 px gap');
assert.match(play, /Math\.abs\(a\.sy-b\.sy\)<Math\.max\(a\.tag\._h\|\|20,b\.tag\._h\|\|20\)\+10/, 'runner tags compare real heights plus a 10 px gap');
console.log('runner tags ok');

// a blocked tag is stacked one or two rows higher before it hides, and the offset survives resize repositioning
const core = fs.readFileSync(new URL('../js/00_core.js', import.meta.url), 'utf8');
assert.match(farm, /for\(let s=0;s<3&&hit;s\+\+\)/, 'declutter tries up to two stacked rows before hiding');
assert.match(core, /y=Math\.round\(\(y-\(el\._dy\|\|0\)\)\*2\)\/2/, 'tagAt keeps the stack offset, so a resize never drops a stacked tag back onto its neighbour');
console.log('tag stacking ok');
