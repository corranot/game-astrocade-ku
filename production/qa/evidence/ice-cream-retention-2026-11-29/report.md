# Ice Cream Roll Art: retention kit (29 Nov 2026)

Game `01M7Y5W8MM2NWA5KPRQN4GNRC8`. Base: the live build (version `01M8EYEY1MEEVEAEZ66FHRR7RN`,
published), adopted into `prototypes/ice-cream-roll-art/` first because the repo was behind it
(winter flavours, one-tap share, cup photo). New private draft: **`01M8M6VBSNH510RZENM8B0D8YA`**
(current draft, `is_published: false`). Not published; no thumbnail touched.

## Where sessions end

| Point | Measured or inferred | Evidence |
|---|---|---|
| Median session about 106 s | measured (platform stats from the brief) | |
| Hook cup about 20-25 s for a person, a full cup about 45-75 s | inferred from code (step timings) | bot on a software GPU: first cup 36-72 s, second 97-141 s |
| The median player leaves around the second rating card, between cups | inferred | 106 s = hook cup + one full cup |
| Old build: gift box every 3 cups (about 3 min, past the median); daily gift as a separate card after cup 2 with no future shown; no goal on screen during play | measured by reading live code | live `game.js` |

## What was added (one batch)

- Gift box that fills with active play: first at 45 s, then every 75 s (`retain.boxFirstS`, `boxEveryS`);
  idle over 10 s and the hook cup do not fill it. Opens between cups.
- Two task chips (serve cups, earn stars, add toppings, perfect pours, draw art) pay coins by themselves
  (gold chip, coin sound, rising "+N", coin-pill bump), then the next task slides in.
- 7-day daily gift on the first cup's rating card each day ("Day N", 7 pips, coins; "Tomorrow" once
  claimed). No streak loss. Claim mark stays in the existing `lastDaily` field.
- Next button with a countdown ring (rating card and opened gift).
- A word under or on every icon and button (top bar, tray, swatches, cup styles, badges, freeze, close,
  gift tile, chips) in all 7 languages (en, es, id, vi, hi, bn, ar RTL).
- Bug fix: a slow save read gave up after 4 tries; now retries with a 6 s cap.
- Rules in pure `retain.js`, numbers in `game_config.json` `retain`; old saves merge (`mergeRetain`),
  new fields validated; dt clamped to 0..0.05.

## Load (3 Mbps profile, 360x780, SwiftShader; first canvas, ms)

Before and after run interleaved in the same minutes (machine heavily loaded by a parallel test run).
Quiet-machine live baseline earlier: plain 1389, handover 1444.

| Build | plain (3 runs) | median | handover (3 runs) | median | KB to first frame |
|---|---|---|---|---|---|
| Live (before) | 1689, 1822, 1487 | 1689 | 1582, 2032, 1556 | 1582 | 785 |
| Draft (after, from the pulled draft) | 1820, 1656, 1681 | 1681 | 1854, 1713, 1536 | 1713 | 809 |

No measurable regression on plain load; handover +131 ms median is inside the run spread (~500 ms).
Payload +24 KB (mostly strings for 7 languages). No errors.

## Checks

| Check | Result |
|---|---|
| `node logic.test.mjs` | 24 passed |
| `node retain.test.mjs` | all ok (22 assertions) |
| `node --test tests/logic.test.mjs` | 6 pass, 0 fail |
| `node layout.js` | 38 ok, all even |
| `node playtest.js` | 39 ok, all passed |
| `node soak.js 10` | 35 ok, all passed (10 tasks paid, 9 boxes in 10 cups, GPU flat) |
| `node retain-shots.js` | 266 ok |
| `node look.js` (7 languages x 9 screens) | all screens inside, no errors |
| `bash tools/ci-checks.sh` | all checks passed |
| `node tools/astrocade-bundle-test.js` | fail [], tap reached host, 65 draw calls, 14.8k tris |
| Draft pulled back | 11/11 files byte-equal to the upload set |

## Scorecard (per shot, out of 10)

