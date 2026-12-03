// PROTOTYPE - NOT FOR PRODUCTION
// (this header line is dropped from the upload set; the copy in each game must stay byte-identical to tools/kit/render-preset.js)
// Shared stylized Three.js render preset: colour pipeline (Khronos PBR Neutral / AgX / ACES), adaptive mobile tiers,
// WebGL2 MSAA render targets, hitch-free shader pre-warm, procedural palette atlas, matcaps, toon ramps, inverted-hull
// outlines, NaN-safe Fresnel rim and vertex wind, fake contact shadows, 3D-to-icon baking, and 60-30-10 luminance checks.
// Never touches THREE at module top level: pass THREE into each helper so early module evaluation stays safe.

export const QUALITY_PRESETS = Object.freeze({
  high: Object.freeze({ name: 'high', maxDpr: 1.5, msaaSamples: 4, shadowCadence: 2, bloom: true, shadowMapSize: 1024 }),
  medium: Object.freeze({ name: 'medium', maxDpr: 1.25, msaaSamples: 2, shadowCadence: 3, bloom: false, shadowMapSize: 512 }),
  low: Object.freeze({ name: 'low', maxDpr: 1.0, msaaSamples: 0, shadowCadence: 0, bloom: false, shadowMapSize: 0 }),
});

const TIER_ORDER = ['low', 'medium', 'high'];

/** Rolling-window adaptive quality controller with hysteresis so mobile FPS stays near 60 without oscillating. */
export class AdaptiveQuality {
  constructor(opts = {}) {
    const start = opts.initialTier && QUALITY_PRESETS[opts.initialTier] ? opts.initialTier : 'high';
    this._tierIndex = TIER_ORDER.indexOf(start);
    this._downMs = opts.downgradeMs ?? 22;
    this._upMs = opts.upgradeMs ?? 14;
    this._downWindowSec = opts.downgradeWindowSec ?? 2.0;
    this._upWindowSec = opts.upgradeWindowSec ?? 5.0;
    this._onChange = typeof opts.onChange === 'function' ? opts.onChange : null;
    this._samples = new Float32Array(opts.sampleCount || 30);
    this._sampleIdx = 0;
    this._sampleFill = 0;
    this._badTime = 0;
    this._goodTime = 0;
  }

  getTier() {
    return QUALITY_PRESETS[TIER_ORDER[this._tierIndex]];
  }

  setTier(name) {
    const idx = TIER_ORDER.indexOf(name);
    if (idx < 0 || idx === this._tierIndex) return this.getTier();
    this._tierIndex = idx;
    this._badTime = 0;
    this._goodTime = 0;
    const tier = this.getTier();
    if (this._onChange) this._onChange(tier);
    return tier;
  }

  recordFrame(dtSec) {
    const dt = Math.min(Math.max(dtSec || 0, 0), 0.1);
    const ms = dt * 1000;
    this._samples[this._sampleIdx] = ms;
    this._sampleIdx = (this._sampleIdx + 1) % this._samples.length;
    if (this._sampleFill < this._samples.length) this._sampleFill++;
    if (this._sampleFill < 10) return this.getTier();

    let sum = 0;
    for (let i = 0; i < this._sampleFill; i++) sum += this._samples[i];
    const avgMs = sum / this._sampleFill;

    if (avgMs > this._downMs && this._tierIndex > 0) {
      this._badTime += dt;
      this._goodTime = 0;
      if (this._badTime >= this._downWindowSec) return this.setTier(TIER_ORDER[this._tierIndex - 1]);
    } else if (avgMs < this._upMs && this._tierIndex < TIER_ORDER.length - 1) {
      this._goodTime += dt;
      this._badTime = 0;
      if (this._goodTime >= this._upWindowSec) return this.setTier(TIER_ORDER[this._tierIndex + 1]);
    } else {
      this._badTime = Math.max(0, this._badTime - dt * 0.5);
      this._goodTime = Math.max(0, this._goodTime - dt * 0.5);
    }
    return this.getTier();
  }
}

/** Resolves Three.js tone mapping constant: Neutral default preserves casual saturation; AgX for emissives; ACES opt-in. */
export function resolveToneMapping(THREE, mode = 'neutral') {
  if (mode === 'agx' && THREE.AgXToneMapping !== undefined) return THREE.AgXToneMapping;
  if (mode === 'aces' && THREE.ACESFilmicToneMapping !== undefined) return THREE.ACESFilmicToneMapping;
  if (THREE.NeutralToneMapping !== undefined) return THREE.NeutralToneMapping;
  return THREE.ACESFilmicToneMapping ?? 0;
}

