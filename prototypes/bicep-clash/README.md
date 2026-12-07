# Bicep Clash

A mobile-first 3D arm-wrestling clicker. Tap to train, build combos and Frenzy, time duels against an endless ladder of bosses, collect/evolve pets (including Golden pets), rebirth, chase a weekly ×3 boss, and climb the lifetime-power leaderboard. Supports English, Indonesian, Hindi, Vietnamese, Spanish, Bengali and Arabic.

The game predates the workspace layout: gameplay and rendering remain in the legacy inline `index.html`; `game.js` is a required placeholder. `game_config.json` holds creator settings; `asset_map.json` contains game media. Existing save fields and the leaderboard metric are unchanged.

## Current polish and UX
- First-ever Gym Novice duel remains forgiving; new players can use a parser-time, no-copy gym tap surface while the scene loads. Captured taps become real power/combo training after the existing save is loaded. Fresh players skip the old title gate and meet the first rival quickly; existing saves return to the familiar title flow.
- Daily Rival: a deterministic-per-day pick from already-defeated bosses; victory awards bonus coins and one saved free egg. `dailyRivalId`, `dailyRivalDay`, `dailyRivalClaimed`, and `freeEggs` are additive save fields. The badge only appears while ready. Free eggs can be used on the player's chosen egg type without spending Wins.
- Victory card: each win result has a Share button. `shareVictory()` draws an original 720×1080 arm-wrestling slam illustration on a local canvas and sends it to the platform `lib.share()` sheet with the boss name and current player title. No thumbnail changes or external image requests.
- Duel FX: pooled particles add chalk/sweat at the grip and wooden splinters on a win; the existing crack decal and confetti remain. Fixed DOM overlays add progress energy, clutch speed lines/zoom, a camera-flash beat and a ring shockwave. Existing point/spot lights, shadow key light and crowd motion are enhanced with one reusable low-opacity table haze cone and a subtle neon pulse.
- Duel audio builds on the existing synth clips and music mix: heartbeat and crowd intensity rise with strain; the training tap is punchier and its pitch still rises with combo; the existing wooden slam/reveal sounds stay under the master volume setting.
- `FX_N` is an instanced particle pool, training floaters reuse a 28-element pool, and existing adaptive quality reduces particle emissions before further resolution/shadow cuts; haze and extra duel screen FX are trimmed at lower quality. No new CDN requests or postprocessing/bloom pass.
- Existing earlier polish remains: first-boss help, staged Pets/Rebirth unlocks, offline training, Reduce Shake, readable striped timing zone, title ranks and personal record cards.

## Explicit deferred decisions
Wins still serve as both boss reward/score and egg currency, and the leaderboard remains lifetime power, to avoid breaking existing progress/entries. No ads, energy limits or paywalls.
