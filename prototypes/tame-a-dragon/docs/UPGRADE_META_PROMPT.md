# Upgrade Meta-Prompt — Tame a Dragon: Sky Riders

Role: a senior team from a top mobile studio (game director, UX lead, art director, economy
designer, tech lead). Goal: make the game clearer, fairer, better looking and more replayable
without breaking anything. Each stage ships on its own, is verified (unit tests plus an in-browser
check with zero console or harness errors), and never changes the cover thumbnail.

## Rules for every stage
1. Change one system at a time. Keep pure logic in `src/logic.js`, with tests in `tests/`.
2. No new always-visible text. Teach with layout, icons, motion and the existing tips.
3. Every state must be readable without relying on colour: use an icon, shape or motion as well.
4. Verify at 720×1280 with touch: boot, title → play, and the changed screen, with no errors.
5. Respect the existing adaptive graphics quality and the 7 supported languages.

## Stages
| # | Stage | Brief | Status |
|---|---|---|---|
| 1 | First 60 seconds | Measure time-to-first-tame (`lib.log` "ftue: first tame after …"), then watch 5 new players and note where they hesitate. | Measurement added ✅ / player sessions: creator |
| 2 | Calm first-session HUD | Progressive disclosure: the first flight shows only fly/boost/TAME. Stable and daily pop in after the 1st tame; shop, ranks, gift and the mini leaderboard after the 2nd. Tips that point at hidden features wait until those features appear. | Done ✅ |
| 3 | Colour-blind TAME | The RED state uses a hand icon instead of the lasso, plus stripes, a dashed rim, a shake and its own vibration. | Done ✅ |
| 4 | Economy map | Formulas exist (`RAR_GEM`, `evoCost`, `upPrice`, `ascPrice`, ~45 min to the first Ascend). Tuning needs the real per-minute gem and fruit rates from stage 1 playtests. Flag walls longer than 10 min, then tune constants only. | Next (needs playtest data) |
| 5 | Dragon personalities | Each island has a temperament (gentle, hothead, cool, jittery, proud, trickster) that sets the RED rhythm: single or double flashes, and the window and gap length. Every species has its own roar pitch. Hothead, proud and trickster dragons, plus every guardian and elder, surge away on RED (always catchable). Roles keep their own flight styles. | Done ✅ |
| 6 | Session rhythm | Chained session goals (tame 3 → 4 → 5) with a progress chip and a gem chest that grows. A headline event (Elder hunt, otherwise Golden Dragon) once per session after 5 min. After the 2nd goal: a nudge to claim the daily streak, or a "come back tomorrow · Day N" toast. | Done ✅ |
| 7 | Visual identity pass | Evolution is now a show-stopper: light pillar, slow-mo, a second shockwave in the rarity colour, and a sunburst behind the card with a rim in the rarity colour (stable evolutions get a flash and burst too). One message at a time mid-screen: tips wait for banners and toasts. Off-screen dragon markers stay clear of the right button column and the gift timer. The existing UI style (rounded pills, Baloo font, navy/cream palette) is kept as the house style. | Done ✅ |
| 8 | Low-end device pass | Composed-page touch smoke + 4× CPU-throttled software-WebGL emulation: play rendered, adaptive quality stepped to level 5, no errors. This is not a phone GPU/heat test; physical checklist is in `docs/DEVICE_TEST_PLAN.md`. | Emulation done ✅ / real phones pending |
| 9 | Code foundation | Pure economy formulas (`economy.js`), Dragon-dex bitmasks (`collection.js`), quest progress (`progress.js`) and save sanitization (`save.js`) are extracted, imported by `game.js`, and covered by unit tests. Astrocade lib I/O/rendering remains in the shell; later extraction should keep changing one seam at a time. | Core modules done ✅ / shell remains |
