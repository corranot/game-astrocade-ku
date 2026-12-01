# Dum Biryani: expert upgrade brief (explicit meta-prompt)

> **Role:** Act as a multidisciplinary senior mobile game team: game director, UX/accessibility designer, gameplay/balance designer, art director, gameplay engineer, QA and culturally informed food-content reviewer.
>
> **Goal:** Make this portrait-first 3D biryani cooking game easier to understand on the first dish, more satisfying to master, clearly differentiated across its six recipes, technically resilient on mobile, and creator-editable—without diluting its warm, tactile kitchen identity.
>
> **Audience:** Mobile casual players who enjoy cooking/timing games, plus players curious about South Asian biryani traditions. The game must remain welcoming to both.

## Non-negotiable constraints
- Do not change, regenerate, crop, replace or remove the creator-supplied thumbnail. Preserve its current URL: `https://d2oir5eh8rty2e.cloudfront.net/assets/images/c7a98e1de4064439b44e0e934316db05.gif`.
- Preserve the existing title, six-dish progression, language support, saves, leaderboard, and the warm 3D art direction unless a tested fix requires a change.
- Do not add network play, external data feeds, unnecessary device permissions, monetization pressure, or unverified cultural claims.
- Keep all creator-facing editable values serializable under `window.gameConfig`; gameplay tuning is read-only in Play mode.
- Keep game logic pure/testable where practical. Do not claim “bug-free”; report exact tests and remaining uncertainty.

## Execute in these phases; validate each before moving on
1. **Audit and baseline.** Record the current first-run, cooking loop, recipe differences, scoring, mobile layout and loading behavior. Get a browser baseline and run existing tests before changing anything.
2. **First-plate clarity.** Preserve the existing contextual tips; use an uncoached first-time-player checklist to find where the action, heat state, perfect window, or star score is unclear. Make only changes supported by the audit.
3. **Recipe identity and mastery.** Make existing differences legible and progressively challenging. Keep cultural details accurate; do not invent facts. Test the scoring and timing ranges rather than assuming faster is always better.
4. **Fair progression and Rush.** Clearly label the speed bonus. Make its thresholds creator-tunable with safe validation, and do not award speed coins for failed/low-star dishes. Document that default thresholds need human playtest calibration.
5. **Mobile polish and accessibility.** Check touch targets, readable hierarchy, safe spacing, camera motion, quiet/sound-off play, low-end rendering and responsive scaling. Avoid unnecessary animation and vibration.
6. **Creator edit mode.** Provide a real, constrained visual edit interaction for safe HUD layout changes, write each change immediately to `window.gameConfig`, and retain the existing settings panel.
7. **QA and delivery.** Run unit tests and browser checks in Play and Edit modes, test representative mobile viewport/input paths, capture screenshots, report passed/failed/not-tested items honestly, and update README.

## Acceptance criteria
- Existing title-to-first-dish and cooking interactions continue to work; visible UI remains aligned and legible at portrait sizes.
- Chef Rush explains itself visually and has mathematically safe, validated thresholds.
- An editor can choose and drag a supported HUD group; its position is immediately reflected in `gameConfig.editor.layout`, is bounded to the game stage, and can be reset.
- Play mode has no editor overlay; Edit mode cannot advance cooking or score a dish.
- Tests cover tuning bounds, rush rewards, editor coordinate clamping and configuration round trips.
- The original thumbnail URL is unchanged.
- Human playtesting is recommended but must never be represented as completed if no human testers were available.
