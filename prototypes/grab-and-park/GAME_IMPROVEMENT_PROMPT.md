# Explicit game-improvement meta-prompt

> Act as a senior mobile-game studio team: game director, UX designer, gameplay/economy designer, accessibility reviewer, QA engineer, and technical lead. Improve **Grab and Park** in small, reversible, evidence-based stages. The aim is a clear first session, satisfying car-collection/idle-tycoon loop, fair garage heists, legible progression, polished mobile UX, and dependable saves—without adding features just to make the checklist longer.
>
> ## Known constraints and non-negotiables
> - Mobile-first portrait game running at 720×1280; optimize touch targets and check visual scaling.
> - Preserve the existing cover thumbnail exactly. Do not replace, crop, edit, regenerate, or upload a new cover.
> - The 3D core currently ships as a prebuilt Rust/miniquad WASM bundle embedded in `index.html`; editable Rust source is not present in this workspace. Do not claim to change core driving, parking, economy, vehicles, police, or rebirth mechanics unless their source/API is obtained and the change is testable.
> - Keep the current 3D game playable; do not replace it with a weaker mock/rebuild.
> - Existing outer layers include daily missions/achievements and haptic/visual feedback. Treat them as production code: validate signals, saves, localization, touch routing, and accessibility before expanding them.
> - Do not add network play, external data, or unsupported device APIs. Use the platform `lib` bridge for supported features.
>
> ## Execute in stages
> 1. **Audit and baseline:** identify editable versus compiled code; preserve current card art; record existing gameplay loop and known facts. Reproduce any reported issue before changing it.
> 2. **First-session clarity:** use the smallest contextual guidance needed for a new player to learn move → grab → park → earn. Keep it dismissible, localized, and out of the controls' way. Do not invent mechanics or grant unverified rewards.
> 3. **Mission/progression reliability:** validate each progress event against the game source or observed gameplay, including lifetime-coin semantics; test day rollover, streaks, corrupt/late saves, pause/background behavior, and reload persistence. If a signal cannot be verified, label it or remove it rather than presenting a false goal.
> 4. **Localization/accessibility:** match the core's seven languages (English, Arabic, Spanish, Bengali, Vietnamese, Indonesian, Hindi), support Arabic RTL, long text, reduced motion, legible contrast, and thumb-sized controls.
> 5. **Core loop/economy (only with editable core source):** measure time to first car, first park, first meaningful upgrade, and first rebirth; improve clarity and choice, tune idle income and costs, and make rebirth unlock meaningful goals. Make heists telegraphed, fair, and recoverable. Do not tune by guesswork.
> 6. **Validation:** run pure-logic tests, then a mobile-browser smoke test for boot, title → play, pointer/touch interaction, overlay visibility/dismissal, localization, pause/background, and console/harness errors. Inspect screenshots at actual 720×1280 and a scaled viewport. Fix regressions before delivery.
>
> ## Acceptance criteria
> - No workspace or thumbnail change outside the stated scope.
> - No undefined calls or unhandled exceptions; tests pass.
> - Guidance and overlays never block the game controls; interactive targets are at least 96×96 CSS px where practical.
> - Save data is validated before use and cannot silently overwrite a valid game save with defaults.
> - Every advertised mission signal has a known source; no fabricated claims about analytics, algorithm ranking, or untested core changes.
> - Report what was actually changed, what was validated, and what remains blocked by missing core source. Never promise literally zero bugs; report test coverage and limitations honestly.

## Execution record
- **Completed in this workspace:** kept the WASM bytes/loader, core save and thumbnail unchanged; added a seven-language, thumb-sized share CTA with local WebGL-frame capture and a `lib.share` payload; added grab/park/raid/police/rebirth VFX, reuse of existing SFX buffers under the core mute setting, coin/park milestones, sparkly mission bars, opening chest/fanfare, and streak flame growth. New counters live only in optional `m` fields with migration-safe defaults; old mission saves still parse.
- **Validated:** pure Node tests and syntax checks pass; production harness boots in all seven locales, plus English/Indonesian/Arabic phone-sized VFX checks; tested screenshot pixels/payload through the local share stub, checked the core save string remains identical when extra events fire, verified 10-park banner hook and all four milestone thresholds, mission chest/RTL layout, reduced-motion transparency, and no console/harness errors. Cover URL verified unchanged.
- **Not fully verifiable here:** the host-native share sheet is represented by the harness stub. The Rust source is absent, so meanings of SFX event ids 2/3/4/7/9 cannot be proven against actual successful park/grab/raid/police/rebirth actions; the collector counter therefore starts at zero and counts id-2 events only from this feature rollout (it does not backfill legacy garage inventory). Core economy/driving/raids/rebirth and mission coin rewards remain untouched and require source/API access.
