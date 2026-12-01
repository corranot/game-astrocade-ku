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

- 10 pictures in two chapters so far: Puppy Park (a leash, a frisbee, a hose, a pillow, a tunnel and a flag) and
  Broken Toys (a wind-up key, a teddy's ear, a robot's arm, a music box crank, a train track and its smoke).
- A wall of your own pictures at the end of each chapter; tap a picture to see it big.
- Every star is a paint drop for the jar; a full jar opens a surprise box with a sticker for the sticker book.
- A seven-day gift strip and two little tasks that pay paint drops.
- A short word on every button. Words in English, Arabic, Spanish, French, Vietnamese, Hindi, Bengali and
  Indonesian, chosen from the device language, with a globe button to change it.

## Code structure

- `index.html`: one canvas; loads `game.js`.
- `game.js`: input, judging the drawn line, the before/after reveal, the funny misses, stars, sharing, the picture
  wall, paint jar, surprise box, sticker book, daily gift, languages, sound, save and load through `lib`.
  `window.run(mode)` is the entry point (`play` and `edit`).
- `levels.js`: the pictures; each has its hidden part path, a background drawn once and a live layer that animates
  the scene with the player's line.
- `art.js`: the sticker-style drawing kit, the stickers and path maths.
- `progress.js`: save helpers (this game's own save) and sticker-set selection.
- `retain.js`: pure rules of the little tasks and the seven-day gift.
- `game_config.json`: tunable numbers and all on-screen text in the eight languages.
