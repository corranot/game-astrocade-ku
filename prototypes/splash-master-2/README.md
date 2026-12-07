# Splash Master #2

A 3D (Three.js) pool game. You eat snacks to grow, climb towers, take on rides, and cannonball into the pool for huge splashes. It has 7 languages, a leaderboard, saved progress, a shop, missions, Rush, pets, stages and NPC divers.

All game code is inline in `index.html`, because the game was built before this workspace layout existed. `game.js` is only a stub.

## Slice 4 (look for `SLICE 4` in index.html)
- **Haptics**: everything goes through `lib.haptics` (`haptic()`). It fires on splashes (scaled by tier), snack eating, the cannon, trampoline bounces, purchases, level-ups and badges.
- **Day/night cycle**: `updateDN()` blends the sky, water and lights, and adds stars and lanterns around the pool. Night gives x1.25 coins.
- **Rainbow event**: a new random event that pays x2 coins and shows a rainbow arc in the sky.
- **Badges**: 14 achievements (`ACH`) with coin rewards, a toast when unlocked, and a BADGES panel (`#bAch`, `#sAch`).
- **Rebirth**: unlocks once you own the Mega Spire. It resets coins, upgrades and towers in exchange for +50% coins and +10% splash per rebirth, forever. Stored in `S.rb`.
- **Creator settings** (`gameConfig.tuning`, set via `lib.showGameParameters`): coin multiplier, day length, day/night on/off, rainbow event on/off, vibration on/off.
- All new text is translated into all 7 languages (block `Slice 4 strings`).

## Slice 5: upgrade meta-prompt (run in stages)
1. **First 30 s**: a new player reaches the first splash quickly, using the existing coach (crumb snacks, ghost hand, floor arrow).
2. **Progressive HUD**: on a fresh save only SHOP and JUMP are visible. MISSIONS shows up after 1 dive, BADGES after 2 and RUSH after 3, each with a pop animation, a ding and a haptic (`hudGate()`, `RULES.HUD_GATES`).
3. **Economy**: rebirth and day/night math live in the pure `RULES` block (`PURE:BEGIN..END`).
4. **Visual polish**: night now adds a screen-space vignette (`#nightV`), the badge counter is a corner chip, and the ghost hand hides behind non-shop panels.
5. **Rainbow on screen + badge toast**: during the rainbow event a screen-space arc (`#bowV`) is drawn so it is visible from the gameplay camera, and badge toasts slide in at the lower middle, clear of the splash result card.
6. **Quality**: `tests/rules.test.mjs` extracts the pure block from index.html. Run it with `node tests/rules.test.mjs`.

## Slice 6: peak-share, daily ride and night party
- The result card adds a one-tap **Share** action. The WebGL scene is copied to a private canvas immediately after peak rendering and decorated with the splash distance / NEW BEST label; `lib.share()` opens the platform share sheet. A drawn splash fallback covers capture failures. The share tap plays a synthesized camera click; replay remains separate.
- **Ride of the Day** is chosen deterministically from owned rides by UTC day. Newcomers start with the always-free trampoline; after three dives the daily pool can include their owned cannon and towers. First three matching splashes double coins. `dailyRideDay`, `dailyRideId`, and `dailyRideUsed` are additive save fields with safe migration defaults; the rest of `S` and the leaderboard are unchanged.
- Night-only party: four instanced floating lanterns, three bounded colored underwater point lights, three simple dancing poolside characters, and one instanced pool-toy set that reacts to splash impulses. A soft synthesized music bed goes through the existing music bus/settings. Five instanced birds drift by day; subtle scene fog softens the horizon.
- Ride feel: synthesized BOOM/shutter sounds; reusable cannon blast torus, trampoline shockwave/compression, two-lane air trail. Existing pooled splash crown/column/ripples/droplets remain and now push the pool floats.
- The first run places a regular snack at the player's feet so they grow immediately while the original coaching hand and arrow remain. The daily chip waits until that first snack is eaten; it hides while airborne.
- No new network dependency. The existing adaptive governor still owns quality/shadow reduction. Checks: `node tests/rules.test.mjs`; compose smoke boot reports no runtime errors. Real-phone haptics and the native share sheet still need device-side confirmation.

## FPS/pacing pass
- Sessions start at full 720×1280; the governor steps down (600×1067, then 480×853) only after sustained slow frames, so walking never shows resolution flicker. Shadows refresh every 2nd frame (every 3rd only on the two lowest tiers) so the character's shadow stays glued to its feet. Low tiers lower the caps of the existing pooled drops, mist, sparks and confetti; gameplay values do not change.
- Moved the per-frame particle updater out of `updateFX` so the loop no longer creates a closure every frame. Cached the Daily Ride HUD update to 2.5 Hz, avoid hidden lantern updates during daytime, removed the three new per-pixel point lights (the pool party uses unlit emissive light pools instead), and removed short-lived arrays from the air-trail/toy update paths.
- `RULES.quality()` defines the tested five-tier budget. Verify with `node tests/rules.test.mjs`.
- Local SwiftShader frame pacing is not representative of a phone GPU. A harness run on this machine stayed in the 200–280 ms range even at the lowest tier; this points to the software-rendering limit of this test environment, not a verified 60 FPS phone result. Test the FPS meter on a physical mid-range phone before claiming 60 FPS.
- GPU/compositor pass: the full-screen night vignette and rainbow overlays are `display:none` while invisible and no longer use `mix-blend-mode`; transparent lamp halos and underwater glow discs are skipped (`visible=false`) by day; the Ride of the Day glow animates only the opacity of a pseudo-layer instead of repainting `box-shadow` every frame.
- Fast start (`FAST`/`fastTick`, `RULES.fastTier`): from the title screen on, the first ~9 s are measured in 0.5 s windows; two slow windows drop 1–2 quality tiers at once (a drop that gains <8 % is treated as a refresh cap and undone). Then the regular governor takes over and can step back up. The settled tier is remembered in the save (`S.gfx`, default -1) so the next launch starts at the right quality. Day/night props (`buildDN`) are now built in the loader so their shaders are part of the prewarm compile (no first-frame hitch).
- Shadow ghosting fix: the sun's shadow camera follows the hero every frame, but the shadow map was only redrawn every 2nd/3rd frame, so a walking character's shadow lagged and strobed (a doubled "ghost" image). While the hero moves, flies or rides, the map is now redrawn every frame; standing still keeps the cheaper tier cadence.
