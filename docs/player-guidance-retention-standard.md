# Player Guidance and Retention Standard

Owner rule (Larisha, 4 Dec 2026, 06:58 WIB): "pemain harus selalu dikasih solusi, dipermudah, dipandu, dibimbing, dll
dengan super jelas, super animatif, super menarik, untuk semua game2ku yang masih private (kecuali jelly) mulai dari
sekarang dan game2 baruku kedepan seterusnya, pokoknya keseluruhan isi game harus selalu berusaha mempertahankan pemain
untuk terus bermain selama mungkin, supaya pemain gak pernah kebingungan & boring lalu meninggalkan game (psikologi
super adiktif ini penting banget loh)".

In short: the player is always given a solution, made easy, guided and coached, in a way that is very clear, very
animated and very attractive, and the whole game works to keep the player playing as long as possible, so they are
never confused or bored and never leave. `[STUDIO RULE]`.

**Scope:** every private game except Jelly Bump Party (today: HoloPop Card Shop Studio, Dish Stack Frenzy, Sunset
Carnival, Kitty Winter Skate) and every new game from now on. Rule file: `.claude/rules/player-guidance.md`.
It sits on top of `.claude/rules/aaa-studio-standard.md` pillars 4 (FTUE and guidance) and 8 (retention), and replaces
none of them.

## Why it matters for plays `[SEEN]`

- Players' Choice (`top_picks`) scores `retention_weight:15`, `deep_spr_weight:10` with `deep_spr_threshold_sec:300`
  `[SEEN: Statsig CFG 3478718458, docs/backend-seen-live.md]`: sessions over 5 minutes and returning players are what
  that row rewards.
- Dead-game / cold-start gate `{"min_p50_secs":40,"plays_threshold":200}` `[SEEN: CFG 288433364]`: a median session
  under 40 s holds a new game back.
- Active time only counts while the player is touching: `ActiveGameSessionTracker` counts `onActivePlay` only when
  `sawHeartbeat && hadInput === true`, heartbeat every 5000 ms `[SEEN: playbook §0.1]`. A confused player who stops
  touching is not playing, for the platform as well as for us.
- Everything below is how we design for those numbers: `[DESIGN CHOICE]` and `[INFERRED]` craft, never an Astrocade
  backend gate.

## Ethics line (non-negotiable)

Compelling, never deceptive. Allowed: clear goals, juicy feedback, short loops inside long loops, variable rewards,
streaks, near-goal pull, collections, return reasons. Banned: fake timers or fake scarcity, guilt or shame messages,
pay pressure, hidden odds presented as certain, punishing a missed day by wiping progress, interrupting play with
anything the player did not ask for. A streak that breaks gets a gentle repair (a free save or a half-streak), never a
loss screen. These protect the player's trust and the game's standing with the platform's review. `[STUDIO RULE]`

## G1. Always know what to do now

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| G1.1 | One goal line on screen at all times in play: a verb and an object ("Tap the blue plates"), with progress when there is a count (3/5). | Goal line visible after the tutorial, still visible while a hint shows. | `tools/guidance-check.js` (`goal`, `goalStill`) | `[STUDIO RULE]` |
| G1.2 | The goal points somewhere: a guide arrow, trail or glow from the hero (or the active control) to the goal, live (CLAUDE.md "Guidance points from the hero to the goal"). | Shot after the tutorial shows it. | review, `tools/ftue-check.js` (guidance after FTUE) | `[STUDIO RULE]` |
| G1.3 | The next useful control breathes (soft glow or pulse) whenever the player can afford or do something new: a buyable upgrade, a ready reward, a full stack to deliver. | Shot with a ready action shows the pulse. | review | `[DESIGN CHOICE]` |
| G1.4 | Every new system (shop, upgrade, album, duel, daily gift) gets its own one-step spotlight the first time it unlocks, not all at once in the first tutorial. | First-unlock shots per system. | review | `[INFERRED]` (digest 2026-12-04 §6.3) |

## G2. Stuck detector: never leave a player confused

A player who stops making progress gets help that grows step by step, always animated, never blocking.

