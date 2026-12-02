# 06: Data model and API (recovered → proposed)

## 1. Recovered schema (as-is, from client usage)

This was reconstructed from column names in `.from().select/insert/update` calls and REST bodies. Types are inferred. Full raw extraction: `evidence/web/supabase-usage.txt`.

| Table | Columns seen | Notes |
|----|----|----|
| `profiles` | id, name, email, plan, premium_expires_at, role, is_admin, banned, in_call, reseller_id, created_at | Client upserts on sign-up. Resellers read `*` |
| `active_devices` | user_id, device_id, updated_at | Device lock via realtime |
| `push_subscriptions` | user_id (unique), fcm_token, subscription | Readable cross-user (F-03) |
| `messages` | id, from_user_id, to_user_id, from_name, text, read, iv, created_at | `iv` suggests abandoned E2E encryption |
| `friendships` | requester_id, addressee_id, status (pending/accepted) |  |
| `webrtc_signals` | from_user_id, to_user_id, type, payload (JSON string), created_at | Call signalling |
| `posts` | id, user_id, user_name, caption, location, media_url, is_video, likes_count, comments_count, region, created_at |  |
| `post_comments` | post_id, user_id, user_name, text, created_at |  |
| `post_likes` | (stale build) |  |
| `reports` | post_id, reported_user, reporter, created_at |  |
| `catches` | id, user_id, fish_name, weight, length, location, date, notes, photo_url, time_of_day, weather, wind_speed, bait, technique, created_at |  |
| `fishing_knowledge` | region, fish, season, bait, technique, notes, (wind) | Fed from catches (F-08) |
| `bait_sellers` | name, city, city_ar, phone, region, active |  |
| `fishing_spots` | id, name, region, lat, lng, … | Anonymous write (F-02) |
| `secret_spots`, `secret_spot_ratings` | (stale build) |  |
| `app_settings` | key, value | Prices |
| `prepaid_codes` | code/serial, used_by, used_at, … |  |
| `resellers` | id, profile_id, name, phone, city, balance, portal_email |  |
| `reseller_codes` | code, status, used_by, type |  |
| `media` | (table + bucket) |  |

**RPCs:** `redeem_prepaid_code`, `revert_expired_premium_if_needed`, `admin_set_plan`, `admin_set_name`, `admin_set_banned`, `reseller_set_client_name`, `reseller_set_client_banned`, `reseller_unlink_client`. **Buckets (public):** `media`, `catch-photos`.

**Free-model note:** the rewrite removes these monetisation objects: `profiles.plan`, `premium_expires_at`, `reseller_id`, the tables `prepaid_codes`, `resellers`, `reseller_codes` and `active_devices`, and the RPCs `redeem_prepaid_code`, `revert_expired_premium_if_needed`, `admin_set_plan` and `reseller_*`. See R-FREE-1 in [05-rewrite-spec.md](05-rewrite-spec.md).

## 2. Proposed schema (core)

