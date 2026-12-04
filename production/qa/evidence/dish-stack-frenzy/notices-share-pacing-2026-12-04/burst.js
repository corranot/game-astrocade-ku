const { open } = require('/home/user/game-astrocade-ku/tools/gates/common');
const D = '/tmp/claude-0/-home-user/601bc184-c640-5ac6-a98a-d7716b66cf7c/scratchpad/burst/'; require('fs').mkdirSync(D, { recursive: true });
const sizes = (process.env.SIZES || '360x640,360x780').split(',').map((s) => s.split('x').map(Number));
(async () => {
  for (const [w, h] of sizes) for (const lang of (process.env.LANGS || 'en').split(',')) {
    const A = await open('prototypes/dish-stack-frenzy', { viewport: { width: w, height: h }, plan: { save: { v: 1, ftueDone: true, coins: 900, bestStack: 3, lang } } });
    await A.p.setViewportSize({ width: w, height: h });
    await A.p.waitForFunction(() => window.__game && window.__started, null, { timeout: 30000 }); await A.wait(2000);
    const check = () => A.p.evaluate(() => {
      const sel = ['.top', '.row4', '#labels > *', '#b-drop', '#b-shelf', '#b-tray', '#chip-n', '#chip-w', '#combo', '#banner', '#toast', '#b-sharechip', '#slam', '#gspot .gs-t', '#hand', '#ftue-card', '#wrap .modal', '#modal .modal'];
      const els = []; for (const s of sel) for (const e of document.querySelectorAll(s)) { if (e.hidden || e.closest('[hidden]')) continue; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (!r.width || cs.visibility === 'hidden' || +cs.opacity < 0.05) continue; els.push({ s: s + (e.id ? '#' + e.id : ''), r }); }
      const out = []; for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i].r, b = els[j].r; const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ox > 2 && oy > 2) out.push(els[i].s + ' X ' + els[j].s + ` (${ox | 0}x${oy | 0})`); }
      return out; });
    const res = [];
    // burst like a big shelve: combo + toasts + share chip, then the clear banner
    await A.p.evaluate(() => { const G = window.__game; G.combo({ label: 'megaStack', m: 3, points: 1200, coins: 60, bonusTrip: true }, false); G.toast(G.T ? 'x' : 'New best stack!', 'cool'); G.toast('Daily bounty done! +50', 'cool'); G.toast('Golden dish 2.5x!', 'gold'); });
    for (let k = 0; k < 6; k++) { await A.wait(300); res.push(...(await check())); if (k === 1) await A.p.screenshot({ path: D + `burst-${w}x${h}-${lang}-a.jpg` }); }
    await A.p.evaluate(() => { const G = window.__game; G.banner('Load 3 cleared!', '+40 coins', 3, 2); G.toast('Rush wave! +2 trips', 'warm'); });
    for (let k = 0; k < 8; k++) { await A.wait(300); res.push(...(await check())); if (k === 1) await A.p.screenshot({ path: D + `burst-${w}x${h}-${lang}-b.jpg` }); }
    console.log(`${w}x${h} ${lang}:`, [...new Set(res)].join(' | ') || 'no overlap', A.errs.length ? 'ERR ' + A.errs[0] : '');
    await A.close();
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
