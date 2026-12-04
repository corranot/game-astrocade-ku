**Find what the slow frames do before cutting: MSAA, anisotropy and a late shadow compile** (Dish Stack Frenzy, potato
perf gate, 4 Dec 2026).
*Broke:* Dish failed the potato gate 3/3 at its DPR 1 floor (p95 27-32 ms, 9-11 frame gaps over 100 ms, one 7.6 s
interactive). Probes showed three causes: context MSAA (`antialias: true`, about a fifth of each software-GL frame and
impossible to drop without a new context), 4x anisotropic filtering on every canvas texture (about a fifth more), and
5 shadow-depth shaders compiled mid-play at the first shadow refresh after the tray was dealt (frame 24, ~2 s in).
*Worked:* context without MSAA; every tier draws into one offscreen target (4x MSAA above the floor, none on it, light
FXAA in the blit, same scene shaders on every tier); anisotropy 1 on the floor tier, 4 above; floor DPR 0.75; one
extra shadow refresh on frame 2 so the depth shaders compile at boot. *Rule:* before cutting quality, probe the slow
frames (renderer.info.programs before/after, shadow flag, render ms, per-texture filtering); a tier that must shed
MSAA renders through a target; every caster's depth shader compiles before the first second of play.
