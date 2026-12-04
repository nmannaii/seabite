# Goldfish Review Report

**Target:** `/home/najmedine-mannaii/Documents/albahaar-clone/spec/12-roadmap.md` (lines 1-92, whole file; no implementation-plan section)

**Stage:** 7 (Critic Review), uninterrupted mode: single pass, no fix loop.

**Context given to reviewers:** `CLAUDE.md` (decisions of 2026-12-01, which win over older specs) and `spec/05-rewrite-spec.md`.

## Reviewer Status

| Reviewer | Persona | Standard | Status |
| --- | --- | --- | --- |
| `egm-design` | `agents/design_critic.md` | `feature-spec-standard.md` | completed (verdict: FAIL) |
| `egm-structural` | `agents/structural.md` | `feature-spec-standard.md` | completed (verdict: FAIL) |
| `egm-style` | `agents/style.md` | none | completed (verdict: not fit to use as written) |

## Failed Reviewers

None.

## Summary

All three reviewers reach the same conclusion. The roadmap still plans the product from before 2026-12-01: a Supabase backend, accounts, AI, community, an admin app, iOS, a React/MUI stack, 4 languages with Derja, and field reviewers. `CLAUDE.md` removes or replaces all of these. The roadmap needs a rewrite, not edits.

The report merges duplicate findings. Where reviewers gave different severities, the finding is filed under its highest severity and lists each reviewer's severity.

Severity breakdown after deduplication: 6 Blockers, 10 Majors, 8 Nits.

## Prioritized Findings (Blockers -> Major -> Nits)

### B1. The roadmap assumes a backend, but the decision is "no server" - Severity: Blocker

* **Reviewer Lens:** `egm-design` (Blocker), `egm-structural` (Blocker), `egm-style` (Blocker)
* **Affected Scope:** Lines 9-14, 24 (E0-3), 28 (E0-7), 35 (E1-2), 39 (E1-6), 50 (E2-5), 57-71, 92 (Q6)
* **Discrepancy Description:** The roadmap plans server work:
  * a Supabase local stack with pgTAP (E0-3);
  * a `deploy/compose` stack with db, auth, rest, storage and functions (E0-7);
  * a server-side ingester (E1-2);
  * the endpoints `GET /conditions`, `GET /forecast` (E1-6) and `GET /spots/nearby` with MVT tiles (E2-5);
  * a hosting budget and owner for a "public instance" (Q6).

  `CLAUDE.md` says "Server: None. No backend, no accounts". GitHub Actions builds the static data and publishes it to GitHub Pages / Releases. The phone fetches Open-Meteo directly and computes the score on the device.
* **Rationale & Recommendation:**
  * Drop E0-3, E0-7, E1-2 (as a server ingester), E1-6 and E2-5.
  * Add epics for these items:
    * a GitHub Actions build that publishes spots, species, PMTiles and star percentiles;
    * an on-device Open-Meteo client with a local cache and freshness labels;
    * on-device spot ranking and scoring.
  * Delete Q6, or rewrite it as a question about GitHub Pages / Releases bandwidth and size limits (design).

### B2. Removed features are still planned - Severity: Blocker

* **Reviewer Lens:** `egm-design` (Blocker), `egm-structural` (Blocker, merged into its F1), `egm-style` (Blocker)
* **Affected Scope:** Lines 10-14 (v0.2-v1.x rows), 57-71 (M4-M7)
* **Discrepancy Description:** The roadmap still plans these releases and features:
  * v0.2 "Sync": auth, profile, catch sync and the admin app;
  * v0.3 "Coach": AI chat, TTS, RAG, fish ID and Point & find;
  * v0.4 "Community";
  * v1.0: inbox, messages and voice notes;
  * v1.x: "calls (if kept)".

  The "Removed" row of `CLAUDE.md` lists accounts, community, chat, calls, AI coach, fish ID, photo analysis and the admin app.
* **Rationale & Recommendation:**
  * Delete M4-M6 and the v0.2-v0.4 rows.
  * Rebuild §1 around the decided scope: v1 is Android (Play Store) plus the PWA, and F-Droid comes after launch.
  * Until the rewrite, put a banner at line 1. It should say the file predates 2026-12-01 and that `CLAUDE.md` wins (style).

### B3. Stack and code structure contradict the hard requirements - Severity: Blocker

