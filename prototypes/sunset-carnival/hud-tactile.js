// PROTOTYPE - NOT FOR PRODUCTION
// (this header line is dropped from the upload set; the copy in each game must stay byte-identical to tools/kit/hud-tactile.js)
// Shared game-native HUD, design tokens, 5-layer tactile candy buttons, 9-slice SVG frames, uniform duotone vector
// icons, script-aware typography (Intl.Segmenter + Indic matra room + paint-order stroke + tabular-nums), canvas text
// fitting with __uiBoxes telemetry, priority-merged toasts, and single-queue celebratory pops.

export const HUD_DEFAULTS = Object.freeze({
  marginPx: 12,
  gapPx: 8,
  controlHeightPx: 48,
  radiusPx: 14,
  enterMs: 200,
  exitMs: 130,
  btnTop: '#ffd84d',
  btnBot: '#f59e0b',
  btnLip: '#b45309',
  btnOutline: '#2b1608',
  panelBg: 'rgba(26, 20, 38, 0.88)',
  panelBorder: '#fff4d6',
  textColor: '#ffffff',
  strokeColor: '#2b1608',
});

/** Clean studio vector paths (viewBox 0 0 24 24) so core HUD never falls back to mismatched OS emojis. */
export const ICON_PATHS = Object.freeze({
  coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.4" fill="none" stroke-width="1.6"/><path d="M12 8.8v6.4" fill="none" stroke-width="2.2"/>',
  star: '<path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3 6.2 20.4l1.1-6.5L2.6 9.3l6.5-.9z"/>',
  trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0V4zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 13v4M8 20h8"/>',
  play: '<path d="M7 4.5l13 7.5-13 7.5z"/>',
  pause: '<rect x="6" y="4.5" width="4.5" height="15" rx="1.5"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1.5"/>',
  soundOn: '<path d="M4 9.5h4.2l5.3-4.3v13.6l-5.3-4.3H4z"/><path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke-width="2.2"/>',
  soundOff: '<path d="M4 9.5h4.2l5.3-4.3v13.6l-5.3-4.3H4z"/><path d="M16.5 9l4.5 6M21 9l-4.5 6" fill="none" stroke-width="2.4"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5l1.6 2.5 2.9-.5.7 2.9 2.7 1.2-1.1 2.7 1.1 2.7-2.7 1.2-.7 2.9-2.9-.5L12 21.5l-1.6-2.5-2.9.5-.7-2.9-2.7-1.2 1.1-2.7-1.1-2.7 2.7-1.2.7-2.9 2.9.5z" fill="none" stroke-width="2"/>',
  restart: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4.5H15" fill="none" stroke-width="2.6"/>',
  share: '<circle cx="18" cy="5.5" r="2.7"/><circle cx="6" cy="12" r="2.7"/><circle cx="18" cy="18.5" r="2.7"/><path d="M8.5 10.7l7-3.9M8.5 13.3l7 3.9" fill="none" stroke-width="2.2"/>',
  shop: '<path d="M4 9l1.5-5h13L20 9v2a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0V9z"/><path d="M5.5 12v8h13v-8"/>',
  bolt: '<path d="M13.5 2L5 13.5h6l-1 8.5L19 10.5h-6z"/>',
  heart: '<path d="M12 20.5C7 16.6 3.5 13.4 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 4.2-3.5 7.4-8.5 11.3z"/>',
  crown: '<path d="M3 18l1.5-10 4.5 4.2L12 5l3 7.2 4.5-4.2L21 18z"/>',
  sparkle: '<path d="M12 2l2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3z"/>',
  gift: '<rect x="3.5" y="9" width="17" height="11.5" rx="2"/><rect x="2.5" y="6" width="19" height="4" rx="1.2"/><path d="M12 6v14.5M12 6c-2.8 0-4.2-2.6-2-3.6 1.6-.7 2 1.8 2 3.6zm0 0c2.8 0 4.2-2.6 2-3.6-1.6-.7-2 1.8-2 3.6z" fill="none" stroke-width="2"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" fill="none" stroke-width="2.4"/>',
  check: '<path d="M4.5 12.5l5 5 10-11" fill="none" stroke-width="3.2"/>',
  next: '<path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke-width="2.8"/>',
  map: '<path d="M3.5 6l5.5-2 6 2 5.5-2v14l-5.5 2-6-2-5.5 2zM9 4v14M15 6v14"/>',
  water: '<path d="M12 2.5C8 8 5.5 11.4 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 11.4 16 8 12 2.5z"/>',
  wrench: '<path d="M14.7 6.3a4.8 4.8 0 0 0-6.2 6.2L3.5 17.5a2 2 0 1 0 2.8 2.8l5-5a4.8 4.8 0 0 0 6.2-6.2l-2.6 2.6-2.8-2.8z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.5 12h17M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" fill="none" stroke-width="1.8"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke-width="3"/>',
});

