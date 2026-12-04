# Goldfish Review Report — Stage 5, Initial Zoom Out Review

**Target:** `docs/superpowers/specs/2026-12-01-seabite-v1-design.md` (full file)
**GoldfishContext:** `CLAUDE.md` (project decisions of 2026-12-01)
**Mode:** REVIEW, uninterrupted

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `egm-zoom-out` | completed (verdict: approve with changes) |
| `egm-inventive-catalyst` | completed (false compromises detected) |

## Failed Reviewers

None.

## Severity Breakdown

| Severity | Count |
| --- | --- |
| Blocker | 0 |
| Major | 7 |
| Nit | 6 |

One finding was raised by both reviewers and is merged (alert runner data store, M4).

Note on counts: the catalyst's summary line said "3 Major and 1 Nit", but its body lists F1–F4 as Major and F5 as Nit. This report uses the body.

## Context Check (zoom-out)

The intent, goals, non-goals and constraints are clear and match `CLAUDE.md`: stack, no server, Phase A learning split, safety limits and backup model. Much of the design is already built in `app/src` and `data/`. Several sections no longer match the code (see N2, N3). The reviewer found no reinvention: static data comes from jobs in `data/` and `.github/workflows/`, and the percentile job reuses `app/src/app/score`.

## Prioritized Findings (Blockers -> Major -> Nits)

### M1. Stars are computed for one reference place, so they ignore shore direction and structure - Severity: Major
* **Reviewer Lens:** `egm-inventive-catalyst` (F1)
* **Affected Scope:** §5.4 "Stars, confidence, 'why' sentences" (line 115); related §5.3 percentiles job (line 106), §5.4 Phase A (line 117).
* **Discrepancy Description**: The design treats "like-for-like with the deciles" and "reflects the real spot" as a forced choice and picks a reference beach with no shore direction. Wind and waves relative to the shore drive shore fishing strongly. A north-facing rock spot in an onshore northerly gets the same star as a sheltered beach in the same cell. The headline star can then disagree with the "why" sentences and the ranking on the same screen. Line 117 defers "stars for a real place" because of about 3 MB per place, assuming one monolithic `percentiles.json`.
* **Rationale & Recommendation**: Have the yearly Node job compute deciles per cell × month × group × shore-normal octant (8) × structure class (beach, rock/jetty). Split output into one file per cell (about 64–130 KB each), listed in `manifest.json`. The app downloads only cells near the user and saved spots. Stars stay shared ("a star means the same for everyone at that spot") and most downloads shrink below 2 MB. Costs: job run time and output grow about 8–16× (still yearly); more manifest entries; shore normals snapped to 45°; an offline "cell not downloaded yet" state; more pipeline checks.

### M2. Confidence leaves out model (coefficient) uncertainty - Severity: Major
* **Reviewer Lens:** `egm-inventive-catalyst` (F2)
* **Affected Scope:** §5.4 "Uncertainty" (line 114); §7 (line 160).
* **Discrepancy Description**: The trade-off is framed as speed and simplicity against a full parameter Monte Carlo. v1 uses priors directly as coefficients, so coefficient uncertainty is probably larger than weather ensemble spread. Ensemble-only confidence will look too certain, against the honest-numbers anti-goal (line 31).
* **Rationale & Recommendation**: The model is log-linear with Gaussian priors (per line 117; spec 14 not checked by the reviewer). Use the delta method: parameter variance of log R ≈ xᵀΣx, a sum over about 15 terms with a diagonal prior. Add it to the ensemble spread. It costs microseconds and a few lines with a spec citation. Phase A's MAP Hessian gives Σ for personal ranking too. Costs: first-order approximation; spec 14 §6 needs a note on combining variances; confidence will show "low" more often at launch.

