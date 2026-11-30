// PROTOTYPE - NOT FOR PRODUCTION
/**
 * One rescued pet on screen (a "station"): its painted picture, the layers the player cleans (mud, film,
 * wetness), its look item, its rig pose and its reactions. The picture plus layers are composed into one
 * canvas, which the rig draws as a skinned mesh, so mud and bows bend with the body.
 */
import { buildRig, pose, drawRig } from './rig.js';
import { Coverage } from './rub.js';
import { rng, clamp, TAU, easeOut } from './util.js';
import * as A from './assets.js';
import { LOOKS } from './pets.js';

const COMP = 0.75; // composite resolution relative to the painted picture

function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

/** Build a pet station from its roster entry (art must be loaded). */
export function makePet(def, seed) {
  const img = A.get(def.art);
  const cw = Math.round(def.size[0] * COMP), ch = Math.round(def.size[1] * COMP);
  const base = canvas(cw, ch), bg = base.getContext('2d'); bg.drawImage(img, 0, 0, cw, ch);
  const alpha = bg.getImageData(0, 0, cw, ch).data;
  const alphaAt = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= cw || y >= ch) return 0; return alpha[(y * cw + x) * 4 + 3] / 255; };
  const colorAt = (x, y) => { x = clamp(Math.round(x), 0, cw - 1); y = clamp(Math.round(y), 0, ch - 1); const i = (y * cw + x) * 4; return `rgb(${alpha[i]},${alpha[i + 1]},${alpha[i + 2]})`; };
  const P = {
    def, base, cw, ch, alphaAt, comp: canvas(cw, ch), dirty: true,
    rig: buildRig(def.rig, cw, ch, 10, 13),
    eyes: def.eyes.map(([x, y, r]) => ({ x: x * cw, y: y * ch, r: r * cw, col: colorAt(x * cw, y * ch - r * cw * 1.45) })),
    dirt: null, dirtCov: null, film: null, filmCov: null, dirtFade: 1, filmFade: 1,
    wet: 0, dry: 0, fluff: 0, fluffPop: 0, look: null, lookT: 1,
    x: 360, y: 1200, s: 0.5, offX: 0, offY: 0, sx: 1, sy: 1, rot: 0, alpha: 1,
    blinkT: 2, blink: 0, eyesClosed: 0, look2: [0, 0], giggle: 0, shiverAmt: 1, happy: 0, wag: 0, mouth: 0,
    hop: null, spin: 0, shake: 0, t: 0, halo: null, hidden: false,
  };
  paintMud(P, rng(seed));
  P.before = snapshot(P, 1);
  return P;
}

