# Consolidated Review Report: spec/09-product-spec.md

**Target:** `spec/09-product-spec.md` (lines 1-373, whole file)
**Flow:** EGM Uninterrupted Full Flow. Stages 5-8 ran. Stage 9 did not run: the document has no implementation-plan section (DetailedRange N/A).
**Authority:** `CLAUDE.md` decisions of 2026-12-01 win wherever 09 disagrees.

## Stage Status

| Stage | Report | Status | Raw findings |
| --- | --- | --- | --- |
| 5 Initial zoom out (`zoom-out`, `inventive-catalyst`) | `zoom_out_report.md` | completed | 16 (3 B, 9 M, 4 N) |
| 6 Comprehension (`comprehension`) | `comprehension_report.md` | completed | 15 (6 M, 9 N) |
| 7 Critic (`design`, `structural`, `style`) | `critic_report.md` | completed | 35 (5 B, 17 M, 13 N) |
| 8 Intermediate zoom out (`zoom-out`) | `intermediate_zoom_out_report.md` | completed | 13 (1 B, 8 M, 4 N) |
| 9 Detailed review | none | not run (no implementation-plan section) | 0 |

## Verdict

**FAIL / NOT READY.** Every stage agrees. 09 still describes the product as it was before 2026-12-01: a server, accounts, community, AI coach, admin app, Derja, iOS and MUI. Built as written, it would be about three times the v1 scope, against a backend that will never exist.

**Consolidated counts:** 6 Blockers, 14 Majors, 11 Nits (79 raw findings merged into 31 items).

## Recommended order of work

1. Settle B1 first: decide whether `docs/superpowers/specs/2026-12-04-simple-ui-design.md` replaces §2 and §4 of 09.
2. Delete everything CLAUDE.md removed (B2, B4). Do this before any polish. Many raw findings become moot after the cut (see the Traceability Matrix).
3. Fix the remaining Blockers (B3, B5, B6).
4. Fix the Majors on the surviving text. Start with the safety items M1 and M2.
5. Apply Nits last, and only to text that survived.

## Prioritized Action Items

### 🔴 Blockers

#### B1. No status or supersession marker, and a newer UI spec overlaps 09
* **Lines:** 1-3; §2 (15-44); §4 (61-283)
* **Problem:** 09 has no status, date or "superseded by" line. Line 3 claims it covers "every screen". A newer "simple check-and-go UI" spec (commit dd47ad1) probably redefines the screens. The project now has two sources of truth for the UI, and a reader cannot tell which sections of 09 are live. No reviewer read the newer spec.
* **Action:**
  1. Decide one of two options. (a) Cut 09 to §1, §6, §7 and §8, and point to the simple-UI spec for screens. (b) Rewrite §2 and §4 to match the simple-UI design.
  2. Under the H1, add `Status`, `Last updated` and `Supersedes` lines. Name `CLAUDE.md` as the authority.
  3. Until the rewrite lands, add this line at the top: "Screens below predate 2026-12-01; CLAUDE.md wins."

#### B2. Removed features still fill the information architecture and about 14 screens
* **Lines:** 6, 12, 17-44 (incl. deep links 40-42), 58-59, 74, 78-85, 126 (catch layers), 167, 182, 193-194, 201, 209-222, 224-260, 266-275, 283, 285-300, 349, 353, 368, 370
* **Problem:** CLAUDE.md removes accounts, community, chat, calls, AI coach, fish ID, photo analysis and the admin app. 09 still gives them 2 of 5 tabs, about 14 screens (S-03, S-25 "Analyse this view", S-40/41, S-50-53, S-60-63, S-72) and the whole §5 admin app. Line 12 also speaks of "paid services (AI, TTS, vision)", which contradicts the "Free" principle at line 7. The coach knowledge base (194, 214, 268, A-07 at 295) is referenced but never defined.
* **Action:**
  1. Delete these sections. Do not mark them "deferred". If history matters, move them to one "Removed in v1" appendix.
  2. Reduce §2 to the server-free tabs: Today, Forecast, Spots (map, list, detail), Log (with Stats), Settings.
  3. Remove the deep links `/coach`, `/post`, `/u`, `/chat` and the "Ask the coach" shortcut.
  4. Remove the "Identify species", "Share insight" and "Share as post" actions, catch visibility, and the friend, message and voice-note permissions in §8.
  5. Remove the coach and photo-analysis examples from the §7.4 AI-look table (349, 353). Mark `spec/mockups/05-coach.png` obsolete.
  6. Keep the bell only if it serves condition alerts (see M6). Otherwise drop it.
  7. Close as moot every raw finding that targets deleted text (listed in the matrix).

