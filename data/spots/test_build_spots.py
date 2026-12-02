"""Spot pipeline on a tiny hand-made extract (plan Task 18). Coordinates around Kélibia, 36.85 N 11.10 E.

OSM coastlines run with the land on the left, so this coast line drawn northward
has the land to the west and the sea to the EAST (the right-hand side).
"""

from build_spots import build_spots

COAST = [[(11.100, 36.800), (11.100, 36.900)]]  # drawn northward: land to the west, sea to the east
MPA = {"type": "Feature", "properties": {"name": "Test MPA", "source": "test"},
       "geometry": {"type": "Polygon", "coordinates": [[(11.1, 36.80), (11.12, 36.80), (11.12, 36.81), (11.1, 36.81), (11.1, 36.80)]]}}


def node(lon, lat, **tags):
    return {"kind": "node", "coords": [(lon, lat)], "tags": tags}


def way(coords, **tags):
    return {"kind": "way", "coords": coords, "tags": tags}


FEATURES = [
    # a breakwater sticking out east from the coast, and a duplicate pier tag 100 m away
    way([(11.1000, 36.850), (11.1020, 36.850)], man_made="breakwater", name="Jetée de Kélibia"),
    node(11.1010, 36.8505, man_made="pier"),
    # a pier tag 3 km inland (mapping error)
    node(11.065, 36.86, man_made="pier"),
    # a beach along the coast, 2.2 km long → several 400 m segments
    way([(11.1003, 36.880), (11.1003, 36.860)], natural="beach"),
    # a cape inside the protected area
    node(11.1005, 36.805, natural="cape", name="Ras Test"),
]


def spots():
    return build_spots(FEATURES, COAST, [MPA])


def test_duplicates_within_250_m_merge():
    near_jetty = [s for s in spots() if abs(s["lat"] - 36.850) < 0.002]
    assert len(near_jetty) == 1


def test_inland_pier_is_dropped():
    assert not any(abs(s["lon"] - 11.065) < 0.001 for s in spots())


def test_breakwater_faces_the_sea_east_and_is_a_pier():
    jetty = next(s for s in spots() if abs(s["lat"] - 36.850) < 0.002)
    assert jetty["structure"] == "pier"
    assert abs(jetty["shoreNormalDeg"] - 90) <= 20
    assert jetty["names"]["fr"] == "Jetée de Kélibia"


def test_beach_is_cut_into_segments():
    beaches = [s for s in spots() if s["structure"] == "beach"]
    assert 4 <= len(beaches) <= 6
    assert all(s["structure"] == "beach" for s in beaches)


def test_protected_area_marks_spot_restricted():
    cape = next(s for s in spots() if abs(s["lat"] - 36.805) < 0.002)
    assert cape["restricted"] is True
    assert cape["structure"] == "rocks"
    assert all(not s["restricted"] for s in spots() if s is not cape and s["lat"] > 36.82)


def test_every_spot_has_the_app_fields():
    for s in spots():
        assert set(s) >= {"id", "names", "lat", "lon", "structure", "shoreNormalDeg", "cellId", "restricted", "source"}
        assert s["source"] == "osm"


def test_static_score_prefers_structure_and_drop_off():
    from build_spots import add_static_scores
    a = {"structureValue": 0.9, "depth50m": -8.0}
    b = {"structureValue": 0.6, "depth50m": -1.0}
    add_static_scores([a, b])
    assert a["staticScore"] > b["staticScore"]
    assert 0 <= b["staticScore"] <= 1
    assert "structureValue" not in a  # internal field removed from the output


def test_missing_depth_counts_as_middle_drop_off():
    from build_spots import add_static_scores
    a = {"structureValue": 0.6, "depth50m": None}
    add_static_scores([a])
    assert a["staticScore"] == round(0.4167 * 0.6 + 0.3333 * 0.5 + 0.25 * 0.5, 3)


def test_governorate_is_the_nearest_harbour_point():
    from build_spots import governorate_of
    assert governorate_of(36.85, 11.10) == "nabeul"
    assert governorate_of(33.88, 10.10) == "gabes"


def test_overrides_add_and_remove():
    from build_spots import apply_overrides
    spots = [{"id": "spot-a", "lat": 36.85, "lon": 11.10}]
    rows = [
        {"action": "remove", "id": "spot-a"},
        {"action": "add", "id": "", "lat": "36.9", "lon": "11.12", "structure": "rocks", "name_en": "X", "name_fr": "X", "name_ar": "X"},
    ]
    out = apply_overrides(spots, rows)
    assert [s["lat"] for s in out] == [36.9]
    assert out[0]["structure"] == "rocks" and out[0]["source"] == "override"
