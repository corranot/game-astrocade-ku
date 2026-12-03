# AAA look and feel: stack research and adoption plan (3 Dec 2026)

Asked by Larisha (3 Dec 2026, 18:17 WIB): find, on the web and on GitHub, how to make our games' visuals, HUD and
UI/UX, icons and every kind of effect look excellent, which tools and tech stack do it, and the "unknown unknowns"
end to end.

Scope: Three.js r187 WebGL and 2D canvas games, procedural, small uploads, phone portrait 360x780, first frame in
about 2 s, mobile 60 FPS. The repo already has a lot (six `threejs-*` skills, `tools/astrocade-bundle-test.js`
with `feed.gpu`/`feed.pixels`, the four-mode touch audit, `tools/kit/bake.js`, the lost-lift shim, pixelfx notes in
`ASTROCADE.md`). This report recommends only what we do **not** already do, measured against a grep of all 33
`prototypes/` folders on 3 Dec.

Labels: `[SEEN]` = checked today from a primary source (npm registry, CDN file, official page, our own repo or
saved capture), with the source named. `[INFERRED]` = reasoning, not measured here. No Astrocade backend claim is
made in this report beyond the ones it cites from `production/market/`.

---

## #1 recommendation: an automated UI lint gate, shared by every game

**Build `tools/ui-lint.js`: one Playwright pass per game x 7 languages x 3 phone sizes (360x640, 360x780,
412x915) that fails on clipped text, overlapping HUD elements, off-grid positions, small tap targets and
low-contrast labels, and writes a 2x crop sheet of every failure.**

Why it is #1:

- The defects that keep blocking "ready" are layout defects, not missing technology: clipped labels, pills over
  text, overlapping popups, dead bands, Hindi/Bengali vowel clipping (`docs/owner-complaints-checklist.md`,
  lessons 187-190) `[SEEN: repo]`. Each was found by a human eye, late, one game at a time.
- Today the checks exist only per game (`tools/mow-layout-test.js`, `prototypes/sunset-carnival/tests/lang-fit.js`,
  `prototypes/reel-and-hatch/tests/tag_declutter.test.mjs`) `[SEEN: repo grep]`. No shared gate runs them on every
  game.
- It is cheap: Playwright is already installed and used by 5+ tools `[SEEN: repo]`; the checks are plain DOM
  measurements, so no new library is needed.

What it checks (all plain DOM, no dependency):

| Check | How | Catches |
|---|---|---|
| Text clipped | `el.scrollWidth > el.clientWidth + 1` or `scrollHeight > clientHeight + 1` on every visible text node's box; for Indic scripts also compare the glyph ink box with a `Range.getBoundingClientRect()` | cut labels, Hindi/Bengali matras cut by `line-height:1` + `overflow:hidden` |
| Overlap | pairwise `getBoundingClientRect()` intersection of visible HUD elements (ignoring declared parents and decorative layers) | badges over text, popups on popups, HUD over world bubbles |
| Grid | every HUD element's left/top/height modulo 8 px, after safe-area | the 8 px HUD grid rule |
| Tap size | interactive elements at least 44x44 CSS px (Apple HIG) / 48x48 dp (Material) | small buttons |
| Contrast | WCAG 2.x contrast of text colour against the sampled pixels behind it (screenshot) at least 4.5:1, 3:1 for 24 px+ | labels lost on bright worlds |
| Dead bands | rows of near-uniform colour at top/bottom of a full screenshot taller than 24 px | the "dead band" complaint |

Canvas-drawn text cannot be read from the DOM. For it, each game exposes a tiny debug hook
(`window.__uiBoxes()` returning drawn text boxes and their measured width from `ctx.measureText`) that the lint
reads; lesson 190 (sign clipped to "UNSET CARNIVA") is exactly this class.

Cost: about one day for the tool, then minutes per game. It runs inside the existing quick-check round, not as a
new round.

---

## Ranked adoption plan

