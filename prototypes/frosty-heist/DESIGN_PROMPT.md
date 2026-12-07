# Frosty Heist — Studio-Grade Improvement Meta-Prompt

> Use this as the project brief for the next polish passes. Preserve the existing game identity, thumbnail, English-only player-facing copy, and core collection/heist loop. Make changes incrementally, validate each pass, and do not add content merely to increase feature count.

## Product promise
A fast, readable, cozy-chaotic 3D winter arcade heist: steal glowing eggs from rival nests, read guard vision, use dash/snowballs to escape or counter-steal, bank eggs at home, buy a meaningful upgrade, and chase a score/event egg.

## Audience
Mobile-first casual arcade and collection players who enjoy bright winter worlds, light stealth, score chasing, short competitive sessions against bots, and quick rematches. Do not market the game as online multiplayer: rivals are AI bots.

## Non-negotiable constraints
- All in-game, loading-screen, and storefront text is English.
- Do not alter, crop, filter, replace, or regenerate the current thumbnail unless explicitly requested.
- Retain egg stealing/banking, guards/cones, rival bots, dash, snowballs, shield, upgrades, Incubator/pet hatch, Aurora event, leaderboard, and saved best score.
- Keep mobile touch controls primary, large, reachable, and responsive; preserve keyboard support.
- Do not claim a locked 60 rendered FPS without measurement on real target devices. Keep a fixed-step simulation and avoid performance spirals.
- Prefer clear visual signaling over paragraphs; put optional instructions behind Help.

## Pass 1 — First-session clarity
- Within the first few seconds, make the first action obvious: steal an egg, evade danger, return home.
- Keep the opening camera pan skippable, make the first objective cue short, and let the ground guide point to a viable target immediately after the intro.
- On pickup, change the cue to “BRING IT HOME”; on banking, acknowledge score/coins; on reaching the shop, show concise upgrade effects.
- Ensure Help covers movement and action controls for touch and keyboard.

## Pass 2 — Fairness and readable competition
- Make guard warning, chase, escape, and freeze states distinguishable by shape, motion, sound, and color—not color alone.
- Give players reaction time before pursuit and clear feedback when a hit is blocked, an egg is knocked loose, or a rival recovers it.
- Keep bot difficulty configurable; tune only after observing first-delivery success and perceived fairness in blind playtests.
- Make each upgrade’s cost and effect understandable before purchase; keep trade-offs meaningful and avoid a single dominant purchase.

## Pass 3 — Pacing and replay value
- Structure a short round around a clear opening, a middle contest, and an exciting finish.
- Use the 90-second Blizzard Aurora cadence as a visible, predictable event; make the Mythic egg valuable but contestable rather than an automatic win.
- Preserve score combos, the global leaderboard, and best-score persistence as reasons to replay; avoid adding progression clutter before testing retention.

## Pass 4 — Accessibility and polish
- Offer a reduced-motion option for camera shake and a haptics toggle.
- Keep HUD and vision cues legible on small displays; provide keyboard and touch mappings in Help.
- Use audio/haptics as optional reinforcement, never as the only warning.

## Pass 5 — Performance and verification
- Profile frame-time on representative mid-range phones and desktop browsers; check heat, memory growth, and long sessions.
- Preserve instancing, geometry/material sharing, object pools, fixed-step physics, distance throttling, and UI update throttling.
- Run unit tests after mechanics changes; compose and test both Play and Edit modes after interface/rendering changes.
- Test with at least five people unfamiliar with the game. Record whether they know the goal in five seconds, complete a first delivery, understand guard warnings, reach an upgrade, notice an Aurora event, and choose to replay. Fix the biggest measured friction before adding new features.

## Storefront positioning
Keep the title “Frosty Heist.” Use accurate, naturally descriptive English copy mentioning 3D arcade, winter, egg collecting, guard cones, snowballs, and rival bots. Use only supported platform tags/categories; do not stuff keywords or imply online play. Keep the current thumbnail unchanged.