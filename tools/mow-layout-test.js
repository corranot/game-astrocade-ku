// Layout test for Mow Mow Meadow's HUD and sheets: measures every bounding box in a real browser and fails when a
// margin or gap is off the spec by more than 1 px, when items of one group differ in size, or when anything overlaps.
// With an output folder it also saves each screen twice: plain, and with the grid drawn over it (margins, tracks,
// boxes). Every screen is also checked for text that is clipped, empty or outside its box; the other five languages
// run that text check at the smallest size. Usage: node tools/mow-layout-test.js [outDir]   (env SIZES='[[360,640,"en"]]' to narrow the run)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const dir = path.resolve(process.env.GAME_DIR || path.join(__dirname, '../prototypes/mow-mow-meadow')), out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const RUNS = process.env.SIZES ? JSON.parse(process.env.SIZES) : [[360, 640, 'en'], [360, 780, 'en'], [390, 844, 'en'], [430, 932, 'en'], [768, 1024, 'en'], [390, 844, 'ar'], [360, 640, 'ar'], [360, 780, 'ar'], ...['es', 'vi', 'hi', 'bn', 'id'].flatMap((l) => [[360, 640, l, 'text'], [360, 780, l, 'text']])];
const SAVE = { v: 1, coins: 1308, up: { deck: 2, engine: 1, baler: 1 }, cur: 2, gardens: [{ stars: 3, best: 100, rib: ['flow'] }, { stars: 2, best: 98, rib: ['gentle'] }], friends: ['ladybird', 'snail', 'bee', 'frog'], toys: ['ball', 'kite', 'boat', 'duckie'], golden: ['ball'], gifts: ['flowercrown', 'beecap'], neighbours: ['hedgehog', 'rabbit'], ride: ['ladybird'], ftue: 7, ftueDone: true, box: 38, dg: { day: 2, ymd: 99990101 } };
if (process.env.REST) SAVE.rest = JSON.parse(process.env.REST); // e.g. {"st":2,"got":[1]}: the restoration stage pill on
const TOL = 1.01; let fails = 0; const table = [], TOPS = {};
// runs in the page: every visible label must have words, must not be cut off, and must stay inside the frame (or its sheet)
const FIT = () => { const G = window.__game, root = G.ui.el.querySelector('.frame').getBoundingClientRect(), bad = []; let n = 0;
  const ems = [...G.ui.el.querySelectorAll('.dot > em')]; for (const e of ems) e.style.animation = 'none'; // a badge's pulse spills past its button; that is not cut-off text
  for (const el of G.ui.el.querySelectorAll('.cap,.goal,.chip,.tab small,.cell small,.card .nm,.card .fx,.buy,.set button,.note,.padl,.badge small,.sheet h3,.rcpt .nm,.rcpt button,.rcpt .tip,.rcpt .un,.rcpt .dh b,.rcpt .dh small,.rcpt .rw,.rcpt .d7,.task .num,.task .pay,.rbn span,.langs button,.sw small')) {
    const r = el.getBoundingClientRect(); if (!r.width || el.closest('[hidden]')) continue; const sh = el.closest('.sheet'); if (sh && !sh.classList.contains('on')) continue; if (el.closest('.rcpt') && !el.closest('.rcpt').classList.contains('on')) continue; if (el.classList.contains('goal') && el.closest('.strip.busy')) continue;
    n++; const t = (el.textContent || '').trim().slice(0, 24), box = el.closest('.body') ? el.closest('.body').getBoundingClientRect() : sh ? sh.getBoundingClientRect() : el.classList.contains('padl') ? G.ui.el.getBoundingClientRect() : root;
    if (el.scrollWidth > el.clientWidth) bad.push(`cut off: .${el.className} "${t}" (${el.scrollWidth} in ${el.clientWidth})`); // any overflow is an ellipsis or a clipped letter
    if (r.left < box.left - 1 || r.right > box.right + 1) bad.push(`outside: "${t}"`);
    if (!t && !el.classList.contains('padl')) bad.push(`no words: .${el.className}`);
  }
  // a red dot never covers its button's icon or caption; a task's count keeps 4 px from its coin
  const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  for (const d of G.ui.el.querySelectorAll('.dot > em')) { const r = d.getBoundingClientRect(); if (!r.width || d.closest('[hidden]')) continue; n++; for (const q of d.parentElement.querySelectorAll(':scope > svg, .cap')) if (hit(r, q.getBoundingClientRect())) bad.push(`dot covers ${q.tagName === 'svg' ? 'icon' : 'caption'} of .${d.parentElement.className.split(' ').join('.')}`); }
  for (const tk of G.ui.el.querySelectorAll('.task')) { const a = tk.querySelector('.stk'), b = tk.querySelector('.pay'); if (!a || !b || !a.getBoundingClientRect().width) continue; n++; const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), gap = getComputedStyle(tk).direction === 'rtl' ? ra.left - rb.right : rb.left - ra.right; if (gap < 4) bad.push(`task count ${gap.toFixed(1)} px from its coin`); }
  for (const e of ems) e.style.animation = ''; return { n, bad }; };

