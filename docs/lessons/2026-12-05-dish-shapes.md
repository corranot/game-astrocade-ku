# Dish Stack Frenzy: dish shapes read as flat, jagged discs (5 Dec 2026)

- **Finding (Larisha):** "bentuk piring dll yang gak proper": plates looked like flat discs with a ragged orange band,
  bowls read as plates, handles were thin.
- **Root cause:** lathe profiles were raw polylines (hard corners, 28 segments) and the colour band was a second lathe
  scaled from a hand-written outline, so it cut in and out of the body (jagged edge, z-fight). A first fix matched band
  ends to the nearest profile *point*, which on a thin mug wall picked the inner wall (blue rim inside the mug).
- **Fix:** one Chaikin pass on every profile (stays inside the original outline, so nesting and rack fits hold), 36
  segments, the band cut from the smoothed body by projecting its ends onto the nearest *segment* and lifted 3.5 mm
  along the body normal; thicker torus handles. Triangles about 2x (still far under the 200k budget).
- **Guard:** unit test "dish rim bands hug the outer glaze" in `prototypes/dish-stack-frenzy/tests/logic.test.mjs`;
  red-team line "decals and bands follow the body". Evidence: `production/qa/evidence/dish-stack-frenzy/shapes-2026-12-05/`.
- **Rule for every game:** build decals, bands and trims from the body's own surface (offset along its normal), never
  as a separate hand-drawn outline; smooth lathe profiles before meshing; check silhouettes at 360x780 with a 2x crop.
