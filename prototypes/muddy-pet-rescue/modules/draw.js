// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Shared 2D drawing for the UI kit: cream pills with a warm brown outline and soft shadow,
 * text that shrinks before it wraps, icons drawn as vector shapes (no image download), the hint hand.
 */
import { FONT } from './assets.js';
import { TAU } from './util.js';
import { isRtl } from './strings.js';

export const INK = '#5a3418', CREAM = '#fff7e6', CREAM2 = '#ffe9c4', ACCENT = '#ff9a3c', SKY = '#4fb3e8', ROSE = '#ff6f91', LEAF = '#5cc46f';

export function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** A cream pill (button or panel) with outline, inner highlight and soft drop shadow. */
export function pill(g, x, y, w, h, o = {}) {
  const r = o.r != null ? o.r : h / 2;
  g.save();
  g.fillStyle = 'rgba(70,35,10,0.22)'; rr(g, x, y + 5, w, h, r); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, o.top || CREAM); gr.addColorStop(1, o.bottom || CREAM2);
  g.fillStyle = gr; rr(g, x, y, w, h, r); g.fill();
  g.lineWidth = o.lw || 5; g.strokeStyle = o.ink || INK; g.stroke();
  g.globalAlpha = 0.55; g.fillStyle = '#ffffff'; rr(g, x + r * 0.35, y + 6, w - r * 0.7, Math.max(4, h * 0.16), h * 0.08); g.fill();
  g.restore();
}

