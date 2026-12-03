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
