# Dish Stack Frenzy: notices, assertive share, 10-minute pacing (4 Dec 2026)

- **Notices hid each other.** A late toast was cut to 0.35 s by a higher-priority one (unreadable), and a toast and a
  floating Share chip overlapped at 360x780. **Fix:** one placer (`freeY`) moves a toast past anything it would cover
  (HUD, labels, banner, combo, slam, tutorial card, hand, action bar), re-placed when a banner hides; a toast always
  stays >= 1 s. Guard: burst test (every notice at once, 360x640 and 360x780, rect overlap = FAIL) in the red-team list.
- **Share must be assertive but dismissible.** The chip was easy to miss. **Fix:** a Share sheet with the card preview,
  big Share and Later opens after the celebration of a new best, mega stack or fever end (mega and fever spaced 90 s);
  never auto-shares; Later, Close or a tap outside closes it. The end card keeps its big Share button.
- **Pacing.** An honest bot (0.55 s per tap, 0.9 s per shelf, empty save) showed the same 20 s load rhythm repeating
  with nothing new between unlocks the player had to find. **Fix:** a rotating load goal with coins on every load from
  the 2nd (stack N of a kind, 3+ stacks, a 5-stack, clear with trips left), a two-wave rush every 3rd load in every
  kitchen, and the Kitchens or Upgrades sheet opens once per session when first affordable. Each plan now carries a
  0-10 min timeline in 30 s rows from the bot run.
- **Rule:** the CLAUDE.md block "Every game, from her Dish Stack Frenzy feedback" holds all of today's rules.
