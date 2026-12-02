# Seabite v1 — design

Date: 2026-12-01. Status: ready for owner approval.
Builds on the spec in `spec/` (01–14). Where they conflict, this document and `CLAUDE.md` win.

## 1. Intent

Seabite is a **free, open-source fishing-conditions app for Tunisian shore anglers**. It answers: *is it worth going fishing, when, and where near me?* — with honest, scientifically grounded data and results anyone can read at a glance.

It replaces what the original "Albahaar" app did badly: fake data shown as real, a look that felt AI-generated, open security holes and a paywall. It is built and maintained by **one developer**, so it must be small, readable and cheap to run (no server).

## 2. Goals, non-goals, anti-goals

**Goals (v1)**
1. Today and 7-day forecast for any place on the Tunisian coast: conditions, 1–5 stars with a plain label, confidence, "why" sentences, danger warning.
2. Spot finder: ranked nearby spots from open data, on a map that works offline after download.
3. Private catch log and fishing sessions, offline-first.
4. Personal learning (Phase A): the spot ranking and the "why" sentences adapt to the owner's own sessions. Stars stay shared (owner's decision).
5. Backup and restore through the user's own Google Drive (Android) or a backup file (PWA).
6. Local condition alerts for saved spots (Android).
7. English, French, Arabic (RTL). Material Design 3 look.

**Non-goals (v1)**
- Any server, accounts, community, chat, calls, AI, fish identification, admin app.
- iPhone app, F-Droid build, Tunisian Derja, coverage outside Tunisia.
- Shared learning across users (Phase B, later: opt-in Google Form + weekly refit).
- Run-up based safety (spec 14 §5.1) — needs on-site measurements nobody can take yet.

**Anti-goals (failure even if it "works")**
- Code a human can't follow: abstraction layers, deep generics, framework tricks (hard requirement, `CLAUDE.md`).
- Any number shown without a source, or a default shown as data.
- Encouraging fishing in dangerous conditions or protected areas.
- The "AI-generated app" look (spec 09 §7.4): emoji, neon glow, hype words.

## 3. Constraints

| Constraint | Effect |
|----|----|
| No server, solo developer | Static data on GitHub; everything else on the device |
| Open-Meteo free tier: non-commercial, < 10,000 calls/day per client IP, CC BY 4.0 | Phone calls Open-Meteo directly; ≤ 8 calls per place refresh; attribution screen. Ask Open-Meteo to confirm Seabite counts as non-commercial (spec 05 R-SPOT-9) |
| GitHub Pages ≈ 1 GB per site; Release assets ≤ 2 GB each | JSON data on Pages; PMTiles map files as Release assets |
| Google Drive `drive.appdata` scope (non-restricted) | Requires a Google Cloud project + OAuth consent screen; no server needed |
| Android background work runs at most about every 15 min and is delayed by battery saving | Alerts are "roughly on time", checked a few times a day |
| PWA in browsers | No reliable background alerts; backup by file only; stated in Settings |

## 4. Approaches considered

| Approach | Trade-off | Decision |
|----|----|----|
| React Native (Expo) | Native feel; but MapLibre React Native has no web support, so map, charts and Google sign-in need a second web implementation for the PWA | Rejected: doubles the hardest parts for a solo developer |
| **Angular + Capacitor** | One web codebase for Android and PWA; Angular Material is Google's M3 implementation; WebView feel is slightly less native | **Chosen by the owner** |
| React + Capacitor | Same one-codebase benefit, less framework | Not chosen |
| Native Kotlin/Compose | Best native M3 and background work; PWA would be a second codebase | Rejected (PWA required) |

## 5. Architecture

```
 GitHub repo (seabite)
 ├─ app/        Angular + Capacitor app (Android + PWA)
 ├─ data/       scripts that build the static data
 ├─ spec/       product spec
 └─ .github/workflows/   build app, build data, publish

 GitHub Actions ──► GitHub Pages  (spots.json, species.json, percentiles.json, manifest.json)
                └─► GitHub Releases (tunisia-base.pmtiles, tunisia-depth.pmtiles)

 Phone / browser
 ├─ Open-Meteo (forecast, ensemble, marine)  ◄── fetched directly
 ├─ static data (downloaded, cached, versioned by manifest.json)
 ├─ score, sun/moon, tide extremes: computed locally
 ├─ IndexedDB: catches, sessions, saved spots, cached forecasts
 └─ Google Drive appDataFolder: backup (Android); backup file (PWA)
```

### 5.1 App (owner-decided stack: Angular + Capacitor)

