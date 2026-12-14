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
    "Vol 2A Table 1 sectors sum to total expenditure":
        "Treasury's six sector totals sum to K52,844.0m against the printed K52,844.3m (rounding).",
    "2026 plan 2021: revenue - spending = balance":
        "Table 1 prints 2021 revenue 13,635, spending 20,131 and balance -6,270 (difference -6,496); same in both Budgets. Not used in any figure.",
    "2027 plan 2021: revenue - spending = balance":
        "Table 1 prints 2021 revenue 13,635, spending 20,131 and balance -6,270 (difference -6,496); same in both Budgets. Not used in any figure.",
}

KNOWN.update({
    "Units: 2027 Table 1 nominal GDP growth 2027, printed vs implied by its GDP levels (percentage points x 10)":
        "Table 1's 2026 GDP column reprints the 2026 Budget (K145,601m), so 2027 GDP over 2026 GDP gives 19.9% while Table 1 prints "
        "7.7% nominal growth for 2027. The site's GDP deflator (D31) therefore uses the printed growth rates, not GDP levels.",
})

KNOWN.update({
    "Provinces: personnel grants (Appendix 1 Table 1.A total)":
        "Table 1.A prints NCD's K3.849m town services grant under personnel as well; note 2 of Table 1.B says it is a goods and services grant, so it is counted there only.",
    "Provinces: goods and services grants (Table 1.B total)":
        "Table 1.B's printed total leaves out NCD's K3.849m town services grant, which its own note 2 says is in the urban LLG column.",
    "Provinces: total recurrent grants (Table 1.B total)":
        "Table 1.B's printed total leaves out Bougainville's K156.0m personnel grants, which Table 1.A includes.",
})

KNOWN.update({
    "Table 1 identity, 2027 plan 2027: spending parts = total spending":
        "Table 1's spending parts leave out the one-off K785.0m tax-debt swap, which is in the 2027 total only (Table 7 shows it).",
    "Table 1 identity, 2027 plan 2024: spending parts = total spending":
        "The 2027 Budget's Table 1 prints 2024 parts summing to K81m less than the printed 2024 total; the 2026 Budget's Table 1 adds up. Not used in any figure.",
    "Table 1 identity, 2027 plan 2025: spending parts = total spending":
        "The 2027 Budget's Table 1 prints 2025 spending parts summing to K8m more than the printed 2025 total (rounding cannot explain more than about K3m). Figure 5 uses each printed line as it stands.",
})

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

    detail_checks(check)
    explorer_checks(check)
    paper_checks(check)
    search_checks(check)
    units_checks(check)
    phase4_checks(check)
    phase5_checks(check)
    phase6_checks(check)

    out = pd.DataFrame(checks)
    out.to_csv(ROOT / "data" / "checks.csv", index=False)
    # The site's verification appendix reads the same results (window.CHECKS).
    import json
    summary = dict(total=len(out), ok=int((out["status"] == "ok").sum()), noted=int((out["status"] == "noted").sum()),
                   failed=int((out["status"] == "FAIL").sum()),
                   rows=out.where(out.notna(), None).to_dict(orient="records"))
    (ROOT / "site" / "checks-data.js").write_text("window.CHECKS=" + json.dumps(summary, separators=(",", ":")) + ";\n")
    # The counts alone, loaded with the page (the full list above is loaded only when a reader opens "Audit & Data").
    counts = {k: summary[k] for k in ("total", "ok", "noted", "failed")}
    (ROOT / "site" / "checks-summary.js").write_text("window.CHECKS_SUMMARY=" + json.dumps(counts, separators=(",", ":")) + ";\n")
    failed = out[out["status"] == "FAIL"]
    noted = out[out["status"] == "noted"]
    print(f"{len(out)} checks: {len(out) - len(failed) - len(noted)} ok, {len(noted)} noted (gaps in Treasury's own tables), {len(failed)} failed")
    if len(failed):
        print(failed.to_string(index=False))
        sys.exit(1)


def detail_checks(check):
    """Checks for the drill-down set on the website (build_detail.py)."""
    ag = pd.read_csv(SOURCE / "agency_2027.csv", dtype={"vote": str})
    tot = ag[ag["agency"] == "SECTOR TOTAL"].set_index("sector")["value_kina_m"]
    body = ag[ag["agency"] != "SECTOR TOTAL"]
    for sector, printed in tot.items():
        check(f"Vol 2A Table 1 {sector}: agencies sum to sector total",
              body.loc[body["sector"] == sector, "value_kina_m"].sum(), printed, "2027 Vol 2A Table 1")
    check("Vol 2A Table 1 sectors sum to total expenditure", tot.sum(), 52844.3, "2027 Vol 2A Table 1")
    check("Vol 2A Economic = Vol 1 Table 22 Economic", tot["Economic"], 1165.3, "2027 Vol 2A T1 vs Vol 1 T22")
    check("Vol 2A Law and Order = Vol 1 Table 22 Law", tot["Law and Order"], 2502.1, "2027 Vol 2A T1 vs Vol 1 T22")

    debt = pd.read_csv(SOURCE / "debt_service_2027.csv").set_index("item")["value_kina_m"]
    check("Vote 299 = interest + principal", debt.drop("Vote 299 Public Debt Charges total").sum(),
          debt["Vote 299 Public Debt Charges total"], "2027 Vol 2D vote 299")
    check("Vote 299 in Vol 2D = Vol 2A Table 1", debt["Vote 299 Public Debt Charges total"],
          body.loc[body["vote"] == "299", "value_kina_m"].iloc[0], "2027 Vol 2D vs Vol 2A")
    check("Vote 299 interest = Vol 1 Table 22 interest", debt["Interest payments and borrowing related charges"],
          4002.8, "2027 Vol 2D vs Vol 1 T22")
    check("Interest parts sum to interest", 2386.0 + 1585.9 + 30.8,
          debt["Interest payments and borrowing related charges"], "2027 Vol 2D vote 299")

    sp = pd.read_csv(FIGDATA / "detail_spending_tree.csv")
    root = sp[sp["parent"] == "Total spending (excl. loan repayments)"]
    check("Spending tree total = Vol 2A total minus loan principal", root["value_kina_m"].sum(),
          52844.3 - 21827.2, "2027 Vol 2A T1; Vol 2D vote 299")
    for _, r in root.iterrows():
        check(f"Spending tree: {r['child']} children sum to node", sp.loc[sp["parent"] == r["child"], "value_kina_m"].sum(),
              r["value_kina_m"], "derived")

    rv = pd.read_csv(FIGDATA / "detail_revenue_tree.csv")
    check("Revenue tree total", rv.loc[rv["parent"] == "Total revenue and grants", "value_kina_m"].sum(), 33373.2,
          "2027 Vol 1 Table 6")
    for name, printed, ref in (("Taxes", 27984.0, "Table 6"), ("Other revenue", 3396.2, "Table 15"),
                               ("Grants", 1993.0, "Table 16"), ("Taxes on income and profits", 19668.3, "Table 11"),
                               ("Taxes on goods and services", 7473.1, "Table 13"),
                               ("Dividends", 1700.0, "Table 15"), ("From foreign governments", 1504.0, "Table 16")):
        check(f"Revenue tree: {name}", rv.loc[rv["parent"] == name, "value_kina_m"].sum(), printed,
              f"2027 Vol 1 {ref}")

    pt = pd.read_csv(FIGDATA / "detail_partners.csv")
    check("Partners incl. unassigned = Table 21 grants", pt["grants"].sum(), 1993.0, "2027 Vol 1 Table 21")
    check("Partners incl. unassigned = Table 21 loans", pt["loans"].sum(), 1225.9, "2027 Vol 1 Table 21")


