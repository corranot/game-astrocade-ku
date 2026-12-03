# Fix round: Dish Stack Frenzy + Kitty Winter Skate (3 Dec 2026)

Owner chose "fix both" on the ui-lint findings (DSF 9 FAIL, KWS 1 FAIL).

| Game | Fix | ui-lint | Touch audit (plain/stuck/held/reuse) | New private draft |
|---|---|---|---|---|
| Dish Stack Frenzy `01M8WATJ9SFS7MNGB9XRKRMQ8K` | `.two .lbl/.val`, `.tl`: `overflow-x:clip; overflow-y:visible` (Hindi/Bengali/Arabic marks no longer cut); toasts get a dark text shadow (white on light orange/teal/red was under 3:1) | 0 FAIL | all ok, 30 steps | `01M8XYXFVTHQSEF9BAY61A9C10` |
| Kitty Winter Skate `01M8W2AYB7QBS1SPEAWCQZH0F6` | `.hud-btn` gap 6→4 u, padding 8→7 u (one label cut at 360 px) | 0 FAIL | all ok, 49 steps | `01M8XYXHTG7DV45332F70KJ9V7` |

Also: unit tests (34 / 24) pass, bundle test started:true with 0 errors (first frame 2.2 s / 2.5 s), ci-checks ok.
`tools/ui-lint.js` now skips the contrast check for text that moved between measurement and screenshot
(a moving world tag in KWS was read against the wrong pixels).

Not published, no thumbnail. Files: `before-after.jpg` (2x crops), `*-touch-plain.jpg` (each audit step by touch).