- **Angular** (current stable), standalone components, **signals** for state. No NgRx or other state library; no RxJS beyond what `HttpClient` returns (convert to signals/promises at the edge).
- **Angular Material** with an M3 theme generated from seed `#1F5FA8` (spec 09 §7). Roboto Flex + Noto Sans Arabic + Material Symbols, self-hosted.
- **Capacitor** (current stable) for Android: geolocation, local notifications, background runner, filesystem, share, Google sign-in plugin.
- **MapLibre GL JS + `pmtiles`** for the map, the same code in the app and the PWA.
- **Dexie** (IndexedDB) for local data; Capacitor Preferences for settings.
- **i18n:** Angular's built-in i18n or `@ngx-translate` — builder's choice; must support runtime language switching and RTL (`dir="rtl"` on `<html>` + Angular CDK `Directionality`).

### 5.2 Code layout (simple by rule)

```
app/src/app/
  screens/
    onboarding/      today/      forecast/      spots/      spot-detail/
    log/             session/    stats/         settings/
  score/             score.ts  astro.ts  tide.ts  wind.ts  stars.ts   (pure TypeScript, no Angular imports)
  data/              open-meteo.ts  static-data.ts  db.ts  backup.ts  alerts.ts
  shared/            small reusable UI pieces only when used by 3+ screens
```

- One folder per screen: component, template, styles together.
- `score/` is plain TypeScript functions so the same files run in the browser, on Android and in the GitHub Actions percentile job (Node).
- Each formula carries a comment citing its spec section.

### 5.3 Static data pipeline (GitHub Actions)

| Job | When | Output |
|----|----|----|
| **spots** (Python: osmium/geopandas) | Monthly | `spots.json`: id, names (fr/ar/en), position, structure, shore normal, depth near shore, governorate, restricted flag, "from open data" label (spec 10 §6, steps 1–8; no curated overrides except `data/overrides.csv` maintained by the owner) |
| **species** | On change | `species.json` from `data/species/*.yaml`: names (ar/fr/en + synonyms), AquaMaps temperature envelope, season curve, diel activity priors, legal minimum size with citation |
| **percentiles** (Node, reuses `app/src/app/score`) | Yearly | `percentiles.json`: for each **forecast cell** (0.1° grid, about 250 cells, spec 10 §9) × month × species group ("any" + 4 groups: predator, sparid, bottom, cephalopod), the deciles of R(t) over a 10-year hindcast 2016–2025 (spec 14 §6.1), plus the monthly means each covariate is centred on. About 2 MB. Hindcast: Open-Meteo historical weather (ERA5: wind, gusts, cloud, pressure) and historical marine (`era5_ocean` waves); SST, currents and sea level from the CMEMS Mediterranean reanalysis (free Copernicus account, credentials as GitHub secrets), bias-corrected to Open-Meteo on the 2023–2025 overlap. Open-Meteo has no SST or sea level before 2023 (checked 2026-12-02). Fallback if CMEMS blocks: Open-Meteo only, 2023–2025 |
| **tiles** | Yearly | `tunisia-base.pmtiles` (Protomaps build from OSM), `tunisia-depth.pmtiles` (EMODnet/GEBCO) as Release assets |
| **manifest** | After any job | `manifest.json` with file versions and hashes; the app downloads only what changed |

### 5.4 Score on the device (spec 14, simplified for v1)

