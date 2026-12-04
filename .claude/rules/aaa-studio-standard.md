# AAA Studio Standard (MANDATORY — ALWAYS LOADED)

Owner rules (Larisha, 3 Dec 2026, 21:18-21:30 WIB): "semua joystick wajib presisi 1:1 arahnya, semua performa fps
wajib sangat lancar super mulus di semua device, tetap dengan kualitas visual super istimewa AAA maksimal"; "saat
panel terbuka & pemain tap area luar, itu artinya close panel, wajib ini"; "ftue spotlight tutorial yang fokus &
guideline atau yang selalu membimbing pemain itu juga wajib, dan harus spesial gitu loh, super interaktif edukatif
intuitif dll"; "pokoknya standar kurikulum studio game AAA top lah intinya"; "ilmu yang aku gak tau juga, demi super
istimewa secara keseluruhan game"; "metadata wajib relevan supaya algonya mudah dikenali"; "aku tuh gak suka visual game2ku generik" (23:13 WIB);
"energi kita hanya fokus ke game2 yang masih dapet traffic aja pokoknya" (23:13 WIB); "semua game2ku yang masih
private (kecuali jelly) harus selalu di red team sangat kritis mulai dari sekarang dan game2 baruku kedepan
seterusnya" (23:19 WIB).

This file is the one studio curriculum every game, update and review is held to. It sits on top of `CLAUDE.md`, the
Game Quality Standard, `.claude/rules/aaa-craft-kit.md` and `.claude/rules/astrocade-backend-evidence.md`, and
replaces none of them. Every item has a measurable pass check and the tool that enforces it; an item with no tool is
checked by the coordinator's 2x visual review and the touch playtest audit, and is reported `NOT ASSESSED` until it
is. Labels follow the evidence rule: `[SEEN]` (backend/runtime fact + source), `[STUDIO RULE]` (owner policy),
`[DESIGN CHOICE]`, `[INFERRED]` (craft knowledge, never an Astrocade gate), `[UNKNOWN]`.

Run all automated gates on a game: `node tools/feel-gates.js all prototypes/<game>` (joystick, perf, panel, ftue, findings, guidance, ghost) (plans in
`tools/gates/plans/<game>.json`), plus `node tools/ui-lint.js prototypes/<game>/` and
`node tools/metadata-check.js <list_my_games.json>`. Evidence lands in `production/qa/evidence/feel-gates/<game>/`.

## How to read a gate result

- `PASS` / `FAIL` / `N/A` / `NOT ASSESSED`. Anything unrun is `NOT ASSESSED`, never pass.
- The gates drive the game as a player does (real CDP touch at 360x780) and touch no game code: the harness
  (`tools/gates/common.js`) reads the three.js renderer, scene and camera through three's own `__THREE_DEVTOOLS__`
  hook, a lib stub with an empty save, and rAF timing.
- Software GL in the cloud is not a phone GPU: frame rates there are a proxy (main-thread time at 4x CPU), and the
  real-device FPS is `NOT ASSESSED` until measured on hardware (memory `real-gpu-fps-probe`).

