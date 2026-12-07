# Sprint Past the Tsunami

3D endless runner (three.js): outrun a tsunami, grab Brainrots, upgrade, rebirth.

## Files
- `index.html`: the whole 3D game, inline (world, hero, HUD, panels, save, i18n in 7 languages).
- `logic.js`: pure game-feel rules: combo multiplier, near miss, close call, tsunami surge phases,
  power-ups (shield / mega magnet / wave surf), daily missions (seeded by date).
- `game.js`: entry module. Publishes `logic.js` as `window.SPT_LOGIC`; the inline game waits for it at boot.
- `tests/logic.test.mjs`: unit tests (`node tests/logic.test.mjs`).

## Features
- Store listing targets the core audience honestly: 3D endless runner / mobile arcade chase / collectible progression. The title and creator-owned cover stay unchanged.
- First run has a short authored teaching route: center-lane speed orb, left-lane Brainrot, center jump pad, right-lane barrier, then a center power-up. Follow-up runs return to procedural spawns.
- Combo: pickups and near misses chain within 3.2 s, up to x5 (multiplies orb SPEED + Brainrot coins). Hitting an obstacle breaks it.
- Near miss / close call: brushing past an obstacle, or escaping the wave from under 5 m, gives a bonus (a close call adds slow-mo).
- Tsunami surge: a warned 4 s surge every 24 s, then a 4 s ebb that pays it back. Every 3rd surge is a MEGA TSUNAMI boss (bigger wave, harder push, red overlay); surviving it pays a bonus.
- Adaptive music: BGM tempo (128→162 bpm), extra hats/kicks and filter brightness follow wave danger and surges (`musicHeat`).
- Sliding barriers past 250 m (`movingChance` / `movingX`).
- Run trails: 6 cosmetic skins in the Shop, bought with coins (`SKINS`; saved as `S.skin` / `S.skins`).
- Achievements: 15 permanent goals in the Missions panel, coin reward on unlock, auto-claimed (`ACH`, `checkAch`; lifetime stats in `S.st`, unlocked ids in `S.ach`).
- Power-ups: spawn every 150–260 m.
- Daily missions: 3 per day (🎯 button on the title screen), coin rewards that scale with rebirth.
- Haptics through `lib.haptics` (grab, jump, land, hit, rush, power-up, mission, wave rumble), with an on/off toggle in Settings.

## Recent requested improvements
- Instant first tap: first session skips the countdown and tutorial text; the opening camera faces the runner with the huge wave in view. Follow-up runs keep the existing countdown.
- Wave presentation: daily UTC palette rotation, dark/taller red MEGA look, shader foam/mist, pooled spray, instanced tumble debris and seabirds, and a danger-responsive ground shadow.
- Coastal environment: sand and shallows, pastel seaside shops, instanced swaying palms, flags and umbrellas that lift in the wave's path; merged/static scenery and reusable instance materials.
- Close calls: pooled hanging water droplets during slow motion, a forward splash release, heartbeat synth and existing growing low rumble; running footsteps splash using the existing particle pool.
- Share run: result card renders a one-off WebGL render target to a local canvas (avoids the transient WebGL canvas becoming black), overlays distance/title/NEW RECORD and passes the image through `lib.share`. No asset/network request is added until the player taps Share.
- Daily Wave: one date-seeded/rotating wave palette and a once-per-UTC-day MEGA survival goal for players who have unlocked the boss; adds one fixed 250-coin bonus to new state fields `dwDay` / `dwDone`.

## Upgrade spec (meta-prompt, executed in stages)
1. **First-session clarity:** systems unlock gradually (`unlocks(runs, best)`): surges from run 2, sliding barriers + daily missions from run 3, MEGA TSUNAMI only once the player has a 500 m best (and run 3+). No achievement toasts in the first run. Banners go through a priority queue (`queueBanner`): at most 2 waiting, duplicates dropped, urgent ones (surge/boss/rebirth) first.
2. **Economy guard:** combo coin bonus is 25% of grab value per tier (`comboCoinBonus`, x5 ⇒ +100%). Mission and achievement payouts are capped at 20% of the next Rebirth cost (`capReward`), so they speed things up without skipping upgrade tiers.
3. **Visual safety:** a Settings toggle for screen effects (`S.fx`). Off removes the hit/pickup flash, cuts camera shake to about 25% and stops the pulsing danger/surge overlays. All blinking stays at or below about 2 Hz; the caught flash is softened.
4. **Low-end performance:** the extra trail sparkle turns off on the reduced-FX perf tier (`LOWFX`).
5. **Fairness/readability:** sliding barriers carry a ↔ marker; surges and the boss keep their 2.2 s warning.
6. **One more run:** the result screen shows the nearest goal (`nearGoal`): "Only N m to your record!" or the closest unfinished mission.
7. **Save schema** is v2 (new fields: `fx`, `st`, `ach`, `skin`, `skins`, `mis`, `misDay`); `sanitize` merges them safely.
8. **QA:** unit tests over `logic.js` plus a mobile browser pass (title, settings, first run, result, RTL panel). The MEGA TSUNAMI was checked visually with a temporary build where it fires early: warning → red surge → "MEGA WAVE SURVIVED!". Long banner titles auto-shrink to fit the stage, and world coach tips are hidden while a big surge/boss banner is up.

## Smoothness / frame-rate system
- **No mid-run hitches:** `prewarm()` pre-builds two of every Brainrot (merged geometry) and renders one loader-time frame with every scene object forced visible + unculled, so all shaders, geometry and textures are uploaded before play (peak frame CPU fell from ~28 ms to ~9 ms in profiling).
- **Frame pacing:** the gameplay delta is a light EWMA of the rAF interval (real hitches outside 0.6–1.7× pass through), removing shimmer from jittery phone vsync.
- **Adaptive quality (one-way, 6 steps):** 0 full → 1 shadow map 512 + half particles → 2 backbuffer 612×1088 → 3 540×960 → 4 shadows off (deferred to a non-running state) → 5 468×832. Steps after 1.2 s of frames slower than ~51 FPS. The reached step is remembered per device in `localStorage` (`sptt_q1`) so slow phones start smooth next session; the cloud save is untouched.
- `window.__perf()` returns cpu ms / draw calls / triangles / tier for QA.
