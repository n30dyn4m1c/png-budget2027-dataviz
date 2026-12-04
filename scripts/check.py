"""Reconcile every figure's numbers against totals printed in the Treasury tables.

Writes data/checks.csv and exits with an error if any check is off by more
than its tolerance (K1m unless stated). Rounding gaps under K1m are expected:
Treasury rounds each line to one decimal place.

Run:  python scripts/check.py   (after build_data.py)
"""

import sys

import pandas as pd

from common import FIGDATA, ROOT, SOURCE

TOL = 1.0  # kina millions

# Gaps that are in Treasury's own printed tables, not in our transcription.
# They are recorded as "noted" and do not fail the run. None affects a figure.
KNOWN = {
    "2026 plan 2021: revenue - spending = balance":
        "Table 1 prints 2021 revenue 13,635, spending 20,131 and balance -6,270 (difference -6,496); same in both Budgets. Not used in any figure.",
    "2027 plan 2021: revenue - spending = balance":
        "Table 1 prints 2021 revenue 13,635, spending 20,131 and balance -6,270 (difference -6,496); same in both Budgets. Not used in any figure.",
}

checks = []


def check(name, computed, published, reference, tol=TOL):
    gap = round(computed - published, 1)
    status = "ok" if abs(gap) <= tol else ("noted" if name in KNOWN else "FAIL")
    checks.append(
        dict(check=name, computed=round(computed, 1), published=published, gap=gap,
             tolerance=tol, status=status, published_in=reference, note=KNOWN.get(name, "") if status != "ok" else "")
    )


