# Stage 6: Comprehension Test — docs/superpowers/specs/2026-12-01-seabite-v1-design.md

Reviewer: egm-comprehension (no context files, no document standard). FeatureRange 1..173, DetailedRange N/A.

## What this proposes

Seabite v1: a free, open-source fishing-conditions app for Tunisian shore anglers, one Angular + Capacitor codebase built as an Android app and a PWA, with no server. Static data (spots, species, percentile tables, map tiles) is built by GitHub Actions and hosted on GitHub Pages/Releases; each phone calls Open-Meteo directly. On the device the app computes a fishing score from fixed priors (spec 14), shows it as 1–5 stars against downloaded per-cell deciles, with ECMWF-ensemble confidence, "why" sentences and a fixed-limit safety warning. Catches and sessions stay on the device (IndexedDB); backup to Google Drive appdata (Android) or a file (PWA). Android posts best-effort local alerts 3×/day. After 10 sessions a personal on-device MAP model changes ranking and "why", never the stars.

## How the existing system works, per this document

The baseline is the `spec/` set (01–14); specs 05, 06, 08, 09, 11, 12 still describe Supabase, accounts, community and AI, and this design supersedes them. The original "Albahaar" app showed fake data as real, looked AI-generated, had security holes and a paywall. The document describes no existing Seabite code; the commit history suggests a map and data pipeline exist, but no current state is given.

## DetailedRange paraphrase

N/A: no implementation-plan section.

## Findings

1. **Major — "owner"** (l.18, 104, 117, 149, 153, 165). "Owner" means the developer in "owner's decision" and "written by the owner", but also the app user in "the owner's own sessions" (l.18, 117). A reader cannot tell whether learning runs for every user or only the developer. Use "the user" for app users.
2. **Major — score model by reference only** (l.106, 110-117). "Exactly as spec 14 §1–2" and "spec 14 §6"; `R(t)` undefined; "a rate and its deciles" hints at a catch rate. No summary, no link to spec 14. Add 2–3 sentences on the model and `R(t)`.
3. **Major — call budget** (l.40, 148). "≤ 8 calls per place refresh" vs one multi-location request of 10–20 cells where "each location counts toward the 10,000/day limit". The unit ("call" = HTTP request or location) and the per-refresh count for spot ranking are unclear.
4. **Major — alert rule** (l.132, 143). "If the user's rule matches": what a rule is (star threshold, safety state, time window) and how it is set are never defined.
5. **Major — static score and ranking** (l.148). "Static score" (structure + drop-off + species richness) is undefined, weights missing, combination with the dynamic score unstated; dropped "moderator evidence" and habitat terms unexplained.
6. **Nit — roles** (l.145, 157, 167). "The builder check", "my calls", "Left to the builder": author, builder and owner never introduced; builder check not linked.
7. **Nit — `CLAUDE.md` and spec references** (l.4, 30, 116). Location of `CLAUDE.md` not given; spec numbers ("spec 10 §9", "spec 09 §7.4") have no paths.
8. **Nit — bias correction** (l.106). Method for "bias-corrected to Open-Meteo on the 2023–2025 overlap" not named.
9. **Nit — wave models** (l.114, 116). "Spread of available wave models" unnamed; pairing with the 51 ECMWF members for "N of M" unexplained.
10. **Nit — references** (l.125, 149). "Safety charter" undefined; "the 1995 decree" lacks title or number.
