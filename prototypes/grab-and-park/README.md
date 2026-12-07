# Grab and Park

A low-poly 3D car-collector/idle tycoon: grab cars, park them in your garage, earn coins, raid rivals, upgrade and rebirth.

## Code structure
- `index.html` — prebuilt core (Rust/miniquad WASM, inline base64) plus its JS bridge: input, save slot, leaderboard and synthesized audio. The Rust source is not present. The bridge forwards sound/game-event ids to `window.__sacFx(id)` and state to `window.__sacFrame(M)`, persists optional `m` extension data with existing save `s`, and exposes a tiny opt-in helper that reuses already-rendered SFX buffers under the game's mute setting. The WASM byte payload and loader are unchanged.
- `game.js` — entry module; preserves the core `window.run` and installs outer layers.
- `share_card.js` — short, thumb-friendly share CTA after park/coin milestones; on tap only, snapshots the WebGL frame locally with `captureStream`, adds count/coin text, and calls `lib.share`.
- `fx_logic.js`, `polish.js` — pure feedback rules and shell effects: haptics, shake/flash/confetti, grab spark/pop, park coin fountain/glow, raid/chase edge lines, rebirth burst, and milestone banners. Reuses a bounded particle pool, one canvas, the game's existing SFX buffers/master mute, and reduced-motion preference.
- `missions_logic.js`, `missions.js` — pure daily mission/streak/achievement state and its touch UI. Supports EN/ID/ES/VI/BN/HI/AR (Arabic RTL), safe migration, lifetime-coin thresholds, collector milestones (10/25/50/100 park events), chest-open/fanfare and streak-flame polish. Adds only optional fields to the existing extra `m` save; core save/leaderboard stay untouched. Park count starts at zero for this new tracker and counts existing event id 2 after the update; legacy garage inventory is never rewritten. Daily tasks still award progress/streak/badges, not core-game coins.
- `onboarding.js` — one-time dismissible first-play guidance (move → grab → park → earn), localized to the core's seven languages; dismissal is stored in the mission extension state (not browser `localStorage`, which is blocked by the sandbox).
- `GAME_IMPROVEMENT_PROMPT.md` — explicit staged design/QA meta-prompt and acceptance criteria.
- `tests/*.test.mjs` — pure logic tests: `for t in tests/*.test.mjs; do node "$t"; done`.

## Known boundary
Core driving/parking/economy/vehicle/police/rebirth changes require the original Rust source or a documented core API. Event ids 2/3/4/7/9 are interpreted from the existing synthesized SFX roles; the WASM source is unavailable to verify those labels against successful in-game actions. The local share stub validates the captured image and payload, but the native share sheet was not available in the harness. Park milestones count id-2 park events from feature rollout (legacy garage data is not backfilled). The game's existing thumbnail was not modified.
