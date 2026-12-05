// Unit & upload-set integration tests for the shared AAA Studio Craft Kit (tools/kit/*.js).
// Runs in pure Node (no browser required). Usage: node --test tools/kit/kit.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import {
  QUALITY_PRESETS,
  AdaptiveQuality,
  resolveToneMapping,
  setupStylizedWorld,
  updateShadowCadence,
  createMsaaRenderTarget,
  prewarmScene,
  applyAlphaToCoverage,
  createToonGradientMap,
  createInvertedHullOutline,
  addStylizedSurface,
  relativeLuminance,
  contrastRatio,
  checkValueHierarchy,
} from './render-preset.js';

import {
  clamp01,
  lerp,
  easeOutExpo,
  pulseEnvelope,
  createSeededRng,
  collectCrossedCues,
  SecondOrderSpring,
  SecondOrderSpring3,
  JuiceDirector,
  applySquashStretch,
  InstancedBurstPool,
  ShockwaveRingPool,
  spawnImpact5Beat,
  CinematicBeatQueue,
} from './fx-juice.js';

import {
  ICON_PATHS,
  buildHudStylesheet,
  makeNineSliceDataUri,
  formatToastHtml,
  createTactileButton,
  truncateGraphemes,
  fitCanvasText,
  ToastMerger,
} from './hud-tactile.js';

import {
  PENTATONIC_SEMITONES,
  comboPitchRate,
  SFX_PRESETS,
  zzfxSamples,
  StudioAudioEngine,
  triggerOptionalHaptic,
} from './audio-synth.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');

/** Minimal Three.js mock for headless Node verification (no WebGL context required). */
function makeMockThree() {
  class Vec3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    setScalar(s) { return this.set(s, s, s); }
  }
  class Color {
    constructor(hex = 0) { this._hex = hex; }
    setHex(h) { this._hex = h; return this; }
    getHex() { return this._hex; }
  }
  class Mat4 {
    makeScale() { return this; }
  }
  class Obj3D {
    constructor() {
      this.position = new Vec3();
      this.rotation = new Vec3();
      this.scale = new Vec3(1, 1, 1);
      this.matrix = new Mat4();
      this.visible = true;
      this.frustumCulled = true;
      this.children = [];
      this.parent = null;
    }
    add(...items) {
      for (const it of items) { it.parent = this; this.children.push(it); }
    }
    remove(it) {
      const i = this.children.indexOf(it);
      if (i >= 0) this.children.splice(i, 1);
      it.parent = null;
    }
    traverse(fn) { fn(this); for (const c of this.children) c.traverse(fn); }
    updateMatrix() {}
  }
  class Geo {
    rotateX() { return this; }
    dispose() { this.disposed = true; }
  }
  class Mat {
    constructor(opts = {}) { Object.assign(this, opts); this.emissive = new Color(0); this.emissiveIntensity = 1; }
    dispose() { this.disposed = true; }
  }
  class InstancedMesh extends Obj3D {
    constructor(geo, mat, count) {
      super();
      this.geometry = geo; this.material = mat; this.count = count;
      this.instanceMatrix = { setUsage() {}, needsUpdate: false };
      this.instanceColor = { needsUpdate: false };
      this.matrices = new Array(count);
      this.colors = new Array(count);
    }
    setMatrixAt(i, m) { this.matrices[i] = m; }
    setColorAt(i, c) { this.colors[i] = c.getHex(); }
  }
  return {
    SRGBColorSpace: 'srgb',
    NeutralToneMapping: 7,
    AgXToneMapping: 6,
    ACESFilmicToneMapping: 4,
    PCFShadowMap: 1,
    HalfFloatType: 1016,
    RGBAFormat: 1023,
    NearestFilter: 1003,
    BackSide: 1,
    AdditiveBlending: 2,
    NormalBlending: 1,
    DynamicDrawUsage: 35048,
    Vector3: Vec3,
    Color,
    Matrix4: Mat4,
    Object3D: Obj3D,
    Scene: Obj3D,
    HemisphereLight: class extends Obj3D { constructor(s, g, i) { super(); this.s = s; this.g = g; this.intensity = i; } },
    DirectionalLight: class extends Obj3D {
      constructor(c, i) {
        super(); this.c = c; this.intensity = i;
        this.shadow = { mapSize: { set(w, h) { this.w = w; this.h = h; } }, camera: {} };
      }
    },
    FogExp2: class { constructor(c, d) { this.c = c; this.density = d; } },
    WebGLRenderTarget: class { constructor(w, h, o) { this.width = w; this.height = h; this.options = o; } },
    DataTexture: class { constructor(d, w, h, f) { this.data = d; this.w = w; this.h = h; this.format = f; } },
    MeshBasicMaterial: Mat,
    ShaderMaterial: Mat,
    OctahedronGeometry: Geo,
    PlaneGeometry: Geo,
    Mesh: class extends Obj3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } },
    InstancedMesh,
  };
}

