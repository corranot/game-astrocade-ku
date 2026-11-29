# Rub It Away: words on every control, play-time gift, seven-day strip (2026-11-29)

Evidence for the private draft `01M8K6N1F9ESQY9PT5BCQ1BJWX` (saved 2026-11-29 08:27 UTC, not published).
The draft was pulled back and is identical to `prototypes/rub-it-away/` (only `asset_map.json` formatting differs).
Everything below ran on the pulled copy.

## State found first

The Snow World update was already live: version `01M8CWT7EJNG53WY3QE498KDF5` ("Publish Updates",
2026-11-26 21:40 UTC) was both published and the current draft, with no unpublished edits. This update is
the next one on top of it.

## Results

| Check | Result |
|---|---|
| `node harness.js <dir> <out> 360 780` (real play flow, layout inside controls, gifts, saves, world end, edit to play handover) | 48/48 |
| same at 360x640 | 48/48 |
| `QUICK=1` language pass at 360x780: id, es, vi, hi, bn, ur, ar | 15/15 each |
| `QUICK=1` at 768x1024 | 15/15 |
| unit tests `tests/core.test.mjs` | pass |
| `tools/ci-checks.sh prototypes/rub-it-away/` | ok |
| feed bundle test | started, no errors, 60 fps |

Load to menu (`load.js`: 360x780, 4x CPU, 3 Mbps, 60 ms, unbundled local files): live build median 3403 ms
(3372 to 3818), this draft median 3365 ms on the pulled copy (3362 to 3408); earlier local runs of the new
build sat in the same two clusters as the live build (about 3.38 s and 3.82 s). Unchanged. The platform's own
field median time to first interaction for this game is 1.9 to 2.1 s (bundled build).

## Owner complaints checklist

| Item | Result | Note |
|---|---|---|
| Text on everything | pass | every HUD cell, pill and button carries a word in 8 languages |
| Tidy HUD grid | pass | one cell family 81x56 css px, 4 px gaps (8 canvas px), 12 px side margins, rows aligned (measured) |
| Tidy text inside buttons | pass | inner padding >= 8 css px measured per control, no crossings |
| Panels fit their content | pass | result card grows by one row only; settings rows are centred on a full screen |
| 1:1 controls | pass | rub follows the finger, unchanged |
| Audible music | not rechecked | audio untouched in this update |
| Layered effects | pass | gift open: box burst, float-up text, chime; unchanged elsewhere |
| Cinematic key moments | pass | level 1 bloom and world-end card unchanged; gift box opens as its own beat |
| Active characters | pass | scene characters unchanged |
| Guidance from hero to goal | n/a | no hero or arrows in this game; the hand coach points at the rub target |
| FTUE | pass | spotlight tour unchanged, SKIP moved into the free bottom cell |
| Fast first load | unchanged | see load numbers above |
| Hero always framed | n/a | fixed camera |
| No clipping | pass | text fit measured in all 8 languages at 360x780, en at 360x640 and 768x1024 |
| Goal clear at first sight | pass | prompt bubble on every level, no pre-game screen |
| Checked on the real draft | pass | pulled via MCP, diffed, harness run on the pulled copy |

Visual scorecard (my own scoring from the full-size shots, 10 = best): menu 8, play HUD 9, result card 8,
world-end card 8, map 8, settings 8, gift box 8.

## Known, not fixed

- Play HUD is not mirrored in right-to-left languages (same as the live build).
- A solve that lands before the save read finishes can miscount the day gift once.
- All rewards are hints; there is no second currency.
- Settings is not reachable from the result card directly (MAP then SETTINGS).

Full-size shots for every size and language are in the shared project files under
`rub-it-away/words-gift-2026-11-29/`; this folder keeps a shrunk subset.
