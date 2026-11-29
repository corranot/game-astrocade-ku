# Mow Mow Meadow: the Duck's Pond restoration (update plan, 29 Nov 2026)

Why: Players' Choice scores retention and the share of sessions past 5 minutes (p50, p75). The study of the
restoration game that entered the pool in two days (`production/market/2026-11-29T1200-waterpark-study/report.md`)
shows one saved journey in one place, a new tool every 1 to 2 minutes, a before/after reveal and an opening with
paying visitors. Mow Mow Meadow is in its first 48 hours, so an update now is re-evaluated. This is an update to an
existing game (no new mode, the loop stays), so it is built straight after this plan.

## What changes, in one line

The third garden, Duck's Pond, becomes an overgrown old meadow that is brought back over six saved stages, each
with its own tool, ending in a before/after reveal and a ribbon-cut opening with visitors who pay.

## Pushback (what the need does not justify, so it is left out)

- No new controls and no new mechanic per tool. Every tool is the one thing the game already teaches: drive Buzzy
  over a spot. Each tool has its own look, sound, effect and reaction, so it feels new without a new rule to learn.
- No decor shop or visitor economy sandbox after the opening. The visitors pay for a minute and then stay as life in
  the garden; a decor layer is a later update if the bucket data asks for it.
- No new garden index. Inserting a garden would shift every saved index, friend and district boundary. The
  restoration lives in garden 3, which every player reaches in about 1.5 minutes.

## Placement and timing

Garden 3 is reached after about 1.5 minutes, so the journey covers the 2 to 5 minute and the 5 to 10 minute
buckets. It grows from 12 x 15.5 m to 14 x 19 m so the mow stage is a real job. Target times (bot, first session,
upgrade levels as usual at that point):

| # | Stage | Tool on Buzzy | Spots | What the player does | Target |
|---|---|---|---|---|---|
| 1 | Mow | the deck (as now) | lawn to 90% | mow the wild meadow | 80 to 110 s |
| 2 | Rake | a rake behind | a leaf layer in 9 drifts | drive over the leaves: they fly up and clear, like mowing (to 93%) | 50 to 70 s |
| 3 | Trim | hedge shears on the bonnet | 22 shaggy shrubs: 8 hedges along the side fences, 14 loose on the lawn | drive up to each hedge: it snips into a neat dome | 45 to 60 s |
| 4 | Fix | a hammer | 8 broken fence gaps | drive to each gap: the planks jump up and are nailed in | 40 to 55 s |
| 5 | Water | a watering can | dry cracked soil in 8 patches | drive over the dry soil: water sprays, it turns green (to 93%) | 50 to 65 s |
| 6 | Plant | a seed bag | 20 seed mounds spread over the lawn | drive over each mound: a flower bush grows | 50 to 65 s |
| - | Reveal | | | before/after wipe of the whole garden | 4.5 s |
| - | Opening | | the ribbon at the gate | drive through the ribbon: it snaps, visitors walk in and pay | 8 s |

Measured with the flow-test bot (straight lines at full speed, so a lower bound for a child with the stick): mow 96 s,
rake 44 to 73 s, trim 10 s, fix 11 s, water 30 to 48 s, plant 19 s, reveal and opening about 10 s: about 4 minutes
in garden 3, so a first session passes 5 minutes there for the bot and later for a player. The spot stages stay
short on purpose: each spot is a quick reward and a change of pace between the two sweeping stages.

The first target was 6 to 8 minutes in one place; the lane goes on as before afterwards. Every spot pays a few coins and plays
its tool's sound (a reward every 6 to 8 s), every finished stage pays a stage bonus with a stamp chip, and each new
tool gets a short camera beat at the hero (Buzzy, Nilo and the new tool, 2.2 s). All counts, radii and coins are
in `restore` in `game_config.json`.

## Rules

- Stage 1 is mowing as in any garden; reaching 90% gives the first star but does not open the gate; it starts
  stage 2. Mowing on for 97% and 100% still gives stars at any later stage.
- Rake and water are coverage layers like the lawn itself (a first test with 8 piles and 7 patches took 6.5 s and
  12 s, far too short to be a real job): a cell grid of leaves or dry soil on reachable lawn, swept by the deck's
  width, paying every 10%, done at 93%. The layer is saved as a short run-length string (`rest.cov`).
