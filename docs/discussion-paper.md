# Discussion-paper edition (2027.2): brief, design and implementation

This document records how the site was rebuilt from a scrollytelling piece into an interactive academic reference that meets the standard of a DevPolicy Discussion Paper. It has six parts, in the order the brief asked for. **The paper's full text is the live page itself (`index.html`).** This document sets out the strategy behind it, the design decisions and the checks, and gives a summary of each section so that a reviewer can judge it without a browser.

Status: review draft, 7 December 2026. All new derived figures (D01-D29) are **awaiting the author's spot-check**; see Part 4.4.

---

## 1. Revised conceptual outline and narrative strategy

### 1.1 Audience
The paper is written for people who use PNG's public finances in their work. That means officials in Treasury, Finance and National Planning; parliamentarians and their staff; development partners; researchers and students of Pacific public finance; journalists; and informed civil society. It assumes some familiarity with budgets, explains each term on first use, and collects the terms in a glossary (Appendix D).

### 1.2 Core analytical questions
| # | Question | Section |
|---|---|---|
| Q1 Revenue | Where does the 2027 money come from, how much depends on mining and petroleum, and how does the estimate compare with recent outcomes? | 4 |
| Q2 Plan | How did Treasury's 13-year fiscal plan change between the 2026 and 2027 Budgets, and which components account for the change? | 5 |
| Q3 Outcomes | When the budget met reality in 2025, which lines adjusted? | 6 |
| Q4 Spending | What does 2027 spending buy, by type, by sector and per person? How sensitive are those measures to definitions? What share of the "capital" budget creates assets? | 7, 8 |
| Q5 Debt | How heavy is the debt on different measures, and what does its projected decline assume? | 9 |
| Q6 Distribution | How are grants shared across provinces, and how much revenue is given up through tax breaks? | 10 |

### 1.3 Narrative strategy
- **Contribution.** The paper reads the Budget *as data*, and only within Treasury's own documents. It compares a plan with last year's plan, an estimate with its outcome, one table with another, and a headline number with the same number under a different reasonable definition. The paper credits the Big 4 commentaries and does not repeat their headlines: the surplus, debt-to-GDP, Papua LNG, rollover, sector shares, and interest beside health. It uses and positions against no other budget database.
- **Argument arc.** First, *what the headline says*: a K250m surplus and K33.4bn of revenue. Next, *what lies beneath it*: the revenue jump is resource-led, there is a non-resource primary deficit, the plan rests on a lower tax-ratio assumption, and in 2025 the adjustment fell on capital and the provinces. Then *how much depends on presentation* (Table 1 of the paper), followed by *limitations*. The paper ends with *implications for the Budget documents themselves* and *open questions*.
- **Voice.** "The Budget documents show…". There are no verdicts. Each finding is tagged by how robust it is to choices of definition (high, medium or low), and every derived number links to its formula.

### 1.4 Information architecture: three depths on one page
1. **Overview (5 minutes).** Header metadata (version, date, check count, AI disclosure), the abstract, six key findings with robustness tags and links to evidence, and a "How to read this paper" guide with conventions.
2. **Analysis (1 hour).** Sections 1-13. Each analytical section opens with an "In brief" box. The 14 figures are numbered and citable (`#fig-n`). Each figure has view buttons, a notes line, a source line with the table reference, a collapsed "Show the numbers" table and a CSV link.
3. **Reference.** Section 14 is the data explorer: six tabs, drill-down to every agency, project, tax break, province and debt instrument. Then come the appendices:
   - A: data lineage and every check, filterable
   - B: quirks in Treasury's documents
   - C: the register of derived figures
   - D: glossary
   - E: references
   - F: downloads
   - G: citation, version history and disclosure

A sticky side table of contents follows the reader. The old anchors (`#whole`, `#plan`, `#person`, `#capital`, `#explore-*`) still resolve, so earlier links keep working.

Why this architecture rather than scrollytelling: an academic reference has to be citable by section and figure, printable, and usable with a keyboard and screen reader. It also has to let the reader see all states of a chart. Scroll-driven steps fail on all of these. View buttons keep the interactivity and serve analysis instead (see Part 3).

---

## 2. Narrative: section summaries

The full text is in `index.html`. Bracketed IDs refer to the register in `data/derived_figures.csv`.

