# Goldfish Review Report — Stage 5 Initial Zoom Out Review

**Target:** `spec/10-domain-logic.md` (full file)

**Context given to every reviewer:** `CLAUDE.md` (decisions of 2026-12-01 win over older specs), `spec/13-score-research.md`, `spec/14-score-model.md`, `spec/evidence/web/species-catalog-as-is.md`.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `zoom-out` | completed (verdict: FAIL) |
| `inventive-catalyst` (Mode: REVIEW) | completed (9 false compromises found) |

## Failed Reviewers

None.

## Severity Breakdown (after deduplication)

| Severity | Count |
| --- | --- |
| Blocker | 1 |
| Major | 12 |
| Nit | 3 |

Merge rule: when both reviewers raised the same issue, the higher severity is kept and both recommendations are listed.

## Overall Verdict

10 still describes the architecture from before 2026-12-01: server, database, admins, moderators, sync, API and AI. About half of the document describes removed features or the v0 score that 14 replaces. The code in `app/src/app/score/` and `data/` already follows CLAUDE.md and 14, and it no longer matches 10 in several places. Both reviewers agree on the fix. 10 should become a short "supporting algorithms for v1" document: units, species data, astronomy, cells, spot pipeline, ranking and tide extremes. 14 should own the score, the safety rules and the "why" chips. Deterministic and slow-changing work should move into build-time artefacts (GitHub Actions to static bundle).

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. Document architecture contradicts CLAUDE.md (server, DB, admins, API) - Severity: Blocker
* **Reviewer Lens:** `zoom-out` (Blocker), `inventive-catalyst` F2 (Major)
* **Affected Scope:** line 3; §2 line 23; §3.1 line 51 (`cell_forecast`); §3.4 line 115 (`app_settings`, moderators); §5 line 146 (PostGIS `ST_DWithin`); §6 lines 162, 169; §7; §8 (all); §9 lines 192-194; §11 (all); §12 (all).
* **Discrepancy Description**: CLAUDE.md says: no backend, no accounts, no AI or coach, no admin app, a solo developer, and corrections through GitHub pull requests. 10 still specifies a shared `packages/core` for "server and device", DB tables, admin-editable tunables, moderator steps, an outbox/tus sync, usage counters and an AI coach. A fresh reader cannot tell which parts are still normative.
* **Rationale & Recommendation**:
  * Delete the bodies of §8, §11 and §12, and the LLM part of §7.
  * Keep section numbers stable. Leave a one-line "Removed 2026-12-01" stub for each deleted section. Code comments cite "spec 10 §5/§6/§9/§10" (for example `rank.ts:1`, `tide.ts:8-10`, `build_spots.py:19-21`, `factors.ts:30`), so renumbering would break those citations.
  * Add a status line at the top: what 10 now covers, and that 14 owns the score.
  * Split the logic into build-time (GitHub Actions: spots, static score, percentiles, species, cell seaward points) and device-time (score, astro, tide, safety).
  * Move tunables such as safety thresholds into versioned static JSON on GitHub Pages, not `app_settings`. Replace moderator review with PR review.
  * Secondary liabilities: changing a threshold now needs a data release, which is slower in an emergency. The device must handle a missing or old static bundle.

### 2. Superseded v0 score kept beside the 14 model - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst` F1
* **Affected Scope:** §3 (lines 45-129), especially line 47; §3.3-§3.6.
* **Discrepancy Description**: Line 47 keeps v0 "until the 14 pipeline (hindcast percentiles, ensemble) is running". That pipeline already exists (`app/src/app/score/model.ts`, `stars.ts`, percentiles workflow), and no v0 code exists. The doc therefore defines two score models with different semantics:
  * Stars: `round_to_half(5·S)` vs 14 §6.1 percentile stars.
  * Confidence: null count (line 103) vs 14 §6.2 ensemble width.
  * Contributions: "relative to average" vs exact `βₖ·(xₖ − x̄ₖ)`.
  * "Mini score" (§3.6) vs 14 §6.1.

  14 §1 already says v0 is a special case of `log R = Σβₖxₖ`. 14 §4 says that, before any data, the posterior equals the priors. Other specs (09 lines 96-100, 12 E1-5, 13 line 3, 05 R-SPOT-3) still point implementers to 10 §3.
