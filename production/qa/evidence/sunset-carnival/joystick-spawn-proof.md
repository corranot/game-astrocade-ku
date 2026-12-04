# Sunset Carnival joystick: the spawn back-diagonals are wall slides, not a mapping error (3 Dec 2026)

`tools/joystick-check.js` (PR 599 head 5fa7fea, plan without `afterStart`) on this round's build: FAIL 2 of 21
(135 deg = 45.0, 158 deg = -9.6), see `joystick-gate-pr599-spawn.json`. Both rows travel less than the free run
(0.95 and 1.23 u vs 1.35 u), and two more rows read "no travel" (247, 293).

Why: the gate runs its 24 holds back to back from wherever the last one ended (2.6 s each, about 5 m of walking),
so the hero drifts. A trace of the same hold sequence from the spawn (0, 11.5), yaw 0:

| thumb | from (x, z) | to (x, z) | what stopped it |
|---|---|---|---|
| 45 | (-1.67, 11.38) | (2.09, 14.95) | back rail: deck bound z 15.3 minus body radius 0.35 |
| 68 | (-1.35, 11.48) | (0.44, 14.95) | back rail (same clamp, z = 14.95) |
| 135 | (-1.79, 10.26) | (-5.49, 12.56) | lamp post collider (-6, 10), r 0.25 + body 0.35 |
| 158 | (-1.73, 8.84) | (-7.15, 11.13) | slides along the lamp post (-6, 10) |

Colliders near the spawn come from `world.js`: lamps at (+-6, 4), (+-6, 10), (+-6, 15) and the deck bounds
x +-16.8, z -13.8..15.3. Nothing lies within 3 m of the spawn itself (probe: 0 colliders within 3 m).

Mapping check from the spawn itself, each drag from a fresh start (the gate's drift removed):
`SPOT=spawn node prototypes/sunset-carnival/tests/stick-dir.js` = 48 real CDP touch drags (16 angles x 3 headings,
incl. every back-diagonal), worst error 0.00 deg. So the thumb-to-ground mapping is exact at the spawn; the gate's
off rows are the hero sliding along the rail and a lamp post after earlier holds walked it there.
