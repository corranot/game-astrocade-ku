# Draw It Alive 2: Fix & Rescue, game plan

Status: **approved by Larisha on 1 Dec 2026 (09:30 UTC).** The full design is `gdd-storyboard.md`; its picture list
(§5) replaces the table in §4 below, which repeated some of part 1's parts.

Original status: **plan only, waiting for Larisha's approval.** No code is written and nothing is remixed or published until
she says yes (CLAUDE.md, Plan Before Building). Written 1 Dec 2026 by the full team (creative, design, retention,
art, audio, UX, QA, distribution).

Sources (all in the repo):
- 1 Dec deep dig: `production/market/2026-12-01T0820-deep-dig/report.md` (sequel pattern §1.6 and §2.4, app recommender
  §1.1-1.2, our analytics §3), playbook §15-16 (`docs/astrocade-distribution-playbook.md`).
- 29-30 Nov digs: the clone "Complete the Drawing" and the draw-a-missing-part genre
  (`production/market/2026-11-29T1745-growth-levers/report.md` §1, `production/market/2026-11-30T1000-deep-dig/report.md` §1.6).
- Owner PDF checklist: `production/market/2026-11-28T2135-distribution-pdf/checklist.md`.
- Part 1 code and history: `prototypes/draw-it-alive/` (README, `levels.js`, `game.js`, `art.js`).
- Account numbers: `list_my_games` read 1 Dec 09:20 UTC; owner analytics `data/analytics-7d.txt` (1 Dec 08:50 UTC).

SEEN = measured; INFERRED = our reading; GUESS = a number we expect but cannot prove yet.

## 0. One line

The same one-finger "draw the missing part" game, now every picture is broken, faded or someone needs help: your line
fixes it, colour and joy rush back, and every friend you rescue moves into your own living town.

## 1. Concept

### Why a sequel, why this game (data)

- **Self-remix sequels lead the platform's risers** (SEEN, 1 Dec): 47 of the top 100 games under 7 days are remixes,
  29 of them remix the creator's own hit (Dress up Showdown 358K spawned two sequels at 16-22K plays a day each; Oreo
  Master spawned Nutella Master at 10.7K a day). Our own precedent: Splash Master #2, 153,790 plays.
- **Draw It Alive is our proven base** (SEEN): 146,310 plays, 55% of the account's plays, peak 32,973 a day (28 Nov), now
  23,920 (30 Nov) and decaying like every feed wave. p50 87 s, p75 185 s, 12.8% of sessions past 5 minutes.
- **The genre is the biggest on the platform this week** (SEEN 30 Nov): Draw One Part 108.8K a day, Complete the
  Drawing 56K a day (a clone: 145 puzzles, 18 shares per 1,000 plays vs our 9.7), Draw It Alive 25K a day.
- **Trending themes** (SEEN 30 Nov - 1 Dec): restoration and cleaning, animal rescue and care, glow-up, 2D draw puzzles.
  Part 1's chapters 9 (Rescue Friends) and 10 (Fix It Up) already prove the art kit can do both.
- **Why it works on the algorithm** (config SEEN, effect INFERRED): a new game id restarts the cold start (play boost up
  to 5K, 30-day update boost, a fresh exploration wave). Made with `remix_game` from our own game, it carries the remix
  link (`baseGameId`) and near-identical code, so it lands next to Draw It Alive and the other draw games in the
  co-play "neighbors" and "semantic code" re-rankers that drive the **app** (playbook §16). On the app our games are
  almost invisible today (6 of 480 row reads); a neighbour of a proven genre is the most direct way in.

### The fantasy

"I can fix anything with one line." A sad, broken picture becomes happy because of a line *I* drew, and the friend I
helped stays with me in my town.

### Hook vs part 1 (what is new, in one glance)

| | Part 1 | Part 2 |
|---|---|---|
| Picture | something is missing | something is **broken, faded or in trouble** (restoration + rescue) |
| Payoff | the scene comes alive | **before/after**: grey and sad turns colourful and happy, a ring of colour from your line |
| Collection | sticker book (6 sets) | **My Town**: every rescued friend moves into one scrolling town that you watch grow |
| Return reason | daily gift | daily gift + **a new picture every day** + town residents who greet you |
| Launch size | 20 pictures (grew to 50) | **60 pictures** at launch, a new chapter every 3-4 days |

### Audience

Same as part 1: kids and casual players on phones, Indonesian and English first, then es, ar, fr (the five
languages with their own curated lists), plus the vi, hi, bn strings part 1 already has. Players who finished part 1
are the warmest audience; new players need no part 1.

### Targets (gates, measured on web and app)

