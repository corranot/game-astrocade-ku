# Spooky Squad 3v3

A touch-friendly, single-player Halloween 3v3 arena shooter against monster bots. Collect candy to level up, revive the squad, and unleash SUPER attacks in a haunted graveyard. This game predates the workspace layout: its Three.js code lives inline in index.html.

## Upgrade meta-prompt (executed in stages)
1. **Load time** — "Cut everything that delays the first match without changing the look." Removed the 1.2 MB inline Rapier physics payload (it unpacked to 2.4 MB of wasm). Movement now uses the pure-JS `slideMove` (ball vs. axis-aligned boxes, ≤0.15 m sub-steps, push-out along the contact normal, clamped to the arena). The Rapier JS glue (~9.6k lines) was also removed from the helper bundle. index.html went from 2.73 MB to 1.19 MB.
2. **Faster first win** — "A newcomer's first matches end quickly." `matchRule(played)`: first match first to 20 KOs (min 90 s), second first to 35 (min 180 s), then the full first-to-50 / 5-min rule. The rule is fixed in `M.rule` when a match starts.
3. **Colour-blind safety** — "Team must never be colour-only." Red bars were already striped; Red level badges are now square, Green ones stay round.
4. **Robustness** — "No host errors." A `window.run` stub is defined in a classic script before the module scripts load and queues the mode, so the host never sees run() missing. The online code remains, but it is inert (connect is disabled); nothing loads or connects.
5. **Tests** — `tests/` (plain node): logic snippets marked `// @pure-begin name … // @pure-end` in index.html are extracted and tested (`slideMove`, `matchRule`, `hapticFx`). Other tests check i18n completeness across 7 languages, metadata/JSON-LD consistency, the run() hook order, and that no raw vibration or wasm payload is left. Run: `for t in tests/*.test.mjs; do node $t; done`.
6. **Monster Bond feel** — The pink link ring only shows when the player is near a teammate *and* fighting. The tip appears on the first hit the bond actually boosts (not at spawn).
7. **Season & data** — Kept the spooky-cute tone. The game's existing funnel events (`FT`) already mark load, tips, wins and fails for reading drop-off points.
8. **Moonlit graveyard** — Added a cool moon haze, gently swaying dead trees, instanced teal mushrooms, and a tiny local ghost atlas. Existing bats, lanterns, wisps, instanced world props, pooled particles and adaptive quality remain efficient; low tiers dim/trim ambience and effects before touching match rules.
9. **Daily Wanted Hunt** — One deterministic monster target per local calendar day. Five KOs by the player against that target earn a single +50 persistent candy bonus. The additive `S.candy` wallet has a safe zero default; all earlier save fields and coin rewards are preserved.
10. **MVP share card** — Results can share a locally drawn 720×1080 moonlit graveyard card through the supported `lib.share({ image: canvas, ... })` API. It shows the hero, KOs and candy picked up during that match; unavailable sharing never blocks Play Again. No runtime images or network requests were added.
11. **Tests** — Added `tests/daily-hunt.test.mjs` for daily rotation, matching/off-target KOs, date rollover, save-safe defaults and single-claim rewards. Run all tests: `for t in tests/*.test.mjs; do node "$t"; done`.

## Discovery
Store card, Open Graph and JSON-LD share one factual pitch (3v3 Halloween arena versus bots). `playMode` is SinglePlayer.

## Feel
- Haptics go through `lib.haptics.play` via `buzz()` / `hapticFx()`: hits taken and dealt (throttled), candy, level up, dash, revive, KO moments, SUPER, win/lose/draw. The Vibration toggle applies.
- Monster Bond: within `BOND_R` (5.5 m) of a living teammate a hero deals ×`BOND_K` (1.1) damage, for both teams. The player's boosted damage numbers show in pink.
