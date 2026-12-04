# Dish Stack Frenzy: AAA UI round 2, tutorial and outside-tap close (3 Dec 2026)

Private game `01M8WATJ9SFS7MNGB9XRKRMQ8K`, new draft `01M8Y64TANB0DEHCJYMMJ04ZWE` (not published, no thumbnail).
Gameplay rules and tuning are unchanged `[STUDIO RULE: Game Quality Standard]`.

## What changed
| Area | Change |
|---|---|
| HUD identity | Coins, trips and Fever are glazed ceramic plates (warm rim, inner shadow, sheen); the six menus are teak tiles with an espresso saucer behind each icon; the selected tile glows. Language and Drop use the teak style. |
| Living idle | Coin flips and glints every 4 s, a sheen slides across each plate, Fever plate glows hotter as it fills (`--fk`), goal banner bobs and its dot pings, warm motes drift on one composited layer, cabinet labels are ceramic with a colour dot and halo. |
| Moments | Fever start: "FEVER!" title slam, confetti, warm screen-edge pulse. Shelving: sparkle trail along every dish arc, an 11-coin fountain that streams to the coin plate, and the counter rolls up as the coins land. Toasts are enamel ribbons with tails and an icon in a cream badge. |
| Sheets | Orange glazed header with the menu's icon in a saucer; card rows; upgrade level pips; affordable rows glow (teal), maxed rows go gold, locked kitchens desaturate with a lock; vault streak coins and stat plates. Play toasts (golden dish) wait until the sheet closes; sheet toasts keep 16 px from its edge. |
| Outside tap (new rule) | A press on the dim outside any menu or the load card closes it (on the press, armed 0.4 s after opening); gameplay ignores presses while a panel is open, so nothing underneath fires. Touch-audited in all modes. |
| Tutorial (new rule) | An animated hand does each move on the real target: taps the next matching dish (comes from above near the bottom bar), swipes from the stack to its shelf; step dots; a "Nice!" stamp and chime per step; a "You've got it!" slam and confetti at the end; after the tutorial the hand comes back after 6 s without a touch on the next useful move. Hand labels "Tap" / "Swipe up" in all 7 languages. |
| Cheap motion (new rule) | Every looping glow animates `opacity` of a pre-drawn shadow; sheens, motes, hand and slam use `transform` only; no looping `filter` or `box-shadow` animation. |

## Gates
| Gate | Result |
|---|---|
| `node tools/ui-lint.js prototypes/dish-stack-frenzy` (8 langs x 3 phones) | 0 FAIL, 44 WARN (tap-44 on 36-41 px secondary buttons, goal-line AA contrast under the tutorial dim, HUD grid gaps; same kinds as before) |
| Touch audit 360x780 (`tools/touch-audit/audit.js` + `tests/touch-steps.js`) | plain, stuck, held, reuse: 32/32 each (adds "a tap outside an open panel closes it" and "that tap does not reach the dishes or buttons under the panel") |
| Touch audit 360x640 | plain, reuse: 32/32 |
| Logic tests, `tools/ci-checks.sh`, `tools/check-aaa-craft.mjs` | 34/34, pass, pass |
| Pulled draft | all 14 files byte-identical to the upload set; `astrocade-bundle-test.js`: started, 0 errors, 240 KB, 20 draw calls |
| Load (`tools/load-time.js`, 3 runs) | 4G: scripts done 1.21 s, first drawn frame 1.85 s (round 1: 1.17 s / 1.76 s); one cold run 2.3 s |
| Frame time (`fps.js`, swiftshader, 360x780 DPR 2) | no throttle, 2 runs: idle 12.4 / 11.8 fps vs 12.1 / 12.3 before; burst (Fever + fountain + toast + sheet) 11.4 / 11.3 vs 12.1 / 12.0. Software GL bound: equal within noise, burst at most 6% slower. Phone FPS NOT ASSESSED (no device). |

## Evidence
- `ba-*.jpg`: before (round 1) / after at 360x780: start, Fever, Upgrades, Kitchens, Vault, Arabic.
- `crops-2x.jpg`: HUD (en, ar), action bar, ribbon toast, Upgrades rows, Vault, tutorial card.
- `strip-*.jpg` (frames from recorded video): idle life, Fever slam, coin fountain, ribbon toast, upgrade buy, tutorial (tap hand, swipe hand, step cheer, finale, idle guide).
- `after-outside-closed.jpg`, `after-360x640-fever.jpg`, `after-360x640-upgrades.jpg`.
