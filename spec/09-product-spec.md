# 09: Product specification (screens, flows, states)

Implementation-level description of every screen of the open-source app. Requirement IDs (`R-*`, `N-*`) come from [05](05-rewrite-spec.md); algorithms are in [10](10-domain-logic.md); endpoints in [11](11-api-contract.md). "Was:" lines say what the original app did, so reviewers can see the change; they are not instructions to copy.

## 1. Principles for every screen

1.  **Free.** No lock icons, upsells or "premium" wording anywhere.
2.  **Honest data.** Each data card shows its source and age ("Open-Meteo · 2 h ago"). If data is missing, the card says so and offers a retry. Never show a default number. (05 principle 3)
3.  **Offline at the shore.** Every screen that reads data has an offline state that uses the last cached copy, labelled with its age.
4.  **Safety first.** A "dangerous conditions" banner overrides any score or praise (10 §3.4).
5.  **Four languages, RTL first.** `ar` and `tn` are RTL; `fr` and `en` LTR. Layout uses logical properties only. Numbers use Western digits in all languages by default (setting: Eastern Arabic digits).
6.  **Account only when needed.** Guests can use Today, Forecast, Spots, Camera assistant (compass part) and a local catch log. Writing shared data or calling paid services (AI, TTS, vision) needs a free account (05 D-5).
7.  **Every action reachable with one hand** on a 360×740 dp screen; touch targets ≥ 48 dp.

## 2. Information architecture

    Boot ─► Onboarding (first run) ─► Main
    Main (bottom navigation, 5 tabs; order is mirrored in RTL)
     ├─ Today        S-10  ─► Forecast 7 days S-11 ─► Hour detail S-12
     ├─ Spots        S-20 map ⇄ S-21 list ─► Spot detail S-22 ─► Suggest/correct S-23
     │                └─ FAB "Point & find" S-25 (camera assistant)
     ├─ Log          S-30 list ─► Catch editor S-31 ─► Catch detail S-32 ; Stats S-33
     ├─ Coach        S-40 chat ─► Conversations S-41
     └─ Community    S-50 feed ─► Post S-52 ; Composer S-51 ; Profile S-53
                      └─ header: Inbox S-60 ─► Thread S-61 ; Friends S-62
    Header (all tabs): avatar → Me/Settings S-70 ; bell → Notifications S-72
    Global overlays: Auth sheet S-03, Offline banner, Danger banner, Toasts

Was: 7 tabs (home, map, 3d, ar, hout, community, coach) with three premium-locked, all mounted at once. The "3D/underwater" tab becomes map layers in Spots; "AR" becomes the camera assistant opened from Spots.

