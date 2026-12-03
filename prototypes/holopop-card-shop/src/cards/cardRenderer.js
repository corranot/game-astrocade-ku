// Draws a card at any of the 6 visual tiers. Canvas 2D "2.5D" layering:
// back plate → element background → rarity frame → character (frame-break at tier 2+) → front FX.
import { CARDS, ELEMENTS, EFFECTS, RARITY_STYLE } from './catalog.js';
import { cardImg } from '../engine/assets.js';
import { rr, text, star, FONT } from '../engine/draw.js';

const ELEMENT_BG = {
  fire: ['#ffb36b', '#ff4f6d'],
  water: ['#8ee6ff', '#3d7bff'],
  bolt: ['#fff27a', '#ff9f1c'],
  star: ['#e6b8ff', '#6a3dff'],
};

function elementFx(ctx, el, x, y, w, h, t) {
  ctx.save();
  if (el === 'fire') {
    for (let i = 0; i < 9; i++) {
      const k = (t * 0.6 + i / 9) % 1;
      ctx.globalAlpha = (1 - k) * 0.7;
      ctx.fillStyle = i % 2 ? '#ffe27a' : '#fff';
      ctx.beginPath();
      ctx.arc(x + ((i * 37) % 100) / 100 * w, y + h - k * h, 3 + (1 - k) * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (el === 'water') {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const k = (t * 0.35 + i / 8) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(x + ((i * 53) % 100) / 100 * w, y + h - k * h, 4 + i % 3 * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (el === 'bolt') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    const flick = Math.floor(t * 6);
    for (let i = 0; i < 3; i++) {
      if ((flick + i) % 3) continue;
      ctx.globalAlpha = 0.8;
      let px = x + w * (0.15 + 0.35 * i);
      let py = y;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let s = 0; s < 5; s++) {
        px += (s % 2 ? 1 : -1) * w * 0.06;
        py += h * 0.18;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 10; i++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#fff';
      star(ctx, x + ((i * 61) % 100) / 100 * w, y + ((i * 37) % 100) / 100 * h, 3 + tw * 4, t);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, t = 0, glow = null) {
  ctx.save();
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 30 + Math.sin(t * 6) * 12;
  }
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#7a3fd6');
  g.addColorStop(1, '#2b1160');
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, w * 0.08);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = w * 0.035;
  ctx.strokeStyle = glow || '#ffd166';
  rr(ctx, x + w * 0.05, y + w * 0.05, w * 0.9, h - w * 0.1, w * 0.06);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
    star(ctx, x + w * (0.18 + i * 0.22), y + h * (0.1 + j * 0.16), w * 0.04, 0);
    ctx.fill();
  }
  ctx.fillStyle = glow || '#ffd166';
  star(ctx, x + w / 2, y + h / 2, w * 0.2, Math.sin(t) * 0.2);
  ctx.fill();
  ctx.restore();
}

/**
 * opts: { tilt: {x,y} -1..1, silhouette: bool, count: number, hideInfo: bool }
 */
// ---- static-card cache: tiers 1-2 never animate, so render them once per size ----
const cardCache = new Map();
let cacheHits = 0;
export function cardCacheStats() {
  return { size: cardCache.size, hits: cacheHits };
}

export function drawCard(ctx, id, tier, x, y, w, h, t = 0, opts = {}) {
  const tr = ctx.getTransform ? ctx.getTransform() : null;
  const im = cardImg(id);
  if (Math.max(1, tier) <= 2 && !opts.tilt && !opts.noCache && im && tr && Math.abs(tr.b) < 1e-6 && Math.abs(tr.c) < 1e-6) {
    const k = Math.round(Math.abs(tr.a) * 4) / 4 || 1;
    const key = `${id}|${tier}|${Math.round(w)}|${Math.round(h)}|${k}|${opts.silhouette ? 1 : 0}|${opts.hideInfo ? 1 : 0}|${opts.count || 0}`;
    let cv = cardCache.get(key);
    const px = w * 0.3;
    const py = h * 0.22;
    if (!cv) {
      if (cardCache.size > 160) cardCache.clear();
      cv = document.createElement('canvas');
      cv.width = Math.ceil((w + px * 2) * k);
      cv.height = Math.ceil((h + py * 2) * k);
      const c2 = cv.getContext('2d');
      c2.scale(k, k);
      drawCardLive(c2, id, tier, px, py, w, h, 0, opts);
      cardCache.set(key, cv);
    } else cacheHits++;
    ctx.drawImage(cv, x - px, y - py, w + px * 2, h + py * 2);
    return;
  }
  drawCardLive(ctx, id, tier, x, y, w, h, t, opts);
}

function drawCardLive(ctx, id, tier, x, y, w, h, t = 0, opts = {}) {
  const c = CARDS[id];
  tier = Math.max(1, tier);
  const style = tier >= 6 ? RARITY_STYLE.mythic : RARITY_STYLE[c.rarity];
  const tilt = opts.tilt || { x: 0, y: 0 };
  const b = w * 0.055;
  const im = cardImg(id);
  ctx.save();

  // glow aura
  if (!opts.silhouette && (style.glow || tier >= 5)) {
    ctx.shadowColor = tier >= 6 ? '#ffd23d' : tier >= 5 ? `hsl(${(t * 120) % 360},100%,70%)` : style.glow;
    ctx.shadowBlur = w * 0.12;
  }
  // frame
  const fg = ctx.createLinearGradient(x, y, x + w, y + h);
  fg.addColorStop(0, style.frame);
  fg.addColorStop(0.5, style.frame2);
  fg.addColorStop(1, style.frame);
  ctx.fillStyle = opts.silhouette ? '#3a2a5a' : fg;
  rr(ctx, x, y, w, h, w * 0.08);
  ctx.fill();
  ctx.shadowBlur = 0;

  const ax = x + b;
  const ay = y + b;
  const aw = w - b * 2;
  const ah = h * 0.66;

  // element background (layer 1)
  ctx.save();
  rr(ctx, ax, ay, aw, ah, w * 0.05);
  ctx.clip();
  const eb = ELEMENT_BG[c.element];
  const bg = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  bg.addColorStop(0, opts.silhouette ? '#4b3a70' : eb[0]);
  bg.addColorStop(1, opts.silhouette ? '#2d2050' : eb[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(ax, ay, aw, ah);
  if (!opts.silhouette) {
    // soft rays
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#fff';
    const cx = ax + aw / 2 - tilt.x * aw * 0.08;
    const cy = ay + ah * 0.55 - tilt.y * ah * 0.08;
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + (tier >= 4 ? t * 0.3 : 0);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, aw, a0, a0 + 0.22);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (tier >= 4) elementFx(ctx, c.element, ax, ay, aw, ah, t);
  }
  // character inside window for tier 1 (clipped)
  const sway = tier >= 3 ? Math.sin(t * 1.6 + id) * 0.025 : 0;
  const px = tier >= 3 ? tilt.x * aw * 0.07 : 0;
  const py = tier >= 3 ? tilt.y * ah * 0.05 : 0;
  if (tier < 2) drawChar(ctx, im, ax + aw * 0.06, ay + ah * 0.06, aw * 0.88, ah * 0.9, opts.silhouette, 0, 0, 0);
  ctx.restore();

  // bottom info panel
  const iy = ay + ah + b * 0.6;
  const ih = y + h - b - iy;
  ctx.fillStyle = opts.silhouette ? '#2d2050' : 'rgba(255,255,255,0.92)';
  rr(ctx, ax, iy, aw, ih, w * 0.04);
  ctx.fill();

  // frame break character (layer 3) — pops above the art window
  if (tier >= 2) {
    const sc = 1.12;
    const cw = aw * sc;
    const ch = ah * sc;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - w * 0.2, y - h * 0.25, w * 1.4, ay + ah - (y - h * 0.25));
    ctx.clip();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = w * 0.05;
    ctx.shadowOffsetY = w * 0.02;
    drawChar(ctx, im, ax + (aw - cw) / 2 + px, ay - ah * 0.13 + py, cw, ch, opts.silhouette, sway, 0, 0);
    ctx.restore();
  }

  if (!opts.silhouette) {
    // rainbow foil (tier 5)
    if (tier >= 5) {
      ctx.save();
      rr(ctx, x, y, w, h, w * 0.08);
      ctx.clip();
      ctx.globalCompositeOperation = tier >= 6 ? 'overlay' : 'soft-light';
      const off = (t * 0.25 + tilt.x * 0.4) % 1;
      const fg2 = ctx.createLinearGradient(x - w, y, x + w * 2, y + h);
      const cols = tier >= 6 ? ['#fff4c2', '#ffc93d', '#fff', '#ffb020'] : ['#ff5fa8', '#ffd166', '#7ef0c8', '#6ab7ff', '#c792ff'];
      for (let i = 0; i <= 10; i++) fg2.addColorStop(i / 10, cols[(i + Math.floor(off * cols.length * 2)) % cols.length]);
      ctx.fillStyle = fg2;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x, y, w, h);
      // moving glare
      ctx.globalCompositeOperation = 'lighter';
      const gx = x + ((t * 0.5 + tilt.x * 0.5 + 0.5) % 1.6 - 0.3) * w;
      const gg = ctx.createLinearGradient(gx - w * 0.2, y, gx + w * 0.2, y + h * 0.3);
      gg.addColorStop(0, 'rgba(255,255,255,0)');
      gg.addColorStop(0.5, 'rgba(255,255,255,0.35)');
      gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gg;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }
    // name
    const nameSize = Math.max(10, w * 0.085);
    ctx.font = `700 ${nameSize}px ${FONT}`;
    ctx.fillStyle = '#3a1a66';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (!opts.hideInfo) ctx.fillText(c.name, x + w / 2, iy + ih * 0.32, aw * 0.95);
    // tier pips
    if (!opts.hideInfo) {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i < tier ? (tier >= 6 ? '#ffb020' : '#ff5fa8') : 'rgba(80,40,120,0.2)';
        star(ctx, x + w / 2 + (i - 2.5) * w * 0.1, iy + ih * 0.72, w * 0.035, 0);
        ctx.fill();
      }
    }
    // power badge (layer 4)
    const pr = w * 0.12;
    const bx = x + pr * 0.9;
    const by = y + pr * 0.9 + (tier >= 3 ? Math.sin(t * 2 + id) * w * 0.01 : 0);
    ctx.fillStyle = '#ffd23d';
    ctx.strokeStyle = '#7a3fd6';
    ctx.lineWidth = w * 0.025;
    ctx.beginPath();
    ctx.arc(bx, by, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, String(c.power), bx, by + 1, pr * 1.25, '#fff', { strokeW: w * 0.03 });
    // element
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(x + w - pr * 0.9, y + pr * 0.9, pr * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `${pr * 1.05}px sans-serif`;
    ctx.fillText(ELEMENTS[c.element].icon, x + w - pr * 0.9, y + pr * 0.95);
    // effect badge
    if (!opts.hideInfo) {
      ctx.fillStyle = EFFECTS[c.effect].color;
      ctx.beginPath();
      ctx.arc(x + w - pr * 0.9, ay + ah - pr * 0.6, pr * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${pr * 0.8}px sans-serif`;
      ctx.fillStyle = '#fff';
      ctx.fillText(EFFECTS[c.effect].icon, x + w - pr * 0.9, ay + ah - pr * 0.55);
    }
    // mythic orbiting stars (tier 6)
    if (tier >= 6) {
      ctx.fillStyle = '#fff4c2';
      for (let i = 0; i < 8; i++) {
        const a = t * 1.2 + (i / 8) * Math.PI * 2;
        star(ctx, x + w / 2 + Math.cos(a) * w * 0.55, y + h / 2 + Math.sin(a) * h * 0.52, w * 0.035 * (1 + 0.4 * Math.sin(t * 4 + i)), a);
        ctx.fill();
      }
    }
  }
  if (opts.count > 1) {
    ctx.fillStyle = '#ff5fa8';
    rr(ctx, x + w - w * 0.3, y + h - w * 0.2, w * 0.34, w * 0.22, w * 0.1);
    ctx.fill();
    text(ctx, '×' + opts.count, x + w - w * 0.13, y + h - w * 0.09, w * 0.13, '#fff', { strokeW: 3 });
  }
  ctx.restore();
}

const silCache = new Map();
function silhouetteOf(im) {
  let c = silCache.get(im);
  if (!c) {
    c = document.createElement('canvas');
    c.width = Math.min(256, im.width);
    c.height = Math.round((c.width / im.width) * im.height);
    const x = c.getContext('2d');
    x.drawImage(im, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = 'rgba(20,8,45,0.6)';
    x.fillRect(0, 0, c.width, c.height);
    silCache.set(im, c);
  }
  return c;
}

function drawChar(ctx, im, x, y, w, h, silhouette, sway) {
  if (!im) return;
  if (silhouette) im = silhouetteOf(im);
  const s = Math.min(w / im.width, h / im.height);
  const dw = im.width * s;
  const dh = im.height * s;
  ctx.save();
  ctx.translate(x + w / 2, y + h);
  ctx.rotate(sway);
  ctx.drawImage(im, -dw / 2, -dh, dw, dh);
  ctx.restore();
}
