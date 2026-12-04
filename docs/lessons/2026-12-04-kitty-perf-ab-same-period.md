# Kitty Winter Skate r5: a "regression" that was host noise

- What happened: r5 (d2cbd36) failed the potato perf gate 0/3 and looked like a regression against cdac3dc, which had passed 3/3 earlier in the day.
- Check: same-period A/B, alternating old/new, 3 runs each (4 Dec 2026 ~05:00 UTC, host slowdown 1.15-1.25):

  | build | first frame ms | interactive ms | p50 / p95 ms | hitches | calls p95 | tris p95 |
  |---|---|---|---|---|---|---|
  | cdac3dc | 4155 / 4214 / 4200 | 5842 / 6146 / 5229 | 14.7-17.4 / 26.0-32.4 | 4 / 9 / 2 | 40-41 | 141k |
  | d2cbd36 | 3616 / 3872 / 4075 | 5489 / 5815 / 6810 | 15.8-16.1 / 27.2-36.8 | 1 / 1 / 4 | 42-43 | 141k |

- Root cause: the host, not the review fixes. Both builds fail the same way in the same period; r5 adds 2 draw calls and reaches its first frame about 0.3 s sooner.
- Rule: never compare a perf run with one from another hour. Before calling a regression, run old and new alternating in the same period and compare those.