Deep links (all must work, unlike the original's unhandled `?tab=` shortcuts):

| URL / intent                       | Opens                               |
|------------------------------------|-------------------------------------|
| `/today`, `/` (default) | S-10                                |
| `/forecast?spot=<id>`                        | S-11 for that spot                  |
| `/spots?lat&lon&z`                       | S-20 centred                        |
| `/spots/<id>`                       | S-22                                |
| `/log/new`                       | S-31 (app shortcut "Log a catch")   |
| `/coach`                       | S-40 (app shortcut "Ask the coach") |
| `/post/<id>`, `/u/<id>`         | S-52, S-53                          |
| `/chat/<conversation_id>`                       | S-61                                |

Android back: closes the top sheet/dialog → pops the tab's stack → goes to Today → second press within 2 s exits. Each tab keeps its own navigation stack. Inactive tabs are unmounted except for their query cache (N-PERF-3).

## 3. Global components

| Component | Behaviour |
|----|----|
| `LocationPicker` | Current GPS, a saved spot, or a searched place (`/geo/search`). Shows the chosen label everywhere ("Near Kélibia"). Remembers the last choice |
| `SourceBadge` | "Source · age". Tap shows sources and licences. Turns amber when `stale`, red when older than 24 h |
| `DangerBanner` | Red, pinned to top of Today/Forecast/Spot detail when any hour in the next 12 h at the chosen place has `dangerous=true`. Text names the cause (gusts, waves, storm) and links to official warnings (INM) |
| `OfflineBanner` | Grey strip "Offline · showing data from 14:20". Disappears when back online and data refreshed |
| `ScoreBadge` | 1–5 stars (half stars allowed) with a fixed meaning: percentile of the expected catch rate against all hours at that spot in that month (14 §6.1). Label: Poor / Below usual / Normal / Better than usual / One of the best times. Confidence High/Medium/Low (14 §6.2). Colour scale accessible to colour-blind users. Tap opens "Why?" sheet. No 0–100 number is shown |
| `WhySheet` | Top 3 helping factors and the main hindering factor as plain sentences, from the exact log-scale contributions (14 §6.3); "Details" expands to every factor with its value and share. "Estimate" label until the model passes validation (14 §8). Danger shown as natural frequencies ("7 of 10 forecasts") |
| `EmptyState` | Illustration + one sentence + one primary action |
| `ErrorState` | Plain-language message, error code for support, "Try again" button. Errors are also reported (opt-in) to crash reporting |
| `AuthGate` | When a guest triggers an account-only action: bottom sheet "Create a free account to …" with sign-in options and "Not now" |
| `FairUseNotice` | When a daily AI/vision limit is reached: "You've used today's 30 coach messages. They reset at midnight (Tunis time)." No upsell |

## 4. Screens

Each screen: purpose · entry · content · actions · data · states · rules · acceptance.

### S-01 Boot

- Shows the logo for at most 1 s while restoring session and cached data. No reload loops (Was: 4 s "no React → reload" safety net).
- Calls `GET /config` in the background; if `min_app_version` \> current, shows a blocking "Update required" screen with store link (`play`/`ios`) or download link (`foss`).
- **Acceptance:** cold start to interactive Today \< 2.5 s on a mid-range device with cache (N-PERF-1).

### S-02 Onboarding (first run only; 4 steps, skippable after step 1)

1.  **Language**: ar, tn (تونسي), fr, en. Preselected from device locale.
2.  **Safety & charter**: 5 short rules (check official warnings, never fish alone on rocks in swell, respect protected areas and size limits, take your litter, be kind in the community). Button "I understand". Stored as `charter_accepted_at` locally and, after sign-in, on the profile.
3.  **Location**: explains why ("conditions where you fish"), then asks permission. If denied: pick a region/city from a list of coastal governorates; app works fully.
4.  **Account (optional)**: "Continue without account" (primary on this step is neutral) or sign in/up (S-03).

### S-03 Auth (sheet or full screen)

- Tabs: Sign in / Create account. Methods: email + password, email magic link, Google (`play`), Apple (`ios`), optional phone OTP (D in 05 R-AUTH-1).
- Sign-up fields: display name (2–40 chars), email, password (≥ 10 chars, strength meter), accept privacy policy (link). Email verification required before social features; the app shows a "Verify your email" banner with "Resend" (max 1/min).
- Forgot password → email reset link → in-app reset screen via deep link.
- On first sign-in with a local catch log: dialog "Upload your 12 local catches to your account?" (Yes / Keep on this phone only).
- Errors in the user's language (Was: German "E-Mail nicht bestätigt").
- Banned accounts: sign-in fails with "This account is suspended" and a link to the appeal email.

### S-10 Today (tab 1)

**Purpose:** "Should I go fishing now/today, where and for what?"

Layout (top → bottom):

1.  Header: `LocationPicker`, refresh, bell, avatar.
2.  `DangerBanner` if applicable.
3.  **Now card**: air temp, wind speed + direction arrow + gusts (km/h), waves Hs + period (m, s), SST (°C), current (km/h, direction), pressure + 3 h trend arrow, weather icon. `SourceBadge`.
4.  **Fishing now**: big `ScoreBadge` (stars + label + confidence) for the location, one-line summary generated from templates (10 §7), "Why?".
5.  **Best windows today**: up to 3 time ranges with stars, from the hourly score (10 §3.5), each with icons for the main reasons (solunar, dawn, rising tide…).
6.  **Tide card**: next high/low with times and heights, and a 24 h curve. If no real tide data or negligible tide: card says "Tide is very small here (\< 10 cm)" or "Tide data not available" (R-HOME-2). Was: one synthetic curve for all of Tunisia.
7.  **Sun & moon**: sunrise, sunset, moon phase name + illumination %, solunar major/minor periods.
8.  **In season now**: horizontal list of species with high seasonality this month at this place, each with a mini score for now (10 §3.6). Tap → species sheet (names in 4 languages, photo/illustration, legal minimum size if known, typical baits and techniques).
9.  **Best spots near you**: top 3 from `/spots/nearby` for today → S-22. "See all" → S-21.
10. Link "7-day forecast" → S-11.

Data: one call `GET /conditions` + one `GET /spots/nearby`; solunar computed on device. Auto refresh when the screen gains focus and data is older than 30 min; otherwise manual pull-to-refresh.

States: loading skeletons; offline (cached + banner); no location (prompt to choose a region); partial (e.g. marine missing → that card shows "unavailable", rest renders).

Acceptance: ≤ 5 network requests to render after a location change (N-PERF-4); turning off network shows cached values with age, never defaults.

### S-11 Forecast, 7 days

- Selector at top: place (`LocationPicker` or a saved spot) and optional **target species** (any / one species).
- **Day strip**: 7 cards (today + 6). Each: weekday, stars (0–5), best window, wind/wave icons, danger icon if any dangerous hour.
- **Hourly chart** for the selected day: score line (0–100) with shaded danger hours; toggles to overlay wind, gusts, Hs, sea level/tide, pressure. Scrubbing shows a tooltip; tapping opens S-12.
- **Table view** toggle (accessibility): one row per hour.
- Footer: sources, model run time, "Estimate, not for navigation".
- Data: `GET /forecast?spot_id|lat,lon&days=7[&species`\]=. Cached per place for offline (R-SPOT-7).

