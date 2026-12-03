// PROTOTYPE - NOT FOR PRODUCTION
// HoloPop Card Shop: the 2.5D stage. One perspective camera looks at a painted shop counter; the world unit is one
// pixel of a 720-wide portrait frame, so layout reads like a 2D design while cards tilt and part in real 3D.
// Layers (renderOrder): painted shop 0, visitor 10, window sill re-drawn over the visitor's legs 20, showcase 30,
// play area 40+, effects 100. Also owns: the living room (dust in the light, twinkling fairy lights, window glow),
// one pooled particle system, pooled shockwave rings and light rays, picking, adaptive resolution and camera beats.
// THREE is the global the page's library script sets (window.THREE), read only at call time.
import { texture } from './AssetBank.js';

const BG_AR = 940 / 1672;
const FOV = 30;
const TAN = Math.tan((FOV / 2) * Math.PI / 180);

function softDot() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,.75)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  // a four-point star glint on top
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = 'rgba(255,255,255,.9)';
  g.beginPath();
  g.moveTo(32, 2); g.lineTo(35, 29); g.lineTo(62, 32); g.lineTo(35, 35); g.lineTo(32, 62); g.lineTo(29, 35); g.lineTo(2, 32); g.lineTo(29, 29);
  g.closePath();
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function softTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.5, 'rgba(255,255,255,.4)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function ringTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 30, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,0)');
  r.addColorStop(0.72, 'rgba(255,255,255,.0)');
  r.addColorStop(0.86, 'rgba(255,255,255,1)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function raysTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  for (let i = 0; i < 18; i++) {
    g.rotate((Math.PI * 2) / 18);
    const gr = g.createLinearGradient(0, 0, 0, -128);
    gr.addColorStop(0, 'rgba(255,255,255,.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(-5, 0);
    g.lineTo(-14 - (i % 3) * 4, -128);
    g.lineTo(14 + (i % 3) * 4, -128);
    g.lineTo(5, 0);
    g.fill();
  }
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 128);
  r.addColorStop(0, 'rgba(255,255,255,.0)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  return new THREE.CanvasTexture(c);
}

/** Pooled additive particles: sparkles, confetti, coins and dust share one draw call. */
class Particles {
  constructor(n, map) {
    this.n = n;
    this.p = Array.from({ length: n }, () => ({ life: 0 }));
    this.cursor = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 4);
    this.size = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 4));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, scale: { value: 1 } },
      vertexShader: `attribute float size; attribute vec4 color; varying vec4 vC; uniform float scale;
        void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*scale/-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D map; varying vec4 vC; void main(){ vec4 t=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vC.rgb*t.rgb, t.a*vC.a); }`,
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 100;
  }
  /** Emits one particle; o: { x, y, z, vx, vy, life, size, color:[r,g,b], grav, drag, spin } */
  emit(o) {
    const q = this.p[this.cursor];
    this.cursor = (this.cursor + 1) % this.n;
    Object.assign(q, { x: 0, y: 0, z: 30, vx: 0, vy: 0, grav: 0, drag: 0.9, size: 18, life: 1, max: 1, color: [1, 1, 1], tw: 0 }, o);
    q.max = q.life;
  }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      const q = this.p[i];
      if (q.life <= 0) {
        this.col[i * 4 + 3] = 0;
        this.size[i] = 0;
        continue;
      }
      q.life -= dt;
      const d = Math.pow(q.drag, dt * 60);
      q.vx *= d;
      q.vy = q.vy * d - q.grav * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      const k = Math.max(0, q.life / q.max);
      this.pos[i * 3] = q.x;
      this.pos[i * 3 + 1] = q.y;
      this.pos[i * 3 + 2] = q.z;
      const tw = q.tw ? 0.6 + 0.4 * Math.sin((q.max - q.life) * q.tw) : 1;
      this.col[i * 4] = q.color[0];
      this.col[i * 4 + 1] = q.color[1];
      this.col[i * 4 + 2] = q.color[2];
      this.col[i * 4 + 3] = Math.min(1, k * 2.5) * tw;
      this.size[i] = q.size * (0.5 + 0.5 * k);
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
    g.attributes.size.needsUpdate = true;
  }
}

const hex = (h) => {
  const c = new THREE.Color(h);
  return [c.r, c.g, c.b];
};

