#!/usr/bin/env node
// Findings gate (Larisha, 4 Dec 2026: "kamu harus selalu belajar dari semua temuan supaya gak terulang lagi
// kedepannya"; rule .claude/rules/learn-from-findings.md). Each check below is a defect that review or red team
// already found once; it now runs on every game so it cannot come back. No game code is touched (tools/gates/common.js
// host shim), REAL CDP touch at 360x780, empty save, the plan's start flow. The lesson each check came from is named.
//   FAIL boot        no perspective render, plan.ready never true, or a page error (a gate run on a game that did not
//                    boot is void; lessons 214, 217)
//   FAIL console     any console error, uncaught error or shader/WebGL error during the run (10.2; lesson 217)
//   FAIL label       a visible DOM button with no letters or digits in its visible text (CLAUDE.md "Everything has a
//                    text label"; aria-label alone is not a label the player reads)
//   FAIL ghost       text left at 5-50% opacity and not changing over 1.5 s: a hint pill stuck mid-fade (lesson 218)
//   FAIL edgeon      a HUD icon whose live transform squeezes it edge-on (x scale < 0.35 of y) in 2+ of 8 samples:
//                    a looping rotateY "alive" animation (coordinator review, 3 Dec 2026)
//   FAIL hand        a tutorial hand/finger pointer covers >= 25% of a visible text label (lesson 218)
//   FAIL framed      after the start flow, the hero (plan.hero) projects outside the screen (third person only)
//   FAIL herodraw    plan.heroMesh only: the hero's drawn mesh (visible meshes under that object on the camera's layers,
//                    skinning applied as the GPU does it: bone matrices and bindMatrixInverse) sits more than plan.heroR
//                    (default 2.5) units from that object's own world position, or nothing of it is drawn, after the start flow and after a
//                    walk. framed checks the game's position only; a stale skin matrix drew the hero elsewhere while
//                    every gate passed (Reel & Hatch r4, coordinator review 4 Dec 2026)
//   FAIL idle        the hero moves > 0.3 units in the 2 s after the start flow with no input: the start tap leaked
//                    into play, or drift (coordinator lesson, joystick gate)
//   FAIL coast       after a 1.2 s stick hold and a lift, the hero still moves after plan.coastMs (default 600 ms)
//                    (coordinator lesson: hero must stop quickly after thumb lift; an ice game sets its own coastMs)
//   FAIL groundband  plan.ground only: in each plan.ground.views setup (a JS expression run in the page, then waitMs),
//                    the share of screen rows whose centre ray meets the floor (y = floorY, default 0) nearer than
//                    near m (default 6) is above max: an oversized empty foreground fills the portrait frame
//                    (coordinator review, Sunset Carnival perf r3, lesson 218). Geometry only (camera matrices).
//   FAIL sandbox     the game boots inside a sandboxed iframe on another origin (as the host serves it), with the CPU
//                    10x slower so adaptive tiers step down, then each plan.sandboxTiers expression ({name, js} run in
//                    the frame, then 1.5 s of play) forces a tier: any error, a missing first render or a dead loop
//                    FAILs. Same-origin gates missed a light-tier walk that read the host's cross-origin window and
//                    threw at start (Paws & Chaos / NEKO ZOOMIES, lesson drop-in 2026-12-04-sandbox-window-walk)
//   WARN ground      the bottom 40% of the idle frame is low detail (luma stdev < 14): oversized empty foreground
//                    from a low idle camera (lesson 218); also check the shot by eye
//   WARN hud         visible opaque HUD panels cover > 22% of the play screen (heavy HUD)
//   WARN symbol      a button whose only text is a symbol (x, arrows): add a word
// plan.hero: a JS expression returning the hero's world [x, y, z] (left out: framed/idle/coast are NOT ASSESSED).
// Every report carries the git commit and time it ran on (stale results, lesson 213).
// Usage: node tools/findings-check.js <gameDir>     node tools/findings-check.js --self-test
const path = require('path'), fs = require('fs'), cp = require('child_process');
const { open, outDir, ROOT, serve } = require('./gates/common'); const http = require('http'); const { VIS } = require('./gates/dom');

