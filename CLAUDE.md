# CLAUDE.md

## What this is
An independent, open, checked dataset of PNG's National Budget, built only from PNG Treasury documents, plus an interactive discussion paper (the site, edition 2027.2, written to DevPolicy Discussion Paper standard) and a DevPolicy Blog post series that use it. Currently covers the 2027 Budget with the 2026 Budget as comparison baseline; backfill to ~2020 is planned. Audience: policy researchers, officials, donors, journalists, informed civil society.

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
python scripts/build_detail.py        # drill-down CSVs, data/sankeymatic/*.txt, site/data.js|json
python scripts/make_detail_figures.py # figures/detailed/
python scripts/build_site_data.py     # site/explore.json, site/explore-data.js
python scripts/build_paper_data.py    # paper analysis: data/figures/paper_*.csv, data/derived_figures.csv, site/paper.json|paper-data.js
python scripts/check.py               # run again: also writes site/checks-data.js (counts shown on the site)
python -m http.server                 # preview at http://localhost:8000
```
- `check.py` is the test suite (386 checks: ok / noted / FAIL). Run it after any data change.
- `scripts/extract_tables.py` needs `pdftotext` copies of Budget volumes in `raw/` (gitignored). Its CSVs are committed.
- Deploy = merge to `main`; Pages serves root. No CI.

## Structure
- `index.html` interactive discussion paper: abstract, key findings (robustness-tagged), Sections 1-13 with Figures 1-14 (view buttons, "Show the numbers" tables), Section 14 explorer tabs (revenue, spending, projects, provinces, debt, plan), Appendices A-G (checks, quirks, derived-figure register, glossary, references, downloads, citation). Old anchors #whole #plan #person #capital kept.
- `site/story.js` Figures 1/3/7/9 views, tabs, Save image (PNG 2x / SVG). `site/paper.js` new paper figures, tables, appendices, TOC. `site/explore.js` chart kit (`KINA.kit`) + explorer chapters. `site/site.js` flow diagrams. `site/site.css`.
- `data/derived_figures.csv` register of every number the author derived (D01-D29, P01-P03): formula, inputs, sources, spot-check status. Cite as [[Dxx]] in paper text.
- `data/source/` values typed from Budget volumes (doc, table, page columns). `data/figures/` what each figure draws. `data/sankeymatic/` SankeyMATIC text. `data/checks.csv`, `data/sources.csv`.
- `scripts/common.py` paths, palette, chart style, source credit.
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
- Disclose AI use everywhere: "AI helped extract the tables; every figure is checked against Treasury's tables (386 checks)." The site reads the count from site/checks-data.js.
- Never invent figures. New derived figures must be flagged for my spot-check (I check with Grok too): add them to the register in `scripts/build_paper_data.py` with status "new: awaiting author spot-check".
- Posts follow DevPolicy's style guide, not my 2020 Medium posts.

## Docs
- docs/STATUS.md: what's done, next, known problems. Read first.
- docs/CHECKLIST-FOR-HUMAN.md: things the user must do or check by hand (derived-figure spot-checks, placeholders, references). Add to it when work creates a manual task; tick items the user reports done.
- docs/DECISIONS.md: decisions and what was rejected.
- docs/ARCHITECTURE.md: data model, scripts, site components.
- docs/REFERENCE.md: key figures, data quirks, DevPolicy rules, voice, disclosures.
- Archive (read only when needed): docs/plan-2027.md (full plan, ideas V0-V8, quirks), docs/communication-package.md (draft post, social copy, site recs), docs/strategy-roadmap.md.

## Upgrade 2027.3 Phase Handoff
Branch `upgrade/2027.3-reference`. Edition strings still say 2027.2; bump them in the final phase.

**Phase 1 (done): depth switcher, nav rail, hash deep-linking, lazy loading, WCAG colour audit.**
- New: `site/core.js` (loaded first: `window.KINA`, `KINA.PAL`, lazy loader), `site/router.js` (loaded last: modes, rail, scrollspy, hash routing, Copy link), `site/checks-summary.js` (written by `check.py`: counts only).
- Changed: `index.html` (sticky `.topbar` with `#slot-search` [Phase 2 Omni-Search] and `#slot-units` [Phase 3 unit switcher], `nav.rail` of plain-language questions replacing `.side-toc`, `data-modes` on every section, Brief-only headings, lazy notes, script order); `site/site.css`; `site/site.js` (Explorer registry, `changed()`, `focusPath()`); `site/story.js` (`KINA.views`, `KINA.showTab`; tab hash handling moved to router); `site/explore.js` (kit eager, chapters deferred); `site/paper.js` (counts from summary, Appendix A list deferred, `KINA.print`, variance cells); `scripts/common.py` (palette); `scripts/check.py` (summary file). Static figures regenerated with the new palette.
- Reading modes: `body[data-mode]` = `brief | paper | explorer | audit`. Sections carry `data-modes="paper"` etc.; `brief-part` sections (#s2, #s13) show only `[data-brief]` children in Brief. Hidden parts use height 0 (not `display:none`) so charts keep their width. No JS: everything shows.
- Router hash contract (canonical; other forms are rewritten): `#<mode>`; `#<mode>/<element-id>` (`#paper/s5-3`, `#audit/d-D12`); `#paper/<fig-id>?view=<view>` (default view omitted); `#explorer/<tab>` (revenue, spending, projects, provinces, debt, plan); `#explorer/<tab>/<node-slug>/...` (drill-down path of label slugs, e.g. `#explorer/projects/social-services`); `#explorer/<tab>/<block-id>` (`#explorer/revenue/dividends`). No hash = Brief. Legacy bare anchors (#s5, #fig-4, #whole, #plan, #explore-plan, #d-D12, #data ...) still work. Mode/rail/in-text clicks push history; view, tab and drill changes replace it. Router hooks: `KINA.onView(figId, view)`, `KINA.onTab(panelId)`, `KINA.onDrill(explorer)`; it calls `KINA.views[figId](view)`, `KINA.showTab(panelId)`, `Explorer.focusPath(slugs, KINA.slugify)`.
- Lazy-load hook pattern: bundles in `KINA.bundles` (`explore` → `site/explore-data.js`/`window.EXPLORE`, `checks` → `site/checks-data.js`/`window.CHECKS`). Code that needs one registers `KINA.whenData(name, fn)`; `KINA.need(name)` loads it (idempotent, returns a Promise; hooks run before it resolves). Router calls `need` on entering Explorer / Audit. `[data-lazy=name]` gets `data-state` loading|loaded|error. Up front: data.js, paper-data.js, checks-summary.js only (~420 KB + ~75 KB deferred).
- Colour tokens (WCAG 2.1 AA; same in `common.py`, `site.css` `:root`, `KINA.PAL`): fills ≥3:1 on white: resource `#e0601f` (was #f47230), other tax `#257de0`, interest `#ec4647`, projects `#009e7f` (was #00b894), running `#6a4ce2`, provinces ochre `#b7791f` (was yellow #f2a600, 2.05:1), grants `#008a17`, neutral `#8a8a8a` (was #9a9a9a). Text shades ≥4.5:1: `--resource-tax-text #b34a10`, `--other-tax-text #1f6fc9`, `--interest-text #c73a3b`, `--projects-text #007a62`, `--provinces-text #8f5d00`; `--accent` (links) now `#1f6fc9`. Variance: `--var-up #0f6b7a` ▲ / `--var-down #8b1e5b` ▼ (classes `.var-up`/`.var-down`; `tableView` column option `variance: true`), never interest red. Known exceptions: light tints `#f9a875` (resource dividends) and `#d9d9d9` (de-emphasis) sit below 3:1 but are always labelled; white in-bar labels in Figure 9 are below 4.5:1.
- Verified: build scripts + `check.py` (386: 378 ok, 8 noted, 0 fail; data outputs unchanged); headless Chromium at 1280 and 375 px: no console errors, no horizontal overflow in any mode, drawer works, all deep links restore on reload, Copy link copies canonical URLs, heavy bundles are not requested until their mode opens.
