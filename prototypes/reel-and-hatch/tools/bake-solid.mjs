// Bakes the collision grids (js/21_solid.js) into js/21b_solidbake.js so boot skips the triangle walk.
// The world is built from a fixed seed, so the grids are the same every boot. Run after any change to world
// geometry: `node tools/bake-solid.mjs`; `--check` exits 1 when the bake is stale (run by tests/solid_bake.test.mjs).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import os from 'node:os';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const check = process.argv.includes('--check');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rh-bake-'));
fs.writeFileSync(path.join(tmp, 'entry.js'), `window.__solidFresh=true;import ${JSON.stringify(path.join(ROOT, 'src/game.entry.js'))};window.__bake=async()=>(await import(${JSON.stringify(path.join(ROOT, 'js/21_solid.js'))})).solidBake();`);
execFileSync(path.join(ROOT, 'node_modules/.bin/esbuild'), [path.join(tmp, 'entry.js'), '--bundle', '--format=iife', '--outfile=' + path.join(tmp, 'game.js'), '--log-level=error']);
for (const f of ['index.html', 'game_config.json', 'asset_map.json']) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
const LIB = '<script>window.__solidFresh=true;const none=async()=>({});window.lib={showGameParameters(){},log(){},getUserGameState:none,deleteUserGameState:none,saveUserGameState:none,addPlayerScoreToLeaderboard:none,getTopNEntriesFromLeaderboard:async()=>[],share:none,shouldUseTouchControls:()=>true,getAsset:()=>null,haptics:{supported:false,play(){},start(){},stop(){}}};</script>';
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; const f = path.join(tmp, u);
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } let body = fs.readFileSync(f); if (u === '/index.html') body = Buffer.from(String(body).replace(/<head>/i, (m) => m + LIB));
  r.writeHead(200, { 'content-type': /\.m?js$/.test(f) ? 'text/javascript' : 'text/html' }); r.end(body); });
await new Promise((r) => srv.listen(0, r));
const { chromium } = require('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: 360, height: 780 } })).newPage(); p.on('console', m => process.env.DBG && console.log('page:', m.text().slice(0,300))); p.on('pageerror', e => console.log('pageerror:', String(e).slice(0,300)));
await p.goto(`http://127.0.0.1:${srv.address().port}/`);
await p.waitForFunction(() => (window.__loadLog || []).some((m) => m[0] === 'ready'), null, { timeout: 60000 });
const bake = await p.evaluate(() => window.__bake());
await b.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
// gzip + base64 keeps the file ~12 KB (the game decodes it with DecompressionStream before the collision build)
const gz = (await import('node:zlib')).gzipSync(Buffer.from(JSON.stringify(bake)), { level: 9 }).toString('base64');
const out = '/* Baked collision grids (gzip, base64): written by tools/bake-solid.mjs from the seeded world build; do not edit. */\nconst SOLID_BAKE_GZ="' + gz + '";export{SOLID_BAKE_GZ};\n';
const file = path.join(ROOT, 'js/21b_solidbake.js');
if (check) { const same = fs.readFileSync(file, 'utf8') === out; console.log(same ? 'solid bake: up to date' : 'solid bake: STALE, run node tools/bake-solid.mjs'); process.exit(same ? 0 : 1); }
fs.writeFileSync(file, out); console.log('solid bake written:', out.length, 'bytes, tris', bake.tris);