// in-page: DOM checks at one moment (labels, ghost text, edge-on icons, hand over label, HUD cover)
const DOMCHK = new Function(`const V = ${VIS}; const out = { label: [], symbol: [], fade: [], edge: [], hand: [], stroke: [], img: [], dupe: [], hudCover: 0 };
  const txt = (e) => (e.innerText || '').replace(/\\s+/g, ' ').trim(), who = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/)[0] : '');
  const opa = (e) => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; };
  const big = (r) => r.width * r.height > 0.8 * innerWidth * innerHeight;
  for (const b of document.querySelectorAll('button,[role=button],.kit-btn')) { if (!V(b) || big(b.getBoundingClientRect()) || b.closest('[aria-hidden=true]')) continue; const t = txt(b);
    if (!/[\\p{L}\\p{N}]/u.test(t)) (t ? out.symbol : out.label).push(who(b) + (t ? ' "' + t + '"' : '')); }
  // text nodes and their rects (for ghost text and the hand check)
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), texts = [];
  for (let n; (n = tw.nextNode());) { const s = n.textContent.trim(); if (!s || !/[\\p{L}\\p{N}]/u.test(s)) continue; const e = n.parentElement; if (!e || /^(SCRIPT|STYLE)$/.test(e.tagName)) continue;
    const r = document.createRange(); r.selectNodeContents(n); const rc = r.getBoundingClientRect(); if (rc.width < 2 || rc.height < 2 || rc.bottom < 0 || rc.top > innerHeight) continue;
    let hidden = false; for (let p = e; p && p.nodeType === 1; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden' || p.hidden) { hidden = true; break; } } if (hidden) continue;
    texts.push({ e, s: s.slice(0, 30), full: s, r: rc, o: opa(e) }); }
  // stroked text: a stroke draws every glyph contour, so on a see-through fill (gradient text) or painted over the fill
  // the joins of overlapping contours show as lines inside the letters (HoloPop title, docs/lessons/2026-12-04-no-stroke-see-through-fill.md)
  for (const t of texts) { if (t.o < 0.5) continue; const cs = getComputedStyle(t.e), w = parseFloat(cs.webkitTextStrokeWidth) || 0; if (w <= 0) continue;
    const al = (v) => { const c = (v || '').match(/[\\d.]+/g); return c ? (c.length > 3 ? +c[3] : 1) : 1; }, fa = Math.min(al(cs.color), al(cs.webkitTextFillColor));
    if (fa < 0.99 || !/^stroke/.test(cs.paintOrder || '')) out.stroke.push(who(t.e) + ' "' + t.s + '"' + (fa < 0.99 ? ' (see-through fill)' : ' (stroke over fill)')); }
  // broken images: a visible <img> that finished loading with no pixels shows the broken-image glyph (docs/lessons/2026-12-04-broken-img-empty-src.md)
  for (const i of document.querySelectorAll('img')) if (V(i) && i.complete && !i.naturalWidth && getComputedStyle(i).visibility !== 'hidden') out.img.push(who(i) + ' ' + (i.getAttribute('src') || '(empty src)').slice(0, 40));
  // the tutorial card and the goal line saying the same thing twice (Dish FTUE, docs/lessons/2026-12-04-ftue-goal-said-twice.md)
  const words = (s) => new Set((s.toLowerCase().match(/[\\p{L}\\p{N}]+/gu) || [])), TUT = '[class*=ftue],[id*=ftue],[class*=tutor],[class*=coach]';
  const tut = texts.filter((t) => t.o >= 0.5 && t.e.closest(TUT)), goals = texts.filter((t) => t.o >= 0.5 && !t.e.closest(TUT) && t.e.closest('[id*=goal],[class*=goal]'));
  for (const a of tut) for (const b of goals) { const A = words(a.full), B = words(b.full); if (A.size < 3 || B.size < 3) continue; let n = 0; for (const w of A) if (B.has(w)) n++;
    if (n / (A.size + B.size - n) >= 0.5) out.dupe.push('"' + a.s + '" / "' + b.s + '"'); }
  out.fade = texts.filter((t) => t.o >= 0.05 && t.o <= 0.5).map((t) => who(t.e) + ' "' + t.s + '" @' + t.o.toFixed(2));
  // icons: live transform chain, x scale vs y scale
  for (const i of document.querySelectorAll('svg,img,[class*=icon],[class*=Icon]')) { if (!V(i)) continue; if (i.tagName.toLowerCase() === 'svg' && i.closest('svg') !== i) continue;
    let m = new DOMMatrix(); for (let n = i; n && n.nodeType === 1; n = n.parentElement) { const t = getComputedStyle(n).transform; if (t && t !== 'none') m = new DOMMatrix(t).multiply(m); }
    const sx = Math.hypot(m.m11, m.m12), sy = Math.hypot(m.m21, m.m22); if (sy > 0.2 && sx / sy < 0.35) out.edge.push(who(i)); }
  // tutorial hand or finger over a text label
  const H = /(^|[-_ ])(hand|finger|pointer-hand|tap-?hint|tap-?hand)([-_ ]|$)/i;
  for (const h of document.body.querySelectorAll('*')) { const c = (h.id || '') + ' ' + (typeof h.className === 'string' ? h.className : (h.className && h.className.baseVal) || ''); if (!H.test(c) || !V(h)) continue;
    const hr = h.getBoundingClientRect(); if (hr.width > 160 || hr.height > 160) continue;
    for (const t of texts) { if (h.contains(t.e) || t.o < 0.5) continue; const ix = Math.max(0, Math.min(hr.right, t.r.right) - Math.max(hr.left, t.r.left)), iy = Math.max(0, Math.min(hr.bottom, t.r.bottom) - Math.max(hr.top, t.r.top));
      if (ix * iy >= 0.25 * t.r.width * t.r.height) { out.hand.push(who(h) + ' over "' + t.s + '"'); break; } } }
  // HUD cover: opaque-ish boxes (background or border-image) on a 12 px grid, modals/tutorial layers left out
  const g = 12, cols = Math.ceil(innerWidth / g), rows = Math.ceil(innerHeight / g), hit = new Uint8Array(cols * rows);
  for (const e of document.body.querySelectorAll('*')) { if (e.tagName === 'CANVAS' || !V(e)) continue; const r = e.getBoundingClientRect(); if (big(r)) continue;
    if (e.closest('[class*=modal],[class*=sheet],[class*=panel-open],[class*=ftue],[class*=tutor],[class*=coach],[role=dialog]')) continue;
    const cs = getComputedStyle(e), bg = cs.backgroundColor.match(/[\\d.]+/g), a = bg ? (bg.length > 3 ? +bg[3] : 1) : 0;
    if (a * opa(e) < 0.35 && cs.backgroundImage === 'none') continue;
    for (let y = Math.max(0, Math.floor(r.top / g)); y < Math.min(rows, Math.ceil(r.bottom / g)); y++) for (let x = Math.max(0, Math.floor(r.left / g)); x < Math.min(cols, Math.ceil(r.right / g)); x++) hit[y * cols + x] = 1; }
  out.hudCover = +(hit.reduce((s, v) => s + v, 0) / hit.length).toFixed(3);
  return out;`);
