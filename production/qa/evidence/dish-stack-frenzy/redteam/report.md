# Dish Stack Frenzy: Cozy Kitchen — AAA Red-Team Review (3 Dec 2026, ~00:40 UTC)

Game `01M8WATJ9SFS7MNGB9XRKRMQ8K` (private, 0 plays, `review_status: not_ready`), current draft
`01M8WH4H36DF6Z411ND1MG3YTR` (2 Dec 23:23 UTC) `[SEEN: Astrocade MCP list_versions / list_my_games, 3 Dec 00:25 UTC]`.
Code: `prototypes/dish-stack-frenzy/` at `8db8521` (PRs 556, 561, 562). Played fresh at 360x780 with real CDP touch
(`tools/touch-audit/audit.js` + `tests/touch-steps.js`, plain: 30/30) plus two red-team probes (notifications end to
end, stack feel frame by frame). Shots: `before/`.

Labels follow `.claude/rules/astrocade-backend-evidence.md`: `[SEEN]` + source, `[STUDIO RULE]`, `[DESIGN CHOICE]`,
`[INFERRED]`, `[UNKNOWN]`.

## 0. #1 recommendation

**Fix the one P0 (feedback toasts hidden behind menus) and the five cheap P1s below now, in one round, and keep this
game in the private queue behind Kitty Winter Skate: launch it only after the game before it passes 150 plays.**

- Launch gate is plays, not days: leave `beta`/`new` at `max_plays_for_new:150`, pass `dead_game_config`
  `plays_threshold:200` `[SEEN: CFG 3478718458, CFG 288433364]`. Mutant Lab is at **141** plays
  `[SEEN: list_my_games 3 Dec 00:25 UTC]`.
- The private queue is now **5 games** (Dish Stack Frenzy, Kitty Winter Skate, Fix It Doodle, HoloPop Card Shop,
  Sunset Carnival) `[SEEN: list_my_games]`. Two in the same beta window cost `beta_same_creator_penalty:0.25`
  `[SEEN: CFG 3478718458]`, so they go one at a time `[INFERRED]`. Kitty is next (seasonal `winter_2026` row
  `[SEEN: /v4/feed 2 Dec]`, end date `[UNKNOWN]`); Dish Stack Frenzy is evergreen, so it loses nothing by waiting.
- Runner-up: a deeper core-loop rework (trips pressure, spills that really happen). Bigger plays upside but
  untestable without real play data; it belongs in the first update after ~200 plays, when p50 is readable.

## 1. Gate check (all pass)

| Check | Result | Label |
|---|---|---|
| `capabilities.needs` only `{"haptics":"optional"}` | pass (`game_config.json`) | `[SEEN gate: 163l_g10al3p5.js mod 819997/532269]` |
| No `craft`/`mine` in title | pass | `[SEEN gate: CFG 1130303889]` |
| Not a Toys game, so a leaderboard is fine; theme words `puzzle`/`cooking`/`arcade` | pass | `[SEEN: CFG 1130303889]` |
| `lib.saveUserGameState` + weekly leaderboard (`sort_ascending:false`) + `lib.share` without `image` | pass (touch audit) | `[DESIGN CHOICE]` on `[SEEN]` champion DNA |
| First frame | 1.21–1.35 s (`__load.done`, 4G + CPU throttle, previous round) | `[STUDIO RULE]` ≤2 s; `[SEEN]` TTFI < 5 s |
| Still WebP cover before `publish_game` | **open** (no cover yet; hers) | `[SEEN: set_thumbnail updates draft only]` `[STUDIO RULE]` |
| 4-mode touch audit, 7 languages | pass last round; re-run after fixes | `[STUDIO RULE]` |

## 2. Panel red-team (each expert, own lane)

