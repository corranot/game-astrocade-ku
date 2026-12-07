# DIY Squishy Studio

A cozy portrait 3D toy-maker. Choose a squishy shape, paint it, decorate it, then press it to earn coins and sell to a customer. Sales unlock more shapes, paints, stickers, shelf toys, album progress, upgrades, and studio looks.

## Explicit upgrade meta-prompt

> Act as a senior cross-functional game-studio team: game director, UX/UI designer, systems designer, accessibility reviewer, and QA engineer. Improve DIY Squishy Studio while preserving its cozy pastel 3D identity, touch-first 720×1280 presentation, existing save data, game title, and the creator's thumbnail exactly as-is. Do not add network features or collect/send player data.
>
> 1. Strengthen creative agency: let players blend two paints, place stickers deliberately, move/rotate/resize them, undo, and finish decorating when ready.
> 2. Keep the squeeze loop tactile and skillful without adding busywork: retain quick-chain combos and the hold-for-DEEP option, and explain both clearly.
> 3. Make progression tangible: clarify customer wishes and rewards, expose useful collection progress, and let earned coins buy visible studio cosmetics.
> 4. Improve accessibility and clarity: provide reduced-motion controls, readable names for color choices and customer requests, and short English/Indonesian first-run guidance.
> 5. Validate incrementally: preserve old saves, cover pure reward/upgrade rules with unit tests, check a full mobile-touch toy-to-sale loop, review screenshots for overlaps/clipping, and fix runtime errors before delivery. Never claim zero bugs without real-device testing.

## Implementation status

- **Creative control:** Paint stage has an optional two-color blend (15% sale-value bonus; golden paint cannot be mixed). Stickers are selected, placed by tapping the toy, then can be selected/dragged, rotated, resized, undone, or finished early with Done. Up to three are allowed.
- **Squeeze feel:** Existing combo chains (+10% each, capped at +100%), milestones, and hold-for-DEEP ×2 remain the core skill choices; first-run tips explain them.
- **Customers and progress:** Customer wishes now have a name plus accessible text for desired shape/color. Existing order-match bonuses, pips, album, shelf, and sale milestones remain intact.
- **Studio cosmetics:** Pause → Studio lets players buy and apply Mint (30 coins), Sunshine (90), or Lavender (180); Classic is free. The selected theme tints the wall and pedestal and is saved with the existing player state.
- **Accessibility/localization:** Color cards visibly name their colors and have accessible labels; pause has a saved Low Motion toggle that stops camera/title motion, suppresses flashes, reduces particles, and disables CSS animation. First-toy prompts and relevant controls are English/Indonesian.
- **Local QA only:** `window.__ftue` records stage and first-sale milestones locally; it sends no analytics or player data over the network.
- **Optional daily order:** A deterministic daily theme is offered separately from the regular customer wish. Matching its shape and paint doubles that sale once per calendar day; the added `dailyDay` field defaults safely for older saves and is merged without changing existing fields.
- **Post-sale sharing:** A local 2:3 card shows the finished squishy on a pastel pedestal, its name/colors, and a happy customer. The compact preview offers one-tap `lib.share`, can be dismissed, and never pauses the next toy; the artwork is generated locally.
- **Effect/performance pass:** Existing fixed particle reuse is retained, burst sizes step down with the FPS quality tier and Low Motion, and paint/studio actions receive small color-matched accents. No real-time shadow maps are enabled.
- **Thumbnail:** unchanged, per creator request.

## Code and verification

The existing game is a large inline Three.js module in `index.html`, organized in sections for save/core, world, toy, customer/shelf, effects/audio, flow, UI, and boot. `game.js`, `game_config.json`, and `asset_map.json` remain in place. Run `node tests/core.test.mjs` for combo, mixed-color, sticker sizing, localization, settings, and onboarding checks.

`node tests/core.test.mjs` covers localization, existing save defaults, blend/order rules, daily-order determinism and once-per-day eligibility, sticker bounds, and settings. The game was also run in mobile Chromium touch emulation through first shape selection, paint, sticker finish, eight squeezes, sale, generated share-card preview, and the built-in share call; the harness reported no browser errors. In that emulation, shape choices were on-screen as soon as play began and the first squeeze was available in about 11 seconds (including the optional daily-order tap). This is not a guarantee across real devices; physical haptics, real share-sheet behavior, device-specific performance, and platform save persistence still need real-device/platform testing.