**No text stroke on a see-through fill** (HoloPop title, Larisha's eye, 4 Dec 2026). *Broke:* the "HoloPop" logo
    showed thin lines inside the H, o and P. *Cause:* `-webkit-text-stroke` on gradient text (`color: transparent`,
    `background-clip: text`); Baloo 2's glyphs are built from overlapping contours, and a stroke draws every contour,
    so the joins show through the transparent fill. Strokes with `paint-order: stroke fill` on an opaque fill hide
    them. *Fix:* the outline is four 2u drop-shadows around the glyph alpha, no stroke. *Guard:* findings-check FAILs
    any visible text with a stroke that is not stroke-first under an opaque fill. *Rule:* outline gradient text with
    drop-shadows; any stroke on text is `paint-order: stroke fill` with an opaque colour.
