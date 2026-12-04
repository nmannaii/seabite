# Consolidated Review Report: spec/14-score-model.md

**Target:** `spec/14-score-model.md` (lines 1-271, whole file)

**Flow:** EGM Uninterrupted Full Flow. Stages 5-8 ran. Stage 9 (implementation-plan review) did not run: the document has no implementation-plan section, so DetailedRange is N/A.

**Context limits:** The document links 7 external web pages (AquaMaps, Open-Meteo API docs, Stockdon et al. 2006, a USGS paper, Kaschner et al., and others). These pages were left out of the review context at every stage. No reviewer treated their content as known. Claims that rest only on them are unverified (see N6).

**Source reports** (same folder):

| Stage | Report | Reviewers | Status |
| --- | --- | --- | --- |
| 5 | `zoom_out_report.md` (Z1-Z17) | zoom-out, inventive-catalyst | completed |
| 6 | `comprehension_report.md` (C1-C12) | comprehension | completed |
| 7 | `critic_report.md` (F1-F33) | design, structural, style | completed |
| 8 | `intermediate_zoom_out_report.md` (I1-I11) | zoom-out (intermediate) | completed |

73 raw findings in total.

## Verdict

**Not ready.** The model form (log-linear rate, percentile stars, additive "why" chips) is sound, and most of it is already built. The document is not. It describes a server-era pipeline with pooled data, moderators, Stan fitting, monthly retraining and run-up physics. CLAUDE.md (2026-12-01) requires an on-device, no-backend, solo-developer app with fixed safety limits. Code cites "14 §x" for every formula, so this file is the implementation contract, and today it contracts for the wrong system.

Fix order (from Stage 8, adopted):

1. B1: one subtractive rewrite into a v1 contract plus a short "Later (Phase B)" section. Fold design doc §5.4 into it.
2. B2: safety section rewritten in the same pass.
3. M1 (prior table), then M5, M7, M3.
4. The remaining Major and Nit items, filtered by the triage below.

Applying every raw finding one by one would roughly double the file. The Stage 8 triage is applied here: items that add machinery the project's own decisions make unnecessary are rejected or deferred, and are listed as such so later passes do not bring them back.

**Counts:** 2 Blocker, 12 Major, 7 Nit.

## Prioritized Action Items

### 🔴 Blocker

#### B1. The document conflicts with CLAUDE.md and has no v1 / later split
* **Sources:** Z1, I1, F2 (also feeds M2, M3, M8)
* **Lines:** whole file; mainly 3-7, 74 (§2.3), 142-145 (§3), 147-152 (§4), 158-169 (§5.1), 228-241 (§7), 243-252 (§8)
* **Problem:** Spec 14 prescribes things the app must not build: a hierarchical brms/Stan NB-GLMM with angler and region random effects, retrained monthly; FES2022 through `pyTMD` (Python); CMEMS data that needs Copernicus credentials; `z_stand` "measured once by moderators"; 200 posterior draws; a validation gate on pooled held-out sessions. CLAUDE.md says: no server, Phase A per-phone learning, Phase B weekly GitHub Actions refit, fixed safety limits at launch, run-up later. The real v1 choices sit in the design doc (`docs/superpowers/specs/2026-12-01-seabite-v1-design.md` §5.4), so there are two sources of truth.
* **Action:**
  1. Add a "v1 model" section that is the contract: prior coefficients used directly, deterministic forecast plus weather ensemble for danger and confidence, Open-Meteo as the only live source, star tables built in CI, labelled "estimate".
  2. Add a short "Later (Phase B)" section (content in M2).
  3. Move §4 (pooled fit), §5.1 (run-up), parameter draws, FES2022/CMEMS and §8 into that section or delete them.
  4. Fold design §5.4 into spec 14. Make the design doc point to spec 14.
  5. Do this rewrite before any detailed fix below.

