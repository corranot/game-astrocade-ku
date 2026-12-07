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
    const m = new T.MeshStandardMaterial({ map: o.map || null, roughness: o.rough ?? 0.78, metalness: o.metal ?? 0, envMap: o.env || null, envMapIntensity: o.envI ?? 0.6, color: o.color || 0xffffff });
    const U = this.uniforms, mode = this.mode;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vMaskUv; uniform vec2 uUvScale;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMaskUv = uv / uUvScale;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vMaskUv; uniform sampler2D uMask; uniform sampler2D uGrime; uniform float uGrimeRep; uniform vec3 uPaint; uniform float uSheen; uniform vec3 uDirtTint;
float scClean; float scWet;`).replace('#include <map_fragment>', `#include <map_fragment>
{
  vec2 mk = texture2D(uMask, vMaskUv).rg;
  vec3 gr = texture2D(uGrime, vMaskUv * uGrimeRep).rgb;
  float n = dot(gr, vec3(0.333));
  float th = 0.18 + n * 0.62;
  ${mode === 'paint' ? `scClean = smoothstep(th - 0.06, th + 0.06, mk.r);
  scWet = mk.g * scClean * uSheen;` : `scClean = smoothstep(th - 0.14, th + 0.14, mk.r);
  float scEdge = 4.0 * scClean * (1.0 - scClean);
  scWet = max(mk.g * scClean * uSheen, scEdge * 0.75);`}
  ${mode === 'paint'
    ? 'vec3 painted = uPaint * (0.78 + 0.32 * dot(diffuseColor.rgb, vec3(0.333)));\n  vec3 raw = diffuseColor.rgb * uDirtTint;\n  diffuseColor.rgb = mix(raw, painted, scClean);'
    : `float mossM = smoothstep(0.02, 0.14, gr.g - gr.r);
  vec3 tint = mix(vec3(0.78, 0.58, 0.38), vec3(0.48, 0.70, 0.28), mossM);
  vec3 dirt = diffuseColor.rgb * tint * (0.68 + 0.45 * n) * uDirtTint;
  diffuseColor.rgb = mix(dirt, diffuseColor.rgb, scClean) * (1.0 - scWet * 0.2);`}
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
      : new T.MeshStandardMaterial({ map: o.map || null, roughness: o.rough ?? 0.78, metalness: o.metal ?? 0, envMap: o.env || null, envMapIntensity: o.envI ?? 0.6, color: o.color || 0xffffff });
    if (this.plain) this.plain.dispose(); // a speedrun reset -> simplify() cycle never leaks the previous plain material
    toLite(plain); for (const ms of this.meshes) ms.material = plain; // keep pure Early-Z opaque shading (no fragment discard)
    this.plain = plain; this.simple = true;
  }
  /** Frees the GPU side: mask texture, shader material and the plain material. */
  dispose() {
    this.mask.dispose(); this.material.dispose();
    if (this.plain) { this.plain.dispose(); this.plain = null; }
  }
}
