# Reel & Hatch potato round (4 Dec 2026)

Build: branch `claude/project-thread-hms87s`, game code 8ab7f4b + title logo spacing (this commit).

| Check | Result |
|---|---|
| Potato perf (10x, 360x780 DPR 2, Slow 4G), r3 on 8ab7f4b | FAIL: play p50 20.6 / p95 32.6 ms (was 25 / 55.6 before the round), 2 gaps > 100 ms (was 5+), first 3D frame 8.4 s (was 11.5 s), interactive not reached; host 1.24x slow |
| joystick, panel, findings | PASS |
| FTUE | 3/3 PASS |
| ui-lint | 0 FAIL, 0 WARN (after the logo fix; before: 1 FAIL, title line 2 bounced into line 1 in vi) |
| touch | held-640 3/3, reuse-780 3/3, plain, stuck, hop-cut guard: all ok |

What is left for the potato is structural: the title-scene build (~5 s at 10x) and a render + sim floor of ~20 ms
per frame at 10x. See `docs/lessons/2026-12-04-reel-tag-tick-spikes.md`.