### M3. Open-Meteo per-IP limit treated as per user; no quota or HTTP 429 handling - Severity: Major
* **Reviewer Lens:** `egm-inventive-catalyst` (F4)
* **Affected Scope:** §3 constraints (line 40); §5 architecture (line 68); §5.8 spot ranking (line 148); §5.4 "Uncertainty" (line 114, 51-member ensemble).
* **Discrepancy Description**: "< 10,000 calls/day per client IP" is assumed to mean per user. Tunisian mobile networks commonly use carrier-grade NAT, so many subscribers share one public IPv4 address. Each refresh costs up to 8 calls plus 10–20 cell locations for spot ranking. The doc defines no behaviour for a refused call or exhausted quota, so map, stars and alerts would fail together.
* **Rationale & Recommendation**: Stay within the "phone fetches directly" decision:
  - Cache forecasts stale-while-revalidate; refetch only when a newer model run can exist.
  - On 429, back off exponentially and show the cached forecast with its age ("Forecast from 07:00"), not an error.
  - Fetch ensemble and spot-ranking cells only when that screen opens.
  - Mention the CGNAT risk when asking Open-Meteo to confirm non-commercial use (R-SPOT-9).

  A shared prefetch by GitHub Actions would remove the risk but contradicts `CLAUDE.md` ("Live data: fetched by the phone directly"); owner may reopen. Costs: older data when quota is hit; a small model-run timing module; a short wait opening Spots or Forecast.

### M4. Alert runner copies data into a second store; scope, trigger and build target undefined - Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (4), `egm-inventive-catalyst` (F3) — merged
* **Affected Scope:** §5.7 Alerts (line 143); §5.2 code layout (line 97); §8.
* **Discrepancy Description**: The runner cannot open the app's database, so the app copies rules, spots and percentiles into the runner's key-value store. The doc does not say:
  - which data goes across (a 2 MB `percentiles.json` in an Android-preferences-backed store is risky; saved spots usually sit in a few cells);
  - when the copy happens (only "when the app runs" means changed rules or a new yearly file stay stale);
  - that `score/` needs a fourth bundle for the runner's JS context (§5.2 lists only browser, Android WebView and Node).
