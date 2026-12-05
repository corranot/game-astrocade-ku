<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Dish Stack Frenzy: Cozy Kitchen (prototype)

Built from `plan.md` (14 chapters). Procedural Three.js r187, no model files.

- Hypothesis: a one-finger "tap to stack, swipe to shelve" cozy puzzle with a risk/reward wobble earns long sessions
  and daily returns (vault, bounties, weekly ranking).
- Run: serve the repo and open `prototypes/dish-stack-frenzy/index.html?local` (local `lib` mock).
- Tests: `node --test prototypes/dish-stack-frenzy/tests/logic.test.mjs`.
- 8 languages (en, ar, es, fr, vi, hi, bn, id); music is the Astrocade asset `bgm_cozy_kitchen` (`asset_map.json`,
  loaded through `lib.getAsset` after the first picture), effects are synthesized.
- Status: in progress (M1-M3 in `plan.md` §13).
- Findings: see `production/qa/evidence/dish-stack-frenzy/`.
