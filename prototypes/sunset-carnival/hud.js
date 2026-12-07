// DOM HUD on one 8-unit grid: Menu | goal pill (+ progress) | Hint / cash / run timer, a rating + rush row, the
// tycoon side column (Shop, Decor, Night, Photo, Ride, Vault), the paint palette, the labelled action button with a
// hold ring, crosshair, hint pill (max 2 lines), toasts, floating +$ pops, the hero-to-goal edge arrow, the
// non-blocking spotlight tutorial and modal sheets. Every control carries an icon AND a short text label.

import { t } from './i18n.js';
import { ToastMerger } from './hud-tactile.js';

const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const P = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/>', hint: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5V14M12 17.5v.5"/>',
  coin: '<circle cx="12" cy="12" r="9.2" fill="currentColor" fill-opacity="0.18"/><circle cx="12" cy="12" r="9.2"/><path d="M12 5.6v1.9m0 9v1.9M14.6 9.3c-.4-1.1-1.4-1.8-2.6-1.8-1.6 0-2.7.9-2.7 2.1 0 1.4 1.3 1.9 2.7 2.4s2.7 1 2.7 2.4c0 1.2-1.1 2.1-2.7 2.1-1.2 0-2.2-.7-2.6-1.8"/>',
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
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  turn: '<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 3v5h-5"/>', share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', party: '<path d="M4 21l4-13 9 9z"/><path d="M8 8l9 9M13 3v2M18 6l1.5-1.5M21 11h-2M15 9c1-2 3-2 4-1"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-5-4-7-5-12-2 3-3 5-3 7-1-1-2-2-2-4-2 2-4 5-4 9 0 4 3 7 7 7z"/>', crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>', heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  wave: '<path d="M7 11V5a1.5 1.5 0 0 1 3 0v5M10 9V3.5a1.5 1.5 0 0 1 3 0V10M13 9.5V5a1.5 1.5 0 0 1 3 0v6M16 9a1.5 1.5 0 0 1 3 0v5c0 4-3 7-7 7-3 0-5-1.5-6.5-4L3.5 13a1.5 1.5 0 0 1 2.5-1.6L7 13"/>', done: '<path d="M5 12l5 5 9-10"/>', ferris: '<circle cx="12" cy="10" r="7"/><path d="M12 3v14M5 10h14M7 5l10 10M17 5L7 15M8 22l4-5 4 5"/>', more: '<circle cx="6" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="18" cy="12" r="1.8" fill="currentColor"/>',
};
/** Inline SVG icon (stroke follows the text colour). */
export function ico(n) { return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.star}</svg>`; }
const CASH_UNITS = ['', 'K', 'M', 'B', 'T', 'Qa'];
/** Compact number formatter: 999 -> "999", 6267 -> "6.27K", 12500 -> "12.5K", 1500000 -> "1.5M". */
export function fmtNum(n) {
  const neg = n < 0 ? '-' : '';
  let v = Math.floor(Math.abs(Number(n) || 0));
  if (v < 1000) return neg + String(v);
  let u = 0;
  while (v >= 1000 && u < CASH_UNITS.length - 1) { v /= 1000; u++; }
  const dec = v < 10 ? 2 : v < 100 ? 1 : 0;
  const pow = 10 ** dec;
  let r = Math.round(v * pow) / pow;
  if (r >= 1000 && u < CASH_UNITS.length - 1) { r /= 1000; u++; }
  return neg + String(r).replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1') + CASH_UNITS[u];
}
const fmtCash = (n) => '$' + fmtNum(n);

export class HUD {
  constructor(ui, onTap) {
    this.ui = ui; this.onTap = onTap; this.offs = []; this.texts = [];
    const fonts = typeof document !== 'undefined' && document.fonts; // a late web font changes text widths: refit the goal
    if (fonts && fonts.addEventListener) { const f = () => this.relayout(); fonts.addEventListener('loadingdone', f); this.offs.push(() => fonts.removeEventListener('loadingdone', f)); if (fonts.ready) fonts.ready.then(f, () => {}); }
    // listeners of rebuilt controls live in scoped lists that are freed when their panel, palette or bar is rebuilt
    this._modalOffs = []; this._mheadOffs = []; this._palOffs = []; this._subOffs = []; this._barOffs = []; this._polOffs = [];
    ui.innerHTML = `
