# HoloPop Card Shop, round 4 evidence (AAA 2.5D cards, alive HUD, FTUE hand, quality tiers)

## Gates (all on the committed code)
- Touch audit `tools/touch-audit/holopop-card-shop.js`: plain, stuck, held, reuse at 360x780, plus 360x640 and 720x1280: all ok. Includes "sheet closes on a tap outside it, nothing underneath fires" (VIP and box sheets).
- Red-team probe `holopop-redteam.js`: all ok.
- `node tools/ui-lint.js prototypes/holopop-card-shop/`: 0 FAIL, 0 WARN, 8 languages x 3 phones (`ui-lint-summary.md`).
- `bash tools/ci-checks.sh`: all checks passed. `tests/logic.test.mjs`: 16/16.

## Frame times (headless Chromium, SwiftShader software GL, 360x780)
The adaptive tiers dropped from DPR 2 to DPR 1 and the low tier on their own (bloom/DOF blur, rim, halo and dust off).

| Scene | CPU 4x throttle avg | 4x p95 | no throttle avg |
|---|---|---|---|
| Shop | 32.2 ms | 33.5 ms | 23.7 ms |
| Inspect | 33.7 ms | 50 ms | 30.6 ms |
| Duel | 38.3 ms | 50 ms | 31.2 ms |

Software GL is far slower than a phone GPU, so these are a worst case. Real-phone 60 FPS: NOT ASSESSED.

## Files
- `780-*`, `640-*`, `720x1280-*`: audit screenshots reached by real touch.
- `strip-duel.jpg`: card slam, power pops, lunge, loser dim. `strip-pack-rip.jpg`: foil curl and tear burst. `strip-inspect-tilt.jpg`: holo shift and layer parallax on drag. `strip-ftue.jpg`: spotlight with step dots and animated hand.
- `crop2x-*`: tier 5/6 frames, characters breaking the frame, pack curl, HUD top and bottom.
