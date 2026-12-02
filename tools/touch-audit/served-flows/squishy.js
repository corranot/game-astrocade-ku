// DIY Squishy Studio: title -> lost lift on the toy -> shape, paint, sticker, squeeze to the sale, next toy, pause
const stage = (A) => A.ev(() => (window.__ftue && window.__ftue.ev || []).map((e) => Array.isArray(e) ? e.slice(0, 3).join(':') : JSON.stringify(e).slice(0, 40)).slice(-12));
const vis = (A, s) => A.ev((s) => { const e = document.querySelector(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.2 ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; }, s);
module.exports = async (A) => {
  await A.wait(7000); await A.shot('1-title');
  await A.tap(180, 560); await A.wait(2500); await A.shot('2-play');
  A.log('coins0', await A.ev(() => document.getElementById('coins').textContent));
  A.log('stuckToy', await A.stuck(180, 420, 9001)); await A.wait(300);
  let n = 0, shots = 0, stuck = 0, placed = 0, seen = {};
  const cur = () => A.ev(() => { const e = (window.__ftue && window.__ftue.ev || []).filter((x) => Array.isArray(x) ? x[1] === 'stage' : x.k === 'stage'); const l = e[e.length - 1]; return l ? (Array.isArray(l) ? l[2] : l.v) : null; });
  const card0 = () => A.ev(() => { const b = [...document.querySelectorAll('#cards button')].filter((b) => b.getBoundingClientRect().width && !b.disabled)[0]; if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  for (let i = 0; i < 80; i++) {
    const stg = await cur(); if (!seen[stg]) { seen[stg] = 1; await A.shot('3-stage-' + (++shots) + '-' + stg); }
    if (stg === 'shape' || stg === 'paint') { const c = await card0(); if (c) await A.tap(c[0], c[1]); await A.wait(1000); continue; }
    if (stg === 'stick') {
      if (placed < 2) { const c = await card0(); if (c) { await A.tap(c[0], c[1]); await A.wait(500); } await A.tap(170 + placed * 25, 410); await A.wait(700); placed++; if (placed === 2) await A.shot('4-sticker-placed'); continue; }
      const d = await vis(A, '#toolDone'); if (d) { await A.tap(d.x, d.y); await A.wait(1000); } else await A.wait(500); continue;
    }
    if (stg === 'squeeze') { await A.hold(180, 420, 200); await A.wait(220); n++; if (n === 6) await A.shot('5-squeeze'); const up = await vis(A, '#bUp'); if (up && n > 3) { await A.shot('6-sale-up'); await A.tap(up.x, up.y); await A.wait(1500); } continue; }
    if (n > 0 && stg !== 'squeeze') break;
    await A.wait(600);
  }
  A.log('stickersPlaced', placed);
  A.log('presses', n); A.log('stages', await stage(A)); A.log('coins1', await A.ev(() => document.getElementById('coins').textContent));
  await A.wait(1500); await A.shot('7-next-toy');
  const pause = await vis(A, '#bPause'); if (pause) { await A.tap(pause.x, pause.y); await A.wait(700); await A.shot('8-pause'); const res = await vis(A, '#bResume'); if (res) { await A.tap(res.x, res.y); await A.wait(500); } }
  await A.stuck(180, 420, 9002); for (let i = 0; i < 4; i++) { const c = await A.ev(() => [...document.querySelectorAll('#cards button')].filter((b) => b.getBoundingClientRect().width).length); if (c) { const b = await A.box('#cards button'); await A.tap(b.x, b.y); await A.wait(900); } else { await A.hold(180, 420, 220); await A.wait(300); } }
  await A.shot('9-end'); A.log('stagesEnd', await stage(A));
};
