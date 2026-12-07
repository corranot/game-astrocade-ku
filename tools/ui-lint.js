#!/usr/bin/env node
// UI lint gate: loads a game folder in Chromium for every language x phone size and measures the DOM HUD for the
// layout defects the owner keeps finding by eye (docs/aaa-look-and-feel-stack.md rec #1, lessons 187-190,
// docs/owner-complaints-checklist.md). Plain DOM + one screenshot per check; no new dependency (Playwright only).
//
//   FAIL clip      text ink (real glyph box from measureText, so Hindi/Bengali matras count) is cut by an
//                  overflow:hidden/clip box, an ellipsis, or the screen edge
//   FAIL overlap   another painted element (badge, pill, button, panel) sits on top of a text line
//   FAIL tap       an interactive element is smaller than 24x24 CSS px (WCAG 2.2 SC 2.5.8 minimum)
//   FAIL contrast  text vs the pixels around it is below 3:1 (counts a text-shadow / stroke outline)
//   FAIL deadband  a single flat colour fills >= 24 px at the top or bottom of the screen (or the whole screen)
//   FAIL canvas    a window.__uiBoxes() box with text wider than it or overlapping another, or a fitCanvasText() box
//                  (window.__kitCanvasBoxes) the text could not shrink into
//   WARN tap-44    interactive element under 44x44 (Apple HIG; Material asks 48 dp)
//   WARN contrast  below WCAG AA for its size (4.5:1, or 3:1 at >= 24 px / >= 18.66 px bold)
//   WARN grid      a fixed/absolute HUD control's gap to the nearest screen edge (after safe area) is off the 8 px grid
//
// Canvas text is read three ways: every fillText/strokeText on an on-screen canvas (off canvas or overlapping), the
// boxes tools/kit/hud-tactile.js fitCanvasText() records in window.__kitCanvasBoxes, and a game's own hook: window.__uiBoxes = () => [{ text, x, y, w, h, textW }]
// (CSS px, textW from ctx.measureText) so its drawn labels and signs are checked too (lesson 190).
//
// Usage: node tools/ui-lint.js <game dir> [out dir]          exits 1 on any FAIL
//        node tools/ui-lint.js --self-test                   runs tools/fixtures/ui-lint/*.html
// Env:   LANGS=en,id,ar,es,fr,vi,hi,bn  SIZES=360x640,360x780,412x915  WAIT=7000 (ms after load)  PAR=3 (parallel pages)
//        HOST=1: Astrocade host stub (window.lib, gameConfig, run('play')); for a pulled game with no local start
//        FLOW=<file.js>: module.exports = async (A) => { await A.tap(180, 600); await A.check('play'); }
//        Default flow: check 'start' after WAIT, tap the centre once, wait 2.5 s, check 'tap'.
// Output: <out>/findings.json, <out>/summary.md, and a 2x crop JPG of every distinct FAIL (<out>/crops/).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');

const LANGS = (process.env.LANGS || 'en,id,ar,es,fr,vi,hi,bn').split(',');
const SIZES = (process.env.SIZES || '360x640,360x780,412x915').split(',').map((s) => s.split('x').map(Number));
const WAIT = +(process.env.WAIT || 7000), PAR = +(process.env.PAR || 3);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml' };

/** Serves a folder on a free local port. */
function serve(dir) {
  const srv = http.createServer((q, r) => {
    const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); } });
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

