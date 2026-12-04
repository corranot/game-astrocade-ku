# Skateboard Snow Park: haptic presets and SDK hygiene (5 Dec 2026)

Found by a code audit of draft 01M91GT8PRYNSCE3W9EZP0RRYX after the red team had passed it.

- **Haptics were silent on the core actions.** `boost`/`bank` called `haptic('light')` and `bail` `haptic('medium')`;
  `lib.haptics.play` only knows `tick | tap | thud | success | warning | error` (or an effect object), so those calls
  did nothing. Ollie, trick, grind start and landing had no haptic at all. Fix: the save bridge passes only valid
  presets (or an effect object) and spaces effects >= 50 ms (host motor takes 20/s); core actions map to
  ollie `tick`, trick `tap` (big trick `{ intensity: 0.75, sharpness: 0.8 }`), grind start `tick`, landing `thud` when
  hard else `tick`, boost `tap`, bank `tap` (`success` at x4+), bail `thud`.
  Guard: `tests/logic.test.mjs` scans every `haptic(...)`/`haptics.play(...)` string in the game for a valid preset.
- **`lib.showGameParameters` ran only in edit mode.** The host wants it once per `run()` in play and edit.
  Guard: `tests/share-reset.js` counts the calls over `run('edit')` + `run('play')`.
- **A window click listener leaked on every restart.** `bindInput()` used a bare `window.addEventListener('click', …,
  true)`, so `destroy()` never removed it and each Reset kept the old app alive. Fix: `this.on(window, …)`.
  Guard: `tests/share-reset.js` counts window click listeners over two resets (CDP `getEventListeners`).
- **Reset could resurrect the old save.** `flush()` returns before the first read succeeds, so a Reset after a failed
  read never wiped the server copy, and `destroy()` flushed the old state again. Fix: `SaveBridge.reset(fresh)` calls
  `lib.deleteUserGameState`, writes the fresh state and stops further writes from that instance.
  Guard: `tests/logic.test.mjs` (failed read, then reset: delete + fresh save only).
- Every guard was shown to FAIL with the fix removed and PASS with it.
- **Rule for every game:** haptic names come from the SDK preset list only; every window/document listener goes
  through the app's tracked `on()` helper; `showGameParameters` runs in both modes; a reset deletes the host save
  explicitly instead of relying on the normal save path.
