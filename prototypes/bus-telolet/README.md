# Bus Telolet

3D endless bus-driving game (three.js): swipe lanes, brake into stops, honk TELOLET for crowd combos, refuel, beat rivals, upgrade in the garage, daily missions, leaderboard, 7 languages.

## Code
- `index.html` — page, visual shell, three.js addon loader, and classic script tags for rules then game runtime (production bundler compatibility).
- `game.js` — main game runtime (`window.run`); game rendering, UI, input and game state. Ends with `window.run = run;`.
- `game-logic.js` — pure, DOM-free UMD rules, exposed as `window.BTLogic` for the runtime and imported by Node tests: default save schema/sanitization, pacing, encounter routing, pickup pitch, near-miss, sticker unlocks, boss ladder, daily streak, event calendar and stop glyphs.
- Key runtime sections: I18N `TR`, `AU` (WebAudio), `GS` state, `updateTraffic`/`busCollide`, `gameStep`, `loop`, `UI`.
- Polish layer: near-miss "CLOSE CALL" chain (`nearMissTier`/`nearMissPay` in `game-logic.js`), engine rumble + all vibration through `lib.haptics`, speed-line overlay `#speedfx` (`speedFx()`), ↩ marker for a stop left behind.
- Discovery/onboarding polish: updated the localized TELOLET tip to explain crowd combos; card description now identifies the game as Indonesian arcade bus-driving and names its core hook.
- Sticker album: `STICKERS` + pure `stickersEarned()` in `game-logic.js`, checked each second by `stickerTick()`, saved in `SAVE.stk`, shown under Missions.
- Rival boss ladder: `bossFor(SAVE.rw)` names the rival (Si Kancil → Legenda Telolet), raises its speed and payout per win.
- Daily streak (`streakNext`, SAVE.ds/dsN, banner on first shift of the day), colour-blind stop glyphs (`STOP_GLYPH` on seats + next-stop dot), scripted first-player TELOLET demo at ~9.5 game seconds, early crowd for returning drivers.
- Daily Route: title chip can opt in/out (`SAVE.drOn`); deterministic daily Rice Fields / Beach Road / City Night / Mountain Pass / Market Lights theme. Completing a shift on it pays 8000 coins once per date (`SAVE.drPaid`) without adding to shift score or leaderboard. City Night holds its night lighting.
- Live events (`eventFor` calendar: Mudik around Eid, Merdeka Aug 10–24, New Year): ×multiplier in `addMoney`, title chip `#tEvent`, sticker `s_event`, event-only livery index 8 `EVENT_LIV` (price Infinity → "Event only" button; granted in startPlay during an event). Highlight photo (`takeSnap` after render on combo ≥5 / boss win) appears as a polaroid and gets a thumb-sized `lib.share` button with localized combo/boss text.
- Joy FX: 3 pooled horn-wave rings, 18 pooled musical-note points, existing pooled confetti, recycled wheel dust/rain-splash particles, passenger hop + coin-to-wallet fly animation, near-miss spark burst and slow-mo tick. One low-poly kite and bird flock in rice/beach chunks; green foliage sway in the world vertex shader. No new remote assets/requests.
- Road coins (`initCoins`) use `stdMat`, so they share the world-bend shader with the road and stay in their lane on curves and over the horizon.
- `ROADMAP.md` — phased studio upgrade meta-prompt with status.
- Rain-on-lens overlay `#rainfx` while it rains; `PERF.fx` sheds confetti/notes/wheel-puffs before the existing dynamic render-scale and shadow reductions when frame times rise.
- `tests/*.mjs` — run with `for t in tests/*.mjs; do node "$t"; done`. Existing tests import and exercise the exact `game-logic.js` object used at runtime; they need no browser DOM.
- The pure rules never access `window`, `document`, or `lib`.
