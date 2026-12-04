# Stage 6: Comprehension Test — docs/superpowers/specs/2026-12-04-simple-ui-design.md

Reviewer: egm-comprehension (no context files, no document standard). FeatureRange: whole file. DetailedRange N/A (the plan is a separate file).

## What this proposes

An "answer first" UI redesign (approach A, chosen over map-first B and restyle-only C). Today opens on an answer card (verdict sentence, stars, best window), then three tiles (wind, waves, sea temperature), a sideways next-hours strip, a 7-day bar row, up to 3 nearby spots and a one-line footer (tide, sun, moon, source). Danger turns the card into the error style ("Stay off the rocks/water") with the breaking values, ensemble agreement and the next safe window. The 7-day forecast becomes a simpler Day detail (one row per 2 hours); Spots becomes a full-screen Map with score-coloured markers and a bottom sheet of ranked spots; the Spot page reuses the answer card and adds Navigate and Start fishing. The verdict sentence is built from existing data (star label + time of day, safety results, or conditions alone when stars are missing), with new en/fr/ar strings. Safety logic, score model, data pipeline, Log, Session, Stats and Settings do not change.

## How the existing system works, per this document

Today is a stack of equal-weight cards (now, tide, sun and moon, in season, nearby, plus a governorate picker card); with stars missing it shows no verdict. The forecast screen has 13 species chips, a day strip, an hourly chart and a 24-row table. Spots shows a map with day and radius chips. Stars come from per-cell percentiles (`stars.N` labels). A safety check (`score/safety.ts`) uses fixed limits and an ensemble run count. The current rating component is `shared/now-rating`; tokens live in `design/theme.css`.

## DetailedRange paraphrase

N/A: no implementation-plan section (the plan is a separate file).

## Findings

1. **Major — danger trigger not stated** (L47, L89). "S-10 item 2" is undefined and unlinked; the CLAUDE.md fixed limits are not stated; the difference between rock/jetty limits and other limits (which decides "rocks" vs "water") cannot be checked.
2. **Major — Caution state** (L48). No trigger, data source or example sentence; the Verdict section (L84-92) does not cover it.
3. **Major — time-of-day buckets** (L88). Morning, afternoon and night have no boundaries; windows spanning two buckets or overlapping dawn and morning have no rule.
4. **Major — Calm/Rough fallback** (L90). Thresholds and the full label set are not given; "cell" and "percentiles" are unexplained project concepts.
5. **Major — "at most three numbers in view"** (L35 vs L49-53). Tiles + strip numbers + footer exceed three; L36 says tide and sun/moon are closed by default but L53 shows them inline. The principle's scope needs stating.
6. **Major — "six cards"** (L7). Five are listed; the sixth (governorate card, L45) is implied.
7. **Nit — day ranges** (L59, L69). Day detail has 7 days, Map chips 5 (Today … +4); not stated whether deliberate.
8. **Nit — jargon** (L46-47). "Existing reasons", "hit values", "27 of 31" ensemble count need a gloss or a pointer to `score/safety.ts`.
9. **Nit — "unsafe day"** (L51). Rule for hatching a day (any hour, best window, other) not stated.
10. **Nit — map ranking key** (L70). Not stated (stars, then distance?).
11. **Nit — "Start fishing", `shoreNormalDeg`** (L78-79). Session start implied but not stated; field undefined.
12. **Nit — mockup filenames** (L41-81). Folder implied by L3, not stated per file.
