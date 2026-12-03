"""Sea temperature, sea level and currents 2016–2025 from the CMEMS Mediterranean reanalysis (plan Task 15).

Writes .cache/cmems/<cellId>.csv (time,sstC,seaLevelM,currentKmh) for fetch-open-meteo.ts.
Needs a free Copernicus Marine account: environment variables CMEMS_USER and CMEMS_PASS
(GitHub secrets of the same names). Owner's decision 2026-12-02; if this source blocks,
fall back to Open-Meteo only for 2023–2025 (see README.md).
    pip install copernicusmarine xarray netCDF4 pandas
    .venv/bin/python percentiles/fetch_cmems.py
"""
import json
import os
from pathlib import Path

import numpy as np
import pandas as pd
import xarray as xr

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache" / "cmems"
YEARS = range(2016, 2026)
BOX = dict(minimum_longitude=7.0, maximum_longitude=12.0, minimum_latitude=30.0, maximum_latitude=37.6)

# Daily datasets of MEDSEA_MULTIYEAR_PHY_006_004, ids checked with `copernicusmarine describe` on 2026-12-03
# (time coverage 1987-01-01 to 2026-10-31). Hourly currents and sea level also exist (…_PT1H-m), not used yet.
DATASETS = {
    "thetao": "cmems_mod_med_phy-temp_my_4.2km_P1D-m",  # sea temperature (°C), surface level
    "zos": "cmems_mod_med_phy-ssh_my_4.2km_P1D-m",  # sea surface height (m)
    "uo,vo": "cmems_mod_med_phy-cur_my_4.2km_P1D-m",  # eastward / northward current (m/s)
}


def nearest_sea_series(field: xr.DataArray, lat: float, lon: float) -> xr.DataArray:
    """Time series at the grid point nearest to (lat, lon) that has sea data (never a land/NaN point)."""
    has_data = field.isel(time=0).notnull()  # land is NaN at every time step: one step is enough
    lats, lons = np.meshgrid(field.latitude, field.longitude, indexing="ij")
    distance = np.where(has_data, (lats - lat) ** 2 + ((lons - lon) * np.cos(np.radians(lat))) ** 2, np.inf)
    i, j = np.unravel_index(np.argmin(distance), distance.shape)
    return field.isel(latitude=i, longitude=j)


def monthly_offsets(cmems: pd.Series, open_meteo: pd.Series) -> dict[int, float]:
    """Check 3: mean difference CMEMS − Open-Meteo per calendar month on the overlap years, so the
    hindcast and the live forecast (Open-Meteo) share one scale. Subtract it from the CMEMS series."""
    both = pd.concat({"c": cmems, "o": open_meteo}, axis=1).dropna()
    return (both["c"] - both["o"]).groupby(both.index.month).mean().to_dict()


def download():
    import copernicusmarine  # only needed for the real download, not for the tests

    copernicusmarine.login(username=os.environ["CMEMS_USER"], password=os.environ["CMEMS_PASS"], force_overwrite=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    for variables, dataset in DATASETS.items():
        for year in YEARS:
            out = CACHE / f"{dataset}-{year}.nc"
            if out.exists():
                continue  # resumable
            copernicusmarine.subset(
                dataset_id=dataset, variables=variables.split(","), **BOX,
                start_datetime=f"{year}-01-01T00:00:00", end_datetime=f"{year}-12-31T23:59:59",
                minimum_depth=0, maximum_depth=2, output_filename=out.name, output_directory=str(CACHE),
            )


def write_cells():
    cells = json.loads((ROOT.parent / "site" / "cells.json").read_text())
    sst = xr.open_mfdataset(str(CACHE / f"{DATASETS['thetao']}-*.nc"))["thetao"].isel(depth=0)
    ssh = xr.open_mfdataset(str(CACHE / f"{DATASETS['zos']}-*.nc"))["zos"]
    cur = xr.open_mfdataset(str(CACHE / f"{DATASETS['uo,vo']}-*.nc")).isel(depth=0)
    speed_kmh = np.hypot(cur["uo"], cur["vo"]) * 3.6  # m/s → km/h

    for cell in cells:
        table = pd.DataFrame({
            "sstC": nearest_sea_series(sst, cell["lat"], cell["lon"]).to_series(),
            "seaLevelM": nearest_sea_series(ssh, cell["lat"], cell["lon"]).to_series(),
            "currentKmh": nearest_sea_series(speed_kmh, cell["lat"], cell["lon"]).to_series(),
        })
        # Daily products: spread each day's value over its 24 hours (check 1).
        hourly = table.resample("1h").ffill()
        # TODO(check 3): subtract monthly_offsets() against Open-Meteo 2023–2025 once that data is cached.
        hourly.round(3).to_csv(CACHE / f"{cell['id']}.csv", index_label="time", date_format="%Y-%m-%dT%H:%M:%SZ")
        print(cell["id"])


if __name__ == "__main__":
    download()
    write_cells()
