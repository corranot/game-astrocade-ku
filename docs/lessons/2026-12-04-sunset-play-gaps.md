# Sunset Carnival: random 100-133 ms play gaps on the potato gate are host jitter, not game work

- **What broke:** the potato perf gate's play phase sometimes reported 1-2 gaps over 100 ms and p95 near 29 ms.
- **Root cause (Chrome trace + CPU profile + per-frame WebGL counters, 10x CPU):** the gap frames had no GC
  (scavenges <= 7 ms in total), no layout, toast or save work, and no shader compile (40 programs, unchanged).
  Both the frame's JS (25-34 ms vs 13-15) and the wait for the software-GL readback (50-70 ms vs ~32) doubled
  in the same frame. That is host preemption multiplied by the 10x throttle. The fixed reference showed the same
  thing (a 150 ms gap at 9 ms of main-thread work). A few small canvas textures and about 10 geometries upload
  on first sight during play, but the gaps did not line up with them.
- **What helped:** fewer triangles in view gives more headroom (hiding 72k of 97k triangles: max frame 34-51 ms
  down to 23-27 ms). The rides (carousel horses, ferris cabins, coaster train and lap bars) had
  `frustumCulled = false` and were drawn every frame. They now cull against one fixed sphere over their whole path.
- **Result:** the official gate ran 3/3 with play PASS (last run: p50 14.2, p95 18.8, 0 gaps, reference healthy,
  hostSlowdown 1.13). The cold load still FAILs (5150-5657 ms > 5000).
- **Rule:** before cutting work, check whether the reference hitched in the same run and whether the gap frame
  doubled both JS and GPU time. If both doubled, re-run instead of micro-cutting. The guard is a red-team line
  ("Moving rides cull").
