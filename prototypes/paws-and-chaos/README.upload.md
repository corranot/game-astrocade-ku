# Paws & Chaos: Sunbeam Kingdom

Genre: 3D cozy sandbox / pet adventure. Ages 5–11. Play a fluffy kitten in a giant sunny house and garden.

Knock toys off tables, chase the red laser dot, push yarn balls into the basket, bounce on the sleeping dog's belly
and climb the bookshelf tower for golden fish. Fish buy new fur and silly hats at the magic mirror, and 15 fish open
the pet door to the sunlit garden with butterflies, a fountain with lily pads, giant daisies and a treehouse.
There is no game over: falls end in a soft bounce. Brand-new players get a one-time guided pounce at the tabletop toy stack, then a nearby red dot and reachable 3-fish pickup; returning saves retain the familiar start.

## How to play
- Move: joystick (bottom left) or WASD / arrow keys. The camera follows; drag anywhere to turn it.
- Jump: big paw button or Space.
- Meow / pounce: cat button, E, or tap a toy, the red dot, a butterfly or a fish to leap at it.
- Stand on the glowing purple circle in front of the mirror to dress up.
- New outfits and the garden opening offer an optional, non-modal share card with a posed sunbeam picture and current fish count.

Rewards: mischief stars fill the star bar (a full bar gives fish), the red dot gives 3 fish, a yarn goal 2, golden
fish on the top perch 3. Six fur skins (ginger, tuxedo, calico, siamese, pastel pink, cosmic galaxy) and five
accessories (wizard hat, pirate hat, crown, propeller cap, butterfly wings). Progress is saved. 8 languages (English,
Arabic, Spanish, French, Vietnamese, Hindi, Bengali, Indonesian) follow the device; change it with the globe button.

Little goals: two small tasks are always on show (get stars, catch the dot, find fish, bounce, score yarn, reach the
top shelf); a finished one pays fish by itself and the next one slides in. A gift box fills while the kitten plays
(not while idle) and drops in beside the kitten with a burst of fish. The first play of each day brings a daily gift
on a seven-day strip; a missed day loses nothing. Every button, counter and task has a short word in every language.

## Code
- `index.html` — page, HUD styles, Three.js r187 from the CDN.
- `game.js` — everything else: sound made in code, particles and environmental motion, the house and garden, toy
  physics, kitten rig and controls, camera, activities, share portrait, HUD, wardrobe, gifts and tasks, save and
  quality steps.
- `retain.js` — pure rules of the gift box, the little tasks and the daily gift.
- `tutorial_logic.mjs` — pure legacy-save / onboarding compatibility rule.
- `tests/tutorial_logic.test.mjs` — unit checks for legacy, fresh and resumed tutorial saves.
- `game_config.json` — tuning values (the gifts and tasks under `retain`), skins, hats and all player text in 8
  languages; leaderboard of fish found.
