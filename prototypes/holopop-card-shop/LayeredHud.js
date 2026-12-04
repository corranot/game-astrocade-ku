// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: the DOM HUD on an 8u grid. Top bar (coins, starflakes, shop level), the goal line, two tool
// columns, the bottom tab bar, a per-screen layer, sheets, toasts and floating numbers, the tutorial spotlight and
// the cinematic letterbox. Every control has an icon and a short label and acts on the press (pointerdown), so a
// lost finger lift in the app can never swallow a tap.
import { t } from './LocaleManager.js';
import { assetUrl } from './AssetBank.js';
import { ico, iconize, installIconDefs } from './HoloIcons.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export { esc };

/** Formats big numbers compactly (12.3K). */
export function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return String(n);
  if (n < 1e6) return (n / 1000).toFixed(n < 1e5 ? 1 : 0).replace(/\.0$/, '') + 'K';
  return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
}

export function img(id, cls = '') {
  const u = assetUrl(id);
  return u ? `<img class="${cls}" src="${u}" alt="" draggable="false" onerror="this.style.visibility='hidden'">` : ''; // a failed load never shows a broken-image frame
}

/** Where a gesture hand starts on its target: a drag starts at the card (the bottom of the path) and runs up. */
const handY = (r, g) => (g === 'drag' ? r.y + r.h - (r.cardH || r.h * 0.4) * 0.5 : r.y + (g === 'swipe' ? r.h * 0.5 : r.h * 0.35));

export class Hud {
  constructor(ui, audio) {
    this.ui = ui;
    installIconDefs();
    this.audio = audio;
    this.offs = [];
    ui.innerHTML = `
      <div class="lb top-bar"></div><div class="lb bot-bar"></div><div class="vig"></div>
      <div class="layer" id="L"></div>
      <div class="top">
        <div class="pill res"><span class="rv" id="p-coin">${img('icon_coin', 'ico') || '<span class="ico">🪙</span>'}<span class="v num" id="v-coin">0</span></span><span class="rv" id="p-flake">${img('icon_flake', 'ico') || '<span class="ico">✨</span>'}<span class="v num" id="v-flake">0</span></span></div>
        <div class="pill lvl" id="p-lvl"><span class="star num" id="v-lvl">1</span><span class="xp"><b id="v-xp"></b><i class="xpn num" id="v-xpn"></i></span></div>
      </div>
      <div class="goal" id="goal"><span class="gi" id="goal-i">${ico('star')}</span><span class="lbl" id="goal-t"></span></div>
      <div class="side l" id="side-l"></div>
      <div class="side r" id="side-r"></div>
      <div class="tabs" id="tabs"></div>
      <div class="sheets" id="S"></div>
      <div class="tut" id="T"></div>
      <div class="tut guide-help" id="GH"></div>
      <div class="fxl" id="F"></div>`;
    this.L = ui.querySelector('#L');
    this.S = ui.querySelector('#S');
    this.T = ui.querySelector('#T');
    this.F = ui.querySelector('#F');
    this.goalEl = ui.querySelector('#goal');
    this.vals = { coin: -1, flake: -1, lvl: -1 };
    window.addEventListener('pointerdown', () => Hud.flushPending(), true);
  }