| § | Title | Argument in brief |
|---|---|---|
| — | Abstract and key findings | Four results and two presentational caveats (below). |
| 1 | Introduction and research questions | Why the Budget is hard to use as data; audience; Q1-Q6; contribution and scope. The paper does not forecast, judge value for money, or compare countries. |
| 2 | Background | The Budget volumes and what each contains; units and vintages; recent fiscal history from Table 1, with the deficit at 8.9% of GDP in 2020 and a surplus in 2027. Figure 1 shows the whole budget as a flow (the one Sankey). |
| 3 | Data and approach | Source CSVs with doc, table and page; automated checks; the derived-figure register; the four kinds of comparison; definitions (primary balance, non-resource primary balance, capital); what was not done. |
| 4 | Revenue | K33.4bn, 43.6% above the 2025 outcome [D04]. Resources supply K9.7bn or 28.9% [D01-D02]. Other tax grows with non-resource GDP (+23.8% against +23.4%); most of the step up is mining and petroleum tax, which more than doubles. The resource share moves 21.7%, 26.3%, 32.3% and 28.9% across four vintages [D03] (Figure 2). Donor grants are 99% in kind. |
| 5 | The 13-year plan, a year apart | The 2034 surplus fell by K16.9bn [D06]. The exact decomposition is −K11.2bn revenue (other tax −K7.9bn, dividends −K2.0bn) and +K5.7bn spending (capital +K4.7bn, interest +K1.5bn) [D07]. Projected GDP barely changes (−1.0%); the assumed ratio of other tax to non-resource GDP falls from 19.6% to 15.9% [D27]. Over 2027-34 the cumulative change is −K55.5bn [D08]: mining and petroleum tax +K5.1bn against resource dividends −K13.0bn [D09]. Resource reliance in 2034 is unchanged [D10]. The primary balance is +K4.3bn [D11], while the non-resource primary balance is −4.6% of non-resource GDP [D12] and stays near −3% to 2034 in the new plan (Figures 3-5). The plan's wage bill grows 68% while staffing targets rise 60-89% [D28]. |
| 6 | Budget meets outcome: 2025 | Revenue was 91.4% and spending 92.1% of the estimate printed a year earlier [D14]. Capital absorbed 78.6% of the shortfall [D15]. Provincial function grants were 49.9% paid and wages 100.7% (Figure 6). This is PEFA-style but uses a late estimate; the caveats are stated. |
| 7 | What the spending buys | About K3,252 a person on the 2024 census. On other definitions it is K2,859-K3,064 [D16]: without interest, "core cash" without the swap and in-kind grants, or with 2-3% population growth (Figures 7-8). Teacher salaries sit in Education (Table 22) or Provinces (Volume 2A); both are labelled. |
| 8 | The capital budget | About 47% of the K10.7bn PIP is recurrent-type spending in both years. Capital formation fell from 48.8% to 40.3%, but capital transfers rose from K470m to K1,349m. On a broad definition the asset-related share is 53.2% and then 52.9% [D17] (Figures 9-10). **This revises the earlier edition's "down from 49%" headline.** |
| 9 | Debt | Interest is 12.0% of revenue, against 13.7% in 2018 and 17.9% in 2020 [D18]. Debt is 59.8% of non-resource GDP and 209% of revenue [D19]. The Treasury-bill share rises from 19.0% to 42.5% [D20]. Gross borrowing is K21.6bn, or 12.4% of GDP [D21]. The projection assumes no stock-flow adjustment, although such adjustments totalled +K4.1bn over 2019-25 [D13]. If the interest rate stayed at its 2027 level, interest would be K5.9bn higher over 2028-34 [D22]. Each 1% fall in the kina adds K365m to debt [D23]. Volume 2A and Volume 1 interest projections disagree [D29] (Figures 11-12). |
| 10 | Provinces and tax breaks | Service-delivery grants per person have a median of K120 and range from K39 to K426. They are lower where own revenue is higher (Spearman −0.49) [D24-D25] (Figure 13). Tax expenditures are 32.0% of tax on Treasury's benchmark and 16.4% without GST zero-rating [D26]. GST tax expenditures (K3.79bn) exceed net GST collected (Figure 14). |
| 11 | Presentational choices, evaluated | Table 1 covers 13 choices, each with its alternative, its effect and a verdict (see Part 4.2). |
| 12 | Limitations and uncertainty | Budgets are plans; only two Budgets are covered; Treasury's own inconsistencies; transcription and placement; derived figures awaiting spot-check; definitions; what the Budget does not show; first-round sensitivities only. |
| 13 | Conclusions and implications | Table 2 gives an answer and a confidence level for each question. It also lists seven suggestions for how the Budget documents could be presented, offered for discussion, and five open questions. |
| 14 | Data explorer | The earlier explorer, unchanged apart from a GST zero-rating note. |

