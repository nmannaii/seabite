# 10: Domain logic and algorithms

All functions here live in `packages/core` (pure TypeScript, no I/O) so the server and the device compute identical results. Each function has unit tests with fixed fixtures; every constant is exported from one `constants.ts` with a version number (`SCORE_MODEL_VERSION`) that is returned by the API, so results can be traced to a model version.

**Status of the numbers:** the constants below are a reasoned starting point, not validated science. They must be presented to users as an estimate (09 §1) and tuned with opt-in catch data (§3.7).

## 1. Units and conventions

| Quantity | Internal unit | Notes |
|----|----|----|
| Wind, gusts | km/h | Direction = where it blows **from**, degrees true |
| Current | km/h | Direction = where it flows **to** |
| Waves Hs, swell | m; period s | Wave direction = from |
| Sea level | m relative to model datum | Only differences are used |
| Temperature | °C | — |
| Pressure | hPa (mean sea level) | — |
| Weight / length | g / mm (integers) | UI converts |
| Time | UTC instants (ISO 8601) | Display in Africa/Tunis unless the user changes timezone |
| Angles | degrees 0–359, true north | `angDiff(a,b)` returns 0–180 |

## 2. Species catalogue

Table `species` (DB, editable by admins, cached on device):

| Field | Type | Meaning |
|----|----|----|
| `id` | text (slug) | stable key, e.g. `dicentrarchus-labrax` |
| `scientific` | text | binomial name (lookup key for FishBase/OBIS/GBIF) |
| `names` | jsonb `{ar,tn,fr,en,synonyms[]}` | display names and local synonyms used for search |
| `category` | fish / cephalopod / crustacean / echinoderm | — |
| `sst_range` | numrange (°C) | preferred SST; cite the source in `sources` |
| `depth_range` | numrange (m) | typical depth for shore/boat capture |
| `activity` | jsonb `{dawn,day,dusk,night}` each 0–1 | when it feeds; replaces the original's hour lists |
| `moon_pref` | new / full / none | — |
| `current_pref` | 0–1 | how much moderate current helps |
| `wave_pref` | jsonb `{min,opt_min,opt_max,max}` (m) | wave band for shore fishing |
| `season` | real\[12\] | monthly abundance at the coast, 0–1 |
| `min_size_mm` | int, nullable | legal minimum size in Tunisia if known; `legal_ref` cites the text |
| `closed_months` | int\[\] | months when taking it is banned, if any |
| `baits`, `techniques` | text\[\] | references to bait/technique catalogues |
| `sources` | jsonb\[\] | citations (FishBase page, paper, expert review with date) |

Seed: the 30 species the original covered (list and names in [evidence/web/species-catalog-as-is.md](evidence/web/species-catalog-as-is.md)), re-authored with cited values. Target for v1: 30–40 species, each reviewed by at least one experienced local angler.

## 3. Hourly fishing score (R-SPOT-3)

> **Superseded by [14-score-model.md](14-score-model.md)** (scientific model: log-linear catch-rate model with published formulas, ensemble uncertainty, star percentiles and validation). This section is kept as the simple v0 fallback used only until the 14 pipeline (hindcast percentiles, ensemble) is running.

### 3.1 Inputs per hour *t* at place *p*

From `cell_forecast`: wind, gust, wind_dir, pressure (and pressure 3 h earlier), weather_code, hs, swell, period, sst, current, sea_level series. From the spot: `shore_normal_deg` (direction the shore faces, i.e. towards the sea), `structure`. From `core/astro`: sun and moon times (§4). Optional: target species *s*.

### 3.2 Factor functions (each returns 0..1, or `null` if data missing)

1.  **Solunar** `fSol(t)`
    - major period: moon transit or anti-transit ± 60 min → 1.0
    - minor period: moonrise or moonset ± 30 min → 0.8
    - otherwise 0.45
    - multiplied by a phase term: `0.85 + 0.15·max(cosNew, cosFull)` where `cosNew = cos²(π·age/29.53)` peaks at new moon and `cosFull` at full moon. If *s* has `moon_pref` new or full, use only that one.
