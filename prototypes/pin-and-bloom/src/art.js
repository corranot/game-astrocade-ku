// Code art: every picture is painted here once (outline, base colour, shadow, highlight) and reused as a texture.
// The game has zero assets: this file is where every picture comes from.
import { WORLD_W, WORLD_H } from './geometry.js';

const INK = '#2a1d12', LW = 7, SHADOW = [0, 0, 0];
const cache = new Map();
export function piece(key, w, h, paint) {
  let c = cache.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); paint(c.getContext('2d'), c.width, c.height); cache.set(key, c); }
  return c;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
// One cartoon shape: base colour, a shadow on the lower right, a highlight on the upper left, then the ink outline.
function toon(g, path, base, shade, hi, lw = LW) {
  g.save(); path(); g.fillStyle = base; g.fill(); g.clip();
  if (shade || hi) {
    g.fillStyle = hi || base; g.fillRect(-2000, -2000, 6000, 6000);               // the upper-left edge keeps this colour
    g.translate(6, 7); path(); g.fillStyle = shade || base; g.fill(); g.clip();   // the lower-right edge keeps this one
    g.translate(-15, -17); path(); g.fillStyle = base; g.fill();                   // the middle is the base colour
  }
  g.restore();
  if (lw > 0.5) { path(); g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
}
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---- Kubo: a jointed puppet. Design size: 400 px tall. ----
const K = {
  leg: () => piece('k.leg', 64, 112, g => { toon(g, () => rr(g, 8, 6, 48, 74, 14), '#3d63a0', '#2d4c80', '#6b90cc'); toon(g, () => rr(g, 4, 70, 58, 36, 14), '#7a4a26', '#5c3519', '#a06a3c'); }),
  torso: () => piece('k.torso', 140, 140, g => {
    toon(g, () => rr(g, 8, 8, 124, 124, 26), '#ee8a2e', '#cf6c18', '#ffb264');
    g.save(); rr(g, 8, 8, 124, 124, 26); g.clip(); g.fillStyle = '#3d63a0'; g.fillRect(0, 62, 140, 90); g.fillStyle = '#2d4c80'; g.fillRect(92, 62, 48, 90);
    g.fillStyle = '#3d63a0'; g.fillRect(30, 0, 18, 70); g.fillRect(92, 0, 18, 70); g.restore();
    g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(10, 62); g.lineTo(130, 62); g.stroke(); rr(g, 52, 76, 36, 30, 8); g.stroke();
    g.fillStyle = '#f6c12c'; for (const x of [39, 101]) { g.beginPath(); g.arc(x, 66, 7, 0, 7); g.fill(); g.stroke(); }
    rr(g, 8, 8, 124, 124, 26); g.lineWidth = LW; g.stroke();
  }),
  arm: () => piece('k.arm', 52, 118, g => { toon(g, () => rr(g, 9, 30, 34, 74, 16), '#f3c59d', '#dba77c', '#ffe2c6'); toon(g, () => rr(g, 6, 6, 40, 46, 16), '#ee8a2e', '#cf6c18', '#ffb264'); toon(g, () => { g.beginPath(); g.arc(26, 98, 17, 0, 7); }, '#f3c59d', '#dba77c', '#ffe2c6'); }),
  head: () => piece('k.head', 220, 214, g => {
    toon(g, () => rr(g, 6, 84, 26, 44, 12), '#f3c59d', '#dba77c', null); toon(g, () => rr(g, 188, 84, 26, 44, 12), '#f3c59d', '#dba77c', null);
    toon(g, () => rr(g, 18, 40, 184, 166, 40), '#f3c59d', '#dba77c', '#ffe2c6');
    g.save(); rr(g, 18, 40, 184, 166, 40); g.clip(); g.fillStyle = '#5a3a22'; g.fillRect(0, 30, 220, 44); g.fillRect(14, 60, 26, 60); g.fillRect(180, 60, 26, 60);
    g.fillStyle = 'rgba(240,120,110,0.5)'; g.beginPath(); g.ellipse(52, 150, 20, 13, 0, 0, 7); g.ellipse(168, 150, 20, 13, 0, 0, 7); g.fill(); g.restore();
    rr(g, 18, 40, 184, 166, 40); g.strokeStyle = INK; g.lineWidth = LW; g.stroke();
    toon(g, () => { g.beginPath(); g.moveTo(14, 66); g.quadraticCurveTo(20, 4, 110, 4); g.quadraticCurveTo(200, 4, 206, 66); g.closePath(); }, '#4a9a56', '#357a41', '#7cc487');
    toon(g, () => { g.beginPath(); g.ellipse(110, 68, 112, 18, 0, 0, 7); }, '#3f8a4a', '#2f6c39', '#6cb478');
  }),
  eye: () => piece('k.eye', 44, 52, g => { toon(g, () => { g.beginPath(); g.ellipse(22, 26, 16, 21, 0, 0, 7); }, '#fff', '#dfe6ee', null, 5); }),
  pupil: () => piece('k.pupil', 30, 34, g => { g.fillStyle = INK; g.beginPath(); g.ellipse(15, 17, 11, 14, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(19, 11, 5, 0, 7); g.fill(); g.beginPath(); g.arc(11, 22, 2.5, 0, 7); g.fill(); }),
  lid: () => piece('k.lid', 48, 20, g => { g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(6, 8); g.quadraticCurveTo(24, 20, 42, 8); g.stroke(); }),
  mouth: kind => piece('k.mouth' + kind, 70, 50, g => {
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 6;
    if (kind === 'smile') { g.beginPath(); g.moveTo(16, 16); g.quadraticCurveTo(35, 38, 54, 16); g.stroke(); }
    else if (kind === 'open') { // one whole shape: a flat top, a round bottom, teeth along the top, a tongue at the bottom
      const shape = () => { g.beginPath(); g.moveTo(13, 13); g.lineTo(57, 13); g.bezierCurveTo(57, 38, 47, 46, 35, 46); g.bezierCurveTo(23, 46, 13, 38, 13, 13); g.closePath(); };
      shape(); g.fillStyle = '#7a2430'; g.fill();
      g.save(); shape(); g.clip(); g.fillStyle = '#f08a8a'; g.beginPath(); g.ellipse(35, 45, 15, 10, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(10, 10, 50, 10); g.restore();
      shape(); g.lineJoin = 'round'; g.stroke();
    }
    else { g.beginPath(); g.ellipse(35, 26, 11, 14, 0, 0, 7); g.fillStyle = '#8a2f2f'; g.fill(); g.stroke(); }
  }),
  brow: () => piece('k.brow', 40, 14, g => { g.strokeStyle = '#5a3a22'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(6, 7); g.lineTo(34, 7); g.stroke(); }),
  can: () => piece('k.can', 120, 96, g => {
    g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 50); g.lineTo(12, 22); g.stroke(); g.strokeStyle = '#d8402f'; g.lineWidth = 9; g.stroke();
    g.strokeStyle = INK; g.lineWidth = 15; g.beginPath(); g.arc(92, 46, 20, -1.3, 1.3); g.stroke(); g.strokeStyle = '#b52f22'; g.lineWidth = 8; g.stroke();
    toon(g, () => rr(g, 36, 26, 56, 60, 12), '#e04a36', '#b52f22', '#ff8a76'); toon(g, () => { g.beginPath(); g.ellipse(12, 20, 11, 8, -0.8, 0, 7); }, '#e04a36', '#b52f22', null, 5);
  }),
};
// Draw the puppet with the scene primitive img(src, x, y, w, h, rot, alpha, ax, ay) and dot().
export function kubo(B, x, y, h, mood, t, pose, look) {
  const s = h / 400, air = mood > 0 ? Math.abs(Math.sin(t * 7)) : 0, hop = air * 46 * s, breathe = Math.sin(t * 2.4);
  const squash = mood > 0 ? (1 - air) * 0.08 : 0, sy = 1 + breathe * 0.012 - squash + air * 0.05;
  const I = (c, px, py, rot = 0, ax = 0.5, ay = 0.5, kx = 1, ky = 1) => B.img(c, x + px * s, y - hop + py * s * sy, c.width * s * kx, c.height * s * ky * (ky === 1 ? sy : 1), rot, 1, ax, ay);
  B.dot(x, y - 4, 84 * s * (1 - air * 0.35), SHADOW, 0.22, false);
  // arm angles: 0 hangs down, +2.4 points up-left, -2.4 points up-right
  let aL = 0.12 + Math.sin(t * 2.1) * 0.05, aR = -0.12 - Math.sin(t * 2.1) * 0.05, canRot = 0, mouth = 'smile', tilt = Math.sin(t * 1.3) * 0.03;
  if (mood > 0) { aL = 2.55 + Math.sin(t * 14) * 0.18; aR = -2.55 - Math.sin(t * 14) * 0.18; mouth = 'open'; tilt = Math.sin(t * 7) * 0.07; }
  else if (mood < 0) { aL = 2.9; aR = -2.9; mouth = 'o'; tilt = Math.sin(t * 20) * 0.03; }
  if (pose === 'point') { aL = 2.25 + Math.sin(t * 6) * 0.08; mouth = 'open'; tilt = -0.07; }
  if (pose === 'wave') { aR = -2.5 + Math.sin(t * 10) * 0.35; mouth = 'open'; tilt = 0.06; }
  if (pose === 'water') { aL = 1.35 + Math.sin(t * 9) * 0.06; aR = 0.9; canRot = -0.75; mouth = 'open'; tilt = -0.08; }
  const legSwing = mood > 0 ? air * 0.25 : 0;
  if (mood >= 0) I(K.arm(), 62, -196, aR, 0.5, 0.1);                     // back arm (in the miss pose both hands go on the cheeks, in front of the head)
  if (pose !== 'water' && mood === 0 && pose !== 'point' && pose !== 'wave') I(K.can(), 62 + Math.sin(aR) * -96 - 6, -196 + Math.cos(aR) * 96 + 22, 0.1);
  I(K.leg(), -28, -104, legSwing, 0.5, 0.06); I(K.leg(), 28, -104, -legSwing, 0.5, 0.06);
  I(K.torso(), 0, -92, tilt * 0.4, 0.5, 1);
  const hx = Math.sin(tilt) * 60, hy = -206;
  I(K.head(), hx, hy, tilt, 0.5, 1);
  const blink = mood < 0 ? false : (t * 0.31) % 1 > 0.955 || mood > 0, lx = (look ? look[0] : Math.sin(t * 0.7) * 0.5) * 5, ly = (look ? look[1] : 0) * 4;
  for (let e = -1; e <= 1; e += 2) {
    const ex = hx + e * 44, ey = hy - 92;
    if (blink) I(K.lid(), ex, ey + 4, mood > 0 ? 3.1416 : 0);
    else { I(K.eye(), ex, ey, 0, 0.5, 0.5, 1, mood < 0 ? 1.12 : 1); I(K.pupil(), ex + lx, ey + ly + 2); }
    if (mood < 0) I(K.brow(), ex, ey - 36, e * -0.35); else if (pose === 'point') I(K.brow(), ex, ey - 34, e * 0.15);
  }
  I(K.mouth(mouth), hx, hy - 44);
  const hxL = -62 + Math.sin(aL) * -96, hyL = -196 + Math.cos(aL) * 96;
  if (pose === 'water' || mood > 0 || pose === 'wave') I(K.can(), hxL - 30, hyL - 6, canRot + (mood > 0 && pose !== 'water' ? 0.3 : 0));
  I(K.arm(), -62, -196, aL, 0.5, 0.1);                                   // front arm
  if (mood < 0) I(K.arm(), 62, -196, aR, 0.5, 0.1);
  return [x + (hxL - 84) * s, y + (hyL + 10) * s];                         // the spout, for water drops
}

export const scarf = () => piece('k.scarf', 150, 58, g => {
  toon(g, () => rr(g, 10, 8, 130, 28, 12), '#df554d', '#a62e39', '#ff9a88', 5);
  toon(g, () => { g.beginPath(); g.moveTo(91, 26); g.lineTo(132, 24); g.lineTo(124, 54); g.lineTo(108, 48); g.closePath(); }, '#df554d', '#a62e39', '#ff9a88', 4);
  g.strokeStyle = '#fff3dc'; g.lineWidth = 4; g.lineCap = 'round'; for (let x = 23; x < 132; x += 24) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x - 4, 30); g.stroke(); }
});
// ---- plants ----
// base colour, shadow, highlight, petal count
const FLOWERS = [['#f6c12c', '#d99a12', '#ffe07a', 12], ['#f07aa0', '#cc4d78', '#ffb0c8', 8], ['#f4f4f4', '#cfd6dd', '#ffffff', 10], ['#a678e0', '#7d4fc0', '#cfb0f4', 7], ['#ff9440', '#d96c1c', '#ffc088', 9], ['#e8534a', '#bd332c', '#ff9088', 6], ['#5fa8ee', '#3b7fcc', '#a4d0fa', 11]];
const stem = () => piece('p.stem', 26, 120, g => toon(g, () => rr(g, 6, 4, 14, 112, 7), '#4aa552', '#35803d', '#86d08c', 5));
const leaf = () => piece('p.leaf', 70, 40, g => { toon(g, () => { g.beginPath(); g.moveTo(6, 20); g.quadraticCurveTo(30, -6, 64, 20); g.quadraticCurveTo(30, 46, 6, 20); g.closePath(); }, '#4aa552', '#35803d', '#86d08c', 5); g.strokeStyle = '#35803d'; g.lineWidth = 3; g.beginPath(); g.moveTo(12, 20); g.lineTo(52, 20); g.stroke(); });
const bud = sad => piece('p.bud' + sad, 64, 60, g => {
  toon(g, () => { g.beginPath(); g.ellipse(32, 32, 24, 22, 0, 0, 7); }, '#5cb864', '#3f9248', '#98dc9c', 6);
  g.fillStyle = INK; g.beginPath(); g.arc(23, 30, 3.5, 0, 7); g.arc(41, 30, 3.5, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); if (sad) { g.moveTo(25, 43); g.quadraticCurveTo(32, 37, 39, 43); } else { g.moveTo(25, 39); g.quadraticCurveTo(32, 46, 39, 39); } g.stroke();
});
const petal = v => piece('p.petal' + v, 44, 76, g => toon(g, () => { g.beginPath(); g.moveTo(22, 72); g.bezierCurveTo(-6, 44, 2, 8, 22, 6); g.bezierCurveTo(42, 8, 50, 44, 22, 72); g.closePath(); }, FLOWERS[v][0], FLOWERS[v][1], FLOWERS[v][2], 5));
const face = () => piece('p.face', 96, 96, g => {
  toon(g, () => { g.beginPath(); g.arc(48, 48, 40, 0, 7); }, '#b9702c', '#8f5119', '#e09a50', 6);
  g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(26, 44); g.quadraticCurveTo(32, 36, 38, 44); g.moveTo(58, 44); g.quadraticCurveTo(64, 36, 70, 44); g.moveTo(34, 58); g.quadraticCurveTo(48, 72, 62, 58); g.stroke();
  g.fillStyle = 'rgba(240,110,90,0.55)'; g.beginPath(); g.ellipse(24, 58, 8, 5, 0, 0, 7); g.ellipse(72, 58, 8, 5, 0, 0, 7); g.fill();
});
// A sprout that grows (grow 0..1) and droops (sad 0..1).
export function sprout(B, x, y, grow, sad, t) {
  const H = 46 + grow * 64, sway = Math.sin(t * 2.2) * 0.05 * (1 - sad) + sad * 0.45, tx = x + Math.sin(sway) * H, ty = y - Math.cos(sway) * H, open = 0.35 + grow * 0.75 - sad * 0.9;
  B.img(stem(), x, y, 22, H, sway, 1, 0.5, 1);
  const mx = x + Math.sin(sway) * H * 0.45, my = y - Math.cos(sway) * H * 0.45, ls = 0.6 + grow * 0.5;
  B.img(leaf(), mx, my, 70 * ls, 40 * ls, -open + sway, 1, 0, 0.5); B.img(leaf(), mx, my, 70 * ls, 40 * ls, 3.1416 + open + sway, 1, 0, 0.5);
  B.img(bud(sad > 0.3 ? 1 : 0), tx, ty, 64 * (1 + grow * 0.2), 60 * (1 + grow * 0.2), sway);
}
// A flower that opens petal by petal (bloom 0..1). variety picks colour and petal count. size is the full height.
export function flower(B, x, y, size, bloom, t, variety = 0) {
  const v = ((variety % FLOWERS.length) + FLOWERS.length) % FLOWERS.length, n = FLOWERS[v][3], k = size / 300, sway = Math.sin(t * 2 + variety) * 0.05;
  const H = size * 0.62, cx = x + Math.sin(sway) * H, cy = y - Math.cos(sway) * H, back = q => { q = Math.max(0, Math.min(1, q)) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
  B.img(stem(), x, y, 26 * k + 6, H, sway, 1, 0.5, 1);
  B.img(leaf(), x + Math.sin(sway) * H * 0.4, y - Math.cos(sway) * H * 0.4, 110 * k, 62 * k, -0.5 + sway, 1, 0, 0.5); B.img(leaf(), x + Math.sin(sway) * H * 0.4, y - Math.cos(sway) * H * 0.4, 110 * k, 62 * k, 3.64 + sway, 1, 0, 0.5);
  for (let i = 0; i < n; i++) { const s = back(bloom * (n * 0.5 + 1.5) - i * 0.5); if (s > 0.02) B.img(petal(v), cx, cy, 58 * k * s, 100 * k * s, i / n * 6.2832 + sway + Math.sin(t * 1.5 + i) * 0.03, 1, 0.5, 1); }
  const fs = back(bloom * 2); B.img(face(), cx, cy, 104 * k * fs, 104 * k * fs, sway);
}

// One finished flower as a single picture. The 2D canvas fallback uses it: many turned petals are slow without a GPU.
export function flowerPicture(size, variety) {
  const q = Math.round(size / 10) * 10;
  return piece('p.whole' + q + '|' + variety, q * 0.9, q * 1.08, (g, w, h) => {
    const mini = { dot() { }, img(src, x, y, dw, dh, rot = 0, alpha = 1, ax = 0.5, ay = 0.5) { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(src, -ax * dw, -ay * dh, dw, dh); g.restore(); } };
    flower(mini, w / 2, h - 2, q, 1, -variety, variety); // t = -variety makes the sway zero
  });
}

// ---- small pictures ----
export const star = () => piece('u.star', 200, 200, g => {
  const pts = []; for (let i = 0; i < 10; i++) { const a = -1.5708 + i * 0.6283, r = i % 2 ? 42 : 90; pts.push([100 + Math.cos(a) * r, 104 + Math.sin(a) * r]); }
  const path = () => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  g.lineJoin = 'round'; path(); g.fillStyle = '#f6b21c'; g.fill();
  g.fillStyle = '#ffd95a'; for (let i = 0; i < 10; i += 2) { g.beginPath(); g.moveTo(100, 104); g.lineTo(pts[i][0], pts[i][1]); g.lineTo(pts[(i + 9) % 10][0], pts[(i + 9) % 10][1]); g.closePath(); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(78, 74, 16, 8, -0.7, 0, 7); g.fill();
  path(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
});
// Frozen sluice: a solid blue slab until hot lava cracks it; stages 0..5 make the warming readable.
export const ice = cracks => piece('u.ice.' + cracks, 240, 72, g => {
  toon(g, () => rr(g, 8, 8, 224, 56, 18), '#93dff0', '#4d9fb9', '#e8ffff', 8);
  g.save(); g.beginPath(); rr(g, 20, 17, 200, 38, 12); g.clip();
  g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(24, 19, 192, 9);
  g.fillStyle = 'rgba(55,135,174,0.22)'; g.fillRect(18, 47, 205, 8);
  for (let i = 0; i < 7; i++) { const x = 32 + i * 29, y = 33 + (i % 2) * 10; g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(x, y, i % 3 === 0 ? 3 : 2, 0, 7); g.fill(); }
  if (cracks > 0) {
    g.strokeStyle = 'rgba(35,105,145,0.9)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i < cracks; i++) { const x = 48 + i * 31; g.beginPath(); g.moveTo(x, 20 + (i % 2) * 5); g.lineTo(x - 5, 34); g.lineTo(x + 3, 42); g.lineTo(x - 2, 54); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2;
    for (let i = 0; i < Math.max(0, cracks - 2); i++) { const x = 62 + i * 38; g.beginPath(); g.moveTo(x, 21); g.lineTo(x + 8, 31); g.lineTo(x + 2, 39); g.stroke(); }
  }
  g.restore();
});
// A mud sponge filters brown fluid but lets clean water and hot lava through.
export const sponge = wet => piece('u.sponge.' + (wet ? 1 : 0), 200, 100, g => {
  const shape = () => { g.beginPath(); g.moveTo(25, 13); g.quadraticCurveTo(42, 7, 63, 12); g.quadraticCurveTo(88, 4, 111, 12); g.quadraticCurveTo(139, 6, 172, 15); g.quadraticCurveTo(188, 22, 184, 42); g.quadraticCurveTo(192, 66, 174, 80); g.quadraticCurveTo(147, 91, 125, 84); g.quadraticCurveTo(101, 96, 77, 84); g.quadraticCurveTo(49, 92, 26, 80); g.quadraticCurveTo(9, 73, 16, 52); g.quadraticCurveTo(6, 30, 25, 13); g.closePath(); };
  toon(g, shape, wet ? '#86d9df' : '#f2c34b', wet ? '#4aa3ac' : '#d99c24', wet ? '#dcfbf4' : '#ffe88a');
  for (const [x, y, r] of [[42, 36, 6], [78, 26, 5], [111, 42, 7], [151, 31, 5], [57, 65, 5], [91, 70, 6], [145, 65, 7], [171, 52, 4]]) {
    g.fillStyle = wet ? 'rgba(47,112,118,0.68)' : 'rgba(151,105,24,0.62)'; g.beginPath(); g.ellipse(x, y, r * 1.15, r * 0.8, -0.2, 0, 7); g.fill();
  }
  if (wet) { g.fillStyle = '#fff'; for (const [x, y, r] of [[36, 22, 3], [130, 56, 3], [162, 75, 2]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
});
// Why the sprout lost: a speech bubble (160x170, tail at the bottom middle) with one icon. reason: lava, mud, dry, stuck.
export const whyBubble = reason => piece('u.why.' + reason, 160, 170, g => {
  toon(g, () => { g.beginPath(); g.arc(80, 74, 64, 0, 7); g.moveTo(62, 132); g.lineTo(80, 162); g.lineTo(98, 132); g.closePath(); }, '#fff', '#dfe6ee', null);
  const drop = (cx, cy, r) => { g.beginPath(); g.moveTo(cx, cy - r * 1.5); g.bezierCurveTo(cx + r * 0.9, cy - r * 0.5, cx + r, cy, cx + r, cy + r * 0.25); g.arc(cx, cy + r * 0.25, r, 0, 3.1416); g.bezierCurveTo(cx - r, cy, cx - r * 0.9, cy - r * 0.5, cx, cy - r * 1.5); g.closePath(); };
  if (reason === 'lava') {
    const flame = (sc, dy) => () => { g.beginPath(); g.moveTo(80, 26 + dy); g.bezierCurveTo(80 + 50 * sc, 62, 80 + 40 * sc, 116, 80, 116); g.bezierCurveTo(80 - 40 * sc, 116, 80 - 50 * sc, 70, 80 - 18 * sc, 52 + dy * 0.5); g.quadraticCurveTo(80 - 10 * sc, 76, 80, 26 + dy); g.closePath(); };
    toon(g, flame(1, 0), '#f2662c', '#c9441a', '#ff9a4a'); toon(g, flame(0.5, 34), '#ffd24a', null, null, 0);
  } else if (reason === 'mud') {
    toon(g, () => drop(80, 76, 30), '#7a5230', '#5a3a1e', '#a0744a');
    g.fillStyle = '#5a3a1e'; for (const [x, y, r] of [[70, 92, 6], [90, 80, 5], [84, 102, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  } else if (reason === 'dry') {
    toon(g, () => drop(80, 76, 30), '#bfe3ff', '#9ccbef', '#e6f4ff');
    g.strokeStyle = '#e8534a'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(44, 116); g.lineTo(116, 36); g.stroke();
  } else { // stuck: a question mark
    g.lineCap = 'round'; g.lineJoin = 'round';
    const q = () => { g.beginPath(); g.arc(80, 58, 22, 3.4, 7.3); g.quadraticCurveTo(80, 82, 80, 92); };
    g.strokeStyle = INK; g.lineWidth = 26; q(); g.stroke(); g.strokeStyle = '#4a9be0'; g.lineWidth = 13; q(); g.stroke();
    toon(g, () => { g.beginPath(); g.arc(80, 116, 9, 0, 7); }, '#4a9be0', null, null, 6);
  }
});
export const ribbon = () => piece('u.ribbon', 660, 230, g => {
  for (const e of [0, 1]) toon(g, () => { g.beginPath(); const x = e ? 660 - 16 : 16, d = e ? -1 : 1; g.moveTo(x, 78); g.lineTo(x + d * 130, 70); g.lineTo(x + d * 130, 176); g.lineTo(x, 190); g.lineTo(x + d * 40, 134); g.closePath(); }, '#2f8a3a', '#226b2c', null);
  toon(g, () => { g.beginPath(); g.moveTo(84, 36); g.quadraticCurveTo(330, 4, 576, 36); g.lineTo(576, 150); g.quadraticCurveTo(330, 118, 84, 150); g.closePath(); }, '#4dbb52', '#37983f', '#8fe293');
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4; g.setLineDash([14, 10]); g.beginPath(); g.moveTo(104, 52); g.quadraticCurveTo(330, 24, 556, 52); g.moveTo(104, 132); g.quadraticCurveTo(330, 104, 556, 132); g.stroke();
});
export const hand = () => piece('u.hand', 150, 170, g => {
  toon(g, () => rr(g, 62, 96, 70, 62, 20), '#fff', '#d8dee6', null); toon(g, () => rr(g, 44, 60, 86, 70, 26), '#fff', '#d8dee6', null);
  g.save(); g.translate(58, 84); g.rotate(-0.75); toon(g, () => rr(g, -17, -84, 34, 96, 17), '#fff', '#d8dee6', null); g.restore();
});
const tuft = () => piece('b.tuft', 60, 50, g => { g.lineCap = 'round'; for (const [x, r, c] of [[18, -0.4, '#4f9a3a'], [30, 0, '#5fb046'], [42, 0.4, '#4f9a3a']]) { g.save(); g.translate(x, 46); g.rotate(r); g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -30); g.stroke(); g.strokeStyle = c; g.lineWidth = 6; g.stroke(); g.restore(); } });
const wing = c => piece('b.wing' + c, 40, 52, g => toon(g, () => { g.beginPath(); g.moveTo(4, 26); g.bezierCurveTo(6, -6, 40, -2, 34, 26); g.bezierCurveTo(40, 52, 10, 54, 4, 26); g.closePath(); }, c, null, '#fff', 4));
const cloud = () => piece('b.cloud', 260, 110, g => toon(g, () => { g.beginPath(); g.arc(70, 68, 36, 0, 7); g.arc(120, 50, 44, 0, 7); g.arc(180, 64, 38, 0, 7); g.rect(60, 64, 130, 40); }, '#fff', '#dfeaf4', null, 0.01));

function decorate(g, r, spots) {
  for (const [x, y, kind, s] of spots) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (kind === 'stone') toon(g, () => { g.beginPath(); g.ellipse(0, 0, 70, 46, 0, 0, 7); }, '#9aa3a8', '#737d83', '#c9d0d4');
    else if (kind === 'leaf') { g.rotate(r() * 6); toon(g, () => { g.beginPath(); g.moveTo(-90, 0); g.quadraticCurveTo(0, -70, 90, 0); g.quadraticCurveTo(0, 70, -90, 0); g.closePath(); }, '#3f8f3c', '#2d6f2c', '#6fbf63'); }
    else { const col = kind === 'red' ? ['#e8534a', '#bd332c'] : ['#f6c12c', '#d99a12']; for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.2566); toon(g, () => { g.beginPath(); g.ellipse(0, -34, 24, 30, 0, 0, 7); }, col[0], col[1], null, 6); g.restore(); } toon(g, () => { g.beginPath(); g.arc(0, 0, 18, 0, 7); }, kind === 'red' ? '#f6c12c' : '#b9702c', null, null, 6); }
    g.restore();
  }
}
export const gameBg = () => piece('b.game', WORLD_W, WORLD_H, g => {
  const r = rnd(7), k = g.createRadialGradient(360, 620, 80, 360, 640, 820); k.addColorStop(0, '#7dbb52'); k.addColorStop(1, '#5a9a3c'); g.fillStyle = k; g.fillRect(0, 0, WORLD_W, WORLD_H);
  g.save(); g.rotate(-0.35); g.fillStyle = 'rgba(255,255,255,0.07)'; for (let i = -6; i < 16; i += 2) g.fillRect(-800, i * 110, 2400, 110); g.restore(); // mowed bands
  const edge = g.createRadialGradient(360, 640, 420, 360, 640, 860); edge.addColorStop(0, 'rgba(20,60,20,0)'); edge.addColorStop(1, 'rgba(20,60,20,0.38)'); g.fillStyle = edge; g.fillRect(0, 0, WORLD_W, WORLD_H);
  g.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 26; i++) { const x = r() * WORLD_W, y = r() * WORLD_H; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.57) * 5, y + Math.sin(k * 1.57) * 5, 4, 0, 7); g.fill(); } }
  g.lineCap = 'round'; g.strokeStyle = 'rgba(60,120,45,0.55)'; g.lineWidth = 5;
  for (let i = 0; i < 90; i++) { const x = r() * WORLD_W, y = r() * WORLD_H; g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x - 11, y - 14); g.moveTo(x, y); g.lineTo(x, y - 18); g.moveTo(x + 8, y); g.lineTo(x + 11, y - 14); g.stroke(); }
  decorate(g, r, [[-10, 230, 'leaf', 1.1], [730, 250, 'leaf', 1.1], [-10, 1225, 'leaf', 1.3], [10, 1100, 'stone', 0.9], [6, 640, 'stone', 0.6], [716, 600, 'stone', 0.55],
    [22, 250, 'red', 0.7], [700, 270, 'yellow', 0.7], [60, 1215, 'yellow', 0.9], [18, 860, 'yellow', 0.6], [704, 880, 'red', 0.6], [150, 1262, 'red', 0.6]]);
});
export const homeBg = () => piece('b.home', WORLD_W, WORLD_H, g => {
  const r = rnd(11), sky = g.createLinearGradient(0, 0, 0, 760); sky.addColorStop(0, '#49a8ea'); sky.addColorStop(1, '#bfe6f6'); g.fillStyle = sky; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (const [x, y, rad] of [[60, 600, 200], [300, 560, 230], [560, 590, 250]]) { g.fillStyle = '#8fcfb0'; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); } // far hills in the haze
  for (const [x, y, rad, c, d] of [[120, 640, 240, '#4f9a3a', '#3b7c2c'], [420, 610, 280, '#5aa843', '#44893a'], [690, 650, 230, '#4f9a3a', '#3b7c2c']]) toon(g, () => { g.beginPath(); g.arc(x, y, rad, 0, 7); }, c, d, '#7cc467');
  for (let i = 0; i < 9; i++) toon(g, () => { g.beginPath(); const x = -10 + i * 84; g.moveTo(x, 880); g.lineTo(x, 600); g.quadraticCurveTo(x + 38, 560, x + 76, 600); g.lineTo(x + 76, 880); g.closePath(); }, '#c98a4a', '#a56c32', '#e8b074');
  g.fillStyle = '#a56c32'; g.fillRect(0, 660, WORLD_W, 20); g.fillRect(0, 800, WORLD_W, 20); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(-10, 660, 760, 20); g.strokeRect(-10, 800, 760, 20);
  const lawn = g.createLinearGradient(0, 840, 0, 1280); lawn.addColorStop(0, '#7dbb52'); lawn.addColorStop(1, '#5a9a3c'); g.fillStyle = lawn; g.beginPath(); g.moveTo(0, 880); g.quadraticCurveTo(360, 830, 720, 880); g.lineTo(720, 1280); g.lineTo(0, 1280); g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = LW; g.beginPath(); g.moveTo(0, 880); g.quadraticCurveTo(360, 830, 720, 880); g.stroke();
  for (const [x, y, s] of [[40, 870, 1.1], [150, 884, 0.8], [600, 880, 0.9], [700, 866, 1.2]]) for (const [dx, dy, rad] of [[-40, 10, 44], [0, -14, 54], [42, 8, 46]]) toon(g, () => { g.beginPath(); g.arc(x + dx * s, y + dy * s, rad * s, 0, 7); }, '#3f8f3c', '#2d6f2c', '#6fbf63');
  toon(g, () => { g.beginPath(); g.moveTo(300, 1290); g.bezierCurveTo(250, 1100, 420, 1040, 330, 880); g.lineTo(410, 874); g.bezierCurveTo(520, 1040, 380, 1110, 470, 1290); g.closePath(); }, '#e3c58f', '#c9a66c', '#f3dfb6');
  g.save(); g.rotate(-0.2); g.fillStyle = 'rgba(255,255,255,0.06)'; for (let i = 8; i < 14; i += 2) g.fillRect(-400, i * 100, 1800, 100); g.restore();
  decorate(g, r, [[60, 1200, 'stone', 1.1], [690, 1010, 'leaf', 1.2], [215, 905, 'yellow', 0.55], [520, 900, 'red', 0.55], [110, 915, 'red', 0.5], [640, 915, 'yellow', 0.5], [20, 960, 'leaf', 1.1], [70, 1010, 'red', 1], [150, 1060, 'yellow', 0.8], [660, 1130, 'yellow', 1], [600, 1210, 'red', 0.8]]);
});
// The moon garden: the same lawn at night, with a moon and stars.
export const nightBg = () => piece('b.night', WORLD_W, WORLD_H, g => {
  g.drawImage(gameBg(), 0, 0);
  g.fillStyle = 'rgba(18,28,96,0.56)'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  const glow = g.createRadialGradient(92, 100, 20, 92, 100, 330); glow.addColorStop(0, 'rgba(210,225,255,0.38)'); glow.addColorStop(1, 'rgba(210,225,255,0)'); g.fillStyle = glow; g.fillRect(0, 0, WORLD_W, WORLD_H);
  const r = rnd(5); g.fillStyle = 'rgba(255,255,230,0.85)'; for (let i = 0; i < 40; i++) { const x = r() * WORLD_W, y = r() * WORLD_H, q = 1.5 + r() * 2.5; g.beginPath(); g.moveTo(x, y - q * 2); g.lineTo(x + q * 0.6, y - q * 0.6); g.lineTo(x + q * 2, y); g.lineTo(x + q * 0.6, y + q * 0.6); g.lineTo(x, y + q * 2); g.lineTo(x - q * 0.6, y + q * 0.6); g.lineTo(x - q * 2, y); g.lineTo(x - q * 0.6, y - q * 0.6); g.closePath(); g.fill(); }
});
export const moon = () => piece('b.moon', 150, 150, g => { toon(g, () => { g.beginPath(); g.arc(75, 75, 60, 0, 7); }, '#f4f0d0', '#d6d0a6', '#ffffff'); g.fillStyle = 'rgba(190,184,140,0.6)'; for (const [x, y, q] of [[58, 60, 11], [92, 88, 15], [84, 50, 7]]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } });
// Snow Garden: a quiet winter lawn with low hills, frosted pines and a clear warm path.
export const snowBg = () => piece('b.snow', WORLD_W, WORLD_H, g => {
  const sky = g.createLinearGradient(0, 0, 0, 900); sky.addColorStop(0, '#77b9df'); sky.addColorStop(0.58, '#bde5f3'); sky.addColorStop(1, '#e8f7fb'); g.fillStyle = sky; g.fillRect(0, 0, WORLD_W, WORLD_H);
  for (const [x, y, rx, ry, c] of [[90, 610, 270, 180, '#d8eef5'], [390, 560, 330, 210, '#c9e5ef'], [700, 630, 280, 200, '#e4f4f8']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }
  const pine = (x, y, s, c) => { g.fillStyle = '#775238'; g.fillRect(x - 8 * s, y - 3 * s, 16 * s, 60 * s); for (let j = 0; j < 3; j++) { const yy = y - (j * 48 + 18) * s, w = (52 - j * 5) * s; g.fillStyle = c; g.beginPath(); g.moveTo(x, yy - 50 * s); g.lineTo(x - w, yy + 28 * s); g.lineTo(x + w, yy + 28 * s); g.closePath(); g.fill(); g.strokeStyle = '#f4fcff'; g.lineWidth = 7 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - w * 0.58, yy + 4 * s); g.quadraticCurveTo(x, yy + 14 * s, x + w * 0.58, yy + 4 * s); g.stroke(); } };
  for (const [x, y, s, c] of [[32, 620, 1.15, '#477b80'], [125, 570, 0.78, '#5a9091'], [580, 600, 0.95, '#4b8287'], [694, 565, 1.25, '#477b80'], [260, 600, 0.55, '#76a4a6']]) pine(x, y, s, c);
  const ground = g.createLinearGradient(0, 760, 0, 1280); ground.addColorStop(0, '#effbff'); ground.addColorStop(1, '#c2e1ee'); g.fillStyle = ground; g.beginPath(); g.moveTo(0, 740); g.quadraticCurveTo(200, 680, 370, 760); g.quadraticCurveTo(570, 820, 720, 710); g.lineTo(720, 1280); g.lineTo(0, 1280); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 744); g.quadraticCurveTo(200, 685, 370, 760); g.quadraticCurveTo(570, 820, 720, 710); g.stroke();
  // a warm winding path and the snow mounds at its edge
  g.fillStyle = '#e2d8bf'; g.beginPath(); g.moveTo(288, 1280); g.bezierCurveTo(245, 1080, 426, 1010, 330, 770); g.lineTo(400, 770); g.bezierCurveTo(500, 1015, 355, 1100, 440, 1280); g.closePath(); g.fill();
  for (const [x, y, r] of [[42, 900, 54], [128, 850, 40], [632, 865, 58], [710, 930, 44], [72, 1120, 38], [620, 1100, 46]]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, r, r * 0.45, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(111,165,188,0.22)'; g.beginPath(); g.ellipse(x, y + 10, r * 0.8, r * 0.25, 0, 0, 7); g.fill(); }
  const r = rnd(701); g.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 42; i++) { const x = r() * WORLD_W, y = r() * WORLD_H, q = 2 + r() * 5; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
});
// A rain cloud with a face, for the bonus round.
export const rainCloud = happy => piece('b.rain' + happy, 190, 130, g => {
  const puffs = [[56, 80, 36], [98, 58, 46], [140, 80, 34], [98, 92, 40]]; // one outline around all puffs: ink first, then the fill
  g.fillStyle = INK; for (const [x, y, q] of puffs) { g.beginPath(); g.arc(x, y, q + 6, 0, 7); g.fill(); }
  g.fillStyle = happy ? '#ffffff' : '#dfe8f2'; for (const [x, y, q] of puffs) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
  g.fillStyle = happy ? '#d6e2ee' : '#b6c4d4'; g.beginPath(); g.ellipse(100, 116, 62, 12, 0, 0, 7); g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(82, 76, 5, 0, 7); g.arc(116, 76, 5, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(88, 90); g.quadraticCurveTo(99, happy ? 104 : 96, 110, 90); g.stroke();
  g.fillStyle = 'rgba(240,120,110,0.5)'; g.beginPath(); g.ellipse(70, 90, 9, 6, 0, 0, 7); g.ellipse(128, 90, 9, 6, 0, 0, 7); g.fill();
});

// Moving garden life: clouds, a sun glow, grass that sways and two butterflies.
const ray = () => piece('b.ray', 120, 1100, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, 'rgba(255,246,210,0.9)'); k.addColorStop(1, 'rgba(255,246,210,0)'); g.fillStyle = k; g.beginPath(); g.moveTo(w * 0.35, 0); g.lineTo(w * 0.65, 0); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill(); });
const WARM = { morning: 0.045, noon: 0.03, gold: 0.09, dusk: 0.055, dawn: 0.07 }; // low: the picture must not turn pale
// Fixed lists stay outside the function: a list made in each frame is garbage for the collector.
const CLOUDS = [[130, 14, 1, 0], [250, 9, 0.7, 300], [70, 6, 0.5, 520]], TUFTS_TITLE = [[230, 1190, 0], [480, 1230, 1], [640, 960, 2], [90, 900, 3]], TUFTS_GAME = [[130, 1150, 0], [260, 1262, 1], [40, 560, 3], [690, 420, 4], [36, 980, 5]];
const FLIES = [['#ff9440', 0, 200, 760, 200], ['#a678e0', 2.4, 520, 980, 1160]], SUN = [1, 0.93, 0.5], SUN2 = [1, 0.86, 0.25], MOTE = [1, 0.96, 0.75], BODY = [0.16, 0.11, 0.07], MOONGLOW = [0.8, 0.86, 1], FLY1 = [1, 0.95, 0.4], FLY2 = [1, 1, 0.7];
export function life(B, t, title, night, gpu, look) {
  if (gpu && !night) { // sun rays from the upper left, and dust that drifts in them (GPU only: additive light)
    const k = title ? 0.06 : WARM[look] || 0.04;
    for (let i = 0; i < 2; i++) B.img(ray(), 20 + i * 260, -80, 220 + i * 60, 1250, -0.52 + Math.sin(t * 0.3 + i * 1.4) * 0.03, k * (0.7 + 0.3 * Math.sin(t * 0.7 + i * 2)), 0.5, 0, true);
    for (let i = 0; i < 8; i++) { const x = (i * 97 + t * (8 + i % 5 * 3)) % 780 - 30, y = (i * 173 + t * (5 + i % 3 * 4) + Math.sin(t * 0.8 + i) * 30) % 1300, a = 0.35 + Math.sin(t * 1.7 + i * 2.3) * 0.3; B.dot(x, y, 5 + i % 3 * 2, MOTE, a * 0.6, true); }
  }
  if (night) { // the moon and fireflies
    B.dot(92, 100, 150, MOONGLOW, 0.22 + Math.sin(t * 1.5) * 0.05, true); B.img(moon(), 92, 100, 124, 124, Math.sin(t * 0.4) * 0.05); // the free place left of the level sign
    for (let i = 0; i < 9; i++) { const x = 360 + Math.sin(t * 0.37 + i * 2.1) * 330, y = 640 + Math.cos(t * 0.29 + i * 1.3) * 560, a = 0.5 + Math.sin(t * 3 + i * 1.9) * 0.5; B.dot(x, y, 22, FLY1, a * 0.5, true); B.dot(x, y, 5, FLY2, a, false); }
  }
  if (title) {
    B.dot(110, 130, 150, SUN, 0.35 + Math.sin(t * 2) * 0.08, true); B.dot(110, 130, 70, SUN2, 1, false);
    for (const [y, sp, s, o] of CLOUDS) { const x = ((t * sp + o) % 1000) - 140; B.img(cloud(), x, y, 260 * s, 110 * s, 0, 0.95); }
  }
  for (const [x, y, p] of title ? TUFTS_TITLE : TUFTS_GAME) B.img(tuft(), x, y, 60, 50, Math.sin(t * 2.2 + p * 1.7) * 0.16, 1, 0.5, 1);
  if (!night && look !== 'snow') for (const [c, ph, cx, cyTitle, cyGame] of FLIES) { const cy = title ? cyTitle : cyGame;
    const x = cx + Math.sin(t * 0.6 + ph) * 130, y = cy + Math.sin(t * 0.9 + ph * 2) * 60, flap = 0.25 + Math.abs(Math.sin(t * 16 + ph)) * 0.75, dir = Math.cos(t * 0.6 + ph) * 0.4;
    B.img(wing(c), x, y, 40 * flap, 52, dir, 1, 1, 0.5); B.img(wing(c), x, y, -40 * flap, 52, dir, 1, 1, 0.5); B.dot(x, y, 6, BODY, 1, false);
  }
  if (look === 'snow') for (let i = 0; i < 28; i++) { const x = (i * 131 + Math.sin(t * 0.35 + i) * 28 + 720) % 720, y = (i * 173 + t * (24 + i % 5 * 4)) % 1280, q = 2 + i % 3; B.dot(x, y, q, [0.91, 0.97, 1], 0.76, false); if (i % 7 === 0) B.dot(x + 2, y + 3, q + 2, [0.75, 0.89, 0.96], 0.26, true); }
}
