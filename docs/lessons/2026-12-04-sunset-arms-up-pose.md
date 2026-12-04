# Sunset Carnival: cheering guests raised their arms behind the head

- **What broke (Larisha, 4 Dec 2026):** when guests raised both arms (cheering, coaster drops), the arms went too
  far back and the pose looked wrong.
- **Root cause:** the guests face -z and the arm hangs down -y, so a positive x rotation lifts the arm forward. The
  cheer used rx = -2.9 (and the shoulder clamp allowed -3.0 to 0.9), so raised arms swung up past vertical and ended
  behind the head. The clamp itself had the joint range backwards: it allowed a 172 deg backward swing and capped
  forward flexion at 0.9 rad.
- **Fix:** `armPose()` in visitors.js. Raised arms go up about 11 deg in front of vertical (17 deg while clapping),
  in an open V that clears the face. Shoulder range: forward flexion up to 3.0 rad, backward extension at most 0.9 rad.
- **Guard:** `prototypes/sunset-carnival/tests/armPose.test.mjs` checks that raised arms point up and in front, and
  that no pose leaves the shoulder range. Red-team line: "Raised-arm poses" (render front and 3/4 views; a hand
  must never end behind the head).
- **Rule:** clamp a joint range against the rig's facing axis and check it with a test. A clamp that is merely
  symmetric-looking can hide a reversed range.
