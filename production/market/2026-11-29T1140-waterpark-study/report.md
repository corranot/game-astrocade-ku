# Why "Abandoned Waterpark: Restoration Simulator" reached Players' Choice in two days

Asked by Larisha, 29 Nov 2026. Read only, as a guest: nothing was liked, remixed, shared or published, and no
code or asset of the game was copied into this repo. Indonesian summary: `ringkasan.md`.
Labels: **SEEN** = measured or read by us; **INFERRED** = our reading; **UNKNOWN** = not public.
Times are WIB (UTC+7).

## Answer

It did not find a shortcut. It passed the 50,000-play floor in about two days because it drew about 29,000
plays a day from its first day, and its design already scored well on what Players' Choice ranks: one long,
unbroken restoration job (minutes of work under one progress bar, with no result card to leave at) that turns
into a small tycoon sandbox with a saved park. Our model of Players' Choice holds as it is.

## Sources

| What | Source | Read at |
|---|---|---|
| Game record (plays, likes, shares, dates, owner) | `GET astrocade-api-prod.com/v3/games?gameId=`: `raw/game.json` | 29 Nov 18:40 |
| Creator's 62 games | `GET /v3/games?view=profile&username=amanda.lee`: `raw/creator-games.json` | 29 Nov 18:45 |
| Players' Choice, 40 draws, fresh guest and random seed each | `../2026-11-27T1420-next-game-dig/pc-seeds.js`: `raw/players-choice-40-draws.json` | 29 Nov 18:39 to 18:40 |
| Earlier reads of the same game | `../2026-11-27T1420-next-game-dig/games-2026-11-27.json`, `../2026-11-28T0650-traffic/`, `../2026-11-29T0525-traffic/` | 27 Nov 21:20, 28 Nov 13:50, 29 Nov 12:27 |
| Latest 10 comments | `GET /v3/comments?gameId=`: `raw/comments-latest-10.json` | 29 Nov 18:40 |
| How it is built (stages, prices, flow) | the game's public context file (`contextCdnUrl`): README and plain source, read, not kept | 29 Nov 18:45 |
| Live play, 360x780 phone shape, headless Chromium | `raw/play-stages.js`, `raw/play-level.js`, shots in `shots/` | 29 Nov 18:50 to 19:10 |

## 1. Public facts (SEEN)

- Creator `amanda.lee`: 62 public games, 1,922,926 lifetime plays, 216 followers. Many are Indonesian-themed
  cooking simulators (Rendang 480K, Es Pisang Ijo 83K, a Jakarta-Bandung train sim). The game cannot be remixed.
- Created 27 Nov 05:02, first published 27 Nov 14:45, published once (first = last publish time).
- Plays: 494 at 27 Nov 21:20 (6.6 h old, already in the trending row at place 22); 16,574 at 28 Nov 13:50
  (zen row, place 4); **62,410 at 29 Nov 18:40** (2.16 days old). That is 28,800 plays a day on average and
  about 38,000 a day over the last 29 hours.
- Follow-up read, 30 Nov 20:02: **127,138 plays**, 1,747 likes, 2,678 shares. That is 64,728 plays in the 25.4 hours
  after it entered Players' Choice, about 61,000 a day, against 38,000 a day just before.
- Likes 843 (13.5 per 1,000 plays), **shares 1,454 (23.3 per 1,000)**, 40 comments, no leaderboard.
  The Players' Choice pool median on 26 Nov was 18.5 likes and 7.3 shares per 1,000, so its share rate is
  about three times the pool's.
- Players' Choice: **0 of 40 draws at 29 Nov 12:28**, **10 of 40 draws (25%) at 29 Nov 18:39**, at places 4 to
  24 of 21 to 27. A player commented "GG player choice" at 17:02. Of 101 distinct games drawn, it is the second
  youngest (after VERITY CITY, 1.9 days, 69K plays a day) and the third lowest in lifetime plays.
- Not fed by the creator's audience (INFERRED): "A World Inside a Bottle", published by the same creator one
  minute later, has 992 plays; her last ten games before it have 178 to 48,014.

## 2. Against the known gates

| Gate (playbook §11.2, §12) | This game | Verdict |
|---|---|---|
| At least 50,000 plays | 62,410; crossed 50,000 during 29 Nov, roughly between 09:00 and 13:00 (INFERRED from the two reads) | passes, and entered within hours of crossing |
| Score = 15 x retention + 10 x share of sessions over 300 s + 0.033 x p50 + 0.01 x p75 | UNKNOWN (owner analytics are private) | high enough for 25% of draws on its first day in the pool |
| Fast entrants average 9K to 22K plays a day from day 0 | 29K a day | faster than every earlier case except VERITY CITY |

Nothing here is below a threshold we believe in. The speed is the speed of its traffic, and the entry right
after 50,000 says its engagement score was already above the pool's cut. What we cannot see is why the
trending row picked it up at 494 plays; the early gate works on first-day engagement (playbook §11).

## 3. What the player gets (live play, 360x780)

Measured in headless Chromium on an unthrottled connection, so real phones are slower.

