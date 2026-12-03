# AAA Studio Craft Kit & Automated UI Quality Standard (MANDATORY — ALWAYS LOADED)

Owner standing rule (Larisha, 3 Dec 2026): **every new game and every major visual/UI/FX/audio polish pass uses the shared AAA Craft Kit (`tools/kit/`) and passes the automated UI lint gate (`tools/ui-lint.mjs`) by default — never rebuild shaders, juice, tactile HUD CSS, icons, or procedural SFX from scratch per game.**

> **Evidence boundary:** This file defines **`[STUDIO RULE]`** and **`[DESIGN CHOICE]`** quality standards built to target **`[SEEN: Statsig CFG 2545188187, polish_level: exceptional]`** and **`[SEEN: FEED_GAME_FPS Optimal 40+]`** while respecting Astrocade's plain-JS single-bundle upload runtime. Never present studio craft choices as Astrocade backend hard gates (see `.claude/rules/astrocade-backend-evidence.md`).

## 1. Shared Runtime Kit (`tools/kit/` — Copy Verbatim, Zero Dependencies) `[STUDIO RULE]`

Astrocade uploads only `index.html`, `*.js`, and `*.mjs` (`tools/astrocade-upload-set.sh`), so every shared runtime module lives as a plain JS ES module under `tools/kit/` (no Vite, no npm runtime deps, no top-level `THREE`, zero banned upload words). Copy only the modules a game needs unchanged; `tools/ci-checks.sh` enforces byte-identical copies:

| Module | What It Gives Every Game Immediately |
|---|---|
| `tools/kit/render-preset.js` | Khronos PBR Neutral / AgX / ACES colour pipeline (`exposure 0.96` anti-glare default), `AdaptiveQuality` mobile tiers (`maxDpr <= 1.5`), WebGL2 `samples: 4` MSAA render targets, hitch-free `prewarmScene()` (`visible=true, frustumCulled=false` around `compileAsync`), `alphaToCoverage`, procedural palette gradient atlas, 3-5 step toon ramp, procedural `128x128` MatCaps (zero license risk), inverted-hull outlines, NaN-safe Fresnel rim + GPU vertex wind (`customProgramCacheKey`), fake contact shadows & additive glow fallbacks, `renderModelIcon()` 3D-to-icon baking, and 60-30-10 luminance checks. |
| `tools/kit/fx-juice.js` | Deterministic seeded timeline & easing curves, 1D/3D `SecondOrderSpring` dynamics (`f, z, r` with `k2Stable` clamp), `JuiceDirector` (40-100 ms hit-stop freezing `simDt` while particles & camera run, Squirrel Eiserloh `trauma^2` harmonic camera shake, volume-preserving `applySquashStretch`, self-restoring `flashEmissive`), zero-GC `InstancedBurstPool`, `fwidth`-antialiased `ShockwaveRingPool`, `spawnImpact5Beat()`, and non-blocking `CinematicBeatQueue` (subtle vignette `<= 0.12`, never hard black bars crossing corner buttons). |
| `tools/kit/hud-tactile.js` | Shared 8 px HUD grid tokens (`--m`, `--g`, `--h`), 5-layer tactile candy buttons (`.kit-btn` >= 48x48 px, dark outline, glossy cap, 3D bottom lip, active press shift), crisp 9-slice SVG `border-image` generator (`makeNineSliceDataUri`), 24 uniform duotone vector `<symbol>` icons (zero OS emojis in core HUD), `paint-order: stroke fill` + `tabular-nums` + `direction: ltr` digits, Indic/RTL matra room (`line-height: 1.55; overflow: visible` for `hi`/`bn`/`ar`), `Intl.Segmenter` grapheme-safe truncation, `fitCanvasText()` with `__kitCanvasBoxes` telemetry, `createTactileButton()` enforcing localized text labels + `pointerdown` lost-lift `reuse` resilience, and `ToastMerger` (priority-merged toasts + single-slot celebration queue animating `scale` so centred `translateX(-50%)` never shifts). |
| `tools/kit/audio-synth.js` | Zero-dependency 3-layer Web Audio engine: embedded deterministic ZzFX synth + 12 curated presets, `comboPitchRate()` major pentatonic ladder, seeded ±5% pitch variation, master `DynamicsCompressorNode`, polyphony voice cap (`maxVoices: 6`), `duckBGM()` sidechain ducking, zero-KB filtered pink-noise ambient soundscapes (`breeze`/`water`/`rain`/`crowd`), `visibilitychange` auto-suspend, clean `destroy()`, and safe web-friendly optional haptics (`capabilities.needs` strictly `"optional"` or `{}` `[SEEN]`). |
| `tools/kit/bake.js` | Lossless Canvas2D baked spritesheet runtime (`baked.webp` + `bake-manifest.js`). |

## 2. Build-Time & Automated QA Gates (`0 KB` Runtime Cost) `[STUDIO RULE]`

- **Shared UI lint gate (`tools/ui-lint.mjs`):** Run `node tools/ui-lint.mjs prototypes/<game>` across `360x640`, `360x780`, `412x915` × 7 languages (`en, id, es, hi, ar, vi, bn`) before any draft is called ready. Fails on clipped DOM or Indic matra text, pairwise HUD overlaps, off-grid controls, tap targets `< 44 px`, WCAG contrast failures, monochrome dead bands `> 24 px`, and clipped canvas-drawn signs (`window.__uiBoxes` / `window.__kitCanvasBoxes`).
- **Build-time asset optimizer (`tools/optimize-assets.sh`):** Run before adding raw `.glb`/`.gltf`, `.svg`, `.png`/`.jpg`, or `.wav` assets so textures stay `<= 512 px` WebP and models stay `< 400 KB`.
- **CI enforcement (`tools/ci-checks.sh` + `tools/check-aaa-craft.mjs`):** Every PR automatically runs `tools/kit/kit.test.mjs`, `tools/ui-lint.mjs --self-test`, `tools/check-aaa-craft.mjs`, and verifies byte-identical copies of any adopted `tools/kit/*.js` module.

## 3. Non-Negotiable Craft Defaults `[DESIGN CHOICE]`

1. **60-30-10 Value Hierarchy:** Keep backdrop desaturated/calm (60%), playable surface mid-contrast (30%), and hero/targets/VFX brightest & highest contrast (10%); verify `checkValueHierarchy()` and `contrast.js`.
2. **Eye Comfort (`ASTROCADE.md` §0):** Default `toneMappingExposure <= 0.96`, no full-screen white flashes, vignette alpha `<= 0.12`, no large additive glare patches, respect `prefers-reduced-motion`.
3. **No Heavy Runtime Dependencies:** Never bundle `pmndrs/postprocessing` (117 KB gzip), `N8AO` (121 KB), `Rive WASM` (377 KB), `three.quarks` (43.6 KB), `Rapier WASM` (1.66 MB), or unlicensed `nidorx/matcaps` into Astrocade games (see `docs/aaa-look-and-feel-stack.md` §10).
