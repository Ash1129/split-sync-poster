# Split Sync poster

Interactive Six Sigma poster for Split Sync, a 3D-printed finger splint benchmarked against five commercial splints. Static site: Vite, React, TypeScript, Framer Motion. Tuned for a 1920x1080 projector; it scales to fit any window.

Team: Abdullah Saleh Alnamlah (asa293), Ashwin Prajeeth (ap2538), Daoming Zhang (dz395), Spencer Witt (smw374), Cornell.

## Folders

| Path | What it is |
| --- | --- |
| `Data/Splint-comparison.xlsx` | Raw measurements ("Measurements" tab). Do not rename. |
| `Assets/` | Original VOC tree and SIPOC images. The site redraws them as SVG. |
| `Design/` | Claude Design export the front end follows. |
| `analysis/` | Python analysis. Writes `public/results.json` and four SVG figures. |
| `src/` | The React app. Every number on screen comes from `results.json`. |

## Requirements

- Node 20 or newer
- [uv](https://docs.astral.sh/uv/) for the Python step (it installs Python and the packages on demand)

Without uv: `pip install -r analysis/requirements.txt`, then `python analysis/run_analysis.py`.

## Run

```bash
npm install
npm run analyze   # workbook -> public/results.json + figures
npm run dev       # http://localhost:5173
```

`npm run validate` checks the analysis against the values reported in the paper and fails on any mismatch.

## Build

```bash
npm run build     # runs the analysis, type-checks, writes ./dist
npm run preview   # serves ./dist at http://localhost:4173
```

`npm run build:site` skips the Python step and uses the files already in `public/`.

## Deploy

**GitHub Pages (optional).** In the repo settings set Pages source to "GitHub Actions", then run the "Deploy to GitHub Pages" workflow by hand. It validates, builds and publishes `dist`. The build uses relative paths, so it works under `/<repo>/`.

**Vercel.** Import the repo with framework "Vite", build command `npm run build:site`, output `dist`. Vercel builders do not ship uv, so run `npm run analyze` locally and commit `public/` first.

## Using it live

- Arrow keys, Page Up/Down, Home/End, the bottom bar, or a swipe change scenes.
- After 30 seconds without input the scenes loop on their own. Any input pauses the loop.
- The sun/moon button (or the T key) switches between the light (default) and dark themes; the choice is remembered.
- The "i" button opens references. Add the paper's citations in `src/references.ts`.
- Print (Cmd/Ctrl+P, "Save as PDF", no margins) gives one 17 x 11 in landscape page with both figures and the stat tiles.
- With "reduce motion" turned on in the OS, animations and the inner loops are off and final states are shown.

## Analysis notes

- 18 complete observations: 6 splints x testers 1 to 3. DIP change = loaded minus rest, slippage = end mark minus start mark, both recomputed from raw columns.
- Two-way ANOVA per outcome (statsmodels): splint as treatment with #6 as reference, tester as block. Coefficients, 95% CIs and Bonferroni-adjusted p-values (5 comparisons) are exported.
- Cost model: everyone gets a printed splint; anyone failing the fit screen also gets a purchased one. Store prices are per patient: one retail pack (`cost.price_basis: "pack"`; set it to `"unit"` for pack price divided by splints per pack). The store price is the Amazon price of the splint named by `cost.comparator_splint` in `analysis/inputs.json` (currently #2, the RonJea clear oval). Labor is 1 minute of hands-on time per splint (`cost.labor_min`). `npm run validate` still checks the same model against the paper using the paper's inputs (5 minutes of labor, Oval-8 price). The 95% CI on savings maps the Clopper-Pearson limits of the pass rate through the model.
- Figure 2 draws the pass rate 10,000 times from a Beta(2.5, 1.5) distribution (Jeffreys prior on 2 of 3 passes, seed 5930). Change the prior or seed in `analysis/inputs.json`.
- Commercial splint prices are not in the workbook. Add them under `splints` in `analysis/inputs.json` and they appear in the lineup scene.
- Design experiment (`analysis/doe.py`, `Data/DOE testing results.xlsx`): 2^4 full factorial plus a center point, testers as blocks. Factors: shell wall, rail width, center band, length. Runs marked failed have no measurements, so failure is reported as its own outcome (counts by level, Fisher exact test) and motion, slippage and comfort are modelled on completed runs only (main effects plus tester block, Bonferroni over 4 factors). Nothing is imputed. Adding testers to the workbook and running `npm run analyze` updates the scene.
