// PROTOTYPE - NOT FOR PRODUCTION
// Pure grime/paint grid: one byte per cell (0 = dirty, 255 = clean) plus a wetness byte that decays.
// A grid covers a rectangle of the ground (x0..x0+sx, z0..z0+sz) at `cpm` cells per metre, or any UV space
// (sx = sz = 1) when used for paint. An optional `inside(u, v)` mask (u, v in 0..1) drops cells that are not part
// of the surface (a round carousel stage), so the clean fraction counts only real cells.

export class DirtGrid {
  /**
   * @param {{w:number,h:number,x0?:number,z0?:number,sx?:number,sz?:number,inside?:(u:number,v:number)=>boolean}} o
   */
  constructor(o) {
    this.w = Math.max(1, o.w | 0); this.h = Math.max(1, o.h | 0);
    this.x0 = o.x0 || 0; this.z0 = o.z0 || 0; this.sx = o.sx || 1; this.sz = o.sz || 1;
    this.cells = new Uint8Array(this.w * this.h);
    this.wet = new Uint8Array(this.w * this.h);
    this.valid = new Uint8Array(this.w * this.h).fill(1);
    this.total = this.w * this.h;
    if (o.inside) {
      this.total = 0;
      for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) {
        const ok = o.inside((i + 0.5) / this.w, (j + 0.5) / this.h) ? 1 : 0;
        this.valid[j * this.w + i] = ok;
        if (ok) this.total++; else this.cells[j * this.w + i] = 255; // outside cells read as clean (never drawn dirty)
      }
    }
    this.cleanSum = 0; // sum of cell values over valid cells (fraction = cleanSum / (255 * total))
    this.dirty = true; // texture needs upload
    this.wetActive = 0;
  }

  /** Clean fraction 0..1 over valid cells. */
  fraction() { return this.total ? this.cleanSum / (255 * this.total) : 1; }

  /** World (or UV) point to fractional cell coordinates. */
  toCell(x, z) { return [((x - this.x0) / this.sx) * this.w, ((z - this.z0) / this.sz) * this.h]; }

  /**
   * Cleans a soft disk around (x, z) with radius r (same units as sx). `amount` 0..1 per call at the centre.
   * Returns the cleaned value removed (0..255 * cells) so audio can react only while grime really comes off.
   */
  sprayDisk(x, z, r, amount) {
    const [cx, cy] = this.toCell(x, z);
    const rx = (r / this.sx) * this.w, ry = (r / this.sz) * this.h;
    const i0 = Math.max(0, Math.floor(cx - rx)), i1 = Math.min(this.w - 1, Math.ceil(cx + rx));
    const j0 = Math.max(0, Math.floor(cy - ry)), j1 = Math.min(this.h - 1, Math.ceil(cy + ry));
    let removed = 0;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const dx = (i + 0.5 - cx) / rx, dy = (j + 0.5 - cy) / ry, d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        const k = j * this.w + i;
        if (!this.valid[k]) continue;
        const falloff = 1 - d2 * 0.55; // soft edge, still strong at the rim so the peel is crisp
        const add = Math.round(255 * Math.min(1, amount * falloff));
        const old = this.cells[k];
        if (old < 255 && add > 0) {
          const nv = Math.min(255, old + add);
          this.cells[k] = nv; this.cleanSum += nv - old; removed += nv - old;
        }
        this.wet[k] = 255;
      }
    }
    if (removed || i1 >= i0) { this.dirty = true; this.wetActive = 1; }
    return removed;
  }

  /** Continuous spray between two points: stamps disks at most r/2 apart so a fast sweep leaves no gaps. */
  sprayLine(x0, z0, x1, z1, r, amount) {
    const d = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.ceil(d / Math.max(1e-6, r * 0.5)));
    let removed = 0;
    for (let s = 0; s <= n; s++) {
      const t = n ? s / n : 0;
      removed += this.sprayDisk(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, r, amount); // a sweep cleans as fast as a still jet: one pass should peel the grime
    }
    return removed;
  }

  /** Paint spread: each dirty cell next to a clean one gains `rate` (0..1). Returns cells changed. */
  spread(rate) {
    const { w, h, cells, valid } = this; const add = Math.round(255 * rate); let n = 0;
    const src = cells.slice();
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i; if (!valid[k] || src[k] === 255) continue;
      const nb = Math.max(i > 0 ? src[k - 1] : 0, i < w - 1 ? src[k + 1] : 0, j > 0 ? src[k - w] : 0, j < h - 1 ? src[k + w] : 0);
      if (nb > 200) { const nv = Math.min(255, src[k] + add); this.cleanSum += nv - cells[k]; cells[k] = nv; n++; }
    }
    if (n) this.dirty = true;
    return n;
  }

  /** Wetness decay; `k` = fraction lost this step (dt / 1.8 s). Returns whether any cell is still wet. */
  dry(k) {
    if (!this.wetActive) return false;
    const sub = Math.max(1, Math.round(255 * k)); let any = 0;
    const wet = this.wet;
    for (let i = 0; i < wet.length; i++) { const v = wet[i]; if (v) { const nv = v > sub ? v - sub : 0; wet[i] = nv; if (nv) any = 1; } }
    this.wetActive = any; this.dirty = true;
    return !!any;
  }

  /** Cleans every valid cell (the 85% auto-finish shockwave). */
  finishAll() {
    for (let k = 0; k < this.cells.length; k++) if (this.valid[k]) this.cells[k] = 255;
    this.cleanSum = 255 * this.total; this.dirty = true;
  }

  /** Centre of the largest dirty cluster (see dirtiestPoint). */
  dirtiestPoint(block) { return dirtiestPoint(this, block); }

  /** Copy of the state for saving (run-length is not needed: grids are reset per park stage). */
  isClean() { return this.cleanSum >= 255 * this.total; }
}

