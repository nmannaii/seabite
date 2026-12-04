# Consolidated Review Report: spec/10-domain-logic.md

**Target:** `spec/10-domain-logic.md` (lines 1-222, whole file)
**Flow:** EGM Uninterrupted Full Flow, consolidation step.
**Inputs:** `zoom_out_report.md` (Stage 5, "Z5"), `comprehension_report.md` (Stage 6, "Comp"), `critic_report.md` (Stage 7, "Cr"), `intermediate_zoom_out_report.md` (Stage 8, "Z8").
**Not run:** Stage 9 (no implementation-plan section; DetailedRange N/A).

## Stage Status

| Stage | Reviewers | Status | Raw counts |
| --- | --- | --- | --- |
| 5 Initial Zoom Out | `zoom-out`, `inventive-catalyst` | completed | 1 Blocker, 12 Major, 3 Nit (14 merged items) |
| 6 Comprehension | `comprehension` | completed | 0 Blocker, 7 Major, 11 Nit |
| 7 Critic | `design`, `structural`, `style` | completed | 4 Blocker, 18 Major, 17 Nit (merged) |
| 8 Intermediate Zoom Out | `zoom-out` | completed | 1 Blocker, 17 Major, 10 Nit |
| 9 Implementation readiness | none | not run | N/A |

## Summary

| Priority | Count |
| --- | --- |
| 🔴 Blocker | 2 |
| 🟡 Major | 12 |
| 🟢 Nit | 4 |

All stages agree on the core problem. Spec 10 still describes the architecture from before 2026-12-01 (server, API, DB, moderators, sync, AI coach), and it keeps a v0 score model that spec 14 and the code have replaced. The direction adopted here is the Stage 5/Stage 8 one: shrink spec 10 to a short reference for the supporting algorithms that code cites (§1, §4, §5, §6, §9, §10). `CLAUDE.md`, spec 14 and `docs/superpowers/specs/2026-12-01-seabite-v1-design.md` own everything else. Many Stage 6 and Stage 7 findings polish text that this direction deletes. They are marked moot in the Traceability Matrix.

### Order of work

1. Do Major M2 (move the "any species" rule into 14) and Major M8 (make 14 §5 the safety source) before deleting §3. Otherwise the design doc reference at line 147 and the safety rules lose their home.
2. Then do Blocker B1 and Major M1 together. They remove most of the document.
3. Then rewrite the surviving sections (M4-M7, M9-M11, B2).
4. Nits last.

## Conflicts Between Stages and Resolution

