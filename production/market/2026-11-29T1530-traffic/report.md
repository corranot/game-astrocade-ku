# Account traffic, 29 Nov 2026 evening (15:33-15:38 UTC, 22:33-22:38 WIB)

Read only. Follows `../2026-11-29T0525-traffic/report.md` (morning snapshot, PR #339).

## Sources

| Data | Source | Time (UTC) | Kind |
|---|---|---|---|
| Daily plays, buckets, time to first interaction, CTR | Owner analytics `/v3/analytics` on astrocade-api-prod.com, signed-in Chrome, replayed with the page's own headers: `analytics-daily.txt` | 15:33-15:38 | measured |
| Game status, review, versions | Astrocade MCP `list_my_games`, `list_versions` | 15:33 | measured |
| Home rows, US guest, seed 12345 | `node tools/row-crawl.js`: `rows-2026-11-29b.json` (ids only) | 15:36 | measured |
| Players' Choice, 40 fresh guests | `pc-seeds.js`: `pc-40-draws.json` (ids only) | 15:36 | measured |

Day buckets are UTC. 29 Nov is about 15.6 of 24 hours.

## Headline

- 29 Nov so far: **40,810 plays** (32,643 significant, 80%). Yesterday full day 67,942.
- Rate since the morning snapshot: 2,976 plays/h (05:26-15:36 UTC) vs 1,941/h before. 28 Nov averaged 2,831/h.
- Projection for the full day, if the last 10 h rate holds for the remaining 8.4 h: about 66K (inferred; the hourly curve is not exposed). Roughly level with 28 Nov, not the further slide the morning pace suggested.
- Lifetime account: 1,686,503 plays.

## Per game, 29 Nov so far

| Game | 29 Nov | Share | 28 Nov full | Rate after 05:26 vs before | CTR 28 to 29 Nov | Median play | TTFI median |
|---|---|---|---|---|---|---|---|
| Draw It Alive | 21,665 | 53.1% | 32,970 | x1.52 | .60 / .60 | 87 s | 2.83 s |
| Soap Carving | 6,324 | 15.5% | 14,452 | **x2.06** | .61 / .64 | 69 s | 8.33 s |
| Rub It Away | 5,517 | 13.5% | 9,994 | x1.38 | .51 / **.49** | 78 s | 2.02 s |
| Reel & Hatch | 1,622 | 4.0% | 1,846 | x1.17 | .54 / .52 | 115 s | 4.52 s |
| Paws & Chaos | 1,265 | 3.1% | 1,623 | x1.40 | .59 / .61 | 60 s | 1.75 s |
| Ice Cream Roll Art | 964 | 2.4% | 1,222 | x1.20 | .65 / .59 | 106 s | 4.12 s |
| NEKO ZOOMIES | 471 | 1.2% | 654 | - | .61 / .69 | 71 s | 1.73 s |
| Pin & Bloom | 446 | 1.1% | 870 | - | .55 / .53 | 70 s | 2.54 s |
| Block Smash Crew | 266 | 0.7% | 166 | - | .45 / .33 | 120 s | 4.33 s |
| Mow Mow Meadow | 54 | 0.1% | 0 | new | no data | 66 s | no data |

Account-wide rate change after 05:26 is x1.53, so a game above x1.53 gained ground in the afternoon and one below lost ground.

## What moved and why

1. **Soap Carving turned around after its retention kit went live** (approved by 09:02 UTC). Its afternoon rate rose x2.06 against x1.53 for the account, about 35% better than its own morning trend. It is still far below 28 Nov (projected about 10.5K vs 14.5K), and its time to first interaction is still 8.3 s; that is the host counting a drag at finger lift (`production/qa/evidence/soap-first-touch-2026-11-29/`), and the standing decision is not to shape it. Over-5-min share today 7.1% vs 7.5% over 7 days: the kit's long-session goal is not visible yet (one afternoon of data).
2. **Draw It Alive entered the Trending row for a US guest: #6 of 30** (morning: in no special row, puzzle #73). Its retention kit publish `01M8KH8M3JYKYX4J63M2N50RFK` is now `is_published: true`, so review has cleared. Projected about 35K today, a new record if it holds. CTR flat at .60.
3. **Rub It Away keeps sliding on CTR**: .49 today (.58 a week ago). Its afternoon rate x1.38 is below the account, and its median play fell to 78 s (7-day 88 s). The words-and-gift update (live by 10:04 UTC) did not lift it yet; the CTR fall is the thumbnail and cover, which are the owner's.
4. **Afternoon audience is bouncier everywhere**: the 0 s bucket rose from about 1% of plays in the morning to about 5% after 05:26 UTC in Draw, Soap, Rub, Paws and Ice Cream alike, and sessions over 2 min fell 3-7 points. Because it hits updated and untouched games alike, it is the time-of-day audience mix, not an effect of any update (inferred).

## Session buckets today (0s / 0-10s / 10-30s / 30-60s / 1-2m / 2-5m / 5-10m / 10m+)

- Draw It Alive: 854 / 1,472 / 2,763 / 3,665 / 5,319 / 5,534 / 2,333 / 566. 0-10 s 10.3%, 2 min+ 37.5% (7 d 38.9%).
- Soap Carving: 322 / 297 / 981 / 1,538 / 1,628 / 1,404 / 362 / 110. 0-10 s 9.3%, 2 min+ 28.2% (7 d 29.4%).
- Rub It Away: 237 / 407 / 728 / 1,036 / 1,460 / 1,354 / 457 / 73. 0-10 s 11.2%, 2 min+ 32.8% (7 d 36.4%).
- Account 7 d: median 82.5 s, p75 172.7 s.

## Mow Mow Meadow test window (public by 10:04 UTC)

- 54 plays in about 5.5 h, 41 significant (76%), median 66 s, 18 of 57 timed plays past 2 min.
- No CTR and no time-to-first-interaction data yet, so the feed has shown it very little so far. Same slow start as Snowy Snapshot (29 today) and Wonder Sprout (34 today).
- Live version is still `01M8JM95F8HZYEEM78TJ6HF8R4`. A newer private draft `01M8KS3AQCEZNHZCEBZ4FQ4PZ0` (Duck's Pond fix-up, 13:49 UTC) is saved, not published.

## Players' Choice and rows

- Players' Choice: none of our games in 40 fresh draws (same as morning).
- Rows (US guest): Draw It Alive Trending #6; Reel & Hatch back in Farm #12; Block Smash Crew Action #49 (was #66); Dum Biryani Rhythm #12; Tiptoe & Hatch Incremental #60. Left since morning: Wonder Sprout (Farm #10), Ice Cream (Cooking #37), Draw It Alive (Puzzle #73, now in Trending instead).

## Status check (MCP, 15:33 UTC)

- All public games approved; no publish pending review.
- Draw It Alive, Soap Carving, Rub It Away: latest publishes live.
- New on the account today, not known as ours: "50 Ways to Kill an Immortal Mosquito" (`01M8KHY5BVEKYH4P2V0BYFQVYV`, public, approved, 12 plays today) and "50 Ways to Squash" (private). Left alone.

## Next levers

1. Ride the Draw It Alive Trending slot: the next lever named in its notes is a new chapter, bundled as one publish. It is now the account's engine (53%).
2. Rub It Away: the cover/thumbnail refresh is the only lever for a CTR fall from .58 to .49; that is the owner's call.
3. Mow Mow Meadow: do not judge it before about 48 h; publish the Duck's Pond draft only after full review and QA, as one publish, because an update triggers re-evaluation.
