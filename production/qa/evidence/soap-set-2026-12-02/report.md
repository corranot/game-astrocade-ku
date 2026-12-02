# Soap Carving: five-soap set, week album, weekly star board (2 Dec 2026)

Goal: more sittings past 5 minutes (7.2% of sessions) and a reason to return D1-D7, with no passive gap over 5 s.
Live was pulled first (v 01M8SGD7RGA465YKT38XH5NKA8, the tap-lock fix): identical to the repo.

## What changed
- **Today's set**: a strip under the task chips (y 1104-1184, also under the result's Next row). Five pips around
  today's soap fill one per finished soap; about 5-6 minutes at the median pace of ~70 s a soap.
- **Today's soap**: a shape and marble picked from the date (same for every player that day), drawn as a small
  glossy soap. The day's first set puts it in a 7-day album for the week and pays 100 coins; later sets pay 60 coins
  and a gift box. A finished set gets a cheer, coins, a word over the strip (`setDone`/`setGift`) and a small camera push
  (`cine.set`). If Next is tapped first, or a making step hides the strip, the moment waits for the strip.
- **Weekly leaderboard**: the score sent is stars earned this week (`save.wk.stars`, reset Monday, local time), not
  lifetime stars, so the host's weekly tab is climbable. The returned rank shows next to the week's stars.
- Strings in all 8 languages; numbers in `game_config.json` `retain.setLen/setCoins/setMoreCoins`.
- Rules in `retain.js` (`weekOf`, `dayOfWeek`, `weekRoll`, `todaySoap`, `setAdd`, checked `cleanRetain`), unit tested.

## Checks
- `node retain.test.mjs`, `soap.test.mjs`, `tests/winter-marble.mjs`: pass.
- `node playtest.js`: 239/239 pass (layout, saves, 8 languages, speed).
- Touch audit 360x780, real touch (CDP touch events), modes plain / stuck / held: 11/11 each, final code.
  New check: inside the strip, the count, week label and stars keep at least 8 px clear in all 8 languages (11 px worst).
  New part 3: fifth soap by touch completes the set (album, stars), Next by touch, early Next still completes the set,
  longest time input was held away 1.3-2.2 s (bath before 1.5 s, new soap slide-in, first-soap sweep).
- Shots: 360x780 en/ar/hi/vi/id, 360x640, 768x1024.

## Publish note (for the coordinator)
Draft saved 1 Dec 20:19 UTC (01M8SM65SFTDRJC1E1SVRMK352), then round 2 after coordinator review at 20:31 UTC, version 01M8SMXY04R3GSYJNJ4GHC4B1N (star count moved after the star, 8 px+ padding), pulled back equal to the upload. Not published. Coordinator: candidate approved, HOLD until 2 Dec 19:13 UTC.
Recommend publishing with `keep_leaderboard: false` (old entries are lifetime totals) and `keep_player_saves: true`.