| # | Conflict | Resolution |
| --- | --- | --- |
| X1 | Cr B2/B3 add "Alternatives considered", "Problem", "Goals/Non-goals", "Risks" H2 sections. Z8 B1 says do not grow the document. | Z8 wins. Spec 10 is shrinking to a reference. Rationale lives in 13, 14 and the design doc; risks in 14 §9. Keep one useful part of Cr B3: the status paragraph lists removed features as explicit non-goals (folded into B1). |
| X2 | Z5 #1 moves safety thresholds into remote versioned JSON. Z8 B7 rejects it; `CLAUDE.md` says "fixed limits at launch". | Z8 wins. Safety limits stay as code constants (`safety.ts:6-11`); change only by app release. No remote fetch path for safety. |
| X3 | Cr M7 says thresholds go in a central `constants.ts`. Z5 #12 and Z8 B8 say constants live next to their use. | Z5/Z8 win; the code already follows that and `CLAUDE.md` discourages shared layers. |
| X4 | Cr B4 designs a new closed `structure` enum. Z8 C3 says document the mapping the code already has. | Z8 wins on the method (document `build_spots.py:24-31` and `safety.ts:25`). Cr B4's Blocker severity is kept: the spec text, as written, gives a safety false-negative path to anyone who builds from it. Check groyne, harbour mouth and rocky shore map to the strict class, which Z8 C3 says they do. |
| X5 | Z5 #3 and #5 propose a new Phase A learning design (per-angler offset, 1-2 slopes) and λ₀·R ranking. Z8 B11 says design doc line 117 already decides Phase A. | Z8 wins. Spec 10 points to the design doc and 14 §4. Any challenge to Phase A is raised against the design doc, not here. |
| X6 | Z5 #8 suggests shipping FES2022 harmonic constituents; Cr M12 suggests harmonic fit. Z8 B4: design doc line 113 rejects FES2022 for v1 (licence, pipeline cost), and `tide.ts:49-58` already refines on raw samples. | Z8 wins. Keep the design doc tide source. Add "raw" to §10 step 4. Gauge validation stays a task. |
| X7 | Z5 #7 proposes per-factor staleness decay. Cr M16 proposes lead-time-based staleness. Z8 B10: the ensemble spread already widens with lead time. | Z8 wins. Two rules only: always show data age; never show "all clear" without a fresh forecast. Drop the 48 h hard cut-off. Stale data may still raise "dangerous" (Z5 #7 asymmetry kept). |
| X8 | Cr M14 adds a per-spot exposure sector and coast-side sample point. Z8 B5 calls it new scope. | Z8 wins. Record the nearshore/offshore mismatch as a known limit in 14 §9 and label the data "open-sea forecast". |
| X9 | Cr M15 normalises OBIS counts for sampling effort. Z8 B6/C5: the species term is a constant 0.5 in code. | Z8 wins. Drop species, habitat and evidence terms from the v1 static score; list them as "later" with no weights. |
| X10 | Cr M3 versions species JSON with `SCORE_MODEL_VERSION`. Z8 B9 points to `manifest.json` (design doc line 108). | Z8 wins. Use the manifest. |
| X11 | Z5 #4 adds per-field provenance and `review_status`. Z8 B12 calls it new data and UI scope. | Z8 wins. A cited `sources` field per species plus the GitHub-issue correction path. |
| X12 | Z5 #2 and Cr N12 repoint specs 09, 12, 13, 05 and the as-is catalogue to 14. Z8 B13 says fix spec 10 only. | Z8 wins for this review. Logged as Nit N4 (deferred to those documents' own reviews). Exception: edits to spec 14 and the design doc that are prerequisites for deleting text here (M2, M8, M12, C2's line 147) stay in scope. |
| X13 | Comp says no Blockers; Z5, Cr and Z8 each report a Blocker for removed architecture. | Blocker kept. Comprehension reviewed clarity without `CLAUDE.md`, so it could not see the conflict. |
| X14 | Z5 #5 rates the ranking issue Major; inventive-catalyst F8 rated it Nit. | Major kept (Z5 merge rule: higher severity). |

## Prioritized Action Items

### 🔴 Blockers

#### B1. Removed architecture is written as current; no status line
* **Affected lines:** 1-5 (incl. 3); 23-29; 43; 113-115; 146; 157; 162; 169; 173-176; §8 178-186; §9 188-194; §11 205-210; §12 212-222.
* **Problem:** `CLAUDE.md` (2026-12-01) removed the server, API, DB, accounts, admins, moderators, sync, community and AI coach. The file states all of them in the present tense: "server and the device… returned by the API" (3), "DB, editable by admins" (23), `jsonb`/`numrange`, `app_settings` for moderators (115), PostGIS `ST_DWithin` (146), moderator verification (157), `spot_suggestions` and moderator diff (162, 169), LLM summary (176), server catch sync with tus and `user_id` (§8), server ingestion (§9), AI fair-use budget (§11), coach context (§12). There is no status, date or owner header, so a reader cannot apply the `CLAUDE.md` precedence rule. A new engineer would build removed subsystems.
* **Action:**
  1. Under the H1, add a dated status paragraph: what 10 now covers (units, astronomy, spot ranking, spot pipeline, cell grid, tide extremes); that `CLAUDE.md`, spec 14 and the v1 design doc own the score, safety, species fields, learning and static jobs; and the removed features as explicit non-goals.
  2. Replace the bodies of §8, §11 and §12 with one-line "Removed 2026-12-01 (CLAUDE.md)" stubs. In the §8 stub, point to where the local session log and Drive `appdata`/file backup are defined (design doc).
  3. Delete line 176 and the "user name (optional)" input.
  4. Rewrite line 3: no server, no API, no central `constants.ts`. Constants live next to the code that uses them, each with a spec citation. The model version is shown in About / model card (14 §8).
  5. Replace admin/moderator/DB wording everywhere with "static JSON built by GitHub Actions, changed by pull request".
  6. Keep all section numbers. Code cites them (`rank.ts:1`, `tide.ts:1-49`, `build_spots.py:19-222`, `factors.ts:30`, `build_cells.py:1`, `.github/workflows/spots.yml:1`).

