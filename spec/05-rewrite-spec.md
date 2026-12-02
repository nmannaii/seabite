# 05: Rewrite specification

**Goal:** rebuild Albahaar with the same product value: a Tunisian fishing assistant with weather and sea conditions, spots, a catch log, an AI coach and community. **The app is entirely free**: no premium tier, no paywalls, no codes, no resellers, no in-app purchases. Every feature is available to every user. The rewrite fixes every S1/S2 finding in [04-findings.md](04-findings.md) and makes the codebase maintainable, testable and store-compliant.

Requirement IDs: `R-<area>-<n>`. Each requirement references the finding(s) it resolves (`⟵ F-xx`).

------------------------------------------------------------------------

## 0. Guiding principles

1.  **The server is the authority.** No business rule (fair-use limits, blocks, moderation, admin) is enforced only on the client. Every privileged path is covered by RLS **or** a server function that checks the caller's JWT. ⟵ F-02…F-11
2.  **Ship what you review.** The mobile binary contains the web bundle it runs. Any over-the-air update must be signed and versioned. ⟵ F-01, F-23
3.  **Never fake data.** Real data, or a clearly labelled estimate, or an explicit "unavailable" state. ⟵ F-30…F-34
4.  **Proxy and cache third-party data on the server.** Clients never call rate-limited public APIs directly. ⟵ F-46, F-51
5.  **Schema as code.** Migrations, RLS policies and seed data live in the repo, with automated tests. ⟵ F-07, F-27, F-55
6.  **i18n first.** `ar`, `tn` (Derja), `fr`, `en`, with full RTL support and no hard-coded UI strings. ⟵ F-54
7.  **Free for everyone.** No feature is gated by payment. The only limits are fair-use limits that protect against abuse and runaway costs (R-FREE-2).

## 1. Target architecture

    apps/
      mobile/        Capacitor 7 shell (Android + iOS), bundled web build, no server.url
      web/           Same SPA as PWA + marketing/legal pages (static, CSP, SRI)
      admin/         Separate admin SPA (not shipped in the mobile bundle)
    packages/
      ui/            Design system (tokens, RTL-aware components)
      core/          Domain logic: fish score, solunar, moon, units, i18n, zod schemas
      api-client/    Typed client generated from the API contract (OpenAPI/zod)
    supabase/
      migrations/    SQL schema + RLS + functions (supabase CLI)
      functions/     Edge Functions (Deno/TS): ai, tts, vision, calls, push, conditions, forecast, spots, geo
      tests/         pgTAP RLS tests

### 1.1 Stack (recommended)