### Key findings (as on the page)
1. **The 2027 revenue estimate rests on a large jump, and on resources.** Revenue is 44% above the 2025 outcome, and 29% of it comes from resources. Robustness: high.
2. **Treasury's long-term plan was rewritten in a year.** The 2034 surplus fell from K19.3bn to K2.4bn. Two-thirds of the change is lower revenue, because the plan assumes a lower tax ratio. One-third is higher capital and interest spending. Robustness: high.
3. **A surplus on top, a deficit underneath.** There is a primary surplus of 2.4% of GDP but a non-resource primary deficit of 4.6% of non-resource GDP. Robustness: medium.
4. **In 2025, capital and the provinces took the cut.** Capital absorbed 79% of the shortfall; function grants were half paid; wages were paid in full. Robustness: medium.
5. **About half the "capital" budget is recurrent-type spending, and the reported fall in asset-building is mostly classification.** Robustness: high for the 47%, low for the fall.
6. **Debt is lighter in interest than often implied, but heavier in refinancing and in assumptions.** Robustness: medium.

---

## 3. Figure and interaction recommendations (implemented)

Principles:
- Every figure answers one question in the text.
- Views replace scroll steps.
- Every view's sentence is written out in the HTML (`data-note`).
- Every figure has its numbers in a table and a CSV.
- Colours are fixed by meaning.
- No new Sankeys: Figure 1 is the only one.

| Fig | Question | Form | Views | Status |
|---|---|---|---|---|
| 1 | Whole budget | Sankey (existing) | all, tax, interest, projects… | from scrolly |
| 2 | Revenue by source and vintage | Stacked columns, 4 vintages | — | new |
| 3 | Tax and debt in two plans | Lines (existing) | mpt, other, debt | from scrolly |
| 4 | What changed the 2034 balance | Diverging bars, exact decomposition | 2034, cumulative 2027-34 | new |
| 5 | Three balances | Lines, two plans | overall, primary, non-resource primary | new |
| 6 | 2025 outcome vs estimate | Bars around 100% | — | new |
| 7 | Spending per person by area | Bars (existing) | total, interest… | from scrolly |
| 8 | Per person, five definitions | Bars with reference line | — | new |
| 9 | What the PIP pays for | Stacked bars (existing) | assets, running, split… | from scrolly |
| 10 | Capital under three definitions | Grouped bars | — | new |
| 11 | Interest burden 2018-2034 | Lines, plus a sensitivity table | — | new |
| 12 | Debt measures and maturity | Lines | measures, maturity | new |
| 13 | Provinces | Log-x scatter, area = population, hover | — | new |
| 14 | Tax expenditures, two benchmarks | Bars | — | new |

Interaction rules:
- View buttons use `aria-pressed`.
- The note under the chart updates in a live region.
- "Show the numbers" `<details>` blocks open automatically before printing.
- Save image produces a PNG at 2x or an SVG. The export carries the figure title, the active view, the source line and a footer with the live check count.
- Hover tooltips are never the only way to read a value.
- At widths under 760px the side table of contents hides and labels truncate.

Not done (deferred, recommended):
- a real-terms series, which needs a price index and waits for the backfill
- an "outcome against original budget" chart for each year, after the 2020-2026 backfill
- `prefers-reduced-motion` handling for the Sankey transitions
- a full accessibility audit with a screen reader

---

## 4. Methodological appendix notes

### 4.1 Definitions (as used)
- **Primary balance** = Table 1 balance + interest.
- **Non-resource primary balance** = primary balance − (mining and petroleum tax + mining, petroleum and gas dividends). It is expressed as a share of non-resource GDP from Table 1. This resource definition is a lower bound: royalties and resource-related GST and income tax cannot be separated in the tables.
- **Plan revision** = 2027 plan − 2026 plan, line by line from each Table 1. The components add exactly to the change in the balance, and this is checked for every year. In 2027 the K785.0m tax-debt swap is outside Table 1's spending lines, so it appears as its own row.
- **Outturn ratio** = 2025 outcome (2027 Budget) ÷ 2025 estimate (2026 Budget, Supplementary vintage where printed). This is PEFA-style, but the estimate is a late one, so the ratios flatter forecasting accuracy.
- **Capital definitions:**
  - narrow: capital formation
  - broad: plus capital transfers and existing assets
  - recurrent-type: goods and services, current transfers and wages (Vol 3A T4)
