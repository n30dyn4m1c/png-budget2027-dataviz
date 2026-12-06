# PNG 2027 Budget: communication package

Revised 6 December 2026. The package now leads with the project's distinctive contribution: open, checked PNG Budget data that anyone can reuse. The findings are the first uses of that data. Interactive site: https://n30dyn4m1c.github.io/png-budget2027-dataviz/ · Data and code: https://github.com/n30dyn4m1c/png-budget2027-dataviz

Text marked ⟦A$⟧, ⟦links⟧, ⟦name⟧, ⟦v⟧ or ⟦DOI⟧ needs filling in before publication.

## 1. Positioning, key findings and narrative spine

### Positioning line (top of the site, post intros, bios)

**PNG's Budget as open data.** Treasury's 2026 and 2027 Budget tables in 33 CSV files, each number tied to the table and page it came from, checked 287 ways, free to reuse under CC BY 4.0. Earlier Budgets from 2020 are being added, and I intend to add each new Budget as it is released.

### Key findings box

> The 2027 Budget plans a K250 million surplus, the first since 2010; PwC, KPMG and Deloitte cover the headlines. Lined up as data against last year's Budget, Treasury's own tables show three things:
>
> 1. **Treasury's long-term plan now expects less from non-resource tax.** The new 13-year plan expects K7.9 billion less from taxes other than mining and petroleum in 2034 than last year's plan did, and debt in 2034 goes from fully repaid to K56 billion owed. Meanwhile mining and petroleum tax is K3.3 billion above last year's forecast for 2027. [fig2_fiscal_plans.csv](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/figures/fig2_fiscal_plans.csv) · all 68 plan lines: [fiscal_plan_full.csv](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/source/fiscal_plan_full.csv)
> 2. **Less than half the "capital" budget builds assets.** K4.3 billion of the K10.7 billion Public Investment Program (40%) goes on roads, buildings and other assets, down from 49% in 2026. [fig4_capital_budget.csv](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/figures/fig4_capital_budget.csv) · all 514 projects: [pip_projects_2027_2031.csv](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/source/pip_projects_2027_2031.csv)
> 3. **Per person, the budget is modest.** 2027 spending comes to about K3,250 for each of PNG's 10.2 million people: K460 on education, K337 on health and K393 on interest on debt. [fig3_per_person.csv](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/figures/fig3_per_person.csv)
>
> Every figure is checked against Treasury's tables: [checks.csv](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/checks.csv). Download it, reuse it, and report errors on [GitHub](https://github.com/n30dyn4m1c/png-budget2027-dataviz/issues).

### Narrative spine

Treasury publishes PNG's Budget as PDF volumes, with related numbers spread across volumes and units, and some tables out of date by the time they are printed. Commentaries and AI summaries can describe one year's headlines, but their numbers are hard to check or reuse. This project's contribution is the tables themselves: typed into open CSV files, each number tied to its source table and page, and checked against Treasury's printed totals. Because the data lines up one Budget against another, it shows things a single year's documents cannot: a long-term plan that now expects less from every tax except mining and petroleum, a "capital" budget that is less than half capital, and what the budget means for each person.

Those findings support a simple reading of the 2027 Budget: the surplus is real progress, but it is thin and rests on narrow foundations, and the government formed after the 2027 election inherits both. The data's value grows with each year added. With the 2020 to 2026 Budgets, it becomes possible to check what each Budget promised against what happened.

**One-sentence version:** Open, checked data from PNG's Budget tables shows a long-term plan that now expects less from non-resource tax, a "capital" budget that is less than half capital, and a thin surplus resting on mining and petroleum.

## 2. Blog post (DevPolicy-ready)

**Title:** PNG's 2027 Budget as open data: three things the tables show

**Alternative titles:** "Open, checked and reusable: PNG's Budget in data" · "Reading PNG's 2027 Budget line by line"

**Standfirst:** Treasury's 2026 and 2027 Budget tables are now available as open, checked data. Lined up side by side, they show a long-term plan that expects less from non-resource tax, a "capital" budget that is less than half capital, and what K33 billion of spending means per person.

**Feature image (1000px):** the whole-budget flow diagram (post1_fig1_budget_flows.png). It is the only flow diagram, used to signal "explore the data" rather than as a finding.

*By ⟦name⟧ · about 860 words plus captions and the data note, within DevPolicy's 1,100-word limit, with no subheadings*

