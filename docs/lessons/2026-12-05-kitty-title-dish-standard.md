# Kitty Winter Skate -> Skateboard Snow Park: title, and the Dish lessons carried over (5 Dec 2026)

- **Title did not match the game (owner finding).** Larisha: "menurutku judul game ini gak cocok sama isi gameplay
  nya". "Kitty Winter Skate" reads as a cat ice-skating; the game is a kid in a cat-ear helmet on a skateboard doing
  kickflips and grinds in a snow park. She picked "Skateboard Snow Park: Tricks & Grinds". **Rule:** a title names the
  hero, action and setting the player sees in the first seconds; a costume detail (cat ears) is not the hero, and a
  winter word next to "skate" means ice skates. Guard: owner-complaints line and red-team "title test".
- **Carried over from Dish (close-out order Dish -> Kitty):** one action per press with no 450 ms window and the
  0.3 s guard on self-opening panels (onTap copied from Dish); DPR up to 2 from the first frame, no resolution or
  shadow-off steps mid-play, ResizeObserver + DPR poll; near plane 1.0 (was 0.3); HUD fully hidden behind an open
  panel; Reset progress in the Menu (two taps, rebuilds in place, no reload); the boot-fail retry no longer calls
  `location.reload()`; Arabic keeps the LTR layout (text-only RTL, stick stays left); French added (8 languages);
  share sends a 720x1080 card and a dismissible Share sheet (preview, Share, Later) opens after peak moments, 90 s
  apart, never in the first minute or the tutorial, only when the thumb is off the stick.
- **Z-fight scan found five real overlaps** (`prototypes/kitty-winter-skate/tests/coplanar.js`, whole park, all zones):
  the lodge box built twice, the spine's two copings on one ridge, the roof front on the drop-in ramp's back wall, the
  megaramp's gold bar on the ramp wall, shared rail-end posts, E/M/W letter bars sharing front and top faces; candy rail
  stripes overlapped 1 cm with the same radius (alternate stripes are now 2 mm fatter). 0 pairs over 0.01 m2 now.
- **Guards:** `tests/coplanar.js`, `tests/share-reset.js` (sheet, card size, Later, reset in place), touch-steps share
  check expects the card; unit test expects 8 languages and fr detection.
- **Red team 5 Dec (fresh eyes) found what our own gates missed:**
  - P0: Menu > Reset progress left `#hud.panel-on` set (the reset restarts the game while the Menu is open and
    `destroy()` did not clear it), so the whole HUD and tutorial sat at opacity 0. Fix: close the open sheet before the
    restart and clear `panel-on` in `destroy()`. Guard: `tests/share-reset.js` now checks the HUD is visible after a
    reset (verified to FAIL with the fix removed).
  - P1: buses were 0.8/0.42/0.9 with no limiter, against the "volume 100%" rule. Fix: buses at 1.0 into a glue
    compressor and a -1 dB brick-wall limiter (Dish pattern). Guard: same test reads the three gains after the reset.
  - The panel guard (0.3 s) armed on every sheet opening, also one the player tapped open; in `reuse` mode the shim's
    late click opens the sheet 450 ms after the press, so the next tap (a tab) fell inside the guard and was eaten
    (touch audit "Gear hats" FAIL). The rule says the guard is only for sheets that open by themselves: `openModal`
    takes an `auto` flag (share ask, vault on arrival). Guard: the 4-mode touch audit.
  - P2: the off-screen goal arrow moved below the trick pill, onto the hero's helmet; it now goes above the pill first.
    The z-fight scan now also runs with zones 2 and 3 unlocked (its header promised it; the loop did not).
  - Rule for every game: a reset/restart path must leave no modal class on the HUD, and its test checks visibility,
    not only state.
