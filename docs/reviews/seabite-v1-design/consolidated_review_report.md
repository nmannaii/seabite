# Consolidated Review Report: Seabite v1 design

**Target:** `docs/superpowers/specs/2026-12-01-seabite-v1-design.md` (lines 1-173)
**Flow:** EGM Uninterrupted Full Flow. Stages 5-8 ran. Stage 9 did not run: the document has no implementation-plan section, so DetailedRange is N/A.
**Inputs:** `zoom_out_report.md` (Stage 5), `comprehension_report.md` (Stage 6), `critic_report.md` (Stage 7), `intermediate_zoom_out_report.md` (Stage 8), all in this folder.
**Known fact applied:** critic B1 (PMTiles CORS on GitHub Release assets) is fixed in code by commit 2c80cc8. Tiles are served from GitHub Pages, which returned HTTP 200 on 2026-12-04. Only the spec text is stale.

## Reviewer Status

| Stage | Reviewers | Status |
| --- | --- | --- |
| 5 Initial zoom out | `egm-zoom-out`, `egm-inventive-catalyst` | completed |
| 6 Comprehension | `egm-comprehension` | completed |
| 7 Critic | `egm-design`, `egm-structural`, `egm-style` | completed |
| 8 Intermediate zoom out | `egm-zoom-out` | completed |
| 9 Detailed review | none | not run (no implementation-plan section) |

## Summary

| Priority | Count |
| --- | --- |
| 🔴 Blocker | 0 |
| 🟡 Major | 14 |
| 🟢 Nit | 10 |
| Deferred to "Known limits" | 7 |
| Rejected | 6 (whole or in part) |

The raw reports held about 80 findings. After merging duplicates and applying the Stage 8 triage, 24 action items remain. Most are one-line or one-paragraph edits.

There are no Blockers. The only raw Blocker about behaviour (critic B1, CORS) is already fixed in code. The other raw Blocker (critic B2, no risks section) is downgraded to Major, as Stage 8 Z7 reasoned.

The main problem is drift. The code and the 2026-12-04 simple-UI design have moved past this document, so a fresh reader would build parts that no longer exist. Fix A1-A5 first. They remove most of the drift and make several other findings moot.

Stage 8 warned against turning a short design note into a dossier. This report follows that warning: where a raw finding asked for a new subsystem, a research task or a decision table, the action below keeps only the smallest useful edit, and the rest is deferred or rejected in the Traceability Matrix.

---

## Prioritized Action Items

### 🔴 Blockers

None.

### 🟡 Major

#### A1. Tile hosting text is stale: tiles are on Pages, not Release assets
* **Sources:** Stage 8 Z1; critic B1 (fixed in code by 2c80cc8).
* **Affected lines:** 41 (§3), 65 (§5 diagram), 107 (§5.3 "tiles" row).
* **Problem:** The spec says PMTiles are Release assets. Since 2c80cc8, `.github/workflows/data.yml` copies them into the Pages site, and the `data-latest` release only stores files between workflows. The ≈1 GB Pages budget now covers tiles, the PWA and the JSON together, and the spec gives no tile sizes.
* **Action:** Rewrite line 41 to: "Everything is served from Pages (≈1 GB per site). The Release only stores generated files between workflows: its downloads send no CORS header." Fix lines 65 and 107 to match. State the current `.pmtiles` sizes and the headroom left under 1 GB. Mark B1 as resolved. Fix the stale comment in `data/build-manifest.ts` lines 11-12 in a separate code change, not in this review.

#### A2. §5.5 Screens and the §8 chart-library item are superseded by the simple-UI design
* **Sources:** Stage 8 Z2.
* **Affected lines:** 3 (status), 119-132 (§5.5), 169 (§8).
* **Problem:** `2026-12-04-simple-ui-design.md` changes the tabs to Today, Map, Log and Settings, replaces Forecast with "Day detail", and draws hour and week views in plain HTML and CSS. This document does not mention it, so a reader would build the old 8-screen layout.
* **Action:** Replace the §5.5 table with one line: "Screens: see `2026-12-04-simple-ui-design.md`." Remove "chart library ... must support RTL" from §8. Do not copy screen details into this document.

