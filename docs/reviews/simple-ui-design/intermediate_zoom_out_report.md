# Goldfish Review Report: Stage 8 Intermediate Zoom Out

**Target:** `/home/najmedine-mannaii/Documents/albahaar-clone/docs/superpowers/specs/2026-12-04-simple-ui-design.md` (L1-110, full file)

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `zoom-out` | completed |

Severity breakdown: 1 Blocker, 8 Major, 12 Nits.

## Overall verdict

The target appears unchanged since Stage 5. It is still a simple "check and go" design: 110 lines, answer first, reuses the existing score and safety code, and uses no chart library.

The bigger risk now comes from the review stages themselves. If the Critic's fixes are applied as written, the doc would gain Goals, Architecture and Risks sections (7 rows), a 4x5 safety-states table, 25 whole-sentence verdict keys, map cache/debounce/zoom-limit/429 handling, a colour-vision palette study, and alternatives for every removal. That would make it a research-grade spec. Most gaps close better by cutting features than by adding rules.

**Status: NOT READY**, because of 1 Blocker and a few one-line decisions. Every fix below makes the doc shorter or keeps its length.

The reviewer read the persona, the standard, the target, `CLAUDE.md`, the mockups README, the plan, the three earlier stage reports and the relevant parts of the 09 consolidated report. It checked code in `app/src/app/shared/rate-now.ts`, `app/src/app/score/safety.ts`, `app/src/app/screens/spots/ranking.ts` and `app/src/app/data/open-meteo.ts`. It did not open the 10, 14 or seabite-v1 consolidated reports; it relied on how the earlier stage reports cite them.

### Audit of earlier stages

