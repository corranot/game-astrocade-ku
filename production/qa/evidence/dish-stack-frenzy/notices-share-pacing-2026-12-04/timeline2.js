// Honest bot from an empty save: human pace (0.55 s per tap, 0.9 s per shelf), logs every hook event in 30 s windows.
const { open } = require('/home/user/game-astrocade-ku/tools/gates/common');
const DUR = +(process.env.DUR || 180);
(async () => {
  const A = await open('prototypes/dish-stack-frenzy', {});
  await A.p.waitForFunction(() => window.__game && window.__started, null, { timeout: 30000 });
  await A.p.evaluate(() => { const G = window.__game, t0 = performance.now(); window.__ev = [];
    const L = (k, m) => window.__ev.push([((performance.now() - t0) / 1000).toFixed(1), k, String(m || '').slice(0, 60)]);
    for (const [fn, k, f] of [['toast', 'toast', (a) => a[0]], ['banner', 'banner', (a) => a[0]], ['combo', 'combo', (a) => a[0].label + ' x' + a[0].m + ' n' + a[0].n], ['slam', 'slam', (a) => a[0]], ['setFtue', 'ftue', (a) => a[0]], ['endFtue', 'ftueEnd', () => ''], ['openModal', 'modal', (a) => a[0]], ['onFeverStart', 'fever', () => ''], ['afterEnd', 'end', (a) => a[0]], ['newShift', 'newLoad', () => G.shiftNo + 1], ['queueBeat', 'beat', (a) => a[0].kind], ['pickLoadGoal', 'goal', () => ''], ['switchKitchen', 'kitchen', (a) => a[0]]])
      { const o = G[fn].bind(G); G[fn] = (...a) => { try { L(k, f(a)); } catch (e) {} return o(...a); }; }
    L('start', 'coins ' + G.s.coins); setInterval(() => { if (G.lgoal && G.lgoal.done && !G.lgoal.logged) { G.lgoal.logged = 1; L('goalDone', G.lgoal.kind); } }, 200); });
  const g = (f, a) => A.p.evaluate(f, a);
  const t0 = Date.now(); let taps = 0, shelves = 0, firstTap = null;
  while ((Date.now() - t0) / 1000 < DUR) {
    const st = await g(() => { const G = window.__game, sh = G.shift; if (G.modal) return { modal: G.modal }; if (G.wrapOpen) return { wrap: 1 };
      if (!sh || sh.phase !== 'play') return { busy: 1 };
      const cnt = {}; sh.slots.forEach((d, i) => { if (d && (i < 12 || sh.trayOpen)) (cnt[d.type] = cnt[d.type] || []).push(i); });
      const ty = sh.stackType || Object.keys(cnt).sort((a, b) => cnt[b].length - cnt[a].length)[0];
      const room = sh.fever.on ? 9 : G.mods.safeHeight; const h = sh.stack.length;
      const next = (cnt[ty] || [])[0]; const upper = sh.slots.findIndex((d, i) => d && i >= 12);
      const want = next !== undefined && h < room ? next : (h ? 'shelf' : (upper >= 0 && !sh.trayOpen ? upper : 'shelf'));
      if (typeof want === 'number') { const v = G.views[want]; if (!v) return { busy: 1 }; const p = G.project(v.x, v.y + 0.08, v.z); return { tap: [p.x, p.y] }; }
      const b = document.querySelector('#b-shelf').getBoundingClientRect(); return { shelf: [b.left + b.width / 2, b.top + b.height / 2], h }; });
    if (st.modal) { const buy = await g(() => { for (const q of ['[data-a="k-buy"]', '[data-a="k-go"]', '[data-a="up"]']) { const b = [...document.querySelectorAll('#modal ' + q)].find((e) => !e.classList.contains('off') && !e.disabled); if (b && !window.__bought?.[q + b.dataset.v]) { (window.__bought = window.__bought || {})[q + b.dataset.v] = 1; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; } } return null; });
      if (buy) { await A.tap(buy[0], buy[1]); await A.wait(900); }
      const c = await g(() => { const b = document.querySelector('#modal [data-a="close"]'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (c) await A.tap(c[0], c[1]); await A.wait(700); continue; }
    if (st.wrap) { const c = await g(() => { const b = document.querySelector('#w-next'); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await A.wait(1500); await A.tap(c[0], c[1]); await A.wait(800); continue; }
    if (st.busy) { await A.wait(250); continue; }
    if (st.tap) { await A.tap(st.tap[0], st.tap[1]); taps++; if (!firstTap) firstTap = (Date.now() - t0) / 1000; await A.wait(550); }
    else if (st.shelf && st.h) { await A.tap(st.shelf[0], st.shelf[1]); shelves++; await A.wait(900); }
    else await A.wait(300);
  }
  const ev = await g(() => window.__ev);
  const win = {}; for (const [t, k, m] of ev) { const w = Math.floor(t / 30) * 30; (win[w] = win[w] || []).push(`${t} ${k}${m ? ':' + m : ''}`); }
  for (const w of Object.keys(win).sort((a, b) => a - b)) console.log(`[${w}-${+w + 30}s]\n  ` + win[w].join('\n  '));
  console.log('taps', taps, 'shelves', shelves, 'firstTap', firstTap, 'errs', A.errs.length);
  await A.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
