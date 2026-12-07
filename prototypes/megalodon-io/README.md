# Megalodon.io: Eat & Evolve

A 3D underwater survival-arcade game built with Three.js. Start as a Guppy, eat smaller fish, evade larger rivals, and grow through eight sea-creature stages toward Megalodon and Leviathan. It includes bot rivals, eight rotating event types (one every 30 seconds), bosses, upgrades, daily missions, skins, seven languages and a global leaderboard.

## Code structure
- `index.html` holds fonts, CSS, HUD/menus, the classic 405×720 stage scaler, an import map and the legacy inline game module. The main game stays inline for the production single-page composer; `game.js` is retained as a legacy workspace stub.
- `game_logic.mjs` is the canonical pure rules module for tuning validation, daily mission selection, end-of-round coin payouts and first-run spawn protection. It is imported through a generated `data:` URL so the final page stays self-contained. Run `python3 tools/embed_logic.py` after editing it.
- `tests/game_logic.test.mjs` covers those deterministic rules with Node's test runner (`node --test tests/game_logic.test.mjs`).
- The inline module explicitly assigns `window.run`; it applies Play/Edit mode changes, locks gameplay in Edit mode and uses the platform's creator-settings panel for tuning.
- Saving uses `lib.saveUserGameState`/`getUserGameState`, with localStorage as a fallback. The leaderboard uses `lib.addPlayerScoreToLeaderboard` and is declared in `game_config.json`.
- Haptics are the `hz`/`hzBoost`/`hzStop` helpers at the top of the module script:
  - a small tick when you eat, and a thud when you eat a rival
  - a success pulse when you evolve or start a rush
  - a warning when a boss appears
  - a heavy pattern when you die
  - a soft rumble while you hold Boost. It stops on pause, death or when the app is hidden.

## Discovery and first-session clarity
- The store card keeps the recognizable title `Megalodon.io: Eat & Evolve` and now targets Indonesian-speaking players with a concise, accurate description of the core loop: eat fish, avoid predators, evolve into a Megalodon, and chase leaderboard scores.
- The title screen's promise now says there are eight event types, not “live events”; the events rotate inside each run and aren't a live internet service. This wording is localized across all seven game languages.
- The first-run path starts with a tap-to-hunt action, gets a brief 7-second protective shield on the first run, and presents contextual tips for movement, prey, danger and evolution. Safe/dangerous rival labels also use shape cues (▼/▲), not color alone.
- The post-run screen offers replay and upgrades, reports rank, best score, mass, rivals eaten and coins, and now retains the name and size of the rival that caused a death.
- The card and game describe bot rivals honestly; don't label this as real-time multiplayer.
- Astrocade does not expose in-game card impression/click analytics in this game code. Use platform analytics if available; test one card change at a time and judge it by starts, early drop-off, completed runs and repeat plays rather than stuffing keywords.

## Expert pass (v2)
- **Daily missions**: there are 3 a day, picked from the date. The mission types are eat fish, eat rivals, evolve into a species, reach a frenzy, earn coins, and get revenge. Progress is saved in `r.msDay/msP/msC`, rewards are paid automatically, and a red dot appears on the Upgrades button while missions are unfinished. Missions show at the top of the Upgrades panel.
- **Skins**: there are 6 (Classic, Golden, Neon Abyss, Shadow, Ruby, Rainbow). Each one tints the player's instance color, via `skinTint`. They're sold in the Upgrades panel as `buy('skin:N')` and saved in `r.skin` plus the `r.skins` bitmask.
- **Smarter rivals**: `packHunt` makes hunters aim ahead of the player, and a second hunter flanks from the side. The rival that eats you becomes your nemesis (`n.nem`). It gets a 😈 red label, a wider hunt radius and 1.8× aggression toward you, and eating it pays out a REVENGE coin bonus.
- **Juice**: eating a rival triggers a kill-cam, with a camera zoom punch (`n.punch`) and a longer slow-motion.
- **Creator tuning**: `lib.showGameParameters` edits `gameConfig.tuning`, which holds playerSpeed, rivalSpeed, rivals (0–12), eventEvery (seconds), aggression and coinMul. The game re-reads it every 500 ms (`Cg`).
- The new UI strings are translated into all 7 languages and merged into the `Qe` dictionaries.

## Studio-quality upgrade pass
- Wrote the explicit staged product brief in `DESIGN_META_PROMPT.md` and executed the highest-confidence fixes without changing the thumbnail.
- Fixed a title-screen regression where the mission badge class overwrote the upgrade button's layout. Mission and upgrade notices now share a positioned pseudo-element while all four buttons stay in the row.
- Increased primary touch areas (title actions, close, purchase and settings rows) to at least 54 logical stage pixels; spaced the HUD timer, evolution meter and settings button to prevent overlap.
- Edit mode displays a creator-settings hint, hides play-only title actions, ignores touch/keyboard start controls, stops haptics and does not grant the daily login reward. Switching modes via `run(mode)` is supported.
- Coin missions now include the end-of-run reward payout; tuning, mission selection, payout and spawn shield rules are unit-tested.
- Visual and input verification was run in the 720×1280 mobile harness for title, menu, active play and Edit-mode blocking. The known harness check completed without JS errors. This does not substitute for playtests with real first-time players or a matrix of physical devices.
