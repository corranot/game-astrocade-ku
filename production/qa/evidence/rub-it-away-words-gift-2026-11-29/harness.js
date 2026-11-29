// QA harness for the "a word on every control + play-time gift + seven-day strip" update of Rub It Away.
// Serves a game folder (the repo's or a pulled draft), stubs lib, plays the real flow, checks layout inside every control, screenshots.
// Usage: node harness.js <game dir> <out dir> <width> <height> [locale]   (env QUICK=1: language pass only: menu, HUD, map, world-end card)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.argv[2], OUT = process.argv[3], VW = +process.argv[4], VH = +process.argv[5], LOC = process.argv[6] || 'en-US', TAG = `${VW}x${VH}` + (LOC === 'en-US' ? '' : '-' + LOC.slice(0, 2));
const PAD = 16; // canvas px = 8 CSS px at a 360 px wide phone: the least room between a control's edge and its picture or word
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const assetMap = fs.readFileSync(path.join(ROOT, 'asset_map.json'), 'utf8');
const report = []; const note = (k, ok, d = '') => { report.push({ k, ok, d }); console.log((ok ? 'PASS ' : 'FAIL ') + k + ' ' + d); };
(async () => {
  await new Promise((r) => srv.listen(0, r)); const port = srv.address().port;
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, locale: LOC });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.addInitScript((am) => {
    // sound tap: whatever reaches the speakers also feeds an analyser, so the test can tell silence from sound
    const oc = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...r) { if (d === this.context.destination) { const c = this.context; if (!c.__tap) { c.__tap = c.createAnalyser(); c.__tap.fftSize = 2048; (window.__taps = window.__taps || []).push(c.__tap); } oc.call(this, c.__tap); } return oc.call(this, d, ...r); };
    window.__level = async () => { let pk = 0; for (let i = 0; i < 20; i++) { for (const a of window.__taps || []) { const b = new Float32Array(a.fftSize); a.getFloatTimeDomainData(b); let q = 0; for (const v of b) q += v * v; pk = Math.max(pk, Math.sqrt(q / b.length)); } await new Promise((r) => setTimeout(r, 50)); } return pk; };
    const A = JSON.parse(am); window.__RUB_DEV = 1; window.__shares = []; window.__logs = []; let st = null;
    window.lib = { getAsset: (id) => A[id] || null, log: (m) => window.__logs.push(String(m)), haptics: () => {},
      getUserGameState: async () => ({ state: st }), saveUserGameState: async (s) => { st = s; window.__saved = s; return { success: true }; },
      share: async (o) => { window.__shares.push(o); return { success: true }; }, showGameParameters: () => {} };
    window.addEventListener('load', () => setTimeout(() => window.run('play'), 50));
  }, assetMap);
  const t0 = Date.now();
  await p.goto(`http://127.0.0.1:${port}/index.html`);
  await p.waitForFunction(() => window.__rub && window.__rub().scr === 'menu', null, { timeout: 30000 });
  note('load-to-menu', true, `${Date.now() - t0} ms (local, unthrottled)`);
  const st = () => p.evaluate(() => window.__rub());
  const go = (fnName) => p.evaluate(async (n) => { const ui = await import('./modules/ui.js'); const g = window.__rubGoFn; const h = ui.hits.find((h) => h.fn === g[n]); return h ? { x: h.x + h.w / 2, y: h.y + h.h / 2, w: h.w, h: h.h } : null; }, fnName);
  const toClient = (pt) => p.evaluate((pt) => { const r = document.getElementById('c').getBoundingClientRect(); return { x: r.left + pt.x * r.width / 720, y: r.top + pt.y * r.height / 1280 }; }, pt);
  const click = async (pt) => { const c = await toClient(pt); await p.mouse.click(c.x, c.y); };
  const tapFn = async (n) => { const h = await go(n); if (!h) return false; await p.waitForTimeout(400); await click(h); await p.waitForTimeout(700); return true; };
  const shot = async (name) => { await p.screenshot({ path: path.join(OUT, `${name}-${TAG}.jpg`), type: 'jpeg', quality: 88 }); };
  // 2x crop of one canvas rectangle (canvas px), for looking closely at a control
  const crop = async (name, x, y, w, h) => { const a = await toClient({ x, y }), c = await toClient({ x: x + w, y: y + h }); await p.screenshot({ path: path.join(OUT, `${name}-${TAG}.jpg`), type: 'jpeg', quality: 90, clip: { x: Math.max(0, a.x), y: Math.max(0, a.y), width: c.x - a.x, height: c.y - a.y } }); };
  const hitsNow = () => p.evaluate(async () => { const ui = await import('./modules/ui.js'); const g = window.__rubGoFn; const names = Object.keys(g); return ui.hits.map((h) => ({ x: h.x, y: h.y, w: h.w, h: h.h, n: names.find((k) => g[k] === h.fn) || 'anon' })); });
  const cross = (a, c) => a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h;
  const overlaps = (hs) => { const o = []; for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) if (cross(hs[i], hs[j])) o.push(`${hs[i].n}x${hs[j].n}`); return o; };
  // LAYOUT INSIDE CONTROLS: every picture and word of every cell and pill keeps PAD from the control's edge, words and pictures do not cross, a badge stays inside its cell and off the word; cells do not cross each other; the row's cells share one top and one height
  const layout = async (screen, min = 1) => {
    const bx = await p.evaluate(async () => (await import('./modules/ui.js')).boxes.map((q) => ({ ...q })));
    const bad = [];
    for (const q of bx) {
      for (const i of q.inner) {
        const pad = i.kind === 'badge' ? 8 : PAD, m = Math.min(i.x - q.x, i.y - q.y, q.x + q.w - i.x - i.w, q.y + q.h - i.y - i.h);
        if (m < pad - 0.5) bad.push(`${q.id}:${i.kind} pad ${m.toFixed(1)}`);
        if (i.kind === 'word' && i.h < 20) bad.push(`${q.id}:word ${i.h}px`);
      }
      for (let a = 0; a < q.inner.length; a++) for (let c = a + 1; c < q.inner.length; c++) if (cross(q.inner[a], q.inner[c])) bad.push(`${q.id}:${q.inner[a].kind}x${q.inner[c].kind}`);
      if (q.x < 24 - 0.5 || q.x + q.w > 696.5) bad.push(`${q.id}:margin`);
    }
    for (let a = 0; a < bx.length; a++) for (let c = a + 1; c < bx.length; c++) { if (cross(bx[a], bx[c])) bad.push(`${bx[a].id}x${bx[c].id}`); if (Math.abs(bx[a].y - bx[c].y) < 60 && (bx[a].y !== bx[c].y || bx[a].h !== bx[c].h)) bad.push(`${bx[a].id}/${bx[c].id}:row`); }
    note(`layout-${screen}`, bx.length >= min && bad.length === 0, `${bx.length} controls` + (bad.length ? ' ' + bad.join(', ') : ', least word ' + Math.min(...bx.flatMap((q) => q.inner.filter((i) => i.kind === 'word').map((i) => i.h))) + ' px'));
    const hs = await hitsNow(); note(`hits-${screen}`, overlaps(hs).length === 0, overlaps(hs).join(','));
  };
  // RESULT CARD ROWS: title, stars, poster, the optional extra row and the buttons are stacked with one equal gap of at least 24 canvas px (12 px at 360 wide),
  // keep that gap to the card's edge, the title's ink fits its row, and nothing but the buttons touches the tutorial spotlight's soft edge
  const cardRows = async (screen, want) => {
    const rs = await p.evaluate(async () => (await import('./modules/ui.js')).rows.map((q) => ({ ...q })));
    const card = rs.find((r) => r.id === 'card'), glow = rs.find((r) => r.id === 'glow'), st = rs.filter((r) => r.id !== 'card' && r.id !== 'glow').sort((a, c) => a.y - c.y), bad = [];
    if (!card || st.length < 4) bad.push('rows missing');
    else {
      const gaps = [st[0].y - card.y]; for (let i = 1; i < st.length; i++) gaps.push(st[i].y - st[i - 1].y - st[i - 1].h);
      if (gaps.some((v) => Math.abs(v - 24) > 1)) bad.push('gaps ' + gaps.map((v) => v.toFixed(0)).join('/'));
      const last = st[st.length - 1]; if (card.y + card.h - last.y - last.h < 24) bad.push('bottom gap');
      for (const r of st) { if (r.x < card.x + 24 || r.x + r.w > card.x + card.w - 24) bad.push(r.id + ':side'); if (r.ink > r.h) bad.push(r.id + ':ink ' + r.ink); if (glow && r.id !== 'buttons' && cross(r, glow)) bad.push(r.id + 'xglow'); }
      for (const w of want) if (!rs.some((r) => r.id === w)) bad.push('no ' + w);
    }
    note(`card-rows-${screen}`, bad.length === 0, bad.length ? bad.join(', ') : st.map((r) => r.id).join(' > ') + (glow ? ' +glow' : ''));
  };
  const rub = async () => {
    for (let k = 0; k < 40; k++) {
      const s = await p.evaluate(() => { const l = window.__lv; return l && l.target ? { fixed: l.fixed, c: l.target.center(l.t), w: l.target.w, h: l.target.h } : null; });
      if (!s) return false; if (s.fixed) return true;
      const r = Math.min(s.w, s.h) * 0.3; const a0 = await toClient(s.c); await p.mouse.move(a0.x, a0.y); await p.mouse.down();
      for (let a = 0; a < 24; a++) { const q = await toClient({ x: s.c.x + Math.cos(a) * r, y: s.c.y + Math.sin(a * 1.3) * r }); await p.mouse.move(q.x, q.y, { steps: 2 }); }
      await p.mouse.up();
    }
    return false;
  };
  const nextLv = async () => { const n0 = (await st()).n; for (let i = 0; i < 8; i++) { await tapFn('next'); await p.waitForTimeout(500); const s1 = await st(); if (s1.n !== n0 || s1.scr !== 'play') return true; } return false; };
  const waitResult = () => p.waitForFunction(() => window.__rub().result, null, { timeout: 15000 }).then(() => true, () => false);
  const solve = async () => (await rub()) && (await waitResult());
  let s;

  if (process.env.QUICK) {
    await shot('q1-menu'); await layout('menu-first', 1);
    // first play: level 1 with the tour, its card carries the day strip under the spotlight
    await click({ x: 360, y: 640 }); await p.waitForTimeout(1500); note('L1-solve', await solve()); await p.waitForTimeout(2600);
    await shot('q0-L1-result-tour'); await cardRows('L1-tour-day', ['extra', 'glow']);
    await p.evaluate(() => { const S = window.__rubS; S.ftue = true; for (let i = 0; i < 5; i++) S.stars[i] = 3; S.reached = 6; window.__rubGo(3); }); await p.waitForTimeout(1600);
    await shot('q2-hud-L3'); await layout('hud', 5);
    await p.evaluate(() => { window.__rubS.rec.day = '2000-01-01'; window.__rubGo(6); }); await p.waitForTimeout(1500); note('L6-solve', await solve()); await p.waitForTimeout(3200);
    await shot('q3-world-end-day-strip'); await layout('world-end', 2); await cardRows('world-end-day', ['extra']);
    await nextLv(); await p.waitForTimeout(900); note('L7-solve', await solve()); await p.waitForTimeout(1800);
    await shot('q3b-result-gift-bar'); await cardRows('gift-bar', ['extra']);
    await tapFn('map'); await p.waitForTimeout(900); await shot('q4-map'); await layout('map', 3);
    await tapFn('settings'); await p.waitForTimeout(900); await shot('q5-settings'); await layout('settings', 1);
    await tapFn('back'); await tapFn('menu'); await p.waitForTimeout(900); await shot('q6-menu-returning'); await layout('menu-returning', 4);
  } else {
  await shot('01-menu-first'); await layout('menu-first', 1);
  const bg = await p.evaluate(() => document.body.style.background); note('page-behind-canvas-follows-screen', /gradient/.test(bg), bg.slice(0, 80));
  // first touch is a tap anywhere: level 1 with the tour
  await click({ x: 360, y: 640 }); await p.waitForTimeout(1500);
  s = await st(); note('ftue-level1-opens', s.scr === 'play' && s.n === 1, JSON.stringify({ scr: s.scr, n: s.n }));
  note('ftue-active', await p.evaluate(() => !!(window.__lv && window.__lv.ftue)));
  // sound while nothing is being rubbed: the background music (and scene ambience) is playing after the first tap
  await p.waitForTimeout(2500); { const v = await p.evaluate(() => window.__level()); note('music-audible-after-first-tap', v > 0.005, 'rms ' + v.toFixed(4)); }
  await shot('02-ftue-spotlight'); note('ftue-skip-button', !!(await go('skipFtue'))); await layout('hud-L1', 5);
  note('L1-rub-fix', await rub()); note('L1-result', await waitResult()); await p.waitForTimeout(1800); await shot('03-L1-result-day1');
  s = await p.evaluate(() => ({ dg: window.__lv.dayGift, days: window.__rubS.days, hints: window.__rubS.hints }));
  note('day-strip-day1-on-first-solve', !!s.dg && s.dg.day === 1 && s.days === 1 && s.hints === 4, JSON.stringify(s));
  await crop('03b-crop-day-strip', 40, 700, 640, 560); await layout('result-L1', 2); await cardRows('L1-tour-day', ['extra', 'glow']);
  await nextLv(); await p.waitForTimeout(900); await solve(); await p.waitForTimeout(1600); await shot('04-L2-result-gift-bar');
  s = await p.evaluate(() => ({ dg: !!window.__lv.dayGift, q: window.__rubQ() })); note('second-solve-shows-gift-bar-not-strip', !s.dg && s.q.giftT > 0, JSON.stringify(s));
  await crop('04b-crop-gift-bar', 40, 700, 640, 560); await cardRows('gift-bar', ['extra']);
  await nextLv(); await p.waitForTimeout(1200); s = await st(); note('open-L3', s.n === 3);
  await shot('05-hud-L3'); await layout('hud-L3', 6);
  await crop('05b-crop-top-row', 0, 0, 720, 150); await crop('05c-crop-bottom-row', 0, 1130, 720, 150);
  // the gift box fills with play time: at 59 s it is not due, past 60 s the next solve hands it over
  await p.evaluate(() => window.__rubGift(30)); await p.waitForTimeout(300); await crop('06-crop-gift-half', 0, 1130, 720, 150);
  await p.evaluate(() => window.__rubGift(61)); await p.waitForTimeout(300); await crop('06b-crop-gift-full', 0, 1130, 720, 150);
  // a full box opens from its own cell; the next one then needs 90 s
  const hc0 = await p.evaluate(() => window.__rubS.hints); await tapFn('giftCell'); await p.waitForTimeout(250); await crop('06c-crop-gift-opened-from-cell', 0, 1040, 720, 240);
  s = await p.evaluate(() => ({ h: window.__rubS.hints, q: window.__rubQ() })); note('full-gift-opens-from-its-cell', s.h === hc0 + 2 && s.q.giftsGiven === 1 && s.q.giftT < 3, JSON.stringify(s));
  await p.evaluate(() => window.__rubGift(91)); await p.waitForTimeout(200);
  note('L3-solve', await solve()); await p.waitForTimeout(1600);
  s = await p.evaluate(() => ({ gift: !!window.__lv.gift, q: window.__rubQ() })); note('second-gift-handed-on-solve-after-90s', s.gift && s.q.giftsGiven === 2 && s.q.giftT < 5, JSON.stringify(s));
  await shot('07-gift-box'); await layout('result-gift', 2); await cardRows('gift-box', []);
  // the box on the card is left unopened: NEXT still pays it
  const h0 = await p.evaluate(() => window.__rubS.hints);
  await nextLv(); await p.waitForTimeout(900); { const h1 = await p.evaluate(() => window.__rubS.hints); note('unopened-gift-paid-on-next', h1 === h0 + 2, `${h0} -> ${h1}`); } if (!(await solve())) note('L4-solve', false);
  for (let n = 5; n <= 6; n++) { await nextLv(); await p.waitForTimeout(900); s = await st(); if (s.n !== n) { note(`open-L${n}`, false, JSON.stringify(s)); break; } if (!(await solve())) note(`L${n}-solve`, false); }
  await p.waitForTimeout(3000); await shot('09-world-end-card');
  let hs = await hitsNow(); const nx = hs.find((h) => h.n === 'next'), sh = hs.find((h) => h.n === 'share');
  note('worldend-next+share', !!(nx && sh) && Math.abs(nx.y - sh.y) < 1 && nx.h === sh.h && Math.round(Math.min(nx.x, sh.x)) === 64 && Math.round(Math.max(nx.x + nx.w, sh.x + sh.w)) === 656, JSON.stringify({ nx, sh }));
  await crop('09b-crop-next-share', 40, 700, 640, 560); await layout('world-end', 2); await cardRows('world-end', ['extra']);
  await tapFn('share'); await p.waitForTimeout(500);
  let shares = await p.evaluate(() => window.__shares); note('share-no-image', shares.length === 1 && !('image' in shares[0]), JSON.stringify(shares));
  await tapFn('map'); await p.waitForTimeout(900); s = await st(); note('map-opens', s.scr === 'map'); await shot('10-map'); await layout('map', 3);
  await crop('10b-crop-map-bottom', 0, 1000, 720, 280);
  await tapFn('settings'); await p.waitForTimeout(900); s = await st(); note('settings-opens', s.scr === 'settings'); await shot('11-settings'); await layout('settings', 1);
  await tapFn('back'); await p.waitForTimeout(700); await tapFn('menu'); await p.waitForTimeout(900); await shot('12-menu-returning'); await layout('menu-returning', 4);
  await crop('12b-crop-menu-top', 0, 0, 720, 150); await crop('12c-crop-menu-bottom', 0, 1130, 720, 150);
  const d = await tapFn('daily'); s = await st(); note('daily-opens', d && s.scr === 'play');
  note('daily-solve', await solve()); await p.waitForTimeout(1600); await shot('13-daily-result'); await layout('daily-result', 2); await cardRows('daily', []);
  // a new day: the strip moves to day 2 and pays its hints; a skipped day changes nothing
  await p.evaluate(() => { window.__rubS.rec.day = '2000-01-01'; }); await tapFn('next'); await p.waitForTimeout(1200); await solve(); await p.waitForTimeout(2200);
  s = await p.evaluate(() => ({ dg: window.__lv.dayGift, days: window.__rubS.days })); note('day-strip-day2-after-a-gap', !!s.dg && s.dg.day === 2 && s.dg.n === 2 && s.days === 2, JSON.stringify(s));
  await shot('14-day2-strip'); await crop('14b-crop-day2-strip', 40, 700, 640, 560); await cardRows('day2', ['extra']);
  // hints past the old cap of 9 still count up and fit the badge
  await p.evaluate(() => { window.__rubS.hints = 87; }); await nextLv(); await p.waitForTimeout(1200); await crop('15-crop-hint-badge-87', 0, 1130, 720, 150);
  // finale and end screen
  await p.evaluate(() => { const S = window.__rubS; for (let i = 0; i < 71; i++) S.stars[i] = Math.max(1, S.stars[i]); window.__rubGo(72); }); await p.waitForTimeout(1200);
  note('L72-solve', await solve()); await p.waitForTimeout(3000); await shot('16-L72-world-end'); await cardRows('L72-world-end', []);
  const saved = await p.evaluate(() => window.__saved); note('save-keeps-old-fields-and-days', saved && saved.v === 2 && Array.isArray(saved.stars) && saved.stars.length === 72 && saved.days === 2 && saved.hints >= 87, JSON.stringify({ v: saved && saved.v, days: saved && saved.days, hints: saved && saved.hints }));
  await nextLv(); await p.waitForTimeout(1500); s = await st(); note('end-screen', s.scr === 'end'); await shot('17-end'); hs = await hitsNow(); note('hits-end', overlaps(hs).length === 0, overlaps(hs).join(','));
  // feed handover: edit, then play again
  await p.evaluate(() => window.run('edit')); await p.waitForTimeout(1500);
  await p.evaluate(() => window.run('play')); const ho = await p.waitForFunction(() => window.__rub && ['menu', 'loading'].includes(window.__rub().scr), null, { timeout: 15000 }).then(() => true, () => false);
  await p.waitForTimeout(2000); s = await st(); note('feed-handover-edit-then-play', ho && s.scr === 'menu', s.scr); await shot('18-after-handover');
  await click({ x: 360, y: 640 }); await p.waitForTimeout(1200); s = await st(); note('handover-play-works', s.scr === 'play', `n=${s.n}`);
  await p.waitForTimeout(3000); { const v = await p.evaluate(() => window.__level()); note('music-audible-after-handover', v > 0.005, 'rms ' + v.toFixed(4)); }
  }
  note('no-console-errors', errs.length === 0, errs.slice(0, 5).join(' | '));
  fs.writeFileSync(path.join(OUT, `report-${TAG}.json`), JSON.stringify(report, null, 1));
  const fails = report.filter((r) => !r.ok).length; console.log(`${report.length - fails}/${report.length} checks pass (${TAG})`);
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('HARNESS', e); process.exit(1); });
