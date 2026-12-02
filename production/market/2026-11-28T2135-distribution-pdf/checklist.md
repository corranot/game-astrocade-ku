# Distribution checklist from the owner's PDF (28 Nov 2026)

> [!IMPORTANT]
> **Evidence boundary (owner rule, 2 Dec 2026 — `.claude/rules/astrocade-backend-evidence.md`):** Mandatory Astrocade backend gates live **only** in [`docs/astrocade-distribution-playbook.md`](../../../docs/astrocade-distribution-playbook.md) §0.1 (`[SEEN]`). Any threshold or stage-timing target in this PDF checklist that is not directly `[SEEN]` in §0.1 is `[DESIGN CHOICE]` or `[INFERRED]` — never cite or enforce it as a proven Astrocade backend requirement.

Source: [`bedah-algoritma-strategi-distribusi-astrocade.pdf`](bedah-algoritma-strategi-distribusi-astrocade.pdf)
(9 pages, Indonesian), uploaded by Larisha on 28 Nov 2026 with the words "you must always understand
this". It is a standing rule (CLAUDE.md, Owner Preferences): read and apply this checklist in every
game concept, build, update and publish, together with the
[distribution playbook](../../../docs/astrocade-distribution-playbook.md).

**What the PDF is.** An archive of a chat with an AI assistant about how Astrocade distributes traffic.
The PDF itself says it had no backend access: its sources are the SDK contract (`window.lib`),
Astrocade's public engineering posts and Studio docs, and the creator's own game list (PDF part 4).
The labels below are the PDF's own and are kept as written: **SEEN** (in SDK docs, Studio telemetry
or official posts), **INFERRED** (deduced), **UNKNOWN** (closed backend). A PDF "SEEN" is not one of
our first-hand captures. Where our digs read the live config, the two are compared in
[Conflicts with earlier research](#conflicts-with-earlier-research).

## The model in the PDF

1. **Stage 0, cold start.** A new game has only a title, a 2:3 thumbnail and code. Astrocade runs an AI
   analysis of the code to learn mechanics, genre and audience before anyone plays (SEEN). The indexer
   reads device features from direct `lib.*` calls (INFERRED: a static scan of the publish bundle).
2. **Stage 1, exploration pool.** A test window of 24 to 48 hours. Ranking optimizes depth of
   engagement, not CTR (SEEN). A game that fails to hold players in day 1 to 2 risks delisting from
   the main feed (SEEN).
3. **Stage 2, learned ranker.** Behaviour signals (share of plays over 30 s, conversion to 2 to 5 min,
   10+ min retention) plus the AI understanding feed a ranking model (SEEN). Ranking features decay,
   so a public update triggers a fresh evaluation (SEEN). Two-stage retrieval plus ranker, with retry
   rate as a target (INFERRED).
4. **Stage 3, amplifiers.** Players' Choice, `lib.share`, remix, leaderboards, creator contests and
   spotlight weeks (SEEN). Creator pay needs 100,000 valid plays in 30 days (SEEN).

## Checklist per session bucket

The five buckets are SEEN in the PDF; the failure causes are from its table (part 6.3).

| Bucket | What it tests | Do this | Usual failure |
|---|---|---|---|
| 0 to 10 s | Load and first impression | Download at most 10 s on 3000 kbps / 150 ms, cache off. First frame shows the play object live, no opening menu, no instruction paragraph. Player interacts in under 3 s. A touch-hint animation on the target, gone at first touch. Touch targets at least 96×96 px. No heavy third-party libraries or oversized assets | Slow download, a text-heavy menu |
| 10 to 30 s | Core verb hook | Juice: proportional shake, squash and stretch, motion trails, coloured particles. `lib.haptics.start` for continuous actions, `lib.haptics.play('tap' \| 'thud' \| 'success')` for hits | Stiff controls, flat feedback |
| 30 to 60 s | Significant Play threshold | Stage 1 finishes in 12 to 18 s. Next stage loads in under 1.5 s (under 1 s for a Players' Choice target) with a new look. No long score screen early | Stage 1 too long or hard, slow transitions |
| 2 to 5 min | Fair evaluation window | Difficulty curve, new objects and challenges, a win cycle | Repetitive play |
| 10+ min | Staying power | Leaderboard (`persistent_storage_config` in `game_config.json`) from the first release, progress saved with `lib.saveUserGameState`, a mid-term goal | No leaderboard, progress or goal |

## Checklist for Players' Choice

PDF part 3 and 6.5 (labelled SEEN there; see conflict 1).

- [ ] Time to Fun 5 to 15 s, measured from the Play button, not from the end of loading.
- [ ] No pre-game screen: no separate title screen, intro story or difficulty pick before round 1.
- [ ] Tutorial is a contextual spotlight with a finger animation, no long text.
- [ ] Download at most 10 s on 3000 kbps, 150 ms latency, cache off. Lazy-load: only the hero, stage 1
      objects and core UI before the first frame; backgrounds, extra sounds and later stages after
      stage 1 runs.
- [ ] Full juice and haptics (bucket 10 to 30 s above).
- [ ] Stage 1 under 15 s, level transitions under 1 s.
- [ ] Depth of session in the first 48 hours; a fast patch in the first 12 to 24 hours if an early
      bucket drops.

## Checklist before publish

- [ ] Every bucket row above is met and measured on a throttled phone profile.
- [ ] `lib.*` is called directly: no alias, no wrapper function (SEEN: the SDK docs require it because
      the platform reads device features from those calls).
- [ ] Speed, level count and main settings are in `game_config.json`, and `lib.showGameParameters` is
      called.
- [ ] Leaderboard declared and `lib.saveUserGameState` used, where the target theme row allows a
      leaderboard (conflict 7).
- [ ] `lib.share` fires at the peak moment (a record, a win).
- [ ] No external network calls or unofficial CDNs.
- [ ] Title and thumbnail: see conflicts 5 and 6. The thumbnail advice (2:3, real gameplay, high
      contrast, one focal point, the core action half done) is passed to Larisha; she makes and sets
      every thumbnail.
- [ ] Release timed with a creator contest or spotlight theme when one is open.

## Checklist for the first 48 hours

- [ ] Read Studio Analytics in the first 24 hours, bucket by bucket.
- [ ] Drop at 0 to 10 s: bigger touch targets, faster input response, faster load.
- [ ] Drop at 10 to 30 s or 30 to 60 s: shorter opening level, a mechanic surprise.
- [ ] Bundle every fix found into one update, QA it, publish once (see reconciliation 3).

## UNKNOWN (the PDF's list, parts 1.3 and 6.6)

1. The exact ranker objective: weights of the 30 s+ rate, 2 to 5 min retention, 10+ min time, retry
   rate, replay rate and social signals.
2. The cold-start quota: how many impressions or plays a new game gets before scale-up or delisting.
3. The weight of social signals (remixes, `lib.share` taps, leaderboard activity) against play time.
4. The invalid-play rules behind the 100,000 valid plays in 30 days.
5. The creator prior: how followers or past hits change a new game's exploration pool.

Our digs answer part of 1 and 2 for the gallery and Players' Choice (playbook §0, §1.2, §11.2); the
logged-in feed model stays UNKNOWN.

## Reconciliation with the owner's standing rules

These three readings are the coordinator's interpretation, not Larisha's words.

1. **"Zero-text first frame"** means no opening menu and no long instruction paragraph. The rule
   "Everything has a text label" still holds: every element keeps its short 1 to 3 word label and the
   FTUE keeps its one-sentence hints.
2. **"Auto-next stage"** does not undo the Rub It Away decision of 26 Nov (no auto-next). It is a
   default for new games, not a change to a decided game.
3. **"An update to an approved game goes live with no review"** (PDF 6.4) is not verified. Larisha's
   rule stands: every publish waits for Astrocade's manual review, and a game is published once per
   round. So "patch fast in 12 to 24 hours" means one bundled update, not several.

## Conflicts with earlier research

Where a number differs, the first-hand config capture in the playbook wins until a new dig says
otherwise. The PDF's stricter targets are still good build targets.

| # | PDF | Our earlier research | Use |
|---|---|---|---|
| 1 | Players' Choice is for new, fast-rising games that meet TTF 5 to 15 s and a 10 s download | Config read 26 and 27 Nov (playbook §11.2, §12): at least 50,000 plays, score = 15 × retention + 10 × share of sessions over 300 s + 0.033 × p50 + 0.01 × p75. No TTF or download term seen; a 175-day-old game was in the pool | Treat TTF and download as build targets that raise p50. Entry still needs 50,000 plays, retention and 5-minute sessions |
| 2 | Significant Play is 30 to 60 s; pass 30 s to survive | Dead-game gate: median session under 40 s at about 200 plays. Gallery counts 90 s as significant. Creator analytics and pay use 30 s (playbook §1.2) | Aim past 40 s median, then 90 s |
| 3 | Delisting risk after 1 to 2 days | The gate is counted in plays (about 200), which usually falls in day 1 (playbook §0) | Same event; use the play count |
| 4 | CTR is rejected as a ranking metric | Gallery score includes feed CTR at weight 0.2 next to p50 and significant-play rate at 1 (playbook §1.1) | CTR counts a little; depth counts five times more |
| 5 | Title formula "Hook: Genre / Sensation", for example "Mow Mow Meadow: Satisfying Grass Cut" | Fastest feed quarter has a median title of 14 characters; 2 to 3 words advised (playbook §2.3) | Open. Keep short titles until a test says otherwise |
| 6 | `lib.share` with a 720×1080 canvas, PLAY area x 79 to 641, y 940 to 1041 kept clear | Owner rule of 26 Nov: pass no `image`, the card shows the live thumbnail (playbook §5.1) | Owner rule wins. The canvas spec applies only when Larisha asks for a custom card |
| 7 | Leaderboard in every game from the first release | A leaderboard, score or levels moves a game out of the Toys row (playbook §3.1), where Larisha's top games sit | Add one only where the target row allows it |
| 8 | Haptics on every action | Haptics do nothing on mobile web (playbook §8, item 16) | Add haptics, never rely on them; keep them optional |
| 9 | Player interacts in under 3 s | Playbook §10: act within 1 s of the first frame; CLAUDE.md: first frame in about 2 s | The stricter house numbers stay |
| 10 | Every update triggers re-evaluation (feature decay) | Update boost halves every 3 days and applies only to games up to 30 days old (playbook §1.2, §4.2) | Updates help young games; older games get no boost from the config we read |

Not checked by us: 140 million plays a month, 75,000 creators, the 3000 kbps / 150 ms test profile,
and the 96×96 px touch target (INFERRED by us: 96 px in the 720×1280 frame is 48 px on a 360-wide
phone).
