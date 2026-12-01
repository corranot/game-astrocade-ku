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
