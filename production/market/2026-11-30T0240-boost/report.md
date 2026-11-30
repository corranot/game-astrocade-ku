# Which of our games is the algorithm boosting now? (30 Nov 2026, 02:35-03:00 UTC)

Read only. Asked by Larisha: "dari semua game2 lengkapku yang lagi diboost algo apa aja? dan kenapa?"
Follows `../2026-11-29T1530-traffic/report.md`.

## Sources

| Data | Source | Time (UTC) | Kind |
|---|---|---|---|
| Daily plays 14 d, CTR 7 d, session buckets 7 d, all 63 public games | Owner analytics `/v3/analytics` in the owner's signed-in Chrome, page headers replayed: `analytics-daily.txt` | 02:45-02:58 | measured |
| Home rows, 24 rows, US guest, seed 12345 | `node tools/row-crawl.js`: `rows-2026-11-30.json` (ids only) | 02:36 | measured |
| Players' Choice, 30 fresh guests, random seeds | `pc-seeds.js`: `pc-30-draws.json` (ids only) | 02:40 | measured |
| Public play counts | MCP `list_my_games` vs traffic snapshot `traffic-data` 01:48 | 02:35 | measured |

"Boost" here means the feed is serving a game more than before, read from its daily plays against the
account trend, and from row placement. Feed impressions are not exposed, so the cause is always INFERRED.

## Account context

Account daily plays: 26 Nov 50.4K, 27 Nov 76.0K, 28 Nov 67.9K, **29 Nov 53.2K** (the 15:36 projection of
66K did not hold; the evening rate fell to about 1.5K/h). 30 Nov so far 2.6K in about 2.8 h.
Account 29/28 Nov = **x0.78**. A game above x0.78 gained ground; below lost it.

## Verdict per game

| Game | 26, 27, 28, 29 Nov | 29/28 | Feed now | CTR 29 Nov | p50, 2 min+ | Status | Likely reason |
|---|---|---|---|---|---|---|---|
| Block Smash Crew | 47, 80, 166, 316 | **x1.90** | Arcade #55/89 (was Action #49) | .39 | 115 s, 43% | **Rising fast** (seen) | Deepest sessions of the account (p50 115 s, ranking = depth) plus cover C live 29 Nov 16:39 (CTR .33 to .39). Doubling daily for 3 days: exploration pool widening (inferred) |
| Paws & Chaos | 815, 1239, 1623, 1725 | **x1.06** | no row | .60 | 61 s, 23% | **Rising** (seen) | 5-day-old game still in its exploration ramp; retention kit 29 Nov; steady CTR .60 (inferred) |
| Reel & Hatch | 589, 831, 1846, 1851 | **x1.00** | left Farm #12 | .53 | 112 s, 44% | **Holding high** (seen) | Deep sessions + retention kit 29 Nov 17:01 (update boost, game 26 d old, still <=30 d). Left the Farm row, so the plays come from the personal feed (inferred). Very few plays in the first 3 h of 30 Nov: watch |
| Tiptoe & Hatch | 77, 126, 146, 148 | x1.01 | Incremental #67/100 | .60 | 98 s, 38% | Holding (seen) | Deep sessions; new cover 30 Nov 01:10 too recent to read |
| 3D Date Stylist | 119, 162, 155, 156 | x1.01 | no row | .50 | 82 s | Holding (seen) | Old game riding the 26 Nov platform surge |
| Martabak Master | 72, 128, 114, 114 | x1.00 | no row | .34 | 83 s | Holding | same |
| NEKO ZOOMIES | 430, 598, 654, 634 | x0.97 | no row | **.73** | 69 s, 28% | Holding (seen) | Best CTR of the account; young (5 d) |
| Ice Cream Roll Art | 515, 1763, 1222, 1164 | x0.95 | Cooking #43/90 (back) | .61 | 108 s, 42% | Holding (seen) | Deep sessions, retention kit 29 Nov, back in the Cooking row |
| Draw It Alive | 18.4K, 29.8K, 33.0K, **28.4K** | x0.86 | **Trending #9/30** (was #6) | .60 | 89 s, 38% | **Biggest boost, past its peak** (seen) | Still in Trending and 53% of the account; first fall after 4 rising days. Ch 8 went live 02:20 UTC 30 Nov: a fresh update on a 10-day-old game gets the update boost (inferred). Too early to read (30 Nov so far 1,246 = 48% of the account) |
| Tame a Dragon | 36, 145, 102, 93 | x0.91 | no row | .51 | 64 s | Small, steady | platform surge |
| Grab and Park | 480, 597, 600, 513 | x0.86 | no row | .66 | 64 s | Flat | new cover 30 Nov 01:15 not readable yet |
| Rub It Away | 11.4K, 12.4K, 10.0K, 6.8K | x0.68 | no row | **.49** (.58 a week ago) | 87 s | **Decaying** (seen) | CTR slide; cover A live 29 Nov 16:11 shows no lift yet (30 Nov share 7.8% vs 12.7% on 29 Nov) |
| Pin & Bloom | 242, 493, 870, 548 | x0.63 | no row | .55 | 75 s | Decaying | - |
| Soap Carving | 15.2K, 24.6K, 14.5K, 8.7K | **x0.60** | no row | .67 | 71 s, 29% | **Decaying fast** (seen) | Test-window boost over; 2 min+ only 29% vs Draw 38%; retention kit did not stop the fall |
| Splash Master #1 | 407, 649, 773, 323 | x0.42 | no row | .69 | 65 s | Dropped | 28 Nov spike was the surge; new cover 30 Nov 01:10 |
| Mow Mow Meadow | -, -, -, 63 | new | no row | .33 | 66 s | **Not boosted** (seen) | Test window, little exposure, low CTR |
| Snowy Snapshot, Wonder Sprout | 30-37 a day | - | no row | .26, .27 | 38 s, 31 s | Not boosted | Low CTR and short sessions; 27-31% of plays under 10 s |