/** Combined clean fraction over several grids weighted by their cell counts. */
export function combinedFraction(grids) {
  let s = 0, t = 0;
  for (const g of grids) { s += g.cleanSum; t += 255 * g.total; }
  return t ? s / t : 1;
}

/** Generic UV brush for paint grids (ellipse ru x rv in 0..1 UV units, at least half a cell). */
export function sprayUV(grid, u, v, ru, rv, amount) {
  u = ((u % 1) + 1) % 1; v = Math.max(0, Math.min(0.999, v));
  const cx = u * grid.w, cy = v * grid.h, rx = Math.max(0.6, ru * grid.w), ry = Math.max(0.6, rv * grid.h);
  for (let j = Math.max(0, Math.floor(cy - ry)); j <= Math.min(grid.h - 1, Math.ceil(cy + ry)); j++) {
    for (let ii = Math.floor(cx - rx); ii <= Math.ceil(cx + rx); ii++) {
      const i = ((ii % grid.w) + grid.w) % grid.w, dx = (ii + 0.5 - cx) / rx, dy = (j + 0.5 - cy) / ry, d2 = dx * dx + dy * dy;
      if (d2 > 1) continue; const k = j * grid.w + i; if (!grid.valid[k]) continue;
      const old = grid.cells[k], nv = Math.min(255, old + Math.round(255 * amount * (1 - d2 * 0.5)));
      if (nv !== old) { grid.cells[k] = nv; grid.cleanSum += nv - old; grid.dirty = true; } grid.wet[k] = 255; grid.wetActive = 1;
    }
  }
}

/**
 * Centre of the largest dirty cluster on a grid: a coarse scan sums the grime in blocks of `block` cells, then picks
 * the block whose 3x3 neighbourhood holds the most grime. Returns world (or UV) {x, z, dirt} or null when clean.
 */
export function dirtiestPoint(grid, block = 4) {
  const { w, h, cells, valid } = grid, bw = Math.ceil(w / block), bh = Math.ceil(h / block), sum = new Float32Array(bw * bh);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; if (valid[k]) sum[((j / block) | 0) * bw + ((i / block) | 0)] += 255 - cells[k]; }
  let best = 0, bi = -1, bj = -1;
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
    if (sum[j * bw + i] <= 0) continue;
    let s = 0; for (let y = Math.max(0, j - 1); y <= Math.min(bh - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(bw - 1, i + 1); x++) s += sum[y * bw + x];
    if (s > best) { best = s; bi = i; bj = j; }
  }
  if (bi < 0) return null;
  const cx = Math.min(w, (bi + 0.5) * block), cy = Math.min(h, (bj + 0.5) * block);
  return { x: grid.x0 + (cx / w) * grid.sx, z: grid.z0 + (cy / h) * grid.sz, dirt: best / 255 };
}