#### B2. `structure` has three vocabularies; the safety wave limit can miss rock/jetty spots
* **Affected lines:** 73, 111, 153, 161, 164.
* **Problem:** Line 73 uses beach/rocks/pier/harbour; line 111 pier/breakwater/rocky_cape; line 153 adds harbour mouth, groyne, beach segment, other; line 161 adds slipway; line 164 refers to a "highest-priority structure" with no order. Read literally, groynes, harbour mouths and untagged rocky shores fall through to the 2.5 m limit instead of the `CLAUDE.md` "rocks/jetties" limit. That is a safety false negative in normative text. The code is already correct: four app structures (`pier`, `rocks`, `beach`, `harbour`), OSM mapping in `build_spots.py:24-31` (groynes and harbour entrances map to `pier`), strict limit on `rocks` and `pier` (`safety.ts:25`).
* **Action:** In §6, replace the three vocabularies with one table copied from the code: OSM tag, app structure, safety class, and the priority order used when several tags match. State that unknown/other falls back to the strict class, or say explicitly what the code does if it does not. Remove the per-structure wave lists from lines 73 and 111 (they go with §3). Fix the "five structures" comment at `build_spots.py:23` separately (code, not this spec).

### 🟡 Major

#### M1. Superseded v0 score kept beside spec 14
* **Affected lines:** §3, 45-129 (esp. 45, 47, 99-103, 117-125); dependents at 147-149 and 175.
* **Problem:** About 40 % of the file defines a v0 model (geometric mean, `round_to_half(5·S)`, null-count confidence, "relative to average" reasons, §3.6 mini score). Line 47 keeps it "until the 14 pipeline is running", with no exit condition, but that pipeline exists (`model.ts`, `stars.ts`, `explain.ts`, percentiles workflow) and no v0 code exists. §5 ranking and §7 reasons still consume §3.5. Readers cannot tell which contract is live.
* **Action:** After M2 and M8 are done, replace §3 with a short pointer: score, stars, confidence and "why" chips are defined in 14 (§2, §6.1-§6.3) and design doc §5.4. Keep subsection numbers 3.1-3.7 as one-line stubs only if code cites them; otherwise one stub for §3. Repoint §5 and §7 at 14 outputs. If the "in season now" list (§3.6) is still wanted, restate it in 14 terms (season × thermal envelope) inside 14, not here.

#### M2. Deleting §3 breaks the "any species" reference in the design doc
* **Affected lines:** §3.2 item 7, line 77; design doc line 147.
* **Problem:** The design doc defines "any species" stars "as spec 10 §3.2 already does". The rule itself is unclear: "season-weighted mean of the top 5 in-season species' ranges" has no ranking or weighting definition, and is hidden in stacked parentheses.
* **Action:** Before M1, write the rule into 14 (§2.1 or §6.1) with an explicit formula: how the 5 species are chosen, how they are weighted, and which envelope values are averaged. Then update design doc line 147 to cite 14.

#### M3. §3.7 learning plan cannot run in Phase A; three refit cadences
* **Affected lines:** 5, 127-129.
* **Problem:** The plan needs about 2,000 sessions per (undefined) region and a mixed model with an angler random effect. Phase A learns on one phone only, so it never reaches that volume or the 14 §8 validation. Cadence disagrees: "per new weight set" (10), monthly (14 §4), weekly (`CLAUDE.md` Phase B). Line 5 says "catch data" while §3.7 says "sessions with effort".
* **Action:** Delete §3.7 (with M1). Point to design doc §5.4 line 117 for Phase A and to 14 §4 for Phase B. Make 14 §4 state one Phase B cadence that matches `CLAUDE.md` (weekly). Confirm the design doc stores sessions with effort, including zero-catch sessions, as the root record; if it does not, raise it against the design doc.

