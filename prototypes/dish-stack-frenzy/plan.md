# Dish Stack Frenzy: Cozy Kitchen — Master Storyboard, AAA GDD & Technical Execution Blueprint

**Status:** APPROVED BLUEPRINT FOR CLAUDE CODE FULL AAA EXECUTION (M1 -> M2 -> M3 -> Draft Upload via Astrocade MCP).
**Date:** `2026-12-02` (approved via `/grill-me` + `/plan` + `/goal`).
**Target Folder:** `prototypes/dish-stack-frenzy/`
**Execution Owner:** **Claude Code** (must follow every spec below verbatim; zero assumptions, zero skipped QA gates).

---

## 0. Mandatory Evidence Boundary (`[SEEN]` Only — Zero Assumptions)

Every rule in this document is explicitly tagged per `.claude/rules/astrocade-backend-evidence.md`:
- **`[SEEN]`** — directly verified in Astrocade live backend/runtime (`docs/backend-seen-live.md`, `docs/astrocade-distribution-playbook.md` §0.1, `production/market/2026-12-02T1315-full-backend-deep-dig/report.md`, production build `dpl=PROD-46722105511-1`). Only `[SEEN]` facts are Astrocade platform gates.
- **`[STUDIO RULE]`** — owner standing rules in `CLAUDE.md`, `ASTROCADE.md`, and `docs/owner-complaints-checklist.md`.
- **`[DESIGN CHOICE]`** — our game design implementation engineered to clear `[SEEN]` gates.
- **`[INFERRED]`** — strategic projection from `[SEEN]` data (never enforced as a backend rule).
- **`[UNKNOWN]`** — unexposed server internal.

### 0.1 Verified Astrocade Backend Gates Applied to This Game (`[SEEN]`, 2 Dec 2026)

