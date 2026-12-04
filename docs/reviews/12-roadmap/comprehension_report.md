# Stage 6: Comprehension Test — spec/12-roadmap.md

Reviewer: egm-comprehension (no context files, no document standard). FeatureRange 1..92, DetailedRange N/A.

## What this proposes

The delivery plan for a new open-source fishing app, replacing the migration phases in 05 §4 (no data migration from the original). Five releases: v0.1 "Shore" (no account: conditions, forecast, spots, local catch log), v0.2 accounts and sync, v0.3 AI coaching and fish ID, v0.4 community, v1.0 store launch. Work is split into milestones M0–M7 with epics, sizes and "done when" criteria, a 7-item v0.1 acceptance checklist, and six open questions mapped to the work they block.

## How the existing system works, per this document

Very little is described. An "original" app exists, owned by someone else; nothing is migrated. Planned stack: pnpm/Turborepo monorepo, Supabase backend (local and `deploy/compose`), Capacitor 7 Android shell in play and foss flavours, a server-side ingester pulling Open-Meteo into ~250 forecast cells, and shared `core/*` packages (astro, tide, score) for identical server and device results. Algorithms and screens live in 05, 09, 10; this document only points to them.

## DetailedRange paraphrase

N/A: no implementation-plan section.

## Findings

1. **Major — durations vs sizes** (l.3, 18-71). Sizes are for "one experienced developer" (S ≤ 2 d, M ≤ 1 w, L ≤ 2 w). M0 sums to ~7 weeks but says "≈ 3 weeks"; M1 ~10 weeks vs "≈ 4 weeks". Team size and parallelism are never stated.
2. **Major — "M3" has two meanings** (l.25, 53). Material Design 3 ("M3 tokens") and milestone 3; Material 3 is never named.
3. **Major — v0.1 exit criteria incomplete** (l.55, 75-81). M3 exit lists acceptance items 1–4 only; items 5–7 belong to no milestone; which milestones make up v0.1 is not stated.
4. **Major — hosting question blocks the wrong milestone** (l.9, 39, 92). v0.1 needs a running server (ingester, `GET /conditions`, "the instance's own tile host", l.79), yet Q6 (hosting budget/owner) is listed as blocking only M4.
5. **Major — IDs without a key** (l.13, 25, 55, 59, 63, 67, 71, 81, 87, 91, 92). S-xx, A-xx, N-PERF-1/4, R-SPOT-8/9, D-OSS-1/3/6 are undefined here with no pointer to their defining spec; M3 and M4 scopes are lists of these IDs.
6. **Nit — cross-references not links** (l.25, 34-50, 63). "09 §7.4", "10 §3…§12" are plain text, unlike [05] on l.3.
7. **Major — language set never named** (l.6, 14, 26, 80, 90). "4 catalogs/languages", "ar/tn", "Derja", "Arabizi" appear; the four languages are never listed and "tn"/"Derja" are unexplained.
8. **Nit — feature names unexplained** (l.9, 11, 13). "Today", "Coach", "both personas", "Point & find", "fair-use + budget", "condition alerts".
9. **Nit — "M3 tokens from the seed"** (l.25). "Seed" undefined, and E2-4 uses "seed" for a curated spot review.
10. **Nit — build terms** (l.23, 27). "play + foss" and "no `server.url`" unexplained; the CI platform choice (GitHub Actions or Forgejo) is open but not in §4.
11. **Nit — fixtures and sources vague** (l.37, 47, 76). "`core` golden fixtures", "10 reference places", "gauge validation notebook" lack sources.
12. **Nit — "Fishing sessions (for score tuning)"** (l.14). Session and tuning mechanism unexplained.