/** Builds stylesheet text enforcing the 8 px HUD grid, candy buttons, Indic matra room, and centred-pop safety. */
export function buildHudStylesheet(theme = {}) {
  const t = { ...HUD_DEFAULTS, ...theme };
  return `
:root {
  --m: ${t.marginPx}px;
  --g: ${t.gapPx}px;
  --h: ${t.controlHeightPx}px;
  --r: ${t.radiusPx}px;
  --t-enter: ${t.enterMs}ms;
  --t-exit: ${t.exitMs}ms;
  --kit-btn-top: ${t.btnTop};
  --kit-btn-bot: ${t.btnBot};
  --kit-btn-lip: ${t.btnLip};
  --kit-btn-outline: ${t.btnOutline};
  --kit-panel-bg: ${t.panelBg};
  --kit-panel-border: ${t.panelBorder};
  --kit-text: ${t.textColor};
  --kit-stroke: ${t.strokeColor};
  --kit-font-display: 'Fredoka', 'Lilita One', 'Noto Sans Arabic', 'Noto Sans Devanagari', 'Noto Sans Bengali', system-ui, sans-serif;
  --kit-font-body: 'Nunito', 'Noto Sans Arabic', 'Noto Sans Devanagari', 'Noto Sans Bengali', system-ui, sans-serif;
}
.kit-vignette {
  position: fixed; inset: 0; pointer-events: none; z-index: 10; opacity: 0;
  background: radial-gradient(circle at 50% 48%, rgba(0,0,0,0) 56%, rgba(16,8,28,0.85) 100%);
  transition: opacity 160ms ease-out;
}
.kit-hud {
  position: fixed; inset: 0; z-index: 30; pointer-events: none;
  padding: calc(env(safe-area-inset-top, 0px) + var(--m))
           calc(env(safe-area-inset-right, 0px) + var(--m))
           calc(env(safe-area-inset-bottom, 0px) + var(--m))
           calc(env(safe-area-inset-left, 0px) + var(--m));
  box-sizing: border-box;
  font-family: var(--kit-font-body);
}
.kit-hud button, .kit-hud [role="button"] { pointer-events: auto; }
.kit-btn {
  position: relative; display: inline-flex; align-items: center; justify-content: center; gap: var(--g);
  min-height: max(48px, var(--h)); min-width: max(48px, var(--h)); padding: 0 16px;
  border-radius: var(--r); border: 2.5px solid var(--kit-btn-outline);
  background: linear-gradient(180deg, var(--kit-btn-top) 0%, var(--kit-btn-bot) 100%);
  color: var(--kit-text); font-family: var(--kit-font-display); font-weight: 700;
  box-shadow:
    inset 0 3px 0 rgba(255,255,255,0.52),
    inset 0 -3px 0 rgba(0,0,0,0.14),
    0 5px 0 var(--kit-btn-lip),
    0 8px 14px rgba(0,0,0,0.28);
  transition: transform 70ms cubic-bezier(.2,.9,.3,1.4), box-shadow 70ms ease;
  user-select: none; -webkit-user-select: none; touch-action: manipulation; cursor: pointer;
}
.kit-btn::before {
  content: ""; position: absolute; inset: 3px 6px auto 6px; height: 40%;
  border-radius: 10px 10px 22px 22px; pointer-events: none;
  background: linear-gradient(180deg, rgba(255,255,255,0.44), rgba(255,255,255,0));
}
.kit-btn:active, .kit-btn.is-pressed {
  transform: translateY(4px);
  box-shadow: inset 0 2px 0 rgba(255,255,255,0.36), 0 1px 0 var(--kit-btn-lip), 0 3px 6px rgba(0,0,0,0.24);
}
.kit-btn:disabled { opacity: 0.5; filter: saturate(0.45); pointer-events: none; }
.kit-pill {
  display: inline-flex; align-items: center; justify-content: center; gap: var(--g);
  height: var(--h); min-height: 44px; padding: 0 14px; border-radius: 999px;
  color: var(--kit-text); background: var(--kit-panel-bg); border: 2px solid var(--kit-panel-border);
  box-shadow: 0 3px 0 rgba(0,0,0,0.34); box-sizing: border-box;
}
.kit-num {
  font-family: var(--kit-font-display); font-variant-numeric: tabular-nums; direction: ltr; unicode-bidi: isolate;
  color: var(--kit-text); -webkit-text-stroke: 3.5px var(--kit-stroke); paint-order: stroke fill;
  text-shadow: 0 2.5px 0 var(--kit-stroke); line-height: 1.25; padding-block: 2px;
}
.kit-label {
  display: inline-block; color: var(--kit-text); font-weight: 700;
  -webkit-text-stroke: 2.5px var(--kit-stroke); paint-order: stroke fill;
  text-shadow: 0 2px 0 var(--kit-stroke);
  line-height: 1.35; padding-block: 3px; overflow: visible; white-space: nowrap;
}
:lang(hi) .kit-label, :lang(bn) .kit-label, :lang(ar) .kit-label, .kit-indic {
  line-height: 1.55; padding-block: 5px; overflow: visible;
}
.kit-ic {
  width: 24px; height: 24px; flex: 0 0 auto; overflow: visible;
  fill: url(#kit-ic-grad); stroke: var(--kit-stroke); stroke-width: 1.8;
  stroke-linecap: round; stroke-linejoin: round; paint-order: stroke fill;
  filter: drop-shadow(0 2px 0 rgba(20,10,5,0.65));
}
.kit-toast {
  position: fixed; left: 50%; transform: translateX(-50%); z-index: 50;
  width: max-content; max-width: calc(100% - var(--m) * 2);
  padding: 8px 16px; border-radius: var(--r); color: var(--kit-text);
  background: var(--kit-panel-bg); border: 2px solid var(--kit-panel-border);
  box-shadow: 0 4px 0 rgba(0,0,0,0.35); pointer-events: none; text-align: center;
  animation: kitPopScale var(--t-enter) cubic-bezier(.2,1.25,.4,1) both;
}
.kit-scroll-wrap { position: relative; overflow-y: auto; -webkit-overflow-scrolling: touch; }
.kit-scroll-hint {
  position: sticky; bottom: 0; left: 0; right: 0; text-align: center; padding: 6px 0;
  background: linear-gradient(180deg, rgba(26,20,38,0), var(--kit-panel-bg) 60%);
  pointer-events: none; transition: opacity 150ms ease;
}
@keyframes kitPopScale {
  from { opacity: 0; scale: 0.84; }
  to { opacity: 1; scale: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .kit-btn, .kit-toast, .kit-vignette { transition: none !important; animation: none !important; }
}
`;
}