#### A3. Status, authority and precedence are unclear
* **Sources:** Stage 8 Z4; critic M3, N13; Stage 5 N2 (root cause); comprehension (no current state given).
* **Affected lines:** 3, 4, 173.
* **Problem:** The status says "ready for owner approval", but the code is built. Nobody has decided whether this file is a living architecture document or a frozen design record. Line 4 says "this document and `CLAUDE.md` win" without saying which of the two wins, and they already disagree (see A4). The header date is 2026-12-01, but the body records checks from 2026-12-02.
* **Action:** Choose one option. Stage 8 prefers the first.
  1. Mark the document "Approved 2026-12-0x. Living: kept in sync with the code at architecture level only." Then remove the detail that drifts (A18).
  2. Freeze it and add a short "Changes since approval" list: tiles on Pages, simple UI, deterministic waves, ngx-translate, backup at app start, alert-store sync.

  In both cases, change line 4 to: "`CLAUDE.md` wins, then this document, then `spec/`." Update the date line to show the last revision.

#### A4. Design-system reference conflicts with `CLAUDE.md`
* **Sources:** critic M2 (design, structural, style); Stage 5 N4.
* **Affected lines:** 78, 155, 169.
* **Problem:** `CLAUDE.md` makes `design/` the UI/UX reference and says "use roles, never raw hex". The spec never mentions `design/`. It generates the theme from the raw seed `#1F5FA8` (line 78) and points to `spec/mockups/` and spec 09 §7 (line 169). Line 78 says "Roboto Flex", but line 155 and `CLAUDE.md` say "Roboto". The values agree with `design/generate.mjs`, so only the reference is wrong.
* **Action:** Name `design/tokens.json` and `design/theme.css` as the source of the M3 roles, and `design/*.png` as the visual reference. Remove the seed hex and `spec/mockups/`, or say they are inputs to `design/`. Use "Roboto" throughout.

#### A5. Ensemble and safety text describes machinery the code does not have
* **Sources:** Stage 8 Z3; Stage 5 M5; critic M10, N10; comprehension 9.
* **Affected lines:** 114, 116.
* **Problem:** The spec pairs 51 ECMWF members with "the spread of available wave models" and runs scoring "in a Web Worker". `app/src/app/data/ensemble.ts` lines 1-3 pairs each of the 51 `ecmwf_ifs025` members with the deterministic sea values and weather code. The code has no wave-model spread and no worker, and the work per refresh is too small to need one. The "N of M" safety rule has no threshold and no rule for missing data.
* **Action:** Replace the description with: "51 ECMWF members for wind, gusts, cloud and pressure; sea state and thunderstorm from the deterministic forecast, shared by all members." Delete "Runs in a Web Worker" and "(keeps it fast and simple)". Add: "Move to a worker only if profiling shows jank." State the danger threshold N, for example "any member" or "≥ 20 %". State that missing data counts as unsafe. Do not add multi-model wave ensembles. Also outside this document: the simple-UI mockup text "27 of 31 forecast runs" should say "of 51".

#### A6. Backup can lose data: single-copy overwrite and PWA eviction
* **Sources:** critic M6, M7, M17 (line 139 part); Stage 8 Z7 (accepted).
* **Affected lines:** 17, 44, 71, 136-139.
* **Problem:** The Drive backup keeps one copy and runs automatically. A fresh install or a cleared or corrupt database can therefore overwrite the only good backup before the user restores. In the PWA, browsers can evict IndexedDB, and the PWA has no automatic backup. Line 139 says data is "in their own Drive", which is false for the PWA.
* **Action:** Add three rules to §5.6:
  1. Do not run the automatic backup until the user has answered the restore offer.
  2. Never overwrite a non-empty backup with an empty one.
  3. The PWA calls `navigator.storage.persist()`, and Settings shows one line about its status.

  Rewrite the line 139 rationale per platform: "Android: private Drive app folder. PWA: a plain file the user stores." Rotating copies and temp-file-then-rename are optional; this report does not require them.

#### A7. Open-Meteo call budget is unclear and failure handling is missing
* **Sources:** Stage 5 M3; critic M4; comprehension 3; Stage 8 Z7 (429 handling accepted).
* **Affected lines:** 40, 68, 114, 148.
* **Problem:** "≤ 8 calls per place refresh" does not say whether a call is an HTTP request or a location. Spot ranking adds 10-20 locations, and Open-Meteo weights large requests as several calls. Users behind carrier-grade NAT share one IP and its 10,000/day limit. The spec defines no behaviour for HTTP 429 or other errors, so map, stars and alerts would fail together.
* **Action:** Define the unit ("call" as Open-Meteo counts it). Give the count for one place refresh and for one spot-ranking refresh. Add: "On HTTP 429 or another error, show the cached forecast with its age ('Forecast from 07:00'), not an error. Refetch only when a newer model run can exist." Put CGNAT in the risks list (A11). Do not add a GitHub Actions prefetch: it contradicts `CLAUDE.md` ("fetched by the phone directly").

