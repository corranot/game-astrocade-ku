# Kitty Winter Skate: 3D Snow Park — Master Storyboard, AAA GDD & Technical Execution Blueprint

**Status:** APPROVED BLUEPRINT FOR CLAUDE CODE FULL AAA EXECUTION (M1 -> M2 -> M3 -> Draft Upload via Astrocade MCP).
**Date:** `2026-12-02` (approved via `/grill-me` + `/plan` + `/goal`).
**Target Folder:** `prototypes/kitty-winter-skate/`
**Execution Owner:** **Claude Code** (must follow every spec below verbatim; zero assumptions, zero skipped QA gates).

---

## 0. Mandatory Evidence Boundary (`[SEEN]` Only — Zero Assumptions)

Every rule in this document is explicitly tagged per `.claude/rules/astrocade-backend-evidence.md`:
- **`[SEEN]`** — directly verified in Astrocade live backend/runtime (`docs/backend-seen-live.md`, `docs/astrocade-distribution-playbook.md` §0.1, `production/market/2026-12-02T1315-full-backend-deep-dig/report.md`, production build `dpl=PROD-46722105511-1`). Only `[SEEN]` facts are Astrocade platform gates.
- **`[STUDIO RULE]`** — owner standing rules in `CLAUDE.md`, `ASTROCADE.md`, and `docs/owner-complaints-checklist.md`.
- **`[DESIGN CHOICE]`** — our game design implementation built to clear `[SEEN]` gates.
- **`[INFERRED]`** — strategic projection from `[SEEN]` data (never enforced as a backend rule).
- **`[UNKNOWN]`** — unexposed server internal.

### 0.1 Verified Astrocade Backend Gates Applied to This Game (`[SEEN]`, 2 Dec 2026)

