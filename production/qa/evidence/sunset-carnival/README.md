# Sunset Carnival: Theme Park Revival — QA evidence (3 Dec 2026, round 4)

Build: branch `claude/project-thread-5wiwik`, folder `prototypes/sunset-carnival/`.
Shots: 360x780, real CDP touch, from the real start flow (`tests/touch-steps.js`), shrunk to 480 px wide.
Full-size copies: `/mnt/project-files/sunset-carnival/` (`contact-full.jpg` = all 19 steps).

| Gate | Result |
|---|---|
| Unit tests (`node --test prototypes/sunset-carnival/tests/*.test.mjs`) | 45/45 pass |
| `bash tools/ci-checks.sh prototypes/sunset-carnival/` | all checks passed |
| `node tools/astrocade-bundle-test.js prototypes/sunset-carnival/` | started, 0 errors, 0 fails, start 3.9 s, leaderboard + share + save-on-hide true, 49 draw calls |
| Touch audit, 4 finger modes (`tools/touch-audit/audit.js`) | plain 60/60 (en), stuck 60/60 (en), held 58/58 (en; the two lost-stick checks skip in held mode), reuse 60/60 (hi) — logs `audit-*.log` |
| 8-language text fit (`tests/lang-fit.js`, new) | all ok: goal pill one line at 40 px in every language, every decor label fits, hint/FTUE >= 13 px — crops `lang-8-crops.jpg` |
| Draw calls (plan budget 55) | 47 start park, 49 restored park, 55 worst case (night + fireworks + every particle pool live) |
| Glare / contrast (`tests/glare_check.py`) | glare <= 2.15% on every shot (limit 4%); derelict -> revived dLum +65.0 (min +60) |
| Motion (`tests/motion-frames.js`, 0.6 s apart) | 21.2, 22.3, 21.9 % pixels changed (`motion-frame-0/3.jpg`) |

## Steps shown
01 start + walk spotlight · 02 GRAB spotlight · 03 grab · 04 wash · 05 weld · 06 paint palette · 07 power
cascade · 08 coaster ride · 09 BEFORE/AFTER wipe · 10 park open · 11 shop · 12 decor place · 13 night ·
14 Polaroid share · 15 Ferris ride · 16 vault claim · 17 menu in Arabic (RTL) · 18 weekly speedrun · 19 after
reload (save kept). `reuse-hi-17-menu-ar.jpg` and `*-16-vault.jpg` are from the other finger modes.

## Red-team fix round (3 Dec 2026)
Report: `production/qa/evidence/sunset-carnival/redteam-2026-12-03/report.md`. Shots `rt-*.jpg` (360x780 and 360x640).

| Gate (red-team round) | Result |
|---|---|
| Unit tests (49, incl. new `pacing.test.mjs`, economy sink + offline tests) | 49/49 pass |
| Touch audit 360x780, honest holds (no finishAll) | plain 73/73, stuck 73/73, held 71/71, reuse 73/73 (hi); 360x640 plain 73/73 — `audit-rt-*.log` |
| Honest pace (game-s, SwiftShader) | wash 51.5-51.6 s; paint 16.2-16.3 s of holding + ~24 s walking |
| `tests/lang-fit.js` at 780 and 640 | all ok, 8 languages |
| `tools/ui-lint.js` (8 langs x 360x640/360x780/412x915) | 0 FAIL (goal pill clip fixed), 21 WARN tap-44 on 40 px HUD buttons |
| Bundle test | 0 errors, 0 console.error, 49 draw calls |
| `tools/ci-checks.sh` | all checks passed |
- P0 wash reveal: the wash planes sat under the deck slab bevel (y 0.06 < 0.068) and were hidden; now y 0.09, with
  dark moss grime over bright cream stone (`rt-wash-*`). P0 grind: the sweep sprays at full power, paint flows along
  the ride; honest pace in the touch audit is wash 51.6 game-s and paint 16 s of holding plus walking, and
  `tests/pacing.test.mjs` (no finishAll) keeps both in 30-70 s. P0 sign: "SUNSET CARNIVAL" is measured to fit.
  P0 ride: CHEER and "Cheer on the ride!" for the whole coaster ride, "Enjoy the view" on the Ferris wheel.
- P1: unique decor icons; the walk ring sits above the card at 640 with an animated drag hand; FTUE covers 11 steps
  (walk, look, GRAB, SPRAY, WELD, PAINT, POWER, BOARD, Shop, Decor, Vault), each finished by the real action;
  upgrades go to level 25 (1.55x cost per level past 3) and a "While you were away" card pays 25% of the guest
  rate for up to 8 h; the opening crowd stands 8-11 m out and the rating starts at 2 stars with a label; the vault
  hides Claim after a claim, tasks show progress bars, SVG lock/gift; dark pill toasts; shop row icons; tree
  clusters, a pastel hill town, a lake with a lighthouse; warm carousel underside; the Ferris wheel moved 1.5 m
  west so the cabin view clears the carousel canopy.

