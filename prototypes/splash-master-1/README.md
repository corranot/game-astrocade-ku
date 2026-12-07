# Splash Master #1: Waterpark Dive

Eat, grow giant, climb the tower, dive and make a splash that sweeps the resort. Includes worlds, rebirth, pets, quests, daily gifts and a leaderboard.

This game predates the workspace layout: its code lives inline in index.html (Three.js module script).

## Haptics (lib.haptics)
- `HAP_FX` table (next to `SFX`) wraps each physical sound with a matching vibration: munch, hop, land, leap, trick, perfect, tier-up, buy, etc.
- `feel()` scales the splash impact from a light tap to a long double-thud by splash class.
- `hapRumble()` provides a continuous rumble while charging a leap (grows with charge) and while falling (grows with fall speed); stopped on impact / any other state.
- Haptics only fire in play mode, and can be turned off with the "Vibration" setting.

## Game Settings panel (showParams / applyCfg)
- Character colors: swimsuit, shirt, skin, hair (`character.*Color`), recolored live.
- Tuning multipliers on top of the built-in balance: `settings.runSpeedMult`, `settings.foodMult` (snack kg), `settings.coinMult` (splash coins), stored in the `TUNE` object.
- `settings.vibration` toggles haptics.
- game_config.json holds only keys the game reads (legacy unused towers/pets/rebirth data was removed); balance lives in index.html (TOWERS, PETS, EGGS, TIERS).

## Rivals (npcs)
- `npcs[]` (up to 5: name + quotes idle/eat/jump/splash/react_player) take the first bot slots (`buildAvatars`).
- `botSay` shows a speech bubble on the bot's tag; `tickSay` runs idle/eat/jump lines on a cooldown; bots shout on splash; `rivalsReact` after the player's splash.

## Edit mode
- `editShowcase()`: the loader and HUD hide, no run starts (no save, score, haptics); the resort orbits so Game Settings changes show live.

## Dive/share/daily polish
- `impact()` builds the water column, crown, foam ring and pool-wide wave; drops/sparks use fixed reusable pools. During a fall, pooled-instanced body-trail beads and wind streaks animate, the camera zoom/FOV nudges in near impact, and high splash classes add a synthetic crowd cheer/whistle. Existing slow-motion, shader caustics, and splash SFX are reused.
- `splashShot` captures the rendered scene near the column peak. `shareCardCanvas()` composes the photo, splash size, selected tower, brand and NEW BEST badge; `shareSplash()` sends it through `lib.share` (no network request from game code).
- Daily objective fields `dailySplashDay`, `dailySplashTarget`, `dailySplashClaim` are additive save fields with zero defaults. `ensureDailySplashGoal()` seeds a target from the prior PB; `completeDailySplash()` pays a modest coin chest and Beach Egg ticket once per UTC day. Existing save keys and leaderboard metric are unchanged.
- Share and goal labels are translated in all eight built-in languages. Fresh-player first-move hint is hand-only; there is no instructional sentence before the first snack.

## Tests
- `node tests/config.test.mjs` — Game Settings keys exist, rivals are valid, leaderboard declared.
- `node tests/economy.test.mjs` — rough economy pacing model.
- `node tests/daily-share.test.mjs` — additive daily-save fields, eight locale labels, built-in image share and first-dive capture wiring.
- `node tests/performance.test.mjs` — mobile quality tiers, adaptive governor behavior, enabled reduced shadows, and reusable particle pools.

## Mobile performance
- Coarse-touch play starts at tier 1 (540×960 drawing buffer, 512px shadows refreshed every 4 frames); tier 0 falls back to 420×747, 256px shadows refreshed every 6 frames, and a smaller spray budget. Tiers 2/3 step back up only after 10 seconds of sustained headroom.
- Existing per-frame simulation is not skipped to fake an FPS number; the governor lowers render cost instead. Headless SwiftShader profiling is not representative of a phone GPU, so 60 FPS on physical mid-range hardware still needs device profiling.

## Economy (stage 2)
- Tower costs: 150 / 600 / 2K / 7K / 22K / 70K / 220K. A rough greedy-player model (tests/economy.test.mjs) puts the towers at ~1/5/10/22/37/81/158 min on a first run, about twice as fast after a rebirth (towers are kept on rebirth).
- Leaderboard stays on lifetime coins (S.total) so existing ranks stay valid; the best splash shows on the result card.

## Panels
- `.card` sizes to its content (max 540px, scrolls inside) instead of a fixed full-height card.