- **Useful catches added after the first zoom-out:**
  - card vs tiles contradiction between the main forecast and the ensemble (Critic #1)
  - stars are per cell, not per spot (Critic #6)
  - 2-hour rows can hide a dangerous hour (Critic #11)
  - the Spot page loses its week view (Critic #19)
  - shared pieces break the "3+ screens" rule of design §5.2 (Critic #14)
  - time-of-day bands have gaps (Comprehension #3)
  - Caution is undefined (Comprehension #2)
- **Scope creep added by the stages:** the list in the verdict above, plus Critic #1's proposal to change `rate-now.ts` and the split verdict card (Stage 5 M4).
- **Missed by every stage:** `fetchConditions` (`open-meteo.ts:11-16`) always downloads a fresh forecast. Its stored copy is used only offline. The comment at `ranking.ts:30` ("each is cached per cell") is wrong, so every map move re-downloads every cell in view.

## Prioritized Findings (Blockers -> Major -> Nits)

### B1. Coloured map markers and per-view ranking have no request limit - Severity: Blocker
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L67-71 (Map), L102
* **Discrepancy Description**: Colouring every marker and ranking "within the map view" needs a forecast download for every cell in view. Each cell costs 2 requests, there are about 333 cells, and there is no fresh-data cache. Every pan or day-chip change repeats all of it. The plan (Task 6) improvises a 50 km limit. Critic #5 answers with six new mechanisms: a cache keyed by forecast run, debounce, a minimum zoom, a per-request cell limit, a "not scored" marker and 429 handling. Coloured markers also cause Critic #6 (per-cell colour), Critic #7 and Stage 5 M2 (a dangerous spot shows green).
* **Rationale & Recommendation**: Cut. Markers stay neutral, coloured only by structure or protected status as today. The bottom sheet lists `nearbyRanked` around the chosen place at a fixed 25 km: the same call and data as Today's "Best spots", so no new requests. Remove the Map day chips (L69). This also closes Critic #6 and #7, Stage 5 M2 and N2 (5 vs 7 days), and Critic #10 (no WebGL means no list). Add one line: "The Map shows where spots are; the ranking is the list."

### M1. Safety display: state one rule, not a table - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L34, L47-51, L60, L97
* **Discrepancy Description**: The card uses the ensemble share for the current hour (`rate-now.ts:55-56`). Tiles, strip and week bars use the main forecast for each hour. So "Good this evening" with stars can sit next to a red "Now" column. A later dangerous hour today is not reflected on the card (Stage 5 M1). The Critic's fix (a 4x5 safety-states table plus a change to `rate-now.ts`) is creep and breaks the doc's "safety unchanged" rule (L97).
* **Rationale & Recommendation**: Add three lines near L47; no table, no change to `safety.ts` or `rate-now.ts`. (1) The card answers for now. If the current hour or any later hour today is red on the strip, and the card is not already in danger, it shows the existing caution line. (2) A week bar or Day card is hatched only when the day has no safe 3-hour window (the plan's rule; `ranking.ts:43-44` already does this). (3) Use "N of M forecasts say dangerous" (wording from `safety.ts:30`), with M taken from the data. Reject Stage 5's hatched cap showing the share of dangerous hours.

### M2. Stale or offline data: point to existing behaviour, no Risks section - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L46, L53 (Critic #2 asks for a new section)
* **Discrepancy Description**: The design does not say how stale data reaches the card. The Critic wants a 7-row Risks section; Stage 5 wants an amber age, a maximum age and owners. The code already handles most of this: `fetchConditions` returns a stored copy only while it still covers now, otherwise null, and the screen shows "Data unavailable". Today already has an offline line with the fetch time.
* **Rationale & Recommendation**: One line under Today: "Offline: the existing offline line with the fetch time sits directly above the answer card. No current forecast means no card." Drop the Risks section and the age thresholds.

### M3. Cut the "Calm sea / Rough sea" fallback - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L90 (also L86, L109)
* **Discrepancy Description**: A new rule with no thresholds; the plan's `hsM >= 1.0 || wind >= 30` is labelled "implementer's call". "Calm sea" reads as an all-clear exactly where the app knows least. All three earlier stages flag it; the Critic's fix adds thresholds, a "Waves unknown" state and a check order.
* **Rationale & Recommendation**: Delete it. Without stars, the card shows danger or caution if present; otherwise only "Stars not ready for this area", and the three tiles carry the conditions. No thresholds, no new keys.

### M4. Drop the time-of-day word from the verdict - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L88, L92 (Comprehension #3, Critic #9)
* **Discrepancy Description**: Five time bands need boundaries, overlap rules, and "already past" / "no window" fallbacks. The Critic's answer is 5x5 whole-sentence keys in 3 languages (75 strings) or ICU select. Joining "{{quality}} {{when}}" breaks French and Arabic grammar. All of this restates the "Best 17:00 – 19:30" line already on the card.
* **Rationale & Recommendation**: Verdict = the existing `stars.N` label ("Good", "Very good"). The best-window line below gives the "when". Removes `dayPeriod`, the band rules, the `sunTimes` dependency and the grammar problem.

### M5. Today's danger wording: one sentence is enough - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L89 (Stage 5 M4 split verdict, Critic #21)
* **Discrepancy Description**: Stage 5 proposes a split "Rocks: stay off / Beach: good" card, a third card variant. The code already settles this: `placeFor` (`rate-now.ts:14-24`) uses `rocks`, the strictest limits, for any place that is not a spot. The rocks/water branch matters only on the Spot page.
* **Rationale & Recommendation**: Write "Today uses rock and jetty limits (strictest) — existing `placeFor`". Use one danger sentence everywhere (for example "Don't fish now") and drop the rocks/water branch. Reject the split verdict.

### M6. Day detail: reuse the hour strip instead of 2-hour rows - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L59-63
* **Discrepancy Description**: 2-hour rows are a third way to draw time, after the strip and the week bars. They need a merge rule and can hide a dangerous hour (Critic #11). Meanwhile `hour-strip` has only 2 users, below the 3+ rule of design §5.2 (Critic #14).
* **Rationale & Recommendation**: Day detail = day chips + answer card + the same hour strip for that day's 24 hours. Removes the merge rule and the hidden-hour risk; the strip then has 3 users, which justifies sharing it.

### M7. Supersession header (cheap, still missing) - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L1-3 (Stage 5 M6, Critic #13)
* **Discrepancy Description**: The doc does not state what it replaces or which source has authority.
* **Rationale & Recommendation**: Add three lines: `Status`, `Supersedes: spec 09 S-10, S-11, S-20, S-21; v1 design §5.5 rows Today, Forecast, Spots`, `Authority: CLAUDE.md`. Reject Critic #17's linked decision record and alternatives for every removal.

### M8. Species dropdown scope (still unresolved) - Severity: Major
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L45, L55, L59
* **Discrepancy Description**: The doc does not say which screens the species choice drives.
* **Rationale & Recommendation**: One line: "One saved choice; drives Today, Day and Spot. Best spots and the Map list always use Any fish." This keeps ranking cost fixed.

### N1. Reject the Critic's new sections - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** whole doc
* **Discrepancy Description**: Goals, Architecture, Risks and Safety-states sections were proposed.
* **Rationale & Recommendation**: M1-M8 cover the real gaps in about 10 lines. Acceptance checks belong in the plan's Review Focus.

### N2. Shared-pieces rule - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L98
* **Discrepancy Description**: The shared-pieces list does not meet the 3+ screens rule.
* **Rationale & Recommendation**: After M4 and M6, only the answer card and the hour strip are shared (3 screens each). Week bars stay in `screens/today/`, per CLAUDE.md "prefer a little duplication". Say so in L98.

### N3. Principles 3 and 4 wording - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L35-36
* **Discrepancy Description**: The principles are stricter than the screens they describe.
* **Rationale & Recommendation**: L35: "at most three headline tiles". L36: "details collapsed; a one-line summary may show".

### N4. Confidence line - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L46
* **Discrepancy Description**: The plan re-adds a confidence line the doc does not decide on.
* **Rationale & Recommendation**: Show one word only when confidence is low, or drop it. Decide in the doc.

### N5. Spot has no week view - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L73-82
* **Discrepancy Description**: The Spot page loses its week view.
* **Rationale & Recommendation**: Add one "This week" row that opens Day detail for that spot. Nothing else.

### N6. Spot alerts: two entry points - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L75
* **Discrepancy Description**: Both a bell and a collapsed alert row lead to alerts.
* **Rationale & Recommendation**: Keep the collapsed alert row and remove the bell.

### N7. Bottom sheet interaction - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L70, L108
* **Discrepancy Description**: The CDK drag option adds an open choice.
* **Rationale & Recommendation**: Write "tap the handle to expand" and remove the drag option.

### N8. Bizerte bug in a design doc - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L109
* **Discrepancy Description**: A bug note sits in the design.
* **Rationale & Recommendation**: Move it to an issue or the plan.

### N9. Map search pill - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** Map section
* **Discrepancy Description**: The search pill's behaviour is unclear.
* **Rationale & Recommendation**: Make it the same place dropdown as Today, with no free-text search. After B1, consider removing it.

### N10. Danger example numbers - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L47 and mockup `spec/mockups/simple/src/02-today-danger.html`
* **Discrepancy Description**: "27 of 31" is wrong (the ensemble has 51 members) and "agree" misleads.
* **Rationale & Recommendation**: Use "N of M forecasts say dangerous".

### N11. Accessibility - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** whole doc
* **Discrepancy Description**: No accessibility line.
* **Rationale & Recommendation**: One line: every colour cell, bar and marker has a text label (the plan already sets `aria-label`). Reject the colour-vision palette study; the palette belongs to `design/`.

### N12. Wording fixes - Severity: Nit
* **Reviewer Lens:** `zoom-out`
* **Affected Scope:** L103, L7, L45, L82
* **Discrepancy Description**: Small wording errors.
* **Rationale & Recommendation**: "No new features" -> "No new data, model or settings". Fix "six cards" (five are listed). Replace "today" with "currently" where it means the current screens. Skip the remaining Critic style nits (Dribbble links, verb choice, empty table header): not worth the review effort.
