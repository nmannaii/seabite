# 08: Open-source project definition

This document turns the rewrite spec ([05](05-rewrite-spec.md)) into an **independent open-source project**. It fixes the identity, licence, clean-room rules, dependency choices and self-hosting story. Product behaviour is in [09](09-product-spec.md), algorithms in [10](10-domain-logic.md), the API in [11](11-api-contract.md) and the delivery plan in [12](12-roadmap.md).

Status: draft, 2026-12-01. Every choice marked **(decision)** can be changed; the table in §9 lists them.

## 1. Identity

| Item | Value |
|----|----|
| Name | **Seabite** (Arabic script: سي بايت). From "sea" + "bite", as in "the fish are biting": the question the app answers. Chosen 2026-12-01; trademark search pending (D-OSS-1) |
| Package id | `org.seabite.app` (confirm the domain is available before the first store upload) |
| Tagline | "Free, open fishing companion for the Mediterranean shore" (ar/tn/fr/en) |
| Scope | Tunisia first (data, languages, species), designed so another coastline is a data pack, not a fork |
| Users | Shore and surfcasting anglers, small-boat anglers, beginners who want advice |
| Promise | Free for everyone, no ads, no paywall, no data sale, real data or an honest "unavailable", works offline at the shore |

**Do not reuse the original product's identity.** The open-source app must not use the name "Albahaar"/"البحّار", its logo, icons, screenshots, colour scheme as a trade dress, store listing text, domains, the WhatsApp support number, or the "Ammi Habib" persona name and text. A distinct name and look avoid trademark and passing-off problems and avoid users confusing the two apps.

## 2. Clean-room rules

The analysis in 01–07 was done on a shipped binary. The open-source code must be written from this **behavioural** spec, not from the binary.

1.  **Do not copy code.** No minified or decompiled code from the APK goes into the repository, not even "cleaned up". Identifiers such as `ay()`, `R8` or `__` in the evidence notes are references for reviewers, not templates.
2.  **Do not copy assets.** No images, icons, sounds, fonts, map styles, HTML pages or CSS from the APK.
3.  **Do not copy authored text.** UI strings, forecast templates, persona prompts, the charter and marketing copy are rewritten from scratch in all four languages.
4.  **Do not copy the bundled datasets.** `tn_fishing_spots_5000.json`, `tunisia_surfcasting_hotspots_checked_v2.*`, `tn_named_beaches.json` and `tn_baits.json` are not imported. Spots are rebuilt from open data by the pipeline in R-SPOT-1/2 (05 §2.12, 10 §6).
5.  **Facts are fine, tables are re-derived.** Common fish names (ar/tn/fr/en) are public knowledge. Species parameters (temperature ranges, depth, seasonality) are re-authored from cited sources (FishBase, FAO, INSTM publications, local angler review). The as-is values in [evidence/web/species-catalog-as-is.md](evidence/web/species-catalog-as-is.md) are kept only as a cross-check.
6.  **Evidence stays out of the code repo.** The `spec/evidence/` directory (decompiled classes, extracted configs) is not published with the open-source repository. Publish only the behavioural documents 05 and 08–12, after removing evidence excerpts.
7.  Contributors sign off commits (DCO, `Signed-off-by`) and confirm they did not copy from the original app.

*This is engineering guidance, not legal advice. Have the licence choice and the clean-room process reviewed by a lawyer familiar with Tunisian and EU law before the first public release.*

## 3. Licences **(decision D-OSS-2)**

| Part | Licence | Why |
|----|----|----|
| Mobile/web client (`apps/*`, `packages/*`) | **MPL-2.0** | File-level copyleft. Compatible with Google Play and the Apple App Store, which strict GPL is not when third-party contributors hold copyright |
| Backend (`supabase/functions`, `services/*`, migrations) | **AGPL-3.0-or-later** | Anyone who runs a modified public instance must share their changes |
| Spot database derived from OSM | **ODbL 1.0** | Required share-alike for OSM-derived databases |
| Curated content (species texts, tips, knowledge chunks) | **CC BY-SA 4.0** | Lets other projects reuse it with credit |
| Documentation | **CC BY 4.0** | — |
| Artwork and brand | All rights reserved, trademark policy | Forks must rename (same model as Firefox/Thunderbird). Lets the official build stay identifiable |