* **Rationale & Recommendation**:
  * Replace §3 with a pointer to 14. Build one log-linear engine.
  * A "degraded mode" is the same engine with fewer inputs: prior means, one deterministic member, and a prior-predicted percentile table (labelled as an approximation) until hindcast percentiles exist.
  * Keep the v0 curves only as a test fixture, if at all.
  * If the "in season now" list (§3.6) is still wanted, restate it in 14 terms (season × thermal envelope H).
  * Repoint 09, 12, 13 and 05 to 14.

### 3. §3.7 learning plan cannot work in Phase A; three refit cadences - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst` F3
* **Affected Scope:** §3.7 line 129; 13 §5; 14 §4.
* **Discrepancy Description**: The plan needs about 2,000 sessions per region, a mixed model with angler random effects, and published weight sets. In Phase A, each phone learns only from its owner's sessions (`app/src/app/score/learn.ts`). One phone never reaches that threshold, and it cannot run the 14 §8 validation. So Phase A learning never happens. Cadences also disagree: "per new weight set" (10), "monthly" (14 §4), "weekly" (CLAUDE.md Phase B).
* **Rationale & Recommendation**:
  * Delete §3.7. Describe Phase A and Phase B fitting in one place: 14 §4.
  * Global and group βs come from priors, later from the Phase B Actions refit, and ship as static data.
  * On the phone, fit only a per-angler offset, plus at most 1-2 strongly shrunken slopes (conjugate or Laplace update, works from about 10 sessions). Label the result "estimate".
  * Apply the 14 §8 validation gate only to the global model, inside Actions.
  * Pick one refit cadence.

### 4. Species schema is stale, over-specified, and conflicts with CLAUDE.md and 14 - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst` F7
* **Affected Scope:** §2 table (lines 23-41) and line 43.
* **Discrepancy Description**:
  * `names.tn` (Derja) contradicts "No Tunisian Derja".
  * `sst_range` is one range. 14 §2.1 needs the AquaMaps 4-tuple `[Tmin, Tp1, Tp2, Tmax]`.
  * `activity` 0-1, `moon_pref`, `current_pref`, `wave_pref`, `depth_range` feed only v0. 14 uses per-group β priors, and 14 §2.6 sets wave preference per structure, not per species.
  * `season real[12]` is hand-authored. 14 §2.9 derives it from OBIS/GBIF by harmonic regression.
  * `baits`, `techniques` and their catalogues are speculative.
  * `min_size_mm` disagrees with the implemented `minSizeCm`/`sizeRef` (`data/build-species.ts:25`).
  * "Reviewed by at least one experienced local angler" (line 43) contradicts "Solo developer. No field reviewers".
* **Rationale & Recommendation**: Cut the schema to what 14 and the UI consume: id, scientific name, names {en, fr, ar}, AquaMaps envelope, season (or harmonic coefficients built by Actions), activity group for 14 §2.2 priors, legal minimum size with reference, closed months, sources. Name `data/build-species.ts` as the validator. Replace angler review with per-field provenance plus `review_status`, and GitHub-issue corrections. Disclose the lack of field checks in the UI.

### 5. Spot ranking uses inputs that do not exist and a score scale that cannot rank across spots - Severity: Major
* **Reviewer Lens:** `zoom-out` (Major), `inventive-catalyst` F8 (Nit)
* **Affected Scope:** §5 lines 142-157.
* **Discrepancy Description**:
  * `dyn` = "best window score" is v0 S. The code uses best star percentile / 100 (`rank.ts:2, 29`). Percentile stars say "unusual for this spot", not "better than the next spot", so ranking and stars can disagree.
  * `evidence` (25 % weight) depends on moderators and the shared catch rate. Neither exists, and every spot is "From open data — not checked on site", so the term is a constant.
  * `habitat` (EUSeaMap) and `species` (OBIS/GBIF) are not built. The implemented static score has 3 terms with rescaled weights (`build_spots.py:167-172`), and species is a constant 0.5.
  * Step 4 "return top N with reason codes" is server API work.
