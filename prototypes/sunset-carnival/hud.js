// PROTOTYPE - NOT FOR PRODUCTION
// DOM HUD on one 8-unit grid: Menu | goal pill (+ progress) | Hint / cash / run timer, a rating + rush row, the
// tycoon side column (Shop, Decor, Night, Photo, Ride, Vault), the paint palette, the labelled action button with a
// hold ring, crosshair, hint pill (max 2 lines), toasts, floating +$ pops, the hero-to-goal edge arrow, the
// non-blocking spotlight tutorial and modal sheets. Every control carries an icon AND a short text label.

import { t } from './i18n.js';

const P = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', hint: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5V14M12 17.5v.5"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M9.5 9.5c0-1.2 1.1-2 2.5-2s2.5.8 2.5 2-1.1 1.7-2.5 2-2.5.8-2.5 2 1.1 2 2.5 2 2.5-.8 2.5-2"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  shop: '<path d="M4 9l1.5-5h13L20 9M4 9h16v2a3 3 0 0 1-5.3 2 3 3 0 0 1-5.4 0A3 3 0 0 1 4 11zM5.5 13.5V20h13v-6.5"/>',
  decor: '<path d="M12 21v-7M12 14c-4 0-6-3-6-6a6 6 0 0 1 12 0c0 3-2 6-6 6zM8 21h8"/>',
  night: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>', day: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  photo: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
  ride: '<path d="M2 19c3 0 4-11 7-11s3 7 6 7 3-9 7-9"/><path d="M2 21h20"/>',
  vault: '<path d="M3 10h18v10H3zM3 10l2-5h14l2 5M12 13v3M9 10V8h6v2"/>',
  grab: '<path d="M7 4h4v6l5 5-3 3-5-5H4v-4h3z"/><path d="M15 20c2.5 0 4-1.5 4-4"/>',
  spray: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
  weld: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', paint: '<path d="M18 3l3 3-9 9-4 1 1-4z"/><path d="M8 16c-3 0-4 2-4 5 3 0 5-1 5-4"/>',
  power: '<path d="M12 3v8"/><path d="M7.5 6.5a7 7 0 1 0 9 0"/>', board: '<path d="M4 7h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z"/><path d="M13 7v12" stroke-dasharray="2 2"/>',
  cut: '<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="M8.5 8.5L20 18M8.5 15.5L20 6"/>', place: '<path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  cheer: '<path d="M5 11l2-7M9 10V3M15 10V3M19 11l-2-7"/><path d="M5 11c0 6 3 9 7 9s7-3 7-9"/>', launch: '<path d="M12 2c3 3 4 7 3 12h-6C8 9 9 5 12 2zM9 14l-3 4h12l-3-4M12 18v4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  // decor cards: one silhouette per item, so a card says what it buys before the 3D ghost shows
  d_umbrella: '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 3v1M12 12v7a2 2 0 0 1-4 0"/>',
  d_bench: '<path d="M4 6h16M4 9h16M3 13h18M6 13v6M18 13v6M6 9v4M18 9v4"/>',
  d_cypress: '<path d="M12 2c3 4 4 9 3 14H9C8 11 9 6 12 2z"/><path d="M12 16v6"/>',
  d_palm: '<path d="M12 21c0-5 .5-9 1-12"/><path d="M13 9c-2-3-6-3-8-1 3-1 5 0 8 1zM13 9c2-3 6-4 8-2-3 0-5 0-8 2zM13 9c-1-3 0-5 2-6-1 2-1 4-2 6z"/>',
  d_flower_arch: '<path d="M5 21V11a7 7 0 0 1 14 0v10"/><circle cx="7" cy="8" r="1.5"/><circle cx="12" cy="4.5" r="1.5"/><circle cx="17" cy="8" r="1.5"/>',
  d_lantern_lamp: '<path d="M12 2v3M9 5h6l1 2v7l-1 2H9l-1-2V7zM12 16v6M9 22h6"/>',
  d_balloon_cluster: '<circle cx="8" cy="7" r="3.5"/><circle cx="16" cy="7" r="3.5"/><circle cx="12" cy="11" r="3.5"/><path d="M12 14.5V22M8 10.5l4 7M16 10.5l-4 7"/>',
  d_cotton_cart: '<circle cx="12" cy="5.5" r="3"/><path d="M12 8.5V11M4 11h16v6H4z"/><circle cx="8" cy="19.5" r="1.8"/><circle cx="16" cy="19.5" r="1.8"/>',
  d_golden_fountain: '<path d="M4 14h16l-2 5H6zM12 14V7M12 7c-2 0-4 2-5 5M12 7c2 0 4 2 5 5M12 3v1.5"/>',
  d_firework_mortar: '<path d="M9 22l1-8h4l1 8zM12 11V9M12 5V3M7 7l1.5 1M17 7l-1.5 1M5 11h2M17 11h2"/>',
  gift: '<path d="M3 9h18v4H3zM5 13v8h14v-8M12 9v12"/><path d="M12 9C10 5 6 5 7 7.5S12 9 12 9zM12 9c2-4 6-4 5-1.5S12 9 12 9z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
  snow: '<path d="M12 2v20M4 7l16 10M4 17L20 7M9 4l3 2 3-2M9 20l3-2 3 2"/>', sound: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>', mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6"/>',
  lang: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  rank: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/>', run: '<circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 2h6M12 2v3"/>',
  tasks: '<path d="M4 6l2 2 3-3M4 12l2 2 3-3M4 18l2 2 3-3M12 6h8M12 12h8M12 18h8"/>', exit: '<path d="M14 4h6v16h-6M10 8l-4 4 4 4M6 12h10"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', drone: '<path d="M5 5h4M15 5h4M7 5v3h10V5M9 8l-2 6h10l-2-6M10 14v3h4v-3"/>',
  turn: '<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 3v5h-5"/>', share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', done: '<path d="M5 12l5 5 9-10"/>', ferris: '<circle cx="12" cy="10" r="7"/><path d="M12 3v14M5 10h14M7 5l10 10M17 5L7 15M8 22l4-5 4 5"/>',
};
/** Inline SVG icon (stroke follows the text colour). */
export function ico(n) { return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.star}</svg>`; }
const fmtCash = (n) => '$' + Math.floor(n).toLocaleString('en-US');

export class HUD {
  constructor(ui, onTap) {
    this.ui = ui; this.onTap = onTap; this.offs = []; this.texts = [];
    ui.innerHTML = `
