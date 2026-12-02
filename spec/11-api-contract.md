# 11: API contract and schema additions

Completes the proposed API and schema in [06](06-data-model-and-api.md) §2–3 with request/response types, errors, limits, realtime and push. The OpenAPI 3.1 file `packages/api-client/openapi.yaml` is generated from the zod schemas in `packages/core/schemas` and is the source of truth once code exists; this document is its seed.

## 1. Conventions

- Base URL: `https://<instance>/functions/v1` for Edge Functions; `https://<instance>/rest/v1` for direct table access (PostgREST, RLS-protected); `wss://<instance>/realtime/v1` for realtime.
- Auth: `Authorization: Bearer <access_token>` (Supabase JWT). Public endpoints accept the anon key only.
- Content: JSON UTF-8. Times ISO 8601 with offset. IDs UUID (v7 for client-generated rows).
- Versioning: the `X-Api-Version: 1` header; breaking changes create `/v2/` paths. Clients send `X-App-Version` and `X-Platform`.
- Errors: HTTP status + body `{ "error": { "code": "STRING_CODE", "message": "human text (en)", "details": {…}? } }`. Clients map codes to localised text.
- Rate limits: responses carry `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` (IETF draft headers). Over limit → 429 `RATE_LIMITED`.
- Fair use: over a daily limit → 429 `FAIR_USE_EXCEEDED` with `details.resets_at`; global AI pause → 503 `AI_PAUSED`.
- Pagination: cursor-based, `?cursor=<opaque>&limit=<1..50>`, response `{items:[…], next_cursor: string|null}`.
- Data provenance: every data response includes `sources: Source[]`, `fetched_at`, `stale`, and `model_version` where a score is involved.

``` typescript
type Source = { id: string; name: string; licence: string; url?: string; fetched_at: string };
type LatLon = { lat: number; lon: number };
type Lang = 'ar' | 'tn' | 'fr' | 'en';
```

### Error codes

| Code | HTTP | Meaning |
|----|----|----|
| `UNAUTHENTICATED` | 401 | missing/invalid token |
| `FORBIDDEN` | 403 | authenticated but not allowed (blocked, not friend, banned) |
| `EMAIL_NOT_VERIFIED` | 403 | social action before email verification |
| `NOT_FOUND` | 404 | — |
| `VALIDATION_FAILED` | 422 | `details.issues` = zod issues |
| `CONFLICT` | 409 | e.g. duplicate friend request |
| `RATE_LIMITED` | 429 | — |
| `FAIR_USE_EXCEEDED` | 429 | — |
| `DATA_UNAVAILABLE` | 503 | upstream data missing or too old |
| `AI_PAUSED` | 503 | monthly AI budget reached or admin pause |
| `UPGRADE_REQUIRED` | 426 | client below `min_app_version` |
| `INTERNAL` | 500 | with `details.request_id` |

## 2. Public endpoints (no account; per-IP limits)

### `GET /config`

``` typescript
{ min_app_version: string; latest_app_version: string;
  features: { calls: boolean; community: boolean; coach: boolean; vision: boolean };
  fair_use: Record<'coach'|'tts'|'vision'|'fish_id'|'spot_suggestion', number>;
  map: { base_style_url: string; satellite_style_url?: string; bathymetry_url: string; packs_index_url: string };
  safety: { gust_kmh: number; hs_m: number; hs_exposed_m: number };
  links: { privacy: string; terms: string; source_code: string; support?: string } }
```

### `GET /conditions?lat&lon`