/**
 * Configures renderer colour pipeline, capped DPR, 3-point stylized rig (sky hemisphere + key sun), horizon fog,
 * and optional throttled PCFShadowMap. Exposure defaults to 0.96 to prevent highlight glare on mobile screens.
 */
export function setupStylizedWorld(THREE, renderer, scene, opts = {}) {
  const tier = opts.tier || QUALITY_PRESETS.high;
  const dpr = typeof globalThis.devicePixelRatio === 'number' ? globalThis.devicePixelRatio : 1;

  if (THREE.SRGBColorSpace !== undefined) renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = resolveToneMapping(THREE, opts.toneMapping || 'neutral');
  renderer.toneMappingExposure = opts.exposure ?? 0.96;
  if (typeof renderer.setPixelRatio === 'function') {
    renderer.setPixelRatio(Math.min(dpr, tier.maxDpr));
  }

  const enableShadows = Boolean(opts.shadows) && tier.shadowMapSize > 0;
  if (renderer.shadowMap) {
    renderer.shadowMap.enabled = enableShadows;
    if (THREE.PCFShadowMap !== undefined) renderer.shadowMap.type = THREE.PCFShadowMap;
    if (enableShadows && tier.shadowCadence > 1) renderer.shadowMap.autoUpdate = false;
  }

  const skyColor = opts.skyColor ?? 0x9bd4ff;
  const groundColor = opts.groundColor ?? 0x6b4c3b;
  const sunColor = opts.sunColor ?? 0xfff2da;
  const fogColor = opts.fogColor ?? 0xffdfbe;

  const hemi = new THREE.HemisphereLight(skyColor, groundColor, opts.hemiIntensity ?? 0.95);
  const sun = new THREE.DirectionalLight(sunColor, opts.sunIntensity ?? 1.75);
  const sp = opts.sunPos || [14, 24, 12];
  sun.position.set(sp[0], sp[1], sp[2]);

  if (enableShadows && sun.shadow) {
    sun.castShadow = true;
    const extent = opts.shadowExtent ?? 18;
    sun.shadow.mapSize.set(tier.shadowMapSize, tier.shadowMapSize);
    if (sun.shadow.camera) {
      sun.shadow.camera.left = -extent;
      sun.shadow.camera.right = extent;
      sun.shadow.camera.top = extent;
      sun.shadow.camera.bottom = -extent;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = opts.shadowFar ?? 64;
    }
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.025;
  }

  scene.add(hemi);
  scene.add(sun);
  scene.background = new THREE.Color(fogColor);
  if ((opts.fogDensity ?? 0.014) > 0) {
    scene.fog = new THREE.FogExp2(fogColor, opts.fogDensity ?? 0.014);
  }

  return { hemi, sun, tier };
}

/** Updates throttled shadow maps every N frames (2-3 frames on mobile cuts shadow GPU time in half). */
export function updateShadowCadence(renderer, frameIndex, tier = QUALITY_PRESETS.high) {
  if (!renderer || !renderer.shadowMap || !renderer.shadowMap.enabled) return false;
  const cadence = tier.shadowCadence || 0;
  if (cadence <= 0) return false;
  if (cadence === 1 || frameIndex % cadence === 0) {
    renderer.shadowMap.needsUpdate = true;
    return true;
  }
  return false;
}

/** Creates a WebGL2 MSAA render target so post-processing passes keep crisp edges instead of losing antialiasing. */
export function createMsaaRenderTarget(THREE, width, height, opts = {}) {
  const tier = opts.tier || QUALITY_PRESETS.high;
  const samples = opts.samples ?? tier.msaaSamples;
  return new THREE.WebGLRenderTarget(Math.max(1, width | 0), Math.max(1, height | 0), {
    type: opts.type ?? THREE.HalfFloatType,
    samples,
    depthBuffer: opts.depthBuffer ?? true,
    stencilBuffer: false,
  });
}

/**
 * Eliminates post-first-frame shader compile stutters: temporarily reveals hidden and frustum-culled meshes before
 * compileAsync/compile and uploads unique textures via initTexture, then restores every flag verbatim.
 */
