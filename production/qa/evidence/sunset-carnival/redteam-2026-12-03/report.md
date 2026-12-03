# Sunset Carnival red team + full touch playtest audit (3 Dec 2026)

Game `01M8WHVSTR3R6PCPZWEMDFQ7QK` (private), current draft `01M8XNXZ61D2SPR6APE5DCPVQZ` (saved 10:06 UTC).
Read-only review: no draft was edited or saved. The draft was pulled through the MCP (`sync_token
8a5c74111cb4a574ef9fed3347ede166`) and is byte-identical to `tools/astrocade-upload-set.sh prototypes/sunset-carnival`
at `main` `a1e3495`, so every repo run below tests the live draft.

## Verdict

**NOT READY.** The touch audit passes in every mode, but 4 P0 defects remain (an invisible wash reveal, grind pacing,
a clipped park sign that also lands on the shared Polaroid, and a wrong action label for the whole coaster ride).

**#1 recommendation:** fix the wash and paint stages first: a clearly visible dirty-to-clean reveal and about 45-60 s
per stage of honest play. Why: `[SEEN]` `dead_game_config {"plays_threshold":200,"min_p50_secs":40}` (Statsig CFG
288433364) and `deep_spr_threshold_sec:300`, `retention_weight:15` (CFG 3478718458). Players have to get from second 40
to minute 5 without quitting, and right now that stretch is the wash and paint stages: minutes of holding one button
with feedback you can barely see. `[INFERRED]` this is where sessions will drop.
Runner-up: the economy ceiling (P1-7). It matters for D8-D30, but only for players who get through the middle.

## Touch playtest audit (`[STUDIO RULE]` 360x780 real CDP touch)

Tool `tools/touch-audit/audit.js` + the game's own `tests/touch-steps.js` (from the real start: FTUE, all 7 stages,
ride, ribbon, BEFORE|AFTER, Shop, Decor+PLACE+Turn+Done, Night/Day, Photo+Drone/Eye+Snap+Share, Ferris, Vault,
Menu sound/map/language incl. Arabic RTL, Rank+Start/Quit Run, blur+visibility, lost stick finger, save+reload).

| Mode | Viewport | Result | Checks | Sheet |
|---|---|---|---|---|
| plain | 360x780 | PASS | 60 ok, 0 fail, 0 page errors | `sheet-plain.jpg` |
| stuck (script pointerdown never lifts) | 360x780 | PASS | 60 ok | `sheet-stuck.jpg` |
| held (browser holds finger, later touches non-primary) | 360x780 | PASS | 58 ok (lost-stick check skipped in held by design) | `sheet-held.jpg` |
| reuse (no lift, same pointer id) | 360x780 | PASS | all ok | `sheet-reuse.jpg` |
| plain | 360x640 | PASS | all ok | `sheet-p640.jpg` |

Log: `touch-audit-log.txt`. Other quick checks re-run: unit tests 45/45, `ci-checks.sh` ok, `check-seen-gates.mjs` ok,
`tests/lang-fit.js` 8/8 languages ok, bundle test 0 errors / 0 `console.error`, 49 draw calls (43 at the start park).

**Audit blind spot (important):** `touch-steps.js` puts the player next to each target with a probe and finishes the
wash and paint with `grid.finishAll()`. So it proves the buttons work, but it never measures honest play time or
whether the reveal can be seen. The red-team pacing probe below fills that gap.

## Honest pacing probe (red team, no `finishAll`)

Real touch hold on SPRAY/PAINT for 20 s while the view sweeps (a second thumb, simulated by a probe). SwiftShader ran
at 17.1 game-s per 20 wall-s, and `dt` is clamped, so the numbers are game time.

| Stage | Progress after ~20 s hold | Projected hold time to `AUTO_FINISH 0.85` | Shot |
|---|---|---|---|
| Wash the Plaza | 0 -> 5.8% (1 of 4 surfaces touched: 11.7%, others 0) | **~290 s** | `03-wash-after-20s-hold-no-visible-reveal.jpg` |
| Paint the Rides | 0 -> 2.7% | **~590 s** | `04-paint-after-20s-hold-3pct.jpg` |

