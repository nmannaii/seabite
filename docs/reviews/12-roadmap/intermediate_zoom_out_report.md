# Goldfish Review Report — Stage 8 (Intermediate Zoom Out)

**Target:** `spec/12-roadmap.md` (lines 1–92, full file)

**Verdict:** FAIL. Retire the roadmap; do not rewrite it. The earlier stages diagnosed the problem correctly: the file is the pre-2026-12-01 plan with a server, accounts, AI and community. But Stages 5 and 7 both recommend rebuilding it as a full roadmap with new epics, Risks/Alternatives/Goals sections, uniform tables and numeric exit criteria. That would create a second build plan next to one that already exists and is mostly implemented (`docs/superpowers/plans/2026-12-01-seabite-v1.md`). That push toward more structure is the main scope-creep risk this stage found.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `zoom-out` | completed |

Severity count: 1 Blocker, 5 Major, 2 Nit.

Context the reviewer read: `CLAUDE.md`, `spec/05-rewrite-spec.md`, `zoom_out_report.md`, `comprehension_report.md`, `critic_report.md`. Files checked to see what already exists: `docs/superpowers/plans/2026-12-01-seabite-v1.md`, `docs/superpowers/plans/2026-12-04-simple-ui.md`, `spec/README.md`, and the file names under `app/src/app/**`. The reviewer did not open the app files.

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. The roadmap duplicates an existing, mostly built plan. Retire it; do not rewrite it - Severity: Blocker
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** whole file (lines 1–92), especially §1 (lines 5–14) and §2 (lines 16–71)
* **Discrepancy Description**: The build order already lives in the v1 plan: Phases 0–4, Tasks 1–33, covering foundation, score, spots, log and learning, backup, alerts and release. Code already exists for the "missing" capabilities that Stages 5 and 7 want added as new epics:
  * backup: `data/backup.ts`, `data/drive.ts`
  * alerts: `data/alerts.ts`, `score/alerts.ts`
  * learning Phase A: `score/learn.ts`, `data/sessions.ts`
  * "Suggest a correction": `data/feedback.ts`
  * offline data: `data/offline-maps.ts`, `data/static-data.ts`
  * safety limits: `score/safety.ts` (with a test)

  A third plan, the 2026-12-04 simple UI plan, is already under way. A rewritten roadmap with its own epics would compete with both plans and describe work that is already done. It breaks the "one obvious place" rule in CLAUDE.md and adds upkeep for a solo developer.
* **Rationale & Recommendation**: Replace `12-roadmap.md` with a stub of about 15–25 lines:
  * a "Superseded 2026-12-01" notice;
  * links to CLAUDE.md (decisions), the v1 plan (build order) and the simple-UI plan;
  * a short "after v1" list: F-Droid build, learning Phase B (Google Form and weekly refit), run-up safety (14 §5.1);
  * only the open questions that are still unresolved (see finding 7).

  Alternatively, delete the file and fix the links that point to it (finding 2). Do not re-derive epics, sizes or milestones.

### 2. Links into the roadmap still send new readers to the obsolete plan - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** outside the target: `spec/README.md` lines 29 and 36 ("then [12](12-roadmap.md) for the build order"); `spec/08-oss-project.md` line 3
* **Discrepancy Description**: v1 plan Task 1 Step 3 requires a banner in `spec/README.md` marking the superseded specs (05, 06, 08, 09 §4–5, 11, 12). That banner does not exist. README line 36 also still says "AGPL-3.0 backend, self-hostable defaults". Stage 5 noted README:36 but did not report it as a finding. Stage 7 missed it.
* **Rationale & Recommendation**: Add the banner that Task 1 specifies. Point README line 36 to CLAUDE.md and the v1 plan for the build order. This one-line fix does more than any edit inside the roadmap.

### 3. Critic B6 forces feature-spec process sections onto a roadmap - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** `critic_report.md` B6 (it would add "Alternatives considered", "Risks and mitigations" with an owner column, and "Problem and goals")
* **Discrepancy Description**: The critic applied the feature-spec standard to a delivery plan. With a solo developer, an owner column can hold only one name. Goals and non-goals already live in the CLAUDE.md decision table (rows "Removed", "Platforms" and "Server"). The Stack row there already gives the reason for Angular over React Native. Copying any of this into the roadmap would let the two documents drift apart. B6 is the clearest case of the review pipeline itself adding scope.
* **Rationale & Recommendation**: Reject B6. If the stub needs a risk list, keep it to at most 5 one-line bullets, each linking to where the risk is handled. Example: the Open-Meteo request cap is already a v1-plan global constraint, "at most 8 requests per place refresh".

### 4. Several findings polish content that should be deleted - Severity: Major (as a group)
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** critic M2, M3, M8, M9, N1–N5, N7, N8; comprehension findings 1–12
* **Discrepancy Description**: Each finding is valid for the text as written. But almost all of them target milestone rows M0–M7, IDs (S-xx, A-xx, D-OSS-x, N-PERF-x) or sizing arithmetic that should disappear. Fixing them would mean re-deriving week totals for deleted milestones or linking IDs of removed screens, which is wasted effort. Critic N4 (a v1.0 release checklist) adds a new gate that duplicates the v1 plan's Review Focus and Task 33.
* **Rationale & Recommendation**: Once finding 1 is applied, close these findings as moot. Do not carry them into the stub.