#### B2. Safety: fixed limits must always override stars, and missing data must fail closed
* **Sources:** F4, Z7, I6, Z14, C4, Z12, C12, F7 (display part)
* **Lines:** 154-185 (§5), 158-169 (§5.1), 168-169, 177-185 (§5.3), 250 (§8.4), 260
* **Problem:**
  - §5 presents run-up physics as the main rule and the CLAUDE.md fixed limits as a fallback. CLAUDE.md makes the fixed limits the launch rule.
  - §5.3 shows nothing below 10 % of members and only "Caution" (stars kept) between 10 % and 30 %. An hour whose central forecast breaks a fixed limit can therefore show stars with no danger state. Under 10 §3.4 and CLAUDE.md any rule hit is dangerous.
  - Line 169 drops the "rocks/jetties" scope of the 1.8 m and 1.0 m / ≥ 10 s limits and omits "> 2.5 m anywhere".
  - No path covers a failed ensemble or marine fetch, stale data or offline use. Stars could show with no danger check.
  - `z_stand` "measured once by moderators" (lines 168, 260) is impossible with a solo developer and no field reviewers.
  - "N of 10 forecasts" wording does not match 51 weather members and 4 wave models, and the wave part moves in 25 % steps.
* **Action:**
  1. Open §5 with the CLAUDE.md limits copied verbatim, including structure scope: gusts > 45 km/h; waves > 1.8 m on rocks/jetties or > 1.0 m with period ≥ 10 s; > 2.5 m anywhere; thunderstorm (name the weather-code set).
  2. Apply them to the deterministic forecast. A hit always marks the hour dangerous and hides its stars.
  3. The weather ensemble may only add an earlier "Caution" ("N of 51 weather forecasts", true denominator). It can never remove a danger flag. Waves carry no ensemble spread in v1.
  4. Stale or unavailable forecast (spec 10 §9): no stars, show "No current forecast — check conditions on site".
  5. Replace §5.1 with one "Later" paragraph: method, inputs (`z_stand`, beach slope), and why it is deferred (no on-site measurements). Drop the Stockdon equation and constants.
  6. Remove §8.4 from v1 (see M2).

### 🟡 Major

#### M1. The prior table is the v1 model, and it is missing
* **Sources:** Z8, I9, F9, C2, C6 (prior part), F32 (β_dusk), C10 (`x_cloud` at night)
* **Lines:** 7, 39-70 (§2.1-2.2), 114-115 (§2.6), 129-136 (§2.9); prior lines 47, 70, 82, 90, 103, 115, 121, 125
* **Problem:** With priors used as coefficients, the prior means are the scoring model. The spec gives numbers only for predators and sars. Night, cloud, bottom and cephalopod groups and all wave priors (`β_hs`, `β_hs2`, only "centred on the commercial sea bass data") have none. That source (13 §1.5) measured boat activity, not shore catch rate. Species groups are never listed, and the spec does not say how per-species envelopes (§2.1) and seasonality (§2.9) combine into a per-group rate. `priors.ts` fills the gaps with invented values and tags them `// 14 §2.6`, which breaks the CLAUDE.md citation rule. Sars/saupe have `β_dawn` but no `β_dusk`.
* **Action:** Add one table: covariate × species group (groups listed, with member species), mean, and source or "design choice". Leave out the SD column for v1 (unused until Phase B). Give numeric wave priors per structure and describe their source accurately. State how per-species envelope and season values combine into a group. State `x_cloud` behaviour at night. Decide `β_dusk` for sars/saupe.

#### M2. Phase B and validation: reduce to one paragraph, restore the entry threshold
* **Sources:** I4, F16, F17, C5, Z2 (cadence, §8 part), F2 (cadence)
* **Lines:** 142-145 (§3), 147-152 (§4), 205, 243-252 (§8), 250
* **Problem:** The spec carries machinery for a fitted posterior (200 β draws, a 4-check gate) but dropped the pooled-fit threshold (about 2,000 sessions per region, 13 §5 and 10 §3.7). A free app collecting opt-in data through a Google Form may stay below it for a long time. One phone's data can never meet the §8 gate. "Retraining: monthly" (line 151) conflicts with the weekly CI refit. §8.4 says "every" report and then "target ≥ 90 %", has no data channel in a serverless app, and has no false-alarm metric. "Before enough data" (line 152) is undefined.
* **Action:** Replace §4 and §8 with one Phase B paragraph: entry trigger (restore about 2,000 sessions per region), weekly GitHub Actions refit, and "§8 checks apply then". Remove parameter draws from §3 and §6.2. If §8 is kept for Phase B, fix §8.4: "at least 90 % of 'too rough' reports fall in hours with `p_danger` ≥ 10 %", name the Google Form as the channel, add a false-alarm rate, and set a minimum sample size per check.