Papua New Guinea's 2027 Budget plans a K250 million surplus ⟦A$⟧, the first since 2010. PwC, KPMG and Deloitte have covered the headline numbers well ⟦links⟧. This post is about something different: the Budget's own tables, turned into open data that anyone can check and reuse, and three things that data shows.

Treasury publishes the Budget as a set of PDF volumes. Numbers that belong together sit in different volumes and different units: Volume 1 reports millions of kina, Volumes 2 and 3 thousands. Some tables are already out of date when the Budget is printed. All of this makes it hard to compare one year with another, or to check a figure someone quotes.

So I typed the main tables of the 2026 and 2027 Budgets into 33 spreadsheet (CSV) files. Every number records the table and page it came from. A script then runs 287 checks to confirm that the parts add up to the totals Treasury prints, and flags the few places where Treasury's own tables disagree. AI helped extract the tables; every figure is checked against Treasury's tables. The data, the checks and the code are free to reuse under a Creative Commons licence at [github.com/n30dyn4m1c/png-budget2027-dataviz](https://github.com/n30dyn4m1c/png-budget2027-dataviz), with interactive charts at [Following the kina](https://n30dyn4m1c.github.io/png-budget2027-dataviz/).

Lined up as data, the 2026 and 2027 Budgets show three things that are hard to see in a PDF.

First, Treasury has rewritten its long-term plan. Each Budget prints a 13-year plan for revenue, spending and debt, so this year's plan can be compared with last year's line by line ([data](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/figures/fig2_fiscal_plans.csv)). The new plan expects far more from mining and petroleum tax, the tax paid by the companies running the country's mines and gas projects: K8.2 billion in 2027, against K4.9 billion in last year's plan. That is about one kina in every four of revenue, and the K3.3 billion upgrade is roughly 13 times the size of the surplus. But the path for every other tax, including income tax, GST and company tax outside the resource sector, is lower. By 2034 the new plan expects K35.1 billion from them, against K43.0 billion a year ago: K7.9 billion less in a single year. And last year's plan had all government debt repaid by 2034. This year's plan still has K56 billion owed.

*Figure 1: Treasury's plan, a year apart. [Insert post1_fig2_fiscal_plans.png] Caption: Mining and petroleum tax, all other tax and government debt in the 2026 Budget's 13-year plan (dashed) and the 2027 Budget's (solid). Years to 2025 are outcomes. Source: PNG Treasury, 2026 and 2027 National Budgets, Volume 1, Table 1. Data: fig2_fiscal_plans.csv.*

The documents do not say why the path for other taxes was lowered. It may reflect more cautious assumptions after years in which revenue fell short of budget, the cost of new tax measures, or a different view of growth. Readers who know more are welcome to add to this in the comments. What the tables do show is the direction: the plan now leans more on resource revenue, which depends on world prices and a handful of projects.

Second, less than half of the "capital" budget builds assets. The Public Investment Program is K10.7 billion in 2027. Treasury's own breakdown puts K4.3 billion of it (40%) on building roads, buildings and other assets. In 2026 the share was 49% ([data](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/figures/fig4_capital_budget.csv)). The largest part now goes on goods and services (42%), with most of the rest in grants and transfers. This does not mean the remainder is wasted: projects need design, supervision and maintenance, and some grants may end up building assets. But the K10.7 billion headline overstates what is being built. Anyone who wants to look further can open all 514 project lines, with their funding, objective and location ([data](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/source/pip_projects_2027_2031.csv)).

*Figure 2: What the K10.7 billion "capital" budget pays for, 2026 and 2027. [Insert post2_fig2_capital_budget.png] Caption: The Public Investment Program by type of spending. Source: PNG Treasury, 2026 and 2027 National Budgets, Volume 3A, Table 4. Data: fig4_capital_budget.csv.*

Third, per person the budget is modest. Spread across the 10.2 million people counted in the 2024 census, 2027 spending comes to about K3,250 a person ⟦A$⟧ ([data](https://github.com/n30dyn4m1c/png-budget2027-dataviz/blob/main/data/figures/fig3_per_person.csv)). About K460 of that goes on education and K337 on health. Interest on government debt comes to K393 a person. These are budgeted amounts, not money spent, and some health and education spending sits outside these sector totals. Because Treasury moved teacher salaries between sectors this year, I have not compared sectors with 2026.

*Figure 3: What the 2027 Budget comes to per person. [Insert post2_fig1_per_person.png] Caption: Planned 2027 spending by area, divided by the 2024 census population. Interest on debt is shown as an area of its own; loan repayments are not counted. Source: PNG Treasury, 2027 National Budget, Volume 1, Tables 7 and 22; National Statistical Office, 2024 Census. Data: fig3_per_person.csv.*

Together these suggest that the surplus is real progress, after a deficit of K7.3 billion in 2020, but that it rests on narrow foundations. It is less than 1% of revenue. Government debt barely moves in kina, falling by the size of the surplus to K69.8 billion, and KPMG and PwC set out the refinancing risks in detail ⟦links⟧. The government formed after the 2027 election will inherit both the achievement and the risks.

The data becomes more useful with every year added. Each Budget's Volume 1 reprints revised figures for the year before and actual results for the year before that. A run of Budgets from 2020 therefore gives three versions of most years: what was planned, what was revised and what actually happened. That makes it possible to check what each Budget promised against what it delivered. I am adding the 2020 to 2026 Budgets next, and I intend to add each new Budget as it is released.

If you work with PNG's public finances, as a student, journalist, official or analyst, please download the data, use it, and tell me where it is wrong. Corrections can be reported on [GitHub](https://github.com/n30dyn4m1c/png-budget2027-dataviz/issues), and every fix will be listed in a public change log.

*About the data.* All figures are from PNG Treasury's 2026 and 2027 National Budget documents and the 2024 census, as budgeted rather than spent, in nominal kina. AI (Claude, made by Anthropic) helped extract the tables; every figure is checked against Treasury's tables (287 checks), and the analysis and conclusions are my own. Data and figures are licensed CC BY 4.0. To cite: ⟦name⟧ (2026), *PNG Budget open data*, version ⟦v⟧, ⟦DOI⟧.

### Editor's notes

- **Format.** The post fits DevPolicy's 2026 guide: under 1,100 words, no subheadings, hyperlinks rather than footnotes, "%", Australian spelling. If the editors want more, add back two sentences on the surplus achievement (deficit of K7.3 billion in 2020 and K2.9 billion in 2025) rather than more findings.
- **A$ conversions.** Convert K250 million and K3,250 at the rate on the day of submission (DevPolicy asks for a conversion on first mention).
- **Links to insert.** PwC, KPMG and Deloitte 2027 commentaries; Treasury's 2027 Budget page.
- **Citation and DOI.** Fill in once the Zenodo DOI exists (site recommendation 4). Until then, cite the repository URL and release tag.
- **Interest and health.** The per-person paragraph gives the interest figure without a headline. The three commentaries already chart interest beside health, so it is not this post's finding.
- **Before submission.** Ask one PNG public-finance reader (for example at the ANU–UPNG partnership or the PNG National Research Institute) to check the capital-budget paragraph.

## 3. Social media package (LinkedIn and Facebook)

### Reusable disclosure sentence

> AI helped extract the tables; every figure is checked against Treasury's tables (287 checks).

Chart footer version: *Data: PNG Treasury Budget tables · github.com/n30dyn4m1c/png-budget2027-dataviz · AI-assisted extraction, 287 checks · CC BY 4.0*

### Primary post (about 170 words)

> PNG's 2027 Budget is now open data.
>
> I've typed Treasury's main Budget tables into 33 spreadsheet files. Every number records the table and page it came from, and 287 checks confirm the parts add up to Treasury's totals. It's free to download and reuse (CC BY 4.0).
>
> Lined up against last year's Budget, the data shows three things:
>
> • Treasury's long-term plan now expects K7.9 billion less from non-mining taxes in 2034, and no longer pays off the debt by then.
> • Only 40% of the K10.7 billion "capital" budget builds roads, buildings and other assets, down from 49%.
> • Spread across 10.2 million people, 2027 spending is about K3,250 each: K460 on education, K337 on health.
>
> The 2020 to 2026 Budgets are next, so we can compare what each Budget promised with what actually happened.
>
> Download it, use it, and tell me what's wrong: https://n30dyn4m1c.github.io/png-budget2027-dataviz/
>
> AI helped extract the tables; every figure is checked against Treasury's tables (287 checks).

**Platform notes.**
- **LinkedIn:** attach Chart 1 (the dataset card) as the image. Send the link directly to the people most likely to reuse the data: PNG journalists, UPNG and NRI researchers, DevPolicy, donor economists and MPs' staff. A dataset grows through reuse more than through likes. At most three hashtags: #PapuaNewGuinea #OpenData #PNGBudget.
- **Facebook:** lead with the same first line and use the carousel. PNG groups on economics, business and news reach more people than a page post. When people ask a question in the comments, answer it with a link to the relevant CSV.

### Five captioned chart ideas

All use the site's colours, a one-line source and the chart footer above, at 1080×1350 (4:5) with 1200×627 versions for link previews. Every caption names its CSV so the chart leads back to the data.

| # | Exact chart title | One-sentence caption | Visual treatment |
| --- | --- | --- | --- |
| 1 | PNG's Budget, as open data | Treasury's 2026 and 2027 Budget tables in 33 CSV files, every number tied to its table and page and checked 287 ways. | A "dataset card": four large stat tiles (33 files, 287 checks, 514 projects, 178 agencies) above a cropped image of a CSV row next to the PDF table row it came from. CC BY 4.0 badge and site address. |
| 2 | Treasury's plan, a year apart | Treasury now expects K7.9 billion less from non-mining taxes in 2034 than it did a year ago, and debt is no longer paid off. Data: fig2_fiscal_plans.csv | The site's plan chart at the "debt" step, with a shaded gap labelled "K7.9 billion less" at 2034 and "K0 → K56 billion" at the end of the debt lines. Can split into tax and debt slides. |
| 3 | Less than half of the "capital" budget builds assets | Of the K10.7 billion capital budget, 40% goes on roads, buildings and other assets, down from 49%. Data: fig4_capital_budget.csv | Two 100% stacked bars (2026 above 2027), asset share in teal and the rest muted, shares labelled directly. |
| 4 | What K3,250 per person pays for | Spread across 10.2 million people, 2027 spending comes to about K3,250 each. Data: fig3_per_person.csv | The site's per-person bars, education and health coloured, interest in red, everything else grey. Title stays neutral. |
| 5 | Follow every kina | K33.4 billion in, K33.1 billion out: click any band on the site to go down to single taxes, agencies and projects. Data: 33 CSV files | The whole-budget flow diagram with a cursor icon on one band and a "tap to explore" label. Use it as the last image or the link preview. |

### Carousel sequence (7 slides)

1. **Cover:** "PNG's 2027 Budget, as open data." Subtitle: "Checked, free to reuse." Chart 1 as background.
2. **How it's built:** "PDF table → CSV with table and page → 287 checks → open data." A simple left-to-right strip.
3. **Finding 1:** Chart 2, tax panel. "K7.9 billion less from non-mining taxes by 2034."
4. **Finding 1, continued:** Chart 2, debt panel. "Debt in 2034: last year K0, this year K56 billion."
5. **Finding 2:** Chart 3. "40% of the 'capital' budget builds assets, down from 49%."
6. **Finding 3:** Chart 4. "About K3,250 per person."
7. **Call to action:** "Download it. Use it. Tell me what's wrong." Site address, disclosure sentence, and "2020 to 2026 Budgets coming next".

### Video concept (35 seconds, captioned, works without sound): "From PDF to data"

| Time | On screen | Caption |
| --- | --- | --- |
| 0–5 s | A Budget PDF page, zooming in on one table row | "PNG's Budget is published as PDFs." |
| 5–12 s | The row lifting out and landing as a CSV row, with "Vol 3A, Table 4, p. ⟦⟧" beside it | "I turned the tables into open data, with the source of every number." |
| 12–18 s | A counter running to 287 with green ticks | "287 checks against Treasury's totals." |
| 18–28 s | The capital-budget bars animating: 49% to 40% | "It shows things a PDF hides: only 40% of the 'capital' budget builds assets." |
| 28–35 s | Site address and "Download · Reuse · Report errors" | "Free to reuse. 2020 to 2026 coming next." Disclosure in small text. |

## 4. Site improvement recommendations

The site currently presents itself as a scrolling story about the 2027 Budget. The recommendations reposition it as open, checked Budget data with the story as its first use, and prepare it for earlier years. They fit the current codebase (static index.html, site/story.js, site/explore.js, vendored D3 and d3-sankey, scripts that build site/data.json) and keep the site Sankey-first with no on-page tables.

### Priority 1: lead with the data (about one session, mostly text)

1. **Reposition the hero.** Kicker: "PNG Budget open data". Keep "Following the kina" as the title. New dek: "Treasury's 2026 and 2027 Budget tables as open, checked data: 33 CSV files, every number tied to its table and page, 287 checks. Free to reuse. Earlier Budgets are being added." Two buttons: "Get the data" (to #data) and "Explore the charts" (to #whole).
2. **Add the key-findings box** under the hero, using the three findings in section 1, each ending with its CSV link and a link to its scrolly. Suggested markup:

```html
<aside class="findings" aria-labelledby="findings-h">
  <h2 id="findings-h">What the data shows</h2>
  <ol>
    <li><strong>Treasury's long-term plan now expects less from non-resource tax.</strong> …
      <a href="#plan">See the chart</a> · <a href="data/figures/fig2_fiscal_plans.csv">Data (CSV)</a></li>
    <!-- one <li> per finding -->
  </ol>
  <p class="small">Every figure is checked against Treasury's tables (<a href="data/checks.csv">287 checks</a>).
    <a href="#data">Download everything</a> · <a href="https://github.com/n30dyn4m1c/png-budget2027-dataviz/issues/new">Report an error</a></p>
</aside>
```

3. **Change the opener's question.** The "guess" opener asks about interest, which is no longer a headline. Ask instead: "Of every K100 in the 'capital' budget, how much builds roads, buildings and other assets?" (answer K40, down from K49). In site/story.js the guess() function only needs new constants, labels and result text. Drop the unsupported "Most people guess lower" line either way.
4. **Make it citable.** Add a CITATION.cff file (GitHub then shows "Cite this repository"), and a "How to cite" line in the Data section: ⟦name⟧ (2026). *PNG Budget open data*, version ⟦v⟧. ⟦DOI⟧. For a DOI, connect the repository to Zenodo (you sign in to Zenodo with GitHub and switch the repository on; this has to be done from your account). Each GitHub release then gets a DOI, plus one DOI covering all versions. Tag the first release now (for example v2027.1) so posts cite a fixed version.
5. **Add a change log and a corrections route.** A CHANGELOG.md listing each release and each data correction (date, file, what changed, who reported it). A GitHub issue template "Data correction" asking for the file, row, the correct value and the Budget page. A footer line: version, last updated, and links to the change log and "Report an error".
6. **Update the AI wording everywhere.** Byline, method section, README and the footer that the Save image buttons write (site/story.js) should all read: "AI helped extract the tables; every figure is checked against Treasury's tables (287 checks)." The current "Analysis by the author with Claude" puts the AI ahead of the data.
7. **Fix three accuracy points.** "The first planned surplus in years" should be "the first since 2010". The tax-breaks section should say that roughly half of the K6.4 billion is GST zero-rating, mostly on exports, which is standard GST practice. The per-person source line should say: budgeted not spent; some health spending sits outside the sector total; no comparison with 2026 because teacher salaries were reclassified.
8. **Add sharing previews.** Open Graph and Twitter card tags (og:title, og:description with the positioning line, og:image 1200×630 using the dataset card, twitter:card set to summary_large_image).
9. **Update the README and repository description** to "PNG Budget open data: Treasury's Budget tables as checked CSVs". The README still describes the project as "a two-part DevPolicy Blog series".

### Priority 2: backfill 2020 to 2026 (the next data work)

10. **Start with Volume 1 for each year.** Supplementary budgets are not essential: each Budget's Volume 1 reprints revised or supplementary figures for the previous year and actual results for the year before that. The 2027 Volume 1, for example, carries the 2026 Supplementary figures. Volumes 2 and 3 are needed only for agency and project series. Treasury's website usually holds past Budgets.
11. **Label every number with its version.** Add `budget_year` (the document's year) and `version` (original budget, supplementary or revised, actual) columns to the long tables, so one row means one number from one document. Add a coverage.csv listing which documents are held and which are missing, and say on the site which years are incomplete. Extend check.py so the checks run for every document.
12. **Add a "promises against results" chart.** For each year, original budget, revised and actual revenue, spending and deficit, as lines or dots. It reuses the plan scrolly's line-chart code and is the accountability series that only a multi-year dataset can show.
13. **Decide the repository name before the posts go out.** "png-budget2027-dataviz" will describe a multi-year dataset badly. Renaming it (for example to png-budget-data) keeps git and web redirects on GitHub, but the GitHub Pages address changes and the old one stops working. Rename before publishing links, or keep the name.
14. **Check whether people use it.** After about three months, look at GitHub's traffic page (it keeps only 14 days, so note the numbers monthly), Zenodo's view and download counts, issues raised, and citations. This shows whether the open-data positioning is working.

### Priority 3: later

15. **Context charts from data already in the repository:** the balance before interest (−K5.1 billion in 2020 to +K4.3 billion in 2027) and the interest trend (K1.9 billion in 2018 to K4.0 billion in 2027), both from Table 1 in fiscal_plan_full.csv.
16. **A data dictionary:** a data/README.md describing each CSV's columns and units, or a Frictionless datapackage.json.
17. **An UPDATING.md routine** for each new Budget: download, extract, run checks, update the change log, tag a release (new DOI). On the site, word this as an intention: "I intend to add each new Budget."
18. **Accessibility:** a short text summary of each scrolly for screen readers, and animations that respect prefers-reduced-motion.

**Not recommended:** more Sankeys; on-page tables (CSV downloads instead); outcome indicators beside spending; any AI-extracted figure that is not run through the checks.

## 5. Assumptions, open questions and what would change the conclusions

### Assumptions

- **Figures.** The numbers from the original request are taken as verified. The post adds only the 2020 deficit (K7.3 billion; revenue minus expenditure in Vol 1 Table 1), "13 times the surplus" (K3.3 billion ÷ K250 million) and "less than 1% of revenue" (K250 million ÷ K33.4 billion = 0.75%). Dataset counts (33 CSV files, 287 checks, 514 projects, 178 agencies, 68 plan lines) are from the repository's main branch on 6 December 2026.
- **Yearly updates are an intention, not a promise.** Every text says "I intend to add each new Budget".
- **Backfill.** The 2020 to 2026 Budgets will be added from Volume 1 first. If supplementary budgets are missing, the following year's Volume 1 supplies revised figures for that year.
- **"First since 2010"** relies on the PwC and KPMG commentaries.
- **Interest versus health is supporting detail, not a finding,** because all three commentaries already chart it.

### Open questions

1. **Why was the path for other taxes lowered?** The documents don't say. The post presents three possible reasons and invites comment.
2. **How much of the 60% of the capital budget that isn't capital formation still builds assets?** Volume 3A's economic split cannot show this.
3. **Will people reuse the data?** The positioning depends on it. Check usage after about three months (recommendation 14).
4. **Which past documents can be found?** If some 2020 to 2026 volumes are missing, the coverage file and site should say so.
5. **Repository name and DOI.** Both need your decision or your account (recommendations 4 and 13).
6. **Exchange rate** for the A$ conversions: use the rate on the day.

### What would change the conclusions

- **The findings:** if Treasury explains the lower path for other taxes as deliberate caution, "rewritten" becomes "made more realistic"; the post's "may reflect" wording allows for this. If the 2027 mid-year update shows non-resource tax beating the new plan, or the capital-formation share recovering, the foundations are broader than the 2027 documents imply.
- **The positioning:** if, after six months, nobody downloads, cites or corrects the data, put less into the data and more into short analysis posts.
- **The data:** if backfilling earlier years turns up classification breaks (as with teacher salaries in 2027), some series will need a "not comparable" flag rather than a single line.

## 6. Self-check

| Check | Result |
| --- | --- |
| Leads with open, checked, reusable data rather than charts or AI | Met: positioning line, findings box intro, post opening, primary post and Chart 1 all lead with the data |
| Three or four findings only this data can produce | Met: plan revision, capital composition, per person |
| Interest versus health not the headline | Met: appears only inside the per-person finding |
| Each key finding linked to its CSV | Met: findings box, blog post and chart captions |
| AI disclosure worded as requested | Met: "AI helped extract the tables; every figure is checked against Treasury's tables (287 checks)" in the post, social posts, chart footer and site recommendation 6 |
| Ends with a call to action | Met: post, primary post, carousel and video end with download, reuse, report errors |
| Site recommendations add citation and DOI, change log, backfill | Met: recommendations 4, 5 and 10 to 13, including the supplementary-budget workaround |
| Yearly updates promised only as an intention | Met: "I intend to add each new Budget" throughout |
| Claims grounded in verified or sourced figures; no policy prescriptions | Met: derived figures listed above; "may reflect" wording; no recommendations to government |
| Usable with minimal work | Met apart from the ⟦⟧ placeholders (A$, links, name, version, DOI) |

**Changed from the first version:** the blog post is now about 860 words, within DevPolicy's limit, and no longer has separate debt and interest–health sections; the commentaries cover both and the post links to them.
