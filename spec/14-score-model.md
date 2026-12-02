# 14: Fishing conditions model (scientific version)

This replaces the hand-tuned score in [10-domain-logic.md](10-domain-logic.md) §3. The evidence for each factor is in [13-score-research.md](13-score-research.md).

**Goal:** every number on screen comes from a published formula, a measured dataset, or a statistical model fitted to real catches. The user still only sees stars, a few plain words and a danger warning.

**Honesty rule:** where science gives the *form* of an effect but not its size (for example "some current helps"), the size starts as a stated prior with uncertainty and is then estimated from Seabite's own catch data. The app says "estimate" until that fit has passed validation (§8).

## 1. What the model predicts

Fisheries science measures fishing success as **catch per unit effort (CPUE)**: fish caught per hour of fishing. Catches are counts, so the standard model is a **log-linear count model** (Poisson / negative binomial GLM), the same family used in creel-survey studies (13 §5).

For species group *s*, spot *p*, hour *t*:

```
λ(t) = λ₀(s, p, month) · exp( Σₖ βₖ · xₖ(t) )

catches in a session of h hours ~ NegativeBinomial(mean = λ·h, dispersion φ)
```

- `λ₀` is the baseline catch rate for that species, spot and month (season, §2.9).
- `xₖ(t)` are the condition covariates below, each centred on its monthly average at that spot.
- `βₖ` are effect sizes (log scale): `β = 0.1` means about +10 % catch rate per unit of `x`.

The quantity used everywhere is the **relative catch rate**:

```
R(t) = λ(t) / λ₀ = exp( Σₖ βₖ · xₖ(t) )
```

`R = 1` is a typical hour for that spot and month, `R = 2` means twice the expected bites. Because `log R` is a sum, each factor's share of the result is exact (§6.3).

The earlier weighted geometric mean (10 §3.3) is a special case of this form (`log S = Σ wₖ log fₖ`), so moving to it does not change the app's structure.

## 2. Covariates, each from real-world mathematics

### 2.1 Water temperature: species thermal envelope

Published model: the **AquaMaps / RES trapezoidal envelope** (Kaschner et al. 2006, *Mar. Ecol. Prog. Ser.* 316:285–310), used by FishBase for every marine species. Each species has an accepted range `[Tmin, Tmax]` and a preferred range `[Tp1, Tp2]` (10th–90th percentiles of the temperatures where it was recorded):

```
H(T) = 0                          T ≤ Tmin or T ≥ Tmax
     = (T − Tmin) / (Tp1 − Tmin)  Tmin < T < Tp1
     = 1                          Tp1 ≤ T ≤ Tp2
     = (Tmax − T) / (Tmax − Tp2)  Tp2 < T < Tmax

x_temp = ln( max(H(SST), 0.02) )        prior β_temp ~ Normal(1.0, 0.3)
```

With `β = 1`, catch rate is proportional to habitat suitability, which is the assumption that local density follows suitability. Envelope values come from AquaMaps per species (cited in `species.sources`).

### 2.2 Light: sun position and cloud

- **Sun elevation** `e(t)` from the standard astronomical algorithm (`suncalc`, based on the formulas from Meeus, *Astronomical Algorithms*). Exact for any place and time.
- **Light regime** from the internationally defined twilight bands:

| Regime | Sun elevation |
|----|----|
| Night | e < −12° (darker than nautical twilight) |
| Twilight / dawn or dusk | −12° ≤ e < +6° (nautical, civil twilight and low sun) |
| Day | e ≥ +6° |

- **Clear-sky to cloudy irradiance** factor (Kasten & Czeplak 1980): `E/E_clear = 1 − 0.75·N^3.4`, with `N` = cloud cover fraction from the forecast. A dark, overcast day behaves partly like twilight for visual feeders.

```
x_dawn, x_dusk, x_night ∈ {0,1}            (day is the reference)
x_cloud = (1 − 0.75·N^3.4) − monthly mean   (only during day)
```

Priors per species group from diel-activity literature (13 §1.2), for example predators (sea bass, bluefish, dentex): `β_dawn, β_dusk ~ Normal(0.4, 0.3)` (≈ +50 %); sars/saupe: `β_dawn ~ Normal(−0.1, 0.3)`. Wide standard deviations say "we are not sure"; data narrows them.

