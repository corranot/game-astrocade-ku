# Muddy Pet Rescue: storyboard and game design document

| | |
|---|---|
| Status | Approved concept (Larisha, 30 Nov 2026 19:52 WIB: "ya, aku setuju"). This GDD waits for the coordinator's review; the build starts after it. No game code yet. |
| Plan it expands | `prototypes/muddy-pet-rescue/plan.md` |
| Data behind it | `production/market/2026-11-30T1237-new-game-trend/report.md`, `production/market/2026-11-30T1000-deep-dig/report.md` |
| Rules it follows | `CLAUDE.md` (Game Quality Standard, owner preferences), `docs/astrocade-distribution-playbook.md`, `production/market/2026-11-28T2135-distribution-pdf/checklist.md`, `docs/owner-complaints-checklist.md`, `docs/lessons-log.md` |
| Form | 2D, portrait, one finger, plain canvas, built on Rub It Away's module layout and rub-reveal engine |
| Target | unlimited plays: pass the first-day test (median session >= 40 s, significant plays >= 80%), then climb rows in five languages, then Players' Choice (50K plays, retention, sessions > 5 min) |

How to read it: Part A is the storyboard (what the player sees, second by second). Part B is the GDD
(rules, numbers, content, systems). Part C is production (performance, QA, milestones). Every number that
tunes the game lives in `config.js` (`window.CONFIG`) and is listed in §B14; numbers in this text are their
starting values.

---

# Part A. Storyboard

Conventions. **t** = seconds since the game's first frame. Screen at the reference phone, 360 x 780 CSS px,
portrait. "Label" = the exact English text on screen (localized in §B11). Each frame lists what the player
sees, does, and gets back (VFX, SFX, haptic, camera). A beat is a short camera moment (§B8.3).

## A1. The first 60 seconds (new player, from the swipe feed)

The feed shows our game already running, dimmed and muted, behind the cover card. The first tap inside it
counts as a play (playbook §2.1), so frame 0 must already be the game, never a menu.

| # | t | Screen | Player | Feedback |
|---|---|---|---|---|
| F0 | 0.0 | **Rainy Street.** Blue-grey dusk, rain streaks, a puddle rippling. Centre: a soggy cardboard box; two droopy ears and big wet eyes peek over the rim (Biscuit, beagle puppy). Mud covers his head. HUD fades in over 300 ms: HOME (top left), step strip (top centre) showing 5 dots, ALBUM 0/40 (top right). Goal line: "Help the puppy!" | sees it | Soft rain loop. Biscuit shivers every 1.2 s and gives a tiny whimper (muted in the feed preview). A white finger hint taps the box twice (spotlight dims the rest to 55%). |
| F1 | 0.6-2 | same | **taps the box** (anywhere on the box or pet counts; any tap in the first 2 s also counts) | Box flap pops open with squash; Biscuit hops out onto the pavement with a wet "plop", shakes once (droplets), sits. Rain eases to a drizzle; a warm sun beam slides in from the top right (lighting change is the first reward). SFX: cardboard pop + puppy yip. Haptic: tap. Step strip dot 1 fills and becomes a check. |
| F2 | 2-3 | Close-up: camera eases from 1.0 to 1.25 zoom on Biscuit (400 ms). He is 70% covered in thick brown mud with clumps. Goal line: "Rub the mud off!" Spotlight cutout around his body; finger hint rubs left-right across his back. | | Biscuit looks up at the finger, tail twitches. |
| F3 | 3-9 | same | **rubs** | Under the finger the mud lifts in chunky flakes revealing glossy tan-white fur with a shine sweep. Mud crumbs fly off the finger in the stroke direction, a wet smear trail fades behind, 3-5 dirt puffs per second. Squelch loop pitched by rub speed. Biscuit wiggles and giggles at the tickle. A thin progress ring around the step dot fills. At 50% coverage his tail starts wagging. Haptic: light pulse every 120 ms while rubbing. |
| F4 | ~9 | mud at 92% removed | | **Auto-finish**: the last specks melt off with a sparkle wipe (we never make the player hunt the last pixel). Beat: "First reveal" (1.0 s): micro slow motion 0.6x, gentle zoom-in 5%, warm vignette, chime sting, Biscuit's "before" ghost fades off to the left. Label pops: "So clean!" |
| F5 | 9-10 | Goal line: "Rinse with water!" A shower head appears at the top right with a bob; the hint drags it toward Biscuit. | | The game picked the tool. No tray. |
| F6 | 10-14 | | **drags the shower** over him | The shower follows the finger 1:1, 40 px above the touch point. Water streaks and a splash ring at his feet; leftover suds and grime slide off in streaks; a small rainbow glint inside the spray. Biscuit closes his eyes happily, then sneezes once (fun beat, no penalty). |
| F7 | 14-15 | Goal line: "Pick a look!" Three round cards slide up from the bottom: red bow, blue collar with a bell, yellow raincoat. Each card has the item picture and a one-word label (Bow, Collar, Raincoat). | | Cards land with a staggered bounce. Biscuit looks at each card as the hint passes over it. |
| F8 | 15-17 | | **taps one** | The item flies onto Biscuit with a spin and a star burst; he spins once, poses. The background is now fully warm: sun, drying puddle shining, a bird lands on the lamp post. Polaroid "before/after" slides in at the top left, small. |
| F9 | 17-21 | A family (a girl and her dad, family "Ayu & Dad") walks in from the right. Goal line: "Find him a home!" Spotlight on the girl's open arms. | **taps the arms** (or Biscuit) | **Adoption beat (§A3)**: Biscuit runs to her, jumps into the hug; heart shockwave, confetti; "Adopted!" ribbon; his sticker flies along an arc into ALBUM, which bumps to 1/40. Share pill appears under the ribbon: "Show a friend!" (optional). |
| F10 | 21-23 | The family walks off left. In the drizzle at the far right, a new silhouette shivers under a parked car: two pointed ears, a white tail. NEXT PET card: "Next: a kitten!" with the silhouette. | taps anywhere or waits 2.5 s | No result screen. The camera pans right 1 screen (600 ms) to the car. The pan **is** the transition (< 1 s). Tutorial dim is gone for steps already learned. |
| F11 | 23-26 | Mochi (white kitten) under the car, grey with oily mud. Goal line: "Help the kitten!" | taps the car bumper | Mochi slips out, hisses once in fear, then sniffs the finger (trust beat). |
| F12 | 26-32 | | rubs the mud | Same feel as F3, kitten reactions: ears flick, a purr starts at 60%. |
| F13 | 32-36 | Rinse. | drags shower | Mochi dislikes water: puffs up her tail (comedy), then relaxes. |
| F14 | 36-41 | **New step, Fluff.** Mochi is wet and flat, eyes huge. Goal line: "Dry her fur!" One-time spotlight on Mochi with a towel icon; hint rubs. | **rubs** | Towel rubs first (fur gets messy), then a little hair dryer appears by itself for the last half: the fur **puffs up** in three steps with squash and stretch into a fluffy ball. Soft fluff particles. SFX: towel, whirr, "poof". She is twice as round. Label: "So fluffy!" |
| F15 | 41-44 | Pick a look (3 cards: flower crown, pink bow, glasses). | taps | Spin, pose. |
| F16 | 44-48 | Family 2 arrives (grandma). | taps | Adoption beat. ALBUM 2/40. |
| F17 | 48-50 | Pan to pet 3: a bunny's ears stick out of a thorny hedge. NEXT: "Next: a bunny!" | | |
| F18 | 50-60 | Clover the bunny, muddy, **3 burrs** stuck in her fur. | rubs mud, then the new step **Burrs** (spotlight on the first burr: "Pull the burrs!") | Each tap pops a burr with a pop ring, the burr spins off, 3 sparkles, Clover's relief wiggle. |

