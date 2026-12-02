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
| `kws-world.js` | Procedural park (3 zones, landmarks, pickups, pines, sky, aurora) and 4 ghost skaters |
| `kws-chibi.js` + `chibi.js` | Skater rig (copy of `prototypes/chibi-base/chibi.js`), 6 hats, 6 jackets, 6 decks |
| `kws-vfx.js` | Pooled snow, sparks, confetti, shockwave rings, falling snow, guide chevrons |
| `kws-audio.js` | Procedural music and effects (Web Audio) |
| `kws-save.js` | Host save, weekly leaderboard, share, optional haptics |
| `game.js` | App shell: loop, input, camera beats, HUD, tutorial, menus |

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
