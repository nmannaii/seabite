# Goldfish Review Report: Stage 5, Initial Zoom Out Review

**Target:** `spec/09-product-spec.md` (full file)

**GoldfishContext:** `CLAUDE.md` (decisions of 2026-12-01; these win wherever an older spec disagrees), `spec/05-rewrite-spec.md`, `spec/10-domain-logic.md`, `spec/11-api-contract.md`, `spec/mockups/README.md`

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `zoom-out` | completed |
| `inventive-catalyst` (Mode: REVIEW) | completed |

## Failed Reviewers

None.

## Verdict

**FAIL.** Most of 09 was written for the architecture that existed before 2026-12-01: a Supabase server, accounts, a community, an AI coach and an admin app. If built as written, a solo developer would build roughly three times the v1 scope, against a server that will never exist.

Only parts of the spec still hold under the CLAUDE.md decisions:

- §1, principles 1-4 and 7.
- The cores of S-10, S-11, S-20, S-22 and S-31.
- §7 typography, colour roles and the list of "tells".
- §8 permissions, without the rows for friends, messages and voice notes.

The inventive-catalyst found one root false compromise: the premise that "a server proxies, gates and computes". CLAUDE.md removed that premise. Several trade-offs that 09 accepted as unavoidable no longer exist.

**Severity breakdown:** 3 Blockers, 9 Majors, 4 Nits.

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. Removed features still make up most of the information architecture - Severity: Blocker
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst`
* **Affected Scope:**
  * §2 information architecture (lines 17-44), including the deep links (40-42).
  * S-02 step 2, "be kind in the community" (74).
  * S-03 Auth (78-85).
  * S-20 layers for "my catches" and "friends' public catches" (126).
  * S-25 "Analyse this view" (167).
  * S-40 and S-41 Coach (209-222).
  * S-50 to S-53 Community (224-244).
  * S-60 to S-63 Inbox, Thread, Friends and Calls (246-260).
  * S-72 (283).
  * §5 Admin app (285-300).
  * §8 notification and microphone triggers (368, 370).
* **Discrepancy Description:** CLAUDE.md removes these features: accounts, community, chat, calls, AI coach, fish ID, photo analysis and the admin app. 09 still gives them:
  * 2 of the 5 tabs;
  * about 14 screens;
  * a whole second app.

  09 accepted "free, but some features need an account" (05 D-5) because AI, TTS, vision and chat had a cost per call. Those features are gone, so the trade-off is gone too.
* **Rationale & Recommendation:**
  * Delete these sections. Do not mark them as "deferred".
  * Reduce the information architecture to features that need no server: Today, Forecast, Spots (map, list and detail), Log (with Stats), and Settings.
  * Remove the deep links `/coach`, `/post`, `/u` and `/chat`, and the "Ask the coach" shortcut.
  * Either drop the bell and the notification centre, or keep them for condition alerts only.

### 2. Every "Data:" line assumes server endpoints that do not exist - Severity: Blocker
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst`
* **Affected Scope:**
  * Line 3: endpoints defined in 11.
  * Line 50: `LocationPicker` calls `/geo/search`.
  * Line 68: S-01 calls `GET /config` and can block on an update.
  * Lines 104 and 108: S-10 calls `GET /conditions` and `/spots/nearby`.
  * Line 117: S-11 calls `GET /forecast`.
  * Line 125: S-20 search and tiles.
  * Line 138: S-21 uses the server ranking from 10 §5.
  * Line 167: `/vision/analyze-scene`.
  * Lines 196-197: the catch weather archive "(server)" and outbox sync.
  * Lines 274-275: `/account/export`, `DELETE /account` and "server URL (foss)".
  * Line 279: alerts through push.
* **Discrepancy Description:** CLAUDE.md decides three things:
  * There is no backend.
  * The phone fetches live data straight from Open-Meteo.
  * Static data comes from GitHub Pages and GitHub Releases.

  09 still points to 11 (Supabase, JWT, RLS) as its endpoint source, and 11 is obsolete for this app. 09 also inherits a rule from 05: "clients never call rate-limited APIs directly". Without the proxy, a naive port makes one Open-Meteo call per spot for each ranking. That breaks N-PERF-4 (at most 5 requests per screen) and drains the free tier.
