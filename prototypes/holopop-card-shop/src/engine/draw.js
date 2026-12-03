import { isRtl } from '../i18n/locale.js';
// Canvas drawing helpers, tap-button registry and particles. Shell module.

export const W = 720;
export const H = 1280;
export const FONT = "'Fredoka', 'Trebuchet MS', 'Arial Rounded MT Bold', sans-serif";

export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, size, color = '#fff', opts = {}) {
  ctx.font = `${opts.weight || 700} ${size}px ${FONT}`;
  ctx.textAlign = opts.align || 'center';
  ctx.textBaseline = opts.base || 'middle';
  ctx.direction = isRtl() ? 'rtl' : 'ltr';
  if (opts.stroke !== false) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = opts.strokeW || Math.max(3, size * 0.16);
    ctx.strokeStyle = opts.stroke || 'rgba(40,10,70,0.85)';
    ctx.strokeText(str, x, y, opts.maxW);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y, opts.maxW);
}

export function drawImageFit(ctx, im, x, y, w, h, alpha = 1) {
  if (!im) return;
  const s = Math.min(w / im.width, h / im.height);
  const dw = im.width * s;
  const dh = im.height * s;
  ctx.globalAlpha = alpha;
  ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.globalAlpha = 1;
}

export function drawImageCover(ctx, im, x, y, w, h) {
  if (!im) return;
  const s = Math.max(w / im.width, h / im.height);
  const dw = im.width * s;
  const dh = im.height * s;
  ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

// ---------- buttons ----------
let buttons = [];
export function resetButtons() {
  buttons = [];
}
export function addHit(x, y, w, h, onTap, opts = {}) {
  buttons.push({ x, y, w, h, onTap, ...opts });
}
export function hitTest(px, py) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b;
  }
  return null;
}

let pressed = null;
export function setPressed(b) {
  pressed = b;
}
export function isPressed(x, y) {
  return pressed && pressed.x === x && pressed.y === y;
}

/** Glossy pill button. */
export function button(ctx, x, y, w, h, label, onTap, opts = {}) {
  const down = isPressed(x, y);
  const disabled = !!opts.disabled;
  const c1 = disabled ? '#8a84a0' : opts.c1 || '#ff5fa8';
  const c2 = disabled ? '#5e5873' : opts.c2 || '#c2307a';
  ctx.save();
  const s = down ? 0.95 : 1;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(s, s);
  ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = 'rgba(30,0,50,0.35)';
  rr(ctx, 0, 6, w, h, opts.r ?? h / 2);
  ctx.fill();
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  rr(ctx, 0, 0, w, h, opts.r ?? h / 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  rr(ctx, 8, 5, w - 16, h * 0.38, opts.r ?? h / 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  rr(ctx, 0, 0, w, h, opts.r ?? h / 2);
  ctx.stroke();
  if (opts.draw) opts.draw(ctx, w, h);
  else if (label) text(ctx, label, w / 2, h / 2 + 2, opts.size || Math.min(40, h * 0.42), '#fff');
  ctx.restore();
  if (!disabled || opts.tapWhenDisabled) addHit(x, y, w, h, onTap);
}

export function roundButton(ctx, cx, cy, r, icon, onTap, opts = {}) {
  button(ctx, cx - r, cy - r, r * 2, r * 2, icon, onTap, { ...opts, r, size: opts.size || r * 0.9 });
}

export function panel(ctx, x, y, w, h, opts = {}) {
  ctx.fillStyle = 'rgba(20,0,40,0.35)';
  rr(ctx, x, y + 8, w, h, opts.r || 30);
  ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, opts.c1 || '#5b2a9c');
  g.addColorStop(1, opts.c2 || '#33166a');
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, opts.r || 30);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = opts.stroke || 'rgba(255,200,255,0.55)';
  ctx.stroke();
}

// ---------- particles & floating text ----------
const parts = [];
const floats = [];

export function burst(x, y, n, colors, opts = {}) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (opts.speed || 420) * (0.3 + Math.random() * 0.9);
    parts.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - (opts.up || 120),
      life: 0.6 + Math.random() * 0.7,
      t: 0,
      size: (opts.size || 10) * (0.5 + Math.random()),
      color: colors[i % colors.length],
      star: opts.star ?? Math.random() < 0.5,
      g: opts.gravity ?? 600,
      rot: Math.random() * 6,
    });
  }
}

export function floatText(str, x, y, color = '#fff', size = 44) {
  floats.push({ str, x, y, color, size, t: 0, life: 1.3 });
}

export function updateFx(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.t += dt;
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.985;
    p.rot += dt * 5;
    if (p.t > p.life) parts.splice(i, 1);
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    floats[i].t += dt;
    if (floats[i].t > floats[i].life) floats.splice(i, 1);
  }
}

export function star(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = rot + (i * Math.PI) / 5 - Math.PI / 2;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
}

export function drawFx(ctx) {
  for (const p of parts) {
    const a = 1 - p.t / p.life;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = p.color;
    if (p.star) {
      star(ctx, p.x, p.y, p.size, p.rot);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of floats) {
    const k = f.t / f.life;
    ctx.globalAlpha = Math.min(1, (1 - k) * 2);
    const sc = k < 0.15 ? 0.6 + (k / 0.15) * 0.5 : 1.1 - Math.min(0.1, k * 0.2);
    text(ctx, f.str, f.x, f.y - k * 110, f.size * sc, f.color);
  }
  ctx.globalAlpha = 1;
}

export const RAINBOW = ['#ff5fa8', '#ffd166', '#7ef0c8', '#6ab7ff', '#c792ff', '#ffffff'];
export const GOLD = ['#ffe27a', '#ffc93d', '#fff4c2', '#ffb020'];

export const ease = {
  outBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
};
