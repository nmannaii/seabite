# 04: Findings (what must be fixed, what should be improved)

**Severity**:

- **S1** critical: exploitable, data loss, or a store ban
- **S2** high
- **S3** medium
- **S4** low or improvement

**Confidence**:

- **O** observed in the artifact.
- **I** inferred. Usually this depends on server code or RLS that isn't in the APK; verify it against the live backend before acting.

Evidence references point into `evidence/analysis/*.md` (sections) and other files in `evidence/`.

**Free-model update (2026-10-13):** the rewrite is entirely free, which changes three findings:

- **F-40** (selling outside Play Billing) is **resolved by removal**: nothing is sold.
- **F-10**: the premium-expiry, guest-premium, device-lock and test-code parts become obsolete. The block-list part still applies.
- **F-41**: the PairIP-versus-sideload conflict still applies until one distribution channel is chosen (D-1).

Everything else still applies. In the shipped app, all premium checks run on the client only, so making them return "allowed" right away carries no extra risk (P0).

## A. Architecture and security

| ID | Sev | Conf | Finding | Evidence | Impact |
|----|----|----|----|----|----|
| F-01 | S1 | O | **The APK loads remote code.** `server.url=https://albahaar.vercel.app`. The bundled `assets/public` (16 MB, 2 builds) is unused. Native plugins (geolocation, push, notifications, FGS) are exposed to whatever the Vercel deployment serves | `web/capacitor.config.json`, C §3.1, A §0 | No offline mode. A compromised or misconfigured deploy gets native access. The reviewed binary isn't what runs. Play "Device & Network Abuse" risk |
| F-02 | S1 | O+I | **Anonymous write and delete on `fishing_spots`.** `spot-editor.html` does POST (upsert) and DELETE with only the publishable key, and has no login | C §4.1 (@58132, @58802) | Anyone can wipe or deface the spot DB |
| F-03 | S1 | O+I | **Open push-call relay and token harvesting.** The client reads another user's `push_subscriptions.fcm_token`, then calls `POST /api/push-call` with an arbitrary `payload` and no auth. The native side trusts `type`/`callerName` and rings with DND bypass | A §7, C §4.3, `android/decompiled/AlbahaarFCMService.java` | Harassment: fake full-screen calls on any device. FCM tokens leak |
| F-04 | S1 | O+I | **`/api/livekit-token` is unauthenticated**; identity and room come from the request body | A §9 | Anyone can join or eavesdrop on any call room whose name is guessable (`call-<uid8>-<ts>`), and impersonate users |
| F-05 | S1 | O+I | **Open LLM, TTS and vision proxies.** `/api/ai-chat`, `/api/tts`, `/api/ar-analyze`, `/api/identify-fish`, `/api/parse-shops` and `/api/spot-intelligence` get no auth, and **the client supplies the entire system prompt** | B §1, §2, §7, §9 | Unbounded cost (free general-purpose LLM). Prompt control |
| F-06 | S2 | O | **Admin gate is a hard-coded 4-digit PIN** in the JS bundle. `/admin` isn't role-guarded in the router, and an "Admin" button (opacity 0.15) is visible to all Android/web users | B §7, A §1 | UI exposure. Real protection depends entirely on RLS and API checks |
| F-07 | S1 | O+I | **The app recommends permissive RLS.** The admin UI shows SQL that lets any authenticated user INSERT/DELETE `fishing_knowledge`. The admin client also writes `app_settings`, `bait_sellers` and deletes `posts`/`catches` directly | B §7 (@38089) | Any user can wipe or poison the AI knowledge base, and possibly change prices |
| F-08 | S2 | O | **Indirect prompt injection and data poisoning.** Every catch's free-text notes are auto-inserted into `fishing_knowledge`, which is pasted into every user's coach prompt | B §1, §4 | Users can steer other users' AI answers |
| F-09 | S2 | O | **Stored XSS in spot-editor.** DB fields go into `innerHTML` and inline `onclick` without escaping | C §4.2 | Combined with F-02, script runs for editor users |
| F-10 | S2 | O+I | **Client-enforced business rules**: device lock (skipped on iOS), premium expiry (client calls `revert_expired_premium_if_needed`), test-code limit (5/session in the UI), guest premium in localStorage, block list in localStorage only | A §4, §5, §10; B §6 | Account sharing and premium abuse. Blocks don't work across devices |
| F-11 | S2 | I | **Over-broad reads**: resellers run `profiles.select("*")` on clients; the stories bar lists the 20 latest users; presence is global; `push_subscriptions` is readable cross-user | B §3, §6; A §7 | PII exposure (emails), user enumeration |
| F-12 | S2 | O | **Public storage buckets** `media` and `catch-photos` hold catch photos and exact locations | B §4 | Privacy (anglers' secret spots), hotlinking |
| F-13 | S3 | O | `postMessage(..., "*")` to and from the map iframe with no origin check | A §1 | Message spoofing if the app is ever framed |
| F-14 | S3 | O | Third-party scripts from unpkg/jsdelivr/cdnjs **without SRI**, including on `stats.html` (admin) and `spot-editor.html` (DB writes). three.js uses a floating minor version | C §1.1 | Supply-chain compromise |
| F-15 | S3 | O | Self-service account deletion reuses the **admin** endpoint `/api/admin-delete-user {userId, selfDelete:true}` | A §5 | IDOR if the server doesn't bind `userId` to the token |
| F-16 | S3 | O | `/api/market` sends the access token in the JSON body, not in `Authorization` | B §8 | Token logging and leakage |
| F-17 | S3 | O | PostgREST `.or()` filter built from raw user words (`ilike.%word%`) | B §1 | Filter injection, broken queries |
| F-18 | S3 | O | `allowBackup=true` with no extraction rules (WebView localStorage with Supabase tokens gets backed up). FileProvider exposes the external root. Cordova `config.xml` has `<access origin="*"/>` | C §3.4 | Token exfiltration via backup. Over-broad file sharing |
| F-19 | S4 | O | Personal email as the privacy contact. Placeholder WhatsApp `21600000000` and a non-existent support mailbox on support.html | C §4.6 | Trust and legal |

## B. Functional bugs

| ID | Sev | Conf | Finding | Evidence |
|----|----|----|----|----|
| F-20 | S2 | O | `setMsgReloadKey` is undefined, so the visibilitychange handler throws a `ReferenceError` on every resume while the messages overlay is mounted and no call is active | A §9 (@~903700) |
| F-21 | S2 | O | Community **likes and comment counts are never persisted** (local state only). A regression from the stale build's `post_likes` | B §3 |
| F-22 | S2 | O | **Camera-captured posts store `blob:` URLs** in `posts.media_url`, so other users can't see the media. Readers filter out `blob:` as a workaround. Catch photos fall back to blob/data URLs on upload failure | B §3, §4 |
| F-23 | S2 | O | **Bundled builds have no Supabase config** (`rk=void 0`). If `server.url` is removed or unreachable, the app has no backend | A §0 |
| F-24 | S2 | O+I | Capacitor's push `MessagingService` isn't in the manifest, so the JS `pushNotificationReceived` never fires on Android and non-call pushes are dropped in the foreground | C §3.2 |
| F-25 | S2 | O | Declining a call from the notification doesn't notify the caller, who keeps ringing (and the 7 re-sent pushes continue) | C §3.2, A §9 |
| F-26 | S2 | O | `onNewToken` is a no-op, so rotated FCM tokens aren't synced until the next app launch. `push_subscriptions` is keyed by `user_id`, so only one device per user can receive calls | C §3.2, §4.3 |
| F-27 | S3 | O | Catch sync dedupes by local id, which never matches server UUIDs, so partial failures create duplicates. Inserts are retried without `date` (schema drift) | B §4 |
| F-28 | S3 | O | Manifest shortcuts `/?tab=coach` and `/?tab=hout` aren't handled | A §1 |
| F-29 | S3 | O | Versions are inconsistent (2.13.0 / 2.12.11 / 2.10.0). The crash handler hard-codes 2.12.11 and there's no crash reporting. `onCreate(null)` loses all state after process death | C §1.2, §3.2 |

## C. Honesty of data (product integrity)

| ID | Sev | Conf | Finding | Evidence |
|----|----|----|----|----|
| F-30 | S2 | O | **Tide chart is synthetic.** M2+S2 cosines from a fixed epoch, identical for every location | A §6 |
| F-31 | S2 | O | **Weather failures silently show fake values** (22 °C, 14 km/h, 0.4 m waves) | A §6 |
| F-32 | S3 | O | "Best times" are fixed clock windows that ignore local sunrise/sunset. The moon phase uses a simple synodic approximation | A §6 |
| F-33 | S3 | O | "AR LIVE" crowd and bait signals are static strings. The best bearing is a heuristic from hard-coded polygons | B §2 |
| F-34 | S3 | O | The 5,000-spot dataset: 53 % near-duplicates, empty region fields, many inland wadis and salt flats. Hotspots are GIS-estimated but shown as recommendations | C §2 |
| F-35 | S3 | O | Privacy policy contradicts behaviour: it calls LiveKit "P2P", omits chat, media, AI vision, analytics and third-party geo APIs, and contradicts the delete page about AI chat retention | C §6 |

## D. Store policy and permissions

| ID | Sev | Conf | Finding | Evidence |
|----|----|----|----|----|
| F-40 | S1 | I | Premium digital content sold outside **Google Play Billing** (codes via WhatsApp and resellers) while distributed on Play | C §5 |
| F-41 | S2 | O | Distribution conflict: Play build with the PairIP license check, while users are told to sideload from `/api/get-apk` (sideloaded copies fail the license check) | C §3.3 |
| F-42 | S2 | O | `SCHEDULE_EXACT_ALARM` declared but unused | C §5 |
| F-43 | S2 | O | `FOREGROUND_SERVICE_CAMERA` and FGS type `camera` declared; only `microphone` is used | C §5 |
| F-44 | S2 | O | Launcher activity is statically `showWhenLocked`/`turnScreenOn` (the whole app shows over the lock screen) | C §3.2 |
| F-45 | S2 | I | `USE_FULL_SCREEN_INTENT` and a DND-bypassing call channel need a Play declaration that calling is a core function | C §5 |
| F-46 | S3 | O | Third-party free APIs are called directly from every client against their usage policies (Nominatim without User-Agent and over 1 req/s, OSM tiles, OpenTopoData 1000/day, Open-Meteo non-commercial, Esri without a key). `_t` cache-busters defeat caching | A §6, B §5 |

## E. Performance and code quality

| ID | Sev | Finding | Evidence |
|----|----|----|----|
| F-50 | S3 | All 7 tabs stay mounted and toggle via opacity, so the map iframe, timers and camera hooks keep running. A full-body reflow hack runs on every resume. `profiles select *` runs on every focus | A §1, §16 |
| F-51 | S3 | 10–20 un-deduplicated external requests per position change (map, coach). Weather is polled every 10 min with no shared cache | A §6, B §1, §5 |
| F-52 | S3 | APK bloat: 2 builds, pdf.js (unused), data shipped 4×, 1.3 MB `ring.wav` | C §3.1, `web/asset-inventory.tsv` |
| F-53 | S3 | 49 empty `catch{}` blocks, no telemetry, no error reporting | A §16 |
| F-54 | S3 | i18n leakage: hard-coded German and French strings. `index.html` has `lang="ar" dir="ltr"`. "Light mode" is a CSS brightness filter | A §2 |
| F-55 | S4 | Inline-style React with no design system or types. The DB schema is managed with hand-run SQL. Admin price writes have two code paths (`app_settings` upsert and `/api/save-prices`) | B §7, §9 |
| F-56 | S4 | The 4 s auto-reload safety net in `index.html` can loop on slow devices | A §16 |
| F-57 | S4 | Denormalized `user_name` on posts and comments can be spoofed and goes stale | B §3 |
