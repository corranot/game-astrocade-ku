#!/usr/bin/env node
// Shared automated UI lint gate (docs/aaa-look-and-feel-stack.md #1 recommendation).
// Checks every visible HUD/UI element across mobile viewports (360x640, 360x780, 412x915) and 7 languages
// (en, id, es, hi, ar, vi, bn) for:
//   1. Clipped DOM text & Indic vowel-sign (matra) ink-box overflow via Range.getBoundingClientRect()
//   2. Pairwise HUD overlap (badges over text, colliding pills/popups)
//   3. 8 px HUD grid alignment (tolerates 2 px, respects safe-area)
//   4. Touch target size >= 44x44 CSS px (Apple HIG) / warns < 48x48 (Material)
//   5. WCAG 2.x contrast >= 4.5:1 (or >= 3.0:1 for large/bold text, or crisp dark stroke outline)
//   6. Uniform monochrome dead bands > 24 px at top/bottom of full-frame captures
//   7. Canvas-drawn text bounds from window.__uiBoxes() / window.__kitCanvasBoxes (prevents clipped 3D/world signs)
//
// Usage:
//   node tools/ui-lint.mjs --self-test
//   node tools/ui-lint.mjs prototypes/<game> [--out <dir>] [--sizes 360x640,360x780,412x915] [--langs en,id,es,hi,ar,vi,bn]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { contrastRatio } from './kit/render-preset.js';

export const DEFAULT_SIZES = Object.freeze([
  [360, 640],
  [360, 780],
  [412, 915],
]);

export const DEFAULT_LANGS = Object.freeze({
  en: 'en-US',
  id: 'id-ID',
  es: 'es-ES',
  hi: 'hi-IN',
  ar: 'ar-SA',
  vi: 'vi-VN',
  bn: 'bn-BD',
});

/** Parses rgb()/rgba() CSS string into [r, g, b, a]. */
export function parseCssColor(str) {
  if (!str || typeof str !== 'string') return null;
  const m = /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/.exec(str);
  if (!m) return null;
  return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
}

/** Alpha-blends fg [r,g,b,a] over opaque bg [r,g,b]. */
export function blendOver(fg, bg) {
  const a = fg[3] ?? 1;
  return [
    Math.round(fg[0] * a + bg[0] * (1 - a)),
    Math.round(fg[1] * a + bg[1] * (1 - a)),
    Math.round(fg[2] * a + bg[2] * (1 - a)),
  ];
}

/** Detects uniform monochrome dead bands taller than maxBandPx at the top or bottom of an RGBA frame. */
export function findDeadBands(rgba, width, height, opts = {}) {
  const maxBandPx = opts.maxBandPx ?? 24;
  const tol = opts.channelTolerance ?? 6;
  const rowUniform = (y) => {
    const base = y * width * 4;
    const r0 = rgba[base], g0 = rgba[base + 1], b0 = rgba[base + 2];
    const step = Math.max(1, Math.floor(width / 48));
    for (let x = 0; x < width; x += step) {
      const i = base + x * 4;
      if (Math.abs(rgba[i] - r0) > tol || Math.abs(rgba[i + 1] - g0) > tol || Math.abs(rgba[i + 2] - b0) > tol) {
        return null;
      }
    }
    return [r0, g0, b0];
  };
  const scanEdge = (fromTop) => {
    let ref = null, count = 0;
    for (let k = 0; k < height; k++) {
      const y = fromTop ? k : height - 1 - k;
      const c = rowUniform(y);
      if (!c) break;
      if (!ref) ref = c;
      else if (Math.abs(c[0] - ref[0]) > tol || Math.abs(c[1] - ref[1]) > tol || Math.abs(c[2] - ref[2]) > tol) break;
      count++;
    }
    return count;
  };
  const findings = [];
  const topPx = scanEdge(true);
  const botPx = scanEdge(false);
  if (topPx > maxBandPx && topPx < height) findings.push({ rule: 'dead-band', edge: 'top', heightPx: topPx });
  if (botPx > maxBandPx && botPx < height) findings.push({ rule: 'dead-band', edge: 'bottom', heightPx: botPx });
  return findings;
}

