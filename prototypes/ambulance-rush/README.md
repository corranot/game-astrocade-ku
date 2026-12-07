# Game

This game predates the workspace layout: its code lives inline in index.html.

## Haptics
`haptic(effect)` and `turboRumble(on)` in index.html route through `lib.haptics`:
pickup = tap, rescue/unlock = success, crash = thud, near miss = crisp tick,
turbo = continuous rumble (stopped on crash, reset and shift end).
Final 3 seconds of a timed run pulse `warning`; passing the previous best mid-run
fires `celebrateNewBest()` (alert, gold flash, chime, score pop, success haptic).

## Map labels
`mapLocationLabel()` formats Manhattan corners as "10th Av & 48th".

## Weekly Hero
`META.w = { wk, saves, claimed }` (saved in user state under `meta.w`). Every rescue adds a save;
three tiers in `WEEKLY_TIERS` (15/35/60 saves → 150/300/600 coins), claimed in the Garage
below Daily quests. Resets on a new Monday-based week (`weekKey()`); counts toward the garage badge.

## Medals
`MEDALS` (10 lifetime milestones) + `META.ach = {s,c,n,b,sh,got}` saved under `meta.ach`.
`medalStat(stat, value, isMax)` bumps a stat and auto-awards coins/alert/haptic; hooked into
rescues (saves, Code Red, shift), near misses and end-of-shift score. Shown in Garage → Collection.

## Quality meta-prompt (studio pass)
Stages, executed in order; each must leave zero console/page errors and pass `node tests/static_checks.mjs`.
1. **First 30 s** – play starts directly in the shift and the coach bubble explains HOLD GO!. The first dispatch is routed to the nearest eligible block; full rescue-under-20s still needs a complete touch playtest.
2. **Economy** – one-off rewards (medals 2530, weekly 1050) stay well below the collection cost (4400);
   upgrades remain the long-term sink. Guarded by the static test.
3. **Localization** – every new meta string has an `A(...)` entry (EN/ID/HI/VI/ES/BN/AR).
4. **Visual precision** – consistent button heights in pause, no duplicate text on the shift report
   (the stat grid replaces the one-line summary and the retry hint), layered screens only.
5. **Verification** – headless mobile pass over HUD, pause, garage (both tabs), report, edit mode.

## Tests
`node tests/static_checks.mjs` – JSON validity, every inline script parses, i18n coverage for meta
strings, economy guard, no raw device APIs.

## Mission events (EVENT_DECK)
Besides the original eight, three newer events rotate in:
`golden-hour` (dodgeMul 3: near-miss points ×3), `payday-run` (coinMul 2 in `metaOnRescue`),
`safe-drive` (scoreMul 1.6, `safeOnly`: the first crash breaks it → multiplier 1, "Bonus lost").

## Hero shift share + daily rescue (quality meta-prompt pass)
**Explicit target:** preserve every existing loop, control, leaderboard, title and asset; make a shift
feel heroic, provide a one-tap share card, and give the player one small, once-per-day return goal.
Never reset or rename prior save fields, adjust existing prices/rewards/scoring, or add network assets.

**Executed stages**
1. **Instant play / low clutter:** keep the direct-to-shift boot and hold-GO control. Add a compact
   goal chip only before the first drive input of each shift; it disappears for the drive.
2. **Daily goal:** save 8 patients in one shift; once per local day, credit a new 100-coin goal
   bonus. Store only additive `meta.dg = { day, claimed }`; the live shift counter still resets
   normally, and every prior progress field remains unchanged.
3. **Shareable hero card:** report-only Share invokes `lib.share` with an original 720×1080 local
   canvas card using the equipped vehicle's palette, ambulance illustration, red/blue light bloom,
   saved count, score and explicit NEW BEST badge. Replay remains enabled and separate.
4. **VFX/audio:** reuse existing siren lamps/point lights, traffic pull-over, cloud drift, camera
   FOV push, speed lines, siren/engine audio, rescue handoff, shadow/time/weather and existing
   instanced particle pool. Added one instanced low-tier-droppable turbo exhaust, visual traffic
   hop during pull-over, local pedestrian waves on delivery, pink rescue burst, near-miss spark /
   110ms simulation tick / existing SFX-bus whoosh, and pooled crash dust/debris.
5. **Validation:** `node tests/static_checks.mjs`; headless phone-size EN/ID/AR pass for boot chip,
   report and share button. Share image dimensions, legacy-save load values and harness logs were checked in browser.

**Remaining visual backlog:** swaying tree canopies, birds and dusk shop-sign flicker were not added;
existing moving clouds, night/weather lighting, adaptive shadows, traffic yield, and dynamic siren lamps
remain. Do not treat 60 FPS or a complete first hospital handoff under 20 seconds as guaranteed.

**Existing-save contract:** the only new persisted key is `meta.dg`; all old fields (coins, upgrades,
collection, medals, Weekly Hero, quests, settings, best score, language order) keep their existing
names and load path. No thumbnail, title, leaderboard declaration or external asset URL is changed.

## Auto-drive route safety
- Mission/destination selection stays unchanged. At a junction, `buildRouteFromCurrent()` evaluates legal forward/left/right A* exits to the same curb target, builds each smoothed path, rejects any failing swept-chassis validation, then selects the shortest safe path. It never adds an in-lane U-turn or changes the destination.
- `buildRouteFromCurrent()` only uses a same-street shortcut when the curb is ahead (`dotFwd > 0.05`); otherwise it keeps the legal grid route.
- A new `clearSpawnHeading()` flips the initial bay heading only if a static obstruction is immediate and the reverse heading is road-safe.
- The route governor begins braking 7.5 units / a braking-distance margin before turns and caps turn speed at 36% of max. The swept chassis collision guard remains authoritative.
- `arriveAtObjective()` clears the held-GO state, and `driveStart()` refuses to relaunch while in the action zone. Holding GO through arrival can no longer carry the ambulance away from a patient or bay.
- Touch test after the intersection-choice change: with GO held, the same fixed patient target reached 0m and entered the ready zone by 54s; it stayed ready through 60s. No page/harness errors or visible crash. The full rescue interaction after arrival was not tested.
