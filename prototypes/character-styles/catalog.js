// Character style catalog: one procedural style per tile, same sunset scene, 3 colour variants each.
import { buildChibi, animateChibi } from '../chibi-base/chibi.js';
const T = THREE;
const q = new URLSearchParams(location.search);
const IDX = +(q.get('s') || 0);

// ---------- palettes (3 variants, varied skin tones)
const PAL = [
  { main: '#ff6b6b', acc: '#ffd166', skin: '#ffd9bf', hair: '#5a3424', dark: '#3d4f78', shoe: '#7a4a32' },
  { main: '#2ec4b6', acc: '#ff9f1c', skin: '#e3ad84', hair: '#1f1a17', dark: '#33415c', shoe: '#ffffff' },
  { main: '#9b7bff', acc: '#7bdff2', skin: '#8d5a3b', hair: '#2a1a10', dark: '#5a3e2b', shoe: '#ff7ac6' },
];

// ---------- helpers
const std = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
const phys = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.4, ...o });
function put(parent, geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const m = new T.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.scale.set(...(Array.isArray(s) ? s : [s, s, s]));
  m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const sph = (r, w = 32, h = 24, ...a) => new T.SphereGeometry(r, w, h, ...a);
const cap = (r, l, rs = 20) => new T.CapsuleGeometry(r, l, 8, rs);
const cyl = (a, b, h, s = 24) => new T.CylinderGeometry(a, b, h, s);
// limb hanging from a pivot: rotate z (outward) and x (forward)
function limb(parent, pivot, geo, mat, len, rz, rx = 0) {
  const g = new T.Group(); g.position.set(...pivot); g.rotation.set(rx, 0, rz); parent.add(g);
  put(g, geo, mat, [0, -len / 2, 0]); return g;
}
function roundBox(w, h, d, r, seg = 4) { // simple rounded box via box + normalised corner pull
  const g = new T.BoxGeometry(w, h, d, seg * 3, seg * 3, seg * 3), p = g.attributes.position, v = new T.Vector3();
  const hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = new T.Vector3(Math.max(-hw, Math.min(hw, v.x)), Math.max(-hh, Math.min(hh, v.y)), Math.max(-hd, Math.min(hd, v.z)));
    const n = v.clone().sub(c); if (n.lengthSq() > 0) n.setLength(r); v.copy(c).add(n); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
function noise3(x, y, z) { return Math.sin(x * 7.1 + y * 3.3) * 0.5 + Math.sin(y * 9.7 + z * 5.1) * 0.3 + Math.sin(z * 11.3 + x * 6.7) * 0.2; }
function lumpy(geo, amp, f = 1) {
  const p = geo.attributes.position, v = new T.Vector3(), n = new T.Vector3();
  geo.computeVertexNormals(); const nn = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); n.fromBufferAttribute(nn, i); const k = noise3(v.x * f, v.y * f, v.z * f) * amp; v.addScaledVector(n, k); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); return geo;
}
function canvasTex(w, h, draw, nearest = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (nearest) { t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; } t.anisotropy = 4; return t;
}
// cartoon eye: white, iris, pupil, highlight; placed on a head sphere of radius r, at angle ax (side), ay (up)
function eye(parent, r, ax, ay, size, iris, o = {}) {
  const g = new T.Group(); g.rotation.set(-ay, ax, 0); parent.add(g);
  const w = put(g, sph(size, 24, 16), std('#ffffff', { roughness: 0.2 }), [0, 0, r - size * 0.45], [0, 0, 0], [1, o.tall || 1.15, 0.6]);
  put(g, sph(size * 0.62, 20, 14), std(iris, { roughness: 0.25 }), [0, -size * 0.05, r - size * 0.45 + size * 0.42], [0, 0, 0], [1, o.tall || 1.15, 0.35]);
  put(g, sph(size * 0.34, 16, 12), std('#0c0a12', { roughness: 0.15 }), [0, -size * 0.05, r - size * 0.45 + size * 0.55], [0, 0, 0], [1, o.tall || 1.15, 0.3]);
  put(g, sph(size * 0.16, 12, 8), new T.MeshBasicMaterial({ color: '#ffffff' }), [size * 0.22, size * 0.28, r - size * 0.45 + size * 0.62], [0, 0, 0], [1, 1, 0.4]);
  return g;
}
function dotEye(parent, r, ax, ay, size, col = '#16121c', glint = true) {
  const g = new T.Group(); g.rotation.set(-ay, ax, 0); parent.add(g);
  put(g, sph(size, 16, 12), std(col, { roughness: 0.2 }), [0, 0, r - size * 0.3], [0, 0, 0], [1, 1.25, 0.5]);
  if (glint) put(g, sph(size * 0.32, 10, 8), new T.MeshBasicMaterial({ color: '#fff' }), [size * 0.3, size * 0.4, r + size * 0.08], [0, 0, 0], [1, 1, 0.4]);
  return g;
}
function smile(parent, r, ay, w, th, col = '#4a1e1e', arc = Math.PI * 0.75) {
  const g = new T.Group(); g.rotation.x = ay; parent.add(g);
  put(g, new T.TorusGeometry(w, th, 8, 24, arc), std(col), [0, 0, r - th * 0.2], [0, 0, Math.PI + (Math.PI - arc) / 2]);
  return g;
}
function blush(parent, r, ax, ay, s, col = '#ff8f9a') {
  const g = new T.Group(); g.rotation.set(-ay, ax, 0); parent.add(g);
  put(g, new T.CircleGeometry(s, 20), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false }), [0, 0, r + 0.003], [0, 0, 0], [1.3, 0.8, 1]);
}
// toon
const gradMap = (() => { const d = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]); const t = new T.DataTexture(d, 3, 1); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (c) => new T.MeshToonMaterial({ color: c, gradientMap: gradMap });
const outlineMat = (w, c = '#1e1428') => new T.ShaderMaterial({
  side: T.BackSide, uniforms: { c: { value: new T.Color(c) } },
  vertexShader: `void main(){ vec3 p = position + normal * ${w.toFixed(4)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.); }`,
  fragmentShader: `uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.); }`,
});
function addOutlines(root, w) {
  const list = []; root.traverse((o) => { if (o.isMesh && !o.userData.noOutline && o.geometry.attributes.normal) list.push(o); });
  for (const m of list) { const s = (m.scale.x + m.scale.y + m.scale.z) / 3; const o = new T.Mesh(m.geometry, outlineMat(w / s)); o.userData.noOutline = true; m.add(o); }
}

// ---------- the 18 styles
const STYLES = [];
const S = (o) => STYLES.push(o);

// 1 chibi
S({ en: 'Chibi / Super-Deformed', id: 'Kepala besar, badan mini. Imut, gaya Jepang.', diff: ['ok', 'Mudah'], note: 'Sudah ada base kita (31 tulang). Ringan setelah di-instance.',
  build(p, i) {
    const c = buildChibi({ skin: p.skin, hair: { style: ['bob', 'short', 'pigtails'][i], color: p.hair }, top: { color: p.main, sleeve: 0.45 }, bottom: { color: p.dark, length: 0.42 }, shoes: p.shoe, mouth: ['smile', 'open', 'cat'][i] });
    for (let k = 0; k < 40; k++) animateChibi(c, 1.2 + k * 0.016, 0.016, { wave: i === 1 ? 1 : 0 });
    c.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    c.group.userData.h = 1.8; return c.group;
  } });