<div class="goldaura" hidden></div>
<div class="safe" id="h-safe">
  <div class="top" id="h-top">
    <button class="hb" id="h-menu" aria-label="menu">${ico('menu')}<span class="lbl" data-t="b_menu"></span></button>
    <div class="tmid">
      <div class="pill goal" id="h-goal" role="button"><div class="gt"><i class="gdot"></i><span id="h-gt"></span></div><div class="gline"><div class="gbar"><b id="h-gb"></b></div><span class="gn num" id="h-gn"></span></div></div>
      <div class="pill pstat" id="h-pstat" hidden>
        <span class="ps-r" id="h-rate">${ico('star')}<b class="num" id="h-ratev">2.0</b></span>
        <i class="ps-sep"></i>
        <span class="ps-p" id="h-party">${ico('party')}<i class="pbar2"><b id="h-partyb"></b></i></span>
      </div>
    </div>
    <div id="h-right">
      <div class="pill cash" id="h-cash" hidden>${ico('coin')}<span class="lbl num" id="h-cashv"></span></div>
      <div class="pill cash" id="h-timer" hidden>${ico('run')}<span class="lbl num" id="h-timerv"></span></div>
    </div>
  </div>
  <div class="row2" id="h-row2" hidden>
    <button class="hb" id="h-hint">${ico('hint')}<span class="lbl" data-t="b_hint"></span></button>
  </div>
  <div class="pill rush" id="h-rush" hidden>${ico('coin')}<span class="lbl num" id="h-rushv"></span></div>
</div>
<div class="hint off" id="h-hintp"></div>
<div class="side" id="h-side" hidden>
  <div class="smain">
    <button class="sb" id="h-shop">${ico('shop')}<span class="lbl" data-t="b_shop"></span></button>
    <button class="sb" id="h-decor">${ico('decor')}<span class="lbl" data-t="b_decor"></span></button>
    <button class="sb smore" id="h-more" aria-expanded="false">${ico('more')}<span class="lbl" data-t="b_more"></span></button>
  </div>
  <div class="sdraw" id="h-drawer" hidden>
    <button class="sb" id="h-night">${ico('night')}<span class="lbl" data-t="b_night"></span></button>
    <button class="sb" id="h-photo">${ico('photo')}<span class="lbl" data-t="b_photo"></span></button>
    <button class="sb" id="h-ride">${ico('ride')}<span class="lbl" data-t="b_ride"></span></button>
    <button class="sb" id="h-vault">${ico('vault')}<span class="lbl" data-t="b_vault"></span></button>
  </div>
</div>
<div class="pal" id="h-pal" hidden></div>
<div class="xh" id="h-xh"><i></i><b></b><div class="xr" id="h-xr"></div></div>
<div class="act" id="h-act">
  <div class="subact" id="h-sub" hidden></div>
  <button class="abtn" id="h-abtn" data-hold="1"><span class="ring" id="h-ring"></span><span id="h-aico"></span><span class="lbl" id="h-alb"></span></button>