#### B3. Every data flow assumes a server that does not exist
* **Lines:** 3, 50, 68, 96, 101, 104, 108, 117, 125, 127-128, 136-138, 152, 157, 167, 196-197, 274-275, 279
* **Problem:** "Data:" lines call `GET /config`, `/conditions`, `/forecast`, `/spots/nearby`, `/geo/search`, `/vision/analyze-scene`, `/account/export` and `DELETE /account`. They rely on server tables (`spot_suggestions`, `cell_forecast`), a server weather archive, outbox sync, a "server URL (foss)" setting and server push. Line 3 names `11-api-contract.md` (Supabase) as the endpoint source, and 11 is obsolete for this app. Line 117 is broken markup, and its deep link uses `spot_id` while line 36 uses `spot=<id>`. Without the old proxy, a naive port makes one Open-Meteo call per spot. Colouring every map marker by stars would mean forecasting hundreds of 0.1° cells. That breaks N-PERF-4 (at most 5 requests per screen) and the free tier.
* **Action:**
  1. Rewrite each "Data:" line in terms of three sources. **Open-Meteo:** the forecast, marine, ensemble and archive APIs. **Static bundle:** spots with `forecast_cell` assigned, species, PMTiles and star percentiles, from GitHub Pages or Releases. **The device:** score (spec 14), ranking, tides, astronomy.
  2. Remove 11 from line 3.
  3. Batch requests on the device. Collect the distinct cells for the current place, saved spots and top nearby spots. Fetch them in one forecast call, one marine call and one ensemble call, with a fixed cap on cells per request.
  4. Keep a simple per-cell cache and always show the data's age.
  5. State a request budget per screen and the behaviour on HTTP 429.
  6. Show neutral map markers. Compute stars only for saved spots and the top N spots in the chosen radius. Ranking lives in the S-21 list.
  7. Replace `/geo/search` with search over bundled spot names and the S-02 governorate list (line 75). Do not use public Nominatim: its policy forbids autocomplete.
  8. Drop the `/config` min-version check at line 68 for v1.
  9. Take the catch weather snapshot from the cached forecast. If no forecast covers that time, call the Open-Meteo archive API, or store nothing.
  10. Fix line 117 as part of this rewrite, and use one deep-link parameter name.
  11. Add a one-line risk note: confirm Open-Meteo non-commercial terms allow a Play Store app with donate links, and that the CC BY 4.0 attribution UI is enough.

#### B4. Guest/account split and sync run through the principles and screens; backup UI is missing
* **Lines:** 12, 58-59, 76, 146, 149-152, 172-174, 182, 193-194, 197, 201, 266-268, 271-275, 279
* **Problem:** With no accounts, the app has one user and the data stays on the phone. Every branch on guest vs account, sync state, visibility or fair use is dead code and dead UI. Examples: `AuthGate`, `FairUseNotice`, the sync icon, outbox sync, "per user" alert limits. The backup CLAUDE.md decided is not specified: Drive `drive.appdata` plus Android Auto Backup on Play, and file export/import on F-Droid and PWA.
* **Action:**
  1. Replace principle 6 with: "All data stays on the phone." Then state the backup method per build.
  2. Add one Backup section in Settings: connect Drive, back up now, last backup time, restore, export and import.
  3. Restore replaces local data. One user means no conflict rule is needed.
  4. Remove the S-30 sync icon, or redefine it as backup state.
  5. Delete visibility, Share insight, `AuthGate` and `FairUseNotice`.
  6. Add two risk notes: Google OAuth verification for the `drive.appdata` scope, and F-Droid builds without Google Play Services. Test both backup paths.

#### B5. Four languages including Derja, against the three CLAUDE.md decides
* **Lines:** 11, 73, 100, 183, 212, 215, 269, 304-305, 319, 349, 356; `spec/mockups/README.md` line 11
* **Problem:** This contradicts CLAUDE.md directly ("English, French, Arabic (RTL). No Tunisian Derja"). The "4 catalogs" CI rule (N-I18N-1, line 304) would fail the build against the decided languages.
* **Action:** Use `en`, `fr` and `ar` everywhere, with only `ar` right-to-left. Remove every `tn` entry and Derja rule. Make the CI rule check 3 catalogs. Retire the Derja coach mockup.