<div class="goldaura" hidden></div>
<div class="safe" id="h-safe">
  <div class="top">
    <button class="hb" id="h-menu" aria-label="menu">${ico('menu')}<span class="lbl" data-t="b_menu"></span></button>
    <div class="pill goal" id="h-goal"><div class="gt"><i class="gdot"></i><span id="h-gt"></span></div><div class="gline"><div class="gbar"><b id="h-gb"></b></div><span class="gn num" id="h-gn"></span></div></div>
    <div id="h-right">
      <button class="hb" id="h-hint">${ico('hint')}<span class="lbl" data-t="b_hint"></span></button>
      <div class="pill cash" id="h-cash" hidden>${ico('coin')}<span class="lbl num" id="h-cashv"></span></div>
      <div class="pill cash" id="h-timer" hidden>${ico('run')}<span class="lbl num" id="h-timerv"></span></div>
    </div>
  </div>
  <div class="row2" id="h-row2" hidden>
    <div class="pill cash" id="h-rate">${ico('star')}<span class="rstack"><span class="lbl num" id="h-ratev"></span><span class="rl" data-t="s_rating"></span></span></div>
    <div class="pill rush" id="h-rush" hidden>${ico('coin')}<span class="lbl" id="h-rushv"></span></div>
    <div></div>
  </div>
</div>
<div class="hint off" id="h-hintp"></div>
<div class="side" id="h-side" hidden>
  <button class="sb" id="h-shop">${ico('shop')}<span class="lbl" data-t="b_shop"></span></button>
  <button class="sb" id="h-decor">${ico('decor')}<span class="lbl" data-t="b_decor"></span></button>
  <button class="sb" id="h-night">${ico('night')}<span class="lbl" data-t="b_night"></span></button>
  <button class="sb" id="h-photo">${ico('photo')}<span class="lbl" data-t="b_photo"></span></button>
  <button class="sb" id="h-ride">${ico('ride')}<span class="lbl" data-t="b_ride"></span></button>
  <button class="sb" id="h-vault">${ico('vault')}<span class="lbl" data-t="b_vault"></span></button>
