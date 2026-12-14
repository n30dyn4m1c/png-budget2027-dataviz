# PNG 2027 National Budget: figures and open data

An interactive discussion paper, open data and code on Papua New Guinea's 2027 National Budget (with the 2026 Budget as comparison), plus figures for DevPolicy Blog posts. Every number in the figures comes from the PNG Treasury's published Budget documents. Each one is typed into a CSV with its table and page, and a script checks it against the totals Treasury prints.

AI helped extract the tables; every figure is checked against Treasury's tables (535 checks). See [How this was made](#how-this-was-made).

## 👉 Main page: https://n30dyn4m1c.github.io/png-budget2027-dataviz/

Everything is on one page (`index.html`), written as an interactive discussion paper (edition 2027.2, review draft) that can be read at three depths: an abstract and six key findings with robustness labels; Sections 1-13 (research questions, background, method, revenue, the 13-year plan a year apart, the 2025 budget against its outcome, spending and per person, the capital budget, debt, provinces and tax breaks, presentational choices, limitations, conclusions) with 14 interactive figures, each with views, a "Show the numbers" table, notes, sources and a CSV link; and a reference layer of the data explorer and appendices (every check, Treasury's inconsistencies, a register of every derived figure with its formula, glossary, references, downloads and citation). The figures are listed in [docs/discussion-paper.md](docs/discussion-paper.md). Section 14, the data explorer, has tabs for revenue, spending, projects, provinces, debt and the 13-year plan, each as clickable flow diagrams that go down to every line Treasury prints. Every chart is interactive and has a "Save image" button (PNG at 2x or SVG, with title and source line) for use in the posts. Full tables are CSV downloads.

| Chapter | What you can explore | Data |
| --- | --- | --- |
| Revenue | Flow drill-down from the total to each tax; dividends by state holding company; tax breaks as a flow (tax given up → kind of break) and a drill-down to all 30 reported tax breaks; development partners as a flow into the development budget | [revenue_history](data/source/revenue_history.csv), [dividends](data/source/dividends.csv), [tax_expenditures](data/source/tax_expenditures.csv), [tax_expenditure_items](data/source/tax_expenditure_items.csv) |
| Spending | Flow drill-down by sector and agency; spending by economic type drilled down to each item; spending per person | [agency_2025_2030](data/source/agency_2025_2030.csv), [economic_classification_2025_2030](data/source/economic_classification_2025_2030.csv), [arrears](data/source/arrears.csv) |
| Projects | Who pays (government, donor grants, loans) flowing to each sector; drill-down from sector to agency to each of the 514 project lines, with objective and location on hover | [pip_projects_2027_2031](data/source/pip_projects_2027_2031.csv) |
| Provinces | Drill-down from all provinces to each province and what its grants are made of; budget per person (2024 census) | [provincial_grants_2027](data/source/provincial_grants_2027.csv), [population_provinces](data/source/population_provinces.csv) |
| Debt | Debt at end-2027 flowing from each instrument to domestic and external; how 2027 loan repayments are paid for; debt mix 2025 to 2032 | [debt_stock](data/source/debt_stock.csv), [debt_financing](data/source/debt_financing.csv), [debt_risk](data/source/debt_risk.csv) |
| Long-term plan | Any of the 68 lines of Treasury's 13-year plan, this year's against last year's | [fiscal_plan_full](data/source/fiscal_plan_full.csv) |

## The figures

| Post | Figure | What it shows | Data | Image |
| --- | --- | --- | --- | --- |
| 1 | 1 | The whole 2027 Budget on one page: K33.4bn of revenue flowing to K33.1bn of spending and a K250m surplus | [fig1_budget_flows.csv](data/figures/fig1_budget_flows.csv) | [PNG](figures/post1_fig1_budget_flows.png) · [SVG](figures/post1_fig1_budget_flows.svg) |
| 1 | 2 | Treasury's 13-year plan, this year against last year: tax other than mining and petroleum is K7.9bn lower by 2034, and debt in 2034 goes from fully repaid to K56.0bn | [fig2_fiscal_plans.csv](data/figures/fig2_fiscal_plans.csv) | [PNG](figures/post1_fig2_fiscal_plans.png) · [SVG](figures/post1_fig2_fiscal_plans.svg) |
| 2 | 1 | About K3,250 of spending per person, by area, with interest beside health and education | [fig3_per_person.csv](data/figures/fig3_per_person.csv) | [PNG](figures/post2_fig1_per_person.png) · [SVG](figures/post2_fig1_per_person.svg) |
| 2 | 2 | Less than half of the K10.7bn "capital" budget builds assets: 40% in 2027, down from 49% in 2026 | [fig4_capital_budget.csv](data/figures/fig4_capital_budget.csv) | [PNG](figures/post2_fig2_capital_budget.png) · [SVG](figures/post2_fig2_capital_budget.svg) |

Each figure comes as a 1,000 px PNG (DevPolicy's width), a 2,000 px PNG (`@2x`, for sharp screens) and an SVG.

![The whole 2027 Budget on one page](figures/post1_fig1_budget_flows.png)

## The full detail (website and `figures/detailed/`)

The website goes further than the posts, in the spirit of the 2020 PNG Data Insights Sankeys: every revenue line and every agency's budget, with values on every label. You can click from the total down to individual taxes, and from total spending down to sectors and agencies. Each interactive chart has a static version for print and for readers without JavaScript.

| Chart | Static image | Data | SankeyMATIC |
| --- | --- | --- | --- |
| Revenue, from the total down to individual taxes | [PNG](figures/detailed/detail_revenue.png) | [CSV](data/figures/detail_revenue_tree.csv) | [txt](data/sankeymatic/detail_revenue.txt) |
| Spending by sector | [PNG](figures/detailed/detail_spending_by_sector.png) | [CSV](data/figures/detail_spending_tree.csv) | [txt](data/sankeymatic/detail_spending_by_sector.txt) |
| Administration by agency | [PNG](figures/detailed/detail_spending_administration.png) | as above | [txt](data/sankeymatic/detail_spending_administration.txt) |
| Provinces by provincial government | [PNG](figures/detailed/detail_spending_provinces.png) | as above | [txt](data/sankeymatic/detail_spending_provinces.txt) |
| Social services by agency | [PNG](figures/detailed/detail_spending_social_services.png) | as above | [txt](data/sankeymatic/detail_spending_social_services.txt) |
| Interest on debt | [PNG](figures/detailed/detail_spending_interest_on_debt.png) | as above | [txt](data/sankeymatic/detail_spending_interest_on_debt.txt) |
| Infrastructure by agency | [PNG](figures/detailed/detail_spending_infrastructure.png) | as above | [txt](data/sankeymatic/detail_spending_infrastructure.txt) |
| Law and order by agency | [PNG](figures/detailed/detail_spending_law_and_order.png) | as above | [txt](data/sankeymatic/detail_spending_law_and_order.txt) |
| Economic by agency | [PNG](figures/detailed/detail_spending_economic.png) | as above | [txt](data/sankeymatic/detail_spending_economic.txt) |
| Grants, loans and counterpart funds by partner | [PNG](figures/detailed/detail_partners.png) | [CSV](data/figures/detail_partners.csv) | |

What changed from the 2020 approach:

- **Debt no longer swamps the picture.** In 2020, "Public Debt Charges" sat inside the Administrative sector and dwarfed everything else. Here interest (K4,002.8m) is its own branch, and repaying loans (K21,827.2m, mostly Treasury bills rolled over) is left out and stated in each note.
- **Each colour means the same thing in every chart**, and every chart carries its source table and a plain-language note.
- **Every flow is reconciled** to Treasury's printed totals (see Checks below).

The spending drill-downs use Volume 2A, Table 1, which groups agencies into six sectors and counts teacher salaries under Provinces. The posts use Volume 1, Table 22, which puts them in Education. Both are Treasury's own tables; the notes say which is used.

**SankeyMATIC files.** Each `.txt` file in [data/sankeymatic/](data/sankeymatic/) can be pasted into [SankeyMATIC](https://sankeymatic.com/build/) to restyle a diagram there.

## Every number and where it comes from

| Number used | Value | Where it is printed |
| --- | --- | --- |
| Total revenue and grants, 2027 | K33,373.2m | 2027 Vol 1, Table 6 |
| Total spending, 2027 | K33,123.2m | 2027 Vol 1, Table 7 |
| Surplus, 2027 | K250.0m | 2027 Vol 1, Tables 7 and 8 |
| Mining and petroleum tax, 2027 | K8,153.1m | 2027 Vol 1, Table 11 |
| Interest on debt, 2027 | K4,003.0m (Table 7); K4,002.8m (Table 22) | 2027 Vol 1 |
| Loan principal repaid, 2027 (not shown, see Figure 1 note) | about K21.8bn | 2027 Vol 2D, vote 299 |
| Tax other than mining and petroleum, 2034 | K43.0bn (2026 plan); K35.1bn (2027 plan) | 2026 and 2027 Vol 1, Table 1 |
| Debt, 2034 | minus K3.3bn (2026 plan); K56.0bn (2027 plan) | 2026 and 2027 Vol 1, Table 1 |
| Education, health spending, 2027 | K4,688.7m; K3,434.9m | 2027 Vol 1, Table 22 |
| Population | 10,185,363 | 2024 Census final figures |
| Spending per person | about K3,252 (education K460, health K337, interest K393) | calculated |
| Capital formation share of the Public Investment Program | 49% (K5,307.8m of K10,866.0m) in 2026; 40% (K4,322.3m of K10,715.9m) in 2027 | 2026 and 2027 Vol 3A, Table 4 |

The full list of source documents is in [data/sources.csv](data/sources.csv).

## How the figures treat debt, swaps and grants

These choices follow Treasury's own presentation in Volume 1, Table 7. They are also explained in plain words in each figure's note.

- **Interest is spending; repaying loans is not.** Interest (K4.0bn) is an expense, so it is shown as spending. Repaying the loans themselves (about K21.8bn in 2027, mostly short-term Treasury bills refinanced with new ones) is borrowing and repaying, so it is left out. This is why Figure 1 does not use the K52.8bn total in the appropriation tables.
- **Loan-funded projects are spending; the loans are not income.** Treasury counts K1.2bn of loan-funded projects as spending, and the loans that pay for them as financing.
- **The K785m tax swap is on both sides.** It is counted in tax revenue and again as spending (the "liabilities to tax debt swap" in Table 7), so it does not change the surplus.
- **Donor grants are almost all in kind.** Of the K2.0bn, K1,968.9m (99%) is goods and services provided by partners, counted as both revenue and project spending (Vol 1, Table 16).
- **Teacher salaries are in Education,** as in Treasury's sector table (Vol 1, Table 22), although Volume 2D routes them through provincial grants.
- **Per-person figures use the 2024 census count.** The 2027 population will be somewhat larger, so per-person figures are slightly high.
- **Debt for 2026** in Figure 2 is the Table 1 figure (K66.2bn). Table 8 of the same volume gives K70.1bn after the Supplementary Budget. Both are noted on the figure.

## Checks

`scripts/check.py` runs 535 checks and writes the results to [data/checks.csv](data/checks.csv). For example: the revenue lines add up to Treasury's totals; revenue minus spending equals the K250m surplus; both sides of Figure 1 balance; Table 22 plus the transfers it leaves out equals total spending; and the capital budget categories add up to the Volume 3A total. Gaps under K1m are rounding in Treasury's own tables.

Two checks are marked "noted" rather than "ok". They are gaps in Treasury's printed tables, not in this data: in Table 1 of both Budgets, 2021 revenue minus spending does not equal the 2021 balance (a K226m difference). That year is not used in any figure.

Other things the checks and notes record: in Volume 1, Table 21 the partner rows add up to less than the printed totals (by K58.9m of grants, K248.4m of loans and K122.0m of counterpart funds), so the partner chart shows the difference as "Not assigned to a partner". In Volume 2A, Table 1, fourteen agency rows leave some years blank, so the 2027 column for those rows was identified by reconciling each sector to its printed total; they are flagged in `data/source/agency_2027.csv`.

For the explorer tables the checks confirm, among other things, that all 178 agencies add up to their sector in every year from 2025 to 2030; the economic items add up to their groups; all 514 projects add up to Treasury's sector totals in every year; the revenue lines, tax breaks, dividends, arrears and debt tables add up to their printed totals; and the province populations add up to the census total. Three more checks are "noted": Appendix 1's printed totals for provincial grants leave out NCD's K3.8m town services grant in one place and count it as personnel in another, and leave Bougainville's K156.0m out of total recurrent grants.

The discussion paper adds 99 checks: Table 1's revenue and spending lines add to its totals in every year of both plans; projected debt changes equal minus the balance; the plan-revision components add to the change in the balance; the capital-definition shares add to 100%; Table 34's borrowing and repayments agree with vote 299; and others. Three of these are "noted": the 2027 Budget's Table 1 spending lines leave out the K785.0m tax-debt swap in 2027 and differ from the total by K81m (2024) and K8m (2025).

Edition 2027.3 adds checks for the search index, the unit switcher, the explorer charts and, in phase 5, the fiscal tools: the appropriation bridge adds exactly from Volume 2A's K52,844.3m to Volume 1's K33,123.2m; the stress-tester's baseline reproduces the printed K250.0m balance and 40.0% debt-to-GDP, and its presets are recomputed; Table 23's arrears add to their totals; the tax receipt's shares add to 100% of Table 22.

**Blank years.** Some printed rows leave years blank, and a text copy of a PDF cannot show which years are blank. `scripts/extract_tables.py` places those numbers so that every agency and sector adds up to Treasury's totals, and writes how each row was placed in a `placement` column. On the site such rows are marked ≈. Five-year project totals and 2027 sector totals are exact.

Separately, every transcribed value was checked against a text copy of the Budget volumes to confirm that it appears there.

## Budget vs reality: adding MYEFO and Final Budget Outcome figures

The site is ready for the rest of the fiscal cycle. Treasury's Mid-Year Economic and Fiscal Outlook (MYEFO) and Final Budget Outcome (FBO) show how a Budget turned out. When you have those documents, type their numbers into [`data/source/actuals_history.csv`](data/source/actuals_history.csv) and rebuild. The overlays switch on by themselves; no HTML or JavaScript needs to change.

The file ships empty (header only). One row per year and Table 1 line:

| column | what goes in it |
|---|---|
| `year` | the fiscal year the numbers are for, e.g. `2027` |
| `line` | the Table 1 line name exactly as in `data/source/fiscal_plan_full.csv`, e.g. `Total Revenue`, `Total Expenditure`, `BUDGET BALANCE (Deficit to Surplus)`, `MPT`, `Debt (peak in 2026)` (check.py fails on any other name) |
| `budget`, `supplementary` | the original and supplementary Budget figures (kina millions), optional |
| `myefo`, `fbo` | the MYEFO and Final Budget Outcome figures (kina millions, or per cent for per-cent lines) |
| `unit` | `kina_m` or `percent` |
| `doc_budget`, `doc_myefo`, `doc_fbo`, `table`, `page` | where each number was typed from |
| `verification_status` | `needs_author_verification` until checked, then `verified_by_author` |
| `notes` | anything a reader should know |

You can also add wide columns named `myefo_2027` and `fbo_2027` (any year works: `myefo_YYYY`, `fbo_YYYY`) to a row instead of filling `myefo`/`fbo`; `build_paper_data.py` folds them into the long form and merges rows for the same year and line.

Then run:

```bash
python scripts/build_paper_data.py   # writes data/figures/paper_budget_vs_reality.csv and PAPER.tools.reality
python scripts/check.py              # checks the columns, the line names and the row count
```

What switches on: hollow (MYEFO) and filled (FBO) dots on the matching charts of the explorer's 13-year plan grid, with legend entries; MYEFO and FBO bars for the 2027 budget balance in the stress-tester (Section 5.4); and a "Budget vs reality: on" line in Appendix F. With no rows, nothing is drawn and Appendix F says it is waiting for data.

## Reproduce the figures

You need Python 3.11 or later.

```bash
pip install -r requirements.txt
python scripts/build_data.py     # source tables -> one CSV per figure
python scripts/check.py          # reconciliation checks; stops if any fails
python scripts/make_figures.py   # draws figures/*.png and *.svg
python scripts/build_detail.py   # drill-down data, SankeyMATIC files, site/data.js
python scripts/make_detail_figures.py   # static drill-downs in figures/detailed/
python scripts/build_site_data.py       # explorer chapters' data, site/explore-data.js
python scripts/build_paper_data.py      # the paper's analysis: data/figures/paper_*.csv, data/derived_figures.csv, site/paper-data.js
python scripts/check.py                 # again, so site/checks-data.js covers the paper's checks
```

`scripts/extract_tables.py` re-extracts the larger tables (agencies, economic classification, projects, the 13-year plan and the provincial grants) from text copies of the Budget volumes placed in `raw/`, which is not committed. Make those copies with `pdftotext` (one file per volume, named as in the script). The CSVs it writes are committed, so you only need it to re-check the extraction.

To preview the website, open `index.html` in a browser, or run `python -m http.server` and visit http://localhost:8000. It needs no build step: D3 and d3-sankey are included in `site/vendor/`.

### Publishing the website with GitHub Pages

In the repository on GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save.** The site appears at https://n30dyn4m1c.github.io/png-budget2027-dataviz/ a minute or two later.

The charts use the Inter font if it is installed and fall back to DejaVu Sans otherwise.

### Repository layout

```
index.html       the website (interactive discussion paper, explorer, appendices)
site/            stylesheet, site.js (flow diagrams), story.js (Figures 1/3/7/9, Save image), paper.js (paper figures and appendices), explore.js (explorer chapters), their data, vendored D3
data/
  source/        values typed from the Budget volumes, with document, table and page
  figures/       exactly what each figure draws (built by the scripts)
  sankeymatic/   every flow diagram as SankeyMATIC text
  checks.csv     reconciliation results
  derived_figures.csv  every figure the author calculated: formula, inputs, sources, spot-check status
  sources.csv    the documents used, with links
scripts/
  common.py              paths, palette and chart style
  build_data.py          the four post figures' data
  build_detail.py        drill-down data, SankeyMATIC files, site/data.js
  extract_tables.py      the larger tables, from text copies of the Budget volumes
  build_site_data.py     the explorer chapters' data, site/explore-data.js
  build_paper_data.py    the discussion paper's analysis and derived-figure register
  check.py               reconciliation checks
  make_figures.py        the four post figures
  make_detail_figures.py the static drill-downs
figures/         the post figures; figures/detailed/ the drill-downs
```

The Budget PDFs are not included. Download them from the [PNG Treasury website](https://www.treasury.gov.pg/).

### Colours

Each colour means the same thing in every figure: orange for mining and petroleum tax, blue for other tax, red for interest, aqua for projects and building assets, violet for running costs, yellow for provinces and transfers, green for donor grants and grey for everything else. The hues were checked for colour-blind separation, and every coloured mark also carries a text label.

## How this was made

The author used Claude, an AI model made by Anthropic, to help extract and analyse figures from the 2026 and 2027 PNG Budget documents and to prepare the charts. Every figure was reconciled against the published Treasury tables, and the data, code and checks are in this repository so anyone can check them. The analysis and conclusions are the author's own. Corrections are welcome as issues or pull requests.

## Licence

Code: MIT. Data and figures: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [LICENSE](LICENSE). D3 and d3-sankey (in `site/vendor/`) keep their own licences, included beside them.

Suggested credit: *Data: n30dyn4m1c/png-budget2027-dataviz, compiled from PNG Treasury 2026 and 2027 National Budget documents (CC BY 4.0).*
