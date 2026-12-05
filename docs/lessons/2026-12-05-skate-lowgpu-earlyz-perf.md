# Skateboard Snow Park: low-GPU tiers, early-Z ground, per-frame CPU cuts (5 Dec 2026)

**What broke:** draft #667 lagged badly on Larisha's real low-end phone although cloud gates passed.

**Root cause:**
- The tier came only from cores and memory, with no GPU check. Phones drew at DPR 2 (1.12 Mpx) with 512 to 1024 PCF shadows.
- Every world material, the ground included, ran the sight-line dissolve `discard` and was DoubleSide. That turns off
  early-Z on Mali, Adreno and PowerVR tile GPUs, so the full-screen ground shaded every pixel at full cost.
- `updateCamera` made up to 122 `sampleGround` calls a frame.
- The globe snow, glints, flakes and all world updates still ran, and the scene still drew every frame, behind an
  open menu.

**Fix:**
- `lowGpu()` reads the GPU name from the renderer's own context (no probe context, no boot cost).
- The tier is picked once at boot:
  - low: DPR 1.0 to 1.25, no shadow map, Lambert and lite snow from the start;
  - med: DPR 1.5, 512 shadows every 3rd frame, lite snow unless a flagship GPU;
  - high: desktop only, DPR 2.
- The ground has its own one-sided `groundMat` with no `discard`, and only it draws the plaza stones. The dissolve
  stays on props and pines, with an early-out on height.
- The sea is unlit and the mountains are front-side only.
- Ground grid N 150 to 100.
- Static matrices are frozen.
- The camera now makes 8 to 16 ground samples a frame.
- Low tier has no glints and 20 flakes. Med has a 6x6 glint grid updated every 3rd frame.
- The globe snow updates only within 38 m.
- Behind a menu: no world updates, one draw every 3rd frame, no shadow pass.
- Low-tier CSS loops and filters are off.
- One emergency step-down: after 4 s of play, two windows under 28 FPS drop to DPR 1.15, no shadows, no glints and
  lite snow. It happens once, one way.

**Also found:** on the low tier the pine list was cut to the first 70 spots, which are all ring trees. So every
in-park pine cluster vanished, together with its collision. Low now keeps all 50 cluster pines plus every 9th ring
tree (60 in all).

**Numbers (360x780):**
- Buffer at DPR 2/3: 1,123,200 px before. After: 438,750 px (low), 280,800 px (ultra-low), 631,800 px (med).
- Discard materials: 25 of 28 before (ground included), 3 after (ground 0, FrontSide).
- Main-pass draw calls (low): 36 before, 22 after.
- Triangles (low): 138k before, 96k after.
- `sampleGround` calls per frame: ~100 before, ~23 after.

**Rule:**
- Never a mid-play blur. Low GPUs cap DPR cleanly at boot.
- Big floors never `discard` and are never DoubleSide.
- A tier reduction must never drop gameplay objects or collision. Filter by role, not by list order.

**Guard:** red-team checklist line "no discard on ground + lowGpu() detection"; CLAUDE.md "Always sharp" rule updated.