</div>
<div class="dbar" id="h-dbar" hidden></div>
<div class="pbar" id="h-pbar" hidden></div>
<div class="stallhand" id="h-stall" hidden><svg class="shand" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3.6-2.4 6.5-6 6.5h-1c-2 0-3.3-.9-4.4-2.4L4 14.6a1.5 1.5 0 0 1 2.3-1.9L9 15z"/></svg><span class="lbl" data-t="st_walk"></span></div>
<div class="dpill num" id="h-dist" hidden></div>
<div class="partyfx" id="h-partyfx" hidden></div>
<div class="edge" id="h-edge" hidden><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" fill="rgba(14,22,38,.78)" stroke="#ffc23a" stroke-width="3"/><path d="M14 22h14M22 14l8 8-8 8" fill="none" stroke="#ffe27a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
<div class="stick" id="h-stick"><i id="h-knob"></i></div>
<div class="ftue" id="h-ftue" hidden><div class="dim"></div><div class="fring"><svg class="fhand" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5c0 3.6-2.4 6.5-6 6.5h-1c-2 0-3.3-.9-4.4-2.4L4 14.6a1.5 1.5 0 0 1 2.3-1.9L9 15z"/></svg></div><div class="card"><span class="fbadge num" id="h-fbadge"></span><span class="fico" id="h-fico"></span><span class="tstack2"><span class="tx" id="h-ftx"></span><span class="tsub" id="h-fsub"></span></span><span class="frew num" id="h-frew">+$20</span><span class="st num" id="h-fst"></span><button id="h-fskip"><span class="lbl" data-t="b_skip"></span></button><i class="fprog"><b id="h-fpb"></b></i></div></div>
<div class="coach" id="h-coach" role="button" hidden><span class="cico" id="h-cico"></span><span class="ctxt"><b id="h-ct"></b><small id="h-cs"></small></span></div>
<div class="fcele" id="h-fcele" hidden><i class="fchk">${ico('done')}</i><b class="fok"></b><span class="spk"></span><span class="spk"></span><span class="spk"></span><span class="spk"></span><span class="spk"></span><span class="spk"></span><span class="spk"></span><span class="spk"></span></div>
<div class="toast" id="h-toast" hidden></div>
<div class="tstack" id="h-toast2"></div>`;
    const q = (s) => ui.querySelector(s);
    this.el = {
      top: q('#h-top'), menu: q('#h-menu'), goal: q('#h-goal'), pstat: q('#h-pstat'), gt: q('#h-gt'), gb: q('#h-gb'), gn: q('#h-gn'), hint: q('#h-hint'), cash: q('#h-cash'), cashv: q('#h-cashv'), timer: q('#h-timer'), timerv: q('#h-timerv'),
      row2: q('#h-row2'), rate: q('#h-rate'), ratev: q('#h-ratev'), rush: q('#h-rush'), rushv: q('#h-rushv'), hintp: q('#h-hintp'), side: q('#h-side'), drawer: q('#h-drawer'), more: q('#h-more'), pal: q('#h-pal'),
      xh: q('#h-xh'), xr: q('#h-xr'), act: q('#h-act'), sub: q('#h-sub'), abtn: q('#h-abtn'), ring: q('#h-ring'), aico: q('#h-aico'), alb: q('#h-alb'), dbar: q('#h-dbar'), pbar: q('#h-pbar'),
      edge: q('#h-edge'), stall: q('#h-stall'), stick: q('#h-stick'), knob: q('#h-knob'), ftue: q('#h-ftue'), ftx: q('#h-ftx'), fsub: q('#h-fsub'), fico: q('#h-fico'), fpb: q('#h-fpb'), fcele: q('#h-fcele'), fst: q('#h-fst'), fskip: q('#h-fskip'), coach: q('#h-coach'), cico: q('#h-cico'), ct: q('#h-ct'), cs: q('#h-cs'), toast: q('#h-toast'), toast2: q('#h-toast2'), aura: q('.goldaura'), party: q('#h-party'), partyb: q('#h-partyb'), partyfx: q('#h-partyfx'), dist: q('#h-dist'), fbadge: q('#h-fbadge'), frew: q('#h-frew'),
      shop: q('#h-shop'), decor: q('#h-decor'), night: q('#h-night'), photo: q('#h-photo'), ride: q('#h-ride'), vault: q('#h-vault'),
    };
    this.refresh();
    this.hintT = 0; this.coachT = 0; this.actKey = ''; this.goalKey = ''; this.drawerOpen = false;
    this.tap(this.el.coach, () => this.hideCoach());
    this.tap(this.el.more, () => this.setDrawer(!this.drawerOpen));
    // toasts: one celebration at a time (queued, never overwritten) plus up to 3 merged small lines
    this.tm = new ToastMerger({ maxParts: 3 }); this._cele = null; this._rows = new Map(); this._flying = 0;
    this.cashT = null; this.cashS = 0; this._bumpT = 0; this._last = performance.now(); this.raf = 0;
  }
  /** Re-applies every static label (after a language change). */
  refresh() { for (const n of this.ui.querySelectorAll('[data-t]')) n.textContent = t(n.getAttribute('data-t')); if (this.actKey) this.setAction(this.actKey, this.actIco, true); }
  /** Binds a tap; the listener lands in the list of the panel the control lives in (freed when that panel goes). */
  tap(el, fn, scope) {
    const sc = scope || (this.modalEl && (this.modalEl.contains(el) || !el.isConnected) ? 'modal' : this.el && this.el.pal.contains(el) ? 'pal' : this.el && this.el.sub.contains(el) ? 'sub' : this.el && (this.el.dbar.contains(el) || this.el.pbar.contains(el)) ? 'bar' : '');
    const off = this.onTap(el, fn); (sc ? this['_' + sc + 'Offs'] : this.offs).push(off); return off;
  }
  /** Frees the listeners of one scope ('modal' | 'pal' | 'sub' | 'bar' | 'pol'). */
  clearScope(sc) { const L = this['_' + sc + 'Offs']; if (!L) return; for (const f of L) f(); L.length = 0; }

  /** Goal pill: the words on one line (shrunk to fit, never wrapped), the count beside the progress bar. */
  setGoal(text, frac) {
    const m = frac >= 0 ? /^(.*?)\s*(\d+\s*\/\s*\d+|\d+\s*%)$/.exec(text) : null, words = m ? m[1] : text, num = m ? m[2].replace(/\s+/g, '') : '';
    this.el.gb.style.width = (Math.max(0, Math.min(1, frac)) * 100).toFixed(1) + '%';
    this.el.gb.parentNode.parentNode.hidden = frac < 0;
    if (num !== this.el.gn.textContent) this.el.gn.textContent = num;
    if (words !== this.el.gt.textContent || this._goalW < 0) { this.el.gt.textContent = words; this.fitGoal(); }
  }
  /** Steps the goal font down from 13 to 10 units until the words fit one line, then wraps to two. */
  fitGoal() {
    const sp = this.el.gt, u = Math.min(2, Math.max(1.1, Math.min(innerWidth * 0.00278, innerHeight * 0.0015))); // the CSS --u unit: clamp(1.1px, min(0.278vw, 0.15vh), 2px)
    sp.style.fontSize = ''; sp.style.whiteSpace = ''; sp.style.overflow = ''; sp.style.lineHeight = '';
    for (let f = 13; f > 10 && sp.scrollWidth > sp.clientWidth + 0.5; f -= 0.5) sp.style.fontSize = (f - 0.5) * u + 'px';
    const wrap = sp.scrollWidth > sp.clientWidth + 0.5; // still too long at the smallest size: wrap to two lines, never clip
    sp.style.whiteSpace = wrap ? 'normal' : ''; sp.style.overflow = wrap ? 'visible' : ''; sp.style.lineHeight = wrap ? '1.3' : '';
    this._goalW = sp.clientWidth;
  }
  /** The screen size changed: the goal words are fitted again on the next update. */
  relayout() { this._goalW = -1; if (!this.disposed && this.el && this.el.gt.textContent) this.fitGoal(); }
  popGoal() { const g = this.el.goal; g.classList.remove('gpop'); void g.offsetWidth; g.classList.add('gpop'); }
  /** Action button: label key + icon; hidden when key is null. */
  setAction(key, icon, show = true) {
    this.el.abtn.hidden = !show || !key; this.el.act.hidden = this.el.abtn.hidden && this.el.sub.hidden;
    if (!key || (key === this.actKey && icon === this.actIco && !this._force)) return;
    this.actKey = key; this.actIco = icon; this.el.alb.textContent = t(key); this.el.aico.innerHTML = ico(icon);
  }
  setActionHot(hot) { const v = !!hot; if (this._actHot === v) return; this._actHot = v; this.el.abtn.classList.toggle('hot', v); }
  setRing(p) {
    const q = Math.round(Math.max(0, Math.min(1, p)) * 1000);
    if (this._ringQ === q) return; this._ringQ = q;
    const s = (q * 0.1).toFixed(1) + '%';
    this.el.ring.style.setProperty('--p', s); this.el.xr.style.setProperty('--p', s);
  }
  /** Reticle style per tool: 'vac' | 'weld' (gold brackets), 'wash' (aqua spray ring), 'paint' (ring in the live swatch colour), 'default'. */
  setXHMode(mode, color) {
    const x = this.el.xh; if (x.dataset.mode !== mode) x.dataset.mode = mode;
    if (color && color !== this._xc) { this._xc = color; x.style.setProperty('--xc', color); }
  }
  setXH(show, hot) {
    const s = !!show, h = !!hot;
    if (this._xhS !== s) { this._xhS = s; this.el.xh.hidden = !s; }
    if (this._xhH !== h) { this._xhH = h; this.el.xh.classList.toggle('hot', h); }
  }
  setRight(kind) { this.el.cash.hidden = kind !== 'cash'; this.el.timer.hidden = kind !== 'timer'; }
  /** Row 2 by phase: restoring shows the Hint button; the open park uses the sleek single-row top bar instead. */
  setRow2(park) { this.el.hint.hidden = park; this._parkTop = !!park; this._syncTop(); }
  /** Live mini-event progress in the center top pill (null restores the compact ★ Rating + Party bar). */
  setEventGoal(text, frac) {
    this._evOn = !!text;
    if (text) this.setGoal(text, frac);
    this._syncTop();
  }
  _syncTop() {
    const useStat = !!(this._parkTop && !this._rideTop && !this._evOn);
    this.el.goal.hidden = useStat;
    this.el.pstat.hidden = !useStat;
    this.ui.classList.toggle('parkon', !!this._parkTop && !this._rideTop);
  }
  setRideTop(on) { this._rideTop = !!on; this._syncTop(); }
  /** Collapsible Park Drawer for secondary tools (Night, Photo, Ride, Vault). */
  setDrawer(open) {
    const on = !!open && !this.el.side.hidden;
    if (this.drawerOpen === on && this.el.drawer.hidden === !on) return;
    this.drawerOpen = on;
    this.el.drawer.hidden = !on;
    this.el.side.classList.toggle('open', on);
    this.el.more.classList.toggle('on', on);
    if (on) this.el.more.classList.remove('badge');
    this.el.more.setAttribute('aria-expanded', on ? 'true' : 'false');
    this.el.more.querySelector('.ico').outerHTML = ico(on ? 'close' : 'more');
  }
  /** Cash target; the pill counts up (or down) to it and bumps on every gain. */
  setCash(n) {
    if (this.cashT === null || RM) { this.cashS = n; this._showCash(); }
    else if (n > this.cashT + 0.5) this._bump();
    this.cashT = n;
  }
  _showCash() { const s = fmtCash(this.cashS); if (this.el.cashv.textContent !== s) this.el.cashv.textContent = s; }
  _bump() {
    const now = performance.now(); if (now - this._bumpT < 140) return; this._bumpT = now;
    const c = this.el.cash; c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
  }
  /** Per-frame UI life (driven by main game rAF — no second rAF loop): cash count-up and the toast queue. */
  tick(dtArg) {
    if (this.disposed || document.hidden) { this._last = performance.now(); return; }
    const now = performance.now();
    const dt = dtArg !== undefined ? Math.min(0.1, Math.max(0, dtArg)) : Math.min(0.1, (now - this._last) / 1000);
    this._last = now;
    if (this.cashT !== null && this.cashS !== this.cashT) {
      const d = this.cashT - this.cashS; this.cashS = Math.abs(d) < 1 ? this.cashT : this.cashS + d * Math.min(1, dt * 9) + Math.sign(d) * Math.min(Math.abs(d), dt * 40);
      this._showCash();
    }
    const r = this.tm.step(dt), cel = this.tm._celebrating;
    if (cel !== this._cele) { this._cele = cel; if (cel) this._showBig(cel.text); else this.el.toast.hidden = true; }
    this._renderRows(r.lines);
  }
  _tick() { this.tick(); }
  /** Party meter 0..1 inside the single-row top bar; `on` plays the Carnival Party edge shimmer. */
  setParty(frac, on, show = true) {
    const q = Math.round(Math.max(0, Math.min(1, frac)) * 200), full = frac >= 0.999 || !!on, fx = !!on;
    if (this._pQ !== q) { this._pQ = q; this.el.partyb.style.width = (q * 0.5).toFixed(1) + '%'; }
    if (this._pFull !== full) { this._pFull = full; this.el.pstat.classList.toggle('full', full); }
    if (this._pFx !== fx) { this._pFx = fx; this.el.partyfx.hidden = !fx; }
  }
  /** Distance pill beside the edge arrow ("14m"); `bright` when the hero turns toward the goal; null hides it. */
  dist(x, y, text, bright) {
    const d = this.el.dist; if (x === null) { if (!d.hidden) d.hidden = true; return; }
    if (d.hidden) d.hidden = false; if (d.textContent !== text) d.textContent = text; d.classList.toggle('near', !!bright);
    d.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
  }
  /** Banner for a big moment (star milestone, VIP, party): rides the celebration queue. */
  banner(text) { this.toast(text); }
  setTimer(s) { if (this.el.timerv.textContent !== s) this.el.timerv.textContent = s; }
  setRating(r) { const s = r.toFixed(1); if (this._rateTxt !== s) { this._rateTxt = s; this.el.ratev.textContent = s; } }
  setRush(text) {
    const s = text || '';
    if (this._rushTxt === s) return;
    this._rushTxt = s;
    const on = !!s;
    this.el.rush.hidden = !on; this.el.aura.hidden = !on; this.ui.classList.toggle('rushon', on);
    if (on) this.el.rushv.textContent = s;
  }
  showRow2(on) { this.el.row2.hidden = !on; this.ui.classList.toggle('r2', !!on); }
  showSide(on) { const s = this.el.side; if (on && s.hidden) { s.classList.remove('enter'); void s.offsetWidth; s.classList.add('enter'); } s.hidden = !on; if (!on && this.drawerOpen) this.setDrawer(false); this.ui.classList.toggle('sideon', !!on); }
  setNightBtn(isNight) { const b = this.el.night; b.querySelector('.ico').outerHTML = ico(isNight ? 'day' : 'night'); b.querySelector('.lbl').setAttribute('data-t', isNight ? 'b_day' : 'b_night'); b.querySelector('.lbl').textContent = t(isNight ? 'b_day' : 'b_night'); }
  setBadge(el, on) { el.classList.toggle('badge', !!on); }

  /** Two-line hint pill that fades after `ms` (yields to active coach or top FTUE card so top banners never overlap). */
  hint(text, ms = 4200) {
    if ((this.el.coach && !this.el.coach.hidden) || (this.el.ftue && !this.el.ftue.hidden && this.el.ftue.classList.contains('topcard'))) return;
    const h = this.el.hintp; h.textContent = text; h.classList.remove('off'); clearTimeout(this.hintT); this.hintT = setTimeout(() => h.classList.add('off'), ms);
  }
  /** Stuck-player help, 0 clears: 1 the goal, Hint button and edge arrow pulse; 2 adds a hand dragging on the stick
   *  zone with a short label; 3 also shows the stage hint text (the caller passes it). */
  stall(level, text) {
    if (level === (this.stallLv || 0)) return; this.stallLv = level;
    for (const e of [this.el.goal, this.el.hint, this.el.edge]) if (e) e.classList.toggle('nudge', level >= 1);
    if (level === 1) this.popGoal();
    this.el.stall.hidden = level < 2;
    if (level >= 3 && text) this.hint(text, 6000);
  }
  hideHint() { clearTimeout(this.hintT); this.el.hintp.classList.add('off'); }
  /** Queue a toast: big ones play one at a time, small ones merge into a short stack (same words refresh, never repeat). */
  toast(text, small) {
    if (small) this.tm.pushPart(text, text, 2.2, 1);
    else this.tm.pushCelebration(text, text, 1.9, 1);
    this._tick();
  }
  /** Where a toast may sit with a dialog open: the free band above or below it, never over its title or buttons. */
  _place(el, h) {
    el.style.top = '';
    const md = this.modalEl && this.modalEl.querySelector('.modal');
    if (!md) return true;
    const r = md.getBoundingClientRect(), R = this.ui.getBoundingClientRect(), g = 8;
    const hudB = this.el.goal ? this.el.goal.getBoundingClientRect().bottom - R.top : 0; // the top HUD row stays clear too
    const above = r.top - R.top - hudB, below = R.top + R.height - r.bottom;
    if (above >= h + g * 2) el.style.top = (hudB + above / 2) + 'px';
    else if (below >= h + g * 2) el.style.top = (r.bottom - R.top + g + h / 2) + 'px';
    else return false; // no free band: the dialog itself shows the result
    return true;
  }
  _showBig(text) {
    this.hideCoach(); // never stack a celebration banner over a contextual coach card
    const el = this.el.toast; el.hidden = false; el.innerHTML = `${ico('star')}<span class="tt"></span>${ico('star')}`; el.querySelector('.tt').textContent = text;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    if (!this._place(el, el.offsetHeight)) el.hidden = true;
  }
  _renderRows(lines) {
    const st = this.el.toast2, want = new Set(lines);
    let changed = false;
    for (const [k, row] of this._rows) if (!want.has(k)) { changed = true; this._rows.delete(k); row.classList.add('out'); setTimeout(() => row.remove(), 220); }
    for (const k of lines) if (!this._rows.has(k)) {
      changed = true;
      const row = document.createElement('div'); row.className = 'trow'; row.innerHTML = `<i class="tdot"></i><span></span>`; row.lastChild.textContent = k;
      st.appendChild(row); this._rows.set(k, row);
    }
    const vis = this._rows.size > 0;
    if (st.hidden === vis) st.hidden = !vis;
    if (changed && vis && !this._place(st, st.offsetHeight)) st.hidden = true; // measure only when rows actually changed (never 60x/s)
  }
  /** Invalidates cached cash-coin flight coordinates after resize. */
  invalidateLayout() { this._cashXY = null; }
  /** Floating +$ at screen point. */
  pop(x, y, text) {
    const p = document.createElement('div'); p.className = 'pop'; p.textContent = text; p.style.left = x + 'px'; p.style.top = y + 'px';
    this.ui.appendChild(p); setTimeout(() => p.remove(), 1150);
    // a coin arcs from the guest into the cash pill, which bumps as it lands
    const c = this.el.cash; if (RM || c.hidden || this._flying >= 4 || !c.animate || !/^\+\$/.test(text)) return;
    if (!this._cashXY) {
      const R = this.ui.getBoundingClientRect(), b = c.querySelector('.ico').getBoundingClientRect();
      if (b.width > 0) this._cashXY = [b.left + b.width / 2 - R.left, b.top + b.height / 2 - R.top];
    }
    if (!this._cashXY) return;
    const [tx, ty] = this._cashXY;
    const f = document.createElement('div'); f.className = 'cfly'; f.innerHTML = ico('coin'); f.style.left = x + 'px'; f.style.top = y + 'px'; this.ui.appendChild(f); this._flying++;
    const dx = tx - x, dy = ty - y;
    const a = f.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
      { transform: `translate(calc(-50% + ${dx * 0.25}px),calc(-50% + ${dy * 0.1 - 40}px)) scale(1.15)`, opacity: 1, offset: 0.3 },
      { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.7)`, opacity: 1 },
    ], { duration: 720, easing: 'cubic-bezier(.45,0,.75,.6)', delay: 120, fill: 'both' });
    a.onfinish = () => { f.remove(); this._flying--; this._bump(); };
  }
  /** Edge arrow at (x, y) pointing angle (radians); hidden when null. */
  edge(x, y, a) { const e = this.el.edge; if (x === null) { if (!e.hidden) e.hidden = true; return; } if (e.hidden) e.hidden = false; e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${a.toFixed(3)}rad)`; } // transform only: no per-frame left/top layout

  /** Paint palette: colours [{hex, key}], selected index, unlock gold. */
  palette(cols, sel, onPick) {
    const p = this.el.pal; this.clearScope('pal'); p.innerHTML = '';
    cols.forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'sw' + (i === sel ? ' on' : ''); b.style.background = c.hex; b.setAttribute('aria-label', t(c.key));
      const w = document.createElement('div'); w.style.display = 'flex'; w.style.flexDirection = 'column'; w.style.alignItems = 'center'; w.style.gap = 'calc(var(--u)*2)';
      const n = document.createElement('span'); n.className = 'palname lbl'; n.textContent = t(c.key);
      w.append(b, n); p.appendChild(w); this.tap(b, () => onPick(i)); this.tap(n, () => onPick(i));
    });
  }
  showPalette(on) { if (this.el.pal.hidden === !on) return; this.el.pal.hidden = !on; if (this.onPalette) this.onPalette(on); }

  /** Spotlight tutorial step at screen point (x, y) with radius r (px); null hides it. Skip is bound once. */
  ftue(step, x, y, r, text, idx, total, onSkip, glyph = '', icon = '', reward = 0, sub = '') {
    const f = this.el.ftue;
    if (!step) { f.hidden = true; return; }
    if (f.dataset.g !== glyph) f.dataset.g = glyph; // 'drag' | 'swipe' | 'tap' | 'hold' | 'hold-drag'
    const hs = x < (this.ui.clientWidth || 360) / 2 ? 'r' : 'l'; if (f.dataset.hs !== hs) f.dataset.hs = hs; // tap/hold hand comes in from the open side, never over the button's label
    const ix = Math.round(x), iy = Math.round(y), ir = Math.round(r);
    if (f.hidden) f.hidden = false;
    if (this._fx !== ix) f.style.setProperty('--fx', ix + 'px');
    if (this._fy !== iy) f.style.setProperty('--fy', iy + 'px');
    if (this._fr !== ir) { this._fr = ir; f.style.setProperty('--fr', ir + 'px'); }
    if (this.el.ftx.textContent !== text || this.el.fsub.textContent !== (sub || '')) {
      this.el.ftx.textContent = text; this.el.fsub.textContent = sub || ''; this.el.fico.innerHTML = icon ? ico(icon) : '';
      const c = f.querySelector('.card'); c.classList.remove('fin'); void c.offsetWidth; c.classList.add('fin');
    }
    const bt = t('ftue_step', { n: idx, t: total }); if (this.el.fbadge.textContent !== bt) this.el.fbadge.textContent = bt;
    this.el.frew.hidden = !reward; if (reward) this.el.frew.textContent = '+$' + reward;
    this.el.fpb.style.width = ((idx - 1) / total * 100).toFixed(1) + '%';
    this._fx = ix; this._fy = iy;
    if (!this._skipBound) { this._skipBound = true; this.tap(this.el.fskip, () => onSkip()); }
  }
  /** Non-blocking contextual feature coach pill (tap or timeout dismisses it). */
  coach(icon, title, sub, ms = 6000) {
    this.hideHint();
    const c = this.el.coach; clearTimeout(this.coachT);
    this.el.cico.innerHTML = ico(icon || 'hint'); this.el.ct.textContent = title || ''; this.el.cs.textContent = sub || '';
    c.hidden = false; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
    this.coachT = setTimeout(() => { c.hidden = true; }, ms);
  }
  hideCoach() { clearTimeout(this.coachT); if (this.el && this.el.coach) this.el.coach.hidden = true; }

  /** A finished tutorial step: a check pops in the spotlight ring with a short cheer and a spark ring. */
  ftueCelebrate(text) {
    const c = this.el.fcele; if (this._fx === undefined) return;
    c.style.left = this._fx + 'px'; c.style.top = this._fy + 'px'; c.querySelector('.fok').textContent = text;
    c.hidden = false; c.classList.remove('go'); void c.offsetWidth; c.classList.add('go');
    if (!c._bound) { c._bound = true; c.querySelector('.fok').addEventListener('animationend', () => { c.hidden = true; }); } // ends with its own animation, however late it started
  }
  /** Bottom sub-buttons above the action button [{icon, key, fn, id}]. */
  subButtons(list) {
    const s = this.el.sub; this.clearScope('sub'); s.innerHTML = ''; s.hidden = !list || !list.length; this.el.act.hidden = this.el.abtn.hidden && s.hidden; if (!list) return;
    for (const b of list) { const el = document.createElement('button'); el.className = 'hb'; el.innerHTML = ico(b.icon) + `<span class="lbl">${t(b.key)}</span>`; s.appendChild(el); this.tap(el, b.fn); }
  }

  /** A modal sheet; body(el) fills it. Returns close(). */
  modal(titleKey, body, onClose, opts = {}) {
    this.closeModal();
    const bg = document.createElement('div'); bg.className = 'mbg';
    const cash = opts.cash !== undefined ? `<div class="pill cash mcash">${ico('coin')}<span class="lbl num" id="m-cash">${fmtCash(opts.cash)}</span></div>` : '';
    bg.innerHTML = `<div class="modal" role="dialog"><div class="mhead"><div class="mtitle">${t(titleKey)}</div>${cash}<button class="cbtn" id="m-close">${ico('close')}<span class="lbl">${t('b_close')}</span></button></div><div class="mbody"></div></div>`;
    this.ui.appendChild(bg); this.modalEl = bg; this.modalClose = onClose; this.ui.classList.add('mopen');
    body(bg.querySelector('.mbody'));
    this.tap(bg.querySelector('#m-close'), () => this.closeModal(), 'mhead');
    this.outside(bg, bg.querySelector('.modal'), () => this.closeModal());
    return () => this.closeModal();
  }
  /** Updates the cash badge in an open sheet's header. */
  setModalCash(n) { const c = this.modalEl && this.modalEl.querySelector('#m-cash'); if (c) c.textContent = fmtCash(n); }
  closeModal() { this.clearScope('modal'); this.clearScope('mhead'); if (this.modalEl) { this._fadeOut(this.modalEl); this.modalEl = null; this.ui.classList.remove('mopen'); const f = this.modalClose; this.modalClose = null; if (f) f(); } }
  /**
   * Tap outside a panel closes it. It closes on the press (so a finger whose lift never comes still closes it), and
   * that same finger's lift and click are then swallowed, so nothing under the panel fires from the same tap. A new
   * press ends the swallow at once, so the next tap always works, even when the lift never came.
   */
  outside(bg, inner, close) {
    bg.addEventListener('pointerdown', (e) => {
      if (inner.contains(e.target)) return;
      e.stopPropagation(); e.preventDefault(); close(); this.shield(e.pointerId);
    });
  }
  shield(id) {
    const eat = (e) => { if (e.type === 'click' || e.pointerId === id) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); if (e.type === 'click') end(); } };
    const end = () => { clearTimeout(tm); for (const t of ['pointerup', 'pointercancel', 'click']) removeEventListener(t, eat, true); removeEventListener('pointerdown', end, true); };
    for (const t of ['pointerup', 'pointercancel', 'click']) addEventListener(t, eat, true);
    const tm = setTimeout(end, 600); setTimeout(() => addEventListener('pointerdown', end, true), 0);
  }
  /** A closed dialog leaves the DOM's .modal at once (taps fall through) and plays a short exit. */
  _fadeOut(bg) {
    const md = bg.querySelector('.modal'); if (md) md.className = 'mgone';
    bg.classList.add('out'); setTimeout(() => bg.remove(), RM ? 0 : 200);
  }
  get modalOpen() { return !!this.modalEl; }
  dispose() { this.disposed = true; clearTimeout(this.hintT); clearTimeout(this.coachT); cancelAnimationFrame(this.raf); for (const f of this.offs) f(); for (const sc of ['modal', 'mhead', 'pal', 'sub', 'bar', 'pol']) this.clearScope(sc); this.ui.innerHTML = ''; }
}
export { fmtCash };