| Concern | Choice | Why | Replaces |
|----|----|----|----|
| Language | **TypeScript** (strict) everywhere | Typed contracts between client, functions and DB | Untyped JS |
| UI | React 19 + Vite, **TanStack Query** for server state, **React Router** for routes, **i18next** (+ ICU plurals, RTL) | Standard, testable | Hand routing, inline styles, ad-hoc caches |
| Styling | **Material Design 3**: MUI themed from M3 tokens (`@material/material-color-utilities`), Roboto Flex + Noto Sans Arabic, Material Symbols, logical properties for RTL; real light/dark themes (see 09 §7) | — | brightness-filter "light mode" (F-54) |
| Mobile shell | **Capacitor 7**, bundled assets, optional **Capgo** live updates with signed bundles and channels | Keeps hybrid skills and plugins | `server.url` remote loading (F-01) |
| Backend | **Supabase** (Auth, Postgres 15+, RLS, Realtime, Storage, **Edge Functions**, **pg_cron**, **pgvector**) | Already in use; one place for authz | Vercel functions spread out with mixed auth |
| Maps | **MapLibre GL JS** with commercial or self-hosted vector tiles (MapTiler / Stadia, or **Protomaps PMTiles** on object storage); satellite from a licensed provider (MapTiler Satellite or Esri with an API key); **EMODnet Bathymetry** (covers the Mediterranean, including Tunisia) + GEBCO for depth, pre-tiled | Licensed, cacheable, offline-capable | Leaflet in an iframe + public OSM/Esri/OpenTopoData (F-13, F-46) |
| Geocoding | Server proxy to a self-hosted **Photon/Nominatim** (Tunisia extract) or a commercial geocoder, with a cache | Usage-policy compliant | Direct Nominatim/Overpass |
| Weather & marine | Server-side ingestion of **Open-Meteo** forecast (16 days) and marine (8 days; waves, swell, SST, currents, sea level) for about 250 coastal cells, batched, every 3–6 h (about 2,000 calls/day). Free tier if Open-Meteo confirms Albahaar is non-commercial; otherwise self-host Open-Meteo or use **Copernicus Marine MED** + **ECMWF open data** (both CC BY / free for any use). See 07 §2–3 | Licence-compliant, cost about €0, request count independent of users | Direct client calls with `_t` busters |
| Tides | Sea-level series from Open-Meteo marine or CMEMS MED physics, with highs and lows detected from the curve. Optional **FES2022** harmonics (PyFES/pyTMD) for Gulf of Gabès spots. Must be checked against a real tide gauge. The **Gulf of Gabès** has a range of about 1.6 m (vs. about 0.3 m in the north), so tides matter there | Real data | Synthetic cosine (F-30) |
| Sun/moon | `suncalc` 2.1.1 (BSD-2) in `packages/core`, including moon transit times for solunar periods (no solunar API needed) | Accurate, offline | Fixed hours (F-32) |
| AI | **Anthropic Claude** via an Edge Function: `claude-sonnet-5-5` for coach chat and vision, `claude-haiku-5-5` for cheap structuring tasks (shop parsing, fish-ID normalisation). Server-side prompts and tools; RAG over **pgvector** | Server-owned prompts, quotas | Open proxy with client prompt (F-05) |
| TTS / STT | Server TTS (ElevenLabs or similar) with a cache by text hash; STT via on-device Web Speech, or a server STT for Derja | — | — |
| Calls | **LiveKit** (Cloud or self-host) with tokens minted only for authorized pairs; FCM/APNs pushes via the server; Android `CallStyle` + optional `ConnectionService` | — | F-03, F-04, F-25, F-26 |
| Observability | **Sentry** (JS + Android native), structured logs in functions, optional consented product analytics (PostHog EU / self-hosted) | — | Crash file on disk, 49 empty catches (F-29, F-53) |
| Testing | Vitest (core logic), Playwright (web), **Maestro** (mobile E2E), **pgTAP** (RLS), contract tests on functions | — | none |
| CI/CD | GitHub Actions: lint/typecheck/test → build → sign → upload (Play internal track / TestFlight); version from a single source (`package.json` → Gradle `versionName`/`versionCode`) | — | Inconsistent versions (F-29) |

### 1.2 Decisions for the owner

| ID | Decision | Options | Recommendation |
|----|----|----|----|
| D-1 | Paying the running costs (the app is free) | \(a\) Owner-funded, with hard monthly cost caps. (b) Donations or local sponsorship (e.g. tackle shops) that never gate features. (c) Grants or partnerships (e.g. INSTM, fishing federations) | \(a\) + (b): set budget caps on AI, TTS and maps. Sponsorship never gates features. Removes F-40. For F-41, pick one distribution channel (Play recommended) and drop PairIP from any sideload build |
| D-2 | Keep voice/video calls? | Keep (needs a full-screen-intent declaration and moderation) / drop / chat-only + voice notes | Keep only if the call feature is central to retention; otherwise ship v1 without calls (removes F-03/04/25/26/43/44/45 exposure) |
| D-3 | Remote updates | Capgo signed OTA / store-only | Capgo with a mandatory signature and staged rollout |
| D-5 | Which features need a (free) account? | None / AI and social only / everything | Without an account: home, 7-day forecast and spot finder (§2.12), map and a local catch log. A free account is required only for features that write shared data or cost money per call (AI, TTS, vision, community, chat, calls, cloud sync). This is abuse and cost protection, not a paywall |
| D-4 | Market & KI-Spots (stale-build features) | Restore / drop | KI-Spots is superseded by the spot finder (§2.12); defer Market |

