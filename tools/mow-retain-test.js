// Flow test for Mow Mow Meadow's gift box, little tasks, daily gift and the result card that leads on. It plays each
// one in a real browser and fails when coins, the save or the garden do not end where they should.
// Usage: node tools/mow-retain-test.js [outDir] [lang]   (with an output folder it saves 360x780 screens at 2x and the boxes of the new controls in crops-<lang>.json)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.env.GAME_DIR || path.join(__dirname, '../prototypes/mow-mow-meadow')), out = process.argv[2], lang = process.argv[3] || 'en'; if (out) fs.mkdirSync(out, { recursive: true });
const SAVE = { v: 1, coins: 96, up: { deck: 1, engine: 1, baler: 1 }, cur: 2, gardens: [{ stars: 3, best: 100, rib: ['flow'] }, { stars: 2, best: 98, rib: ['gentle'] }], friends: ['ladybird', 'snail', 'bee', 'frog'], toys: ['ball', 'kite', 'boat', 'duckie'], golden: ['ball'], gifts: ['flowercrown', 'beecap'], neighbours: ['hedgehog', 'rabbit'], ride: ['ladybird'], ftue: 7, ftueDone: true, box: 38, dg: { day: 2, ymd: 20260101 }, lang };
let fails = 0; const ok = (what, pass, got) => { console.log(pass ? 'ok  ' : 'FAIL', what, got === undefined ? '' : JSON.stringify(got)); if (!pass) fails++; };
const srv = http.createServer((req, res) => { const f = path.join(dir, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); res.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 360, height: 780 }, deviceScaleFactor: out ? 2 : 1 }); p.on('pageerror', (e) => { console.log('[pageerror]', e.message); fails++; });
  await p.addInitScript((s) => { window.__seedSave = s; }, SAVE);
  await p.goto(`http://localhost:${srv.address().port}/index.html?local&keep&tier=${out ? 1 : 0}`);
  await p.waitForFunction(() => window.__game && window.__game.S.frames > 3 && window.__game.S.loaded, null, { timeout: 240000 });
  const ev = (f, a) => p.evaluate(f, a), run = (secs) => ev((n) => { const G = window.__game; for (let i = 0; i < n; i++) { G.step(1 / 60); G.director.update(1 / 60); } }, Math.round(secs * 60));
  const rects = {}; // crops are cut from the full screens afterwards (tools/evidence-shrink.py or any image tool): { screen: { name: [x, y, w, h] in stage px } }
  const shot = async (name, sel, wait = 700) => { if (!out) return; await p.waitForTimeout(wait); if (sel) rects[`${name}-${lang}`] = await ev((sel) => { const rr = document.getElementById('app').getBoundingClientRect(), o = {}; for (const [k, q] of Object.entries(sel)) { const e = document.querySelector(q); if (e) { const r = e.getBoundingClientRect(); o[k] = [r.left - rr.left, r.top - rr.top, r.width, r.height].map(Math.round); } } return o; }, sel); await p.screenshot({ path: path.join(out, `${name}-${lang}.jpg`), quality: 86 }); };
  const st = () => ev(() => { const G = window.__game, S = G.S; return { coins: S.save.coins, box: S.save.box, boxes: S.save.boxes, tasks: S.save.tasks.map((t) => [t.k, t.n, t.of, t.coins]), taskN: S.save.taskN, dg: S.save.dg, cur: S.cur, paint: S.save.use.paint, card: G.ui.receiptOpen(), daily: G.ui.dailyOpen(), quest: !G.ui.E.quest.hidden, gift: !G.ui.E.gift.hidden, ready: G.ui.E.gift.classList.contains('dot'), shopDot: G.ui.E.shop.classList.contains('dot'), cap: G.ui.E.gift.querySelector('.cap').textContent }; });

  // 1. the HUD: two tasks of different kinds and the gift button with its label; no daily card before its moment has been taken away
  await ev(() => { const G = window.__game; G.S.dgShown = true; G.hudKit(); }); let a = await st();
  ok('two little tasks of different kinds show', a.quest && a.tasks.length === 2 && a.tasks[0][0] !== a.tasks[1][0], a.tasks); ok('the gift button shows with a label', a.gift && a.cap.length > 0, a.cap); ok('the Shop has a dot when an upgrade can be paid', a.shopDot);
  await shot('1-hud-tasks', { tasks: '.quest', gift: '.gift' }, 2200);
  // 2. a task: counting to the target pays its coins once and brings the next task
  await ev(() => { const G = window.__game, t = G.S.save.tasks[0]; G.task(t.k, t.of - 1); }); let b1 = await st(); ok('one short of the target pays nothing', b1.coins === a.coins && b1.taskN === 0, b1.tasks);
  await ev(() => { const G = window.__game; G.task(G.S.save.tasks[0].k, 1); }); await shot('2-task-done', { tasks: '.quest' }, 250); await run(2); await ev(() => window.__game.hudKit()); let b2 = await st();
  ok('reaching the target pays the task coins once', b2.coins === a.coins + a.tasks[0][3], [a.coins, b2.coins]); ok('a new task takes its place', b2.taskN === 1 && b2.tasks.length === 2 && b2.tasks[0][1] === 0 && b2.tasks[0][0] !== b2.tasks[1][0], b2.tasks);
  // 3. the gift box: fills with play time, opens on a tap with coins, starts again
  await ev(() => { const G = window.__game; G.S.save.dg.ymd = 99990101; G.S.save.box = 59.5; G.S.idle = 0; }); await run(1); await ev(() => window.__game.hudKit()); let c0 = await st(); ok('the box is ready after a minute of play', c0.ready && c0.box === 60, c0.box);
  await shot('3-gift-ready', { gift: '.gift', column: '.gift' }, 400);
  await ev(() => window.__game.ui.E.gift.click()); await run(0.6); await shot('4-box-opens', null, 150); await run(2.5); let c1 = await st();
  ok('opening pays the box coins and empties it', c1.coins > c0.coins && c1.box < 5 && c1.boxes === 1 && !c1.ready, [c0.coins, c1.coins, c1.box]);
  await ev(() => window.__game.ui.E.gift.click()); await run(1); ok('a box that is not full cannot be opened', (await st()).coins === c1.coins);
  // 4. the result card: Next garden counts down and drives on by itself while Buzzy stands still inside the garden
  await ev(() => { const G = window.__game, s = G.slot(); s.stars = 3; s.gateOpen = true; s.finale = true; G.slip(s); }); await shot('5-result-card', { card: '.rcpt', next: '.rcpt .nx', shop: '.rcpt .sb', bar: '.rcpt .upb' }, 1500);
  let d0 = await st(); ok('the result card is up with Next garden, Shop and the upgrade bar', d0.card && await ev(() => { const r = window.__game.ui.el.querySelector('.rcpt'); return !!(r.querySelector('.nx') && r.querySelector('.sb') && r.querySelector('.upb') && r.querySelector('.nx .cd')); }));
  await ev(() => { window.__game.S.next.t = 0; }); await run(3); ok('half way the card is still there and the garden is the same', (await st()).card && (await st()).cur === d0.cur); await run(3.5); await p.waitForTimeout(1500); await run(0.5); let d1 = await st();
  ok('after the countdown Buzzy is in the next garden', d1.cur === d0.cur + 1 && !d1.card, [d0.cur, d1.cur]); await p.waitForTimeout(900); await run(6); // the look over the new garden plays out
  // driving folds the card away and stays in the garden
  await ev(() => { const G = window.__game, s = G.slot(); s.stars = 1; s.gateOpen = true; s.finale = true; G.slip(s); G.S.next.t = 0; G.S.auto = { dx: 0.7, dz: 0 }; }); await run(3.2); let d2 = await st(); await ev(() => { window.__game.S.auto = null; }); await run(6);
  ok('driving folds the card away, no jump to the next garden', !d2.card && (await st()).cur === d1.cur, d2.cur);
  // tapping Next goes at once
  await ev(() => { const G = window.__game, s = G.slot(); G.slip(s); G.ui.el.querySelector('.rcpt .nx').click(); }); await p.waitForTimeout(1500); await run(0.5); ok('a tap on Next garden goes at once', (await st()).cur === d1.cur + 1);
  await p.waitForTimeout(900); await run(6);
  // 5. the daily gift: day 3 pays coins once; day 7 hands over the paint
  await ev(() => { const G = window.__game; G.ui.receipt(null); G.S.next = null; G.S.save.dg = { day: 2, ymd: 20260101 }; G.showDaily(); }); await shot('6-daily-gift', { card: '.rcpt' }, 900); let e0 = await st(); ok('the daily card shows', e0.daily);
  await ev(() => window.__game.ui.el.querySelector('.rcpt .nx').click()); await run(1); let e1 = await st(); ok('day 3 pays its coins and is marked', e1.coins > e0.coins && e1.dg.day === 3, [e0.coins, e1.coins, e1.dg]);
  await ev(() => { const G = window.__game; G.showDaily(); G.ui.E.gift.click(); }); await run(1); await p.waitForTimeout(1700); /* the opened card folds away 1.5 s after the tap */ ok('no second gift on the same day', (await st()).coins === e1.coins && !(await st()).daily);
  await p.waitForTimeout(1700); await ev(() => { const G = window.__game; G.ui.receipt(null); G.S.save.dg = { day: 6, ymd: 20260101 }; G.showDaily(); }); await shot('7-daily-day-7', { card: '.rcpt' }, 900);
  await ev(() => window.__game.ui.el.querySelector('.rcpt .nx').click()); await run(1.2); await shot('8-new-paint', null, 300); let e2 = await st(); ok('day 7 hands over the gold paint and puts it on', e2.paint === 'gold' && e2.dg.day === 7, e2.paint);
  // 6. the save keeps all of it
  const sv = await ev(() => { const G = window.__game; return G.L.cleanSave(G.cfg, JSON.parse(JSON.stringify(G.snapshot()))); }); ok('box, tasks and daily gift are in the save', sv.boxes === 1 && sv.tasks.length === 2 && sv.taskN >= 1 && sv.dg.day === 7 && sv.own.paint.includes('gold'), [sv.boxes, sv.taskN, sv.dg]);
  if (out) fs.writeFileSync(path.join(out, `crops-${lang}.json`), JSON.stringify(rects));
  console.log(fails ? `${fails} FAILED` : 'all passed'); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