#### M3. The Phase A personal fit is built but not specified
* **Sources:** I5, Z2 (Phase A part), F2 (Phase A part)
* **Lines:** 147-152 (§4); affects "why" chips and ranking
* **Problem:** `learn.ts` already runs a personal Poisson MAP fit (≥ 10 sessions) that changes ranking and "why" chips. Spec 14 has no section for it; the design doc says negative binomial, the code says Poisson, §4 says hierarchical NB. About 10 sessions from one angler cannot move a β meaningfully, and a per-angler offset cancels out of any ranking. Chips may shift on noise under a "learned" label.
* **Action:** Add one short Phase A paragraph: model (pick Poisson or NB and match the code), minimum session count, which β may move, how strongly they are held to the prior, and what the user sees. State that stars never use personal coefficients. Alternative, if the value is not there: below about 30-50 sessions the feature only shows "your log: N sessions" and changes nothing.

#### M4. Star tables: frozen β, reference unit and hindcast sources
* **Sources:** F3, Z4 (unit, drift, smoothing), C8 (sources, recompute), I2 (part), I11
* **Lines:** 22, 191-205 (§6.1), 209, 239
* **Problem:** Stars are percentiles of `R` over a 10-year hindcast, and `R` depends on β, so any refit makes the shipped tables wrong. The spec ranks "against every hour at the same spot", but design and code use one 0.1° cell and a reference place (`starPlace()`, no shore normal, structure `beach`), so §2.5 wind-direction and §2.6 per-structure wave terms never reach the stars. Line 239 names only ERA5 weather and waves; no hindcast source is given for SST, current, sea level, tide or cloud. The forecast uses the ensemble median, which is smoother than single hindcast hours.
* **Action:** State in the spec: stars use the shipped prior (later population) β only; percentile tables are rebuilt in CI only when that β changes. State the unit: per cell, per month, per species group including "any", computed for the reference place. Say which covariates affect stars and which affect only ranking and "why". Name the hindcast source for each covariate (consider Open-Meteo historical ERA5 as the single provider; not verified, see N6). Rank like with like, or state the median-smoothing bias.

#### M5. Stars are relative; say so, and fix the best-window bias
* **Sources:** Z5, F14, F15, I7, C8 (3-hour window), F32 ("same meaning")
* **Lines:** 5, 25-31, 129-136, 189-205, 203
* **Problem:** Percentiles within one place and month cancel season and spot effects (`λ₀` cancels in `R = λ/λ₀`). Five stars in January means "top fifth of January hours here", even when every hour is poor; an out-of-season species still gets 5-star hours. §6.1 claims "the same meaning everywhere". Comparing a day's best 3-hour window with the distribution of single hours pushes most days to 4-5 stars. The 10 §3.5 window rules (no dangerous hours, daylight, night for night feeders) were dropped. "Any species" (design §5.8, `anySpeciesRate`) and the cross-spot ranking input (10 §5 "dyn") are undefined.
* **Action:** State once that stars mean "good for this place and month". Show season through the in-season species list, not the stars. In the CI table build, rank the day's best window against a hindcast distribution of daily best-window values (no correction on the device). Restore the 10 §3.5 window constraints. Define "any species" and the input used to rank spots.

#### M6. Monte Carlo and confidence: weather ensemble only in v1
* **Sources:** Z6, C3, C7, F7 (combination), F6 (moot)
* **Lines:** 142-145 (§3), 177 (§5.3), 207-209 (§6.2)
* **Problem:** 51 members × 4 wave models × 200 β draws = 40,800 evaluations per hour per spot, multiplied across 168 hours, spots and background alerts. Pairing (cross product, random, sampled) is undefined. Prior-only β draws would make confidence "Low" almost everywhere, regardless of lead time. `ensemble.ts` pairs each weather member with one deterministic wave value.
* **Action:** Remove β draws. Base confidence on the weather ensemble only, state the formula, and state that waves carry no spread in v1. Fetch ensembles per forecast cell, not per spot. Use a fixed seed per spot and hour if any sampling remains. Background alerts use the deterministic path.

