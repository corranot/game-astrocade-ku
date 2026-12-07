// Photos: grabs the rendered frame from any camera (tone mapped, straight from the canvas in the same task), the
// draggable aerial BEFORE | AFTER wipe, and the 2:3 Polaroid card (white frame, tilted on screen, caption + rating)
// that the Share button hands to lib.share as its image, and the split BEFORE | AFTER card shared from the wipe.

/** Renders scene with cam and copies the centre crop (aspect w:h) into a new w x h canvas. */
export function grab(renderer, scene, cam, w, h) {
  const src = renderer.domElement, sw = src.width, sh = src.height;
  const oa = cam.aspect; cam.aspect = sw / sh; cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const want = w / h, have = sw / sh; let cw = sw, ch = sh;
  if (have > want) cw = sh * want; else ch = sw / want;
  try { g.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, w, h); } catch (e) { g.fillStyle = '#2c1840'; g.fillRect(0, 0, w, h); }
  cam.aspect = oa; cam.updateProjectionMatrix();
  return c;
}

/**
 * The 720 x 1080 Polaroid share card (photo + cream frame + caption + rating). The share preview draws its PLAY
 * button over x 79-641, y 940-1041, so the photo ends at y 776, the caption sits at y 836 and the stars at y 892,
 * and that band stays plain cream margin.
 */
export function polaroid(photo, caption, stars) {
  const W = 720, H = 1080, pad = 36, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fbf7ef'; g.fillRect(0, 0, W, H);
  const pw = W - pad * 2, ph = 776 - pad; // 648 x 740
  const ia = photo.width / photo.height, pa = pw / ph; let sw = photo.width, sh = photo.height;
  if (ia > pa) sw = sh * pa; else sh = sw / pa;
  g.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) / 2, sw, sh, pad, pad, pw, ph);
  const gr = g.createLinearGradient(0, pad, 0, pad + ph); gr.addColorStop(0, 'rgba(255,220,160,0.10)'); gr.addColorStop(1, 'rgba(120,40,80,0.10)'); g.fillStyle = gr; g.fillRect(pad, pad, pw, ph);
  g.fillStyle = '#5a2a40'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 50; g.font = `800 ${fs}px "Baloo 2", system-ui, sans-serif`;
  while (fs > 28 && g.measureText(caption).width > W - pad * 2) { fs -= 2; g.font = `800 ${fs}px "Baloo 2", system-ui, sans-serif`; } // long languages shrink, never clip
  g.fillText(caption, W / 2, 836);
  g.fillStyle = '#e8a01a'; g.font = '800 40px "Baloo 2", system-ui, sans-serif'; g.fillText('\u2605 ' + stars.toFixed(1), W / 2, 892);
  return c;
}

/**
 * The 720 x 1080 split BEFORE | AFTER share card: the two photos side by side in the same 648 x 740 photo box as
 * polaroid(), a 6 px white divider at `cut`, pill tags in the photo's top corners, caption at y 836 and stars at
 * y 892. The PLAY band (x 79-641, y 940-1041) stays plain cream margin.
 */