/** In-page measurement. Returns DOM findings plus text boxes for the contrast pass. Runs in the game page. */
function measure() {
  const VW = innerWidth, VH = innerHeight, out = [], texts = [];
  const st = document.createElement('style'); st.textContent = '*{pointer-events:auto!important}'; document.head.appendChild(st);
  const cs = (e) => getComputedStyle(e);
  const opa = (e) => { let o = 1; for (; e && e.nodeType === 1; e = e.parentElement) { const s = cs(e); if (s.display === 'none' || s.visibility === 'hidden') return 0; o *= +s.opacity; } return o; };
  const desc = (e) => { const p = []; for (let i = 0; e && e.nodeType === 1 && i < 3; e = e.parentElement, i++) p.unshift(e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); return p.join('>'); };
  const R = (r) => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.right - r.left), h: Math.round(r.bottom - r.top) });
  const rgba = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  const paints = (e) => { const s = cs(e); const bg = rgba(s.backgroundColor);
    if ((s.maskImage && s.maskImage !== 'none') || (s.webkitMaskImage && s.webkitMaskImage !== 'none') || s.clipPath !== 'none') return false; // shaped (rings, cutouts): the box is not the paint
    return /^(IMG|SVG|svg|VIDEO|PICTURE)$/.test(e.tagName) || (bg && bg[3] >= 0.25) || s.backgroundImage !== 'none' || [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()); };
  const ctx = document.createElement('canvas').getContext('2d');
  const scrollAx = (v) => v === 'auto' || v === 'scroll';
  /** Elements whose overflow clips e: follows the containing-block chain (absolute skips unpositioned parents). */
  function clippers(e) {
    const res = [], own = cs(e); let cur = e;
    if (own.overflowX !== 'visible' || own.overflowY !== 'visible') res.push({ el: e, s: own });
    while (cur && cur !== document.documentElement) {
      const s = cs(cur); let p;
      if (s.position === 'fixed') break;
      if (s.position === 'absolute') { p = cur.parentElement; while (p && p !== document.documentElement && cs(p).position === 'static' && cs(p).transform === 'none') p = p.parentElement; }
      else p = cur.parentElement;
      if (!p || p === document.documentElement || p === document.body) break;
      const ps = cs(p);
      if (ps.overflowX !== 'visible' || ps.overflowY !== 'visible') res.push({ el: p, s: ps });
      cur = p;
    }
    return res;
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seenOwner = new Set();
  for (let n; (n = walker.nextNode());) {
    const txt = n.nodeValue.trim(), el = n.parentElement;
    if (!txt || !el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE)$/.test(el.tagName) || !/[\p{L}\p{N}]/u.test(txt)) continue;
    const o = opa(el); if (o < 0.6) continue; // hidden or mid-fade
    const s = cs(el), rg = document.createRange(); rg.selectNodeContents(n);
    const lines = [...rg.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
    if (!lines.length) continue;
    ctx.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const m = ctx.measureText(txt), fA = m.fontBoundingBoxAscent, fD = m.fontBoundingBoxDescent;
    const label = txt.slice(0, 40), who = desc(el), fsz = parseFloat(s.fontSize);
    // ink box per line: the range rect is the font's em box; glyphs (matras, accents) may stick out of it
    const ink = lines.map((r) => { const k = r.height / (fA + fD || r.height);
      return { left: r.left, right: r.right, top: r.top + (fA - m.actualBoundingBoxAscent) * k, bottom: r.top + (fA + m.actualBoundingBoxDescent) * k }; });
    const U = ink.reduce((a, r) => ({ left: Math.min(a.left, r.left), right: Math.max(a.right, r.right), top: Math.min(a.top, r.top), bottom: Math.max(a.bottom, r.bottom) }));
    if (U.right <= 0 || U.left >= VW || U.bottom <= 0 || U.top >= VH) continue; // fully off screen: parked, not shown
    // clip by an overflow box
    let clipped = null;
    for (const { el: c, s: q } of clippers(el)) {
      const b = c.getBoundingClientRect(), bl = parseFloat(q.borderLeftWidth), bt = parseFloat(q.borderTopWidth);
      const box = { left: b.left + bl, top: b.top + bt, right: b.left + bl + c.clientWidth, bottom: b.top + bt + c.clientHeight };
      if (U.right <= box.left || U.left >= box.right || U.bottom <= box.top || U.top >= box.bottom) { clipped = 'hidden'; break; } // scrolled away
      const cx = !scrollAx(q.overflowX) && q.overflowX !== 'visible', cy = !scrollAx(q.overflowY) && q.overflowY !== 'visible';
      const dx = cx ? Math.max(box.left - U.left, U.right - box.right) : 0, dy = cy ? Math.max(box.top - U.top, U.bottom - box.bottom) : 0;
      if (dx > 1 || dy > 1) { const cid = c.dataset.uilClip || (c.dataset.uilClip = String(Math.random()).slice(2, 10));
        clipped = { by: desc(c), dx: Math.round(dx), dy: Math.round(dy), cid, box: { x: box.left, y: box.top, w: box.right - box.left, h: box.bottom - box.top } }; break; }
    }
    if (clipped === 'hidden') continue;
    if (clipped) out.push({ level: 'FAIL', rule: 'clip', who, text: label, rect: R(U), box: clipped.box, cid: clipped.cid, msg: `cut by ${clipped.by} (${clipped.dx}px x, ${clipped.dy}px y)` });
    else if (s.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push({ level: 'FAIL', rule: 'clip', who, text: label, rect: R(U), msg: 'ellipsis: text truncated' });
    else { const dx = Math.max(-U.left, U.right - VW), dy = Math.max(-U.top, U.bottom - VH);
      if (dx > 1 || dy > 1) out.push({ level: 'FAIL', rule: 'clip', who, text: label, rect: R(U), msg: `off screen (${Math.round(Math.max(dx, 0))}px x, ${Math.round(Math.max(dy, 0))}px y)` }); }
    // something painted on top of the text
    const vis = { left: Math.max(U.left, 0), right: Math.min(U.right, VW), top: Math.max(U.top, 0), bottom: Math.min(U.bottom, VH) };
    for (const L of ink) {
      const y = Math.min(Math.max((L.top + L.bottom) / 2, 0), VH - 1), hit = [];
      const step = Math.max(4, (L.right - L.left) / 24);
      for (let xx = L.left + 2; xx < L.right - 1 && !hit.length; xx += step) {
        const x = Math.min(Math.max(xx, 0), VW - 1);
        for (const e of document.elementsFromPoint(x, y)) {
          if (e === el || el.contains(e) || e.contains(el)) break;
          const r = e.getBoundingClientRect();
          if (r.width * r.height > 0.6 * VW * VH || e.tagName === 'CANVAS' || opa(e) < 0.3 || !paints(e)) continue;
          hit.push(e); break;
        }
      }
      if (hit.length) { const e = hit[0]; out.push({ level: 'FAIL', rule: 'overlap', who, text: label, rect: R(vis), msg: `covered by ${desc(e)}${e.textContent.trim() ? ' "' + e.textContent.trim().slice(0, 20) + '"' : ''}` }); break; }
    }
    // contrast input (one per owner element, first line)
    if (!seenOwner.has(el)) { seenOwner.add(el);
      const col = rgba(s.color), sh = [...(s.textShadow || '').matchAll(/rgba?\([^)]+\)/g)].map((x) => rgba(x[0]));
      const stroke = parseFloat(s.webkitTextStrokeWidth) > 0 ? rgba(s.webkitTextStrokeColor) : null;
      if (col && col[3] > 0) texts.push({ tid: (el.dataset.uilT = String(texts.length)), at: [lines[0].left, lines[0].top], who, text: label, rect: R({ left: lines[0].left - 3, right: lines[0].right + 3, top: lines[0].top - 2, bottom: lines[0].bottom + 2 }), color: col, alpha: col[3] * o, outline: [...sh, stroke].filter((c) => c && c[3] >= 0.5), size: fsz, bold: +s.fontWeight >= 700 });
    }
  }
  // tap targets and grid
  const safe = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.appendChild(d); const q = cs(d); const r = ['Top', 'Right', 'Bottom', 'Left'].map((k) => parseFloat(q['padding' + k]) || 0); d.remove(); return r; })();
  const inter = [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button],[onclick],[data-action]')]
    .concat([...document.querySelectorAll('body *')].filter((e) => cs(e).cursor === 'pointer'));
  const isI = new Set(inter);
  for (const e of isI) {
    if (e.disabled || opa(e) < 0.6) continue;
    let up = e.parentElement, nested = false; for (; up; up = up.parentElement) if (isI.has(up)) { nested = true; break; }
    if (nested) continue; // the outer control is the target
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.right <= 0 || r.left >= VW || r.bottom <= 0 || r.top >= VH) continue;
    const mn = Math.min(r.width, r.height), who = desc(e), label = (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30);
    if (mn < 24) out.push({ level: 'FAIL', rule: 'tap', who, text: label, rect: R(r), msg: `${Math.round(r.width)}x${Math.round(r.height)} px < 24 px` });
    else if (mn < 44) out.push({ level: 'WARN', rule: 'tap-44', who, text: label, rect: R(r), msg: `${Math.round(r.width)}x${Math.round(r.height)} px < 44 px` });
    const p = cs(e).position;
    if (p === 'fixed' || p === 'absolute') {
      const gaps = [['top', r.top - safe[0]], ['right', VW - r.right - safe[1]], ['bottom', VH - r.bottom - safe[2]], ['left', r.left - safe[3]]].filter(([, g]) => g >= 0 && g < 80);
      for (const [side, g] of gaps) { const off = g % 8; if (off > 1 && off < 7) out.push({ level: 'WARN', rule: 'grid', who, text: label, rect: R(r), msg: `${side} gap ${g.toFixed(1)} px is off the 8 px grid` }); }
    }
  }
  // tools/kit/hud-tactile.js fitCanvasText() boxes: text that could not shrink into its box
  for (const k of (Array.isArray(window.__kitCanvasBoxes) ? window.__kitCanvasBoxes : [])) {
    if (k.width > k.maxW + 1 || k.height > k.maxH + 1) out.push({ level: 'FAIL', rule: 'canvas', who: 'kit:' + k.id, text: String(k.text).slice(0, 40), msg: `fitCanvasText ${Math.round(k.width)}x${Math.round(k.height)} in a ${Math.round(k.maxW)}x${Math.round(k.maxH)} box at ${k.fontSize}px` });
  }
  // canvas-drawn text boxes from the game's own hook
  if (typeof window.__uiBoxes === 'function') {
    let bx = []; try { bx = window.__uiBoxes() || []; } catch (e) { out.push({ level: 'FAIL', rule: 'canvas', who: '__uiBoxes', text: '', msg: 'hook threw: ' + e.message }); }
    bx.forEach((b, i) => {
      const rect = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.w), h: Math.round(b.h) };
      if (b.textW > b.w + 1) out.push({ level: 'FAIL', rule: 'canvas', who: 'canvas', text: String(b.text).slice(0, 40), rect, msg: `drawn text ${Math.round(b.textW)} px in a ${Math.round(b.w)} px box` });
      for (const c of bx.slice(i + 1)) if (b.x < c.x + c.w - 1 && c.x < b.x + b.w - 1 && b.y < c.y + c.h - 1 && c.y < b.y + b.h - 1) out.push({ level: 'FAIL', rule: 'canvas', who: 'canvas', text: String(b.text).slice(0, 40), rect, msg: `overlaps drawn "${String(c.text).slice(0, 20)}"` });
    });
  }
  // canvas text drawn in the last frames (recorded by the init script): off its on-screen canvas, or on another label
  const boxes = [], seenD = new Set();
  for (const d of window.__uilDraws || []) {
    const cr = d.c.getBoundingClientRect(); if (!cr.width || !d.c.width || opa(d.c) < 0.6) continue;
    const sx = cr.width / d.c.width, sy = cr.height / d.c.height, [a, b, c, dd, e, f] = d.t;
    const pts = [[d.x - d.l, d.y - d.a], [d.x + d.r, d.y - d.a], [d.x - d.l, d.y + d.d], [d.x + d.r, d.y + d.d]].map(([x, y]) => [cr.left + (a * x + c * y + e) * sx, cr.top + (b * x + dd * y + f) * sy]);
    const bx = { left: Math.min(...pts.map((q) => q[0])), right: Math.max(...pts.map((q) => q[0])), top: Math.min(...pts.map((q) => q[1])), bottom: Math.max(...pts.map((q) => q[1])) };
    const key = d.str + '|' + Math.round(bx.left) + '|' + Math.round(bx.top); if (seenD.has(key) || !/[\p{L}\p{N}]/u.test(d.str)) continue; seenD.add(key);
    if (bx.right <= 0 || bx.left >= VW || bx.bottom <= 0 || bx.top >= VH) continue;
    boxes.push({ ...bx, str: d.str });
    const vis = { left: Math.max(cr.left, 0), right: Math.min(cr.right, VW), top: Math.max(cr.top, 0), bottom: Math.min(cr.bottom, VH) };
    const dx = Math.max(vis.left - bx.left, bx.right - vis.right), dy = Math.max(vis.top - bx.top, bx.bottom - vis.bottom);
    if (dx > 1 || dy > 1) out.push({ level: 'FAIL', rule: 'clip', who: 'canvas', text: d.str.slice(0, 40), rect: R(bx), msg: `drawn text off the visible canvas (${Math.round(Math.max(dx, 0))}px x, ${Math.round(Math.max(dy, 0))}px y)` });
    if (d.mw && d.w > d.mw + 1) out.push({ level: 'WARN', rule: 'squash', who: 'canvas', text: d.str.slice(0, 40), rect: R(bx), msg: `squeezed ${Math.round(d.w)} -> ${Math.round(d.mw)} px by maxWidth` });
  }
  boxes.forEach((q, i) => { for (const o of boxes.slice(i + 1)) {
    if (o.str === q.str) continue;
    const ix = Math.min(q.right, o.right) - Math.max(q.left, o.left), iy = Math.min(q.bottom, o.bottom) - Math.max(q.top, o.top);
    if (ix > 2 && iy > 2 && ix * iy > 0.15 * Math.min((q.right - q.left) * (q.bottom - q.top), (o.right - o.left) * (o.bottom - o.top)))
      out.push({ level: 'FAIL', rule: 'overlap', who: 'canvas', text: q.str.slice(0, 40), rect: R(q), msg: `drawn over "${o.str.slice(0, 20)}"` });
  } });
  st.remove();
  return { out, texts, vw: VW, vh: VH, nDom: seenOwner.size, nCanvas: boxes.length };
}

