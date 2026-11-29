# Account traffic, 29 Nov 2026 05:26 UTC (12:26 WIB)

Asked by Larisha: analyse today's account traffic. Read only: nothing on Astrocade was changed.

## Sources

| What | Source | Read at | Kind |
|---|---|---|---|
| Lifetime plays, review status, draft flag, 60 games | Astrocade MCP `list_my_games`: `my-games.json` | 29 Nov 05:25 UTC (12:25 WIB) | measured |
| Daily plays per game and account, duration buckets, time to first interaction, CTR, FPS | Studio > Analytics in the owner's Chrome, `/v3/analytics`: `analytics-daily.txt` | 29 Nov 05:26-05:28 UTC (12:26-12:28 WIB) | measured |
| Home rows, all 24, US guest, seed 12345 | `node tools/row-crawl.js`: `rows-2026-11-29.json` (ids only) | 29 Nov 05:27 UTC | measured |
| Players' Choice, 40 draws, fresh guest and random seed each | `pc-seeds.js`: `pc-40-draws.json` (ids only) | 29 Nov 05:28-05:29 UTC | measured |
| Baseline | `../2026-11-28T0650-traffic/` (28 Nov 06:50-06:55 UTC) | | measured then |

## Account

- Lifetime plays: **1,656,886** (MCP sum; 59 public games and 2 private drafts, Mow Mow Meadow and
  Jelly Bump Party). Up 60,578 since 28 Nov 06:50 UTC (22.6 h), about 64K per day.
- Daily plays: 26 Nov 50,364; 27 Nov 76,002; **28 Nov 67,917 (down 11%)**; 29 Nov so far **10,542**
  (8,577 significant, 81%).
- Same point of the day: on 28 Nov the partial was 17,313 at 06:55 UTC, 2,509 per hour. Today 10,542 at
  05:26 UTC, 1,941 per hour: **23% slower**. Scaled to a full day that is about 52K (estimate; hours are
  not equal, and the two reads are 1.5 h apart).

## Per game

"Rate" compares plays per hour since 00:00 UTC, today (5.4 h) against the 28 Nov partial (6.9 h).

| Game | 27 Nov | 28 Nov | 29 Nov partial | Share today | 27 to 28 Nov | Rate today vs 28 Nov |
|---|---|---|---|---|---|---|
| Draw It Alive | 29,821 | 32,953 | 5,618 | 53.3% | +11% | -10% |
| Rub It Away | 12,429 | 9,991 | 1,536 | 14.6% | -20% | -26% |
| Soap Carving | 24,589 | 14,448 | 1,299 | 12.3% | -41% | -61% |
| Reel & Hatch | 831 | 1,846 | 508 | 4.8% | +122% | +47% |
| Paws & Chaos | 1,239 | 1,622 | 350 | 3.3% | +31% | +34% |
| Ice Cream Roll Art | 1,763 | 1,222 | 296 | 2.8% | -31% | +31% |
| NEKO ZOOMIES | 598 | 654 | 140 | 1.3% | +9% | +7% |
| Pin & Bloom | 493 | 870 | 115 | 1.1% | +76% | +32% |
| Cozy Room Designer | 627 | 468 | 88 | 0.8% | -25% | -18% |
| Grab and Park | 597 | 600 | 86 | 0.8% | 0% | -22% |
| Snowy Snapshot | 0 | 30 | 8 | 0.1% | new | |
| Wonder Sprout | 1 | 37 | 6 | 0.1% | new | |

The three leaders make 80% of today (88% on 27 Nov). Draw It Alive alone is more than half.

## Engagement (the PDF's session buckets)

| Game | Under 30 s (7 d) | 30 s to 5 min | Over 5 min | Median / p75 s | Time to first interaction, 7 d / today | CTR 27, 28, 29 Nov |
|---|---|---|---|---|---|---|
| Draw It Alive | 22.5% | 64.1% | 13.4% | 90 / 194 | 2.8 / 2.9 s | 60, 60, 60% |
| Rub It Away | 23.9% | 65.4% | 10.7% | 89 / 179 | 1.9 / 2.1 s | 53, 51, 47% |
| Soap Carving | 24.8% | 67.6% | 7.6% | 73 / 143 | **7.4 / 9.1 s** | 63, 61, 54% |
| Reel & Hatch | 21.2% | 57.6% | 21.2% | 114 / 272 | 4.5 / 5.1 s | 59, 54, 41% |
| Ice Cream Roll Art | 24.1% | 60.0% | 15.9% | 109 / 227 | 4.2 / 4.7 s | 63, 65, 50% |
| Paws & Chaos | 28.9% | 65.7% | 5.4% | 62 / 119 | 1.9 / 1.7 s | 63, 59, 53% |
| Snowy Snapshot (n=41) | 44% | 56% | 0% | 38 / 65 | 2.4 s | 0, 17, 13% |
| Wonder Sprout (n=49) | 49% | 49% | 2% | 33 / 57 | 2.4 s | 0, 29, 0% |