- **Per person** = spending ÷ 10,185,363 (2024 Census). The population-growth alternatives grow that count at 2% and 3% a year for three years. These rates are assumptions, not NSO projections.
- **Interest sensitivity** = for 2028-34, the previous year's debt multiplied by the 2027 implied rate (2027 interest ÷ end-2026 debt, 6.05%), minus Treasury's interest. This is first-round only.
- **FX sensitivity** = 1% × the external debt stock at end-2027. It is illustrative.
- **Provinces** cover 20 provinces; NCD and Bougainville are excluded because they are funded under different arrangements. Grants per person use the 2024 census count by province. The correlation is Spearman's rank correlation.
- **Tax-expenditure benchmark**: Treasury's, which treats GST zero-rating as a tax expenditure. The alternative excludes zero-rating. No year-on-year claims are made, because the series is revised between Budgets.

### 4.2 Presentational choices: verdicts (paper Table 1)
| Choice | Verdict |
|---|---|
| Interest | Keep it as spending. |
| Loan principal | Keep it out of the flows (GFS 2014), and report gross financing next to it. |
| Tax swap | Keep it in both revenue and spending, flagged. |
| In-kind grants | Keep them in both. A "core cash" alternative is shown. |
| Sector classification | Keep both classifications, labelled. |
| Population base | Keep the census count; show the growth range. |
| Vintage | One vintage per figure; never compute growth across the Table 1 seam. |
| Nominal kina | Partly changed: ratios to GDP are now shown. |
| Capital | **Changed: both definitions are reported.** |
| Resource revenue | Keep, as a lower bound. |
| Debt denominator | **Changed: all three are shown.** |
| Tax-expenditure benchmark | Both are shown. |
| Budgets vs outcomes | Budgeted figures are labelled as such. |

### 4.3 Checks
`scripts/check.py`: **386 checks: 378 ok, 8 noted, 0 failed**. 99 of them are new for the paper. The new checks are:
- Table 1 revenue and spending identities, every year, both plans
- debt change = −balance for 2028-34
- the revision components sum to the change in the balance
- the vintages sum to their totals
- the capital shares sum to 100%
- Table 34 net borrowing = −K250m
- Table 34 repayments = vote 299 principal
- the provincial resources identity
- headline per person
- the GST tax-expenditure items sum to K3,793.1m

The 8 noted checks are gaps in Treasury's own tables:
- 2021 balance (both plans)
- Appendix 1 NCD and Bougainville totals (3 checks)
- 2027-plan spending lines for 2024 (−81), 2025 (+8) and 2027 (−785, the swap)

No tolerance was loosened to make a check pass. The site reads these counts from `site/checks-data.js`.

### 4.4 Derived figures needing the author's spot-check
All entries D01-D29 in `data/derived_figures.csv` (Appendix C on the site) have the status `new: awaiting author spot-check`. Check these first:
- **D17**: the broad capital share is 53.2% and 52.9%. It revises the earlier headline "40%, down from 49%".
- **D10**: the resource share in 2034 is 21.1% (2026 plan) against 21.5% (2027 plan), about the same. It qualifies "leans more on resources".
- **D12**: the non-resource primary balance is −4.6% of non-resource GDP.
- **D15**: capital took 78.6% of the 2025 shortfall.
- **D24 and D25**: provincial per-person figures and Spearman −0.49.
- **D26**: tax expenditures are 32.0% or 16.4% of tax.
- **D29**: the gap between Vol 2A and Vol 1 interest.

When a figure is checked, set its status in `reg(...)` in `scripts/build_paper_data.py` to `checked <date>` and rebuild.

### 4.5 Assumptions
- Treasury's Table 1 is the authoritative vintage for each plan. Tables 8 and 33 are noted where they differ.
- Population growth of 2-3% a year is used only for the sensitivity.
- The 2027 implied interest rate is 2027 interest ÷ end-2026 debt (Table 1).
- The resource-revenue definition is limited to separately printed lines.
- Placement of blank-year rows (marked ≈) affects only the years of individual lines, never the totals.

### 4.6 Remaining uncertainties and open questions
- Why did Treasury lower the assumed tax ratio? This is the biggest unexplained driver of the plan revision.
- Is the shift from capital formation to capital transfers about delivery through other bodies, or reclassification?
- What interest-rate path does Table 1 use, and why does Volume 2A differ?
- How much of each province's function grant was paid, and with what effect?
- What tax-expenditure benchmark do the Internal Revenue Commission and Customs use, and why did company tax expenditures nearly triple in 2025?
- Will the findings hold across 2020-2026? Only the backfill can tell.