## 1. Controls and feel

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| 1.1 | **Joystick 1:1.** The hero travels on screen in the direction the thumb drags, at every angle, also after the camera turns (no chase-camera spiral, no 4/8-way snap, no mirrored axis, no drift). | 24 angles (16 + 8 after a camera turn): on-screen travel within 5 deg of the thumb, at most one outlier; first-person games: ground travel within 5 deg (thumb up = forward). | `tools/joystick-check.js` | `[STUDIO RULE]` |
| 1.2 | Stick is analog with a radial dead zone (no axial dead zone that snaps diagonals), output rescaled from the dead-zone edge, speed grows with drag distance. | Dead zone 8-15% of the radius, no motion inside it, speed at half drag < speed at full drag. | joystick plan + `tools/mow-direction-test.js` pattern | `[INFERRED]` ([gamedeveloper.com: doing thumbstick dead zones right](https://www.gamedeveloper.com/disciplines/doing-thumbstick-dead-zones-right)) |
| 1.3 | Map the stick through the camera: world direction = camera right * x + camera ground-forward * (-y); when the camera tilts, correct for foreshortening so the screen angle (what the eye sees) matches. | 1.1 passes; the gate's `yawErr` vs `screenErr` columns show which mapping is wrong. | `tools/joystick-check.js` | `[DESIGN CHOICE]` |
| 1.4 | Floating stick: the ring appears under the thumb, never jumps; any pointerdown starts a fresh press (lost-lift `reuse` mode). | Touch audit 4 modes green. | `tools/touch-audit/`, `tools/live-play.js` | `[STUDIO RULE]` |
| 1.5 | Input response: a press acts within one frame; turn-to-face settles in <= 150 ms game time; taps during an animation are queued, never dropped. | Direction settle time logged by the joystick gate; touch audit. | joystick gate (log), touch audit | `[INFERRED]` |
| 1.6 | Game feel / juice: every player action has anticipation, impact (hit-stop 40-100 ms, squash-stretch, trauma-squared shake), follow-through and an audio sting; no action without feedback. | 2x visual review of a motion strip per action; kit `JuiceDirector` in use. | `tools/check-aaa-craft.mjs`, review | `[DESIGN CHOICE]` |
| 1.7 | Camera: the hero is always framed (look-ahead in the move direction, no wall clipping, collision pull-in), no motion-sickness moves (no roll, FOV punch <= 6 deg, eased cuts), camera beats never steal input. | Shots at corners of the level and after each beat; joystick gate "after camera turn" phase. | review, joystick gate | `[INFERRED]` |

## 2. Performance on every device

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| 2.1 | Stay in the platform's Optimal FPS band and above: `FEED_GAME_FPS` logs `fps`, `fpsMin`, `fpsStd`, `fpsP50`-`P99`; Optimal is 40+. | Real-device read of the draft: median frame <= 16.7 ms and < 5% frames > 20 ms. | memory `real-gpu-fps-probe` (Chrome on her ChromeOS) | `[SEEN: FEED_GAME_FPS, playbook §0.1]`; 60 FPS target `[STUDIO RULE]` |
| 2.2 | **Potato phone is the reference** (Larisha, 4 Dec 2026): main-thread time per frame at 10x CPU (low-end Android) p50 <= 16.7 ms, p95 <= 25 ms, zero gaps > 100 ms after 3 s; draw calls p95 <= 150, triangles p95 <= 200k, drawing buffer <= 360x780 at DPR 1.5 by the end. | Measured over 12 s of real play with the stick moving, DPR 2 screen. | `tools/perf-gate.js` (`.claude/rules/potato-perf.md`) | `[STUDIO RULE]` |
| 2.3 | DPR cap: renderer pixel ratio <= 2 (kit target 1.5); on the potato's DPR 2 screen the drawing buffer must come down to DPR 1.5 or less by the end of the run. | Pixel ratio and drawing buffer read at the first render and after the run. | `tools/perf-gate.js` | `[STUDIO RULE]` |
| 2.4 | Adaptive quality: a frame-time monitor steps tiers down on sustained slow frames (DPR, shadows, bloom, particle counts, draw distance) and back up with hysteresis; visuals at the top tier stay AAA. | Runtime tier drop seen under the slow run, or the code has a frame-time monitor + tier switch. | `tools/perf-gate.js`, kit `AdaptiveQuality` | `[STUDIO RULE]` |
| 2.5 | No hitches: shaders pre-warmed (`compileAsync` with everything visible), pooled effects, no per-frame allocation, instanced meshes, shared materials. | Long tasks counted by the perf gate; no frame > 50 ms after the first second of play. | `tools/perf-gate.js` (long tasks), `threejs-debug-profiler` | `[INFERRED]` ([Android vitals: slow and frozen frames](https://developer.android.com/topic/performance/vitals/render)) |
| 2.6 | Very fast first load, on the potato: title <= 2 s and interactive <= 5 s on Slow 4G (150 ms, 1.6 Mbps) at 10x CPU, bundled as the feed serves it. | Cold load in the perf gate; `tools/load-time.js` for the timeline. | `tools/perf-gate.js` | `[STUDIO RULE]` |

## 3. UI / UX

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| 3.1 | **Tap outside closes a panel.** With any panel, sheet or modal open, a tap on the dim outside it closes it, and that tap reaches nothing under it (no game press, no button). Close on the lift or swallow the following click so no ghost click lands on the game. | Each panel from each HUD button: gone within 0.9 s, the outside tap's pointerdown hit no canvas and fired no other button. | `tools/panel-close-check.js` | `[STUDIO RULE]` |
| 3.2 | HUD on the 8 px grid, equal safe-area margins, one pill height, text on every control, fits 8 languages at 360x640/780/412x915, zero visual defects. | 0 FAIL. | `tools/ui-lint.js` | `[STUDIO RULE]` |
| 3.3 | Tap targets >= 48 px (kit `.kit-btn`), never < 24 px. | ui-lint FAIL < 24, WARN < 44. | `tools/ui-lint.js` | `[STUDIO RULE]` |
| 3.4 | Readability and visual hierarchy: 60-30-10 value split (calm backdrop, mid play surface, brightest hero/targets/VFX); the goal reads at first sight; text contrast >= 3:1 (AA 4.5:1 for body text). | `checkValueHierarchy()`, contrast in ui-lint. | kit `render-preset.js`, `tools/ui-lint.js` | `[DESIGN CHOICE]` |
| 3.5 | One message at a time (merged toasts, priority queue), no toast over a control or the goal line. | Shots of a burst moment. | kit `ToastMerger`, review | `[DESIGN CHOICE]` |
| 3.6 | **No ghost touch** (Larisha, 4 Dec 2026). One press does one action: a long press (late lift after the lost-lift shim) or a button re-rendered under the finger never fires twice; a pause/resume drops any followed finger. | On every DOM button and one panel level deep, a long press acts no more often than a short tap. | `tools/ghost-check.js` (`feel-gates.js ghost`) | `[STUDIO RULE]` |

## 4. FTUE and always-on guidance

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| 4.1 | **Special spotlight FTUE.** A focused, interactive tutorial for a new player: the screen dims except a soft cutout on the current target, one concept per step, an icon plus a short sentence. | Tutorial layer shown with a spotlight and a labelled step. | `tools/ftue-check.js` | `[STUDIO RULE]` |
| 4.2 | Learn by doing: a step advances only on the real action (never tap-to-continue); each step is celebrated (sting, sparkle, short praise). | The first real action changes the step; a tap on empty space does not (`plan.ftueIdle`). | `tools/ftue-check.js` | `[STUDIO RULE]` |
| 4.3 | Skippable, saved, never repeats; re-teachable from Help. | Skip hides it within 1 s; reloaded save shows no tutorial. | `tools/ftue-check.js` | `[STUDIO RULE]` |
| 4.4 | Always-on guidance after the FTUE: one goal line that says what to do now, a guide arrow or trail from the hero to the goal, contextual hints when the player stalls (about 8-12 s idle). | A goal line or a scene guide object is present after the tutorial. | `tools/ftue-check.js` | `[STUDIO RULE]` + `[INFERRED]` (stall timer) |
| 4.5 | Onboarding psychology: first reward inside 10 s, first meaningful choice inside 60 s, never a wall of text, never fail in the first minute. | Touch playtest audit timeline. | touch audit, review | `[DESIGN CHOICE]` (myth list in the evidence rule: these are not backend gates) |
| 4.6 | **Stuck detector, solutions, hook map** (Larisha, 4 Dec 2026): goal line always visible; idle 6-12 s brings an animated, non-blocking hint that escalates and clears on action; every fail state shows why, the fix and a retry; first 10 s to D30 hook map in the plan. Scope: private games except Jelly, and every new game. | Goal, stuck hint within 12 s, animated, non-blocking, goal still visible, clears on action, fail screen with a solution. | `tools/guidance-check.js`, `docs/player-guidance-retention-standard.md` | `[STUDIO RULE]` |

## 5. Visuals, animation and VFX

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| 5.1 | No primitive look; authored silhouettes, shared material kit, cinematic lighting, tone mapping (exposure <= 0.96), selective bloom, MSAA. | 10-category visual scorecard >= 9 each. | `threejs-aaa-graphics-builder`, review | `[STUDIO RULE]` |
| 5.2 | Every interaction has layered VFX on the 5-beat timing (anticipation, impact, burst, trail, settle), pooled, inside the mobile budget. | Motion strips; perf gate. | `threejs-aaa-vfx-builder`, `tools/perf-gate.js` | `[DESIGN CHOICE]` |
| 5.3 | Characters never passive (idle fidgets, look-at, blinks, reactions); rigs within joint ranges, no clipping. | Pose sheet, review. | review | `[STUDIO RULE]` |
| 5.4 | Colour-blind safe: no meaning by red/green alone (shape, icon or label too); checked with a deuteranopia/protanopia filter. | Filtered screenshot pair per screen. | review | `[INFERRED]` ([Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/basic/)) |
| 5.5 | Eye comfort: no full-screen white flash, vignette <= 0.12, respect `prefers-reduced-motion`, no flashing above 3 per second. | Review; kit defaults. | kit, review | `[STUDIO RULE]` + `[INFERRED]` |
| 5.6 | **No generic look.** A signature art direction per game: its own palette (not the kit default), a hero silhouette readable as a black shape, one shape language (round, angular, chunky...), one material/lighting identity. No stock or default look: no unstyled primitives, default `MeshStandardMaterial` grey, default light rig, stock or system fonts, emoji as art, template HUD chrome, or VFX copied unchanged from another game. | Five-question check on the 360x780 shots, every answer yes: (1) cover the title: can you still tell which of her games this is? (2) does the hero read as a black silhouette? (3) palette is 3-5 named colours stated in the plan, not the kit default? (4) HUD/fonts/icons styled for this game's world, no system font or emoji? (5) each VFX tinted and shaped for this game? Any "no" blocks ready. | review (coordinator 2x visual review), `threejs-aaa-graphics-builder` scorecard | `[STUDIO RULE]` |

## 6. Audio and haptics

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| 6.1 | Every interaction has a sound; a master compressor; music ducks under stings; voice cap 6; pitch variation +-5%; combo ladder. | Kit `audio-synth.js` in use; listen pass. | `tools/check-aaa-craft.mjs`, review | `[DESIGN CHOICE]` |
| 6.2 | Mix for phone speakers: no sub-bass-only cues, integrated loudness around -16 LUFS with peaks under -1 dBTP, mute that persists. | Offline render of a 60 s session measured. | review | `[INFERRED]` ([Audiokinetic: loudness on phones](https://www.audiokinetic.com/en/blog/loudness-and-frequency-response-on-popular-smart-phones)) |
| 6.3 | Haptics optional only: `capabilities.needs` is `"optional"` or `{}`; visual + audio feedback stands in when haptics are off. | Config check. | `tools/check-seen-gates.mjs`, review | `[SEEN: 163l_g10al3p5.js mod 819997/532269]` |

## 7. Accessibility and localization

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| 7.1 | Text on every icon, button, goal, pickup and tutorial step; 8 languages incl. RTL and Indic; no clipped marks. | ui-lint 0 FAIL in 8 languages. | `tools/ui-lint.js` | `[STUDIO RULE]` |
| 7.2 | One-thumb playable, no precision timing required in the first minute, no hold longer than ~1 s required. | Touch audit. | touch audit | `[INFERRED]` ([Xbox Accessibility Guidelines](https://learn.microsoft.com/gaming/accessibility/guidelines)) |
| 7.3 | Pseudo-localization pass (+40% string length) before new UI ships. | ui-lint with the longest language plus a padded run. | `tools/ui-lint.js` (FLOW) | `[INFERRED]` |

## 8. Retention, economy and live ops

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| 8.1 | Open-ended progression for sessions over 5 min, and reasons to return D1-D7 and D8-D30 (daily gift, streak, weekly board, events that hand over, never just stop). | Plan + 30-day content map; event end dates checked each update. | review | `[SEEN: deep_spr_threshold_sec 300, retention_weight 15, CFG 3478718458]` |
| 8.2 | Save with `lib.saveUserGameState` (owed rewards written before their sheet opens), weekly leaderboard, `lib.share` (not on a Toys game). | Save/reload test; config. | touch audit, `tools/check-seen-gates.mjs` | `[DESIGN CHOICE]` from `[SEEN]` |
| 8.3 | Reward schedule: a reward every few seconds early, then variable-ratio surprises; economy sources and sinks balanced so no wall before 10 min and no infinite-money exploit. | Economy sim or table in the plan. | `/balance-check` | `[INFERRED]` |

## 9. Metadata and discovery

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| 9.1 | **Relevant metadata.** Title and description say what the game is and what the player does, in English, with the same core words as the gameplay, so the taxonomy LLM files it in the intended theme row. | Description present, English, says the core action; title nouns recur in the description (INFO). | `tools/metadata-check.js` | `[SEEN: themes from the LLM taxonomy, theme-taxonomy.json; inputs UNKNOWN]` |
| 9.2 | No brand or franchise names (ip drop); no `craft`/`mine` in a 3D title. | FAIL on a hit. | `tools/metadata-check.js` | `[SEEN: ip drop CFG 3478718458; minecraft rubric CFG 1130303889]` |
| 9.3 | Unique title and description against her other games and competitors. | WARN on a shared title bigram or description similarity >= 0.5. | `tools/metadata-check.js` | `[SEEN: bigram drop, knn_dedup "dedup-description"]`; thresholds `[UNKNOWN]` |
| 9.4 | Theme signals agree: a Toys game has no leaderboard, score, levels, fail or shop; a game with a leaderboard is not described as a no-fail toy. | WARN on the mixed signal. | `tools/metadata-check.js` | `[SEEN: toys definition, theme-taxonomy.json]` |
| 9.5 | Nothing uploaded mentions our workflow, tools or AI. | FAIL on a workflow word. | `tools/metadata-check.js` | `[STUDIO RULE]` |
| 9.6 | Cover: still WebP set before publish; title text on it matches the game title; thumbnails are Larisha's. | Coordinator check. | review | `[SEEN: set_thumbnail updates the draft only]` + `[STUDIO RULE]` |

## 10. QA, telemetry and process

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| 10.1 | Full touch playtest audit, 4 finger modes, at 360x780, shot per step. | Green report. | `tools/touch-audit/`, `tools/live-play.js` | `[STUDIO RULE]` |
| 10.2 | Zero console errors in play; every caught error is a `console.error` the platform can see. | Gates' `errors` lists are empty. | all gates | `[SEEN: console.error emits GAME_ERROR]` |
| 10.3 | Playtest method: a fresh-eyes first-minute run (no hints from the builder), think-aloud notes, then a 10-minute run; findings logged before fixing. | `/playtest-report`. | review | `[INFERRED]` |
| 10.4 | Measure, then judge: plays, p50 session, deep sessions and row placement on web AND app, 5+ seeds, before any claim. | Market report in `production/market/`. | `tools/market-check.js`, `tools/row-language-check.js` | `[SEEN]` sources in the playbook |
| 10.5 | Every round writes its lesson to `docs/lessons-log.md`; a lasting one becomes a rule here or in `CLAUDE.md`. | Lessons entry per round. | review | `[STUDIO RULE]` |
| 10.6 | **Energy only where traffic is.** Work (sweeps, fixes, updates, audits, gate runs) goes to games still getting plays: public games whose plays rose in the latest traffic snapshots or in the last 7 days of analytics, web and app; private games in development until their launch is decided. | Plays delta named with its source before work starts. | `tools/traffic/`, `tools/market-check.js` | `[STUDIO RULE]`; cut-off `[DESIGN CHOICE]` |
| 10.7 | **Very critical red team every round, before publish only.** Every private game (except Jelly Bump Party) and every new game, until it is published (no red team on a published game or its updates, Larisha 4 Dec 2026: "kalo udah publish gak usah red team"): before each draft is called ready, a fresh-eyes reviewer who did not build the round plays it from an empty save with real touch at 360x780 and tries to break it: start flow, FTUE, every button and panel, core loop with honest pacing (real holds, no `finishAll`/teleports, game time against budget), result and next level, 8 languages, 4 finger modes, save/reload, and every line of `docs/owner-complaints-checklist.md` and this standard (5.6 generic look included). Severity P0 (broken, blocked, invisible core feedback), P1 (owner-complaint class, visual defect, wrong guidance), P2 (polish). | Report in `production/qa/evidence/<game>/redteam-<date>/` with each finding, severity and screenshot; zero open P0/P1, fixes re-checked by the red team. | review, touch audit, all gates | `[STUDIO RULE]` |
| 10.8 | **Every finding becomes a check.** Each defect found in review, red team, audit or live gets a lessons-log entry and an automated check (`tools/findings-check.js`, ui-lint or the owning gate, with a self-test case) or a `docs/red-team-checklist.md` line, the same round; gates are never loosened. | `tools/findings-check.js` PASS; red-team checklist run; the round's findings each name their lesson and guard. | `tools/findings-check.js`, `.claude/rules/learn-from-findings.md` | `[STUDIO RULE]` |

## Calibration notes for the gates

- `tools/joystick-check.js` projects through the game's own camera: on Mow Mow Meadow its projection matched the
  game's `toScreen()` exactly, and free-running angles read 0-5 deg off while its own deterministic test reads 0.
  Hops are ignored (ground travel only); wall slides (< 65% of free-run travel on screen AND in the world) are not
  measured. Each angle reads the first settled window of its hold (3 steps within 3 deg), and between angles the
  hero is steered back to the first angle's start spot, so drift into rails and posts never reads as direction
  error (Sunset Carnival, 3 Dec 2026). The hero is 2.5-30 world units from the camera: nearer is a held tool or first-person body, farther a sky
  dome or backdrop riding with the camera; follow and chase cameras (Kitty 13, Reel 14.5, Mow 12.5) are kept. Small closed arenas
  give `NOT ASSESSED`; then add a plan `afterStart` that moves the hero to open ground.
- `tools/panel-close-check.js` sees DOM panels only; a canvas-drawn panel is `NOT ASSESSED` there and needs the touch
  audit.
- `tools/ftue-check.js` finds the layer by id/class (`ftue|tutor|coach|spotlight|onboard|guide-step`) or the plan's
  `ftue` selector; a tutorial drawn only on the canvas is `NOT ASSESSED` there and is checked in the touch audit.
