# Ocean Alive — Implementation Notes

This update follows the creator's requirements while preserving the existing thumbnail, title, core controls, eight-stage growth, AI rivals/pack hunting/nemesis, event system, bosses, progression, missions, skins, haptics, leaderboard, and existing save keys.

## New player / first session
- On the first run only, one of the existing small prey is positioned safely just ahead of the Guppy; its mass/growth value is preserved. The first movement cue is an animated hand, not a text tutorial. Existing later-run tutorial tips remain.

## Daily Deep Dive
- `game_logic.mjs` selects Coral Reef, Kelp Forest, Midnight Trench and Sunken Ship in a deterministic four-day UTC cycle from the local date key. Their fog/background/ray palettes change the scene presentation without altering combat, event timing or physics.
- The `Daily Deep Dive` chip is in the title/menu layer only, never over active swimming. Reaching Megalodon (stage index 6) pays a new fixed +100-coin bonus once per daily dive; all existing rewards and multiplier behavior remain unchanged.
- Save additions are only `deepDiveDay` (string) and `deepDiveClaimed` (0/1), with safe defaults. Existing coins, upgrades, skins, missions, best score, and settings are not renamed or reset.

## Finish/share and effects
- Post-run screen shows a locally drawn poster preview of the highest stage, its name, mass and run rank. Share calls `lib.share` with the generated canvas; it makes no network request until the player taps Share, does not modify saved progression, and leaves Play Again visible first.
- Normal bites add a small sparkle accent; rival bites add a larger pool-backed bubble/spark burst and the existing kill-cam plus a reusable pooled-style ring mesh. Evolution uses a bubble spiral, sparkles, reusable ring shockwave and cosmetic-only nearby-rival displacement in rendering; gameplay positions/AI are unchanged.
- Boost now adds a low-rate water streak to its existing bubble trail. The existing synth ambience, chomp/evolution/boss cues, sound toggles, renderer instancing, caustics, fog, kelp motion and adaptive quality are retained; the new surface rays are CSS-only, reduced under low-quality/reduced-motion settings.

## Validation
- Five pure-rule tests: `node --test tests/game_logic.test.mjs`.
- Rule source is embedded in the single-page import map by `python3 tools/embed_logic.py`; no new runtime third-party requests are introduced.
- Headless mobile checks exercised first-run bite, deep-dive claim, generated share artwork/result layout, title/menu, and the 720×1280 shell. Real device/first-time-player playtests remain important for validating timing and the actual OS share sheet.