// 2 bean
S({ en: 'Jelly Bean / Party Bean', id: 'Badan kacang jeli bulat, kaki-tangan pendek.', diff: ['ok', 'Mudah'], note: '1 mesh + mata. Sangat murah, terbaca jelas dari jauh.',
  build(p, i) {
    const g = new T.Group(), body = phys(p.main, { clearcoat: 1, clearcoatRoughness: 0.15, roughness: 0.3 });
    put(g, cap(0.42, 0.62, 32), body, [0, 0.82, 0]);
    const face = new T.Group(); face.position.set(0, 1.12, 0); g.add(face);
    put(face, sph(0.3, 32, 20), std('#fff3e6', { roughness: 0.35 }), [0, 0.0, 0.27], [0, 0, 0], [1.0, 0.6, 0.55]); // visor face patch
    dotEye(face, 0.44, -0.2, 0.03, 0.05); dotEye(face, 0.44, 0.2, 0.03, 0.05);
    smile(face, 0.43, 0.14, 0.05, 0.012);
    for (const s of [-1, 1]) { limb(g, [s * 0.4, 0.9, 0], cap(0.075, 0.18), body, 0.3, s * (i === 1 && s > 0 ? 2.4 : 0.35)); put(g, cap(0.1, 0.06), body, [s * 0.17, 0.12, 0.02]); }
    if (i === 0) put(g, new T.ConeGeometry(0.16, 0.24, 5), std(p.acc, { metalness: 0.4, roughness: 0.3 }), [0, 1.53, 0]);
    if (i === 1) put(g, new T.TorusGeometry(0.43, 0.04, 10, 40), std(p.acc), [0, 0.7, 0], [Math.PI / 2, 0, 0]);
    if (i === 2) { put(g, sph(0.06), std(p.acc), [0.14, 1.52, 0]); put(g, cyl(0.012, 0.012, 0.18), std('#333'), [0.1, 1.42, 0], [0, 0, 0.35]); }
    g.userData.h = 1.45; return g;
  } });

// 3 vinyl toy
S({ en: 'Designer Toy / Vinyl Figure', id: 'Seperti figur mainan vinyl, kepala kotak bulat, mengkilap.', diff: ['ok', 'Mudah'], note: 'Bentuk sederhana + material glossy. Murah, kesan "koleksi".',
  build(p, i) {
    const g = new T.Group(), gl = (c) => phys(c, { clearcoat: 1, clearcoatRoughness: 0.1, roughness: 0.35 });
    const headM = gl(i === 2 ? '#f6efe6' : p.skin === '#8d5a3b' ? '#f6efe6' : p.skin);
    const head = new T.Group(); head.position.set(0, 1.18, 0); g.add(head);
    put(head, roundBox(0.9, 0.76, 0.72, 0.24, 3), headM);
    for (const s of [-1, 1]) {
      if (i === 0) put(head, sph(0.15, 20, 14), gl(p.main), [s * 0.34, 0.38, 0], [0, 0, 0], [1, 1, 0.7]);
      if (i === 1) put(head, new T.ConeGeometry(0.15, 0.25, 4), gl(p.main), [s * 0.3, 0.45, 0], [0, Math.PI / 4, s * -0.2]);
      if (i === 2) put(head, cap(0.08, 0.35), gl(p.main), [s * 0.2, 0.55, 0], [0, 0, s * -0.15]);
      put(head, sph(0.06, 16, 12), std('#14101a', { roughness: 0.15 }), [s * 0.17, 0.0, 0.36], [0, 0, 0], [0.85, 1.3, 0.4]);
    }
    put(head, sph(0.035, 12, 8), gl('#2a1a1a'), [0, -0.1, 0.37]);
    put(g, roundBox(0.5, 0.48, 0.38, 0.14, 3), gl(p.main), [0, 0.6, 0]);
    put(g, roundBox(0.32, 0.1, 0.39, 0.04, 2), gl(p.acc), [0, 0.6, 0.0]);
    for (const s of [-1, 1]) { limb(g, [s * 0.28, 0.76, 0], cap(0.07, 0.22), gl(p.main), 0.34, s * (i === 1 && s > 0 ? 2.3 : 0.25)); put(g, roundBox(0.17, 0.32, 0.2, 0.07, 2), gl(p.dark), [s * 0.12, 0.2, 0]); put(g, roundBox(0.2, 0.09, 0.28, 0.04, 2), gl(p.shoe), [s * 0.12, 0.045, 0.04]); }
    g.userData.h = 1.6; return g;
  } });

// 4 low poly
S({ en: 'Low-Poly Faceted', id: 'Bentuk bersudut sedikit poligon, warna rata.', diff: ['ok', 'Mudah'], note: 'Paling ringan (ratusan segitiga). Kesan "indie", kurang imut.',
  build(p, i) {
    const g = new T.Group(), f = (c) => std(c, { flatShading: true, roughness: 0.8 });
    put(g, new T.IcosahedronGeometry(0.22, 1), f(p.skin), [0, 1.42, 0], [0, 0, 0], [1, 1.1, 1]);
    put(g, new T.DodecahedronGeometry(0.21, 0), f(p.hair), [0, 1.53, -0.04], [0.3, 0.2, 0], [1.05, 0.75, 1.05]);
    for (const s of [-1, 1]) put(g, new T.BoxGeometry(0.04, 0.05, 0.02), f('#1a1420'), [s * 0.08, 1.43, 0.21]);
    put(g, cyl(0.24, 0.18, 0.5, 6), f(p.main), [0, 1.0, 0]);
    put(g, cyl(0.19, 0.2, 0.18, 6), f(p.dark), [0, 0.7, 0]);
    for (const s of [-1, 1]) {
      limb(g, [s * 0.27, 1.2, 0], cyl(0.065, 0.05, 0.5, 5), f(p.main), 0.5, s * (i === 1 && s > 0 ? 2.5 : 0.18));
      put(g, cyl(0.08, 0.06, 0.62, 5), f(p.dark), [s * 0.1, 0.33, 0]);
      put(g, new T.BoxGeometry(0.13, 0.08, 0.22), f(p.shoe), [s * 0.1, 0.04, 0.04]);
    }
    g.userData.h = 1.7; return g;
  } });

// 5 voxel
S({ en: 'Voxel / Blocky', id: 'Tersusun dari kotak-kotak, wajah piksel.', diff: ['ok', 'Mudah'], note: 'Sangat murah. Hindari kata "craft/mine" di judul (aturan backend).',
  build(p, i) {
    const g = new T.Group(), m = (c) => std(c, { roughness: 0.85 });
    const faceT = canvasTex(8, 8, (x) => {
      x.fillStyle = p.skin; x.fillRect(0, 0, 8, 8); x.fillStyle = p.hair; x.fillRect(0, 0, 8, 2); x.fillRect(0, 2, 1, 1); x.fillRect(7, 2, 1, 1);
      x.fillStyle = '#fff'; x.fillRect(1, 4, 2, 1); x.fillRect(5, 4, 2, 1); x.fillStyle = '#2a2050'; x.fillRect(2, 4, 1, 1); x.fillRect(5, 4, 1, 1);
      x.fillStyle = '#8a4a3a'; x.fillRect(3, 6, 2, 1); x.fillStyle = 'rgba(255,120,120,.5)'; x.fillRect(1, 5, 1, 1); x.fillRect(6, 5, 1, 1);
    }, true);
    const sk = m(p.skin), hairM = m(p.hair);
    put(g, new T.BoxGeometry(0.5, 0.5, 0.5), [sk, sk, hairM, sk, new T.MeshStandardMaterial({ map: faceT, roughness: 0.85 }), hairM], [0, 1.4, 0]);
    put(g, new T.BoxGeometry(0.54, 0.14, 0.54), hairM, [0, 1.62, -0.02]);
    put(g, new T.BoxGeometry(0.5, 0.62, 0.26), m(p.main), [0, 0.84, 0]);
    put(g, new T.BoxGeometry(0.51, 0.08, 0.27), m(p.acc), [0, 0.6, 0]);
    for (const s of [-1, 1]) { const a = limb(g, [s * 0.375, 1.12, 0], new T.BoxGeometry(0.24, 0.62, 0.24), m(p.main), 0.62, s * (i === 1 && s > 0 ? 2.6 : 0.05)); put(g, new T.BoxGeometry(0.245, 0.62, 0.245), m(p.dark), [s * 0.125, 0.31, 0]); put(a, new T.BoxGeometry(0.245, 0.16, 0.245), sk, [0, -0.54, 0]); }
    g.userData.h = 1.8; return g;
  } });

