// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Particles. One fixed pool, no allocation in the frame loop. Kinds: chunk (mud flakes),
 * puff (soft dust), spark (twinkle star), drop (water), ring (pop and heart shockwaves), confetti,
 * heart, bubble, fluff. Counts scale with the adaptive quality tier.
 */
import { TAU } from './util.js';

const MAX = 700;
const P = Array.from({ length: MAX }, () => ({ on: false }));
let tier = 1; // 1 high, 0.6 mid, 0.35 low
let R = Math.random; // replaced by the game's seeded rng
export function setRng(fn) { R = fn; }
export function setTier(v) { tier = v; }
export const getTier = () => tier;

function take() { for (let i = 0; i < MAX; i++) if (!P[i].on) return P[i]; return null; }

/** Spawn n particles of a kind at (x, y). o: { vx, vy, spread, speed, color, size, life, g } */
export function emit(kind, x, y, n, o = {}) {
  const count = Math.max(1, Math.round(n * tier * (o.noScale ? 1 / tier : 1)));
  for (let i = 0; i < count; i++) {
    const p = take(); if (!p) return;
    const ang = (o.dir != null ? o.dir : -Math.PI / 2) + (R() - 0.5) * (o.spread != null ? o.spread : TAU);
    const sp = (o.speed || 200) * (0.5 + R() * 0.8);
    p.on = true; p.kind = kind; p.x = x + (R() - 0.5) * (o.jitter || 0); p.y = y + (R() - 0.5) * (o.jitter || 0);
    p.vx = Math.cos(ang) * sp + (o.vx || 0); p.vy = Math.sin(ang) * sp + (o.vy || 0);
    p.g = o.g != null ? o.g : 600; p.t = 0; p.life = (o.life || 0.7) * (0.7 + R() * 0.6);
    p.size = (o.size || 10) * (0.6 + R() * 0.8); p.color = Array.isArray(o.color) ? o.color[Math.floor(R() * o.color.length)] : (o.color || '#fff');
    p.rot = R() * TAU; p.vr = (R() - 0.5) * (o.spin || 10); p.shape = Math.floor(R() * 4); p.drag = o.drag != null ? o.drag : 1.5;
  }
}

/** Advance every live particle. */
export function update(dt) {
  for (const p of P) {
    if (!p.on) continue;
    p.t += dt; if (p.t >= p.life) { p.on = false; continue; }
    const k = Math.exp(-p.drag * dt);
    p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.kind === 'confetti') { p.vx += Math.sin(p.t * 9 + p.rot) * 40 * dt; }
  }
}

let soft = null;
function softDisc() {
  if (soft) return soft;
  soft = document.createElement('canvas'); soft.width = soft.height = 64;
  const g = soft.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return soft;
}

function star(g, r) {
  g.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, rr = i % 2 ? r * 0.28 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.fill();
}
function heart(g, r) {
  g.beginPath(); g.moveTo(0, r * 0.35);
  g.bezierCurveTo(-r * 1.2, -r * 0.5, -r * 0.45, -r * 1.2, 0, -r * 0.45);
  g.bezierCurveTo(r * 0.45, -r * 1.2, r * 1.2, -r * 0.5, 0, r * 0.35); g.fill();
}

/** Draw every live particle (world coordinates, current transform). glowMax caps additive light. */
export function draw(g, glowMax = 0.35) {
  const sd = softDisc();
  for (const p of P) {
    if (!p.on) continue;
    const k = p.t / p.life, fade = 1 - k;
    g.save(); g.translate(p.x, p.y);
    switch (p.kind) {
      case 'chunk': {
        g.rotate(p.rot); g.globalAlpha = Math.min(1, fade * 2); g.fillStyle = p.color;
        const s = p.size; g.beginPath(); g.moveTo(-s, -s * 0.4); g.lineTo(-s * 0.2, -s * 0.8); g.lineTo(s * 0.9, -s * 0.3);
        g.lineTo(s * 0.6, s * 0.6); g.lineTo(-s * 0.5, s * 0.7); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,230,190,0.35)'; g.beginPath(); g.arc(-s * 0.2, -s * 0.3, s * 0.25, 0, TAU); g.fill();
        break;
      }
      case 'puff': { const s = p.size * (1 + k * 2.2); g.globalAlpha = 0.45 * fade; g.drawImage(tintDisc(p.color), -s, -s, s * 2, s * 2); break; }
      case 'spark': {
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(glowMax * 2.4, 1) * Math.sin(Math.PI * Math.min(1, k * 1.2));
        g.rotate(p.rot); g.fillStyle = p.color; star(g, p.size * (0.6 + 0.6 * Math.sin(Math.PI * k)));
        g.globalAlpha *= 0.6; g.drawImage(sd, -p.size * 1.2, -p.size * 1.2, p.size * 2.4, p.size * 2.4); break;
      }
      case 'drop': {
        g.rotate(Math.atan2(p.vy, p.vx)); g.globalAlpha = 0.85 * fade; g.fillStyle = p.color;
        const l = Math.min(26, 6 + Math.hypot(p.vx, p.vy) * 0.03);
        g.beginPath(); g.ellipse(0, 0, l, p.size * 0.45, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(-l * 0.2, -p.size * 0.15, l * 0.4, p.size * 0.12, 0, 0, TAU); g.fill(); break;
      }
      case 'ring': { g.globalAlpha = 0.8 * fade; g.strokeStyle = p.color; g.lineWidth = Math.max(1, p.size * 0.35 * fade); g.beginPath(); g.arc(0, 0, p.size * (0.3 + k * 3), 0, TAU); g.stroke(); break; }
      case 'confetti': { g.rotate(p.rot); g.scale(1, Math.cos(p.t * 8 + p.rot)); g.globalAlpha = Math.min(1, fade * 3); g.fillStyle = p.color; g.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6); break; }
      case 'heart': { g.globalAlpha = Math.min(1, fade * 2); g.fillStyle = p.color; const s = p.size * (0.6 + Math.min(1, k * 4) * 0.4); heart(g, s); break; }
      case 'bubble': {
        const s = p.size * (0.8 + k * 0.4); g.globalAlpha = Math.min(1, fade * 2.5) * 0.85;
        g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, s, 0, TAU); g.stroke();
        const gr = g.createLinearGradient(-s, -s, s, s); gr.addColorStop(0, 'rgba(180,220,255,0.35)'); gr.addColorStop(0.5, 'rgba(255,200,240,0.25)'); gr.addColorStop(1, 'rgba(200,255,220,0.3)');
        g.fillStyle = gr; g.fill(); g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(-s * 0.35, -s * 0.35, s * 0.22, 0, TAU); g.fill(); break;
      }
      case 'fluff': { g.rotate(p.rot); g.globalAlpha = 0.7 * fade; g.fillStyle = p.color; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.beginPath(); g.arc(Math.cos(a) * p.size * 0.5, Math.sin(a) * p.size * 0.5, p.size * 0.45, 0, TAU); g.fill(); } break; }
    }
    g.restore();
  }
}

const tinted = {};
function tintDisc(color) {
  if (tinted[color]) return tinted[color];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.drawImage(softDisc(), 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, 64, 64);
  return (tinted[color] = c);
}

export const liveCount = () => P.reduce((n, p) => n + (p.on ? 1 : 0), 0);
export function clear() { for (const p of P) p.on = false; }
