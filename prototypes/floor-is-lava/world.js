/**
 * Floor is Lava — world building: a giant sunny room, huge rounded furniture, toon lava,
 * blocky pajama kids (hero and party bots) with faces and name tags.
 */
import { PAL } from './config.js';

/** Rounded box: a segmented box whose corners are pushed onto spheres of radius r. */
export function roundedBox(THREE, w, h, d, r, seg = 2) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const p = g.attributes.position, v = new THREE.Vector3(), inner = new THREE.Vector3();
  r = Math.min(r, w / 2, h / 2, d / 2);
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    inner.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    v.sub(inner);
    if (v.lengthSq() > 1e-8) v.setLength(r);
    v.add(inner);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Animated toon lava: two noise bands, bright crests, pulsing glow; one-sided, no discard. */
export function makeLava(THREE) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform float t; varying vec2 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vW * 0.4;
        float a = n(p + vec2(t*0.3, t*0.12)) * 0.6 + n(p*2.3 - vec2(t*0.22, -t*0.3)) * 0.4;
        float band = smoothstep(0.62, 0.66, a) * 0.9 + smoothstep(0.78, 0.8, a) * 0.6;
        vec3 deep = vec3(0.95, 0.25, 0.08), mid = vec3(1.0, 0.45, 0.12), hot = vec3(1.0, 0.86, 0.3);
        vec3 c = mix(deep, mid, smoothstep(0.35, 0.6, a));
        c = mix(c, hot, clamp(band, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(36, 36, 1, 1), mat);
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** Shared Lambert materials by colour. */
export function makeMaterials(THREE) {
  const cache = new Map();
  return (color) => {
    if (!cache.has(color)) cache.set(color, new THREE.MeshLambertMaterial({ color }));
    return cache.get(color);
  };
}

/** One giant furniture piece; the walkable top of the box is b.top. Deco parts sit inside the footprint. */
export function makeFurniture(THREE, mat, b) {
  const g = new THREE.Group();
  const { w, d, top, kind, color } = b;
  const add = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  const legs = (h, c, inset = 0.25, r = 0.16) => {
    const leg = new THREE.CylinderGeometry(r, r * 0.8, h, 8);
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) add(leg, c, sx * (w / 2 - inset), h / 2, sz * (d / 2 - inset));
  };
  if (kind === 'books') {
    const n = Math.max(2, Math.round(top / 0.5)), h = top / n;
    const cols = [PAL.coral, PAL.blue, PAL.mint, PAL.gold, PAL.pink, PAL.purple];
    const base = b.on || 0;
    const hh = (top - base) / Math.max(1, Math.round((top - base) / 0.5));
    for (let y = base, i = 0; y < top - 0.01; y += hh, i++) {
      const m = add(roundedBox(THREE, w * (0.9 + (i % 2) * 0.08), hh * 0.94, d * (0.92 - (i % 3) * 0.03), 0.06), cols[(i + (color & 7)) % cols.length], 0, y + hh / 2, 0);
      m.rotation.y = ((i % 3) - 1) * 0.05;
    }
    void h;
  } else if (kind === 'chair' || kind === 'desk' || kind === 'nightstand') {
    const slab = kind === 'desk' ? 0.4 : 0.35;
    add(roundedBox(THREE, w, slab, d, 0.12), color, 0, top - slab / 2, 0);
    legs(top - slab, kind === 'chair' ? PAL.white : PAL.wood, 0.3, kind === 'desk' ? 0.22 : 0.16);
    if (kind === 'chair') add(roundedBox(THREE, w, 1.8, 0.3, 0.12), color, 0, top + 0.9, -d / 2 + 0.15);
    if (kind === 'nightstand') add(roundedBox(THREE, w * 0.9, top * 0.45, d * 0.9, 0.1), PAL.cream, 0, top * 0.45, 0);
  } else if (kind === 'lamp') {
    add(new THREE.CylinderGeometry(w * 0.35, w * 0.6, top - 4.4, 14), color, 0, 4.4 + (top - 4.4) / 2, 0);
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 8), PAL.white, 0, 4.1, 0);
  } else if (kind === 'bed') {
    add(roundedBox(THREE, w, 1.2, d, 0.2), PAL.wood, 0, 0.6, 0);
    add(roundedBox(THREE, w * 0.96, top - 1.2, d * 0.96, 0.3), PAL.white, 0, 1.2 + (top - 1.2) / 2, 0);
    add(roundedBox(THREE, w * 0.98, 0.3, d * 0.62, 0.15), color, 0, top - 0.1, d * 0.18);
    add(roundedBox(THREE, w * 0.6, 0.5, 1.2, 0.24), PAL.cream, 0, top + 0.12, -d / 2 + 1.0);
    add(roundedBox(THREE, w, 3.6, 0.4, 0.2), PAL.wood, 0, 1.8, -d / 2 - 0.1);
  } else if (kind === 'shelf') {
    add(roundedBox(THREE, w, 0.35, d, 0.08), color, 0, top - 0.18, 0);
    add(roundedBox(THREE, 0.25, 1.6, 0.25, 0.06), PAL.wood, -w / 2 + 0.3, top - 1.1, -d / 2 + 0.2);
    add(roundedBox(THREE, 0.25, 1.6, 0.25, 0.06), PAL.wood, w / 2 - 0.3, top - 1.1, -d / 2 + 0.2);
    add(new THREE.SphereGeometry(0.35, 12, 10), PAL.coral, w / 2 - 0.6, top + 0.35, 0);
  } else if (kind === 'wardrobe') {
    add(roundedBox(THREE, w, top, d, 0.2), color, 0, top / 2, 0);
    add(roundedBox(THREE, 0.08, top * 0.8, 0.1, 0.03), PAL.white, 0, top * 0.5, d / 2 + 0.02);
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.14, 8, 6), PAL.gold, s * 0.35, top * 0.5, d / 2 + 0.08);
  } else if (kind === 'toybox') {
    add(roundedBox(THREE, w, top - 0.3, d, 0.16), color, 0, (top - 0.3) / 2, 0);
    add(roundedBox(THREE, w * 1.04, 0.32, d * 1.04, 0.14), PAL.gold, 0, top - 0.16, 0);
    add(new THREE.SphereGeometry(0.3, 12, 10), PAL.coral, w / 2 - 0.5, top + 0.2, d / 2 - 0.5);
  } else {
    // pouf: one plump round cushion.
    const m = add(new THREE.CylinderGeometry(w / 2, w / 2 * 0.9, top, 20), color, 0, top / 2, 0);
    m.scale.z = d / w;
    add(new THREE.SphereGeometry(0.18, 8, 6), PAL.white, 0, top + 0.02, 0).scale.y = 0.4;
  }
  g.position.set(b.x, 0, b.z);
  return g;
}

