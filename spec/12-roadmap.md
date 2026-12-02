# 12: Roadmap, milestones and backlog

Delivery plan for the open-source app. It replaces the migration phases in [05](05-rewrite-spec.md) §4 for a **new** project (no data migration from the original; the P0 hotfix there only matters to the original's owner). Sizes: S ≤ 2 days, M ≤ 1 week, L ≤ 2 weeks, for one experienced developer.

## 1. Release scope

| Release | Theme | Includes | Excludes |
|----|----|----|----|
| **v0.1 "Shore"** (MVP) | Useful without an account | Onboarding, Today, 7-day Forecast, Spots map + finder + detail, local catch log, settings, attributions, offline cache for saved spots | accounts, AI, community |
| **v0.2 "Sync"** | Accounts | Auth, profile, catch sync + photos, saved spots sync, data export/delete, crash reporting opt-in, admin app (users, spots, species) | — |
| **v0.3 "Coach"** | AI | Coach chat (both personas), TTS, RAG with curated knowledge, fair-use + budget, fish ID, Point & find, knowledge admin | — |
| **v0.4 "Community"** | Social | Feed, composer, comments, likes, reports, blocks, friends, moderation admin, notifications centre, condition alerts | calls |
| **v1.0** | Store launch | Inbox + messages + voice notes, offline region packs, F-Droid build, accessibility pass, translations complete, security review | calls (decision D-OSS-6) |
| v1.x | Later | Fishing sessions (for score tuning), calls (if kept), more coastlines as data packs, Arabizi locale, boat mode | — |

## 2. Milestones and epics

### M0 Foundations (≈ 3 weeks)

| ID | Item | Size | Done when |
|----|----|----|----|
| E0-1 | Monorepo (pnpm + Turborepo), TS strict, ESLint, Prettier, REUSE headers, licence files | S | `pnpm lint typecheck test` green in CI |
| E0-2 | CI (GitHub Actions or Forgejo): lint, test, build web, build Android debug (play + foss) | M | PR checks required |
| E0-3 | Supabase local stack + migrations skeleton + pgTAP runner | M | `supabase db reset` + `pg_prove` in CI |
| E0-4 | `packages/ui`: M3 tokens from the seed, MUI theme, Roboto Flex + Noto Sans Arabic self-hosted, Material Symbols subset, M3 wrappers (nav bar, FAB, buttons, chips, sheets), Storybook | L | RTL snapshot tests for 10 base components; CI checks from 09 §7.4 (no emoji in catalogs, no glow/blur/gradient text) |
| E0-5 | `packages/i18n` with 4 catalogs, key lint, Weblate config | S | CI fails on a missing key |
| E0-6 | Capacitor 7 shell, bundled assets, no `server.url`, flavours play/foss, deep links | M | App opens offline; `/log/new` deep link works |
| E0-7 | `deploy/compose` minimal (db, auth, rest, storage, functions) | M | Fresh VM up with one command |

### M1 Conditions engine (≈ 4 weeks)

| ID | Item | Size | Done when |
|----|----|----|----|
| E1-1 | Forecast cells grid + seaward sample point search (10 §9) | M | ~250 cells with marine coverage |
| E1-2 | Ingester (Open-Meteo weather + marine, batched; Copernicus fallback stub) | L | 7 days × all cells refreshed on schedule; freshness metric exposed |
| E1-3 | `core/astro` (suncalc, transits, phases) with tests against published almanac values | M | transit within ±5 min of a reference for 20 dates/places |
| E1-4 | `core/tide` extrema (10 §10) + gauge validation notebook | M | errors published; negligible-tide path tested |
| E1-5 | `core/score` factors, combination, safety gate, windows, reasons (10 §3) | L | 100 % branch coverage; golden fixtures |
| E1-6 | `GET /conditions`, `GET /forecast` with caching and `stale` | M | p95 \< 300 ms warm; contract tests |
| E1-7 | Species catalogue v1 (cited, reviewed) + `GET /species` | L | 30 species with sources and native-speaker-checked names |

### M2 Spots (≈ 4 weeks, can overlap M1)

| ID | Item | Size | Done when |
|----|----|----|----|
| E2-1 | Spot pipeline steps 1–5 (10 §6) | L | candidate CSV + diff report |
| E2-2 | Bathymetry tiles (EMODnet/GEBCO → PMTiles raster + contours) | M | layer renders offline |
| E2-3 | Static features + static score (steps 6–8) | M | all published spots have a static score |
| E2-4 | Curated seed review with local anglers (≥ 150 spots verified) | L | `verification='verified'` on ≥ 150 spots |
| E2-5 | `GET /spots/nearby`, `/spots/{id}`, MVT tiles | M | ranking matches 10 §5 fixtures |
| E2-6 | Base map: Protomaps build for Tunisia + MapLibre style (light/dark, ar labels) | M | style passes contrast check; attributions visible |

### M3 App v0.1 screens (≈ 4 weeks)

S-01, S-02, S-10, S-11, S-12, S-20, S-21, S-22, S-30/31/32 (local only), S-33 (local), S-70 (subset), S-72 stub, attributions page. Exit: N-PERF-1, N-PERF-4, acceptance §3 items 1–4.

### M4 Accounts & sync (v0.2, ≈ 3 weeks)

S-03, profile, devices, catch outbox sync + photo upload (10 §8), saved spots sync, export/delete, admin A-01/A-03/A-05/A-06/A-12, GlitchTip opt-in.

### M5 Coach & vision (v0.3, ≈ 4 weeks)

`packages/providers` (Claude + OpenAI-compatible adapters, bge-m3 embedder, Piper TTS), fair-use + budget (10 §11), `/ai/chat` SSE, context assembly (10 §12), personas written from scratch in 4 languages, eval suite, S-40/S-41, S-25, fish ID in S-31, admin A-07/A-09.

### M6 Community (v0.4, ≈ 5 weeks)

Posts, media pipeline (resumable upload, transcode, EXIF strip), likes/comments counters by trigger, reports/blocks, friends, notifications + pushes (FCM, UnifiedPush, APNs, Web Push), alerts with pg_cron, S-50…S-53, S-62, S-71, admin A-04/A-10.

### M7 v1.0 hardening (≈ 4 weeks)

Messaging (S-60/S-61, voice notes), offline region packs (S-24), F-Droid metadata + reproducible build check, WCAG audit, full translation review, external security review (RLS tests, pen test of functions), Play Data safety form, App Store privacy labels, store listings.

## 3. Acceptance checklist for v0.1

1.  With the network off after one online session, Today and Forecast show the cached data with age labels and no invented numbers.
2.  For 10 reference places, the hourly score, stars and windows match the `core` golden fixtures (server and device give identical results).
3.  Danger banner appears for a fixture with gusts 50 km/h and suppresses scores for those hours.
4.  A spot in a protected area never appears in finder results.
5.  The app has no account requirement for any v0.1 feature and makes no request to a third-party API from the device except map tiles from the instance's own tile host.
6.  All 4 languages complete; ar/tn layouts mirrored; screen-reader labels present.
7.  Attributions page lists every data source with licence (R-SPOT-8).

## 4. Open questions to resolve early

| \# | Question | Blocks |
|----|----|----|
| Q1 | Open-Meteo licence for a free, non-commercial, donation-funded app (R-SPOT-9) | E1-2 |
| Q2 | EUSeaMap coverage of Tunisian waters | E2-3 habitat |
| Q3 | Official list and geometry of Tunisian MPAs and seasonal bans; legal minimum sizes | E2-1, E1-7 |
| Q4 | Who are the 3–5 local angler reviewers for spots, species and Derja copy? | E1-7, E2-4 |
| Q5 | Name and trademark check (D-OSS-1) | store listing |
| Q6 | Hosting budget and owner of the public instance (D-OSS-3) | M4 |
