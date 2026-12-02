# Sunset Carnival: Theme Park Revival — Master Storyboard, AAA Visual/Animation GDD & Technical Execution Blueprint

**Status:** APPROVED MASTER BLUEPRINT FOR CLAUDE CODE FULL AAA EXECUTION (`M1 -> M2 -> M3 -> Visual/Animation Polish -> QA Gate -> Draft Upload via Astrocade MCP`).
**Date:** `2026-12-02` (locked via `/grill-me` 5/5 + `/plan` + `/goal` + owner approval).
**Target Folder:** `prototypes/sunset-carnival/`
**Execution Owner:** **Claude Code** (must follow every spec below verbatim; zero assumptions, zero primitive flat-box placeholders, zero skipped QA or visual gates).

---

## 0. Mandatory Evidence Boundary (`[SEEN]` Only — Zero Assumptions)

Every requirement below carries an explicit evidence tag per `.claude/rules/astrocade-backend-evidence.md`:
- **`[SEEN]`** — directly verified in Astrocade live backend/runtime (`docs/backend-seen-live.md`, `docs/astrocade-distribution-playbook.md` §0.1, `production/market/2026-12-02T1315-full-backend-deep-dig/report.md`, production build `dpl=PROD-46722105511-1`, and our live forensic audit of `01M8CY3HSH091BT9PSB2QNXY8Y`). Only `[SEEN]` facts are Astrocade platform gates.
- **`[STUDIO RULE]`** — owner standing rules in `CLAUDE.md`, `ASTROCADE.md`, and `docs/owner-complaints-checklist.md`.
- **`[DESIGN CHOICE]`** — our concrete game design engineered to clear `[SEEN]` gates and exceed AAA mobile quality.
- **`[INFERRED]`** — strategic projection from `[SEEN]` data (never enforced as a backend gate).
- **`[UNKNOWN]`** — unexposed server internal.

### 0.1 Verified Astrocade Backend Gate Matrix (`[SEEN]`, 2 Dec 2026)

| Gate / Mechanism | Exact Verbatim `[SEEN]` Rule | Source | How `Sunset Carnival: Theme Park Revival` Clears It (`[DESIGN CHOICE]`) |
|---|---|---|---|
| Play count & 0-interaction drop | `POST /v3/games/{id}/plays` on Play tap or `instantPlayTrigger`; 0-interaction sessions dropped | JS `3z89zciikr11m.js`, `0t6dhg1_dyy1h.js` | Live sculpted 3D carnival arch & swirling sunset dust load in `<1.8 s` with **zero blocking title screen or 4-card modal**; first tap/drag immediately walks, aims, or vacuums glowing debris. |
| Active-time heartbeat & expiry | `GAME_INTERACTION_HEARTBEAT` every `5000 ms`, server `max_heartbeat_age_in_secs: 15`, `ActiveGameSessionTracker` counts `onActivePlay` **only when `sawHeartbeat && hadInput === true`**; `GAME_PLAY_30S` at `active_ms >= 30000` + `gestures > 0` | `Statsig CFG 4241207897`, JS `19nyn3kf0j8yr.js`, `0y644js3sinla.js` | Continuous thumb drag/tap cadence (`collect -> wash -> weld -> paint -> power -> board coaster`) guarantees real player input every `0.5–2.5 s`; interactive ride camera lets players swipe to look around & tap `CHEER` / `HORN` during the coaster ride so `hadInput` never stalls. |
| Cold-start / dead-game cutoff | `{"plays_threshold":200,"min_p50_secs":40}` | `Statsig CFG 288433364` | First `40 s` guarantees immediate gratification: debris vacuum pop (`5 s`) -> plaza arch cleared (`25 s`) -> first dazzling cobblestone pressure-wash reveal (`32 s`) -> zero harsh failure states or exit cards! |
| Gallery & Home row floors | Gallery cold insert `cold_game_insert_fraction: 0.075` (`lower_play_threshold: 75`, `min_p50: 40`), theme row `min_p50: 40` & `min_p75: 75` (`theme_row_cold_game_insert_fraction: 0.25`), `featured_min_p50: 50`, Home `score_gallery_ctr_weight: 0` (`p50*1 + spr*1`), diversity `spr_groups: [120s, 300s]` | `Statsig CFG 338691910`, `CFG 3478718458` | 7-stage continuous restoration (`8–12 min` under 1 always-visible goal pill, zero round-end cards) + dual playable rides + Carnival Tycoon naturally drives `p50 > 180 s` and `deep_spr > 300 s`. |
| Players' Choice (`top_picks`) & Ad Passback Ladder | `min_plays: 50000`, `retention_weight: 15`, `deep_spr_weight: 10` (`>300 s`), `p50_weight: 0.033`, `p75_weight: 0.01`, `knn_dedup: "dedup-description"`; `PassbackSignalTracker` values `OWNED_RETURN_D1_7_5_MINUTES` `\$5`, `15m` `\$15`, `30m` `\$30` (and `D8_30`) | `Statsig CFG 3478718458`, JS `0y644js3sinla.js` mod `94481` | **Unbroken 8–12 min restoration -> Tycoon endgame + Daily Return Vault (`2x` Golden Ticket Rush `5 min`) + 7-Day Streak + 3 Daily Tasks (`YYYYMMDD`) + Weekly Speedrun + `lib.saveUserGameState`**. |
| Web `capabilities.needs` hard blocker | `163l_g10al3p5.js` mod `819997`/`532269`: ANY of `haptics/motion/camera/mic` set to `"recommended"` OR `"required"` forces Web `playContextCdnUrl` to return `undefined` | JS `163l_g10al3p5.js` (`dpl=PROD-46722105511-1`) | Set `capabilities: { "needs": { "haptics": "optional" } }` ONLY — NEVER `"recommended"` or `"required"`. |
| Taxonomy, language & anti-trap rules | `hidden_theme_rows: ["minecraft","chess"]`, `premium_row_dedup_themes: ["chess","merge","creative","minecraft"]`; `CFG 1653160424` curated `by_language` = **5 languages (`ar`, `en`, `es`, `fr`, `id`)**; `G1F1-ranking-semantic-code` scores clean multi-file `gcm2` code | `Statsig CFG 1130303889`, `CFG 1653160424`, `CFG 3478718458` | Zero `'abandoned'`, `'craft'`, `'mine'`, `'merge'`, `'chess'`, `'waterpark'`, `'wash'` words in title/description; **8 full languages** (`en`, `id`, `ar` RTL, `es`, `fr`, `vi`, `hi`, `bn`); clean modular `src/*.js` + 10 unit test suites. |
| FPS, load time & errors | `FEED_GAME_FPS` logs `fps`, `fpsMin`, `fpsStd`, `fpsP50`, `fpsP90`, `fpsP99` (Optimal `40+`); `console.error` emits `GAME_ERROR`; TTFI benchmark `< 5 s` | JS `0y644js3sinla.js`, `1eq6hrpj0sw-x.js` | 100% locally baked procedural PBR Three.js (`0 .glb`, `0 MB` asset stall, `<1.8 s` TTFI), `<= 55` draw calls (`staticMerge` + `InstancedMesh` + `DirtSurface.simplify()`), 3-tier adaptive quality + DPR hysteresis (`60 FPS` mobile), `0` `console.error`. |
| Social, cover & update boost | `weekly-leaderboard-2: tabs-default-weekly`; `update_recency_boost {alpha:0.12, half_life_days:3, max_age_days:30}`; `15/15` Top-15 daily winners use still covers (`0%` GIF); `user:publishes:day: 2`, `beta_same_creator_penalty: 0.25` | `Statsig CFG 3478718458`, `CFG 1244603571`, live `v3/games` | Polaroid 2:3 `lib.share({ image, title, text })`; pure single-park Weekly Speedrun score; **World 2 (`Frostbite Carnival`)** architected under `save.p2` as a ready-to-drop `Big Update V1` post-25K/50K boost; Larisha sets still WebP cover manually. |

### 0.2 "Beat Abandoned Waterpark" Scoreboard (`[SEEN]` Forensic Benchmark)

