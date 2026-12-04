# Goldfish Review Report: Stage 8 Intermediate Zoom Out

**Target:** `spec/09-product-spec.md` (lines 1-373, full file)

**Verdict:** FAIL

The target has not changed since Stage 5. Every finding in `zoom_out_report.md` is still open. The earlier stages raised about 70 findings. Many of them polish sections that should be deleted, and several push the spec toward more scope.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `zoom-out` | completed |

Severity breakdown: 1 Blocker, 8 Major, 4 Nit.

## Prioritized Findings (Blockers -> Major -> Nits)

### Z1. All Stage 5 findings are unresolved, including the 3 Blockers - Severity: Blocker
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** whole file
* **Discrepancy Description:** These findings from `zoom_out_report.md` are still open:
  * #1: removed features still fill the IA and about 14 screens, plus the §5 admin app.
  * #2: every "Data:" line assumes a server.
  * #3: the guest/account/sync split.
  * #4 to #16 are also open. The worst are #6 (no session logging), #9 (Derja) and #11 (v1 scope).
* **Rationale & Recommendation:** Act on zoom_out #4 first: decide whether the simple check-and-go UI spec replaces §2 and §4.
  * If it does, cut 09 down to §1, §6, §7 and §8. Then apply only the critic findings that touch those sections.
  * If it does not, delete everything CLAUDE.md removed before you apply any Stage 6 or Stage 7 polish.

### Z2. About half the Stage 6 and Stage 7 findings target content that should be deleted - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** comprehension #5, #11, #12; critic M2 (line 117), M16, N2 (line 216), N9 (lines 209, 258), part of M3, M6, N7, N11, N12
* **Discrepancy Description:** These findings fix wording, typos, structure and details in sections that should be removed:
  * the coach screens;
  * the community screens;
  * S-24 region packs;
  * the satellite layer;
  * the old server endpoints.

  If you apply them before the cut, the effort is wasted. The fixes also make doomed sections look maintained.
* **Rationale & Recommendation:** Mark these findings "moot after deletion". Delete first. Then re-run the critic only on what is left.

### Z3. Critic B5 asks for five new top-level sections - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** critic B5 (document structure)
* **Discrepancy Description:** B5 asks for these new H2 sections:
  * Problem & users;
  * Goals / Non-goals;
  * Architecture;
  * Alternatives considered;
  * Risks.

  This is a screen spec for one developer. These sections make the document longer when it needs to get shorter. The CLAUDE.md decision table already records most of these decisions with their reasons. Copying them into 09 makes a second source of truth that will drift.
* **Rationale & Recommendation:** Add only two short items:
  * a Status / Non-goals line that points to the CLAUDE.md "Removed" list;
  * a "Data sources" section of about 5 lines: Open-Meteo, the static bundle, and on-device computation.

  Keep alternatives and risks in CLAUDE.md, or as one-line notes next to the decision they explain.

### Z4. Earlier stages, Stage 5 included, prescribed new mechanisms beyond what v1 needs - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** zoom_out #2, #5, #6, #7; critic M8, M9, M13, N7
* **Discrepancy Description:** These additions are speculative or heavier than needed:
  * **zoom_out #7** adds a "next good window" card and a `.ics` export for the PWA. Both are new features. The simplest honest answer is to state that the PWA has no alerts.
  * **zoom_out #2** adds a separate coastal gazetteer. The bundled spot list and the S-02 governorate list (line 75) already cover place search.
  * **zoom_out #2** also adds `min_app_version` in `config.json`. Play handles updates, so this is speculative for v1.
  * **zoom_out #6** closes a session automatically when the user leaves the area. That needs location monitoring, which works against the no-background-location rule at line 373. A timeout and a manual "End" button are enough.
  * **zoom_out #5** caches percentiles per cell and per run. This optimises before anything is measured. The p10-p90 band also adds chart work.
  * **critic M8** adds a backup conflict rule. There is one user, so "restore replaces local data" is enough.
  * **critic M9** adds a placeholder opt-in screen for Phase B. CLAUDE.md puts Phase B "later", so v1 does not need it.
  * **critic M13** analyses carrier NAT. This is too much detail for this spec.
  * **critic N7** adds App Links with `assetlinks.json`. Deep links are not needed in v1 (see Z10).
