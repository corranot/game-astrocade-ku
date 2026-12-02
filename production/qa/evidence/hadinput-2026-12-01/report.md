# hadInput and idle audit: Voxel, NEKO, Paws, Squishy, Tiny Town (1 Dec 2026)

Active play counts only on 5-second heartbeats with input (playbook, FEED_GAME_FPS / hadInput). Goal: no hands-off
stretch over 5 s, and a visible prompt within about 3-4 s whenever a player stops touching.

Method: live served page (`tools/live-capture.js`) at 360x780, real CDP touch (`tools/touch-audit/served.js`), full
start flow, then 12 s with no input; code read for timed sequences. Drafts re-audited with the same touch flows
(plain mode): every step reached, 0 page errors.

## Findings, ranked by expected effect on plays

1. **Tiny Town: opening story scene, 4 auto lines (~7-8 s hands-off) right after the first chain**, inside the
   10-30 s bucket. Fix: 3 lines, each line moves on after 1.0 s (was 1.3 s); tap still advances; the idle pointing
   hand comes after 4 s (was 6 s). About 4.5 s.
2. **Voxel: no idle prompt after the first mine.** The "Hold to mine!" hand showed only in the first-time tutorial.
   Fix: it returns for 2.5 s after 4 s without a touch (at most every 10 s). Big wonder builds also played a long
   camera show (block launches spaced 0.022 s each, then 2.2 s hold); now all launches fit in about 2 s and the hold
   is 1.6 s (a tap still skips).
3. **NEKO: idle gave only a quiet purr after 5 s, no words.** Fix: after 3 s still, the localized "Pounce the toys!"
   banner shows with the purr (every 7 s at most), during the welcome too.
4. **Paws: idle guide arrow only 10 s after the last fish.** Fix: the arrow and its text label also show after 3 s
   without a touch.
5. **Squishy: no change.** Every stage already shows its hand hint within 0.6-3 s; the sale sequence runs about 3.5 s.

Not fixed here (other scope): NEKO's touch buttons have no text labels (owner rule: every control labelled).

## FPS

Container numbers (software GL, 4x CPU throttle): 2-8 fps on all games. This box renders WebGL on the CPU, so these
are not phone numbers and say nothing about fpsMin / fpsStd on a real low-tier phone. Real values need the host's
FEED_GAME_FPS telemetry or a device run.

## Drafts (not published; 24 h rule)

| Game | Draft version |
|---|---|
| Voxel Wonderland | 01M8SKX560KSVBWC6YAYK05N2C |
| NEKO ZOOMIES | 01M8SKX3BX4H96XH78GTDTTCZF |
| Paws Chaos | 01M8SK1KHNQV91NQ86BRF3S4F3 |
| Tiny Town Mayhem | 01M8SK1SD70HFKGKV4GKHPS0YS |

Shots: `neko-idle-banner.jpg`, `voxel-idle-hint.jpg`, `paws-idle-guide.jpg` in this folder.

## Round 2 (1-2 Dec): Tiny Town idle hand, four newest games, Voxel held-finger buttons

All drafts are HOLD for the 24 h window; the coordinator publishes.

| Game | Finding | Draft |
|---|---|---|
| Mega Dozer | Live: with a held (lost) finger the drive stick is dead, cargo stays 0/15. Input fix saved by the sweep thread; on top of it a worded nudge "DRAG TO DRIVE" after 3.5 s without input (`dozer-idle-nudge.jpg`). Urgent-fix candidate. | 01M8SNJEHRC3PQ2FGPSZRXZ8SM |
| Get Off My Grass! | FTUE spotlight places its hole in 720x1280 design space, but the overlay is laid out in real CSS px. On a tall phone (720x1560 frame) the hole sits on the hood (y~939) while the key is at y~1144 (`grass-live-key.jpg`). Fix scales targets to the screen; key, blades, drive and ring steps all land (`grass-fix-key.jpg`). | 01M8SN4YG0527FK20ESSZ2KCZ7 |
| Tiny Town | Idle hand never showed: `ftueTick` cleared it each frame, rewards reset the idle timer, and the hand was projected off screen. Now input-idle (3.5 s) or reward-idle (6 s), clamped on screen (`tiny-idle-hand.jpg`). | 01M8SMENZ1VPTVG5QVHAVNP41T |
| Mutant Lab | After three fusions the fuse hint waited 25 s of idle. Now 4 s. Built on the sweep thread's touch-fix draft. | 01M8T1EXV1MHK3YM1YVN67YVT7 |
| 50 Ways to Squash | Hand and text prompts already present. No change. | none |

Voxel held-finger buttons: the `tap()` helper acts on a non-primary `pointerup` as well as `click`. Sound, music,
language, mode and slot all acted in live and draft, in plain and held (LOST=2) modes. No shim needed; one would
double-fire.

Harness: `tools/touch-audit/served.js` now takes `VW`/`VH`, so games laid out at 720 px are audited in a
720x1560 frame (lesson 107).