| Dimension | *Abandoned Waterpark* (`01M8CY3HSH091BT9PSB2QNXY8Y`, `[SEEN]`) | *Sunset Carnival: Theme Park Revival* (`[DESIGN CHOICE]`) |
|---|---|---|
| **Time to First Input** | `~10+ s` (Title + `5.23 MB` loader `>=2 s` + `3.2 s` fly-in + 4 cards) | **`<1.8 s` instant 3D drop-in** (`0 MB` CDN wait, `0` modal walls) |
| **Visual Craft** | Flat `MeshLambertMaterial` boxes/cylinders, `0` shadows, `0` bloom, sky-dome clip (`r=75`), mini-slide clips platform | **Sculpted multi-part 3D architecture, procedural PBR Normal/Roughness + PMREM sunset reflection, `PCFSoftShadowMap`, selective `UnrealBloomPass` + `ACESFilmic`, `r=180` sky dome, 0 clipping** |
| **Animation Life** | Minimal static deck, sliding low-poly guests, 1 water slide | **5-Layer Living Animation System** (wind bunting, drifting motes/bubbles/balloons, animated 5-tool rig, 3.0 s cascading power-up, 3-car coaster + 12-cabin Ferris wheel + 8-horse carousel + animated cotton candy/popcorn stalls + articulated guests riding attractions + live 3D Night Fireworks!) |
| **Touch Reliability** | **2 live bugs proven:** `stuckForeverAfterReuseUp: true` + `stuckAfterBlur: true` | **100% 4-mode `reuse` & `blur`/`visibilitychange` safe** (passes `lost-lift-tap.js` gate) |
| **Leaderboard Fairness** | **Lost Lagoon tab 100% empty** (integer packing bias toward Park 1) | **Pure single-park Weekly Speedrun score** (`10000 - deciseconds`, zero dropout bug!) |
| **UI & Languages** | 8 bare icon-only buttons, hardcoded `720px` CSS, 7-line white hint wall (`11.2%` glare), English-only | **1–2 word localized label on every button**, responsive `clamp()` (`360×640`–`16:9`), max 2-line subtle hint (`<4%` glare), **8 languages (`en`, `id`, `ar` RTL, `es`, `fr`, `vi`, `hi`, `bn`)** |
| **Retention & LiveOps** | Save park + manual V1 update (no daily streak/vault) | **Save park + Daily Return Vault (`2x` Golden Rush) + 7-Day Streak + 3 Daily Tasks + `save.p2` ready for `Frostbite Carnival` Big Update V1** |

---

## 1. Concept, Listing SEO & Cover Art Brief

- **Final Title:** **`Sunset Carnival: Theme Park Revival`**
  - Zero `'abandoned'` (owner directive + zero `knn_dedup` similarity with *Abandoned Waterpark*).
  - Zero `'craft'`, `'mine'`, `'merge'`, `'chess'`, `'waterpark'`, `'wash'` (`[SEEN: CFG 1130303889, CFG 3478718458]` anti-trap compliance).
  - High-clarity keywords: `Sunset Carnival`, `Theme Park`, `Revival` -> immediately communicates bright, joyful 3D park restoration & rideable carnival fantasy.
- **Unique Listing Description (159 chars, crafted for `knn_dedup: "dedup-description"`):**
  `Revive a forgotten golden-hour carnival! Power-clean plazas, weld & paint rides, flip the neon power switch, ride your 3D roller coaster & run a bustling park!`
- **Core Fantasy (`[DESIGN CHOICE]`):** Step inside a soot-stained, quiet sunset fairground and personally transform every inch into a dazzling, living, neon-lit theme park—then **board and ride your own 3D Roller Coaster and Giant Sunset Ferris Wheel**, launch **Night Fireworks**, snap **Polaroid souvenirs**, and grow a thriving carnival business.
- **Target Audience (`[STUDIO RULE]`):** Casual, simulator, tycoon, and cozy-3D players (ages 6–40+) on Web, Android App, and iOS App across **8 languages** (`en`, `id`, `ar` RTL, `es`, `fr`, `vi`, `hi`, `bn`).
- **Cover Art Brief for Larisha (`[STUDIO RULE]` — Owner-Made Still WebP Only):**
  - Claude Code **NEVER** calls `generate_thumbnail` or `set_thumbnail`.
  - **Recommended Composition:** Dramatic **50/50 Diagonal Split Transformation** — a gleaming brass-and-yellow pressure wand slices diagonally across the frame:
    - **Left (35%):** Storm-muted, cobwebbed, rusted roller coaster track & dark unlit Ferris wheel under overcast mist.
    - **Right (65%):** Blazing golden-hour sunset sky, sparkling neon-lit **Roller Coaster** mid-drop with cheering silhouettes, glowing **Giant Ferris Wheel**, spinning **Golden Carousel**, warm bunting lights, and a burst of golden fireworks!
    - **Typography:** Exact matching title **`SUNSET CARNIVAL`** (large warm gold-to-coral 3D extruded bevel with crisp dark outline, generous side padding) + ribbon badge **`THEME PARK REVIVAL`** underneath (matching the game title word-for-word per `CLAUDE.md`!).

---

## 2. Explicit 10-Beat Frame-by-Frame Storyboard (`0 s` to `Day 7`)

Every beat defines **Camera Framing**, **3D Visuals & Animation**, **Player Action**, **5-Beat Feedback (VFX/SFX/Haptics/HUD)**, and **Gate Served**.

### Beat 0 — Muted Feed Preview (`window.run('edit')`) & Instant Frame 1 Boot (`0.0–1.8 s`)
- **Edit Mode (`run('edit')`):** Smoothly orbits a living, pre-restored golden-hour showcase of `Sunset Carnival`: the 3-car Roller Coaster crests the lift hill and plunges down the banked drop, the 12-cabin Ferris Wheel rotates against volumetric sunset sun-shafts, the 8-horse Carousel bobs beneath chasing marquee bulbs, and bunting garlands ripple in the breeze. HUD completely hidden (`.ui.edit > * { display:none }`); zero state writes, zero input listeners.
- **Play Mode (`run('play')`):** **Zero blocking title screen, zero `5 MB` download progress bar, zero 4-card tutorial wall!** Within `<1.8 s` (procedural PBR textures bake in `<140 ms` locally), `captureAerial()` silently grabs the derelict aerial "Before" snapshot, and the player stands live in 1st-person right inside the rusty **Grand Ticket Arch** (`pos: (0, 1.65, 11.5)`, looking North across the soot-darkened Cobblestone Plaza toward the silent Carousel, unlit Ferris Wheel, and towering rusty Roller Coaster!).
- **Subtle Non-Blocking FTUE Ribbon:** One compact translucent bottom-center pill (`Drag left: Walk · Drag right: Look · Tap/Hold action button` — auto-fades 3 s after first movement/action; never covers the center screen).

### Beat 1 — First Debris Suction & Instant Tactile Hook (`1.8–35 s`) — *Clears `0-interaction`, `GAME_PLAY_30S`, `min_p50_secs: 40`*
- **Stage 1 (`clear` — "Clear Midway 0/10"):** 10 sculpted 3D derelict carnival debris props (`rusty prize crates`, `fallen striped pennant poles`, `crushed popcorn buckets`, `tangled marquee cables`) rest across the front plaza with subtle warm gold highlight pulses + floating golden bounce chevron on the nearest item.
- **Auto-Aim Magnet:** Crosshair turns warm gold (`hot`) whenever any debris sits within `7.5 m` & `16 deg` view cone.
- **5-Beat Feedback on Tap (`GRAB`):**
  1. `0 ms` Vacuum Suction Nozzle in right hand kicks forward with mechanical *whoomp* + haptic `'tap'`.
  2. `40 ms` Target prop lifts off the ground, wiggles elastically, and spiral-spins into the suction cone with trailing dust puff particles.
  3. `260 ms` Crisp marimba pop (ascending pentatonic scale `C5 -> D5 -> E5 -> G5 -> A5` across combos!) + `+1` radial ring pulse on top goal pill (`Clear Midway 1/10`).
  4. `320 ms` Nearest next prop pulses automatically; player completes all 10 props in `~25–35 s` -> celebratory chime + `"Midway Cleared!"` floating banner -> **seamless instant animated spin-swap** from Vacuum Nozzle to **Chrome Pressure Washer** (ZERO exit card!).

### Beat 2 — Stage 2: High-Craft Pressure-Washing (`0.5–4.5 min`) — *Clears `min_p75: 75` & `120 s` SPR*
- **Stage 2 (`wash` — "Power Clean Plaza", auto-finishes smoothly at `85%`!):**
  - **Surfaces:** Grand Cobblestone Plaza (4 tiled slabs), Carousel Stone Deck, Ticket Arch Base, Coaster Boarding Plaza, Ferris Promenade (`DirtSurface` GPU `RedFormat` shader at `6 cells/m`).
  - **Visual Magic:** Soot-black moss and mud (`mean_lum ~79`) peel away in **razor-crisp organic streaks** revealing sunlit cream-and-gold Mediterranean carnival cobblestones (`mean_lum ~152`, **`ΔLum +73`!**), PLUS a brief **wet glossy specular sheen (`uWetness` decay `1.8 s`)** glistening right behind the spray jet!
  - **Audio/Haptic Magic:** Pressurized water hiss plays continuously while held; a **procedural band-pass "Grime Crunch" noise layer** swells in pitch & volume *only* while dirty cells are actively stripped, paired with dynamic haptic rumble (`intensity: 0.25 + grimeRate * 0.35`).
  - **85% Auto-Finish Climax:** Reaching `85%` triggers a radial golden cleanliness shockwave across the remaining `15%`, swaps every spotless `DirtSurface` to lightweight single-read Lambert (`DirtSurface.simplify()`), restores perimeter trim/curbs to crisp cream stone, plays fanfare chord, and seamlessly spins-swaps the player's tool to the **Arc-Welder Torch**!

