# Goldfish Review Report

**Target:** `/home/najmedine-mannaii/Documents/albahaar-clone/spec/10-domain-logic.md` (`1-222`, whole file; no implementation-plan section)

**Stage:** 7 (Critic Review), uninterrupted mode, single pass, no fix loop.

**Context given to every reviewer:** `CLAUDE.md` (decisions of 2026-12-01; wins over older specs), `spec/13-score-research.md`, `spec/14-score-model.md`, `spec/evidence/web/species-catalog-as-is.md`.

## Reviewer Status

| Reviewer | Standard | Status | Verdict |
| --- | --- | --- | --- |
| `egm-design` | feature-spec-standard.md | completed | Not ready (4 Blocker, 11 Major, 7 Nit) |
| `egm-structural` | feature-spec-standard.md | completed | FAIL (2 Blocker, 4 Major, 6 Nit) |
| `egm-style` | none | completed | 1 Blocker, 9 Major, 10 Nit |

## Failed Reviewers

None.

## Severity Breakdown (after deduplication)

| Severity | Count |
| --- | --- |
| Blocker | 4 |
| Major | 18 |
| Nit | 17 |

Where reviewers gave different severities to the same finding, both are kept and shown as `lens: severity`.

## Prioritized Findings (Blockers -> Major -> Nits)

### Blockers

### B1. Removed architecture is written as current, with no notice - Severity: Blocker
* **Reviewer Lens:** `egm-design` (Blocker), `egm-structural` (Blocker), `egm-style` (Blocker)
* **Affected Scope:** Lines 3, 23-29, 43, 113-115, 146, 157, 162, 169, 173-176, 178-186 (§8), 188-194 (§9), 205-210 (§11), 212-222 (§12)
* **Discrepancy Description**: `CLAUDE.md` (2026-12-01) sets no server, no accounts, no admin app or moderators, no community, no AI coach, no fish ID. The phone fetches Open-Meteo directly. Static data comes from GitHub Actions. The file still states the opposite in the present tense: "server and the device… returned by the API" (3), "DB, editable by admins" (23), `jsonb`/`numrange` types, `app_settings` "so moderators can tighten them" (115), PostGIS `ST_DWithin` (146), "verified by moderators" (157), `spot_suggestions` and moderator diff report (162, 169), LLM summary (176), server catch sync with `user_id`, tus and guest-to-account (§8), server ingestion and "not served" (§9), AI fair-use budget (§11), coach context (§12). Only §3 has a status banner (47). §8 also contradicts the Backup decision (Drive `appdata` + file export).
* **Rationale & Recommendation**: A fresh engineer would build removed subsystems. Add a dated status line under the H1 that points to `CLAUDE.md`. Delete §11 and §12, or mark them "Removed (CLAUDE.md 2026-12-01)". Rewrite §8 as local storage + Drive `appdata` backup/export. Rewrite §9 as on-device fetch and cache, with cell metadata precomputed by CI. Replace admin/moderator/DB wording with "static JSON built by CI, changed by PR". Rewrite line 3 so it does not claim a server or API.

### B2. No "Alternatives considered" section - Severity: Blocker
* **Reviewer Lens:** `egm-design`, `egm-structural`
* **Affected Scope:** Lines 1-222 (whole file). Decisions named: 99 (weighted geometric mean), 133 (suncalc), 148 (`exp(−dist_km/15)`), 151 (static-score weights), 173 (templates vs LLM), 180-183 (Dexie/tus), 190 (0.1° grid), 196-201 (moving average + peak pick vs harmonic fit)
* **Discrepancy Description**: The feature-spec standard fails a spec that proposes one path with no documented, rejected alternatives. Some rationale exists in 13/14 but is not linked as an alternatives evaluation.
* **Rationale & Recommendation**: Add an H2 "Alternatives considered". One row per key decision: rejected option and concrete trade-off (cost, accuracy, complexity, offline fit). Link existing rationale (13 §1-§2, 14 §1, the `CLAUDE.md` stack decision).

### B3. No Problem, Goals/Non-goals, or Risks & Mitigations sections - Severity: Blocker / Major
* **Reviewer Lens:** `egm-design` (Blocker), `egm-structural` (Major, as two findings: Problem/Goals and Risks)
* **Affected Scope:** Lines 1-5; risk content scattered at 5, 97, 105-115, 129, 203
* **Discrepancy Description**: The intro gives location, test policy and one caveat, but no problem statement and no scope boundary. Risks are buried in prose. Unstated risks include: safety false negatives, nearshore vs offshore forecast mismatch, forecast unavailable offline, wrong tide extrema, uncalibrated score, Open-Meteo free-tier rate limits with every phone fetching, catch-data privacy, on-device compute cost of the 7-day hourly score. Missing non-goals (accounts, AI, community) are part of why B1 went unnoticed.
* **Rationale & Recommendation**: Add H2 "Problem" and "Goals / Non-goals" (removed features as explicit non-goals, aligned with the `CLAUDE.md` v1 scope). Add an H2 "Risks and limits" table (risk, impact, mitigation), modelled on 14 §9.