#### A8. Open items already settled in code are still written as open
* **Sources:** Stage 8 Z5; Stage 5 N3, N5, M4 (sync part), M6; critic M5, N1.
* **Affected lines:** 82, 106, 136, 143, 169.
* **Problem:** Four items read as open or ambiguous, but the code has settled them:
  * Backup runs at app start, at most once a day (`app/src/app/data/drive.ts` lines 89-94).
  * The runner store gets only the percentile cells of rules with alerts, plus spots, species and language (`app/src/app/data/alerts.ts` lines 35-55, called from `app.config.ts`).
  * i18n uses `@ngx-translate` with bundled catalogs. Angular's built-in i18n could not switch language at runtime anyway.
  * The CMEMS fetch exists (`data/percentiles/fetch_cmems.py`).
* **Action:** Replace each open item with one line that states what is built. For example, line 136: "at app start, at most once a day, on Wi-Fi, if enabled". Keep the RTL requirement in §5.1 only. Do not add a `data_version` notice, a fourth named bundle or a CMEMS fallback debate.

#### A9. Alert rule and schedule are undefined or inconsistent
* **Sources:** comprehension 4; critic M12, N19, N4 (rule part).
* **Affected lines:** 43, 132, 143, 162.
* **Problem:** "If the user's rule matches" never defines a rule: star threshold, safety state or time window. Line 43 says "a few times a day" and line 143 says "3 times a day at 06:00/13:00/19:00". Android runs deferred, interval-based background work, so fixed clock times without exact alarms cannot be promised. The spec does not say how the runner gets the scoring code.
* **Action:** Define an alert rule in one sentence (fields and where the user sets it). Use one wording everywhere: "about every 6-8 h, best effort". Add one line: "The runner reuses the `score/` code and has no score logic of its own." Do not require runtime measurement or a separate spot cap: the copy is already limited to alert cells (A8).

#### A10. `score/` code and `percentiles.json` can drift apart
* **Sources:** critic M8; Stage 8 Z7 (accepted).
* **Affected lines:** 97, 106, 108, 115.
* **Problem:** The percentiles are rebuilt yearly. An app release that changes a formula silently makes the stars wrong until the next rebuild, and a new data file can reach an old app.
* **Action:** Choose one option and state it in §5.3:
  * CI rebuilds the percentiles whenever `app/src/app/score/` changes.
  * Or `percentiles.json` carries a `scoreModelVersion`, and the app hides stars when it differs from its own.

#### A11. Add a short "Risks and known limits" section
* **Sources:** critic B2 (downgraded from Blocker), N17; Stage 8 Z7 and big-picture check; Stage 5 M3 (CGNAT).
* **Affected lines:** new H2 after §7. Moves the scattered material from lines 37-44, 40, 106, 139, 143 and 151.
* **Problem:** No section names failure modes and their mitigations. Line 40 holds a task ("Ask Open-Meteo to confirm...") inside the constraints table.
* **Action:** Add two short bullet lists, with no table, as Stage 8 advised.
  * **Risks** (5-7 bullets, each with its mitigation):
    * Open-Meteo non-commercial status, still unconfirmed.
    * CGNAT sharing one IP's call limit.
    * The ≈1 GB Pages budget for tiles, PWA and data.
    * Trademark check pending: line 155 presents the name as settled.
    * CMEMS availability and its effect on the stars.
    * Backup overwrite and PWA eviction (A6).
  * **Known limits** (one line each): the deferred items in the Traceability Matrix (coefficient uncertainty, backup encryption and photo GPS, forecast-versus-reanalysis bias, Gabès tide accuracy, personal-model validation, static-data supply chain, OAuth token storage).

  Move the "Ask Open-Meteo" task from line 40 into the risks list.

