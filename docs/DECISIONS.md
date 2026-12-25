# Decisions

Grouped by topic, newest first. Dates are 2026.

## Subtraction pass (25 Dec 2026)
The build had outrun publication: six phases done, no post submitted, no release, 92 open checklist boxes. These entries override older ones below.
- **One post, submitted first.** Dropped: the second post, carousel, video, chart-card set.
- **Deleted: tax calculator, stress-tester, US$ unit, projected-population option, US$ bond face value.** They held all 31 inputs that are not in the Budget documents, including a placeholder 2027 tax schedule. D32, D37, D38, D40 and D41 are retired; ids are not reused. The site now carries no unverified outside number.
- **Deleted: SankeyMATIC exports** (the site's own charts and CSVs replace them) and three old planning docs, `FILES_TO_COPY.md` and the phase logs in CLAUDE.md. All are in git history before 25 December 2026.
- **Repository keeps its name and URL.** Rejected: renaming, which would break links.
- **Post finding 2 reworded:** about half of the "capital" budget is running costs in both years; the fall from 49% to 40% is mostly a change of label [D17]. The post no longer says the plan leans more on resources in the long run [D10].
- **Hibernating, with a trigger:** Tok Pisin Brief (`docs/parked/tok-pisin/`; a fluent speaker's review), earlier Budgets (post submitted; then one year, Vol 1 only), MYEFO/FBO rows (Treasury publishes one), new site features (a reader or editor asks).
- **Watchlist:** bring the stress-tester back (from git) if an editor or reader asks how fragile the surplus is.
- **To restore the Tok Pisin Brief:** paste `brief.html` at the top of `<main>`, move `tok-pisin.js` to `site/` and load it just before `router.js`, append `tok-pisin.css` to `site.css`, and point `phase6_checks()` back at `index.html`. The router, print and glossary hooks are still there.

## Positioning and strategy
- **7 Dec: site becomes an interactive discussion paper (DevPolicy Discussion Paper standard), edition 2027.2.** Three reading depths (abstract + robustness-tagged findings; Sections 1-13; explorer + appendices). Six research questions (revenue, plan, outcomes, spending, debt, distribution). Why: an academic reference needs explicit questions, method, limitations and traceable derived figures. Rejected: keeping scroll-driven steps (replaced by figure "views" buttons, which are printable, citable by #fig-n and accessible); adding Sankeys (none added; new figures are bars/lines/scatter). Scrollytelling edition (2027.1) is recorded in the version history.
- **7 Dec: every derived number is registered** in `data/derived_figures.csv` (id, formula, inputs, sources, status) and linked from the text as Dn. New ones carry "awaiting author spot-check" until the user checks them.
- **7 Dec: comparisons only within Treasury's own documents** (plan vs plan, estimate vs outcome, table vs table, definition vs definition). No external data except the 2024 Census; no cross-country comparisons. IMF/OECD/PEFA cited for definitions only.
- **6 Dec: fully independent dataset, the author's own AI-assisted "supercolossal" reference work, with a Zenodo DOI.** Built only from Treasury documents. Rejected: using, crediting-as-base, or cross-checking against ANU/DevPolicy's PNG budget database (Claude had suggested positioning as building on it; user refused). Keep a one-line "how it differs" answer for editors (see REFERENCE).
- **6 Dec: lead with "open, checked PNG Budget data, reusable, updated yearly".** Findings are the hook, Sankeys are the explorer. Why: chatbot overviews and Big4 commentaries already cover headlines; checked multi-year data is hard to copy. Rejected: findings-only summary; exhaustive Sankeys as the main product. Yearly updates stated only as an intention.
- **6 Dec: backfill 2020-2026 from Treasury, starting with Vol 1 per year.** Supplementary budgets not essential (next year's Vol 1 reprints revised/supplementary; the year after, actuals). Label every number with version (original / supplementary-revised / actual) and source doc+table; show missing years openly.
- **4 Dec: 2026 Budget is the comparison baseline.** Rejected: 2020 as data baseline (2020 Medium posts are only a visual reference).

## Findings and content
- **7 Dec: two earlier statements revised.** (a) "40% of the PIP builds assets, down from 49%" depends on definition: counting capital transfers and existing assets, the share is 53.2% (2026) and 52.9% (2027) [D17]. Paper reports both; the robust finding is that ~47% is recurrent-type spending. (b) "The plan leans more on resources" holds for 2027 (28.9%) but not 2034 (2026 plan 21.1%, 2027 plan 21.5%: about the same) [D10]. Headline findings now: revenue jump and resource reliance; exact decomposition of the plan revision (lower assumed tax ratio); non-resource primary deficit; 2025 adjustment fell on capital and provincial grants; debt burden by measure and assumptions.
- **7 Dec: presentational choices kept but tested** (paper Table 1): interest/principal (keep, plus gross financing), tax swap and in-kind grants (keep, plus "core cash" alternative), sector classification (both, labelled), census population (keep, show 2-3% growth range), debt denominators (show GDP, non-resource GDP, revenue), tax-expenditure benchmark (show with and without GST zero-rating).
- **6 Dec: three headline findings only:** (1) 13-year plan revision: other tax K7.9bn lower by 2034, debt 2034 from repaid to K56.0bn; (2) 40% of K10.7bn PIP builds assets, down from 49%; (3) ~K3,250 per person. Each finding linked to its CSV. Interest vs health is supporting detail only (all three Big4 commentaries chart it).
- **4 Dec: strict 80/20 cut.** Kept four insights/figures (whole-budget Sankey, plan comparison line chart, per-person bars, capital stacked bar). Cut or deferred: K52.8bn appropriation/rollover view and bridge chart, tax expenditures, revenue detail Sankey, pass-through 14.7%, sector Sankey, cross-cutting +72%, creditors, provinces, debt-to-GDP denominator point, credibility chart. Test: not in PwC/KPMG/Deloitte, one memorable sentence, from 1-2 Treasury tables.
- **4 Dec: lead Post 2 with K52.8bn** was decided, then cut the same day: PwC shows the main appropriation bill is K32.2bn, so "Parliament is asked to appropriate K52.8bn" was risky.
- **4 Dec: provinces out of both posts** (later added to site explorer only).
- **4 Dec: keep Treasury's official classification** (teacher salaries in Education per Vol 1 T22). Site drill-downs use Vol 2A T1 (teacher salaries under Provinces); notes say which.
- **4 Dec: per-person uses 2024 census final count 10,185,363**, 2027 figures only (no 2026 comparison because of reclassification).
- **4 Dec: tax expenditures: use latest vintage only;** no year-on-year claims (figures revised between Budgets).

## Debt treatment
- **4 Dec: interest is spending; loan principal/refinancing is excluded** from revenue-to-spending flows (financing, not expenditure). Surplus shown as "Surplus (used to pay down debt)". Loan-funded projects count as spending; loans are not income. Only one flow diagram in the posts, with no overall-with-refinancing Sankey. Rejected: 2020 approach where Public Debt Charges swamped Administration.

## Posts and format
- **4 Dec: two-post DevPolicy series.** Post 1: whole-budget Sankey then revenue; Post 2: expenditure. ~800 words, two figures each. (The 6 Dec comms package instead drafted one ~860-word post: see Open questions in STATUS.)
- **4 Dec: follow DevPolicy's 2026 style guide,** not the user's 2020 Medium style.
- **4 Dec: plain-language, layperson voice** (user is not an expert).
- **4 Dec: disclose Claude use** in end-of-post disclosure, figure source lines, README and site. DevPolicy has no published AI policy. 6 Dec wording changed to put data first.
- **4 Dec: Treasury inconsistencies don't block publication;** note them neutrally.
- **4 Dec: A$ conversion at Bank of PNG mid-rate on drafting/submission day.**

## Site and visual design
- **6 Dec: site is fully interactive, Pudding.cool-style scrollytelling;** no static images on site; every chart has Save image (PNG 2x/SVG with title and source). User exports statics for posts. (PR 2, merged 6 Dec.)
- **7 Dec: tables allowed collapsed under figures and in appendices** (an academic reference needs the numbers on the page); still no new Sankeys.
- **4 Dec: Sankey-first, no on-page tables;** values only as diagram labels, tables as CSV downloads. User said there were too many numbers/tables. Don't add new visuals beyond this.
- **4 Dec: exhaustive explorer on site** (six chapters) while posts stay selective. Design own charts; don't copy 2020 graphs.
- **4 Dec: d3-sankey (what SankeyMATIC uses), vendored, no build step,** plus SankeyMATIC text exports. Rejected: heavy frameworks, CDN dependency.
- **4 Dec: index.html at repo root is the main page.**
- **14 Dec: real terms use Treasury's implicit GDP deflator, chained from the growth rates printed in the 2027 Budget's Table 1** (D31). No CPI series is in the repo; GDP levels were rejected because the 2026 level column reprints the 2026 Budget (fake 13% price jump in 2027).
- **14 Dec: per-person default = 2024 Census count;** projected 2027 population (2011–2024 growth, D32) is an opt-in sensitivity, not the default, so headline per-person figures match the paper.
- **14 Dec: outside numbers live only in `data/source/external_context.csv`** with a `verification_status`; never mixed into Treasury-reconciled CSVs. The US$ rate is a flagged placeholder until verified.
- **14 Dec: figures whose numbers are already ratios, ranks or per-cent shares (5, 6, 8, 10, 11, 12) and Figure 4's eight-year sums stay in their own units** with a quiet badge, rather than being converted into something misleading.
- **14 Dec: callouts are drawn inside the SVG** so Save image includes them (and omits them when Annotations is Off). Narrow screens use numbered markers plus a key.

## Tooling and repo
- **4 Dec: repo `n30dyn4m1c/png-budget2027-dataviz`** (replaced proposed `png-budget-sankey`). No PDFs committed. Code MIT, data CC BY 4.0. Tag a release per post.
- **4 Dec: Python static figures.** Plan said plotly; build used matplotlib.
- **4 Dec: blank-year rows in Vol 2A T1 and Vol 3A/3B placed to match printed totals,** flagged with a `placement` column and ≈ on site.

## Edition 2027.3 release (phase 6, 14 Dec 2026)
- Tok Pisin Brief replaces only the abstract and key findings; Figure 1, the tools and the takeaways stay in English (one page, as asked). Rejected: translating every figure headline (too much text to keep checked and reviewed).
- Every Tok Pisin number is a tagged span recomputed by check.py, and any other number fails the build. Rejected: copying numbers by hand from the English text (no guarantee they stay in step).
- Kept "sapelas"/"defisit" and "Public Investment Program" as loan words with glosses rather than inventing terms; flagged for the author's review.
- `lang=tpi` lives only on Brief hashes and English is omitted (same convention as `unit`). The language is kept in memory when leaving and returning to Brief.
- Print shows the whole paper whatever the reading mode; mode hiding became screen-only. This fixed a pre-existing bug where printing from Brief/Explorer/Audit lost the paper (the screen rule out-ranked the print override).
- datapackage.json row counts are verified by build_datapackage.py, not check.py, so the MYEFO/FBO drop-in workflow (build_paper_data → check) does not fail on a stale package.
- CITATION.cff credits the GitHub handle until the byline is decided; licence lists both CC-BY-4.0 (data, text, figures) and MIT (code).
- SVG figures made deterministic (no date, salted ids) so rebuilds do not churn the repository.