#### B6. Visual stack and lint rules target MUI, React and a monorepo, not Angular Material and `design/`
* **Lines:** 68, 80 (iOS store link, Apple sign-in), 304, 310-361 (esp. 318-323, 328-331, 336, 349-350, 357, 359)
* **Problem:** §7.3 wraps MUI in `packages/ui` and checks it in Storybook. §6 uses `packages/i18n`. The lint rules target `apps/*`. CLAUDE.md picks Angular + Capacitor + Angular Material (M3), with few layers and one folder per screen. The wrapper layer breaks the hard rule against abstraction layers. §7 generates its palette from a seed at build time and links only `mockups/`, but CLAUDE.md names `design/tokens.json`, `design/theme.css` and `design/01…07-*.png` as the UI reference. The undated MUI claim at line 336 loses its purpose.
* **Action:**
  1. Open §7 with one line naming `design/` as the source of truth.
  2. Replace §7.2 and §7.3 with one rule: "Use Angular Material M3 components, themed from `design/theme.css`. Use colour roles only, never hex." Override Material defaults only where they break a §7 rule.
  3. Delete MUI, the wrapper, Storybook, the monorepo paths and the iOS references.
  4. Point lint and CI paths at the real Angular layout.

### 🟡 Majors

#### M1. Safety behaviour with stale or offline data is unspecified
* **Lines:** 8-10, 51-53, 106, 108
* **Problem:** The cached forecast is "labelled with its age", and the SourceBadge turns red after 24 h, but the score still shows. The amber `stale` threshold is undefined. The spec does not say when the score or the danger check stop being valid, or what appears beyond the cached horizon. This path has the worst consequences.
* **Action:** Define the amber and red ages. Set a maximum age. Past it, hide the score and show "conditions unknown, check official warnings". Never show "no danger" from expired data. Add acceptance criteria for this case.

#### M2. The danger rule is ambiguous; thresholds and structure categories are inconsistent
* **Lines:** 10, 52, 55, 135; 10 §3.4
* **Problem:** `DangerBanner` fires on a boolean `dangerous=true` per hour over "next 12 h". `WhySheet` shows danger as "7 of 10 forecasts". The spec never says what share of ensemble members sets the flag, so the banner can show while the sheet says "2 of 10". Thresholds sit in `app_settings` "so moderators can tighten them", but there is no server and no moderator. Structure categories differ: CLAUDE.md says rocks/jetties, 10 says pier/breakwater/rocky_cape, line 135 says beach, rocks, pier/breakwater, harbour mouth.
* **Action:** State one rule, for example: dangerous if the deterministic run or at least k of N members cross a CLAUDE.md limit. Choose k conservatively (principle 4). Show the same frequency in the banner and the sheet. Compile the thresholds into the app as constants from CLAUDE.md. Use one structure enum everywhere.

#### M3. The score is described in incompatible ways, and its source is split between 10 and 14
* **Lines:** 54, 55, 97, 100, 113, 114, 279, 332, 354
* **Problem:** Line 54 says 1-5 stars and "No 0-100 number is shown". Line 113 says "stars (0-5)". Line 114 draws a "score line (0-100)". Line 279 accepts "minimum stars or score". Line 332 defines 5 colour steps `score.0..4`, while half stars give 9 values. Lines 97 and 100 cite 10 §3.5/§3.6 (`round(100·S)`); lines 54-55 cite 14 §6. CLAUDE.md names 14 as the model.
* **Action:** Use 1-5 percentile stars with half steps (14 §6.1) everywhere: day strip, chart axis, alerts, colour mapping. Cite only 14, or state that 10 §3 is superseded. Do not add a p10-p90 band or a per-run percentile cache in v1 (see Conflicts).

#### M4. Percentile stars are undefined for arbitrary locations
* **Lines:** 54, 93-96, 129
* **Problem:** Stars come from per-spot percentile tables. Today (line 96) and long-press "Conditions here" (line 129) score a GPS point or a city, which has no table.
* **Action:** Show conditions without stars when no spot table applies, and say so in the confidence label.