## 2. Functional requirements by feature

### 2.1 Accounts, sessions, devices

- **R-AUTH-1** Supabase Auth with email+password, **Sign in with Google/Apple** (and optionally phone OTP, since it is common in TN). Email verification is required before social features.
- **R-AUTH-2** Profile creation in a DB trigger on `auth.users` insert, not a client upsert.
- **R-AUTH-3** Guest mode (no account): home, 7-day forecast, map, spot finder and a local-only catch log. A free account unlocks nothing paid. It only enables features that write shared data or have a per-call cost (D-5). ⟵ F-10
- **R-AUTH-4** Devices: a `devices` table and `session/register`, used for push tokens and for user-initiated session management ("log out other devices"). **There is no device limit**: account sharing is no longer a business concern. Drop the realtime device lock and the `active_devices` table. ⟵ F-10
- **R-AUTH-5** Self-service account deletion via `DELETE /account` (binds to the JWT `sub`). It cascades to storage objects and is logged. ⟵ F-15
- **R-AUTH-6** Banned users are rejected by RLS (`is_active()` helper) and by functions, not only by a client sign-out.

### 2.2 Free product model (replaces premium, codes and resellers)

- **R-FREE-1** No plans, entitlements, prices, codes, resellers or purchase flows anywhere: app, web, admin or DB. This removes:
  - the pages `subscribe.html`, `premium.html`, `aktivation.html` and `revendeurs.html`;
  - the upgrade sheet, the lock badges on tabs and the WhatsApp purchase link;
  - the endpoints `/api/get-prices`, `/api/save-prices`, `/api/redeem-code`, `/api/generate-*-code(s)` and every `/api/reseller-*` or reseller-related admin endpoint;
  - the RPCs `redeem_prepaid_code`, `revert_expired_premium_if_needed`, `admin_set_plan` and `reseller_*`.

  The iOS-specific hiding logic (`Ke()` guards) disappears with them. ⟵ F-10, F-40, F-55