* **Rationale & Recommendation:**
  * Rewrite each "Data:" line in terms of the three real sources:
    * **Open-Meteo:** forecast, marine and ensemble requests.
    * **Static bundle:** built by GitHub Actions.
    * **The device:** computes the score (spec 14), the ranking, tides and astronomy.
  * Remove the dependency on 11.
  * **Precompute** in the static bundle:
    * spots, with `forecast_cell` already assigned;
    * the star percentiles;
    * a gazetteer of coastal places in Tunisia, which replaces `/geo/search`;
    * a small `config.json` with `min_app_version` (never blocking when it cannot be reached), the safety thresholds and the data versions.
  * **Batch** on the device:
    * Collect the distinct 0.1° cells for the current place, the saved spots and the nearby spots.
    * Fetch them in one multi-location forecast request, one marine request and one ensemble request.
    * The result is about 3 requests, whatever the number of spots.
  * **Cache** each cell with stale-while-revalidate, and show the age of the data.
  * **Catch weather snapshot:** take it from the cached forecast when the catch is saved. If no forecast covers that time, call the Open-Meteo historical API directly, or store nothing.
  * **Caveats:**
    * Each location in a multi-location request counts against the Open-Meteo quota. Set a maximum number of cells per request.
    * Static data is stale until the next run of the GitHub Actions build.

### 3. The split between guests and accounts, and sync, run through the principles and screens - Severity: Blocker
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst`
* **Affected Scope:**
  * Principle 6 (12).
  * `AuthGate` and `FairUseNotice` (58-59).
  * S-02 step 4 (76).
  * "Local for guests, synced for accounts" (146, 172).
  * The sync status icon (174).
  * S-31: "Identify species" (182), Visibility and Share insight (193-194), "Share as post" (201).
  * S-23 "(account)" and its pending queue (149-152).
  * S-70: the Profile, My contributions, Privacy and Account rows (266, 268, 273-274).
  * Alert limits "per user" (279).
* **Discrepancy Description:** With no accounts, the app has exactly one user, and that user's data stays on the phone. Every branch that depends on guest or account, sync state, visibility or fair use is dead code and dead UI.
* **Rationale & Recommendation:**
  * Replace principle 6 with: "All data stays on the phone." Then state the backup method for each build:
    * Play build: Google Drive `drive.appdata` and Android Auto Backup.
    * F-Droid build and PWA: file export and import.
  * Add one Backup row in Settings.
  * Delete visibility, Share insight, the sync icons, `AuthGate` and `FairUseNotice`.
  * Caveat: the Play build and the other builds have different backup paths, so test both.

### 4. No supersession marker, and a newer UI spec exists alongside 09 - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** The header (lines 1-3) and §7, which CLAUDE.md cites as the UI reference.
* **Discrepancy Description:** `docs/superpowers/specs/2026-12-04-simple-ui-design.md` ("simple check-and-go UI", commit dd47ad1) probably redefines the screens. 09 does not warn that its S-xx screens are out of date, so the project now has two sources of truth for the UI. This review did not cover the newer spec.
* **Rationale & Recommendation:** Choose one of these two options:
  * (a) Cut 09 down to the trimmed §1, §7 and §8, and add a header line that points to the simple-UI spec for screens.
  * (b) Rewrite §2 and §4 to match the simple-UI design.

  Until then, add this status line at the top of 09: "Screens below predate 2026-12-01; CLAUDE.md wins".

### 5. The score is described in three incompatible ways - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst`
* **Affected Scope:**
  * `ScoreBadge`, "No 0-100 number is shown" (54).
  * Windows taken from 10 §3.5 (97), and the mini score taken from 10 §3.6 (100).
  * The S-11 day strip, "stars (0-5)" (113).
  * The S-11 chart, "score line (0-100)" (114).
  * "minimum stars or score" (279).
  * `score.0..4` uses 5 colour steps, while the stars use half steps from 1 to 5 (332).