test('render-preset: AdaptiveQuality downgrades on sustained slow frames and upgrades on fast frames', () => {
  const changes = [];
  const aq = new AdaptiveQuality({ initialTier: 'high', downgradeMs: 22, upgradeMs: 14, downgradeWindowSec: 0.4, upgradeWindowSec: 0.4, onChange: (t) => changes.push(t.name) });
  assert.equal(aq.getTier().name, 'high');
  for (let i = 0; i < 30; i++) aq.recordFrame(0.030);
  assert.equal(aq.getTier().name, 'medium');
  for (let i = 0; i < 80; i++) aq.recordFrame(0.010);
  assert.equal(aq.getTier().name, 'high');
  assert.deepEqual(changes, ['medium', 'high']);
});

test('render-preset: setupStylizedWorld, MSAA target, prewarmScene, toon/rim/outline and luminance checks', async () => {
  const THREE = makeMockThree();
  const scene = new THREE.Scene();
  const hiddenMesh = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ map: { id: 'tex1' } }));
  hiddenMesh.visible = false;
  hiddenMesh.frustumCulled = true;
  scene.add(hiddenMesh);

  let compiledVisible = false;
  const inited = [];
  const renderer = {
    shadowMap: {},
    setPixelRatio(r) { this.dpr = r; },
    async compileAsync(sc) { sc.traverse((o) => { if (o === hiddenMesh) compiledVisible = o.visible && !o.frustumCulled; }); },
    initTexture(t) { inited.push(t.id); },
  };

  assert.equal(resolveToneMapping(THREE, 'neutral'), THREE.NeutralToneMapping);
  assert.equal(resolveToneMapping(THREE, 'agx'), THREE.AgXToneMapping);

  setupStylizedWorld(THREE, renderer, scene, { shadows: true, tier: QUALITY_PRESETS.high });
  assert.equal(renderer.outputColorSpace, 'srgb');
  assert.equal(renderer.toneMapping, THREE.NeutralToneMapping);
  assert.equal(renderer.toneMappingExposure, 0.96);
  assert.equal(renderer.shadowMap.autoUpdate, false);
  assert.equal(updateShadowCadence(renderer, 0, QUALITY_PRESETS.high), true);
  assert.equal(updateShadowCadence(renderer, 1, QUALITY_PRESETS.high), false);

  const rt = createMsaaRenderTarget(THREE, 360, 780);
  assert.equal(rt.options.samples, 4);

  const pre = await prewarmScene(THREE, renderer, scene, {});
  assert.equal(compiledVisible, true, 'hidden mesh must be forced visible during compileAsync');
  assert.equal(hiddenMesh.visible, false, 'visibility restored after prewarm');
  assert.equal(hiddenMesh.frustumCulled, true, 'frustumCulled restored after prewarm');
  assert.deepEqual(inited, ['tex1']);
  assert.ok(pre.meshCount >= 2);

  const mat = applyAlphaToCoverage(new THREE.MeshBasicMaterial());
  assert.equal(mat.alphaToCoverage, true);
  const toon = createToonGradientMap(THREE, 4);
  assert.equal(toon.minFilter, THREE.NearestFilter);
  const outline = createInvertedHullOutline(THREE, hiddenMesh, { thickness: 0.05 });
  assert.equal(outline.material.side, THREE.BackSide);
  const surf = addStylizedSurface(THREE, mat, { rim: true, wind: true });
  assert.equal(mat.customProgramCacheKey(), 'kit-surf-r1-w1');
  const fakeShader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <dithering_fragment>' };
  mat.onBeforeCompile(fakeShader);
  assert.match(fakeShader.vertexShader, /uWindTime/);
  assert.match(fakeShader.fragmentShader, /kitRim/);
  assert.ok(surf.uniforms.uRimColor);

  assert.ok(relativeLuminance([255, 255, 255]) > 0.99);
  assert.ok(contrastRatio([255, 255, 255], [0, 0, 0]) > 20);
  assert.equal(checkValueHierarchy([45, 55, 70], [110, 120, 130], [255, 230, 80]).ok, true);
  assert.equal(checkValueHierarchy([240, 240, 240], [235, 235, 235], [245, 245, 245]).ok, false);
});

