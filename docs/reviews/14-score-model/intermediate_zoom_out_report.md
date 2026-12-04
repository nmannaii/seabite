# Goldfish Review Report: Intermediate Zoom Out (Stage 8)

**Target:** `spec/14-score-model.md` (full file)

**Context given to the reviewer:** `CLAUDE.md`, `spec/10-domain-logic.md`, `spec/13-score-research.md`, and the earlier reports `zoom_out_report.md`, `comprehension_report.md` and `critic_report.md`. The document's 7 external web links were left out of the context.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `zoom_out` (intermediate) | completed |

The reviewer read the target, the standard, all context files and all three earlier reports in full. The critic report was read in two parts, all 439 lines. The reviewer searched no code. Statements about built code (`learn.ts`, `starPlace()`, `ensemble.ts`) rely on the Stage 5 report's description of that code.

## Overall Verdict

Not ready. The target has not changed since Stage 5. Its root problem still stands: it specifies a server-era pipeline with pooled data, moderators and monthly retraining, while `CLAUDE.md` requires a solo-developer, no-backend, on-device app. Stages 5-7 together produced about 63 findings, and most of them add sections, tables and machinery. The document needs a short subtractive rewrite of the v1 contract. Applying every finding one by one would make it longer than the problem warrants.

**Severity breakdown:** 1 Blocker, 8 Major, 2 Nit.

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. The root conflict with CLAUDE.md is unresolved - Severity: Blocker
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** Whole document, mainly lines 3-7, §2.3 (l.74), §3 (l.142-145), §4 (l.147-152), §5.1 (l.158-169), §7, §8 (l.243-252).
* **Discrepancy Description**: All three earlier stages found the same cause. Spec 14 predates the `CLAUDE.md` decisions of 2026-12-01: no server, Phase A per-phone learning, Phase B weekly CI refit, and fixed safety limits at launch. No edits have been made since. `CLAUDE.md` makes code cite "14 §x" for every formula, so this file is the implementation contract. Today it describes things the app must not build: Stan/brms on device, pyTMD, CMEMS credentials, moderator-measured `z_stand`, and monthly retraining. The design doc's §5.4 holds the real v1 choices, so there are two sources of truth.
* **Rationale & Recommendation**: Do one architecture and rollout rewrite before any detailed fix:
  - (a) Write a v1 section that is the contract.
  - (b) Add a short "Later (Phase B)" section.
  - (c) Fold design §5.4 into spec 14, and make the design doc point to it.

  Apply the detailed Comprehension and Critic fixes only after that rewrite.

### 2. Earlier stages proposed complexity that v1 does not need - Severity: Major
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** §6.1 (l.193-205), §2.3 (l.74-82), §4.
* **Discrepancy Description**: Three Stage 5 catalyst proposals add machinery that the project's own decisions already make unnecessary:
  - **"Ship inputs, not results."** This means shipping 300-500 hindcast covariate vectors per cell and month, so the phone can recompute star cut-points after each refit. That is needed only if personal β changes stars, and the design already says stars never use personal coefficients. Freezing β for stars (critic F3 option a) and rebuilding the tables in CI when Phase B publishes a new β (option c) removes on-device recomputation, a larger download and artifact versioning.
  - **Per-cell tidal constituents with the harmonic sum evaluated on the phone.** Stage 5 reports the design already uses Open-Meteo sea level. That is enough for a tide term that matters only in Gabès. FES2022 is not needed in v1 in any form.
  - **A split between the population posterior and a personal Laplace layer, with covariance and φ shipped.** This is premature before Phase B has any pooled data.
* **Rationale & Recommendation**: Write this into the spec: "stars use the shipped prior/population β only; percentile tables are rebuilt in CI only when β changes; sea level from Open-Meteo." Reject the three proposals explicitly, so that later passes do not bring them back.

### 3. Applying the Critic stage's structural asks as written would bloat the document - Severity: Major
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** Critic findings F1, F5, F6, F13, F25 and F28-F32, as they would apply to the whole target.
* **Discrepancy Description**: The critic judged a maths and model reference against a feature-spec standard. It asks for an "Alternatives considered" section with 7 options, plus Problem, Goals/Non-goals and Risks sections. The Risks section alone would cover licences, rate limits, privacy, versioning, CPU/battery budgets, per-variable quantile mapping, a Gabès polygon, link anchors and about 20 wording edits. Applied in full, these asks would roughly double the file. For a solo developer, the document would then stop being a readable contract, which goes against the spirit of `CLAUDE.md` hard requirement 1.
* **Rationale & Recommendation**: Triage the critic list:
  - **Keep:** F2, F3, F4, F11, F14, F15, F16, F17 and F18 (architecture, stars, safety, centring, wind sign), plus F9 and F10 (priors table, Te source).
  - **Shrink:** Turn F1 into a 3-row table of the real forks: MAP/prior vs hierarchical Bayes, percentile vs absolute stars, and deterministic vs ensemble danger. Turn F5 into a 3-line non-goals list.
  - **Drop or defer:** F6 budgets (moot once β draws are gone), quantile mapping, and the F25-F31 polish. Most of the style overclaims disappear once the deferred sections are cut.

### 4. Phase B is treated as near, but the evidence says it may never arrive - Severity: Major
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** §3 (l.144), §4 (l.147-152), §6.1 (l.205), §8, §9.
* **Discrepancy Description**: The spec carries two things for a fitted posterior: 200 β draws and a 4-check validation gate. Spec 13 §5 and spec 10 §3.7 set the pooled-fit threshold at about 2,000 sessions per region, but spec 14 dropped that number. A free app with no accounts, collecting opt-in data through a Google Form, may stay below that threshold for a long time. In practice, the hand-set priors are the model. None of the earlier stages questioned whether the Phase B machinery belongs in this file at all.
* **Rationale & Recommendation**: Specify v1 as "prior coefficients, deterministic, labelled estimate". Reduce Phase B to one paragraph covering three things: the entry trigger (N sessions per region, restoring the 2,000 figure), the weekly CI refit, and "§8 checks apply then". Remove the parameter draws from §3 and §6.2.

