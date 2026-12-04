# Kitty Winter Skate: throttled frame time (3 Dec 2026)

Headless Chromium, SwiftShader (software GPU), 360x780 at DPR 2, 16 s after start, tutorial off.
JS cost is the time inside the game's requestAnimationFrame callback (last 200 frames).

| CPU throttle | JS ms p50 | JS ms p95 | Adaptive steps (time s, fps in window -> action) |
|---|---|---|---|
| 1x | 1.3 | 1.8 | 4.5 (14) DPR 0.85; 6.1 (15.5) DPR 0.75; 7.6 (17.8) shadow refresh 1/4; 9.1 (18.7) shadows off |
| 4x | 5.9 | 8.6 | 4.5 (12.5) DPR 0.85; 6.0 (13.7) DPR 0.75; 7.6 (15.7) shadow refresh 1/4; 9.1 (16.1) shadows off |

Game logic stays under half of a 16.7 ms frame even at 4x CPU slowdown. The low fps above is the software GPU,
which is why the ladder steps down; on a real GPU the ladder only acts when frames are slow, and climbs back after
three fast windows. Real-device fps: NOT ASSESSED (no phone in this environment).
