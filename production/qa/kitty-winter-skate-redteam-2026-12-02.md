# Kitty Winter Skate: 3D Snow Park — AAA Red-Team Review (2 Dec 2026, ~20:15 UTC)

Game `01M8W2AYB7QBS1SPEAWCQZH0F6` (private, 0 plays, `review_status: not_ready`), current draft
`01M8W5CK5CS359D7625FRS2HJ3` (19:58 UTC) `[SEEN: Astrocade MCP list_versions / list_my_games, 20:13 UTC]`.
Code: `prototypes/kitty-winter-skate/` at `07d6322`. Evidence reviewed: `/mnt/project-files/kitty-winter-skate/`
(m1, m2, m3, m3-audit) and `production/qa/evidence/kitty-winter-skate/`. Review only: nothing in the game was changed.

Labels follow `.claude/rules/astrocade-backend-evidence.md`: `[SEEN]` + source, `[STUDIO RULE]`, `[DESIGN CHOICE]`,
`[INFERRED]`, `[UNKNOWN]`.

## 0. #1 recommendation

**Run one "launch-ready" fix round now (the 6 P0 items below, about 1 day), so the game can go out the moment Mutant
Lab passes 150 plays, and make Kitty Winter Skate the next new launch, ahead of Fix It Doodle and Ice Chip Rescue.**

- Why now: the launch gate is plays, not days. Mutant Lab is at **140** plays `[SEEN: list_my_games 20:13 UTC]`;
  the hold lifts at `>=150` (leaves `beta`/`new`, `max_plays_for_new:150`) and ideally `>=200`
  (`dead_game_config plays_threshold:200`) `[SEEN: CFG 3478718458, CFG 288433364]`. That could be days or hours.
- Why this game first: it is the only queued game with the shape of the app `top_picks` champions (10/10 Original,
  9/10 Three.js, 8/10 save + leaderboard, open-ended multi-minute progression) `[SEEN: 2026-12-02T1315 deep dig §3.2]`,
  and its target row `winter_2026` is a seasonal row live on web + Android + iOS with entries at 191–577 plays
  `[SEEN: live /v4/feed 2 Dec]`. How long that row stays up is `[UNKNOWN]`; a winter game launched late loses it.
  Launching two private games inside the same beta window costs `beta_same_creator_penalty:0.25`
  `[SEEN: CFG 3478718458]`, so the three private games must go one at a time and the order matters `[INFERRED]`.
- Runner-up: polish everything (P0+P1) before launch. Better game, but P1 is about 3–4 days and risks the seasonal
  window; P1 fits better as the first update inside the 30-day `update_recency_boost` (`half_life_days:3`)
  `[SEEN: CFG 3478718458]`.

## 1. What is already strong (keep it)

- `capabilities.needs` is `{ "haptics": "optional" }` only `[SEEN gate: 163l_g10al3p5.js mod 819997/532269]` — pass.
- Title has no `craft`/`mine` `[SEEN gate: CFG 1130303889]` — pass.
- `lib.saveUserGameState`, weekly leaderboard (`sort_ascending:false`), `lib.share` without `image` all wired
  (`kws-save.js`) `[DESIGN CHOICE]` matching `[SEEN]` champion DNA.
- No fail screen, forgiving bail, 3 zones + 16 quests + 18 gear items + vault/streak/bounties: the layered
  40 s → 120 s → 300 s → D1 goal ladder the deep dig asks for `[DESIGN CHOICE]`.
- QA depth: 24/24 unit tests (re-run here, pass), 49-check touch audit in plain/stuck/held/reuse + reload pass,
  7 languages incl. Arabic RTL, Bug Hunter fixes `[STUDIO RULE]` evidence present.
- The wish-made private game of the same name (`01M8VYWJ9A9WHF1TBM1ZQPR4XG`) is no longer in `list_my_games`
  `[SEEN 20:13 UTC]`, so no same-title collision on her account today.

## 2. Panel red-team (each expert, own lane)

**Game design (core loop).** Four inputs at once (stick, Jump/Trick, Grind/Manual, Boost) for a 6–14 audience. Her
2D one-finger toys carry most of her traffic (CLAUDE.md, 26 Nov audit) `[STUDIO RULE context]`. The magnet already
snaps rails when falling; GRIND as a mandatory press for the first grind (FTUE step 3) is the hardest step of the
tutorial `[INFERRED]`. Fix: auto-grind on landing near a rail for the whole FTUE and as default; the button stays for
manual and grab. Boost should auto-fire on Boost pads and stay optional elsewhere.

