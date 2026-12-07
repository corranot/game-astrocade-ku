// Lights of the park: 180 chasing marquee bulbs in one InstancedMesh (arch 28, Ferris 72, carousel 48, station 32)
// with a matching additive halo batch, 500 twinkling stars, twin sweeping searchlights, and pooled 3D fireworks
// (rocket streak -> multicolour sphere burst -> falling crackle) with a sky flash. Each bulb group has its own power
// level so the 3.0 s power-up cascade can light the park wave by wave.

import { Particles } from './toolRig.js';
import { GEO } from './staticMerge.js';

const HUES = [[1, 0.78, 0.3], [1, 0.42, 0.45], [0.3, 0.95, 0.9], [1, 0.55, 0.9], [0.65, 0.5, 1], [0.5, 1, 0.6]];

export class NightLights {
  constructor(scene, mats, tex, world, ferris, carousel, coaster) {
    const T = THREE; this.world = world; this.ferris = ferris; this.carousel = carousel; this.coaster = coaster;
    this.N = 180; this.pos = new Float32Array(this.N * 3); this.power = { arch: 0, carousel: 0, ferris: 0, station: 0 }; this.night = 0; this.t = 0;
    this.group = new Uint8Array(this.N);
    world.archBulbs.forEach((p, i) => { this.pos.set(p, i * 3); this.group[i] = 0; });
    for (let i = 28; i < 100; i++) this.group[i] = 2;
    for (let i = 100; i < 148; i++) this.group[i] = 1;
    coaster.stationBulbs.forEach((p, i) => { this.pos.set(p, (148 + i) * 3); this.group[148 + i] = 3; });
    const bg = GEO.lite ? new T.SphereGeometry(0.075, 6, 4) : new T.SphereGeometry(0.075, 8, 6);
    this.bulbs = new T.InstancedMesh(bg, new T.MeshBasicMaterial({ toneMapped: false }), this.N); this.bulbs.frustumCulled = false;
    this.col = new T.Color(); for (let i = 0; i < this.N; i++) this.bulbs.setColorAt(i, this.col.setRGB(0.2, 0.18, 0.15));
    scene.add(this.bulbs);
    const hg = new T.BufferGeometry(); this.hCol = new Float32Array(this.N * 3);
    hg.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); hg.setAttribute('color', new T.BufferAttribute(this.hCol, 3).setUsage(T.DynamicDrawUsage));
    this.halo = new T.Points(hg, new T.PointsMaterial({ map: tex.glow, size: 0.75, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    this.halo.frustumCulled = false; scene.add(this.halo);
    // stars
    const sp = new Float32Array(500 * 3), sa = new Float32Array(500);
    for (let i = 0; i < 500; i++) {
      const u = Math.random() * 0.92 + 0.06, a = Math.random() * Math.PI * 2, r = 170, y = Math.pow(u, 0.7);
      sp[i * 3] = Math.cos(a) * Math.sqrt(1 - y * y) * r; sp[i * 3 + 1] = y * r; sp[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - y * y) * r; sa[i] = Math.random() * 6.28;
    }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('phase', new T.BufferAttribute(sa, 1));
    this.starMat = new T.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uN: { value: 0 }, uDpr: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: 'attribute float phase; uniform float uT; uniform float uDpr; varying float vA; void main(){ vA = 0.55 + 0.45 * sin(uT * 2.0 + phase * 7.0); vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = (1.8 + fract(phase) * 2.0) * uDpr; gl_Position = projectionMatrix * mv; gl_Position.z = gl_Position.w * 0.99998; }',
      fragmentShader: 'uniform float uN; varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float d = 1.0 - smoothstep(0.1, 0.5, length(c)); gl_FragColor = vec4(vec3(1.0, 0.96, 0.88) * vA, d * uN);\n#include <colorspace_fragment>\n}',
    });
    this.stars = new T.Points(sg, this.starMat); this.stars.frustumCulled = false; this.stars.visible = false; scene.add(this.stars);
    // searchlights: long additive cones from two bases behind the entrance
    const cg = new T.CylinderGeometry(3.2, 0.25, 46, 20, 1, true); cg.translate(0, 23, 0);
    const pa = cg.attributes.position, ca = new Float32Array(pa.count * 3); for (let i = 0; i < pa.count; i++) { const k = 1 - pa.getY(i) / 46; ca[i * 3] = ca[i * 3 + 1] = ca[i * 3 + 2] = k * k; } cg.setAttribute('color', new T.BufferAttribute(ca, 3));
    this.beamMat = new T.MeshBasicMaterial({ color: 0xbfd8ff, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, fog: false, forceSinglePass: true }); // additive: one pass, order-free
    this.beams = [[-13.5, 17.5, 0.0], [13.5, 17.5, 1.6]].map(([x, z, ph]) => { const m = new T.Mesh(cg, this.beamMat); m.position.set(x, 0.3, z); m.userData.ph = ph; m.frustumCulled = false; scene.add(m); return m; });
    this.beamFlare = 0;
    // fireworks (sky flash uses exposure + bright additive bursts — zero dynamic PointLight shader overhead!)
    this.fx = new Particles(scene, 750, true, tex.glow);
    this.rockets = []; this.autoT = 1.2; this.flash = 0; this.onEvent = null;
    this.light = { intensity: 0, position: new T.Vector3(0, 20, -6), color: new T.Color(0xffd0a0) };
    this._o = new T.Object3D(); this.ferrisSpokePulse = 0;
  }

