# Kitty Winter Skate: red team, round 5 (3 Dec 2026)

Fresh-eyes reviewer (did not build the round), empty save, real CDP touch at 360x780, honest pacing.
Result: 0 P0, 5 P1, 12 P2. Every P1 was fixed and re-checked in the same round.

| # | Sev | Finding | Fix | Re-check |
|---|---|---|---|---|
| 1 | P1 | FTUE grind step finished without the GRIND tap: rolling onto the rail auto-grinded (`06-ftue-step3.jpg`, `07-at-rail.jpg`). | Removed the auto-grind; the step now needs the real GRIND press (hand and spotlight on the button). | Touch audit 4 modes 65/65 ok; ftue gate PASS. |
| 2 | P1 | Hero hidden behind walls: the camera only faded the snowball; pinned behind the west halfpipe wall for 15 s (`23-hp-inside.jpg`). | Sight-line check from the kitty to the lens over the physics height field every frame (0.2 m steps, overhang sample); the lens cranes up over the solid and looks down at her, easing back after. | Probe behind both halfpipe walls: ray from lens to kitty clear of the wall (`fix-hidden-hero-crane.jpg`). |
| 3 | P1 | Ghost skaters rode through the roof ramp and inside the halfpipe walls (`26-hp-east-1.jpg`, `crop2x-ghost-clip.jpg`). | New loops on open flat snow, checked against the physics layout (no ground above 0.05 m within 0.7 m of the path). | Layout scan: 0 hits on all 4 loops. |
| 4 | P1 | Flat dead band at spawn: the rooftop read as one empty lilac slab (`10-after-skip.jpg`). | Rooftop start deck: lilac border, painted launch lane with coral chevrons, vent, snow drifts. | `fix-spawn-deck.jpg`; ui-lint 0 FAIL. |
| 5 | P1 | Guidance edge arrow drawn over the combo/score pill (`crop2x-arrow-over-pill.jpg`). | The arrow keeps out of the combo pill's box (moves below or above it). | Code check; touch audit green. |

P2 handled this round: Boost looks dim while uncharged; mountain ridges darker with snow only at the crest; snow tracks skip
stone floors. P2 left for a later round: trick pills briefly over the hero, MEOW tile pop overlap, toast stacking height,
42 px pills off the 8 px grid (ui-lint WARN only), halfpipe outer side plain, Bengali "Manual" tight padding, landing
outside the halfpipe can pin the rider, rank numbers in the `?local` mock, three.js loaded from cdnjs (as in every
Astrocade build of this game).
