// GPU side of a DirtGrid: an RG DataTexture (R = clean/paint, G = wetness) read by an injected MeshStandardMaterial.
// Wash mode: grime peels in organic streaks (threshold perturbed by grime luminance) to reveal the clean map, with a
// golden wet sheen that decays. Paint mode: rust/raw metal turns into lacquered colour. simplify() swaps to a plain
// material once the surface is finished and dry (one texture read per pixel instead of three).

import { toLite, hookCutaway } from './staticMerge.js';

export class DirtSurface {
  /**
   * @param {object} grid DirtGrid
   * @param {object} o {mode:'wash'|'paint', map, bump?, grime, grimeRepeat, mapRepeat, color?, rough?, metal?, env?}
   */
  constructor(grid, o) {
    const T = THREE; this.grid = grid; this.mode = o.mode || 'wash'; this.o = o;
    this.data = new Uint8Array(grid.w * grid.h * 2);
    this.mask = new T.DataTexture(this.data, grid.w, grid.h, T.RGFormat, T.UnsignedByteType);
    this.mask.magFilter = T.LinearFilter; this.mask.minFilter = T.LinearFilter; this.mask.needsUpdate = true;
    this.uniforms = {
      uMask: { value: this.mask }, uGrime: { value: o.grime }, uGrimeRep: { value: o.grimeRepeat || 4 },
      uPaint: { value: new T.Color(o.paintColor || '#ff5a5f') }, uSheen: { value: 1 }, uDirtTint: { value: new T.Color(o.dirtTint || '#ffffff') },
      uUvScale: { value: new T.Vector2(o.uvScaleX || 1, o.uvScaleY || 1) }, // a uniform, so every surface of a mode shares one program
    };
    const m = new T.MeshStandardMaterial({ map: o.map || null, bumpMap: o.bump || null, bumpScale: o.bump ? 1.2 : 0, roughness: o.rough ?? 0.78, metalness: o.metal ?? 0, envMap: o.env || null, envMapIntensity: o.envI ?? 0.6, color: o.color || 0xffffff });
    const U = this.uniforms, mode = this.mode;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMaskUv; uniform vec2 uUvScale;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMaskUv = uv / uUvScale;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vMaskUv; uniform sampler2D uMask; uniform sampler2D uGrime; uniform float uGrimeRep; uniform vec3 uPaint; uniform float uSheen; uniform vec3 uDirtTint;
float scClean; float scWet;
float scH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float scVn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(scH(i), scH(i + vec2(1.0, 0.0)), f.x), mix(scH(i + vec2(0.0, 1.0)), scH(i + vec2(1.0, 1.0)), f.x), f.y); }`).replace('#include <map_fragment>', `#include <map_fragment>
{
  vec2 mk = texture2D(uMask, vMaskUv).rg;
  vec3 gr = texture2D(uGrime, vMaskUv * uGrimeRep).rgb;
  float n = dot(gr, vec3(0.333));
  float th = 0.18 + n * 0.62;              // organic threshold from the grime's own pattern
  ${mode === 'paint' ? `scClean = smoothstep(th - 0.06, th + 0.06, mk.r);
  scWet = mk.g * scClean * uSheen;` : `vec3 gr2 = texture2D(uGrime, vMaskUv * uGrimeRep * 3.7 + 0.31).rgb;  // fine detail: leaves, soft edge jitter
  vec3 grL = texture2D(uGrime, vMaskUv * uGrimeRep * 0.31 + 0.17).rgb; // broad patches: moss vs mud
  float nn = clamp((sqrt(n) - 0.14) * 4.5, 0.0, 1.0);
  float n2 = clamp((sqrt(dot(gr2, vec3(0.333))) - 0.14) * 4.5, 0.0, 1.0);
  float nL = clamp((sqrt(dot(grL, vec3(0.333))) - 0.14) * 4.5, 0.0, 1.0);
  th += (n2 - 0.5) * 0.08;
  scClean = smoothstep(th - 0.15, th + 0.15, mk.r);  // soft, feathered reveal edge
  float scEdge = 4.0 * scClean * (1.0 - scClean);    // damp band where the water front is
  scWet = max(mk.g * scClean * uSheen, scEdge * 0.85);`}
  ${mode === 'paint'
    ? 'vec3 painted = uPaint * (0.78 + 0.32 * dot(diffuseColor.rgb, vec3(0.333)));\n  vec3 raw = diffuseColor.rgb * uDirtTint;\n  diffuseColor.rgb = mix(raw, painted, scClean);'
    : `vec2 wm = vMaskUv * uGrimeRep * 3.5;                                   // roughly metres across the slab
  float lum = dot(diffuseColor.rgb, vec3(0.333));
  float patchN = scVn(wm * 0.32) * 0.65 + scVn(wm * 0.9) * 0.35;
  float mossM = max(smoothstep(0.56, 0.72, patchN), (1.0 - smoothstep(0.04, 0.12, lum)) * 0.8); // moss patches + mortar joints
  float stain = scVn(wm * 1.7 + 5.3);
  vec3 tint = mix(vec3(0.86, 0.66, 0.42), vec3(0.50, 0.72, 0.26), mossM);  // mud brown / moss green, stones read through
  vec3 dirt = diffuseColor.rgb * tint * (0.74 + 0.4 * stain + 0.2 * nn); // stains: darker blotches, never black
  vec2 lc = wm * 2.4, ci = floor(lc); float lr = scH(ci);                 // fallen leaves, one chance per cell
  vec2 ld = lc - ci - 0.25 - 0.5 * vec2(scH(ci + 3.1), scH(ci + 7.7)); float la = lr * 6.283;
  ld = mat2(cos(la), -sin(la), sin(la), cos(la)) * ld;
  float leaf = step(0.55, lr) * (1.0 - smoothstep(0.7, 1.0, length(ld / vec2(0.24, 0.11))));
  dirt = mix(dirt, mix(vec3(0.95, 0.40, 0.08), vec3(0.88, 0.62, 0.12), scH(ci + 1.3)) * 0.85, leaf) * uDirtTint;
  diffuseColor.rgb = mix(dirt, diffuseColor.rgb, scClean) * (1.0 - scWet * 0.22); // wet stone is a touch darker`}
}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(${mode === 'paint' ? 'roughnessFactor' : '0.97'}, ${mode === 'paint' ? '0.28' : 'roughnessFactor'}, scClean);
roughnessFactor = mix(roughnessFactor, 0.1, scWet);`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
${mode === 'paint' ? 'metalnessFactor = mix(metalnessFactor, 0.15, scClean);' : ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vec3(1.0, 0.78, 0.45) * scWet * 0.10;`);
    };
    m.customProgramCacheKey = () => 'dirt-' + mode;
    this.material = m; this.meshes = []; this.simple = false;
    this.upload(true);
  }
  setPaint(hex) { this.uniforms.uPaint.value.set(hex); if (this.simple && this.mode === 'paint') for (const ms of this.meshes) ms.material.color.set(hex); }
  attach(mesh) { mesh.material = this.material; this.meshes.push(mesh); return mesh; }
  /** Pushes grid bytes to the GPU when they changed. */
  upload(force) {
    const g = this.grid; if (!g.dirty && !force) return;
    const d = this.data, c = g.cells, w = g.wet;
    for (let i = 0, n = c.length; i < n; i++) { d[i * 2] = c[i]; d[i * 2 + 1] = w[i]; }
    this.mask.needsUpdate = true; g.dirty = false;
  }
  /** Per frame: dry the sheen (1.8 s) and upload. */
  update(dt) { if (this.simple) return; this.grid.dry(dt / 1.8); this.upload(); }
  /** Resets to fully dirty (speedrun / derelict state). */
  reset() {
    const g = this.grid; g.cells.fill(0); for (let k = 0; k < g.cells.length; k++) if (!g.valid[k]) g.cells[k] = 255;
    g.wet.fill(0); g.cleanSum = 0; g.dirty = true; g.wetActive = 0;
    if (this.simple) { for (const ms of this.meshes) ms.material = this.material; this.simple = false; }
    this.upload(true);
  }
  /** Finished and dry: plain material with the clean look. */
  simplify() {
    if (this.simple) return; const T = THREE, o = this.o;
    const plain = this.mode === 'paint'
      ? new T.MeshStandardMaterial({ map: o.map || null, color: this.uniforms.uPaint.value.clone().multiplyScalar(0.95), roughness: 0.3, metalness: 0.15, envMap: o.env || null, envMapIntensity: o.envI ?? 0.6 })
      : new T.MeshStandardMaterial({ map: o.map || null, bumpMap: o.bump || null, bumpScale: o.bump ? 1.2 : 0, roughness: o.rough ?? 0.78, metalness: o.metal ?? 0, envMap: o.env || null, envMapIntensity: o.envI ?? 0.6, color: o.color || 0xffffff });
    if (this.plain) this.plain.dispose(); // a speedrun reset -> simplify() cycle never leaks the previous plain material
    toLite(plain); if (this.mode === 'paint') hookCutaway(plain); for (const ms of this.meshes) ms.material = plain;
    this.plain = plain; this.simple = true;
  }
  /** Frees the GPU side: mask texture, shader material and the plain material. */
  dispose() {
    this.mask.dispose(); this.material.dispose();
    if (this.plain) { this.plain.dispose(); this.plain = null; }
  }
}