### B4. Safety gate depends on an undefined, inconsistent `structure` enum - Severity: Blocker
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 73, 111, 153, 161
* **Discrepancy Description**: `structure` has a different value set at each use: beach/rocks/pier/harbour (73); pier/breakwater/rocky_cape (111); plus harbour mouth, groyne, beach segment, other (153); plus slipway (161). The rock/jetty wave limit (Hs > 1.8 m, or > 1.0 m with period ≥ 10 s) applies only to {pier, breakwater, rocky_cape}. Groynes, harbour mouths and rocky shores not tagged as a cape fall through to the 2.5 m limit. `CLAUDE.md` applies the stricter limit to "rocks/jetties". This is a safety false-negative path.
* **Rationale & Recommendation**: Define one closed `structure` enum in §2/§6 with an explicit OSM-tag mapping. Map each value to a safety class and a wave band. Put groyne, harbour mouth and rocky shore in the rock/jetty class. Default unknown/other to the stricter class.

### Major

### M1. §3 supersession leaves two live contracts and dangling dependencies - Severity: Major
* **Reviewer Lens:** `egm-structural`, `egm-design`
* **Affected Scope:** Lines 45-47, 103, 105-121, 125, 147-149, 175
* **Discrepancy Description**: Line 47 says §3 is replaced by 14 "until the 14 pipeline is running", with no exit criterion. §5 ranking (`dyn`, 147-149) and §7 reason codes still consume §3.5; §3.6 uses `fSst`. 14 redefines safety (§5), stars (§6.1, percentiles vs `round_to_half` at 120) and confidence (§6.2 High/Medium/Low vs "low"/"normal" at 103). It is unclear whether §3.4-§3.6 are still normative. The §3 heading (45) shows no superseded state.
* **Rationale & Recommendation**: State which model ships in v1 and the switch condition (for example: percentile files published, ensemble fetch working). Give each §3 subsection a status (for example "3.4 safety: normative, matches CLAUDE.md; 3.5 stars: superseded by 14 §6.1"). Define one output contract (stars, confidence, reasons, danger) that both models fill, and point §5 and §7 at it.

### M2. Tuning plan assumes pooled data that Phase A does not collect - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-style`
* **Affected Scope:** Lines 5, 127-129
* **Discrepancy Description**: "about 2,000 sessions per region" and a GLMM with an angler random effect need pooled data. Phase A learns per phone only; pooled data exists only in Phase B (opt-in Google Form), with no volume estimate. "Region" is undefined. Line 5 says "catch data" while §3.7 says "sessions with effort".
* **Rationale & Recommendation**: Split into a Phase A per-device method (for example shrinkage of a few coefficients toward the prior) and a Phase B pooled refit in CI. Give a realistic volume estimate and a fallback if the threshold is never reached. Use "sessions with effort" in both places.

### M3. Species schema does not support the 14 model and keeps Derja - Severity: Major
* **Reviewer Lens:** `egm-design` (Major), `egm-style` (Major, language part)
* **Affected Scope:** Lines 25-41 (esp. 29, 31, 34); language count at 175, 222
* **Discrepancy Description**: 14 §2.1 needs AquaMaps `Tmin`, `Tp1`, `Tp2`, `Tmax`; schema has only `sst_range`. 14 §2.2 needs a species group; none exists. 14 §2.9 uses harmonic-smoothed OBIS seasonality. `names.tn` and "4 languages" conflict with "English, French, Arabic. No Tunisian Derja". `moon_pref` uses `none`; the source catalogue uses `any`.
* **Rationale & Recommendation**: Add `temp_envelope {min, pref_min, pref_max, max}` and `group`. Store season as 12 values plus provenance. Change `names` to `{ar,fr,en,synonyms[]}` (Derja forms only as search synonyms if wanted). Use "3 languages (en, fr, ar)". Align enum names. Version the species JSON with `SCORE_MODEL_VERSION`.