#### M4. Species schema is stale and conflicts with `CLAUDE.md` and 14
* **Affected lines:** §2, 21-43 (esp. 29, 31, 34, 43); 175 and 222 ("4 languages").
* **Problem:** `names.tn` keeps Derja; "4 languages" should be 3. `sst_range` is one range where 14 §2.1 needs `[Tmin, Tp1, Tp2, Tmax]`. No species group for 14 §2.2 priors. `activity`, `moon_pref` (`none` vs source `any`), `current_pref`, `wave_pref`, `depth_range` feed only v0. `season real[12]` is hand-written where 14 §2.9 derives it. `baits`/`techniques` are speculative. `min_size_mm` vs code `minSizeCm`/`sizeRef` (`data/build-species.ts:25`). Line 43 "reviewed by at least one experienced local angler" contradicts "no field reviewers". "30-40 species for v1" vs design doc line 149 "12 most common shore species".
* **Action:** Replace the §2 table with a pointer to design doc §5.3 line 105 (v1 fields) and `data/build-species.ts` (validator). Keep only a short note: names in en/fr/ar (no Derja), a cited `sources` field per species, values not field-checked, corrections through the "Suggest a correction" GitHub issue, versions in `manifest.json`. Drop the species count or use 12.

#### M5. Spot ranking and static score do not match the built code
* **Affected lines:** §5, 142-157.
* **Problem:** `dyn` is "best window score" (v0 S); code uses best star percentile / 100 (`rank.ts:2, 29`). `evidence` (25 % weight) depends on moderators and a shared catch rate that do not exist, so it is constant; its three cases have no precedence or 0-1 mapping. `species` is a constant 0.5 (`build_spots.py:169`), so every spot gets the same 0.125. `habitat` (EUSeaMap) is not built. Step 4 "top N with reason codes" is API work. Line 147 mentions a "next 7 days" mode the input contract (line 144) does not list.
* **Action:** State `dyn` and the static score exactly as built (`rank.ts`, `build_spots.py:167-172`): structure plus distance drop-off, with the actual weights. List habitat, species and evidence under "later", with no weights. Remove step 4's API wording. Either add the 7-day mode to the input contract or delete it. Add one sentence on the known mismatch: stars are per-spot percentiles, so "best nearby" ranking and "good for this spot" stars can disagree; UI wording must say which is which.

#### M6. Spot pipeline still assumes a moderated database
* **Affected lines:** §6, 159-169.
* **Problem:** Approved `spot_suggestions`, moderator diff report and "migration-ready CSV" (step 9) assume a DB. Steps 6-7 (depth at 50/100/250 m, GEBCO fallback, EUSeaMap, OBIS) exceed the build (depth at 50 m only, `build_spots.py:222`). Cadence is weekly here, monthly in design doc line 104. Line 165 (`shore_normal_deg`) does not parse and is undefined for pier tips. "Coastline polygon" vs OSM line, "ports' closed areas" source, and `overrides.csv` are undefined.
* **Action:** Step 9 becomes "publish `spots.json` through the data workflow; changes reviewed as PR diffs". Match steps to `build_spots.py`; mark the rest "later". Remove the cadence and let the workflow file define it. Define `shore_normal_deg` as the seaward normal of the nearest coastline segment, and say what the code does for linear structures. Name the coastline and closed-area sources and the `overrides.csv` location.

#### M7. Forecast cells: server ingestion and a 48 h cut-off that breaks offline use
* **Affected lines:** §9, 188-194; 103.
* **Problem:** Grid and nearest-cell rule are valid (`factors.ts:30`, `static-data.ts:55`). Coverage differs: "±0.3° offshore" vs "within 30 km of the coast" (`build_cells.py:1`). Schedule, retries, `fetched_at` and "older than 48 h not served" describe a server; on a phone the cut-off makes a downloaded 7-day forecast useless on day 3. Cell id format `"lat3_lon3"` vs example `36.85_11.05`. "Seaward" sample point undefined.
* **Action:** Keep the grid, the seaward sample point and the nearest-cell rule; fix coverage to match `build_cells.py`; fix the id format to match the code; define "seaward" in one sentence. Replace the ingestion bullets with two on-device rules: always show the data age; never show "all clear" without a fresh forecast (show "No recent forecast — check conditions on site"), while stale data may still raise "dangerous". Delete the 48 h cut-off.