/** Text that fits maxW: shrinks to minSize, then (if lines > 1) wraps. Returns the size used. */
export function text(g, str, x, y, size, maxW, o = {}) {
  const weight = o.weight || 800, minSize = o.min || Math.round(size * 0.8);
  let s = size; g.font = `${weight} ${s}px ${FONT}`;
  while (s > minSize && g.measureText(str).width > maxW) { s -= 1; g.font = `${weight} ${s}px ${FONT}`; }
  g.textAlign = o.align || 'center'; g.textBaseline = 'middle';
  g.direction = isRtl() ? 'rtl' : 'ltr';
  let lines = [str];
  if (g.measureText(str).width > maxW && (o.lines || 1) > 1) {
    const words = str.split(' '); lines = ['']; for (const w of words) { const tst = (lines[lines.length - 1] + ' ' + w).trim(); if (g.measureText(tst).width > maxW && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = tst; }
  }
  const lh = s * 1.12, y0 = y - ((lines.length - 1) * lh) / 2;
  lines.forEach((ln, i) => {
    if (o.stroke) { g.lineJoin = 'round'; g.lineWidth = o.strokeW || s * 0.22; g.strokeStyle = o.stroke; g.strokeText(ln, x, y0 + i * lh); }
    g.fillStyle = o.color || INK; g.fillText(ln, x, y0 + i * lh);
  });
  return s;
}

/** Vector icons, centred at (x, y), size s. */
export function icon(g, kind, x, y, s, color = INK) {
  g.save(); g.translate(x, y); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = s * 0.12;
  const h = s / 2;
  switch (kind) {
    case 'home':
      g.beginPath(); g.moveTo(-h, -h * 0.05); g.lineTo(0, -h * 0.85); g.lineTo(h, -h * 0.05); g.stroke();
      g.fillStyle = '#ff8a5c'; rr(g, -h * 0.68, -h * 0.2, h * 1.36, h * 1.1, h * 0.12); g.fill(); g.stroke();
      g.fillStyle = '#ffe08a'; rr(g, -h * 0.2, h * 0.3, h * 0.4, h * 0.6, h * 0.08); g.fill(); g.stroke(); break;
    case 'album':
      g.fillStyle = '#7ec8f0'; rr(g, -h * 0.8, -h * 0.85, h * 1.6, h * 1.7, h * 0.16); g.fill(); g.stroke();
      g.fillStyle = '#ffffff'; rr(g, -h * 0.45, -h * 0.5, h * 0.9, h * 0.75, h * 0.08); g.fill();
      g.fillStyle = '#ff6f91'; g.beginPath(); g.arc(-h * 0.12, -h * 0.17, h * 0.16, 0, TAU); g.arc(h * 0.12, -h * 0.17, h * 0.16, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(-h * 0.27, -h * 0.1); g.lineTo(0, h * 0.15); g.lineTo(h * 0.27, -h * 0.1); g.fill(); break;
    case 'gear':
      g.fillStyle = '#b9c4d6';
      g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? h * 0.62 : h * 0.85; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#fff7e6'; g.beginPath(); g.arc(0, 0, h * 0.28, 0, TAU); g.fill(); g.stroke(); break;
    case 'gift':
      g.fillStyle = '#ff6f91'; rr(g, -h * 0.75, -h * 0.25, h * 1.5, h * 1.05, h * 0.1); g.fill(); g.stroke();
      g.fillStyle = '#ff9ab3'; rr(g, -h * 0.85, -h * 0.55, h * 1.7, h * 0.35, h * 0.08); g.fill(); g.stroke();
      g.fillStyle = '#ffd24a'; g.fillRect(-h * 0.12, -h * 0.55, h * 0.24, h * 1.35);
      g.beginPath(); g.ellipse(-h * 0.3, -h * 0.72, h * 0.28, h * 0.18, -0.5, 0, TAU); g.ellipse(h * 0.3, -h * 0.72, h * 0.28, h * 0.18, 0.5, 0, TAU); g.fill(); g.stroke(); break;
    case 'hint':
      g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(0, -h * 0.18, h * 0.58, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#c9d2de'; rr(g, -h * 0.3, h * 0.35, h * 0.6, h * 0.45, h * 0.1); g.fill(); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = s * 0.07; g.beginPath(); g.arc(-h * 0.12, -h * 0.3, h * 0.2, Math.PI, Math.PI * 1.5); g.stroke(); break;
    case 'share':
      g.fillStyle = color; [[-h * 0.45, 0], [h * 0.45, -h * 0.5], [h * 0.45, h * 0.5]].forEach(([a, b]) => { g.beginPath(); g.arc(a, b, h * 0.26, 0, TAU); g.fill(); });
      g.beginPath(); g.moveTo(-h * 0.45, 0); g.lineTo(h * 0.45, -h * 0.5); g.moveTo(-h * 0.45, 0); g.lineTo(h * 0.45, h * 0.5); g.stroke(); break;
    case 'next':
      g.beginPath(); g.moveTo(-h * 0.35, -h * 0.6); g.lineTo(h * 0.35, 0); g.lineTo(-h * 0.35, h * 0.6); g.lineWidth = s * 0.18; g.stroke(); break;
    case 'paw':
      g.fillStyle = color; g.beginPath(); g.ellipse(0, h * 0.25, h * 0.42, h * 0.36, 0, 0, TAU); g.fill();
      [[-h * 0.55, -h * 0.2], [-h * 0.2, -h * 0.55], [h * 0.2, -h * 0.55], [h * 0.55, -h * 0.2]].forEach(([a, b]) => { g.beginPath(); g.ellipse(a, b, h * 0.17, h * 0.22, 0, 0, TAU); g.fill(); }); break;
    case 'close':
      g.lineWidth = s * 0.16; g.beginPath(); g.moveTo(-h * 0.45, -h * 0.45); g.lineTo(h * 0.45, h * 0.45); g.moveTo(h * 0.45, -h * 0.45); g.lineTo(-h * 0.45, h * 0.45); g.stroke(); break;
  }
  g.restore();
}

/** The hint hand (a cartoon glove pointing up-left), drawn with its fingertip at (x, y). */
export function hand(g, x, y, s, press = 0) {
  g.save(); g.translate(x, y); g.rotate(-0.35); g.scale(s / 100 * (1 - press * 0.08), s / 100 * (1 - press * 0.08));
  g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = INK; g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(-9, 0); g.quadraticCurveTo(-11, -4, -1, -6); g.quadraticCurveTo(9, -4, 9, 6); // fingertip
  g.lineTo(10, 46); g.quadraticCurveTo(20, 38, 30, 46); g.quadraticCurveTo(42, 42, 48, 54);
  g.quadraticCurveTo(60, 54, 60, 70); g.lineTo(58, 104); g.quadraticCurveTo(50, 128, 20, 128);
  g.quadraticCurveTo(-14, 128, -22, 104); g.lineTo(-36, 72); g.quadraticCurveTo(-40, 58, -26, 58); g.lineTo(-10, 74); g.closePath();
  g.fill(); g.stroke();
  g.beginPath(); g.moveTo(10, 52); g.lineTo(10, 74); g.moveTo(30, 50); g.lineTo(30, 76); g.moveTo(48, 58); g.lineTo(48, 80); g.lineWidth = 4; g.stroke();
  g.restore();
}