| Shot | Score | Note |
|---|---|---|
| 03 cup 2 tasks | 9 | task row even, all labelled |
| 04 rating day 1 + Next ring | 8 | cup photo washed out (pre-existing) |
| 07 cup 3 task paid | 8 | bubble's lower row hidden by the board during the "Today's special" beat (pre-existing) |
| 08 next task slid in | 9 | |
| 09 gift ready | 9 | |
| 10 / 11 gift card, open + ring | 9 | |
| 12 task paid mid-cup | 9 | |
| 13 VIP freeze | 9 | |
| 14 draw step | 9 | buttons start 8 units below the cream sheet |
| 15 shelf | 8 | mostly empty grid for new players (pre-existing) |
| 16 / 17 Indonesian 360x640 | 9 | |
| 18 / 19 Arabic 360x780 | 8 | RTL mirrored; fixture card photo empty (fixture skips to serve) |
| 20 / 21 tablet 768x1024 | 9 | |
| crops c01-c14 | 9 | labels inside, 8+ inner padding measured |

## Owner-complaints checklist

- Text on everything: done for every new control plus top bar, tray, swatches, badges, freeze, close.
  Open: order-bubble items and rating part icons still have no word.
- Tidy HUD grid: 8-unit grid, 16 margins, task row 96 high, top bar 80, measured.
- Tidy text inside buttons: padding measured 10-35 units, centred, fitted per language.
- Panels fit their content: rating and gift cards even; shelf grid still mostly empty for new players.
- 1:1 controls, audible music, active characters, FTUE, cinematic beats: unchanged by this kit.
- Layered effects: task paid = gold + sound + rising coins + pill bump + shine; ready box wiggles.
- Guidance hero-to-goal, hero framed: not applicable.
- Fast first load: no regression measured.
- No clipping: no text cut in 7 languages.
- Goal clear at first sight: task row says what to do next in words.
- Checked on the real draft: pulled back, byte-compared, its bundle load-tested.

## Not known / still open

- Real retention effect needs publish + 48 h of plays.
- Phone frame rate only measured on a software GPU.
- Pre-existing: washed-out cup photo, letterbox on tall phones, empty shelf grid, no words on bubble
  items and rating part icons, board covering the bubble during the "Today's special" camera beat.

Full-size shots: `/mnt/project-files/ice-cream-roll-art/retention/` (33 JPGs). Shrunk copies here.

## Round 2 (29 Nov, after the lead's visual review of shots 03, 04, 10)

New private draft **`01M8MBPDENG8H5YNQ6V44PB450`** (current draft, `is_published: false`; pulled back, 11/11 files
byte-equal). Not published.

| Review point | Fix |
|---|---|
| 1. Letterbox at 360x780 | `#app` fills the screen; `--u` = min(w/720, h/1280); top bar on the top safe edge, task row on the bottom safe edge (16 margins, `env(safe-area-inset-*)`); tray buttons stay above the bottom 13.2%; screens taller than 9:16 widen the vertical FOV so the plate keeps its width and place, and more shop shows above and below. Dims and cards reach every edge (measured 0,0,0,0 at 360x640, 360x780, 430x932, 768x1024). |
| 2. Washed-out cup photo | The render target already stores sRGB; the code applied a second linear-to-sRGB curve. Removed in both photo paths; photos also render at their own 9:16 aspect and FOV. |
| 3. Missing words | Word under each order item, under each rating check (item names, Spread, Rolls), and a key "Done / Missed" for the tick and cross; 7 languages incl. Arabic RTL; long names get a short form in small tiles (Mallow, Melon, Snow; vi Kẹo dẻo; id Marsmelo). |
| 4. Bubble half empty | Tiles in a balanced centred grid (<=4 one row, else 2 rows), 16 units (8 px) inner padding, bubble height follows content, pour bar follows it; bubble sits above the 3D plate and below the HUD. |
| 5. Gift card | unchanged |

Checks (final code): unit 24 + retain ok + 6/6; layout 38 ok all even; playtest 39 ok; retain-shots 370 ok
(new: fill and dim at 4 sizes, a word under every order item and check, bubble centred and 16 inside);
ci-checks all passed; bundle test fail [], 68 draw calls, 14.8k tris.

Load (3 Mbps, 360x780, interleaved, 3 runs each, first canvas ms): live plain 1572/1406/1506 (median 1506),
draft plain 1471/1628/1496 (1496); live handover 1553/1505/1363 (1505), draft handover 1607/1613/1603 (1607);
812 KB vs 784 KB to first frame. Within run noise.

Shots: `r2/` here (shrunk) and `/mnt/project-files/ice-cream-roll-art/retention/r2/` (full): before/after 03 and 04 at
360x780 and 360x640, Arabic 360x780, Indonesian 360x640, 430x932, tablet, gift card, crops c15 (order words) and c16
(check words) per size and language.

