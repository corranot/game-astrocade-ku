<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Wash Island (M3 draft candidate)

3D island restoration and pet-rescue sanctuary for Astrocade. Plan: [`plan.md`](plan.md).

## Scope
- **3 Biomes, 8 Seamless Attractions (Three.js r187, 0 `.glb`):**
  - *Sunny Cove:* Dolphin Fountain, Bubble Splash Slide, Waffle Pier Cafe.
  - *Coral Park:* Giant Ferris Wheel, Tidepool Aquarium, Rainbow Carousel.
  - *Lantern Ridge:* Hot Spring Spa, Starlight Lighthouse.
- **24 Active Island Pets + 8 Rotating Daily Rare Visitors:** Species-sculpted merged multi-part 3D pets (pup, cat,
  otter, duck, bunny, panda, fox, turtle, corgi, bear, owl, dragon, penguin) with blinking eyes, wagging tails, and
  detachable mud coats + scrollable Island Pets album.
- **Merged Vertex-Colored Geometry & Deferred Biome Build:** Attractions and pets merge into shared vertex-colored
  buffers, all 8 build pads and trail chevrons use `InstancedMesh`, and Biomes 2–3 build right after frame 1 renders.
- **Retention & Social Depth:** 5 upgrades (Nozzle, Power, Boots, Magnet, Helper Bot), Foam Surge, 5×-coin Daily Golden
  Mud & repeatable **Golden Storm** bonus waves after all 8 zones shine, versioned cloud save with v1 migration,
  failed-read write protection, and late-read merge, interactive **Weekly Shine Leaderboard** (Monday UTC reset), and
  Before & After `lib.share` (no `image` parameter).
- **Input, Polish & Localization:** 1-finger drag + tap-to-walk + keyboard, solid obstacle collision, hardened against
  lost lifts, drag-off taps, and `STUCK=1` held fingers, spotlight FTUE with Skip, hero-to-goal chevron trail, and 7
  languages (`en`, `ar` RTL, `es`, `vi`, `hi`, `bn`, `id`) verified at `360x640` and `360x780`.

## Run & Test
- Logic & save regression tests: `node --test prototypes/wash-island/tests/logic.test.mjs`
- Bundle & perf test: `node tools/astrocade-bundle-test.js prototypes/wash-island`
- Touch audit: `MODE=plain`, `MODE=stuck`, and `MODE=held` (`STUCK=1`) via `tools/touch-audit/audit.js` at `360x780`
- CI & clean upload checks: `bash tools/ci-checks.sh prototypes/wash-island/` and `bash tools/astrocade-upload-set.sh prototypes/wash-island /tmp/wash-upload`
