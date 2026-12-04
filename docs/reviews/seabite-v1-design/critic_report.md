# Goldfish Review Report

**Target:** `docs/superpowers/specs/2026-12-01-seabite-v1-design.md` (`1-173`, whole file; no implementation-plan section)
**Stage:** 7, Critic Review (uninterrupted mode: single pass, no fix loop)
**Context given to every reviewer:** `CLAUDE.md` (project decisions of 2026-12-01)
**Standard:** `feature-spec-standard.md` (design and structural reviewers); none for style

## Reviewer Status

| Reviewer | Status | Raw findings |
| --- | --- | --- |
| `egm-design` | completed | 1 Blocker, 13 Major, 4 Nit |
| `egm-structural` | completed | 1 Blocker, 3 Major, 7 Nit |
| `egm-style` | completed | 0 Blocker, 6 Major, 14 Nit |

## Failed Reviewers

None.

## Summary after deduplication

There are 2 Blockers, 17 Majors and 20 Nits. Merged findings keep each reviewer's own severity, and the entry is filed under the highest one.

Notes on evidence:
- The design reviewer did not read `spec/01-14`. It flags claims that depend on those files as unverifiable.
- Two design findings rely on external facts that no reviewer checked: the GitHub Release CORS behaviour (B1) and Open-Meteo's coastal sea-level accuracy (M11). Check both before acting on them.

---

## Prioritized Findings (Blockers -> Major -> Nits)

### B1. PMTiles on GitHub Release assets may not load in the PWA (CORS) - Severity: Blocker
* **Reviewer Lens:** `egm-design` (Blocker)
* **Affected Scope:** Lines 41, 65, 80, 107
* **Discrepancy Description:** MapLibre and `pmtiles` read tiles with browser HTTP range requests. According to the reviewer, Release asset URLs redirect to `objects.githubusercontent.com`, which sends no `Access-Control-Allow-Origin` header. That would break both live tile reads and the offline map download in the PWA. Android can get around it with native HTTP. In that case the claim at line 80 ("the same code in the app and the PWA") is false. The spec also gives no tile file sizes and no PWA storage location or quota for the offline copy (OPFS or IndexedDB).
* **Rationale & Recommendation:** Before approval, test CORS and range requests against a real Release asset. If the test fails, choose a CORS-enabled host (for example R2 or a free bucket), or split the tiles into files under 100 MB served from Pages. State the expected `.pmtiles` sizes and where the PWA stores the offline copy.

### B2. No Risks & Mitigations section - Severity: Blocker
* **Reviewer Lens:** `egm-structural` (Blocker), `egm-design` (Major)
* **Affected Scope:** Whole document. Risks appear only in scattered places: 37-44, 40, 106, 139, 151, 143.
* **Discrepancy Description:** The standard requires named failure modes, security implications, scalability limits and their mitigations. §3 lists constraints only. These risks are missing or have no mitigation:
  * Open-Meteo non-commercial status is unconfirmed, and there is no fallback (40).
  * The effect of the CMEMS fallback on star quality is not stated (106).
  * The trademark check is still pending (CLAUDE.md "Seabite (trademark check pending)"). The spec presents the name as settled (155).
  * A compromised GitHub account or Actions workflow could publish poisoned static data. The manifest hashes come from the same origin, so they do not protect against this (108).
  * Handling of the OAuth / `drive.appdata` token on the device is not covered.
  * Unencrypted backups contain photos with EXIF GPS, which can reveal private spots (139).
  * Many users can share one IP behind carrier-grade NAT and exhaust the 10,000 calls/day limit together.
* **Rationale & Recommendation:** Add an H2 "Risks & Mitigations" table with the columns Risk | Likelihood | Impact | Mitigation | Owner/Status. Move the scattered items into it and add the missing rows. M2-M12 below are candidate rows.

---

