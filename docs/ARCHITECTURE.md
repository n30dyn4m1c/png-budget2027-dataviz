# Architecture

Static repo. No server, no API, no database, no CI. Data flows one way:

```
Treasury PDFs (not committed)
  -> pdftotext -> raw/ (gitignored)
  -> scripts/extract_tables.py (large tables) + hand-typed values
  -> data/source/*.csv
  -> build_data.py      -> data/figures/fig1-4*.csv -> make_figures.py -> figures/*.png|svg
  -> check.py           -> data/checks.csv (fails run on FAIL)
  -> build_detail.py    -> data/figures/detail_*.csv, data/sankeymatic/*.txt, site/data.json + site/data.js (window.BUDGET)
                        -> make_detail_figures.py -> figures/detailed/
  -> build_site_data.py -> site/explore.json + site/explore-data.js (window.EXPLORE)
  -> index.html + site/*.js (D3) -> GitHub Pages (main, root)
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

## Site
- `index.html`: sections `#guess`, `#whole`, `#plan`, `#person`, `#capital`, `#explore` (tabs `explore-revenue|spending|projects|provinces|debt|plan`), `#data`, `#method`. Tabs deep-link via URL hash.
- `site/data.js` -> `window.BUDGET` keys: whole, revenue, spending, partners, perPerson, plans, capital.
- `site/explore-data.js` -> `window.EXPLORE` keys: plan, revenue_history, tax_expenditures, tax_expenditure_items, dividends, arrears, debt_stock, debt_financing, debt_risk, agencies, economic, pip, provinces, sector_funding.
- `site/story.js`: guess(), the four step-driven scrollies (initSteps), initTabs, exportSvg/savePng (adds title + source footer).
- `site/explore.js`: chart kit (lineChart, columns, hbars, flow/explorer click-to-drill Sankeys, tooltips, legend, select/toggle) and chapters (planExplorer, dividends, taxExpenditures, partners, economic, projects, provinces, debt). Exposes `window.KINA` (showTip/hideTip).
- `site/site.js`: d3-sankey flow diagrams with click drill-down.
- `site/vendor/`: d3.v7.9.0.min.js, d3-sankey.v0.12.3.min.js + licences.

## Integrations
- GitHub Pages (branch `main`, `/`). Enabled.
- Planned: Zenodo GitHub integration (DOI per release), CITATION.cff.
- SankeyMATIC: `.txt` files paste into https://sankeymatic.com/build/.
