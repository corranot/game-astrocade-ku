#!/usr/bin/env node
// Ghost-touch gate (Larisha, 4 Dec 2026: "gak boleh ada ghost touch"; lesson 2026-12-04-dish-ghost-long-press).
// A button must do the same thing on a long press as on a short tap: no second fire when the lift comes late (the
// lost-lift shim clicks at 450 ms, then the real lift or click fires again) or when the button re-renders under the
// finger (a buy row). No game code is touched. Every listener the page adds is wrapped (init script) and an event
// "acts" when one of its listeners changes the DOM synchronously (nodes, text, or attributes other than class/style
// on the pressed button and its ancestors). With REAL CDP touch at 360x780, on the title screen and in play (plan
// start flow), for each visible button (max 12, plus up to 6 inside each panel a HUD button opens):
//   short tap (70 ms) -> acting events A; same button again on a fresh page if the tap moved or covered it ->
//   long press (1.2 s, then lift) -> acting events B. FAIL when B > A (fires more on a long press) or when a short
//   tap acts on 2+ of pointerup/click/touchend/mouseup (double fire on a tap). A canvas-only UI is NOT ASSESSED.
// Game-specific cases (two fingers, app pause mid-swipe) stay in each game's own tests/ghost-steps.js.
// Usage: node tools/ghost-check.js <gameDir>      node tools/ghost-check.js --self-test
// plan: "ghostSkip": ["regex", ...] buttons never pressed (on top of share/delete/reset/quit/exit).
const path = require('path'), fs = require('fs');
const { open, startFlow, outDir } = require('./gates/common'); const { VIS } = require('./gates/dom');
const SKIP = /share|delete|reset|quit|leave|exit|logout|sign/i;
const UP = ['pointerup', 'click', 'touchend', 'mouseup'];

// Wraps every listener so the DOM changes it makes synchronously are counted per event, per press.
const INIT = () => {
  const G = window.__gh = { presses: [], cur: null, on: false };
  const obs = new MutationObserver(() => {}); let started = false;
  const start = () => { if (started || !document.documentElement) return; started = true; obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true }); };
  const real = (recs, ev) => recs.filter((r) => { if (r.type !== 'attributes') return true; if (r.attributeName === 'class' || r.attributeName === 'style' || /^data-g/.test(r.attributeName)) { const t = ev && ev.target; return !(t && t.nodeType === 1 && (r.target === t || r.target.contains(t))); } return true; }).length;
  const wrapped = new WeakMap();
  const wrap = (l) => { if (!l || (typeof l !== 'function' && typeof l.handleEvent !== 'function')) return l; let w = wrapped.get(l); if (w) return w;
    w = function (ev) { start(); const pre = obs.takeRecords(); let r; try { r = typeof l === 'function' ? l.call(this, ev) : l.handleEvent(ev); } finally { const n = G.on && G.cur ? real(obs.takeRecords(), ev) : (obs.takeRecords(), 0); if (n && G.cur) { const k = G.cur.ev.get(ev); if (!k) G.cur.ev.set(ev, { type: ev.type, n }); else k.n += n; } void pre; } return r; };
    wrapped.set(l, w); return w; };
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (t, l, o) { return add.call(this, t, wrap(l), o); };
  EventTarget.prototype.removeEventListener = function (t, l, o) { return rem.call(this, t, (l && wrapped.get(l)) || l, o); };
  add.call(window, 'pointerdown', (e) => { if (G.on && e.isTrusted) { G.cur = { ev: new Map() }; G.presses.push(G.cur); } }, true);
  G.reset = () => { G.presses = []; G.cur = null; G.on = true; };
  G.read = () => G.presses.map((p) => [...p.ev.values()]);
};

const BUTTONS = new Function('skip', `const V = ${VIS}; const re = new RegExp(skip, 'i');
  return [...document.querySelectorAll('button,[role=button],.kit-btn,.btn')].filter(V).map((e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);
    const label = e.id ? '#' + e.id : (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\\s+/g, ' ').slice(0, 30);
    return { label, x: Math.round(x), y: Math.round(y), hit: !!(h && (h === e || e.contains(h))), disabled: !!e.disabled }; }).filter((b) => b.hit && !b.disabled && !re.test(b.label));`);
const AT = new Function('b', `const V = ${VIS}; const h = document.elementFromPoint(b.x, b.y); const e = h && h.closest && h.closest('button,[role=button],.kit-btn,.btn');
  if (!e || !V(e)) return false; const label = e.id ? '#' + e.id : (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\\s+/g, ' ').slice(0, 30); return label === b.label;`);

async function press(A, b, ms) {
  await A.ev(() => window.__gh.reset());
  await A.down(b.x, b.y); await A.wait(ms); await A.up(b.x, b.y); await A.wait(900);
  const ps = await A.ev(() => { window.__gh.on = false; return window.__gh.read(); });
  const evs = ps.flat(); return { acts: evs.length, upActs: evs.filter((e) => UP.includes(e.type)).length, types: evs.map((e) => e.type) };
}

