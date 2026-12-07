#!/usr/bin/env node
// Player guidance gate (Larisha, 4 Dec 2026: "pemain harus selalu dikasih solusi, dipermudah, dipandu, dibimbing";
// standard: docs/player-guidance-retention-standard.md, rule: .claude/rules/player-guidance.md). No game code is touched.
// A player who finished or skipped the tutorial (the plan's full start flow, skip taps included), REAL CDP touch at 360x780:
//  1. goal: one goal line says what to do now (>= 2 words) (plan.goal selector, else id/class goal|objective|mission|quest|task,
//     else plan.goalText: a js expr returning the goal line a canvas game draws now).
//  2. stuckHint: the player stops touching; within plan.idleMs (default 12 s) a NEW hint shows: an element whose
//     id/class names a hint (hint|guide|hand|pointer|nudge|tip|arrow|coach|beckon|stall|idle|finger) appears or gains
//     that class, or a scene object named that way turns visible, or the plan's canvas hook (plan.hint) turns true.
//     A hint that was already on screen before the idle (a permanent glow) is guidance, not a stuck detector.
//  3. hintAnimated: the hint (or its parent/child) runs a CSS/Web animation, or the scene hint moves.
//  4. hintNonBlocking: the hint covers < 35% of the screen or lets taps through (elementFromPoint misses it).
//  5. goalStill: the goal line is still visible while the hint shows (the hint never hides what to do).
//  6. hintClears: after the plan's real action (plan.drag stroke, plan.action taps, else the joystick plan.stick, else a tap on the
//     centre of the DOM hint, doing what it shows), the idle hint is gone
//     within 2.5 s (it never nags a player who is playing). NOT ASSESSED without an action.
//  7. failSolution: plan.fail (js expr that forces the fail/out-of-moves state) shows a retry/continue CTA and a line of
//     help (>= 3 words) that is not just the button restated ("Tap Next Load" is not a fix). N/A with plan.noFail (a no-fail game), NOT ASSESSED without either.
// INFO: escalates (a second idle window shows a bigger/more hint, a hand or a spotlight), hintAfterMs.
// Plans: tools/gates/guidance-plans/<game>.json (start/stick come from tools/gates/plans/<game>.json).
// Usage: node tools/guidance-check.js <gameDir>      node tools/guidance-check.js --self-test
const path = require('path'), fs = require('fs');
const { open, startFlow, outDir } = require('./gates/common'); const { VIS } = require('./gates/dom');
const HINT = 'hint|guide|hand|pointer|nudge|tip|arrow|coach|beckon|stall|idle|finger';
const GOAL = 'goal|objective|mission|quest|task';
const guidePlan = (name) => { const f = path.join(__dirname, 'gates/guidance-plans', name + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}; };