* **Reviewer Lens:** `egm-design` (Blocker), `egm-structural` (Blocker), `egm-style` (Blocker)
* **Affected Scope:** Lines 22 (E0-1), 25 (E0-4), 63 (M5 `packages/providers`)
* **Discrepancy Description:** The roadmap plans this stack:
  * a pnpm + Turborepo monorepo;
  * an MUI theme, Roboto Flex, M3 wrapper components and Storybook;
  * `packages/providers` with "Claude + OpenAI-compatible adapters".

  `CLAUDE.md` fixes the stack as Angular + Capacitor with Angular Material (M3) and Roboto. It also requires "Few layers", "no adapter/provider/factory layers" and "One obvious place per feature (a folder per screen)".
* **Rationale & Recommendation:**
  * Rewrite M0 for a single Angular app with a folder per screen.
  * Theme Angular Material from `design/theme.css`.
  * Plan no wrapper or adapter packages.
  * Update the "Done when" criteria to match.

### B4. Languages: 4 catalogs and Derja contradict the decision - Severity: Blocker

* **Reviewer Lens:** `egm-structural` (Blocker, in its F2), `egm-style` (Blocker), `egm-design` (Major)
* **Affected Scope:** Lines 14 ("Arabizi locale"), 26 ("4 catalogs"), 63 ("4 languages"), 80 ("All 4 languages"; "ar/tn layouts mirrored"), 90 ("Derja copy")
* **Discrepancy Description:** `CLAUDE.md` sets the languages as English, French and Arabic (RTL), with "No Tunisian Derja".
* **Rationale & Recommendation:**
  * Use 3 catalogs: en, fr and ar.
  * Mirror the layout for ar only.
  * Remove Arabizi, `tn` and the Derja review.

### B5. The v0.1 acceptance criteria contradict the architecture - Severity: Blocker

* **Reviewer Lens:** `egm-design` (Blocker), `egm-structural` (Blocker), `egm-style` (Blocker)
* **Affected Scope:** Lines 55 (M3 exit, N-PERF-4), 76 (item 2), 79 (item 5)
* **Discrepancy Description:**
  * Item 2 says "server and device give identical results", but there is no server.
  * Item 5 allows only "map tiles from the instance's own tile host". The design requires the device to call Open-Meteo and to download data from GitHub Pages / Releases, so this item can never pass. There is also no "instance".
  * N-PERF-4 (05 line 249) assumes a single `/conditions` call. That cannot happen when the phone calls the forecast, marine and ensemble endpoints directly (design).
* **Rationale & Recommendation:**
  * Item 2: keep only the match against the `core` golden fixtures.
  * Item 5: list the allowed hosts, which are Open-Meteo and the GitHub Pages / Releases data host. Require no account and no other third-party calls.
  * Add a check that the Open-Meteo CC BY attribution is shown (structural).
  * Replace N-PERF-4 with a request budget per refresh, for example "≤ N batched Open-Meteo calls per location refresh" (design).

### B6. Sections required by the standard are missing - Severity: Blocker

* **Reviewer Lens:** `egm-structural` (Blocker for Alternatives and Risks; Major for Problem/Goals), `egm-design` (Major)
* **Affected Scope:** Whole document. Lines 83-92 hold the only content close to risks. Lines 1-14 hold only implicit goals.
* **Discrepancy Description:** The feature-spec standard makes "Alternatives Considered" mandatory, and without it a document "fails this standard". The standard also requires "Risks & Mitigations". The roadmap has neither section. Its open questions list blocked items but no mitigations. It also has no explicit Problem Statement or Goals / Non-goals section.

  The design reviewer lists these unmitigated risks in the new design:
  * Open-Meteo non-commercial terms when every device calls the API directly;
  * Open-Meteo per-IP limits behind shared carrier NAT;
  * GitHub Pages / Releases limits on bandwidth and file size for PMTiles;
  * OAuth consent and Play policy review for `drive.appdata`;
  * Doze / WorkManager limits on background alerts;
  * liability for spots labelled as not checked on site;
  * the bus factor of a solo developer.
* **Rationale & Recommendation:**
  * Add an H2 "Alternatives considered". Cover sequencing and scope options, such as PWA-first versus Android-first and the MVP cut. Include the Angular versus React Native reason from `CLAUDE.md`, stated explicitly.
  * Add an H2 "Risks and mitigations" with the columns risk, impact, mitigation and owner. Keep §4 for open questions.
  * Add an H2 "Problem and goals" with an explicit non-goals list taken from the `CLAUDE.md` "Removed" row and its platform decisions.