* **Rationale & Recommendation:** Keep only these:
  * session start and stop, with zero-catch sessions;
  * a simple per-cell cache that shows the age of the data;
  * batched Open-Meteo calls;
  * restore that replaces local data.

  Drop the rest, or mark it "later".

### Z5. Stages conflict on S-24, the satellite layer and S-25 - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** lines 126, 154-158, 160-168; zoom_out #11 vs critic N11, N12
* **Discrepancy Description:** The stages pull in opposite directions:
  * zoom_out #11 says to cut the region packs, the satellite layer and Point & find.
  * Critic N11 adds detail to the packs: sizes, checksums and resumable downloads.
  * Critic N12 asks for the satellite sources to be named.

  A rewrite that follows both adds detail to features it should drop.
* **Rationale & Recommendation:** Decide to cut first:
  * use one PMTiles file for all of Tunisia;
  * drop the satellite layer;
  * drop S-25.

  Then close N11 and N12 as moot.

### Z6. Colouring every map marker by today's stars means forecasting every spot - Severity: Major (missed by all stages)
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 127 (map markers coloured by stars), line 128 (peek card stars), line 137 (sort by score), line 101
* **Discrepancy Description:** Spec 05 targets up to 1,500 spots. To colour every marker at country zoom, the phone must fetch forecasts for hundreds of 0.1° cells. The batching from zoom_out #2 and critic M13 reduces the number of requests, but the number of cells is still too large. Two risks follow:
  * it breaks the Open-Meteo free tier;
  * it breaks N-PERF-4, which allows at most 5 requests per screen.
* **Rationale & Recommendation:** Show neutral markers on the map. Compute stars only for:
  * saved spots;
  * the top N spots inside the chosen radius, with a fixed cap on the number of cells.

  Ranking belongs in the list view (S-21).

### Z7. Separate navigation stacks per tab are heavy in Angular - Severity: Major (missed)
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 44
* **Discrepancy Description:** Line 44 says: "Each tab keeps its own navigation stack. Inactive tabs are unmounted except for their query cache." This was written for React with TanStack. The Angular router keeps one history. Per-tab stacks need custom route-reuse strategies or Ionic tabs. Hard requirement 1 in CLAUDE.md forbids that kind of extra layer, and the reduced IA does not need it.
* **Rationale & Recommendation:** Use one router history. The Android back button works in this order:
  1. Close the open sheet or dialog.
  2. Go back one route.
  3. Go to Today.
  4. Exit the app.

### Z8. Condition alerts are a small rules engine - Severity: Major (missed)
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 279 (S-71), line 267 (alert toggle on saved spots), line 121
* **Discrepancy Description:** One alert can combine six filters:
  * days of the week;
  * a time window;
  * minimum stars;
  * a species;
  * maximum wind;
  * maximum waves.

  A user can have up to 10 alerts. The background job runs on the device and its timing is approximate. Even so, the alerts need a configuration UI, storage and matching logic. Each extra filter adds Open-Meteo calls and more states to test. The safety gate already covers the wind and wave limits, so those filters are redundant. zoom_out #5 covered only the stars-or-score question.
* **Rationale & Recommendation:** A v1 alert is a saved spot plus a minimum number of stars. Dangerous hours never trigger an alert. The alert toggle lives on the saved spot, and there is no separate alert editor.