**Game design (core loop).** The first 40 s are well built: 3 plates, swipe, 6 bowls, a 5+ stack and a bonus trip
inside the tutorial (`dsf-logic.js FIRST`), which serves `min_p50_secs:40` `[SEEN: CFG 288433364]`. The risk is
minute 3+: a load is generated solvable in `trips - 1` at the safe height (`makeWave`), a 12-dish load holds about 4
of each type, and a spill needs a 7th dish of one type (`safeHeight + 2`). In practice a Kitchen 1 load needs ~3
trips out of 5. Correction after the fix round: a 5+ stack that is *held* does spill on the wobble angle (a probe
holding 5 bowls saw the top bowl fall back again and again), so the risk exists, but only for players who wait; a
quick 5-stack never spills.
The "Frenzy" has no pressure, so loads start to feel the same `[INFERRED]`. That hits `min_p75:75` and
`deep_spr_threshold_sec:300` `[SEEN: CFG 3478718458]` more than the 40 s gate. Fix now (cheap): make trips left legible
as a 1–3 star "perfect load" on the clear banner (trips left already pay `coinsPerTripLeft:20`). Fix later (data):
tune trips/spill after ~200 plays.

**UX / notifications (second pass, end to end).** Every toast path was triggered and shot.
- **P0:** a toast fired while a menu is open sits *behind* the menu (`.toast z-index:24` < `.modal-bg z-index:30`):
  "Need 80 coins" shows as a dimmed strip cut off by the panel's top edge, and "Steady Hands Lv.2!" the same
  (`before/crop2x-toast-behind-modal.jpg`, `02-up-nocoins.jpg`, `03-up-bought.jpg`). Cut text breaks the zero-defect
  rule `[STUDIO RULE]`, and the "not enough coins" answer to a tap is lost, so the tap feels dead.
- Queue holds 3 and drops the rest silently; a toast identical to the one on screen can queue again; toasts and the
  load-clear banner have no `role="status"`/`aria-live` (P2, cheap, done with the P0).
- Bounty toast says "Bounty done! +150" without naming the bounty (P2).
- Rank with an empty board (a new private game): "Your rank —", "Shelf stacks to get ranked!" — clean
  (`05-rank-empty.jpg`). Vault before unlock: "Clear 2 loads to open" — clean. Wrap card: clean (`06-wrap.jpg`).
- Load clear stacks 4 messages at once (banner, combo, coins pill, Free trip! pill) plus the next load's toast — no
  overlap (previous round fixed it), busy but readable (`08-load-end.jpg`).

**UX / HUD.** The Rank tile always says "Rank"; the number players compete on (weekly score / rank) is never on the
HUD, only inside the Rank menu (P1: show `#12` on the tile once a rank exists). Three HUD rows take the top ~37 % of a
360x780 screen; Sound + Language could fold into one Settings tile (P2, Kitty P1-2 parallel).

**Art direction.** Kitchen reads cozy and clean; the mug tower reads well from this camera (`05-stack5.jpg`).
- **Golden dish** (2.5x) is a pale cream-yellow body tint (`goldTint 1,0.86,0.5`); at phone size it looks like a
  slightly dirty bowl, not treasure (`crop2x-golden-dish.jpg`) — P1: saturated gold + a periodic glint.
- **Sparkle Fever** is visually weak: a faint gold vignette and a few bubbles (`07-fever.jpg`). `this.hemiFever` is
  declared (`game.js:99`) but never used, so the planned golden-hour light never happens — P1 (plan §2 Beat 3).
- Plates vs bowls from above differ mostly by rim colour (coral vs mint); fine for most, weaker for red-green colour
  vision (P2: thicker rims / tinted inner glaze).

**Audio.** Procedural music keeps playing when the page is hidden (no `suspend` on `visibilitychange`), e.g. when
the player switches apps `[INFERRED]` — P1, cheap.

**Retention / economy.** Vault (16 h / next day, 7-day streak), 3 daily bounties, weekly board, 5 upgrades, 12 sets,
4 kitchens: the D1–D30 ladder matches `retention_weight:15` and `OWNED_RETURN_D1_7_*` `[SEEN: CFG 3478718458,
0y644js3sinla.js mod 94481]`. Bounty reward chips ("+150") look like disabled buttons (P2: style as a reward tag).

**Tech / perf.** 25–36 draw calls, 208 KB upload, `destroy()` leak-free (previous round). Real-phone FPS
`[UNKNOWN]` (SwiftShader only) — `FEED_GAME_FPS` is logged `[SEEN]`; read it in the first 48 h after launch.

**QA.** Touch audit 30/30 in all 4 modes last round; this round re-runs it after the fixes. Gap carried over: no
real-device first-frame or FPS number.

