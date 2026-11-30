# Muddy Pet Rescue: game plan (for the owner's approval, no code yet)

Status: **PLAN, waiting for Larisha's yes** (CLAUDE.md, "Plan Before Building"). Written 30 Nov 2026.
Data behind it: `production/market/2026-11-30T1237-new-game-trend/report.md` (live check 12:37 UTC) and
`production/market/2026-11-30T1000-deep-dig/report.md`. Read before building: `docs/lessons-log.md`,
`docs/owner-complaints-checklist.md`, `docs/astrocade-distribution-playbook.md`,
`production/market/2026-11-28T2135-distribution-pdf/checklist.md`.

## 0. Why this game (the data)

| Signal (source, date) | Number |
|---|---|
| Kitten Princess Rescue, rescue + clean + dress an animal (live, 30 Nov 12:37 UTC) | 6,070 plays/h now vs 2,422/h this morning: the steepest climb on the platform; 110K plays at 4 days |
| Abandoned Waterpark: Restoration Simulator (same) | 4,086 plays/h, 126K plays at 3 days, shares 21/1K (best of the top) |
| Glow Up Story 2, Glow Up Salon, Runway Show (same) | 1,800-2,400 plays/h, all under 3 days old |
| Rescue & Renovate (28 d), Dirty to Perfect: Rug Clean (132 d) | 26.5K/day and 8.4K/day: the family lasts, not a one-week spike |
| Larisha's proven verb, one-finger rub-to-reveal (Rub It Away 107K, Soap Carving 67K) | Rub It Away passed its first-day test at 80% significant plays, shares 24.5/1K |
| Her 2D one-finger toys vs her 3D games (26 Nov audit) | about 91% of her traffic |

**The bet:** the three fastest patterns this week (animal rescue, cleaning/restoration, glow-up) in one 2D
one-finger toy, built on the rub engine that already works for her.

**The warning we answer:** Pet Smile Clinic (2D pet dental clinic, 15 Nov) died at 212 plays: 66% significant,
median 0:51. It asked players to pick tools from trays for eight steps per patient and its first satisfying
moment came late. This plan: no tool picking ever (the tool changes by itself), one verb per step, the first
"before to after" reveal inside 5 s, the first pet finished by about 25 s and the next pet already waiting.

Proxy note: Astrocade does not expose daily plays; the proxy is plays per hour over the last 2.8 h from
public profiles (report above).

## 1. Concept

- **Title:** Muddy Pet Rescue (16 characters, English, readable alone; no brand, no echo of a big title).
- **Pitch:** A muddy, shivering stray is stuck in the rain. Rub the mud away, rinse, fluff, patch up, dress up
  and find it a loving home. Forty pets to save.
- **Fantasy:** "I am the kind hero who turns a sad, dirty animal into a happy, beautiful one", the same emotional
  arc as the Kitten Princess hit, with the tactile satisfaction of Rub It Away.