| # | What | Status (3 Dec 2026) | Cost | Expected gain | Fits budget |
|---|---|---|---|---|---|
| 1 | `tools/ui-lint.mjs` shared gate (above) | **IMPLEMENTED** (`tools/ui-lint.mjs`, wired in `tools/ci-checks.sh`) | 1 day | kills the most frequent blocker class | 0 KB shipped |
| 2 | One render preset module (`tools/kit/render-preset.js`): AA, tone mapping, colour pipeline, pixel ratio, shader pre-warm, alpha-to-coverage | **IMPLEMENTED** (`tools/kit/render-preset.js`) | 1 day + per-game swap | fixes aliasing and washed-out colour everywhere at once | ~2 KB |
| 3 | Icons rendered from the game's own 3D models (`renderModelIcon` at boot) + uniform duotone SVG icon sprite (`hud-tactile.js`); game-icons/Kenney as fallback | **IMPLEMENTED** (`tools/kit/render-preset.js` + `tools/kit/hud-tactile.js`) | 1 day | icons match the world, no "cheap clip-art" look | 0 KB of images; ~1 KB code |
| 4 | Shared juice & audio modules: second-order spring, trauma shake, hit-stop, squash, instanced bursts, `fwidth` shockwaves, pitch-varied SFX (ZzFX), pentatonic combos, ducking, ambience | **IMPLEMENTED** (`tools/kit/fx-juice.js` + `tools/kit/audio-synth.js`) | 1 day | consistent "feel" across games | ~3 KB gzip |
| 5 | Script-aware text & tactile HUD tokens: `Intl.Segmenter` truncation, Indic line-height, canvas text fit helper + `__kitCanvasBoxes`, candy buttons, 9-slice SVG | **IMPLEMENTED** (`tools/kit/hud-tactile.js`) | half day | ends Hindi/Bengali clipping and broken truncation | 0 KB deps |
| 6 | Procedural matcaps, palette gradient atlases and toon ramps baked to tiny canvas textures | **IMPLEMENTED** (`tools/kit/render-preset.js`) | half day | rich stylised materials with no lights cost | 0 KB of images |
| 7 | Screenshot baseline diff (`pixelmatch`) in the quick round | Pending (opt-in dev script when a game freezes visual baseline) | half day | catches unintended visual regressions between drafts | dev only |
| + | Build-time asset optimizer & unconditional enforcement rule | **IMPLEMENTED** (`tools/optimize-assets.sh`, `tools/check-aaa-craft.mjs`, `.claude/rules/aaa-craft-kit.md`, `tools/kit/kit.test.mjs`) | — | enforces craft standard & upload-set cleanliness automatically on every PR | 0 KB shipped |

Details for each follow, then the list of things researched and **not** recommended.

---

## 1. Rendering and post-processing

### What we already do `[SEEN: repo grep, 3 Dec]`

`antialias` in 24 games, tone mapping in 22 (ACES 10, Neutral 12, AgX 2), `setPixelRatio` tiers in 23,
`InstancedMesh` in 20, hemisphere light in 23, fog in 19, vertex colours in 20, `compileAsync` in 6,
`EffectComposer` in 1.

### Unknown unknowns found

1. **MSAA silently turns off under a composer.** `antialias:true` antialiases only the default framebuffer. As soon
   as a game renders through `EffectComposer`, the scene goes to an off-screen render target that has no MSAA
   unless it is created with `samples: 4` (WebGL2). Only 1 game sets `samples` `[SEEN: repo grep]`. Any bloom
   pass added without it brings back jagged edges `[INFERRED from three.js WebGLRenderTarget API]`.
2. **Built-in SMAA is not free on download.** three r187 `examples/jsm/postprocessing/SMAAPass.js` is 50 KB
   (35.6 KB gzip, it embeds its lookup textures) `[SEEN: jsDelivr three@0.187.0, measured]`. Prefer MSAA
   (`samples:4`) on WebGL2; use SMAA only when MSAA is unavailable.
3. **pmndrs `postprocessing` is too big as a whole.** v6.39.6 (Zlib, last release 1 Nov 2026) is 350 KB
   minified / 117 KB gzip as one file `[SEEN: npm + jsDelivr, measured]`. Its merged-pass design (bloom, LUT,
   vignette, SMAA in one fullscreen pass) is the right idea, so copy the idea, not the library: **one** custom
   final pass that does bloom-composite + vignette + LUT grade + dither together. This already matches the skill
   rule "at most one post pass beyond render and output".