// in-page: goal line + hint candidates. mode 'mark' stores the current hint set; mode 'diff' returns hints new since the mark.
const PAGE = new Function('a', `const V = ${VIS}; const [mode, hre, gre, goalSel, hintExpr] = a, H = new RegExp(hre, 'i'), G = new RegExp(gre, 'i');
  const cls = (e) => (e.id || '') + ' ' + (typeof e.className === 'string' ? e.className : (e.className && e.className.baseVal) || '');
  const words = (e) => ((e.innerText || e.textContent || '').match(/[\\p{L}\\p{N}]{2,}/gu) || []).length;
  const goalEl = goalSel ? [...document.querySelectorAll(goalSel)].find(V) : [...document.body.querySelectorAll('*')].filter((e) => G.test(cls(e)) && V(e) && words(e) >= 2).sort((x, y) => (x.innerText || '').length - (y.innerText || '').length)[0];
  let goal = goalEl && words(goalEl) >= 2 ? (goalEl.innerText || goalEl.textContent).replace(/\\s+/g, ' ').trim().slice(0, 80) : null;
  if (!goal && a[5]) { try { const t = String((0, eval)(a[5]) || ''); if ((t.match(/[\\p{L}\\p{N}]{2,}/gu) || []).length >= 2) goal = t.slice(0, 80); } catch (e) {} } // a canvas-drawn goal line: plan.goalText returns the text on screen now
  const T = window.__gates || {}, sc = [];
  if (T.scene) T.scene.traverse((o) => { if (H.test(o.name || '')) { let v = true; for (let n = o; n; n = n.parent) if (!n.visible) v = false; if (v) sc.push(o); } });
  const dom = [...document.body.querySelectorAll('*')].filter((e) => H.test(cls(e)) && V(e));
  let canvasHint = null; if (hintExpr) { try { canvasHint = !!(0, eval)(hintExpr); } catch (e) { canvasHint = 'err: ' + e.message; } }
  if (mode === 'mark') { window.__gd = { dom: new Map(dom.map((e) => [e, cls(e)])), sc: new Set(sc), canvas: canvasHint }; return { goal, marked: dom.length + sc.length, canvasHint }; }
  const M = window.__gd, anim = (e) => { const all = [e, e.parentElement, e.parentElement && e.parentElement.parentElement].filter(Boolean); return all.some((n) => n.getAnimations && n.getAnimations().some((x) => x.playState === 'running')) || (e.getAnimations && e.getAnimations({ subtree: true }).some((x) => x.playState === 'running')); };
  const fresh = dom.filter((e) => !M.dom.has(e) || M.dom.get(e) !== cls(e));
  const top = fresh.filter((e) => !fresh.some((o) => o !== e && o.contains(e))); // outermost new hint elements
  const vw = innerWidth * innerHeight, out = top.map((e) => { const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, hit = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, cx)), Math.min(innerHeight - 1, Math.max(0, cy)));
    return { kind: 'dom', cx: Math.round(cx), cy: Math.round(cy), cls: cls(e).trim().slice(0, 50), text: (e.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 50), area: +(r.width * r.height / vw).toFixed(3), intercepts: !!hit && (hit === e || e.contains(hit)), animated: anim(e), hand: /hand|finger|pointer/i.test(cls(e) + ' ' + [...e.querySelectorAll('*')].map(cls).join(' ')), spot: /spot/i.test(cls(e)) }; });
  for (const o of sc) if (!M.sc.has(o)) out.push({ kind: 'scene', cls: o.name, area: 0, intercepts: false, animated: null, hand: /hand|finger|pointer/i.test(o.name), pos: [o.position.x, o.position.y, o.position.z, o.scale.x, o.rotation.y] });
  if (canvasHint === true && M.canvas !== true) out.push({ kind: 'canvas', cls: 'plan.hint', area: 0, intercepts: false, animated: null, hand: false });
  return { goal, hints: out, canvasHint };`);
// scene hints: moved between two reads = animated
const SCENE_POS = new Function('re', `const H = new RegExp(re, 'i'), T = window.__gates || {}, r = {}; if (T.scene) T.scene.traverse((o) => { if (H.test(o.name || '')) r[o.name] = [o.position.x, o.position.y, o.position.z, o.scale.x, o.rotation.y, o.material && o.material.opacity]; }); return r;`);
const FAIL_SCREEN = new Function('a', `const V = ${VIS}; const R = new RegExp(a[0], 'i');
  const btns = [...document.querySelectorAll('button,[role=button],.btn,.kit-btn')].filter(V).map((b) => (b.innerText || b.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim()).filter(Boolean);
  const lines = [...document.body.querySelectorAll('p,div,span,h1,h2,h3,li')].filter(V).filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 3)).map((e) => (e.innerText || '').replace(/\\s+/g, ' ').trim()).filter((t) => (t.match(/[\\p{L}]{2,}/gu) || []).length >= 3);
  const cta = btns.filter((t) => R.test(t)), help = lines.filter((l) => !btns.includes(l) && !cta.some((c) => l.includes(c))); // "Tap Next Load" restates the button, it is not a fix
  return { buttons: btns.slice(0, 12), cta, help: help.slice(0, 6), restated: lines.filter((l) => !help.includes(l)).slice(0, 4) };`);
const CTA = 'retry|again|try|continue|restart|replay|revive|undo|next|keep|play|coba|ulang|lagi|lanjut|reintentar|réessayer|thử|إعادة|फिर|আবার|hint|tip';

