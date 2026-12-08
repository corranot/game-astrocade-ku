# Floor is Lava: Pajama Party Jump!

Plan: `design/plans/floor-is-lava-plan.md` (approved by the owner 2026-12-08).

- `index.html`: HUD (level, stars, coins, goal line, lava bar), JUMP, panels (Pajamas, Missions, Settings, Daily Gift), FTUE, win card.
- `game.js`: loop, input (floating stick + JUMP + keys), physics, FTUE, stuck hint, wardrobe, missions, gift, share, Lava Rush, adaptive DPR.
- `world.js`: rounded furniture kit, toon lava shader, pajama hero, room shell.
- `fx.js`: pooled particle bursts, procedural SFX with limiter.
- `config.js`: tuning values, seeded level generator (30 levels, 5 rooms).
- `strings.js`: 8 languages.

Run: `python3 -m http.server` at the repo root, open `/prototypes/floor-is-lava/?local` (`&lang=ar` etc.).

Gates (2026-12-08): ui-lint 0 FAIL 0 WARN; joystick, panel, ftue, findings, guidance, ghost PASS; perf: play p50 7.1 ms at 10x but
cold-load TTI 5.4 s on a noisy host (reference slow) -> decided by the owner's phone play.
Not yet: BGM (needs `generate_music` on an Astrocade draft), Forma .glb furniture, red team before publish.
