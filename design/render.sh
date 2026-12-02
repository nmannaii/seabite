#!/usr/bin/env bash
# Render the design reference sheets in sheets/ to PNG (1200 px wide page at 2x).
# Needs: a headless Chromium (Playwright's chrome-headless-shell works), ImageMagick,
# and the fonts Roboto Flex/Roboto, Noto Sans Arabic and Material Symbols Rounded installed locally.
# Run `npm run tokens` first if you changed generate.mjs.
set -euo pipefail
cd "$(dirname "$0")"
CHROME="${CHROME:-$(ls -d ~/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null | tail -1)}"

# Pages that need generated input are written to sheets/_*.html first.
sed "s|TOKENS_JSON|$(tr -d '\n' < tokens.json)|" sheets/02-palettes.html > sheets/_02-palettes.html
sed 's|<html>|<html class="dark">|' sheets/04-components.html > sheets/_05-components-dark.html

render() { # source-html output-png page-colour
  "$CHROME" --no-sandbox --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --window-size=1280,2400 --virtual-time-budget=3000 \
    --screenshot="$PWD/$2" "file://$PWD/sheets/$1" >/dev/null 2>&1
  # Crop the empty page area and keep an even margin in the page colour.
  magick "$2" -trim +repage -bordercolor "$3" -border 80 "$2"
  echo "rendered $2"
}

render 01-colors.html              01-colors.png              '#f9f9ff'
render _02-palettes.html           02-palettes.png            '#f9f9ff'
render 03-typography.html          03-typography.png          '#f9f9ff'
render 04-components.html          04-components-light.png    '#f9f9ff'
render _05-components-dark.html    05-components-dark.png     '#111318'
render 06-icons-shape-spacing.html 06-icons-shape-spacing.png '#f9f9ff'
render 07-data-colors.html         07-data-colors.png         '#f9f9ff'
rm -f sheets/_*.html