// 6 capsule mascot with floating limbs
S({ en: 'Floating-Limb Mascot', id: 'Maskot kapsul, tangan & kaki melayang tanpa lengan.', diff: ['ok', 'Mudah'], note: 'Tanpa sendi = animasi gampang & lucu. Sedikit mesh.',
  build(p, i) {
    const g = new T.Group(), b = phys(p.main, { roughness: 0.4, clearcoat: 0.6 });
    const head = new T.Group(); head.position.set(0, 1.22, 0); g.add(head);
    put(head, sph(0.36, 40, 28), std(p.skin, { roughness: 0.5 }));
    eye(head, 0.36, -0.15, 0.06, 0.075, '#3a6ea5', { tall: 1.4 }); eye(head, 0.36, 0.15, 0.06, 0.075, '#3a6ea5', { tall: 1.4 });
    smile(head, 0.36, 0.28, 0.07, 0.014); blush(head, 0.36, -0.42, -0.1, 0.05); blush(head, 0.36, 0.42, -0.1, 0.05);
    put(head, sph(0.37, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), std(p.hair, { roughness: 0.6 }), [0, 0.02, -0.03], [-0.35, 0, 0]);
    if (i === 0) put(head, cap(0.05, 0.16), std(p.hair), [0, 0.42, 0], [0, 0, 0.5]);
    put(g, cap(0.24, 0.3, 28), b, [0, 0.66, 0], [0, 0, 0], [1, 1, 0.85]);
    put(g, sph(0.1), std(p.acc), [0, 0.7, 0.21], [0, 0, 0], [1, 1, 0.4]);
    const gl = std('#ffffff', { roughness: 0.3 });
    put(g, sph(0.1), gl, [-0.42, 0.62, 0.05]); put(g, sph(0.1), gl, i === 1 ? [0.5, 1.15, 0.05] : [0.42, 0.62, 0.05]);
    for (const s of [-1, 1]) put(g, sph(0.13, 24, 16), std(p.shoe === '#ffffff' ? '#ffb000' : p.shoe, { roughness: 0.4 }), [s * 0.16, 0.1, 0.06], [0, 0, 0], [0.9, 0.6, 1.4]);
    g.userData.h = 1.6; return g;
  } });

// 7 claymation
S({ en: 'Claymation / Plasticine', id: 'Seperti boneka tanah liat, permukaan sedikit penyok.', diff: ['mid', 'Sedang'], note: 'Bentuk benjol dibuat sekali di kode. Hangat, artsy, khas.',
  build(p, i) {
    const g = new T.Group(), cm = (c) => std(c, { roughness: 0.92 });
    const desat = (h) => { const c = new T.Color(h); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s * 0.75, hsl.l); return c; };
    const head = new T.Group(); head.position.set(0, 1.18, 0); g.add(head);
    put(head, lumpy(sph(0.33, 48, 32), 0.012, 3), cm(p.skin), [0, 0, 0], [0, 0, 0], [1.05, 0.95, 1]);
    for (const s of [-1, 1]) { const e = new T.Group(); e.position.set(s * 0.11, 0.06, 0.29); head.add(e); put(e, sph(0.075), cm('#fbf7ee'), [0, 0, 0], [0, 0, 0], [1, 1.1, 0.8]); put(e, sph(0.03), cm('#111'), [s * -0.01, -0.005, 0.055]); }
    put(head, lumpy(sph(0.055), 0.006, 6), cm(p.skin), [0, -0.04, 0.33]);
    put(head, new T.TorusGeometry(0.1, 0.022, 10, 24, Math.PI), cm('#5a2a28'), [0, -0.12, 0.29], [0, 0, Math.PI]);
    put(head, lumpy(sph(0.34, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.42), 0.02, 5), cm(desat(p.hair)), [0, 0.03, -0.02], [-0.3, 0, 0]);
    put(g, lumpy(sph(0.27, 40, 28), 0.014, 4), cm(desat(p.main)), [0, 0.68, 0], [0, 0, 0], [1, 1.15, 0.85]);
    for (const s of [-1, 1]) { const a = limb(g, [s * 0.25, 0.85, 0], lumpy(cap(0.065, 0.26), 0.008, 8), cm(desat(p.main)), 0.36, s * (i === 1 && s > 0 ? 2.3 : 0.35)); put(a, lumpy(sph(0.08), 0.006, 9), cm(p.skin), [0, -0.38, 0]); put(g, lumpy(cap(0.08, 0.16), 0.008, 8), cm(desat(p.dark)), [s * 0.11, 0.25, 0]); put(g, lumpy(sph(0.11), 0.01, 7), cm(desat(p.shoe === '#ffffff' ? '#ddd' : p.shoe)), [s * 0.11, 0.07, 0.05], [0, 0, 0], [1, 0.6, 1.4]); }
    g.userData.h = 1.55; return g;
  } });

// 8 cel-shaded / toon outline
S({ en: 'Cel-Shaded / Toon Outline', id: 'Gaya kartun 2D: warna blok + garis tepi hitam.', diff: ['ok', 'Mudah'], note: 'Garis tepi = gambar 2x (+1 draw). Jelas di layar kecil.',
  build(p, i) {
    const g = new T.Group();
    const head = new T.Group(); head.position.set(0, 1.22, 0); g.add(head);
    put(head, sph(0.3, 32, 24), toon(p.skin));
    for (const s of [-1, 1]) put(head, sph(0.04, 12, 10), new T.MeshBasicMaterial({ color: '#1a1222' }), [s * 0.1, 0.02, 0.285], [0, 0, 0], [0.8, 1.5, 0.4]).userData.noOutline = true;
    put(head, new T.TorusGeometry(0.06, 0.012, 6, 16, Math.PI), new T.MeshBasicMaterial({ color: '#6a2030' }), [0, -0.1, 0.27], [0, 0, Math.PI]).userData.noOutline = true;
    put(head, sph(0.315, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), toon(p.hair), [0, 0.02, -0.02], [-0.3, 0, 0]);
    if (i === 0) for (const s of [-1, 1]) put(head, sph(0.1), toon(p.hair), [s * 0.3, -0.05, -0.05]);
    if (i === 2) put(head, cap(0.12, 0.08), toon(p.hair), [0, 0.3, -0.12]);
    put(g, cyl(0.18, 0.24, 0.48, 20), toon(p.main), [0, 0.78, 0]);
    for (const s of [-1, 1]) { const a = limb(g, [s * 0.22, 0.97, 0], cap(0.06, 0.32), toon(p.main), 0.4, s * (i === 1 && s > 0 ? 2.4 : 0.3)); put(a, sph(0.07), toon(p.skin), [0, -0.42, 0]); put(g, cap(0.075, 0.28), toon(p.dark), [s * 0.1, 0.32, 0]); put(g, sph(0.1), toon(p.shoe), [s * 0.1, 0.07, 0.05], [0, 0, 0], [1, 0.6, 1.4]); }
    addOutlines(g, 0.014); g.userData.h = 1.6; return g;
  } });

