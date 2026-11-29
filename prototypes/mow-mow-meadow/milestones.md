# Mow Mow Meadow: milestone log

Evidence lives in `production/qa/evidence/mow-mow-meadow/` (copies in the shared project files under `new-sim/m<N>/`).
Scores use the 10-category visual scorecard (1 to 3) from `threejs-aaa-graphics-builder`.

## M0 (28 Nov 2026): the cut

Go. Mask texture plus tiled instanced blades cut cleanly; Nilo sits on Buzzy on the chibi base.

## M1 (28 Nov 2026): the whole loop in gardens 1 and 2

What works: drive, cut, bales, coins, finds (friend, toy, hat, coins), stars at 90/97/100%, gate, finale bloom,
lane with three upgrade pads, garden 2 with flower beds, receipt, album, shop, save, FTUE steps, guide trail,
cinematic beats, seven languages (Arabic mirrored).

Checks run:

| Check | Result |
|---|---|
| `node --test prototypes/mow-mow-meadow/logic.test.mjs` | 12 of 12 pass (layout, cutting, stars, save, economy, reachability of every grass cell, gate reachable in all 12 gardens, languages) |
| `node tools/lint-game.mjs` and `bash tools/ci-checks.sh` | pass |
| `node tools/astrocade-bundle-test.js` | no errors, no fails; bundle 266 KB; starts in the feed, moves before touch, tap reaches the game |
| Bot run (path-planning bot, stepped) | garden 1: first bale 4 s, first find under 5 s, star 1 at 20 s, finale 25 s; in garden 2 by 30 s; a child is expected to take two to three times as long |
| `node tools/load-time.js` (4G, CPU x4, software GL) | library ready 0.45 s; game script about 1.2 s; first frame 3.6 to 4.2 s, of which about 2.5 s is software-GL shader work that a phone GPU does not pay. Real-phone number still to be measured |
| Render budget (software GL counts) | garden 1: 84k to 94k triangles, 40 to 45 draw calls; two gardens loaded: about 140k, 50 calls |
| HUD grid | 360x640, 390x844, 430x932, 768x1024 and Arabic: equal margins (16 px at 360), one height for pills and buttons, 8 px gaps; pad price labels hide under the button column |

Scorecard (active play, 390x844):

| Category | Score | Evidence |
|---|---|---|
| Art direction | 2.5 | one storybook palette across grass, kart, cottage, HUD paper |
| Hero | 2.5 | Nilo on the anatomical chibi rig, Buzzy with eyes, hopper, bonnet riders |
| Obstacles | 2 | beds, rocks, bushes read clearly; little variety until garden 3 |
| Rewards | 2.5 | bales, coin flight, find beats, gift box, pads with fill rings |
| World | 2 | cottage, fence, lane plaza, trees and wild flowers; far layers still plain |
| Materials | 2 | shared kit with vertex gradients; grass shader with stripes and roots |
| Lighting | 2 | sun plus hemisphere, soft shadow, no post yet |
| VFX and motion | 2 | clippings, dust, sparkles, rings, confetti, bloom wave; flowers of the bloom are flat |
| UI | 2.5 | paper HUD on the 8 px grid, album, shop, receipt |
| Performance evidence | 2 | counts above; no real-device FPS yet |

Average 2.2. Weakest and next: far background layers, bloom flowers, post (M4), real-device FPS.

Changes from the plan, with reasons:

- Camera: fov 46, pitch 52, distance 15 to 20 (the planned framing showed fogged far ground at the top of a portrait frame).
- Grass: 0.5 m tall (0.8 extra tall), blades in 6 m tiles with 50/90/140 blades per m2 by quality tier, instead of one global cap that left large gardens sparse.
- Districts: Clover Lane is gardens 1 to 6, Windmill Hill 7 to 9, Lantern Lake 10 to 12 (the plan's tables disagree; this follows sections 6.3 and 8). Parties after gardens 6 and 12.
- The lane between gardens is a 7.4 m plaza, so the three pads sit beside the path, never on it.
- Three.js comes from the CDN through an importmap (Astrocade bundles plain modules); tuning lives in `game_config.json`.
- The mower's collider is a 0.8 m circle centred on the body; props keep a mower-width from fences so no grass is out of reach.

## M2 (28 Nov 2026): M1 review fixes, garden toys, parties, daily garden

Evidence: `production/qa/evidence/mow-mow-meadow/m2-*.jpg` (two contact sheets and 14 frames).

M1 review fixes:

- Mow reveal: the mask stores a stripe tone per cut (light going north, dark going south), a soft sheen on cut
  grass, and the finale grooms the lawn into tidy 2.6 m stripes with five-petal flowers.
- Lighting: warmer key (2.3) and brighter fill (1.25), softer shadows; Windmill and Lantern palettes brightened
  (Lantern is a pink-lilac sunset, not a night).
- World beyond the fence: cottage, hedges and trees outside, village cottages and far trees, a laundry line that
  sways, butterflies and two birds.
- HUD: pad price labels carry the upgrade's icon and hide under the top rows, the button column and the side
  margins, so nothing overlaps or clips at 360 px; Arabic mirrors exactly.
- Camera: three-quarter follow (yaw 22, pitch 45, distance 13 to 17.5), stick input rotated to match.
- First frame: quality starts low for 8 frames, Nilo, outside scenery and wildlife build one job per frame after
  the first picture. 4G profile, software GL: first frame 1.73 to 1.81 s (was 3.6 to 4.2 s).
- Upgrade pads show an icon badge.

New in M2:

- Garden toys (`toys.js`): duckling parade from the pond, molehills that pop a toy, orchard apples, sheep that
  munch the edge, sprinklers that wet the grass (wet pays more), mushroom rings, fountain spray.
- District party after gardens 6 and 12: the district's neighbours dance on the lane under bunting, confetti,
  a camera beat and a one-time coin gift.
- Daily garden: one seeded garden per day from garden 2 onward, with its own neighbour and a three-star gift.
- Mower fit: 1.0 m collider, the deck springs narrower near fences and rocks, blades are cut under the body.
- Grass detail by distance: far tiles draw fewer blades.

| Check | Result |
|---|---|
| `node --test logic.test.mjs` | 13 pass (adds: every grass cell reachable, every garden's promised feature present) |
| `node tools/lint-game.mjs`, `bash tools/ci-checks.sh` | pass |
| `node tools/astrocade-bundle-test.js` | 296 KB, no failures |
| `node tools/load-time.js` (4G) | first frame 1.73 and 1.81 s |
| Render budget (software GL counts, middle tier) | 171k to 193k triangles at the start of gardens 6 and 9 (was 256k); 280k with a party on the lane; 470k for the 1.8 s three-star pull-back |
| Bot | gardens 2, 3, 6 finished to three stars; party fired after garden 6; daily garden entered and mown; gardens 7, 9, 11, 12 mown 30 s each with no error |

Scorecard (0 to 10 per frame, from the retained frames):

| Frame | Score | Note |
|---|---|---|
| First frame with spotlight, 360x640 | 7.5 | hero reads; the lane takes the lower half of the frame |
| Ducklings, garden 3 | 8 | cottage, pads, pond, parade, three-quarter hero |
| Receipt and finale, garden 2 | 8 | stripes, flowers, confetti, neat receipt |
| Finished garden | 8.5 | the prettiest frame, as asked |
| District party | 8 | neighbours, bunting, confetti |
| Windmill Hill | 7.5 | chequer pattern reads; palette still a little acid |
| Lantern Lake | 7.5 | bright now; trees still dark, lanterns and fireflies come in M3 |
| Daily garden | 8 | |
| HUD at 360, 390, 430, 768 and Arabic | 8.5 | one grid, equal margins, mirrored |
| Album and shop | 8 | |

Open, carried to M3 and M4: Windmill and Lantern art pass (below 8 today), selective bloom on flowers (no post
pass yet), the three-star pull-back triangle spike, real-device FPS.

## M3 (28 Nov 2026): M2 review fixes, districts 2 and 3, share and leaderboard

Evidence: `production/qa/evidence/mow-mow-meadow/m3-*.jpg` (three contact sheets and 11 frames).

M2 review fixes:

- First frame: a new player's Buzzy has already cut a 3 m stripe and turned to face the camera; the first
  spotlight dims the scene by 0.1 instead of 0.4. Bright from the first picture, both faces readable.
- Camera: follow yaw 38, pitch 42, so normal driving shows Buzzy and Nilo from the three-quarter side.
- Sheep tiles: sheep now munch a continuous strip with the same stripe tone and sheen as the mower's cut.
- Light: Lantern Lake grass, foliage and fog brightened to the warm look of the finished-garden frame. Found on
  the way: the meadow ground plane ended at z = -300, so gardens 11, 12 and the daily garden stood on bare fog
  colour; it now runs under all of them.
- No-clip sweep (`logic.test.mjs`): in every garden the mower is pushed 6,000 steps into fences, rocks, bushes,
  trees and the pond with the widest deck. 72,000 poses: body never closer than 0.25 m to a solid (0 clips),
  deck corners outside in 0 poses. To get there: the collider is 1.0 m, the gate gap fits the 0.75 m body, the
  deck sits closer to the body, springs narrower and slides back under the body near obstacles
  (`L.deckFit`). Neighbours step out of Buzzy's way and party guests stand beside the lane, outside where it
  can drive. Flower beds are driven over on purpose (the flowers bow). Houses, the mill and lamp posts stand
  outside the lane walls.

New in M3:

- Windmill Hill: a mill with turning sails beside the lane. Lantern Lake: lamp posts along the lane and the
  fence, fireflies around Buzzy.
- Share chip at the district party (only when the host offers sharing; title and text, no image).
- Leaderboard: lifetime square metres, sent quietly at each receipt.

| Check | Result |
|---|---|
| `node --test logic.test.mjs` | 14 pass |
| lint, `ci-checks.sh`, bundle test | pass; 301 KB, no failures |
| `node tools/load-time.js` (4G) | first frame 1.55 and 1.64 s |

Scorecard (0 to 10 per frame):

| Frame | Score | Note |
|---|---|---|
| First frame, 360x640 | 8.5 | bright, faces, stripe, cottage |
| Clover play (ducklings) | 8.5 | |
| Finished garden, party | 8.5 | guests beside the lane, share chip |
| Windmill play (sheep strip) | 8 | |
| Windmill lane | 8 | mill is at the frame edge; pads and faces read well |
| Lantern play | 8 | bright; fireflies are small square points |
| Lantern overview | 7.5 | lanterns are small at this distance |
| Daily garden | 8 | |
| HUD at four sizes and Arabic, album, shop | 8.5 | |

Open for M4: glow pass evidence (the bloom pass waits for 30 smooth frames and never switches on in software
GL), round fireflies, larger lanterns, the three-star pull-back triangle spike, a measured mid-phone FPS number,
the full 10-minute bot run.

## M4 (28 Nov 2026): M3 review fixes and the final package

Evidence: `production/qa/evidence/mow-mow-meadow/m4-*.jpg` (contact sheets for Clover, Windmill, Lantern and the
HUD, the daily garden, and 10 frames).

M3 review fixes:

- District identity, all from `game_config.json` (`districts[i]`): grass palette and blade height, fence, lane,
  houses and roofs, foliage, sky, sun and fill.
  - Clover Lane: morning, green lawn, white picket fence, coral roofs. Mechanics: ducklings, molehills, apples.
  - Windmill Hill: golden afternoon, tall wheat-gold grass that cuts to lime, open wooden rail fence, haystacks,
    the mill with turning sails. Mechanic: the sheep flock that mows beside Buzzy.
  - Lantern Lake: dusk, teal grass, plum fence, violet lane, large warm lanterns each with a pool of light,
    fireflies, Buzzy's headlamp on the grass. Mechanics: sprinklers and glowing mushroom rings.
  - Daily garden: a festival, pink-tipped grass that cuts to mint, blossom trees, bunting all along the fence.
- Stripes everywhere: the cut tone is crossed with 1.3 m mower lanes, so a single pass mid-garden already shows
  light and dark bands with sheen; the finale still combs them into wide tidy stripes.
- Camera: yaw 45, pitch 40 (an isometric three-quarter view). Mowing along any fence shows Buzzy and Nilo from
  the side, never straight from behind. HUD sheet re-shot from this build.
- Price chips sit above their own pad, lift above Nilo when the hero stands there, and keep an 8 px gap.
- During a far camera pull-back the grass thins (`lawn.wideMin`), so the three-star beat no longer spikes.

Final package:

| Check | Result |
|---|---|
| `node --test logic.test.mjs` | 14 pass |
| No-clip sweep | 72,000 poses in 12 gardens with the widest deck: body never closer than 0.15 m to a fence, rock, tree or pond; deck corners outside in 0 poses |
| lint, `ci-checks.sh` | pass |
| `node tools/astrocade-bundle-test.js` | 305 KB, no failures (includes the feed handover case) |
| `node tools/load-time.js` (4G) | first frame 1.59 and 1.90 s |
| Bot session (new save, path-planning bot, 14 min of game time) | no page error; first bale and first friend inside 12 s; garden 2 at 0.5 min, 3 at 1.2, 4 at 2.2, 5 at 3.7, 6 at 5.6, 7 at 7.9, 8 at 10.1, 9 at 12.5; still mowing garden 9 at 14 min with 3 gardens, the daily garden and every replay left. The bot drives perfect lanes without pausing; a child is expected to take two to three times as long |
| Game logic cost | 0.04 ms per step on this machine (0.16 ms at 4x CPU throttle) |
| Render counts (software GL) | middle tier 160k to 200k triangles, 35 to 50 draw calls; high tier 250k (Clover) to 390k (Lantern), 80 to 130 calls |

Not measured: frames per second on a phone GPU. This container renders in software (about 2 to 7 FPS at any
quality, which says nothing about a phone). A real number needs the game on a device: either a draft on
Astrocade opened on a phone or Chromebook, or the folder served to a phone. Until then the evidence is the
counts above and the adaptive quality tiers.

Scorecard (0 to 10 per frame):

| Frame | Score |
|---|---|
| First frame, 360x640 | 8.5 |
| Clover play, finished garden, party | 8.5 |
| Windmill play and lane | 8.5 |
| Lantern play | 8 |
| Lantern lane and pools | 8 |
| Daily garden | 8.5 |
| HUD at four sizes, Arabic, album, shop | 8.5 |

Honest list, still plain or unproven:

- Phone FPS is unmeasured (above).
- The glow pass (bloom on lanterns, sparkles and flowers) only switches on after 30 smooth frames, so no
  screenshot here shows it; it needs the same device check.
- Lantern lamp posts are bleached below the light pool; the pool is a flat overlay, not real light.
- The bot buys upgrades in a fixed order, so the economy late in the run (2,300 coins unspent at 14 min) is
  not tuned by play.
- No human child has played it yet; session length is projected from the bot.

Players' Choice estimate (formula: retention x 15 + share of sessions over 300 s x 10 + 0.033 x p50 + 0.01 x p75):
with the bot's pace doubled for a child, a session that plays District 1 runs 11 to 17 minutes. Taking a
cautious p50 of 300 s, p75 of 700 s, 45% of sessions over 300 s and 10% return: 1.5 + 4.5 + 9.9 + 7.0 = 22.9.
A weak case (p50 180, p75 420, 30%, 6%) gives 14.0; a strong case (p50 420, p75 900, 55%, 14%) gives 30.5.
These are projections, not player data.

Sign-off by discipline: Creative yes; Art yes (Lantern pools noted); Retention yes on projection; Audio
unchanged since M1 (no new stings for the district props); UX yes; QA yes for logic, no-clip, bundle and load,
open on phone FPS.

## M5 (28 Nov 2026): M4 review fixes and the private draft

Private draft created (not published, no thumbnail touched): game `01M8GVJ830TW5T0VFCA38YYH9C`, version
`01M8GVMW41X36GXT047D6WMG39`.

Review fixes:

- **Faces in the HUD sheet**: the follow camera was right (yaw 45); the capture harness drove straight away from it.
  The harness now drives toward the camera, and Nilo also glances toward the camera (`camera.glanceK`, `glanceMax`),
  holding his side when driving straight away so the head never flips.
- **Lantern**: brighter cut and stripe tones, and a soft glow under Buzzy (`comfort.heroGlowM`, `heroGlowK`) so the
  hero always reads in the tall teal grass.
- **Windmill**: stripe contrast raised to match Clover. Price chips are placed against Nilo's projected screen box
  and keep an 8 px gap from each other, so a chip never sits on the hero.
- **Arrow glyph**: it was the guide arrow; it is now a styled coral arrow with a cream outline that bobs, pointing
  from the hero to the goal.
- **Hidden FPS readout**: tap the progress bar five times within two seconds; a small chip at the bottom left shows
  `fps · low · q` (average, slowest recent, quality tier). Five taps again hides it.

Fresh-eyes bug hunt (fixed in this pass): the daily garden had no music key or tempo (sound broke there); a
mid-line comment swallowed the lawn's wind, push and stripe settings; a late save from an earlier day could bring
yesterday's daily stars into today; lane lamps and party guests overlapped the cottage and the neighbour in
Lantern; the finale posted the score twice; a find under a sheep's bite now reveals at once; the hero glow is
disposed on destroy. Left as is: the deck front can poke about 0.2 m through a closed gate.

Checks on the build pulled back from the draft: 17 files byte-identical to the upload set; bundle test 308 KB,
`fail []`, no errors, start 1.3 s; load time on 4G 1.70 and 1.94 s to playable (slow 4G 3.3 to 3.5 s); 14 unit tests
pass including the no-clip sweep; lint and CI checks pass.

Sheets: `production/qa/evidence/mow-mow-meadow/m5-sheet-*.jpg` and `/mnt/project-files/new-sim/m5/`.

Still open: phone FPS (to be read from the hidden readout on a real phone), the glow pass on real hardware, a child
playtest.

## M6 (28 Nov 2026): words on everything

The owner tried the private draft and found everything without text confusing. Every element now carries words,
in all seven languages (125 new strings each). Draft version `01M8H1VYAZKR6X5PGFS43JKZ8H`.

| Element | Before | Text added |
|---|---|---|
| Coin pill, progress pill | icon and number only | captions "Coins" and "Mown" |
| Sound, album, shop, skip buttons | icon only | captions "Sound", "Album", "Shop", "Skip" |
| What to do now | nothing | a goal line under the top row, always on |
| The three goals (90, 97, 100%) | three stars on the bar | goal line: "Mow 90% to open the gate", then "Mow 97% for 2 stars", "Mow 100% for 3 stars" |
| Gate | opens with a camera beat | "Gate open!" chip, then "Drive through the gate" |
| Tutorial steps | hand, ring and spotlight only | one sentence per step ("Drag to drive", "Drive over the tall grass", "Grab the bale for coins", "Find the hidden friend", "Drive through the gate", "Stop on the pad to upgrade", "Open your album") |
| Upgrade pads | icon and price | name and price ("Wide deck 150"); the goal line says "Stop on the pad to upgrade" |
| Upgrade bought | effects only | "Wide deck: level 3" chip |
| Friend, toy, hat found | toy count only | "New friend: Firefly", "Toy found: Duckie 8/36", "Golden toy: ...", "New hat: ..." |
| Flow ribbon, party, daily gift, share | icons | "Ribbon: Flow", "Garden party!", "Daily gift!", "Share" |
| Garden greeting | face and garden name | plus the district name (Clover Lane, Windmill Hill, Lantern Lake) |
| Receipt | icons, numbers | "Tip", "Ribbons", "Share" |
| Album and shop tabs | icons | a word under every tab |
| Album cells | pictures | a name under each friend, neighbour, toy and hat ("?" until found), and one line that says what a tap does |
| Ribbon cards | three ribbon icons | "Gentle", "Stripes", "Flow" |
| Upgrade cards | name, pips, price | effect and level ("Cuts wider · Level 2"), "Buy" or "Max" |
| Looks | swatches, a lock | "Opens at garden N", "On" on the one in use |
| Settings | five round icons | labelled switches ("Sound: On", "Calm mode: Off", "Tutorial") |

Left as pictures on purpose: colour swatches (their section has a name and a price), and the garden toys in the
world (sprinklers, sheep), which only react to play.

Layout: captions sit in a 24-unit band under the 80-unit pills and buttons, the button column keeps a 16-unit gap
below each caption, and the goal line shares the row of the second button. A text-fit report over every screen at
360x640 in all seven languages finds no clipped or overflowing text.

Checks: 14 unit tests pass; lint and CI checks pass; build pulled back from the draft is byte-identical (17 files);
bundle 315 KB (was 308), `fail []`; 4G load 1.85 to 2.30 s to playable over three runs (was 1.70 to 1.94).

Scorecard (10 categories, 360x640): HUD play 8.5, tutorial 8.5, pads 8, receipt 8, album 8.5, shop 8.5, Arabic 8.

Sheets: `production/qa/evidence/mow-mow-meadow/m6-text-*.jpg`, `/mnt/project-files/mow-mow-meadow/text-labels/`.

### M6 round 2 (28 Nov 2026): four review fixes

| Gap | Cause | Fix |
|---|---|---|
| Pads screen without the hero | The capture teleported the mower while a camera beat still held the frame; in play the same could happen for a moment after a far jump | The follow camera snaps when the hero is further than `camera.snapK` of the camera distance away and no beat runs; the pad hint and the guide share `padGoal()`, so the dots run from the hero to the nearest pad Buzzy can pay for; a pad label that would sit under the button column moves beside it by its own width |
| Receipt over the HUD row | It was centred on the stage | It sits on the goal line's row, between the same margins, and stops one gap before the button column; the goal line hides while it shows; the tip label sits above the amount so Arabic fits |
| Weak Coins and Mown captions | Outlined white text on bright grass | Every caption is a soft dark chip, same height as before |
| One 4G run over 2 s | The proof that every blade can be cut ran the mower from every standpoint at boot | A coarse pass, then standpoints with nothing left in reach are skipped (same gardens, byte for byte); the first garden's layout is worked out while the 3D library downloads |

Guide dots are coral so they read on the sand lane as well as on grass.

Checks: 14 unit tests, lint, ci-checks, bundle 317 KB `fail []`; text fit clean in 7 languages at 360x640.
4G load to playable, six runs: 1.75, 1.76, 1.61, 1.73, 1.68, 1.52 s (the M5 build measured 1.79 to 2.08 s in the same hour).

Scorecard (360x640): HUD play 8.5, pads 8.5, receipt 8.5, Arabic receipt 8.5.

Sheets: `production/qa/evidence/mow-mow-meadow/m6-r2-*.jpg`, `/mnt/project-files/mow-mow-meadow/text-labels/r2-*.jpg`.

## M7 (28 Nov 2026): tidy HUD, 1:1 stick, music, and a garden that is alive

Four owner notes on the M6 draft, answered in one batch.

### A. HUD on one grid

Spec (design units, 1 u = frame width / 900): margin 32, pill and button height 80, gap 16, button width 112,
small label height 56, radius 28. The frame is a phone-wide column, centred on a tablet.

| Element | Issue | Fix |
|---|---|---|
| Top row (coins, progress, sound) | Three heights and baselines | One row of the grid: same top, same height, captions on one baseline |
| Goal line | Width followed its text; moved when buttons appeared | A fixed strip under the top row, ending with the progress pill; chips and the receipt use the same strip |
| Button column | Unequal sizes and gaps | One column on the end margin, equal size, one gap; mirrors for Arabic and for left-hand play |
| Receipt, chips | Centred on the stage, over the HUD | On the strip, between the same margins |
| Panels | Top edge and height differed per tab | One top edge (72% tall), equal cells and cards, prices right-aligned, tabs on the start margin, close button on the end margin |
| Map badges | A two-line name made its row taller | Rows share one height |
| Pad labels | Could sit under the Skip button; hugged the screen edge; showed over open panels | Kept clear of the whole button column, one margin from the screen edge, hidden while a panel is open |
| Letterbox bars | Covered the HUD in camera beats | A soft vignette; the HUD stays readable |

`tools/mow-layout-test.js` measures every element against the spec (1 px tolerance) at 360x640, 390x844,
430x932 and 768x1024, in Arabic at 390x844 and 360x640, and checks text fit in es, vi, hi, bn and id at 360x640,
on 17 screens each: 4,961 measurements, 0 off. No text was made smaller.

### B. Stick 1:1

Root cause: the stick was mapped with the camera's yaw only, so with the camera pitched 40 degrees a diagonal
thumb drove Buzzy 11.4 degrees off; the velocity vector was eased, the heading took 767 ms to follow, and the
stick's base drifted under the thumb.

Fix: `screenToGround` inverts the camera's ground projection (unit tested, 4 cameras x 16 angles); the stick sets
the travel direction directly; the origin is fixed where the thumb lands, with a ring and a knob; dead zone 8 px;
speed scales with the drag up to 44 px.

| State (16 angles each) | Before | After |
|---|---|---|
| Garden 1, follow camera | 11.4 deg off, heading 767 ms | 0 deg, travel 17 ms, heading 100 ms |
| District 2 garden | 11.4 deg off, heading 767 ms | 0 deg, 17 ms, 100 ms |
| District 3 garden | 11.4 deg off, heading 767 ms | 0 deg, 17 ms, 100 ms |
| Pads street | not measured | 0 deg, 17 ms, 100 ms |
| After a camera beat | not measured | 0 deg, 17 ms, 100 ms |
| During a turning beat | not measured | 0 deg, 17 ms, 100 ms |

Stick feel: no movement inside the dead zone, half drag 1.6 m/s, full drag 3.2 m/s, the base does not drift.
Test: `tools/mow-direction-test.js` (limits 3 deg, 100 ms travel, 150 ms heading).

### C. Music

Root cause: the bed was a single quiet sine pad, lost on a phone speaker. Each district now has its own band
(melody, chords, bass, light percussion), layers that join as the garden gets mown, fanfares that duck the bed,
crossfades between districts and a lighter mix in panels. It starts on the first touch, pauses in a hidden tab and
comes back, and the Music switch is saved.

`tools/mow-music-test.js`: level one second after the first touch, median over 20 s, peak, Music off and on,
feed handover, hidden tab, saved-off start. Numbers are in the checks line below.

### D. Alive

| Moment | Before | Added |
|---|---|---|
| First launch | Cut straight to play | Hello beat: Nilo waves, Buzzy wiggles |
| Driving into a new garden | Nothing | Intro beat that shows the garden with Buzzy in frame |
| Arriving in a district | Name only | Vista beat, name chip, confetti, sting |
| First friend, gift | Chip | Close beat when it happens near Buzzy, friend hops, Nilo's "wow" |
| Gate opens | Gate swung | Beat that turns to show gate and Buzzy together, sparkles |
| Garden party | Confetti | Orbit beat, neighbours dance, riders loop |
| Upgrade bought | Number changed | Orbit beat, puff, ring, emblem grows, fist pump |
| New hat | Chip | Reveal beat, hand to hat |
| Bump | Stop | Dust, leaves, spark, thud, Nilo holds his hat, Buzzy's eyes shut, neighbour hops |
| Milestones 25, 50, 75%, stars | Bar only | Confetti, rings, float text, fist pump, neighbour cheers |
| Pads | Static | Ring on step-on, charging sparks |
| Mowing | Clippings | Petal pops with the notes, wipe of the brow after a long stretch, squint in tall grass |
| Standing still | Statue | Looks about, stretches, pats Buzzy, sways, dozes with puffs |
| World | Still | Pollen, gusts, pond ripples, a leaping fish, chimney smoke, cloud shadows |
| Neighbours | Wave only | Watch Buzzy, wave, clap, cheer, hop, dance, idle gestures |
| Buzzy | Fixed eyes | Pupils look where it steers, lids, happy wiggle, sleepy |
| Panels | Popped | Content eases in (off with reduced motion) |

Beats run 1.6 to 3.4 s through the queue with a 20 s cooldown; a touch ends one, the stick keeps working during
it, and the camera returns to Buzzy. A beat for a place turns the camera behind Buzzy so both fit the tall
frame. Beats for small events play only when they happen near Buzzy.

No-clip sweep (`tools/mow-pose-test.js`): 44 sweeps over every act and four hats, smallest hand-to-head gap
0.9 cm. Budget under an effect storm: quality 3 peaks at 308 of 600 particles, 101 draw calls, logic 0.17 ms
per frame; quality 2 at 255 of 350; quality 1 at 169 of 180, 53 draw calls, cloud shadows off. Frame rate on a
real phone was not measured here (the test machine has no GPU).

### M7 checks

15 unit tests, lint and CI checks pass. Layout 4,961 measurements, 0 off. Direction: 6 states, 0 deg off. Music,
one second after the first touch: clover -24.9, windmill -22.0, lantern -17.1 dBFS (median over 20 s -22.7, -19.7,
-20.8; peaks -2.3, -3.5, -1.7 dBFS, no clipping); Music off drops the mix to the garden sounds (-36.5 dBFS) and
is kept in the save; music plays after the feed handover and after a hidden tab. No-clip sweep passes. Bundle
349 KB, `fail []`. 4G load to playable, four runs: 1.72, 1.76, 1.72, 1.63 s.

Proof: `production/qa/evidence/mow-mow-meadow/m7-*.jpg`; full sets in `/mnt/project-files/mow-mow-meadow/`
(`hud-grid/`, `controls/`, `audio/`, `alive/`).

### M7 round 2 (28 Nov 2026): cinematics as shots, acting that reads from the game camera

One review batch on M7. The HUD grid and panels, the 1:1 stick, the music, the hello beat, Buzzy's expressions,
the neighbour acts, the ambient effects and the corner framing are unchanged.

**A free camera for beats.** A beat may now carry a `shot`: keyframes of camera point and look-at point (either
may follow something that moves). The look leads the move, a beat can open on a cut, and the way in and out
turns round the subject at a blended distance, so it never dives through Buzzy. Hero cameras stand off by the
deck width, so a wide deck is never cropped. While a beat's camera is away from Buzzy (`away`), Buzzy crawls
(`cine.awaySpeedK`). Pad labels and the guide arrow hide during every beat.

**The stick during a shot.** A touch skips any beat; a free-camera shot then cuts straight back, so the stick is
1:1 with the picture from the first frame. When a shot starts while the thumb is already down (a hat found while
mowing), the stick keeps the gameplay view's directions, so Buzzy holds its course instead of swinging round with
the cut. `tools/mow-direction-test.js` has a state for it (`during a free-camera shot`).

| Beat | Shots |
|---|---|
| Garden intro | Cut to the neighbour waving over the fence, sweep to the garden's landmark (pond, first bed), cut to Buzzy in profile with a slow push in |
| District arrival | The district landmark against the sky (windmill, lanterns) with the district name on the strip, the garden's landmark, Buzzy in profile |
| Gate | Along the fence at the gate swinging open with sparkle and dust, the neighbour cheering in the gateway, then back to Buzzy |
| Party | Staged where Buzzy stands: the district's neighbours gather behind Buzzy facing the camera, collected friends hop beside it, bunting behind them, fireworks overhead; the camera swings across the front |
| Upgrade | A thin puff, then the new part pops with a gold ring and sparks while Buzzy wiggles; front view for the deck, front three-quarter for the engine, rear for the baler |
| Hat | Front three-quarter with Buzzy whole in frame; the hat lands on Nilo, arms up |
| First friend | Cut to the friend close in the foreground with Nilo's surprise behind, then the friend rides on the bonnet in a front view |

**Nilo plays big.** Cheer, fist pump, wave and wow reach up and out past the hat brim, the arm stretches and the
mitten grows while it acts (cartoon stretch, joints still inside their ranges), the look turns neck and chest, and
Nilo hops in the seat with a squash. Sparks above Nilo mark a cheer.

**Passengers have seats.** Three seat slots on Buzzy (bonnet top, hopper lid behind the seat, left fender); each crawler takes its own.
The no-clip sweep now includes passengers: 44 sweeps over every act and four hats, smallest hand-to-head gap
3.9 cm, smallest hand-to-passenger gap 3.9 cm, seats 49 cm or more apart.

**Coin pill.** Counts shorten from 10,000: 99.9K, 123K, 1.2M. The layout test checks the number stays inside
the pill and off its caption at 99,929 and 1,234,567 on every size.

**Checks.** 15 unit tests, lint and CI checks pass. Layout 4,983 measurements, 0 off. Direction: 7 states, at
most 0.8 deg off (0 during a free-camera shot). Music test passes (clover -24.9, windmill -22.6, lantern -17.8
dBFS one second after the first touch; Music off drops to -36.5 dBFS). No-clip sweep passes. Bundle 360 KB,
`fail []`. 4G load to playable, four runs: 1.53, 1.67, 1.74, 1.63 s.

Strips: `/mnt/project-files/mow-mow-meadow/alive/r2-*.jpg`; proof in
`production/qa/evidence/mow-mow-meadow/m7-r2-*.jpg`.

## M7 round 3: text inside buttons (29 Nov)

The owner's phone screenshot of Shop > Upgrades showed the word "Buy" small, dark and pressed against the left edge
of its button, with the coin at a different place in every row. Cause: the generic button reset (`.hud button`)
outranked the single-class `.buy` rule, so its padding and colour never applied, and the label carried an auto margin
that pushed coin and price to the right edge. The layout test passed because it measured the boxes between elements,
never what sits inside a button.

Rules for the inside of a control (all enforced by `tools/mow-layout-test.js`, "inside" rows):

- Content is one group, centred: padding left equals padding right, space above equals space below (1 px).
- Stacked controls (HUD buttons, tabs, Close, Skip) put icon and words on the button's centre line.
- Row controls (settings, language chips, Share, pad labels, paint chips, strip chips) keep icon and words on one line.
- Smallest text: 10 design px in stacked controls, 11 in rows and Buy buttons; a Buy label is never smaller than the
  row's secondary text.
- Buy button: the word on top, coin plus price under it, one cream colour. The price sits in a column as wide as the
  list's longest price (`--pw`, in digits), so coins share one x and prices one edge in every row, for 5 up to 99.9K
  (prices use the same short form as the coin pill). "Max" shows the word over a check mark. Arabic mirrors it.
- Panels: a sheet is anchored to the bottom and as tall as its content; its top edge never rises above 28% of the
  screen (72% tall at most), and longer content scrolls inside. No blank band under the last row.

The test now also runs at 360x780, the owner's phone shape, in English and Arabic.

Numbers: on the build before the fix the new rows failed at 360x780 (Buy label 36.5 px off the centre line, coins
12.3 px apart between rows, settings up to 72 px lopsided, pad labels 5 px, strip chips 6 px). After the fix the full
run (8 sizes, 7 languages, 14,820 measurements) left 36 off (paint chips 1.5 px, two language chips, strip chips that
wrap in Vietnamese and Indonesian); those were fixed and the affected sizes re-run with 0 off. 4G load 1.65 to 1.84 s.
Proof: `production/qa/evidence/mow-mow-meadow/m7-r3-*.jpg` (before and after at 2x, 360x780).

## M7 round 4: breathing room for every text (29 Nov)

Round 3 made content symmetric, but symmetric is not enough: a label can be centred and still sit 2 px from the edge.
New rule, enforced by the layout test: **every text inside a control keeps at least 8 px (at 360 wide) from the
control's side edges.** It failed on the round 3 build for the "Ribbons" tab (5.1 px) and the lane map cards (2.8 px;
the generic button reset had removed their padding, the same cause as the Buy button).

- Sheet head: a title row (panel icon and name, Close at the end) above a tabs row. The five album tabs get the full
  width (59 px each instead of 46).
- Language chips: 12 px text and 8 px side padding. Lane map cards: 8 px side padding, names wrap centred.
- Cell names, paint chips and pad labels: 8 px side padding.
- Buy button: coin and price are centred as a group under the word (no shared column between rows).
- One height per panel, so tabs never move under a finger: the album is 72% of the screen, the shop as tall as its
  Settings tab (428 px at 360 wide, 72% at most). The three Upgrades rows stretch to fill the shop; a blank band under
  the last row may be at most one control height. The wardrobe shows three hats per row.
- Result card: the test now checks its grid (title and big number on one edge, tip and Share on one edge, stars and
  Share on one line, face in the middle); the ribbons were pulled 3 px onto the same right edge.
- Labels shortened to fit: Spanish hats tab "Gorros", Vietnamese captions "Tiếng" (sound) and "Tiệm" (shop).

## M8: reasons to stay and to come back (29 Nov)

Added before the first publish, from the study of long-session games and the distribution checklist (the 2 to 5 minute
and the 10 minute buckets). Nothing asks for money, nothing is lost by stopping, nothing counts down against the child.

- **Result card that leads on.** The card now holds one big coral "Next garden" button with a bar that runs down in
  6 s and then drives on by itself, but only while Buzzy stands still inside the garden: driving folds the card away
  after 2.5 s and nothing happens. Under the result sits a bar to the cheapest next upgrade (name, coins of price) and
  a Shop button with a dot when it can be paid. Share stays, now a quiet paper button. Party gardens, the last garden
  and the Garden of the Day show no countdown. Garden 1 keeps its tutorial walk to the pad and shows no card.
- **Gift box.** A Gift button in the button column fills with every 60 s of active play (the fill rises inside the
  button); when full it turns gold, the caption says "Open" and a chip says so. A tap lands a gift box beside Buzzy,
  the lid flies off and the coins burst out (20 coins plus 5 per garden reached).
- **Two little tasks.** Two pills under the goal line: bales picked up, square metres mown, things found, stars earned.
  Targets and pay grow over three rounds (15, 25, 40 coins). A finished task pays from its pill at once and the next
  one takes its place; the two on show are never of one kind. They appear after the third tutorial step.
- **Daily gift, seven days.** One gift a day, shown as a card after the first upgrade was bought (never before play):
  seven day cells, today's gift and one Open button. Days 1 to 6 pay 30 to 100 coins, day 7 is the gold paint for
  Buzzy with a camera look from the front (300 coins when the paint is already owned), then day 1 again. No streak:
  a missed day only waits. The Gift button opens the card again while today's gift is not taken.
- **Tutorial pays.** Each tutorial step pays 5 coins. In the bot's first session the first upgrade was bought within
  the first minute.
- **Loading screen toy.** A touch on the loading picture makes the little mower hop (CSS only, no load cost).
- **HUD.** The task row is one more grid row (same height, gap and margins); world labels stay below it. Price labels
  over pads now stack downward when there is no room above.

Checks: `logic.test.mjs` 18 pass (three new: tasks, daily gift, box and merge); `tools/mow-retain-test.js` (new, 21
flow checks: task pay, box, countdown drive-on, driving cancels it, tap goes at once, daily gift once a day, day 7
paint, save) passes in English, Indonesian and Arabic; `tools/mow-layout-test.js` now also measures the task row, the
Gift button, the result card's lower part and the daily card. Tuning lives in `retain` in `game_config.json`.

Results (29 Nov): layout test 0 off at 360x780 and 360x640 in all seven languages, 390x844 and tablet 768x1024
(at 430x932 eight paint-chip rows are 1.3 px off centre, the same as before this milestone; left as is); direction,
music and pose tests pass; bundle 382 kB with no errors; a 10-minute bot session crossed 7 gardens, opened 8 gift
boxes and finished 20 tasks with no error and no stall; the 4G load profile reaches the first frame no later than
the build before it in the same batch (2.45 to 2.60 s against 2.61 to 2.82 s under software GL). Screens:
`production/qa/evidence/mow-mow-meadow/m8-*.jpg`.

### M8 round 2 (29 Nov): four small review fixes

- The card's Shop dot sits on the button's top corner, clear of the label; the layout test now fails when the dot (at its largest pulse) overlaps the label's text box.
- Each task chip shows its pay (coin and `+15`), so it reads as a task with a reward.
- The daily card names the last gift under the day strip (`day7`, seven languages).
- The "0%" with three stars in the first proof was a test state (stars set by hand). In a real finish by the bot the card and the HUD both read 98% with two stars: `production/qa/evidence/mow-mow-meadow/m8-r2-real-finish.jpg`.
- Checks: unit 18 pass; flow test all pass (en, id, ar); layout 0 off at 360x780 and 360x640 in seven languages, 390x844 and 768x1024.

### M8 round 3 (29 Nov): the hero under the result card, Share always there

- Root cause: the result card always appears at the gate (the finish starts when Buzzy drives into the opened gate), while the finish beat framed the garden's middle, so Buzzy sat outside the frame or under the card. The beat now stays on Buzzy, who cheers; three bot finishes (gardens 2, 3, 4) put the hero at 397 to 410 px, below the card's bottom edge at 296 px (360x780).
- Share was only offered at three stars. It is now always on the card, in the same grid cell; below 100% the shared text is the garden's name and the real percent.
- Pad price labels whose spot lies under an open card are hidden instead of peeking out beside it.
- Checks: unit 18 pass; flow test all pass (en, id, ar); layout 0 off at 360x780 and 360x640 in seven languages, 390x844 and 768x1024; direction ok.

### Published (29 Nov 2026, 16:02 WIB)

First publish of the game, once, on the owner's request. Version `01M8JM95F8HZYEEM78TJ6HF8R4`; status right after: visibility public, review status `pending_review`, no unpublished edits, version marked published. The owner's thumbnail was unchanged before the publish. Pending review is not a failure: do not publish again; further work goes into the next single publish after the review clears.

## M9: the Duck's Pond restoration (29 Nov 2026)

Plan: `restoration-plan.md`. Garden 3 (Duck's Pond, index 2, now 14 x 19 m) is an overgrown meadow brought back in six
saved stages, each with its own tool on Buzzy: mow (to 90%), rake a leaf layer, trim 8 hedges, fix 6 fence gaps, water
a dry-soil layer, plant 12 seed mounds. Then a before/after reveal (the before picture is rendered once from the
garden's first look) and a ribbon at the gate: driving through it opens the garden, pays 120 coins and brings five
visiting neighbours who pay 4 coins every 5 to 8 s for a minute and then stay and react.

- New: `restore.js` (things to fix, layer sheets, ribbon, tools), restoration rules and layers in `logic.js`
  (`restSpots`, `layerMake`/`layerSweep`/`layerPack`, `cleanRest`, merge), save field `rest = { st, got, cov }`
  with migration (a save past garden 3 counts as open; one standing in it with its star resumes at the rake stage),
  the stage pill and the reveal overlay in `ui.js`, side-fence gaps in `world.js`, 28 strings in seven languages.
- Rake and water are coverage layers, not spots: a first build with 8 leaf piles and 7 dry patches took 6.5 s and
  12 s with the bot. Layer cells sit only where Buzzy's deck can reach them (a first layer left cells by rocks that
  could never be cleared, and the guide pointed at them forever).
- Visitors step on game time (they were stepped only while drawing), pass Buzzy on its open side when it stands in
  the gate, and pay while near Buzzy rather than only in the current garden (Buzzy stands in the gate after the
  opening, which already counts as the next garden).
- Also fixed on the way: task pill numbers like "16/80" touched the coin (now a 10u gap, a smaller size above four
  characters); Arabic pad label 0.6 px past the 16 px margin from width rounding; the ribbon bow now sits mid-gate.
- Bot times (`tools/mow-restore-test.js`, first-session upgrades, simulated seconds, three runs): mow 96, rake 44 to
  73, trim 9 to 11, fix 7 to 14, water 30 to 48, plant 12 to 19, opening 1 to 2: about 4 minutes in garden 3.
- Checks: unit 21 pass; flow test all pass at 360x780 en and 360x640 id (every stage, reload mid-stage, reveal
  picture not blank, opening pays, visitors pay, card after the opening, save); bundle test 0 errors, 49 draw calls;
  load (4G, phone profile) first frame 2.18 s before, 2.24 s after (+14 kB gzip, inside the 250 ms noise).
- Shots: `production/qa/evidence/mow-mow-meadow/restoration/`.

### M9 round 2: review fixes (29 Nov 2026)

- Cut-off text: HUD captions shrink to fit (down to 70%) when a language runs long (Indonesian "Rumput" was cut at
  360 x 640). The layout test now fails on any overflow at all, runs 360 x 640 and 360 x 780 in all seven languages,
  pauses a badge's pulse while it measures text, checks that a red dot never covers its button's icon or label, and
  that a task's count keeps 4 px from its coin.
- Stage pill: one number, the current stage's own progress; the caption reads "Stage n/6: Tool".
- Toasts scale and fade inside the goal line's slot instead of sliding over the top row.
- Notification dots moved onto the button corner (20u, 6u outside), clear of the icon and label.
- Longer tool stages with no new mechanic: trim 22 shrubs (8 side hedges, 14 loose on the lawn), fix 8 gaps (one per
  side slot; more would leave more gap than fence), plant 20 mounds; same-stage spacing 2.0 m, cross-stage 1.4 m.
- Bot times (simulated seconds, en 360x780 / id 360x640): mow 96/96, rake 44/74, trim 25/32.5, fix 14.5/8.5, water
  45.5/34, plant 13.5/13.5, opening 11.5/11.5; 250 / 270 s in garden 3. The bot drives straight at full speed with
  perfect aim; a child with the stick takes longer, but fix and plant stay under 45 s each at bot speed. Lengthening
  them further needs a bigger garden or work per spot (a new mechanic), so it is left for a design call.
- Shots: `production/qa/evidence/mow-mow-meadow/restoration/r2/` (every stage, reveal, opening, visitors at
  360x780 en and 360x640 id, plus 2x HUD crops).
- Review follow-up: the goal pill no longer scales on a bump or a toast (it glows; toasts only fade), so its edges
  stay on the grid. The guide arrow from Buzzy also shows when a fix-up spot or the gate is on screen and more than
  1.8 m away (it sits halfway to the goal on screen), and the gate guide now uses the goal line's own test and wins
  over the mowing-patch guide, so "Drive through the gate" always has an arrow. Shots: `restoration/r2b/`.

### M9 release QA (29 Nov 2026)

Full QA of the Duck's Pond draft at 360x780 (en) and 360x640 (id), merged with round 2 (#363) and the guide and
goal-pill fixes (#364) into one draft.

- The new-tool camera stood outside the garden at the water stage, so a tree filled the lower 40% of the frame. It now
  turns a little or moves closer until the camera stands inside the garden with no hedge between it and Buzzy.
- The opening shot cropped Buzzy at the left edge behind the visitors. It now looks from higher and further back at a
  point between Buzzy and the gate, on the side with no hedge in the way.
- Particles are capped in screen size: a confetti square right by the camera showed as a big flat quad.
- Note for later captures: the flow test's screenshots draw with real time, so a 2-4 s camera beat has usually ended
  by the time the shot is taken; beat frames were captured by stepping game time and drawing two frames at once.
- Checks: unit 21 pass; restore flow all pass (en 360x780, id 360x640); retain all pass; direction ok; upload set clean;
  bundle test 0 errors, 49 draw calls; 4G load first frame 2.45 to 2.66 s under software GL (same batch noise as before).
- Shots: `production/qa/evidence/mow-mow-meadow/ducks-pond/` (every stage, reveal, opening, visitors, result card
  from the real flow, two beat frames, 2x HUD and card crops).
- Hidden speed readout (five quick taps on the progress bar) covered the whole game in the real draft: the chip class
  sets `inset:0`. It is a corner chip again. Readout on the owner's Chrome (ChromeOS, not a phone): about 20 to 23 fps
  at q1 while screenshots were being captured; real phone FPS is still unmeasured.
- Draft `01M8M792446MQY481PJ6BH099D` (pulled back, 19 of 19 files identical) published once 29 Nov 2026 17:58 UTC
  (version `01M8M7A5RYD7Q5G7NVRM9AEDHB`): the tool said approved/live, `list_versions` shows it not yet published,
  later shown live.

### M9 round 2 (29 Nov 2026)

- Opening shot looks in from the lane outside the gate: no bush in front of Buzzy, the ribbon or the visitors.
- New-tool shots: camera about 4 m up, kept within 1.2 m of the garden, and hero shots move restore pieces and garden
  trees between the lens and Buzzy off the camera layer while the shot runs (the director now passes `hero` through;
  before, that check never ran). Buzzy is clear in all ten tool shots (en 360x780, id 360x640).
- `tools/mow-fps-test.js`: real frame loop, bot driving, CPU slowed 4x, no screenshots. Main thread per frame median
  7.4 to 8.3 ms, p95 about 16 ms at 360x780. Raw fps (5 to 6) is software GL and means nothing for a phone.
- Restore test reload check compared the saved state with a later frame; it now compares with what was saved.
- Draft `01M8M9ZA252V6FN00P624W3TE0` published 29 Nov 18:45 UTC as `01M8MA15RM83TZAQX875GHN330`, live.
- Next: the opening shot leaves about 35% empty dirt at the bottom; frame it tighter on the ribbon and visitors.
- Shots: `production/qa/evidence/mow-mow-meadow/ducks-pond/round2/`.