export async function prewarmScene(THREE, renderer, scene, camera) {
  const saved = [];
  const textures = new Set();
  const collectTex = (mat) => {
    if (!mat) return;
    for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'matcap', 'gradientMap']) {
      if (mat[k]) textures.add(mat[k]);
    }
  };
  scene.traverse((obj) => {
    saved.push([obj, obj.visible, obj.frustumCulled]);
    obj.visible = true;
    obj.frustumCulled = false;
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(collectTex);
      else collectTex(obj.material);
    }
  });
  try {
    if (typeof renderer.compileAsync === 'function') {
      await renderer.compileAsync(scene, camera);
    } else if (typeof renderer.compile === 'function') {
      renderer.compile(scene, camera);
    }
    if (typeof renderer.initTexture === 'function') {
      for (const tex of textures) renderer.initTexture(tex);
    }
  } finally {
    for (const [obj, vis, culled] of saved) {
      obj.visible = vis;
      obj.frustumCulled = culled;
    }
  }
  return { meshCount: saved.length, textureCount: textures.size };
}

/** Enables MSAA alpha-to-coverage for foliage, grass and hair cutouts so thin edges stay crisp at phone sizes. */
export function applyAlphaToCoverage(material, alphaTest = 0.45) {
  material.alphaTest = alphaTest;
  material.alphaToCoverage = true;
  material.transparent = false;
  return material;
}

/**
 * Generates a vertical-gradient palette atlas texture (default 128x64) so hundreds of stylized meshes share one
 * material and one draw call while gaining subtle built-in vertical ambient occlusion from UV placement.
 */
