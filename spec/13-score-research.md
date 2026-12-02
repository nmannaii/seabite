# 13: Research behind the fishing score

Evidence review for every input, weight and threshold of the hourly fishing score in [10-domain-logic.md](10-domain-logic.md) §3. Research done on 2026-12-01 with web searches. Most sources were read as abstracts or summaries, not full papers; each claim says so where it matters.

**Bottom line:** no published study gives a validated "fishing score" formula or weights. There is solid evidence for *which* factors change catch rates (temperature, light, current, wind/waves through water clarity) and good evidence that two popular factors (solunar/moon, barometric pressure) have small or no effect. The weights below are therefore an **evidence-ranked prior**, to be replaced by weights fitted on Seabite's own catch-and-effort data (§5).

Evidence strength used below: **Strong** (several studies or a review agree), **Moderate** (one good study or consistent mechanism), **Weak** (mixed or indirect), **None** (anecdote only or contrary evidence).

## 1. Factor-by-factor evidence

### 1.1 Temperature (SST) — Strong

- A review of how environment changes fish feeding and the catch of baited gear (Stoner 2004, *J. Fish Biology* 65:1445–1471) names **water temperature, light level and current velocity** as the measurable variables that can change catchability enough to shift catch per unit effort (CPUE) **by up to a factor of ten**. Read as abstract.
- Species ranges differ by purpose: the growth optimum is not the same as the range where the fish is found and feeds.
  - European sea bass: growth optimum about **22 °C**, tolerated range about **5–28 °C** (Ifremer and Frontiers studies). 18 °C and 24 °C are described as the average and optimal temperatures for growth in the West Mediterranean.
  - Gilthead sea bream: FishBase/AquaMaps **preferred temperature 12.1–21 °C, mean 17.8 °C** (modelled from occurrence records), while farm growth optimum is reported at 22–28 °C.
- **Decision:** use the FishBase/AquaMaps *preferred temperature* range for every species. It is available for all 30 species in a consistent way, it describes where the fish actually are, and it is citable. Growth optima are not used.

### 1.2 Light (dawn, day, dusk, night) — Moderate, species-specific

- Predators often feed most at dawn and dusk: lionfish predation was significantly higher in crepuscular periods (Mar Ecol Prog Ser 433, 2011); crepuscular feeding is "common and extensively documented" in predatory fish (pike study).
- But not for every coastal species: in Mediterranean coralligenous habitats, *Diplodus vulgaris* (a sar) and *Coris julis* showed **fewer feeding individuals at dawn and dusk** than during the day.
- Shore angling has strong **day/night differences** in catch composition, size and rate (mid-Atlantic shore fishery study, "Fishing in the dark").
- In a 13-year lake creel study (Escanaba Lake, PLOS ONE 2021), **sunlight** had a significant effect on catch rate.
- **Decision:** keep light as a high-weight factor, but drive it from each species' own activity profile (`activity = {dawn, day, dusk, night}`), not a single "dawn and dusk are best" curve. Predators (sea bass, bluefish, amberjack, dentex) peak at dawn/dusk/night; sparids such as sars and saupe score day higher.

### 1.3 Current — Moderate (mechanism)

- Stoner 2004: current velocity is one of the three main variables affecting catchability of baited gear. The mechanism is the **bait odour plume**: some current spreads the scent, too much current moves fish to shelter and drags rigs.
- No study found that gives an optimal current speed for shore angling.
- **Decision:** keep a hump-shaped curve (slack and strong both lower), weight 0.10. Speeds remain a design choice to tune.

### 1.4 Wind — Moderate

- In the Escanaba Lake creel study, **wind** had a significant effect (and peak wind direction a negative association) on walleye catch.
- In surf-zone beach-seine studies (False Bay, South Africa; Gulf of Mexico), **wind direction and turbidity** were main drivers of catch. These are nets, not rods.
- Angler guidance (not peer-reviewed): light onshore wind stirs food and colours the water for surfcasting; strong wind makes casting and bite detection hard.
- **Decision:** keep wind at 0.15 with the onshore/offshore term relative to the shore normal. Mark the direction rule as an angler-practice assumption to be tested.