#### A12. "Owner" means two different people
* **Sources:** comprehension 1; critic M14; Stage 8 Z7 (accepted).
* **Affected lines:** 18, 117, 149, 151, 153-155, 165.
* **Problem:** "Owner" means the project owner in "owner's decision", but also the app user in "the owner's own sessions". Line 18 uses both meanings in one sentence, so a reader cannot tell whether learning runs for every user.
* **Action:** Use "user" for the phone user. Keep "owner" for the project owner only.

#### A13. Score model and static score are only named, never explained
* **Sources:** comprehension 2, 5; critic N4 (summary part).
* **Affected lines:** 106, 110-117, 148.
* **Problem:** The spec relies on "exactly as spec 14 §1-2" and "spec 14 §6", never defines `R(t)`, and only hints that it is a catch rate. The "static score" (structure + drop-off + species richness) has no weights, and the spec does not say how it combines with the dynamic score. The dropped "moderator evidence" and habitat terms are not explained.
* **Action:** Add a 3-5 sentence summary of the model with a relative link to `spec/14-score-model.md`: what `R(t)` is, its inputs, and how stars come from deciles. Add one sentence on how the static score is built and combined for ranking. Add one clause on why the moderator and habitat terms are dropped. Do not copy spec 14.

#### A14. Decision lists are duplicated and use undefined roles
* **Sources:** critic M15, N7, N18, N20; comprehension 6.
* **Affected lines:** 18, 117, 145-151, 153-155, 157-165.
* **Problem:** §5.8 and §7 both list "my calls", with different items. §6 restates the `CLAUDE.md` decisions table as a run-on with middots. "I", "builder" and "builder check" are never introduced. The decision that stars are shared appears three times (18, 117, 155).
* **Action:** Merge §5.8 into §7 under "Design decisions pending owner review", or "Design decisions" if A3 marks the document approved. Replace §6 with a link to `CLAUDE.md` "Product decisions (2026-12-01)". Replace the first-person wording and "builder check" with roles. Keep the full stars statement at line 117 and make the other two cross-references.

### 🟢 Nit

#### A15. Angular over React + Capacitor needs one technical reason
* **Sources:** critic M1 (accepted in part; see Rejected).
* **Affected lines:** 46-53.
* **Action:** Replace "Chosen by the owner" with one technical sentence, for example "Angular Material is Google's M3 implementation, with built-in DI and forms". Give one reason for rejecting React + Capacitor. Replace the opinion wording ("slightly less native", "Best native M3") with concrete differences. Do not add alternatives rows for other decisions.

#### A16. Intent wording: marketing adjectives and uncited claims
* **Sources:** critic M16, M17 (line 8 part), M13 (success-criteria part).
* **Affected lines:** 8, 10, 14-21.
* **Action:**
  * Line 10: cite the spec section or audit that shows each problem with the original app ("fake data shown as real", "open security holes"), or restate each one as a neutral fact.
  * Line 8: replace "honest, scientifically grounded" and "read at a glance" with 3-4 measurable criteria, for example refresh time, offline download size and offline map. Testable wording already exists at lines 15 and 31.

#### A17. Phase A learning: state the real coefficient count and expectation
* **Sources:** Stage 8 Z8; Stage 5 M7 (downgraded).
* **Affected lines:** 117, 161.
* **Action:** Replace "about 15" with the real count from `COV_KEYS` in `app/src/app/score/learn.ts`. Add: "With few sessions the fit stays close to the priors; this is intended." Do not redesign the fit.

#### A18. Remove file lists and data-source detail that drift
* **Sources:** Stage 8 Z6, Z5 (README part); Stage 5 N2, M6 (detail part); critic N12; comprehension 8.
* **Affected lines:** 64, 91-92, 106, 116.
* **Action:**
  * §5.2: keep only the folder rules: `screens/` (one per screen), `score/` (no Angular imports), `data/`, `shared/` (code used by 3 or more screens) and `runners/`. Drop `score.ts` and `wind.ts`, which do not exist.
  * Line 64: list the published files once, including `cells.json`, or point to `manifest.json`.
  * Line 106: move the ERA5 variable lists, the "checked 2026-12-02" note and the bias-correction method into `data/percentiles/README.md`, and name the method there.
  * Line 116: drop the `wave_peak_period` fallback detail.

#### A19. `foss` flavour: keep it as a boundary only
* **Sources:** Stage 5 N6.
* **Affected lines:** 150.
* **Action:** Add: "No other foss-specific code until F-Droid work starts."

