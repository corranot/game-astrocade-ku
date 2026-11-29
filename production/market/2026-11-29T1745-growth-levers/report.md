# Growth levers dig, 29 Nov 2026 (guest, read only)

Asked by Larisha: "kamu harus proaktif melakukan segala cara apapun untuk solusi akunku, gali sangat dalam pake
leanrea di astrocade" (29 Nov 17:18 UTC). Run 17:19-17:45 UTC (00:19-00:45 WIB 30 Nov).

Method (leanrea, website row): headless Chromium on the home page and a game page with a network log; the
Statsig `/v1/initialize` answer (77 dynamic configs, 65 gates); 163 web-app JS chunks sliced with `rg`; 4,729
swipe-feed cards from 80 fresh guests (40 US/en, 40 ID/id, 3 pages each); two entry-game feeds (15 guests x 2
pages each); every gallery row crawled once (`tools/row-crawl.js`); public `v3/games` for 25 fast risers and our
own games; the MCP (`list_my_games`, `list_versions`, `get_game_dev_guide`). Builds on the playbook, the 26 Nov
deep dig, the PDF checklist and the waterpark study; nothing there is repeated except to correct it.

Labels: **SEEN** = read from a response, a config or code (file named). **INFERRED** = our reading. **UNKNOWN** =
not found. Owner analytics are not read here.

Raw data in `data/`: `statsig-configs-2026-11-29.json` (email templates, a relay key list, the reserved-name list
and the cost-limit table removed), `feed-US-40x3.json.gz`, `feed-ID-40x3.json.gz`, `feed-entry-*.json`,
`rows-2026-11-29.json`, `risers-under-7d.json`, `shorts-creator.txt`, `shorts-house.txt`, and the three capture
scripts (`cap.js`, `feed.js`, `risers.js`).

---

## Ranked levers (impact x confidence)

| # | Lever | Impact | Confidence | Evidence |
|---|---|---|---|---|
| 1 | A direct clone of Draw It Alive is out-growing it | Very high (Draw = 53% of plays) | High | §1 |
| 2 | Updates to approved games go live in minutes, not after review | High (speed of every fix) | High | §2 |
| 3 | Draw It Alive's social rates are the weakest of our top games | High | Medium | §3 |
| 4 | Theme rows are capped near 100 games: Rub and Soap are in none, Reel is #5 in a thin row | Medium-high | High (SEEN rows), medium (cause) | §4 |
| 5 | The swipe feed's first 20 cards are proven games; old games stay on quality alone | Medium | High | §5 |
| 6 | Shorts ("Feels") is Astrocade's current push, scored on taps x finishing x share, with paid ads behind it | Medium (no entry path seen) | High (formula SEEN) | §6 |
| 7 | Fast risers: no follower effect, many remixes, small builds, plain titles, never updated | Medium (new-game design) | Medium | §7 |
| 8 | Fast swipers see the cover, not the live game | Medium | High (code) | §8 |
| 9 | Smaller facts: AI wallet credit per 1,000 plays, 10 publishes a day, 2 pinned games, referral codes | Low | High | §9 |

---

## 1. "Complete the Drawing" is a clone of Draw It Alive, and it is winning the feed (SEEN)

| | Draw It Alive (ours) | Complete the Drawing |
|---|---|---|
| Creator | Larisha | `PayTens8195` (10 followers, 145K lifetime plays) |
| First published | 18 Nov | 28 Nov 19:03 UTC |
| Plays | 110,597 (MCP, 17:20 UTC) | 59,010 in 0.93 days, about 63K a day |
| Description | "Draw the missing part and watch the picture come alive! ... 20 pictures, ... 24 stickers ... daily gift" | "Draw the missing part to complete the picture! A chick needs a leg, a mug needs a handle, a dolphin needs a jump. 145 cute puzzles." |
| Likes / shares per 1,000 plays | 9.4 / 9.2 | 9.4 / 17.9 |
| Swipe-feed cards in our 4,729-card sample | 11 | 15 (in 15 of 80 guests) |
| Remix of | none (remix disabled) | "Draw One Part" by `BuyDuo1525` (private, 6 plays) |
| Build size (`play.json.gz`) | 45 KB | 67 KB |
| Updated after launch | many times | once, 17.6 h after launch |

Source: `v3/games` 17:35 UTC; `data/risers-under-7d.json`; `data/feed-*.json.gz`. It is a remix of a different
creator's private game, not of ours (ours has remix disabled), so this is the same concept built independently or
copied by hand (INFERRED). Its description sells the size ("145 cute puzzles") and three concrete examples; ours
says "20 pictures", which is out of date after chapters 2 to 6 (INFERRED from the live description vs the shipped
chapters).

