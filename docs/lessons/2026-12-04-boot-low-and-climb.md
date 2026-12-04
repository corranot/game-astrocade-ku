**On a slow phone, boot low and climb; never start sharp and step down** (Dish, potato perf gate, 4 Dec 2026).
    *Broke:* Dish started at DPR 1.5-2 with MSAA and frequent shadow refreshes and stepped down only after 1.5 s of slow
    frames per tier: 12.8 s to interactive, 53 frame gaps over 100 ms. Software-GL frame time tracked the drawing
    buffer size (DPR 1.5 -> 1 cut the cold load from ~12 s to ~4.5 s); CSS loops and MSAA mattered less. *Fix:* boot on
    the DPR 1 floor tier, climb after 2 s of smooth frames (top steps still wait 8 s), stop decorative CSS loops on low
    tiers, refresh the floor tier's shadow map every 24th frame: interactive 4.4 s, 0 gaps, p95 19.9 ms at 10x.
    *Guard:* the potato perf gate. *Rule:* adaptive quality starts at the cheapest tier and earns its way up.