/** Procedural mud: blobs, clumps with wet highlights, drips and specks, kept off the eyes, clipped to the fur. */
function paintMud(P, R) {
  const { cw, ch } = P;
  // 1) a soft density field (metaballs): heavy on legs and belly, light smudges on the face
  const mc = canvas(cw, ch), mg = mc.getContext('2d');
  mg.globalCompositeOperation = 'lighter';
  const inEye = (x, y, k) => P.eyes.some((e) => Math.hypot(x - e.x, y - e.y) < e.r * k);
  const ball = (x, y, r, k = 1, sy = 1) => {
    const gr = mg.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${0.62 * k})`); gr.addColorStop(0.55, `rgba(255,255,255,${0.32 * k})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    mg.save(); mg.translate(x, y); mg.scale(1, sy); mg.translate(-x, -y); mg.fillStyle = gr; mg.fillRect(x - r, y - r, r * 2, r * 2); mg.restore();
  };
  const pick = (yMin) => { for (let i = 0; i < 40; i++) { const x = R() * cw, y = ch * yMin + R() * ch * (1 - yMin); if (P.alphaAt(x, y) > 0.6 && !inEye(x, y, 2.2)) return [x, y]; } return null; };
  for (let i = 0; i < 48; i++) { const p = pick(0.4); if (p) ball(p[0], p[1], cw * (0.06 + R() * 0.09), 0.8 + R() * 0.6, 0.7 + R() * 0.5); }
  for (let i = 0; i < 30; i++) { const p = pick(0.1); if (p) ball(p[0], p[1], cw * (0.035 + R() * 0.06), 0.8 + R() * 0.6); }
  for (let i = 0; i < 24; i++) { const p = pick(0.05); if (p) ball(p[0], p[1], cw * (0.02 + R() * 0.025), 1.5); } // splats
  for (let i = 0; i < 18; i++) { // drips run down from the clumps
    const p = pick(0.3); if (!p) continue; const len = ch * (0.04 + R() * 0.07), r = cw * (0.012 + R() * 0.01);
    for (let k = 0; k <= 8; k++) ball(p[0] + Math.sin(k * 0.7) * r * 0.3, p[1] + (len * k) / 8, r * (1 - k * 0.05), 1.3);
    ball(p[0], p[1] + len, r * 1.5, 1.4);
  }
  const fall = mg.createLinearGradient(0, ch * 0.55, 0, ch); fall.addColorStop(0, 'rgba(255,255,255,0)'); fall.addColorStop(1, 'rgba(255,255,255,0.3)');
  mg.fillStyle = fall; mg.fillRect(0, 0, cw, ch);
  const m = mg.getImageData(0, 0, cw, ch).data;
  // 2) shade the field like wet mud: a dark rim at the edge, light from the upper left, glossy specks
  const c = canvas(cw, ch), g = c.getContext('2d'), out = g.createImageData(cw, ch), o = out.data;
  const M = (x, y) => m[(clamp(y, 0, ch - 1) * cw + clamp(x, 0, cw - 1)) * 4 + 3] / 255;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ph1 = R() * 6, ph2 = R() * 6, D = Math.max(4, Math.round(cw * 0.009));
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = (y * cw + x) * 4; const v = M(x, y); if (v < 0.3) continue;
    const a = ss(0.33, 0.37, v); if (!a) continue;
    const lit = clamp((M(x + D, y + D) - M(x - D, y - D)) * 2.2, -1, 1); // + where the surface faces the light
    const deep = ss(0.42, 0.85, v), rim = 1 - ss(0.36, 0.5, v);
    const vary = 0.5 + 0.25 * Math.sin(x * 0.021 + ph1) * Math.sin(y * 0.017 + ph2) + 0.25 * Math.sin((x + y) * 0.06 + ph2);
    let r = 112 + vary * 34, gg = 76 + vary * 24, b = 44 + vary * 14;
    const grain = ((x * 7919 + y * 104729) % 97) / 97 - 0.5;
    const k = 0.8 + lit * 0.5 + deep * 0.06 - rim * 0.38 + grain * 0.12;
    r *= k; gg *= k; b *= k;
    const spec = Math.pow(clamp(lit), 3) * (0.3 + deep) * 120;
    o[i] = clamp(r + spec, 0, 255); o[i + 1] = clamp(gg + spec, 0, 255); o[i + 2] = clamp(b + spec * 0.9, 0, 255); o[i + 3] = a * (0.86 + deep * 0.14) * 255;
  }
  g.putImageData(out, 0, 0);
  // a thin wet grime wash under the clumps, so clean fur never sits next to crisp mud like a sticker
  g.globalCompositeOperation = 'destination-over';
  const wash = g.createLinearGradient(0, 0, 0, ch); wash.addColorStop(0, 'rgba(96,72,48,0.16)'); wash.addColorStop(1, 'rgba(84,60,36,0.27)');
  g.fillStyle = wash; g.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(80,58,36,${0.05 + R() * 0.08})`; g.beginPath(); g.ellipse(R() * cw, R() * ch, cw * (0.04 + R() * 0.08), ch * (0.02 + R() * 0.05), R() * 3, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'destination-out'; // keep the eyes bright
  for (const e of P.eyes) { const gr = g.createRadialGradient(e.x, e.y, e.r * 0.6, e.x, e.y, e.r * 1.5); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(e.x - e.r * 2, e.y - e.r * 2, e.r * 4, e.r * 4); }
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 260; i++) { const p = pick(0.05); if (!p) continue; g.fillStyle = R() < 0.6 ? 'rgba(70,44,22,0.55)' : 'rgba(160,120,80,0.4)'; g.beginPath(); g.arc(p[0], p[1], 1 + R() * cw * 0.005, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(P.base, 0, 0);
  P.dirt = c;
  const d = g.getImageData(0, 0, cw, ch).data;
  P.dirtCov = new Coverage(cw, ch, 30, 30);
  P.dirtCov.fill((x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= cw || y >= ch) return 0; return d[(y * cw + x) * 4 + 3] / 255; }, 0.3);
  P.dirty = true;
}

/** The faint grime and suds film left after the mud: rinse washes it off. */
export function makeFilm(P, R) {
  const { cw, ch } = P, c = canvas(cw, ch), g = c.getContext('2d');
  g.fillStyle = 'rgba(118,92,66,0.34)'; g.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(90,66,44,${0.15 + R() * 0.2})`; g.beginPath(); g.ellipse(R() * cw, R() * ch, cw * (0.02 + R() * 0.05), ch * (0.01 + R() * 0.03), R() * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(R() * cw, R() * ch, 2 + R() * cw * 0.012, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(P.base, 0, 0);
  P.film = c; P.filmFade = 1;
  P.filmCov = new Coverage(cw, ch, 24, 24);
  P.filmCov.fill(P.alphaAt, 0.5);
  P.dirty = true;
}

/** Erase a soft circle (picture px) from a layer canvas. */
export function erase(layer, x, y, r) {
  const g = layer.getContext('2d');
  g.save(); g.globalCompositeOperation = 'destination-out';
  const gr = g.createRadialGradient(x, y, r * 0.35, x, y, r);
  gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
}

/** Recompose the pet picture with its layers (only when something changed). */
export function compose(P, lookImg) {
  if (!P.dirty) return;
  const g = P.comp.getContext('2d'), { cw, ch } = P;
  g.clearRect(0, 0, cw, ch);
  g.drawImage(P.base, 0, 0);
  if (P.wet > 0.01) {
    g.save(); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(48,70,104,${0.26 * P.wet})`; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = `rgba(255,255,255,${0.22 * P.wet})`; g.lineWidth = cw * 0.008; g.lineCap = 'round';
    for (let i = 0; i < 14; i++) { const x = cw * (0.2 + (i * 0.618) % 0.6), y = ch * (0.3 + ((i * 0.37) % 0.6)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + cw * 0.01, y + ch * 0.05); g.stroke(); }
    g.restore();
  }
  if (P.film && P.filmFade > 0) { g.globalAlpha = P.filmFade; g.drawImage(P.film, 0, 0); g.globalAlpha = 1; }
  if (P.dirt && P.dirtFade > 0) { g.globalAlpha = P.dirtFade; g.drawImage(P.dirt, 0, 0); g.globalAlpha = 1; }
  if (P.goldK > 0.01) { // golden pet: warm gold tint plus a moving shine band, only on the fur
    g.save(); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(255,196,60,${0.16 * P.goldK})`; g.fillRect(0, 0, cw, ch);
    const ph = ((P.t * 0.45) % 1.6) - 0.3, bx = ph * (cw + ch);
    const gr = g.createLinearGradient(bx - cw * 0.25, 0, bx + cw * 0.05, ch * 0.4);
    gr.addColorStop(0, 'rgba(255,240,170,0)'); gr.addColorStop(0.5, `rgba(255,236,150,${0.55 * P.goldK})`); gr.addColorStop(1, 'rgba(255,240,170,0)');
    g.fillStyle = gr; g.fillRect(0, 0, cw, ch); g.restore();
  }
  if (P.foam) {
    if (P.foamMask) { const fg = P.foam.getContext('2d'); fg.save(); fg.globalCompositeOperation = 'destination-in'; fg.drawImage(P.base, 0, 0); fg.restore(); P.foamMask = false; }
    g.drawImage(P.foam, 0, 0);
  }
  if (P.burrs) for (const b of P.burrs) if (!b.gone) drawBurr(g, b.x, b.y, b.r, b.rot);
  if (P.sore && !P.bandage) {
    const k = 0.55 + 0.45 * Math.sin(P.t * 5), r = P.sore.r;
    const gr = g.createRadialGradient(P.sore.x, P.sore.y, 0, P.sore.x, P.sore.y, r * 1.6);
    gr.addColorStop(0, `rgba(255,120,140,${0.55 * k})`); gr.addColorStop(0.5, `rgba(255,150,160,${0.3 * k})`); gr.addColorStop(1, 'rgba(255,170,180,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(P.sore.x, P.sore.y, r * 1.6, 0, TAU); g.fill();
    g.fillStyle = 'rgba(214,72,92,0.75)'; g.beginPath(); g.ellipse(P.sore.x, P.sore.y, r * 0.32, r * 0.2, 0.3, 0, TAU); g.fill();
  }
  if (P.bandage) drawBandage(g, P.bandage.x, P.bandage.y, P.bandage.r, P.bandage.k);
  // eyelids (blinks and happy squints), sampled fur colour, with a lash line
  const close = Math.max(P.blink, P.eyesClosed);
  if (close > 0.02) for (const e of P.eyes) {
    g.save(); g.beginPath(); g.arc(e.x, e.y, e.r * 1.08, 0, TAU); g.clip();
    const lid = e.y - e.r * 1.1 + e.r * 2.2 * close;
    g.fillStyle = e.col; g.fillRect(e.x - e.r * 1.2, e.y - e.r * 1.3, e.r * 2.4, lid - (e.y - e.r * 1.3));
    g.strokeStyle = '#3a2210'; g.lineWidth = e.r * 0.16; g.beginPath(); g.moveTo(e.x - e.r, lid); g.quadraticCurveTo(e.x, lid + e.r * 0.25 * close, e.x + e.r, lid); g.stroke();
    g.restore();
  }
  if (P.look && lookImg) {
    const L = LOOKS.find((l) => l.id === P.look); const an = P.def.anchors[L.at];
    const w = an[2] * cw * L.w, h = w * (L.rect[3] / L.rect[2]);
    const k = easeOut(P.lookT);
    g.save(); g.translate(an[0] * cw, (an[1] + L.dy) * ch); g.scale(k, k);
    g.drawImage(lookImg, L.rect[0], L.rect[1], L.rect[2], L.rect[3], -w / 2, -h / 2, w, h); g.restore();
  }
  P.dirty = false;
}

/** A small framed picture of the pet as it looks now (for the before/after card and the album). */
export function snapshot(P, dirtOnly) {
  compose(P, A.get('looks_atlas'));
  const c = canvas(480, 640), g = c.getContext('2d');
  const s = Math.min(460 / P.cw, 630 / P.ch);
  g.drawImage(P.comp, 240 - (P.cw * s) / 2, 636 - P.ch * s, P.cw * s, P.ch * s);
  void dirtOnly;
  return c;
}

/** A soft white halo of the pet's silhouette (fluffy glow after drying), made once. */
export function halo(P) {
  if (P.halo) return P.halo;
  const pad = 30, c = canvas(P.cw + pad * 2, P.ch + pad * 2), g = c.getContext('2d');
  try { g.filter = 'blur(10px)'; } catch (e) { /* old browser */ }
  g.drawImage(P.base, pad, pad); g.filter = 'none';
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, c.width, c.height);
  P.halo = c; return c;
}

/** Advance idle life: breathing, blinks, tail, ears, shiver, reactions. look: world point the pet watches. */
export function animate(P, dt, look, reduce) {
  P.t += dt;
  P.blinkT -= dt;
  if (P.blinkT <= 0) { P.blinkT = 2 + ((P.t * 7.13) % 3.5); P.blinkAnim = 0; }
  if (P.blinkAnim != null) { P.blinkAnim += dt; const b = P.blinkAnim / 0.16; P.blink = b < 1 ? Math.sin(b * Math.PI) : 0; if (b >= 1) P.blinkAnim = null; P.dirty = true; }
  if (P.giggle > 0) P.giggle = Math.max(0, P.giggle - dt * 1.6);
  if (P.fluffPop > 0) P.fluffPop = Math.max(0, P.fluffPop - dt * 3);
  if (P.shake > 0) P.shake = Math.max(0, P.shake - dt);
  if (P.lookT < 1) { P.lookT = Math.min(1, P.lookT + dt * 2.6); P.dirty = true; }
  if (P.goldK > 0.01 || (P.sore && !P.bandage)) P.dirty = true; // animated shine and sore glow
  if (P.bandage && P.bandage.k < 1) { P.bandage.k = Math.min(1, P.bandage.k + dt * 4); P.dirty = true; }
  const t = P.t, m = reduce ? 0.4 : 1, hap = P.happy, cold = 1 - hap;
  const lx = clamp((look[0] - P.x) / 300, -1, 1), ly = clamp((look[1] - (P.y - P.ch * P.s * 0.75)) / 300, -1, 1);
  P.look2[0] += (lx - P.look2[0]) * Math.min(1, dt * 5); P.look2[1] += (ly - P.look2[1]) * Math.min(1, dt * 5);
  const gig = P.giggle, shiver = cold * P.shiverAmt * (Math.sin(t * 0.9) > 0.2 ? 1 : 0.25);
  const wag = (0.15 + hap * 0.85 + gig * 0.5) * m;
  const angles = {
    spine: Math.sin(t * 1.7) * 1.5 * m + P.look2[0] * 3 + Math.sin(t * 38) * 1.2 * shiver,
    neck: P.look2[0] * 12 + Math.sin(t * 1.3) * 2 * m + Math.sin(t * 17) * 8 * gig,
    head: P.look2[0] * 6 - P.look2[1] * 4 + Math.sin(t * 2.1) * 2 * m + (cold * -4),
    jaw: (gig * 6 + P.mouth * 8),
    earL: Math.sin(t * 2.3) * 4 * m + cold * 12 - hap * 4 + Math.sin(t * 31) * 3 * shiver,
    earR: -Math.sin(t * 2.6 + 1) * 4 * m - cold * 12 + hap * 4,
    tail1: Math.sin(t * (4 + hap * 8)) * 16 * wag,
    tail2: Math.sin(t * (4 + hap * 8) - 0.8) * 22 * wag,
    tail3: Math.sin(t * (4 + hap * 8) - 1.6) * 26 * wag,
    pawL: -Math.max(0, Math.sin(t * 3)) * 3 * gig,
  };
  const breathe = 1 + Math.sin(t * 2.4) * 0.012 * m;
  const fl = 0.95 + 0.05 * (1 - P.wet) + P.fluff * 0.035 + P.fluffPop * 0.06;
  const scales = { spine: [fl * (1 + gig * 0.02), breathe * fl], head: [1 + P.fluffPop * 0.03, 1 + P.fluffPop * 0.03] };
  pose(P.rig, angles, {}, scales);
}

/** Draw the pet at its ground point. */
export function draw(g, P, lookImg) {
  if (P.hidden) return;
  compose(P, lookImg);
  const t = P.t;
  let hopY = 0, sqx = 1, sqy = 1;
  if (P.hop) {
    const k = clamp(P.hop.t / P.hop.dur);
    hopY = -Math.sin(k * Math.PI) * P.hop.h;
    const land = k > 0.85 ? (k - 0.85) / 0.15 : 0;
    sqx = 1 - Math.sin(k * Math.PI) * 0.06 + Math.sin(land * Math.PI) * 0.08; sqy = 1 + Math.sin(k * Math.PI) * 0.08 - Math.sin(land * Math.PI) * 0.1;
  }
  const shakeX = P.shake > 0 ? Math.sin(t * 60) * 10 * P.shake : 0;
  const spinX = P.spin > 0 ? Math.cos(P.spin * TAU) : 1;
  g.save();
  // ground shadow
  g.save(); g.translate(P.x + P.offX, P.y); g.globalAlpha = 0.28 * P.alpha * (1 - Math.min(0.6, -hopY / 400));
  g.fillStyle = '#2b1a0c'; g.beginPath(); g.ellipse(0, 0, P.cw * P.s * 0.36, P.cw * P.s * 0.07, 0, 0, TAU); g.fill(); g.restore();
  g.translate(P.x + P.offX + shakeX, P.y + P.offY + hopY);
  g.rotate(P.rot);
  g.scale(P.s * P.sx * sqx * spinX, P.s * P.sy * sqy);
  g.globalAlpha = P.alpha;
  if (P.fluff > 0.05) { const h = halo(P); g.globalAlpha = P.alpha * 0.55 * P.fluff; g.drawImage(h, -P.cw / 2 - 30, -P.ch - 30); g.globalAlpha = P.alpha; }
  g.translate(-P.cw / 2, -P.ch);
  drawRig(g, P.comp, P.rig);
  g.restore();
}

/** Screen (world) point to picture px of this pet (ignores small rig bends). */
export function toLocal(P, wx, wy) {
  return [(wx - P.x - P.offX) / (P.s * P.sx) + P.cw / 2, (wy - P.y - P.offY) / (P.s * P.sy) + P.ch];
}
export function toWorld(P, lx, ly) {
  return [P.x + P.offX + (lx - P.cw / 2) * P.s * P.sx, P.y + P.offY + (ly - P.ch) * P.s * P.sy];
}
/** The pet's on-screen box [x, y, w, h]. */
export function bounds(P) { const w = P.cw * P.s, h = P.ch * P.s; return [P.x + P.offX - w / 2, P.y + P.offY - h, w, h]; }

/** A prickly burr: a round seed head with hooked spines, drawn in picture space (it bends with the rig). */
export function drawBurr(g, x, y, r, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.strokeStyle = '#4a3a12'; g.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU; g.lineWidth = r * 0.14;
    g.beginPath(); g.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); g.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25);
    g.lineTo(Math.cos(a + 0.25) * r * 1.12, Math.sin(a + 0.25) * r * 1.12); g.stroke();
  }
  const gr = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 0.85);
  gr.addColorStop(0, '#c4b25a'); gr.addColorStop(0.6, '#8a7a2c'); gr.addColorStop(1, '#5d4f18');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 0.78, 0, TAU); g.fill();
  g.lineWidth = r * 0.1; g.strokeStyle = '#3e2f0c'; g.stroke();
  g.fillStyle = 'rgba(255,250,200,0.55)'; g.beginPath(); g.ellipse(-r * 0.28, -r * 0.32, r * 0.22, r * 0.12, -0.6, 0, TAU); g.fill();
  g.restore();
}

