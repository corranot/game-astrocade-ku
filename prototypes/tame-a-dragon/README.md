# Tame a Dragon: Sky Riders

3D mobile game (Three.js + Rapier). Fly a dragon across 6 sky islands, hold TAME behind wild
dragons to bond (let go when the button flashes RED for a Perfect), collect 30 species, evolve
them to Mythic, tame each island's Elder, keep a 7-day streak and climb the world leaderboard.

## Code structure
- `index.html` — the full game in one large inline module (rendering, audio, UI, i18n in several
  languages, save/load, leaderboard, daily streak/quests, adaptive graphics quality). Defines `run(mode)`.
- `game.js` — code entry, loaded before the inline game. Publishes `window.TAD`:
  pure logic, the creator Settings panel (`lib.showGameParameters`) and haptics glue.
- `src/logic.js` — pure, unit-tested logic: settings parsing, tame difficulty curve
  (difficulty + adaptive mastery), sfx→haptic mapping with throttling, held-TAME rumble.
- `tests/logic.test.mjs` — run with `node tests/logic.test.mjs`.

## Creator settings (`game_config.json` → `settings`)
`difficulty` (easy/normal/hard), `adaptive` (tame struggle tightens over the first ~60 tames),
`flightSpeed` (0.6–1.6), `gemBoost` (1–5), `vibration`. Read live, so panel changes apply instantly.

## First-session UX
- Progressive HUD (`hudTier` in `src/logic.js`, `applyHudTier` in index.html): tier 0 = fly/boost/TAME
  only; tier 1 (after 1st tame) adds stable + daily; tier 2 adds shop, ranks, gift, mini leaderboard.
  Tips that reference hidden features are gated to the same tiers.
- TAME RED state is colour-blind safe: hand icon, stripes, dashed rim, shake.
- `lib.log` reports time-to-first-tame for FTUE measurement.
- Staged roadmap: `docs/UPGRADE_META_PROMPT.md`.

## Dragon personalities
`personality(sp)` in `src/logic.js`: island temperament (gentle/hothead/cool/jittery/proud/trickster)
sets the RED pattern (single/double), window and gap multipliers, and surge-on-RED. Each species also
gets a deterministic roar pitch. Guardians and elders always surge. The RED window never drops below
0.65 s (≥ 0.35 s to react). Wired in index.html via `persOf(D)`, `roarDragon` and the struggle/flee code.

## Session rhythm
`sessionGoalTarget/Reward`, `bigMomentDue/Key`, `nextStreakDay` in `src/logic.js`. index.html: `SES`
state, `#sGoal` chip (hidden in HUD tier 0; drops below `#evChip` via `#stage.evOn`), `sessionTame()`
called from `tameSuccess`, `updSession()` run at the start of `updEvents`. State resets in `startPlay`.

## Presentation
`showNewCard(..., big)` adds `#newCard.big` (rotating sunburst + rarity rim) for evolutions. The ride
evolution reveal adds `spawnBeam`, slow-mo and a second burst. Tips wait while a banner or toast is
showing (`msgBusy`). Off-screen markers avoid the right button column (`sy < 380`).

## Haptics
Every key sound event (gems, rings, RED warning, Perfect, tame success/fail, evolve, hits,
thunder, purchases, eggs) plays a matching vibration; holding TAME runs a rumble that grows with
the bond and turns harsh during RED.

## Pure gameplay and progression modules
- `src/economy.js` — upgrade/evolution/ascend/XP price formulas; `index.html` adapts state to these tested functions.
- `src/collection.js` — pure, immutable Dragon-dex bitmask helpers.
- `src/progress.js` — pure quest-progress calculation; UI toasts/rendering remain in `index.html`.
- `src/save.js` — pure bounded save-state sanitizer; the Astrocade `lib` read/write/retry adapter remains in `index.html`.
- `src/logic.js` — settings, tame tuning, haptics, HUD tiers, dragon personalities and session rhythm.
- `tests/logic.test.mjs` — tests all pure systems; run `node tests/logic.test.mjs`.

## Device validation
The 4× CPU-throttled Chromium/software-WebGL test passes with no harness errors; it is not a real-phone
GPU/heat/touch test. See `docs/DEVICE_TEST_PLAN.md` for the remaining budget-device checklist.

## Daily Sky Festival, share cards and cinematic VFX
- Fresh profiles enter flight automatically after boot; the first easy wild dragon is targeted within
  about a second of flight. A text-free first-flight window lets players try the core tame action.
- `#festivalChip` is a once-per-local-day optional event on one unlocked island, with a three-minute
  window from schedule. It spawns a small flock of shiny Epic/Guardian dragons when the player
  is at the island; one tame per day adds 250 bonus gems. New `festival*` save keys have safe defaults.
- Successful tame/evolution cards expose `#ncShare`. A 432×768 WebGL render target is composed into
  a 720×1080 rarity-rimmed card with name and Dragon-dex count, then passed only on tap to `lib.share`.
- Bond ribbon, RED pulse, pooled wing/wind trails, cloud parting, instanced waterfall sheets and birds,
  sky-time golden hour/aurora, pooled evolution shockwave/spiral accents, and a local instanced radial
  halo around gems only are in `index.html`. Adaptive quality trims cloud instances, motes and particles first.
