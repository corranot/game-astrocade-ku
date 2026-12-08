# Floor is Lava: Pajama Party Jump!

Plan: `design/plans/floor-is-lava-plan.md` (approved by the owner 2026-12-08).

Rework 2026-12-08 (owner: "amati tiru modifikasi" the trending Floor is Lava game, genre reference only): party survival
rounds in a giant room instead of a solo path.

- `index.html`: HUD (round timer, alive count, coins, health, goal line), JUMP, room vote, panels, FTUE, result card.
- `game.js`: round clock (warn -> rise -> hold per lava stage), 10 hopping bots with name tags, physics on giant boxes,
  camera swipe (right half), guide arrow + beacon to the next hop, FTUE, stuck hint, wardrobe, missions, gift, share.
- `world.js`: giant furniture kit, toon lava shader, blocky pajama kids, sunny room shell, arrow, beacon.
- `config.js`: tuning, Bedroom layout (Toy Room = mirrored), lava stages, `route()` hop planner (shared by bots and guide).
- `strings.js`: 8 languages.

Run: `python3 -m http.server` at the repo root, open `/prototypes/floor-is-lava/?local` (`&lang=ar` etc.).

Gates (2026-12-08): ui-lint 0 FAIL 0 WARN; joystick, panel, ftue, findings, guidance, ghost PASS; perf: play p50 7.1 ms at 10x but
cold-load TTI 5.4 s on a noisy host (reference slow) -> decided by the owner's phone play.
Not yet: BGM (needs `generate_music` on an Astrocade draft), Forma .glb furniture, red team before publish.
