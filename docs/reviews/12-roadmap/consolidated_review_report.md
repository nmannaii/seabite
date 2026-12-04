# Consolidated Review Report: spec/12-roadmap.md

**Target:** `spec/12-roadmap.md` (lines 1–92, whole file)
**Flow:** EGM Uninterrupted Full Flow, consolidation step.
**Date:** 2026-12-04

## Stage Status

| Stage | Report | Status |
| --- | --- | --- |
| 5 Zoom Out (`egm-zoom-out`, `egm-inventive-catalyst`) | `zoom_out_report.md` | completed, 13 findings |
| 6 Comprehension (`egm-comprehension`) | `comprehension_report.md` | completed, 12 findings |
| 7 Critic (`egm-design`, `egm-structural`, `egm-style`) | `critic_report.md` | completed, 24 findings |
| 8 Intermediate Zoom Out (`egm-zoom-out`) | `intermediate_zoom_out_report.md` | completed, 8 findings |
| 9 Detailed implementation review | none | not run: the file has no implementation-plan section (DetailedRange N/A) |

57 raw findings in total.

## Verdict

**FAIL. Retire the roadmap and replace it with a short stub. Do not rewrite it.**

All four stages agree on the diagnosis. The file is the plan from before 2026-12-01. It describes a Supabase server, accounts, AI, community, iOS, a React/MUI monorepo, four languages with Derja and field reviewers. `CLAUDE.md` removes or replaces all of these.

Stages 5 and 7 recommended a full rewrite. Stage 8 recommended retirement, and this report adopts it. The build order already lives in `docs/superpowers/plans/2026-12-01-seabite-v1.md`. The code for the capabilities that Stages 5 and 7 called "missing" already exists. A check during consolidation found all of these files under `app/src/app/`, most with a `.spec.ts`:

* `data/backup.ts`, `data/drive.ts`
* `data/alerts.ts`, `score/alerts.ts`
* `score/learn.ts`, `data/sessions.ts`
* `data/feedback.ts`
* `data/offline-maps.ts`, `data/static-data.ts`
* `score/safety.ts`

Only the file names were checked, not the contents. A rewritten roadmap would be a second build plan next to the v1 plan. That breaks the "one obvious place" rule in `CLAUDE.md` and gives a solo developer more to maintain.

**Severity breakdown after consolidation:** 1 Blocker, 3 Major, 3 Nit. 39 of the 57 raw findings are moot once the file is retired, or were rejected.

## Prioritized Action Items

### 🔴 B1. Replace the roadmap with a "superseded" stub

* **Affected lines:** 1–92 (whole file). Main areas: line 3 (preamble), §1 lines 5–14 (releases), §2 lines 16–71 (M0–M7), §3 lines 73–81 (acceptance), §4 lines 83–92 (open questions).
* **Problem:** Almost all of the content is either cancelled or already done elsewhere:
  * Server work: E0-3, E0-7, E1-2, E1-6, E2-5, M4–M7, Q6.
  * Removed features: v0.2 Sync, v0.3 Coach, v0.4 Community, inbox and messages, calls.
  * Wrong stack: Turborepo, `packages/*`, MUI wrappers, Storybook, provider adapters.
  * Wrong languages: 4 catalogs, `tn`, Arabizi, Derja.
  * Wrong platforms: iOS, and F-Droid in v1.0.
  * Field-reviewer gates that can never close: E1-7, E2-4, Q4.
  * An acceptance checklist written for the removed server: items 2, 5 and 6.

  `spec/README.md` line 36 still sends readers here for the build order.
* **Action:** Overwrite `spec/12-roadmap.md` with a stub of about 15–25 lines that contains:
  1. A notice at the top: "Superseded 2026-12-01. This file no longer plans the build."
  2. Markdown links to `CLAUDE.md` (decisions), `docs/superpowers/plans/2026-12-01-seabite-v1.md` (build order), `docs/superpowers/plans/2026-12-04-simple-ui.md`, and the v1 design doc already linked from `spec/README.md` line 3.
  3. A short "After v1" list (see M2).
  4. The remaining open questions (see M3).

  Do not carry over epics, sizes, milestones, screen or decision IDs, or the §3 checklist. If an acceptance list is wanted, link to the v1 plan's Review Focus and Task 33.

  Deleting the file is also acceptable, provided M1 is done in the same change.

### 🟡 M1. Fix the links that send readers to the roadmap