async function run(dir, over) {
  dir = path.resolve(dir); const name = path.basename(dir), gp = Object.assign(guidePlan(name), over || {});
  const A = await open(dir, { plan: gp }); const out = /[\\/]fixtures[\\/]/.test(dir) ? fs.mkdtempSync(path.join(require('os').tmpdir(), 'gd-')) : outDir('guidance', name), rep = { game: name, gate: 'player-guidance', checks: {}, info: {} }, C = rep.checks;
  const ev = (mode) => A.ev(PAGE, [mode, HINT, GOAL, gp.goal || null, gp.hint || null, gp.goalText || null]);
  try {
    await startFlow(A); await A.wait(gp.settleMs || 1500);
    const m = await ev('mark'); rep.info.goalAtStart = m.goal; rep.info.hintsBefore = m.marked; await A.shot(path.join(out, 'guidance-1-start.jpg'));
    C.goal = !!m.goal;
    const idle = gp.idleMs || 12000, t0 = Date.now(); let first = null, d;
    while (Date.now() - t0 < idle) { await A.wait(1000); d = await ev('diff'); if (d.hints.length) { first = d; rep.info.hintAfterMs = Date.now() - t0; break; } }
    if (!first) { C.stuckHint = false; await A.shot(path.join(out, 'guidance-2-idle-nohint.jpg')); }
    else {
      C.stuckHint = true; rep.info.hint = first.hints; await A.wait(700); await A.shot(path.join(out, 'guidance-2-idle-hint.jpg'));
      const sc = first.hints.filter((h) => h.kind === 'scene');
      if (sc.length) { const p0 = await A.ev(SCENE_POS, HINT); await A.wait(600); const p1 = await A.ev(SCENE_POS, HINT); for (const h of sc) h.animated = JSON.stringify(p0[h.cls]) !== JSON.stringify(p1[h.cls]); }
      for (const h of first.hints.filter((x) => x.kind === 'canvas')) { if (!gp.hintAnimated) { h.animated = 'NOT ASSESSED'; continue; } const rd = () => A.ev((e) => JSON.stringify((0, eval)(e)), gp.hintAnimated); const v0 = await rd(); await A.wait(600); h.animated = v0 !== await rd(); } // plan.hintAnimated: js expr reading where the canvas hint is now; moved between two reads = animated
      const an = first.hints.map((h) => h.animated); C.hintAnimated = an.some((x) => x === true) ? true : an.every((x) => x === 'NOT ASSESSED') ? 'NOT ASSESSED' : false;
      C.hintNonBlocking = first.hints.every((h) => !(h.intercepts && h.area >= 0.35));
      const g = await ev('diff'); C.goalStill = !!g.goal;
      // escalation: a second idle window
      await A.wait(gp.escalateMs || idle); const e2 = await ev('diff'); rep.info.hintLater = e2.hints;
      const area = (l) => l.reduce((s, h) => s + h.area, 0);
      rep.info.escalates = e2.hints.length > first.hints.length || area(e2.hints) > area(first.hints) * 1.2 || (e2.hints.some((h) => h.hand || h.spot) && !first.hints.some((h) => h.hand || h.spot));
      await A.shot(path.join(out, 'guidance-3-idle-later.jpg'));
      // a real action must clear the idle hint
      const st = gp.stick || A.plan.stick; let acted = false;
      if (gp.drag) { const pts = await A.ev((e) => (0, eval)(e), gp.drag); if (pts && pts.length > 1) { await A.down(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) { await A.move(q[0], q[1]); await A.wait(16); } await A.up(pts[pts.length - 1][0], pts[pts.length - 1][1]); acted = true; } } // a drawing game: the real action is a stroke (plan.drag: js expr returning CSS-pixel points)
      else if (gp.action) { for (const [x, y, w] of gp.action) { await A.tap(x, y); await A.wait(w || 300); } acted = true; }
      else if (st) { await A.down(st[0], st[1]); for (let i = 1; i <= 6; i++) { await A.move(st[0], st[1] - i * 10); await A.wait(40); } for (let i = 0; i < 10; i++) { await A.move(st[0] + (i % 2), st[1] - 60); await A.wait(80); } await A.up(st[0], st[1] - 60); acted = true; }
      else { const h = first.hints.find((x) => x.kind === 'dom' && x.cx > 0 && x.cy > 0 && x.cx < 360 && x.cy < 780); if (h) { await A.tap(h.cx, h.cy); rep.info.actionAt = 'hint centre ' + h.cx + ',' + h.cy; acted = true; } } // do what the hint shows
      if (!acted) C.hintClears = 'NOT ASSESSED';
      else { await A.wait(2500); const a = await ev('diff'); const keys = new Set(first.hints.map((h) => h.cls)); rep.info.afterAction = a.hints; C.hintClears = !a.hints.some((h) => keys.has(h.cls)); await A.shot(path.join(out, 'guidance-4-after-action.jpg')); }
    }
    if (gp.noFail) C.failSolution = 'N/A';
    else if (!gp.fail) C.failSolution = 'NOT ASSESSED';
    else { await A.ev((e) => (0, eval)(e), gp.fail); await A.wait(gp.failWaitMs || 1800); const f = await A.ev(FAIL_SCREEN, [CTA]); rep.info.failScreen = f; C.failSolution = f.cta.length > 0 && f.help.length > 0; await A.shot(path.join(out, 'guidance-5-fail.jpg')); }
    if (C.stuckHint === false) { C.hintAnimated = C.hintNonBlocking = C.goalStill = C.hintClears = 'no hint'; }
    const bad = Object.entries(C).filter(([, v]) => v === false).map(([k]) => k);
    rep.verdict = bad.length ? 'FAIL' : 'PASS'; rep.why = bad;
  } catch (e) { rep.verdict = 'NOT ASSESSED'; rep.why = ['harness: ' + String(e.message).slice(0, 200)]; }
  finally { rep.errors = [...new Set(A.errs.filter((x) => x !== 'no perspective render seen').concat(await A.ev(() => window.__errs).catch(() => [])))].slice(0, 5); await A.close().catch(() => {}); }
  return rep;
}