#### A20. Name the Google sign-in API path
* **Sources:** critic N2.
* **Affected lines:** 42, 79, 169.
* **Action:** Name the API path the Drive backup uses (Credential Manager plus a separate authorization step for `drive.appdata`). State that file export is the Android fallback if the plugin breaks.

#### A21. Explain in the UI why stars and ranking can disagree
* **Sources:** critic N3; Stage 8 Z7 (kept as the replacement for Stage 5 M1).
* **Affected lines:** 115, 117, 148.
* **Action:** Add one sentence: "Stars rate the place and day; the ranking rates the spot." The UI copy follows this sentence.

#### A22. Make cross-references links and identify vague references
* **Sources:** critic N4 (link part), N15; comprehension 7, 10.
* **Affected lines:** 4, 27, 30, 33, 40, 78, 104, 116, 121, 125, 143, 147-149, 151, 169, 173.
* **Action:**
  * Make `CLAUDE.md`, `spec/NN-*.md` and "the plan" (line 173) relative links.
  * List the spec 09 sections that still apply.
  * Define or link "safety charter" (line 125).
  * Identify "the 1995 decree" by title or number.
  * Name the ranking source for "12 most common" species.
  * List the "few official" protected areas or give their count.

#### A23. Structure fixes from the feature-spec standard
* **Sources:** critic N5, N6, N8.
* **Affected lines:** 6-10, 14, 23, 29, 57, 86.
* **Action:**
  * Rename §1 to "Problem & intent".
  * Change the bold pseudo-headings to `### 2.1 Goals`, `### 2.2 Non-goals` and `### 2.3 Anti-goals`.
  * Tag the two code fences `text`.

#### A24. Small wording fixes
* **Sources:** critic N9, N11, N14, N16.
* **Affected lines:** 27, 104, 115, 116, 137, 148.
* **Action:**
  * Use one term for "shore normal" and "shore direction".
  * Line 27: write "needs on-site measurements; the project has no field reviewers".
  * Line 137: write "settings (well under the 25 MB Auto Backup limit)".
  * Critic N14 (line 116 fallback sentence) is moot if A18 removes that detail. Otherwise write "Where `wave_peak_period` is empty, use swell peak period."

---

## Deferred as known limits

Each item becomes one line in the A11 "Known limits" list. None needs work for v1.

| Raw finding | Reason for deferral |
| --- | --- |
| Stage 5 M2: coefficient uncertainty is missing from confidence | Stage 8 Z7. It is a real gap, but it needs a variance-combination note in spec 14. Deferred until the model has fitted coefficients. |
| Stage 5 N1 and critic B2 (photo EXIF bullet): unencrypted backups and GPS in photos | Stage 8 Z7. The owner already deferred encryption, and a lost passphrase means unrecoverable data. |
| Critic M9: forecast-versus-reanalysis bias in the deciles | Stage 8 Z7. A research task (quantile mapping), not a design edit. |
| Critic M11: Open-Meteo tide accuracy in the Gulf of Gabès | Stage 8 Z7. Not verified by any reviewer. Check against a Gabès or Sfax tide table later. |
| Critic M13 (held-out check part): personal-model validation | Stage 8 Z7. Priors dominate with few sessions (A17), so the risk is low at launch. |
| Critic B2 (supply-chain bullet): a compromised account could publish poisoned static data | My call. Stage 8 did not rule on it. For a solo, no-server project the mitigation is account hygiene (2FA, protected branch), not design. |
| Critic B2 (OAuth token bullet): storage of the `drive.appdata` token | My call. Stage 8 did not rule on it. The token is handled by the platform sign-in plugin (A20). Note it in one line. |

## Rejected

| Raw finding | Reason |
| --- | --- |
| Stage 5 M1: per-octant, per-structure deciles in per-cell files | Stage 8 Z7. It makes the job and its output 8-16 times larger and reopens the owner decision on shared stars. A21 keeps only the UI explanation. |
| Critic M1 (except A15): an alternatives row for every major decision | Stage 8 Z7. Owner decisions live in `CLAUDE.md`. A15 keeps one sentence on Angular versus React + Capacitor. |
| Critic B1 alternatives: R2, another bucket, splitting tiles under 100 MB | Fixed in code by 2c80cc8. Do not move hosting again until the Pages budget forces it (A11). |
| Critic M10 (pairing part): define how wind members pair with wave models | Stage 8 Z3. That pairing does not exist in the code. A5 keeps the threshold and the missing-data rule. |
| Stage 5 M4 extras: `data_version` staleness notice, a fourth named bundle | Stage 8 Z5. `alerts.ts` already syncs only alert cells. A9 keeps one line on reusing `score/`. |
| Stage 5 M6 (main question): whether to build CMEMS at all | Stage 8 Z5. Moot: the fetch is built. A18 keeps the point about moving the detail out. |

