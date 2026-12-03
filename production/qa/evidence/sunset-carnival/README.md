# Sunset Carnival: Theme Park Revival — QA evidence (3 Dec 2026)

Build: branch `claude/project-thread-5wiwik`, folder `prototypes/sunset-carnival/`.
Shots: 360x780, real CDP touch, from the real start flow (`tests/touch-steps.js`), shrunk to 480 px wide.
Full-size copies: `/mnt/project-files/sunset-carnival/` (`contact-full.jpg` = all 19 steps).

| Gate | Result |
|---|---|
| Unit tests (`node --test prototypes/sunset-carnival/tests/*.test.mjs`) | 45/45 pass |
| `bash tools/ci-checks.sh prototypes/sunset-carnival/` | all checks passed |
| `node tools/astrocade-bundle-test.js prototypes/sunset-carnival/` | started, 0 errors, 0 fails, start 3.7 s, leaderboard + share + save-on-hide true, 47 draw calls |
| Touch audit, 4 finger modes (`tools/touch-audit/audit.js`) | plain 58/58 (en), stuck 58/58 (en), held 56/56 (en; the two lost-stick checks skip in held mode), reuse 58/58 (hi) — logs `audit-*.log` |
| Draw calls (plan budget 55) | 46 start park, 48 restored park, 54 worst case (night + fireworks + every particle pool live) |
| Glare / contrast (`tests/glare_check.py`) | glare <= 1.03% on every shot (limit 4%); derelict -> revived dLum +61.0 (min +60) |
| Motion (`tests/motion-frames.js`, 0.6 s apart) | 30.6, 20.3, 19.8 % pixels changed (`motion-frame-0/3.jpg`) |

## Steps shown
01 start + walk spotlight · 02 GRAB spotlight · 03 grab · 04 wash · 05 weld · 06 paint palette · 07 power
cascade · 08 coaster ride · 09 BEFORE/AFTER wipe · 10 park open · 11 shop · 12 decor place · 13 night ·
14 Polaroid share · 15 Ferris ride · 16 vault claim · 17 menu in Arabic (RTL) · 18 weekly speedrun · 19 after
reload (save kept). `reuse-hi-17-menu-ar.jpg` and `*-16-vault.jpg` are from the other finger modes.

## Fixed in this round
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