### 1.5 Waves and water clarity — Moderate

- In the inshore commercial sea bass fishery (PLOS ONE 2022): almost all boats went out when **waves were under 1 m**, fewer than a quarter when **waves were over 2 m**, and those that went out in big waves **caught less**.
- Turbidity strongly controlled catches in the Loire and Adour estuaries (Aquat. Living Resour. 2009) and in the surf-zone studies above.
- **Decision:** keep waves at 0.15 with spot-type bands. Wave height is also the main input for the safety gate (§3).

### 1.6 Tide — Weak in general, region-dependent

- In estuaries, tide coefficient acts through turbidity and was an "overriding" factor for exploitation in the Loire (Adour/Loire study). Elsewhere, lunar and tide stage had **no effect** on catch of reef species other than blacktip sharks (NOAA reef fish study).
- The northern Tunisian coast is micro-tidal; the Gulf of Gabès has a range of about 1.6 m (checked in 07 §2.4).
- **Decision:** tide weight 0.10, raised to 0.20 in the Gulf of Gabès, and dropped entirely where the range is under 10 cm.

### 1.7 Moon / solunar — Weak to none

- Effects are **small and inconsistent**: about 5 % or less in most studies.
  - Muskellunge, about 240,000 records: no lunar effect. Another muskellunge study (341,959 fish): maximum relative effect about 5 %.
  - North American trout fisheries: **popular solunar tables failed to predict fishing success**.
  - Reef fish: largest effect under 40 % in any model, 5–10 % in most.
  - Australian offshore tournaments (9 years, 145 tournaments): lunar relationship for 5 of 8 species, strongest for black marlin.
  - Escanaba Lake: moon position (overhead/underfoot) mattered more than phase, but the effect was very small (Cohen's d < 0.20).
- **Decision:** cut solunar from 0.20 to **0.05**. Keep the solunar periods visible in the UI as information (anglers expect them), but they barely move the score.

### 1.8 Barometric pressure — None (direct effect)

- Escanaba Lake, 13 years of compulsory creel data: **no pressure effect** on walleye catch rate (p = 0.91), while sunlight and wind did matter.
- Reviews of the angling literature conclude that no direct pressure–catch relationship has been shown, and that pressure cannot be separated from the weather that comes with it (cloud, wind, temperature).
- "Best pressure" charts on fishing sites cite no studies.
- **Decision:** cut pressure from 0.10 to **0.05**, and describe it in the "why" sheet as "weather change", not as a cause. Candidate for removal after the first model fit.

### 1.9 Season — Moderate (data available)

- Species presence and catch vary strongly by month; the Malta creel study (2,589 surveys) and others show catches dominated by Sparidae with seasonal shifts.
- **Decision:** keep the monthly season multiplier for a target species. Fill it from OBIS/GBIF occurrence by month in the Tunisian/Central Mediterranean region, then correct with Seabite catch data.

## 2. Revised weights (score model v0.1)

| Factor | Old (07/10) | New | Evidence |
|----|----|----|----|
| Light (species activity profile) | 0.15 | **0.20** | Moderate, species-specific |
| SST fit (FishBase preferred range) | 0.10 | **0.20** | Strong |
| Wind (speed + onshore angle) | 0.15 | **0.15** | Moderate |
| Waves (spot-type band) | 0.15 | **0.15** | Moderate |
| Current | 0.05 | **0.10** | Moderate (mechanism) |
| Tide movement | 0.05 / 0.20 Gabès | **0.10 / 0.20 Gabès** | Weak, region-dependent |
| Solunar | 0.20 | **0.05** | Weak to none |
| Pressure trend | 0.10 | **0.05** | None (direct) |
| **Sum** | 1.00 | **1.00** | |

Combination stays a weighted geometric mean (10 §3.3): one very bad factor (gale, cold water) should pull the score down, which matches both the commercial sea bass data (big waves → fewer and smaller catches) and the catchability review.

## 3. Safety gate

- **No validated wave-height cutoff exists** for shore or rock fishing.
- Rock fishing is Australia's third-highest cause of coastal drowning. A University of Melbourne / Surf Life Saving Australia study found that "freak waves" are rare; drownings happen on ordinary days, and **wave period matters as well as height**. A New South Wales dangerous-wave alert (2007 conference paper) used **3–4 m with periods of 10 s or more**. Experienced rock fishers stay safe by watching wave sets at several distances.
- Gusts of 45 km/h sit in Beaufort force 6 ("strong breeze", 39–49 km/h): reasonable as a limit for standing on exposed rocks, but not from a study.
- **Decision (still a design choice, now period-aware):** an hour is dangerous if any of:
  - gusts > 45 km/h;
  - Hs > 2.5 m anywhere;
  - on rocks, jetties and breakwaters: Hs > 1.8 m, **or Hs > 1.0 m with peak period ≥ 10 s**;
  - thunderstorm weather code.
- Show an INM warning link always. Have the thresholds reviewed by local anglers and, if possible, the Tunisian civil protection or INM.

## 4. Legal minimum sizes (Tunisia)

- The only official text found: **Journal Officiel de la République Tunisienne, 6 October 1995** (FAOLEX `tun44397`), which sets **20 cm for sea bass (loup) and 20 cm for gilthead sea bream (daurade)**, measured from snout to tail base, with a 10 % tolerance for undersized fish in landings.
- The Tunisian sport-fishing federation (FTPS) lists sea bass 20 cm and gilthead sea bream 15 cm, with 12 cm for other fish. A travel blog gives 30 cm / 20 cm, which look like French values.
- **Decision:** use the 1995 decree values with a `legal_ref` citation, and confirm with the Direction générale de la pêche whether the decree has been amended. The coach's example in the mockups ("under 25 cm") must be changed to the legal value.

## 5. How to replace the prior with real weights

- Fishbrain trains its "BiteTime" forecast on users' catch logs enriched with weather (air temperature, pressure, wind, cloud, precipitation) and astronomy (moon phase, solar irradiation) (Modulai/AWS case study). That approach, applied to Seabite's logs, is the target.
- Peer-reviewed creel studies use **generalized linear models** (for example a Gamma GLM in the Adour estuary; GLMMs in New South Wales). App-reported catch rates have been found to resemble survey-based rates in Alberta and Florida (arXiv 2402.06678).
- **Key requirement:** catch logs alone are "presence-only" and biased toward good days. Seabite must record **fishing sessions with effort** (start, end, place, target species), **including sessions with no catch**.
- **Model:** Poisson or negative-binomial GLM per species group: `catches ~ factors + offset(log(hours))`, then a mixed model with region and angler as random effects. Use the fitted coefficients to set the weights; publish each version.
- **When:** after roughly 2,000 sessions in a region (10 §3.7). Until then, the v0.1 prior above is used and shown as an estimate.

## 6. Still open

| Question | Next step |
|----|----|
| Optimal current speed for shore angling | Test with session data |
| Onshore vs offshore wind effect for Tunisian surfcasting | Session data + angler review |
| Species activity profiles (dawn/day/dusk/night) | Literature per species + angler review |
| Current Tunisian minimum sizes for all 30 species | Ask the Direction générale de la pêche; check JORT amendments |
| Safety thresholds | Review with local anglers, civil protection, INM |

## Sources

- Stoner 2004, environmental variables and baited-gear catchability (abstract): [NOAA AFSC archive](https://webarchive.library.unt.edu/eot2008/20090814101352/http:/www.afsc.noaa.gov/RACE/behavioral/abstracts/stoner011.htm)
- Escanaba Lake walleye and muskellunge creel study (PLOS ONE 2021): [PMC8483380](https://pmc.ncbi.nlm.nih.gov/articles/PMC8483380/)
- Lunar cycle and reef fish catch rates: [NOAA repository](https://repository.library.noaa.gov/view/noaa/59593/noaa_59593_DS1.pdf)
- Lunar phase and Australian gamefish tournaments: [ScienceDirect](https://www.sciencedirect.com/science/article/abs/pii/S0165783607001634)
- Solunar tables fail for trout fisheries: [ResearchGate](https://www.researchgate.net/publication/370948823_Popular_solunar_tables_fail_to_predict_fishing_success_in_North_American_recreational_freshwater_trout_fisheries)
- Lunar cycle and muskellunge catch: [PLOS ONE](https://journals.plos.org/plosone/article/file?type=printable&id=10.1371/journal.pone.0098046)
- Barometric pressure evidence summaries: [Active Angling NZ](https://activeanglingnz.com/2019/10/13/the-barometric-pressure-myth/), [fishing.info](https://fishing.info/techniques/conditions/barometric-pressure/)
- Inshore sea bass fishery decisions and waves (PLOS ONE 2022): [PLOS ONE](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0266170)
- Sea bass temperature and growth: [Ifremer](https://archimer.ifremer.fr/doc/00000/626), [Frontiers 2020](https://doi.org/10.3389/fmars.2020.578976)
- Gilthead sea bream preferred temperature: [FishBase](https://www.fishbase.se/summary/1164)
- Mediterranean littoral fish daily activity: [ResearchGate](https://www.researchgate.net/publication/309184398_Temporal_partitioning_of_diurnal_behavioural_patterns_of_Coris_julis_and_Diplodus_vulgaris_Actinopterygii_Perciformes_in_Mediterranean_coralligenous_habitats)
- Lionfish crepuscular foraging: [Mar Ecol Prog Ser 433](https://greenlab.ca/wp-content/uploads/2013/01/green-et-al-2011-lionfish-foraging.pdf)
- Night component in shore angling surveys: [ResearchGate](https://www.researchgate.net/publication/283624069_Fishing_in_the_dark_The_importance_of_integrating_a_nocturnal_component_into_recreational_fishing_surveys)
- Surf-zone catches, wind and turbidity: [False Bay](https://www.tandfonline.com/doi/pdf/10.2989/025776195784156386), [Gulf of Mexico](https://spo.nmfs.noaa.gov/sites/default/files/pdf-content/1980/784/modde.pdf)
- Estuary exploitation, tide and turbidity (Adour/Loire): [Aquat. Living Resour. 2009](https://www.alr-journal.org/articles/alr/pdf/2009/04/alr050-09.pdf)
- Malta shore recreational fishing creel study: [Frontiers 2019](https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2019.00390/pdf)
- Rock fishing drownings and the "freak wave" myth: [University of Melbourne](https://www.unimelb.edu.au/newsroom/news/2019/july/rock-fishing-study-dispels-freak-wave-myth), [SLSA rock fishing brief](https://www.surflifesaving.com.au/wp-content/uploads/sites/2/2020/05/Surf-Life-Saving-Australia-Rock-Fishing-Coastal-Safety-Brief-2020.pdf), [NSW dangerous waves paper](https://www.coastalconference.com/2007/papers2007/Julie%20Evans.doc)
- Tunisian minimum sizes: [JORT 6 Oct 1995 (FAOLEX)](https://faolex.fao.org/docs/pdf/tun44397.pdf), [FTPS](https://www.yumpu.com/fr/document/view/15801168/federation-tunisienne-des-peches-sportives-ftps-tunisie)
- Fishbrain BiteTime model: [Modulai](https://modulai.io/case/global-forecasting-model-for-worlds-largest-fishing-app), [AWS case study](https://pages.awscloud.com/rs/112-TZM-766/images/PTNR_fishbrain-and-modulai-success-story_Jan-2020.pdf)
- Machine learning on app-reported catches: [arXiv 2402.06678](https://arxiv.org/pdf/2402.06678)
