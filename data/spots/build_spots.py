"""Fishing spots from open data (plan Task 18, spec 10 §6 steps 1–5 and 8).

build_spots() works on plain Python data so it can be tested on a tiny extract; main() reads the real
OpenStreetMap extract of Tunisia, adds depth and the static score, and writes site/spots.json (ODbL).
    .venv/bin/python spots/build_spots.py
"""
import json
import math
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from shapely import STRtree
from shapely.geometry import LineString, Point, shape

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from cells.build_cells import LAT0, cell_for, to_km  # noqa: E402  same projection and cell rule as the cells

MAX_FROM_COAST_M = 150  # spec 10 §6 step 3
CLUSTER_M = 250  # spec 10 §6 step 4
BEACH_SEGMENT_M = 400  # spec 10 §6 step 1

# spec 10 §5 structure values; the app only knows five structures (safety limits depend on them)
STRUCTURES = [  # (test on OSM tags, app structure, value)
    (lambda t: t.get("man_made") in ("pier", "breakwater"), "pier", 0.9),
    (lambda t: t.get("natural") in ("cape", "cliff", "bare_rock"), "rocks", 0.85),
    (lambda t: t.get("seamark:type") == "harbour" or t.get("harbour") == "entrance", "pier", 0.8),
    (lambda t: t.get("man_made") == "groyne", "pier", 0.75),
    (lambda t: t.get("leisure") == "slipway", "harbour", 0.5),
    (lambda t: t.get("natural") == "beach", "beach", 0.6),
]
GENERIC_NAMES = {
    "pier": {"en": "Jetty", "fr": "Jetée", "ar": "رصيف"},
    "rocks": {"en": "Rocky point", "fr": "Pointe rocheuse", "ar": "نتوء صخري"},
    "beach": {"en": "Beach", "fr": "Plage", "ar": "شاطئ"},
    "harbour": {"en": "Harbour", "fr": "Port", "ar": "ميناء"},
}


def from_km(x, y):
    return x / (111.32 * math.cos(math.radians(LAT0))), y / 110.57


def km_line(coords):
    return LineString([to_km(*c) for c in coords])


def cell_id(lat, lon):
    return cell_for(lat, lon)["id"]


def structure_of(tags):
    for test, structure, value in STRUCTURES:
        if test(tags):
            return structure, value
    return None, None