test('fx-juice: springs converge stably, hit-stop freezes simDt, squash preserves volume, burst & cinematic pools work', () => {
  const rngA = createSeededRng(77), rngB = createSeededRng(77);
  assert.deepEqual([rngA(), rngA(), rngA()], [rngB(), rngB(), rngB()]);
  assert.equal(clamp01(2), 1);
  assert.equal(lerp(10, 20, 0.5), 15);
  assert.ok(easeOutExpo(0.5) > 0.95);
  assert.equal(pulseEnvelope(0.5, 0, 0.2, 0.8, 1), 1);
  assert.equal(collectCrossedCues([{ id: 'a', at: 0.1 }, { id: 'b', at: 0.3 }], 0.05, 0.15).length, 1);

  const sp = new SecondOrderSpring(4, 0.65, 1.0, 0);
  for (let i = 0; i < 120; i++) sp.step(1 / 60, 10);
  assert.ok(Math.abs(sp.getValue() - 10) < 0.05, `spring converged to ${sp.getValue()}`);
  // Must stay finite even under huge lag spike dt
  const spikeVal = sp.step(5.0, 10);
  assert.ok(Number.isFinite(spikeVal));

  const sp3 = new SecondOrderSpring3(4, 0.8, 0.5, 0, 0, 0);
  const p3 = sp3.step(1 / 60, 1, 2, 3);
  assert.ok(p3.z >= p3.y && p3.y >= p3.x);

  const THREE = makeMockThree();
  const scene = new THREE.Scene();
  const target = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial());
  target.material.emissive.setHex(0x112233);
  applySquashStretch(target, 1.44, 1);
  const vol = target.scale.x * target.scale.y * target.scale.z;
  assert.ok(Math.abs(vol - 1) < 1e-6, `volume preserved: ${vol}`);

  const juice = new JuiceDirector({ reducedMotion: false });
  const burstPool = new InstancedBurstPool(THREE, scene, { capacity: 32, seed: 12 });
  const ringPool = new ShockwaveRingPool(THREE, scene, { capacity: 4 });
  let sfxCalled = null;
  spawnImpact5Beat({ juice, burstPool, ringPool, audio: { playPreset: (n) => { sfxCalled = n; } } }, { x: 1, y: 0, z: 2 }, { targetMesh: target, hitStop: 0.06, trauma: 0.6, sfx: 'impact' });
  assert.equal(sfxCalled, 'impact');
  assert.equal(target.material.emissive.getHex(), 0xffffff);

  const f1 = juice.stepFrame(0.02);
  assert.equal(f1.simDt, 0, 'simDt frozen during hit-stop');
  assert.equal(f1.vfxDt, 0.02, 'vfxDt keeps running during hit-stop');
  assert.ok(Math.abs(f1.roll) > 0 || Math.abs(f1.offsetX) > 0 || Math.abs(f1.offsetY) > 0);
  for (let i = 0; i < 6; i++) juice.stepFrame(0.02);
  assert.equal(target.material.emissive.getHex(), 0x112233, 'emissive restored after flash');

  burstPool.update(0.02);
  assert.ok(burstPool.getActiveCount() > 0);
  ringPool.update(0.02);
  burstPool.dispose();
  ringPool.dispose();

  const cin = new CinematicBeatQueue({ cooldownSec: 1.0, maxVignette: 0.5 });
  assert.equal(cin.enqueue({ id: 'unlock', priority: 2, duration: 0.6, slowMo: 0.5 }), true);
  const cState = cin.step(0.2);
  assert.equal(cState.active, true);
  assert.ok(cState.vignetteAlpha <= 0.12 + 1e-6, 'vignette capped at 0.12 glare limit');
  assert.ok(cState.timeScale < 1);
  cin.reset();
  assert.equal(cin.step(0.016).active, false);
});

