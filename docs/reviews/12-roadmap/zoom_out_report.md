# Goldfish Review Report — Stage 5 (Initial Zoom Out Review)

**Target:** `spec/12-roadmap.md` (full file)
**Context given to reviewers:** `CLAUDE.md` (decisions of 2026-12-01, which win over older specs), `spec/05-rewrite-spec.md`

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `egm-zoom-out` | completed |
| `egm-inventive-catalyst` (Mode: REVIEW) | completed |

## Failed Reviewers

None.

## Verdict

**FAIL. The roadmap needs a rewrite, not a patch.** Both reviewers say the roadmap still plans the product as it was before 2026-12-01: a Supabase server, accounts, AI, community, iOS and 4 languages. About 5 of its 8 milestones (M4–M7 and most of M0) are work that CLAUDE.md has cancelled. Some v1 decisions are missing from it altogether: backup, on-device alerts, Phase A learning, "Suggest a correction" and the fixed safety limits. `spec/README.md:36` still tells new readers to use this file for the build order.

The inventive catalyst found **false compromises**: the server-proxy rule, field review as the quality gate, accounts for backup, server-side alerts, and the offline tiers. CLAUDE.md already resolves each of them, but the roadmap still carries them. The catalyst also raised new risks that the server-free model creates: Open-Meteo quota under CGNAT, GitHub hosting limits and CORS, and live-data failures that nobody sees.

**Severity breakdown:** 2 Blocker, 9 Major, 2 Nit.

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. Roadmap is built on the superseded server/accounts/AI/community architecture - Severity: Blocker
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Affected Scope:** line 3 (preamble, which anchors the plan to 05 §4); §1 table lines 9–14; E0-1, E0-3, E0-7 (lines 22, 24, 28); E1-2, E1-6 (lines 35, 39); E2-5 (line 50); M4–M7 (lines 57–71); Q6 (line 92).
* **Discrepancy Description:** The roadmap plans these items:
  * Supabase, pgTAP and `deploy/compose`.
  * A server-side ingester with `GET /conditions`, `/forecast` and `/spots/nearby`.
  * pnpm + Turborepo, and MUI/React-era `packages/ui`.
  * v0.2 Sync, v0.3 Coach and v0.4 Community.
  * Messaging and voice notes in v1.0.

  CLAUDE.md says: no server, no accounts, Angular + Capacitor + Angular Material, the phone fetches Open-Meteo directly, and the score is computed on the device. Community, chat, calls, the AI coach, fish ID and the admin app are all removed. The catalyst traces the root cause to the false compromise in 05 §0.4 / principle 4: "clients never call public APIs, so we need a server to proxy and cache."
* **Rationale & Recommendation:** Restructure into two tracks:
  * **Build-time track:** GitHub Actions builds spots, species, tiles and percentiles, and publishes them as versioned static files on Pages/Releases.
  * **Run-time track:** the device fetches Open-Meteo and computes the score from `spec/14-score-model.md`.

  Delete M4–M7, v0.2–v0.4, and every Supabase, endpoint and compose item. Replace them with "data build workflow", "data bundle download and versioning" and "on-device forecast fetch and cache".

  Secondary liabilities of the static model:
  * Data is only as fresh as the last build.
  * GitHub Actions cron can run late, and GitHub disables it after 60 days with no repo activity.
  * Every device becomes an Open-Meteo client (see finding 9).

### 2. v1 scope, platforms and languages contradict the decision table - Severity: Blocker
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Affected Scope:** §1 lines 13–14; M7 line 71; E0-5 (line 26); APNs (line 67); App Store labels (line 71).
* **Discrepancy Description:** The roadmap does not match CLAUDE.md in five places:

  | Item | Roadmap | CLAUDE.md |
  | --- | --- | --- |
  | F-Droid build | In v1.0 | After launch |
  | Inbox, messages, voice notes | In v1.0 | Removed |
  | iOS (APNs, App Store labels) | Planned | No iPhone app |
  | v1.x Arabizi locale, 4 catalogs | Planned | No Derja: en/fr/ar only |
  | v1.x "calls (if kept)" | Planned | Removed |

  Because the v1 objective is wrong, every exit criterion measures against the wrong target.