---

## Conflicts between stages and how they were resolved

1. **Critic B1 Blocker versus the known fact.** B1 was correct when raised, and commit 2c80cc8 fixed the code. The remaining issue is stale text, so it is Major (A1), not Blocker.
2. **Critic B2 Blocker versus Stage 8 Z7 Major.** Stage 8 reasoned that a short bullet list is enough for a solo v1, and that most risk rows already exist as other findings. I followed Z7 (A11).
3. **Stage 5 M1 (bigger percentile job) versus Stage 5 M6 (smaller job) versus Stage 8 Z7 (reject M1).** Stage 5 itself flagged the tension. Z7 settles it: M1 is rejected, and M6 is moot because CMEMS is built. Only the move of detail out of line 106 survives (A18).
4. **Critic M10 (specify the wave-model pairing) versus Stage 8 Z3 (no such pairing).** The code (`ensemble.ts`) is the evidence, so Z3 wins. The spec overstated the design (A5).
5. **Stage 5 M4 (add `data_version` and a fourth bundle) versus Stage 8 Z5 (already built).** Z5 cites `alerts.ts` lines 35-55, so the code settles it. A8 and A9 record what exists.
6. **Severity of the backup trigger: Stage 5 N5 Nit versus critic M5 Major.** Same issue, settled in code. It is folded into A8 (Major) because A8 groups several stale items. On its own it is a one-line edit.
7. **Critic M1 severity: Major (design, structural), Nit (style), reject (Stage 8).** Resolved as a Nit for one sentence (A15). The rest is rejected.
8. **Stage 5 M7 Major versus Stage 8 Z8 Nit.** Followed Z8: the code exists and the fit affects only the ranking, so the remaining work is a wording fix (A17).
9. **Critic N14 (rewrite the fallback sentence) versus Stage 8 Z6 (remove the detail).** Z6 removes the sentence, which makes N14 moot. N14 applies only if the detail stays (A24).
10. **Critic M13 (success criteria and validation).** Stage 8 deferred only the held-out check. I kept the measurable-criteria half as a Nit, merged with the line 8 wording (A16), because it is a cheap text edit and replaces the vague adjectives critic M17 flagged.
11. **Critic M16 and M17 (style Major) versus this report (Nit).** These affect tone, not what gets built, and Stage 8 did not rank them. Downgraded to Nit (A16). The line 139 part of M17 stays Major inside A6, because it states something false about the PWA.
12. **Stage 8's "about 10 edits" versus 24 items here.** Stage 8 counted only its own Z1-Z6 plus accepted one-liners. The extra items here come from comprehension and critic findings that Stage 8 did not address (A9, A13, A14, A20, A22-A24). Each is a short text edit and adds no subsystem.

---

## Traceability Matrix

