# Kitty Winter Skate: the kitty skated through props and props hid her from the camera

- What broke (owner, 4 Dec 2026): the kitty passed through lamps, trees, benches and rocks, and props between the lens
  and the kitty hid her.
- Root cause: physics knew only the height field (ramps, walls, boxes) and zone bounds; decorative props (lamps,
  snowmen, gift stacks, benches, pines, the waterfall rock, posts) had no collider, and the skater was a point with no
  body radius. The camera's sight-line check walked the height field only, so the same props never cleared.
- Fix: every drawn prop registers a solid (`W.solids`, circles and boxes sized to the mesh); the skater has a 0.45 m
  body that is pushed out and slides along (inward speed removed), with a lead-edge check on walls. World shaders
  dissolve pixels on the lens-to-kitty segment (screen dither, same programs); a lens inside a solid slides in along
  the arm (in fast, out slow). Comfort: no camera roll, FOV widening capped at 6 deg, shake translate 0.3.
- Guard: `tools/hero-visible-check.js` (in `tools/feel-gates.js` as `visible`) steers by real touch into each prop in
  the plan's `visible.visit` and measures hero pixels actually shown (>= 98% of frames), horizontal-ray penetration
  (zero), roll and FOV. Red-team line "Hero never clipped or hidden".
- Rule: a prop that is drawn is solid unless the design says it is not; visibility is judged on rendered pixels, not on
  a collider list.
