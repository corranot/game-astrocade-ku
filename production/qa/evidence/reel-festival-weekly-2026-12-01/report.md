# Reel & Hatch: weekly Festival of Lights in every sea, 1 Dec 2026

Game `01M6H8H0CNN2WGAA3VE9GEAFF9`. Live before this work: `01M8NEDYDVMS708641W4F6QM30` (30 Nov 05:21 UTC); its
95 files were pulled and matched this folder byte for byte. Draft saved 1 Dec as `01M8REZMA0CQQJJK3GJC0XJ6BV`
(sync_token `262e82352a329a7d74ae336780a30fad`), pulled back: all 95 files equal this folder (game.js differs only in
`\uXXXX` escapes, which the server stores as the characters; the pulled game.js is the copy in the repo). Not
published: waiting for the coordinator's review.

## Why this update

The 1 Dec dig (`production/market/2026-12-01T0820-deep-dig/report.md`) asks for one real content and retention update
before about 3 Dec: Reel & Hatch has our best sessions (p50 111 s, 20.5% over 5 min) and sits 6.9K plays under the
Players' Choice floor. The game already has missions and a pier chest, play-time gifts up to 30 min, a 7-day gift,
away earnings, Golden Spot and a codex, so another daily system would add nothing. Two real gaps were found in code:

1. **The Festival of Lights ended on 2 Dec 18:16 UTC** (`FESTIVAL_START_MS` + 7 days). After that the game had no
   live event at all.
2. **Lantern Eggs dropped only in sea 11, Crystal Reef** (unlocked at 180M cash). Almost every player saw the
   festival badge but could never catch its egg.

## What changed

| Change | Where |
|---|---|
| The festival repeats every week, forever; the badge counts the days left in this week ("Festival of Lights · 2d left" now, 7d on 2 Dec after 18:16 UTC) | `js/event_rules.js` `festivalActive`, `festivalDaysLeft`, `festivalWeek` |
| Lantern Eggs drop in every sea after the tutorial (TUT.DONE); 8% per egg in seas 1-10, 12% in sea 11 as before | `canRollFestivalEgg`, `festivalDropChance`, `rollEgg` in `js/05_data.js` |
| First Lantern Egg is guaranteed by the 6th egg after the tutorial for a player who owns no festival creature (pity, session counter) | `festivalPityDue`, `FESTIVAL_PITY = 5` |
| A Lantern Egg hatches by the sea it was caught in, so early seas get no late-sea income: seas 1-2 common/uncommon 75/25, 3-5 uncommon/rare 70/30, 6-8 rare/epic 65/35, 9-11 the original rare/epic/mythic 55/35/10 | `FESTIVAL_BANDS`, `eventCreaturePick(creatures, roll, sea)` |
| Two new festival creatures for the first seas: Lantern Guppy (common, rose) and Lantern Crab (uncommon, orange); names in en/id/es/pt/ar like the other festival names | `CREATURES` ids 70, 71; `js/strings.js` |
| Every festival creature carries a small glowing sky lantern that bobs above it (one shared geometry and material) | `skyLantern()` in `js/40_mob.js` |
| Golden Spot and the lucky upgrade no longer turn a Lantern Egg into another egg, and the lucky upgrade never rolls a Lantern Egg | `clockEgg`, `eggOf` in `js/58_clocks.js` |

Session effect intended (INFERRED, to read in analytics): a new player finishes the tutorial in about 2-3 min, gets a
Lantern Egg within about 5 more eggs and a new codex creature 90 s later, which lands around minute 5-7: the bucket the
dig wants to grow. The weekly countdown gives a reason to come back. Pre-tutorial rolls are byte-identical to before
(the legacy-roll test still passes). Nothing is platform-specific, so web and app players get the same update.

## Checks

- Unit tests: all 20 test files pass, with new cases for the weekly window, every-sea drops, the tutorial gate, pity,
  per-sea bands (no mythic before sea 9) and a first-sea hatch. `tests/load_data.mjs` now imports the real
  `event_rules.js` instead of a stub, so the data tests run the real festival rules.
- `bash tools/ci-checks.sh prototypes/reel-and-hatch/`: ok.
- Feed bundle test on the pulled draft: starts, 0 errors, tap reaches host, 74 draw calls, 108K triangles (same as
  the live build).
- Bundle grows by about 5 KB; no new asset, no new request.
- Screens at 360x780 (en, id, ar), saves set up with a Lantern Egg in the bag and festival creatures on the farm:

| Shot | Shows |
|---|---|
| `01-360x780-en-hud-festival-lantern-egg-in-bag.jpg` | HUD with the festival badge in the left column, Lantern Egg in bag slot 2 |
| `02-360x780-en-farm-lantern-creatures.jpg` | Farm panel listing Lantern Guppy and Lantern Crab |
| `03-360x780-en-codex-lantern-creatures.jpg` | Codex 7/71 with all five festival creatures and their lanterns |
| `04-360x780-id-hud.jpg`, `05-360x780-ar-hud.jpg` | Badge localized (id "Festival Cahaya · sisa 2 hari", ar right-to-left) |
| `06`-`10` crop2x | Badge en/ar, farm rows, codex cards, bag slot |

