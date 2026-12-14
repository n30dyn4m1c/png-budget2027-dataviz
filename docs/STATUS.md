# Status (as of 14 Dec 2026)

## Built and working
- Repo on `main` (PR 1 merged 4 Dec; PR 2 merged 6 Dec). GitHub Pages is live.
- 2027 data (+2026 comparison) in 24 source CSVs, 7 figure CSVs, 10 SankeyMATIC files.
- `check.py`: 573 checks, 0 fail, 9 noted (gaps in Treasury's own tables, see REFERENCE).
- **7 Dec (branch `claude/png-budget-academic-dataviz-vmeays`, PR open): site rebuilt as an interactive discussion paper (edition 2027.2, review draft).** Research questions, background, method, Sections 4-10 analysis with 14 figures (views + "Show the numbers" tables), presentational choices evaluated, limitations, conclusions, explorer, Appendices A-G. New `scripts/build_paper_data.py` (12 paper_*.csv, `data/derived_figures.csv` register D01-D29), `site/paper.js`, 99 new checks. Guess opener removed. Brief: `docs/discussion-paper.md`.
- Four post figures (matplotlib, 1000px/2x/SVG) and static drill-downs in `figures/detailed/`.
- Interactive site: discussion paper (above), six explorer tabs, Save image on every chart.
- Comms package (findings box, ~860-word DevPolicy post, social kit, 18 site recs): `docs/communication-package.md` (Claude Doc copy: https://claude.ai/artifact/XA2U7jtmEvjvTUfRYcgsj3)

- **13 Dec (edition 2027.3, phase 2 of 6):** Ctrl/Cmd+K omni-search over every agency, project line, province, tax break, plan line, figure and glossary term (`site/search.js`, lazy index `site/search-index.js|json`), and deep-linkable entity profiles (`site/entity-drawer.js`, `#entity/<type>/<id>`) with multi-year bars, shares, province ranks, Appendix 1 omission flags and a Source footer (volume, table, page, CSV line, Copy link, copy/download the CSV row). `check.py`: 418 checks (32 new search-index checks), 0 fail. New derived figure D30.

- **14 Dec (edition 2027.3, phase 3 of 6):** global unit switcher (Nominal K | Real 2027 K | % of GDP | Per person | US$; `?unit=` in every hash; `site/units.js`), three-tier figure cards on all 14 figures (finding-led headline, unit line, Copy link; on-chart callouts with an Annotations On/Off toggle; audit tray with Table / Sources & checks / Notes / Export tabs; `site/figure-card.js`), and inline glossary popovers (`site/glossary-tooltips.js`, 7 new glossary terms). Macro denominators isolated in `data/source/external_context.csv`; 2 rows need author verification (US$ rate placeholder, 2011 census). New derived figures D31 (deflator) and D32 (projected 2027 population). `check.py`: 451 checks (33 new unit checks), 442 ok, 9 noted, 0 fail.

- **14 Dec (edition 2027.3, phase 4 of 6):** task-matched Explorer charts in `site/explorer-viz.js`: Spending "Winners and losers" dumbbell (kina, log axis) / lollipop (per cent) with a searchable, sortable 178-agency table, and the sector flow as a sub-view; Projects zoomable treemap (sector → agency → project, filters for sector, funding, province, search), with the funding flow as a sub-view; Provinces 22-tile cartogram + population-vs-funding scatter; Debt borrowing/repayment timeline 2025–2032 by instrument with the 2028 sovereign bond milestone, plus interest ÷ revenue; 13-year plan grid of 16 small multiples opening the 68-line inspector. New derived figures D33–D35 and one `external_context.csv` row (bond US$ face value) await the author's check. 470 checks (461 ok, 9 noted, 0 fail). Known: paper Figures 10, 12, 13 and 14 still push the Plan tab ~200 px wide at 375 px (unchanged from before; Figure 11 and the new charts fixed).

- **14 Dec (edition 2027.3, phase 5 of 6):** fiscal tools in `site/fiscal-tools.js`: appropriation waterfall (Section 2.2, `#paper/fig-bridge`) from Vol 2A's K52.8bn to Vol 1's K33.1bn spending, with a K24.8m unexplained gap shown openly (D36); "What breaks the K250m surplus?" stress-tester (`#stress-test`, Brief and Paper; 4 presets, 5 sliders, Reset, exact formula box, debt-to-GDP); arrears chart (Table 23 history vs the K1,375m 2027 provision, D39); personal tax calculator (`#tax-calculator`) with PIT old vs new, illustrative GST exemption and a "Your 2027 tax receipt" from Table 22 (D40, D41). MYEFO/FBO hooks: `data/source/actuals_history.csv` (header only) switches on overlays in the stress-tester and plan grid when filled (README "Budget vs reality"). 28 new `external_context.csv` rows await the author's check (election allocation, illustrative presets, PIT schedules, 2027 PIT placeholder, GST, salary presets). D36–D41 await spot-check. 535 checks (526 ok, 9 noted, 0 fail).

- **14 Dec (edition 2027.3, phase 6 of 6, release): upgrade 2027.3 complete.** Tok Pisin Brief (`#brief?lang=tpi`, pill at the top of Brief, `site/tok-pisin.js`; every number tagged and recomputed by `check.py`; four `REVIEW_TOK_PISIN` blocks for the author's fluency check); print stylesheet `site/print.css` (A4, edition/date/URL/page numbers in the margins; fixed a pre-existing bug where printing from Brief, Explorer or Audit dropped the rest of the paper); `CITATION.cff` (validated against the CFF 1.2.0 schema); `scripts/build_datapackage.py` → `datapackage.json` (51 resources, validated with the `frictionless` tool); static figures regenerated (SVGs now deterministic; source credit reads the live check count); edition strings bumped to 2027.3; README documents the edition, the full pipeline and the GitHub About text. 573 checks (564 ok, 9 noted, 0 fail).

## In progress
- Nothing is being built. The user plans to upload 2020-2026 Budgets (may lack supplementary budgets).

## Next, in priority order
Your manual tasks are collected in `docs/CHECKLIST-FOR-HUMAN.md`.
0. **User spot-check of derived figures D01-D29** (`data/derived_figures.csv`, Appendix C on the site), then set status to "checked <date>" in `scripts/build_paper_data.py`. Priority: D17 and D10 (they revise earlier claims), D12, D15, D24.
0. Fill paper placeholders: byline (header + Appendix G citation), DOI, links to the PwC/KPMG/Deloitte commentaries; verify Appendix E references (IMF/OECD/PEFA titles and years); ask one PNG public-finance reader to review.
0. Post figure 2 (`figures/post2_fig2_capital_budget`) title "Less than half of the capital budget builds assets" and headline finding (2) in DECISIONS need the D17 caveat (broad share ~53% both years) before any post.
1. Fix site accuracy points (below) and reposition hero around open data; add findings box with CSV links (comms package recs 1-3, 6-7).
2. Update AI wording everywhere (byline, method, README, Save-image footer in `site/story.js`).
3. Make it citable: CITATION.cff and "How to cite" are done (2027.3); still to do: release tag (e.g. v2027.3) and Zenodo DOI (user must connect Zenodo).
4. CHANGELOG.md, "Data correction" issue template, footer with version and "Report an error".
5. Decide repo name before posts go out (rename changes the Pages URL).
6. Open Graph/Twitter card tags; update README and repo description (README still says "two-part DevPolicy Blog series").
7. Backfill 2020-2026: Vol 1 first; add `budget_year` and `version` columns, `coverage.csv`, extend checks to every document.
8. "Promises against results" chart (original vs revised vs actual).
9. Fill post placeholders (A$ conversions, PwC/KPMG/Deloitte links, byline, version, DOI), then submit.
10. Later: balance-before-interest and interest-trend charts, data dictionary, UPDATING.md, accessibility (text summaries, prefers-reduced-motion).
11. ~3 months after launch: check downloads, citations, issues.

## Known bugs and problems
- US$ unit uses a placeholder rate (0.24 US$ per kina) until the author verifies `fx_usd_per_kina`; the site shows a "provisional rate" warning meanwhile.
- 375 px: `#explorer/plan` has about 200 px of horizontal overflow from Figures 10 and 11's hidden SVG labels (already there before phase 3); Figure 10's group headings and Figure 13's x-axis title are cut off at 375 px.
(Fixed 7 Dec: "first since 2010" wording, guess-result claim, GST zero-rating note, AI wording in byline/export footer/SOURCE_CREDIT, per-person caveats now in Figure 8 notes.)
- Vol 2A T2 and Vol 1 T1 interest projections disagree by K0.4-0.9bn a year 2028-2030 [D29]; paper uses Vol 1 T1.
- Per-person source line should say: budgeted not spent; some health spending outside sector total; no 2026 comparison (reclassification).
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
