# Potato Phone Is the FPS Reference (MANDATORY — ALWAYS LOADED)

Owner rule (Larisha, 4 Dec 2026, 07:19 WIB): "acuan fps pake hp kentang aja" (use a potato phone as the FPS
reference). Trigger: Sunset Carnival lagged and booted slowly on her real phone although the old perf gate (4x CPU,
mid-tier) passed. `[STUDIO RULE]`; the platform fact behind the floor is `[SEEN: FEED_GAME_FPS Optimal 40+, playbook §0.1]`.

## The potato profile (default of `tools/perf-gate.js`, run by `node tools/feel-gates.js perf|all`)

| Part | Emulation | Source / label |
|---|---|---|
| CPU | Chrome main thread 10x slower (`Emulation.setCPUThrottlingRate 10`) | Lighthouse throttling.md: desktop-class host to "Low-End Mobile" (Galaxy J2 class) = 10x (range 5-20) `[INFERRED]` |
| Screen | 360x780 CSS at DPR 2 (an HD+ 720x1560 panel), real touch | typical low-end Android panel `[INFERRED]` |
| Network | Lighthouse "Slow 4G" (once "Fast 3G"): 150 ms RTT, 1.6 Mbps down, 750 kbps up | Lighthouse throttling.md `[INFERRED]` |
| Load shape | game.js bundled inline (esbuild iife, as the feed does), three.js from a local copy of the CDN, gzip | `tools/astrocade-bundle-test.js` host capture `[SEEN 2026-11-22]` |
| GPU | not emulable (software GL): proxied by draw calls, triangles and drawing-buffer size | `[INFERRED]` |

## Budgets (FAIL on any)

- Cold load: title (first contentful paint or first 3D frame) <= 2000 ms; interactive (after the first 3D frame,
  1 s with no frame > 50 ms of main-thread work and no gap > 100 ms) <= 5000 ms.
- Play, 12 s with the stick moving: main-thread time per frame p50 <= 16.7 ms and p95 <= 25 ms at 10x; zero frame gaps
  > 100 ms after the first 3 s.
- GPU proxy: draw calls p95 <= 150, triangles p95 <= 200,000 per frame, drawing buffer <= 631,800 px (360x780 at
  DPR 1.5) by the end of the run; adaptive quality seen or in code; zero shader/WebGL errors.
- These are stricter than the old 4x budgets scaled to 10x (25 / 41.75 ms). Never loosen them; a game that differs
  documents it in its plan, it does not change the gate.

## Noise guard

A fixed reference (`tools/fixtures/perf-ref`, never edited) runs before and after each game (healthy p50 ~8 ms at 10x)
and cold-loads once (healthy ~2.4 s to interactive). A slow or hitching reference turns a FAIL into `NOT ASSESSED`
(re-run), never into PASS. Real-device FPS stays `NOT ASSESSED` until measured on hardware (memory
`real-gpu-fps-probe`). Owner of the perf gate: the potato-perf thread (coordinator names a new owner when it ends).

## Mandatory Zero-Lag 3D Tech Stack (All Future 3D Games)

Owner rule (Larisha, 7 Dec 2026): Every new 3D game MUST use the proven zero-lag performance architecture from
`Fix a Theme Park! Ride Coasters` (full reference: `docs/architecture/zero-lag-3d-perf-stack.md`) so games never lag
on mobile or potato phones:

- **Lean renderer:** `WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false })`,
  pure Early-Z opaque rendering (no global fragment `discard`), `shadowMap.autoUpdate = false` + `PCFShadowMap`.
- **GPU-first 3-tier boot (`detectTier`):** Read `WEBGL_debug_renderer_info` from the renderer's own context (no second
  context). `low` (budget/mobile/integrated/software GPUs, `<= 4 GB` RAM, or `<= 4` cores) and `mid` (default mobile /
  integrated desktop) MUST boot on the `lite` Lambert pipeline (`toLite` in-place PBR → Lambert), `shadows: false`,
  `bloom: false`, `128x128` Worker-baked textures, and zero `PMREMGenerator` overhead. Only dedicated desktop GPUs boot
  `high` (`dprCap: 1.5`, `512` shadow map refreshed every 4th frame).
- **One-way adaptive shedding (`AdaptiveResolution`):** Ignore `dt > 0.25 s`. On sustained `< 50 FPS`, shed in order:
  `bloom-off` → `lite-fx` → `shadow-off` → one-way DPR step to `1.0` (never climb DPR back mid-play).
- **Draw-call & shader collapse before frame 1:** Run `consolidateStatic` + (on `lite`) `toLite` → `shareMaterials` →
  `mergeUnpinned` (`mergeBaked`) → `unifyVariants`, pack multi-surface props via per-vertex `rm` (`kitMaterial`), use
  `InstancedMesh` (`DynamicDrawUsage`) for crowds/props, and pre-allocate scratch `Vector3`/`Matrix4`/`Quaternion`.
- **Zero-block boot:** `modulepreload` Three.js, non-blocking `@fontsource`, Blob `Worker` procedural texture baking,
  `renderer.debug.checkShaderErrors = false` during boot, `renderer.initTexture()` pre-upload, `compileAsync` capped at
  `900 ms`, and lazy-load PostFX (`1500 ms`) & audio (`900–1400 ms`) after the first frame.
