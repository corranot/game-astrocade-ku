# Zero-Lag 3D Performance Architecture & Tech Stack `[STUDIO RULE]`

Reference architecture extracted from `Fix a Theme Park! Ride Coasters` (Astrocade private draft `01M8WHVSTR3R6PCPZWEMDFQ7QK`, version `01M97AVQ1NHSN69M48A4ETNSF6`, audited 7 Dec 2026). Every future 3D Astrocade game in this repository MUST adopt this performance stack and obey `.claude/rules/potato-perf.md` so mobile and potato-phone sessions lock smoothly without stutter or lag.

> Evidence boundary: Everything below is a `[STUDIO RULE]` / `[DESIGN CHOICE]` targeting the potato-phone budgets in `.claude/rules/potato-perf.md`. The only platform metric behind it is `[SEEN: FEED_GAME_FPS Optimal 40+, docs/astrocade-distribution-playbook.md §0.1]`.

---

## 1. Core Tech Stack & Zero-Block Boot

| Layer | Mandatory Pattern | Source Pattern (`Fix a Theme Park!`) |
|---|---|---|
| **3D Engine** | Three.js `r187` via `<script type="importmap">` + `<link rel="modulepreload">` (`three.module.min.js` & `three.core.min.js`) + `<link rel="preconnect">` to CDNs | `index.html` |
| **Fonts** | Non-blocking CSS (`media="print" onload="this.media='all'"`) with unicode-range subsets (`@fontsource`) | `index.html` |
| **PostFX** | Never imported at boot. Lazy-loaded (`window.loadFx`) ~1500 ms after splash hides, **only** if device tier enables bloom | `index.html`, `postFX.js`, `game.js` |
| **Audio** | Deferred past first paint & cloud save: BGM loaded ~900 ms after frame 1, SFX ~1400 ms after frame 1 | `game.js`, `audio.js` |
| **Procedural Textures** | Baked off-main-thread inside an inline Blob `Worker` using transferable `ArrayBuffer`s (`postMessage(r, buffers)`). Main thread creates neutral placeholder `DataTexture`s immediately and fills on resolve; `cancel()` terminates worker on `destroy()` | `proceduralPBR.js` |
| **Shader Warm-Up** | Set `renderer.debug.checkShaderErrors = false` during boot (avoids sync `getProgramInfoLog` stalls per shader), pre-upload canvas/mask textures via `renderer.initTexture(tx)`, and warm shaders via `renderer.compileAsync(scene, camera)` raced against a **900 ms** timeout cap | `game.js` |

---

## 2. WebGL Renderer & Shading Rules

1. **Lean WebGL Context (No MSAA):**
   ```js
   new THREE.WebGLRenderer({
     canvas,
     antialias: false,
     powerPreference: 'high-performance',
     alpha: false,
     stencil: false,
   });
   ```
   - `antialias: false` eliminates MSAA fillrate cost on mobile/laptop GPUs; crispness comes from DPR `1.0–1.5`.
   - `outputColorSpace = THREE.SRGBColorSpace`; tone mapping `THREE.AgXToneMapping ?? THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping`.
2. **Pure Early-Z Opaque Rendering:**
   - Avoid global fragment `discard` / alpha-test cutaway shaders on opaque scene meshes.
   - Dynamic custom-shader surfaces (e.g., grime/paint masks) MUST call a `simplify()` step once finished & dry to swap onto a plain single-texture opaque material.
3. **Manual Shadow Cadence:**
   - `renderer.shadowMap.autoUpdate = false`, `renderer.shadowMap.type = THREE.PCFShadowMap`.
   - Shadows enabled on `high` tier **only** (`512x512` map), refreshed every 4th frame (`frameCount % shadowEvery === 1`).
   - `mid` and `low` tiers boot with `shadows: false` (`shadowSize: 0`). Never repeatedly toggle `shadowMap.enabled` mid-play (causes full shader recompiles).

---

## 3. GPU-First Tier Detection & One-Way Adaptive Resolution

Detect the tier **once at boot** before compiling the first shader by reading `WEBGL_debug_renderer_info` from the renderer's own WebGL context (never open a second context):