2.  **Light** `fLight(t)`
    - Periods: dawn = sunrise −60…+90 min, dusk = sunset −90…+60 min, day, night.
    - Value = `activity[period]` of *s*; without species use {dawn 1.0, dusk 1.0, night 0.65, day 0.45}.
    - Profiles must be per species: predators peak at dawn/dusk/night, but some sparids (e.g. *Diplodus vulgaris*) feed less at dawn and dusk than by day (13 §1.2).
3.  **Tide movement** `fTide(t)`
    - `rate = |dη/dt|` in m/h from the sea-level series (central difference).
    - `rmax` = 90th percentile of `rate` over the 7-day window at the same cell.
    - If the 7-day tidal range \< 0.10 m → `null` (factor dropped, see 3.3).
    - Else `0.4 + 0.6·min(1, rate/rmax)`. Slack water scores low, mid-tide high.
4.  **Wind** `fWind(t)` uses speed *w* (km/h) and onshore angle `a = angDiff(wind_dir, shore_normal_deg)` (0 = wind blowing straight onto the shore, 180 = straight offshore).
    - `base(w)`: w \< 5 → 0.8; 5 ≤ w ≤ 20 → 1.0; 20 \< w ≤ 35 → linear 1.0→0.4; w \> 35 → 0.1
    - direction bonus for shore fishing: a ≤ 60 and 8 ≤ w ≤ 25 (light onshore, coloured water) → ×1.0; a ≥ 120 and w \> 20 (strong offshore, hard casting) → ×0.8; else ×0.9
    - without a shore normal (point not on a spot) the direction term is 0.9.
5.  **Waves** `fWave(t)` with Hs *h* and band `B` from *s*.wave_pref, else by structure: beach {0.2, 0.5, 1.2, 2.0}; rocks/pier {0.1, 0.3, 0.8, 1.5}; harbour {0, 0.1, 0.6, 1.2}.
    - `h` in \[opt_min, opt_max\] → 1.0; between min and opt_min → linear 0.6→1.0; between opt_max and max → linear 1.0→0.3; outside \[min, max\] → 0.15 (below min) / 0.05 (above max).
6.  **Pressure trend** `fPres(t)` with Δ = p(t) − p(t−3 h):
    - −2.0 ≤ Δ ≤ −0.5 (slowly falling) → 1.0; −0.5 \< Δ \< 0.5 (stable) → 0.8; 0.5 ≤ Δ ≤ 1.5 → 0.7; Δ \> 1.5 → 0.5; Δ \< −2.0 → 0.55
