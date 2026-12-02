# Reel & Hatch Wave 2 plan: return hooks (D1/D3/D7) and the Tide Vault egg

Written 2 Dec 2026 00:20 UTC. Builds on Wave 1 (draft `01M8T1PQY1QKCCVW8EDNEQJGV8`, approved, publishes after
2 Dec 11:00 UTC with `keep_leaderboard:false`) and the war room
(`production/market/2026-12-01T1735-leanrea-deep-dig/reel-and-hatch-players-choice-war-room.md` §4).
No code changes to the Wave 1 draft. Wave 2 builds on the live pull after Wave 1 publishes.

## Why

Players' Choice `top_picks` score = `15·retention + 10·deep_spr(>300 s) + 0.033·p50 + 0.01·p75`, sampled at
`τ = 0.25`. Retention has the biggest weight. Wave 1 fixed the first minutes (p50 and p75). Wave 2 gives a player a
concrete reason to come back on day 1, day 3 and day 7, and refreshes the 30-day update boost on 5 Dec, before the
8 Dec 10:54 UTC end.

## Gap check (what the live game already has)

| Hook | Already in the game | Gap |
|---|---|---|
| D1 | Daily gift strip; day-0 teaser "Tomorrow: Epic"; offline farm pay (`AWAY_MAX` 8 h, `AWAY_FULL` 2 h) | No visible *thing waiting* at the farm; offline pay caps at 8 h, so a next-day return finds nothing that grew overnight |
| D3 | `DAILY_EGG` day 3 = Legendary | Only shown inside the Gifts panel; nothing in the world says "come back" |
| D7 | `DAILY_EGG` day 7 = Secret; weekly Festival of Lights; weekly board reset (Monday) | No weekly goal the player can see and progress through |
| Tone | "POWER FADED!" card when the Golden Run ends | A loss frame on the most exciting moment |

## Wave 2 scope (one batch, one publish)

### 1. Tide Vault egg (D1 core, Retention + Creative)
- A small vault at the farm gate (a world object, not a HUD panel) fills with tide over **20 h** real time,
  counted from the end of the last session. Shown as a glass dome with rising water and a gold beacon
  (`52_hilite.js`); a world label "TIDE VAULT 63%".
- Full vault: walk in and tap **OPEN** for one guaranteed **Rare+** egg (odds: rare 60 / epic 30 / legendary 9 /
  mythic 1), on the usual hatch beat (cinematic, sting, share card rules unchanged).
- First vault is short (**2 h**), so a same-day second session gets the reward and learns the loop. After that, 20 h.
- End-of-session teaser: on `visibilitychange` hidden, no extra UI, but the vault label reads
  "READY IN 19H" on the next frame; when the game opens with a full vault, the guide line points from the hero to
  the vault (hero to goal rule) and the goal line says "OPEN THE TIDE VAULT".
- Save: `vault:{at,n}` with `schemaVersion` bump and sanitize; clock tamper guard: a future `at` resets to now.
- Labels: every new control and pickup gets a 1-3 word label in en/id/fr (+ the other shipped locales).

### 2. Welcome-back beat (D1 feel, Art + UX)
- On a return after 2 h or more: a 1.4 s camera orbit over the farm with `coinFly` from the offline pay, then the
  vault if full. Taps skip it at once. Runs through the existing cinematic priority queue and cooldown; never
  blocks input.

### 3. Weekly Festival checklist (D3/D7, Live-ops)
- In the festival badge's panel: 3 weekly milestones (catch 3 Lantern creatures, hatch 1 festival creature,
  play on 3 different days), each with a reward (cash, Lantern Egg, Mythic Egg at 3/3). Resets with the festival week.
- "Play on 3 different days" is the D3 hook; the 3/3 Mythic reward lands on day 3+ of the week.
- Lantern Egg pity: the first catch of each new UTC day has double Lantern odds (shown as "LANTERN LUCK").

### 4. Tone fix
- Replace the "POWER FADED!" card with a gain-framed toast: "Golden Run over! Speed {n} = your first aura".

### 5. Engine soak (perf, carried from the war room)
- Retire the second `WebGLRenderer` in `66_itemart.js` (`IA.r`); render item icons through one render target on the
  main renderer. Measure draw calls and frame time before and after on the PowerVR-like profile.

Deferred (not in Wave 2): HUD 2x2 right-grid merge (the measured layout has no overlap and the left stack is 24%),
3D share art, monster silhouettes, chase FOV warp. They don't move retention in the measurement window.

## Measurement window, 3-4 Dec (Wave 1 effect)

Baseline is the 1 Dec war-room snapshot. Read twice: 3 Dec ~12:00 UTC and 4 Dec ~12:00 UTC.

| Metric | Source | Baseline | Wave 1 target |
|---|---|---|---|
| Plays/day | `list_my_games` plays delta, 24 h | 1,157 | 1,500-1,850 |
| p50 / p75 session | creator analytics 7 d | 111 s / 262 s | 125 s / 300 s |
| Share of sessions > 5 min | creator analytics 7 d | 20.5% | 26% |
| Shares / likes per 1K | creator analytics | 24.7 / 16.5 | hold |
| Row placement web + app | `tools/traffic/visibility.js`, `row-language-check.js`, 5 seeds / 5 guests | web 3.6%, app 0% | hold or up |
| Errors | any player-reported tap or load issue | none | none |

The analytics window is 7 days, so 3-4 Dec shows a blend. Read the direction, not the absolute number. If p75
does not move toward 300 s by 4 Dec, cut item 5 and put the time into item 1's first-session pacing instead.

## Build and QA timeline

| When (UTC) | Step |
|---|---|
| 2 Dec after Wave 1 publish | Pull live, diff against the repo upload set, branch for Wave 2 |
| 3 Dec | Build items 1-4; unit tests for vault fill, odds, tamper guard, checklist reset, pity (deterministic, injected clock) |
| 4 Dec | Item 5; full touch audit plain/stuck/held at 360x780 with new steps: vault fill (injected clock), open by touch, checklist panel, welcome-back skip by tap; HUD rects + 2x crops; load time on throttled profile |
| 4 Dec evening | Save draft, send to the coordinator with shots; fold in the 3-4 Dec numbers |
| 5 Dec ~14:00 | Coordinator publish (24 h rule met; update boost resets before 8 Dec) |

## Done when
- All four hooks work by touch from a fresh save and from a returning save (injected clock), on the real start flow.
- Touch audit all ok in three modes; no HUD overlap; every new control labeled in every shipped language.
- Unit tests pass; no new console errors; frame time not worse than Wave 1 on the mobile profile.
- Draft saved, not published, with the evidence in `production/qa/evidence/reel-and-hatch-wave2/`.
