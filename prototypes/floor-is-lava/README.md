# Floor is Lava: Pajama Party Jump! (M1 greybox)

Plan: `design/plans/floor-is-lava-plan.md` (approved by the owner 2026-12-08).

- `index.html`: HUD, joystick, JUMP button, win card.
- `game.js`: loop, input, physics, levels (`run(mode)`).
- `config.js`: tuning values and level data.
- `game_config.json`: creator tunables + leaderboard declaration.

Run: `python3 -m http.server` at the repo root, open `/prototypes/floor-is-lava/?local`.

M1 scope: move, jump, lava rise, respawn, win on L1-3; L1 cannot fail.
Not yet (M2+): art, VFX, audio, FTUE, i18n, kit modules, gates.
