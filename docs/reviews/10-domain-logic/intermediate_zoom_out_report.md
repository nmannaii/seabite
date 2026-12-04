# Goldfish Review Report: Stage 8, Intermediate Zoom Out

**Target:** `spec/10-domain-logic.md` (full file)

**Verdict: FAIL.** The target has not changed since Stage 5. Line numbers 47, 99, 129 and 176 still match the Stage 5 report, so every Stage 5 zoom-out issue is still open.

This stage found two new problems:

- The Stage 6 (Comprehension) and Stage 7 (Critic) reports add work that would make the document bigger. Much of that work polishes text that Stage 5 said to delete.
- No earlier stage used `docs/superpowers/specs/2026-12-01-seabite-v1-design.md`, which already settles most of the open questions. Some of their recommendations contradict it.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `zoom-out` | completed |

**Severity breakdown:** 1 Blocker, 17 Major, 10 Nit.

**What the reviewer read:**

- The full target, `CLAUDE.md`, and all three earlier reports.
- Headings and the relevant lines of spec 14.
- The v1 design doc, §5.3 to §5.8.
- Code: `app/src/app/score/{safety,rank,tide,astro}.ts` and `data/spots/build_spots.py`.

The reviewer saw spec 13 and `spec/evidence/web/species-catalog-as-is.md` only through the earlier reports. No finding depends on their content.

## Prioritized Findings (Blockers -> Major -> Nits)

The findings fall into three groups:

- **A:** zoom-out issues still open in the target.
- **B:** recommendations in earlier reports that would add complexity or scope.
- **C:** issues that every earlier stage missed.

### A1. The document still specifies removed architecture - Severity: Blocker
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 3; §2 line 23; §3.4 line 115; §5 lines 146, 157; §6 lines 162, 169; §7 line 176; §8, §9, §11, §12
* **Discrepancy Description**: The document still describes a server, an API, a database, admins, moderators, sync, fair-use counters and an AI coach. `CLAUDE.md` removed all of these. A new reader would build them.
* **Rationale & Recommendation**:
  * Add a dated status line under the H1.
  * Replace §8, §11 and §12 with one-line "Removed 2026-12-01" stubs.
  * Delete line 176.
  * Keep the section numbers, because code cites §5, §6, §9 and §10 (`rank.ts:1`, `tide.ts:1-49`, `build_spots.py:19-222`, `factors.ts:30`, `build_cells.py:1`, `.github/workflows/spots.yml:1`).

### A2. A second, superseded score model sits beside spec 14 - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §3, lines 45-129
* **Discrepancy Description**: About 40 % of the document defines a v0 model that the code does not use. `model.ts`, `stars.ts` and `explain.ts` follow spec 14. Line 47 keeps v0 "until the 14 pipeline is running", but that pipeline already exists.
* **Rationale & Recommendation**: Replace §3 with a pointer to spec 14 and to design doc §5.4. Do C2 first.

### A3. The §3.7 tuning plan cannot run in Phase A - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 129
* **Discrepancy Description**: The plan does not fit Phase A. Design doc §5.4 line 117 already decides how Phase A learning works.
* **Rationale & Recommendation**: Delete the plan. Point to design doc §5.4 line 117 and to 14 §4.

### A4. The species schema is stale - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §2, lines 23-43
* **Discrepancy Description**: Several fields conflict with `CLAUDE.md` or spec 14, or are not needed:
  * `names.tn` keeps Derja, which `CLAUDE.md` excludes.
  * `sst_range` is a single range, but 14 §2.1 needs a four-value envelope.
  * Some fields only feed v0.
  * The `baits` and `techniques` catalogues are speculative.
  * The angler-review rule contradicts "no field reviewers".
* **Rationale & Recommendation**: Replace the table with a pointer to design doc §5.3 line 105 and to `data/build-species.ts`. That design doc line already lists the v1 fields.

### A5. Spot ranking and static score disagree with the built code - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §5, lines 147-157
* **Discrepancy Description**: The spec does not describe the ranking and static score the code computes.
* **Rationale & Recommendation**: State `dyn` as the best percentile / 100, as in `rank.ts:2`. State the static score as built in `build_spots.py:167-172`. For the dead species term, see C5.