**Localization.** 7 languages clean last round; new strings (stars, rank tile) must be checked at 2x in all 7.

## 3. Debate and convergence

- Design wanted a full trips/spill retune now; Producer + QA objected (no play data, risks the 40 s gate that the
  tutorial already clears). Converged: legible stars now, retune after ~200 plays.
- UI wanted a 4th HUD pill for score; Art objected (HUD already 37 % of the screen). Converged: rank number on the
  existing Rank tile.
- Art wanted bloom for Fever; Perf objected (mobile 60 FPS). Converged: wire the existing warm light lerp, stronger
  CSS vignette, more bubbles. Zero extra passes.

## 4. Prioritised list

| # | Item | Impact | Effort | Label |
|---|---|---|---|---|
| **P0-1** | Toasts during a menu sit above the menu and below its panel, never cut, never behind | Zero-defect; dead-tap feel | XS | `[STUDIO RULE]` |
| P1-1 | Golden dish: saturated gold body + periodic glint | Reads as a 2.5x reward | XS | `[DESIGN CHOICE]` |
| P1-2 | Sparkle Fever: wire `hemiFever` warm light, stronger gold vignette, denser bubbles | Fever payoff | XS | `[DESIGN CHOICE]` |
| P1-3 | Rank tile shows `#rank` once known | Weekly-board pull | XS | `[DESIGN CHOICE]` on `[SEEN] weekly-leaderboard-2` |
| P1-4 | Clear banner shows 1–3 stars from trips left | Per-load goal, p75 / deep sessions | S | `[INFERRED]` from `[SEEN]` p75/deep_spr weights |
| P1-5 | Suspend audio when hidden, resume when visible | No music after leaving | XS | `[INFERRED]` |
| P2-1 | Toast `aria-live`, no duplicate of the one on screen | a11y / noise | XS (done with P0) | `[STUDIO RULE]` |
| P2-2 | Trips/spill retune from real p50/p75 | Core tension | M | needs `[SEEN]` play data |
| P2-3 | Settings tile (Sound + Language) | HUD weight | S | `[STUDIO RULE]` |
| P2-4 | Name the bounty in its toast; reward chips styled as tags | Clarity | S | `[STUDIO RULE]` |
| P2-5 | Colour-blind dish cues | Accessibility | S | `[DESIGN CHOICE]` |

Effort: XS < 1 h, S ≤ half day, M ~1 day.

## 5. Launch gates still open
- Previous new game ≥150 (ideally ≥200) plays; Mutant Lab 141 now `[SEEN]`; Kitty goes first `[INFERRED]`.
- Owner-made still WebP cover with the exact title, set before `publish_game` `[SEEN]` `[STUDIO RULE]`.
- Larisha's greenlight for the first publish `[STUDIO RULE]`.

## 6. Fixes (this round) — draft `01M8WPHM8390YF3HH7EB34F3KZ` (3 Dec 00:58 UTC, `is_current_draft: true`, not published)

| # | Fix | Where | Proof |
|---|---|---|---|
| P0-1 | Toast gets `.over` (z 32) while a menu or wrap card is open and sits under the visible panel (above it if no room); re-placed on open/close/re-render; aligns to the menu when a menu sits over the wrap card (bug-hunt find) | `game.js placeToast()`, `index.html .toast.over` | `after/01-up-nocoins.jpg`, `02-up-bought.jpg`, `04-sets-nocoins.jpg`; 7-language probe check "toast does not overlap the menu panel" |
| P2-1 | `role=status aria-live=polite` on toast + banner; a repeat of the toast on screen extends it instead of queueing | `game.js` | code |
| P1-1 | Golden dish tint `#FFC13B` + random gold glints on golden rack dishes | `dsf-world.js`, `game.js` | `after/05-golden.jpg` |
| P1-2 | Fever wires `hemiFever`/`sunFever` light lerp (`feverK`), gold vignette pulse, 2x denser gold bubbles | `game.js`, `index.html` | `after/06-fever.jpg` |
| P1-3 | Rank tile shows `#rank` once the board answers (falls back to "Rank") | `game.js refreshHud` | `after/08-rank-tile.jpg`, `crops-2x-7lang.jpg` |
| P1-4 | Load-clear banner: 1–3 stars from trips left (`cfg.shift.starTrips [2,3]`, `loadStars()` unit-tested) + "Trips left N" label | `dsf-logic.js`, `dsf-config.js`, `game.js` | `after/07-clear-stars.jpg`, `stars-7lang-2x.jpg` |
| P1-5 | Audio context suspends on hide, resumes on show (race-safe, iOS `interrupted` too) | `dsf-audio.js setHidden` | code (bug-hunt reviewed) |