### M4. "Reviewed by an experienced local angler" contradicts "no field reviewers" - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-style`
* **Affected Scope:** Line 43
* **Discrepancy Description**: A solo developer cannot meet this v1 criterion; `CLAUDE.md` rules it out.
* **Rationale & Recommendation**: Require a cited source per value, state values are not field-reviewed, and point to the "Suggest a correction" GitHub-issue path.

### M5. Reason-selection rule cannot be implemented as written - Severity: Major
* **Reviewer Lens:** `egm-design`, `egm-style`
* **Affected Scope:** Line 121
* **Discrepancy Description**: `wᵢ·ln fᵢ` is always ≤ 0, so "highest" means least negative. "Relative to their average" does not say which average. When 2 vs 3 factors are chosen, tie-breaks, and whether negative reasons show are all unstated.
* **Rationale & Recommendation**: Define contribution as `wᵢ·(ln fᵢ − ln f̄ᵢ)` with a named baseline `f̄ᵢ` (for example a per-cell monthly mean in static data). Take the top 3 positive values, minimum 2, with a tie-break. Or point to 14 §6.3.

### M6. Safety thresholds not marked as design choices - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 107-113
* **Discrepancy Description**: Exact limits with a physical rationale read as validated. 13 §3 says "No validated wave-height cutoff exists" and the 45 km/h limit is "not from a study".
* **Rationale & Recommendation**: Add before the list: "Limits are design choices, not validated cutoffs (13 §3)."

### M7. Thresholds in `app_settings` for moderators contradict "fixed limits at launch" - Severity: Major
* **Reviewer Lens:** `egm-style` (also covered by B1 from `egm-design`, `egm-structural`)
* **Affected Scope:** Line 115
* **Discrepancy Description**: `CLAUDE.md` says fixed limits at launch and has no moderators.
* **Rationale & Recommendation**: "Thresholds are constants in `constants.ts`; changes ship with an app or data release."

### M8. Wind-direction rule stated as fact; 13 calls it an untested assumption - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 71
* **Discrepancy Description**: "(light onshore, coloured water)" reads as established. 13 §1.4 says it is angler guidance to be tested.
* **Rationale & Recommendation**: Append "angler-practice assumption, untested (13 §1.4)".

### M9. Unsupported rationale for the geometric mean - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 99
* **Discrepancy Description**: "matches how anglers think ('great tide but a gale = no')" is unsourced and uses tide, which 13 rates weak. 13 §2 gives real evidence.
* **Rationale & Recommendation**: Replace with "one very poor factor (gale, cold water) pulls the score down, consistent with the sea bass wave data (13 §1.5, §2)".

### M10. "never by an LLM by default" is self-contradictory; LLM path is removed scope - Severity: Major
* **Reviewer Lens:** `egm-style` (also `egm-design` Nit on 174-176: "user name (optional)" assumes accounts)
* **Affected Scope:** Lines 173-176
* **Discrepancy Description**: An absolute plus a default, then line 176 describes the exception. `CLAUDE.md` removes AI and accounts.
* **Rationale & Recommendation**: Line 173: "Deterministic templates in i18n catalogs, chosen by rules." Delete line 176 and the "user name" input.

### M11. Micro-tidal null pushes most of the coast to "low" confidence - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 67, 103
* **Discrepancy Description**: `fTide` is `null` where the 7-day range < 0.10 m (much of the north coast). Confidence is "low" at 2+ nulls, so one more missing input makes most of the coast low-confidence. "Not applicable" and "missing" are conflated.
* **Rationale & Recommendation**: Use two outcomes: `not_applicable` (excluded from the null count) and `missing`.

### M12. Tide extrema heights biased low by smoothing - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 196-203
* **Discrepancy Description**: A centred 3-point moving average on hourly data attenuates M2 by (1+2·cos(2π/12.42))/3 ≈ 0.92, about 8 % (≈ 0.13 m on a 1.6 m Gabès range). Step 4 refines on the smoothed series, so heights are biased. The tide-gauge source for step 6 is not named.
* **Rationale & Recommendation**: Use the smoothed series only to locate extrema; refine height on the raw series, or fit M2/S2/K1/O1 harmonics. Name the Gabès/Sfax gauge source and its access terms.

### M13. v0 stars uncalibrated and likely compressed - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 99-103, 119-120, 174
* **Discrepancy Description**: Factor floors of 0.4-0.8 put typical hours near 0.6-0.9, so `round_to_half(5·S)` clusters at 3-4.5 stars. The §7 "poor" band (0-34) would rarely trigger outside the safety gate. No evidence the distribution is usable.
* **Rationale & Recommendation**: Simulate S over a year of hindcast for a few cells before shipping v0 and publish the star distribution. Rescale (per-cell, per-month percentile as in 14) or state an acceptance criterion.