4. **Tone mapping choice.** three.js ships ACES Filmic, AgX and Khronos PBR Neutral `[SEEN: three.js
   ToneMappingFunctions]`. Khronos PBR Neutral keeps base colours close to what was authored (made for product
   colour accuracy) and is the safer default for bright, saturated casual palettes; ACES shifts hues and darkens
   saturated colours; AgX desaturates highlights gracefully but looks flatter `[SEEN: Khronos PBR Neutral
   announcement, three.js forum "Tone Mapping Overview"]`. Rule: Neutral by default, AgX for scenes with many
   bright emissives, ACES only by choice. Pair it with `renderer.toneMappingExposure` in `config.js`.
5. **Shader compile stutter after the first frame.** `renderer.compileAsync()` does not compile meshes that are
   hidden or frustum-culled at call time, so the first time they appear the frame hitches. The fix found in the
   three.js forum: before `compileAsync`, temporarily set `visible=true` and `frustumCulled=false` on all meshes,
   then restore `[SEEN: discourse.threejs.org/t/86191]`. Same idea for textures: `renderer.initTexture(t)` before
   first use. Fits the "no long blocking shader compiles" load rule.
6. **Alpha-to-coverage for cutouts.** Leaves, hair cards, fur, grass and feathers drawn with `alphaTest` alias
   badly at phone sizes. `material.alphaToCoverage = true` uses the MSAA samples to smooth them at near-zero cost
   when MSAA is on. Used in 0 games `[SEEN: repo grep]`.
7. **Shader-drawn shapes need `fwidth`.** Rings, circles, gradients and SDF shapes drawn in a fragment shader
   with a fixed `smoothstep(0.49, 0.5, d)` alias at small sizes and shimmer when they move; `smoothstep(0.5 -
   fwidth(d), 0.5 + fwidth(d), d)` keeps a 1-pixel soft edge at any size. Used in 0 games `[SEEN: repo grep]`.
8. **The iframe is a fixed 720x1280 space, scaled.** On the Astrocade web host the game sees
   `innerWidth/innerHeight = 720x1280` and is scaled by a CSS transform; DPR is inherited from the top page
   `[SEEN: production/market/2026-11-22-platform/bedah.md, 22 Nov]`. So `devicePixelRatio` alone overstates the
   pixels actually shown; a cap of about `min(dpr, 1.5)` usually loses no visible detail `[INFERRED]`. Re-check on
   the app, which may differ.
9. **WebGPU/TSL is not ready for us.** three's `WebGPURenderer` has its own post-processing stack in TSL
   `[SEEN: threejs.org manual "Post-Processing with WebGPURenderer"]`, but users report performance and shadow
   regressions versus WebGL (r182 vs r170 thread) `[SEEN: discourse.threejs.org/t/89322]`, and the Android app
   WebView support is unmeasured. Stay on WebGL2; revisit in 2027.
10. **Colour grading by LUT is cheap.** A 16x16x16 (or 32^3) `.cube` LUT as a 3D/strip texture applied in the
    final pass gives a filmic, consistent look per game for one texture fetch. `LUTPass` exists in three's
    examples. 5 games already mention LUT `[SEEN: repo grep]`; make it part of the preset so every game gets it.

### Stylised shading (character and world)

- **Toon ramps** (`MeshToonMaterial` + a 3- to 5-step `gradientMap` with `NearestFilter`) are used by only 3
  games `[SEEN]`. Big casual hits read as "premium toy" through soft 2-3 band ramps, rim light and a clean outline,
  not through PBR realism `[INFERRED]`.
- **Outlines:** inverted hull (a back-face copy pushed along normals, `side: BackSide`) is one extra draw per
  outlined object and works on every mobile GPU; screen-space (depth/normal edge) outlines need an extra pass and
  depth/normal targets. For our budget: inverted hull for heroes and pickups only `[SEEN: three.js forum outline
  threads; Godot/Unreal mobile outline threads agree on cost]`.
- **Matcaps:** a matcap texture bakes lighting and reflections into one lookup, so a toy-like glossy, clay or
  candy look costs no lights. The big free library (`nidorx/matcaps`) has **no clear licence**: its README says
  the files were collected from many sites and original authors are unknown `[SEEN: nidorx/matcaps README]`. Do
  not ship them. Instead generate matcaps procedurally on a 64x64 or 128x128 canvas at boot (radial gradient,
  key highlight, rim) `[DESIGN CHOICE]`; `kchapelier/matcap-studio` shows the technique.

---

## 2. HUD, UI and UX

