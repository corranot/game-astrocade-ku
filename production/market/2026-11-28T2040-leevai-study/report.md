# Leevai study: why players stay so long in the newest games

Date: 2026-11-28, 20:40 to 22:10 UTC. Requested by Larisha. Observed as a guest; nothing was liked, commented,
remixed or sent.

Marks used below: **SEEN** = a number from the Astrocade API, text read from the live game, or a retained
screenshot. **INFERRED** = our reasoning from seen facts. **UNKNOWN** = not observable.

## 0. Method and limits (read first)

- Account found as **Leevai** (the handle Larisha wrote, capital L). Profile API:
  `/v3/games?view=profile&username=Leevai` with guest headers (`authorization: guest-<uuid>`).
- **Play time is not public.** No API or page gives a median session for someone else's game. The measured proxy
  is membership of the **Players' Choice** pool, whose score is `15 x retention + 10 x share of sessions over 300 s
  + 0.033 x p50 + 0.01 x p75`, minimum 50,000 plays (playbook §11.2). A game in that pool has long sessions by
  Astrocade's own measurement.
- **The game logic is encoded by the creator and we did not decode it.** Each game is one HTML page whose logic
  sits in `application/x-egg-code` blocks behind a loader with an integrity check and an anti-debugger timer, under
  a "Proprietary, not licensed for copying" notice. We respected that. Evidence comes only from the plain parts of
  the page (markup, CSS, loading tips, README, config) and from live play (text on screen, a clock, screenshots).
  One worker unpacked the blocks before this rule reached it; it deleted the output and used nothing from it.
- Live play ran in a headless browser with software GL, 2 to 10 times slower than a phone. Meta screens (shop,
  daily, wheel, tasks) were opened and read in every game. A full round with its result card was reached in Floor
  is Lava, Pillar Bricks Wars, Sneaky Students and Food Platter Sorting; a boss fight in Gym Giants; the paid
  tutorial in Protein Smash. Zombies vs Humans with Guns reached only the title, the shop and the round intro.
- Proof: 29 full-size phone-portrait screenshots in `shots/`, raw API data and logs in `raw/`.

## 1. The answer in eight points

1. **A round never ends the session.** Death offers Revive, Watch or Skip (Floor is Lava,
   `shots/lava-04-death-revive-watch.jpg`); the result card has one big NEXT or AGAIN and an auto-advance bar that
   starts the next round by itself (`shots/lava-05-result-next-shop.jpg`); Pillar Bricks Wars adds WATCH to
   spectate the same round; in Zombies vs Humans with Guns an infected player keeps playing as a zombie class.
   SEEN.
2. **A fake party server.** Rivals are bots with friendly generated names (Noodle Kazoo, Giggly Mango, WobbleWolf),
   so a match of 7 to 11 "players" starts at once with no lobby wait. Floor is Lava has a walkable 3D lobby with an
   11 s room vote between rounds. SEEN.
3. **A shop sized for many sittings, with a first buy inside the first sitting.** Floor is Lava: gadgets 310 to
   4,160 coins and outfits 155 to 26,200, about 56,700 coins in all. Zombies with Guns: about 15,850 coins of
   one-time unlocks. Protein Smash: 6 upgrades x 6 levels at 103, 268, 563 and up; the first run left 443 coins,
   enough for four level-1 buys. SEEN.
4. **A "return kit" repeated on the title, the pause card and the result card**, each button with a notification
   dot: a gift box that fills by play time (about every minute, 5 steps), a prize spinner (one free spin, then a
   clock), a daily strip of 6 to 8 days ending in an outfit, and two to four tasks, one pinned on the HUD. SEEN in
   Floor is Lava and Pillar Bricks Wars.
5. **Something good every few seconds inside the round.** Pillar Bricks Wars gives a gift every 4 s with a filling
   ring on the HUD; Protein Smash pops a comic word and points on every hit (+26 to +720) with a combo multiplier;
   Food Platter Sorting opens a cookbook entry on every piece placed. SEEN.
6. **Onboarding that is already play.** The loading screen is a tap toy with rotating one-line tips in 11 to 14
   languages; tutorials advance on the real action; Protein Smash pays for its tutorial (8 steps x 19 coins, then
   +212) and holds the army back until it ends; Neon Bikes.io runs its tutorial in an empty arena and starts the
   real match with the player ranked first. SEEN.
7. **Scores only go up.** The leaderboard ranks lifetime coins (Floor is Lava), total wins (Pillar Bricks Wars)
   or the sum of best grades (Sneaky Students), so every extra round counts and a bad round costs nothing. SEEN
   (README and live boards).
8. **A familiar fantasy for the platform's audience.** Blocky toy-figure avatars and the party-game formats that
   audience already knows (the floor is lava, pillar brawl, infection, rampage, gym growth). The creator's own
   avatar is the default hero in every game. SEEN. That this is what lifts click-through is INFERRED.

What we cannot claim: the real median minutes per game (UNKNOWN), and which single mechanic matters most (the
sample is 12 recent games; see §4.3).

## 2. The account (SEEN, profile API, 28 Nov 20:40 UTC)

- 33 public games, 22,941,488 total plays (`ownerTotalPlays`; the public games sum to 17,553,895), 2,822
  followers. Every game has remix disabled, and 30 of the 33 have a leaderboard (all of the newest 16).
- **Twelve games in the last 19 days**: a new game about every 1.3 days (median gap).
- **Players' Choice** (40 fresh guest draws, 28 Nov 20:42 UTC, 102 distinct games seen): 7 Leevai games are in
  the pool, the third most of any creator (CrazyHaribo 10, Voxels 9). Draw counts out of 40, with the 27 Nov
  sample out of 140 in brackets: Punch and Rob a Car 13 (37), Protein Smash 9 (22), Floor is Lava 6 (27),
  Zombies vs Humans with Guns 5 (31), Ride a Dino 4 (7), ZOMBIES VS HUMANS 2 (9), PICKAXE SWING MASTER 1 (7).

| Published | Game | Plays | Plays/day | Likes/1K | Shares/1K | Comments | Players' Choice |
|---|---|---:|---:|---:|---:|---:|---|
| 27 Nov | Food Platter Sorting | 729 | 608 | 16.5 | 16.5 | 4 | under 50K |
| 26 Nov | Pillar Bricks Wars | 42,214 | 16,788 | 9.7 | 3.7 | 11 | under 50K |
| 23 Nov | Floor is Lava! | 127,803 | 23,404 | 16.5 | 11.2 | 53 | **yes** |
| 19 Nov | Sneaky Students Exam Snapshot | 183,703 | 20,523 | 19.1 | 5.2 | 85 | not seen |
| 18 Nov | Protein Smash: Meathead vs Everything | 190,683 | 18,657 | 14.3 | 3.7 | 37 | **yes** |
| 17 Nov | Gym Giants | 152,100 | 13,359 | 22.1 | 25.8 | 82 | not seen |
| 15 Nov | Neon Bikes.io | 66,097 | 5,004 | 19.7 | 22.4 | 35 | not seen |
| 14 Nov | 10,000 Dino Runner | 10,561 | 731 | 18.3 | 6.0 | 12 | under 50K |
| 13 Nov | 67 Ragdoll Dummies Executions | 23,592 | 1,489 | 15.4 | 13.6 | 6 | under 50K |
| 12 Nov | Christmas Toy Factory Tycoon | 4,486 | 277 | 19.2 | 3.3 | 9 | under 50K |
| 10 Nov | Zombies vs Humans with Guns | 427,621 | 23,384 | 20.5 | 5.7 | 269 | **yes** |
| 9 Nov | Frost Titan | 40,741 | 2,152 | 22.4 | 4.5 | 57 | under 50K |
| 4 Nov | Leevai's Slime Studio | 195,052 | 8,117 | 18.3 | 20.1 | 160 | not seen |
| 29 Oct | Punch and Rob a Car | 395,369 | 13,068 | 21.3 | 20.0 | 225 | **yes** |
| 26 Oct | DRIFT LEGEND | 121,416 | 3,645 | 21.3 | 3.6 | 63 | not seen |
| 23 Oct | Ride a Dino | 570,225 | 15,740 | 17.5 | 24.4 | 447 | **yes** |
| 17 Oct | ZOMBIES VS HUMANS | 772,957 | 18,058 | 19.7 | 5.2 | 1,031 | **yes** |
| 14 Sep | EVO.io | 102,435 | 1,366 | 14.9 | 23.3 | 93 | not seen |
| 6 Sep | PICKAXE SWING MASTER | 1,459,881 | 17,576 | 19.9 | 28.3 | 2,694 | **yes** |
| 20 Jul | ULTIMATE Minecraft Lite | 674,890 | 5,139 | 16.9 | 9.1 | 468 | not seen |
| 2 Jul | EMOJI GUESS | 215,619 | 1,444 | 14.6 | 30.4 | 194 | not seen |
| 20 Jun | Schoolboard Tic-Tac-Toe | 75,168 | 467 | 15.6 | 6.1 | 135 | not seen |
| 20 Jun | BARBIE Styling Studio | 2,154,620 | 13,355 | 18.4 | 12.9 | 2,900 | not seen |
| 12 Jun | Girls PUZZLE | 780,298 | 4,613 | 19.7 | 5.4 | 2,814 | not seen |
| 8 Jun | BLOCKY SNIPER HUNTER | 3,520,892 | 20,327 | 11.6 | 11.6 | 2,563 | not seen |
| 5 Jun | KIDS Memory Match MANIA | 44,170 | 251 | 11.4 | 46.0 | 34 | under 50K |
| 2 Jun | ULTIMATE CAKE FROSTING | 236,781 | 1,321 | 12.0 | 14.6 | 319 | not seen |
| 28 May | EvoBladeWars.io | 1,000,229 | 5,427 | 12.6 | 34.7 | 610 | not seen |
| 22 Apr | Knife Collector IDLE | 634,826 | 2,885 | 13.5 | 27.8 | 1,406 | not seen |
| 21 Apr | ULTIMATE POWERWASH | 221,843 | 1,002 | 7.8 | 12.1 | 205 | not seen |
| 31 Mar | GARDENING MASTER | 238,041 | 983 | 10.3 | 20.4 | 498 | not seen |
| 27 Mar | Naruto: Merge Heroes | 1,217,370 | 4,949 | 15.5 | 16.0 | 1,487 | not seen |
| 13 Mar | Dragon Ball: Merge Heroes | 1,651,483 | 6,336 | 8.7 | 18.4 | 1,557 | not seen |

Plays/day is lifetime plays divided by age (a proxy; daily plays are not exposed). "Not seen" means not in 40
draws on 28 Nov nor in 140 draws on 27 Nov; the pool is re-drawn often, so a rare member can be missed.

Leaderboard tops (SEEN, public board API): Floor is Lava 94,568 lifetime coins (10th place 41,162); Protein Smash
best score 11,021,687 (our first run: 5,105); Zombies with Guns 105,109; Gym Giants 34,667; Pillar Bricks Wars 26
round wins in 2.5 days; Sneaky Students: the whole top 10 at the 1,200 cap; Food Platter Sorting 355.

## 3. Game by game

### 3.1 Floor is Lava! (in Players' Choice)

Vote for a room, climb furniture before the lava rises, bonk rivals with a pillow, last one standing.

- **Start**: loading scene with a tappable pillow and tips; title is the live 3D world with PLAY, SHOP and four
  small buttons (`shots/lava-01-title.jpg`). One tap to a walkable lobby: "PICK A ROOM" (Toy Room or Bedroom), an
  11 s vote, 11 kids with name tags (`shots/lava-02-lobby-vote.jpg`). SEEN.
- **Round** (`shots/lava-03-round.jpg`): HUD with coins, level bar, lava height, "11/11" alive, hearts, a height
  rail with the lava and rivals marked. Shouts "Up the books!", "FEET UP!", "GLUG GLUG!". SEEN.
- **Death**: "TOO HOT!" with Revive (x2 free at the start), WATCH and SKIP. SEEN.
- **Result** (`shots/lava-05-result-next-shop.jpg`): place 11/11, stars, **+4 coins and +37 XP even for last
  place**, a bar toward the next shop item with the number 306 beside it, NEXT and SHOP, and an auto-advance bar. We did not
  tap; the game returned to the lobby vote by itself. SEEN.
- **Economy** (read from the live shop): gadgets 310, 730, 1,250, 1,740, 2,140, 2,700, 4,160 (13,030; each adds a
  movement verb, 2 slots); outfits 155, 325, 780, 1,650, 3,880, 10,700, 26,200; consumables Juice 26, Big Juice
  58, Second Go 145. SEEN.
- **Return kit**: Gift Box +30 coins after 0:59, 5 steps, countdown on the button; Prize Spinner with one free
  spin then about 10 min; Daily Treats 8 days (+40, +2 juice, +70, +1 revive, +110, +2 big juice, +160, Team
  Jacket); two daily tasks (77 and 168 coins) and two jobs (38 each), one pinned on the HUD
  (`shots/lava-07-daily-jobs.jpg`, `shots/lava-08-spinner.jpg`). SEEN.
- **Leaderboard**: lifetime coins (README). SEEN.
- Weak: 16 shader programs compiled before the title; items are icon-only.

### 3.2 Zombies vs Humans with Guns (in Players' Choice, the biggest recent hit)

Build a fort with your crew by day, hold it with guns at night; infected players become zombies.

- One tap to play; the title is the live harbor with an idle crowd (`shots/zombies-01-title.jpg`). SEEN.
- Three phases on one clock (day, night, horde), a live Humans vs Zombies counter starting 10 v 0, free blocks
  every round (40 wood, 24 stone, 4 glass). SEEN (HUD and markup).
- **Role flip instead of death**: the shop sells eight zombie classes, each with a two-to-four-word power
  ("freezes humans", "rockets break forts"), so losing as a human starts a second way to play
  (`shots/zombies-03-shop-zombie-classes.jpg`). SEEN.
- **Shop, one currency, four tabs** (`shots/zombies-02-shop-guns.jpg`): guns Glock free, Deagle 300, Shotgun 650,
  P90 900, M4A1-S 1,200, AK-47 1,500; the MAIN gun slot starts empty; zombie classes 250 to 1,500; 16 skins 150
  to 800; blocks 400 and 800. About 15,850 coins in all. SEEN.
- A free-gift chip on the HUD counts down from 5:00 of play. SEEN. Payout UNKNOWN.
- Not found: daily strip, tasks, wheel. Coins per round UNKNOWN.
- Players ask for more in the comments (SEEN): "Please add new maps", "add melee weapons", "Add first person".

### 3.3 Protein Smash: Meathead vs Everything (in Players' Choice)

A city rampage: punch buildings, throw cars, outrun the army, upgrade between runs.

- **Paid tutorial** (`shots/protein-01-paid-tutorial.jpg`): 8 real-action steps with a card that names the action
  in words ("GRAB! Now THROW!"), a hand on the right button, 19 coins per step, then "+212". No army until it
  ends. In our slow run the score still climbed inside the tutorial (812 to 2,077) with comic words on every hit.
  SEEN.
- **No timer**: the run ends when the army wins. A five-star alert escalates soldiers, trucks, tanks and
  helicopters; the first star lit at about 5,000 points. Smashing heals; a combo multiplier (x1 to x4 seen) and a
  MEGA meter reward staying aggressive. SEEN.
- **Shop** (`shots/protein-02-shop.jpg`): 6 upgrades x 6 levels (36 buys), 103, 268, 563 for levels 1 to 3, each
  with its exact effect in words ("Coins +32% to +48%"). First run: 443 coins. A dot lights on SHOP when
  something is affordable; SHOP sits on the title and the result card. SEEN.
- A mission card with progress and a coin reward stays on the HUD ("DESTROY 2 armored trucks", 57 coins). SEEN.
- Not found: daily, wheel, cosmetics, share button.

### 3.4 Pillar Bricks Wars (2.5 days old, 16.8K plays/day)

Seven players on pillars over clouds; catch gifts, lay brick bridges, push rivals off.

- Two taps to a 4-count; a hand points at the BRICK button; walking alone does not fall off the pillar. SEEN
  (the edge guard is INFERRED).
- **A gift every 4 s** with a filling ring (+5, +3, +2 bricks and an item within 10 s); "Out of bricks" makes the
  ring the pace of the round. Round clock about 4:50 (`shots/pillar-01-round.jpg`). SEEN.
- **Result** (`shots/pillar-02-result-again-watch.jpg`): place 7/7, empty stars, AGAIN and WATCH, then Home,
  Looks, Gift, Wheel and Daily with dots. SEEN.
- **No coins and no shop.** Rewards are bricks and toys in a bag for the next round. Looks unlock at 1, 3, 6,
  10, 16 and 25 lifetime wins (`shots/pillar-03-looks-by-wins.jpg`). Gift Box by play time (0:58, 5 steps,
  `shots/pillar-04-gift-box.jpg`), 6-day daily strip, two daily jobs ("Rounds played 0/3", "Bricks laid 0/21"),
  one free spin. SEEN.
- Leaderboard: total round wins. SEEN.

### 3.5 Gym Giants (25.8 shares per 1,000 plays)

Lane runner that ends in a boxing match against a giant.

- One growth number on the HUD: might 10 "SPROUT", then "GYM RAT" at 85 and "PUMPED" at 159 in the first run,
  with a bar to the next rank (`shots/gym-01-boss-fight.jpg`). Named bosses ("Massive Meatball", "Massive
  Squats") with a health bar; a new zone "Pro Gym" at 336 m. SEEN.
- **GYM**: 5 upgrades x 10 levels, first prices 40 to 80 (`shots/gym-02-upgrades.jpg`). **TASKS**: three paying
  130 in total, 1.5 times the first two upgrades. **MOVES**: 11 finishers x 3 stars, the next lock showing its
  goal and a bar (3 knockouts, 1,000 m, 2 bosses, 15 knockouts, 20 finishers, 28 knockouts;
  `shots/gym-03-moves-book.jpg`). **LOOKS**: 11 items 200 to 700 plus 3 earn-only gold items. SEEN.
- Why the shares are high: UNKNOWN. No share button on any screen reached. INFERRED: the skinny-to-giant joke
  and the brag numbers (rank, boss name) make the host's own share button attractive.
- Note: at 360x780 a beige strip covered the right edge of the 3D view in our run (`gym-01`); it may be a
  headless artifact.

### 3.6 Neon Bikes.io (5.0K plays/day, not in Players' Choice)

Territory game on light bikes: close loops to claim turf, cut rivals' walls.

- Tutorial in three action steps in an empty arena with the HUD hidden ("Draw a box of light!", "ZAP its light
  wall!", "Zapped! Now for real!"), then about nine named bots appear and the player is ranked first. SEEN.
- Live top 3 plus "YOU", turf %, minimap (`shots/neon-01-match.jpg`). SEEN.
- **One gacha, one collection**: Glow Pod 52 coins with printed odds 54 / 38 / 7.5 / 0.564%; garage of 83 rides,
  all visible, named and padlocked, "1 / 83"; "52 more coins" shown when short
  (`shots/neon-02-glow-pod-odds.jpg`, `shots/neon-03-garage-83.jpg`). SEEN. At those odds a top-tier ride takes
  about 177 pods (INFERRED arithmetic).
- No daily, gift timer or tasks; one arena. A guest sees "Ranks are offline".

### 3.7 Sneaky Students Exam Snapshot (20.5K plays/day, not seen in Players' Choice)

Raise a phone while the teacher looks away, scan the answers, mark your sheet from memory.

- **A 12-exam ladder on one report card**, exams 2 to 12 padlocked, "0/12" on the title
  (`shots/sneaky-03-report-card.jpg`). Exam 1 is 110 s, 11 questions x 5 choices, hand in at any time. SEEN.
- The answer key is re-rolled every attempt (two runs, two keys). SEEN.
- **The fail card shows the right answers beside yours** with one big AGAIN (`shots/sneaky-02-fail-card.jpg`).
  Score is the sum of best grades, so a retry can only help. SEEN.
- Verbs arrive one per exam (two of five buttons hidden in exam 1). One hint line changes with the real action
  ("PHONE UP", "FRAME THE PAGE"). SEEN.
- **No economy at all.** The top 10 is tied at the 1,200 cap after nine days. SEEN.
- Comments (SEEN): "how do you play it???" (twice), "Wt to dooo", "IM LOSING EVERY TIME". The icon-first hints
  leave part of the audience lost.

### 3.8 Food Platter Sorting (1 day old, 729 plays)

Drag each food into its outline; no timer, no fail.

- One tap to play; the real level sits behind the title and play starts about 0.6 s after PLAY. A hand on the
  piece and a glowing outline teach it (`shots/food-01-play.jpg`). SEEN.
- **Every piece placed opens a cookbook entry**: 208 entries over 9 cuisines, shown as "?" silhouettes with
  per-cuisine counts and red "new" dots (`shots/food-03-cookbook.jpg`). SEEN.
- 19 platters in a world tour, then an endless "Chef's Mix". Win screen: one NEXT button and a one-line food fact
  (`shots/food-02-win.jpg`). 14 languages, a "Slow & cosy" toggle. SEEN.
- No currency, shop or daily. Too young to judge by numbers.

## 4. Patterns across the games

### 4.1 What is always there (SEEN in all eight)

- One HTML page of 200 to 630 KB, three.js r147 from a CDN, **no asset files**: models, textures, icons and sound
  are made in code. Quality "auto".
- A loading scene drawn in CSS that paints at once, with a tap toy, rotating tips that name the verbs, a bar fed
  by real milestones and PLAY shown only when ready (12 s fallback). 14 to 21 shader programs are compiled behind
  it, so the first round does not stutter.
- The title is the live 3D world with the hero in front, one big PLAY and at most five small buttons.
- 11 to 14 languages including right-to-left.
- The creator's avatar as the default hero; thick-outlined sticker UI with one button shape; comic words on hits.
- A leaderboard on a number that grows, and remix disabled.
- Only one chat message per game on the platform ("use this as our thumbnail"): the games are built outside the
  Astrocade chat and uploaded complete. A page comment in Pillar Bricks Wars names a shared "daily template",
  and the same return-kit buttons appear in two games: the meta layer is a reused kit (INFERRED), which is how a
  game ships every 1.3 days.

### 4.2 What changed from the old games to the new (SEEN)

- Older hits lean on borrowed names (Dragon Ball, Naruto, Barbie, Minecraft) and 13 of the 21 older games are
  remixes. **None of the newest 12 is a remix or uses a borrowed name.**
- The newest games are original 3D party or action games with a meta layer; the median likes per 1,000 plays rose
  from 15.5 to 19.1.
- The return kit is the newest addition: full in Floor is Lava (23 Nov) and Pillar Bricks Wars (26 Nov), partial
  in Zombies with Guns (10 Nov, gift timer only), absent in Neon Bikes.io (15 Nov) and Sneaky Students (19 Nov).

### 4.3 How the mechanics line up with the numbers (INFERRED, small sample)

- The three recent games in Players' Choice (Floor is Lava, Protein Smash, Zombies with Guns) share four things:
  rounds with no hard stop, a coin shop far larger than one sitting, a first purchase in the first sitting, and a
  shop button on the result card.
- Sneaky Students has as many plays per day but no economy and a 20-to-40-minute ceiling; it was not seen in the
  pool. Neon Bikes.io has one gacha and no timed or daily reward; it has a quarter of the plays per day and was
  not seen in the pool.
- A meta layer does not save a weak hook: Christmas Toy Factory Tycoon and 10,000 Dino Runner have shop and
  level words in their pages and stopped at 4.5K and 10.6K plays.
- So the order is: a hook the audience recognises, then a round that keeps going, then the economy and the kit.

## 5. Compared with our games

| Topic | Leevai's newest games | Ours today |
|---|---|---|
| Traffic | 13K to 23K plays/day per hit, 7 games in Players' Choice | Draw It Alive 29.8K, Soap Carving 24.6K, Rub It Away 12.4K on 27 Nov; none in Players' Choice |
| Session shape | Rounds chain by themselves; death is soft | One-finger toys end at a picture; the next step needs a decision |
| Economy | 5,000 to 57,000 coins of goals, first buy in sitting one | Mow Mow Meadow: 3 upgrades x 10 levels, gifts 300 to 1,500; the 2D toys have collections, little to spend on |
| Return kit | Play-time gift, daily strip, tasks, spinner, with dots | Mow Mow Meadow: Garden of the Day; no play-time gift, no pinned task, no daily strip |
| Leaderboard | A lifetime number | Mow Mow Meadow: lifetime m2 (same idea) |
| Words | Icon-first; players ask "how do you play it???" | Text on every control (our rule): an edge |
| Load | 14 to 21 shader programs and two CDNs before PLAY | 2 s first-frame rule, vendored libraries: an edge |
| Rivals | Named bots everywhere | None |

## 6. Recommendations, in priority order

All are mechanics, not code. Nothing here needs a new game plan except item 8.

**For Mow Mow Meadow, inside its one publish:**

1. **Result card ("receipt") that chains.** One big NEXT, a workshop button with a dot when an upgrade is
   affordable, a bar "coins to the next upgrade" with the number, and an auto-advance bar of about 5 s that
   drives Buzzy to the next garden unless the player taps. Evidence: `lava-05`.
2. **Play-time gift box.** A labelled button with a countdown; the first gift at 60 s of play, a 5-step ladder
   (coins, coins, a paint, coins, a hat), shown on the HUD and the receipt. Evidence: `pillar-04`, Floor is Lava
   0:59, Zombies with Guns 5:00.
3. **Two jobs, one pinned on the HUD** with a bar and words ("Mow 300 m2", "Collect 5 bales"), paying together
   about 1.5 times the next upgrade. Evidence: `lava-07`, Gym Giants tasks 130 against 90.
4. **Daily strip of 7 days** ending in a look for Nilo, next to the Garden of the Day. Evidence: `lava-07`.
5. **Loading scene as a toy**: tappable Buzzy, three-word tips with text, PLAY only when ready. Keep the 2 s
   first-frame target; do not copy the long shader wait.
6. **Pay the tutorial.** A few coins per spotlight step and a bonus at the end, so the first upgrade is bought
   before minute two. Evidence: `protein-01`.

**For Draw It Alive, Soap Carving and Rub It Away, in each game's next single publish:**

7. **The whole collection visible and locked from the first minute** ("12 / 208" style count, silhouettes, "new"
   dots), one entry per finished action, plus the play-time gift and the 7-day strip, and a win screen with a
   single NEXT that advances by itself. Evidence: `food-03`, `neon-03`. This gives Rub It Away the return reason
   and the 5-minute loop the Players' Choice dig asked for.

**For the next new game (needs the full plan and approval first):**

8. **A party round with friendly named bots, a lobby vote, soft death (revive, watch, skip) and a lifetime
   score**, on a fantasy the platform's audience already plays, drawn in our own style with our text labels and
   our fast load. Own characters and names only.

**Do not copy:** borrowed names, the creator's code or look, icon-only controls, a gacha with odds under 1% for
a kids' game, and the heavy load before PLAY.

## 7. Measured and inferred

**Measured (SEEN):** every number in §2; all prices, rewards, timers and texts in §3 that carry a screenshot or
"SEEN"; Players' Choice membership; leaderboard tops; comments; file sizes, engine version, languages.

**Inferred:** that Players' Choice membership means long median sessions for these exact games (from the score
formula); first-sitting lengths (10 to 20 min per game); that the return kit is a shared template; that the
familiar avatar style lifts click-through; the ranking of causes in §4.3; why Gym Giants is shared so much.

**Unknown:** real median play time per game; coins per round in Zombies with Guns, Gym Giants and Neon Bikes.io;
bot difficulty tuning; storage keys and `lib` calls; any in-game share prompt; how the games are produced.

## 8. Files

- `raw/creator-games.json`: 33 public games with plays, likes, shares, dates.
- `raw/players-choice-40-draws.json`: 40 guest draws of the Players' Choice row, 28 Nov 20:42 UTC.
- `raw/api/lb_*.json`, `raw/api/cm_*.json`: public leaderboards and comments.
- `raw/analysis-*.md`: two per-game worker notes; `raw/*-round.log`: text read from the live rounds.
- `raw/play-lib.js`, `raw/round.js`: the guest playtest helper at 360x780.
- `shots/*.jpg`: 29 screenshots, 720x1560 (two are 360x780).