| Bucket | What happens | Evidence |
|---|---|---|
| 0 to 10 s | A key-art title screen with one PLAY button is up 3.8 s after opening the page. After PLAY: a loading bar with tips (at least 2 s by its own code), a 3.2 s camera fly-in, then a 4-card tap-through tutorial, first card at 8.0 s after PLAY. First real input is about 10 s after PLAY or later. | `shots/01-title.jpg`, `02-loading.jpg`, `03-tutorial-card.jpg` |
| 10 to 30 s | First-person walk through a grimy park. Goal bar "Collect rubbish 0/12", a hint card, a guide arrow to the next item, one big context button. | `shots/04-collect-start.jpg` |
| 30 to 60 s | Still collecting the 12 items, then a tap on a valve drains the pool: the first large visible change. | README, `play-level.js` log |
| 2 to 5 min | Pressure washing to 85% (the rest finishes itself). Six seconds of spraying one spot moved the bar 2%, so the stage takes minutes of walking and sweeping. Grime wipes off under the jet; the bar never leaves the screen. | `shots/05-wash-spray.jpg`, `06-wash-done.jpg` |
| 5 to 10 min | Repair 10 spots (hold), repaint the slide in one of 6 colours to 85%, turn the water on, cut the ribbon, then a draggable before/after wipe of the whole park. | `shots/08-before-after.jpg` |
| 10 min and more | The park opens: visitors arrive and pay (cash went 400 to 510 in 45 s with no action), a decor catalog (9 items, $20 to $120), 3 upgrades of 3 levels (3,650 in total), a 1 to 5 star rating that raises capacity, a rideable slide, night mode, and a photo mode that shares a framed 2:3 picture. Progress saves at every stage, so a return visit continues the same park. | `shots/07-open-hud.jpg`, `09-open-45s.jpg`, README |

Stages after washing were reached with the game's own stage hook to save time, so those frames show the states,
not real pacing. The total length of the restoration (about 8 to 15 minutes) is INFERRED from the wash rate
and the item counts.

Look and feel (SEEN): the title art is a glossy painted waterpark; in play the park is flat-textured boxes, a
tube slide and simple low-poly visitors. Audio uses sampled washer and ambience loops, and haptics fire on
most actions. It is not the best-looking game in the pool. It ran at 36 to 61 FPS in software rendering.

## 4. Why that scores (INFERRED)

1. **No exit point for the first 8 to 15 minutes.** There are no rounds and no result card. Seven jobs chain
   under one bar, each ends with a toast and the next hint. The median session and the share of sessions over
   300 s, half of the score, come from this structure.
2. **Work with a visible, permanent result.** Every stage changes the whole scene (drained pool, clean tiles,
   fresh paint, water, people). The before/after wipe pays off the whole session in one picture.
3. **A second game after the first.** Finishing does not end it: the tycoon loop, decorating and the upgrade
   list give a reason to stay and to come back to the saved park (the retention term).
4. **Forgiving completion.** Washing and painting auto-finish at 85%, so nobody quits hunting the last pixel.
5. **Shareable output.** Photo mode and the reveal explain a share rate three times the pool median.
6. **A known fantasy in a thin niche.** Power-wash and restoration sims are proven elsewhere and rare here;
   the title names the genre in plain words.

Its start is slow (title, loader, fly-in, four cards) and it still got in. So a fast start alone does not
buy Players' Choice; depth after the first minute does. The slow start is a weakness we should not copy.

## 5. Bucket by bucket against Larisha's games

Her numbers are owner analytics, 7 days, from `../2026-11-29T0525-traffic/report.md` (read 29 Nov 12:26).
Waterpark numbers are from section 3; its session statistics are UNKNOWN.

| Bucket | Waterpark | Draw It Alive | Rub It Away | Soap Carving | Mow Mow Meadow |
|---|---|---|---|---|---|
| 0 to 10 s | title + PLAY, input after about 10 s | first input 2.8 s | 1.9 s | 7.4 s (fixed 29 Nov) | published 29 Nov, no data yet |
| 10 to 30 s | walk, collect, guide arrow | a level done | a picture started | a carve started | |
| 30 to 60 s | first big change (pool drains) | under 30 s exits 22.5% | 23.9% | 24.8% | |
| 2 to 5 min | one long wash job under one bar | median 90 s, p75 194 s | 89 / 179 s | 73 / 143 s | |
| Over 5 min | repair, paint, water, opening, reveal | 13.4% of sessions | 10.7% | 7.6% | |
| 10 min and more | tycoon, decor, upgrades, saved park | album and tasks | gifts | retention kit | |
| Players' Choice | 10 of 40 draws | 0 of 40 | 0 of 40 | 0 of 40 | 0 of 40 (under 50K) |

Her games win the first 10 seconds by a wide margin and lose everything after the second minute: sessions are
short rounds with a card between them, so half the players are gone by 90 s. Draw It Alive and Rub It Away
passed 50,000 plays long ago; the floor was never what kept them out.

## 6. What to apply

1. **Mow Mow Meadow (now, inside its 48-hour window):** make a lawn one continuous job the way this game's
   park is: one always-visible percent bar for the whole meadow, the next area opening without a result card,
   auto-finish at 85%, and a draggable before/after wipe at the end. It is the closest game she has to a
   restoration sim.
2. **Mow Mow Meadow, next round:** an "open" phase after the mowing: visitors or animals arrive in the finished
   meadow, earn coins while the player stays, and a short upgrade list gives the 10-minute goal.
3. **Rub It Away and Soap Carving:** auto-finish at 85% where it is missing, and a before/after wipe on the
   result card with the share button on it. Small, and aimed at the share rate.
4. **Draw It Alive:** one chapter-long progress bar on the HUD across levels (a scene that fills in as levels
   are done), so a level's end is a step and not a stop. This fits the planned new chapter.
5. **Next new game (needs her approved plan):** a first-person restoration sim with a tycoon ending is a proven
   fit for the Players' Choice score, and only a handful exist on the platform. Ours starts in under 3 s
   with no title screen and no tutorial cards.

## Limits

- The game's session lengths, retention, CTR and traffic sources are private. Every statement about them is
  INFERRED from structure, the formula and its place in the pool.
- The crossing time of 50,000 plays is interpolated between two reads 29 hours apart.
- Load and input times come from a desktop-class headless browser with software rendering.