| Measure | Gate | Part 1 now |
|---|---|---|
| p50 session | >= 90 s | 87 s |
| Sessions past 5 min | >= 15% | 12.8% |
| Shares per 1,000 plays | >= 15 | 9.7 |
| First playable frame | <= 2 s on a mid-range phone, 4G | about 0.3 s first frame (part 1 audit) |
| Plays | GUESS: 10K a day by day 3, 50K (Players' Choice floor) inside 10 days | |

The plays line is a guess from comparable sequels (6-22K a day), not a promise.

## 2. Core loop

**Every few seconds:** look at the broken picture (a sad face and a dashed ghost show what is wrong), drag one finger to
draw the part, lift. The line snaps into the picture with its sticker border, then works: a bridge carries the puppy, a
patch closes the teddy, a roof keeps the rain off.

**Every picture (12-20 s):** 1 or 2 parts to draw, then the before/after reveal (colour ring from the line, sparkles,
the friend cheers), a one-tap result with Next and Share, and the friend hops onto the "moving to your town" lane.

**Every chapter (5 pictures, 1-2 min):** a themed place gets fully fixed; the last picture is a bigger two-part scene and
the chapter beat shows the whole place restored; the town gains a new building.

**Every session (target 3-6 min):** 2-4 chapters, a visit to My Town (tap a resident: it waves, hops, makes its sound),
the daily picture, the daily gift.

### First 60 seconds (feeds the 40 s gate)

| Time | What happens |
|---|---|
| 0-1 s | First frame is picture 1 live: a puppy stuck on one side of a broken bridge, a ghost finger drawing the gap. No menu. |
| 1-6 s | Spotlight FTUE step 1: "Draw the bridge!" The player draws; any line that passes the part-1 check works. |
| 6-9 s | Reveal: colour ring, the puppy runs across, confetti, hit-stop and camera beat. |
| 9-20 s | Picture 2 (a torn teddy: draw the patch), easy tolerance. |
| 20-35 s | Picture 3 (a dry flower: draw the water), first "Show a friend!" nudge on the share button. |
| 35-60 s | Picture 4-5, chapter 1 complete beat, the town appears for the first time with 5 friends moving in. |

## 3. Controls

Unchanged from part 1 (no new verb; the hook is content, not controls).

| Action | Touch | Mouse / keyboard |
|---|---|---|
| Draw a part | drag one finger | drag with the mouse |
| Lift and continue | lift, touch again within 600 ms near the end | same with the mouse |
| Next / Share / Skip / Help | tap the labelled button | click; Enter = Next |
| My Town | tap "My Town" on the result or the chapter screen; drag to scroll | click; wheel or drag to scroll |
| Tap a resident | tap it | click it |
| Mute | labelled sound button | click; M |

Every button keeps its text label in every language (Owner rule); touch targets at least 96x96 px on the 720x1280 canvas.

## 4. Progression

### Launch content: 12 chapters, 60 pictures

Each chapter is 5 pictures; picture 5 is a two-part scene. Chapters alternate the two trending themes (fix and rescue)
so neither repeats twice in a row.

| # | Chapter | Theme | Pictures (part to draw) |
|---|---|---|---|
| 1 | Puppy Park | rescue | bridge over a gap, patch on a teddy, water for a flower, a ramp for a stuck ball, a kennel roof then its door |
| 2 | Broken Toys | fix | a car wheel, a kite string, a robot arm, a drum stick, a train track then a smoke puff |
| 3 | Kitten Rescue | rescue | a ladder to a tree, a rope from a well, a blanket, a bowl of milk, a basket then its handle |
| 4 | Rainy Day | fix | an umbrella, a gutter, a boot heel, a rainbow, a roof then a chimney |
| 5 | Beach Clean-up | rescue | a net for a turtle, a bucket, a shell for a crab, a sandcastle wall, a boat sail then its mast |
| 6 | Garden Glow-up | fix | a fence plank, a watering can spout, a sunflower stem, a bird house roof, a pond then its fountain |
| 7 | Farm Friends | rescue | a gate for the sheep, a nest, a cow's bell rope, a pig's puddle, a barn door then its weathervane |
| 8 | Snowy Fix | fix | a snowman's arm, a sled rope, a scarf, an icicle-free roof, a lamp then its light |
| 9 | Ocean Rescue | rescue | a bubble for a fish, seaweed, a whale's spout, a lighthouse beam, a pier then a ladder |
| 10 | Bakery Repair | fix | a cake layer, a cup handle, a cookie crack, a shop sign, an oven door then its fire |
| 11 | Forest Fire Help | rescue (gentle, no danger shown) | a water hose arc, a fox's den roof, a bridge of logs, a rain cloud, a tree then its leaves |
| 12 | Town Festival | fix | bunting, a carousel pole, a balloon string, a stage step, fireworks then the town clock |

Content rule (QA): no picture repeats a part-1 picture's subject and part; the list above is checked against
`prototypes/draw-it-alive/levels.js` in M2.

### Difficulty curve

Part-1 numbers stay the base (`tolerance 70`, `passCoverage 0.7`, easy levels 1-5, help after 1 miss early, 3 later,
skip after 1.8 failed tries). Chapters 1-2 one part each; chapters 3-12 picture 5 has two parts; tighter shapes (curves,
closed shapes) from chapter 4. The bot playtest tunes the pace: median picture 12-20 s, no picture over 35 s for the
bot's "average child" stroke noise.

### Meta and return

- **My Town** (new, the one new system): a horizontally scrolling street, one lot per rescued friend or fixed object,
  a new building per chapter. Residents idle, blink, wave, look at the newest arrival and at the player's finger. It is a
  collection with a count ("23 friends"), the main reason for a 5+ minute session and the main share moment.
- **Picture of the day** (new): one extra picture each day from a pool of 14, unlocked from chapter 2; it adds a
  rare resident. GUESS: lifts next-day return, which feeds the Players' Choice retention score.
- **Daily gift** (part 1, kept).
- **Live updates:** a new chapter every 3-4 days inside the 30-day update boost (part-1 cadence), up to 100 pictures.

### Session length

Target 3-6 minutes with no wall: all 60 pictures playable in one go (about 15-20 min), the town and the daily picture
bring players back.

## 5. Art direction (2D, Game Quality Standard in 2D terms)

- **Keep part 1's identity** (her approved style; existing 2D stays 2D): flat sticker shapes with white borders, round
  faces with moods, warm soft palette, the player's own line drawn with the sticker border. Same `art.js` kit.
- **Before/after is the new signature.** "Before" = a faded, dusty film (part-1 chapter 10 `restoreVeil`, a plain alpha
  layer, not a `saturation` blend: lesson 101) plus a sad face and a small storm cloud or crack overlay. "After" = full
  colour washing out in a ring from the drawn line, faces turn happy.
- **Palette per chapter**: each chapter gets one hue family and time of day (park morning, rainy blue-grey turning sunny,
  beach noon, snowy dusk with warm windows, bakery warm interior, festival night with lights), so a swipe-feed glance can
  tell chapters apart.
- **Characters**: reuse part 1's animals (puppy, kitten, duck, bunny, pig, owl, turtle, whale) with new poses (sad,
  stuck, grateful), plus new ones: fox, crab, sheep, cow, baker mouse. Every character fidgets, blinks, looks at the
  finger and the goal, and reacts to every event (owner rule: characters never passive).