#### M5. The log records catches only, so on-device learning gets no effort data
* **Lines:** 170-207, esp. 206
* **Problem:** CLAUDE.md Phase A learns from the owner's sessions. Spec 14 and 10 §3.7 need sessions with start, end, spot, target and zero-catch sessions. 09 has only a single-catch editor. The model cannot be fitted from what the UI records, and the "best conditions" view in S-33 has no valid data source.
* **Action:** Make the session the log entry. Add a manual start ("I'm fishing here") and "End" button, with a timeout. Allow a count of 0. Attach catches to the session. A catch logged outside a session creates a short session around it. Do not auto-close on leaving the area: that needs location monitoring and conflicts with line 373. Base "best conditions" on catch rate per hour, or drop it until the fit exists. State the minimum number of sessions before personal tuning applies. No Phase B screen in v1.

#### M6. Alerts rely on server push and are a small rules engine; the PWA limit is not stated
* **Lines:** 121, 146, 267, 271, 277-279, 368, 373
* **Problem:** "Push the evening before and/or 2 h before (R-NOT-2)" needs a server. On-device checks cannot promise "2 h before": exact alarms are ruled out (line 373), and Doze and OEM battery killers delay jobs. The PWA has no reliable background alerts, and 09 does not say so. One alert combines six filters, up to 10 per user. The wind and wave filters duplicate the safety gate. Notification categories for messages, friend requests and comments belong to removed features.
* **Action:**
  1. A v1 alert is a saved spot plus a minimum number of stars, toggled on the saved spot. There is no separate editor. Dangerous hours never trigger an alert.
  2. On Android, run a WorkManager or Capacitor background check a few times a day plus once in the evening. It fetches the batched cells (B3), scores them locally and shows a local notification. Reschedule after reboot. Word times as "around".
  3. State the behaviour when offline and the number of Open-Meteo calls per run.
  4. In S-71, state plainly that the PWA has no alerts.
  5. Keep one notification category: condition alerts. Ask for notification permission when the user creates the first alert.
  6. Add a risk note for OEM battery killers.

#### M7. Spot provenance, corrections and protected areas conflict with CLAUDE.md
* **Lines:** 127, 129, 143, 145, 149-152, 268; S-25 "published spots"
* **Problem:** Badges read "verified by moderators / community suggested". S-23 uses `spot_suggestions` and accounts. Line 145 shows anonymised catch counts from other users. Line 127 shows protected spots greyed out. CLAUDE.md allows one label, corrections by pre-filled GitHub issue, and always excludes protected areas.
* **Action:** Show "From open data — not checked on site" on every spot. Rename S-23 "Suggest a correction": build a GitHub issue URL with spot id, lat/lon, structure and notes, and open the browser. Note that the user needs a GitHub account and that issue text is public, before it includes a precise position. Remove photo upload, quotas, queues, status tracking and "My contributions". Take "species nearby" from OBIS/GBIF data in the static bundle. Show protected areas only as a map layer, never as spot markers.

#### M8. The remaining scope is too large for one developer in v1
* **Lines:** 11, 112, 114-115, 126, 135, 154-158, 160-168, 173, 182-184, 203-207, 269, 331, 341
* **Problem:** These items do not help answer "should I go, where, and is it safe?", and they cost a lot. S-25 Point & find needs camera, sensors and a permission. S-24 region packs multiply the static build and need their own UI. The satellite layer needs a licensed, keyed provider. The S-11 chart has six overlay toggles plus a table. Other items: per-species scoring, calendar view, 4 photos and weights up to 300 kg, the stats suite and GeoJSON export, imperial units, Eastern Arabic digits, dynamic colour, tablet size classes and a navigation rail. Three different region sets appear (governorates, pack regions, feed regions).
* **Action:** Cut S-25. Ship one PMTiles file for all of Tunisia unless size forces a split. Drop the satellite layer. Use a list view only in S-30. Make the hourly table the main S-11 view, with at most one simple tide or star curve. Score "any species" in v1, unless 14 already supplies per-species percentiles (not verified). Support metric units plus knots and Western digits. Drop dynamic colour. Build the compact layout only, and put the PWA in a max-width container on desktop. Keep governorates as the only region set. Add cut items later if users ask.

#### M9. Content needs curators the project does not have
* **Lines:** 100, 145, 183, 190, 340, 355
* **Problem:** The spec asks for species sheets with photos or illustrations, baits and techniques, local-synonym search, a bait catalogue, custom CC BY-SA illustrations and contributed or commissioned photos. The removed admin app (A-06, A-08) maintained some of this. Commissioned art needs money and an artist.
* **Action:** Make bait a free-text field. Give each species only en/fr/ar names, season and legal size where a source exists. Keep that data in the static bundle and maintain it by pull request. Ship v1 without species images (Wikimedia Commons with credits is a later option). Delete the illustration and photo rules from §7.3 and §7.4.

