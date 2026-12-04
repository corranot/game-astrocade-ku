# Reel & Hatch wave 6 review round, draft 01M8Z5AZH2A5KT86AECPFE7K43

Run 2026-12-03T23:56:01Z, game.js md5 5c2fc06fe950; the draft was pulled back and matches the build.

Guarded perf gate (PR 606 reference), alone, 3 runs, main-thread ms at 4x CPU:
- run 1: PASS p50 8.7 p95 14.6; reference p50 4.4, host slowdown 0.89
- run 2: PASS p50 9.9 p95 16.3; reference p50 4.8, host slowdown 0.92
- run 3: PASS p50 8.4 p95 14.7; reference p50 4.6, host slowdown 0.87

Touch matrix (8 runs):
```
held-640-1 EXIT 0
reuse-780-1 EXIT 0
held-640-2 EXIT 0
reuse-780-2 EXIT 0
held-640-3 EXIT 0
reuse-780-3 EXIT 0
plain-780 EXIT 0
stuck-780 EXIT 0
```

ui-lint 0 FAIL / 0 WARN, feel-gates panel/ftue/findings PASS (build before the one-line tier-order change, which touches no layout). Unit tests 23/23.