``` typescript
{ place: { label: string; cell: string; cell_distance_km: number };
  now: { t: string; air_c: number|null; wind_kmh: number|null; gust_kmh: number|null; wind_dir: number|null;
         pressure_hpa: number|null; pressure_trend_3h: number|null; weather_code: number|null;
         hs_m: number|null; period_s: number|null; swell_m: number|null; wave_dir: number|null;
         sst_c: number|null; current_kmh: number|null; current_dir: number|null };
  score_now: Score | null;
  best_windows_today: Window[];
  tide: { negligible: true } | { events: { t: string; kind: 'high'|'low'; height_m: number }[]; series: { t: string; m: number }[] } | null;
  danger_next_12h: { dangerous: boolean; causes: ('gust'|'waves'|'storm'|'warning')[]; from?: string };
  sources: Source[]; fetched_at: string; stale: boolean; model_version: string }

// 14-score-model.md
type Score = { stars: number;            // 1..5 in 0.5 steps = percentile band of R (14 §6.1)
  percentile: number;                     // 0..100, median over Monte Carlo draws
  percentile_p10: number; percentile_p90: number;
  confidence: 'high'|'medium'|'low';      // from p10–p90 width (14 §6.2)
  relative_rate: number | null;           // R; null until the model passed validation (14 §8)
  p_danger: number; danger_members: { hit: number; total: number }; // natural-frequency display
  contributions: Factor[]; estimate: boolean };
type Factor = { key: 'temp'|'light'|'cloud'|'tide'|'current'|'wind_on'|'wind_off'|'waves'|'moon'|'pressure'; value: number|null; contribution: number; reason_code: string };
type Window = { start: string; end: string; score: number; stars: number; reasons: string[] };
```

Sun/moon are not returned: the client computes them (10 §4).

### `GET /forecast?spot_id` \| `?lat&lon` + `&days=1..7&species=<id>?`

``` typescript
{ place: {...}; species?: string;
  hours: { t: string; wind_kmh; gust_kmh; wind_dir; pressure_hpa; weather_code; hs_m; swell_m; period_s; wave_dir;
           sst_c; current_kmh; current_dir; sea_level_m; wave_peak_period_s; cloud_pct; score: Score|null; dangerous: boolean }[];
  days: { date: string; stars: number; best_windows: Window[]; tide_events: {...}[]; dangerous_hours: number }[];
  sources; fetched_at; stale; model_version }
```

`factors` only when `&explain=1` (to keep payloads small). Cache: `Cache-Control: public, max-age=900`.

### `GET /spots/nearby?lat&lon&radius_km=25&day=0..6|all&species?&structure?&limit=20` (or `?q=<place>`)

``` typescript
{ centre: LatLon & { label: string };
  spots: { id: string; name: string; names: Record<Lang,string>; lat: number; lon: number; distance_km: number;
           structure: string; stars: number; best_window: Window|null; reasons: string[]; dangerous: boolean;
           verification: 'verified'|'open_data'|'community' }[];
  sources; fetched_at; stale; model_version }
```

### `GET /spots/{id}`

Spot static data (06 `spots` columns minus internal ones) + `species_nearby: string[]` + `rules: {restricted: boolean; notes: Record<Lang,string>}`.

### `GET /spots/tiles/{z}/{x}/{y}.mvt`

Vector tiles of published spots with `id, name, structure, stars_today`. Cached 1 h.

### `GET /geo/search?q&lang` · `GET /geo/reverse?lat&lon&lang`

Proxy to Photon, bounded to the instance region, cached 30 days. Anonymous calls limited to 20/min/IP.

### `GET /species` · `GET /species/{id}`

Catalogue (10 §2). `ETag` support; the device caches it.

## 3. Account endpoints (JWT)

