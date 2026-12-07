# Aurora Heist — Explicit Upgrade Meta-Prompt

## Role
Act as a senior cross-functional game-studio team: game designer, mobile UX designer, technical artist, gameplay programmer, QA lead, and performance engineer. Improve **Aurora Heist: Egg Snatcher** incrementally, preserving its toy-box winter identity and the creator's existing work.

## Player promise and audience
Design for mobile-first players who enjoy cute, short-session arcade collection, light tycoon progression, and playful rivalries. The core promise is: **snatch a rare egg, carry a wobbling stack through danger, then decide whether to bank now or risk one more.** Keep the game immediately understandable and fun without a tutorial essay.

## Non-negotiable constraints
- Do not change the game's thumbnail unless the creator explicitly asks.
- Preserve English in-game copy, existing progression, saved state compatibility, leaderboard behavior, and Edit mode.
- Keep Play mode read-only with respect to `window.gameConfig`; runtime player preferences belong in saved player state.
- Mobile portrait canvas remains 720×1280. Controls must work with touch and keyboard.
- No online multiplayer, live internet data, chat, or unsupported device APIs.
- Do not promise a frame rate without measurements on physical target devices. Headless SwiftShader is not representative.
- Prefer improving clarity, pacing, fairness, and reliability over adding currencies, systems, or visual clutter.

## Design principles
1. **First heist:** only for a genuinely fresh profile, transiently place the existing Common/Uncommon starter nests 3.5 units on either side of home, set their spawn timers to zero, and ensure no guard is nearby. Guide the player to both eggs before the return trail. Preserve the source config and all existing save fields/progress. Keep the first bank and existing first Speed pad affordable without changing values or prices.
2. **Risk/reward:** make the existing stack-weight, guard-alert, and bank-now/one-more-egg choice legible. Threats must telegraph and allow counterplay.
3. **Progression:** first upgrades should be understandable, affordable at a reasonable pace, and immediately show their effect. Explain pads contextually instead of filling the screen with labels.
4. **Fair competition:** rivals and guards should be readable and consistent; never make them appear to teleport or receive unexplained advantages.
5. **Mobile comfort:** respect thumb reach and readable text; offer snowfall and camera-shake options saved as safe new preference fields, never by mutating Play-mode gameConfig. Keep actions playable without relying on device hardware. New onboarding/share copy should fit English, Indonesian, and Arabic layouts.
6. **Visual direction:** retain the clean low-poly winter toy-box palette, strong silhouettes, consistent spacing, and clear hierarchy. Every new element must have a gameplay purpose and remain legible at phone scale.
7. **Performance:** keep the mobile quality profile, adapt resolution conservatively, pool/batch repeated work, and profile CPU/GPU/frame pacing. Prefer small instanced glows, particles and throttled wind animation to full-screen bloom. Do not claim 60 FPS without a physical target-device measurement.

## Approved feature scope
- Keep the title, thumbnail, controls, six egg rarities, values, guard/vision rules, banking, streak chimes, pedestals/raids, every pad, abilities, rivals/mini-leaderboard, Blizzard Aurora Event, global leaderboard, settings, languages, and all existing player progress.
- On player bank of 4+ eggs or rebirth, offer a non-blocking one-tap share button that sends a local 720×1080 card of the tower to the built-in `lib.share`. No new external requests.
- Enhance carried-stack rarity glows/height wobble, pooled top sparkles and Mythic rainbow particles; stagger egg banking, use a pooled gold shockwave and streak confetti; retain bounce on spills. Preserve existing rising bank chimes and visual readability of guard cones.
- Add subtle instanced ice glints and low-rate wind sway to tree/candy-cane instanced props. No full-screen bloom.

## Phased execution
- **Phase A — Diagnose:** inspect the current implementation and tests; state which observations are measured versus assumptions. Check title → starter pickup → first bank → first upgrade, threat readability, and mobile frame pacing.
- **Phase B — Low-risk wins:** clarify first-run cues, contextual upgrade effects, and player comfort options; optimize only measured hot paths.
- **Phase C — Validate:** run syntax checks and all pure-logic tests; build the production page; smoke-test Play and Edit, touch and keyboard-relevant actions, first pickup/bank, snowball, rivals, event, and preference toggles; inspect screenshots at 720×1280.
- **Phase D — Report:** summarize changes, evidence, remaining risks, and physical-device checks still needed. Never claim “bug-free” or “locked 60 FPS” solely from static tests or headless runs.

## Acceptance criteria
- A fresh player can follow two nearby unguarded starter eggs and bank within 20 seconds; existing saves retain their progress and normal nest positions.
- Upgrade pads communicate their effect and cost when relevant; first-haul earnings afford the unchanged first Speed upgrade.
- Banking 4+ and rebirth both produce a working built-in share path with a tower image.
- Snowfall and reduced-camera-shake preferences do not mutate game configuration in Play mode, survive save/load, and never break Edit mode.
- No runtime errors in browser smoke tests; all unit tests pass.
- Thumbnail remains unchanged.
