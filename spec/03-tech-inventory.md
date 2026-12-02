# 03: Technology inventory (open source, third-party APIs, services)

Legend for the **Source** column:

- **O** observed: a version string or literal is in the artifact.
- **D** derived: from the artifact structure.
- **I** inferred.

## 1. Open-source libraries: web layer

| Library | Version | License | Where | Source |
|----|----|----|----|----|
| React / react-dom | 18.3.1 | MIT | main bundle @7722, @139920 | O |
| @supabase/supabase-js (+ auth-js, postgrest-js, realtime-js, storage-js) | 2.105.4 | MIT | main bundle @240950, @347531 | O |
| livekit-client (bundles protobuf-es, sdp-transform, loglevel, events) | 2.19.0 | Apache-2.0 | main bundle @528917 | O |
| @capacitor/core + native-bridge.js | 6.x era (inferred from AndroidX core 1.12 / webkit 1.9) | MIT | `assets/native-bridge.js` | D/I |
| @capacitor/app, @capacitor/geolocation, @capacitor/local-notifications, @capacitor/push-notifications | 6.x (I) | MIT | `capacitor.plugins.json` | O |
| @capawesome-team/capacitor-android-foreground-service | ? | MIT | `capacitor.plugins.json` | O |
| Leaflet | 1.9.4 | BSD-2 | inlined in UnderwaterMapScreen. CDN in map-core / 3d-satellite / spot-editor | O |
| pdf.js (pdfjs-dist) | 5.7.284 | Apache-2.0 | `pdf-DeWlx49F.js` + worker (admin PDF import, stale build) | O |
| three.js | 0.160 (jsdelivr, floating) / 0.148.0 (unpkg) | MIT | 3d-satellite.html, wave-demo.html | O |
| Chart.js | 4.4.0 | MIT | stats.html (CDN) | O |
| qrcode (node-qrcode) | 1.5.3 | MIT | albahaar.html (CDN) | O |
| qrcodejs | 1.0.0 | MIT | qr-codes.html (CDN) | O |
| Vite | ? | MIT | build tool (`__vite__mapDeps`) | D |
| Inter font | — | OFL | Google Fonts | O |

## 2. Open-source / SDK libraries: native layer

Full list: `evidence/android/native-dependencies.txt`.

| Library | Version |
|----|----|
| Capacitor Android (BridgeActivity) | 6.x (I) |
| AndroidX core / core-ktx | 1.12.0 |
| AndroidX appcompat | 1.6.1 |
| AndroidX activity / fragment | 1.8.0 / 1.6.2 |
| AndroidX webkit | 1.9.0 |
| AndroidX core-splashscreen | 1.0.1 |
| AndroidX coordinatorlayout | 1.2.0 |
| kotlinx-coroutines (core/android/play-services) | 1.6.4 |
| Firebase Messaging (+ installations, datatransport 18.1.7, iid-interop 17.1.0) | — |
| Play services base/basement 18.1.0, location 21.1.0, cloud-messaging 17.1.0, tasks 18.0.2 | — |
| PairIP license check (Google Play automatic integrity protection, injected) | — |

## 3. Third-party services and APIs

| Service | Used for | Called from | Terms/limits to respect | Source |
|----|----|----|----|----|
| **Supabase** (`iacynhbrrkrposnevcwq.supabase.co`) | Auth, Postgres, realtime, storage | Client (supabase-js) + static pages via REST | RLS is the only protection for client calls | O |
| **Vercel** (`albahaar.vercel.app`) | Hosting the SPA + `/api/*` serverless | Client | — | O |
| **LiveKit Cloud** (`wss://albahaar-s04irk6t.livekit.cloud`) | Voice/video calls (SFU) | Client + `/api/livekit-token` | Paid by minute | O |
| **Firebase Cloud Messaging** (project `albahaar`, sender 37147565381) | Incoming-call pushes | Native + `/api/push-call` | — | O |
| **LLM provider** | AI coach (`/api/ai-chat`), AR scene analysis, fish ID, shop PDF parsing, spot intelligence report | Server | Paid per token | I (anthropic.com refs in bundle) |
| **TTS provider** | Coach voice (`/api/tts`) | Server | Paid per char | I (elevenlabs.io ref in bundle) |
| **Open-Meteo** forecast / marine / archive | Wind, temperature, waves, currents, SST, historical weather | **Client directly** (+ `/api/weather` server) | Free API is **non-commercial only**; commercial use requires a subscription | O |
| **OpenTopoData** (ETOPO1) | Depth around the user | Client directly | Public instance: 1 req/s, 1000/day | O |
| **Nominatim** (OSM) | Geocoding, reverse geocoding, beach search | Client directly | 1 req/s, valid User-Agent required, no heavy use | O |
| **Overpass API** | Coastline query | Client directly | Fair use, slow | O |
| **sunrise-sunset.org** | Sun times for the coach | Client directly | Attribution | O |
| **Esri ArcGIS World Imagery** | Satellite tiles | Client | Requires an ArcGIS account/attribution for production | O |
| **OpenStreetMap tiles** | Overlay | Client | Tile usage policy forbids heavy app use | O |
| **CARTO basemaps** | Map tab base layer | Client | Free tier with attribution, enterprise for commercial | O |
| **OpenSeaMap** | Seamarks layer (3d-satellite) | Client | — | O |
| **GEBCO** | Bathymetry (referenced/labels) | Client | Attribution | O |
| **Copernicus Sentinel-3 / NASA MODIS** | Chlorophyll / SST in `spot-intelligence` | Server | Attribution | I (source labels in response) |
| **Google Maps** (deep links only) | Directions | Client | — | O |
| **WhatsApp** (`wa.me/21620853933`) | Sales/support | Client | — | O |
| **unpkg / jsdelivr / cdnjs** | Runtime script loading without SRI | Static pages | Supply-chain risk | O |
| **Google Fonts** | Inter | Client | — | O |

