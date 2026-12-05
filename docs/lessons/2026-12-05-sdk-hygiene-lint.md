**Owner rules that a grep can see become lint rules, not only checklist lines** (studio knowledge, 5 Dec 2026).
*Broke:* the Dish and Skate pre-release audits (PR 667, 670, 671) found the same SDK mistakes the checklist already
named: `haptic('light')`/`('medium')` silently ignored, a `navigator.vibrate` fallback left in a helper, a Fever
`playbackRate` 1.08 on the BGM, a doubled `.lite .lite` selector, fonts blocking the first picture. Each was found by a
person reading code, late. *Worked:* `tools/lint-game.mjs` now FAILs on `navigator.vibrate`, a non-preset
`lib.haptics.play/start` name, a BGM `playbackRate` write and `.lite .lite`, and WARNs on `haptic('x')` names, a
`window.lib` alias, a blocking Google Fonts link and `location.reload`; CI runs it on every game a PR touches, with
fixtures `tools/lint-fixtures/sdk.js` / `sdk-clean.js` in its self-test. A sweep on 5 Dec: FAIL in photo-safari,
snowy-blocky-concept, snowy-voxel-concept (`navigator.vibrate`) and toy-city-stomp (BGM rate), to fix when touched;
`location.reload` stays a WARN because every hit today is a boot-fail retry button. *Rule:* when an owner rule names a
code pattern, add the grep to `tools/lint-game.mjs` with a fixture the same round; the checklist keeps only what a
grep cannot see.
