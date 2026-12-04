# Goldfish Review Report: Stage 5, Initial Zoom Out Review

**Target:** `spec/14-score-model.md` (full file)

**Context given to reviewers:** `CLAUDE.md`, `spec/10-domain-logic.md`, `spec/13-score-research.md`.

**Note:** The document links 7 external web pages (AquaMaps, Open-Meteo API docs, Stockdon et al. 2006, a USGS paper, Kaschner et al.). They were left out of the review context, and reviewers did not treat their content as known.

The zoom-out reviewer also read the built code (`app/src/app/score/`, `app/src/app/data/ensemble.ts`, `data/percentiles/README.md`) and `docs/superpowers/specs/2026-12-01-seabite-v1-design.md` §5.3–5.8. That design doc already simplifies spec 14 for v1.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `zoom-out` | completed |
| `inventive-catalyst` (Mode: REVIEW) | completed |

## Failed Reviewers

None.

## Verdict

**Not ready.** The model form is sound and is already built. The document still describes a server-era system with pooled data and moderators. It has no v1 / later split, so a builder who reads only this file will build the wrong thing. Most findings share one root cause: CLAUDE.md (2026-12-01) requires on-device scoring with no server, and spec 14 predates that decision.

Severity breakdown: 1 Blocker, 9 Major, 7 Nit (after deduplication).

## False Compromises (inventive catalyst)

The catalyst found genuine false compromises (F1–F7). They are merged into the findings below and tagged with their F-number.

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. No v1 / later split; the file conflicts with CLAUDE.md - Severity: Blocker
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst` (F1, F3, F5)
* **Affected Scope:** Whole document; mainly §2.3, §3, §4, §5.1, §6.1, §6.2, §8.
* **Discrepancy Description**: CLAUDE.md says: score on device, no server, solo developer, no field reviewers, Phase A per-phone learning, Phase B weekly refit by GitHub Actions, run-up physics later. Spec 14 conflicts with each point:
  - §4: hierarchical brms/Stan GLMM with angler random effects, retrained monthly.
  - §5.1: `z_stand` "measured once by moderators" for every published spot.
  - §3: 200 posterior draws.
  - §2.3: FES2022 through `pyTMD`, a Python library that cannot run on the phone.
  - §8: gates on pooled held-out sessions.

  The design doc §5.4/§7 already records the v1 choices: Open-Meteo sea level, no parameter Monte Carlo, priors used as coefficients, MAP personal fit, fixed safety limits. Spec 14 mentions none of them.
* **Rationale & Recommendation**: Add a short "v1 scope" table at the top. List what is used now, what is deferred, and the trigger for each deferred item. Move §4 (pooled fit), §5.1 (run-up), parameter draws, FES2022 and §8 into a "Later (Phase B)" section. Keep one source of truth: fold design §5.4 into spec 14, and make the design doc point to spec 14.

### 2. Fitting and validation cannot run in Phase A, and Phase A is not described - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst` (F1)
* **Affected Scope:** §4 (lines 147-152), §8 (lines 243-252), §6.1 (line 205).
* **Discrepancy Description**:
  - On one phone the angler random effect cannot be identified, and Stan does not run on a phone.
  - The §8 gate needs 3 months of held-out sessions and non-overlapping 1-star/5-star CPUE intervals. One phone's data cannot meet it, so the "estimate" label and the hidden `R` stay forever.
  - The design says stars never use personal coefficients, so §8 has nothing to gate in v1.
  - The built personal MAP fit (`learn.ts`: Poisson, Newton, at least 10 sessions, used for ranking and "why" only) is absent from spec 14. The design says negative binomial and the code is Poisson; neither matches §4.
  - Cadence conflict: monthly in §4 (line 151), weekly in CLAUDE.md.
  - §8.4 says "every" and then "target ≥ 90 %".
