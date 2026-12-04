# Kitty Winter Skate: goal flash pushed MEOW letters under 3:1 contrast on slow CI

- What broke: CI ui-lint (PR 634, fr 360x640) failed contrast on the MEOW letters and the 0/4 count inside the goal pill
  (2.0-2.8:1). It did not reproduce locally: the slow runner caught the goal's flash animation, whose
  `filter: brightness(1.35)` lightened the purple behind the text.
- Root cause: the resting contrast was only about 3.0:1 (yellow #ffe066 and pale #d9ecfa on #8a66ec), so any brightening
  animation dropped it under the gate.
- Fix: darker goal top (#6f4fd6), white unlit letters, flash peak brightness 1.15. Resting contrast is now about 4:1 and
  stays over 3:1 at the flash peak.
- Rule: text on an animated (flash, pulse, glow) surface must clear 3:1 at the animation's brightest frame, not only at rest.
  Red-team checklist line added.