const SCREEN = (src) => { const T = window.__gates, v = (0, eval)(src); if (!T.cam || !v) return null; const c = T.cam, d = Math.hypot(v[0] - c.matrixWorld.elements[12], v[1] - c.matrixWorld.elements[13], v[2] - c.matrixWorld.elements[14]);
  const p = { x: v[0], y: v[1], z: v[2] }, e = c.matrixWorldInverse.elements, q = c.projectionMatrix.elements;
  const vx = e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12], vy = e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13], vz = e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14];
  const cx = q[0] * vx + q[8] * vz, cy = q[5] * vy + q[9] * vz, w = -vz; return { world: v, dist: +d.toFixed(2), sx: Math.round((cx / w + 1) / 2 * innerWidth), sy: Math.round((1 - cy / w) / 2 * innerHeight), behind: w <= 0 }; };
// share of screen rows (centre column) whose view ray hits the floor plane nearer than `near` metres
const GROUNDBAND = ([floorY, near]) => { const c = window.__gates.cam; if (!c) return null; c.updateMatrixWorld(); const pi = c.projectionMatrixInverse.elements, m = c.matrixWorld.elements;
  const ox = m[12], oy = m[13], oz = m[14], N = 200; let hit = 0;
  for (let i = 0; i < N; i++) { const ny = 1 - 2 * (i + 0.5) / N; // NDC (0, ny, 1) -> view space -> world direction
    const vx = pi[8] + pi[4] * ny + pi[12], vy = pi[9] + pi[5] * ny + pi[13], vz = pi[10] + pi[6] * ny + pi[14], vw = pi[11] + pi[7] * ny + pi[15];
    const px = vx / vw, py = vy / vw, pz = vz / vw, dx = m[0] * px + m[4] * py + m[8] * pz, dy = m[1] * px + m[5] * py + m[9] * pz, dz = m[2] * px + m[6] * py + m[10] * pz;
    if (dy >= 0) continue; const t = (floorY - oy) / dy, l = Math.hypot(dx, dy, dz); if (t * l < near) hit++; }
  return +(hit / N).toFixed(3); };