  /** Launches one firework from (x, z); burst height ~16-24 m. */
  launch(x = (Math.random() - 0.5) * 22, z = -10 - Math.random() * 14) {
    if (this.rockets.length > 6) return;
    const h = 16 + Math.random() * 8, hue = HUES[(Math.random() * HUES.length) | 0];
    this.rockets.push({ x, y: 0.6, z, vy: 22, top: h, hue, alt: HUES[(Math.random() * HUES.length) | 0] });
    if (this.onEvent) this.onEvent('whistle', x, z);
  }

  update(dt, t, autoFire) {
    const T = THREE, o = this._o; this.t = t;
    // dynamic bulb anchors
    const n = this.night, lv = [this.power.arch, this.power.carousel, this.power.ferris, this.power.station];
    const anyPower = lv[0] > 0 || lv[1] > 0 || lv[2] > 0 || lv[3] > 0;
    // a dark park (rides still, bulbs unlit) after its first upload: no per-frame 180-bulb matrix/colour or halo uploads
    const idle = this._initDone && !anyPower && !this._hadPower;
    const first = !this._initDone;
    this._initDone = true; this._hadPower = anyPower;
    // throttle 180-bulb chase & GPU uploads to 30 Hz (imperceptible on chase lights, halves GPU upload work)
    const bulbTick = !idle && (first || (((this._bf = (this._bf || 0) + 1) & 1) === 1));
    if (bulbTick) {
      this.ferris.bulbAnchors(this.pos, 28); this.carousel.bulbAnchors(this.pos, 100);
      for (let i = 0; i < this.N; i++) {
        const g = this.group[i];
        if (first || g === 1 || g === 2) {
          o.position.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]); o.scale.setScalar(1); o.updateMatrix(); this.bulbs.setMatrixAt(i, o.matrix);
        }
        const p = lv[g];
        const wave = 0.5 + 0.5 * Math.sin(t * 5 - i * 0.55);
        const hue = g === 2 && n > 0.3 ? HUES[(i + Math.floor(t * 2)) % HUES.length] : g === 1 ? HUES[i % 2 ? 0 : 1] : HUES[0];
        const on = p * (0.55 + 0.45 * wave) * (1 + n * 0.65);
        const r = 0.22 * (1 - p) + hue[0] * on * 1.35, gg = 0.19 * (1 - p) + hue[1] * on * 1.35, b = 0.15 * (1 - p) + hue[2] * on * 1.35;
        this.bulbs.setColorAt(i, this.col.setRGB(r, gg, b));
        const hk = p * (0.24 + 0.62 * n) * (0.62 + 0.38 * wave);
        this.hCol[i * 3] = hue[0] * hk; this.hCol[i * 3 + 1] = hue[1] * hk; this.hCol[i * 3 + 2] = hue[2] * hk;
      }
      this.bulbs.instanceMatrix.needsUpdate = true; this.bulbs.instanceColor.needsUpdate = true;
      this.halo.geometry.attributes.position.needsUpdate = true; this.halo.geometry.attributes.color.needsUpdate = true;
    }
    // stars + searchlights
    this.stars.visible = n > 0.02; this.starMat.uniforms.uN.value = n; this.starMat.uniforms.uT.value = t;
    this.beamFlare = Math.max(0, this.beamFlare - dt * 0.35);
    const bo = Math.min(0.42, n * 0.3 + this.beamFlare * 0.22);
    this.beamMat.opacity = bo;
    for (const m of this.beams) { m.visible = bo > 0.01; const s = Math.sin(t * 0.35 * Math.PI * 2 * 0.5 + m.userData.ph) * 0.56; m.rotation.set(-0.35 + Math.cos(t * 0.3 + m.userData.ph) * 0.12, 0, s); }
    // fireworks
    if (autoFire) { this.autoT -= dt; if (this.autoT <= 0) { this.autoT = 3.5; this.launch(); } }
    for (let k = this.rockets.length - 1; k >= 0; k--) {
      const r = this.rockets[k]; r.y += r.vy * dt; r.vy = Math.max(6, r.vy - 9 * dt);
      this.fx.emit(r.x + (Math.random() - 0.5) * 0.1, r.y, r.z, (Math.random() - 0.5) * 0.4, -1.5, (Math.random() - 0.5) * 0.4, 0.5, 0.45, 1, 0.8, 0.5, 0, 1.5);
      if (r.y >= r.top) {
        this.rockets.splice(k, 1);
        const N = 70;
        for (let i = 0; i < N; i++) {
          const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), sp = 7 + Math.random() * 2.5, c = i % 4 === 0 ? r.alt : r.hue;
          this.fx.emit(r.x, r.y, r.z, Math.cos(a) * s * sp, u * sp, Math.sin(a) * s * sp, 1.6 + Math.random() * 0.7, 0.9, c[0] * 1.6, c[1] * 1.6, c[2] * 1.6, 3.2, 1.1, -0.4);
        }
        for (let i = 0; i < 14; i++) this.fx.emit(r.x, r.y, r.z, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 0.35, 2.2, 2, 1.8, 1.4, 0, 2, 1.5);
        this.flash = 1; this.light.position.set(r.x, r.y, r.z); this.light.color.setRGB(r.hue[0], r.hue[1], r.hue[2]);
        if (this.onEvent) this.onEvent('boom', r.x, r.z);
      }
    }
    this.flash = Math.max(0, this.flash - dt * 2.4); this.light.intensity = this.flash * 260;
    this.fx.update(dt);
  }
}