def explorer_checks(check):
    """Checks for the tables behind the explorer chapters of the site."""
    yrs = ["y2025_actual", "y2026_appropriation", "y2027_budget", "y2028_projection", "y2029_projection",
           "y2030_projection"]
    ag = pd.read_csv(SOURCE / "agency_2025_2030.csv", dtype={"vote": str})
    tot = ag[ag["agency"] == "SECTOR TOTAL"]
    body = ag[ag["agency"] != "SECTOR TOTAL"]
    printed_total = dict(zip(yrs, [40484.4, 46845.8, 52844.3, 52873.3, 53774.2, 53121.5]))
    for y in yrs:
        check(f"Agencies: sectors sum to total ({y[1:5]})", tot[y].sum(), printed_total[y], "2027 Vol 2A Table 1", tol=1.5)
        for sector, g in body.groupby("sector"):
            check(f"Agencies: {sector} agencies sum to sector ({y[1:5]})", g[y].sum(),
                  tot.loc[tot["sector"] == sector, y].iloc[0], "2027 Vol 2A Table 1", tol=1.5)

    ec = pd.read_csv(SOURCE / "economic_classification_2025_2030.csv", dtype={"code": str})
    groups = ec[ec["note"] == "group total"].set_index("item")
    top = ["Personnel Emoluments", "Goods and Other Services", "Current Transfers",
           "Interest Payments and Borrowing Related Charges", "CAPITAL EXPENDITURE", "OTHER PAYMENTS"]
    for y, printed in zip(yrs, [40484.4, 46672.7, 52547.6, 52027.7, 52865.4, 52174.3]):
        check(f"Economic classification rows sum to printed total ({y[1:5]})", groups.loc[top, y].sum(), printed,
              "2027 Vol 2A Table 2", tol=1.5)
    for grp, d in ec.groupby("group", sort=False):
        if grp == "TOTAL":
            continue
        items = d[d["note"].isin(["printed", "projection years only", "2025-2027 only"])]
        for y in yrs:
            check(f"Economic classification: {grp.lower()} items sum to group ({y[1:5]})", items[y].sum(),
                  d.loc[d["note"] == "group total", y].iloc[0], "2027 Vol 2A Table 2")
    check("Economic classification: interest 2027 = Vol 1 interest", groups.loc[
        "Interest Payments and Borrowing Related Charges", "y2027_budget"], 4002.8, "2027 Vol 2A T2 vs Vol 1 T7")
    check("Economic classification: principal 2027 = vote 299 principal", groups.loc["OTHER PAYMENTS", "y2027_budget"],
          21827.2, "2027 Vol 2A T2 vs Vol 2D")

    fp = pd.read_csv(SOURCE / "fiscal_plan_full.csv")
    old = pd.read_csv(SOURCE / "fiscal_plan_13yr.csv")
    names = {"gdp": "GDP (K'million)", "total_revenue": "Total Revenue", "total_expenditure": "Total Expenditure",
             "mpt": "MPT", "tax_excl_mpt": "Tax Revenue Minus MPT", "interest": "Interest Payment (Debt Service)",
             "budget_balance": "BUDGET BALANCE (Deficit to Surplus)", "debt": "Debt (peak in 2026)"}
    full = fp.set_index(["budget", "line", "year"])["value"]
    gaps = [abs(full[(r.budget, names[r.item], r.year)] - r.value_kina_m) for r in old.itertuples()]
    check("13-year plan: full extraction agrees with the hand-checked series (largest gap)", max(gaps), 0.0,
          "2026 and 2027 Vol 1 Table 1", tol=0.5)

    rh = pd.read_csv(SOURCE / "revenue_history.csv")
    v = rh.set_index("item")
    for col, printed in (("y2025_outcome", 23234.5), ("y2026_budget", 29307.1), ("y2026_supplementary", 30637.8),
                         ("y2027_budget", 33373.2)):
        parts = v.loc[["Tax revenue", "Other revenue (non-tax)", "Grants"], col].sum()
        check(f"Revenue history: tax + other + grants ({col})", parts, printed, "2027 Vol 1 Table 10")
        taxes = v.loc[["Taxes on income, profits and capital gains", "Taxes on payroll and workforce (training levy)",
                       "Taxes on goods and services", "Taxes on international trade and transactions"], col].sum()
        check(f"Revenue history: tax heads sum to tax ({col})", taxes, v.loc["Tax revenue", col], "2027 Vol 1 Tables 10-14")
        inc = rh[(rh["group"] == "Taxes on income and profits") & (rh["level"] == 2)][col].sum()
        check(f"Revenue history: income taxes ({col})", inc, v.loc["Taxes on income, profits and capital gains", col],
              "2027 Vol 1 Table 11")
        oth = rh[(rh["group"] == "Other revenue") & (rh["level"] == 2)][col].sum()
        check(f"Revenue history: other revenue parts ({col})", oth, v.loc["Other revenue (non-tax)", col],
              "2027 Vol 1 Table 15")

    te = pd.read_csv(SOURCE / "tax_expenditures.csv")
    for b, g in te.groupby("breakdown"):
        for y in ["y2022", "y2023", "y2024", "y2025"]:
            check(f"Tax expenditures by {b.lower()} sum to total ({y[1:]})",
                  g.loc[g["category"] != "Total revenue forgone", y].sum(),
                  g.loc[g["category"] == "Total revenue forgone", y].iloc[0], "2027 Vol 1 Tables 26-28")
    ti = pd.read_csv(SOURCE / "tax_expenditure_items.csv")
    for y, printed in (("y2023", 2971.6), ("y2024", 3651.2), ("y2025", 6366.2)):
        check(f"Tax expenditure items sum to total ({y[1:]})", ti[y].sum(), printed, "2027 Vol 1 Table 29")

    dv = pd.read_csv(SOURCE / "dividends.csv").set_index("entity")
    for col in dv.columns[:6]:
        check(f"Dividends by entity sum to total ({col})", dv.drop("Total")[col].sum(), dv.loc["Total", col],
              "2027 Vol 1 Table 40")
    check("Dividends 2027 = Table 15 dividends", dv.loc["Total", "y2027_budget"], 1700.0, "2027 Vol 1 Tables 15, 40")

    ar = pd.read_csv(SOURCE / "arrears.csv").set_index("year")
    for col in ar.columns[:4]:
        check(f"Arrears years sum to total ({col})", ar.drop("Total")[col].sum(), ar.loc["Total", col], "2027 Vol 1 Table 23")

    ds = pd.read_csv(SOURCE / "debt_stock.csv").set_index("instrument")
    for col in [c for c in ds.columns if c.startswith("y")]:
        check(f"Debt: domestic + external = gross ({col})", ds.loc["Domestic debt", col] + ds.loc["External debt", col],
              ds.loc["Gross debt", col], "2027 Vol 1 Table 33")
        check(f"Debt: domestic parts ({col})", ds.loc[["Treasury bills", "Treasury bonds", "Domestic loans"], col].sum(),
              ds.loc["Domestic debt", col], "2027 Vol 1 Table 33")
        check(f"Debt: external parts ({col})", ds.loc[["Monetary gold and SDRs", "Sovereign bond", "Concessional loans",
                                                       "Commercial loans", "Extraordinary loans"], col].sum(),
              ds.loc["External debt", col], "2027 Vol 1 Table 33")
    df = pd.read_csv(SOURCE / "debt_financing.csv")
    for col in [c for c in df.columns if c.startswith("y")]:
        for grp in ("Domestic", "External"):
            g = df[(df["group"] == grp)]
            check(f"Debt financing: {grp.lower()} flows sum to net ({col})", g.loc[g["flow"] != "net", col].sum(),
                  g.loc[g["flow"] == "net", col].iloc[0], "2027 Vol 1 Table 34")
        check(f"Debt financing: domestic + external = total ({col})", df.loc[df["flow"].eq("net") & df["group"].ne("Total"), col].sum(),
              df.loc[df["group"] == "Total", col].iloc[0], "2027 Vol 1 Table 34")

    pp = pd.read_csv(SOURCE / "pip_projects_2027_2031.csv", dtype={"vote": str, "pip": str})
    check("Capital projects: five-year total", pp["five_year_total"].sum(), 41108.1, "2027 Vol 3A Table 1")
    for y, printed in zip(["y2027", "y2028", "y2029", "y2030", "y2031"], [10715.9, 9315.4, 8740.1, 6561.1, 5775.8]):
        check(f"Capital projects: all projects ({y[1:]})", pp[y].sum(), printed, "2027 Vol 3A Table 1")
    pip_sectors = {"Economic": 814.9, "Infrastructure": 2801.5, "Social Services": 1487.5, "Law and Order": 465.0,
                   "Administrative": 3284.6, "Provinces": 1862.5}
    for sector, printed in pip_sectors.items():
        check(f"Capital projects: {sector} 2027", pp.loc[pp["sector"] == sector, "y2027"].sum(), printed,
              "2027 Vol 3A Table 1")

    pg = pd.read_csv(SOURCE / "provincial_grants_2027.csv")
    check("Provinces: personnel grants (Appendix 1 Table 1.A total)", pg["subtotal_personnel"].sum(), 3119.349,
          "2027 Vol 1 Appendix 1 Table 1.A", tol=0.01)
    check("Provinces: goods and services grants (Table 1.B total)", pg["subtotal_goods_services"].sum(), 978.437,
          "2027 Vol 1 Appendix 1 Table 1.B", tol=0.01)
    check("Provinces: total recurrent grants (Table 1.B total)", pg["total_recurrent_grants"].sum(), 3941.743,
          "2027 Vol 1 Appendix 1 Table 1.B", tol=0.01)
    check("Provinces: rows add across (personnel + goods and services = total)",
          (pg["subtotal_personnel"] + pg["subtotal_goods_services"] - pg["total_recurrent_grants"]).abs().max(), 0.0,
          "derived", tol=0.01)
    check("Provinces: GST transfers (Appendix 1 Table 2)", pg["gst_transfer"].sum(), 1443.775, "2027 Vol 1 Appendix 1 Table 2", tol=0.01)
    check("Provinces: total resources (Appendix 1 Table 2)", pg["total_resources"].sum(), 2672.606,
          "2027 Vol 1 Appendix 1 Table 2", tol=0.01)
    pop = pd.read_csv(SOURCE / "population_provinces.csv")
    check("Province populations sum to national census total (thousands)", pop["population_2024"].sum() / 1000,
          10185.363, "NSO 2024 census Table 1", tol=0.001)