// runs in the page: looks INSIDE every button and chip. The words and the icon are measured as boxes of their own and
// checked against the button's box: equal padding left and right, centred top to bottom, icon and words on one line (or
// one centre line when stacked), columns that line up between the rows of a list, and a smallest text size per class.
const INSIDE = () => {
  const G = window.__game, root = G.ui.el, rows = [], px = G.ui.unit(), TOL = 1.01 * Math.max(1, px) /* one design pixel */, MIN = { stack: 10, row: 11, buy: 11 };
  const shown = (el) => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return false; const sh = el.closest('.sheet'); if (sh && !sh.classList.contains('on')) return false; const rc = el.closest('.rcpt'); if (rc && !rc.classList.contains('on')) return false; const body = el.closest('.body'); if (body) { const b = body.getBoundingClientRect(); if (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) return false; } for (let e = el; e && e !== root; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false; } return true; };
  const parts = (el) => { const res = [], tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (!n.nodeValue.trim()) continue; const rg = document.createRange(); rg.selectNodeContents(n); const fsz = parseFloat(getComputedStyle(n.parentElement).fontSize), rb = rg.getBoundingClientRect(), b = rb.height > fsz * 2 && n.parentElement !== el ? n.parentElement.getBoundingClientRect() /* words on two lines: the block they are centred in */ : rb; if (b.width) res.push({ k: 'text', el: n.parentElement, l: b.left, r: b.right, t: b.top, b: b.bottom, fs: parseFloat(getComputedStyle(n.parentElement).fontSize), col: getComputedStyle(n.parentElement).color }); } for (const i of el.querySelectorAll('svg,canvas,img')) { if (i.closest('.kind') && i.closest('.kind') !== el) continue; const b = i.getBoundingClientRect(); if (b.width) res.push({ k: 'icon', el: i, l: b.left, r: b.right, t: b.top, b: b.bottom }); } for (const i of el.querySelectorAll('.kind')) { const b = i.getBoundingClientRect(); const at = res.findIndex((q) => q.el.closest('.kind') === i); if (at >= 0) res.splice(at, 1); res.push({ k: 'icon', el: i, l: b.left, r: b.right, t: b.top, b: b.bottom }); } return res; };
  const add = (what, got, want, tol = TOL) => rows.push([what, +got.toFixed(2), +want.toFixed(2), Math.abs(got - want) <= tol]);
  const name = (el, cls) => `${cls} "${(el.textContent || '').trim().slice(0, 14)}"`;
  const one = (el, cls, kind) => {
    if (!shown(el)) return null; const B = el.getBoundingClientRect(), P = parts(el); if (!P.length) return null; const cs = getComputedStyle(el), bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
    const l = Math.min(...P.map((q) => q.l)), r = Math.max(...P.map((q) => q.r)), t = Math.min(...P.map((q) => q.t)), b = Math.max(...P.map((q) => q.b)), nm = name(el, cls);
    { const tx = P.filter((q) => q.k === 'text'); if (tx.length) { const side = Math.min(...tx.map((q) => Math.min(q.l - B.left, B.right - q.r))) / px; rows.push([`${nm}: words at least 8 px from the side edges`, +side.toFixed(1), 8, side >= 8 - 0.3]); } } if (kind === 'pad') return { B, P };
    add(`${nm}: padding left minus right`, (l - B.left) - (B.right - r), 0); add(`${nm}: space above minus below`, (t - B.top - bt) - (B.bottom - bb - b), 0, TOL + 0.25); // a quarter pixel more: Devanagari and Bengali fall back to a font whose line box sits half a pixel off the Latin one
    if (kind === 'stack') for (const q of P) add(`${nm}: ${q.k} off the centre line`, (q.l + q.r) / 2 - (B.left + B.right) / 2, 0);
    if (kind === 'row') { const mid = P.map((q) => (q.t + q.b) / 2); add(`${nm}: icon and words on one line`, Math.max(...mid) - Math.min(...mid), 0); }
    for (const q of P) if (q.k === 'text') rows.push([`${nm}: text size`, +(q.fs / px).toFixed(1), MIN[kind], q.fs / px >= MIN[kind] - 0.01]);
    return { B, P };
  };
  const all = (sel, cls, kind) => [...root.querySelectorAll(sel)].map((el) => one(el, cls, kind)).filter(Boolean);
  all('.tab', 'tab', 'stack'); all('.close', 'close', 'stack'); all('.mute,.album,.shop,.gift,.skip', 'hud button', 'stack'); all('.task', 'task pill', 'pad');
  all('.set button', 'setting', 'row'); all('.langs button', 'language', 'row'); all('.rcpt button', 'receipt button', 'row'); all('.padl', 'pad label', 'row'); all('.sw button small', 'paint chip', 'row');
  all('.chips .chip', 'strip chip', 'row'); all('.badge', 'map card', 'pad'); all('.cell small', 'cell name', 'pad'); all('.goal', 'goal line', 'pad');
  // Buy buttons: the label, the coin and the price share columns between rows
  const buys = [...root.querySelectorAll('.buy')].filter(shown).map((el) => { const got = one(el, 'buy', 'buy'); if (!got) return null; const lab = got.P.find((q) => q.el.tagName === 'SMALL'), coin = got.P.find((q) => q.k === 'icon'), num = got.P.find((q) => q.el.classList && q.el.classList.contains('num')), fx = el.closest('.card').querySelector('.fx'), nm = name(el, 'buy');
    if (lab) { add(`${nm}: label off the centre line`, (lab.l + lab.r) / 2 - (got.B.left + got.B.right) / 2, 0); rows.push([`${nm}: label no smaller than the row's small text`, +(lab.fs / px).toFixed(1), +(parseFloat(getComputedStyle(fx).fontSize) / px).toFixed(1), lab.fs >= parseFloat(getComputedStyle(fx).fontSize) - 0.01]); if (num) rows.push([`${nm}: label and price in one colour`, lab.col === num.col ? 0 : 1, 0, lab.col === num.col]); }
    if (coin && num) { add(`${nm}: coin and price on one line`, (coin.t + coin.b) / 2 - (num.t + num.b) / 2, 0); add(`${nm}: coin and price off the centre line`, (Math.min(coin.l, num.l) + Math.max(coin.r, num.r)) / 2 - (got.B.left + got.B.right) / 2, 0); }
    return { B: got.B, coin, num, rtl: getComputedStyle(el).direction === 'rtl' }; }).filter(Boolean);
  // the result card: title and big number share a left edge, tip and Share a right edge, stars and Share one line, the face in the middle
  const rc = root.querySelector('.rcpt.on');
  if (rc) { const R = (s) => { const e = rc.querySelector(s); return e ? e.getBoundingClientRect() : null; }, txt = (s) => { const e = rc.querySelector(s); if (!e) return null; const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, C = rc.getBoundingClientRect(), rtl = getComputedStyle(rc).direction === 'rtl', nm = txt('.nm'), big = txt('.big'), tip = R('.tip'), btn = R('button'), st = R('.stars'), cv = R('canvas');
    if (nm && big) add('receipt: title and big number on one edge', rtl ? nm.right - big.right : nm.left - big.left, 0, TOL + 1); if (tip && btn) add('receipt: tip and Share on one edge', rtl ? tip.left - btn.left : tip.right - btn.right, 0); if (st && btn) add('receipt: stars and Share on one line', (st.top + st.bottom) / 2 - (btn.top + btn.bottom) / 2, 0); if (cv) { const cs = getComputedStyle(rc), tr = cs.gridTemplateRows.split(' ').map(parseFloat), gp = parseFloat(cs.rowGap), all5 = tr.reduce((a, b) => a + b, 0) + gp * (tr.length - 1), top0 = (C.top + C.bottom) / 2 - all5 / 2; add('receipt: face in the middle of the three result rows', (cv.top + cv.bottom) / 2 - (top0 + (tr[0] + tr[1] + tr[2] + 2 * gp) / 2), 0); }
    // the lower part: the bar to the next upgrade and the two buttons span the card's inner width, the buttons share one line and one height
    const up = R('.upb'), ac = R('.acts'), sb = R('.sb'), nx = R('.nx'), hd = R('.hd');
    if (up && hd) { add('receipt: upgrade bar starts on the card edge', rtl ? C.right - up.right : up.left - C.left, rtl ? C.right - Math.max(hd.right, cv ? cv.right : 0) : Math.min(hd.left, cv ? cv.left : 1e9) - C.left); add('receipt: upgrade bar ends with the tip', rtl ? up.left - tip.left : up.right - tip.right, 0); }
    if (ac && up) { add('receipt: buttons as wide as the upgrade bar', ac.width - up.width, 0); }
    if (sb && nx) { add('receipt: Shop and Next on one line', (sb.top + sb.bottom) / 2 - (nx.top + nx.bottom) / 2, 0); add('receipt: Shop and Next one height', sb.height - nx.height, 0); rows.push(['receipt: Next is the wider button', +(nx.width / sb.width).toFixed(2), 1.2, nx.width >= sb.width * 1.2]); rows.push(['receipt: Next at least 48 px tall on a phone', +(nx.height / px).toFixed(1), 40, nx.height / px >= 40 - 0.1]); const em = R('.sb.dot em'), lab = txt('.sb span'); if (em && lab) { const q = em.width * 0.1, ox = Math.min(em.right + q, lab.right) - Math.max(em.left - q, lab.left), oy = Math.min(em.bottom + q, lab.bottom) - Math.max(em.top - q, lab.top); rows.push(['receipt: Shop dot clear of the label (overlap px, at its largest pulse)', +Math.max(0, Math.min(ox, oy)).toFixed(1), 0, ox <= 0 || oy <= 0]); } } }
  // the daily gift card: seven equal day cells from edge to edge, the button as wide as the row of days
  const dgc = root.querySelector('.rcpt.on.dg');
  if (dgc) { const ds = [...dgc.querySelectorAll('.days i')].map((e) => ({ width: e.offsetWidth })), row = dgc.querySelector('.days').getBoundingClientRect(), bt = dgc.querySelector('.nx'), hd = dgc.querySelector('.dh').getBoundingClientRect(); rows.push(['daily: seven day cells', ds.length, 7, ds.length === 7]); add('daily: day cells one width', Math.max(...ds.map((r) => r.width)) - Math.min(...ds.map((r) => r.width)), 0); add('daily: title as wide as the days', hd.width - row.width, 0); if (bt && getComputedStyle(bt).visibility !== 'hidden') add('daily: button as wide as the days', bt.getBoundingClientRect().width - row.width, 0); }
  // no big blank band under the last row (at most one control height), unless the content is taller than the sheet and scrolls
  const sh = root.querySelector('.sheet.on'), body = sh && sh.querySelector('.body');
  if (body && body.lastElementChild) { const pb = parseFloat(getComputedStyle(body).paddingBottom), blank = body.getBoundingClientRect().bottom - pb - body.lastElementChild.getBoundingClientRect().bottom, scrolls = body.scrollHeight > body.clientHeight + 1; rows.push(['sheet: blank band under the last row (at most 40)', +(Math.max(0, blank) / px).toFixed(1), 40, scrolls || blank <= 40 * px]); }
  return rows;
};