### Z9. Content needs curators the project does not have - Severity: Major (missed)
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** lines 100, 145, 183, 190, 340, 355
* **Discrepancy Description:** The spec asks for content that a solo developer cannot maintain:
  * a species sheet with a photo or illustration, legal minimum size, baits and techniques (line 100);
  * search by local synonyms (line 183);
  * a bait catalogue (line 190);
  * custom CC BY-SA fish illustrations (line 340);
  * contributed or commissioned photos (line 355).

  The admin app (A-06, A-08) maintained the bait catalogue and the species editor, and CLAUDE.md removes the admin app. Commissioned illustrations need money and an artist. Critic M5 and zoom_out #12 did not address these content obligations.
* **Rationale & Recommendation:**
  * Make bait a free-text field.
  * Give each species only:
    * names in en, fr and ar;
    * season;
    * legal size, where a source exists.

    Keep this data in the static bundle and maintain it by pull request.
  * Ship v1 with no species images. A later option is Wikimedia Commons images with credits.
  * Delete the illustration and photo rules from §7.3 and §7.4.

### Z10. Deep links and app shortcuts serve sharing flows that no longer exist - Severity: Nit (missed)
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** lines 31-42; line 39 ("Log a catch" shortcut)
* **Discrepancy Description:** The sharing flows these links served no longer exist. Critic N7 only reformatted the table.
* **Rationale & Recommendation:** Keep only these routes, as plain internal routes:
  * `/`
  * `/forecast`
  * `/spots/<id>`
  * `/log/new`

  Drop the App Links work.

### Z11. The S-11 hourly chart has six overlay toggles plus a table view - Severity: Nit (missed)
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** lines 114-115
* **Discrepancy Description:** The spec defines two hourly views. One of them needs a charting library, scrubbing and overlays.
* **Rationale & Recommendation:** Make the hourly table the main view, because accessibility already requires it. Add at most one simple tide or star curve.

### Z12. The target-species selector multiplies scoring work - Severity: Nit (missed)
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 112 (S-11), line 135 (S-21), line 279 (S-71)
* **Discrepancy Description:** Each species multiplies the score and percentile computations per spot. Per-species percentiles must also ship in the static bundle.
* **Rationale & Recommendation:** v1 scores "any species". Add per-species scoring only if spec 14 already supplies per-species percentiles. The reviewer did not read spec 14, so this is not verified.

### Z13. Window size classes and a navigation rail are YAGNI - Severity: Nit (missed)
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** line 341
* **Discrepancy Description:** v1 is an Android phone app plus a PWA. Tablet layouts are speculative.
* **Rationale & Recommendation:** Build the compact layout only. On desktop, put the PWA in a max-width container.

## Still valid from earlier stages (keep without adding scope)

* **Critic M10:** stars for arbitrary points. The simplest fix is to show conditions without stars when no spot table applies.
* **Critic M11:** stale or offline data must never show "no danger".
* **Critic M12 and zoom_out #13:** one danger rule and one structure enum.
* **Critic M14 and zoom_out #10:** one open-data label, and corrections through GitHub issues.
* **Critic M15:** a small capability table for Android, PWA and F-Droid.

## Context read by reviewer

* `/home/najmedine-mannaii/Documents/albahaar-clone/CLAUDE.md`
* `/home/najmedine-mannaii/Documents/albahaar-clone/spec/05-rewrite-spec.md` (headings and relevant sections)
* `/home/najmedine-mannaii/Documents/albahaar-clone/spec/10-domain-logic.md` (headings and relevant sections)
* `/home/najmedine-mannaii/Documents/albahaar-clone/spec/11-api-contract.md` (headings and relevant sections)
* `/home/najmedine-mannaii/Documents/albahaar-clone/spec/mockups/README.md`
* `/home/najmedine-mannaii/Documents/albahaar-clone/docs/reviews/09-product-spec/zoom_out_report.md`
* `/home/najmedine-mannaii/Documents/albahaar-clone/docs/reviews/09-product-spec/comprehension_report.md`
* `/home/najmedine-mannaii/Documents/albahaar-clone/docs/reviews/09-product-spec/critic_report.md`