``` sql
-- identities ---------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  avatar_path text,
  locale text not null default 'ar' check (locale in ('ar','tn','fr','en')),
  home_region text,
  status text not null default 'active' check (status in ('active','banned','deleted')),
  created_at timestamptz not null default now()
);
create view public_profiles as select id, display_name, avatar_path from profiles where status='active';

create table devices (
  id uuid primary key, user_id uuid not null references profiles on delete cascade,
  platform text not null check (platform in ('android','ios','web')),
  push_token text, app_version text, last_seen_at timestamptz not null default now(),
  unique (user_id, id)
);   -- RLS: owner only; push_token never selectable by others (column privilege)

-- no monetisation tables: the app is entirely free (R-FREE-1).
-- Fair-use counters live in ai_usage (see ops section).

-- domain -----------------------------------------------------------------------
create table species (id text primary key, names jsonb not null, params jsonb not null, season smallint[12] not null);
create table spots (
  id uuid primary key, names jsonb not null, geom geography(point) not null,
  governorate text, region text, kind text, seaward_bearing smallint, depth_m real,
  seabed text, best_species text[], confidence real, verification text, provenance text,
  shore_normal_deg smallint,                   -- compass direction facing the sea
  structure text,                              -- pier|breakwater|groyne|harbour_mouth|rocky_cape|beach_segment
  static_features jsonb,                       -- depth_50/100/250m, max_gradient, habitat, species_nearby
  static_score real,                           -- R-SPOT-2, recomputed weekly
  forecast_cell text,                          -- key into cell_forecast
  restricted boolean not null default false,   -- MPA / prohibited / unsafe
  published boolean not null default false
);

-- forecast cache (R-SPOT-6): filled by the server ingester, never by clients
create table cell_forecast (
  cell text not null, hour timestamptz not null,
  wind_kmh real, gust_kmh real, wind_dir smallint, pressure_hpa real, cloud_pct smallint, weather_code smallint,
  hs_m real, swell_m real, period_s real, wave_dir smallint, sst_c real,
  current_kmh real, current_dir smallint, sea_level_m real,
  source text not null, fetched_at timestamptz not null,
  primary key (cell, hour)
);
create table spot_daily_score (spot_id uuid references spots, day date, stars real, best_window tstzrange,
  reasons text[], dangerous boolean, primary key (spot_id, day));
create table spot_suggestions (id uuid primary key, user_id uuid not null, payload jsonb not null,
  status text not null default 'pending', reviewed_by uuid, created_at timestamptz default now());

create table catches (
  id uuid primary key,                         -- client-generated UUIDv7 (idempotent sync)
  user_id uuid not null references profiles on delete cascade,
  species_id text references species, weight_g int, length_mm int,
  caught_at timestamptz not null, spot_id uuid references spots,
  geom geography(point), location_label text, bait text, technique text, notes text,
  photo_path text, weather_snapshot jsonb,
  visibility text not null default 'private' check (visibility in ('private','friends','public')),
  created_at timestamptz default now(), updated_at timestamptz default now(), deleted_at timestamptz
);

create table knowledge_chunks (id bigint generated always as identity primary key,
  source text not null, lang text not null, body text not null, embedding vector(1024),
  status text not null default 'draft' check (status in ('draft','approved','archived')),
  created_by uuid, approved_by uuid);

-- social -----------------------------------------------------------------------
create table friendships (user_a uuid, user_b uuid, status text, requested_by uuid,
  created_at timestamptz default now(), primary key (user_a,user_b), check (user_a < user_b));
create table blocks (blocker uuid, blocked uuid, primary key (blocker, blocked));
create table posts (id uuid primary key, user_id uuid not null, caption text, region text,
  like_count int not null default 0, comment_count int not null default 0,
  created_at timestamptz default now(), deleted_at timestamptz);
create table post_media (post_id uuid references posts on delete cascade, idx smallint,
  path text not null, kind text check (kind in ('image','video')), width int, height int, primary key(post_id, idx));
create table post_likes (post_id uuid references posts on delete cascade, user_id uuid, primary key(post_id,user_id));
create table post_comments (id uuid primary key, post_id uuid references posts on delete cascade,
  user_id uuid not null, body text not null, created_at timestamptz default now());
create table reports (id bigint generated always as identity primary key, target_type text, target_id uuid,
  reporter uuid not null, reason text, status text default 'open', created_at timestamptz default now());

create table conversations (id uuid primary key, kind text default 'direct', created_at timestamptz default now());
create table conversation_members (conversation_id uuid references conversations, user_id uuid, last_read_at timestamptz,
  primary key (conversation_id, user_id));
create table messages (id uuid primary key, conversation_id uuid references conversations, sender_id uuid,
  body text, attachment_path text, created_at timestamptz default now());

create table calls (id uuid primary key, caller_id uuid, callee_id uuid, room text unique, video boolean,
  state text check (state in ('ringing','accepted','declined','cancelled','missed','ended')),
  created_at timestamptz default now(), ended_at timestamptz);

-- ops ---------------------------------------------------------------------------
create table app_settings (key text primary key, value jsonb not null, updated_by uuid, updated_at timestamptz);
create table audit_log (id bigint generated always as identity primary key, actor uuid, action text,
  target text, data jsonb, created_at timestamptz default now());
create table ai_usage (user_id uuid, day date, requests int, input_tokens int, output_tokens int,
  primary key (user_id, day));
```

### 2.1 RLS rules (summary; each needs pgTAP tests)

| Table | select | insert | update | delete |
|----|----|----|----|----|
| profiles | own row; others via `public_profiles` | trigger only | own (non-privileged cols) | via `/account` fn |
| devices | own | own | own | own |
| spots | `published` → everyone | admin | admin | admin |
| spot_suggestions | own + admin | authenticated, rate-limited | admin | admin |
| catches | own; friends if `visibility='friends'`; all if `public` (geom hidden via view) | own | own | own (soft) |
| knowledge_chunks | `approved` → functions only (service role) | admin | admin | admin |
| posts/post_media/comments/likes | public minus blocked-either-way | own | own | own + admin |
| messages | conversation members (not blocked) | members | — | own (soft) |
| calls | participants | function only | function only | — |
| app_settings | public keys only | admin fn | admin fn | — |
| audit_log | admin | functions | — | — |