| Report | Raw id | Raw severity | Disposition |
| --- | --- | --- | --- |
| zoom_out (Stage 5) | M1 | Major | Rejected (Z7). UI wording kept in A21 |
| zoom_out (Stage 5) | M2 | Major | Deferred (known limit) |
| zoom_out (Stage 5) | M3 | Major | A7 (CGNAT also in A11) |
| zoom_out (Stage 5) | M4 | Major | A8 (sync exists), A9 (runner reuses `score/`). Extras rejected |
| zoom_out (Stage 5) | M5 | Major | A5 |
| zoom_out (Stage 5) | M6 | Major | Main question rejected (moot). Detail move in A18 |
| zoom_out (Stage 5) | M7 | Major | A17 (downgraded to Nit) |
| zoom_out (Stage 5) | N1 | Nit | Deferred (known limit) |
| zoom_out (Stage 5) | N2 | Nit | A18. Root cause in A3 |
| zoom_out (Stage 5) | N3 | Nit | A8 |
| zoom_out (Stage 5) | N4 | Nit | A4 |
| zoom_out (Stage 5) | N5 | Nit | A8 |
| zoom_out (Stage 5) | N6 | Nit | A19 |
| comprehension (Stage 6) | 1 | Major | A12 |
| comprehension (Stage 6) | 2 | Major | A13 |
| comprehension (Stage 6) | 3 | Major | A7 |
| comprehension (Stage 6) | 4 | Major | A9 |
| comprehension (Stage 6) | 5 | Major | A13 |
| comprehension (Stage 6) | 6 | Nit | A14 |
| comprehension (Stage 6) | 7 | Nit | A22 |
| comprehension (Stage 6) | 8 | Nit | A18 (method named in the README) |
| comprehension (Stage 6) | 9 | Nit | A5 |
| comprehension (Stage 6) | 10 | Nit | A22 |
| comprehension (Stage 6) | "no current state" remark | — | A3 |
| critic (Stage 7) | B1 | Blocker | A1 (resolved in code, text stale). Alternatives rejected |
| critic (Stage 7) | B2 | Blocker | A11 (downgraded to Major). Supply-chain, OAuth and EXIF bullets deferred |
| critic (Stage 7) | M1 | Major | A15 (one sentence, Nit). Rest rejected |
| critic (Stage 7) | M2 | Major | A4 |
| critic (Stage 7) | M3 | Major | A3 |
| critic (Stage 7) | M4 | Major | A7 |
| critic (Stage 7) | M5 | Major | A8 |
| critic (Stage 7) | M6 | Major | A6 |
| critic (Stage 7) | M7 | Major | A6 |
| critic (Stage 7) | M8 | Major | A10 |
| critic (Stage 7) | M9 | Major | Deferred (known limit) |
| critic (Stage 7) | M10 | Major | A5 (threshold and missing data). Pairing part rejected |
| critic (Stage 7) | M11 | Major | Deferred (known limit) |
| critic (Stage 7) | M12 | Major | A9. Runtime measurement and spot cap rejected as covered by A8 |
| critic (Stage 7) | M13 | Major | Success criteria in A16. Held-out check deferred |
| critic (Stage 7) | M14 | Major | A12 |
| critic (Stage 7) | M15 | Major | A14 |
| critic (Stage 7) | M16 | Major | A16 (downgraded to Nit) |
| critic (Stage 7) | M17 | Major | Line 8 in A16 (Nit). Line 139 in A6 |
| critic (Stage 7) | N1 | Nit | A8 |
| critic (Stage 7) | N2 | Nit | A20 |
| critic (Stage 7) | N3 | Nit | A21 |
| critic (Stage 7) | N4 | Nit | A22 (links), A13 (model summary), A9 (alert rule) |
| critic (Stage 7) | N5 | Nit | A23 |
| critic (Stage 7) | N6 | Nit | A23 |
| critic (Stage 7) | N7 | Nit | A14 |
| critic (Stage 7) | N8 | Nit | A23 |
| critic (Stage 7) | N9 | Nit | A24 |
| critic (Stage 7) | N10 | Nit | A5 |
| critic (Stage 7) | N11 | Nit | A24 |
| critic (Stage 7) | N12 | Nit | A18 |
| critic (Stage 7) | N13 | Nit | A3 |
| critic (Stage 7) | N14 | Nit | A24 (moot if A18 removes the detail) |
| critic (Stage 7) | N15 | Nit | A22 |
| critic (Stage 7) | N16 | Nit | A24 |
| critic (Stage 7) | N17 | Nit | A11 |
| critic (Stage 7) | N18 | Nit | A14 |
| critic (Stage 7) | N19 | Nit | A9 |
| critic (Stage 7) | N20 | Nit | A14 |
| intermediate_zoom_out (Stage 8) | Z1 | Major | A1 |
| intermediate_zoom_out (Stage 8) | Z2 | Major | A2 |
| intermediate_zoom_out (Stage 8) | Z3 | Major | A5 |
| intermediate_zoom_out (Stage 8) | Z4 | Major | A3 |
| intermediate_zoom_out (Stage 8) | Z5 | Major | A8, A18 |
| intermediate_zoom_out (Stage 8) | Z6 | Nit | A18 |
| intermediate_zoom_out (Stage 8) | Z7 | Major | Triage applied throughout: Deferred and Rejected tables, A6, A7, A10, A11, A12 |
| intermediate_zoom_out (Stage 8) | Z8 | Nit | A17 |
| intermediate_zoom_out (Stage 8) | Big-picture: Pages ≈1 GB budget | — | A11 (and A1 for sizes) |