### Beat 3 — Stage 3: Weld & Bolt Rides + Stage 4: Spray-Paint Carnival (`4.5–7.5 min`) — *Drives `>300 s` Deep Session*
- **Stage 3 (`repair` — "Repair Rides 0/8"):**
  - **8 Sculpted Broken Targets:** `4` cracked/bent Roller Coaster track rail joints (glowing cracked orange stress marks), `2` tilted rusty Ferris Wheel gondolas hanging crookedly, and `2` tarnished broken Carousel horses tilted off their brass poles.
  - **Interaction:** Hold `WELD` (`0.65 s` golden conic-gradient progress ring around crosshair) -> **crackling blue-orange plasma arc + physics-bouncing orange weld sparks + illuminating dynamic point light + rhythmic anvil haptic ticks** -> at `100%`, the broken part **springs upright with elastic overshoot animation**, flashes glossy chrome/gold, bursts a starburst particle ring, and plays a crisp wrench-lock chime!
- **Stage 4 (`paint` — "Paint Attractions", `85%` auto-finish, 6 Carnival Palettes):**
  - Left-side compact vertical color palette (`Sunset Coral #ff5a5f`, `Royal Gold #ffb400`, `Electric Teal #18c2b4`, `Cotton Pink #ff7ac6`, `Cosmic Violet #8b5cf6`, `Mint Cream #34d399`) with clean color dot & localized tooltip.
  - Same GPU `DirtSurface` shader repaints the **Roller Coaster tubular track & station roof**, **Ferris Wheel rim & spokes**, **Carousel scalloped canopy**, and **Ticket Arch pillars** with swirling volumetric paint-mist particles and a brief lacquer sheen sweep!

### Beat 4 — Stage 5: Flip the Master Power Breaker (`7.5–8.5 min`) — *The Unforgettable Visual Climax!*
- **Target:** Vintage brass-and-crimson **Master Power Tower** right beside the central plaza, marked by a pulsing golden beacon & guide chevron (`PULL POWER`).
- **Choreographed 3.0 s Cascading Domino Power-Up Sequence (Player retains look control!):**
  - `0.0 s`: Giant red breaker handle slams down with heavy metallic *KA-CHUNK* + haptic `'thud'` + electric spark shower + sub-bass power hum swelling upward!
  - `0.2 s` (**Wave 1 — Entrance Arch**): Marquee bulbs (`InstancedMesh`) ignite sequentially left-to-right across `SUNSET CARNIVAL` in warm glowing gold!
  - `0.8 s` (**Wave 2 — Golden Carousel**): Canopy ring blooms warm amber; all 8 sculpted horses rise smoothly and begin their staggered sinusoidal gallop rotation as cheerful **vintage Calliope Organ music** fades in!
  - `1.4 s` (**Wave 3 — Giant Sunset Ferris Wheel**): Concentric neon rings pulse outward from hub to outer lattice rim; the 12 windowed gondolas begin turning gracefully against the golden sky!
  - `2.0 s` (**Wave 4 — Roller Coaster & Searchlights**): Twin angled sky searchlights ignite; Coaster station neon flashes green; the **3-car Roller Coaster train** launches with a celebratory air-horn & twin plaza confetti cannons!

### Beat 5 — Stage 6: Test-Ride the 3D Roller Coaster (`8.5–9.5 min`) — *Playable Signature Payoff!*
- **Guidance:** Golden bounce arrow guides the player to the glowing **Coaster Boarding Gate** (`BOARD`).
- **The 24-Second First-Person 3D Roller Coaster Experience (`src/coasterRide.js`):**
  1. **Boarding (`1.2 s`):** Smooth ease-in into Front Seat of Car #1 (sleek sculpted fiberglass nose cone, safety lap bar lowers smoothly into view, headlights ahead!).
  2. **Chain-Lift Climb (`6.5 s`):** Steady `3.2 m/s` ascent up the `14 m` steel lattice lift hill with rhythmic metallic **`clack-clack-clack`** audio & matching haptic clicks! Camera crests at `y = 14.5 m` giving a breathtaking panoramic view over the entire restored `Sunset Carnival`, Ferris Wheel, Carousel, and golden sunset horizon!
  3. **The Big Drop & Banked Thrills (`13.5 s`):** Gravity takes over (`g = 11.5`, acceleration up to `14.5 m/s`), dynamic FOV widens smoothly `70 -> 94 deg`, wind rush & rail rumble crescendo, banking roll leans comfortably up to `±0.52 rad` through: **Grand Sunset Drop -> Sweeping S-Curve around the Carousel -> 360° Banked Neon Helix Spiral -> Twin Airtime Bunny Hops -> On-Ride Camera Flashgate (freezes a fun coaster snapshot badge!)**! Player can swipe to look left/right AND tap **`CHEER!`** (triggers celebratory hands-up whoop + confetti burst + keeps `hadInput === true`!).
  4. **Station Brake & Exit (`2.5 s`):** Smooth magnetic brake deceleration (`whoosh-hiss`), lap bar raises, player steps smoothly onto the exit platform with `"Coaster Certified!"` toast!
- **Bonus Playable Ride #2 (Anytime after Power-On):** Walk to the **Giant Ferris Wheel Boarding Dock** (`BOARD`) for a serene `360°` scenic cabin ride lifting `18 m` into the sunset/starry sky — ultimate photo vantage point!

### Beat 6 — Stage 7: Grand Opening Ribbon Cut & Aerial `BEFORE | AFTER` Wipe (`9.5–10.5 min`)
- Walk to the **Grand Ticket Arch** -> hold/tap **`CUT`** with **Giant Golden Shears** -> red silk ribbon splits cleanly & flutters away -> confetti fountains erupt -> **Aerial Draggable `BEFORE | AFTER` Split-Screen Reveal** slides open (exact matching high-angle camera comparing the murky derelict Day-0 snapshot vs the glowing living sunset carnival!). Drag handle glides smoothly left/right with subtle sparkle shimmer; tap **`OPEN PARK!`** to launch Tycoon mode!

### Beat 7 — Thriving Carnival Tycoon & Smart Elevated Decorate Mode (`10.5–20+ min`)
- **Living Park Economy:**
  - Cheerful **articulated 3D guests** stream under the `SUNSET CARNIVAL` arch (paying entry tickets with floating `+$15` golden popups), walk with bouncy limb cycles, **queue and physically board the 3-car Roller Coaster train & Ferris Wheel cabins** (you watch them climb & throw hands up on drops!), visit **Cotton Candy / Popcorn / Balloon Stalls**, sit on benches, and boost passive revenue.
  - **Smart Elevated Decorate Camera (`DECOR` button):** Smooth `0.45 s` cubic camera lift to an elevated 3/4 view (`y = 9.5 m`, pitched `-38 deg`) so placing any of the **10 Carnival Props** (`\$25–\$140`: Striped Umbrellas, Vintage Benches, Cypress/Palm Trees, Flower Archways, Wrought-Iron Lamps, Cotton Candy Cart, Popcorn Cart, Helium Balloon Cluster, Golden Fountain, Interactive **Firework Mortar**) with a translucent green/red placement ghost is effortless on a `360×780` phone!
  - **3×3 Upgrade Shop (`SHOP` button, `\$3,650` total):**
    1. `Coaster Thrill & Speed` (`\$200 / \$450 / \$800`) — faster coaster dispatch, extra neon trim, higher ticket tips!
    2. `Midway Snack Stalls` (`\$150 / \$350 / \$700`) — builds & upgrades the animated **Cotton Candy Pavilion** (Lv1), **Popcorn Kettle Booth** (Lv2), and **Golden Churro & Ice Cream Parlor** (Lv3)!
    3. `VIP Arch & Capacity` (`\$100 / \$300 / \$600`) — raises guest capacity up to `20` active visitors & increases ticket fee `\$12 -> \$27`!