### A6. Server-side parts of the spot and cell pipeline remain - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §6 lines 162, 169; §9 lines 192-194
* **Discrepancy Description**: These are all server ideas:
  * `spot_suggestions`
  * the moderator diff report
  * the migration CSV
  * the server ingestion schedule
  * the 48 h "not served" rule

  The weekly workflow and the monthly cadence in the design doc also disagree.
* **Rationale & Recommendation**: Replace them with "`spots.json` published by the data workflow; changes reviewed as PR diffs". Remove the cadence statement and let the workflow file define it.

### A7. The astronomy section reinvents moon transit - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §4, line 136
* **Discrepancy Description**: `astro.ts:43-44` already takes moon transit from suncalc (`getMoonTimes().transit` and `lowerTransit`).
* **Rationale & Recommendation**: Reduce §4 to the three suncalc calls the code makes.

### B1. Critic B2/B3 add feature-spec sections to a document that should shrink - Severity: Major
* **Reviewer Lens:** `zoom-out` (audit of the Critic report)
* **Affected Scope:** Critic report B2, B3
* **Discrepancy Description**: The Critic proposes four new H2 sections: Alternatives considered, Problem, Goals/Non-goals and Risks. Most of their rows would cover decisions already removed, such as the v0 geometric mean, Dexie/tus and LLM templates.
* **Rationale & Recommendation**: Do not add these sections. Write one status/scope paragraph instead. Spec 14 §9 owns risks. Specs 13 and 14 and the design doc own the design rationale.

### B2. Critic and Comprehension findings polish v0 text that will be deleted - Severity: Major
* **Reviewer Lens:** `zoom-out` (audit of the Critic and Comprehension reports)
* **Affected Scope:** Critic M5, M8, M9, M11, M13, N1, N2, N3, N4, N13, N14, N16; Comprehension 5, 8, 9, 10, 11, 12, 13, 14
* **Discrepancy Description**: These findings fix text in §3, which A2 replaces with a pointer. M13 asks for a year of hindcast simulation on a model that will not ship.
* **Rationale & Recommendation**: Drop these findings once A2 is applied. Keep only the parts that also apply to spec 14. Check whether the "factor dropped where range < 0.10 m" rule in 14 §2.3 has the same confidence problem as M11.

