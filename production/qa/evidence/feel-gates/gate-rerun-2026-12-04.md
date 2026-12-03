# Gate reruns for PR 606 (findings gate, perf noise guard)

Before = main `ef3d0b1` (Reel & Hatch wave 6). After = this branch. Same host, run back to back, real CDP touch at
360x780. Kitty build = main (r5 not pushed yet).

| Game | Gate | Before | After |
|---|---|---|---|
| Sunset Carnival | ftue | PASS | PASS |
| | panel | PASS | PASS |
| | joystick | PASS | PASS |
| | perf | FAIL (p95 20.5) | PASS; with noise guard: FAIL p50 9.1 / p95 17.0, reference 5.0-5.1 / 8.4-8.6 (host healthy, so a real p95 overshoot) |
| | findings (new) | - | PASS (framed N/A: first person) |
| Kitty Winter Skate | ftue | PASS | PASS |
| | panel | PASS | PASS |
| | joystick | FAIL 2/21, worst 8.6 | FAIL 3/18, worst 12.3 (logic untouched; Kitty thread owns) |
| | perf | PASS | PASS; with noise guard: PASS p50 8.6 / p95 14.5, reference 5.1-5.5 |
| | findings (new) | - | FAIL coast: still moving 1.56 s after the lift (12 units after vs 25 during a 1.2 s hold) |
| Reel & Hatch | ftue | PASS | PASS |
| | panel | PASS | PASS |
| | joystick | FAIL 4/24, worst 21.6 | FAIL 5/21, worst 19 (logic untouched) |
| | perf | FAIL p50 11 / p95 19.3 | FAIL p50 15.9 / p95 26.3; with noise guard: FAIL p50 12.2 / p95 21.3, reference 4.9-5.1 / 8.4-9.2 (host healthy: real) |
| | findings (new) | - | PASS (no plan.hero: framed/idle/coast NOT ASSESSED) |

No verdict changed because of this PR's edits. Perf numbers move run to run on the shared CPU; the new reference runs
show the host was healthy in the guarded runs, so the Sunset p95 and Reel FAILs are real, not noise.