* **Affected lines:** outside the target, in `spec/README.md` line 29 (index row) and line 36 ("then [12](12-roadmap.md) for the build order"), and `spec/08-oss-project.md` line 3 ("the delivery plan in [12](12-roadmap.md)").
* **Problem:** New readers are sent to an obsolete build order. README line 36 also still says "AGPL-3.0 backend, self-hostable defaults".
* **Action:**
  * README line 36: point the build order to the v1 plan and `CLAUDE.md`, and remove the backend wording.
  * README line 29: describe file 12 as "Superseded; links to the v1 plan".
  * 08 line 3: point "delivery plan" to the v1 plan.

  **Correction to Stage 8:** the superseded banner that Stage 8 said was missing already exists at `spec/README.md` line 3. It already lists file 12. No new banner is needed.

### 🟡 M2. Record decided capabilities as covered, and list only real post-v1 work

* **Affected lines:** §1 lines 13–14 (v1.0 and v1.x rows), line 67 (alerts with pg_cron), line 14 ("Fishing sessions" deferred).
* **Problem:** Stages 5 and 7 asked for new epics for backup, alerts, learning Phase A, sessions, "Suggest a correction", offline data, safety limits and the PWA. Each one maps to an existing v1-plan task and an existing file:

  | Capability | Task | File |
  | --- | --- | --- |
  | Safety limits | 9 | `score/safety.ts` |
  | Suggest a correction | 22 | `data/feedback.ts` |
  | Offline maps | 23 | `data/offline-maps.ts` |
  | Sessions | 26 | `data/sessions.ts` |
  | Learning Phase A | 28 | `score/learn.ts` |
  | Backup file export/import | 29 | `data/backup.ts` |
  | Drive backup | 30 | `data/drive.ts` |
  | Alerts | 31 | `data/alerts.ts`, `score/alerts.ts` |
  | PWA | 33 | not checked |

  New epics for these would duplicate the v1 plan.
* **Action:** Create no new epics. In the stub's "After v1" list, put only these three items:
  * F-Droid build;
  * learning Phase B (Google Form and weekly refit);
  * run-up safety physics (14 §5.1).

  Separately, confirm that the PWA build (Task 33) exists. No stage checked it.

### 🟡 M3. Shrink the open questions to Q1, Q3 and Q5

* **Affected lines:** §4 lines 83–92.
* **Problem:** Q4 (field reviewers) and Q6 (hosting budget and owner of the public instance) are moot. Q2 (EUSeaMap habitat) is a spec 14 question. Q6 also pointed at the wrong milestone (comprehension finding 4), which no longer matters once Q6 is gone.
* **Action:** Keep only these questions in the stub:
  * Q1: written confirmation from Open-Meteo for non-commercial use;
  * Q3: geometry of protected marine areas, seasonal bans and minimum catch sizes;
  * Q5: trademark check.

  Give each one a "blocks" link to a v1-plan task, or to "store listing". Move Q2 to spec 14 if it still matters. Add a new question only if the code has not already answered it (see N1).

### 🟢 N1. Optional: up to 3 one-line risk notes in the stub, each confirmed against the code first

* **Affected lines:** stub only. These replace the old §4 Blocks column and the proposals for line 79 (§3 item 5) and lines 34–35 (E1-1, E1-2).
* **Problem:** The server-free design has real but unmeasured risks:
  * Open-Meteo per-IP quota when many phones share one carrier IP (CGNAT);
  * CORS headers and the 100 MB per-file limit on GitHub Pages and Releases for PMTiles;
  * Google OAuth verification for the `drive.appdata` scope.

  `data/offline-maps.ts` and `data/drive.ts` may already answer the second and third.
* **Action:** If the stub keeps a risk list, use at most 3 lines, each linking to where the risk is handled. Example: "Watch for HTTP 429 in the field; the v1 plan caps each place refresh at 8 requests." Do not add the scheduled forecast-snapshot Action or the Open-Meteo monitoring Action (see Conflict 3).

### 🟢 N2. Check that the safety tests cover every fixed limit at its boundary

* **Affected lines:** outside the target, `app/src/app/score/safety.spec.ts`. In the roadmap the issue appeared at line 38 (E1-5 cites 10 §3) and line 77 (§3 item 3 tests gusts only). Those lines go away with B1.
* **Problem:** The roadmap tested only "gusts 50 km/h". Nobody has checked whether the existing test covers all the limits in `CLAUDE.md`.
* **Action:** Confirm that `safety.spec.ts` has fixtures for each of these cases, and add any that are missing:
  * gusts 45 and 46 km/h;
  * waves 1.0 m with a period of 10 s, and 1.0 m with a period of 9 s;
  * waves 1.8 m on rocks or jetties, against 1.8 m on another structure;
  * waves 2.5 m anywhere;
  * thunderstorm.

  This is a follow-up task in the code. It is not part of the roadmap edit.

