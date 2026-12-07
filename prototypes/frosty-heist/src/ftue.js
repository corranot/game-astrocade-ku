// First-time tutorial: a soft spotlight over the current goal with a short icon-first hint.
// Each step finishes only when the player really does it (grab, bank, throw, shop).
// Purely visual: the layer never takes input except its small Skip button.

/** Tutorial steps in core-loop order. `target` tells the game what to spotlight. */
export const FTUE_STEPS = [
  { id: 'grab', icon: '🥚', text: 'GRAB AN EGG', target: 'egg' },
  { id: 'bank', icon: '🏠', text: 'BRING IT HOME', target: 'home' },
  { id: 'throw', icon: '❄️', text: 'TAP TO FREEZE GUARDS', target: 'throwBtn' },
  { id: 'shop', icon: '🪙', text: 'SPEND COINS HERE', target: 'shop' },
];

/** First step not yet done, or null when the tutorial is complete. */
export function nextFtueStep(done) {
  for (const s of FTUE_STEPS) if (!done[s.id]) return s;
  return null;
}

/**
 * Clamp a screen point into a rect. When the point is outside, slide it back along the line from
 * `from` (the hero) so an off-screen goal is marked on the hero's side of the screen, toward the goal.
 */
export function clampToward(from, to, rect) {
  if (to.x >= rect.l && to.x <= rect.r && to.y >= rect.t && to.y <= rect.b) return { x: to.x, y: to.y, edge: false };
  const dx = to.x - from.x, dy = to.y - from.y;
  let k = 1;
  if (dx > 0) k = Math.min(k, (rect.r - from.x) / dx);
  if (dx < 0) k = Math.min(k, (rect.l - from.x) / dx);
  if (dy > 0) k = Math.min(k, (rect.b - from.y) / dy);
  if (dy < 0) k = Math.min(k, (rect.t - from.y) / dy);
  k = Math.max(0, k);
  return { x: Math.max(rect.l, Math.min(rect.r, from.x + dx * k)), y: Math.max(rect.t, Math.min(rect.b, from.y + dy * k)), edge: true };
}

const CSS = `
#ftue{position:absolute;inset:0;pointer-events:none;display:none;z-index:5}
#ftue.on{display:block}
#ftueDim{position:absolute;inset:0;background:rgba(10,20,40,.55);-webkit-mask-composite:source-in;mask-composite:intersect}
#ftueRing{position:absolute;border-radius:50%;border:6px solid #ffd23a;box-shadow:0 0 0 4px #13284d,0 0 30px 6px rgba(255,210,58,.7);animation:ftuePulse 1s ease-in-out infinite}
@keyframes ftuePulse{50%{transform:scale(1.1)}}
#ftueRing.edge{background:radial-gradient(circle,#ffffff 55%,#d6ecff);display:flex;align-items:center;justify-content:center}
#ftueGoal{display:none;font-size:52px;line-height:1}
#ftueRing.edge #ftueGoal{display:block}
#ftueArrow{position:absolute;left:50%;top:50%;width:0;height:0;display:none}
#ftueArrow:after{content:'';position:absolute;left:0;top:-18px;border-left:28px solid #ffd23a;border-top:18px solid transparent;border-bottom:18px solid transparent;filter:drop-shadow(0 0 2px #13284d) drop-shadow(0 0 2px #13284d)}
#ftueTip{position:absolute;display:flex;align-items:center;gap:12px;height:80px;padding:0 24px 0 12px;border-radius:40px;background:linear-gradient(#ffffff,#d6ecff);border:5px solid #13284d;box-shadow:0 6px 0 #13284d;color:#13284d;font-size:32px;font-weight:700;white-space:nowrap;transform:translate(-50%,-50%);transition:opacity .2s}
#ftueTip .ic{font-size:48px;line-height:1}
#ftueSkip{position:absolute;left:28px;bottom:60px;height:64px;padding:0 28px;font-size:28px;border-radius:32px;pointer-events:auto}
`;

/**
 * Spotlight layer. `onFinish` runs once when every step is done or the player skips.
 * update({ step, center, radius, from, area }) cuts a soft hole over the real target and a second one
 * around the hero (`from`), so players always see themselves. `area` ({ t, b }) is the free band between
 * the top HUD and the bottom buttons that the hint must stay inside. When the goal is off screen
 * (center.edge) the marker shows the goal's icon with a small arrow on its rim, pointing from the hero
 * toward the goal. hide() removes it.
 */