- **R-FREE-2** Features that cost money per call (AI chat, TTS, vision) are protected by **fair-use limits** per account and per IP, for example 30 coach messages a day and 10 vision calls a day, configurable in `app_settings`. A **global monthly budget cap** degrades gracefully ("Ammi Habib is resting, come back tomorrow") instead of failing. These are abuse controls, not paywalls.
- **R-FREE-3** Migration: drop plan data, tell resellers before the switch and give a pro-rata goodwill gesture to anyone who bought a code recently (owner's decision), and show an "Albahaar is now free" notice in the app and on the website.
- **R-FREE-4** Optional support that never gates anything: a "Support Albahaar" page with a donation link and/or credits to sponsors such as local tackle shops. Check the current Google Play and App Store rules on donation links before including one in store builds. If in doubt, show it only on the website.

### 2.3 Home: conditions and fish activity

- **R-HOME-1** `GET /conditions?lat&lon` (Edge Function) returns `{weather, marine{waves, period, sst, current}, tide{events[], series[]}|null, sun, moon, sources[], fetched_at, stale:boolean}`. It is cached per grid cell. Clients display `stale`/`unavailable` states; **no hard-coded fallback values**. ⟵ F-31, F-46
- **R-HOME-2** Tide is a real prediction or is hidden with "not available here". ⟵ F-30
- **R-HOME-3** "Best times" come from solunar major/minor periods (moon transit) combined with local sunrise/sunset. ⟵ F-32
- **R-HOME-4** The fish activity score moves to `packages/core/score.ts` with the same inputs (wind, waves, current, season table, moon, depth fit, SST fit, hour factor), **unit-tested**, versioned, and its explanation shown ("why 72?"). Species tables move to the DB (`species`, `species_season`) so they can be edited without a release.
- **R-HOME-5** Forecast text stays template-based (deterministic, 4 languages), with an optional LLM summary (free, subject to R-FREE-2).

### 2.4 Spots and maps

- **R-MAP-1** A single in-app MapLibre map (no iframe) with layers: base, satellite, bathymetry/contours, seamarks (OpenSeaMap), spots, user catches (private), and with attributions. ⟵ F-13

- **R-MAP-2** **Curated spot dataset** built by a reproducible pipeline (`tools/spots/`):

  1.  dedupe by clustering within 250 m;
  2.  drop inland points with a coastline polygon test plus a negative-depth test;
  3.  fill governorate and region by point-in-polygon on admin boundaries;
  4.  keep `provenance`, `confidence` and `verification_status`.

  Target: under 1,500 distinct coastal spots. Served from the DB through vector tiles or a bounded query, **not** shipped as JSON several times over. ⟵ F-34, F-52

- **R-MAP-3** Community spot suggestions go through a moderation queue (`spot_suggestions`). Only admins publish to `spots`. The spot editor becomes part of the admin app. ⟵ F-02, F-09

- **R-MAP-4** Offline: downloadable region packs (PMTiles + spots) for everyone.

- **R-MAP-5** Depth comes from pre-tiled EMODnet/GEBCO, so there are no runtime OpenTopoData calls. ⟵ F-46

### 2.5 Catch log (Hout)

- **R-CATCH-1** Model: `catches{id uuid (client-generated v7), user_id, species_id, weight_g, length_mm, caught_at timestamptz, spot_id?, geom (private), location_label, bait_id?, technique, notes, weather_snapshot jsonb, visibility: private|friends|public, created_at, updated_at, deleted_at}`.
- **R-CATCH-2** Offline-first with an **IndexedDB outbox** keyed by the client-generated UUID, so syncs are idempotent (upsert on id). ⟵ F-27
- **R-CATCH-3** Photos are uploaded to a **private** bucket via resumable upload; reads use signed URLs. EXIF GPS is stripped server-side. A record is never saved with a `blob:`/`data:` URL; it waits in the outbox until the upload succeeds. ⟵ F-12, F-22
- **R-CATCH-4** Catches are **not** auto-copied into the knowledge base. Users can opt in to "share anonymised insight", which creates a moderated `knowledge_submission`. ⟵ F-08
- **R-CATCH-5** Optional AI fish identification (`POST /vision/identify-fish`, free account, fair-use limit) returns species candidates from the `species` table with confidences.
- **R-CATCH-6** Personal stats: per species, per spot, per month, and best conditions (from snapshots).

### 2.6 AI coach

- **R-AI-1** `POST /ai/chat {conversation_id?, message, persona: habib|pro, lang, location?}` requires a free-account JWT and is subject to fair-use limits (R-FREE-2). The **system prompt lives server-side** in versioned templates. The client can only choose the persona and language. ⟵ F-05
- **R-AI-2** The server assembles the context: conditions (R-HOME-1), nearest curated spots, solunar, species-in-season, and RAG over `knowledge_chunks` (pgvector, **moderated and curated content only**). Retrieved text is wrapped as quoted data, not instructions. ⟵ F-08, F-17
- **R-AI-3** Model: `claude-sonnet-5-5`. Streaming responses. Output: `{display_text, voice_text}`. Tool use (`get_conditions`, `find_spots`, `find_bait_sellers`) instead of stuffing every bait seller into the prompt.
- **R-AI-4** Per-user fair-use limits (R-FREE-2), rate limits, a global budget cap (token bucket in Postgres or Upstash), cost logging per request, and abuse flags.
- **R-AI-5** Conversations are stored (`ai_conversations`, `ai_messages`) with a retention policy that matches the privacy policy. ⟵ F-35
- **R-AI-6** TTS: `POST /ai/tts {message_id}` speaks only server-generated messages (no arbitrary text), with a cache by content hash. ⟵ F-05
- **R-AI-7** Persona content (Ammi Habib: warm, humorous, Tunisian Derja; numbers in words for TTS; no markdown) is preserved as prompt templates and covered by eval fixtures.

### 2.7 Camera spot assistant (formerly "AR")

- **R-AR-1** Rename it to avoid the "AR LIVE" claim unless real AR (ARCore/WebXR) is implemented. ⟵ F-33
- **R-AR-2** Compass bearing to the nearest curated spots and the seaward direction, computed from the coastline dataset, with labelled heuristic confidence. Remove fake crowd and bait signals.
- **R-AR-3** Scene analysis: `POST /vision/analyze-scene` (free-account JWT, fair-use limit), with the image downscaled on-device.

### 2.8 Community

- **R-COM-1** Tables: `posts`, `post_media`, `post_likes (unique user,post)`, `post_comments`, `reports`, `blocks`. Counters are maintained by triggers. ⟵ F-21
- **R-COM-2** Author names come from a `public_profiles` view join, never from a client-supplied `user_name`. ⟵ F-57
- **R-COM-3** Media: upload first (resumable), then create the post referencing storage paths. Server-side transcode/thumbnail and EXIF strip. ⟵ F-22
- **R-COM-4** Server-side blocks (RLS hides blocked users' content both ways). Reports go into an admin queue; automated image moderation is optional. ⟵ F-10
- **R-COM-5** Cursor pagination. Realtime only for new-post notifications (a "N new posts" pill), not per-event profile fetches. ⟵ F-50
- **R-COM-6** Stories ring shows friends and followed users only, not "20 latest sign-ups". Presence is visible to friends only. ⟵ F-11

### 2.9 Messaging and calls (subject to D-2)

- **R-MSG-1** `conversations`/`messages` with RLS that limits access to participants and accepted friends. Read receipts. Voice notes are stored privately. If E2E encryption is desired, adopt a vetted protocol (libsignal or MLS). Otherwise drop the vestigial `iv` field.
- **R-CALL-1** `POST /calls {callee_id, video}` (JWT). The server checks friendship, block status and rate limit, creates the room, mints **two** LiveKit tokens bound to `identity=user_id` with grants for that room only, and sends signed pushes to **all** callee devices. ⟵ F-03, F-04
- **R-CALL-2** `POST /calls/{id}/decline|cancel|end` updates the call state and sends a `call-dismissed` push to the other side's devices; the native decline action calls it. ⟵ F-25
- **R-CALL-3** `device_tokens {user_id, device_id, platform, token, updated_at}` (many per user). Native `onNewToken` syncs through a Capacitor plugin event, or a native call to `/devices/token`. Clients never read other users' tokens. ⟵ F-26, F-03
- **R-CALL-4** The native FCM service verifies the payload signature (HMAC or a server-signed JWT) before ringing. The caller name comes from the server. ⟵ F-03
- **R-CALL-5** Show-when-locked and turn-screen-on are applied **only at runtime** for the call activity/intent. Use a dedicated `IncomingCallActivity`. ⟵ F-44
- **R-CALL-6** Fix the resume handler (`setMsgReloadKey`) by design: no global visibility hacks; message lists are refetched through TanStack Query `refetchOnWindowFocus`. ⟵ F-20, F-50

### 2.10 Admin (separate app)

- **R-ADM-1** Separate deployable at a different origin, behind SSO plus TOTP 2FA; admin role in the `app_metadata.role` JWT claim; **no PIN**; not bundled into the mobile app. ⟵ F-06
- **R-ADM-2** Every admin action is an Edge Function or a `security definer` SQL function that checks `is_admin()`, and every action is written to `audit_log`. No direct table writes from the admin client. ⟵ F-07
- **R-ADM-3** Modules: users (ban, sessions, delete), fair-use limits and the AI budget cap, species/baits/bait sellers/shops (PDF import → AI parse → **review before save**), spots and suggestions, moderation queue, knowledge base (curated), broadcast notifications (segmented, rate-limited), dashboards.
- **R-ADM-4** The stats dashboard (`stats.html`) and the spot editor move into the admin app. All third-party scripts are bundled (no CDN). ⟵ F-14

### 2.11 Notifications

- **R-NOT-1** Notification categories (calls, messages, social, conditions alerts, marketing) with per-user preferences.
- **R-NOT-2** Condition alerts ("good conditions at your saved spot tomorrow 06:00") are computed server-side with pg_cron and delivered by push. No exact alarms on the device. ⟵ F-42
- **R-NOT-3** Android: forward non-call FCM messages to Capacitor `PushNotificationsPlugin`, or declare its service and route call payloads by type. ⟵ F-24

### 2.12 Spot finder and 7-day fishing conditions (new core feature)

Research basis: [07-research-fishing-apis.md](07-research-fishing-apis.md). **No public API returns "best fishing spots near X"** (Fishbrain, FishAngler, Navionics and others don't offer one), so Albahaar builds the ranking from open data. The 7-day conditions come from free open forecast data that Albahaar's backend fetches and caches.

- **R-SPOT-1** **Spot candidates**, stored in the `spots` table (PostGIS), each with a **shore normal** (the compass direction facing the sea):

  - the curated seed list (100–300 spots reviewed with local anglers: access, legality, port or MPA restrictions);
  - OSM coastal structures (piers, breakwaters, groynes, harbour mouths, rocky capes, and beaches cut into 300–500 m segments);
  - moderated user suggestions (R-MAP-3).

  This replaces the bundled 5,000-point file. ⟵ F-34

- **R-SPOT-2** **Static spot score**, recomputed weekly by a pipeline in `tools/spots/`. Inputs:

  - structure type;
  - depth and drop-off (GEBCO 2024 / EMODnet bathymetry);
  - habitat (EMODnet EUSeaMap, if it covers the spot; this is still to be verified);
  - species richness nearby (OBIS + GBIF, CC0/CC BY records only);
  - Albahaar's own catch rate, shrunk toward the regional mean.

  Initial weights: structure 0.25, drop-off 0.20, habitat 0.15, species 0.15, curated/catch data 0.25.

- **R-SPOT-3** **Hourly fishing score for 7 days**, per spot, computed in `packages/core/score.ts`. It is shared by the server and the device (offline). The factors are combined as a weighted geometric mean. *The weights in the table below are superseded by the evidence-ranked v0.1 weights in [13-score-research.md](13-score-research.md) §2 and [10-domain-logic.md](10-domain-logic.md) §3.3.*

  | Factor | Weight |
  |----|----|
  | Solunar periods (suncalc moon transit) | 0.20 |
  | Light (sunrise/sunset) | 0.15 |
  | Tide movement | 0.20 in the Gulf of Gabès, 0.05 elsewhere |
  | Wind relative to the shore normal | 0.15 |
  | Waves | 0.15 |
  | Pressure trend | 0.10 |
  | SST vs. the target species' range | 0.10 |
  | Current | 0.05 |

  A **safety gate** overrides the score: gusts above 45 km/h, Hs above 2.5 m (1.8 m on exposed jetties) or a thunderstorm marks the hour "dangerous, don't fish". The daily score is the mean of the best 3 consecutive hours, shown as 0–5 stars. The score is presented as an **indicative heuristic** with "why" chips and is tuned later on opt-in catch logs. This replaces the old `ay()` score. ⟵ F-30, F-32

- **R-SPOT-4** **Ranking** = S_static^0.5 × S_dyn(best 3-hour window over the next 7 days, or for a chosen day) × exp(−distance/15 km). The user can change the radius. Marine protected areas, prohibited zones and spots flagged unsafe are excluded. The response lists the top N spots, each with reason codes (e.g. "rocky drop-off, offshore NW wind, rising tide 06–09h").

- **R-SPOT-5** **Endpoints** (public and rate-limited, no account needed):

  - `GET /spots/nearby?lat&lon&radius_km&day` (or `?q=place name`, geocoded by the server);
  - `GET /forecast?spot_id|lat,lon&days=7` returns the hourly series (wind, gusts, direction, pressure, waves, swell, period, SST, current, sea level, tide highs and lows), per-hour scores, daily stars, best windows and safety flags;
  - every response carries `sources[]`, `fetched_at` and `stale`.

- **R-SPOT-6** **Data ingestion** (server only; clients never call third parties):

  - **Weather**: Open-Meteo forecast every 3–6 h. **Marine and sea level**: Open-Meteo marine every 6 h. Both are batched over about 250 coastal grid cells, which comes to roughly 2,000 calls a day whatever the number of users.
  - **Fallback or upgrade**: Copernicus Marine MED wave/physics subsets and ECMWF open data.
  - **Tide highs and lows**: detected from the sea-level curve. Optional FES2022 harmonic tables for Gulf of Gabès spots.
  - **Sun, moon and solunar**: computed on the device with `suncalc`.

- **R-SPOT-7** **Offline at sea**: the last forecast for saved spots is kept on the device and labelled "updated X h ago".

- **R-SPOT-8** **Attribution and disclaimer screen**: Open-Meteo (CC BY 4.0), Copernicus Marine (+ DOIs), ECMWF, © OpenStreetMap contributors (ODbL; the derived spot DB is share-alike if it is distributed), GEBCO/EMODnet, OBIS/GBIF dataset DOIs, and FES2022 if used. Also the notice "Not for navigation; check official INM warnings".

- **R-SPOT-9** **Pre-implementation checks** (from 07 §4):

  - written confirmation from Open-Meteo that Albahaar qualifies for its free non-commercial tier (free, no ads, no subscription; name the operator); otherwise self-host Open-Meteo or use Copernicus Marine;
  - EUSeaMap coverage of Tunisian waters;
  - sea level checked against a Gabès or Sfax tide gauge;
  - Tunisian protected zones and seasonal bans.

## 3. Non-functional requirements

| ID | Requirement | Target |
|----|----|----|
| N-SEC-1 | RLS enabled on **every** table, with default deny. pgTAP tests per policy (owner, friend, stranger, anon, admin) | 100 % of tables |
| N-SEC-2 | Every Edge Function validates the JWT (except an explicit public allow-list: `/config`, `/conditions`, `/forecast`, `/spots/nearby`, geocoding; these are rate-limited per IP), validates input with zod, and is rate-limited | — |
| N-SEC-3 | CSP on web and admin, no inline scripts, SRI for any external script (prefer bundling), `postMessage` origin checks | — |
| N-SEC-4 | Android: `allowBackup=false` (or data-extraction rules excluding WebView/auth), FileProvider limited to the app cache/pictures dir, no Cordova `config.xml`, Firebase API key restricted | ⟵ F-18 |
| N-SEC-5 | Secrets only in Supabase/Vercel secrets; secret scanning in CI | — |
| N-PRIV-1 | Privacy policy generated from a data inventory (this spec §6) and kept accurate; DPO contact on a company domain; data export and deletion endpoints | ⟵ F-19, F-35 |
| N-PERF-1 | Cold start to interactive home under 2.5 s on a mid-range Android (Moto G-class) with cached data | — |
| N-PERF-2 | Release APK/AAB download under 15 MB (excluding optional offline packs) | ⟵ F-52 |
| N-PERF-3 | Inactive tabs unmount, or suspend their effects (camera, map, timers) | ⟵ F-50 |
| N-PERF-4 | Under 5 network requests to render Home after a location change (single `/conditions` call) | ⟵ F-51 |
| N-REL-1 | Crash-free sessions ≥ 99.5 % (Sentry). No silent `catch {}`: errors are reported and surfaced to the UI | ⟵ F-29, F-53 |
| N-REL-2 | State restoration after process death (route + drafts persisted) | ⟵ F-29 |
| N-I18N-1 | All strings in i18next catalogs (ar, tn, fr, en); CI fails on missing keys; RTL snapshot tests; correct `lang`/`dir` on `<html>` | ⟵ F-54 |
| N-A11Y-1 | WCAG 2.1 AA contrast, dynamic font sizes, screen-reader labels in all four languages | — |
| N-OBS-1 | Per-function latency and error dashboards; AI cost per user per day | — |
| N-POL-1 | Android permissions limited to: INTERNET, NETWORK_STATE, CAMERA, RECORD_AUDIO (if calls or voice), FINE/COARSE_LOCATION, POST_NOTIFICATIONS, VIBRATE, WAKE_LOCK, FOREGROUND_SERVICE(+\_MICROPHONE) and USE_FULL_SCREEN_INTENT only if D-2 keeps calls. **Not** SCHEDULE_EXACT_ALARM or FOREGROUND_SERVICE_CAMERA | ⟵ F-42, F-43 |

## 4. Migration plan

| Phase | Scope | Exit criteria |
|----|----|----|
| **P0: Hotfix the current production** (before the rewrite, about 1 week) | Lock down RLS on `fishing_spots`, `fishing_knowledge`, `push_subscriptions`, `app_settings`, `bait_sellers`; require a JWT and rate limits on `/api/ai-chat`, `/api/tts`, `/api/ar-analyze`, `/api/identify-fish`, `/api/parse-shops`, `/api/livekit-token`, `/api/push-call`; move the AI system prompt server-side; remove the admin PIN; take `spot-editor.html` offline; rotate any keys that were ever exposed; make every premium check return "allowed" and stop selling codes, so the app is free immediately | F-02…F-09 closed in prod |
| **P1: Foundations** | Monorepo, CI, Supabase migrations recovered from prod (`supabase db pull`), RLS tests, design system, i18n, auth, devices | pgTAP green; auth E2E |
| **P2: Core value** | Conditions service, home, map (MapLibre + curated spots), catch log offline-first | N-PERF-1/4 met |
| **P3: Smart features** | AI coach v2 with fair-use limits and a budget cap, camera assistant, offline packs, removal of every premium/reseller code path (R-FREE-1) | Store review passes on the internal track |
| **P4: Social** | Community v2, messaging, calls per D-2, notifications | Moderation tooling live |
| **P5: Admin & cut-over** | Admin app, data migration (profiles, catches, posts, media → private buckets), forced update of old APKs (min-version check via `/config`) | Old `/api/*` retired |

**Data migration notes:**

- Drop `plan`, `premium_expires_at` and `reseller_id` from `profiles`. Drop `prepaid_codes`, `resellers`, `reseller_codes` and `active_devices` after exporting them for the owner's accounting records.
- Move public bucket objects to private buckets and rewrite `media_url` → storage paths.
- Drop rows whose `media_url`/`photo_url` starts with `blob:`/`data:` (or flag them).
- Purge `[User-Fang]` rows from the knowledge base (or move them to a moderation queue).
- Dedupe catches.

## 5. Acceptance criteria (release gate)

1.  Every S1/S2 finding in 04 is linked to a closed issue with a test (RLS test, function test, or E2E).
2.  An unauthenticated `curl` against every function except the public allow-list returns 401.
3.  A user A without a friendship cannot: read B's device tokens, ring B, join B's call room, read B's private catches or photos, or see B's presence.
4.  No screen, endpoint or RLS policy refers to a plan, entitlement, price or code (a CI grep plus a schema check), and every feature works for a brand-new free account. Fair-use limits hold when the app is reinstalled or the account is used from several devices.
5.  Turning off the network shows cached or offline data with explicit "offline" or "stale" labels and **never fabricated values**.
6.  The Play pre-launch report and Data safety form match the shipped permissions and the data inventory.