* **Rationale & Recommendation**:
  - Add a §4a "Phase A personal fit": model, threshold, and what it may change.
  - Split the fit (catalyst proposal). GitHub Actions fits the population posterior offline (priors only until Phase B data exists) and ships it as a static file: β mean, covariance, NB dispersion φ. §8 applies only to that model. The phone keeps a personal layer: one angler offset, optionally small shifts on a few β, updated by a closed-form Laplace/IRLS step in plain TypeScript. On the phone, "validation" becomes a posterior-width check.
  - Mark §4 and §8 as Phase B with a weekly cadence. Pick one wording for §8.4.
  - Liabilities: the Laplace approximation is poor below about 20 sessions; two posterior sources need versioning; φ stays fixed from the population fit; the spec must say which stars are personal and which are population-based.

### 3. Inputs are not split into build-time and runtime - Severity: Major
* **Reviewer Lens:** `inventive-catalyst` (F3), `zoom-out`
* **Affected Scope:** §2.3 (line 74), §2.9 (lines 129-136), §7 (lines 228-241).
* **Discrepancy Description**: FES2022 via `pyTMD` (Python), CMEMS MED (needs Copernicus credentials) and OBIS/GBIF processing cannot run or be fetched on a serverless phone. Open-Meteo is the only permitted live source. As written, the model needs a server, which brings back the removed backend.
* **Rationale & Recommendation**: Classify every input.
  - **Build-time, shipped as static artifacts:** per-cell tidal constituents (amplitude and phase for about 8-10 constituents, evaluated on the phone as a harmonic sum), P90 of |dη/dt| per cell, season curve coefficients, thermal envelopes, climatology, β posterior.
  - **Live:** Open-Meteo only.
  - Mark CMEMS currents/SST as build-time climatology or drop them at runtime. Name the Open-Meteo marine variable that replaces them.
  - Liabilities: larger offline bundle; truncated constituents lose accuracy (keep the 10 §10 tide-gauge check); artifact versioning; a fallback for cells with no constituents.

### 4. Star percentiles: reference unit and drift with β - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst` (F2)
* **Affected Scope:** §1 (line 22, centring "at that spot"), §6.1 (lines 193-203), §6.3.
* **Discrepancy Description**:
  - **Unit.** The spec ranks each hour "against every hour at the same spot". The design and code use one 0.1° forecast cell and a reference place (no shore normal, structure `beach`; `starPlace()` in `model.ts`). So the §2.5 wind-direction terms and the §2.6 per-structure wave priors never affect stars; they affect only ranking and "why" chips. That is a correct simplification (per-spot hindcasts cost about 3 MB per place), but it is an architecture decision missing from the spec.
  - **Drift.** Percentiles of `R` depend on β. Any refit (Phase A per phone, or Phase B weekly) makes the shipped table wrong. Centring on spot-month means also needs a climatology the spec never lists as an artifact.
  - **Bias.** The forecast uses the ensemble median, which is smoother than single reanalysis hours. Stars will cluster at 2-4, and 5 stars will be rare.
* **Rationale & Recommendation**:
  - State that percentiles are per cell, per month and per species group (including "any"), computed for the reference place. Say which covariates affect stars and which affect only ranking and "why".
  - Ship inputs, not results (catalyst proposal). Per cell and month, ship covariate means and a compact sample of hindcast covariate vectors (for example 300-500 hours). The phone recomputes cut-points whenever β changes.
  - Compare like with like: rank the median against hindcast `R` smoothed the same way, or state the bias.
  - Liabilities: larger download (cells × 12 × samples × about 15 covariates); a short recompute after each refit; version the artifact with the covariate definitions; finite-sample percentile noise.

### 5. Stars are relative, but §6.1 claims "same meaning everywhere" - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §6.1; Goal paragraph.
* **Discrepancy Description**: Percentiles within one place and month remove all seasonal and absolute signal. Five stars in January means "top fifth of January hours here", even when every January hour is poor. `λ₀` (season, §2.9) cancels in `R = λ/λ₀`, so season never reaches the stars, and the spec does not say so. Season only weights species in the "any species" mix (design §5.8, `anySpeciesRate`), which spec 14 does not define. Users asking "is it worth going?" could be misled.
* **Rationale & Recommendation**: State that stars are relative. Say where season and absolute suitability appear instead (in-season species list, or a month-level note). Define "any species" in §1 or §6.