/** A plaster with a little heart, k = 0..1 for its snap-on pop. */
export function drawBandage(g, x, y, r, k = 1) {
  const s = 0.6 + 0.4 * easeOut(k), w = r * 2.4 * s, h = r * 0.9 * s;
  g.save(); g.translate(x, y); g.rotate(-0.35);
  g.fillStyle = '#f6d2a8'; g.strokeStyle = '#8a5a2c'; g.lineWidth = r * 0.09;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.stroke();
  g.fillStyle = '#fff1e2'; g.beginPath(); g.roundRect(-w * 0.2, -h * 0.36, w * 0.4, h * 0.72, h * 0.18); g.fill();
  g.fillStyle = '#ff7f9e'; g.beginPath(); const hs = h * 0.22;
  g.moveTo(0, hs * 0.9); g.bezierCurveTo(-hs * 1.6, -hs * 0.2, -hs * 0.5, -hs * 1.4, 0, -hs * 0.4); g.bezierCurveTo(hs * 0.5, -hs * 1.4, hs * 1.6, -hs * 0.2, 0, hs * 0.9); g.fill();
  g.fillStyle = 'rgba(138,90,44,0.35)'; for (const sx of [-0.36, -0.3, 0.3, 0.36]) for (const sy of [-0.15, 0.15]) { g.beginPath(); g.arc(w * sx, h * sy, r * 0.04, 0, TAU); g.fill(); }
  g.restore();
}