// 9 anime
S({ en: 'Anime Style', id: 'Proporsi remaja, mata besar berkilau, rambut runcing.', diff: ['mid', 'Sedang'], note: 'Butuh wajah detail + toon. Di kamera jauh mata jadi kecil.',
  build(p, i) {
    const g = new T.Group();
    const head = new T.Group(); head.position.set(0, 1.64, 0); head.scale.setScalar(1.18); g.add(head);
    put(head, sph(0.2, 32, 24), toon(p.skin), [0, 0, 0], [0, 0, 0], [0.95, 1.05, 1]);
    put(head, new T.ConeGeometry(0.15, 0.14, 24), toon(p.skin), [0, -0.17, 0.02], [Math.PI, 0, 0], [1, 1, 0.9]);
    const irisC = ['#3a7bd5', '#22a06b', '#a04ad0'][i];
    for (const s of [-1, 1]) {
      const e = new T.Group(); e.position.set(s * 0.078, -0.055, 0.19); e.rotation.y = s * 0.3; e.scale.setScalar(1.25); head.add(e);
      const mk = (geo, c, z, sc) => { const m = put(e, geo, new T.MeshBasicMaterial({ color: c }), [0, 0, z], [0, 0, 0], sc); m.userData.noOutline = true; return m; };
      mk(new T.CircleGeometry(0.05, 24), '#ffffff', 0.0, [0.9, 1.15, 1]);
      mk(new T.CircleGeometry(0.038, 24), irisC, 0.002, [0.85, 1.25, 1]);
      mk(new T.CircleGeometry(0.02, 16), '#120a1a', 0.004, [0.85, 1.25, 1]);
      mk(new T.CircleGeometry(0.012, 12), '#ffffff', 0.006, [1, 1, 1]).position.set(s * 0.012, 0.02, 0.006);
      mk(new T.PlaneGeometry(0.11, 0.012), '#1a1018', 0.007, [1, 1, 1]).position.set(0, 0.058, 0.007);
    }
    const hm = toon(p.hair === '#5a3424' ? '#e8a23a' : p.hair === '#1f1a17' ? '#2b3a8f' : '#e86aa0');
    put(head, sph(0.215, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), hm, [0, 0.02, -0.02], [-0.2, 0, 0]);
    for (let k = 0; k < 7; k++) { const a = (k / 6 - 0.5) * 1.6; put(head, new T.ConeGeometry(0.05, 0.12, 6), hm, [Math.sin(a) * 0.16, 0.14, 0.13 + Math.cos(a) * 0.02], [2.5, 0, a * 0.6]); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; put(head, new T.ConeGeometry(0.07, 0.3, 6), hm, [Math.sin(a) * 0.13, 0.05, -0.1 + Math.cos(a) * 0.08], [-2.6 + Math.cos(a) * 0.3, 0, Math.sin(a) * 0.8]); }
    if (i === 2) for (const s of [-1, 1]) put(head, cap(0.06, 0.32), hm, [s * 0.2, -0.22, -0.05], [0, 0, s * 0.15]);
    put(g, cyl(0.04, 0.045, 0.12), toon(p.skin), [0, 1.42, 0]);
    put(g, cyl(0.13, 0.15, 0.42, 20), toon(p.main), [0, 1.18, 0], [0, 0, 0], [1, 1, 0.75]);
    put(g, new T.ConeGeometry(0.09, 0.12, 3), toon(p.acc), [0, 1.33, 0.1], [Math.PI, 0, 0], [1, 1, 0.3]);
    put(g, cyl(0.15, i === 2 ? 0.28 : 0.17, 0.26, 20), toon(p.dark), [0, 0.86, 0], [0, 0, 0], [1, 1, 0.8]);
    for (const s of [-1, 1]) { const a = limb(g, [s * 0.16, 1.35, 0], cap(0.04, 0.48), toon(p.main), 0.55, s * (i === 1 && s > 0 ? 2.5 : 0.15)); put(a, sph(0.045), toon(p.skin), [0, -0.57, 0]); put(g, cap(0.05, 0.62), toon(i === 2 ? p.skin : p.dark), [s * 0.075, 0.42, 0]); put(g, sph(0.065), toon(p.shoe), [s * 0.075, 0.05, 0.04], [0, 0, 0], [1, 0.7, 1.6]); }
    addOutlines(g, 0.009); g.userData.h = 1.85; return g;
  } });

// 10 kawaii animals
S({ en: 'Kawaii Animal Mascots', id: 'Hewan imut (kucing, beruang, kelinci) berdiri seperti manusia.', diff: ['ok', 'Mudah'], note: 'Bentuk bulat sederhana. Sangat disukai anak, mudah variasi.',
  build(p, i) {
    const g = new T.Group();
    const fur = [['#ffb26b', '#fff1dd'], ['#b07a52', '#f0d2b0'], ['#f7f2fb', '#ffd3e3']][i];
    const m = std(fur[0], { roughness: 0.75 }), m2 = std(fur[1], { roughness: 0.75 });
    const head = new T.Group(); head.position.set(0, 1.08, 0); g.add(head);
    put(head, sph(0.38, 40, 28), m, [0, 0, 0], [0, 0, 0], [1.08, 0.92, 0.95]);
    put(head, sph(0.15, 24, 16), m2, [0, -0.1, 0.3], [0, 0, 0], [1.3, 0.85, 0.7]);
    dotEye(head, 0.36, -0.17, 0.05, 0.05); dotEye(head, 0.36, 0.17, 0.05, 0.05);
    put(head, sph(0.035, 12, 8), std(i === 1 ? '#3a2418' : '#ff7a8a', { roughness: 0.3 }), [0, -0.05, 0.4], [0, 0, 0], [1.3, 0.9, 0.8]);
    blush(head, 0.37, -0.45, -0.12, 0.05); blush(head, 0.37, 0.45, -0.12, 0.05);
    for (const s of [-1, 1]) {
      if (i === 0) { put(head, new T.ConeGeometry(0.12, 0.22, 16), m, [s * 0.24, 0.32, 0], [0, 0, s * -0.35]); put(head, new T.ConeGeometry(0.07, 0.12, 12), std('#ffb3c1'), [s * 0.235, 0.3, 0.04], [0, 0, s * -0.35]); for (const k of [-1, 1]) put(head, cyl(0.004, 0.004, 0.18, 4), std('#5a4040'), [s * 0.25, -0.09 + k * 0.025, 0.31], [0, 0, Math.PI / 2 + k * 0.15 * s]); }
      if (i === 1) { put(head, sph(0.11, 20, 14), m, [s * 0.3, 0.28, -0.02], [0, 0, 0], [1, 1, 0.6]); put(head, sph(0.06, 16, 10), m2, [s * 0.3, 0.28, 0.03], [0, 0, 0], [1, 1, 0.4]); }
      if (i === 2) { put(head, cap(0.075, 0.32), m, [s * 0.13, 0.48, -0.03], [0, 0, s * -0.12]); put(head, cap(0.04, 0.26), std('#ffc4d6'), [s * 0.13, 0.48, 0.03], [0, 0, s * -0.12], [1, 1, 0.5]); }
    }
    put(g, sph(0.26, 32, 24), m, [0, 0.5, 0], [0, 0, 0], [1, 1.1, 0.9]);
    put(g, sph(0.17, 24, 16), m2, [0, 0.47, 0.12], [0, 0, 0], [1, 1.1, 0.6]);
    put(g, new T.TorusGeometry(0.2, 0.05, 10, 28), std(p.main, { roughness: 0.8 }), [0, 0.75, 0], [Math.PI / 2 - 0.1, 0, 0]);
    for (const s of [-1, 1]) { limb(g, [s * 0.22, 0.66, 0], cap(0.07, 0.16), m, 0.28, s * (i === 1 && s > 0 ? 2.4 : 0.45)); put(g, sph(0.1), m, [s * 0.12, 0.08, 0.05], [0, 0, 0], [1, 0.7, 1.3]); }
    if (i === 0) put(g, new T.TorusGeometry(0.2, 0.04, 8, 20, Math.PI * 1.2), m, [0.1, 0.45, -0.25], [0, 1.3, 0.5]);
    if (i === 2) put(g, sph(0.08), m2, [0, 0.4, -0.25]);
    g.userData.h = 1.5; return g;
  } });

