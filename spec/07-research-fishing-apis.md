# 07: Research: fishing-spot and 7-day marine-conditions APIs for Tunisia

Research date: **2026-10-13**. Scope: the rewrite of Albahaar, a free sea-fishing assistant for Tunisia with no premium tier, no ads and no revenue.

Questions answered:

1.  "Best fishing spots near X"
2.  "Fishing conditions for the next 7 days at X": wind, waves and swell, SST, currents, tides, sun and moon, solunar periods, and a bite score

Conventions:

- **\[V\]**: verified on 2026-10-13 against an official page or by a live request (`curl`) from this machine.
- **\[S\]**: from a secondary source such as a forum, a third-party listing or a search snippet. Treat it as indicative.
- **\[U\]**: could not be verified. Confirm it before relying on it.
- Prices are as published on 2026-10-13. Nothing in this document is legal advice: licence readings are a developer's summary.

## 0. TL;DR

- **No public API answers "best fishing spot near X"** for Tunisia, or anywhere else. Fishbrain, FishAngler, Fishing Points, Anglr, iAngler and Navionics/Garmin expose no spot or hotspot API (section 1.1). Tides4Fishing has no API. We must build the ranking ourselves from open data: OSM structures, EMODnet/GEBCO depth, EMODnet seabed habitat, OBIS/GBIF fish occurrences, our own curated list and user catch logs, combined with forecast-based scoring.
- **Open-Meteo covers almost all of need (2) with no API key**:
  - **Weather**: ECMWF IFS 0.25°, up to 16 days.
  - **Marine**: waves, swell, SST, currents and sea level including tide, up to 8 days.
  - **Verified at Gabès, Sousse, La Goulette and Bizerte**: every variable was returned for 8 days. The Gabès sea level swings about 1.6 m, against about 0.3 m in the north. Its free tier is explicitly for "private or non-profit … apps that do not have subscriptions or advertising". Albahaar fits if it is run privately or as a non-profit; confirm in writing if a company operates it.
- **Commercially unambiguous back-ups**:
  - **Copernicus Marine (CMEMS) MED**: waves at 1/24°, a 10-day forecast. Physics at 1/24° gives tides, currents and SST. It is free, and its licence allows use "for any purpose" with attribution.
  - **ECMWF open data**: CC BY 4.0, 15 days, wind and waves.
  - **Self-hosted Open-Meteo**: AGPL code, with CC BY 4.0 data on AWS.
- **Sun, moon and solunar**: compute them on the device with `suncalc` 2.1.1 (BSD-2). It now returns moon `transit` and `lowerTransit`, which give the major periods directly. No solunar API is needed (api.solunar.org was unreachable).
- **Paid APIs are poor value at our budget**:
  - Stormglass: the free tier is 10 requests per day and non-commercial; a commercial plan costs €49 per month.
  - Windy Point Forecast: the free key returns **randomly shuffled** data; the paid plan is €990 per year.
  - WorldTides: per-user caching only, with no sharing between users.
  - Meteomatics: the free tier is non-commercial, with 15 basic parameters.
- **Recommended architecture**: a small backend that proxies and caches (€0–15 per month), with Open-Meteo as primary and CMEMS or self-hosting as fallback. Tides come from Open-Meteo or CMEMS sea level, plus optional FES2022/pyTMD harmonics for Gabès. Spots come from an offline weekly pipeline. The hourly score is a transparent, weighted heuristic with a safety gate, calibrated later on catch logs.

## 1. Part A: "best fishing spots near X"

### 1.1 Fishing apps and chart vendors (direct "spot" APIs)