/** Pixel pass in a blank page: contrast against a ring of pixels around each text box, and flat dead bands. */
function pixels({ png, texts, vw, vh }) {
  return new Promise((ok) => { const im = new Image(); im.onload = () => {
    const c = document.createElement('canvas'); c.width = vw; c.height = vh; const g = c.getContext('2d'); g.drawImage(im, 0, 0, vw, vh);
    const D = g.getImageData(0, 0, vw, vh).data, px = (x, y) => { const i = (y * vw + x) * 4; return [D[i], D[i + 1], D[i + 2]]; };
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const mix = (fg, a, bg) => fg.slice(0, 3).map((v, i) => v * a + bg[i] * (1 - a));
    const out = [];
    for (const t of texts) {
      // background = the pixels inside the text box that are not the text colour (the pill or world behind it)
      const r = t.rect, ring = [], tc = t.color, far = (q) => Math.abs(q[0] - tc[0]) + Math.abs(q[1] - tc[1]) + Math.abs(q[2] - tc[2]) > 24;
      for (let y = Math.max(0, r.y); y < Math.min(vh, r.y + r.h); y++) for (let x = Math.max(0, r.x); x < Math.min(vw, r.x + r.w); x++) { const q = px(x, y); if (far(q)) ring.push(q); }
      if (ring.length < 12) continue;
      const bins = new Map(); for (const q of ring) { const k = (q[0] >> 4) * 256 + (q[1] >> 4) * 16 + (q[2] >> 4); const e = bins.get(k) || [0, 0, 0, 0]; e[0] += q[0]; e[1] += q[1]; e[2] += q[2]; e[3]++; bins.set(k, e); }
      const top = [...bins.values()].sort((a, b) => b[3] - a[3])[0], bg = [top[0] / top[3], top[1] / top[3], top[2] / top[3]]; // the most common colour
      const fg = mix(t.color, Math.min(1, t.alpha), bg);
      let cr = ratio(fg, bg); for (const o of t.outline) cr = Math.max(cr, Math.min(ratio(fg, o.slice(0, 3)), 21));
      const large = t.size >= 24 || (t.size >= 18.66 && t.bold), aa = large ? 3 : 4.5;
      if (cr < 3) out.push({ level: 'FAIL', rule: 'contrast', who: t.who, text: t.text, rect: r, msg: `${cr.toFixed(2)}:1 (< 3:1)` });
      else if (cr < aa) out.push({ level: 'WARN', rule: 'contrast', who: t.who, text: t.text, rect: r, msg: `${cr.toFixed(2)}:1 (< ${aa}:1 AA)` });
    }
    const flat = (y, ref) => { for (let x = 0; x < vw; x += 2) { const p = px(x, y); if (Math.abs(p[0] - ref[0]) > 6 || Math.abs(p[1] - ref[1]) > 6 || Math.abs(p[2] - ref[2]) > 6) return false; } return true; };
    for (const [side, y0, dy] of [['top', 0, 1], ['bottom', vh - 1, -1]]) {
      const ref = px(vw >> 1, y0); let n = 0; for (let y = y0; y >= 0 && y < vh && flat(y, ref); y += dy) n++;
      if (n >= vh - 1) { out.push({ level: 'FAIL', rule: 'deadband', who: 'screen', text: '', rect: { x: 0, y: 0, w: vw, h: vh }, msg: `whole screen is one flat colour rgb(${ref})` }); break; }
      if (n >= 24) out.push({ level: 'FAIL', rule: 'deadband', who: 'screen', text: '', rect: { x: 0, y: side === 'top' ? 0 : vh - n, w: vw, h: n }, msg: `${n} px flat rgb(${ref}) band at the ${side}` });
    }
    ok(out);
  }; im.src = 'data:image/png;base64,' + png; });
}

