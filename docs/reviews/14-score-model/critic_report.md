# Goldfish Review Report

**Target:** `/home/najmedine-mannaii/Documents/albahaar-clone/spec/14-score-model.md` (`lines 1-271`, whole file, no implementation-plan section)

**Stage:** 7, Critic Review, uninterrupted mode (single pass, no fix loop)

**Context given to reviewers:** `CLAUDE.md` (decisions of 2026-12-01, which win over older specs), `spec/10-domain-logic.md`, `spec/13-score-research.md`. The 7 external web pages linked by the document were not provided. Claims that rest only on them are unverified.

## Reviewer Status

| Reviewer | Standard | Status | Own verdict |
| --- | --- | --- | --- |
| `design` (design_critic) | feature-spec-standard | completed | Fails standard: 4 Blocker, 12 Major, 4 Nit |
| `structural` | feature-spec-standard | completed | Fails standard: 1 Blocker, 9 Major, 4 Nit |
| `style` | none | completed | Revise before use: 0 Blocker, 14 Major, 18 Nit |

## Failed Reviewers

None.

## Severity Breakdown (after deduplication)

Each merged finding keeps every reviewer's own severity. The heading shows the highest one.

| Severity | Count |
| --- | --- |
| Blocker | 4 |
| Major | 21 |
| Nit | 9 |

## Prioritized Findings (Blockers -> Major -> Nits)

### F1. No alternatives evaluated - Severity: Blocker

* **Reviewer Lens:** `design` (Blocker), `structural` (Blocker)
* **Affected Scope:** whole document. Line 33 is the only comparison, and it rejects nothing.
* **Discrepancy Description:** The feature-spec standard's Alternatives Rule requires documented, rejected options. None are given for:
  - keeping the v0 weighted geometric mean (10 §3);
  - a Fishbrain/BiteTime-style ML model (13 §5 names it "the target");
  - a frequentist GLM/GLMM instead of a hierarchical Bayesian model;
  - Poisson instead of negative binomial;
  - absolute R instead of relative percentile stars;
  - a deterministic forecast instead of ensemble Monte Carlo;
  - fixed safety limits instead of run-up physics.
* **Rationale & Recommendation:** Add an "Alternatives considered" H2. Give one concrete rejection reason per option: device CPU, data volume under Phase A, sample size, explainability, or safety semantics.

### F2. The fitting design needs a server, which CLAUDE.md does not allow - Severity: Blocker

* **Reviewer Lens:** `design` (Blocker B1; Major M2), `structural` (Major, "close to Blocker"), `style` (Major M11)
* **Affected Scope:** lines 74, 107, 142-152, 234-235, 239, 241, 245-252
* **Discrepancy Description:**
  - §4 fits a hierarchical NB-GLMM with Stan/brms or PyMC, with spot, region and angler random effects. Neither tool runs in Angular/Capacitor.
  - Under "Server: None", the spec does not say where the fit runs.
  - Phase A learns on each phone from one owner's sessions. Angler and region effects cannot be identified there.
  - "Retraining: monthly" (line 151) conflicts with the Phase B weekly GitHub Actions refit.
  - The spec does not say how the 200 posterior draws (line 144) reach the device, or who publishes the model card (line 252).
  - pyTMD/FES2022 (line 74) is Python. CMEMS (line 234) needs Copernicus credentials. CLAUDE.md allows only Open-Meteo for live fetches; static data comes from GitHub Actions.
* **Rationale & Recommendation:** Add a "Proposed architecture" H2 that splits the work three ways:
  - device runtime;
  - GitHub Actions offline work: hindcast percentiles, tide constituents, season curves, Phase B refit;
  - live Open-Meteo data.

  Then:
  - State what Phase A can fit on the phone, for example a conjugate or Laplace update of a few β in TypeScript, with no random effects.
  - State how Phase B posterior draws ship as a static asset.
  - Align the cadence to weekly.

### F3. Local learning makes the static star percentiles stale, and the hindcast is underspecified - Severity: Blocker

