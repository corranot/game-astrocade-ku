# Meta-prompt: RUN! Pet Thief 3D — studio-grade upgrade

**Role:** a senior team from a top mobile studio (game director, UX researcher, economy designer, performance engineer,
art director, QA lead).
**Goal:** make the game clearly better for real players on real phones without breaking anything that already works.
**Rules for every stage:** one stage at a time · pure logic in `src/*.js` with tests in `tests/` · touch-first ·
8 languages (EN fallback) · no new on-screen clutter · screenshot QA on 720×1280 · zero console errors.

| # | Stage | Explicit instruction | Status |
|---|-------|----------------------|--------|
| 1 | Measure | Persist per-player stats in the save (`S.st`): sessions, finished runs, perfect escapes, and steals / catches / falls per temple. Use them in-game, not only for logging. | ✅ `src/progress.js` |
| 2 | Playtest | Watch 5 first-time players with no help. Note every pause, mis-tap and quit. Fix the top 3. | 🧑 Creator task (checklist below) |
| 3 | Load time | Show something alive fast and stream the rest. | ✅ Already in place: staged loader with a progress ring. Next: lazy-load fonts per language |
| 4 | Low-end phones | Adaptive quality, a cool-phone frame skip and a frozen 3D world behind panels. | ✅ Already in place (quality levels) |
| 5 | Return tomorrow | A visible mid-term goal: the result card shows the collection count (X/30) next to the run's pets. | ✅ |
| 6 | Skill depth | Perfect escape (never caught, knocked loose or hurt) pays +25% coins and is counted in the stats. | ✅ |
| 7 | Fairness | Adaptive assist: after 2 / 3+ losses in a row the Golem runs 6% / 12% slower, until the next successful steal. Still never faster than the hero. | ✅ |
| 8 | Economy sinks | **Head Start** is preserved. Star / Aurora trails (1,200 / 4,500), Everglow Planter (5,000) and three one-time base decor: Pet Fountain (3,500), Glow Lanterns (5,500), Trophy Shelf (8,000). The trophy shelf shows up to 3 found pets. | ✅ |
| 9 | Golem identity | Emote bubble above his head: rage (hero reached the base), dizzy (knocked out), "?" (fooled by a decoy), "HA HA!" (caught the hero). Pop-in animation; drawn under the HUD. | ✅ `src/golemMood.js` |
| 10 | Accessibility | "Less shake" toggle in Settings: camera shake ×0.25, no pulsing danger vignette. | ✅ |
| 11 | Code health | Pure modules + unit tests: economy, tuning, progress. QA hooks (`__CORE.qa`) for screenshots. | ✅ |
| 12 | Visual QA | Screenshot title, HUD, shop, result card, editor and en/id/ar layouts at phone portrait size. Fix overlap or overflow. | ✅ Browser screenshots; harness errors empty |
| 13 | Share + daily discovery | A separate thumb-sized Share action on the result card passes a self-contained poster canvas (hero, held pet, angry Golem, rarity, collection) to `lib.share`. Glow after a perfect escape or a newly found pet. Persist today's gold temple; star marker in temple selection; existing x3 daily gold award remains unchanged. | ✅ Local harness smoke test |
| 14 | Cinematic feedback | Reuse the 420-particle instanced pool; pooled instanced ground cracks; bridge impact dust/rocks, sprint dust, close-call leaf/pebble burst, deposit shockwave, relic light column, high-quality mist/fireflies, instanced runes. Quality tiers drop extra particles. | ✅ Implemented; real-device FPS still needs profiling |
| 15 | Instant start | Preserve tap-to-start and first-heist safety; no blocking tutorial screen. | ✅ Existing flow retained; actual first-steal under 30 s still requires a real touch playtest |

## Playtest checklist (stage 2)
1. Hand the phone over and say nothing. Record the screen.
2. How long until the first steal? Target: 30 s or less.
3. Do they find the shop on their own after the first deposit?
4. Do they press RUN AGAIN after the result card? If not, what were they looking at?
5. Ask one question at the end: "What would make you open this tomorrow?"
