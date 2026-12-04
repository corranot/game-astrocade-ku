# Reel & Hatch wave 6 final, draft 01M8Z6HC1WZREQ9E9Y8EEPX3V0

Gates on main 4585528 + this branch (game.js md5 eb18104b805b):
- guarded perf 3/3 PASS (p50/p95 6.9/11.2, 7.7/13.5, 8.9/14.2; host 0.81-0.89)
- perf at CPU 6x / DPR 2.5: PASS x2 (6.3/10.2, 7.5/11.3)
- joystick 3/3 PASS; panel, findings PASS; ftue 1 FAIL (neverRepeats, 'done before skip' while a card hid the tutorial) then PASS
- touch 8/8 ok; ui-lint 0 FAIL / 0 WARN
- cold load Fast 3G, CPU 6x, 360x780 DPR 2.5: title 12.2-12.8 s, interactive 14.0-14.4 s (old live: 11.4 / 13.3 s)

## Round 2 (4 Dec 2026, draft 01M8ZBYD5F9B286JHZYDS7WGE1)

- FTUE gate fixed (one-argument finder bug, cinematic hide); self-test OK; Reel FTUE 3/3 PASS, first step "GO TO THE PIER!".
- Old vs fixed FTUE gate, same PASS and step text: Sunset, Kitty, Paws, NEKO, Dish; HoloPop PASS once its plan names `#T`.
- joystick, panel, findings PASS; touch 8/8 (held-640 x3, reuse-780 x3, plain, stuck) after the audit waits out an
  unlock card before HOP OFF; ui-lint 0 FAIL (one vi logo read mid-intro under load, two clean vi reruns).
- Potato perf (PR 615 profile): FAIL. Cold load title 0.94 s, first 3D frame 10.9 s, interactive not reached
  (budget 5 s; reference 2.7 s); play p50/p95 26.6/61.4 ms at 10x (host slowdown 1.3). Old live build is the same
  class. Boot cuts tried (aura noise sliced, item-icon renderer lazy) gave no measurable gain and were reverted; sound
  preparation one sound per task is kept.

## Round 3 (review fixes, draft 01M8ZHR9CJ2MQGXCZ6TF3SK5EX)

- Fixes: calm Golden Run aura on the hero, lighter tutorial dim (0.20/0.34), goal chip quiet while the coach bubble
  says it, rod plate with icon (hidden during a coach step), HOP OFF lift counts while a card is showing.
- Touch: held-640 3/3, reuse-780 5/6 (one audit miss: no dim point found while a card was open; audit now waits out
  cards and logs the hit elements), plain 4/4, stuck 1/1; guard `STEPS=reel-and-hatch-hopcut.js` FAIL on old, PASS on fix.
- Gates on the same build before the HOP fix: FTUE 3/3, joystick, panel, findings PASS; ui-lint 0 FAIL. Panel rerun PASS.
- Shots: `r3/full-en.jpg`, `r3/crop-hero-2x.jpg`, `r3/crop-goal-2x.jpg`.
