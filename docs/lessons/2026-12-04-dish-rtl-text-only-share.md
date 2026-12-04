# Dish Stack Frenzy: Arabic flips text only; share at peaks; threads need evidence (4 Dec 2026)

- **What broke:** Arabic mirrored the whole HUD (root `dir=rtl`, action bar and chips swapped). Owner: only the text
  should read right-to-left. **Fix:** root stays `dir=ltr`; a `txt-rtl` class gives every element
  `unicode-bidi: plaintext` (each text picks its own direction, punctuation lands right) with `text-align: left`.
  Long Arabic labels now overflow to the left, so ui-lint caught "Trips left" covering its icon: shorter string.
- **Share:** a Share chip springs in on the wall under the HUD for 6 s after a new best stack, a mega stack or the end
  of Sparkle Fever; the card got a ribbon with the moment, sun rays, sparkles, a big stack number and "Can you beat
  it?"; the wrap card's Share is a full-width breathing button with the best stack.
- **Multi-threading:** Blob workers and OffscreenCanvas work in the sandbox; SharedArrayBuffer does not (no COOP/COEP).
  Measure the candidate first: save, logic and share composition cost under 3 ms together; the WebGL frame read cannot
  leave the main thread. Evidence: `production/qa/evidence/dish-stack-frenzy/alive-share-2026-12-04/multithread.md`.
- **Also found:** the wrap card title touched the top edge (padding-top 0 for head-banded modals); a helper named like
  an existing method (`countUp`) silently replaced it and threw every frame. Boot smoke with zero errors caught it.