#### M8. Safety rules have no single source and miss what the code does
* **Affected lines:** §3.4, 105-115; 13, 51 (wave period); 14 §5.1, §5.3.
* **Problem:** 10 §3.4 describes one deterministic gate. The code evaluates safety per ensemble member and maps to none/caution/danger at 10 % / 30 % (`safety.ts:30-42`); wave period falls back to swell peak period (design doc line 116). "Period" does not say peak vs mean, and the ≥ 10 s rule needs peak. The limits read as validated, but 13 §3 says no validated wave cutoff exists and 45 km/h is not from a study. 14 §5.1 says `z_stand` is "measured once by moderators" (removed scope). Labels differ ("Dangerous — don't fish" vs 14 §5.3 "… here").
* **Action:** Make 14 §5 the single safety source: `CLAUDE.md` fixed limits, `wave_peak_period` named, the ensemble levels from `safety.ts`, the 13 §3 caveat ("limits are design choices, not validated cutoffs"), run-up marked "later", and moderator wording removed. Reduce 10 §3.4 to a pointer (with M1).

#### M9. Tide: inconsistent window, unused CMEMS, biased extrema wording, unnamed gauge
* **Affected lines:** §3.2 item 3, 64-68; §10, 196-203; 93.
* **Problem:** Range test and `rmax` P90 use 7 days here, 30 days in 14 §2.3, and the whole fetched series in code (`tide.ts:12-15`). The 7-day window is not anchored. "15 min from CMEMS" is unused (design doc line 113 uses only `sea_level_height_msl`). A centred 3-point mean attenuates M2 by about 8 % (≈ 0.13 m at Gabès) if heights are refined on the smoothed series; the code refines on raw samples (`tide.ts:49-58`) but §10 step 4 does not say so. The gauge source for validation is not named and has no owner. Separately, the micro-tidal "null" rule conflates "not applicable" with "missing" and pushes much of the coast to low confidence (v0), and the Gabès polygon makes a hard weight step.
* **Action:** In §10: "over the fetched forecast series" for both the range test and P90; drop CMEMS; add "raw" to step 4; name the Gabès/Sfax gauge source and its access terms; keep validation as a pre-launch task. In 14 §2.3: align the window with the code and note that v1 has no hindcast for a 30-day P90; check that "factor dropped where range < 0.10 m" does not count as missing data for confidence, and that 14 has no hard Gabès polygon step.

#### M10. Astronomy section reinvents moon transit and keeps v0-only details
* **Affected lines:** §4, 131-140.
* **Problem:** The spec asks for a 5-minute altitude scan with parabolic refinement; suncalc `getMoonTimes` already returns `transit`/`lowerTransit` and `astro.ts:43-44` uses them. Phase-name bands, civil dawn/dusk and phase-to-age serve only v0 solunar. "Local midnight" has no zone; `getMoonTimes` uses the device zone, so results shift off Africa/Tunis. Line 140 is an orphan subjectless "Was:" note about "the original".
* **Action:** Reduce §4 to the suncalc calls the code makes: sun elevation (14 §2.2), illuminated fraction (14 §2.7), moon upper/lower transit. State that day boundaries are computed in Africa/Tunis (explicit UTC midnights or `inUTC`). Keep phase names only if the UI shows them. Delete line 140 or rewrite it as a full sentence.

