# Red-team checklist (pre-ready)

Every game thread runs this before a draft is called ready, sent to the coordinator as final, or published, on top of
`docs/owner-complaints-checklist.md` and `.claude/rules/aaa-studio-standard.md` 10.7. Rule: `.claude/rules/learn-from-findings.md`.
Scope: unpublished games only (private games except Jelly Bump Party, and new games); a published game and its
updates get no red team (Larisha, 4 Dec 2026), but the self-gate and touch audit still use these lines.
Each line is a defect already found once. `AUTO` lines are checked by a tool (run it and attach the result);
`EYE` lines need a person/agent looking at full-size 360x780 shots plus 2x crops, because no tool can judge them yet.
Add a line (with its lesson number) every time review or red team finds something new.

## Run first (AUTO)

- [ ] `node tools/feel-gates.js all prototypes/<game>`: joystick, perf, panel, ftue and **findings** results, each
      stamped with the commit it ran on. A result from another commit, or from a build that did not boot, is void.
- [ ] `node tools/ui-lint.js prototypes/<game>/`: 0 FAIL in 8 languages x 3 phones.
- [ ] `node tools/metadata-check.js <list_my_games.json>`: no FAIL.
- [ ] Potato perf gate (`node tools/perf-gate.js prototypes/<game>`): 0 hitches; a hitch mid-play is usually a
      shader program compiled on first view (a `flatShading` or vertex-colour flag that splits the program set) (237).

## What `tools/findings-check.js` guards (AUTO)

| Check | Past finding | Lesson |
|---|---|---|
| boot | gate "passed" on a game that never booted (syntax error) | 214 |
| console | perf "passed" while ~38 shaders failed to link and scenery vanished | 217 |
| label | buttons with no text label | CLAUDE.md "Everything has a text label" |
| ghost | hint pill stuck mid-fade, floating at 10% opacity | 218 |
| edgeon | HUD icons flipped edge-on by a looping rotateY animation | 220 |
| hand | FTUE hand covering the target's label | 218 |
| framed | hero out of frame after the FTUE | 220 |
| readable | hero buried in its own aura or effect during the FTUE (only glow, ring, motes on the first step) | ftue-first-step-review |
| twice | the same goal said twice beside one control (bubble + chip); one says it, the other goes quiet | ftue-first-step-review |
| meaning | a HUD bar whose text alone does not say what it is (an item name needs its icon) | ftue-first-step-review |
| idle | start tap also triggering gameplay; drift with no input | 220 |
| coast | hero gliding long after the thumb lifts (an ice game sets `coastMs` in its plan, with the reason) | 220 |
| ground (WARN) | low idle camera, bottom ~40% empty ground | 218 |
| hud (WARN) | heavy HUD covering the play view | 220 |

