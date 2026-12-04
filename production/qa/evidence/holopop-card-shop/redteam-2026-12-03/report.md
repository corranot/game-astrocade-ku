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
| 5 | P2 | FTUE "Nice!" float briefly passes over the haggle row. | FIXED (P2 round): the cheer is now a line inside the tip card (`hud.spot` `cheer`), no free float. Shot `p2-07-first-sale.jpg`. |
| 6 | P2 | Mini cards on the counter have very small name text. | FIXED (P2 round): stand cards drop the baked tiny name; a readable DOM tag under each stand names the card. Shot `p2-14-shop-returning.jpg`. |
| 7 | P2 | Level-up banner sits on a fading toast pill for a moment. | FIXED (P2 round): a new toast removes the old one first. Shot `p2-levelup-beat.jpg`. |
| 8 | P1 | VIP visitor Rexy's backpack carried a red-white ball pin that reads as a well-known franchise emblem (IP risk). | FIXED (P2 round): pin repainted as an original purple dino badge, re-hosted asset. Shot `p2-vip-badge-before-after.jpg`; all 49 painted assets scanned as contact sheets, no other marks. |
| 9 | P2 | Tutorial ring and hand on the stand step cut through the stand's "Showcase" tag. | FIXED (P2 round): spotlight rect takes in the tag; tap hand sits in the upper target. Shot `p2-07-first-sale.jpg`. |
| 10 | P1 | Tap outside a sheet closed it on the press, then the click landed on the tab under it (found once the panel gate could open sheets). | FIXED (P2 round): transparent catcher for 450 ms after an outside close. |

Zero open findings (P0/P1/P2).

## Gates on the final code

| Gate | Result |
|---|---|
| Touch audit plain / stuck / held / reuse | PASS x4 |
| Red-team probe (packs, prism, VIP day 2, skip, level-up, album page, chest, decor, end-game) | PASS |
| `tools/ui-lint.js` 8 lang x 3 phones | 0 FAIL, 0 WARN |
| feel-gates perf / ftue | PASS / PASS |
| feel-gates panel | PASS: 6 panels (Prism, VIP, Prism, Decor, Rank, Packs) opened through the real HUD path from a seeded returning-player save (`tools/gates/plans/holopop-card-shop.json`) |
| Unit tests `tests/logic.test.mjs` | 16 pass |
| Real-device FPS | NOT ASSESSED |
| Draft running on astrocade.com | NOT ASSESSED here (owner-only url); files verified byte-identical via `list_game_files` |

## Shots

`01-title`, `02-pack-spotlight`, `03-showcase-icons`, `04-levelup-beat`, `05-album`, `06-clash`, `07-sheet-vip`,
`08-polish-bench` (360x780 at 2x).

## P2 round (3 Dec 2026, ~18:50 UTC)

Draft `01M8YKS6G01HW5R1F79ES8VZF7` (after `01M8YJYT4JDMEFZVTM1X14MRWP`). Re-run on the final code: touch audit 4 modes
PASS, red-team probe PASS, ui-lint en/hi/ar 360x780 0/0 (full 8x3 run 0/0 before the last two spotlight edits),
feel-gates perf/panel/ftue PASS, unit tests pass. Real-device FPS still NOT ASSESSED. New shots: `p2-*.jpg`.
