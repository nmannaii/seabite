# Goldfish Review Report

**Target:** `spec/09-product-spec.md` (`1-373`, whole file; no implementation-plan section)
**Stage:** 7, Critic Review (uninterrupted mode, single pass, no fix loop)
**Context given to reviewers:** `CLAUDE.md` (2026-12-01 decisions win over older specs), `spec/05-rewrite-spec.md`, `spec/10-domain-logic.md`, `spec/11-api-contract.md`, `spec/mockups/README.md`
**Standard:** `feature-spec-standard.md` (design, structural); none (style)

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `design` | completed |
| `structural` | completed |
| `style` | completed |

## Failed Reviewers

None.

## Severity Breakdown

| Severity | Count |
| --- | --- |
| Blocker | 5 |
| Major | 17 |
| Nit | 16 |

Overall verdict (all three reviewers agree): **NOT READY**. The spec still describes the product as it was before 2026-12-01: a server, accounts, community, AI, Derja, iOS and MUI. It also lacks the sections the feature-spec standard requires.

## Prioritized Findings (Blockers -> Major -> Nits)

### B1. Removed features are still specified, with no supersession marker - Severity: Blocker
* **Reviewer Lens:** `design`, `structural`, `style` (all Blocker)
* **Affected Scope:** Lines 1-3, 6, 12, 19-27, 40-42, 58-59, 74, 76, 78-85, 167, 182, 193-194, 201, 209-260, 266-275, 283, 285-300, 368, 370
* **Discrepancy Description:** The spec still specifies everything below, all of which `CLAUDE.md` removes ("Removed: Accounts, community, chat, calls, AI coach, fish ID, photo analysis, admin app"):
  * Account principle 6 (line 12), AuthGate and FairUseNotice (58-59), and S-03 Auth (78-85).
  * S-40/41 Coach (209-222), S-50-53 Community and S-60-63 Inbox/Thread/Friends/Calls (224-260).
  * S-25 "Analyse this view" (167) and S-31 "Identify species" (182).
  * Catch visibility friends/public, "Share insight" and "Share as post" (193-194, 201).
  * The Account/Profile rows and the friend-request and voice-note permissions in S-70 (266-275).
  * The Admin app in §5 (285-300).
  * Deep links `/coach`, `/post`, `/u` and `/chat` (40-42).

  Line 3 claims the spec covers "every screen". There is no status, date or "superseded by CLAUDE.md" line. A new reader cannot tell which sections are live.
* **Rationale & Recommendation:** Add Status / Last updated / Supersedes lines under the H1 that name `CLAUDE.md` as the authority. Delete the removed screens and §5, or move them to a marked "Removed in v1" appendix. Rewrite the §2 IA and the deep-link table for the remaining tabs.

### B2. Every data flow assumes a server that does not exist - Severity: Blocker
* **Reviewer Lens:** `design` (Blocker); `structural` (part of its scope Blocker)
* **Affected Scope:** Lines 3, 50, 68, 104, 117, 138, 152, 167, 196-197, 274, 275, 279
* **Discrepancy Description:** The data flows rely on server pieces:
  * Endpoints `GET /config`, `/conditions`, `/forecast`, `/spots/nearby`, `/geo/search`, `/vision/analyze-scene`, `/account/export` and `DELETE /account`.
  * Server tables `spot_suggestions` and `cell_forecast`.
  * A server weather archive (R-CATCH-1) and outbox sync (10 §8).
  * A "server URL (foss)" setting, and server push (R-NOT-2, pg_cron).

  `CLAUDE.md` says "Server: None". Live data comes from Open-Meteo on the phone, and static data from GitHub Pages and Releases. That also makes `11-api-contract.md` obsolete as a contract.
* **Rationale & Recommendation:** For each screen, state the real source: which Open-Meteo API (forecast, marine, ensemble, archive), which static bundle (spots, species, PMTiles, star percentiles, with its URL and version check), and what is computed on the device (score, per 14). Replace the `/config` min-version check (line 68) with a static `config.json` on Pages, or drop it. Replace `/geo/search` (line 50) with an offline gazetteer, not public Nominatim: its usage policy forbids autocomplete traffic. Remove 11 from line 3.

