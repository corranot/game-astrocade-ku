// Regression guards for low-device performance: adaptive quality covers all phases,
// menu thumbnails are budgeted, and rain uploads happen at half the render rate.
import assert from 'node:assert';
import fs from 'node:fs';

const boot = fs.readFileSync(new URL('../js/90_boot.js', import.meta.url), 'utf8');
const art = fs.readFileSync(new URL('../js/66_itemart.js', import.meta.url), 'utf8');
const world = fs.readFileSync(new URL('../js/20_world.js', import.meta.url), 'utf8');
const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const entry = fs.readFileSync(new URL('../src/game.entry.js', import.meta.url), 'utf8');
assert.ok(boot.includes('watchdog(raw)'), 'frame-time watchdog runs');
assert.ok(!boot.includes('GAME.phase==="play"&&watchdog(raw)'), 'watchdog is not gameplay-only');
assert.ok(boot.indexOf('watchdog(raw)') < boot.indexOf('GAME.phase!=="play"'), 'adaptive quality runs before the non-gameplay render branch');
assert.ok(art.includes('const N=8,todo=vis.length<=N'), 'menu icon renders are capped per batch');
assert.ok(world.includes('N:500'), 'rain geometry is bounded');
assert.ok(world.includes('DAY.acc>=1/30'), 'rain geometry upload is rate-limited to 30 Hz');
const threeUrl = entry.match(/const THREE_URL="([^"]+)"/)?.[1];
assert.ok(threeUrl, 'the entry module declares its Three.js URL');
const threeVersion = threeUrl.match(/three\.js\/(\d+\.\d+\.\d+)/)?.[1];
assert.ok(index.includes(`https://cdnjs.cloudflare.com/ajax/libs/three.js/${threeVersion}/three.module.min.js`), 'the Three.js module preload matches the runtime version');
assert.ok(!index.includes('three.core.js'), 'do not request the unused core split file');
const bootBody = boot.slice(boot.indexOf('async function boot()'), boot.indexOf('function setCfg('));
assert.ok(boot.includes('function warmAudio()'), 'audio warm-up is reusable and idempotent');
assert.ok(!bootBody.includes('auFetch(') && !bootBody.includes('auRender().catch'), 'sample downloads and synthesis stay off the critical boot path');
assert.ok(boot.includes('MODE==="play"&&setTimeout(warmAudio,1500)'), 'audio warm-up begins after the title has appeared');
assert.ok(boot.includes('auUnlock(),warmAudio()'), 'a player tap starts audio warm-up immediately if needed');
assert.ok(boot.includes('scales:[1,1,1]'), 'adaptive quality never downscales canvas resolution into blur');
assert.ok(boot.includes('antialias:!0'), 'main WebGL canvas renders with antialiasing enabled');
assert.ok(boot.includes('GFX.cpuLow'), 'CPU throttling does not downgrade canvas resolution');
assert.ok(boot.includes('webglcontextlost') && boot.includes('webglcontextrestored'), 'WebGL context loss recovery is wired');
assert.ok(!boot.includes('W.scene.traverse(singlePass)'), 'frame loop avoids periodic full-scene singlePass traverses');
assert.ok(art.includes('PX:160'), 'shop, farm, incubator, and codex item icons render at crisp 160px with live 3D animation');
console.log('performance guards ok');