Every source file carries an SPDX header. CI runs `reuse lint` (REUSE 3.x) and a licence scanner on dependencies; GPL-only client dependencies are rejected because they would conflict with MPL-2.0 store builds.

## 4. Proprietary pieces in the original, and their open replacements

The original used several closed services. Each one becomes an **adapter** behind an interface, with an open default and an optional hosted alternative.

| Concern | Original | Open default (self-hostable) | Optional hosted adapter | Interface |
|----|----|----|----|----|
| Backend platform | Supabase Cloud + Vercel | **Supabase self-hosted** (Docker Compose, Apache-2.0): Postgres 15+, PostGIS, pgvector, GoTrue, Realtime, Storage, Edge Runtime | Supabase Cloud | — |
| LLM (coach, vision, parsing) | Claude via open proxy (inferred) | **OpenAI-compatible endpoint** served by vLLM, llama.cpp or Ollama (any open-weights instruct model with Arabic support) | **Anthropic Claude** (`claude-sonnet-5-5` chat/vision, `claude-haiku-5-5` cheap tasks); recommended for the official public instance because Derja quality matters | `LlmProvider.chat(stream)`, `.vision()` |
| Embeddings (RAG) | none (`ilike` search) | **bge-m3** (MIT, 1024-dim, multilingual incl. Arabic) via Hugging Face TEI | any 1024-dim provider | `Embedder.embed(texts)` |
| TTS | ElevenLabs (inferred) | **Piper** (MIT) with an Arabic voice; French/English voices | ElevenLabs or similar for Derja | `Tts.speak(text, lang)` |
| STT | Web Speech API | On-device Web Speech / Android SpeechRecognizer; **whisper.cpp** server optional | — | `Stt.transcribe(audio, lang)` |
| Push | FCM only | **UnifiedPush** (ntfy or any distributor) in the `foss` flavour | FCM (`play` flavour), APNs (iOS) | `PushSender.send(device, payload)` |
| Calls | LiveKit Cloud | **LiveKit server** self-hosted (Apache-2.0) + coturn | LiveKit Cloud | — |
| Base map tiles | CARTO, OSM tile server, Esri | **Protomaps PMTiles** (OSM-derived, ODbL) on object storage, MapLibre style in repo | MapTiler / Stadia | style URL in `/config` |
| Satellite | Esri World Imagery (no key) | **EOX Sentinel-2 cloudless 2016** (CC BY 4.0; later years are CC BY-NC-SA, verify before use) | MapTiler Satellite / Esri with key | style URL in `/config` |
| Bathymetry | OpenTopoData ETOPO1 at runtime | **EMODnet DTM** + **GEBCO 2024** pre-tiled into PMTiles raster + contour vectors | — | — |
| Geocoding | Public Nominatim/Overpass | **Photon** (Apache-2.0) on a Tunisia + neighbours extract | commercial geocoder | `/geo/*` endpoints |
| Weather/marine | Open-Meteo from each client | Server ingestion from Open-Meteo (licence check R-SPOT-9) or self-hosted **open-meteo** (AGPL-3.0); Copernicus Marine MED as fallback | — | ingester module |
| Crash reporting | none | **GlitchTip** (MIT, Sentry protocol) with the MIT Sentry SDKs; opt-in | Sentry SaaS | DSN in build config |
| Analytics | none | none by default; optional self-hosted **Umami** for the website only | — | — |
| Licence check | PairIP (Play) | **none** | — | — |

## 5. Build flavours

| Flavour | Store | Differences |
|----|----|----|
| `play` | Google Play | FCM push, Google Sign-In, Play In-App Updates optional |
| `foss` | F-Droid, GitHub Releases | No Google Play Services, no Firebase, no proprietary SDKs. UnifiedPush instead of FCM. Sign-in with email, magic link or OIDC only. Reproducible build |
| `ios` | App Store / TestFlight | APNs, Sign in with Apple (required by App Store rules if other social logins are offered) |
| `web` | PWA at the public instance | Web Push (VAPID), no calls ringing when closed |

The flavour only swaps adapters; features and screens are identical. Capacitor plugins that pull Google libraries are referenced only from the `play` Gradle flavour.

