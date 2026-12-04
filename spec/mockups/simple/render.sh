#!/usr/bin/env bash
# Render the "simple" redesign mockups in src/ to 824x1830 PNGs (412x915 dp at 2x), same as ../render.sh.
# Needs the fonts installed locally: Roboto, Noto Sans Arabic, Material Symbols Rounded.
set -euo pipefail
cd "$(dirname "$0")"
CHROME="${CHROME:-$(ls -d ~/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null | tail -1)}"
for f in src/[0-9]*.html; do
  out="$(basename "${f%.html}").png"
  "$CHROME" --no-sandbox --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --allow-file-access-from-files \
    --window-size=412,915 --virtual-time-budget=2000 --screenshot="$PWD/$out" "file://$PWD/$f" >/dev/null 2>&1
  echo "rendered $out"
done
magick montage [0-9]*.png -tile 5x1 -geometry 412x915+16+16 -background '#E2E2E9' overview.png && echo "rendered overview.png"