  /**
   * Binds a press handler; returns the element. Buttons act on the press, so a lost finger lift never swallows a
   * tap. Inside a scrolling list a press may be the start of a scroll, so there the button acts on a lift that moved
   * less than 10 px, or, if no lift ever comes, after 450 ms of no movement or on the next press; any movement over
   * 10 px or a pointercancel (the browser took the gesture to scroll) drops it.
   */
  tap(el, fn, sound = true) {
    if (!el) return el;
    const fire = (e) => {
      if (this.audio) {
        this.audio.unlock();
        if (sound) this.audio.play('sfx_tap', { vol: 0.6 });
      }
      fn(e);
    };
    const inList = () => !!el.closest('.scroll');
    const h = (e) => {
      if (e.button > 0 || el.classList.contains('off-hard')) return;
      e.stopPropagation();
      if (!inList()) {
        e.preventDefault();
        fire(e);
        return;
      }
      Hud.flushPending(); // a press that never lifted counts as a tap once the next press starts
      const p = { x: e.clientX, y: e.clientY, sy: el.closest('.scroll').scrollTop, e };
      const done = () => {
        clearTimeout(p.timer);
        window.removeEventListener('pointermove', mv, true);
        window.removeEventListener('pointerup', up, true);
        window.removeEventListener('pointercancel', cancel, true);
        if (Hud.pending === p) Hud.pending = null;
      };
      const go = () => {
        done();
        if (el.isConnected && Math.abs(el.closest('.scroll').scrollTop - p.sy) < 10) fire(p.e);
      };
      const mv = (m) => {
        if (Math.hypot(m.clientX - p.x, m.clientY - p.y) > 10) done();
      };
      const up = () => go();
      const cancel = () => done();
      p.go = go;
      p.timer = setTimeout(go, 450);
      window.addEventListener('pointermove', mv, true);
      window.addEventListener('pointerup', up, true);
      window.addEventListener('pointercancel', cancel, true);
      Hud.pending = p;
    };
    el.addEventListener('pointerdown', h);
    return el;
  }
  static flushPending() {
    const p = Hud.pending;
    if (p) p.go();
  }

  /** A button with an icon over a short label. */
  button(cls, icon, label, fn, extra = '') {
    const b = document.createElement('button');
    b.className = cls;
    b.innerHTML = `<span class="i">${ico(icon)}</span><span class="lbl">${esc(label)}</span>${iconize(extra)}`;
    this.tap(b, fn);
    return b;
  }

  setTools(left, right) {
    const fill = (id, list) => {
      const box = this.ui.querySelector(id);
      box.innerHTML = '';
      list.forEach((x) => {
        const b = this.button('tool', x.icon, x.label, x.fn);
        b.dataset.k = x.k;
        box.appendChild(b);
      });
    };
    fill('#side-l', left);
    fill('#side-r', right);
  }
  setTabs(list, on) {
    const box = this.ui.querySelector('#tabs');
    box.innerHTML = '';
    list.forEach((x) => {
      const b = this.button('tab' + (x.k === on ? ' on' : ''), x.icon, x.label, x.fn);
      b.dataset.k = x.k;
      box.appendChild(b);
    });
  }
  setTabOn(k) {
    this.ui.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  }
  dot(k, on) {
    const b = this.ui.querySelector(`[data-k="${k}"]`);
    if (!b) return;
    let d = b.querySelector('.dot');
    if (on && !d) {
      d = document.createElement('span');
      d.className = 'dot';
      b.appendChild(d);
    } else if (!on && d) d.remove();
  }
  el(k) {
    return this.ui.querySelector(`[data-k="${k}"]`);
  }
  chrome(show) {
    this.chromeOn = show;
    ['.top', '.goal', '#side-l', '#side-r', '#tabs'].forEach((s) => {
      this.ui.querySelector(s).style.visibility = show ? '' : 'hidden';
    });
  }
  sides(show) {
    ['#side-l', '#side-r'].forEach((s) => (this.ui.querySelector(s).style.visibility = show ? '' : 'hidden'));
  }