/** Room shell: wood floor (under the lava), sunny walls with windows and curtains, a rug. */
export function makeRoom(THREE, mat, room) {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), mat(PAL.wood));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; g.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(4.5, 32), mat(room.rug));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, 4); g.add(rug);
  const wallGeo = new THREE.PlaneGeometry(36, 14);
  for (const [x, z, ry] of [[0, -18, 0], [-18, 0, Math.PI / 2], [18, 0, -Math.PI / 2], [0, 18, Math.PI]]) {
    const w = new THREE.Mesh(wallGeo, mat(room.wall)); w.position.set(x, 7, z); w.rotation.y = ry; g.add(w);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 0.3), mat(PAL.white));
    trim.position.set(x * 0.99, 0.6, z * 0.99); trim.rotation.y = ry; g.add(trim);
  }
  for (const x of [-9, 9]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.4, 0.3), mat(PAL.white)); frame.position.set(x, 8.5, -17.8); g.add(frame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.6), new THREE.MeshBasicMaterial({ color: 0x7fd0ff })); glass.position.set(x, 8.5, -17.6); g.add(glass);
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(roundedBox(THREE, 1.4, 6.4, 0.4, 0.2), mat(PAL.pink)); c.position.set(x + s * 3.6, 8.3, -17.4); g.add(c);
    }
  }
  return g;
}

