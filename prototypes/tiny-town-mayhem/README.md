# Tiny Town Mayhem

A playful 3D toy-town sandbox. Explore the plaza, set off authored chain reactions with hydrants, boxes, trampolines, springs, crates and cars, dodge a gentle cartoon police chase, visit the shop/café/station, and play hide-and-seek and race minigames. Complete 12 challenges, unlock cosmetics, fill a 24-sticker album, and climb the leaderboard.

## Files
- `index.html` — the existing 3D game and most UI/game systems (Three.js). The game remains inline intentionally; the main loop is `frame()`.
- `game.js` — module entry; loads the pure `juice.js`, `chain-logic.js` and `daily-logic.js` helpers and defines `window.run`, queuing calls until the main module is ready.
- `juice.js` — pure game-feel rules: sound-to-haptic mapping/throttling, landing and engine vibration, slow-motion, and chain milestone beats.
- `chain-logic.js` — pure authored-chain acceptance and scoring-cooldown rules, imported by the main game and tested separately.
- `daily-logic.js` — pure UTC-day task rotation, additive save normalization, and once-only daily claim logic.
- `visual-polish.css` — scoped keyboard focus, touch feedback, reduced-motion styling, and matching Daily/Share cards.
- `visual-polish.css` — scoped keyboard focus, touch feedback, and reduced-motion styling layered over the established UI.
- `UPGRADE_PROMPT.md` — explicit expert upgrade brief and guardrails.
- `game_config.json` — creator settings and leaderboard declaration.
- `asset_map.json` — project assets.

## Run tests
```sh
node tests/run.mjs
```
The tests cover haptic mapping/range/throttling, landing/engine response, time-warp bounds, chain milestones, score-pop coalescing, chain caps/cooldowns, and daily rotation, additive save defaults and one-time reward claims.

## Accessibility and mobile
The pause menu retains Music, Sound, Calm, Vibration, Photo and FPS controls. Photo mode now captures the in-game WebGL view and hands it to Astrocade's built-in `lib.share`; large chain milestones queue a same-frame snapshot and show a 4.5-second share chip. Today's Mayhem rotates a 4/5/6-link single-chain target by UTC day and pays 25 coins once, using only the new `dailyMayhem` save field. Vibration remains separately switchable; Calm and system reduced-motion preferences suppress extra motion. New UI strings are supplied in all 7 existing languages.

## Performance and safely deferred work
The world already batches static geometry, instances the domino boxes, pools particle buffers, bakes static shadows, caps particle spawns, and has an adaptive render-quality watchdog. Share snapshots reuse one small canvas; celebration confetti scales down with quality tier. The large existing inline game was not mass-rewritten; new deterministic rules live in small tested modules. A dedicated toy train/bird flock, real-device 60 FPS proof, and human playtests remain outside this local validation pass.
