# Card Shop Simulator: Open Packs!

A cozy first-person card shop. Rip foil packs, sell cards to visitors at the window with a three-button haggle,
polish cards up six visual tiers (Matte, Frame Break, 3D Depth, Alive FX, Rainbow Foil, Mythic Gold), fill a
30-card album, show your best cards on three stands, win 35-second Mini Duels, and come back for the overnight
Prism Box and the 7-day VIP week. Weekly Collector Power leaderboard, shareable card posters, 8 languages.

## Code structure

- `index.html`: page, fonts, styles for the HUD (8-unit grid), lost-lift tap guard.
- `game.js`: entry (`window.run`), the game director: modes, counter loop, sheets, tutorial, saving.
- `ProgressionStore.js`: the whole economy as pure functions over one save object.
- `CardCatalog.js`: the 30 cards, elements, effects, series.
- `MiniClashEngine.js`: duel rules and rewards.
- `Scene25DManager.js`: renderer, camera, painted shop layers, particles, rings, rays, adaptive resolution.
- `Card25DEntity.js` + `CardHoloShader.js`: a card as a 5-layer mesh stack with holo shaders per tier.
- `PackRipSystem.js`, `PolishBenchSystem.js`, `AlbumView.js`, `ClashView.js`: the play screens.
- `CustomerCounter.js`: visitors at the window and their request bubble.
- `LayeredHud.js`, `CinematicBeats.js`, `AsmrAudioEngine.js`, `PhotoShareStudio.js`, `LocaleManager.js`, `AssetBank.js`.
