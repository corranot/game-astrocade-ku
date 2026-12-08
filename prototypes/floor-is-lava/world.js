/**
 * Floor is Lava — world building: rounded furniture, animated toon lava, pajama hero, room shell.
 * All meshes share a few materials; furniture pieces are built per level and disposed on rebuild.
 */
import { PAL, ROOMS } from './config.js';

/** Rounded box: a segmented box whose corners are pushed onto spheres of radius r. */
export function roundedBox(THREE, w, h, d, r, seg = 3) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const p = g.attributes.position, v = new THREE.Vector3(), inner = new THREE.Vector3();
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
        vec2 p = vW * 0.35;
        float a = n(p + vec2(t*0.25, t*0.1)) * 0.6 + n(p*2.3 - vec2(t*0.2, -t*0.3)) * 0.4;
        float band = smoothstep(0.66, 0.69, a) * 0.8 + smoothstep(0.8, 0.82, a) * 0.5;
        vec3 deep = vec3(0.86, 0.18, 0.12), mid = vec3(1.0, 0.36, 0.21), hot = vec3(1.0, 0.78, 0.24);
        vec3 c = mix(deep, mid, smoothstep(0.4, 0.65, a));
        c = mix(c, hot, clamp(band, 0.0, 1.0));
        c *= 0.95 + 0.05 * sin(t * 3.0);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 90, 1, 1), mat);
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** Shared materials (kept small; Lambert for the mobile budget). */
export function makeMaterials(THREE) {
  const cache = new Map();
  return (color) => {
    if (!cache.has(color)) cache.set(color, new THREE.MeshLambertMaterial({ color }));
    return cache.get(color);
  };
}

/**
 * One furniture piece whose walkable top is at plat.top; returns a Group.
 * kind: rug (start), cushion, sofa, bed, stool, books, toybox, goal.
 */
export function makeFurniture(THREE, mat, plat) {
  const g = new THREE.Group();
  const { w, d, top, kind, color } = plat;
  const add = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  const base = top - 0.35;
  if (kind === 'books') {
    const n = Math.max(2, Math.round(top / 0.45));
    const cols = [PAL.coral, PAL.blue, PAL.mint, PAL.gold, PAL.pink];
    for (let i = 0; i < n; i++) {
      const hgt = top / n;
      const m = add(roundedBox(THREE, w * (0.92 + (i % 2) * 0.06), hgt * 0.96, d * 0.9, 0.06, 2), cols[i % cols.length], 0, hgt * (i + 0.5), 0);
      m.rotation.y = (i % 3 - 1) * 0.06;
    }
    add(roundedBox(THREE, w, 1.3, d, 0.1), PAL.wood, 0, -0.62, 0);
  } else if (kind === 'stool') {
    add(roundedBox(THREE, w, 0.35, d, 0.14), color, 0, top - 0.175, 0);
    const leg = new THREE.CylinderGeometry(0.09, 0.07, base + 1.2, 8);
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) add(leg, PAL.wood, sx * (w / 2 - 0.2), (base - 1.2) / 2, sz * (d / 2 - 0.2));
  } else if (kind === 'toybox') {
    add(roundedBox(THREE, w, base + 1.2, d, 0.12), color, 0, (base - 1.2) / 2, 0);
    add(roundedBox(THREE, w * 1.04, 0.35, d * 1.04, 0.12), PAL.gold, 0, top - 0.175, 0);
    add(new THREE.SphereGeometry(0.16, 10, 8), PAL.coral, w / 2 - 0.25, top + 0.08, d / 2 - 0.25);
  } else {
    // cushion, sofa, bed, rug, goal: a soft rounded block with a plump top cushion.
    add(roundedBox(THREE, w, base + 1.2, d, 0.18), kind === 'bed' ? PAL.wood : color, 0, (base - 1.2) / 2, 0);
    add(roundedBox(THREE, w * 0.96, 0.38, d * 0.96, 0.17), kind === 'bed' ? PAL.cream : color, 0, top - 0.19, 0).scale.y = 1;
    if (kind === 'sofa') add(roundedBox(THREE, w, 0.9, 0.4, 0.18), color, 0, top + 0.2, d / 2 + 0.05);
    if (kind === 'bed') add(roundedBox(THREE, w * 0.6, 0.25, 0.5, 0.12), PAL.pink, 0, top + 0.1, d / 2 - 0.4);
    if (kind === 'goal') add(new THREE.CylinderGeometry(w * 0.45, w * 0.48, 0.08, 24), PAL.cream, 0, top + 0.03, 0);
  }
  g.position.set(plat.x, 0, plat.z);
  return g;
}

/** Room shell behind the play path: back wall with a window, a lamp glow, string lights. */
export function makeRoom(THREE, mat, roomIdx, zEnd) {
  const room = ROOMS[roomIdx];
  const g = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(70, 26), mat(room.wall));
  wall.position.set(0, 8, zEnd - 9); g.add(wall);
  const win = new THREE.Mesh(roundedBox(THREE, 6, 5, 0.3, 0.3), mat(0x1b1640));
  win.position.set(-6, 9, zEnd - 8.8); g.add(win);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: 0xfff1c9 }));
  moon.position.set(-5, 10, zEnd - 8.6); g.add(moon);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd36b }), 24);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 24; i++) {
    const x = -18 + i * 1.6;
    m4.makeTranslation(x, 14 - Math.abs(Math.sin(i * 0.4)) * 1.2, zEnd - 8.7);
    bulbs.setMatrixAt(i, m4);
  }
  g.add(bulbs);
  return g;
}

/** Pajama hero: chubby body, hooded head with ears, eyes that blink, little feet. */
export function makeHero(THREE, mat) {
  const hero = new THREE.Group();
  const rig = new THREE.Group(); hero.add(rig);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.38, 6, 14), mat(PAL.blue));
  body.position.y = 0.55; rig.add(body);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), mat(PAL.cream));
  belly.scale.set(1, 1.1, 0.5); belly.position.set(0, 0.5, 0.2); rig.add(belly);
  const head = new THREE.Group(); head.position.y = 1.15; rig.add(head);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), mat(PAL.blue)); head.add(hood);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), mat(PAL.cream));
  face.position.z = 0.12; face.scale.z = 0.8; head.add(face);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 10), mat(PAL.blue));
    ear.position.set(s * 0.2, 0.32, 0); ear.rotation.z = -s * 0.35; head.add(ear);
  }
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat(0x1b1640));
    e.position.set(s * 0.1, 0.03, 0.37); head.add(e); eyes.push(e);
  }
  const blush = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(PAL.pink));
  blush.position.set(0.17, -0.06, 0.33); head.add(blush);
  const blush2 = blush.clone(); blush2.position.x = -0.17; head.add(blush2);
  const feet = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(PAL.cream));
    f.scale.set(1, 0.6, 1.3); f.position.set(s * 0.16, 0.08, 0.04); rig.add(f); feet.push(f);
  }
  return { hero, rig, head, eyes, feet };
}