* **Rationale & Recommendation:** Rewrite §1:
  * v0.1: offline conditions, spots and the local log.
  * v0.2: backup and alerts.
  * v1.0: Play Store Android + PWA.
  * v1.x: F-Droid, learning Phase B (Google Form + weekly refit), run-up physics (14 §5.1).

  Drop calls, Arabizi, community and boat mode unless they are re-decided. Keep the play/foss flavour seam (E0-6) only if Google Drive needs isolating. Otherwise defer it.

### 3. Acceptance checklist encodes the removed architecture - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Affected Scope:** §3 items 2, 5, 6 (lines 76, 79, 80).
* **Discrepancy Description:**
  * Item 2 says "server and device give identical results", but there is no server.
  * Item 5 forbids any device call to a third-party API except the instance's tile host. This directly contradicts device-side Open-Meteo fetching, and the "instance" no longer exists.
  * Item 6 requires "All 4 languages" and "ar/tn" mirroring.
* **Rationale & Recommendation:**
  * Item 2: the device score matches the spec-14 golden fixtures.
  * Item 5: the device calls only Open-Meteo and the project's GitHub Pages/Releases host, with no account.
  * Item 6: en/fr/ar complete, with Arabic mirrored.
  * Add checks for the "From open data — not checked on site" label and the Open-Meteo CC BY attribution.

  Items 1, 3, 4 and 7 still hold.

### 4. Quality gates need human field review that a solo developer cannot get - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Affected Scope:** E0-5 (line 26), E1-7 (line 40), E2-4 (lines 48–49), Q4 (line 90).
* **Discrepancy Description:** The roadmap requires native-speaker-checked names, at least 150 spots verified with local anglers (E2-4, size L, gated on `verification='verified'`), and 3–5 angler reviewers. CLAUDE.md says: solo developer, no field reviewers, open-data spots labelled as not checked, and corrections arrive through GitHub issues. E2-4 can never close. This is a false compromise: it assumes data can only be trusted after people review it.
* **Rationale & Recommendation:** Make honest provenance labelling the quality mechanism, and use "Suggest a correction" (a pre-filled issue, then a PR) as the review loop. The E2-1 pipeline diff report becomes the evidence in each PR. Delete E2-4 and Q4. Change E1-7's exit criterion to "every species name cited to a source".

  Secondary liabilities:
  * The launch data is unverified, so the label must be prominent.
  * One person triages every issue, so add an issue template and CI validation.

### 5. Duplicates work that already exists in the repo - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** E0-2 (line 23), E0-4 (line 25), E1-1 (line 34), E2-1/E2-3 (lines 46, 48), E2-2/E2-6 (lines 47, 51).
* **Discrepancy Description:** The roadmap plans these as new work, but they already exist:
  * `.github/workflows/app.yml` already lints, tests, checks i18n and builds `assemblePlayDebug assembleFossDebug`.
  * `spots.yml` + `data/spots/build_spots.py` builds the spot dataset.
  * `tiles.yml` + `data/tiles/build_tiles.sh` builds `tunisia-base.pmtiles` and `tunisia-depth.pmtiles`.
  * `percentiles.yml` builds `cells.json` and `percentiles.json`.
  * `design/tokens.json` and `design/theme.css` are the mandated UI reference, but E0-4 would regenerate tokens "from the seed".

  The roadmap has no status column, so a reader cannot tell what is done. There is also a competing build order in `docs/superpowers/plans/2026-12-01-seabite-v1.md`. The reviewer found that file but did not read it.
* **Rationale & Recommendation:** Either mark each item done or remaining, or shrink the roadmap to a short release map that points to the 2026-12-01 v1 plan as the single source of the build order. E0-4 should use `design/` as it is, not regenerate tokens.

