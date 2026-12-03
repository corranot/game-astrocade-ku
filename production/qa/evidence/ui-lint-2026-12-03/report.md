# UI lint first run: current drafts in the repo (3 Dec 2026)

Tool: `tools/ui-lint.js` (docs/aaa-look-and-feel-stack.md rec #1). 8 languages (en, id, ar, es, fr, vi, hi, bn) x
3 phones (360x640, 360x780, 412x915), default flow (start screen, one centre tap, second screen). Read-only: no game
or draft was changed. Every clip below was confirmed by pixels (overflow toggled off and on, ink that only appears
with overflow visible), and each crop was reviewed at 2x (`fail-sheet.jpg`). `[STUDIO RULE]`, not a backend gate.

| Game | FAIL | WARN | Real defects found |
|---|---|---|---|
| Sunset Carnival (`prototypes/sunset-carnival`) | 3 | 21 | goal pill `#h-gt` (`overflow:hidden`, `line-height:1.15`) cuts the Arabic shadda (نظّف), Hindi ो tip and Bengali ি top, all 3 phones |
| Dish Stack Frenzy (`prototypes/dish-stack-frenzy`) | 9 | 42 | `#c-trips .lbl` cuts Bengali ি (বাকি ট্রিপ); `#b-sets .tl` cuts Arabic أطقم; toast "Tap a dish first" white on orange 2.5:1 (412x915, all languages) |
| Kitty Winter Skate (`prototypes/kitty-winter-skate`) | 1 | 67 | Rank button label "Peringkat" (id) cut 1 px on the right, all 3 phones |
| Fix It Doodle (`prototypes/draw-it-alive-2`) | 0 | 0 | canvas UI: drawn text on screen checked (no off-canvas or overlapping labels); no DOM HUD |
| HoloPop Card Shop (`prototypes/holopop-card-shop`, pulled snapshot, `HOST=1`) | 1 | 0 | letterboxed to 9:16: a 91 px flat purple band at the top (and the same at the bottom) on 360x780 and 412x915, every language; none at 360x640. Canvas text on screen checked: no clip or overlap |

WARNs are mostly tap targets between 24 and 44 px (40 px pills and 32 px Skip buttons) and contrast between 3:1 and
WCAG AA; they do not block. Per game details: `<game>/summary.md`, crops in `<game>/crops/`.

Limits: the default flow sees two screens only; deeper screens (result, shop, menus) need `FLOW=<file>`. Text drawn
into 3D textures is not checked; a game exposes `window.__uiBoxes()` for that.