### S-12 Hour detail (sheet)

All raw values for the hour + `WhySheet` content + "Set an alert for similar conditions" (→ S-71).

### S-20 Spots: map (tab 2)

- Full-screen MapLibre map (no iframe). Controls: search (places and spots), locate me, layers button, list toggle (→ S-21), FAB "Point & find" (→ S-25).
- **Layers** (sheet, multi-select): base (vector), satellite, depth shading + contours (EMODnet/GEBCO), sea marks (OpenSeaMap), protected areas, spots (default on), my catches (private, only when signed in, default off), friends' public catches (off).
- **Spot markers** coloured by today's stars; clustered at low zoom. Restricted spots (MPA, prohibited) are shown greyed with a no-fishing icon and never ranked.
- Tap marker → peek card (name, stars today, distance, structure type) → tap → S-22.
- Long-press on the map → "Conditions here" (opens S-11 for that point) or "Suggest a spot here" (S-23, account).
- Offline: map tiles from downloaded region packs (S-24); otherwise last viewed tiles from cache.
- Attribution control always visible (R-SPOT-8).

### S-21 Spot finder: list

- Inputs: centre (GPS / place search), radius (5, 10, 25, 50 km; default 25), day (today … +6), target species (optional), structure filter (beach, rocks, pier/breakwater, harbour mouth), "accessible by car" filter (if data exists).
- Result rows: rank, name, distance, stars for the chosen day, best window, 2–3 reason chips ("rocky drop-off", "offshore NW wind", "rising tide 06–09"), danger icon.
- Sort: score (default), distance.
- Data: `GET /spots/nearby` (10 §5 ranking).
- Empty: "No published spots within 25 km. Increase the radius or suggest a spot."

### S-22 Spot detail

- Header: photo (if any, moderated), names (ar/fr), structure type, governorate, verification badge (verified by moderators / from open data / community suggested).
- Today stars + 7-day strip (as S-11, compact) + "Open full forecast".
- Static info: depth near shore (from bathymetry), seabed/habitat if known, shore orientation (compass graphic showing the sea-facing direction), species recorded nearby (OBIS/GBIF + app catch counts, anonymised, only species not exact numbers), access notes, rules (protected area, seasonal bans).
- Actions: Navigate (opens the system maps app with a geo: URI; no Google-only links), Save spot (local for guests, synced for accounts), Share, Log a catch here (S-31 prefilled), Suggest a correction (S-23), Set alert (S-71).
- **Privacy:** no exact positions of other users' catches are ever shown.

### S-23 Suggest a spot / correction (account)

- Fields: position (map pin), name, structure type, access notes, safety notes, species seen (multi-select), optional photo, free text.
- Submits `spot_suggestions` (pending). User sees status in Me → My contributions. Max 5 pending suggestions per user.

### S-24 Offline region packs (from Spots layer sheet and Settings)