def paper_checks(check):
    """Checks for the derived analysis in the discussion-paper edition (build_paper_data.py)."""
    import json
    import numpy as np

    fp = pd.read_csv(SOURCE / "fiscal_plan_full.csv")

    def t1(b, line, y):
        s = fp[(fp["budget"] == b) & (fp["line"] == line) & (fp["year"] == y)]["value"]
        return float(s.iloc[0]) if len(s) else np.nan

    rev_parts = ["Tax Revenue Minus MPT", "MPT", "NTRA and other", "Resource Dividends", "Grants"]
    exp_parts = ["Operational Component (PE and G&S)", "Provincial Transfers", "Interest Payment (Debt Service)",
                 "Capital Investment Component", "Revenue retained by NTRA Agencies"]
    # Table 1's structure: these parts add up to the printed totals (so the revision decomposition is exact).
    for b in (2026, 2027):
        for y in range(2018, 2035):
            check(f"Table 1 identity, {b} plan {y}: revenue parts = total revenue",
                  sum(np.nan_to_num(t1(b, l, y)) for l in rev_parts), t1(b, "Total Revenue", y), f"{b} Vol 1 Table 1", tol=5)
            check(f"Table 1 identity, {b} plan {y}: spending parts = total spending",
                  sum(np.nan_to_num(t1(b, l, y)) for l in exp_parts), t1(b, "Total Expenditure", y), f"{b} Vol 1 Table 1", tol=5)
        # Projected debt moves by exactly minus the balance: no exchange-rate or other adjustments are assumed.
        for y in range(2028, 2035):
            check(f"{b} plan {y}: projected debt change = minus the balance",
                  t1(b, "Debt (peak in 2026)", y) - t1(b, "Debt (peak in 2026)", y - 1),
                  -t1(b, "BUDGET BALANCE (Deficit to Surplus)", y), f"{b} Vol 1 Table 1", tol=2)

    pr = pd.read_csv(FIGDATA / "paper_plan_revision.csv")
    for col, yrs in (("change_y2034", [2034]), ("change_cum_2027_2034", range(2027, 2035))):
        for grp, line in (("revenue", "Total Revenue"), ("expenditure", "Total Expenditure")):
            check(f"Plan revision ({col}): {grp} parts sum to the change in {line}",
                  pr.loc[pr["group"] == grp, col].sum(), sum(t1(2027, line, y) - t1(2026, line, y) for y in yrs),
                  "2026 and 2027 Vol 1 Table 1", tol=5)
        eff = "effect_on_balance_y2034" if col == "change_y2034" else "effect_on_balance_cum"
        check(f"Plan revision ({col}): effects sum to the change in the balance", pr[eff].sum(),
              sum(t1(2027, "BUDGET BALANCE (Deficit to Surplus)", y) - t1(2026, "BUDGET BALANCE (Deficit to Surplus)", y) for y in yrs),
              "2026 and 2027 Vol 1 Table 1", tol=10)

    rv = pd.read_csv(FIGDATA / "paper_revenue_vintages.csv")
    for r in rv.itertuples():
        check(f"Revenue by vintage ({r.vintage}): parts sum to total revenue and grants",
              r.mining_petroleum_tax + r.other_tax + r.resource_dividends + r.other_non_tax + r.grants, r.total,
              "2027 Vol 1 Tables 10, 11, 15, 16")

    cd = pd.read_csv(FIGDATA / "paper_capital_definitions.csv")
    for r in cd.itertuples():
        check(f"Capital definitions ({r.budget}): broad + recurrent-type shares = 100%",
              r.broad_share_pct + r.recurrent_type_share_pct, 100.0, f"{r.budget} Vol 3A Table 4", tol=0.15)

    fin = pd.read_csv(SOURCE / "debt_financing.csv")
    borrow = fin.loc[fin["flow"] == "borrowing", "y2027"].sum()
    repay = -fin.loc[fin["flow"] == "repayment", "y2027"].sum()
    check("Table 34 2027: gross borrowing - repayments = minus the surplus", borrow - repay, -250.0, "2027 Vol 1 Tables 8, 34")
    check("Table 34 2027 repayments = Vol 2D vote 299 principal (domestic + foreign)", repay, 18441.5 + 3385.7,
          "2027 Vol 1 Table 34 vs Vol 2D vote 299")

    prov = pd.DataFrame(json.loads((ROOT / "site" / "explore.json").read_text())["provinces"])
    parts = prov[["grants_and_transfers", "gst_transfer", "bookmakers_tax", "mining_petroleum_royalties_dividends",
                  "own_source_revenue"]].sum(axis=1)
    check("Provinces: grants + GST + betting tax + royalties + own revenue = total resources (all provinces)",
          parts.sum(), prov["total_resources"].sum(), "2027 Vol 1 Appendix 1 Table 2", tol=0.05)

    pp = pd.read_csv(FIGDATA / "paper_per_person_alternatives.csv")
    check("Per person: headline = Fig 3 total / census population", pp.loc[0, "kina_per_person"],
          round(33123.2e6 / 10185363), "2027 Vol 1 Table 7; 2024 census", tol=0.5)
    tei = pd.read_csv(SOURCE / "tax_expenditure_items.csv")
    check("Tax expenditures 2025: GST items sum to the GST tax-head total",
          tei.loc[tei["tax"] == "GST", "y2025"].sum(), 3793.1, "2027 Vol 1 Tables 26, 29")