* **Rationale & Recommendation**: State the static score as implemented. List habitat and evidence as "later", with no weights. Define ranking in 14 terms. The catalyst suggests ranking on the absolute expected rate λ₀(s, p, month)·R(t) × static prior, while showing stars as the per-spot percentile, with clear UI wording ("best nearby" vs "good for this spot").

### 6. Spot pipeline still assumes a moderated, published database - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §6 lines 159-169.
* **Discrepancy Description**:
  * "Approved `spot_suggestions`", the moderator diff report and the "migration-ready CSV" (step 9) assume a DB and a moderation flow.
  * Steps 6-7 (depth at 50/100/250 m, GEBCO fallback, EUSeaMap, OBIS) exceed the build: depth at 50 m only (`build_spots.py:222`).
  * The cadence is weekly here but monthly in `docs/superpowers/specs/2026-12-01-seabite-v1-design.md:104`.
* **Rationale & Recommendation**: Step 9 becomes "publish spots.json through the data workflow; changes reviewed as PR diffs". Match the steps and the cadence to the built pipeline, and mark the remaining enrichment as later.

### 7. Forecast cells: server ingestion and a hard 48 h cutoff - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst` F6
* **Affected Scope:** §9 lines 190-194; §3.3 line 103; §3.4.
* **Discrepancy Description**:
  * The grid and the nearest-cell rule are still valid (`factors.ts:30`, `static-data.ts:55`).
  * Coverage differs: "±0.3° offshore" here vs "within 30 km of the coast" in `data/cells/build_cells.py:1`.
  * The schedule, retries, `fetched_at` and "older than 48 h not served" describe a server.
  * On the phone, a hard cutoff blanks everything for an offline user at the coast, even though astronomy, tide, season and SST climatology stay valid. Confidence ignores forecast lead time.
* **Rationale & Recommendation**:
  * Keep the grid, the seaward sample point and the nearest-cell rule, and fix the coverage rule to match the build.
  * Replace the ingestion bullets with one on-device staleness rule, degraded per factor. Always show deterministic factors. For weather and wave factors, widen uncertainty with data age plus lead time.
  * Make safety asymmetric: stale data may still raise "dangerous", but it never shows "all clear". Show "No recent forecast — check conditions on site" instead.
  * Show the data age label at all times.

### 8. Tide: 7-day network window, CMEMS input, and inconsistency with 14 §2.3 - Severity: Major
* **Reviewer Lens:** `inventive-catalyst` F5 (Major), `zoom-out` (Nit)
* **Affected Scope:** §3.2 item 3 (lines 64-68); §10 (lines 196-203).
* **Discrepancy Description**:
  * Tide comes from the network-bound Open-Meteo sea-level series over 7 days, and `rmax` is a P90 over 7 days. 14 §2.3 uses 30 days.
  * "15 min from CMEMS" is unused: the v1 design uses only `sea_level_height_msl` (design doc line 113).
  * Tide is deterministic, and 14 §2.3 already names FES2022.
  * The gauge validation has no owner.
* **Rationale & Recommendation**:
  * Drop CMEMS. State one window, for the negligible-range test and for P90, in 14 §2.3, and reference it from §10.
  * Option (catalyst): GitHub Actions extracts harmonic constituents per cell and ships them in the static bundle (a few KB). The phone then predicts η(t), extrema and P90 offline for any date. Before choosing this option, check that the FES2022/AVISO licence allows redistribution. Label the output "astronomical tide": it has no storm surge, which matters in the Gabès area.
  * Keep gauge validation as an explicit pre-launch task.

### 9. Data model records catches, but learning needs sessions with effort - Severity: Major
* **Reviewer Lens:** `inventive-catalyst` F4
* **Affected Scope:** §3.7 line 129 vs §8 lines 178-186.
* **Discrepancy Description**: §3.7 says sessions with effort, including zero-catch sessions, are the key requirement. §8 persists only `catches` (Supabase outbox, tus, `user_id`). A zero-catch session cannot be stored, and the Drive `drive.appdata` backup target is missing.
* **Rationale & Recommendation**: Make `session` the root record (start, end, place, target, conditions snapshot, model version), with catches nested inside it. Store it as one append-only local log. That log feeds the Drive or file backup, the Phase A fit and the Phase B form export. Phase B export needs coarser place and time for anonymity.