// self-test: the good fixture passes every check; the bad one fails exactly the checks it was built to fail
async function selfTest() {
  const base = { bootTimeout: 1500, bootMs: 300, idleMs: 6000, escalateMs: 4000, start: [] };
  const good = await run(path.join(__dirname, 'fixtures/guidance/good'), Object.assign({}, base, { action: [[180, 500, 200]], fail: 'window.failNow()' }));
  const bad = await run(path.join(__dirname, 'fixtures/guidance/bad'), Object.assign({}, base, { action: [[30, 760, 200]], fail: 'window.failNow()' }));
  const silent = await run(path.join(__dirname, 'fixtures/guidance/silent'), Object.assign({}, base, { noFail: true }));
  console.log(JSON.stringify({ good: [good.verdict, good.checks, good.info.escalates], bad: [bad.verdict, bad.checks], silent: [silent.verdict, silent.checks] }, null, 1));
  const wantBad = ['goal', 'hintAnimated', 'hintNonBlocking', 'goalStill', 'hintClears', 'failSolution'];
  const ok = good.verdict === 'PASS' && good.info.escalates === true && Object.values(good.checks).every((v) => v === true)
    && bad.verdict === 'FAIL' && bad.checks.stuckHint === true && wantBad.every((k) => bad.why.includes(k)) && bad.why.length === wantBad.length
    && silent.verdict === 'FAIL' && silent.why.join() === 'stuckHint';
  if (!ok) { console.log('FAIL guidance self-test'); process.exit(1); } console.log('guidance self-test OK');
}
module.exports = { run };
if (require.main === module) {
  if (process.argv[2] === '--self-test') selfTest();
  else run(process.argv[2]).then((r) => { console.log(JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(outDir('guidance', r.game), 'guidance.json'), JSON.stringify(r, null, 1)); process.exit(r.verdict === 'FAIL' ? 1 : 0); });
}