// hero drawn where the game puts him: median distance of sampled skinned/world vertices to the hero root
const HERODRAW = (meshSrc) => { const root = (0, eval)(meshSrc), cam = window.__gates && window.__gates.cam; if (!root) return { err: 'plan.heroMesh returned nothing' }; const e = root.matrixWorld.elements, hp = [e[12], e[13], e[14]];
  for (let o = root; o; o = o.parent) if (!o.visible) return { drawn: 0, hidden: true };
  const ds = []; let drawn = 0; root.traverseVisible((m) => { if (!m.isMesh || !m.geometry || !m.geometry.attributes.position || (cam && !m.layers.test(cam.layers))) return; drawn++;
    const n = m.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 24)), v = new root.position.constructor();
    for (let i = 0; i < n; i += st) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); ds.push(Math.hypot(v.x - hp[0], v.y - hp[1], v.z - hp[2])); } });
  ds.sort((a, b) => a - b); return { drawn, median: ds.length ? +ds[ds.length >> 1].toFixed(2) : null }; };
const commit = () => { try { return cp.execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim() + (cp.execSync('git status --porcelain', { cwd: ROOT }).toString().trim() ? '+dirty' : ''); } catch (e) { return 'unknown'; } };
// luma stdev of the bottom 40% of the screen (a WebGL canvas without preserveDrawingBuffer reads back blank, so the
// real screenshot is decoded in the page)
const luma = async (A) => { const b64 = (await A.p.screenshot({ type: 'png' })).toString('base64');
  return A.ev(async (u) => { const im = new Image(); im.src = u; await im.decode(); const o = document.createElement('canvas'); o.width = 90; o.height = 195; const x = o.getContext('2d'); x.drawImage(im, 0, 0, 90, 195);
    const d = x.getImageData(0, 117, 90, 66).data; let s = 0, s2 = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += l; s2 += l * l; n++; }
    const m = s / n; return +Math.sqrt(Math.max(0, s2 / n - m * m)).toFixed(1); }, 'data:image/png;base64,' + b64); };

