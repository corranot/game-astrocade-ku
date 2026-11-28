// One serial live round: press the game's play button, keep moving, log visible text + screenshot every 15 s.
const { open } = require('./play-lib.js'); const [id, out, playSel, secs] = process.argv.slice(2);
(async () => { const s = await open(id, out);
  await s.page.waitForTimeout(1500); await s.page.touchscreen.tap(180, 530); // host cover
  const txt = () => s.frame.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.children.length === 0 && e.innerText && e.innerText.trim()).map(e => e.innerText.trim()).slice(0, 80).join(' | ').slice(0, 900)).catch(e => 'ERR ' + e.message.slice(0, 80));
  for (let i = 0; i < 40; i++) { await s.page.waitForTimeout(1000); const ok = await s.frame.evaluate((q) => { const b = document.querySelector(q); return b && b.offsetParent && getComputedStyle(b).visibility !== 'hidden'; }, playSel).catch(() => false); if (ok) break; }
  console.log('play visible at', s.t()); await s.shot('r-title'); await s.frame.click(playSel, { timeout: 5000 }).catch(e => console.log('click fail', e.message.slice(0, 100)));
  const keys = ['KeyW', 'KeyD', 'KeyW', 'KeyA']; const t0 = Date.now(); let k = 0;
  while ((Date.now() - t0) / 1000 < +secs) { const key = keys[k % 4]; await s.page.keyboard.down(key); for (let j = 0; j < 5; j++) { await s.page.waitForTimeout(2500); await s.page.keyboard.press('Space'); } await s.page.keyboard.up(key); k++;
    console.log(Math.round((Date.now() - t0) / 1000) + 's', await txt()); await s.shot('r-' + String(k).padStart(2, '0')); }
  await s.close(); })();
