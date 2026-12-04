# Dish Stack Frenzy: blurry and stuttering on a weak phone (4 Dec 2026)

- **What broke:** on her phone the game looked blurry and small and stuttered now and then.
- **Root cause:** adaptive quality booted at the floor tier (DPR 0.75 + FXAA) and climbed only on sustained >= 57 FPS,
  so a weak phone never left the blurry tier; every tier switch (setPixelRatio, material swaps, texture re-uploads)
  was itself a hitch mid-play.
- **Fix:** fixed DPR min(devicePixelRatio, 2) from the first frame, tier fixed at boot, the runtime monitor only toggles
  particle lite mode; UI scale x1.15 with text refit after fonts load.
- **Rule:** never start below native sharpness and never swap resolution or materials mid-play; cut cost by draw calls,
  not pixels. Red-team line: "a weak phone shows the game sharp from the first frame".
- **Also this round:** Menu "Reset progress" (tap twice) wipes the host save and reloads to the FTUE (verified: ftue 1,
  coins 0, muted false after reload); default volume 100% (owner rule in CLAUDE.md).
- **Reset follow-up:** the first reset called `location.reload()` and she got an error on her phone right after the
  second tap; the host frame does not allow a reload. Rule: never reload or navigate the page from game code; a reset
  rebuilds state, scene and FTUE in place. Red-team line added.
- **Fever tint:** she disliked the whole screen turning yellow in Fever (edge glow overlay + warm light lerp). Rule: a
  mode state is shown on its HUD control (glowing pill, countdown) and in effects at the action, never as a
  full-screen colour wash. Owner-complaints line added.