### 🟢 N3. Optional: a raw-hex check in the app CI

* **Affected lines:** outside the target. In the roadmap the issue appeared at line 25 (E0-4, "M3 tokens from the seed").
* **Problem:** `CLAUDE.md` says to use design roles and never raw hex. Generating tokens from a seed would create a second source of truth, but that problem disappears once E0-4 is deleted.
* **Action:** If enforcement is wanted, add a lint rule that rejects hex colours in `app/src/app/**` in `.github/workflows/app.yml`. Do not mention it in the roadmap stub.

## Conflicts Between Stages and Resolution

1. **Rewrite or retire.** Stage 5 (findings 1, 2, 5, 6) and Stage 7 (B1–B6, M3, M4, M9) recommended a full rewrite with new epics, tables and sections. Stage 8 (finding 1) recommended retirement. **Resolved in favour of retiring.** The v1 plan already exists, and consolidation confirmed by file name that the "missing" capability files exist. A rewrite would create two build plans.
2. **Critic B6, the feature-spec process sections.** The critic applied the feature-spec standard and asked for Alternatives, Risks and Mitigations with an owner column, and Problem and Goals. Stage 8 (finding 3) rejected this. **Rejected.** This is a delivery plan with one developer. Goals and non-goals are already in the `CLAUDE.md` decision table, and so is the reason for choosing Angular over React Native. The only part kept is the optional, capped risk note in N1.
3. **Speculative infrastructure from Stage 5.** Findings 9–11 proposed these:
   * a forecast snapshot on Pages every 6 hours;
   * an Open-Meteo monitoring Action;
   * splitting PMTiles by zoom;
   * a low-zoom basemap bundled in the APK;
   * shrinking learning toward the global prior.

   Stage 8 (finding 5) called these YAGNI. **Rejected for the roadmap.** The snapshot Action is a batch server under another name. The tile and learning details belong to `offline-maps.ts` and spec 14. The underlying quota concern survives only as one risk line (N1).
4. **Fonts.** Stage 5 (finding 8) and critic B3 treated "Roboto Flex" as a contradiction. Stage 8 (finding 8) said it is not. **Not a contradiction.** Roboto Flex is in the Roboto family, and the v1 plan uses it. The real E0-4 problems were MUI, the wrappers, Storybook and seed tokens, and they disappear with B1.
5. **Missing capabilities.** Stage 5 (finding 6) and critic M4 and M5 said backup, alerts, learning, corrections and safety were missing. Stage 8 (finding 6) said they exist. **Stage 8 is correct.** All named files exist, and consolidation checked this with a glob. Their contents and the PWA were not checked.
6. **The README banner.** Stage 8 (finding 2) said the banner from v1 plan Task 1 does not exist. **Stage 8 is wrong on this point.** `spec/README.md` line 3 has it, and it lists file 12. Lines 29 and 36 and `spec/08-oss-project.md` line 3 still need fixing (M1).
7. **Severity disagreements inside Stage 7.** These were critic M1 (Blocker or Major), B4 (Blocker or Major) and M8 (Major or Nit). **Moot.** These findings close with B1.
8. **Where D-OSS IDs are defined.** The structural reviewer said spec 08. The style reviewer could not find them. **Spec 08 is correct:** `spec/08-oss-project.md` line 136 defines D-OSS-2. The question is moot because the stub carries no IDs.

## Traceability Matrix

Legend:
* **Moot:** the finding is closed because B1 removes the text it targets.
* **Rejected:** see the Conflicts section.

### Stage 5: `zoom_out_report.md`

| Raw finding | Consolidated item | Note |
| --- | --- | --- |
| ZO-1 Superseded server/accounts/AI architecture | B1 | Diagnosis adopted; rewrite recommendation replaced by retirement (Conflict 1) |
| ZO-2 v1 scope, platforms, languages | B1, M2 | The v1.x list becomes the stub's "After v1" list |
| ZO-3 Acceptance checklist encodes removed architecture | Moot (B1) | Link to the v1 plan's Review Focus instead |
| ZO-4 Field-review quality gates | Moot (B1) | Label and correction flow exist (`data/feedback.ts`) |
| ZO-5 Duplicates existing repo work | B1 | Basis for retiring the file |
| ZO-6 Required v1 capabilities missing | M2 | False: covered by existing tasks and code (Conflict 5) |
| ZO-7 Score/safety references, fixed limits | N2 | Roadmap part moot; test coverage check kept |
| ZO-8 Stack, monorepo, wrappers | Moot (B1) | Font part rejected (Conflict 4) |
| ZO-9 Open-Meteo load, CGNAT | N1 | Snapshot Action rejected (Conflict 3) |
| ZO-10 Offline tiers, hosting limits | N1 | Tier split moot; CORS and size limits kept as an optional risk line |
| ZO-11 Live-data failure handling | Rejected (Conflict 3), N1 | Only "watch for HTTP 429" survives |
| ZO-12 Stale open questions | M3 | |
| ZO-13 Server-era sizing | Moot (B1) | |