/** Counts pixels outside the clip box that change when overflow is lifted (a vs b) but not between a and c. */
function cutPixels({ a, b, c, clip, box }) {
  const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = clip.width; cv.height = clip.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, clip.width, clip.height); ok(g.getImageData(0, 0, clip.width, clip.height).data); }; im.src = 'data:image/png;base64,' + src; });
  return Promise.all([load(a), load(b), load(c)]).then(([A, B, C]) => {
    let n = 0;
    for (let y = 0; y < clip.height; y++) for (let x = 0; x < clip.width; x++) {
      const X = clip.x + x + 0.5, Y = clip.y + y + 0.5;
      if (X >= box.x && X <= box.x + box.w && Y >= box.y && Y <= box.y + box.h) continue; // inside the clip box
      const i = (y * clip.width + x) * 4, d = (P, Q) => Math.abs(P[i] - Q[i]) + Math.abs(P[i + 1] - Q[i + 1]) + Math.abs(P[i + 2] - Q[i + 2]);
      if (d(A, B) > 60 && d(C, B) > 60 && d(A, C) < 30) n++;
    }
    return n;
  });
}

/** One language x size run. Returns findings tagged with lang, size and check name. */
async function run(browser, base, lang, [w, h], flow, cropDir, crops, opts) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: lang });
  await ctx.addInitScript(() => {
    const C = CanvasRenderingContext2D.prototype; window.__uilDraws = []; window.__kitCanvasBoxes = [];
    for (const k of ['fillText', 'strokeText']) { const f = C[k]; C[k] = function (str, x, y, mw) {
      try { const c = this.canvas; if (window.__uilDraws.length < 400 && c && c.isConnected) { const m = this.measureText(String(str)), t = this.getTransform();
        window.__uilDraws.push({ c, str: String(str), x, y, mw, t: [t.a, t.b, t.c, t.d, t.e, t.f], l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent, w: m.width }); } } catch (e) { }
      return f.apply(this, arguments); }; }
  });
  // host stub: a game made by the Astrocade editor (window.run + window.lib, assets in asset_map.json) has no local
  // start. HOST=1 gives it a lib whose getAsset reads asset_map.json, empty saves,
  // no-op calls for the rest, window.gameConfig from game_config.json, then calls window.run('play') after load.
  if (opts.host) await ctx.addInitScript(() => {
    if (window !== top) return;
    const get = (f) => { try { const x = new XMLHttpRequest(); x.open('GET', '/' + f, false); x.send(); return x.status === 200 ? JSON.parse(x.responseText) : {}; } catch (e) { return {}; } };
    const assets = get('asset_map.json'); window.gameConfig = window.gameConfig || get('game_config.json');
    const known = { getAsset: (id) => assets[id] || null, getAssets: () => assets, getUserGameState: async () => ({ state: null }), loadUserGameState: async () => null,
      saveUserGameState: async () => ({ success: true }), getLeaderboard: async () => ({ entries: [] }), getLeaderboardEntries: async () => [], log: () => {} };
    window.lib = new Proxy(known, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? () => Promise.resolve(null) : undefined) });
    addEventListener('load', () => setTimeout(() => { if (typeof window.run === 'function') window.run('play'); }, 300));
  });
  const p = await ctx.newPage(), blank = await ctx.newPage(), errs = [], found = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  const tag = `${lang} ${w}x${h}`, cover = { dom: 0, canvas: 0 };
  const A = {
    page: p, lang, size: [w, h], wait: (ms) => p.waitForTimeout(ms),
    tap: async (x, y) => { await p.touchscreen.tap(x, y); await p.waitForTimeout(80); },
    probe: (f, a) => p.evaluate(f, a),
    check: async (name) => {
      await p.evaluate(() => new Promise((ok) => { window.__uilDraws = []; if (Array.isArray(window.__kitCanvasBoxes)) window.__kitCanvasBoxes.length = 0; requestAnimationFrame(() => requestAnimationFrame(ok)); }));
      // hold the game's frame loop while this check measures and shoots: a canvas game redrawing every frame on a slow
      // runner can starve the compositor so page.screenshot never gets a frame (30 s timeout); held, the measured frame
      // is also exactly the shot frame. Released (queued callbacks run) before the flow continues.
      await p.evaluate(() => { if (window.__uilHold) return; const q = [], raf = window.requestAnimationFrame; window.__uilHold = { raf, q }; window.requestAnimationFrame = (cb) => { q.push(cb); return -q.length; }; });
      try {
      const m = await p.evaluate(measure);
      cover.dom += m.nDom; cover.canvas += m.nCanvas;
      const png = (await p.screenshot({ scale: 'css', type: 'png' })).toString('base64');
      // text that moved between the measure and the shot (world-anchored tags, tweens) is not sampled for contrast
      const still = await p.evaluate((ts) => ts.map((t) => { const e = document.querySelector(`[data-uil-t="${t.tid}"]`); if (!e) return false;
        const rg = document.createRange(); rg.selectNodeContents(e); const r = rg.getClientRects()[0]; return !!r && Math.abs(r.left - t.at[0]) < 1.5 && Math.abs(r.top - t.at[1]) < 1.5; }), m.texts);
      const px = await blank.evaluate(pixels, { png, texts: m.texts.filter((t, i) => still[i]), vw: m.vw, vh: m.vh });
      // a measured clip is confirmed by pixels: shots with the clipper's overflow on, off, on again; ink that only
      // appears with overflow visible, outside the clip box, is cut text (the 3rd shot rejects animation noise)
      for (const f of m.out.filter((q) => q.cid)) {
        const r = f.rect, clip = { x: Math.max(0, r.x - 2), y: Math.max(0, r.y - 2), width: Math.min(w, r.x + r.w + 2) - Math.max(0, r.x - 2), height: Math.min(h, r.y + r.h + 2) - Math.max(0, r.y - 2) };
        if (clip.width < 1 || clip.height < 1) { f.drop = true; continue; }
        const sel = `[data-uil-clip="${f.cid}"]`, shot = async () => (await p.screenshot({ scale: 'css', type: 'png', clip, animations: 'disabled' })).toString('base64');
        const a = await shot(); await p.evaluate((q) => { const e = document.querySelector(q); e.dataset.uilOv = e.style.overflow; e.style.setProperty('overflow', 'visible', 'important'); }, sel);
        const b = await shot(); await p.evaluate((q) => { const e = document.querySelector(q); e.style.overflow = e.dataset.uilOv; }, sel);
        const c = await shot();
        const n = await blank.evaluate(cutPixels, { a, b, c, clip, box: f.box });
        if (n < 3) f.drop = true; else f.msg += `, ${n} px of ink hidden`;
        delete f.cid; delete f.box;
      }
      m.out = m.out.filter((q) => !q.drop);
      for (const f of m.out.concat(px)) {
        f.lang = lang; f.size = `${w}x${h}`; f.check = name; found.push(f);
        const key = `${f.rule}|${f.who}|${f.text}|${f.msg.replace(/[\d.]+/g, '#')}`;
        if (f.level === 'FAIL' && f.rect && !crops.has(key) && crops.size < 60) {
          const file = `${String(crops.size + 1).padStart(2, '0')}-${f.rule}-${lang}-${w}x${h}-${name}.jpg`; crops.set(key, file); f.crop = 'crops/' + file;
          const x = Math.max(0, f.rect.x - 16), y = Math.max(0, f.rect.y - 16);
          await p.screenshot({ path: path.join(cropDir, file), type: 'jpeg', quality: 70, clip: { x, y, width: Math.max(8, Math.min(w - x, f.rect.w + 32)), height: Math.max(8, Math.min(h - y, f.rect.h + 32)) } }).catch(() => {});
        } else if (crops.has(key)) f.crop = 'crops/' + crops.get(key);
      }
      } finally { await p.evaluate(() => { const h = window.__uilHold; if (!h) return; delete window.__uilHold; window.requestAnimationFrame = h.raf; for (const cb of h.q) h.raf.call(window, () => cb(performance.now())); }).catch(() => {}); }
    },
  };
  try {
    await p.goto(base, { waitUntil: 'load', timeout: 60000 });
    await p.waitForTimeout(opts.wait ?? WAIT);
    await flow(A);
  } catch (e) { found.push({ level: 'FAIL', rule: 'run', who: 'page', text: '', msg: String(e.message || e).split('\n')[0].slice(0, 160), lang, size: `${w}x${h}`, check: '-' }); }
  if (!cover.dom && !cover.canvas) found.push({ level: 'WARN', rule: 'coverage', who: 'page', text: '', msg: 'no DOM or on-screen canvas text found: expose window.__uiBoxes() so drawn UI is checked', lang, size: `${w}x${h}`, check: '-' });
  for (const e of errs) found.push({ level: 'FAIL', rule: 'pageerror', who: 'page', text: '', msg: e, lang, size: `${w}x${h}`, check: '-' });
  await ctx.close();
  process.stderr.write(`  ${tag}: ${found.filter((f) => f.level === 'FAIL').length} fail, ${found.filter((f) => f.level === 'WARN').length} warn\n`);
  return found;
}

