# Why "Abandoned Waterpark: Restoration Simulator" reached Players' Choice so fast

Study of another creator's game, read only, 29 Nov 2026 18:54-19:10 WIB (11:54-12:10 UTC).
Game: https://www.astrocade.com/games/abandoned-waterpark-restoration-simulator/01M8CY3HSH091BT9PSB2QNXY8Y
Asked by Larisha: "kenapa game dia ini cepet banget masuk ke players' choice sih?"

Labels: **SEEN** = measured or read from a public source (source and WIB time given). **INFERRED** = our
reading. Owner analytics (its median session, retention, CTR) are not public; nothing below claims them.

## Answer

It did not take a shortcut. Players' Choice has one hard gate, 50,000 plays, and this game crossed it about
two days after publishing because the feed kept serving it. Once past the gate, its score (session depth and
retention, not plays) was good enough to sit in the 60-game pool. The game is built as one 8-12 minute
restoration arc (dirty park, clean, repair, repaint, water back, grand opening, then a money-and-decorating
sandbox) with saved progress, and the Players' Choice score rewards exactly that: sessions past 5 minutes,
median and p75 session length, and return rate.

For Larisha's account the plays gate is not the blocker: Rub It Away (100,609), Paint Peekaboo (100,434),
Draw It Alive (91,350) and Soap Carving (56,092) are all past 50K (MCP `list_my_games`, 29 Nov 12:25 WIB)
and none is in the pool. The gap is the score: too few sessions past 5 minutes.

## 1. Public facts (SEEN)

| Fact | Value | Source, time |
|---|---|---|
| Creator | `amanda.lee`, 62 public games, 1,922,604 lifetime plays, 216 followers | profile API, 18:55 WIB |
| Created / first published | 27 Nov 05:02 WIB / 27 Nov 14:45 WIB; never updated since | `v3/games`, 18:54 WIB |
| Plays | 62,410 at 18:54 WIB; 63,808 at 19:06 and 19:08 WIB | `v3/games` (counter updates in batches) |
| Age at 18:54 WIB | 52 h, so 28.7K plays per day on average | computed |
| Likes / shares / comments | 874 / 1,486 / 41 at 19:08 WIB: 13.7 likes and 23.3 shares per 1,000 plays | `v3/games` |
| Pool medians for comparison | 18.5 likes and 7.3 shares per 1,000 (26 Nov dig) | `../2026-11-26T1700-deep-dig/` |
| Leaderboard / remix | none / remix disabled | `v3/games` |
| Players' Choice | in 4 of 40 fresh-guest draws (ranks 20, 3, 8, 15) | `pc-40-draws.json`, 18:54-18:55 WIB |
| Theme row | Creative, #30 of 94; not in Recommended For You or Discover More | `tools/row-crawl.js`, 18:58 WIB |
| Players' Choice config | `min_plays 50000`, pool 60, score `15 x retention + 10 x share of sessions >300 s + 0.033 x p50 + 0.01 x p75`, temperature 0.25 | `top-picks-config.json`, 18:57 WIB |
| Thumbnail | split before/after: grimy pool on the left, clean turquoise pool and slides on the right, first-person pressure washer cutting the line | game page, `shots/01-host-card.jpg` |
| Title pattern | "<Place>: Restoration Simulator" (setting + verb + "Simulator"), like the creator's other hits | profile API |

Creator's other games (profile API, 18:55 WIB): Rendang Cooking Simulator 480K, Butter Chicken 165K,
Halloween Monster Burger 127K, Es Pisang Ijo 83K and many more "<Dish>: Cooking Simulator" titles. The
creator writes Indonesian (its public build prompts are in Indonesian). With 216 followers, followers cannot
explain 28.7K plays a day: the traffic is the platform's (INFERRED).