### 5. The Phase A personal fit is still unspecified, and its value is unclear - Severity: Major
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** §4 (l.150-152). Also affects the "why" chips and ranking.
* **Discrepancy Description**: Stage 5 reports that a personal Poisson MAP fit is already built (`learn.ts`, at least 10 sessions) and that it changes ranking and the "why" chips. Spec 14 has no section for it. About 10 sessions from one angler cannot move a β in a meaningful way, and a per-angler offset cancels out of any ranking. So the feature costs code and tests, and it risks "why" chips that shift on noise while the label claims "learned".
* **Rationale & Recommendation**: Add a short Phase A subsection. It should cover the model, the minimum session count, which β may move, how strongly they are held to the prior, and what users see. Keep it to one paragraph and one function. Otherwise, state that below about 30-50 sessions the feature only displays "your log: N sessions" and changes nothing.

### 6. Safety should be deterministic limits that always override, before any ensemble logic - Severity: Major
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** §5 (l.154-185), §8.4 (l.250).
* **Discrepancy Description**: The earlier stages agree (zoom-out #7, critic F4) that the fixed `CLAUDE.md` limits must be the v1 rule. They also add a fail-closed ladder, separate wind and wave denominators, and rounding rules. The simplest correct v1 has two parts: the spec 10 §3.4 rule applied to the deterministic forecast, and the stale or unavailable handling from spec 10 §9. The ensemble may only add an earlier "Caution", and it can never remove a danger flag. Run-up (§5.1) is about 15 lines of deferred physics.
* **Rationale & Recommendation**: Open §5 with the `CLAUDE.md` limits copied verbatim, including the structure scope, and with the stale-forecast handling: no current forecast means no stars. Reduce the ensemble to one sentence: "N of 51 weather forecasts". In v1, waves carry no ensemble spread. Collapse §5.1 into a "Later" paragraph. Drop §8.4 from v1.

### 7. Stars are relative, but the spec still claims they mean the same everywhere - Severity: Major
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** Goal (l.5), §1 (l.25-31), §6.1 (l.193-203).
* **Discrepancy Description**: Both earlier stages caught this. The simplest fix is wording only. Critic F14 also proposes gating or capping stars by season, which would add a rule. The bias from picking the best window of the day (critic F15) is real.
* **Rationale & Recommendation**: State once that stars mean "good for this place and month". Show season through the in-season species list, not through the stars. Fix the daily best-window bias in the CI table build: rank 3-hour window means against hindcast 3-hour window means. Do not add a correction on the device.

### 8. Zero-effect terms and dead formulas are still in the v1 model - Severity: Major (scope trim)
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** §2.3 `x_flood` (l.79), tide outside Gabès (l.82), §2.5 `β_off` (l.103), §2.6 `P` (l.108-114), §2.7 (l.117-121), §2.8 (l.123-125).
* **Discrepancy Description**: When priors serve as the coefficients, every zero-mean term contributes exactly 0. These terms still cost computation, tests and "why"-chip templates. Stage 5 flagged this, and the later stages did not reinforce it. Instead, the Comprehension and Critic stages asked for more detail on these same terms: an `x_flood` prior, the moon symbol φ and the moon-transit method.
* **Rationale & Recommendation**: Remove these terms from the v1 model. Keep moon times as UI information only (spec 13 §1.7), and delete the `P` formula. The requests for more detail on these terms then become moot.

### 9. The prior table is the real v1 model, and it is still missing - Severity: Major
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** §2 overall (l.47, 70, 82, 90, 103, 115, 121, 125).
* **Discrepancy Description**: All three earlier stages found this gap (zoom-out #8, comprehension #2/#6, critic F9). The species groups are not defined either. Without the table, the code will invent numbers and still cite the spec for them.
* **Rationale & Recommendation**: Add one table with these columns: covariate, species group (with the groups listed), mean, and source or "design choice". Leave out the SD column for v1, because nothing uses it until Phase B. This is the single highest-value addition.

### 10. Restructuring will break code citations - Severity: Nit
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** Whole document; `CLAUDE.md` hard requirement 1.
* **Discrepancy Description**: Code comments cite sections such as "14 §2.6". The rewrite in finding 1 will renumber sections, and no earlier stage mentioned this.
* **Rationale & Recommendation**: Keep the §2.x covariate numbering stable where possible. Update the `// 14 §` comments in the same change as the rewrite.

### 11. Data sources should name what the CI pipeline actually uses - Severity: Nit
* **Reviewer Lens:** `zoom_out`
* **Affected Scope:** §6.1 (l.193), §7 (l.228-241).
* **Discrepancy Description**: The spec lists the ERA5 hindcast through Copernicus C3S, which requires a CDS account in CI. Open-Meteo's historical APIs (ERA5-based) may serve the same purpose from the provider the app already uses. This is not verified, because external pages were out of scope.
* **Rationale & Recommendation**: In §7, add a "v1 or later" column and name the real build-time source. Prefer a single provider if it covers the needed variables.

## Priority for the Fix Pass

1. **Finding 1 first.** Do one rewrite that applies findings 2, 4 and 6 and folds in design §5.4.
2. **Then findings 9, 7, 8 and 5.**
3. **Then triage the Critic and Comprehension items** as set out in finding 3.
