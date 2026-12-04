# Red team: Dish Stack Frenzy, draft 01M9170J5WZNNKP23C62WJ8A7D (5 Dec 2026, 02:15 WIB)

Fresh-eyes reviewer (did not build the round), real CDP touch at 360x780 and 360x640, empty save, en/ar/hi.
Fixed in draft 01M918AQPR2TSGKXXRSQ96P1K3.

| # | Sev | Finding | Fix | Status |
|---|---|---|---|---|
| 1 | P0 | Wrap card with chef line + tomorrow line squashed Share to 4 px (780 and 640, en/ar/hi) | buttons `flex-shrink:0`, card scrolls; tomorrow line skipped with a chef line; chef/tip/tomorrow hidden under 700 px; FLOW sets the chef line | fixed, ui-lint FLOW 0 FAIL |
| 2 | P1 | Share sheet preview showed an empty grey drawer | `shareCard()` frames on the counter stack projection (rack + counter visible) | fixed, `fix-share-card.jpg` |
| 3 | P1 | Slow sideways drag from a dish picked it once (220 ms still-hold fired before 10 px slop) | still-hold timer cancelled on any move over 3 px | fixed, input bot + 4-mode audit plain ok |
| 4 | P2 | Upgrade title wraps with a dangling "·" | non-breaking spaces around the separator | fixed |
| 5 | P2 | Boot-fail retry button called `location.reload()` (blocked in sandbox) | dead button removed | fixed |
| 6 | P2 | 7 languages, no fr | fr falls back to English (ui-lint fr passes) | open, accepted |
| 7 | P2 | "so close!" shown at any count | "so close" only when <= max(3, 20%) left, else "stack bigger next time" | fixed |

NOT ASSESSED by the red team: stuck/held/reuse modes, ghost-check, 10 taps/s burst, 10-minute pacing, 5 languages, perf, audio, reset flow.