#### M11. Text templates reference an LLM, 4 languages and v0 reason codes
* **Affected lines:** §7, 171-176; 121.
* **Problem:** "Never by an LLM by default" is self-contradictory and line 176 describes the removed LLM path, "account", "fair use" and "user name". 0-100 score bands are v0. Reason codes (`SOLUNAR_MAJOR`, `PRESSURE_FALLING`) come from v0 factors. The selection rule at 121 (`wᵢ·ln fᵢ` "relative to their average") cannot be implemented: the term is always ≤ 0 and the average is undefined.
* **Action:** Line 173: "Deterministic templates in i18n catalogs, chosen by rules." Delete line 176 (B1). Use 3 languages and the 14 star bands. Define reason codes as the 14 covariates (positive and negative variants) with selection per 14 §6.3, or move §7 into 14 §6.3 and leave a stub.

#### M12. Offshore forecast points used for nearshore conditions and safety, unstated
* **Affected lines:** 71-74, 109-111, 190-193.
* **Problem:** The marine sample point moves up to 0.15° seaward; 5-8 km grids miss sheltering, shoaling and harbour effects, and the cell can face a different coast than the spot. Exposed spots can be under-warned. No document records this.
* **Action:** Add the mismatch as a known limit in 14 §9. In the UI and in §9 here, label the data "open-sea forecast". No new pipeline work (X8).

### 🟢 Nits

#### N1. Cross-references undefined or inconsistent
* **Affected lines:** 5, 33, 43, 47, 63, 77, 84, 87, 93, 111, 129, 140, 185; requirement IDs throughout.
* **Problem:** "09 §1", "07 §3.3", "13 §1.1/§1.2/§3/§5", "S-03", R-SPOT/R-CATCH/R-HOME/R-FREE/R-AI IDs are bare or undefined; only 13 and 14 are linked. "The original" product is never identified. Many of these lines go with §3, §8 and §12.
* **Action:** After the shrink, link every surviving reference on first mention, one convention throughout. Identify "the original" in one line in the status paragraph, or drop the as-is comparisons.

#### N2. Units table: helper detail and length unit mismatch
* **Affected lines:** §1, 17, 19.
* **Problem:** `angDiff` is a v0 wind-factor helper; 14 §2.5 uses vector components. "g / mm integers" conflicts with `minSizeCm` in `data/build-species.ts`.
* **Action:** Drop the `angDiff` note. Align the length unit with the species data (or change the code; pick one).

#### N3. Raw-source formatting and consistency
* **Affected lines:** 7, 21, 38, 67, 70, 74, 76, 99, 131, 136, 138, 151, 159, 171, 173, 202.
* **Problem:** Pandoc escapes (`\<`, `\[`) hurt raw readability. Mixed British/American spelling ("catalogue" vs "catalogs", "normalised"). R-* IDs on some H2 headings only.
* **Action:** In surviving text: unescape or use code spans; pick one spelling variant; add R-* IDs to each H2 that implements a requirement or mark it "(supporting)".

#### N4. Other documents still point to 10 §3 (deferred)
* **Affected lines:** none in 10; specs 09 (96-100), 12 (E1-5), 13 (line 3), 05 (R-SPOT-3), `spec/evidence/web/species-catalog-as-is.md` line 100.
* **Problem:** These point implementers to the v0 score in 10 §3.
* **Action:** Do not change them in this review (X12). Fix in each document's own review; `CLAUDE.md` precedence covers the gap until then.

## Traceability Matrix

"Moot" means the finding only touches text that this plan deletes (mostly §3, §8, §11, §12). "Rejected" means a conflict was resolved against it (see Conflicts table).

### Stage 5, `zoom_out_report.md`

