# Goldfish Review Report — Stage 7 Critic Review

**Target:** `docs/superpowers/specs/2026-12-04-simple-ui-design.md` (whole file, L1-110)
**Mode:** uninterrupted, single pass, no fix loop.
**Standard:** `feature-spec-standard.md` (design, structural); none (style).

## Reviewer Status

| Reviewer | Status | Raw verdict |
| --- | --- | --- |
| `design` (egm-design) | completed | NOT READY: 2 Blocker, 10 Major, 6 Nit |
| `structural` (egm-structural) | completed | FAIL: 2 Blocker, 7 Major, 7 Nit |
| `style` (egm-style) | completed | Needs changes: 0 Blocker, 5 Major, 17 Nit |

Failed Reviewers: none.

After deduplication there are 37 findings: 2 Blocker, 17 Major and 18 Nit. When reviewers rated a merged finding differently, the finding shows each reviewer's own severity. The finding is filed under the highest one.

---

## Blockers

### 1. Safety states undefined; card, tiles, strip and week bars can contradict each other - Severity: Blocker (design), Blocker (structural), Major (style)
* **Reviewer Lens:** `design` B1, `structural` #2, `style` M1
* **Affected Scope:** L34, L47-51, L60, L89-90, L97
* **Discrepancy Description:** The card hides stars only when at least 30 % of ensemble members break a limit. Between 10 and 30 % it shows a caution line plus stars, even when the deterministic hour breaks a limit (code fact, spec/14 §5.3). Tiles (L49), the strip (L50, `rateHours`) and the week bars (L51) use the deterministic per-hour flag. One Today screen can therefore show "Good this evening" with stars next to red tiles and a hatched "Now" column. This breaks Principle 1 (L33). L48 ("Caution keeps a stars card") writes the defect that 14-review B2 rated Blocker into the new UI. L97 "Safety logic is unchanged" keeps that defect. The safety-state names drift across the document: unsafe hours, Danger, Caution, over a safety limit, dangerous day, unsafe day. None of them is defined. Caution has no trigger and no verdict sentence. "Unsafe day" (L51) and day-level danger (L60) are undefined, and the plan invents `dayRating`. L47 cites "CLAUDE.md fixed limits and S-10 item 2", but S-10 item 2 (spec/09 L94) only says "DangerBanner if applicable". The 30 % rule lives in spec/14 §5.3.
* **Rationale & Recommendation:** Add a "Safety states" table. Rows: safe, caution (10-30 %), danger (>= 30 %), deterministic hit with ensemble < 30 %. Columns: card, tiles, strip, week bar, day card. Design lens: a deterministic fixed-limit hit puts the card into danger (no stars). The ensemble may only raise caution or danger earlier and must never clear a hit. Scope or drop "Safety logic is unchanged" (L97), and list the `rate-now.ts` change as in scope. Use one term per state everywhere. Add a Caution example to the Verdict section. Fix the citation so it links spec/14 §5.3.

### 2. No Risks & Limits section; stale, offline and failed-fetch states undefined - Severity: Blocker (design), Blocker (structural)
* **Reviewer Lens:** `design` B2, `structural` #1
* **Affected Scope:** whole document (section missing); fragments at L25-26, L53, L90, L109
* **Discrepancy Description:** The standard requires failure modes and mitigations. The spec has none. No rule says when stars and a "Good …" verdict must stop showing for a stale cached forecast, an offline first launch, or a failed ensemble or marine fetch. 09-review M1 and 10-review M7 both require "never all clear without a fresh forecast". Approach A is chosen because it "works without the map" (L25), but offline behaviour of Today is never described. Other risks are not called out: the map ranking cost, no WebGL, building sentences in fr/ar, and users losing content that is removed.
* **Rationale & Recommendation:** Add `## Risks and limits` with one row per risk: failure mode, user impact, mitigation, test. Cover these rows: the stale/offline answer-card state (with a maximum data age and exact wording, for example "No current forecast — check conditions on site"; danger may still show from stale data), map request budget, no WebGL or tiles, i18n sentence building, colour-only encoding, open-sea vs nearshore conditions, and removed content.

---

## Major