### B4. Harmonic tide constituents reopen a settled decision - Severity: Major
* **Reviewer Lens:** `zoom-out` (audit of Stage 5 #8 and Critic M12)
* **Affected Scope:** Stage 5 #8, Critic M12
* **Discrepancy Description**: Design doc line 113 rejects FES2022 for v1 because of "licence and pipeline cost". The real concern in M12 is heights biased by smoothing. The code already avoids that: `tide.ts:49-58` refines on the raw samples.
* **Rationale & Recommendation**: Keep tide as the design doc decides. In §10 step 4, add the word "raw". Keep the gauge validation task.

### B5. A per-spot exposure sector and coastal sample point add new scope - Severity: Major
* **Reviewer Lens:** `zoom-out` (audit of Critic M14)
* **Affected Scope:** Critic M14
* **Discrepancy Description**: This would add new pipeline and model work that `CLAUDE.md` does not ask for.
* **Rationale & Recommendation**: Record the nearshore/offshore mismatch as a known limit in 14 §9. In the UI, label the data "open-sea forecast".

### B6. Correcting OBIS counts for sampling effort is speculative - Severity: Major
* **Reviewer Lens:** `zoom-out` (audit of Critic M15)
* **Affected Scope:** Critic M15
* **Discrepancy Description**: The code does not compute the species term. It is the constant 0.5 in `build_spots.py:169`.
* **Rationale & Recommendation**: Drop the term until the data exists (see C5).

### B7. Remote tunables JSON for safety limits - Severity: Major
* **Reviewer Lens:** `zoom-out` (audit of Stage 5 #1)
* **Affected Scope:** Stage 5 #1
* **Discrepancy Description**: `CLAUDE.md` says "Fixed limits at launch", and the code keeps the limits as constants in `safety.ts:6-11`. A remote file would add a fetch path, a fallback, and the risk that safety logic runs on a missing or stale file.
* **Rationale & Recommendation**: Keep the safety limits as code constants next to where they are used. Change them only in an app release.

### B11. Changing the Phase A learning design from inside the spec 10 review - Severity: Major
* **Reviewer Lens:** `zoom-out` (audit of Stage 5 #3, #5)
* **Affected Scope:** Stage 5 #3, #5
* **Discrepancy Description**: Stage 5 proposes a per-angler offset with 1-2 slopes, and ranking on λ₀·R × the static prior. Design doc line 117 already decides Phase A:
  * a MAP fit of about 15 coefficients after 10 or more sessions;
  * personal coefficients used only for ranking and "why";
  * shared priors for the stars.
* **Rationale & Recommendation**: In spec 10, only point to the design doc. Raise any challenge to Phase A against the design doc.

### C1. Spec 10 ignores the v1 design doc - Severity: Major
* **Reviewer Lens:** `zoom-out` (missed by all earlier stages)
* **Affected Scope:** whole document
* **Discrepancy Description**: Design doc §5.3-§5.8 already defines the static jobs, species fields, cells, tide source, safety, Phase A learning and the static score. If spec 10 does not defer to it, the two will drift apart.
* **Rationale & Recommendation**: In the status line, name `CLAUDE.md`, spec 14 and the design doc as the owners. Keep only the algorithm detail that code cites: §5, §6, §9, §10 and the cell grid.

### C2. Deleting §3 breaks a live reference - Severity: Major
* **Reviewer Lens:** `zoom-out` (missed by all earlier stages)
* **Affected Scope:** §3.2 item 7, line 77
* **Discrepancy Description**: Design doc line 147 defines "any species" stars "as spec 10 §3.2 already does". If §3 is deleted, that reference breaks.
* **Rationale & Recommendation**: Before deleting §3, move the season-weighted "any species" rule into spec 14 (§2.1 or §6.1). Then update design doc line 147.

### C3. Document the code's `structure` mapping instead of designing a new one - Severity: Major
* **Reviewer Lens:** `zoom-out` (missed by all earlier stages; corrects Critic B4)
* **Affected Scope:** lines 73, 111, 153, 161
* **Discrepancy Description**: The code already defines the mapping:
  * Four app structures: `pier`, `rocks`, `beach`, `harbour`.
  * OSM tags map to them in `build_spots.py:24-31`. Groynes and harbour entrances map to `pier`.
  * The rocks/jetty wave limit applies to `rocks` and `pier` (`safety.ts:25`).

  Also, `build_spots.py:23` says "five structures" but lists four, with "other" as a fallback.
* **Rationale & Recommendation**: In §6, replace the three vocabularies with this table. Do not design a new enum.

### C4. The safety section misses what the code does - Severity: Major
* **Reviewer Lens:** `zoom-out` (missed by all earlier stages)
* **Affected Scope:** §3.4; 14 §5.1, §5.3
* **Discrepancy Description**: Spec 10 §3.4 describes a single deterministic gate, but the code is different:
  * It evaluates safety for each ensemble member.
  * It maps the result to none/caution/danger at 10 % and 30 % (`safety.ts:30-42`).
  * Wave period falls back to the swell peak period (design doc line 116).

  Also, 14 §5.1 says `z_stand` is "measured once by moderators", which is removed scope.
* **Rationale & Recommendation**: Make 14 §5 the single source for safety: the fixed `CLAUDE.md` limits, the §5.3 levels, and run-up marked "later". Fix the moderator wording in 14. Reduce 10 §3.4 to a pointer.

### A8. Leftover v0 details - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 3 (`constants.ts`, "returned by the API"); line 17 (g/mm vs `minSizeCm`); line 19 (`angDiff`)
* **Discrepancy Description**: These details belong to v0.
* **Rationale & Recommendation**: Delete them or align them with the code.

### B3. Do not clarify sync delete/conflict rules - Severity: Nit
* **Reviewer Lens:** `zoom-out` (audit of Comprehension 6, Critic N7)
* **Affected Scope:** §8
* **Discrepancy Description**: Sync is removed scope.
* **Rationale & Recommendation**: Drop these findings.

### B8. Critic M7 contradicts Stage 5 #12 - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Critic M7
* **Discrepancy Description**: M7 puts constants in a central `constants.ts`. Stage 5 #12 says to drop that central file, and the code follows Stage 5.
* **Rationale & Recommendation**: Keep each constant next to where it is used, with a spec citation.

### B9. Do not version species JSON with `SCORE_MODEL_VERSION` - Severity: Nit
* **Reviewer Lens:** `zoom-out` (audit of Critic M3)
* **Affected Scope:** Critic M3
* **Discrepancy Description**: This ties the data version to the model version. Design doc line 108 already has a `manifest.json` that holds versions and hashes.
* **Rationale & Recommendation**: Use the manifest.

### B10. Per-factor staleness decay duplicates the ensemble spread - Severity: Nit
* **Reviewer Lens:** `zoom-out` (audit of Stage 5 #7)
* **Affected Scope:** Stage 5 #7
* **Discrepancy Description**: The ECMWF ensemble already widens its spread with lead time (design doc line 114).
* **Rationale & Recommendation**: Keep two rules: always show the data age, and never show "all clear" without a fresh forecast. Drop the 48 h hard cut-off.

### B12. Per-field provenance and `review_status` add data and UI scope - Severity: Nit
* **Reviewer Lens:** `zoom-out` (audit of Stage 5 #4)
* **Affected Scope:** Stage 5 #4
* **Discrepancy Description**: These add a new data field and new UI.
* **Rationale & Recommendation**: A cited `sources` field per species and the existing GitHub-issue correction path are enough.

### B13. Do not repoint specs 09, 12, 13 and 05 from this review - Severity: Nit
* **Reviewer Lens:** `zoom-out` (audit of Stage 5 #2)
* **Affected Scope:** Stage 5 #2
* **Discrepancy Description**: Those specs are wrong in many other ways too, for example 09:138 and 12:59-63. Patching them here would spread this review across documents.
* **Rationale & Recommendation**: Fix spec 10 only. `CLAUDE.md` takes precedence over the other specs until their own reviews.

### C5. The static score has a constant species term - Severity: Nit
* **Reviewer Lens:** `zoom-out` (missed by all earlier stages)
* **Affected Scope:** §5 line 151; `build_spots.py:167-172`
* **Discrepancy Description**: Species richness is always 0.5, so every spot gets the same 0.125. The weights shown in the spec therefore mislead readers.
* **Rationale & Recommendation**: Make the v1 static score structure plus drop-off only, until OBIS counts are built. Add a "later" note to the species wording in design doc line 148.

### C6. The species count target conflicts with the design doc - Severity: Nit
* **Reviewer Lens:** `zoom-out` (missed by all earlier stages)
* **Affected Scope:** line 43
* **Discrepancy Description**: Spec 10 says "30–40 species for v1". Design doc line 149 says "12 most common shore species".
* **Rationale & Recommendation**: Use 12, which is the owner's decision, or drop the target from spec 10.

### C7. The tide window is wrong against the code - Severity: Nit
* **Reviewer Lens:** `zoom-out` (missed by all earlier stages)
* **Affected Scope:** §3.2 item 3; §10 step 5
* **Discrepancy Description**: The spec says "7 days" and 14 §2.3 says 30 days. The code (`tide.ts:12-15`) computes the negligible-range test and the P90 over the whole fetched series.
* **Rationale & Recommendation**: State one rule: "over the fetched forecast series". Note that v1 has no hindcast data for the 30-day P90 in 14 §2.3.

## Summary

- **Still open:** all Stage 5 zoom-out issues (A1-A8). None has been applied to the target.
- **Biggest gain:** apply A1, A2 and C1 together. Spec 10 then becomes a short reference covering §1, §5, §6, §9 and §10.
- **Before deleting §3:** do C2 and C4.
- **Earlier recommendations to drop:** B1, B2, B4, B5, B6, B7 and B11. Each would add scope.