Session check at 60 s: two adoptions done, the third pet in progress, a new step taught at 36 s and 50 s,
no menu, no end screen, no reading beyond one goal line. This is the "reward at 10/20/30/40 s, no end before
60 s" test of playbook §10 item 1: rewards land at 9 s (reveal), 17 s (look), 21 s (adoption), 41 s (fluff),
48 s (adoption), 55 s (burr pops).

## A2. One full pet (pet 8 onward, all steps known), about 45-60 s

The game picks 6 to 9 of the 10 steps per pet from that pet's recipe (§B5). This is Pepper, a tabby cat on
a garden fence in Farm Puddle, with every step for illustration.

| Shot | t (pet clock) | What happens | Verb | Feedback highlights |
|---|---|---|---|---|
| 1 Arrive | 0-1.0 | Camera pan ends on the new scene; pet visible, sad, shivering; goal line set | - | Place ambience (rain, farm birds) |
| 2 Free | 1-3 | Pepper is stuck on a fence post | tap the post | Post wobbles, Pepper drops into your view, lands on four paws, shakes |
| 3 Mud | 3-9 | 80% mud; mud is a layered mask (thick clumps over thin film) | rub | Clumps break first (bigger chunks, deeper squelch), then film wipes (lighter swish) |
| 4 Burrs | 9-13 | 4 burrs, one hidden at the tail tip (tail swishes to show it) | tap each | Each pop raises pitch one step (C, D, E, G); the last one plays a little flourish |
| 5 Shampoo | 13-18 | A shampoo bottle squirts a dollop by itself | rub | Foam grows and stacks into a white cloud; bubbles float up and pop when they hit the top; Pepper's face pokes out of the foam |
| 6 Rinse | 18-22 | Shower | drag | Foam slides off in sheets |
| 7 Fluff | 22-27 | Towel then dryer | rub | Puff in three stages |
| 8 Patch | 27-30 | Pepper lifts a sore front paw, a small red sparkle shows the spot | drag the bandage onto the paw | Bandage snaps on with a stick sound; she puts the paw down, tests it, happy trot in place |
| 9 Feed | 30-33 | A bowl of food appears | drag the bowl to her | Munching (4 bites, crumbs), belly rounds, satisfied lick |
| 10 Look | 33-36 | 3 look cards | tap | Spin and pose; before/after polaroid |
| 11 Adopt | 36-40 | Family arrives | tap | Adoption beat (§A3) |
| 12 Next | 40-41 | Pan to the next pet | - | Silhouette tease |

Idle rule (every step): if the player does nothing for 4 s, the hint hand returns over the target with the
goal line pulsing once; at 8 s the pet does an attention gesture (paw wave, nudge). Nothing is ever lost.

## A3. The adoption cinematic (every pet, 3.5 s, input never blocked)

| Time | Camera | Characters | VFX | Audio |
|---|---|---|---|---|
| 0.0 | Locked on pet, zoom 1.0 | Family enters from the screen side away from the pet, walking (8-frame walk cycle), child points and gasps | soft light bloom on the family | family "Aww!" (voice-free hum, no words), music ducks -6 dB |
| 0.6 | Player taps (or auto after 3 s idle) | Pet's ears perk, it runs (run cycle, 0.5 s) | dust puffs from paws | paw patter |
| 1.1 | Ease zoom to 1.15 on the hug, 0.7x slow motion for 0.4 s, letterbox bars 6% top and bottom slide in | Pet leaps, child catches it, hug squeeze (squash), parent kneels and pats | heart shockwave ring from the hug centre, 24 confetti pieces in the place palette, 6 floating hearts | adoption sting (rising 4-note chime) |
| 1.6 | Bars out, zoom back to 1.0 over 0.6 s | Family turns to camera, pet licks the child's cheek | "Adopted!" ribbon drops in at the top third with bounce | happy bark/meow/squeak for that species |
| 2.0 | - | - | pet sticker peels off the polaroid and flies along an arc into ALBUM (0.7 s), ALBUM bumps and its count ticks up | sticker "whoosh" + "tick" |
| 2.4 | - | Family waves and walks off | "Show a friend!" share pill fades in under the ribbon for 4 s (tap = `lib.share`) | - |
| 3.5 | Camera starts the pan to the next pet (or holds if the share pill is touched) | - | - | music back to 0 dB |

Variation so it never gets stale: 6 family designs, 3 hug animations per pet size (small, medium, large),
pet-specific reaction (bunny thumps, parrot flaps and says a whistle, turtle slow-blinks), and every 5th
adoption in a place the family takes a "photo" (camera-flash vignette, warm, not white; §B7.6), which becomes
that place's group photo in Happy Town.

## A4. Place complete (every 5th pet)

| Time | What happens |
|---|---|
| 0.0 | After the 5th adoption the camera pulls back to show the whole place, now sunny and lively: all five rescued pets with their families in the background, playing |
| 0.5 | "Rainy Street rescued!" banner with a 5-star sticker row (stars are just the 5 pets, no rating) |
| 1.2 | The place's group photo is taken (warm flash vignette), polaroid drops into a "Happy Town" card |
| 2.0 | Card shows: a new house lights up in Happy Town, the next place's postcard ("Next: Farm Puddle"), a SHARE button and a NEXT button (both labeled). Gift box progress shows under them |
| any | NEXT starts the next place with a page-turn wipe (0.8 s). This is the one natural stopping point; it shows the next place's postcard so the player sees what comes next |

## A5. Happy Town (home) and the Album

Happy Town is the home screen, reached by HOME (top left) or after a place is completed. It is a single
horizontally scrolling street of 8 houses (one per place), drawn in the painted style.

| Element | Behaviour |
|---|---|
| Houses | Dark and boarded until the place is rescued; then it lights up, the family garden fills with that place's 5 pets, who play (chase a ball, nap, dig, splash in a paddling pool) on loops of 4-8 s with random offsets |
| Tap a pet | It runs to the fence, does its signature reaction, speech bubble with its name (label) |
| Mailbox (per house) | Shows a letter badge when a family sent a photo (§A6) |
| Next place | The next dark house shows a "Next" sign with a silhouette; tapping it plays that place |
| ALBUM | Grid of 40 sticker slots (5 per page row, 8 rows) grouped by place; filled slots show the pet in its chosen look; empty slots show a silhouette; golden stickers have a moving shine. Tapping a sticker shows the before/after polaroid and SHARE |
| Gift box | Bottom bar, fills with play time; opens into a new look item for the wardrobe |
| Today's stray | A ribbon on the town square signpost: "Today's stray" with the pet's silhouette; tap to play it |

## A6. The return-tomorrow moment

