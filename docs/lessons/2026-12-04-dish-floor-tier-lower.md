**The lowest quality tier must actually be lower** (Dish Stack Frenzy recheck, 4 Dec 2026). *Broke:* the guarded
    perf gate read 10.8 fps at 4x CPU; the adaptive monitor had stepped down to its last tier, but that tier still ran
    DPR 1.5 and shadows every 4th frame, so "stepping down" had no room left. *Fix:* a floor tier (DPR 1, shadow map
    every 8th frame), and a step up from a lower tier restores the low-tier cadence: 19.4 fps, p50 3.2 ms, PASS.
    *Rule:* the adaptive ladder ends at a tier that is cheap enough for the slowest phone; read the tier the gate ended
    on, not only the verdict.