## 6. Repository layout

    seabite/
      apps/
        mobile/          Capacitor 7 shell; android/ (flavours play|foss), ios/
        web/             SPA (same code as mobile) + PWA manifest + website (about, privacy, attributions)
        admin/           Admin SPA, separate origin, never shipped in mobile
      packages/
        core/            Pure TS: scoring, solunar, tide extrema, units, species logic, zod schemas (shared with functions)
        ui/              M3 theme (tokens from a seed colour), MUI wrappers for M3 components, fonts, icons, RTL (Storybook)
        i18n/            ICU message catalogs ar, tn, fr, en (+ plural rules) and the lint script
        api-client/      Typed client generated from 11-api-contract (OpenAPI 3.1)
        providers/       LlmProvider, Embedder, Tts, PushSender adapters
      supabase/
        migrations/      Schema, RLS, functions, seed (no secrets)
        functions/       Edge Functions (Deno)
        tests/           pgTAP
      services/
        ingester/        Weather/marine/sea-level ingestion worker (cron)
        tiles/           Scripts to build PMTiles (base, bathymetry, contours)
      tools/
        spots/           Spot pipeline (Python): OSM extract → candidates → features → static score
        species/         Species catalogue sources and build script
      deploy/
        compose/         docker-compose.yml for a full self-hosted instance
        k8s/             optional Helm chart
      docs/              Contributor and operator docs (from 08–12)
      LICENSES/          REUSE licence texts

## 7. Self-hosting

A single `docker compose up` in `deploy/compose` must bring up a working instance on one VM (4 vCPU, 8 GB RAM, 80 GB disk, without a local LLM):

- Supabase stack (db, auth, rest, realtime, storage, edge-runtime, studio behind auth)
- `ingester` (cron every 3 h) and `tiles` (static file server for PMTiles, or MinIO)
- `photon` geocoder
- optional profiles: `livekit` + `coturn` (calls), `ntfy` (UnifiedPush), `tei` (embeddings), `piper` (TTS), `llm` (llama.cpp/vLLM, needs a GPU for useful speed), `glitchtip`

Configuration is one `.env` file. The mobile app reads the instance URL from build config, and the `foss` flavour lets an advanced user point the app at another instance from Settings → About → Server (hidden behind 7 taps on the version, then a confirm dialog).

Operator docs cover: backups (`pg_dump` + storage sync), key rotation, upgrades (migrations are forward-only), cost caps for the hosted LLM, and moderation duties.

## 8. Governance and community

- Code hosting: a public Git forge (GitHub or Codeberg). Issues in English, with Arabic and French welcome.
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1), `SECURITY.md` (private disclosure address, 90-day policy), `GOVERNANCE.md` (maintainers, decision by lazy consensus, the owner breaks ties).
- Translations through Weblate (self-hosted or hosted.weblate.org libre plan). Derja reviewers are named per release.
- Data contributions: spot corrections and species notes enter through the app (moderated) or through PRs to `tools/spots/overrides.csv` and `tools/species/`.
- Release cadence: monthly minor releases; security fixes as needed. Semantic versioning; `versionCode` derived from the version.
- Funding (D-1 in 05): donations through Liberapay/Open Collective shown on the website, never gating features.

## 9. Decisions for the owner

| ID | Decision | Default in this spec |
|----|----|----|
| D-OSS-1 | Project name and brand | **Seabite** (chosen). Before launch: trademark search at INNORPI, EUIPO, WIPO Global Brand Database and USPTO (class 9 software, class 28 fishing tackle); register the domain and store listings. App-store search on 2026-12-01 found no app with this name; ShoreCasts, CastWise, Saltline and Mouja were rejected as already in use |
| D-OSS-2 | Licences | MPL-2.0 clients, AGPL-3.0 backend, ODbL spots, CC BY-SA content (§3) |
| D-OSS-3 | Who runs the official public instance | Project maintainers, with cost caps; others may self-host |
| D-OSS-4 | Default LLM for the public instance | Claude (hosted adapter); open-weights adapter supported and tested in CI |
| D-OSS-5 | Ship an F-Droid build | Yes, from v1.0 |
| D-OSS-6 | Keep voice/video calls (05 D-2) | Not in v1; chat + voice notes first (see 12) |
| D-OSS-7 | Publish the reverse-engineering evidence | No. Publish only the behavioural spec |