async function run(dir) {
  let A = await open(dir, { plan: { start: [] }, dpr: 1 }); const name = A.name, out = outDir('findings', name);
  // the full plan from disk: open() above was given start [] so it boots untouched, and A.plan carries that empty
  // list; reading start taps from A.plan ran none, so games with a Play tap were judged on their title (4 Dec 2026)
  const pf = path.join(__dirname, 'gates/plans', name + '.json'), full = Object.assign({}, A.plan, fs.existsSync(pf) ? JSON.parse(fs.readFileSync(pf, 'utf8')) : {});
  const rep = { game: name, gate: 'findings', commit: commit(), at: new Date().toISOString(), startTaps: 0, fail: [], warn: [], na: [] }, F = (k, m) => rep.fail.push(k + ': ' + m), W = (k, m) => rep.warn.push(k + ': ' + m);
  try {
    // boot: perspective render seen before any tap (open() logs it otherwise)
    if (A.errs.includes('no perspective render seen')) F('boot', 'no perspective render seen (the game did not boot; any other gate run on this build is void)');
    const boot = await A.ev(DOMCHK); // the title / first screen, before any tap
    // FTUE stage: start taps that are not tutorial skips, then the DOM checks (hand over label lives here)
    for (const [x, y, w] of (full.start || []).filter((s) => !s[3])) { await A.tap(x, y); rep.startTaps++; await A.wait(w || 1200); }
    await A.wait(1500); const pre = await A.ev(DOMCHK); await A.shot(path.join(out, 'findings-1-ftue.jpg'));
    // the rest of the start flow (skips), ready and afterStart, as common.startFlow does
    for (const [x, y, w] of (full.start || []).filter((s) => s[3])) { await A.tap(x, y); rep.startTaps++; await A.wait(w || 1200); }
    if (full.ready) await A.p.waitForFunction(full.ready, null, { timeout: 30000 }).catch(() => F('boot', 'plan.ready never true'));
    if (full.afterStart) { await A.ev(full.afterStart); await A.wait(500); }
    // idle: hero must stay put with no input (start tap leaked into play / drift)
    const h0 = full.hero ? await A.ev(SCREEN, full.hero).catch(() => null) : null;
    await A.wait(1500); const playA = await A.ev(DOMCHK);
    // edge-on icons are judged over 8 samples (a looping flip shows up in several)
    const edgeN = {}; for (let i = 0; i < 8; i++) { for (const e of (await A.ev(DOMCHK)).edge) edgeN[e] = (edgeN[e] || 0) + 1; await A.wait(250); }
    const playB = await A.ev(DOMCHK); const h1 = full.hero ? await A.ev(SCREEN, full.hero).catch(() => null) : null;
    await A.shot(path.join(out, 'findings-2-play.jpg')); rep.groundLumaStdev = await luma(A);
    const hd = [], heroDraw = async (when) => { if (!full.heroMesh) return; const r = await A.ev(HERODRAW, full.heroMesh).catch((e) => ({ err: String(e.message).slice(0, 120) })); hd.push(Object.assign({ when }, r)); };
    await heroDraw('after start');
    // DOM verdicts (FTUE stage + play stage)
    const uniq = (a) => [...new Set(a)];
    const lab = uniq(pre.label.concat(playB.label)); if (lab.length) F('label', 'button(s) with no text: ' + lab.slice(0, 6).join(', '));
    const sym = uniq(pre.symbol.concat(playB.symbol)); if (sym.length) W('symbol', 'symbol-only button(s): ' + sym.slice(0, 6).join(', '));
    const ghost = playA.fade.filter((f) => playB.fade.includes(f)); if (ghost.length) F('ghost', 'text stuck half-faded: ' + ghost.slice(0, 4).join(', '));
    const edge = Object.entries(edgeN).filter(([, n]) => n >= 2).map(([k, n]) => `${k} (${n}/8)`); if (edge.length) F('edgeon', 'icon(s) turned edge-on by a live transform: ' + edge.slice(0, 4).join(', '));
    const strk = uniq(boot.stroke.concat(pre.stroke, playB.stroke)); if (strk.length) F('stroke', 'text stroke shows inside the letters (use paint-order: stroke fill on an opaque fill, or drop-shadows): ' + strk.slice(0, 4).join(', '));
    const bimg = uniq(boot.img.concat(pre.img, playB.img)); if (bimg.length) F('brokenimg', 'broken image(s) on screen: ' + bimg.slice(0, 4).join(', '));
    if (pre.dupe.length) F('dupe', 'tutorial card and goal line say the same thing at once (hide the goal line while the card shows): ' + uniq(pre.dupe).slice(0, 2).join(', '));
    if (pre.hand.length) F('hand', 'tutorial hand covers a label: ' + uniq(pre.hand).slice(0, 3).join(', '));
    rep.hudCover = playB.hudCover; if (playB.hudCover > 0.22) W('hud', `opaque HUD covers ${Math.round(playB.hudCover * 100)}% of the play screen (> 22%)`);
    if (rep.groundLumaStdev != null && rep.groundLumaStdev < 14) W('ground', `bottom 40% of the idle frame is low detail (luma stdev ${rep.groundLumaStdev} < 14): check the idle camera / foreground`);
    // hero checks
    if (!full.hero) rep.na.push('framed, idle, coast: no plan.hero');
    else if (!h0 || !h1) F('framed', 'plan.hero returned nothing');
    else {
      rep.hero = { start: h0, after2s: h1 }; const fp = h1.dist < 2.5;
      if (fp) rep.na.push('framed: first-person camera'); else if (h1.behind || h1.sx < 0 || h1.sx > 360 || h1.sy < 0 || h1.sy > 780) F('framed', `hero off screen after the start flow (${h1.sx}, ${h1.sy})`);
      const drift = Math.hypot(h1.world[0] - h0.world[0], h1.world[2] - h0.world[2]); rep.idleDrift = +drift.toFixed(2);
      if (drift > 0.3) F('idle', `hero moved ${drift.toFixed(2)} units in 2 s with no input (start tap leaked into play, or drift)`);
      const st = full.stick;
      if (!st) rep.na.push('coast: no plan.stick');
      else {
        await A.down(st[0], st[1]); for (let i = 1; i <= 6; i++) { await A.move(st[0], st[1] - i * 9); await A.wait(30); }
        for (let i = 0; i < 12; i++) { await A.move(st[0] + (i % 2), st[1] - 54); await A.wait(100); }
        const hb = await A.ev(SCREEN, full.hero); await A.up(st[0], st[1] - 54);
        const tr = await A.ev(async (src) => { const r = [], t0 = performance.now(); while (performance.now() - t0 < 1600) { const v = (0, eval)(src); r.push([performance.now() - t0, v[0], v[2]]); await new Promise((k) => setTimeout(k, 50)); } return r; }, full.hero);
        let last = 0; for (let i = 1; i < tr.length; i++) if (Math.hypot(tr[i][1] - tr[i - 1][1], tr[i][2] - tr[i - 1][2]) > 0.01) last = tr[i][0];
        rep.coastMs = Math.round(last); rep.heldTravel = +Math.hypot(hb.world[0] - h1.world[0], hb.world[2] - h1.world[2]).toFixed(2);
        rep.travelAfterLift = +Math.hypot(tr[tr.length - 1][1] - tr[0][1], tr[tr.length - 1][2] - tr[0][2]).toFixed(2); const lim = full.coastMs || 600;
        await heroDraw('after a walk');
        if (rep.heldTravel < 0.25) rep.na.push('coast: the hold did not move the hero (' + rep.heldTravel + ' units)');
        else if (last > lim) F('coast', `hero still moving ${Math.round(last)} ms after the thumb lifted (limit ${lim} ms; ${rep.travelAfterLift} units after the lift vs ${rep.heldTravel} during the 1.2 s hold)`);
      }
    }
    // herodraw verdict (after start, after the coast walk)
    if (!full.heroMesh) rep.na.push('herodraw: no plan.heroMesh');
    else { rep.heroDraw = hd; const R = full.heroR || 2.5;
      for (const h of hd) { if (h.err) F('herodraw', h.when + ': ' + h.err); else if (h.hidden || !h.drawn) F('herodraw', h.when + ': the hero is hidden (no visible mesh on the camera layer)'); else if (h.median > R) F('herodraw', `${h.when}: the hero's mesh is drawn ${h.median} units from his position (max ${R}): stale skin/matrix`); } }
    // ground band: opt-in per game, each listed view after its setup and wait
    const gp = full.ground;
    if (!gp) rep.na.push('groundband: no plan.ground');
    else { rep.groundBand = [];
      for (const [i, v] of (gp.views || []).entries()) { await A.ev(v.setup); await A.wait(v.waitMs || 800); const r = await A.ev(GROUNDBAND, [gp.floorY || 0, gp.near || 6]);
        rep.groundBand.push({ view: v.name || 'view' + i, share: r }); await A.shot(path.join(out, `findings-ground-${v.name || i}.jpg`));
        if (r == null) F('groundband', `${v.name || i}: no camera`); else if (r > (gp.max || 0.25)) F('groundband', `${v.name || i}: near floor fills ${Math.round(r * 100)}% of the frame height (max ${Math.round((gp.max || 0.25) * 100)}%): raise/tilt the idle camera`); } }
    // sandbox: the host's cross-origin frame, every plan tier (Paws/NEKO light-tier crash, 4 Dec 2026)
    const sb = rep.sandbox = await sandbox(A.dir, full);
    if (sb.harness) rep.na.push('sandbox: harness ' + sb.harness); else if (!sb.crossOrigin) rep.na.push('sandbox: the frame was not cross-origin');
    else if (sb.errs.length) F('sandbox', `${sb.errs.length} problem(s) in the host's cross-origin frame: ${sb.errs[0]}`);
    const errs = [...new Set(A.errs.filter((e) => e !== 'no perspective render seen').concat(await A.ev(() => window.__errs).catch(() => []), A.gl, A.cerr))];
    rep.errors = errs.slice(0, 8); if (errs.length) F('console', `${errs.length} error(s) during the run: ${errs[0]}`);
  } catch (e) { rep.na.push('harness: ' + String(e.message).slice(0, 200)); }
  finally { await A.close().catch(() => {}); }
  rep.verdict = rep.fail.length ? 'FAIL' : rep.na.some((n) => n.startsWith('harness')) ? 'NOT ASSESSED' : 'PASS'; rep.why = rep.fail;
  return rep;
}