### 3. Danger card details: "next safe window" and "N of M runs agree" use other bases than the danger state; jargon - Severity: Major (design), Major (style)
* **Reviewer Lens:** `design` M2, `style` M2
* **Affected Scope:** L47, L89, L90
* **Discrepancy Description:** "Calmer tomorrow from 09:00" is undefined. The plan uses 3 deterministic safe hours, while danger comes from the ensemble share, so "Calmer from 13:00" can appear while 40 % of members are still over the limit. "27 of 31 forecast runs agree" conflicts with design §5.4 (51 ECMWF members). It also does not say what the runs agree on, and it attaches "agree" to waves, which have no ensemble spread. "Hit values", "percentiles for the cell" and "S-10 item 2" are unexplained.
* **Rationale & Recommendation:** Define the next safe window: the first run of k hours that is clear on the deterministic forecast and below the caution share on the ensemble. Keep the plan's "No safe time in the forecast" fallback in the spec. Write "N of 51 weather forecasts exceed a limit", attached to the weather variables only, and fix 31 in the mockup. Replace "hit values" with "the values over the limit". Gloss "cell" and "star percentiles". Name the rock/jetty limits inline.

### 4. Time scope of the Today card undefined ("now" vs "today") - Severity: Major (design)
* **Reviewer Lens:** `design` M1
* **Affected Scope:** L46, L47, L88
* **Discrepancy Description:** The card says "Fishing today", but the data is a `NowRating`, and the danger mockup says "until about 18:00". The spec does not say what the card shows when it is dangerous now but good at 17:00. "Good at dawn" opened at 22:00 does not say which dawn.
* **Rationale & Recommendation:** Define the horizon (rest of today, or the next N hours). Define precedence: danger now shows the danger state plus "Calmer from HH:MM" and never stars for the current hour. Add a day word when the window falls tomorrow.

### 5. Map markers for every spot in view: request budget and free-tier limit not addressed - Severity: Major (design)
* **Reviewer Lens:** `design` M3
* **Affected Scope:** L68, L70, L71
* **Discrepancy Description:** Every marker is coloured, and the plan re-ranks on `moveend` with a 50 km cap. That is about 4× the cells of the 25 km case in design §5.8, and each location counts against Open-Meteo's 10,000 calls/day per IP. 09-review B3 and Z6 asked for neutral markers, with stars only for saved spots and the top N. The spec has no cache, debounce, zoom threshold, 429 handling or unscored-marker style.
* **Rationale & Recommendation:** Specify a cell cache keyed by cell and forecast run, a minimum zoom for scoring, a maximum number of cells per request, debounce, a neutral "not scored" marker, and 429 handling (keep cached data, show its age). Otherwise adopt 09-review B3 and justify any departure.

### 6. Marker colour implies per-spot stars, but stars are per cell - Severity: Major (design)
* **Reviewer Lens:** `design` M4
* **Affected Scope:** L68, L77; mockup `04-map.html` L18-23
* **Discrepancy Description:** Stars are computed for a reference place per 0.1° cell (design §5.4), so all spots in a cell share one colour. "Same answer card … for this spot" (L77) repeats the cell stars. In the mockup, pin colour and star count disagree (`s5` shows "4"). List order (rank) and marker colour (stars) can also disagree (10-review M5).
* **Rationale & Recommendation:** State what the colour encodes: cell stars (say "stars for this area" in the UI) or rank. Fix the mockup. Say how list order relates to colour.

### 7. Dangerous spots on map, in lists and on day chips unspecified - Severity: Major (design)
* **Reviewer Lens:** `design` M5
* **Affected Scope:** L52, L68, L70
* **Discrepancy Description:** A jetty over its wave limit can show a 4-star coloured marker and top "Best here today".
* **Rationale & Recommendation:** Give dangerous spots the hatched `error` marker with no star count. Exclude them from both ranked lists, or sink them to the bottom with a "Dangerous" label. Apply the same rule per day chip.

### 8. "Calm sea / Rough sea" fallback is a new unsourced classifier that can falsely reassure - Severity: Major (design), Major (structural)
* **Reviewer Lens:** `design` M6, `structural` #8 (part)
* **Affected Scope:** L86, L90, L109
* **Discrepancy Description:** "No new model" (L86) conflicts with a calm/rough classifier that has no thresholds. The plan invents `hsM >= 1.0 || wind >= 30` as "implementer's call". With missing marine data the verdict uses wind alone, so null waves can yield "Calm sea". The Bizerte case suggests this state is common.
* **Rationale & Recommendation:** Put the thresholds in the spec as labelled design choices below the safety limits. Never say "Calm" when waves are unknown or stale; use "Waves unknown — check on site" instead. Run the danger and caution checks first.

