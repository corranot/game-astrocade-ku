# Blueprint Builder

A 3D house-assembly game for portrait mobile. You drag house pieces from the yard onto their glowing blueprint slots, and the bottom parts have to go in first. Placing pieces quickly builds combos, and a precise drop counts as a "perfect" snap. Events (gold, rush, night, rainbow) change things up. Every 5th house gives an egg that hatches into a collectible buddy. Coins buy upgrades in the Workshop, and a leaderboard shows the rival just above you.

## Code layout
- `index.html` — markup + CSS, and the sim worker source (`<script type="text/plain" id="simsrc">`, booted from a Blob: level generation, music/SFX/texture pre-render). It loads `game.js` as a module.
- `game.js` — module entry: imports `src/bbx.js`, then `src/main.js`.
- `src/bbx.js` — publishes the pure logic modules as `window.BBX`.
- `src/main.js` — the game shell (moved out of index.html): the Three.js scene, HUD, input, audio, i18n (7 languages), save, leaderboard rival, and `window.run`. QA hooks are on `window.__BB` (e.g. `dbgLevel(i)`, `dbgComplete()`).
- `src/decor.js` — pure logic: Town decor catalogue, purchase rules and non-overlapping layout (`DECOR`, `canBuyDecor`, `decorLayout`).
- `docs/META_PROMPT.md` — the staged upgrade plan and the visual-QA gate.
- `src/orders.js` — pure logic: Client Orders (`orderFor`, `orderProgress`, `orderDone`).
- `src/mega.js` — pure logic: Mega Build rules (`isMega`, `megaGoldSlots`).
- `src/tuning.js` — pure logic: creator tuning sanitize (`readTuning`), buddy coin perks (`petBonus`), egg rarity with luck (`rollRarity`), and the sound-cue → vibration map (`hapticFor`).
- `src/town.js` — pure logic: "My Town" lot layout (`townLots`, max 30, two to three arcs behind the plot) and ambience timing (`ambienceGap`).
- `tests/*.test.mjs` — run with `for f in tests/*.mjs; do node $f; done`.

## Feel & meta
- **Vibration**: `play(name)` also calls `hap(name)`, so pickups, hovers, snaps (stronger with combo, a double pulse for perfect), wrong-order locks, misses, stars, egg cracks/hatches, purchases and UI taps all vibrate through `lib.haptics`. It's off in edit mode.
- **Buddy perks**: every owned pet permanently adds coin rewards (common +2%, rare +4%, epic +8%, legendary +15%, capped at +100%). The current bonus is shown next to "Buddies" in the Workshop.

- **My Town**: every finished house (`save.houses`) appears as a mini cottage around the plot. It's an instanced body+roof (`buildTown`/`syncTown`), the newest one pops in with sparkles (`updTown`), and trees on the lots are hidden. The title shows a 🏘️ count.
- **Ambience**: `ambTick` plays sparse synthesized birdsong by day and crickets on night levels through the SFX bus (respects the SFX toggle).
- **Mega Build**: levels 10, 20, 30… get 3 golden pieces, 25% more star time, ×2 coins, a guaranteed egg, a special banner/HUD badge, and extra confetti and fireworks.
- **Workshop tabs**: Upgrades | Town. Town decor (flowers, lamps, fountain, windmill) is a one-time purchase stored in `save.decor`, built in 3D by `buildDecorPiece`/`syncTownDecor`, and animated (windmill blades, fountain jet, lamps glow at night).
- **Player comfort** (Settings): Vibration (`save.vib`) and Calm motion (`save.calm`: shake/FOV/flash reduced).
- **Client Orders**: from level 3 on, each house has an optional client request (N Perfect snaps, Combo xN, or finishing within 80% of the target time). It shows as a HUD chip under the timer that turns green when done, and pays bonus coins shown on the complete card. QA hooks: `__BB.dbgSnap(perfect)`, `__BB.dbgLevel(i)`.
- **Daily gift** (pre-existing): coins on the first open of each day.

## Creator settings (`game_config.json`)
- `settings.volume`, `settings.muted`
- `tuning.coinMul` (0.25–5), `tuning.parMul` star-time multiplier (0.5–3), `tuning.magnetMul` snap radius (0.5–2), `tuning.eggLuck` rare-pet luck (0.5–4), `tuning.shake` camera shake (0–2), `tuning.haptics` (bool)
- `persistent_storage_config.leaderboard` (descending)

## New return/share features
- **House Done Share**: `makeHouseShareCard()` captures the Three.js render (finished build + current Town) and draws a local 720×1080 postcard with house name/number and stars. The large Share button calls `lib.share({ image: canvas, title, text })` directly; the local vector illustration is a fallback if WebGL readback fails. No game-made share interstitial, no image upload by game code.
- **Daily Dream House**: `src/daily.js` maps UTC day to Candy Cottage / Snow Cabin / Treehouse / Lighthouse. Its title ribbon is optional. A daily run uses a familiar blueprint with a themed palette, awards 100–150 tuned bonus coins plus one permanent Town badge, and does not alter the normal level, houses, stars, best, streak, leaderboard or eggs. Replaying after a claim grants no second reward. Added safe save fields `autoStarted`, `dailyDoneDay`, `dailyBadges`; all old fields remain untouched.
- **First launch**: a genuinely untouched save skips the title once and starts level 1, with the first tray piece ready in about 0.56s and the tutorial hand hint. Existing progress keeps the regular title/menu.
- **Liveliness**: pooled ground shockwave rings and short drag spark trails; slightly stronger perfect bursts with combo; a small finish boing; local fog, subtly swaying tree canopies, instanced day birds and optional flower butterflies. Existing window light-up, chimney smoke, fireworks, clouds, fireflies, bloom, music and ambience remain.
- **Audio**: snap SFX pitch rises with combo; a short SFX-toggle-aware shutter sound plays on Share.