test('hud-tactile: CSS tokens, Indic room, 9-slice SVG, grapheme truncation, canvas fit, and toast/celebration queue', () => {
  const css = buildHudStylesheet();
  assert.match(css, /paint-order:\s*stroke fill/);
  assert.match(css, /font-variant-numeric:\s*tabular-nums/);
  assert.match(css, /width:\s*max-content/);
  assert.match(css, /:lang\(hi\)/);
  assert.match(css, /line-height:\s*1\.55/);
  assert.match(css, /@keyframes kitPopScale[\s\S]*scale:\s*0\.84/); // animates scale, never transform!
  assert.ok(Object.keys(ICON_PATHS).length >= 24);

  const nine = makeNineSliceDataUri();
  assert.match(nine, /^url\("data:image\/svg\+xml,/);

  // Devanagari cluster safety: 'चमकाओ' has 4 grapheme clusters (च, म, का, ओ) — must not split 'का' mid-matra
  const cut = truncateGraphemes('चमकाओ!', 4, 'hi');
  assert.equal(cut, 'चमका\u2026');

  // Canvas fit records telemetry and shrinks oversized titles
  globalThis.__kitCanvasBoxes = [];
  const fakeCtx = {
    font: '',
    measureText(s) {
      const px = parseInt(/\b(\d+)px\b/.exec(this.font)?.[1] || '16', 10);
      return { width: s.length * px * 0.65, actualBoundingBoxAscent: px * 0.85, actualBoundingBoxDescent: px * 0.25 };
    },
    strokeText() {},
    fillText() {},
  };
  const box = fitCanvasText(fakeCtx, 'SUNSET CARNIVAL', 120, 40, 140, 36, { id: 'gate-sign', maxPx: 32, minPx: 10, lang: 'en' });
  assert.ok(box.width <= 140, `fitted width ${box.width} <= 140`);
  assert.equal(globalThis.__kitCanvasBoxes.length, 1);
  delete globalThis.__kitCanvasBoxes;

  // ToastMerger merges simultaneous parts and serializes celebratory pops
  const tm = new ToastMerger();
  tm.pushPart('quest', 'Quest Done', 1.0, 2);
  tm.pushPart('coin', '+50 Coins', 0.5, 1);
  tm.pushCelebration('combo', 'Nice x3!', 0.5, 1);
  tm.pushCelebration('clear', 'Load Clear!', 0.8, 2);
  const s1 = tm.step(0.1);
  assert.deepEqual(s1.lines, ['Quest Done', '+50 Coins']);
  assert.equal(s1.celebration, 'Nice x3!');
  // A single large tab-resume lag spike clamps to 0.1s so active messages are not wiped in one frame
  const sSpike = tm.step(5.0);
  assert.deepEqual(sSpike.lines, ['Quest Done', '+50 Coins']);
  let s2 = sSpike;
  for (let i = 0; i < 4; i++) s2 = tm.step(0.1);
  assert.deepEqual(s2.lines, ['Quest Done']);
  assert.equal(s2.celebration, 'Load Clear!', 'second celebration waits for first to finish');

  // RTL-safe toast formatting isolates each part in <bdi>
  const html = formatToastHtml(['كومبو x4!', '+120 عملة']);
  assert.match(html, /<bdi class="kit-label">.*<\/bdi>.*<bdi class="kit-label">/);

  // createTactileButton enforces mandatory text label and never double-fires on lost-lift synthetic click
  assert.throws(() => createTactileButton({ icon: 'coin' }), /non-empty localized text label/);
  const listeners = new Map();
  const fakeDoc = {
    createElement() {
      return {
        type: '', className: '', id: '', innerHTML: '', disabled: false,
        classList: { add() {}, remove() {} },
        setAttribute() {},
        addEventListener(ev, fn) { listeners.set(ev, fn); },
      };
    },
  };
  let fired = 0;
  createTactileButton({ label: 'Play', icon: 'play', onPress: () => fired++ }, fakeDoc);
  listeners.get('pointerdown')({});
  if (listeners.has('click')) listeners.get('click')({ detail: 0 });
  assert.equal(fired, 1, 'pointerdown + synthetic lost-lift click must fire exactly once');
  assert.ok(listeners.has('keydown'), 'keyboard Enter/Space still supported');
});

test('audio-synth: deterministic bounded ZzFX samples, monotonic pentatonic ladder, voice cap, and BGM ducking', () => {
  assert.equal(PENTATONIC_SEMITONES.length, 9);
  for (let i = 1; i < PENTATONIC_SEMITONES.length; i++) {
    assert.ok(comboPitchRate(i) > comboPitchRate(i - 1));
  }
  const pcmA = zzfxSamples(SFX_PRESETS.coin, 22050, 123);
  const pcmB = zzfxSamples(SFX_PRESETS.coin, 22050, 123);
  assert.ok(pcmA.length > 500);
  assert.deepEqual(pcmA, pcmB);
  for (let i = 0; i < pcmA.length; i++) {
    assert.ok(Number.isFinite(pcmA[i]) && pcmA[i] >= -1 && pcmA[i] <= 1);
  }

  // Mock Web AudioContext to verify voice cap, ducking and ambience cleanly
  const ramps = [];
  class FakeAudioCtx {
    constructor() { this.sampleRate = 22050; this.currentTime = 1.0; this.state = 'running'; this.destination = {}; }
    createGain() {
      return {
        gain: { value: 1, setTargetAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime(v, t) { ramps.push([v, t]); } },
        connect() {}, disconnect() {},
      };
    }
    createDynamicsCompressor() { return { threshold: {}, ratio: {}, attack: {}, release: {}, connect() {} }; }
    createBiquadFilter() { return { type: '', frequency: {}, Q: {}, connect() {}, disconnect() {} }; }
    createBuffer(ch, len) { const arr = new Float32Array(len); return { getChannelData: () => arr }; }
    createBufferSource() { return { buffer: null, playbackRate: { value: 1 }, loop: false, connect() {}, disconnect() {}, start() {}, stop() {} }; }
    resume() { return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
    close() { return Promise.resolve(); }
  }
  const eng = new StudioAudioEngine({ AudioContext: FakeAudioCtx, maxVoices: 2, seed: 5 });
  assert.equal(eng.playCombo('coin', 0), true);
  assert.equal(eng.playCombo('coin', 1), true);
  assert.equal(eng.playCombo('coin', 2), false, 'voice limiter blocks 3rd voice above maxVoices=2');
  assert.equal(eng.duckBGM(0.35, 0.4), true);
  assert.equal(ramps[0][0], 0.4);
  assert.equal(eng.startAmbience('water', 0.14), true);
  eng.destroy();
  assert.equal(eng.getActiveVoices(), 0);
  assert.equal(triggerOptionalHaptic('tap'), false);
  const played = [];
  globalThis.lib = { haptics: { play: (p) => played.push(p) } };
  try {
    for (const k of ['tap', 'milestone', 'impact', 'bogus', 'warning']) assert.equal(triggerOptionalHaptic(k), true);
    assert.deepEqual(played, ['tap', 'success', 'thud', 'tap', 'warning'], 'only valid Astrocade presets reach lib.haptics.play');
  } finally { delete globalThis.lib; }
});

test('Astrocade upload-set & no-three-import pass cleanly with all shared kit modules copied into a game', () => {
  const gameDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-game-'));
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-upload-'));
  try {
    fs.writeFileSync(path.join(gameDir, 'index.html'), '<script type="module" src="./game.js"></script>\n');
    for (const f of ['render-preset.js', 'fx-juice.js', 'hud-tactile.js', 'audio-synth.js']) {
      fs.copyFileSync(path.join(ROOT, 'tools', 'kit', f), path.join(gameDir, f));
    }
    fs.writeFileSync(path.join(gameDir, 'game.js'), [
      '// PROTOTYPE - NOT FOR PRODUCTION',
      "import { setupStylizedWorld } from './render-preset.js';",
      "import { JuiceDirector } from './fx-juice.js';",
      "import { installHudTactileStyles } from './hud-tactile.js';",
      "import { StudioAudioEngine } from './audio-synth.js';",
      'window.run = () => ({ setupStylizedWorld, juice: new JuiceDirector(), installHudTactileStyles, audio: new StudioAudioEngine() });',
      '',
    ].join('\n'));

    execFileSync('node', [path.join(ROOT, 'tools', 'no-three-import.mjs'), gameDir], { stdio: 'pipe' });
    execFileSync('node', [path.join(ROOT, 'tools', 'lint-game.mjs'), gameDir], { stdio: 'pipe' });
    execFileSync('bash', [path.join(ROOT, 'tools', 'astrocade-upload-set.sh'), gameDir, outDir], { stdio: 'pipe' });

    for (const f of ['render-preset.js', 'fx-juice.js', 'hud-tactile.js', 'audio-synth.js', 'game.js']) {
      const shipped = fs.readFileSync(path.join(outDir, f), 'utf8');
      assert.ok(!shipped.includes('PROTOTYPE - NOT FOR PRODUCTION'), `${f} header stripped`);
    }
  } finally {
    fs.rmSync(gameDir, { recursive: true, force: true });
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});