| Level | When (no progress) | What shows | Label |
|---|---|---|---|
| L1 | 6-12 s idle in play (no touch, or touches that change nothing) | the goal line pops and the target control pulses | `[DESIGN CHOICE]` |
| L2 | +6-10 s | an animated hand demonstrates the exact gesture on the target (tap, swipe, drag) with a 1-3 word label | `[DESIGN CHOICE]` |
| L3 | +10-15 s, or 3 failed tries in a row | a soft spotlight on the target plus one short sentence of advice; for a hard spot, an offered easier path (a free helper, a hint pickup, a smaller target) | `[DESIGN CHOICE]` |

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| G2.1 | A hint appears within 12 s of idle in play, after the tutorial too. | New hint element/scene object/canvas hook within `idleMs`. | `tools/guidance-check.js` (`stuckHint`) | `[STUDIO RULE]` |
| G2.2 | The hint is animated (bob, pulse, gesture loop). | Running CSS/Web animation or a moving scene hint. | `tools/guidance-check.js` (`hintAnimated`) | `[STUDIO RULE]` |
| G2.3 | The hint never blocks: it lets taps through or covers under 35% of the screen; the goal line stays visible. | `hintNonBlocking`, `goalStill`. | `tools/guidance-check.js` | `[STUDIO RULE]` |
| G2.4 | The hint leaves as soon as the player acts (no nagging a player who is playing) and the idle clock restarts. | Gone within 2.5 s of a real action. | `tools/guidance-check.js` (`hintClears`) | `[STUDIO RULE]` |
| G2.5 | Help escalates L1 -> L2 -> L3 while the player stays stuck. | `info.escalates` (reported, reviewed). | `tools/guidance-check.js` (INFO), review | `[DESIGN CHOICE]` |
| G2.6 | Hints pause while a panel, cinematic beat or tutorial step is open, and never fire during the first tutorial step itself. | Touch audit timeline. | touch audit, review | `[DESIGN CHOICE]` |

## G3. Every fail state shows a solution

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| G3.1 | A fail, out-of-moves, out-of-time or out-of-coins state names why in one short line and gives the fix ("Stack fewer dishes before you deliver"). | Fail screen has a line of help (>= 3 words). | `tools/guidance-check.js` (`failSolution`, `plan.fail`) | `[STUDIO RULE]` |
| G3.2 | The fail screen has one big retry/continue button in thumb reach; replay starts in under 2 s. | CTA button present. | `tools/guidance-check.js`, touch audit | `[STUDIO RULE]` |
| G3.3 | Near-miss is shown honestly ("2 plates away!") to pull the next try. | Shot of the fail screen. | review | `[INFERRED]` |
| G3.4 | Dynamic easing: after 2-3 fails on the same level, offer a gentle assist (slower pace, a free booster, a hint); never silently rig outcomes in ways that mislead. | Plan + shot. | review | `[DESIGN CHOICE]` |
| G3.5 | No fail in the first minute (aaa-studio-standard 4.5). | Touch audit timeline. | touch audit | `[DESIGN CHOICE]` |

## G4. Every action feels good (super animated, super attractive)

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| G4.1 | Every tap, swipe and hold gets visible + audible feedback within one frame: press squash, particles, a sound, a number that pops. | Motion strip per action. | review, `tools/check-aaa-craft.mjs` (kit in use) | `[DESIGN CHOICE]` |
| G4.2 | Every reward flies from where it was earned to its HUD counter, which ticks up; every count-up has a sound ladder. | Motion strip. | review | `[INFERRED]` (digest §7.2) |
| G4.3 | Every hint, step and reward has a 1-3 word text label in all 8 languages (CLAUDE.md "Everything has a text label"). | ui-lint 0 FAIL. | `tools/ui-lint.js` | `[STUDIO RULE]` |
| G4.4 | Motion is purposeful and comfortable: transform/opacity only, `prefers-reduced-motion` respected, no flashing over 3/s. | Review, kit defaults. | kit, review | `[STUDIO RULE]` |

## G5. Never boring: the hook map

Every plan (CLAUDE.md "Plan Before Building", Progression section) carries this map with the game's own content in
each row, and the red team plays through it with honest pacing. Times are design targets `[DESIGN CHOICE]`, not
backend gates.