The pool: 99 different games appeared in the 40 draws taken within 67 s, so the pool is re-drawn very often
(matches the 26 and 29 Nov digs). Waterpark is the second-youngest game seen (2.2 days); the youngest,
VERITY CITY (1.9 days, 131,815 plays), showed in 38 of 40. Being drawn 4 of 40 times with temperature 0.25
means Waterpark's score is mid-pool, not top (INFERRED).

## 2. Against the known gates

- 50K plays: passed. Only the gate it had to wait for. It got there in about 2 days because its feed traffic
  was about 29K a day from day one.
- Score: unknown terms (retention, deep share, p50, p75 are owner-only). It is in the pool, so its score is in
  the top 60 of all 50K+ games (SEEN that it is in; the cause is INFERRED from the design below).
- It is NOT below our believed thresholds, so our model holds. What it adds: the plays gate is about speed of
  feed traffic, and the score is about session depth. Draw It Alive, Rub It Away and Soap Carving already have
  the plays and lack the depth (13.4%, 10.7% and 7.6% of sessions past 5 min, 7-day, 29 Nov traffic report).
- Our PDF checklist says no pre-game screens and first input within 3 s. This game breaks both (title
  screen, tap PLAY, a 4.9 MB download behind a loading screen, then four tutorial cards) and still got in.
  So a slow start is not fatal for Players' Choice when the session after it is long (INFERRED). It does not
  make a slow start good: it costs the 0-10 s bucket and the feed's early test.

## 3. Playing it at 360x780 (SEEN unless marked)

Phone profile 360x780; the host shows the game in a 720x1280 frame scaled to 0.5 (measured, 19:03 WIB).

| Bucket | What the player gets |
|---|---|
| 0-10 s | Host card, then the game's own title screen with a PLAY button: ready 1.1-1.4 s after load at 3 Mbps with 4x CPU slowdown (2 runs). PLAY starts the 4.9 MB asset download behind a loading screen with a percent bar and tips (2 s minimum). First tutorial card 8.4 s after PLAY on the unthrottled live page; 20.6 s at 3 Mbps / 4x CPU. |
| 10-30 s | Four tap-through cards (Walk, Look, Work, Stuck?), then control about 12 s after PLAY (live). First goal pill "Collect rubbish 0/12" with a bar, a hint card, an edge arrow to the nearest job and one big context button that changes icon with the tool. |
| 30-60 s | Walk and look in first person, tap rubbish and leaf piles; each pickup counts up toward 12. |
| 2-5 min | Stage chain from the game's code: drain the pool (tap valve), pressure wash (hold; finishes itself at 85%), repair 8 tiles and 2 ladders (hold 0.7 s each), repaint slide and tower (6 colours, finishes at 85%). Every stage ends with a toast and a new goal. This is the before/after fantasy of the thumbnail. |
| 10+ min | Water comes back (pool fills, slide flows, fountains), cut the ribbon, before/after wipe reveal, then a sandbox: visitors arrive and pay, money buys 9 decorations and 3 upgrades of 3 levels (Snack Bar $200/450/800, Bigger Crowds $150/350/700, Ticket Price $100/300/600), park rating 1-5 from decor count and variety, ride the slide, night mode, photo mode with a 2:3 picture shared through `lib.share`. Progress is saved at each stage and on edits, and a return fast-forwards to it. |

Arc length: the creator's public prompt asks for "approximately 8-12 minutes of naturally engaging initial
restoration gameplay, followed by optional recreational and management activities". I did not finish the arc
by bot (first-person walking), so its real length is not measured; the late screens (`06`, `07`) come from a
local copy started with a saved "opened" park.

Look and feel: plain textures and blocky low-poly visitors (`shots/06-restored-visitors.jpg`); visuals are
below our own bar. Audio list: washer, sparkle, splash, slide, crowd, coin, tropical music after the water
returns. What carries it is the fantasy and the arc, not polish (INFERRED).

## 4. Bucket by bucket against Larisha's games

Larisha's numbers: 7-day owner analytics in `../2026-11-29T0525-traffic/report.md`. Waterpark's are not
public, so its column is the design, not a measurement.