Open: on 360x640 a two-row order covers the plate's far rim a little (the bubble now draws above it); bubble and
check labels are 20 units (10 px at 360 wide) and may shrink to 65 % for the longest names; fixture rating cards
(served without play) show an empty photo, the played flow shows the real one.

## Round 3 (29 Nov, label size and duplicate names)

New private draft **`01M8MHB52X3PV7FBVKZ5BKDDCR`** (current draft, `is_published: false`; pulled back, 11/11 files
byte-equal). Not published.

| Review point | Fix |
|---|---|
| 1. Labels below 9 px | No shrink floor below 18 units (9 px at 360 wide); measured smallest 19 to 20 units on every screen checked. Long names use short forms with soft hyphens and wrap onto two lines (Straw-berry, Blue-berry, Choco-late, Snow-flake; Melon, Mallow; id Se-mangka, Marsmelo). Order tiles 86 wide, bubble column 400, check tiles 88, tray slots 112. |
| 2. Duplicate "Strawberry" | The strawberry base has its own name: en Pink milk, es Leche rosa, id Susu pink, vi Sữa dâu, hi गुलाबी दूध, bn গোলাপি দুধ, ar حليب وردي. Also fixed: vi gummy and marshmallow both read Kẹo dẻo (marshmallow is now Kẹo xốp). New unit test: base, fruit and topping names are all distinct in every language. |

Checks: unit 7/7 (logic.test.mjs) + retain + logic ok; layout all even; retain-shots 400 ok (new: no word under 18
units, every word fits its control at 360x640 x7 languages, 360x780, 430x932, 768x1024); playtest 39 ok (one
loading-overlay race under machine load fixed in the test: it now waits for the loader to clear); soak 4 cups all
passed; bundle test fail [], errors []. Load not re-measured: the change is text and CSS only (+1.5 KB).

Shots: `r3/` here (shrunk) and `/mnt/project-files/ice-cream-roll-art/retention/r3/` (full): after 03 and 04 at
360x780 and 360x640, crops c15 (order words) and c16 (check words) at 360x640 en/id, 360x780 en/ar, 430x932, tablet.
Round 2 crops in `r2/` are the before.

Open: on 360x640 a two-row order still covers the plate's far rim a little; fixture rating cards (served without play)
show an empty photo, the played flow shows the real one.

## Round 4 (29 Nov, coordinator layout review)

New private draft **`01M8MJK9MB1VYYEPH842QWXHQ5`** (current draft, `is_published: false`; pulled back, 11/11 files
byte-equal). Not published.

| Review point | Fix |
|---|---|
| 1. 3-item bubble with empty side | The bubble is as wide as its tiles (shrink to fit, still 16 from the screen edge on the button column); the bar under it takes the same width. Tiles were centred before; the extra width read as empty. |
| 2. Bar without a word | The bar says what it measures, per step: Fill to the stripes / Cover the plate / Freeze it, in 7 languages, 20 units with a white halo, over the fill. |
| 3. "0/3" on the fruit art | The count sits on the tile's top corner (tile top padding 18, icon 52); the done tick takes that corner when the fruit is complete. Measured: no overlap with art or name. |
| 4. "Unlock" pill | The pill tracks the next cup style only, so it reads New cup (Vaso nuevo, Gelas baru, Cốc mới, नया कप, নতুন কাপ, كوب جديد). |
| 5. Two-row order over the plate at 360x640 | When the bubble plus its bar would reach the plate, the view eases smaller around the plate's near rim and down so the far rim stays 8 px clear (camera zoom plus view offset; snapshots unaffected). 360x780 and 430x932 need no change; 360x640 with a 7-item order shows the plate at 76 %, a 3-item order at 96 %; tablet 768x1024 7 items 77 %. |

Checks: unit 24 + retain + 7/7; layout all even; retain-shots 444 ok (new: bubble as wide as its tiles, counts clear
of art and words, bar word, far rim 8 px or more under the order and bar); playtest 39 ok; bundle test fail [],
errors [], 67 draw calls.

Shots: `r4/` here (shrunk) and `/mnt/project-files/ice-cream-roll-art/retention/r4/` (full, 2x): pour step at 360x780
and 360x640 with 3, 4 and 7 items; crops c06 top bar, c15 4-item order, c17 count badge, c18 bar word, per size.

Open: on 360x640 and tablets a 7-item order makes the plate noticeably smaller (76-77 %); the alternative was letting
the tray cover the plate's near edge during pour, fruit and draw.