| Method & path | Request | Response | Notes |
|----|----|----|----|
| `POST /session/register` | `{device_id, platform, app_version, push: {provider:'fcm'\|'apns'\|'unifiedpush'\|'webpush', token}?}` | `{device_secret}` | once per install; `device_secret` stored in Keystore/Keychain |
| `POST /devices/token` | `{device_id, provider, token}` | `{ok}` | token rotation |
| `DELETE /devices/{id}` | — | `{ok}` | "log out other devices" revokes refresh tokens bound to it |
| `GET /me` | — | profile + prefs + counters (fair-use remaining) |  |
| `PATCH /me` | `{display_name?, avatar_path?, home_region?, bio?, locale?, prefs?}` | profile |  |
| `GET /account/export` | — | 202 `{job_id}` then a signed ZIP URL by email/notification | JSON + photos |
| `DELETE /account` | `{confirm: "DELETE"}` | `{ok}` | cascades, logged |
| `POST /ai/chat` | `{conversation_id?, message (≤ 2000), persona: 'elder'\|'expert', lang, context?: {lat?, lon?, spot_id?, species?, technique?, use_history?: boolean}}` | SSE: `event: delta {text}` … `event: done {message_id, display_text, voice_text, cited_chunk_ids}` | fair-use `coach` |
| `GET /ai/conversations` | cursor | list |  |
| `DELETE /ai/conversations/{id}` | — | `{ok}` |  |
| `POST /ai/feedback` | `{message_id, rating: 1\|-1, comment?}` | `{ok}` |  |
| `POST /ai/tts` | `{message_id, part?: 'voice_text'}` | `audio/ogg` (Opus) or `audio/mpeg` | fair-use `tts`, cached by hash |
| `POST /vision/identify-fish` | `{image_path}` (already uploaded to `tmp/`) | `{candidates:[{species_id, confidence}], note}` | fair-use `fish_id` |
| `POST /vision/analyze-scene` | `{image_path, lat, lon, heading}` | `{seabed, water, technique, baits[], safety[], text}` | fair-use `vision` |
| `POST /spot-suggestions` | `{kind:'new'\|'correction', spot_id?, lat, lon, name?, structure?, notes, species?, photo_path?}` | `{id, status}` | fair-use `spot_suggestion` |
| `POST /knowledge-submissions` | `{catch_id?, text, lang}` | `{id, status}` | moderated |
| `POST /reports` | `{target_type:'post'\|'comment'\|'user'\|'message'\|'spot', target_id, reason, note?}` | `{id}` |  |
| `POST /friends/requests` | `{user_id}` | `{status}` |  |
| `POST /friends/requests/{id}/accept\|decline` | — | `{ok}` |  |
| `DELETE /friends/{user_id}` | — | `{ok}` |  |
| `POST /blocks` · `DELETE /blocks/{user_id}` | `{user_id}` | `{ok}` | server-side, hides both ways |
| `POST /alerts` · `PATCH` · `DELETE /alerts/{id}` | alert body (§5) | alert | max 10 |
| `POST /calls` … | see 06 §3 |  | only if calls ship |

Direct PostgREST access (RLS enforced, no Edge Function needed): `catches` (own CRUD), `saved_spots` (own), `posts` / `post_media` / `post_likes` / `post_comments` (insert/delete own, select visible), `conversations` / `messages` (members), `notifications` (own), `public_profiles` (read).

Admin endpoints `/admin/*` are listed in 06 §3; each takes and returns typed bodies following the same conventions and writes `audit_log`.

## 4. Storage

| Bucket | Access | Path | Limits |
|----|----|----|----|
| `avatars` | public read, owner write | `<uid>/<uuid>.webp` | 1 MB, server resizes to 512 px |
| `catch-photos` | private; signed URLs (1 h) by owner, friends or public per catch visibility | `<uid>/<catch_id>/<n>.jpg` | 10 MB each, EXIF stripped |
| `post-media` | private; signed URLs for viewers allowed by RLS | `<uid>/<post_id>/<n>.<ext>` | 10 MB image, 100 MB video ≤ 60 s; transcoded to H.264 720p + poster |
| `voice-notes` | conversation members | `<conversation_id>/<uuid>.ogg` | 2 min |
| `tmp` | owner; deleted after 24 h | `<uid>/<uuid>.jpg` | vision inputs |
| `spot-photos` | public read, moderator write | `<spot_id>/<n>.webp` | — |

Uploads use the tus resumable protocol.

## 5. Schema additions to 06 §2

