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

## Follow-up (same day): 2D games on the potato perf gate
- A 2D canvas sized at DPR 2 (720 px wide design space x tall screen) breaks the 631,800 px buffer budget. Fix: a config render scale (`renderScale` / `resTiers`) whose top tier is 0.75 of the 720-wide design space.
- A `?local` dev stub that replaces `window.lib` hides the gate harness's save stub, so FTUE "never repeats" reads false. Dev stubs must keep a host-provided `lib` (`if (!window.lib)` / `if (!window.__gates)`).
- Soap Carving still shows rAF hitches under cloud software raster at 631,800 px (zero at ~180,000 px). Main thread is fine (p50 5.5 ms, p95 12 ms). It is raster-bound, so her phone play decides. It is not published on the cloud result alone.