  /** Updates the top-bar numbers; xp/need (when given) are printed on the level bar so it never reads as empty. */
  setCounts(coins, flakes, level, xpFrac, xp = null, need = null) {
    const set = (k, v, el) => {
      if (this.vals[k] === v) return;
      const grew = this.vals[k] >= 0 && v > this.vals[k];
      const from = this.vals[k];
      this.vals[k] = v;
      const node = this.ui.querySelector(el);
      node.textContent = fmt(v);
      if (grew && k !== 'lvl') {
        // the number rolls up to its new value
        const t0 = performance.now();
        const roll = (now) => {
          if (this.vals[k] !== v) return;
          const q = Math.min(1, (now - t0) / 450);
          node.textContent = fmt(Math.round(from + (v - from) * (1 - (1 - q) ** 3)));
          if (q < 1) requestAnimationFrame(roll);
        };
        requestAnimationFrame(roll);
      }
      if (grew) {
        const p = this.ui.querySelector(el).closest('.pill');
        p.classList.remove('bump');
        void p.offsetWidth;
        p.classList.add('bump');
      }
    };
    set('coin', coins, '#v-coin');
    set('flake', flakes, '#v-flake');
    set('lvl', level, '#v-lvl');
    // a sliver always shows, so a fresh level reads as a bar to fill, not an empty grey slot
    this.ui.querySelector('#v-xp').style.width = `${Math.max(14, Math.round(Math.min(1, xpFrac) * 100))}%`;
    if (xp != null && need != null) {
      // the bar sits in the narrowest pill: the number shrinks as it grows so it never clips
      const n = this.ui.querySelector('#v-xpn'), s = `${fmt(Math.floor(xp))}/${fmt(need)}`;
      if (n.textContent !== s) { n.textContent = s; n.style.fontSize = `calc(var(--u)*${s.length <= 5 ? 11 : s.length <= 7 ? 9.5 : 8})`; }
    }
  }

  setGoal(text, icon = '⭐') {
    const tt = this.ui.querySelector('#goal-t');
    if (tt.textContent === text) return;
    tt.textContent = text;
    this.ui.querySelector('#goal-i').innerHTML = ico(icon);
    this.goalEl.classList.remove('pop');
    void this.goalEl.offsetWidth;
    this.goalEl.classList.add('pop');
  }

  /** Clears the per-screen layer. */
  clearLayer() {
    this.L.innerHTML = '';
  }
  add(html, parent = this.L) {
    const d = document.createElement('div');
    d.innerHTML = iconize(html.trim());
    const el = d.firstElementChild;
    parent.appendChild(el);
    return el;
  }