### 6. Monte Carlo is oversized and its combination rule is undefined - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst` (F4)
* **Affected Scope:** §3 (lines 142-145), §5.3 (line 177), §6.2 (line 209).
* **Discrepancy Description**:
  - 51 weather members × 4 wave models × 200 β draws = 40,800 evaluations per hour per spot. Over 168 hours, many spots and background alert checks, that costs battery, CPU and ensemble download volume.
  - Danger does not depend on β, yet the spec couples it to β draws.
  - Draws from prior-only posteriors (several SDs of 0.3) widen every hour's spread. Confidence would read "Low" almost everywhere and not change with lead time, which defeats §6.2.
  - Member × wave-model pairing is undefined (Cartesian product? random?). `ensemble.ts` pairs each weather member with one deterministic wave value, so wave-driven danger is always 0 or M of M.
* **Rationale & Recommendation**:
  - v1: base confidence on the weather ensemble only. Either define one wave-spread rule (for example, each member uses the worst-case wave model) or state that waves carry no spread in v1. Add β draws only once a pooled posterior exists.
  - Compute `p_danger` over weather × wave combinations only, without β draws. Fetch ensembles per forecast cell, not per spot.
  - Later: estimate star uncertainty from a few hundred paired draws, adding draws only near a star or confidence boundary. Background alerts use only the median or deterministic path.
  - Liabilities: Monte Carlo noise can flicker labels between refreshes (use a fixed seed per spot and hour); alert and in-app results can differ slightly.

### 7. Safety has no fail-closed path when data is missing - Severity: Major
* **Reviewer Lens:** `inventive-catalyst` (F5), `zoom-out`
* **Affected Scope:** §5 (lines 154-185), §8 item 4 (line 250).
* **Discrepancy Description**: `p_danger` exists only when the ensemble was fetched. Nothing covers a failed ensemble or marine fetch, stale data, offline use or a missing wave model. Stars could then show with no danger check. §5.1 run-up reads as current behaviour, but CLAUDE.md fixes limits at launch and defers run-up. §8.4 safety recall relies on "too rough" user reports, and a serverless Phase A app has no channel to collect them (not in the v1 screens, design §5.5).
* **Rationale & Recommendation**: Add a fail-closed ladder:
  1. Ensemble available: use `p_danger`.
  2. Ensemble missing: check the deterministic Open-Meteo forecast against the CLAUDE.md fixed limits, shown as 0/1.
  3. Forecast older than the stale limit: hide the stars and show "No current forecast — check conditions on site".

  Label §5.1 as later. Mark §8.4 as Phase B only (Google Form reports) or drop it. Liabilities: more "unavailable" screens offline; fallback paths need tests; results can jump when the source switches.

### 8. v1 prior values are missing, so the code invents numbers and cites the spec - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §2.2, §2.6, §2 overall.
* **Discrepancy Description**: In v1 the priors are the coefficients, so the prior table is the scoring model. The spec gives values only for predators and sars. It has none for night, for the bottom or cephalopod groups, for `β_cloud`, or for any wave prior. §2.6 only says "centred on the commercial sea bass data". `priors.ts` fills these gaps (for example `cloud: -0.3`, `beach: { hs: 0.6, hs2: -0.2 }`, `cephalopod night 0.5`) and tags them `// 14 §2.6`. That breaks the CLAUDE.md rule that every formula cites the spec section it implements.
* **Rationale & Recommendation**: Add one prior table: covariate × group/structure, mean, SD, and source or "design choice". It becomes the single place to tune.

### 9. Zero-mean terms are computed for nothing in v1 - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §2.3 (`x_flood`, tide "Normal(0, 0.1) elsewhere"), §2.5 (`β_off ~ Normal(0, …)`), §2.7, §2.8.
* **Discrepancy Description**: With priors used as coefficients, moon, moon transit, pressure, offshore wind and tide outside Gabès all contribute exactly 0. The code still computes them, including the moon-transit scan. "Kept so the data can confirm" cannot happen in Phase A: about 10 personal sessions cannot detect effects of 5 % or less. `x_flood` has no prior and was not built.
* **Rationale & Recommendation**: Drop these terms from the v1 model. Keep moon times as UI information (13 §1.7 already decides this). Add the terms back when the Phase B pooled fit can estimate them. Write "tide: Gulf of Gabès only".

