# Budget-device validation plan

## Automated emulation completed
- Astrocade composed page, portrait 720×1280, touch enabled, software WebGL.
- Chromium CPU throttled 4×, then play entered and held for 20 s.
- Adaptive quality ladder logged levels 2→5 without exceptions; harness errors empty.
- Standard composed-page run: boot ready/done, touch play, game rendered, no console/page/harness errors.
- This is an emulation only. Software WebGL and CPU throttling cannot stand in for a real phone's GPU, heat, battery or touch latency.

## Still required on physical phones (creator/testers)
Use one older Android (≤4 CPU cores, 3–4 GB RAM) and one recent mid-range phone. Test on battery, portrait, after 10 min of continuous play.

1. Cold launch: time from tap to playable; note first stutter and whether the quality ladder reduces detail.
2. Fly with joystick and boost, chase a wild dragon, hold TAME; test a RED flash and release.
3. Trigger one island event, one evolve, and open/close panels. Check touch targets, text and overlays.
4. After 10 min: check heat, frame pacing, touch response, audio and any reload/crash.
5. Report model, OS, available memory (if known), warm/cold state, time-to-first-tame and the exact point of any stall.

Pass criteria: no crash or blocked input, readable HUD, and no sustained multi-second stutter. If a device is slow, record the in-game quality-level log; tune only after comparing device data.