### B3. Derja (`tn`) and "four languages" conflict with CLAUDE.md - Severity: Blocker
* **Reviewer Lens:** `design`, `style` (Blocker); `structural` (part of its scope Blocker)
* **Affected Scope:** Lines 11, 73, 100, 183, 212, 215, 269, 304-305, 319, 349, 356
* **Discrepancy Description:** `CLAUDE.md` says "English, French, Arabic (RTL). No Tunisian Derja". The spec says "Four languages" and keeps `tn` rows, RTL `tn` and "Derja written by Tunisian anglers". The 4-catalog CI rule at line 304 would fail on purpose.
* **Rationale & Recommendation:** Use three languages everywhere. Remove every `tn` and Derja item. Make the CI rule check 3 catalogs.

### B4. UI stack is MUI/React, not Angular Material - Severity: Blocker
* **Reviewer Lens:** `design`, `style` (Blocker); `structural` (within its scope Blocker and M7)
* **Affected Scope:** Lines 304, 323, 336, 357
* **Discrepancy Description:** §7.3 picks MUI, wrappers in `packages/ui`, Storybook, `packages/i18n` ICU (05 N-I18N-1 says i18next) and an `apps/*` monorepo. `CLAUDE.md` picks Angular + Capacitor + Angular Material (M3), with few layers and one folder per screen. The MD2-gap rationale at line 336 no longer applies.
* **Rationale & Recommendation:** Rewrite §7.3 around Angular Material M3 components, themed from `design/theme.css`. Drop the wrapper layer and Storybook. Fix the lint and CI paths to match the real repo layout.

### B5. Sections required by the standard are missing (Alternatives, Risks, Problem, Goals/Non-goals, Architecture) - Severity: Blocker
* **Reviewer Lens:** `design` (B5 and B6), `structural` (Blocker)
* **Affected Scope:** Whole document (H2s at lines 5, 15, 46, 61, 285, 302, 310, 363)
* **Discrepancy Description:** The standard fails a spec that has no Alternatives Considered section. Alternatives appear only as asides: MUI (336), the Google Fonts CDN (323) and dynamic colour (331). These choices have no recorded alternative: the IA and tab count, offline packs vs on-demand caching, on-device alerts, percentile stars vs an absolute score, the light-default theme, and Drive backup vs file export. Risks appear only as scattered principles (lines 10, 147). Non-goals are only implied (line 305). §2 covers navigation, not data flow.
* **Rationale & Recommendation:** Add H2 sections: Problem & users, Goals / Non-goals (put the `CLAUDE.md` "Removed" list here), Architecture (data flow between device, static GitHub data and Open-Meteo), Alternatives considered (with size, battery, offline and complexity trade-offs), and Risks & mitigations.

### M1. Score scale is contradictory, and the source of truth is split between 10 and 14 - Severity: Major
* **Reviewer Lens:** `design`, `structural`, `style` (all Major)
* **Affected Scope:** Lines 54, 55, 97, 100, 113, 114, 279, 332
* **Discrepancy Description:** The scale is stated five different ways:
  * Line 54: 1-5 stars and "No 0-100 number is shown".
  * Line 113: "stars (0-5)".
  * Line 114: "score line (0-100)".
  * Line 279: "minimum stars or score".
  * Line 332: 5 colour steps `score.0..4`, while half stars give 9 values.

  Lines 97 and 100 cite 10 §3.5/§3.6 (v0.1, `round(100·S)`), while lines 54-55 cite 14 §6.
* **Rationale & Recommendation:** Use one scale everywhere (1-5 percentile stars with half steps, per 14 §6.1), including the chart axis, alerts and colour mapping. Cite only 14 for the score, or state that 10 §3 is superseded.

### M2. Broken endpoint markup and stray escapes - Severity: Major
* **Reviewer Lens:** `structural`, `style` (Major); the escapes alone are a Nit in `structural`
* **Affected Scope:** Line 117; escapes at lines 68, 69, 98 (raw `<` at 341)
* **Discrepancy Description:** Line 117 is broken markup: `` `GET /forecast?spot_id|lat,lon&days=7[&species`\]= ``. The code span closes in the middle of the query, so the endpoint cannot be read. Lines 68, 69 and 98 contain `\>`/`\<` left over from pandoc.
* **Rationale & Recommendation:** Replace the line with the on-device Open-Meteo fetch (see B2). Pick one escape style.

### M3. The declared screen template is not followed - Severity: Major
* **Reviewer Lens:** `structural`, `style` (Major)
* **Affected Scope:** Line 63; screen bodies 65-283
* **Discrepancy Description:** Line 63 lists "purpose · entry · content · actions · data · states · rules · acceptance". Only S-10 (87-108) comes close, and only S-01 (69) and S-10 (108) have Acceptance. S-11, S-20-22, S-30 and S-31 have no States or Acceptance. S-12, S-41, S-52-62, S-71 and S-72 are one paragraph each. The labels mix bold and plain.
* **Rationale & Recommendation:** Give every live screen one fixed sub-structure, with "n/a" where a field is empty. Every live screen needs at least States and Acceptance. Otherwise, reword line 63 as "where relevant".