// sandbox: the game in a cross-origin sandboxed iframe (the host's shape), slow CPU, each plan tier forced in the frame
async function sandbox(dir, full) {
  const { chromium } = require('playwright'), r = { tiers: [], errs: [] };
  const gs = await serve(path.resolve(dir), Object.assign({}, full, { start: [] }));
  const host = `<!doctype html><meta name=viewport content="width=device-width"><body style="margin:0;background:#000"><script>window.hostSecret = { isMaterial: false };</script>` +
    `<iframe id=g sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups" allow="autoplay; fullscreen" src="http://127.0.0.1:${gs.address().port}/index.html" style="border:0;width:360px;height:780px"></iframe>`;
  const hs = await new Promise((ok) => { const s = http.createServer((q, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(host); }); s.listen(0, () => ok(s)); });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--disable-site-isolation-trials'] });
  try {
    const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', (e) => r.errs.push(String(e.message).slice(0, 200)));
    p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' && !/favicon/.test((m.location() || {}).url || '') && !/GPU stall|fallback to software|swiftshader|ReadPixels|extension not supported/i.test(t)) r.errs.push(t.replace(/\s+/g, ' ').slice(0, 200)); });
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 10 });
    await p.goto(`http://localhost:${hs.address().port}/`, { timeout: 120000 });
    const f = await (await p.waitForSelector('#g')).contentFrame();
    if (!f) { r.errs.push('no game frame'); return r; }
    r.crossOrigin = await f.evaluate(() => { try { return !window.parent.hostSecret; } catch (e) { return true; } });
    const booted = await f.waitForFunction(() => window.__gates && (window.__gates.cam || window.__gates.c2d), null, { timeout: full.bootTimeout || 90000 }).then(() => true).catch(() => false);
    if (!booted) r.errs.push('no first render inside the host frame');
    await p.waitForTimeout(Math.max(full.bootMs || 4000, 6000));
    for (const t of [{ name: 'boot' }].concat(full.sandboxTiers || [])) {
      let err = null; if (t.js) err = await f.evaluate(t.js).then(() => null, (e) => String(e.message).slice(0, 200));
      const n0 = await f.evaluate(() => window.__gates.frames.length).catch(() => 0); await p.waitForTimeout(1500);
      const n1 = await f.evaluate(() => window.__gates.frames.length).catch(() => 0);
      r.tiers.push({ name: t.name, frames: n1 - n0, err }); if (err) r.errs.push(`${t.name}: ${err}`); if (n1 - n0 < 2) r.errs.push(`${t.name}: the loop stopped (${n1 - n0} frames in 1.5 s)`);
    }
    r.errs.push(...await f.evaluate(() => window.__errs || []).catch(() => []));
  } catch (e) { r.harness = String(e.message).slice(0, 200); }
  finally { await b.close().catch(() => {}); gs.close(); hs.close(); }
  r.errs = [...new Set(r.errs)]; return r;
}

