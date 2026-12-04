# Goldfish Review Report — Stage 5 (Initial Zoom Out Review)

**Target:** `docs/superpowers/specs/2026-12-04-simple-ui-design.md` (full file, lines 1-110)

**Context given to reviewers:** `CLAUDE.md`, `spec/mockups/simple/` (README and `src/`), `docs/superpowers/plans/2026-12-04-simple-ui.md`, `docs/superpowers/specs/2026-12-01-seabite-v1-design.md`, `docs/reviews/09-product-spec/consolidated_review_report.md` and `docs/reviews/10-domain-logic/consolidated_review_report.md`.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `zoom-out` | completed (on the second attempt, after a rate-limit failure) |
| `inventive-catalyst` (Mode: REVIEW) | completed (on the second attempt, after a rate-limit failure) |

## Failed Reviewers

None.

## Summary

- **Verdict (zoom-out):** NOT READY. The direction is sound. "Answer first" fixes the problem stated at lines 5-9, and approach A (lines 23-29) is well argued. The reuse is good: the answer card replaces `shared/now-rating`, the safety logic is unchanged, there is no chart library, and `nearbyRanked`, `GOVERNORATES` and the reasons are reused.
- **Inventive catalyst:** found false compromises. The rule "answer first, colour over numbers" hides safety and cost signals instead of encoding them.
- **Severity breakdown after deduplication:** 1 Blocker, 7 Major, 9 Nit.

## Prioritized Findings (Blockers -> Major -> Nits)