- **My Town**: one street, parallax sky, a building per chapter (vet, toy shop, bakery, lighthouse, festival stage),
  residents in front; day/night follows the player's clock.
- **No new rendering tech.** Canvas 2D, cached back layers per picture as in part 1.

## 6. VFX per interaction (layered, part-1 pool)

| Moment | Layers |
|---|---|
| Drawing | sparkle trail at the fingertip, line glow, tiny dust puffs where the line meets the picture |
| Part accepted | snap squash-stretch, white flash on the border, ring pulse, haptic `success` |
| Miss | soft wobble of the ghost guide, gentle puff, haptic `tap`, no harsh red |
| Before/after reveal | colour ring from the line, sparkles on its edge, confetti, the friend's jump with dust, hit-stop 80 ms |
| Chapter fixed | camera beat over the whole place, letterbox, light sweep, fireworks burst |
| Friend moves in | the friend hops along an arc into the town lane, trail of hearts, the lot "pops" with a shockwave ring |
| Daily picture / rare resident | gold glitter, a slower reveal, a small shine on the town lot |

Pooled particles as in part 1 (one array, capped count, `confetti 70`), `quality` drops counts on slow frames.

## 7. Audio

Part 1's synthesized Web Audio (no downloads before the first frame), plus:
- A brighter music loop per chapter group (4 loops, generated, loaded after the first frame), audible on a phone
  speaker under the effects (owner complaint list).
- A rising "colour back" chime on each reveal, one pitch step per part in the picture.
- A resident voice per species (short pitched blips) when tapped or moving in.
- Chapter-fixed sting; daily-picture sparkle sting. Mute button with its label.

## 8. UI