#### M10. Per-tab navigation stacks and "query cache" are React wording
* **Lines:** 44
* **Problem:** "Each tab keeps its own navigation stack. Inactive tabs are unmounted except for their query cache." This assumes React and TanStack. The Angular router keeps one history. Per-tab stacks need custom route reuse or Ionic tabs, which hard requirement 1 forbids.
* **Action:** Use one router history. Specify the Android back order: close sheet or dialog, go back one route, go to Today, exit. Remove the "query cache" wording.

#### M11. Missing context sections; build flavours undefined
* **Lines:** whole document (H2s at 5, 15, 46, 61, 285, 302, 310, 363); 39-40, 44, 68, 80, 275
* **Problem:** The feature-spec standard expects Problem, Goals/Non-goals, Architecture, Alternatives and Risks. Non-goals are only implied, and §2 covers navigation, not data flow. Build flavours `play`, `ios` and `foss` are used but never defined. The spec never says how Android, PWA and F-Droid differ for alerts, backup, compass, back button and shortcuts.
* **Action:** Add only three short items. (1) A Status / Non-goals line pointing to the CLAUDE.md "Removed" list. (2) A "Data sources" section of about 5 lines: Open-Meteo, static bundle, on-device computation. (3) A small capability table for Android (Play), F-Droid and PWA. Keep alternatives and risks in CLAUDE.md, or as one-line notes next to the decision they explain. Do not add five new H2 sections (see Conflicts).

#### M12. The screen template is not followed, and the IA diagram does not match the inventory
* **Lines:** 17-27, 63, 65-283
* **Problem:** Line 63 declares "purpose · entry · content · actions · data · states · rules · acceptance". Only S-10 comes close. Only S-01 and S-10 have Acceptance. S-11, S-20-22, S-30 and S-31 have no States or Acceptance. The diagram omits S-01, S-02, S-24, S-63 and S-71 and uses different names from the headings.
* **Action:** Apply after the B1/B2 cut, to surviving screens only. Give every live screen the same sub-structure, with "n/a" for empty fields. Every live screen needs States and Acceptance. Add a screen index table (ID, name, entry points), or list every S-ID in the diagram, with the same names as the headings.

#### M13. Cross-references are incomplete or wrong; external systems unlinked
* **Lines:** 3, 52, 54-55, 80, 126, 145, 252, 258, 354, 356
* **Problem:** The text relies on 14 (54-55), 08 (D-OSS-6 at 252, 258) and 12 (354), but line 3 links only 05, 10 and 11. Line 80 "(D in 05 R-AUTH-1)" is not a valid reference. Line 354 "(09 §1)" cites this file by number. Most "NN §x" references are plain text. INM, EMODnet/GEBCO, OpenSeaMap, OBIS/GBIF and Weblate are unlinked.
* **Action:** After the cut, list and link 05, 10, 12 and 14 at line 3 (11 and 08 only if still referenced). Change line 354 to "§1". Make "NN §x" references links. Link each external data source once at first use.

#### M14. The §7.4 enforcement rules assume a team and CI that do not exist
* **Lines:** 345-357
* **Problem:** The "Check" column relies on Weblate review, native-speaker authorship, a CI word list, a `LICENSES/` list for contributed photos and custom lint rules on `apps/*`. One developer owns none of this. Line 345 claims CI enforcement that does not exist. Line 353 names "catalog keys marked UI", a marker never defined.
* **Action:** Keep one cheap CI check: no `\p{Extended_Pictographic}` characters in the i18n files. Turn the rest into a short design-review checklist. Reword translation rules as "contributions welcome by pull request". Write "will be enforced", or list the real CI jobs. Define the UI-key marker or drop it. Delete "Users may type emoji in their own posts".

### 🟢 Nits

#### N1. Uncalibrated claims
* **Lines:** 69, 319
* **Action:** Line 69: name a reference device (a Moto G-class phone) for the "< 2.5 s" cold start, then re-check the target on Capacitor + MapLibre. Line 319: cite a source for the Android font-pairing claim, or cut it.