</div>
<div class="pal" id="h-pal" hidden></div>
<div class="xh" id="h-xh"><i></i><b></b><div class="xr" id="h-xr"></div></div>
<div class="act" id="h-act">
  <div class="subact" id="h-sub" hidden></div>
  <button class="abtn" id="h-abtn"><span class="ring" id="h-ring"></span><span id="h-aico"></span><span class="lbl" id="h-alb"></span></button>
</div>
<div class="dbar" id="h-dbar" hidden></div>
<div class="pbar" id="h-pbar" hidden></div>
<div class="edge" id="h-edge" hidden><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="rgba(14,22,38,.78)" stroke="#ffc23a" stroke-width="3"/><path d="M14 22h14M22 14l8 8-8 8" fill="none" stroke="#ffe27a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
<div class="stick" id="h-stick"><i id="h-knob"></i></div>
<div class="ftue" id="h-ftue" hidden><div class="dim"></div><div class="fring"><svg class="fhand" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3.6-2.4 6.5-6 6.5h-1c-2 0-3.3-.9-4.4-2.4L4 14.6a1.5 1.5 0 0 1 2.3-1.9L9 15z"/></svg></div><div class="card"><span class="tx" id="h-ftx"></span><span class="st num" id="h-fst"></span><button id="h-fskip"><span class="lbl" data-t="b_skip"></span></button></div></div>
<div class="toast" id="h-toast" hidden></div>
<div class="toast small" id="h-toast2" hidden></div>`;
    const q = (s) => ui.querySelector(s);
    this.el = {
      menu: q('#h-menu'), goal: q('#h-goal'), gt: q('#h-gt'), gb: q('#h-gb'), gn: q('#h-gn'), hint: q('#h-hint'), cash: q('#h-cash'), cashv: q('#h-cashv'), timer: q('#h-timer'), timerv: q('#h-timerv'),
      row2: q('#h-row2'), rate: q('#h-rate'), ratev: q('#h-ratev'), rush: q('#h-rush'), rushv: q('#h-rushv'), hintp: q('#h-hintp'), side: q('#h-side'), pal: q('#h-pal'),
      xh: q('#h-xh'), xr: q('#h-xr'), act: q('#h-act'), sub: q('#h-sub'), abtn: q('#h-abtn'), ring: q('#h-ring'), aico: q('#h-aico'), alb: q('#h-alb'), dbar: q('#h-dbar'), pbar: q('#h-pbar'),
      edge: q('#h-edge'), stick: q('#h-stick'), knob: q('#h-knob'), ftue: q('#h-ftue'), ftx: q('#h-ftx'), fst: q('#h-fst'), fskip: q('#h-fskip'), toast: q('#h-toast'), toast2: q('#h-toast2'), aura: q('.goldaura'),
      shop: q('#h-shop'), decor: q('#h-decor'), night: q('#h-night'), photo: q('#h-photo'), ride: q('#h-ride'), vault: q('#h-vault'),
    };
    this.refresh();
    this.hintT = 0; this.actKey = ''; this.goalKey = '';
  }
  /** Re-applies every static label (after a language change). */
  refresh() { for (const n of this.ui.querySelectorAll('[data-t]')) n.textContent = t(n.getAttribute('data-t')); if (this.actKey) this.setAction(this.actKey, this.actIco, true); }
  tap(el, fn) { this.offs.push(this.onTap(el, fn)); }

  /** Goal pill: the words on one line (shrunk to fit, never wrapped), the count beside the progress bar. */
  setGoal(text, frac) {
    const m = frac >= 0 ? /^(.*?)\s*(\d+\s*\/\s*\d+|\d+\s*%)$/.exec(text) : null, words = m ? m[1] : text, num = m ? m[2].replace(/\s+/g, '') : '';
    this.el.gb.style.width = (Math.max(0, Math.min(1, frac)) * 100).toFixed(1) + '%';
    this.el.gb.parentNode.parentNode.hidden = frac < 0;
    if (num !== this.el.gn.textContent) this.el.gn.textContent = num;
    if (words !== this.el.gt.textContent || this._goalW !== this.el.gt.clientWidth) { this.el.gt.textContent = words; this.fitGoal(); }
  }
  /** Steps the goal font down from 13 to 10 units until the words fit one line. */
  fitGoal() {
    const sp = this.el.gt, u = Math.min(2, Math.max(1, innerWidth * 0.00278)); // the CSS --u unit
    sp.style.fontSize = '';
    for (let f = 13; f > 10 && sp.scrollWidth > sp.clientWidth + 0.5; f -= 0.5) sp.style.fontSize = (f - 0.5) * u + 'px';
    this._goalW = sp.clientWidth;
  }
  popGoal() { const g = this.el.goal; g.classList.remove('gpop'); void g.offsetWidth; g.classList.add('gpop'); }
  /** Action button: label key + icon; hidden when key is null. */
  setAction(key, icon, show = true) {
    this.el.abtn.hidden = !show || !key; this.el.act.hidden = this.el.abtn.hidden && this.el.sub.hidden;
    if (!key || (key === this.actKey && icon === this.actIco && !this._force)) return;
    this.actKey = key; this.actIco = icon; this.el.alb.textContent = t(key); this.el.aico.innerHTML = ico(icon);
  }
  setActionHot(hot) { this.el.abtn.classList.toggle('hot', !!hot); }
  setRing(p) { this.el.ring.style.setProperty('--p', (Math.max(0, Math.min(1, p)) * 100).toFixed(1) + '%'); this.el.xr.style.setProperty('--p', (Math.max(0, Math.min(1, p)) * 100).toFixed(1) + '%'); }
  setXH(show, hot) { this.el.xh.hidden = !show; this.el.xh.classList.toggle('hot', !!hot); }
  setRight(kind) { this.el.hint.hidden = kind !== 'hint'; this.el.cash.hidden = kind !== 'cash'; this.el.timer.hidden = kind !== 'timer'; }
  setCash(n) { const s = fmtCash(n); if (this.el.cashv.textContent !== s) this.el.cashv.textContent = s; }
  setTimer(s) { if (this.el.timerv.textContent !== s) this.el.timerv.textContent = s; }
  setRating(r) { this.el.ratev.textContent = r.toFixed(1); }
  setRush(text) { this.el.rush.hidden = !text; this.el.aura.hidden = !text; if (text) this.el.rushv.textContent = text; }
  showRow2(on) { this.el.row2.hidden = !on; }
  showSide(on) { this.el.side.hidden = !on; }
  setNightBtn(isNight) { const b = this.el.night; b.querySelector('.ico').outerHTML = ico(isNight ? 'day' : 'night'); b.querySelector('.lbl').setAttribute('data-t', isNight ? 'b_day' : 'b_night'); b.querySelector('.lbl').textContent = t(isNight ? 'b_day' : 'b_night'); }
  setBadge(el, on) { el.classList.toggle('badge', !!on); }

  /** Two-line hint pill that fades after `ms`. */
  hint(text, ms = 4200) { const h = this.el.hintp; h.textContent = text; h.classList.remove('off'); clearTimeout(this.hintT); this.hintT = setTimeout(() => h.classList.add('off'), ms); }
  hideHint() { clearTimeout(this.hintT); this.el.hintp.classList.add('off'); }
  toast(text, small) {
    const el = small ? this.el.toast2 : this.el.toast; el.hidden = false; el.textContent = text; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    // with a dialog open the toast sits in the free band above (or below) it, never over its title or buttons
    el.style.top = '';
    const md = this.modalEl && this.modalEl.querySelector('.modal');
    if (md) {
      const r = md.getBoundingClientRect(), R = el.offsetParent ? el.offsetParent.getBoundingClientRect() : { top: 0, height: innerHeight }, h = el.offsetHeight, g = 8;
      const hudB = this.el.goal ? this.el.goal.getBoundingClientRect().bottom - R.top : 0; // the top HUD row stays clear too
      const above = r.top - R.top - hudB, below = R.top + R.height - r.bottom;
      if (above >= h + g * 2) el.style.top = (hudB + above / 2) + 'px';
      else if (below >= h + g * 2) el.style.top = (r.bottom - R.top + g + h / 2) + 'px';
      else { el.hidden = true; return; } // no free band: the dialog itself shows the result
    }
    clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 1950);
  }
  /** Floating +$ at screen point. */
  pop(x, y, text) {
    const p = document.createElement('div'); p.className = 'pop'; p.textContent = text; p.style.left = x + 'px'; p.style.top = y + 'px';
    this.ui.appendChild(p); setTimeout(() => p.remove(), 1150);
  }
  /** Edge arrow at (x, y) pointing angle (radians); hidden when null. */
  edge(x, y, a) { const e = this.el.edge; if (x === null) { e.hidden = true; return; } e.hidden = false; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.transform = `rotate(${a}rad)`; }

  /** Paint palette: colours [{hex, key}], selected index, unlock gold. */
  palette(cols, sel, onPick) {
    const p = this.el.pal; p.innerHTML = '';
    cols.forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'sw' + (i === sel ? ' on' : ''); b.style.background = c.hex; b.setAttribute('aria-label', t(c.key));
      const w = document.createElement('div'); w.style.display = 'flex'; w.style.flexDirection = 'column'; w.style.alignItems = 'center'; w.style.gap = 'calc(var(--u)*2)';
      const n = document.createElement('span'); n.className = 'palname lbl'; n.textContent = t(c.key);
      w.append(b, n); p.appendChild(w); this.tap(b, () => onPick(i)); this.tap(n, () => onPick(i));
    });
  }
  showPalette(on) { this.el.pal.hidden = !on; }

  /** Spotlight tutorial step at screen point (x, y) with radius r (px); null hides it. Skip is bound once. */
  ftue(step, x, y, r, text, idx, total, onSkip, glyph = '') {
    const f = this.el.ftue;
    if (!step) { f.hidden = true; return; }
    if (f.dataset.g !== glyph) f.dataset.g = glyph; // 'drag' | 'swipe': an animated hand inside the ring shows the gesture
    f.hidden = false; f.style.setProperty('--fx', x + 'px'); f.style.setProperty('--fy', y + 'px'); f.style.setProperty('--fr', r + 'px');
    this.el.ftx.textContent = text; this.el.fst.textContent = `${idx}/${total}`;
    if (!this._skipBound) { this._skipBound = true; this.tap(this.el.fskip, () => onSkip()); }
  }

  /** Bottom sub-buttons above the action button [{icon, key, fn, id}]. */
  subButtons(list) {
    const s = this.el.sub; s.innerHTML = ''; s.hidden = !list || !list.length; this.el.act.hidden = this.el.abtn.hidden && s.hidden; if (!list) return;
    for (const b of list) { const el = document.createElement('button'); el.className = 'hb'; el.innerHTML = ico(b.icon) + `<span class="lbl">${t(b.key)}</span>`; s.appendChild(el); this.tap(el, b.fn); }
  }

  /** A modal sheet; body(el) fills it. Returns close(). */
  modal(titleKey, body, onClose) {
    this.closeModal();
    const bg = document.createElement('div'); bg.className = 'mbg';
    bg.innerHTML = `<div class="modal" role="dialog"><div class="mhead"><div class="mtitle">${t(titleKey)}</div><button class="cbtn" id="m-close">${ico('close')}<span class="lbl">${t('b_close')}</span></button></div><div class="mbody" style="display:flex;flex-direction:column;gap:calc(var(--u)*10);min-height:0"></div></div>`;
    this.ui.appendChild(bg); this.modalEl = bg; this.modalClose = onClose; this.ui.classList.add('mopen');
    body(bg.querySelector('.mbody'));
    this.tap(bg.querySelector('#m-close'), () => this.closeModal());
    return () => this.closeModal();
  }
  closeModal() { if (this.modalEl) { this.modalEl.remove(); this.modalEl = null; this.ui.classList.remove('mopen'); const f = this.modalClose; this.modalClose = null; if (f) f(); } }
  get modalOpen() { return !!this.modalEl; }
  dispose() { for (const f of this.offs) f(); this.ui.innerHTML = ''; }
}
export { fmtCash };
