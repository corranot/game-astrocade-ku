#!/usr/bin/env node
// Mow Mow Meadow: the no-clip sweep for Nilo's acting. Plays every act and idle move on the seated rig and, on every
// frame, measures the gap between each mitten and the head (hat included). Fails when a hand enters the head.
// usage: node tools/mow-pose-test.js [gameDir] [outFile.json]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2] || 'prototypes/mow-mow-meadow'), outFile = process.argv[3];
const SAVE = { v: 1, coins: 500, up: { deck: 1, engine: 1, baler: 1 }, cur: 2, gardens: [{ stars: 3, best: 100, rib: [] }, { stars: 3, best: 100, rib: [] }], ftue: 7, ftueDone: true };
const srv = http.createServer((req, res) => { const f = path.join(dir, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); res.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), fails = [];
  const p = await b.newPage({ viewport: { width: 200, height: 420 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => { console.log('[pageerror]', e.message); fails.push('page error: ' + e.message); });
  await p.addInitScript((s) => { window.__seedSave = s; }, SAVE); await p.goto(`http://localhost:${srv.address().port}/index.html?local&keep&tier=0`);
  await p.waitForFunction(() => window.__game && window.__game.S.frames > 12 && window.__game.S.loaded && window.__game.buzzy.chibi, null, { timeout: 240000 });
  const rep = await p.evaluate(async () => {
    const G = window.__game, S = G.S, C = await import('./chibi.js'), c = G.buzzy.chibi, out = {}; S.manual = true; S.auto = { dx: 0, dz: 0 };
    let now = performance.now() + 1e6; const tick = () => { now += 1000 / 60; G.frame(now); };
    const sweep = (name, start, frames, each) => { for (let i = 0; i < 12; i++) tick(); S.idle = 0; S.wave = 0; start(); let min = 9; for (let f = 0; f < frames; f++) { if (each) each(f); tick(); min = Math.min(min, C.headClearance(c)); } out[name] = +(min * 100).toFixed(1); };
    for (const hat of [null, 'wizard', 'goldhat', 'bearhood']) { // the widest hats count too
      G.wear(hat); const h = hat || 'straw';
      sweep(`${h}: drive, steering hard`, () => {}, 60, (f) => { S.kart.turn = Math.sin(f / 8); });
      sweep(`${h}: cheer`, () => G.act('cheer', 1.5), 100); sweep(`${h}: fist pump`, () => G.act('fist', 1), 70); sweep(`${h}: hand to hat`, () => G.act('hold', 1), 70);
      sweep(`${h}: wipe brow`, () => G.act('wipe', 1.5), 100); sweep(`${h}: pat Buzzy`, () => G.act('pat', 1.5), 100); sweep(`${h}: wow`, () => G.act('wow', 1), 70); sweep(`${h}: wave`, () => { S.wave = 2; }, 130);
      sweep(`${h}: cheer while steering`, () => G.act('cheer', 1.5), 100, (f) => { S.kart.turn = Math.sin(f / 6); });
      sweep(`${h}: idle moves (look about, stretch, pat, sway) and doze`, () => {}, 400, () => { S.idle += 2 / 60; }); // idle time runs three times as fast
      sweep(`${h}: bump`, () => { G.act('bump', 0.4); G.act('hold', 0.9); }, 70);
    }
    return out;
  });
  const worst = Math.min(...Object.values(rep)); for (const [k, v] of Object.entries(rep)) { if (v < 0) fails.push(`${k}: a hand is ${-v} cm inside the head`); }
  console.log(JSON.stringify(rep, null, 1)); console.log(`smallest hand-to-head gap ${worst} cm over ${Object.keys(rep).length} sweeps`);
  if (outFile) fs.writeFileSync(outFile, JSON.stringify({ gapsCm: rep, smallestCm: worst, fails }, null, 1));
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'poses ok'); await b.close(); srv.close(); process.exit(fails.length ? 1 : 0);
});