### M1. Alternatives: owner-attributed choice, React + Capacitor has no rationale, other decisions have no alternatives - Severity: Major
* **Reviewer Lens:** `egm-design` (Major), `egm-structural` (Major, F2 + F3), `egm-style` (Nit: subjective trade-off wording)
* **Affected Scope:** Lines 46-53, 113-117, 136-139, 143, 155, 157-165
* **Discrepancy Description:**
  * Line 51 justifies Angular + Capacitor only with "Chosen by the owner", and gives no link. The standard does not allow a maintainer attribution without a link.
  * Line 52 rejects React + Capacitor ("Not chosen") with no reason, although it is the closest rival. CLAUDE.md argues only against React Native.
  * The trade-offs at 51-53 are opinions: "slightly less native", "less framework", "Best native M3".
  * Other major decisions have no alternatives entry: backup channel (Drive vs file export everywhere), hosting (Pages/Releases vs other hosts), reference-place stars vs per-spot stars, tide source, MAP vs MCMC, the alert schedule (3 checks a day, no reason given), and the hindcast source.
* **Rationale & Recommendation:** Give a technical reason for Angular over React + Capacitor, for example Angular Material as Google's M3 implementation, or built-in DI and i18n. Replace the opinion wording with concrete differences. Add one row per major decision (option, trade-off, decision). §7 can then refer to those rows.

### M2. Design-system reference conflicts with CLAUDE.md - Severity: Major
* **Reviewer Lens:** `egm-design` (Major), `egm-structural` (Major, F4), `egm-style` (Major, part of the precedence finding)
* **Affected Scope:** Lines 78, 155, 169
* **Discrepancy Description:** CLAUDE.md makes `design/` the UI/UX reference (`tokens.json`, `theme.css`, `01…07-*.png`) and says "Use roles, never raw hex". The spec never mentions `design/`:
  * Line 78 generates the theme from the raw seed hex `#1F5FA8`.
  * Line 169 points to `spec/mockups/` and spec 09 §7 as the visual reference.
  * Line 78 says "Roboto Flex", while line 155 and CLAUDE.md say "Roboto".
* **Rationale & Recommendation:** CLAUDE.md wins on conflicts. Name `design/tokens.json` and `design/theme.css` as the source of the M3 roles, and `design/*.png` as the visual reference. Drop or subordinate the seed hex and `spec/mockups/`. Use one font name throughout.

### M3. Precedence rule is ambiguous - Severity: Major
* **Reviewer Lens:** `egm-style` (Major), `egm-structural` (Nit, F11)
* **Affected Scope:** Line 4
* **Discrepancy Description:** "this document and `CLAUDE.md` win" does not say which of the two wins when they disagree. They already disagree (see M2). CLAUDE.md says that CLAUDE.md wins.
* **Rationale & Recommendation:** Write: "`CLAUDE.md` wins, then this document, then `spec/`."

### M4. Open-Meteo call budget is unbacked - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 40, 68, 106, 148
* **Discrepancy Description:** The figure "≤ 8 calls per place refresh" has no breakdown. Open-Meteo weights calls by variables, time range and number of locations, so a 51-member ensemble request counts as several calls. Other loads also count against the limit:
  * Spot ranking adds 10-20 locations per refresh.
  * Alerts add 3 checks a day per saved spot.
  * The percentile job (about 250 cells × 10 years) runs from shared GitHub Actions IPs.
  * Users behind carrier-grade NAT share one IP and its limit.
* **Rationale & Recommendation:** Write out the weighted cost of a refresh, an alert check and a percentile build. Define the cache TTL, the behaviour on HTTP 429, and a degraded mode that uses cached data. Record the fallback if Open-Meteo rules the use commercial.

### M5. Automatic daily Drive backup has no background mechanism - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 136 vs 143
* **Discrepancy Description:** Line 143 says the background runner cannot reach the app database. Yet line 136 promises an "Automatic daily backup on Wi-Fi", which needs both the Dexie data and photos and a valid Google token in the background.
* **Rationale & Recommendation:** Either run the backup only while the app is in the foreground (on app open, at most once a day), or name a native WorkManager job and say how it gets the data and the token.

