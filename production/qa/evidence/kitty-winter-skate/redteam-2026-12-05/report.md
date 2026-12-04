# Red team: Skateboard Snow Park (kitty-winter-skate), 5 Dec 2026

Fresh-eyes reviewer, working tree on b7cd349 + round edits, empty save, real CDP touch at 360x780, real holds.

| # | Sev | Finding | Status |
|---|---|---|---|
| 1 | P0 | After Menu > Reset progress the HUD and tutorial stay at opacity 0 (`#hud.panel-on` left set). Shots 13, 14. | Fixed: close sheet before restart, `destroy()` clears `panel-on`; guard in `tests/share-reset.js`. |
| 2 | P1 | Default volume not 100% (master 0.8, music 0.42, sfx 0.9), no limiter. | Fixed: buses 1.0 + compressor + -1 dB limiter; checked in `tests/share-reset.js`. |
| 3 | P2 | Off-screen goal arrow pushed onto the hero's helmet when a trick pill shows. Shot crop2x-arrow-over-hero-pill. | Fixed: arrow goes above the pill first. |
| 4 | P2 | A burst of 4 toasts merges into 3 lines and drops the lowest (+50 coins); card covers the upper scene 4 s. Shot 09. | Open (by design of the toast merger: max 3 lines; nothing overlaps a control). |
| 5 | P2 | `tests/coplanar.js` did not scan zones 2-3 unlocked. | Fixed: second pass with zones open, 0 pairs. |

Extra (own touch audit): `reuse` mode "Gear hats" FAIL: the 0.3 s panel guard armed on a tapped-open sheet ate the
next tab tap. Fixed: guard only for self-opening sheets.

Passed: FTUE spotlight (advances only on the real action, skip saves), JUMP on press, long press once, 20 taps at
10/s none dropped, panels close on outside tap with no ghost press, HUD fully hidden behind panels, share sheet with
720x1080 card, never auto-shares, PLAY band clear, reset without reload, 8 languages (Arabic text-only RTL), DPR 2
buffer + ResizeObserver, coplanar 0 pairs, ui-lint 0/0, joystick gate PASS, no console errors.

NOT ASSESSED by the red team: 360x640 by eye (ui-lint only), FTUE grind step by honest steering, perf/real-device FPS
(her phone decides), findings gate `coast` (host artifact at 15 fps software GL; her phone decides).
