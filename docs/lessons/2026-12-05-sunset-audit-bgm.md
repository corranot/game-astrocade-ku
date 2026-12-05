**One-way DPR, shadows never toggled, recorded BGM after the first frame** (Sunset Carnival, 05 Dec 2026).
*Broke:* the adaptive quality stepped DPR down and up mid-play (a visible blur) and switched shadows off mid-play (every
lit shader recompiled, a long hitch); the tier ignored the GPU, so an 8-core budget phone booted mid tier with MSAA;
destroy() freed geometry only (materials, textures, PMREM env and the module-level `KIT_MATS` list grew on every
run()); the share card was 600x900 with the caption inside the PLAY band; boot-fail retry called `location.reload()`
(dead in the sandbox); delayed `setTimeout` callbacks could land on a reset surface. *Worked:* tier from
`WEBGL_debug_renderer_info` before the first compile (low DPR 1.0, mid 1.5, high 2.0), one emergency DPR step after 4 s
under 28 FPS, slow frames shed bloom, then shadow refresh (every 4th, then 6th frame), then ambient motes; full GPU
disposal walk plus `clearKitMats()`; 720x1080 card with the band y 940-1041 clear and a no-image share retry; in-place
retry and WebGL context-loss recovery; a `later()` helper with a generation counter; held tools rumble through
`lib.haptics.start` (refreshed every 4 s, stopped on release, panel, hide); the calliope synth replaced by the
`generate_music` loop fetched after the first frame at `playbackRate` 1. *Rule:* a mid-play quality step never touches
`shadowMap.enabled`/`castShadow`; any delayed callback in a game goes through a generation-guarded helper.
