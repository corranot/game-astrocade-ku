# Soap Carving 2 (working name), game plan: "Ice Chip Rescue"

Status: **approved by Larisha on 1 Dec 2026 (11:40 UTC); the full design is `gdd-storyboard.md`, which wins where they differ.** Original status: plan only, waiting for approval. No code is written and nothing is remixed or published until
she says yes (CLAUDE.md, Plan Before Building). Written 1 Dec 2026 by the full team (creative, design, retention,
art, audio, UX, QA, distribution). The folder name `soap-2` is internal; the game never says "Soap" or "Carving".

Sources (all in the repo):
- Remix study: `production/market/2026-12-01T0950-remix-effect/report.md` (stay a remix, be clearly distinct, time it).
- 1 Dec deep dig: `production/market/2026-12-01T0820-deep-dig/report.md` (§1.4 sequels, §3 our numbers, playbook §15-16 app).
- Trend dig: `production/market/2026-11-30T1237-new-game-trend/report.md` (rescue + clean + glow-up of an animal rises fastest).
- Title search: `production/market/2026-12-01T1145-soap2-titles/search.json` (guest `/v3/search`, 1 Dec 11:45 UTC, 24 queries).
- Base game: `prototypes/soap-carving/` (`soap.js`, `fx.js`, `retain.js`, `winter.js`), GDD `design/gdd/soap-carving.md`.
- Owner PDF checklist: `production/market/2026-11-28T2135-distribution-pdf/checklist.md`; complaints `docs/owner-complaints-checklist.md`.

SEEN = measured; INFERRED = our reading; GUESS = a number we expect but cannot prove yet.

## 0. One line

Cute animals arrive frozen inside blocks of ice. Chip the ice away along the outline with the same crunchy ASMR knife
as Soap Carving, warm the friend until its colour comes back, dress it cosy, give it a hot cocoa bath, and it moves
into your snowy village.

## 1. Concept

### Why a sequel, why Soap Carving, why this theme (data)

- **Self-remix sequels lead the platform's risers** (SEEN 1 Dec): 29 of the 47 remixes among the top 100 young games
  are a creator's sequel of their own hit; families together run a median 5.3x matched controls.
- **Soap Carving is our second proven base** (SEEN, owner analytics): 74,389 plays, 14.5K/day on 28 Nov, flat at
  ~8.5K/day since 29 Nov; p50 70 s, p75 140 s, 7.2% past 5 min, **36.9 shares per 1,000 plays** (our best share rate
  after Rub It Away). Players love the carve; sessions end between soaps (median = 1 soap).
- **The carve genre is huge on the platform** (SEEN search): Woodturner Workshop 517K, Wood Sculpt 3D 215K, Spin
  Carve Studio 183K, Wood Carver 144K. "Gems in the Cube" (break a cube to find what is inside) 28K.
- **The fastest-rising theme is animal rescue + clean + glow-up** (SEEN 30 Nov: Kitten Princess Rescue 2.4K to 6.1K
  plays an hour; Dog Pet Rescue 138K; Rescue Paws: Shelter Care 36K). Ice + rescue also works: Baby Penguin Pin
  Rescue 29K, Frosty Paws Rescue 16.9K (a pin-pull puzzle, not carving), Penguin Reunion: Baby Penguins Edition 514K.
- **Nobody carves animals out of ice** (SEEN, 24 searches): "ice carving", "carve ice" and "ice sculpture" return
  shaved-ice food games under 8.3K plays. The slot is empty.
- **December** (INFERRED): snow and ice fit the month without a holiday title (holiday titles alone do not win:
  median 173 vs 237 plays/day, deep dig §4.1), and the game keeps working in January.

### Why this is clearly a different game (remix study §3.2)

| | Soap Carving | Ice Chip Rescue |
|---|---|---|
| Material | opaque marbled soap | translucent blue ice with a friend visible inside |
| Goal | carve a shape for a customer | **free a frozen animal** without hurting it |
| Steps | make from scratch (7) + carve, smooth, stamp, sparkle, bath | **chip, warm, dress, cocoa** (4 steps, 45-60 s) |
| Payoff | the soap fizzes in a bath | **before/after**: frozen grey-blue friend turns warm and colourful, jumps out, hugs you |
| Collection | a shelf of 12 soaps | **Snow Village**: every friend you save lives there and greets you |
| Title, words | "Soap Carving: Satisfying ASMR" | no "Soap", no "Carving" (title options §9) |