Copies in `/mnt/project-files/reel-hatch/festival-weekly/`.

## Risks and what was not checked

- A Lantern Egg caught in the sea and run home was not driven end to end in the browser (the cast/chase needs real
  play); the catch path is the existing one for egg 47 and the roll is unit-tested. Ask for one real-play screen in
  the coordinator's review if wanted.
- The pity counter is per session, so a player who never hatches a festival creature gets at most one guaranteed
  Lantern Egg per session.
- The Lantern Egg keeps its Mythic carry weight, so the run home is a little slower than a common egg in sea 1.
- Phone FPS not measured on a real phone (software GL only; draw calls and triangles unchanged in the feed view).
- The other 41 languages show the two new names in English, like the earlier festival names.

## Owner complaints checklist

| Item | Result |
|---|---|
| Text on everything | New creatures have names and rarity text; badge has words |
| Tidy HUD grid | Unchanged layout; badge sits in the existing left column slot |
| Panels fit content | Farm and codex panels unchanged |
| Layered effects | Lantern catch already plays golden + gift stings; new sky lantern adds a living detail |
| Active characters | Lanterns bob and turn; creatures keep their idle animations |
| FTUE | No Lantern Egg before the tutorial ends |
| Fast first load | +5 KB, no new asset |
| Checked on the real draft | Draft pulled back, 95 files compared, bundle test run on it |

## aaa-graphics scorecard (this change only)

Silhouette 8, Material 8, Lighting 8, Color 9, Motion 8, VFX 7, UI 8, Readability 9, Performance 9, Identity 9.
The lantern is small at codex-card size; it reads as a warm glow, not detail.

## Round 2 (coordinator review fixes)

Draft `01M8RHG5V5Z1R7V24H0ZBX807S`, pulled back and matched to the repo (95 files; escape-only differences in game.js).

1. Touch devices never show keyboard help: keydown switches to desktop only when the host does not declare touch
   (`js/06_device.js`). All round 2 shots use CDP touch emulation (isMobile, hasTouch), no key presses.
2. LUCKY chip: the timer shows only while a timed boost runs (`js/80_ui.js`); a permanent x1.25 shows "X1.25".
3. Real play flow at 360x780 touch: a bot follows the guide, casts, reels, places the egg, waits and hatches. From a
   post-tutorial save it caught the Lantern Egg on egg 4 (77 s, pity) and hatched a Lantern Crab at 179 s, no console
   errors. Tutorial steps 0 to 5 from a fresh save were also driven by touch (`r2-14-tutorial-start.jpg`).
4. Hatch reveal for festival creatures: ten sky lanterns with an additive glow rise in a ring around the creature,
   with a golden chime (`lanternSwarm` in `js/40_mob.js`, used by `cutHatch` in `js/78_cut.js`). One shared sprite
   material and one shared lantern geometry.

Shots: `r2-11-touch-lantern-catch.jpg`, `r2-12-touch-lantern-hatch.jpg`, `r2-13-touch-farm-after.jpg`,
`r2-14-tutorial-start.jpg` and their `-crop` 2x crops.

Scorecard after round 2: VFX 7 -> 8 (hatch swarm), UI 8 -> 9 (no stray 0:00, no keyboard hint on touch); others
unchanged.

Checks: 20 unit test files pass, bundle test no errors and no fails, ci-checks pass.

## Round 3 (coordinator review fixes) and publish

- Farm labels never overlap: neighbour-farm egg tags and own-farm tags now share one declutter pass, clamped with
  the measured width, stacked up to two rows before hiding, at least 8 CSS px apart (`js/60_farm.js`,
  `js/62_neighbors.js`, `js/00_core.js`). Runner name tags use real sizes plus 10 px (`js/70_play.js`). Touch bot
  measuring every visible tag pair: 0 overlaps in two 240 s runs and a 70-step crowded-farm probe.
  Regression test `tests/tag_declutter.test.mjs` (fails on the old code).
- Lantern creatures hatch on a warm gold dim and rays (`#ffb547`) so the lanterns read (`js/78_cut.js`).
- Cash chip and top buttons missing in r2-13: by design, the context HUD fades them while the hero walks and
  brings them back after 1.2 s standing still (`js/81_hudctx.js`). r3-13 is taken standing still.
- Found in the same pass: the rare-catch card covered the move controls and its close button was a bare glyph.
  It now sits above the controls (62 px clear of the hotbar) and the button says Close (`js/88_event_ui.js`).

Shots: `r3-12-lantern-hatch-gold`, `r3-13-farm-tags`, `r3-14-rare-share-card`, each with 2x crops.

Draft `01M8RM58N6GAAEZTBBMNDW7YD4` pulled back and matched; published 1 Dec 11:00 UTC (approved), publish
version `01M8RM77DQ1NGMWRCEFNJ82MY3`, player saves and leaderboard kept.
