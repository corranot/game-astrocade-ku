// PROTOTYPE - NOT FOR PRODUCTION
// Mow Mow Meadow: the small life around the lawn. Butterflies drift near Buzzy, birds cross the sky, a fish leaps
// from the pond and cloud shadows wander over the grass; nothing here touches the rules. THREE is read when the life is built.
import { paint, xf, merge, blob, mesh } from './kit.js';

/**
 * Builds the ambient life. Returns { update(dt, t, x, z), setCount(n), setDusk(on), setClouds(on), fishJump(x, z),
 * dispose() } where (x, z) is where Buzzy is.
 * `Cast` supplies the butterfly models; `n` butterflies and two birds are pooled and reused.
 */
export function createLife(world, Cast, n = 5) {
  const THREE = window.THREE, group = new THREE.Group(); world.scene.add(group);
  const kinds = ['butterfly', 'bluefly', 'moth', 'butterfly', 'bee', 'bluefly'], flies = [];
  for (let i = 0; i < n; i++) {
    const f = Cast.buildFriend(world, kinds[i % kinds.length]); f.group.scale.setScalar(0.8); group.add(f.group);
    flies.push({ f, a: i * 2.4, r: 3 + i * 1.3, h: 0.9 + (i % 3) * 0.5, sp: 0.35 + (i % 4) * 0.12, cx: 0, cz: 0, on: true });
  }
  const birdGeo = () => merge([paint(xf(blob(0.1, 1, 0.8, 2, 1), [0, 0, 0]), '#5a6a7a', '#8a9aa8'), paint(xf(blob(0.05, 1, 1, 1.2, 1), [0, 0.03, 0.2]), '#5a6a7a')]);
  const wingGeo = () => paint(xf(blob(0.2, 1, 0.08, 0.5, 1), [0.2, 0, 0]), '#6a7a8a', '#a8b6c2');
  const birds = [];
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group(), l = mesh(wingGeo(), world.M.matte, false), r = mesh(wingGeo(), world.M.matte, false); r.scale.x = -1;
    g.add(mesh(birdGeo(), world.M.matte, false), l, r); g.visible = false; group.add(g); birds.push({ g, l, r, t: 3 + i * 6, x: 0, z: 0, vx: 0, vz: 0, life: 0 });
  }
  // fireflies for the dusk district: a handful of warm points that drift near Buzzy
  const FN = 18, fpos = new Float32Array(FN * 3), fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  const fire = new THREE.Points(fgeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = 150.0 / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); gl_FragColor = vec4(vec3(1.0, 0.86, 0.4) * (a * a * 1.4 + step(d, 0.25) * 0.6), 1.0); }' })); fire.frustumCulled = false; fire.visible = false; group.add(fire);
  // one small fish, reused for every leap
  const fish = mesh(merge([paint(xf(blob(0.1, 0.7, 0.85, 1.8, 1), [0, 0, 0]), '#f08a4a', '#f8c27a'), paint(xf(blob(0.07, 0.25, 1, 0.9, 1), [0, 0, -0.2]), '#f08a4a', '#f8c27a')]), world.M.enamel, false); fish.visible = false; group.add(fish);
  const leap = { t: 9, x: 0, z: 0, a: 0 };
  // two soft cloud shadows that drift east over the lawn
  const cloudMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0.18 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uK; void main(){ vec2 p = vUv - 0.5; float a = smoothstep(0.5, 0.12, length(p)) * (0.75 + 0.25 * sin(p.x * 19.0) * sin(p.y * 13.0)); gl_FragColor = vec4(0.06, 0.16, 0.2, a * uK); }' });
  const cloudGeo = new THREE.PlaneGeometry(1, 1); cloudGeo.rotateX(-Math.PI / 2);
  const clouds = [0, 1].map((i) => { const m = new THREE.Mesh(cloudGeo, cloudMat); m.scale.set(15 + i * 5, 1, 9 + i * 3); m.renderOrder = 2; m.visible = false; m.userData = { dx: -14 + i * 22, dz: -6 + i * 9, sp: 0.55 + i * 0.2 }; group.add(m); return m; });
  let cloudsOn = false;
  return {
    /** Cloud shadows on or off (off at dusk and on the lightest quality level). */
    setClouds(on) { cloudsOn = on; for (const m of clouds) m.visible = on; },
    /** A fish leaps from the water at (x, z). */
    fishJump(x, z) { leap.t = 0; leap.x = x; leap.z = z; leap.a = Math.random() * 6.283; },
    /** Fireflies on or off (on in the dusk district). */
    setDusk(on) { fire.visible = on; },
    update(dt, t, x, z) {
      if (fire.visible) { for (let i = 0; i < FN; i++) { const a = i * 2.399, r = 2.5 + (i % 6) * 1.3; fpos[i * 3] = x + Math.cos(a + t * 0.11 * (1 + i % 3)) * r; fpos[i * 3 + 1] = 0.7 + (i % 4) * 0.35 + Math.sin(t * 0.9 + i) * 0.25; fpos[i * 3 + 2] = z - 1 + Math.sin(a * 1.7 + t * 0.09 * (1 + i % 2)) * r; } fgeo.attributes.position.needsUpdate = true; }
      if (leap.t < 0.8) { leap.t += dt; const k = leap.t / 0.8; fish.visible = k < 1; fish.position.set(leap.x + Math.sin(leap.a) * k * 0.7, Math.sin(k * Math.PI) * 0.7 - 0.08, leap.z + Math.cos(leap.a) * k * 0.7); fish.rotation.set((k - 0.5) * 2.6, leap.a, 0, 'YXZ'); }
      if (cloudsOn) for (const m of clouds) { const u = m.userData; u.dx += u.sp * dt; if (u.dx > 26) { u.dx = -26; u.dz = -10 + Math.random() * 16; } m.position.set(x + u.dx, 2.6, z + u.dz); }
      for (const b of flies) {
        if (!b.on) continue;
        b.cx += (x - b.cx) * Math.min(1, dt * 0.25); b.cz += (z - b.cz) * Math.min(1, dt * 0.25); b.a += dt * b.sp;
        const px = b.cx + Math.cos(b.a) * b.r + Math.sin(b.a * 2.7) * 0.8, pz = b.cz - 2 + Math.sin(b.a * 1.3) * b.r * 0.8;
        b.f.group.rotation.y = Math.atan2(px - b.f.group.position.x, pz - b.f.group.position.z);
        b.f.group.position.set(px, b.h + Math.sin(t * 2.2 + b.r) * 0.25, pz); b.f.update(t + b.r);
      }
      for (const b of birds) {
        b.t -= dt;
        if (b.life <= 0 && b.t <= 0) { const side = Math.random() < 0.5 ? -1 : 1; b.x = x - side * 16; b.z = z - 6 - Math.random() * 10; b.vx = side * (4.5 + Math.random() * 2); b.vz = (Math.random() - 0.5) * 1.5; b.life = 8; b.h = 4.5 + Math.random() * 2; b.g.visible = true; b.g.rotation.y = Math.atan2(b.vx, b.vz); }
        if (b.life > 0) {
          b.life -= dt; b.x += b.vx * dt; b.z += b.vz * dt; b.g.position.set(b.x, b.h + Math.sin(t * 1.7 + b.h) * 0.3, b.z);
          const f = Math.sin(t * 9 + b.h) * 0.7; b.l.rotation.z = f; b.r.rotation.z = -f;
          if (b.life <= 0) { b.g.visible = false; b.t = 7 + Math.random() * 9; }
        }
      }
    },
    /** Fewer butterflies on a slow device. */
    setCount(k) { flies.forEach((b, i) => { b.on = i < k; b.f.group.visible = b.on; }); },
    dispose() { world.scene.remove(group); group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); cloudMat.dispose(); },
  };
}