### 2.3 Tide: harmonic prediction

- Sea level `η(t)` from a **harmonic tide model** (FES2022 constituents via `pyTMD`, or CMEMS MED sea level). Harmonic analysis is the standard method used for every official tide table.
- Tidal stream strength is proportional to the rate of change of sea level, so:

```
x_tide = |dη/dt| / P90(|dη/dt|)      (0 at slack water, ≈1 at peak flow; P90 over the cell's 30-day record)
x_flood = 1 if dη/dt > 0 else 0       (rising vs falling tide)
```

- Prior `β_tide ~ Normal(0.3, 0.3)` in the Gulf of Gabès (macro-tidal, about 1.6 m range), `Normal(0, 0.1)` elsewhere; the factor is dropped where the range is under 0.10 m.

### 2.4 Current

The physical mechanism is the bait odour plume (Stoner 2004): no current spreads no scent, strong current pushes fish to shelter. A hump shape is a quadratic in the log-linear model:

```
x_cur = u ,  x_cur2 = u²          (u = surface current speed, km/h)
prior β_cur ~ Normal(0.4, 0.3), β_cur2 ~ Normal(−0.2, 0.15)   → peak near u ≈ 1 km/h, refined by data
```

### 2.5 Wind: vector components against the shore

Wind is a vector. With wind speed `w`, the direction it blows *towards* `θ_to`, and the shore normal pointing out to sea `θ_n`:

```
w_on  =  max(0, −w · cos(θ_to − θ_n))     (component blowing onto the shore)
w_off =  max(0,  w · cos(θ_to − θ_n))     (component blowing out to sea)
x_on = w_on , x_off = w_off , x_w2 = w²   (w² captures casting difficulty in strong wind)
```

Priors: `β_on ~ Normal(0.02, 0.02)` per km/h (light onshore wind colours the water), `β_off ~ Normal(0, 0.02)`, `β_w2 ~ Normal(−0.0005, 0.0005)`.

### 2.6 Waves: height and energy

- Significant wave height `Hs` and energy period `Te` from wave models (ECMWF WAM, Météo-France MFWAM, CMEMS MED waves).
- **Wave energy flux** (deep water, linear wave theory):

```
P = ρ · g² · Hs² · Te / (64π)  ≈ 0.49 · Hs² · Te   kW per metre of wave crest
```

  `P` measures how much the sea "works" the shore (suspended sediment, foam, safety). It is used for the danger check and as a covariate.
- Covariates per structure type (beach, rocks, harbour): `x_hs = Hs`, `x_hs2 = Hs²` (hump: some swell helps surfcasting, too much stops fishing). Priors centred on the commercial sea bass data: activity drops above 2 m (13 §1.5).

### 2.7 Moon

- Illuminated fraction from the phase angle: `k = (1 − cos φ) / 2`.
- Moon overhead or underfoot: `x_transit = 1` within ±60 min of upper or lower transit (computed with `suncalc`).
- Priors reflect the measured small effects (≤ 5 % in most studies, 13 §1.7): `β_k ~ Normal(0, 0.05)`, `β_transit ~ Normal(0, 0.05)`.

### 2.8 Pressure

`x_dp = p(t) − p(t − 3 h)` (hPa). The best long-term study found no effect (13 §1.8), so `β_dp ~ Normal(0, 0.02)`. It stays in the model only so the data can confirm or remove it.

### 2.9 Season (baseline λ₀)

- Monthly presence from **OBIS and GBIF** occurrence records in the Central Mediterranean, divided by all records for that month, to remove the effect of how many people were recording.
- Smoothed with a **circular harmonic regression** (months wrap around):

```
ln s(m) = a₀ + a₁·cos(2πm/12) + b₁·sin(2πm/12) + a₂·cos(4πm/12) + b₂·sin(4πm/12)
```

- `λ₀(s, p, month) = s(month) · spot effect`. Spot effects start equal and are estimated from catches (§4).

## 3. Forecast uncertainty

Forecasts are uncertain, and the model says so instead of hiding it.