* **Rationale & Recommendation**: Copy only the cells, months and rules for saved spots with alerts (a few KB; pairs with M1's per-cell split). Use one plain `syncAlertStore()` in `data/alerts.ts`, called on every write to alert rules or saved spots and on every manifest update. Store a `data_version`; when older than the manifest, the runner raises one "Open Seabite to refresh alerts" notification instead of using stale data. State that the runner reuses the `score/` bundle with no score logic of its own, and name that bundle as a build target in §5.2 and §8. Costs: one more build output; one test per write path so no sync call is missed; notification wording in 3 languages.

### M5. Web Worker for the ensemble score is a premature optimization - Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (1)
* **Affected Scope:** §5.4, line 114 ("Runs in a Web Worker").
* **Discrepancy Description**: Work per refresh is small: 51 members × a few hourly covariates × a closed-form rate, plus a threshold check per member. Nothing shows main-thread jank. A worker adds an entry point, message passing and bundling setup, against the "few layers" rule. No `new Worker` exists in `app/src`, so the build already works without one.
* **Rationale & Recommendation**: Remove "Runs in a Web Worker". Add "move to a worker only if profiling shows jank".

### M6. Percentile hindcast pipeline is heavier than a priors-only v1 needs - Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (2)
* **Affected Scope:** §5.3 "percentiles" row (line 106); §7 (line 165).
* **Discrepancy Description**: v1 uses prior coefficients only (line 112). The design still adds a 10-year hindcast from two providers, a Copernicus account with GitHub secrets, and CMEMS-to-Open-Meteo bias correction on the 2023–2025 overlap. Each is a moving part in a yearly job for a solo developer. Three years of hourly data gives about 2,200 samples per cell and month, which is enough for deciles. The doc does not say why 10 years changes the stars enough to justify this. The row also includes implementation detail (ERA5 variable lists, "checked 2026-12-02").
* **Rationale & Recommendation**: Owner's call (line 165). If CMEMS stays, state its benefit in one sentence (e.g. "3 years gives unstable deciles for X"). Otherwise make the Open-Meteo 2023–2025 path the default and CMEMS a later upgrade. Move source and variable details to the plan or the job's README.

### M7. Phase A on-device Bayesian fit: heavy machinery, small payoff at the threshold - Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (3)
* **Affected Scope:** §5.4, line 117; §7, line 161.
* **Discrepancy Description**: A negative-binomial MAP fit with Newton iterations and about 15 coefficients starts at 10 sessions. With 10 sessions and 15 coefficients the priors dominate, so personal output barely differs from shared output. The app still ships its most complex math, and a hand-written Newton solver with a Hessian is the part most at risk of breaking the "a human can read every file" rule. Phase A itself is an owner decision; its size is in question.
* **Rationale & Recommendation**: Fit only the few coefficients 10–30 sessions can move (e.g. time of day, wind direction, structure) and hold the rest at the prior, or raise the threshold. State the coefficient count as a cap, not "about 15". Check `app/src/app/score/learn.ts` against that cap.

### N1. Backups unencrypted because "the data is the user's own" - Severity: Nit
* **Reviewer Lens:** `egm-inventive-catalyst` (F5)
* **Affected Scope:** §5.6 (line 139); §7 (line 163).
* **Discrepancy Description**: Catch logs hold exact GPS positions of productive spots, which anglers treat as secret. The PWA export is a plain zip that can be shared or synced anywhere.
* **Rationale & Recommendation**: Add one function (about 30 lines) that encrypts the archive with an optional passphrase via the browser crypto API (PBKDF2 + AES-GCM) before upload or export. Off by default. Costs: lost passphrase means unrecoverable data; restore needs a passphrase prompt; more restore tests.

### N2. §5.2 code layout no longer matches the code - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (6)
* **Affected Scope:** §5.2, lines 91-92.
* **Discrepancy Description**: The doc lists `score.ts` and `wind.ts`. The code has `factors.ts`, `model.ts`, `priors.ts`, `rate.ts`, `rank.ts`, `learn.ts`, `explain.ts`, `safety.ts`, `stars.ts`, `astro.ts`, `tide.ts`, plus `app/src/runners/` and more `data/` files (sessions, photos, drive, offline-maps, ensemble, feedback). The status says "ready for owner approval" while the code is built, so a reader cannot tell which is authoritative.
* **Rationale & Recommendation**: Keep only folder-level rules (screens/, score/ with no Angular imports, data/, shared/ for 3+ screens). Drop or update the file lists. Add `runners/`.

### N3. Open choices already made are not recorded - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (7)
* **Affected Scope:** §5.1, line 82; §8, line 169.
* **Discrepancy Description**: The i18n library is "builder's choice", but the code uses `@ngx-translate/core` with bundled catalogs (`app/src/app/i18n.ts`). Other §8 items are probably decided too.
* **Rationale & Recommendation**: Record the choices made (ngx-translate, chart library, Google sign-in plugin).

### N4. `design/` not referenced as the UI source of truth - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (8)
* **Affected Scope:** §5.1, line 78; §8, line 169.
* **Discrepancy Description**: `CLAUDE.md` makes `design/` (tokens.json, theme.css, reference images) the UI/UX reference ("use roles, never raw hex"). The doc points to spec 09 §7 and `spec/mockups/`. The seed `#1F5FA8` matches `design/generate.mjs`, so values agree. The doc says "Roboto Flex" where `CLAUDE.md` says "Roboto".
* **Rationale & Recommendation**: Point §5.1 and §8 at `design/`. Align the font name.

### N5. Daily Drive backup trigger is unclear and reads as background work - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (5)
* **Affected Scope:** §5.6, line 136.
* **Discrepancy Description**: "Automatic daily backup on Wi-Fi" next to §5.7 ("runner has no access to the app's database") leaves the trigger open. The code runs it at app start, once a day (`app/src/app/data/drive.ts:89-94`, called from `app.config.ts:22`).
* **Rationale & Recommendation**: Write "at app start, at most once a day, on Wi-Fi, if enabled".

### N6. `foss` flavour from day one: keep, but frame as boundary only - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (9)
* **Affected Scope:** §5.8, line 150.
* **Discrepancy Description**: F-Droid comes after launch, so building the flavour now looks speculative. Cost is small: two Gradle flavours and a one-line `store.json` switch (`app/android/app/build.gradle:25-29`, `app/src/app/data/drive.ts:58`).
* **Rationale & Recommendation**: Keep it. Add "no other foss-specific code until F-Droid work starts".

## Out of Scope (not counted)

The catalyst left owner decisions in `CLAUDE.md` alone (stack, no server, shared stars, Phase A scope, direct Open-Meteo calls). It did not count physical limits as false compromises: Android background interval, no Open-Meteo sea level before 2023, no run-up data. It did not read specs 10 and 14; M1 and M2 rely on what the target says about the model.

## Cross-lens Tension

M1 (catalyst) adds per-bucket deciles to the percentile job; M6 (zoom-out) asks to slim that job. Both can hold: a 3-year Open-Meteo hindcast with per-cell, per-octant output. The owner should decide them together.
