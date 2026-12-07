# Frosty Heist

3D casual heist arcade game (three.js r149, loaded as a global from jsDelivr in index.html).
Steal glowing eggs from rival snow-fort nests, carry them home to your blue nest for points and
coins, dodge snowman/penguin guards' vision cones, freeze them with snowballs, and buy upgrades on
the golden shop pad. A golden-aurora egg (100 pts) sits on the central frozen fountain and
respawns 20 s after it leaves. Each match opens with a 2 s camera pan from the Crystal Aurora
Fountain into the home base (tap/any key skips; the timer waits). Highest points when the timer ends wins (default 5 min); score goes to the leaderboard.

Stealth & excitement:
- Guards project translucent red vision cones; on spotting an intruder they freeze for 0.45 s with a
  red "!" badge and a whistle, then chase (states: patrol → alert → chase → return; frozen by snowballs).
- Counter-steal: a dash into a rival, or any snowball hit, knocks a carried egg loose onto the snow
  (pop arc + bounce). Anyone can grab it (thrower/victim regrab delay 0.8 s); unclaimed loose eggs
  return to their nest after 10 s (blinking at the end). Bots and the guide trail chase loose eggs.
- Blizzard Aurora Event every 90 s of round time (`AURORA` in logic.js): a live seconds countdown in the warning pill, a
  rainbow banner, a Mythic Rainbow Egg (250 pts) at the fountain, and a 15 s ×1.35 speed frenzy for all
  racers with heavier aurora-tinted snowfall and a glowing screen edge.

Loading screen: responsive animated Frosty Heist title card with an original SVG snowy-island/aurora-egg/penguin illustration, drifting snow, animated aurora glow, staged English progress messages, and a progress bar. It covers the first scene build and fades away once the game has rendered.

Visual polish: soft radial contact shadows sit directly under racers/guards, eggs, trees, candy
canes and rocks. Player/rival characters, eggs and candy canes use glossy clearcoat plastic with a
cool cyan rim light; the player's home nest gets a warm amber glow against the icy-blue arena. While
carrying an egg, a small back rack shows a spring-driven stack that reacts to turns, running and the
dash hop; the scored egg is the larger top egg.

Tactile feel: dash is a short hop with a springy squash on landing; grabbing eggs, stepping onto
the shop pad, and hatching the first chick from an Incubator purchase each kick the racer through a
snappy squash-and-stretch. Banking creates a 3D spinning coin fountain that flies into the player;
short delivery chains add capped combo points/coins and ascending synthesized chime notes. Snowball
freezes trigger a 50 ms gameplay hit-stop, a small camera shake and a burst of spinning translucent
ice shards. Camera shake and haptics have creator-facing accessibility toggles. The Incubator's first purchase hatches a tiny penguin companion that follows the player.

Performance pass: the animated loading card displays during scene initialization; the Google font is non-blocking. The renderer caps DPR at 1.5, uses one shadow-casting key light with a 1024² tight-following shadow map, and uses blob shadows on small actors/props. Play mode batches the bridge pieces, fort walls, ice floes, icicles, fountain drips, trees/candy canes/rocks, and cloud puffs with InstancedMesh; rigid guard meshes are merged by material. Box geometry/material and contact-shadow maps are shared. A fixed 60 Hz simulation uses at most two catch-up ticks per rendered frame; distant bots/guards and far-off character/particle animations are throttled or culled. Coin, snowball, ice-shard, spark, collectible, audio-chime and floating-text pools are prewarmed. HUD rankings update at 3.3 Hz. Rendering is still subject to device GPU/browser capabilities, so a fixed 60 rendered FPS cannot be guaranteed without testing on target hardware.

## Controls
- Touch: drag anywhere for a floating joystick; bottom-right buttons Dash 💨, Snowball ❄️ (auto-aims), Ice Shield 🛡️.
- Keyboard: WASD/arrows move, Space/Shift dash, J/F/E snowball, Q/K shield, Esc closes the shop.

## Files
- `game.js` — `run(mode)`: renderer, camera, settings panel, main loop; play vs edit wiring. Settings include reduced camera shake and haptics.
- `src/logic.js` — pure rules: arena layout, egg values, upgrade costs/purchases, speed, combo rewards, spring dynamics, vision cones,
  river/bridge collision, bot waypoint planning, rankings, default decor layout, and spring/combo formulas.
- `src/world.js` — island scene: sky, lights/shadows, river, bridges, bases (igloo, fort walls, nest), shop pad, fountain, clouds, snowfall.
- `src/models.js` — blocky toy models with soft radial contact shadows on every racer/guard, egg, tree, candy cane and rock; clearcoat toy-plastic player/egg/candy materials; back cargo rack with spring-driven egg stack; alert badges and vision cones.
- `src/play.js` — gameplay runtime: racers (player + 3 bots AI), guards (patrol/chase/return/frozen), eggs, snowballs, shop, HUD, results.
- `src/ui.js` — DOM overlay (title, HUD, leaderboard panel, shop, help, results) and its CSS.
- `src/guide.js` — FTUE guidance: flowing ground chevron trail (cyan → nearest unguarded egg nest; orange → home nest when carrying, routed over bridges via `guidePath`), pulsing icon beacons + ground rings over the home nest and the upgrade pad (fade when the player stands near).
- `src/ftue.js` — first-time tutorial: a soft spotlight with an icon-first hint over the current goal (grab an egg → bring it home → throw a snowball → visit the shop pad). Each step finishes only on the real action; an off-screen goal is marked at the screen edge with an arrow pointing from the hero toward it. Skip button; finished state is saved as `ftueDone`, and players with a saved best score skip it.
- Results screen: SHARE button sends a short title + text about the round.
- `src/audio.js` — Web Audio loader/player for the asset-map sounds.
- `src/edit.js` — edit mode: top-down view, drag decor (trees/canes/rocks) → `gameConfig.decor`.
- `tests/logic.test.mjs` — unit tests (`node tests/logic.test.mjs`).

## Config (`game_config.json`)
`roundSeconds` (default 300), `botSkill` (easy/normal/hard), `guardSpeed`, `eggsPerNest`, `startingCoins`,
`startingSnowballs`, `reduceCameraShake`, `hapticsEnabled`, optional `decor` array (written by edit mode). Leaderboard declared (descending).