| Bucket | Waterpark (design) | Draw It Alive | Rub It Away | Soap Carving | Mow Mow Meadow |
|---|---|---|---|---|---|
| 0-10 s | Slow: title, download, 4 cards | 2.8 s to first input | 1.9 s | 7.4 s | published 29 Nov 16:02 WIB, no data yet |
| 10-30 s | One goal pill, one button, hint arrow | Draw the missing part | Rub to reveal | Carve | Mow |
| 30-60 s | Rubbish count 0/12 | Picture 1-2 | Level 1-2 | Soap 1 | Garden 1 |
| 2-5 min | New tool every stage (valve, washer, hammer, paint) on the same place | New pictures, chapter wall about every 70 s | New pictures | Soap 2-3 | Next garden |
| 10+ min | Opening, visitors, money, decor, upgrades, slide, photo; save resumes the park | Content ends about 6 min | Many levels, same verb | Same verb | Gardens, same verb |
| Past 5 min (7 d) | not public | 13.4% | 10.7% | 7.6% | not yet |
| Median / p75 (7 d) | not public | 90 / 194 s | 89 / 179 s | 73 / 143 s | not yet |

The pattern (INFERRED): our games repeat one verb on new items, and sessions end between items. Waterpark
changes the verb every 1-2 minutes on one place the player owns, and each stage visibly transforms it, so the
"one more stage" pull runs past 5 minutes, then a sandbox keeps it open.

## 5. Actions (one per game)

1. **Mow Mow Meadow: one garden, a full restoration arc.** Make the first garden an overgrown yard that is
   restored in 5-6 short stages with a different tool each (mow, rake, trim hedges, fix the fence, water,
   plant flowers), each a visible transformation, then a before/after wipe and an "open garden" moment with
   visitors. Same mower controls; it is the closest genre match. Target: share of sessions past 5 min.
2. **Draw It Alive: after chapter 5, a living sandbox.** Content ends near 6 minutes. Add a place where the
   drawn friends live and move, earn stars from play time, and spend them on decorations: a reason to stay
   past 10 minutes and to come back, without new puzzles each time.
3. **Rub It Away and Soap Carving: one big object across many items.** Each finished picture or soap restores
   one piece of a larger scene (a dusty room or a soap shop) shown between items with a short before/after
   beat, so the session goal is the big scene, not the next item. Keeps the core verb as it is.
4. **All games: make the arc explicit on screen.** One stage pill with a count ("Repair 3/10") and the next
   stage's name visible, as Waterpark does, so players see how close the next transformation is.
5. **Thumbnails (Larisha's job, information only):** Waterpark's cover is a before/after split with the tool in
   hand. A cover that shows the transformation the game delivers matches what the game then gives.

Not recommended: copying its slow start. Players' Choice let it in despite it, but the feed's early test and
the PDF's 0-10 s bucket still punish it, and our load rule stands.

## 6. Side finding: public build files

The live context file of any game (`contextCdnUrl` in the public `v3/games` answer) holds the full source and
the Astra chat history. That is how Waterpark's prompts were read. Larisha's own games are readable the same
way (checked Draw It Alive and Rub It Away at 19:09 WIB: chat with Astra and source are there; no mention of
our workflow, repo or tools). Nothing to fix; worth knowing that anything said to Astra on a game is public.

## Files

- `game.json`: the public game record (18:54 WIB). `creator-games.json`: the creator's 62 games.
- `pc-40-draws.json`, `pc-pool-summary.json`: the 40 draws and every game seen with plays, age and rates.
  `pc-seeds.js`: the draw script (run with `NODE_USE_ENV_PROXY=1` here).
- `top-picks-config.json`: the Players' Choice config as served.
- `shots/`: 01 host card, 02 title, 03 loading, 04 tutorial card, 05 first control, 06 restored park with
  visitors, 07 shop (06-07 from a local copy with a saved park). Full size in `/mnt/project-files/waterpark-study/shots/`.
