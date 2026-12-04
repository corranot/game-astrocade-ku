**Tap on lift with a 10 px swipe split; one tap moves one item; trays clear the tallest item below** (Dish Stack Frenzy, 4 Dec 2026).
*Broke:* (1) Espresso ghost touch: a nest rule pulled a second cup on every espresso tap, and gameplay acted on
`pointerdown`, so a swipe that started on a cup picked it; the 31 px fallback circle was larger than a small cup.
(2) The open Upper Tray floor (y 0.96) sat under the tallest lower dish (crystal top 1.026), and the closed tray stuck
12 cm out of the island front. (3) No tap/drag threshold and no velocity: every swipe began with a pick, and a quick
flick read as a tap. *Worked:* a gesture per press: a world tap fires on the lift, on the next press or after 220 ms
still; moving past 10 px turns it into a swipe that picks nothing; a swipe shelves on 36 px up or on a flick
(>= 0.5 px/ms over the last tracked moves, since a CDP/Android lift can carry a stale point); the espresso nest rule
removed; the tray rises by `lift * trayK` and sits 0.06 inside the island when closed; fallback radius capped at the
projected dish radius + 4 px. Proof: `/tmp` input bot (burst 10/10, swipe from a dish = shelf only, flick = shelf,
lost lift = one tap, 6 px jitter = tap), 4-mode ghost-steps audit all ok, ghost/findings PASS, unit test "upper tray
clears every lower dish". A flick test driven by CDP awaits measured 0.1 px/ms (each await ~100 ms on the host), so a
velocity test is driven in-page with timed synthetic pointer events. *Rule:* CLAUDE.md "Swipe and slide are exact";
red-team lines for swipe-from-item and tray-vs-tallest-item.
