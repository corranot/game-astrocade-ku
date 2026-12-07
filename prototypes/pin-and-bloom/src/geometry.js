// Pure geometry helpers. All coordinates are in the 720x1280 game space.
export const WORLD_W = 720, WORLD_H = 1280;

// A tank: two side walls and two slanted floor parts that leave an opening in the floor.
export function tank(xl, xr, yt, yb, ox, ow = 80, drop = 70) {
  const y = yb + drop;
  return {
    walls: [[xl, yt, xl, yb], [xr, yt, xr, yb], [xl, yb, ox - ow / 2, y], [xr, yb, ox + ow / 2, y]],
    open: { x: ox, y, w: ow },
  };
}

// A horizontal pin across an opening. side = 1 puts the ring on the right, -1 on the left.
export function pinH(open, side) {
  const a = [open.x - open.w / 2 - 12, open.y], b = [open.x + open.w / 2 + 12, open.y];
  return side > 0 ? { a, b, ring: [b[0] + 80, open.y] } : { a: b, b: a, ring: [a[0] - 80, open.y] };
}

// A grid of start positions for the particles of one fluid.
export function fill(x0, y0, x1, y1, gap = 20) {
  const out = [];
  for (let y = y1; y >= y0; y -= gap) for (let x = x0; x <= x1; x += gap) out.push(x, y);
  return out;
}

// The cavity: every 4 px cell that a fluid can reach. `leak` is true when the shape is not closed.
export const MASK_CELL = 4, MASK_W = WORLD_W / MASK_CELL, MASK_H = WORLD_H / MASK_CELL;
// wallT is the thickness the picture uses. The test uses the same value, so a gap that shows also fails the test.
export function cavityMask(level, wallT = 5) { const g = cavitySteps(level, wallT); let r; do r = g.next(); while (!r.done); return r.value; }
// The same work in small parts: the game does one part in a frame, so no frame waits for the full mask.
export function* cavitySteps(level, wallT = 5, part = 900) {
  const blocked = new Uint8Array(MASK_W * MASK_H), mask = new Uint8Array(MASK_W * MASK_H); let work = 0;
  for (const q of level.walls) {
    const x0 = Math.max(0, Math.floor((Math.min(q[0], q[2]) - wallT) / MASK_CELL)), x1 = Math.min(MASK_W - 1, Math.ceil((Math.max(q[0], q[2]) + wallT) / MASK_CELL));
    const y0 = Math.max(0, Math.floor((Math.min(q[1], q[3]) - wallT) / MASK_CELL)), y1 = Math.min(MASK_H - 1, Math.ceil((Math.max(q[1], q[3]) + wallT) / MASK_CELL));
    const dx = q[2] - q[0], dy = q[3] - q[1], l2 = dx * dx + dy * dy || 1, w2 = wallT * wallT;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const px = x * MASK_CELL + 2, py = y * MASK_CELL + 2; let t = ((px - q[0]) * dx + (py - q[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = px - q[0] - dx * t, ey = py - q[1] - dy * t; if (ex * ex + ey * ey <= w2) blocked[y * MASK_W + x] = 1;
      }
      work += x1 - x0 + 1; if (work >= part) { work = 0; yield; }
    }
  }
  const stack = new Int32Array(MASK_W * MASK_H); let top = 0, leak = false;
  const add = c => { if (!blocked[c] && !mask[c]) { mask[c] = 1; stack[top++] = c; } };
  const seed = (x, y) => add((y / MASK_CELL | 0) * MASK_W + (x / MASK_CELL | 0));
  for (const f of level.fluids) for (let k = 0; k < f.at.length; k += 2) seed(f.at[k], f.at[k + 1]);
  for (const pot of level.pots) seed((pot.x0 + pot.x1) / 2, (pot.y0 + pot.y1) / 2);
  yield;
  while (top) {
    const c = stack[--top], x = c % MASK_W, y = c / MASK_W | 0;
    if (x === 0 || y === 0 || x === MASK_W - 1 || y === MASK_H - 1) { leak = true; continue; }
    add(c - 1); add(c + 1); add(c - MASK_W); add(c + MASK_W);
    if (++work >= part) { work = 0; yield; }
  }
  return { mask, leak };
}