- List of regions (e.g. North coast, Cap Bon, Sahel, Sfax & Kerkennah, Gabès & Djerba). Each: size, last update, Download / Update / Delete.
- A pack contains base tiles, depth tiles, spots and their static data; the forecast for saved spots is refreshed separately whenever online.
- Download only on Wi-Fi by default (setting).

### S-25 Point & find (camera assistant)

Was: "AR LIVE" with static fake signals. Now an honest compass tool.

- Requests camera permission only here. If refused, works as a compass-only screen.
- Live camera preview with an overlay: compass heading, the sea-facing direction at the user's position, and arrows to the 3 nearest published spots with distance and stars.
- Calibration hint when compass accuracy is low.
- Button "Analyse this view" (account, fair-use): captures one frame, downsizes to ≤ 1024 px JPEG, uploads, calls `/vision/analyze-scene`. Result card: what it sees (rocks, sand, Posidonia, water colour), suggested technique/bait, safety remarks, with "AI estimate" label. The photo is deleted from storage after 24 h.
- No "LIVE" claims, no crowd or bait-availability signals.

### S-30 Log: catch list (tab 3)

- Works for guests (local only) and accounts (synced).
- Header: search, filter (species, spot, date range, technique), view toggle list/calendar, Stats button (→ S-33).
- Rows: photo thumb, species, weight/length, place label, date/time, small weather icons, sync status icon (synced / waiting / failed with retry).
- FAB "Log a catch" → S-31.
- Empty: "No catches yet. Log your first one — it stays private unless you share it."

### S-31 Catch editor (create/edit)

| Field | Type / unit | Rules |
|----|----|----|
| Photo(s) | up to 4 images | Camera or gallery; EXIF location stripped before upload; optional "Identify species" (account, fair-use) fills species candidates |
| Species | from catalogue, or "Other" + text | Searchable in 4 languages and by local synonyms |
| Weight | kg with 0.01 step (stored grams) | 0.01–300 |
| Length | cm with 0.5 step (stored mm) | 1–400. Warning if below legal minimum size (if known) with a link to the rule |
| Count | integer | default 1 |
| Released | yes/no | — |
| Date & time | default now | not in the future |
| Place | GPS / saved spot / map pin / text | Position stored privately; label shown |
| Bait | catalogue + free text | — |
| Technique | surfcasting, bottom, float, spinning, jigging, spearfishing, other | — |
| Notes | text ≤ 2000 | — |
| Visibility | private (default), friends, public | Public shows species, size, photo, region name only, never the exact position |
| Share insight | checkbox, default off | Creates a moderated anonymised knowledge submission (R-CATCH-4) |

- Weather snapshot is attached automatically: if the time is within the cached forecast window, from `cell_forecast`; else from the archive (server, R-CATCH-1). Shown read-only.
- Save writes to the local outbox first, then syncs (10 §8). Photos never stored as `blob:` URLs (R-CATCH-3).

### S-32 Catch detail

All fields, photo gallery, weather snapshot, mini-map (private), actions: Edit, Delete (soft, confirm), Share as post (prefills S-51 without exact location).

### S-33 Stats

