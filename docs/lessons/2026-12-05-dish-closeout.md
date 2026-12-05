**Dish Stack Frenzy close-out: what the next game repeats and avoids** (Dish Stack Frenzy, 5 Dec 2026).
*Broke:* over 20 rounds (PR 585-671) her phone found what our gates did not: ghost taps from time-window dedupe,
z-fighting under the tray, a sudden blur from a mid-play tier swap, a yellow Fever tint, a 1.08x Fever BGM, stacked
toasts, a text-only share, page reload on reset, invisible stack chips. *Worked:* one action per press (global press
counter), 0.3 s guard only on self-opening panels, raycast taps on the drawn shape, `near` = 0.25 x camera distance with
`polygonOffset` bands, `lowGpu()` boot tiers with one one-way emergency step-down, BGM as a `generate_music` asset at
1.0, one notice queue, a 720x1080 share card with a dismissible sheet, reset in place, a test per state-driven HUD
element, and `tests/coplanar.js`/`tests/ghost-steps.js`/`tests/audit-guards.test.mjs` as reusable guards. *Rule:* the
next game (Sunset Carnival) starts from these patterns and copies Dish's guards before its first draft; its brief cites
this file, the `CLAUDE.md` "Every game, from her Dish Stack Frenzy feedback" list and `tools/lint-game.mjs`.