#### M7. Remove zero-effect terms and dead formulas from v1
* **Sources:** Z9, Z13, I8
* **Lines:** 74-82 (§2.3: `x_flood` at 79, tide outside Gabès at 82), 103 (§2.5 `β_off`), 108-114 (§2.6 `P`), 117-121 (§2.7 moon), 123-125 (§2.8 pressure)
* **Problem:** With priors as coefficients, zero-mean terms (moon, moon transit, pressure, offshore wind, tide outside Gabès) contribute exactly 0 but cost code, tests and chip templates. Ten personal sessions cannot "confirm" them. `x_flood` has no prior and was not built. Wave energy flux `P` is "used for the danger check and as a covariate", but neither uses it.
* **Action:** Drop these terms from the v1 model. Keep moon times as UI information only (13 §1.7). Write "tide: Gulf of Gabès only". Delete the `P` formula. List the dropped terms in the Phase B paragraph as candidates for the pooled fit. This makes C10 (`x_flood` prior, φ source), F25 (moon transit method) and C6/F9 (`P` part) moot.

#### M8. Classify inputs as build-time or live, and name each API variable
* **Sources:** Z3 (classification), Z17, I11, F10, I2 (sea level)
* **Lines:** 74 (§2.3), 107 (§2.6), 143, 228-241 (§7)
* **Problem:** FES2022 via `pyTMD`, CMEMS MED and OBIS/GBIF processing cannot run on a serverless phone. §7 lists them without saying they are not used in v1. ERA5 through Copernicus C3S needs a CDS account in CI. `Te` (energy period) is used in §2.6, but line 143 lists only `wave_height`, `wave_period`, `wave_peak_period`.
* **Action:** Add a "v1 / later" column and a "build-time / live" column to §7. Live: Open-Meteo only. Tide in v1: Open-Meteo sea level (FES2022 not needed in any form). Name the build-time source the CI actually uses. Name the Open-Meteo variable for each covariate, including how `Te` is obtained (or switch to an available period and use one term throughout).

#### M9. Define centring once
* **Sources:** C1, F11, Z16, F25 (P90 window)
* **Lines:** 22, 28, 47, 67, 78-79, 213, 216
* **Problem:** Line 22 says every `xₖ` is already centred; line 67 centres `x_cloud` explicitly; line 216 subtracts `x̄ₖ` again; `x_temp` and the tide terms are raw. Binary light indicators are unaddressed. The "exact, adds up" claim (lines 31, 213) holds under only one reading. The tide P90 uses a 30-day record here, 7 days in 10 §3.2, the forecast window in code.
* **Action:** Define every `xₖ` raw. Centre once, in the formula for `R`, per cell and month. Use that formula for the chips. Use the forecast-window P90 and align spec 10.

