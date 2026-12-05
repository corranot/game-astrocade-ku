# Dish Stack Frenzy: chips, BGM, low-GPU audit (5 Dec 2026)

Draft 01M929S5P9TQQV5XMMRQRAW1HX (private, not published).

## Potato perf gate (tools/perf-gate.js, 10x CPU, 360x780 DPR 2, Slow 4G, SwiftShader = low tier)

| Metric | Before (#665) | After | Budget |
|---|---|---|---|
| Verdict | FAIL | PASS | |
| Main thread p50 / p95 ms | 11.5 / 24.8 | 7.3 / 14.2 | 16.7 / 25 |
| Hitches > 100 ms | 52 | 0 | 0 |
| Drawing buffer px | 1,123,200 (DPR 2) | 280,800 (DPR 1) | 631,800 |
| Draw calls p95 / tris p95 | 19 / 31,910 | 18 / 31,904 | 150 / 200k |
| Interactive (cold) ms | 5,514 | 4,161 | 5,000 |

Host reference p50 8.5-10.2 ms (slowdown 1.18-1.27), healthy. Real-phone FPS: NOT ASSESSED.

## Other gates on this commit
- Touch audit plain/stuck/held/reuse: all ok (touch-steps + ghost-steps)
- tests/audit-guards.test.mjs 10/10 (7 fail on old code); tests/audit-steps.js 22/22 (11 fail on old code)
- ui-lint default flow: 0 FAIL 0 WARN; chip flow (flow-chips.js): 0 FAIL; shots in shots/
- tools/ci-checks.sh: all passed; bundle test: 0 errors, 0 console.error