Checks after the fixes (repo `8db8521` + this diff):
- `node --test tests/logic.test.mjs`: 34/34. `tools/ci-checks.sh`: pass. `tools/check-seen-gates.mjs`: pass.
- Real-touch audit 360x780 (`tests/touch-steps.js`), one mode at a time: **plain 30/30, stuck 30/30, held 30/30,
  reuse 30/30**, 0 page errors (one reuse run failed only on a jsDelivr font CORS blip; re-run clean, curl shows
  `access-control-allow-origin: *`). Returning-player regression `regress-steps.js`: 7/7. Shots: `after/touch/<mode>/`.
- 7 languages (en, ar RTL, es, vi, hi, bn, id): toast over menu, stars banner, rank tile `#1,234`, Fever pill —
  0 clipped text nodes, toast never overlaps a menu panel; 2x crops `after/crops-2x-7lang.jpg`, `after/stars-7lang-2x.jpg`.
  Arabic first showed `1:` before the label (bidi); fixed by dropping the colon (label + number spans).
- Feed bundle test: started, 0 errors, 212 KB, 20 draw calls, leaderboard + share + save-on-hide, tap reaches host.
- Fresh-eyes bug hunt (subagent) on the diff: 2 bugs found (toast vs wrap card, suspend race), both fixed.
- Live draft before saving was byte-identical to `8db8521`'s upload set (nothing to merge).
- NOT ASSESSED: real-phone FPS and first frame (SwiftShader only).

Not done (P2, next update): trips/spill retune from real plays, Settings tile, bounty names in toasts and reward-chip
styling, colour-blind dish cues. No publish, no thumbnail.

## 7. Coordinator review fixes (round 2) — draft below

| Finding (coordinator) | Fix | Proof |
|---|---|---|
| "Load 1 clear!" card and the "Nice Stack! ×3" pop + coins pill on screen together | The clear card waits until the stack pop ends (pop shortened to ≤0.9 s); the card sits 8 px under the cabinet labels and grows downward (`transform-origin` top). Its pop animation used `transform: scale`, which wiped the centring `translateX(-50%)` and slid the card right for 0.4 s; it now uses the `scale` property | probe samples the whole animation every 40 ms: 0 overlaps with labels or pop, never off screen, 7 languages at 360x780 + hi at 360x640 (`after/r2-clear-7lang.jpg`, `after/r2-clear-sheet.jpg`) |
| Sets list: last item cut with no scroll sign | Any menu list taller than its box gets a fade and a labelled bobbing hint "Scroll for more" (7 languages), hidden at the end of the list | `after/r2-sets-7lang.jpg`; probe: hint shows at top, hides at end, 7 languages, 360x780 + 360x640 |

## 8. Round 3 (coordinator review of r2-clear-sheet)
- Finding: at 360x640 the toast slot under the HUD sat on the middle cabinet frame (hi "सुनहरा बर्तन 2.5x!"). At that height the cabinets touch the HUD, so the wall has no free band.
- Fix [DESIGN CHOICE]: when the wall above the cabinets cannot fit a toast, toasts drop to the drawer's back rim under the island. They also sit below the clear card, the combo pop and a top tutorial card while those show. At 360x780 nothing changes.
- Proof: a probe fired toasts at start, during play and during the clear card, in 7 languages at 360x640 and 360x780. It found 0 overlaps with cabinets, labels, HUD, card or pop. Shots: after/r3-toast-640-7lang.jpg, after/r3-toast-card-640-7lang.jpg.
- Audit: plain, stuck, held and reuse all ok; regress all ok; bundle started with 0 errors and 20 draw calls; unit tests 34/34; ci-checks pass.
- Draft 01M8WSHXA3MPZEKDDJYG6M75Z7 was pulled back and matches the repo byte for byte. Not published; no thumbnail.