`[INFERRED]` A skilled player sweeps better than the bot, so the real time may be about half that. That is still about
2.5 min of wash plus about 5 min of paint, on top of walking to 8 weld targets spread up to 35 m apart and 4 paint
targets. The plan promised the whole restoration in 8-12 min, with the first wash reveal at 32 s.

## Prioritized defects

### P0 (block "ready")

1. **Wash reveal can't be seen.** After 20 s of spraying, the deck looks the same as before: dirty and clean planks
   are the same dark brown (`03-...jpg`), and the pill reads 0% for the first seconds (`floor(100*wash/0.85)`). The
   core "satisfying reveal" beat doesn't land. Fix: much stronger grime contrast (darker, desaturated, mossy dirt
   against a bright wet-oak clean state with a short sparkle), a bigger `washer.sprayRadius`/`sprayPower`, and a pill
   that moves from the first second.
2. **Grind pacing in wash and paint** (table above). Fix: tune `sprayPower`, `sprayRadius`, the paint brush and
   `AUTO_FINISH` so each stage takes about 45-60 s of honest play, and add an honest-pacing regression test (real holds,
   no `finishAll`, with a time budget) so this can't come back unmeasured.
3. **Park sign clipped: "UNSET CARNIVA".** `world.js:202-205` draws `'SUNSET CARNIVAL'` at `900 118px "Baloo 2"` on a
   1024 px canvas with no `maxWidth` or measure-fit, so both ends are cut. It shows in BEFORE|AFTER (`07`), in the
   **Polaroid that players share** (`06`, `06b-sign-crop2x.jpg`) and from the Ferris ride (`12`). This breaks the zero
   visual defects rule. Fix: `measureText` and scale the font so the text fits `w - 2*pad`.
4. **Coaster ride shows BOARD the whole ride.** A probe sampled 8 times over 14 s (board and ride phases): the action
   button reads `BOARD` and the goal reads `Board the Coaster` the entire time (`05`, `05b-ride-button-crop2x.jpg`). The
   CHEER call at `game.js:512` (`setAction('a_cheer')`) gets overwritten. CHEER itself works (the audit check passes),
   but nobody knows to press it. Fix: keep the ride action/goal while `mode==='rideC'` (and check `rideF`).

### P1 (fix in the same round)

5. **Decor cards all use one generic pin icon.** All 10 cards in all 8 languages look the same (`08`, `13`); the
   player buys blind. Fix: a per-item icon or a small render of each 3D model.
6. **360x640: the FTUE instruction bar covers the walk spotlight ring** (`02`, `02b-...crop2x.jpg`). The ring also
   has no hand or stick glyph inside it. Fix: lift the ring above the bar on short screens and add a drag-hand icon.
7. **Economy ceiling, nothing to do D8-D30.** The 9 upgrades total $3,650 (`economy.js`), the star rating caps at 5 after
   about 10 varied decor, and base income is about 250-300 $/min (a guest every ~3.2 s x $12 ticket + tips). So
   everything is maxed in about 25-30 min of play. After that, vault cash and task cash have nothing to buy, the Map
   ends at "Frostbite Carnival: coming soon", and there are no offline earnings. `[SEEN]` `retention_weight:15` and the
   D1-7 / D8-30 return passback tiers (`PassbackSignalTracker`) reward returning players. `[DESIGN CHOICE]` fix: open-ended
   sinks (ride levels past 3, new attractions to unlock, decor tiers, park expansion plots), plus a "while you were
   away" earnings card.
8. **The grand-opening frame is a wall of guests, and the rating reads 1.0.** Right after the finale, voxel guests fill
   about half the screen, with guests cut off at both edges, and the rating pill shows ★1.0 (`09`), which reads as a
   failure. Fix: frame the park with guests in the mid-ground, and either start the rating at 2★ or label it
   "Park rating: buy decor".
9. **FTUE covers only walk, look, GRAB and SPRAY.** WELD, the paint swatches, POWER, BOARD and the whole tycoon loop
   (Shop, Decor, Vault) have no spotlight step. `[STUDIO RULE]` FTUE covers the core loop.
