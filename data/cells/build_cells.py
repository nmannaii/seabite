"""Forecast cells: 0.1° squares at sea within 30 km of the Tunisian coast (plan Task 15, spec 10 §9).

Writes site/cells.json = [{id, lat, lon, gabes}]. The id matches cellIdFor() in
app/src/app/score/factors.ts ("lat_lon" of the cell centre, two decimals).
    .venv/bin/python cells/build_cells.py
"""
import json
import math
from pathlib import Path

import shapely
from shapely.geometry import Point, Polygon, shape

HERE = Path(__file__).parent
MAX_DISTANCE_KM = 30
LAT0 = 34.0  # centre of the box, for the km projection below

# Gulf of Gabès, from Kerkennah to Djerba (the macro-tidal part, spec 14 §2.3)
GULF_OF_GABES = Polygon([(10.0, 33.4), (10.0, 34.75), (11.0, 34.95), (11.6, 34.4), (11.3, 33.4)])


def to_km(lon, lat):
    """Equirectangular projection around LAT0: good to about 1 % over this box, enough for a 30 km band."""
    return lon * 111.32 * math.cos(math.radians(LAT0)), lat * 110.57


def load_land():
    features = {f["properties"]["name"]: shape(f["geometry"]) for f in json.loads((HERE / "land.geojson").read_text())["features"]}
    return features["tunisia"], features["tunisia"].union(features["other_land"])


TUNISIA, ALL_LAND = load_land()
TUNISIA_KM = shapely.transform(TUNISIA, lambda xy: [to_km(x, y) for x, y in xy])


def cell_for(lat, lon):
    """The cell containing a point: same rule as cellIdFor() in factors.ts."""
    clat = math.floor(round(lat * 1e6) / 1e5) / 10 + 0.05
    clon = math.floor(round(lon * 1e6) / 1e5) / 10 + 0.05
    return {"id": f"{clat:.2f}_{clon:.2f}", "lat": round(clat, 2), "lon": round(clon, 2)}


def build_cells():
    cells = []
    for i in range(300, 376):  # 30.0 … 37.5 N
        for j in range(70, 120):  # 7.0 … 11.9 E
            cell = cell_for(i / 10, j / 10)
            centre = Point(cell["lon"], cell["lat"])
            if ALL_LAND.contains(centre):
                continue  # centre on land (Tunisia or a neighbour)
            km = TUNISIA_KM.distance(Point(*to_km(cell["lon"], cell["lat"])))
            if km > MAX_DISTANCE_KM:
                continue
            cells.append({**cell, "gabes": GULF_OF_GABES.contains(centre)})
    return cells


if __name__ == "__main__":
    cells = build_cells()
    out = HERE.parent.parent / "site" / "cells.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(cells, indent=1) + "\n")
    print(f"site/cells.json: {len(cells)} cells, {sum(c['gabes'] for c in cells)} in the Gulf of Gabès")
