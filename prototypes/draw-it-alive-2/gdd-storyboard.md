# Draw It Alive 2: Fix & Rescue, GDD and storyboard

Status: **approved for build** (Larisha approved the plan on 1 Dec 2026, 09:30 UTC, and asked for this full GDD and
storyboard). Source plan: `prototypes/draw-it-alive-2/plan.md`. Part 1 code, the base of the remix:
`prototypes/draw-it-alive/`. Written by the full team: creative director, game designer, level designer, retention and
live-ops, art director, animation, technical art, audio director, UX, localisation, QA lead, distribution and data.

How to read it: §1-4 say what the game is, §5 lists every picture, §6 is the storyboard frame by frame, §7-12 are the
craft bibles (art, animation, VFX, audio, UI), §13-16 the systems around play, §17-21 how we build, test and ship it.
Every number a designer may tune lives in `game_config.json`; numbers marked GUESS are tuned by the bot playtest.

---

## 1. Vision

### 1.1 One line

Every picture is broken, faded or someone is in trouble. Draw the missing part with one finger: your own wobbly line
becomes the fix, colour and joy rush back, and the friend you helped moves into your town.

### 1.2 The feeling we sell

"I fixed it, with *my* line." The player's drawing is never replaced by a clean asset: it is smoothed, given the sticker
border and then used as it is. A crooked ladder is climbed crookedly; a lumpy cushion squashes lumpily. Pride comes from
seeing your own mark do the work, and from a town that fills with everyone you helped.

### 1.3 Pillars (every feature must serve one; if it serves none, it is cut)

| Pillar | Means | Never |
|---|---|---|
| **Your line, alive** | The drawn line is the part, animated as drawn | Swapping the line for a perfect asset |
| **Sad to happy in one gesture** | Before is grey, dusty and sad; after is colour, music and joy | A neutral "level complete" |
| **Nothing fails, everything is funny** | A wrong line makes a funny little moment, then help | Red X, lives, timers, game over |
| **A world that remembers you** | Every win adds something to My Town; residents greet you | A level list with nothing left behind |
| **One finger, zero reading** | Command in 2-4 words, icons with words, first frame playable | Menus, paragraphs, a settings screen first |

### 1.4 Hook against part 1 and the genre

| | Part 1 | Clone "Complete the Drawing" | **Part 2** |
|---|---|---|---|
| Picture | something is missing | something is missing | something is **broken, faded or in trouble** |
| Payoff | the scene comes alive | the picture is complete | **cinematic before/after**: colour spreads from your line, slow zoom, music swell |
| Wrong line | fades, the hand shows the way | try again | **a funny outcome**, then the hand |
| Collection | sticker book | none seen | **My Town** + sticker book + rare residents |
| Return | daily gift | none seen | daily gift + **picture of the day** + residents waiting |
| Size | 50 pictures (grew from 20) | 145 puzzles | **60 at launch**, a chapter every 3-4 days |

### 1.5 Audience and markets

Kids 5-12 and casual adults on phones, Astrocade web and the Android/iOS app. Device languages: en, id first; es, ar
(right to left), fr (the five with curated lists); vi, hi, bn carried from part 1. No reading needed to play.

### 1.6 Success measures (owner analytics + web and app reads, §16)

| Measure | Gate | Stretch | Part 1 (7 d to 1 Dec) |
|---|---|---|---|
| p50 session | 90 s | 120 s | 87 s |
| p75 session | 190 s | 260 s | 185 s |
| Sessions > 5 min | 15% | 20% | 12.8% |
| Shares per 1,000 plays | 15 | 25 | 9.7 |
| Plays a day by day 3 (GUESS) | 10K | 25K | peak 33K |
| Players' Choice floor (50K plays) | day 10 | day 5 | reached |
| First playable frame, mid phone, 4G | 2 s | 1 s | about 0.3 s first frame |

---

## 2. Core loop

### 2.1 Loops by time scale

| Scale | Loop | Reward |
|---|---|---|
| 2-5 s | Look at the sad picture, drag one line, lift | the line snaps in with a pop and a haptic |
| 12-20 s (a picture) | 1-2 parts, then the reveal | before/after cinematic, stars, paint drops, a new town item |
| 1-2 min (a chapter of 5) | five pictures in one place | the place restored on the Chapter Wall, a new town building, a sticker box often |
| 3-6 min (a session) | 2-4 chapters, a town visit, daily things | town grows visibly, stickers, rare resident |
| Daily | picture of the day, gift strip, tasks | a rare resident, extra drops, a reason to open tomorrow |

### 2.2 One picture, step by step

1. **Enter (0.4 s).** The picture slides in already "broken": faded film, sad faces, a small trouble cue (crack, storm
   cloud, tangled thread). The command banner pops: "Draw a leash!". A dashed ghost outline shows where the part goes.
2. **Draw.** One finger draws. A sparkle trail follows the fingertip; the crayon rasp plays and pitches with speed.
   Lifting and touching again near the end within 600 ms continues the same line (part 1 rule).
3. **Check on lift.** The line is compared with the hidden target (coverage and precision 0.7, tolerance 70 px on the
   720x1280 canvas; part 1 numbers).
4. **Hit:** the line snaps into place (squash-stretch, border flash, ring pulse), is smoothed twice and becomes the part.
   With two parts, the next command and ghost appear.
5. **Miss:** a **funny outcome** plays with the player's own line (§2.4), then the ghost hand shows the gesture. After 1
   miss on easy pictures, 3 later, the player's line slides into place by itself (counts as helped).
6. **Reveal (2.4-3.2 s, skippable).** The cinematic before/after (§6.4). The friend reacts, the place comes alive.
7. **Result strip (non-blocking).** Stars (3 first try, 2 retries, 1 helped), paint drops fly to the jar, "+1 to My
   Town" chip flies to the town button. Next starts by itself after `celebrateSeconds`; a tap skips.

### 2.3 Session flow