### 6. Required v1 capabilities are missing - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Affected Scope:** whole document; v0.2 (line 10); M4 (line 59); v0.4 (line 12); M6 (line 67); v1.x (line 14).
* **Discrepancy Description:** No milestone covers any of these:
  * **Backup:** `drive.appdata` backup, Android Auto Backup, and file export/import for F-Droid and PWA. The roadmap instead assumes the false compromise that durable data needs an account and a server (v0.2 Sync, M4).
  * **Alerts:** on-device background checks with local notifications, and the PWA's stated "no reliable background alerts". The roadmap puts alerts on the server instead: pg_cron, plus FCM, UnifiedPush, APNs and Web Push.
  * **Learning:** Phase A, where each phone learns from its owner's sessions, at launch. The roadmap defers sessions to v1.x.
  * **Percentiles:** the star-percentile build Action.
  * **Corrections:** "Suggest a correction" as a pre-filled GitHub issue.
  * **Safety:** the fixed safety limits.
* **Rationale & Recommendation:** Add one epic for each item, each with a "done when":
  * **Backup:** Drive appdata backup, Auto Backup rules for settings, and file export/import. Remove M4.

    Liabilities: Google OAuth consent-screen verification; token-expiry edge cases; a separate code path for the FOSS flavour; restore conflicts resolved without a server (last-writer-wins on the record UUID).
  * **Alerts:** invert the design. The device runs an inexact periodic background task, scores, and notifies locally. It needs no exact alarms and no push stack. State "no background alerts" plainly in the PWA.

    Liabilities: OEM battery killers delay checks, timing is approximate, and each check adds Open-Meteo load.
  * **Learning:** add an epic for the Phase A per-device fit. Shrink it toward the global prior to avoid overfitting on a few sessions. Phase B goes to v1.x.
  * **Safety:** add boundary fixtures (see finding 7).

### 7. Score and safety references point to the wrong spec and miss the fixed limits - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Affected Scope:** E1-5 (line 38); §3 items 2–3 (lines 76–77).
* **Discrepancy Description:** E1-5 cites 10 §3, but the score model is `spec/14-score-model.md`. The danger fixture tests only "gusts 50 km/h". It does not test the wave, period and structure limits that CLAUDE.md fixes.
* **Rationale & Recommendation:** Point E1-5 at spec 14. Base the safety acceptance on the CLAUDE.md limits, with boundary fixtures:
  * gusts 45 and 46 km/h;
  * waves 1.0 m with period ≥ 10 s;
  * waves 1.8 m on rocks or jetties;
  * waves 2.5 m anywhere;
  * thunderstorm.

### 8. Stack, monorepo and wrappers break the stack decision and the "simple, readable code" rule - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Affected Scope:** E0-1 (Turborepo monorepo and REUSE, line 22); E0-4 (MUI theme, Roboto Flex, M3 wrappers and Storybook in `packages/ui`, line 25); E1-2 ("Copernicus fallback stub"); E1-6 (caching with a p95 target); M5 `packages/providers` adapters (line 63); M6 (four push transports).
* **Discrepancy Description:** CLAUDE.md chose Angular Material (M3) with `design/` roles, and the fonts Roboto and Noto Sans Arabic. It forbids adapter, provider and factory layers and "abstraction for later", and requires one folder per screen. Wrapping Material components, a multi-package monorepo for one app, and a fallback stub are all speculative layers.
* **Rationale & Recommendation:** Build one Angular app with a folder per screen. Keep the score and astro logic as plain modules inside it. E0-4 becomes "wire `design/theme.css` into Angular Material, plus an RTL check". Remove Turborepo, `packages/*`, Storybook, the wrappers, the fallback stub and M5. The app and the Python/GDAL build scripts will duplicate a little code. CLAUDE.md accepts that.

### 9. Device-side Open-Meteo load is not examined (rate limit and CGNAT) - Severity: Major
* **Reviewer Lens:** `egm-inventive-catalyst`
* **Affected Scope:** §3 item 5 (line 79); E1-1, E1-2 (lines 34–35); Q1 (line 87).
* **Discrepancy Description:** Plan 05 batched calls on the server: about 2,000 a day, whatever the number of users. With device-side fetching, request volume grows with users. Tunisian mobile carriers commonly use CGNAT, so many users can share one public IP and its per-IP free-tier quota. No roadmap item covers this.
* **Rationale & Recommendation:**
  * Snap each request to the E1-1 forecast-cell grid.
  * Batch all saved spots into one multi-coordinate call.
  * Refresh only after a model update, not on every app open.
  * Use stale-while-revalidate with age labels.
  * Optional fallback, still with no server: a scheduled Action publishes a coarse deterministic snapshot of the roughly 250 cells to Pages every 6 h.

  Snapshot liabilities:
  * It can be up to 6 h stale and has no ensembles.
  * Pages has deploy limits, and committed snapshots grow the repo.
  * Publishing the snapshot counts as redistribution, so it needs CC BY attribution. The Q1 licence check still applies.