- **HUD** (part-1 grid, 8 px, equal safe-area margins): top row Back/Map, chapter and picture count ("Ch 3 · 2/5"),
  sound; bottom row Help, Skip (after the rule allows it). Goal line always visible: "Draw the bridge!".
- **Result card**: before/after side by side (small), Next (primary), Share (with "Show a friend!" nudge), My Town.
- **My Town screen**: street, friend count, "New!" tag on the newest lot, Back. Every icon has its word.
- **Chapter map**: 12 chapter tiles in a 2-column grid, fixed ones in colour, locked ones faded with the lock word.
- **FTUE** (mandatory spotlight, part-1 code): 3 steps that advance on the real action, skippable, saved: draw the part
  (picture 1), tap Next (picture 1 result), open My Town (after chapter 1). Steps already done are skipped.
- **Cinematic beats**: reveal, chapter fixed, first town visit, rare resident; 0.6-2 s, never block input, priority queue
  with cooldown (part-1 `beatSeconds 1.9`).
- **Share**: `lib.share` with text only ("I rescued 23 friends in Draw It Alive 2!"), no image, so the card shows Larisha's
  current thumbnail (house rule). A custom before/after share image is possible but needs her explicit yes (§15).
- **Languages**: en, id, es, ar (RTL), fr, vi, hi, bn, as part 1; every string checked at 360x640 and 360x780.

## 9. Distribution plan: web and app

### Title, description, link

- **Title**: `Draw It Alive 2: Fix & Rescue`. Keeps the brand players know (part-1 players click it), says "2" like
  Splash Master #2, and names the two trending themes. The remix family is deduped in curated rows anyway, so the
  shared words cost nothing extra there (INFERRED; playbook §1.5).
- **Description** (English, unique, different from part 1 so `dedup-description` does not drop it): "Draw the missing
  part and fix every picture! A puppy needs a bridge, a teddy needs a patch, a kitten needs a ladder. 60 pictures to fix,
  friends to rescue, and your own town that grows with every friend you save." Picture count updated with each chapter.
- **Remix link**: made with `remix_game` from Draw It Alive (our own game), so the new game carries the family link like
  all 29 sequel risers. Checked after creation in the public record (`isRemix`, `baseGameId`); if the MCP remix does not
  set the link, we stop and report before building on it.
- **Thumbnail / cover**: Larisha's job. We make and propose none (house rule).
- **Remixing of part 2 by others**: off during the launch window, as part 1 (playbook §5.2).

### Timing

- Remix and build: right after approval. First publish goes to Astrocade's manual review; then it is public.
- Part 1 keeps its chapter cadence (next about 4 Dec); the sequel's first publish is not on the same day as a part-1
  publish, so the two waves do not land together (creator dedup, steady tempo).
- After the sequel is live, part 1 gets one small update: a "New: Draw It Alive 2" line in its description (text only,
  applies at its next publish; no in-game cross-link unless the host offers a game link, which we have not seen).

### Why it should reach the app (INFERRED, measured from day 1)

1. App rows re-rank in real time after each game a player finishes, using co-play neighbours and a semantic code
   match. The sequel's code is a near twin of part 1 and close to the two big draw games, so it is a natural "next
   game" after any of them.
2. App rows are short and favour proven games; to stay, the sequel must beat 26K-play, 44-day-old games on p50 and
   the share of long sessions. That is why the targets in §1 are above part 1's numbers.
3. One clear genre in title, description and code (draw the missing part), no mixed signals.

### How we measure (playbook §16, every day for the first week)

- App rows: android and ios, 5+ fresh guests each, en and id, 3 pages; record the experiment arm. Web rows: 5 random
  seeds, en, id, es, ar, fr.
- Feed: `filter=feed`, web US and ID 10+ guests x 3 pages, android and ios 10+ guests x 3 pages.
- Neighbours: entry-feed neighbours of part 1 and of the sequel on day 1 and day 3 (does the sequel inherit part 1's
  audience?).
- Owner analytics: daily plays, CTR, p50/p75, >5 min share for both games (cannibalisation check: if part 1 falls
  faster than its pre-sequel trend while the sequel does not add more than it loses, we report it at once).

## 10. Architecture

- The remix copies part 1's files (about 337 KB of source, `play.json.gz` 45 KB at part 1's last measure). We keep
  `game.js`, `art.js`, `progress.js`, the FTUE and beat code; we replace `levels.js` content and add `town.js`
  (My Town) and the daily-picture pick in `progress.js`.
- **Fresh save**: new `progressVersion: 1` save layout for part 2; `lib.getUserGameState` is per game, so part-1 saves
  should not appear (checked in M1, not assumed).
