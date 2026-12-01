// PROTOTYPE - NOT FOR PRODUCTION
// M3 check on the phone shape (360 x 780): the "+1 My Town" flight, the playful miss line, the town button spotlight,
// My Town (arrivals, a building rising, a tapped friend, night, 60 friends), the picture of the day and its rare friend,
// 2x crops of every control, and frame times at 4x CPU in the town and on a picture. Usage: node m3-shots.js <folder>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const out = process.argv[2] || 'evidence'; fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); } });
});
let failed = 0;
const ok = (c, w) => { console.log((c ? '  ok  ' : '  FAIL ') + w); if (!c) failed++; };
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}/index.html?local`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base); await page.waitForFunction(() => window.__game && window.__game.S && window.__frames > 3);
  const rect = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left, y: r.top, k: r.width / 720 }; });
  const to = (p) => [rect.x + p[0] * rect.k, rect.y + p[1] * rect.k];
  const tapAt = async (p) => { const a = to(p); await page.mouse.click(a[0], a[1]); await page.waitForTimeout(60); };
  const tapB = (b) => tapAt([b.x + b.s / 2, b.y + b.s / 2]);
  const drag = async (pts) => { const a = to(pts[0]); await page.mouse.move(a[0], a[1]); await page.mouse.down(); for (const p of pts.slice(1)) { const b = to(p); await page.mouse.move(b[0], b[1], { steps: 2 }); } await page.mouse.up(); await page.waitForTimeout(120); };
  const wobble = (pts) => pts.map((p, i) => [p[0] + Math.sin(i * 1.3) * 10, p[1] + Math.cos(i * 0.9) * 10]);
  const target = () => page.evaluate(() => window.__game.target.filter((_, i) => i % 3 === 0).concat([window.__game.target[window.__game.target.length - 1]]));
  const shot = (name, clip) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 85, ...(clip ? { clip: { x: rect.x + clip[0] * rect.k, y: rect.y + clip[1] * rect.k, width: clip[2] * rect.k, height: clip[3] * rect.k } } : {}) });
  const G = (f, a) => page.evaluate(f, a);
  const view = () => G(() => window.__game.view);
  const solve = async () => { const parts = await G(() => (window.__game.S.lv.parts || [0]).length); for (let k = 0; k < parts; k++) { await drag(wobble(await target())); await page.waitForTimeout(250); } };
  const waitWon = (s) => page.waitForFunction((s) => window.__game.view === 'play' && window.__game.S.won >= s, s, { timeout: 9000 });
  const waitView = (v, ms = 12000) => page.waitForFunction((v) => window.__game.view === v, v, { timeout: ms });
  // waits for picture i, opening any surprise box on the way
  const reach = async (i) => { for (let k = 0; k < 60; k++) { const st = await G(() => [window.__game.view, window.__game.S.i]); if (st[0] === 'play' && st[1] === i) return; if (st[0] === 'box') await tapAt([360, 640]); await page.waitForTimeout(300); } throw new Error('never reached picture ' + (i + 1)); };
  const tapTB = async (k) => tapB(await G((k) => window.__game.town.TB[k], k)), WALLB = await G(() => window.__game.WALLB), SKIPB = await G(() => window.__game.SKIPB);

  // 1. picture 1: the new friend's "+1 My Town" flies to the button that appears
  await solve(); await waitWon(1.7); await shot('m3-01-plus1-flying');
  await waitWon(2.3); await shot('m3-02-town-button');
  ok(await G(() => window.__game.save.level === 1), 'picture 1 counts');
  await reach(1);
  await shot('m3-crop-plus1', [0, 40, 400, 260]);
  // 2. a playful miss line on picture 2 (a line in the wrong place)
  await G(() => { window.__game.cfg.assistAfterEasy = 99; });
  await drag([[120, 420], [200, 430], [260, 470], [300, 520]]);
  await page.waitForFunction(() => window.__game.S.gag, null, { timeout: 3000 }).catch(() => {}); await page.waitForTimeout(300); await shot('m3-03-miss-line'); await shot('m3-crop-miss-line', [40, 180, 640, 200]);
  ok(await G(() => window.__game.S.gag && window.__game.T('miss_' + window.__game.S.gag.kind) !== 'miss_' + window.__game.S.gag.kind), 'the miss line has its own words');
  await page.waitForTimeout(1500); await solve(); await reach(2);
  // 3. picture 3: the town button spotlight (first time only), then the town
  await page.waitForTimeout(700);
  ok(await G(() => document.getElementById('game') && window.__game.S.i === 2), 'on picture 3');
  await shot('m3-04-town-spotlight');
  await tapB(WALLB); await waitView('town', 3000).catch(() => {});
  ok(await view() === 'town', 'the town button opens My Town');
  await page.waitForTimeout(900); await shot('m3-05-town-arrivals');
  await page.waitForTimeout(1500); await shot('m3-06-town-two-friends');
  await tapAt([await G(() => window.__game.town.state().items.find((it) => it.n === 0).x - window.__game.town.state().cam), 900]);
  await page.waitForTimeout(250); await shot('m3-07-town-tap-patch');
  ok(await G(() => window.__game.town.state().tapped >= 0), 'a tapped friend reacts');
  await tapTB('back'); await page.waitForTimeout(200);
  ok(await view() === 'play' && await G(() => window.__game.S.i === 2), 'Play goes back to the picture');
  ok(await G(() => window.__game.save.ftue.town === true), 'the town step is saved');
  // 4. finish chapter 1: the wall, then the Pet Clinic rises with five friends
  for (let i = 2; i < 5; i++) { await solve(); if (i < 4) await reach(i + 1); }
  await (async () => { for (let k = 0; k < 60 && await view() !== 'wall'; k++) { if (await view() === 'box') await tapAt([360, 640]); await page.waitForTimeout(300); } })(); const nx = await G(() => { const c = window.__game.cardAt(window.__game.CHAPTER); return [c.x + window.__game.CARD.w / 2, c.y + window.__game.CARD.h / 2]; });
  await tapAt(nx); await page.waitForTimeout(300); await tapAt(nx); await waitView('town', 4000).catch(() => {});
  ok(await view() === 'town', 'chapter 1 ends in My Town');
  await page.waitForTimeout(950); await shot('m3-08-clinic-rising');
  await page.waitForTimeout(2600); await shot('m3-09-town-chapter1');
  ok(await G(() => window.__game.tw().blds === 1), 'the Pet Clinic is saved as built');
  await tapTB('back'); await page.waitForFunction(() => window.__game.view === 'play' && window.__game.S.i === 5, null, { timeout: 4000 }).catch(() => {});
  ok(await G(() => window.__game.S.i === 5), 'Play goes on to chapter 2');
  // 5. chapter 2, then the picture of the day opens
  for (let i = 5; i < 10; i++) { await solve(); if (i < 9) await reach(i + 1); }
  await (async () => { for (let k = 0; k < 60 && await view() !== 'wall'; k++) { if (await view() === 'box') await tapAt([360, 640]); await page.waitForTimeout(300); } })(); await tapAt(nx); await page.waitForTimeout(300); await tapAt(nx); await waitView('town', 4000).catch(() => {});
  await page.waitForTimeout(4200); await shot('m3-10-town-chapter2-daily');
  ok(await G(() => window.__game.dailyState() === 'open'), 'the picture of the day opens after chapter 2');
  await tapTB('daily'); await page.waitForTimeout(800);
  ok(await G(() => !!window.__game.S.dailyPic), 'the daily button plays the picture of the day');
  await shot('m3-11-daily-picture');
  await solve(); await waitWon(0.45).catch(() => {}); await shot('m3-12-daily-reveal');
  await waitWon(1.6).catch(() => {}); await shot('m3-13-daily-rare-friend');
  ok(await G(() => window.__game.S.newFriend === true), 'the rare friend is new');
  await waitView('town', 12000).catch(() => {});
  if (await view() === 'box') { await page.waitForTimeout(3500); await waitView('town', 6000).catch(() => {}); }
  await page.waitForTimeout(1700); await shot('m3-14-town-rare-arrives');
  ok(await G(() => window.__game.tw().rares.length === 1 && window.__game.dailyState() === 'done'), 'the rare friend is saved and today is done');
  ok(await G(() => window.__game.save.level === 10), 'the daily picture does not move the chapter progress');
  // 6. crops of every town control (2x)
  await shot('m3-crop-town-top', [0, 40, 720, 240]); await shot('m3-crop-town-bottom', [24, 1072, 672, 184]);
  // the town button spotlight, as a new player sees it on picture 3 (the sticker step already done)
  await G(() => { const g = window.__game; g.save.ftue = { jar: true }; g.newLevel(2); });
  await page.waitForTimeout(900); await shot('m3-04b-town-spotlight');
  ok(await G(() => window.__game.save.ftue.town !== true), 'the town step waits for a tap');
  await shot('m3-crop-town-button', [0, 40, 400, 260]);
  await tapB(WALLB); await page.waitForTimeout(300); ok(await view() === 'town' && await G(() => window.__game.save.ftue.town === true), 'tapping the lit button opens the town and ends the step');
  await tapTB('back'); await page.waitForTimeout(200);
  // 7. sixty friends, at noon and at night, scrolled through; frame times at 4x CPU
  const cdp = await ctx.newCDPSession(page);
  const big = async (hour) => G((hour) => {
    const g = window.__game, kinds = ['patch', 'zip', 'splash', 'snooze', 'dash', 'mouse', 'teddy', 'robot', 'musicbox', 'train'];
    const drawn = Array(10).fill(true), L = g.town.layout(drawn, 2, [true, true], [0, 1, 2, 3, 4, 5, 6]);
    const items = L.items.slice(); let x = L.width - 120;
    for (let c = 2; c < 12; c++) { items.push({ type: 'bld', c, x: x + 160, built: true }); x += 320; for (let j = 0; j < 5; j++) { items.push({ type: 'res', kind: kinds[(c * 5 + j) % 10], n: (c * 5 + j) % 10, rare: -1, x: x + 75 }); x += 150; } }
    g.townTest({ items, width: x + 120, fresh: items.map(() => false), raise: -1, daily: 'done', wallOpen: true, hour });
    return items.filter((it) => it.type === 'res').length;
  }, hour);
  const n = await big(12); ok(n >= 60, `town with ${n} friends`);
  await page.waitForTimeout(400); await shot('m3-15-town-60-noon');
  const fly = async () => G(() => new Promise((res) => { const s = window.__game.town.state(), ts = []; let last = performance.now(), k = 0; s.cam = 0;
    const step = (now) => { ts.push(now - last); last = now; s.cam = Math.min(s.width - 720, s.cam + 40); if (++k < 150) requestAnimationFrame(step); else res(ts.slice(10)); }; requestAnimationFrame(step); }));
  const p95 = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * 0.95)];
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const townMs = p95(await fly());
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await big(21); await page.waitForTimeout(400); await G(() => { window.__game.town.state().cam = 1200; }); await page.waitForTimeout(200); await shot('m3-16-town-60-night');
  await G(() => window.__game.newLevel(0)); await page.waitForTimeout(500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const playMs = p95(await G(() => new Promise((res) => { const ts = []; let last = performance.now(), k = 0; const step = (now) => { ts.push(now - last); last = now; if (++k < 150) requestAnimationFrame(step); else res(ts.slice(10)); }; requestAnimationFrame(step); })));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  console.log(`  p95 frame ms at 4x CPU: town with ${n} friends scrolling ${townMs.toFixed(1)}, picture 1 waiting ${playMs.toFixed(1)}`);
  for (const l of ['id', 'ar']) { await G((l) => window.__game.setLang(l), l); await big(12); await page.waitForTimeout(400); await shot('m3-17-town-' + l); }
  await G(() => window.__game.setLang('en'));
  ok(townMs <= playMs * 1.5 + 1, 'the full town is not slower than a picture (same machine)');
  ok(!errors.length, 'no page errors ' + errors.join(' | '));
  await browser.close(); server.close();
  console.log(failed ? `${failed} FAILED` : 'all passed'); process.exit(failed ? 1 : 0);
})();
