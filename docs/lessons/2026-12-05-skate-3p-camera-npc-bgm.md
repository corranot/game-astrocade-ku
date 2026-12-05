# Skateboard Snow Park: third-person camera, two-finger controls, living NPCs, one indicator, real BGM (5 Dec 2026)

**What she asked (08:57 WIB brief):** the camera always behind the hero and never flipping, whipping or clipping; the
joystick only bottom-left, every other spot a camera swipe, true multi-touch, and an empty-area tap that never jumps;
one direction indicator only; no coin toasts in play; NPCs that ride like real players; a real music track.

**Root causes in the old build:**
- The camera had a 14 m crane-up ("camLift") that cleared walls by flying over them, and key-moment beats moved the
  lens 14 m away to frame the moment. Both took the view away from behind the hero.
- Input: everything left of 55% was the stick and everything right of it was a jump on press. A stick that had not
  moved for 1.2 s was ended by any new finger, so holding the stick still while touching elsewhere killed it.
- Three indicators competed: ground chevrons, an off-screen `#edge` arrow and an idle spot ring.
- A bank showed `+points · +coins` in a centre box with a `×N` line during play.
- Ghost skaters rode fixed ellipses on flat snow with a hop timer: no ramps, no rails, no reactions.
- Music was a procedural 114 BPM scheduler.

**What worked:**
- Camera: yaw eases behind `sk.yaw` at most `maxAutoYaw` (3.6 rad/s) with `wrapA`; it holds while the stick steers
  (the drag stays 1:1 on screen), for `manualHold` after a swipe, and 0.6 s after a 180-degree bounce. Pitch is clamped
  to [0.18, 0.72]. A spring arm sweeps pivot to lens over the height field (12 samples) and the solids, pulls in fast,
  lets out slowly, never goes under `minDist` 2.6 m (it tilts up instead), and `lensOut` lifts or slides a lens out of
  any solid. Beats only nod the look 15% toward the moment.
- Input: the stick zone is `x < 46% && y > 50%`. Other non-button touches are a camera drag with their own pointer id.
  The stick is replaced only by a new touch in its zone or the same id. A ghost stick is detected by `touchstart` with
  `touches.length <= 1`, not by a timer.
- NPCs: 4 instanced meshes (jacket, body, deck, hat) cover all riders, 4 on low and 6 otherwise. A small state
  machine (GO, RAMP, AIR, HOP, RAIL, STOP) uses the real `SURFACES` ramps and `RAILS`. Riders steer with a 9-direction
  probe and are pushed out with the player's own `pushOut`. They keep a soft distance from the player and each other.
- BGM: `lib.getAsset('bgm_snow_park')` is fetched after the first frame. It is decoded on the first gesture and played
  as one looping `AudioBufferSourceNode` through `bgmGain` 0.65, then the music bus at 1.0. An `<audio loop>` fallback
  runs only when decoding fails. When offline it stays silent. `dispose()` stops the source and closes the context, so
  two resets keep one track.

**Guards:**
- `prototypes/kitty-winter-skate/tests/camera-npc-bgm.js`: camera behind, pitch bounds, arm >= 2.6 m against walls,
  never inside a solid, no whip; no `#edge` or coin banner; NPC states, never inside a solid, 4 meshes; BGM single
  loop after 2 resets, gains 1.0, offline silent, zero console errors.
- `tests/touch-steps.js` step 6: a right-side tap does not jump and a swipe turns the camera.
- Step 13b: the stick held 2 s plus a second-finger camera swipe keeps the stick and does not jump.
- A red-team checklist line covers the same behaviour.

**Cost:** draw calls on the low tier went from 22 to 38 at the spawn view. The lower default pitch (0.40) shows more of
the park, and the riders add 2 meshes. Triangles went from 96k to 112k. Both stay inside the potato budget (150 / 200k).
Real-phone FPS is still decided on her phone.