/** Installs the shared HUD stylesheet once (idempotent). */
export function installHudTactileStyles(theme = {}, doc = globalThis.document) {
  if (!doc) return null;
  let el = doc.getElementById('kit-hud-tactile');
  if (!el) {
    el = doc.createElement('style');
    el.id = 'kit-hud-tactile';
    (doc.head || doc.documentElement).appendChild(el);
  }
  el.textContent = buildHudStylesheet(theme);
  return el;
}

/** Generates a crisp vector 9-slice SVG data URI usable directly in CSS `border-image` without corner blur. */
export function makeNineSliceDataUri(opts = {}) {
  const fillTop = opts.fillTop || '#3c2a54';
  const fillBot = opts.fillBot || '#241836';
  const rim = opts.rim || '#ffd84d';
  const outline = opts.outline || '#1b0f26';
  const r = opts.cornerRadius ?? 18;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${fillTop}"/><stop offset="100%" stop-color="${fillBot}"/></linearGradient></defs>` +
    `<rect x="4" y="4" width="88" height="88" rx="${r}" fill="url(#g)" stroke="${outline}" stroke-width="6"/>` +
    `<rect x="8" y="8" width="80" height="80" rx="${Math.max(4, r - 4)}" fill="none" stroke="${rim}" stroke-width="3"/>` +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Installs one hidden inline SVG <symbol> sprite sheet (0 extra HTTP requests, uniform duotone styling). */
export function installIconSprite(extraIcons = {}, opts = {}, doc = globalThis.document) {
  if (!doc) return null;
  let svg = doc.getElementById('kit-icon-sprite');
  if (svg) svg.remove();
  const top = opts.gradTop || '#fff8cc';
  const bot = opts.gradBot || '#f59e0b';
  const all = { ...ICON_PATHS, ...extraIcons };
  const symbols = Object.entries(all)
    .map(([id, body]) => `<symbol id="kit-ic-${id}" viewBox="0 0 24 24">${body}</symbol>`)
    .join('');
  const wrap = doc.createElement('div');
  wrap.innerHTML = `<svg id="kit-icon-sprite" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden">` +
    `<defs><linearGradient id="kit-ic-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${top}"/><stop offset="100%" stop-color="${bot}"/></linearGradient></defs>` +
    `${symbols}</svg>`;
  svg = wrap.firstElementChild;
  (doc.body || doc.documentElement).prepend(svg);
  return svg;
}

/** Returns inline markup for one uniform studio vector icon. */
export function iconMarkup(name, sizePx = 24) {
  return `<svg class="kit-ic" width="${sizePx}" height="${sizePx}" aria-hidden="true"><use href="#kit-ic-${name}"/></svg>`;
}

/** Formats multi-part toast lines with <bdi> isolation so mixed Arabic RTL numbers never reorder across separators. */
export function formatToastHtml(lines) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return lines.map((line) => `<bdi class="kit-label">${esc(line)}</bdi>`).join(' <span class="kit-label" aria-hidden="true">\u00b7</span> ');
}

