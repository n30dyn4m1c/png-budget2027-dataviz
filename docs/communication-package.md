# PNG 2027 Budget: the post

Revised 25 December 2026: one DevPolicy post and one social post. The two-post series, carousel, video and site recommendations were cut (see DECISIONS). Text marked ⟦A$⟧, ⟦links⟧, ⟦name⟧, ⟦v⟧ or ⟦DOI⟧ needs filling in.

## Blog post (DevPolicy)

**Title:** PNG's 2027 Budget as open data: three things the tables show

**Alternative titles:** "Open, checked and reusable: PNG's Budget in data" · "Reading PNG's 2027 Budget line by line"

**Standfirst:** Treasury's 2026 and 2027 Budget tables are now available as open, checked data. Lined up side by side, they show a long-term plan that expects less from non-resource tax, a "capital" budget that is only about half capital, and what K33 billion of spending means per person.

**Feature image (1000px):** the whole-budget flow diagram (post1_fig1_budget_flows.png). It is the only flow diagram, used to signal "explore the data" rather than as a finding.

*By ⟦name⟧ · about 910 words plus captions and the data note, within DevPolicy's 1,100-word limit, with no subheadings*

Papua New Guinea's 2027 Budget plans a K250 million surplus ⟦A$⟧, the first since 2010. PwC, KPMG and Deloitte have covered the headline numbers well ⟦links⟧. This post is about something different: the Budget's own tables, turned into open data that anyone can check and reuse, and three things that data shows.

Treasury publishes the Budget as a set of PDF volumes. Numbers that belong together sit in different volumes and different units: Volume 1 reports millions of kina, Volumes 2 and 3 thousands. Some tables are already out of date when the Budget is printed. All of this makes it hard to compare one year with another, or to check a figure someone quotes.