  /** Opens a sheet; returns its body. Closing calls onClose. Only one sheet at a time. */
  sheet(title, html, { onClose, top = null, bottom = null, cls = '' } = {}) {
    this.closeSheet(true);
    const veil = this.add('<div class="veil"></div>', this.S);
    const sh = this.add(`<div class="sheet ${cls}"><h2>${esc(title)}</h2><div class="body">${iconize(html)}</div></div>`, this.S);
    if (bottom) sh.style.bottom = bottom; // anchored low, so the play above it stays in view
    else sh.style.top = top || 'calc(var(--u)*120 + env(safe-area-inset-top,0px))';
    const close = document.createElement('button');
    close.className = 'close';
    close.innerHTML = `<span>${ico('close')}</span><span class="lbl">${esc(t('close'))}</span>`;
    sh.appendChild(close);
    this.sheetClose = onClose;
    this.tap(close, () => this.closeSheet());
    this.tap(veil, () => { this.closeSheet(); this.catchClick(); }, false);
    // a list taller than the sheet fades at its foot, so the cut row reads as 'scroll for more'
    sh.querySelectorAll('.scroll').forEach((sc) => {
      const more = () => sc.classList.toggle('more', sc.scrollTop + sc.clientHeight < sc.scrollHeight - 4);
      sc.addEventListener('scroll', more, { passive: true });
      requestAnimationFrame(more);
    });
    sh.animate([{ transform: 'translateY(24px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    return sh.querySelector('.body');
  }
  /**
   * An outside tap closes on the press, so the browser's click that follows would land on whatever was under the veil
   * (a tab, a world button). A clear catcher holds that spot for 450 ms, so the click hits nothing.
   */
  catchClick() {
    const c = document.createElement('div');
    c.className = 'catcher';
    this.ui.appendChild(c);
    setTimeout(() => c.remove(), 450);
  }
  closeSheet(silent) {
    if (!this.S.children.length) return;
    this.S.innerHTML = '';
    const f = this.sheetClose;
    this.sheetClose = null;
    if (f && !silent) f();
  }
  get sheetOpen() {
    return this.S.children.length > 0;
  }

  toast(text, color) {
    // one message at a time: a new toast replaces the one still fading, so they never stack
    this.F.querySelectorAll('.toast').forEach((e) => e.remove());
    const el = this.add(`<div class="toast">${esc(text)}</div>`, this.F);
    if (color) el.style.color = color;
    setTimeout(() => el.remove(), 1500);
  }
  /** Floating +number at screen point (CSS px). */
  float(text, x, y, color = '#ffe28a') {
    const el = this.add(`<div class="float">${text}</div>`, this.F);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = color;
    setTimeout(() => el.remove(), 1200);
  }

  /** Cinematic bars and vignette, 0..1. */
  cine(k) {
    this.ui.style.setProperty('--cine', k.toFixed(3));
  }

  // ---------- tutorial spotlight
  /**
   * Shows the spotlight around whatever rectFn() returns (CSS px), with a one-line tip and a Skip button.
   * The rect is re-read every frame by follow(), so it tracks moving 3D targets.
   */
  spot(rectFn, text, onSkip, below = false, step = {}) {
    this.T.innerHTML = '';
    this.spotFn = rectFn;
    this.spotBelow = below; // tip under the hole, for a target with its own title above it
    this.spotEl = this.add('<div class="spot"></div>', this.T);
    // the tip: which step of how many (dots fill as you go), then one short instruction
    const dots = step.n ? `<span class="tipn"><span class="num">${step.n}/${step.total}</span>${Array.from({ length: step.total }, (_, i) => `<i class="${i < step.n - 1 ? 'did' : i === step.n - 1 ? 'now' : ''}"></i>`).join('')}</span>` : '';
    const cheer = step.cheer ? `<span class="tipc">${ico('sparkle')}<span class="lbl">${esc(step.cheer)}</span></span>` : '';
    this.tipEl = this.add(`<div class="tip">${cheer}${dots}<span class="tipt">${esc(text)}</span></div>`, this.T);
    // an animated hand shows the gesture on 3D targets: swipe to rip, tap a card, rub to polish
    this.handEl = step.g ? this.add(`<div class="hand g-${step.g}"><span>👆</span></div>`, this.T) : null;
    const sk = document.createElement('button');
    sk.className = 'skip';
    sk.innerHTML = `<span class="lbl">${esc(t('skip'))}</span>${ico('skip')}`;
    this.T.appendChild(sk);
    this.tap(sk, () => onSkip && onSkip());
    this.ui.classList.toggle('tut-below', below);
    this.ui.classList.toggle('tut-drag', step.g === 'drag'); // the drag lesson hides the buttons it replaces, so its tip never sits on them
    this.goalEl.style.visibility = 'hidden'; // the tip says the same thing while the spotlight is on
    this.follow();
  }
  unspot() {
    this.T.innerHTML = '';
    this.spotFn = null;
    this.ui.classList.remove('tut-below', 'tut-drag');
    this.goalEl.style.visibility = this.chromeOn === false ? 'hidden' : '';
  }
  follow() {
    if (!this.spotFn || !this.spotEl) return;
    const r = this.spotFn();
    if (!r) {
      this.spotEl.style.opacity = '0';
      this.tipEl.style.opacity = '0';
      if (this.handEl) this.handEl.style.opacity = '0';
      return;
    }
    if (this.handEl) this.handEl.style.opacity = '';
    this.lastSpot = r;
    const pad = 8;
    const W = this.ui.clientWidth, H = this.ui.clientHeight;
    Object.assign(this.spotEl.style, { opacity: '1', left: `${r.x - pad}px`, top: `${r.y - pad}px`, width: `${r.w + pad * 2}px`, height: `${r.h + pad * 2}px` });
    const tip = this.tipEl;
    tip.style.opacity = '1';
    const th = tip.offsetHeight, tw = tip.offsetWidth;
    // tip above the hole when there is room, else below; kept inside the screen
    let ty = r.y - pad - th - 12;
    if (ty < H * 0.16 || this.spotBelow) ty = r.y + r.h + pad + 12;
    if (ty + th > H - 8) ty = Math.max(8, r.y - th - 20);
    const tx = Math.max(8, Math.min(W - tw - 8, r.x + r.w / 2 - tw / 2));
    tip.style.left = `${tx}px`;
    tip.style.top = `${ty}px`;
    if (this.handEl) {
      const h = this.handEl;
      h.style.setProperty('--sw', `${Math.round(r.w)}px`);
      h.style.left = `${r.cardX != null ? r.cardX : r.x + r.w / 2}px`;
      h.style.top = `${handY(r, this.handEl.classList.contains('g-swipe') ? 'swipe' : this.handEl.classList.contains('g-drag') ? 'drag' : 'tap')}px`; // tap hand sits in the upper target so it never covers a label under it
      h.style.setProperty('--dh', `${Math.round(r.h - (r.cardH || 0) * 0.5)}px`);
    }
    const sk = this.T.querySelector('.skip');
    // skip sits at the top edge opposite the tip so it never covers the target
    sk.style.top = 'calc(var(--m)*2 + var(--h) + env(safe-area-inset-top,0px))'; // in the goal line's place
    sk.style.left = '50%';
    sk.style.transform = 'translateX(-50%)';
  }

  /**
   * Stuck help, never blocking a tap: level 1 pops the goal line and pulses the nudged control, level 2 adds an
   * animated hand doing the move on the target (swipe, tap or rub), level 3 adds a soft spotlight and one sentence.
   * Level 0 clears it all. `rect` is a function returning the target's rect (it follows moving targets).
   */
  idleHelp(level, rect = null, text = '', g = 'tap', nudged = null) {
    const box = this.ui.querySelector('#GH');
    const r = level >= 2 && rect ? rect() : null;
    const lv = r ? level : Math.min(level, 1);
    this.goalEl.classList.toggle('hint-pop', lv >= 1);
    if (this.helpNudged && this.helpNudged !== nudged) this.helpNudged.classList.remove('hint-nudge');
    this.helpNudged = lv >= 1 ? nudged : null;
    if (nudged) nudged.classList.toggle('hint-nudge', lv >= 1);
    const key = lv >= 2 ? `${lv}|${g}|${text}` : '';
    if (key !== this.helpKey) {
      this.helpKey = key;
      box.innerHTML = lv >= 2 ? `${lv >= 3 ? '<div class="hint-spot"></div>' : ''}<div class="hand hint-hand g-${g}"><span class="hint-finger">👆</span></div>${lv >= 3 && text ? `<div class="hint-tip"><span class="lbl">${esc(text)}</span></div>` : ''}` : '';
      box.innerHTML = iconize(box.innerHTML);
    }
    if (!r) return;
    const h = box.querySelector('.hint-hand'), sp = box.querySelector('.hint-spot'), tip = box.querySelector('.hint-tip');
    h.style.setProperty('--sw', `${Math.round(r.w)}px`);
    h.style.left = `${r.cardX != null ? r.cardX : r.x + r.w / 2}px`;
    h.style.top = `${handY(r, g)}px`;
    h.style.setProperty('--dh', `${Math.round(r.h - (r.cardH || 0) * 0.5)}px`);
    if (sp) Object.assign(sp.style, { left: `${r.x - 10}px`, top: `${r.y - 10}px`, width: `${r.w + 20}px`, height: `${r.h + 20}px` });
    if (tip) {
      const H = this.ui.clientHeight, W = this.ui.clientWidth, th = tip.offsetHeight, tw = tip.offsetWidth;
      let ty = r.y - th - 24;
      if (ty < H * 0.16) ty = Math.min(H - th - 8, r.y + r.h + 24);
      tip.style.left = `${Math.max(8, Math.min(W - tw - 8, r.x + r.w / 2 - tw / 2))}px`;
      tip.style.top = `${ty}px`;
    }
  }

  /** Rect of a DOM element in CSS px relative to the UI root. */
  rectOf(el) {
    if (!el || !el.isConnected) return null;
    const a = el.getBoundingClientRect(), b = this.ui.getBoundingClientRect();
    if (!a.width) return null;
    return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
  }
}