def search_checks(check):
    """The omni-search index (site/search-index.json, build_site_data.py) holds every source row once."""
    import json
    import re

    idx = json.loads((ROOT / "site" / "search-index.json").read_text(encoding="utf-8"))
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    ag = pd.read_csv(SOURCE / "agency_2025_2030.csv", dtype={"vote": str})
    fp = pd.read_csv(SOURCE / "fiscal_plan_full.csv")
    expected = dict(
        agency=(int((ag["agency"] != "SECTOR TOTAL").sum()), "2027 Vol 2A Table 1 (agency_2025_2030.csv)"),
        project=(len(pd.read_csv(SOURCE / "pip_projects_2027_2031.csv")), "2027 Vol 3A/3B (pip_projects_2027_2031.csv)"),
        province=(len(pd.read_csv(SOURCE / "provincial_grants_2027.csv")), "2027 Vol 1 Appendix 1 (provincial_grants_2027.csv)"),
        taxbreak=(len(pd.read_csv(SOURCE / "tax_expenditure_items.csv")), "2027 Vol 1 Table 29 (tax_expenditure_items.csv)"),
        plan=(fp["line"].nunique(), "2026 and 2027 Vol 1 Table 1 (fiscal_plan_full.csv)"),
        figure=(len(re.findall(r'<div class="fig" id="fig-\d+"', page)), "index.html figures"),
        glossary=(len(re.findall(r"<dt id=\"g-", page)), "index.html Appendix D"),
    )
    for typ, (n, ref) in expected.items():
        rows = idx[typ]["r"]
        check(f"Search index: {typ} rows = source rows", len(rows), n, ref, tol=0)
        check(f"Search index: {typ} ids are unique", len({r[0] for r in rows}), len(rows), "site/search-index.json", tol=0)
        check(f"Search index: {typ} count field = rows", idx["counts"][typ], len(rows), "site/search-index.json", tol=0)
    check("Search index: provinces = census provinces", len(idx["province"]["r"]),
          len(pd.read_csv(SOURCE / "population_provinces.csv")), "NSO 2024 census Table 1", tol=0)

    # Values in the index are the source values, row for row.
    F = {t: {f: i for i, f in enumerate(idx[t]["f"])} for t in ("agency", "project", "province", "taxbreak")}
    a27 = dict(zip(ag["vote"], ag["y2027_budget"]))
    check("Search index: agency 2027 values = Vol 2A Table 1 (sum of absolute differences)",
          sum(abs((r[F["agency"]["v"]][2] or 0) - a27[r[0]]) for r in idx["agency"]["r"]), 0.0, "2027 Vol 2A Table 1", tol=0.05)
    pr = pd.read_csv(SOURCE / "pip_projects_2027_2031.csv")
    check("Search index: project 2027 values sum = source table", sum(r[F["project"]["v"]][0] or 0 for r in idx["project"]["r"]),
          pr["y2027"].sum(), "2027 Vol 3A/3B", tol=0.05)
    check("Search index: project 2027 total = Vol 3A Table 1 PIP total", idx["totals"]["pip_2027"],
          814.9 + 2801.5 + 1487.5 + 465.0 + 3284.6 + 1862.5, "2027 Vol 3A Table 1 (rounding)")
    check("Search index: budget total 2027 (sum of sector totals) = Vol 2A Table 1 printed total", idx["totals"]["budget_2027"],
          52844.3, "2027 Vol 2A Table 1 (rounding)")
    ti = pd.read_csv(SOURCE / "tax_expenditure_items.csv")
    check("Search index: tax break 2025 values sum = Table 29 items", sum(r[F["taxbreak"]["v"]][2] for r in idx["taxbreak"]["r"]),
          ti["y2025"].sum(), "2027 Vol 1 Table 29", tol=0.05)
    pv = {r[F["province"]["id"]]: r for r in idx["province"]["r"]}
    pg = pd.read_csv(SOURCE / "provincial_grants_2027.csv")
    check("Search index: province grant parts sum = personnel + goods and services + own and shared revenue",
          sum(sum(x[1] for x in r[F["province"]["parts"]]) for r in pv.values()),
          (pg["total_recurrent_grants"] + pg["gst_transfer"] + pg["bookmakers_tax"] + pg["mining_petroleum_royalties_dividends"]
           + pg["own_source_revenue"]).sum(), "2027 Vol 1 Appendix 1 Tables 1.A, 1.B, 2", tol=0.05)
    paper_pv = pd.read_csv(FIGDATA / "paper_provinces.csv")
    check("Search index: province service grants per person = Figure 13 data (largest gap, kina)",
          max(abs(pv[re.sub(r"[^a-z0-9]+", "-", r.province.lower()).strip("-")][F["province"]["service_pp"]] - r.service_grants_pp)
              for r in paper_pv.itertuples()), 0.0, "data/figures/paper_provinces.csv", tol=0.5)
    pa = idx["prov_avg"]
    check("Search index: 20-province median of service grants per person = D24", pa["service_pp_20_median"],
          paper_pv.loc[paper_pv["comparable"], "service_grants_pp"].median(), "data/derived_figures.csv D24", tol=0.01)
    check("Search index: 20-province average service grants per person = total / population (D30)", pa["service_pp_20"],
          paper_pv.loc[paper_pv["comparable"], "subtotal_goods_services"].sum() * 1e6
          / paper_pv.loc[paper_pv["comparable"], "population_2024"].sum(), "derived (D30)", tol=0.05)
    ranks = sorted(r[F["province"]["rank_service"]] for r in pv.values() if r[F["province"]["comparable"]])
    check("Search index: 20 provinces ranked, NCD and Bougainville not ranked", len(ranks),
          len([r for r in pv.values() if r[F["province"]["rank_service"]] is not None]), "derived", tol=0)


def phase4_checks(check):
    """Explorer charts of edition 2027.3, phase 4 (site/explore.js): the layouts and derived figures they use."""
    import json
    E = json.loads((ROOT / "site" / "explore.json").read_text())
    names = sorted(p["province"] for p in E["provinces"])
    tiles = E["province_tiles"]
    check("Explorer tile map: one tile for each of the 22 provinces (names matched)",
          len(set(t["province"] for t in tiles) & set(names)), len(names), "site/explore.json province_tiles", tol=0)
    check("Explorer tile map: no tile outside the province list and no repeated tile", len(tiles), len(names),
          "site/explore.json province_tiles", tol=0)
    check("Explorer tile map: no two provinces share a grid cell", len({(t["col"], t["row"]) for t in tiles}), len(tiles),
          "site/explore.json province_tiles", tol=0)
    check("Explorer tile map: four regions (Highlands 7, Momase 4, Southern 6, Islands 5)",
          sum(abs(sum(t["region"] == r for t in tiles) - n) for r, n in
              [("Highlands", 7), ("Momase", 4), ("Southern", 6), ("Islands", 5)]), 0, "layout", tol=0)

    ds = pd.read_csv(SOURCE / "debt_stock.csv").set_index("instrument")
    df = pd.read_csv(SOURCE / "debt_financing.csv")
    m = E["debt_milestones"][0]
    rep = df[(df["instrument"] == "Sovereign bond") & (df["flow"] == "repayment")].iloc[0]
    check("Debt timeline milestone: sovereign bond repayment in its year = Table 34", m["kina_m"], -rep[f"y{m['year']}"],
          "2027 Vol 1 Table 34", tol=0)
    check("Debt timeline milestone: repayment = sovereign bond stock at end-2027 (Table 33)", m["kina_m"],
          ds.loc["Sovereign bond", "y2027_budget"], "2027 Vol 1 Tables 33, 34", tol=0)
    check("Debt timeline milestone: sovereign bond stock is zero from the repayment year (Table 33)",
          ds.loc["Sovereign bond", f"y{m['year']}"], 0.0, "2027 Vol 1 Table 33", tol=0)
    ec = pd.read_csv(SOURCE / "external_context.csv")
    u = ec[ec.series_id == "sovereign_bond_face_value_usd"].iloc[0]
    check("Debt timeline milestone: US$ face value and its status are those of external_context.csv",
          int(m["usd_m"] == u.value and m["usd_status"] == u.verification_status), 1, "data/source/external_context.csv", tol=0)
    for col in ["y2025_actual", "y2026_supplementary", "y2027", "y2028", "y2029", "y2030", "y2031", "y2032"]:
        b = df.loc[df["flow"] == "borrowing", col].sum()
        r = df.loc[df["flow"] == "repayment", col].sum()
        check(f"Debt timeline: borrowing + repayments = net new borrowing ({col[1:5]})", b + r,
              df.loc[df["group"] == "Total", col].iloc[0], "2027 Vol 1 Table 34")

    # D34, recomputed from the source CSV and the published deflator (not from build_paper_data.py's code path).
    reg = pd.read_csv(ROOT / "data" / "derived_figures.csv").set_index("id")
    ag = pd.read_csv(SOURCE / "agency_2025_2030.csv", dtype={"vote": str})
    ag = ag[ag["agency"] != "SECTOR TOTAL"]
    U = json.loads((ROOT / "site" / "units-data.js").read_text().split("=", 1)[1].rstrip(";\n"))
    d26 = U["defl"][U["years"].index(2026)]
    n = int(((ag.y2027_budget > ag.y2026_appropriation) & (ag.y2027_budget < ag.y2026_appropriation / d26)).sum())
    check("D34: agencies up in kina but down in 2027 prices, recomputed with site/units-data.js deflator", n,
          reg.loc["D34", "value"], "derived (D34)", tol=0)
    pv = pd.read_csv(FIGDATA / "paper_provinces.csv")
    q = pv[pv["comparable"]]
    check("D33: 20-province average vote per person = sum of votes / sum of population",
          q.y2027_budget.sum() * 1e6 / q.population_2024.sum(), reg.loc["D33", "value"], "derived (D33)", tol=0.05)
    pm = E["plan_multiples"]
    lines = {l["name"] for l in E["plan"]["lines"]}
    check("Plan small multiples: 16 lines, each a Table 1 line in both Budgets", sum(
        m["line"] in lines and {"2026", "2027"} <= set(next(l for l in E["plan"]["lines"] if l["name"] == m["line"])["data"])
        for m in pm), 16, "2026 and 2027 Vol 1 Table 1", tol=0)


