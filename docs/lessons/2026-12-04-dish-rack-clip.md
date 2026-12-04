# Dish Stack Frenzy: dishes poking through the rack (4 Dec 2026)

Owner report (Larisha, 4 Dec 2026): "kamu gak fix piring ijo yang nembus ujung tray?" (the green bowl pokes through
the tray's edge, and it had not been fixed).

- **Root cause:** every dish type was put on the same slot centre, whatever its size and tilt. A tilted plate's front
  edge dipped 0.06-0.09 below the rack floor, a front-row bowl's rim reached 0.02 past the front rail's inner face, and
  the tall front rails (lower rack 0.28, upper tray 0.21) cut the front row's dishes along a straight line, which reads as
  clipping from the game camera.
- **Fix:** `restPos(type, slot)` lifts and pulls each dish in from its own swept-profile box (`dishBox`) against the
  rack's inner faces (`rackBox`), cached per type and slot; the front rails are lower (lower rack 0.14, upper tray 0.11)
  and the lower rack's front rail sits 0.1 further out.
- **Guard:** unit test "every dish type rests inside the rack walls and above its floor in every slot"
  (`prototypes/dish-stack-frenzy/tests/logic.test.mjs`), seen failing on the old placement (floor and front wall) and
  passing after. Red-team line: front-row dishes show whole above the rack rail.
- **Rule:** placement of objects of several sizes in a container is checked per size against the container's inner
  faces, not per slot centre; and a fix the owner reported must be confirmed against her own screenshot before it is
  called done.

## Same round: stutter on her phone

- **Cause:** the stack's sway angle was stepped by the fixed 60 Hz rules and drawn as-is, so on a 90/120 Hz phone
  screen it moved on every other frame (a visible judder on the most-watched object).
- **Fix:** keep the angle before each rule step and draw it interpolated by the leftover time (`drawA`); ambient
  sparkle picks a slot without allocating an array per frame. Camera and lerps were already scaled by real dt, dt is
  clamped to 50 ms after a resume, and the loop is rAF-only.
- **Rule:** anything moved by a fixed-step simulation is drawn interpolated between steps.