| Gate / Mechanism | Exact Verbatim `SEEN` Rule | Source | How `Dish Stack Frenzy` Satisfies It (`[DESIGN CHOICE]`) |
|---|---|---|---|
| Play count & 0-interaction drop | `POST /v3/games/{id}/plays` on Play tap or `instantPlayTrigger`; 0-interaction sessions dropped | JS `3z89zciikr11m.js`, `0t6dhg1_dyy1h.js` | Live sunlit 3D kitchen & steaming open dishwasher run on frame 1 (zero blocking title modal); first tap immediately hops a gleaming ceramic plate into the foreground stack. |
| Active-time heartbeat & expiry | `GAME_INTERACTION_HEARTBEAT` every `5000 ms`, server `max_heartbeat_age_in_secs: 15`, `ActiveGameSessionTracker` counts `onActivePlay` **only when `sawHeartbeat && hadInput === true`**; `GAME_PLAY_30S` at `active_ms >= 30000` + `gestures > 0` | `Statsig CFG 4241207897`, JS `19nyn3kf0j8yr.js`, `0y644js3sinla.js` | Tap-to-stack + swipe/tap-to-cabinet cadence produces natural thumb input every `0.8–2.2 s`; zero blocking cutscenes `> 0.85 s`. |
| Cold-start / dead-game cutoff | `{"plays_threshold":200,"min_p50_secs":40}` | `Statsig CFG 288433364` | First 40 s guarantees: Instant 3-Plate Stack & Cabinet Swipe (`6 s`) -> Wobble `x4` Bowl Combo (`18 s`) -> First Dishwasher Shift Cleared + Coin Shower (`34 s`) -> First Upgrade Ready (`40 s`). Zero harsh 20 s Game Over! |
| Gallery & Home row floors | Gallery cold insert `cold_game_insert_fraction: 0.075` (`lower_play_threshold: 75`, `min_p50: 40`), theme row `min_p50: 40` & `min_p75: 75` (`theme_row_cold_game_insert_fraction: 0.25`), `featured_min_p50: 50`, Home `score_gallery_ctr_weight: 0` (`p50*1 + spr*1`), diversity `spr_groups: [120s, 300s]` | `Statsig CFG 338691910`, `CFG 3478718458` | 4 unlockable kitchens + 5 permanent upgrades + 12 3D dish sets push median session past `75–150 s` and deep sessions past `300 s`. |
| Players' Choice (`top_picks`) & Ad Ladder | `min_plays: 50000`, `retention_weight: 15`, `deep_spr_weight: 10` (`>300 s`), `p50_weight: 0.033`, `p75_weight: 0.01`, `knn_dedup: "dedup-description"`; `PassbackSignalTracker` values `OWNED_RETURN_D1_7_5_MINUTES` `$5`, `15m` `$15`, `30m` `$30` (and `D8_30`) | `Statsig CFG 3478718458`, JS `0y644js3sinla.js` mod `94481` | **Daily Rinse Vault** (`16 h` / next calendar day `2×` Golden Rinse Frenzy for `5 min`) + **7-Day Streak** + **3 Daily Bounties (`YYYYMMDD`)** + **Weekly Combo Leaderboard** + `lib.saveUserGameState`. |
| Web `capabilities.needs` hard blocker | `163l_g10al3p5.js` mod `819997`/`532269`: setting ANY of `haptics/motion/camera/mic` to `"recommended"` OR `"required"` makes Web `playContextCdnUrl` return `undefined` | JS `163l_g10al3p5.js` (`dpl=PROD-46722105511-1`) | Set `capabilities: { "needs": { "haptics": "optional" } }` ONLY — never `"recommended"` or `"required"`. |
| Taxonomy & anti-trap rules | `hidden_theme_rows: ["minecraft","chess"]`, `premium_row_dedup_themes: ["chess","merge","creative","minecraft"]`; `toys` forbids score/levels/shop/leaderboard; `polish_level: high/exceptional` cites juicy feedback, optimized loading, leaderboard support, well-thought-out code | `Statsig CFG 1130303889`, `CFG 2545188187`, `CFG 3478718458` | Zero `'merge'`, `'wash'`, `'craft'`, `'mine'`, `'hyperwash'` words; targets `puzzle` + `cooking` + `arcade` (all live `5/5` Web + Android + iOS on 2 Dec); clean modular `dsf-*.js` codebase (`gcm2` multi-file) for `G1F1-ranking-semantic-code`. |
| FPS, load time & errors | `FEED_GAME_FPS` logs `fps`, `fpsMin`, `fpsStd`, `fpsP50`, `fpsP90`, `fpsP99` (Optimal `40+`); `console.error` emits `GAME_ERROR`; UI TTFI benchmark `< 5 s` | JS `0y644js3sinla.js`, `1eq6hrpj0sw-x.js`, `37svu44lwn72f.js` | Procedural Three.js r187 WebGL (`0 .glb`, zero chibi rig overhead, `<= 250 KB` code), `<= 50` draw calls via `LatheGeometry` + `InstancedMesh`, adaptive DPR (`1.5 -> 1.0`), `0` `console.error`. |
| Social & cover publishing | `weekly-leaderboard-2: tabs-default-weekly`, `leaderboard-share-experiment: share-to-compete-dynamic-thumbnail`, `share-on-replay: copylink`; `set_thumbnail` updates draft only (must set still WebP BEFORE `publish_game`; passes OpenAI + Rekognition `CFG 3530317660`); `15/15` Top-15 daily winners use still covers (`0%` GIF) | `/api/exp-vardata`, `CFG 3530317660`, live `v3/games` | Weekly Combo Score resets Monday `00:00 UTC`; `lib.share({ title, text })` (omitting `image` arg so host uses Larisha's live WebP cover). |
| Launch timing & beta penalty | `max_plays_for_beta: 75` (Lambda `CFG 2934266991` `max_plays: 150`), `max_plays_for_new: 150`, `beta_same_creator_penalty: 0.25`, `user:publishes:day: 2` (`CFG 1244603571`) | `Statsig CFG 3478718458`, `2934266991`, `1244603571` | Publish only after previous new games (`Mutant Lab` / `Kitty Winter Skate`) clear `>= 150–200` plays and Larisha gives publish greenlight. |

---

## 1. Concept, Listing SEO & Target Surfaces

- **Final Title:** `Dish Stack Frenzy: Cozy Kitchen`
  - Keyword coverage (`[SEEN]` 2 Dec live rows): `Dish` & `Kitchen` (`cooking`, live `5/5` Web + Android + iOS), `Stack` & `Cozy` (`puzzle`, live `5/5` Web + Android + iOS), `Frenzy` (`arcade`, live `5/5` Web + Android + iOS).
  - Safety checks: `0` `'Wash'` words (zero `knn_dedup` overlap with `Wash Island` and zero pressure-washing confusion); `0` `'Merge'` words (`premium_row_dedup_themes`); `0` `'Craft'`/`'Mine'` words; `0` `'Hyperwash'` / Unity Play IP.
- **Unique Listing Description (147 chars, crafted for `knn_dedup: "dedup-description"`):**
  `Unload a sunlit 3D dishwasher! Tap matching plates and mugs into wobbly mega-stacks, swipe them into cabinets before trips run out & upgrade 4 kitchens!`
- **Core Fantasy (`[DESIGN CHOICE]`):** Tactile, rhythmically satisfying sunlit 3D kitchen emptying — inspired by the joyful *"empty the dishwasher, stack matching dishes high, swipe them home in limited trips"* core of `HYPERWASH`, engineered natively for one-thumb mobile portrait (`360×780` to `720×1280`) with escalating stack wobble physics, Sparkle Fever, and deep 4-kitchen progression.
- **Target Audience (`[STUDIO RULE]`):** Casual & puzzle-arcade players (ages 6–35+), instant zero-text visual clarity backed by full labels in 7 languages (`en`, `ar` RTL, `es`, `vi`, `hi`, `bn`, `id`).
- **Thumbnail (`[STUDIO RULE]`):** Owner-made still WebP by Larisha. Claude Code NEVER calls `generate_thumbnail` or `set_thumbnail`. Any title text written on the cover must match the game's title word-for-word (`Dish Stack Frenzy: Cozy Kitchen` or `Dish Stack Frenzy`, never an older or different word — `CLAUDE.md` 2 Dec 22:38 WIB).

---

## 2. Explicit Frame-by-Frame Storyboard (10 Complete Beats: 0 s through Day 7)

Every beat specifies exact **Camera Framing**, **3D Visuals**, **Player Action**, **System Feedback (5-Beat VFX/SFX/HUD)**, and **Gate Served**.

### Beat 0 — Muted Feed Preview (`window.run('edit')`) & Frame 1 Boot (`0.0–1.5 s`)
- **Camera:** First-person / tabletop 3/4 cozy kitchen camera (`pos: (0, 6.2, 6.9)`, `lookAt: (0, 1.45, -0.4)`, `FOV: 46` on `360×780` portrait; responsive aspect framing so ALL cabinets & rack slots stay 100% inside the safe playfield on `360×640`, `360×780`, `720×1280`, and `16:9` desktop!).
- **Viewport Composition (First-Person Tabletop — Zero Chibi Rig):**
  - **Top 32%:** Sunlit cream-tile backsplash + wooden countertop ledge + **3 gleaming labeled cabinets** (`Plates` left coral trim, `Bowls` center sage-mint trim, `Mugs` right sky-blue trim; expands to 4 cabinets in Kitchens 2–4) with translucent glass doors and soft warm interior glow.
  - **Middle 26%:** **Foreground Active Stack Tray** (`(0, 1.85, 2.35)`) — warm walnut-and-linen landing pad where picked dishes leap into a tall, physically wobbling tower right in front of the player, flanked by the glowing `SWIPE UP` / `CABINET` indicator & live multiplier badge.
  - **Bottom 42%:** **Open Stainless-Steel Dishwasher Door & Rolling Dish Rack** (`(0, 0.35, 3.3)` to `(0, 0.35, 0.5)`) loaded with `12` glossy freshly-rinsed 3D dishes (`4` coral Dinner Plates, `4` mint Soup Bowls, `4` sky Coffee Mugs), warm steam wisps rising, subtle porcelain gleam sweeps passing across rims.
- **Edit Mode (`run('edit')`):** Auto-plays a live kinetic demo every `2.4 s`: 3 coral plates leap into a wobbly stack, then zip upward in a sparkly arc into the open `Plates` cabinet with confetti stars! HUD hidden (`.hud.edit > * { display:none }`); zero state writes, zero input listeners.
- **Play Mode (`run('play')`):** Zero title screen, zero modal wall. Live steaming dishwasher responds on frame 1.

### Beat 1 — First Tap & First 3-Stack Swipe (`1.5–10 s`) — *Clears 0-Interaction Drop & `POST /plays`*
- **FTUE Step 1 (Interactive Spotlight):** Soft warm spotlight illuminates the 3 matching coral **Dinner Plates** in the rack (`Tap matching plates to stack!` + `Skip` button).
- **Player Action:** Taps a coral plate (`pointerdown` fires immediately!).
- **5-Beat Feedback:**
  1. `0 ms` anticipation squash on rack slot + crisp porcelain pop (`C5` note).
  2. `60 ms` parabolic arc flight from rack slot to Foreground Stack Tray (`0.18 s` cubic ease-out).
  3. `240 ms` ceramic clink (`E5` on 2nd plate, `G5` on 3rd plate — ascending pentatonic scale!), subtle squash-and-stretch on stack base, tiny soap-bubble sparkle ring, stack begins gentle playful spring-damper wobble (`±4 deg`).
  4. `320 ms` **FTUE Step 2:** The matching **`Plates` Cabinet** door swings open with a bright golden halo and animated upward chevron ribbon FROM the active stack TO the `Plates` cabinet (`Swipe up or tap Plates shelf!`).
  5. Player swipes up toward `Plates` cabinet **OR** taps the `Plates` cabinet directly -> entire 3-plate stack launches cleanly into the shelf, stacks neatly inside, cabinet sparkles, **`NICE STACK! ×2  +360`** pops at eye level, `Trips` decrements `5 -> 4`, coins fly to top-left counter (`+18 Coins`), `Sparkle Fever` meter fills `+25%`.

### Beat 2 — Wobble Risk-Reward & Mega-Stack Tension (`10–25 s`) — *Clears `GAME_PLAY_30S` & `hadInput`*
- **Player Action:** Player sees 4 mint **Soup Bowls** + 2 more bowls revealed underneath -> keeps tapping to push stack height from `3 -> 4 -> 5 -> 6`!
- **Visual & Audio Escalation:**
  - At `n = 4` (`×3`): warm amber rim glow + faster wobble (`±10 deg`) + pitched marimba harmonic (`A5`).
  - At `n = 5` (`×4`): golden sparkle trail + wobble warning arc (`±15 deg`, `SAFE` -> `WOBBLY!`) + `+1 BONUS TRIP` badge lights up on stack!
  - At `n = 6` (`×6` MAX SAFE in Kitchen 1 base): pulsing coral-gold halo! Player swipes/taps `Bowls` cabinet just in time -> **6-Bowl Mega-Stack** rockets into the cabinet, `80 ms` triumphant hit-stop, rainbow ceramic chime chord, **`MEGA STACK! ×6  +1,800`**, `+1 BONUS TRIP!`, `+90 Coins`, `Sparkle Fever` hits `100%`!
- **Forgiving Soft-Spill Rule (Zero Early Rage-Quit!):** If the player gets too greedy and exceeds `spillLimit` (`n > maxStableStack + 1` or wobble angle `> 26 deg` while not in Fever): **NO Game Over!** Instead, only the top `1–2` dishes clatter playfully back into empty dishwasher slots with a comedic spring boing + comic dust puff, stack settles safely at `n - 2`, and the player can immediately swipe the remaining stack home!

### Beat 3 — Sparkle Fever Overdrive (`25–38 s`) — *Clears `min_p50_secs: 40`*
- **Trigger:** `Sparkle Fever` meter reaches `100%` -> automatically activates (or player taps pulsing `FEVER!` pill) for **`8.0 s`**.
- **Visuals & Physics:** Kitchen sunlight warms to golden-hour glow, rising iridescent bubbles float softly, **Wobble = `0`** (stack locks rock-solid up to `10` dishes tall!), every stacked dish gives `2×` score & coins, and swiping a Fever stack consumes **`0 Trips`** (`FREE TRIP!`).
- **Result:** Player clears the entire remaining dishwasher in 2 huge joyful arcs -> **Shift #1 Complete!**

### Beat 4 — Shift Clear Celebration & Instant Next Load (`38–60 s`) — *Clears `featured_min_p50: 50`*
- **Event:** Dishwasher rack slides shut with a crisp whoosh, quick gleaming steam cycle (`0.65 s` non-blocking transition!), slides right back open loaded with **Shift #2** (fresh dish layout + `1` sparkling **Golden Bonus Dish** worth `2.5×`!).
- **Compact Eye-Level Banner (Auto-Dismiss `1.4 s`, Never Blocks Input):** `SHIFT 1 CLEAR! +60 Coins · Remaining Trips Bonus +40` + immediate pulsing `Upgrades (1 Ready!)` badge on the right HUD column!
- **No Waiting:** Even while the banner fades, the player can ALREADY tap dishes in Shift #2!

### Beat 5 — First Upgrade & First Dish Set Unlock (`60–120 s`) — *Clears `min_p75: 75` & `spr_groups: 120 s`*
- **Player Action:** Taps `Upgrades` pill -> shrink-fit modal opens right over kitchen showing 5 clear labeled upgrades. Buys **`Steady Hands Lv.2`** (`80 Coins`: `+1` max safe stack height, `-18%` wobble!) and **`Dish Sets` -> `Cobalt Blue Porcelain`** (`120 Coins`) -> instantly sees ALL 3D dishes in the live dishwasher transform into glossy cobalt-rimmed artisan porcelain!
- **Kitchen 2 Tease:** Top progress chip shows `Kitchen 2: Family Farmhouse — 210 / 320 Coins` (reachable in ~2 more shifts!).

### Beat 6 — Kitchen 2 Unlock (`Family Farmhouse`, `120–210 s`) — *Drives `>3–5 min` Flow*
- **Unlock Beat (`320 Coins`):** Non-blocking `0.9 s` kitchen makeover sweep — sunlit sage cabinets + warm oak counter slide in, **4th Cabinet (`Platters`)** unlocks on top, and the dishwasher reveals its signature **2-Tier Pull-Out Upper Tray** (tapping the `Upper Tray` handle or any upper dish smoothly glides the top rack forward/back so players can chain matching mugs across BOTH tiers for `×8` stacks!).

### Beat 7 — Kitchens 3 & 4 Mastery (`3.5–10 min`) — *Clears `deep_spr_threshold_sec: 300` (`top_picks`)*
- **Kitchen 3 — `Glass Bistro Kitchen` (`850 Coins`, ~4 min):** Sleek matte-white & brass bistro shelves; introduces **Crystal Stemware** (`1.8×` points, delicate shimmer + tighter wobble) and **Stacking Espresso Cups** (nest tightly — stack 2× faster!).
- **Kitchen 4 — `Penthouse Chef Kitchen` (`1,700 Coins`, ~7.5 min):** Marble backsplash, warm pendant glow, **Golden Chef Plates** (`2.5×` coins + `+30%` Fever), and endless **Master Rush Shifts** where every 3rd shift offers a high-multiplier **Chef Challenge Load** for top **Weekly Combo Leaderboard** rankings!

### Beat 8 — Daily Rinse Vault & Return Loop (`D1 / D3 / D7 / D8–D30`) — *Clears `retention_weight: 15` & `OWNED_RETURN` `$5–$30`*
- **Session 1 Hook:** After Shift #2 clears, the **Daily Rinse Vault** (chrome timer latch on top-left) charges up and previews: `Tomorrow's Golden Rinse: +250 Coins & 5-Min 2x Frenzy!`.
- **Day 2–30 Welcome Back:** Returning on a new calendar day (`dateKey > lastClaimDate` OR `>= 16 h` elapsed) pops the glowing **Daily Rinse Vault**: awards `250 + (streak - 1) * 75` Coins (Day 1 = `250` up to Day 7 = `700`) + activates **5-Minute Golden Rinse (`2×` Score & Coins)** + unlocks **3 rotating Daily Kitchen Bounties** (e.g., `Deliver 3 Mega-Stacks (5+)`, `Clear 4 Shifts`, `Trigger Sparkle Fever 2x`), directly sustaining `OWNED_RETURN_D1_7_5_MINUTES` (`$5`) and `15_MINUTES` (`$15`)!

### Beat 9 — Weekly Leaderboard & Viral Share Loop (`Anytime >= Shift #1`)
- **Weekly Combo Leaderboard (`Rank` pill):** Calls `lib.addPlayerScoreToLeaderboard(weeklyScore)` (cumulative weekly score across shifts + mega-stack bonuses, Monday `00:00 UTC` reset) & displays Top 10 + Player's exact rank card (`weekly-leaderboard-2: tabs-default-weekly`).
- **Share Trigger (`Share` button in Rank & Shift Milestone cards):** Calls `lib.share({ title: 'Dish Stack Frenzy: Cozy Kitchen', text: 'I stacked a 9-dish tower & hit 14,200 pts in Dish Stack Frenzy! Can you beat my weekly rank?' })` (no `image` arg so host displays Larisha's live WebP thumbnail!).

---

## 3. Tabletop 3D Kitchen Spatial Layout & 4 Unlockable Kitchens (`dsf-world.js`)

All coordinates are right-handed Three.js world units (`1 unit = 0.25 m` tabletop scale). Camera fixed cleanly at `pos: (0, 6.2, 6.9)`, `lookAt: (0, 1.45, -0.4)`, `FOV: 46` (dynamically widens `FOV` slightly up to `52` on ultra-narrow `360×780` screens so side cabinets NEVER clip!).

### 3.1 Exact 3D Zone Coordinates

| Zone | World Bounds `(x, y, z)` | Screen Region (`360×780`) | Exact 3D Elements |
|---|---|---|---|
| **Back Wall & Countertop** | `x: [-5.0, 5.0], y: [0.0, 5.6], z: [-2.6, -1.2]` | Top `0–34%` | Warm cream subway-tile backsplash (procedural canvas normal/albedo), quartz/oak countertop at `y = 1.65`, sunlit window shaft on left, tiny potted basil herb & wooden cutting board props at far corners (`x = ±3.8`). |
| **3–4 Labeled Cabinets** | `y: 3.15, z: -1.75`; 3-cab `x = [-2.2, 0.0, 2.2]`; 4-cab `x = [-2.7, -0.9, 0.9, 2.7]` | Top `14–34%` | Color-coded wooden frame + openable hinged glass door (`pivot` on outer edge, swings open `72 deg` when holding matching dish type!) + crisp floating 3D-aligned DOM pill label (`Plates`, `Bowls`, `Mugs`, `Platters`/`Crystal`) + visible interior stacked dishes growing as you deliver! |
| **Active Stack Stage** | Center `(0, 1.85, 1.45)` | Middle `34–58%` | Floating woven-linen & walnut tray pedestal (`r: 0.85`). Stacked dishes mount on `stackPivot` at `(0, 1.92, 1.45)` with spring-damper tilt (`rotation.z = wobbleAngle`, `rotation.x = wobbleAngle * 0.25`). Animated ground/air chevron points FROM `stackPivot` TO the matching cabinet! |
| **Open Dishwasher Door & Lower Rack** | `x: [-2.4, 2.4], y: 0.35, z: [1.9, 4.3]` (`4 cols × 3 rows = 12 slots`) | Bottom `58–94%` | Brushed stainless-steel open door frame, wire-grid coated rack (`InstancedMesh` tines), `12` evenly spaced slots (`dx = 1.18`, `dz = 0.78`), each slot maps to a generous `>= 54×54 px` CSS touch hitbox via screen-space projection + raycast fallback! |
| **Upper Pull-Out Cup Tray (Kitchens 2–4)** | `x: [-2.2, 2.2], y: 1.05, z: [1.55, 2.45]` (slides `+1.4` forward when active, `4 cols × 1 row = 4 slots`) | Bottom `52–66%` | Sleek stainless top rail with labeled `Upper Tray` pull handle tab; tapping ANY visible upper dish OR the handle slides it smoothly out (`0.22 s`) without canceling active stacks! |

### 3.2 4 Unlockable Modern Kitchens (Exact Progression & Mechanics)

| Kitchen | Unlock Cost | Target Timing | Palette (Glare-Safe `ΔE >= 22`) | New Gameplay Twist | Dish Types (`Cabinet Count`) |
|---|---:|---|---|---|---|
| **1. Sunny Studio Kitchen** | `0 Coins` | `0 s` | Warm cream tile `#EFE8DC`, honey oak `#C8945C`, coral `#E86352`, mint `#3AB09E`, sky `#3D8CE0` | Core Tap-to-Stack + Wobble + Sparkle Fever (`12` lower slots) | Dinner Plate, Soup Bowl, Coffee Mug (`3`) |
| **2. Family Farmhouse Kitchen** | `320 Coins` | `~90–120 s` | Soft sage cabinets `#6C9A7F`, butcher-block `#B87D4B`, butter yellow `#E6B33D`, terracotta `#D66847` | **2-Tier Pull-Out Upper Tray** (`+4` mug/cup slots = `16` dishes/load) + **Pasta Platter** | Plate, Bowl, Mug, Pasta Platter (`4`) |
| **3. Glass Bistro Kitchen** | `850 Coins` | `~3.5–5 min` | Matte slate-teal `#3E6670`, warm brass `#D4A143`, blush ceramic `#E07288`, ice crystal `#62B8D4` | **Crystal Stemware** (`1.8×` score, `0.8×` wobble tolerance — thrilling risk!) + **Nesting Espresso Cups** (stack `2×` tighter/faster!) | Plate, Bowl, Espresso Cup, Crystal Glass (`4`) |
| **4. Penthouse Chef Kitchen** | `1,700 Coins` | `~7–10 min` | Warm travertine `#DCD3C6`, walnut `#5E4332`, emerald `#2F8A6B`, royal gold `#E2A92C` | **Golden Chef Plates** (`2.5×` coins + `+30%` Fever instant fill!) + **Master Rush Shifts** (20-dish double-wave shifts every 3rd load) | Plate, Bowl, Espresso/Mug, Crystal/Gold (`4`) |

---

## 4. Stack Wobble Physics, Scoring & Trip Economy (`dsf-logic.js`)

Pure deterministic fixed-timestep (`1/60 s`, accumulator clamped `dt <= 0.05 s`) logic module — zero Three.js dependency so 100% unit-testable in Node!

### 4.1 Dish-Stacking Rules & State Machine
`IDLE_EMPTY` | `STACKING` | `DELIVERING` | `SOFT_SPILL` | `SHIFT_TRANSITION`

- **Matching Rule:**
  - When `stack.length === 0`, tapping ANY dish in the dishwasher starts a new stack of that dish's `type` (`plate`, `bowl`, `mug`, `platter`, `crystal`, `espresso`).
  - While `stack.length > 0`, tapping another dish of the **same `type`** (or a **Wild Golden Chef Plate** in Kitchen 4, which matches ANY active stack!) adds it onto the stack (`stack.push(dish)`).
  - Tapping a dish of a **different `type`** while holding a stack does NOT fail or waste a trip — instead, if `stack.length >= 1`, a gentle helpful bounce + chime pulses the matching cabinet (`Swipe/Tap [Type] Shelf first!`) OR if the player taps the **`Swap / Drop`** mini-pill (only shown when holding a stack), returns the stack cleanly to open slots with `0` trip penalty!
- **Spring-Damper Wobble Physics (Deterministic, `0` Allocations):**
  - Each dish added injects a playful impulse: `wobbleVel += sign * (1.8 + 0.55 * stack.length) * dishInstability * (1 - steadyHandsReduction)`.
  - Every `1/60 s` tick:
    - `restoringTorque = -stiffness * wobbleAngle - damping * wobbleVel`
    - `gravityTorque = topHeavyGain * Math.max(0, stack.length - safeHeight) * Math.sin(wobbleAngle)`
    - `wobbleVel += (restoringTorque + gravityTorque) * dt`
    - `wobbleAngle += wobbleVel * dt`
  - **During `Sparkle Fever` (`8.0 s`):** `topHeavyGain = 0`, `wobbleAngle *= 0.85`, `maxSafeHeight = 10` — rock-solid mega-stacks!
  - **Parameters (`dsf-config.js`):**

| Parameter | Base Value (Lv.1) | Max Upgraded (Lv.5) | Rationale |
|---|---:|---:|---|
| `baseSafeHeight` | `4` dishes (`5`–`6` risky!) | `8` dishes (`10` in Fever) | Instant thrill on 5th–6th dish in Kitchen 1, grows satisfyingly with `Steady Hands`. |
| `spillAngleDeg` | `26 deg` | `32 deg` | Generous visual warning arc (`14 deg` amber, `20 deg` coral pulse, `26 deg` soft-spill). |
| `softSpillDropCount` | `min(2, stack.length - 2)` | `1` | Never loses whole stack or triggers Game Over; top 1–2 dishes hop cleanly back to rack! |
| `baseTripsPerShift` | `5` trips (for `12` dishes) | `8` trips | Forces smart `3+` stacking without ever soft-locking! |
| `bonusTripThreshold` | `5` dishes in one stack | `4` dishes (Lv.4+) | Rewards brave high stacks with `+1 BONUS TRIP` + celebratory badge! |
| `feverDurationSec` | `8.0 s` | `11.5 s` | Fast, electrifying payoff every `~30–40 s`. |
| `feverChargePerDish` | `7%` (bonus `+12%` on `5+` stack) | `11%` | Guarantees player hits their first **Sparkle Fever** inside the first `25–35 s`! |

### 4.2 Exponential Stack Scoring, Coin & Trip Refill Economy
- **Stack Multiplier Table (`mult(n)`):**
  - `n = 1`: `×1.0` (`60 pts`) · `n = 2`: `×1.5` (`180 pts`) · `n = 3`: `×2.0` (`360 pts`) · `n = 4`: `×3.0` (`720 pts`) · `n = 5`: `×4.5` (`1,350 pts` + `+1 BONUS TRIP`) · `n = 6`: `×6.0` (`2,160 pts` + `+1 BONUS TRIP`) · `n >= 7`: `×(6 + (n - 6) * 2.0)` (capped clean at `×14`).
- **Multipliers Stack Multiplicatively:**
  - `stackPoints = Math.round(sum(dishBasePoints) * mult(n) * kitchenMult * feverMult * goldenRinseMult)`
  - `coinsEarned = Math.max(4, Math.floor(stackPoints / 18) * porcelainPolishMult)`
- **Zero Soft-Lock / Zero Dead-End Rule (`Trips == 0` with dishes left):**
  - If `tripsRemaining === 0` AND dishes remain in the rack: the shift does NOT hard-fail to a depressing Game Over screen! Instead, a cheerful **Shift Wrap Card** banks **100% of all earned coins & score**, shows `Rack 83% Cleared! +120 Coins Earned`, and offers one-tap **`Next Load (+Full Trips)`** (plus an optional `Upgrade Trips` shortcut if affordable) so momentum NEVER breaks!

---

## 5. Upgrades, 12 Collectible 3D Dish Sets, Daily Rinse Vault & Weekly Rank (`dsf-progress.js`)

### 5.1 5 Permanent Kitchen Upgrades (Lv.1 -> Lv.5)

| Upgrade ID | Label | Costs (Lv.2 / 3 / 4 / 5) | Tangible Gameplay Effect |
|---|---|---|---|
| `steady` | `Steady Hands` | `80 / 190 / 420 / 850` | `+1` safe stack height per level & `-14%` wobble impulse per level |
| `trips` | `Extra Trips` | `100 / 240 / 500 / 980` | `+1` starting trip per shift (Lv.2/3/5) & lowers Bonus Trip threshold `5 -> 4` at Lv.4 |
| `fever` | `Sparkle Charger` | `90 / 220 / 460 / 900` | `+15%` faster Fever charge & `+0.9 s` longer Sparkle Fever per level |
| `polish` | `Porcelain Polish` | `110 / 260 / 540 / 1,050` | `+18%` Coins per delivered stack + glossier specular gleam on 3D ceramics! |
| `magnet` | `Magnet Shelf` | `140 / 320 / 640 / 1,200` | Auto-pulls `1` extra matching dish from the rack whenever you tap a dish (`Lv.2`: 20% chance -> `Lv.5`: 65% chance, double-jump joy!) |

### 5.2 12 Collectible 3D Dish Sets (100% Procedural Canvas Textures & Glaze Shaders — Zero External Images)

| # | Dish Set Name | Cost | Procedural Visual Look (`ΔE >= 22` distinct) | Passive Perk |
|---:|---|---:|---|---|
| 1 | `Classic Cream` | `FREE` | Warm ivory ceramic + pastel coral/mint/sky rim stripes | Default |
| 2 | `Cobalt Blue` | `120` | Crisp white porcelain + deep indigo brush-ring rim | `+5% Score` |
| 3 | `Mint Speckle` | `180` | Matte sage-mint stoneware + dark espresso glaze speckles | `+5% Coins` |
| 4 | `Terracotta Sun` | `260` | Warm clay-orange stoneware + cream spiral center | `+6% Fever` |
| 5 | `Terrazzo Pop` | `360` | Cream porcelain with colorful coral/teal/ochre terrazzo chips | `+8% Score` |
| 6 | `Sakura Blush` | `480` | Soft rose-pink glaze + delicate petal rim motif | `+8% Coins` |
| 7 | `Checkered Bistro` | `620` | Retro navy-and-cream checkered diner border | `+10% Score` |
| 8 | `Jade Ceramic` | `780` | Translucent emerald-jade celadon glaze + brass edge | `+10% Steady` |
| 9 | `Copper Artisan` | `960` | Brushed dark charcoal exterior + gleaming copper interior | `+12% Coins` |
| 10 | `Midnight Starlight` | `1,180` | Deep indigo glaze + shimmering gold constellation dots | `+12% Fever` |
| 11 | `Crystal Prism` | `1,450` | Faceted iridescent frosted glass with subtle rainbow specular | `+15% Score` |
| 12 | `Royal Gold Leaf` | `1,850` | Porcelain white + gilded 24k gold rim + permanent sparkle trail | `+18% All` |

### 5.3 Overnight Daily Rinse Vault & 3 Daily Bounties (`YYYYMMDD`, Rollback-Safe)
- Unlocks after clearing Shift #2 in Session 1 -> top-left Vault badge shows countdown (`Ready Tomorrow!`).
- Claimable on next calendar day (`todayKey > state.vault.lastClaimDate`) OR `>= 16 h` elapsed real time (never resets backwards if clock jumps):
  - **Streak Reward:** `250 + (streak - 1) * 75` Coins (Day 1 = `250`, Day 7 = `700`).
  - **5-Minute Golden Rinse Frenzy:** `2×` Score & Coins for `300 s` real play time with golden sparkle border!
  - **3 Rotating Daily Kitchen Bounties** (deterministic seed from `todayKey`): e.g. `Deliver 3 Mega-Stacks (5+)`, `Clear 5 Dishwasher Loads`, `Activate Sparkle Fever 2x`, `Bank 8,000 Points Today` -> `+120` to `+220 Coins` + `+1,500 Weekly` each!

---

## 6. Controls & 4-Mode Host Touch-Safety Contract (`360×780`, `plain` / `stuck` / `held` / `reuse`)

| Action | Mobile Touch (`360×780` to `720×1280`) | Desktop Mouse / Keyboard |
|---|---|---|
| Pick & Stack Dish | **Tap any dish** in open dishwasher rack (`pointerdown` fires immediately; generous `>= 54×54 px` CSS hit region, auto-picks nearest matching dish within `18 px` forgiveness!) | Left-click dish (or `1` `2` `3` `4` quick-stack keys) |
| Deliver Stack to Shelf (2 equal paths!) | **Path A (Swipe):** Flick/drag upward (`dy <= -36 px`) anywhere over the stack/rack -> automatically arcs stack to its matching glowing cabinet! **Path B (Single Tap — 100% `reuse`-mode safe!):** Tap the glowing matching cabinet (or the crisp labeled **`SHELF IT!`** action button right beside the stack!) | Click glowing cabinet, drag upward, or press `Space` / `Enter` |
| Toggle Upper Tray (Kitchens 2–4) | Tap the labeled **`Upper Tray`** handle pill OR tap any visible upper-tray dish directly | Click handle or press `Tab` |
| Activate / Return Stack | Tap **`FEVER!`** pill (auto-fires at 100% if untouched for `1.2 s`) · Tap **`Drop`** pill to put held stack back cleanly | `F` (Fever) / `R` (Drop) |
| HUD Modals | Tap labeled **`Kitchens`**, **`Upgrades`**, **`Sets`**, **`Rank`**, **`Vault`**, **`Sound`**, **`Lang`** buttons | Mouse click (`K`, `U`, `D`, `L`, `M`) |

**Mandatory Touch & Telemetry Rules (`CLAUDE.md`, lessons 132, 133, 135, 160):**
1. **4-Mode Touch Audit Resilience (`tools/live-play.js`: `plain`, `stuck`, `held`, `reuse`):**
   - Every `pointerdown` on the canvas MUST immediately clear any previously tracked swipe/drag pointer and begin the new gesture — **NEVER return early** because a pointer is still tracked or because `e.pointerId === activePointerId` (in Android `reuse` mode after a lost lift, no `pointerup`/`touchend`/`click` arrives and every subsequent touch reuses the exact same `pointerId`!).
   - Because `reuse` mode delivers NO `pointerup`, BOTH core actions work on **`pointerdown` alone** (tap dish = instant stack; tap glowing cabinet OR tap `SHELF IT!` button = instant delivery!), while swipe-up ALSO triggers mid-`pointermove` once `dy <= -36 px` (never waiting for `pointerup`!).
2. **Shared Lost-Lift Tap Shim (`tools/shims/lost-lift-tap.js`):** Copy and load `lost-lift-tap.js` as the **very first `<script>`** in `index.html` (included in the upload set!) so every DOM modal/HUD button whose lift never arrives still fires cleanly once in `reuse` mode.
3. **Never `stopPropagation()` on `touch*` events:** Every gesture MUST bubble to `document` so Astrocade's `ActiveGameSessionTracker` & `GAME_PLAY_30S` receive `hadInput: true`.
4. **Never call `setPointerCapture` on buttons:** Canvas listeners always guard `if (e.target.closest('button, .modal')) return;`.

---

## 7. Wireframe HUD (Strict 8 px Grid), Spotlight FTUE & 7-Language Strings

### 7.1 Strict 8 px Grid Portrait Layout (`360×780` CSS)

```text
┌─────────────────────────────────────────────┐  safe-top + 8px
│ [🪙 Coins 340] [🍽️ Trips 4/5] [🏠 Kitchen 1]│  row 1 (h: 40px, gap: 8px)
│ [🏆 Rank #8  ] [✨ Fever 75%] [⬆️ Upgrades ]│  row 2 (h: 40px, gap: 8px)
│ [🎁 Vault    ]                [🎨 Sets     ]│  row 3 (h: 40px)
│                               [🔊 Sound][EN]│  row 4 (h: 36px)
│                                             │
│   ┌─────────┐  ┌─────────┐  ┌─────────┐    │  3D CABINETS (top 32%)
│   │ Plates  │  │  Bowls  │  │  Mugs   │    │  glass doors swing open!
│   └─────────┘  └─────────┘  └─────────┘    │
│           [  MEGA STACK! x6  +2,160  ]      │  eye-level combo pop
│                                             │
│         [ ↩ Drop ]  (WOBBLY)  [ ⬆ SHELF! ] │  3D STACK STAGE (mid 26%)
│                     (STACK!)   x4 · 5 pcs   │  wobble arc indicator
│                                             │
│   ┌─────────────────────────────────────┐   │  3D OPEN DISHWASHER
│   │  (🍽)   (🥣)   (☕)   (🍽)  [Upper] │   │  (bottom 42%)
│   │  (🥣)   (🍽)   (🍽)   (☕)          │   │  >= 54x54px hitboxes
│   │  (☕)   (🥣)   (☕)   (🥣)          │   │  steaming glossy ceramics
│   └─────────────────────────────────────┘   │  safe-bottom + 8px
└─────────────────────────────────────────────┘
```

- **Strict 8 px Layout Contract (`docs/owner-complaints-checklist.md`):**
  - Margins `8 px` (`safe-area-inset-*` respected), uniform gaps `8 px`, pill padding `8 px 12 px`, aligned left/right columns, zero text clipping, zero badges overlapping text, zero empty dead bands on `360×780` or `360×640`.
  - **Every single icon/button/cabinet/pad has a clear text label** (never bare icons!).
  - **All modals (`Kitchens`, `Upgrades`, `Sets`, `Rank`, `Vault`) shrink-fit strictly to their content** (`height: fit-content`, `max-height: 78vh`, explicit labelled `Close` button).

### 7.2 Interactive 3-Step Spotlight FTUE (Saved Permanently)
1. **Step 1 (`0–5 s`):** Spotlight rings 3 matching coral plates (`Tap matching plates to stack!` + `Skip`). Advances ONLY when player stacks `>= 2` plates.
2. **Step 2 (`5–10 s`):** Spotlight shifts to the glowing open `Plates` cabinet + upward chevron (`Swipe up or tap Plates shelf!`). Advances ONLY when stack is delivered.
3. **Step 3 (`10–18 s`):** Brief non-blocking bottom hint pill (`Stack 5+ dishes for a MEGA multiplier & Bonus Trip!`, auto-dismisses after next delivery). Sets `state.ftueDone = true` permanently.

### 7.3 7-Language Localization (`dsf-strings.js` — `en`, `ar` RTL, `es`, `vi`, `hi`, `bn`, `id`)
- Auto-detects `navigator.language`, applies `dir="rtl"` for `ar`, switches live via `[🌐 EN]` pill without reloading or losing active stack!
- Fonts preloaded (`<link data-font>`): `Baloo 2` (`en/es/id/vi`), `Baloo Bhaijaan 2` (`ar`), `Baloo 2` / `Noto Sans Devanagari` (`hi`), `Baloo Da 2` (`bn`).
- Required keys (`~85` concise strings): `title`, `coins`, `trips`, `fever`, `feverReady`, `feverActive`, `shelfIt`, `drop`, `upperTray`, `kitchens`, `upgrades`, `sets`, `rank`, `vault`, `sound`, `close`, `skip`, `share`, `buy`, `equip`, `equipped`, `locked`, `max`, `shiftClear`, `shiftWrap`, `nextLoad`, `bonusTrip`, `wobbleWarn`, `softSpill`, `niceStack`, `greatStack`, `megaStack`, `legendStack`, `plate`, `bowl`, `mug`, `platter`, `crystal`, `espresso`, `goldPlate`, 4 kitchen names, 5 upgrade names & short perks, 12 dish set names, 3 FTUE lines, 4 Daily Bounty templates, Weekly Rank header, Vault claim CTA.

---

## 8. 3D Procedural Art Kit, Glare-Safe Sunlit Palette & Lighting (`dsf-world.js`)

- **100% Procedural Three.js r187 WebGL (`0 .glb` files, `<= 50` draw calls):**
  - **Porcelain Dishes (`THREE.LatheGeometry` + `InstancedMesh`):**
    - `Dinner Plate`: wide shallow beveled profile with subtle foot-ring & painted rim band (`24` radial segments).
    - `Soup Bowl`: deep curved coupe profile with contrasting inner glaze color.
    - `Coffee Mug`: tapered cylinder + curved `TubeGeometry` C-handle (oriented outward for clear silhouette readability!).
    - `Pasta Platter`: wide oval-scaled rimmed platter (`scale.x = 1.25`) with subtle fluted rim.
    - `Crystal Stemware`: delicate goblet lathe profile (`MeshPhysicalMaterial` / specular glossy translucent blue-white rim, zero expensive `transmission` pass!).
    - `Espresso Cup`: compact flared demitasse + tiny gold saucer ring.
  - **Each Dish Type Has BOTH Distinct Silhouette AND High-Contrast Rim Color (`ΔE >= 22`):**
    - `Plate`: Warm Coral `#E25B4B` · `Bowl`: Fresh Mint `#2FA38F` · `Mug`: Cobalt Sky `#347ED6` · `Platter`: Sunny Ochre `#DF9C28` · `Crystal`: Ice Cyan `#43A8C8` · `Espresso`: Berry Plum `#B84C7D` · `Golden Chef`: Gilded Gold `#E5A924`.
- **Glare-Safe Sunlit Lighting (`ASTROCADE.md` visual rules):**
  - Warm daylight `HemisphereLight` (`#FFF5E4` sky, `#B8A898` ground, intensity `0.95`) + soft angled `DirectionalLight` (`#FFF3DC`, intensity `1.15`, `512×512` shadow map refreshed only when dishes move or every `2` frames!) + soft cool fill light (`#C9E4F5`, intensity `0.35`).
  - **Strictly calibrated materials (zero blown-out white):** Ceramic albedo capped at `#EFEAE2` (never `#FFFFFF`), `roughness: 0.28–0.38`, `metalness: 0.05` (stainless rack `metalness: 0.55`, `roughness: 0.35`), guaranteeing **`near-white <= 1.5%`**, **`bright <= 12%`**, **`mean luminance <= 165`**, and **`ΔE >= 22`** between dishes, rack, and cabinets!

---

## 9. Layered 5-Beat VFX & Tactile Polish (`dsf-vfx.js`)

Every single dish interaction uses pooled `InstancedMesh` particles (`0` per-frame allocations):
1. **Anticipation (`0 ms`):** Rack slot squashes `0.86` + tiny bright ring pulse.
2. **Impact / Stack Land (`180 ms`):** Stack squashes `1.12 × 0.88`, soap-bubble puff (`6` tiny iridescent spheres), ceramic rim gleam flash.
3. **Wobble Warning (`n >= safeHeight`):** Smooth pulsing arc gauge behind the stack shifts Emerald -> Amber -> Coral as `|wobbleAngle|` rises.
4. **Cabinet Delivery Burst (`0–350 ms`):** Trailing sparkle ribbon follows the flying stack into the open cabinet, cabinet door softly shuts with a golden shimmer halo, `14` star/confetti sparkles pop out, floating combo text scales with overshoot bounce (`0.4 -> 1.15 -> 1.0`).
5. **Shift Clear / Fever / Soft-Spill:**
   - Shift Clear: warm steam puff + shower of golden coin chips arcing to the HUD counter.
   - Sparkle Fever: gentle rising iridescent soap bubbles across the sunlit kitchen edges (never obscuring dishes!).
   - Soft-Spill: comedic dust puff + bouncing top dishes arc cleanly back to empty rack slots with flashing landing rings.

---

## 10. Procedural Web Audio Soundtrack & Ceramic Foley (`dsf-audio.js`)

Zero external audio files (`0 KB` download), unlocked cleanly on first `pointerdown`, audible on mobile phone speakers:
- **Cozy Sunlit Kitchen Groove (Background Music):** Warm procedural nylon-plucked acoustic bossa/marimba chord loop (`Cmaj7 -> Am7 -> Dm7 -> G7` at `104 BPM`, soft brushed shaker percussion, ducks smoothly `-5 dB` during Fever fanfare, ramps to upbeat `122 BPM` during **Sparkle Fever**!).
- **Signature Ceramic Foley SFX (Synthesized Web Audio):**
  - **Dish Pick & Stack Clink:** Crisp bandpass-filtered dual-sine ceramic chime ascending a cheerful **C-major pentatonic scale** (`C5, D5, E5, G5, A5, C6, D6, E6`) as stack height `n` climbs — musically irresistible!
  - **Wobble Creak:** Gentle wooden-marimba rattle when `|wobbleAngle| > 16 deg` (audio cue to swipe now!).
  - **Cabinet Swipe & Latch:** Silky filtered air-whoosh (`0.16 s`) + bright sparkling porcelain triad + soft wooden cabinet click!
  - **Soft-Spill:** Playful comic ceramic clatter + spring boing (never harsh buzzer!).
  - **Shift Clear / Upgrade / Vault:** Warm xylophone arpeggio + sparkling coin cascade.
- **Haptics (`[SEEN]` safe):** Guarded optional `window.lib?.haptics?.play?.('tap' | 'success')` wrapped in `try/catch`, with `capabilities.needs.haptics: "optional"` ONLY!

---

## 11. Modular File Architecture, Save Schema & Performance Budget

Follows the proven `gcm2` multi-file layout (zero top-level `THREE` import so `tools/no-three-import.mjs` & `tools/astrocade-bundle-test.js` pass 100%):

| File | Responsibility | Target Size |
|---|---|---:|
| `index.html` | Viewport, 8 px HUD CSS tokens, `lost-lift-tap.js` (**first script**, copied from `tools/shims/lost-lift-tap.js`), Baloo/Noto font preloads, Three.js r187 `modulepreload` + `<script type="module" data-lib>` setting `window.THREE` + `three-ready`, E1–E4 fail screen | ~14 KB |
| `game.js` | Main loop, `window.run(mode)` & `destroy()`, 4-mode touch controller (`plain`/`stuck`/`held`/`reuse` + swipe mid-move + tap-cabinet delivery), screen-space dish hitbox solver, HUD DOM diffing, spotlight FTUE, adaptive quality | ~42 KB |
| `dsf-config.js` | Immutable `DEFAULT_CFG` + `mergeCfg(DEFAULT_CFG, window.gameConfig)` (never mutates frozen host config — passes `lint-game.mjs`!) | ~8 KB |
| `dsf-logic.js` | Pure deterministic `1/60 s` stack wobble spring-damper physics, rack load generator (guaranteed solvable within `Trips`!), exponential multiplier & coin math, soft-spill recovery, Sparkle Fever (100% Node unit-testable!) | ~20 KB |
| `dsf-progress.js` | 4 Kitchens, 5 Upgrades, 12 Dish Sets, Overnight Daily Rinse Vault (`YYYYMMDD` anti-rollback, 7-day streak, 5-min `2×` Frenzy, 3 Daily Bounties), Monday `00:00 UTC` weekly score reset (100% Node unit-testable!) | ~16 KB |
| `dsf-world.js` | Procedural 3D Kitchen builder (4 themed kitchens, animated glass cabinets, stainless 2-tier dishwasher rack, `LatheGeometry` ceramics + 12 procedural glaze canvas textures, `InstancedMesh` racks/dishes) | ~48 KB |
| `dsf-vfx.js` | Pooled `InstancedMesh` soap bubbles, ceramic gleam, steam wisps, delivery sparkle trails, confetti bursts, floating chevron guidance FROM stack TO cabinet | ~14 KB |
| `dsf-audio.js` | Procedural Web Audio cozy kitchen bossa/marimba loop + ascending pentatonic ceramic clinks, whoosh, latch, wobble rattle, fanfare | ~9 KB |
| `dsf-save.js` | Versioned `lib.saveUserGameState` / `getUserGameState` (waits for initial load before saving, late-read merge, corrupt-data clamping), `lib.addPlayerScoreToLeaderboard`, `lib.getLeaderboard`, `lib.share` | ~6 KB |
| `dsf-strings.js` | Full 7-language string table (`en`, `ar` RTL, `es`, `vi`, `hi`, `bn`, `id`), `detectLang()`, `T(key, vars)` | ~26 KB |
| `game_config.json` | Host tuning parameters + `"persistent_storage_config": { "leaderboard": { "sort_ascending": false } }` + `"capabilities": { "needs": { "haptics": "optional" } }` | ~1 KB |
| `README.upload.md` | Clean player-facing description & upload manifest for `tools/astrocade-upload-set.sh` | ~1.5 KB |
| `tests/logic.test.mjs` | Node unit tests for `dsf-logic.js`, `dsf-progress.js`, `dsf-save.js`, `dsf-strings.js` | ~12 KB |

**Save Schema (`dsf-save.js`, `v: 1`):**
```json
{
  "v": 1,
  "lang": "en",
  "muted": false,
  "ftueDone": false,
  "coins": 0,
  "shiftsCleared": 0,
  "bestStack": 0,
  "bestCombo": 0,
  "weeklyKey": "2026-W49",
  "weeklyScore": 0,
  "kitchensUnlocked": [1],
  "activeKitchen": 1,
  "upgrades": { "steady": 1, "trips": 1, "fever": 1, "polish": 1, "magnet": 1 },
  "ownedSets": ["classic"],
  "equippedSet": "classic",
  "vault": { "unlockedAt": 0, "lastClaimDate": "", "streak": 0, "frenzyUntil": 0 },
  "daily": { "date": "", "done": [], "progress": {} }
}
```

**Performance & Host Safety Budget:**
- Total upload bundle: **`<= 250 KB`**, `0 .glb` files, `0` external audio/image downloads, `<= 50` draw calls, `0` per-frame JS allocations in physics/render loop, `0` per-frame DOM writes.
- Adaptive quality monitors rolling frame time: if FPS `< 45` for `1.5 s`, steps DPR `1.5 -> 1.2 -> 1.0`, trims steam/bubble particle counts by 40%, increases shadow refresh interval `2 -> 4` frames to protect `FEED_GAME_FPS` (`fpsMin >= 40`, tight `fpsStd`).
- Zero `localStorage`, zero `document.cookie`, zero unauthorized `fetch()`, zero `console.error`.

---

## 12. Claude Code Execution Roadmap (M1 -> M2 -> M3)

Claude Code executes these 3 milestones sequentially, passing EVERY gate before advancing:

### Milestone 1 (M1) — Playable 3D Core Slice (Kitchen 1 + Wobble Physics + Controls + FTUE)
- **Deliverables:** `index.html` (with `lost-lift-tap.js` first!), `game.js`, `dsf-config.js`, `dsf-logic.js`, `dsf-world.js` (Kitchen 1 full + ceramic `LatheGeometry`), `dsf-vfx.js`, `dsf-audio.js`, `dsf-strings.js` (7 languages), `game_config.json`, `README.upload.md`, `tests/logic.test.mjs`.
- **Exit Criteria:**
  1. `node tools/astrocade-bundle-test.js prototypes/dish-stack-frenzy` -> `started: true`, `errors: []`, `fail: []`, `movesBeforeTouch: true`, `tapChangedScreen: true`.
  2. `bash tools/ci-checks.sh prototypes/dish-stack-frenzy/` -> `ok: all checks passed` (zero `lint-game.mjs`, `no-three-import.mjs`, or `check-seen-gates.mjs` fails).
  3. `node --test prototypes/dish-stack-frenzy/tests/logic.test.mjs` -> 100% pass (rack solvability guarantee, wobble spring-damper, soft-spill recovery, Fever `0`-trip rule, combo scoring, 7-lang keys).
  4. First playable frame `<= 1.5 s` on throttled 4G profile; full-size `360×780` screenshots visually inspected for zero clipping, zero glare violation, crisp contrast `ΔE >= 22`.

### Milestone 2 (M2) — Full 5+ Min Depth, 4 Kitchens, 5 Upgrades, 12 Dish Sets & Retention
- **Deliverables:** Complete Kitchens 2, 3, and 4 (`2-Tier Pull-Out Upper Tray`, `Pasta Platter`, `Crystal Stemware`, `Nesting Espresso`, `Golden Chef Plates`, `Master Rush Shifts`), all **5 Upgrades**, all **12 Procedural 3D Dish Sets** with live texture swap, **Daily Rinse Vault** + **7-Day Streak** + **3 Daily Bounties**, **Weekly Combo Leaderboard** (Monday `00:00 UTC` reset), `lib.saveUserGameState` (late-read merge + corruption guards), `lib.share`, and `window.run('edit')`.
- **Exit Criteria:**
  1. Extended `tests/logic.test.mjs` proves all 4 kitchen mechanics, 5 upgrade curves, 12 dish sets, Monday UTC weekly reset, `YYYYMMDD` anti-rollback, and corrupt-save clamping.
  2. Automated 5-minute headless playtest runs smoothly across Kitchens 1 -> 4 with zero memory/GPU leaks (`destroy()` verified).
  3. `bash tools/ci-checks.sh prototypes/dish-stack-frenzy/` + `node tools/astrocade-bundle-test.js prototypes/dish-stack-frenzy` both 100% green.

### Milestone 3 (M3) — AAA Polish, Full Audits, Bug Hunter & Draft Upload
- **Mandatory QA Suite (`CLAUDE.md`, `ASTROCADE.md` §5, `docs/owner-complaints-checklist.md`):**
  1. **Fresh-Eyes Bug Hunter Subagent:** Independent subagent reads every file from scratch; every confirmed bug gets a mutant-verified regression test before fixing.
  2. **Mandatory 4-Mode `360×780` Real-Touch Audit (`tools/live-play.js`, `MODE=plain`, `stuck`, `held`, AND `reuse`):** Verifying tap-to-stack, swipe-up delivery, tap-cabinet delivery, `SHELF IT!` button, Upper Tray pull-out, Upgrades, Dish Sets, Kitchen Switch, Rank, Share, Daily Vault, and Language Switch across ALL 4 modes; retain screenshot proof of every step in `production/qa/evidence/dish-stack-frenzy/` (shrunk `<= 250 KB` via `tools/evidence-shrink.py`).
  3. **`hadInput` Gap & FPS Audit:** Verify longest non-input gap `< 3.0 s` (well below `5 s` heartbeat) and measure `fpsMin >= 40`, tight `fpsStd`.
  4. **7-Language Visual & 2× Crop Audit:** Full-size `360×780` screenshots + 2× text/button crops across ALL 7 languages (`en`, `ar` RTL, `es`, `vi`, `hi`, `bn`, `id`) verifying zero visual defects, zero clipped text, zero missing glyphs, `ΔE >= 22`, and glare limits (`near-white <= 1.5%`, `bright <= 12%`, `mean <= 165`).
  5. **Clean Upload Set & Astrocade MCP Draft:** Run `bash tools/astrocade-upload-set.sh prototypes/dish-stack-frenzy <scratch>/up`, upload via Astrocade MCP `save_draft` (following `.claude/skills/astrocade-ship/SKILL.md`), verify `list_versions` + live pull, and open PR to `main` (never publish and never set thumbnail — wait for Larisha's WebP cover matching `Dish Stack Frenzy` word-for-word and publish greenlight!).

---

## 13. Owner Complaints Pre-Flight Checklist (Zero Regressions)

Claude Code MUST explicitly verify every single item from `docs/owner-complaints-checklist.md` at `360×780` before reporting M3 complete:
- [ ] Full 4-mode touch playtest audit (`plain`, `stuck`, `held`, `reuse`) with retained step screenshots (`<= 250 KB`).
- [ ] Text label on EVERY icon, cabinet, button, tray handle, goal, and FTUE step.
- [ ] Strict 8 px HUD grid, equal margins/gaps, aligned columns, centered padded button text.
- [ ] All modals (`Kitchens`, `Upgrades`, `Sets`, `Rank`, `Vault`) shrink-fit strictly to content with labelled Close button.
- [ ] Instant zero-latency `pointerdown` stacking + dual delivery (swipe mid-move AND tap cabinet/`SHELF IT!`).
- [ ] Audible procedural cozy kitchen groove on phone speakers + ascending pentatonic ceramic clinks.
- [ ] Layered 5-beat VFX + audio + cabinet reaction on every stack, delivery, Fever, shift clear, and kitchen unlock.
- [ ] Non-blocking shift/kitchen transitions; all cabinets & rack slots cleanly framed on `360×640`, `360×780`, `720×1280`, and desktop.
- [ ] Living sunlit kitchen (rising steam wisps, gleaming dish sweeps, gently swaying open cabinet doors, animated soap bubbles — zero dead static scene!).
- [ ] Chevron guidance FROM active stack TO matching cabinet (never floating downward arrow over target).
- [ ] Interactive spotlight FTUE advancing ONLY on real actions, skippable, saved permanently.
- [ ] First playable frame `<= 1.5 s` on throttled 4G profile; zero dish/cabinet/text clipping; verified on real pulled Astrocade draft.

---

## 14. Post-Launch 30-Day Update Roadmap (`[INFERRED from SEEN]` `update_recency_boost`)

Ride `update_recency_boost` (`alpha: 0.12`, `half_life_days: 3`, `max_age_days: 30`) and `play_boost` (`peak: 5,000`, `end: 10,000` / `30 d`):
- **Update 1 (Day 3–4):** **Kitchen 5 — Sunlit Patio Tea Room** (floral porcelain teapots + stackable dessert tiers + 3 new Dish Sets).
- **Update 2 (Day 8–10):** **Weekend Dinner Party Rush Event** (starts from Kitchen 1, 2× Weekly Combo Multiplier + limited Golden Teacup Set reward).
- **Update 3 (Day 14–16):** **Tower Height Photo Card & Share Frame** (displays tallest wobbling stack height + score for higher `lib.share` viral loops & D7–D14 return).
