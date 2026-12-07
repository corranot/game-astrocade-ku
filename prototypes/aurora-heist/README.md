# Aurora Heist: Egg Snatcher

A cute-chaotic egg-collecting arcade and light tycoon game: snatch, stack, and escape across a floating winter toy-box island (Three.js r149, loaded from CDN in `index.html`).

## Loop
- Run (floating joystick / WASD) to nests, touch eggs to stack them on your back (wobbly spring tower). 6 rarity tiers: Common → Mythic Aurora.
- Heavier stacks slow you and raise the alert radius of patrolling Penguin / Snowman guards; getting caught spills the stack.
- Bank at your gold ring: coin fountain, Do-Re-Mi streak chimes, combo bonus. Banked eggs sit on home pedestals and pay passive income — rivals may raid them.
- Base pads (stand on them, coins flow in): ⚡ Speed & slide, 🥚 Capacity (2→5), 🎯 Snowball turrets, 🐣 Incubator (Rare+ eggs hatch pets = coin multipliers), 🏰 Rebirth (resets coins/upgrades, x1.5 forever, igloo → Ice Castle).
- ❄️ Snowball (auto-aim) freezes guards/rivals 2.5 s (rivals drop their eggs); 💨 Dash; 🛡️ shield pickup.
- Live mini-leaderboard vs 3 AI rivals with coins needed for next rank; lifetime coins go to the global leaderboard.

## First-time guidance
- 2 s intro pan after ▶: title orbit → Crystal Aurora Fountain → follow-cam on the home base (input locked, HUD fades in after).
- First-play-only starter setup places the existing Common/Uncommon nests 3.5 world units either side of the home spawn, with no guard close by; creator config and all existing saves stay unchanged. The first-play chevron guides to both safe eggs before the home ring, then back to the ring.
- Floating icon sprites + pulsing ground rings: home nest (egg + ⬇ badge, bouncing orange 3D arrow, stronger while carrying) and every pad (icon + ▲ badge, brighter/faster when affordable). Pad labels reveal upgrade names only when nearby to avoid clutter.
- Contextual banners teach the quick first haul: grab an egg → take one more → follow the orange trail → bank → try an upgrade. The two-egg first bank leaves the existing Speed upgrade affordable; no egg values or prices were changed.

## Accessibility and onboarding
- Snowfall and camera-shake choices are player preferences saved with game state; Play mode never writes them back into `gameConfig`.
- `Snowfall` and `Reduce Camera Shake` are also creator-editable settings. Snow can be toggled at runtime without continuing its per-frame simulation while hidden.
- The explicit upgrade brief and acceptance criteria live in `DESIGN_PROMPT.md`.

