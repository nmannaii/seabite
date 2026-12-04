# Simple "check and go" UI — design

Date: 2026-12-04. Mockups: [`spec/mockups/simple/`](../../../spec/mockups/simple/) (`overview.png`, sources in `src/`, re-render with `render.sh`).

## Why

The app works, but it reads like a research tool. Today is a stack of six cards of equal weight (now, tide, sun and moon, in season, nearby) with no answer; when stars are missing, the top card is a sentence saying so. The forecast opens with 13 species chips, then a day strip, a chart and a 24-row table. The spots screen puts two rows of day chips and distance chips under the map.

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
| B | Map first (Windy style). Home is the map with spots coloured by score | Closest to Windy, but home depends on the map and offline tiles loading well, and "should I go?" needs a tap |
| C | Keep the screens, restyle only | Least work, but keeps the clutter: the problem is hierarchy, not styling |

The user chose to go ahead with A.

## Principles

1. One answer per screen, at the top, as a sentence: "Good this evening", "Stay off the rocks".
2. Colour carries the score: the five `--sb-score-*` colours plus a hatched `error` pattern for unsafe hours. Numbers sit under the colour, never instead of it.
3. At most three numbers in view: wind, waves, sea temperature (depth on a spot).
4. Everything else is one tap away and closed by default: tide, sun and moon, rules, corrections, alerts.
5. Tabs: **Today, Map, Log, Settings**. "Spots" becomes "Map". Stats stays under Log.

## Screens

### Today (`01-today.png`, `02-today-danger.png`)

From top to bottom:

1. **Top bar:** the place as a dropdown (it opens the governorate list that today is a card) and a species dropdown ("Any fish"), which replaces the 13 chips.
2. **Answer card** (`primary-container`, 28 px radius): "Fishing today", a verdict sentence, stars, "Best 17:00 – 19:30", a "Why?" text button that opens the existing reasons, and one line naming the main reasons.
   - **Danger:** the card turns `error-container`: "Stay off the rocks" with the hit values and the ensemble agreement ("27 of 31 forecast runs agree"), plus the next safe window ("Calmer tomorrow from 09:00"). No stars are shown. This follows the CLAUDE.md fixed limits and S-10 item 2.
   - **Caution** keeps a stars card with a `tertiary-container` caution line inside it.
3. **Three tiles:** wind (arrow, gusts), waves (period), sea temperature. A tile over a safety limit turns `error-container`.
4. **Next hours strip:** eight hour columns that scroll sideways to later hours. Rows: fish (score colour), wind, waves. On a dangerous day the wind row becomes gusts and over-limit values are bold `error`.
5. **This week:** seven bars. Height and colour come from the day's best stars. The best day is highlighted in `tertiary-container` and an unsafe day is hatched red. Tapping a day opens the day detail.
6. **Best spots near you:** up to 3 rows, then a "Map" link.
7. One line: tide, sunset, moon, source and age ("Open-Meteo · updated 5 min ago"). This replaces the Tide and Sun and moon cards.

The "In season" card goes; the species dropdown lists species in season first.

### Day detail (`03-day.png`), replaces the 7-day forecast screen

- Day chips at the top (the same days as the week bars), with the species dropdown in the top bar.
- An answer card for the day: verdict, stars and best windows.
- One row per 2 hours: time, a score bar (colour and length), wind, waves. Best hours are in bold.
- Tide, sun and moon sit in one collapsed row.
- The hour chart and the 24-row table go.

### Map (`04-map.png`), replaces Spots

- The map fills the screen under the status bar.
- Spot markers are coloured by score, with the star count inside. Protected areas show a grey "block" marker.
- Overlays: a search pill with "my location", and day chips (Today … +4).
- **Bottom sheet**, peeking: "Best here today", listing spots ranked within the map view. Drag it up for the full list.
- The radius chips go, because the map view is the radius. The "From open data — not checked on site" label moves to the spot page.

### Spot (`05-spot.png`)

- Top bar: back, name, alert bell.
- Subtitle: structure, facing, distance, and "from open data, not checked on site".
- The same answer card as Today, for this spot.
- Two big actions: **Navigate** (filled) and **Start fishing** (tonal).
- Tiles: wind (onshore or offshore relative to `shoreNormalDeg`), waves, depth 50 m out.
- The next-hours strip.
- Closed rows: alert threshold, rules and legal sizes, suggest a correction.
- A protected spot keeps today's `block` banner instead of the answer card, with no fishing actions.

## Verdict sentence

The sentence is built from data that already exists, with no new model:

- Stars label (`stars.N`), plus the time of day of the best window: dawn (sunrise ± 1 h), morning, afternoon, evening (sunset ± 1.5 h), or night. Examples: "Good this evening", "Very good at dawn", "Poor today".
- Danger: "Stay off the rocks" for rock and jetty limits, otherwise "Stay off the water". The reason line comes from the safety check's hit values.
- **No stars for this place** (no percentiles for the cell): the card still answers from conditions alone, for example "Calm sea" or "Rough sea", with no stars. It adds a small "Stars not ready for this area" note. The card is never empty.

New keys are needed in all three catalogs (en, fr, ar). Arabic mirrors the layout, and numbers stay left-to-right.

## Constraints

- Design tokens and roles only (`design/theme.css`), Material Symbols, no emoji, light theme by default (CLAUDE.md, `design/README.md`).
- Safety logic is unchanged (`score/safety.ts`, the ensemble count). Only how it is shown changes.
- The code stays simple: one folder per screen. The answer card replaces `shared/now-rating` and stays one shared component, because Today, Day and Spot all use it. The hour strip and week bars are plain HTML and CSS, not a chart library.

## Non-goals

- No change to the score model, data pipeline or alerts.
- No new features. Log, session, stats and settings keep their content (a later pass can apply the same principles).

## Left to the builder

- Exact breakpoints: phone first, and the PWA on desktop centres a 480 px column.
- How the bottom sheet drags (CDK drag or a plain pointer handler). Keep it simple.
- Investigate why Bizerte showed "Stars are not available yet for this area" in local dev (missing cell percentiles or species). It is a separate bug, but the new card must handle it anyway.