### M4. Cross-references are incomplete or wrong - Severity: Major
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 3, 54-55, 80, 252, 258, 354
* **Discrepancy Description:** The text relies on 14 (54-55), 08 (D-OSS-6 at 252 and 258) and 12 (354), but line 3 declares and links only 05, 10 and 11. Line 80, "(D in 05 R-AUTH-1)", is not a valid reference. Line 354, "(09 §1)", refers to this file by its own number. Most "NN §x" references are plain text, not links.
* **Rationale & Recommendation:** Add 08, 12 and 14 to line 3, as links. Fix line 80. Change line 354 to "§1".

### M5. §7 ignores the canonical design system in `design/` - Severity: Major
* **Reviewer Lens:** `structural` (Major); `design` (Nit, N1)
* **Affected Scope:** Lines 310-361, especially 318-323, 328-331, 336, 359
* **Discrepancy Description:** `CLAUDE.md` makes `design/tokens.json`, `design/theme.css` and `design/01…07-*.png` the UI reference. §7 generates its palette from a seed at build time, picks Roboto Flex and links only `mockups/`. The mockups include the obsolete `05-coach.png` in Derja.
* **Rationale & Recommendation:** Open §7 with a line naming `design/` as the source of truth. Keep only the rationale in §7. Mark the coach mockup obsolete.

### M6. The IA diagram does not match the screen inventory - Severity: Major
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 17-27 vs 65-283
* **Discrepancy Description:** The diagram omits the S-01 and S-02 IDs and leaves out S-24, S-63 and S-71. It does not show the S-12/S-22 paths to S-71. Several names differ between the diagram and the screen headings ("Forecast 7 days" vs "Forecast, 7 days", "list" vs "Spot finder: list").
* **Rationale & Recommendation:** List every S-ID in the diagram, or add a screen index table (ID, name, entry points). Use the same names in both places.

### M7. Alerts are specified as server push - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 121, 146, 267, 271, 277-279, 368, 373
* **Discrepancy Description:** "Push the evening before and/or 2 h before (R-NOT-2)" requires a server. On-device checks cannot promise "2 h before": line 373 rules out exact alarms, Doze and OEM battery killers delay jobs, and each check needs network. The PWA cannot run alerts at all. The "Max 10 alerts per user" limit was a server quota.
* **Rationale & Recommendation:** State the check cadence, the timing tolerance, the behaviour when offline, the number of Open-Meteo calls per run, and what the PWA shows. Add a risk entry for OEM battery killers.

### M8. Backup and restore UI is missing; the sync model is stale - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 146, 172-174, 197, 272-274
* **Discrepancy Description:** The spec has account sync, a sync status icon and an outbox. It has no Drive `drive.appdata` connection, restore flow, conflict rule or export/import screen. It does not address Google OAuth verification for the scope, or F-Droid builds without Google Play Services.
* **Rationale & Recommendation:** Add a Backup section to Settings: connect Drive, back up now, last backup time, restore, export/import, and the conflict rule. Redefine the S-30 icon as backup state, or remove it. Add both risks.

### M9. Learning Phase A has no session UI - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 170-207, especially 206
* **Discrepancy Description:** Phase A learns from the owner's sessions. 10 §3.7 requires a start, end, place and target for each session, including sessions with no catch. 09 logs catches only, which is presence-only, biased data. The Phase B opt-in has no consent screen.
* **Rationale & Recommendation:** Add a session flow: start and stop, zero-catch sessions, catches attached to a session. Set the minimum number of sessions before personal tuning applies. Add a Phase B opt-in placeholder that lists exactly what is sent.

### M10. Percentile stars are undefined for arbitrary locations - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 54, 93-96, 129
* **Discrepancy Description:** Stars are percentiles from per-spot tables. Today (line 96) and the long-press "Conditions here" (line 129) score a GPS point or a city, which has no table.
* **Rationale & Recommendation:** Define the fallback (nearest spot, a regional table, or conditions without stars) and show it in the confidence label.