## Stealth & mid-game events
- Guards have red vision cones on the snow (range grows with your stack's flashiness). Entering one → guard freezes, "!" sprite + whistle (0.6 s wind-up) → chase; they give up after losing you for 1.4 s. Empty-handed busts just knock you back.
- Counter-steal: dash into a rival or hit them with a snowball → their eggs spill toward you (player pickup delay 0.2 s vs rivals 0.9 s).
- Blizzard Aurora Event every 90 s of play: top banner, guaranteed Mythic egg at the fountain, 15 s speed frenzy (player x1.4, rivals x1.3, guards x1.15), heavier snow, brighter aurora, HUD countdown chip. Logic in `src/logic/stealth.js` (tests/stealth.test.mjs).

## Toy-box visual polish
- Carried eggs get rarity-tinted instance glows; stack springs, lean, and yaw wobble increase up the tower. The top egg sheds pooled sparkles; Mythic Aurora stacks shed a cycling rainbow trail.
- Banked eggs hop from the stack to their home slots in a short staggered arc; rising bank chimes and the coin fountain remain, with a gold ring shockwave and pooled confetti on streaks. Caught eggs spill with a staggered bounce and a short comic tumble cue.
- Ice highlights twinkle in a throttled instanced batch; tree canopies and candy-cane props sway subtly. Existing aurora ribbons, waddle animation, warm high-quality igloo light, low-profile soft shadows and readable red guard cones remain.
- Procedural radial contact shadows under player/rivals, penguin/snowman guards, every egg, bouncing pets and all trees; egg shadows stay grounded and soften while eggs arc through the air.
- Shiny toy plastic uses lower roughness and a brighter cool-white rim shader. The player's igloo now has an orange hearth pool, lantern crystals and a warm point light against the cool snowfield.
- Dashes are little hop-dashes; carried eggs have spring-damped horizontal/vertical lag and inertial tilt, so quick turns and hops make the stack sway and bounce.

## Runtime performance
- Shared instanced batches cover repeated island props, ice patches, base decoration, pad art, and character limbs; static character meshes are merged with their indexed triangles preserved.
- Particles, shards, coins, snowballs, eggs, footprints, and floating text use pre-warmed pools or instance batches; rival/guard AI ticks at 30 Hz and non-critical HUD refreshes are throttled.
- Renderer pixel ratio is capped at 1.5, with one tighter-frustum directional shadow light and inexpensive contact shadows for small moving objects.
- Mobile quality profile (`src/logic/quality.js`, picked in `src/engine.js`): phones/tablets/weak CPUs get 1x pixel ratio, no MSAA, no shadow map, no point lights, MeshStandard instead of clearcoat MeshPhysical plastic (rim shader kept), and 450 snowflakes instead of 1400. Desktop keeps the full look.
- Adaptive resolution: a smoothed frame time drops render scale in 10% steps when frames exceed ~24 ms (floor 70% on mobile, 75% desktop) and recovers when there is headroom.
- Pooled instanced meshes (eggs, coins, snowballs) only draw up to their highest live slot, so idle pool slots cost no vertex work (~86k → ~37k triangles in a typical scene).
- Headless SwiftShader snapshots vary around 140–155 draw calls in representative views; this is not a frame-rate benchmark. No physical mid-range phone has been profiled, so stable 60 FPS remains unverified.

## Share cards
- Banking 4+ eggs or confirming a rebirth offers a non-modal, short-lived Share button. One tap passes a locally drawn 720×1080 tower card (character, actual rarity colors, aurora, and egg count) to the built-in `lib.share`; it adds no external asset request and never pauses play.
- New first-run/share/preferences copy supports English, Indonesian, and Arabic from the supplied locale/browser language; the game’s existing title and remaining copy are retained.

## Tactile game feel
- Player body spring-squashes on pickup and pad entry; hop-dashes squash on takeoff and pop on landing. Newly hatched pets squash and bounce while the player gets a little hatch-hop.
- Banking sends a spinning gold-coin fountain on a high arc that curves into the player, plus a rising Do-Re-Mi chime run that grows with egg combos and successive banks.
- Snowball freezes trigger a true 50 ms held impact pose, subtle camera shake, crisp ice-crack sound and a burst of tumbling octahedral ice shards.
- Character, pet and egg springs integrate with stable substeps so the tactile pops survive dropped frames.

## Loading screen
A CSS-only animated winter-diorama boot screen is visible from the first HTML paint (before Three.js and game modules finish loading). It features Aurora Heist logo lettering, a floating snow island with fountain crystal, igloo, trees and bobbing rarity eggs, aurora ribbons, snowfall sparkles and an animated progress sweep. `game.js` keeps it up while the renderer / saved state initialize, then fades into the title screen (or editor); it can be shown again on a play/edit reload.

## Code
- `game.js` — `run(mode)`, config defaults, settings panel, loads saved state.
- `src/engine.js` — renderer, camera, 720×1280 fit, projection.
- `src/world.js` — island, fountain, creek/bridges, ice patches, snow zones, bases, trees, clouds, snowfall.
- `src/models.js` — low-poly toy meshes with rim-lit matte plastic material.
- `src/play.js` — play mode: entities, AI (rivals, guards, turrets), pads, pets, FX, HUD wiring, save.
- `src/edit.js` — edit mode: drag nests / guards / ice patches, tap a nest to cycle its rarity.
- `src/hud.js`, `src/input.js`, `src/audio.js` — DOM HUD, joystick/keys, WebAudio SFX + music.
- `src/logic/*` — pure economy, standings, steering, guide/first-play seeding, locale strings, stealth/event, quality selection, and player-preference math; tested by `tests/*.test.mjs`.

## Config
`game_config.json`: `settings` (speeds, egg value, rival count, music, snowfall, reduced camera shake) and `world` layout (nests with tier, guards, ice patches, snow zones). Fresh-start egg seeding uses a transient config copy; existing saved state and the global leaderboard declaration remain unchanged.