// self-test: a fixture with one of each DOM defect must FAIL exactly those checks
async function selfTest() {
  const d = path.join(__dirname, 'fixtures/findings'), r = await run(d); const got = new Set(r.fail.map((f) => f.split(':')[0]));
  const want = ['boot', 'label', 'ghost', 'edgeon', 'hand', 'stroke', 'brokenimg', 'dupe', 'herodraw', 'sandbox', 'groundband', 'console'], miss = want.filter((k) => !got.has(k)), extra = [...got].filter((k) => !want.includes(k));
  // the fixture plan has one start tap: it must run (findings once read start from the gate's emptied plan)
  const pl = JSON.parse(fs.readFileSync(path.join(__dirname, 'gates/plans/findings.json'), 'utf8')), wantTaps = (pl.start || []).length;
  // sandbox must fail for the cross-origin read itself, not only because the fixture draws no 3D frame
  if (!(r.sandbox && r.sandbox.errs.some((e) => /cross-origin|SecurityError/.test(e)))) { console.log('FAIL self-test: the lite-tier cross-origin read was not caught'); process.exit(1); }
  if (r.startTaps !== wantTaps) { console.log(`FAIL self-test: ${r.startTaps} of ${wantTaps} plan start taps ran`); process.exit(1); }
  console.log(JSON.stringify(r.fail, null, 1)); if (miss.length || extra.length) { console.log(`FAIL self-test: missing [${miss}] unexpected [${extra}]`); process.exit(1); } console.log('findings self-test OK');
}
module.exports = { run, DOMCHK };
if (require.main === module) {
  if (process.argv[2] === '--self-test') selfTest();
  else run(process.argv[2]).then((r) => { console.log(JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(outDir('findings', r.game), 'findings.json'), JSON.stringify(r, null, 1)); process.exit(r.verdict === 'FAIL' ? 1 : 0); });
}