Consequence (INFERRED): the two games share an audience and a neighbour pool. A new game with 63K plays a day in
our niche will take feed slots from Draw It Alive within days. Draw It Alive is 11 days old, so it still gets the
update boost (config `max_age_days 30`), and an update now is worth the most.

## 2. Updates to approved games are served at once (SEEN), so our review rule is half wrong

- The MCP's own guide (`get_game_dev_guide`, 17:30 UTC): "A game never published, or rejected, goes to review. An
  update to an approved game goes live right away and stays approved; an update to a game pending review stays
  pending."
- Public `v3/games` at 17:33 UTC serves the newest publish of each game we updated today:
  Reel & Hatch publish 01M8M436J0TFGG13ENETW3WN0B (made 17:01:57 UTC, `lastPublishedTimestamp` 17:10:18 UTC);
  Rub It Away 01M8M0F0015RGY8XSSFZFPH7ZF with the new cover (16:11 UTC); Block Smash Crew 01M8M1V9Y0TZE8H4A41MWJXV7V
  with the new cover (16:39 UTC); Draw It Alive 01M8M296KBSQJXWXTCBPV2M507, whose context file is draft
  01M8M24HWFSFZF0N5K82W8GBC6 (chapter 6, 16:40 UTC). `list_versions` shows Reel's publish `is_published: true`.
- Each game carries `updatesReviewed: false`, so a review may still happen after the fact (INFERRED; what it
  does is UNKNOWN).

So: the CLAUDE.md line "every publish_game goes into the manual review queue ... the live page still serves the old
build" holds for a first publish or a rejected game, not for updates. Memory notes that call the Rub, Block Smash
and Reel publishes "pending review" are out of date: all three are live. The CTR clocks for the two new covers
started at 16:11 and 16:39 UTC on 29 Nov.

The rule "one publish per game per round" still makes sense (each publish restarts nothing we can see, but drip
publishing wastes QA); "never re-publish while pending" now only applies to first publishes.

## 3. Social rates by game (SEEN, `v3/games` 17:33 UTC)

| Game | Likes / 1,000 plays | Shares / 1,000 plays |
|---|---|---|
| Rub It Away | 17.3 | 41.1 |
| Soap Carving | 9.8 | 35.4 |
| Reel & Hatch | 16.5 | 25.1 |
| Draw It Alive | 9.4 | 9.2 |
| 25 fastest risers under 7 days (median) | 14.1 | 6.1 |
| Waterpark (29 Nov study) | 13.7 | 23.3 |

Draw It Alive gets the fewest likes and, for a creative game whose whole payoff is "look what I drew", few shares.
A share sends a `/s/<code>` short link (SEEN `/v3/share-links`, experiment `share-short-link`, fields `pictureKept`
and `wordsKept`) and a player who arrives on a game link gets a feed seeded from that game, which here showed our
own games among the first cards (SEEN `data/feed-entry-draw-it-alive.json`: Snowy Snapshot, Pin & Bloom and Rub It
Away inside the first 30 cards). So each share is both a new player and a door into the rest of the account
(INFERRED). Whether shares count in any score is UNKNOWN; the Players' Choice score counts sessions over 300 s, not
shares.

## 4. Theme rows: where our games sit (SEEN `data/rows-2026-11-29.json`, guest US, seed 12345)

Rows hold at most about 100 games (largest: survival 100, adventure 97, simulation 96). Ours that appear:

| Row (size) | Our game, rank |
|---|---|
| Farm (58) | Reel & Hatch #5 |
| Arcade (92) | Block Smash Crew #51 |
| Cooking (94) | Ice Cream Roll Art #44 |
| Incremental (96) | Tiptoe & Hatch #68 |
| Puzzle (95) | Draw It Alive #92 |

Not in any of the 24 rows: Rub It Away, Soap Carving, Paint Peekaboo, Splash Master #1 and #2, and every other game
of ours. Recommended For You, Discover More (trending) and Players' Choice hold none of ours in this draw (Draw It
Alive was Trending #6 earlier today: rows are drawn per visit).