// 11 papercraft
S({ en: 'Papercraft / Paper Cut-out', id: 'Karakter dari kertas tebal berlapis, seperti buku pop-up.', diff: ['mid', 'Sedang'], note: 'Bidang tipis = ringan. Animasi terbatas (lipat/goyang).',
  build(p, i) {
    const g = new T.Group();
    const paper = canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let k = 0; k < 2500; k++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; x.fillRect(Math.random() * w, Math.random() * h, 1, 1); } });
    paper.wrapS = paper.wrapT = T.RepeatWrapping; paper.repeat.set(3, 3);
    const edge = std('#fbf6ec', { roughness: 0.95 });
    const card = (shape, c, z, depth = 0.025) => { const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 }); const m = put(g, geo, [std(c, { roughness: 0.95, map: paper }), edge], [0, 0, z]); return m; };
    const circ = (x, y, r) => { const s = new T.Shape(); s.absarc(x, y, r, 0, Math.PI * 2); return s; };
    const rr = (x, y, w, h, r) => { const s = new T.Shape(); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
    card(rr(-0.13, 0.05, 0.11, 0.6, 0.05), p.dark, -0.01); card(rr(0.02, 0.05, 0.11, 0.6, 0.05), p.dark, -0.01);
    card(rr(-0.16, 0.0, 0.15, 0.09, 0.04), p.shoe === '#ffffff' ? '#ffb000' : p.shoe, 0.02); card(rr(0.01, 0.0, 0.15, 0.09, 0.04), p.shoe === '#ffffff' ? '#ffb000' : p.shoe, 0.02);
    const body = new T.Shape(); body.moveTo(-0.2, 0.6); body.lineTo(0.2, 0.6); body.quadraticCurveTo(0.26, 0.9, 0.18, 1.15); body.lineTo(-0.18, 1.15); body.quadraticCurveTo(-0.26, 0.9, -0.2, 0.6);
    card(body, p.main, 0.0);
    card(circ(0, 0.88, 0.06), p.acc, 0.03, 0.01);
    const arm = (s, up) => { const a = card(rr(-0.045, -0.38, 0.09, 0.4, 0.045), p.main, 0.035); a.position.set(s * 0.2, 1.1, 0.035); a.rotation.z = up ? s * 2.5 : s * 0.25; const hnd = card(circ(0, -0.4, 0.055), p.skin, 0); a.add(hnd); hnd.position.set(0, 0, 0.012); };
    arm(-1, false); arm(1, i === 1);
    card(circ(0, 1.4, 0.26), p.skin, 0.01);
    const hair = new T.Shape(); hair.absarc(0, 1.42, 0.29, Math.PI * 0.05, Math.PI * 0.95); hair.quadraticCurveTo(-0.1, 1.5, 0.25, 1.48);
    card(hair, p.hair, 0.04, 0.012);
    if (i === 2) { card(circ(-0.28, 1.3, 0.09), p.hair, 0.0); card(circ(0.28, 1.3, 0.09), p.hair, 0.0); }
    for (const s of [-1, 1]) { card(circ(s * 0.09, 1.38, 0.03), '#1a1420', 0.04, 0.008); card(circ(s * 0.16, 1.31, 0.035), '#ff9aa6', 0.04, 0.004); }
    const mouth = new T.Shape(); mouth.absarc(0, 1.3, 0.05, Math.PI, Math.PI * 2); card(mouth, '#7a2a30', 0.04, 0.006);
    put(g, new T.BoxGeometry(0.3, 0.012, 0.25), edge, [0, 0.006, -0.08]);
    g.rotation.y = -0.15; g.userData.h = 1.7; return g;
  } });

// 12 plush
S({ en: 'Plush / Felt / Knitted', id: 'Boneka rajut atau flanel, mata kancing, jahitan terlihat.', diff: ['mid', 'Sedang'], note: 'Tekstur rajut dibuat dengan kode (tanpa file). Sangat "cozy".',
  build(p, i) {
    const g = new T.Group();
    const knit = canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const X = c * 8, Y = r * 8; x.strokeStyle = '#ffffff'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(X + 1, Y + 1); x.lineTo(X + 4, Y + 7); x.lineTo(X + 7, Y + 1); x.stroke(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(X + 4, Y + 7); x.lineTo(X + 4, Y + 3); x.stroke(); } });
    knit.wrapS = knit.wrapT = T.RepeatWrapping; knit.repeat.set(10, 8);
    const km = (c, rep = 1) => { const t = knit.clone(); t.needsUpdate = true; t.repeat.set(10 * rep, 8 * rep); return new T.MeshPhysicalMaterial({ color: c, map: t, bumpMap: t, bumpScale: 2.5, roughness: 1, sheen: 1, sheenRoughness: 0.6, sheenColor: new T.Color('#ffffff').multiplyScalar(0.4) }); };
    const fur = [p.main, p.acc, p.skin][0];
    const head = new T.Group(); head.position.set(0, 1.08, 0); g.add(head);
    const hc = ['#f1b8c8', '#9fd6c9', '#c9b5f0'][i];
    put(head, sph(0.37, 40, 28), km(hc), [0, 0, 0], [0, 0, 0], [1.05, 0.95, 0.95]);
    for (const s of [-1, 1]) {
      const b = put(head, cyl(0.05, 0.05, 0.02, 20), std('#1d1720', { roughness: 0.25 }), [s * 0.14, 0.04, 0.345], [Math.PI / 2 - 0.25, s * 0.35, 0]);
      for (const k of [-1, 1]) put(head, cyl(0.009, 0.009, 0.022, 8), std('#5a5060'), [s * 0.14 + k * 0.016, 0.047, 0.358], [Math.PI / 2 - 0.2, 0, 0]);
      put(head, sph(0.13, 24, 16), km(hc), [s * 0.28, 0.27, -0.02], [0, 0, 0], [1, 1, 0.5]);
      put(head, sph(0.07, 20, 12), km('#fff0f4'), [s * 0.28, 0.27, 0.03], [0, 0, 0], [1, 1, 0.35]);
    }
    for (let k = -2; k <= 2; k++) put(head, cap(0.006, 0.03, 6), std('#4a2a3a'), [k * 0.028, -0.12 + Math.abs(k) * 0.008, 0.345], [0.3, 0, 0.6 * (k % 2 ? 1 : -1)]);
    for (let k = 0; k < 9; k++) { const a = -0.6 + k * 0.15; put(head, cap(0.004, 0.02, 6), std('#6a4a5a'), [Math.sin(a) * 0.37, 0.18, Math.cos(a) * 0.3], [0, a, Math.PI / 2]); }
    put(g, sph(0.27, 32, 24), km(fur), [0, 0.52, 0], [0, 0, 0], [1, 1.05, 0.9]);
    put(g, sph(0.12, 20, 14), km('#fff4e8'), [0, 0.5, 0.18], [0, 0, 0], [1, 1.2, 0.5]);
    for (const s of [-1, 1]) { limb(g, [s * 0.23, 0.66, 0], cap(0.08, 0.16), km(hc), 0.3, s * (i === 1 && s > 0 ? 2.4 : 0.5)); put(g, cap(0.1, 0.1), km(hc), [s * 0.13, 0.13, 0.03], [Math.PI / 2 - 0.3, 0, 0]); }
    g.userData.h = 1.48; return g;
  } });