- **Audience:** kids and casual players 6-14 and up, phone portrait, short sessions, en/id/es/ar/fr first
  (Astrocade's five curated languages), plus hi, vi, bn like our other games.
- **Form:** 2D painted sticker style, one finger. Data-led choice (CLAUDE.md allows 2D): her 2D one-finger toys
  carry her traffic and the rub engine is proven. Same AAA bar in 2D terms (sections 5-9).
- **Theme row target:** Toys/Simulation feel: no score, no fail, no leaderboard (a leaderboard moves a game out of
  Toys, playbook §3.1).

## 2. Core loop

### 2.1 Every few seconds (one step = one verb, 3-8 s)

| Step | Verb | What happens | First appears |
|---|---|---|---|
| 1 Free | tap the box/branch/net | the pet hops out shivering, rain stops in a soft sun beam | pet 1 |
| 2 Mud | rub | thick mud peels away in chunks, the real colour and fur appear underneath (rub reveal mask) | pet 1 |
| 3 Burrs | tap each (3-5) | burrs, leaves, a tick pop off with a "pop" and a tiny relief wiggle | pet 3 |
| 4 Shampoo | rub | foam builds into big bubbles, the pet giggles | pet 2 |
| 5 Rinse | drag the shower over it | water washes foam off in streaks | pet 1 |
| 6 Fluff | rub (towel, then dryer) | wet flat fur puffs up into a fluffy ball, the best "after" pop | pet 2 |
| 7 Patch | drag the bandage onto the sore paw | it stops limping, licks your hand | pet 5 |
| 8 Feed | drag the bowl to it | munching, belly round, happy dance | pet 4 |
| 9 Glow-up | tap 1 of 3 looks (bow, collar, hat, sweater) | sparkle spin, before/after polaroid | pet 1 |
| 10 Adopt | tap the family's open arms | a family walks in, hug, "Adopted!", the pet's sticker flies to the album | pet 1 |

The game picks the tool for each step itself. There is no tray and no wrong tool.

### 2.2 Every minute

- Pet 1 (the tutorial) has 4 steps: free, mud, rinse, glow-up + adopt. About 20-25 s.
- Each new pet adds at most one new step until all ten are in (pet 7). From pet 8 on, the steps stay, and each pet
  brings its own twist instead (section 4.2). Full pet: about 45-70 s.
- After "Adopted!" the next pet's silhouette is already visible in the rain on the same screen; it starts on one
  tap (no result screen, no menu between pets). Transition under 1 s.

### 2.3 Session and return

- Album ("Rescued 7/40"): a sticker per pet, gold frame for rare golden pets.
- The **Shelter Yard**: every rescued pet keeps living in a small yard that is the background of the start
  screen and the album: they play, nap, chase butterflies. It grows visibly as the album fills (the mid-term goal
  for the 10+ minute bucket and the Players' Choice "sessions over 300 s" term).
- Daily: "Today's stray", one special pet a day (same for everyone), with a peek at tomorrow's. No streak, nothing
  lost by missing a day (same rule as Rub It Away).
- Gift box fills with play time and gives a cosmetic (new looks for the glow-up wardrobe).

## 3. Controls

| Action | Touch (primary) | Mouse / keyboard |
|---|---|---|
| Rub (mud, shampoo, fluff) | drag a finger over the pet | drag with the button down |
| Tap (free, burrs, pick a look, adopt) | tap | click |
| Drag tool (shower, bandage, bowl) | the tool follows the finger 1:1, offset 40 px above it so the finger never hides the spot | same with the mouse |
| Pet the animal (toy moment) | tap the pet any time | click |
| Skip tutorial, settings, album | corner buttons | click; Esc closes a panel |

Touch targets at least 48 px on a 360-wide phone. The first touch anywhere on the first frame already rubs mud
(no Play button gate before the first verb).

## 4. Progression

### 4.1 Content at launch: 40 pets in 8 places (5 each)

| # | Place | Pets (examples) | Twist |
|---|---|---|---|
| 1 | Rainy Street | puppy in a box, kitten under a car, bunny | the tutorial place |
| 2 | Farm Puddle | piglet, duckling, lamb | sheep wool is extra fluffy at the dry step |
| 3 | Snowy Park (December) | husky pup, kitten in a scarf, fox cub | frost to rub instead of mud, warm sweater looks |
| 4 | Beach | turtle in a net, seal pup, crab | rubs off tar and sand, a net to cut |
| 5 | Forest | hedgehog, fawn, owlet | thorns instead of burrs |
| 6 | City Alley | pug, parrot, hamster | paint splashes instead of mud |
| 7 | Night Fair | raccoon, panda cub, koala | glitter and candy floss |
| 8 | Candy Hills | unicorn foal, dragon pup, kitten princess | sweet-sticky slime, crown looks |

Golden pet: about 1 in 8, shimmering fur, a gold sticker. Planned updates add 5 pets each (one place) every 3-4
days inside the 30-day update-boost window (playbook: boost half-life 3 days).

### 4.2 Difficulty curve

There is no fail state and no timer. "Harder" means more variety, not more pressure: more steps, larger or
layered dirt (mud under paint), more burrs to find (one hidden in the tail), a pet that wriggles gently while you
rub. Each new place shows its new idea in the first pet.

### 4.3 Session length targets (from the PDF buckets and our gate data)

| Bucket | Target | How |
|---|---|---|
| 0-10 s | interact under 1 s, first reveal under 5 s | the first frame is pet 1 in the rain with a finger hint on the mud |
| 10-30 s | juice on every stroke | section 6 |
| 30-60 s | p50 past 40 s, 80%+ significant | pet 1 done at ~25 s, pet 2 starts at once and teaches a new step |
| 2-5 min | new step or twist each pet, place 2 at ~4 min | section 4.1 |
| 10+ min | album, Shelter Yard, golden pets, today's stray | section 2.3 |

## 5. Art direction (2D, held to the Game Quality Standard)

- **Style:** painted storybook stickers with soft rim light and thick friendly outlines, the look of Rub It Away's
  newer worlds, more fur detail. Each pet is drawn twice from one reference: "muddy" and "clean" (lesson from Rub It
  Away: the "after" image is always generated from the "before" image so it stays the same animal).
- **Pets:** layered 2D rig per pet (body, head, ears, tail, eyes, mouth, front paws) so they breathe, blink, look
  at the finger, shiver, wag, purr. Never a still picture (owner rule "characters are never passive").
- **Palette:** cold grey-blue rain and brown mud at the start; warm gold sun, pastel and saturated fur at the end.
  The colour shift itself is the reward.
- **Places:** a layered background (sky, far, mid, near) with motion: rain, puddle ripples, leaves, passing
  clouds, a bird; the scene warms up as the pet gets clean.
- **Adoption families:** 6 friendly family designs (kids, grandma, couple) that walk in, kneel, hug.
- **Assets:** Astrocade `generate_image` for pets, places and families, packed into atlases; WebP, sized for a
  720x1280 design canvas.
- Thumbnail: Larisha's job only. We pass her the advice (muddy half / clean half of a puppy, one focal point).

## 6. VFX (per interaction, layered, pooled)

| Moment | Layers |
|---|---|
| Rub mud | mud crumbs flying off the finger, a wet smear trail, small dirt puffs, the revealed fur catching a shine sweep |
| Burr pop | pop ring, burr spins away, 3 sparkles, the pet's relief wiggle |
| Shampoo | bubbles grow and stack, a few float up and burst |
| Rinse | water streak particles, splash at the floor, a rainbow glint in the spray |
| Fluff | fur puffs out with squash and stretch, a soft dust of fluff, a warm glow |
| Glow-up | spin, star burst, light rays, before/after polaroid slides in |
| Adopt | confetti, heart shockwave, the sticker flies along an arc to the album button, which bumps |
| Golden pet | gold shimmer on the fur, a golden sticker frame, a fanfare |
| Place unlocked | page-turn wipe, the new place in a sun-rise |

Cinematic beats (0.6-2 s, never block input, priority queue with cooldown): first reveal, every adoption, every
golden pet, a place unlock, album milestones (10, 20, 40). Each beat: a slow zoom onto the pet, a short slow motion,
a soft vignette, VFX and an audio sting, then ease back.

Comfort: no white flashes, gentle glow only (lesson from her "mataku gak suka silau").

## 7. Audio

- Music: a warm, light acoustic loop per place (Astrocade `generate_music`), audible on a phone speaker under the
  effects, ducked during beats.
- SFX (`generate_sound_effect` or procedural): wet mud squelch loop that follows rub speed, burr pop, bubble pops,
  shower hiss, towel rub, dryer whirr, bandage stick, munching, happy bark/meow/squeak per animal, adoption sting,
  golden fanfare, button clicks.
- Haptics through `lib.haptics` on rub and pops, optional (they do nothing on mobile web; never relied on).

## 8. UI

- **No pre-game screen.** The first frame is pet 1 in the rain with the rub hint. The start/Shelter Yard screen
  appears only when the player taps HOME.
- **HUD (8 px grid, equal safe-area margins, one shared pill height):** top row: HOME (left), the step strip
  ("Mud, Rinse, Look", icons with words, the current one lit) centered, ALBUM with the "7/40" count (right). One goal
  line under it says what to do now, for example "Rub the mud off!". Bottom row: SETTINGS, HINT. Every control has
  a 1-3 word label in every language.
- **Screens:** Play, Shelter Yard (home), Album, Settings, Today's stray card. Adoption card: polaroid
  before/after, the family, "Adopted!", SHARE (`lib.share`, no image: the live thumbnail is the card) and NEXT PET
  (shows the next silhouette).
- **FTUE:** interactive spotlight on pet 1, one step at a time (rub the mud, then drag the shower, then pick a look,
  then tap the family), advancing on the real action, skippable, saved, never repeated. A new step on later pets
  gets a one-time spotlight the first time it appears.
- **Guidance:** a hint line runs from the tool (the player's hand) to the next dirty spot or burr, never the
  other way.
- Text fits at 360x640 and 360x780 in all languages, Arabic right-to-left checked.

## 9. Performance and load plan

- Plain 2D canvas, the module layout of Rub It Away (boot, assets, rules, fx, ui, audio, save, strings).
- **First frame under 2 s on a mid-range phone over 4G:** boot loads only pet 1, the Rainy Street background and
  the UI atlas (target under 600 KB); places 2-8, music and the rest load after the first frame, place by place.
- Rub reveal mask at half resolution, dirt coverage counted on a 32x32 grid (no per-frame `getImageData` of the
  full canvas).
- Particle pools (fixed size, no allocation in the frame loop), sprite atlases, one draw pass per layer.
- Adaptive quality: devicePixelRatio cap 2, particle counts drop one tier when frame time stays above 20 ms.
- Target 60 FPS on a 360x780 phone profile with 4x CPU throttle, never below 40.

## 10. Astrocade integration

- `lib.*` called directly (no wrappers), `lib.saveUserGameState` for the album, yard and settings,
  `lib.showGameParameters` with `game_config.json` (pets per place, step timings, effect levels).
- No leaderboard (Toys row). `lib.share` at the adoption peak and on album milestones.
- English title and description; game text localized in en, id, es, ar, fr, hi, vi, bn.
- No network calls besides the platform; everything bundled.

## 11. Test plan

Automated (each round): unit tests for the step machine (order, unlock per pet, coverage thresholds, golden pet
roll, save and load, migration), string fit per language, layout measured inside controls (padding >= 8 px), the
feed bundle test (`tools/astrocade-bundle-test.js`: first frame, a touch reaches the game, no stray network
calls), load time on the 4G + 4x CPU profile, FPS run at 360x780.

By eye (screenshots JPG at 360x780 plus 2x crops of every control, en/id/ar/fr): first frame, each step, the
adoption card, album, yard, each place's first pet, FTUE every step. Run against
`docs/owner-complaints-checklist.md` every round. Full playtest (40 pets, bot run) only before the publish.
Coordinator reviews the screenshots before anything goes to Larisha.

## 12. Milestones

| # | Build | Done when |
|---|---|---|
| M0 | This plan | Larisha says yes |
| M1 | Core: pet 1 (free, mud, rinse, look, adopt) on the rub engine, FTUE, first frame | interact under 1 s, first reveal under 5 s, pet 1 in 20-25 s, first frame under 2 s on 4G profile, screenshots reviewed |
| M2 | All 10 steps, place 1-2 (10 pets) with art, audio, VFX, beats | every step juiced and labeled, 60 FPS profile, coordinator visual review passed |
| M3 | Places 3-8 (40 pets), album, Shelter Yard, today's stray, gift box, 8 languages | content complete, layout and string tests green in all languages |
| M4 | Full QA: bug hunt, bundle test, saves, full playtest, complaint checklist | every discipline (Creative, Art, Retention, Audio, UX, QA) says ready |
| M5 | Draft on Astrocade, coordinator review, first publish (manual review queue) | `list_versions` verified; then the first-48-hours watch: read significant %, median and buckets, one bundled fix if a bucket drops |

## 13. Risks

| Risk | Answer |
|---|---|
| Fails the first-day test like Pet Smile Clinic | no tool picking, first reveal at 5 s, pet 2 starts before 30 s; measure p50 in our own playtest before publish |
| Too close to Rub It Away (same creator dedup) | different verb chain (rescue, wash, care, adopt) and animals as the hero; release spaced from her other launches |
| Art inconsistency between muddy and clean pet | generate "clean" from the "muddy" reference, per lesson; review pairs side by side |
| 40 pets is a lot of art | ship 40 (the depth the winners have), but M2 proves the pipeline on 10 first |

## 14. Backup concept (if Larisha prefers it)

**Who Goes Where?** (working title): a 2D connect-the-pair puzzle: draw a line from each thing to where it
belongs (a puppy to its bed, a key to its lock), then watch the funny result play out. Data: Who Made That?
(connect the pair, 18.8K plays/day at 4 days, shares 28/1K), and the draw-puzzle cluster that feeds Draw It Alive
in the swipe feed. Cheaper to build (no rub art pairs), but it shares Draw It Alive's neighbour cluster, so it
could split her own traffic; that is why it is the backup.
