# Checklist for Human

This file lists things only you can do: decisions, accounts, people, and checking numbers against the Budget PDFs yourself. Claude cannot open the PDFs, sign in to your accounts or speak for you. Tick items off as you go (`- [x]`). Last updated: 14 December 2026.

Items are in order of priority. Section A must be done before the discussion paper (PR #5) is merged or shared.

---

## A. Before merging PR #5 or sharing the paper

### A1. Spot-check the derived figures (most important)
These are numbers Claude calculated from Treasury's tables. Treasury does not print them. For each one:
1. Find the inputs in the PDF table named.
2. Redo the sum with a calculator, or ask Grok.
3. If it is right, change its status in `scripts/build_paper_data.py` (the `reg("Dxx", ...)` line) from `new: awaiting author spot-check` to `checked <date>`, then rebuild (see Section F).

The same list, with formulas, is in Appendix C of the site and in `data/derived_figures.csv`.

**Check these first.** They change what the earlier site said, or they are headline findings.

- [ ] **D17 Capital budget, broad definition.** 2026: 53.2%; 2027: 52.9%. The narrow definition (capital formation only) gives 48.8% and 40.3%. Capital transfers rose from K470.0m to K1,349.0m. *Source: 2026 and 2027 Vol 3A, Table 4.* Check that "capital transfers" and "acquisition of existing assets" are the rows used, and that they add to the PIP total.
- [ ] **D10 Resource share of revenue in 2034.** 2026 plan: 21.1%; 2027 plan: 21.5%. Resource revenue = (mining and petroleum tax + resource dividends) ÷ total revenue, 2034 column. *Source: 2026 and 2027 Vol 1, Table 1.*
- [ ] **D12 Non-resource primary balance, 2027.** 250 + 4,003 − 8,153 − 1,500 = **−K5,400m**, which is −4.6% of non-resource GDP (K116,819m). In 2034 it is +3.0% in the 2026 plan and −3.0% in the 2027 plan. *Source: 2027 Vol 1, Table 1.*
- [ ] **D06–D07 Change in the planned 2034 balance.**
  - Total: 2,377 − 19,276 = **−K16,899m**.
  - Revenue: −11,168, made up of other tax −7,925 and resource dividends −2,023.
  - Spending: +5,730, made up of capital +4,727 and interest +1,485.
  - *Source: 2026 and 2027 Vol 1, Table 1, 2034 column.*
- [ ] **D27 Other tax as a share of non-resource GDP, 2034.** 2026 plan: 19.6%; 2027 plan: 15.9%. GDP in 2034 changes only −1.0% (283,472 to 280,594). *Source: Vol 1, Table 1, both Budgets.*
- [ ] **D15 2025 spending shortfall.** Capital absorbed −1,763 of −2,242, which is **78.6%**. Provincial function grants were 49.9% paid; wages 100.7%. *Source: the 2025 column of 2026 Vol 1 Table 1 (estimate) against the 2025 column of 2027 Vol 1 Table 1 (outcome).*
- [ ] **D14 2025 outcome against estimate.** Revenue 23,235 ÷ 25,408 = 91.4%; spending 26,115 ÷ 28,357 = 92.1%. *Same tables as D15.* Also confirm which version the 2026 Table 1 shows for 2025 (original Budget or revised).

**Then check the rest.**

- [ ] **D01–D02 Resource revenue, 2027.** 8,153.1 + 1,500.0 = K9,653.1m, which is 28.9% of K33,373.2m. *Vol 1 Tables 6, 11, 15.*
- [ ] **D03 Resource share in other versions.** 2025 outcome 21.7%; 2026 Budget 26.3%; 2026 Supplementary 32.3%. *2027 Vol 1 Tables 10, 11, 15.*
- [ ] **D04 Revenue growth, 2025 outcome to 2027 Budget.** 33,373.2 ÷ 23,234.5 − 1 = 43.6%. Tax other than mining and petroleum: +23.8% (16,018 to 19,831). Non-resource GDP: +23.4%. *Vol 1 Tables 1, 10.*
- [ ] **D05 Nominal GDP growth, 2025 to 2027.** 174,509.1 ÷ 136,485.3 − 1 = 27.9%. *Vol 1 Table 33.*
- [ ] **D08–D09 Cumulative change, 2027–2034.**
  - Balance −55,466: revenue −44,341, spending +11,127.
  - Mining and petroleum tax +5,129; resource dividends −13,011.
  - *Vol 1 Table 1, both Budgets, summed across years.*
- [ ] **D11 Balance before interest, 2027.** 250 + 4,003 = K4,253m, which is 2.4% of GDP. *Vol 1 Table 1.*
- [ ] **D13 Debt rose by more than the deficits, 2019–2025.** The stock-flow adjustments total +K4,125.8m; 2025 alone is +3,930. *Vol 1 Table 1, debt and balance lines.*
- [ ] **D16 Spending per person, other definitions.**
  - Without interest: K2,859.
  - "Core cash": K2,915.
  - Population growing 2% or 3% a year: K3,064 and K2,976.
  - Headline figure: K3,252.
  - *Vol 1 Table 7; 2024 census.*
- [ ] **D18 Interest as a share of revenue.** 2018: 13.7%; 2020: 17.9%; 2027: 12.0%. In 2034: 4.7% in the 2027 plan, 1.6% in the 2026 plan. *Vol 1 Table 1.*
- [ ] **D19 Debt against other measures.** 69,820.6 ÷ 116,819 = 59.8% of non-resource GDP; 209% of revenue. *Vol 1 Tables 1, 33.*
- [ ] **D20 Treasury bills as a share of debt.** 2027: 19.0% (Table 36 prints 18.4%; which is right?); 2032: 42.5%. *Vol 1 Tables 33, 36.*
- [ ] **D21 Gross borrowing, 2027.** K21,577.1m, which is 12.4% of GDP; Treasury bills are 77.2% of it. *Vol 1 Table 34.*
- [ ] **D22 Extra interest at the 2027 rate.** The rate is 4,003 ÷ 66,216 = 6.05%; the extra interest over 2028–2034 is +K5,900.6m. *Vol 1 Table 1.* This is an illustration, not a forecast.
- [ ] **D23 Exchange-rate effect.** 52.3% × 69,820.6 × 1% = K365.2m. *Vol 1 Tables 33, 36.*
- [ ] **D24 Provincial service grants per person.**
  - Median K120. Lowest Morobe K39, highest Manus K426.
  - Rank correlation with own revenue: −0.49.
  - *Vol 1 Appendix 1 Tables 1.B and 2; census.* Check Manus and Morobe by hand.
- [ ] **D25 Provincial vote per person.** Median K580.5. Lowest Madang K441, highest Manus K1,448. *Vol 2A Table 1; census.*
- [ ] **D26 Tax breaks, 2025.**
  - 6,366.2 ÷ 19,901.3 = 32.0% of tax revenue.
  - Without GST zero-rating (3,099.7): 16.4%.
  - GST tax breaks K3,793.1m are more than net GST collected, K3,557.8m.
  - *Vol 1 Tables 10, 13, 26, 29.*
- [ ] **D28 Staff growth in the 2027 plan, 2027 to 2034.**
  - Teachers +60%, police +89%, health workers +60%.
  - Wage bill +68%, against revenue +59%.
  - *Vol 1 Table 1 (the staff-number lines).*
- [ ] **D29 Two interest projections disagree.** Vol 2A Table 2 is higher than Vol 1 Table 1 by +377 (2028), +752 (2029) and +864 (2030). *Read both tables.*
- [ ] **D30 Provincial per-person averages (entity profiles, edition 2027.3).** Service-delivery grants per person, 20 provinces: total ÷ population = **K108.0** (all 22: K96.4). Provincial vote per person, 20 provinces: **K552.8** (all 22: K567.7). The province profiles compare each province with these. *Vol 1 Appendix 1 Table 1.B; Vol 2A Table 1; census.*
- [ ] **Entity profiles: spot-check three by hand.** Open the site, press Ctrl+K (Cmd+K on a Mac) and open: one agency (e.g. Department of Health, vote 240), one province (e.g. Manus) and one tax break (e.g. GST zero-rating). Compare the 2027 figure, the change from 2026, the shares and the 2025–2030 bars with the PDF table named in the Source footer. Shares and changes are calculated from the source rows; the PDF does not print them.

- [ ] **D31 Real-terms deflator (unit switcher, edition 2027.3 phase 3).** Index, 2027 = 100: 2018 **66.3**, 2025 93.6, 2026 98.2, 2034 112.9. Built by chaining (1 + nominal GDP growth) ÷ (1 + real GDP growth) for each year, using the growth rates printed in the 2027 Budget's Table 1, not its GDP levels (the 2026 level column reprints the 2026 Budget, which would fake a 13% price jump in 2027). *2027 Vol 1 Table 1, the two GDP growth lines.* Check two or three years' growth rates against the PDF.
- [ ] **D32 Projected 2027 population (per-person sensitivity).** 2011 census 7,275,324 and 2024 census 10,185,363 give growth of **2.62% a year**; projected forward three years, **11,007,723** people in 2027. The default per-person base stays the 2024 census. *Depends on the 2011 count below (A1b).*
- [ ] **D33 Province scatter reference line (explorer, edition 2027.3 phase 4).** The 20-province average provincial budget per person is **K552.8** (Appendix 1 total resources: K219.6 a person). It is total vote ÷ total 2024 Census population over the 20 comparable provinces (NCD and Bougainville left out). *2027 Vol 2A agency table and Vol 1 Appendix 1; 2024 Census.* Check the two totals.
- [ ] **D34 "Hidden real cuts" count (explorer Winners and Losers).** **17** of 178 agencies get more kina in 2027 than in 2026 but less in 2027 prices. 118 agencies rise in kina; the bar is the 2026→2027 price rise, **1.80%** (D31). The register entry lists the 17. *2026 and 2027 Vol 2A Table 1.* Check two or three agencies by hand: the 2027 figure ÷ the 2026 figure must be between 1.000 and 1.018.
- [ ] **D35 2034 revisions on the 13-year plan grid.** For each of the 16 small charts, the 2034 value in the 2027 plan against the 2026 plan. Headline: total revenue **−17.4%**. Lines that change sign show the kina difference (debt: −K3,291m → K56,031m, +K59,322m), and percentage lines show percentage points. *2026 and 2027 Vol 1 Table 1, 2034 column.* Check the total revenue line and the debt line.

- [ ] **D36 Appropriation bridge residual (Section 2.2 waterfall, edition 2027.3 phase 5).** Gross appropriation K52,844.3m − domestic loan principal K18,441.5m − foreign loan principal K3,385.7m + GST/BMT transfers to provinces K1,475.0m + NTRA retained spending K655.9m = K33,148.0m; Volume 1's total expenditure is K33,123.2m, so the bridge shows an unexplained gap of **−K24.8m** (Vol 2A excluding principal vs Vol 1 Table 22: K25.0m). *2027 Vol 2A Table 1; Vol 2D vote 299; Vol 1 Tables 7 and 22.* Check the two principal figures and the K24.8m gap.
- [ ] **D37 Tax buoyancy in the stress-tester.** Tax other than mining and petroleum rises 23.8% from 2025 to 2027 while non-resource GDP rises 23.4%: buoyancy **1.02**. So a 1-point growth shortfall costs about K202m of tax. *2027 Vol 1 Table 1.* Check the four Table 1 numbers (19,831; 16,018; 116,819; 94,701).
- [ ] **D38 "Combined stress" preset.** Growth −1 point, mining and petroleum tax −6.1% (the 2025 shortfall against estimate), election overrun K208.1m, arrears and wages overrun K320m: the K250m surplus becomes a **K977.7m deficit**, debt-to-GDP 41.0%. The growth shock and the election share are illustrative choices (A1b), not forecasts. *2026 and 2027 Vol 1 Table 1.* Check the −6.1% and the K320m (2025 outcome − 2025 estimate).
- [ ] **D39 2027 provision for past liabilities (arrears chart).** Cash arrears K160.0m + tax-debt swap K785.0m + three PIP lines named "arrears" or "outstanding" (PIP 06366 K340.0m, 05803 K40.0m, 04732 K50.0m) = **K1,375.0m**. *2027 Vol 1 Tables 1, 7, 23; Vol 3A/3B.* Check the three PIP lines are really payments for past work.
- [ ] **D40 Tax receipt shares.** Table 22 grouped into seven categories that add to 100%: debt interest **12.9%**, education 15.1%, health 11.1%, law and order 8.1%, provinces 10.0%, infrastructure (transport + utilities) 9.8%, other 33.0%. *2027 Vol 1 Table 22.* Check the grouping is fair.
- [ ] **D41 Teacher salary preset.** Appendix 1 teacher salaries K2,608.1m ÷ 79,520 teachers = **K32,800** a year (rounded; includes allowances). *2027 Vol 1 Appendix 1 Table 1.A and Table 1.* Check both numbers.

### A1b. Check the outside numbers behind the unit switcher and the fiscal tools (`data/source/external_context.csv`)
Rows marked `needs_author_verification` are not from the Budget PDFs. The site warns readers while any remains unverified. When you have checked a row, change its `verification_status` to `verified_by_author`, fix `value`, `source` and `source_date` if needed, then rebuild (Section F).
- [ ] **`fx_usd_per_kina` = 0.24 (PLACEHOLDER).** Used only by the "US$" unit. Not taken from any document. Find the rate Treasury assumes (Vol 1 often prints an exchange-rate assumption with the economic outlook) or the Bank of PNG mid-rate on a stated date, and enter it with its source.
- [ ] **`population_census_2011` = 7,275,324.** Typed from memory of the NSO 2011 census result, not from a document in the repo. Confirm against the NSO 2011 census report. Only the projected-population option (D32) uses it.
- [ ] **`sovereign_bond_face_value_usd` = 500 (US$ million, 2028).** The face value of PNG's US$ sovereign bond (Eurobond), as the site text and docs/plan-2027.md already quote it. It is not printed in any Budget table in `data/source/`. Tables 33 and 34 carry the bond in kina (K2,127.7m, repaid in 2028), and those kina figures are what the chart draws. Confirm the US$500m face value and the maturity month (the site text says August 2028) against the bond's offering documents or a Treasury/BPNG statement. Only the debt timeline's 2028 callout uses it, and it shows a ⚑ flag until checked.

- [ ] **`election_allocation_2027` = K832.5m.** The 2027 national election funding the stress-tester's "Election cost overrun" preset scales (25% overrun = K208.1m). Typed for this tool, not taken from a CSV in `data/source/`. Find the figure in the 2027 Budget (Vol 1 speech/overview or the Electoral Commission vote in Vol 2) and enter its table and page.
- [ ] **`stress_preset_growth_shock_pp` = −1.0** and **`stress_preset_election_overrun_share` = 25%.** Illustrative assumptions, not forecasts. If you want the "Conservative multilateral growth" preset to use a real IMF/World Bank forecast, replace −1.0 with (their 2027 non-resource growth − Treasury's) and cite the report.
- [ ] **2026 personal income tax schedule** (`pit_threshold_2026_b1..b5` = K0 / 20,000 / 33,000 / 70,000 / 250,000; `pit_rate_2026_b1..b5` = 0 / 30 / 35 / 40 / 42%). Typed from AI knowledge of the IRC salary and wages tax rates in force since 2023, not from a Budget table. Check against the IRC rate card or the Income Tax Act schedule.
- [ ] **2027 personal income tax schedule** (`pit_threshold_2027_*`, `pit_rate_2027_*`): **PLACEHOLDER copies of the 2026 schedule.** The calculator therefore shows no change and a warning. Enter any 2027 Budget change (Vol 1 tax measures or the Income Tax Amendment) with its page.
- [ ] **`gst_rate` = 10%** and **`gst_exemption_months_2027` = 6.** The tax calculator's illustrative GST exemption estimate. Confirm the 2027 GST measure (what goods, from when, for how long) and the share of household spending it covers; the calculator now assumes all of the typed weekly spend would be exempt.
- [ ] **`illustrative_weekly_household_spend` = K100** and the salary presets **`salary_preset_graduate` = K30,000**, **`salary_preset_senior_manager` = K150,000.** Illustrative defaults only. Replace with sourced figures (e.g. HIES spending, public service pay scales) or keep them labelled as illustrative.

### A1c. Review the Tok Pisin Brief (edition 2027.3)
The Brief has a Tok Pisin version (pill at the top of Brief, or open `#brief?lang=tpi`). Claude wrote it; it needs a fluent speaker.
- [ ] **Read the four `REVIEW_TOK_PISIN` blocks in `index.html`** (search for `REVIEW_TOK_PISIN`): the intro, "Bajet bilong 2027 em wanem samting?", the six findings, and "Piksa 1 i soim wanem?" with the closing note. Fix idiom and register (it should sound natural and respectful to a PNG reader, not translated). Words to look at: *sapelas* / *defisit* (loan words kept with an English gloss), *kapitel projek*, *Public Investment Program* (left in English), *ekonomi we i no main na petrolium* (for non-resource GDP).
- [ ] **Keep each number inside its `<span data-chk="…">`.** `check.py` recomputes every one from the data and fails if a number changes, or if you add a number outside a span. To add a new number, ask Claude to add its key to `phase6_checks()` in `scripts/check.py`.
- [ ] Optional: ask a second Tok Pisin speaker (ideally one who follows the Budget on radio or in the papers) to read it aloud.

### A2. Fill the placeholders on the site
- [ ] **Byline.** The header says "Independent researcher (byline to be confirmed)". Appendix G's citation starts "[Author name]". Both are in `index.html`. Also add a `<meta name="citation_author" content="…">` tag next to `citation_title` in the page head (there is none yet).
- [ ] **Big 4 links.** Appendix E says the links "will be added when their permanent addresses are confirmed". Find the PwC, KPMG and Deloitte 2027 commentary URLs.
- [ ] **DOI.** It goes in Appendix G after the release (see Section C).

### A3. Verify the references (Appendix E)
Claude wrote these from memory and did not open them. For each, check the authors, year, exact title and series number. Correct or remove any that are wrong.
- [ ] Baunsgaard, Villafuerte, Poplawski-Ribeiro and Richmond (2012), *Fiscal Frameworks for Resource Rich Developing Countries*, IMF SDN/12/04
- [ ] IMF (2012), *Macroeconomic Policy Frameworks for Resource-Rich Developing Countries*
- [ ] IMF (2013), *Staff Guidance Note for Public Debt Sustainability Analysis in Market-Access Countries*
- [ ] IMF (2014), *Government Finance Statistics Manual 2014*
- [ ] OECD (2010), *Tax Expenditures in OECD Countries*
- [ ] PEFA Secretariat (2016), *Framework for Assessing Public Financial Management*
- [ ] Intergovernmental Relations (Functions and Funding) Act 2009: is the name exact?
- [ ] NSO 2024 Census final figures: the publisher and year (the link points to a UNFPA-hosted PDF).

### A4. Check what the paper says about other people
- [ ] Every place the paper credits PwC, KPMG or Deloitte. Does each firm really say what it is credited with? Search `index.html` for "PwC", "KPMG" and "Deloitte".
- [ ] "First planned surplus since 2010": confirm that a Big 4 commentary or Treasury says so.
- [ ] "Deficit of 8.9% of GDP in 2020": confirm it in Vol 1 Table 1.
- [ ] Read the "Implications" list in Section 13.2 (suggestions to Treasury). Are you comfortable saying these publicly under your name?

### A5. Read the paper in a real browser
Claude tested it in an automated browser only.
- [ ] Read it end to end on a laptop. Does the argument make sense to you? Is any wording too strong?
- [ ] Open it on your phone, scroll through, and tap some of the figure buttons.
- [ ] Press **Save image** on two or three figures (PNG and SVG). Check that the title, source and footer appear.
- [ ] Use **Print or save as PDF** (bottom of the contents list on the left) and look at the result. Edition 2027.3 has its own print stylesheet: A4, the edition, date and site address in the margins, page numbers, no buttons or sliders. Try it once in Brief with Tok Pisin on (the Tok Pisin page prints first).
- [ ] Click a few D-links (for example D12). They should jump to Appendix C.
- [ ] Optional: try a screen reader (VoiceOver or NVDA) on one figure.

### A6. Merge
- [ ] When A1–A5 are done, merge PR #5 on GitHub.
- [ ] A few minutes later, open https://n30dyn4m1c.github.io/png-budget2027-dataviz/ and confirm the new version is live.

---

## B. Before any DevPolicy blog post
- [ ] **Post figure 2** (`figures/post2_fig2_capital_budget.png`) is titled "Less than half of the 'capital' budget builds assets". After D17, that depends on the definition. Decide the new wording, or ask Claude to change it to match the paper.
- [ ] Headline finding (2) in `docs/DECISIONS.md` ("40% … down from 49%") needs the same update.
- [ ] Decide: one post (about 860 words, in `docs/communication-package.md`) or a two-post series?
- [ ] Choose the exchange-rate date for the A$ conversions (Bank of PNG mid-rate on the drafting or submission day).
- [ ] Write a 1–2 sentence bio and a statement of any affiliations.
- [ ] Mention AI use in the submission email.
- [ ] Ask one PNG public-finance reader to read the draft.
- [ ] Pitch the DevPolicy editors. Aim to publish within about a month of the Budget.

---

## C. Making it citable (needs your accounts)
- [ ] Decide whether to rename the repository (for example `png-budget-data`) **before** anything is published. A rename changes the site URL.
- [ ] Connect Zenodo to GitHub (sign in at zenodo.org with GitHub and switch the repository on).
- [ ] Create a GitHub release `v2027.3` (after merging). Zenodo will issue a DOI. Put it in Appendix G, the README and `CITATION.cff` (`doi:` line).
- [x] `CITATION.cff` added (edition 2027.3). It credits the handle `n30dyn4m1c`; when the byline is decided, add `given-names` and `family-names` under `authors` (and an ORCID if you have one).
- [ ] Paste the GitHub "About" text from the README section **GitHub "About" sidebar** (description, website, topics).

---

## D. Data questions only you can settle (from the PDFs)
- [ ] `data/sources.csv`: the 2027 volumes link to the Treasury home page. Find the direct PDF links.
- [ ] Two capital projects are both titled "Infrastructure Development Grant (Papua LNG)", K100m each (PIP 06211 and 06635). Are they a duplicate in Vol 3A/3B, or two real lines?
- [ ] The eight "noted" checks (Appendix A) are gaps in Treasury's own tables. Spot-check one or two in the PDF so you can say you have seen them yourself. The largest is 2027 Vol 1 Table 1, where the 2027 spending lines are K785m short of the total, which matches the tax-debt swap.
- [ ] Optional: email Treasury about the questions in Section 13.3 of the paper (for example, why the assumed tax ratio fell). Their answer could become a footnote.

---

## E. Later (not urgent)
- [ ] Find and upload the 2020–2026 Budget volumes for the backfill. Start with Volume 1 of each year. Note which supplementary budgets you can find.
- [ ] About 3 months after launch, check downloads, citations and GitHub issues.

---

## F. How to rebuild after changing a status or a number
```bash
pip install -r requirements.txt
python scripts/build_data.py
python scripts/check.py
python scripts/make_figures.py
python scripts/build_detail.py
python scripts/make_detail_figures.py
python scripts/build_site_data.py
python scripts/build_paper_data.py
python scripts/build_datapackage.py
python scripts/check.py          # should end "0 failed"
```
Or ask Claude: "I've checked D01 to D10, mark them checked and rebuild."