| Raw finding | Consolidated item | Note |
| --- | --- | --- |
| Z5 #1 Architecture contradicts CLAUDE.md (incl. catalyst F2) | B1 | Remote tunables JSON part rejected (X2) |
| Z5 #2 Superseded v0 score (F1) | M1 | Repointing 09/12/13/05 deferred to N4 (X12) |
| Z5 #3 §3.7 learning, cadences (F3) | M3 | Per-angler offset design rejected (X5) |
| Z5 #4 Species schema (F7) | M4 | Provenance/`review_status` rejected (X11) |
| Z5 #5 Ranking inputs and scale (F8) | M5 | λ₀·R ranking rejected (X5); severity X14 |
| Z5 #6 Spot pipeline DB | M6 | |
| Z5 #7 Cells, 48 h cutoff (F6) | M7 | Per-factor decay rejected (X7); asymmetry kept |
| Z5 #8 Tide window, CMEMS (F5) | M9 | Harmonic constituents rejected (X6) |
| Z5 #9 Sessions vs catches (F4) | M3, B1 | §8 body moot; session-record check moved to design doc |
| Z5 #10 Astronomy | M10 | |
| Z5 #11 Templates, LLM | M11, B1 | |
| Z5 #12 `constants.ts`, API version | B1 | |
| Z5 #13 Units table | N2 | |
| Z5 #14 Gabès tide polygon (F9) | M9 | Moot for 10 (§3); check in 14 §2.3 kept |

### Stage 6, `comprehension_report.md`

| Raw finding | Consolidated item | Note |
| --- | --- | --- |
| Comp 1 Scope of superseded §3 | M1 | |
| Comp 2 Cross-references | N1 | Line 185 part moot (§8) |
| Comp 3 "The original" | N1 | |
| Comp 4 `structure` values | B2 | |
| Comp 5 Reason selection | M11 | Moot for v0 text; semantics move to 14 §6.3 |
| Comp 6 Sync deletes/conflicts | moot | §8 removed (Z8 B3) |
| Comp 7 Evidence feature | M5 | Term dropped as "later" |
| Comp 8 SST fallback | M2 | Rule moves to 14 |
| Comp 9 S vs S_s | moot | §3 |
| Comp 10 Dangerous hours | moot | §3.5 |
| Comp 11 `cosFull` | moot | §3 |
| Comp 12 7-day window anchor | M9 | Replaced by "fetched series" |
| Comp 13 Gulf of Gabès polygon | moot | §3; 14 check in M9 |
| Comp 14 `fSst` place for Today list | moot | §3.6 |
| Comp 15 "Next 7 days" mode | M5 | |
| Comp 16 Cell id format | M7 | |
| Comp 17 Spatial wording | M6, M7 | |
| Comp 18 Undefined tables/features | B1, M6 | Mostly moot (`cell_forecast`, `spot_suggestions`, `app_settings`, `ai_budget`, coach, prompts); `overrides.csv` kept in M6 |

### Stage 7, `critic_report.md`

| Raw finding | Consolidated item | Note |
| --- | --- | --- |
| Cr B1 Removed architecture | B1 | |
| Cr B2 No Alternatives section | rejected | X1 |
| Cr B3 No Problem/Goals/Risks | B1 (partial) | Sections rejected (X1); non-goals kept in status paragraph; risks go to 14 §9 (M12) |
| Cr B4 `structure` enum, safety | B2 | Method changed (X4); severity kept |
| Cr M1 §3 two live contracts | M1 | |
| Cr M2 Tuning plan vs Phase A | M3 | |
| Cr M3 Species schema vs 14, Derja | M4 | `SCORE_MODEL_VERSION` part rejected (X10) |
| Cr M4 Angler review | M4 | |
| Cr M5 Reason selection | M11 | Moot for v0 formula; point to 14 §6.3 |
| Cr M6 Thresholds not marked as design choices | M8 | Caveat moves to 14 §5 |
| Cr M7 `app_settings` vs fixed limits | B1 | Central `constants.ts` part rejected (X3) |
| Cr M8 Wind-direction rule as fact | moot | §3.2 text; spec 14 not checked for this rule |
| Cr M9 Geometric-mean rationale | moot | §3.3 |
| Cr M10 LLM self-contradiction | M11, B1 | |
| Cr M11 Micro-tidal null and confidence | M9 | Moot for 10; check in 14 §2.3 kept (Z8 B2) |
| Cr M12 Tide extrema bias | M9 | Harmonic fit rejected (X6); "raw" + gauge kept |
| Cr M13 v0 stars uncalibrated | moot | v0 does not ship (Z8 B2) |
| Cr M14 Offshore vs nearshore | M12 | Exposure sector rejected (X8) |
| Cr M15 Evidence constant, species effort bias | M5 | Effort normalisation rejected (X9) |
| Cr M16 48 h cut-off offline | M7 | Lead-time rule replaced (X7) |
| Cr M17 No status/date header | B1 | |
| Cr M18 Language set stale | M4, M11 | |
| Cr N1 `cosFull`, default SST range | M2 | `cosFull` moot; SST rule moves to 14 |
| Cr N2 Factor-curve discontinuities | moot | §3.2 |
| Cr N3 Night inclusion, long sentence | moot | §3.5 |
| Cr N4 Wave period type | M8 | |
| Cr N5 `shore_normal_deg` | M6 | |
| Cr N6 suncalc timezone | M10 | |
| Cr N7 Sync sub-steps | moot | §8 removed |
| Cr N8 Cross-reference style | N1 | |
| Cr N9 Requirement IDs on H2 | N3 | |
| Cr N10 Pandoc escapes | N3 | |
| Cr N11 Orphan "Was:" note | M10 | |
| Cr N12 As-is pointer drift | N4 | Deferred (X12) |
| Cr N13 Tide weight reallocation | moot | §3.3 |
| Cr N14 Stacked parentheticals SST | M2 | Text moot; rule moves to 14 |
| Cr N15 Redundant wording, duplicate caveat | moot | Lines 47, 68, 97 in §3; line 5 rewritten by B1 |
| Cr N16 Label drift vs 14 | M8 | Confidence label part moot (§3.3) |
| Cr N17 British/American spelling | N3 | |