const defaultFlow = async (A) => { await A.check('start'); await A.tap(A.size[0] / 2, A.size[1] / 2); await A.wait(2500); await A.check('tap'); };

/** Lints one served folder over langs x sizes. Returns all findings. */
async function lint(dir, out, opts = {}) {
  opts = { host: process.env.HOST === '1', ...opts };
  const langs = opts.langs || LANGS, sizes = opts.sizes || SIZES, page = opts.page || 'index.html?local';
  const flow = opts.flow || (process.env.FLOW ? require(path.resolve(process.env.FLOW)) : defaultFlow);
  const cropDir = path.join(out, 'crops'); fs.mkdirSync(cropDir, { recursive: true });
  const srv = await serve(dir), base = `http://127.0.0.1:${srv.address().port}/${page}`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  // warm the browser once before the timed runs: on a cold CI runner the first pages' screenshots (font cache, raster
  // and GPU process start-up) could exceed 30 s while later ones took a second. One page draws text in every script
  // the languages use and is shot once; no finding comes from it.
  try { const wc = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2 }), wp = await wc.newPage();
    await wp.setContent('<p style="font:20px system-ui">Aa Ếế ÄÖ عربي हिन्दी বাংলা</p><canvas id=c width=64 height=64></canvas><script>const g=c.getContext("2d");g.font="20px system-ui";g.fillText("Aa عربي हिन्दी বাংলা",0,30)</script>');
    await wp.screenshot({ timeout: 120000 }); await wc.close(); } catch (e) { /* warm-up only */ }
  const jobs = []; for (const l of langs) for (const s of sizes) jobs.push([l, s]);
  const crops = new Map(), all = [];
  const worker = async () => { for (let j; (j = jobs.shift());) all.push(...await run(browser, base, j[0], j[1], flow, cropDir, crops, opts)); };
  await Promise.all(Array.from({ length: Math.max(1, PAR) }, worker));
  await browser.close(); srv.close();
  return all;
}