### M6. Single-copy backup can be overwritten by an empty or bad state - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Line 136
* **Discrepancy Description:** The backup "keeps the latest copy" and also runs automatically every day. A fresh install, cleared storage or a corrupt database can therefore overwrite the only good backup before the user restores. Failed partial uploads are not addressed either.
* **Rationale & Recommendation:** Rotate 2-3 copies, or ask for confirmation before overwriting with a smaller or empty dataset. Upload to a temporary file, then rename it. Do not run automatic backup until the restore offer has been answered.

### M7. PWA IndexedDB can be evicted, causing silent data loss - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 17, 44, 71, 138
* **Discrepancy Description:** Browsers can evict origin storage under storage pressure or after a period of inactivity (Safari). The PWA has no automatic backup, which contradicts the "offline-first" goal.
* **Rationale & Recommendation:** Call `navigator.storage.persist()` and show its status. Remind PWA users to export after N new entries. State this limit in Settings.

### M8. Version skew between `score/` code and `percentiles.json` - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 97, 106, 108, 115
* **Discrepancy Description:** The percentiles are rebuilt once a year. An app release that changes a formula silently invalidates the stars until the next rebuild. The reverse also happens: a new data file can reach an old app. The manifest has no model or schema version.
* **Rationale & Recommendation:** Add a `scoreModelVersion` to `percentiles.json` and the manifest. The app refuses or falls back when the versions differ. CI rebuilds the percentiles whenever `app/src/app/score/` changes.

### M9. Forecast vs reanalysis bias in star deciles - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 106, 114-115
* **Discrepancy Description:** The live R(t) comes from the ECMWF ensemble and wave models. The deciles come from ERA5/CMEMS reanalysis. Only SST is bias-corrected. Wind, gust and wave bias can shift the star distribution.
* **Rationale & Recommendation:** Plan a check: compare archived forecasts with the hindcast over 2023-2025, and apply quantile mapping if needed. Set a target star distribution.

### M10. Safety "N of M" is underspecified - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 114, 116
* **Discrepancy Description:** Four things are not defined:
  * How the 51 wind members are paired with the smaller set of wave models.
  * The per-member source for thunderstorms, and whether the ensemble API provides it at all.
  * The threshold N for the danger banner and for an alert.
  * What happens when data is missing (fail-safe or fail-open).
* **Rationale & Recommendation:** Specify the pairing, the source of each variable, the threshold (for example, any member or ≥ 20%), and fail-safe behaviour on missing data.