## 4. Backend surface recovered from the client

### 4.1 Vercel `/api/*` endpoints

Counts are in `evidence/web/api-endpoints.txt`. "Auth" = whether the client sends a bearer token.

| Domain | Endpoint | Auth sent | Notes |
|----|----|----|----|
| Weather & intel | `GET /api/weather?lat&lon` | no | Fallback values on failure |
|  | `POST /api/spot-intelligence {lat,lon,windSpeed,windDir}` | no | Returns score, SST, chlorophyll, eddy, solunar, report |
| AI | `POST /api/ai-chat {message,lang,assistant,context,history}` | **no** | Client builds the system prompt |
|  | `POST /api/tts {text}` | **no** | Audio blob |
|  | `POST /api/ar-analyze {image,lang}` | **no** | Vision |
|  | `POST /api/identify-fish {image,lang}` | **no** | Stale build only |
|  | `POST /api/parse-shops {text}` | **no** | Admin PDF import |
| Calls/push | `POST /api/livekit-token {roomName,userId,userName}` | **no** | Identity from body |
|  | `POST /api/push-call {subscription,fcm_token,payload}` | **no** | Open relay |
|  | `/api/save-push-token`, `/api/call-user`, `/api/alarm-subscribe` | ? | Stale build |
| Premium | `GET /api/get-prices`, `POST /api/save-prices` | –/yes |  |
|  | `POST /api/redeem-code {code}`, `POST /api/reseller-redeem-code {code}` | yes |  |
| Reseller | `/api/reseller-login`, `/api/reseller-me`, `/api/generate-code {type}`, `/api/reseller-generate-test {days}`, `/api/get-resellers`, `/api/create-reseller`, `/api/topup-reseller`, `/api/reseller-set-password` | yes |  |
| Admin | `/api/admin-delete-user` (also self-delete), `/api/admin-user-sessions`, `/api/admin-kill-session`, `/api/admin-stats`, `/api/admin-online`, `/api/stats-login`, `/api/generate-prepaid-codes`, `/api/generate-test-code`, `/api/admin-*` (broadcast, grant/revoke premium, orphan users, set password, test call, check code) | yes | Some exist only in the stale build |
| Content | `/api/shops`, `/api/market` (token **in JSON body**), `/api/broadcast` | mixed |  |
| Distribution | `GET /api/get-apk` | no | Sideload APK |
| Analytics | `POST /api/analytics` | ? | Stale build |

### 4.2 Supabase objects

Full list: `evidence/web/supabase-usage.txt`.

- **Tables:**
  - `profiles`, `active_devices`, `push_subscriptions`
  - `messages`, `friendships`, `webrtc_signals`
  - `posts`, `post_comments`, `post_likes` (stale), `reports`
  - `catches`, `fishing_knowledge`, `bait_sellers`, `fishing_spots`, `secret_spots`, `secret_spot_ratings` (stale)
  - `app_settings`, `prepaid_codes`, `resellers`, `reseller_codes`, `media` (table)
- **RPCs:**
  - `redeem_prepaid_code`, `revert_expired_premium_if_needed`
  - `admin_set_plan`, `admin_set_name`, `admin_set_banned`
  - `reseller_set_client_name`, `reseller_set_client_banned`, `reseller_unlink_client`
- **Buckets:** `media`, `catch-photos` (both used with `getPublicUrl`, so they are public).
- **Realtime channels:**
  - `mk-online-v1` (presence), `mk-device-lock-<uid>`, `mk-unread-<uid>`
  - `friends-notify-<uid>`, `rtc-<uid>`, `rtc-notify-<uid>`, `posts-feed`
  - `ab-inbox-<uid>`, `fs-<uid>`, `perm-signals-<uid>-<x>`

## 5. Secrets and identifiers in the artifact

| Item | Value / location | Assessment |
|----|----|----|
| Supabase publishable key | `sb_publishable_YDEO…` in premium.html, aktivation.html, spot-editor.html | Meant to be public. Safe only with strict RLS (it isn't, see F-02) |
| Firebase API key | `AIzaSyAYMI-…` in `res/values/strings.xml` | Normal. Must be restricted to package + SHA-1 in GCP |
| LiveKit URL | in main bundle | Public, OK |
| Admin PIN | 4 digits hard-coded in AdminScreen (redacted) | **Must be removed** (F-06) |
| LLM / TTS / LiveKit API secrets | **not** found in the client | Good, they are server-side |
