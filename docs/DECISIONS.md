# Decisions

Grouped by topic, newest first. Dates are 2026.

## Positioning and strategy
- **6 Dec: fully independent dataset, the author's own AI-assisted "supercolossal" reference work, with a Zenodo DOI.** Built only from Treasury documents. Rejected: using, crediting-as-base, or cross-checking against ANU/DevPolicy's PNG budget database (Claude had suggested positioning as building on it; user refused). Keep a one-line "how it differs" answer for editors (see REFERENCE).
- **6 Dec: lead with "open, checked PNG Budget data, reusable, updated yearly".** Findings are the hook, Sankeys are the explorer. Why: chatbot overviews and Big4 commentaries already cover headlines; checked multi-year data is hard to copy. Rejected: findings-only summary; exhaustive Sankeys as the main product. Yearly updates stated only as an intention.
- **6 Dec: backfill 2020-2026 from Treasury, starting with Vol 1 per year.** Supplementary budgets not essential (next year's Vol 1 reprints revised/supplementary; the year after, actuals). Label every number with version (original / supplementary-revised / actual) and source doc+table; show missing years openly.
- **4 Dec: 2026 Budget is the comparison baseline.** Rejected: 2020 as data baseline (2020 Medium posts are only a visual reference).

## Findings and content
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
- **4 Dec: Sankey-first, no on-page tables;** values only as diagram labels, tables as CSV downloads. User said there were too many numbers/tables. Don't add new visuals beyond this.
- **4 Dec: exhaustive explorer on site** (six chapters) while posts stay selective. Design own charts; don't copy 2020 graphs.
- **4 Dec: d3-sankey (what SankeyMATIC uses), vendored, no build step,** plus SankeyMATIC text exports. Rejected: heavy frameworks, CDN dependency.
- **4 Dec: index.html at repo root is the main page.**

## Tooling and repo
- **4 Dec: repo `n30dyn4m1c/png-budget2027-dataviz`** (replaced proposed `png-budget-sankey`). No PDFs committed. Code MIT, data CC BY 4.0. Tag a release per post.
- **4 Dec: Python static figures.** Plan said plotly; build used matplotlib.
- **4 Dec: blank-year rows in Vol 2A T1 and Vol 3A/3B placed to match printed totals,** flagged with a `placement` column and ≈ on site.
