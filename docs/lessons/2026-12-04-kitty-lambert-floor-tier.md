# Lambert floor tier: strip PBR defines from material twins

- **What broke:** Kitty Winter Skate's potato floor tier swapped every `MeshStandardMaterial` for a
  `MeshLambertMaterial` twin. The first version copied `defines` wholesale, so the Lambert program got
  `STANDARD`, which pulls PBR-only chunks into the Lambert shader: the world rendered as a flat fill and the
  skater, ramps and trees vanished, with no console error in the gate.
- **Root cause:** `MeshStandardMaterial.defines = { STANDARD: '' }` (Physical adds `PHYSICAL`); they are type
  markers, not user data.
- **What worked:** copy colours, maps, flags and hooks (`onBeforeCompile`, `customProgramCacheKey`), copy
  `defines` minus `STANDARD`/`PHYSICAL`. Look stays the same at 360x780 (vertex gradients and emissive kept).
- **Rule:** when twinning a three.js material across types, never carry the source type's marker defines.
  Render a std-vs-twin shot pair before trusting a tier swap; "no errors" is not "renders".
