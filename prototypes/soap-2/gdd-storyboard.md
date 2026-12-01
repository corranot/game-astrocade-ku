# Ice Chip Rescue, GDD and storyboard

Status: **plan approved by Larisha on 1 Dec 2026 (11:40 UTC)**, together with her request for this full GDD and
storyboard. Title: **Ice Chip Rescue** (the team's pick from `plan.md` §9). Written 1 Dec 2026 by the full team:
creative direction, game design, systems and economy, narrative, art direction, animation, technical art and VFX,
audio, UX and UI, localisation, retention and live ops, distribution and data, engineering, performance, QA.

This document replaces `plan.md` wherever the two differ. The base game is Soap Carving
(`prototypes/soap-carving/`, GDD `design/gdd/soap-carving.md`); the sequel is made with `remix_game` from it and keeps
its proven engine (`soap.js` mask and per-pixel paint, `fx.js`, `retain.js`, `sprites.js`, `ui.js`). Workflow words
(repo, tools, process) never reach the game, its title, description or comments (CLAUDE.md).

SEEN = measured; INFERRED = our reading; GUESS = a number we expect but cannot prove yet.

---

## 1. Vision

### 1.1 One line

Cute animals arrive frozen in blocks of ice. Chip the ice away along each friend with crunchy, satisfying strokes, warm
them until their colour floods back, dress them cosy, give them a hot cocoa bath, and watch your snowy village fill
with every friend you saved.

### 1.2 The feeling we sell

- **"Crunch!"**: the ASMR of Soap Carving, now ice: crisp chips, crack lines running ahead of the finger, a big
  chunk snapping off and bouncing on the snow.
- **"I saved them."**: a shivering friend with frosted eyelashes becomes a warm, wiggly, grateful friend because of
  the player's careful hands. The hug at the end is the payoff.
- **"Look at my village."**: every friend stays, has a name and a habit, and greets the player.

### 1.3 Pillars (every feature serves one; a feature that serves none is cut)

1. **Satisfying touch.** Every touch makes a sound, a particle and a visible change within one frame.
2. **Gentle rescue.** Nothing is ever lost or failed. The worst outcome is a funny "brr" and fewer stars.
3. **Every friend is someone.** 36 animals plus 14 rares, each with its own look, personality, thaw reaction,
   favourite item and village habit. No palette swaps.
4. **One more friend.** The next frozen friend is always already in view.
5. **Fast and light.** First playable frame within 2 s on a mid-range phone over 4G; 60 FPS target.

### 1.4 Hook against Soap Carving and the genre

| | Soap Carving | Carve genre (Woodturner, Wood Carver) | Rescue genre (Dog Pet Rescue, Rescue Paws) | **Ice Chip Rescue** |
|---|---|---|---|---|
| Verb | carve soap | carve wood | rub, wash, brush | **chip ice** (carve) |
| Why carve | a customer's shape | make an object | (no carving) | **free a living friend** |
| Payoff | soap fizzes in a bath | finished object | clean happy pet | **frozen grey friend turns warm and colourful, hugs you** |
| Collection | shelf of 12 soaps | none or a shop | shelter | **a village of named friends** |

SEEN (search 1 Dec): nobody carves animals out of ice; "ice carving" returns shaved-ice food games under 8.3K plays.

### 1.5 Audience and markets

Kids 6-10 and casual phone players. Languages: en, id, es, ar (right to left), fr, vi, hi, bn (Soap Carving's 8).
en and id first in every check, then es, ar, fr (the five languages with their own curated home rows).

### 1.6 Success measures (owner analytics + web and app reads, §15)

| Measure | Gate | Soap Carving (1 Dec dig) |
|---|---|---|
| p50 session | >= 90 s | 70 s |
| p75 session | >= 180 s | 140 s |
| Sessions past 5 min | >= 12% | 7.2% |
| Significant-play rate (> 40 s) | >= 75% | (not split) |
| Shares per 1,000 plays | >= 35 | 36.9 |
| Next-day return | above Soap Carving | (owner analytics) |
| First playable frame | <= 2 s, throttled 4G phone | 1.02-1.28 s |
| Plays | GUESS: 8K/day by day 3; 50K (Players' Choice floor) in 10-14 days | |

---

## 2. Core loop

### 2.1 Loops by time scale

| Scale | Loop |
|---|---|
| 1-3 s | drag: chips spray, crack, a chunk falls |
| 45-60 s | one friend: Chip, Warm, Dress, Cocoa; stars, coins, hug; it walks to the village |
| 5-6 min | one region of 6 friends; the sixth block holds two friends; a new village building |
| session (3-6 min target) | 3-6 friends, a village visit, the friend of the day, gift box, tasks |
| days | daily gift, friend of the day, a new region every 3-4 days |

### 2.2 One friend, step by step

| Step | Gesture | What the player sees | Done when | Time |
|---|---|---|---|---|
| Arrival | none | Tug the husky pulls a sled in with the block; the friend inside shivers and its eyes follow the finger | sled stops (1.2 s, skippable by touch) | 1.2 s |
| 1. Chip | drag one finger | ice outside the friend's outline breaks away in chips and chunks; inside the line the pick stops | >= `carveDone` (0.92) of the ice outside the line removed, or tap Done (shown at `carveCheck` 0.75); leftovers auto-trim | 20-30 s |
| 2. Warm | rub | a warm mitten; the thin frost skin left over the friend melts with steam and drips; colour washes back from the finger | mean frost <= `warmDone` (0.08), or Done at <= 0.35 or after 8 s | 8-12 s |
| 3. Dress | tap item, tap friend (or drag) | tray of 4 cosy items (scarf, hat, earmuffs, mittens, bows); the item pops onto its slot | Done after 1 item; auto 1.2 s after the 2nd | 5-10 s |
| 4. Cocoa | none (tap to skip) | the friend hops into a mug-shaped hot tub of cocoa, marshmallows bob; Gentle, Warm, Cosy bars, stars, coins, a hug to the screen | reveal 3.4 s, then Next with a countdown ring | 4-6 s |

Between Cocoa and the next Arrival, the next block is already on the sled at the left edge (pillar 4).

### 2.3 Session flow

First launch goes straight to friend 1 (no menu). Later launches open on the play screen with the next frozen friend,
the daily gift bubble if due, and the friend-of-the-day sled if due. The village is one tap away from every result.

### 2.4 Gentle outcomes (never a fail)

| What the player does | What happens |
|---|---|
| Fast slip inside the line | a tiny nick on the ice skin (never on the friend), the friend flinches "brr!" and squeezes its eyes; Gentle bar dips |
| Leaves ice outside the line and taps Done | auto-trim chips it away in 0.6 s with small chips; Gentle lowered by the share left |
| Rubs the wrong place | steam still puffs, nothing lost |
| Does nothing for `idleHand` (6 s) | the hand shows the gesture; the friend looks at the hand |
| Taps Next during the reveal | reveal skips to the end; coins still arrive |

---

## 3. Controls

| Action | Touch | Mouse / keyboard |
|---|---|---|
| Chip | drag one finger over the ice | drag with the mouse |
| Warm | rub over the friend | drag |
| Dress | tap an item, then tap the friend; or drag the item on | click, click; or drag |
| Remove an item | tap it on the friend | click it |
| Done (when shown) | tap the labelled Done button | click; Enter |
| Next / Share / Village / Back | tap the labelled button | click; Enter = Next, Esc = Back |
| Village scroll | drag sideways | drag or wheel |
| Tap a village friend | tap | click |
| Sound / Language | labelled buttons | click; M = sound |

1:1 rule: the pick tip sits exactly under the finger, 0 px offset, also during camera beats (screen to world through
the same transform as the paint). Touch targets >= 96x96 stage px (720x1280 stage) = 48 CSS px at 360 wide.

---

## 4. Characters and world

### 4.1 The world: Snowbell Valley

A soft, safe winter valley. A snowstorm froze the valley's animals in ice; they are fine, just stuck and cold
(no danger, no injury, nothing sad beyond shivering). The player runs the rescue cocoa hut at the village gate.
Each region is a part of the valley the storm reached; freeing all its friends lets the sun back into it.

### 4.2 The guide: Tug

**Tug**, a fluffy grey-and-white husky pup with one blue and one brown eye and a red scarf. Tug pulls every block in on
a wooden sled, sits beside the work, wags at chunks, howls a tiny "awoo!" at each rescue, and leads the freed friend
to the village. Tug is the hand in the FTUE (a paw shows the gesture) and the face on the share text. Tug never speaks
words; reactions are icon bubbles with a short label (owner rule: text on everything).

### 4.3 Character rules (art, animation, design)

- Every friend has: a silhouette that reads at 120 px tall; one signature feature (a shape, a pattern or a prop); a
  personality; a frozen pose (how it got stuck); a thaw reaction (its own 0.8 s gag); a favourite item (a bonus Cosy
  star when chosen); a village habit (what it does at home); a voice (pitch and shape of its blip).
- Frozen pose shows personality (the curious fox froze mid-pounce, the shy mole froze covering its eyes).
- Mood sheet per friend: frozen, shivering (eyes open, frost), happy, hug (arms or paws to the camera), plus the
  thaw-reaction pose. Painted 2D, same style sentence as Soap Carving (§7.1).
- No rig. Animation is sprite swaps plus transforms (squash-stretch, wobble, bob, ear and tail offset layers on 6 of
  the friends that have long ears or tails, drawn as a second cell). The anatomy rig rule applies to rigged
  characters; these are painted cut-outs, so the rule's no-clip and range checks become: items sit on authored slots
  and never cross the face.

### 4.4 Cast: 36 friends in 6 regions

Format: **Name, species**: personality. *Frozen*: pose. *Thaw*: reaction. *Loves*: item. *Village*: habit. *Voice*.

#### Region 1, Snowy Yard (morning, white and butter yellow). New: ice pick. Building: **Cocoa Hut**

1. **Pip, penguin chick**: brave and wobbly, first to try everything. *Frozen*: mid-waddle, flippers out for balance.
   *Thaw*: shakes like a wet dog, frost flies, falls on its bottom, laughs. *Loves*: red bobble hat. *Village*: slides
   on its belly down the little ramp, again and again. *Voice*: high "peep-peep".
2. **Biscuit, beagle puppy**: hungry and happy. *Frozen*: sniffing the ground, ears flopped forward. *Thaw*: sneezes a
   snowflake, wags so hard its whole body wiggles. *Loves*: bone-pattern scarf. *Village*: digs for treasure, finds a
   sock. *Voice*: "arf!".
3. **Mochi, white kitten**: proud, secretly cuddly. *Frozen*: mid-stretch, paw raised at a snowflake. *Thaw*: offended
   look, licks one paw, then purrs and rubs the screen. *Loves*: pink bow. *Village*: naps on the warm hut roof.
   *Voice*: "mrrp".
4. **Clover, lop-eared bunny**: shy and soft. *Frozen*: curled up, one ear covering its eyes. *Thaw*: peeks out from
   under the ear, then a happy binky (twisting hop). *Loves*: earmuffs. *Village*: nibbles a carrot behind the snowman.
   *Voice*: tiny "squeak".
5. **Puddles, duckling**: chatterbox. *Frozen*: beak wide open, mid-quack. *Thaw*: the quack finishes ("...ACK!"),
   startles itself. *Loves*: yellow rain boots. *Village*: follows anyone who walks by in a line. *Voice*: "quack".
6. **Mama Waddle and Pebble, emperor penguin and chick** (two-friend block): Mama is calm and proud, Pebble clings to
   her feet. *Frozen*: Pebble on Mama's feet under her belly fold. *Thaw*: Mama nuzzles Pebble, both bow to the
   player. *Loves*: matching scarves (one item dresses both). *Village*: Mama keeps Pebble warm on her feet; Pebble
   escapes, Mama fetches it. *Voice*: low "honk" + "peep".

#### Region 2, Frozen Pond (late morning, teal and white). New: hidden treasure in blocks. Building: **Ice Rink**

7. **Splash, harbour seal pup**: playful, all whiskers. *Frozen*: balancing a snowball on its nose. *Thaw*: the
   snowball drops on its head; it claps its flippers. *Loves*: striped beanie. *Village*: spins on the ice rink.
   *Voice*: "arr-arr".
8. **Otis, river otter**: tidy, holds hands. *Frozen*: floating on its back, holding a pebble. *Thaw*: checks the
   pebble is safe, kisses it. *Loves*: knitted mittens. *Village*: juggles pebbles. *Voice*: "chirp-chirp".
9. **Goldie, goldfish in a bowl**: dramatic. *Frozen*: the whole bowl is a block; Goldie frozen mid-bubble. *Thaw*:
   the bubble pops "blub!", Goldie does a loop. *Loves*: a tiny crown (sits on the bowl rim). *Village*: the bowl sits
   in the hut window; Goldie makes faces at passers-by. *Voice*: bubbly "blup".
10. **Lily, tree frog**: jumpy and loud. *Frozen*: mid-leap, legs stretched. *Thaw*: lands, its throat balloons, a
    huge "RIBBIT" with a sound ring. *Loves*: a flower clip. *Village*: hops from lily pad to pad on the pond.
    *Voice*: "ribbit".
11. **Chompers, beaver**: hard-working builder. *Frozen*: holding a stick in its teeth. *Thaw*: drops the stick, picks
    it up, gives it to the player as thanks. *Loves*: hard hat. *Village*: builds a little dam, very slowly.
    *Voice*: "chk-chk".
12. **Quackers and the Dots, mallard mum and three ducklings** (two-friend block: mum + a row of three counts as the
    second): *Frozen*: in a line, the last duckling looking back. *Thaw*: the ducklings run to mum in a row, mum counts
    them with her head. *Loves*: bows for all. *Village*: swim in a line on the pond. *Voice*: "quack" + "peeps".

#### Region 3, Ice Cave (blue glow, crystal light). New: chisel (wider chips). Building: **Crystal Lantern Shop**

13. **Bumble, brown bear cub**: sleepy. *Frozen*: mid-yawn, eyes shut. *Thaw*: finishes the yawn, rubs its eyes,
    smiles slowly. *Loves*: night cap. *Village*: naps in a hammock, snoring Z bubbles. *Voice*: "hmmrr".
14. **Echo, fruit bat**: upside-down thinker. *Frozen*: hanging upside down, wings wrapped. *Thaw*: unwraps like a
    present, flips upright, falls, flaps. *Loves*: tiny glasses. *Village*: hangs from the lantern shop sign.
    *Voice*: "eek!".
15. **Prickles, hedgehog**: nervous. *Frozen*: rolled into a ball. *Thaw*: unrolls slowly, one eye first, then all
    spines puff up happily. *Loves*: apple-print scarf. *Village*: carries an apple on its spines. *Voice*: "snuff".
16. **Digby, mole**: shy, light-sensitive. *Frozen*: covering its eyes with big pink paws. *Thaw*: peeks through its
    fingers, waves. *Loves*: sunglasses. *Village*: pops out of molehills around the village. *Voice*: "mip".
17. **Hoot, little owl**: wise and dramatic. *Frozen*: head turned all the way around. *Thaw*: the head swivels back
    with a "pop", blinks one eye at a time. *Loves*: a little graduation cap. *Village*: sits on the lamp post and
    turns its head after the finger. *Voice*: "hoo-hoo".
18. **Big Honey and Bumble Jr., mother bear and cub** (two-friend block). *Frozen*: the cub riding on mum's back.
    *Thaw*: mum stands up, the cub slides down her back. *Loves*: matching nightcaps. *Village*: picnic with a pot of
    honey. *Voice*: low "hrumph" + "mrr".

#### Region 4, Pine Hill (green pines, crisp blue sky). New: curved and thin parts (ears, tails). Building: **Treehouse Library**

19. **Rusty, red fox kit**: curious trickster. *Frozen*: mid-pounce, nose down into the snow. *Thaw*: pops its head out
    of a snowdrift with snow on its nose. *Loves*: green scarf. *Village*: pounces on falling snowflakes.
    *Voice*: "yip!".
20. **Dewdrop, fawn**: gentle and wobbly legs. *Frozen*: legs splayed on slippery ice. *Thaw*: legs wobble, finds its
    balance, proud head toss. *Loves*: flower crown. *Village*: grazes and flicks its tail. *Voice*: soft "meh".
21. **Nutmeg, red squirrel**: busy, hoarder. *Frozen*: cheeks stuffed with acorns. *Thaw*: acorns spill out, it
    gathers them in a panic. *Loves*: a tiny backpack. *Village*: hides acorns in everyone's hats. *Voice*: chattery
    "chk-chk-chk".
22. **Bandit, raccoon**: sneaky but sweet. *Frozen*: hands in a cookie jar. *Thaw*: hides the cookie behind its back,
    then shares it. *Loves*: a mask-shaped sleep mask (joke). *Village*: washes its snacks in the pond. *Voice*:
    "chrr".
23. **Maple, red panda**: playful, fluffy tail. *Frozen*: standing up tall, arms up (its "scary" pose). *Thaw*: does
    the pose again, then giggles. *Loves*: bamboo-green beanie. *Village*: plays in the treehouse. *Voice*: "squee".
24. **Flick and Ember, fox and kit** (two-friend block). *Frozen*: kit curled in mum's tail. *Thaw*: mum's tail lifts,
    the kit tumbles out, they nose-boop. *Loves*: matching scarves. *Village*: curl together by the library fire.
    *Voice*: "yip" + "yipyip".

#### Region 5, Northern Lights (night, purple sky, green aurora). New: glowing ice. Building: **Star Observatory**

25. **Frost, arctic fox**: elegant, vain. *Frozen*: posing, tail wrapped around its feet. *Thaw*: checks its fur in the
    ice like a mirror, fluffs it. *Loves*: sparkly snowflake collar. *Village*: poses on the observatory steps.
    *Voice*: "kek".
26. **Luna, snowy owl**: calm stargazer. *Frozen*: wings wide, mid-glide. *Thaw*: lands softly, points a wing at the
    aurora. *Loves*: star hair clip. *Village*: watches the stars on the telescope. *Voice*: "hoo" low.
27. **Comet, reindeer calf**: excited, a glowing nose (soft pink, not red). *Frozen*: mid-gallop. *Thaw*: nose blinks on,
    runs a happy lap around the cup. *Loves*: jingle-bell collar. *Village*: gives rides to the small friends.
    *Voice*: "hrrn".
28. **Woolly, musk ox calf**: huge fluffy coat, very gentle. *Frozen*: only its face visible in the fur. *Thaw*: the
    fur shakes and puffs into a ball of fluff. *Loves*: big pompom hat. *Village*: small friends nap in its fur.
    *Voice*: deep "mooo".
29. **Sky, lynx kitten**: tufted ears, a show-off. *Frozen*: mid-leap after an aurora sparkle. *Thaw*: lands on all
    fours, ear tufts boing. *Loves*: purple scarf. *Village*: chases aurora sparkles at night. *Voice*: "mew".
30. **Misty and Flake, snow leopard and cub** (two-friend block). *Frozen*: the cub biting mum's long tail. *Thaw*: the
    cub keeps biting the tail, mum sighs, then licks it. *Loves*: matching hats. *Village*: lie on the observatory dome.
    *Voice*: "chuff" + "mew".

#### Region 6, Glacier (turquoise ice, bright sun, the finale). New: ice saw (cuts a straight chunk). Building: **Lighthouse**

31. **Whiskers, walrus pup**: big-hearted clown. *Frozen*: tusks stuck in an ice ledge. *Thaw*: pulls free and rolls
    backwards. *Loves*: sailor hat. *Village*: belly-flops by the lighthouse. *Voice*: "hroo".
32. **Nanook, polar bear cub**: brave, huge paws. *Frozen*: standing on its hind legs, paws up, ready to hug. *Thaw*:
    the hug lands on the screen (the biggest hug of the game). *Loves*: blue scarf. *Village*: builds snowmen.
    *Voice*: "rawr" (tiny).
33. **Puff, puffin**: colourful beak, nervous laugh. *Frozen*: with five fish in its beak. *Thaw*: drops one fish,
    catches it. *Loves*: bow tie. *Village*: brings fish to everyone. *Voice*: "arr-arr" giggle.
34. **Twirl, narwhal calf**: dreamy, spiral horn. *Frozen*: in a slab of sea ice, horn sticking up. *Thaw*: spins once,
    the horn sparkles. *Loves*: starfish crown. *Village*: swims in the lighthouse bay, blowing heart bubbles.
    *Voice*: whale "woooo".
35. **Bo, yak calf**: stubborn and silly fringe. *Frozen*: fringe blown over its eyes. *Thaw*: blows the fringe up, it
    falls back down. *Loves*: bell and tassel. *Village*: headbutts snowballs. *Voice*: "grunt".
36. **Aurora and Kip, polar bear mother and cub** (two-friend block, the finale). *Frozen*: mum hugging the cub, both
    asleep. *Thaw*: they wake, mum lifts Kip high to the sun, the whole valley thaws (§6.9). *Loves*: matching crowns.
    *Village*: sit on top of the lighthouse hill, the village's guardians. *Voice*: deep "hrrm" + "mrr".

#### 4.5 Rare friends (friend of the day, 14)

Unlocked after region 1; one each day (by the player's local date, `ymd`); a sparkle aura on the block.

| # | Friend | Signature |
|---|---|---|
| R1 | Snowball, white tiger cub | blue stripes, stretches like a cat |
| R2 | Bubblegum, pink penguin | pink feathers, blows a bubble |
| R3 | Sunny, golden hamster | cheek pouches full of seeds, sparkles |
| R4 | Pixel, axolotl | frilly gills, smiles always |
| R5 | Velvet, black kitten with white socks | lucky charm collar |
| R6 | Marsh, capybara | totally calm, an orange on its head |
| R7 | Ziggy, chameleon | changes colour with each item put on |
| R8 | Teacup, mini pig | spots shaped like hearts |
| R9 | Stardust, unicorn foal | pastel mane, rainbow sneeze |
| R10 | Bao, giant panda cub | rolls instead of walking |
| R11 | Coral, sea turtle hatchling | patterned shell, swims in air |
| R12 | Frostbite, baby dragon (tiny, friendly) | sneezes snowflakes, not fire |
| R13 | Glimmer, firefly family | the whole block glows |
| R14 | Captain, corgi in a tiny coat | waddle run, loaf pose |

Rares give double coins and a gold-rimmed spot in the village. All are original creatures; no brand, film or
character likeness.

---

## 5. Content and level design

### 5.1 Blocks

| Property | Rule |
|---|---|
| Size | ice block rect `bar` 420x520 stage px (Soap Carving 380x460, +10% for the friend plus margin) |
| Outline | the friend sprite's alpha, dilated by `margin` px (friend 1-3: 18, region 1 rest: 14, regions 2-3: 12, 4-6: 10) |
| Friend inside | drawn under the ice in its frozen pose; the ice paint covers it at `iceAlpha` |
| Ice skin | a thin frost band of `skin` px inside the outline is not carved; Warm melts it |
| Treasure | from region 2, every 5th block: a fish, gem, shell, acorn, star or toy in the waste ice >= 30 px outside the outline; pops out at 30% exposed |
| Two-friend block | friends 6, 12, 18, 24, 30, 36: one union outline, 15-25% more ice, both friends react |
| Glowing ice | region 5: inner glow colour per block, glints brighter |
| Saw chunks (region 6) | a straight drag with the saw that crosses the block cuts a whole slab off if it does not cross the outline |

### 5.2 Difficulty curve

| Friends | Outline features | Margin | Typical time |
|---|---|---|---|
| 1-3 | round bodies, no thin parts | 18 | 18-25 s chip |
| 4-12 | one ear or tail, gentle concaves | 14-12 | 20-28 s |
| 13-24 | thin parts (ears, tails, horns), deeper concaves | 12-10 | 24-32 s |
| 25-36 | curved parts, two-friend unions, wide blocks | 10 | 26-35 s |

No step ever blocks progress. The bot playtest (§17) tunes `margin` per friend so the "average child" stroke model
finishes chip in <= 35 s and gets >= 2 stars in 80% of runs.

### 5.3 Region rhythm (6 friends)

1 easy and iconic, 2 a new feature, 3 a funny one, 4 a cuddly one, 5 a Sparkle friend or a treasure, 6 the two-friend
block and the region beat. Each region's first friend shows the region's new tool or feature with one FTUE-style
spotlight tip (one sentence, advances on the action).

### 5.4 Live content (inside the 30-day update boost)

A new region every 3-4 days (6 friends + 1 building), up to 10 regions: Hot Spring Hollow, Candy Snow Fair, Frozen
Farm, Mountain Station. A seasonal wave runs from the first region on (CLAUDE.md lesson 104): the December snow
festival decorations stay until 6 Jan, then hand over to "Lunar Lanterns" (lanterns on the village), never just stop.

---

## 6. Storyboard

Frames are on the 720x1280 stage (tall phones grow the canvas, §11.1). Times from the first frame.

### 6.1 First launch, friend 1 (the FTUE), 0-40 s

| # | Time | Frame | Sound | Input |
|---|---|---|---|---|
| F1 | 0.0 s | Snowy Yard at morning: soft snow on a wooden deck, the Cocoa Hut at the back right with steam, snow falling. Centre: an ice block with Pip frozen mid-waddle; Pip's eyes are open behind the ice and shiver. Goal line top: "Chip the ice!". | wind, soft music fades in after the first touch | none yet |
| F2 | 0.3 s | Spotlight: the screen dims except a soft oval around the block; Tug's paw shows a stroke from the top-left corner of the ice toward the outside. Label under the oval: "Drag to chip". Skip button top-right with its word. | | |
| F3 | first touch | Chips spray from the finger in white and blue shards, a crack line runs ahead 30 px, the edge turns crushed-white. Haptic tap. Pip's eyes track the pick. The spotlight fades out after 1.5 s of chipping. | crunch (pitch varied per chip) | drag |
| F4 | ~6 s | The top-left corner separates: crack flash, the chunk drops, bounces twice on the deck, splits into 3 pieces. 60 ms hit-stop, 4 px shake. Tug wags. Small label pops "Chunk!" | crack + thud + tinkle | |
| F5 | ~15 s | Done appears at 75%; a ring around Done fills as chipping continues. | | |
| F6 | ~20 s | 92% reached: the leftovers auto-trim with a short chip run around the outline. Pip stands in its frosty skin, outline glistening. Cinematic beat "first friend free": camera eases in 1.16x, letterbox 40 px, 0.18 slow-mo, 1.8 s; Tug howls "awoo!". | sting + Tug | input stays live |
| F7 | ~22 s | Step row: Chip turns green with a chime; Warm lights. Spotlight on Pip: "Rub to warm!" A mitten follows the finger. | | |
| F8 | ~22-30 s | Steam puffs and drips under the mitten; a colour ring spreads from each rub; frost on Pip's eyelashes melts last. At 0.08 frost Pip does its thaw reaction (shakes, falls on its bottom, laughs). | hiss, drips, sneeze/laugh | rub |
| F9 | ~30 s | Dress: tray rises with 4 items (each with a word: Hat, Scarf, Earmuffs, Bow). Spotlight on the hat (Pip's favourite has a heart tag "Loves!"): "Pick a hat!" | tray whoosh | tap hat, tap Pip |
| F10 | ~33 s | The hat drops on with squash-stretch and stars; Pip poses. Done appears; auto after 1.2 s if nothing. | pop + sparkle | |
| F11 | ~34-38 s | Cocoa: a big mug-shaped tub rises from the bottom, Pip hops in with a splash, marshmallows bob; bars fill one by one: Gentle, Warm, Cosy (words + icons); 3 stars pop; coins fly to the coin pill; Pip jumps toward the screen and hugs it (screen-edge squish, hearts). | splash, three rising chimes, coin jingles, "peep!" | tap skips |
| F12 | ~38 s | Result card slides up from the bottom (no darkening): Next (primary, countdown ring 4 s), Share, Village. Meanwhile Tug pulls the next sled in at the left: Biscuit frozen, sniffing. FTUE step: spotlight on Next: "Next friend!" | sled scrape | tap Next |
| F13 | ~40 s | Pip waddles off-screen right with Tug's wave ("To the village!"), Biscuit's block slides to centre. | | |

### 6.2 First session, 0-6 min

| Time | Beat |
|---|---|
| 0:40-1:30 | Biscuit, then Mochi. Share button pulses once after Mochi with "Show a friend!". The gift box pill starts filling (45 s). |
| 1:30 | Gift box ready: after the result, 3 taps burst it: a new item (Mittens) or coins. |
| 1:30-3:00 | Clover and Puddles. Two task chips appear ("Free 3 friends", "Get 3 stars twice"); they pay by themselves. |
| 3:00-3:45 | Mama Waddle and Pebble (two-friend block). Region beat (§6.7): the sun rises over Snowy Yard, the Cocoa Hut gets its sign. |
| 3:45 | First village visit: FTUE spotlight on Village: "See your village!" (§6.6). |
| 4:00-6:00 | Region 2 starts: Splash (treasure tip "Find the treasure!" on friend 9). |

### 6.3 Chip, the satisfying core (one stroke, frame by frame)

| t | What renders |
|---|---|
| 0 ms | finger down: a pick appears under the finger tilted 30 degrees; a soft ring at the contact |
| 16 ms | first cells removed in a capsule of `pickR` 18 px along the path; 2-4 shards spawn per `chipEvery` cells, blue-white, spin and fall with gravity; a snow puff |
| 16-200 ms | the cut edge paints crushed-white with frost noise; crack lines (thin bright lines) extend 10-30 px ahead into the ice that will be removed, fade in 300 ms |
| on island | flood fill from the block base finds a detached piece: crack flash along the cut, the island becomes a chunk sprite, falls, bounces (restitution 0.35), shatters into 3-6 pieces on the second bounce, pieces stay on the deck (max `pileMax` 140, oldest fade) |
| on slip | the pick hits the outline at > `insideSpeed`: a 6 px nick in the frost skin, the friend flinches (squash 0.9 for 120 ms), "brr!" bubble, Gentle minus `nickCost` |

### 6.4 Warm and the colour return

The friend's two layers: `frozen` (desaturated blue-grey, frost on fur, frosted lashes) and `warm` (full colour). The
frost map (per cell 0..1, starts at 1 inside the skin) blends them per pixel. Each rub lowers frost by `warmRate` per
second inside `mittenR` 46 px, spawning steam puffs (pooled, rising, fading) and drips that run down the ice skin. A
ring of colour 8 px wide leads the melt (bright saturated edge). At mean frost 0.5 the friend opens both eyes; at
0.08 the thaw reaction plays.

### 6.5 The reveal (the share moment), 3.4 s

| t | Beat |
|---|---|
| 0.0 s | the friend hops into the cocoa tub (arc, squash on landing), splash ring and droplets |
| 0.4 s | marshmallows bob; steam curls; the friend sighs happily (eyes closed, cheeks pink) |
| 0.8-2.0 s | bars fill: Gentle, Warm, Cosy, each with a rising chime |
| 2.0-2.6 s | stars pop one by one (1-3), gold ring per star; Sparkle friend: gold confetti |
| 2.6-3.4 s | coins fly to the pill; the friend leaps toward the camera and hugs the screen: its paws squish against the glass, hearts burst, 2 px shake |
| 3.4 s | result card, Next countdown ring starts |

The before/after handle from Soap Carving's result card shows the frozen block next to the warm friend (drag to
compare). Share text: "I saved {n} frozen friends! Can you save them all?" (localised), no image (house rule).

### 6.6 Snow Village

- First visit (after region 1): camera pans from the Cocoa Hut along the street; each saved friend is in its spot doing
  its habit; Tug runs ahead; label "6 friends saved". FTUE step: spotlight on Pip: "Tap a friend!" Pip waves and plays
  its voice.
- Each later visit: the newest friend has a "New!" tag and walks in; the others turn to look at it, then return to
  their habits. Tapping a friend: it plays its thaw reaction and voice; its name and favourite item show in a label.
- Day and night follow the player's local clock (stars and lit windows at night; aurora over the observatory).
- Each region adds its building (Cocoa Hut, Ice Rink, Crystal Lantern Shop, Treehouse Library, Star Observatory,
  Lighthouse) with a 1.2 s build beat on the next visit.
- A counter at the top: "24 / 36 friends" plus rares "3 rare".

### 6.7 Region complete

Camera beat 1.9 s: camera eases out to show the whole region; a sun-ray sweep crosses the region background from left
to right, the snow on trees turns sparkly, the next region's silhouette appears at the edge with its name label.
Letterbox and vignette; sting; Tug runs ahead toward the next region. Never blocks input; skip by tap.

### 6.8 Friend of the day

From the second day (after region 1): when the player opens the game, a golden sled with a sparkling block waits at the
left with a label "Friend of the day". Tapping it brings the rare block to the centre (the regular next block waits).
Its reveal has gold confetti and a longer hug; the rare's spot in the village has a gold rim.

### 6.9 The finale, friend 36

Aurora and Kip thaw; mum lifts Kip to the sky; the camera rises over the Glacier as the sun breaks through; the beat
cuts to the village where all 36 friends gather in front of the Lighthouse, wave and throw hats in the air; fireworks
of snow; a label "Snowbell Valley is warm again!". Then the Share button with "I saved all 36 friends!". After the
finale, play continues with friend-of-the-day rares and a "Second chill" replay mode: every block again with a new
frozen pose and a new item tray (keeps the loop going until the next region update).

---

## 7. Art bible (2D, Game Quality Standard in 2D terms)

### 7.1 Style

- Painted 2D mobile art, Soap Carving's style sentence: "Soft painted 2D mobile game art, semi-realistic cartoon,
  smooth airbrushed shading, warm studio lighting, gentle saturated colors, kid-friendly, high detail, no text", plus
  for this game "winter, cosy, sparkling ice".
- Shapes: round, chunky, readable silhouettes; big expressive eyes with two highlights; soft rim light.
- Generated with the Astrocade image tool, one sheet per friend (2x3 cells, 256 px cells: frozen, shivering, happy,
  hug, thaw reaction, plus a village pose), cropped by boxes in `game_config.json` (Soap Carving's `sprites` format).
- Every friend is checked side by side against the others for silhouette and colour distinction (§7.6).

### 7.2 Ice material (the signature)

Per-pixel paint from `soap.js` (`attachPaint`, `paint`), with an ice albedo instead of marble:
- Body: translucent cyan `#BFEFFF` to `#7FD3F5` gradient by depth (thicker ice darker), alpha `iceAlpha` 0.62 over the
  frozen friend, with a 3 px refraction offset of the friend layer below.
- Bevel: bright `#FFFFFF` rim top-left, cool `#4FA8D8` rim bottom-right (Soap Carving's bevel and `depth`).
- Frost noise: a tiled 64 px noise texture modulated by roughness on cut edges (crushed white).
- Inner walls: lighter `#E6FAFF` with tiny bubbles (pre-baked dots in the albedo).
- Glints: 2-3 specular streaks that move with a slow light sweep (6 s period), a star twinkle on corners.
- Region 5: the albedo gets a soft inner glow colour (green, violet) and brighter glints.

### 7.3 Before and after

- Before (frozen): friend layer at 25% saturation, tinted blue `#9FB8D8` multiply, frost sprites on fur edges, eyes
  half-open, breath puffs every 2 s.
- After (warm): full colour, rosy cheeks, sparkle in the eyes; a warm light (soft orange vignette from the cocoa hut)
  rises during Warm.

### 7.4 Palette per region

| Region | Sky | Ground | Accent | Light |
|---|---|---|---|---|
| Snowy Yard | `#DFF3FF` to `#FFF6D9` | snow `#F7FBFF`, wood deck `#B67C4E` | butter yellow `#FFD55A` | morning, warm |
| Frozen Pond | `#CFF2F5` | teal ice `#8FE0E0` | coral `#FF8A7A` | late morning |
| Ice Cave | `#1D3B6E` | crystal `#7BC8FF` | lantern amber `#FFB347` | glow from crystals |
| Pine Hill | `#BFE3FF` | pine `#2E7D5B`, snow | red berries `#E5484D` | crisp noon |
| Northern Lights | `#2A1B4D` to `#0E3B4D` | blue snow `#B9C9F2` | aurora green `#7CFFB2`, violet `#B98CFF` | night |
| Glacier | `#9EEBFF` | turquoise ice `#53D6D6` | sun gold `#FFE07A` | bright sun |

### 7.5 Village

One long street (4 screens wide), parallax: far mountains, mid pines, the street, foreground snow and fence. Each
building is a painted sprite (6 at launch). Friends stand on authored spots (36 + 14 rares) with their habit
animation. Snow falls in one cached layer; windows glow at night; smoke from chimneys.

### 7.6 Distinctness check (art lead sign-off per region)

A contact sheet of the 6 friends of a region at 120 px and at 48 px, in grey and in colour. Pass: no two friends share
a silhouette, main colour and signature feature at the same time; each is named correctly by a person who sees it
for 1 s.

### 7.7 Scorecard

The `threejs-aaa-graphics-builder` 10-category visual scorecard (2D reading) is filled at M1, M2 and M4; every
category >= 8, the overall 10/10 before publish.

---

## 8. Animation

| Who | Animation | How |
|---|---|---|
| Frozen friend | shiver (1 px jitter at 12 Hz), eyes follow the pick, blink every 3-5 s, breath puff every 2 s | sprite cell + offsets |
| Freed friend | thaw reaction (0.8 s), idle bob 0.5 Hz, ear and tail wobble (second-order spring), looks at the finger | transforms |
| Dress | item drop with squash 1.2/0.8 then settle 220 ms; friend pose | tween |
| Reveal | hop arc 420 ms (ease out back), splash, hug lunge to 1.6x scale with screen squish | tween |
| Tug | sled pull (legs cycle 6 frames), sit, wag (tail spring), howl, run to village | 8-cell sheet |
| Village | per-friend habit loops (2-4 s), react to newest arrival (turn, wave), react to taps | cells + tweens |
| Chunks | fall with gravity 2,400 px/s², bounce restitution 0.35, spin, shatter on 2nd bounce | `fx.js` |
| UI | button press 0.92 scale 80 ms, pill pulses, bar fills ease-out 300 ms | tween |

Characters never passive: every frame at least the friend's eyes, breath and Tug's tail move.

---

## 9. VFX per interaction (5-beat timing: anticipation, impact, follow-through, residue, settle)

| Moment | Layers |
|---|---|
| Chip stroke | pick glint (anticipation); shards 2-4 per tick + snow puff (impact); crack lines run ahead (follow-through); crushed-white edge + shards on the deck (residue) |
| Chunk | crack flash along the cut; hit-stop 60 ms; chunk fall + 2 bounces; shatter into 3-6 pieces; snow cloud; 4 px shake decaying 200 ms |
| Slip | small frost nick, blue puff, "brr!" bubble, friend flinch; no red, no buzz |
| Treasure | glint pulse every 1 s on the hidden item when 15% exposed; pop with 12 sparkles; flies to the coin pill along an arc with a trail |
| Warm | steam puffs (pooled, 20 max), drips sliding down, colour ring at the melt edge, warm light rising, eye-open sparkle |
| Dress | item drop dust of stars, a ring pulse at the slot |
| Cocoa | splash ring + droplets (24), marshmallow bob, steam curls, bars with glow, star pops with gold rings, coin flight with trail, heart burst on the hug |
| Region complete | sun-ray sweep, sparkle on trees, letterbox, snow fireworks (3 bursts), next region silhouette reveal |
| Village arrival | the friend walks in, "New!" tag pops with a ring, neighbours turn |
| Ambient | falling snow (cached layer, 2 depths), breath puffs, ice glints, aurora ribbons (region 5), chimney smoke |

All particles come from one pooled array per type (`fx.js` pattern), capped; `quality` 0-2 scales counts (§16).

---

## 10. Audio and music

### 10.1 ASMR SFX (synthesized in Web Audio like Soap Carving, tuned for ice; no download before the first frame)

| Event | Sound | Variation |
|---|---|---|
| Chip | crisp crunch (filtered noise burst 40 ms + a high click) | pitch ±15%, volume by stroke speed |
| Crack line | thin high creak | random 1 of 3 |
| Chunk off | crack + low thud + glass tinkle on shatter | size scales pitch |
| Slip | soft "brr" whistle + friend's flinch blip | |
| Treasure | music-box twinkle | |
| Warm | steam hiss loop while rubbing, drip plinks | |
| Thaw reaction | per-friend voice + gag sound (sneeze, quack, ribbit...) | |
| Dress | pop + sparkle | |
| Cocoa | splash, bubbling loop, 3 rising chimes, star pings, coin jingles, hug "aww" chord | |
| Tug | sled scrape, tiny howl | |
| UI | tap tick, tray whoosh, gift box shake and burst | |

### 10.2 Music (generated with the Astrocade music tool, loaded after the first frame)

- Main loop: cosy winter, glockenspiel, plucked strings, soft brushed drums, 92 BPM, 60-90 s seamless.
- Night loop (Northern Lights and village at night): music box and soft pads.
- Region-complete sting (2 s), rare-friend sting (1.5 s), finale fanfare (6 s).
- Mix: music -14 LUFS short-term under SFX peaks, audible on a phone speaker (owner complaint list); ducks 30% during
  the reveal chimes.
- Labelled sound button; state saved.

---

## 11. UI and HUD (8 px grid, measured at 360x780)

### 11.1 Grid and canvas

- Stage 720x1280 (2 stage px = 1 CSS px at 360 wide). Tall phones: canvas height `TH = clamp(720*h/w, 1280, 1640)`,
  offset `OY = (TH-1280)/2` in every `setTransform`; the top HUD row moves up by OY, the bottom row down by OY; extra
  sky and snow are painted from the scene (lesson 113). No dead bands at 360x780.
- 8 px grid (16 stage px); equal safe-area margins 32 stage px; one shared height for pills and buttons (96 stage px);
  >= 16 stage px (8 CSS px) inner padding left and right in every control; text centred on its baseline.

### 11.2 Play screen

| Zone | Content |
|---|---|
| Top row (y 32+) | Village button (icon + "Village"), step row (4 icons with words: Chip, Warm, Dress, Cocoa; progress ring on the current one), coin pill (icon + number) |
| Under the top row | goal line, one sentence ("Chip the ice!", "Rub to warm!", "Pick a hat!") |
| Second row | gift pill ("Gift in 2"), task chips (2 max), friend name tag ("Pip the penguin") |
| Centre | the block on the deck; Tug at the bottom left; the next sled at the left edge |
| Bottom row | Done (when allowed, right), tray during Dress (4 cells 128x128 with words), Sound and Language on the result and village screens |

World bubbles (brr!, Chunk!) never sit under the HUD rows; they clamp below the second row.

### 11.3 Other screens

- **Result card** (bottom sheet, play still visible): friend name, before/after handle, 3 bars with words, stars, coins
  earned, buttons: Next (primary, countdown ring), Share, Village. Buttons in one row, equal widths.
- **Village**: top row Back ("Back"), counter ("24 / 36 friends", "3 rare"); street; tap labels; "New!" tags.
- **Region map** (on the village screen, a "Map" button): 6 region tiles in a 2-column grid with names, done ones in
  colour, locked ones faded with "Locked".
- **Gift box**: centre, label "Tap 3 times!", then the item with its name.
- **Daily gift bubble**: "Daily gift" + day dots 1-7.

### 11.4 FTUE (mandatory interactive spotlight)

| Step | Target | Hint (one sentence + icon) | Advances on |
|---|---|---|---|
| 1 | the block | "Drag to chip the ice!" | 1.5 s of chipping |
| 2 | the friend | "Rub to warm!" | 1 s of rubbing |
| 3 | a tray item | "Pick a hat!" | item tapped |
| 4 | the friend | "Tap your friend to dress!" | item placed |
| 5 | Next | "Next friend!" | Next tapped |
| 6 | Village (after region 1) | "See your village!" | Village opened |
| 7 | a village friend | "Tap a friend!" | friend tapped |

Dim 55% outside a soft oval cutout that follows the target (moving targets too), fits any screen and safe area, never
blocks the target's input. Skip button with its word on every step. Steps done before are skipped; finished FTUE
saved (`ftue` bits) and never repeats. Region tips (tool, treasure) use the same spotlight, one step each.

### 11.5 Cinematic beats

Priority queue with `cineCooldown` 6 s; beats 0.6-2 s; never block input (a tap skips); camera eases in and back.

| Beat | Zoom | Dur | Slow-mo | Prio |
|---|---|---|---|---|
| First chunk | 1.06 | 0.8 s | 0.10 | 2 |
| First friend free | 1.16 | 1.8 s | 0.18 | 4 (always) |
| Rare friend free | 1.14 | 1.6 s | 0.15 | 3 |
| 3 stars ("Perfect rescue!") | 1.10 | 1.2 s | 0.12 | 2 |
| Treasure | 1.0 | 1.0 s | 0.12 | 3 |
| Region complete | 0.92 (out) | 1.9 s | 0 | 4 |
| Gift box | 1.08 | 1.2 s | 0 | 2 |
| Finale | 0.85 (out) | 6 s (skippable) | 0 | 5 |

---

## 12. Text and localisation

- 8 languages: en, id, es, ar (RTL), fr, vi, hi, bn; Soap Carving's Baloo fonts (Latin/Vietnamese, Devanagari,
  Bengali, Arabic); auto-detected from the host language, switchable with the labelled Language button.
- Strings: ~170 (UI, goal lines, hints, 36 + 14 friend names, item names, region names, building names, share text).
  Friend names are localised where a pun exists (Pip stays Pip; Biscuit becomes Biskuit in id, Galleta in es).
- Every label 1-3 words, hints one sentence, fits at 360x640 and 360x780 without clipping (playtest measures it).
- Arabic: mirrored HUD order, numbers in Western digits as in Soap Carving.
- Player text never mentions Soap Carving.

---

## 13. Progression and economy

### 13.1 Unlocks

| When | Unlock |
|---|---|
| Friend 1 | pick, 4 starter items (hat, scarf, earmuffs, bow) |
| Friend 4 | gift box timer starts |
| Region 2 | treasure blocks |
| Region 3 | chisel (pickR 24, faster chips) |
| Region 4 | 8 more items (shop) |
| Region 6 | saw |
| After region 1, day 2+ | friend of the day |

### 13.2 Formulas

Variables: `gentle`, `warm`, `cosy` in [0, 1]; `stars` in {1, 2, 3}; `coins` integer.

- **Gentle** = clamp01(cover - 1.5 x excess - nickCost x nicks), with `cover` = share of the friend's outline cells
  still intact (always ~1, the pick stops at the line), `excess` = share of waste ice left beyond `tol` when Done was
  tapped, `nickCost` 0.04. Example: excess 0.05, 2 nicks: 1 - 0.075 - 0.08 = 0.845.
- **Warm** = clamp01(1 - meanFrost / 0.5). Example: mean frost 0.08 gives 0.84; 0.0 gives 1.
- **Cosy** = 0.7 for one item, 1.0 for two or for the friend's favourite item. Example: favourite alone = 1.0.
- **Score** v = 0.55 x gentle + 0.25 x warm + 0.2 x cosy; stars 3 at v >= 0.85, 2 at >= 0.6, else 1 (Soap Carving's
  `verdict`). Example above with favourite: 0.465 + 0.21 + 0.2 = 0.875, 3 stars.
- **Coins** per friend = `coinPerStar` (10) x stars + `stepCoins` (1) x 4 steps + treasure (15) ; x2 for Sparkle
  friends (every 4th) and rares. Example: 3 stars, treasure = 30 + 4 + 15 = 49.
- **Prices**: item k costs `priceBase` (50) + `priceStep` (10) x k bought. 12 shop items cost 50..160, total 1,260
  coins, about 40 friends at ~31 coins average: the shop lasts past the 36 friends (finished by the finale area).
- **Gift box**: fills by play time, 45 s first, then every 75 s (`retain`); gives the next locked item or 40 coins.
- **Tasks**: two chips, auto-pay 15/25/40 coins (Soap Carving `retain.tasks` with keys friend, star, treasure, three).
- **Daily gift**: 30, 40, 50, 60, 80, 100, 200 coins over 7 days, no streak loss.

### 13.3 Balance check

Expected coins per hour at 70 friends/hour = ~2,200 + gift ~1,900 + tasks ~600: everything in the launch shop is
owned within ~45 minutes of play; later regions add items. No coin wall gates a friend; coins only buy looks.

---

## 14. Retention and share loops

| Loop | Mechanism | Why |
|---|---|---|
| Next friend in view | the next sled is visible during every reveal | sessions ended between soaps in Soap Carving (median = 1 soap) |
| Region of 6 | a visible "4 / 6" progress and a building waiting | a short goal inside every session |
| Village | named friends with habits, counter, rares with gold rims | the 5+ min reason and the share subject |
| Friend of the day | a new rare each day, 14-day pool | next-day return (Players' Choice retention score) |
| Daily gift | 7-day ladder, no loss | return |
| Gift box | play-time timer | keeps the minute-3 to minute-6 players |
| Share | after each 3-star reveal, region complete, finale; text only | Soap Carving's best signal (36.9 per 1K) |
| Leaderboard | total friends saved (`sort_ascending: false`) | social proof on the host page |

---

## 15. Distribution: Astrocade web and app

- **Title**: Ice Chip Rescue. **Description** (English, unique): "Cute animals are frozen in ice! Chip the ice away
  along each friend, warm them up until their colours come back, dress them in cosy scarves and hats, and give them a
  hot cocoa bath. 36 frozen friends to save and a snowy village that grows with every rescue. Satisfying ASMR crunch!"
- **Remix link**: `remix_game` from Soap Carving (`01M7XNBZ4G6HXCWJ8QW902Q4ES`); `isRemix` and `baseGameId` checked in
  the public record at M0. Remixing by others off during launch.
- **Release window**: when Soap Carving's daily plays are flat, not on a Soap Carving publish day, at least 3 days after
  Fix It Doodle: Pet Rescue's first publish. First publish goes to Astrocade's manual review; the coordinator
  publishes, after full QA and review.
- **Cover**: Larisha makes it. **Session buckets** (owner PDF): 0-10 s first chip, 10-30 s first chunk and first free,
  30-60 s first reveal and next friend, 2-5 min region 1 and village, 10+ min regions 2-3, rares.
- **Measure** daily for 7 days: app rows (android, ios; 5+ fresh guests each; en, id; 3 pages; arm recorded), web rows
  (5 seeds; en, id, es, ar, fr), feeds (web US/ID and app, 10+ guests x 3 pages), owner analytics for the sequel and
  Soap Carving. If Soap Carving falls by more than the sequel adds, stop promoting the sequel and push Soap Carving.
- **Updates**: a new region every 3-4 days inside the 30-day update boost; one publish per round; 24 h rule except the
  test window and fully polished updates (CLAUDE.md).

---

## 16. Technical design

### 16.1 Base

Remix of Soap Carving: plain JS modules, Canvas 2D, `index.html` + `game.js` + modules, `game_config.json` for every
tuning value, host `lib` for saves, share, haptics and leaderboard.

### 16.2 Changes

| Module | Change |
|---|---|
| `soap.js` (kept name inside the bundle is fine; player never sees it) | template from a sprite alpha mask (dilate by `margin`), skin band, frost map for Warm (reuses roughness), ice albedo instead of marble |
| `ice.js` (new, small) | outline from alpha, frost blend of frozen/warm layers, saw slab cut, treasure placement |
| `fx.js` | shards, snow puffs, steam, splash, crack lines; reuse pools |
| `game.js` | flow: Arrival, Chip, Warm, Dress, Cocoa; tray; reveal; result; FTUE steps; beats; Tug; Arabic order |
| `village.js` (new) | street, spots, habits, day/night, taps, counter, buildings |
| `friends.json` (part of `game_config.json`) | 36 + 14 friends: id, region, sheet, cells, margin, favourite item, voice, habit |
| `retain.js` | kept; task keys renamed |
| make-from-scratch steps (`make.js`) | removed (not part of this game) |

### 16.3 Saves

Own save: `{ game: 'ice', v: 1, n, coins, stars, friends: [ids], rares: [ids], items, ftue, learned, region, gift,
tasks, dg, lang, muted }`. A save without `game: 'ice'` (for example Soap Carving's) is ignored, never merged.
Merge rule: counts only go up, sets union (Soap Carving's rule). Saved after each step and each purchase.

---

## 17. Performance plan

| Item | Budget |
|---|---|
| First playable frame | <= 2 s throttled 4G mid phone (Soap Carving 1.02-1.28 s); first assets: background, Tug, friend 1 sheet, UI font |
| Deferred | other friend sheets (on the sled, one ahead), music, village art, region backgrounds |
| Ice full paint | once per block, 90-130 ms, hidden behind the sled slide-in |
| Stroke repaint | dirty rectangle only, < 1 ms |
| Particles | pooled, shards 160, steam 20, confetti 70; `quality` 2/1/0 halves counts and drops blur on slow frames (`slowFrameMs`) |
| Village | sprite caches per friend, cached sky and ground tiles, offscreen friends skipped |
| Frame | 60 FPS target; JS < 4 ms a frame; measured at 360x780 under 4x CPU against a Soap Carving baseline on the same machine (lesson 111) |

---

## 18. QA and test plan

### 18.1 Automated (every round)

- `ice.test.mjs`: alpha outline + margin; pick never removes outline cells; Gentle, Warm, Cosy formulas and examples
  of §13.2; stars thresholds; treasure placement >= 30 px outside; two-friend union; saw slab rule; progression and
  rare by date; prices; save isolation (`game: 'ice'` only), merge (counts only up).
- `retain.test.mjs` (from Soap Carving) still passes.
- `playtest.js`: full flow through region 1 in 8 languages; FTUE steps advance on real input; layout at 360x640,
  360x780, 390x844, 768x1024 measuring inside controls (>= 8 CSS px padding, centred, no clipped text), tray cells never
  cross, no world bubble under the HUD, no label overlap (lesson 112).
- Feed bundle test (`tools/astrocade-bundle-test.js`, `feed.gpu`, `feed.pixels`), throttled load timing, `soak.js`.

### 18.2 By eye (coordinator review each milestone)

Full-size JPG shots at 360x780 plus 2x crops of every control and text, from the real play flow, saved to
`/mnt/project-files/soap-2/m<N>/` and shrunk copies to `production/qa/evidence/ice-chip-rescue-m<N>/`; the owner
complaints checklist; the visual scorecard.

### 18.3 Before publish

Full playtest of all 36 friends, the exact uploaded draft pulled back and run, phone FPS check at a mobile viewport,
all languages at 360x640, coordinator's 10/10 review.

---

## 19. Milestones

| # | Build | Done when |
|---|---|---|
| M0 | remix from Soap Carving; own save `game: 'ice'`; title and description saved; Soap Carving words out of player text | remix link in the public record; draft loads; save test passes |
| M1 | ice material; Chip with Pip, Biscuit, Mochi (generated sheets); shards, chunks, cracks; Gentle bar; Tug | shots read as ice with a friend inside; chip feels as crunchy as Soap Carving |
| M2 | Warm, Dress, Cocoa, reveal, result, next sled; region 1 complete (6 friends); FTUE steps 1-5 | bot friend loop 45-60 s; 8 languages fit |
| M3 | Snow Village, region beat, friend of the day, gift, tasks, daily gift, music, FTUE 6-7, cinematic beats | village shots at 4 phone sizes; load <= 2 s throttled |
| M4 | regions 2-6 (30 friends), 14 rares, tools, shop, finale, polish, full QA | all checks green, full playtest, checklist clear, coordinator 10/10 |

## 20. Risks

| Risk | Answer |
|---|---|
| Generated friend sheets inconsistent across cells | generate one sheet per friend in one image, check the contact sheet, regenerate misfits |
| Alpha outlines too spiky for a child's stroke | dilate by `margin` and smooth (box blur of the distance field) |
| Ice reads as glass or plastic | frost noise, crushed-white cut edges, bubbles and glints (§7.2), side-by-side check at M1 |
| Cannibalising Soap Carving | distinct theme, words and description; release timing and the stop rule (§15) |
| 36 sheets slow the load | only the next friend's sheet loads; webp at q 80, 256 px cells |

## 21. Decisions

- Larisha approved the plan and asked for this GDD (1 Dec 11:40 UTC). Title: Ice Chip Rescue.
- 2D like the base; Soap Carving's engine; remix route; own save; nothing published from the thread.