let faceTex = null;
/** Shared smiling face texture for the front of every head. */
function face(THREE) {
  if (faceTex) return faceTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#ffd7b0'; x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#2b2350';
  for (const ex of [20, 44]) { x.beginPath(); x.ellipse(ex, 28, 5, 7, 0, 0, 7); x.fill(); }
  x.fillStyle = '#fff'; for (const ex of [22, 46]) { x.beginPath(); x.arc(ex, 25, 2, 0, 7); x.fill(); }
  x.strokeStyle = '#2b2350'; x.lineWidth = 3.5; x.lineCap = 'round'; x.beginPath(); x.arc(32, 40, 9, 0.2, Math.PI - 0.2); x.stroke();
  x.fillStyle = 'rgba(255,110,150,.55)'; for (const ex of [12, 52]) { x.beginPath(); x.arc(ex, 40, 5, 0, 7); x.fill(); }
  faceTex = new THREE.CanvasTexture(c); faceTex.colorSpace = THREE.SRGBColorSpace;
  return faceTex;
}

/**
 * Blocky pajama kid. full=true (hero): separate swinging arms and legs, hood ears.
 * full=false (bots): fewer meshes for the draw-call budget.
 */
export function makeKid(THREE, mat, look, full) {
  const kid = new THREE.Group(), rig = new THREE.Group(); kid.add(rig);
  const skin = mat(look.skin);
  const faceMat = new THREE.MeshLambertMaterial({ map: face(THREE) });
  const head = new THREE.Mesh(roundedBox(THREE, 0.62, 0.6, 0.6, 0.12), [skin, skin, skin, skin, faceMat, skin]);
  head.position.y = 1.25; rig.add(head);
  const hair = new THREE.Mesh(roundedBox(THREE, 0.68, 0.26, 0.66, 0.1), mat(look.hair));
  hair.position.set(0, 0.26, -0.03); head.add(hair);
  const body = new THREE.Mesh(roundedBox(THREE, 0.66, 0.6, 0.38, 0.1), mat(look.shirt));
  body.position.y = 0.67; rig.add(body);
  const parts = { kid, rig, head, body, limbs: [] };
  if (full) {
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(roundedBox(THREE, 0.2, 0.26, 0.12, 0.05), mat(look.shirt));
      ear.position.set(s * 0.22, 0.42, 0); hair.add(ear);
    }
    const mk = (geo, c, x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = new THREE.Mesh(geo, mat(c)); m.position.y = -geo.parameters?.height / 2 || 0; p.add(m); rig.add(p); parts.limbs.push(p); return m; };
    const arm = new THREE.BoxGeometry(0.2, 0.56, 0.22), leg = new THREE.BoxGeometry(0.26, 0.4, 0.26);
    mk(arm, look.shirt, -0.44, 0.95).position.y = -0.26; mk(arm, look.shirt, 0.44, 0.95).position.y = -0.26;
    mk(leg, look.pants, -0.16, 0.38).position.y = -0.2; mk(leg, look.pants, 0.16, 0.38).position.y = -0.2;
  } else {
    const arms = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.2, 0.2), mat(look.shirt)); arms.position.y = 0.88; rig.add(arms);
    const legs = new THREE.Mesh(roundedBox(THREE, 0.58, 0.38, 0.3, 0.06), mat(look.pants)); legs.position.y = 0.19; rig.add(legs);
    parts.arms = arms;
  }
  return parts;
}

/** Floating name tag sprite. */
export function nameTag(THREE, text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.font = '800 30px "Baloo 2", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const w = Math.min(250, x.measureText(text).width + 28);
  x.fillStyle = 'rgba(43,35,80,.72)'; x.beginPath(); x.roundRect(128 - w / 2, 10, w, 44, 22); x.fill();
  x.fillStyle = '#fff'; x.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  s.scale.set(1.6, 0.4, 1); s.position.y = 2.0;
  return s;
}

/** Big guide arrow (cone + shaft) that floats next to the hero and points at the safe spot. */
export function makeArrow(THREE) {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: PAL.gold, emissive: 0x6a4a00 });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.6, 14), m); tip.rotation.x = Math.PI / 2; tip.position.z = 0.55; g.add(tip);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.6, 10), m); shaft.rotation.x = Math.PI / 2; g.add(shaft);
  return g;
}

/** Soft beacon ring on the top of the safe spot (not an arrow: pulses in place). */
export function makeBeacon(THREE) {
  const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 32), new THREE.MeshBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.85, depthWrite: false }));
  r.rotation.x = -Math.PI / 2;
  return r;
}