### M1. Field reviewers and "verified" spots contradict the team decision - Severity: Major

* **Reviewer Lens:** `egm-style` (Blocker), `egm-structural` (Major), `egm-design` (Major)
* **Note:** Under the highest-severity rule in the Summary, this finding belongs with the Blockers. The style reviewer rated it Blocker because these "Done when" criteria can never be met.
* **Affected Scope:** Lines 40 (E1-7 "native-speaker-checked names"), 49 (E2-4 "≥ 150 spots verified"), 90 (Q4)
* **Discrepancy Description:** `CLAUDE.md` says "Solo developer. No field reviewers". It also says spots come from open data only, labelled "From open data — not checked on site". E2-4 and E1-7 therefore have "Done when" criteria that can never be met.
* **Rationale & Recommendation:**
  * Delete E2-4 and Q4.
  * Restate E1-7 as "cited published sources per species".
  * Add an item for the "not checked on site" label, a check that excludes protected areas, and the "Suggest a correction" GitHub issue flow.

### M2. Milestone durations do not match the item sizes - Severity: Major

* **Reviewer Lens:** `egm-design`, `egm-structural`, `egm-style` (all Major)
* **Affected Scope:** Lines 3, 18, 30, 42
* **Discrepancy Description:** Line 3 sizes work for one developer: S ≤ 2 days, M ≤ 1 week, L ≤ 2 weeks. At those upper bounds the totals are well above the stated durations:

  | Milestone | Items | Upper bound | Stated |
  | --- | --- | --- | --- |
  | M0 | 2 S + 4 M + 1 L | about 7 weeks | about 3 weeks |
  | M1 | 4 M + 3 L | about 10 weeks | about 4 weeks |
  | M2 | 4 M + 2 L | about 8 weeks | about 4 weeks |

  M2 "can overlap M1" (line 42), but one developer cannot work on two milestones at the same time.
* **Rationale & Recommendation:**
  * Re-derive the durations from the sizes, or give the sizes as expected values instead of upper bounds.
  * Remove the overlap claim, or explain what it means for a solo schedule.

### M3. M3-M7 have no item IDs, sizes or exit criteria - Severity: Major

* **Reviewer Lens:** `egm-structural` (Major), `egm-style` (Major)
* **Affected Scope:** Lines 53-71
* **Discrepancy Description:** M0-M2 use tables with the columns ID, Item, Size and Done when. M3-M7 are prose. Only M3 has an "Exit:" line (line 55). M4-M7 have no exit criteria, so their week estimates cannot be checked.
* **Rationale & Recommendation:** Use the same table for every milestone, with an exit criterion for each.

### M4. Decided features have no epic - Severity: Major

* **Reviewer Lens:** `egm-structural` (Major), `egm-design` (Major)
* **Affected Scope:** §1 and §2 (absent). Line 67 still plans "alerts with pg_cron". Line 14 defers "Fishing sessions" to v1.x.
* **Discrepancy Description:** No epic covers these decisions from `CLAUDE.md`:
  * Google Drive `drive.appdata` backup;
  * Android Auto Backup;
  * backup file export and import for F-Droid and the PWA;
  * on-device background alerts with local notifications;
  * "Suggest a correction" through a pre-filled GitHub issue;
  * the GitHub Actions build of static data and star percentiles;
  * the PWA as a v1 target.

  Learning Phase A also needs the owner's sessions at launch, but the roadmap defers sessions to v1.x.
* **Rationale & Recommendation:**
  * Add an epic with "Done when" criteria for each item.
  * Move session logging into the launch scope.

### M5. Score and safety references are out of date - Severity: Major

* **Reviewer Lens:** `egm-structural` (Major), `egm-design` (Major), `egm-style` (Nit, for the safety test only)
* **Affected Scope:** Lines 36-38 (E1-4, E1-5 refer to "10 §10" and "10 §3"), 77 (acceptance item 3)
* **Discrepancy Description:**
  * `CLAUDE.md` puts the score model in `spec/14-score-model.md`, not spec 10.
  * Acceptance item 3 tests only the gust gate.
  * `CLAUDE.md` fixes 4 gates: gusts > 45 km/h; waves > 1.8 m on rocks or jetties, or > 1.0 m with a period ≥ 10 s; > 2.5 m anywhere; thunderstorm.
  * In item 3, it is unclear which hours "those hours" refers to (style).
