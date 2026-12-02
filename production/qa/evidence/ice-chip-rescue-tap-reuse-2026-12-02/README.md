# Ice Chip Rescue: taps dead in Dress up, 2 Dec 2026

Reported on the Android app: chip and rub worked, nothing in the Dress step could be tapped. Cause: after a lost finger
lift, the next finger arrives with the same pointer id, and the game ignored a pointerdown with the held id. Fixed in
draft `01M8TCP7BR8SN8G648WER0Z7VR` (not published). Lesson 160.

New audit mode `reuse` (no lift reaches the game, every touch has the same id):
- `loop-reuse-before.jpg`: old code, stalls in Warm (taps and new strokes ignored).
- `loop-reuse-after.jpg`: fixed code, full loop chip, warm, dress, cocoa, result, next friend; 3 stars, 0 errors.
- `tour-reuse-after.jpg`: 13/13 button steps (skip, sound, Friends, pages, chips, friend, language, close, gift).

The plain, stuck and held loops and tours also pass on the fixed code, 0 errors.
