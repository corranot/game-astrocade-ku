#!/bin/sh
# Reel & Hatch touch audit: copies the game to a temp folder, builds it with the audit probe entry, then runs
# audit.js with the reel-and-hatch steps. Usage: [STEPS=reel-and-hatch-vault.js] MODE=plain|stuck|held sh tools/touch-audit/reel-and-hatch.sh <shot dir>
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd); G="$ROOT/prototypes/reel-and-hatch"
TMP=$(mktemp -d); cp -r "$G/index.html" "$G/game_config.json" "$G/asset_map.json" "$TMP/"
"$G/node_modules/.bin/esbuild" "$ROOT/tools/touch-audit/reel-and-hatch.probe.js" --bundle --format=iife --platform=browser \
  --target=es2022 --minify-syntax --minify-whitespace --legal-comments=none --log-level=warning --outfile="$TMP/game.js"
node "$ROOT/tools/touch-audit/audit.js" "$TMP" "$ROOT/tools/touch-audit/${STEPS:-reel-and-hatch.js}" "${1:-touch-rh}" "${LANG_AUDIT:-en}"
