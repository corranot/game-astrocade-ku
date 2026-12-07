# Prop Heist: 3D Prop Hunt

3D prop-hunt heist (Three.js + Rapier). As the robber you disguise as a prop, freeze in the guard's light
and steal gems; as the guard you smash the fakes. 3 maps, daily modifier, missions, upgrades, leaderboard.

This game predates the workspace layout: its code lives inline (bundled) in index.html.

## Feel layer (index.html, search `feel layer`)
- `phxPlay` — every physical moment (hits, gem pickup, morph, alerts, smash, round end) plays through
  `lib.haptics`, honouring the in-game Vibration setting.
- `phxBeat` — called each frame from the main update: while the robber is lit, a heartbeat haptic and a
  red edge vignette (`#dangerVig`, under `#ui`) grow with the guard's suspicion (`yt.susp / yt.thr`).

## Studio improvement brief
- `IMPROVEMENT_PROMPT.md` is the explicit phased brief, with the no-thumbnail-change constraint and completion gates.
- Phase 0 mobile audit: title, intro, robber HUD, pause, settings, help and edit-mode boot were inspected at 720×1280. Existing onboarding, role instructions, assist, left-handed controls, graphics, and layered UI were already present, so they were not duplicated.
- Phase 2 fairness pass: the non-rookie double-take now gives a visible/audio warning before rotating back. `node --test tests/guard-double-take.test.mjs` and a browser smoke flow were run; final play-mode harness errors were empty. Results/long-term role balance, low-end devices, and in-person first-time-player tests remain future gates, not claimed as complete.

## Guard double-take (search `double-take`)
- `phxArm` / `phxDouble` — after a shrug or a lost chase, a Pro guard (40 %) or Hound (55 %) may look back
  toward the last suspicious spot after a delay, never in the first/tutorial round or with the rookie.
  A visible `!?` and the existing warning cue now precede the turn by about 0.65 s. It is cancelled when
  the guard turns curious or chases; it uses Math.random so the seeded map/patrol RNG is unchanged.
- Rule tests live in `tests/guard-double-take.test.mjs` (`node --test tests/guard-double-take.test.mjs`).

## Escape share and fast entry
- Title input starts the first robber round directly (no prologue text gate); the robber spawns disguised as the default Ming vase prop. Existing movement/morph controls and their localization remain in place.
- On a successful robber result, `.escape-share` is shown beside the existing continue action. One tap builds a 720×960 card from the current Three.js scene, adds the localized prop name and gem count plus a drawn gem bag, then passes the canvas to `lib.share`. The share promise never holds the result/continue flow; errors are swallowed so play can proceed.
- The Share label is localized in English, Arabic, Spanish, Bengali, Vietnamese, Indonesian, and Hindi; it updates when the language changes. No save fields, leaderboard, rewards, or thumbnail were changed.
- The optional Prop of the Day reward was intentionally not added because the brief also prohibits changing rewards. Existing pooled particles already handle morph, gem pickup, catches, and smash debris; an extra gold bonk star was added for a wrong smash. No always-on particle emitters or extra render pass were added.