### 9. Verdict sentence rules incomplete; fragment concatenation breaks fr/ar - Severity: Major (structural), Nit (design), Nit (style)
* **Reviewer Lens:** `structural` #8, `design` N3, `style` N7
* **Affected Scope:** L88, L92
* **Discrepancy Description:** Morning, afternoon and night have no bounds, and dawn ±1 h can overlap them. Nothing covers a window that spans two bands, a window already past, or no window at all. "Poor today" breaks the label + time pattern. L88 names `stars.N`, but the plan creates `verdict.quality.*`. Joining `"{{quality}} {{when}}"` ignores gender and word order in French and Arabic.
* **Rationale & Recommendation:** Define all five bands in Africa/Tunis time with no gaps or overlaps. Define the no-window and past-window fallbacks. Name the key source. Use whole-sentence keys per quality × period, or ICU select.

### 10. Map-tab failure leaves no ranked list - Severity: Major (design)
* **Reviewer Lens:** `design` M7
* **Affected Scope:** L25, L52, L70, L71
* **Discrepancy Description:** The radius chips are removed and the full list lives only in the map sheet. With no WebGL or tiles there is no view, so there is no list. The plan has a fallback (saved place, 25 km), but the spec does not.
* **Rationale & Recommendation:** Specify the degraded Map state: a list around the saved place at a fixed radius, plus a message.

### 11. 2-hour rows and strip step can hide a dangerous hour; mockups disagree - Severity: Major (design), Nit (structural), Nit (style)
* **Reviewer Lens:** `design` M8, `structural` #10, `style` N12
* **Affected Scope:** L47, L50, L61; mockups `01-today.html` (1 h), `02-today-danger.html` (2 h)
* **Discrepancy Description:** "One row per 2 hours" does not say how the two hours fold into one row. A dangerous 15:00 can vanish between the 14:00 and 16:00 rows. The Today strip is 1-hourly in mockup 01 and 2-hourly in mockup 02, and the plan says 24 hours. "Best hours" is undefined. The danger mockup adds "Dangerous today" and "until about 18:00", which the spec does not list.
* **Rationale & Recommendation:** A row is dangerous if any hour in it is dangerous, and its score is the lower one. State the strip step and horizon. Use the "best window" term. List every danger-card element at L47.

### 12. Colour-carried score: accessibility not addressed - Severity: Major (design)
* **Reviewer Lens:** `design` M9
* **Affected Scope:** L34, L50, L51, L61, L68
* **Discrepancy Description:** Strip "Fish" cells, day bars and markers have no text equivalent. The spec gives no evidence that the five `--sb-score-*` colours (plus `score-1` at 45 % opacity) can be told apart under colour-vision deficiency. Only danger has a non-colour cue.
* **Rationale & Recommendation:** Require an accessible name per cell, bar and marker. Add a non-colour cue to strip cells. Name a contrast/CVD check for the palette in `design/`.

### 13. No status or supersession metadata; conflicts with spec 09 and design §5.5 unresolved - Severity: Major (design), Major (structural)
* **Reviewer Lens:** `design` M10, `structural` #9
* **Affected Scope:** L1-3, L37, L55, L57, L65
* **Discrepancy Description:** The spec replaces spec/09 S-10, S-11, S-20, S-21 and the design §5.5 rows Today, Forecast and Spots. It does not say so; 09-review B1 asks it to. It silently removes "species in season", the danger banner, the hourly chart and table, and the Spots tab.
* **Rationale & Recommendation:** Under the H1, add Status, Supersedes (linked) and Authority: CLAUDE.md.

### 14. No architecture or data-flow section; spec and plan disagree on shared pieces - Severity: Major (structural), Major (design, part of M10)
* **Reviewer Lens:** `structural` #4, `design` M10
* **Affected Scope:** L39-82, L94-98
* **Discrepancy Description:** The spec does not say where the species choice is stored, how Day detail is reached, or how map colours are computed. L98 says only the answer card is shared, but the plan also shares `verdict.ts`, `hour-strip`, `week-bars` and `days.ts`. Design §5.2 limits `shared/` to pieces used by 3+ screens, while the strip is used by 2 screens and the week bars by 1.
* **Rationale & Recommendation:** Add `## Architecture`: shared components and their inputs, routes and params (`day`), shared settings (`speciesId`), and the data source per element. Make it match the plan and §5.2.