Picture -> picture -> ... -> picture 5 -> **Chapter Wall** (the five restored pictures play in turn, part 1 wall) ->
**Town arrival beat** (the chapter's building is raised, five friends move in) -> next chapter. The town, the sticker
book and the chapter map are one tap away and never in the way.

### 2.4 Funny outcomes (a wrong line is a gag, never a fail)

A miss is classified on lift and a generic gag plays with the player's line, so no picture needs custom miss art:

| Miss kind | Detected by | Gag (1.0-1.4 s) | Then |
|---|---|---|---|
| Too short | stroke length < 25% of target (`minStrokeShare`) | the friend tries to use it, it is too small, the friend shrugs; the line hops like a worm and wriggles away | ghost hand |
| Wrong place | coverage < 0.3 | the line grows googly eyes, waves at the player, and pops into confetti | ghost hand |
| Scribble | path length > 3x target and precision < 0.3 | the scribble puffs into a little grey cloud that sneezes ("Achoo!") and drifts off | ghost hand |
| Close but off | coverage 0.3-0.7 | the line wobbles like jelly, the friend giggles, the line melts into the ghost outline | ghost hand, the next try is 10% more lenient (GUESS) |

Rules: gags never repeat back to back (a bag of four per picture); every gag has one sound and a short word bubble
("Oops!", "Hehe!", "Achoo!", "So close!"); input is open again after 0.6 s even if the gag is still playing; the friend
never looks sad at the player, only surprised or amused. After the helped slide-in, the friend thanks the player the
same as a first-try win (no shame).

---

## 3. Controls

| Action | Touch | Mouse | Keyboard |
|---|---|---|---|
| Draw | drag one finger | drag | - |
| Continue a line | lift, touch again near its end within 600 ms | same | - |
| Skip the reveal / next picture | tap anywhere after the line is accepted | click | Enter, Space |
| Next / Share / My Town / Stickers / Map / Help / Skip / Sound / Back | tap the labelled button | click | Enter on focus; M mutes; Esc = Back |
| Scroll My Town | drag sideways, flick | drag, wheel | arrow keys |
| Tap a resident | tap | click | - |

Buttons act on release with little travel (`tapTravel 14`), so a swipe to the next game in the Astrocade feed or a
gripping thumb does nothing (part 1 rule, keeps the feed handover clean). Touch targets at least 96x96 canvas px.
Controls are 1:1: the line is exactly under the finger, also during camera beats (the beat zooms the scene layer only
after the finger lifts).

---

## 4. Characters and world

### 4.1 The town and its guide

The game takes place in **Brightbrook**, a little town where things keep breaking and friends keep needing help. The
guide is **Patch**, a cream puppy with a paint-blue ear and a sticking-plaster on one paw: Patch appears on picture 1,
cheers every reveal from the side of the town button, and greets the player in My Town. Patch never talks in text
beyond one-word bubbles ("Yay!", "Help!", "Look!").

### 4.2 Cast (reuse part 1's sticker kit; new ones built in the same kit)

| Group | Characters | New in part 2 |
|---|---|---|
| Pets | puppy (Patch), kitten, bunny, hamster | Patch's plaster paw, kitten tabby variant, hamster |
| Farm | chick, pig, sheep, cow, horse, duck | sheep, cow, horse |
| Sea | turtle, crab, fish, dolphin, octopus, whale, seagull | dolphin, octopus, seagull |
| Forest | fox, squirrel, owl, hedgehog, bear, bees | fox, squirrel, hedgehog, bear, bees |
| Town folk | baker mouse, toy robot, snowman, penguin, frog | baker mouse, toy robot |

Every character has: idle fidget (breath bob, ear or tail flick every 2-4 s), blink (2.5-6 s random), look-at (the
fingertip while drawing, the ghost before, the newest arrival in town), and moods `sad`, `worried`, `surprised`,
`giggle`, `happy`, `proud`, `sleepy`. Nobody stands still (owner rule).

---

## 5. Content: 12 chapters, 60 pictures

Rules: chapters alternate **rescue** and **fix**; picture 5 of each chapter (from chapter 1) has two parts; no drawn
part repeats a part from part 1 (checked against part 1's 50 commands: bridge, shell, water, rainbow, ramp, sun, leaf,
stem, umbrella, slide, balloon, string, wheel, glasses, mast, sail, kite, table, cake, scarf, sled hill, chimney, lights,
ice, seaweed, bubble, path, stalk, smile, spout, tent, flame, moon, hammock, shooting star, stars, tail, mud puddle,
carrot, windmill sails, nest, egg, rope, seat, ladder, bowl, tub, roof, door, patch, window, lamp post, lamp, clock,
pendulum). Stroke kinds: **L** line, **C** curve or arc, **O** closed shape, **Z** zigzag. Difficulty 1-5.

Each row: trouble (before) / what to draw / how the line is used (after) / what joins My Town.

### Chapter 1, Puppy Park (rescue, morning, green and butter yellow). Building: **Pet Clinic**

| # | Before | Command | Kind, diff | After, using the line | Town gains |
|---|---|---|---|---|---|
| 1 | Patch's leash snapped; the owner's hand reaches, Patch whimpers | "Draw a leash!" | L, 1 | the line becomes the leash, Patch trots along it wagging, the hand pats | Patch |
| 2 | Patch sits sadly, nothing to play with | "Draw a frisbee!" | O, 1 | the shape spins off, Patch leaps and catches it in a slow-mo arc | frisbee on the lawn |
| 3 | A dog bowl is dry in the heat, a tap is out of reach | "Draw a hose!" | C, 1 | water runs along the drawn hose into the bowl, splashes, Patch laps | water bowl |
| 4 | A sleepy puppy shivers on the hard ground | "Draw a pillow!" | O, 1 | the pillow squashes as the puppy flops on it, zzz bubbles | sleepy puppy |
| 5 | The agility course is broken, two puppies wait | "Draw a tunnel!" then "Now a flag!" | C+L, 2 | puppies race through the arch, the flag flutters on the drawn pole, medal pops | agility tunnel |

### Chapter 2, Broken Toys (fix, playroom, warm wood and candy colours). Building: **Toy Shop**

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 6 | A wind-up mouse lies still, no key | "Draw the key!" | O, 2 | the key turns, the mouse zooms in loops, crashes softly into a pillow | wind-up mouse |
| 7 | A teddy has lost an ear, looks lopsided | "Draw an ear!" | O, 2 | the ear sprouts with a boing, the teddy wiggles it, hugs itself | teddy |
| 8 | A toy robot has one arm, can't wave | "Draw an arm!" | L, 2 | the robot tests the arm, waves, beeps a happy tune | robot |
| 9 | A music box is silent, the crank is gone | "Draw a crank!" | Z, 2 | the crank turns, the ballerina spins, notes float up | music box |
| 10 | A toy train sits on broken rails | "Draw the track!" then "Now the smoke!" | C+C, 3 | the train runs the drawn track, the smoke puffs along the drawn curve | toy train |

### Chapter 3, Kitten Rescue (rescue, cosy house to backyard, peach and lilac). Building: **Cat Café**

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 11 | A kitten clings to a high shelf, afraid to jump | "Draw a cushion!" | O, 2 | the kitten drops onto the cushion, it squashes, the kitten bounces and purrs | shelf kitten |
| 12 | A kitten is tangled and sad, the yarn is gone | "Draw a yarn ball!" | O, 2 | the ball rolls, the kitten pounces and chases it | yarn kitten |
| 13 | A kitten shivers in the rain | "Draw a box!" | O, 2 | the box lands over it, the kitten peeks out dry, rain drums on top | box kitten |
| 14 | A kitten is stuck in a drain pipe | "Draw a pipe!" | C, 3 | the kitten slides out along the drawn pipe into the grass, sneezes | pipe kitten |
| 15 | Three kittens have nowhere to climb | "Draw a post!" then "Now a bed!" | L+O, 3 | kittens climb the post, the last curls up in the bed on top | cat tree |

### Chapter 4, Rainy Day (fix, blue-grey turning sunny). Building: **Rain Garden** (umbrella stand and puddle fountain)

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 16 | Rain pours onto the flowerbed and drowns it | "Draw a gutter!" | L, 2 | water runs along the gutter away from the flowers, they lift their heads | flowerbed |
| 17 | A frog wants to splash but has no boot | "Draw a boot!" | O, 3 | the frog hops into the boot and splashes a big puddle | frog in a boot |
| 18 | Washing lies in the mud | "Draw a washing line!" | C, 2 | clothes hop onto the line and flap dry, a sock spins | washing line |
| 19 | A duckling is soaked and sneezing | "Draw a raincoat!" | O, 3 | the coat wraps the duckling, it quacks and stomps in puddles | duckling |
| 20 | The street floods, a paper boat is stuck | "Draw the drain!" then "Now a paper boat!" | O+O, 3 | water swirls down the drain, the drawn boat floats to a child | paper boat |

### Chapter 5, Beach Clean-up (rescue, noon, turquoise and sand). Building: **Beach Hut**

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 21 | A turtle is stuck on its back | "Draw a wave!" | C, 2 | the drawn wave rolls in, flips the turtle, it swims off happily | turtle |
| 22 | A crab has nowhere to hide from the gulls | "Draw a sandcastle!" | O, 3 | the crab scuttles into the castle and waves a claw from the tower | crab |
| 23 | Litter blows around a seagull | "Draw a bin!" | O, 2 | litter flies into the bin, the seagull salutes | seagull |
| 24 | A starfish dries out on hot sand | "Draw a pool!" | O, 2 | the pool fills, the starfish splashes in and smiles | starfish |
| 25 | A child's float drifts away, a pier is broken | "Draw a lifebuoy!" then "Now the pier!" | O+L, 3 | the buoy lands by the float, the child climbs onto the drawn pier | lifebuoy |

### Chapter 6, Garden Glow-up (fix, spring, pink and leaf green). Building: **Flower Shop**

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 26 | The garden fence has a gap, a bunny keeps escaping | "Draw a plank!" | L, 2 | the plank fills the gap, the bunny pops back over and nuzzles | bunny |
| 27 | A sunflower droops, too heavy | "Draw a stake!" | L, 2 | the stake props it up, it turns to the sun and grins | sunflower |
| 28 | A bird house has nowhere to land | "Draw a perch!" | L, 2 | two birds land on the perch and sing a duet | bird house |
| 29 | The garden pond is dry and cracked | "Draw the pond!" | O, 3 | the pond fills, lilies open, a frog lands with a plop | pond |
| 30 | A bare garden arch looks sad | "Draw an arch!" then "Now a vine!" | C+C, 4 | the vine grows along the drawn line, roses bloom one by one | rose arch |

### Chapter 7, Farm Friends (rescue, golden afternoon). Building: **Red Barn**

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 31 | Sheep are stuck outside their field | "Draw a gate!" | O, 3 | the gate swings open, sheep bound through one by one | sheep |
| 32 | Chicks are scattered in the long grass | "Draw a basket!" | O, 3 | the chicks hop into the basket, peep in a chord | chick basket |
| 33 | The cow is hungry, the field is bare | "Draw a haystack!" | O, 2 | the cow munches the drawn stack, moos happily | cow |
| 34 | The pony limps, a shoe is lost | "Draw a horseshoe!" | C, 3 | the shoe clicks on, the pony prances | pony |
| 35 | The animals are thirsty, the pump is broken | "Draw a trough!" then "Now the handle!" | O+L, 4 | the handle pumps, water fills the trough, everyone drinks | water pump |

### Chapter 8, Snowy Fix (fix, dusk with warm windows). Building: **Igloo Inn**

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 36 | A snowman has no arms and can't sweep | "Draw a broom!" | L, 3 | the snowman sweeps the path clear, tips its hat | snowman |
| 37 | A penguin keeps slipping on the slope | "Draw a rail!" | L, 3 | the penguin slides holding the rail and whoops | penguin |
| 38 | A small bird is cold on a branch | "Draw a hat!" | O, 3 | the hat lands, the bird fluffs up warm and chirps | bird in a hat |
| 39 | Kids can't go down the hill | "Draw a sled!" | O, 3 | two kids ride the drawn sled down, snow sprays | sled |
| 40 | A family has nowhere warm | "Draw an igloo!" then "Now a snowflake!" | C+Z, 4 | the igloo glows inside, a big snowflake spins down and sparkles | igloo |

### Chapter 9, Ocean Rescue (rescue, under water to lighthouse, teal and coral). Building: **Lighthouse**

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 41 | A fish is trapped in a bottle | "Draw a crack!" | Z, 3 | the bottle cracks along the line, the fish wiggles free | fish |
| 42 | A little boat drifts toward rocks | "Draw an anchor!" | C, 3 | the anchor drops, the boat stops, the sailor cheers | boat |
| 43 | A dolphin wants to play | "Draw a hoop!" | O, 3 | the dolphin leaps through the hoop in slow-mo, spray | dolphin |
| 44 | A boat is lost in the dark | "Draw a beam!" | L, 3 | the lighthouse beam follows the line, the boat finds the harbour | lighthouse boat |
| 45 | An octopus is lonely on the sea floor | "Draw a submarine!" then "Now a periscope!" | O+L, 4 | the submarine visits, the octopus hugs it with all eight arms | octopus |

### Chapter 10, Bakery Repair (fix, warm interior, cream and strawberry). Building: **Bakery**

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 46 | A mug has lost its handle, the mouse can't lift it | "Draw a handle!" | C, 3 | the baker mouse lifts the mug, sips, blushes | baker mouse |
| 47 | A cupcake looks plain | "Draw a cherry!" | O, 3 | the cherry plops on top, sprinkles rain | cupcake |
| 48 | The cookie jar is empty, a child is sad | "Draw a cookie!" | O, 3 | the cookie fills with chips, the child munches, crumbs fly | cookie jar |
| 49 | The bakery sign has fallen | "Draw a sign!" | O, 3 | the sign swings up, the lights turn on, the door bell rings | bakery sign |
| 50 | The oven is cold, no pie for the party | "Draw a rolling pin!" then "Now a pie!" | L+O, 4 | the pin rolls dough, the pie bakes golden, steam hearts rise | pie |

### Chapter 11, Forest Helpers (rescue, after a storm, moss green and amber; gentle, no danger shown). Building: **Tree House**

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 51 | A fox can't cross a stream after the storm | "Draw a log!" | O, 3 | the log rolls into place, the fox tiptoes across | fox |
| 52 | A squirrel has lost its acorns | "Draw an acorn!" | O, 3 | the squirrel hugs the acorn, cheeks puff, runs up the tree | squirrel |
| 53 | An owl's branch has snapped | "Draw a branch!" | L, 3 | the owl lands, swivels its head, hoots | owl |
| 54 | The bees' hive has fallen | "Draw a beehive!" | O, 4 | the bees zip home in a line, a bear waves, honey drips | beehive |
| 55 | A hedgehog has nowhere to sleep | "Draw a leaf pile!" then "Now a mushroom!" | O+O, 4 | the hedgehog curls in the pile under the mushroom, snores | hedgehog |

### Chapter 12, Town Festival (fix, night lights, the finale). Building: **Festival Stage**

| # | Before | Command | Kind, diff | After | Town gains |
|---|---|---|---|---|---|
| 56 | The festival square is bare | "Draw the bunting!" | Z, 3 | the bunting flutters along the line, music starts | bunting |
| 57 | The parade has no flag | "Draw a flag!" | O, 3 | the flag waves, the parade marches | parade flag |
| 58 | A carousel horse has fallen off | "Draw a pole!" | L, 3 | the horse rises on the pole, the carousel turns | carousel |
| 59 | The band has no drum | "Draw a drum!" | O, 4 | the drum beats, everyone dances | drum |
| 60 | The show can't start | "Draw a stage!" then "Now the fireworks!" | L+C, 5 | every resident from the town walks on, fireworks burst along the line, credits of the player's 60 pictures | festival stage, "Town Hero" medal |

### 5.13 Picture of the day (14 rare pictures, from chapter 2)

One extra picture per calendar day, picked by date from a pool of 14 (deterministic, same for everyone that day), with
a **rare resident**: golden puppy, rainbow kitten, starry bunny, pearl turtle, moon owl, candy pony, aurora penguin,
blossom fox, comet fish, honey bear cub, crystal snail, sunset dolphin, cloud sheep, glitter hedgehog. It uses a past
chapter's setting with a twist (a different trouble), plays like any picture and gives 2x paint drops. Missing a day
loses nothing; a missed rare comes back in the pool the next fortnight.

### 5.14 Second pass

After picture 60, the pictures replay mirrored (part 1 rule, levels 61-120), with harder tolerance (`tolerance 60`,
GUESS), so the game never ends; the town keeps its residents and every 5 mirrored wins adds a decoration (lamp, bench,
flower pot, balloon cart) to a new street end.

### 5.15 Live content

A new chapter every 3-4 days inside the 30-day update boost, up to 100 pictures (chapters 13-20). Candidates in the
order of trend data: Vet Clinic (care), Room Glow-up (restoration), Space Rescue, Zoo Night, Dino Eggs, Toy Factory,
Rainforest, Winter Holiday (holiday titles alone do not win; it comes last).

---

## 6. Storyboard

Frames are on the 720x1280 canvas (shown on a 360x780 phone, extra height filled by the blurred backdrop as part 1).
Each frame: time, picture, camera, sound, words on screen, input state.

### 6.1 First launch, picture 1 (the FTUE), 0-12 s

| # | Time | Picture | Camera | Sound | Words | Input |
|---|---|---|---|---|---|---|
| F1 | 0.0 s | Park scene in a faded film. Patch sits, the snapped leash at his collar, the owner's hand on the right. Rain-cloud icon over Patch, sad face. | still, scene fills the canvas | soft park ambience (birds) | banner "Draw a leash!" pops in at 0.3 s | open |
| F2 | 0.3 s | Dashed ghost line from collar to hand, pulsing start dot at the collar | - | gentle "ding" on the dot | spotlight dims everything 50% except a soft oval around collar-to-hand; caption "Drag from the dot" | open |
| F3 | 0.8-2.4 s | Ghost hand draws the line once, sparkle trail | - | crayon rasp, quiet | - | open; any touch hides the hand |
| F4 | player draws | Player's line appears with sparkle trail under the finger | - | crayon rasp pitched to speed | - | drawing |
| F5 | lift, hit | Line snaps (squash-stretch 120 ms), white border flash, ring pulse | hit-stop 80 ms | "pop" + rising chime, haptic `success` | spotlight fades | closed 0.3 s |
| F6 | +0.3 s | **Reveal** (§6.4): colour ring spreads from the line, the film lifts, Patch's face goes sad to happy, Patch trots along the leash | slow push-in 7% toward Patch, letterbox 6% | music swell from the ambience into the main theme | "Yay!" bubble from Patch; praise banner "Great!" | tap skips |
| F7 | +2.8 s | Stars 3 appear; 3 paint drops fly to the jar (top left); "+1 My Town" chip with Patch's face flies to the town button (bottom right) | ease back | three plinks, jar glug | "+1 My Town" | open |
| F8 | +3.2 s | Picture 2 slides in from the right | slide | whoosh | "Draw a frisbee!" | open |

FTUE step 1 is done when the first part is accepted (or skipped with the skip pill). The skip pill ("Skip") sits top
right during the FTUE only.

### 6.2 First session, 0-5 min

| Time | What happens | FTUE |
|---|---|---|
| 0-12 s | Picture 1 (6.1) | step 1: draw |
| 12-25 s | Picture 2 frisbee: easy tolerance; a miss shows the first funny outcome (6.3) | - |
| 25-40 s | Picture 3 hose. After the reveal the share button nods once and the pill "Show a friend!" appears under it for 2.4 s (part 1 rule: first nod at picture 3) | - |
| 40-55 s | Picture 4 pillow | - |
| 55-80 s | Picture 5, two parts. Chapter 1 done. | - |
| 80-92 s | Chapter Wall: the five restored pictures play in turn; ring around "Next" fills | - |
| 92-100 s | **First town visit (6.5)**: the camera flies over to Brightbrook, the Pet Clinic is raised, five friends move in | step 2: spotlight on "My Town" button, "Tap My Town" (only if the auto-visit was skipped) |
| 100-240 s | Chapters 2 and 3. After chapter 2 the picture of the day unlocks (6.6). The jar fills around picture 8: surprise box, first sticker. | step 3: spotlight on the box, "Tap to open" |
| 240-300 s | Chapter 4 or a town visit. Daily gift strip shows the first gift. | done, saved |

### 6.3 A funny outcome (picture 2, line too short)

| # | Time | Picture | Sound | Words |
|---|---|---|---|---|
| M1 | lift | The short line sits where the frisbee should be | - | - |
| M2 | 0.0-0.4 s | Patch jumps for it, the line is too small, Patch lands and shrugs, eyebrows up | boing, little "huh?" bark | bubble "Oops!" |
| M3 | 0.4-1.0 s | The line hops twice like an inchworm and wriggles off the edge | squeaky hops | - |
| M4 | 1.0 s | Ghost hand redraws the frisbee shape | soft ding | banner "Try a big circle!" |
| | | Input reopens at 0.6 s; a new touch cancels the rest of the gag | | |

### 6.4 The win reveal (the share moment), 2.4-3.2 s

| Beat | Time | Visual | Camera | Audio |
|---|---|---|---|---|
| 1 Snap | 0.00-0.12 s | line squash-stretch, border flash white | hit-stop 80 ms | pop + chime (pitch per part) |
| 2 Spread | 0.12-0.90 s | colour ring spreads from the line's centroid to the frame corners; the dusty film peels back behind it; sparkles ride the ring's edge | slow push-in starts, 7% over 1.6 s, toward the friend | riser: filtered noise opening + strings swell |
| 3 Wake | 0.90-1.60 s | faces go sad to happy in a wave from the line outward; the trouble cue (cloud, crack) pops into confetti | letterbox bars 6% in; vignette 0.32 | music swell lands on the tonic, friend's voice blip |
| 4 Use | 1.60-2.80 s | the friend uses the player's line (walks the leash, catches the frisbee); 1 slow-motion moment at 0.5x for 0.4 s at the peak (the catch, the leap) | hold, slight drift | payoff cues from the level (`cues`), choir "ahh" on the slow-mo |
| 5 Settle | 2.80-3.20 s | before/after thumbnail pair slides up small in the result strip; stars; drops fly | ease back, bars out | three plinks |

Share: during beats 4-5 the share button (top right) nods once per session from picture 3; the pill "Show a friend!"
sits under it. A tap calls `lib.share` with text only (house rule): "I fixed 12 pictures and rescued 9 friends in
Draw It Alive 2!" (counts from the save). Beats are skippable by tap after beat 1 and never block the next drawing.

### 6.5 My Town, first visit and later visits

| # | Time | Visual | Camera | Sound | Words |
|---|---|---|---|---|---|
| T1 | 0.0 s | After the Chapter Wall, the screen wipes with a paint stroke to Brightbrook: one empty street at morning, parallax hills, Patch at the gate | wide | town theme (music box variant) | title "My Town" |
| T2 | 0.5-1.5 s | The Pet Clinic rises from the ground (scale 0 to 1.1 to 1, dust ring, confetti) | small shake 2 px | build thump + chime | "Pet Clinic" label pops |
| T3 | 1.5-3.5 s | The five chapter-1 friends hop in one by one on arcs with heart trails and land on their lots | follows the last arrival | voice blip per friend, rising | "+5 friends" counter ticks |
| T4 | 3.5 s | Residents idle; Patch waves at the player | still | - | buttons: "Back", "Next chapter" |
| T5 | later visits | Residents greet: the newest waves first, others look over; a tapped resident does its action (wag, purr, beep, splash) and its name label shows | drag to scroll, rubber-band at ends | per-species blip | name label 1.2 s |

Town layout: one long street, a lot per resident, a building per chapter, the street extends to the right as the town
grows (12 buildings, 60 residents, 14 rares, decorations from the second pass). Night after 19:00 local time: windows
light, fireflies (the player's clock).

### 6.6 Picture of the day

| # | Visual | Words |
|---|---|---|
| D1 | On the first launch of a day after chapter 2, a gold-framed card bounces on the chapter map's corner and on the result strip | "Picture of the day" |
| D2 | Tap: the picture plays like any other, gold sparkle on the reveal | command as usual |
| D3 | The rare resident walks into town with a gold trail; the camera beat is 1.6 s | "Rare friend!" |
| D4 | Done for today: the card shows a moon and "Come back tomorrow" | "Tomorrow" |

### 6.7 Chapter complete and the Chapter Wall

Part 1's wall, kept: the five restored pictures of the chapter play in turn in white frames, the ring around "Next"
fills while they play, a tapped picture shows large with its stars. New: each frame shows its before state for 0.3 s
before it plays, so the wall reads as five before/afters.

### 6.8 The finale, picture 60

All residents line up across the festival stage; fireworks follow the player's drawn line; the camera pans along the
whole street; a "Town Hero" medal drops onto Patch; then the mirrored second pass opens with "Play again, mirrored!".

---

## 7. Art bible (2D, Game Quality Standard in 2D terms)

### 7.1 Style

Part 1's identity, kept on purpose (her approved style, existing 2D stays 2D): flat sticker shapes with a white border
(`borderScale`), a navy outline accent (`NAVY`), rounded faces with big eyes, soft drop shadows, everything drawn by
code in `art.js` on a 720x1280 canvas. Part 2 adds texture and light without changing the style:
- **Paper grain** baked into each back layer (multiply, 6% opacity), never on the live layer.
- **Light wedge**: one soft radial highlight per scene from the time-of-day light, baked.
- **Shadow side**: a gentle multiply radial far from the light, baked (lesson 100).

### 7.2 Before and after

| | Before | After |
|---|---|---|
| Colour | alpha film over the scene, `#B8B2A8` at 55% (no `saturation` blend: lesson 101) | full palette |
| Faces | `sad` or `worried`, droopy ears | `happy` / `proud`, ears up |
| Trouble cue | small storm cloud, crack line, tangle, dust motes | popped into confetti |
| Light | cool, low contrast | warm light wedge and bloom-like glow sprites on highlights |

### 7.3 Palette per chapter

| Ch | Sky | Ground | Accent | Time |
|---|---|---|---|---|
| 1 Puppy Park | `#9FE3FF` | `#7DD87A` | `#FFD34E` | morning |
| 2 Broken Toys | `#FFE7C7` (wall) | `#D99A5B` (floor) | `#FF7FB0` | indoor lamp |
| 3 Kitten Rescue | `#FFD9C2` | `#C9B6FF` | `#FF8A5C` | late morning |
| 4 Rainy Day | `#8FA9C9` to `#9FE3FF` after | `#6FB98F` | `#FFD34E` (boots, coats) | rain to sun |
| 5 Beach Clean-up | `#6FE0F0` | `#FFE3A3` | `#FF7F50` | noon |
| 6 Garden Glow-up | `#C6F0FF` | `#8EDB6E` | `#FF8FC8` | spring |
| 7 Farm Friends | `#FFE0A3` | `#9CCF5E` | `#E5533D` | golden afternoon |
| 8 Snowy Fix | `#7C8FE0` | `#F2F7FF` | `#FFB347` (windows) | dusk |
| 9 Ocean Rescue | `#4FC0F5` to `#2A55B8` | `#FFE3A3` | `#FF7FB0` | day to dark |
| 10 Bakery Repair | `#FFF1DC` | `#E8B98A` | `#FF5C7A` | warm interior |
| 11 Forest Helpers | `#BFE8C5` | `#5DAA5A` | `#F2A91F` | after-storm light |
| 12 Town Festival | `#3C3A8F` | `#5B4BB0` | `#FFD34E` + lights | night |

UI uses one family: white pills, navy text `#1F2A6B`, accent coral `#FF6B6B` for the primary button, mint
`#3DDC97` for success. Contrast at least 4.5:1 for all text (part 1 `contrast.js`).

### 7.4 Characters

Built with the sticker kit (`blob`, `shape`, `stick`, `face`), 3-6 shapes each, a white border, a face with moods. Size
on screen: hero friend 140-220 px tall at 720 width (readable at 360 phone width = 70-110 css px). Silhouettes must read
at the Chapter Wall card scale (0.3). New characters get a turnaround sheet (front, 3/4, side, back where used) and a
mood sheet before they ship.

### 7.5 My Town

Side-on street, 3 parallax layers (far hills 0.2, mid trees and roofs 0.5, street 1.0), buildings 260-340 px tall each
with a sign and a lit window at night, residents on lots 120 px apart, the street a warm cobble band. Buildings are
cached per building as sprites; residents drawn from cached sprites with a live face and one moving part.

### 7.6 Scorecard

The `threejs-aaa-graphics-builder` 10-category visual scorecard, translated to 2D, is filled for each chapter at the
coordinator's review; every category at least 8/10 before M5, the average at least 9.

---

## 8. Animation

| Thing | Motion | Timing |
|---|---|---|
| Idle | breath bob 2-3 px, ear/tail flick | 2-4 s period, random phase per character |
| Blink | eyelids close and open | 120 ms every 2.5-6 s |
| Look-at | pupils follow the fingertip while drawing; the ghost before; the newest arrival in town | eased, 0.15 s lag |
| Hop | squash 0.85/1.15 on take-off and landing | 0.35 s per hop |
| Line snap | scale 1.08 then 0.97 then 1 | 120 ms |
| Line used | the payoff moves along the drawn line with `pointAt` and `pathLen` (part 1), speed scaled by length | 0.8-1.6 s |
| Building raise | scale 0, 1.1, 1 with a 2 px shake on landing | 0.6 s |
| Funny outcomes | inchworm hop, googly eyes wave, sneeze cloud, jelly wobble | 1.0-1.4 s |
| Tweens | ease-out cubic for arrivals, ease-in-out sine for loops, back-out for pops | `art.js` helpers |

Joint rule for the 2D kit: limbs bend only the natural way (knees forward, elbows back), heads turn at most 35 degrees,
no body part crosses another (owner no-clip rule); checked on the stress sheet in M2.

---

## 9. VFX per interaction

All particles from one pool (capped, `confetti 70`, `quality` drops counts on slow frames). 5-beat timing from the
`threejs-aaa-vfx-builder` skill (anticipation, impact, burst, linger, settle) in 2D.

| Interaction | Layers |
|---|---|
| Finger down | small ring at the touch, 6 sparkles |
| Drawing | sparkle trail (1 per 12 px), soft glow along the newest 40 px, tiny dust where the line touches scenery |
| Line accepted | border flash, ring pulse (shockwave, 0.3 s), 12 star sparks, haptic `success` |
| Funny outcome | per gag: inchworm dust puffs; googly-eye confetti pop; sneeze cloud with 3 droplets; jelly ripple lines |
| Reveal | colour ring with sparkle edge, film peel flakes (8-14 grey flakes falling and fading), confetti 70, glow sprites on highlights, letterbox and vignette |
| Use payoff | per picture: water drops, snow spray, leaf swirl, bubbles, steam hearts, fireworks (finale) |
| Paint drops to jar | 3 drops on arcs with trails, jar ripple and glug |
| Town arrival | heart trail on the arc, landing dust ring, lot sparkle |
| Building raise | dust ring, confetti, short shake |
| Rare resident | gold glitter trail, slow sparkle halo on its lot for the rest of the day |
| Surprise box | lid pop, rays, sticker flip 3D-ish (scale x) |

---

## 10. Audio and music

All synthesized with Web Audio as part 1 (nothing to download before the first frame), plus generated music loops loaded
after the first frame (Astrocade `generate_music`, small mp3/ogg, about 30-45 s loops).

| Layer | Content | Mix |
|---|---|---|
| Music | main theme (picture play, gentle ukulele/marimba), 4 chapter-group variants (park/home, sea/beach, snow/night, festival), town theme (music box), finale | `musicVolume` tuned so music is clearly audible on a phone speaker under the effects (owner complaint list); ducks 6 dB under the reveal swell |
| Ambience | per chapter: birds, rain, waves, wind, oven crackle, crowd | -18 dB under music |
| Drawing | crayon rasp, pitch with speed | quiet |
| Hit | pop + chime, pitch rises per part in the picture | |
| Miss gags | boing, squeak hops, giggle, "achoo", wobble | never a buzzer |
| Reveal | riser, swell to tonic, choir "ahh" on the slow-mo, payoff cues per picture | the loudest moment |
| Characters | a pitched voice blip per species (bark, meow, quack, beep, moo, hoot) | |
| UI | soft tick on buttons, jar glug, box pop, sticker flip, town build thump | |
| Stings | chapter complete, rare friend, Town Hero | |

Mute button with the word "Sound"; mute state saved; audio starts on the first touch (browser rule).

---

## 11. UI and HUD (8 px grid, measured at 360x780)

### 11.1 Grid

Canvas 720x1280, grid 16 canvas px (= 8 css px at 360 wide). Safe margins 32 canvas px on all sides plus the host safe
area. One button height 96 for round buttons and pills; a caption band of 32 under every round button (lesson 98).
Rows: top row at y 32-128 + caption to 160; goal banner centred at y 210; bottom row at y 1120-1216 + caption to 1248.

### 11.2 Play screen

| Slot | Element | Words |
|---|---|---|
| Top left | paint jar with drop count | "Jar" |
| Top centre | chapter + picture chip | "Ch 3 · 2/5" |
| Top right | share (nods), sound | "Share", "Sound" |
| Below top row | goal banner | "Draw a box!" (one line, shrinks to fit at 360x640) |
| Bottom left | map | "Map" |
| Bottom centre | two task chips (part 1) | "3 pictures", "1 perfect" |
| Bottom right | My Town with "+1" badge | "My Town" |
| Contextual | help (after a miss), skip (after `skipAfter`) | "Help", "Skip" |

No element covers the drawing area of the current picture: each picture's targets keep 200 canvas px clear of both rows
(level-design rule, checked by the layout test).

### 11.3 Other screens

| Screen | Content | Buttons |
|---|---|---|
| Chapter Map | 12 chapter tiles (2 columns, 6 rows, scrolls), restored ones in colour with stars, the next one with a pulsing ring, locked ones faded with a lock and "Locked"; the picture of the day card top right | "Back" |
| My Town | street, friend counter "23 friends", newest "New!" tag, building labels | "Back", "Next chapter" |
| Sticker Book | 8 sets of 6, the language globe as part 1 | "Back", "Language" |
| Surprise box | full-screen dim, box, sticker reveal | "Tap to open", then "Keep" |
| Daily gift strip | 7 days, today's glows | "Collect" |
| Result strip | before/after pair, stars, "+1 My Town" chip | "Next", "Share" |

All in the part 1 drawing style (white pills, sticker border), no website-style panels. Every icon has a word; every
word localised; nothing clipped at 360x640 and 360x780.

### 11.4 FTUE (mandatory spotlight)

| Step | Target | Hint | Advances when | Skipped if |
|---|---|---|---|---|
| 1 | the ghost line on picture 1 | "Drag from the dot" | the first part is accepted | a saved game exists |
| 2 | the My Town button after chapter 1 | "Tap My Town" | the town opens (or auto-visit played) | the town was opened |
| 3 | the surprise box | "Tap to open" | the box opens | a box was opened |

Dim 50% with a soft cutout that follows the target and fits any screen and safe area; never blocks drawing; a "Skip"
pill; finished steps saved (`save.ftue`), never repeated.

### 11.5 Cinematic beats

Priority queue with cooldown 2.5 s: Town Hero > chapter complete > rare friend > first town visit > reveal. Each 0.6-2 s,
never blocks input, skippable by tap. The reveal is the only beat in the core loop and is short (2.4-3.2 s).

---

## 12. Text and localisation

Languages: en, id, es, ar (RTL), fr, vi, hi, bn, picked from the device language (`detectLang`), changed by the globe in
the sticker book. All strings in `game_config.json` `strings.<lang>`: 60 + 12 second-part commands, 14 daily
commands, gag bubbles (4), praise (3), button words (15), chapter names (12), building names (12), resident names (60
+ 14 rare), share text (2). Rules: commands 2-4 words; labels 1-3 words; every string fits at 360x640 with the
`fitText` shrink, minimum 22 canvas px; RTL mirrors the HUD columns, not the pictures. Translations by the localisation
lead, checked in screenshots for en, id and ar in every chapter.

---

## 13. Progression and economy

| Currency / item | Earned | Spent / used |
|---|---|---|
| Stars | 3 first try, 2 with retries, 1 helped | show mastery on the wall and map |
| Paint drops | 1 per star; 2x on the picture of the day; tasks pay 3-6 | fill the jar: 12 drops = a surprise box (GUESS, part 1 used `jarDrops`) |
| Stickers | surprise boxes (one you do not own) | sticker book, 8 sets of 6 (Pets, Toys, Cats, Rain, Beach, Garden, Farm, Sea) |
| Town residents | every win | My Town; tapped for reactions |
| Buildings | every chapter | My Town |
| Rare residents | picture of the day | My Town with a halo |
| Gift strip | first win of each day, 7-day strip, a missed day loses nothing | drops, a sticker on day 7 |
| Tasks | two at a time (pictures, stars, perfects) | drops |

No paywall, no lives, no energy, no timers, no ads beyond what the host shows. All chapters open in order; a chapter can
also be opened early from the map after the previous chapter's first three pictures (keeps a stuck player moving).

Difficulty: chapter 1 pictures have tolerance 70 and help after 1 miss; from chapter 2, help after 3 misses; two-part
pictures from chapter 1 picture 5; stroke kinds rise from L to O to Z; picture 60 is the hardest (two parts, diff 5).
Bot targets (GUESS, tuned in M2-M4): median picture 12-20 s, 90% of pictures solved by the bot's "child" stroke noise
within 2 tries.

---

## 14. Retention and share loops

| Loop | Hook | Measured by |
|---|---|---|
| Next picture | auto-advance, the next sad friend already visible on the slide-in | pictures per session |
| Chapter | 5 pictures then a building | chapters per session |
| Town | every win adds something you can see and tap | town opens per session |
| Collection | stickers, rare residents, the counter "23 friends" | boxes opened |
| Daily | picture of the day, gift strip, tasks | next-day return (Players' Choice retention input) |
| Share | the reveal, the share nod from picture 3, "Show a friend!", share text with the player's counts | shares per 1,000 plays |
| Replay | mirrored second pass, harder | sessions > 5 min |

Session length targets: 30-60 s bucket finishes picture 3 (gate 40 s p50), 2-5 min bucket reaches the first town visit
and the first box, 10+ min bucket plays 4+ chapters. Owner PDF bucket checklist applies (first frame playable, picture 1
done inside 12-18 s, next picture in under 1 s).

---

## 15. Distribution: Astrocade web and app

Everything uploaded to Astrocade talks only about the game.

| Item | Value |
|---|---|
| How it is made | `remix_game` from Draw It Alive (our own game), so the remix family link exists; confirmed in the public record (`isRemix`, `baseGameId`) in M1 |
| Title | `Draw It Alive 2: Fix & Rescue` |
| Description (English) | "Draw the missing part and fix every picture! A puppy needs a leash, a kitten needs a cushion, a turtle needs a wave. 60 pictures to fix, friends to rescue, and your own town that grows with every friend you save." (count updated each chapter; unique, not part 1's text) |
| Thumbnail | Larisha's; we make none |
| Remix by others | off during the launch window |
| Share | `lib.share` text only, the host card shows her thumbnail |
| First publish | after M5 and the coordinator's review; goes to Astrocade's manual review; never on the same day as a part 1 publish |
| Part 1 | after the sequel is public, its description gains one line "New: Draw It Alive 2!" at part 1's next publish |

Why it can reach the app (INFERRED): app rows re-rank in real time from co-play neighbours and a semantic code match;
the sequel's code and title are near twins of part 1 and close to the two biggest draw games, so it is a natural next
game after any of them. To stay in short app rows it must beat proven games on p50 and long sessions (§1.6).

Measurement (playbook §16), daily for the first week: app rows on android and ios with 5+ fresh guests each, en and id,
3 pages, recording the experiment arm; web rows with 5 random seeds in en, id, es, ar, fr; the swipe feed on web US/ID
and android/ios with 10+ guests x 3 pages; part 1's and part 2's neighbours on day 1 and day 3; owner analytics for both
games daily (cannibalisation check: if part 1 falls faster than its trend and part 2 does not add more, we report it).

---

## 16. Technical design

### 16.1 Base

Remix of part 1: plain JS modules, one canvas 720x1280, `art.js` sticker kit, `game.js` loop and input, `levels.js`
pictures, `progress.js` saves, `game_config.json` tuning, `lib` from the host (`getUserGameState`,
`saveUserGameState`, `share`, haptics).

### 16.2 Changes

| Module | Change |
|---|---|
| `levels.js` | the 60 new pictures (+14 daily); each picture adds `before(ctx, S)` trouble cue and a `resident` id |
| `game.js` | reveal sequence (6.4), funny outcomes (2.4), result strip with "+1 My Town", picture-of-the-day entry, town button, FTUE steps 2-3 |
| `town.js` (new) | My Town screen: street layout, cached building and resident sprites, scroll, tap reactions, arrival sequences |
| `progress.js` | new save layout `progressVersion: 1` for part 2: `{ level, stars[], lines{}, town: { residents[], buildings[], rares[], decor[] }, stickers[], drops, gift, tasks, daily: { date, done }, ftue, lang, muted }`; no part 1 migration (a separate game) |
| `game_config.json` | all new tuning: reveal timings, gag timings, town spacing, parallax, daily pool, jar size, tolerances, music volumes, quality levels |

### 16.3 Saves

Saved after every win and every town change, only after the player's own save was read (part 1 guard). A save from a
newer build is never overwritten by an older one (`progressVersion` check). Never roll back a published build below the
save version it introduced.

---

## 17. Performance plan

| Budget | Value |
|---|---|
| Frame | p95 <= 16.8 ms at 4x CPU slowdown on every picture and in My Town with 60 residents |
| First playable frame | <= 2 s on a mid-range phone over 4G (measured on a throttled profile and reported each build) |
| Bundle | `play.json.gz` <= 80 KB (part 1 was 45 KB); music loaded after the first frame |
| Draw calls | back layer per picture drawn once; live layer only moving parts; town draws only on-screen lots |
| Particles | pool capped at 140 live, `quality` 0-2 scales counts |
| Blends | no full-screen non-separable blends (lesson 101) |
| Memory | cached town sprites <= 24 canvases at a time, freed off-screen beyond 2 screens |

---

## 18. QA and test plan

### 18.1 Automated (every round)

- Unit: stroke check (hit, each miss kind), gag picker (no repeats), daily pick by date, town ordering and capacity,
  save read/write guard, fresh save on a new game id.
- Bot playtest (`playtest.js` adapted): all 60 pictures with stroke noise; per picture time and tries; every gag
  triggered at least once; FTUE steps; town arrivals; picture of the day; second pass start.
- 4x CPU frame check on every picture and the town.
- Layout test at 360x640, 360x780, 390x844, 768x1024 in en, id, ar: inside every control (padding >= 8 px, centred text,
  baselines), no overlap, nothing clipped, targets clear of the HUD.
- Feed bundle test (`tools/astrocade-bundle-test.js`: `feed.gpu`, `feed.pixels`, handover).
- Contrast check (`contrast.js`).

### 18.2 By eye (coordinator review each milestone)

Phone-portrait JPGs at 360x780 in `/mnt/project-files/draw-it-alive-2/` and `production/qa/evidence/draw-it-alive-2/`:
F1, F6 mid-reveal, F7, each gag mid-frame, a two-part picture, the Chapter Wall, the first town visit, the town at 5 and
60 residents, the map, the sticker book, the picture of the day, the finale; 2x crops of every control and text; the
visual scorecard; the owner complaints checklist line by line.

### 18.3 Before publish

Full playtest of all 60 pictures, load time on a throttled phone profile with the number, the exact uploaded draft
pulled back and run, coordinator 10/10 on every discipline.

---

## 19. Milestones

| # | Milestone | Done when |
|---|---|---|
| M1 | Remix + scaffold | new game id, family link confirmed, fresh save checked, title and description saved by `save_draft`, part 1 pictures replaced by a 1-picture stub, the repo folder holds the pulled files |
| M2 | Chapters 1-2 (10 pictures) + reveal + funny outcomes | bot playtest passes, 4x CPU budget, review shots approved |
| M3 | My Town + FTUE + picture of the day + Patch | town at 5 and 60 residents in budget, FTUE saved and skippable, review approved |
| M4 | Chapters 3-12 (60 pictures) + stickers + 8 languages + music | every picture in the bot run, layout tests pass in all languages, review approved |
| M5 | Full QA, then first publish after the coordinator's 10/10 | publish verified with `list_versions`; then manual review |
| M6 | Week 1 live ops | daily web + app reads, chapter 13 within 3-4 days, lessons logged |

---

## 20. Risks

| Risk | Mitigation |
|---|---|
| The sequel takes plays from part 1 | daily cannibalisation check; part 1 keeps its chapter cadence |
| Remix link not set by the MCP remix | checked in M1; if absent, report before building |
| 60 pictures take longer than planned | ship M4 when 40 pictures are reviewed and add the rest as the first update, only if the coordinator agrees |
| Town cost on slow phones | cached sprites, on-screen-only drawing, `quality` |
| Funny outcomes read as failure | gags are short, friendly, never a sad face at the player; checked in the playtest |
| Review queue delay on first publish | publish once, never re-publish while pending |

---

## 21. Decisions

Made by Larisha: the plan (approved 1 Dec). Still optional for her: a custom before/after share image (default no).
Made by the coordinator on the team's recommendation: chapter order, the picture list above, timings, publish day.