| Moment | What the player must get | Example |
|---|---|---|
| 0-10 s | first action and first reward, no text wall | first plate tapped, coins fly, "Nice!" |
| 10-30 s | the core loop understood by doing; a visible goal with a count | "Clear 3 stacks 1/3" |
| 30-60 s | first meaningful choice; first upgrade affordable | pick one of two upgrades |
| 1-2 min | first new thing (mechanic, tool, area or rare drop) | Fever mode, golden dish |
| 2-5 min | a new thing about every 60-90 s; a mid-term goal visible (next unlock with a progress bar) | next kitchen at 75% |
| 5 min+ | open-ended loop: collection, mastery, upgrades that change play; a long goal always in view | album 18/30, rank tier |
| session end | a tease of the next unlock ("2 more stars for the Ferris wheel"), what is waiting tomorrow, the streak count | "Come back tomorrow: gift + day 3 streak" |
| D1 | a daily gift or vault that has filled overnight; something new unlocked or restocked | daily vault, offline earnings |
| D2-D7 | a streak with growing rewards; a weekly board; a weekly event or collection set | 7-day streak, weekly leaderboard |
| D8-D30 | long goals (full album, max tier, all parks), events that hand over to the next one and never just stop (lesson 104) | seasonal set |

| # | Requirement | Pass check | Enforced by | Label |
|---|---|---|---|---|
| G5.1 | Boredom breakers: early on (first 5 min) something new appears every 60-90 s of honest play. | Red team timeline with timestamps. | red team (10.7), review | `[DESIGN CHOICE]` |
| G5.2 | Always a next goal one step away (near-goal pull): a progress bar to the next unlock is visible from the main screen. | Shot. | review | `[INFERRED]` |
| G5.3 | Variable rewards: alongside the fixed ones, a chance of a surprise (rare drop, bonus customer, golden item) every few minutes, with clear odds wording if odds are shown. | Plan + shot. | review | `[INFERRED]` |
| G5.4 | Session-end hooks: on pause/result screens, the next unlock tease, tomorrow's gift and the streak are shown; saved with `lib.saveUserGameState` before the screen opens. | Result-screen shot + save/reload. | touch audit, review | `[DESIGN CHOICE]` from `[SEEN]` retention weights |
| G5.5 | Return reasons for D1, D7 and D30 exist and are visible in game (aaa-studio-standard 8.1). | 30-day content map in the plan. | review | `[SEEN: retention_weight 15, CFG 3478718458]` |

## G6. Measure it

| # | Requirement | Label |
|---|---|---|
| G6.1 | Each game logs its FTUE steps and stuck hints (`lib.log` or console info, never `console.error`), so the step where players stop is visible in our own tests. | `[INFERRED]` (digest §6.2) |
| G6.2 | After launch, read p50 session, deep sessions (> 300 s) and return on web and app before claiming a guidance change helped (aaa-studio-standard 10.4). | `[SEEN]` sources in the playbook |

## How the gate works

`node tools/guidance-check.js prototypes/<game>` (also in `node tools/feel-gates.js all ...`). It plays the game's
start flow (with the tutorial skipped), stops touching, and watches for a new hint; then it acts and checks the hint
leaves; then it forces the plan's fail state and reads the fail screen. Plans:
`tools/gates/guidance-plans/<game>.json`:

```json
{ "goal": ".goal-t", "idleMs": 12000, "action": [[180, 600, 300]], "fail": "window.__game.forceFail()",
  "hint": "window.__game.hintShown === true", "hintAnimated": "true", "noFail": false }
```

- `goal`: selector of the goal line (default: id/class goal|objective|mission|quest|task).
- `action`: taps that are a real move (default: the joystick from `tools/gates/plans/<game>.json`).
- `fail`: a js expression that puts the game in its fail state; `noFail: true` for a game without one.
- `hint` / `hintAnimated`: js expressions for a hint drawn only on the canvas.
- A DOM hint is found by id/class (`hint|guide|hand|pointer|nudge|tip|arrow|coach|beckon|stall|idle|finger`), a scene
  hint by object name. Name hint elements that way so the gate sees them.

Self-test: `node tools/guidance-check.js --self-test` (fixtures in `tools/fixtures/guidance/`).
