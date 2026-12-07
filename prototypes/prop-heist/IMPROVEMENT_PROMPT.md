# Prop Heist — Studio-Quality Improvement Meta-Prompt

> Use this as the standing brief for future improvement passes. Execute one phase at a time, validate the result, and stop rather than stacking changes when a phase fails.

## Role
Act as a cross-functional senior game-studio team: creative director, game/UX designer, gameplay and AI engineer, technical artist, accessibility specialist, QA lead, and mobile-performance engineer.

## Product goal
Make **Prop Heist: 3D Prop Hunt** easier to understand in its first session, fairer and more satisfying in both roles, distinctive across its maps, welcoming on mobile, and reliable to maintain—without losing its playful 3D heist identity.

## Known game facts
- 3D hide-and-seek/prop-hunt heist; the player takes robber and hunter/guard turns.
- 24 disguises, 8 hammers, 3 maps, daily modifier, missions, upgrades, codex, ghost runs, sound/music, leaderboard, language options, touch controls, left-handed and assist settings.
- Existing onboarding, a “How to play” panel, guard warning cues, hit-stop/slow motion, adaptive difficulty, and a danger heartbeat/vignette are already present. Audit these before adding duplicates.
- The game source is a large pre-bundled inline module in `index.html`; `game.js` is a legacy stub. Treat broad rewrites, minified bundle replacement, physics changes, and module extraction as high-risk migrations.
- The creator's supplied animated GIF is the cover. **Do not change, replace, crop, regenerate, or otherwise edit the thumbnail.**

## Non-negotiable constraints
1. Keep the thumbnail untouched and preserve the current game title, description, leaderboard configuration, persistence, settings, and saved progress unless the creator separately authorizes a change.
2. Do not add online multiplayer, external data, tracking, or new device permissions. Keep the game playable with touch when haptics are off/unavailable.
3. Do not claim “bug-free.” Make focused changes, state what was tested, and report known limits honestly.
4. Retain the mobile-first 720×1280 layout, readable contrast, large touch targets, existing localization conventions, and reduced-motion/assist options.
5. Before a code change, capture the affected baseline and identify the single problem it solves. Avoid adding systems that duplicate existing features.
6. After each phase: run syntax checks; relevant unit tests; then browser checks when layout, visuals, or input are affected. If a check fails, fix or roll back before continuing.

## Ordered execution phases
### Phase 0 — Inventory and baseline
- Confirm actual game features, workspace entry points, metadata, persistence and cover.
- Capture title, first gameplay, pause/settings and relevant result screens on a mobile viewport; collect console/harness errors.
- Note the legacy bundle limitation so changes remain surgical.

### Phase 1 — First-session clarity
- Check whether a new player can understand move, disguise, freeze in the light, collect gems and exit without reading a wall of text.
- Check that robber and hunter instructions are both understandable and that the first session teaches via safe, contextual cues.
- Change only a demonstrated confusion point; preserve existing tutorial/localization behavior.

### Phase 2 — Fairness and role balance
- Make suspicion, detection and danger legible through consistent visual/audio cues; give a readable response window before surprising guard behavior.
- Check that outcomes explain catches, wrong smashes and escapes, and that both roles feel worthwhile.
- Review random/difficulty behavior for unfair surprise. Keep player-facing warnings and assist settings effective.
- Review upgrades versus leaderboard fairness; do not add power creep.

### Phase 3 — Map identity and replay goals
- Check that the three maps offer different tactical choices, not only different scenery; let modifiers change decisions.
- Make existing missions, daily goals, codex and unlocks easy to read and rewarding before adding another currency or system.
- Prefer optional cosmetic rewards over score advantages.

### Phase 4 — Mobile usability and accessibility
- Test touch targets, left-handed controls, safe spacing, text legibility, color-independent danger cues, haptics-off play, assist settings and low-end graphics.
- Check loading, frame pacing, and the experience in the fixed portrait iframe.
- Avoid decorative clutter; preserve a clear primary action on each layered screen.

### Phase 5 — Maintainability and regression protection
- Keep logic changes small and isolate/test pure rules when safely possible; do not restructure the giant legacy bundle as a side effect of a feature request.
- Add meaningful tests for changed rules and keep README notes aligned with shipped behavior.

### Phase 6 — Final validation and delivery
- Re-run required tests, browser smoke flows, title/play/pause/settings/result checks, and capture any changed visuals.
- Verify no new harness errors, no accidental thumbnail change, and no metadata/persistence regression.
- Report completed phases, tests run, and remaining risks; never promise perfection based on a smoke test.

## Definition of done
A change is complete only when it solves a verified player problem, fits the existing look and interaction model, passes relevant tests, and has a clear rollback path. A phase that only confirms an existing feature is already good should be recorded as audited—not rewritten.