- Totals (catches, species, kg), personal bests per species, catches per month chart, per species, per spot (top 5), per technique.
- "Your best conditions": distribution of wind, waves, moon phase, hour across your catches compared with your fishing time (needs ≥ 10 catches; otherwise explains why it's empty).
- Export CSV/GeoJSON of own catches.

### S-40 Coach chat (tab 4; account required to send)

- Guests see the coach intro and 3 sample answers, then `AuthGate` on send.
- Header: persona switch — **the old fisherman** (warm, humorous, speaks Derja by default, name to be invented, not "Ammi Habib") and **the expert** (precise, scientific, any language). Language follows the app language; tn selects Derja.
- Context chip row (editable): place, target species, technique, "use my catch history" toggle (off by default).
- Messages stream in. Each assistant message has: speaker button (TTS), copy, thumbs up/down, "sources" (which knowledge chunks or data were used).
- Input: text, microphone (on-device speech recognition; language mapping ar→ar-TN, tn→ar-TN, fr→fr-FR, en→en-GB), suggested prompts ("What should I fish tonight?", "Best bait for sea bass in winter?").
- Fair-use counter shown discretely ("12 of 30 today").
- Server builds all context and prompts (R-AI-1/2). The client sends only the message, persona, language and the chip values.
- Safety: the coach refuses to encourage fishing in dangerous conditions, in protected areas, or of undersized/banned species, and says so kindly.

### S-41 Conversations

List of past conversations with title (first question), date; delete one, delete all. Retention per privacy policy (R-AI-5).

### S-50 Community feed (tab 5)

- Account required to post, comment, like or message; guests can read public posts.
- Top: stories ring (friends and followed users only, R-COM-6), region filter (All Tunisia / North / Cap Bon / Sahel / South / Islands), tabs "For you" (chronological public + friends) / "Friends".
- Post card: author (from `public_profiles`), time, region, media carousel (images/videos), caption, linked catch summary (species, size), like count + button, comment count, share, menu (report, block author, delete if own).
- New posts arrive as a "3 new posts" pill (R-COM-5); cursor pagination (20 per page).
- Moderation: reported posts are hidden for the reporter immediately.

### S-51 Post composer

- Media: camera (photo, video ≤ 60 s) or gallery, up to 10 items. Uploads start immediately with progress; Publish is enabled when all uploads finish (R-COM-3).
- Caption ≤ 2200 chars, region (auto from position, editable), optional link to one of the user's catches.
- No exact location field.

### S-52 Post detail

Post + comments (paginated, newest last), comment box, like, report. Author can delete; comments can be deleted by the comment author or post author.

### S-53 Public profile

Avatar, display name, region, member since, public catches count, posts grid. Actions: Add friend / Cancel request / Unfriend, Message (friends only), Block, Report.

### S-60 Inbox (from Community header)

Conversations list with last message, time, unread badge. Friend requests section at top (accept/decline).

### S-61 Thread

Messages (text, photo, voice note ≤ 2 min), read receipts, typing indicator (optional), long-press: copy, delete for me, report. Only friends who have not blocked each other can message (R-MSG-1). Calls buttons appear only if calls ship (D-OSS-6).

### S-62 Friends

Search users by display name (min 3 chars, rate-limited, results exclude blocked), friends list, requests sent/received, blocked users (unblock).

### S-63 Calls (only if D-OSS-6 = keep)

Outgoing, incoming full-screen (native `IncomingCallActivity`), in-call (mute, speaker, camera toggle, flip, end). Behaviour per R-CALL-1…6.

### S-70 Me / Settings (from avatar)

| Section | Items |
|----|----|
| Profile | Avatar, display name, home region, bio (≤ 160) |
| Saved spots | List, reorder, remove, alert toggle |
| My contributions | Spot suggestions and knowledge submissions with status |
| Language & units | ar / tn / fr / en; digits Western/Eastern; wind km/h / knots / Beaufort; length cm/in; weight kg/lb; temperature °C/°F |
| Appearance | System / light / dark (real themes, not a brightness filter); text size follows system |
| Notifications | Categories: condition alerts, messages, friend requests, comments/likes, project news. Quiet hours |
| Offline | Region packs (S-24), download over Wi-Fi only, clear cache |
| Privacy | Default catch visibility, who can message me (friends / nobody), show online status to friends (on/off), crash reports opt-in |
| Account | Email, password, sign-in methods, sessions/devices (log out others), export my data (`GET /account/export`), delete account (`DELETE /account`, typed confirmation) |
| About | Version, open-source licences, data attributions (R-SPOT-8), source code link, privacy policy, terms, support/donate link (website only on store builds), server URL (foss, hidden) |

### S-71 Condition alerts

Create an alert for a saved spot or place: day(s) of week or "any day", time window, minimum stars or score, optional species, max wind, max waves. Delivered by push the evening before and/or 2 h before the window (R-NOT-2). Max 10 alerts per user.

### S-72 Notifications centre

List of in-app notifications (alerts fired, friend requests, comments, moderation results), mark all read.

## 5. Admin app (separate origin, 05 §2.10)

| Screen | Functions |
|----|----|
| A-01 Sign-in | SSO/OIDC or email + mandatory TOTP; admin role from JWT claim |
| A-02 Dashboard | Users (DAU/WAU/MAU), catches/day, posts/day, AI cost today/month vs cap, ingestion freshness per source, error rates |
| A-03 Users | Search, view profile, ban/unban with reason, revoke sessions, delete, view audit trail |
| A-04 Moderation | Queue of reports (posts, comments, users, messages on report only), actions: dismiss, hide, delete, warn, ban |
| A-05 Spots | Map editor: create/edit/publish/unpublish spots, restricted flag, merge duplicates; suggestions queue with diff view |
| A-06 Species | Catalogue editor (names, parameters with source citations, seasonality, legal size, images with licence) |
| A-07 Knowledge | Chunks: create/edit/approve/archive, submissions queue, re-embed |
| A-08 Baits & shops | Bait catalogue; tackle shops directory (import from PDF/text → AI parse → review table → save) |
| A-09 Fair use | Per-feature daily limits, global monthly AI budget, current spend, emergency "pause AI" switch |
| A-10 Broadcast | Segmented push (region, language, active in last N days), preview, rate-limited, logged |
| A-11 Settings | `app_settings` keys with validation (min app version, feature flags) |
| A-12 Audit log | Filterable list of every admin action |

## 6. Copy and i18n rules

- All strings live in `packages/i18n` as ICU messages, keys in English dot notation (`today.score.label`). CI fails on missing keys in any of the 4 catalogs (N-I18N-1).
- Derja (`tn`) is written in Arabic script; a Latin "Arabizi" variant is out of scope for v1.
- Fish names: always show the user's language name, with the other names in the species sheet.
- Date/time: Africa/Tunis display by default; ISO strings with offset on the wire.
- Tone: friendly and short; never alarmist except in safety messages, which are explicit.

## 7. Visual design: Material Design 3 + Roboto

The app follows **Material Design 3** (M3) closely, so it looks and behaves like a well-made Android app rather than a custom "landing page" UI. The original app's look (dark navy `#08111F` with neon teal `#00C8A0`, emoji everywhere, glowing "LIVE" badges) is not reused.

### 7.1 Typography

| Role | Font | Licence | Notes |
|----|----|----|----|
| Latin (fr, en) | **Roboto Flex** (variable), fallback **Roboto** | SIL OFL 1.1 (verify the current licence file when vendoring) | M3's default typeface |
| Arabic (ar, tn) | **Noto Sans Arabic** (variable) | SIL OFL 1.1 | Designed to sit with Roboto; it is the Arabic font Android itself pairs with Roboto |
| Numbers in data (wind, waves, times, weights) | Roboto Flex with `font-variant-numeric: tabular-nums` | — | Columns of numbers line up; applies in Arabic text too |

- Use the **M3 type scale** unchanged (Display, Headline, Title, Body, Label; each L/M/S). Arabic styles use the same sizes with line-height +10 % for diacritics.
- Fonts are **self-hosted** from the app bundle (`@fontsource-variable/roboto-flex`, `@fontsource-variable/noto-sans-arabic`), subset to Latin, Latin-Ext and Arabic. No Google Fonts CDN: it would break offline use, the F-Droid build and privacy.
- On Android, respect the system font scale (up to 200 %) without clipping (N-A11Y-1).

### 7.2 Colour

- Colour roles come from **M3 tonal palettes** generated from one seed with `@material/material-color-utilities` (Apache-2.0) at build time: `primary`, `on-primary`, `primary-container`, `secondary`, `tertiary`, `surface`, `surface-container-lowest…highest`, `outline`, `error`, and so on. No hand-picked hex values in components; components only use role tokens.
- **Seed (placeholder until branding):** a deep Mediterranean blue `#1F5FA8`, with a sand tertiary `#C8A165`. Both come from the real coast (Sidi Bou Said blue, beach sand), not from a "tech" palette.
- **Light theme is the default**, because the app is used in bright sunlight at the shore. Dark theme follows the system setting or the user's choice.
- **Dynamic colour** (Android 12+ wallpaper colours) is an opt-in setting, off by default so screenshots and support stay consistent.
- Score scale (`score.0..4`): 5 steps from the tonal palettes (outline grey → secondary → primary → tertiary), checked for deuteranopia and protanopia. Danger uses the M3 `error` role only.

### 7.3 Components, shape, motion, icons

- **Component library:** MUI (MIT) as the base, themed entirely from the M3 tokens. MUI's official docs still describe it as Material Design 2 with M3 not fully adopted, so `packages/ui` wraps the M3 components whose shape differs from MD2: navigation bar (80 dp, active indicator pill), FAB (16 dp corner radius), filled, tonal, outlined and text buttons (40 dp pill), filter/assist chips, top app bar (small/medium), bottom sheets, segmented buttons, search bar. Each wrapper is checked against the M3 component specs in Storybook. Re-evaluate when MUI ships full M3 support.
- **Shape:** M3 shape scale (extra-small 4, small 8, medium 12, large 16, extra-large 28 dp). Cards use medium (12 dp), sheets extra-large on the top corners.
- **Elevation:** M3 tonal surfaces (`surface-container-*`), not drop shadows, glows or blur.
- **Motion:** M3 easing and durations (standard 300 ms, emphasized 500 ms, exits shorter). Respect "reduce motion". No bounce, confetti or shimmer except loading skeletons.
- **Icons:** **Material Symbols** (Apache-2.0), one style for the whole app (Rounded, weight 400, fill on the active state only), self-hosted as a subset. Fish and gear are custom illustrations (CC BY-SA), drawn from real Tunisian species.
- **Layout:** 4 dp grid; M3 window size classes (compact < 600 dp, medium < 840, expanded ≥ 840). On medium/expanded, the navigation bar becomes a navigation rail.

### 7.4 Avoiding the "AI-generated app" look

These are the tells that made the original look machine-made, and the rule for each. They are part of design review, and the ones that can be checked automatically are enforced in CI.

| Tell | Rule | Check |
|----|----|----|
| Emoji as icons and in UI copy (🐟 🚨 ⏳ 👑 💳 in buttons, labels, forecast text) | No emoji in UI strings or as icons. Use Material Symbols or illustrations. Users may type emoji in their own posts | CI: fail if an i18n catalog value matches `\p{Extended_Pictographic}` |
| Dark navy background + neon teal/cyan accent, glowing borders, gradient text | M3 tonal palette from the coast seed, light default, no glow, no gradient text | Lint: no `text-shadow`, `box-shadow` with colour, or `background-clip: text` outside `packages/ui` |
| Glassmorphism (blurred translucent cards) | Opaque M3 surfaces | Lint: no `backdrop-filter` |
| Every block is a rounded card with an icon in a circle, a bold title and a grey subtitle | Use the right M3 pattern for the content: lists for lists, tables for hourly data, a chart for the tide, plain text for explanations | Design review |
| Hype words: "AI-powered", "smart", "LIVE", "satellite analysis…", "unlock", sparkle ✨ icons | Say what the feature does, in plain words ("Ask the coach", "Hourly forecast"). The word "AI" appears only where the user must know an answer is generated (coach replies, photo analysis), as a small label | Copy review; CI word list for `ai`, `smart`, `live`, `powered` in catalog keys marked UI |
| Fake precision and theatre (scores like 87 with no source, "analysing satellites" spinners, static "LIVE" signals) | Real data with source and age, or "unavailable" (09 §1) | Acceptance tests in 12 |
| Stock or AI-generated images of fish and seascapes | Real photos (contributed, licensed, credited) or commissioned illustrations | Asset licence list in `LICENSES/` |
| Generic copy translated word-for-word into Arabic | Strings written by native speakers per language; Derja written by Tunisian anglers | Weblate review step |
| Inconsistent mixed styles (inline styles, several icon sets, random radii) | Components only from `packages/ui`; tokens only | Lint: no inline `style` with colour/size literals in `apps/*` |

Mockups of six screens in this style: [mockups/](mockups/README.md).

The goal: it should feel like a reliable **tool** (a tide table, a nautical almanac, a good weather app), dense with useful numbers and quiet in decoration.

## 8. Permissions requested, and when

| Permission | Asked when | If refused |
|----|----|----|
| Location (while in use) | Onboarding step 3, or first "locate me" | Manual region/place choice |
| Notifications | First time the user creates an alert, accepts a friend, or sends a message | No pushes; in-app centre still works |
| Camera | First use of S-25, S-31 camera, S-51 camera | Gallery only / compass only |
| Microphone | First voice input or voice note | Text only |
| Photos (Android 13+ picker) | Uses the system photo picker, no permission | — |

No background location, no exact alarms, no camera foreground service (N-POL-1).