### Beat 8 — Night + Live 3D Fireworks Mode & Polaroid 2:3 Photo Share
- **Night & Fireworks Toggle (`NIGHT` button):** Smooth `2.0 s` dusk transition -> deep indigo-violet starry sky (`500` twinkling stars), `180` chasing neon marquee bulbs (`1 InstancedMesh`) ignite with selective `UnrealBloomPass` glow, Ferris wheel spokes pulse rainbow-gold, twin sky searchlights sweep overhead, and **real 3D bursting multi-color fireworks** launch every `3.5 s` (plus on-demand launch when player taps any placed **Firework Mortar**!) while guests stop and clap upward!
- **Polaroid Photo Mode (`PHOTO` button):** Hides HUD cleanly, lets player toggle **1st-Person vs Elevated Drone Angle** and **Day vs Night Fireworks**, tap **`SNAP`** -> crisp shutter flash + camera click -> tilted `-2 deg` white-framed **2:3 Polaroid Card** stamped `🎡 SUNSET CARNIVAL · ★ 4.8` -> one-tap **`SHARE`** triggers `lib.share({ image, title, text })` (recreating *Abandoned Waterpark*'s `3x` viral share engine!).

### Beat 9 — Weekly Speedrun Mode, Daily Return Vault & World 2 LiveOps Hook (`D1–D30`)
- **Weekly Speedrun Mode (`SPEEDRUN` button in compact Top-Left Menu):** Starts a clean separate timed restoration run (`clear -> wash -> weld -> paint -> power`, timer stops the instant the Master Power Breaker flips!) without touching the player's saved Tycoon park! Submits **pure single-park score** `10000 - deciseconds` (`sort_ascending: false`, Monday `00:00 UTC` weekly cycle) — **ZERO dual-park packing dropout bug!**
- **Daily Return Vault (`VAULT` badge):** Unlocked every `16 h` (or next UTC calendar day) -> animated treasure chest bursts open -> grants **`2x` Golden Ticket Rush for `5 minutes`** + escalating **7-Day Streak** bonus cash (`\$250` -> `\$1,500`) & exclusive **Golden Starlight Paint Palette** on Day 7 -> directly feeds `OWNED_RETURN_D1_7_5_MINUTES` (`\$5–\$30` ad passback tiers `[SEEN]`)!
- **3 Daily Carnival Tasks (`YYYYMMDD` seed):** e.g., *"Ride the Coaster 2×"*, *"Launch 3 Fireworks"*, *"Earn \$500 from Guests"* -> instant cash + confetti pop!
- **Map / World 2 Teaser (`MAP` button):** Displays `SUNSET CARNIVAL (Active)` + locked preview card **`❄️ FROSTBITE CARNIVAL — BIG UPDATE V1 (Coming Soon)`** with `save.p2` schema reserved and ready to flip live post-25K/50K plays for `update_recency_boost`!

---

## 3. AAA Visual Direction, Sculpted 3D Geometry & Procedural PBR Pipeline

> [!IMPORTANT]
> **Strict `CLAUDE.md` Game Quality Standard Compliance:**
> - **ZERO generic primitive boxes** for hero landmarks or stalls! Every major structure MUST combine chamfered bases, `LatheGeometry` moldings/finials, beveled rails, trusses, canopies, or trim accents.
> - **ZERO external `.glb` or `5 MB` CDN waits:** Every texture and reflection map is generated locally on startup in `<140 ms` via `src/proceduralPBR.js`, yielding **`<1.8 s` TTFI** with cohesive Pixar/Nintendo Stylized-Sunlit AAA charm!
> - **Glare & Contrast Budget:** Derelict `mean_lum ~78–88`, Restored Sunset `mean_lum ~148–160` (**`ΔLum >= +65`**!), Night Fireworks `mean_lum ~95–110`, near-white glare (`>240`) strictly **`<4.0%`** across ALL gameplay frames!

### 3.1 Color & Lighting Palette

| State | Sky Gradient (Zenith -> Horizon) | Key Light (Sun/Moon) | Hemisphere Fill | Fog | Mood |
|---|---|---|---|---|---|
| **Derelict (Stages 1–2)** | Desaturated slate `#6c7885` -> misty olive `#9aa09a` | Cool hazy `#d8d4c8` (`int 1.25`) | `#b8c4cc` / `#4b4a3d` (`int 0.85`) | `#9da6a4` (`26..95`) | Overcast, dusty, quiet nostalgia |
| **Revived Sunset (Stages 5–7 Day)** | Warm azure `#2e7ec9` -> peach-gold `#ffbc75` | Golden-hour `#ffd39c` (`int 2.1`, `pos (18, 22, 14)`) | `#a8d8ff` / `#7a4d3a` (`int 1.05`) | `#f5cda0` (`42..145`) | Luminous sunlit California/Mediterranean carnival |
| **Neon Night & Fireworks** | Deep indigo `#080e28` -> royal twilight `#1c1a4a` | Cool moonlight `#8fb0ff` (`int 0.45`) + warm plaza ambient glow | `#324482` / `#1b1430` (`int 0.42`) | `#121838` (`38..140`) | Velvet night sky making neon bulbs & fireworks pop! |

### 3.2 Sculpted 3D Architecture Spec (World 1: `SUNSET CARNIVAL`, `34 m × 28 m` Compact Showcase Deck)

| Landmark | Exact Sculpted 3D Construction (`[DESIGN CHOICE]`) | Material & Batching Strategy |
|---|---|---|
| **Grand Ticket Arch** (`z = +13.5`) | Twin fluted `LatheGeometry` Art-Deco pillars with brass base pedestals & glowing finial globes + curved steel truss header + scalloped gold trim + crisp `512×128` `CanvasTexture` `SUNSET CARNIVAL` illuminated marquee sign + `28` chasing bulbs (`InstancedMesh`) + animated crimson silk ribbon with golden bow | `MeshStandardMaterial` (metallic brass `m:0.75, r:0.28`) + `DirtSurface` paintable pillars + `staticMerge` |
| **Dual-Rail 3D Roller Coaster** (North & East perimeter, `~105 m` closed loop) | Closed smooth `CatmullRomCurve3` (`260` segments) generating: **2 parallel tubular steel running rails** (`r = 0.08 m`, gauge `0.9 m`) + **1 central spine tube** (`r = 0.14 m`) + **wooden/steel cross-ties every `1.1 m`** + **A-frame lattice support pylons** anchored solidly to stone footings + **Victorian Wooden Boarding Station** with scalloped roof, entry turnstile, & glowing `BOARD` arch + **3 articulated contoured Coaster Cars** (glossy fiberglass nose, padded seats, lowering lap bar, dual warm headlights, trailing speed-spark emitter!) | Static rails/ties/pylons baked via `staticMerge` into `<= 3` draw calls; track rails painted via `DirtSurface`; 3 cars move smoothly along arc-length spline |
| **Giant 12-Cabin Sunset Ferris Wheel** (`x = -11.5, z = -6.0`, height `19 m`) | Heavy twin A-frame riveted steel legs + central ornamental starburst brass hub (`LatheGeometry`) + **double concentric lattice wheel rims (`r = 7.2 m`, `12` spokes)** + **`12` colorful retro-curved windowed panoramic gondolas** (counter-rotated every frame so floors stay perfectly horizontal with gentle pendulum sway!) + `72` radial chasing neon bulbs (`InstancedMesh`) + elevated wooden boarding deck with railings | Wheel spokes/rims `DirtSurface` paintable; gondolas & bulbs instanced/grouped (`<= 5` draw calls total!) |
| **8-Horse Golden Carousel** (`x = +1.0, z = -2.5`, radius `4.2 m`) | Raised chamfered circular stone stage (washable `DirtSurface`) + central mirrored octagonal column + **16-facet scalloped red-and-cream circus tent canopy** topped with a spinning golden crown finial + **`8` sculpted multi-part carousel horses** (arched neck, head, flowing mane, saddle, 4 angled legs, tail on gleaming brass poles bobbing in staggered sine waves!) + `48` canopy rim bulbs (`InstancedMesh`) | Canopy `DirtSurface` paintable; horse sub-meshes share 4 glossy `MeshStandardMaterial`s |
| **Master Power Tower** (`x = -6.5, z = +5.2`) | Vintage steampunk-carnival riveted cast-iron control pedestal + glowing analog voltage gauge (`CanvasTexture` needle climbs `0% -> 100%` on flip!) + giant crimson double-throw breaker lever + overhead ceramic insulator coils with electric blue arc animation | `MeshStandardMaterial` brass/iron + dynamic arc `Line` |
| **Animated Midway Stalls** (`Cotton Candy`, `Popcorn`, `Balloon`) | Scalloped striped awnings + wooden counters with warm under-counter glow + **spinning stainless cotton candy bowl puffing pink cloud particles**, **glass popcorn dome with bouncing yellow kernels**, and **clustered glossy latex balloons bobbing on thin strings** | Shared procedural striped awning PBR + animated sub-groups |
| **Sky Dome & Sun Shafts** | **`SphereGeometry(180, 32, 16)`** (`>4×` park radius — mathematically prevents *Waterpark*'s `r=75` fly-in clipping bug!) with custom procedural sunset-to-starry gradient texture + 3 soft angled volumetric sun-shaft planes (`AdditiveBlending`, depthWrite false) behind the Ferris wheel + `500` twinkling star `Points` | `2` draw calls total |

### 3.3 Locally Baked Procedural PBR Textures (`src/proceduralPBR.js`, `<140 ms` Startup, `0 MB` Download)

Generates `10` cohesive, tileable `512×512` `CanvasTexture` sets (`SRGBColorSpace` for albedo, linear for roughness/bump) with zero network latency:
1. `tex_plaza_cobble` (+ bump/roughness) — warm cream-terracotta Mediterranean carnival stone pavers with subtle mortar lines & specular stone grit.
2. `tex_grime_soot` — layered organic moss, weathered soot, rain streaks & high-frequency luminance noise (powers the organic jagged peel edge in `DirtSurface`!).
3. `tex_carnival_stripe` — crisp vintage coral/cream & teal/gold scalloped awning canvas weave.
4. `tex_wood_deck` (+ bump) — warm brushed honey-oak boardwalk planks with bolt heads.
5. `tex_rust_steel` — weathered oxidized coaster steel (used as the "before" grime layer on rails/Ferris/arch before painting!).
6. `tex_star_tile` — ornamental carousel platform mosaic with golden sunburst compass inlay.
7. `tex_marquee_glow` — soft radial warm halo for bulbs, lamp lanterns, and firework cores.
8. `tex_water_drop` — soft crisp droplet/foam sprite for pressure washer jet, bubbles, and steam.
9. `tex_sky_sunset` — seamless panoramic warm azure -> peach -> golden-hour horizon gradient with painted cumulus cloud silhouettes.
10. **Procedural PMREM Sunset EnvMap (`THREE.PMREMGenerator`):** Baked once from a tiny `64×32` procedural sky-dome scene in `<15 ms`, giving realistic warm sunset reflections on brass carousel poles, chrome coaster rails, glossy fiberglass cars, and wet cleaned cobblestones!

### 3.4 Three-Tier Adaptive Rendering & Post-Processing (`src/postFX.js` + `src/performance.js`)

| Tier | Auto-Detected Profile | Shadows | Post-Processing | DPR Cap / Floor | Target FPS |
|---|---|---|---|---|---|
| **`HIGH`** | Desktop or High-End Mobile (`RAM > 4 GB`, `cores > 4`) | `PCFSoftShadowMap` (`1024×1024`, tight `42 m` frustum) | `ACESFilmicToneMapping` + selective **`UnrealBloomPass`** (`threshold 0.86`, `strength 0.42`, `radius 0.55`) | `1.25` -> min `0.85` | `60 FPS` |
| **`MID`** (Default Mobile) | Standard Smartphones | `PCFSoftShadowMap` (`512×512`) OR baked contact shadows if `<50 FPS` | `ACESFilmicToneMapping` + additive glow halos (no multi-pass bloom overhead if GPU throttles) | `1.00` -> min `0.75` | `60 FPS` |
| **`LOW`** (Low-End Android) | `deviceMemory <= 4` OR `hardwareConcurrency <= 4` OR sustained `<46 FPS` | Baked soft radial contact shadow decals (0 shadow-map pass!) | Standard `ACESFilmicToneMapping`, AA off, anisotropy `1` | `0.90` -> min `0.65` | `50–60 FPS` |

- **Hysteresis Rule (`src/performance.js`):** Ignores background-tab frame gaps (`>250 ms`); steps down DPR `-0.1` (and drops `UnrealBloomPass` first before reducing resolution!) only after `2.2 s` sustained `<46 FPS`; steps back up `+0.05` only after `12 s` sustained `>=57 FPS`.

---

## 4. Whole-Game 5-Layer Living Animation Choreography Spec

> [!IMPORTANT]
> **Zero Static Frames Rule (Owner Directive):** Every single screen in `Sunset Carnival` must exhibit unmistakable, smooth, alive motion—from frame 1 in derelict mode through the neon fireworks climax!

| Layer | Animated Systems | Motion Curves, Frequencies & Performance Budget |
|---|---|---|
| **1. Living Environment (`src/ambientAnim.js`)** | • **Draped Pennant Bunting Garlands** strung across arch & midway<br>• **Trees & Flowerbeds** (cypress, palms, marigolds)<br>• **Atmospheric Particles** (golden dust motes in derelict -> rising iridescent soap bubbles & floating balloons in revived)<br>• **Horizon Clouds, Volumetric Sun Shafts, Day Seagulls & Night Twin Searchlights + Twinkling Stars** | • Bunting triangles ripple via shared sine-wave phase (`0.14 rad`, `2.4 Hz`) in 1 `InstancedMesh`<br>• Trees sway multi-frequency (`sin(t*1.1 + x) * 0.022`)<br>• Pooled `140` ambient `Points` sprites (`1` draw call)<br>• Searchlight cones (`AdditiveBlending`) sweep smoothly `±32 deg` at `0.35 Hz` at night |
| **2. 1st-Person Tool Rig & 5-Beat VFX (`src/toolRig.js`)** | • **Idle Breathing & Walk Bob** (`sin(t*2.1)*0.008`, `bob*5.5`)<br>• **Animated 0.32 s Spin-Swap** when switching stages (`Vacuum -> Pressure Washer -> Arc-Welder -> Paint Sprayer -> Golden Shears`)<br>• **Washer:** Rotating nozzle tip + pulsing helical water beam + `90` splash droplets + **`uWetness` glistening trail** on cleaned tiles<br>• **Welder:** Flickering plasma arc + `60` gravity-bouncing orange sparks + pulsing point light + **elastic spring-overshoot (`1 + sin(k*PI)*0.22`) snap-upright** on repaired rides!<br>• **Paint Sprayer:** Swirling tinted cone mist + sparkle burst<br>• **Shears:** Snipping blade animation + twin fluttering ribbon halves | • Zero per-frame GPU buffer upload when `activeParticles === 0` (`activeParticles` guard!)<br>• Every tool action triggers 5-beat cadence: anticipation (`0 ms`) -> impact/particle burst (`40 ms`) -> elastic reaction (`120 ms`) -> chime + haptic (`160 ms`) -> HUD pill spring pop (`220 ms`) |
| **3. Cascading Power-Up, Continuous Hero Rides & Stalls (`coasterTrack.js`, `ferrisWheel.js`, `carousel.js`, `stalls.js`, `nightFireworks.js`)** | • **3.0 s 4-Wave Domino Power-Up** (lever -> arch -> carousel -> Ferris -> searchlights + coaster launch)<br>• **3-Car Articulated Coaster Train** running continuously along `105 m` spline (plus 1st-person front-seat ride with dynamic FOV & banking!)<br>• **12-Cabin Ferris Wheel** continuous `0.18 rad/s` spin with horizontal counter-leveled swaying cabins<br>• **8-Horse Golden Carousel** continuous `0.55 rad/s` spin + staggered `±0.28 m` gallop bobbing<br>• **180 Chasing Marquee Bulbs** (`1 InstancedMesh`, traveling wave color/emissive update)<br>• **Animated Stalls:** Spinning cotton candy puffing pink wisps, popping popcorn kernels, bobbing helium balloons<br>• **Live 3D Night Fireworks:** Rising rocket streak -> spherical multi-color sparkle burst -> trailing gravity crackle (`180` pooled `Points` + brief sky flash light every `3.5 s` or on Mortar tap!) | • All `180` marquee bulbs = **1 `InstancedMesh` draw call** (`instanceColor` wave update)<br>• Fireworks pooled (`1` `Points` draw call, zero GC allocation)<br>• Coaster train advances via pure arc-length physics (`stepCoaster()`) so every car stays locked smoothly to rails with zero jitter! |
| **4. Expressive Articulated Visitors (`src/visitors.js`)** | • Multi-part stylized characters (head, hair/cap, torso, left/right swinging arms & legs, optional held balloon or cotton candy!)<br>• **State machine:** `enter` (jump-wave under arch!) -> `stroll` (bouncy walk cycle `sin(step)*0.45 rad` arms/legs, Liang-Barsky obstacle routing) -> `queue_coaster` -> **`ride_coaster`** (physically seated in coaster cars throwing both arms UP on the drop!) -> `ride_ferris` (seated inside moving cabins!) -> `snack` -> `watch_fireworks` (turn skyward & clap!) -> `exit` | • Max `20` active visitors, shared geometries & cached palette materials (`<= 12` draw calls or instanced limb batches)<br>• Zero sliding-T-pose statues! |
| **5. Cinematic UI & Camera Motion (`hud.js`, `photoReveal.js`)** | • Smooth cubic ease (`0.45 s`) between **1st-Person <-> Smart Elevated Decor/Photo Camera**<br>• Elastic pop-in HUD badges (`scale 0.8 -> 1.08 -> 1.0`), floating `+$15` coin arcs<br>• Shutter flash + physical Polaroid drop-in (`rotate(-2deg)`)<br>• Draggable `BEFORE | AFTER` glowing white handle shimmer<br>• Daily Vault animated chest lid swing + 24-coin radial fountain | • Pure GPU-composited CSS (`transform` & `opacity` only — zero layout thrash!) |

---

## 5. Modular 24-File Code Architecture & Critical Reference Patterns

### 5.1 Directory & Module Map (`prototypes/sunset-carnival/`)

```text
prototypes/sunset-carnival/
├── plan.md                      # This Master Blueprint
├── index.html                   # Responsive clamp() CSS + vendored Three.js r158+
├── game.js                      # Boot (<1.8s), RAF loop, Edit/Play/Speedrun, window.__sc debug hook
├── game_config.json             # Live tunable params + leaderboard sort_ascending:false + capabilities.needs:{haptics:"optional"}
├── vendor/                      # Offline vendored three.min.js + EffectComposer/UnrealBloomPass (zero CDN failure!)
├── src/
│   ├── three.js                 # Lazy THREE Proxy + ensureThree() local/fallback guard
│   ├── proceduralPBR.js         # 10 local 512x512 Albedo/Normal/Roughness CanvasTextures + PMREM Sunset EnvMap (<140ms)
│   ├── postFX.js                # 3-Tier ACESFilmic + Adaptive UnrealBloomPass + Volumetric Sun Shafts
│   ├── performance.js           # Device tier detector + hysteretic AdaptiveResolution (DPR 0.9/1.0/1.25 -> 0.65)
│   ├── staticMerge.js           # Automatic static BufferGeometry merger per material/attribute signature
│   ├── dirtGrid.js              # Pure 6-cell/m grime grid + continuous sprayLine() (unit tested)
│   ├── dirtSurface.js           # GPU DataTexture(RedFormat) + organic grime + wet-sheen uniform + simplify()
│   ├── parks.js                 # Pure Park 1 (Sunset Carnival) + reserved Park 2 (Frostbite Carnival) & save.p2 helpers
│   ├── world.js                 # Sculpted plaza, Ticket Arch, Power Tower, perimeter, sky dome (r=180), restoreTrim()
│   ├── coasterTrack.js          # Dual tubular steel rails, cross-ties, A-frame pylons, station, 3-car articulated train
│   ├── coasterRide.js           # Pure arc-length roller coaster physics + chain-lift + banking roll (unit tested)
│   ├── ferrisWheel.js           # Giant 12-cabin lattice Ferris wheel + counter-leveled gondolas + 1st-person ride
│   ├── carousel.js              # 8-horse golden carousel + scalloped canopy + staggered gallop bobbing
│   ├── stalls.js                # Animated Cotton Candy, Popcorn Kettle, & Helium Balloon midway booths
│   ├── ambientAnim.js           # Wind-rippling bunting garlands, swaying trees, sun-motes/bubbles/balloons, clouds, gulls
│   ├── nightFireworks.js        # Dusk/Night lerping, 500 stars, 180 InstancedMesh chasing marquee bulbs, 3D fireworks, searchlights
│   ├── input.js                 # 4-mode reuse-safe & blur/visibility-safe dual-zone touch + keyboard/mouse + labeled action button
│   ├── playerMotion.js          # Pure joystick deadzone, yaw/pitch clamp, AABB collision push-out (unit tested)
│   ├── progression.js           # Pure 7-stage state machine (clear->wash->repair->paint->power->testride->open->done), 85% auto-finish
│   ├── props.js                 # 10 debris props, 8 repairable ride joints/gondolas/horses, power lever, bounce chevron
│   ├── toolRig.js               # Animated 1st-person 5-tool rig (Vacuum, Washer, Welder, Paint Sprayer, Shears) + VFX particles
│   ├── economy.js               # Pure tycoon economy, 10 decor prices, 3x3 upgrades, 1-5★ rating, Liang-Barsky routing (unit tested)
│   ├── decorations.js           # 10 sculpted decor builders + Smart Elevated Camera ghost placement
│   ├── visitors.js              # Articulated animated guests walking, queuing, boarding Coaster & Ferris Wheel, clapping fireworks
│   ├── retention.js             # Pure Daily Return Vault (16h / 2x Golden Rush 5m), 7-Day Streak, 3 Daily Tasks (YYYYMMDD)
│   ├── speedrun.js              # Pure Weekly Speedrun timer + single-park score (10000 - ds) + Monday UTC reset (unit tested)
│   ├── photoReveal.js           # Aerial Before/After draggable split wipe + Polaroid 2:3 capture + lib.share({ image, title, text })
│   ├── hud.js                   # Labeled responsive HUD, max 2-line hint banner, edge guide arrow, WHAT'S NEW / Map / Shop / LB modals
│   ├── i18n.js                  # Complete 8-language dictionary (en, id, ar RTL, es, fr, vi, hi, bn)
│   └── audio.js                 # Procedural Web Audio (Washer + Grime Crunch, Welder, Paint, Calliope Organ, Chain-Lift, Fireworks, Crowd)
└── tests/                       # 10 pure Node ESM unit test suites (ALL must pass 100%)
    ├── dirtGrid.test.mjs
    ├── playerMotion.test.mjs
    ├── progression.test.mjs
    ├── coasterRide.test.mjs     # Asserts monotonic lift/drop clearance, zero self-intersection, safe bank angles
    ├── economy.test.mjs
    ├── retention.test.mjs
    ├── speedrun.test.mjs        # Asserts pure single-park score ordering & Monday 00:00 UTC week key
    ├── performance.test.mjs
    ├── parks.test.mjs           # Asserts save.p2 backward compatibility & bounding-box non-clipping
    └── i18n.test.mjs            # Asserts 0 missing translation keys across all 8 languages
```

### 5.2 Critical Reference Code Patterns (Claude Code Must Implement Verbatim)

#### A. Zero-Bug 4-Mode Touch Input (`src/input.js` — Permanently Eliminates Both Proven *Waterpark* Bugs!)
```js
export class Input {
  _releasePointer(id) {
    const p = this.pointers.get(id);
    if (!p) return;
    this.pointers.delete(id);
    if (p.role === 'stick') {
      this.move.x = 0; this.move.y = 0;
      this.stickBase.style.display = 'none';
    }
    if (p.role === 'action') {
      this.actionTouch = false;
      this.actionBtn.classList.remove('on');
    }
    if (p.role === 'mouse') this.actionMouse = false;
  }

  _down(e) {
    e.preventDefault();
    this._gesture();
    // MANDATORY: purge stale pointerId BEFORE registering new role (prevents Android lost-lift reuse stuck bug!)
    if (this.pointers.has(e.pointerId)) this._releasePointer(e.pointerId);
    const r = this.actionBtn.getBoundingClientRect();
    const onBtn = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    let role;
    if (onBtn) { role = 'action'; this.actionTouch = true; this.presses++; this.actionBtn.classList.add('on'); }
    else if (e.pointerType === 'mouse') { role = 'mouse'; this.actionMouse = true; this.presses++; }
    else if (e.clientX < window.innerWidth * 0.5) {
      role = 'stick';
      this.stickBase.style.display = 'block';
      this.stickBase.style.transform = `translate(${e.clientX - 72}px, ${e.clientY - 72}px)`;
      this.stickKnob.style.transform = 'translate(0px, 0px)';
    } else role = 'look';
    this.pointers.set(e.pointerId, { role, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY });
  }

  clearAll() {
    for (const id of [...this.pointers.keys()]) this._releasePointer(id);
    this.keys.clear();
    this.actionKey = false; this.actionMouse = false; this.actionTouch = false;
    this.actionBtn.classList.remove('on');
    this.move.x = 0; this.move.y = 0;
    this.stickBase.style.display = 'none';
  }
}
// Bind clearAll() to BOTH window 'blur' AND document 'visibilitychange' (when document.hidden === true)!
```

#### B. GPU `DirtSurface` with Organic Peel + Fresh Wet-Sheen + `simplify()` (`src/dirtSurface.js`)
```js
// Uses a 1-byte/cell THREE.DataTexture(RedFormat) for mask + a second 1-byte wetness channel (or RGFormat)
// Fragment injection perturbs mask threshold with grime luminance `n` for crisp organic peel edges,
// adds a brief golden-sky specular highlight where `wet > 0`, and decays wetness smoothly over 1.8s.
// Once grid.cleanCount === grid.w * grid.h and wetness === 0, simplify() swaps material to plain
// MeshLambertMaterial/MeshStandardMaterial — cutting 3 texture reads/pixel down to 1!
```

#### C. Pure Fair Weekly Speedrun Score (`src/speedrun.js` — Eliminates *Waterpark*'s Empty-Tab Bug!)
```js
export const MAX_DS = 9999; // 16:39.9 cap
export function encodeSpeedrunScore(seconds) {
  if (!(seconds > 0)) return 0;
  const ds = Math.round(seconds * 10);
  return ds >= MAX_DS ? 0 : 10000 - Math.max(1, ds); // Higher integer = faster completion (sort_ascending: false)
}
export function decodeSpeedrunScore(score) {
  const s = Math.floor(Number(score) || 0);
  if (s <= 0 || s >= 10000) return null;
  return (10000 - s) / 10; // exact seconds to 0.1s
}
// Zero dual-park high-digit biasing: every single runner ranks fairly in Top 100!
```

#### D. `game_config.json` Hard-Safe Platform Configuration
```json
{
  "washer": { "sprayPower": 4.2, "sprayRadius": 0.65, "range": 9.5 },
  "player": { "moveSpeed": 3.5, "lookSensitivity": 0.005 },
  "repair": { "holdSeconds": 0.65 },
  "paint": { "colors": ["#ff5a5f", "#ffb400", "#18c2b4", "#ff7ac6", "#8b5cf6", "#34d399"] },
  "quality": { "tier": "auto", "bloomStrength": 0.42, "bloomThreshold": 0.86 },
  "persistent_storage_config": {
    "leaderboard": { "sort_ascending": false }
  },
  "capabilities": {
    "needs": { "haptics": "optional" }
  }
}
```

---

## 6. Economy, Upgrades, Retention Kit & Backward-Compatible Save Schema

### 6.1 Tycoon Economy (`src/economy.js`)
- **Starting Cash on Grand Opening:** `START_CASH = 400`.
- **10 Sculpted Carnival Decorations (`MAX_DECOR = 45`, placed cleanly with Smart Elevated Camera):**
  - `umbrella` (`\$45`, tintable), `bench` (`\$35`), `cypress` (`\$60`), `palm` (`\$90`), `flower_arch` (`\$75`), `lantern_lamp` (`\$40`, glows at night!), `balloon_cluster` (`\$30`, bobbing interactive!), `cotton_cart` (`\$110`, animated!), `golden_fountain` (`\$140`, animated water jet!), `firework_mortar` (`\$120`, tap/night auto-launches 3D fireworks!).
- **3 Upgrades × 3 Levels (`\$3,650` total sink):**
  1. `coaster` (`Coaster Thrill`): `[\$200, \$450, \$800]` -> increases train speed, ride tip (`+\$8/rider`), and unlocks extra neon rail chases!
  2. `stalls` (`Midway Stalls`): `[\$150, \$350, \$700]` -> builds & upgrades animated Cotton Candy Pavilion (Lv1), Popcorn Kettle Booth (Lv2), & Golden Ice Cream Parlor (Lv3), raising guest `spendRate`!
  3. `vip` (`VIP Gate & Capacity`): `[\$100, \$300, \$600]` -> raises active guest cap (`6 -> 20`) and base entry fee (`\$12 -> \$27`)!
- **Park Rating (`1.0★` to `5.0★`):** `clamp(1 + decorCount * 0.20 + uniqueTypes * 0.35 + totalUpgradeLevels * 0.18, 1, 5)`.

### 6.2 Retention Kit (`src/retention.js`)
- **Daily Return Vault (`VAULT` button w/ pulsing gold badge when ready):**
  - Cooldown `16 h` OR next UTC calendar day (`YYYY-MM-DD`).
  - Rewards: **`2x` Golden Ticket Rush for `5:00` minutes** (golden HUD aura + double guest tips!) + **7-Day Streak** cash (`\$250`, `\$350`, `\$500`, `\$650`, `\$850`, `\$1,100`, `\$1,500 + Exclusive Starlight Gold Paint Swatch`).
- **3 Daily Carnival Tasks (`YYYYMMDD` deterministic seed):** Rotating mix of restoration/tycoon/ride/firework goals (`\$150–\$300` bonus each).

### 6.3 Versioned Save Schema (`lib.saveUserGameState`, Forward-Ready for `World 2: Frostbite Carnival`)
```json
{
  "v": 1,
  "park": 1,
  "stage": "done",
  "opened": true,
  "night": false,
  "eco": { "cash": 1240, "earned": 4820, "up": { "coaster": 2, "stalls": 1, "vip": 2 } },
  "paint": ["#ff5a5f", "#ffb400", "#18c2b4", "#ff7ac6"],
  "decor": [{ "t": "firework_mortar", "x": 6.4, "z": 4.2, "r": 0.0, "c": null }],
  "speedrun": { "weekKey": "2026-W49", "bestSec": 342.4 },
  "retention": { "lastVaultDate": "2026-12-02", "streak": 2, "tasksDate": "20261202", "tasksDone": [0] },
  "p2": null
}
```
*(When World 2 `Frostbite Carnival` ships in Big Update V1, `p2` populates cleanly with zero migration loss for existing players!)*

---

## 7. 8-Language i18n & Responsive Safe-Zone UI Spec

- **Supported Languages (`src/i18n.js`):** Auto-detects `navigator.language` with manual switcher in compact top-left drawer:
  - `en` (English), `id` (Bahasa Indonesia), `ar` (Arabic — full `dir="rtl"` mirrored HUD & modals!), `es` (Español), `fr` (Français), `vi` (Tiếng Việt), `hi` (हिन्दी), `bn` (বাংলা).
  - Covers **100% of Astrocade's 5 curated `by_language` rows (`ar`, `en`, `es`, `fr`, `id`)** `[SEEN: CFG 1653160424]` + 3 high-growth mobile regions (`vi`, `hi`, `bn`).
- **Mandatory UI Craft Rules (`[STUDIO RULE]` — Zero *Waterpark* UI Defects):**
  1. **Zero hardcoded `720px` pixel rules!** Use `clamp()`, `min()`, `dvh`/`svh`, and `env(safe-area-inset-*)` so every element sits with `>= 12 px` outer padding on `360×640`, `360×780`, `720×1280`, and `1280×720`!
  2. **Localized 1–2 word text label on EVERY control button:**
     - Primary action circle: Icon + crisp bold label underneath (`GRAB`, `SPRAY`, `WELD`, `PAINT`, `POWER`, `BOARD`, `CUT`, `PLACE`, `CHEER`).
     - Side/Top controls (neatly grouped, `>= 44×44 px` touch targets, `>= 10 px` gap, never overlapping): `Shop`, `Decor`, `Night`, `Photo`, `Ride`, `Vault`, `Menu`, `? Hint`.
  3. **Max 2-Line Subtle Hint Toast:** Compact translucent dark glass pill (`rgba(14, 22, 38, 0.78)` with crisp white text) — NEVER a giant 7-line white box causing glare spikes!
  4. **Clear `edit` mode hide rule:** `.ui.edit > * { display: none !important; }`.

---

## 8. Procedural Web Audio Engine & 40-Point Haptics Spec (`src/audio.js`)

Unlocked cleanly on first user gesture, zero external `.mp3` downloads:
1. **Vacuum Suction (`clear`):** Pitch-swept bandpass whoosh + woody crate pop + ascending pentatonic marimba chime.
2. **Pressure Washer + Reactive Grime Crunch (`wash`):** Continuous high-pressure mist hiss (`2.4 kHz` bandpass noise) layered with a **reactive `750 Hz` resonant "grime crunch" oscillator/noise filter** whose gain scales dynamically ONLY while `removedDirt > 0`!
3. **Arc-Welder (`repair`):** Modulated `120 Hz` sawtooth buzz + stochastic high-frequency spark crackles + resonant metallic *CLANG-CHIME* when the ride part snaps upright!
4. **Paint Sprayer (`paint`):** Pressurized aerosol hiss + soft rattle shake on swatch change.
5. **Master Power Breaker (`power`):** Heavy mechanical clunk -> `50 Hz -> 220 Hz` generator turbine spin-up -> cascading arpeggiated marquee ignition chimes -> joyful **procedural 4-voice Vintage Carnival Calliope Organ** loop (gentle low volume `0.18` with instant mute toggle)!
6. **Roller Coaster Ride (`testride` & re-rides):** Authentic metallic **chain-lift `clack-clack-clack`** timed to climb speed -> whooshing wind noise scaling `v^2` -> joyous crowd *WHEEE!* chord on drops -> pneumatic brake hiss!
7. **Night Fireworks:** Rising whistle (`400 -> 1400 Hz`) -> punchy low-pass `65 Hz` sub-bass boom -> twinkling crackle bursts!
8. **Haptics (`lib.haptics` — optional capability only):** `40+` tuned micro-haptics (`tick` on buttons/swatches/welds, `tap` on pickups/snaps, `thud` on power breaker & fireworks, `success`/`victory` on stage clears & ribbon cut, gentle continuous rumble while spraying or riding the coaster).

---

## 9. Performance Budget, Automated Tests & Mandatory QA Gate

### 9.1 Hard Performance & Visual Budgets (`360×780` Mobile Target)
- **Boot to Live Interactive 3D (`TTFI`):** **`<= 1.8 s`** (offline vendored Three.js + `<140 ms` procedural PBR bake; `0` external asset fetches).
- **Bundle Size:** Bundled JS/HTML **`<= 280 KB`** (excluding vendored Three.js).
- **Render Budget:** Draw calls **`<= 55`**, Triangles **`<= 16,000`**, Textures **`<= 22`**, FPS **`60 FPS`** on mobile (`>= 40 FPS` optimal Astrocade `FEED_GAME_FPS` threshold).
- **Visual Quality & Contrast Budget (PIL Audit):**
  - Derelict -> Revived luminance contrast **`ΔLum >= +60`** (`~80 -> ~150+`).
  - Near-white glare (`>240`) strictly **`< 4.0%`** across all gameplay frames (and `< 6.0%` on modal frames).
  - **Zero clipping:** Sky dome `r = 180` never clips during aerial capture or coaster crest; zero track/platform/gondola geometry intersection.
- **Zero Errors:** `0` `console.error`, `0` `pageerrors`, `0` network 404s.

### 9.2 Mandatory Automated Verification Suite
1. **10 Pure Logic Unit Tests (`node --test tests/*.test.mjs`):** `10/10 PASS` (covering `dirtGrid`, `playerMotion`, `progression`, `coasterRide` physics & clearance, `economy`, `retention`, `speedrun`, `performance`, `parks` `save.p2`, and `i18n` 8-language parity).
2. **Astrocade Bundle & Repo CI Checks:**
   - `bash tools/ci-checks.sh prototypes/sunset-carnival/` -> PASS (`0` errors, `SEEN` gates green, no `THREE` touched at module import time).
   - `node tools/astrocade-bundle-test.js prototypes/sunset-carnival/` -> `started: true`, `errors: []`, `fail: []`.
3. **4-Mode Touch Audit (`lost-lift-tap.js` / `reuse` + `blur` + `visibilitychange`):**
   - **MUST prove `stuckAfterReuse === false`, `stuckForeverAfterReuseUp === false`, `stuckAfterBlur === false`, `stuckAfterHidden === false`** on `.action-btn` AND left floating joystick!
4. **Multi-Frame Animation Proof (Playwright `360×780`):**
   - Capture 2 frames `600 ms` apart in BOTH Derelict and Revived Night states and prove non-zero real-world motion (`bunting`, `carousel`, `ferrisWheel`, `coasterTrain`, `visitors`, `fireworks`) via pixel diff AND scene-object transform delta assertions!
5. **14 Mandatory Visual QA Screenshots (Saved to `production/qa/evidence/sunset-carnival/` and visually inspected by Claude Code!):**
   1. `01-edit-preview.jpg` (`run('edit')` clean showcase, zero HUD)
   2. `02-frame1-derelict.jpg` (`<1.8 s` instant 1st-person drop-in, labeled controls, zero blocking modal)
   3. `03-stage1-vacuum.jpg` (debris mid-suction + auto-aim crosshair)
   4. `04-stage2-wash-peel.jpg` (active pressure washer jet peeling soot into sunlit cobblestones + wet sheen)
   5. `05-stage3-weld-sparks.jpg` (arc-welder plasma + sparks fixing coaster rail / Ferris gondola)
   6. `06-stage4-paint.jpg` (spray-painting coaster & Ferris wheel with 6-color palette)
   7. `07-stage5-power-cascade.jpg` (Master Power Breaker flipped -> neon marquee + rides igniting!)
   8. `08-stage6-coaster-ride.jpg` (1st-person 3D Roller Coaster plunging down the sunset drop!)
   9. `09-stage7-before-after.jpg` (Aerial draggable `BEFORE | AFTER` split-screen reveal)
   10. `10-tycoon-open-day.jpg` (Living sunlit carnival: guests walking/riding coaster & Ferris wheel, stalls, `$` + `★` HUD)
   11. `11-elevated-decorate.jpg` (Smart Elevated Camera placing a Firework Mortar with translucent ghost)
   12. `12-night-fireworks.jpg` (Starry night + glowing neon marquee/Ferris + exploding 3D fireworks + sweeping searchlights!)
   13. `13-polaroid-share.jpg` (2:3 tilted Polaroid share preview card)
   14. `14-arabic-rtl-and-360x640.jpg` (Arabic `dir="rtl"` layout + `360×640` short-phone fit & Daily Vault/Leaderboard modals)

---

## 10. Phased Claude Code Execution Roadmap (`M1 -> M2 -> M3 -> AAA Polish -> Draft Upload`)

| Milestone | Scope | Definition of Done (`[STUDIO RULE]`) |
|---|---|---|
| **M1 — Foundation, Procedural PBR & Core Wash/Weld Loop** | Vendor Three.js locally, build `index.html`, `proceduralPBR.js`, `postFX.js`, `performance.js`, `staticMerge.js`, `dirtGrid.js`, `dirtSurface.js` (wet sheen + `simplify()`), `input.js` (4-mode zero-bug touch), `playerMotion.js`, `world.js` (sculpted Arch + Plaza + Sky `r=180`), `props.js`, `toolRig.js` (Vacuum/Washer/Welder/Paint/Shears), `progression.js`, `audio.js` core. | Instant `<1.8 s` boot, `clear -> wash -> repair -> paint` playable end-to-end, `0` console errors, 4-mode `reuse`/`blur` touch PASS, unit tests for M1 green. |
| **M2 — Sculpted Hero Rides, 5-Layer Animations & Grand Opening** | Build `coasterTrack.js` (dual rails + ties + pylons + 3-car train), `coasterRide.js` (1st-person ride + chain-lift + banking), `ferrisWheel.js` (12 counter-leveled cabins + scenic ride), `carousel.js` (8 galloping horses), `stalls.js` (animated cotton candy/popcorn/balloons), `ambientAnim.js` (bunting/trees/bubbles/gulls), Master Power 3.0 s 4-wave cascade, Ribbon Cut + Aerial `BEFORE | AFTER` Wipe (`photoReveal.js`). | Both Roller Coaster & Ferris Wheel rideable 1st-person with zero clipping; continuous ride & ambient animations verified across frames; Before/After wipe smooth. |
| **M3 — Living Tycoon, Night Fireworks, Polaroid Share, Retention & 8 Languages** | Build `economy.js`, `decorations.js` (Smart Elevated Camera + 10 props), `visitors.js` (articulated guests riding Coaster & Ferris Wheel!), `nightFireworks.js` (`180` `InstancedMesh` marquee bulbs + 3D fireworks + searchlights), Polaroid `lib.share`, `speedrun.js` (Weekly Leaderboard), `retention.js` (Daily Vault `2x` Rush + 7-Day Streak + 3 Daily Tasks), `i18n.js` (8 languages incl. `ar` RTL), `parks.js` (`save.p2` Frostbite teaser), full `run('edit')` demo. | Full 10-beat loop playable (`8–12+ min`), `10/10` unit tests PASS, `lib.saveUserGameState` reload restores exact park/decor/upgrades/streak. |
| **M4 — AAA Visual/Animation Audit, QA Gate & Astrocade Draft Upload** | Run `tools/ci-checks.sh`, `tools/astrocade-bundle-test.js`, 4-mode `lost-lift-tap.js`, PIL glare/contrast audit, and inspect ALL **14 visual screenshots** (`360×780`, `360×640`, `ar` RTL) fixing every defect before PR merge. Upload as **Astrocade Draft** via MCP (`capabilities.needs: { haptics: "optional" }`, **NEVER** set thumbnail or publish until Larisha uploads her WebP cover and gives publish greenlight!). | `10/10` unit tests + CI green + `14/14` visual shots approved + `0` errors + `<= 55` draw calls + `60 FPS` mobile + Draft ID reported to Larisha. |
