# 01: App overview (as-is)

## 1. Product

**Albahaar** (البحّار, "the sailor") is a smart sea-fishing companion for **Tunisia**, aimed mainly at shore and surfcasting anglers. Marketing copy: *"أول منصة صيد ذكية في تونس"* ("the first smart fishing platform in Tunisia"); `index.html` description: *"صياد تونسي: خرائط، طقس، سجلات الصيد، ومدرب ذكاء اصطناعي للبحر المتوسط"* ("Tunisian fisher: maps, weather, catch logs and an AI coach for the Mediterranean").

| Aspect | Value | Evidence |
|----|----|----|
| Markets | Tunisia (country code `tn` hard-wired in geocoding, TN governorates and ports) | A-core §6 |
| Languages | Arabic (`ar`), Tunisian Derja (`tn`), French (`fr`), English (`en`). German leaks into the UI | A-core §2 |
| Platforms | Android (this APK), PWA (web), iOS (code paths `Ke()` hide premium/guest on iOS) | A-core §1, §5 |
| Brand colours | `#08111F` / `#020D1F` background, `#00C8A0` accent | `evidence/web/capacitor.config.json`, `manifest.json` |
| Domains | `albahaar.vercel.app` (prod), `albahaar-app.com` (marketing / newer build) | `evidence/web/external-hosts.txt` |
| Support channel | WhatsApp +216 20 853 933 | C §4.6 |
| Developer hints | German code comments and strings ("Sicherheitsnetz", "Anruf läuft…"), a German crash-log locale, a privacy contact on a German mail domain (inferred: a German-speaking developer) | C §1 |

## 2. Users and roles

| Role | How it is identified | Capabilities |
|----|----|----|
| Guest | `mk_user` in localStorage, `id:"local"` (Android/web only) | Home, map and catch log stored locally |
| Free user | Supabase email/password, `profiles.plan="free"` | Home, map, catch log (synced), community, chat, calls |
| Premium user | `profiles.plan="premium"` + `premium_expires_at` | Also the 3D/underwater map, AR, and the AI coach |
| Reseller | `profiles.role="reseller"` + `resellers` row | Reseller portal: generate codes from a prepaid balance, test codes, manage linked clients |
| Admin | `profiles.is_admin` (or the hard-coded PIN, see F-06) | Users, plans, bans, sessions, prepaid codes, resellers, prices, bait sellers, shops (PDF import with AI), moderation, knowledge base, stats |

## 3. Feature map (current build, `index-DKyQsVFR.js`)

Bottom navigation with 7 tabs: `home, map, 3d, ar, hout, community, coach`. The tabs `3d`, `ar` and `coach` are premium. On iOS, non-premium users see only `home, map, hout`.

| Tab / screen | What it does | Main data sources |
|----|----|----|
| **Home** | Current weather and sea state, fish-activity score per species (30 species), "best times", tide chart (synthetic), moon phase, template-generated forecast text in 4 languages, region selector | `/api/weather`, `/api/spot-intelligence`, Open-Meteo Marine (SST), OpenTopoData (depth), Overpass/Nominatim (coastline) |
| **Map** | Leaflet map in an iframe (`/map-core.html`) with fishing spots, filters, fly-to, locate | CARTO basemaps, bundled spot datasets |
| **3D / Underwater map** | Satellite imagery, depth estimate around the user, live wind/waves/currents/SST, the 3 nearest spots, Google Maps directions | Esri World Imagery, OSM, Open-Meteo forecast and marine, OpenTopoData ETOPO1, Nominatim |
| **AR** | Rear-camera view with a compass radar that points to the "best bearing" (heuristic from wind and coastline polygons). Sends a frame for AI scene analysis | `getUserMedia`, `/api/ar-analyze` (vision LLM) |
| **Hout (حوت, "fish") – catch log** | Log a catch: species, weight, length, place, date, bait, technique, photo. Historical weather for that date is attached automatically. Works offline in localStorage and syncs later | Supabase `catches`, bucket `catch-photos`, Open-Meteo archive, Nominatim |
| **Community** | Instagram-style feed (photo/video posts, stories ring, comments, report, block, region filter), in-app camera and video recording | Supabase `posts`, `post_comments`, `reports`, bucket `media`, realtime `posts-feed` |
| **Messages / friends / calls** (overlay) | Friend requests, 1:1 chat with voice notes, online presence, voice/video calls with ringing via FCM | Supabase `messages`, `friendships`, `profiles`, `webrtc_signals`, presence; LiveKit Cloud; `/api/livekit-token`, `/api/push-call` |
| **AI coach** | Chat with two personas: *Ammi Habib* (warm, funny Tunisian veteran fisherman speaking Derja) or a *pro surfcasting coach / marine scientist*. Uses live sea data, client-side retrieval (RAG) from `fishing_knowledge` and `bait_sellers`, voice output (TTS) and voice input (Web Speech) | `/api/ai-chat` (inferred: Claude), `/api/tts` (inferred: ElevenLabs), `/api/spot-intelligence` |
| **Profile / premium** | Language, theme ("light mode" is a brightness filter), premium upsell, code redemption, account deletion | `/api/get-prices`, `/api/redeem-code`, `/api/reseller-redeem-code`, `/api/admin-delete-user` |
| **Reseller portal** (`/reseller`) | Balance, generate 1-month/12-month codes, test codes, client list (rename/ban/unlink) | `/api/generate-code`, `/api/reseller-*`, `reseller_*` RPCs |
| **Admin** (`/admin`) | See role table above | `admin_*` RPCs, `/api/admin-*`, direct table writes |