### Stage 6: `comprehension_report.md`

| Raw finding | Consolidated item | Note |
| --- | --- | --- |
| C-1 Durations vs sizes | Moot (B1) | |
| C-2 "M3" ambiguity | Moot (B1) | |
| C-3 v0.1 exit criteria incomplete | Moot (B1) | |
| C-4 Hosting question blocks the wrong milestone | M3 | Q6 dropped |
| C-5 IDs without a key | Moot (B1) | The stub carries no IDs |
| C-6 Cross-references not links | B1 | The stub uses Markdown links |
| C-7 Language set never named | Moot (B1) | |
| C-8 Feature names unexplained | Moot (B1) | |
| C-9 "Tokens from the seed" | Moot (B1), N3 | |
| C-10 Build terms, CI platform | Moot (B1) | CI is GitHub Actions (`CLAUDE.md`) |
| C-11 Fixtures and sources vague | Moot (B1) | |
| C-12 "Fishing sessions" unexplained | Moot (B1), M2 | Sessions exist (`data/sessions.ts`) |

### Stage 7: `critic_report.md`

| Raw finding | Consolidated item | Note |
| --- | --- | --- |
| B1 Backend assumed | B1 | |
| B2 Removed features still planned | B1 | Banner already exists at README line 3; the stub carries its own notice |
| B3 Stack contradicts requirements | Moot (B1) | Font part rejected (Conflict 4) |
| B4 4 catalogs, Derja | Moot (B1) | |
| B5 v0.1 acceptance contradicts architecture | Moot (B1) | The v1 plan already caps requests (8 per refresh) |
| B6 Missing standard sections | Rejected (Conflict 2) | Only N1's optional risk notes remain |
| M1 Field reviewers, verified spots | Moot (B1) | |
| M2 Durations vs sizes | Moot (B1) | |
| M3 M3–M7 lack IDs and exit criteria | Moot (B1) | |
| M4 Decided features lack epics | M2 | False: covered (Conflict 5) |
| M5 Score/safety references | N2 | Roadmap part moot |
| M6 Platform scope wrong | Moot (B1), M2 | F-Droid goes to the "After v1" list |
| M7 Stale open questions | M3 | |
| M8 IDs not defined or linked | Moot (B1) | Location disagreement settled (Conflict 8) |
| M9 Vague "Done when" criteria | Moot (B1) | |
| M10 Wrong design system source | Moot (B1), N3 | |
| N1 Heading pattern | Moot (B1) | |
| N2 Release table formatting | Moot (B1) | |
| N3 Blocks column, pandoc escapes | Moot (B1) | |
| N4 No v1.0 checklist | Rejected | Duplicates v1-plan Review Focus and Task 33 |
| N5 Vague wording | Moot (B1) | |
| N6 Misleading opening note | B1 | The stub notice replaces it |
| N7 Offline scope in v0.1 unclear | Moot (B1) | Owned by `data/offline-maps.ts` and `data/static-data.ts` |
| N8 Server-only metrics | Moot (B1) | |

### Stage 8: `intermediate_zoom_out_report.md`

| Raw finding | Consolidated item | Note |
| --- | --- | --- |
| IZO-1 Retire, do not rewrite | B1 | Adopted |
| IZO-2 Inbound links | M1 | Corrected: the banner exists (Conflict 6) |
| IZO-3 Reject critic B6 | Conflict 2 | Adopted |
| IZO-4 Polishing deletable content | Moot findings above | Adopted |
| IZO-5 Speculative infrastructure | Conflict 3, N1 | Adopted |
| IZO-6 "Missing capability" findings false | M2 | Adopted; file names confirmed |
| IZO-7 Shrink open questions | M3 | Adopted |
| IZO-8 Font false positive | Conflict 4 | Adopted |

## Not Verified

* The contents of the app files. Only their names were checked.
* Whether a PWA build exists (v1 plan Task 33).
* Whether `safety.spec.ts` covers the boundary cases listed in N2.
* Whether `drive.ts` and `offline-maps.ts` already resolve the OAuth and CORS risks in N1.