### M11. Tide from Open-Meteo sea level may be inaccurate in the Gulf of Gabès - Severity: Major
* **Reviewer Lens:** `egm-design` (the reviewer says it did not verify Open-Meteo's own accuracy caveat)
* **Affected Scope:** Lines 113, 159
* **Discrepancy Description:** The coastal sea-level model is coarse. Tides matter most in the Gulf of Gabès, where they are large and locally amplified, and the spec gives no accuracy check there.
* **Rationale & Recommendation:** Compare against a published Gabès or Sfax tide table before approval. If it is off, add a confidence note for that area or use FES2022 for the Gulf only.

### M12. Alert schedule cannot be met as written - Severity: Major
* **Reviewer Lens:** `egm-design` (Major), `egm-style` (Nit: timing stated two ways)
* **Affected Scope:** Lines 43, 143, 162
* **Discrepancy Description:**
  * Fixed clock times (06:00/13:00/19:00) without exact alarms do not match Android's interval-based, deferred background work.
  * The spec does not say how `score/` is bundled into the runner.
  * Running the 51-member scoring may exceed the runner's time limit.
  * Copying the percentiles into the runner key-value store may hit size limits.
  * Line 43 ("a few times a day") does not match line 143 ("3 times a day").
* **Rationale & Recommendation:** Restate the schedule as "about every 6-8 h, best effort", in one wording everywhere. Define the build step that reuses `score/` in the runner. Cap the number of alert spots and the size of the copied data. Measure the runtime.

### M13. No success criteria or validation for v1 - Severity: Major
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 14-21, 117
* **Discrepancy Description:** The goals are a feature list with no measurable acceptance criteria. The personal model fits about 15 coefficients from 10 sessions, and no check that it improves the ranking is planned.
* **Rationale & Recommendation:** Add 4-6 measurable criteria, for example refresh time, offline download size, star calibration and offline map. Add a held-out or posterior-predictive check before "Adjusted to your fishing" is shown.

### M14. "Owner" means two different people - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 18, 117, 149, 151, 153-155, 165
* **Discrepancy Description:** "Owner" means the project owner at 18 ("owner's decision"), 149 and §6. It means the phone user at 18 ("owner's own sessions") and 117. Line 18 uses both meanings in one sentence.
* **Rationale & Recommendation:** Use "user" for the phone user and keep "owner" for the project owner only.

### M15. "Builder check" / "my calls": undefined process, duplicated decision lists - Severity: Major
* **Reviewer Lens:** `egm-style` (Major), `egm-structural` (Nit, F7)
* **Affected Scope:** Lines 145-151, 153-155, 157-165
* **Discrepancy Description:** §5.8 and §7 both list "my calls", with different items. The "I" and the "builder check" are never defined. §6 restates the CLAUDE.md decisions table. A reader must reconcile three overlapping lists.
* **Rationale & Recommendation:** Merge §5.8 into §7 under a heading such as "Design decisions pending owner review". Replace §6 with a link to CLAUDE.md "Product decisions (2026-12-01)".

### M16. Uncited claims about the original app - Severity: Major
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 10
* **Discrepancy Description:** "did badly", "fake data shown as real", "felt AI-generated" and "open security holes" cite no source.
* **Rationale & Recommendation:** Cite the spec sections or the audit that documents each issue, or restate them as neutral facts.

### M17. Marketing wording in the intent; backup rationale is too broad - Severity: Major
* **Reviewer Lens:** `egm-style` (two Majors, grouped)
* **Affected Scope:** Lines 8, 139
* **Discrepancy Description:**
  * Line 8: "honest, scientifically grounded" and "read at a glance" cannot be measured. Testable versions already exist at lines 15 and 31.
  * Line 139: "in their own Drive" is false for the PWA, where the backup is a file the user stores anywhere. "The user's own data" does not explain why unencrypted photos and places are acceptable.
* **Rationale & Recommendation:** Line 8: use the measurable criteria instead. Line 139: give the reason per platform (Android: private Drive app folder; PWA: a plain file the user stores).

---

### N1. i18n "builder's choice" contradicts runtime switching - Severity: Nit
* **Reviewer Lens:** `egm-design`, `egm-style`
* **Affected Scope:** Lines 82, 169
* **Discrepancy Description:** Angular's built-in i18n builds one bundle per locale and does not support switching language at runtime, so the choice is not real. The choice is also stated twice.
* **Rationale & Recommendation:** Pick `@ngx-translate` or Transloco. Keep the RTL requirement in §5.1 only.

### N2. Google sign-in plugin risk not noted - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 42, 79, 169
* **Discrepancy Description:** Android has moved to Credential Manager plus a separate authorization step for Drive scopes, and Capacitor plugins lag behind.
* **Rationale & Recommendation:** Name the required API path. Accept file export on Android as the fallback.

### N3. Stars and ranking can visibly disagree - Severity: Nit
* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 115, 117, 148
* **Discrepancy Description:** Stars ignore shore direction, structure and the personal model. The ranking uses all three. The top-ranked spot can therefore show fewer stars than a lower-ranked one.
* **Rationale & Recommendation:** Explain in the UI that stars rate the day and region, while the ranking rates the spot.

### N4. Reliance on spec sections a fresh reader cannot check; plain-text cross-references - Severity: Nit
* **Reviewer Lens:** `egm-design`, `egm-structural` (F10), `egm-style` (undefined terms)
* **Affected Scope:** Lines 4, 27, 33, 40, 78, 104, 106, 112-117, 121, 143, 147, 148, 149, 169, 173
* **Discrepancy Description:** Spec references are plain text, not links. "The plan" (173), "the user's rule" (143) and "moderator 'evidence' terms" (148) are never defined. It is unclear which parts of spec 09 are still valid.
* **Rationale & Recommendation:** Use relative links. Summarise the score model in 5-10 lines. Define the alert rule. Link the plan. List the spec 09 sections that still apply.

### N5. Problem Statement not named per the standard - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 6-10
* **Rationale & Recommendation:** Rename §1 to "Problem & intent", or add a short Problem Statement paragraph.

### N6. Bold pseudo-headings instead of H3s - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 14, 23, 29
* **Rationale & Recommendation:** Use `### 2.1 Goals`, `### 2.2 Non-goals` and `### 2.3 Anti-goals`.

### N7. §6 is a middot run-on - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Line 155
* **Rationale & Recommendation:** Use a bulleted list, or a link to CLAUDE.md (see M15).

### N8. Code fences have no language tag - Severity: Nit
* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 57, 86
* **Rationale & Recommendation:** Tag both fences `text`.

### N9. Two terms for one quantity - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 104, 148 vs 115
* **Discrepancy Description:** "Shore normal" and "shore direction" name the same quantity.
* **Rationale & Recommendation:** Pick one term.

### N10. Unmeasured performance claim - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 114
* **Discrepancy Description:** "(keeps it fast and simple)" has no measure behind it.
* **Rationale & Recommendation:** State the cost avoided, or drop the parenthesis.

### N11. Hyperbole - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 27
* **Discrepancy Description:** "Nobody can take yet" overstates the limit.
* **Rationale & Recommendation:** Write "needs on-site measurements; the project has no field reviewers."

### N12. Overlong table cell - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 106
* **Discrepancy Description:** The percentiles cell is about 150 words.
* **Rationale & Recommendation:** Move the hindcast details to a short subsection under 5.3.

### N13. Stale date header - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 3 vs 106, 165
* **Discrepancy Description:** The body records decisions and checks from 2026-12-02, but the header says 2026-12-01.
* **Rationale & Recommendation:** Add "Revised 2026-12-02".

### N14. Confusing fallback sentence - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 116
* **Rationale & Recommendation:** Write: "Where `wave_peak_period` is empty, use swell peak period."

### N15. Vague quantifiers - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 149, 151
* **Discrepancy Description:** "12 most common" has no ranking source. "The 1995 decree" is not identified. "The few official" protected areas are not listed.
* **Rationale & Recommendation:** Name the ranking source, the decree reference, and the area count or list.

### N16. Ambiguous size note - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 137
* **Rationale & Recommendation:** Write "settings (well under the 25 MB Auto Backup limit)".

### N17. Action item inside the constraints table - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Line 40
* **Discrepancy Description:** "Ask Open-Meteo to confirm..." is a task, not an effect of the constraint.
* **Rationale & Recommendation:** Move it to §7 or to the risks table (B2).

### N18. Stars-shared decision repeated three times - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 18, 117, 155
* **Rationale & Recommendation:** Keep the full statement at 117 and turn the other two into cross-references.

### N19. Alert timing wording mismatch - Severity: Nit
* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 43, 143
* **Rationale & Recommendation:** Covered by M12. Use one wording everywhere.

### N20. Headings in the first person - Severity: Nit
* **Reviewer Lens:** `egm-structural` (part of F7)
* **Affected Scope:** Lines 145, 157
* **Rationale & Recommendation:** Covered by M15. Use neutral, role-based headings.
