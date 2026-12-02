# Seabite — project rules

Seabite is a free, open-source fishing-conditions app for **Tunisia**. The spec is in `spec/` (start with `spec/README.md`).

## Hard requirements

1. **Simple, readable code.** A human must be able to read and understand every file.
   - Plain functions and components. Few layers. No abstraction "for later": no adapter/provider/factory layers, no deep generic types, no clever meta-programming.
   - Prefer a little duplication over a premature shared abstraction.
   - One obvious place per feature (a folder per screen).
   - Clear, explicit names. Comment the *why*, and for every formula cite the spec section it implements (e.g. `// 14 §2.5 wind components`).
   - Build features with the `caveman:lean-build` skill and run `/simplify` on every change before review.
2. **Docs in Markdown** (`.md`), never Org-mode.

## Product decisions (2026-12-01)

| Topic | Decision |
|----|----|
| Region | Tunisia only |
| Platforms | Android (Play Store; F-Droid after launch) and a PWA. No iPhone app for now |
| Server | **None.** No backend, no accounts |
| Static data | Spots, species, map tiles and star percentiles are built by GitHub Actions and published on GitHub Pages / GitHub Releases. The app downloads them and keeps them offline |
| Live data | Forecasts and ensembles fetched by the phone directly from Open-Meteo (free non-commercial tier, CC BY 4.0 attribution) |
| Score | Computed on the device, model in `spec/14-score-model.md` |
| Learning | Phase A at launch: each phone learns only from its owner's sessions. Phase B later: opt-in anonymous session sharing through a Google Form, refit weekly by GitHub Actions |
| Backup | User's own Google Drive hidden app folder (`drive.appdata`, like WhatsApp) + Android Auto Backup for settings. F-Droid and PWA: backup file export/import |
| Alerts | On-device background checks with local notifications (Android). PWA: no reliable background alerts |
| Removed | Accounts, community, chat, calls, AI coach, fish ID, photo analysis, admin app |
| User corrections | "Suggest a correction" opens a pre-filled GitHub issue; changes land by pull request |
| Stack | **Angular + Capacitor** (one codebase for the Android app and the PWA), Angular Material (M3), MapLibre GL JS + PMTiles. Chosen over React Native because maps, offline tiles and backup would need separate web implementations there |
| Design system | **`design/` is the UI/UX reference**: `design/tokens.json` + `design/theme.css` (generated M3 roles, type, shape, spacing, motion) and the reference images `design/01…07-*.png`. Use roles, never raw hex |
| UI | Material Design 3, Roboto + Noto Sans Arabic, Material Symbols, no emoji, no "AI look" (`spec/09-product-spec.md` §7) |
| Name | Seabite (trademark check pending) |
| Languages | English, French, Arabic (RTL). **No Tunisian Derja** |
| Team | Solo developer. No field reviewers |
| Spots | Open data only (OSM + bathymetry), labelled "From open data — not checked on site"; protected areas always excluded |
| Safety | Fixed limits at launch: gusts > 45 km/h; waves > 1.8 m on rocks/jetties or > 1.0 m with period ≥ 10 s; > 2.5 m anywhere; thunderstorm. Run-up physics (14 §5.1) later |
| v1 scope | Android (Play Store) + PWA. F-Droid build after launch |

Specs written before 2026-12-01 still describe a Supabase backend, accounts, community and AI. Where they conflict, **this file wins** until the spec is updated.