---

## 5. Implementation (done in this branch)

| File | Change |
|---|---|
| `scripts/build_paper_data.py` | **New.** Builds 12 `data/figures/paper_*.csv`, `data/derived_figures.csv` (the register, via `reg()`), and `site/paper.json` and `paper-data.js` (`window.PAPER`). |
| `scripts/check.py` | `paper_checks()` (99 checks); 3 new noted gaps in KNOWN; writes `site/checks-data.js` (`window.CHECKS`). |
| `index.html` | Rewritten as the paper: metadata (Open Graph, citation_* tags), side table of contents, abstract, findings, Sections 1-14, Appendices A-G. Explorer and downloads kept. |
| `site/paper.js` | **New.** Paper figures 2, 4-6, 8, 10-14; `bars()` and `tableView()`; appendix tables; check counts; table-of-contents scrollspy; print handling. |
| `site/story.js` | The scroll-step logic now drives `initViews()` view buttons; the guess game is removed; the export takes its title and source from the figure and the check count from CHECKS. |
| `site/explore.js`, `site/site.js` | Expose `KINA.kit` (chart helpers) and `KINA.charts` (view setters). |
| `site/site.css` | Paper layout, findings, callouts, figure blocks, tables, glossary, print styles, breakpoints at 1000px and 760px. |
| `scripts/common.py` | `SOURCE_CREDIT` now uses the agreed AI wording; post figures were regenerated. |
| Docs | CLAUDE.md, README, STATUS, DECISIONS, ARCHITECTURE and REFERENCE updated; this file added. |

Rebuild: run `build_data`, `check`, `make_figures`, `build_detail`, `make_detail_figures`, `build_site_data`, `build_paper_data`, then `check` again. The output is reproducible from a clean checkout.

Verified in headless Chromium at 1400px and 390px:
- all 14 figures render
- every view button switches its figure and note
- all appendix tables fill: 386 check rows, 8 noted rows and 32 register rows
- the explorer tabs work
- no console errors

### Before publication (author)
1. Spot-check D01-D29 (Part 4.4).
2. Fill in the byline (header and Appendix G).
3. Add a DOI on release (Zenodo).
4. Add links to the PwC, KPMG and Deloitte commentaries.
5. **Verify the Appendix E references.** Check the authors, titles and years of the IMF (2012, 2013, 2014), Baunsgaard et al. (2012), OECD (2010) and PEFA (2016) works against the originals. They were written from memory and have not been fetched.
6. Ask one PNG public-finance reader to review the paper.
7. Before posting, align the post figure `post2_fig2_capital_budget` (title "Less than half of the capital budget builds assets") with D17.
8. Tag a release, `v2027.2`.

---

## 6. Self-check against the success criteria

| Criterion | Met? | Evidence |
|---|---|---|
| Clear research questions | Yes | §1.1 Q1-Q6; each answered in Table 2 with a confidence level |
| Structured argument, dense narrative | Yes | Background → method → 7 analytical sections → choices → limitations → conclusions; "In brief" boxes |
| Several depths (overview → analysis → data) | Yes | Abstract and findings; Sections 1-13; explorer, appendices and CSVs |
| Every number traceable | Yes | Source tags (V1 T11) on figures and in the text; D-links to the register with formula, inputs and sources; 91 in-text derived references |
| Checks preserved or strengthened | Yes | 287 → 386; 0 failed; noted gaps disclosed; tolerances unchanged |
| Interactivity serves analysis | Yes | Views show the alternatives the text discusses (cumulative against 2034, three balances, debt denominators); tables beside every chart |
| Self-contained, clean, accessible | Mostly | No external requests and no build step; keyboard-usable buttons with aria-pressed; print styles. Outstanding: screen-reader audit and reduced motion |
| Presentational choices surfaced | Yes | §11, Table 1 (13 choices), notes on each figure |
| Gaps a paper would cover | Yes | Primary and non-resource balances, outturn, gross financing, sensitivities, provinces, tax-expenditure benchmark, inter-table inconsistencies |
| Assumptions, uncertainties, open questions | Yes | §12, §13.3, Part 4.5-4.6 |
| Project rules (CLAUDE.md) | Yes | No new Sankeys; fixed colours; Big 4 credited and not repeated as headlines; no ANU database; AI disclosed everywhere; new figures flagged for spot-check; no PDFs committed |
