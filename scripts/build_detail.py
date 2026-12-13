"""Build the detailed drill-down data used by the website and the static fallbacks.

Outputs
  data/figures/detail_revenue_tree.csv     parent, child, value (Total -> type -> group -> tax)
  data/figures/detail_spending_tree.csv    parent, child, value (Total -> sector -> agency)
  data/figures/detail_partners.csv         grants, loans and counterpart funds by partner
  data/sankeymatic/*.txt                   the same flows in SankeyMATIC's text format
  site/data.json, site/data.js             everything the web page draws

Run:  python scripts/build_detail.py   (after build_data.py)
"""

import json

import pandas as pd

from common import FIGDATA, ROOT, SOURCE

SANKEYMATIC = ROOT / "data" / "sankeymatic"
SITE = ROOT / "site"

REV_ROOT = "Total revenue and grants"
SPEND_ROOT = "Total spending (excl. loan repayments)"
INTEREST = "Interest on debt"

# Plain-language sector names for Vol 2A Table 1 sectors.
SECTOR_NAMES = {
    "Economic": "Economic",
    "Infrastructure": "Infrastructure",
    "Social Services": "Social services",
    "Law and Order": "Law and order",
    "Administrative": "Administration",
    "Provinces": "Provinces",
}


# ------------------------------------------------------------------ revenue
def revenue_tree():
    rev = pd.read_csv(SOURCE / "revenue_detail_2027.csv")
    rows = []
    for l1, g1 in rev.groupby("level1", sort=False):
        rows.append((REV_ROOT, l1, g1["value_kina_m"].sum(), "", g1["table"].iloc[0]))
        for l2, g2 in g1.groupby("level2", sort=False):
            rows.append((l1, l2, g2["value_kina_m"].sum(), "", ", ".join(sorted(set(g2["table"])))))
            for _, r in g2.dropna(subset=["level3"]).iterrows():
                # Grants are split into "In kind" and "Cash" under two parents; keep names unique.
                child = r["level3"]
                if l1 == "Grants":
                    child = f"{child} ({'governments' if 'governments' in l2 else 'international organisations'})"
                rows.append((l2, child, r["value_kina_m"], "", r["table"]))
    df = pd.DataFrame(rows, columns=["parent", "child", "value_kina_m", "note", "table"])
    df["value_kina_m"] = df["value_kina_m"].round(1)
    df["doc"] = "2027 Vol 1"
    df.to_csv(FIGDATA / "detail_revenue_tree.csv", index=False)
    return df


# ------------------------------------------------------------------ spending
def spending_tree():
    ag = pd.read_csv(SOURCE / "agency_2027.csv", dtype={"vote": str})
    debt = pd.read_csv(SOURCE / "debt_service_2027.csv").set_index("item")["value_kina_m"]
    interest = debt["Interest payments and borrowing related charges"]
    principal = debt["Domestic debt: repayment of principal"] + debt["Foreign debt: repayment of principal"]

    body = ag[ag["agency"] != "SECTOR TOTAL"].copy()
    rows = []
    for sector, g in body.groupby("sector", sort=False):
        name = SECTOR_NAMES[sector]
        g = g[g["value_kina_m"] > 0]
        if sector == "Administrative":
            g = g[g["vote"] != "299"]  # debt charges handled below
        rows.append((SPEND_ROOT, name, g["value_kina_m"].sum(), "2027 Vol 2A Table 1"))
        for _, r in g.sort_values("value_kina_m", ascending=False).iterrows():
            rows.append((name, r["agency"], r["value_kina_m"], "2027 Vol 2A Table 1"))
    rows.append((SPEND_ROOT, INTEREST, interest, "2027 Vol 2D vote 299"))
    rows.append((INTEREST, "Domestic interest", 2386.0, "2027 Vol 2D vote 299"))
    rows.append((INTEREST, "Foreign interest", 1585.9, "2027 Vol 2D vote 299"))
    rows.append((INTEREST, "Borrowing charges", 30.8, "2027 Vol 2D vote 299"))
    df = pd.DataFrame(rows, columns=["parent", "child", "value_kina_m", "source"])
    df["value_kina_m"] = df["value_kina_m"].round(1)
    df = tidy_names(df)
    df.to_csv(FIGDATA / "detail_spending_tree.csv", index=False)
    return df, principal


# Spelling slips in the printed agency names, fixed for display only (also used by the search index).
NAME_FIXES = {
    "Small & Medium Entreprises Corporation": "Small & Medium Enterprises Corporation",
    "Kokonas Indastry Kopration": "Kokonas Indastri Koporesen",
    "Civil Aviation Safty Authority": "Civil Aviation Safety Authority",
    "Office of Library and Archiives": "Office of Library and Archives",
    "Morobe PHA": "Morobe Provincial Health Authority",
    "Dept of Defence": "Department of Defence",
    "Treasury and Finance - Public Debt Charges": "Public Debt Charges",
}


