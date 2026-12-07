// Mobile quality governor retains enabled shadows while stepping down resolution/quality before skipping game simulation.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.ok(html.includes("matchMedia('(pointer: coarse)')"), 'coarse-touch devices start at a conservative quality tier');
assert.ok(html.includes('warmup: coarseTouch ? 1.5 : 4'), 'mobile governor reacts quickly after play begins');
assert.ok(html.includes('downAfter: coarseTouch ? 2 : 3'), 'mobile downshift needs two sustained low-FPS windows');
assert.ok(html.includes('upAfter: 10'), 'quality promotion waits for sustained headroom');
for (const size of ['1024 : t === 2 ? 768', 't === 1 ? 512 : 256', '420, 747', '540, 960', '720, 1280'])
  assert.ok(html.includes(size), 'quality tier contains ' + size);
assert.ok(html.includes('DROP_POOL') && html.includes('SPARK_POOL'), 'particle and droplet buffers are reused');
assert.ok(html.includes('govTier <= 0 ? 6 : govTier === 1 ? 4 : 3'), 'shadow refresh rate falls at lower tiers');
assert.ok(html.includes('renderer.shadowMap.autoUpdate = t >= 3'), 'shadows stay enabled');
console.log('performance tests passed');
