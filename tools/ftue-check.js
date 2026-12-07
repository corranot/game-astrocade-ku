#!/usr/bin/env node
// FTUE + guidance gate (Larisha, 3 Dec 2026; CLAUDE.md "FTUE is mandatory" and "Special FTUE and always-on guidance").
// No game code is touched. A new player (empty save), REAL CDP touch at 360x780, the plan's start flow:
//  1. shown: a tutorial layer (id/class ftue|tutor|coach|spotlight|onboard|guide-step, or plan.ftue selector) is visible.
//  2. spotlight: inside it, a dim with a cutout (huge box-shadow spread, radial/mask gradient, SVG mask or a
//     clip-path), not a flat full-screen wall.
//  3. labelled: the step has readable text (>= 2 words) (CLAUDE.md "Everything has a text label").
//  4. learn by doing: the plan's first action (joystick hold, or plan.ftueAction taps) changes the step text; a tap
//     on empty space away from the target (plan.ftueIdle) must NOT advance it (no tap-to-continue).
//  5. skip: a Skip button inside the layer hides it within 1 s.
//  6. never repeats: the save written after the skip, loaded fresh, shows no tutorial.
//  7. guidance after FTUE: a goal line (DOM text in goal|objective|mission|quest|hint|task) or a guide object in
//     the scene (name arrow|guide|pointer|marker|beacon|trail) is present.
// Verdict PASS only when 1-3, 5-7 pass and 4 passes or is NOT ASSESSED (no plan action). A tutorial drawn only on
// the canvas is seen only through the plan's hooks: plan.ftueCanvas (js expr returning { text, spot, skip: [cssX, cssY] } while
// the tutorial shows, else null), plan.ftueDrag (js expr returning the CSS points of the first real stroke) and
// plan.goalText (the goal line the canvas draws); without them name its DOM layer in plan.ftue, or check it in the touch audit.
// Start taps marked with a 4th item (e.g. [x, y, ms, "ftue-skip"]) are left out here, so the tutorial is seen.
// Usage: node tools/ftue-check.js <gameDir>     node tools/ftue-check.js --self-test
const path = require('path'), fs = require('fs');
const { open, startFlow, outDir } = require('./gates/common'); const { VIS } = require('./gates/dom');
const RE = 'ftue|tutor|coach|spotlight|onboard|guide-?step', SETTLE_MS = 8000;
// FIND runs in the page through A.ev, which passes ONE argument: [sel, re]. (Until 4 Dec 2026 it took two, so re was
// undefined, the regex matched everything and the 'layer' became the Skip's parent, the whole HUD with its live timers.)
const FIND = new Function('a', `const sel = a[0], re = a[1], V = ${VIS}; const R = new RegExp(re, 'i');
  const own = (e) => (sel && e.matches && e.matches(sel)) || R.test(e.id || '') || R.test(typeof e.className === 'string' ? e.className : (e.className && e.className.baseVal) || '');
  const all = sel ? [...document.querySelectorAll(sel)] : [...document.body.querySelectorAll('*')].filter(own);
  const vis = all.filter(V).filter((e) => e !== document.body && e !== document.documentElement); if (!vis.length) return null;
  // the tutorial layer is anchored on its Skip button: the nearest matching ancestor of a visible Skip. Without a
  // Skip, the innermost matching element with words (a state class on a root, or a highlighted target, is not it)
  const wordsOf = (e) => (e.innerText || '').replace(/\\s+/g, ' ').trim();
  const skipRe = /skip|lewati|saltar|passer|bỏ qua|تخطي|छोड़ें|এড়িয়ে/i;
  const skips = [...document.querySelectorAll('button,[role=button],.kit-btn,.btn')].filter(V).filter((b) => skipRe.test((b.innerText || '') + ' ' + (b.id || '') + ' ' + (b.getAttribute('aria-label') || '')));
  let card = null, skip = null; for (const b of skips) { let n = b.parentElement; while (n && n !== document.body && !own(n)) n = n.parentElement; if (n && n !== document.body) { card = n; skip = b; break; } }
  if (!card) { const inner = vis.filter((e) => !vis.some((o) => o !== e && e.contains(o))); card = inner.filter((e) => (wordsOf(e).match(/\\p{L}{2,}/gu) || []).length >= 2).sort((x, y) => wordsOf(x).length - wordsOf(y).length)[0] || null; }
  if (!card) return null;
  // without a Skip, the spotlight must sit on the card itself, inside it or on its ancestors (a masked HUD icon elsewhere does not make a HUD label a tutorial)
  const anc = []; for (let n = card; n && n !== document.body; n = n.parentElement) anc.push(n);
  let spot = false; for (const e of (skip ? vis : anc).concat([...card.querySelectorAll('*')])) { const s = getComputedStyle(e);
    if (+((s.boxShadow.match(/(\\d{3,})px/) || [0, 0])[1]) >= 600) spot = true;
    if (/radial-gradient/.test(s.backgroundImage) || (s.maskImage && s.maskImage !== 'none') || (s.webkitMaskImage && s.webkitMaskImage !== 'none') || (s.clipPath && s.clipPath !== 'none')) spot = true;
    if (/^mask$/i.test(e.tagName) || e.querySelector && e.querySelector('mask')) spot = true; }
  if (!skip && !spot) return null;
  const sb = skip && skip.getBoundingClientRect();
  return { sel: card.id ? '#' + card.id : String(card.className).slice(0, 40), text: wordsOf(card).replace(skip ? wordsOf(skip) : '\u0000', '').trim().slice(0, 80), spot, skip: sb ? [sb.left + sb.width / 2, sb.top + sb.height / 2] : null };`);
