# Owner playbook "Astrocade Backend, Algoritma Discovery & Playbook Strategi Game" (received 5 Dec 2026, 04:01 WIB)

Larisha uploaded `playbook.md` (verbatim copy) and asked that every thread understand and apply it.

## Two claims in it are wrong (owner correction, 5 Dec 2026, 04:04 WIB)

Her words: "2 hal yang bertentangan itu hoax, aku udah buktiin sendiri kok, yang bener riset kita sebelumnya".
Our earlier `[SEEN]` research wins on both:

| Playbook claim | What holds | Source |
|---|---|---|
| CTR is not counted (sec. 2A.1, "menolak optimasi CTR murni") | Feed CTR is a scored input: gallery `score_feed_ctr_weight: 0.2` (home `score_gallery_ctr_weight: 0`) | `[SEEN: Statsig CFG 338691910, CFG 3478718458, docs/backend-seen-live.md]` |
| Updates of an approved game go live without review (sec. 1, sec. 4 Pillar 3) | Review is not skipped: do not plan around a review bypass; every publish still gets full QA and coordinator review | owner's own test (5 Dec) |

## What applies (labels per `.claude/rules/astrocade-backend-evidence.md`)

The playbook's own `[VERIFIED]` tags are its author's, not our `[SEEN]` captures. Treat its numbers as
`[INFERRED]` unless they already appear in `docs/backend-seen-live.md` or playbook section 0.1.

- Load: playable under 10 s, target under 5 s, at 3000 kbps / 150 ms with cache off, from the Play tap `[INFERRED]`
  (our potato gate is stricter and stays the studio gate).
- First micro-payoff with a haptic in seconds 8-15 `[DESIGN CHOICE]`.
- Never alias `window.lib` (the platform reads `lib.haptics`, `lib.motion`, ... in the code) `[INFERRED]`; our own
  `capabilities.needs` rule stays `[SEEN]`.
- Leaderboard for retry on score games, share card 720x1080 with the PLAY safe band x 79-641 / y 940-1041 `[STUDIO
  RULE]` (already in CLAUDE.md).
- Cover reads the mechanic in 1 second; titles name the physical action (verb + object) `[INFERRED]`.
- Like rate ~1.75% for Players' Choice and the Trending/Players' Choice numbers are third-party tracking `[INFERRED]`.