- Model form and covariates exactly as spec 14 §1–2, with the **priors as the coefficients** (no fitted shared model in v1).
- **Tide:** sea level from Open-Meteo marine (`sea_level_height_msl`); highs/lows by spec 10 §10. (FES2022 harmonics are not used in v1: licence and pipeline cost.)
- **Uncertainty:** the ECMWF ensemble (51 members) for wind, gusts, cloud and pressure, paired with the spread of available wave models. No parameter-draw Monte Carlo in v1 (keeps it fast and simple). Runs in a Web Worker.
- **Stars, confidence, "why" sentences:** spec 14 §6, using the downloaded `percentiles.json`. Stars are computed for a reference place (no shore direction, structure `beach`), the same one the percentile job uses, so a rate and its deciles compare like for like; the real shore direction and structure feed safety, spot ranking and the "why" sentences.
- **Safety:** fixed limits from `CLAUDE.md` (gusts > 45 km/h; waves > 1.8 m on rocks/jetties or > 1.0 m with period ≥ 10 s; > 2.5 m anywhere; thunderstorm), evaluated per ensemble member → "N of M forecasts". Peak period falls back to swell peak period, which Open-Meteo fills where `wave_peak_period` is empty.
- **Phase A personal learning:** after the owner has ≥ 10 sessions, fit a small Bayesian negative-binomial model on the device by **maximum a posteriori** (Gaussian priors from spec 14, Newton iterations, about 15 coefficients). Personal coefficients are used **only for the spot ranking ("Best spots for you") and the "why" sentences**, shown as "Adjusted to your fishing". **Stars always use the shared priors and the downloaded percentiles**, so a star means the same for everyone (owner's decision; fully personal stars, which need about 3 MB of hindcast per saved place, are a later option). Plain code, no ML library.

### 5.5 Screens in v1

Subset of spec 09 §4, rewritten without accounts, AI or community:

| Screen | Notes |
|----|----|
| Onboarding | Language (en/fr/ar), safety charter, location permission or region choice |
| Today | Place picker, danger banner, stars + label + confidence + "why", conditions, best windows, tide, sun & moon, species in season, best spots nearby |
| Forecast (7 days) | Day strip, hourly chart and table, target species filter |
| Spots | Map (layers: base, depth, spots, protected areas) + ranked list + spot detail; "Suggest a correction" opens a pre-filled GitHub issue (fallback: `mailto:`) |
| Log | Catches (photo, species, size, place, bait, technique, private only) |
| Session | "Start fishing" / "Stop", or add a past session; catches inside a session |
| Stats | Personal totals and best conditions |
| Settings | Units, theme, language, saved spots + alerts, offline map download, backup & restore, attributions & licences, about |

### 5.6 Backup and restore

- **Android:** "Back up to Google Drive" signs in with Google requesting only `drive.appdata`, uploads one archive (`seabite-backup.zip`: `data.json` + photos) to the hidden app folder, keeps the latest copy. Automatic daily backup on Wi-Fi (setting). On a fresh install, onboarding offers "Restore from Google Drive".
- **Android Auto Backup** also covers settings (small, under 25 MB).
- **PWA:** "Export backup file" / "Import backup file".
- Backups are not encrypted in v1 (the data is the user's own, in their own Drive). Optional passphrase is a later feature.

### 5.7 Alerts (Android)

Background runner checks saved spots with alerts 3 times a day (06:00, 13:00, 19:00 local, best effort), downloads the forecast, computes stars and safety, and posts a local notification if the user's rule matches. No exact alarms. The runner has no access to the app's database, so the app copies the rules, spots and percentiles it needs into the runner's own key-value store.

### 5.8 Answers to the builder check (my calls)

- **Stars without a species:** "any species" = the season-weighted mix of the in-season species at that place (as spec 10 §3.2 already does for SST). Percentiles are per forecast cell, so a place that is not a spot uses its nearest cell.
- **Spot ranking within the call budget:** spots share their forecast cell; per spot only the shore normal and structure change. The app fetches the cells within the chosen radius in one multi-location request (each location counts toward the 10,000/day limit; a 25 km radius is about 10–20 cells). Static score in v1 = structure + drop-off + species richness (OBIS); the moderator "evidence" and habitat terms are dropped until data exists.
- **Species content:** launch with the **12 most common shore species**, written by the owner from cited sources: AquaMaps envelopes, OBIS season curves, diel-activity priors by group (spec 14 §2.2), legal sizes where the 1995 decree gives them. This is a research task in the plan.
- **F-Droid readiness:** Google sign-in and Drive code live behind an Android build flavour (`play`) from day one, so an F-Droid (`foss`) flavour later only swaps backup to file export.
- **Protected areas:** WDPA's licence restricts redistribution, so the owner hand-digitises the few official Tunisian marine protected areas from their published decrees and APAL maps into `data/protected-areas.geojson`, with citations.

## 6. Decided by the owner

Tunisia only · Android + PWA · no server, GitHub for static data · no chat, no AI · WhatsApp-style Google Drive backup · learning Phase A now (personal coefficients change ranking and "why", not stars), Phase B later · solo, no field reviewers · languages en/fr/ar, no Derja · Angular + Capacitor · simple, readable code as a hard requirement · Material 3 with Roboto · name Seabite.

## 7. Calls I made (check these)

- Tide from Open-Meteo sea level instead of FES2022 harmonics in v1.
- No parameter Monte Carlo in v1; confidence from the forecast ensemble only.
- Personal learning starts after 10 sessions and uses MAP fitting (no MCMC).
- Alerts checked 3 times a day, best effort.
- Backups unencrypted in v1.
- Spot corrections through GitHub issues, with `mailto:` fallback for users without a GitHub account.
- Hindcast for percentiles: 10 years (2016–2025), weather and waves from Open-Meteo historical APIs, SST, currents and sea level from CMEMS (owner's choice 2026-12-02); falls back to Open-Meteo only for 2023–2025 if CMEMS blocks.

## 8. Left to the builder

Exact Angular/Capacitor/plugin versions; which Google sign-in Capacitor plugin; i18n library; chart library (must support RTL and be light); test tooling (Vitest/Jest for `score/`, Playwright smoke tests); visual details beyond spec 09 §7 and the mockups in `spec/mockups/`.

## 9. Spec documents to update after approval

`spec/05`, `06`, `08`, `09`, `11`, `12` still describe Supabase, accounts, community and AI. They are superseded by this design; the plan's first task updates them (or marks sections as removed).
