// PROTOTYPE - NOT FOR PRODUCTION
// roundBox() re-places a cached extrude template instead of extruding each box (boot speed). This checks it against
// three's own ExtrudeGeometry: positions and normals must match; UVs must match except on 45-degree chamfer quads,
// where three picks x or y by a float tie (|dy| == |dx|), which is noise either way.
// Usage: THREE_MODULE=/path/to/three.module.min.js node tests/roundbox-exact.mjs
// (default: a local copy of three r187; npm pack three@0.187.0 gives one)
import fs from 'node:fs';
const P3 = process.env.THREE_MODULE || '/tmp/three-r187/three.module.min.js';
if (!fs.existsSync(P3)) { console.log('SKIP: no three module at ' + P3 + ' (set THREE_MODULE)'); process.exit(0); }
const THREE = await import(P3);
globalThis.THREE = THREE;
const m = await import(new URL('../staticMerge.js', import.meta.url));
let bad = 0, ties = 0, pmax = 0, nmax = 0;
for (const lite of [true, false]) { m.GEO.lite = lite;
  for (const [w, h, d, r, seg] of [[0.16, 0.1, 1.15, 0.03, 1], [2, 0.3, 5, 0.08, 1], [1, 1, 1, 0.06, 2], [0.5, 3, 0.2, 0.05, 2], [7.3, 0.4, 1.1, 0.1, 1], [0.3, 0.3, 0.3, 0.06, 2]]) {
    const a = m.roundBox(w, h, d, r, seg);
    const s = new THREE.Shape(), x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r, sg = lite ? 1 : seg;
    s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y); s.lineTo(x + W + r, y + H);
    s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r); s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H);
    s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.6, bevelSegments: sg, curveSegments: lite ? 1 : 3 }); g.translate(0, 0, -(d - 2 * r) / 2);
    const P = g.attributes.position.array, A = a.attributes.position.array; for (let i = 0; i < P.length; i++) pmax = Math.max(pmax, Math.abs(P[i] - A[i]));
    const N = g.attributes.normal.array, AN = a.attributes.normal.array; for (let i = 0; i < N.length; i++) nmax = Math.max(nmax, Math.abs(N[i] - AN[i]));
    const U = g.attributes.uv.array, AU = a.attributes.uv.array, caps = g.groups[0].count, n = P.length / 3;
    for (let i = 0; i < caps * 2; i++) if (Math.abs(U[i] - AU[i]) > 1e-4) bad++;
    for (let q = caps; q < n; q += 6) { let mis = false; for (let i = q * 2; i < (q + 6) * 2; i++) if (Math.abs(U[i] - AU[i]) > 1e-4) mis = true;
      if (mis) { const dy = Math.abs(P[q*3+1] - P[q*3+4]), dx = Math.abs(P[q*3] - P[q*3+3]); if (Math.abs(dy - dx) < 1e-5) ties++; else bad++; } }
  } }
const ok = pmax < 1e-5 && nmax < 1e-4 && bad === 0;
console.log((ok ? 'PASS' : 'FAIL') + ' roundBox vs ExtrudeGeometry', JSON.stringify({ pmax, nmax, bad, ties }));
process.exit(ok ? 0 : 1);