const GUIDE = () => { const T = window.__gates, re = /arrow|guide|pointer|marker|beacon|trail|waypoint/i; let obj = null; if (T.scene) T.scene.traverse((o) => { if (!obj && o.visible && re.test(o.name || '')) obj = o.name; });
  const dom = [...document.body.querySelectorAll('*')].find((e) => /goal|objective|mission|quest|hint|task/i.test((e.id || '') + ' ' + (typeof e.className === 'string' ? e.className : '')) && (e.innerText || '').trim().split(/\s+/).length >= 2 && e.getBoundingClientRect().width > 20 && getComputedStyle(e).visibility !== 'hidden' && e.offsetParent);
  return { sceneGuide: obj, goalLine: dom ? (dom.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60) : null }; };

async function run(dir) {
  // a new player: a plan's seeded save (used by other gates) never applies to the FTUE check
  let A = await open(dir, { plan: { start: [], save: null } }); const name = A.name, out = outDir('ftue', name), rep = { game: name, gate: 'ftue-guidance', checks: {} }, C = rep.checks;
  const plan = Object.assign({}, A.plan, require('./gates/common').loadPlan ? {} : {}); const full = JSON.parse(JSON.stringify(require(path.join(__dirname, 'gates/plans', name + '.json'))));
  const sel = full.ftue || null; let hadSkip = false;
  // once the first step showed a Skip, only a Skip-anchored layer is the tutorial (a HUD label that matches the regex is not)
  const find = async () => { const g = full.ftueCanvas ? await A.ev((e) => (0, eval)(e), full.ftueCanvas) : await A.ev(FIND, [sel, RE]); return hadSkip && g && !g.skip ? null : g; };
  // a tutorial hidden for a moment (a cinematic card, a camera beat) is not gone: poll until it shows again or SETTLE_MS pass
  const settle = async () => { let g = await find(); for (let t = 0; !g && t < SETTLE_MS; t += 500) { await A.wait(500); g = await find(); } return g; };
  try {
    for (const [x, y, w] of (full.start || []).filter((s) => !s[3])) { await A.tap(x, y); await A.wait(w || 1200); } // start taps, minus ones marked as tutorial skips
    await A.wait(1500);
    let f = await find(); C.shown = !!f; if (!f) { rep.verdict = 'FAIL'; rep.why = 'no tutorial layer for a new player'; await A.shot(path.join(out, 'ftue-none.jpg')); return rep; }
    await A.shot(path.join(out, 'ftue-1-first-step.jpg'));
    C.spotlight = f.spot; C.labelled = (f.text.match(/\p{L}{2,}/gu) || []).length >= 2; rep.firstStep = f.text; hadSkip = !!f.skip; rep.skipButton = hadSkip;
    if (full.ftueIdle) { await A.tap(...full.ftueIdle); await A.wait(900); const g = await find(); C.noTapToContinue = !!g && g.text === f.text; }
    const st = full.stick; let acted = false;
    if (full.ftueDrag) { const pts = await A.ev((e) => (0, eval)(e), full.ftueDrag); if (pts && pts.length > 1) { await A.down(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) { await A.move(q[0], q[1]); await A.wait(16); } await A.up(pts[pts.length - 1][0], pts[pts.length - 1][1]); await A.wait(1200); acted = true; } }
    else if (full.ftueAction) { for (const [x, y, w] of full.ftueAction) { await A.tap(x, y); await A.wait(w || 900); } acted = true; }
    else if (st) { await A.down(st[0], st[1]); for (let i = 1; i <= 6; i++) { await A.move(st[0], st[1] - i * 10); await A.wait(40); } for (let i = 0; i < 25; i++) { await A.move(st[0] + (i % 2), st[1] - 60); await A.wait(80); } await A.up(st[0], st[1] - 60); await A.wait(1200); acted = true; }
    if (acted) { const g = await settle(); C.learnByDoing = !g || g.text !== f.text; await A.shot(path.join(out, 'ftue-2-after-action.jpg')); } else C.learnByDoing = 'NOT ASSESSED';
    f = await find();
    // gone = no Skip-anchored layer and the step text is no longer on screen (a lingering target highlight is not the tutorial)
    const gone = async (t) => { const g = await find(); rep.lingering = g && g.text; return !g || (!g.skip && g.text !== t); };
    if (f && f.skip) { const t = f.text; await A.tap(...f.skip); await A.wait(1100); C.skipWorks = await gone(t); } else C.skipWorks = f ? false : (hadSkip ? 'done before skip' : false);
    const finished = !(await settle()); // tutorial off screen and stays off (skipped or completed by doing)
    await A.wait(1500); const saved = await A.ev(() => window.__gates.state()); rep.saveWritten = !!saved;
    const g = await A.ev(GUIDE); if (!g.goalLine && full.goalText) g.goalLine = await A.ev((e) => String((0, eval)(e) || '') || null, full.goalText).catch(() => null); rep.guidance = g; C.guidanceAfter = !!(g.sceneGuide || (g.goalLine && g.goalLine.trim().split(/\s+/).length >= 2)); await A.shot(path.join(out, 'ftue-3-after.jpg'));
    await A.close();
    A = await open(dir, { plan: { save: saved, start: [] } }); for (const [x, y, w] of (full.start || []).filter((s) => !s[3])) { await A.tap(x, y); await A.wait(w || 1200); } await A.wait(2000);
    // never repeats is only judged once the tutorial was finished (skipped or done); otherwise NOT ASSESSED. A tutorial
    // that comes back late (after an opening cinematic) still counts: watched for SETTLE_MS
    let back = false; if (finished && saved) for (let t = 0; t <= SETTLE_MS && !back; t += 500) { back = !(await gone(rep.firstStep)); if (!back) await A.wait(500); }
    C.neverRepeats = !finished ? 'NOT ASSESSED' : saved ? !back : false;
    const req = ['shown', 'spotlight', 'labelled', 'skipWorks', 'neverRepeats', 'guidanceAfter'], bad = req.filter((k) => C[k] !== true && C[k] !== 'done before skip' && C[k] !== 'NOT ASSESSED');
    if (C.learnByDoing === false) bad.push('learnByDoing'); if (C.noTapToContinue === false) bad.push('noTapToContinue');
    rep.verdict = bad.length ? 'FAIL' : 'PASS'; rep.why = bad;
  } catch (e) { rep.verdict = 'NOT ASSESSED'; rep.why = ['harness: ' + String(e.message).slice(0, 200)]; }
  finally { rep.errors = [...new Set(A.errs.concat(await A.ev(() => window.__errs).catch(() => [])))].slice(0, 5); await A.close().catch(() => {}); }
  return rep;
}
module.exports = { run };
// self-test (docs/lessons/2026-12-04-ftue-gate-one-arg.md): the good fixture PASSes with its own step text (not the HUD timer) although a cinematic hides the
// tutorial for 4 s after the action; the bad fixture (no save) FAILs neverRepeats.
async function selfTest() {
  const F = path.join(__dirname, 'fixtures'), g = await run(path.join(F, 'ftue-good')), b = await run(path.join(F, 'ftue-bad')), bad = [];
  if (g.verdict !== 'PASS') bad.push('good fixture ' + g.verdict + ' ' + JSON.stringify(g.why));
  if (g.firstStep !== 'Drag the stick to walk') bad.push('good fixture step text read as: ' + g.firstStep);
  if (b.verdict !== 'FAIL' || !(b.why || []).includes('neverRepeats')) bad.push('bad fixture ' + b.verdict + ' ' + JSON.stringify(b.why));
  if (bad.length) { console.log('FAIL ftue self-test: ' + bad.join('; ')); process.exit(1); } console.log('ftue self-test OK');
}
if (require.main === module && process.argv[2] === '--self-test') selfTest();
else if (require.main === module) run(process.argv[2]).then((r) => { console.log(JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(outDir('ftue', r.game), 'ftue.json'), JSON.stringify(r, null, 1)); });
