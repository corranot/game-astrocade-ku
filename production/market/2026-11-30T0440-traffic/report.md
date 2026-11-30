# Traffic and algorithm check, all games, 30 Nov 2026 04:40-04:55 UTC (11:40 WIB)

Read only. Asked by Larisha: "cek & analisis traffic semua game2ku sekarang gimana algo nya di backend astrocade
pake leanrea". Follows `../2026-11-30T0240-boost/report.md` (02:45 UTC).

## Sources

| Data | Source | Time (UTC) | Kind |
|---|---|---|---|
| Plays 28-30 Nov, CTR, today's session buckets, 40 games with traffic | Owner analytics `/v3/analytics`, owner's Chrome, page headers replayed: `analytics-today.txt` | 04:45-04:50 | measured |
| Same point yesterday | `../2026-11-29T0525-traffic/analytics-daily.txt` (read 05:26 UTC 29 Nov) | - | measured |
| 24 home rows, US guest, seed 12345 | `tools/row-crawl.js`: `rows-2026-11-30b.json` | 04:41 | measured |
| Players' Choice, 30 random seeds | `pc-seeds.js`: `pc-30-draws.json` | 04:43 | measured |
| Trending/"For you" placement, 12 fresh guests (US/ID alternating), random seeds | ad-hoc `v4/feed` calls | 04:50 | measured |
| Public plays and feed card fields | MCP `list_my_games` 02:35 vs 04:50; `v3/games?gameId=` and `v4/feed` payloads (leanrea-style read of the JSON) | 04:50 | measured |

## Account

Today 5,688 plays in about 4.75 h; on 29 Nov the same read at 05:26 showed 10,542 in 5.4 h. Per hour that is
**x0.62 of yesterday** (inferred; the analytics may lag the last hour for all games alike, so compare games with
each other, not with zero). 29 Nov closed at 53.2K (28 Nov 67.9K).

## Per game, today vs the same hour yesterday (hour-adjusted)

| Game | Today so far | vs yesterday | Share today (29 Nov) | CTR today | Today p50, 2 min+ | Feed now | Reading |
|---|---|---|---|---|---|---|---|
| Draw It Alive | 3,305 | x0.67 | **58%** (53%) | .59 | 82 s, 35% | Trending/"Discover More" in 1 of 12 draws, For you in 1 of 12 | Still the engine; slowing with the account. Ch 8 (02:20) and description (03:57) too fresh to read |
| Soap Carving | 967 | **x0.85** | 17% (16%) | .69 | 69 s, 32% | no row | Holding best of the big games; CTR up to .69 |
| Grab and Park | 59 | x0.78 | 1.0% | .57 | 95 s, 40% | no row | Holding; new cover 01:15 |
| NEKO ZOOMIES | 92 | x0.75 | 1.6% (1.2%) | .68 | 86 s | no row | Gaining share |
| Paws & Chaos | 211 | x0.69 | 3.7% (3.2%) | .57 | 62 s | no row | Gaining share |
| Block Smash Crew | 18 | x0.68 | 0.3% | n/a | 108 s, 47% | Action #55/92 | Yesterday's riser (x1.90); update published 03:54, early hours always small for it |
| Ice Cream Roll Art | 128 | x0.49 | 2.3% | .50 | 115 s, 48% | Cooking #52/94 (was #43) | Losing share; CTR .65 to .50 |
| Rub It Away | 515 | **x0.38** | 9% (12.7%) | .46 | 65 s, 29% | no row | Still sliding: CTR .46, p50 down from 87 s to 65 s |
| Cozy Room Designer | 17 | x0.22 | 0.3% | .67 | 97 s | no row | Small; new cover 01:12 not lifting yet |
| **Reel & Hatch** | **32** | **x0.07** | **0.6% (3.5%)** | no data | 174 s, 58% | **in no row** (Farm #12 on 29 Nov 15:36) | **Collapsed.** 1,852 plays yesterday; +13 public plays in 2 h 15 min. See below |
| Mow Mow Meadow | 13 | - | - | .43 | 55 s | no row | Test window; CTR rose .31 to .43 but tiny exposure |
| Others (~45 games) | under 30 each | - | - | - | - | Dum Biryani, Tiptoe, Voxel dropped out of their rows | No boost |

Players' Choice: none of ours in 30 draws (101 distinct games). Covers (12 new 01:06-02:03 UTC, 38 on 29-30 Nov):
no clear lift yet; read on ~2 Dec.

## What the backend shows (seen in the JSON, read with plain CLI tools)

1. **"Trending" is not a fixed chart any more.** The row id is still `trending` but its label is now
   "Discover More", and it is redrawn per visit: 12 fresh guests saw 220 distinct games in it, and the same seed
   (12345) shared only 3 of 30 games between 02:36 and 04:41. On 29 Nov the morning and afternoon lists shared
   0 games. So "Draw It Alive Trending #6/#9" was a moment in a rotating pool, not a stable rank; Draw is drawn
   into it in about 1 of 12 visits now.
2. **Feed is the `beam-web` experiment, group `stream`** on every row (`expName`, `expGroup`), with
   `experiment_data {realtime_gameplay_trigger:false, hide_play_count:true}`. Each card carries `sourcePool` and
   `cardBadges`, both empty for guests: the pool a card came from is not exposed to us.
3. **Theme rows are not cut by plays.** Farm holds 56 games and its last cards have 411 to 13K lifetime plays,
   yet Reel & Hatch (41.9K plays, 1.85K yesterday) is in no row at all. Each game sits in exactly one theme row
   (26 Nov dig), so Reel most likely lost its Farm tag when its 29 Nov 17:01 update was re-classified (INFERRED:
   the tag itself is not in the payload). Its traffic was row-driven, so it fell with the row.
4. **Stats are recomputed in batches**: `lastUpdatedAt` of every game we checked moved to 04:32-04:41 UTC
   together, so play counts, likes and shares on cards refresh on a cycle, not live.
5. Unchanged: `updatesReviewed:false` on approved games (updates are served without review).

## Top actions

1. **Reel & Hatch, urgent:** check the live version (01M8M436J0TFGG13ENETW3WN0B) opens and plays on a phone, then
   compare its description/title with the old one; if the update shifted it off farming/fishing words, restore
   farm wording in the description through `save_draft` (applies at once, not a publish). A broken game is an
   urgent fix under the 24 h rule.
2. **Rub It Away:** CTR .46 and median down to 65 s: the first minute is losing people, not only the cover.
   Look at today's first-30-s drop before another cover change.
3. **Draw It Alive:** read ch 8 at about 12:00 UTC (target: share back above 55% and the rate above x0.67).
   Discovery slots are rotating, so depth (p50, 2 min+) is what keeps it drawn.