- A stage's spots are placed from the garden's seed on lawn Buzzy can reach: 2.0 m apart within a stage, 1.4 m
  from other stages' things (so 22 shrubs and 20 mounds fit in 14 x 19 m); the side hedges and fence gaps alternate
  in 8 slots per side fence, and the rest of the shrubs stand loose on the lawn. A spot counts when Buzzy's centre comes within its radius.
- The gate stays shut (with a ribbon) until the opening. The finish card and the next garden follow the opening.
- Save: `rest = { st, got, cov }` (stage 0 to 7: 0 mow, 1 rake, 2 trim, 3 fix, 4 water, 5 plant, 6 ready to open,
  7 open; `got` = spots done in the current stage). A save from before this update that already finished garden 3
  counts as open; one standing in garden 3 with its star resumes at stage 2. A late save merges by the higher stage.
- The guide trail and the edge arrow run from Buzzy to the nearest spot still to do, then to the ribbon.

## Art

- Before: tall wild grass (as now), autumn leaf piles, shaggy overgrown hedges, gaps in the side fences with planks
  lying in the grass, brown cracked dry patches, bare soil mounds with a little seed sign.
- After: stripes, tidy domed hedges with a few flowers, fresh fence panels, green lawn, flower bushes in five
  colours, bloom across the lawn, ribbon bunting at the gate.
- Every model is built from the shared kit (painted, merged, one draw call per kind), in the district palette.

## VFX and audio per interaction

- Rake: leaves fly up behind Buzzy as it sweeps, rustle, the leaf layer fades where it passed.
- Trim: three snips in rhythm, green leaf confetti, the hedge squashes into its neat shape with a small bounce.
- Fix: three hammer knocks with sparks and dust, the planks hop upright one by one.
- Water: a spray of drops from Buzzy, the cracked soil turns green where it passed, a sparkle.
- Plant: a soft pop, a sprout that grows into a bush, petals and a grow sound.
- New tool: the tool drops onto Buzzy with sparks, Nilo cheers, a chime; a chip names the tool.
- Stage done: confetti, a ribbon sound, a chip "Stage n of 6 done", the neighbour claps.
- Reveal: the before picture (drawn by the game from the garden's starting state at the same camera) covers the
  screen and a glowing line wipes it away to show the garden now, with "Before" and "After" labels, a rare sting
  and fireworks. Opening: the ribbon snaps, confetti, the party tune, visitors run in and wave, coins pop above them.

## UI

- No new HUD row. During stages 2 to 6 the progress pill shows the stage: its bar fills with the spots done, the
  big number is only the current stage's own progress (`3/20`, or `45%` for rake and water) and the caption names
  the stage and its place (`Stage 6/6: Plant`), so two fractions never sit side by side. Captions that would be cut
  off shrink to fit (down to 70%). Toasts ("Garden restored!", "New tool: ...") take the goal line's slot and fade
  in place; they never slide over the coin or progress pills. Notification dots sit on a button's corner, clear of
  its icon and label. The goal line says what to do now
  ("Rake up the leaf piles"). Every text in seven languages, checked at 360 x 640 and 360 x 780.
- The reveal overlay has two labels; nothing in it is touchable and it never blocks the stick.

## Performance and load

- New code is one module (`restore.js`, about 10 kB) loaded with the rest; nothing new before the first picture,
  since garden 3 is built later. About 40 spots in merged meshes per kind: 6 to 10 extra draw calls in garden 3.
- The before picture costs one extra render, once, at the reveal.
- Load is measured before and after with `tools/load-time.js`; the frame budget with the hidden fps readout and the
  bundle test.

## Test plan

- Unit (`logic.test.mjs`): spot placement (count, spacing, reachable, deterministic), stage advance, save clean,
  migration from an old save and merge.
- Flow (`tools/mow-restore-test.js`, new): a bot plays the whole restoration from a fresh save; checks every stage
  advances, coins are paid, the gate stays shut until the opening, the save resumes mid-stage after a reload, the
  card appears only after the opening, and times each stage.
- Layout test re-run at 360 x 780 and 360 x 640 in seven languages with the stage pill on.
- Screens at 360 x 780 (2x crops of the pill and goal line): every stage, the reveal, the opening, one real-flow
  screen. Feed handover (edit then play) on the saved draft.

## Milestones

1. Plan (this file). Done when committed.
2. Build: config, logic, `restore.js`, game wiring, UI, strings. Done when the bot finishes the journey without
   errors.
3. Checks and shots. Done when unit, flow and layout tests pass and the screens pass review.
4. Draft saved through the Astrocade tools and pulled back identical; feed handover checked. No publish here.