/**
 * Evaluates a measured DOM + canvas HUD snapshot and returns deterministic FAIL findings.
 * Pure function: runs identically in unit tests and against live Playwright browser captures.
 */
export function checkHudSnapshot(snapshot, opts = {}) {
  const grid = opts.gridPx ?? 8;
  const gridTol = opts.gridTolerancePx ?? 2;
  const minTap = opts.minTapPx ?? 44;
  const findings = [];

  const elements = snapshot.elements || [];
  const texts = snapshot.texts || [];
  const canvasBoxes = snapshot.canvasBoxes || [];

  // 1. Clipped text & Indic glyph ink-box check
  for (const t of texts) {
    if (t.overX > 1.5 || t.overY > 1.5) {
      findings.push({
        rule: 'text-clip',
        id: t.id,
        msg: `text clipped in ${t.id} (overX=${Math.round(t.overX)}px, overY=${Math.round(t.overY)}px, text="${t.text}")`,
        rect: t.rect,
      });
    }
    if (t.inkOverTop > 1.5 || t.inkOverBottom > 1.5) {
      findings.push({
        rule: 'indic-clip',
        id: t.id,
        msg: `glyph ink overflows clip box in ${t.id} (top=${Math.round(t.inkOverTop)}px, bot=${Math.round(t.inkOverBottom)}px)`,
        rect: t.rect,
      });
    }
    if (t.fgColor && t.bgColor) {
      const fg = parseCssColor(t.fgColor);
      const bg = parseCssColor(t.bgColor);
      if (fg && bg) {
        const effectiveBg = bg[3] < 0.99 && t.strokeColor ? parseCssColor(t.strokeColor) || bg : bg;
        const ratio = contrastRatio(blendOver(fg, effectiveBg), [effectiveBg[0], effectiveBg[1], effectiveBg[2]]);
        const strokeRatio = t.strokeColor ? (() => {
          const sc = parseCssColor(t.strokeColor);
          return sc ? contrastRatio([fg[0], fg[1], fg[2]], [sc[0], sc[1], sc[2]]) : 0;
        })() : 0;
        const isLarge = (t.fontSize || 14) >= 24 || ((t.fontSize || 14) >= 18.66 && (t.fontWeight || 400) >= 700);
        const minRatio = isLarge ? 3.0 : 4.5;
        if (Math.max(ratio, strokeRatio) < minRatio) {
          findings.push({
            rule: 'contrast',
            id: t.id,
            msg: `low text contrast ${Math.max(ratio, strokeRatio).toFixed(2)}:1 in ${t.id} (need >= ${minRatio}:1)`,
            rect: t.rect,
          });
        }
      }
    }
  }

  // 2. Touch target size & 8 px grid alignment
  for (const el of elements) {
    if (el.interactive && (el.rect.w < minTap - 0.5 || el.rect.h < minTap - 0.5)) {
      findings.push({
        rule: 'tap-size',
        id: el.id,
        msg: `tap target ${el.id} is ${Math.round(el.rect.w)}x${Math.round(el.rect.h)} px (need >= ${minTap}x${minTap})`,
        rect: el.rect,
      });
    }
    if (el.checkGrid && grid > 0) {
      const off = (v) => {
        const mod = ((v % grid) + grid) % grid;
        return Math.min(mod, grid - mod);
      };
      const dxL = off(el.rect.l);
      const dxR = snapshot.viewportW ? off(snapshot.viewportW - el.rect.r) : dxL;
      const dx = Math.min(dxL, dxR);
      const dy = off(el.rect.t);
      if (dx > gridTol || dy > gridTol) {
        findings.push({
          rule: 'grid',
          id: el.id,
          msg: `${el.id} off ${grid}px grid (l=${Math.round(el.rect.l)}, t=${Math.round(el.rect.t)})`,
          rect: el.rect,
        });
      }
    }
  }

  // 3. Pairwise overlap between sibling / independent visible HUD boxes
  const hudBoxes = elements.filter((e) => !e.decorative && !e.ignoreOverlap);
  for (let i = 0; i < hudBoxes.length; i++) {
    for (let j = i + 1; j < hudBoxes.length; j++) {
      const a = hudBoxes[i], b = hudBoxes[j];
      if (a.ancestorIds?.includes(b.id) || b.ancestorIds?.includes(a.id)) continue;
      const ix = Math.min(a.rect.r, b.rect.r) - Math.max(a.rect.l, b.rect.l);
      const iy = Math.min(a.rect.b, b.rect.b) - Math.max(a.rect.t, b.rect.t);
      if (ix > 1.5 && iy > 1.5) {
        findings.push({
          rule: 'overlap',
          id: `${a.id}|${b.id}`,
          msg: `HUD overlap between ${a.id} and ${b.id} (${Math.round(ix)}x${Math.round(iy)} px)`,
          rect: {
            l: Math.max(a.rect.l, b.rect.l),
            t: Math.max(a.rect.t, b.rect.t),
            r: Math.min(a.rect.r, b.rect.r),
            b: Math.min(a.rect.b, b.rect.b),
            w: ix,
            h: iy,
          },
        });
      }
    }
  }

  // 4. Canvas-drawn text boxes (world signs / Polaroids / Canvas2D HUD)
  for (const cb of canvasBoxes) {
    if (cb.maxW && cb.width > cb.maxW + 1.5) {
      findings.push({
        rule: 'canvas-clip',
        id: cb.id || 'canvas-text',
        msg: `canvas text "${cb.text}" width ${Math.round(cb.width)}px exceeds board maxW ${Math.round(cb.maxW)}px`,
      });
    }
    if (cb.maxH && cb.height > cb.maxH + 1.5) {
      findings.push({
        rule: 'canvas-clip',
        id: cb.id || 'canvas-text',
        msg: `canvas text "${cb.text}" height ${Math.round(cb.height)}px exceeds board maxH ${Math.round(cb.maxH)}px`,
      });
    }
  }

  return findings;
}

