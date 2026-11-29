# Reel & Hatch retention update, 29 Nov 2026

Game `01M6H8H0CNN2WGAA3VE9GEAFF9`, 25 days old (update boost ends about 3 Dec). Round 1 draft
`01M8M2FRATGM8G4ZXYEXAGVFGZ` (16:33 UTC); round 2 draft `01M8M40SDX0XQ064XGQJK1VNEN` (17:00 UTC, sync_token
`ad0f055fb1faf1a5035f882bc88e6fe0`). Published once 29 Nov 17:01 UTC as version `01M8M436J0TFGG13ENETW3WN0B`
(pending Astrocade review; live stays `01M8E284K795RY135G7D2BS5KM` until it clears). Source: `prototypes/reel-and-hatch/`
(pulled from the live build; the draft was pulled back and all 95 files are identical to this folder).

## What the kit needed here (and what it did not)

The retention kit from Soap Carving and Draw It Alive is tasks, a play-time gift, a 7-day gift without a streak,
a word on every control and a tidy result card. Reel & Hatch already had most of it (seen in code and in play):

| Kit part | Already in Reel & Hatch | This update |
|---|---|---|
| Tasks | Missions pill on the HUD + pier chest every 2 missions + voyage events every 3 | none needed |
| Play-time gift | Gifts button, 12 steps from 1 to 30 min | none needed |
| 7-day gift | Daily panel with a 7-day strip (Mythic egg day 3, Secret/Divine day 7) | **was a streak**: one missed day reset it to day 1. Now counts days played (`dailyNext` in `js/gift_rules.js`, unit-tested) |
| Word on every control | Most tiles and buttons | **gear, joystick and bag count had none**: SETTINGS (existing translated key), MOVE and BAG (inline table, all 47 languages) |
| Tidy result card | Cut cards and share card already staged | none needed |

Found while checking at 360x780 and fixed in the same batch:

- **Dark bands on tall phones.** The game drew a fixed 405x720 stage, so a 360x780 phone showed about 70 px of
  dark navy above and below. The stage now grows to the phone's shape (720 to 900 stage px tall, same width);
  canvas, camera (same horizontal view, taller vertical view), world-to-screen projection, joystick home and touch
  zone, loader backdrop and cut-scene titles follow. 9:16 screens (360x640, tablet) are unchanged (H = 720).
- **Festival badge on top of the Golden Spot timer** and next to the Ranks tile: moved into the left HUD column
  (x 8), under the Golden Spot chip when it shows (y 168), else in its slot (y 134).
- **Egg-machine sign under the Gifts tile**: world signs now fade while their box crosses a HUD pill or tile.

Not done, on purpose: a second task chip (missions + chest already fill that role), new content, balance changes.

## Checks

- Unit tests: all 20 test files pass (`for f in tests/*.test.mjs; do node "$f"; done`), including the new daily rule.
- `bash tools/ci-checks.sh prototypes/reel-and-hatch/`: ok.
- Feed bundle test (host iframe 720x1280): starts, 0 errors, tap reaches host; 74 draw calls, 108K triangles.
  Same on the pulled-back draft.
- Feed handover (`run('edit')` then `run('play')`, 360x780): HUD and play come up, 0 errors (shot 21, 22).
- Layout measured in stage px at 360x640, 360x780, 390x844, 430x932, 768x1024, and en/id/ar at 360x780:
  no HUD element overlaps another, every tile word fits its tile, no world sign visible under the HUD.
- Load: playable title ("TAP TO PLAY") on 4x CPU + 4G, software GL: live build 8.3 / 7.8 / 8.0 s, this build
  8.2 / 8.2 / 8.3 s: unchanged within noise (the change adds about 2 KB). Field time to first interaction is
  4.5 to 5.1 s and is load-bound; not touched here.
- Phone FPS: not measured on a real phone (software GL only).

## Owner complaints checklist

| Item | Result |
|---|---|
| Text on everything | Pass: gear, joystick, bag now have words; checked en, id, ar |
| Tidy HUD grid | Pass for new items: left column x 8, 8 px gaps (134, 168); tiles unchanged. Left pills keep their existing varied widths |
| Text inside controls | Pass: tile words fit (fitTx), MOVE/BAG pills 8 px side padding |
| Panels fit content | Unchanged (daily, gifts, missions panels) |
| 1:1 controls | Joystick follows the thumb; zone is the bottom 240 stage px of the left half, as before |
| Hero framed, no bands | Pass: full screen on tall phones, hero centred (shots 03, 18-20) |
| Fast first load | Unchanged (see Load) |
| Checked on real draft | Pass: pulled back, 95/95 files identical, run in the host harness |
| FTUE, cinematic beats, music, characters | Unchanged; tutorial coach follows the moved joystick (shot 18) |

## Shots

Full size in `/mnt/project-files/reel-hatch/retention/` (2x for phone shots), shrunk copies here.
00 live build before (bands, overlap) · 01-05 360x780 title, daily day 5 after missed days, HUD, gifts, missions ·
06-07 2x crops en · 08-10 id · 11-13 ar · 14-17 360x640, 390x844, 430x932, 768x1024 · 18-20 new player,
biome cut, cast meter · 21 after feed handover · 22-23 pulled-back draft (handover, Arabic HUD).

## Round 2 (review fixes, 29 Nov)

| Review item | Fix | Measured at 360x780 (en, id, ar) |
|---|---|---|
| Mission pill text on edges and bar | Pills 60 px tall, column gap 3 px | inner padding 9/9 px, text clear of the bar |
| Tile words about 9 px | Tiles 64 px, words 12 px; long words shrink to 11 px minimum; short gear word in 14 languages (id SETELAN) | every word inside its tile in all 47 languages |
| Daily header tiny, claimed cells | Header 20 px; claimed cells get a green check badge | shots r2*-02 |
| Boost badge on the panel corner | Badge seated inside the speed pill (8 px from top and right) | speed pill padding 8.5/8.5, badge clear of "Next" line |
| Golden Spot and festival not on grid | One left column (x 8, width 218) stacked by `js/81_hudctx.js`: cash 8, speed 52, mission 120, Golden Spot 188, festival, rival line and offer card each 8 px under the last visible one; toasts start below the column | gaps all 8 px |

Root cause of the old misalignment: `hudCtx` stacked the pills at `8 + row*42` and `rankTick` pinned the rival line
on top of the speed pill; both now use the one column. A second bug was found and fixed: `fitTx` compared the
on-screen text width (scaled by the stage) with the unscaled box, so long words never shrank on phones.

Checks: unit tests pass, `ci-checks` ok, feed bundle test 0 errors and tap reaches host, feed handover 0 errors,
layout measure 0 fails at 360x640, 360x780, 430x932, 768x1024 (id) and 360x780 en/id/ar. Pulled back: 95/95 files
identical (game.js copied from the server). Shots r2en/r2id/r2ar 02 (daily), 02c (2x daily crop), 03 (HUD),
06 (2x top crop), 07 (2x bottom crop).