// 13 wobbly ragdoll
S({ en: 'Wobbly Ragdoll', id: 'Badan lembek bergoyang, lengan lemas, lucu saat jatuh.', diff: ['hard', 'Sulit'], note: 'Butuh fisika/pegas = mahal di HP untuk 20 tamu. Lucu tapi berisiko FPS.',
  build(p, i) {
    const g = new T.Group(), dough = std('#f4ece4', { roughness: 0.6 }), shirt = std(p.main, { roughness: 0.7 });
    const tilt = [-0.16, 0.1, 0.22][i];
    const root = new T.Group(); root.rotation.z = tilt; root.position.x = tilt * 0.4; g.add(root);
    put(root, cap(0.25, 0.4, 24), shirt, [0, 0.95, 0]);
    const head = new T.Group(); head.position.set(0, 1.5, 0); head.rotation.z = -tilt * 1.6; root.add(head);
    put(head, sph(0.22, 32, 24), dough, [0, 0, 0], [0, 0, 0], [1, 1.15, 0.95]);
    for (const s of [-1, 1]) put(head, sph(0.025, 12, 8), std('#222'), [s * 0.07, 0.02, 0.2]);
    if (i === 0) put(head, cyl(0.18, 0.22, 0.12, 24), std(p.acc), [0, 0.22, 0]);
    if (i === 2) put(head, new T.ConeGeometry(0.2, 0.35, 24), std(p.acc), [0, 0.33, 0]);
    for (const s of [-1, 1]) {
      const a = limb(root, [s * 0.25, 1.15, 0], cap(0.065, 0.42), dough, 0.5, s * (0.2 + (i + (s > 0 ? 1 : 0)) * 0.25), 0.3 * s);
      const fa = limb(a, [0, -0.5, 0], cap(0.06, 0.3), dough, 0.38, s * 0.4); put(fa, sph(0.08), dough, [0, -0.42, 0]);
      const lg = limb(root, [s * 0.12, 0.66, 0], cap(0.08, 0.3), std(p.dark), 0.4, s * 0.12 - tilt * 0.5);
      put(lg, cap(0.075, 0.2), dough, [0, -0.52, 0.03]);
    }
    g.userData.h = 1.7; return g;
  } });

// 14 pixar-like cartoon
S({ en: 'Stylized 3D Cartoon (film-animasi)', id: 'Gaya film animasi 3D: mata ekspresif, alis, hidung bulat.', diff: ['mid', 'Sedang'], note: 'Paling "premium". Wajah butuh banyak bagian; tetap ok bila digabung.',
  build(p, i) {
    const g = new T.Group(), skin = phys(p.skin, { roughness: 0.45, sheen: 0.5, sheenColor: new T.Color('#ffb0a0') });
    const head = new T.Group(); head.position.set(0, 1.28, 0); g.add(head);
    put(head, sph(0.31, 48, 32), skin, [0, 0, 0], [0, 0, 0], [1, 1.02, 0.96]);
    put(head, sph(0.22, 32, 24), skin, [0, -0.12, 0.05], [0, 0, 0], [1.15, 0.8, 1]);
    const iris = ['#6b3e1e', '#2f7d4a', '#3b5fbf'][i];
    for (const s of [-1, 1]) {
      const e = eye(head, 0.31, s * 0.2, 0.06, 0.07, iris, { tall: 1.2 });
      const lid = new T.Group(); lid.rotation.set(-0.06 - 0.12, s * 0.2, 0); head.add(lid);
      put(head, cap(0.012, 0.08, 8), std(p.hair, { roughness: 0.7 }), [s * 0.1, 0.13, 0.28], [0, 0, s * (i === 1 ? 0.35 : -0.2) + Math.PI / 2]);
      put(head, sph(0.06, 20, 14), skin, [s * 0.31, -0.02, 0], [0, 0, 0], [0.5, 1, 0.8]);
    }
    put(head, sph(0.05, 20, 14), skin, [0, -0.05, 0.32], [0, 0, 0], [1, 0.85, 0.9]);
    put(head, new T.TorusGeometry(0.075, 0.016, 8, 24, Math.PI * 0.85), std('#7a2e2e'), [0, -0.15, 0.27], [0.25, 0, Math.PI * 1.075]);
    blush(head, 0.3, -0.42, -0.12, 0.04, '#ff8a80'); blush(head, 0.3, 0.42, -0.12, 0.04, '#ff8a80');
    const hm = phys(p.hair, { roughness: 0.5, clearcoat: 0.3 });
    put(head, sph(0.33, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.45), hm, [0, 0.03, -0.03], [-0.25, 0, 0]);
    if (i === 0) { put(head, sph(0.14, 20, 14), hm, [0.1, 0.24, 0.17], [0, 0, 0.6], [1.4, 0.6, 0.9]); put(head, sph(0.12), hm, [-0.12, 0.25, 0.14], [0, 0, -0.4], [1.2, 0.6, 0.9]); }
    if (i === 1) { for (let k = 0; k < 5; k++) put(head, new T.ConeGeometry(0.07, 0.18, 10), hm, [(k - 2) * 0.09, 0.3, 0.05 - Math.abs(k - 2) * 0.03], [0.4, 0, (k - 2) * -0.25]); }
    if (i === 2) { put(head, sph(0.15), hm, [0, 0.3, -0.12]); for (const s of [-1, 1]) put(head, sph(0.12), hm, [s * 0.3, 0.05, -0.08]); }
    put(g, cap(0.2, 0.22, 24), phys(p.main, { roughness: 0.75, sheen: 0.6 }), [0, 0.78, 0], [0, 0, 0], [1.05, 1, 0.85]);
    put(g, new T.TorusGeometry(0.13, 0.04, 10, 24), phys(p.main, { roughness: 0.8 }), [0, 0.98, 0], [Math.PI / 2, 0, 0]);
    put(g, sph(0.05), std(p.acc), [0, 0.8, 0.18], [0, 0, 0], [1, 1, 0.4]);
    for (const s of [-1, 1]) {
      const a = limb(g, [s * 0.2, 0.92, 0], cap(0.06, 0.28), phys(p.main, { roughness: 0.75 }), 0.36, s * (i === 1 && s > 0 ? 2.5 : 0.25));
      put(a, sph(0.07), skin, [0, -0.4, 0]); put(a, cap(0.022, 0.04), skin, [s * -0.05, -0.37, 0.03], [0, 0, s * 0.5]);
      put(g, cap(0.08, 0.26), std(p.dark, { roughness: 0.8 }), [s * 0.1, 0.36, 0]);
      put(g, roundBox(0.16, 0.1, 0.26, 0.045, 2), std(p.shoe, { roughness: 0.5 }), [s * 0.1, 0.05, 0.04]);
      put(g, roundBox(0.165, 0.025, 0.265, 0.01, 1), std('#ffffff'), [s * 0.1, 0.012, 0.04]);
    }
    g.userData.h = 1.65; return g;
  } });