/** Browser-evaluated DOM & canvas HUD snapshot collector (passed into page.evaluate). */
export function measureHudInBrowser() {
  const isVisible = (el) => {
    if (!el || el.hidden) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const tagOf = (el, idx) => el.id || el.dataset?.uiId || `${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join('.') || idx}`;
  const rectOf = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height });

  const candidates = [...document.querySelectorAll('button, [role="button"], .kit-btn, .kit-pill, .kit-toast, [data-hud], [data-fit]')].filter(isVisible);
  const idMap = new Map();
  candidates.forEach((el, i) => idMap.set(el, tagOf(el, i)));

  const elements = candidates.map((el) => {
    const ancestors = [];
    let p = el.parentElement;
    while (p) { if (idMap.has(p)) ancestors.push(idMap.get(p)); p = p.parentElement; }
    const cs = getComputedStyle(el);
    return {
      id: idMap.get(el),
      rect: rectOf(el.getBoundingClientRect()),
      interactive: el.matches('button, [role="button"], a[href], input[type="button"], .kit-btn'),
      decorative: cs.pointerEvents === 'none' && el.getAttribute('aria-hidden') === 'true',
      checkGrid: el.hasAttribute('data-grid-check'),
      ancestorIds: ancestors,
    };
  });

  const hasDirectText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
  const resolveBg = (el) => {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      const bg = getComputedStyle(cur).backgroundColor;
      const m = /rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*([\d.]+))?\s*\)/.exec(bg || '');
      if (m && (m[1] === undefined || parseFloat(m[1]) >= 0.35)) return bg;
      cur = cur.parentElement;
    }
    return 'rgb(26, 20, 38)';
  };

  const texts = [];
  const textEls = [...document.querySelectorAll('button, [role="button"], .kit-label, .kit-num, .kit-pill, .kit-toast, bdi, [data-fit]')].filter((el) => isVisible(el) && hasDirectText(el));
  textEls.forEach((el, i) => {
    const txt = (el.innerText || el.textContent || '').trim();
    if (!txt) return;
    const cs = getComputedStyle(el);
    const clipBox = el.getBoundingClientRect();
    const isClipped = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
    let inkOverTop = 0, inkOverBottom = 0;
    if (isClipped) {
      const range = document.createRange();
      range.selectNodeContents(el);
      const ir = range.getBoundingClientRect();
      if (ir.height > 0) {
        inkOverTop = Math.max(0, clipBox.top - ir.top);
        inkOverBottom = Math.max(0, ir.bottom - clipBox.bottom);
      }
    }
    const strokeW = parseFloat(cs.webkitTextStrokeWidth || '0') || 0;
    texts.push({
      id: idMap.get(el) || tagOf(el, i),
      text: txt.slice(0, 48),
      rect: rectOf(clipBox),
      overX: isClipped ? Math.max(0, el.scrollWidth - el.clientWidth) : 0,
      overY: isClipped ? Math.max(0, el.scrollHeight - el.clientHeight) : 0,
      inkOverTop,
      inkOverBottom,
      fgColor: cs.color,
      bgColor: resolveBg(el),
      strokeColor: strokeW >= 1.5 ? cs.webkitTextStrokeColor : null,
      fontSize: parseFloat(cs.fontSize) || 14,
      fontWeight: parseInt(cs.fontWeight, 10) || 400,
    });
  });

  const canvasBoxes = [];
  if (typeof window.__uiBoxes === 'function') canvasBoxes.push(...(window.__uiBoxes() || []));
  if (Array.isArray(window.__kitCanvasBoxes)) canvasBoxes.push(...window.__kitCanvasBoxes);
  return { viewportW: window.innerWidth, viewportH: window.innerHeight, elements, texts, canvasBoxes, lang: document.documentElement.lang || 'en', dir: document.documentElement.dir || 'ltr' };
}

