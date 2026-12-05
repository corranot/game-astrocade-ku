# Skate: third-person camera, NPC riders, BGM (5 Dec 2026)

Draft 01M921JN133J736TEQ7C27SPAA (game 01M8W2AYB7QBS1SPEAWCQZH0F6), gate commit 895c661.

Perf gate, potato profile, same cloud host:

| Build | play p50 | play p95 | hitches | calls p95 | tris p95 | TTI | ref slowdown |
|---|---|---|---|---|---|---|---|
| main (#668) | 12.9 | 22.8 | 0 | 28 | 103k | 6644 ms | 1.36 |
| this round | 11.8 | 20.3 | 0 | 29 | 105k | 5371 ms | 1.31 |

Cold TTI fails the 5000 ms budget on both builds; the reference ran slow (1.31-1.36), so the cold read is host noise.
Real-device FPS: NOT ASSESSED (her phone decides).

Files: `perf-before-main.json`, `perf-after.json`, `probe.js`.
