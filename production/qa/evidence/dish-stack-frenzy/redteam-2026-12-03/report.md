# Red team: Dish Stack Frenzy (3 Dec 2026)

- Game `01M8WATJ9SFS7MNGB9XRKRMQ8K` (private). Reviewed draft `01M8Y64TANB0DEHCJYMMJ04ZWE`.
- New draft after fixes: `01M8YG047P21STAT9QYZ730441` (saved, not published, no cover change). Pulled back:
  every file matches the repo except one moved doc comment in `dsf-world.js`.
- Method: empty save, real CDP touch at 360x780, start flow, FTUE, core loop, every HUD button and panel, end of
  shift, 8 languages, 4 finger modes, full-size and 2x review. Standard: `.claude/rules/aaa-studio-standard.md`.

## Findings

| # | Sev | Finding | Status |
|---|---|---|---|
| 1 | P1 | Glass cabinets read as empty outline frames (primitive look, 5.1/5.6). | FIXED: interiors tinted per dish colour with side walls, shelf and liners, crown moulding, sturdier door frame with centre bar and bevel. Shots `02-stack3`, `03-fever`. |
| 2 | P1 | Adaptive quality only stepped down, never back up (2.4). | FIXED: after 8 s at 57+ fps the tier steps back up to the start tier (`quality.highFps`, `highFpsSec` in `dsf-config.js`). |
| 3 | P2 | Coin icon glyph unreadable at HUD size. | FIXED: inner ring plus star face. |
| 4 | P2 | ui-lint WARNs: Skip 36 px, language 36 px and Fever 40 px tall (under 44), goal line contrast 3.87:1 (under AA 4.5), 9.1 px HUD gaps at 412x915. | FIXED (P2 round): Skip, language, Fever and Close 44 px; HUD edge margin a fixed 8 px; the goal line lifts above the FTUE dim (the 3.87:1 read was the dim over it); action labels and the tutorial hand label get outlines. Shots `p2-01-start.jpg`, `p2-07-fever.jpg`. |

Not defects: the gold screen border is the 2x Rinse boost frame; the rank board names are a dev-only mock.
Zero open findings (P0/P1/P2).

## Gates on the final code

| Gate | Result |
|---|---|
| Touch audit plain / stuck / held / reuse | PASS x4 |
| `tools/ui-lint.js` 8 lang x 3 phones | 0 FAIL, 0 WARN (P2 round) |
| feel-gates perf / panel / ftue | PASS / PASS / PASS |
| Unit tests `tests/logic.test.mjs` | 34 pass |
| Real-device FPS | NOT ASSESSED |

## Shots

`01-start`, `02-stack3`, `03-fever`, `04-upgrades`, `05-outside-closed`, `06-arabic`, `07-end` (360x780 at 2x).

## P2 round (3 Dec 2026, ~18:30 UTC)

Draft `01M8YJW6S5ZA91TK4C5EMPN6QA`, then `01M8YMG4HSREN8YFCJ19QZKXT9` (coordinator review: the Coins icon's rotateY glint caught it edge-on as a thin sliver in `p2-07-fever`; the glint and gain pop now tilt and shine face-on; HUD icons checked at 2x in `p2-crop2x-hud-icons.jpg` and `p2-crop2x-coin-fever.jpg`). Re-run on the final code: touch audit 4 modes PASS, ui-lint 8x3 0 FAIL 0 WARN,
feel-gates perf/panel/ftue PASS, 34 unit tests pass. Real-device FPS still NOT ASSESSED. New shots: `p2-*.jpg`.
