# Stage 6: Comprehension Test — spec/10-domain-logic.md

Reviewer: egm-comprehension (no context files, no document standard). FeatureRange 1..222, DetailedRange N/A.

## What this proposes

Pure TypeScript domain logic in `packages/core`, so server and device give identical results: a species catalogue schema; a v0 hourly fishing score (eight 0..1 factor curves combined by a weighted geometric mean, then a safety gate, daily stars, best windows and an "in season" list); astronomy via `suncalc`; spot ranking and a weekly OSM/bathymetry spot pipeline; deterministic text templates from reason codes; offline-first catch sync (IndexedDB/Dexie with an outbox); a 0.1° forecast cell grid with ingestion and staleness rules; tide extrema detection; fair-use counters and an AI budget; and context assembly for the LLM "coach".

## How the existing system works, per this document

An earlier product ("the original") is replaced: 30 species, per-species hour lists, fixed clock windows, moon age from a fixed epoch with no location. Earlier specs exist: 07 §3.3 (old weights), 13 (score research), 14 (newer scientific model that supersedes §3 once its pipeline runs; §3 kept as a v0 fallback). Forecast data comes into a `cell_forecast` store from Open-Meteo (marine + weather), maybe CMEMS. Spots carry `structure` and `shore_normal_deg`.

## DetailedRange paraphrase

N/A: no implementation-plan section.

## Findings

1. **Major — scope of the "superseded" §3** (l.47, 117-125, 142-149, 175). §5 (l.147), §7 reason codes, §3.6 `fSst` and §3.4 (safety gate) depend on §3 with no statement of what happens once 14 is live: does the safety gate stay authoritative, do in-season and ranking switch to 14, is "v0.1" (l.84) what `SCORE_MODEL_VERSION` (l.3) reports?
2. **Major — cross-references** (l.5, 63, 77, 84, 87, 111, 129, 185, requirement IDs). "09 §1", "07 §3.3", "13 §1.1/§1.2/§3/§5", "S-03", R-SPOT-2/3/4/6/9, R-CATCH-2/3, R-HOME-2, R-FREE-2, R-AI-2 are unlinked/undefined; only 13 and 14 are linked. Line 185 ("if the user agreed, S-03") cannot be understood.
3. **Major — "the original"** (l.33, 43, 140). Assumes the reader knows which product is replaced; no link or one-line description.
4. **Major — `structure` values inconsistent** (l.73, 111, 153, 164). Three vocabularies (beach/rocks/pier/harbour; `pier`/`breakwater`/`rocky_cape`; pier/breakwater, rocky cape, harbour mouth, groyne, beach segment, other). No canonical enum; wave band for breakwater/groyne/harbour mouth/other unstated; "highest-priority structure" (l.164) has no priority order.
5. **Major — reason selection** (l.121). "Highest `wᵢ·ln fᵢ` contribution relative to their average": average over what period is not stated, nor how positive vs negative contributions map to codes.
6. **Major — sync of deletes and conflicts** (l.182-184). `'delete'` ops have no processing step; soft delete unclear; "higher `updated_at` wins" vs "local pending edits never overwritten" leaves the newer server version's fate open; 10-attempt limit scope (catch / op / photo) unstated.
7. **Major — evidence feature** (l.157). Three cases with no precedence or 0..1 mapping; "catch rate" unit missing; how a shrunk rate becomes 0..1 unstated.
8. **Nit — SST fallback** (l.77). "Top 5 in-season species" ranking and weighting not given.
9. **Nit — S vs S_s** (l.101-103, 119). Which one "Score shown" and the §3.5 mean use when a species is set.
10. **Nit — dangerous hours** (l.115, 119). "Count as 0 for daily stars" is redundant with windows built only from safe hours, or means something unexplained.
11. **Nit — `cosFull`** (l.59). Only described; formula must be inferred.
12. **Nit — 7-day window** (l.66-67). Not anchored (ahead, centred, past).
13. **Nit — Gulf of Gabès polygon** (l.93). Source and location undefined.
14. **Nit — `fSst(now for that species)`** (l.125). Place used for the Today list unstated.
15. **Nit — "next 7 days"** (l.147). Mode mentioned but input contract (l.144) lists only day *d*.
16. **Nit — cell id format** (l.190). `"lat3_lon3"` vs example `36.85_11.05` (2 decimals).
17. **Nit — spatial wording** (l.163, 165, 191). "Coastline polygon" vs OSM line; "ports' closed areas" source; l.165 hard to parse; "seaward" for cell sample points undefined.
18. **Nit — undefined tables/features** (l.51, 162, 176, 208-209, 216-219). `cell_forecast`, `overrides.csv`, `spot_suggestions`, `app_settings`, `ai_budget`, coach/vision/fish ID, knowledge chunks and `approved`, `prompts/<persona>`, "shops"; "(account + fair-use)" is terse.

Verdict: no Blockers; every section could be paraphrased. Main clarity risks: findings 1–7.
