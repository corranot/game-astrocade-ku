# Sunset Carnival round 2: a HUD grid change broke the goal pill (5 Dec 2026)

- **What broke:** adding a third column to the top HUD row (`.top`, `.row2`) for the round-2 combo/party chips let the
  cash pill take the free space; the goal pill was clipped and overlapped in 14 language x size cases, and the
  "Hint" label was clipped in Indonesian.
- **Root cause:** fixed columns sized in px next to a `1fr` middle column with no `minmax(0, 1fr)`, so long words
  pushed the grid wider than the screen.
- **What worked:** `minmax(0,1fr)` for the goal column, `minmax(<fixed>, max-content)` for the cash side, then
  `node tools/ui-lint.js` went from 14 FAIL to 0 FAIL / 0 WARN in 8 languages x 3 sizes.
- **Rule:** any HUD grid change runs ui-lint before the draft is saved (already the SATSET table row "HUD/CSS
  layout"); a middle column that holds text is always `minmax(0, 1fr)`.
- **Also:** the upload-set scanner flags a variable named `ai` (banned upload word); name loop indexes `aIdx`.
- **Guard:** existing `tools/ui-lint.js` caught it (overlap + clip checks), no new check needed.
