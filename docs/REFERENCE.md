# Reference

## Key 2027 figures (all checked; source in brackets)
- Revenue and grants K33,373.2m (Vol 1 T6); spending K33,123.2m (T7); surplus K250.0m (T7, T8), first since 2010 (per PwC/KPMG).
- Mining and petroleum tax K8,153.1m 2027 (T11); K7,905.1m 2026 Supplementary. K3.3bn above last year's forecast for 2027.
- Interest K4,003.0m (T7) / K4,002.8m (T22). Loan principal repaid ~K21,827.2m (Vol 2D vote 299), excluded from flows.
- 13-year plan (2026 vs 2027 Vol 1 T1): other tax 2034 K43.0bn -> K35.1bn; debt 2034 −K3.3bn -> K56.0bn. Debt 2026 K66.2bn (T1) vs K70.1bn (T8, after Supplementary).
- Education K4,688.7m, health K3,434.9m (T22). Population 10,185,363 (2024 census final). Per person ~K3,252: education K460, health K337, interest K393, administration K473.
- PIP capital formation: 2026 49% (K5,307.8m of K10,866.0m); 2027 40% (K4,322.3m of K10,715.9m) (Vol 3A T4). Broad definition (+ capital transfers + existing assets): 53.2% / 52.9% [D17], so the fall is mostly classification. Always state the definition.
- Donor grants K1,993.0m, 99% in kind (K24.1m cash) (T16). Tax swap K785.0m counted in revenue and spending. Debt K69.82bn (~40% GDP). Tax expenditures ~K6.4bn (2025), about half GST zero-rating mostly on exports.
- Dataset counts (25 Dec, edition 2027.3): 49 CSVs (26 source, 23 figure; all in datapackage.json), 530 checks (521 ok, 9 noted), 39 registered derived figures (D01-D39 less the retired D32, D37 and D38, and P01-P03), 178 agencies, 514 project lines, 68 plan lines, 30 tax breaks.

## Data quirks (handle these)
- Vol 1 in K millions; Vol 2/3 in K thousands.
- Vol 2A Table 2A revenue is stale/misaligned: use Vol 1 T6, T10-T16.
- Vol 2A T2 total (K52,547.6m) ≠ T1 (K52,844.3m) by K296.7m: use T1. Vol 2A T3 2030 column repeats 2029.
- Goods and services: K6,155.5m (T7, swap separate) / K6,940.7m (T19) / K7,710.7m (T22).
- Vol 1 T22 excludes GST/BMT transfers (K1,475.0m) and NTRA retained revenue (K655.9m).
- Teacher salaries (~K2.6bn): Education in Vol 1 T22, provincial grants in Vol 2D/2A T1.
- Vol 1 p.60 text says GoPNG PIP K6,257.0m but tables say K7,497.0m: use tables. T20 mislabels a 16.3% increase as "decrease". T13/T32 titles have wrong years.
- Vol 1 T21 partner rows short of printed totals by K58.9m grants, K248.4m loans, K122.0m counterpart: shown as "Not assigned to a partner".
- Noted checks: Vol 1 T1 2021 balance K226m gap (both Budgets); Appendix 1 totals omit NCD K3.849m town services grant (counted as personnel elsewhere) and Bougainville K156.0m from total recurrent grants.
- 2026 vs 2027 comparability: Provinces sector includes GST/BTT transfers in 2026 (T19) but not 2027; cross-cutting compare vote 207 to vote 207; tax-expenditure history revised between Budgets; 2026 appropriation total differs by vintage (K48,122.8m vs K46,845.8m).
- Vote 299 creditor lines combine interest and principal. 2025 external debt revalued +K3,117.7m (FX).
- Budget figures are estimates; 2025 revenue outturn 91% of budget, spending 92%.

## DevPolicy Blog rules (2026 guide)
Max 1,100 words, no subheadings, hyperlinks not footnotes, "%", Australian spelling, A$ (or US$) conversion on first kina mention, feature image 1000px, named author + 1-2 sentence bio + disclosure statement. Pitch editors first; publish within ~a month of the Budget; ask one PNG public-finance reader to check drafts.

## Voice
Interested citizen, not economist. "The Budget documents show…", "Treasury's own tables put this at…"; no verdicts ("fails", "proves"). Say what isn't known; credit PwC, KPMG, Deloitte. Explain terms on first use (capital formation = building roads, schools and other assets; 13-year plan = Treasury's long-term budget plan; Sankey = flow diagram). Rounded numbers, one per sentence, short sentences. Table refs and reconciliations go in captions/repo.