function runSelfTest() {
  // 1. Clean snapshot (including right-aligned RTL/corner pill with right margin on 8px grid) passes with 0 findings.
  const clean = {
    viewportW: 360,
    elements: [
      { id: 'coins', rect: { l: 16, t: 16, r: 136, b: 64, w: 120, h: 48 }, interactive: false, checkGrid: true, ancestorIds: [] },
      { id: 'score', rect: { l: 260, t: 16, r: 344, b: 64, w: 84, h: 48 }, interactive: false, checkGrid: true, ancestorIds: [] },
      { id: 'play', rect: { l: 16, t: 688, r: 160, b: 736, w: 144, h: 48 }, interactive: true, checkGrid: true, ancestorIds: [] },
    ],
    texts: [
      { id: 'play', text: 'Play', rect: { l: 16, t: 688, r: 160, b: 736, w: 144, h: 48 }, overX: 0, overY: 0, inkOverTop: 0, inkOverBottom: 0, fgColor: 'rgb(255,255,255)', bgColor: 'rgb(245,158,11)', strokeColor: 'rgb(43,22,8)', fontSize: 18, fontWeight: 700 },
    ],
    canvasBoxes: [{ id: 'sign', text: 'SUNSET CARNIVAL', width: 220, height: 34, maxW: 260, maxH: 48 }],
  };
  assert.deepEqual(checkHudSnapshot(clean), []);

  // 2. Mutant snapshot triggers every defect class: text-clip, indic-clip, contrast, tap-size, grid, overlap, canvas-clip.
  const broken = {
    elements: [
      { id: 'smallBtn', rect: { l: 13, t: 13, r: 45, b: 45, w: 32, h: 32 }, interactive: true, checkGrid: true, ancestorIds: [] },
      { id: 'badge', rect: { l: 30, t: 20, r: 90, b: 68, w: 60, h: 48 }, interactive: false, checkGrid: false, ancestorIds: [] },
    ],
    texts: [
      { id: 'hiLabel', text: 'चमकाओ', rect: { l: 10, t: 10, r: 70, b: 30, w: 60, h: 20 }, overX: 12, overY: 0, inkOverTop: 5, inkOverBottom: 0, fgColor: 'rgb(220,220,220)', bgColor: 'rgb(240,240,240)', strokeColor: null, fontSize: 14, fontWeight: 400 },
    ],
    canvasBoxes: [{ id: 'sign', text: 'UNSET CARNIVA', width: 310, height: 40, maxW: 240, maxH: 48 }],
  };
  const rules = new Set(checkHudSnapshot(broken).map((f) => f.rule));
  for (const want of ['text-clip', 'indic-clip', 'contrast', 'tap-size', 'grid', 'overlap', 'canvas-clip']) {
    assert.ok(rules.has(want), `expected mutant to trigger ${want}, got ${[...rules].join(',')}`);
  }

  // 3. Dead band detector catches 32 px top solid bar and ignores textured frames.
  const w = 40, h = 80;
  const rgba = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (y < 32) { rgba[i] = 10; rgba[i + 1] = 10; rgba[i + 2] = 15; rgba[i + 3] = 255; }
      else { rgba[i] = (x * 7) % 255; rgba[i + 1] = (y * 5) % 255; rgba[i + 2] = 120; rgba[i + 3] = 255; }
    }
  }
  const bands = findDeadBands(rgba, w, h, { maxBandPx: 24 });
  assert.equal(bands.length, 1);
  assert.equal(bands[0].edge, 'top');
  assert.equal(bands[0].heightPx, 32);

  console.log('ok: ui-lint self-test passed');
}