/** Groups findings by rule + element + text so one defect seen in 24 runs is one line with where it was seen. */
function summarize(all, title) {
  const g = new Map();
  for (const f of all) { const k = `${f.level}|${f.rule}|${f.who}|${f.text}`; const e = g.get(k) || { ...f, where: new Set(), langs: new Set(), sizes: new Set() }; e.where.add(`${f.lang} ${f.size} ${f.check}`); e.langs.add(f.lang); e.sizes.add(f.size); g.set(k, e); }
  const rows = [...g.values()].sort((a, b) => (a.level > b.level ? 1 : -1) || a.rule.localeCompare(b.rule));
  const nF = rows.filter((r) => r.level === 'FAIL').length, nW = rows.length - nF;
  const md = [`# UI lint: ${title}`, '', `${nF} distinct FAIL, ${nW} distinct WARN (${all.length} findings over ${new Set(all.map((f) => f.lang + f.size)).size} language x size runs).`, '',
    '| Level | Rule | Element | Text | Detail | Langs | Sizes | Crop |', '|---|---|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.level} | ${r.rule} | \`${r.who}\` | ${String(r.text).replace(/\|/g, '/')} | ${r.msg.replace(/\|/g, '/')} | ${[...r.langs].join(' ')} | ${[...r.sizes].join(' ')} | ${r.crop || ''} |`)];
  return { md: md.join('\n') + '\n', nF, nW, rows };
}

async function selfTest() {
  const dir = path.join(__dirname, 'fixtures', 'ui-lint'), out = path.join(require('os').tmpdir(), 'ui-lint-self'); let bad = 0;
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.html'))) {
    const src = fs.readFileSync(path.join(dir, file), 'utf8'), want = (/data-expect="([^"]*)"/.exec(src) || [, ''])[1].split(/\s+/).filter(Boolean);
    const all = await lint(dir, path.join(out, file), { langs: ['en'], sizes: [[360, 780]], page: file, wait: 300, flow: async (A) => A.check('fixture') });
    const got = new Set(all.filter((f) => f.level === 'FAIL').map((f) => f.rule));
    const miss = want.filter((r) => !got.has(r)), extra = [...got].filter((r) => !want.includes(r));
    if (miss.length || extra.length) { bad++; console.log(`FAIL self-test ${file}: missing [${miss}] unexpected [${extra}]`, JSON.stringify(all.filter((f) => f.level === 'FAIL').map((f) => f.rule + ' ' + f.who + ' ' + f.msg))); }
    else console.log(`ok   self-test ${file}: [${want}]`);
  }
  process.exit(bad ? 1 : 0);
}

if (require.main === module) (async () => {
  if (process.argv[2] === '--self-test') return selfTest();
  const dir = process.argv[2]; if (!dir) { console.error('usage: node tools/ui-lint.js <game dir> [out dir] | --self-test'); process.exit(2); }
  const out = process.argv[3] || path.join(require('os').tmpdir(), 'ui-lint', path.basename(path.resolve(dir)));
  const t0 = Date.now(), all = await lint(dir, out), s = summarize(all, path.basename(path.resolve(dir)));
  fs.writeFileSync(path.join(out, 'findings.json'), JSON.stringify(all, null, 1)); fs.writeFileSync(path.join(out, 'summary.md'), s.md);
  for (const r of s.rows) console.log(`${r.level} ${r.rule} ${r.who} "${r.text}" ${r.msg} [${[...r.langs].join(',')}] [${[...r.sizes].join(',')}]`);
  console.log(`ui-lint ${dir}: ${s.nF} FAIL, ${s.nW} WARN in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out}/summary.md`);
  process.exit(s.nF ? 1 : 0);
})();

module.exports = { lint, summarize, measure, pixels };
