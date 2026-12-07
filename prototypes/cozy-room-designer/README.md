# Heart Room Designer

A cozy isometric room-decorating game. You drag furniture onto the floor, hang decor on the walls, change the floor, walls and lighting, and roll inspiration cards. You can also take framed photos and decorate several rooms in a house. Visiting guests (Mochi, the bunny, the fairy…) arrive with wishes and reward you in hearts. Hearts unlock furniture, sets and Dream Star upgrades. There are XP levels, daily streaks, events, combos, a sticker album and a leaderboard.

## Code structure
- `index.html`: markup, CSS and DOM UI. It loads only `game.js`.
- `game.js`: the entry module. It imports `src/i18n.js` and `src/app.js` and sets `window.run`.
- `src/i18n.js`: translations for 7 languages (including Arabic, right-to-left). Exposes `window.I18N`.
- `src/app.js`: the game shell. Contains the catalog, rendering, input, UI, visitors, the photo mode and the "juice" layer (`JX`: combos, XP, stars, events).
- `src/logic/progress.js`: pure progression math (XP curve, level rewards, Dream Star cost, visitor stars, combo bonus, day keys and streaks).
- `src/logic/feedback.js`: pure game-feel tables. Every moment (pickup, place, combo, buy, visitor, level-up…) maps to a haptic effect. It also holds the placement drop/squash animation curve. Items are tagged soft, hard or wall for their haptic and placement pitch.
- `src/logic/unlocks.js`: staged feature unlocks by designer level (photo, inspiration, shop and look tabs, zoom at Lv2; tidy, vibe, faves and recent at Lv3; designs, clear and house at Lv4). Also holds the visitor friendship levels. Edit mode shows everything.
- `src/logic/seasons.js`: local day numbers, weekly design themes (style → bonus guest hearts, rotating each Monday) and the tomorrow-parcel rules.
- `tests/logic.test.mjs`: unit tests for the logic modules. Run with `node tests/logic.test.mjs`.

## Feel
- Haptics go through `lib.haptics.play` via `buzz(event)` in `app.js`, throttled to 45 ms per event type.
- Photo frames include a retro date stamp and the room name.
- Newly placed items drop in, then squash and stretch as they land (`popAnim` in feedback.js, `POP_MS` long). Wall decor pulses in place.
- Ambient life: fireflies wander at night and pink petals drift down by day (`updateParticles` / `drawParticles`). Both pause when the player is idle and in photo mode.

## First session
- A brand-new player sees a reduced toolbar and a pulsing first tray card. The first visitor (the tutorial wish) arrives about 2 s after the first piece is placed, so the visitor card never covers the empty room at boot.
- First-time spotlight: while the first wish is open, the screen dims softly around the next thing to do (the first tray piece, the guest's card, then the tray until the wish is met). Steps move on only when the player really does them, the overlay never takes input, and a Skip pill ends it. It is saved through `prog.tutorialDone`, so it never repeats.
- When a level-up unlocks tools, the new buttons pulse and a toast names them (`applyFeatureGates`).
- The visitor card shows a 💞 friendship level, and the "happy" card announces when that level goes up.

## Return hooks
- **Weekly theme:** the visitor wish card shows this week's theme chip (e.g. 🎀 Cute Week). Each placed piece of a matching style adds +2 hearts to a guest's reward, capped at +10, and the bonus shows on the happy card.
- **Tomorrow's parcel:** the first happy guest after the tutorial schedules a parcel for the next local day (`JX` state `parcelDay`, saved). On the next session start it opens: it unlocks the cheapest locked piece, or gives +25 ♡ if everything is unlocked. After that the cycle repeats.

## Sharing and start-up
- A happy guest's card has a small 📤 Share button. It calls `lib.share({ title, text })`; the host's card shows the game's own picture.
- `game.js` starts the room once. If the room first opened as a preview (edit) and is then started for play, it switches the same room to play: the player's save loads and the play-only systems start.
