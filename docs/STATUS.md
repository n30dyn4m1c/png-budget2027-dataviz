# Status (as of 6 Dec 2026)

## Built and working
- Repo on `main` (PR 1 merged 4 Dec; PR 2 merged 6 Dec). GitHub Pages is live.
- 2027 data (+2026 comparison) in 24 source CSVs, 7 figure CSVs, 10 SankeyMATIC files.
- `check.py`: 287 checks, 0 fail, 5 noted (gaps in Treasury's own tables, see REFERENCE).
- Four post figures (matplotlib, 1000px/2x/SVG) and static drill-downs in `figures/detailed/`.
- Interactive site: guess opener, four scrollies, six explorer tabs, Save image on every chart, method and data section.
- Comms package (findings box, ~860-word DevPolicy post, social kit, 18 site recs): `docs/communication-package.md` (if copied) and Claude Doc https://claude.ai/artifact/XA2U7jtmEvjvTUfRYcgsj3

## In progress
- Nothing is being built. The user plans to upload 2020-2026 Budgets (may lack supplementary budgets).

## Next, in priority order
1. Fix site accuracy points (below) and reposition hero around open data; add findings box with CSV links (comms package recs 1-3, 6-7).
2. Update AI wording everywhere (byline, method, README, Save-image footer in `site/story.js`).
3. Make it citable: CITATION.cff, "How to cite" line, first release tag (e.g. v2027.1), Zenodo DOI (user must connect Zenodo).
4. CHANGELOG.md, "Data correction" issue template, footer with version and "Report an error".
5. Decide repo name before posts go out (rename changes the Pages URL).
6. Open Graph/Twitter card tags; update README and repo description (README still says "two-part DevPolicy Blog series").
7. Backfill 2020-2026: Vol 1 first; add `budget_year` and `version` columns, `coverage.csv`, extend checks to every document.
8. "Promises against results" chart (original vs revised vs actual).
9. Fill post placeholders (A$ conversions, PwC/KPMG/Deloitte links, byline, version, DOI), then submit.
10. Later: balance-before-interest and interest-trend charts, data dictionary, UPDATING.md, accessibility (text summaries, prefers-reduced-motion).
11. ~3 months after launch: check downloads, citations, issues.

## Known bugs and problems
- `index.html` says "first planned surplus in years" (twice); should be "first since 2010".
- `site/story.js` guess result says "Most people guess lower." with no data behind it. Comms package also proposes changing the guess question to the capital budget (K40 of K100).
- Tax-breaks section doesn't say about half of K6.4bn is GST zero-rating, mostly on exports.
- Per-person source line should say: budgeted not spent; some health spending outside sector total; no 2026 comparison (reclassification).
- AI wording still "Analysis by the author with Claude (Anthropic)" (`index.html` byline, `site/story.js` export footer, `scripts/common.py` SOURCE_CREDIT).
- `data/sources.csv`: 2027 volumes link to Treasury home page; direct link TODO.
- New derived figures in the comms package need the user's spot-check: balance before interest (+K0.5bn 2025 to +K4.3bn 2027), mining/petroleum dividends ~K1.6bn below last year's plan, interest roughly doubled since 2018.
- Two PIPs both titled "Infrastructure Development Grant (Papua LNG)" K100m each (06211, 06635): possible duplicate, unconfirmed.

## Open questions (user to answer)
- One DevPolicy post (~860 words, comms package) or the two-post series (memory/plan)?
- Rename repo (e.g. `png-budget-data`) or keep the name?
- Zenodo DOI setup and release version naming.
- Byline name, 1-2 sentence bio, affiliations disclosure for DevPolicy.
- Which 2020-2026 documents can be found; how far back to go.
- Exchange rate date for A$ conversions.