* **Discrepancy Description:** CLAUDE.md names spec 14 as the score model. 10 §3.3-3.5 uses `round(100·S)`, which is a different model. The chart reintroduces the false precision that §7.4 forbids. A minimum of "0" stars also conflicts with the 1-5 percentile scale defined in 11 `Score`.
* **Rationale & Recommendation:**
  * Reference spec 14 only.
  * Plot the hourly percentile on a 1-5 star axis, and shade the p10-p90 band. The uncertainty becomes part of the chart, so no 0-100 number is needed.
  * Set the day strip to 1-5.
  * Make alerts use a minimum number of stars only.
  * Match the number of colour steps to the star scale.
  * Cache the percentiles for each cell and each forecast run, to limit CPU use on the device.

### 6. The log records catches only, so on-device learning gets no effort data - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst`
* **Affected Scope:** S-30, S-31 and S-33 (170-207), especially "compared with your fishing time" in S-33 (206). Compare 14 (line 149) and 10 §3.7.
* **Discrepancy Description:** CLAUDE.md Phase A says each phone learns from its owner's sessions. Spec 14 needs sessions that record effort: start, end, spot, target species and sessions with no catch. 09 specifies only an editor for single catches. As a result:
  * the model can never be fitted from what the UI records;
  * the "best conditions" view in S-33 has no valid data source.

  The spec makes catch entry quick, but it silently gives up the data the model needs.
* **Rationale & Recommendation:**
  * Make the session the log entry:
    * The main Log action becomes "I'm fishing here", which starts a session.
    * Inside the session, add each catch with one tap. A count of 0 is allowed.
    * Close the session automatically after N hours, or when the user leaves the area, and confirm with "No catch?".
    * A catch logged outside a session creates a short session around it.
  * Base "best conditions" on catch rate per hour, or drop it until the on-device fit exists.
  * Location is needed only while the app is in use. Never use background location.

### 7. Alerts rely on server push, and the spec does not cover the PWA limit - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst`
* **Affected Scope:**
  * S-71, "Delivered by push… per user" (277-279).
  * S-12, "Set an alert" (121).
  * The S-70 Notifications row (271).
  * The §8 Notifications row (368).
* **Discrepancy Description:** CLAUDE.md says:
  * Android checks conditions on the device and shows local notifications.
  * The PWA has no reliable background alerts.

  09 describes neither the on-device flow nor the gap on the PWA. Its notification categories (messages, friend requests, comments) belong to removed features.
* **Rationale & Recommendation:**
  * **Android:**
    * Run a background check with WorkManager or a Capacitor background runner, a few times a day plus once in the evening.
    * The check fetches the batched cells (finding 2), scores them locally and shows a local notification.
    * Use no exact alarms, so N-POL-1 still holds.
    * Reschedule the check after the phone restarts.
    * Background timing is imprecise, so word alerts as "around" a time.
  * **PWA:** state the limit in S-71. On opening, show a "Next good window at your saved spots" card instead, with an optional calendar (.ics) export.
  * Keep only one notification category: condition alerts.
  * Ask for notification permission only when the user creates the first alert.

### 8. The visual stack and the lint rules target MUI, React and a monorepo, not Angular Material - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst`
* **Affected Scope:**
  * §6 `packages/i18n` (304).
  * Fontsource packages (323).
  * §7.2, tokens "generated at build time" (328).
  * §7.3, MUI wrapped in `packages/ui` and checked in Storybook (336).
  * §7.4, lint rules on `packages/ui` and `apps/*` (349-350, 357).
  * The iOS store link and Sign in with Apple (68, 80).
* **Discrepancy Description:** The MUI wrapper was a compromise forced by the React choice. CLAUDE.md picks Angular and Angular Material, which already implement M3. The wrapper layer is now pure cost, and it breaks the hard rule against abstraction layers. The tokens already exist in `design/tokens.json` and `design/theme.css`, which CLAUDE.md names as the UI reference.
* **Rationale & Recommendation:**
  * Replace §7.2 and §7.3 with one rule: "Use Angular Material M3 components, themed from `design/theme.css`. Use colour roles only, never hex."
  * Delete the text about MUI, the wrapper and Storybook, the monorepo paths, and the iOS references.
  * Point the lint rules at the Angular layout (one folder per screen).
  * Override Angular Material defaults only where they break a rule in §7.