### 5. Stage 5 proposes speculative infrastructure that brings back server-like parts - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** `zoom_out_report.md` findings 9–11, which target §3 item 5 (line 79), E1-1/E1-2 (lines 34–35), the v0.1/v1.0 rows (lines 9, 13) and M7 (line 71)
* **Discrepancy Description**: This is a YAGNI problem: none of these proposals answers a measured problem.
  * A scheduled Action publishing a forecast snapshot to GitHub Pages every 6 hours is a batch server under another name. Stage 5 lists its own costs: redistribution licensing, repository growth, data up to 6 hours stale.
  * A scheduled Open-Meteo monitoring Action that opens issues has the same problem.
  * The tile proposals are implementation details that `offline-maps.ts` already owns: bundle a low-zoom basemap in the APK, prompt for Wi-Fi, split the PMTiles file by zoom level.
  * "Shrink toward the global prior" is score-model detail. It belongs in spec 14, not in a roadmap.

  The concern behind them, quota exhaustion when many phones share one public IP behind carrier NAT (CGNAT), is unmeasured. The v1 plan already caps requests and caches forecasts offline with an age label.
* **Rationale & Recommendation**: Drop the snapshot and monitoring Actions. Keep the decided design: the phone fetches, caches offline and shows the data age. If shared-IP throttling turns out to be real, record it as one risk line: "watch for HTTP 429 in the field".

### 6. Earlier stages did not search the app code, so most "missing capability" findings are false - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** `zoom_out_report.md` finding 6 and the backup/alerts/learning/safety parts of finding 7; critic M4 and M5; comprehension (no code check)
* **Discrepancy Description**: The persona requires a code search before anyone proposes new components. Stage 5 searched only the workflows and data scripts. It noted the v1 plan but did not read it. Stage 7 did not search the code at all. The epics they recommend map one-to-one onto existing tasks and files:

  | Capability | v1 plan task | Code |
  | --- | --- | --- |
  | Suggest a correction | Task 22 | `data/feedback.ts` |
  | Offline map download | Task 23 | `data/offline-maps.ts` |
  | Fishing sessions | Task 26 | `data/sessions.ts` |
  | Learning Phase A | Task 28 | `score/learn.ts` |
  | Backup file export/import | Task 29 | `data/backup.ts` |
  | Drive backup | Task 30 | `data/drive.ts` |
  | Alerts | Task 31 | `data/alerts.ts`, `score/alerts.ts` |
  | PWA | Task 33 | not checked |
  | Safety limits | Task 9 | `score/safety.ts` (with a test) |
* **Rationale & Recommendation**: Record these capabilities as covered by existing work. Do not create new epics for them.

### 7. The open questions list should shrink, not grow - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** §4 (lines 83–92); `zoom_out_report.md` finding 12 and critic M7, which add questions about shared-IP quotas, CORS and size limits, and Google OAuth verification
* **Discrepancy Description**: Q4 and Q6 are moot, as both earlier stages say. Working code may already answer the three new questions: `drive.ts` suggests Google sign-in is in use, and `offline-maps.ts` suggests the tile host works. These answers need confirming, not re-opening as questions. Q2 (EUSeaMap) matters only if habitat is still an input to the static score. That is a spec 14 question, not a roadmap one.
* **Rationale & Recommendation**: In the stub, keep only these questions:
  * Q1: written confirmation of Open-Meteo non-commercial use;
  * Q3: geometry of protected marine areas, seasonal bans and minimum catch sizes;
  * Q5: trademark check.

  Add a new question only if the code has not already answered it.

### 8. The font "contradiction" is likely a false positive - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 25 (E0-4 "Roboto Flex"); critic B3 and `zoom_out_report.md` finding 8
* **Discrepancy Description**: The v1 plan (Global Constraints, Task 3) uses Roboto Flex and Noto Sans Arabic, self-hosted, from `design/tokens.json`. Roboto Flex belongs to the Roboto family, so it does not contradict CLAUDE.md's "Roboto". The real problems in E0-4 are MUI, the wrapper components, Storybook, and taking tokens from the seed instead of `design/`.
* **Rationale & Recommendation**: Leave the font as it is. The real E0-4 problems disappear once finding 1 is applied.

## What earlier stages got right (keep)

* The core diagnosis is correct: server, accounts, AI, community, iOS and Tunisian Derja are all superseded (Stage 5 findings 1–2; critic B1, B2, B4).
* §3 acceptance items 2 ("server and device"), 5 ("instance's own tile host") and 6 (4 languages) contradict the decided architecture. If any acceptance list survives, use the v1 plan's Review Focus instead.
* The gates that depend on field reviewers (E1-7, E2-4, Q4) can never close, because the project has no field reviewers (Stage 5 finding 4; critic M1).

## Net effect of earlier stages

* **Stage 5 (Zoom Out)** added speculative infrastructure (finding 5).
* **Stage 6 (Comprehension)** added no scope. Its findings are clarity fixes on text that should be deleted.
* **Stage 7 (Critic)** added the most complexity:
  * B6: process sections (finding 3);
  * N4: a v1.0 release checklist;
  * M3 and M9: stricter tables and metrics;
  * M10: a CI check for raw hex colours. If kept at all, it belongs in the app CI, not in a roadmap.

**Recommended path:** write the stub and fix the README (findings 1 and 2). Then close the remaining findings as moot.