/**
 * Creates a tactile game button enforcing mandatory short localized text labels and immediate pointerdown activation
 * resilient to Android lost-lift (reuse-id) touch drops without double-firing on synthetic lost-lift clicks.
 */
export function createTactileButton(opts, doc = globalThis.document) {
  if (!opts || typeof opts.label !== 'string' || !opts.label.trim()) {
    throw new Error('createTactileButton requires a non-empty localized text label');
  }
  const btn = doc.createElement('button');
  btn.type = 'button';
  btn.className = `kit-btn${opts.className ? ' ' + opts.className : ''}`;
  if (opts.id) btn.id = opts.id;
  btn.setAttribute('aria-label', opts.ariaLabel || opts.label);
  btn.innerHTML = `${opts.icon ? iconMarkup(opts.icon, opts.iconSize || 24) : ''}<span class="kit-label" data-fit>${opts.label}</span>`;

  let lastFireAt = -1e9;
  const trigger = (ev) => {
    if (btn.disabled) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastFireAt < 120) return;
    lastFireAt = now;
    btn.classList.add('is-pressed');
    setTimeout(() => btn.classList.remove('is-pressed'), 110);
    if (typeof opts.onPress === 'function') opts.onPress(ev);
  };

  // Gameplay HUD buttons act immediately on pointerdown (never return early on held/reused pointer ids).
  // Synthetic clicks from lost-lift-tap.js are ignored because pointerdown already handled that touch press.
  btn.addEventListener('pointerdown', trigger);
  btn.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      trigger(ev);
    }
  });
  return btn;
}

/** Grapheme-safe string truncation using Intl.Segmenter so Devanagari/Bengali conjuncts never break mid-cluster. */
export function truncateGraphemes(text, maxGraphemes, lang = 'en') {
  const s = String(text ?? '');
  if (maxGraphemes <= 0) return '';
  let clusters;
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const seg = new Intl.Segmenter(lang, { granularity: 'grapheme' });
    clusters = Array.from(seg.segment(s), (x) => x.segment);
  } else {
    clusters = Array.from(s);
  }
  if (clusters.length <= maxGraphemes) return s;
  return clusters.slice(0, Math.max(1, maxGraphemes - 1)).join('') + '\u2026';
}

