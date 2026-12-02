import numpy as np
import pandas as pd
import xarray as xr

from fetch_cmems import monthly_offsets, nearest_sea_series


def tiny_dataset():
    """3×3 grid; the cell's nearest grid point (top-left) is land (NaN)."""
    times = pd.date_range("2023-01-01", periods=4, freq="D")
    sst = np.full((4, 3, 3), 18.0)
    sst[:, 2, 0] = np.nan  # land at lat 37.0, lon 11.0
    sst[:, 2, 1] = 19.5  # nearest SEA point to (36.98, 11.02)
    return xr.Dataset({"thetao": (("time", "latitude", "longitude"), sst)},
                      coords={"time": times, "latitude": [36.8, 36.9, 37.0], "longitude": [11.0, 11.1, 11.2]})


def test_never_picks_a_land_point():
    series = nearest_sea_series(tiny_dataset()["thetao"], 36.98, 11.02)
    assert not series.isnull().any()
    assert float(series[0]) == 19.5


def test_bias_offset_per_month():
    t = pd.date_range("2023-01-01", periods=60, freq="D")
    cmems = pd.Series(20.0, index=t)
    open_meteo = pd.Series(19.0, index=t)
    open_meteo[t.month == 2] = 18.0
    offsets = monthly_offsets(cmems, open_meteo)
    assert offsets[1] == 1.0 and offsets[2] == 2.0
    corrected = cmems - t.month.map(offsets).to_numpy()
    assert (corrected[t.month == 2] == 18.0).all()
