# Reel & Hatch: first read after Waves 1-5 (3 Dec 2026, 13:20 UTC)

Baseline: `production/market/2026-12-02T1305-reel-and-hatch-wave4-read/report.md` (7 days to 1 Dec).

## Numbers
| Metric | 7 d to 1 Dec | 7 d to 2 Dec | Source |
|---|---|---|---|
| All / significant plays | 8K / 6.9K | 8.6K / 7.4K | [SEEN: creator analytics, "Last Updated 8:16 PM"] |
| Median / P75 duration | 1:52 / 4:22 | 1:54 / 4:25 | [SEEN] |
| CTR | 52.7% | 52.3% | [SEEN] |
| Time to first interaction | 4.3 s | 4.3 s | [SEEN] |
| 0-interaction plays | 7% | 7% | [SEEN] |
| Total plays (all time) | 44,687 (2 Dec 12:35) | 45,816 (3 Dec 13:16) | [SEEN: list_my_games] |

Daily plays read off the line chart (approximate): 11/27 ~850, 11/28 ~1,850, 11/29 ~1,850, 11/30 ~900, 12/01 ~1,150,
12/02 ~1,450. [SEEN chart, values INFERRED from the curve]

Duration buckets, 7 d to 2 Dec, measured from bar heights at full size: <10 s ~4%, 10-30 s ~10%, 30-60 s ~15%,
1-2 m ~23%, 2-5 m ~26%, 5-10 m ~12.5%, 10 m+ ~10%. Over 5 min ~22%. [INFERRED from bar pixels; the 2 Dec read of
~17.5% was eyeballed from a small screenshot and is less reliable]

## Reading
- 2 Dec (Waves 1-3 live all day, 4-5 from the afternoon) had about 1,450 plays against about 1,150 on 1 Dec, roughly
  +25%. One day; weekends (28-29 Nov) ran higher. [INFERRED]
- Median and P75 moved up slightly (+2 s, +3 s) with one new day in seven. Direction is right; size is small. [SEEN]
- 50K by 8 Dec 10:54 UTC needs ~4,200 more plays in ~4.9 days, about 860 a day. Current pace (~1,100-1,450 a day)
  clears it. [INFERRED]
- About half of all plays end before 2 min (<10 s to 1-2 m). That first-two-minutes drop is the largest remaining
  lever for both P50 and the over-5-min share. [INFERRED]

## Next
- Another thread saved a touch-reliability draft (`01M8VJNM54JPBA8T7TMHV8ZF8P`, 2 Dec 14:31 UTC, not published).
  Any Wave 6 has to build on that draft, so it is reviewed and published first.
- Wave 6 candidate: first-two-minutes pacing (time to first catch and first hatch), measured with the FTUE event
  log (`window.__ftue`) in the touch audit before and after.
