# Goldfish Review Report: Stage 8, Intermediate Zoom Out

**Target:** `docs/superpowers/specs/2026-12-01-seabite-v1-design.md` (lines 1-173)

**Context given:** `CLAUDE.md`, `zoom_out_report.md`, `comprehension_report.md` and `critic_report.md`. The context also said that critic B1 (PMTiles CORS) is fixed in code by commit 2c80cc8, and that the Pages URL returned HTTP 200 on 2026-12-04.

**Extra source found by the reviewer:** `docs/superpowers/specs/2026-12-04-simple-ui-design.md`. It supersedes part of the target.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `zoom-out` | completed |

## Verdict

**Approve with changes.** The core architecture is still the simplest design that meets the goal: static data, phone only, one Angular + Capacitor codebase, scoring on the device.

The reviewer found two problems:

1. The document is stale against the code, which has moved past it.
2. Stages 5 and 7 together raised about 50 findings. Applied in full, they would turn a short design note into a large dossier and add four subsystems the owner never asked for.

Recommendation: make about 10 edits (Z1-Z6, plus the critic one-liners accepted in Z7). Record the rejects and deferrals in Z7 so Stage 9 does not raise them again.

Severity breakdown: 0 Blocker, 6 Major, 2 Nit.

## Prioritized Findings (Blockers -> Major -> Nits)

### Z1. Tile hosting is stale: tiles are served from Pages, not from Release assets - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §3 line 41; §5 diagram line 65; §5.3 "tiles" row line 107. Related code comment, outside the target: `data/build-manifest.ts` lines 11-12.
* **Discrepancy Description:**
  * Commit 2c80cc8 fixed critic B1. `.github/workflows/data.yml` lines 42-46 now copy the `.pmtiles` files into `site/`, and GitHub Pages serves them.
  * The `data-latest` release now only stores files between workflows.
  * The spec still says "PMTiles map files as Release assets".
  * The ≈1 GB Pages budget now covers the tiles, the PWA (`/app/`) and the JSON together. The doc gives no tile sizes.
  * The comment in `build-manifest.ts` ("too big for Pages and live on a release") is now false.
* **Rationale & Recommendation:**
  * Rewrite line 41: "Everything is served from Pages (≈1 GB per site). The Release only stores generated files between workflows: its downloads send no CORS header."
  * Fix lines 65 and 107 to match.
  * Give the current `.pmtiles` sizes and the headroom left under 1 GB.
  * Mark B1 as resolved. Do not add its alternatives (R2, a separate bucket, splitting into files under 100 MB).
  * Fix the code comment in a separate change.

### Z2. §5.5 Screens and part of §8 are superseded by the 2026-12-04 simple-UI design - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §5.5 lines 119-132; §8 line 169 ("chart library ... must support RTL"); status line 3.
* **Discrepancy Description:**
  * The simple-UI spec changes the tabs to Today, Map, Log and Settings.
  * The Forecast screen becomes "Day detail", with no hour chart and no table.
  * Spots becomes Map, and Stats moves under Log.
  * The hour and week views become plain HTML and CSS, with no chart library.
  * The target does not mention the simple-UI spec. A fresh reader would build the old 8-screen layout.
* **Rationale & Recommendation:**
  * Replace the §5.5 table with one line: "Screens: see `2026-12-04-simple-ui-design.md`."
  * Remove "chart library" from §8.
  * Keep each decision in one place: do not copy screen details into this doc.

### Z3. §5.4 describes ensemble machinery that the code does not have and does not need - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §5.4 line 114 ("paired with the spread of available wave models", "Runs in a Web Worker"); line 116 ("evaluated per ensemble member").
* **Discrepancy Description:**
  * `app/src/app/data/ensemble.ts` lines 1-3 pairs each of the 51 `ecmwf_ifs025` members with the deterministic sea values and weather code. The code has no wave-model spread.
  * The code has no scoring Web Worker. Stage 5 M5 already flagged this.
  * Critic M10 asked how wind members pair with wave models. That question exists only because the doc overstates the design.
  * The simple-UI mockup text says "27 of 31 forecast runs agree". With 51 members, it should say "of 51".
* **Rationale & Recommendation:**
  * Make the doc match the code: "51 ECMWF members for wind, gusts, cloud and pressure; sea state and thunderstorm from the deterministic forecast, shared by all members."
  * Delete "Runs in a Web Worker".
  * Reduce critic M10 to one point: state the threshold N, and say that missing data counts as unsafe.
  * Do not add multi-model wave ensembles.

### Z4. Status and authority are unclear: the doc says "ready for owner approval" but the code is built - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 3; line 4 (precedence); §9 line 173.
* **Discrepancy Description:**
  * The earlier stages each flagged a different drift: stage 5 N2, N3 and N5; critic M2, N1 and N13.
  * None of them named the root cause. Nobody has decided whether this file is a living architecture doc or a frozen design record.
* **Rationale & Recommendation:**
  * Preferred: mark the doc "Approved 2026-12-0x. Living: kept in sync with the code at architecture level only." Then remove the detail that drifts (Z6).
  * Alternative: freeze the doc and add a short "Changes since approval" list. The list covers tiles on Pages, the simple UI, deterministic waves, ngx-translate, backup at app start and the alert-store sync.
  * In both cases, add the critic M3 precedence line: "`CLAUDE.md` wins, then this document, then `spec/`."

