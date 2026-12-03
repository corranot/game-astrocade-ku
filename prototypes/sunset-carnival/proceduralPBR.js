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

/** Fills a canvas per pixel from fn(u, v) -> [r, g, b]. */
function paint(size, fn) {
  const c = canvas(size, size), g = c.getContext('2d'), im = g.createImageData(size, size), d = im.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = (y * size + x) * 4, p = fn(x / size, y / size, x, y);
    d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}

/** Cobble layout: offset rows of rounded stones; returns [stoneId, edge 0..1 (1 = mortar)]. */
function cobbleCell(u, v, rows) {
  const ry = v * rows, row = Math.floor(ry), fy = ry - row;
  const cols = rows * 0.8, rx = u * cols + (row % 2) * 0.5, col = Math.floor(rx), fx = rx - col;
  const ex = Math.min(fx, 1 - fx) * 2, ey = Math.min(fy, 1 - fy) * 2;
  const e = Math.min(ex * 1.3, ey);
  return [((row * 37 + ((col % cols) + cols) % cols * 101) % 97) / 97, e];
}

export function bakeTextures(renderer) {
  const t0 = performance.now(), T = THREE, out = {};
  const nA = makeNoise(7), nB = makeNoise(31), nC = makeNoise(99);
  const S = 256;
  // 1. plaza cobble: cream-terracotta stones, warm mortar, grit; bump from the stone dome
  const cob = []; const bump = [];
  const cobC = paint(S, (u, v) => {
    const [id, e] = cobbleCell(u, v, 8); const g = fbm(nA, u, v, 16, 2);
    const mort = e < 0.16;
    const base = mort ? [150, 122, 98] : [232 - id * 34, 206 - id * 30, 168 - id * 30];
    const k = 0.86 + g * 0.24; const r = Math.min(255, base[0] * k), gg = Math.min(255, base[1] * k), b = Math.min(255, base[2] * k);
    bump.push(mort ? 40 : 120 + Math.min(1, e * 2) * 120 * (0.8 + g * 0.2));
    return [r, gg, b];
  });
  out.cobble = tex(cobC, true);
  const bc = canvas(S, S), bg = bc.getContext('2d'), bi = bg.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { bi.data[i * 4] = bi.data[i * 4 + 1] = bi.data[i * 4 + 2] = bump[i]; bi.data[i * 4 + 3] = 255; }
  bg.putImageData(bi, 0, 0); out.cobbleBump = tex(bc, false);
  cob.length = 0;
  // 2. grime: soot, moss and rain streaks with high-frequency noise (drives the organic peel edge)
  out.grime = tex(paint(S, (u, v) => {
    const g = fbm(nB, u, v, 6, 4), m = fbm(nC, u, v, 3, 3), streak = 0.5 + 0.5 * Math.sin(u * 80 + fbm(nA, u, v, 8, 2) * 9);
    const moss = Math.max(0, m - 0.52) * 3;
    const l = 40 + g * 70 + streak * 14;
    return [l * (0.95 - moss * 0.3) + 8, l * (0.92 + moss * 0.25) + 6, l * (0.8 - moss * 0.2)];
  }), true);
  // 3. carnival stripe awning canvas: coral/cream with a fine weave
  out.stripe = tex(paint(S, (u, v, x, y) => {
    const band = Math.floor(u * 8) % 2, w = ((x ^ y) & 1) * 10 + fbm(nA, u, v, 32, 1) * 14;
    return band ? [250 - w, 236 - w, 214 - w] : [238 - w, 76 - w * 0.5, 82 - w * 0.5];
  }), true);
  // 4. honey-oak planks with bolt heads + bump
  const wb = [];
  // boardwalk planks: each of the 6 boards has its own tone, one is old carnival paint (teal / coral, worn through
  // to the oak), low-frequency grain (no moire at a distance), dark gaps and paired nail heads
  const TONE = [[214, 160, 100], [196, 140, 86], [226, 176, 112], [188, 128, 78], [208, 152, 94], [200, 146, 90]];
  const PAINTED = { 1: [70, 170, 160], 4: [222, 104, 92] };
  out.wood = tex(paint(S, (u, v) => {
    const plank = Math.floor(v * 6), pv = v * 6 - plank, seam = pv < 0.045 || pv > 0.955;
    const grain = fbm(nB, u * 0.25 + plank * 0.37, pv * 0.2, 16, 3), ring = 0.5 + 0.5 * Math.sin((u * 10 + grain * 1.6 + plank * 1.7) * Math.PI * 2);
    const bu = (u * 2 + plank * 0.37) % 1, bolt = Math.abs(bu - 0.06) < 0.011 && (Math.abs(pv - 0.3) < 0.05 || Math.abs(pv - 0.7) < 0.05);
    const edge = Math.min(pv, 1 - pv), bevel = edge < 0.1 ? 0.88 + edge * 1.2 : 1;
    const k = (0.84 + ring * 0.1 + grain * 0.12) * bevel;
    wb.push(seam ? 30 : bolt ? 230 : 140 + ring * 30 + grain * 30);
    if (seam) return [58, 36, 24];
    if (bolt) return [128, 118, 104];
    let c = TONE[plank];
    const pc = PAINTED[plank];
    if (pc) { const wear = fbm(nC, u, pv * 0.3 + plank, 8, 3); if (wear < 0.6) { const m = Math.min(1, (0.6 - wear) * 8); c = c.map((x, i) => x * (1 - m) + pc[i] * m); } }
    return [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
  }), true);
  const wc = canvas(S, S), wg = wc.getContext('2d'), wi = wg.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { wi.data[i * 4] = wi.data[i * 4 + 1] = wi.data[i * 4 + 2] = wb[i]; wi.data[i * 4 + 3] = 255; }
  wg.putImageData(wi, 0, 0); out.woodBump = tex(wc, false);
  // 5. weathered rust steel (the "before" layer of every paintable ride part)
  out.rust = tex(paint(S, (u, v) => {
    const g = fbm(nC, u, v, 8, 4), pit = fbm(nA, u, v, 32, 2);
    const rust = Math.max(0, g - 0.38) * 2.2;
    return [95 + rust * 90 + pit * 20, 80 + rust * 30 + pit * 14, 72 - rust * 20 + pit * 10];
  }), true);
  // 6. carousel star-tile mosaic with a golden sunburst
  out.starTile = tex(paint(S, (u, v) => {
    const dx = u - 0.5, dy = v - 0.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const ray = Math.abs(Math.sin(a * 8)) > 0.86 && r < 0.48 && r > 0.08;
    const tile = ((Math.floor(u * 16) + Math.floor(v * 16)) % 2) * 18;
    if (r < 0.08) return [255, 196, 70];
    if (ray) return [250, 190, 60];
    if (Math.abs(r - 0.48) < 0.012) return [210, 140, 40];
    return [232 - tile, 214 - tile, 186 - tile];
  }), true);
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
  try {
    const pm = new T.PMREMGenerator(renderer);
    out.env = pm.fromEquirectangular(skyT).texture; pm.dispose();
  } catch (e) { out.env = null; }
  out.bakeMs = Math.round(performance.now() - t0);
  return out;
}

/** A CanvasTexture with text, for signs and gauges. */
export function textCanvas(w, h, draw) { const c = canvas(w, h); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { canvas: c, tex: t }; }