def units_checks(check):
    """Unit switcher (site/units.js): data/source/external_context.csv and the denominators built from it."""
    import json
    import re

    import common

    cols = "series_id,year,value,unit,source,source_date,verification_status,notes".split(",")
    ec = pd.read_csv(SOURCE / "external_context.csv")
    check("Units: external_context.csv has the 8 required columns, in order",
          sum(a == b for a, b in zip(list(ec.columns), cols)), len(cols), "data/source/external_context.csv", tol=0)
    check("Units: external_context.csv has no blank series_id, year, value, unit, source or status",
          int(ec[["series_id", "year", "value", "unit", "source", "verification_status"]].isna().sum().sum()), 0,
          "data/source/external_context.csv", tol=0)
    allowed = {"verified_in_repo", "needs_author_verification", "verified_by_author"}
    check("Units: every verification_status is verified_in_repo, verified_by_author or needs_author_verification",
          int((~ec.verification_status.isin(allowed)).sum()), 0, "data/source/external_context.csv", tol=0)
    check("Units: no duplicate (series_id, year) rows", int(ec.duplicated(["series_id", "year"]).sum()), 0,
          "data/source/external_context.csv", tol=0)

    # Rows marked verified_in_repo must equal the data/source/ value they copy, cell for cell.
    fp = pd.read_csv(SOURCE / "fiscal_plan_full.csv")
    COPIES = {"gdp_nominal_b2027": (2027, "GDP (K'million)"), "gdp_nominal_b2026": (2026, "GDP (K'million)"),
              "gdp_nominal_growth_b2027": (2027, "GDP Nominal Growth (%)"), "gdp_real_growth_b2027": (2027, "GDP Real Growth")}
    for sid, (b, line) in COPIES.items():
        src = fp[(fp.budget == b) & (fp.line == line)].set_index("year").value
        e = ec[ec.series_id == sid].set_index("year").value
        check(f"Units: {sid} = fiscal_plan_full.csv ({b} Table 1 '{line}'), years matched", len(e.index.intersection(src.index)),
              len(src), "data/source/fiscal_plan_full.csv", tol=0)
        check(f"Units: {sid} = fiscal_plan_full.csv, sum of absolute differences", float((e - src.reindex(e.index)).abs().sum()), 0.0,
              f"{b} Vol 1 Table 1", tol=0)
        check(f"Units: {sid} rows are all verified_in_repo", int((ec[ec.series_id == sid].verification_status == "verified_in_repo").sum()),
              len(e), "data/source/external_context.csv", tol=0)
    pop = pd.read_csv(SOURCE / "population.csv").set_index("item").value
    c24 = ec[ec.series_id == "population_census_2024"].iloc[0]
    check("Units: population_census_2024 = data/source/population.csv", float(c24.value), float(pop["total_population_2024_census"]),
          "NSO 2024 census final figures", tol=0)
    in_repo = set(COPIES) | {"population_census_2024"}
    check("Units: rows not copied from data/source/ are never marked verified_in_repo",
          int(((~ec.series_id.isin(in_repo)) & (ec.verification_status == "verified_in_repo")).sum()), 0,
          "data/source/external_context.csv", tol=0)

    # Table 1's growth rates agree with its GDP levels (tenths of a percentage point), except the reprinted 2026 column.
    g = fp[(fp.budget == 2027) & (fp.line == "GDP (K'million)")].set_index("year").value
    ng = fp[(fp.budget == 2027) & (fp.line == "GDP Nominal Growth (%)")].set_index("year").value
    worst = max(abs(100 * (g[y] / g[y - 1] - 1) - ng[y]) for y in range(2019, 2035) if y not in (2026, 2027))
    check("Units: 2027 Table 1 nominal GDP growth = growth of its GDP levels, 2019-2034 except 2026-27 (largest gap, pp x 10)",
          10 * worst, 0.0, "2027 Vol 1 Table 1 (rounding to 0.1pp)", tol=0.6)
    check("Units: 2027 Table 1 nominal GDP growth 2027, printed vs implied by its GDP levels (percentage points x 10)",
          10 * (100 * (g[2027] / g[2026] - 1)), 10 * ng[2027], "2027 Vol 1 Table 1", tol=0.6)
    tp = fp[(fp.budget == 2027) & (fp.line == "Total Expenditure: % of GDP")].set_index("year").value
    te = fp[(fp.budget == 2027) & (fp.line == "Total Expenditure")].set_index("year").value
    check("Units: % of GDP denominator reproduces Table 1's printed spending-to-GDP ratio, 2018-2034 (largest gap, pp x 10)",
          10 * max(abs(100 * te[y] / g[y] - tp[y]) for y in tp.index), 0.0, "2027 Vol 1 Table 1", tol=0.6)

    # The derived denominators, recomputed independently of common.unit_denominators().
    ud = pd.read_csv(FIGDATA / "unit_denominators.csv").set_index("year")
    rg = fp[(fp.budget == 2027) & (fp.line == "GDP Real Growth")].set_index("year").value
    d = {2027: 1.0}
    for y in range(2028, 2035):
        d[y] = d[y - 1] * (1 + ng[y] / 100) / (1 + rg[y] / 100)
    for y in range(2027, 2018, -1):
        d[y - 1] = d[y] / ((1 + ng[y] / 100) / (1 + rg[y] / 100))
    check("Units: GDP deflator (D31) recomputed from Table 1 growth rates (largest gap x 10,000)",
          10000 * max(abs(ud.loc[y, "deflator"] - d[y]) for y in d), 0.0, "data/figures/unit_denominators.csv", tol=0.05)
    check("Units: deflator is 1 in the base year 2027 (Real 2027 kina = nominal kina in 2027) (x 1,000)",
          1000 * ud.loc[2027, "deflator"], 1000.0, "data/figures/unit_denominators.csv", tol=0)
    check("Units: denominators cover every year 2018-2034 with GDP, deflator and population",
          int(ud.loc[2018:2034, ["gdp_b2027", "deflator", "pop_census", "pop_projected"]].notna().all(axis=1).sum()), 17,
          "data/figures/unit_denominators.csv", tol=0)
    check("Units: real 2027 kina of 2034 spending = nominal / deflator (Table 1, K m)",
          te[2034] / ud.loc[2034, "deflator"], te[2034] / d[2034], "derived (D31)", tol=0.5)
    c11 = ec[ec.series_id == "population_census_2011"].iloc[0]
    gpop = (float(c24.value) / float(c11.value)) ** (1 / (2024 - 2011)) - 1
    check("Units: projected population equals the census count in 2024", ud.loc[2024, "pop_projected"], float(c24.value),
          "derived (D32)", tol=0.5)
    check("Units: projected 2027 population (D32) = census x (1 + intercensal growth)^3",
          ud.loc[2027, "pop_projected"], float(c24.value) * (1 + gpop) ** 3, "derived (D32)", tol=0.5)
    reg = pd.read_csv(ROOT / "data" / "derived_figures.csv").set_index("id")
    check("Units: register D32 = projected 2027 population", reg.loc["D32", "value"], ud.loc[2027, "pop_projected"], "data/derived_figures.csv", tol=0.5)
    check("Units: register D31 = 2018 deflator x 100 (x 10)", 10 * reg.loc["D31", "value"], 1000 * ud.loc[2018, "deflator"],
          "data/derived_figures.csv", tol=0.6)
    spend27 = fp[(fp.budget == 2027) & (fp.line == "Total Expenditure")].set_index("year").value[2027]
    check("Units: per person, census base: 2027 spending / census = P01 (kina)", round(spend27 * 1e6 / ud.loc[2027, "pop_census"]),
          reg.loc["P01", "value"], "data/derived_figures.csv P01", tol=0)
    # The site's copy (site/units-data.js) is the same table.
    js = (ROOT / "site" / "units-data.js").read_text(encoding="utf-8")
    U = json.loads(re.sub(r"^window\.UNITS=|;\s*$", "", js))
    check("Units: site/units-data.js deflators = unit_denominators.csv (sum of differences x 10,000)",
          10000 * sum(abs(a - ud.loc[y, "deflator"]) for y, a in zip(U["years"], U["defl"])), 0.0, "site/units-data.js", tol=0.05)
    check("Units: site/units-data.js GDP = Table 1 (sum of differences)", sum(abs(a - g[y]) for y, a in zip(U["years"], U["gdp27"])), 0.0,
          "site/units-data.js", tol=0.05)
    ext = ec[ec.verification_status == "needs_author_verification"]
    check("Units: site/units-data.js carries the verification status of the US$ rate",
          int(U["fx"]["status"] == ec[ec.series_id == "fx_usd_per_kina"].iloc[0].verification_status), 1, "site/units-data.js", tol=0)
    print(f"external_context.csv: {len(ext)} row(s) need author verification: " + ", ".join(ext.series_id))