### Z5. Several earlier findings are already resolved in code: record them, do not redesign them - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §5.6 line 136 (daily backup); §5.7 line 143 (runner store); §5.1 line 82 and §8 (i18n); §5.3 line 106 (CMEMS).
* **Discrepancy Description:**
  * **Backup:** the backup runs at app start, at most once a day. This settles stage 5 N5 and critic M5.
  * **Runner store:** `app/src/app/data/alerts.ts` lines 35-55 copies only the percentile cells of rules with alerts, plus spots, species and language. It is called from `app.config.ts` line 23. This answers stage 5 M4 and critic M12.
  * **i18n:** the code uses `@ngx-translate`.
  * **CMEMS:** the fetch exists in `data/percentiles/fetch_cmems.py` and `percentiles.yml`. Stage 5 M6 asked whether to build it; that question is now moot.
* **Rationale & Recommendation:**
  * Replace each open item with a one-line statement of what is built.
  * Do not add the proposed extras: `data_version` staleness notices, a fourth named bundle, a fallback debate.
  * Stage 5 M6 and critic N12 still have one valid point. Move the ERA5 variable lists and the bias-correction detail out of line 106 into `data/percentiles/README.md`.

### Z7. Earlier stages pushed scope creep: triage them, do not apply them all - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** whole document. This finding covers which stage 5 and stage 7 findings to accept.
* **Discrepancy Description:**
  * Many proposals add subsystems, ceremony or research tasks to a solo-developer v1.
  * Some reopen owner decisions made in `CLAUDE.md` or §6.
* **Rationale & Recommendation:**
  * **Reject:**
    * Stage 5 M1 (per-octant and per-structure percentiles in per-cell files). It makes the job and its output 8-16 times larger and reopens an owner decision. Keep only the critic N3 wording: stars rate the place and day, and the ranking rates the spot.
    * Critic M1 (an alternatives row for every decision). Owner decisions live in `CLAUDE.md`. One sentence on Angular versus React + Capacitor is enough.
  * **Defer to a one-line "known limits" list:**
    * stage 5 M2 (coefficient variance);
    * stage 5 N1 (backup encryption; the owner already deferred it);
    * critic M9 (forecast-versus-reanalysis quantile mapping);
    * critic M11 (Gabès tide validation);
    * critic M13 (held-out check of the personal model).
  * **Accept (cheap, and they prevent real harm):**
    * Critic M6: skip the automatic backup until the user answers the restore offer. Never overwrite a non-empty backup with an empty one.
    * Critic M7: call `navigator.storage.persist()` and add one line about it in Settings.
    * Stage 5 M3: on HTTP 429 or another error, show the cached forecast with its age.
    * Critic M8: rebuild the percentiles when `score/` changes, or store a model version in `percentiles.json`.
    * Comprehension 1 and critic M14: use "user" and "owner" consistently.
  * **Downgrade critic B2 (Risks table) from Blocker to Major.** A short list of 5-7 bullets is enough. It should cover: Open-Meteo non-commercial status and CGNAT, the Pages size budget, the trademark, CMEMS availability, and backup overwrite.
  * The Elephant should record this triage before editing.

### Z6. Remove file lists and variable names that change with every commit - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §5.2 lines 91-92; §5.3 line 106; §5.4 line 116 (`wave_peak_period` fallback); §5 line 64 (`cells.json` missing).
* **Discrepancy Description:**
  * §5.2 lists `score.ts` and `wind.ts`, which do not exist.
  * §5.2 leaves out about 10 real modules and `runners/`.
  * §5 line 64 does not list `cells.json`, but `static-data.ts` loads it.
* **Rationale & Recommendation:**
  * Keep only the folder rules: `screens/` (one per screen), `score/` (no Angular imports), `data/`, `shared/` (code used by 3 or more screens) and `runners/`.
  * List the published files once, including `cells.json`, or point to `manifest.json`.

### Z8. Phase A learning: take the coefficient count from the code - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §5.4 line 117; §7 line 161.
* **Discrepancy Description:**
  * `app/src/app/score/learn.ts` fits the intercept and all `COV_KEYS` with Newton's method, at most 25 iterations.
  * The fit affects only the ranking and the "why" sentences.
  * Stage 5 M7 is still valid: with about 10 sessions, the priors dominate the fit.
* **Rationale & Recommendation:**
  * Do not redesign the learning step.
  * State the real coefficient count from `COV_KEYS` instead of "about 15".
  * Add one sentence: "With few sessions the fit stays close to the priors; this is intended."

## Big-picture check

* The goal still holds: honest, quick, offline-capable fishing advice with no server.
* The reuse claims hold:
  * the percentile job imports `app/src/app/score`;
  * the static data uses the manifest and content hashes;
  * map tiles use Protomaps and pmtiles.
* The `foss` flavour stays a thin boundary.
* The main remaining dead-end risk is the shared ≈1 GB Pages budget for tiles, PWA and data. Add it to the risks list. Do not move hosting again before it is needed.