### 15. No Goals section, no measurable success criteria - Severity: Major (structural), Nit (style)
* **Reviewer Lens:** `structural` #3, `style` N2
* **Affected Scope:** L5-9, L31-37, L100-103
* **Discrepancy Description:** The spec has Non-goals but no Goals. "Know in five seconds" (L9) is not testable. The acceptance items live only in the plan's Review Focus.
* **Rationale & Recommendation:** Add `## Goals` with 3-5 checkable outcomes, for example: the answer card is above the fold at 412 px; the card is never empty; no stars while danger shows. Add acceptance items per screen.

### 16. Principles 3 and 4 broken by the screens they govern - Severity: Major (style), Major (structural), Nit (design)
* **Reviewer Lens:** `style` M3, `structural` #6, `design` N2
* **Affected Scope:** L35-36 vs L46, L50, L53, L61
* **Discrepancy Description:** "At most three numbers in view", but Today shows the window times, a strip with 16+ numbers and a tide/sunset/age line. "Tide, sun and moon … closed by default", but L53 shows them inline.
* **Rationale & Recommendation:** Narrow the rules to "at most three headline tiles" and "details behind a tap, one-line summary visible". Or change the screens to match.

### 17. Decision attributed to "the user"; sub-decisions lack alternatives - Severity: Major (structural), Nit (design), Nit (style)
* **Reviewer Lens:** `structural` #5, `design` N1, `style` N13
* **Affected Scope:** L21-29, L55, L57-63, L65-71
* **Discrepancy Description:** The standard forbids attributing a decision to a person without a linked record (L29). The removal of radius chips, the hour chart and table, In season, and the spot's 7-day forecast has no alternatives. Risky forks are not compared: deterministic vs ensemble danger, per-cell vs per-spot colour, all markers vs top N.
* **Rationale & Recommendation:** State the technical reason A wins, or write "Decision (2026-12-04): A" with a link. Add short alternatives for the removals and the three forks.

### 18. "No new features" contradicted by the document - Severity: Major (style)
* **Reviewer Lens:** `style` M4
* **Affected Scope:** L103 vs L47, L55, L70, L78, L84-90
* **Discrepancy Description:** The spec adds a verdict sentence, a conditions-only fallback, a next safe window, in-season ordering, ranking by map view, and spot actions.
* **Rationale & Recommendation:** Write "No new data sources, model or settings". List the new UI behaviours explicitly.

### 19. Spot page silently loses its multi-day forecast; Day detail entry points undefined - Severity: Major (structural)
* **Reviewer Lens:** `structural` #7
* **Affected Scope:** L57, L73-82
* **Discrepancy Description:** Design §5.5 and the current spot page have a 7-day view. The new Spot layout has no week bars and no link. The plan says "week bars link to /forecast" anyway.
* **Rationale & Recommendation:** State whether Spot has week bars or a "This week" link. List the Day detail entry points, or record the removal with its rationale.

### 20. "today" (meaning "currently") clashes with the screen name Today - Severity: Major (style), Nit (structural)
* **Reviewer Lens:** `style` M5, `structural` #14
* **Affected Scope:** L7, L45, L82
* **Discrepancy Description:** "the governorate list that today is a card" and "today's `block` banner" read as the Today screen.
* **Rationale & Recommendation:** Use "currently" or "the existing".

---

## Nits

### 21. Danger wording rule ambiguous; Today has no structure - Severity: Nit (design); part of structural #2 (Blocker)
* **Reviewer Lens:** `design` N4, `structural` #2
* **Affected Scope:** L45, L49, L89
* **Discrepancy Description:** "Stay off the rocks" can depend on the limit hit or on the spot structure, and the plan uses structure. Today is a place and has no structure. "Stay off the water" is odd advice for shore anglers.
* **Rationale & Recommendation:** Today uses the strictest structure class (fail-safe). State what the key depends on. Consider "Don't fish today".

### 22. Protected spot markers vs CLAUDE.md "protected areas always excluded" - Severity: Nit (design); part of structural #9 (Major)
* **Reviewer Lens:** `design` N5, `structural` #9
* **Affected Scope:** L68, L82
* **Discrepancy Description:** 09-review M7 says protected areas appear only as a map layer. This spec adds grey "block" markers and a protected spot page.
* **Rationale & Recommendation:** Use a polygon layer only, or record why restricted spots stay in `spots.json`, with a cross-reference to design §5.3.