def candidate_points(feature, coast_distance):
    """Where to put spots for one OSM feature (all in km coordinates)."""
    line = km_line(feature["coords"]) if len(feature["coords"]) > 1 else None
    if feature["tags"].get("natural") == "beach" and line is not None:
        # the middle of each 400 m piece of beach
        n = max(1, int(line.length * 1000 // BEACH_SEGMENT_M))
        return [line.interpolate((i + 0.5) * BEACH_SEGMENT_M / 1000) for i in range(n)]
    if line is not None:
        # a pier or breakwater: its end farthest from the coast (where people fish)
        ends = [Point(line.coords[0]), Point(line.coords[-1])]
        return [max(ends, key=coast_distance)]
    return [Point(to_km(*feature["coords"][0]))]


def shore_normal_deg(point_km, coast_index, coastlines_km):
    """spec 10 §6 step 5: OSM coastlines keep the land on the left, so the sea-facing normal is the
    nearest segment's bearing + 90°. Bearing 0 = north, 90 = east."""
    line = coastlines_km[coast_index.nearest(point_km)]
    along = line.project(point_km)
    coords = list(line.coords)
    walked = 0.0
    for a, b in zip(coords, coords[1:]):  # the segment that contains the nearest point
        walked += math.dist(a, b)
        if walked >= along:
            break
    bearing = math.degrees(math.atan2(b[0] - a[0], b[1] - a[1]))
    return round((bearing + 90) % 360)


def names_of(tags, structure):
    generic = GENERIC_NAMES[structure]
    plain = tags.get("name")
    return {lang: tags.get(f"name:{lang}") or plain or generic[lang] for lang in ("en", "fr", "ar")}


def build_spots(features, coastlines, protected_areas):
    """features: [{kind, coords: [(lon, lat)…], tags}]; coastlines: [[(lon, lat)…]] drawn land-on-the-left;
    protected_areas: GeoJSON features."""
    coastlines_km = [km_line(c) for c in coastlines]
    coast_index = STRtree(coastlines_km)

    def coast_distance(geom):
        """km to the nearest coastline (the index finds it without testing every line)."""
        return coastlines_km[coast_index.nearest(geom)].distance(geom)
    mpas = [shape(f["geometry"]) for f in protected_areas]

    candidates = []
    for f in features:
        structure, value = structure_of(f["tags"])
        if structure is None:
            continue
        # spec 10 §6 step 3: drop what is more than 150 m from the coast (inland, or mapped far out at sea).
        # A pier or breakwater counts as one piece: it touches the coast even if its tip is 500 m out.
        whole = km_line(f["coords"]) if len(f["coords"]) > 1 else Point(to_km(*f["coords"][0]))
        for p in candidate_points(f, coast_distance):
            near = whole if structure == "pier" else p
            if coast_distance(near) * 1000 > MAX_FROM_COAST_M:
                continue
            candidates.append({"point": p, "structure": structure, "value": value, "tags": f["tags"]})

    # spec 10 §6 step 4: cluster within 250 m, keep the highest-value structure (then the named one)
    candidates.sort(key=lambda c: (-c["value"], "name" not in c["tags"]))
    kept = []
    for c in candidates:
        if all(c["point"].distance(k["point"]) * 1000 > CLUSTER_M for k in kept):
            kept.append(c)

    spots = []
    for c in kept:
        lon, lat = from_km(c["point"].x, c["point"].y)
        spots.append({
            "id": f"spot-{lat:.4f}-{lon:.4f}",
            "names": names_of(c["tags"], c["structure"]),
            "lat": round(lat, 5),
            "lon": round(lon, 5),
            "structure": c["structure"],
            "structureValue": c["value"],
            "shoreNormalDeg": shore_normal_deg(c["point"], coast_index, coastlines_km),
            "cellId": cell_id(lat, lon),
            "restricted": any(m.contains(Point(lon, lat)) for m in mpas),
            "source": "osm",
        })
    return spots


# The 12 coastal governorates, one harbour point each (same list as app/src/app/data/location.ts).
# A spot belongs to the nearest one: good enough to group spots on the map list; replace with the
# official boundaries if a spot near a border lands in the wrong governorate.
GOVERNORATES = {
    "jendouba": (36.96, 8.76), "bizerte": (37.28, 9.88), "ariana": (36.95, 10.25), "tunis": (36.81, 10.32),
    "benarous": (36.78, 10.29), "nabeul": (36.85, 11.1), "sousse": (35.83, 10.65), "monastir": (35.77, 10.84),
    "mahdia": (35.5, 11.08), "sfax": (34.72, 10.78), "gabes": (33.9, 10.12), "medenine": (33.88, 10.87),
}


def governorate_of(lat, lon):
    return min(GOVERNORATES, key=lambda g: (GOVERNORATES[g][0] - lat) ** 2 + ((GOVERNORATES[g][1] - lon) * math.cos(math.radians(lat))) ** 2)


def percentile_ranks(values):
    """0..1 rank of each value among the others; None stays None."""
    known = sorted(v for v in values if v is not None)
    if len(known) < 2:
        return [None if v is None else 0.5 for v in values]
    return [None if v is None else sum(k < v for k in known) / (len(known) - 1) for v in values]


def add_static_scores(spots):
    """Plan Task 18: staticScore = 0.4167·structure + 0.3333·drop-off + 0.25·species richness
    (spec 10 §5 without the evidence term, weights rescaled to sum to 1). Drop-off = how deep the water
    is 50 m out, as a rank inside the dataset; unknown → 0.5. Species richness is not computed yet → 0.5."""
    dropoff = percentile_ranks([None if s["depth50m"] is None else -s["depth50m"] for s in spots])
    for s, d in zip(spots, dropoff):
        s["staticScore"] = round(0.4167 * s.pop("structureValue") + 0.3333 * (0.5 if d is None else d) + 0.25 * 0.5, 3)


def apply_overrides(spots, rows):
    """overrides.csv (spec 10 §6 step 2): 'remove' drops a spot by id; 'add' adds a hand-placed spot."""
    removed = {r["id"] for r in rows if r["action"] == "remove"}
    out = [s for s in spots if s["id"] not in removed]
    for r in rows:
        if r["action"] != "add":
            continue
        lat, lon = float(r["lat"]), float(r["lon"])
        out.append({
            "id": f"spot-{lat:.4f}-{lon:.4f}",
            "names": {"en": r["name_en"], "fr": r["name_fr"], "ar": r["name_ar"]},
            "lat": lat, "lon": lon, "structure": r["structure"], "shoreNormalDeg": None,
            "cellId": cell_id(lat, lon), "restricted": False, "source": "override",
            "structureValue": max(v for _, st, v in STRUCTURES if st == r["structure"]) if r["structure"] in GENERIC_NAMES else 0.5,
        })
    return out


# ---------- real data (not run by the tests) ----------

DATA = Path(__file__).resolve().parent.parent
PBF_URL = "https://download.geofabrik.de/africa/tunisia-latest.osm.pbf"
EMODNET = "https://rest.emodnet-bathymetry.eu/depth_sample?geom=POINT({lon}%20{lat})"


def read_osm(pbf_path):
    """Coastline ways and the tagged features of spec 10 §6 step 1, as plain lists."""
    import osmium

    wanted = lambda t: structure_of(t)[0] is not None
    features, coastlines = [], []
    for obj in osmium.FileProcessor(str(pbf_path)).with_locations():
        tags = dict(obj.tags)
        if obj.is_node() and wanted(tags):
            features.append({"kind": "node", "coords": [(obj.location.lon, obj.location.lat)], "tags": tags})
        elif obj.is_way():
            coords = [(n.lon, n.lat) for n in obj.nodes if n.location.valid()]
            if len(coords) < 2:
                continue
            if tags.get("natural") == "coastline":
                coastlines.append(coords)
            elif wanted(tags):
                features.append({"kind": "way", "coords": coords, "tags": tags})
    return features, coastlines


def depth_50m_out(spot):
    """spec 10 §6 step 6, simplified: EMODnet depth 50 m out along the shore normal (m, negative = below sea)."""
    import urllib.request

    if spot["shoreNormalDeg"] is None:
        return None
    a = math.radians(spot["shoreNormalDeg"])
    x, y = to_km(spot["lon"], spot["lat"])
    lon, lat = from_km(x + 0.05 * math.sin(a), y + 0.05 * math.cos(a))
    try:
        with urllib.request.urlopen(EMODNET.format(lon=lon, lat=lat), timeout=30) as r:
            avg = json.load(r).get("avg")
        return None if avg is None else -round(float(avg), 1)
    except Exception:
        return None


def main():
    import csv
    import urllib.request

    cache = DATA / ".cache"
    cache.mkdir(exist_ok=True)
    pbf = cache / "tunisia-latest.osm.pbf"
    if not pbf.exists():
        urllib.request.urlretrieve(PBF_URL, pbf)
    features, coastlines = read_osm(pbf)
    protected = json.loads((DATA / "protected-areas.geojson").read_text())["features"]
    with open(DATA / "overrides.csv", newline="", encoding="utf-8") as f:
        overrides = list(csv.DictReader(f))

    spots = build_spots(features, coastlines, protected)
    spots = apply_overrides(spots, overrides)
    # one EMODnet request per spot, 16 at a time
    with ThreadPoolExecutor(16) as pool:
        depths = list(pool.map(depth_50m_out, spots))
    for s, depth in zip(spots, depths):
        s["depth50m"] = depth
        s["governorate"] = governorate_of(s["lat"], s["lon"])
    add_static_scores(spots)
    out = DATA.parent / "site" / "spots.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(spots, ensure_ascii=False, separators=(",", ":")))
    print(f"{len(spots)} spots, {sum(s['restricted'] for s in spots)} restricted → {out}")


if __name__ == "__main__":
    main()