async function run(dir, opts = {}) {
  const fresh = async (phase, path0) => { const A = await open(dir, { init: INIT, plan: opts.plan }); if (phase === 'play') await startFlow(A); for (const p of path0) { await A.tap(p.x, p.y); await A.wait(900); } return A; };
  let A = await fresh('title', []); const name = A.name, out = opts.noShots ? null : outDir('ghost', name), rep = { game: name, gate: 'ghost-touch', buttons: [] };
  const skip = (A.plan.ghostSkip || []).concat([SKIP.source]).join('|'); const seen = new Set();
  const test = async (phase, path0, b) => {
    const key = phase + '|' + path0.map((p) => p.label).join('>') + '|' + b.label; if (seen.has(key)) return null; seen.add(key);
    const s = await press(A, b, 70);
    if (!(await A.ev(AT, b))) { await A.close(); A = await fresh(phase, path0); if (!(await A.ev(AT, b))) return { phase, path: path0.map((p) => p.label), button: b.label, verdict: 'N/A', why: 'button not back on a fresh page' }; }
    const l = await press(A, b, 1200);
    const row = { phase, path: path0.map((p) => p.label), button: b.label, tap: s.types, long: l.types };
    const why = [l.acts > s.acts && `long press acts ${l.acts}x vs tap ${s.acts}x`, s.upActs > 1 && `tap acts on ${s.upActs} lift events`].filter(Boolean);
    row.verdict = why.length ? 'FAIL' : s.acts || l.acts ? 'PASS' : 'N/A'; if (why.length) row.why = why.join('; '); else if (row.verdict === 'N/A') row.why = 'no DOM change (canvas-only or inert)';
    if (!opts.noShots && row.verdict === 'FAIL' && rep.buttons.filter((x) => x.verdict === 'FAIL').length < 4) await A.shot(path.join(out, `ghost-${phase}-${rep.buttons.length}.jpg`));
    return row;
  };
  try {
    for (const phase of opts.phases || ['title', 'play']) {
      if (phase === 'play') { await A.close(); A = await fresh('play', []); }
      const list = (await A.ev(BUTTONS, skip)).slice(0, 12);
      for (const b of list) {
        if (!(await A.ev(AT, b))) { await A.close(); A = await fresh(phase, []); }
        const before = new Set((await A.ev(BUTTONS, skip)).map((x) => x.label));
        const row = await test(phase, [], b); if (!row) continue; rep.buttons.push(row);
        // buttons inside what the tap opened (a panel), short tap re-opens it on a fresh page: one level deep
        await A.close(); A = await fresh(phase, [b]);
        const inner = (await A.ev(BUTTONS, skip)).filter((x) => !before.has(x.label)).slice(0, 6);
        for (const ib of inner) { if (!(await A.ev(AT, ib))) { await A.close(); A = await fresh(phase, [b]); } const r = await test(phase, [b], ib); if (r) rep.buttons.push(r); }
        await A.close(); A = await fresh(phase, []);
      }
    }
    const f = rep.buttons.filter((x) => x.verdict === 'FAIL'), p = rep.buttons.filter((x) => x.verdict === 'PASS');
    rep.verdict = f.length ? 'FAIL' : p.length ? 'PASS' : 'NOT ASSESSED'; rep.why = f.length ? f.map((x) => x.path.concat(x.button).join(' > ') + ': ' + x.why).join('; ') : p.length ? '' : 'no DOM button acted (canvas-only UI is not seen)';
  } catch (e) { rep.verdict = 'NOT ASSESSED'; rep.why = 'harness: ' + String(e.message).slice(0, 200); }
  finally { rep.errors = [...new Set(A.errs.concat(await A.ev(() => window.__errs).catch(() => [])))].slice(0, 5); await A.close().catch(() => {}); }
  return rep;
}

// self-test: the fixture has a button with the old time-debounced tap (fires on the shim click at 450 ms and again on
// the late lift) and one with the per-press fix; the gate must FAIL exactly the first.
async function selfTest() {
  const dir = path.join(__dirname, 'fixtures/ghost');
  const r = await run(dir, { phases: ['title'], plan: { bootTimeout: 1500, bootMs: 300 }, noShots: true });
  const v = (l) => (r.buttons.find((b) => b.button === '#' + l) || {}).verdict;
  const ok = v('bad') === 'FAIL' && v('good') === 'PASS';
  console.log(ok ? 'ghost-check self-test: ok' : 'ghost-check self-test: FAIL ' + JSON.stringify(r.buttons)); process.exitCode = ok ? 0 : 1;
}
module.exports = { run };
if (require.main === module) {
  if (process.argv[2] === '--self-test') selfTest();
  else run(process.argv[2]).then((r) => { console.log(JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(outDir('ghost', r.game), 'ghost.json'), JSON.stringify(r, null, 1)); });
}