export class Stage {
  constructor(canvas, cfg) {
    this.cfg = cfg;
    this.canvas = canvas;
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.02;
    r.setClearColor(0x2a1240);
    this.r = r;
    this.scene = new THREE.Scene();
    this.layers = new Map();
    this.cam = new THREE.PerspectiveCamera(FOV, 9 / 16, 10, 20000);
    this.camBase = new THREE.Vector3();
    this.camFocus = { x: 0, y: 0, zoom: 1, k: 0 }; // k: 0 rest .. 1 framed
    this.shake = 0;
    this.dprMax = Math.min(window.devicePixelRatio || 1, cfg.quality.maxDpr);
    this.dpr = this.dprMax;
    this.ft = [];
    this.time = 0;
    this.FW = 720;
    this.FH = 1280;
    this.pickables = [];
    this.ray = new THREE.Raycaster();

    // painted shop
    const bgMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }); // transparent: every layer sorts in one list by renderOrder
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bgMat);
    this.bg.renderOrder = 0;
    this.layer(0).add(this.bg);
    // the lower part of the painting again, in front of the visitor: their legs disappear behind the sill
    this.sillY = 0.468;
    const sg = new THREE.PlaneGeometry(1, 1);
    this.sill = new THREE.Mesh(sg, bgMat.clone());
    this.sill.renderOrder = 20;
    this.layer(20).add(this.sill);
    texture('bg_shop2', (t) => {
      if (!t) return;
      t.anisotropy = 1;
      bgMat.map = t;
      bgMat.needsUpdate = true;
      const t2 = t.clone();
      t2.needsUpdate = true;
      t2.repeat.set(1, 1 - this.sillY);
      t2.offset.set(0, 0);
      this.sill.material.map = t2;
      this.sill.material.needsUpdate = true;
      this.bgReady = true;
    }, 1400);

    // visitor layer
    this.visitorGroup = new THREE.Group();
    this.visitorGroup.renderOrder = 10;
    this.scene.add(this.visitorGroup);

    // window glow and fairy lights
    const dot = softDot();
    this.dot = dot;
    this.soft = softTex();
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.soft, color: 0xffe7b0, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }));
    this.glow.renderOrder = 21;
    this.layer(21).add(this.glow);
    this.fairy = new Particles(44, dot);
    this.fairy.points.renderOrder = 22;
    this.layer(22).add(this.fairy.points);
    this.fairySeeds = [];
    this.fx = new Particles(cfg.quality.particles, dot);
    this.layer(100).add(this.fx.points);
    this.dust = new Particles(40, dot);
    this.dust.points.renderOrder = 23;
    this.layer(23).add(this.dust.points);

    // pooled shockwave rings and light rays
    const rt = ringTex();
    this.rings = Array.from({ length: 6 }, () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rt, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      m.renderOrder = 99;
      m.visible = false;
      m.userData = { t: 1, dur: 0.6, size: 300 };
      this.layer(99).add(m);
      return m;
    });
    const rays = raysTex();
    this.rays = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rays, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    this.rays.renderOrder = 35;
    this.rays.visible = false;
    this.raysOn = 0;
    this.layer(35).add(this.rays);

    this.resize();
  }

  /**
   * A draw layer. three.js sorts by the nearest Group's renderOrder first, so everything lives in a layer Group:
   * painted shop 0, visitor 10, sill 20, light 21-23, rays 35, showcase 30, play 40+, rings 99, particles 100.
   */
  layer(n) {
    if (!this.layers.has(n)) {
      const g = new THREE.Group();
      g.renderOrder = n;
      this.scene.add(g);
      this.layers.set(n, g);
    }
    return this.layers.get(n);
  }

  /** Bg-painting fractions (0..1 across, 0..1 down) to world coordinates. */
  bgPos(fx, fy) {
    return { x: (fx - 0.5) * this.bgW, y: (0.5 - fy) * this.FH };
  }
  /** Frame fractions (0..1 of the visible screen) to world coordinates. */
  framePos(fx, fy) {
    return { x: (fx - 0.5) * this.FW, y: (0.5 - fy) * this.FH };
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.vw = w;
    this.vh = h;
    this.FW = 720;
    this.FH = Math.max(1280, (720 * h) / w);
    this.cam.aspect = w / h;
    this.dist = this.FH / 2 / TAN;
    this.camBase.set(0, 0, this.dist);
    this.cam.position.copy(this.camBase);
    this.cam.near = this.dist * 0.2;
    this.cam.far = this.dist * 3;
    this.cam.updateProjectionMatrix();
    this.r.setPixelRatio(this.dpr);
    this.r.setSize(w, h, false);
    this.fx.mat.uniforms.scale.value = (h * this.dpr) / (2 * TAN); // world size -> device px at the play plane
    [this.fairy, this.dust].forEach((p) => (p.mat.uniforms.scale.value = this.fx.mat.uniforms.scale.value));
    // painting covers the frame (height-fit on tall phones, sides cropped)
    this.bgH = this.FH;
    this.bgW = Math.max(this.FW, this.FH * BG_AR);
    if (this.bgW > this.FH * BG_AR) this.bgH = this.bgW / BG_AR;
    this.bg.scale.set(this.bgW, this.bgH, 1);
    this.bg.position.set(0, 0, 0);
    const sh = this.bgH * (1 - this.sillY);
    this.sill.scale.set(this.bgW, sh, 1);
    this.sill.position.set(0, -this.bgH / 2 + sh / 2, 0);
    const wc = this.bgPos(0.53, 0.3);
    this.glow.position.set(wc.x, wc.y, 1);
    this.glow.scale.set(this.bgW * 0.7, this.FH * 0.45, 1);
    // fairy lights along the garland at the top of the painting and down the window frame
    this.fairySeeds = [];
    for (let i = 0; i < 44; i++) {
      let fx, fy;
      if (i < 24) {
        fx = 0.02 + (i / 23) * 0.96;
        fy = 0.012 + 0.02 * Math.sin(i * 1.7) + 0.012 * (i % 2);
      } else if (i < 34) {
        fx = 0.25 + 0.015 * Math.sin(i);
        fy = 0.05 + ((i - 24) / 9) * 0.42;
      } else {
        fx = 0.8 + 0.015 * Math.sin(i);
        fy = 0.05 + ((i - 34) / 9) * 0.45;
      }
      const p = this.bgPos(fx, fy);
      this.fairySeeds.push({ x: p.x, y: p.y, ph: Math.random() * 6.28, sp: 1.5 + Math.random() * 2 });
    }
  }

  // ---------- picking
  addPick(obj, data) {
    obj.userData.pick = data;
    this.pickables.push(obj);
  }
  removePick(obj) {
    this.pickables = this.pickables.filter((o) => o !== obj);
  }
  /** The top-most registered mesh under a screen point, or null. */
  pick(cx, cy) {
    const rect = this.canvas.getBoundingClientRect();
    const v = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(v, this.cam);
    const live = this.pickables.filter((o) => {
      let n = o;
      while (n) {
        if (!n.visible) return false;
        n = n.parent;
      }
      return true;
    });
    const hits = this.ray.intersectObjects(live, false);
    if (!hits.length) return null;
    hits.sort((a, b) => (b.object.userData.pick.order || 0) - (a.object.userData.pick.order || 0));
    return hits[0].object.userData.pick;
  }
  /** Screen point to world point on the z = 0 plane. */
  toWorld(cx, cy) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: ((cx - rect.left) / rect.width - 0.5) * this.FW, y: (0.5 - (cy - rect.top) / rect.height) * this.FH };
  }
  /** World point (z = 0) to CSS pixels inside the canvas. */
  toScreen(x, y) {
    return { x: (x / this.FW + 0.5) * this.vw, y: (0.5 - y / this.FH) * this.vh };
  }

  // ---------- effects
  burst(x, y, { n = 24, color = '#ffe28a', speed = 420, size = 26, life = 0.9, grav = 300, colors = null, z = 40 } = {}) {
    const k = this.cfg.quality.fxScale;
    const count = Math.round(n * k);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.65);
      this.fx.emit({ x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s + speed * 0.25, life: life * (0.6 + Math.random() * 0.5), size: size * (0.6 + Math.random() * 0.8), color: hex(colors ? colors[i % colors.length] : color), grav, drag: 0.93, tw: 18 });
    }
  }
  /** A rising column of glints, for the polish bench and the prism box. */
  glints(x, y, w, h, n = 3, color = '#fff6d0') {
    for (let i = 0; i < n; i++) this.fx.emit({ x: x + (Math.random() - 0.5) * w, y: y + (Math.random() - 0.5) * h, z: 45, vx: 0, vy: 40 + Math.random() * 60, life: 0.7, size: 14 + Math.random() * 14, color: hex(color), drag: 0.97, tw: 25 });
  }
  ring(x, y, size = 360, color = '#ffffff', dur = 0.6) {
    const m = this.rings.find((r) => r.userData.t >= 1) || this.rings[0];
    m.userData = { t: 0, dur, size };
    m.material.color.set(color);
    m.position.set(x, y, 50);
    m.visible = true;
  }
  /** Light rays behind a reveal; on > 0 fades them in for `on` seconds. */
  showRays(x, y, size, color, on = 1.6) {
    this.rays.position.set(x, y, -2);
    this.rays.scale.set(size, size, 1);
    this.rays.material.color.set(color);
    this.rays.visible = true;
    this.raysOn = on;
  }
  kick(amount = 1) {
    this.shake = Math.min(1.2, this.shake + amount);
  }
  /** Camera beat: frames a world point; k eases in and out (driven by the cinematic queue). */
  frame(x, y, zoom) {
    this.camFocus.x = x;
    this.camFocus.y = y;
    this.camFocus.zoom = zoom;
  }

  update(dt, rawDt) {
    this.time += dt;
    const t = this.time;
    // fairy lights twinkle
    const f = this.fairy;
    this.fairySeeds.forEach((s, i) => {
      const q = f.p[i];
      q.life = 1;
      q.max = 1;
      q.x = s.x;
      q.y = s.y;
      q.z = 2;
      q.vx = q.vy = q.grav = 0;
      q.drag = 1;
      q.size = 26 + 10 * Math.sin(t * s.sp + s.ph);
      q.color = [1, 0.82 + 0.1 * Math.sin(t + i), 0.5];
      q.tw = 0;
    });
    f.update(0);
    // dust drifting in the window light
    if (Math.random() < dt * 6) {
      const p = this.bgPos(0.3 + Math.random() * 0.5, 0.15 + Math.random() * 0.5);
      this.dust.emit({ x: p.x, y: p.y, z: 3, vx: (Math.random() - 0.5) * 12, vy: -6 + Math.random() * 10, life: 4 + Math.random() * 3, size: 6 + Math.random() * 7, color: [1, 0.92, 0.75], drag: 1, tw: 2 });
    }
    this.dust.update(dt);
    this.fx.update(dt);
    this.glow.material.opacity = 0.16 + 0.04 * Math.sin(t * 0.6);
    // rings
    this.rings.forEach((m) => {
      const u = m.userData;
      if (u.t >= 1) {
        m.visible = false;
        return;
      }
      u.t = Math.min(1, u.t + dt / u.dur);
      const e = 1 - Math.pow(1 - u.t, 3);
      m.scale.setScalar(u.size * (0.2 + 0.8 * e));
      m.material.opacity = 1 - u.t;
    });
    // rays
    if (this.rays.visible) {
      this.raysOn -= dt;
      this.rays.rotation.z += dt * 0.25;
      const target = this.raysOn > 0 ? 0.65 : 0;
      this.rays.material.opacity += (target - this.rays.material.opacity) * Math.min(1, dt * 5);
      if (this.raysOn <= 0 && this.rays.material.opacity < 0.02) this.rays.visible = false;
    }
    // camera: beat framing plus trauma shake
    const cf = this.camFocus;
    const k = cf.k;
    const z = this.dist / (1 + (cf.zoom - 1) * k);
    this.shake = Math.max(0, this.shake - rawDt * 2.2);
    const sh = this.shake * this.shake * 10;
    this.cam.position.set(cf.x * k + (Math.random() - 0.5) * sh, cf.y * k + (Math.random() - 0.5) * sh, z);
    this.cam.rotation.z = (Math.random() - 0.5) * sh * 0.002;
    // adaptive resolution: keep 60 fps on phones
    this.ft.push(rawDt);
    if (this.ft.length >= 90) {
      const avg = this.ft.reduce((a, b) => a + b, 0) / this.ft.length;
      this.ft.length = 0;
      if (avg > 1 / 50 && this.dpr > 1) {
        this.dpr = Math.max(1, this.dpr - 0.25);
        this.resize();
      } else if (avg < 1 / 58 && this.dpr < this.dprMax) {
        this.dpr = Math.min(this.dprMax, this.dpr + 0.25);
        this.resize();
      }
    }
  }

  render() {
    this.r.render(this.scene, this.cam);
  }

  dispose() {
    this.r.dispose();
  }
}
