# Forma 3D Hard-Surface & Modular Asset Workflow (AUTOMATIC — ALWAYS LOADED)

Owner standing workflow (6 Dec 2026): **for 3D Three.js games on Astrocade, use `forma` (`wrong-nebula/forma` via MCP `.mcp.json` or CLI `npx -y forma-3d`) to author crisp, beveled, watertight hard-surface and modular `.glb` assets instead of assembling raw primitive boxes/cylinders by hand.**

> **Evidence boundary:** This file defines **`[STUDIO RULE]`** and **`[DESIGN CHOICE]`** asset-authoring standards for this repository. Never present these craft choices as Astrocade backend hard gates (see `.claude/rules/astrocade-backend-evidence.md`).

## 1. When to Use Forma vs. Other Pipelines `[DESIGN CHOICE]`

- **Use Forma (`.claude/skills/forma-3d/SKILL.md`) for:**
  - Modular kits and block-building games (LEGO-style bricks, studs, slopes, plates, arches, tiles).
  - Hard-surface props, vehicles, stalls, rides, furniture, tools, architectural pieces, and mechanical assemblies that benefit from clean bevels, shells, booleans, and PBR highlights.
- **Do NOT use Forma for:**
  - Rigged/skinned R15 characters or keyframe animations (Forma has no armature/rigging; keep procedural Three.js R15 rigs or external character pipelines).
  - Organic sculpting or complex hand-painted UV unwrapping.
  - Runtime geometry generation inside the browser.

## 2. Strict GPL-3.0 License & Runtime Boundary (`0 KB` Shipped) `[STUDIO RULE]`

- `wrong-nebula/forma` is licensed under **GPL-3.0**. Treat it strictly as an **offline dev/build-time authoring tool** invoked via MCP (`forma`) or CLI (`npx -y forma-3d`).
- **Exported `.glb` assets are safe to ship.**
- **NEVER** install, import, or bundle `forma-3d` / `forma.wasm` inside `prototypes/<game>/` or any runtime game bundle.

## 3. Mandatory Authoring-to-Astrocade Pipeline `[STUDIO RULE]`

1. **Author via MCP (preferred) or CLI fallback:**
   - If the `forma` MCP server (`.mcp.json`) is connected, use its 4 tools (`eval`, `inspect`, `tx`, `export`) with `strict: true` and `scene: true` for multi-part models.
   - In environments where stdio MCP is unavailable, run `npx -y forma-3d eval --strict --critique --scene --out <part>.glb --render <preview>.png <script>.forma`.
   - Load `.claude/skills/forma-3d/SKILL.md` for exact `Forma-Pipe` syntax, semantic selectors (`vertical`, `top_rim`, `outer_rim`), and mobile polycount budgets.
2. **Verify before exporting:**
   - Require `WT=ok` and `NM=0` (watertight manifold).
   - Render a 4-view studio `.png` preview (`--render` / `export` with `scene: true`) and inspect proportions once before finalizing the `.glb`.
   - Keep mobile segment counts tight (`segs=12..16` for small studs/cylinders, `bevel` `segs=1..2`) so triangles stay within mobile 60 FPS budgets.
3. **Optimize & lock assets before integrating:**
   - Run `bash tools/optimize-assets.sh <raw-dir> <opt-dir>` so every `.glb` stays well under the `400 KB` mobile budget (target `< 100 KB` for modular kits).
   - Register shipped assets through `tools/assets.js` (`assets.lock.json`) and defer non-first-frame assets so first playable frame stays near the `2 s` 4G budget (`node tools/load-time.js prototypes/<game>`).
4. **Render cleanly in Three.js (`tools/kit/`):**
   - Load via `GLTFLoader` (`three/addons/loaders/GLTFLoader.js` through the game's importmap) — never touch `THREE` at module top level (`tools/no-three-import.mjs`).
   - Use `THREE.InstancedMesh` for repeated modular pieces (bricks, studs, fences, props) to keep draw calls minimal.
   - Pair with `tools/kit/render-preset.js` (`setupStylizedWorld`, `prewarmScene`, `AdaptiveQuality`) so beveled edges catch stylized PBR highlights cleanly at 60 FPS on phones.