10. **Wash hint text is out of date:** "sweep across the dirty **stones**" (and the same in 8 languages, e.g. id "batu",
    ar "الحجارة"), but the floor is now an oak boardwalk.
11. **Vault after a claim:** the `Claim` button stays visible (muted) under "Next in 13:26:54", the task progress boxes
    ("20%") look like buttons, and the padlock is an emoji that renders differently on each device (`10`).
12. **The shop toast "Bought Coaster Thrill" looks like a big orange button** (tappable affordance, `11`). The shop has
    only 3 upgrades and no icons.
13. **Empty world outside the deck:** a flat dark-green plane with thin white coaster stilts on grass, and a pure-black
    underside on the carousel canopy (`04`, `05`, `07`). This breaks the Game Quality Standard rule "avoid empty
    environments". Fix: shoreline/sea or a town skyline, plus tree clusters and fog layering.
14. **Ferris ride view clips near geometry:** a large striped canopy edge is cut by the near plane in the top-left
    (`12`). Re-check the cabin camera path against the carousel.

### P2 (nits / watch)

15. Exit pill sits 7.5 px above the action button during the ride, and Done sits about 5 px above PLACE in decor:
    under the 8 px grid.
16. The first frame is grey, overcast and dimmed by the FTUE, and the debris barely shows from the spawn point
    (`01`). That's by design for "before", but it's a weak first impression; consider a warm sun break toward the
    first junk pile.
17. BEFORE|AFTER pictures are soft (low-res aerial capture upscaled).
18. hi `फूलों का द्वार` / `आतिशबाज़ी` sit 4 px or less from the decor card edges (`13`).
19. The weekly speedrun is the only leaderboard, and it means redoing the full restoration (including the long holds),
    so `[INFERRED]` few players will enter it. A tycoon score (park value, weekly) would fill the board.
20. Voxel guests next to the smooth PBR world clash in style. The theme risk is low: `[SEEN]` the `minecraft` rubric (CFG
    1130303889, `theme-taxonomy.json`) says *"Do NOT tag a game just because is blocky ... has cubes"*, and it needs a
    cube-block world that you break and place. Our world isn't one. What the LLM reads (cover? code?) is `[UNKNOWN]`,
    so keep blocky people off the cover's focal point.
21. `lib.share` passes the Polaroid `image`. `CLAUDE.md` says no image unless the owner asks; the approved plan
    specifies the Polaroid, so this is owner-approved. Noted only.

## Backend gate check (`[SEEN]` only)

| Gate | State | Source |
|---|---|---|
| `capabilities.needs` only `optional`/`{}` | PASS: `{"haptics":"optional"}` | `[SEEN: 163l_g10al3p5.js mod 819997/532269]` |
| No `craft`/`mine` in title | PASS: "Sunset Carnival: Theme Park Revival" | `[SEEN: CFG 1130303889]` |
| `lib.saveUserGameState` + weekly leaderboard + `lib.share` | PASS (save/reload round trip proven by touch) | `[DESIGN CHOICE]` on `[SEEN]` CFG 3478718458 |
| 0 `console.error` (`GAME_ERROR`) | PASS (0 in all 5 runs + bundle test) | `[SEEN: 0y644js3sinla.js]` |
| Still WebP cover before `publish_game` | NOT ASSESSED (owner's cover; private, no publish today) | `[SEEN: 2026-12-02T1145-gif-thumbnails]` |
| Load time | NOT ASSESSED on a phone: bundle test `startSec: 4` (SwiftShader, local); `tools/load-time.js` times out because the game has no `__load.done()` hook. Plan claimed <1.8 s. | `[STUDIO RULE]` ~2 s first frame |

## Evidence (this folder)
`01`..`13` key shots at 540 px wide, `*-crop2x.jpg` crops, `sheet-{plain,stuck,held,reuse,p640}.jpg` (every audit
step per mode), `touch-audit-log.txt`. Full-size originals were reviewed at 720x1560 (2x).