// 15 realistic-ish
S({ en: 'Realistic-ish (pembanding)', id: 'Proporsi manusia asli, kepala kecil, warna kalem.', diff: ['hard', 'Sulit'], note: 'Butuh detail besar; di layar HP wajah tak terbaca. Kurang cocok anak.',
  build(p, i) {
    const g = new T.Group(), sk = std(p.skin, { roughness: 0.6 }), mute = (h, k = 0.55) => { const c = new T.Color(h); const o = {}; c.getHSL(o); c.setHSL(o.h, o.s * k, o.l * 0.9); return c; };
    const head = new T.Group(); head.position.set(0, 1.62, 0); g.add(head);
    put(head, sph(0.11, 32, 24), sk, [0, 0, 0], [0, 0, 0], [0.88, 1.12, 1]);
    put(head, sph(0.085, 24, 16), sk, [0, -0.06, 0.02], [0, 0, 0], [0.9, 0.9, 1]);
    for (const s of [-1, 1]) { put(head, sph(0.013, 10, 8), std('#2a1e18'), [s * 0.035, 0.01, 0.092]); put(head, cap(0.005, 0.03, 6), std(p.hair), [s * 0.037, 0.035, 0.093], [0, 0, Math.PI / 2]); }
    put(head, new T.ConeGeometry(0.014, 0.04, 8), sk, [0, -0.02, 0.105], [Math.PI / 2 + 0.3, 0, 0]);
    put(head, cap(0.006, 0.03, 6), std('#8a4a44'), [0, -0.065, 0.088], [0, 0, Math.PI / 2]);
    put(head, sph(0.115, 32, 16, 0, Math.PI * 2, 0, Math.PI * (i === 2 ? 0.7 : 0.45)), std(p.hair, { roughness: 0.7 }), [0, 0.02, -0.01], [-0.25, 0, 0]);
    put(g, cyl(0.04, 0.05, 0.12), sk, [0, 1.48, 0]);
    put(g, cyl(0.2, 0.15, 0.55, 24), std(mute(p.main), { roughness: 0.85 }), [0, 1.18, 0], [0, 0, 0], [1, 1, 0.6]);
    put(g, cyl(0.15, 0.16, 0.14, 24), std(mute(p.dark), { roughness: 0.85 }), [0, 0.86, 0], [0, 0, 0], [1, 1, 0.7]);
    for (const s of [-1, 1]) {
      const a = limb(g, [s * 0.21, 1.4, 0], cap(0.042, 0.28), std(mute(p.main), { roughness: 0.85 }), 0.32, s * (i === 1 && s > 0 ? 2.6 : 0.08));
      const fa = limb(a, [0, -0.33, 0], cap(0.035, 0.24), i === 0 ? sk : std(mute(p.main), { roughness: 0.85 }), 0.28, 0, i === 1 && s > 0 ? -0.3 : -0.1); put(fa, sph(0.035), sk, [0, -0.31, 0], [0, 0, 0], [0.8, 1.3, 0.5]);
      const th = limb(g, [s * 0.085, 0.84, 0], cap(0.06, 0.34), std(mute(p.dark), { roughness: 0.85 }), 0.42, s * 0.03);
      const sh = limb(th, [0, -0.42, 0], cap(0.048, 0.32), std(mute(p.dark), { roughness: 0.85 }), 0.38, 0); put(sh, roundBox(0.09, 0.06, 0.22, 0.025, 2), std('#3a3030'), [0, -0.42, 0.05]);
    }
    g.userData.h = 1.8; return g;
  } });

// 16 minimal peg
S({ en: 'Minimal Faceless (Peg People)', id: 'Seperti pion kayu: tanpa wajah, tanpa tangan, bentuk polos.', diff: ['ok', 'Mudah'], note: 'Termurah & elegan. Ramai terlihat rapi, tapi kurang ekspresi.',
  build(p, i) {
    const g = new T.Group();
    const wood = canvasTex(64, 256, (x, w, h) => { x.fillStyle = '#e8c9a0'; x.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(150,100,60,${0.08 + Math.random() * 0.12})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); const y = Math.random() * h; x.moveTo(0, y); x.bezierCurveTo(w * 0.3, y + 8, w * 0.6, y - 8, w, y + 3); x.stroke(); } });
    const prof = [[0, 0], [0.24, 0], [0.25, 0.03], [0.22, 0.12], [0.18, 0.45], [0.15, 0.75], [0.1, 0.9], [0.075, 0.97], [0, 0.98]].map(([a, b]) => new T.Vector2(a, b));
    const bodyGeo = new T.LatheGeometry(prof, 40);
    put(g, bodyGeo, phys(p.main, { roughness: 0.25, clearcoat: 1 }), [0, 0, 0]);
    put(g, sph(0.2, 40, 28), std('#ffffff', { map: wood, roughness: 0.55 }), [0, 1.13, 0]);
    if (i === 0) put(g, sph(0.205, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.4), phys(p.hair, { roughness: 0.3, clearcoat: 1 }), [0, 1.14, 0], [-0.3, 0, 0]);
    if (i === 1) put(g, cyl(0.12, 0.14, 0.1, 32), phys(p.acc, { clearcoat: 1, roughness: 0.25 }), [0, 1.33, 0]);
    if (i === 2) put(g, new T.TorusGeometry(0.14, 0.035, 12, 32), phys(p.acc, { clearcoat: 1 }), [0, 0.88, 0], [Math.PI / 2, 0, 0]);
    g.userData.h = 1.45; return g;
  } });

// 17 egg / blob creatures
S({ en: 'Egg / Blob Creatures', id: 'Makhluk telur/jelly bulat, kaki kecil, antena atau tunas.', diff: ['ok', 'Mudah'], note: '1 bentuk + mata. Goyang "squash & stretch" murah dan lucu.',
  build(p, i) {
    const g = new T.Group();
    const prof = []; for (let k = 0; k <= 24; k++) { const t = k / 24, a = t * Math.PI; prof.push(new T.Vector2(Math.sin(a) * 0.42 * (1 - 0.22 * t), (1 - Math.cos(a)) * 0.55)); }
    const col = [p.main, '#8be37a', p.main][i];
    const bm = phys(col, { roughness: 0.25, clearcoat: 1, transmission: 0, sheen: 0.3 });
    put(g, new T.LatheGeometry(prof, 48), bm, [0, 0.08, 0]);
    put(g, sph(0.24, 32, 20), std('#ffffff', { roughness: 0.4, transparent: true, opacity: 0.35 }), [0, 0.45, 0.22], [0, 0, 0], [1, 1.1, 0.5]);
    if (i === 1) eye({ add: (o) => { o.position.y += 0.66; g.add(o); } }, 0.36, 0, 0, 0.13, '#3a8ee6', { tall: 1.1 });
    else for (const s of [-1, 1]) eye({ add: (o) => { o.position.y += 0.68; g.add(o); } }, 0.37, s * 0.22, 0.0, 0.07, '#2a2050', { tall: 1.2 });
    smile({ add: (o) => { o.position.y += 0.5; g.add(o); } }, 0.4, 0.05, 0.06, 0.014);
    for (const s of [-1, 1]) put(g, sph(0.08), phys(col, { roughness: 0.3, clearcoat: 1 }), [s * 0.17, 0.05, 0.08], [0, 0, 0], [1, 0.6, 1.3]);
    if (i === 0) { put(g, cyl(0.015, 0.02, 0.18, 8), std('#4a8a3a'), [0, 1.18, 0]); for (const s of [-1, 1]) put(g, sph(0.09, 16, 10), std('#7ad35a', { roughness: 0.5 }), [s * 0.08, 1.27, 0], [0, 0, s * -0.6], [1, 0.35, 0.6]); }
    if (i === 1) { put(g, cyl(0.012, 0.012, 0.22, 8), std('#334'), [0.08, 1.2, 0], [0, 0, -0.3]); put(g, sph(0.05), std(p.acc, { emissive: p.acc, emissiveIntensity: 1.2 }), [0.12, 1.31, 0]); }
    if (i === 2) for (const s of [-1, 1]) put(g, new T.ConeGeometry(0.06, 0.18, 16), std('#fff2d6'), [s * 0.17, 1.12, 0], [0, 0, s * -0.4]);
    g.userData.h = 1.4; return g;
  } });