/** Shrinks a [data-fit] element's font size until it fits inside its host width without clipping. */
export function fitTextToBox(el, opts = {}) {
  if (!el || !el.style) return false;
  const maxPx = opts.maxPx ?? (parseFloat(el.dataset?.maxPx || getComputedStyle(el).fontSize) || 18);
  const minPx = opts.minPx ?? 11;
  let size = maxPx;
  el.style.fontSize = `${size}px`;
  while (size > minPx && el.scrollWidth > el.clientWidth + 1) {
    size = Math.max(minPx, size - 1);
    el.style.fontSize = `${size}px`;
  }
  return el.scrollWidth <= el.clientWidth + 1;
}

/**
 * Fits and draws canvas world/board text using actualBoundingBox metrics + ctx.lang so signs never clip, and records
 * the drawn box into globalThis.__kitCanvasBoxes for automated UI linting.
 */
export function fitCanvasText(ctx, text, x, y, maxW, maxH, opts = {}) {
  const str = String(text ?? '');
  const family = opts.fontFamily || 'Fredoka, Noto Sans Devanagari, Noto Sans Bengali, Noto Sans Arabic, sans-serif';
  const weight = opts.fontWeight || '700';
  let size = opts.maxPx || 32;
  const minPx = opts.minPx || 10;
  if ('lang' in ctx && opts.lang) ctx.lang = opts.lang;

  let m = null;
  let inkH = size;
  while (size >= minPx) {
    ctx.font = `${weight} ${size}px ${family}`;
    m = ctx.measureText(str);
    const asc = m.actualBoundingBoxAscent || size * 0.8;
    const desc = m.actualBoundingBoxDescent || size * 0.25;
    inkH = asc + desc;
    if (m.width <= maxW && inkH <= maxH) break;
    size -= 1;
  }

  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = opts.baseline || 'middle';
  if (opts.strokeColor) {
    ctx.lineJoin = 'round';
    ctx.strokeStyle = opts.strokeColor;
    ctx.lineWidth = opts.strokeWidth ?? Math.max(2, size * 0.14);
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = opts.fillColor || '#ffffff';
  ctx.fillText(str, x, y);

  const box = { id: opts.id || 'canvas-text', text: str, x, y, width: m.width, height: inkH, maxW, maxH, fontSize: size };
  if (globalThis.__kitCanvasBoxes && Array.isArray(globalThis.__kitCanvasBoxes)) {
    globalThis.__kitCanvasBoxes.push(box);
  }
  return box;
}

/**
 * Priority-merged toast & single-slot celebration queue:
 * - Multiple simultaneous messages merge into one line per part with independent game-time timers.
 * - Celebratory pop banners run one at a time so two pops never collide in the same beat.
 */
export class ToastMerger {
  constructor(opts = {}) {
    this._maxParts = opts.maxParts || 3;
    this._parts = [];
    this._celebrating = null;
    this._celeQueue = [];
  }

  pushPart(id, text, durationSec = 2.0, priority = 1) {
    const idx = this._parts.findIndex((p) => p.id === id);
    const item = { id, text, left: durationSec, priority };
    if (idx >= 0) this._parts[idx] = item;
    else this._parts.push(item);
    this._parts.sort((a, b) => b.priority - a.priority);
    if (this._parts.length > this._maxParts) this._parts.length = this._maxParts;
  }

  pushCelebration(id, text, durationSec = 1.2, priority = 1) {
    const item = { id, text, left: durationSec, priority };
    if (!this._celebrating) {
      this._celebrating = item;
      return;
    }
    this._celeQueue.push(item);
    this._celeQueue.sort((a, b) => b.priority - a.priority);
  }

  step(rawDt) {
    const dt = Math.min(Math.max(rawDt || 0, 0), 0.1);
    for (let i = this._parts.length - 1; i >= 0; i--) {
      this._parts[i].left -= dt;
      if (this._parts[i].left <= 0) this._parts.splice(i, 1);
    }
    if (this._celebrating) {
      this._celebrating.left -= dt;
      if (this._celebrating.left <= 0) {
        this._celebrating = this._celeQueue.shift() || null;
      }
    }
    return {
      lines: this._parts.map((p) => p.text),
      celebration: this._celebrating ? this._celebrating.text : null,
    };
  }

  reset() {
    this._parts.length = 0;
    this._celebrating = null;
    this._celeQueue.length = 0;
  }
}
