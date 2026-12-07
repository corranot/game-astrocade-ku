// Effects: one fixed pool of small particles (no allocation while the game runs) and the screen shake.
// kinds: 0 spark, 1 droplet, 2 leaf confetti, 3 smoke, 4 bubble
const N = 256, F = 8, P = new Float32Array(N * F); // x, y, vx, vy, life, max, kind, seed
let cursor = 0, trauma = 0;
const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const COLORS = [['#ffe08a', '#f6c12c', '#ffffff'], ['#8fd0f6', '#4aa8e8', '#d8f0ff'], ['#4dbb52', '#f6c12c', '#e2622b', '#8fd66a'], ['#8a8078', '#b0a8a0', '#6a625c'], ['#ffffff']].map(l => l.map(hex));

export function spawn(kind, x, y, count, speed, spread = 6.2832, dir = 0, life = 0.6) {
  for (let i = 0; i < count; i++) {
    const k = cursor * F; cursor = (cursor + 1) % N;
    const a = dir + (Math.random() - 0.5) * spread, v = speed * (0.4 + Math.random() * 0.6);
    P[k] = x + (Math.random() - 0.5) * 16; P[k + 1] = y + (Math.random() - 0.5) * 10; P[k + 2] = Math.cos(a) * v; P[k + 3] = Math.sin(a) * v;
    P[k + 4] = P[k + 5] = life * (0.6 + Math.random() * 0.4); P[k + 6] = kind; P[k + 7] = Math.random() * 100 | 0;
  }
}
export function shake(amount) { trauma = Math.min(1, trauma + amount); }
export function shakeOffset(out) { const s = trauma * trauma * 16; out[0] = (Math.random() - 0.5) * s; out[1] = (Math.random() - 0.5) * s; }
export function clear() { P.fill(0); trauma = 0; }

export function update(dt) {
  trauma = Math.max(0, trauma - dt * 2.2);
  for (let k = 0; k < N * F; k += F) {
    if (P[k + 4] <= 0) continue;
    P[k + 4] -= dt; const kind = P[k + 6];
    if (kind === 3) { P[k + 3] -= 60 * dt; P[k + 2] *= 0.98; }           // smoke rises
    else if (kind === 4) { P[k + 3] = -70; P[k + 2] = Math.sin(P[k + 4] * 9 + P[k + 7]) * 24; } // a bubble wobbles up
    else P[k + 3] += (kind === 2 ? 520 : 1500) * dt;                      // the others fall
    P[k] += P[k + 2] * dt; P[k + 1] += P[k + 3] * dt;
  }
}

// R is the scene module: dot(x, y, r, colour, alpha, add) and box(x, y, w, h, rot, colour, alpha).
export function draw(R) {
  for (let k = 0; k < N * F; k += F) {
    if (P[k + 4] <= 0) continue;
    const kind = P[k + 6], a = P[k + 4] / P[k + 5], seed = P[k + 7], cols = COLORS[kind], c = cols[seed % cols.length], x = P[k], y = P[k + 1], al = Math.min(1, a * 2);
    if (kind === 2) R.box(x, y, 20, 11, seed + (1 - a) * 9, c, al);
    else if (kind === 3) R.dot(x, y, 14 + (1 - a) * 34, c, a * 0.55, false);
    else if (kind === 4) R.dot(x, y, 4 + seed % 5, c, a * 0.75, false);
    else if (kind === 0) { R.dot(x, y, 12 + a * 12, c, al * 0.5, true); R.dot(x, y, 3 + a * 4, [1, 1, 1], al, true); } // a spark: a glow and a hot core
    else R.dot(x, y, 6 + a * 4, c, al, false);
  }
}