So I typed the main tables of the 2026 and 2027 Budgets into open spreadsheet (CSV) files. Every number records the table and page it came from. A script then runs 530 checks to confirm that the parts add up to the totals Treasury prints, and flags the few places where Treasury's own tables disagree. AI helped extract the tables; every figure is checked against Treasury's tables. The data, the checks and the code are free to reuse under a Creative Commons licence at [github.com/n30dyn4m1c/png-budget2027-dataviz](https://github.com/n30dyn4m1c/png-budget2027-dataviz), with interactive charts at [Following the kina](https://n30dyn4m1c.github.io/png-budget2027-dataviz/).

Lined up as data, the 2026 and 2027 Budgets show three things that are hard to see in a PDF.

First, Treasury has rewritten its long-term plan. Each Budget prints a 13-year plan for revenue, spending and debt, so this year's plan can be compared with last year's line by line ([data](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/figures/fig2_fiscal_plans.csv)). The new plan expects far more from mining and petroleum tax, the tax paid by the companies running the country's mines and gas projects: K8.2 billion in 2027, against K4.9 billion in last year's plan. That is about one kina in every four of revenue, and the K3.3 billion upgrade is roughly 13 times the size of the surplus. But the path for every other tax, including income tax, GST and company tax outside the resource sector, is lower. By 2034 the new plan expects K35.1 billion from them, against K43.0 billion a year ago: K7.9 billion less in a single year. And last year's plan had all government debt repaid by 2034. This year's plan still has K56 billion owed.

*Figure 1: Treasury's plan, a year apart. [Insert post1_fig2_fiscal_plans.png] Caption: Mining and petroleum tax, all other tax and government debt in the 2026 Budget's 13-year plan (dashed) and the 2027 Budget's (solid). Years to 2025 are outcomes. Source: PNG Treasury, 2026 and 2027 National Budgets, Volume 1, Table 1. Data: fig2_fiscal_plans.csv.*

The documents do not say why the path for other taxes was lowered. It may reflect more cautious assumptions after years in which revenue fell short of budget, the cost of new tax measures, or a different view of growth. Readers who know more are welcome to add to this in the comments. It is not simply a switch from other taxes to resources: the share of revenue expected from mining and petroleum in 2034 is almost the same in both plans, a little over 21%. The 2027 surplus, though, does lean on resource revenue, which depends on world prices and a handful of projects.

Second, only about half of the "capital" budget is capital, and how much depends on what you count. The Public Investment Program is K10.7 billion in 2027. Treasury's own breakdown puts K4.3 billion of it (40%) on building roads, buildings and other assets, down from 49% in 2026 ([data](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/figures/fig4_capital_budget.csv)). That looks like a sharp fall, but most of it is matched by a rise elsewhere in the table. Over the same year, grants for capital purposes, called capital transfers, rose from K470 million to K1,349 million. Count those as capital too and the share is 53% in both years. The steadier finding is the other side: about 47% of the "capital" budget goes on goods and services, wages and grants for day-to-day costs, in both Budgets. This does not mean that money is wasted: projects need design, supervision and maintenance. Anyone who wants to look further can open all 514 project lines, with their funding, objective and location ([data](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/source/pip_projects_2027_2031.csv)).

*Figure 2: What the K10.7 billion "capital" budget pays for, 2026 and 2027. [Insert post2_fig2_capital_budget.png] Caption: The Public Investment Program by type of spending. Source: PNG Treasury, 2026 and 2027 National Budgets, Volume 3A, Table 4. Data: fig4_capital_budget.csv.*

Third, per person the budget is modest. Spread across the 10.2 million people counted in the 2024 census, 2027 spending comes to about K3,250 a person ⟦A$⟧ ([data](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/figures/fig3_per_person.csv)). About K460 of that goes on education and K337 on health. Interest on government debt comes to K393 a person. These are budgeted amounts, not money spent, and some health and education spending sits outside these sector totals. Because Treasury moved teacher salaries between sectors this year, I have not compared sectors with 2026.

*Figure 3: What the 2027 Budget comes to per person. [Insert post2_fig1_per_person.png] Caption: Planned 2027 spending by area, divided by the 2024 census population. Interest on debt is shown as an area of its own; loan repayments are not counted. Source: PNG Treasury, 2027 National Budget, Volume 1, Tables 7 and 22; National Statistical Office, 2024 Census. Data: fig3_per_person.csv.*

Together these suggest that the surplus is real progress, after a deficit of K7.3 billion in 2020, but that it rests on narrow foundations. It is less than 1% of revenue. Government debt barely moves in kina, falling by the size of the surplus to K69.8 billion, and KPMG and PwC set out the refinancing risks in detail ⟦links⟧. The government formed after the 2027 election will inherit both the achievement and the risks.

The data becomes more useful with every year added. Each Budget's Volume 1 reprints revised figures for the year before and actual results for the year before that. A run of Budgets from 2020 therefore gives three versions of most years: what was planned, what was revised and what actually happened. That makes it possible to check what each Budget promised against what it delivered. I intend to add earlier Budgets over time, and each new Budget as it is released.

If you work with PNG's public finances, as a student, journalist, official or analyst, please download the data, use it, and tell me where it is wrong. Corrections can be reported on [GitHub](https://github.com/n30dyn4m1c/png-budget2027-dataviz/issues), and I will fix them.

*About the data.* All figures are from PNG Treasury's 2026 and 2027 National Budget documents and the 2024 census, as budgeted rather than spent, in nominal kina. AI (Claude, made by Anthropic) helped extract the tables; every figure is checked against Treasury's tables (530 checks), and the analysis and conclusions are my own. Data and figures are licensed CC BY 4.0. To cite: ⟦name⟧ (2026), *PNG Budget open data*, version ⟦v⟧, ⟦DOI⟧.

### Editor's notes

- **Format.** The post fits DevPolicy's 2026 guide: under 1,100 words, no subheadings, hyperlinks rather than footnotes, "%", Australian spelling. If the editors want more, add back two sentences on the surplus achievement (deficit of K7.3 billion in 2020 and K2.9 billion in 2025) rather than more findings.
- **A$ conversions.** Convert K250 million and K3,250 at the rate on the day of submission (DevPolicy asks for a conversion on first mention).
- **Links to insert.** PwC, KPMG and Deloitte 2027 commentaries; Treasury's 2027 Budget page.
- **Citation and DOI.** Fill in once the Zenodo DOI exists. Until then, cite the repository URL and release tag.
- **Interest and health.** The per-person paragraph gives the interest figure without a headline. The three commentaries already chart interest beside health, so it is not this post's finding.
- **Before submission.** Ask one PNG public-finance reader (for example at the ANU–UPNG partnership or the PNG National Research Institute) to check the capital-budget paragraph.

## Social post (LinkedIn or Facebook, use the same text)

> PNG's 2027 Budget is now open data.
>
> I've typed Treasury's main Budget tables into spreadsheet files. Every number records the table and page it came from, and 530 checks compare the figures with Treasury's totals. It's free to download and reuse (CC BY 4.0).
>
> Lined up against last year's Budget, the data shows three things:
>
> • Treasury's long-term plan now expects K7.9 billion less from non-mining taxes in 2034, and no longer pays off the debt by then.
> • Only about half of the K10.7 billion "capital" budget is capital. The rest is running costs, in both 2026 and 2027.
> • Spread across 10.2 million people, 2027 spending is about K3,250 each: K460 on education, K337 on health.
>
> Download it, use it, and tell me what's wrong: https://n30dyn4m1c.github.io/png-budget2027-dataviz/
>
> AI helped extract the tables; every figure is checked against Treasury's tables (530 checks).

Attach `figures/post1_fig2_fiscal_plans.png`.