def main():
    rev = pd.read_csv(SOURCE / "revenue_2027.csv")
    exp = pd.read_csv(SOURCE / "expenditure_2027.csv")
    sec = pd.read_csv(SOURCE / "sector_2027.csv")
    plan = pd.read_csv(SOURCE / "fiscal_plan_13yr.csv")
    pip = pd.read_csv(SOURCE / "pip_economic.csv")
    f1 = pd.read_csv(FIGDATA / "fig1_budget_flows.csv")
    f3 = pd.read_csv(FIGDATA / "fig3_per_person.csv")
    f4 = pd.read_csv(FIGDATA / "fig4_capital_budget.csv")

    g = rev.groupby("group")["value_kina_m"].sum()

    # Revenue (Vol 1 Tables 6, 11, 13, 14)
    check("Taxes on income, profits and capital gains", g["Taxes on income"], 19668.3, "2027 Vol 1 Table 6/11")
    check("Taxes on goods and services", g["Taxes on goods and services"], 7473.1, "2027 Vol 1 Table 6/13")
    check("Taxes on international trade", g["Taxes on international trade"], 840.0, "2027 Vol 1 Table 6/14")
    tax = rev[~rev["group"].isin(["Non-tax revenue", "Grants"])]["value_kina_m"].sum()
    check("Total tax revenue", tax, 27984.0, "2027 Vol 1 Table 6")
    check("GST = provinces + ports - refunds", 3341.3 + 2415.3 - 1214.1,
          rev.loc[rev["item"] == "GST (net of refunds)", "value_kina_m"].iloc[0], "2027 Vol 1 Table 13")
    check("Total revenue and grants", rev["value_kina_m"].sum(), 33373.2, "2027 Vol 1 Table 6")

    # Expenditure (Vol 1 Table 7)
    check("Operational component", exp.loc[exp["group"] == "Operational", "value_kina_m"].sum(), 20966.3,
          "2027 Vol 1 Table 7")
    capital = exp.loc[exp["item"].isin(["GoPNG PIP", "Donor support grants", "Concessional loans"]), "value_kina_m"].sum()
    check("Capital investment component", capital, 10716.0, "2027 Vol 1 Table 7")
    check("Total expenditure and net lending", exp["value_kina_m"].sum(), 33123.2, "2027 Vol 1 Table 7")
    check("Revenue minus spending = surplus", rev["value_kina_m"].sum() - exp["value_kina_m"].sum(), 250.0,
          "2027 Vol 1 Tables 6, 7, 8")

    # Figure 1 balances on both sides of the middle node
    left = f1.loc[f1["target"] == "Total revenue and grants", "value_kina_m"].sum()
    right = f1.loc[f1["source"] == "Total revenue and grants", "value_kina_m"].sum()
    check("Fig 1 inflows = total revenue and grants", left, 33373.2, "2027 Vol 1 Table 6")
    check("Fig 1 outflows = spending + surplus", right, 33373.2, "2027 Vol 1 Tables 7, 8")

    # Sector table (Vol 1 Table 22)
    body = sec[sec["sector"] != "Interest payments"]
    check("Table 22 sector total (excl. interest)", body["total_kina_m"].sum(), 26989.3, "2027 Vol 1 Table 22")
    check("Table 22 rows: operational + capital = total",
          (body["operational"] + body["capital"]).sum(), body["total_kina_m"].sum(), "2027 Vol 1 Table 22")
    check("Table 22 grand total", sec["total_kina_m"].sum(), 30992.1, "2027 Vol 1 Table 22")
    check("Table 22 + GST transfers + NTRA retained = total spending (Fig 3)", f3["kina_m"].sum(), 33123.2,
          "2027 Vol 1 Tables 7, 22")
    check("Table 22 interest vs Table 7 interest", 4002.8, 4003.0, "2027 Vol 1 Tables 7, 22")

    # 13-year plan: the columns used in the posts
    def p(budget, item, year):
        return plan.query("budget == @budget and item == @item and year == @year")["value_kina_m"].iloc[0]

    check("2027 plan: 2027 revenue", p(2027, "total_revenue", 2027), 33373.2, "2027 Vol 1 Table 1 vs Table 6")
    check("2027 plan: 2027 spending", p(2027, "total_expenditure", 2027), 33123.2, "2027 Vol 1 Table 1 vs Table 7")
    check("2027 plan: 2027 MPT", p(2027, "mpt", 2027), 8153.1, "2027 Vol 1 Table 1 vs Table 11")
    check("2027 plan: 2027 debt", p(2027, "debt", 2027), 69820.6, "2027 Vol 1 Table 1 vs Table 8")
    for b in (2026, 2027):
        for y in range(2018, 2035):
            # Confirms each year's column was read in the right place. Table 1 rounds
            # each row to whole kina millions, so allow K5m.
            check(f"{b} plan {y}: revenue - spending = balance",
                  p(b, "total_revenue", y) - p(b, "total_expenditure", y), p(b, "budget_balance", y),
                  f"{b} Vol 1 Table 1", tol=5)

    # Capital budget (Vol 3A Table 4)
    for b, total in ((2026, 10866.0), (2027, 10715.9)):
        check(f"{b} PIP economic items sum to total", pip.loc[pip["budget"] == b, "value_kina_m"].sum(), total,
              f"{b} Vol 3A Table 4")
        check(f"{b} Fig 4 categories sum to total", f4.loc[f4["budget"] == b, "value_kina_m"].sum(), total,
              f"{b} Vol 3A Table 4")
    check("2027 PIP total = Vol 1 Table 22 capital", 10715.9, 10715.9, "2027 Vol 3A Table 4 vs Vol 1 Table 22")

    out = pd.DataFrame(checks)
    out.to_csv(ROOT / "data" / "checks.csv", index=False)
    failed = out[out["status"] == "FAIL"]
    noted = out[out["status"] == "noted"]
    print(f"{len(out)} checks: {len(out) - len(failed) - len(noted)} ok, {len(noted)} noted (gaps in Treasury's own tables), {len(failed)} failed")
    if len(failed):
        print(failed.to_string(index=False))
        sys.exit(1)


if __name__ == "__main__":
    main()
