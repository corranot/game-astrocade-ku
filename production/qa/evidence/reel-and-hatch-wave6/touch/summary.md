# Reel & Hatch wave 6 final, draft 01M8Z6HC1WZREQ9E9Y8EEPX3V0

Gates on main 4585528 + this branch (game.js md5 eb18104b805b):
- guarded perf 3/3 PASS (p50/p95 6.9/11.2, 7.7/13.5, 8.9/14.2; host 0.81-0.89)
- perf at CPU 6x / DPR 2.5: PASS x2 (6.3/10.2, 7.5/11.3)
- joystick 3/3 PASS; panel, findings PASS; ftue 1 FAIL (neverRepeats, 'done before skip' while a card hid the tutorial) then PASS
- touch 8/8 ok; ui-lint 0 FAIL / 0 WARN
- cold load Fast 3G, CPU 6x, 360x780 DPR 2.5: title 12.2-12.8 s, interactive 14.0-14.4 s (old live: 11.4 / 13.3 s)