/** Scatter n burrs over the pet's body (not the face), in picture space. */
export function addBurrs(P, n, R) {
  P.burrs = [];
  for (let tries = 0; tries < 400 && P.burrs.length < n; tries++) {
    const x = P.cw * (0.15 + R() * 0.7), y = P.ch * (0.38 + R() * 0.5);
    if (P.alphaAt(x, y) < 0.9) continue;
    if (P.eyes.some((e) => Math.hypot(x - e.x, y - e.y) < e.r * 3)) continue;
    if (P.burrs.some((b) => Math.hypot(x - b.x, y - b.y) < P.cw * 0.16)) continue;
    P.burrs.push({ x, y, r: P.cw * 0.045, rot: R() * TAU, gone: false });
  }
  P.dirty = true;
}

/** Start the foam layer and the coverage it must reach. */
export function startFoam(P) {
  P.foam = canvas(P.cw, P.ch);
  P.foamCov = new Coverage(P.cw, P.ch, 20, 20);
  P.foamCov.fill(P.alphaAt, 0.6);
}

/** Add a foam blob (picture space): stacked white bubbles with soft shade and shine. */
export function addFoam(P, x, y, r, R) {
  const g = P.foam.getContext('2d');
  for (let i = 0; i < 5; i++) {
    const bx = x + (R() - 0.5) * r * 1.4, by = y + (R() - 0.5) * r * 1.2, br = r * (0.25 + R() * 0.3);
    if (P.alphaAt(bx, by) < 0.5) continue;
    const gr = g.createRadialGradient(bx - br * 0.3, by - br * 0.35, br * 0.1, bx, by, br);
    gr.addColorStop(0, 'rgba(255,255,255,0.98)'); gr.addColorStop(0.7, 'rgba(238,246,255,0.95)'); gr.addColorStop(1, 'rgba(190,210,235,0.9)');
    g.fillStyle = gr; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.arc(bx - br * 0.35, by - br * 0.38, br * 0.16, 0, TAU); g.fill();
    if (R() < 0.3) { g.strokeStyle = 'rgba(180,140,255,0.5)'; g.lineWidth = br * 0.08; g.beginPath(); g.arc(bx, by, br * 0.85, -2.4, -1.4); g.stroke(); }
  }
  P.foamMask = true; P.dirty = true; // trimmed to the fur once per frame in compose()
  return P.foamCov.stamp(x, y, r * 0.9);
}