| Tier | Detection Rule | `dprCap` | `dprMin` | Shadows | Bloom | `lite` Pipeline | Texture Size | PMREM Env |
|---|---|---|---|---|---|---|---|---|
| **`low`** | `LOW_GPU` regex (Mali-4xx/T6xx–T8xx/G3x/G5x/G68/G71–72, Adreno 3xx–5xx/61x/620, PowerVR, IMG, SwiftShader, llvmpipe, Mesa, Intel HD/UHD/Iris, Microsoft Basic) OR `deviceMemory <= 4` OR `hardwareConcurrency <= 4` | `1.0` | `1.0` | `false` | `false` | `true` (Lambert) | `128x128` | `null` (skipped) |
| **`mid`** | Default for phones, tablets, and unknown/integrated desktop GPUs | `1.25` | `1.0` | `false` | `false` | `true` (Lambert) | `128x128` | `null` (skipped) |
| **`high`** | Non-mobile + `DEDICATED_GPU` regex (NVIDIA/GeForce/RTX/GTX/Quadro/Radeon RX/Pro/Apple M1–M9) | `1.5` | `1.0` | `true` (`512`) | `false` (default) | `false` (PBR) | `256x256` | `PMREMGenerator` |

### Adaptive Shedding Order (`AdaptiveResolution`)
- Ignore background-tab frames (`dt > 0.25 s`).
- Sustain `< 50 FPS` (`0.5 s` during first `4 s` boot, `1.2 s` after): shed strictly in order:
  1. `bloom-off` (dispose `EffectComposer` & `HalfFloat` render target).
  2. `lite-fx` (hide sun shafts, reduce ambient particles/motes).
  3. `shadow-off` (stop shadow map updates).
  4. `down` (one-way DPR drop to `dprMin = 1.0`).
- Emergency DPR step: after `1.2 s` of play, `0.9 s` under `42 FPS` drops DPR immediately to `dprMin`.
- **One-way rule:** DPR never climbs back mid-play (prevents resolution flicker and frame-time oscillation).

---

## 4. Draw-Call & Shader-Program Collapse Pipeline (`staticMerge.js` Pattern)

Run this exact static-optimization pipeline before `compileAsync` on every 3D scene:

1. **Template Geometry & Low-Poly Bevels (`GEO.lite`):**
   - Use single-bevel rounded boxes (`seg = 1`) cloned/re-placed from a cached extruded template (`RB` Map) instead of re-triangulating per box (~3x fewer triangles, faster boot).
2. **Per-Vertex Material Packing (`Builder` + `kitMaterial` + `KIT_RM`):**
   - Pack `[roughness, metalness, instanceTintMask]` into a per-vertex `rm` attribute so matte, gloss, metal, wood, skin, and cloth parts merge into a single draw call.
3. **In-Place PBR → Lambert Downgrade (`toLite`):**
   - On `lite` tiers (`mid` & `low`), convert `MeshStandardMaterial` → `MeshLambertMaterial` in place before first compile (zero PBR/PMREM shader cost while preserving maps, emissive, vertex colors, and hooks).
4. **Static Consolidation (`consolidateStatic`):**
   - Bake static landmarks (`userData.merge = true`) into world space and merge per material (`whole: true` on no-shadow tiers, or 22 m frustum-culling cells). Set `matrixAutoUpdate = false`.
5. **Material Deduplication (`shareMaterials`):**
   - On `lite` tiers, bake constant Lambert material colors into vertex colors and point meshes at one shared white/tinted material per shading variant (eliminates per-draw uniform re-uploads across dozens of near-identical materials).
6. **Container-Aware Unpinned Merge (`mergeUnpinned` + `mergeBaked`):**
   - Merge all visible opaque meshes (expanding static `InstancedMesh`es) under their nearest moving/held ancestor (`pinned`) in a single vertex pass (`mergeBaked`). Dynamic rotors/doors keep moving while costing 1 draw call.
7. **Shader Program Unification (`unifyVariants`):**
   - Normalize `vertexColors` and `instanceColor` attributes (filling white on missing attributes, including runtime-built geometry via `onBeforeRender`) so Three.js compiles the minimum number of shader programs.
8. **Dynamic Crowds & Zero-GC Frame Loop:**
   - Use `THREE.InstancedMesh` with `DynamicDrawUsage` for moving crowds, props, and event items.
   - Pre-allocate scratch `Vector3`, `Matrix4`, `Quaternion`, `Euler`, `Color`, and `Raycaster` instances once at init (never allocate inside `frame(now)`).

---

## 5. Lifecycle, Tab-Hidden & Disposal Discipline

- **Pause when hidden or context lost:** `if (document.hidden || ctxLost) { last = now; return; }` — zero GPU work and zero `dt` spike on resume.
- **Clamp `dt`:** `dt = Math.min(0.05, Math.max(0, dt))`.
- **Complete `destroy()`:** Cancel in-flight workers (`tex.cancel()`), dispose every geometry, material, texture, render target, and `ResizeObserver`, and clear module-level material registries (`clearKitMats()`).