- All tuning in `game_config.json` (tolerances, town spacing, daily pool, effects counts, quality levels).
- Repo folder: `prototypes/draw-it-alive-2/`, upload set via `tools/astrocade-upload-set.sh`.

## 11. Performance plan (60 FPS on a mid-range phone)

- Part-1 budget holds: p95 frame <= 16.8 ms at 4x CPU slowdown on every picture (lesson 101 numbers).
- No full-screen non-separable blends; the faded film is an alpha layer.
- My Town: residents drawn from cached sprites, only on-screen lots drawn, at most 12 animated residents at once.
- First frame: picture 1 only; other chapters' art, music loops and the town load after the first frame.
- `quality` auto-drops particle counts and town animation on slow frames, as in part 1.

## 12. Test plan

**Automated (every round):** unit tests for the stroke check, save migration (fresh save, no part-1 bleed), daily pick
(deterministic per date), town ordering; the feed bundle test (`tools/astrocade-bundle-test.js`, `feed.gpu`,
`feed.pixels`); bot playtest of all 60 pictures with stroke noise (pace, no stuck picture); 4x CPU frame check; layout
test that measures inside every control (>= 8 px padding, centred text) at 360x640, 360x780, 390x844, 768x1024, in en,
id and ar (RTL).

**By eye (coordinator visual review):** phone-portrait JPG screenshots at 360x780 of picture 1 before/after, a two-part
picture, the result card, chapter fixed, My Town (5 and 30 residents), the map, the FTUE steps, plus 2x crops of every
control and text; the aaa-graphics scorecard; the owner complaints checklist line by line.

**Before publish:** full playtest, load time on a throttled phone profile reported with the number, the exact draft
pulled back and run.

## 13. Milestones

| # | Milestone | Done when |
|---|---|---|
| M0 | Larisha approves this plan | her explicit yes in the project chat |
| M1 | Remix + scaffold | new game id from `remix_game`, remix link confirmed, fresh save checked, title/description set by `save_draft`, part-1 levels stripped |
| M2 | Chapters 1-4 (20 pictures) + before/after reveal | bot playtest passes, 4x CPU p95 <= 16.8 ms, screenshots reviewed by the coordinator |
| M3 | My Town + daily picture + FTUE steps | town works at 5 and 60 residents, FTUE saved and skippable, review passed |
| M4 | Chapters 5-12 (60 pictures) + 8 languages | all pictures in the bot run, layout tests pass in all languages, review passed |
| M5 | Full QA + first publish | full playtest, load number, complaints checklist, coordinator 10/10 review; publish, verify with `list_versions`, then manual review |
| M6 | Week 1 live ops | daily web + app measurements (§9), a new chapter every 3-4 days, lessons logged |

GUESS for build time: M1-M4 about 2 working days of thread time; M5 the same day as M4 if review passes.

## 14. What we deliberately do not do (ponytail: the need does not justify it)

- No 3D conversion, no new drawing verb, no free-draw mode, no multiplayer, no leaderboard (keeps it a calm toy for
  the theme taxonomy).
- No new art engine or rendering tech; part 1's kit is proven at 60 FPS.
- No custom share image without her yes; no thumbnail work at all.
- No cross-promotion inside part 1's game code until the host offers a game link.

## 15. Decisions

For Larisha (only these need her):
1. **Approve this plan** (concept, 60 pictures, My Town, title `Draw It Alive 2: Fix & Rescue`).
2. Optional: a custom before/after share image instead of her thumbnail on share cards (default: no).

For the coordinator (house rule, decided on the team's recommendation): chapter order and themes, exact pictures,
the publish day relative to part 1, daily-picture pool size.

## 16. Next sequels, ranked by expected plays

1. **Soap Carving 2** (73,873 plays in 7 days, peak 24,597 a day, shares 36.9 per 1,000): the youngest strong base and a
   restoration-adjacent ASMR genre; a new shape set and a "carve a gift for a friend" collection. Next after Draw 2.
2. **Rub It Away 2** (110,623 plays, peak 12,430 a day, shares 47.8 per 1,000, now falling fastest, 3,508 on 30 Nov):
   a sequel restarts its clock; a new world set (restoration of old objects fits the trend).
3. **Splash Master #3** (#1 219,901 and #2 153,790 plays: a family proven twice, but both are dormant now at 186 and
   101 a day, so neighbour pull is weaker): the numbered-sequel format already worked for us once.
4. **Paint Peekaboo 2** (100,587 plays, p50 72 s and 12.2% past 5 min, but only 65 a day now): good session profile, a
   cold parent; last in line.

One family member per week, never two first publishes in the same days; each still needs its own approved plan.
