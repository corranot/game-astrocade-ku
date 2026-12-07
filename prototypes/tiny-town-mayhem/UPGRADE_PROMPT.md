# Tiny Town Mayhem — Explicit Expert Upgrade Prompt

## Mission
Upgrade Tiny Town Mayhem as a polished, mobile-first 3D toy-town sandbox for players who enjoy playful chaos, physics-style chain reactions, bite-size challenges, and collectible rewards. Improve the *clarity, delight, accessibility, reliability, and performance* of the experience without erasing its existing personality or adding feature bloat.

## Immutable guardrails
- **Never change, replace, crop, convert, regenerate, or remove the current thumbnail.** Keep its URL and original animated GIF intact.
- Preserve existing save data and schema compatibility; do not reset player progress.
- Preserve the existing core systems: hydrant/box/trampoline chains, cars, gentle police chase, goals, sticker album, cosmetics, rooms, races, hide-and-seek, localization, leaderboard, and touch controls.
- Keep the game self-contained and compatible with Astrocade's fixed 720×1280 iframe, `lib`, `gameConfig`, `window.mode`, and `window.run` contract.
- No network play, internet-dependent features, new tracking, or hardware features beyond the supported lib API. Do not make claims that can't be verified.
- Keep the game mobile-first, thumb-friendly, readable, and usable without sound or vibration. Respect the existing Calm/reduced-motion setting; keep vibration separately switchable.
- Use the existing 7 languages (English, Arabic, Spanish, Bengali, Vietnamese, Indonesian, Hindi); preserve RTL handling and avoid overflow in translated UI.
- Keep the warm toy-box art direction and existing cover. Avoid visual clutter, gratuitous new UI, and unnecessary feature additions.

## Expert execution sequence

### Stage 0 — Establish a baseline
1. Inventory the existing first-session path and the most important loop: explore → interact → trigger a chain → earn feedback/reward → choose the next activity.
2. Record current behavior in play mode and edit mode, existing save/settings, current thumbnail, metadata, controls, and supported language handling.
3. Run existing tests and browser smoke checks before changes. Never infer a bug merely from old or unusual code.

### Stage 1 — Make the experience legible and accessible
1. Keep the first action obvious; test whether a new player can move, interact, and understand a chain without a spoken tutorial.
2. Improve touch/keyboard visual affordances and focus feedback without moving or shrinking working controls.
3. Ensure Calm mode and the device reduced-motion preference suppress decorative UI motion, while preserving gameplay and feedback. Add an independent persistent vibration toggle with all seven translations.
4. Verify UI language selection, Arabic RTL, panel layout, and button readability at the actual 720×1280 game size.

### Stage 2 — Protect and deepen the core loop
1. Preserve the authored chain design and scoring. Make its chain rules separately testable, with boundary tests for duplicate reactions, hop/event/lifetime limits, and per-action scoring cooldown.
2. Keep existing goals, stickers, and minigames as the progression structure. Do not add daily streak pressure or another progression currency.
3. Keep haptic and slow-motion feedback optional/comfortable and avoid repeated or frame-by-frame effects.

### Stage 3 — Improve engineering safety incrementally
1. Do not rewrite the giant inline game in one pass. Extract only small pure logic modules when the integration is safe and behavior-preserving.
2. Add small `node:assert` tests for important pure rules and retain a current README with the actual code layout and test commands.
3. Validate Play and Edit boot, desktop keyboard/mouse where applicable, mobile touch, pause/resume, localized UI, state persistence, and absence of harness/console errors.
4. Inspect screenshots after visual changes. Fix discovered regressions; do not claim the game is bug-free beyond the checks actually performed.

### Stage 4 — Measure before tuning
- If platform analytics are available, review card click-through, first interaction, first completed chain, challenge completion, and return play. If not, use short unprompted playtests and observe where players hesitate.
- Change one variable at a time. Do not tune for an unknown algorithm or invent performance claims.

## Definition of done
- Current thumbnail URL is unchanged.
- Metadata remains accurate and the existing cover remains untouched.
- All requested improvements are implemented only where safe and testable; limitations are reported plainly.
- Unit tests pass, Play and Edit smoke checks have no harness errors, touch interaction works, and all seven locales have been checked for boot/obvious overflow.
- README explains the actual architecture and tests. No scratch files or test artifacts are left in the workspace.