**Level design.** The plaza at spawn reads as a big flat white floor with props at the edges (01, 02, 04 shots). The
first 10 s do not show a line to ride: the first ramp and letter M sit behind the tutorial card. Fix: move the step
card to the bottom third (above the buttons) so the goal stays visible, and add 2–3 low kickers/rails in the empty
middle of the plaza on the hero→M line.

**UX/UI.** (a) Combo badge prints `x1  90`; HTML collapses the double space so it reads **"x190"** (04-grind shot,
`game.js:260`). Multiplier and points look like one number: a visual defect under the zero-defect rule
`[STUDIO RULE]`. (b) Right column holds four tall buttons (Quests, Gear, Sound, EN) that cover about a quarter of
the world on a 360x780 screen; Sound and language are settings, not play controls. Fold them into one Settings
button. (c) Rank pill says "Go" before a rank exists; "Go" is not a rank. Use "Rank: —" with label "Play to rank".
(d) Frost Vault modal: the pill says "4h 10m" while the modal says "Ready tomorrow", and "Open vault" looks enabled
while it is locked; there is an empty band under the bounties (08-vault). Show one countdown and a disabled style.

**Art direction.** The world is washed out: heavy pale fog (`Fog('#d4ecff', 70, 175)`), white snow under a white-blue
sky, low contrast between ground, ramps and sky. No bloom or AO (README "No post-processing composer"), which is a
documented deviation from the Game Quality Standard's "selective bloom, ambient occlusion" `[STUDIO RULE]`. The hero
is a human chibi in a cat-ear helmet seen only from behind; "Kitty" does not read in any gameplay shot. Whether a
human with cat ears qualifies for the `cat_mania` row is `[UNKNOWN]` (row query not exposed, deep dig §5); a real
cat character would make it read at a glance `[INFERRED]`. On the low tier (`cores<=4 || deviceMemory<=3`)
antialias is off and DPR is 1.0 (`game.js:103-108`), which gives the jagged, pixel-stepped rails and ramp stripes
visible in the audit shots; on budget phones that look can read as blocky/voxel `[INFERRED]`.

**Tech / performance.** (a) First frame 4.1 s in the emulator vs the ≤2 s owner target `[STUDIO RULE]` (the `[SEEN]`
UI TTFI benchmark is <5 s, so it is not a backend fail, but it is close). Three blocking font stylesheets
(Baloo 2, Baloo Da 2, Baloo Bhaijaan 2) load for every player in `<head>`; only the active language's font is needed.
(b) Re-profiled here (`tools/load-time.js`, 4x CPU): the game never calls the `__load.done()` hook the tool waits for,
so the first-frame number cannot be measured by our standard tool; the top game-side self-times are `updateGoal`
(~0.7 s over the run), `fmt` (~0.4 s: `toLocaleString('en-US')` per call), `updateHud`. `updateGoal` reads
`root.clientWidth/clientHeight` and writes `style.left/top` every frame: layout reads after writes every frame.
(c) Profile shows `three.core.js` (unminified) frames in this harness, so confirm on the live draft that the
`three.core.min.js` remap really applies in the Astrocade bundle (lesson 166/172).

**Retention / economy.** D1–D7 hooks exist (vault, streak, bounties). D8–D30 rests on the weekly leaderboard alone
once 16 quests and 18 items are done (about 30–60 min of content `[INFERRED]`). `retention_weight:15` and
`OWNED_RETURN_D8_30` passbacks `[SEEN: CFG 3478718458, 0y644js3sinla.js mod 94481]` reward late returns. Add a weekly
rotating "Trick Spot" (one rail/ramp gets 3x points and a new pin for the week) so each Monday gives a new reason.

**Audio.** Procedural music is a single loop of synthesized tones; good for load, thin for 15-minute sessions. Add
2 variations that cross-fade per zone, and a short sting per zone unlock (the cinematic-beat rule `[STUDIO RULE]`).

**Live-ops / growth.** Title and description are fine. Plan §14 has a 30-day roadmap; tie the first update to the
`update_recency_boost` (`alpha:0.12, half_life_days:3`) `[SEEN]` at about day 3 after launch. Seasonal: plan a
post-winter hand-over (the live-events rule `[STUDIO RULE]`: events never just stop).

**QA.** Audit is thorough. Gaps: no measured first-frame number on the current draft, no FPS read on a mid phone
profile for zone 3 (mega ramp + soccer + 4 ghosts), no 360x640 shots in m3-audit (the small-phone rule).