Same verb and code (proven feel, near-twin code for the app's semantic neighbours), new fantasy, new look, new words.
This is the pattern of the winning sequels: keep the mechanic, change the theme (Magic Tiles 2, Nutella Master).

### The fantasy

"I saved a frozen puppy with my own careful hands." The ASMR of Soap Carving (crunch, curls, chunks falling) plus a
hero moment and a friend who stays.

### Audience

Soap Carving's: kids 6-10 and casual phone players, en and id first, then es, ar, fr (the five languages with their
own curated lists), plus vi, hi, bn as Soap Carving. 8 languages, Arabic right to left.

### Targets (gates, measured on web and app)

| Measure | Gate | Soap Carving now |
|---|---|---|
| p50 session | >= 90 s | 70 s |
| Sessions past 5 min | >= 12% | 7.2% |
| Shares per 1,000 plays | >= 35 | 36.9 |
| First playable frame | <= 2 s, mid-range phone, 4G | 1.02-1.28 s |
| Plays | GUESS: 8K/day by day 3, 50K (Players' Choice floor) inside 10-14 days | |

The plays line is a guess from comparable sequels (6-22K/day), not a promise.

## 2. Core loop

**Every few seconds:** drag the ice pick along the ice outside the friend's outline. Ice chips spray, cracks run,
a chunk snaps off and bounces on the snow. Inside the outline the pick stops (the line is the friend's silhouette plus
a small safety margin); a fast slip makes a "brr" nick, the friend flinches, and the Gentle bar drops a little.

**Every friend (45-60 s):**
1. **Chip** (20-30 s): free the friend from the block. Hidden treasure (a fish, a gem, a toy) sits in some blocks.
2. **Warm** (8-12 s): rub with a warm mitten; the last frost melts with steam, colour washes back from the finger
   (restoration before/after), eyes open, the friend sneezes.
3. **Dress** (5-10 s): pick one cosy item from the tray (scarf, hat, earmuffs, bow) and tap to put it on (glow-up).
4. **Cocoa** (4 s reveal): the friend hops into a cup-shaped hot tub of cocoa with marshmallows, three bars fill
   (Gentle, Warm, Cosy), stars, coins, a hug. It walks off toward the village.

**The next friend is already in view** (answers "sessions end between soaps"): the next ice block slides in on a sled
during the reveal, the frozen friend inside visible and shivering, so the next tap is the obvious one.

**Every region (6 friends, 5-6 min):** a new snowy place (Snowy Yard, Frozen Pond, Ice Cave, Pine Hill, Northern
Lights, Glacier); its sixth block is a big two-friend block (a mother and baby). Finishing it adds a building to the
village and a camera beat.

**Every session (target 3-6 min):** 3-6 friends, a visit to the village, the friend of the day, the daily gift.

### First 60 seconds (feeds the 40 s gate)

| Time | What happens |
|---|---|
| 0-1 s | First frame: a penguin frozen in a block on the snow, ice glinting, a ghost hand showing a stroke. No menu. |
| 1-3 s | Spotlight FTUE step 1 "Chip the ice!"; the first touch chips at once: spray, crunch, crack. |
| 3-20 s | First chunk falls (big moment, hit-stop 60 ms); the outline is wide and forgiving on friend 1. |
| 20-30 s | "Rub to warm!": colour floods back, the penguin blinks and sneezes. |
| 30-40 s | "Pick a scarf!", one tap; cocoa reveal, hug, stars. The next block (a puppy) is already sliding in. |
| 40-60 s | Friend 2 starts; the "Share" button pulses once with "Show a friend!". |

## 3. Controls

| Action | Touch | Mouse / keyboard |
|---|---|---|
| Chip ice | drag one finger | drag with the mouse |
| Warm | rub (drag) over the friend | drag |
| Dress | tap an item in the tray, tap the friend (or drag it on) | click, click |
| Done (shown at the step's check threshold) | tap the labelled "Done" button | click; Enter |
| Next friend / Share / Village | tap the labelled button | click; Enter = Next |
| Village | drag to scroll, tap a friend to see it wave | drag or wheel, click |
| Sound / Language | labelled buttons | click; M |

Same verbs as Soap Carving (drag, rub, tap). Every button keeps its word in every language; touch targets at least
96x96 px on the 720x1280 stage.

## 4. Progression

### Launch content: 6 regions, 36 friends

| # | Region | Friends (the 6th is a two-friend block) | New |
|---|---|---|---|
| 1 | Snowy Yard | penguin, puppy, kitten, bunny, duckling, penguin mum + chick | ice pick |
| 2 | Frozen Pond | seal pup, otter, goldfish bowl, frog, beaver, duck + ducklings | treasure in blocks |
| 3 | Ice Cave | bear cub, bat, hedgehog, mole, owl, bear mum + cub | chisel (wider chips) |
| 4 | Pine Hill | fox, deer fawn, squirrel, raccoon, red panda, fox + kit | curved outlines |
| 5 | Northern Lights | arctic fox, snowy owl, reindeer, husky, lynx kitten, husky + pup | glowing ice |
| 6 | Glacier | walrus pup, polar bear cub, puffin, narwhal, yak calf, polar bear + cub | ice saw (chunk cuts) |

Content rule (QA): no friend repeats a Soap Carving shape as its main idea; checked against `game_config.json` shapes.

- **Difficulty**: friend 1-3 wide outlines and a 14 px safety margin; from region 2 thinner parts (ears, tails);
  from region 4 curved and two-friend blocks. No fail: a friend is always freed; nicks only lower the Gentle bar.
- **Tools** (coins, rising price as Soap Carving's `PRICE_STEP`): pick, chisel, saw; 8 cosy items per kind; 4 cocoa
  toppings. Every 4th friend is a **Sparkle friend** (rare colours, double coins), every 5th block hides a treasure.
- **Session length**: no wall; all 36 friends playable in one go (about 35 min); a new region every 3-4 days inside
  the 30-day update boost, up to 10 regions.

### Meta and return (reuse Soap Carving's `retain.js`, not new systems)

- **Snow Village** (the one new system, replaces the shelf): one scrolling snowy street, one spot per friend, a
  building per region (igloo, cocoa hut, ice rink, lighthouse). Friends idle, blink, wave at the newest arrival and
  at the finger; a count "12 friends saved". The main share and 5+ minute reason.
- **Friend of the day**: one extra frozen friend each day from a pool of 14 rares (white tiger cub, pink penguin,
  golden hamster...), unlocked after region 1.
- **Kept from Soap Carving's retention kit**: gift box filled by play time, two auto-paying task chips, 7-day daily
  gift with no streak loss, Next with a countdown ring.

## 5. Art direction (2D, Game Quality Standard in 2D terms)

- **2D, as the base** (her 2D one-finger toys earn ~91% of traffic; Soap Carving is 2D painted). Same painted style
  sentence as Soap Carving (GDD appendix B) so the family feels related, new subject.
- **Ice is the new signature.** `soap.js`'s per-pixel 2.5D lighting is reused with an ice material: a translucent
  cyan layer over the friend sprite (the friend shows through, slightly refracted), bright bevel highlights, frosty
  noise on rough edges (Soap Carving's roughness becomes frost), inner glow on cut walls, specular glints that move
  with a slow light sweep. Chip walls show white crushed ice.
- **Before/after**: frozen = desaturated blue-grey friend with closed eyes and frost on fur; warmed = full colour,
  open eyes, rosy cheeks, breath puffs.
- **Palette per region**: soft morning white-blue (Yard), teal (Pond), deep blue with crystal light (Cave), green-white
  pines (Hill), night purple with green aurora (Lights), turquoise-white (Glacier). A swipe-feed glance tells them apart.
- **Characters**: each friend is one generated painted sprite sheet (frozen, shivering, happy, hug) with Soap
  Carving's crop boxes; a small rig-free animation layer (squash-stretch, blink, ear and tail wobble, look at the
  finger). Characters never passive: frozen friends shiver and their eyes follow the pick; free friends wave and
  react to every chunk, treasure and new arrival.
- **No new rendering tech.** Canvas 2D, dirty-rectangle repaint as Soap Carving.

## 6. VFX per interaction (layered, pooled `fx.js`)

| Moment | Layers |
|---|---|
| Chipping | ice chip spray (pooled shards), snow puff, white crush marks on the edge, crack lines that run ahead, haptic tap |
| Chunk breaks off | crack flash, the chunk falls and bounces on the snow, shatters into shards, snow cloud, hit-stop 60 ms, small shake |
| Slip inside the line | small nick, the friend flinches with a "brr" puff, Gentle bar dips with a wobble, no red |
| Treasure found | glint, the item pops out with sparkles and flies to the counter |
| Warm | steam puffs under the mitten, drips, colour ring spreading from the finger, sneeze puff |
| Dress | item drops on with squash-stretch, star sparkle, the friend poses |
| Cocoa reveal | splash, marshmallows bob, steam, bars and stars, coin flight, hearts, hit-stop and camera beat |
| Region done | camera beat over the region, letterbox, aurora sweep, snow fireworks |
| Moves to village | the friend hops along an arc into the street, heart trail, its spot pops with a ring |

Ambient: falling snow (one instanced layer), breath puffs, twinkling ice, aurora in region 5. Particle counts capped
and dropped by `quality` on slow frames (Soap Carving's adaptive rule).

## 7. Audio

Soap Carving's synthesized SFX bank, retuned for ice, plus generated assets loaded after the first frame:
- Ice chip crunch (pitch-varied), crack, chunk thud on snow, shatter tinkle, drip, steam hiss, sneeze, cocoa splash.
- One voice per species (short pitched blips) when freed, tapped in the village or moving in.
- A cosy winter music loop (generated, audible on a phone speaker under the effects), a region-done sting, a rare
  friend sparkle sting. Labelled sound button.

## 8. UI (360x780 first, 8 px grid)

- **Canvas**: tall-phone growth as Draw It Alive 2 M4 (lesson 113): `TH = clamp(720*h/w, 1280, 1640)`, extra snow
  and sky painted from the scene, no dead bands.
- **HUD**: top row Village (word), step row of 4 icons with words (Chip, Warm, Dress, Cocoa) and a progress ring, coins
  pill; one goal line always visible ("Chip the ice!"); bottom row Done (when allowed) and the tray during Dress.
  Gift pill and task chips on the grid as Soap Carving's round 3.
- **Result card**: before/after (Soap Carving's before/after handle), Gentle / Warm / Cosy bars with words, stars,
  Next (primary), Share, Village.
- **Village screen**: street, friend count, "New!" tag on the newest friend, Back.
- **FTUE** (mandatory spotlight, Soap Carving code): Chip (block), Warm (friend), Dress (tray item, then friend),
  Next (button), Village (after region 1). Advances on the real action, skippable, saved, steps already done skipped.
- **Cinematic beats**: first chunk, first friend free, rare friend, region done, first village visit; 0.6-2 s, never
  block input, priority queue with cooldown.
- **Share**: `lib.share` with text only ("I saved 12 frozen friends!"), no image, so the card shows Larisha's current
  thumbnail (house rule).
- **Languages**: 8 (en, id, es, ar RTL, fr, vi, hi, bn); every string checked at 360x640 and 360x780.

## 9. Distribution plan: web and app

### Title options (checked with Astrocade search, 1 Dec 11:45 UTC, `search.json`)

Search hides games under 500 plays, so a same-name game below 500 plays cannot be ruled out.

| # | Title | Search result | Team view |
|---|---|---|---|
| 1 (recommended) | **Ice Chip Rescue** | no game with this name; "ice rescue" returns helicopter and penguin games, "chip rescue" helicopter games; no ice carving game | Short, readable on a card, says the verb (chip), the material (ice) and the trend (rescue). No word shared with Soap Carving or Fix It Doodle: Pet Rescue's "Pet Rescue" bigram. |
| 2 | Chip & Thaw: Snow Friends | no match; "snow friends" returns snow worlds (SnowUp! 560K, Frost & Fun in snow 41K) | Says both steps, longer; "Snow Friends" is generic. |
| 3 | Thaw Friends: Ice ASMR | no match; "thaw" returns Thaw Town Salami Pizza, Frost Shelter | "ASMR" pulls the satisfying crowd (Soap Carving's tag), "Thaw" is a harder word for kids and id players. |

Avoided on purpose: "Frozen" (Disney IP, curated list drops IP), "Paws" (Larisha's Paws & Chaos and many pet games),
"Pet Rescue" (her Draw It Alive 2 title), "Soap", "Carving" (base title).

### Description (English, unique; `dedup-description`)

"Cute animals are frozen in ice! Chip the ice away along each friend, warm them up until their colours come back,
dress them in cosy scarves and hats, and give them a hot cocoa bath. 36 frozen friends to save and a snowy village
that grows with every rescue. Satisfying ASMR crunch!" Friend count updated with each region.

### Remix link and timing

- Made with `remix_game` from Soap Carving (`01M7XNBZ4G6HXCWJ8QW902Q4ES`), then checked in the public record
  (`isRemix`, `baseGameId`); if the link is missing, stop and report before building on it.
- Its own save (`game: 'ice'`, `progressVersion 1`), so no Soap Carving save is read or overwritten.
- Remixing by others off during launch (playbook §5.2). Cover: Larisha's job, we make none.
- **Release window**: when Soap Carving's daily plays are flat (they are, ~8.5K since 29 Nov; re-check that week), not
  on a Soap Carving publish day, and at least 3 days after Fix It Doodle: Pet Rescue's first publish so two new games
  from one creator do not land together (creator gap, steady tempo). First publish goes to Astrocade's manual review.
- After it is live, Soap Carving's next publish adds "New: Ice Chip Rescue" to its description (text only).

### Why it should reach the app (INFERRED, measured from day 1)

App rows re-rank in real time from co-play neighbours and a semantic code match. The sequel's code is a near twin of
Soap Carving and sits next to the big carve and rescue games, so it is a natural "next game" after any of them. App
rows favour proven numbers, so the §1 gates sit above Soap Carving's.

### How we measure (playbook §16, every day for the first week)

- App rows: android and ios, 5+ fresh guests each, en and id, 3 pages, arm recorded. Web rows: 5 random seeds, en,
  id, es, ar, fr (`tools/row-language-check.js`).
- Feed: web US and ID 10+ guests x 3 pages, android and ios 10+ guests x 3 pages.
- Owner analytics daily: plays, p50, p75, past 5 min, shares, for the sequel **and** Soap Carving. If Soap Carving
  drops by more than the sequel adds (Splash Master #1/#2 pattern), stop promoting the sequel and push Soap Carving.

## 10. Performance plan (60 FPS on a mid-range phone)

- Same engine as Soap Carving (first picture 1.02 s at 9 Mbps, 1.28 s at 3 Mbps 360x780). Target: first frame
  <= 2 s on a throttled 4G phone profile; only the first block, the first friend sheet and the UI font load first;
  other friend sheets, music and region backgrounds after the first frame.
- Ice paint: per-pixel paint once per block (~90-130 ms in Soap Carving, hidden behind the sled slide-in), strokes
  repaint only their dirty rectangle (< 1 ms). Shards pooled in one array with a cap; snow is one cached layer.
- Village: sprites cached per friend, sky and ground tiles cached (lesson 113), offscreen friends skipped.
- Adaptive quality from Soap Carving (particle caps, shadow blur) on slow frames.

## 11. Test plan

Automated (each round):
- `ice.test.mjs`: outline mask from a friend silhouette with margin, Gentle score from nicks, warm (frost) threshold,
  two-friend blocks, treasure placement outside the line, order and region progression, Sparkle friend cadence,
  price curve, save merge (own key, counts only go up, Soap Carving save ignored), retention rules reused.
- `playtest.js`: full flow on 8 languages; layout at 360x640, 360x780, 390x844, 768x1024 measuring inside controls
  (>= 8 px padding, centred text, no clipped labels), tray cells never crossing, no label overlaps (lesson 112).
- Feed bundle test (`tools/astrocade-bundle-test.js`, `feed.gpu`, `feed.pixels`), load timing on a throttled phone
  profile, `soak.js` for leaks.

By play and screenshots (before the coordinator review and before publish):
- Phone-portrait JPG shots at 360x780 plus 2x crops of every control and text, saved to `/mnt/project-files/soap-2/`
  and the repo (`production/qa/evidence/`), including screens from the real play flow.
- 60 FPS check on a mobile-sized viewport; short playtest per milestone; full playtest before publish.
- The exact uploaded draft pulled back and run; every item of `docs/owner-complaints-checklist.md`.

## 12. Milestones (each ends with shots to the coordinator; never a publish from the thread)

| # | Build | Done when |
|---|---|---|
| M0 | `remix_game` from Soap Carving; own save key; title and description saved; Soap Carving text removed from player view | remix link seen in the public record; draft loads; save isolation test passes |
| M1 | Ice material and Chip step with 3 friends (penguin, puppy, kitten), shards, chunks, Gentle bar | 360x780 shots read as ice with a friend inside; chip feels as crunchy as Soap Carving (side-by-side video) |
| M2 | Warm, Dress, Cocoa steps; before/after; result card; next block slides in; region 1 complete (6 friends) | full friend loop 45-60 s in the bot playtest; all steps labelled in 8 languages |
| M3 | Snow Village, friend of the day, retention kit, FTUE spotlight, cinematic beats, music | FTUE passes the spotlight tests; village shots at 4 phone sizes; first load <= 2 s throttled |
| M4 | Regions 2-6 (36 friends), tools and cosy items, polish, full QA | all automated checks green; full playtest; complaints checklist clear; coordinator review 10/10 |
| Release | first publish in the window of §9 by the coordinator | live in the public record; day 1-7 measurement on web and app |

Estimate (GUESS): M0-M2 one day, M3 one day, M4 one to two days.

## 13. What Larisha decides

1. Yes or no to this plan (nothing is built before her yes).
2. The title (team recommends **Ice Chip Rescue**).
3. The cover, made by her as always, before the first publish.
