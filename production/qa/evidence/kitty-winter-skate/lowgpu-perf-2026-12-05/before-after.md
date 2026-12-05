# Skateboard Snow Park: low-GPU perf round, before and after (5 Dec 2026)

Before = main 1f1ef79 (draft 01M91KV2). After = branch claude/skate-lowgpu-perf (draft 01M91ST3JZ1PZY6H514HN4M7KY).

**How it was measured:** `probe.js` at 360x780 with real touch, after 1 s of stick play. It reports the average over 6
renders of `renderer.info` for the main pass.

**Tier is decided by:**
- Before: cores and memory only.
- After: GPU name (overridden in the probe), plus cores and memory.

| Metric | Before (low / med) | After |
|---|---|---|
| Pixel buffer, DPR 2 screen | 1,123,200 / 1,123,200 | low 438,750 (DPR 1.25); ultra-low 280,800 (DPR 1.0); med 631,800 (DPR 1.5) |
| Pixel buffer, DPR 3 screen | 1,123,200 (capped at 2) | same as the DPR 2 row (caps at boot) |
| Draw calls, main pass | 36 / 23 | 22 (low and med) |
| Triangles drawn | 137.8k / 132.7k | low 96.0k; med 102.9k |
| `sampleGround` per frame (camera 9.8 m) | ~100 | ~16 |
| Materials using `discard` | 25 of 28, ground included | 3 (pines, props/zones, globe points); ground 0 |
| Ground material | DoubleSide | FrontSide |
| Shadow pass | 512 (low) / 1024 (med), every 2nd frame | low: none; med: 512 every 3rd frame; high: 1024 |
| Potato perf gate (10x CPU) | last run NOT ASSESSED: noisy host; p50 21.7, p95 41, TTI 9.1 s | PASS: p50 11.4, p95 17.1, 0 hitches, calls p95 30, tris p95 103k, TTI 4.95 s, host 1.19x |

**Notes on the after numbers:**
- The `sampleGround` count is ~16 after because nS is 13 and 3 of those also check an offset point.
- The 3 materials that still use `discard` are the dissolve on props and pines, and alphaTest on the globe points.

**Ground grid N=100 (was 150):** the drawn bowl sits off the physics surface by 8.5 cm on average (was 3.9 cm). The
largest gap is at sharp lips, 0.90 m (was 0.70 m).

**Triangle target:** the brief asked for 45k or fewer on low. It is not met: 96k. Most of what remains is the authored
zone geometry (42k across 3 meshes) and the ground (20k). Cutting more would mean decimating the authored props.