export function createFtue(uiRoot, onFinish) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  const el = document.createElement('div'); el.id = 'ftue';
  el.innerHTML = '<div id="ftueDim"></div><div id="ftueRing"><span id="ftueGoal"></span><div id="ftueArrow"></div></div><div id="ftueTip"><span class="ic"></span><span class="tx"></span></div><button class="btn gray ol" id="ftueSkip">SKIP ⏭</button>';
  uiRoot.appendChild(el);
  const dim = el.querySelector('#ftueDim'), ring = el.querySelector('#ftueRing'), tip = el.querySelector('#ftueTip');
  const arrow = el.querySelector('#ftueArrow'), goalIc = el.querySelector('#ftueGoal');
  const tipIc = tip.querySelector('.ic'), tipTx = tip.querySelector('.tx');
  let shownId = null, last = '', tipHalf = 200;
  let cx = 360, cy = 640, cr = 120, ready = false;
  el.querySelector('#ftueSkip').addEventListener('click', () => { hide(); onFinish(true); });

  function hide() { el.classList.remove('on'); shownId = null; ready = false; }

  function update({ step, center, radius, from, area, dt }) {
    if (!step || !center) { hide(); return; }
    if (!el.classList.contains('on')) el.classList.add('on');
    if (shownId !== step.id) { shownId = step.id; tipIc.textContent = step.icon; goalIc.textContent = step.icon; tipTx.textContent = step.text; ready = false; tipHalf = (tip.offsetWidth || 400) / 2; last = ''; }
    // ease toward a moving target so the spotlight glides instead of jumping
    const k = ready ? Math.min(1, (dt || 0.016) * 10) : 1;
    cx += (center.x - cx) * k; cy += (center.y - cy) * k; cr += (radius - cr) * k; ready = true;
    const x = Math.round(cx), y = Math.round(cy), r = Math.round(cr);
    const ang = center.edge && from ? Math.atan2(center.y - from.y, center.x - from.x) : null;
    const hx = from ? Math.round(from.x) : -999, hy = from ? Math.round(from.y) : -999;
    const key = x + ',' + y + ',' + r + ',' + hx + ',' + hy + ',' + (ang == null ? '' : ang.toFixed(2)) + ',' + (area ? area.t + ',' + area.b : '');
    if (key === last) return;
    last = key;
    const mask = `radial-gradient(circle at ${x}px ${y}px, transparent ${r}px, #000 ${r + 40}px), radial-gradient(circle at ${hx}px ${hy}px, transparent 72px, #000 112px)`;
    dim.style.webkitMaskImage = mask; dim.style.maskImage = mask;
    ring.style.left = (x - r) + 'px'; ring.style.top = (y - r) + 'px';
    ring.style.width = (2 * r) + 'px'; ring.style.height = (2 * r) + 'px';
    ring.classList.toggle('edge', ang != null);
    arrow.style.display = ang == null ? 'none' : 'block';
    if (ang != null) arrow.style.transform = `rotate(${ang}rad) translateX(${r + 4}px)`;
    // tip: first spot inside the free band that covers neither the target nor the hero
    const at = (area && area.t) || 240, ab = (area && area.b) || 1080;
    const tx = Math.max(24 + tipHalf, Math.min(696 - tipHalf, x));
    const clampY = (v) => Math.max(at + 40, Math.min(ab - 40, v));
    const hits = (ty, cxx, cyy, cr2) => {
      const nx = Math.max(tx - tipHalf, Math.min(tx + tipHalf, cxx)), ny = Math.max(ty - 40, Math.min(ty + 40, cyy));
      return Math.hypot(nx - cxx, ny - cyy) < cr2;
    };
    const cands = y < 640 ? [y + r + 56, y - r - 56] : [y - r - 56, y + r + 56];
    cands.push(at + 40, ab - 40);
    let ty = clampY(cands[0]);
    for (const c of cands) {
      const v = clampY(c);
      if (!hits(v, x, y, r + 8) && !(from && hits(v, hx, hy, 84))) { ty = v; break; }
    }
    tip.style.left = tx + 'px'; tip.style.top = ty + 'px';
  }

  return { update, hide, get visible() { return el.classList.contains('on'); } };
}