| Gate / Mechanism | Exact Verbatim `SEEN` Rule | Source | How `Kitty Winter Skate` Satisfies It (`[DESIGN CHOICE]`) |
|---|---|---|---|
| Play count & 0-interaction drop | `POST /v3/games/{id}/plays` on Play tap or `instantPlayTrigger`; 0-interaction sessions dropped | JS `3z89zciikr11m.js`, `0t6dhg1_dyy1h.js` | Live 3D Snow Park runs on frame 1 (no blocking menu); first drag/tap immediately rolls skater down rooftop ramp. |
| Active-time heartbeat & expiry | `GAME_INTERACTION_HEARTBEAT` every `5000 ms`, server `max_heartbeat_age_in_secs: 15`, `ActiveGameSessionTracker` counts `onActivePlay` **only when `sawHeartbeat && hadInput === true`**; `GAME_PLAY_30S` at `active_ms >= 30000` + `gestures > 0` | `Statsig CFG 4241207897`, JS `19nyn3kf0j8yr.js`, `0y644js3sinla.js` | Dual-thumb steering + tap-to-trick + magnetic grind + boost prompts continuous touch every `1–3 s`; zero blocking cutscenes > `0.9 s`. |
| Cold-start / dead-game cutoff | `{"plays_threshold":200,"min_p50_secs":40}` | `Statsig CFG 288433364` | First 40 s guarantees: Rooftop Drop-In (2 s) -> First Kickflip + Letter `M` (12 s) -> Candy-Cane Rail Grind + Manual x4 Combo (28 s) -> First Quest Clear + Coin Shower (38 s). Zero Game Over screen. |
| Gallery & Home row floors | Gallery cold insert `cold_game_insert_fraction: 0.075` (`lower_play_threshold: 75`, `min_p50: 40`), theme row `min_p50: 40` & `min_p75: 75` (`theme_row_cold_game_insert_fraction: 0.25`), `featured_min_p50: 50`, Home `score_gallery_ctr_weight: 0` (`p50*1 + spr*1`), diversity `spr_groups: [120s, 300s]` | `Statsig CFG 338691910`, `CFG 3478718458` | 3 unlockable park zones + 16 quests + 18 shop items push median past `60–120 s` and deep sessions past `300 s`. |
| Players' Choice (`top_picks`) & Ad Ladder | `min_plays: 50000`, `retention_weight: 15`, `deep_spr_weight: 10` (`>300 s`), `p50_weight: 0.033`, `p75_weight: 0.01`, `knn_dedup: "dedup-description"`; `PassbackSignalTracker` values `OWNED_RETURN_D1_7_5_MINUTES` `$5`, `15m` `$15`, `30m` `$30` (and `D8_30`) | `Statsig CFG 3478718458`, JS `0y644js3sinla.js` mod `94481` | **Overnight Frost Vault** (16 h / next UTC day `2x` Trick Frenzy for 5 min) + **Daily Trick Challenge** (`YYYYMMDD`) + **7-Day Streak** + **Weekly Trick Leaderboard** + `lib.saveUserGameState`. |
| Web `capabilities.needs` hard blocker | `163l_g10al3p5.js` mod `819997`/`532269`: setting ANY of `haptics/motion/camera/mic` to `"recommended"` OR `"required"` makes Web `playContextCdnUrl` return `undefined` | JS `163l_g10al3p5.js` (`dpl=PROD-46722105511-1`) | Set `capabilities: { "needs": { "haptics": "optional" } }` ONLY — never `"recommended"` or `"required"`. |
| Taxonomy & anti-trap rules | `hidden_theme_rows: ["minecraft","chess"]`, `premium_row_dedup_themes: ["chess","merge","creative","minecraft"]`; `minecraft` rubric flags `'Minecraft'`/`'craft'`/`'mine'` in 3D/voxel titles; `toys` forbids score/levels/shop/leaderboard; `polish_level: high/exceptional` cites juicy feedback, optimized loading, leaderboard support, well-thought-out code | `Statsig CFG 1130303889`, `CFG 2545188187`, `CFG 3478718458` | Zero `craft`/`mine` words; targets `winter_2026` + `cat_mania` + `sports` (all live `5/5` Web + Android + iOS on 2 Dec); clean modular `kws-*.js` codebase (`gcm2` multi-file) for `G1F1-ranking-semantic-code`. |
| FPS, load time & errors | `FEED_GAME_FPS` logs `fps`, `fpsMin`, `fpsStd`, `fpsP50`, `fpsP90`, `fpsP99` (Optimal `40+`); `console.error` emits `GAME_ERROR`; UI TTFI benchmark `< 5 s` | JS `0y644js3sinla.js`, `1eq6hrpj0sw-x.js`, `37svu44lwn72f.js` | Procedural Three.js r187 WebGL (`0 .glb`, `0` Rapier WASM, `<= 320 KB` code), `<= 65` draw calls via `InstancedMesh`, adaptive DPR (`1.5 -> 1.0`), `0` `console.error`. |
| Social & cover publishing | `weekly-leaderboard-2: tabs-default-weekly`, `leaderboard-share-experiment: share-to-compete-dynamic-thumbnail`, `share-on-replay: copylink`; `set_thumbnail` updates draft only (must set still WebP BEFORE `publish_game`; passes OpenAI + Rekognition `CFG 3530317660`); `15/15` Top-15 daily winners use still covers (`0%` GIF) | `/api/exp-vardata`, `CFG 3530317660`, live `v3/games` | Weekly Trick Score resets Monday `00:00 UTC`; `lib.share({ title, text })` (no `image` arg so host uses Larisha's live WebP thumbnail). |
| Launch timing & beta penalty | `max_plays_for_beta: 75` (Lambda `CFG 2934266991` `max_plays: 150`), `max_plays_for_new: 150`, `beta_same_creator_penalty: 0.25`, `user:publishes:day: 2` (`CFG 1244603571`) | `Statsig CFG 3478718458`, `2934266991`, `1244603571` | Publish only when Larisha's previous new game (`Mutant Lab`) has crossed `>= 150` plays (ideally `>= 200`). |

---

## 1. Concept, Listing SEO & Target Surfaces

- **Final Title:** `Kitty Winter Skate: 3D Snow Park`
  - Keyword coverage (`[SEEN]` 2 Dec live rows): `Kitty` (`cat_mania`, live `5/5` Web + Android + iOS), `Winter` & `Snow` (`winter_2026`, live `5/5` Web + Android + iOS with entries at `191–577 plays`), `Skate` & `3D` (`sports` + `3d_third_person` taxonomy).
  - Safety checks: `0` `'craft'`/`'mine'` words; `0` Shopify/BFCM IP; `0` bigram collision with existing Larisha or competitor titles (`Skateboard Pro`, `Snowy Snapshot`, `Winter Toy-Box`, `Paws & Chaos`, `NEKO ZOOMIES`).
- **Unique Listing Description (148 chars, designed for `knn_dedup: "dedup-description"`):**
  `Drop into a sunny 3D winter skatepark as a cat-ear chibi skater! Grind candy-cane rails, nail flips, beat 16 quests, unlock gear & top weekly ranks!`
- **Core Fantasy (`[DESIGN CHOICE]`):** Effortless, ultra-juicy open-world 3D winter skateboarding inspired by the joyful "super simple on purpose" sandbox feel of `bfcm.shopify.com/skate` — rebuilt 100% natively for Astrocade mobile portrait (`360×780` to `720×1280`), tablet, and desktop in lightweight procedural Three.js WebGL.
- **Target Audience (`[STUDIO RULE]`):** Gen Alpha kids & casual players (6–14+), instant pick-up-and-play in 7 languages (`en`, `ar` RTL, `es`, `vi`, `hi`, `bn`, `id` — covering all 5 curated backend `by_language` lists `ar/en/es/fr/id` except `fr` plus `vi/hi/bn`).
- **Thumbnail (`[STUDIO RULE]`):** Owner-made still WebP by Larisha. Claude Code NEVER generates or sets a thumbnail (`generate_thumbnail`/`set_thumbnail` forbidden). Any title text written on the cover must match the game's current title word for word (`Kitty Winter Skate: 3D Snow Park` or the part before the colon `Kitty Winter Skate`, never an older or different word — `CLAUDE.md` 2 Dec 22:38 WIB).

---

## 2. Explicit Frame-by-Frame Storyboard (10 Complete Beats: 0 s through Day 7)

Every beat specifies exact **Camera Framing**, **On-Screen Visuals**, **Player Action**, **System Feedback (VFX/SFX/HUD)**, and **Gate Served**.

### Beat 0 — Muted Feed Preview (`window.run('edit')`) & Frame 1 Boot (`0.0–1.5 s`)
- **Camera:** 3/4 behind-and-above elevated follow cam (`distance: 8.5 m`, `height: 4.8 m`, `pitch: -22 deg`, `FOV: 58` on `360×780` portrait) framing the skater in the lower-middle third (`y ≈ 62%` of screen height) so the snowy plaza, glowing golden candy-cane rail, giant floating `M`, and pine-ringed Alpine bay fill the top 60% of the screen.
- **Visuals on Frame 1:** Skater chibi (`Cat-Ear` cyan/coral helmet + puffer winter jacket + teal-striped board) perched on the **Snowy Rooftop Drop-In** (`x: 0, y: 4.2, z: -26`), gently bouncing idle, cat ears twitching, scarf fluttering, blinking every `2.8 s`. Below in the plaza, 3 cheerful AI Ghost Skaters carve around the central **Giant Snow-Globe Fountain**, snowflakes drift across a crisp sky-blue sunlit horizon, and a glowing golden ground chevron ribbon flows **FROM the skater's board TO the first ramp lip & Candy-Cane Rail**.
- **Edit Mode (`run('edit')`):** Auto-plays a live demo loop (camera glides gently while AI skaters perform flips/grinds); HUD hidden (`.hud.edit > * { display:none }`); zero state writes, zero input listeners.
- **Play Mode (`run('play')`):** No title modal, no Play button gate, no tutorial wall. Canvas is live and responsive immediately.

### Beat 1 — First Touch & Rooftop Drop-In (`1.5–10 s`) — *Clears 0-Interaction Drop & `POST /plays`*
- **FTUE Step 1 (Interactive Spotlight):** Soft circular spotlight ring highlights the skater + ramp lip ahead with a compact bottom card (`Drag to skate down!` + `Skip` button).
- **Player Action:** Player drags left thumb anywhere on the left half (or presses `W`/`Up`). Floating joystick appears at exact touch point (`1:1` direction).
- **System Response:** Skater kicks off with crisp snow-crunch SFX, speeds down the curved rooftop ramp (`speed: 7 -> 14 m/s`), twin cyan snow-rooster-tail ribbons trail behind the wheels, camera smoothly pulls back `0.6 m` for speed sense (FOV `58 -> 63`), FTUE Step 1 completes immediately on real movement!

### Beat 2 — First Ollie, Mid-Air Kickflip & Letter `M` (`10–24 s`) — *Hook & Dopamine Beat #1*
- **FTUE Step 2:** Spotlight pulses around the big bottom-right **`JUMP / TRICK`** button (`Tap to Jump & Flip!`) as the skater approaches the plaza kicker ramp right under the giant spinning gold letter **`M`** (`x: 0, y: 2.8, z: -4`).
- **Player Action:** Player taps `JUMP` near the kicker -> launches `4.2 m` high -> taps `JUMP` again mid-air!
- **System Response:**
  - Board executes a crisp 360° barrel-roll (`KICKFLIP!`) with `55 ms` micro hit-stop, golden star burst, ascending synth chime, floating eye-level badge **`KICKFLIP +250`**!
  - Skater passes through floating letter **`M`** -> chime chord + confetti burst + HUD Quest Pill updates **`MEOW 1/4`**.
  - Landing cleanly banks `+350 pts` + `+25 Snow Coins` flying magnetically into the top-left Coins pill.

### Beat 3 — Magnetic Candy-Cane Rail Grind & Manual Combo (`24–42 s`) — *Clears `GAME_PLAY_30S` & `dead_game_config` (`40 s`)*
- **FTUE Step 3:** Ground chevron trail leads straight from skater to the bright red-and-white **Plaza Candy-Cane Rail** (`x: 8, z: -2 -> x: 8, z: 14`). Spotlight pulses **`GRIND`** button (`Tap GRIND near rail!`).
- **Player Action:** Player steers toward the rail and taps `GRIND` (or jumps onto the rail within `1.6 m` magnet radius).
- **System Response:**
  - Skater snaps smoothly onto the rail in a sideways 50-50 / Boardslide pose with knees bent and arms balancing (`chibi-base` limits respected).
  - Continuous electric-ice blue sparks shower off the trucks, looping metallic slide SFX rises in pitch as combo climbs (`CANDY GRIND x2 -> x3`).
  - Player pops off the end with `JUMP` -> `360 SHUV-IT!` -> taps `GRIND/MANUAL` on landing -> holds a 2 s wheelie (`NOSE MANUAL x4`) -> releases to **BANK `+1,400 PTS` + `+90 Coins`**!
  - FTUE completes permanently (saved to state) with cheerful fanfare. Player is now at **~40 s** with high momentum and zero fail screens!

### Beat 4 — First Quest Clear, Snow-Globe Boost & Gear Unlock (`42–90 s`) — *Clears `featured_min_p50: 50`, `min_p75: 75`, `sig_threshold: 90 s`*
- **Action:** Ground chevron guides skater to finish **Quest #1 (`Spell M-E-O-W`)** or **Quest #2 (`3-Trick Combo`)** right around the central plaza (`E` above the Snow-Globe quarter-pipe, `O` on the Chalet Awning Rail, `W` above the Frozen Pond Spine).
- **System Response:** Quest completion triggers an eye-level non-blocking celebration banner (**`QUEST CLEAR! +200 Coins`**) + **Shop** HUD pill pulses gold (`NEW GEAR!`).
- **Player Action:** Player taps **`Gear`** pill -> compact content-fitted modal opens showing 3 tabs (**`Hats`**, **`Jackets`**, **`Decks`**) with live 3D skater visible behind the modal -> buys **`Shark Helmet` (`150 Coins`)** or **`Aurora Deck` (`150 Coins`)** -> equips instantly onto the live 3D chibi with sparkle burst and `+8%` Trick Score / Speed stat perk!

### Beat 5 — Zone 2 Unlock: Crystal Bowl & Ice Crane (`90 s–3 min`) — *Clears `spr_groups: 120 s`*
- **Action:** At `350 Coins` (or `2 Quests cleared`), the glowing golden **Unlock Pad** at the East Bridge (`x: 24, z: 4`) lights up with floating label **`Open Ice Crane! (350)`** and hero-to-pad chevron trail.
- **Player Action:** Skater rolls onto the pad -> auto-spends coins (no dead click trap!).
- **System Response:** `1.1 s` non-blocking staged camera ease frames the **Crystal Half-Pipe Bowl**, **Frozen Waterfall Jump**, and towering **Ice Crane** popping upward out of sparkling frost clouds with elastic bounce + confetti arc! Controls stay `1:1` active immediately after.
- **New Toys Unlocked:** High-air bowl pumping (launch `7.5 m` high!), grinding the tilted **30 m Ice Crane Boom** (Challenge #9), and **Double Backflip over the Frozen Waterfall** (Challenge #10)!

### Beat 6 — Zone 3 Unlock: Sky Mega-Ramp & Snow Soccer Arena (`3–6 min`) — *Clears `deep_spr_threshold_sec: 300` (`top_picks` bobot 10×)*
- **Action:** At `900 Coins` (or `6 Quests cleared`), North Bridge Unlock Pad (`x: 0, z: 26`) opens **Zone 3: Summit Mega-Park**.
- **System Response:** Unlocks the **22 m Tall Sky Mega-Ramp** (with glowing Boost Pads launching skater across the whole bay into a massive floating **Aurora Ring**!), **Snow Soccer Pitch** (bump/kick a giant physics snowball into the net for Challenge #12!), and **2nd Rooftop Secret Rails**!

### Beat 7 — Full 16-Quest Mastery, Weekly Leaderboard & Share Card (`6–15+ min`)
- **Action:** Player tracks remaining Quests & Challenges in the compact **`Quests`** modal (tap any quest to immediately set the hero-to-goal ground chevron toward that exact landmark!).
- **Weekly Leaderboard (`weekly-leaderboard-2`):** Every banked combo and quest bonus adds to **`weeklyTrickScore`** (UTC ISO week, resets Monday `00:00 UTC`), submitted via `lib.addPlayerScoreToLeaderboard(score).catch(() => {})` with live rank badge (`#42`) in HUD.
- **Share Card (`lib.share`):** On Quest milestones, Zone unlocks, or New Weekly Best, offer a compact `Share` button calling `lib.share({ title, text })` (NO `image` argument per `CLAUDE.md` so Astrocade uses Larisha's live thumbnail).

### Beat 8 — Overnight Frost Vault & Daily Return Loop (`D1 / D3 / D7 / D8–D30`) — *Clears `retention_weight: 15` & `OWNED_RETURN` `$5–$30`*
- **Overnight Frost Vault (`[DESIGN CHOICE]`):** After the player banks their 3rd combo in Session 1, a glowing **Frost Trick Vault** crystal spawns at the plaza kiosk (`status: charging`, matures on next UTC calendar day `YYYYMMDD` or `16 hours` elapsed — whichever comes first, guarded strictly against clock rollback).
- **Welcome-Back Frenzy (D1–D30):** Returning on a new day opens the **Frost Vault** (`+250` to `+700 Coins` scaling across a 7-Day Streak + activates **5-Minute Aurora 2× Frenzy**: `2×` Trick Points + rainbow board trail + 3 fresh **Daily Trick Bounties**!), directly feeding `OWNED_RETURN_D1_7_5_MINUTES` (`$5`) and `15_MINUTES` (`$15`)!

### Beat 9 — Forgiving Zero-Latency Bail Recovery (Anti-Frustration)
- **Trigger:** Landing sideways/upside-down during an unfinished flip (`flipProgress` between `0.25` and `0.75`).
- **Response:** Skater does a cartoonish bouncy snow-plop (`0.45 s` squash-and-puff snow cloud + goofy boing SFX), drops only the *unbanked* current combo (keeps 100% of Coins & Quest progress), springs immediately back onto the board with `0.8 s` grace invulnerability. **Never shows a Game Over or Retry menu.**

---

## 3. Explicit 3D World Map & Coordinates (`140 m × 140 m` Alpine Bay)

Coordinate system: Three.js right-handed (`+X` = East, `+Y` = Up, `+Z` = South/Forward from Rooftop Spawn). Ground plaza base level = `Y = 0`. Perimeter guarded by snowy pine cliffs & bright ocean barrier walls (`|X| <= 66`, `|Z| <= 66`) with smooth bounce-back (never clips out of world, camera bounds-clamped).

```mermaid
flowchart TB
    Z1R["Zone 1 North: Snowy Rooftop Spawn (x:0, y:4.2, z:-26)"] --> Z1P["Zone 1 Center: Sunny Snow Plaza & Giant Snow-Globe (x:0, z:0, r:22m)"]
    Z1P -->|"East Bridge Pad (x:24, z:4) · 350 Coins"| Z2["Zone 2 East: Crystal Bowl, Frozen Waterfall & Ice Crane (x:28..62, z:-24..28)"]
    Z1P -->|"South/Far Bridge Pad (x:0, z:26) · 900 Coins"| Z3["Zone 3 South: Sky Mega-Ramp, Aurora Ring & Snow Soccer (x:-28..28, z:28..62)"]
    Z1P --> Z1W["Zone 1 West: Cozy Chalet, Gear Stand & Frost Vault (x:-22..-46, z:-20..18)"]
```

### 3.1 Exact Landmark & Geometry Coordinates Table

| Zone | Landmark / Feature | Center / Bounds (`X, Y, Z` in meters) | Gameplay Function |
|---|---|---|---|
| **Z1 (Open 0 s)** | Snowy Rooftop Drop-In | `x: [-7, 7], z: [-32, -16], y: 4.2 -> 0` (curved cosine ramp) | Player spawn `(0, 4.2, -26)` facing `+Z`; instant speed boost down into Plaza. |
| **Z1 (Open 0 s)** | Giant Snow-Globe Plaza Center | `center (0, 0, 2), base r: 5.5 m`, wrapped by 4 mini quarter-pipes (`h: 2.2 m`) | Central visual anchor (animated swirling snow inside translucent dome, live Weekly Best sign, high-contrast teal/gold base). |
| **Z1 (Open 0 s)** | Plaza Kicker Ramp (Letter `M`) | `x: 0, z: -8 -> -4, w: 5 m, h: 1.8 m` | First Ollie/Kickflip jump straight into letter `M` at `(0, 3.4, -3)`. |
| **Z1 (Open 0 s)** | Plaza Candy-Cane Rail #1 (FTUE) | Spline `(8, 0.7, -4) -> (8, 0.7, 14)` (`len: 18 m`) | First magnetic rail grind; red/white candy stripe with dark outline. |
| **Z1 (Open 0 s)** | West Chalet Deck & Awning Rail #2 | Chalet `(-26, 0, -6)`, Rail `(-18, 1.4, -12) -> (-18, 0.6, 6)` (`len: 18 m`) | Letter `O` above awning; cozy alpine chalet with **Gear Stand** & **Frost Vault** crystal right beside plaza. |
| **Z1 (Open 0 s)** | Mini Half-Pipe Bowl #1 | `center (-14, 0, 14), len: 16 m, w: 12 m, wall h: 3.0 m` | Intro bowl pumping & vert airs; Letter `W` floats at `(-14, 4.6, 14)`. |
| **Z1 (Open 0 s)** | Frozen Pond Speed Spine + Ramp | `center (14, 0, -14), w: 12 m`, ice surface (`friction * 0.75`) | Slippery turbo carve zone + Letter `E` at `(14, 3.6, -14)`. |
| **Z1 (Open 0 s)** | Time Trial Gate (Beach Pier) | Start `(-8, 0, -18)`, 6 glowing cyan gates looping Plaza (`45 s` target) | Triggers **Quest #5 (Snow Pier Time Trial)**. |
| **Z2 (`350 Coins`)** | Crystal Half-Pipe Bowl #2 | `center (40, 0, -4), r: 13 m, wall h: 4.5 m` (curved bowl dish) | Huge vert airtime (`7.5 m+`) for Double Flips & high combos. |
| **Z2 (`350 Coins`)** | Towering Ice Crane & Boom Rail #5 | Base `(52, 0, 14)`, launch ramp `(34, 0, 14) -> (42, 4.5, 14)`, boom rail `(42, 5.2, 14) -> (58, 10.5, 14)` (`len: 17 m` ascending!) | Signature Shopify-inspired stunt: grind UP the crane boom & leap off the peak (`Challenge #9`). |
| **Z2 (`350 Coins`)** | Frozen Waterfall Canyon Jump | Ramp `(34, 0, -16) -> (42, 3.5, -16)`, gap `11 m` over animated blue waterfall, landing `(53, 0, -16)` | Signature stunt: **Double Backflip over Frozen Waterfall** (`Challenge #10`). |
| **Z2 (`350 Coins`)** | Glacier Spiral Rail #6 | Curved arc spline `(28, 1.0, 20) -> (42, 2.2, 24) -> (50, 0.8, 12)` (`len: 26 m`) | Longest continuous rail grind (`Challenge #11`). |
| **Z3 (`900 Coins`)** | Sky Mega-Ramp & Aurora Ring | Approach `(0, 0, 30)`, boost ramp `(0, 0, 34) -> (0, 9.5, 52)` (with 2 turbo pads), floating **Aurora Ring** at `(0, 14.5, 58)`, big downhill landing `(0, 5 -> 0, 62)` | Biggest spectacle jump in the game (`Challenge #13`: fly through Aurora Ring with 3+ tricks!). |
| **Z3 (`900 Coins`)** | Snow Soccer Pitch & Giant Ball | Pitch `(-20, 0, 44)`, goal net `(-26, 0, 56)`, giant bouncy snowball `r: 1.3 m` at `(-18, 1.3, 44)` | Bump/ollie-kick the giant snowball into the glowing goal net (`Challenge #12`). |
| **Z3 (`900 Coins`)** | Summit Rainbow Rails #7 & #8 | Twin parallel rails `(16, 1.2, 34) -> (24, 3.2, 54)` & `(20, 1.2, 34) -> (28, 3.2, 54)` | High-speed rail-transfer combo gap (`Challenge #14`: Rail-to-Rail Transfer!). |

### 3.2 Collectibles Placement (Exact Coordinates)
- **4 Giant Spinning `M-E-O-W` Letters (`Quest #1`):** `M (0, 3.4, -3)`, `E (14, 3.6, -14)`, `O (-18, 2.8, -3)`, `W (-14, 4.6, 14)` — all in Zone 1 so achievable in first 2–3 minutes!
- **5 Hidden Milestone Snow Bags (`Quest #3`):** Bag 1 `(-28, 1.0, -12)` (behind Chalet), Bag 2 `(20, 1.0, 18)` (Plaza Pine Alcove), Bag 3 `(46, 5.2, -18)` (Waterfall Ledge, Z2), Bag 4 `(58, 11.4, 14)` (Crane Tip, Z2), Bag 5 `(22, 1.2, 56)` (Summit Lookout, Z3).
- **Snow Coins (`InstancedMesh`, 48 respawning coins):** Placed in natural arcs along rails, ramp lips, and bowls so coins teach players the best lines visually without words!

---

## 4. Custom Arcade Skate Physics & Trick System (`kws-physics.js` — Zero Rapier WASM)

Why custom physics (`[DESIGN CHOICE]`): Shopify's `rapier-BZxLuSDh.js` is **`2.8 MB`** (`1.66 MB` gzipped) — far too slow for Astrocade's `<= 2 s` first-frame target. Custom deterministic fixed-timestep (`1/60 s`, accumulator clamped `dt <= 0.05 s`) arcade skate physics weighs `< 12 KB`, allocates `0` objects per tick, and feels snappier on mobile touch.

### 4.1 Skater State Machine
`GROUND` | `AIR` | `GRIND` | `MANUAL` | `BAIL`

| Parameter | Exact Value (`kws-config.js`) | Rationale |
|---|---|---|
| `baseCruiseSpeed` | `10.5 m/s` (auto-push whenever joystick magnitude `> 0.18`) | Instant joyful flow with zero tedious tap-to-push spam. |
| `maxSpeed` / `boostSpeed` | `16.5 m/s` normal · `22.5 m/s` during `BOOST` (`2.2 s`, `5 s` recharge or `+35%` per trick) | Fast enough to clear the `11 m` Waterfall gap & `22 m` Mega-Ramp effortlessly. |
| `turnRate` | `3.1 rad/s` on ground · `1.6 rad/s` air steer | Responsive 1:1 turning on `360×780` portrait screens. |
| `gravity` | `-26.0 m/s²` (softened to `-20.0 m/s²` at apex `|vy| < 2.5` for floaty arcade trick hang-time!) | Gives kids plenty of time to tap 2–3 mid-air tricks cleanly. |
| `ollieImpulse` | `10.8 m/s` flat ground (`+ slopeLaunchBoost` up to `+6.5 m/s` off ramps/bowls!) | Predictable high pop everywhere. |
| `coyoteTimeMs` / `jumpBufferMs` | `120 ms` / `120 ms` | Forgiving jump timing on mobile touch. |
| `railMagnetRadius` | `1.6 m` XZ, `1.4 m` Y (active when falling/near rail OR `GRIND` tapped) | Zero frustrating rail misses on phone! |
| `railGrindSpeed` | `max(currentSpeed, 11.5 m/s)` (boosted `+2 m/s` on downward rails) | Guarantees skater always glides cleanly along the full rail. |
| `manualMaxBalanceTime` | `4.5 s` (auto-stabilized light wobble; holding `GRIND/MANUAL` on ground bridges combo between rails/ramps!) | Kids can chain `x4–x8` combos without punishing balance minigames. |
| `bailCondition` | ONLY if landing mid-flip with `0.28 < flipFrac < 0.72` (never bails on normal Ollie or Grind!) | Forgiving arcade loop; `bailDuration = 0.45 s` with instant auto-recovery. |

### 4.2 Surface Height & Normal Sampler (Deterministic Math — Zero Mesh Raycast Overhead)
Instead of slow per-frame triangle raycasting, `kws-world.js` registers all terrain primitives (flat plaza, cosine ramps, cylindrical quarter-pipes, spherical dish bowls, bridges) in a compact spatial list `surfaces[]`. `sampleGround(x, z, curY)` returns `{ y, nx, ny, nz, surfaceType, isRampLip }` in **< 0.05 ms/frame** with zero allocations!

### 4.3 Named Trick Catalog (10 Stylized Tricks + Multiplier Rules)

| # | Trick Name | Trigger | Base Score | Board / Chibi Animation |
|---:|---|---|---:|---|
| 1 | `Ollie` | Tap `JUMP` on ground | `100` | Tail pop + knee tuck |
| 2 | `Kickflip` | Tap `JUMP` in air (cycle #1) | `250` | 360° Z-roll board spin |
| 3 | `360 Shuv-It` | Tap `JUMP` in air (cycle #2) | `300` | 360° Y-yaw board spin |
| 4 | `Heelflip` | Tap `JUMP` in air (cycle #3) | `280` | Reverse Z-roll + heel kick |
| 5 | `Cat Grab` | Hold `GRIND` in air (`>= 0.25 s`) | `350` | Chibi right hand grabs board edge + legs tucked! |
| 6 | `Backflip` | Tap `JUMP` + pull joystick Back in high air (`y > 2.2 m`) | `550` | Full 360° pitch somersault (chainable into `Double Backflip +1,200`!) |
| 7 | `Impossible` | Tap `JUMP` in high air (cycle #4) | `420` | Vertical 360° wrap flip around back foot |
| 8 | `Candy Grind` | Land/tap `GRIND` on any rail spline | `120 / sec` | Sideways boardslide + ice-blue spark stream |
| 9 | `Nose Manual` | Tap/hold `GRIND` on ground right after landing | `90 / sec` | Front-wheelie tilt (`16 deg`) + bridges active combo! |
| 10 | `Aurora Spin 720` | Jump through Sky Mega-Ramp / Bowl apex with `BOOST` | `800` | 720° glowing rainbow spin + slow-mo `80 ms` pop |

**Combo Formula (`kws-quests.js` / `kws-physics.js`):**
- `comboTotal = sum(trickScores) * uniqueTrickMultiplier` (capped display-clean up to `x12`; `2x` additional multiplier during **Overnight Frost Vault Frenzy**!).
- **Coin Conversion:** `coinsEarned = Math.max(5, Math.floor(comboTotal / 20))` -> flows directly into the Shop & Zone Unlocks!
- **Weekly Leaderboard Score:** Every banked `comboTotal` + every Quest bonus (`+1,500`) + every Zone unlock (`+3,000`) adds cleanly to `state.weeklyScore` (UTC ISO week key `YYYY-Www`).

---

## 5. Complete 16 Quests & Challenges + Economy & Retention Curve

### 5.1 8 Main Quests (Discovery & World Progression)

| ID | Quest Name | Exact Completion Trigger | Zone | Reward |
|---|---|---|---|---|
| `q1_meow` | `Spell M-E-O-W` | Collect all 4 floating letters `M`, `E`, `O`, `W` | Z1 | `200 Coins` + `+1,500 Weekly` |
| `q2_combo3` | `Triple Trick Combo` | Bank a single combo with `>= 3` tricks | Z1 | `150 Coins` + `+1,000 Weekly` |
| `q3_bags` | `Find 5 Snow Bags` | Collect all 5 hidden Milestone Snow Bags across Z1–Z3 | Z1–Z3 | `450 Coins` + `Crown Helmet` unlock discount |
| `q4_plaza_score` | `Plaza Trick Pro` | Score `>= 2,500` points in a single combo in Zone 1 | Z1 | `220 Coins` + `+1,500 Weekly` |
| `q5_timetrial` | `Snow Pier Time Trial` | Pass through all 6 cyan pier gates within `45 s` | Z1 | `260 Coins` + `+1,800 Weekly` |
| `q6_delivery` | `Hot Cocoa Delivery` | Pick up cocoa tray at West Chalet & skate to Plaza Fountain in `<= 25 s` without bailing | Z1 | `240 Coins` + `+1,500 Weekly` |
| `q7_zone2` | `Unlock Ice Crane` | Open Zone 2 (`Crystal Bowl & Ice Crane`) | Z2 | `300 Coins` + `+3,000 Weekly` |
| `q8_zone3` | `Unlock Sky Mega-Ramp` | Open Zone 3 (`Summit Mega-Park`) | Z3 | `500 Coins` + `+3,000 Weekly` |

### 5.2 8 Trick Challenges (Mastery & `>5–15 min` Depth)

| ID | Challenge Name | Exact Completion Trigger | Zone | Reward |
|---|---|---|---|---|
| `c1_crane` | `Grind the Ice Crane` | Grind the ascending Ice Crane Boom Rail #5 to its tip | Z2 | `350 Coins` + `+2,500 Weekly` |
| `c2_waterfall` | `Waterfall Backflip` | Clear the Frozen Waterfall gap while executing `>= 1 Backflip` | Z2 | `400 Coins` + `+2,500 Weekly` |
| `c3_spiral` | `Glacier Spiral Grind` | Grind `>= 20 m` continuously on Glacier Spiral Rail #6 | Z2 | `300 Coins` + `+2,000 Weekly` |
| `c4_soccer` | `Snowball Goal!` | Knock the giant snowball into the Summit Soccer Goal net | Z3 | `380 Coins` + `+2,500 Weekly` |
| `c5_aurora` | `Aurora Ring Flight` | Launch off Sky Mega-Ramp through the Aurora Ring with `>= 2` air tricks | Z3 | `550 Coins` + `+3,500 Weekly` |
| `c6_transfer` | `Rail-to-Rail Transfer` | Jump from Summit Rail #7 directly into Grind on Rail #8 in one combo | Z3 | `420 Coins` + `+3,000 Weekly` |
| `c7_manual` | `Manual Master` | Hold `Nose Manual` for `>= 3.0 s` linking two tricks | Any | `280 Coins` + `+2,000 Weekly` |
| `c8_mega10k` | `10K Legend Combo` | Bank a single combo worth `>= 10,000` points | Any | `750 Coins` + `+5,000 Weekly` |

### 5.3 Economy, Zone Unlocks & Daily Vault (`[DESIGN CHOICE]`)
- **Zone 1 (Frozen Rooftop & Plaza):** Open at `0 s` (`0 Coins`).
- **Zone 2 (Crystal Bowl & Ice Crane):** `350 Coins` (naturally reached at **~90–120 s**!).
- **Zone 3 (Sky Mega-Ramp & Snow Soccer):** `900 Coins` (naturally reached at **~3.5–5 min**!).
- **Overnight Frost Vault & 7-Day Streak (`YYYYMMDD` local/UTC date guard, rollback-safe):**
  - Unlocks after 3rd banked combo in Session 1 -> shows countdown (`Ready Tomorrow!`).
  - On next calendar day (`dateKey > lastClaimDateKey`) OR `>= 16 h` real elapsed time: awards `250 + (streak - 1) * 75 Coins` (Day 1 = `250`, Day 7 = `700`) + triggers **5-Minute Aurora 2× Frenzy** + generates **3 rotating Daily Trick Bounties** (e.g. `Land 5 Kickflips`, `Grind 60 m total`, `Score 5,000 today`).

---

## 6. Avatar (`chibi-base`), 18 Shop Items & 4 AI Ghost Skaters

### 6.1 Hero Rig (`kws-chibi.js` reusing `prototypes/chibi-base/chibi.js`)
- Uses `prototypes/chibi-base/chibi.js` (`31` anatomical bones, `mouth: 'cat'`, `coat` puffy winter jacket layer, `mitts`, clamped `LIMITS` preventing candy-wrapper pinching).
- Skateboard (`3`-part procedural deck + curved nose/tail + metallic trucks + 4 spinning bright urethane wheels + underside neon art stripe) attached cleanly under `footL` / `footR` with its own local `boardPivot` so Kickflips/Shuv-its spin the board independently under the chibi's tucked knees!
- **Always Animated (`docs/owner-complaints-checklist.md`):** Breathing chest cycle, blinking eyes, leaning into carved turns (`spine1–3` & `pelvis` bank), arms out for rail balance, crouched knee-bend before Ollie, happy fist-pump on Quest Clear, floppy cat ears bobbing with vertical velocity!

### 6.2 18 Shop Items (6 Hats/Helmets + 6 Winter Jackets + 6 Decks — 100% Procedural, `ΔE >= 22`)

| Category | 6 Items (Name · Cost · Visual · Stat Perk) |
|---|---|
| **Helmets / Hats (6)** | 1. `Cat-Ear Helmet` (`FREE`, coral/mint cat ears, default) · 2. `Bear Hood` (`120`, warm caramel ears, `+5% Trick`) · 3. `Shark Helmet` (`220`, ocean navy fin + teeth trim, `+8% Air`) · 4. `Frost Beanie` (`340`, striped pom beanie, `+10% Grind`) · 5. `Punk Mohawk` (`520`, neon magenta spikes, `+12% Trick`) · 6. `Ice Crown` (`850`, golden crystal crown + sparkle aura, `+15% All`) |
| **Jackets (6)** | 1. `Lilac Puffer` (`FREE`, lavender/white trim) · 2. `Berry Hoodie` (`140`, coral-red hood, `+5% Speed`) · 3. `Mint Ski Coat` (`260`, teal/gold stripes, `+8% Boost`) · 4. `Denim Fur Jacket` (`400`, indigo + cream collar, `+10% Balance`) · 5. `Aurora Parka` (`600`, violet/cyan shimmer, `+12% Boost`) · 6. `Golden Champion` (`950`, royal navy + gold trim, `+15% Coins`) |
| **Skate Decks (6)** | 1. `Frost Stripe` (`FREE`, cyan/coral stripe) · 2. `Candy Swirl` (`150`, red/white peppermint, `+6% Grind`) · 3. `Paw Print` (`280`, sunny yellow/navy paws, `+10% Ollie`) · 4. `Aurora Neon` (`450`, cyan/pink glow strip, `+12% Trick`) · 5. `Glacier Crystal` (`680`, translucent diamond ice, `+14% Speed`) · 6. `Starlight Cat` (`1,100`, gold star trail + rainbow sparks, `+18% All`) |

### 6.3 4 AI Ghost Skaters (`kws-world.js`)
- 4 colorful procedural chibi skaters (randomized hats/jackets, tiny overhead country/icon pennants — zero real player names/PII) cruising pre-baked closed splines around Plaza, Bowl #1, and Zone 2/3, periodically popping Ollies and emitting snow trails so the park immediately feels alive like a bustling skate park! Lightweight shared geometry (`<= 8` extra draw calls total).

---

## 7. Controls & Host Touch-Safety Contract (`360×780`, 4-Mode Audit: `plain` / `stuck` / `held` / `reuse`)

| Control | Mobile Touch (`360×780` to `720×1280`) | Desktop Keyboard |
|---|---|---|
| Steer & Auto-Push | Floating virtual joystick anywhere on **left 55%** of canvas (`1:1` camera-relative direction, never inverted!) | `W A S D` or `Arrow Keys` |
| Jump / Air Trick | Big bottom-right **`JUMP`** button (`>= 56×56 px` CSS / `112×112` at 720p): tap on ground = `Ollie`, tap in air = named flip/shuv-it! | `Space` |
| Grind / Manual / Grab | Big bottom-right **`GRIND`** button (`>= 52×52 px` CSS): tap near rail = magnetic `Grind`, tap/hold on ground = `Manual`, hold in air = `Cat Grab`! | `E` or `Shift` |
| Speed Boost | **`BOOST`** pill button above `GRIND` (fills smoothly from tricks/time; tap for `2.2 s` turbo speed + rainbow trail) | `F` or `Shift` double-tap |
| HUD Modals | Tap top-right **`Quests`**, **`Gear`**, **`Rank`**, **`Sound`**, **`Lang`** pills | Mouse click (`Q`, `G`, `L`, `M` shortcuts) |

**Mandatory Touch & Telemetry Rules (`CLAUDE.md`, lessons 132, 133, 135, 160):**
1. **Multi-touch safe:** Left thumb holds joystick (`joyPointerId`) while right thumb taps `JUMP` / `GRIND` / `BOOST` simultaneously — zero cross-cancellation!
2. **4-mode resilience (`plain`, `stuck`, `held`, `reuse` — `tools/live-play.js`):** Every `pointerdown` on the joystick zone MUST end any currently tracked joystick pointer and immediately start the new press — **NEVER return early** because a pointer/stick is already tracked or because `e.pointerId === joyPointerId` (in Android `reuse` mode after a lost lift, no `pointerup`/`touchend`/`click` arrives and every subsequent finger reuses the exact same `pointerId`!). `blur`, `pointercancel`, and `lostpointercapture` also release the stick cleanly.
3. **Never `stopPropagation()` on `touch*` events:** Every gesture MUST bubble to `document` so Astrocade's `ActiveGameSessionTracker` & `GAME_PLAY_30S` receive `hadInput: true`.
4. **Shared lost-lift tap shim + zero `setPointerCapture` on buttons:** Load `tools/shims/lost-lift-tap.js` as the **first script** in `index.html` (bundled into the upload set!) so every DOM button whose lift never arrives still fires once in `reuse` mode; all canvas controls and `JUMP`/`GRIND`/`BOOST` action buttons fire immediately on `pointerdown` (never waiting for lift!), and joystick listeners ignore `!e.target.closest('button')`.

---

## 8. Wireframe HUD (Strict 8 px Grid), Spotlight FTUE & 7-Language Strings

### 8.1 Strict 8 px Grid Portrait Layout (`360×780` CSS)

```text
┌─────────────────────────────────────────────┐  safe-top + 8px
│ [🪙 Coins 350] [★ M-E-O-W 2/4] [📋 Quests]  │  row 1 (h: 42px)
│ [🏆 Rank #12 ]                 [🧢 Gear  ]  │  row 2 (h: 42px)
│                                [🔊 Sound ]  │  row 3 (h: 42px)
│                                [🌐 EN    ]  │  row 4 (h: 42px)
│                                             │
│          ┌───────────────────────┐          │  eye-level toast /
│          │  KICKFLIP! x3  +1,250 │          │  combo banner (only
│          └───────────────────────┘          │  when active!)
│                                             │
│                (3D SKATER)                  │  hero at y ~62%,
│              > > > chevron > > >            │  horizon & park top 60%
│                                             │
│                             [⚡ BOOST ]     │
│    (◎ Floating             [🛹 GRIND ]      │
│      Joystick)          [⬆ JUMP / TRICK]    │  bottom-right cluster
└─────────────────────────────────────────────┘  safe-bottom + 8px
```

- **Strict Rules (`CLAUDE.md` & `docs/owner-complaints-checklist.md`):**
  - Unified CSS tokens: `--u: clamp(1px, 0.27vw, 2px)`, `--m: calc(var(--u)*8)`, `--g: calc(var(--u)*8)`, `--h: calc(var(--u)*42)`.
  - **Text label on EVERY single icon, button, goal, pickup, and FTUE step** (short 1–3 words, auto-scaled cleanly so zero clipping at `360×780` in all 7 languages!).
  - **Arabic RTL (`[dir="rtl"]`):** Mirrors HUD columns, floating joystick zone (right), action buttons (left), and progress bars, while keeping all numeric scores/coins/ranks strictly `direction: ltr; unicode-bidi: isolate`.
  - **Content-fitted modals:** `Quests`, `Gear`, `Rank`, and `Frost Vault` panels shrink-wrap cleanly to content with `padding = 2 * --m` (zero empty whitespace void below short lists).

### 8.2 7-Language String Table Contract (`kws-strings.js`)
- Supported locales: **`en`**, **`ar`** (RTL), **`es`**, **`vi`**, **`hi`**, **`bn`**, **`id`** (auto-detected from `navigator.languages`, fallback `en`, persisted in `lib.saveUserGameState`).
- Webfont links in `index.html`: `@fontsource/baloo-2`, `@fontsource/baloo-da-2` (Bengali), `@fontsource/baloo-bhaijaan-2` (Arabic) + `Noto Sans Devanagari` fallback so ZERO missing-glyph tofu boxes appear in Arabic, Hindi, or Bengali!
- Required string keys (~58 keys total, all data-driven — zero hardcoded text in rendering code):
  - HUD (`coins`, `rank`, `quests`, `gear`, `sound`, `soundOn`, `soundOff`, `jump`, `trick`, `grind`, `manual`, `boost`, `share`, `skip`, `close`, `equip`, `equipped`, `buy`, `locked`, `openZone`, `vaultReady`, `vaultWait`, `frenzyActive`)
  - FTUE (`ftueDrag`, `ftueJump`, `ftueGrind`)
  - 10 Trick names (`tOllie`, `tKickflip`, `tShuvit`, `tHeelflip`, `tCatGrab`, `tBackflip`, `tDoubleBackflip`, `tImpossible`, `tGrind`, `tManual`, `tAuroraSpin`)
  - 16 Quest titles & short 1-line hints (`q1..q8`, `c1..c8`)
  - 18 Gear item names + 3 Tab names (`tabHats`, `tabJackets`, `tabDecks`) + 3 Zone names (`zone1`, `zone2`, `zone3`) + Daily/Weekly banner strings (`weeklyTitle`, `dailyVaultTitle`, `questClear`, `newRecord`, `shareText`).

---

## 9. Visual Polish, Contrast (`ΔE >= 22`), Glare Guard & 5-Beat VFX (`kws-vfx.js`)

- **Palette & Anti-White-on-White Discipline (`ASTROCADE.md`):**
  - Snow ground is crisp **pastel ice-blue-white (`#dff1ff` / `#cbe7fc`)** — NEVER pure `#ffffff` glare!
  - Ramps/bowls use vibrant saturated contrast panels (**deep alpine teal `#147c9c`**, **warm coral `#ff6b57`**, **sunny marigold `#ffca28`**, **midnight navy `#133554`** trim & dark coping rails) guaranteeing **`ΔE >= 22`** everywhere!
  - Snowball & white elements get sky-cyan shading + bold coral/gold ribbons so nothing disappears against snow.
- **Lighting & Glare Guard:**
  - 1 warm sunlit `DirectionalLight` (`intensity: 1.85`, `512×512` / `1024×1024` `PCFShadowMap` refreshed every 2–3 frames) + sky/snow `HemisphereLight` (`#8ce0ff` / `#3e6b99`, `intensity: 0.95`) + `ACESFilmicToneMapping` (`exposure: 0.90`) + crisp cyan atmospheric fog (`near: 75, far: 165`).
  - Glare bounds verified per screenshot: `near-white <= 1.5%`, `bright <= 12%`, `mean luminance <= 165`, screen vignette opacity `<= 0.12`.
- **5-Beat Layered Pooled VFX (`InstancedMesh`, zero GC churn):**
  1. **Carve & Boost Snow Spray:** Twin arching snow-powder cones behind wheels + cyan speed-lines during `BOOST`.
  2. **Ollie & Air Trick Pop:** Shockwave frost ring on takeoff + spinning gold star burst + `55 ms` hit-stop + subtle camera punch (`0.35 m` FOV flare) on Kickflip/Backflip.
  3. **Rail Grind Sparks:** Continuous stream of glowing cyan/gold spark flecks + pulsing rail glow rim along contact segment.
  4. **Quest Clear / Zone Unlock Beat (`0.9–1.1 s`, non-blocking):** Smooth camera ease framing the newly opened Ice Crane / Sky Mega-Ramp -> elastic scale-bounce pop-in -> multi-color confetti arc + floating coin shower.
  5. **Ambient Park Life:** Gentle falling snow particles (`InstancedMesh`, 90 flakes), swirling Snow-Globe dome interior, swaying snow-laden pine trees, animated blue waterfall ribbons, spinning `M-E-O-W` letters & aurora ribbons over Zone 3.

---

## 10. Procedural WebAudio Soundscape (`kws-audio.js`) & Optional Haptics

- **Music:** Upbeat cozy winter lo-fi / marimba + warm Rhodes synth chord loop (`114 BPM`, Web Audio procedural oscillator + filtered noise brush snare, zero external MP3 boot delay, audible on phone speakers below SFX, starts on first user gesture, clean HUD mute toggle).
- **SFX (pitch-jittered `±8%` to prevent ear fatigue):**
  - Continuous subtle **snow/concrete rolling hum** modulated by speed (`0` when airborne!).
  - Crisp **wooden tail-pop snap** on `Ollie` + sparkling rising synth whoosh on mid-air `Kickflip`/`Backflip`.
  - Bright **metallic ice-grind screech/shimmer** while on rails (pitch rises with combo count!).
  - Escalating **pentatonic bell chimes** on Snow Coin pickups & `M-E-O-W` letters.
  - Cheerful **cat meow-chirp + major triad fanfare** on Quest Clear & Zone Unlock; soft cartoon **snow-poof boing** on Bail.
- **Haptics (`[SEEN]` safe):** Optional guarded `window.lib?.haptics?.play?.('tap' | 'success')` — wrapped in try/catch, `capabilities.needs.haptics: "optional"` ONLY!

---

## 11. Modular File Architecture, Host Save/Leaderboard Contract & Performance Budget

Mirrors the battle-tested `prototypes/wash-island/` layout (`gcm2` multi-file, zero top-level `THREE` import so `tools/no-three-import.mjs` & `tools/astrocade-bundle-test.js` pass 100%):

| File | Responsibility | Target Size |
|---|---|---:|
| `index.html` | Viewport, 8 px HUD CSS tokens, `lost-lift-tap.js` (first script, copied from `tools/shims/lost-lift-tap.js`), Baloo/Noto font preloads, Three.js r187 `modulepreload` + `<script type="module" data-lib>` setting `window.THREE` + `three-ready`, E1–E4 fail screen | ~14 KB |
| `game.js` | Main loop, `window.run(mode)` & `destroy()`, multi-touch joystick + buttons (`plain`/`stuck`/`held`/`reuse` 4-mode safe), camera controller, HUD DOM diffing, spotlight FTUE, adaptive quality | ~45 KB |
| `kws-config.js` | Immutable `DEFAULT_CFG` + `mergeCfg(DEFAULT_CFG, window.gameConfig)` (never mutates frozen host config — passes `lint-game.mjs`!) | ~8 KB |
| `kws-world.js` | Procedural 3D Snow Skate Park (3 zones, ramps, 2 bowls, 8 rail splines, Snow-Globe, Ice Crane, Waterfall, Mega-Ramp, Soccer Ball, 4 AI Ghost Skaters, `sampleGround()` math) | ~55 KB |
| `kws-physics.js` | Fixed-step `1/60 s` skate state machine (`GROUND/AIR/GRIND/MANUAL/BAIL`), magnetic rail lock, trick catalog, combo & bail math (pure logic — unit-testable in Node!) | ~18 KB |
| `kws-chibi.js` | Skater rig wrapping `chibi-base` (31 bones, cat-ear default + 6 helmets + 6 jackets + 6 decks + trick/grind/manual/bail procedural animation solver) | ~42 KB |
| `kws-quests.js` | 16 quests/challenges tracker, 18-item shop economy, 3 zone unlocks, Overnight Frost Vault (`YYYYMMDD` anti-rollback), Monday `00:00 UTC` weekly score reset (pure Node-testable!) | ~16 KB |
| `kws-vfx.js` | Pooled `InstancedMesh` snow spray, rail sparks, trick bursts, confetti, snowfall, ground hero-to-goal chevron trail | ~14 KB |
| `kws-audio.js` | Procedural Web Audio winter groove + dynamic roll/grind/pop/chime/meow SFX | ~8 KB |
| `kws-save.js` | Versioned `lib.saveUserGameState` / `getUserGameState` (waits for initial load before saving, late-read merge, corrupt-data clamping), `lib.addPlayerScoreToLeaderboard`, `lib.getLeaderboard`, `lib.share` | ~6 KB |
| `kws-strings.js` | Full 7-language string table (`en`, `ar`, `es`, `vi`, `hi`, `bn`, `id`), `detectLang()`, `T(key, vars)` | ~30 KB |
| `game_config.json` | Host tuning parameters + `"persistent_storage_config": { "leaderboard": { "sort_ascending": false } }` + `"capabilities": { "needs": { "haptics": "optional" } }` | ~1 KB |
| `README.upload.md` | Clean player-facing description & upload manifest for `tools/astrocade-upload-set.sh` | ~1.5 KB |
| `tests/logic.test.mjs` | Node unit tests for `kws-physics.js`, `kws-quests.js`, `kws-save.js`, `kws-strings.js` | ~12 KB |

**Save Schema (`kws-save.js`, `v: 1`):**
```json
{
  "v": 1,
  "lang": "en",
  "muted": false,
  "ftueDone": false,
  "coins": 0,
  "bestCombo": 0,
  "weeklyKey": "2026-W49",
  "weeklyScore": 0,
  "zonesUnlocked": [1],
  "questsDone": [],
  "letters": [],
  "bags": [],
  "owned": { "hats": ["cat"], "jackets": ["lilac"], "decks": ["frost"] },
  "equipped": { "hat": "cat", "jacket": "lilac", "deck": "frost" },
  "vault": { "unlockedAt": 0, "lastClaimDate": "", "streak": 0, "frenzyUntil": 0 },
  "daily": { "date": "", "done": [], "progress": {} }
}
```

**Performance & Host Safety Budget:**
- Total upload bundle: **`<= 300 KB`**, `0` `.glb` files, `0` external audio/video downloads, `<= 65` draw calls, `0` per-frame JS allocations in physics/render loop, `0` per-frame DOM writes.
- Adaptive quality monitors rolling frame time: if FPS `< 45` for 1.5 s, steps DPR `1.5 -> 1.2 -> 1.0`, trims snowfall/spark pool counts by 40%, increases shadow refresh interval `2 -> 4` frames to protect `FEED_GAME_FPS` (`fpsMin >= 40`, tight `fpsStd`).
- Zero `localStorage`, zero `document.cookie`, zero unauthorized `fetch()`, zero `console.error`.

---

## 12. Claude Code Execution Roadmap (M1 -> M2 -> M3)

Claude Code executes these 3 milestones sequentially, passing EVERY gate before advancing:

### Milestone 1 (M1) — Playable 3D Core Slice (Zone 1 + Physics + Controls + FTUE)
- **Deliverables:** `index.html`, `game.js`, `kws-config.js`, `kws-world.js` (Zone 1 full + Z2/Z3 placeholders), `kws-physics.js`, `kws-chibi.js` (cat-ear skater + board animations), `kws-vfx.js`, `kws-audio.js`, `kws-strings.js` (7 languages), `game_config.json`, `README.upload.md`, `tests/logic.test.mjs`.
- **Exit Criteria:**
  1. `node tools/astrocade-bundle-test.js prototypes/kitty-winter-skate` -> `started: true`, `errors: []`, `fail: []`, `movesBeforeTouch: true`, `tapChangedScreen: true`.
  2. `bash tools/ci-checks.sh prototypes/kitty-winter-skate/` -> `ok: all checks passed` (zero `lint-game.mjs` shadow/deadcall/hostcfg fails, zero `no-three-import.mjs` fails).
  3. `node --test prototypes/kitty-winter-skate/tests/logic.test.mjs` -> 100% pass (physics, rail magnet, combo math, bail recovery, 7-lang keys).
  4. Playable first frame `<= 2 s` on throttled 4G profile; full-size `360×780` screenshots visually inspected for zero clipping, zero glare violation, crisp contrast `ΔE >= 22`.

### Milestone 2 (M2) — Full 5+ Min Depth, 16 Quests, 3 Zones, 18 Shop Items, AI Skaters & Retention
- **Deliverables:** Complete Zone 2 (`Crystal Bowl`, `Frozen Waterfall`, `Ice Crane`, `Glacier Spiral Rail`) & Zone 3 (`Sky Mega-Ramp`, `Aurora Ring`, `Snow Soccer Pitch`, `Twin Summit Rails`), all **16 Quests & Challenges**, **18 Gear Shop items** with live 3D swap, **4 AI Ghost Skaters**, **Overnight Frost Vault** + **7-Day Streak** + **Daily Trick Bounties**, **Weekly Trick Leaderboard** (Monday `00:00 UTC` reset), `lib.saveUserGameState` (late-read merge + corruption guards), `lib.share`, and `window.run('edit')`.
- **Exit Criteria:**
  1. Extended `tests/logic.test.mjs` proves all 16 quests, economy bounds, Monday UTC weekly reset, `YYYYMMDD` anti-rollback, and corrupt-save clamping.
  2. Automated 5-minute headless playtest runs smoothly across Z1 -> Z2 -> Z3 with zero memory/GPU leaks (`destroy()` verified).
  3. `bash tools/ci-checks.sh prototypes/kitty-winter-skate/` + `node tools/astrocade-bundle-test.js prototypes/kitty-winter-skate` both 100% green.

### Milestone 3 (M3) — AAA Polish, Full Audits, Bug Hunter & Draft Upload
- **Mandatory QA Suite (`CLAUDE.md`, `ASTROCADE.md` §5, `docs/owner-complaints-checklist.md`):**
  1. **Fresh-Eyes Bug Hunter Subagent:** Independent subagent reads every file from scratch; every confirmed bug gets a mutant-verified regression test before fixing.
  2. **Mandatory 4-Mode `360×780` Real-Touch Audit (`tools/live-play.js`, `MODE=plain`, `stuck`, `held`, AND `reuse`):** Including `reuse` mode (no `pointerup`/`touchend`/`click` reaches the game and every finger carries the same `pointerId`, matching the Android app after a lost lift; wire `tools/shims/lost-lift-tap.js` if needed!) + multi-touch joystick + right-thumb trick taps covering start -> FTUE -> Ollie/Kickflip -> Rail Grind -> Manual -> Quest Clear -> Gear Buy/Equip -> Zone 2 & 3 Unlock -> Leaderboard -> Share -> Frost Vault -> Language switch; retain screenshot proof of every step in `production/qa/evidence/kitty-winter-skate/` (shrunk `<= 250 KB` via `tools/evidence-shrink.py`).
  3. **`hadInput` Gap & FPS Audit:** Verify longest non-input gap `< 3.5 s` (well below `5 s` heartbeat) and measure `fpsMin >= 40`, tight `fpsStd`.
  4. **7-Language Visual & 2× Crop Audit:** Full-size `360×780` screenshots + 2× text/button crops across ALL 7 languages (`en`, `ar` RTL, `es`, `vi`, `hi`, `bn`, `id`) verifying zero clipped text, zero missing glyphs, `ΔE >= 22`, and glare limits (`near-white <= 1.5%`, `bright <= 12%`, `mean <= 165`).
  5. **Clean Upload Set & Astrocade MCP Draft:** Run `bash tools/astrocade-upload-set.sh prototypes/kitty-winter-skate <scratch>/up`, upload via Astrocade MCP `save_draft` (following `.claude/skills/astrocade-ship/SKILL.md`), verify `list_versions` + live pull, and open PR to `main` (never publish and never set thumbnail — wait for Larisha's WebP cover matching `Kitty Winter Skate` word-for-word and publish greenlight once `Mutant Lab >= 150–200 plays`!).

---

## 13. Owner Complaints Pre-Flight Checklist (Zero Regressions)

Claude Code MUST explicitly verify every single item from `docs/owner-complaints-checklist.md` at `360×780` before reporting M3 complete:
- [ ] Full 4-mode touch playtest audit (`plain`, `stuck`, `held`, `reuse` + multi-touch joystick+buttons) with retained step screenshots.
- [ ] Text label on EVERY icon, button, goal, pickup, pad, and FTUE step.
- [ ] Strict 8 px HUD grid, equal margins/gaps, aligned columns, centered padded button text.
- [ ] All modals (`Quests`, `Gear`, `Rank`, `Vault`) shrink-fit strictly to content.
- [ ] `1:1` camera-relative thumb controls, uninterrupted during non-blocking camera beats.
- [ ] Audible procedural winter music on phone speakers under SFX.
- [ ] Layered 5-beat VFX + audio + reaction on every trick, grind, quest, and zone unlock.
- [ ] Staged non-blocking camera beats on Zone unlocks & big milestones; hero ALWAYS framed even at park corners.
- [ ] Active breathing/blinking/reacting chibi hero & 4 live AI skaters (zero statues).
- [ ] Ground chevron guidance FROM skater TO objective (never floating downward arrow over target).
- [ ] Interactive spotlight FTUE advancing ONLY on real actions, skippable, saved permanently.
- [ ] First playable frame `<= 2 s` on throttled 4G profile; zero body/hat/board/text clipping; verified on real pulled Astrocade draft.

---

## 14. Post-Launch 30-Day Update Roadmap (`[INFERRED from SEEN]` `update_recency_boost`)

Ride `update_recency_boost` (`alpha: 0.12`, `half_life_days: 3`, `max_age_days: 30`) and `play_boost` (`peak: 5,000`, `end: 10,000` / `30 d`):
- **Update 1 (Day 3–4):** **Zone 4 — Candy Aurora Sky-Island** (floating ice bridges + 4 new aerial challenges + `Polar Fox` & `Snow Angel` gear).
- **Update 2 (Day 8–10):** **Weekly Trick Jam Event** (starts from Zone 1, rotating weekly target trick multiplier + trophy deck reward).
- **Update 3 (Day 14–16):** **Trick Replay Snapshot Pose & Share Frames** (lifts `lib.share` viral loops & D7–D14 return).