def phase5_checks(check):
    """Fiscal tools (edition 2027.3, phase 5): appropriation bridge, stress-tester, arrears chart, tax calculator,
    MYEFO/FBO drop-in schema. Recomputed from data/source/, not from build_paper_data.py's code path."""
    import json
    P = json.loads((ROOT / "site" / "paper.json").read_text())["tools"]
    reg = pd.read_csv(ROOT / "data" / "derived_figures.csv").set_index("id")
    ag = pd.read_csv(SOURCE / "agency_2027.csv", dtype={"vote": str})
    debt = pd.read_csv(SOURCE / "debt_service_2027.csv").set_index("item")["value_kina_m"]
    exp = pd.read_csv(SOURCE / "expenditure_2027.csv").set_index("item")["value_kina_m"]
    ec = pd.read_csv(SOURCE / "economic_classification_2025_2030.csv")
    sec = pd.read_csv(SOURCE / "sector_2027.csv").set_index("sector")
    fp = pd.read_csv(SOURCE / "fiscal_plan_full.csv")
    t1 = lambda line, y=2027: float(fp[(fp.budget == 2027) & (fp.line == line) & (fp.year == y)].value.iloc[0])

    # 1. Bridge: Vol 2A gross appropriation -> Vol 1 net total expenditure.
    B = P["bridge"]
    steps = [b for b in B if b["kind"] == "step"]
    check("Bridge: starts at the Vol 2A Table 1 printed total", B[0]["value"], 52844.3, "2027 Vol 2A Table 1", tol=0)
    check("Bridge: Vol 2A sector totals sum to the starting value", ag.loc[ag.agency == "SECTOR TOTAL", "value_kina_m"].sum(), B[0]["value"],
          "2027 Vol 2A Table 1 (rounding)")
    check("Bridge: start + every step = Vol 1 Table 7 total expenditure (exact)", B[0]["value"] + sum(b["value"] for b in steps), 33123.2,
          "2027 Vol 1 Table 7", tol=0.05)
    check("Bridge: ends at the Vol 1 Table 7 total", B[-1]["value"], exp.sum(), "2027 Vol 1 Table 7", tol=0.05)
    check("Bridge: principal steps = vote 299 domestic + foreign principal", -(steps[0]["value"] + steps[1]["value"]),
          debt["Domestic debt: repayment of principal"] + debt["Foreign debt: repayment of principal"], "2027 Vol 2D vote 299", tol=0)
    check("Bridge: principal steps = Vol 2A Table 2 amortisation 2027", -(steps[0]["value"] + steps[1]["value"]),
          ec.loc[ec.item == "Amortisation", "y2027_budget"].iloc[0], "2027 Vol 2A Table 2", tol=0.05)
    check("Bridge: vote 299 = principal + interest (interest stays in spending)", -(steps[0]["value"] + steps[1]["value"])
          + debt["Interest payments and borrowing related charges"], debt["Vote 299 Public Debt Charges total"], "2027 Vol 2D vote 299")
    check("Bridge: subtotal = gross - principal", B[3]["value"], B[0]["value"] + steps[0]["value"] + steps[1]["value"], "derived", tol=0.05)
    check("Bridge: GST and betting tax step = Vol 1 Table 7", steps[2]["value"], exp["GST and bookmakers transfers"], "2027 Vol 1 Table 7", tol=0)
    check("Bridge: NTRA retained spending step = Vol 1 Table 7", steps[3]["value"], exp["NTR agency expenditure from retained revenue"],
          "2027 Vol 1 Table 7", tol=0)
    check("Bridge: balancing item (D36) = (Vol 2A excl. principal - Vol 1 Table 22 total), within rounding", -steps[4]["value"],
          B[3]["value"] - sec["total_kina_m"].sum(), "2027 Vol 2A T1; Vol 1 T22", tol=0.5)
    check("Bridge: register D36 = balancing item", reg.loc["D36", "value"], steps[4]["value"], "data/derived_figures.csv", tol=0.05)
    check("Bridge: balancing item is under 0.1% of the net total (x 10)", 10 * 100 * abs(steps[4]["value"]) / 33123.2, 0.0, "derived", tol=1.0)

    # 2. Stress-tester: baseline equals the printed Budget; the formula reproduces Table 1 and the presets.
    S = P["stress"]
    b = S["base"]
    check("Stress: baseline revenue - spending = printed balance", b["revenue"] - b["spending"], b["balance"], "2027 Vol 1 Tables 6, 7, 1", tol=0.05)
    check("Stress: baseline balance = Table 1 2027 balance", b["balance"], t1("BUDGET BALANCE (Deficit to Surplus)"), "2027 Vol 1 Table 1", tol=0)
    check("Stress: baseline balance = K250.0m (Reset value)", S["presets"][0]["result"]["balance"], 250.0, "2027 Vol 1 Table 1", tol=0)
    check("Stress: baseline debt / GDP = Table 1 printed per cent (x 10)", 10 * b["debt"] / b["gdp"] * 100, 10 * b["debt_pct_printed"],
          "2027 Vol 1 Table 1", tol=0.5)
    check("Stress: mining and petroleum tax = Vol 1 Table 11", b["mpt"], 8153.1, "2027 Vol 1 Table 11", tol=0)
    check("Stress: tax other than MPT = Table 1 (= Table 6 tax - Table 11 MPT, rounding)", b["tax_ex_mpt"], 27984.0 - 8153.1, "2027 Vol 1 Tables 1, 6, 11")
    check("Stress: swap = Vol 1 Table 7", b["swap"], exp["Liabilities to tax debt swap"], "2027 Vol 1 Table 7", tol=0)
    g_ox = t1("Tax Revenue Minus MPT") / t1("Tax Revenue Minus MPT", 2025) - 1
    g_nr = t1("Non-Resource GDP") / t1("Non-Resource GDP", 2025) - 1
    check("Stress: D37 buoyancy = growth of tax other than MPT / growth of non-resource GDP, 2025-2027 (x 100)",
          100 * round(g_ox / g_nr, 2), 100 * reg.loc["D37", "value"], "2027 Vol 1 Table 1", tol=0)
    o = pd.read_csv(FIGDATA / "paper_outturn_2025.csv").set_index("table1_line")
    check("Stress: 2025 MPT miss = 2025 outcome / 2026 Budget estimate - 1 (x 1000)", 1000 * b["mpt_miss_2025"],
          1000 * (o.loc["MPT", "outcome_2027_budget"] / o.loc["MPT", "estimate_2026_budget"] - 1), "2026, 2027 Vol 1 Table 1", tol=0.05)
    check("Stress: 2025 arrears + wages overrun = Table 1 outcome - estimate", b["overrun_2025"],
          o.loc["Arrears", "gap"] + o.loc["Compensation of Employees", "gap"], "2026, 2027 Vol 1 Table 1", tol=0.05)
    ext = pd.read_csv(SOURCE / "external_context.csv")
    for k, sid in (("election", "election_allocation_2027"), ("growth_preset", "stress_preset_growth_shock_pp"),
                   ("election_share", "stress_preset_election_overrun_share")):
        r = ext[ext.series_id == sid].iloc[0]
        check(f"Stress: {sid} value and status are those of external_context.csv", int(b[k]["value"] == r.value and b[k]["status"] == r.verification_status),
              1, "data/source/external_context.csv", tol=0)

    def formula(g, mv, el, sw, ar):
        bal = b["balance"] + b["tax_ex_mpt"] * b["buoyancy"] * g / 100 + b["mpt"] * mv - (el + ar)
        gdp = b["gdp"] + b["nrgdp"] * g / 100
        return bal, 100 * (b["debt"] - (bal - b["balance"])) / gdp
    for pr in S["presets"]:
        bal, dp = formula(pr["g"], pr["mv"], pr["el"], pr["sw"], pr["ar"])
        check(f"Stress: preset '{pr['label']}' balance recomputed", bal, pr["result"]["balance"], "derived", tol=0.05)
        check(f"Stress: preset '{pr['label']}' debt / GDP recomputed (x 100)", 100 * dp, 100 * pr["result"]["debt_pct"], "derived", tol=1)
    check("Stress: register D38 = Combined stress balance", reg.loc["D38", "value"], S["presets"][-1]["result"]["balance"], "data/derived_figures.csv", tol=0.05)
    bal0, _ = formula(0, 0, 0, 0.0, 0)
    check("Stress: the tax-debt swap is balance-neutral (0% realised = baseline balance)", bal0, b["balance"], "2027 Vol 1 Table 7", tol=0)

    # 3. Arrears: Table 23 adds up; the 2027 provision is made of printed lines.
    A = P["arrears"]
    a23 = pd.read_csv(SOURCE / "arrears.csv")
    tot = a23[a23.year == "Total"].iloc[0]
    body = a23[a23.year != "Total"]
    for col in ("original_appropriation", "revised_appropriation", "warrant", "expenditure"):
        check(f"Arrears: Table 23 {col.replace('_', ' ')} 2020-2026 sum to the printed total", body[col].sum(), tot[col], "2027 Vol 1 Table 23")
    check("Arrears: Table 23 2025 payments = Table 1 2025 arrears outcome", float(body[body.year == "2025"].expenditure.iloc[0]),
          t1("Arrears", 2025), "2027 Vol 1 Tables 1, 23")
    pv = {r["kind"]: 0 for r in A["provision"]}
    for r in A["provision"]:
        pv[r["kind"]] += r["value"]
    check("Arrears: 2027 cash provision = Table 1 arrears line", pv["cash"], t1("Arrears"), "2027 Vol 1 Table 1", tol=0)
    check("Arrears: 2027 swap = Vol 1 Table 7", pv["swap"], exp["Liabilities to tax debt swap"], "2027 Vol 1 Table 7", tol=0)
    pip = pd.read_csv(SOURCE / "pip_projects_2027_2031.csv", dtype={"pip": str})
    check("Arrears: PIP lines named arrears or outstanding, 2027 = Vol 3A/3B lines", pv["pip"],
          pip[pip.project.str.contains("arrears|outstanding", case=False)].y2027.sum(), "2027 Vol 3A/3B", tol=0)
    check("Arrears: provision total = sum of its lines = D39", A["provision_total"], reg.loc["D39", "value"], "data/derived_figures.csv", tol=0.05)
    check("Arrears: acknowledged stock rows come only from external_context.csv arrears_stock_*",
          len(A["stock"]), int(ext.series_id.str.startswith("arrears_stock_").sum()), "data/source/external_context.csv", tol=0)

    # 4. Tax calculator: receipt shares add to 100% of Table 22; schedules complete and well formed.
    X = P["tax"]
    check("Tax tool: receipt categories sum to the Table 22 total", sum(r["kina_m"] for r in X["receipt"]), sec["total_kina_m"].sum(),
          "2027 Vol 1 Table 22", tol=0.05)
    check("Tax tool: receipt categories use each Table 22 sector once", sorted(s_ for r in X["receipt"] for s_ in r["sectors"]) == sorted(sec.index),
          True, "2027 Vol 1 Table 22", tol=0)
    check("Tax tool: receipt shares sum to 100% (x 1000)", 1000 * sum(r["share"] for r in X["receipt"]), 1000.0, "derived", tol=0.001)
    check("Tax tool: register D40 = debt interest share", reg.loc["D40", "value"], round(100 * X["receipt"][0]["share"], 1), "data/derived_figures.csv", tol=0.05)
    for yr, sch in X["schedules"].items():
        ok = len(sch) >= 2 and sch[0]["from_kina"] == 0 and all(sch[i]["from_kina"] < sch[i + 1]["from_kina"] for i in range(len(sch) - 1)) \
            and all(0 <= b_["rate_pct"] <= 100 for b_ in sch)
        check(f"Tax tool: {yr} income tax schedule starts at K0, thresholds rise, rates within 0-100%", int(ok), 1, "data/source/external_context.csv", tol=0)
    check("Tax tool: 2026 and 2027 schedules flagged needs_author_verification while unverified",
          int(all(b_["status"] == "needs_author_verification" for s_ in X["schedules"].values() for b_ in s_)
              == all(ext[ext.series_id.str.startswith("pit_")].verification_status == "needs_author_verification")), 1,
          "data/source/external_context.csv", tol=0)

    def pit(y, sch):
        t = 0.0
        for i, b_ in enumerate(sch):
            hi = sch[i + 1]["from_kina"] if i + 1 < len(sch) else float("inf")
            t += b_["rate_pct"] / 100 * max(0.0, min(y, hi) - b_["from_kina"])
        return t
    for e in X["examples"]:
        check(f"Tax tool: income tax at K{e['annual']:,.0f} (2026 schedule) recomputed", pit(e["annual"], X["schedules"]["2026"]), e["pit_2026"], "derived", tol=0.01)
    check("Tax tool: no income tax at K0 or below the tax-free threshold", pit(0, X["schedules"]["2026"]) + pit(X["schedules"]["2026"][1]["from_kina"], X["schedules"]["2026"]),
          0.0, "derived", tol=0)
    pg = pd.read_csv(SOURCE / "provincial_grants_2027.csv")
    check("Tax tool: teacher preset (D41) = Appendix 1 teacher salaries / Table 1 teachers, to K100",
          round(pg.teacher_salaries.sum() * 1e6 / t1("Number of teachers"), -2), reg.loc["D41", "value"], "2027 Vol 1 Appendix 1, Table 1", tol=0)

    # 5. MYEFO / FBO drop-in schema.
    ah = pd.read_csv(SOURCE / "actuals_history.csv")
    need = ["year", "line", "budget", "myefo", "fbo", "doc_budget", "doc_myefo", "doc_fbo", "table", "page", "verification_status"]
    check("Reality: actuals_history.csv has the documented columns", sum(c in ah.columns for c in need), len(need), "data/source/actuals_history.csv", tol=0)
    lines = set(fp[fp.budget == 2027].line)
    check("Reality: every actuals_history.csv line is a Table 1 line", int(ah.line.isin(lines).sum()), len(ah), "data/source/actuals_history.csv", tol=0)
    check("Reality: rows passed to the site = distinct (year, line) pairs in actuals_history.csv", len(P["reality"]),
          len(ah.dropna(subset=["line", "year"])[["year", "line"]].drop_duplicates()), "site/paper.json", tol=0)



