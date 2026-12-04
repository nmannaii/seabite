# Simple "check and go" UI — design

Date: 2026-12-04. Status: revised after review ([`docs/reviews/simple-ui-design/consolidated_review_report.md`](../../reviews/simple-ui-design/consolidated_review_report.md)).
Supersedes: spec 09 §4 S-10, S-11, S-20, S-21; v1 design §5.5 rows Today, Forecast and Spots. Authority: `CLAUDE.md` wins where they conflict.
Mockups: [`spec/mockups/simple/`](../../../spec/mockups/simple/) (`overview.png`, sources in `src/`, re-render with `render.sh`).

## Why

The app works, but it reads like a research tool. Today is a stack of six cards of equal weight (governorate picker, now, tide, sun and moon, in season, nearby) with no answer; when stars are missing, the top card is a sentence saying so. The forecast opens with 13 species chips, then a day strip, a chart and a 24-row table. The spots screen puts two rows of day chips and distance chips under the map.

Seabite is a "check and go" app: open it, know in five seconds whether it is worth going, when, and where.

## Research (2026-12-04)

| Reference | What we take |
|----|----|
| Windy (windy.com) | Map is the screen; search on top; time along the bottom; values read as colour before numbers |
| Windfinder (spot forecast) | Compact hour columns; one coloured cell per value; arrows for direction |
| Dribbble, "Fishing Forecast Mobile iOS App Design" (Purrweb) | One sentence as the headline ("Saturday rises above the week"), one big score, one bar per day, two key numbers; everything else one tap deeper |

Shared pattern: **answer first, colour over numbers, details on demand.**

## Approaches

| | Approach | Trade-off |
|----|----|----|
| **A (chosen)** | **Answer first.** Today opens on a verdict card; the map is the second tab | Fastest answer; works without the map or offline tiles |
| B | Map first (Windy style). Home is the map with spots coloured by score | Closest to Windy, but home depends on the map and offline tiles, and colouring every spot needs a forecast per cell (about 333 cells), which the free Open-Meteo tier cannot carry |
| C | Keep the screens, restyle only | Least work, but keeps the clutter: the problem is hierarchy, not styling |

Decision (2026-12-04, owner): A.

## Principles

1. One answer per screen, at the top, in a word or a short sentence: "Good", "Don't fish now".
2. Colour carries the score: the five `--sb-score-*` colours, plus a hatched `error` pattern for danger. Numbers sit under the colour, never instead of it. Every coloured cell, bar and marker also has a text label (stars or danger), so colour is never the only signal.
3. At most three headline tiles: wind, waves, sea temperature (depth on a spot).
4. Everything else is collapsed: tide, sun and moon, rules, corrections, alerts. A one-line summary may show.
5. Tabs: **Today, Map, Log, Settings**. "Spots" becomes "Map". Stats stays under Log.

## Safety display (decision 2026-12-04, owner)

Two states only, everywhere: **danger** and **caution**. The limits are the fixed ones in `CLAUDE.md` (Safety row); the ensemble rule is spec 14 §5.3.

- **Danger** for an hour: the main forecast breaks a fixed limit, **or** 30 % or more of the ensemble members do. A main-forecast hit can never be cleared by the ensemble.
- **Caution** for an hour: 10–30 % of the ensemble members break a limit.
- The answer card answers for **now**. If a later hour today is in danger, the card shows a caution line: "Dangerous from 15:00".
- A day (week bar, Day detail card) is **danger** when it has no safe 3-hour window.
- A place that is not a spot uses the rock and jetty limits, the strictest (existing `placeFor`). A spot uses its own structure.

This is the one logic change in this design: today `rateNow` decides danger from the ensemble share alone, so the card could show stars beside a red hour (`shared/rate-now.ts`).

## Old data (decision 2026-12-04, owner)

A forecast older than **12 hours** (my call on the number) hides the stars and best windows. The card then says "No recent forecast — check conditions on site" and shows the fetch time. Danger and caution from the old forecast still show. Today an offline copy stays in use until its last forecast hour passes, which can be days later.

The data age line ("Open-Meteo · updated 5 min ago", or the offline line) sits directly above the answer card.

## Screens

### Today (`01-today.png`, `02-today-danger.png`)

From top to bottom:

1. **Top bar:** the place as a dropdown (it opens the governorate list that is a card at present) and a species dropdown ("Any fish"), which replaces the 13 chips. The species choice is one saved setting; it drives Today, Day detail and Spot. Best spots and the Map list always use "Any fish". The dropdown lists species in season first.
2. **Data age line** (see Old data).
3. **Answer card** (`primary-container`, `--sb-radius-xl`): "Fishing now", the verdict, stars, "Best 17:00 – 19:30", a "Why?" text button that opens the existing reasons, and one line naming the main reasons. "Low confidence" shows only when confidence is low.
   - **Danger:** the card turns `error-container`: "Don't fish now", the values over the limit ("Gusts 52 km/h"), "N of M forecasts say dangerous" (M = ensemble members, weather variables only; omitted when the hit is from the main forecast alone), and the next safe window: the first 3 hours in a row with neither danger nor caution, e.g. "Calmer tomorrow from 09:00", or "No safe time in the forecast". No stars.
   - **Caution:** the stars card keeps a `tertiary-container` line inside it with the reason ("Some forecasts show gusts over 45 km/h", or "Dangerous from 15:00").
