# Wash Island — Game Plan (Plan Before Building)

Status: **PLAN ONLY — waiting for Larisha's explicit approval before writing any game code** (`CLAUDE.md`, "Plan Before Building"). Written 2 Dec 2026 (06:30 WIB / 1 Dec 23:30Z).

Data sources (`SEEN`, saved in `production/market/2026-12-02T0615-new-game-brainstorm/report.md`):
- Exact 24 h platform diff (`origin/traffic-data` 30 Nov 12:00Z to 1 Dec 12:00Z, excluding `Larisha`) + live 11.2 h velocity check at 23:13Z + live Web & Android `top_picks`/`trending` probes (5 fresh guests each).
- Verified `SEEN`-only Astrocade backend gates: `docs/astrocade-distribution-playbook.md` §0.1.
- Mandatory checklists read before planning: `docs/lessons-log.md` (through #144), `docs/owner-complaints-checklist.md`, `CLAUDE.md` Game Quality Standard, and `production/market/2026-11-28T2135-distribution-pdf/checklist.md`.

## 0. Backend Proof (`SEEN` Live Inspection) and Evidence Boundary

Live read-only inspection of `v3/games` + `playMetadata.contextCdnUrl` on 2 Dec 2026 (06:49 WIB / 1 Dec 23:49Z)
for the top 5 non-owner platform leaders:

| Game | Live 24 h pace | Engine (`SEEN` in `game_code`) | Code KB | `.glb` | `saveUserGameState` | Leaderboard (`persistent_storage_config`) | `lib.share` | `lib.haptics` |
|---|---:|---|---:|---:|:---:|:---:|:---:|:---:|
| VERITY CITY | +132.7K | Three.js 3D | 5,240 | 150 | Yes | Yes | No | No |
| Kitten Princess Rescue | +111.8K | 2D Canvas (`155` images) | 107 | 0 | Yes | No | No | No |
| Abandoned Waterpark: Restoration Simulator | +60.7K | **Three.js 3D (procedural)** | **249** | **0** | **Yes** | **Yes** | **Yes** | **Yes** |
| Cheat Sheet: 3D Exam Stealth | +60.6K | Three.js 3D | 97 | 3 | Yes | Yes | No | Yes |
| Throw Food for Animals (`5/5` web + Android `top_picks`) | — | Bundled engine | 3,487 | 0 | Yes | Yes | No | No |

**What the backend data directly proves (`SEEN`):**
- **5/5 (100%)** use `lib.saveUserGameState`.
- **4/5 (80%)** enable `persistent_storage_config.leaderboard` (every single top-5 game that appeared in Players' Choice or Android trending has a leaderboard; `Kitten Princess Rescue` has no leaderboard and appeared 0/5 in both `web:top_picks` and `android:top_picks`).
- **`Abandoned Waterpark: Restoration Simulator`** proves that a **lightweight procedural Three.js 3D restoration game with 0 `.glb` models (249 KB code)** using **all four Astrocade levers** (`saveUserGameState`, leaderboard, `lib.share`, `lib.haptics`) reaches **+60.7K plays/24 h** at 4.7 days old.
- Why fresh 3D `Wash Island` instead of continuing `prototypes/muddy-pet-rescue/` (2D, paused at M1): `muddy-pet-rescue` targets `toys`, which explicitly forbids leaderboards, upgrades, and currency (`SEEN`, `theme-taxonomy.json`). `Wash Island` follows the proven **procedural Three.js 3D (0 `.glb`) + leaderboard + save + share** stack of `Abandoned Waterpark` while keeping rescue-and-before/after appeal.

**Evidence boundary for this entire plan:**
- **Backend requirements (`SEEN` only):** exclusively the verified gates in `docs/astrocade-distribution-playbook.md` §0.1 (`plays_threshold: 200 / min_p50_secs: 40`, 5 s `hadInput` heartbeat, 0-interaction drop, `min_p75: 75`, `featured_min_p50: 50`, `top_picks` 50K + `15×retention + 10×(>300s)`, `toys` leaderboard ban, `FEED_GAME_FPS` Optimal `40+`, 30-day boost windows, per-language and web/app split).
- **Owner studio rules (`CLAUDE.md`, not backend requirements):** 31-bone `chibi-base` rig, 8 px HUD grid, text labels on every control, spotlight FTUE, 7 languages, ≤ 2 s load target, `360×780` real-touch + `STUCK=1` audit, owner-made thumbnail.
- **Game design choices (our implementation to clear the `SEEN` gates):** 8 zones across 3 biomes, 24 rescued pets, 5 upgrades, Helper Bot, Foam Surge, Before & After card, 7-day streak chest.

---

## 1. Concept

- **Title:** `Wash Island` (11 characters, 2 plain English words; **0 title collisions** in `origin/traffic-data:meta.json`; zero brand IP; zero bigram echo of sibling or competitor titles).
- **Listing description (143 chars, unique for `knn_dedup: "dedup-description"`):**
  `Blast thick mud off a forgotten 3D island, rescue shivering pets & rebuild sunny pools, slides and cafes! Upgrade your blaster & top the board!`
- **Pitch:** A storm buried a sunny 3D island park in thick mud and trapped adorable pets in the rubble. Drag one finger to run and blast mud away with a turbo water jet, rescue shivering animals, and rebuild 8 sparkling attractions into a thriving island sanctuary.
- **Fantasy:** Satisfying, instant visual transformation — turning dull mud-caked ruins into a colorful, animated paradise teeming with rescued pets who play on the rides you restored.
- **Audience:** Kids and casual mobile players (ages 6–14+), tall phone portrait (`360×780` to `720×1280`), tablet, and desktop; 7 languages from day 1 (`en`, `ar` RTL, `es`, `vi`, `hi`, `bn`, `id`).
- **Target Astrocade theme row (`SEEN`):** `simulation` (explicitly NOT `toys`, allowing Weekly Leaderboard, Sun Coins, upgrades, and progression; avoids `hidden_theme_rows: ["minecraft", "chess"]` and `premium_row_dedup_themes: ["chess", "merge", "creative", "minecraft"]`).
- **Thumbnail:** Owner's job (Larisha makes and sets it; we never generate, propose, or set a thumbnail).

---

## 2. Core Loop (Mapped Strictly to `SEEN` Backend Gates)

- **Frame 1 / 0–5 s (Prevents 0-interaction drop; triggers `POST /games/{id}/plays` on first gesture):**
  - Loads straight into live 3D **Zone 1: Sunny Plaza** — ocean waves moving, palms swaying, mud-caked Dolphin Fountain ahead, and a shivering muddy Golden Pup waving beside a crate. No title menu, no Play overlay, no instruction wall.
  - First drag or tap anywhere on the play area moves the hero and blasts a pressurized 3D water stream right at the mud.
- **Every < 5 s (`GAME_INTERACTION_HEARTBEAT` 5000 ms; active time counts only when `hadInput === true`):**
  - One-finger thumb drag walks the hero while **auto-aiming** the hydro-blaster at the nearest mud patch or muddy pet in the front cone. Tapping a muddy prop or trapped pet also walks directly to it and washes automatically.
  - Mud patches peel away visibly every 0.4–0.8 s with mud-splat particles, bright clean reveal, escalating chime pitch, and magnetic Sun Coins — keeping fingers actively steering/tapping with zero passive waits > 5 s and zero blocking cutscenes.
- **0–40 s and 40–90 s (`{"plays_threshold":200,"min_p50_secs":40}`, `theme min_p75:75`, `featured_min_p50:50`, `sig_threshold:90s`):**
  - ~15 s: Muddy Pup #1 finishes washing -> brief 0.9 s non-blocking camera ease shows it shake dry into a fluffy golden pup with hearts and follow the hero.
  - ~30–40 s: Dolphin Fountain hits 100% clean -> glowing **Build Pad** activates beside the hero (golden ground trail FROM hero TO pad, label `Build!`). Stepping onto it pops the repaired fountain upward with live rainbow water jets + coin shower + skippable eye-level Before & After mini-banner (`Share` + auto-continue).
  - ~45–90 s: Trail leads directly to the **Upgrade Stand** (first affordable upgrade: `Nozzle Lv.2`, visibly wider water beam!) and **Zone 2: Splash Slide** (trapped River Otter + giant mud-covered water slide). Zero fail states, zero Game Over wall.
- **2–5+ min and 10+ min (`spr_groups: [120s, 300s]`, Players' Choice `deep_spr_threshold_sec: 300`):**
  - Continuous 3D island expansion across **8 Zones in 3 Biomes** (zero loading screens between zones) + **5 visible upgrades** (including a floating 3D **Helper Sprinkler Bot** unlocked around minute 2–3) + **Foam Surge** active burst button charged every ~12 s of washing + **24-Pet Island Album** + repeatable **Golden Storm Bonus Waves** once all 8 zones shine.
- **D1 / D3 / D7 Return (`retention_weight: 15`, heartbeat retention windows `D1 24–48h`, `D3 72–96h`, `D7 168–192h`):**
  - Versioned progress saved via `lib.saveUserGameState` (waits for initial read before writing, merges cleanly on late read).
  - **Daily Rare Visitor & Golden Mud (`YYYYMMDD` local-date guard; clock rollback never pays twice):** Every new calendar day spawns a 5×-coin Golden Mud Patch, one rotating Daily Rare Pet (8 rare variants), and a **7-Day Streak Chest**.
  - **Weekly Shine Leaderboard (`weekly-leaderboard-2: tabs-default-weekly`):** Tracks **Weekly Shine Score** (patches cleaned + pets rescued + zones rebuilt during the current UTC ISO week, resetting Monday 00:00 UTC so newcomers can always climb — lesson 142), submitted directly via `lib.addPlayerScoreToLeaderboard(score).catch(() => {})` with live rank pill in HUD.
  - **Before & After Share (`lib.share`):** Offered on zone completions and pet milestones; calls `lib.share({ title, text })` with NO `image` parameter so the host uses Larisha's live thumbnail (`CLAUDE.md`).

---

## 3. Controls

| Input | Action |
|---|---|
| Touch drag anywhere on canvas | 1:1 floating virtual thumbstick moves hero in exact thumb direction (even during camera beats) and auto-sprays nearest mud/pet in front arc |
| Single tap on muddy prop / pet / pad | Smooth walk-to-target and immediate wash or build |
| Tap `Surge` HUD button (or `Space` on desktop) | Triggers 3 s wide **Foam Surge** rainbow burst when gauge is full |
| Tap `Upgrades` / `Pets` / `Rank` / `Sound` / `Lang` HUD pills | Opens compact content-fitted modal or toggles setting |
| Desktop keyboard (`WASD` / Arrow keys) | 8-directional movement + auto-spray; `Space` = Foam Surge |

**Mandatory Touch & Host Safety (`CLAUDE.md`, lessons 132, 133, 135):**
- Never latch a single pointer ID permanently: any new finger (including non-primary touches under `STUCK=1` browser-held finger) takes over smoothly if the prior pointer is idle > 0.4 s, and `blur` / `lostpointercapture` / `pointercancel` always release the stick.
- Never call `stopPropagation()` on `touch*` so every gesture reaches `document` for Astrocade telemetry.
- Never call `setPointerCapture` when `e.target.closest('button')`; all HUD buttons fire cleanly on `pointerup` / `tap()` (surviving held fingers without double-firing).
- `window.run('edit')` renders the live animated island preview without accepting input or saving state; repeated `window.run()` calls dispose cleanly before re-initializing.

---

## 4. Progression

| Biome | Zones & Attractions | Rescued Hero Pets | Unlock / Cost Curve |
|---|---|---|---|
| 1. Sunny Cove | Z1 Dolphin Fountain, Z2 Bubble Splash Slide, Z3 Waffle Pier Cafe | Golden Pup, River Otter, Calico Cat (+ 5 side strays) | 0 -> 120 -> 350 Sun Coins (0–2.5 min) |
| 2. Coral Park | Z4 Giant Ferris Wheel, Z5 Tidepool Aquarium, Z6 Rainbow Carousel | Red Panda, Sea Turtle, Corgi (+ 6 side strays) | 750 -> 1,400 -> 2,400 Sun Coins (2.5–6 min) |
| 3. Lantern Ridge | Z7 Hot Spring Spa, Z8 Starlight Lighthouse | Shiba Fox, Baby Dragon (+ 5 side strays) | 4,000 -> 6,500 Sun Coins (6–10+ min) |
| Daily & Weekly | 8 Daily Rare Visitors (rotating `YYYYMMDD`), Golden Storm waves | Crown Penguin, Sakura Bunny, Starlight Axolotl, etc. | Repeatable D1–D7+ return & Weekly Shine Board |

**5 Upgrades (each with clear gameplay + 3D visual payoff, tuning in `config.js`):**
1. `Nozzle` (Lv 1–5): wider spray cone + dual-stream brass nozzle at Lv 3+.
2. `Power` (Lv 1–5): faster mud dissolution + shimmering rainbow foam mist.
3. `Boots` (Lv 1–5): faster run speed + cyan water-dash footsteps.
4. `Magnet` (Lv 1–5): wider coin pull radius + golden arc trail.
5. `Helper Bot` (Lv 0–4): floating 3D friendly sprinkler drone orbiting the hero and auto-washing nearby mud.

---

## 5. Art and 3D Direction (Game Quality Standard — Three.js r187)

- **Hero character (`chibi-base` reuse):** Uses [`prototypes/chibi-base/chibi.js`](file:///home/antigravity/corranot/game-astrocade-ku/prototypes/chibi-base/chibi.js) — an anatomical 31-bone skinned chibi skeleton (pelvis, spine 1–3, neck, head, clavicles, shoulders, elbows with forearm twist, wrists, thumb, fingers, hips, knees, ankles, toes; clamped hinges, zero candy-wrapper pinching). Styled in sunny turquoise overalls, yellow bucket hat, rain boots, and a multi-part 3D **Hydro-Blaster backpack & nozzle** attached to `chest` and `handR`. Always animated: breathing, blinking, looking toward the active target, leaning into spray recoil, celebrating rescues.
- **Pets (authored multi-part 3D, never passive):** Sculpted multi-part heads, ears, snouts, expressive blinking eyes, bobbing collars, and wagging tails. Muddy state visibly shivers and waves; rescued state shakes dry, jumps excitedly, follows briefly, then lives actively in its restored zone (sliding, splashing, waving when the hero passes). Stress-pose checked for zero clipping.
- **World & materials:** Sun-drenched stylized coastal park on a sculpted turquoise ocean. Warm sandy ground, planked boardwalks, swaying curved palm trunks with layered fronds, detailed multi-part attractions (curved dolphin sculpture, spiral water slide, café awning with tables, spinning ferris wheel, lighthouse beacon). Mud layers use dark earthy bumpy clusters (`ΔE ≥ 22` against clean pastel/saturated stone, wood, and painted colors — white props never placed on white surfaces).
- **Lighting & comfort (`ASTROCADE.md` §0 glare guard):** One warm sunlit `DirectionalLight` (intensity ~2.0, `PCFShadowMap` refreshed every 2–3 frames) + sky/sand `HemisphereLight` + gentle atmospheric turquoise horizon fog + ACES Filmic tone mapping (`exposure ~0.92`). Zero full-screen white flashes (vignettes ≤ 0.12); glare verified per scene (`near-white ≤ 1.5%`, `bright ≤ 12%`, `mean ≤ 165`).
- **Camera:** Smooth 3/4 follow camera calibrated for `360×780` tall narrow phones (hero framed slightly below center so the attraction ahead fills the upper 60% of the screen, never hidden behind HUD), bounds-clamped at all 4 island edges so the hero is always framed with zero wall clipping.

---

## 6. VFX (Layered 5-Beat Juice, Mobile Pooled)

Every interaction triggers multi-layered feedback (no single flat puff) using pooled `InstancedMesh` particles:
1. **Hydro-Jet Spray:** Curved translucent water ribbon + streaming foam droplets + rippling wet decal ring on contact point.
2. **Mud Peel Impact:** Gravity-arcing dark mud chunks + turquoise splash ring + bright clean-reveal glints + subtle nozzle recoil.
3. **Pet Rescue Beat (0.9 s, non-blocking, queued with cooldown):** Camera smoothly eases closer, 60 ms hit-stop, soap-bubble burst, rising pink/gold hearts, joyful spin hop, then camera eases back while thumb controls remain 1:1.
4. **Zone Restore Beat (1.2 s, non-blocking):** Camera eases to frame the attraction, warm dust/sparkle shockwave, elastic scale-bounce pop-in of the restored 3D structure, confetti arc, and permanent water/spin animation turns on.
5. **Foam Surge:** Expanding pastel rainbow-foam wave + decaying sinusoidal micro-shake (honors `prefers-reduced-motion`).
6. **Ambient Life:** Gentle ocean wave shimmer, drifting sunlit pollen motes, swaying palms, animated fountains/rides, splashing pets.

---

## 7. Audio

- **Music:** Procedural Web Audio tropical marimba + soft ukulele groove (audible on phone speakers under SFX, zero external MP3 boot delay, starts cleanly on first gesture/unmute, toggleable via HUD `Sound` button).
- **SFX (randomized pitch ±10% to prevent ear fatigue):**
  - Continuous pressurized water spray + bubbly scrub sound whose harmonic rises smoothly as a target approaches 100% clean.
  - Juicy wet pop on each peeled mud patch.
  - Ascending marimba/bell combo chime on coin pickups.
  - Cheerful pet chirp + sparkle chord on rescue; warm celebratory fanfare on zone restore; crisp mechanical click + chime on upgrade.
- **Haptics:** Optional guarded `lib.haptics.play('tap' | 'success')` — never required since haptics are unsupported on web.

---

## 8. UI, HUD Grid, FTUE & Localization

- **Strict 8 px HUD Grid (`CLAUDE.md`):** Unified CSS tokens `--m` (safe-area margin), `--g` (gap), `--h` (shared pill/button height ≥ 48 px CSS / 96 px at 720×1280). Left column: `Coins`, `Clean %`, `Rank`. Right column: `Upgrades`, `Pets`, `Sound`, `Lang`. Top center: single compact **Goal Bar** (`Wash the Puppy`, `Build Fountain`, etc.). Bottom right: `Surge` charge button (clear of thumbstick area). Panels fit strictly to content (zero dead whitespace).
- **Text Label on Everything (`CLAUDE.md` mandatory):** Every single icon, button, pickup, goal, and FTUE step displays a crisp 1–3 word localized text label alongside its icon — nothing relies on icons alone.
- **Guidance FROM Hero TO Goal:** Glowing animated chevron trail on the ground starting at the hero's feet and curving toward the current objective, plus an edge pointer on the hero's side when off-screen (never an arrow hovering downward over the goal).
- **Interactive Spotlight FTUE:** Soft dimmed cutout highlighting Target 1 (muddy puppy/fountain) with a short one-sentence hint -> advances ONLY when the player performs the real drag/wash action (never tap-to-continue) -> Step 2 highlights Build Pad -> Step 3 highlights first Upgrade. Follows moving targets, skips completed steps, saves completion permanently, includes a `Skip` button.
- **7 Languages (`en`, `ar`, `es`, `vi`, `hi`, `bn`, `id`):** Auto-detected from `navigator.languages` (fallback `en`), manual `🌐` switcher saved in `lib.saveUserGameState`. All strings live in a single data table (`modules/strings.js`), Arabic mirrors HUD/bars RTL with LTR numerals, Baloo / Noto webfont fallbacks ensure zero missing glyphs across Arabic, Hindi, and Bengali.

---

## 9. Performance Plan (Target 60 FPS, `FEED_GAME_FPS` Safe)

- **Fast first load (≤ 2 s on throttled 4G phone):** Minified Three.js r187 (`three.module.min.js` + `three.core.min.js`) via `preconnect` + `modulepreload` + `<script type="module" data-lib>` setting `window.THREE` + `three-ready` event (zero top-level `THREE` imports; offline vendor via `.claude/scripts/vendor-three.sh` for local tests). Procedural geometry and lightweight shared materials mean zero multi-MB model downloads before frame 1. Biomes 2–3 attractions defer construction until after frame 1 renders.
- **Mobile GPU budget (`fpsMin ≥ 40`, tight `fpsStd`):**
  - Target ≤ 60 draw calls on screen via `InstancedMesh` (mud patches, coins, palms, foam/mud/confetti particles) and merged static island props.
  - Zero per-frame object allocations and zero per-frame DOM writes (HUD updates only on changed integers/states).
  - Single shadow-casting directional light (`512×512` medium / `1024×1024` high, updated every 2–3 frames).
- **Adaptive Quality (`modules/config.js`):** Monitors rolling frame time; if FPS drops under 45, gracefully steps DPR down (`1.5 -> 1.0`), trims pooled particle caps, and increases shadow skip interval to protect `fpsMin` and PowerVR Android GPUs.
- **Lifecycle safety:** `destroy()` removes all listeners, clears timers, disposes geometries/materials/textures, and calls `renderer.forceContextLoss()`.

---

## 10. Test & QA Plan

1. **Automated Logic Tests (`tests/logic.test.mjs`):** Mud cleanup progress, coin/upgrade economy bounds, Monday UTC weekly score reset, `YYYYMMDD` daily streak anti-rollback, versioned save migration/late-read merge/corruption clamping, 7-language string completeness.
2. **Astrocade Bundle & Lint Checks:** `node tools/astrocade-bundle-test.js prototypes/wash-island`, `bash tools/ci-checks.sh prototypes/wash-island/`, zero `console.error`, zero `localStorage`/cookie/unauthorized network calls, direct `lib.*` calls verified.
3. **Full Real-Touch Playtest Audit at `360×780` (`CLAUDE.md` VERY MANDATORY):** `tools/touch-audit/audit.js` firing real CDP `touchstart`/`pointerdown` (`pointerType: 'touch'`) in **both normal AND `STUCK=1` held-finger modes** from frame 1 through loading, FTUE, washing, pet rescue, fountain rebuild, upgrade, Before & After card, share, leaderboard, and biome unlock — with retained screenshot proof of every step.
4. **`hadInput` Gap & FPS Probes (lesson 136):** Confirm longest idle gap during gameplay stays **< 5 s** (target < 3.5 s), and measure both full-flow and no-poll idle FPS (`fpsMin`, `fpsStd`, `fpsP50`).
5. **Visual, Layout & Comfort Audits (`look.js`, `contrast.js`, `layout.js`, `glare()`):** Full-size `360×780` shots + 2× crops of every button and text in all 7 languages (checking Arabic RTL, Hindi, Bengali fonts), `ΔE ≥ 22` contrast, glare limits, zero dead letterbox bands, zero chibi/pet clipping, verified line by line against `docs/owner-complaints-checklist.md`.
6. **Soak & Bug Hunter (`soak.js`):** Leak check (GPU objects, memory, frame-time drift) + fresh-eyes bug-hunter subagent pass (every bug fix verified with a mutant-failing regression test).
7. **Post-Publish Live Check:** Pull real uploaded draft before publish, confirm `servedVersionId`, and measure Web + Android + iOS row visibility across ≥ 5 fresh guests (`en` & `id`, `dayN = 0` & `dayN ≥ 1`).

---

## 11. Milestones & 30-Day Update Roadmap

- **M1 — Playable Core Slice (Zone 1: Sunny Cove):**
  - *Scope:* Three.js r187 boot ≤ 2 s, `chibi-base` hero + hydro-blaster, 1-finger move + auto-wash mud reveal, Puppy #1 rescue + Dolphin Fountain rebuild + non-blocking cinematic beats, layered VFX + Web Audio music/SFX, spotlight FTUE, 8 px HUD grid + 7 languages + hero-to-goal trail.
  - *Done when:* `bundle-test.js` and `tests/logic.test.mjs` pass, frame 1 playable in ≤ 2 s on throttled profile, M1 `360×780` shots look clean with zero clipping/glare.
- **M2 — Full 5+ Min Depth, Economy & Retention:**
  - *Scope:* All 8 zones across 3 biomes, 24 rescued animated pets + album, 5 upgrades (incl. Helper Bot), Foam Surge, Before & After card with `lib.share`, Weekly Shine Leaderboard (Monday UTC reset), `lib.saveUserGameState` + `YYYYMMDD` Daily Rare Visitor & 7-day streak chest, `run('edit')` preview.
  - *Done when:* 5-minute playtest runs smoothly across zones with save/reload persistence, weekly reset, and daily anti-rollback all proven by tests.
- **M3 — AAA Polish, Touch Audit & Draft Upload Candidate:**
  - *Scope:* Full lighting/material/contrast/glare polish, adaptive quality verification (`fpsMin ≥ 40`), 7-language visual shots + 2× crops, mandatory `360×780` real-touch audit (normal + `STUCK=1`), `hadInput` gap audit (< 5 s), `soak.js`, bug-hunter pass, `docs/owner-complaints-checklist.md` 100% checked.
  - *Done when:* 10/10 across every discipline, uploaded to Astrocade via `save_draft` and verified live pull, ready for Larisha's thumbnail and single clean first publish (only when 0 other Larisha games appear in live `beta`).
- **30-Day Post-Launch Update Roadmap (riding `update_recency_boost` half-life 3 d & `play_boost` up to 10K plays):**
  - *Update 1 (Day 3–4):* Biome 4 — **Glacier Cove** (2 icy hot-spring zones + 6 polar pets + Ice-Melt Nozzle visual).
  - *Update 2 (Day 7–8):* **Golden Tide Weekend Event** (starts from Zone 1 and repeats weekly so it never stops dead, lesson 104).
  - *Update 3 (Day 12–14):* **Pet Costume Closet & Before/After Sticker Frames** (lifts `lib.share` & D7 return).

---

## Explicit Approval Needed

No code has been written. Reply with approval (or requested changes to title, theme, zones, or upgrades) to start **M1**.
