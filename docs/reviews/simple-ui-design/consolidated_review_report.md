# Consolidated Review Report: Simple "check and go" UI design

**Target:** `docs/superpowers/specs/2026-12-04-simple-ui-design.md` (L1-110, whole file)
**Flow:** EGM Uninterrupted Full Flow. Stages 5-8 ran. Stage 9 was not run: the file has no implementation-plan section, so DetailedRange is N/A.
**Inputs:** `zoom_out_report.md` (Stage 5, "Z5"), `comprehension_report.md` (Stage 6, "C6"), `critic_report.md` (Stage 7, "CR"), `intermediate_zoom_out_report.md` (Stage 8, "IZ").

## Reviewer Status

| Stage | Reviewer(s) | Status |
| --- | --- | --- |
| 5 Initial zoom out | `zoom-out`, `inventive-catalyst` | completed (both on second attempt after rate-limit failure) |
| 6 Comprehension | `comprehension` | completed |
| 7 Critic | `design`, `structural`, `style` | completed |
| 8 Intermediate zoom out | `zoom-out` | completed |
| 9 Implementation readiness | — | not run (no plan section in target) |

## Verdict

**NOT READY.** The direction is sound and all stages agree on it: answer first, reuse the existing score and safety code, no chart library. The gaps are on the safety path and the map's request cost.

The Stage 8 triage is applied: where a gap can be closed by cutting a feature or by one line, that is the recommended action. The Critic's proposed new sections (Goals, Architecture, Risks, Safety-states table) are rejected. Each real gap they point at is closed by a one- to three-line edit below. If all recommendations are taken, the document stays about the same length.

**Counts:** 2 Blocker, 9 Major, 12 Nit. 5 items need a product decision from the owner (marked **Decision needed**; one is a Blocker, two are Major, one is a Nit, one is inside a Major).

One code fact checked during consolidation: `fetchConditions` (`app/src/app/data/open-meteo.ts:11-23`) always downloads fresh data and uses the stored copy only after a failed fetch. The stored copy stays in use until its *last* forecast hour has passed, which can be days after it was fetched. So an old copy can still produce a "Good" verdict. This matters for D3.

---

## Decision needed (owner)

These items have more than one reasonable answer, and the stages disagree. The recommendation follows the Stage 8 triage (cut over add) unless noted.

### D1. Map marker colouring and the per-view ranking (Blocker B1)