Reading (INFERRED): a row is the top ~100 of its theme, so in a crowded theme (Puzzle, Toys, Zen, Creative) our games
sit at the bottom or below the cut, while in a thin one (Farm 58) the same quality is #5. Rub and Soap are most
likely themed Toys or Zen (74 and 85 games) and fall below the cut. Thin rows today: rhythm 15, meme 45, chat 53,
educational 55, farm 58. The theme comes from the taxonomy LLM (playbook §3); its inputs are still UNKNOWN, so moving
a game is a test, not a sure thing.

## 5. The swipe feed (SEEN, 4,729 cards, `algorithm feed-v0-d0-f1`, US and ID alike)

| Card positions | Median plays | Median age (days) | Share under 3 days old |
|---|---|---|---|
| 1-5 | 196,046 | 15.3 | 3% |
| 6-10 | 122,453 | 12.1 | 8% |
| 11-20 | 80,207 | 11.7 | 13% |
| 21-30 | 61,313 | 12.6 | 12% |
| 31-60 | about 32,000 | 7.5 | 22-25% |

- The first 20 cards are proven games; young games come in from card 31 on (the second page onward).
- 13% of all cards are games over 30 days old (`41 Ragdoll Executions`, 43 days, median card 2). Old games keep feed
  slots on quality alone; there is no age cut in the feed (the update boost is the only age rule).
- Our account: 17 of 4,729 cards (0.36%), all Draw It Alive (11) and Rub It Away (6), all in cards 1 to 19.
  None of Splash Master #1 (219K), Paint Peekaboo, Soap Carving or Reel & Hatch showed.
- Top creators by cards: Voxels, Leevai, Tusk, h4lw4 (about 2-4% each). Minecraft-style sandboxes, TNT, lava and
  ragdoll games dominate the top cards.
- The ID/id sample is the same mix as US/en (no local pool switched on for Indonesian).

Reading (INFERRED): an old game earns feed slots again only by raising its first-session quality for strangers
(`p_sig`, `p_2nd`, `p_ret`), not by being updated. That settles the open question in the portfolio plan: an update
to Splash Master #1 brings no boost and is worth doing only if it fixes a weak first minute.

## 6. Shorts ("Feels"): Astrocade's current push (SEEN, web-app chunk `3y5q880j6zf-0.js` and Statsig)

- A separate Shorts tab and feed (`FEELS_TAB_SWITCH`, `feels_stage` on every feed answer: `rule_version
  shorts-taste-v1`, stage `gentle` or `stepped_up`). A "Shorts pill" is offered after a game played for under 10 s.
- The Shorts list is hard-coded in the client: 251 games, 186 by Astrocade itself (`byline:"house"`) and 65 by
  creators, the newest creator pick dated 13 Nov. Styles: Toys 107, Characters 34, Makers 32, Choices 25, Reels 21,
  Forms 15. Creator Shorts include soap-slice, window-splash, pop-it-bliss, clay-alive, chalk-lab, ultimate-slime-lab:
  the same satisfying-toy genre as Rub It Away and Soap Carving. None of ours is in it.
- Scoring, verbatim from the config: row "taps per impression x finishing x Share, / pool median"; feed "0.25 + 2.75
  x percentile of feed-card taps x finishing x Share", then adjusted by "length-adjusted reach" against the house
  survival curve; openers are house Shorts "at most 45 s long". Community Shorts have "no ending event, so no length
  adjustment".
- Paid ads: 3 of the 7 Meta ad sets in the config now point at "Feels" games (`AND Feels`, `One Little Push`,
  `Someone Left Their Phone`), plus `41 Ragdoll Executions`, `Stickman archer` and `The Watcher`.

Reading (INFERRED): Shorts are curated by staff; no way to submit was found (UNKNOWN). What we can use: Astrocade now
measures "finishing" and short, complete experiences, and puts ad money behind them. A Rub It Away or Soap Carving
round that ends cleanly inside 30 to 45 s with a share moment fits both this list and the main feed, without changing
how either game plays.

## 7. What the 25 fastest risers have in common (SEEN `data/risers-under-7d.json`)

Fastest games under 7 days old in the feed sample, by plays per day: VERITY CITY 81K/day, Complete the Drawing 63K,
SHERU BHAI 53K, Dress up Showdown 26K, Glow Up Story 2 26K, Floor is Lava! 24K, +1 Lazer Break The Wall 23K, Who
Made That? 22K, TNT world 19K.