export function createPaletteAtlasTexture(THREE, strips, opts = {}) {
  const list = Array.isArray(strips) && strips.length ? strips : [['#4a7c59', '#8fc0a9'], ['#d97706', '#fde68a']];
  const cellW = opts.cellWidth || 8;
  const h = opts.height || 64;
  const w = Math.max(cellW, list.length * cellW);
  const canvas = opts.canvas || (typeof document !== 'undefined' ? document.createElement('canvas') : null);
  if (!canvas) throw new Error('createPaletteAtlasTexture requires a canvas or DOM document');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < list.length; i++) {
    const entry = list[i];
    const bot = Array.isArray(entry) ? entry[0] : entry;
    const top = Array.isArray(entry) ? (entry[1] || entry[0]) : entry;
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, bot);
    grad.addColorStop(1, top);
    ctx.fillStyle = grad;
    ctx.fillRect(i * cellW, 0, cellW, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a 3-to-5 band toon gradient map with NearestFilter for clean stylized toy shading. */
export function createToonGradientMap(THREE, steps = 4) {
  const n = Math.max(2, Math.min(8, steps | 0));
  const data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const v = Math.round((i / (n - 1)) * 215 + 40);
    data[i * 4] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const MATCAP_PRESETS = Object.freeze({
  toy: { base: '#ff7b54', shadow: '#7c2d12', highlight: '#fff7ed', rim: '#fde68a', spec: 0.72 },
  ceramic: { base: '#e2e8f0', shadow: '#475569', highlight: '#ffffff', rim: '#bae6fd', spec: 0.9 },
  gold: { base: '#f59e0b', shadow: '#78350f', highlight: '#fef9c3', rim: '#fde047', spec: 0.95 },
  candy: { base: '#ec4899', shadow: '#831843', highlight: '#fdf2f8', rim: '#fbcfe8', spec: 0.85 },
  clay: { base: '#d6a47c', shadow: '#5c3a21', highlight: '#f5e1ce', rim: '#fed7aa', spec: 0.28 },
  ice: { base: '#38bdf8', shadow: '#0c4a6e', highlight: '#f0f9ff', rim: '#e0f2fe', spec: 0.88 },
});

/** Generates a procedural 128x128 MatCap texture at boot (zero external image files, zero lighting cost). */
export function createProceduralMatcap(THREE, presetOrOpts = 'toy') {
  const cfg = typeof presetOrOpts === 'string'
    ? (MATCAP_PRESETS[presetOrOpts] || MATCAP_PRESETS.toy)
    : { ...MATCAP_PRESETS.toy, ...presetOrOpts };
  const size = cfg.size || 128;
  const canvas = cfg.canvas || (typeof document !== 'undefined' ? document.createElement('canvas') : null);
  if (!canvas) throw new Error('createProceduralMatcap requires a canvas or DOM document');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const r = size * 0.5;

  // Base diffuse sphere gradient (top-left key light -> bottom-right shadow)
  const body = ctx.createRadialGradient(r * 0.68, r * 0.62, r * 0.08, r, r, r);
  body.addColorStop(0, cfg.highlight);
  body.addColorStop(0.42, cfg.base);
  body.addColorStop(1, cfg.shadow);
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, size, size);

  // Specular hotspot
  ctx.save();
  ctx.globalAlpha = cfg.spec ?? 0.7;
  const spec = ctx.createRadialGradient(r * 0.64, r * 0.54, 0, r * 0.64, r * 0.54, r * 0.34);
  spec.addColorStop(0, '#ffffff');
  spec.addColorStop(0.45, cfg.highlight);
  spec.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = spec;
  ctx.fillRect(0, 0, size, size);

  // Subtle coloured edge rim for silhouette separation
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = cfg.rim;
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.beginPath();
  ctx.arc(r, r, r * 0.93, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  if (THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a mobile-safe inverted-hull outline child mesh for heroes and primary pickups. */
export function createInvertedHullOutline(THREE, sourceMesh, opts = {}) {
  const mat = new THREE.MeshBasicMaterial({
    color: opts.color ?? 0x24150e,
    side: THREE.BackSide,
    depthWrite: true,
  });
  const outline = new THREE.Mesh(sourceMesh.geometry, mat);
  const s = 1 + (opts.thickness ?? 0.045);
  outline.scale.set(s, s, s);
  outline.name = `${sourceMesh.name || 'mesh'}_outline`;
  outline.castShadow = false;
  outline.receiveShadow = false;
  return outline;
}

/**
 * Injects NaN-safe mediump Fresnel rim lighting and optional GPU vertex wind into a Three.js standard/lambert/toon
 * material using a deterministic customProgramCacheKey to prevent shader variant explosion.
 */
export function addStylizedSurface(THREE, material, opts = {}) {
  const hasRim = opts.rim !== false;
  const hasWind = Boolean(opts.wind);
  const uniforms = {
    uRimColor: { value: new THREE.Color(opts.rimColor ?? 0xfff4d6) },
    uRimPower: { value: opts.rimPower ?? 3.0 },
    uRimStrength: { value: opts.rimStrength ?? 0.48 },
    uWindTime: { value: 0 },
    uWindAmp: { value: opts.windAmp ?? 0.14 },
    uWindFreq: { value: opts.windFreq ?? 1.8 },
  };
  const cacheTag = `kit-surf-r${hasRim ? 1 : 0}-w${hasWind ? 1 : 0}`;
  material.customProgramCacheKey = () => cacheTag;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    if (hasWind) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uWindTime;\nuniform float uWindAmp;\nuniform float uWindFreq;')
        .replace('#include <begin_vertex>', `
          #include <begin_vertex>
          float kitMask = clamp(uv.y, 0.0, 1.0);
          float kitWave = sin(uWindTime * uWindFreq + position.x * 0.7 + position.z * 0.5);
          transformed.x += kitWave * kitMask * uWindAmp;
          transformed.z += cos(uWindTime * (uWindFreq * 0.83) + position.z * 0.7) * kitMask * (uWindAmp * 0.6);
        `);
    }
    if (hasRim) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uRimColor;\nuniform float uRimPower;\nuniform float uRimStrength;')
        .replace('#include <dithering_fragment>', `
          vec3 kitView = normalize(vViewPosition + vec3(1e-5));
          vec3 kitNorm = normalize(normal + vec3(1e-5));
          float kitRim = pow(clamp(1.0 - max(dot(kitNorm, kitView), 0.0), 0.0, 1.0), uRimPower);
          gl_FragColor.rgb += uRimColor * kitRim * uRimStrength;
          #include <dithering_fragment>
        `);
    }
  };
  material.needsUpdate = true;
  return { material, uniforms };
}

/** Creates a stylized gradient sky dome shader whose horizon colour matches scene fog seamlessly. */
export function createGradientSky(THREE, opts = {}) {
  const geo = new THREE.SphereGeometry(opts.radius ?? 180, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(opts.topColor ?? 0x4ea8de) },
      uMid: { value: new THREE.Color(opts.midColor ?? 0xffc89a) },
      uBot: { value: new THREE.Color(opts.bottomColor ?? 0xffe4c4) },
    },
    vertexShader: 'varying vec3 vWorldDir;\nvoid main(){ vWorldDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      precision mediump float;
      uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBot;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, -1.0, 1.0);
        vec3 col = h >= 0.0 ? mix(uMid, uTop, pow(h, 0.55)) : mix(uMid, uBot, clamp(-h * 2.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(geo, mat);
  sky.frustumCulled = false;
  return sky;
}

/** Creates a cheap soft radial contact shadow plane for grounded mobile 3D objects (0 real-time shadow cost). */
export function createBlobShadow(THREE, opts = {}) {
  const size = opts.texSize || 64;
  const canvas = opts.canvas || (typeof document !== 'undefined' ? document.createElement('canvas') : null);
  if (!canvas) throw new Error('createBlobShadow requires a canvas or DOM document');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const r = size * 0.5;
  const grad = ctx.createRadialGradient(r, r, r * 0.1, r, r, r);
  grad.addColorStop(0, `rgba(18, 12, 24, ${opts.opacity ?? 0.42})`);
  grad.addColorStop(0.65, `rgba(18, 12, 24, ${(opts.opacity ?? 0.42) * 0.45})`);
  grad.addColorStop(1, 'rgba(18, 12, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(opts.radius ? opts.radius * 2 : 1.6, opts.radius ? opts.radius * 2 : 1.6), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = opts.yOffset ?? 0.02;
  return plane;
}

/** Creates a low-cost glare-safe additive halo sprite used as mobile bloom fallback on lamps, pickups and sparkles. */
export function createFakeGlowSprite(THREE, opts = {}) {
  const size = opts.texSize || 64;
  const canvas = opts.canvas || (typeof document !== 'undefined' ? document.createElement('canvas') : null);
  if (!canvas) throw new Error('createFakeGlowSprite requires a canvas or DOM document');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const r = size * 0.5;
  const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.32)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: opts.color ?? 0xffe082,
    transparent: true,
    opacity: Math.min(opts.opacity ?? 0.55, 0.72),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  const sc = opts.scale ?? 1.4;
  sprite.scale.set(sc, sc, 1);
  return sprite;
}

/**
 * Renders an actual in-game 3D model into a crisp transparent 128x128 icon canvas at boot so item icons match the
 * world's exact geometry and materials at zero downloaded image cost.
 */
export function renderModelIcon(THREE, renderer, object3D, opts = {}) {
  const size = opts.size || 128;
  const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true, stencilBuffer: false });
  const iconScene = new THREE.Scene();
  const clone = object3D.clone(true);

  const box = new THREE.Box3().setFromObject(clone);
  const center = box.getCenter(new THREE.Vector3());
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  clone.position.sub(center);
  if (opts.yaw) clone.rotation.y = opts.yaw;
  iconScene.add(clone);

  iconScene.add(new THREE.HemisphereLight(0xdbeafe, 0x7c5a44, 1.1));
  const key = new THREE.DirectionalLight(0xfff7e6, 1.9);
  key.position.set(3, 5, 4);
  const rim = new THREE.DirectionalLight(0xbfe3ff, 1.0);
  rim.position.set(-4, 2, -3);
  iconScene.add(key, rim);

  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  const dist = Math.max(1.2, (sphere.radius || 0.75) / Math.sin(THREE.MathUtils.degToRad(17)) * (opts.padding ?? 1.18));
  cam.position.set(dist * 0.35, dist * 0.32, dist * 0.9);
  cam.lookAt(0, 0, 0);

  const prevTarget = renderer.getRenderTarget();
  const prevAlpha = renderer.getClearAlpha ? renderer.getClearAlpha() : 1;
  const prevColor = new THREE.Color();
  if (renderer.getClearColor) renderer.getClearColor(prevColor);

  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(iconScene, cam);

  const pixels = new Uint8Array(size * size * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, size, size, pixels);

  renderer.setRenderTarget(prevTarget);
  renderer.setClearColor(prevColor, prevAlpha);
  rt.dispose();

  const canvas = opts.canvas || (typeof document !== 'undefined' ? document.createElement('canvas') : null);
  if (!canvas) return { width: size, height: size, pixels };
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    const srcRow = (size - 1 - y) * size * 4;
    const dstRow = y * size * 4;
    img.data.set(pixels.subarray(srcRow, srcRow + size * 4), dstRow);
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** WCAG 2.x relative luminance for an [r, g, b] 0..255 tuple. */
export function relativeLuminance(rgb) {
  const ch = (v) => {
    const s = Math.min(255, Math.max(0, v)) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2]);
}

/** WCAG contrast ratio between two [r, g, b] colours (range 1..21). */
export function contrastRatio(rgbA, rgbB) {
  const l1 = relativeLuminance(rgbA);
  const l2 = relativeLuminance(rgbB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

/** Verifies 60-30-10 grayscale value separation: interactive hero/target must stand out from backdrop and surface. */
export function checkValueHierarchy(bgRgb, playRgb, heroRgb, minHeroContrast = 2.2) {
  const heroVsBg = contrastRatio(heroRgb, bgRgb);
  const heroVsPlay = contrastRatio(heroRgb, playRgb);
  return {
    ok: heroVsBg >= minHeroContrast && heroVsPlay >= minHeroContrast,
    heroVsBg: Math.round(heroVsBg * 100) / 100,
    heroVsPlay: Math.round(heroVsPlay * 100) / 100,
  };
}