### M14. Offshore model points used for nearshore conditions and safety - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 71-74, 109-111, 190-193
* **Discrepancy Description**: The marine sample point moves up to 0.15° seaward. 5-8 km grids miss sheltering, shoaling and harbour effects. The cell can face a different coast than the spot. Exposed spots can be under-warned. No error bound or mitigation.
* **Rationale & Recommendation**: List as a risk. Mitigate with a per-spot exposure sector from `shore_normal_deg`, a sample point on the spot's side of the coast, a conservative default, and wording that says the forecast is offshore.

### M15. Static-score "evidence" term is constant; "species" term is effort-biased - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 151-157, 167
* **Discrepancy Description**: With no moderators and no shared catch rate in Phase A, every spot gets evidence = 0.5, wasting a 0.25 weight. Raw OBIS/GBIF counts track survey effort (14 §2.9 corrects for this). Habitat depends on "EUSeaMap if coverage confirmed" with an imputed 0.6.
* **Rationale & Recommendation**: Drop or redefine the evidence term for v1. Normalise species counts by sampling effort. Renormalise weights when habitat is unknown instead of imputing 0.6.

### M16. 48 h "not served" cut-off breaks offline use - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Line 194
* **Discrepancy Description**: Anglers go where there is no signal. Refusing data older than 48 h makes a downloaded 7-day forecast unusable on day 3. The 9 h rule assumes server ingestion cadence.
* **Rationale & Recommendation**: Base staleness on the phone's last successful fetch versus the forecast hour's lead time. Show degraded confidence for future hours still inside the fetched forecast. Keep a hard cut only for past hours and now.

### M17. No status, date or version header for the document - Severity: Major
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 1-5
* **Discrepancy Description**: `CLAUDE.md` precedence depends on whether a spec predates 2026-12-01; this file does not say.
* **Rationale & Recommendation**: Add "Status / Last updated / Governs" directly under the H1 (pairs with B1).

### M18. Language set is stale (Derja key, "4 languages") - Severity: Major / Nit
* **Reviewer Lens:** `egm-style` (Major), `egm-design` (Nit)
* **Affected Scope:** Lines 29, 175, 222
* **Discrepancy Description**: Covered in M3 for the schema; listed here because `egm-style` raised it as its own Major and it also affects §7 and §12 text.
* **Rationale & Recommendation**: See M3.

### Nits

### N1. `cosFull` and default SST range undefined - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 59, 77
* **Discrepancy Description**: `cosFull` is never defined (presumably sin²); with max(cos², sin²) ≥ 0.5 the phase term spans only 0.925-1.0. "Season-weighted mean of the top 5 in-season species' ranges" is ambiguous.
* **Rationale & Recommendation**: Give both formulas explicitly; say if the narrow span is intended.

### N2. Discontinuities in factor curves - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 70, 74
* **Discrepancy Description**: `fWind` drops 0.4 to 0.1 at 35 km/h; `fWave` jumps 0.6 to 0.15 below `min`. Small forecast changes flip scores and reasons.
* **Rationale & Recommendation**: Make curves continuous or justify the cliffs.

### N3. Default night inclusion makes the window rule vacuous; long sentence - Severity: Nit
* **Reviewer Lens:** `egm-design`, `egm-style`
* **Affected Scope:** Lines 62, 119
* **Discrepancy Description**: Default `activity.night` 0.65 ≥ 0.6, so night hours are always eligible without a species. Midnight-crossing windows unspecified. The 40+ word sentence hides whether "plus the night hours" extends the range or adds windows.
* **Rationale & Recommendation**: Split into two sentences. State the intended default and the Africa/Tunis day-boundary rule.

### N4. Wave period type ambiguous - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 13, 51, 111
* **Discrepancy Description**: "period" does not distinguish `wave_period` (mean) from `wave_peak_period`. The ≥ 10 s rule must use peak period.
* **Rationale & Recommendation**: Name `wave_peak_period` in §3.1 and §3.4.

### N5. `shore_normal_deg` derivation garbled; undefined for piers - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Line 165
* **Discrepancy Description**: "direction from the point to the nearest coastline segment's seaward normal" does not parse. For a pier tip the nearest coastline normal is meaningless.
* **Rationale & Recommendation**: Define as the seaward normal of the nearest coastline segment; for linear structures use the structure axis or both sides.

### N6. suncalc timezone pitfall - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 133-136
* **Discrepancy Description**: `SunCalc.getMoonTimes` uses the device's local midnight; the transit scan says "local midnight" with no zone. Results shift off Africa/Tunis.
* **Rationale & Recommendation**: Compute day boundaries in the display timezone; pass `inUTC` or explicit UTC midnights.

