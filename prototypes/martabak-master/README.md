# Martabak Master

A cozy, timer-free street-food cooking game. Pour, bubble, sugar, butter, top, fold and cut the
Indonesian sweet martabak (terang bulan) with touch gestures. Serve customers night after night,
earn tips, unlock toppings and new stalls (Egg, Bánh Mì, Pani Puri). It's localized into
7 languages.

## Code layout

- `index.html`: portrait 720×1280 canvas, embedded font subsets, and a single module entry
  (`game.js`). The font files stay embedded for offline play.
- `game.js`: game runtime, renderer, controls, save/platform adapters, audio and progression.
  It explicitly exposes `window.run` and imports pure rules from `core/`.
- `core/regulars.mjs`: pure recurring-customer progression and save-sanitization rules.
- `core/scoring.mjs`: pure sugar-timing, cut-precision and score-grade rules.
- `core/economy.mjs`: pure chef-level, unlock-price, customer-count and order-tip progression.
- The core modules avoid `window`, `document`, canvas, audio and `lib` dependencies.
- `tests/*.test.mjs`: Node assertion tests; run each with `node tests/regulars.test.mjs`,
  `node tests/scoring.test.mjs`, and `node tests/economy.test.mjs`.

## Runtime systems

- CONFIG: live-tunable values from `gameConfig`, plus the Game Settings panel
- AUDIO: synthesized sound effects and adaptive music
- HAPTICS: every `sfx(key)` plays a matching `lib.haptics` effect from the `HAPT` table. Ambient
  sounds such as `pop` and `hiss` are left out. Holding to pour gives a continuous rumble (`pourLoop`).
- DAILY CHALLENGE + CELEBRITY GUESTS: a seeded daily order is saved in `S.dch`; it appears as the
  first guest of each night from night 2 until the player scores 85+. Reward: +250, plus 50 per
  consecutive day, up to 6 days. From night 3, a rare celebrity can arrive once per night with a
  signature order and tips ×2.5 for a score of 85+.
- REGULARS: Pak Budi, Sari and Oma Lina have fixed looks, usual orders and three story chapters.
  One visits per night from night 2 (not as the first guest). A 70+ serve advances a chapter and
  pays +60 / +120 / +300. Their pure progression rules are tested in `core/regulars.mjs`.
- SCORING: sugar-window timing, cut spacing and score-axis grading live in `core/scoring.mjs`
  and are covered by boundary tests.
- ECONOMY: chef-level thresholds/progress, shop upgrade prices, star prices, customer counts,
  streak, VIP/celebrity and topping tip multipliers are in `core/economy.mjs`, with boundaries tested.
- KITCHEN HELPER: from Chef Lv 3 on sweet martabak, waiting 1.4 s lets it lift the cake or spread
  butter. Automatic butter is capped at 22/25; touching takes control back.
- FIRST-SESSION FOCUS: before the first served order, the title screen shows only the start button
  and language chips. Returning players get a next-unlock progress pill that opens the shop.
- FIRST ORDER SPOTLIGHT: during the first order the kitchen dims softly around the current target
  (same live targets as the guide hand); steps advance only through the real gesture. A Skip pill
  in the top bar ends it, and the finished state is saved in `S.tut`.
- RECIPE BOOK: ten named sweet-martabak recipes (batter plus two toppings, data in `RECIPES`). Once per
  night, from the second guest, a recipe guest orders the first unlearned recipe the player can cook; a
  serve of 80+ learns it (+80 coins, all ten +500) and stamps a seal on the result card. The book is the
  Recipes tab of the Album; locked recipes name the shop item they still need. Saved as `S.rec` and `S.recV`.
- SHARE: result cards show a small Share pill that calls `lib.share({ title, text })` with the score.
- PLAY HANDOVER: a game started with `run('edit')` switches to play on a later `run('play')`,
  loading the player's save and opening the title screen.
- COACHING: result cards show one concrete tip for the weakest score area; no tip for scores 92+.
- CAMERA CUT: each cut shakes the screen; the final cut adds slow-motion punch-in, flash, letterbox
  bars and a "PERFECT CUT!" or "Clean cut!" callout.
- LOADER / FONT PERFORMANCE: saved language loads before fonts. Startup loads the Latin UI face
  plus only the active script subset. Language-picker labels use the device UI font, so listing all
  seven languages doesn't eagerly activate every embedded font. Switching language requests its
  font in the background. This reduces eager font decoding, not HTML transfer size.
- FUNNEL LOGS: `lib.log` writes `[MM] funnel serve …` per order and `funnel night_end …` at night end.

The global leaderboard is declared in `game_config.json` (`persistent_storage_config`, higher
score is better). Player progress is saved with `lib.saveUserGameState`.
