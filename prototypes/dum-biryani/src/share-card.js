/**
 * Build a self-contained 2:3 share image from the live WebGL kitchen view.
 * This runs only after a deliberate share tap; it performs no network work.
 */
const W = 720;
const H = 1080;
const HERO_H = 872;

function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function isUsable(source) {
  if (!source || !source.width || !source.height) return false;
  try {
    const probe = document.createElement('canvas');
    probe.width = probe.height = 16;
    const p = probe.getContext('2d', { willReadFrequently: true });
    p.drawImage(source, 0, 0, 16, 16);
    const data = p.getImageData(0, 0, 16, 16).data;
    let min = 255, max = 0;
    for (let i = 0; i < data.length; i += 4) {
      const l = (data[i] * 3 + data[i + 1] * 6 + data[i + 2]) / 10;
      min = Math.min(min, l);
      max = Math.max(max, l);
    }
    return max - min > 10;
  } catch {
    return false;
  }
}

function drawFallback(ctx) {
  const bg = ctx.createRadialGradient(W * 0.5, 350, 20, W * 0.5, 440, 600);
  bg.addColorStop(0, '#805022'); bg.addColorStop(0.6, '#38200f'); bg.addColorStop(1, '#170d08');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, HERO_H);
  ctx.save(); ctx.globalAlpha = 0.36; ctx.strokeStyle = '#fff0c6'; ctx.lineWidth = 18; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const x = 250 + i * 72;
    ctx.beginPath(); ctx.moveTo(x, 430); ctx.bezierCurveTo(x - 50, 360, x + 45, 300, x, 220 - i * 12); ctx.stroke();
  }
  ctx.restore();
  const pot = ctx.createLinearGradient(0, 520, 0, 840);
  pot.addColorStop(0, '#e4ae42'); pot.addColorStop(0.38, '#95531a'); pot.addColorStop(0.78, '#42210e'); pot.addColorStop(1, '#2a150b');
  ctx.fillStyle = pot; ctx.strokeStyle = '#f0c45e'; ctx.lineWidth = 18;
  ctx.beginPath(); ctx.ellipse(W / 2, 690, 275, 190, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#44220d'; ctx.beginPath(); ctx.ellipse(W / 2, 585, 244, 78, 0, 0, Math.PI * 2); ctx.fill();
  const rice = ['#fff0c3', '#f5cf69', '#d86f25', '#63934a'];
  for (let i = 0; i < 52; i++) {
    const a = i * 2.39996, r = 205 * Math.sqrt(((i * 37) % 53) / 53);
    ctx.fillStyle = rice[i % rice.length];
    ctx.beginPath(); ctx.ellipse(W / 2 + Math.cos(a) * r, 585 + Math.sin(a) * r * 0.31, 6 + i % 4, 3 + i % 2, a, 0, Math.PI * 2); ctx.fill();
  }
}

function star(ctx, x, y, outer, filled) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? outer * 0.46 : outer;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? '#ffc844' : 'rgba(255,238,198,.2)';
  ctx.strokeStyle = filled ? '#ffe9a1' : 'rgba(255,238,198,.72)';
  ctx.lineWidth = 3; ctx.fill(); ctx.stroke();
}

/** @param {HTMLCanvasElement|HTMLImageElement} source live game canvas/image */
export function buildShareCard(source, { dish = 'Biryani', stars = 0, score = 0 } = {}) {
  const card = document.createElement('canvas');
  card.width = W; card.height = H;
  const ctx = card.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable for share card');

  if (isUsable(source)) {
    const sw = source.width, sh = source.height;
    const cropH = Math.min(sh, sw * HERO_H / W);
    const sy = Math.max(0, (sh - cropH) * 0.5);
    ctx.drawImage(source, 0, sy, sw, cropH, 0, 0, W, HERO_H);
  } else {
    drawFallback(ctx);
  }

  const fade = ctx.createLinearGradient(0, HERO_H - 220, 0, HERO_H);
  fade.addColorStop(0, 'rgba(25,12,6,0)'); fade.addColorStop(0.5, 'rgba(25,12,6,.68)'); fade.addColorStop(1, '#211109');
  ctx.fillStyle = fade; ctx.fillRect(0, 0, W, HERO_H);
  ctx.fillStyle = '#261309'; ctx.fillRect(0, HERO_H, W, H - HERO_H);

  // Warm brand plate over the scene; card is an original composition, not the game thumbnail.
  roundedRect(ctx, 34, 34, 300, 70, 28);
  ctx.fillStyle = 'rgba(36,19,8,.78)'; ctx.fill();
  ctx.fillStyle = '#ffd25d'; ctx.font = "900 34px 'Baloo 2', system-ui, sans-serif";
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('DUM BIRYANI', 58, 70);
  ctx.strokeStyle = '#e5b653'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(56, 918); ctx.lineTo(664, 918); ctx.stroke();

  ctx.fillStyle = '#fff0c6'; ctx.font = "900 42px 'Baloo 2', system-ui, sans-serif";
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = document.getElementById('stage')?.dir === 'rtl' ? 'rtl' : 'ltr';
  let nameSize = 42;
  while (nameSize > 28) {
    ctx.font = `900 ${nameSize}px 'Baloo 2', system-ui, sans-serif`;
    if (ctx.measureText(dish).width <= 620) break;
    nameSize -= 2;
  }
  ctx.fillText(String(dish), W / 2, 978, 620);
  ctx.direction = 'ltr';
  for (let i = 0; i < 3; i++) star(ctx, W / 2 + (i - 1) * 72, 1036, 25, i < Math.max(0, Math.min(3, stars | 0)));
  ctx.strokeStyle = 'rgba(244,199,99,.72)'; ctx.lineWidth = 6;
  roundedRect(ctx, 10, 10, W - 20, H - 20, 34); ctx.stroke();
  return card;
}