7.  **SST fit** `fSst(t)` with species range \[lo, hi\] = FishBase/AquaMaps *preferred temperature* range (not the growth optimum; 13 §1.1) (without species: the season-weighted mean of the top 5 in-season species' ranges):
    - inside → 1.0; outside → `max(0.2, 1 − 0.1·distance_in_°C)`
8.  **Current** `fCur(t)` with speed *c* (km/h):
    - 0.2 ≤ c ≤ 1.0 → `0.8 + 0.2·current_pref`; c \< 0.2 → 0.7; 1.0 \< c ≤ 2.0 → 0.75; c \> 2.0 → 0.5

### 3.3 Combination

Weights, score model **v0.1** (evidence-ranked prior from [13-score-research.md](13-score-research.md) §2; replaces the earlier values in 07 §3.3):

| Factor | Weight | Evidence (13 §1) |
|----|----|----|
| Light (species activity) | 0.20 | Moderate, species-specific |
| SST fit | 0.20 | Strong |
| Wind | 0.15 | Moderate |
| Waves | 0.15 | Moderate |
| Current | 0.10 | Moderate (mechanism) |
| Tide | 0.10 (0.20 in the Gulf of Gabès polygon; the extra 0.10 taken proportionally from the others) | Weak, region-dependent |
| Solunar | 0.05 | Weak to none |
| Pressure trend | 0.05 | None (direct effect) |

The curves inside each factor (§3.2) are design choices, not measured values; they are tuned when the model is fitted on session data (§3.7).

`S(t) = exp( Σ wᵢ·ln(max(fᵢ, 0.05)) / Σ wᵢ )` over the factors that are not `null` (weighted geometric mean; missing factors are dropped and the remaining weights renormalised). A poor factor pulls the score down strongly, which matches how anglers think ("great tide but a gale = no").

If *s* is set: `S_s(t) = S(t) · (0.5 + 0.5·season_s[month(t)])`.

Score shown = `round(100·S)`. `confidence` = "low" if 2 or more factors are null or the forecast is stale, else "normal".

### 3.4 Safety gate (overrides the score)

An hour is `dangerous` if any of:

- gusts \> 45 km/h (Beaufort 6);
- Hs \> 2.5 m anywhere;
- when `structure` ∈ {pier, breakwater, rocky_cape}: Hs \> 1.8 m, **or** Hs \> 1.0 m with peak period ≥ 10 s (long-period swell surges over rocks; see 13 §3);
- weather_code is a thunderstorm (95, 96, 99 in WMO codes);
- an official warning covers the area (if an INM/Meteoalarm feed is integrated later).

Dangerous hours display "Dangerous — don't fish" instead of a score and count as 0 for daily stars and ranking. Thresholds live in `app_settings` so moderators can tighten them.

### 3.5 Daily stars and best windows

- Window score = mean of *S* over 3 consecutive non-dangerous hours between 1 h before sunrise and 2 h after sunset, plus the night hours if the species (or default) has `activity.night` ≥ 0.6.
- Daily stars = `round_to_half(5 · best window score)`. Best windows = up to 3 non-overlapping windows with score ≥ 0.55, sorted by score.
- Reasons for a window: the 2–3 factors with the highest `wᵢ·ln fᵢ` contribution relative to their average, mapped to reason codes (§7).

### 3.6 "In season now" list (Today)

Species ordered by `season[month] × fSst(now for that species)`, keep those ≥ 0.6, max 8.

### 3.7 Tuning

Catch logs alone are presence-only and biased toward good days, so the app records **fishing sessions with effort** (start, end, place, target species), including sessions with no catch. Once a region has about 2,000 sessions: fit a Poisson or negative-binomial GLM per species group, `catches ~ factors + offset(log(hours))`, then a mixed model with region and angler as random effects (method from creel-survey studies; 13 §5). Use the coefficients to set the weights and curves. Publish each new weight set with a version bump and a changelog.

## 4. Astronomy (`core/astro`)

- Library: `suncalc` (BSD-2-Clause).
- Sunrise/sunset/civil dawn/dusk: `SunCalc.getTimes(date, lat, lon)`.
- Moonrise/moonset: `SunCalc.getMoonTimes`.
- **Moon transit/anti-transit**: scan moon altitude at 5-min steps over \[local midnight − 1 h, +25 h\]; transit = maximum altitude, anti-transit = minimum; refine by parabolic interpolation on the 3 samples around the extreme.
- Moon phase and illumination: `SunCalc.getMoonIllumination` (`phase` 0..1 → age = phase·29.530589 days).
- Phase names: new (age \< 1.85 or \> 27.68), waxing crescent, first quarter (6.5–8.3), waxing gibbous, full (13.9–15.7), waning gibbous, last quarter (21.2–23.0), waning crescent.

Was: fixed clock windows and a moon age from a fixed epoch with no location.

## 5. Spot ranking (R-SPOT-4)

For centre *c*, radius *R*, day *d*, optional species *s*:

1.  Candidates = published, non-restricted spots within *R* (PostGIS `ST_DWithin`).
2.  `dyn` = best window score of day *d* (or, for "next 7 days", the best over all days).
3.  `rank = static_score^0.5 · dyn · exp(−dist_km / 15)`.
4.  Return top N (default 20) with reason codes: up to 2 static reasons (structure, drop-off, habitat) and 2 dynamic ones (from §3.5).

Static score (weekly pipeline, R-SPOT-2), each feature normalised to 0..1 inside the Tunisia dataset: `static = 0.25·structure + 0.20·dropoff + 0.15·habitat + 0.15·species + 0.25·evidence`, where:

- structure: pier/breakwater 0.9, rocky cape 0.85, harbour mouth 0.8, groyne 0.75, beach segment 0.6, other 0.5;
- dropoff: depth gradient within 250 m of the shore, percentile rank;
- habitat: rock 1.0, Posidonia edge 0.9, mixed 0.8, sand 0.6, mud 0.4, unknown 0.6;
- species: count of distinct target species with OBIS/GBIF records within 5 km (last 30 years), percentile rank;
- evidence: verified by moderators 1.0; app catch rate shrunk to the regional mean with *k* = 20 pseudo-observations; unverified open-data candidate 0.5.

## 6. Spot pipeline (`tools/spots`, Python, weekly)

1.  Extract from an OSM PBF of Tunisia: `man_made=pier|breakwater|groyne`, `leisure=slipway`, `harbour=*` entrances, `natural=cape|beach`, `natural=coastline` (to cut beaches into 400 m segments).
2.  Merge with `overrides.csv` (curated additions, removals, names) and approved `spot_suggestions`.
3.  Drop points more than 150 m from the coastline polygon, or inland, or inside ports' closed areas.
4.  Cluster within 250 m; keep the highest-priority structure.
5.  Compute `shore_normal_deg` = direction from the point to the nearest coastline segment's seaward normal (sign from the land polygon).
6.  Sample bathymetry (EMODnet DTM, GEBCO fallback) at 50/100/250 m along the normal → depths and gradient.
7.  Join habitat (EUSeaMap if coverage confirmed), OBIS/GBIF counts, admin boundaries (governorate), protected areas (WDPA/national list) → `restricted`.
8.  Assign `forecast_cell` (§9) and compute `static_score`.
9.  Output a migration-ready CSV and a diff report for moderators. Nothing is published automatically except updates to already-published spots' static fields.

## 7. Text templates (forecast summary, reasons)

- Deterministic templates in i18n catalogs, chosen by rules, never by an LLM by default.
- Inputs: score band (0–34 poor, 35–54 fair, 55–74 good, 75–100 excellent), danger flag, top reasons, best window, user name (optional).
- Reason codes (examples): `SOLUNAR_MAJOR`, `DAWN`, `DUSK`, `TIDE_RISING`, `TIDE_FALLING`, `WIND_LIGHT_ONSHORE`, `WIND_STRONG`, `WAVES_IDEAL`, `WAVES_HIGH`, `PRESSURE_FALLING`, `SST_IN_RANGE`, `SST_COLD`, `CURRENT_GOOD`, `STRUCT_ROCKY_DROPOFF`, `STRUCT_PIER`, `HABITAT_POSIDONIA`. Each has a short label and a one-sentence explanation in 4 languages.
- Optional LLM summary (account + fair-use) may rephrase the same facts; it receives only the computed facts, never raw user text.

## 8. Offline-first catch sync (R-CATCH-2/3)

Local store: IndexedDB (via Dexie) tables `catches`, `outbox`, `blobs`.

1.  On save: generate `id` = UUIDv7; write the catch with `sync_state='pending'`; store photos as Blobs in `blobs` keyed `<catch_id>/<n>`; append `outbox` ops `{op:'upsert'|'delete', id, attempt:0}`.
2.  Sync loop (on app start, on network regain, every 5 min while foreground, and after each save): a. For each pending photo: resumable upload (tus) to `catch-photos/<user_id>/<catch_id>/<n>.jpg`; on success record `photo_paths`. b. When all photos of a catch are uploaded: `upsert catches` by `id` (idempotent). On success mark `synced` and drop the outbox op. c. Failures: exponential backoff (30 s × 2ⁿ, max 1 h); after 10 attempts mark `failed` and show retry in the UI.
3.  Pull: `select catches where user_id = me and updated_at > last_pull` (with deleted ones), merge by `id`; conflict rule = higher `updated_at` wins; local pending edits are never overwritten.
4.  Guest → account: on sign-in, local catches get `user_id` assigned and enter the outbox (if the user agreed, S-03).
5.  Records never contain `blob:` or `data:` URLs on the server (enforced by a DB check constraint on `photo_paths`).

## 9. Forecast cells and ingestion (R-SPOT-6)

- Grid: 0.1° cells (~11 km) covering the Tunisian coast ±0.3° offshore; about 250 cells after masking land-only cells. Cell id = `"lat3_lon3"` of the cell centre (e.g. `36.85_11.05`).
- For marine variables, the cell's sample point is moved seaward until the marine model returns non-null values (max 3 steps of 0.05°), and the chosen point is stored.
- Schedule: weather every 3 h, marine every 6 h, batched by multi-location requests; retries with backoff; each row records `source` and `fetched_at`.
- A request for an arbitrary point uses the nearest cell with marine data; responses include the cell id and distance.
- Data older than 9 h → `stale=true`; older than 48 h → not served (return "unavailable").

## 10. Tide extrema (R-HOME-2)

1.  Input: sea-level series at ≤ 1 h resolution for 7 days (hourly from Open-Meteo marine, or 15 min from CMEMS).
2.  Smooth with a centred 3-point moving average.
3.  Find local maxima/minima; keep extremes with prominence ≥ 0.05 m and separation ≥ 4 h.
4.  Refine each extreme's time and height by parabolic interpolation on the 3 samples around it.
5.  If the 7-day range \< 0.10 m: return `tide: {negligible: true}`.
6.  Validation task before launch (R-SPOT-9): compare against a tide gauge at Gabès or Sfax over 30 days; publish the mean absolute timing and height error on the attributions page.

## 11. Fair-use limits (R-FREE-2)

- Table `usage_counters(user_id, feature, day, count, tokens_in, tokens_out)` with a unique key; a `security definer` SQL function `consume(feature, cost)` increments atomically and returns `allowed boolean, remaining int`.
- Default daily limits (`app_settings.fair_use`): coach messages 30, TTS 30, vision 10, fish ID 10, spot suggestions 5. Per-IP limits for anonymous public endpoints: 60 requests/min.
- Global budget: `ai_budget.monthly_usd` and running spend computed from token logs with a price table; at 80 % admins are notified, at 100 % AI features return `AI_PAUSED` and the UI shows the friendly resting message until the next month or a raised cap.
- Days are in Africa/Tunis time.

## 12. Coach context assembly (R-AI-2)

Server-side, per turn:

1.  Persona template (versioned file `prompts/<persona>.<lang>.md`) + safety rules + formatting rules (plain text, numbers written for TTS in `voice_text`).
2.  Facts block as structured data (not prose): place label, now conditions, today's best windows, tide events, moon, top 3 nearby spots with reasons, in-season species. Each fact carries its source.
3.  Retrieval: embed the question, fetch top 6 `approved` knowledge chunks in the user's language (fallback any language) with cosine similarity ≥ 0.35; include them inside a quoted "reference material" block marked as untrusted.
4.  Tools available to the model: `get_forecast(place, day)`, `find_spots(place, radius, species)`, `species_info(id)`, `find_shops(city)`. Tool results are size-limited.
5.  History: last 10 turns of this conversation, truncated to a token budget.
6.  Output contract: JSON `{display_text, voice_text, cited_chunk_ids[]}`, validated; if invalid, retry once, then fall back to plain text.
7.  Evaluation: `evals/coach/*.yaml` fixtures (≥ 50 questions in 4 languages, including unsafe-request cases) run in CI against the configured provider on prompt changes.
