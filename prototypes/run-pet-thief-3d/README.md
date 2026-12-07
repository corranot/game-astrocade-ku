# RUN! Pet Thief 3D

Steal rare pet statues from temple ruins, outrun the Stone Golem across collapsing bridges, and grow a coin-earning base
(5 temples/biomes, 30 pets, buddy abilities, upgrades, rebirth, daily streak, quests, leaderboard, cloud save, 8 languages).

## Code structure
- `index.html` — the core game, inline (Three.js + Rapier, world builders, characters, Golem AI, UI, audio, i18n).
  It loads `./game.js` first, reads `window.__ECON` / `__PROG` / `__MOOD` / `__COS` / `__ENH`, exposes `window.__CORE` (biome preview) and
  registers its boot function as `window.__coreRun` (also `window.run`; it drains `window.__astroRunQueue`).
- `game.js` — entry: installs `__ECON`, `__PROG`, `__MOOD`, `__COS` + `__ENH`, defines `window.run` (queues until the core is loaded).
- `src/economy.js` — pure economy/progression formulas (prices, speeds, income, rebirth, XP, rarity roll,
  Head Start consumable price / cap / delay; save field `hs`).
- `src/progress.js` — pure: persisted play stats (`S.st`), adaptive Golem assist after repeated losses, perfect-escape
  bonus, collection count (X/30 on the result card), reduce-shake amplitude (Settings > "Less shake", `S.calm`).
- `src/cosmetics.js` — pure: unlock/equip Star (1,200) and Aurora (4,500) trails, consume Head Start, and one-time base decor bit purchases. The core adds trail sparks, Everglow planter (5,000), Pet Fountain (3,500), Glow Lanterns (5,500), and Trophy Shelf (8,000).
- `src/golemMood.js` — pure: Golem emote per state change (rage/dizzy/huh/haha) + bubble pop scale; the core draws
  `#golBub` projected above the Golem's head; Everglow Planter (5,000 coins) is a permanent base cosmetic.
- `src/tuning.js` — pure: creator tuning + texts (read + clamp), Golem speed cap (always escapable), danger level,
  heartbeat clock, sound/hit -> haptic maps.
- `src/enhance.js` — shell: `lib.showGameParameters` settings panel, `lib.haptics` feedback (hooked into the core's
  `sfx()` / `feel()`), red danger vignette + heartbeat while the Golem closes in, title texts, studio boot.
- `src/studio.js` — edit mode "Studio Kreator": temple preview, logo text inputs (written to `gameConfig.texts`),
  danger-effect test. Gameplay never starts in edit mode.
- `tests/*.test.mjs` — unit tests: `for t in tests/*.mjs; do node $t; done`.
- `docs/ROADMAP.md` — the studio-grade upgrade meta-prompt, its stages and their status, plus the playtest checklist.
- QA hooks: `window.__CORE.qa.end()`, `.panel('ovShop'|'ovIdx'|'ovDay'|'ovRank'|'ovSet')`, `.close()`, `.emote(k)`, `.save()`, `.shop()`, `.garden(on)`, `.addTrailParticle()` open screens / trigger states
  for screenshot checks.

## Creator config (`game_config.json`)
- `tuning`: `golemSpeed` 0.6–1.4, `heroSpeed` 0.8–1.3, `coinBoost` 1–5, `startCoins` 0–5000 (new players only),
  `dangerFx`, `haptics`. Read live every frame.
- `texts`: `title` (≤14), `subtitle` (≤24) — the title-screen logo.
