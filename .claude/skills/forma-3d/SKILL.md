---
name: forma-3d
description: Author, visually inspect, and export watertight hard-surface and modular 3D .glb assets in milliseconds using Forma (wrong-nebula/forma, pure-Rust headless B-rep modeling engine via MCP or CLI). Use for 3D Three.js games on Astrocade whenever building modular bricks/studs (e.g. LEGO-style kits), vehicles, props, buildings, furniture, or beveled mechanical parts.
---

# Forma 3D Asset Authoring (Astrocade Three.js Workflow)

Adapted from [wrong-nebula/forma](https://github.com/wrong-nebula/forma) (GPL-3.0 dev tool) for Astrocade Three.js games in this repo. Where this skill disagrees with `CLAUDE.md`, `ASTROCADE.md`, or `.claude/rules/`, those win.

**License & runtime rule:** Forma is a **build-time / dev-time tool only (`0 KB` shipped)**. Export `.glb` meshes offline and optimize them; never bundle `forma-3d` or `forma.wasm` into `prototypes/<game>/`.

---

## 1. Interface (MCP Preferred, CLI Fallback)

### Option A — MCP Server (`.mcp.json` configured in repo root)
Server `forma` runs `npx -y -p forma-3d forma-3d-mcp` and exposes **4 tools**:
- `eval` — Execute transactional `Forma-Pipe` code (`strict: true` auto-rolls back any non-manifold result) and return a compact spatial diff (`WT`, `NM`, `g`, `vol`, `bbox`, `size`, tags). Scalars persist across calls.
- `inspect` — Read current scene invariants, bounding boxes, and features without mutating state (or pass `topic: "deform"|"curves"|"uv"|"remesh"|"scene"` for advanced specs).
- `tx` — Instant copy-on-write state control: `checkpoint`, `rollback`, `undo`, `reset`.
- `export` — Export `.glb` (glTF 2.0 Y-up, sRGB-to-linear PBR + UVs), `.svg`, or 4-view studio `.png` preview. Pass `scene: true` to export/render **all named parts together**.

### Option B — CLI Fallback (single-shot shell pipes)
When stdio MCP is not active, invoke the zero-install WASM CLI directly:
```bash
npx -y forma-3d spec                             # Core Forma-Pipe language reference
npx -y forma-3d spec --topic deform              # Topics: deform | curves | uv | remesh | scene
npx -y forma-3d lint --json script.forma         # Deterministic craftsmanship & contact lint

# Multi-part export/render: ALWAYS pass --scene to include ALL named parts!
# (Omitting --scene exports ONLY the last-modified part.)
npx -y forma-3d eval --strict --critique --scene \
  --out raw-assets/prop.glb \
  --render raw-assets/prop-preview.png <<'EOF'
...Forma-Pipe script...
EOF
```

---

## 2. Astrocade 5-Step Authoring Loop

1. **Batch parametrically in 1–2 `eval` calls.** Define shared dimensions as scalars, reuse geometry with `def name(p1, p2=default) = expr` macros and `[expr for i in range(n)]` list comprehensions, and prefix helper cutters with `_` (`_cut = ...`) so they stay local and never leak into `scene: true` exports.
2. **Mind coordinates & mobile polycount.** Forma is Z-up internally and exports **Y-up in meters** for `.glb` (matching Three.js directly). Primitives center at `(0, 0, 0)` unless placed with `at=(x,y,z)` or `z0=Z`. Keep segment counts mobile-friendly (`segs=12..16` for small studs/rods, `segs=20..24` for hero cylinders, `bevel(..., segs=1..2)`).
3. **Verify strictly (`WT=ok NM=0`).** Always run with `strict: true` / `--strict`. Check `bbox`, `size`, `clearance(a, b)`, and `section(part, z)` directly in the `eval` output. Only call `tx(action="checkpoint")` before genuinely exploratory edits.
4. **Visual preview once, then export `.glb`.** Render a 4-view PNG (`export({ paths: ["preview.png", "asset.glb"], scene: true })` or CLI `--scene --out ... --render ...`). **Never boolean-merge (`add`) separate multi-material objects just to export them together** — `scene: true` / `--scene` preserves separate named meshes and materials cleanly.
5. **Optimize & integrate into Three.js:**
   - Compress with `bash tools/optimize-assets.sh <raw-dir> <opt-dir>` (enforce `< 400 KB` mobile GLB budget; aim `< 100 KB` for modular kits).
   - Register via `tools/assets.js` (`assets.lock.json`).
   - Load with `GLTFLoader` (`three/addons/loaders/GLTFLoader.js`), instance repeated parts via `THREE.InstancedMesh`, and light with `tools/kit/render-preset.js`.

---

## 3. Forma-Pipe Quick Reference

- **Syntax:** `name = expr | op | op` (multi-line `|` supported).
- **Helpers:** persistent scalars, `def macro(a, b=1) = expr`, `[expr for i in range(n)]`, `_local` helpers, `del("name")`.
- **Math:** `+ - * / sqrt sin cos tan asin acos atan atan2 abs pi`.
- **Placement kwargs:** `at=(x,y,z)` or `at=[(x,y,z), ...]` (batched CSG), `z0=Z`, `rot=(rx,ry,rz)`.

### Primitives
| Primitive | Notes |
|---|---|
| `box(sx, sy, sz, at=, z0=)` | Axis-aligned box |
| `cyl(r, h, segs=16, axis=x\|y\|z, at=, z0=)` | Cylinder (default `axis=z`; `segs=6` for hex) |
| `cone(r0, r1, h, segs=16)` | Frustum / tapered cone |
| `sphere(r)` | UV sphere |
| `torus(R, r)` | Major radius `R`, tube radius `r` |
| `pipe(ro, ri, h)` | Hollow tube |
| `gear(teeth, module=1.0, h=1.0, pressure_angle=20, bore=0)` | Involute spur gear |
| `extrude2d([(x,y), ...], z0, z1, holes=)` | Extrude closed 2D polygon |
| `revolve([(r,z), ...], segs=24)` | Lathe around Z |
| `loft([(z, [(x,y), ...]), ...], segs=20)` | Multi-section smooth loft |
| `arc_tube(center=(x,y,z), rx=, rz=, start=-90, end=90, r=0.08)` | Curved handle / arch tube |
| `tube([(x,y,z), ...], r=0.08)` | Polyline pipe sweep |
| `text3d("TEXT", height=0.3, depth=0.08)` | Extruded 3D vector text |

### Operations, Selectors & Materials
- **Booleans:** `add(b, at=)`, `cut(b, at=)`, `intersect(b)` — pass `at=[...]` for fast single-pass batch CSG.
- **Bevel & Shell:**
  - `bevel(edges, w, segs=1)` — semantic selectors: `vertical`, `top_rim`, `bottom_rim`, `outer_rim`, `sharp`, `all` (never guess integer edge indices).
  - `shell(t, open_top=true)` — hollow enclosure with wall thickness `t`.
  - `subsurf(levels=1, crease=false)` — Catmull-Clark subdivision (`crease=true` keeps sharp rims).
  - `extrude(faces, d)` | `inset(faces, amt, depth=0)` — face selectors: `top`, `bottom`, `sides`, `all`.
  - `mirror(x|y|z)` | `pattern_linear(n, step=(dx,dy,dz))` | `pattern_radial(n, r=)`
- **Transforms & Relational Placement:**
  - `move(x, y, z)` | `rot(rx, ry, rz)` (degrees) | `scale(sx, sy, sz)`
  - `on(base)` | `align(x|y|z, min|center|max, val)` | `align_z0(z)`
- **Materials (display sRGB `0..1`, auto-converted to linear RGB in `.glb`):**
  - `mat("name", color=(r,g,b[,a]), metallic=0.0, roughness=0.4, alpha=1.0, emissive=(r,g,b), emissive_strength=1.0, transmission=0.0, ior=1.5, double_sided=false, faces=)`
- **Queries:** `section(part, z)`, `clearance(a, b)`.
- **Advanced Topics (`inspect({ topic })` / `forma spec --topic <name>`):** `deform` (`solidify`, `bend`, `twist`, `taper`), `curves` (`bezier`, `nurbs`, `sweep`), `uv` (`smooth`, `flat`, `unwrap`, `decimate`), `remesh` (`remesh`, `bisect`), `scene`.

---

## 4. Astrocade Recipes

### Modular 2x4 Toy Stud Brick (LEGO-Style, Mobile-Friendly Polycount)
```forma
pitch = 0.8
w = 2 * pitch
l = 4 * pitch
h = 0.96
stud_r = 0.24
stud_h = 0.18

_studs = [((ix - 0.5) * pitch, (iy - 1.5) * pitch, h - 0.02) for ix in range(2) for iy in range(4)]

brick_2x4 = box(w, l, h, z0=0)
  | bevel(outer_rim, 0.03, segs=1)
  | add(cyl(stud_r, stud_h + 0.02, segs=14, z0=0), at=_studs)
  | mat("toy_red", color=(0.88, 0.16, 0.16), metallic=0.0, roughness=0.28)
```

### Stylized Beveled Booth / Prop with Emissive Lantern
```forma
base = box(1.6, 1.2, 0.9, z0=0)
  | bevel(vertical, 0.08, segs=2)
  | mat("wood_warm", color=(0.74, 0.48, 0.28), metallic=0.0, roughness=0.65)

counter = box(1.75, 1.35, 0.12)
  | bevel(top_rim, 0.03, segs=1)
  | on(base)
  | mat("cream_top", color=(0.96, 0.91, 0.80), metallic=0.0, roughness=0.38)

lamp = cyl(0.14, 0.24, segs=14)
  | bevel(top_rim, 0.03, segs=1)
  | on(counter)
  | move(0.55, 0, 0)
  | mat("warm_glow", color=(1.0, 0.92, 0.72), emissive=(1.0, 0.78, 0.35), emissive_strength=1.6, roughness=0.25)
```

---

## 5. Troubleshooting

- **Through-cuts:** Make cutting shapes slightly taller than the target solid (e.g., `1.0` tall to cut a `0.4` plate) to avoid coplanar ambiguity.
- **Overlapping joins:** Overlap joined solids slightly (`0.02`) rather than kissing at an exact zero-thickness plane.
- **Bevel before shell:** Apply `bevel(vertical, w)` before `shell(t)` so inner and outer walls remain uniform.
- **Polycount check:** If an exported `.glb` is heavy, lower `segs` on cylinders/studs or apply `| decimate(ratio=0.6)` before running `tools/optimize-assets.sh`.
