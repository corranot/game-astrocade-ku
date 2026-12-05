// PROTOTYPE - NOT FOR PRODUCTION
// Photos: grabs the rendered frame from any camera (tone mapped, straight from the canvas in the same task), the
// draggable aerial BEFORE | AFTER wipe, and the 2:3 Polaroid card (white frame, tilted on screen, caption + rating)
// that the Share button hands to lib.share as its image.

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

/** Draggable BEFORE | AFTER wipe in `ui`; resolves the open button through onOpen. Returns a close function. */
export function beforeAfter(ui, before, after, L, onOpen, onTapFn) {
  const el = document.createElement('div'); el.className = 'ba';
  el.innerHTML = `<div class="pics"><img class="before" alt=""><img class="after" alt=""><div class="hand"><i>↔</i></div><div class="tagL"></div><div class="tagR"></div></div>
<div class="foot"><div class="drag"></div><button class="big" id="ba-open"><span class="lbl"></span></button></div>`;
  el.querySelector('.before').src = before.toDataURL('image/jpeg', 0.86); el.querySelector('.after').src = after.toDataURL('image/jpeg', 0.86);
  el.querySelector('.tagL').textContent = L.before; el.querySelector('.tagR').textContent = L.after; el.querySelector('.drag').textContent = L.drag;
  el.querySelector('#ba-open .lbl').textContent = L.open;
  const pics = el.querySelector('.pics'); let cut = 0.5, auto = 0, dragging = null;
  const set = (k) => { cut = Math.max(0.03, Math.min(0.97, k)); el.style.setProperty('--cut', (cut * 100).toFixed(1) + '%'); };
  set(0.5);
  const at = (e) => { const r = pics.getBoundingClientRect(); set((e.clientX - r.left) / r.width); };
  pics.addEventListener('pointerdown', (e) => { dragging = e.pointerId; auto = -1; at(e); });
  pics.addEventListener('pointermove', (e) => { if (dragging !== null && e.pointerId === dragging) at(e); });
  const end = (e) => { if (e.pointerId === dragging) dragging = null; };
  pics.addEventListener('pointerup', end); pics.addEventListener('pointercancel', end);
  // a slow auto sweep shows what the handle does until the player touches it
  let raf = 0; const sweep = () => { if (auto < 0) return; auto += 0.016; set(0.5 + Math.sin(auto * 1.6) * 0.32); raf = requestAnimationFrame(sweep); };
  raf = requestAnimationFrame(sweep);
  onTapFn(el.querySelector('#ba-open'), () => { cancelAnimationFrame(raf); onOpen(); });
  ui.appendChild(el);
  return () => { cancelAnimationFrame(raf); el.remove(); };
}
