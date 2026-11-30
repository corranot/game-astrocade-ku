# $100K contest check, 2026-11-30 02:01 UTC (29 Nov 18:01 PT)

Read-only guest check. Asked: list the contest creators and their tagged games.

**Result: no contest game is tagged or visible yet.**

- All 24 home rows read in full with `tools/row-crawl.js` (1,765 games). No game carries a `cardBadges`
  value, and no feed item has a contest field (fields are the same as on 26 Nov).
- No contest row exists. Probed ids `100k_creator_contest_2026`, `creator_contest_2026`, `creator_contest`,
  `contest`, `contest_2026`, `shorts_jam_2026` and `physics_jam`: all answer empty (the label is only an echo
  of the id).
- No served Statsig config mentions the creator contest. The contest page names no creators.
- Why: the contest period starts 30 Nov 00:00 PT (08:00 UTC). An eligible game must be created and first
  published inside the period, then pass review (rules §9.1, §8.3). So the first tagged games can appear
  some hours after 08:00 UTC today at the earliest.

Larisha's games: none can enter. Applications closed 20 Nov, she did not apply (`docs/game-history.md` §11),
and the rules accept only new, original games made during the period by a selected contestant (no remixes, no
existing games).

Next check: after 1 Dec 12:00 UTC, run the same crawl and look for a badge, a new row or a new feed field.

## Re-check of public announcements, 02:06 to 02:12 UTC

Asked: are the selected creators published anywhere yet? **No.**

| Source (read 30 Nov 02:06 to 02:12 UTC) | What it shows |
|---|---|
| `astrocade.com/contests` | One card: "25 creators build in public for 3 weeks", applications closed. No names |
| `astrocade.com/contests/100k-creator-contest-2026` | Same landing text, 3 sample game thumbnails, the launch video. No names; the page calls no API for entrants |
| `.../apply` | Redirects to the landing page |
| `.../rules` | Last updated 25 Nov. §7.7: contestants keep their selection confidential until Astrocade announces it |
| `.../draw` | An unrelated "$100 Venmo" school promo |
| `astrocade.com/blog` | Newest contest post: "Introducing the $100K Creator Competition", last updated 21 Nov. No selection post |
| YouTube `@astrocadeusa` (RSS) | Newest video 10 Nov; the only contest video is the 5 Nov launch |
| Web search (press, news) | Only the 5 Nov launch coverage (Business Wire, Yahoo Finance, Dexerto) |
| X `@PlayAstrocade`, Discord | Not readable from here (x.com refuses automated reads; Discord needs a login) |