def tidy_names(df):
    """Fix spelling slips in the printed agency names, for display only."""
    df["child"] = df["child"].replace(NAME_FIXES)
    return df


# ------------------------------------------------------------------ partners
def partners():
    p = pd.read_csv(SOURCE / "partners_2027.csv")
    printed = p[p["partner"] == "TOTAL (as printed)"].iloc[0]
    body = p[p["partner"] != "TOTAL (as printed)"].copy()
    gap = {c: round(printed[c] - body[c].sum(), 1) for c in ("grants", "loans", "counterpart")}
    body = pd.concat(
        [body, pd.DataFrame([{"partner": "Not assigned to a partner in Table 21", **gap,
                              "doc": "2027 Vol 1", "table": "Table 21", "page": 61}])],
        ignore_index=True,
    )
    body["total"] = (body["grants"] + body["loans"] + body["counterpart"]).round(1)
    body = body[["partner", "grants", "loans", "counterpart", "total", "doc", "table", "page"]]
    body.to_csv(FIGDATA / "detail_partners.csv", index=False)
    return body, gap


# ------------------------------------------------------------------ SankeyMATIC
def sankeymatic(name, title, flows, note):
    """Write flows as SankeyMATIC text: 'Source [value] Target', one per line."""
    SANKEYMATIC.mkdir(parents=True, exist_ok=True)
    lines = [
        f"// {title}",
        "// Paste into https://sankeymatic.com/build/ (values in kina millions).",
        f"// {note}",
        "// Data: github.com/n30dyn4m1c/png-budget2027-dataviz (CC BY 4.0)",
        "",
    ]
    for s, t, v in flows:
        lines.append(f"{s} [{v:.1f}] {t}")
    (SANKEYMATIC / f"{name}.txt").write_text("\n".join(lines) + "\n")


def main():
    f1 = pd.read_csv(FIGDATA / "fig1_budget_flows.csv")
    rev = revenue_tree()
    spend, principal = spending_tree()
    part, gap = partners()

    sankeymatic("post1_fig1_whole_budget", "PNG 2027 Budget on one page",
                f1[["source", "target", "value_kina_m"]].itertuples(index=False),
                "Source: 2027 Vol 1 Tables 6, 7, 11, 13-16. Loan principal (K21.8bn) not shown.")
    sankeymatic("detail_revenue", "Where PNG's 2027 revenue comes from",
                rev[["child", "parent", "value_kina_m"]].itertuples(index=False),
                "Source: 2027 Vol 1 Tables 6, 11-16. Flows run from each item into its group.")
    sankeymatic("detail_spending_by_sector", "PNG 2027 spending by sector",
                spend[spend["parent"] == SPEND_ROOT][["parent", "child", "value_kina_m"]].itertuples(index=False),
                f"Source: 2027 Vol 2A Table 1; Vol 2D vote 299. Excludes K{principal:,.1f}m of loan principal repayments.")
    for sector in spend.loc[spend["parent"] == SPEND_ROOT, "child"]:
        sub = spend[spend["parent"] == sector]
        slug = sector.lower().replace(" ", "_")
        sankeymatic(f"detail_spending_{slug}", f"PNG 2027 spending: {sector}",
                    sub[["parent", "child", "value_kina_m"]].itertuples(index=False),
                    "Source: 2027 Vol 2A Table 1 (Vol 2D vote 299 for interest).")

    # One JSON for the website.
    SITE.mkdir(exist_ok=True)
    fig3 = pd.read_csv(FIGDATA / "fig3_per_person.csv")
    fig2 = pd.read_csv(FIGDATA / "fig2_fiscal_plans.csv")
    fig4 = pd.read_csv(FIGDATA / "fig4_capital_budget.csv")
    data = {
        "whole": f1.to_dict(orient="records"),
        "revenue": {"root": REV_ROOT, "links": rev[["parent", "child", "value_kina_m"]].to_dict(orient="records")},
        "spending": {"root": SPEND_ROOT, "principal_excluded": round(principal, 1),
                     "links": spend[["parent", "child", "value_kina_m"]].to_dict(orient="records")},
        "partners": {"rows": part.drop(columns=["doc", "table", "page"]).to_dict(orient="records"), "gap": gap},
        "perPerson": fig3[["category", "kina_m", "kina_per_person"]].to_dict(orient="records"),
        "plans": fig2.to_dict(orient="records"),
        "capital": fig4[["budget", "category", "value_kina_m", "share"]].to_dict(orient="records"),
    }
    (SITE / "data.json").write_text(json.dumps(data, indent=1))
    # Same data as a script, so the page also works when opened from disk.
    (SITE / "data.js").write_text("window.BUDGET = " + json.dumps(data) + ";\n")
    print("Wrote detail CSVs, SankeyMATIC files and site/data.json")


if __name__ == "__main__":
    main()
