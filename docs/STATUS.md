# Status (as of 25 Dec 2026)

## Now
**Submit the DevPolicy post.** Nothing else is active. The 8 boxes are in `docs/CHECKLIST-FOR-HUMAN.md`, Part 1; the draft is in `docs/communication-package.md`.

No new site features, charts, tabs or tools until the post is submitted.

## Built and working
- Data: 26 source CSVs and 23 figure CSVs for the 2027 Budget with 2026 as comparison. `check.py`: 530 checks, 521 ok, 9 noted (gaps in Treasury's own tables), 0 failed.
- Site (edition 2027.3): discussion paper with 14 figures plus the appropriation bridge (2.2) and arrears chart (5.4), explorer, search, profiles, audit appendices. Live on GitHub Pages from `main`.
- Four post figures and static drill-downs in `figures/`.
- 39 registered derived figures; 3 checked by the author, 36 awaiting spot-check.
- History of the build: README "What is new in edition 2027.3", DECISIONS, and git.

## After the post is submitted
1. Spot-check the remaining derived figures and references (checklist Part 2).
2. Release `v2027.3` and Zenodo DOI, if not already done.
3. Add one earlier Budget, Volume 1 only, with `budget_year` and `version` columns.
4. About 3 months after launch, look at downloads, citations and issues before building anything more.

## Known problems
- 375 px: `#explorer/plan` overflows by about 200 px (hidden labels of paper Figures 10, 12, 13 and 14); Figure 10's group headings and Figure 13's x-axis title are cut off.
- Vol 2A T2 and Vol 1 T1 interest projections disagree by K0.4-0.9bn a year 2028-2030 [D29]; the paper uses Vol 1 T1.
- `data/sources.csv`: 2027 volumes link to the Treasury home page; direct links needed.
- Two PIP lines are both titled "Infrastructure Development Grant (Papua LNG)", K100m each (06211, 06635): possible duplicate, unconfirmed.