### 9. Four languages including Derja, against the three that CLAUDE.md decides - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst`
* **Affected Scope:**
  * Principle 5 (11).
  * S-02 step 1 (73).
  * Lines 212 and 215.
  * S-70 languages (269).
  * §6 "4 catalogs" and the Derja rules (304-305).
  * §7.1 "Arabic (ar, tn)" (319).
  * §7.4 "Derja written by Tunisian anglers" (356).
  * `spec/mockups/README.md`, the mockup `05-coach.png`.
* **Discrepancy Description:** This is a direct contradiction with CLAUDE.md. The CI rule N-I18N-1 ("4 catalogs") would fail the build against the three decided languages.
* **Rationale & Recommendation:**
  * Use `en`, `fr` and `ar` everywhere. Only `ar` is right-to-left.
  * Remove every `tn` entry.
  * Retire the Derja coach mockup.

### 10. Spot provenance and corrections use a moderation flow that no longer exists - Severity: Major
* **Reviewer Lens:** `zoom-out`, `inventive-catalyst`
* **Affected Scope:**
  * The S-22 badges "verified by moderators / community suggested", and the moderated photo (143).
  * "App catch counts, anonymised" (145).
  * "Suggest a spot here" in S-20 and S-23 (129, 149-152).
  * "My contributions" in S-70 (268).
  * The "published spots" wording in S-25.
* **Discrepancy Description:** CLAUDE.md decides:
  * Spots come from open data only, and carry one fixed label.
  * Users suggest corrections through a pre-filled GitHub issue.

  The project has no moderators, no field reviewers and no server to aggregate catch counts.
* **Rationale & Recommendation:**
  * Show one label on every spot: "From open data — not checked on site".
  * Rename S-23 to "Suggest a correction". It builds an issue URL with the spot id, lat/lon, structure and notes, then opens the browser.
  * Remove photo upload, quotas, queues and status tracking.
  * Take "species nearby" from OBIS and GBIF data in the static bundle.
  * Warn the user that issue text is public before it includes a precise position.

### 11. The remaining scope is too large for one developer in v1 - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:**
  * S-25 Point & find, the whole screen (160-168).
  * S-24 region packs, with update and delete (154-158).
  * The S-20 satellite layer (126).
  * The S-21 filter "accessible by car" (135).
  * The S-30 calendar view (173).
  * S-31: 4 photos and a weight range up to 300 kg (182-184).
  * The S-33 stats suite and GeoJSON export (203-207).
  * S-70 units (Beaufort, inches, lb, °F), Eastern Arabic digits and dynamic colour (11, 269, 331).
* **Discrepancy Description:** None of these items helps answer "should I go, where, and is it safe?". The costs are high:
  * Satellite imagery needs a licensed provider with an API key (05 line 43), which conflicts with having no server and no cost.
  * Region packs multiply the static build and need their own download UI.
  * The camera assistant adds a permission, sensor calibration and a camera pipeline.
* **Rationale & Recommendation:**
  * Cut S-25. The map and the shore-orientation graphic in S-22 cover the same need.
  * Ship one PMTiles download for all of Tunisia, unless file size forces a split.
  * Drop the satellite layer and the catch layers.
  * Ship a list view only.
  * Support metric units plus knots, and Western digits only.
  * Drop dynamic colour.
  * Add the cut items later if users ask for them.

### 12. The enforcement rules in §7.4 assume a team and reviewers who do not exist - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:**
  * The "Check" column of §7.4 (345-357).
  * The CI word list (353).
  * The `LICENSES/` list and contributed photos (355).
  * Strings written by native speakers, and the Weblate review (356).
  * Lint rules on `apps/*` (357).
* **Discrepancy Description:** The project has one developer and no field reviewers. Weblate review, native-speaker authorship and custom lint rules are process overhead that no one owns.
* **Rationale & Recommendation:**
  * Keep one cheap CI check: no `\p{Extended_Pictographic}` characters in the i18n files.
  * Turn the remaining checks into a short checklist for design review.
  * Reword the translation rules as "contributions welcome by pull request".
  * Delete "Users may type emoji in their own posts", since the app has no posts.

