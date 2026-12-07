<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Draw It Alive: Draw the Missing Part

A drawing puzzle game for kids: each picture has one part missing, you draw it with your finger, and the
picture comes alive using the very line you drew. Genre: drawing, finish-the-picture puzzle, creative,
casual, relaxing. Ages: young children and up, no reading needed to start.

## How to play

1. A picture appears with a dashed outline where a part is missing (a bridge, a shell, water, a rainbow).
2. Put your finger on the pink dot and trace the missing part.
3. Your line becomes the part: the chick walks across your bridge, the snail wears your shell, the flower
   drinks your water, the rainbow you drew lights up the sky.
4. Earn up to 3 stars. A wrong line just fades and the hand shows the way again; nobody ever loses.
5. Tap the **Share** button (top right) to send the game to a friend; it nods each time a picture comes alive, and on a chapter's last picture a "Show a friend!" bubble points at it.

## What is inside

- 55 drawing puzzles in eleven chapters: the original four chapters and their 20 puzzles remain in order, followed
  by Snowy Day (a scarf for a snowman, a sled hill for a penguin, a chimney, lights between trees, and ice for a skating duck)
  and Under the Sea (sea grass for two little fish, a bubble that carries a crab, a path for a sea turtle and her babies,
  a lantern fish whose light brightens the dark sea, and a sleepy whale that wakes with a smile and a fountain),
  then Starry Night (a tent for a sleepy bunny, a campfire flame, a moon that wakes an owl, a hammock and a shooting
  star for a bear, and a constellation dog that wags the tail you draw), then Sunny Farm (a mud puddle for a pig,
  a carrot for a bunny, windmill sails, a nest and an egg that hatches, and a rope swing for the pig), then Rescue Friends (a ladder for a kitten stuck in a tree, a bowl
  of milk for a hungry kitten, a lily-pad path that brings a lost duckling home, a tub and a soap bubble that wash a muddy
  puppy, and a roof and a door for a cozy home where all the friends move in), then Fix It Up (a faded old town where each
  part you draw brings the colour back: a patch for a torn teddy, water for a dry fountain, a window for an old house, a
  lamp post and its lamp at dusk, and a clock and its pendulum for the town clock tower), then Dino Land (an egg that hatches a baby dino, a long neck that reaches the leaves, back spikes, a tail that swats a ball, and a volcano that puffs rainbow sparks while every dino dances).
- Later levels have two parts to draw (a balloon and its string, a bike's two wheels, a boat's mast and sail).
- A wall of your own pictures at the end of each chapter; tap a picture to see it big and play it again.
  Tap the padlock to open the next chapter.
- Every star is a paint drop for the jar. A full jar opens a surprise box with a sticker.
- 36 stickers in six sets of six (friends, treats, sea animals, sky, Winter friends, Deep sea) in the sticker book.
- A seven-day gift strip: the first win of each day played pays that day's paint drops, growing to day 7; a missed day loses nothing.
- Two little tasks on the bottom row (finish pictures, collect stars, draw a perfect one); each pays paint drops by itself and a new one follows.
- A leaderboard of stars: every picture's best stars add up (at most 150), sent after each win.
- A short word on every button, and a "Next" ring on the picture wall that fills while the pictures play.
- Round two mirrors every scene, including Snowy Day. Existing saves keep their pictures, stars, stickers and settings; legacy round progress is mapped to the longer cycle, and a player who had finished Snowy Day continues straight into Under the Sea, one who had finished Under the Sea into Starry Night, one who had finished Starry Night into Sunny Farm, one who had finished Sunny Farm into Rescue Friends, and one who had finished Rescue Friends into Fix It Up.
- Short words in English, Arabic, Spanish, French, Vietnamese, Hindi, Bengali and Indonesian, chosen from the
  device language, with a globe button to change it.

## Code structure

- `index.html`: one canvas; loads `game.js`.
- `game.js`: the game: input, judging the drawn line against the hidden part, stars, sharing, the picture wall,
  paint jar, surprise box and sticker book, daily gift, languages, sound, save and load through `lib`.
  `window.run(mode)` is the entry point (`play` and `edit`).
- `levels.js`: the 50 pictures; each has its hidden part path, a background drawn once and a live layer that
  animates the scene with the player's line.
- `art.js`: the sticker-style drawing kit (flat shapes with white borders, faces with moods), the 36
  stickers and path maths.
- `progress.js`: pure save-level migration and sticker-set selection helpers.
- `retain.js`: pure rules of the little tasks and the seven-day gift.
- `game_config.json`: tunable numbers (how close a line must be, celebration times, paint drops per box) and
  all on-screen text in the eight languages.
