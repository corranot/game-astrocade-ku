// HoloPop Card Shop: the 2.5D stage. One perspective camera looks at a painted shop counter; the world unit is one
// pixel of a 720-wide portrait frame, so layout reads like a 2D design while cards tilt and part in real 3D.
// Layers (renderOrder): painted shop 0, visitor 10, window sill re-drawn over the visitor's legs 20, showcase 30,
// play area 40+, effects 100. Also owns: the living room (dust in the light, twinkling fairy lights, window glow),
// one pooled particle system, pooled shockwave rings and light rays, picking, adaptive resolution and camera beats.
// THREE is the global the page's library script sets (window.THREE), read only at call time.
import { texture } from './AssetBank.js';
import { JuiceDirector } from './fx-juice.js';
import { resolveToneMapping } from './render-preset.js';

const BG_AR = 940 / 1672;
const FOV = 30;
const TAN = Math.tan((FOV / 2) * Math.PI / 180);
const LOW_GPU = /Mali-(4\d\d|T[678]\d\d|G3\d|G5[127]|G68|G7[12])\b|Adreno \(TM\) (3\d\d|4\d\d|5\d\d|61[02689]|620)\b|PowerVR|\bIMG\b|SwiftShader|llvmpipe|Mesa|Intel.*(HD|UHD|Iris)|Microsoft Basic/i;
const DEDICATED_GPU = /NVIDIA|GeForce|RTX|GTX|Quadro|Radeon RX|Radeon Pro|Apple M[1-9]/i;
function gpuName(gl) {
  try {
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    return String((ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || (gl && gl.getParameter(gl.RENDERER)) || '');
  } catch (e) { return ''; }
}
function detectTier(gl) {
  const gpu = gpuName(gl);
  if (gpu && LOW_GPU.test(gpu)) return 'low';
  const mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency;
  if ((mem !== undefined && mem <= 4) || (cores !== undefined && cores <= 4)) return 'low';
  const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '') || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820);
  if (!mobile && gpu && DEDICATED_GPU.test(gpu)) return 'high';
  return 'mid';
}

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

