# Architecture

Static repo. No server, no API, no database, no CI. Data flows one way:

```
Treasury PDFs (not committed)
  -> pdftotext -> raw/ (gitignored)
  -> scripts/extract_tables.py (large tables) + hand-typed values
  -> data/source/*.csv
  -> build_data.py      -> data/figures/fig1-4*.csv -> make_figures.py -> figures/*.png|svg
  -> check.py           -> data/checks.csv (fails run on FAIL)
  -> build_detail.py    -> data/figures/detail_*.csv, site/data.json + site/data.js (window.BUDGET)
                        -> make_detail_figures.py -> figures/detailed/
  -> build_site_data.py -> site/explore.json + site/explore-data.js (window.EXPLORE)
  -> build_paper_data.py -> data/figures/paper_*.csv (12), data/derived_figures.csv,
                            site/paper.json + site/paper-data.js (window.PAPER)
  -> build_datapackage.py -> datapackage.json (Frictionless Tabular Data Package: every CSV in data/source + data/figures,
                            fields + inferred types, row counts, bytes, sha256, licence, sources; validates itself)
  -> check.py (again)   -> site/checks-data.js (window.CHECKS: total, ok, noted, failed, rows), site/checks-summary.js
  -> index.html + site/*.js (D3) + site/site.css + site/print.css -> GitHub Pages (main, root)
CITATION.cff (hand-written, CFF 1.2.0) carries the same version as the page edition and datapackage.json (check.py).
```

## Data model
Every source row carries provenance: `doc`, `table`, `page` (and often `note`). Values in kina millions unless `unit` says otherwise.

Key source tables (`data/source/`):
| File | Columns (abridged) | From |
| --- | --- | --- |
| revenue_2027, expenditure_2027 | item, group, value_kina_m, doc, table, page, note | 2027 Vol 1 T6-T16, T7 |
| revenue_detail_2027 | level1, level2, level3, value_kina_m | Vol 1 |
| revenue_history | group, item, level, y2025_outcome, y2026_budget, y2026_supplementary, y2027_budget | Vol 1 |
| sector_2027 | sector, coe, gs, operational, gopng_capital, grants, loans, capital, total_kina_m | Vol 1 T22 |
| agency_2027 / agency_2025_2030 | sector, vote, agency, y2025_actual…y2030_projection, placement | Vol 2A T1 |
| economic_classification_2025_2030 | group, code, item, y2025…y2030, note | Vol 2 |
| fiscal_plan_13yr / fiscal_plan_full | budget, item/line, year, value(_kina_m), unit | 2026 and 2027 Vol 1 T1 (68 lines) |
| pip_economic | budget, item, value_kina_m | 2026/2027 Vol 3A T4 |
| pip_projects_2027_2031 | sector, vote, agency, pip, project, type, five_year_total, y2027…y2031, funding_named, objective, location, placement | Vol 3A/3B (514 lines) |
| partners_2027 | partner, grants, loans, counterpart, total_printed | Vol 1 T21 |
| provincial_grants_2027 | province + ~26 grant columns | Vol 1 Appendix 1 |
| population, population_provinces | 2024 census final figures (NSO, Table 1 p5) | |
| debt_stock, debt_financing, debt_risk, debt_service_2027 | instrument by year 2025-2032 | Vol 1, Vol 2D |
| dividends, arrears, tax_expenditures, tax_expenditure_items | by entity/year/tax | Vol 1 |

`placement` column: how a row with blank printed years was placed so totals reconcile (shown as ≈ on site).

Figure tables (`data/figures/`): fig1_budget_flows (source, target, value_kina_m, role, doc, table; `role` maps to palette), fig2_fiscal_plans (budget, year, status, mpt, tax_excl_mpt, debt, total_revenue, total_expenditure), fig3_per_person (category, kina_m, table, population_2024_census, kina_per_person), fig4_capital_budget (budget, category, value_kina_m, share, source), detail_revenue_tree / detail_spending_tree (parent, child, value_kina_m), detail_partners.

`data/checks.csv`: check, computed, published, gap, tolerance, status (ok/noted/FAIL), published_in, note.
`data/sources.csv`: id (2027-v1, 2027-v3a, 2026-v1, 2026-v3a, census-2024), year, document, tables_used, units, url, retrieved, note.

`site/search-index.json` / `search-index.js` (`window.SEARCH`): omni-search index and entity-profile data, built by `search_index()` in `build_site_data.py`; schema in that function's comment. `site/search.js` (Ctrl/Cmd+K modal) and `site/entity-drawer.js` (profiles, `KINA.openEntityDrawer(type, id)`) read it.

`data/derived_figures.csv`: id (D01-D39, P01-P03; retired ids are not reused), section, statement, value, unit, formula, inputs, sources, status. Built by `reg()` in `build_paper_data.py`. Text cites them as `<a class="d" href="#d-Dxx">`.
Paper tables (`data/figures/paper_*`): revenue_vintages, plan_revision, balances, outturn_2025, per_person_alternatives, capital_definitions, interest_burden, interest_sensitivity, debt_ratios, gross_financing, provinces, tax_expenditure_benchmarks.

