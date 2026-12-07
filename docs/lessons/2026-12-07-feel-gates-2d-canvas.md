# Feel gates read 2D canvas games (7 Dec 2026)

- **What broke:** every feel gate waited for a three.js perspective render, so 2D canvas games (Draw It Alive, Soap
  Carving) read as "did not boot" and every gate was FAIL or NOT ASSESSED, whatever the game did.
- **Fix:** `tools/gates/common.js` hooks the 2d context: the first large on-page canvas that draws is the render
  (`__gates.c2d`, `firstAt`). Plans may add `query` (`?local` state hooks); guidance takes `goalText`, `drag` and a
  two-read `hintAnimated`; ftue takes `ftueCanvas`, `ftueDrag`, `goalText`; perf measures a 2D canvas backing store
  as its buffer. Thresholds unchanged. Reference re-run (Sunset, Kitty, Reel): findings, guidance, ftue PASS before
  and after; self-tests OK.
- **Found by it, not yet fixed (pre-existing on live):** Draw It Alive draws a 720x1280 canvas (DPR 2 at 360 wide,
  perf buffer FAIL) and its first tutorial step has no Skip.
- **Rule:** a 2D game gets a gate plan with these hooks before its first full suite; never call a game ready on gates
  that could not see it.