#### M10. Overclaims: goal statement and claims stated as fact
* **Sources:** Z10, F8, F19, F20, F21, F22, F23, F24
* **Lines:** 3-7, 33, 35, 55-61, 63, 75, 103, 221, 223, 258
* **Problem:** "Every number comes from a published formula, a measured dataset or a fitted model" (line 5, repeated at 35) is false for v1: coefficients are hand-set priors, and many numbers are design choices (H floor 0.02, +6° light boundary, 10 %/30 % cut-offs, confidence bands, star bands, safety limits). Specific claims stated as fact: "does not change the app's structure" (33); +6° as standard twilight and no dawn/dusk split rule (55-61); cloud "behaves like twilight" (63, no source); tidal stream "proportional to dη/dt" (75, standing-wave approximation); onshore wind "colours the water" (103, 223, 258; 13 §1.4 calls it untested); "19 °C: ideal for sea bass" (221; model uses the AquaMaps preferred range).
* **Action:** Restate the goal around the real gains: percentile stars, exact attribution, a fit-ready form. Say plainly that v1 numbers are cited priors and design choices, labelled "estimate". Mark each claim above as assumption or design choice in the text, and list them in §9 (the M1 table's "source" column covers prior values). Rename §2 "Covariates and their sources". Chip text: "can colour the water", "in sea bass's preferred range".

#### M11. Missing covariate values and the no-species case are unhandled
* **Sources:** F13
* **Lines:** 13-23, 82
* **Problem:** 10 §3.2-3.3 handled null factors and the case with no target species. Spec 14 drops both, yet marine values are often null near the coast (10 §9).
* **Action:** When a covariate is missing, set it to its centring mean so it contributes 0, and lower confidence. Use the "any species" group (M5) when no species is chosen.

#### M12. Wind direction convention can swap onshore and offshore
* **Sources:** F18, Z15
* **Lines:** 95-100 (§2.5)
* **Problem:** Formulas use `θ_to`. Spec 10 §1, Open-Meteo and the code (`windFromDeg`) use "from". No conversion is stated.
* **Action:** Write the formulas with `θ_from`, or state `θ_to = θ_from + 180°`. Name the source of the shore normal `θ_n`.

### 🟢 Nit

#### N1. Supersession of 10 §3: one model, no parallel fallback
* **Sources:** Z11, F12
* **Lines:** 3, 33; `spec/10-domain-logic.md` §3 (line 47)
* **Action:** Write "Supersedes 10 §3 fully." Degraded mode lives inside the one model (prior β, deterministic forecast, confidence Low, labelled). Update 10 §3 to say it is superseded. See Conflicts for why the fallback is dropped.

#### N2. Real design forks and non-goals, briefly
* **Sources:** F1 (shrunk), F5 (shrunk)
* **Lines:** 3-7, 33, 254-262
* **Action:** Add a 3-row table of the real forks with one rejection reason each: MAP/prior vs hierarchical Bayes; percentile vs absolute stars; deterministic vs ensemble danger. Add a 3-line non-goals list: no backend, no absolute catch prediction, no run-up at launch. No full "Alternatives" or "Risks" sections (see deferred list).

#### N3. Undefined terms and missing small values
* **Sources:** C9, C10 (remaining parts), F25 (remaining parts)
* **Lines:** 7, 50, 78, 82, 95, 150, 173, 241
* **Action:** Define or remove: "Seabite" (7, 241), "cell" (78), `θ_n` source (95, also M12), "region" (150), `species.sources` (50), thunderstorm weather-code set (173), the Gulf of Gabès polygon (82), the window for the "range < 0.10 m" test (78). Expand "13 §x" / "10 §x" shorthand once at the top.

#### N4. Symbol collisions
* **Sources:** C11, F26
* **Lines:** 119, 121, 133, 136, and the `R`/`P` uses
* **Action:** Rename one of each pair: `R(t)` vs `R2%`; beach slope `βf` vs effects `βₖ`; `P` vs `P90` (moot if `P` is deleted per M7); `s` species index vs `s(m)` seasonality; `k` covariate index vs illuminated fraction.

#### N5. The rewrite will break code citations
* **Sources:** I10
* **Lines:** whole file
* **Action:** Keep §2.x covariate numbering stable where possible. Update the `// 14 §` comments in the code in the same change as the rewrite.

#### N6. Verify external-source claims before implementing
* **Sources:** F33, F29 (Gigerenzer part), I11 (unverified part)
* **Lines:** 142-145, 185, 228-271
* **Action:** Check against the source pages: the ensemble API provides cloud and pressure members; the marine API offers 4 wave models; free-tier limits; whether Open-Meteo historical covers the hindcast variables. Calibrate or drop the line-185 claim resting on Gigerenzer & Hoffrage 1995. Replace "not looked up in this session" (271) with a dated note.

#### N7. Small factual and wording slips
* **Sources:** F30 (line 82), F32 (remaining parts)
* **Lines:** 82, 189, 193-203, 209
* **Action:** Line 82: "macro-tidal, about 1.6 m" contradicts itself (1.6 m is micro-tidal); fix the label. Line 189: "three things" vs four listed at line 5. Star table: use percentile ranges throughout (80-100 … 0-20). Line 209: "naturally Lower" to "usually lower".

## Rejected and Deferred

**Rejected (adds machinery the project's decisions make unnecessary; per Stage 8 I2):**
- Ship 300-500 hindcast covariate vectors per cell and month so the phone recomputes cut-points (Z4 catalyst proposal, F3 option b). Stars use frozen shipped β; CI rebuilds tables.
- Per-cell tidal constituents with a harmonic sum on the phone (Z3 catalyst proposal). Open-Meteo sea level suffices for a Gabès-only term.
- Split population posterior plus personal Laplace layer, shipping covariance and φ (Z2 catalyst proposal). Premature before Phase B data exists.
- Gate or cap stars by season (F14 part). Wording plus the in-season species list is enough.
- Separate wind and wave danger denominators and rounding to "N of 10" (Z12, C12, F7 rounding part). Waves carry no spread in v1; display is "N of 51 weather forecasts".

**Deferred (Stage 8 triage I3):**
- Full "Alternatives considered" section with 7 options (F1) and full Problem / Goals / Risks sections (F5). Shrunk to N2. Stale-forecast risk is covered by B2.
- CPU, battery and request budgets (F6). Moot once β draws are gone (M6).
- Per-variable quantile mapping between ERA5 and forecast climates (F3 part).
- Cross-references as anchored links (F28).
- Tracking all five unverified references in §9 (F29 part). Stockdon constants are moot after B2.
- Remaining wording overclaims (F30 except line 82) and rhetoric/filler (F31). Most disappear when deferred sections are cut; revisit after the rewrite.
- Fenced code blocks inside list items (F27). The affected blocks (lines 110-114, 162-167) are `P` and Stockdon, both removed by M7 and B2. Fix only if any survive.

## Conflicts Between Stages and Resolutions

1. **Star recomputation.** Stage 5 (Z4) proposed shipping hindcast covariate samples for on-device recomputation; Stage 7 (F3) offered three options. Stage 8 (I2) chose "freeze β for stars, rebuild in CI" because the design already says stars never use personal coefficients. **Adopted I2** (M4).
2. **Tide source.** Z3 proposed per-cell constituents on the phone; F2 listed tide constituents as GitHub Actions work. I2 says Open-Meteo sea level is enough. **Adopted I2** (M8); constituents rejected.
3. **Phase A fit.** Z2 proposed a two-layer posterior with a Laplace personal layer; F2 asked to state a conjugate/Laplace update. I5 questioned the value of a personal fit at ~10 sessions. **Adopted I5:** one paragraph, with an explicit option to make it display-only (M3).
4. **10 §3 fallback.** F12 (Major) wants 10 §3 kept as a fallback with a switch-over condition. Z11 (Nit) wants it fully superseded. Stage 8 did not rule. **Adopted Z11** (N1): the built code has no fallback, the model runs from day one on priors, and two parallel models go against CLAUDE.md requirement 1. F12's underlying point (line 3 is unclear about 10 §3) is kept.
5. **Season and stars.** F14 proposed gating stars by season. Z5 and I7 proposed wording only. **Adopted I7** (M5).
6. **Best-window bias.** Z4 asked to "compare like with like"; F15 proposed a hindcast distribution of daily best-window values; I7 proposed ranking 3-hour window means against hindcast 3-hour window means. I7's version fixes smoothing but not the max-of-about-8-windows selection that F15 identified. **Adopted F15's method, built in CI as I7 requires** (M5).
7. **Danger display.** Z12 and C12 asked for separate wind/wave denominators and rounding rules; I6 reduced the ensemble to "N of 51 weather forecasts" with no wave spread. **Adopted I6** (B2).
8. **Safety severity.** F4 rated the danger display a Blocker; Z7 and I6 rated safety Major. **Kept Blocker** (B2): as written, an hour that breaks a CLAUDE.md fixed limit can show stars with no danger state. That is a user-safety defect, not a scope issue. Stage 8 gave no reason to downgrade it.
9. **Centring severity.** Z16 rated it Nit; C1 and F11 rated it Major. **Kept Major** (M9): the chips' "exact, adds up" claim depends on it.
10. **Wind direction severity.** Z15 Nit, F18 Major. **Kept Major** (M12): a sign error swaps onshore and offshore.
11. **Star percentile staleness severity.** F3 rated it Blocker. **Downgraded to Major** (M4): once B1 and I2 fix the β source for stars, the remaining work is naming sources and the unit.
12. **Alternatives severity.** F1 rated it Blocker. **Downgraded to Nit** (N2), per I3: the feature-spec standard was applied to a model reference, and a 3-row fork table covers the real decisions.
13. **Requests for more detail on terms to be removed.** C10 (`x_flood` prior, φ source) and F25 (moon transit method) ask for detail on terms M7 removes. **Moot** per I8.

## Traceability Matrix

| Raw finding | Consolidated item / disposition |
| --- | --- |
| Z1 No v1/later split, CLAUDE.md conflict | B1 |
| Z2 Fitting/validation cannot run in Phase A | M2 (cadence, §8), M3 (Phase A); Laplace split rejected |
| Z3 Build-time vs runtime inputs | M8; constituents-on-phone rejected |
| Z4 Star percentile unit, drift, bias | M4; "ship inputs" rejected |
| Z5 Stars relative | M5 |
| Z6 Monte Carlo oversized, combination undefined | M6 |
| Z7 No fail-closed safety path | B2 (§8.4 part to M2) |
| Z8 v1 prior values missing | M1 |
| Z9 Zero-mean terms | M7 |
| Z10 Goal overclaims | M10 |
| Z11 Two models in parallel | N1 |
| Z12 `p_danger` false precision | B2; separate denominators rejected |
| Z13 Dead formula `P` | M7 |
| Z14 §5.1 run-up too detailed | B2 |
| Z15 Wind direction convention | M12 |
| Z16 Centring defined twice | M9 |
| Z17 §7 lists non-v1 sources | M8 |
| C1 Centring contradictory | M9 |
| C2 Species group vs species | M1 |
| C3 Ensemble combination | M6 |
| C4 Run-up method for rocks | B2 (moot: §5.1 deferred) |
| C5 Safety recall contradicts itself | M2 |
| C6 Wave covariate and priors underspecified | M1 (priors); M7 (`P`, moot) |
| C7 Confidence before fitting | M6 |
| C8 Star percentile mechanics | M4 (sources, recompute); M5 (3-hour window) |
| C9 Undefined terms | N3 |
| C10 Missing values | N3 (`x_cloud` at night to M1; thunderstorm codes N3; "enough data" M2); `x_flood`, φ, illuminated-fraction name moot (M7) |
| C11 Symbol collisions | N4 |
| C12 Natural-frequency display | B2 (moot: "N of 51 weather forecasts") |
| F1 No alternatives | N2 (shrunk); full section deferred |
| F2 Fitting needs a server | B1; M2 (cadence); M3 (Phase A) |
| F3 Stale star percentiles, hindcast underspecified | M4 (options a + c); option b rejected; quantile mapping deferred |
| F4 Danger display weaker than fixed rule | B2 |
| F5 Missing Problem/Goals/Risks | N2 (non-goals); Risks section deferred; stale data in B2 |
| F6 Compute and request budgets | Moot (M6 removes β draws); deferred |
| F7 Ensemble combination, "N of 10" | M6 (combination); B2 (display); rounding rejected |
| F8 "Every number" overclaim | M10 |
| F9 Priors incomplete | M1; `P` part M7 |
| F10 `Te` source | M8 |
| F11 Centring inconsistent | M9 |
| F12 Supersession hides fallback | N1 (fallback dropped, see Conflict 4) |
| F13 Missing covariates, no species | M11 |
| F14 Stars ignore season and spot | M5; gating rejected |
| F15 Daily stars biased, window rules dropped | M5 |
| F16 Validation unworkable in Phase A | M2 |
| F17 Safety recall check | M2 |
| F18 Wind direction | M12 |
| F19 "Does not change structure" | M10 |
| F20 Twilight bands | M10 |
| F21 Cloud like twilight | M10 |
| F22 Tidal stream ∝ dη/dt | M10 |
| F23 Onshore wind as fact | M10 |
| F24 "Ideal" chip | M10 |
| F25 Unresolved parameters and windows | M9 (P90 window); N3 (range window, Gabès polygon); moon transit moot (M7) |
| F26 Notation collisions | N4 |
| F27 Fenced code blocks in lists | Moot (blocks removed by M7, B2); deferred if any survive |
| F28 Plain-text cross-references | Deferred |
| F29 Unverified citations | N6 (Gigerenzer, dated note); Stockdon moot (B2); tracking all five deferred |
| F30 Wording overclaims | N7 (line 82); rest deferred |
| F31 Rhetoric and filler | Deferred |
| F32 Small content gaps | M1 (β_dusk); M5 ("same meaning"); N7 (count, table ranges, "Lower") |
| F33 External claims unverified | N6 |
| I1 Root conflict unresolved | B1 |
| I2 Earlier proposals add unneeded complexity | Applied: M4, M8, M3; three proposals rejected |
| I3 Critic triage | Applied throughout (see Rejected and Deferred) |
| I4 Phase B may never arrive | M2 |
| I5 Phase A fit unspecified | M3 |
| I6 Safety deterministic, always overrides | B2; M6 |
| I7 Stars relative | M5 (window method adjusted, Conflict 6) |
| I8 Zero-effect terms | M7 |
| I9 Prior table missing | M1 |
| I10 Restructuring breaks citations | N5 |
| I11 Name CI data sources | M8; verification in N6 |