* **Rationale & Recommendation:**
  * Point E1-5 to spec 14.
  * Add one fixture per gate, including boundary cases such as 1.0 m with a 10 s period on a jetty.
  * Write "suppresses the score for every hour that the gate flags".

### M6. Platform scope is wrong - Severity: Major

* **Reviewer Lens:** `egm-design`, `egm-structural`, `egm-style` (all Major)
* **Affected Scope:** Lines 13 (F-Droid in v1.0), 23 (CI with no PWA build), 67 (APNs), 71 (App Store privacy labels, F-Droid metadata, "RLS tests, pen test of functions")
* **Discrepancy Description:**
  * `CLAUDE.md` says "No iPhone app for now". It sets v1 as Android (Play Store) plus the PWA, with F-Droid after launch.
  * The server security review in line 71 has nothing to review when there is no server.
* **Rationale & Recommendation:**
  * Remove the iOS items.
  * Move F-Droid to v1.x.
  * Add a PWA build and deploy to E0-2.
  * Remove the play/foss flavour split from M0 (E0-2, E0-6), or justify starting it early (design).
  * Replace the server security review.

### M7. Open questions point to work that no longer exists - Severity: Major

* **Reviewer Lens:** `egm-style` (Major); also raised under B1 and M1 by `egm-design` and `egm-structural`
* **Affected Scope:** Lines 85-92
* **Discrepancy Description:**
  * Q6 blocks M4, and M4 is removed.
  * Q4 depends on field reviewers, and the project has none.
  * Q2 and Q3 point to epics that B1 changes.
  * Q5 (the trademark check) matches `CLAUDE.md`.
* **Rationale & Recommendation:**
  * Drop Q4 and Q6.
  * Point the remaining questions to the new epic IDs.
  * Keep Q5.

### M8. Decision and screen IDs are not defined or linked - Severity: Major

* **Reviewer Lens:** `egm-style` (Major), `egm-structural` (Nit)
* **Affected Scope:** Lines 3, 13, 25, 34, 37-38, 46, 48, 50, 55, 59, 63, 67, 71, 81, 87, 91-92
* **Discrepancy Description:**
  * Only line 3 uses a Markdown link.
  * D-OSS-1, D-OSS-3 and D-OSS-6 appear without a source. The structural reviewer found them in `spec/08-oss-project.md`, which the roadmap never names. The style reviewer could not resolve them from the files it was given.
  * The S-xx, A-xx and N-PERF-x IDs have no link to their source.
  * "acceptance §3 items 1–4" (line 55) is ambiguous: it could mean §3 of this file or §5 of spec 05.
* **Rationale & Recommendation:**
  * Link each spec file the first time it is mentioned.
  * Name spec 08 as the source of the D-OSS IDs and spec 09 as the source of the S and A IDs.
  * On line 55, write "§3 of this document".
  * Remove references to decisions that `CLAUDE.md` makes moot.

### M9. "Done when" criteria are vague - Severity: Major

* **Reviewer Lens:** `egm-style` (Major, collectively)
* **Affected Scope:** Lines 34, 35, 37, 39, 51, 55, 75, 80
* **Discrepancy Description:**
  * Line 34: "~250 cells" gives no pass threshold.
  * Line 35: "on schedule" does not state the schedule.
  * Line 37: "errors published" gives no location and no tolerance.
  * Line 39: "warm" is undefined.
  * Line 51: "contrast check" names no standard.
  * Line 55: "S-70 (subset)" and "S-72 stub" do not say which subset or what the stub does.
  * Line 75: "one online session" does not say what was loaded.
  * Line 80: "complete" and "labels present" have no measure.
* **Rationale & Recommendation:** Replace each one with a number, a named standard (for example WCAG 2.1 AA) or a named artifact.

### M10. The design system source is wrong - Severity: Major

* **Reviewer Lens:** `egm-design` (Major)
* **Affected Scope:** Line 25 (E0-4 "M3 tokens from the seed")
* **Discrepancy Description:** `CLAUDE.md` makes these the UI reference: `design/tokens.json`, `design/theme.css` and the reference images `design/01…07-*.png`. Code must use roles, never raw hex. Generating tokens from a seed creates a second source of truth.
* **Rationale & Recommendation:**
  * Make E0-4 use `design/theme.css`.
  * Add a CI check that rejects raw hex in components.

