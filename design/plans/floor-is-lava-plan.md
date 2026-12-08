# Plan: Lava Leap Party (working title) — 11-part plan for approval

Status: PLAN ONLY, no code until Larisha approves. Date: 2026-12-08.
Wave evidence: global astrotopper weekly, 2026-12-08T05:01Z (`production/market/2026-12-08T0501/`):
"Don't Touch the Lava: Sleepover" +302K/week (almost all new), "Floor is Lava!" (Leevai) +154K/week. `[SEEN: astrotopper]`.
Our version is original: own world, characters, mechanic twists; no recreation.

## 1. Concept
- Pitch: "The floor turns to lava! Jump from couch to bed to pillow fort before the bell rings." A silly sleepover race through a giant kid's house.
- Fantasy: the playground game every kid already knows, made real and huge.
- Audience: kids ~6-12 (Astrocade core), also casual teens. Kid psychology drives every choice:
  - Instant fun (moving in < 3 s, no menu), one clear goal ("Reach the trophy!"), loud bright feedback.
  - Short rounds (45-75 s) so failing is cheap; retry is one tap and instant.
  - Humor: wobbly rubber-chicken hero, cartoon "OUCH! HOT HOT" hop when touching lava (no injury/gore), funny voice-like squeaks.
  - Collecting and dressing up (hats, pajamas) — kids love showing off.
  - Fairness: no fail in the first 60 s; respawn on the last cushion, never back to start in early levels.
  - Ethical: no fake timers, no guilt messages, no pay pressure.
- Title (English, no brand, no craft/mine): "Floor is Lava: Pajama Party Jump" (final check by `tools/metadata-check.js`).

## 2. Core loop
- Every few seconds: jump to the next furniture piece, land, grab a star/candy, dodge a moving hazard.
- Every round (45-75 s): lava rises in a countdown wave ("3, 2, 1, LAVA!") -> reach the safe zone/trophy -> stars 1-3 -> coins.
- Every minute+: spend coins on a new pajama/hat, unlock the next room, daily mission tick.

## 3. Controls
- Touch: floating joystick lower-left (1:1 direction, camera-relative), big JUMP button lower-right (hold = higher jump), swipe elsewhere = camera.
- Keyboard/mouse: WASD/arrows move, Space jump, mouse drag camera.
- Auto-assist for kids: coyote time 120 ms, jump buffer 120 ms, soft landing magnet on cushion edges.

## 4. Progression
- 5 rooms x 6 levels = 30 levels at launch: Living Room, Bedroom, Kitchen, Playroom, Backyard Treehouse.
- Difficulty: L1 cannot fail (lava only rises after the player reaches the 2nd cushion); new element every 2-3 levels (bouncy bed, rolling toy car, spinning fan, sinking pillow, swinging lamp).
- Unlocks: room every 6 levels, outfit every ~2 levels (coins), "Lava Rush" endless mode after level 6 (weekly leaderboard, height reached).
- Session target 5-10 min; return: daily gift, 3 daily missions, streak.
- 0-10 min timeline (30 s rows) written in the full GDD; outline: 0:00 move, 0:15 first jump + star, 0:30 L1 win, 1:00 bouncy bed, 1:30 first coin chest, 2:00 first outfit, 3:00 moving toy car, 4:00 room 1 boss level (lava wave chase), 5:00 Bedroom unlock, 6:00 Lava Rush teaser, 8:00 Lava Rush open, 10:00 weekly board rank.

## 5. Art & 3D direction
- 3D Three.js, third-person chase camera (spring arm, min 2.6 m, no roll).
- Signature look: giant toy-scale house at night, warm lamp light vs glowing orange-pink lava; chunky rounded furniture, soft fabric materials.
- Palette (5): pajama blue #4A6CF7, cushion cream #FFE8C2, lava coral #FF5A36, glow gold #FFC83D, night violet #2B2350.
- Hero: round chubby kid in onesie with a big hood (readable silhouette), squash-stretch, blinks, looks at stars, panics cartoonishly near lava.
- Props authored with Forma (furniture kit .glb, beveled), instanced.
- Lava: animated toon shader with bubbles and heat shimmer (cheap, no discard on big floor).

## 6. VFX
- Jump: dust puff + squash; land: cushion ripple ring + feather burst.
- Lava touch: pop of steam, hero hops "OUCH" with smoke butt trail, respawn sparkle.
- Star pickup: spark burst + flies to counter; level win: confetti cannon + trophy shine.
- Lava rise: bubbles, embers rising, edge glow; no full-screen tint (owner rule).
- All pooled (kit InstancedBurstPool, ShockwaveRingPool), off on low tier where heavy.

## 7. Audio
- BGM: one gapless upbeat goofy loop via Astrocade generate_music, loaded after first frame, rate 1.0 always, volume 100% default with master limiter.
- SFX (kit audio-synth + generated): boing jump, soft land, sizzle, "ouch" squeak, star chime (pentatonic combo ladder), countdown ticks, win fanfare.
- Haptics via lib.haptics only: tap on land, thud on lava, success on win.

