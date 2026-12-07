// PROTOTYPE - NOT FOR PRODUCTION
// Locally baked procedural textures (no downloads): cobble + bump, grime, carnival stripe, wood + bump, rust steel,
// star tile, marquee glow, water drop, sunset sky, and a PMREM sunset environment map. Called after THREE is ready.

/** Tileable value noise on an integer lattice of `period` cells (wraps cleanly at the texture edge). */
function makeNoise(seed) {
  const P = new Uint8Array(512); let s = seed >>> 0;
  for (let i = 0; i < 256; i++) { s = (s * 1664525 + 1013904223) >>> 0; P[i] = s >>> 24; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const h = (x, y) => P[(P[x & 255] + y) & 511] / 255;
  return (x, y, period) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const x0 = ((xi % period) + period) % period, y0 = ((yi % period) + period) % period, x1 = (x0 + 1) % period, y1 = (y0 + 1) % period;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h(x0, y0), b = h(x1, y0), c = h(x0, y1), d = h(x1, y1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
function fbm(n, x, y, base, oct) { let s = 0, a = 0.5, f = base, t = 0; for (let o = 0; o < oct; o++) { s += a * n(x * f, y * f, f); t += a; a *= 0.5; f *= 2; } return s / t; }

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, srgb, repeat) {
  const T = THREE, t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping; if (repeat) t.repeat.set(repeat, repeat);
  t.anisotropy = 4; t.needsUpdate = true; return t;
}

/** Fish-scale layout: offset rows of round scales, each row tucked under the one above; returns [scaleId, edge 0..1 (0 = grout)]. Tiles seamlessly for even rows. */
function scaleCell(u, v, rows) {
  const cols = rows, x = u * cols, y = v * rows, R = 0.64; let best = null;
  for (let k = Math.floor(y) - 2; k <= Math.floor(y); k++) { // each row tucks under the row above it
    const off = (((k % 2) + 2) % 2) * 0.5, cx = Math.round(x - off) + off, d = Math.hypot(x - cx, (y - k) * 0.5);
    if (d < R && y >= k) { const col = ((Math.round(x - off) % cols) + cols) % cols, row = ((k % rows) + rows) % rows; best = [((row * 37 + col * 101) % 97) / 97, (R - d) / R]; break; }
  }
  return best || [0, 0];
}

/**
 * The per-pixel tiles (plaza + bump, grime, stripe, wood + bump, rust, star tile) as RGBA bytes, rows bottom-up like a
 * canvas texture after its flip. Self-contained (only makeNoise, fbm, scaleCell), so it also runs inside a worker.
 */
function computeTexels(S) {
  const out = {};
  // canvas row y (top-down) lands on data row S-1-y, as a flipped CanvasTexture would upload it
  const P = (fn) => { const d = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = ((S - 1 - y) * S + x) * 4, p = fn(x / S, y / S, x, y); d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255; } return d; };
  const G = (a) => { const d = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = ((S - 1 - y) * S + x) * 4; d[o] = d[o + 1] = d[o + 2] = a[y * S + x]; d[o + 3] = 255; } return d; };
  const nA = makeNoise(7), nB = makeNoise(31), nC = makeNoise(99);
  // 1. plaza: the park's signature fish-scale tiles (scallops echo the canopies and bunting): cream and sunset
  //    apricot-terracotta scales with a rare teal accent, warm plum grout; bump domes each scale
  const bump = [];
  const SC = [[236, 214, 182], [236, 214, 182], [238, 186, 128], [222, 142, 104], [230, 200, 160], [92, 170, 160]];
  out.cobble = P((u, v) => {
    const [id, e] = scaleCell(u, v, 6); const g = fbm(nA, u, v, 16, 2);
    const mort = e < 0.07;
    const n = Math.floor(id * 97), pick = n % 11 === 10 ? SC[5] : SC[n % 5], rim = 0.82 + 0.18 * Math.min(1, e * 3);
    const base = mort ? [168, 118, 100] : pick.map((c) => c * rim);
    const k = 0.9 + g * 0.18; const r = Math.min(255, base[0] * k), gg = Math.min(255, base[1] * k), b = Math.min(255, base[2] * k);
    bump.push(mort ? 40 : 110 + Math.min(1, e * 2.2) * 130 * (0.8 + g * 0.2));
    return [r, gg, b];
  });
  out.cobbleBump = G(bump);
  // 2. grime: soot, moss and rain streaks with high-frequency noise (drives the organic peel edge)
  out.grime = P((u, v) => {
    const g = fbm(nB, u, v, 6, 4), m = fbm(nC, u, v, 3, 3), streak = 0.5 + 0.5 * Math.sin(u * 80 + fbm(nA, u, v, 8, 2) * 9);
    const moss = Math.max(0, m - 0.52) * 3;
    const l = 36 + g * 62 + streak * 5; // blotchy soot and moss, faint drips: reads as grime on stone, not as planks
    return [l * (0.9 - moss * 0.35) + 6, l * (0.92 + moss * 0.3) + 8, l * (0.72 - moss * 0.2)];
  });
  // 3. carnival stripe awning canvas: coral/cream with a fine weave
  out.stripe = P((u, v, x, y) => {
    const band = Math.floor(u * 8) % 2, w = ((x ^ y) & 1) * 10 + fbm(nA, u, v, 32, 1) * 14;
    return band ? [250 - w, 236 - w, 214 - w] : [238 - w, 76 - w * 0.5, 82 - w * 0.5];
  });
  // 4. honey-oak planks with bolt heads + bump
  const wb = [];
  // boardwalk planks: calm warm oak, each of the 6 boards a small tone step from its neighbours, soft low-frequency
  // grain (no moire at a distance), thin dark gaps and paired nail heads
  const TONE = [[212, 156, 98], [204, 148, 92], [218, 162, 102], [200, 144, 88], [210, 154, 96], [206, 150, 94]];
  out.wood = P((u, v) => {
    const plank = Math.floor(v * 6), pv = v * 6 - plank, seam = pv < 0.045 || pv > 0.955;
    const grain = fbm(nB, u * 0.25 + plank * 0.37, pv * 0.2, 16, 3), ring = 0.5 + 0.5 * Math.sin((u * 4 + grain * 1.2 + plank * 1.7) * Math.PI * 2);
    const bu = (u * 2 + plank * 0.37) % 1, bolt = Math.abs(bu - 0.06) < 0.011 && (Math.abs(pv - 0.3) < 0.05 || Math.abs(pv - 0.7) < 0.05);
    const edge = Math.min(pv, 1 - pv), bevel = edge < 0.1 ? 0.88 + edge * 1.2 : 1;
    const k = (0.9 + ring * 0.05 + grain * 0.07) * bevel;
    wb.push(seam ? 40 : bolt ? 210 : 150 + ring * 14 + grain * 16);
    if (seam) return [58, 36, 24];
    if (bolt) return [128, 118, 104];
    const c = TONE[plank];
    return [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
  });
  out.woodBump = G(wb);
  // 5. weathered rust steel (the "before" layer of every paintable ride part)
  out.rust = P((u, v) => {
    const g = fbm(nC, u, v, 8, 4), pit = fbm(nA, u, v, 32, 2);
    const rust = Math.max(0, g - 0.38) * 2.2;
    return [95 + rust * 90 + pit * 20, 80 + rust * 30 + pit * 14, 72 - rust * 20 + pit * 10];
  });
  // 6. carousel star-tile mosaic with a golden sunburst
  out.starTile = P((u, v) => {
    const dx = u - 0.5, dy = v - 0.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const ray = Math.abs(Math.sin(a * 8)) > 0.86 && r < 0.48 && r > 0.08;
    const tile = ((Math.floor(u * 16) + Math.floor(v * 16)) % 2) * 18;
    if (r < 0.08) return [255, 196, 70];
    if (ray) return [250, 190, 60];
    if (Math.abs(r - 0.48) < 0.012) return [210, 140, 40];
    return [232 - tile, 214 - tile, 186 - tile];
  });
  return out;
}
const TEXELS = { cobble: true, cobbleBump: false, grime: true, stripe: true, wood: true, woodBump: false, rust: true, starTile: true };

/** Starts computeTexels(S) in a worker (not on the main thread, which builds the park meanwhile); resolves its result,
 *  or null when workers are unavailable. */
function texelsInWorker(S, hold) {
  try {
    const src = [makeNoise, fbm, scaleCell, computeTexels].map(String).join('\n') +
      '\nonmessage = (e) => { const r = computeTexels(e.data); postMessage(r, Object.values(r).map((a) => a.buffer)); };';
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), w = new Worker(url);
    return new Promise((ok) => {
      const done = (r) => { ok(r); w.terminate(); URL.revokeObjectURL(url); };
      if (hold) hold.kill = () => done(null); // cancel(): stop the bake and free the worker at once
      w.onmessage = (e) => done(e.data); w.onerror = (e) => { e.preventDefault && e.preventDefault(); done(null); }; w.postMessage(S);
    });
  } catch (e) { return Promise.resolve(null); }
}

