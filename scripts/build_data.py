"""Build one tidy CSV per figure from the transcribed Treasury tables.

Inputs:  data/source/*.csv   (values typed from the Budget volumes, with table and page)
Outputs: data/figures/*.csv  (exactly what each figure draws)

Run:  python scripts/build_data.py
"""

import pandas as pd

from common import FIGDATA, POPULATION_FILE, SOURCE


def population():
    pop = pd.read_csv(POPULATION_FILE)
    return int(pop.loc[pop["item"] == "total_population_2024_census", "value"].iloc[0])


# ---------------------------------------------------------------- Figure 1
def fig1_budget_flows():
    """Revenue heads -> total -> spending types, 2027 Budget (Vol 1 Tables 6-16, 7).

    Interest is spending. Loan principal (refinancing) is not shown: it is
    financing, not spending, and is not in Table 7.
    """
    rev = pd.read_csv(SOURCE / "revenue_2027.csv")
    exp = pd.read_csv(SOURCE / "expenditure_2027.csv")

    def r(item):
        return rev.loc[rev["item"] == item, "value_kina_m"].sum()

    def e(item):
        return exp.loc[exp["item"] == item, "value_kina_m"].sum()

    named_tax = [
        "Mining and petroleum taxes",
        "Personal income tax",
        "Company tax",
        "GST (net of refunds)",
        "Excise duty",
        "Import excise",
    ]
    tax_rows = rev[~rev["group"].isin(["Non-tax revenue", "Grants"])]
    other_tax = tax_rows.loc[~tax_rows["item"].isin(named_tax), "value_kina_m"].sum()

    total = "Total revenue and grants"
    left = [
        ("Mining and petroleum tax", r("Mining and petroleum taxes"), "resource_tax", "Table 11"),
        ("Personal income tax", r("Personal income tax"), "other_tax", "Table 11"),
        ("Company tax", r("Company tax"), "other_tax", "Table 11"),
        ("GST (after refunds)", r("GST (net of refunds)"), "other_tax", "Table 13"),
        ("Excise", r("Excise duty") + r("Import excise"), "other_tax", "Table 13"),
        ("Other taxes", other_tax, "other_tax", "Tables 11-14"),
        ("Dividends, fees and other", r("Other revenue (non-tax)"), "neutral", "Table 15"),
        ("Donor grants", r("Donor grants"), "grants", "Table 16"),
    ]
    spending_total = exp["value_kina_m"].sum()
    revenue_total = sum(v for _, v, _, _ in left)
    right = [
        ("Wages and salaries", e("Compensation of employees"), "running", "Table 7"),
        ("Goods and services", e("Goods and services"), "running", "Table 7"),
        ("Tax swap (bookkeeping)", e("Liabilities to tax debt swap"), "neutral", "Table 7"),
        ("Agencies spending fees they keep", e("NTR agency expenditure from retained revenue"), "running", "Table 7"),
        (
            "Grants and GST to provinces",
            e("Provincial functional grants") + e("GST and bookmakers transfers"),
            "provinces",
            "Table 7",
        ),
        ("Interest on debt", e("Interest payment (debt service)"), "interest", "Table 7"),
        ("Government-funded projects", e("GoPNG PIP"), "projects", "Table 7"),
        ("Donor-funded projects", e("Donor support grants"), "projects", "Table 7"),
        ("Loan-funded projects", e("Concessional loans"), "projects", "Table 7"),
        ("Surplus (used to pay down debt)", 250.0, "ink", "Table 7 / Table 8"),
    ]
    rows = [
        dict(source=n, target=total, value_kina_m=round(v, 1), role=c, doc="2027 Vol 1", table=t)
        for n, v, c, t in left
    ] + [
        dict(source=total, target=n, value_kina_m=round(v, 1), role=c, doc="2027 Vol 1", table=t)
        for n, v, c, t in right
    ]
    df = pd.DataFrame(rows)
    df.to_csv(FIGDATA / "fig1_budget_flows.csv", index=False)
    return df, revenue_total, spending_total