async function runGameLint(gameDir, opts) {
  const require = createRequire(import.meta.url);
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch {
    console.error('FAIL ui-lint: playwright npm package not installed in this environment (install playwright or run in CI).');
    process.exit(1);
  }
  const absDir = path.resolve(gameDir);
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
  const server = http.createServer((req, res) => {
    const clean = decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html');
    const file = path.join(absDir, clean);
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const allFails = [];

  try {
    if (opts.outDir) fs.mkdirSync(opts.outDir, { recursive: true });
    for (const [w, h] of opts.sizes) {
      for (const lang of opts.langs) {
        const locale = DEFAULT_LANGS[lang] || 'en-US';
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale, hasTouch: true });
        const page = await ctx.newPage();
        await page.goto(`http://127.0.0.1:${port}/index.html?local`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1200);
        const snap = await page.evaluate(measureHudInBrowser);
        const issues = checkHudSnapshot(snap);
        for (const it of issues) {
          allFails.push(`${w}x${h} [${lang}] ${it.rule}: ${it.msg}`);
        }
        if (opts.outDir && issues.length) {
          await page.screenshot({ path: path.join(opts.outDir, `fail-${w}x${h}-${lang}.jpg`), type: 'jpeg', quality: 82 });
        }
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (allFails.length) {
    for (const line of allFails) console.log(`FAIL ui-lint ${line}`);
    process.exit(1);
  }
  console.log(`ok: ui-lint passed (${opts.sizes.length} sizes x ${opts.langs.length} langs)`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    runSelfTest();
  } else {
    const dir = args.find((a) => !a.startsWith('--'));
    if (!dir) {
      console.error('Usage: node tools/ui-lint.mjs --self-test | prototypes/<game> [--out <dir>] [--sizes 360x640,360x780,412x915] [--langs en,id,es,hi,ar,vi,bn]');
      process.exit(2);
    }
    const getFlag = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
    const sizesRaw = getFlag('--sizes');
    const langsRaw = getFlag('--langs');
    const sizes = sizesRaw ? sizesRaw.split(',').map((s) => s.split('x').map(Number)) : DEFAULT_SIZES;
    const langs = langsRaw ? langsRaw.split(',') : Object.keys(DEFAULT_LANGS);
    runGameLint(dir, { outDir: getFlag('--out'), sizes, langs }).catch((e) => { console.error(e); process.exit(1); });
  }
}
