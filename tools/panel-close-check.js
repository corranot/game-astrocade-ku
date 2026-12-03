#!/usr/bin/env node
// Tap-outside-closes gate (Larisha, 3 Dec 2026; CLAUDE.md "Tap outside closes a panel"). With any panel, sheet or
// modal open, a tap outside it closes it, and that tap reaches nothing under it (no game canvas press, no button).
// No game code is touched. With REAL CDP touch at 360x780, on the title screen and again in play (plan start flow):
//  for each visible HUD button (max 14): tap it; a panel = a newly visible element covering >= 10% of the screen
//  (its content box: the smallest new one under 90% of the screen). Then tap the free spot farthest from the
//  panel that is not a button (a full-screen page with no outside is N/A). PASS per panel when it is gone within
//  0.9 s and the tap's pointerdown landed on no canvas and fired no other button's click (a later click on the
//  canvas after the panel closed on the press is a WARN 'ghost click'). A panel left open
//  reloads the game before the next button.
// A first-play tutorial layer (ftue|tutor|coach|spotlight|onboard) that a first tap starts is not a panel: it is
// learn-by-doing and judged by tools/ftue-check.js, so it is left out here (a game root holding the canvas that only
// carries an ftue state class, like Kitty's #app.ftue-on, is not such a layer).
// Canvas-drawn panels are invisible to this gate: NOT ASSESSED for those (list them in the plan's notes).
// Usage: node tools/panel-close-check.js <gameDir>   plan: "skipButtons": ["regex", ...] buttons never pressed;
//   "panels": [{"name": "...", "open": "<js expression>", "selector": "#optional"}] panels a game event opens (no HUD
//   button), judged in play; "selector" names the panel element when it is a small popup under the 10% size rule
const path = require('path'), fs = require('fs');
const { open, startFlow, outDir } = require('./gates/common'); const { VIS } = require('./gates/dom');
const SKIP = /share|delete|reset|quit|leave|exit|buy|purchase|sell|start|play|retry|restart|next|continue|skip|jump|boost|grab|cast|drop|shelf|pounce|swipe|meow|go$|bump|lang|en$|sound|mute|music/i;

const BUTTONS = new Function('skip', `const V = ${VIS}; const re = new RegExp(skip, 'i');
  return [...document.querySelectorAll('button,[role=button],.kit-btn,.btn')].filter(V).map((e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);
    const label = ((e.id || '') + ' ' + (e.innerText || e.getAttribute('aria-label') || '')).trim().replace(/\\s+/g, ' ').slice(0, 30);
    return { label, x, y, hit: !!(h && (h === e || e.contains(h))) }; }).filter((b) => b.hit && !re.test(b.label));`);
const BIG = new Function(`const V = ${VIS}; const A = innerWidth * innerHeight; let i = 0; const out = [];
  for (const e of document.body.querySelectorAll('*')) { if (e.tagName === 'CANVAS' || e.tagName === 'SCRIPT') continue; const tl = e.closest('[id*=ftue],[class*=ftue],[id*=tutor],[class*=tutor],[id*=coach],[class*=coach],[id*=spotlight],[class*=spotlight],[id*=onboard],[class*=onboard]'); if (tl && !tl.querySelector('canvas')) continue; const r = e.getBoundingClientRect(); const a = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    if (a >= 0.1 * A && V(e)) { if (!e.dataset.gk) e.dataset.gk = 'g' + Math.random().toString(36).slice(2, 8); out.push({ k: e.dataset.gk, a: a / A, r: [r.left, r.top, r.right, r.bottom] }); } } return out;`);
const SEL = new Function('sel', `const V = ${VIS}; const e = document.querySelector(sel); if (!e || !V(e)) return [];
  if (!e.dataset.gk) e.dataset.gk = 'g' + Math.random().toString(36).slice(2, 8); const r = e.getBoundingClientRect();
  return [{ k: e.dataset.gk, a: r.width * r.height / (innerWidth * innerHeight), r: [r.left, r.top, r.right, r.bottom] }];`);
const OUTSIDE = new Function('box', `const [l, t, r, b] = box; let best = null;
  for (let y = 12; y < innerHeight - 8; y += 16) for (let x = 12; x < innerWidth - 8; x += 16) { if (x >= l - 6 && x <= r + 6 && y >= t - 6 && y <= b + 6) continue;
    const h = document.elementFromPoint(x, y); if (h && h.closest && h.closest('button,[role=button],a,input,select,.kit-btn,.btn')) continue;
    const d = Math.min(Math.abs(x - Math.min(Math.max(x, l), r)) + Math.abs(y - Math.min(Math.max(y, t), b))); if (!best || d > best.d) best = { x, y, d, on: h ? h.tagName + (h.id ? '#' + h.id : '') : null }; }
  return best;`);