Players' Choice score before the hidden retention term (10 x share over 5 min + 0.033 x p50 + 0.01 x p75,
7-day): Reel & Hatch 8.6, Ice Cream 7.5, Draw It Alive 6.2, Rub It Away 5.8, Soap Carving 4.6.

## Rows and Players' Choice

- Players' Choice: **none of the account's games** in 40 draws (98 different games seen). Same as 28 Nov.
- Guest rows today: Wonder Sprout farm #10 of 60 (new), Ice Cream cooking #37 (was #40), Tiptoe & Hatch
  incremental #61 (was #63), Draw It Alive puzzle #73 (new), Block Smash Crew action #66 (new).
- Gone from the guest rows since 28 Nov: Reel & Hatch (was farm #16) and Rub It Away (was puzzle #59).
  Reel & Hatch still doubled its plays, so its traffic does not come from that row.

## Root causes

1. **Soap Carving is the whole account drop** (measured). 27 to 28 Nov the account lost 8,085 plays; Soap
   alone lost 10,141, the other games together gained. Today its hourly rate is down another 61%.
   Likely cause (inferred): its distribution test after the 27 Nov update ended and its numbers are the
   weakest of the three leaders in the two buckets the PDF calls decisive: 0-10 s (median time to first
   interaction 7.4 s over 7 days and 9.1 s today, against 2 to 3 s for the others; 46% of today's players
   need over 10 s) and 10+ min (only 7.6% past 5 min). The 27 Nov "carve sooner" update did not lower the
   real figure; the lab measured 2.5 s to first frame, real players take 9 s to their first touch. Why is
   not known yet: needs a look at the live first seconds (loading, the first order card or the tutorial).
2. **Rub It Away is sliding** (measured): 12.4K, 10.0K, and a rate 26% lower today; CTR fell from 59% to
   47% in a week and it left the puzzle row. Engagement is steady, so the cause is fewer and colder
   impressions, not the game getting worse (inferred). The planned Snow World update is the lever.
3. **Draw It Alive holds** (measured): record 32,953 on 28 Nov, CTR flat at 60%, engagement unchanged.
   Today's rate is 10% lower, inside normal hour-to-hour noise.
4. **Reel & Hatch and Pin & Bloom are rising** after the 27 Nov updates: Reel 831 to 1,846 with the best
   depth on the account (21% past 5 min, median today 134 s).
5. **Snowy Snapshot and Wonder Sprout did not start**: 43 and 48 lifetime plays, medians 38 s and 33 s
   (under the 40 s early gate from the config dig), nobody past 5 min, CTR 0 to 29% against 50 to 65% for
   the other games. Samples are small (41 and 49 plays), so this is a warning, not a verdict.

## Actions, ranked by expected plays

1. **Soap Carving: find and fix the 9 s to first touch, one publish.** It lost about 19K plays a day
   since 27 Nov. Capture the live first 15 s on a throttled phone profile, remove whatever stands between
   load and the first carve, and bundle a reason to stay past 5 min.
2. **Draw It Alive: protect the leader.** It is 53% of traffic and its test window is running out too.
   Ship the retention kit (chained rounds, return gift, long goals) before it decays like Soap did.
3. **Rub It Away: ship the Snow World update** to trigger a re-evaluation while it still has 10K a day.
   Next after these: a retention round for Reel & Hatch while it rises.

## Not known

- The day boundary of the analytics graph. It does not follow the browser time zone; UTC is inferred from
  when the new day appeared in two reads.
- Where Draw It Alive and Soap Carving get their plays (feed or logged-in rows); a guest crawl cannot see it.
- Retention (hidden per game), so the Players' Choice scores above are partial.
- Row positions are one guest seed; other visitors may see other orders.
- No screenshots were taken; all figures come from the JSON the analytics page loads.