### N1. Milestone headings label their release inconsistently - Severity: Nit

* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 18, 30, 42, 53, 57, 61, 65, 69
* **Discrepancy Description:**
  * The headings of M4-M6 carry the release.
  * The headings of M0-M2 do not.
  * M3 and M7 put the release in the milestone name.
  * The release names from §1 ("Shore", "Sync") never appear in §2.
* **Rationale & Recommendation:** Use one heading pattern, for example `### Mn <name> (vX.Y, ≈ N weeks)`.

### N2. The release scope table is formatted inconsistently - Severity: Nit

* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 9-14
* **Discrepancy Description:**
  * Every release name is bold except v1.x.
  * "—" in the Excludes column reads as "nothing excluded".
* **Rationale & Recommendation:**
  * Bold all release names, or none.
  * Write "None" explicitly, or add a cumulative note on non-goals.

### N3. The Blocks column mixes granularities, and pandoc escapes remain - Severity: Nit

* **Reviewer Lens:** `egm-structural`, `egm-style`
* **Affected Scope:** Lines 39 (`\<`), 75-81 (list markers with 2 spaces, `1.  `), 85 (`\#`), 87-92
* **Discrepancy Description:**
  * The Blocks column mixes epic IDs, an epic with a qualifier ("E2-3 habitat"), a milestone (M4) and free text ("store listing").
  * The source keeps leftover escapes from a pandoc conversion.
* **Rationale & Recommendation:**
  * Use epic IDs only, or add a type column.
  * Clean up the escapes and the list markers.

### N4. Only v0.1 has an acceptance checklist - Severity: Nit

* **Reviewer Lens:** `egm-structural`
* **Affected Scope:** Lines 73-81
* **Discrepancy Description:** The v1.0 store launch has no release gate.
* **Rationale & Recommendation:** Add a v1.0 checklist covering store compliance, backup restore, offline use and the safety limits. If one checklist is enough, say so explicitly.

### N5. Some wording is subjective or vague - Severity: Nit

* **Reviewer Lens:** `egm-style`
* **Affected Scope:** Lines 3, 9, 14
* **Discrepancy Description:**
  * Line 3: "one experienced developer" is not measurable, "the open-source app" is not named, and the P0-hotfix aside drives no decision.
  * Line 9: "Useful without an account" says nothing when no release has accounts.
  * Line 14: "calls (if kept)" refers to a removed feature.
* **Rationale & Recommendation:**
  * Line 3: write "the solo developer", name the app Seabite, and drop the aside.
  * Line 9: rewrite the theme.
  * Line 14: drop the calls item.

### N6. The opening note is misleading - Severity: Nit

* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Line 3
* **Discrepancy Description:** The roadmap "replaces 05 §4", but `CLAUDE.md` also supersedes most of spec 05. Nothing warns the reader about this.
* **Rationale & Recommendation:** Add "Updated for decisions of 2026-12-01 (CLAUDE.md)", or mark the file as stale until it is rewritten (see the banner suggestion in B2).

### N7. It is unclear what works offline in v0.1 - Severity: Nit

* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 9, 13, 47, 71
* **Discrepancy Description:** Offline region packs are deferred to v1.0, yet E2-2 already requires "layer renders offline". `CLAUDE.md` says the static data is kept offline.
* **Rationale & Recommendation:** State what is offline in v0.1, for example the base map and spots for Tunisia.

### N8. Some metrics apply only to a server - Severity: Nit

* **Reviewer Lens:** `egm-design`
* **Affected Scope:** Lines 35 ("freshness metric exposed"), 39 ("p95 < 300 ms warm")
* **Discrepancy Description:** With no server, these metrics have nothing to measure.
* **Rationale & Recommendation:** Use on-device targets instead, for example the score compute time for 7 days × N spots and the data age shown in the UI.

## Reviewer Notes

* `egm-design` did not read specs 09, 10, 13 or 14, because they were not in the context it was given. It did not check the section references to those specs.
* The structural and style reviewers disagree on where the D-OSS IDs are defined (see M8). The structural reviewer found them in `spec/08-oss-project.md`.