### 13. The danger trigger is binary, but the display is probabilistic - Severity: Nit
* **Reviewer Lens:** `inventive-catalyst`
* **Affected Scope:** `DangerBanner`, "any hour… `dangerous=true`" (52), against `WhySheet`, "7 of 10 forecasts" (55).
* **Discrepancy Description:** The spec does not say which share of the ensemble members sets `dangerous`. The deterministic run and the members can disagree. The banner can then show while the sheet says "2 of 10 forecasts".
* **Rationale & Recommendation:**
  * State one rule. For example: show the banner if the deterministic run crosses a CLAUDE.md limit, or if at least k of the N members do.
  * Show the same frequency in the banner text as in `WhySheet`.
  * Ship k in the static `config.json`.
  * Choose k conservatively, because safety wins over false alarms (principle 4).

  This finding is close to safety. Consider raising it to Major.

### 14. Principles and global components still reference removed infrastructure - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:**
  * Crash reporting (57, 273). Spec 05 names Sentry, and an F-Droid build cannot ship that SDK.
  * The `DangerBanner` window, "next 12 h" (52).
  * The 10 §3.4 thresholds stored in `app_settings`, "so moderators can tighten them" (10).
  * The "query cache" of N-PERF-3 (44), which is TanStack and React wording.
* **Rationale & Recommendation:**
  * Drop crash reporting from v1, or replace it with "export a log file".
  * Turn the safety limits into constants in the code, taken from CLAUDE.md or 14 §5.
  * Remove the wording that is specific to React.

### 15. The Today screen favours density over its single question - Severity: Nit
* **Reviewer Lens:** `inventive-catalyst`
* **Affected Scope:** The S-10 layout (89-102), against principle 7 (13) and "dense with useful numbers" in §7.4 (361).
* **Discrepancy Description:** The screen exists to answer one question: "Should I go?". It still stacks 10 sections, as if being a quick glance at the shore and being complete could not go together.
* **Rationale & Recommendation:**
  * Above the fold on a 360×740 screen, show only two things:
    * the danger banner;
    * or the verdict: stars, label, confidence, best window today and one line of reasons.
  * Below the fold, collapse the details: conditions now, tide, sun and moon, species in season and nearby spots.
  * Write down a fixed rule for the fold, so content does not creep back above it.

### 16. "Was:" lines and comparisons with the original app add noise - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Lines 3, 29, 67, 84, 98, 162 and 312.
* **Discrepancy Description:** These notes record the audit of the original Albahaar app. They add reading load and do not guide the build.
* **Rationale & Recommendation:** Move them to 04 or 05, or delete them during the rewrite.

## No change needed

- The safety thresholds in S-10 and in 10 §3.4 match CLAUDE.md.
- §8 rules out background location and exact alarms. Both rules fit the on-device alerts in finding 7.
- Principles 2 and 3 (honest data, offline use) still hold. The per-cell cache in finding 2 makes them stronger.
- The components `SourceBadge`, `OfflineBanner`, `DangerBanner`, `ScoreBadge` and `WhySheet` remain valid once they follow spec 14.
- The S-10 layout remains valid without the avatar, the bell and the coach links.
- The S-11 day strip and table view remain valid.
- The static information in S-22 and navigation through a `geo:` URI remain valid.

## Files referenced

- /home/najmedine-mannaii/Documents/albahaar-clone/spec/09-product-spec.md
- /home/najmedine-mannaii/Documents/albahaar-clone/CLAUDE.md
- /home/najmedine-mannaii/Documents/albahaar-clone/spec/05-rewrite-spec.md
- /home/najmedine-mannaii/Documents/albahaar-clone/spec/10-domain-logic.md
- /home/najmedine-mannaii/Documents/albahaar-clone/spec/11-api-contract.md
- /home/najmedine-mannaii/Documents/albahaar-clone/spec/14-score-model.md
- /home/najmedine-mannaii/Documents/albahaar-clone/spec/mockups/README.md
- /home/najmedine-mannaii/Documents/albahaar-clone/design/tokens.json
- /home/najmedine-mannaii/Documents/albahaar-clone/design/theme.css
- /home/najmedine-mannaii/Documents/albahaar-clone/docs/superpowers/specs/2026-12-04-simple-ui-design.md (not reviewed)