#### N2. Deep links and app shortcuts serve sharing flows that no longer exist
* **Lines:** 31-42 (shortcut at 39)
* **Action:** Keep only `/`, `/forecast`, `/spots/<id>` and `/log/new` as plain internal routes. Drop App Links and `assetlinks.json`. If the table stays, align the pipes and write query strings in full (`?lat=<lat>&lon=<lon>&z=<zoom>`).

#### N3. The Today screen stacks 10 sections against its single question
* **Lines:** 13, 89-102, 361
* **Action:** Above the fold on 360×740, show only the danger banner or the verdict (stars, label, confidence, best window, one line of reasons). Collapse the rest below. Write the fold rule down. Check against the simple-UI spec first (B1); it may already settle this.

#### N4. "Was:" lines and references to the unnamed original app add noise
* **Lines:** 3, 29, 31, 67, 84, 98, 162, 212, 312
* **Action:** Move the audit history to 04 or 05, or delete it. If any reference stays, name and link the original app once.

#### N5. Crash reporting assumes Sentry
* **Lines:** 57, 273
* **Action:** Drop crash reporting from v1, or replace it with "export a log file". The F-Droid build cannot ship the Sentry SDK.

#### N6. Subjective framing and filler
* **Lines:** 31, 162, 218, 308, 312, 329, 345, 361
* **Action:** Drop phrases such as "well-made Android app", "machine-made", "honest compass" and "says so kindly", or replace them with measurable rules or example strings.

#### N7. Misplaced licence caveat
* **Lines:** 318, 323
* **Action:** Move "(verify the current licence file when vendoring)" to the font-vendoring bullet at line 323.

#### N8. Vague colour-blind claim
* **Lines:** 54
* **Action:** Replace it with a reference to §7.2 (line 332).

#### N9. Inconsistent terms
* **Lines:** 50, 52, 112, 121, 279
* **Action:** Define "place" and "stars" once in §3 and use only those terms.

#### N10. Markdown hygiene
* **Lines:** 17-27, 68, 69, 98, 341; headings at 71, 209, 258; 65-283 vs 314-343
* **Action:** Use a fenced `text` block for the IA diagram. Remove pandoc escapes (`\>`, `\<`) and pick one escape style. Keep headings to ID and name, and move rules into the body. State once that screens are referenced by S-ID.

#### N11. The safety charter in onboarding can be skipped
* **Lines:** 71-74
* **Action:** "Skippable after step 1" lets the charter be skipped. State whether the charter step is mandatory and what happens to `charter_accepted_at` when skipped.

## Conflicts Between Stages and Resolutions

