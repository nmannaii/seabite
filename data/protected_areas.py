"""Protected areas where spots are marked restricted (spec 10 §6 step 7, CLAUDE.md "protected areas always excluded").

Rewrites data/protected-areas.geojson:
- Galite, Zembra–Zembretta and Kneiss: the official SPAMI limits from MAPAMED, downloaded from the EMODnet
  Human Activities WFS. Licence CC BY-NC-SA 4.0, so this file is CC BY-NC-SA too (credited in the About screen).
- Kuriat is not in MAPAMED (its decree is not published yet), so its OpenStreetMap feature already in the
  file is kept as it is.
WDPA is not used: its terms forbid redistributing the polygons.
Run by hand when MAPAMED is updated:  python3 data/protected_areas.py
"""
import json
from datetime import date
import urllib.parse
import urllib.request
from pathlib import Path

FILE = Path(__file__).resolve().parent / "protected-areas.geojson"
WFS = "https://ows.emodnet-humanactivities.eu/wfs"
SOURCE = ("MAPAMED 2019 v2, © 2022 SPA/RAC and MedPAN, CC BY-NC-SA 4.0, via EMODnet Human Activities "
          "(emodnet:marineprotectedareas), downloaded {date}")
KEEP_FROM_OSM = {"Îles Kuriat"}


def round_coords(coords):
    """5 decimals is about 1 m: enough for a spot inside/outside test, and a smaller file."""
    if isinstance(coords[0], (int, float)):
        return [round(c, 5) for c in coords]
    return [round_coords(c) for c in coords]


def fetch_mapamed():
    query = urllib.parse.urlencode({
        "service": "WFS", "version": "2.0.0", "request": "GetFeature",
        "typeNames": "emodnet:marineprotectedareas", "outputFormat": "application/json",
        "bbox": "30,7,38,12,urn:ogc:def:crs:EPSG::4326",  # Tunisia's coast and islands
    })
    request = urllib.request.Request(f"{WFS}?{query}", headers={"User-Agent": "seabite-data-build"})
    with urllib.request.urlopen(request, timeout=120) as response:
        features = json.load(response)["features"]
    return [f for f in features if f["properties"]["country"] == "Tunisia"]


def main():
    source = SOURCE.format(date=date.today().isoformat())
    features = [
        {"type": "Feature",
         "properties": {"name": f["properties"]["name"], "designation": f["properties"]["designatio"],
                        "source": source},
         "geometry": {"type": f["geometry"]["type"], "coordinates": round_coords(f["geometry"]["coordinates"])}}
        for f in fetch_mapamed()
    ]
    if not features:
        raise SystemExit("EMODnet returned no Tunisian protected area: file left unchanged")
    old = json.loads(FILE.read_text())["features"]
    features += [f for f in old if f["properties"]["name"] in KEEP_FROM_OSM]
    FILE.write_text(json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False) + "\n")
    for f in features:
        print(f["properties"]["name"])


if __name__ == "__main__":
    main()