## 8. UI
- Zero-menu entry: game starts in level 1 instantly; Home button reveals rooms/outfits/missions.
- HUD (8 px grid): level pill, stars, coins, lava timer bar; goal line ("Jump to the trophy!").
- Screens: Room map, Wardrobe, Missions/Daily gift, Settings (reset progress with confirm), Win card (stars, "N more to record", big Play Again, Share 720x1080 card), Lava Rush result.
- FTUE spotlight: move -> jump -> land on cushion -> collect star -> reach trophy; animated hand, celebration per step, skip button.
- 8 languages, RTL text only, labels on every icon.

## 9. Performance plan
- Zero-lag 3D stack (`docs/architecture/zero-lag-3d-perf-stack.md`): detectTier, lite Lambert on low/mid, instanced furniture, merged static, DPR caps, one-way adaptive shedding.
- Budgets: draw calls <= 150, tris <= 200k, first frame <= 2 s, interactive <= 5 s on potato profile.
- Level geometry streamed per room; audio/PostFX lazy after first frame.

## 10. Test plan
- Automated: unit tests (jump physics, lava timer, save/load, economy), feel-gates all (joystick, perf, panel, ftue, findings, guidance, ghost), ui-lint 8 langs x 3 phones, 4-mode touch audit, coplanar check, metadata-check.
- By play/shots: 360x780 shots + 2x crops each screen, red team before publish, Larisha ~1 min phone play for FPS/feel.

## 11. Milestones
1. Greybox L1-3 playable (move, jump, lava rise, respawn, win) — done when touch audit plain passes and L1 cannot fail. (~2 h)
2. Art pass room 1 + hero + VFX/audio — done when 5.6 no-generic check passes and perf gate PASS.
3. Rooms 2-5, 30 levels, outfits, coins, missions, daily gift — done when bot run shows every 30 s row of 0-10 min has a hook.
4. Lava Rush + weekly leaderboard + share card — done when lib APIs all wired and share card valid.
5. Full suite + red team -> draft saved -> Larisha greenlight to publish.

## Timing tension
Rule: a new game only after the previous one passes 150-200 plays. Fix a Theme Park is at 34 plays (2026-12-08). Recommendation: approve plan now, build M1-M5 as a private draft, publish when Theme Park passes 150 (or Larisha explicitly overrides).

## Metadata (kid-appeal, Larisha 2026-12-08)
Rule: every metadata piece must pull in kids in 1 second, in English, simple words a 7-year-old reads, no brand, no workflow words.
- Title: "Floor is Lava: Pajama Party Jump!" — the playground phrase every kid knows + fun action word + exclamation. Alternatives: "Floor is Lava! Jump Jump Party", "Floor is Lava: Sleepover Escape".
- Description (short sentences, emoji-free, action first): "The floor is LAVA! Jump on couches, beds and pillow forts before the lava rises. Collect stars, unlock silly pajamas and hats, and race to the trophy. Can you beat every room?"
- Words kids search/recognize: lava, jump, floor is lava, sleepover, pajama, party, escape, parkour (checked unique by tools/metadata-check.js; i2i core words "lava" + "jump").
- Cover (Astrocade generate_thumbnail from a real 2:3 gameplay render, Larisha's rule): hero mid-jump, big surprised funny face, glowing lava below, pillow fort + trophy ahead, bright colours, big readable title words matching the title exactly; checked side by side with gameplay.
- Share text: "I escaped the lava! Can you beat my score?"
- In-game first words: "Don't touch the lava!" as the first goal line.

## How a top AAA team builds it (production method)
1. Find the fun first (greybox): one room, capsule hero, boxes. Tune jump arc, air control, coyote/buffer, lava speed until a kid laughs and retries. No art until the 30-second loop is fun.
2. Feel bible before art: written numbers for jump height/time, gravity up vs down (fall faster), land squash 80 ms, hit-stop 60 ms on lava touch, trauma shake, FOV punch <= 6 deg, camera look-ahead. Kit `JuiceDirector`, `SecondOrderSpring`.
3. Art direction locked on one "beauty corner": a single finished shot (lighting, palette, materials, hero) approved before mass production; every other room copies its rules.
4. Asset pipeline: Forma furniture kit (beveled .glb, watertight) -> optimize-assets -> instanced; hero rig on full joint set with stress poses; lava toon shader prewarmed.
5. Vertical slice = Living Room 6 levels at final quality + audio + FTUE + save; judged by the full gate suite before building rooms 2-5.
6. Content production in parallel-safe steps, one room per milestone, each room adding one new toy mechanic.
7. Polish passes, in order: feel -> readability (lava always readable, safe vs unsafe colour + shape) -> VFX/audio layering -> UI motion -> perf on potato tier.
8. Playtest loop: honest bot run for pacing (every 30 s row), Larisha's 1-min phone play, red team fresh eyes; each finding fixed + guarded the same round.
9. Gates before ready: feel-gates all, ui-lint 8 langs, 4-mode touch audit, coplanar, perf potato, metadata-check.
