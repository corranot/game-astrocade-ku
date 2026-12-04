# Reel & Hatch: path to 50K plays by 8 Dec 10:54 UTC (4 Dec 2026, 13:00 UTC)

## Where the plays stand
| Source | Fact | Label |
|---|---|---|
| guest `v3/games?view=profile` 12:47 UTC | plays 46,940; publishedVersionId 01M90GF3TTD6286PR1TJGV2A09 (r7); new cover live; `animatedThumbnailUrl` null | [SEEN] |
| `traffic-data` snapshots | 2 Dec 09 UTC 44,461 -> 4 Dec 09 UTC 46,751: +2,290 in 48 h (~1,145/day); last 19 h ~1,000/day | [SEEN] |
| `board/mine.json` daily | 30 Nov 950, 1 Dec 1,251, 2 Dec 1,305, 3 Dec 988 | [SEEN] |

To reach 50,000 the game needs 3,060 more plays in about 94 h, i.e. about 780 a day. At 1,000-1,250 a day it gets there around 7 Dec, roughly a day of margin. This is [INFERRED]: it assumes the current rate holds.

## Where the plays come from
| Surface | Reel appearances (visibility 4 Dec 10 UTC, 5 guests x en/id/fr) | Label |
|---|---|---|
| Web `farm` row (`beam-web/stream`) | 11 of 15 reads, positions 7-27 (snapshot 4 Dec 09: #9, best so far) | [SEEN] |
| Web `top_picks`, `trending` | 0 of 15 each | [SEEN] |
| Android and iOS, every row (`farm` included) | 0 of 15 per row. The same was true on 1, 2 and 3 Dec | [SEEN] |

So almost all row traffic comes from one row: the web farm row. On the app the farm row is only 26-32 games deep, and Reel is not in it.

## Levers (fastest and safe first)
1. **Animated cover** (the owner's 4 Dec request, which is still open for Reel). The cover is the only thing a player sees in the web farm row before clicking. A higher click rate there is the quickest lever with no game risk. That it lifts plays is [INFERRED]; the cover's effect on clicks is not exposed.
2. **Keep the build stable until 50K.** Do not publish risky changes, so the web farm row position (#7-27) and p50 are not disturbed.
Not worth doing before 8 Dec: the app rows (0 reads across 4 days, short rows and different arms; playbook §16) and the boot rewrite (paused until a real-device read).
