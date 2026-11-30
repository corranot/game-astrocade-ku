const { open } = require('../../2026-11-28T2040-leevai-study/raw/play-lib.js');
(async () => { const s = await open('01M8CY3HSH091BT9PSB2QNXY8Y', 'shots2'); const L = (...a) => console.log(s.t().toFixed(1), ...a);
  const vis = (q) => s.frame.evaluate((q) => { const b = document.querySelector(q); return !!(b && b.offsetParent !== null); }, q).catch(() => false);
  const txt = () => s.frame.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.children.length === 0 && e.innerText && e.innerText.trim()).map(e => e.innerText.trim()).slice(0, 60).join(' | ').slice(0, 300)).catch(e => 'ERR');
  for (let i = 0; i < 60 && !(await vis('.title-screen')); i++) await s.page.waitForTimeout(250);
  await s.page.touchscreen.tap(180, 498); await s.page.waitForTimeout(700); if (await vis('.title-screen')) await s.frame.click('.ts-play'); for (let i = 0; i < 500 && !(await vis('.tut-skip')); i++) await s.page.waitForTimeout(100); L('tut', await vis('.tut-skip'), await txt());
  await s.frame.evaluate(() => document.querySelector('.tut-skip').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await s.page.waitForTimeout(1500); await s.shot('a-start');
  const W = () => s.frame.evaluate(() => { const w = window.__wp; const v = w.visitors; return { stage: w.progress.stage, col: w.progress.collected, cash: Math.round(w.eco.cash), vkeys: Object.keys(v).filter(k => Array.isArray(v[k])).map(k => k + ':' + v[k].length).join(','), pl: Object.fromEntries(Object.entries(w.player).filter(([k, x]) => typeof x === 'number').map(([k, x]) => [k, +x.toFixed(2)])) }; }).catch(e => e.message.slice(0, 120));
  L(JSON.stringify(await W()));
  const cs = async (n) => { await s.frame.evaluate(() => window.__wp.completeStage()); await s.page.waitForTimeout(500); await s.shot(n + '-0.5s'); await s.page.waitForTimeout(3000); await s.shot(n + '-3.5s'); L(n, await txt()); };
  await cs('b-collect-done'); await cs('c-drain-done');
  // real spraying for 6 s: clean % rate
  const pct = () => s.frame.evaluate(() => (document.querySelector('.clean-bar') || document.body).innerText).catch(() => '?');
  await s.page.keyboard.down('Space'); const p0 = await pct(); for (let i = 0; i < 6; i++) { await s.page.keyboard.down(i % 2 ? 'KeyA' : 'KeyD'); await s.page.waitForTimeout(1000); await s.page.keyboard.up(i % 2 ? 'KeyA' : 'KeyD'); if (i == 2) await s.shot('d-wash-spray'); } await s.page.keyboard.up('Space'); L('wash pct 6 s:', p0.replace(/\n/g, ' '), '->', (await pct()).replace(/\n/g, ' '));
  await cs('e-wash-done'); await cs('f-repair-done'); await cs('g-paint-done'); await cs('h-water-done');
  await s.page.waitForTimeout(4000); await s.shot('h-water-filled');
  await s.frame.evaluate(() => window.__wp.cutRibbon()); await s.page.waitForTimeout(800); await s.shot('i-ribbon-0.8s'); await s.page.waitForTimeout(3500); await s.shot('i-ribbon-4s'); L(await txt()); await s.page.waitForTimeout(3000); await s.shot('j-reveal'); L(await txt(), JSON.stringify(await W()));
  if (await vis('.rv-go')) await s.frame.evaluate(() => document.querySelector('.rv-go').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  for (let i = 1; i <= 3; i++) { await s.page.waitForTimeout(15000); L('open+' + i * 15, JSON.stringify(await W()), await txt()); await s.shot('k-open-' + i * 15 + 's'); }
  await s.close(); })().catch(e => { console.log('FAIL', e.message); process.exit(1); });