def phase6_checks(check):
    """Release (edition 2027.3, phase 6): every number in the Tok Pisin Brief recomputed from data/source/; no unchecked
    number in it; CITATION.cff and datapackage.json well formed and in step with the data and the edition."""
    import json
    import re
    import html as _html

    import yaml

    fp = pd.read_csv(SOURCE / "fiscal_plan_full.csv")
    t1 = lambda b, line, y: float(fp[(fp.budget == b) & (fp.line == line) & (fp.year == y)].value.iloc[0])
    rev = pd.read_csv(SOURCE / "revenue_2027.csv").set_index("item")["value_kina_m"]
    exp = pd.read_csv(SOURCE / "expenditure_2027.csv").set_index("item")["value_kina_m"]
    debt = pd.read_csv(SOURCE / "debt_service_2027.csv").drop_duplicates("item").set_index("item")["value_kina_m"]
    pip = pd.read_csv(SOURCE / "pip_economic.csv")
    pip = pip[pip.budget == 2027].set_index("item")["value_kina_m"]
    stock = pd.read_csv(SOURCE / "debt_stock.csv")
    sec = pd.read_csv(SOURCE / "sector_2027.csv").set_index("sector")
    pop = float(pd.read_csv(SOURCE / "population.csv").set_index("item").loc["total_population_2024_census", "value"])

    R, E = rev.sum(), exp.sum()
    resource = rev["Mining and petroleum taxes"] + t1(2027, "Resource Dividends", 2027)
    nrpb = t1(2027, "BUDGET BALANCE (Deficit to Surplus)", 2027) + t1(2027, "Interest Payment (Debt Service)", 2027) \
        - t1(2027, "MPT", 2027) - t1(2027, "Resource Dividends", 2027)
    out25 = lambda line: t1(2027, line, 2025) / t1(2026, line, 2025)
    d34 = lambda line: t1(2027, line, 2034) - t1(2026, line, 2034)
    gross = float(stock[(stock.group == "Total") & (stock.instrument == "Gross debt")].y2027_budget.iloc[0])
    bn = lambda v: f"K{abs(v) / 1000:.1f} bilion"
    pc = lambda v, d=0: f"{v:.{d}f} pesen"
    expect = {
        "rev_bn": bn(R), "exp_bn": bn(E), "surplus_m": f"K{R - E:,.0f} milion",
        "principal_bn": bn(debt["Domestic debt: repayment of principal"] + debt["Foreign debt: repayment of principal"]),
        "rev_growth_pct": pc(100 * (R / t1(2027, "Total Revenue", 2025) - 1)), "rev2025_bn": bn(t1(2027, "Total Revenue", 2025)),
        "res_bn": bn(resource), "res_pct": pc(100 * resource / R),
        "bal2034_old_bn": bn(t1(2026, "BUDGET BALANCE (Deficit to Surplus)", 2034)),
        "bal2034_new_bn": bn(t1(2027, "BUDGET BALANCE (Deficit to Surplus)", 2034)),
        "rev_part_bn": bn(d34("Total Revenue")), "nonres_tax_bn": bn(d34("Tax Revenue Minus MPT")), "exp_part_bn": bn(d34("Total Expenditure")),
        "nrpd_bn": bn(nrpb), "nrpd_pct": pc(-100 * nrpb / t1(2027, "Non-Resource GDP", 2027), 1),
        "rev_miss_2025_pct": pc(100 * (1 - out25("Total Revenue")), 1), "exp_miss_2025_pct": pc(100 * (1 - out25("Total Expenditure")), 1),
        "cap_cut_share_pct": pc(100 * (t1(2027, "Capital Investment Component", 2025) - t1(2026, "Capital Investment Component", 2025))
                                / (t1(2027, "Total Expenditure", 2025) - t1(2026, "Total Expenditure", 2025))),
        "pip_bn": bn(pip.sum()),
        "pip_recurrent_pct": pc(100 * (pip["Personal emoluments"] + pip["Goods and other services"] + pip["Current transfers"]) / pip.sum()),
        "int_rev_pct": pc(100 * t1(2027, "Interest Payment (Debt Service)", 2027) / t1(2027, "Total Revenue", 2027), 1),
        "debt_nrgdp_pct": pc(100 * gross / t1(2027, "Non-Resource GDP", 2027)),
        "mpt_bn": bn(rev["Mining and petroleum taxes"]), "interest_bn": bn(exp["Interest payment (debt service)"]),
        "interest_exp_pct": pc(100 * exp["Interest payment (debt service)"] / E, 1),
        "pp_total": f"K{E * 1e6 / pop:,.0f}", "pp_interest": f"K{sec.loc['Interest payments', 'gs'] * 1e6 / pop:,.0f}",
    }
    doc = (ROOT / "index.html").read_text(encoding="utf-8")
    m = re.search(r'<section id="tpi-brief".*?</section>', doc, re.S)
    check("Tok Pisin Brief: section #tpi-brief present in index.html", int(bool(m)), 1, "index.html", tol=0)
    block = m.group(0) if m else ""
    spans = re.findall(r'<span data-chk="([a-z0-9_]+)">([^<]*)</span>', block)
    used = sorted({k for k, _ in spans})
    check("Tok Pisin Brief: every checked key is known to check.py", sum(k in expect for k in used), len(used), "index.html", tol=0)
    check("Tok Pisin Brief: every number check.py knows is used", len(used), len(expect), "index.html", tol=0)
    for k, txt in dict.fromkeys(spans):  # each key and its text once (a number may appear twice)
        if k in expect:
            check(f"Tok Pisin Brief: {k} reads {expect[k]} (index.html shows {_html.unescape(txt).strip()})",
                  int(_html.unescape(txt).strip() == expect[k]), 1, "data/source (recomputed)", tol=0)
    # No number outside a checked span: strip checked spans, the live check count, comments and tags.
    rest = re.sub(r'<span data-chk="[a-z0-9_]+">[^<]*</span>', " ", block)
    rest = re.sub(r'<span data-count="[a-z]+">[^<]*</span>', " ", rest)
    rest = re.sub(r"<!--.*?-->", " ", rest, flags=re.S)
    rest = re.sub(r"<[^>]+>", " ", rest)
    labels = {"1", "2", "3", "13", "2018", "2020", "2024", "2025", "2026", "2027", "2034"}  # years, Volume 2A/2D/3A, Figure 1, the 13-year plan
    stray = [n for n in re.findall(r"\d[\d,.]*", rest) if n.rstrip(".,") not in labels]
    check(f"Tok Pisin Brief: no number outside a checked span (found: {', '.join(stray) or 'none'})", len(stray), 0, "index.html", tol=0)
    check("Tok Pisin Brief: REVIEW_TOK_PISIN markers open and close in pairs",
          block.count("<!-- REVIEW_TOK_PISIN:"), block.count("<!-- /REVIEW_TOK_PISIN -->"), "index.html", tol=0)

    # CITATION.cff: valid YAML, required CFF 1.2.0 keys, the same edition as the page.
    cff = yaml.safe_load((ROOT / "CITATION.cff").read_text(encoding="utf-8"))
    req = ["cff-version", "message", "title", "authors", "version", "repository-code", "url", "license"]
    check("CITATION.cff: valid YAML with the required CFF 1.2.0 keys", sum(k in cff for k in req), len(req), "CITATION.cff", tol=0)
    edition = re.search(r"Edition (\d{4}\.\d+)", doc)
    check(f"CITATION.cff: version {cff.get('version')} = the page's edition", int(str(cff.get("version")) == (edition.group(1) if edition else "")),
          1, "CITATION.cff, index.html", tol=0)

    # datapackage.json: valid JSON, one resource per CSV, fields = headers, same edition. (Row counts: build_datapackage.py.)
    dp = json.loads((ROOT / "datapackage.json").read_text(encoding="utf-8"))
    files = sorted(p.relative_to(ROOT).as_posix() for p in list(SOURCE.glob("*.csv")) + list(FIGDATA.glob("*.csv")))
    listed = sorted(r["path"] for r in dp["resources"])
    check("datapackage.json: one resource for every CSV in data/source and data/figures", int(listed == files), 1, "datapackage.json", tol=0)
    bad = [r["path"] for r in dp["resources"]
           if (ROOT / r["path"]).exists() and [f["name"] for f in r["schema"]["fields"]] != list(pd.read_csv(ROOT / r["path"], nrows=0).columns)]
    check(f"datapackage.json: every resource's fields = its CSV header (differ: {', '.join(bad) or 'none'})", len(bad), 0, "datapackage.json", tol=0)
    check("datapackage.json: every resource has a licence and sources", sum(bool(r.get("licenses")) and bool(r.get("sources")) for r in dp["resources"]),
          len(dp["resources"]), "datapackage.json", tol=0)
    check(f"datapackage.json: version {dp.get('version')} = CITATION.cff version", int(str(dp.get("version")) == str(cff.get("version"))), 1,
          "datapackage.json, CITATION.cff", tol=0)


if __name__ == "__main__":
    main()
