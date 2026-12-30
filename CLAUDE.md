# CLAUDE.md

## What this is
An independent, open, checked dataset of PNG's National Budget, built only from PNG Treasury documents, plus an interactive discussion paper (the site, edition 2027.3, written to DevPolicy Discussion Paper standard) and one DevPolicy Blog post that use it. Currently covers the 2027 Budget with the 2026 Budget as comparison baseline; backfill of earlier years is parked. Audience: policy researchers, officials, donors, journalists, informed civil society.

Live site: https://n30dyn4m1c.github.io/png-budget2027-dataviz/ (GitHub Pages, `main`, root).

## Stack
- Python 3.11+, matplotlib 3.11.2, pandas 3.0.5, numpy 2.5.3 (`requirements.txt`). Static post figures are matplotlib (not plotly, despite the original plan).
- Site: plain HTML/CSS/JS, no build step. D3 v7.9.0 and d3-sankey 0.12.3 vendored in `site/vendor/`.
- Font: Inter if installed, else DejaVu Sans.

## Run / build / test / deploy
```bash
pip install -r requirements.txt
python scripts/build_data.py          # source CSVs -> data/figures/*.csv (4 post figures)
python scripts/check.py               # reconciliation checks -> data/checks.csv; exits non-zero on any FAIL
python scripts/make_figures.py        # figures/*.png|svg (1000px, @2x, SVG)
python scripts/build_detail.py        # drill-down CSVs, site/data.js|json
python scripts/make_detail_figures.py # figures/detailed/
python scripts/build_site_data.py     # site/explore.json, site/explore-data.js
python scripts/build_paper_data.py    # paper analysis: data/figures/paper_*.csv, data/derived_figures.csv, site/paper.json|paper-data.js
python scripts/build_datapackage.py   # datapackage.json (Frictionless) for every CSV; validates itself
python scripts/check.py               # run again: also writes site/checks-data.js and checks-summary.js (counts shown on the site)
python -m http.server                 # preview at http://localhost:8000
```
- `check.py` is the test suite (530 checks: 521 ok, 9 noted, 0 FAIL). Run it after any data change.
- `scripts/extract_tables.py` needs `pdftotext` copies of Budget volumes in `raw/` (gitignored). Its CSVs are committed.
- Deploy = merge to `main`; Pages serves root. No CI.

## Structure
- `index.html` interactive discussion paper: abstract, key findings (robustness-tagged), Sections 1-13 with Figures 1-14 (view buttons, "Show the numbers" tables), Section 14 explorer tabs (revenue, spending, projects, provinces, debt, plan), Appendices A-G (checks, quirks, derived-figure register, glossary, references, downloads, citation). Old anchors #whole #plan #person #capital kept.
- `site/story.js` Figures 1/3/7/9 views, tabs, Save image (PNG 2x / SVG). `site/paper.js` new paper figures, tables, appendices, TOC. `site/explore.js` chart kit (`KINA.kit`) + explorer chapters. `site/site.js` flow diagrams. `site/site.css`.
- `data/derived_figures.csv` register of every number the author derived (D01-D39, P01-P03; retired ids are not reused): formula, inputs, sources, spot-check status. Cite as [[Dxx]] in paper text.
- `data/source/` values typed from Budget volumes (doc, table, page columns). `data/source/external_context.csv` is the only home for macro denominators (GDP, census), each row with a `verification_status`. `data/figures/` what each figure draws. `data/checks.csv`, `data/sources.csv`.
- `scripts/common.py` paths, palette, chart style, source credit (live check count).
- `CITATION.cff` (CFF 1.2.0) and `datapackage.json` (built by `scripts/build_datapackage.py`) at the root.
- `site/print.css` all print rules.
- `figures/` post figures; `figures/detailed/` static drill-downs.

## Conventions
- Every number traces to a Treasury document, table and page. No Budget PDFs in repo (`*.pdf`, `raw/` gitignored).
- Units: Vol 1 in kina millions; Vol 2/3 in thousands. Store in kina millions.
- Use Vol 1 tables for revenue (Vol 2A Table 2A is stale). Use one vintage per figure; label vintage.
- Interest = spending. Loan principal/refinancing (K21.8bn) is excluded from flows. Only one flow diagram in posts.
- Colours fixed by meaning (see `scripts/common.py`): orange resource tax, blue other tax, red interest, aqua projects/assets, violet running costs, yellow provinces/transfers, green donor grants, grey other.
- Site is visual-first: tables only collapsed under figures ("Show the numbers") and in appendices; full tables as CSV downloads. All charts interactive with Save image.
- Licences: code MIT, data/figures CC BY 4.0. Keep vendored D3 licences.

## How I want you to work
- I am not a budget/economics expert: proceed on your own analytical recommendations; don't ask me to choose technical options.
- Strict 80/20: only the few highest-impact insights/charts. Don't add more Sankeys.
- Don't repeat PwC/KPMG/Deloitte coverage (surplus K250m, debt-to-GDP 40%, Papua LNG, rollover, sector shares, interest-vs-health as headline).
- Independent: never use, cross-check against, build on or position against ANU/DevPolicy's PNG budget database.
- Writing voice: plain language, humble "the Budget documents show…", explain every term, credit Big4. See docs/REFERENCE.md.
- Disclose AI use everywhere: "AI helped extract the tables; every figure is checked against Treasury's tables (530 checks)." The site reads the count from site/checks-summary.js; static figures from data/checks.csv.
- Never invent figures. New derived figures must be flagged for my spot-check (I check with Grok too): add them to the register in `scripts/build_paper_data.py` with status "new: awaiting author spot-check".
- Posts follow DevPolicy's style guide, not my 2020 Medium posts.

## Docs
- docs/STATUS.md: what's done, next, known problems. Read first.
- docs/CHECKLIST-FOR-HUMAN.md: things the user must do or check by hand (derived-figure spot-checks, placeholders, references). Add to it when work creates a manual task; tick items the user reports done.
- docs/DECISIONS.md: decisions and what was rejected. Read it before starting, and add an entry when I make a decision.
- docs/ARCHITECTURE.md: data model, scripts, site components.
- docs/REFERENCE.md: key figures, data quirks, DevPolicy rules, voice, disclosures.
- docs/communication-package.md: the post draft and one social post.
- docs/parked/: finished work that is off the site until its trigger happens.

## Current focus (25 Dec 2026)
- The next job is submitting one DevPolicy post, not building. Don't propose or add site features, charts, tabs or tools until it is submitted, unless I ask.
- Every new feature must need no number from outside the Budget documents or the census.
- Parked work and its triggers are in docs/DECISIONS.md ("Subtraction pass"). Site contracts (hashes, units, figure cards) are in docs/ARCHITECTURE.md; read them before touching `site/`.