| # | Conflict | Resolution |
| --- | --- | --- |
| 1 | Critic B5 (Blocker) asks for five new H2 sections. Stage 8 Z3 says this lengthens a document that must shrink and duplicates CLAUDE.md. | **Z3 wins.** Downgraded to Major (M11): a Status/Non-goals line, a ~5-line Data sources section and a capability table only. |
| 2 | Stage 5 #11 cuts region packs, satellite and S-25. Critic N11 and N12 add detail to packs and satellite sources (Z5). | **Cut wins** (M8). N11 and N12 closed as moot. |
| 3 | Stage 5 #2 and critic B2 add an offline coastal gazetteer and a `config.json` with `min_app_version`. Z4 calls both speculative. | **Z4 wins.** Search bundled spot names plus governorates. No min-version check in v1 (B3). Nominatim stays ruled out. |
| 4 | Stage 5 #5 adds a p10-p90 band and per-run percentile caching. Z4 calls it premature; Z11 makes the table the main hourly view. | **Z4/Z11 win.** No band or extra cache in v1 (M3, M8). |
| 5 | Stage 5 #6 auto-closes sessions when the user leaves the area. Z4 notes this needs location monitoring, against line 373. | **Z4 wins.** Manual end plus timeout (M5). |
| 6 | Stage 5 #7 adds a "next good window" card and `.ics` export for the PWA. Z4 calls them new features. | **Z4 wins.** State that the PWA has no alerts (M6). |
| 7 | Critic M8 adds a backup conflict rule; M9 a Phase B opt-in placeholder; M13 a carrier-NAT analysis. Z4 rejects all three. | **Z4 wins.** Restore replaces local data (B4). No Phase B screen (M5). NAT dropped, but the one-line Open-Meteo terms/attribution risk from M13 is kept (B3), since it is a licence question, not a performance detail. |
| 8 | Critic N7 adds App Links with `assetlinks.json`. Z10 drops deep links beyond 4 internal routes. | **Z10 wins** (N2). |
| 9 | Severity of Derja (Stage 5 #9 Major vs critic B3 Blocker) and of the MUI stack (Stage 5 #8 Major vs critic B4 Blocker). | **Blocker** for both (B5, B6). Each directly contradicts a CLAUDE.md decision, and the 4-catalog CI rule would fail the build. Both are quick to fix. |
| 10 | Severity of the ensemble danger rule (Stage 5 #13 Nit, flagged "consider Major" vs comprehension #3 and critic M12 Major). | **Major** (M2). It is on the safety path. |
| 11 | Severity of the `design/` source-of-truth gap (critic structural Major vs design Nit). | Merged into **B6** (Blocker), because it is part of the same stack rewrite of §7. |
| 12 | Critic M2: style rates line 117 and the escapes Major; structural rates the escapes alone a Nit. | Line 117 merged into **B3** (rewritten there). Escapes rated **Nit** (N10). |
| 13 | Critic M17: style rates uncalibrated claims Major; design rates line 69 a Nit. | Lines 69 and 319 rated **Nit** (N1). Lines 345 and 353 folded into **M14** (Major), since they claim enforcement that does not exist. |
| 14 | Z2: about half of Stages 6-7 polish text that should be deleted. | **Accepted.** Those findings map to B2 or M8 and are marked moot below. Delete first, then re-run the critic on what is left. |

## Traceability Matrix

Abbreviations: **ZO** = `zoom_out_report.md`, **CO** = `comprehension_report.md`, **CR** = `critic_report.md`, **IZ** = `intermediate_zoom_out_report.md`. "Moot" means the raw finding targets text that the consolidated item deletes.

| Raw finding | Original severity | Consolidated item | Note |
| --- | --- | --- | --- |
| ZO #1 Removed features fill the IA | Blocker | B2 | |
| ZO #2 "Data:" lines assume server endpoints | Blocker | B3 | Gazetteer and min-version narrowed (Conflict 3) |
| ZO #3 Guest/account split and sync | Blocker | B4 | |
| ZO #4 No supersession marker; simple-UI spec | Major | B1 | |
| ZO #5 Score in three incompatible ways | Major | M3 | Band and cache dropped (Conflict 4) |
| ZO #6 Log records catches only | Major | M5 | Auto-close on leaving dropped (Conflict 5) |
| ZO #7 Alerts rely on server push | Major | M6 | PWA card and `.ics` dropped (Conflict 6) |
| ZO #8 MUI/React/monorepo stack | Major | B6 | Raised to Blocker (Conflict 9) |
| ZO #9 Four languages incl. Derja | Major | B5 | Raised to Blocker (Conflict 9) |
| ZO #10 Spot provenance and moderation | Major | M7 | |
| ZO #11 Scope too large for v1 | Major | M8 | |
| ZO #12 §7.4 enforcement assumes a team | Major | M14 | |
| ZO #13 Binary danger trigger vs probabilistic display | Nit | M2 | Raised to Major (Conflict 10) |
| ZO #14 Removed infrastructure in principles/components | Nit | N5, M2, M10 | Crash reporting to N5; thresholds and 12 h window to M2; query cache to M10 |
| ZO #15 Today screen density | Nit | N3 | |
| ZO #16 "Was:" lines | Nit | N4 | |
| CO #1 Score definition | Major | M3 | |
| CO #2 References 12 and 14 unlinked | Major | M13 | |
| CO #3 Danger model | Major | M2 | |
| CO #4 Build flavours undefined | Major | M11, B3 | "server URL (foss)" removed in B3 |
| CO #5 Coach knowledge base undefined | Major | B2 | Moot |
| CO #6 S-31 weather snapshot undefined | Major | B3 | |
| CO #7 `stale` threshold undefined | Nit | M1 | |
| CO #8 S-11 broken markup; `spot_id` vs `spot=` | Nit | B3 | |
| CO #9 Three region models | Nit | M8 | |
| CO #10 Charter skippable | Nit | N11 | |
| CO #11 Principle 6 guest list incomplete | Nit | B2 | Moot |
| CO #12 Original app never named | Nit | N4 | |
| CO #13 Unlinked external systems; monorepo | Nit | M13, B6 | |
| CO #14 §7.4 "catalog keys marked UI" | Nit | M14 | |
| CO #15 "query cache" | Nit | M10 | |
| CR B1 Removed features, no supersession marker | Blocker | B2, B1 | |
| CR B2 Data flows assume a server | Blocker | B3 | |
| CR B3 Derja and four languages | Blocker | B5 | |
| CR B4 MUI/React stack | Blocker | B6 | |
| CR B5 Missing standard sections | Blocker | M11 | Downgraded to Major (Conflict 1) |
| CR M1 Score scale contradictory | Major | M3 | |
| CR M2 Broken endpoint markup and escapes | Major | B3, N10 | Conflict 12 |
| CR M3 Screen template not followed | Major | M12 | Partly moot after cut |
| CR M4 Cross-references | Major | M13 | |
| CR M5 §7 ignores `design/` | Major | B6 | Conflict 11 |
| CR M6 IA diagram vs inventory | Major | M12 | Partly moot after cut |
| CR M7 Alerts as server push | Major | M6 | |
| CR M8 Backup UI missing | Major | B4 | Conflict rule dropped (Conflict 7) |
| CR M9 No session UI for Phase A | Major | M5 | Phase B placeholder dropped (Conflict 7) |
| CR M10 Stars for arbitrary locations | Major | M4 | |
| CR M11 Stale/offline safety | Major | M1 | |
| CR M12 Ensemble danger rule, thresholds, structure enum | Major | M2 | |
| CR M13 Open-Meteo budget and licence | Major | B3 | NAT analysis dropped (Conflict 7) |
| CR M14 Provenance, corrections, protected areas | Major | M7 | |
| CR M15 iOS/FOSS-server remnants; capability matrix | Major | M11, B3, B6 | |
| CR M16 "Paid services" wording | Major | B2 | Moot with principle 6 |
| CR M17 Uncalibrated claims | Major | N1, M14, B6 | Conflict 13 |
| CR N1 Subjective framing | Nit | N6, N4 | History part to N4 |
| CR N2 Typo "discretely" (line 216) | Nit | B2 | Moot (coach section) |
| CR N3 Misplaced licence caveat | Nit | N7 | |
| CR N4 Vague colour-blind claim | Nit | N8 | |
| CR N5 Inconsistent terms | Nit | N9 | |
| CR N6 Stale mockups, coach copy, simple-UI spec | Nit | B1, B2, B5 | |
| CR N7 Deep-link table; App Links domain | Nit | N2 | App Links dropped (Conflict 8) |
| CR N8 Indented IA code block | Nit | N10 | |
| CR N9 Rules inside headings | Nit | N10 | Lines 209 and 258 moot |
| CR N10 §4 vs §7 numbering | Nit | N10 | |
| CR N11 S-24 pack details | Nit | M8 | Moot (Conflict 2) |
| CR N12 Satellite and OpenSeaMap sources | Nit | M8 | Moot (Conflict 2) |
| CR N13 No status/date metadata | Nit | B1 | |
| IZ Z1 Stage 5 findings unresolved | Blocker | B1 | Drives the work order |
| IZ Z2 Half of Stages 6-7 target deleted text | Major | B2 | Process finding (Conflict 14) |
| IZ Z3 B5 asks for five new sections | Major | M11 | Conflict 1 |
| IZ Z4 Earlier stages prescribe extra mechanisms | Major | B3, B4, M3, M5, M6, N2 | Conflicts 3-8 |
| IZ Z5 Stages conflict on S-24, satellite, S-25 | Major | M8 | Conflict 2 |
| IZ Z6 Colouring every marker forecasts every spot | Major | B3 | |
| IZ Z7 Per-tab navigation stacks in Angular | Major | M10 | |
| IZ Z8 Alerts are a small rules engine | Major | M6 | |
| IZ Z9 Content needs curators | Major | M9 | |
| IZ Z10 Deep links and shortcuts | Nit | N2 | |
| IZ Z11 S-11 chart overlays plus table | Nit | M8 | |
| IZ Z12 Target-species selector multiplies scoring | Nit | M8 | Unverified against spec 14 |
| IZ Z13 Size classes and navigation rail | Nit | M8 | |

## Open questions not settled by any stage

* No reviewer read `docs/superpowers/specs/2026-12-04-simple-ui-design.md`. B1, N3 and M12 depend on it.
* No reviewer checked whether spec 14 ships per-species percentiles (affects M8 / IZ Z12).
