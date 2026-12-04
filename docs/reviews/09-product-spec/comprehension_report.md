# Stage 6: Comprehension Test — spec/09-product-spec.md

Reviewer: egm-comprehension (no context files, no document standard). FeatureRange 1..373, DetailedRange N/A.

## What this proposes

Every screen of an open-source rewrite of a Tunisian shore-fishing app: main app with five tabs (Today, Spots, Log, Coach, Community), plus onboarding, auth, settings, alerts, notifications, a separate admin app, i18n rules, a Material Design 3 visual system with explicit anti-"AI-look" rules, and a permissions policy. Each screen lists content, actions, data calls, states and some acceptance criteria. Global principles: no paywall, every data card shows its source/age and never shows defaults, offline use from cache, danger banner overrides any score, four languages with RTL first, and an account only for shared writes or paid AI/TTS/vision services. Requirement IDs, algorithms and endpoints are delegated to docs 05, 10 and 11.

## How the existing system works, per this document

The original app had 7 always-mounted tabs, three premium-locked; a "3D/underwater" tab and an "AR LIVE" tab with static fake signals; `?tab=` deep links that did nothing; a 4 s "no React → reload" safety net; one synthetic tide curve for all of Tunisia; some German error messages; a dark-navy/neon-teal look with emoji icons and glowing "LIVE" badges; and a mentor persona "Ammi Habib". The rewrite folds 3D into map layers and AR into the "Point & find" camera assistant and drops the rest. The document never says which app "the original" is or how its architecture worked beyond these "Was:" notes.

## DetailedRange paraphrase

N/A: the document has no implementation-plan section.

## Findings

1. **Major — score definition** (ScoreBadge l.54, S-11 l.113-114, S-71 l.279, §7.2 l.332, §7.4 l.354). The score is described several incompatible ways: ScoreBadge says 1–5 stars as a monthly percentile (14 §6.1) and "No 0–100 number is shown"; S-11 shows "stars (0–5)" and a "score line (0–100)"; S-71 accepts "minimum stars or score"; §7.2 defines `score.0..4` as five colour steps; S-10 cites 10 §3.5 while ScoreBadge cites 14 §6.1. A reader cannot tell whether a 0–100 score exists and is shown, whether 0 stars is possible, or which document owns the definition.
2. **Major — cross-document references 12 and 14** (l.54, 55, 354). 05, 10, 11 are linked and described; 14 and 12 are cited without link or description, yet ScoreBadge, confidence levels and the "Estimate" gate depend on 14.
3. **Major — danger model** (Principle 4 l.10, DangerBanner l.52, WhySheet l.55). DangerBanner triggers on a boolean `dangerous=true` per hour; WhySheet shows danger as "7 of 10 forecasts", implying an ensemble. The relation and what "forecasts" are is never explained.
4. **Major — build flavours `play` / `ios` / `foss`** (l.68, 80, 275). Never defined; nor "server URL (foss, hidden)"; "website only on store builds" assumes known feature differences.
5. **Major — coach knowledge base** (S-31 l.194, S-40 l.214, A-07 l.295, S-70 l.268). A curated, embedded knowledge store is referenced across four screens but never introduced: contents, approval, how submissions become chunks.
6. **Major — S-31 weather snapshot** (l.196). `cell_forecast`, "the archive (server)" and "the cached forecast window" are undefined and unlinked.
7. **Nit — `stale` in SourceBadge** (l.51). Amber threshold not defined (red is > 24 h).
8. **Nit — S-11 data line** (l.117). Broken markup in the `GET /forecast` line; `spot_id` vs `spot=<id>` in the deep link (l.36).
9. **Nit — region model** (S-02 l.75, S-24 l.156, S-50 l.227, S-70 l.266). Three different region sets (governorates, pack regions, feed regions); not stated whether one taxonomy or three.
10. **Nit — S-02 onboarding** (l.71-74). "Skippable after step 1" lets the safety charter be skipped; what happens to `charter_accepted_at` is unstated.
11. **Nit — Principle 6** (l.12) vs S-40/S-50. Guest capability list omits reading the Community feed and Coach intro, which those screens allow.
12. **Nit — "the original app"** (l.3 onward). Never named or linked; "Ammi Habib" (l.212) and D-OSS-6 (l.252, 258) lack context.
13. **Nit — unlinked external systems and acronyms.** INM (l.52), EMODnet/GEBCO, OpenSeaMap (l.126), OBIS/GBIF (l.145), Weblate (l.356); `packages/ui`, `packages/i18n`, `apps/*` imply an undescribed monorepo.
14. **Nit — §7.4 CI check** (l.353). "Catalog keys marked UI" assumes an undefined convention; consistency with l.349 (users may type emoji) is only implicit.
15. **Nit — "query cache"** (l.44, N-PERF-3). Assumes an unnamed client caching library.
