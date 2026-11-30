const { open } = require('../../2026-11-28T2040-leevai-study/raw/play-lib.js');
(async () => { const s = await open('01M8CY3HSH091BT9PSB2QNXY8Y', 'shots'); const L = (...a) => console.log(s.t().toFixed(1), ...a);
  const sc = s.box.w / await s.frame.evaluate(() => innerWidth); const ftap = (x, y) => s.page.touchscreen.tap(s.box.x + x * sc, s.box.y + y * sc); L('scale', sc); L('frame found', s.frameFoundAt, JSON.stringify(s.box)); await s.shot('00-first');
  const vis = (q) => s.frame.evaluate((q) => { const b = document.querySelector(q); return !!(b && b.offsetParent !== null && getComputedStyle(b).display !== 'none'); }, q).catch(() => false);
  const txt = () => s.frame.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.children.length === 0 && e.innerText && e.innerText.trim()).map(e => e.innerText.trim()).slice(0, 60).join(' | ').slice(0, 500)).catch(e => 'ERR');
  for (let i = 0; i < 60 && !(await vis('.title-screen')); i++) { await s.page.waitForTimeout(250); if (i == 6) await s.page.touchscreen.tap(180, 530); }
  L('title visible', await txt()); await s.shot('01-title');
  const html = await s.frame.evaluate(() => document.querySelector('.title-screen').outerHTML.slice(0, 600)); L(html);
  const r = await s.frame.evaluate(() => { const els = [...document.querySelectorAll('.title-screen *')].filter(e => /play/i.test(e.className + e.textContent) && e.children.length < 3); const e = els[els.length - 1]; const b = e.getBoundingClientRect(); return { c: e.className, x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height }; }); L('play btn', JSON.stringify(r));
  await ftap(r.x, r.y); await s.page.waitForTimeout(700); if (await vis('.title-screen')) { L('tap 1 ignored (host cover?)'); await s.frame.click('.ts-play', { timeout: 3000 }).catch(e => L('click fail', e.message.slice(0, 80))); } const tPlay = s.t();
  for (let i = 0; i < 400; i++) { await s.page.waitForTimeout(100); if (await vis('.loading-screen')) { if (i % 10 == 0) L('loading', await txt()); if (i == 5) await s.shot('02-loading'); } if (await s.frame.evaluate(() => !!window.__wp).catch(() => false) && !(await vis('.loading-screen'))) break; }
  L('game started, since play', (s.t() - tPlay).toFixed(1)); await s.shot('03-flyin');
  for (let i = 0; i < 100 && !(await vis('.tutorial')); i++) await s.page.waitForTimeout(100);
  L('tutorial shown, since play', (s.t() - tPlay).toFixed(1)); await s.shot('04-tut1');
  for (let k = 0; k < 4; k++) { const b = await s.frame.evaluate(() => { const e = document.querySelector('.tut-next'); if (!e) return {x:0,y:0}; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); await ftap(b.x, b.y); await s.page.waitForTimeout(350); if (k == 2) await s.shot('05-tut4'); }
  L('tutorial closed', await txt()); await s.page.waitForTimeout(800); await s.shot('06-collect-start');
  L('fps probe', await s.frame.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t < 2000 ? requestAnimationFrame(f) : r(n / 2); }; f(); })));
  const W = () => s.frame.evaluate(() => { const w = window.__wp; return { stage: w.progress.stage, col: w.progress.collected, tot: w.progress.totals, cash: w.eco.cash, vis: (w.visitors.list || w.visitors.people || []).length }; }).catch(e => e.message.slice(0, 80));
  L(JSON.stringify(await W()));
  // walk forward and tap action for a few seconds to see pickups
  await s.page.keyboard.down('KeyW'); for (let i = 0; i < 6; i++) { await s.page.waitForTimeout(700); await s.page.keyboard.press('Space'); } await s.page.keyboard.up('KeyW'); L(JSON.stringify(await W())); await s.shot('07-collect-walk');
  const stages = ['collect', 'drain', 'wash', 'repair', 'paint', 'water', 'open'];
  for (const st of stages) { const cur = (await W()).stage; if (cur !== st) { L('stage mismatch', cur, st); }
    if (st === 'wash') { await s.frame.evaluate(() => { const w = window.__wp; w.player.x = 0; }).catch(() => { }); const [x, y] = [s.box.x + s.box.w * 0.5, s.box.y + s.box.h * 0.6]; await s.page.mouse.move(x, y); await s.page.mouse.down(); for (let j = 0; j < 30; j++) { await s.page.mouse.move(x + Math.sin(j / 3) * 120, y + Math.cos(j / 4) * 60); await s.page.waitForTimeout(100); } await s.shot('09-wash-spraying'); await s.page.mouse.up(); }
    await s.frame.evaluate(() => window.__wp.completeStage()); await s.page.waitForTimeout(600); await s.shot('1' + stages.indexOf(st) + '-after-' + st + '-0.6s'); await s.page.waitForTimeout(3500); L('after', st, JSON.stringify(await W()), await txt()); await s.shot('1' + stages.indexOf(st) + '-after-' + st + '-4s'); }
  await s.page.waitForTimeout(4000); await s.shot('20-reveal'); L(await txt());
  const go = await s.frame.evaluate(() => { const e = document.querySelector('.rv-go'); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); if (go) await ftap(go.x, go.y);
  for (let i = 1; i <= 4; i++) { await s.page.waitForTimeout(15000); L('done+' + i * 15, JSON.stringify(await W()), await txt()); await s.shot('2' + i + '-open-' + i * 15 + 's'); }
  console.log(s.logs.slice(0, 15).join('\n')); await s.close(); })().catch(e => { console.log('FAIL', e.message); process.exit(1); });
