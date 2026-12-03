#!/usr/bin/env bash
# Offline map tiles for Tunisia (plan Task 19). Needs: pmtiles (go-pmtiles), gdal-bin, tippecanoe, jq.
#   data/tiles/build_tiles.sh  → data/.cache/tiles/tunisia-base.pmtiles, tunisia-depth.pmtiles, site/tiles.json
set -euo pipefail
: "${TILES_URL:?set TILES_URL to https://nmannaii.github.io/seabite}"
# The files are kept on the data-latest release and served from GitHub Pages: release downloads send no
# CORS header, so the browser and the app's WebView cannot read them; Pages sends one.
cd "$(dirname "$0")/.."
OUT=.cache/tiles
mkdir -p "$OUT" ../site
BBOX=7.0,30.0,12.0,37.6  # same box as the forecast cells (Task 15)

# 1. Base map: a cut of the latest Protomaps daily build (OpenStreetMap, ODbL). Zoom 13 is enough
#    to find a jetty; 14+ would triple the size.
BUILD=$(curl -sf https://build-metadata.protomaps.dev/builds.json | jq -r '.[-1].key')
# One failed HTTP range request makes pmtiles extract crash, so try up to 3 times.
for try in 1 2 3; do
  rm -f "$OUT/tunisia-base.pmtiles"
  pmtiles extract "https://build.protomaps.com/$BUILD" "$OUT/tunisia-base.pmtiles" --bbox=$BBOX --maxzoom=13 \
    --download-threads=2 && break
  [ "$try" -lt 3 ] || { echo "pmtiles extract failed 3 times"; exit 1; }
  echo "pmtiles extract failed (try $try), retrying in 60 s"; sleep 60
done

# 2. Depth: EMODnet mean elevation (metres, positive up, so the sea is negative) → 10/20/50/100/200 m
#    depth contour lines (checked 2026-12-03: Gulf of Tunis -52 m, Le Kef +616 m).
#    EMODnet covers the whole box (the Mediterranean); GEBCO is not needed here.
#    The WCS answers HTTP 500 to the whole box at once, so it is fetched in 1° latitude bands and joined.
WCS="https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=2.0.1&request=GetCoverage&coverageId=emodnet__mean&format=image/tiff"
rm -f "$OUT"/depth-*.tif
for lat in 30 31 32 33 34 35 36 37; do
  top=$((lat + 1)); [ "$lat" -eq 37 ] && top=37.6
  curl -sf --retry 3 --retry-delay 30 --retry-all-errors -o "$OUT/depth-$lat.tif" \
    "$WCS&subset=Lat($lat,$top)&subset=Long(7,12)"
done
gdalbuildvrt "$OUT/depth.vrt" "$OUT"/depth-*.tif
rm -f "$OUT/contours.geojson"
gdal_contour -fl -200 -100 -50 -20 -10 -a depth "$OUT/depth.vrt" "$OUT/contours.geojson"
tippecanoe -f -o "$OUT/tunisia-depth.pmtiles" -l contours -Z5 -z12 --simplification=4 \
  --attribution="EMODnet Bathymetry" "$OUT/contours.geojson"

# 3. Check (plan Task 19 step 1): bounds printed, each file under 2 GB (GitHub release asset limit)
for f in "$OUT"/tunisia-*.pmtiles; do
  pmtiles show "$f" | grep -iE "bounds|max zoom"
  size=$(stat -c %s "$f")
  [ "$size" -lt 2000000000 ] || { echo "$f is too big: $size bytes"; exit 1; }
done

# 4. Manifest entries for the app (build-manifest.ts copies them into manifest.json)
entry() {
  local sha; sha=$(sha256sum "$OUT/$1" | cut -d' ' -f1)
  jq -n --arg sha "$sha" --arg url "$TILES_URL/$1" '{version: $sha[0:12], sha256: $sha, url: $url}'
}
jq -n --argjson base "$(entry tunisia-base.pmtiles)" --argjson depth "$(entry tunisia-depth.pmtiles)" \
  '{base_tiles: $base, depth_tiles: $depth}' > ../site/tiles.json
echo "site/tiles.json written"
