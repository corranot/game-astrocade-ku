# Fix It Doodle: Pet Rescue — pre-publish touch audit (3 Dec 2026)

Game 01M8RFB452KEYRZKG8FV9AAENM (private). Audited draft 01M8TKJ5SAR99XVDGFTX6S875S (= repo), then fixed.
New current draft: **01M8WWG3XMJXVS9QM32MXZ0D32** (list_versions: is_current_draft true; pulled back, all 10 files identical to the audited upload set).

## Old draft
- plain, stuck, held: pass (33 steps). reuse (new mode: no lift, same pointer id): FAIL, a finished line was never judged without a lift; 12/33 checks failed, chapter 1 never reached its wall. Shots: old-draft/.
- 2x review: unnamed ghost-building dashed line at the My Town edge crossing friends; plain yellow notification dot on My Town (picture of the day).

## Fixes (PR 570)
1. A fitted line still for 450 ms (stillJudgeMs) is judged as if lifted.
2. Ghost building outline only drawn with its name.
3. Dot replaced by a small gold star.

## New draft, all at 360x780 real CDP touch
| Check | Result |
|---|---|
| plain / stuck / held / reuse | PASS, 33 steps each, 0 issues (FTUE, every HUD button, book, language, town, wall, Next, chapter 2) |
| feed 720x1280 scaled | PASS |
| blur mid-stroke + hidden/visible | PASS |
| save/resume (save-check, playtest 4g) | PASS |
| leaderboard (growing star total) / share | PASS |
| playtest.js (rules, 4x CPU frame time) | PASS |
| retain-shots 8 languages x 4 shapes | 217 checks ok (2 stale assertions updated) |
| bundle test | 0 fails, start 0.6 s, 60 fps, no device features |
| SEEN gates, ci-checks, capabilities | ok, no capabilities key |