### 23. Small gaps: search scope, onshore convention, Navigate target, missing Today rows - Severity: Nit (design)
* **Reviewer Lens:** `design` N6
* **Affected Scope:** L43-53, L69, L78, L79
* **Rationale & Recommendation:** Search covers governorates and bundled spots only, with no Nominatim (09-review B3.7). State the wind "from" convention and the onshore/offshore angle bands (14-review M12). Navigate opens a `geo:` intent on Android and a maps URL on the PWA. Add the session banner and offline line to the Today list.

### 24. "Six cards" lists five - Severity: Nit (style), Nit (structural)
* **Reviewer Lens:** `style` N1, `structural` #11
* **Affected Scope:** L7
* **Rationale & Recommendation:** Fix the count or name the sixth card.

### 25. Day horizons disagree (7 week bars vs 5 map chips) - Severity: Nit (style), Nit (structural)
* **Reviewer Lens:** `style` N10, `structural` #16
* **Affected Scope:** L51, L59, L69
* **Rationale & Recommendation:** Align the horizons or state why they differ.

### 26. "Left to the builder" mixes decisions and a bug task - Severity: Nit (style), Nit (structural), Nit (design, part of N6)
* **Reviewer Lens:** `style` N14, N15, `structural` #15, `design` N6
* **Affected Scope:** L105-109
* **Rationale & Recommendation:** Move the 480 px column (L107) to Constraints. Drop "Keep it simple." Move the Bizerte investigation (L109) to a linked issue with an owner, and keep only "card must handle missing star data".

### 27. Links missing - Severity: Nit (structural), Nit (style)
* **Reviewer Lens:** `structural` #12, `style` N17
* **Affected Scope:** L3, L15-17, L41, L47, L57, L65, L73
* **Rationale & Recommendation:** Link Windy, Windfinder and the Dribbble shot. Make the mockup PNGs links. Link spec and CLAUDE.md sections.

### 28. Subjective framing - Severity: Nit (style)
* **Reviewer Lens:** `style` N3
* **Affected Scope:** L7, L25, L26, L27, L98
* **Rationale & Recommendation:** Replace "research tool", "Fastest answer", "loading well", "clutter" and "stays simple" with observable facts.

### 29. Raw colour names in a tokens-only spec - Severity: Nit (style)
* **Reviewer Lens:** `style` N4
* **Affected Scope:** L46, L51, L68
* **Rationale & Recommendation:** Write "hatched `error`" for "hatched red" and use the `outline` role for "grey". Write `--sb-radius-xl` for "28 px".

### 30. Collapse terms drift - Severity: Nit (style)
* **Reviewer Lens:** `style` N5
* **Affected Scope:** L36, L62, L81
* **Rationale & Recommendation:** Pick "collapsed".

### 31. Informal removal verbs - Severity: Nit (style)
* **Reviewer Lens:** `style` N6
* **Affected Scope:** L55, L63, L71
* **Rationale & Recommendation:** Write "is removed" for "goes" and "go".

### 32. Same user-facing string in two forms - Severity: Nit (style)
* **Reviewer Lens:** `style` N8
* **Affected Scope:** L71 vs L76; L90 vs L109
* **Rationale & Recommendation:** Use the CLAUDE.md string "From open data — not checked on site" in both places. Say whether "Stars not ready for this area" replaces the existing key.

### 33. Metaphor instead of rule; ranking criterion missing - Severity: Nit (style)
* **Reviewer Lens:** `style` N9
* **Affected Scope:** L70, L71
* **Rationale & Recommendation:** Write "only spots inside the visible map area are listed". Name the ranking criterion.

### 34. Jargon "depth 50 m out" - Severity: Nit (style)
* **Reviewer Lens:** `style` N11
* **Affected Scope:** L79
* **Rationale & Recommendation:** Write "depth 50 m from shore".

### 35. Heading pattern inconsistent - Severity: Nit (style)
* **Reviewer Lens:** `style` N16
* **Affected Scope:** L57, L65
* **Rationale & Recommendation:** Put "Replaces …" as the first body line, not in the heading.

### 36. Empty table header cell - Severity: Nit (structural)
* **Reviewer Lens:** `structural` #13
* **Affected Scope:** L23
* **Rationale & Recommendation:** Name the first column (for example "Option").

### 37. Mockup danger card adds elements the spec omits - Severity: Nit (structural, part of #10)
* **Reviewer Lens:** `structural` #10
* **Affected Scope:** L47; `02-today-danger.html`
* **Rationale & Recommendation:** List the "Dangerous today" label and "until about 18:00" in the spec, or remove them from the mockup.