### B1. Colouring every map marker forecasts every cell in view, with no cap - Severity: Blocker
* **Reviewer Lens:** `zoom-out` (B1), `inventive-catalyst` (#1)
* **Affected Scope:** Lines 68-71 (Map: markers coloured by score, day chips, list ranked "within the map view"); line 102 ("no change to … data pipeline").
* **Discrepancy Description:**
  * Today the markers are neutral. Scores come from `bestPercentileByCell` (`app/src/app/screens/spots/ranking.ts:26-48`), which calls `fetchConditions` once per distinct cell. Each call is 2 Open-Meteo requests (`app/src/app/data/open-meteo.ts:9`).
  * `site/cells.json` has about 333 cells and roughly a thousand spots. The map opens on all of Tunisia (`spots.ts:128-129`, zoom 5.5).
  * Read literally, the first view would fire hundreds of requests. Every pan, zoom or day-chip change would fire more.
  * This breaks N-PERF-4 (at most 5 requests per screen) and the free tier. 09 consolidated B3 item 6 and IZ Z6 flagged exactly this.
  * The v1 design caps a place refresh at 8 calls or fewer (v1 line 40). It estimates a 25 km radius at 10-20 cells (v1 line 148).
  * The plan (Task 6, line 189) improvises a fix: refetch on `moveend` with radius = half the view diagonal, capped at 50 km. That is about 4x the cells, still dozens.
  * The design states no budget and no HTTP 429 or offline behaviour.
* **Rationale & Recommendation:** Put one bounded rule in the design itself:
  * Key markers by `forecast_cell`. Colour a marker only from cells already in the cache (Today, saved spots). All other markers stay neutral.
  * Optionally, fetch missing cells only when the camera settles, only above a zoom threshold, in one batched call with a fixed cell cap. State the cap in a line such as "requests per map settle ≤ N cells; neutral markers otherwise".
  * On HTTP 429, offline, or a spent budget, show neutral markers. Never show stale colours, and never block the map.
  * Simplest alternative: drop score colouring on markers and keep the ranking in the bottom sheet only.
  * Secondary costs: a legend for coloured and neutral markers, and the zoom threshold can surprise users who zoom out to see the coast.

### M1. "Dangerous" has no time scope, and the week bar must encode two values - Severity: Major
* **Reviewer Lens:** `zoom-out` (M1), `inventive-catalyst` (#6)
* **Affected Scope:** Line 47 (Today danger card), line 50 (strip), line 51 ("an unsafe day is hatched red"), line 60 (Day answer card), line 89.
* **Discrepancy Description:**
  * `rateNow` checks danger for the current hour only (`app/src/app/shared/rate-now.ts:55-56`).
  * The card is titled "Fishing today", and the mockup says "until about 18:00". If now is safe but 15:00-18:00 is dangerous, the card can say "Good this evening" while the strip shows red hours.
  * The design never defines an "unsafe day" (line 51). The Day card's danger rule is not stated either.
  * A week bar's height and colour come from the day's best stars, but an unsafe day is also hatched red. A day with a good morning and a dangerous afternoon must pick one of the two.
  * The plan (Task 5, line 171) decides on its own: danger shows only when the day has no safe window. That hides partial-day danger at week level.
  * The plan also changes the meaning of hit/total to dangerous hours over total hours. That is not the ensemble count line 47 promises.
  * This is the safety path, and 10 consolidated M8 wants one source for it.
* **Rationale & Recommendation:** Write three one-line rules in the design:
  * Today card: the danger level now, plus a caution line if any later hour today reaches danger.
  * Week bar: height and colour come from the best safe window. A hatched `error` cap shows the share of dangerous hours. The bar is fully hatched only when the day has no safe 3 h daylight window.
  * Day card: the same rule as the week bar.
  * Also say that "N of M" always means ensemble members for one hour, never a count of hours.
  * Give the bar an accessible label that reads both values.

### M2. Map marker colour ignores safety, so a dangerous rock spot can show green - Severity: Major
* **Reviewer Lens:** `inventive-catalyst` (#2)
* **Affected Scope:** Line 68 (Map markers); line 34 (Principle 2).
* **Discrepancy Description:**
  * Principle 2 says colour carries the score and unsafe hours are hatched `error`. Line 68 colours markers by score only.
  * Mockup `04-map.html` lines 18-24 has score classes `s2`-`s5` and a `block` marker for protected areas, but no danger state.
  * The plan's `spotsGeoJson` (line 187) passes only `stars`.
  * Safety depends on the structure: CLAUDE.md sets stricter limits for rocks and jetties. Two spots in the same cell can therefore differ.
* **Rationale & Recommendation:**
  * Make safety a separate marker attribute, not an input to the score. Compute it from the cell's ensemble, which is already fetched, and the spot's static `structure`, through `score/safety.ts`.
  * `danger` overrides the colour with a hatched or outlined `error` marker. `caution` adds an `error`-outline ring.
  * This needs no extra request. It needs one more MapLibre `match` branch and a third legend state.
  * Keep the single function in `safety.ts`. Do not copy it into the map layer. Applies only to markers that B1 still colours.

### M3. Stale or offline data does not reach the answer card - Severity: Major
* **Reviewer Lens:** `zoom-out` (M3), `inventive-catalyst` (#3)
* **Affected Scope:** Lines 46-47 (answer card), line 53 (data age at the bottom), lines 84-90 (verdict sentence rules), line 36 (Principle 4).
* **Discrepancy Description:**
  * The verdict is the biggest, most authoritative thing on screen. The data age ("updated 5 min ago") sits on the last line of the page, below the fold.
  * A cached forecast that is hours old can still produce "Very good at dawn" or "Calm sea".
  * 10 consolidated M7/X7: never show an all-clear without a fresh forecast; stale data may still raise danger. 09 consolidated M1: set a maximum age past which the score is hidden.
  * Only the plan (Review Focus 5, line 30) mentions an offline line. That is a plan detail, not a design rule.
* **Rationale & Recommendation:** Make staleness a verdict state. Add a fourth branch to the rules at lines 86-90, next to danger and no-stars:
  * When the data is older than the amber age, show an age chip on the card (for example "3 h old").
  * Past the maximum age, show "No recent forecast, check conditions on site" and no stars.
  * Stale data still shows a danger verdict. The rule is asymmetric on purpose.
  * The amber and maximum ages must be fixed numbers that someone owns. Add the i18n keys to all 3 catalogs and a test at the age boundary. Add no other staleness machinery.

### M4. Today gives one answer, but safety depends on the structure - Severity: Major
* **Reviewer Lens:** `inventive-catalyst` (#4)
* **Affected Scope:** Line 33 (Principle 1); lines 46-48 (Today answer card); line 89 (verdict sentence).
* **Discrepancy Description:**
  * Today answers for a place (a governorate or a GPS point), and a place has no structure.
  * Line 89 picks "Stay off the rocks" for the rock/jetty limits and "Stay off the water" otherwise. It does not say which limit set Today checks.
  * With the 2.5 m "anywhere" limit, the card says "Good this evening" at 1.9 m waves, and the user walks onto a jetty.
  * With the strict limit, beach anglers get "Stay off" on days they could fish.
* **Rationale & Recommendation:**
  * Evaluate both safety classes for the place's cell.
  * When the classes disagree, show a split verdict, for example "Rocks and jetties: stay off. Beach: good this evening". Use the `error` line inside the stars card, in the same shape as the existing caution line (line 48).
  * When the classes agree, keep one sentence.
  * The safety logic stays unchanged (line 97): the check runs twice. This adds a third, mixed card variant to design and test.

### M5. The "Calm sea / Rough sea" fallback is a new, unspecified rule close to a safety statement - Severity: Major
* **Reviewer Lens:** `zoom-out` (M2)
* **Affected Scope:** Line 90, against line 86 ("no new model") and line 102.
* **Discrepancy Description:**
  * Calm/Rough needs thresholds, and the design gives none. The plan sets `hsM >= 1.0 || windKmh >= 30` as "implementer's call" (Task 1).
  * "Calm sea" reads as an all-clear. It shows exactly where the app knows least: no percentiles (Bizerte, line 109), and possibly a cached offline copy.
  * This conflicts with 10 consolidated M7.
* **Rationale & Recommendation:**
  * Drop the Calm/Rough sentence. When stars are missing, the card shows the danger or caution result if there is one. Otherwise it shows a neutral line ("Stars not ready for this area"), and the three tiles carry the conditions.
  * If a sentence must stay, put its thresholds in the design and cite their source.

### M6. No supersession line, so spec 09 and the v1 design still own the same screens - Severity: Major
* **Reviewer Lens:** `zoom-out` (M4)
* **Affected Scope:** Lines 1-3 (header); line 57 ("replaces the 7-day forecast screen"); line 65 ("replaces Spots").
* **Discrepancy Description:**
  * This design changes 09 S-10, S-11, S-20 and S-21, and v1 design §5.5 rows Today, Forecast and Spots (`2026-12-01-seabite-v1-design.md:126-128`).
  * It drops "species in season", the chart and table, and confidence.
  * Neither document points to the other. 09 consolidated B1 names this exact gap as its first action.
* **Rationale & Recommendation:**
  * Under the H1, add `Status`, `Supersedes: spec 09 §4 S-10, S-11, S-20, S-21; v1 design §5.5 rows Today, Forecast, Spots` and `Authority: CLAUDE.md`.
  * Add one line to v1 design §5.5 that points to this design.

### M7. The design does not say what the species dropdown changes - Severity: Major
* **Reviewer Lens:** `zoom-out` (M5)
* **Affected Scope:** Lines 45, 55, 59, 68.
* **Discrepancy Description:**
  * "Any fish" replaces the 13 chips. The design does not say what a choice changes on Today.
  * It could change only the card. It could also change the strip, the week bars, best spots, and the Map marker colours, which would multiply B1.
  * The design also does not say whether Today and Day share the choice.
  * This decides how much rating work each screen does.
* **Rationale & Recommendation:** State it in one line. Suggested wording: the choice is one saved setting. It drives the stars on Today, Day and Spot (card, strip, week bars). Map and best-spots ranking always use "Any fish".

### N1. The ensemble example is wrong, and "agree" misleads - Severity: Nit
* **Reviewer Lens:** `zoom-out` (N1), `inventive-catalyst` (#7)
* **Affected Scope:** Line 47; mockup `spec/mockups/simple/src/02-today-danger.html:17`.
* **Discrepancy Description:**
  * The app uses ECMWF with 51 members (`app/src/app/data/ensemble.ts:1`; v1 design line 114), not 31.
  * The danger level starts at 30 % (`safety.ts:36-42`). So "16 of 51 forecast runs agree" is a valid danger card, but it reads as a minority.
  * Waves come only from the deterministic run, so a wave-only danger always reads "51 of 51".
* **Rationale & Recommendation:**
  * Write "N of M forecasts say dangerous", with M taken from the data. Never hard-code M.
  * Fix both the example and the mockup.

### N2. Three day pickers with different day counts - Severity: Nit
* **Reviewer Lens:** `zoom-out` (N5), `inventive-catalyst` (#7)
* **Affected Scope:** Line 51 (7 week bars); line 59 (day chips); line 69 (map chips "Today … +4", 5 days).
* **Rationale & Recommendation:** Use 7 days everywhere, or state why the Map uses 5 (for example the B1 budget or a shorter marine forecast).

### N3. "At most three numbers in view" cannot be met by the screens as specified - Severity: Nit
* **Reviewer Lens:** `inventive-catalyst` (#5)
* **Affected Scope:** Line 35 (Principle 3), against lines 46-47, 50 and 53.
* **Discrepancy Description:**
  * The same screen specifies more than three numbers: window times, "27 of 31", an 8-column strip of wind and wave numbers, and tide, sunset and moon.
  * A rule the design itself breaks will be ignored everywhere.
* **Rationale & Recommendation:** Restate it as "at most three key numbers in the first viewport (360×740); deeper rows may hold more". This matches 09 consolidated N3. Check it on a reference device.

### N4. Confidence is dropped from the answer card without saying so - Severity: Nit
* **Reviewer Lens:** `zoom-out` (N2)
* **Affected Scope:** Line 46.
* **Discrepancy Description:** v1 design §5.4 and `NowRating.stars.confidence` include confidence. The design neither keeps it nor removes it on purpose, and the plan re-adds a "confidence line".
* **Rationale & Recommendation:** Decide and write it down. A single low-confidence word, shown only when confidence is low, fits Principle 3.

### N5. The Map search pill has no defined scope - Severity: Nit
* **Reviewer Lens:** `zoom-out` (N3)
* **Affected Scope:** Line 69.
* **Discrepancy Description:** The mockup says "Search a place". 09 consolidated B3 rules out Nominatim. The plan turns the pill into the governorate select.
* **Rationale & Recommendation:** Say the pill is the same place dropdown as on Today (governorates plus "my location"). Do not add free-text search.

### N6. The bottom-sheet drag is speculative - Severity: Nit
* **Reviewer Lens:** `zoom-out` (N4)
* **Affected Scope:** Lines 70, 108.
* **Discrepancy Description:** "CDK drag or a plain pointer handler" leaves a gesture library open, but the plan already chose tap to expand.
* **Rationale & Recommendation:** Write "tap the handle to expand" and remove the CDK option.

### N7. The Spot page has two alert entry points - Severity: Nit
* **Reviewer Lens:** `zoom-out` (N6)
* **Affected Scope:** Line 75 (bell); line 81 (closed alert-threshold row).
* **Rationale & Recommendation:** Keep one. The closed row is enough and matches Principle 4.

### N8. A bug investigation sits inside a design doc - Severity: Nit
* **Reviewer Lens:** `zoom-out` (N7)
* **Affected Scope:** Line 109.
* **Discrepancy Description:** The Bizerte "Stars are not available" bug is a task, not a design decision.
* **Rationale & Recommendation:** Move it to an issue or to the plan. Keep only the rule that the card must handle missing stars, which line 90 already states.

### N9. The hour strip's horizon is undefined - Severity: Nit
* **Reviewer Lens:** `zoom-out` (N8)
* **Affected Scope:** Line 50.
* **Discrepancy Description:** "Scroll sideways to later hours" does not say how far: 24 h, or until the end of the forecast.
* **Rationale & Recommendation:** Say 24 h. The Day detail covers the rest.

## Not Flagged

- Approach A against approach B (lines 23-29) is a real trade-off, not a false compromise.
- The "no stars" fallback (line 90) already avoids an empty card. M5 still questions its Calm/Rough wording.
- The plan already filled gaps M1, M5 and B1 on its own (Tasks 1, 5, 6). This shows where the design must decide.