### 10. Offline split into "saved spots" and "region packs" for a single country; hosting limits unverified - Severity: Major
* **Reviewer Lens:** `egm-inventive-catalyst`
* **Affected Scope:** v0.1 and v1.0 rows (lines 9, 13); M7 S-24 (line 71); E2-6.
* **Discrepancy Description:** The offline tiers come from a multi-region server design. This is a false compromise for an app that covers Tunisia only. The roadmap also misses hosting constraints:
  * GitHub Release assets likely do not send CORS headers, so the PWA may not be able to fetch them.
  * Pages has a 100 MB per-file limit and a 1 GB soft limit per site.
* **Rationale & Recommendation:**
  * From v0.1, ship one versioned Tunisia data bundle: spots, species and percentiles.
  * Add one optional Tunisia PMTiles download (base map plus bathymetry), with a Wi-Fi prompt and resumable download.
  * Bundle a low-zoom basemap in the APK, within N-PERF-2's 15 MB.
  * Drop "region packs" as a separate milestone.
  * Check the CORS and size limits before E2-6. The PMTiles file may need splitting by zoom range.

### 11. Live-data failure handling has no mitigation now the server is gone - Severity: Major
* **Reviewer Lens:** `egm-inventive-catalyst`
* **Affected Scope:** E1-2 (line 35): "Copernicus fallback stub" and "freshness metric exposed".
* **Discrepancy Description:** Both items are server-side fallback and observability, and nothing replaces them. An outage or throttling becomes a failure on each device that nobody sees.
* **Rationale & Recommendation:**
  * Treat HTTP 429 or any error as a backoff signal: retry with exponential backoff and serve the cached forecast with its age.
  * Fall back to the static snapshot from finding 9.
  * Optionally, a scheduled Action checks Tunisian cells on Open-Meteo and opens an issue when they fail. This is free monitoring, but hourly at best.

### 12. Open questions are stale - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Affected Scope:** §4 (lines 83–92).
* **Discrepancy Description:**
  * Q4 (reviewers) and Q6 (hosting budget and owner of the public instance) are moot.
  * Q1 now blocks the device fetch, not E1-2.
  * Q2 (EUSeaMap habitat) matters only if habitat stays in the static score.
  * Q3 and Q5 (trademark) still matter.
* **Rationale & Recommendation:** Keep Q1, Q3 and Q5, re-point Q1's "Blocks" to the new epics, and re-check Q2. Add three questions:
  * Open-Meteo per-IP and CGNAT quota behaviour.
  * GitHub Pages/Releases CORS and size limits.
  * Google OAuth verification for the `drive.appdata` scope on Play.

### 13. Sizing assumes a server-era team backlog - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out`, `egm-inventive-catalyst`
* **Affected Scope:** line 3; milestone durations (about 31 weeks across M0–M7).
* **Discrepancy Description:** The sizes measure removed server work. They also assume parallel tracks ("M2 can overlap M1"), which a solo developer cannot run.
* **Rationale & Recommendation:** After the rewrite, give one linear order with re-estimated sizes, and drop the parallelism claims.

## What still holds

* M0: CI, i18n key lint and RTL checks.
* As on-device logic: E1-1, E1-3 and E1-4 (cells, astro, tide).
* As build Actions: E2-1–E2-3 and E2-6 (pipeline, bathymetry, static score, base map). Several of these already exist (see finding 5).
* §3 acceptance items 1, 3, 4 and 7. Item 3's 50 km/h fixture is consistent with the gusts > 45 km/h limit.
