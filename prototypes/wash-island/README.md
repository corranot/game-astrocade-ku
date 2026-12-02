<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Wash Island (M2 full 8-zone depth)

3D island restoration and pet-rescue sanctuary for Astrocade. Plan: [`plan.md`](plan.md).

## M2 Scope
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
  Mud & repeatable **Golden Storm** bonus waves after all 8 zones shine, versioned cloud save with v1 migration and
  late-read merge, interactive **Weekly Shine Leaderboard** (Monday UTC reset), and Before & After `lib.share`.
- **Input & Localization:** 1-finger drag + tap-to-walk + keyboard, hardened against lost lifts and `STUCK=1` held
  fingers, spotlight FTUE with Skip, and 7 languages (`en`, `ar` RTL, `es`, `vi`, `hi`, `bn`, `id`).

## Run & Test
- Logic tests: `node --test prototypes/wash-island/tests/logic.test.mjs`
- Bundle test: `node tools/astrocade-bundle-test.js prototypes/wash-island`
- Touch audit: `MODE=plain` & `MODE=held` via `tools/touch-audit/audit.js` at `360x780`
- CI checks: `bash tools/ci-checks.sh prototypes/wash-island/`