### Reference libraries (look, do not copy)

- **Game UI Database** (gameuidatabase.com): 55,000+ screenshots of shipped game UIs, filterable by screen type
  `[SEEN: Game Developer / 80.lv coverage of 2.0 launch]`. Use it before designing any screen: filter "mobile",
  screen type (HUD, result, shop) and copy the *structure* (hierarchy, grouping, button order), never the art.
- **Interface In Game** (interfaceingame.com): similar, includes videos of transitions.

### Unknown unknowns found

1. **Design tokens, not per-game CSS.** Every game re-invents button sizes, radii, shadows and colours. A shared
   `tokens.css` (8 px grid units, 3 text sizes, 1 button height, radius, 2 shadow levels, outline width) imported
   by each game makes HUDs consistent and the grid rule automatic `[DESIGN CHOICE]`. Per game only the palette
   variables change.
2. **"Candy" mobile button anatomy.** Top-grossing casual games build buttons from 4 layers: a dark outline,
   a base fill, a bottom "lip" (darker, 4-6 px), and an inner top highlight; pressed state moves the face down
   by the lip height. All of it is plain CSS (`box-shadow` stacks + `transform`) with no images `[INFERRED from
   Game UI Database references]`. Put it once in `tokens.css`.
3. **9-slice panels via CSS `border-image`.** One small generated panel image (or SVG) stretches to any size
   without blurring corners. Used in 0 games `[SEEN: repo grep]`. Lighter than many PNG panels.
4. **Motion has a grammar.** Enter 180-250 ms ease-out with a small overshoot, exit 120-150 ms ease-in, numbers
   count up, never two pops in one beat (lesson 189). Put these as tokens too (`--t-enter`, `--t-exit`).

### Not recommended for HUD

- `@pmndrs/uikit`, `three-mesh-ui`, `troika-three-text`: in-WebGL UI and text. Troika's ESM file is 207 KB
  (59 KB gzip) `[SEEN: jsDelivr troika-three-text@0.54.0, measured]`; `@pmndrs/uikit`'s licence is "SEE LICENSE
  IN" `[SEEN: npm]`. DOM HUD stays sharper, localises better and is lintable (rec #1). Use troika only for text
  that must live *in* the 3D world (signs), and only if canvas textures cannot fit.

---

## 3. Icons

### Unknown unknown: render icons from our own 3D models

AAA games make item icons by rendering the real in-game model with a fixed "icon camera", key + rim light, and
an outline, so every icon matches the world. We can do the same at boot: one small `WebGLRenderTarget` (or the
existing `tools/kit/bake.js` offline), render each pickup/upgrade model at 128x128 with transparent background,
read to a canvas, use as `<img>`/CSS background `[DESIGN CHOICE]`. Cost: zero image bytes, a few ms per icon after
the first frame. This fixes "cheap-looking icons" at the root: the icon *is* the object.

### Free icon sets, verified licences

| Set | Licence | Notes |
|---|---|---|
| game-icons.net (4,000+ SVG, Lorc 1,429, Delapouite 2,022 + others) | **CC BY 3.0**, credit required `[SEEN: game-icons.net/about]` | monochrome silhouettes; credit line must go in the game's credits screen. Good for abstract UI (settings, share, trophy) after we colour and outline them. |
| Kenney UI Pack, Particle Pack | **CC0** `[SEEN: opengameart.org/content/ui-pack]` | no credit needed; generic look, use as base shapes only |
| Iconify `@iconify-json/game-icons` | CC-BY-3.0 `[SEEN: npm]` | same icons as an npm JSON, easy to subset |

### Style spec for icons (any source)

One spec for every game: 2-3 px dark outline, flat base + one highlight + one shadow tone, a soft drop shadow,
the same light direction (top-left) as the world, readable at 32 px. Astrocade `generate_image` can make
missing icons if the prompt carries this spec verbatim and a transparent background, generated as one sheet so
the set is consistent `[DESIGN CHOICE]`. Every icon still gets its text label (studio rule).

---

## 4. VFX, particles and juice

### What we have

`threejs-aaa-vfx-builder` (5-beat timing, soft particles, NaN-safe shaders, selective bloom) and pixelfx notes in
`ASTROCADE.md` `[SEEN: repo]`. The gap is not knowledge of effects but a **shared, tested runtime** so each game
does not rebuild them.

