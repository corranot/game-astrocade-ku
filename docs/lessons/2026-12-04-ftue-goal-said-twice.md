# FTUE card and goal line said the same thing; meters looked empty

- **What broke (coordinator review, 4 Dec):** Dish Stack Frenzy's first FTUE step showed the goal chip "Tap matching
  dishes to stack" and the FTUE card "Tap matching plates to stack!" at once; the hand's "Tap" label sat under the
  fingertip; the soft spotlight edge washed the scene grey; the top HUD read as 6 panels in 2 rows. HoloPop's level
  pill showed an empty grey bar with no number.
- **Root cause:** each layer was built alone (goal line, tutorial card, hand label, HUD tiles) and checked alone; no
  check looked at what the player reads at the same moment. A bar at 0% has no visible fill.
- **What worked:** hide the goal line while the FTUE card shows (the card carries the step); hand label absolutely
  beside the wrist, on the side away from the screen edge; a sharp cutout (transparent to 2 px before the radius) with
  a lighter 0.3 dim; Upgrades/Menu as round icon buttons with a nameplate label (labels stay: every control has text);
  the level bar always shows a sliver and "xp/need".
- **Also:** the stuck-help bubble after the FTUE repeated the goal line word for word; it now gives advice (pick one
  kind; the stack is ready to shelve) in all 7 languages.
- **Rule:** at each FTUE step and each hint, one message on screen; a hint adds advice, never repeats the goal. Every
  meter shows a fill and its number.
- **Guard:** `tools/findings-check.js` check `dupe` (tutorial text vs goal text, word overlap >= 0.5, fixture case);
  red-team lines "FTUE step reads once and clearly" and "No empty meters".
