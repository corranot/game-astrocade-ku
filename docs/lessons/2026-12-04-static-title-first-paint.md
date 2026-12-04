**Paint a static title before any script runs** (HoloPop + Dish, potato perf gate, 4 Dec 2026). *Broke:* both
    games showed nothing until three.js and the bundle had run: title at 2.7-2.9 s on the potato profile (budget 2 s).
    *Fix:* a splash in `index.html` (the game's own logo or name and a CSS loading bar, game palette, no script) that
    the game's HUD replaces (HoloPop) or removes after the first rendered frame (Dish): title at 0.4 / 0.8 s. *Guard:*
    the potato perf gate's title budget. *Rule:* every game's first paint is plain HTML/CSS in `index.html`.
