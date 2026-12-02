# 02: Architecture (as-is)

## 1. Big picture

    ┌──────────────────────── Android APK (com.albahaar.app 2.13.0) ────────────────────────┐
    │ pairip.Application → AlbahaarApplication (crash file writer)                          │
    │ MainActivity extends Capacitor BridgeActivity  (onCreate(null), showWhenLocked)       │
    │   └─ Android System WebView ── loads ──►  https://albahaar.vercel.app  (server.url)   │
    │        Capacitor plugins exposed to that origin:                                      │
    │        App · Geolocation · PushNotifications · LocalNotifications · ForegroundService │
    │ AlbahaarFCMService (incoming-call data push → ringtone + CallStyle full-screen notif) │
    │ CallDeclineReceiver (stop ringtone, cancel notif 9001)                                │
    │ assets/public/** 16 MB bundled SPA (2 builds, NOT used at runtime)                    │
    └───────────────────────────────────────────────────────────────────────────────────────┘
                     │ HTTPS                         │ WSS                       │ FCM
                     ▼                               ▼                           ▼
    ┌──── Vercel (albahaar.vercel.app) ────┐  ┌─ LiveKit Cloud ─┐    ┌─ Firebase project "albahaar" ─┐
    │ Static SPA (React 18 + Vite)         │  │ albahaar-s04irk6t│    │ FCM sender 37147565381        │
    │ /api/* serverless (~50 endpoints):   │  │ .livekit.cloud   │    └───────────────────────────────┘
    │  ai-chat, tts, ar-analyze,           │  └──────────────────┘
    │  identify-fish, spot-intelligence,   │
    │  weather, push-call, livekit-token,  │──► LLM provider (inferred Anthropic Claude)
    │  redeem-code, reseller-*, admin-*,   │──► TTS provider (inferred ElevenLabs)
    │  get-prices, get-apk, analytics …    │──► Copernicus/NASA ocean data (inferred, chlorophyll/SST/eddies)
    └──────────────────────────────────────┘──► FCM HTTP v1
                     │
                     ▼
    ┌──── Supabase (iacynhbrrkrposnevcwq.supabase.co) ────┐
    │ Auth (email+password) · Postgres + RLS · Realtime    │
    │ Storage buckets: media, catch-photos (public)        │
    └──────────────────────────────────────────────────────┘
    Direct from every client: Open-Meteo (forecast/marine/archive), OpenTopoData ETOPO1,
    Nominatim, Overpass, sunrise-sunset.org, Esri/ArcGIS tiles, OSM tiles, CARTO tiles,
    OpenSeaMap, unpkg/jsdelivr/cdnjs scripts, Google Fonts.

## 2. Native layer (Android)

| Component | Role | Evidence |
|----|----|----|
| `com.pairip.application.Application` | Play-injected wrapper that runs `LicenseClient.checkLicense()` and then the app's `AlbahaarApplication` | `evidence/android/decompiled/pairip_Application.java` |
| `AlbahaarApplication` | Uncaught-exception handler that writes `last_crash.txt` with the hard-coded `Version: 2.12.11` | `…/AlbahaarApplication.java` |
| `MainActivity` | Capacitor bridge. `super.onCreate(null)` discards saved state. Lock-screen flags are applied for `incoming_call` intents, and the ringtone stops on resume | `…/MainActivity.java` |
| `AlbahaarFCMService` | Handles `data.payload` JSON `{type:"incoming-call", callerName, withVideo}`: 15 s wakelock, channel `albahaar-calls-v3` (bypasses DND, custom `ring.wav`), looping ringtone for 55 s, `CallStyle.forIncomingCall` full-screen intent. `onNewToken` is a no-op | `…/AlbahaarFCMService.java` |
| `CallDeclineReceiver` | Stops the ringtone and cancels notification 9001 (doesn't notify the caller) | `…/CallDeclineReceiver.java` |
| Capacitor plugins | `@capacitor/app`, `geolocation`, `local-notifications`, `push-notifications`, `@capawesome-team/capacitor-android-foreground-service` | `evidence/web/capacitor.plugins.json` |
| Manifest | 17 permissions; launcher activity `showWhenLocked`/`turnScreenOn`; FGS type `camera\|microphone`; `allowBackup=true`; FileProvider exposes the external root |

There are no native libraries (`lib/` is absent) and no custom native business logic. All product logic lives in the web layer.

## 3. Web layer (React SPA)

- **Build:** Vite (`__vite__mapDeps`), lazy chunks per screen, inline styles (no CSS framework), Inter from Google Fonts.
- **Entry:** `index.html` loads `/assets/index-DKyQsVFR.js`. A 4 s "React didn't mount → `location.reload(true)`" safety net is included. The service worker is unregistered inside the WebView and registered on the web.
- **Routing:** hand-written path switch: `/reseller`, `/admin`, otherwise the login screen or the tab shell. Tab state lives in `history.pushState`. All 7 tabs stay mounted and are hidden with `opacity`.
- **State:** React context providers (auth `iy`, presence `mE`), with heavy use of `localStorage` (`mk_*` / `ab_*` keys, see A-core §14).
- **Backend access:**
  - `@supabase/supabase-js` 2.105.4 directly from the client, for tables, RPCs, storage and realtime.
  - `fetch('/api/…')`. On native, `window.fetch` is monkey-patched to prefix `https://albahaar.vercel.app`.
- **Map tab:** a separate page `map-core.html` (Leaflet via CDN) in an `<iframe>`, controlled through `postMessage(…, "*")` without an origin check.
- **i18n:** in-bundle dictionaries for `ar`, `tn`, `fr` and `en`. RTL is set per element.

## 4. Key runtime flows

### 4.1 Login and session

1.  Email/password `signUp` or `signInWithPassword`. On sign-up the client upserts `profiles {id,name,plan:'free',email}`.
2.  If `profiles.banned`, the client signs out.
3.  **Device lock:** the client upserts `active_devices {user_id, device_id}`. A realtime change with a different device id signs the client out (Android/web only).
4.  If `premium_expires_at < now`, the client calls `rpc('revert_expired_premium_if_needed')`.
5.  3.5 s after login, push registration runs: Capacitor `PushNotifications.register()` → upsert `push_subscriptions {user_id, fcm_token}` (`onConflict: user_id`).

### 4.2 Voice/video call

1.  The caller creates room `call-<uid8>-<ts>` and gets a token from `POST /api/livekit-token {roomName,userId,userName}` (no auth header).
2.  The caller inserts `webrtc_signals {type:'call-request', payload:{roomName, callerName, withVideo}}` for the callee (Supabase realtime).
3.  The caller reads the callee's `push_subscriptions` row and `POST /api/push-call {fcm_token, payload}` (no auth), repeating every 4 s up to 7×.
4.  On the callee device, `AlbahaarFCMService` rings and shows a full-screen CallStyle notification. Answering opens `MainActivity` with `incoming_call=true`.
5.  Both sides join the LiveKit room. During the call a microphone foreground service and a Wake Lock run, and `profiles.in_call` is updated.
6.  Reject or end is sent as a `webrtc_signals` row. A decline from the notification only silences the callee's device locally.

### 4.3 Premium purchase

User → WhatsApp → pays offline (cash or transfer) → receives a code → redeems it in-app: `/api/reseller-redeem-code` if the code contains `-=, otherwise =/api/redeem-code` → server sets `profiles.plan/premium_expires_at` → client `refreshProfile`.

### 4.4 AI coach turn

1.  On mount the client gathers context: GPS, `/api/weather`, Nominatim reverse geocoding, 5× Open-Meteo SST probes, sunrise-sunset, `/api/spot-intelligence`.
2.  Per message the client searches `fishing_knowledge` with `ilike` over the user's words and loads all active `bait_sellers`.
3.  The client **builds the full system prompt** (persona + date/time + live data + RAG + dictionary + formatting rules).
4.  `POST /api/ai-chat {message, lang, assistant, context, history[6]}` → `{displayText, voiceText}`.
5.  Optional `POST /api/tts {text}` → audio blob.

### 4.5 Catch logging

Form → optional photo upload (`catch-photos/<uid>/<ts>.jpg`; on failure the blob URL is saved) → Open-Meteo archive weather → `catches.insert` (retried without `date` on schema error) → **also** `fishing_knowledge.insert` (with notes tagged `[User-Fang]`). Offline entries are saved in `mk_catches` and bulk-inserted after login.

## 5. Build and release observations

- The bundled `dist` contains **two independent builds** (see `evidence/web/build-chunk-ownership.txt`), unused data copies, the pdf.js worker, 0-byte `cordova.js` stubs and a Cordova `config.xml` with `<access origin="*"/>`.
- The bundled builds were compiled **without** `VITE_SUPABASE_URL`/`ANON_KEY` (`const rk=void 0` @354380), so they couldn't work even if loaded.
- Versions are inconsistent: manifest 2.13.0, crash handler 2.12.11, download page v2.10.0, guide page v2.12.11 "~135 MB".
- The DB schema is maintained by hand in SQL (admin UI hints "docs/security-stage2b.sql ausführen", i.e. "run docs/security-stage2b.sql"), and code retries inserts on schema drift.
