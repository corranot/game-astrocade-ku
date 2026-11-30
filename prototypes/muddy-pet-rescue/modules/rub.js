// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Coverage grids for rubbed layers (mud, film, foam): a coarse grid of cells over a pet's picture.
 * A cell is "live" when the layer covers it at the start; a brush stamp clears the live cells whose
 * centre falls inside it. Progress = cleared / live. Pure logic, no canvas, so it is unit-tested; the
 * picture of the layer is erased separately with the same stamps.
 */
export class Coverage {
  /** cols x rows cells over a w x h picture. */
  constructor(w, h, cols = 32, rows = 32) {
    this.w = w; this.h = h; this.cols = cols; this.rows = rows;
    this.live = new Uint8Array(cols * rows);
    this.cleared = new Uint8Array(cols * rows);
    this.total = 0; this.count = 0;
  }
  /** Mark live cells from an alpha sampler a(x, y) -> 0..1 (sampled at each cell centre and corners). */
  fill(alphaAt, min = 0.25) {
    this.total = 0; this.count = 0; this.cleared.fill(0);
    const cw = this.w / this.cols, ch = this.h / this.rows;
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const x = (c + 0.5) * cw, y = (r + 0.5) * ch;
      const a = (alphaAt(x, y) * 2 + alphaAt(x - cw * 0.3, y - ch * 0.3) + alphaAt(x + cw * 0.3, y + ch * 0.3)) / 4;
      const on = a >= min ? 1 : 0;
      this.live[r * this.cols + c] = on; this.total += on;
    }
    return this.total;
  }
  /** Clear live cells inside a circle (picture px). Returns how many were newly cleared. */
  stamp(x, y, rad) {
    const cw = this.w / this.cols, ch = this.h / this.rows;
    const c0 = Math.max(0, Math.floor((x - rad) / cw)), c1 = Math.min(this.cols - 1, Math.floor((x + rad) / cw));
    const r0 = Math.max(0, Math.floor((y - rad) / ch)), r1 = Math.min(this.rows - 1, Math.floor((y + rad) / ch));
    let n = 0;
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const i = r * this.cols + c;
      if (!this.live[i] || this.cleared[i]) continue;
      const dx = (c + 0.5) * cw - x, dy = (r + 0.5) * ch - y;
      if (dx * dx + dy * dy <= rad * rad) { this.cleared[i] = 1; n++; }
    }
    this.count += n;
    return n;
  }
  /** Fraction cleared, 0..1 (1 when the layer was empty). */
  pct() { return this.total ? this.count / this.total : 1; }
  /** Centre (picture px) of the largest remaining patch, approximated by the live uncleared cell nearest the mean of all remaining ones. */
  remainingCentre() {
    const cw = this.w / this.cols, ch = this.h / this.rows;
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < this.live.length; i++) if (this.live[i] && !this.cleared[i]) { sx += i % this.cols; sy += Math.floor(i / this.cols); n++; }
    if (!n) return null;
    const mx = sx / n, my = sy / n; let best = -1, bd = 1e9;
    for (let i = 0; i < this.live.length; i++) if (this.live[i] && !this.cleared[i]) {
      const d = (i % this.cols - mx) ** 2 + (Math.floor(i / this.cols) - my) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return [(best % this.cols + 0.5) * cw, (Math.floor(best / this.cols) + 0.5) * ch];
  }
}
