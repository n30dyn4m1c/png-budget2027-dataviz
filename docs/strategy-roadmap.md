# PNG Budget Open Data: Strategy and Roadmap

Copied from the Claude Doc https://claude.ai/artifact/BwphZJGMaDKLYC87iXfGPB (6 Dec 2026), which is archived with the Claude project.

## Positioning
The main contribution is an independent, checked, machine-readable dataset of PNG's National Budgets, built from Treasury's own documents and updated every year. Key findings and diagrams sit on top of it.

- **Data is the core.** CSV tables, each tied to its Treasury source table, with automated checks (287 for 2027).
- **Key findings are the hook.** Three or four insights that only this dataset can produce. They bring readers in.
- **Sankeys are the explorer.** The existing drill-down diagrams stay as a way to browse the data. Building more of them is low priority.
- **Goal:** a large reference work that people cite and build on, rather than a one-off commentary.

The Big4 commentaries (PwC, KPMG, Deloitte) and any chatbot overview already cover the headline numbers. A findings-only piece would compete with free, fast and good-enough work.

## What a chatbot can't easily copy
1. **Trustworthy numbers.** A chatbot reading the Budget PDFs gives figures that sound right but change between runs and can't be checked. This dataset ties every figure to a source table and checks it. Known traps it handles: Volumes 2 and 3 are in thousands of kina while Volume 1 is in millions, and the Volume 2A revenue table is out of date.
2. **Comparisons over time.** Findings such as the change in Treasury's 13-year plan between the 2026 and 2027 Budgets need several years of documents lined up. This advantage grows with every year added.
3. **Planned versus actual.** Each year's original, revised and actual figures side by side show how forecasts and promises held up.
4. **Being the source people cite.** If students, journalists, MPs' staff and donor analysts start from these CSVs, the work gets built on rather than repeated.
5. **Openness about method.** AI-assisted extraction, with every figure checked against Treasury's tables and the checks published.

## Decisions made
| Date | Decision |
| --- | --- |
| 6 Dec 2026 | Lead with checked open data, with findings as the hook and Sankeys as the explorer. |
| 6 Dec 2026 | Extend the dataset back from 2026 to about 2020, sourced from Treasury's published Budgets. |
| 6 Dec 2026 | Fully independent: built only from Treasury documents. ANU's PNG budget database is not used, relied on or cross-checked. |
| 6 Dec 2026 | It is the author's own AI-assisted reference work, and it will carry a DOI. |

DevPolicy's editors will probably ask how this differs from ANU's database. A ready one-line answer: "An independent dataset built directly from Treasury's Budget documents, with original, revised and actual figures for each year, line-level detail, automated checks and an interactive explorer."

## Backfilling 2020 to 2026
Supplementary budgets are not essential. Each year's Budget Volume 1 reprints the year before as revised or supplementary figures, and the year before that as actuals. For example, the 2027 Volume 1 gives 2026 Supplementary figures, such as mining and petroleum tax of K7,905.1m.

| Version | Where it comes from |
| --- | --- |
| Original | That year's Budget |
| Supplementary or revised | The next year's Budget, Volume 1 |
| Actual | The Budget two years later, Volume 1 |

Supplementary budget documents would add only extra detail, such as figures by agency.

Rules for the backfill:
- Start with Volume 1 for each year. Most series (revenue, spending, the 13-year plan, debt) come from its tables. Add Volumes 2 and 3 only when a series needs them.
- Label every figure with its version (original, supplementary or revised, actual) and its source document and table.
- Show missing years openly on the site. A gap of a year or two is fine.
- Source past Budgets from Treasury's website.

## Citability
The dataset gets a DOI through Zenodo's GitHub integration. Each GitHub release is archived automatically and gets its own citable version.
- A "How to cite" line on the site and in the README.
- Versioned releases: one per yearly update, plus one per blog post.
- A public change log of corrections, and an invitation to readers to report errors.
- Licences stay as they are: CC BY 4.0 for data, MIT for code.

## Comms implications
- Lead with "open, checked data anyone can reuse", not with the charts or with AI.
- Link every key finding to the exact CSV it came from.
- Keep to the findings only this data can produce: the 13-year-plan revision, the 40% of the capital budget that builds assets, and spending per person.
- Word the AI disclosure as a strength: "AI helped extract the tables, and every figure is checked against Treasury's tables."
- End with a call to action: download it, reuse it, report errors.
- Promise yearly updates only if they will happen.

## Roadmap
- [ ] Upload the Treasury Budgets for 2026 back to 2020, starting with Volume 1 of each year
- [ ] Extend the extraction and checks to each new year, with version and source labels on every figure
- [ ] Add multi-year series to the site, with missing years marked
- [ ] Add a planned-versus-actual view for revenue and spending
- [ ] Set up Zenodo and tag the first versioned release with a DOI
- [ ] Add a "How to cite" line, a change log and a way to report errors
- [ ] Publish the posts, linking each finding to its CSV
- [ ] A few months after launch, check whether people download, cite or correct the data

Open questions:
- Which earlier years can be found on Treasury's website, and which are missing?
- How far back is worth going: 2020, or earlier if documents exist?