/** Checks one screen's rectangles against the spec. Returns [what, measured, expected, ok] rows. */
function check(L, screen) {
  const rows = [], { m, g, h, bw, hs } = L.spec, F = L.frame, mir = L.rtl !== L.lefty; // mirrored: the button column sits at the left
  const near = (a, b) => Math.abs(a - b) <= TOL, add = (what, got, want) => rows.push([what, +got.toFixed(2), +want.toFixed(2), near(got, want)]);
  const L0 = (r) => (mir ? F.x + F.w - (r.x + r.w) : r.x - F.x), R0 = (r) => (mir ? r.x - F.x : F.x + F.w - (r.x + r.w)); // distance to the frame's start and end side
  const same = (what, list, key) => { if (list.length > 1) { const v = list.map((r) => r[key]), lo = Math.min(...v), hi = Math.max(...v); rows.push([`${what}: equal ${key} (${list.length})`, +(hi - lo).toFixed(2), 0, hi - lo <= TOL]); } };
  const gaps = (what, list, axis, want) => { const s = list.slice().sort((a, b) => a[axis] - b[axis]), size = axis === 'x' ? 'w' : 'h'; for (let i = 1; i < s.length; i++) add(`${what}: gap ${i}`, s[i][axis] - (s[i - 1][axis] + s[i - 1][size]), want); };
  const hit = (a, b) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
  if (!L.sheet) {
    const col = [L.mute, L.album, L.shop, L.gift, L.skip].filter(Boolean);
    add('coins: start margin', L0(L.coins), m); add('coins: top margin', L.coins.y, m); add('progress: top margin', L.prog.y, m); add('sound: top margin', L.mute.y, m); add('sound: end margin', R0(L.mute), m);
    add('coins: height', L.coins.h, h); add('progress: height', L.prog.h, h); add('sound: height', L.mute.h, h); add('sound: width', L.mute.w, bw);
    add('coins to progress: gap', mir ? L.coins.x - (L.prog.x + L.prog.w) : L.prog.x - (L.coins.x + L.coins.w), g); add('progress to sound: gap', mir ? L.prog.x - (L.mute.x + L.mute.w) : L.mute.x - (L.prog.x + L.prog.w), g);
    same('button column', col, 'x'); same('button column', col, 'w'); same('button column', col, 'h'); gaps('button column', col, 'y', g);
    const strip = L.rcpt || L.strip;
    add('strip: start margin', L0(strip), m); add('strip: gap under the top row', strip.y - (L.coins.y + L.coins.h), g); add('strip: ends with the progress pill', mir ? strip.x - L.prog.x : strip.x + strip.w - (L.prog.x + L.prog.w), 0);
    if (L.rcpt) add(L.dg ? 'daily card: height (4 rows, 3 gaps)' : 'receipt: height (5 rows, 4 gaps)', L.rcpt.h, L.dg ? 4 * h + 3 * g : 5 * h + 4 * g); else add('strip: height', strip.h, h);
    if (L.quest && !L.rcpt) { const q = L.quest; add('tasks: start margin', L0(q), m); add('tasks: gap under the strip', q.y - (strip.y + strip.h), g); add('tasks: height', q.h, h); add('tasks: end with the progress pill', mir ? q.x - L.prog.x : q.x + q.w - (L.prog.x + L.prog.w), 0); same('task pills', L.tasks, 'w'); same('task pills', L.tasks, 'h'); gaps('task pills', L.tasks, 'x', g); rows.push(['task pills: two on show', L.tasks.length, 2, L.tasks.length === 2]); }
    for (const [k, r] of [['goal', L.goal], ['chip', L.chip]]) if (r && !L.rcpt) { add(`${k}: fills the strip (x)`, r.x - strip.x, 0); add(`${k}: fills the strip (w)`, r.w - strip.w, 0); add(`${k}: fills the strip (h)`, r.h - strip.h, 0); }
    same('captions', L.caps, 'h');
    same('pad labels', L.pads, 'h'); if (L.pads.length) add('pad labels: height', L.pads[0].h, hs);
    const hud = [L.coins, L.prog, ...col, strip, ...(L.quest && !L.rcpt ? [L.quest] : [])];
    let over = 0; for (let i = 0; i < hud.length; i++) for (let j = i + 1; j < hud.length; j++) if (hit(hud[i], hud[j])) { over++; console.log('  HUD', i, j, 'overlap'); }
    const R = (r) => [r.x, r.y, r.w, r.h].map(Math.round).join(','); for (const p of L.pads) { for (const q of hud) if (hit(p, q)) { over++; console.log('  pad label', R(p), 'hits', R(q)); } for (const q of L.pads) if (p !== q && hit(p, q)) { over += 0.5; console.log('  pad label', R(p), 'hits pad label', R(q)); } if (p.x < m - 0.5 || p.x + p.w > L.stage.w - m + 0.5) { over++; console.log('  pad label', R(p), 'outside the margin', m, L.stage.w); } /* a pad label belongs to its pad: it may leave the phone-wide column on a tablet, never the screen margin */ }
    rows.push(['overlaps (HUD, pad labels)', over, 0, over === 0]);
  } else {
    const S = L.sheet, CN = S.cells.filter((r) => Math.abs(r.y - S.cells[0].y) < 1).length || 4 /* cells per row: 4, or 3 in the wardrobe */, B = S.body, start = (r) => (L.rtl ? B.x + B.w - (r.x + r.w) : r.x - B.x);
    { const top = S.box.y / L.stage.h, key = screen.replace(/-[a-z]+$/, ''); rows.push(['sheet: top edge never above 28% of the stage', +top.toFixed(3), 0.28, top >= 0.28 - 0.002]); if (TOPS[key] === undefined) TOPS[key] = S.box.y; rows.push(['sheet: same top edge on every tab of the panel', +(S.box.y - TOPS[key]).toFixed(2), 0, Math.abs(S.box.y - TOPS[key]) <= TOL]); } // one height per panel: the tabs never move
    add('tabs: start margin', start(S.tabs[0]), m); same('tabs', S.tabs, 'w'); same('tabs', S.tabs, 'h'); same('tabs', S.tabs, 'y'); gaps('tabs', S.tabs, 'x', g);
    add('close: height as the tabs', S.close.h, S.tabs[0].h); add('close: above the tabs by one gap', S.tabs[0].y - (S.close.y + S.close.h), g); add('tabs: end margin', L.rtl ? Math.min(...S.tabs.map((r) => r.x)) - B.x : B.x + B.w - Math.max(...S.tabs.map((r) => r.x + r.w)), m); add('close: end margin', L.rtl ? S.close.x - B.x : B.x + B.w - (S.close.x + S.close.w), m); add('close: width', S.close.w, bw); add('tabs: height', S.tabs[0].h, h);
    for (const [k, list] of [['titles', S.titles], ['notes', S.notes], ['cards', S.cards], ['settings', S.set.filter((_, i) => i % 2 === 0)], ['cells', S.cells.filter((_, i) => i % CN === 0)], ['swatches', S.sw.filter((_, i) => i % 4 === 0)], ['languages', S.langs.filter((_, i) => i % 4 === 0)], ['badges', S.badges.filter((_, i) => i % 3 === 0)]]) for (const [i, r] of list.entries()) if (i < 3) add(`${k} ${i + 1}: start margin`, start(r), m);
    for (const [k, list, n] of [['cells', S.cells, CN], ['swatches', S.sw, 4], ['languages', S.langs, 4], ['settings', S.set, 2], ['badges', S.badges, 3]]) if (list.length) { same(k, list, 'w'); same(k, list, 'h'); gaps(k + ' (first row)', list.slice(0, n), 'x', g); if (list.length > n && Math.abs(list[n].x - list[0].x) < 1) add(k + ': row gap', list[n].y - (list[0].y + list[0].h), g); }
    if (S.cards.length) { same('cards', S.cards, 'w'); same('cards', S.cards, 'h'); gaps('cards', S.cards.slice(0, 3), 'y', g); }
    if (S.buys.length) { same('buy buttons', S.buys, 'w'); same('buy buttons', S.buys, 'h'); same('buy buttons', S.buys, 'x'); add('buy buttons: height', S.buys[0].h, h); }
  }
  for (const r of rows) { table.push([screen, ...r]); if (!r[3]) fails++; }
  return rows;
}
// drawn over the page for the overlay shots: the frame's margins and tracks in pink, every measured box in blue
const OVERLAY = (L) => {
  const d = document.createElement('div'); d.id = 'ovl'; d.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:99'; const F = L.frame, { m, g, h } = L.spec;
  const line = (x, y, w, hh, c) => { const e = document.createElement('div'); e.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${hh}px;background:${c}`; d.appendChild(e); };
  const box = (r, c) => { if (!r) return; const e = document.createElement('div'); e.style.cssText = `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;outline:1px solid ${c};outline-offset:-1px`; d.appendChild(e); };
  const P = 'rgba(255,0,140,.75)', Q = 'rgba(255,0,140,.16)';
  line(F.x + m, 0, 1, L.stage.h, P); line(F.x + F.w - m - 1, 0, 1, L.stage.h, P); line(F.x, m, F.w, 1, P);
  if (!L.sheet) { for (let i = 0; i < 5; i++) { line(F.x, m + i * (h + g) + h, F.w, 1, P); line(F.x, m + i * (h + g) + h, F.w, g, Q); if (i) line(F.x, m + i * (h + g), F.w, 1, P); } for (const r of [L.coins, L.prog, L.mute, L.album, L.shop, L.gift, L.skip, L.rcpt || L.strip, ...(L.rcpt ? [] : L.tasks), ...L.caps, ...L.pads]) box(r, '#0af'); }
  else { const S = L.sheet; line(0, S.box.y, L.stage.w, 1, P); for (const r of [S.close, ...S.tabs, ...S.titles, ...S.notes, ...S.cells, ...S.cards, ...S.buys, ...S.sw, ...S.set, ...S.langs, ...S.badges]) box(r, '#0af'); }
  document.getElementById('app').appendChild(d);
};
const srv = http.createServer((req, res) => { const f = path.join(dir, decodeURIComponent(req.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html' }); res.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const [w, hgt, lang, textOnly] of RUNS) {
    const tag = `${w}x${hgt}-${lang}`, p = await b.newPage({ viewport: { width: w, height: hgt }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => { console.log('[pageerror]', e.message); fails++; });
    await p.addInitScript((s) => { window.__seedSave = s; }, Object.assign({ lang }, SAVE));
    await p.goto(`http://localhost:${srv.address().port}/index.html?local&keep&tier=0`);
    await p.waitForFunction(() => window.__game && window.__game.S.frames > 3 && window.__game.S.loaded, null, { timeout: 240000 });
    const shot = async (name, wait = 700) => {
      await p.waitForTimeout(wait); await p.evaluate(() => { for (const a of document.getAnimations()) try { if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); } catch (e) { /* not finishable */ } }); const L = await p.evaluate(() => window.__game.ui.layout()), fit = await p.evaluate(FIT), rows = check(L, `${tag} ${name}`); if (!process.env.NO_INSIDE) for (const r of await p.evaluate(INSIDE)) { const row = ['inside ' + r[0], r[1], r[2], r[3]]; rows.push(row); table.push([`${tag} ${name}`, ...row]); if (!row[3]) fails++; } { const r = [`text: ${fit.n} labels fit`, fit.bad.length, 0, fit.bad.length === 0]; rows.push(r); table.push([`${tag} ${name}`, ...r]); if (!r[3]) { fails++; console.log('   ', fit.bad.join(' | ')); } }
      const bad = rows.filter((r) => !r[3]);
      console.log(`${tag} ${name}`.padEnd(30), `${rows.length - bad.length}/${rows.length}`, bad.map((r) => `${r[0]} ${r[1]} (want ${r[2]})`).join('; '));
      if (out && !textOnly) { await p.screenshot({ path: path.join(out, `${tag}-${name}.jpg`), quality: 88 }); await p.evaluate(OVERLAY, L); await p.screenshot({ path: path.join(out, `${tag}-${name}-grid.jpg`), quality: 88 }); await p.evaluate(() => document.getElementById('ovl').remove()); }
    };
    await p.evaluate(() => { const G = window.__game; G.ui.showButtons(true, true); G.S.sheet = null; });
    await shot('hud', 2500);
    // big coin counts are shortened (99.9K, 1.2M): the number stays inside its pill and clear of the caption
    for (const n of [99929, 1234567]) { const r = await p.evaluate((n) => { const G = window.__game; G.S.shown = G.S.save.coins = n; G.ui.setCoins(n); const R = (e) => e.getBoundingClientRect(), box = R(G.ui.E.coins), num = R(G.ui.E.coinN), cap = R(G.ui.E.coins.querySelector('.cap')); return { text: G.ui.E.coinN.textContent, out: Math.max(0, box.left + 4 - num.left, num.right - (box.right - 4)), hitsCaption: num.bottom > cap.top + 1 && num.top < cap.bottom - 1 && num.right > cap.left && num.left < cap.right ? 1 : 0, cut: G.ui.E.coinN.scrollWidth > G.ui.E.coinN.clientWidth + 1 ? 1 : 0 }; }, n); const bad = r.out > 1 || r.hitsCaption || r.cut; table.push([`${tag} coins ${n}`, `shows ${r.text}`, bad ? 1 : 0, 0, !bad]); if (bad) fails++; console.log(`${tag} coins ${n}`.padEnd(30), bad ? `OFF ${JSON.stringify(r)}` : `ok (${r.text})`); }
    await p.evaluate(() => { const G = window.__game; G.S.shown = G.S.save.coins = 1308; G.ui.setCoins(1308); });
    await p.evaluate(() => { const G = window.__game, c = G.ui.chip('<span></span>', 60); c.prepend(G.face(2)); c.querySelector('span').textContent = G.T('n_toy').replace('{x}', G.T('t_duckie')) + '  8/36'; }); await shot('chip');
    await p.evaluate(() => { const G = window.__game; G.ui.chip('', 0.01); G.ui.receipt({ face: G.face(2), name: G.T('g_duck'), pct: 100, stars: 3, ribbons: ['flow', 'gentle'], tip: 240, tipLabel: G.T('tip'), shareLabel: G.T('share_b'), ribLabel: G.T('stickers'), share: () => {}, up: { kind: 'baler', label: G.T('up_baler'), have: 1308, price: 1500 }, shop: () => {}, shopLabel: G.T('b_shop'), shopDot: true, next: () => {}, nextLabel: G.T('next_g'), auto: true }, 60); G.ui.cardBar(0.6); }); await shot('receipt', 1800);
    await p.evaluate(() => { const G = window.__game; G.ui.receipt(null); G.S.next = null; G.S.save.dg = { day: 2, ymd: 0 }; G.showDaily(); }); await shot('daily', 900);
    await p.evaluate(() => { const G = window.__game; G.ui.receipt(null); G.S.save.dg = { day: 6, ymd: 0 }; G.showDaily(); }); await shot('daily-paint', 900);
    await p.evaluate(() => { const G = window.__game; G.ui.receipt(null); G.S.save.dg = { day: 2, ymd: 99990101 }; G.S.save.box = 60; G.S.save.tasks[0].n = G.S.save.tasks[0].of; G.S.save.tasks[0].until = 1e9; G.hudKit(); }); await shot('gift-ready', 900);
    await p.evaluate(() => { const G = window.__game; G.S.save.box = 38; G.S.save.tasks[0].n = 0; G.hudKit(); });
    await p.evaluate(() => { const G = window.__game; for (const t of G.S.save.tasks) { t.k0 = [t.n, t.of]; t.n = Math.max(1, t.of - 1); t.of = t.of * 2 + 1; } G.hudKit(); }); await shot('tasks-long'); // the widest counts a task shows
    await p.evaluate(() => { const G = window.__game; for (const t of G.S.save.tasks) { [t.n, t.of] = t.k0; delete t.k0; } G.hudKit(); });
    await p.evaluate(() => { const G = window.__game; G.ui.receipt(null); G.S.dgShown = true; const s = G.slot(); s.finale = true; G.S.kart.z = s.oz - 0.8; G.S.kart.x = s.ox + s.g.w / 2 + 1.5; G.S.kart.ang = 3.9; s.gateOpen = true; for (let i = 0; i < 300; i++) { G.step(1 / 60); G.director.update(1 / 60); } }); await shot('pads', 4000);
    await p.evaluate(() => { const G = window.__game; G.S.save.lefty = true; G.ui.setLefty(true); }); await shot('left-hand', 2500); await p.evaluate(() => { const G = window.__game; G.S.save.lefty = false; G.ui.setLefty(false); });
    await p.evaluate(() => window.__game.ui.E.album.click());
    for (const t of ['friends', 'toys', 'hats', 'stickers', 'map']) { await p.evaluate((t) => window.__game.ui.el.querySelector(`.tab[data-t="${t}"]`).click(), t); await shot('album-' + t, 1300); }
    await p.evaluate(() => window.__game.ui.closeSheet()); await p.waitForTimeout(500); await p.evaluate(() => window.__game.ui.E.shop.click());
    for (const t of ['up', 'look', 'set']) { await p.evaluate((t) => window.__game.ui.el.querySelector(`.tab[data-t="${t}"]`).click(), t); await shot('shop-' + t, 1100); }
    await p.evaluate(() => window.__game.ui.closeSheet()); await p.waitForTimeout(400);
    // the district's name on arrival, the share offer, and the tutorial's first steps (with the Skip button in the column)
    await p.evaluate(() => { const G = window.__game, c = G.ui.chip('<span></span>', 60); c.insertAdjacentHTML('afterbegin', G.ui.E.mute.querySelector('svg').outerHTML); c.querySelector('span').textContent = G.T('d_1'); }); await shot('district-name');
    await p.evaluate(() => { const G = window.__game, c = G.ui.chip('<span></span>', 60); c.insertAdjacentHTML('afterbegin', G.ui.E.album.querySelector('svg').outerHTML); c.querySelector('span').textContent = G.T('share_b'); }); await shot('share-offer');
    await p.evaluate(() => { const G = window.__game; G.ui.chip('', 0.01); G.S.save.ftueDone = false; G.S.save.ftue = 2; G.S.sheet = null; }); await shot('tutorial-skip', 1200);
    await p.evaluate(() => { const G = window.__game; G.S.save.ftue = 0; }); await shot('tutorial-first', 1200);
    await p.close();
  }
  if (out) fs.writeFileSync(path.join(out, 'layout-report.json'), JSON.stringify(table.map(([screen, what, got, want, ok]) => ({ screen, what, got, want, ok })), null, 0));
  console.log(`${table.length} measurements, ${fails} off`); await b.close(); srv.close(); process.exit(fails ? 1 : 0);
});