### Stage 8, `intermediate_zoom_out_report.md`

| Raw finding | Consolidated item | Note |
| --- | --- | --- |
| Z8 A1 Removed architecture | B1 | |
| Z8 A2 Superseded score | M1 | |
| Z8 A3 §3.7 tuning plan | M3 | |
| Z8 A4 Species schema stale | M4 | |
| Z8 A5 Ranking vs code | M5 | |
| Z8 A6 Server parts of spot/cell pipeline | M6, M7 | |
| Z8 A7 Astronomy | M10 | |
| Z8 A8 Leftover v0 details | B1, N2 | |
| Z8 B1 Do not add feature-spec sections | Conflicts X1 | Adopted |
| Z8 B2 Findings polish deleted text | Matrix "moot" marks; M9 | 14 §2.3 check kept |
| Z8 B3 Do not clarify sync | Conflicts; Comp 6, Cr N7 moot | Adopted |
| Z8 B4 Harmonic tide reopens decision | M9, X6 | Adopted |
| Z8 B5 Exposure sector is new scope | M12, X8 | Adopted |
| Z8 B6 OBIS effort correction speculative | M5, X9 | Adopted |
| Z8 B7 Remote tunables for safety | X2 | Adopted |
| Z8 B8 M7 vs Z5 #12 constants | X3 | Adopted |
| Z8 B9 Species versioning via manifest | M4, X10 | Adopted |
| Z8 B10 Staleness decay duplicates ensemble | M7, X7 | Adopted |
| Z8 B11 Phase A design owned by design doc | M3, M5, X5 | Adopted |
| Z8 B12 Provenance/`review_status` scope | M4, X11 | Adopted |
| Z8 B13 Do not repoint other specs | N4, X12 | Adopted |
| Z8 C1 Spec 10 ignores v1 design doc | B1 | Design doc named as owner in status paragraph |
| Z8 C2 Deleting §3 breaks live reference | M2 | |
| Z8 C3 Document code's `structure` mapping | B2, X4 | |
| Z8 C4 Safety section misses code | M8 | |
| Z8 C5 Constant species term | M5 | |
| Z8 C6 Species count target | M4 | |
| Z8 C7 Tide window vs code | M9 | |

## Residual Risks After These Actions

- Spec 14 and the design doc take on new content (M2, M8, M9, M12). They should be reviewed after those edits, or the defects move rather than disappear.
- Specs 09, 12, 13, 05 and the as-is catalogue still cite 10 §3 until their own reviews (N4).
- No stage ran implementation readiness. After the shrink, a quick check that every code citation of "spec 10 §N" still lands on live text would close the loop.