### Libraries checked

| Library | Version / date | Licence | Size | Verdict |
|---|---|---|---|---|
| three.quarks | 0.18.0, 17 Nov 2026 | MIT | 187 KB min / 43.6 KB gzip `[SEEN: jsDelivr]` | Too heavy for our load budget; study its emitter/behaviour design (Unity-like modules, trail renderer, batching) |
| @newkrok/three-particles | 3.0.0 | MIT | 1.5 MB unpacked `[SEEN: npm]` | same, skip |
| pixelfx (patch-gg) | — | MIT | core + 1 effect 17 KB gzip `[SEEN: ASTROCADE.md, 22 Nov]` | Good for 2D games and as `CanvasTexture` in 3D |

**Recommendation:** a tiny shared `fx-kit.js` (one `InstancedMesh` of quads per blend mode, a ring buffer pool,
per-instance colour/size/life in instanced attributes, a ribbon trail of N segments, a ring shockwave with
`fwidth` edges, and a camera module) `[DESIGN CHOICE]`. About 6-10 KB, one or two draw calls for all particles.

### Juice: proven techniques (with the source talks)

- **Trauma-based screen shake** (Squirrel Eiserloh, GDC 2016 "Math for Game Programmers: Juicing Your Cameras
  With Math"): events add to a `trauma` value 0..1 that decays linearly; shake = `trauma^2` x max offset x Perlin
  noise (not random), applied to rotation more than translation `[SEEN: GDC Vault 1023146; Bevy 2d_screen_shake
  example implements it]`.
- **Hit-stop**: freeze gameplay 40-120 ms on a strong hit (scale `dt` to 0, keep particles and UI running).
- **Second-order dynamics** (t3ssel8r, "Giving Personality to Procedural Animations using Math"): one small
  spring system with three readable knobs, frequency `f`, damping `z`, response `r`, used for anything that
  follows a target: camera, UI pops, squash, ears, tails, antennas `[SEEN: video + public gist ports]`.
  It replaces hand-tuned tweens for anything that reacts, and gives anticipation (`r<0`) and overshoot (`r>1`)
  for free. ~30 lines.
- **"Juice it or lose it"** (Jonasson & Purho) and **"The art of screenshake"** (Jan Willem Nijman, Vlambeer):
  the classic checklists (sound per hit, bigger bullets, impact frames, permanence such as debris that stays,
  camera kick toward the action) `[SEEN: Kenney "must-see videos" list, Game Developer]`.

Every juice knob lives in `config.js` (studio rule) and every effect stays inside the cinematic priority queue.

---

## 5. Animation

| Library | Version | Licence | Size (gzip) | Verdict |
|---|---|---|---|---|
| GSAP | 3.15.1, 4 Nov 2026 | "Standard No Charge" licence: free for all sites and apps since Webflow bought it, but bars use in tools that compete with Webflow's visual animation builder `[SEEN: gsap.com/community/standard-license]` | 28.4 KB `[SEEN: measured]` | Legal for games, but we already have our own tweens in most games `[SEEN: "tween" 184 hits]`; not worth 28 KB |
| anime.js | 5.0.0, 1 Dec 2026 | MIT | 45 KB `[SEEN]` | skip, same reason |
| @tweenjs/tween.js | 25.0.0, last release Jul 2024 | MIT | 7 KB `[SEEN]` | skip |
| Rive (canvas-lite) | 2.57.1 | MIT runtime | **377 KB gzip wasm** `[SEEN: measured]` | too heavy for a 2 s load |
| Lottie / dotLottie | 5.13.0 / 0.83.2 | MIT | large `[SEEN: npm]` | skip |

**Recommendation:** keep our tweens; add the second-order spring (section 4) as the shared reactive motion
primitive. For characters, the rule set we already have (anatomical rig, idle fidgets, look-at) gains most from
procedural layers on top of clips: spring-driven secondary motion (ears, hair, tail), breathing scale on the
spine, look-at with a spring, and foot/hand IK where needed `[DESIGN CHOICE]`.

---

## 6. Audio feel

- **ZzFX** 1.4.0 (MIT, Oct 2026): a full procedural SFX synth in 10 KB / 3.6 KB gzip `[SEEN: npm + jsDelivr,
  measured]`. Each sound is one array of numbers, so variations (pitch, slide, noise) are free. Use it for the
  dozens of small UI and hit sounds and keep `generate_sound_effect` for signature sounds and music.
- Techniques worth standardising `[INFERRED from common practice; partly in use: DynamicsCompressor 15 games,
  playbackRate/detune 13 games, SEEN]`: random pitch +-3-6% on every repeated sound; a rising pitch ladder for
  combos; ducking music by 30-50% for 300 ms under a key sting; one master compressor/limiter; every sound starts
  within one frame of the action (pre-decoded `AudioBuffer`s, no `<audio>` elements).
- Haptics are not a feel channel on web: the Astrocade iframe is sandboxed without `allow-same-origin`
  `[SEEN: bedah.md]`, and Chrome Android does not support `navigator.vibrate` in cross-origin iframes since
  Chrome 55 and needs a user gesture since 60 `[SEEN: MDN browser-compat-data Navigator.vibrate]`; iOS Safari
  has no support. The playbook already says "Haptics do nothing on web" `[SEEN: playbook]`. Feel must come from
  picture and sound.

---

## 7. Fonts and international text

The Hindi/Bengali clipping keeps coming back because of three mechanics, each fixable without a library:

1. **Vertical metrics.** Devanagari and Bengali vowel signs (matras) sit far above and below the Latin
   x-height. With `line-height: 1` and `overflow:hidden` (or a fixed-height pill), they are cut. Fix: for
   `lang` in `hi, bn` (and Thai, Arabic) use `line-height >= 1.5` and vertical padding, or size the pill from the
   measured box. Canvas: size boxes with `measureText().actualBoundingBoxAscent/Descent` (or
   `fontBoundingBox*`), never with the font size `[SEEN: MDN TextMetrics]`.
2. **Truncation must cut graphemes, not code units.** `str.slice(0, n)` breaks a conjunct or leaves a lone
   vowel sign. `Intl.Segmenter(lang, {granularity: 'grapheme'})` gives safe cut points (and `'word'` gives safe
   line breaks for Thai/Japanese). Used in 0 games `[SEEN: repo grep]`; Chrome/Safari support it (MDN).
3. **Canvas has a `lang` attribute.** `ctx.lang` (new in the Canvas 2D API) picks language-specific glyph forms;
   `ctx.letterSpacing` exists too `[SEEN: MDN browser-compat-data, CanvasRenderingContext2D]`. Set `ctx.lang`
   from the game's language.

Fonts: we already ship Noto in 26 games `[SEEN: repo grep]`. Subset fonts to the characters actually used per
language with `subset-font` 2.10.0 (BSD-3, wraps HarfBuzz) at build time `[SEEN: npm]` so a full Noto Devanagari
is not downloaded; load with `font-display: swap` and wait for `document.fonts.load()` before drawing canvas
text.

---

## 8. Performance tooling

- `stats-gl` 4.2.3 (MIT): FPS + GPU time panel for WebGL/WebGPU `[SEEN: npm]`. Dev only, never shipped.
- `renderer.info` (calls, triangles, textures, programs) is already read in 14 games `[SEEN]`, and
  `feed.gpu` in the bundle test reports draw calls and triangles.
- `detect-gpu` 5.0.70 (MIT, last release Feb 2025) maps the GPU string to a benchmark tier `[SEEN: npm]`. Its
  benchmark data is fetched from a CDN at runtime `[INFERRED from the package design]`, which breaks the offline
  rule; our own adaptive tiers (`cfg.quality.dpr[tier]`) are the better path: measure the frame time for the
  first 2 s and step down.
- `three-mesh-bvh` 0.10.0 (MIT, 24 Nov 2026) makes raycasts against big meshes fast `[SEEN: npm]`; only needed
  for games that raycast detailed meshes (drawing on models, carving).

---

## 9. QA and visual regression

- `pixelmatch` 8.0.0 (ISC, Oct 2026, 37 KB) compares two screenshots and outputs a diff image `[SEEN: npm]`.
  Keep one baseline set per game (the retained evidence shots) and diff each new draft's shots against it;
  anything over a small threshold goes to the 2x review. Dev only.
- `odiff-bin` 4.5.0 (MIT) is a faster native alternative `[SEEN: npm]`.
- Playwright's own `toHaveScreenshot` needs `@playwright/test`; we use plain `playwright` scripts, so pixelmatch
  is the smaller step `[SEEN: repo tools use require('playwright')]`.
- Rec #1 (`ui-lint`) is the other half of QA: it finds defects the human eye missed; pixelmatch finds changes
  nobody intended.

---

## 10. Researched and not recommended now

| Item | Why not |
|---|---|
| pmndrs `postprocessing` (whole) | 117 KB gzip `[SEEN]`; copy the merged-pass idea instead |
| N8AO ambient occlusion | 121 KB gzip `[SEEN: jsDelivr n8ao@2.1.0]` and a full-screen pass; bake AO into vertex colours instead (we already use vertex colours in 20 games) |
| WebGPURenderer / TSL | reported regressions, app WebView support unmeasured (section 1) |
| Rive, Lottie | 377 KB+ runtime `[SEEN]` |
| three.quarks | 43.6 KB gzip `[SEEN]` |
| troika-three-text, three-mesh-ui, @pmndrs/uikit for HUD | size and lintability (section 2) |
| nidorx/matcaps images | unclear licence `[SEEN]` |
| detect-gpu | runtime network fetch `[INFERRED]` |
| GSAP / anime.js | legal but redundant (section 5) |

---

## Sources (checked 3 Dec 2026)

- npm registry `registry.npmjs.org/<pkg>` for every version, licence, date and unpacked size above; jsDelivr
  `cdn.jsdelivr.net/npm/<pkg>@<ver>/...` for every measured minified/gzip size.
- [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing)
- [three.js manual: Post-Processing with WebGPURenderer](https://threejs.org/manual/en/webgpu-postprocessing)
- [three.js forum: WebGPU r182 vs WebGL r170 regression](https://discourse.threejs.org/t/webgpu-significant-performance-drop-and-shadow-quality-regression-in-r182-vs-webgl-r170/89322.md)
- [three.js forum: compileAsync and first-render lag](https://discourse.threejs.org/t/reduce-first-render-lag-renderer-compileasync-is-not-doing-anything/86191)
- [three.js forum: Tone Mapping Overview](https://discourse.threejs.org/t/tone-mapping-overview/75204),
  [Khronos PBR Neutral announcement](https://gamedev.net/news/khronos-pbr-neutral-tone-mapper-released-for-true-to-life-color-rendering-of-3d-objects-r2733)
- [three.js OutlineEffect docs](https://threejs.org/docs/pages/OutlineEffect.html),
  [Godot forum: stencil outline on mobile](https://forum.godotengine.org/t/how-does-stencil-outline-work-and-is-it-efficient-on-mobile-gpus/133096)
- [nidorx/matcaps](https://github.com/nidorx/matcaps), [kchapelier/matcap-studio](https://www.github.com/kchapelier/matcap-studio)
- [GDC Vault: Juicing Your Cameras With Math](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing),
  [Bevy 2D screen shake example](https://bevy.org/examples/camera/2d-screen-shake/)
- [Giving Personality to Procedural Animations using Math (t3ssel8r)](https://hackaday.com/2022/06/30/a-math-based-personality-for-games)
- [Kenney: must-see videos for indie developers](https://kenney.nl/learn/must-see-videos-for-indie-developers)
- [Game UI Database 2.0 (Game Developer)](https://gamedeveloper.com/design/game-ui-database-relaunches-with-new-features-video-support-and-over-55-000-screenshots)
- [game-icons.net about](https://game-icons.net/about.html), [Kenney UI Pack (OpenGameArt)](https://opengameart.org/content/ui-pack)
- [GSAP Standard License](https://gsap.com/community/standard-license/), [Webflow makes GSAP free](https://webflow.com/blog/gsap-becomes-free)
- [three.quarks](https://libraries.io/npm/three.quarks), [ZzFX](https://npmjs.com/package/zzfx)
- [MDN TextMetrics](https://developer.mozilla.org/docs/Web/API/TextMetrics),
  [MDN browser-compat-data](https://github.com/mdn/browser-compat-data) (Navigator.vibrate, CanvasRenderingContext2D.lang)
- Repo: `production/market/2026-11-22-platform/bedah.md` (iframe sandbox, 720x1280 space),
  `docs/astrocade-distribution-playbook.md` (haptics off on web), `ASTROCADE.md` (pixelfx, HD-2D tests).