**Storage:**

- Buckets `avatars` (public read), `catch-photos` (private, owner + visibility via signed URLs), `post-media` (private, served by signed URLs or a CDN with token), `voice-notes` (private).
- Path convention: `<user_id>/<uuid>.<ext>`. Policy: `auth.uid()::text = (storage.foldername(name))[1]` for writes.

## 3. Proposed API (Edge Functions)

All endpoints are `POST`/`GET` JSON, require `Authorization: Bearer <supabase JWT>` unless marked **public**, validate with zod, and return `{error:{code,message}}` on failure.

| Endpoint | Auth | Request | Response | Replaces |
|----|----|----|----|----|
| `GET /config` | public | — | `{min_app_version, features, fair_use_limits}` | `/api/get-prices` |
| `GET /conditions?lat&lon` | public (rate-limited) | — | see R-HOME-1 | `/api/weather`, direct Open-Meteo/OpenTopoData |
| `GET /spot-intel?lat&lon` | public (rate-limited) | — | `{score, sst, sst_gradient, chlorophyll{value,source}, eddy, solunar}` | `/api/spot-intelligence` |
| `GET /spots/nearby?lat&lon&radius_km&day` (or `?q`) | public (rate-limited) | — | `{spots:[{id, name, distance_km, stars, best_window, reasons[], dangerous}], sources[], fetched_at}` | — (new, R-SPOT-4/5) |
| `GET /forecast?spot_id or lat,lon&days=7` | public (rate-limited) | — | `{hours:[{t, wind, gust, dir, pressure, hs, swell, period, sst, current, sea_level, score, dangerous}], days:[{date, stars, best_windows[], tide_events[]}], sources[], fetched_at, stale}` | `/api/weather` (new, R-SPOT-5) |
| `GET /geo/search?q` / `GET /geo/reverse?lat&lon` | user | — | `{results[]}` | Nominatim/Overpass |
| `POST /session/register` | user | `{device_id, platform, app_version}` | `{ok, device_secret}` | `active_devices` |
| `POST /devices/token` | user | `{device_id, token}` | `{ok}` | `push_subscriptions` upsert |
| `POST /ai/chat` | free account + fair use | `{conversation_id?, message, persona, lang, location?}` | SSE stream → `{message_id, display_text, voice_text}` | `/api/ai-chat` |
| `POST /ai/tts` | free account + fair use | `{message_id}` | `audio/mpeg` (cached) | `/api/tts` |
| `POST /vision/identify-fish` | free account + fair use | `{image_path}` | `{candidates:[{species_id, confidence}]}` | `/api/identify-fish` |
| `POST /vision/analyze-scene` | free account + fair use | `{image_path, lat, lon, heading}` | `{spot, conditions, tackle, tip}` | `/api/ar-analyze` |
| `POST /calls` | user (friend, not blocked) | `{callee_id, video}` | `{call_id, room, token, url}` | `/api/livekit-token`, `/api/push-call` |
| `POST /calls/{id}/accept` | callee | — | `{token, url}` | — |
| `POST /calls/{id}/decline` / `cancel` / `end` | participant | — | `{ok}` | `webrtc_signals` |
| `DELETE /account` | user | — | `{ok}` | `/api/admin-delete-user selfDelete` |
| `GET /account/export` | user | — | zip | — |
| `/admin/*` | admin (claim + 2FA) | users (ban, sessions, delete), fair-use limits and AI budget, species/baits/sellers/shops (incl. `POST /admin/shops/parse` → draft), spots and suggestions, moderation, knowledge, broadcast, stats | — | all `/api/admin-*`, `/api/stats-login`, `/api/parse-shops`, direct admin writes |

**Push payload (calls)**, signed by the server:

``` json
{ "type": "incoming-call", "call_id": "uuid", "caller": {"id": "uuid", "name": "server-resolved"},
  "video": false, "exp": 1760000000, "sig": "base64(HMAC-SHA256(device_secret, canonical_json))" }
```

The device secret is issued at `/session/register` and stored in Android Keystore-backed EncryptedSharedPreferences.