## Disclosure wording
- Current (14 Dec): "AI helped extract the tables; every figure is checked against Treasury's tables (530 checks)." The site reads the count from site/checks-summary.js; static figures read it from data/checks.csv (scripts/common.py SOURCE_CREDIT).
- Chart footer: "Data: PNG Treasury Budget tables · github.com/n30dyn4m1c/png-budget2027-dataviz · AI-assisted extraction, 530 checks · CC BY 4.0" (count read live from site/checks-data.js)
- End-of-post (4 Dec draft): "The author used Claude, an AI model made by Anthropic, to help extract and analyse figures from the 2026 and 2027 PNG Budget documents and to prepare the charts. Every figure was reconciled against the published Treasury tables linked in this post, and the analysis and conclusions are the author's own."
- Mention AI use in the submission email too.

## Debt caption (plain words)
"Interest on government debt is shown as spending. Repaying the loans themselves (about K21.8 billion in 2027, mostly refinanced with new short-term loans) is borrowing and repaying, not spending, so it is not shown. Loan-funded projects are counted as spending; the loans that pay for them are not counted as income."

## How it differs from ANU's database (for editors)
"An independent dataset built directly from Treasury's Budget documents, with original, revised and actual figures for each year, line-level detail, automated checks and an interactive explorer."

## What Big4 commentaries already cover (avoid)
PwC, KPMG, Deloitte ("Has the reckoning arrived?"): rollover, debt-to-GDP denominator effect, plan vintages to 2031, 2027 tax measures, sector shares, cross-cutting +72%, interest beside health, K10.7bn capital at face value, election/El Niño/fuel/Papua LNG. Borrowable with credit: Deloitte's note that the surplus lands as Papua LNG construction starts (like 2010 with PNG LNG); its warning that big sector changes are reclassification.

## Links
- Repo: https://github.com/n30dyn4m1c/png-budget2027-dataviz · Site: https://n30dyn4m1c.github.io/png-budget2027-dataviz/
- Claude Docs (will be archived with the project): plan https://claude.ai/artifact/VRcxu4TWUvg4jPiKsxMvaf, comms package https://claude.ai/artifact/XA2U7jtmEvjvTUfRYcgsj3, strategy/roadmap https://claude.ai/artifact/BwphZJGMaDKLYC87iXfGPB
- 2024 census: https://png.unfpa.org/sites/default/files/pub-pdf/2025-11/2024-National-Population-Census-Final-Figures%20%281%29.pdf
- 2020 Medium post (visual reference only): https://medium.com/png-data-insights/png-2020-national-budget-data-visualization-expenditure-ce24ec25c7e6

## Discussion-paper figures (7 Dec, edition 2027.2; all in `data/derived_figures.csv`, awaiting spot-check)
- Resource revenue K9,653.1m, 28.9% of revenue [D01-D02]; revenue +43.6% on 2025 outcome [D04].
- 2034 planned balance −K16,899m between plans: revenue −K11,168m (other tax −K7,925m), spending +K5,730m (capital +K4,727m, interest +K1,485m) [D06-D07]; other tax/non-resource GDP 2034 19.6% -> 15.9% [D27].
- Resource share 2034 21.1% (2026 plan) vs 21.5% (2027 plan), about the same [D10]: "leans more on resources" true for 2027 only.
- Primary balance +K4,253m (2.4% GDP) [D11]; non-resource primary balance −K5,400m (−4.6% non-resource GDP) [D12].
- 2025 outturn: revenue 91.4%, spending 92.1% of estimate; capital took 78.6% of the shortfall, provincial function grants 49.9% paid, wages 100.7% [D14-D15].
- Interest/revenue 13.7% (2018), 17.9% (2020), 12.0% (2027) [D18]; debt 59.8% of non-resource GDP, 209% of revenue [D19]; gross borrowing K21,577.1m (12.4% GDP) [D21].

## Further quirks found 7 Dec
- 2027 Vol 1 T1 spending lines omit the K785.0m tax swap in 2027 and miss the total by −K81m (2024) and +K8m (2025): "noted" checks.
- Vol 2A T2 interest projections exceed Vol 1 T1 by K377m/K752m/K864m (2028-2030) [D29].
- T1 projected debt changes equal minus the balance exactly 2028-2034: no stock-flow adjustment assumed, though 2019-2025 had +K4,125.8m [D13].
