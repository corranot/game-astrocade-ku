# Hero Bridge Royale: Build & Race

A colorful single-player mobile arcade racer: collect your color bricks, build bridges over sky gaps, and qualify through 3 stages against AI rivals to chase the crown. Hero Plaza, evolutions, an upgrade shop, daily missions, the existing leaderboard, and 7 languages remain part of the game.

## Current extras
- Optional Daily Sky Course: the local day selects a reproducible brick layout and one of Sunset Rooftops, Candy Clouds, or Storm Isles. Opt in from the title screen or Hero Plaza; qualifying awards one separate 55-coin bonus once per day. Existing race rewards and leaderboard score rules are unchanged.
- Crown/first-qualifier result screen offers a one-tap share card through `lib.share({ image: canvas, ... })`. The locally drawn card uses the saved hero's cape, trim, hair and evolution palette, plus a podium, crown, stage and placing. No share content is uploaded until the player taps Share.
- Placed bridge bricks use the existing pooled particle system for dust and a short color flash; the next placement spot is outlined and a completed bridge gets a traveling light ring. Crown wins use pooled fireworks/confetti particles, a winner beam and the existing orbiting finish camera.
- Runner crowd, bricks, bridge planks, particles and sky birds are instanced/pool-based; adaptive quality reduces particle density and blob-shadow opacity before lowering render quality.
- The first practice countdown is 2 seconds; existing tutorial, controls, saved progress, settings and leaderboard are preserved.

## Code layout
All game code remains inline in `index.html`. The production bundler needs the inline import map for bare Three.js imports; extracting it into modules previously broke runtime loading and was reverted. `game.js` is the required placeholder.
- First inline module: bundled Three.js addons exposed on `window.__ADD`.
- Second inline module: game rules, AI, world, runners, events, HUD, Plaza, audio and boot flow.
- `game_config.json` keeps the existing leaderboard declaration. New player-state keys are only `dailySkyOptIn` (default off) and `dailySkyClaimDay` (default -1); existing saved keys are not renamed/reset.

See [`UPGRADE_PLAN.md`](./UPGRADE_PLAN.md) for the explicit meta-prompt and staged QA record.