`framed`, `idle` and `coast` need `"hero"` (an expression returning the hero's world `[x, y, z]`) in
`tools/gates/plans/<game>.json`; without it they are `NOT ASSESSED`. Add it for every game with a hero.

## Look for (EYE)

- [ ] **Aliasing**: jagged edges on silhouettes and thin lines (MSAA or the kit's samples:4 target on).
- [ ] **Heavy HUD**: the play view reads first; HUD chrome is light, no stacked opaque slabs.
- [ ] **Dead bands**: no flat empty strip top or bottom on tall phones (ui-lint FAILs flat ones; textured empty ground is EYE).
- [ ] **Cut edges**: no cabinet, prop, panel or popup cut by the screen edge.
- [ ] **No stroke seams**: no `-webkit-text-stroke` on game text (seams inside letters); outline with text-shadow or `paint-order: stroke fill` (235).
- [ ] **Overlapping popups**: one message at a time; no popup over another or over a control.
- [ ] **Primitive faces and guests**: characters have authored faces, not spheres with dots.
- [ ] **Garish textures**: palette stays the game's signature, no oversaturated or noisy surfaces.
- [ ] **Hindi/Bengali vowel marks**: matras not clipped (ui-lint checks DOM and hooked canvas text; check baked/canvas art by eye).
- [ ] **Test scripts injecting English**: shots in other languages show no English the game itself did not write.
- [ ] **VFX on the tool tip**: sparks, splashes and trails start at the tool or contact point, not the hero's centre.
- [ ] **Near-camera props occluding controls**: nothing in the foreground sits over the stick, buttons or goal.
- [ ] **Toggles show their state**: every toggle (sound, music, haptics) visibly shows on/off with a word or clear icon change.
- [ ] **No brand lookalikes**: no prop, logo, character or colourway that reads as a real brand or franchise (IP risk).
- [ ] **"AAA pass" that looks the same at rest**: compare before/after shots at rest; the change must be visible.
- [ ] **Fading UI sampled at a fixed time**: motion strips pause animations at fixed times instead of racing shots (216).
- [ ] **Hero against a wall or in a corner**: stand the hero with its back to each wall and in each corner, let go; the
      camera gives a full, low view (no steep close shot down the wall, no card or label over the hero). Paws runs it
      as `tools/touch-audit/paws-and-chaos-walls.js` (226).
- [ ] **No half-faded occluder**: anything between the lens and the hero (toys, pickups and their glow) is hidden
      fully or shown fully; a see-through blob over the controls or the hero is a defect (227).
- [ ] **Titles solid at their peak**: every banner/title has a solid fill and outline at full opacity and leaves fast;
      shots of it are taken at its peak, not in its fade (227).
- [ ] **Panel gate not NOT ASSESSED**: every popup or card (share, gift, wardrobe, language list) is listed in the
      plan's `panels` so `tools/panel-close-check.js` judges it (227).
- [ ] **A card at a key moment never covers the hero's celebration**: share/unlock/daily cards wait for the beat and
      for each other, one card at a time (226).
- [ ] **World tags beside messages**: with 3 toasts and the banner up, no world tag (zone name, %, price) peeks out
      beside or behind a toast; tags step aside for every message box, not only for HUD pills (228).
- [ ] **Unsolicited cards over an open panel**: open each panel right after an event that queues a card (Aura Roll,
      rank up); the card waits until the panel closes and never hides the panel or its close button (229).
- [ ] **One message at a time**: in a burst moment (treadmill + Golden Run) at most one toast shows, and the banner and
      floaters do not stack with it into one centre block (230).
- [ ] **Hero framed low, no empty band**: at 360x780 the hero and its ground sit just above the thumb controls; no empty
      ground band between them; the info column stays under about 20% of the screen height (230).
- [ ] **Every view the player is left in frames the play**: shoot not only the start view but the view after the
      FTUE ends, after each camera beat eases back, and after each panel closes; the hero and the goal are framed in
      each (225; RSI 4 Dec 2026).
- [ ] **No blank frame on a quality step**: adaptive quality (`setPixelRatio`/`setSize`) runs before the frame's
      render, never after it; a shot with the 3D view missing behind the HUD is a defect (247).
- [ ] **Light tier removes passes**: on a CPU-throttled 10x run the game boots in its light tier (no shadow map, no
      MSAA, DPR <= 1) and one slow second at runtime turns the shadow pass off; the potato perf gate is run (249).
- [ ] **Light boot is light before frame one**: on the light tier, painted canvases of 256x256 or more are uploaded at
      half size, flat-shaded parts share the smooth program, and no loop interleaves style writes with layout reads
      (count `renderer.info.programs` at the first frame; lessons drop-in 2026-12-04-paws-neko-potato-boot).
- [ ] **Every tier starts in the host frame**: boot the light tier (force the potato bench) inside a sandboxed,
      cross-origin iframe with zero console errors; no runtime code walks objects that may hold a window
      (lessons drop-in 2026-12-04-sandbox-window-walk).
- [ ] Floor tier (potato, sun shadows off) still grounded and detailed: every grounded object (hero, props, trees) has a contact shadow, and the snow/ground by the lens has surface detail, no flat band (lesson drop-in `docs/lessons/2026-12-04-kitty-floor-tier-grounding.md`).
- [ ] **Fail and stuck screens read fully**: force each fail/loss/out-of-moves screen and idle 25 s on each mode; the
      fix line wraps (no cut text), every hint tip sits inside the screen, and the hand/spotlight point at a visible
      control (lesson 2026-12-04-skip-keeps-help).
- [ ] **Title and logo text clean at 2x**: crop every title/logo at 2x; no lines inside letters, no fallback font, no
      broken-image icon anywhere on the screen (lessons 2026-12-04-broken-img-empty-src, -no-stroke-see-through-fill).
- [ ] **FTUE step reads once and clearly**: crop the first FTUE step at 2x; the hand's own label sits beside the wrist,
      never under the fingertip; the card (or a stuck-help bubble) and the goal line never say the same thing at once
      (AUTO for the FTUE card: findings `dupe`; the stuck bubble gives advice, not the goal again);
      the spotlight has a sharp edge and the dim outside keeps the scene readable (lesson 2026-12-04-ftue-goal-said-twice).
- [ ] **No empty meters**: every progress bar on the HUD shows a visible fill and its number (for example 5/70), even
      at zero progress; an empty grey slot reads as broken (same lesson).
- [ ] **Every drag finishes without a lift**: a drag-and-drop (card to visitor, card to stand or lane) also lands when the
      finger's lift never arrives: held still over its lit place it drops by itself, and the next press drops it too.
      Each drop place lights up with a label while a card is in the hand (lesson drop-in 2026-12-04-holopop-drag-drop).
- [ ] Text on a flashing, pulsing or glowing surface keeps contrast >= 3:1 at the animation's brightest frame, not only at rest (Kitty goal flash, 2026-12-04-kitty-goal-flash-contrast).

- [ ] **One action per press (no ghost touch)**: hold every menu, buy and Next button about 1 s before lifting; it
      fires once (a buy adds one level, a toggle flips once). Put a finger down on the play area, switch apps and come
      back, move the finger: nothing is delivered or fired. AUTO: `node tools/ghost-check.js prototypes/<game>` (in
      `feel-gates.js all`: every DOM button and one panel level, long press vs tap); Dish Stack also runs
      `tests/ghost-steps.js` in all 4 modes (two fingers, pause mid-swipe) (lesson: 2026-12-04-dish-ghost-long-press).
- [ ] **Nothing pops up under a busy thumb.** Tap the play area fast while a sheet, load card or panel opens by itself:
      nothing on it is pressed (no Share, buy or Next). Tap 10 px off an object toward its neighbour: that exact object
      is taken. AUTO for Dish: `tests/ghost-steps.js` steps 10-11 (lesson: 2026-12-04-dish-popup-ghost-tap).
- [ ] **Objects sit inside their container.** Fill every rack, tray, shelf and slot with each object type and size: none pokes through a floor or wall, and the front row shows whole above its rail (Dish rack clip, 4 Dec 2026, `docs/lessons/2026-12-04-dish-rack-clip.md`).
- [ ] **No z-fighting.** Orbit or wait through every camera beat in every theme at 360x780: no flicker where surfaces meet (bands on dishes, panels, rails, props, floors under objects) (Dish z-fight, 4 Dec 2026, `docs/lessons/2026-12-04-dish-zfight-tap.md`).
- [ ] **Stacks never clip.** Stack 10 of each item type (and shelve them): no item pokes into the one below it.
- [ ] **Full-shape, instant taps.** Tap each item on its rim and handle, not only its centre: it is picked. Tap 10 times a second on items and action buttons: every tap acts, none waits for an animation; two fingers both act.
- [ ] **Cover obeys the game's rules.** The cover's focal action is one the game allows (Dish: a stack is one dish type, never mixed colours), not only the same look (4 Dec 2026).
- [ ] **Bottom bar in every state.** With the stack empty, half-full and full, in every kitchen (one with the upper tray): no action button sits over another (Dish Upper Tray over SHELF IT!, 4 Dec 2026).

## Guidance and retention (EYE, lesson 232; AUTO part: `tools/guidance-check.js`)

- [ ] **Stuck help escalates**: stop touching for 30 s in play; the help grows (pulse, then a demonstrating hand, then a
      spotlight with one line of advice) and never covers the goal line or blocks a tap (232).
- [ ] **Hints after the tutorial too**: the stuck hint works on a returning save, in every mode (shop, duel, ride,
      decor), not only during the first steps (232).
- [ ] **Every fail says why and how**: out of moves/trips/time, a lost duel, a bail: one line naming the fix, plus a
      big retry/continue button (232).
- [ ] **One message at the tutorial's end**: finish the tutorial and watch 20 s; no toast lands on top of the
      tutorial's own cards (Reel 4 Dec: the vault toast stacked and pushed the resting HUD over 22%).
- [ ] **Beats never eat a tap**: tap the action button just as a short beat (cinematic card) starts; the action still
      happens (Reel 4 Dec: Hop off was lost under an action beat).
- [ ] **Guidance plan exists**: the game has `tools/gates/guidance-plans/<game>.json` naming its goal line and, when it
      can fail, a `fail` expression through the real code path; without a plan the gate result is NOT ASSESSED (reel 4 Dec).
- [ ] **Hook map honest**: from an empty save with real pacing, something new appears at least every 90 s in the first
      5 min, a next unlock with a progress bar is always on the main screen, and the session-end screen shows the next
      tease, tomorrow's gift and the streak (232).

- [ ] **Every quest target reachable**: walk (no teleport) to every target of every stage from the spawn, the far
      corners included; a game with placed targets has a reachability unit test (243).
- [ ] **Phone profile boot**: first frame and tier measured with a mobile UA, `deviceMemory`, DPR 2.75 and 6x CPU,
      not the desktop default; a phone never starts on the top tier (244).
- [ ] **Moving rides cull**: an InstancedMesh that animates (rides, trains, cabins) has a fixed bounding sphere
      over its whole path instead of `frustumCulled = false`, so it is not drawn while the camera looks away
      (Sunset, 4 Dec; see docs/lessons/2026-12-04-sunset-play-gaps.md).
- [ ] **Raised-arm poses**: render every character's arms-up / cheer pose from the front and a 3/4 view; hands go up
      and slightly in front of the head, never behind it, and the shoulder clamp matches the rig's facing axis
      (Sunset, 4 Dec; docs/lessons/2026-12-04-sunset-arms-up-pose.md).

## Gate blind spots (EYE, RSI 4 Dec 2026)

- [ ] **Name what each gate could not see**: for every gate PASS or NOT ASSESSED, write one line on what it did not
      drive or could not see (a panel opened by a game event, a canvas-only tutorial, a gesture the flow never makes,
      start taps it skipped) and check that part by eye with a shot. Six gate blind spots in 24 h on 3-4 Dec
      (227, 231, 232, 233, 235, FTUE gate one-argument bug).

- [ ] **No once-a-second spike** (Reel 4 Dec 2026): world tags, timers and HUD counters that tick update a text node
      or a transform, never `innerHTML`, and read sizes from a ResizeObserver cache, not `offsetWidth` in the frame loop.
      Look for a per-second sawtooth in the potato per-frame timing.
- [ ] **Hero drawn where he stands** (Reel 4 Dec 2026, lesson reel-hero-skin-matrix): in play shots after a walk the hero's body is on screen at his spot, not only his aura or rod; the game's plan sets `heroMesh` so findings `herodraw` checks it.
- [ ] **Hero never clipped or hidden** (Kitty 4 Dec 2026, lesson kitty-clip-and-sightline): steer into every prop
      type (lamp, tree, bench, rock, wall) and push for a second: the hero slides along it, never inside it, and stays
      visible on screen (props on the sight line dissolve or the lens slides in, no camera roll, FOV widening <= 6 deg).
      AUTO for games whose plan lists `visible.visit`: `node tools/hero-visible-check.js prototypes/<game>`.
- [ ] **Calm HUD <= 22%** (Reel 4 Dec 2026, lesson reel-hud-diet): standing still with every unlock and during a timed boost, opaque HUD covers at most 22% and only one message sits mid-screen.

## Covers

- [ ] **Animated cover**: a cover called animated must have a live `thumbnailUrl` ending `.gif`, or `.webp` outside
      `/assets/images/` (web card rule, live chunk 12m5940c_ay_-.js); MCP covers are always stills (4 Dec 2026).
- [ ] **Cover title == game title**: every word of the title on a cover matches the game's current title in
      `list_my_games` word for word, subtitle after the colon and punctuation (the colon itself) included; a generated cover that drops,
      shortens or rewords any part of it, or loses the colon, is rejected before `set_thumbnail` (coordinator review, 4 Dec 2026).

## Report hygiene (EYE)

- [ ] **No stale status**: every number in a report comes from this round's run (commit named), and the thread's
      latest message is read before relaying it. Old numbers were relayed twice on 4 Dec.
- [ ] Sharp from the first frame on a weak phone: no boot below native DPR, no resolution/material swap mid-play (lesson 2026-12-04-dish-blur-adaptive-tier).
- [ ] No `location.reload`/navigation in game code; a reset or restart rebuilds in place (lesson 2026-12-04-dish-blur-adaptive-tier).
- [ ] Every `lib` API without a permission prompt is used (log, shouldUseTouchControls, haptics.play/start/stop, llm with timeout+fallback, save/load/delete, leaderboard, share, showGameParameters; getAsset/animation when the game has assets): `grep -oh 'lib\.[a-zA-Z.]*' *.js | sort -u` (Larisha 4 Dec).
- [ ] Arabic: long labels overflow to the left under `unicode-bidi: plaintext`; check every HUD label in ar at 360x640 (ui-lint ar) (lesson 2026-12-04-dish-rtl-text-only-share).
- [ ] Notice burst: fire every toast, banner, combo and slam at once at 360x640 and 360x780; no two overlap, none under the HUD or a panel, each readable >= 1 s (lesson 2026-12-04-dish-notices-share-pacing).
- [ ] Pacing: honest bot from an empty save, 10 min in 30 s rows; first action < 5 s and a new hook or escalation in every window (lesson 2026-12-04-dish-notices-share-pacing).
- [ ] Swipe starting on an item picks nothing; a tap moves only the touched item; a quick flick does the swipe action (lesson 2026-12-04-dish-espresso-tray-swipe).
- [ ] Every tray, shelf or drawer, open and closed: the tallest item below never pokes through its floor, and closed it stays inside its housing (lesson 2026-12-04-dish-espresso-tray-swipe).
- [ ] Session-end card in its fullest state (every optional line on: chef or flavour line, record, next unlock bar, tomorrow) at 360x640 and 360x780: Play Again and Share whole (ui-lint FLOW) (lessons 2026-12-04-dish-retention-wrap, 2026-12-05-dish-redteam-wrap-share).
- [ ] Share sheet preview shows the play scene it brags about (dishes, stack), not an empty corner (lesson 2026-12-05-dish-redteam-wrap-share).
- [ ] Every round object (plates, cups, wheels...) has a smooth silhouette at 2x crop, and bands/decals follow the body with a clean edge, on the outside surface (lesson 2026-12-05-dish-shapes).
- [ ] Z-fight scan (`tests/coplanar.js` or the game's equivalent) passes in every level and open/shut state; nothing stands exactly on the floor plane (lesson 2026-12-05-dish-zfight-blur-panel).
- [ ] The 3D scene is as sharp as the HUD on a phone (DPR up to 2) and stays sharp after the view resizes (rotate, system bars, feed card to full screen) (lesson 2026-12-05-dish-zfight-blur-panel).
- [ ] With any panel open, the area outside it is a clean dim: no faded HUD icons, rings or labels showing through (lesson 2026-12-05-dish-zfight-blur-panel).
- [ ] Title test: cover the screen, read only the title, then play 30 s. Every noun and verb of the title is on screen and nothing in it promises a different game (lesson 2026-12-05-kitty-title-dish-standard).
- [ ] Rail stripes, letters and spine copings: no two pieces overlap with the same surface (the game's z-fight scan covers the whole world, all zones open) (lesson 2026-12-05-kitty-title-dish-standard).
- After Settings/Menu "Reset progress", the HUD, goal line and tutorial are VISIBLE (not just reset in state): no panel
  class or dim left behind; music and SFX buses back at 100% (Kitty red team 5 Dec, lesson 2026-12-05-kitty-title-dish-standard).
- The 0.3 s panel guard arms only for sheets that open by themselves; a sheet the player tapped open takes the next tap
  at once, also in `reuse` finger mode (Kitty 5 Dec).
- Every haptic call uses an Astrocade preset (`tick|tap|thud|success|warning|error`) or an effect object, never
  `light`/`medium`/`heavy`; core actions (jump, land, hit, combo) have one (lesson 2026-12-05-skate-haptics-sdk-hygiene).
- No bare `window`/`document` `addEventListener` in a game class: listeners go through a tracked helper that `destroy()`
  removes; listener count stays flat over two resets. `lib.showGameParameters` runs in play and edit.
- No `discard` (alpha test, dither dissolve) and no DoubleSide on the ground or other big floors (sea, sky, flat ramps):
  mobile GPUs lose early-Z. The game has a `lowGpu()` GPU-name check at boot and caps DPR per tier (low 1.0-1.25, med
  1.5, high 2); no tier swap mid-play except one emergency step-down (lesson 2026-12-05-skate-lowgpu-earlyz-perf).
- 3D camera and controls: ride into walls, the chalet and trees, bounce 180 degrees. The camera stays behind and never
  whips, flips, rolls or goes inside a solid, and a key moment never takes the lens away. A tap on an empty area never
  jumps. Hold the stick still for 2 s and swipe the camera with a second finger: the stick keeps steering. There is one
  world indicator, no coin toast in play, and two resets never stack two music tracks (lesson
  2026-12-05-skate-3p-camera-npc-bgm, guard `tests/camera-npc-bgm.js`).
- Every HUD element that depends on state (stack chips, badges, timers) is seen visible in the state that should show
  it and hidden otherwise; a `setHidden` call inside a comment is invisible to screenshot review. Music bus gains read
  1.0 after a fanfare or duck; a sheet the player opens takes an immediate tap; the low tier boots at DPR <= 1.25 with
  one WebGL context (lesson 2026-12-05-dish-chips-bgm-lowgpu-audit, guards `tests/audit-guards.test.mjs`,
  `tests/audit-steps.js`).
- The background music keeps tempo and pitch at 1.0 in every mode (Fever, boost, rush): no `playbackRate` write on the
  BGM source or element after it starts. The upload set has zero `navigator.vibrate` (device features only through
  `lib`). No doubled low-tier selector (`.lite .lite`). A progress reset clears session leftovers (pending share and
  sheet, toast queue, goals, seen sheets) and starts exactly one shift; a press on a visible page clears a stuck
  "away" flag (lesson 2026-12-05-dish-chips-bgm-lowgpu-audit, patch section).
- `node tools/lint-game.mjs prototypes/<game>/` has zero FAIL and its WARNs are read: `hapticname` (the bridge maps the
  name to a preset), `libalias`, `fontblock`, `reload` (a reset or retry that reloads is a dead button in the sandbox).
- First picture is not held by fonts: the font stylesheet loads `media="print" onload`, and labels refit when the font
  arrives (`document.fonts` `loadingdone`) with no clipped text after the swap (lesson 2026-12-05-dish-chips-bgm-lowgpu-audit).
- A share whose card image the host refuses still goes out once without the image; it never fails silently. A held
  `lib.haptics.start` stops on hide, reset and destroy (lesson 2026-12-05-dish-chips-bgm-lowgpu-audit).
- A progress reset deletes the host save (`lib.deleteUserGameState`) before the fresh save, so a failed first read
  can never bring the old save back (lesson 2026-12-05-skate-haptics-sdk-hygiene).
- After adopting files from `pull_game`, the repo copy keeps its `// dev:start` blocks (local `?local` boot and `window.__game`); the upload set strips them, the repo must not (lesson 2026-12-05-sunset-round3-visual).
