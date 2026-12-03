<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# HoloPop Card Shop (studio build)

Built from scratch from the owner's Master GDD v1.0 so it can be compared with the wish-made draft of the same
name (game `01M8WFSP7GJ6ZG2J14D2SN6YZC`, left untouched). Astrocade game: "HoloPop Card Shop Studio" (private).

- **Hypothesis**: a 2.5D Three.js card shop (rip, sell, polish, collect, duel) with AAA card holo layers holds
  sessions past 5 minutes and gives D1-D7 reasons to return (Prism Box, VIP week, chests).
- **Run**: `python3 -m http.server` in this folder, open `index.html?local` (dev mock of `lib`).
- **Tests**: `node tests/logic.test.mjs`; touch audit `MODE=plain|stuck|held|reuse node tools/touch-audit/audit.js
  prototypes/holopop-card-shop tools/touch-audit/holopop-card-shop.js <out>`.
- **Upload**: `tools/astrocade-upload-set.sh` plus `game_config.json` and `asset_map.json`.
- **Status**: in progress (draft only, no publish, thumbnail is the owner's).
- **Plan**: `plan.md`.
