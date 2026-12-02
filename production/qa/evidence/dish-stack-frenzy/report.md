# Dish Stack Frenzy: Cozy Kitchen — M1-M3 QA report (2 Dec 2026)

Build: `prototypes/dish-stack-frenzy/` (plan.md §12 M1-M3). Astrocade: private game `01M8WATJ9SFS7MNGB9XRKRMQ8K`,
draft `01M8WEN30KSC082VGQP7VQQW8W` (round 2; round 1 `01M8WB5X9SKE5MP7B6W7B353VN`, first full save `01M8WAWXQWCYF28BG0M894P0J5`) (`is_current_draft: true`, `is_published: false`). Not published, no thumbnail
(owner rules; launch waits for Mutant Lab to pass 150-200 plays `[SEEN: CFG 3478718458 max_plays_for_new:150, CFG 288433364 plays_threshold:200]` and the owner's go-ahead).

## Gates
| Gate | Result |
|---|---|
| `node --test prototypes/dish-stack-frenzy/tests/logic.test.mjs` | 33/33 pass |
| `node tools/check-seen-gates.mjs prototypes/dish-stack-frenzy/` | ok (`capabilities.needs.haptics: "optional"` only `[SEEN: 163l_g10al3p5.js]`) |
| `bash tools/ci-checks.sh prototypes/dish-stack-frenzy/` | all checks passed |
| `node tools/astrocade-bundle-test.js` (repo and pulled draft) | started, 0 errors, 202-203 KB bundle, 25-36 draw calls (budget 50), leaderboard + share + save-on-hide detected |
| Message burst (lesson 177: Fever + mega stack + bounty toasts + load-clear banner in one frame; ar, hi, en at 360x780 and 360x640) | fixed: the score pop sat behind the load-clear banner; it now sits under it (`burst/`) |
| Upload set | 208 KB (budget 250 KB), 0 `.glb`; pulled draft is byte-identical to the repo upload set (12 files) |
| Load (`tools/load-time.js`, 4G profile, CPU throttled, software GL) | `__load.done` (first drawn frame) 1.21-1.35 s; 2 frames later 1.76-2.09 s (shadow/VFX shader compile) |
| Real-touch audit, 360x780 (`tools/touch-audit/audit.js` + `tests/touch-steps.js`) | plain, stuck, held, reuse: 30/30 checks each, 0 page errors |
| Regression audit (`tests/regress-steps.js`, returning-player save) | 7/7 pass; 4/7 fail on an unfixed copy (watched failing) |
| 7 languages (en, ar RTL, es, vi, hi, bn, id) | 0 clipped text nodes, 0 fonts under 9.5 px, all 8 screens per language |
| Glare (near-white <= 1.5 %, bright <= 12 %, mean luminance <= 165) | all 56 language shots, all views and all touch shots pass after darkening menus and kitchen 1 |
| Rim colours dE >= 22 | unit test passes |
| `destroy()` + `run()` x4 | geometries 33 -> 33, textures 12 -> 12, 1 canvas |
| FPS | NOT ASSESSED on a phone: this container renders with SwiftShader (software), so its FPS is not a phone number |
| `tools/live-play.js` on the live app build | NOT ASSESSED: the game is private, so there is no public srcdoc to capture; the same 4 finger modes ran locally on the same files |

## Fresh-eyes bug hunt (subagent) — fixed
1. Golden Rinse 2x kept paying after its timer ended (modifiers now rebuilt when it ends).
2. Fever music and tint stayed on when a load cleared or the kitchen changed during Fever.
3. Returning players got the tutorial rack and level-1 trips on their first load (untouched load rebuilt after the save arrives).
4. Master Rush waves never varied and never held golden plates (solvability check used trips - 1).
5. A second vault claim on the same calendar day grew the streak.
6. A spill could open the upper tray in the rules while it stayed closed on screen.
7. The vault unlock counted clears per session instead of lifetime clears.
Also: `window.destroy()` now cancels a start that waits for Three.js; a save returned as a JSON string is parsed;
the tutorial ring guards against an empty target; the Fever meter acts on the press (reuse-mode audit found it
click-only).

## Evidence
- `touch-plain/` full run (17 shots); `touch-stuck/`, `touch-held/`, `touch-reuse/` key steps.
- `lang/` per language: stack screen, Sets menu and a 2x crop sheet (HUD, action buttons, tutorial card, load card);
  English menus (kitchens, upgrades, vault, rank, wrap).
- `views/` 360x640, 412x915, 768x1024, 1280x720; kitchens 2-4, Fever mega stack, mega beat, muted preview (`run('edit')`).

## Round 2: coordinator visual review fixes (2 Dec 2026, draft `01M8WEN30KSC082VGQP7VQQW8W`)
| Review item | Fix |
|---|---|
| Jagged dish and cabinet edges | MSAA always on; DPR caps 2 / 1.75 / 1.5 (phones start at 1.75, adaptive quality steps down) |
| HUD about 25 % of the screen | one stat row (Coins, Trips left, Fever) + one row of six labelled tiles + goal line: 188 -> 145 px at 360x780 |
| Empty floor band at the bottom | Drop / Upper Tray / SHELF IT! in one bottom bar; the camera holds width by what the player uses (rack dishes, cabinet doors) and tilts up to 12 deg until the kitchen fills the height |
| SHELF IT! dimmed in tutorial step 2 | action buttons sit above the tutorial dim layer |
| hi 2x composite cut the tutorial card and result panel | one 2x crop per control per screen, 53 per language, 7 languages (`/mnt/project-files/dish-stack-frenzy/crops-2x-r2/`); repo keeps a sheet per language (`lang/*-crops-2x.jpg`) |
| "Trips 5/5" after a load | the cell reads "Trips left" with the remaining number only (7 languages) |
Found and fixed in the same round: Hindi and Bengali vowel signs cut at the top of HUD labels (`overflow:hidden` +
`line-height:1`, lesson 179); a Spanish label clipped inside an inline span the overflow probe could not measure
(labels are now block, so `fit()` and the probe see them); toasts wrapped at half width; Upper Tray now centres between
Drop and SHELF IT!; the step 3 tutorial card sits under the HUD so it never covers the score pop.

| Gate | Result |
|---|---|
| Logic tests | 33/33 |
| `tools/ci-checks.sh` | all checks passed |
| Bundle test | 0 errors, 205 KB, 20 draw calls |
| Load (4G) | `__load.done` 1.33-1.41 s |
| Touch audit 360x780 plain / stuck / held / reuse | 30/30 each, after the last fix (`touch-*/`) |
| Regression audit (returning-player save) | 7/7 (`regress/`) |
| 7-language per-control crops | 0 clipped, 0 fonts under 9.5 px |
| Glare | en kitchen 2, tutorial and hi result card pass |
| Upload set | 212 KB; pulled draft byte-identical to the repo upload set (12 files) |
