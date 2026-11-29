#!/bin/sh
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
if [ -x "$ROOT/node_modules/.bin/esbuild" ]; then
  ESBUILD="$ROOT/node_modules/.bin/esbuild"
elif [ -n "${ESBUILD:-}" ]; then
  :
elif command -v esbuild >/dev/null 2>&1; then
  ESBUILD=$(command -v esbuild)
else
  echo "esbuild not found; install the dev dependency with npm install" >&2
  exit 1
fi
"$ESBUILD" "$ROOT/src/game.entry.js" \
  --bundle --format=iife --platform=browser --target=es2022 \
  --minify-syntax --minify-whitespace --legal-comments=none \
  --outfile="$ROOT/game.js"
