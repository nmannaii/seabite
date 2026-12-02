"""One-off: cut Natural Earth 10 m countries (public domain) down to the Tunisia box.

Writes cells/land.geojson with two features: "tunisia" and "other_land" (Algeria, Libya, Italy…),
simplified to about 300 m. Run again only if the box changes:
    .venv/bin/python cells/prepare_land.py
"""
import json
import urllib.request
from pathlib import Path

from shapely.geometry import box, mapping, shape
from shapely.ops import unary_union

HERE = Path(__file__).parent
SOURCE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson"
CACHE = HERE.parent / ".cache" / "ne_10m_admin_0_countries.geojson"
BOX = box(6.5, 29.5, 12.5, 38.0)  # a little wider than the cell box (7–12 E, 30–37.6 N)

if not CACHE.exists():
    CACHE.parent.mkdir(exist_ok=True)
    urllib.request.urlretrieve(SOURCE, CACHE)

tunisia, others = [], []
for f in json.loads(CACHE.read_text())["features"]:
    geom = shape(f["geometry"])
    if not geom.intersects(BOX):
        continue
    (tunisia if f["properties"]["ADM0_A3"] == "TUN" else others).append(geom.intersection(BOX))

features = [
    {"type": "Feature", "properties": {"name": name}, "geometry": mapping(unary_union(parts).simplify(0.003))}
    for name, parts in (("tunisia", tunisia), ("other_land", others))
]
(HERE / "land.geojson").write_text(json.dumps({"type": "FeatureCollection", "source": SOURCE, "features": features}))
print("cells/land.geojson written")