### 10. Astronomy section reinvents moon transit and keeps v0-only details - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §4 lines 136-138.
* **Discrepancy Description**: The spec asks for a 5-minute altitude scan with parabolic refinement. suncalc 2.x `getMoonTimes` already returns `transit` and `lowerTransit`, and `astro.ts:43-44` uses them. Phase-name bands, civil dawn and dusk, and phase-to-age conversion serve only the v0 solunar factor. 14 uses sun-elevation bands (§2.2) and illuminated fraction (§2.7).
* **Rationale & Recommendation**: Shrink §4 to: "suncalc: sun elevation (14 §2.2), illuminated fraction, and moon upper/lower transit from `getMoonTimes`." Keep the phase-name bands only if the UI shows phase names.

### 11. Text templates reference an LLM, 4 languages and v0 reason codes - Severity: Major
* **Reviewer Lens:** `zoom-out` (overlaps `inventive-catalyst` F2)
* **Affected Scope:** §7 lines 173-176.
* **Discrepancy Description**: The optional LLM summary, "account", "fair use" and "user name" are removed scope. "4 languages" should be 3. The 0-100 score bands are v0. Reason codes (`SOLUNAR_MAJOR`, `PRESSURE_FALLING`) come from v0 factors. 14 §6.3 builds the "why" chips from exact β·x contributions.
* **Rationale & Recommendation**: Delete line 176. Use 3 languages and the 14 star bands. Define the reason codes as the 14 covariates (positive and negative variants), or move §7 into 14 §6.3.

### 12. Global `constants.ts` and a model version "returned by the API" - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 3.
* **Discrepancy Description**: No API exists. A single central constants file is the kind of shared layer CLAUDE.md discourages. The code keeps constants next to their use, each with a spec citation (for example `safety.ts:6-11`).
* **Rationale & Recommendation**: Write: "constants live next to the code that uses them, each with a spec citation; the model version is shown in About / the model card (14 §8)."

### 13. Units table: helper-level detail and unit mismatch - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §1 lines 17, 19.
* **Discrepancy Description**: `angDiff` is a helper only the v0 wind factor uses. 14 §2.5 uses vector components. "g / mm integers" conflicts with `minSizeCm` in `data/build-species.ts`.
* **Rationale & Recommendation**: Drop the `angDiff` note. Align the length unit with the species data, or change the code.

### 14. Gabès tide weight jumps at a hard polygon edge - Severity: Nit
* **Reviewer Lens:** `inventive-catalyst` F9
* **Affected Scope:** §3.3 Tide row (line 93).
* **Discrepancy Description**: The tide weight steps from 0.10 to 0.20 at a polygon boundary. Neighbouring cells on either side get discontinuous scores, and the polygon is one more hand-kept artefact.
* **Rationale & Recommendation**: Scale the tide weight (or the β prior) continuously with the local tidal range already computed per cell. The <0.10 m drop rule becomes the zero end of that curve. Document and cite the curve in code. This finding is moot if §3 is replaced by 14 (finding 2). In that case, check that 14 §2.3 has no equivalent step.

## Inventive Catalyst: False Compromises

The catalyst found false compromises. "No false compromise detected" does not apply. Mapping: F1 -> 2, F2 -> 1, F3 -> 3, F4 -> 9, F5 -> 8, F6 -> 7, F7 -> 4, F8 -> 5, F9 -> 14. Highest leverage: F1, F2, F3, F5.

## Code Files Cited by Reviewers

- `app/src/app/score/{astro,rank,safety,tide,model,stars,learn,factors}.ts`
- `app/src/app/data/static-data.ts`
- `data/spots/build_spots.py`, `data/build-species.ts`, `data/cells/build_cells.py`
- `.github/workflows/data.yml`
- `docs/superpowers/specs/2026-12-01-seabite-v1-design.md`
