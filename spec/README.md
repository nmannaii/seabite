# Albahaar: reverse-engineering report and rewrite spec

> **Superseded in part (2026-12-01).** Seabite v1 has no server, no accounts, no community and no AI. Documents 05, 06, 08, 09 §4–5, 11 and 12 still describe the removed Supabase backend and those features. Where they conflict, [the v1 design](../docs/superpowers/specs/2026-12-01-seabite-v1-design.md) and [CLAUDE.md](../CLAUDE.md) win.

|  |  |
|----|----|
| Artifact | `com.albahaar.app-224-merged.apk` (14,120,127 bytes) |
| SHA-256 | `a94539c1833c90822d69b05c755d7f38bfaa3272fd6ec4287f01be821fe0f5a5` |
| Package / version | `com.albahaar.app` · versionName **2.13.0** · versionCode **224** · minSdk 24 · targetSdk 36 |
| Signature | `META-INF/BNDLTOOL.RSA` (bundletool-merged split APK), Play source stamp present, PairIP license check injected |
| Analysis date | 2026-10-13 |
| Method | REA (`decode_android_resources`, `analyze_javascript_application`), jadx CLI, apktool smali, static string and context extraction. **Nothing was executed.** |

## Documents

| ​# | File | Contents |
|----|----|----|
| 01 | [01-app-overview.md](01-app-overview.md) | What the app is, who it's for, its features and business model |
| 02 | [02-architecture-as-is.md](02-architecture-as-is.md) | How it is built today: layers, runtime, data flows |
| 03 | [03-tech-inventory.md](03-tech-inventory.md) | Open-source libraries (with versions), third-party APIs and services, backend surface |
| 04 | [04-findings.md](04-findings.md) | Ranked defects: security, bugs, policy, data, performance, UX. Each has an ID and evidence |
| 05 | [05-rewrite-spec.md](05-rewrite-spec.md) | Target architecture and per-feature requirements for the rewrite, with fixes mapped to finding IDs |
| 06 | [06-data-model-and-api.md](06-data-model-and-api.md) | Recovered DB schema and API, plus the proposed schema, RLS and API contract |
| 07 | [07-research-fishing-apis.md](07-research-fishing-apis.md) | Research: public APIs for "best fishing spots near me" and 7-day fishing conditions, licences, recommended setup |
| 08 | [08-oss-project.md](08-oss-project.md) | Open-source project: identity, clean-room rules, licences, open replacements for closed services, build flavours, self-hosting, governance |
| 09 | [09-product-spec.md](09-product-spec.md) | Screen-by-screen product spec: navigation, every screen's content, actions, states and acceptance; admin app; i18n; visual design (Material 3, Roboto, rules against the AI-generated look); permissions |
| 10 | [10-domain-logic.md](10-domain-logic.md) | Algorithms: species catalogue, hourly score and safety gate, astronomy, spot ranking and pipeline, tide extrema, offline sync, fair use, coach context |
| 11 | [11-api-contract.md](11-api-contract.md) | API contract: conventions, errors, typed endpoints, storage, schema additions, realtime channels, push payloads |
| 12 | [12-roadmap.md](12-roadmap.md) | Releases v0.1→v1.0, milestones and epics with exit criteria, v0.1 acceptance, open questions |
| 14 | [14-score-model.md](14-score-model.md) | The fishing conditions model: log-linear catch-rate model, formulas for each input (thermal envelope, sun position, harmonic tide, wind vectors, wave energy), ensemble uncertainty, run-up safety, star percentiles, validation |
| 13 | [13-score-research.md](13-score-research.md) | Evidence review for the fishing score: each factor, revised weights, safety thresholds, Tunisian minimum sizes, how to fit real weights |
| — | [evidence/](evidence/) | Raw evidence: decoded manifest, decompiled native classes, configs, endpoint and host extractions, the three detailed analysis notes, REA evidence IDs |

## Open-source direction (2026-12-01)

The rewrite becomes an independent open-source project named **Seabite**. It is built clean-room from the behavioural documents 05 and 08–12, with its own name and brand, MPL-2.0 clients, AGPL-3.0 backend, self-hostable defaults for every closed service, and an F-Droid build. The `evidence/` folder stays private. Start with [08](08-oss-project.md), then [12](12-roadmap.md) for the build order.

## Product direction (2026-10-13)

The rewrite is **entirely free**: no premium, codes, resellers or purchases, and every feature is available to everyone. Features that cost money per call (AI, TTS, vision) keep only fair-use limits. Two new core features are specified:

- a **spot finder** ("best spots near me / near a place");
- a **7-day fishing-conditions forecast**.

See R-FREE-\* and §2.12 in [05-rewrite-spec.md](05-rewrite-spec.md) and the API research in [07-research-fishing-apis.md](07-research-fishing-apis.md).

## Summary

**Albahaar** ("البحّار", *the sailor*) is a Tunisian sea-fishing assistant: surfcasting spots, marine weather, a fish-activity score, a catch log, an AI coach persona ("عم الحبيب", Ammi Habib) that speaks Tunisian Derja, a camera "AR" spot finder, an underwater/bathymetry map, a social feed with chat and voice/video calls, and a code-based premium subscription sold through resellers and WhatsApp.

Technically it is a **Capacitor WebView shell** around a **React 18 + Vite** SPA. The backend is **Supabase** (auth, Postgres, realtime, storage) plus **Vercel serverless functions** (`/api/*`, about 50 endpoints, including LLM, TTS and vision proxies). **LiveKit Cloud** handles calls and **FCM** handles call pushes.

The most important findings (details in [04](04-findings.md)):

1.  **The APK runs remote code.** `server.url = https://albahaar.vercel.app`, so the 16 MB of bundled web assets (two different builds, compiled without Supabase config) are never used. There is no offline mode, and native plugins are exposed to whatever Vercel serves. → **F-01**
2.  **Server-side authorization is missing or weak in many places:**
    - The spot DB can be written anonymously. → F-02
    - The push-call relay is open, and the client reads other users' FCM tokens. → F-03
    - LiveKit tokens are issued with no auth. → F-04
    - The LLM, TTS and vision endpoints are open, and the client controls the system prompt. → F-05
    - The admin screen is guarded by a hard-coded PIN. → F-06
    - The app recommends RLS policies that let any user wipe the AI knowledge base. → F-07
3.  **Functional bugs:**
    - A `ReferenceError` fires on resume. → F-20
    - Community likes and comment counts are never saved. → F-21
    - Camera posts store `blob:` URLs, so other users can't see the media. → F-22
    - Non-call pushes are dropped on Android. → F-24
    - Declining a call never notifies the caller. → F-25
4.  **Fake data is shown as real.** The tide curve is a synthetic sinusoid, the same for every location. "Best times" are fixed clock windows. Weather failures silently show hard-coded values. "AR LIVE" signals are static. → F-30…F-33
5.  **Policy and distribution conflicts.** The app sells premium outside Play Billing, sideloads APKs that carry the Play license check, and over-declares permissions (exact alarms, camera FGS, full-screen intents, show-when-locked on every launch). → F-40…F-45
