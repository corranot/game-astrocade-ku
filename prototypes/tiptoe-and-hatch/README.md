# Tiptoe & Hatch: Jungle Escape

A 3D game for phones (Three.js + Rapier physics). Sneak into dino nests, grab eggs, outrun the mama dinos, then hatch and collect 30 dinos across 6 biomes. Unlock gates, rebirth, and climb the global "Dino Power" leaderboard.

## Files
- `index.html`: markup, CSS, the embedded asset blobs (hero/clips), an early fetch of the physics data (Rapier wasm, base64 gzip, from the CDN asset `physics_data_*`), the vendor bundle (`window.__ADD`), the icon swapper, an early `window.run` stub, and `<script type="module" src="./game.js">`.
- `game.js`: entry point. Imports `run` from `src/main.js` and sets `window.run = run`.
- `src/main.js`: the game shell. Sections are marked `// ===== name =====`: save, audio, haptics, 3D world, babies, hero, guardians + AI, gates, physics, camera, panels, coach, HUD, input, loop, boot. Three.js loads through the page import map (`import(THREE_SPEC)`).
- `src/i18n.js`: UI strings in 7 languages (`tr()` falls back to English).
- `src/data.js`: rarity colours, the economy, mutations, the 30 species and their localized names, upgrades, `upCost`, and `pickMutation(q, luck)`.
- `src/util.js`: `clamp`, `lerp`, `damp`, `rand`, `angW`, `fmt`.
- `src/balance.js`: player-experience rules. `guardScale` (first-run and comeback assist), `applyPity`/`nextSinceMut` (mutation pity timer, 25 hatches), `eventFor` (weekend coins x2, Lucky Wednesday mutation x2) and `markFunnel` (funnel milestones).
- `src/haptics.js`: `HAPTIC_MAP` (SFX name → `lib.haptics` effect) and `HAP_FORCE`.

## Creator settings (`gameConfig`)
`rexSpeed` (mama speed 0.5–1.6), `coinMult` (1–10), `mutLuck` (1–5×, multiplies the Gold/Diamond/Rainbow/Galaxy chances), `assist` (checkbox: beginner and comeback assist).

## Feel
- Each SFX is wrapped so it also plays its haptic effect. Haptics are throttled to one every 70 ms, are off in edit mode, and can be switched off with the 📳 toggle (`S.vib`).
- `hud()` plays a heartbeat thump that speeds up as a chasing mama gets closer.
- Rarer hatches vibrate harder and longer.

## Boot
The classic-script `window.run` stub stores the host's `run(mode)` call until the module graph has evaluated. `realRun` then replays it.

## Hatch share + daily parade
- Every hatch can show a non-modal share card; new, Epic+ and mutated hatches linger longer. `lib.share({ image, title, description, text })` receives an original 720×1080 locally drawn dino card (species colors, mutation/rarity glow, localized name/rarity, collection count). No image is fetched by the game; sharing uses the platform's built-in sheet.
- A daily 16-second dino parade uses up to three temporary, low-poly parade dinos rendered as 9 shared InstancedMesh parts. A floating thumb-sized localized chip beside the parade awards a small coin gift once per local day. `paradeSeenDay` and `paradeGiftDay` are the only new persistence fields, both defaulting to -1 and sanitized; all prior save fields are untouched.
- First-trip movement is 1.65× until the first egg is picked up, then returns to the existing movement speed. The title screen's existing touch-to-start input still works; dragging in the left-bottom stick zone begins play and movement in one gesture.
- Hatches use pooled FX for shell shards, rarity beam sparkles, mutation-specific color bursts and an expanding halo. `crackCanvas` adds warm light to existing fissures and the existing rarity chord is preceded by a shell crack. Roars get distance-weighted gain and a ring/dust/branch-chip shockwave; sprint/tiptoe steps add short-lived pooled dust/sparkles and recycled instanced footprints. Swaying fern fronds, jungle waterfall/mist, nest fireflies/pollen and occasional soft bird chirps are near-player only; birds obey the existing sound toggle. Adaptive quality halves burst particle counts at low quality; ferns/parade are instanced, footprints are one instanced draw.
- Share card appears after the reveal settles, hides during chases, and never pauses the game. Share and parade labels/tagline are localized in all 7 languages.

## Tests
`node tests/core.test.mjs && node tests/haptics.test.mjs && node tests/balance.test.mjs`

## Layout notes
- The Daily panel card is 540 design px tall, and its content (`#vD.scrl`) scrolls when long translations or extra quests overflow.

## Upgrade meta-prompt (studio review) and status
Act as a senior team from a top mobile studio (game director, UX, economy designer, live-ops, tech lead). Improve *Tiptoe & Hatch* without changing its look or core loop. Ship every rule as a pure, tested module and verify each step in a real-touch mobile run with zero console errors.
1. **Measure**: log each funnel milestone once (`loaded → play → grab → caught → deposit → hatch → buy → gate → rebirth`) through `lib.log`. ✅
2. **First minute**: the first 3 delivered eggs face a slower mama (80 % → 100 %), and the first hatch is always the starter dino. ✅
3. **Fair failure**: 2 or more catches in a row without a delivery slow the mamas by 6 % per extra catch (at most 18 %). The assist resets on delivery and the creator can switch it off. ✅
4. **Pity timer**: 25 hatches without a mutation guarantee a Gold mutation; a better roll is never downgraded. ✅
5. **Session hooks**: incubator timers, the daily streak, quests and the vault already existed. ✅ (kept)
6. **Live events by calendar**: weekend coins x2 and Lucky Wednesday (mutations x2), announced once per session in 7 languages. ✅
7. **Economy dead zones**: the shop shows the next target in every state, and costs rise monotonically (tested). ✅ (audited)
8. **Readability**: danger telegraphs already pair colour with shape and motion (lanes, shadows, rings), plus a text coach. ✅ (audited)
9. **Load speed**: audited. The embedded Rapier wasm, hero GLB and clips are already gzip-packed, the fonts are subset by script, and the adaptive quality controller sets the frame rate. No safe size win is left without moving assets to a network fetch. ✅ (audited)
10. **Creator control**: Edit-mode sliders and checkboxes for mama speed, coins, mutation luck and the assist. ✅
11. **Playtesting**: silent tests with 3–5 real players. This has to be done by people. ⏳