- **Weather ensemble:** ECMWF IFS ensemble (51 members) via the Open-Meteo Ensemble API, for wind, gusts, cloud and pressure.
- **Wave multi-model ensemble:** ECMWF WAM, MFWAM, DWD EWAM and NCEP GFS-Wave from the Open-Meteo Marine API (it provides `wave_height`, `wave_period` and `wave_peak_period`). No public marine ensemble was found, so the spread between models is used.
- **Parameter uncertainty:** 200 draws from the β posterior (§4).
- **Monte Carlo:** compute `R(t)` for each combination of members and parameter draws → median and 10–90 % range. This is what the confidence label uses (§6.2).

## 4. Fitting the model to real catches

- **Data:** fishing sessions (start, end, spot, target species, catches), including sessions with no catch (presence-only catch logs are biased; 13 §5).
- **Model:** hierarchical Bayesian negative-binomial GLM with offset `log(hours)` and random effects for spot, region and angler (angler skill differs a lot). Software: Stan via `brms`, or PyMC. Priors are the ones in §2.
- **Retraining:** monthly. A new model is published only if it passes §8.
- **Before enough data:** the posterior equals the priors, so stars are still meaningful as an estimate, and the app labels them so.

## 5. Safety: physics and probability

Danger is computed separately and always overrides the stars.

### 5.1 Wave run-up

- **Beaches:** the 2 % exceedance run-up `R2%` from Stockdon et al. 2006 (*Coastal Engineering* 53:573–588):

```
L0  = g·Tp² / (2π)                          deep-water wavelength
R2% = 1.1 · ( 0.35·βf·√(H0·L0) + √(H0·L0·(0.563·βf² + 0.004)) / 2 )
```

  `βf` = foreshore slope of the beach (from survey or coastal DEM; default 0.05 if unknown), `H0` = deep-water wave height. *Check the exact constants against the paper before implementing.*
- **Rocks, jetties, breakwaters:** each published spot stores `z_stand`, the height of the fishing position above mean sea level (measured once by moderators). Danger if `η_tide + R2% + 0.5 m margin > z_stand`, using the EurOtop overtopping method for structures where the geometry is known.
- **If `z_stand` is unknown:** use the fallback limits from 13 §3: Hs > 1.8 m, or Hs > 1.0 m with peak period ≥ 10 s, or Hs > 2.5 m anywhere.

### 5.2 Wind and storms

Gusts above 45 km/h (Beaufort 6) or a thunderstorm weather code.

### 5.3 Probability of danger

`p_danger` = share of ensemble members (§3) where any danger rule is met.

| p_danger | Shown as |
|----|----|
| < 10 % | nothing |
| 10–30 % | "Caution: rough sea possible (2 of 10 forecasts)" |
| ≥ 30 % | "Dangerous — don't fish here (7 of 10 forecasts)"; the stars are hidden |

Probabilities are shown as natural frequencies ("7 of 10 forecasts"), which people understand better than percentages.

## 6. What the user sees

The maths stays behind the screen. The user gets three things.

### 6.1 Stars (1–5), with a fixed meaning

Stars are the **percentile of R(t)** compared with every hour at the same spot in the same calendar month over a 10-year hindcast (ERA5 weather and ERA5/CMEMS wave reanalysis, run through the same model):

| Stars | Percentile of R | Meaning shown |
|----|----|----|
| 5 | top 20 % | "One of the best times this month" |
| 4 | 60–80 % | "Better than usual" |
| 3 | 40–60 % | "Normal" |
| 2 | 20–40 % | "Below usual" |
| 1 | bottom 20 % | "Poor" |

This gives every star level the same meaning everywhere: 5 stars at Kélibia in January and 5 stars at Djerba in July both mean "top fifth of hours for that place and season". The daily stars use the best 3-hour window of the day.

Once the model is fitted and validated (§8), the detail sheet may add "about 2× the usual bite rate here" (that is `R`). Before that, `R` is not shown as a number.

### 6.2 Confidence (High / Medium / Low)

From the width of the 10–90 % range of the star percentile across the Monte Carlo draws (§3): under 20 points → High, 20–40 → Medium, over 40 → Low. Further-ahead days are naturally Lower.

### 6.3 "Why" chips: exact contributions

Because `log R = Σₖ βₖ·xₖ`, each factor's contribution is exact and adds up to the total, with no approximation needed:

```
contribution_k = βₖ · (xₖ(t) − x̄ₖ(month, spot))
```

The 3 largest positive and the largest negative contributions become plain sentences from templates, for example:

- "Water 19 °C: ideal for sea bass"
- "Dawn: sea bass feed most now"
- "Light onshore wind: water is coloured"
- "Strong current: harder to hold bottom"

The full table (each factor, its value and its share) is available under "Details" for experienced users.

## 7. Data sources (all citable)

| Input | Source | Method |
|----|----|----|
| Wind, gusts, cloud, pressure (+ ensemble) | ECMWF IFS / IFS ENS via Open-Meteo | numerical weather prediction |
| Waves Hs, Tp, Te, direction | ECMWF WAM, MFWAM, DWD EWAM, GFS-Wave via Open-Meteo; CMEMS MED waves | spectral wave models |
| SST, currents, sea level | CMEMS MED physics (+ Open-Meteo marine) | ocean model with data assimilation |
| Tide | FES2022 (via pyTMD) | harmonic analysis |
| Sun, moon | `suncalc` (Meeus algorithms) | astronomy |
| Thermal envelopes, depth range | AquaMaps / FishBase | RES envelope model (Kaschner 2006) |
| Seasonality, species near spots | OBIS, GBIF | occurrence records, effort-corrected |
| Climatology for star percentiles | ERA5 (Copernicus C3S) weather and wave reanalysis | reanalysis |
| Bathymetry, beach slope | EMODnet DTM, GEBCO | gridded survey data |
| Effect sizes | Seabite sessions + literature priors | Bayesian NB-GLMM |

## 8. Validation before any model is published

On sessions from the most recent 3 months, held out from fitting (time split):

1. **Monotone stars:** observed CPUE must rise with each star level, and the 1-star and 5-star CPUE confidence intervals must not overlap.
2. **Calibration:** predicted vs observed catches per decile of `R` close to the diagonal (calibration slope 0.8–1.2).
3. **Skill:** held-out negative-binomial deviance lower than a "season-only" baseline model.
4. **Safety recall:** every logged "too rough" report from users falls in an hour with `p_danger ≥ 10 %` (target ≥ 90 %).

If a check fails, the previous model stays live. Each published model has a short public model card: data period, number of sessions, coefficients with intervals, validation results.

## 9. Still not proven, and how it is handled

| Item | Status | Handling |
|----|----|----|
| Effect sizes of light, wind, current, waves for Tunisian species | Form known, size unknown | Priors with wide uncertainty; fitted from sessions |
| Moon and pressure | Evidence says small or none | Near-zero priors; kept only to test |
| Safety limits without `z_stand` | Design choice | Fallback limits; measure `z_stand` for every rock/jetty spot |
| Stockdon constants | From the paper; to verify | Unit test against published example values |
| Catch ∝ habitat suitability | Standard assumption in distribution models | Testable with session data (β_temp ≠ 1) |

## Sources

- AquaMaps envelope method: [AquaMaps](https://aquamaps.org/AboutAquaMaps.htm), [openModeller AquaMaps algorithm](https://openmodeller.sourceforge.net/algorithms/aquamaps.html), [Kaschner et al. RES model](https://www.aoml.noaa.gov/ftp/od/library/mapping-kaschner.pdf)
- Stockdon et al. 2006 run-up: [USGS](https://pubs.usgs.gov/publication/70030520), [paper PDF](https://data-ww3.ifremer.fr/BIB/Stockdon_etal_CE2006.pdf)
- Open-Meteo marine variables (incl. `wave_peak_period`): [Open-Meteo Marine API](https://open-meteo.com/en/docs/marine-weather-api)
- ECMWF via Open-Meteo: [Open-Meteo ECMWF API](https://open-meteo.com/en/docs/ecmwf-api)
- Evidence for each factor: see [13-score-research.md](13-score-research.md) sources
- Not looked up in this session (standard textbook references, verify citation details when writing the code): Kasten & Czeplak 1980 cloud–irradiance formula; Meeus, *Astronomical Algorithms*; linear wave theory energy flux; EurOtop manual; natural-frequency risk communication (Gigerenzer & Hoffrage 1995).