const GONE = new Function('k', `const V = ${VIS}; const e = document.querySelector('[data-gk="' + k + '"]'); return !V(e);`);

async function run(dir) {
  let A = await open(dir); const name = A.name, out = outDir('panel', name), rep = { game: name, gate: 'panel-tap-outside', panels: [] };
  const skip = (A.plan.skipButtons || []).concat([SKIP.source]).join('|');
  try {
    for (const phase of ['title', 'play']) {
      if (phase === 'play') await startFlow(A);
      const list = (await A.ev(BUTTONS, skip)).slice(0, 14);
      // plan "panels" (play phase): panels a game event opens, not a HUD button (an unlock card, a daily gift):
      // the plan's script opens it the way the game does, then the outside tap is the same real touch as below
      const opens = list.map((b) => ({ label: b.label, open: () => A.tap(b.x, b.y) }));
      if (phase === 'play') for (const p of A.plan.panels || []) opens.push({ label: 'plan: ' + p.name, sel: p.selector, open: () => A.ev(new Function(`return (${p.open})`)) });
      for (const b of opens) {
        const base = new Set((await A.ev(BIG)).map((x) => x.k));
        await b.open(); await A.wait(900);
        // a plan panel may name its element ("selector"): a small popup card under the 10% size rule is still a panel
        const now = b.sel ? await A.ev(SEL, b.sel) : (await A.ev(BIG)).filter((x) => !base.has(x.k)); if (!now.length) { if (/^plan: /.test(b.label)) rep.panels.push({ phase, button: b.label, verdict: 'FAIL', why: 'plan panel did not open' }); continue; }
        const card = now.filter((x) => x.a < 0.9).sort((a, c) => a.a - c.a)[0] || now.sort((a, c) => c.a - a.a)[0];
        const pt = await A.ev(OUTSIDE, card.r), row = { phase, button: b.label, panelArea: +card.a.toFixed(2) };
        if (!pt || pt.d < 8) { row.verdict = 'N/A'; row.why = 'full-screen page, no outside to tap'; }
        else {
          await A.ev(() => { window.__gates.hits.length = 0; window.__gates.clicks.length = 0; });
          await A.tap(pt.x, pt.y); await A.wait(900);
          const gone = await A.ev(GONE, card.k), hits = await A.ev(() => window.__gates.hits.slice()), clicks = await A.ev(() => window.__gates.clicks.slice());
          const canvas = hits.some((h) => h.tag === 'CANVAS'), btn = clicks.filter((c) => c && !/^(DIV|BODY|HTML|SPAN|CANVAS|P|I|B|svg)$/.test(c)), ghost = clicks.includes('CANVAS') && !canvas;
          row.outsideTap = [pt.x, pt.y]; row.landedOn = hits.map((h) => h.tag + (h.id ? '#' + h.id : '')).join(',');
          row.closed = gone; row.reachedGame = canvas; row.otherClicks = btn; if (ghost) row.warn = 'ghost click: the panel closed on the press and the click landed on the game canvas (harmless only if the game ignores canvas clicks)';
          row.verdict = gone && !canvas && !btn.length ? 'PASS' : 'FAIL';
          row.why = [!gone && 'stays open', canvas && 'tap reaches the game canvas under the panel', btn.length && 'tap fires ' + btn.join(',')].filter(Boolean).join('; ');
          if (row.verdict === 'FAIL' || rep.panels.filter((x) => x.verdict === 'FAIL').length < 3) await A.shot(path.join(out, `panel-${phase}-${rep.panels.length}.jpg`));
        }
        rep.panels.push(row);
        if (!(await A.ev(GONE, card.k))) { await A.close(); A = await open(dir); if (phase === 'play') await startFlow(A); }
      }
    }
    const f = rep.panels.filter((x) => x.verdict === 'FAIL'), p = rep.panels.filter((x) => x.verdict === 'PASS');
    rep.verdict = f.length ? 'FAIL' : p.length ? 'PASS' : 'NOT ASSESSED'; if (!rep.panels.length) rep.why = 'no DOM panel opened from any HUD button (canvas panels are not seen)';
  } catch (e) { rep.verdict = 'NOT ASSESSED'; rep.why = 'harness: ' + String(e.message).slice(0, 200); }
  finally { rep.errors = [...new Set(A.errs.concat(await A.ev(() => window.__errs).catch(() => [])))].slice(0, 5); await A.close(); }
  return rep;
}
module.exports = { run };
if (require.main === module) run(process.argv[2]).then((r) => { console.log(JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(outDir('panel', r.game), 'panel.json'), JSON.stringify(r, null, 1)); });