**Kids / accessibility.** Text is readable; strings exist in 7 languages. "Skip" on the tutorial sits next to the
instruction and is easy to hit by mistake for small kids; fine as is but keep it ≥44 px. No colour-only signals found.

## 3. Debate and convergence

- Art wanted a real cat hero now; Producer and Tech pushed back: a new rig is ~2 days and touches every gear item.
  Converged: P1, first update. The P0 round only adds cat cues that read from behind (tail on the jacket rig, paw
  decals on the board), because `cat_mania` eligibility is `[UNKNOWN]` and the winter row is the surer target.
- Game design wanted to cut the GRIND button; QA objected (49 audit checks rely on it). Converged: keep the button,
  add auto-grind on land-near-rail; tutorial step 3 completes on any grind.
- Tech wanted full bloom; Perf objected (60 FPS mobile). Converged: no full-screen bloom; cheap additive halo sprites
  on candy rails, letters and the aurora ring, plus fog/contrast regrade. Zero extra passes.

## 4. Prioritised list

| # | Item | Impact | Effort | Label |
|---|---|---|---|---|
| **P0-1** | First frame ≤2 s: load only the active language's font, non-blocking; call `__load.done()` after the first drawn frame; measure with `tools/load-time.js` on the live draft and confirm `three.core.min.js` is used | First-session drop, `GAME_PLAY_LOAD_TIME` | S | `[STUDIO RULE]` ≤2 s; `[SEEN]` TTFI <5 s |
| **P0-2** | Combo badge: show `×1 · 90` (separate chips), never a run-together number | Zero-defect rule | XS | `[STUDIO RULE]` |
| **P0-3** | Per-frame cost: cache an `Intl.NumberFormat`, write HUD text only on change, cache viewport size on resize instead of reading `clientWidth` every frame | FPS (`FEED_GAME_FPS` logged) | S | `[SEEN]` FPS is logged; gain `[INFERRED]` |
| **P0-4** | Low tier: keep DPR ≥1.25 or add a cheap FXAA pass when antialias is off | Look on budget phones | S | `[INFERRED]` |
| **P0-5** | Visual regrade: lighter fog (start ~110), cooler blue shadows on snow, warmer sun, sky gradient with more saturation, halo sprites on rails/letters/ring | First-impression, likes | S–M | `[STUDIO RULE]` quality bar |
| **P0-6** | FTUE: card to bottom third, auto-grind on land-near-rail, step 3 done on any grind | 40 s gate (`min_p50_secs:40`) | S | `[SEEN]` gate; fix `[DESIGN CHOICE]` |
| P1-1 | Real cat hero (cat head, tail, paws) with face-camera beats on quest clear and unlock | `cat_mania` fit `[UNKNOWN]`, likes | L | `[INFERRED]` |
| P1-2 | One Settings button (Sound + Language); Rank "—" not "Go"; Vault single countdown + disabled state; remove modal dead band | HUD clarity, zero-defect | S | `[STUDIO RULE]` |
| P1-3 | Weekly rotating Trick Spot for D8–D30 | Retention `retention_weight:15` | M | `[SEEN]` weight; fix `[DESIGN CHOICE]` |
| P1-4 | Plaza fill: 2–3 kickers/rails on the hero→M line | First 10 s flow | S | `[DESIGN CHOICE]` |
| P1-5 | Zone-3 FPS read at 4x CPU and 360x640 shots in the audit | QA gaps | S | `[STUDIO RULE]` |
| P2-1 | Music variations per zone + unlock stings | 15-min sessions | M | `[DESIGN CHOICE]` |
| P2-2 | Post-winter event hand-over plan | Live-events rule | S | `[STUDIO RULE]` |
| P2-3 | Bloom on high tier only, if FPS budget allows after P0-3 | Look | M | `[STUDIO RULE]` |

Effort: XS <1 h, S ≤half day, M ~1 day, L 2+ days.

## 5. Launch gates still open

- Mutant Lab ≥150 (ideally ≥200) plays — 140 now `[SEEN]`.
- Owner-made still WebP cover with the exact title, set before `publish_game` `[SEEN: set_thumbnail updates draft only]`
  `[STUDIO RULE: thumbnails are hers]`.
- Larisha's greenlight for this new game's first publish `[STUDIO RULE]`.
- Full 4-mode touch audit + zero-defect visual audit re-run on the post-fix draft `[STUDIO RULE]`.

## 6. Unknowns

`cat_mania` / `winter_2026` eligibility queries and their end dates; real-device first frame (only emulator/harness
numbers exist); app-side recommender weights `[UNKNOWN: deep dig §5]`.
