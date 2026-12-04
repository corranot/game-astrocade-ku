# Red team: HoloPop Card Shop Studio (3 Dec 2026)

- Game `01M8XPNP3XRXS0KX0ENW3JBHX7` (private). Reviewed draft `01M8Y6RA310G6CVXCHV7M8263N`.
- New draft after fixes: `01M8YG99ZNYHY4MT3RTBE9NMDJ` (saved, not published, no cover change).
- Method: empty save, real CDP touch at 360x780, start flow to end-game shop, every HUD button and sheet,
  8 languages, 4 finger modes, the red-team probe (`tools/touch-audit/holopop-redteam.js`), full-size and 2x review.
  Standard: `.claude/rules/aaa-studio-standard.md` (5.6 anti-generic and 10.7 red team) `[STUDIO RULE]`.

## Findings

| # | Sev | Finding | Status |
|---|---|---|---|
| 1 | P1 | System emoji used as every HUD, button, tab, sheet and card icon (5.6 generic look, OS-dependent art). | FIXED: new `HoloIcons.js` set (35 duotone icons in the game's holo palette, ink outline), used by DOM and canvas; touch audits now fail on any visible emoji. |
| 2 | P1 | Level-up beat panned past the painted backdrop (dark empty top third) and stand labels floated over the framed moment. | FIXED: camera clamped to the backdrop in `Scene25DManager.js`; `.standtag`/`.matprop` fade out while a beat plays. Shot `04-levelup-beat.jpg`. |
| 3 | P1 | Title screen had an empty band on tall phones (card fan too small). | FIXED: fan scales to the free height, middle card larger. Shot `01-title.jpg`. |
| 4 | P2 | Album chest showed the pack icon. | FIXED: gift icon. |
| 5 | P2 | FTUE "Nice!" float briefly passes over the haggle row. | OPEN (cosmetic, under 0.5 s). |
| 6 | P2 | Mini cards on the counter have very small name text. | OPEN (name also shown on inspect). |
| 7 | P2 | Level-up banner sits on a fading toast pill for a moment. | OPEN (cosmetic). |

Zero open P0/P1.

## Gates on the final code

| Gate | Result |
|---|---|
| Touch audit plain / stuck / held / reuse | PASS x4 |
| Red-team probe (packs, prism, VIP day 2, skip, level-up, album page, chest, decor, end-game) | PASS |
| `tools/ui-lint.js` 8 lang x 3 phones | 0 FAIL, 0 WARN |
| feel-gates perf / ftue | PASS / PASS |
| feel-gates panel | NOT ASSESSED (panels open from canvas/world taps; tap-outside covered by the touch audit sheets) |
| Unit tests `tests/logic.test.mjs` | 16 pass |
| Real-device FPS | NOT ASSESSED |
| Draft running on astrocade.com | NOT ASSESSED here (owner-only url); files verified byte-identical via `list_game_files` |

## Shots

`01-title`, `02-pack-spotlight`, `03-showcase-icons`, `04-levelup-beat`, `05-album`, `06-clash`, `07-sheet-vip`,
`08-polish-bench` (360x780 at 2x).
