# HoloPop drag and drop: WIP position (paused 4 Dec 2026)

Paused on the owner's one-game-at-a-time rule (order: Dish Stack, Kitty, Sunset, then HoloPop).
Game: HoloPop `01M8XPNP3XRXS0KX0ENW3JBHX7`. Code commit: `ad2c721c`. No Astrocade draft saved for this work.

## Built
- Shop: drag the held card onto the visitor to sell, onto a lit stand to show it. Drop zones light up with labels
  ("Drop to sell" / "Drop to show"), a hot state under the finger, card follows the finger and tilts.
- Lost lift: a card held over a lit target for `dragDwellMs` (450 ms, `game_config.json`) drops itself;
  `lostpointercapture` does not end a drag (root cause of the `reuse` failure).
- A still press on the featured card still opens inspect; a new press ends any open drag first.
- Duel: drag a hand card onto a lane (dwell drop too).
- FTUE step 4 teaches the drag with an animated drag hand; `g_drag_sell`, `drop_sell`, `drop_show` in 8 languages.
- Touch audit (`tools/touch-audit/holopop-card-shop.js`) drags to sell, to a stand and to a duel lane.
- Lesson: `docs/lessons/2026-12-04-holopop-drag-drop.md`; red-team line "Every drag finishes without a lift".

## Status at pause
- Touch audit after the lostpointercapture fix: `plain` ok, `stuck` ok; `held` and `reuse` need a rerun
  (a `reuse` debug run passed).
- NOT ASSESSED on `ad2c721c`: `node tools/ui-lint.js prototypes/holopop-card-shop/`,
  `node tools/feel-gates.js all prototypes/holopop-card-shop` (incl. findings sandbox), red-team checklist.
- Shots still needed: drag-in-hand, drag-to-stand, first-visitor FTUE drag step.

## Resume
1. Rerun the 4 audit modes, ui-lint and feel-gates on the latest commit (sequential, background).
2. `pull_game` first (a new cover was set), merge any live-only changes, then `save_draft`.
3. Report draft id, gate commit, shots to the coordinator.
