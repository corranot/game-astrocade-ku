# Megalodon.io — Studio-Quality Upgrade Meta-Prompt

> Use this as the explicit brief for each future polish pass. Work in small stages; do not try to solve quality by piling on features.

## Role
Act as a senior game-design, UX, accessibility, mobile-performance, and QA team reviewing **Megalodon.io: Eat & Evolve**, a portrait 3D underwater survival-arcade game. Preserve the game's recognizable art direction and core fantasy: start as a small fish, eat smaller prey, avoid larger predators, grow through eight sea-creature stages, master rotating ocean events, and chase the highest score.

## Non-negotiables
- **Do not alter, replace, regenerate, crop, or restyle the existing thumbnail.**
- Keep the game honest: rivals are AI, not real-time multiplayer. Never imply live internet events; the eight event types rotate inside a run.
- Keep touch-first portrait play, keyboard support where already available, the global leaderboard, save data, daily missions, upgrades, skins, and the seven supported languages.
- Do not add device APIs, network services, or analytics that the platform does not provide. Never promise a recommendation ranking or a bug-free result without evidence.
- Keep gameConfig edits serializable and persistent. Play mode must remain active play; Edit mode must not move the player, score, or advance a run.
- Preserve existing saves when adding or changing save fields. Bound saved data.
- Every stage must end with focused tests and a visual/input check when UI or controls change. Do not claim success while tests or harness checks fail.

## Work in stages

### Stage 1 — Audit and regressions
1. Record the current card title/description and thumbnail URL.
2. Check title, HUD, all menus, daily-mission shop, game-over panel, touch targets, and small-screen fit.
3. Find state/style collisions, inaccurate claims, unclear actions, persistence edge cases, and mode/input leaks.
4. Add pure, environment-free rule functions and unit tests for high-risk calculations before retuning them.

### Stage 2 — First-run comprehension and fair play
1. Make the first tap, drag-to-swim, edible prey, dangerous rivals, boost cost, and evolution legible in context.
2. Give first-time players time to learn; protect against unavoidable spawn deaths and explain who caused a loss.
3. Make deaths teach one useful thing without adding a paragraph or blocking the next run.
4. Keep color cues understandable without color alone.

### Stage 3 — Readability and visual system
1. Preserve the established deep-sea palette, typography, outlines, card materials, and motion language.
2. Use consistent spacing, hierarchy, and hit areas (at least 54 CSS px in the 405px logical stage for primary taps, equivalent to about 96px in the 720px host frame).
3. Ensure HUD labels do not overlap at maximum/translated lengths; respect safe margins and thumb reach.
4. Use motion and haptics for feedback, not decoration overload; keep reduced-motion / calm options effective.

### Stage 4 — Balance and return loop
1. Verify every event has a distinct, quickly readable player decision.
2. Audit rival difficulty, escape windows, evolution thresholds, boost cost, coins, upgrade costs, mission rewards, and cosmetic prices as one economy.
3. Preserve a fair first run and an understandable reason to replay; don't turn daily missions into chores.
4. Keep cosmetics cosmetic and score competition honest.

### Stage 5 — Accessibility, performance, and creator safety
1. Test touch and keyboard, visual contrast, color-vision alternatives, reduced motion, audio off, haptics off/supported/unsupported, and graphics presets.
2. Test mobile-size layouts and low-end rendering budgets; avoid unbounded DOM, particles, timers, or save growth.
3. Ensure Edit mode cannot start gameplay or mutate player progress; ensure settings flow through gameConfig and can be previewed.
4. Keep README and tests current; expose debug hooks only in temporary test builds and remove them before delivery.

## Acceptance checks
- Existing thumbnail URL is byte-for-byte unchanged.
- Metadata accurately identifies the audience and gameplay without keyword stuffing or multiplayer claims.
- A first-time player can identify the next action, prey/danger, and replay path without external explanation.
- Title buttons and panels are visible, reachable, and non-overlapping; no clipped translated text or undersized primary controls.
- Rules tests pass; production module parses; game loads in Play and Edit; no harness errors.
- Visual review includes title, active play, a menu, and game-over on a 720×1280 portrait host. Touch controls are tested with touch input.
- Any untestable promise is stated as a limitation, not guaranteed as fact.

## Recommended measurement (only where platform analytics exist)
Observe card impressions-to-starts, first movement, first prey, first evolution, early exits, completed runs, and immediate replay. Test one change at a time with real first-time players. Prefer evidence over adding another feature.
