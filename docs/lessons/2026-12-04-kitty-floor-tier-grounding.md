# Floor tiers lose grounding and surface detail: bake them back

- **What broke:** on Kitty Winter Skate's potato tier (sun shadows off, lite snow shader) the coordinator's review
  found the snowman and skater floating, the lower 40% of the screen as flat snow (dead band), and a heavy top HUD
  (five big panels).
- **Root cause:** contact grounding and snow detail lived only in real-time shadows and the full snow shader; the
  floor tier switched both off and nothing replaced them. The HUD used 96 px two-line pills for four small controls.
- **What worked:** contact shade baked into the ground vertex colours under every prop and pine (zero runtime cost),
  a blob shadow under the skater only when sun shadows are off, baked wind drifts, a two-sine ripple in the lite snow
  path, world-fixed twinkling glints (one Points draw), and 64 px icon-over-label chips.
- **Rule:** every quality tier must keep grounding (a contact shadow for each grounded object) and surface detail
  near the lens; review a floor-tier shot, not only the top tier.

## Boot and frame cost found the same round

- The world build ran Vector3 maths and array allocation per vertex (Mesher.put, chibi merges, `norm4` with a Map,
  spread and sort per skinned vertex) and rebuilt the same decor shapes per spot: inlining the maths, sharing shapes
  and sampling the ground only inside dips cut the park build from ~0.95 s to ~0.55 s at 10x CPU (same geometry,
  checksummed).
- Splitting the ground into 25 culled tiles cut triangles 141k to 121k but raised main-thread p95: at 10x CPU each
  extra draw call costs more than the triangles it saves. Reverted.
- A floor-tier phone that won back the full look mid-play compiled a dozen shaders at once (a freeze); the floor
  shaders now stay for the session.