* **Reviewer Lens:** `design` (Blocker B2; Major M5), `structural` (Major #4), `style` (Nit N15, part)
* **Affected Scope:** lines 191-205, 209, 239
* **Discrepancy Description:**
  - Stars are percentiles of R over a 10-year hourly hindcast, and R depends on β.
  - Once Phase A changes β on a phone, every prebuilt table is wrong. Confidence (§6.2) uses the same tables, so it is wrong too.
  - Recomputing on the device needs about 87,600 covariate rows per spot per species.
  - Line 239 lists only ERA5 weather and waves. No hindcast source is given for SST, current, sea level, tide or cloud.
  - ERA5 (about 31 km reanalysis) and IFS/WAM forecasts have different climates. The spec specifies no bias correction.
* **Rationale & Recommendation:** Pick one option and document it:
  - (a) Freeze β for stars, and keep local learning as a separate personal indicator.
  - (b) Ship compact per-spot, per-month covariate summaries so the device can recompute.
  - (c) Refit only in Phase B and rebuild the tables in CI.

  Also name the hindcast source for every covariate, and specify a per-variable quantile mapping.

### F4. The danger display is weaker than the safety rule fixed for launch - Severity: Blocker

* **Reviewer Lens:** `design` (Blocker B3), `structural` (Major #6, Major #7), `style` (Major M11)
* **Affected Scope:** lines 158-185, 168-169, 250, 260
* **Discrepancy Description:**
  - CLAUDE.md fixes deterministic limits at launch and defers run-up physics (§5.1) "later". §5 presents run-up as the main rule and the fixed limits as a fallback.
  - §5.3 shows nothing below 10 % of members. Between 10 % and 30 % it shows only "Caution" and keeps the stars. So an hour whose central forecast breaks a fixed limit can show stars without any danger state. Under 10 §3.4 and CLAUDE.md, any rule hit is dangerous.
  - Line 169 drops the rocks/jetties scope of the 1.8 m and 1.0 m/10 s limits, and does not restate "> 2.5 m anywhere" for beaches.
  - Beach `R2%` has no danger threshold.
  - "z_stand measured once by moderators" (line 168, also 260) is impossible: the team is a solo developer with no field reviewers. In practice the fallback becomes the permanent rule.
* **Rationale & Recommendation:**
  - State that launch uses the CLAUDE.md limits on the deterministic or median forecast, and that this always overrides stars.
  - Use the ensemble only to add earlier warnings, never to remove one.
  - Mark §5.1 as phase 2 and define the beach run-up threshold.
  - Remove the reliance on moderators, or name another source for z_stand.
  - Justify the 10 % and 30 % thresholds, or drop them.

### F5. Problem, Goals, Non-goals, and Risks & Mitigations sections are missing - Severity: Major

* **Reviewer Lens:** `structural` (Major #2, Major #5), `design` (Major M11)
* **Affected Scope:** lines 3-7, 254-262
* **Discrepancy Description:**
  - The goal and the "honesty rule" appear only as bold paragraphs. The user problem is never stated.
  - No non-goals are listed: no backend, no absolute catch prediction, no run-up at launch.
  - §9 covers only scientific uncertainty. It does not cover:
    - device performance;
    - Open-Meteo rate limits;
    - stale or unavailable forecasts (10 §9);
    - data licences: ERA5, AquaMaps, and Open-Meteo CC BY 4.0 attribution;
    - privacy of the angler ID in Phase B;
    - model versioning (`SCORE_MODEL_VERSION` in 10).
* **Rationale & Recommendation:** Add H2 sections "Problem", "Goals / Non-goals" and "Risks & mitigations" that cover these points.

### F6. Monte Carlo compute cost and request volume are not estimated - Severity: Major

* **Reviewer Lens:** `design` (Major M1), `structural` (Major #5, part)
* **Affected Scope:** lines 142-145
* **Discrepancy Description:**
  - 51 members × 4 wave models × 200 draws = 40,800 R evaluations per hour.
  - Over 168 forecast hours, that is about 6.9 M per spot per species.
  - Spot ranking and Android background alert checks multiply this again.
  - The spec does not say whether the combination is a full cross product.
  - It does not estimate Open-Meteo free-tier requests or payload size.
* **Rationale & Recommendation:**
  - Specify the sampling, for example N random (member, model, draw) triples.
  - Set a CPU and battery budget per screen and per background check.
  - Estimate request count and payload size.

### F7. Ensemble combination and "N of 10" wording are undefined - Severity: Major

* **Reviewer Lens:** `design` (Major M12), `style` (Major M12), `structural` (Nit #13)
* **Affected Scope:** lines 177-185
* **Discrepancy Description:**
  - `p_danger` is a "share of ensemble members". The spec does not say whether that means 51 weather members or 204 combinations with the wave models.
  - It does not say how "any rule met" combines weather and wave members.
  - It does not say how the share is rounded to "N of 10".
* **Rationale & Recommendation:** Define the member combination and the rounding rule.

### F8. The "every number" goal overclaims, and design choices are presented as derived - Severity: Major

* **Reviewer Lens:** `design` (Major M6), `style` (Major M1), `structural` (Nit #13)
* **Affected Scope:** lines 5, 35, 47, 61, 82, 90, 103, 167, 168, 183, 209, 260
* **Discrepancy Description:** Line 5 says every number comes from a published formula, a measured dataset or a fitted model. The §2 heading (line 35) repeats the claim. Many numbers are design choices:
  - the prior means and SDs;
  - the `H` floor of 0.02;
  - the 0.5 m margin;
  - the default βf = 0.05;
  - the +6° light boundary;
  - the 10 % and 30 % `p_danger` cut-offs;
  - the 20/40-point confidence bands;
  - the 20 % star bands;
  - the ±60 min moon transit window;
  - the safety limits, which line 260 itself calls a "Design choice".
* **Rationale & Recommendation:** Calibrate line 5, for example "... or a stated prior or design choice listed in §9". Add a design-choices table like the one in 13 §6. Rename §2 "Covariates and their sources".

### F9. Priors are incomplete, and the wave prior has no numbers - Severity: Major

* **Reviewer Lens:** `structural` (Major #9), `design` (Major M7), `style` (Major M9)
* **Affected Scope:** lines 7, 66-70, 79, 114-115
* **Discrepancy Description:**
  - Line 7 requires a prior for every effect. None is given for x_night, x_cloud or x_flood.
  - β_hs and β_hs2 are only "centred on the commercial sea bass data". That source (13 §1.5) measured whether boats went out, not shore catch rate.
  - The species groups are not listed.
  - Line 114 says wave energy `P` feeds the danger check. §5 never uses it.
  - "How much the sea 'works' the shore" is vague wording in scare quotes.
* **Rationale & Recommendation:**
  - Add a prior table with one row per covariate and one column per species group.
  - Give numeric β_hs and β_hs2 values, and describe the source accurately.
  - Remove `P` from the safety text, or add it to a rule.

### F10. Wave period Te has no defined source - Severity: Major

* **Reviewer Lens:** `design` (Major M7, part), `style` (Major M10)
* **Affected Scope:** lines 107, 143, 233
* **Discrepancy Description:** §2.6 uses the energy period Te. Line 143 lists only `wave_height`, `wave_period` and `wave_peak_period`, yet §7 lists Te as available.
* **Rationale & Recommendation:** State which API variable gives Te, or how Te is derived (for example from Tm−1,0 or Tp). Use one term for each period throughout.

### F11. Covariate centring is defined inconsistently - Severity: Major

* **Reviewer Lens:** `structural` (Major #8), `design` (Nit N2), `style` (Nit N10, part)
* **Affected Scope:** lines 22, 28, 47, 67, 78-79, 213, 216
* **Discrepancy Description:**
  - Line 22 says every xₖ is already centred.
  - Line 67 centres only x_cloud, explicitly.
  - Line 216 subtracts x̄ₖ again.
  - x_temp (line 47) and lines 78-79 are not centred.
  - The spec does not say whether binary light indicators are centred.
  - As a result, the "exact, adds up" claim (lines 31 and 213) holds under only one of these readings.
* **Rationale & Recommendation:** Define xₖ raw in one place, centre once in the formula for R, and use that formula throughout.

### F12. Supersession of 10 §3 hides its fallback role - Severity: Major

* **Reviewer Lens:** `structural` (Major #10), `style` (Major M2), `design` (Major M11, part)
* **Affected Scope:** line 3
* **Discrepancy Description:** Line 3 says spec 14 "replaces" 10 §3. But 10 §3 says it stays the v0 fallback until the spec 14 pipeline runs. Spec 14 does not mention the fallback or the switch-over condition.
* **Rationale & Recommendation:** Write "Supersedes 10 §3. 10 §3 stays the fallback until hindcast percentiles and the ensemble pipeline run." Add a short rollout note.

### F13. Missing covariates and the no-species case are not handled - Severity: Major

* **Reviewer Lens:** `design` (Major M8), `structural` (Major #5, part)
* **Affected Scope:** lines 13-23, 82
* **Discrepancy Description:**
  - 10 §3.2 and §3.3 handled null factors and the case with no target species. Spec 14 drops both.
  - Marine values are often null near the coast (10 §9).
  - Ensemble spread for SST and currents is undefined.
* **Rationale & Recommendation:**
  - When a covariate is missing, set x to its monthly mean so it contributes 0.
  - Define a default species group.
  - Lower the confidence in both cases.

### F14. Percentile stars ignore season and spot - Severity: Major

* **Reviewer Lens:** `design` (Major M3)
* **Affected Scope:** lines 25-31, 129-136, 193-203
* **Discrepancy Description:**
  - Percentiles of R = λ/λ₀ within one spot and month cancel the season and spot effects.
  - A species that is absent that month still gets 5-star hours.
  - In a month of gales, the relatively best 20 % of hours still get 5 stars.
  - Cross-spot ranking (the "dyn" score in 10 §5) loses its input.
* **Rationale & Recommendation:**
  - Gate or cap the stars when s(month) is low.
  - Define the input used to rank spots.
  - State that the stars are relative.

### F15. Daily stars are biased upwards, and the window rules are dropped - Severity: Major

* **Reviewer Lens:** `design` (Major M4), `structural` (Nit #13), `style` (Nit N15, part)
* **Affected Scope:** line 203
* **Discrepancy Description:**
  - The best 3-hour window of a day is compared with the distribution of single hours. The maximum of about 8 windows usually lands in the top 20 %, so most days will show 4-5 stars.
  - The 10 §3.5 window rules are not carried over: dangerous hours, daylight, and night for species that feed at night.
* **Rationale & Recommendation:**
  - Build a hindcast distribution of the daily best-window value per spot and month, and rank each day against it.
  - Restore the 10 §3.5 constraints and exclude dangerous hours.

### F16. Validation is not workable at Phase A data sizes - Severity: Major

* **Reviewer Lens:** `design` (Major M9), `structural` (Major #3, part)
* **Affected Scope:** lines 151-152, 243-252
* **Discrepancy Description:**
  - "Enough data" is undefined. The threshold of about 2,000 sessions per region from 13 §5 is gone.
  - The per-decile calibration and the non-overlapping 1-star vs 5-star intervals need hundreds of sessions. One phone over 3 months cannot supply them.
  - A 3-month held-out split covers one season only.
* **Rationale & Recommendation:**
  - Set a minimum sample size per check.
  - Say which checks apply in Phase A and which in Phase B.
  - Keep everything labelled "estimate" until the checks pass.

### F17. The safety recall check has no data source and contradicts itself - Severity: Major

* **Reviewer Lens:** `design` (Major M10), `style` (Major M14), `structural` (Nit #13)
* **Affected Scope:** line 250
* **Discrepancy Description:**
  - "Every logged 'too rough' report" conflicts with "(target ≥ 90 %)".
  - No document defines a feature for recording "too rough" reports, and with no server there is no channel for them.
  - The check measures recall only. It has no false-alarm metric, so always warning would pass it.
* **Rationale & Recommendation:**
  - Write "at least 90 % of reports fall in hours with p_danger ≥ 10 %".
  - Define the report channel: local only, or the Phase B form.
  - Add a false-alarm rate.

### F18. Wind direction convention conflicts with spec 10 - Severity: Major

* **Reviewer Lens:** `style` (Major M7), `design` (Nit N1), `structural` (Nit #13)
* **Affected Scope:** lines 95-100
* **Discrepancy Description:** The formulas use θ_to. 10 §1 and Open-Meteo give direction "from". No conversion is stated, and a sign error would swap onshore and offshore.
* **Rationale & Recommendation:** State θ_to = θ_from + 180°, or write the formulas with θ_from.

### F19. "Does not change the app's structure" is uncalibrated - Severity: Major

* **Reviewer Lens:** `style` (Major M3)
* **Affected Scope:** line 33
* **Discrepancy Description:** Only the combination form is the same. The model adds hindcast percentiles, ensemble Monte Carlo, Bayesian fitting and model cards.
* **Rationale & Recommendation:** Write "keeps the same combination form, so the factor functions and the 'why' logic carry over".

### F20. Twilight bands overclaim a standard definition - Severity: Major

* **Reviewer Lens:** `style` (Major M4)
* **Affected Scope:** lines 55-61
* **Discrepancy Description:** The +6° boundary and the "low sun" part of the Twilight row are not standard twilight bands. The spec does not say how Twilight splits into x_dawn and x_dusk.
* **Rationale & Recommendation:** Say that −12° is nautical twilight and that +6° is a design choice. Add the dawn/dusk split rule.

### F21. Cloud "behaves like twilight" has no source - Severity: Major

* **Reviewer Lens:** `style` (Major M5)
* **Affected Scope:** line 63
* **Discrepancy Description:** The claim is stated as fact. Neither this spec nor spec 13 cites a source for it.
* **Rationale & Recommendation:** Mark it as an assumption and add it to the §9 table.

### F22. Tidal stream "proportional to dη/dt" is stated as a general law - Severity: Major

* **Reviewer Lens:** `style` (Major M6)
* **Affected Scope:** line 75
* **Discrepancy Description:** This holds only for a standing-wave tide. It is a modelling approximation.
* **Rationale & Recommendation:** Write "approximated as proportional (standing-wave assumption)" and list it in §9.

### F23. The onshore-wind effect is stated as fact, but spec 13 calls it untested - Severity: Major

* **Reviewer Lens:** `style` (Major M8)
* **Affected Scope:** lines 103, 223, 258
* **Discrepancy Description:**
  - Line 103 says light onshore wind "colours the water", and the chip at line 223 repeats it.
  - Line 258 says "Form known" for wind, light, current and waves.
  - 13 §1.4 calls the direction rule an angler-practice assumption to be tested. 13 §1.3 says no study gives a current optimum.
* **Rationale & Recommendation:**
  - Change line 103 to "assumed: ... may colour the water".
  - Change the chip text to "can colour the water".
  - Split the §9 row so that wind direction and the current optimum are "Form assumed".

### F24. The "ideal" chip contradicts the model - Severity: Major

* **Reviewer Lens:** `style` (Major M13)
* **Affected Scope:** line 221
* **Discrepancy Description:** "19 °C: ideal for sea bass" does not match the model. The model uses the AquaMaps preferred range, and 13 §1.1 puts the growth optimum near 22 °C.
* **Rationale & Recommendation:** Write "in sea bass's preferred range".

### F25. Unresolved parameters and windows - Severity: Nit

* **Reviewer Lens:** `design` (Nit N3, Nit N4), `structural` (Nit #13)
* **Affected Scope:** lines 78, 82, 120
* **Discrepancy Description:**
  - `P90` uses a 30-day window here but a 7-day window in 10 §3.2.
  - The "range < 0.10 m" test has no window.
  - The Gulf of Gabès polygon is undefined.
  - suncalc has no moon transit function.
* **Rationale & Recommendation:**
  - Align the windows with spec 10.
  - Define the polygon.
  - Cite the altitude-scan method from 10 §4.

### F26. Notation collisions - Severity: Nit

* **Reviewer Lens:** `style` (Nit N10)
* **Affected Scope:** lines 119, 121, 133, 136
* **Discrepancy Description:**
  - `s` is both the species index and the seasonality s(m).
  - `k` is both the covariate index and the moon's illuminated fraction.
* **Rationale & Recommendation:** Rename one symbol in each pair.

### F27. Fenced code blocks break list items - Severity: Nit

* **Reviewer Lens:** `structural` (Nit #11)
* **Affected Scope:** lines 110-114, 162-167
* **Discrepancy Description:** The fences are not indented under their bullets, so the indented text after them (lines 114 and 167) falls out of the list. Renderers handle this differently.
* **Rationale & Recommendation:** Indent the fences to the list-item level, or end the list before each fence.

### F28. Cross-references are plain text - Severity: Nit

* **Reviewer Lens:** `structural` (Nit #12)
* **Affected Scope:** lines 11, 33, 70, 115, 121, 125, 149, 169
* **Discrepancy Description:** References such as "13 §5" and "10 §3.3" are not links. Line 3 uses real links.
* **Rationale & Recommendation:** Make them relative links with anchors.

### F29. Unverified citations - Severity: Nit

* **Reviewer Lens:** `structural` (Nit #14), `style` (Nit N13, Nit N18)
* **Affected Scope:** lines 167, 185, 261, 271
* **Discrepancy Description:**
  - The Stockdon constants and five references are marked as not verified. Only Stockdon is tracked in §9.
  - Line 185 rests on Gigerenzer & Hoffrage 1995. That source is unverified and studies Bayesian inference, not single-event risk.
  - "Not looked up in this session" (line 271) will mean nothing to a later reader.
* **Rationale & Recommendation:**
  - Track all five references as open items in §9.
  - Calibrate or drop the claim at line 185.
  - Write "Not checked against primary sources as of 2026-12-01".
  - Keep the concrete Stockdon caveats at lines 167 and 261.

### F30. Overclaims in wording - Severity: Nit

* **Reviewer Lens:** `style` (Nit N2, N3, N4, N6, N7, N8, N12)
* **Affected Scope:** lines 11, 39, 54, 74, 82, 125, 152
* **Discrepancy Description:**
  - Line 11: the shared model family with creel studies is GLM, not Poisson/NB (13 §5 cites a Gamma GLM).
  - Line 39: "FishBase for every marine species" is confirmed only for the 30 app species.
  - Line 54: "Exact for any place and time" overstates suncalc, which is an approximation.
  - Line 74: "every official tide table".
  - Line 82: "macro-tidal, about 1.6 m". 1.6 m is micro-tidal under the Davies classification, so the label contradicts its own number.
  - Line 125: "the best long-term study" is a subjective judgement.
  - Line 152: "still meaningful as an estimate".
* **Rationale & Recommendation:** Calibrate each one, for example:
  - "GLMs, as used in creel studies";
  - "a 13-year creel study (Escanaba Lake, p = 0.91)";
  - "stars rank hours using the prior effect sizes".

### F31. Rhetoric and filler - Severity: Nit

* **Reviewer Lens:** `style` (Nit N1, N5, N9, N11, N17, N18)
* **Affected Scope:** lines 1, 7, 70, 129, 140, 213, 226, 228
* **Discrepancy Description:**
  - Line 1: "(scientific version)".
  - Line 7: the label "Honesty rule".
  - Line 70: "we are not sure" is informal.
  - Line 129: "how many people were recording".
  - Line 140: "instead of hiding it".
  - Line 213 repeats line 31.
  - Line 226: "for experienced users".
  - Line 228: "(all citable)".
* **Rationale & Recommendation:**
  - Drop the self-descriptions and the rhetoric.
  - Rename "Honesty rule" to "Estimate rule".
  - Line 70: write "Wide SDs encode uncertainty; the fit narrows them".
  - Line 129: write "to reduce recording-effort bias".
  - Line 213: keep only "exact and additive".

### F32. Small content gaps - Severity: Nit

* **Reviewer Lens:** `style` (Nit N5, N14, N15, N16), `structural` (Nit #13)
* **Affected Scope:** lines 70, 189, 193-203, 209
* **Discrepancy Description:**
  - Line 70: sars/saupe have β_dawn only. 13 §1.2 implies a β_dusk too.
  - Line 189 says "three things", but line 5 lists four.
  - The star table mixes "top/bottom 20 %" with ranges like "60–80 %".
  - "The same meaning everywhere" should say "relative meaning".
  - Line 209: "naturally Lower" has filler and a stray capital.
* **Rationale & Recommendation:**
  - Add β_dusk.
  - Fix the count at line 189.
  - Use percentile ranges throughout the table (80–100 ... 0–20).
  - Write "are usually lower".

### F33. External-source claims not verified - Severity: Nit

* **Reviewer Lens:** `design` (Not verified)
* **Affected Scope:** lines 142-145, 228-271
* **Discrepancy Description:** Three claims could not be checked, because the external pages were outside the context:
  - the ensemble API provides cloud and pressure members;
  - the Open-Meteo marine API offers 4 wave models;
  - the Open-Meteo free-tier limits.

  The Stockdon form, the 0.49 wave energy constant and the prior peak at 1 km/h were found consistent on inspection.
* **Rationale & Recommendation:** Check these claims against the source pages before implementing.

## Cross-cutting theme

Every reviewer independently found the same core conflict. Spec 14 was written for a server-side, moderated, monthly-retrained pipeline. CLAUDE.md (2026-12-01) fixes no server, a solo developer, Phase A on-device learning, a Phase B weekly CI refit, and fixed safety limits at launch. F2, F3, F4, F12, F16 and F17 should be resolved together in one architecture and rollout rewrite before the detailed fixes.