## Site
- **Edition 2027.2 (discussion paper).** `index.html`: header metadata, side TOC (scrollspy), abstract, `#findings`, `#reading`, Sections `#s1`-`#s13` with figures `#fig-1`-`#fig-14` (each `.fig` has `.fig-title`, optional `.views[data-chart]` buttons with `data-view`/`data-note`, `figure.chart`, `.view-note`, notes, `.source`, `details` table, CSV link), `#explore` (Section 14), appendices `#app-a`-`#app-g` (`#checks-table`, `#checks-noted`, `#derived-table`, `#data`). Old anchors `#whole #plan #person #capital` kept as spans. Script order: d3, sankey, data.js, explore-data.js, paper-data.js, checks-data.js, site.js, explore.js, paper.js, story.js.
- `site/paper.js`: figures 2, 4, 5, 6, 8, 10-14 (`bars()` SVG helper, `tableView()`), registers chart setters in `KINA.charts` (revision, balances, debtratios), fills `[data-count]` from CHECKS, appendix tables, TOC scrollspy, opens `<details>` before print.
- `site/story.js`: `initViews()` drives every `.views` button group via `KINA.charts[name].set(view)`; Figures 1, 3, 7, 9 (former scrollies) are driven this way. Export title/source come from the `.fig`.
- `site/explore.js` exposes `KINA.kit` (lineChart, columns, legend, toggle, kshort, km, esc, onResize) for paper.js.
- `site/data.js` -> `window.BUDGET` keys: whole, revenue, spending, partners, perPerson, plans, capital.
- `site/explore-data.js` -> `window.EXPLORE` keys: plan, revenue_history, tax_expenditures, tax_expenditure_items, dividends, arrears, debt_stock, debt_financing, debt_risk, agencies, economic, pip, provinces, sector_funding.
- `site/explore.js`: chart kit (lineChart, columns, hbars, flow/explorer click-to-drill Sankeys, tooltips, legend, select/toggle) and chapters (planExplorer, dividends, taxExpenditures, partners, economic, projects, provinces, debt). Exposes `window.KINA` (showTip/hideTip).
- `site/site.js`: d3-sankey flow diagrams with click drill-down.
- `site/vendor/`: d3.v7.9.0.min.js, d3-sankey.v0.12.3.min.js + licences.

## Integrations
- GitHub Pages (branch `main`, `/`). Enabled.
- Planned: Zenodo GitHub integration (DOI per release), CITATION.cff.

## Release layer (edition 2027.3, phase 6)
- **Tok Pisin Brief.** Parked in `docs/parked/tok-pisin/` (not on the site); `check.py` still recomputes its numbers. Restore steps in DECISIONS.
- **Print.** `site/print.css` (`media="print"`) holds every print rule (moved out of site.css). The mode and language hiding rules in site.css are wrapped in `@media screen`, so print shows the Brief, the whole paper and appendices whatever the mode (explorer screen-only). `@page` A4 with margin boxes: edition (top left), print date (top right, injected by `paper.js` on `beforeprint`), canonical URL (bottom left), page X of Y (bottom right). `.print-stamp` (first page) repeats edition, date and URL. Figure cards, findings and callouts `break-inside: avoid`; trays and `<details>` open; controls, tooltips, search, drawer hidden; sortable-header and glossary buttons print as plain text.
- **Citation and package.** `CITATION.cff` (validated against the CFF 1.2.0 JSON schema); `datapackage.json` from `scripts/build_datapackage.py` (deterministic: no timestamps). check.py verifies the file list, headers, licences/sources and versions; the script itself verifies row counts (so adding MYEFO rows does not fail check.py before the package is rebuilt).
- **Static figures.** `scripts/common.py` sets `svg.hashsalt` and `metadata={"Date": None}` so SVGs are byte-stable, and `SOURCE_CREDIT` reads the check count from `data/checks.csv`.

## Site contracts (edition 2027.3)
- **Script order:** core, d3, data, paper-data, checks-summary, units-data, units, figure-card, site, explore, explorer-viz, paper, fiscal-tools, story, entity-drawer, search, glossary-tooltips, router (last).
- **Modes:** `body[data-mode]` = `brief | paper | explorer | audit`; sections carry `data-modes`. Hidden parts use height 0, not `display:none`, so charts keep their width.
- **Hashes (router.js):** `#<mode>`, `#<mode>/<element-id>`, `#paper/<fig>?view=<view>`, `#explorer/<tab>/<node-slug>/...`, `#entity/<agency|project|province|taxbreak>/<id>`; `?unit=real|gdp|per_capita` on any. Unknown hashes fall back to Brief. Old bare anchors still work.
- **Lazy data:** `KINA.need(name)` / `KINA.whenData(name, fn)` for the `explore`, `checks` and `search` bundles.
- **Units:** `KINA.units.convert/fmt/tick/label(…, {year, vintage, perPerson})`; returns null, never NaN, for years it cannot convert.
- **Figure cards:** one entry per figure in `FIGS` (figure-card.js): which checks to list, caveats, and `units` (`"amount"`, `"perPerson"`, or the reason it stays in its own units).
- **Profiles:** `KINA.openEntityDrawer(type, idOrName)`; set `explorer.entityOf` to make a drill-down's leaves open them.
- **Callouts:** `KINA.annotate(svg, [...])` draws inside the SVG so exports include them.
- **Outside numbers** live only in `data/source/external_context.csv`, each with a `verification_status`.
- **Colours:** fills reach 3:1 on white and text shades 4.5:1; keep `common.py`, `site.css` and `KINA.PAL` in step. `--var-up` / `--var-down` for changes, never interest red.
