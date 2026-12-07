# PROTOTYPE - NOT FOR PRODUCTION

# Kitty Winter Skate: 3D Snow Park

Status: in progress (M1 playable core done; M2 and M3 in progress). Plan: [`plan.md`](plan.md) (approved plan).

Procedural Three.js r187 open-world skate game for Astrocade: no model files, no physics engine. Custom fixed-step
arcade physics (`kws-physics.js`), 3 zones, 16 quests and challenges, 18 gear items with perks, Frost Vault with a
7-day streak and 2x Frenzy, daily bounties, weekly leaderboard, share, 7 languages (Arabic RTL).

## Run

- Local: serve the repo root and open `prototypes/kitty-winter-skate/index.html?local` (mock `lib`; add `&mode=edit`
  for the muted feed preview).
- Tests: `node --test prototypes/kitty-winter-skate/tests/logic.test.mjs`
- Gates: `bash tools/ci-checks.sh prototypes/kitty-winter-skate/`, `node tools/check-seen-gates.mjs prototypes/kitty-winter-skate/`,
  `node tools/astrocade-bundle-test.js prototypes/kitty-winter-skate`
- Touch audit: `node tools/touch-audit/audit.js prototypes/kitty-winter-skate prototypes/kitty-winter-skate/tests/touch-steps.js <shotdir>`
  with `MODE=plain|stuck|held|reuse`.

## Files

| File | Role |
|---|---|
| `kws-config.js` | Tuning (`DEFAULT_CFG`), world layout (surfaces, rails, pickups), tricks, quests, items, bounties |
| `kws-physics.js` | Skater state machine (GROUND, AIR, GRIND, MANUAL, BAIL), ground sampler, rail magnet, combo |
| `kws-quests.js` | Save shape, sanitising, quests, economy, zone unlocks, vault and streak, bounties, weekly key |
| `kws-strings.js` | All player text in en, ar, es, vi, hi, bn, id |
| `kws-world.js` | Procedural park (3 zones, landmarks, pickups, pines, sky, aurora) and 4-6 NPC skaters that ride ramps and grind rails |
| `kws-chibi.js` + `chibi.js` | Skater rig (copy of `prototypes/chibi-base/chibi.js`), 6 hats, 6 jackets, 6 decks |
| `kws-vfx.js` | Pooled snow, sparks, confetti, shockwave rings, falling snow, guide chevrons |
| `kws-audio.js` | Background track (asset `bgm_snow_park`, loaded after the first frame) and procedural effects (Web Audio) |
| `kws-save.js` | Host save, weekly leaderboard, share, optional haptics |
| `game.js` | App shell: loop, input, camera beats, HUD, tutorial, menus |
| `fx-juice.js`, `hud-tactile.js` | Shared kit copies (byte-identical to `tools/kit/`): harmonic trauma camera shake, spring count-up, toast badge glyphs |

## UI polish layer (3 Dec 2026)

`index.html` ends its stylesheet with one polish layer: a type scale (`--fs-*`), colour and depth tokens (`--depth`,
`--depth-dn`, `--spring`), tactile pills and buttons (light rim, lip, press sinks, release springs back), one sticker
icon family (ink outline on every filled shape), toasts that drop in and lift out with a badge (gold with a shine for
big rewards), menus that spring up with rows arriving one after another, and coins that fly from the hero into the
Coins pill while the counter counts up. All motion respects `prefers-reduced-motion`. Evidence:
`production/qa/evidence/kitty-winter-skate-ui-aaa/`.

Feel and guidance rules from the same round:

- Joystick 1:1: while the thumb steers on the ground, the camera holds its heading, so the board turns to exactly the
  camera-relative drag direction (`turnRate` 6.5). Checked at 8 angles in `tests/touch-steps.js` (error < 3 degrees).
- Adaptive quality: after a warm-up, every 1.5 s window of slow frames lowers DPR, then the shadow refresh rate, then
  shadows; fast windows climb back (`quality` in `kws-config.js`).
- Tap outside a panel closes it on the lift, and the click that follows is eaten so nothing underneath is pressed.
- Tutorial: a gliding spotlight, a demo hand that acts out each move (thumb drag, double tap on Jump, tap on Grind),
  a "Nice!" pop with a card flash, burst and cheer on each step, and a closing toast that hands over to the goal
  line, world tag and edge arrow.
- Lighter HUD: Sound and Language live in one Options panel; the M-E-O-W tracker shows only while a letter is the goal
  or for 3 s after a letter is grabbed. Boost hides during the tutorial so each step teaches one control.
- Snow surfaces use the kit's rim light (`render-preset.js`, verbatim) plus grain, drift tint and distance-faded glints
  on bright upward faces; the halfpipe is periwinkle instead of near-black navy.

## Deviations from plan coordinates (`[DESIGN CHOICE]`)

The plan's coordinate table overlaps in places, so a few landmarks moved to keep every line physically rideable:

- Snow globe at (0, 14) r 4 instead of (0, 2) r 5.5: it overlapped the kicker and the plaza rail.
- Crystal bowl r 11 at (42, -1): clear of the waterfall run.
- Frozen waterfall at z = -20 (ramp 34 -> 42, landing 51-58).
- Glacier spiral rail rerouted around the bowl (30, 22) -> (58, 14).
- Sky Mega-Ramp flies north to south ((0, 58) -> (0, 42)) so the flight and the Aurora Ring stay inside the bay.
- Snow bag 1 at (-33, -12) and bag 5 at (22, 57) to sit on rideable ground.
- No post-processing composer (bloom/SSAO pass): emissive materials, ACES tone mapping, CSS vignette and letterbox give
  the look inside the load and 60 FPS budget.

## Findings

To be written when the prototype concludes.