Features in the **stale** build (`index-II9cI4Wt.js`, also shipped) but **missing** from the current one: Market (classifieds), KI-Spots (AI spot finder over 5,000 spots, `secret_spots`), fish identification from a photo (`/api/identify-fish`), persisted likes (`post_likes`), admin broadcast, analytics. See B-screens §0 and §8.

Standalone web pages that also ship: marketing landing (`albahaar.html`), pricing (`subscribe.html`), activation (`premium.html`, `aktivation.html`), reseller portal (`revendeurs.html`), admin KPI (`stats.html`), spot DB editor (`spot-editor.html`), 3D satellite demo, APK download and install guides, privacy and account-deletion pages. See C §1.

## 4. Business model (as-is; **superseded**)

> **Product decision (2026-10-13):** the rewritten Albahaar is **entirely free**. There is no premium tier, no codes, no resellers and no in-app purchases, and every feature is available to every user. The section below only records how the shipped app 2.13.0 worked. See R-FREE-1…4 in [05-rewrite-spec.md](05-rewrite-spec.md).

- **Freemium.** Premium costs **5 TND/month** (struck-through 8) or **45 TND/year** (struck-through 60). Prices come from `/api/get-prices` and `app_settings`. Reseller cost price: 3.5 TND/month, 39 TND/year. One place shows 49 TND/year for users, so prices are inconsistent.
- **No in-app payment.** The button reads "💳 الدفع قريباً — تواصل معنا" ("payment coming soon, contact us") and opens WhatsApp. Users buy a 16-character code (`XXXX-XXXX-XXXX-XXXX`) from a reseller or the owner and redeem it in the app.
- **Reseller network**: prepaid balance topped up by the admin; resellers mint codes and test codes.
- **Single-device lock**: one active device per account, enforced by the client through realtime (anti account-sharing).
- **Distribution**: Google Play (Play stamp, PairIP license check) *and* sideloading from `/api/get-apk` via download/guide pages.

## 5. Datasets bundled

| File | Content | Quality |
|----|----|----|
| `tn_fishing_spots_5000.json` | 5,000 "spots" generated from OSM names plus an ETOPO1 coastline buffer | 2,647 within about 100 m of another spot. `gov`/`reg` empty in all records. Many inland wadis and salt flats (C §2) |
| `tunisia_surfcasting_hotspots_checked_v2.{json,geojson,csv}` | 107 coast locations × 5 sea points with depth estimate, seabed, best fish, confidence | GIS-estimated, none field-verified. Shipped 3× (+ a 4th copy in `tn_named_beaches.json`) |
| `tn_named_beaches.json` | 107 beaches (fr/ar names, coords) | Duplicate of the above |
| `tn_baits.json` | 8 baits with Derja names, target fish, season, time, bottom type | Small and hand-curated |
| In-code tables | 30 species with seasonality and environmental preferences, ~18 port cities, ~40-entry fish-name dictionary (fr/Derja/ar), coastline polygons | Hard-coded in JS |