| Day | Trigger | What the player sees |
|---|---|---|
| Day 0, leaving | After any adoption from the 3rd pet on, the NEXT PET card adds one line: "Tomorrow: a letter from Biscuit!" (the first pet adopted) | a sealed envelope icon next to the line |
| Day 1+, opening | First frame of the day shows the current pet as usual (never a gate). After the first adoption of the day, the mailman cycles past and drops a letter: a polaroid of a pet in its new home (Biscuit asleep on the girl's bed in his bow) with "Biscuit says hi!" | letter opens with a soft unfold; the photo is saved to that pet's album page; SHARE pill |
| Daily | Today's stray: one of the 40 pets in a special seasonal dirt and look (snow and a scarf in December), same for everyone, gives a "Daily" stamp on that sticker and a gift-box boost | signpost ribbon in Happy Town, and a small "Today" pill on the NEXT PET card |
| Missing days | Costs nothing. Letters wait in the mailbox (up to 3). No streak counter | - |

---

# Part B. Game design document

## B1. Pillars

1. **Sad to happy in seconds.** Every pet goes from cold, dirty and scared to warm, clean, fluffy and loved,
   and the world around it warms with it. The colour and light shift is the reward.
2. **One finger, one verb.** The game always picks the tool. Rub, tap or drag, never choose from a tray, never
   fail.
3. **Always one more pet.** No result screens, no menus between pets; the next one is already shivering on
   screen.
4. **A town that fills with love.** Every rescue lives on in Happy Town, the album and letters from families:
   the long goal and the reason to come back.

Anti-pillars (things we never add): timers, fail states, currencies or shops, leaderboards, energy, ads of any
kind, text walls, choices that block the next step.

## B2. Target player and theme

- Kids and casual players 6-14 and older, Astrocade mobile web and Android app, portrait, 1-15 minute
  sessions, many on mid-range Android phones in Indonesia, India, the Middle East, Latin America, the US.
- Target theme rows: **zen** ("without competition, combat or time pressure") and **simulation**; it also
  meets the **toys** test except for the pet sequence. Title, description and mechanics all say "rescue, wash,
  care, adopt" (playbook §3.1). No score, no leaderboard.
- Taxonomy fields we design for: learning_curve `instant`, polish_level `high` (tutorial, particles,
  satisfying audio, smooth animation), loop_length `short`, primary_control `drag`.

## B3. Core loop and timing

| Loop | Length | Content |
|---|---|---|
| Stroke | 0.1-0.5 s | one rub stroke, tap or drag tick: always a visible change plus sound |
| Step | 3-8 s | one verb until its goal is met (§B4) |
| Pet | 20-25 s (pet 1), 35-60 s (later) | 5-10 steps from the pet's recipe, then adoption |
| Place | 3-5 min | 5 pets, a place-complete card, a house in Happy Town |
| Session | 5-15 min | 2-3 places, letters, today's stray, gift box |
| Game | ~2.5-3.5 h for 40 pets | then updates add a place (5 pets) every 3-4 days for the first 30 days |

## B4. Steps: rules, completion, feedback

Every step has: a goal line, an auto-chosen tool, a completion rule, an auto-finish threshold, idle help and a
layered feedback set. All thresholds are tuning values (§B14).

| Step | Tool (auto) | Input | Completion rule | Auto-finish | Feedback (VFX / SFX / haptic) | Label (goal line) |
|---|---|---|---|---|---|---|
| Free | none (the obstacle is the target) | tap the obstacle or the pet | 1 tap (2-3 taps for heavier obstacles: a log, a net) | - | obstacle pops/rolls/lifts with squash, pet hops out, droplets / pop + yip / tap | "Help the puppy!" (species word per pet) |
| Mud | finger becomes a sponge cursor | rub over the dirt mask | mask coverage cleared >= 92% | remaining specks fade with a sparkle wipe | flakes and crumbs along the stroke, smear trail, dirt puffs, shine sweep on revealed fur / squelch loop pitched by speed / light pulse per 120 ms | "Rub the mud off!" |
| Burrs | finger | tap each burr | all burrs removed (3-5) | - | pop ring, burr spin-off, 3 sparkles, relief wiggle; pitch rises per burr / pop / tap | "Pull the burrs!" |
| Shampoo | shampoo bottle squirts by itself, finger becomes a hand | rub | foam coverage >= 85% of the fur area | foam finishes growing | foam blobs stack and wobble, floating bubbles that pop at the top / squish + bubble pops / light pulse | "Add some bubbles!" |
| Rinse | shower head | drag over the pet | foam/grime coverage <= 8% | last foam slides off | water streaks, splash ring, rainbow glint, drips on the floor / shower hiss + drips / continuous light | "Rinse with water!" |
| Fluff | towel, then dryer swaps in at 50% | rub | dryness meter 100% (rub distance over fur) | - | towel scrunch, then fur puffs up in three squash-stretch stages, fluff dust, warm glow / towel rub, dryer whirr, "poof" per stage / light | "Dry the fur!" |
| Patch | bandage | drag onto the glowing sore spot | dropped within 36 px of the spot | snaps if within 48 px | bandage snap with a star, pet tests the paw and trots / stick + happy sound / thud | "Fix the sore paw!" |
| Feed | food bowl (or carrot, fish, seeds by species) | drag to the pet's mouth | dropped within 60 px of the mouth | - | 4 munch bites with crumbs, belly rounds, lick / crunch, gulp, sigh / tap per bite | "Time to eat!" |
| Look | 3 look cards | tap a card | 1 tap | after 6 s idle the hint suggests the middle card, never auto-picks | item flies on, spin, star burst, pose, polaroid / sparkle sting / success | "Pick a look!" |
| Adopt | family | tap the family or the pet | 1 tap | auto after 3 s idle (the moment must never stall a session) | adoption cinematic §A3 / sting + species sound / success | "Find a home!" |

Rules that apply to every step:

- **No wrong input.** Rubbing outside the dirt, tapping the wrong thing, dropping a tool off target: the pet
  reacts playfully (a giggle, a look), nothing is lost, no red X.
- **Hint hand** appears at 4 s idle over the best target (the largest remaining dirt cluster, the nearest burr),
  with a dotted line from the tool to the target (guidance flows from the player's tool to the goal).
- **Step strip** (HUD top centre) shows the recipe's steps as small icon chips with a word under the current one;
  done steps become checks. It tells the player how many steps are left in this pet.
- **Pet reactions** run during every step (§B7.3): the pet is never still.
- **Tap the pet** at any time outside a tap step: it does a cute reaction (giggle, ear wiggle). This is the
  "toy" layer for idle fingers.

## B5. Content: 40 pets in 8 places

Recipe columns: F free, M mud (or the place's dirt), B burrs (or the place's prickles), S shampoo, R rinse,
D dry/fluff, P patch, E eat, L look, A adopt. "New" marks the pet that teaches a step or a place twist.

### B5.1 Steps unlock order

| Pet # | New step taught | Recipe |
|---|---|---|
| 1 | Free, Mud, Rinse, Look, Adopt | F M R L A |
| 2 | Fluff | F M R D L A |
| 3 | Burrs | F M B R D L A |
| 4 | Shampoo | F M B S R D L A |
| 5 | Feed | F M S R D E L A |
| 6 | Patch | F M B S R D P E L A (the first full pet) |
| 7+ | (place twists) | 6 to 9 steps, chosen per pet so neighbours differ |

### B5.2 Roster

| # | Place | Pet (name, species) | Where found (Free) | Dirt and twist | Recipe | Signature reaction | Food |
|---|---|---|---|---|---|---|---|
| 1 | Rainy Street | Biscuit, beagle puppy | soggy cardboard box | brown mud | F M R L A | howl-yip, tail wag | kibble |
| 2 | Rainy Street | Mochi, white kitten | under a parked car | oily grey mud | F M R D L A | tail puff, purr | fish |
| 3 | Rainy Street | Clover, lop bunny | thorny hedge | mud + 3 burrs | F M B R D L A | foot thump | carrot |
| 4 | Rainy Street | Pepper, tabby cat | top of a garden fence | mud + 4 burrs | F M B S R D L A | slow blink | fish |
| 5 | Rainy Street | Waffles, corgi | stuck in a pothole puddle | deep mud | F M S R D E L A | butt wiggle | kibble |
| 6 | Farm Puddle | Truffle, piglet | pig-sty fence gap | thick farm mud (two layers) | F M B S R D P E L A | happy oink, roll | apple |
| 7 | Farm Puddle | Pip, duckling | tangled in pond weed | pond slime | F M S R D L A | flap and peep | seeds |
| 8 | Farm Puddle | Cotton, lamb | under a hay bale | mud + burrs; wool puffs 3x at Fluff (new twist: extra-fluffy) | F M B S R D E L A | hop on the spot | grass |
| 9 | Farm Puddle | Nugget, chick | in a tipped bucket | feather mud; tiny, zoomed camera | F M R D E L A | cheep, flutter | seeds |
| 10 | Farm Puddle | Barley, calf | stuck in a mud pit (2 taps to free) | mud + sore leg | F M S R D P E L A | lick the camera | milk bottle |
| 11 | Snowy Park | Frost, husky pup | under a snow-covered bench | frost and slush instead of mud (new twist: ice cracks under the finger) | F M S R D L A | howl | kibble |
| 12 | Snowy Park | Snowball, white kitten in a scarf | inside a snowman's hat | frost + tangled scarf (Burrs = untangle knots) | F M B R D E L A | paw at snowflakes | fish |
| 13 | Snowy Park | Ember, fox cub | in a hollow log (2 taps) | frost + burrs + sore paw | F M B S R D P E L A | pounce in place | berries |
| 14 | Snowy Park | Puddin, guinea pig | in a mitten on the path | slush | F M S R D E L A | popcorn jump | lettuce |
| 15 | Snowy Park | Comet, reindeer calf (fawn with antler nubs) | caught in fairy lights (Burrs = lights) | frost | F M B S R D L A | nose glow | moss |
| 16 | Beach | Shelly, sea turtle | tangled in a fishing net (new twist: tap net knots) | sand + tar spots | F M B R E L A | slow blink | lettuce |
| 17 | Beach | Bubbles, seal pup | stuck between rocks | sand + oil | F M S R D E L A | clap flippers | fish |
| 18 | Beach | Coco, beach dog (terrier) | buried in sand to the neck | sand (rubs off as falling grains) | F M B S R D P E L A | dig wildly | kibble |
| 19 | Beach | Pinchy, hermit crab | in a plastic cup (Free = lift the cup) | sand, shell polish instead of fluff (Fluff = shine) | F M S R D L A | claw wave | seaweed |
| 20 | Beach | Sunny, parrot | tangled kite string (Burrs = string) | sticky ice cream | F M B S R D E L A | whistle tune | seeds |
| 21 | Forest | Bramble, hedgehog | curled in a leaf pile (Free = leaves blow away on tap) | mud + thorns (spines are not dirt; thorns sit between them) | F M B R D E L A | uncurl stretch | berries |
| 22 | Forest | Dot, fawn | caught in brambles (2 taps) | mud + sore leg | F M B S R D P E L A | ear twitch | moss |
| 23 | Forest | Hoot, owlet | fallen from a nest (Free = lift onto a branch) | mud + twigs | F M B R D E L A | head swivel | berries |
| 24 | Forest | Acorn, squirrel | stuck in a sap puddle | sticky sap (new twist: stretchy goo strings when rubbed) | F M S R D E L A | cheek-stuff | acorn |
| 25 | Forest | Maple, red panda | in a hollow tree | mud + leaves | F M B S R D P E L A | stand up tall | bamboo |
| 26 | City Alley | Biscotti, pug | in a recycling bin | paint splashes in 3 colours (new twist: each colour rubs off with its own colour of drips) | F M S R D L A | snort | kibble |
| 27 | City Alley | Kiwi, budgie | on a power line (Free = tap the ladder up) | soot | F M R D E L A | head bob | seeds |
| 28 | City Alley | Peanut, hamster | in a lost lunchbox | crumbs + jam | F M B S R D E L A | wheel run in place | sunflower seed |
| 29 | City Alley | Domino, Dalmatian pup | under scaffolding | paint + dust (spots stay: they are fur, not dirt) | F M S R D P E L A | chase own tail | kibble |
| 30 | City Alley | Tux, tuxedo cat | in a drainpipe | soot + cobwebs (Burrs = cobwebs) | F M B S R D E L A | knead paws | fish |
| 31 | Night Fair | Bandit, raccoon kit | in a popcorn cart | caramel corn stickiness | F M B S R D E L A | wash hands | popcorn |
| 32 | Night Fair | Bao, panda cub | under a fallen balloon arch | candy floss (new twist: pulls in fluffy strands) | F M B S R D L A | roll over | bamboo |
| 33 | Night Fair | Gumdrop, koala | on a carousel pole | glitter paint (rubbing leaves a short glitter trail) | F M S R D E L A | sleepy hug | leaves |
| 34 | Night Fair | Rocket, ferret | in a prize claw machine (Free = 2 taps on the lever) | soda stains | F M B S R D P E L A | weasel war dance | egg |
| 35 | Night Fair | Lantern, firefly-glow kitten (glow-tip tail) | in a lantern box | soot, the tail glows brighter as she gets clean | F M S R D E L A | tail light | fish |
| 36 | Candy Hills | Sprinkle, unicorn foal | stuck in a marshmallow bog (2 taps) | sticky slime (pink) | F M B S R D E L A | horn sparkle | sugar cube |
| 37 | Candy Hills | Ember Jr, baby dragon | in a gingerbread oven | chocolate smudges | F M S R D P E L A | tiny flame puff (a warm glow, safe) | cookie |
| 38 | Candy Hills | Taffy, poodle pup | wrapped in taffy (Burrs = taffy knots) | caramel | F M B S R D E L A | prance | biscuit |
| 39 | Candy Hills | Crumble, hedgehog kitten-like "cupcake cat" | in a cupcake wrapper | frosting | F M S R D E L A | pop out of the wrapper | fish |
| 40 | Candy Hills | Princess, kitten with a tiny crown (finale) | locked in a candy tower (3 taps) | every dirt type in stripes (mud, frost, paint, slime) | F M B S R D P E L A | royal wave, crown sparkle | cake |

Names stay the same in every language (they are names). Species words in goal lines are localized.

### B5.3 Golden pets

- About 1 in 8 pets is rolled golden on first play (seeded by the day and the pet number, so it differs by day
  but replays stay the same that day). A golden pet's clean fur has a moving gold shimmer, its sticker a gold
  frame, its adoption adds a gold fanfare and +1 gift-box segment.
- Pets 1 and 2 are never golden (the tutorial stays plain). Pet 3 is golden on day 1 for every new player, to
  show the rare reward early.

### B5.4 Looks (the glow-up wardrobe)

48 items in 6 families: bows (8), collars (8), hats (8: beret, crown, beanie, flower crown, party hat, sun hat,
santa hat, tiara), sweaters/coats (8), glasses (8), extras (8: bandana, cape, wings, scarf, necklace, tutu,
backpack, flower). Each place offers its 6 themed items at the start; 18 more unlock from gift boxes and album
milestones. Each pet offers 3 cards: one themed, one recently unlocked (if any, marked NEW), one random. Items
are drawn per body size (small, medium, large) and anchored to the rig's head, neck or body bone.

## B6. Progression, rewards and economy

There is no currency and no shop (theme rows, §B2). Every reward is a thing the player can see.

| Reward | When | What it gives |
|---|---|---|
| Sticker | every adoption | the album slot fills with the pet in its chosen look |
| Place complete | every 5 pets | Happy Town house lights up, group photo, next place opens |
| Gift box | play time: first at 60 s of active play, then every 120 s; a golden pet adds a segment | 1 look item (NEW badge in the next look cards) |
| Album milestones | 10, 20, 30, 40 pets | a yard toy in Happy Town (ball, paddling pool, swing, bubble machine) + 2 looks + a share pill |
| Letters | day 1+ after an adoption | a photo of a pet in its new home, saved to its album page |
| Today's stray | once a day | a "Daily" stamp on that sticker + 1 gift-box segment |
| Replays | any time from the album ("Visit") | play a rescued pet again with a new look; no new sticker |

After pet 40: endless "Rescue more" mode cycles the 40 pets with random dirt, look and place mixes, keeps gift
boxes, letters and today's stray running, while updates add places (§B12.4).

### B6.1 Difficulty and pacing table

| Minute | Pet | Place | New thing |
|---|---|---|---|
| 0:00 | 1 | Rainy Street | free, mud, rinse, look, adopt |
| 0:23 | 2 | Rainy Street | fluff |
| 0:48 | 3 | Rainy Street | burrs; golden pet (day 1) |
| 1:30 | 4 | Rainy Street | shampoo |
| 2:20 | 5 | Rainy Street | feed |
| 3:10 | place complete | | first Happy Town house, gift box 1 |
| 3:30 | 6 | Farm Puddle | patch (first full pet), two-layer mud |
| 4:30 | 8 | Farm Puddle | extra-fluffy wool |
| 7:00 | 11 | Snowy Park | frost with ice cracks |
| 10:30 | 16 | Beach | net knots, sand grains |
| 14:00 | 21 | Forest | sap goo strings |
| 17:30 | 26 | City Alley | 3-colour paint |
| 21:00 | 31 | Night Fair | candy floss, glitter |
| 25:00 | 36 | Candy Hills | slime, finale princess at 40 |

## B7. Art direction

### B7.1 Style and palette

- **Style:** painted storybook sticker art: soft painted shading, thick warm-brown outline (3 px at 720 wide),
  rim light on every character, gentle texture on fur. Kawaii proportions (head about 45% of body height), big
  glossy eyes with two highlights.
- **Mood arc per pet:** cold start palette (desaturated blue-grey, sat 25%) shifts to warm finish palette (sat
  85%, golden light) as steps complete, driven by one 0-1 "happiness" value that tints the background, the light
  and the rain amount. This shift is the game's signature.
- **Palette per place** (finish state): Rainy Street teal and sunflower; Farm Puddle grass green and barn red;
  Snowy Park ice blue and berry red; Beach turquoise and sand; Forest moss and amber; City Alley brick and mural
  colours; Night Fair indigo and lantern gold; Candy Hills pink, mint and cream.
- **Mud and dirt** are rich, wet and readable (darker values, glossy highlights) so the before/after contrast is
  strong on a small screen; every dirt type has its own colour and highlight.
- Comfort (owner's eyes, "silau"): no white flashes, light glows only up to a set brightness (§B14 `fx.glowMax`),
  bloom-like glow drawn as soft additive sprites capped at 0.35 alpha.

### B7.2 Assets

| Asset | Count | Notes |
|---|---|---|
| Pet "clean" body parts (layered for the rig) | 40 pets x ~9 parts | generated with `generate_image`, cleaned and split; one reference sheet per pet |
| Pet "dirty" overlays | 40 x 1-3 layers | generated from the clean pet as reference (lesson from Rub It Away: "after" and "before" must be the same animal) |
| Wet-flat and fluffy fur variants | 40 x 2 | for the Fluff stages |
| Place backgrounds | 8 x 4 parallax layers x 2 moods (cold, warm) | warm/cold are cross-faded |
| Obstacles (Free) | 40 | box, car, hedge... |
| Families | 6 designs, layered rig | §B7.4 |
| Looks | 48 items x 3 sizes | |
| Tools | sponge, shampoo, shower, towel, dryer, bandage, 10 foods | |
| UI atlas | icons, pills, cards, ribbons | §B10 |
| Happy Town | street, 8 houses (dark/lit), yard toys | |

All packed into WebP atlases per place, loaded per place (§C1).

### B7.3 Characters are never passive

Every pet has, at all times: breathing (body scale 1.0-1.02, 2.2 s), blinks (2-6 s random), ear and tail idle
(sine with jitter), eye look-at (the finger while touching, else the next target or the camera), and a mood
layer (shiver while cold, wag/purr while happy). Reactions per event: tickle giggle during rub, flinch then
relax on water, relief wiggle per burr, sniff at the tool when it appears, munch, pose, run, hug. Families idle
too (sway, blink, child bounces) and react (gasp, point, hug, wave). Background life: birds, butterflies, a
passing bicycle, swaying trees, rain ripples, a cat watching from a window.

### B7.4 Rigs (2D cut-out, anatomy-based)

- **Families (humans), per the owner's rule:** pelvis root; spine in 3 bones; neck; head with jaw; clavicle,
  shoulder, elbow with a forearm twist sprite swap, wrist, hand with a thumb (2 joints) and a mitten finger bend;
  hip, knee, ankle, toe. Joint limits: elbow 0-145 degrees (one way), knee 0-140 (one way), neck +-40, spine
  bend +-25 per bone, wrist +-60, ankle -20/+40. Mesh-warp skinning at elbows and knees with overlap sprites so
  joints never pinch.
- **Pets (quadrupeds and birds), the same principle for animal anatomy:** pelvis root, spine 3 bones, neck 2,
  head, jaw, ears 2 bones each, tail chain 3-5 bones (spring physics), front legs shoulder/elbow/wrist/paw, back
  legs hip/knee/hock/paw, each with one-way hinge limits matching the animal (elbow bends back, hock forward).
  Birds: wings with shoulder/elbow/wrist, feather fan sprites. Fur boundary is a soft-edged mesh so the Fluff
  stages scale the silhouette smoothly.
- **Stress poses checked before any pet ships:** curl, stretch, sit, stand up on back legs, jump (hug), shake,
  lift a sore paw, eat (head down), look over the shoulder. Rendered as a contact sheet and checked for
  self-intersection and for looks items (hats, sweaters) clipping through ears or body.

### B7.5 Camera

- 2D camera with zoom 1.0 (whole scene) to 1.3 (close work). It frames the pet's body plus a 15% margin, never
  lets the pet go under the HUD bars (safe frame = screen minus top 112 px and bottom 88 px).
- Moves are eased (cubic in-out, 300-600 ms); small trauma shake only on big pops (amplitude <= 4 px, 150 ms),
  never during rubbing (the finger must stay 1:1 with the dirt under it).
- During a beat the camera never moves the touch mapping: rubbing during a beat still cleans exactly under the
  finger (owner complaint "1:1 controls").

### B7.6 Lighting and post (2D)

- Per place: a sun/light direction driving a soft gradient overlay, rim-light sprites on characters, and a god-ray
  sprite that grows with happiness. Soft drop shadows under pets and families (blurred ellipse, multiply).
- Colour grading per mood: a LUT-like canvas filter replaced by a pre-tinted overlay (cheap) that cross-fades
  from cold to warm.
- Vignette: soft, 0.18 max, warm-tinted; letterbox bars only in beats.
- Glow: additive sprites for sparkles and the sun beam, capped (§B7.1).

## B8. VFX, cinematic beats and feel

### B8.1 Effect catalogue (pooled; counts are the high tier, mid = 60%, low = 35%)

| Effect | Trigger | Layers | Max particles | Life |
|---|---|---|---|---|
| Mud flakes | rub on mud | chunk sprites (6 shapes) flung along stroke + spin + gravity | 40 | 0.6 s |
| Smear trail | rub | ribbon along the last 12 finger points, wet sheen, fades | 1 ribbon | 0.4 s |
| Dirt puff | rub, 3-5/s | soft puff sprite, scale up, fade | 12 | 0.5 s |
| Shine sweep | coverage +10% | diagonal highlight sweeps across the revealed fur | 1 | 0.5 s |
| Sparkle wipe | auto-finish | 20 twinkles over the last specks + a glint ring | 24 | 0.7 s |
| Burr pop | tap burr | pop ring (expand 0-40 px), burr spin-off, 3 star sparkles | 8 | 0.5 s |
| Foam | shampoo rub | foam blobs that stack on a grid, wobble on touch | 60 blobs (persistent) | - |
| Floating bubbles | shampoo | iridescent bubbles rise, pop with a ring | 16 | 1.5 s |
| Water spray | rinse | streak sprites in a cone, splash ring at the floor, drip drops, rainbow arc sprite | 50 | 0.5 s |
| Fluff dust | fluff | soft fluff tufts drift up | 20 | 1.0 s |
| Puff stage | fluff 33/66/100% | silhouette squash-stretch + radial soft burst | 1 burst | 0.3 s |
| Bandage star | patch | star pop + small heart | 4 | 0.4 s |
| Crumbs | feed | crumb sprites per bite | 8 | 0.5 s |
| Look sparkle | look | spin trail + star burst + light rays (rotating, alpha <= 0.3) | 24 | 0.8 s |
| Heart shockwave | adopt | ring + 6 floating hearts | 7 | 1.0 s |
| Confetti | adopt | paper pieces in the place palette, flutter physics | 24 | 1.6 s |
| Sticker flight | adopt | sticker sprite on an arc with a trail of 8 twinkles | 9 | 0.7 s |
| Gold shimmer | golden pet | moving gradient band across the fur + gold motes | 12 | loop |
| Weather | always | rain streaks (cold), drizzle, sun motes (warm), snow (Snowy Park), sea spray (Beach), fireflies (Night Fair), sugar dust (Candy Hills) | 40 | loop |
| Page-turn wipe | place change | full-screen page curl mask | - | 0.8 s |

Every interaction gets at least three layers (motion of the thing, particles, sound) plus a pet reaction
(owner complaint "layered effects").

### B8.2 Feel

- Squash and stretch on every pop, land and hop (scale 1.15 x 0.88, back over 180 ms with overshoot).
- Hit-stop 60 ms on the last burr pop and on the bandage snap.
- Rub response: dirt clears in the same frame as the touch (no lag); the cleared brush is 44 px at 360 wide,
  with a soft edge.
- Progress is always visible: step strip ring, the pet's look changing, the world warming.

### B8.3 Cinematic beats (priority queue, cooldown 8 s between low-priority beats, 0.6-2 s each, never block
input)

| Beat | Priority | Length | Camera | Extras |
|---|---|---|---|---|
| First reveal of the session | 2 | 1.0 s | zoom +5%, 0.6x slow 0.3 s | warm vignette, chime |
| Adoption | 3 | 2.0 s (inside the 3.5 s sequence) | zoom 1.15 on the hug, letterbox 6% | heart wave, confetti, sting |
| Golden pet reveal (end of mud step) | 4 | 1.5 s | zoom +8% | gold shimmer, fanfare |
| Place complete | 5 | 2.0 s | pull back to whole place | banner, group photo |
| Album milestone (10/20/30/40) | 5 | 1.5 s | ALBUM button punch-in | sticker rain |
| New step first time | 1 | 0.6 s | small push-in on the tool | sparkle on the tool |

Beats are skipped in reduced-motion mode (only the VFX and sound stay).

## B9. Audio

| Layer | Content | Mix |
|---|---|---|
| Music | one warm acoustic loop per place (ukulele, glockenspiel, soft piano; 70-90 BPM; 60-90 s loops), plus a Happy Town theme; `generate_music`. The cold start of each pet uses a filtered (low-pass) version that opens up as happiness rises | -14 LUFS target on phone speaker; must stay audible under SFX (owner complaint) |
| Ambience | rain (cold) to birds (warm), per place: farm, wind and bells, waves, forest, city, fair crowd hum, candy chimes | -24 LUFS, cross-fades with happiness |
| SFX | squelch loop (speed-pitched), flake crackle, pop (pitch steps), foam squish, bubble pops, shower hiss, drips, towel, dryer whirr, puff "poof", bandage stick, munch x 3, look sparkle, adoption sting, golden fanfare, sticker whoosh/tick, UI tap, card slide, page turn, letter unfold | each with 2-4 variations and +-5% random pitch |
| Pet voices | species sounds (bark, meow, squeak, oink, quack, bleat, cheep, moo, chuff, squeal, whistle) for sad, happy and reaction moods; no words | ducked under the sting |
| Families | wordless hums and "aww", gasps, laughs | |
| Ducking | music -6 dB during beats and the adoption sting | |
| Settings | Music on/off, Sounds on/off, Haptics on/off, Reduce motion | saved |

Sound starts only after the first touch (browser rule); the first tap already plays the box pop, so the first
sound is the reward.

Haptics: `lib.haptics.play('tap' | 'thud' | 'success')` on pops, snaps and adoption; light pulses while rubbing.
Optional, never relied on (playbook: no effect on mobile web).

## B10. UI and HUD

### B10.1 Grid (reference 360 x 780 CSS px; one 8 px grid; checked at 360x640, 360x780, 390x844, 430x932,
768x1024)

| Element | Position (CSS px) | Size | Content and label |
|---|---|---|---|
| Safe margins | 16 left/right, 16 + safe-area-inset top/bottom | - | - |
| HOME button | top 16, left 16 | 48 x 48 pill, icon 24 + label 10 px under icon inside the pill (two-line cell 48 x 56 if the label needs it; all three top buttons share the height) | house icon, "Home" |
| Step strip | top 16, centred | height 48, chips 24 with 8 gaps; current chip 32 with its word below in the pill | icons + current step word ("Mud") |
| ALBUM button | top 16, right 16 | same pill as HOME | book icon, "0/40" count over "Album" |
| Goal line | top 80 (16 + 48 + 16), centred | height 32 pill, max width 328, text 15 px bold, shrinks to 13 px before wrapping | "Rub the mud off!" |
| Play area (safe frame) | 112 to 692 | 580 tall | pet, tools, effects; no HUD element enters it |
| Bottom bar | bottom 16 | height 56 | left: SETTINGS (gear, "Settings"); centre: GIFT (box with fill ring, "Gift"); right: HINT (bulb, "Hint") |
| Look cards | above the bottom bar, 3 cards of 96 x 112, gaps 16, centred | | item picture + 1-word label |
| Share pill | under the "Adopted!" ribbon, centred | 48 tall | share icon + "Show a friend!" |
| NEXT PET card | right edge, vertical centre of the play area | 120 x 72 | silhouette + "Next: a kitten!" |

Rules: one pill height (48) for every button and pill; icons 24 px; numbers in one tabular font size; >= 8 px
inner padding measured inside every control; labels centred; button columns on the 16 px margin; no world
bubble or pointer ever under the HUD (owner rules: HUD grid, labels).

### B10.2 Screens and flow

```
first frame -> Pet 1 (play) -> adoption -> next pet ... -> place complete card -> NEXT (next place)
                                                                               -> HOME (Happy Town)
HOME (any time) -> Happy Town -> tap a dark house's "Next" / today's stray / a pet / mailbox / ALBUM / Settings
ALBUM -> sticker -> before/after polaroid -> SHARE / VISIT (replay)
SETTINGS (panel over play, game paused): Music, Sounds, Haptics, Reduce motion, Language (auto, can override), Replay tutorial
```

No title screen, no loading screen after the first frame (places stream in behind play; if a place is not ready
when NEXT is tapped, the page-turn wipe waits with a paw-print spinner and a "Loading" label, max 1 s target).

### B10.3 Typography and style

- One rounded display font (subset per language, glyph coverage checked for every string incl. French œ ’ and
  Arabic shaping), sizes: 22 (banners), 15 (goal line), 12 (labels), 10 (sub-labels). Cream pills with a warm
  brown outline and a soft drop shadow, matching the stickers; no generic web buttons.
- Panels fit their content (no empty space under short lists).

### B10.4 FTUE: interactive spotlight

| Step | Target (cutout) | Hint (one sentence) | Advances when |
|---|---|---|---|
| 1 | the box with Biscuit | "Tap to help him!" | box tapped |
| 2 | Biscuit's muddy body | "Rub the mud off!" + rubbing hand | mud >= 92% |
| 3 | the shower | "Drag the water over him!" + drag hand from shower to pet | rinse done |
| 4 | the three look cards | "Pick a look!" | a card tapped |
| 5 | the family | "Tap to find him a home!" | adoption |
| 6 (pet 2) | the NEXT PET card / next pet | "Next pet!" | pet 2 starts |
| first time of each new step (pets 2-6) | the tool and the pet | that step's goal line | step done |
| first place complete | HOME | "See your Happy Town!" (soft, not forced; dismisses itself after 4 s) | tapped or timeout |

Spotlight: screen dims to 55% except a soft rounded cutout (target bounds + 16 px, feathered 12 px) that follows
moving targets every frame and stays inside the safe area. "Skip" pill top right under ALBUM (48 tall, "Skip").
Steps already done are skipped; the finished tutorial is saved (`tutorialDone`) and never repeats; "Replay
tutorial" in Settings. The spotlight never blocks input on the target.

## B11. Localization

- Languages at launch: **en, id, es, ar, fr** (Astrocade's curated five, mandatory at M3) plus **hi, vi, bn**
  (house set). Device language picks the default; Settings can override.
- Arabic: full right-to-left layout mirror of the HUD (HOME right, ALBUM left), step strip order mirrored, text
  shaping checked; pets and scenes do not mirror.
- Every string fits at 360x640 in every language: goal lines shrink from 15 to 13 px, then wrap to 2 lines only in
  the goal pill (which grows to 48). Longest-language crops at 2x for every control.
- Listing title and description in English only (CLAUDE.md, lesson 68).

Key strings (sample; the full table goes in `strings.js`):

| Key | en | id | es | ar | fr |
|---|---|---|---|---|---|
| goal.free.dog | Help the puppy! | Tolong anak anjingnya! | ¡Ayuda al cachorro! | ساعد الجرو! | Aide le chiot ! |
| goal.mud | Rub the mud off! | Gosok lumpurnya! | ¡Frota el barro! | امسح الطين! | Frotte la boue ! |
| goal.burrs | Pull the burrs! | Cabut durinya! | ¡Quita los abrojos! | انزع الأشواك! | Enlève les épines ! |
| goal.shampoo | Add some bubbles! | Kasih sabun! | ¡Pon espuma! | أضف الرغوة! | Fais de la mousse ! |
| goal.rinse | Rinse with water! | Bilas dengan air! | ¡Enjuaga con agua! | اشطفه بالماء! | Rince à l’eau ! |
| goal.fluff | Dry the fur! | Keringkan bulunya! | ¡Seca el pelo! | جفف الفرو! | Sèche les poils ! |
| goal.patch | Fix the sore paw! | Obati kakinya! | ¡Cura la patita! | عالج المخلب! | Soigne la patte ! |
| goal.feed | Time to eat! | Waktunya makan! | ¡A comer! | وقت الأكل! | À table ! |
| goal.look | Pick a look! | Pilih gaya! | ¡Elige un look! | اختر إطلالة! | Choisis un look ! |
| goal.adopt | Find a home! | Carikan rumah! | ¡Busca un hogar! | جد له بيتاً! | Trouve un foyer ! |
| ui.adopted | Adopted! | Diadopsi! | ¡Adoptado! | تم التبني! | Adopté ! |
| ui.share | Show a friend! | Tunjukkan teman! | ¡Enséñalo! | أرِ صديقاً! | Montre-le ! |
| ui.home / album / gift / hint / settings / skip | Home / Album / Gift / Hint / Settings / Skip | Rumah / Album / Hadiah / Petunjuk / Atur / Lewati | Inicio / Álbum / Regalo / Pista / Ajustes / Saltar | الرئيسية / الألبوم / هدية / تلميح / الإعدادات / تخطٍّ | Accueil / Album / Cadeau / Indice / Réglages / Passer |

Native-speaker review of id and ar strings before publish (id by Larisha's team reading; ar by a fluent check).

## B12. Astrocade distribution

### B12.1 Listing (English, saved with `save_draft`)

- **Title:** Muddy Pet Rescue
- **Description (draft, 127 characters):** "Rub off the mud, rinse, fluff and dress up 40 sad strays, then watch each
  one hug its new family. A cozy one-finger pet rescue!" Verb chain first, unique, no brand or workflow words.
- **Cover (advice for Larisha only; she makes and sets it):** 2:3, a muddy puppy split down the middle (left
  half muddy and sad in the rain, right half fluffy, clean, wearing a bow, in sunshine), a finger mid-rub on the
  line, the title in thick outlined letters in the top 25-30%, bright and warm. The game's first 2 s show the
  same puppy and the same rub (playbook §2.4).

### B12.2 Platform integration

- `lib.*` called directly, no wrappers: `lib.getUserGameState` / `lib.saveUserGameState` (save on every
  adoption, look pick, letter open, settings change; debounced 1 s), `lib.share({title, text})` with no image
  (house rule), `lib.haptics.play(...)`, `lib.showGameParameters()` with `game_config.json` (pets per place,
  thresholds, effect tier), `lib.getAsset` for packed assets, `lib.log` only for real errors.
- No leaderboard (theme rows). Touch handlers never stop propagation (the host must see the gesture).
- No external network requests; all assets bundled.

### B12.3 Save data (versioned)

```
{ v: 1, tutorialDone, pet: <index of the current pet>, step, adopted: [{id, look, golden, daily, day}],
  looksUnlocked: [ids], gift: {segments, playMs}, letters: {pending: [ids], opened: [ids]},
  today: {date, petId, done}, prefs: {music, sounds, haptics, reduceMotion, lang}, firstDay, lastDay }
```

Migration function per version, tested (§C3). A broken or empty save starts a fresh game, never a crash.

### B12.4 Launch and live plan

| When | Action |
|---|---|
| Launch | Draft, coordinator review, first publish (manual review queue). One family release that day, within the 2-per-day quota, spaced from other cozy launches |
| First 48 h | Read Studio Analytics per bucket after 24 h: significant %, median, p75, first interaction, 0-interaction rate, FPS. One bundled fix if a bucket drops (PDF checklist), then publish once |
| Day 3-4, 6-7, 9-10 ... up to day 30 | Update with a new place (5 pets) each time, inside the 3-day update-boost half-life; the cover can get a "NEW" badge (Larisha's call) |
| Languages | All five curated languages from launch; check row presence for en, id, es, ar, fr, pt with `tools/row-language-check.js` after each publish |

## B13. Analytics targets (session buckets)

| Metric (Studio Analytics) | Gate (must) | Target |
|---|---|---|
| Time to first interaction | < 3 s | < 1.5 s |
| 0-interaction plays | < 8% | < 4% |
| Significant plays (>= 30 s) | >= 80% | >= 88% |
| Median session (p50) | >= 40 s | >= 90 s |
| p75 | >= 75 s | >= 3:00 |
| Sessions > 5 min | - | >= 15% |
| Shares per 1,000 plays | - | >= 20 |
| Median FPS | Optimal (40+) | 60 |
| Day-1 return | - | above the platform prior (18%) |

## B14. Tuning values (`config.js`, `window.CONFIG`; each with value, min, max, step)

| Key | Value | Min | Max | Step | Note |
|---|---|---|---|---|---|
| `step.mud.clearPct` | 92 | 80 | 99 | 1 | coverage that completes the step |
| `step.mud.brushPx` | 44 | 24 | 80 | 2 | at 360 wide |
| `step.shampoo.foamPct` | 85 | 60 | 98 | 1 | |
| `step.rinse.leftPct` | 8 | 0 | 20 | 1 | |
| `step.fluff.rubPx` | 2400 | 800 | 6000 | 100 | rub distance for 100% dry |
| `step.patch.snapPx` | 48 | 24 | 96 | 4 | |
| `step.feed.snapPx` | 60 | 24 | 120 | 4 | |
| `hint.idleS` | 4 | 2 | 10 | 0.5 | |
| `adopt.autoS` | 3 | 1.5 | 8 | 0.5 | |
| `next.autoS` | 2.5 | 1 | 6 | 0.5 | auto-advance to the next pet |
| `golden.chance` | 0.125 | 0 | 0.5 | 0.025 | |
| `gift.firstS` / `gift.everyS` | 60 / 120 | 20 / 40 | 300 / 600 | 10 | |
| `fx.tier` | auto | low | high | - | adaptive §C1 |
| `fx.glowMax` | 0.35 | 0.1 | 0.6 | 0.05 | comfort cap |
| `cam.shakeMaxPx` | 4 | 0 | 10 | 1 | |
| `beat.cooldownS` | 8 | 2 | 30 | 1 | |
| `audio.musicDb` / `sfxDb` | -14 / -10 | -30 | 0 | 1 | |
| `seed` | 1 | - | - | - | gameplay randomness through seeded `rng()`, never `Math.random` |

`game_config.json` exposes the player-safe subset to `lib.showGameParameters`.

---

# Part C. Production

## C1. Performance and load budget

| Budget | Target | How |
|---|---|---|
| First frame | <= 2 s on a mid-range phone over 4G (CLAUDE.md); download <= 10 s at 3 Mbps / 150 ms cache off (PDF) | boot bundle <= 600 KB: engine modules minified (~120 KB), Rainy Street atlas (pet 1 only, cold+warm background, ~300 KB WebP), UI atlas (~80 KB), font subset (~40 KB), no audio |
| After first frame | stream pets 2-5 of place 1, then audio (music ~400 KB per place at 64 kbps Opus/AAC, SFX sprite ~250 KB), then place 2 | lazy load queue by priority; never blocks input |
| Total download | <= 7 MB for all 8 places | per-place atlases ~600 KB each |
| Frame | 16.7 ms, never above 25 ms at p99 on 360x780 with 4x CPU throttle | below |
| Rub mask | half-resolution offscreen canvas per dirt layer; coverage tracked on a 32 x 32 cell grid updated by the brush, never `getImageData` on the full canvas per frame | |
| Draw | atlas sprites, one pass per layer, no per-frame allocations, particle pools sized from §B8.1 | |
| Memory | <= 150 MB; unload the atlas of a place two places back | |
| Adaptive quality | DPR cap 2 (1.5 on low tier); if the 2 s rolling average frame time > 20 ms, drop the FX tier (high, mid, low) and the weather density; raise again after 10 s under 14 ms | |
| Battery | pause the loop when the page is hidden | |

Measured with `tools/load-time.js` (4G, 4x CPU) and the FPS run at 360x780; reported with every build.

## C2. Code layout (Rub It Away's module pattern, plain JS modules, no framework)

`index.html`, `game.js` (`window.run(mode)`), `config.js`, `game_config.json`, `modules/`: `boot.js`
(first-frame loader), `assets.js` (atlas streaming), `steps.js` (the step machine and recipes), `rub.js`
(mask, coverage grid, brush; adapted from Rub It Away), `pets.js` (roster data, rigs, reactions), `rig.js`
(2D bones, limits, mesh warp), `fx.js` (pools, catalogue), `beats.js` (priority queue), `cam.js`, `town.js`
(Happy Town, album, letters), `ui.js` (HUD grid, cards, FTUE spotlight), `audio.js`, `save.js` (versioned,
migrations), `strings.js`, `rng.js`, `util.js`. Every public function has a doc comment and takes its
dependencies as arguments (unit-testable). Tests in `tests/`.

## C3. Test plan

### C3.1 Automated (every round)

| Test | Checks |
|---|---|
| `steps.test.mjs` | recipe order per pet, unlock order of steps (§B5.1), completion thresholds, auto-finish, idle hint timing, no-fail rule (wrong inputs never change state backwards) |
| `rub.test.mjs` | coverage grid math, brush stamp, layered dirt (two layers), 92% completion on synthetic strokes |
| `save.test.mjs` | round trip, migration v0 to v1, corrupt save to fresh start, golden roll seeded by day |
| `content.test.mjs` | 40 pets have every field, recipes valid, each look anchors to an existing bone, every string key exists in all 8 languages |
| `layout.js` (Playwright) | at 360x640, 360x780, 390x844, 430x932, 768x1024 and in ar: HUD on the 8 px grid, equal margins, shared heights, >= 8 px inner padding inside every control, no text clipping, nothing in the safe frame |
| `tools/astrocade-bundle-test.js` | first frame time, a touch reaches the game, no network calls, `feed.gpu` / `feed.pixels` |
| load and FPS | `tools/load-time.js` 4G 4x CPU; FPS run over a scripted pet at 360x780 |
| bot playtest (before publish only) | plays all 40 pets with scripted strokes, checks no stall, timings per pet against §B6.1 |

### C3.2 By eye (screenshots JPG, 360x780 full size + 2x crops of every control; en, id, ar, fr)

First frame (feed state), each step of pet 1, the FTUE steps, each new step's first time, the adoption beat at
0.0/1.1/2.0 s, place complete card, Happy Town (empty and with 3 houses lit), album (empty and partial), a letter,
today's stray, Settings, one pet per place, a golden pet, the stress-pose contact sheet for each pet and family,
and one screen from the real play flow of the uploaded draft (not only fixtures). Saved to
`production/qa/evidence/muddy-pet-rescue/` and `/mnt/project-files/muddy-pet-rescue/`.

### C3.3 Owner complaints checklist (every round, at 360x780, from `docs/owner-complaints-checklist.md`)

- [ ] Text on every icon, button, goal, pickup, guide and tutorial step
- [ ] Tidy HUD grid: 8 px, equal margins and gaps, shared heights, aligned centres
- [ ] Tidy text inside buttons: equal padding, centred, one font family, aligned icon and number columns
- [ ] Panels fit their content
- [ ] 1:1 controls, also during beats (the dirt clears exactly under the finger)
- [ ] Music audible on a phone speaker under the effects
- [ ] Layered effects on every interaction
- [ ] Cinematic key moments that never block input
- [ ] Active characters: pets, families and background never statues
- [ ] Guidance from the tool (the player) to the goal, never reversed
- [ ] FTUE spotlight, real-action advance, skippable, saved
- [ ] Fast first load, about 2 s
- [ ] Hero (the pet) always framed, never under the HUD
- [ ] No clipping: looks items vs ears, hugs, text
- [ ] Goal clear at first sight
- [ ] Checked on the real draft (pulled back and run)
- [ ] No glare: no white flashes, glow capped (her "silau" comment)

### C3.4 Pre-publish

Playbook §10 (16 items) and the PDF "before publish" list, every line a yes; the whole-team review (Creative,
Art, Retention, Audio, UX, QA) and the 10-category visual scorecard (`threejs-aaa-graphics-builder`, applied to
2D) at 10/10 before the coordinator publishes.

## C4. Milestones

| # | Build | Done when (each reviewed by the coordinator from screenshots before the next starts) |
|---|---|---|
| M0 | This GDD | coordinator review passed |
| M1 Core feel | Rainy Street pet 1 and 2 (free, mud, rinse, fluff, look, adopt) with final art for those two, the rub engine, step machine, HUD grid, FTUE, adoption beat, first-frame loader | interact < 1.5 s; pet 1 in 20-25 s; first frame <= 2 s on the 4G profile; 60 FPS profile; unit tests green; screenshots reviewed |
| M2 Vertical slice | All 10 steps, places 1-2 (10 pets), music and SFX, all VFX of §B8.1, beats queue, golden pets, gift box, save | every step juiced and labeled; layout tests green in en/ar; a 5-minute playtest hits the §B6.1 pacing within 20% |
| M3 Content complete | Places 3-8 (40 pets), 48 looks, Happy Town, album, letters, today's stray, 8 languages, endless mode | content test green; stress-pose sheets clean; every string fits in every language |
| M4 Polish and QA | perf pass, bug hunt, full bot playtest, owner complaints checklist, bundle test | every discipline says ready; scorecard 10/10 |
| M5 Ship | upload set via `tools/astrocade-upload-set.sh`, draft, coordinator review, first publish, `list_versions` check | published to the review queue; 48 h watch started (§B12.4) |

Estimated effort: M1 1 day, M2 2 days, M3 3-4 days (art is the long pole), M4 1 day.

## C5. Risks

| Risk | Answer |
|---|---|
| Fails the first-day test like Pet Smile Clinic (66% significant) | no tool picking, first reveal ~9 s, pet 2 by 23 s, 6 rewards in the first 60 s; measured on our own playtest before publish |
| Same-creator dedup with Rub It Away / Soap Carving | different hero (animals), different verb chain, different listing words; spaced release |
| Before/after pets do not match | generate dirty overlays from the clean pet; side-by-side review per pet |
| 40 pets of art takes too long | M2 proves the pipeline on 10 pets; places can ship as updates if needed (but launch keeps at least 20 pets) |
| Rig clipping with looks items | per-size anchors and stress-pose sheets with every item family |
| Glare from sparkles on a bright warm palette | glow cap and the no-white-flash rule, checked in screenshots |
| Kids misread "adopt" as buying | families are shown as homes, never prices; no money anywhere |
