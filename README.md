# Zombie outbreak simulator — 2D prototype

Interactive agent-based-style simulation of a zombie outbreak spreading over a graph of zones
(two twin countries, each with a large island + a small island), inspired by a viral X post
(Hyperfactuel, @conspis_en_pls) questioning whether the *slow* zombies of The Walking Dead could
plausibly overwhelm humanity quickly.

## Run it

Any static file server works, e.g.:

```
python -m http.server 8765 --directory .
```

then open http://localhost:8765/index.html. No build step, no dependencies (`sim.js` + `index.html`).

## What you can do

- Presets: **Walking Dead** (everyone infected from t0, turns at death, slow zombies) and
  **28 Days Later** (patient zero, bite-only, fast zombies).
- **Custom presets**: save your current settings (base preset, virus mode, delay, defense,
  zombie speed, playback speed, quarantine toggles) under a name, and reload/delete them later.
  Stored in the browser only (localStorage) — « Reset all » does not delete them.
- Virus mode toggle: **dormant** (all infected, turn at death) vs **bite-only** (patient zero).
- Sliders/inputs: zombie speed (km/h), transformation delay (h), human defense (/day),
  playback speed, automatic/manual quarantine (cut order: planes → boats → roads).
- Map: zones redder as they are neutralized, links cut in red dashes, public service units
  drawn as colored squares (green = running, orange = degraded, red = out of service).
- « Recalculate + full detail »: headless run with complete final detail per zone, including
  public service units (healthcare, energy, water, rescue) with their own unit counts.
- « Sensitivity grid »: collapse day + R0 across 3 zombie speeds × 4 defense levels.

## Model (summary)

- Compartmental model per zone (SIZR-like, cf. Munz et al. 2009) + migration over a link graph
  (roads, highway, boat 3/day, plane 2/day) with capacities and scheduled departures.
- Collapse criterion (locked by the owner): **> 60% of the population neutralized** (turned,
  transforming, or dead) **AND essential services out of service** (> 50% of service units HS).
  Full final detail per zone is always produced.
- Public service units per zone (hospital, power plant, water tower, fire station, clinic…)
  degrade with local neutralized share, supply cuts and loss of healthy workers.
- Zombie mobility in 3 tiers driven by the deceased's category: brain destroyed → eliminated
  outright; frail deceased (elderly, infant, gravely wounded) → reduced-performance zombie;
  otherwise standard. Household attachment reduces neutralization; country B has a « denial zone ».

## Honesty notes (read before sharing)

- **All parameters are speculative game parameters** anchored to fiction/literature, not
  measurements: zombie speeds (bounds from arXiv:2412.05444), transmission, lethal bites,
  30%/25% tier shares, ×0.4 reduced performance, quarantine thresholds, link capacities.
- **Publish ranges, not single numbers** — use the sensitivity grid. Example (TWD preset,
  defense 0.1/day): collapse at day ~24.7 (3.6 km/h), ~11.5 (7.2 km/h), ~5.8 (14.4 km/h).
- **Do not compare presets against each other** (different initial conditions: 100% infected
  vs 1 patient zero). The clean slow/fast result is intra-preset: ×4 speed divides the collapse
  time by ~4 at equal parameters.
- « Contact ∝ speed » (single speed factor) is a **modelling hypothesis**, not an established law.
- R0eq displayed is an **upper bound** at S/N≈1 (ignores brain-destroyed share, reduced zombies,
  household/denial factors).
- The services model is simplified (no latency, no dependency chain yet) — do not make claims
  about the exact « instant of collapse » from service failure alone.
- What the model supports: as long as R0eq > 1, collapse eventually happens — slow zombies still
  overwhelm, just more slowly; it is human defense (neutralization) that sets the R0=1 threshold,
  not zombie speed (conclusion of Munz et al. 2009).

## References

- Munz, Hudea, Imad & Smith (2009), « When Zombies Attack! » — SIZR model, R0 > 1 invasion
  (PDF: math.uchicago.edu/~shmuel; BioModels BIOMD0000000882: β=0.0095, α=0.005, ζ=δ=1e-4, per day).
- University of Leicester (2017), Journal of Physics Special Topics — 1 infection/zombie/day at 90%
  → ~273 human survivors at day 100 (le.ac.uk).
- arXiv:2412.05444 (2024), « Epidemiology of the Living Dead: A Social Force Model of a Zombie
  Outbreak » — slow 1 m/s vs fast 4 m/s zombies.
- Chinazzi et al. (2020), Science 368(6489):395-400 — travel restrictions delay epidemics by
  only 3–5 days.
- Li et al. (2020), NEJM — COVID-19 R0 = 2.2 (95% CI 1.4–3.9); CDC — measles R0 = 12–18.
- Rinaldi, Peerenboom & Kelly (2001), IEEE Control Systems Magazine 21(6) — infrastructure
  interdependencies (planned for v2 services model).

## Status

2D prototype v1.3 — scientifically reviewed (expert scientifique agent): validated for 3D;
sharing approved under 3 conditions (ranges not points, no claims on the exact collapse instant
while the services model is simplified, label speculative parameters). 3D rendering (Three.js)
planned; data model already carries x, y and relief per zone.
