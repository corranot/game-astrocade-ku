# App + web visibility of all our games, French wave 1 check (1 Dec 2026, 11:30 UTC)

Ask (Larisha's rule of 1 Dec: unlimited plays on the web AND the app): a daily app+web visibility measurement for
every game, a check of French wave 1 in French rows, and the three changes most likely to get our games into app rows.
SEEN = measured here; INFERRED = our reading.

## 1. The daily measurement

`tools/traffic/visibility.js` (new), run once a day by the traffic workflow after its snapshot push (skipped while
the last run is < 20 h old, so the 6-hourly workflow gives one run a day; the dashboard's refresh task already
dispatches that workflow when GitHub's cron misses). Per platform (web, android, ios) x device language (en, id, fr):
5 fresh guests with random seeds; each reads all 24 home rows (2 pages) and the swipe feed (2 pages) and records
every appearance of our public games with position and recsys arm. 1,125 reads, ~9 minutes.
Output on the `traffic-data` branch: `visibility/<UTC hour>.json.gz` (raw reads) and `board/visibility.json` (one
row per game: appearances per 100 row reads and best position, app vs web, plus feed). The dashboard page source
gets a "Muncul di mana: web vs aplikasi" table in Game-ku, reading a `visibility` dataset.

## 2. First run (SEEN, `data/`)

65 public games. Appearances per 100 row reads:

| Game | App rows | Web rows | Where |
|---|---|---|---|
| Dum Biryani | 0.4 (best #26) | 0 | app cooking en/fr #26-29 |
| Ice Cream Roll Art | 0 | 3.6 (best #56) | web cooking en/id/fr #56-71 |
| Reel & Hatch | 0 | 3.6 (best #14) | web farm en/id/fr #14-21 |
| Tiptoe & Hatch | 0 | 3.3 (best #64) | web incremental en/id/fr #64-89 |
| Rub It Away | 0 | 0.3 (#26) | web trending en; web feed 1 of 15 guests |
| Draw It Alive | 0 | 0 | web feed 1 of 15 guests |

The other 59 games: in no row, on no platform, in no feed read. App feed: 0 of ours in 45 guests.
App arms seen: rebeam holdout (most iOS), beam-ranker-v2 (short, gallery, control), recsys_reranker_recipes_v2
(semantic-code, semantic-code-skipped, skipped-neighbors, control). Page sizes: app special rows 11-13, theme rows
~44; web 25-30 and ~95.

## 3. French wave 1

French rows hold the same three games at the same depth as en and id (Ice Cream cooking fr #56-71, Reel farm fr
#14-19, Tiptoe incremental fr #64-76), and all three were already there before the French publishes (30 Nov
baseline). No wave-1 game entered a French row it was not in; Block Smash, Martabak and 3D Date Stylist, which sat
at #52-95 in some rows on 30 Nov, are now out of the top ~100 in every language. SEEN: French added no row presence
in 24 h.

**Wave 2 (~30 tail games) deferred.** The agreed gate ("wave 1 shows up in fr rows") is not met, and the payoff is
still unmeasured; 30 live publishes have real risk and cost for none. Re-check from this daily run; revisit if fr
appearances rise for wave-1 games while en/id stay flat.

## 4. What the app picks (SEEN, `data/app-pool.js`, 4 guests x 6 theme rows x android/ios vs web, en)

- App theme rows: 346 distinct games; median age 37 days, median 30.8K plays (web: 665 games, 13 days, 11K).
  192 of the app games also appear on the web.
- Young app entries (< 14 days) with < 5K plays: 18, and 15 of them are **remixes** (Burger Boss Tycoon 3 at 556
  plays, My Cuppy Cakes 1,402, Mega City Life 2 2,109...). Creator size does not gate it (one owner has 2,979
  total plays). A fresh, non-remix game gets in only rarely.
- App row games run a slightly higher like rate (median 17.2 vs 14.1 likes per 1,000 plays) and share rate (5.1 vs
  4.6). Owners are larger (median 1.44M total plays vs 322K); ours is 1.76M.
- Young app genres: 3D vehicle and job sims (taxi, bus, airport, cargo), school life, runway/dress-up, cooking,
  sorting and find-it puzzles.

## 5. The three levers (INFERRED from §2-4 and playbook §16-17)

1. **Launch new games as remixes of a proven app-row game in our genre** (a self-remix sequel of our own hit, or a
   remix of an app-row cooking/puzzle hit made into a different game). 15 of 18 low-play young app entries are
   remixes: the remix seems to inherit the parent's co-play neighbours and semantic code, which the app re-ranker
   uses. No remix penalty (playbook §17). New games still need Larisha's plan approval.
2. **Give the cooking games one real update aimed at the app cooking row.** Cooking is the only row where the app
   already takes one of ours (Dum Biryani #26-29) and Ice Cream sits at web #56: a new content pack plus a plain
   "cooking" identity in title and description for Ice Cream Roll Art, Martabak and Dum Biryani (semantic-code arm),
   published under the 24 h rule.
3. ~~Raise likes and shares per play.~~ **Withdrawn (12:00 UTC, same day).** Our own rates, from the public
   profile (27 games over 5K plays): median 15.5 likes and 33.1 shares per 1,000 plays, against 17.2 and 5.1 for
   app-row games. Shares are already 6x the app median (Rub 48.5, Reel 24.7, Draw 9.7) and likes within 2 per 1,000;
   the gap in §4 compared app games with web-only games, not with ours. A game also cannot ask for a like: `lib`
   has no like API and the host's heart sits outside the iframe. So a like/share prompt is not the app lever.
   **Replacement lever 3: session quality vs the app pool.** App rows hold 31K-play, 37-day games and re-rank after
   each game a player finishes; the scores that decide entry are p50 and the >90 s / >5 min shares (playbook §16).
   Raise those in the games nearest the app genres (cooking, sorting/find puzzles, dress-up), measured by the daily run.

Measure each with the daily run: app appearances per 100 reads, per game.