4. **Three tiles:** wind (arrow, gusts), waves (period), sea temperature. A tile over a fixed limit turns `error-container`.
5. **Hour strip:** 1-hour columns for the next 24 hours, eight in view, scrolling sideways. Rows: fish (score colour), wind, waves. A danger hour is hatched `error`; on a danger day the wind row shows gusts and over-limit values are bold `error`.
6. **This week:** seven bars. Height and colour come from the day's best stars. The best day is highlighted in `tertiary-container`; a danger day is hatched `error`. Tapping a day opens Day detail.
7. **Best spots near you:** up to 3 rows, then a "Map" link.
8. One collapsed line: tide, sunset, moon. It replaces the Tide and Sun and moon cards.

The "In season" card goes (in-season species move to the top of the species dropdown).

### Day detail (`03-day.png`), replaces the 7-day forecast screen

Opened from a Today week bar or from "This week" on a Spot.

- Day chips at the top (the same seven days as the week bars), with the species dropdown in the top bar.
- An answer card for the day: verdict, stars and best windows, or danger per the Safety display rules.
- The same hour strip as Today, for that day's 24 hours.
- Tide, sun and moon sit in one collapsed row.
- The hour chart and the 24-row table go.

### Map (`04-map.png`), replaces Spots

- The map fills the screen under the status bar.
- Markers show where spots are, styled by structure as at present. **No score colours** (decision 2026-12-04, owner): colouring every marker needs a forecast for every cell in view.
- Spots inside a protected area keep their grey (`outline` role) "no fishing" marker and get no stars. Users see where they must not fish; these spots are never ranked or rated (`CLAUDE.md`: protected areas always excluded from fishing spots).
- One overlay: the same place dropdown as Today, plus "my location". No free-text search, no day chips.
- **Bottom sheet**, peeking: "Best near you today", the spots within 25 km of the chosen place, ranked by stars then distance, with danger spots last and labelled (`nearbyRanked`, the same list as Today's Best spots). Tap the handle to expand. If the map cannot load, the sheet still shows the list.
- The radius chips go.

### Spot (`05-spot.png`)

- Top bar: back, name.
- Subtitle: structure, facing, distance, and "From open data — not checked on site".
- The same answer card as Today, for this spot.
- Two big actions: **Navigate** (filled; a `geo:` link on Android, a maps URL on the PWA) and **Start fishing** (tonal; starts a session, the existing flow).
- Tiles: wind (onshore or offshore, from the angle between the wind and the spot's shore normal `shoreNormalDeg`), waves, depth 50 m from shore.
- The hour strip.
- This week: opens Day detail for this spot.
- Collapsed rows: alert threshold, rules and legal sizes, suggest a correction.
- A protected spot keeps the existing `block` banner instead of the answer card, with no fishing actions.

## Verdict

Built from data that already exists, with no new model:

- The verdict is the existing `stars.N` label ("Good", "Very good"). The best-window line gives the time.
- Danger: "Don't fish now", one sentence for every structure.
- **No stars for this area** (no percentiles for its cell): the card shows danger or caution if present, otherwise only "Stars not ready for this area". The three tiles carry the conditions. The card is never empty.

New keys in all three catalogs (en, fr, ar): the danger sentence, "N of M forecasts say dangerous", the next-safe-window lines, the caution lines, "Dangerous from {{time}}", "No recent forecast — check conditions on site", "Stars not ready for this area". Arabic mirrors the layout, and numbers stay left-to-right.

## Constraints

- Design tokens and roles only (`design/theme.css`), Material Symbols, no emoji, light theme by default (`CLAUDE.md`, `design/README.md`).
- Safety logic changes in one place only (Safety display: a main-forecast hit forces danger). The fixed limits and ensemble thresholds stay as they are.
- Request budget: no screen fetches more cells than now. The Map list uses the same 25 km `nearbyRanked` request as Today.
- The code stays simple: one folder per screen. Shared: the answer card (replaces `shared/now-rating`) and the hour strip, because Today, Day and Spot use both. Week bars stay in `screens/today/`. Plain HTML and CSS, no chart library.
- Phone first. The PWA on desktop centres a 480 px column.

## Non-goals

- No new data sources, score model, settings or alert rules.
- Log, session, stats and settings keep their content (a later pass can apply the same principles).

## Left to the builder

- Fix the wrong comment at `app/src/app/screens/spots/ranking.ts:30` ("each is cached per cell"): `fetchConditions` downloads fresh data every time and uses the stored copy only after a failed fetch.
- Bizerte showed "Stars are not available yet for this area" in local dev. Track it as a separate bug; the card handles it either way.
