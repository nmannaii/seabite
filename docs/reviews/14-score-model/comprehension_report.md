# Stage 6: Comprehension Test — spec/14-score-model.md

Reviewer: egm-comprehension (no context files, no document standard). FeatureRange 1..271, DetailedRange N/A. The 7 external links were not available to the reviewer.

## What this proposes

A statistical catch model replaces the hand-tuned score. For each species group, spot and hour, the expected catch rate is a seasonal baseline (λ₀) times `exp(Σ βₖ·xₖ)`, with covariates for water temperature (AquaMaps envelope), light and cloud, tidal flow, current, onshore/offshore wind, wave height, moon and pressure change. Each β starts as a stated prior; a hierarchical Bayesian negative-binomial GLM refits the priors to the app's catch sessions monthly, and a new model goes live only after four held-out validation checks. Forecast and parameter uncertainty go through Monte Carlo. Output: 1–5 stars (percentile of R against a 10-year hindcast for that spot and month), High/Medium/Low confidence, and "why" chips from exact per-factor log contributions. A separate safety layer (wave run-up vs stand height, gusts, thunderstorms) gives a probability of danger that can override the stars.

## How the existing system works, per this document

The app shows stars, short reasons and a danger warning from a hand-tuned weighted geometric mean of factor scores (`log S = Σ wₖ log fₖ`, 10 §3), with evidence in 13. The app ("Seabite") logs fishing sessions with spot, species and catches; moderators publish spots; species records carry `sources`. The new model keeps the display and changes how the number is computed.

## DetailedRange paraphrase

N/A: no implementation-plan section.

## Findings

1. **Major — covariate centring contradictory** (l.22, 47, 67, 216). Line 22 says every `xₖ` is centred on its monthly spot average, but `x_cloud` subtracts the mean explicitly and `contribution_k` subtracts `x̄ₖ` again, while most covariates are defined raw. Centring once, twice or partially changes what `R = 1` means and whether chips sum to `log R`.
2. **Major — species group vs species** (l.13, 39, 50, 70, 129). The model is per "species group", but envelopes (§2.1) and seasonality (§2.9) are per species and priors are per group. Groups are undefined, and how per-species values combine into a group is unstated.
3. **Major — ensemble combination for p_danger and Monte Carlo** (l.142-145, 177). 51 weather members and 4 wave models are separate; the danger rule mixes gusts and Hs; pairing, crossing (51×4×200?) or sampling is unstated.
4. **Major — run-up method for rocks** (l.160-168). Stockdon `R2%` is for beaches; the rock/jetty rule uses `R2%` but also cites EurOtop; the case "z_stand known, geometry unknown" is open; inputs shift (`Tp`/`H0` vs `Te`/`Hs`); constants unverified (l.167).
5. **Major — safety recall check contradicts itself** (l.250). "Every" "too rough" report vs "target ≥ 90 %"; the "too rough" report feature is undefined.
6. **Major — wave covariate and priors underspecified** (l.114-115). `P` used as a covariate with no `x_P`; `x_hs`/`x_hs2` priors have no numbers; per-structure β implied but structure storage and scope unstated.
7. **Major — confidence before fitting** (l.144, 152, 209). With 200 parameter draws from wide priors, spread may push every forecast to "Low", yet l.209 presents confidence as driven by lead time; whether parameter uncertainty is in the width is unstated.
8. **Major — star percentile mechanics** (l.193, 203). Hindcast SST, currents and tide sources unstated; whether the hindcast distribution is recomputed when β changes is unstated; how a 3-hour window maps to a percentile is unstated.
9. **Nit — undefined terms.** "Seabite" (l.7, 241), "cell" (l.78), shore normal `θ_n` source (l.95), "region" random effect (l.150), `species.sources` (l.50), "13 §x"/"10 §x" shorthand.
10. **Nit — missing values.** `x_flood` prior (l.79); `x_cloud` at night; moon phase angle `φ` source (l.119); illuminated-fraction covariate name; thunderstorm code set (l.173); "before enough data" threshold (l.152).
11. **Nit — symbol collisions.** `R(t)` vs `R2%`; beach slope `βf` vs effect sizes `βₖ`; wave energy flux `P` vs `P90`.
12. **Nit — natural-frequency display** (l.182-185). "N of 10 forecasts" vs 51 (or 4, or a product) members; rounding rule unstated.