| Option | What it means | Trade-off |
| --- | --- | --- |
| **A. Neutral markers (recommended, IZ B1)** | Markers keep today's style (structure / protected only). The bottom sheet lists `nearbyRanked` around the chosen place at a fixed 25 km, the same call as Today's "Best spots". Map day chips are removed. | No new requests and no new rules. Also closes the per-cell colour issue, dangerous-spot-shows-green, 5-vs-7 days and the no-WebGL list issue. Loses the Windy-style "colour on the map" look that the Research section admires. |
| B. Colour only cached cells (Z5 B1) | Colour markers whose cell is already fetched (Today place, saved spots). All others neutral. No fetching on pan. | Cheap in requests, but needs a legend for two marker states. Users see colour on some spots only, which may read as "the others are bad". Still needs the safety override (Z5 M2) and the per-cell wording (CR #6). |
| C. Colour everything, bounded (CR #5) | Cell cache keyed by run, debounce, minimum zoom, cell cap per settle, "not scored" marker, 429 handling. | Closest to the original design. Adds six mechanisms to a solo-developer, no-backend app. It also needs a fix to the caching gap noted above. |

### D2. Safety display: what the card shows when the main forecast and the ensemble disagree (Blocker B2)

| Option | What it means | Trade-off |
| --- | --- | --- |
| **A. Display rule only, no logic change (recommended, IZ M1)** | The card answers for now, with existing `rateNow` logic. If the current hour or any later hour today is red on the strip and the card is not already in danger, the card shows the existing caution line. A week bar or Day card is hatched only when the day has no safe 3-hour window (`ranking.ts:43-44` already does this). | Keeps L97 "Safety logic is unchanged" true. Stars can still show next to a red "Now" column, but always with a caution line, so the screen no longer contradicts itself silently. |
| B. A deterministic hit forces danger (CR #1, design lens) | A main-forecast fixed-limit hit puts the card into danger (no stars). The ensemble can only raise caution or danger earlier, never clear a hit. | Safest and fully consistent. Changes `rate-now.ts`, so L97 must be rewritten and spec/14 §5.3 touched. 14-review B2 already rated the current behaviour a Blocker, so this may be due anyway. It could be done as a separate safety fix rather than inside this UI design. |
| C. Two-value week bar (Z5 M1) | Bar height = best safe window, plus a hatched cap showing the share of dangerous hours. | Most information, but it is a new visual encoding that needs explaining. IZ rejects it. Not recommended. |

Whichever option is chosen, write it as 2-3 lines near L47. Do not add a states table.

### D3. Stale or offline data on the answer card (Major M1)

| Option | What it means | Trade-off |
| --- | --- | --- |
| A. Existing behaviour plus placement (IZ M2) | One line: the existing offline line with fetch time sits directly above the answer card. No forecast means no card. | No new rule. But as noted above, an offline copy can be days old and still show "Good" with stars. The age line is visible but does not change the verdict. |
| **B. One maximum age (recommended, middle ground)** | A + one rule: past a fixed age (owner picks, e.g. 6 h), the card hides stars and shows "No recent forecast, check conditions on site". Danger from old data still shows. | Matches 09-review M1 and 10-review M7 ("never all-clear without a fresh forecast"). Costs one constant, one i18n key in 3 catalogs and one boundary test. Drops Z5's second "amber" age and CR's Risks section. |
| C. Amber age + maximum age (Z5 M3) | Age chip past an amber age, no stars past a maximum age. | Most complete. Two numbers to own and more strings. |

### D4. Time-of-day word in the verdict sentence (Major M3)

| Option | What it means | Trade-off |
| --- | --- | --- |
| **A. Drop it (recommended, IZ M4)** | Verdict = the `stars.N` label ("Good", "Very good"). The "Best 17:00 – 19:30" line gives the "when". | Removes band boundaries, overlap and past-window rules, the `sunTimes` dependency and the fr/ar grammar problem. Loses the friendlier "Good this evening" headline that Principle 1 (L33) uses as its example. Update L33 and L88 examples. |
| B. Keep it, fully specified (CR #9, C6 #3) | Five bands in Africa/Tunis time with no gaps or overlaps, no-window and past-window fallbacks, and whole-sentence keys per quality and band (about 25 keys × 3 languages) or ICU select. | Keeps the headline tone. Adds a lot of strings and rules, and a day word when the window is tomorrow (CR #4). |

### D5. Protected spots on the map and the Spot page (Nit N10)

| Option | What it means | Trade-off |
| --- | --- | --- |
| A. Keep grey `block` markers and the protected Spot page (current text, L68, L82) | Users see where they must not fish. | Conflicts with CLAUDE.md "protected areas always excluded" and 09-review M7 unless the design says why restricted spots stay in `spots.json`. |
| **B. Polygon layer only (recommended)** | Protected areas show as an area layer. No protected spot markers or pages. | Matches CLAUDE.md. Removes L82 and the `block` marker branch. Needs a check that the pipeline already excludes them from `spots.json`. |

If A is kept, add one sentence with the reason and a pointer to v1 design §5.3.

---

## Prioritized action items

### 🔴 Blocker

#### B1. Map colouring and per-view ranking have no request limit (Decision needed: D1)
* **Affected lines:** L67-71 (Map), L102 ("no change to … data pipeline"); mockup `04-map.html`.
* **Problem:** Colouring every marker and ranking "within the map view" needs a forecast for every cell in view. That is 2 requests per cell, about 333 cells, and no fresh-data cache, so every pan or day-chip change repeats it. This breaks N-PERF-4 and the free tier. The plan's 50 km cap still means dozens of cells. Coloured markers also cause: per-cell colour presented as per-spot (CR #6), a dangerous jetty showing green or topping the list (Z5 M2, CR #7), a 5-day vs 7-day mismatch (Z5 N2), and no list without WebGL (CR #10). No ranking criterion is stated (C6 #10, CR #33).
* **Action (option A):** Replace L68-71 with:
  * "Markers show where spots are, styled by structure as today. No score colours."
  * "Bottom sheet: best spots within 25 km of the chosen place, ranked by stars then distance (`nearbyRanked`, the same list as Today's Best spots), with dangerous spots last and labelled."
  * Remove the Map day chips (L69) and update `04-map.html`.
  * "If the map cannot load, the sheet still shows the list."
* **Side fix (outside this doc):** the comment at `app/src/app/screens/spots/ranking.ts:30` ("each is cached per cell") is wrong. Fix it whichever option is chosen.

#### B2. Card, tiles, strip and week bars can contradict each other on safety (Decision needed: D2)
* **Affected lines:** L33-34, L47-51, L60, L89, L97.
* **Problem:** The card uses the ensemble share for the current hour only (`rate-now.ts:55-56`; danger at ≥ 30 %, caution at 10-30 %). Tiles, strip and week bars use the main forecast per hour. So the card can show "Good this evening" with stars next to a red tile and a hatched "Now" column. A dangerous hour later today does not reach a card titled "Fishing today". "Caution" has no trigger or sentence (L48). "Unsafe day" (L51) and day-level danger (L60) are undefined. State names drift: unsafe, dangerous, over a limit, Danger, Caution.
* **Action:** Write the chosen D2 rule as 2-3 lines after L48. Use two state names only, **danger** and **caution**, everywhere (L34, L49-51, L60). Define caution by pointing to spec/14 §5.3 (10-30 % of members). If option B is chosen, replace L97 with "Safety logic changes in one place: a fixed-limit hit on the main forecast forces danger (`rate-now.ts`)".

### 🟡 Major

#### M1. Stale or offline data does not reach the verdict (Decision needed: D3)
* **Affected lines:** L46-47, L53, L90.
* **Problem:** Data age sits on the last line (L53), below the fold. An old offline copy can still say "Good" with stars (see the code note under Verdict).
* **Action:** Move the age/offline line directly above the answer card. Add the D3 rule as one line under Today. Do not add a Risks section.

#### M2. Cut the "Calm sea / Rough sea" fallback
* **Affected lines:** L86, L90, L109.
* **Problem:** This is a new classifier with no thresholds, against "no new model" (L86). The plan improvises `hsM >= 1.0 || wind >= 30`. "Calm sea" reads as an all-clear, and it shows exactly where the app knows least (no percentiles, maybe null waves, maybe old data). All four stages flag it.
* **Action:** Replace L90 with: "No stars for this area: the card shows danger or caution if present, otherwise only 'Stars not ready for this area'. The three tiles carry the conditions." This removes the need to gloss "cell" and "percentiles" (C6 #4). Reject the Critic's sourced-thresholds alternative.

#### M3. Verdict sentence time-of-day rules are incomplete (Decision needed: D4)
* **Affected lines:** L33, L88, L92.
* **Problem:** Morning, afternoon and night have no bounds, and dawn ±1 h overlaps them. There is no rule for a window that spans two bands, is already past, falls tomorrow, or does not exist. "Poor today" breaks the pattern. Joining `{{quality}} {{when}}` breaks French and Arabic grammar. L88 names `stars.N`, but the plan creates `verdict.quality.*`.
* **Action (option A):** Replace L88 with "Verdict = the existing `stars.N` label. The best-window line gives the time." Update the L33 example. L92 then needs only the new keys for the stars-not-ready note, the danger sentence and the D3 line, if chosen.

#### M4. Danger sentence: which limits Today checks, and one wording
* **Affected lines:** L33, L47, L89.
* **Problem:** A place has no structure, so the reader cannot tell whether Today uses the rock/jetty limits or the "anywhere" limits. The rocks-or-water branch (L89) depends on this. L47 cites "S-10 item 2", but that item only says "DangerBanner if applicable". Z5 proposed a split card ("Rocks: stay off / Beach: good").
* **Action:** One line at L89: "Today uses the rock and jetty limits, the strictest (existing `placeFor`, `rate-now.ts:14-24`). A spot uses its own structure." Use one danger sentence everywhere (e.g. "Don't fish now"), and drop the rocks/water branch. Replace "S-10 item 2" with links to the CLAUDE.md safety row and spec/14 §5.3. Reject the split verdict.

#### M5. Danger card details are wrong or undefined
* **Affected lines:** L47; mockup `spec/mockups/simple/src/02-today-danger.html`.
* **Problem:** "27 of 31 forecast runs agree" is wrong: ECMWF has 51 members. Also, "agree" reads as a minority at 16 of 51, and waves have no ensemble, so a waves-only danger reads "51 of 51". "Calmer tomorrow from 09:00" has no definition: the plan uses 3 safe hours on the main forecast while danger comes from the ensemble share. "Hit values" is jargon. The mockup adds "Dangerous today" and "until about 18:00", which the text does not list.
* **Action:** At L47, write: "N of M forecasts say dangerous (M from the data, weather variables only)", "the values over the limit", and "next safe window: the first 3 hours with no danger and no caution; otherwise 'No safe time in the forecast'". Make the mockup match: 51 members, and remove the two extra elements or list them.

#### M6. Day detail: reuse the hour strip instead of 2-hour rows
* **Affected lines:** L50, L59-63; mockups `01-today.html`, `02-today-danger.html`, `03-day.html`.
* **Problem:** 2-hour rows are a third way to draw time. They need a merge rule and can hide a dangerous hour between rows. The Today strip is 1-hourly in mockup 01 and 2-hourly in mockup 02, and its horizon is unstated. "Best hours" is undefined.
* **Action:** Replace L61 with "The same hour strip as Today, for that day's 24 hours". At L50, state "1-hour columns, next 24 hours". Make mockups 02 and 03 match. With three users, the strip now meets the v1 design §5.2 "3+ screens" rule for `shared/` (see N1).

#### M7. No supersession header
* **Affected lines:** L1-3, L29, L55-57, L65.
* **Problem:** The design replaces spec 09 S-10, S-11, S-20, S-21 and v1 design §5.5 rows Today, Forecast and Spots. It removes "In season", the chart and table, and the Spots tab without saying so. 09-review B1 asks for exactly this. L29 attributes the decision to "the user" with no record.
* **Action:** Under the H1, add `Status: draft`, `Supersedes: spec 09 §4 S-10, S-11, S-20, S-21; v1 design §5.5 rows Today, Forecast, Spots`, and `Authority: CLAUDE.md`. Change L29 to "Decision (2026-12-04): A." Add one pointer line in v1 design §5.5 (that is a separate edit, outside this report). Reject alternatives for every removal (CR #17).

#### M8. Species dropdown scope is unstated
* **Affected lines:** L45, L55, L59, L68.
* **Problem:** The design does not say what the species choice changes, or whether Today, Day and Spot share it. That decides how much rating work each screen does.
* **Action:** One line after L45: "One saved choice. It drives Today, Day and Spot. Best spots and the Map list always use Any fish."

#### M9. The Spot page silently loses its week view
* **Affected lines:** L57, L73-82.
* **Problem:** The current spot page and v1 design §5.5 have a 7-day view. The new Spot layout has none, yet the plan links week bars to `/forecast`. Day detail entry points are not listed.
* **Action:** Add one row after L80: "This week: opens Day detail for this spot." This makes Today week bars and Spot the two entry points to Day detail.

#### M10. Principles 3 and 4 are broken by the screens they govern
* **Affected lines:** L35-36 against L46, L50, L53.
* **Problem:** "At most three numbers in view" is broken by the window times, the strip and the footer line. "Closed by default" is broken by L53, which shows tide and sun inline. A rule the doc breaks will be ignored.
* **Action:** L35: "At most three headline tiles: wind, waves, sea temperature (depth on a spot)." L36: "Everything else is collapsed. A one-line summary may show."

### 🟢 Nit

#### N1. Shared pieces
* **Affected lines:** L98.
* **Action:** After M6 and B1, write: "Shared: the answer card and the hour strip (Today, Day, Spot). Week bars stay in `screens/today/`." This matches CLAUDE.md "prefer a little duplication". Reject the Architecture section.

#### N2. Accessibility, one line
* **Affected lines:** L34 (add after).
* **Action:** "Every colour cell, bar and marker has a text label (stars and danger state)." Reject the colour-vision palette study. The palette belongs to `design/`.

#### N3. Wording errors
* **Affected lines:** L7, L45, L82, L103.
* **Action:** L7: "six cards" lists five, so name the governorate card or write "five". L45 and L82: "today" means "currently", so replace it. L103: "No new features" becomes "No new data sources, model or settings".

#### N4. Confidence on the answer card
* **Affected lines:** L46.
* **Action:** Decide in the doc. Recommended: one word ("low confidence") only when confidence is low, otherwise nothing. The plan re-adds a confidence line, so align the plan.

#### N5. Map search pill
* **Affected lines:** L69.
* **Action:** Make it the same place dropdown as Today (governorates and "my location"), with no free-text search and no Nominatim. Under D1 option A, consider removing it.

#### N6. Bottom sheet interaction
* **Affected lines:** L70, L108.
* **Action:** "Tap the handle to expand." Remove the CDK drag option and L108.

#### N7. Two alert entry points on Spot
* **Affected lines:** L75, L81.
* **Action:** Remove the bell from L75. Keep the collapsed alert row.

#### N8. "Left to the builder" mixes a decision and a bug
* **Affected lines:** L105-109.
* **Action:** Move the 480 px column to Constraints. Move the Bizerte investigation (L109) to an issue or to the plan. The card rule is already covered by M2.

#### N9. Spot page details
* **Affected lines:** L78-79.
* **Action:** Say that "Start fishing" starts a session (existing flow). Write "depth 50 m from shore". Gloss `shoreNormalDeg` and the onshore/offshore angle convention, or point to 14-review M12. Navigate opens a `geo:` intent on Android and a maps URL on the PWA.

#### N10. Protected spots (Decision needed: D5)
* **Affected lines:** L68, L82.
* **Action:** Apply the D5 choice.

#### N11. Same label in two forms
* **Affected lines:** L71, L76.
* **Action:** Use the CLAUDE.md string "From open data — not checked on site" in both places.

#### N12. Raw colour names and sizes
* **Affected lines:** L46, L51, L68.
* **Action:** "hatched red" becomes "hatched `error`". "grey" becomes the `outline` role. "28 px radius" becomes `--sb-radius-xl`. CLAUDE.md requires roles, never raw values.

---

## Conflicts between stages and how they were resolved

| Topic | Positions | Resolution |
| --- | --- | --- |
| Map markers | Z5: colour cached cells only, safety override marker. CR: six bounding mechanisms. IZ: cut colouring. | Owner decision D1. Recommend IZ's cut: it closes five other findings at once. |
| Safety display | CR: states table and force danger on a deterministic hit (changes `rate-now.ts`). Z5: hatched cap on week bars. IZ: display rule only, no logic change. | Owner decision D2. Recommend IZ's rule inside this design. Raise a deterministic-hit fix separately, because 14-review B2 already wants it. Reject the hatched cap and the table. |
| Stale data | Z5: amber age + maximum age. CR: Risks section. IZ: existing behaviour is enough. | Owner decision D3. The IZ claim was checked against `open-meteo.ts`: the offline copy is bounded only by its last forecast hour, not by its age. So recommend one maximum age, with no Risks section. |
| Today danger wording | Z5: split rocks/beach card. CR: strictest class. IZ: strictest class is already the code (`placeFor`). | Strictest class, one sentence (M4). Split card rejected as a third card variant. |
| Calm/Rough fallback | CR: keep with sourced thresholds. Z5, C6, IZ: cut or question. | Cut (M2). |
| Verdict time bands | C6, CR: define bands and keys. IZ: drop the time word. | Owner decision D4. Recommend dropping it. |
| Day detail rows | CR: merge rule for 2-hour rows. IZ: reuse the hour strip. | Reuse the strip (M6). It removes the merge rule and fixes the shared-pieces count. |
| New sections | CR: Goals, Architecture, Risks, Safety states. IZ: reject. | Rejected. Each underlying gap is closed by a line-level item. Acceptance checks belong in the plan's Review Focus. |
| Severity differences | Principles (C6, CR Major; IZ Nit). Spot week view (CR Major; IZ Nit). Accessibility (CR Major; IZ Nit). "No new features" (CR Major; IZ Nit). | Principles and Spot week view stay Major: a self-broken rule and silent content loss, both cheap to fix. Accessibility and the wording item become Nits: each is a one-line fix with no safety impact. |
| Map ranking cost (CR #5 Major vs Z5/IZ Blocker) | — | Blocker. It breaks N-PERF-4 and the free tier at first map open. |

---

## Traceability Matrix

| Report | Raw id | Consolidated item / disposition |
| --- | --- | --- |
| Z5 | B1 | B1, D1 |
| Z5 | M1 | B2, D2 (hatched cap = option C, not recommended) |
| Z5 | M2 | B1, D1 option B (moot under option A) |
| Z5 | M3 | M1, D3 option C |
| Z5 | M4 | M4 (split verdict rejected) |
| Z5 | M5 | M2 |
| Z5 | M6 | M7 |
| Z5 | M7 | M8 |
| Z5 | N1 | M5 |
| Z5 | N2 | B1 (Map day chips removed) |
| Z5 | N3 | M10 |
| Z5 | N4 | N4 |
| Z5 | N5 | N5 |
| Z5 | N6 | N6 |
| Z5 | N7 | N7 |
| Z5 | N8 | N8 |
| Z5 | N9 | M6 (strip horizon) |
| C6 | #1 | M4 |
| C6 | #2 | B2 |
| C6 | #3 | M3, D4 |
| C6 | #4 | M2 |
| C6 | #5 | M10 |
| C6 | #6 | N3 |
| C6 | #7 | B1 |
| C6 | #8 | M5 ("hit values", ensemble count); "existing reasons" rejected as clear enough |
| C6 | #9 | B2 |
| C6 | #10 | B1 (ranking criterion) |
| C6 | #11 | N9 |
| C6 | #12 | Rejected (L3 already names the folder; low value) |
| CR | #1 | B2, D2 option B (states table rejected) |
| CR | #2 | M1, D3 (Risks section rejected) |
| CR | #3 | M5, M4 (citation) |
| CR | #4 | B2 (card horizon), D4 option B (day word) |
| CR | #5 | B1, D1 option C |
| CR | #6 | B1 (moot under option A; else state "stars for this area" and fix mockup `s5`/"4") |
| CR | #7 | B1 (dangerous spots last and labelled in the list) |
| CR | #8 | M2 (thresholds alternative rejected) |
| CR | #9 | M3, D4 |
| CR | #10 | B1 (list without map) |
| CR | #11 | M6, M5 (mockup elements) |
| CR | #12 | N2 (CVD study rejected) |
| CR | #13 | M7 |
| CR | #14 | N1, M8 (Architecture section rejected) |
| CR | #15 | Rejected (Goals section; acceptance items stay in plan Review Focus) |
| CR | #16 | M10 |
| CR | #17 | M7 (L29 attribution only; alternatives rejected) |
| CR | #18 | N3 |
| CR | #19 | M9 |
| CR | #20 | N3 |
| CR | #21 | M4 |
| CR | #22 | N10, D5 |
| CR | #23 | N5 (search), N9 (onshore, Navigate); session banner/offline line on Today folded into M1 |
| CR | #24 | N3 |
| CR | #25 | B1 |
| CR | #26 | N8 |
| CR | #27 | Rejected (links; IZ N12: not worth the effort) |
| CR | #28 | Rejected (subjective framing; IZ N12) |
| CR | #29 | N12 |
| CR | #30 | Rejected (collapse term drift; becomes minor once M10 says "collapsed") |
| CR | #31 | Rejected (verb choice; IZ N12) |
| CR | #32 | N11 (second half moot after M2) |
| CR | #33 | B1 |
| CR | #34 | N9 |
| CR | #35 | Rejected (heading pattern) |
| CR | #36 | Rejected (empty table header; IZ N12) |
| CR | #37 | M5 |
| IZ | B1 | B1, D1 option A |
| IZ | M1 | B2, D2 option A |
| IZ | M2 | M1, D3 option A |
| IZ | M3 | M2 |
| IZ | M4 | M3, D4 option A |
| IZ | M5 | M4 |
| IZ | M6 | M6 |
| IZ | M7 | M7 |
| IZ | M8 | M8 |
| IZ | N1 | Applied as resolution policy (new sections rejected) |
| IZ | N2 | N1 |
| IZ | N3 | M10 |
| IZ | N4 | N4 |
| IZ | N5 | M9 |
| IZ | N6 | N7 |
| IZ | N7 | N6 |
| IZ | N8 | N8 |
| IZ | N9 | N5 |
| IZ | N10 | M5 |
| IZ | N11 | N2 |
| IZ | N12 | N3 |
| IZ | Audit: `ranking.ts:30` wrong cache comment | B1 side fix (outside this doc) |