| Trait | Risers | Ours |
|---|---|---|
| Followers of the creator (median) | 74 (range 3 to 2,850) | 269 |
| Remix | 12 of 25 | 0 |
| Leaderboard declared | 19 of 25 | Draw, Rub: none |
| Animated (.gif) cover | 0 of 25 | Draw, Soap, Reel |
| Build size, `play.json.gz` (median) | 70 KB | 45 KB (Draw) to 385 KB (Reel) |
| Updated after launch | 8 of 25 | most |
| Title with a "Name: subtitle" colon | 3 of 25 | most of ours |

Readings (INFERRED): followers explain nothing at this speed, so traffic is the platform's. Fast risers win on the day-0
concept and cover, not on updates. A remix of a hit is the most common fast path; we keep remix disabled, which is
right for protecting our games. Two Hindi meme games (SHERU BHAI, Sheru Bhai Muscle Building) reach 24K to 53K a day:
South Asian meme characters are a live niche. Titles are short and plain ("Who Made That?", "Floor is Lava!"); our
"Name: subtitle" habit is not what the risers do, but its effect on CTR is UNKNOWN.

## 8. Fast swipers see covers, not live games (SEEN, feed client code)

The feed tracks swipe pace: after three cards each left in under 3 s it marks the viewer "fast" and shows the next
cards as thumbnails (`"thumb"`) instead of live previews. For those viewers the cover alone decides the tap.

## 9. Smaller facts (SEEN Statsig unless noted)

- AI wallet: `rate_micro_usd_per_1000_plays 1000000` ($1 of AI credit per 1,000 plays), `min_significant_plays 200`,
  `wallet_cap_micro_usd 200000000` ($200). Generation budget, not traffic. Whether it applies to this account is
  UNKNOWN.
- `max_daily_publishes 10` (up from the "2 new and 5 republishes" noted on 25 Nov).
- A creator can pin up to 2 games on the profile (UI strings "You can pin up to 2 games"). Low reach (269 followers).
- Referral codes: `astrocade:referral_code`, format word-word, kept 30 days; an internal `referral-payouts` page exists.
  No creator-facing referral page found (UNKNOWN).
- Curated lists in Statsig (playlists Thrill/Classics/Relax/Compete, Game of the Day queue, starter tags, score list)
  are stale (newest ids from 2025 to May 2026): no lever.
- `existing_creator_cutoff_time_ms` = 17 Nov 2026 02:30 UTC (purpose UNKNOWN).

---

## Next actions per game (ready-to-start tasks for the coordinator)

1. **Draw It Alive, now (lever 1, 3).** Clone answer in one update while the boost lasts (11 days old): (a) listing
   text through `save_draft` (live at once, no publish): description that states the real picture count and two or
   three concrete examples, replacing "20 pictures"; (b) a share moment at every "comes alive" payoff ("Can you draw
   it?" with the drawn picture), since its share rate is 9.2 per 1,000 vs 25 to 41 on our other hits; (c) chapter 7
   on the same cadence. Watch Complete the Drawing's plays daily.
2. **Rub It Away and Soap Carving (lever 4, 6).** In no theme row: the cut is the score, not plays. Keep the planned
   metas (Soap shop ~2 Dec, Rub dusty room) and add a clean 30 to 45 s round end with a share beat, which is what both
   the feed and Shorts reward. Rub's new cover is live since 16:11 UTC: read CTR after 24 h (30 Nov 16:11 UTC).
3. **Block Smash Crew.** New cover live since 16:39 UTC: read CTR vs .33 after 24 h.
4. **Reel & Hatch.** Kit live since 17:10 UTC; #5 in Farm. At 41.7K plays it needs about 8.3K more to reach the
   Players' Choice 50K floor before its boost window ends (~3 Dec).
5. **Old games over 30 days (Splash Master, Paint Peekaboo, Bus Telolet ...).** No update work unless a first-minute
   problem is found; drop the planned Splash Master #1 "re-evaluation test" (lever 5 answers it).
6. **Process (lever 2).** Correct the CLAUDE.md "Publishes wait for Astrocade review" rule: review applies to first
   publishes and rejected games; updates to approved games are live within minutes.
7. **Next new game.** The planned draw-a-line puzzle now faces Complete the Drawing and Happy Cup in the same niche;
   prefer a thin row (farm, meme, educational, chat, rhythm) and a day-0 concept with a clean 45 s first ending.

## Follow-up checks (scheduled)

- **30 Nov 2026, about 23:15 WIB (16:15 UTC):** read CTR of the new covers in owner analytics, 24 h after they went
  live: Rub It Away (cover live 29 Nov 16:11 UTC; compare with CTR .49 before) and Block Smash Crew (cover live
  29 Nov 16:39 UTC; compare with CTR .33 before).