/** size: tile resolution (256; low-tier phones bake 128, a quarter of the per-pixel noise work at boot).
 *  The per-pixel tiles bake in a worker: the textures exist at once (neutral grey) and fill in when it answers;
 *  `out.ready` resolves then. Without workers they bake here, synchronously. */
export function bakeTextures(renderer, size = 256) {
  const t0 = performance.now(), T = THREE, out = {};
  const S = size;
  let disposed = false;
  const fill = (r) => { if (disposed || !r) return; for (const k in TEXELS) { const t = out[k]; t.image.data.set(r[k]); t.needsUpdate = true; } };
  for (const [k, srgb] of Object.entries(TEXELS)) {
    const t = new T.DataTexture(new Uint8Array(S * S * 4).fill(150), S, S, T.RGBAFormat);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.anisotropy = 4; t.needsUpdate = true; out[k] = t;
  }
  const hold = {}, w = typeof Worker !== 'undefined' && typeof Blob !== 'undefined' ? texelsInWorker(S, hold) : Promise.resolve(null);
  out.ready = w.then((r) => { if (disposed) return; fill(r || computeTexels(S)); out.texelMs = Math.round(performance.now() - t0); });
  /** Stops a bake still running (game destroyed mid-boot): the worker ends, nothing writes into freed textures. */
  out.cancel = () => { disposed = true; if (hold.kill) hold.kill(); };
  out.dispose = () => { out.cancel(); for (const k in out) if (out[k] && out[k].isTexture) out[k].dispose(); };
  // 7. soft radial marquee glow / 8. water droplet (alpha in luminance, used with additive or alpha maps)
  const radial = (sz, f) => { const c = canvas(sz, sz), g = c.getContext('2d'), gr = g.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2); f(gr); g.fillStyle = gr; g.fillRect(0, 0, sz, sz); return c; };
  out.glow = tex(radial(64, (g) => { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,240,200,0.75)'); g.addColorStop(1, 'rgba(255,200,120,0)'); }), true);
  out.drop = tex(radial(64, (g) => { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(230,245,255,0.8)'); g.addColorStop(1, 'rgba(200,230,255,0)'); }), true);
  out.glow.wrapS = out.glow.wrapT = out.drop.wrapS = out.drop.wrapT = T.ClampToEdgeWrapping;
  // 9. sunset sky panorama strip (also the PMREM source)
  const sky = canvas(256, 128), sg = sky.getContext('2d');
  const grd = sg.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, '#2e7ec9'); grd.addColorStop(0.42, '#7fb2e0'); grd.addColorStop(0.62, '#ffc98a'); grd.addColorStop(0.7, '#ffb36b'); grd.addColorStop(1, '#6b4a3a');
  sg.fillStyle = grd; sg.fillRect(0, 0, 256, 128);
  sg.fillStyle = 'rgba(255,236,200,0.9)'; sg.beginPath(); sg.arc(64, 84, 9, 0, Math.PI * 2); sg.fill();
  out.skyCanvas = sky;
  const skyT = new T.CanvasTexture(sky); skyT.colorSpace = T.SRGBColorSpace; skyT.mapping = T.EquirectangularReflectionMapping;
  out.skyTex = skyT;
  // 10. PMREM environment map for brass, chrome, glossy cars and wet stone
  if (size < 256) out.env = null; // low tier: no PMREM pass at boot (Lambert shading, the sky colour lights it)
  else try {
    const pm = new T.PMREMGenerator(renderer);
    out.env = pm.fromEquirectangular(skyT).texture; pm.dispose();
  } catch (e) { out.env = null; }
  out.bakeMs = Math.round(performance.now() - t0);
  return out;
}

/** A CanvasTexture with text, for signs and gauges. */
export function textCanvas(w, h, draw) { const c = canvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { canvas: c, tex: t }; }
