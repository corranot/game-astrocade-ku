// PROTOTYPE - NOT FOR PRODUCTION
// Text-fit check in all 8 languages at 360x780: every goal pill fits one line (font >= 10 units), every decor card
// label fits its card, the hint and FTUE text sit at >= 13 px. Saves a 2x crop of the top HUD and the decor grid per
// language. Usage: node prototypes/sunset-carnival/tests/lang-fit.js <out dir>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..'), out = process.argv[2] || '/tmp/lang-fit'; fs.mkdirSync(out, { recursive: true });
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`http://localhost:${srv.address().port}/?local`); await p.waitForFunction(() => window.__game && window.__game.readDone, null, { timeout: 60000 });
  let fails = 0;
  for (const lang of ['en', 'id', 'ar', 'es', 'fr', 'vi', 'hi', 'bn']) {
    const r = await p.evaluate(async (l) => {
      const I = await import('./i18n.js'); const G = window.__game; I.setLang(l); G._langApply();
      const bad = [], P = { n: 10, t: 10, p: 100 };
      for (const k of ['g_clear', 'g_wash', 'g_repair', 'g_paint', 'g_power', 'g_testride', 'g_open', 'g_tycoon']) {
        G.hud.setGoal(I.t(k, P), k.match(/clear|wash|repair|paint/) ? 0.5 : -1); await new Promise((f) => requestAnimationFrame(f));
        const sp = G.hud.el.gt, fs = parseFloat(getComputedStyle(sp).fontSize), pill = G.hud.el.goal.getBoundingClientRect();
        if (sp.scrollWidth > sp.clientWidth + 0.5 || fs < 10 || Math.abs(pill.height - 40) > 0.6) bad.push(`${k} "${sp.textContent}" ${fs}px h${pill.height}`);
      }
      G.hud.setGoal(I.t('g_wash', P), 0.5);
      if (G.mode !== 'decor') G.enterDecor(); await new Promise((f) => setTimeout(f, 100));
      for (const c of G.hud.el.dbar.children) { const lb = c.querySelector('.lbl'), cr = c.getBoundingClientRect(); if (lb.scrollWidth > lb.clientWidth + 0.5 || c.scrollHeight > c.clientHeight + 0.5 || cr.right > innerWidth - 11 || cr.left < 11) bad.push('decor ' + lb.textContent); }
      const hs = parseFloat(getComputedStyle(document.querySelector('#h-hintp')).fontSize), fts = parseFloat(getComputedStyle(document.querySelector('#h-ftx') || document.body).fontSize);
      if (hs < 13 || fts < 13) bad.push(`text ${hs}/${fts}px`);
      const d = G.hud.el.dbar.getBoundingClientRect();
      return { bad, dbar: [d.top, d.bottom] };
    }, lang);
    await p.screenshot({ path: path.join(out, `${lang}-top.png`), clip: { x: 0, y: 0, width: 360, height: 112 } });
    await p.screenshot({ path: path.join(out, `${lang}-decor.png`), clip: { x: 0, y: r.dbar[0] - 8, width: 360, height: r.dbar[1] - r.dbar[0] + 16 } });
    await p.evaluate(() => window.__game.exitDecor());
    console.log(r.bad.length ? '  FAIL' : '  ok  ', lang, r.bad.join(' | '));
    fails += r.bad.length;
  }
  if (errs.length) { console.log('page errors:', errs.join('\n')); fails++; }
  console.log(fails ? `lang fit: ${fails} failed` : 'lang fit: all ok');
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})();