| Source | What it would give | Public API? | Coverage of Tunisia | Terms and notes | Status |
|----|----|----|----|----|----|
| Fishbrain | Catch maps and spots (the app claimed about 1.7M locations in 2018) | **None found**. Only vendor case studies exist, such as Fishbrain using Mapbox | User content, worldwide | Scraping the app or website is not an option. Content belongs to Fishbrain or its users. | \[S\] ([Mapbox case study](https://www.mapbox.com/ja/showcase/fishbrain), [AndroidHeadlines 2018](https://www.androidheadlines.com/2018/05/fishbrain-is-first-to-use-new-ml-tools.html)) |
| FishAngler | Spots and catch logs | **None found**. The app itself consumes FishBase, NHD, NOAA and USGS data | US-centric | n/a | \[S\] (search, no developer docs found) |
| Fishing Points, Anglr, iAngler | Spots, logs | **None found** | n/a | n/a | \[U\] (no developer pages found) |
| Navionics (Garmin) | Charts. "Hotspots" exist only as a consumer feature | Navionics Web API and Mobile SDK give **chart display only**, by request | Global charts | Standard tier: free viewer, "display of additional features on top of charts is not allowed", and the service must be free to end users. Enhanced tier: paid yearly, allows overlays. No hotspot dataset is exposed. | \[S\] ([Garmin developer: marine charts web](https://developer.garmin.com/marine-charts/web/), [request form](https://garmin.com/en-GB/forms/navionics-web-api)) |
| Tides4Fishing / Tablademareas | Tide tables, solunar charts, fishing pages | **No API, widget licence or developer access** on the site. Footer: "All rights reserved" | Has an Africa section. Tunisian ports were not checked. | Do not scrape. | \[V\] ([tides4fishing.com](https://tides4fishing.com/)) |
| Solunar.org | Solunar times | `api.solunar.org` and `www.solunar.org` refused connections (ECONNREFUSED) on 2026-10-13 | n/a | Treat it as unavailable. Compute solunar times locally (section 2.5). | \[V\] (connection refused) |

**Conclusion**: no vendor sells or gives away "best spots near X". The ranking must come from our own data (section 3.2).

### 1.2 Open geodata and biodiversity sources usable as spot signals

1.  OpenStreetMap via Overpass. Candidate spot geometry

    - **Returns**: features tagged `leisure=fishing`, `fishing=*`, `man_made=pier|breakwater|groyne`, `natural=beach`, plus `harbour=*`, `leisure=marina`, `natural=cliff|bare_rock` near the coastline, and the coastline itself (`natural=coastline`).

    - **Tunisia coverage** \[V\], from a live Overpass query on 2026-10-13 over the whole country. There were 823 features:

      | Tag          | Count |
      |--------------|-------|
      | `man_made=pier` | 403   |
      | `natural=beach` | 280   |
      | `man_made=breakwater` | 103   |
      | `man_made=groyne` | 34    |
      | `leisure=fishing` | 2     |
      | `fishing=no` | 1     |

      OSM is good for **structures** (jetties and breakwaters are classic shore-fishing spots). It is nearly empty for explicit fishing tags.

    - **Licence**: ODbL. You must credit "© OpenStreetMap contributors" and make clear the data is ODbL. If you "alter or build upon our data, you may distribute the result only under the same license" ([osm.org/copyright](https://www.openstreetmap.org/copyright)) \[V\]. Consequence: if we publish our derived spot database built on OSM geometry, that database is share-alike (ODbL). Keep curated or user data in a separate table, joined at runtime, to limit the share-alike scope. Confirm this with the [OSMF community guidelines](https://wiki.osmfoundation.org/wiki/Licence/Community_Guidelines) \[U\].

    - **Usage limits**: the public `overpass-api.de` guideline is about 10,000 requests and about 1 GB per day. For regular, automated use the OSM wiki says to "divide those numbers by 100" (about 100 queries per day). Commercial users should self-host or pay. Requests must send a User-Agent ([Overpass manual](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html), [OSM wiki](https://wiki.openstreetmap.org/wiki/Overpass_API)) \[V\]. **Never call Overpass from the app.** Run one country-wide extraction per week in the backend, or use the free Geofabrik `tunisia-latest.osm.pbf` extract \[U: URL not re-checked\].

    - **Caching**: unlimited, since it is our own copy under ODbL.

    - **Sample request** (the one used for the counts above):

    ``` bash
    curl -A "albahaar/1.0 (contact@example)" --data-urlencode 'data=
    [out:json][timeout:120];
    area["ISO3166-1"="TN"][admin_level=2]->.a;
    ( nwr["leisure"="fishing"](area.a); nwr["fishing"](area.a);
      nwr["man_made"~"^(pier|breakwater|groyne)$"](area.a);
      nwr["natural"="beach"](area.a); );
    out tags center;' https://overpass-api.de/api/interpreter
    ```

2.  EMODnet Bathymetry and GEBCO. Depth and drop-offs

    - **EMODnet Bathymetry REST** \[V\]:
      - `GET https://rest.emodnet-bathymetry.eu/depth_sample?geom=POINT(lon lat)` returns min, max, avg, stdev and a smoothed depth.
      - `depth_profile?geom=LINESTRING(...)` returns a depth profile along a line ([rest.emodnet-bathymetry.eu](https://rest.emodnet-bathymetry.eu/)).
      - A live test off Gabès, `POINT(10.35 33.95)`, returned `avg -18.9 m` with reference **GEBCO2024**. In Tunisian waters EMODnet falls back to GEBCO.
      - OGC services (WMS, WCS, WMTS) exist on `ows.emodnet-bathymetry.eu`. The DTM is about 115 m (1/16 arc-minute) where survey data exists ([DTM 2024 record](https://emodnet.ec.europa.eu/geonetwork/srv/api/records/034e7908-31a2-4f51-8a90-b40593930551)) \[S\].
    - **EMODnet licence**: the data policy page was not reachable (404). The habitat product is stated as CC BY 4.0 \[S\] ([EMODnet catalogue](https://emodnet.ec.europa.eu/geonetwork/emodnet/api/records/b17f3c56-1087-473f-8dfd-5c55c3e89efa)). Assume CC BY 4.0 for bathymetry \[U\].
    - **GEBCO grid**: "placed in the public domain and may be used free of charge", including to "commercially exploit" it. Acknowledge the source, and do not use it for navigation ([GEBCO terms](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use)) \[S\]. Best practice: download the GEBCO 2024 or 2025 GeoTIFF tile for 7–12°E, 32–38°N once and sample it locally. This needs no API and has no limits.
    - **Use**: depth at the spot, and depth gradient within 200–500 m (drop-offs). Classify spots as shallow flats, channel or drop-off.

3.  EMODnet Seabed Habitats (EUSeaMap). Rock, Posidonia, sand

    - **Returns**: broad-scale predicted habitats (EUNIS) and substrate. WMS at `https://ows.emodnet-seabedhabitats.eu/emodnet_view/wms` \[S\] ([listing](https://dgi-training.prod.derilinx.com/dataset/emodnet-seabed-habitats)).
    - **Coverage**: the EUSeaMap extent includes the Mediterranean \[S\]. **Coverage of Tunisian waters is not confirmed** \[U\]. Run a `GetCapabilities` or `GetFeatureInfo` request at Tunisian points before relying on it.
    - **Licence**: CC BY 4.0 for the 2023 substrate product \[S\].
    - **Use**: Posidonia meadows, rocky reefs and sand-rock edges are strong predictors for sparids (bream) and seabass.

4.  EMODnet Human Activities

    - Layers for ports, aquaculture and protected areas. Use them for exclusions (MPAs, port no-go zones) and for structure (aquaculture cages attract fish). Endpoints and licence were not checked individually \[U\].

5.  OBIS: marine species occurrences

    - **API**: `https://api.obis.org/v3/occurrence` and `/v3/statistics`. No key is needed.
    - **Tunisia coverage** \[V\]: a live query with a box of 7.5–12°E, 33–38°N and taxonid 10194 (Actinopterygii) returned **6,257 records, 268 species and 21 datasets**, covering 1905–2026. It includes INSTM trawl surveys, for example `catalogNumber INSTM-TRAWL-001180`.
    - **Licence**: per dataset. CC0, CC BY or CC BY-NC are allowed ([OBIS manual](https://manual.obis.org/data_publication.html)) \[S\]. Filter on the `license` field and keep CC0 and CC BY for the derived score.
    - **Caveat**: trawl survey points are offshore and depth-biased. Use them as a regional "species present" signal, not as spot locations.

    ``` bash
    curl 'https://api.obis.org/v3/statistics?geometry=POLYGON((7.5%2033,12%2033,12%2038,7.5%2038,7.5%2033))&taxonid=10194'
    curl 'https://api.obis.org/v3/occurrence?geometry=POLYGON((...))&taxonid=10194&size=5000&fields=scientificName,decimalLatitude,decimalLongitude,depth,date_year,license'
    ```

6.  GBIF: species occurrences, including iNaturalist research-grade records

    - **API**: `https://api.gbif.org/v1/occurrence/search`. No key is needed for search. Use the download API for bulk.
    - **Tunisia coverage** \[V\]: `country=TN&familyKey=5068` (Sparidae) with coordinates returned **427 records**: CC BY 4.0 244, CC0 101, CC BY-NC 82.
    - **Gotcha** \[V\]: in the current GBIF backbone the old `classKey=204` (Actinopterygii) returns 0. Query by order or family keys instead (for example Sparidae 5068, Moronidae and Serranidae), or rely on OBIS taxon ids.
    - **Licence**: per record (CC0, CC BY or CC BY-NC). Respect each record's licence and cite the GBIF download DOI.

    ``` bash
    curl 'https://api.gbif.org/v1/occurrence/search?country=TN&familyKey=5068&hasCoordinate=true&limit=300&facet=license'
    ```

7.  iNaturalist API

    - **Tunisia coverage** \[V\]: `place_id=7312` (Tunisia) plus `taxon_id=47178` (Actinopterygii) returned **449 observations**. 292 of them carry a CC0, CC BY or CC BY-NC licence.
    - **Limits**: the documented throttle is 100 requests per minute. iNaturalist asks for ≤60 per minute and \<10,000 per day, and may block without notice ([forum quoting the API docs](https://forum.inaturalist.org/t/discrepancy-between-documented-rate-limit-observed-rate-limit/8612), [pyinaturalist](https://pyinaturalist.readthedocs.io/en/stable/user_guide/advanced.html)) \[S\].
    - **Licence**: the default observation licence is CC BY-NC ([iNat help](https://help.inaturalist.org/en/support/solutions/articles/151000173511)) \[S\]. A third-party ToS mirror quotes a clause against using "any iNaturalist Content for commercial purpose" ([tosdr](https://edit.tosdr.org/documents/1497)) \[S\]. The live terms page returned 403 to us \[U\].
    - **Recommendation**: take iNat data **through GBIF** (research-grade only, licence per record) rather than calling iNat directly.

8.  Global Fishing Watch (GFW): commercial fishing effort

    - **Returns**: the 4Wings API gives AIS-derived "apparent fishing effort" as tiles or reports (dataset `public-global-fishing-effort:latest`), with spatial-resolution `LOW` or `HIGH`. `HIGH` means 0.01° per a secondary document \[S\].
    - **Licence** \[V\]: CC BY-NC 4.0. "Global Fishing Watch APIs are only available for non-commercial purposes", meaning "not intended (primarily or materially) for or directed towards commercial advantage or monetary compensation". Attribution: "Powered by Global Fishing Watch." with a link ([GFW licence and rate limits](https://globalfishingwatch.org/our-apis/documentation/docs/license-rate-limits)). A token is required.
    - **Limits** \[V\]: 50,000 requests per day and 1,500,000 per month per user. Over the limit you get HTTP 429 and a 24-hour block (30 days for the monthly limit). Storing data locally is encouraged.
    - **Value for Albahaar**: low to medium. It shows trawler and seiner grounds offshore, which is not shore-angler spots, and coastal small-scale boats often lack AIS. Use it only as an **offline regional feature** such as productive banks for boat anglers, if Albahaar qualifies as non-commercial. Do not display raw vessel tracks.
    - **Request shape** \[S\] ([GFW 2025 workflows PDF](https://globalfishingwatch.org/our-apis/assets/2025_GFW_API_Workflows.pdf)):

    ``` bash
    curl -X POST -H "Authorization: Bearer $GFW_TOKEN" -H 'Content-Type: application/json' \
     'https://gateway.api.globalfishingwatch.org/v3/4wings/report?spatial-resolution=LOW&temporal-resolution=MONTHLY&group-by=GEARTYPE&datasets[0]=public-global-fishing-effort:latest&date-range=2025-01-01,2025-12-31&format=JSON' \
     -d '{"geojson": {"type":"Polygon","coordinates":[[[7.5,33],[12,33],[12,38],[7.5,38],[7.5,33]]]}}'
    ```

9.  Google Places and Foursquare (POI search)

    - **Google Places (New)** \[V\] ([Place types](https://developers.google.com/maps/documentation/places/web-service/place-types)):
      - There is **no generic `fishing` type**.
      - Table A (filterable) has `fishing_pier` (added 2026-02-12), `fishing_charter`, `fishing_pond`, `marina` and `beach`.
      - Caching \[S\]: `place_id` may be cached. The May 2025 service terms allow lat/lng caching for at most 30 days ([Maps service terms 2025-05](https://cloud.google.com/archive/maps-platform/terms/maps-service-terms-20250501)). Building our own spot database from Places results is therefore **not allowed**.
      - It is a billed API; the free credit was not re-checked \[U\].
      - Verdict: optional, live, at query time only. Do not use it as a data source.
    - **Foursquare Places API**:
      - Pro endpoints are free for 0–500 calls, then \$15 CPM up to 100k calls ([Foursquare pricing](https://foursquare.com/pricing/)) \[S\].
      - Sparse POIs for Tunisian fishing.
      - The **FSQ OS Places** open dataset is an alternative for a one-off import ([blog](https://openplacesapi.com/blog/fsq-os-places-free-place-search)) \[S\]. Licence not verified \[U\].
    - **Windy Webcams**: the free tier serves low-resolution images only, with attribution required \[S\] ([Windy forum](https://community.windy.com/topic/32556/webcams-api-free-tier-usage-in-an-app)). Nice-to-have: "see the sea now" at a spot.

10. Tunisia-specific sources

    - **INSTM**: its marine data flows into SeaDataNet (CTD and bottle data) and, from the test above, into OBIS (INSTM trawl surveys). It has a FerryBox on the C/F Carthage. **No INSTM public API was found** ([SeaDataNet poster](https://www.seadatanet.org/content/download/3428/file/S3P019_IMDIS2018_Poster_TunisianDM_Barraj.pdf)) \[S\].
    - **data.gov.tn**: the national portal has APIs, but no fisheries or marine datasets were confirmed \[U\].
    - **Best "Tunisia-specific" source**: a **curated list** built by the team and local anglers (spot, type, species, season, access, legal notes), plus Albahaar users' catch logs. This will beat any proxy within a season.

## 2. Part B: 7-day conditions APIs

### 2.1 Matrix: who provides what over Tunisian coastal waters

| Provider | Wind and pressure | Waves and swell | SST | Currents | Tides | Sun and moon | Horizon | Free tier | Licence and commercial use |
|----|----|----|----|----|----|----|----|----|----|
| **Open-Meteo Forecast + Marine** | Yes (ECMWF IFS 0.25, ICON, GFS, AROME…) | Yes (MFWAM 0.08°, ECMWF WAM, GFS-Wave, DWD EWAM 0.05°) | Yes | Yes (MeteoFrance SMOC 0.08°) | `sea_level_height_msl` "including tides". "Accuracy at coastal areas is limited" | Sunrise and sunset (forecast API) | Forecast 16 days, marine 8 days \[V\] | 600 per minute, 5,000 per hour, 10,000 per day, about 300k per month. No key. | Data CC BY 4.0. Free tier non-commercial (see 2.2) |
| **Copernicus Marine MED** (WAV 006_017, PHY 006_013) | No (forcing only) | Yes, 1/24° (about 4 km), hourly, **10-day forecast**, updated twice daily \[V\] | Yes (PHY, 1/24°) | Yes (PHY, 15-min and hourly, with or without tide) | Yes (PHY `ssh` includes tides; a de-tided variant exists) | No | 10 days for waves \[V\]. PHY horizon not stated on the page \[U\] (about 10 days by design) | Free account | Free, "for any purpose", attribution (see 2.3) |
| **ECMWF open data** | 10u, 10v, msl | swh, mwp, mwd, pp1d (IFS wave) | No | No | No | No | 15 days (00z and 12z), 0.25° \[V\] | 500 simultaneous connections. Only the last 12 runs are kept | CC BY 4.0, commercial use allowed, "Provided by: ECMWF" \[V\] |
| **NOAA GFS / GFS-Wave (NOMADS)** | Yes | Yes (0.16° and 0.25°) | Yes (GFS) | No | No | No | 16 days | Throttling. "120 hits/min" is from a forum, not NOAA \[S\] | US public domain \[U\] |
| **Stormglass** | Yes (multi-source) | Yes | Yes | Yes | Extremes and sea-level endpoints | `/astronomy/point` | Not stated \[U\] (≈10 days \[S\]) | **10 requests per day, not for commercial use** \[V\] | Small €19 per month for 500 per day; Medium €49 per month for 5,000 per day, commercial use \[V\] |
| **Windy Point Forecast** | Yes (GFS, ICON-EU, AROME…, **no ECMWF**) | gfsWave, iconEuWave, cmems | No | `currents`, `currentsTide` | No | No | Not stated \[U\] | Testing key: 500 per day, **"randomly shuffled and slightly modified data"**, development only \[V\] | Professional €990 per year, 10,000 per day \[V\] |
| **Meteomatics** basic | Yes | Not in the basic set \[U\] | \[U\] | \[U\] | No | Yes (sun) | 10 days | 500 per day, 50 per minute, 15 basic parameters \[S\] | "Strictly for non-commercial use only" \[S\] |
| **WorldTides** | No | No | No | No | Yes (extremes and heights, datums LAT, MSL, CD) | No | 7-day examples \[V\] | 100 credits on sign-up | From \$4.99 per month for 20k credits. **One response per end-user, no redistribution** \[V\] |
| **Local libraries** (suncalc, astronomy-engine) | No | No | No | No | No | Yes (all) | Unlimited | Free | BSD-2 (suncalc) \[V\] |

### 2.2 Open-Meteo: details (primary candidate)

- **Terms** \[V\] ([open-meteo.com/en/terms](https://open-meteo.com/en/terms)):

  - Free use is limited to "Less than 10'000 API calls per day, 5'000 per hour and 600 per minute".
  - Non-commercial examples include "private or non-profit websites or apps that do not have subscriptions or advertising".
  - Commercial examples include "apps that have subscriptions or display advertisements" and "Integrating our service into commercial products".

- **Reading for Albahaar**: no ads and no subscriptions makes it non-commercial **if the operator is a private person or a non-profit**. If a company publishes Albahaar, it may count as a "commercial product" even when free. **Action: email info@open-meteo.com for written confirmation**, or plan the self-host fallback.

- **Paid plans** \[V\] ([pricing](https://open-meteo.com/en/pricing)):

  - API Standard: 1M calls per month.
  - API Professional: 5M calls per month.
  - **Prices are not shown on the page** ("customer portal"); they were not verified \[U\].

- **Licence and attribution** \[V\] ([licence](https://open-meteo.com/en/licence)): CC BY 4.0. "You must include a link next to any location Open-Meteo data are displayed", for example "Weather data by Open-Meteo.com". Underlying sources keep their own licences (Copernicus Marine, ECMWF CC BY 4.0, Météo-France, NOAA…).

- **Caching**: no restriction is stated. CC BY 4.0 allows storing and redistributing with attribution.

- **Self-host fallback** \[V\] ([open-meteo/open-data](https://github.com/open-meteo/open-data)):

  - Code is AGPL-3.0 \[S\].
  - The open-data bucket `s3://openmeteo` is CC BY 4.0 and holds `ecmwf_ifs025`, `ecmwf_wam025`, `meteofrance_wave`, `meteofrance_currents`, `meteofrance_sea_surface_temperature`, `ncep_gfswave025`, `dwd_ewam` and others.
  - Run `ghcr.io/open-meteo/open-meteo sync … && serve`. This removes all quota and terms risk, at the cost of a VPS.

- **Live verification** (2026-10-13, 8 days, hourly):

  | Requested point | Grid cell returned | Waves (m) | SST (°C) | Sea level MSL range (m) | Current (km/h) |
  |----|----|----|----|----|----|
  | Gabès 33.90, 10.20 | 33.958, 10.208 | 0.14–1.04 | 25.3–26.4 | **−1.06 … +0.56 (≈1.6 m)** | 0–0.3 |
  | Sousse 35.83, 10.65 | 35.958, 10.708 | 0.14–0.84 | 24.8–25.6 | −0.49 … −0.21 | 0–0.3 |
  | La Goulette 36.85, 10.35 | 36.875, 10.458 | 0.10–0.92 | 23.4–24.2 | −0.53 … −0.23 | 0–0.3 |
  | Bizerte 37.27, 9.87 | 37.375, 9.958 | 0.12–0.96 | 23.7–24.0 | −0.55 … −0.22 | 0–0.8 |

  Notes:

  - Points snap to the nearest **sea** cell, up to about 14 km away (Sousse, Bizerte). Store the returned cell and query by cell, not by user GPS.
  - The Gabès tide range matches the known macro-tidal regime. The north is micro-tidal, so tide weight in the score must vary by region.

``` bash
# Marine, 8 days, hourly
curl 'https://marine-api.open-meteo.com/v1/marine?latitude=33.90&longitude=10.20&hourly=wave_height,wave_direction,wave_period,wind_wave_height,swell_wave_height,swell_wave_direction,swell_wave_period,sea_surface_temperature,sea_level_height_msl,ocean_current_velocity,ocean_current_direction&forecast_days=8&timezone=Africa%2FTunis'
# Weather, 7-16 days
curl 'https://api.open-meteo.com/v1/forecast?latitude=33.90&longitude=10.20&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,cloud_cover,precipitation,temperature_2m&daily=sunrise,sunset&models=ecmwf_ifs025&forecast_days=7&timezone=Africa%2FTunis&wind_speed_unit=kmh'
# Batch: comma-separated latitude=..,..&longitude=..,.. returns several cells in one call (counts as several calls)
```

### 2.3 Copernicus Marine Service (CMEMS): Mediterranean products

- **Waves**: [MEDSEA_ANALYSISFORECAST_WAV_006_017](https://data.marine.copernicus.eu/product/MEDSEA_ANALYSISFORECAST_WAV_006_017/description) \[V\].
  - 1/24°, hourly, 2 cycles per day, **10-day forecast**, 20 variables (Hs total, wind sea, swell 1 and 2, periods, directions, max wave height, Stokes drift). DOI 10.48670/mds-00373.
  - Dataset id \[V, STAC\]: `cmems_mod_med_wav_anfc_4.2km_PT1H-i_202311`.
- **Physics**: [MEDSEA_ANALYSISFORECAST_PHY_006_013](https://data.marine.copernicus.eu/product/MEDSEA_ANALYSISFORECAST_PHY_006_013/description) \[V\].
  - NEMO with tides, 1/24°, 141 levels, daily update. Variables: currents with and without tide, SSH total, no-tide and detided, temperature (SST and bottom), salinity, mixed layer depth.
  - Dataset ids \[V, STAC, the 202611 versions are current\]:
    - `cmems_mod_med_phy-ssh_anfc_4.2km_PT15M-i` (15-min SSH: **tide curve, so high and low can be derived**)
    - `cmems_mod_med_phy-cur_anfc_4.2km_PT15M-i`
    - `cmems_mod_med_phy-temp_anfc_4.2km-2D_PT1H-m` (renamed from `phy-tem` in the 202511 version)
  - Forecast horizon is not on the page \[U\].
- **Licence** \[V\] ([licence](https://marine.copernicus.eu/user-corner/service-commitments-and-licence)):
  - "This Licence is granted free of charge". You may distribute value-added products or derivative work "for any purpose" and redistribute originals.
  - Credit: "Generated using E.U. Copernicus Marine Service Information; \<DOIs\>", "clearly visible" on the home page or the page that gives access to the products.
  - You must keep records of use. A free account is needed for the toolbox.
  - The service is committed until 30 June 2028 (licence section 3).
  - This is the **cleanest licence for a free app run by any kind of entity**.
- **Access**: the Python `copernicusmarine` toolbox (subset to NetCDF or Zarr), or ARCO Zarr. It is **not a per-point REST API**. Pull the whole Tunisian box (≈7–12.5°E, 30–38.5°N) on the backend once per update cycle, then serve points from our own store.

``` bash
copernicusmarine subset --dataset-id cmems_mod_med_wav_anfc_4.2km_PT1H-i \
  -v VHM0 -v VMDR -v VTPK -v VHM0_SW1 -v VHM0_WW \
  -x 7 -X 12.5 -y 30 -Y 38.5 -t $(date -u +%F) -T $(date -u -d '+7 day' +%F) -o /data/cmems
copernicusmarine subset --dataset-id cmems_mod_med_phy-ssh_anfc_4.2km_PT15M-i -v zos \
  -x 7 -X 12.5 -y 30 -Y 38.5 -t $(date -u +%F) -T $(date -u -d '+7 day' +%F) -o /data/cmems
```

(Variable names `VHM0`, `zos` and the others follow the CMEMS conventions \[U\]. Check them with `copernicusmarine describe`.)

### 2.4 Tides

- **The Mediterranean is mostly micro-tidal**. In the Gulf of Gabès the range is about 1–2 m (our Open-Meteo test shows about 1.6 m over 8 days). Tides matter for shore fishing at Gabès, Djerba, Zarzis and the Kerkennah islands. Elsewhere the "tide" signal is small next to wind setup and surge.
- **Options**:
  1.  **Open-Meteo `sea_level_height_msl`** (from CMEMS/MeteoFrance at 0.08°; "includes tides"). Free, already in the marine call. Derive high and low tides by peak detection on the hourly curve. Coastal accuracy is limited \[V\].
  2.  **CMEMS MED PHY 15-min SSH** (1/24°). Better resolution and includes surge. Same peak detection.
  3.  **Self-hosted harmonic prediction**: pyTMD or PyFES with **FES2022**.
      - AVISO says FES2022 heights are "available for all uses" under its licence, after free registration (approval takes about a week). PyFES is the official code, under GPL.
      - FES2022 **currents** are scientific-use only ([AVISO FES2022](https://www.aviso.altimetry.fr/en/data/products/auxiliary-products/global-tide-fes/release-fes22.html)) \[S\].
      - Pure astronomical tide: deterministic and unlimited, so precompute a year of high/low tables per spot.
      - **Validate it against a real tide gauge in Gabès** \[U: no Tunisian gauge source found\].
  4.  **TPXO**: OSU copyright. Commercial terms were not found \[U\]. Avoid it.
  5.  **WorldTides**:
      - Pricing and terms \[V\] ([developer page](https://www.worldtides.info/developer), [API docs](https://www.worldtides.info/apidocs)): \$4.99 per month for 20k credits, 1 credit per 7-day extremes. Responses are for a single end user; the station list may be shared. Attribution is mandatory.
      - Accuracy in Tunisia was not checked \[U\].
      - Its per-user rule **forbids our cache-and-share design**, so use it only as a validation tool.
  6.  **Stormglass tide**: extremes and sea level per point, inside the 10-per-day free plan or paid plans \[S\].
- **Recommendation**:
  - Gulf of Gabès: option 1 now, with option 3 as an offline-validated upgrade.
  - Northern and eastern coasts: show "sea level / surge", not a fishing-relevant "tide", and give tides a low weight.

### 2.5 Sun, moon, solunar (compute locally)

- [suncalc](https://github.com/mourner/suncalc) 2.1.1 (npm), BSD-2 \[V\]:
  - `getTimes` gives sunrise, sunset, dawn, dusk and golden hour.
  - `getMoonIllumination` gives the phase.
  - `getMoonTimes` gives rise, set, **`transit`** and **`lowerTransit`**. The README: "Transits are reported even when the moon is below the horizon."
- **Solunar (Knight's theory)**:
  - Major periods: ±60 min around moon transit and lower transit.
  - Minor periods: ±30 min around moonrise and moonset.
  - Day rating: peaks near new and full moon, and when a major or minor period coincides with sunrise or sunset.
- Everything runs on the device with no network, so it is free and works offline at sea. Kotlin/Swift ports or `astronomy-engine` (MIT \[U\]) work for native clients.
- No solunar API is needed. Solunar.org was unreachable \[V\].

### 2.6 Rejected or secondary for (2)

- **Stormglass**: the free 10 requests per day cannot serve an app. €49 per month buys commercial use with 5,000 per day \[V\]. Keep it as a paid fallback only.
- **Windy Point Forecast**: testing data is deliberately shuffled, and Professional costs €990 per year without ECMWF \[V\]. Rejected.
- **Meteomatics**: non-commercial basic tier with 15 parameters and probably no marine variables \[S/U\]. Rejected.
- **NOMADS GFS/GFS-Wave**: free, but GRIB plumbing is needed and the resolution is coarser than CMEMS MED. Open-Meteo already repackages GFS-Wave. Not needed.

## 3. Part C: recommended architecture (€0–50 per month)

### 3.1 Overview

                ┌──────────── weekly offline pipeline (cron) ───────────────┐
    OSM Geofabrik/Overpass ─┐                                                │
    GEBCO/EMODnet depth ────┤                                                │
    EMODnet habitats (WMS) ─┼─► spot candidates ─► static features ─► spots  │
    OBIS + GBIF (CC0/BY) ───┤                                       table    │
    curated list + catch logs┘                                      (PostGIS)│
                └────────────────────────────────────────────────────────────┘
                ┌──────────── forecast ingester (every 3-6 h) ──────────────┐
    Open-Meteo forecast+marine (per coastal cell, batched) ─┐                │
      fallback: CMEMS MED WAV/PHY subset + ECMWF open data ─┼─► cell_forecast │
    FES2022 harmonic tables (Gabès spots, yearly) ──────────┘     (hourly, 8d)│
                └────────────────────────────────────────────────────────────┘
    App ──► /spots?lat&lon&r  ──► rank = static × conditions(next 7 d) × distance
        ──► /conditions?spot|lat,lon ──► cached hourly series + daily scores
        (sun / moon / solunar computed on device with suncalc)

- **Hosting**: one small VPS or free-tier PaaS running Postgres+PostGIS and a cron worker. This fits in €0–15 per month (indicative, not verified \[U\]). Self-hosting Open-Meteo for the marine and ECMWF models needs more disk; size it before choosing that route.
- **No client app ever calls a third-party API directly**. This keeps us inside Open-Meteo's 10k per day and Overpass etiquette, and gives one place to add attribution.

### 3.2 "Best spots near me": ranking without a vendor API

1.  **Candidates**:

    - OSM piers, breakwaters, groynes, harbour entrances, beaches (split into 300–500 m segments), rocky capes (`natural=cape`, `natural=cliff` or `bare_rock` within 50 m of `natural=coastline`).
    - Plus a **curated list**: seed 100–300 known Tunisian spots with local anglers, including access, legality, and MPA or port restrictions.
    - Plus spots users submit, with moderation.
    - Store a **shore normal** (azimuth facing the sea) per spot, computed from the OSM coastline. It is needed for onshore and offshore wind and swell.

2.  **Static features** (recompute weekly):

    - Depth at 50/100/250 m offshore and the maximum depth gradient (GEBCO/EMODnet).
    - Habitat class: rock, Posidonia or mixed (EUSeaMap, if covered).
    - Species richness and target species within 5–10 km (OBIS, GBIF CC0/CC BY, weighted by recency).
    - Structure type.
    - Our own catch rate (log-scaled, with Bayesian shrinkage toward the regional mean).
    - Optional, only if non-commercial status holds: GFW effort for boat-angler banks.

3.  **Static score** *S_static* ∈ \[0,1\]: a weighted sum, with weights set by hand at first, for example:

    | Feature               | Weight |
    |-----------------------|--------|
    | Structure             | 0.25   |
    | Drop-off              | 0.20   |
    | Habitat               | 0.15   |
    | Species               | 0.15   |
    | Curated or catch data | 0.25   |

    Replace it later with a model fitted on catch logs.

4.  **Dynamic score** *S_dyn(spot, day)*: the best 3-hour window of the hourly fishing score (3.3) for that spot's forecast cell. It includes spot-specific wind and swell exposure, using the shore normal.

5.  **Rank** = S_static^0.5 × S_dyn × exp(−d / d0), where d0 ≈ 15 km by default (user-selectable radius). Exclude MPAs, prohibited zones and spots flagged unsafe.

6.  **Response**: the top N spots, each with its reason codes ("rocky drop-off, NW wind offshore, rising tide 06–09h"). Explainability builds trust.

### 3.3 Hourly and daily fishing score (7 days)

> **Superseded (2026-12-01):** the weights and heuristics in this section were initial guesses. See [13-score-research.md](13-score-research.md) for the evidence review and [10-domain-logic.md](10-domain-logic.md) §3 for the current model.

Per hour h at a spot, compute sub-scores in \[0,1\], then a weighted geometric mean, then the safety gate:

| Factor | Source | Heuristic (initial, tune on logs) | Weight |
|----|----|----|----|
| Solunar | suncalc | 1.0 inside a major period, 0.7 inside a minor, 0.3 otherwise. Boost ×1.2 within 3 days of new or full moon | 0.20 |
| Light | suncalc | 1.0 within ±1 h of sunrise or sunset, 0.7 at night, 0.4 at midday under clear sky (less penalty if cloud \> 70%) | 0.15 |
| Tide movement | sea-level series | Normalised abs(dη/dt): best in the middle of rising or falling tide, worst at slack. **Weight 0.20 in the Gulf of Gabès, 0.05 elsewhere** | 0.05–0.20 |
| Wind | forecast | Speed: 5–20 km/h is best, \>30 is bad. Direction against the shore normal: light onshore is good for surfcasting (food churn), strong onshore is bad | 0.15 |
| Waves and surf | marine | Hs 0.3–1.2 m is good for surfcasting and rock; flat calm is fine for sparids in harbours (structure-dependent) | 0.15 |
| Pressure trend | forecast | A slowly falling 3-hour trend scores best; a fast rise after a front scores worst | 0.10 |
| SST | marine | Gaussian around target species' optimum (seabass about 12–22 °C \[U\]); a sudden ±2 °C change in 48 h is penalised | 0.10 |
| Current | marine | Moderate (0.1–0.5 km/h) is better than slack or strong | 0.05 |

- **Safety gate** (overrides the score): mark the hour as "Dangerous / no fishing" when gusts exceed 45 km/h, or Hs exceeds 2.5 m at rock and jetty spots (1.8 m on exposed jetties), or there is a thunderstorm code. Thresholds are initial values to validate locally \[U\].
- **Daily score**: mean of the 3 best consecutive hours, plus a 0–5 star mapping. The UI shows hourly bars, best windows, and "why" chips.
- Present the score as an **indicative heuristic**, not science. Log every score with user catches (opt-in) so the weights can be refit, for example with logistic regression or gradient boosting per region and season.

### 3.4 Caching strategy

| Data | Key | TTL / refresh | Notes |
|----|----|----|----|
| Open-Meteo marine | Marine grid cell (0.083°) | Re-fetch every 6 h (marine models update every 12–24 h) | Prefetch all coastal cells (about 150–250) |
| Open-Meteo forecast | Weather grid cell (ECMWF 0.25° or ICON) | Every 3–6 h | One batched call with multiple coordinates |
| CMEMS MED (fallback or upgrade) | Whole Tunisian box | After each run (waves 06:00 and 20:00, PHY daily) | Stored as Zarr or Parquet and served from PostGIS |
| ECMWF open data (fallback) | Run | 00z and 12z | Only the last 12 runs stay online, so ingest promptly |
| Tide highs and lows (FES2022) | Spot | Precompute 1–2 years ahead | Deterministic |
| Sun, moon, solunar | n/a | Computed on device | Offline |
| OSM, GEBCO, EMODnet, OBIS, GBIF | Country | Weekly or monthly | Our own copy, with licences tracked per record |
| Spot ranking | (cell, radius bucket, day) | Rebuilt after each forecast ingest | O(1) API responses |

- **Call-budget check**: about 250 cells × 2 endpoints × 4 refreshes per day ≈ **2,000 calls per day**. That is under the 10,000 per day free limit, and it does not depend on the number of users.
- Client side: HTTP cache with ETag, plus the last good forecast stored on the device for offline use at sea, shown as "updated X h ago".

### 3.5 Licence and attribution obligations (put them on an "About / Data sources" screen and next to data)

| Source | Obligation |
|----|----|
| Open-Meteo | Link "Weather data by Open-Meteo.com" next to displayed data. CC BY 4.0 with an indication of changes. The free tier is for non-commercial use only, so confirm Albahaar's status in writing |
| Copernicus Marine | "Generated using E.U. Copernicus Marine Service Information" plus DOIs (10.48670/mds-00373 for waves; PHY DOI from its product page), clearly visible. Keep usage records |
| ECMWF open data | "Provided by: ECMWF", CC BY 4.0 |
| OpenStreetMap | "© OpenStreetMap contributors", ODbL link. A derived spot database built on OSM is share-alike if distributed |
| GEBCO / EMODnet | Credit "GEBCO Compilation Group (year) GEBCO \<year\> Grid" with its DOI and "EMODnet Bathymetry / Seabed Habitats" (CC BY 4.0). Not for navigation |
| OBIS / GBIF | Cite the dataset or download DOIs. Respect each record's licence; exclude CC BY-NC records if in doubt |
| FES2022 (if used) | The AVISO citation text (CNES, LEGOS, NOVELTIS, CLS) |
| GFW (if used) | "Powered by Global Fishing Watch" with a link. Non-commercial use only |
| WorldTides (if used) | Copyright line per response. No sharing between users |
| Disclaimer | "Not for navigation; forecasts may be wrong; check official warnings (INM Tunisia)" \[U: INM marine bulletin URL not checked\] |

### 3.6 Cost scenarios

| Scenario | Monthly cost | Risk |
|----|----|----|
| A. Open-Meteo free (written OK) + CMEMS fallback + local astronomy + OSM/GEBCO/OBIS pipeline | €0 + hosting (about €5–15 \[U\]) | Depends on Open-Meteo's interpretation of "non-commercial" |
| B. As A, with self-hosted Open-Meteo or CMEMS as primary | Hosting only (bigger disk) | Ops effort. No terms risk |
| C. As A, plus Open-Meteo API Standard | Price not published \[U\] | None |
| D. Stormglass Medium as the only weather source | €49 | Paid and capped at 5,000 per day. Not needed |

## 4. Open items to verify before implementation

- Written confirmation from Open-Meteo that Albahaar (free, no ads, no subscription; name the operating entity) is non-commercial. Also the API Standard price.
- EMODnet Seabed Habitats coverage of Tunisian waters (`GetFeatureInfo` at sample points), and the EMODnet bathymetry licence page.
- The CMEMS MED PHY forecast horizon, and the variable names via `copernicusmarine describe`.
- FES2022 or Open-Meteo sea level against an observed Gabès or Sfax tide gauge (source to be found: OTC, SHOM annuaire or a university) \[U\].
- The current iNaturalist terms (the page returned 403 to the fetcher).
- The Foursquare OS Places licence. Google Places free credit.
- Local regulation: Tunisian protected zones and seasonal bans to exclude spots (Ministry of Agriculture, Water Resources and Fisheries) \[U\].

## 5. Sources

- Open-Meteo: [terms](https://open-meteo.com/en/terms), [pricing](https://open-meteo.com/en/pricing), [licence](https://open-meteo.com/en/licence), [marine API docs](https://open-meteo.com/en/docs/marine-weather-api), [open-data on AWS](https://github.com/open-meteo/open-data)
- Copernicus Marine: [licence](https://marine.copernicus.eu/user-corner/service-commitments-and-licence), [MED waves](https://data.marine.copernicus.eu/product/MEDSEA_ANALYSISFORECAST_WAV_006_017/description), [MED physics](https://data.marine.copernicus.eu/product/MEDSEA_ANALYSISFORECAST_PHY_006_013/description), [toolbox subset](https://toolbox-docs.marine.copernicus.eu/en/stable/usage/subset-usage.html), STAC metadata at `https://s3.waw3-1.cloudferro.com/mdl-metadata/metadata/<PRODUCT>/product.stac.json`
- ECMWF: [open data](https://www.ecmwf.int/en/forecasts/datasets/open-data)
- Stormglass: [pricing](https://stormglass.io/pricing/), [tide API](https://stormglass.io/global-tide-api/), [endpoint listing (third party)](https://jentic.com/apis/stormglass.io/storm-glass-api.md)
- Windy: [Point Forecast pricing](https://api.windy.com/point-forecast/pricing), [docs](https://api.windy.com/point-forecast/docs), [webcams forum](https://community.windy.com/topic/32556/webcams-api-free-tier-usage-in-an-app)
- Meteomatics: [free basic account](https://www.meteomatics.com/en/api-entry-level/) (via search snippet; the page itself returned 404)
- WorldTides: [developer and pricing](https://www.worldtides.info/developer), [API docs](https://www.worldtides.info/apidocs)
- AVISO FES2022: [release page](https://www.aviso.altimetry.fr/en/data/products/auxiliary-products/global-tide-fes/release-fes22.html), [pyTMD registration guide](https://pytmd.readthedocs.io/en/latest/getting_started/AVISO-Registration.html)
- suncalc: [GitHub README](https://github.com/mourner/suncalc) (v2.1.1 on npm)
- GFW: [licence and rate limits](https://globalfishingwatch.org/our-apis/documentation/docs/license-rate-limits), [commercial FAQ](https://globalfishingwatch.org/faqs/can-i-use-global-fishing-watch-apis-for-commercial-purposes/), [workflows](https://globalfishingwatch.org/our-apis/assets/2025_GFW_API_Workflows.pdf)
- OSM: [copyright](https://www.openstreetmap.org/copyright), [Overpass wiki](https://wiki.openstreetmap.org/wiki/Overpass_API), [Overpass manual](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html)
- EMODnet: [bathymetry REST](https://rest.emodnet-bathymetry.eu/), [bathymetry portal](https://emodnet.ec.europa.eu/bathymetry), [seabed habitats record](https://emodnet.ec.europa.eu/geonetwork/emodnet/api/records/b17f3c56-1087-473f-8dfd-5c55c3e89efa)
- GEBCO: [terms of use](https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use)
- OBIS: [manual (licences)](https://manual.obis.org/data_publication.html). API: `https://api.obis.org/v3/`
- GBIF API: `https://api.gbif.org/v1/` (live queries)
- iNaturalist: [licence help](https://help.inaturalist.org/en/support/solutions/articles/151000173511), [rate-limit thread](https://forum.inaturalist.org/t/discrepancy-between-documented-rate-limit-observed-rate-limit/8612), [ToS mirror](https://edit.tosdr.org/documents/1497)
- Google: [Place types (New)](https://developers.google.com/maps/documentation/places/web-service/place-types), [service terms 2025-05](https://cloud.google.com/archive/maps-platform/terms/maps-service-terms-20250501)
- Foursquare: [pricing](https://foursquare.com/pricing/)
- Garmin/Navionics: [marine charts web API](https://developer.garmin.com/marine-charts/web/)
- INSTM / SeaDataNet: [IMDIS 2018 poster](https://www.seadatanet.org/content/download/3428/file/S3P019_IMDIS2018_Poster_TunisianDM_Barraj.pdf)
- NOMADS: [GFS-Wave grib filter](https://nomads.ncep.noaa.gov/cgi-bin/filter_gfswave.pl), [forum on throttling](https://community.windy.com/topic/17337/windy-wave-data)