The other ~40 games had under 60 plays a day on 29 Nov: no boost. The 38 new covers (29-30 Nov) and
12 covers on >30-day games (30 Nov 01:06-02:03 UTC) are too recent for a full day of CTR; read them about 2 Dec.

Players' Choice: none of our games in 30 fresh draws (102 distinct games). Rows for our games:
Draw It Alive Trending #9, Block Smash Crew Arcade #55, Ice Cream Cooking #43, Dum Biryani Rhythm #16/21,
Tiptoe & Hatch Incremental #67, Voxel Wonderland Creative #89/91 (new). Left since 29 Nov 15:36: Reel & Hatch (Farm #12).

## Why, in one line

The feed rewards depth of engagement: the games gaining share (Block Smash Crew, Reel & Hatch, Ice Cream,
Tiptoe & Hatch) all have p50 near or above 100 s and 38-44% of plays past 2 min, while the falling ones
(Soap, Rub, Pin & Bloom) sit at 29-36%. Young games (Paws & Chaos, NEKO) still get exploration traffic.
Draw It Alive is the only game in a top row (Trending) and carries half the account.

## Actions to ride the boost

1. **Block Smash Crew next.** It is the fastest riser and 8 days old (update boost still applies). Queue a
   retention round (longer chain of buildings, a return reason) as one publish; its cover publish was 29 Nov
   ~16:30 UTC, so the 24 h rule allows the next publish from 30 Nov ~16:30 UTC (build and save as a draft before that).
2. **Draw It Alive: read ch8 at 30 Nov ~12:00 UTC** against 28.4K. If Trending holds, keep the chapter
   cadence (every ~24 h); if it slips out of Trending, the share moment is the next lever.
3. **Reel & Hatch and Paws & Chaos: do not touch for 24 h**, they gain share on their 29 Nov kits; recheck
   Reel's early-30 Nov dip in the 06:30 UTC snapshot.
