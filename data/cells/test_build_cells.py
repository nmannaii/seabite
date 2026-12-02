from build_cells import build_cells, cell_for

CELLS = build_cells()
IDS = {c["id"] for c in CELLS}


def test_sea_point_off_kelibia_is_kept():
    assert cell_for(36.85, 11.15)["id"] in IDS


def test_inland_point_is_dropped():
    # Kairouan. (35.8, 10.6) from the plan is 4 km from Sousse beach: its cell centre is at sea.
    assert cell_for(35.68, 10.10)["id"] not in IDS


def test_point_60_km_offshore_is_dropped():
    assert cell_for(36.25, 11.75)["id"] not in IDS  # ~60 km east of Hammamet / Cap Bon


def test_gabes_is_in_the_gulf():
    cell = next(c for c in CELLS if c["id"] == cell_for(33.9, 10.3)["id"])
    assert cell["gabes"] is True


def test_north_coast_is_not_in_the_gulf():
    assert all(not c["gabes"] for c in CELLS if c["lat"] > 36)


def test_no_cells_around_pantelleria():
    assert cell_for(36.78, 11.98)["id"] not in IDS  # Italian island inside the box