### 10. The Goal and honesty statement overclaim - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Header (lines 5-7); §1 last paragraph.
* **Discrepancy Description**: "Every number … comes from a published formula, a measured dataset, or a statistical model fitted to real catches" is false for v1. The coefficients are hand-set priors. 13 §1.3 and §1.4 call current speed and wind direction a "design choice" and an "angler-practice assumption". §9 admits this; the headline does not. §1 notes the old geometric mean is a special case of this form, so the real gains are structural: percentile stars, exact attribution, and a fit-ready form.
* **Rationale & Recommendation**: Restate the goal around those three gains. Say plainly that v1 numbers are cited priors and design choices, labelled "estimate".

### 11. Two scoring models kept in parallel - Severity: Nit
* **Reviewer Lens:** `inventive-catalyst` (F7), `zoom-out`
* **Affected Scope:** §1 (line 33); header ("replaces 10 §3"); `spec/10-domain-logic.md` §3 (line 47).
* **Discrepancy Description**: The spec keeps the v0 geometric mean as a fallback "until the 14 pipeline is running". That doubles code and tests, against the CLAUDE.md simple-code rule. No fallback exists in `score/rate.ts`. Model 14 can run from day one: with no data, the posterior is the prior (§4 line 152).
* **Rationale & Recommendation**: Mark 10 §3 as fully superseded. Handle degraded mode inside one model: prior-mean β, deterministic forecast as input, confidence forced to Low, clearly labelled. Liability: launch then depends on the hindcast covariate artifact (finding 4).

### 12. `p_danger` labels show false precision - Severity: Nit
* **Reviewer Lens:** `inventive-catalyst` (F6), `zoom-out`
* **Affected Scope:** §5.3 (lines 177-185).
* **Discrepancy Description**: The examples ("2 of 10 forecasts", "7 of 10 forecasts") suggest 10 equal forecasts. The ensemble has 51 members, or fewer when the API returns fewer. The wave part moves in 25 % steps (one per wave model): one outlier model gives "Caution", two give "Dangerous" and hide the stars. The 10 %/30 % thresholds act differently for wind and waves.
* **Rationale & Recommendation**: Report wind and wave danger separately with true denominators ("2 of 4 wave models", "18 of 51 weather forecasts"). The banner takes the worse of the two. Otherwise say whether counts are rescaled to 10 or shown as "N of M". Liability: two messages to translate (EN/FR/AR).

### 13. Dead formula: wave energy flux `P` - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §2.6.
* **Discrepancy Description**: `P` is "used for the danger check and as a covariate", but neither §5 nor the covariates (`x_hs`, `x_hs2`) use it.
* **Rationale & Recommendation**: Remove it, or move it to the run-up section as a later option.

### 14. §5.1 run-up is too detailed for a deferred feature - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §5.1.
* **Discrepancy Description**: The full Stockdon equation, the EurOtop reference and the note "check constants" are implementation detail for a feature that CLAUDE.md and the design defer.
* **Rationale & Recommendation**: Replace them with one paragraph: the method, its inputs (`z_stand`, beach slope), and why it is deferred (no on-site measurements).

### 15. Wind direction convention can flip the sign - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §2.5.
* **Discrepancy Description**: §2.5 uses `θ_to` (direction the wind blows towards). 10 §1, Open-Meteo and the code (`windFromDeg`) use "from".
* **Rationale & Recommendation**: State the conversion, or write the formula with "from", so onshore and offshore are not swapped.

### 16. Centring is defined twice and inconsistently - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §1, §2.2 (`x_cloud`), §2.3.
* **Discrepancy Description**: §1 centres every covariate on its monthly mean, and §2.2 subtracts the monthly mean in `x_cloud` again. §2.3 normalises tide by P90 over a "30-day record"; 10 §3.2 says 7 days; the code uses the forecast window. A constant monthly shift does not change percentiles; centring matters only for "why" chips and a displayed `R`.
* **Rationale & Recommendation**: Define centring once in §1, per cell and month. Use the forecast-window P90.

### 17. §7 data sources table lists sources not used in v1 - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §7.
* **Discrepancy Description**: FES2022, CMEMS MED forecast waves and EMODnet beach slope appear with no indication they are not used in v1.
* **Rationale & Recommendation**: Add a "v1" column, consistent with finding 3.