### M11. Safety behaviour with stale or offline data is unspecified - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 8-10, 51-53, 106, 108
* **Discrepancy Description:** The cached forecast is "labelled with its age", and the SourceBadge turns red after 24 h, but the score still shows. The spec does not say when the score or the danger check stop being valid, or what appears beyond the cached horizon. This is the path with the worst consequences.
* **Rationale & Recommendation:** Set a maximum age. Past it, hide the score and show "conditions unknown, check official warnings". Never show "no danger" from expired data. Add acceptance tests for this case.

### M12. The danger rule is ambiguous for ensembles; thresholds and structure categories are inconsistent - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 52, 55, 135; 10 §3.4
* **Discrepancy Description:**
  * The deterministic `dangerous=true` flag and the ensemble "7 of 10 forecasts" view are never reconciled.
  * 10 §3.4 puts the thresholds in `app_settings` for moderators. There is no server and there are no moderators.
  * The structure categories differ: `CLAUDE.md` says rocks/jetties, 10 says pier/breakwater/rocky_cape, and line 135 says beach, rocks, pier/breakwater and harbour mouth.
* **Rationale & Recommendation:** Define the ensemble rule, for example: dangerous if the deterministic run or at least N/10 members exceed a threshold. Compile the thresholds into the app or ship them in the static config. Use one structure enum everywhere.

### M13. Open-Meteo request budget and licence terms are unexamined - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 96, 101, 104, 108, 127, 136, 157, 275
* **Discrepancy Description:** "Best spots near you" and map markers coloured by stars need a score for many points. The "at most 5 requests" acceptance criterion (N-PERF-4) was written for a single `/conditions` call. Three questions are unexamined: whether the non-commercial terms allow a Play Store app with donate links, how per-IP limits behave behind carrier NAT, and whether the CC BY 4.0 attribution UI is enough.
* **Rationale & Recommendation:** Specify spot batching, cache keys and TTLs, a request budget per screen, and the behaviour on HTTP 429. Add risk entries for the terms and the attribution.

### M14. Spot provenance, corrections and protected areas conflict with CLAUDE.md - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 127, 143, 145, 149-152
* **Discrepancy Description:** Each line conflicts with `CLAUDE.md`:
  * Line 143: badges read "verified by moderators / community suggested". `CLAUDE.md` allows only "From open data — not checked on site".
  * S-23 (149-152): suggestions use `spot_suggestions` and accounts. `CLAUDE.md` uses a pre-filled GitHub issue.
  * Line 145: shows catch counts from other users, which no longer exist.
  * Line 127: shows protected spots greyed out. `CLAUDE.md` says protected areas are always excluded.
* **Rationale & Recommendation:** Use the single open-data label. Rewrite S-23 as a GitHub issue URL with the place prefilled, and note that users need a GitHub account. Show protected areas only as a map layer, never as spot markers.

### M15. iOS and FOSS-server remnants; no capability matrix by platform - Severity: Major
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 44, 39-40, 68, 80, 275
* **Discrepancy Description:** The spec still has `ios` store links, Apple sign-in and a "server URL (foss)" setting. It never says how Android, the PWA and the F-Droid build differ for alerts, Drive backup, compass/camera, the Android back button and app shortcuts.
* **Rationale & Recommendation:** Remove the iOS references. Add a capability matrix for Android, PWA and F-Droid.

### M16. "Paid services" wording contradicts the "Free" principle - Severity: Major
* **Reviewer Lens:** `style`
* **Affected Scope:** Line 12 vs line 7
* **Discrepancy Description:** "Calling paid services (AI, TTS, vision)" reads as if the user pays.
* **Rationale & Recommendation:** Remove it together with the account principle (B1). If any of it stays, write "services that cost the project money".

### M17. Uncalibrated claims - Severity: Major (style); line 69 is a Nit in design
* **Reviewer Lens:** `style`, `design` (N5)
* **Affected Scope:** Lines 69, 319, 336, 345, 353
* **Discrepancy Description:** Several claims cannot be checked:
  * Line 69: the "mid-range device" target of "< 2.5 s" cold start was set for the old stack and has no reference device.
  * Line 319: the Android font pairing claim has no source.
  * Line 336: "MUI's official docs still describe…" has no date.
  * Line 345: the text claims CI enforcement that does not exist yet.
  * Line 353: "catalog keys marked UI" names a marker that is never defined.
* **Rationale & Recommendation:** Line 69: name a reference device (a Moto G-class phone), then re-check the target on Capacitor + MapLibre. Line 319: cite a source or cut the claim. Line 336: becomes moot with B4. Line 345: write "will be enforced", or list the CI jobs. Line 353: define the marker or drop it.