``` sql
alter table profiles add column bio text check (char_length(bio) <= 160),
  add column prefs jsonb not null default '{}',          -- units, digits, privacy toggles, notification categories
  add column charter_accepted_at timestamptz,
  add column email_verified boolean not null default false;  -- mirrored from auth by trigger

alter table catches add column photo_paths text[] not null default '{}'
  check (not exists (select 1 from unnest(photo_paths) p where p like 'blob:%' or p like 'data:%')),
  add column count smallint not null default 1, add column released boolean not null default false;
-- (replace single photo_path in 06)

alter table posts add column catch_id uuid references catches on delete set null;

create table saved_spots (user_id uuid references profiles on delete cascade, spot_id uuid references spots,
  position smallint, primary key (user_id, spot_id));

create table alerts (id uuid primary key, user_id uuid not null references profiles on delete cascade,
  spot_id uuid references spots, geom geography(point), days smallint[] , window_start time, window_end time,
  min_stars real, species_id text references species, max_wind_kmh real, max_hs_m real,
  last_fired_at timestamptz, enabled boolean not null default true, created_at timestamptz default now());

create table notifications (id uuid primary key, user_id uuid not null references profiles on delete cascade,
  kind text not null, data jsonb not null, read_at timestamptz, created_at timestamptz default now());

create table knowledge_submissions (id uuid primary key, user_id uuid not null, catch_id uuid, lang text,
  body text not null, status text not null default 'pending', reviewed_by uuid, created_at timestamptz default now());

create table baits (id text primary key, names jsonb not null, species text[], season smallint[], notes jsonb);
create table shops (id uuid primary key, name text not null, city text, governorate text, phone text,
  geom geography(point), sells text[], verified boolean default false, updated_at timestamptz default now());

create table usage_counters (user_id uuid, feature text, day date, count int not null default 0,
  tokens_in int not null default 0, tokens_out int not null default 0, cost_usd numeric(10,4) not null default 0,
  primary key (user_id, feature, day));   -- replaces ai_usage in 06

alter table species add column scientific text, add column category text, add column sst_range numrange,
  add column depth_range numrange, add column activity jsonb, add column moon_pref text,
  add column current_pref real, add column wave_pref jsonb, add column min_size_mm int, add column legal_ref text,
  add column closed_months smallint[], add column sources jsonb not null default '[]';
```

RLS for all new tables: owner-only, except `baits`/`shops` (public read, admin write) and `knowledge_submissions` (owner + admin). Each policy gets pgTAP tests (N-SEC-1).

## 6. Realtime channels

| Channel | Payload | Who may subscribe |
|----|----|----|
| `postgres_changes messages` filtered by `conversation_id` | new/updated messages | members (RLS) |
| `user:<uid>` (broadcast, private) | `{kind: 'friend_request'\|'notification'\|'call', …}` | that user only (realtime authorization policy) |
| `presence:friends:<uid>` | online / in_call | the user's accepted friends only |
| `feed:new` (broadcast) | `{count}` hint, no content | any authenticated user |

Was: per-user channels and presence `mk-online-v1` open to everyone.

## 7. Push payloads

All pushes are data messages; the server signs them (06 §3 HMAC scheme) and the app renders them locally.

``` json
{ "type": "alert", "alert_id": "uuid", "spot_id": "uuid", "window": {"start": "…", "end": "…"}, "stars": 4, "exp": 0, "sig": "…" }
{ "type": "message", "conversation_id": "uuid", "sender": {"id": "uuid", "name": "server-resolved"}, "preview": "≤ 80 chars or empty if user disabled previews", "exp": 0, "sig": "…" }
{ "type": "friend_request", "from": {"id": "uuid", "name": "…"}, "exp": 0, "sig": "…" }
{ "type": "social", "kind": "comment|like", "post_id": "uuid", "count": 3, "exp": 0, "sig": "…" }
{ "type": "broadcast", "id": "uuid", "title": {"ar": "…"}, "body": {"ar": "…"}, "exp": 0, "sig": "…" }
```

Android: one `FirebaseMessagingService` (play) / UnifiedPush receiver (foss) routes by `type`; non-call types go to the notification channel for that category (fixes F-24).