export function splitPolaroid(before, after, caption, stars, labels, cut = 0.5) {
  const W = 720, H = 1080, pad = 36, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fbf7ef'; g.fillRect(0, 0, W, H);
  const pw = W - pad * 2, ph = 776 - pad, k = Math.max(0.15, Math.min(0.85, cut)), split = Math.round(pad + pw * k);
  const draw = (img, x0, x1) => { // the same centre crop as the full photo, clipped to its half: the wipe stays aligned
    g.save(); g.beginPath(); g.rect(x0, pad, x1 - x0, ph); g.clip();
    const ia = img.width / img.height, pa = pw / ph; let sw = img.width, sh = img.height;
    if (ia > pa) sw = sh * pa; else sh = sw / pa;
    g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, pad, pad, pw, ph); g.restore();
  };
  draw(before, pad, split); draw(after, split, pad + pw);
  g.fillStyle = '#ffffff'; g.fillRect(split - 3, pad, 6, ph);
  const tag = (txt, x, right, warm) => {
    g.font = '800 26px "Baloo 2", system-ui, sans-serif'; const tw = Math.min(260, g.measureText(txt).width) + 32, th = 46, y = pad + 16, x0 = right ? x - tw : x;
    g.fillStyle = warm ? '#ff8a3d' : 'rgba(28,16,48,0.72)'; g.beginPath(); if (g.roundRect) g.roundRect(x0, y, tw, th, 23); else g.rect(x0, y, tw, th); g.fill();
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x0 + tw / 2, y + th / 2 + 1, tw - 24);
  };
  tag(labels.before, pad + 16, false, false); tag(labels.after, pad + pw - 16, true, true);
  g.fillStyle = '#5a2a40'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 50; g.font = `800 ${fs}px "Baloo 2", system-ui, sans-serif`;
  while (fs > 28 && g.measureText(caption).width > W - pad * 2) { fs -= 2; g.font = `800 ${fs}px "Baloo 2", system-ui, sans-serif`; }
  g.fillText(caption, W / 2, 836);
  g.fillStyle = '#e8a01a'; g.font = '800 40px "Baloo 2", system-ui, sans-serif'; g.fillText('\u2605 ' + stars.toFixed(1), W / 2, 892);
  return c;
}

/** Draggable BEFORE | AFTER wipe in `ui`; resolves the open button through onOpen. Returns a close function. */
export function beforeAfter(ui, before, after, L, onOpen, onTapFn, onShare) {
  const el = document.createElement('div'); el.className = 'ba';
  el.innerHTML = `<div class="pics"><img class="before" alt=""><img class="after" alt=""><div class="hand"><i>↔</i></div><div class="tagL"></div><div class="tagR"></div></div>
<div class="foot"><div class="drag"></div><div class="row${onShare ? ' two' : ''}">${onShare ? `<button class="big off" id="ba-share">${L.shareIco || ''}<span class="lbl"></span></button>` : ''}<button class="big" id="ba-open"><span class="lbl"></span></button></div></div>`;
  el.querySelector('.before').src = before.toDataURL('image/jpeg', 0.86); el.querySelector('.after').src = after.toDataURL('image/jpeg', 0.86);
  el.querySelector('.tagL').textContent = L.before; el.querySelector('.tagR').textContent = L.after; el.querySelector('.drag').textContent = L.drag;
  el.querySelector('#ba-open .lbl').textContent = L.open;
  if (onShare) el.querySelector('#ba-share .lbl').textContent = L.share;
  const pics = el.querySelector('.pics'); let cut = 0.5, auto = 0, dragging = null;
  const set = (k) => { cut = Math.max(0.03, Math.min(0.97, k)); el.style.setProperty('--cut', (cut * 100).toFixed(1) + '%'); };
  set(0.5);
  const at = (x) => { const r = pics.getBoundingClientRect(); if (r.width > 0) set((x - r.left) / r.width); };
  const onDown = (e) => {
    if (e.cancelable) e.preventDefault();
    dragging = e.pointerId; auto = -1; at(e.clientX);
    try { pics.setPointerCapture && pics.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
  };
  const onMove = (e) => {
    if (dragging === null || e.pointerId !== dragging) return;
    if (e.cancelable) e.preventDefault();
    at(e.clientX);
  };
  const end = (e) => { if (e.pointerId === dragging) dragging = null; };
  const onTouch = (e) => {
    if (!e.touches || !e.touches.length) return;
    if (e.cancelable) e.preventDefault();
    auto = -1; at(e.touches[0].clientX);
  };
  pics.addEventListener('pointerdown', onDown, { passive: false });
  pics.addEventListener('touchmove', onTouch, { passive: false });
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  // a slow auto sweep shows what the handle does until the player touches it
  let raf = 0; const sweep = () => { if (auto < 0) return; auto += 0.016; set(0.5 + Math.sin(auto * 1.6) * 0.32); raf = requestAnimationFrame(sweep); };
  raf = requestAnimationFrame(sweep);
  onTapFn(el.querySelector('#ba-open'), () => { cancelAnimationFrame(raf); onOpen(); });
  if (onShare) onTapFn(el.querySelector('#ba-share'), () => { auto = -1; onShare(cut); }); // splits where the player left the handle
  ui.appendChild(el);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    el.remove();
  };
}