### N1. Subjective framing and filler - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 31, 162, 218, 308, 312, 329, 345, 361
* **Discrepancy Description:** Some phrases cannot be tested ("well-made Android app", "not from a 'tech' palette", "machine-made", "honest compass", "says so kindly", "friendly and short", the aspirational line 361), and one is history ("unlike the original's `?tab=`").
* **Rationale & Recommendation:** Drop them, or replace them with measurable rules or example strings. Move the history to "Was:" lines.

### N2. Typo - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Line 216
* **Discrepancy Description:** "discretely" should be "discreetly".
* **Rationale & Recommendation:** Fix the spelling.

### N3. Misplaced licence caveat - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Line 318 (target 323)
* **Discrepancy Description:** "(verify the current licence file when vendoring)" is an action, not a fact for the table.
* **Rationale & Recommendation:** Move it to the font-vendoring bullet at line 323.

### N4. Vague colour-blind claim - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Line 54
* **Discrepancy Description:** Line 54 restates the colour-blind requirement less precisely than line 332.
* **Rationale & Recommendation:** Replace it with a reference to §7.2.

### N5. Inconsistent terms - Severity: Nit
* **Reviewer Lens:** `style`
* **Affected Scope:** Lines 50, 52, 112, 121, 279
* **Discrepancy Description:** "place", "location", "chosen place" and "point" name one thing. "score", "stars" and "fishing score" also name one thing.
* **Rationale & Recommendation:** Define "place" and "stars" once in §3 and use only those terms.

### N6. Stale mockups and coach-related copy - Severity: Nit
* **Reviewer Lens:** `style`, `design` (N6, N7)
* **Affected Scope:** Lines 349, 353, 359; `spec/mockups/README.md` line 11
* **Discrepancy Description:** The mockups README lists `05-coach.png` in Derja. The AI-look table at lines 349 and 353 cites "Ask the coach", coach replies and photo analysis. Recent commits add a "simple check-and-go UI design" that was not given to the reviewers. That design may supersede parts of 09.
* **Rationale & Recommendation:** Update the mockups and the copy examples together. If the new UI design supersedes 09, say so at line 3.

### N7. Deep-link table formatting; App Links domain not stated - Severity: Nit
* **Reviewer Lens:** `structural`, `design` (N4)
* **Affected Scope:** Lines 31-42
* **Discrepancy Description:** The column padding is uneven and the query strings are bare (`?lat&lon&z`). Android App Links need `assetlinks.json` on the Pages domain, and that domain is not named.
* **Rationale & Recommendation:** Align the pipes and use `?lat=<lat>&lon=<lon>&z=<zoom>`. Name the domain, or note that a custom-scheme fallback is used.

### N8. Indented code block for the IA diagram - Severity: Nit
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 17-27
* **Discrepancy Description:** The diagram is an indented block, not a fenced one, so an indentation change can silently turn it into prose.
* **Rationale & Recommendation:** Use a fenced `text` block.

### N9. Rules inside headings - Severity: Nit
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 71, 209, 258
* **Discrepancy Description:** Behaviour sits in parenthetical headings, for example "(first run only; 4 steps…)".
* **Rationale & Recommendation:** Keep headings to the ID and name. Move the rules into the body.

### N10. §4 and §7 use different numbering - Severity: Nit
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 65-283 vs 314-343
* **Discrepancy Description:** §7 numbers its subsections (7.1-7.4), but §4 keys screens by S-ID only.
* **Rationale & Recommendation:** State the convention once, for example "screens are referenced by S-ID".

### N11. S-24 offline packs lack details - Severity: Nit
* **Reviewer Lens:** `design`
* **Affected Scope:** Lines 154-158
* **Discrepancy Description:** The spec gives no pack sizes, hosting scheme, version or checksum check, or download resume.
* **Rationale & Recommendation:** State them. Host the packs as GitHub Releases PMTiles.

### N12. Satellite and OpenSeaMap layers have no source or offline behaviour - Severity: Nit
* **Reviewer Lens:** `design`
* **Affected Scope:** Line 126
* **Discrepancy Description:** The spec names no free satellite source that works offline. OpenSeaMap is an online-only raster with its own usage policy.
* **Rationale & Recommendation:** Name the sources, or drop the satellite layer.

### N13. No status or date metadata - Severity: Nit
* **Reviewer Lens:** `structural`
* **Affected Scope:** Lines 1-3
* **Discrepancy Description:** Lines 1-3 have no status, date or supersedes line. B1 covers the substance.
* **Rationale & Recommendation:** Add Status / Last updated / Supersedes lines under the H1.
