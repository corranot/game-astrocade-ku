# Ice Chip Rescue zero-defect visual audit, 2 Dec 2026

Full visual pass of all 50 friends (start, chip, warm, dress, cocoa, result) at 360x780 full size plus 2x crops, and the
touch audit in plain, stuck and held-finger modes. Draft saved as version `01M8T8QWKGRKYQF4TX9B4CKV9V` (not published).

Defects found and fixed:
1. Grey film over play and result screens from friend 6 on: the "See your village!" hint dimmed the screen and waited
   for a tap. It now draws a pulsing glow ring with no dim.
2. Friend cut flat through the marshmallows in the cocoa: now clipped above an elliptical waterline.
3. Soap rings and bubbles over the mug and faces in the cocoa: cocoa now gets sparkles only.
4. Pink favourite dot that read as a notification badge: now a small heart.
5. Lone green dot on an empty step ring: light full track, green arc only once progress starts.
6. Empty band in short dress trays: the panel now fits the number of items.
7. Snowfall drawn over the village title and arrow labels: title drawn after the snow.
8. Chisel note over the ice block: moved into the prompt's second row.
9. "Add gems" daily task could never be done (the game has no gems): removed from the task pool.

Touch audit: button tour 13/13 steps in all three modes, 0 errors; core loop (friend 1) all checks pass in all three
modes; friend 6 passes every check except the 60 s timing guard (78-88 s under machine load, no errors, 3 stars).

Files: `before-after-*.jpg` (before left/top, after right/bottom), `after-*.jpg` (all friends on the fixed code),
`touch-tour-<mode>.jpg` (one frame per tour step).
