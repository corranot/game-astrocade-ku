# HoloPop Card Shop

A cozy first-person card shop sim for portrait mobile (720×1280). Rip foil packs, flip
holographic cards, show off your favourites, haggle with quirky visitors, and polish cards
through 6 visual tiers on your way to completing 6 series (36 original characters, Candy Kingdom unlocks at Lv 10).

## Core loop
1. **Packs** – buy a series pack (or use a free one), swipe across the glowing tear line (or tap 3×),
   then tap the 4 cards to flip them. Pity rules: each pack has something new or rare+, every 3rd
   pack ends with an Epic Frame Break, every 7th has a Rainbow Foil. Duplicates give ✦ starflakes.
2. **Shop counter** – a customer asks for a card. ✔ sells a spare duplicate (your last copy is never
   sold), ⬆ asks for +35% (may scare them off), ⇄ makes them want something else. ⚔ appears on some
   customers (and always when you're stuck) to start a Mini-Clash. 3 showcase stands add coin tips.
3. **Polish Bench** – from a card's inspect view, pay starflakes and rub the card to evolve it:
   Matte → Frame Break → 3D Depth → Alive FX → Rainbow Foil → Mythic Gold.
4. **Level** – XP from packs, sales, polish and chests unlocks series at levels 1/2/4/6/8.
5. **Extras** – Mini-Clash (3 lanes with bonuses, 35 s, win 2 lanes = free pack, losing still pays),
   Prism Box (put a card in; after N hours it becomes Mythic Gold), cumulative 7-day VIP festival,
   album chests per completed series, Collector Power leaderboard.

6. **Counter decor** – 🎨 on the shop screen: 5 props (lamp, crystal plant, cocoa, register, cloud
   stand) bought with coins; each raises showcase tips. VIP days 1–5 also gift one.
7. **Social** – 🏆 opens the Top Collectors leaderboard; 📸 builds a 720×1080 showcase poster
   (PLAY-button area kept clear) and opens `lib.share`.
8. **Languages** – en, id, es, fr, ar (RTL), vi, hi, bn; auto-detected from the device or forced via
   the `language` setting.

9. **Balance (v2)** – Clash: one enemy card is revealed; opponent tier scales with level; a free pack
   only for a 3/3 sweep or the first win of the day (otherwise coins + ✦). Polish curve 6/14/28/45/70.
   Sales also give ✦. Collector customers (⭐3×) want your LAST copy for triple price. A weekly 🔥HOT
   series pays +50%. Offline income (capped 8 h) on return. 3 daily missions (📋).
10. **Onboarding** – pointing-finger tutorial: first sale → first showcase → first polish. Customers
   who give up leave with 😢.
11. **Tech** – tiers 1–2 cards are cached to offscreen canvases (low-end perf); music plays through
   Web Audio (volume works on iOS), with a separate clash track; audio suspends when hidden.

## Code structure
- `game.js` – entry; `run(mode)` → `src/app.js`.
- `src/app.js` – canvas, loop (dt ≤ 0.11 s), pointer input, title, save/load (`lib.saveUserGameState`,
  debounced), leaderboard submit, settings panel, edit mode (drag stands vertically / customer horizontally → `gameConfig.layout`).
- `src/cards/catalog.js` – pure data: series, 30 cards, rarities, elements, effects, tier names.
- `src/cards/cardRenderer.js` – layered canvas card drawing for all 6 tiers + card back.
- `src/gameplay/shopLogic.js` – pure economy: state, packs + pity, customers/haggle, polish, prism box, VIP, chests, power.
- `src/gameplay/clash.js` – pure Mini-Clash rules.
- `src/ui/context.js` – shared runtime state `G`, config reader, overlay queue.
- `src/ui/screens.js` – HUD, tab bar, Shop / Packs / Album / Box screens.
- `src/ui/overlays.js` – Pack rip & reveal, Inspect, Polish bench, Mini-Clash, Reward popups.
- `src/ui/extras.js` – decor props + decor overlay, leaderboard overlay, photo-share poster.
- `src/i18n/locale.js` – pure LocaleManager (8 languages, tier & series names, share copy).
- `src/engine/assets.js` – image/audio loading via `lib.getAsset`, Web Audio SFX, music, haptics.
- `src/engine/draw.js` – drawing helpers, tap-button registry, particles, floating text.
- `tests/logic.test.mjs` – unit tests (`node tests/logic.test.mjs`).

## Config (`game_config.json`)
`language` (auto or a code), `economy.*` (start coins, pack price ×, customer pay ×, haggle success, customer gap, prism hours),
`audio.*` volumes, `layout.*` (stand row Y, customer X), and the leaderboard declaration.
