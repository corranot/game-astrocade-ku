**An image with an empty source is a broken-image glyph on the player's screen** (HoloPop recheck, 4 Dec 2026).
    *Broke:* the Prism Box mat prop rendered `<img src="">` when its art key was missing, which shows a broken-image
    icon. *Fix:* an icon fallback when the art is missing, and every `img()` hides itself on `onerror`. *Rule:* every
    runtime image has a fallback; never emit an `<img>` without a real source.
