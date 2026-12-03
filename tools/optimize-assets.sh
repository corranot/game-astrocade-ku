#!/usr/bin/env bash
# Build-time asset optimization pipeline (Zone B — 0 KB runtime cost).
# Compresses raw 3D models (.glb/.gltf), vector icons (.svg), raster textures (.png/.jpg -> .webp <= 512 px),
# and audio (.wav -> 64-96 kbps mono .ogg/.mp3) before assets enter a game folder.
# Usage:
#   bash tools/optimize-assets.sh --self-test
#   bash tools/optimize-assets.sh <input-dir> [output-dir] [--max-tex 512]
set -euo pipefail

MAX_TEX=512
SELF_TEST=0
ARGS=()
while [ $# -gt 0 ]; do
  case "$1" in
    --self-test) SELF_TEST=1; shift ;;
    --max-tex) MAX_TEX="${2:-512}"; shift 2 ;;
    *) ARGS+=("$1"); shift ;;
  esac
done

optimize_dir() {
  local src="$1" out="$2"
  mkdir -p "$out"
  local total_before=0 total_after=0 count=0

  while IFS= read -r -d '' f; do
    local rel="${f#$src/}"
    local ext="${f##*.}"
    ext=$(printf '%s' "$ext" | tr '[:upper:]' '[:lower:]')
    local before; before=$(wc -c < "$f")
    total_before=$((total_before + before))
    count=$((count + 1))
    local dest="$out/$rel"
    mkdir -p "$(dirname "$dest")"

    case "$ext" in
      glb|gltf)
        if command -v gltf-transform >/dev/null 2>&1; then
          gltf-transform optimize "$f" "$dest" --compress meshopt --texture-compress webp --texture-size "$MAX_TEX" >/dev/null
        elif command -v gltfpack >/dev/null 2>&1; then
          gltfpack -i "$f" -o "$dest" -cc -kn >/dev/null
        else
          cp "$f" "$dest"
          echo "WARN optimize-assets: install @gltf-transform/cli or meshoptimizer (gltfpack) to compress $rel"
        fi
        ;;
      svg)
        if command -v svgo >/dev/null 2>&1; then
          svgo --quiet -i "$f" -o "$dest"
        else
          cp "$f" "$dest"
          echo "WARN optimize-assets: install svgo to shrink $rel"
        fi
        ;;
      png|jpg|jpeg)
        dest="${dest%.*}.webp"
        if command -v cwebp >/dev/null 2>&1; then
          cwebp -quiet -q 84 -resize "$MAX_TEX" 0 "$f" -o "$dest" 2>/dev/null || cwebp -quiet -q 84 "$f" -o "$dest"
        elif python3 -c 'import PIL' >/dev/null 2>&1; then
          python3 - "$f" "$dest" "$MAX_TEX" <<'PY'
import sys
from PIL import Image
im = Image.open(sys.argv[1])
mx = int(sys.argv[3])
if max(im.size) > mx:
    im.thumbnail((mx, mx), Image.Resampling.LANCZOS)
im.save(sys.argv[2], "WEBP", quality=84, method=6)
PY
        else
          cp "$f" "$out/$rel"
          dest="$out/$rel"
          echo "WARN optimize-assets: install cwebp or Pillow to convert $rel to WebP"
        fi
        ;;
      wav)
        dest="${dest%.*}.ogg"
        if command -v ffmpeg >/dev/null 2>&1; then
          ffmpeg -y -loglevel error -i "$f" -ac 1 -b:a 80k "$dest"
        else
          cp "$f" "$out/$rel"
          dest="$out/$rel"
          echo "WARN optimize-assets: install ffmpeg to encode $rel to 80 kbps mono OGG"
        fi
        ;;
      *)
        cp "$f" "$dest"
        ;;
    esac

    local after; after=$(wc -c < "$dest")
    total_after=$((total_after + after))
    if [ "$ext" = "glb" ] && [ "$after" -gt 409600 ]; then
      echo "WARN budget: $rel is $((after / 1024)) KB (> 400 KB mobile glb budget)"
    fi
  done < <(find "$src" -type f -print0)

  echo "ok: optimize-assets processed $count files ($total_before B -> $total_after B)"
}

if [ "$SELF_TEST" = "1" ]; then
  tmp_in=$(mktemp -d)
  tmp_out=$(mktemp -d)
  trap 'rm -rf "$tmp_in" "$tmp_out"' EXIT
  python3 - "$tmp_in/raw.png" <<'PY'
import sys
from PIL import Image, ImageDraw
im = Image.new("RGBA", (1024, 1024), (255, 210, 140, 255))
d = ImageDraw.Draw(im)
d.ellipse((120, 120, 900, 900), fill=(240, 90, 60, 255))
im.save(sys.argv[1], "PNG")
PY
  optimize_dir "$tmp_in" "$tmp_out" >/dev/null
  [ -f "$tmp_out/raw.webp" ] || { echo "FAIL optimize-assets self-test: raw.webp not produced" >&2; exit 1; }
  sz=$(python3 -c 'from PIL import Image; import sys; print(max(Image.open(sys.argv[1]).size))' "$tmp_out/raw.webp")
  [ "$sz" -le "$MAX_TEX" ] || { echo "FAIL optimize-assets self-test: resized dim $sz > $MAX_TEX" >&2; exit 1; }
  echo "ok: optimize-assets self-test passed (1024 PNG -> ${sz}px WebP)"
  exit 0
fi

if [ "${#ARGS[@]}" -lt 1 ]; then
  echo "Usage: bash tools/optimize-assets.sh --self-test | <input-dir> [output-dir] [--max-tex 512]" >&2
  exit 2
fi
optimize_dir "${ARGS[0]}" "${ARGS[1]:-${ARGS[0]}-opt}"