# ---------------------------------------------------------------- Figure 2
def year_status(budget, year):
    """Whether a column in each Table 1 is an outcome, a budget or a projection."""
    last_actual = 2024 if budget == 2026 else 2025
    if year <= last_actual:
        return "outcome"
    if year <= budget:
        return "budget"
    return "projection"


def fig2_fiscal_plans():
    plan = pd.read_csv(SOURCE / "fiscal_plan_13yr.csv")
    keep = plan[plan["item"].isin(["tax_excl_mpt", "mpt", "debt", "total_revenue", "total_expenditure"])]
    wide = keep.pivot_table(index=["budget", "year"], columns="item", values="value_kina_m").reset_index()
    wide["status"] = [year_status(b, y) for b, y in zip(wide["budget"], wide["year"])]
    wide = wide[["budget", "year", "status", "mpt", "tax_excl_mpt", "debt", "total_revenue", "total_expenditure"]]
    wide.to_csv(FIGDATA / "fig2_fiscal_plans.csv", index=False)
    return wide


# ---------------------------------------------------------------- Figure 3
def fig3_per_person():
    sec = pd.read_csv(SOURCE / "sector_2027.csv")
    exp = pd.read_csv(SOURCE / "expenditure_2027.csv")
    pop = population()

    def e(item):
        return exp.loc[exp["item"] == item, "value_kina_m"].sum()

    labels = {
        "Administration": "Administration",
        "Community and culture": "Community and culture",
        "Cross-cutting": "Cross-cutting (central pool)",
        "Economic": "Economic",
        "Education": "Education",
        "Health": "Health",
        "Law and justice": "Law and justice",
        "Provinces": "Provinces",
        "Transport": "Transport",
        "Utilities": "Utilities",
        "Interest payments": "Interest on debt",
    }
    rows = [
        dict(category=labels[s], kina_m=v, table="2027 Vol 1 Table 22")
        for s, v in zip(sec["sector"], sec["total_kina_m"])
    ]
    rows.append(
        dict(category="GST and betting tax passed to provinces", kina_m=e("GST and bookmakers transfers"),
             table="2027 Vol 1 Table 7 (excluded from Table 22)")
    )
    rows.append(
        dict(category="Agencies spending fees they keep", kina_m=e("NTR agency expenditure from retained revenue"),
             table="2027 Vol 1 Table 7 (excluded from Table 22)")
    )
    df = pd.DataFrame(rows)
    df["population_2024_census"] = pop
    df["kina_per_person"] = (df["kina_m"] * 1e6 / pop).round(0)
    df = df.sort_values("kina_m", ascending=False).reset_index(drop=True)
    df.to_csv(FIGDATA / "fig3_per_person.csv", index=False)
    return df


# ---------------------------------------------------------------- Figure 4
def fig4_capital_budget():
    pip = pd.read_csv(SOURCE / "pip_economic.csv")
    groups = {
        "Capital formation": "Building roads, buildings and other assets",
        "Goods and other services": "Goods and services (running costs)",
        "Capital transfers": "Grants and transfers",
        "Current transfers": "Grants and transfers",
        "Personal emoluments": "Wages and existing assets",
        "Acquisition of existing assets": "Wages and existing assets",
    }
    pip["category"] = pip["item"].map(groups)
    df = pip.groupby(["budget", "category"], as_index=False)["value_kina_m"].sum()
    df["share"] = (df["value_kina_m"] / df.groupby("budget")["value_kina_m"].transform("sum")).round(4)
    df["source"] = df["budget"].astype(str) + " Vol 3A Table 4"
    df.to_csv(FIGDATA / "fig4_capital_budget.csv", index=False)
    return df


def main():
    FIGDATA.mkdir(parents=True, exist_ok=True)
    fig1_budget_flows()
    fig2_fiscal_plans()
    fig3_per_person()
    fig4_capital_budget()
    print("Wrote", ", ".join(sorted(p.name for p in FIGDATA.glob("*.csv"))))


if __name__ == "__main__":
    main()