### N7. §8 sync: inline sub-steps and conflicting conflict rules - Severity: Nit
* **Reviewer Lens:** `egm-structural`, `egm-style`
* **Affected Scope:** Lines 183-184
* **Discrepancy Description**: Sub-steps a/b/c run together in one list item though order matters. "Higher `updated_at` wins" conflicts with "local pending edits are never overwritten" when the remote is newer.
* **Rationale & Recommendation**: Moot if §8 is rewritten per B1. Otherwise nest the list and state which rule wins.

### N8. Inconsistent cross-reference style - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 5, 43, 47, 63, 77, 84, 93, 111, 129
* **Discrepancy Description**: Some references are links (43, 47, 84); most are bare ("09 §1", "13 §1.2", "07 §3.3"). 07 and 09 are never linked.
* **Rationale & Recommendation**: Pick one convention (link first mention, or all).

### N9. Requirement IDs on some H2 headings only - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 7, 21, 131, 159, 171 (and body refs at 151, 203)
* **Discrepancy Description**: §1, §2, §4, §6, §7 carry no R-* ID; §6 cites R-SPOT-2 only in body text.
* **Rationale & Recommendation**: Add IDs to every H2 that implements a requirement, or mark it "(supporting)".

### N10. Pandoc escape artefacts in raw source - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 38, 67, 70, 74, 76, 136, 138, 202
* **Discrepancy Description**: `\<`, `\>`, `\[` (for example `real\[12\]`, `w \< 5`) hurt raw readability.
* **Rationale & Recommendation**: Unescape, or wrap expressions in code spans.

### N11. Orphan "Was:" note; fragment with no subject - Severity: Nit
* **Reviewer Lens:** `egm-structural`, `egm-style`
* **Affected Scope:** Line 140
* **Discrepancy Description**: Only §4 has an as-is comparison, and it is a subjectless fragment.
* **Rationale & Recommendation**: Move as-is comparisons into one "Changes from the original" section, or write "The original app used fixed clock windows and a moon age from a fixed epoch, ignoring location."

### N12. Cross-document pointer drift - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 45-47; `spec/evidence/web/species-catalog-as-is.md` line 100
* **Discrepancy Description**: The as-is file points to "10 §3", which is now superseded by 14.
* **Rationale & Recommendation**: When updating the line 47 banner, point the as-is note to 14 §1.

### N13. Tide weight reallocation ambiguous - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 93
* **Discrepancy Description**: "extra 0.10 taken proportionally from the others" in a table cell; unclear if weights still sum to 1.00 or if line 99 renormalisation covers it.
* **Rationale & Recommendation**: Sentence under the table: "In the Gabès polygon, tide = 0.20 and the other weights are scaled by 0.80/0.90."

### N14. Stacked parentheticals hide the no-species SST fallback - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 77
* **Discrepancy Description**: Two parenthetical groups in a row.
* **Rationale & Recommendation**: Put the fallback on its own bullet (see also N1).

### N15. Redundant wording and duplicate caveat - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 5, 47, 68, 97
* **Discrepancy Description**: "Slack water scores low, mid-tide high" (68) restates the formula. Lines 5 and 97 repeat the same caveat with two terms ("reasoned starting point" vs "evidence-ranked prior"). "scientific model" (47) is a subjective label.
* **Rationale & Recommendation**: Use "evidence-ranked prior (13 §2)" once. Drop the restatement and the "scientific" label.

### N16. Label drift against 14 and subjective UI wording - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 103, 115, 209
* **Discrepancy Description**: "Dangerous — don't fish" vs 14 §5.3 "Dangerous — don't fish here". "low/normal" vs 14 §6.2 "High/Medium/Low". "friendly resting message" is subjective.
* **Rationale & Recommendation**: Align labels with 14 or note the v0 difference (see M1). Quote string keys instead of "friendly".

### N17. Mixed British and American spelling - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 21, 99, 151, 173
* **Discrepancy Description**: "catalogue" vs "catalogs"; "normalised" next to "catalogs".
* **Rationale & Recommendation**: Pick one variant across the spec.

## Not findings (kept by reviewers)

- Heading hierarchy is clean (one H1, ordered H2 §1-§12, H3 only in §3). Tables and nested lists are well formed. Link targets 13, 14 and the as-is catalogue exist (`egm-structural`).
- Caveats at lines 5, 97 and 203 name concrete decisions or actions (`egm-style`).
