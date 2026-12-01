<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Fix & Rescue

A drawing puzzle game for kids: every picture is broken, faded or a friend is in trouble. Draw the missing part with
your finger, and the picture comes back to life using the very line you drew. Genre: drawing, finish-the-picture
puzzle, fix and rescue, creative, casual, relaxing. Ages: young children and up, no reading needed to start.

## How to play

1. A faded picture appears with a sad friend and a dashed outline where a part is missing.
2. Put your finger on the pink dot and trace the missing part.
3. Your line becomes the part: Patch the puppy walks on the leash you drew, catches your frisbee, drinks from your
   hose; the toy train runs on your track and puffs your smoke.
4. Colour rushes back from your line, the friend cheers, and you earn up to 3 stars.
5. A wrong line is never a fail: it turns into something funny (a wriggly worm, a line with googly eyes, a sneezing
   cloud, a wobbly jelly), then the hand shows the way again.
6. Tap **Share** (top right) to send the game to a friend.

## What is inside

- 60 pictures in 12 chapters, plus 14 pictures of the day: Puppy Park, Broken Toys, Cat Café, Rainy Day, Beach,
  Spring Garden, Farm, Snowy Hill, Ocean, Bakery, Forest Helpers and the Festival. Leashes, frisbees, train tracks,
  umbrellas, lifebuoys, fences, sleds, boats, oven doors, bridges, bunting and fireworks: every one is drawn by you.
- A wall of your own pictures at the end of each chapter; tap a picture to see it big.
- **My Town**: every friend you rescue moves into the town of Brightbrook. Friends stroll on the street, play on the
  lawn and wave from balloons; each finished chapter raises a new building. Tap a friend to hear its name.
- **Picture of the day**: from chapter 2, one extra picture each day with a rare friend in trouble (14 rare friends:
  golden puppy, rainbow kitten, sheep in the clouds and more). Fix it and the rare friend joins your town.
- Every star is a paint drop for the jar; a full jar opens a surprise box with a sticker for the sticker book.
- A seven-day gift strip and two little tasks that pay paint drops.
- A short word on every button. Words in English, Arabic, Spanish, French, Vietnamese, Hindi, Bengali and
  Indonesian, chosen from the device language, with a globe button to change it.

## Code structure

- `index.html`: one canvas; loads `game.js`.
- `game.js`: input, judging the drawn line, the before/after reveal, the funny misses, stars, sharing, the picture
  wall, paint jar, surprise box, sticker book, daily gift, languages, sound, save and load through `lib`.
  `window.run(mode)` is the entry point (`play` and `edit`).
- `town.js`: My Town (street layout, friends, buildings, day and night) and the pick of the picture of the day.
- `levels.js`: the 60 pictures and the 14 pictures of the day; each has its hidden part path, a background drawn once and a live layer that animates
  the scene with the player's line.
- `art.js`: the sticker-style drawing kit, the stickers and path maths.
- `progress.js`: save helpers (this game's own save) and sticker-set selection.
- `retain.js`: pure rules of the little tasks and the seven-day gift.
- `game_config.json`: tunable numbers and all on-screen text in the eight languages.
