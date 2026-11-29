# Draw It Alive retention kit, 29 Nov 2026

Private draft `01M8KEM7TT1Q3WFSA2TY334WMD` (round 2; round 1 was `01M8KCXDC7CQ99G0P1F5DK8B11`) on game `01M7S3R108GQ3T2VKX5P9412MT` (live stays the 27 Nov build
`01M8DZA1Q8NKE9RXG0B6FZDHHT`). Not published. Full-size shots and 2x crops: `/mnt/project-files/draw-it-alive/retention/`.

## Diagnosis

Measured (platform analytics, 7 days): under 30 s 22.5%, 30-60 s 15.8%, 1-2 min 22.6%, 2-5 min 25.7%,
5-10 min 10.6%, 10+ min 2.8%; median 90 s, p75 194 s.

Measured (`prototypes/draw-it-alive/timeline.js`, a steady bot on the live build): the wall between chapters is on
screen at 44-68 s, 116-140 s, 197-221 s and 288-312 s, 24 s each with nothing to do; a sticker box every 2 levels
(5.6 s); all 25 pictures are drawn by 352 s. About 46% of a steady session is waiting.

Inferred: the median session ends around the first wall, the p75 session at the third wall, and the 10+ min bucket
is capped by content (the game runs out at about 6 minutes). There is no per-level funnel, and none was added.

## What was added

- Two small tasks by the paint jar (pictures, perfect pictures, stars). They pay paint drops by themselves and the
  next one takes their place, so there is always a goal that reaches across the wall.
- The daily gift is a seven-day strip that grows each day and never resets. Day 1 comes with the second picture.
- The wall shows a ring that fills while the pictures play, and a "Next" word.
- A word under every button in all 7 languages (Stickers, Share, Sound, Pictures, Back, Skip, Next), sticker set
  names, a one-line hint on each tutorial spotlight, "Pictures n / 25" on the album pill.
- The tutorial shade now covers the whole screen on tall phones and tablets (it stopped at the picture's edge).

Rules are in `retain.js` (from the Soap Carving kit, without its gift box: the paint jar already is one), numbers in
`game_config.json` under `retain`. Saves, stickers and the wall are kept; an older save just gains the new part.

## Checks

| Check | Result |
|---|---|
| Unit tests (`tests/retain.test.mjs`) | pass |
| Layout (`retain-shots.js`: 7 languages at 360x780, 360x640, 430x932, 768x1024; inside-chip padding >= 8, gaps, centring, grid) | all ok |
| Full playtest (`playtest.js`) | 167 of 167 (before the shade fix, which only sets a CSS shadow) |
| Feed bundle test on the pulled draft | started, no errors, tap changes screen, share works |
| Pulled draft vs repo upload set | byte-identical, all 8 files |
| Handover (edit then play) in the host page, 3 Mbps | 360x780 first draw 720/725 ms, 360x640 681/646 ms, no errors |
| `tools/ci-checks.sh` | pass |

Load, first canvas draw at 360x780, 3 runs each: 9 Mbps live 499/455/401 ms, draft 441/438/435 ms; 3 Mbps live
598/685/630 ms, draft 609/654/742 ms. Page 61 KB gzipped before, 64 KB after.

Frame time at 4x CPU slowdown: median 16.7 ms in play and on the wall.

## Owner-complaints checklist

| Item | State |
|---|---|
| Word on every button and goal | yes, all 7 languages; gift badge dot and progress dots have no word |
| HUD grid, equal margins, shared sizes | yes, chips on the 8 px grid, same bottom edge as the Pictures button |
| Text inside controls, padding >= 8 px | yes, measured in every language |
| Chips and badges not over a neighbour | yes; gift badge moved off the Stickers word |
| Touch targets >= 96 px | buttons yes; task chips are 64 px tall and not tappable (they pay by themselves) |
| No pre-game screen, first action a short stroke | unchanged |
| Tutorial spotlight, skippable, saved | kept; hint line and Skip word added; no new step for the tasks |
| Characters acting, alive beat, music | unchanged from the 27 Nov build |
| Right-to-left | Arabic mirrored, counts kept left-to-right |
| Small phone 360x640 and tablet | checked |

Scorecard (aaa-graphics, my own scoring from the full-size shots): play screen with tasks 8, win with gift strip 8,
wall with ring 8, tutorial hint 8.

## Left open

- On some levels a ground flower shows from under the task chips (scenery only, never a part to draw).
- The gold "task done" flash lasts 1.2 s and is not in a retained shot.
- Phone FPS is not measured on a real device.
- The strongest remaining lever for the 10+ min bucket is more content: a new chapter.

## Round 2 (visual review, same day)

Shots in `r2/`, full size in `/mnt/project-files/draw-it-alive/retention/r2/`.

- The two task chips are equal (316 px), 8 px apart, and span the gift panel's edges (40 to 680).
- The Pictures button moved from the lower right to the top row beside the jar, so the chips have the bottom row to
  themselves and each side of the top row has two buttons. Its tutorial spotlight follows it.
- Ground flowers (and two grass tufts on level 11) moved into y 976-1048, so none shows from behind the gift panel
  or a chip. Scenery under the chip row is now 0% on every level except the three where a river crosses the whole
  ground (levels 1, 6, 13).
- "Picture 2/5" under the progress dots, on the row of the buttons' words.
- The gift badge sits on the jar button's top right corner, off the jar picture and 78 px above the word.
- Sticker book: Back has its own row 54 px under the panels, the language pill has a "Language" caption, rows respaced.
- Tutorial ring is tighter (8 px around the button), so it stays off the neighbouring button.

| Check | Result |
|---|---|
| Layout (`retain-shots.js`, 7 languages at 360x780 and 360x640; en and ar at 430x932, 768x1024): chips against the panel edges, Back against the panels, badge against jar, word and next button | all ok |
| Full playtest on the final code | 167 of 167 |
| Pulled draft vs repo upload set | byte-identical, all 8 files |
| Feed bundle test on the pulled draft | started, no errors |
| Handover in the host page, 3 Mbps | 360x780 first draw 682/690 ms, 360x640 630/669 ms, no errors |

Still open: the hand of the tutorial covers part of the goal line for a
moment; phone FPS unmeasured.

## Published

Published once on 29 Nov 2026 at 11:32 UTC (18:32 WIB), on the owner's go-ahead, keeping player saves and the
leaderboard. Pre-publish: the current draft was still `01M8KEM7TT1Q3WFSA2TY334WMD` (pull answered "unchanged") and
its eight files were byte-identical to `main`. The tool answered `submitted`, `review_status: approved`, "Published
and approved; it is live on Astrocade." Right after, `list_versions` shows the publish as version
`01M8KH8M3JYKYX4J63M2N50RFK` with `is_published: false`, and the 27 Nov build `01M8DZA1Q8NKE9RXG0B6FZDHHT` still
`is_published: true`: pending Astrocade's manual review, not a failure. Do not publish again; check
`list_versions` later, then watch the session buckets for 48 hours.