/** A thin foil shard: a bright sliver that flickers as it tumbles. */
function shardTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.translate(32, 32);
  g.rotate(0.6);
  const gr = g.createLinearGradient(-8, 0, 8, 0);
  gr.addColorStop(0, 'rgba(255,255,255,.2)');
  gr.addColorStop(0.5, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,.2)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, -26); g.lineTo(9, 0); g.lineTo(0, 26); g.lineTo(-9, 0);
  g.closePath();
  g.fill();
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
    const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
    r.debug.checkShaderErrors = false;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = resolveToneMapping(THREE, 'aces');
    r.toneMappingExposure = 0.96;
    r.setClearColor(0x2a1240);
    this.r = r;
    this.scene = new THREE.Scene();
    this.layers = new Map();
    this.cam = new THREE.PerspectiveCamera(FOV, 9 / 16, 10, 20000);
    this.camBase = new THREE.Vector3();
    this.camFocus = { x: 0, y: 0, zoom: 1, k: 0 }; // k: 0 rest .. 1 framed
    this.shake = 0;
    this.juice = new JuiceDirector({ maxTranslate: 16, maxRoll: 0.012, traumaDecay: 2.6 });
    this.hold = 0; // hit-stop seconds left
    this.focus = 0; // 0 sharp room .. 1 counter in focus (room blurred)
    // quality tiers: high (DPR up to the cap, room blur, card glows, full particles) and low (DPR 1, no blur or
    // glows, half the particles). A weak phone starts lower; slow frames step DPR down, then drop to low; steady fast
    // frames climb back.
    this.tier = detectTier(r.getContext());
    const weak = this.tier === 'low';
    const tierCap = this.tier === 'high' ? cfg.quality.maxDpr : this.tier === 'mid' ? Math.min(1.25, cfg.quality.maxDpr) : 1.0;
    this.dprMax = Math.min(window.devicePixelRatio || 1, tierCap);
    this.dpr = weak ? 1.0 : this.dprMax;
    this.low = weak;
    this._slowT = 0;
    this._crawlT = 0;
    this._playT = 0;
    this.fxBase = cfg.quality.fxScale;
    this.fastRuns = 0;
    this.frameMs = 0; // last measured average frame time, for QA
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
      // depth of field: one blurred copy of the painting, made once by down- and up-sampling
      const src = t.image;
      const small = document.createElement('canvas');
      small.width = 72;
      small.height = Math.round((72 * src.height) / src.width);
      small.getContext('2d').drawImage(src, 0, 0, small.width, small.height);
      const big = document.createElement('canvas');
      big.width = 288;
      big.height = Math.round((288 * src.height) / src.width);
      const bg2 = big.getContext('2d');
      bg2.imageSmoothingQuality = 'high';
      bg2.drawImage(small, 0, 0, big.width, big.height);
      const bt = new THREE.CanvasTexture(big);
      bt.colorSpace = t.colorSpace;
      this.blurBg.material.map = bt;
      this.blurBg.material.needsUpdate = true;
      const bt2 = bt.clone();
      bt2.needsUpdate = true;
      bt2.repeat.set(1, 1 - this.sillY);
      this.blurSill.material.map = bt2;
      this.blurSill.material.needsUpdate = true;
      this.bgReady = true;
    }, this.tier === 'high' ? 1400 : 1024, true);

    const blurMat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
    this.blurBg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blurMat());
    this.blurBg.renderOrder = 1;
    this.blurBg.visible = false;
    this.layer(1).add(this.blurBg);
    this.blurSill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), blurMat());
    this.blurSill.visible = false;
    this.layer(24).add(this.blurSill);
    // vignette: darker corners, never more than 0.12 (eye comfort)
    const vc = document.createElement('canvas');
    vc.width = vc.height = 128;
    const vg = vc.getContext('2d');
    const vr = vg.createRadialGradient(64, 64, 30, 64, 64, 92);
    vr.addColorStop(0, 'rgba(24,4,44,0)');
    vr.addColorStop(1, 'rgba(24,4,44,1)');
    vg.fillStyle = vr;
    vg.fillRect(0, 0, 128, 128);
    this.vig = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(vc), transparent: true, opacity: 0.08, depthTest: false, depthWrite: false, toneMapped: false }));
    this.layer(98).add(this.vig);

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
    this.shards = new Particles(90, shardTex());
    this.layer(100).add(this.shards.points);
    this.dust = new Particles(40, dot);
    this.dust.points.renderOrder = 23;
    this.layer(23).add(this.dust.points);
    if (this.low) this.setLow(true);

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
    [this.fairy, this.dust, this.shards].forEach((p) => (p.mat.uniforms.scale.value = this.fx.mat.uniforms.scale.value));
    // painting covers the frame (height-fit on tall phones, sides cropped)
    this.bgH = this.FH;
    this.bgW = Math.max(this.FW, this.FH * BG_AR);
    if (this.bgW > this.FH * BG_AR) this.bgH = this.bgW / BG_AR;
    this.bg.scale.set(this.bgW, this.bgH, 1);
    this.bg.position.set(0, 0, 0);
    const sh = this.bgH * (1 - this.sillY);
    this.sill.scale.set(this.bgW, sh, 1);
    this.sill.position.set(0, -this.bgH / 2 + sh / 2, 0);
    this.blurBg.scale.copy(this.bg.scale);
    this.blurSill.scale.copy(this.sill.scale);
    this.blurSill.position.copy(this.sill.position);
    this.vig.scale.set(this.FW * 1.08, this.FH * 1.08, 1);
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
  /** Foil shards: slivers that burst out, tumble (flicker) and fall. */
  shardBurst(x, y, { n = 40, colors = ['#ffffff'], speed = 560 } = {}) {
    const count = Math.round(n * this.cfg.quality.fxScale);
    for (let i = 0; i < count; i++) {
      const a = Math.PI * (0.1 + Math.random() * 0.8);
      const s = speed * (0.4 + Math.random() * 0.6);
      this.shards.emit({ x: x + (Math.random() - 0.5) * 120, y, z: 60, vx: Math.cos(a) * s * 1.2, vy: Math.sin(a) * s, life: 1 + Math.random() * 0.6, size: 30 + Math.random() * 26, color: hex(colors[i % colors.length]), grav: 900, drag: 0.95, tw: 20 + Math.random() * 20 });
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
  /** Camera trauma (0..1): a smooth harmonic shake that decays (squared, so small kicks stay gentle). */
  kick(amount = 1) {
    this.juice.triggerHit({ trauma: Math.min(0.9, amount * 0.8), hitStop: 0 });
  }
  /** An impact: shake plus a short hit-stop that freezes the world (not the effects or the camera). */
  impact(amount = 0.5, stop = 0.06) {
    this.kick(amount);
    this.hold = Math.max(this.hold, Math.min(0.1, stop));
  }
  /** World time scale for this frame (hit-stop). */
  get timeScale() {
    return this.hold > 0 ? 0.03 : 1;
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
      if (!q.color) q.color = [1, 0.82, 0.5]; q.color[0] = 1; q.color[1] = 0.82 + 0.1 * Math.sin(t + i); q.color[2] = 0.5;
      q.tw = 0;
    });
    f.update(0);
    // dust drifting in the window light
    if (Math.random() < dt * 6) {
      const p = this.bgPos(0.3 + Math.random() * 0.5, 0.15 + Math.random() * 0.5);
      this.dust.emit({ x: p.x, y: p.y, z: 3, vx: (Math.random() - 0.5) * 12, vy: -6 + Math.random() * 10, life: 4 + Math.random() * 3, size: 6 + Math.random() * 7, color: [1, 0.92, 0.75], drag: 1, tw: 2 });
    }
    this.dust.update(dt);
    const pdt = this.hold > 0 ? rawDt : dt; // effects keep moving through a hit-stop, slow down with slow motion
    this.fx.update(pdt);
    this.shards.update(pdt);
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
      const target = this.raysOn > 0 ? 0.5 : 0;
      this.rays.material.opacity += (target - this.rays.material.opacity) * Math.min(1, dt * 5);
      if (this.raysOn <= 0 && this.rays.material.opacity < 0.02) this.rays.visible = false;
    }
    // camera: beat framing plus trauma shake
    const cf = this.camFocus;
    const k = cf.k;
    const z = this.dist / (1 + (cf.zoom - 1) * k);
    this.hold = Math.max(0, this.hold - rawDt);
    const j = this.juice.stepFrame(rawDt);
    // a framed beat never pans past the painted backdrop: the offset is clamped so the zoomed view stays inside it
    const hh = z * TAN, hw = hh * (this.FW / this.FH);
    const lim = (v, m) => Math.max(-Math.max(0, m), Math.min(Math.max(0, m), v));
    this.cam.position.set(lim(cf.x * k, this.bgW / 2 - hw) + j.offsetX, lim(cf.y * k, this.bgH / 2 - hh) + j.offsetY, z);
    this.cam.rotation.z = j.roll;
    // depth of field and vignette follow the camera
    const fv = this.focus;
    this.blurBg.material.opacity = fv;
    this.blurSill.material.opacity = fv;
    this.blurBg.visible = this.blurSill.visible = fv > 0.01 && !!this.blurBg.material.map && !this.low;
    this.vig.position.set(this.cam.position.x, this.cam.position.y, 0);
    this.vig.material.opacity = 0.08 + 0.04 * k;
    // adaptive resolution: fast one-way step-down (zero-lag 3D standard: 0.5s boot / 1.2s play <50 FPS, emergency 0.9s <42 FPS)
    if (rawDt > 0 && rawDt <= 0.25) {
      const fps = 1 / rawDt;
      this._playT += rawDt;
      this.frameMs = this.frameMs ? this.frameMs * 0.9 + rawDt * 100 : rawDt * 1000;
      if (fps < 50) this._slowT += rawDt;
      else if (fps >= 56) this._slowT = 0;
      else this._slowT = Math.max(0, this._slowT - rawDt);
      this._crawlT = fps < 42 ? this._crawlT + rawDt : Math.max(0, this._crawlT - rawDt * 0.5);
      if (this._playT > 1.2 && this._crawlT >= 0.9 && this.dpr > 1) {
        this._crawlT = 0;
        this.dpr = 1;
        this.resize();
      } else if (this._slowT >= (this._playT < 4 ? 0.5 : 1.2)) {
        this._slowT = 0;
        if (!this.low) this.setLow(true);
        else if (this.dpr > 1) {
          this.dpr = 1;
          this.resize();
        }
      }
    }
  }

  /** Switches the low quality tier on or off (cards read `Card25D.lite` from the game loop). */
  setLow(on) {
    this.low = on;
    this.fastRuns = 0;
    this.cfg.quality.fxScale = on ? this.fxBase * 0.5 : this.fxBase;
    this.dust.points.visible = !on;
  }

  render() {
    this.r.render(this.scene, this.cam);
  }

  dispose() {
    this.pickables.length = 0;
    const freeMesh = (m) => {
      if (!m) return;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (m.material.map && m.material.map.isCanvasTexture) m.material.map.dispose();
        m.material.dispose();
      }
    };
    [this.bg, this.sill, this.blurBg, this.blurSill, this.vig, this.glow, this.rays, ...this.rings].forEach(freeMesh);
    [this.fairy, this.fx, this.shards, this.dust].forEach((p) => {
      if (!p) return;
      if (p.points && p.points.geometry) p.points.geometry.dispose();
      if (p.mat) {
        if (p.mat.uniforms && p.mat.uniforms.map && p.mat.uniforms.map.value && p.mat.uniforms.map.value.isCanvasTexture) p.mat.uniforms.map.value.dispose();
        p.mat.dispose();
      }
    });
    if (this.dot) this.dot.dispose();
    if (this.soft) this.soft.dispose();
    this.r.dispose();
    try { this.r.forceContextLoss(); } catch (e) { /* already lost */ }
  }
}
