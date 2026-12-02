# Star percentiles

Builds `site/percentiles.json`: for each forecast cell, month and species group, the deciles of the hourly
catch-rate index over a 2016–2025 hindcast (spec 14 §6.1, plan Task 15). The app places a forecast hour
among these deciles to give 1–5 stars.

## Steps

1. `cells/build_cells.py` → `site/cells.json` (333 cells within 30 km of the Tunisian coast).
2. `percentiles/fetch_cmems.py` → `.cache/cmems/<cell>.csv` (sea temperature, sea level, currents).
   Needs a free [Copernicus Marine](https://marine.copernicus.eu) account: secrets `CMEMS_USER`, `CMEMS_PASS`.
3. `percentiles/fetch-open-meteo.ts` → `.cache/hindcast/<cell>.json` (weather from the ERA5 archive,
   waves from `era5_ocean`, joined with step 2). About 170,000 weighted calls in total, so it runs daily
   with a budget of 8,000 and finishes in about three weeks. Resumable.
4. `percentiles/build-percentiles.ts` → `site/percentiles.json` (needs `site/species.json`).

| Covariate | Source |
|----|----|
| wind, gusts, direction, cloud, pressure, weather code | Open-Meteo ERA5 archive |
| waves | Open-Meteo marine `era5_ocean` |
| SST, sea level, currents | CMEMS `MEDSEA_MULTIYEAR_PHY_006_004` |

Open-Meteo has no sea temperature or sea level before 2023, and the ERA5 archive returns no SST
(checked 2026-12-02); that is why CMEMS is needed for 10 years.

## Checks to record here before the first real run

| # | Question | Answer |
|---|----|----|
| 1 | Are the reanalysis surface fields hourly, or daily only? (`DATASETS` in `fetch_cmems.py`) | not checked yet |
| 2 | Does its sea level include tides? If not, the Gulf of Gabès tide term uses Open-Meteo 2023–2025 | not checked yet |
| 3 | Monthly offset CMEMS − Open-Meteo for SST and current on 2023–2025 (`monthly_offsets`) | not computed yet |

## Fallback

If CMEMS blocks this task for more than a day of work: use Open-Meteo only for 2023–2025 (its marine
API has SST, sea level and currents from 2023), set `hindcast.from` to `2023-01-01`, and say so here.
The app does not change.