// 18 robots
S({ en: 'Friendly Robots', id: 'Robot ramah: kepala layar dengan mata menyala, badan logam.', diff: ['ok', 'Mudah'], note: 'Bentuk keras = mudah. Mata layar bisa berganti ekspresi (murah).',
  build(p, i) {
    const g = new T.Group(), paint = phys(['#f2f4f8', p.main, '#ffcc4d'][i], { metalness: 0.35, roughness: 0.3, clearcoat: 1 }), metal = std('#9aa3b5', { metalness: 0.85, roughness: 0.3 });
    const head = new T.Group(); head.position.set(0, 1.25, 0); g.add(head);
    put(head, roundBox(0.62, 0.48, 0.48, 0.14, 3), paint);
    put(head, roundBox(0.48, 0.32, 0.05, 0.08, 2), phys('#121826', { roughness: 0.1, clearcoat: 1 }), [0, -0.01, 0.23]);
    const glow = new T.MeshBasicMaterial({ color: ['#6ef3ff', '#ffe36e', '#7dffb0'][i] });
    for (const s of [-1, 1]) { if (i === 1) put(head, new T.TorusGeometry(0.045, 0.014, 8, 16, Math.PI), glow, [s * 0.1, -0.01, 0.262]); else put(head, cap(0.035, i === 2 ? 0.0 : 0.04, 8), glow, [s * 0.1, 0.01, 0.262]); }
    put(head, new T.TorusGeometry(0.04, 0.01, 8, 16, Math.PI), glow, [0, -0.08, 0.262], [0, 0, Math.PI]);
    put(head, cyl(0.012, 0.012, 0.18, 8), metal, [0, 0.32, 0]); put(head, sph(0.045, 16, 10), std(p.acc, { emissive: p.acc, emissiveIntensity: 1.5 }), [0, 0.42, 0]);
    for (const s of [-1, 1]) put(head, cyl(0.07, 0.07, 0.06, 20), metal, [s * 0.32, 0, 0], [0, 0, Math.PI / 2]);
    put(g, cyl(0.08, 0.08, 0.1, 16), metal, [0, 0.98, 0]);
    put(g, roundBox(0.5, 0.44, 0.36, 0.12, 3), paint, [0, 0.72, 0]);
    put(g, cyl(0.07, 0.07, 0.02, 24), std(p.acc, { emissive: p.acc, emissiveIntensity: 0.8 }), [0, 0.76, 0.185], [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      put(g, sph(0.07, 16, 12), metal, [s * 0.29, 0.86, 0]);
      const a = limb(g, [s * 0.3, 0.86, 0], cyl(0.045, 0.045, 0.3, 12), metal, 0.3, s * (i === 1 && s > 0 ? 2.4 : 0.25));
      put(a, sph(0.08, 16, 12), paint, [0, -0.34, 0], [0, 0, 0], [1, 0.9, 0.9]);
      put(g, cyl(0.05, 0.05, 0.36, 12), metal, [s * 0.12, 0.32, 0]);
      put(g, roundBox(0.18, 0.1, 0.26, 0.04, 2), paint, [s * 0.12, 0.05, 0.03]);
    }
    g.userData.h = 1.55; return g;
  } });

// ---------- scene
const W = 600, H = 520;
const renderer = new T.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio); renderer.setSize(W, H);
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = T.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
document.getElementById('tile').prepend(renderer.domElement);
const scene = new T.Scene();
// sunset sky dome
const sky = new T.Mesh(new T.SphereGeometry(60, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: {},
  vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec3 vp; void main(){ float y = vp.y; vec3 top = vec3(.20,.16,.42), mid = vec3(.95,.45,.55), low = vec3(1.,.72,.42);
    vec3 c = mix(low, mid, smoothstep(-.02,.18,y)); c = mix(c, top, smoothstep(.15,.6,y));
    vec3 sd = normalize(vec3(-.35,.10,-1.)); float s = max(dot(vp, sd), 0.); c += vec3(1.,.75,.45) * (pow(s, 400.) * 1.6 + pow(s, 12.) * .35);
    gl_FragColor = vec4(c, 1.); }` }));
scene.add(sky);
const pmrem = new T.PMREMGenerator(renderer);
const envScene = new T.Scene(); envScene.add(sky.clone());
scene.environment = pmrem.fromScene(envScene, 0.02).texture; scene.environmentIntensity = 0.55;
scene.fog = new T.Fog('#e89a8a', 12, 34);
scene.add(new T.HemisphereLight('#ffd2b8', '#5a4a7a', 0.9));
const sun = new T.DirectionalLight('#ffc590', 2.4); sun.position.set(-4, 5.5, 4); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 20 }); sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
scene.add(sun);
const rim = new T.DirectionalLight('#9fb8ff', 1.2); rim.position.set(3, 3, -5); scene.add(rim);
// plaza ground with tiles
const tileT = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#d9a98a'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { x.fillStyle = (r + c) % 2 ? '#e4b898' : '#d2a083'; x.fillRect(c * 64 + 2, r * 64 + 2, 60, 60); } });
tileT.wrapS = tileT.wrapT = T.RepeatWrapping; tileT.repeat.set(10, 10);
const ground = new T.Mesh(new T.CircleGeometry(30, 48), new T.MeshStandardMaterial({ map: tileT, roughness: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
// background carnival hints: string lights + distant tents
const bulbCols = ['#ffd36e', '#ff8fb1', '#8fe3ff', '#b7ff8f'];
for (let k = 0; k < 26; k++) { const t = k / 25, x = -7 + t * 14, y = 3.3 - Math.sin(t * Math.PI) * 0.7; const b = new T.Mesh(sph(0.06, 10, 8), new T.MeshBasicMaterial({ color: bulbCols[k % 4] })); b.position.set(x, y, -5); scene.add(b); const halo = new T.Mesh(new T.CircleGeometry(0.18, 16), new T.MeshBasicMaterial({ color: bulbCols[k % 4], transparent: true, opacity: 0.25, depthWrite: false })); halo.position.copy(b.position); scene.add(halo); }
for (const [x, z, c] of [[-5.5, -9, '#ff6b6b'], [5, -10, '#4ecdc4'], [0.5, -13, '#ffd166']]) {
  const tent = new T.Group(); tent.position.set(x, 0, z); scene.add(tent);
  put(tent, cyl(1.2, 1.2, 1.4, 16), std('#fff4e6'), [0, 0.7, 0]);
  put(tent, new T.ConeGeometry(1.45, 1.3, 16), std(c), [0, 2.05, 0]);
  put(tent, sph(0.12), std('#ffd166'), [0, 2.75, 0]);
}

// characters
const style = STYLES[IDX];
const X = [-1.3, 0, 1.3], Z = [0, 0.35, 0], RY = [0.35, 0, -0.35];
let tris = 0, meshes = 0;
for (let i = 0; i < 3; i++) {
  const g = style.build(PAL[i], i);
  const box = new T.Box3().setFromObject(g); const h = g.userData.h || (box.max.y - box.min.y);
  const sc = (g.userData.scaleTo || 1.55) / h; const wrap = new T.Group(); wrap.add(g); wrap.scale.setScalar(sc);
  wrap.position.set(X[i], 0, Z[i]); wrap.rotation.y = RY[i]; scene.add(wrap);
  g.traverse((o) => { if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
}
const cam = new T.PerspectiveCamera(30, W / H, 0.1, 100); cam.position.set(0, 1.55, 6.4); cam.lookAt(0, 0.82, 0);
renderer.render(scene, cam);

const rec = IDX === +(q.get('rec') ?? -1);
document.getElementById('num').textContent = IDX + 1;
if (rec) document.getElementById('rec').style.display = 'block';
const per = Math.round(tris / 3);
document.getElementById('lab').innerHTML = `<h1>${style.en}</h1><div class="id">${style.id}</div>
<div class="meta"><span class="pill ${style.diff[0]}">${style.diff[1]}</span><span class="pill">~${per >= 1000 ? (per / 1000).toFixed(1) + 'k' : per} segitiga/karakter</span><span class="pill">${Math.round(meshes / 3)} bagian → 1 batch</span></div>
<div class="note">${style.note}</div>`;
window.__info = { n: STYLES.length, tris: per, parts: Math.round(meshes / 3) };
window.__ready = true;
