// Pure simulation: position-based particle fluid, pins, pot rules, win and lose.
// No allocation happens in step(): all arrays are made once in createWorld().
// The whole simulation lives in ONE function without outside names, so its text can also run inside a Worker
// (src/simthread.js makes the Worker from simFactory.toString()). Do not use imports or outer constants in it.
export function simFactory() {
  const WORLD_W = 720, WORLD_H = 1280, R = 10, WALL_T = 8;
  const CELL = 2 * R, GW = Math.ceil(WORLD_W / CELL) + 2, GH = Math.ceil((WORLD_H + 200) / CELL) + 2;
  const SUB = 2, MAX_SPEED = 900;

  function createWorld(level, cfg = {}) {
    let n = 0; for (const f of level.fluids) n += f.at.length / 2;
    const w = {
      n, x: new Float32Array(n), y: new Float32Array(n), px: new Float32Array(n), py: new Float32Array(n),
      vx: new Float32Array(n), vy: new Float32Array(n), type: new Uint8Array(n), alive: new Uint8Array(n), deliv: new Uint8Array(n),
      head: new Int16Array(GW * GH), next: new Int16Array(n), snowSleeping: new Uint8Array(n), snowMoved: new Uint8Array(n), snowLandings: 0, snowMelted: 0,
      walls: level.walls, pins: level.pins.map(p => ({ a: p.a, b: p.b, ring: p.ring, state: 'in', t: 0 })),
      pots: level.pots, sponge: level.sponge ? { ...level.sponge, absorbed: 0 } : null,
      ice: level.ice ? { ...level.ice, absorbed: 0, melted: false } : null, got: new Int16Array(level.pots.length), need: level.pots.reduce((a, p) => a + p.need, 0), delivered: 0, status: 'playing', reason: '', endT: 0, idleT: 0, time: 0,
      gravity: cfg.gravity ?? 1800, puffs: new Float32Array(64), puffN: 0, moved: 0,
    };
    let i = 0;
    for (const f of level.fluids) for (let k = 0; k < f.at.length; k += 2, i++) {
      w.x[i] = w.px[i] = f.at[k] + ((i * 7) % 5 - 2) * 0.6; w.y[i] = w.py[i] = f.at[k + 1]; w.type[i] = f.type; w.alive[i] = 1;
    }
    return w;
  }

  function pullPin(w, i) {
    const p = w.pins[i];
    if (!p || p.state !== 'in' || w.status !== 'playing') return false;
    p.state = 'out'; p.t = 0; w.idleT = 0; return true;
  }

  function puff(w, x, y) {
    if (w.puffN >= 16) return;
    const k = w.puffN++ * 4; w.puffs[k] = x; w.puffs[k + 1] = y; w.puffs[k + 2] = 0; w.puffs[k + 3] = 1;
  }
  function meltSnow(w, x, y, radius) {
    const r2 = radius * radius, cx = x / CELL | 0, cy = y / CELL | 0, reach = Math.ceil(radius / CELL) + 2; let count = 0;
    // Use the current spatial hash instead of scanning every particle for every hot collision.
    for (let gy = Math.max(0, cy - reach); gy <= Math.min(GH - 1, cy + reach); gy++) for (let gx = Math.max(0, cx - reach); gx <= Math.min(GW - 1, cx + reach); gx++) {
      for (let i = w.head[gy * GW + gx]; i >= 0; i = w.next[i]) if (w.alive[i] && w.type[i] === 3) {
        const dx = w.x[i] - x, dy = w.y[i] - y;
        if (dx * dx + dy * dy <= r2) { w.type[i] = 0; w.vx[i] *= 0.15; w.vy[i] = Math.max(40, w.vy[i]); w.snowSleeping[i] = 0; count++; w.snowMelted++; }
      }
    }
    if (count) puff(w, x, y);
    return count;
  }

  function pushOut(w, i, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    let t = ((w.x[i] - ax) * dx + (w.y[i] - ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = w.x[i] - (ax + dx * t), cy = w.y[i] - (ay + dy * t), d2 = cx * cx + cy * cy, min = R + WALL_T;
    if (d2 >= min * min) return;
    const d = Math.sqrt(d2) || 0.001, k = (min - d) / d;
    w.x[i] += cx * k; w.y[i] += cy * k;
  }

  function substep(w, dt) {
    const { n, x, y, px, py, vx, vy, type, alive, head, next } = w;
    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      const slow = type[i] !== 0; // lava and mud are thick; snow settles gently
      vy[i] += w.gravity * (type[i] === 3 ? 0.18 : slow ? 0.6 : 1) * dt;
      const sp = Math.hypot(vx[i], vy[i]); if (sp > MAX_SPEED) { vx[i] *= MAX_SPEED / sp; vy[i] *= MAX_SPEED / sp; }
      px[i] = x[i]; py[i] = y[i]; x[i] += vx[i] * dt; y[i] += vy[i] * dt;
    }
    head.fill(-1);
    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      if (y[i] > WORLD_H + 150 || x[i] < -40 || x[i] > WORLD_W + 40) { alive[i] = 0; continue; }
      const c = ((y[i] / CELL | 0) + 1) * GW + (x[i] / CELL | 0) + 1;
      if (c < 0 || c >= head.length) { alive[i] = 0; continue; }
      next[i] = head[c]; head[c] = i;
    }
    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      const cx = (x[i] / CELL | 0) + 1, cy = (y[i] / CELL | 0) + 1;
      for (let oy = -1; oy <= 1 && alive[i]; oy++) for (let ox = -1; ox <= 1 && alive[i]; ox++) {
        for (let j = head[(cy + oy) * GW + cx + ox]; j >= 0; j = next[j]) {
          if (j <= i || !alive[j]) continue;
          const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy;
          if (d2 >= CELL * CELL) continue;
          const snowLava = type[i] === 1 && type[j] === 3 ? i : type[j] === 1 && type[i] === 3 ? j : -1;
          if (snowLava >= 0) { // hot lava touches snow: it is spent as the nearby snow melts into water
            const other = snowLava === i ? j : i, hx = (x[i] + x[j]) / 2, hy = (y[i] + y[j]) / 2;
            alive[snowLava] = 0; meltSnow(w, x[other], y[other], 26); if (!w.puffN || w.puffs[(w.puffN - 1) * 4] !== hx) puff(w, hx, hy); break;
          }
          if (type[i] + type[j] === 1) { // water meets lava: both turn to steam; nearby snow thaws
            alive[i] = alive[j] = 0;
            const hx = (x[i] + x[j]) / 2, hy = (y[i] + y[j]) / 2; puff(w, hx, hy); meltSnow(w, hx, hy, 34);
            break;
          }
          const d = Math.sqrt(d2) || 0.001, k = (CELL - d) / d * 0.5;
          x[i] -= dx * k; y[i] -= dy * k; x[j] += dx * k; y[j] += dy * k;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      if (!alive[i]) continue;
      for (let s = 0; s < w.walls.length; s++) { const q = w.walls[s]; pushOut(w, i, q[0], q[1], q[2], q[3]); }
      for (let s = 0; s < w.pins.length; s++) { const p = w.pins[s]; if (p.state === 'in') pushOut(w, i, p.a[0], p.a[1], p.b[0], p.b[1]); }
      const ice = w.ice;
      if (ice && !ice.melted) { const x0 = ice.x - ice.w / 2, x1 = ice.x + ice.w / 2, y0 = ice.y - ice.h / 2, y1 = ice.y + ice.h / 2; pushOut(w, i, x0, y0, x1, y0); pushOut(w, i, x1, y0, x1, y1); pushOut(w, i, x1, y1, x0, y1); pushOut(w, i, x0, y1, x0, y0); }
      const damp = type[i] === 3 ? 0.93 : type[i] !== 0 ? 0.985 : 0.997;
      vx[i] = (x[i] - px[i]) / dt * damp; vy[i] = (y[i] - py[i]) / dt * damp;
      if (type[i] === 3) {
        const speed2 = vx[i] * vx[i] + vy[i] * vy[i];
        if (speed2 > 28 * 28) { w.snowMoved[i] = 1; w.snowSleeping[i] = 0; }
        else if (w.snowMoved[i] && !w.snowSleeping[i] && speed2 < 12 * 12) { w.snowSleeping[i] = 1; w.snowLandings++; }
      }
    }
  }

  function step(w, dt) {
    w.time += dt;
    for (const p of w.pins) if (p.state === 'out') p.t += dt;
    for (let s = 0; s < SUB; s++) substep(w, dt / SUB);
    // The soft sponge catches mud before it reaches the pot; water and lava flow through unchanged.
    const sp = w.sponge;
    if (sp && sp.absorbed < sp.capacity) for (let i = 0; i < w.n && sp.absorbed < sp.capacity; i++) {
      if (w.alive[i] && w.type[i] === 2 && Math.abs(w.x[i] - sp.x) < sp.w / 2 && Math.abs(w.y[i] - sp.y) < sp.h / 2) { w.alive[i] = 0; sp.absorbed++; }
    }
    const ice = w.ice;
    if (ice && !ice.melted) for (let i = 0; i < w.n && !ice.melted; i++) {
      if (w.alive[i] && w.type[i] === 1 && Math.abs(w.x[i] - ice.x) <= ice.w / 2 + R * 2 && Math.abs(w.y[i] - ice.y) <= ice.h / 2 + R * 2) {
        w.alive[i] = 0; ice.absorbed++; if (ice.absorbed >= ice.meltRequired) ice.melted = true;
      }
    }
    if (w.status !== 'playing') { w.endT += dt; return; }
    let free = 0, moving = 0, lavaIn = false, mudIn = 0;
    for (let i = 0; i < w.n; i++) {
      if (!w.alive[i]) continue;
      let at = -1;
      for (let k = 0; k < w.pots.length; k++) { const p = w.pots[k]; if (w.x[i] > p.x0 && w.x[i] < p.x1 && w.y[i] > p.y0 && w.y[i] < p.y1) { at = k; break; } }
      if (w.type[i] === 1) { if (at >= 0) lavaIn = true; }
      else if (w.type[i] === 2) { if (at >= 0) mudIn++; }
      else if (w.type[i] === 3) { if (!w.deliv[i]) free++; /* potential water; only melting credits the pot */ }
      else if (at >= 0 && !w.deliv[i]) { w.deliv[i] = 1; w.delivered++; w.got[at]++; }
      else if (!w.deliv[i]) free++;
      if (w.vx[i] * w.vx[i] + w.vy[i] * w.vy[i] > 60 * 60) moving++;
    }
    w.moved = moving;
    let missing = 0, done = true;
    for (let k = 0; k < w.pots.length; k++) { const m = w.pots[k].need - w.got[k]; if (m > 0) { missing += m; done = false; } }
    if (lavaIn) { w.status = 'lost'; w.reason = 'lava'; w.endT = 0; return; }
    if (mudIn >= 4) { w.status = 'lost'; w.reason = 'mud'; w.endT = 0; return; }
    if (done) { w.status = 'won'; w.endT = 0; return; }
    if (free < missing) { w.status = 'lost'; w.reason = 'dry'; w.endT = 0; return; }
    const allOut = w.pins.every(p => p.state === 'out');
    w.idleT = allOut && moving < 3 ? w.idleT + dt : 0;
    if (w.idleT > 2.5) { w.status = 'lost'; w.reason = 'stuck'; w.endT = 0; }
  }
  return { R, WALL_T, createWorld, pullPin, step };
}

const SIM = simFactory();
export const R = SIM.R, WALL_T = SIM.WALL_T, createWorld = SIM.createWorld, pullPin = SIM.pullPin, step = SIM.step;