## Round 5-6: voxel guests (3 Dec 2026)
- The owner picked style #5 (voxel / blocky) from the character catalog. Guests are now block bodies with an 8x8 pixel
  face (eyes with pupils and a catch light, brows, blush, mouth), short-sleeve shirt caps, a belt and chunky sneakers.
  Still 5 instanced batches: 49 draw calls per frame in the bundle test, no console errors.
- Riders: coaster guests sit at 0.6 scale, shoulders above the car rim (two per 0.95 m bench, sneakers inside the car).
  The Ferris tub is lower, with corner posts up to the roof, so 0.68-scale riders show head and shoulders.
- HUD: on screens up to 660 px tall the BOARD button steps left of the side column (360x640: BOARD 180-276 px, column
  284-348 px). The HUD unit also follows height (`min(0.278vw, 0.1vh)`, never under 1 px), so the side column fits on
  768x1024 and 1024x768 (it ran off the bottom before). Phone sizes are unchanged.
- Shots: `r6-voxel-{plaza,coaster,ferris,wide}.jpg` (360x780), `-640.jpg` (360x640), 2x crops `r6-voxel-*-2x.jpg`,
  `r6-voxel-strip.jpg` (top 360x780, bottom 360x640).
- Gates: unit 45/45; lang-fit all ok at 360x780 and 360x640; touch audit all ok in plain, stuck, held and reuse (hi) at
  360x780 and plain at 360x640.

## Round 4: coordinator visual review (3 Dec 2026)
- Park open: after Open Park! the hero turns to face the revived park, and the first 7 guests stand 3.5-6 m ahead
  and cheer toward the hero before they stroll off. Rides and guests share the frame, with no empty floor band.
  Checked at 360x780 and 360x640.
- Toast: the toast beside an open dialog sits in the band between the top HUD row and the dialog (or below the
  dialog), never over the goal pill. Strip at 640 and 780: `r4-toast-strip.jpg`. Audit after it: 640 plain 60/60;
  780 plain 60/60, stuck 60/60, held 58/58, reuse 60/60 (hi).
- 360x640: the side buttons start below the lowest edge a 3-line hint can reach, so the hint never touches Shop.
  An open dialog also hides the action button, so no BOARD shows through under the vault.

## Round 3: coordinator visual review (3 Dec 2026)
- Polaroid: the drone now orbits high over the deck centre along the player's heading (radius 28 m, height 18 m,
  `photo` in `game_config.json`) and eases in over 0.6 s, so the snap shows the whole park. Before, it sat 6 m
  behind the player at 8 m and, at the entrance, framed the arch sign up close.
- Deck: the teal and coral painted planks are gone. The oak is calm and warm, with small per-plank tone steps,
  soft grain and lighter bump.
- Guests: the head is a smoother egg shape. The hair crown and back follow the head, so there are no flat top or
  vertical sides. The torso has round shoulders. Arms and hands are rounder and thicker, with more segments.

## Round 2: coordinator visual review (3 Dec 2026)
- Guests: the hair cap no longer covers the face (eyes, brows, nose, ears, smile show), skin / shirt / hair / pants
  are separate tint masks so hands, neck and sneakers keep their own colours, guests keep a body width apart.
- Goal pill: words on one line (shrink to fit, 10-unit floor), count beside the progress bar, exactly 40 px.
- Decor: a 5x2 grid, every card whole on screen. Side buttons hide under a dialog (no toast over Shop).
- Polaroid starts on the drone view (whole park in frame). Hint 14 px (3 lines), FTUE card 14 px.
- Deck: painted boardwalk planks, low-frequency grain (no moire), warm night glow; start pitch +0.12 so the rides
  fill the portrait frame. Render scale caps up (low 1.2, mid 1.5, high 2.0) with MSAA on every tier.

## Fixed in round 1
- Draw calls 68 -> 46-54: per-vertex roughness/metalness/tint "kit" material (one draw per debris kind, tool,
  coaster train, cabin set, horse set), idle particle pools / empty guest batches / cleared debris / faded light
  shafts hidden, additive double-sided beams drawn in one pass. No feature removed.
- Code-read bug hunt: save read retries every 5 s (a failed read no longer disables saving), a speedrun's paint
  never reaches the saved park, quitting a run stops tool loops and effects, a lost stick or action finger with
  another pointer id is released by the next lone touch, guests never board the player's Ferris cabin, vault dots
  match the streak after a missed day, the vault reads the live save.
- Visual review: kit materials follow the world tint (horses, cars, cabins were grey), the Ferris ride camera
  sits past the A-frame legs (a leg filled the view), guests keep 2.8 m from the camera, toasts sit beside an open
  dialog instead of over its title, vault wait reads h:mm:ss.
