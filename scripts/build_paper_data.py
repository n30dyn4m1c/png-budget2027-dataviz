"""Derived analysis for the discussion-paper edition of the site.

Every number here is calculated from the source tables in data/source/, which are
typed from PNG Treasury's Budget documents (table and page recorded in each row).
Nothing is typed in by hand except the assumptions named in ASSUMPTIONS below.

Writes
  data/figures/paper_*.csv      what each new paper figure draws
  data/derived_figures.csv      register of every derived figure quoted in the paper:
                                id, statement, value, formula, inputs, sources, status
  site/paper.json, site/paper-data.js (window.PAPER)

Run:  python scripts/build_paper_data.py   (after build_site_data.py; check.py re-tests it)
"""

import json

import numpy as np
import pandas as pd

from common import FIGDATA, ROOT, SOURCE, unit_denominators

SITE = ROOT / "site"
POP = 10_185_363  # 2024 census final count (data/source/population.csv)

# The only assumptions in this file. Each is a sensitivity, never a headline figure.
ASSUMPTIONS = {
    "pop_growth_low": 0.02,   # illustrative annual population growth after census night
    "pop_growth_high": 0.03,
    "pop_growth_years": 3,    # census (2024) to budget year (2027)
    "interest_rate_hold": None,  # set below to Treasury's own 2027 average interest cost
}

STATUS_NEW = "new: awaiting author spot-check"
STATUS_OLD = "checked 6 Dec 2026"

register = []


def reg(id_, section, statement, value, unit, formula, inputs, sources, status=STATUS_NEW):
    register.append(dict(id=id_, section=section, statement=statement,
                         value=round(float(value), 2) if unit == "ratio" else round(float(value), 1),
                         unit=unit, formula=formula, inputs=inputs, sources=sources, status=status))


# ------------------------------------------------------------------ inputs
fp = pd.read_csv(SOURCE / "fiscal_plan_full.csv")
rh = pd.read_csv(SOURCE / "revenue_history.csv").set_index("item")
pip = pd.read_csv(SOURCE / "pip_economic.csv").pivot(index="item", columns="budget", values="value_kina_m")
ds = pd.read_csv(SOURCE / "debt_stock.csv").set_index("instrument")
dr = pd.read_csv(SOURCE / "debt_risk.csv").set_index("indicator")
dfin = pd.read_csv(SOURCE / "debt_financing.csv")
exp = pd.read_csv(SOURCE / "expenditure_2027.csv").set_index("item")
te = pd.read_csv(SOURCE / "tax_expenditures.csv")
tei = pd.read_csv(SOURCE / "tax_expenditure_items.csv")
explore = json.loads((SITE / "explore.json").read_text())


def t1(budget, line, year):
    """One cell of Volume 1 Table 1 (the 13-year plan) in the given Budget."""
    s = fp[(fp["budget"] == budget) & (fp["line"] == line) & (fp["year"] == year)]["value"]
    return float(s.iloc[0]) if len(s) else np.nan


YEARS = range(2018, 2035)
L = {  # short names for Table 1 lines
    "rev": "Total Revenue", "exp": "Total Expenditure", "bal": "BUDGET BALANCE (Deficit to Surplus)",
    "debt": "Debt (peak in 2026)", "gdp": "GDP (K'million)", "nrgdp": "Non-Resource GDP",
    "int": "Interest Payment (Debt Service)", "mpt": "MPT", "taxx": "Tax Revenue Minus MPT",
    "ntra": "NTRA and other", "rdiv": "Resource Dividends", "grants": "Grants",
    "op": "Operational Component (PE and G&S)", "prov": "Provincial Transfers",
    "cap": "Capital Investment Component", "ntraexp": "Revenue retained by NTRA Agencies",
    "aic": "Average Interest Cost",
}
REV_PARTS = [("taxx", "Tax other than mining and petroleum"), ("mpt", "Mining and petroleum tax"),
             ("rdiv", "Mining, petroleum and gas dividends"), ("ntra", "Agency revenue and other non-tax"),
             ("grants", "Donor grants")]
EXP_PARTS = [("op", "Wages, goods and services"), ("prov", "Transfers to provinces"), ("int", "Interest"),
             ("cap", "Capital investment (PIP)"), ("ntraexp", "Agencies spending revenue they keep")]

TOT = 33373.2  # total revenue and grants 2027 (Vol 1 Table 6)
SPEND = 33123.2  # total expenditure 2027 (Vol 1 Table 7)

# ------------------------------------------------------------------ 1. revenue by vintage (Vol 1 Tables 10, 11, 15, 16)
VINT = [("y2025_outcome", "2025 outcome"), ("y2026_budget", "2026 Budget"),
        ("y2026_supplementary", "2026 Supplementary"), ("y2027_budget", "2027 Budget")]
rev_rows = []
for col, label in VINT:
    total = rh.loc["Total revenue and grants", col]
    tax = rh.loc["Tax revenue", col]
    mpt = rh.loc["Mining and petroleum taxes", col]
    rdiv = rh.loc["Mining, petroleum and gas dividends", col]
    grants = rh.loc["Grants", col]
    nontax = rh.loc["Other revenue (non-tax)", col]
    rev_rows.append(dict(vintage=label, mining_petroleum_tax=mpt, other_tax=round(tax - mpt, 1),
                         resource_dividends=rdiv, other_non_tax=round(nontax - rdiv, 1), grants=grants,
                         total=total, resource_share_pct=round(100 * (mpt + rdiv) / total, 1)))
rev_df = pd.DataFrame(rev_rows)
rev_df.to_csv(FIGDATA / "paper_revenue_vintages.csv", index=False)
r27 = rev_df.iloc[-1]
reg("D01", "4", "Resource revenue in 2027 (mining and petroleum tax plus mining, petroleum and gas dividends)",
    r27.mining_petroleum_tax + r27.resource_dividends, "kina_m",
    "Mining and petroleum taxes + Mining, petroleum and gas dividends",
    "8,153.1 + 1,500.0", "2027 Vol 1 Tables 11, 15")
reg("D02", "4", "Resource revenue as a share of total revenue and grants, 2027", r27.resource_share_pct, "percent",
    "D01 / Total revenue and grants", "9,653.1 / 33,373.2", "2027 Vol 1 Tables 6, 11, 15")
reg("D03", "4", "Resource share of revenue: 2025 outcome / 2026 Budget / 2026 Supplementary",
    rev_df.iloc[2].resource_share_pct, "percent",
    "(MPT + resource dividends) / total revenue and grants, each vintage",
    "; ".join(f"{r.vintage} {r.resource_share_pct}%" for r in rev_df.itertuples()), "2027 Vol 1 Tables 10, 11, 15")
g_rev = 100 * (rh.loc["Total revenue and grants", "y2027_budget"] / rh.loc["Total revenue and grants", "y2025_outcome"] - 1)
g_tax = 100 * (rh.loc["Tax revenue", "y2027_budget"] / rh.loc["Tax revenue", "y2025_outcome"] - 1)
g_gdp = 100 * (ds.loc["GDP", "y2027_budget"] / ds.loc["GDP", "y2025_actual"] - 1)
g_ox = 100 * (t1(2027, "Tax Revenue Minus MPT", 2027) / t1(2027, "Tax Revenue Minus MPT", 2025) - 1)
g_nr = 100 * (t1(2027, "Non-Resource GDP", 2027) / t1(2027, "Non-Resource GDP", 2025) - 1)
reg("D04", "4", "Growth in total revenue and grants from the 2025 outcome to the 2027 Budget", g_rev, "percent",
    "33,373.2 / 23,234.5 - 1",
    f"tax revenue +{g_tax:.1f}%; mining and petroleum tax x{8153.1 / 3883.0:.2f}; tax other than MPT +{g_ox:.1f}% "
    f"(16,018 -> 19,831, Table 1) against non-resource GDP +{g_nr:.1f}% (94,701 -> 116,819)",
    "2027 Vol 1 Tables 1, 10")
reg("D05", "4", "Growth in nominal GDP, 2025 to 2027 (Treasury estimates)", g_gdp, "percent",
    "174,509.1 / 136,485.3 - 1", "", "2027 Vol 1 Table 33")

# ------------------------------------------------------------------ 2. the 13-year plan, a year apart (Vol 1 Table 1, two Budgets)
rows = []
for key, label in REV_PARTS:
    rows.append(("revenue", key, label))
for key, label in EXP_PARTS:
    rows.append(("expenditure", key, label))
rev_out = []
for grp, key, label in rows:
    a, b = t1(2026, L[key], 2034), t1(2027, L[key], 2034)
    cum = sum(t1(2027, L[key], y) - t1(2026, L[key], y) for y in range(2027, 2035))
    sign = 1 if grp == "revenue" else -1  # effect on the budget balance
    rev_out.append(dict(group=grp, component=label, plan_2026_y2034=a, plan_2027_y2034=b, change_y2034=b - a,
                        change_cum_2027_2034=cum, effect_on_balance_y2034=sign * (b - a),
                        effect_on_balance_cum=sign * cum))
# Table 1's expenditure parts leave out the one-off K785m tax-debt swap in 2027 (it is in the total only).
cum_exp_total = sum(t1(2027, L["exp"], y) - t1(2026, L["exp"], y) for y in range(2027, 2035))
resid = cum_exp_total - sum(r["change_cum_2027_2034"] for r in rev_out if r["group"] == "expenditure")
rev_out.append(dict(group="expenditure", component="Tax-debt swap and rounding (in total only)", plan_2026_y2034=0.0,
                    plan_2027_y2034=0.0, change_y2034=0.0, change_cum_2027_2034=round(resid, 1),
                    effect_on_balance_y2034=0.0, effect_on_balance_cum=-round(resid, 1)))
plan_df = pd.DataFrame(rev_out)
plan_df.to_csv(FIGDATA / "paper_plan_revision.csv", index=False)
d_rev34 = t1(2027, L["rev"], 2034) - t1(2026, L["rev"], 2034)
d_exp34 = t1(2027, L["exp"], 2034) - t1(2026, L["exp"], 2034)
d_bal34 = t1(2027, L["bal"], 2034) - t1(2026, L["bal"], 2034)
cum = {k: sum(t1(2027, L[k], y) - t1(2026, L[k], y) for y in range(2027, 2035)) for k in L if k not in ("aic",)}
reg("D06", "5", "Change in the planned 2034 budget balance between the 2026 and 2027 plans", d_bal34, "kina_m",
    "2027 plan 2034 balance - 2026 plan 2034 balance", "2,377 - 19,276", "2026 and 2027 Vol 1 Table 1")
reg("D07", "5", "Of which: lower revenue (negative) and higher spending (shown as its effect on the balance), 2034",
    d_rev34, "kina_m", "Change in total revenue; change in total expenditure",
    f"revenue {d_rev34:,.0f} (other tax {t1(2027, L['taxx'], 2034) - t1(2026, L['taxx'], 2034):,.0f}, "
    f"resource dividends {t1(2027, L['rdiv'], 2034) - t1(2026, L['rdiv'], 2034):,.0f}); spending +{d_exp34:,.0f} "
    f"(capital +{t1(2027, L['cap'], 2034) - t1(2026, L['cap'], 2034):,.0f}, interest +{t1(2027, L['int'], 2034) - t1(2026, L['int'], 2034):,.0f})",
    "2026 and 2027 Vol 1 Table 1")
reg("D08", "5", "Cumulative change in planned balances, 2027-2034 (2027 plan minus 2026 plan)", cum["bal"], "kina_m",
    "Sum over 2027-2034 of the difference in each year",
    f"revenue {cum['rev']:,.0f}; expenditure +{cum['exp']:,.0f}", "2026 and 2027 Vol 1 Table 1")
reg("D09", "5", "Cumulative 2027-2034 change: mining and petroleum tax (+) against resource dividends (-)",
    cum["mpt"], "kina_m", "Sum of yearly differences, MPT and Resource Dividends lines",
    f"MPT +{cum['mpt']:,.0f}; resource dividends {cum['rdiv']:,.0f}; net {cum['mpt'] + cum['rdiv']:,.0f}",
    "2026 and 2027 Vol 1 Table 1")
s26 = 100 * (t1(2026, L["mpt"], 2034) + t1(2026, L["rdiv"], 2034)) / t1(2026, L["rev"], 2034)
s27 = 100 * (t1(2027, L["mpt"], 2034) + t1(2027, L["rdiv"], 2034)) / t1(2027, L["rev"], 2034)
reg("D10", "5", "Resource share of revenue in 2034: 2026 plan / 2027 plan", s27, "percent",
    "(MPT + Resource Dividends) / Total Revenue, 2034", f"2026 plan {s26:.1f}%; 2027 plan {s27:.1f}%",
    "2026 and 2027 Vol 1 Table 1")

g34 = 100 * (t1(2027, L["gdp"], 2034) / t1(2026, L["gdp"], 2034) - 1)
ox26 = 100 * t1(2026, L["taxx"], 2034) / t1(2026, L["nrgdp"], 2034)
ox27 = 100 * t1(2027, L["taxx"], 2034) / t1(2027, L["nrgdp"], 2034)
reg("D27", "5", "Tax other than mining and petroleum as a share of non-resource GDP in 2034: 2026 plan / 2027 plan", ox27,
    "percent", "Tax Revenue Minus MPT / Non-Resource GDP, 2034",
    f"2026 plan {ox26:.1f}%; 2027 plan {ox27:.1f}%; 2034 GDP revised {g34:+.1f}% (283,472 -> 280,594); "
    "printed tax-to-GDP 2034 18.3% -> 15.6%", "2026 and 2027 Vol 1 Table 1")
wf = {k: 100 * (t1(2027, k, 2034) / t1(2027, k, 2027) - 1) for k in
      ("Number of teachers", "Number of police", "Number of health sector workers", "Compensation of Employees")}
reg("D28", "7", "Planned growth 2027-2034 in frontline staff numbers and the wage bill (2027 plan)", wf["Compensation of Employees"],
    "percent", "2034 / 2027 - 1, Table 1 lines",
    f"teachers +{wf['Number of teachers']:.0f}% (79,520 -> 127,535); police +{wf['Number of police']:.0f}% (7,250 -> 13,690); "
    f"health workers +{wf['Number of health sector workers']:.0f}% (18,684 -> 29,966); wage bill +{wf['Compensation of Employees']:.0f}% "
    f"(8,563 -> 14,396) against total revenue +{100 * (t1(2027, L['rev'], 2034) / t1(2027, L['rev'], 2027) - 1):.0f}% (33,373 -> 53,028)",
    "2027 Vol 1 Table 1")

# Balances: overall, primary (before interest), non-resource primary
bal_rows = []
for b in (2026, 2027):
    for y in YEARS:
        bal, i = t1(b, L["bal"], y), t1(b, L["int"], y)
        res = t1(b, L["mpt"], y) + np.nan_to_num(t1(b, L["rdiv"], y))
        gdp, nr = t1(b, L["gdp"], y), t1(b, L["nrgdp"], y)
        prim = bal + i
        nrpb = prim - res
        bal_rows.append(dict(budget=b, year=y, balance=bal, interest=i, primary_balance=prim,
                             resource_revenue=res, non_resource_primary_balance=nrpb,
                             balance_pct_gdp=round(100 * bal / gdp, 2), primary_pct_gdp=round(100 * prim / gdp, 2),
                             nrpb_pct_nrgdp=round(100 * nrpb / nr, 2) if nr == nr else None,
                             rdiv_missing=bool(np.isnan(t1(b, L["rdiv"], y)))))
bal_df = pd.DataFrame(bal_rows)
bal_df.to_csv(FIGDATA / "paper_balances.csv", index=False)


def bd(b, y, c):
    return bal_df[(bal_df.budget == b) & (bal_df.year == y)][c].iloc[0]


reg("D11", "5", "Primary balance (balance before interest), 2027", bd(2027, 2027, "primary_balance"), "kina_m",
    "Budget balance + interest", "250 + 4,003", "2027 Vol 1 Table 1",
    status=STATUS_NEW + " (also in comms package, 6 Dec)")
reg("D12", "5", "Non-resource primary balance, 2027 (per cent of non-resource GDP in inputs)",
    bd(2027, 2027, "non_resource_primary_balance"), "kina_m",
    "Balance + interest - MPT - resource dividends; divided by non-resource GDP",
    f"250 + 4,003 - 8,153 - 1,500 = {bd(2027, 2027, 'non_resource_primary_balance'):,.0f}; "
    f"{bd(2027, 2027, 'nrpb_pct_nrgdp'):.1f}% of non-resource GDP (116,819); 2034: 2026 plan "
    f"{bd(2026, 2034, 'nrpb_pct_nrgdp'):+.1f}%, 2027 plan {bd(2027, 2034, 'nrpb_pct_nrgdp'):+.1f}%",
    "2027 Vol 1 Table 1")

# Debt arithmetic: projected debt changes by exactly minus the balance; history does not.
sfa = {y: t1(2027, L["debt"], y) - t1(2027, L["debt"], y - 1) + t1(2027, L["bal"], y) for y in range(2019, 2026)}
reg("D13", "9", "Debt rose by more than the deficits alone imply, 2019-2025 (sum of stock-flow adjustments)",
    sum(sfa.values()), "kina_m", "Sum over 2019-2025 of (debt_t - debt_t-1 + balance_t)",
    "; ".join(f"{y}: {v:+,.0f}" for y, v in sfa.items()) + ". Projection years 2028-2034: 0 in both plans",
    "2027 Vol 1 Table 1")

# ------------------------------------------------------------------ 3. 2025: estimate in the 2026 Budget vs outcome in the 2027 Budget
OUT = [("Total Revenue", "Total revenue and grants", "revenue"), ("Tax Revenue Minus MPT", "Tax other than mining and petroleum", "revenue"),
       ("MPT", "Mining and petroleum tax", "revenue"), ("Resource Dividends", "Resource dividends", "revenue"),
       ("NTRA and other", "Agency revenue and other non-tax", "revenue"), ("Grants", "Donor grants", "revenue"),
       ("Total Expenditure", "Total expenditure", "spending"), ("Compensation of Employees", "Wages and salaries", "spending"),
       ("Goods and Services", "Goods and services", "spending"), ("Interest Payment (Debt Service)", "Interest", "spending"),
       ("GST & BMT Transfers", "GST and betting tax to provinces", "spending"),
       ("Provincial Functional Grants", "Provincial function grants", "spending"),
       ("Capital Investment Component", "Capital investment (PIP)", "spending"),
       ("GoPNG PIP+SIP", "of which government-funded projects", "spending"),
       ("Concessional Loans", "of which loan-funded projects", "spending"),
       ("Arrears", "Arrears payments", "spending")]
out_rows = []
for line, label, grp in OUT:
    est, act = t1(2026, line, 2025), t1(2027, line, 2025)
    out_rows.append(dict(group=grp, line=label, table1_line=line, estimate_2026_budget=est, outcome_2027_budget=act,
                         gap=round(act - est, 1), outcome_pct_of_estimate=round(100 * act / est, 1)))
out_df = pd.DataFrame(out_rows)
out_df.to_csv(FIGDATA / "paper_outturn_2025.csv", index=False)
o = out_df.set_index("table1_line")
cap_share = o.loc["Capital Investment Component", "gap"] / o.loc["Total Expenditure", "gap"]
reg("D14", "6", "2025 revenue outcome as a share of the estimate printed a year earlier", o.loc["Total Revenue", "outcome_pct_of_estimate"],
    "percent", "2025 column of the 2027 Budget's Table 1 / 2025 column of the 2026 Budget's Table 1",
    "23,235 / 25,408; spending 26,115 / 28,357 = "
    f"{o.loc['Total Expenditure', 'outcome_pct_of_estimate']}%", "2026 and 2027 Vol 1 Table 1",
    status=STATUS_NEW + " (REFERENCE.md already quotes 91% and 92%)")
reg("D15", "6", "Share of the 2025 spending shortfall that fell on capital investment", 100 * cap_share, "percent",
    "(capital outcome - estimate) / (total spending outcome - estimate)",
    f"{o.loc['Capital Investment Component', 'gap']:,.0f} / {o.loc['Total Expenditure', 'gap']:,.0f}; "
    f"provincial function grants {o.loc['Provincial Functional Grants', 'outcome_pct_of_estimate']}% paid; "
    f"wages {o.loc['Compensation of Employees', 'outcome_pct_of_estimate']}%", "2026 and 2027 Vol 1 Table 1")

# ------------------------------------------------------------------ 4. spending per person under other definitions
inkind = exp.loc["Donor support grants", "value_kina_m"]
swap = exp.loc["Liabilities to tax debt swap", "value_kina_m"]
ntra = exp.loc["NTR agency expenditure from retained revenue", "value_kina_m"]
interest = exp.loc["Interest payment (debt service)", "value_kina_m"]
n, g1, g2 = ASSUMPTIONS["pop_growth_years"], ASSUMPTIONS["pop_growth_low"], ASSUMPTIONS["pop_growth_high"]
pp = [
    ("Headline: all 2027 spending, census population", SPEND, POP, "Vol 1 Table 7; 2024 census", "headline"),
    ("Excluding interest on debt", SPEND - interest, POP, "Vol 1 Table 7", "definition"),
    ("Core cash budget: excluding in-kind donor grants, the tax-debt swap and agencies' retained revenue",
     SPEND - inkind - swap - ntra, POP, "Vol 1 Table 7", "definition"),
    (f"All spending, population grown {g1:.0%} a year for {n} years", SPEND, POP * (1 + g1) ** n, "assumption", "population"),
    (f"All spending, population grown {g2:.0%} a year for {n} years", SPEND, POP * (1 + g2) ** n, "assumption", "population"),
]
pp_df = pd.DataFrame([dict(measure=m, spending_kina_m=round(s, 1), population=round(p), kina_per_person=round(s * 1e6 / p),
                           source=src, kind=k) for m, s, p, src, k in pp])
pp_df.to_csv(FIGDATA / "paper_per_person_alternatives.csv", index=False)
reg("D16", "7", "Spending per person under alternative definitions (range of the four alternatives)",
    pp_df.kina_per_person.iloc[1:].min(), "kina",
    "Spending (numerator) / population (denominator), see paper_per_person_alternatives.csv",
    "; ".join(f"{r.measure}: K{r.kina_per_person:,}" for r in pp_df.itertuples()),
    "2027 Vol 1 Table 7; 2024 census; growth rates are assumptions")

# ------------------------------------------------------------------ 5. the capital budget under two definitions (Vol 3A Table 4)
pip_rows = []
for b in (2026, 2027):
    tot = pip[b].sum()
    narrow = pip.loc["Capital formation", b]
    broad = narrow + pip.loc["Capital transfers", b] + pip.loc["Acquisition of existing assets", b]
    pip_rows.append(dict(budget=b, total=round(tot, 1), capital_formation=narrow,
                         capital_transfers=pip.loc["Capital transfers", b],
                         acquisition_existing_assets=pip.loc["Acquisition of existing assets", b],
                         goods_services=pip.loc["Goods and other services", b], current_transfers=pip.loc["Current transfers", b],
                         personnel=pip.loc["Personal emoluments", b],
                         narrow_share_pct=round(100 * narrow / tot, 1), broad_share_pct=round(100 * broad / tot, 1),
                         recurrent_type_share_pct=round(100 * (tot - broad) / tot, 1)))
pip_df = pd.DataFrame(pip_rows)
pip_df.to_csv(FIGDATA / "paper_capital_definitions.csv", index=False)
reg("D17", "8", "Asset-related share of the PIP on a broad definition (capital formation + capital transfers + existing assets): 2026 / 2027",
    pip_df.iloc[1].broad_share_pct, "percent", "(formation + capital transfers + acquisition) / PIP total",
    f"2026 {pip_df.iloc[0].broad_share_pct}%; 2027 {pip_df.iloc[1].broad_share_pct}% "
    f"(narrow: {pip_df.iloc[0].narrow_share_pct}% and {pip_df.iloc[1].narrow_share_pct}%); capital transfers 470.0 -> 1,349.0",
    "2026 and 2027 Vol 3A Table 4")

# ------------------------------------------------------------------ 6. debt burden on several measures
int_rows = []
for b in (2026, 2027):
    for y in YEARS:
        i, r, e = t1(b, L["int"], y), t1(b, L["rev"], y), t1(b, L["exp"], y)
        int_rows.append(dict(budget=b, year=y, interest=i, revenue=r, expenditure=e,
                             interest_pct_revenue=round(100 * i / r, 2), interest_pct_expenditure=round(100 * i / e, 2),
                             average_interest_cost_pct=t1(b, L["aic"], y)))
int_df = pd.DataFrame(int_rows)
int_df.to_csv(FIGDATA / "paper_interest_burden.csv", index=False)
ir = int_df.set_index(["budget", "year"])["interest_pct_revenue"]
reg("D18", "9", "Interest as a share of total revenue and grants: 2018 / 2020 / 2027 (2027 plan)", ir[(2027, 2027)], "percent",
    "Interest / Total Revenue, Table 1", f"2018 {ir[(2027, 2018)]:.1f}%; 2020 {ir[(2027, 2020)]:.1f}%; 2027 {ir[(2027, 2027)]:.1f}%; "
    f"2034: 2027 plan {ir[(2027, 2034)]:.1f}%, 2026 plan {ir[(2026, 2034)]:.1f}%", "2027 Vol 1 Table 1")

debt_rows = []
yrs = [("y2025_actual", 2025), ("y2026_supplementary", 2026), ("y2027_budget", 2027), ("y2028", 2028), ("y2029", 2029),
       ("y2030", 2030), ("y2031", 2031), ("y2032", 2032)]
for col, y in yrs:
    debt = ds.loc["Gross debt", col]
    row = dict(year=y, gross_debt_t33=debt, gdp_t33=ds.loc["GDP", col],
               debt_pct_gdp=round(100 * debt / ds.loc["GDP", col], 1),
               tbill_share_pct=round(100 * ds.loc["Treasury bills", col] / debt, 1),
               external_share_pct=round(100 * ds.loc["External debt", col] / debt, 1))
    if y != 2026:  # Table 1's 2026 column reprints the 2026 Budget, so it does not match Table 33's 2026 debt
        nr = t1(2027, L["nrgdp"], y)
        row.update(debt_pct_nonresource_gdp=round(100 * debt / nr, 1),
                   debt_to_revenue_pct=round(100 * debt / t1(2027, L["rev"], y)))
    debt_rows.append(row)
debt_df = pd.DataFrame(debt_rows)
debt_df.to_csv(FIGDATA / "paper_debt_ratios.csv", index=False)
d27 = debt_df.set_index("year").loc[2027]
reg("D19", "9", "Debt at end-2027 as a share of non-resource GDP (headline: 40.0% of total GDP)",
    d27.debt_pct_nonresource_gdp, "percent", "Gross debt (Table 33) / non-resource GDP (Table 1)",
    f"69,820.6 / 116,819; debt is {d27.debt_to_revenue_pct:.0f}% of a year's revenue and grants",
    "2027 Vol 1 Tables 1, 33")
reg("D20", "9", "Treasury bills as a share of gross debt: 2027 and 2032 projections", debt_df.set_index("year").loc[2032].tbill_share_pct,
    "percent", "Treasury bills / gross debt (Table 33)",
    f"2027 {d27.tbill_share_pct}% (Table 36 prints 18.4%); 2032 {debt_df.set_index('year').loc[2032].tbill_share_pct}%",
    "2027 Vol 1 Tables 33, 36")

borrow = dfin[dfin["flow"] == "borrowing"].set_index("instrument")
repay = dfin[dfin["flow"] == "repayment"]
fin_rows = []
for col, y in [("y2025_actual", 2025), ("y2026_supplementary", 2026), ("y2027", 2027), ("y2028", 2028), ("y2029", 2029),
               ("y2030", 2030), ("y2031", 2031), ("y2032", 2032)]:
    gb = borrow[col].sum()
    fin_rows.append(dict(year=y, gross_borrowing=round(gb, 1), repayments=round(-repay[col].sum(), 1),
                         tbill_share_of_borrowing_pct=round(100 * borrow.loc["Treasury bills", col] / gb, 1)))
fin_df = pd.DataFrame(fin_rows)
fin_df.to_csv(FIGDATA / "paper_gross_financing.csv", index=False)
gb27 = fin_df.set_index("year").loc[2027]
reg("D21", "9", "Gross borrowing in 2027 (all new loans and securities), per cent of GDP in inputs", gb27.gross_borrowing,
    "kina_m", "Sum of borrowing rows, Table 34", f"{100 * gb27.gross_borrowing / ds.loc['GDP', 'y2027_budget']:.1f}% of GDP; "
    f"Treasury bills {gb27.tbill_share_of_borrowing_pct}% of gross borrowing", "2027 Vol 1 Tables 33, 34")

# Interest-rate assumption: what if the average interest cost stayed at its 2027 level?
r27 = t1(2027, L["int"], 2027) / t1(2027, L["debt"], 2026)
ASSUMPTIONS["interest_rate_hold"] = round(r27, 4)
sens = []
for y in range(2028, 2035):
    dprev, i = t1(2027, L["debt"], y - 1), t1(2027, L["int"], y)
    sens.append(dict(year=y, debt_previous_year=dprev, interest_plan=i, implied_rate_pct=round(100 * i / dprev, 2),
                     interest_at_2027_rate=round(r27 * dprev, 1), difference=round(r27 * dprev - i, 1)))
sens_df = pd.DataFrame(sens)
sens_df.to_csv(FIGDATA / "paper_interest_sensitivity.csv", index=False)
reg("D22", "9", "Extra interest 2028-2034 if the average interest cost stayed at its 2027 level (first-round effect only)",
    sens_df.difference.sum(), "kina_m", "Sum over 2028-2034 of (2027 rate x previous-year debt - planned interest)",
    f"2027 rate = 4,003 / 66,216 = {100 * r27:.2f}%; Treasury's plan falls to 4.2% from 2031", "2027 Vol 1 Table 1")
eco = pd.read_csv(SOURCE / "economic_classification_2025_2030.csv")
ii = eco[(eco["code"].isna()) & (eco["item"] == "Interest Payments and Borrowing Related Charges")].iloc[0]
gaps = {y: ii[f"y{y}_projection"] - t1(2027, L["int"], y) for y in (2028, 2029, 2030)}
reg("D29", "9", "Interest projections in two tables of the same Budget: Vol 2A Table 2 minus Vol 1 Table 1, 2030",
    gaps[2030], "kina_m", "Vol 2A Table 2 interest projection - Vol 1 Table 1 interest (2027 plan)",
    "; ".join(f"{y}: {ii[f'y{y}_projection']:,.1f} vs {t1(2027, L['int'], y):,.0f} ({g:+,.0f})" for y, g in gaps.items()),
    "2027 Vol 2A Table 2; 2027 Vol 1 Table 1")
fx = dr.loc["Foreign currency debt", "y2027_budget"] / 100 * ds.loc["Gross debt", "y2027_budget"] / 100
reg("D23", "9", "Rise in debt for each 1% fall in the kina against the currencies PNG owes in (illustrative)", fx, "kina_m",
    "Foreign-currency share x gross debt x 1%", "52.3% x 69,820.6 x 1%", "2027 Vol 1 Tables 33, 36")

# ------------------------------------------------------------------ 7. provinces (Vol 1 Appendix 1; Vol 2A Table 1; census)
prov = pd.DataFrame(explore["provinces"])
prov["own_revenue"] = (prov["gst_transfer"] + prov["bookmakers_tax"] + prov["mining_petroleum_royalties_dividends"]
                       + prov["own_source_revenue"])
for c, src in [("subtotal_goods_services", "service_grants_pp"), ("own_revenue", "own_revenue_pp"),
               ("y2027_budget", "vote_pp"), ("total_resources", "total_resources_pp")]:
    prov[src] = (prov[c] * 1e6 / prov["population_2024"]).round(0)
prov["comparable"] = ~prov["province"].isin(["NCD", "Bougainville"])
pv = prov[["province", "population_2024", "subtotal_goods_services", "own_revenue", "y2027_budget", "total_resources",
           "service_grants_pp", "own_revenue_pp", "vote_pp", "total_resources_pp", "comparable"]]
pv.to_csv(FIGDATA / "paper_provinces.csv", index=False)
q = pv[pv["comparable"]]
rho = q["service_grants_pp"].rank().corr(q["own_revenue_pp"].rank())
lo, hi = q.loc[q["service_grants_pp"].idxmin()], q.loc[q["service_grants_pp"].idxmax()]
reg("D24", "10", "Provincial service-delivery grants per person (20 provinces, excluding NCD and Bougainville): median",
    q["service_grants_pp"].median(), "kina",
    "Goods and services grants (Appendix 1 Table 1.B) / 2024 census population",
    f"lowest {lo.province} K{lo.service_grants_pp:.0f}, highest {hi.province} K{hi.service_grants_pp:.0f}; "
    f"rank correlation with own revenue per person (GST, betting tax, royalties, own-source) {rho:.2f}",
    "2027 Vol 1 Appendix 1 Tables 1.B, 2; 2024 census Table 1")
reg("D25", "10", "Provincial government budget (vote) per person, 20 provinces: median",
    q["vote_pp"].median(), "kina", "Vol 2A Table 1 provincial vote / 2024 census population",
    f"range K{q.vote_pp.min():.0f} ({q.loc[q.vote_pp.idxmin()].province}) to K{q.vote_pp.max():.0f} ({q.loc[q.vote_pp.idxmax()].province})",
    "2027 Vol 2A Table 1; 2024 census Table 1")
avg_s20 = q["subtotal_goods_services"].sum() * 1e6 / q["population_2024"].sum()
avg_sall = prov["subtotal_goods_services"].sum() * 1e6 / prov["population_2024"].sum()
avg_v20 = q["y2027_budget"].sum() * 1e6 / q["population_2024"].sum()
reg("D30", "14", "Entity profiles: provincial service-delivery grants per person, 20-province average (total / population)",
    avg_s20, "kina", "Sum of goods and services grants (Appendix 1 Table 1.B) / sum of 2024 census population, 20 provinces",
    f"20 provinces K{avg_s20:.1f}; all 22 K{avg_sall:.1f}; provincial vote per person, 20 provinces K{avg_v20:.1f}",
    "2027 Vol 1 Appendix 1 Table 1.B; 2027 Vol 2A Table 1; 2024 census Table 1")

# ------------------------------------------------------------------ 8. tax expenditures under two benchmarks (Vol 1 Tables 26, 29)
te_tot = te[(te["breakdown"] == "Tax head") & (te["category"] == "Total revenue forgone")]["y2025"].iloc[0]
zr = tei[(tei["tax"] == "GST") & (tei["item"] == "Zero-rating on certain supplies")]["y2025"].iloc[0]
gst_te = te[(te["breakdown"] == "Tax head") & (te["category"] == "Goods and services tax")]["y2025"].iloc[0]
tax25 = rh.loc["Tax revenue", "y2025_outcome"]
gst25 = rh.loc["GST (net)", "y2025_outcome"]
teb = pd.DataFrame([
    dict(measure="All tax expenditures, as reported", kina_m=te_tot, pct_of_2025_tax=round(100 * te_tot / tax25, 1)),
    dict(measure="Excluding GST zero-rating (mostly exports)", kina_m=round(te_tot - zr, 1),
         pct_of_2025_tax=round(100 * (te_tot - zr) / tax25, 1)),
    dict(measure="GST zero-rating alone", kina_m=zr, pct_of_2025_tax=round(100 * zr / tax25, 1)),
])
teb.to_csv(FIGDATA / "paper_tax_expenditure_benchmarks.csv", index=False)
reg("D26", "10", "Tax expenditures in 2025 as a share of 2025 tax revenue: reported / excluding GST zero-rating",
    teb.iloc[0].pct_of_2025_tax, "percent", "Revenue forgone / tax revenue outcome 2025",
    f"6,366.2 / 19,901.3 = {teb.iloc[0].pct_of_2025_tax}%; without zero-rating (3,099.7) {teb.iloc[1].pct_of_2025_tax}%; "
    f"GST tax expenditures {gst_te:,.1f} vs net GST collected {gst25:,.1f}", "2027 Vol 1 Tables 10, 13, 26, 29")

# ------------------------------------------------------------------ 9. unit switcher denominators (edition 2027.3, phase 3)
# Inputs: data/source/external_context.csv. common.unit_denominators() is shared with build_site_data.py.
ud, us = unit_denominators()
udi = ud.set_index("year")
reg("D31", "units", "Implicit GDP deflator used for 'Real 2027 kina': price level of 2018 / 2025 / 2034 (2027 = 100)",
    100 * udi.loc[2018, "deflator"], "index",
    "Chained from Table 1's printed growth rates: deflator(y) / deflator(y-1) = (1 + nominal GDP growth) / (1 + real GDP growth); "
    "2027 = 100. Real 2027 kina = nominal kina / deflator(year)",
    f"2018 {100 * udi.loc[2018, 'deflator']:.1f}; 2025 {100 * udi.loc[2025, 'deflator']:.1f}; 2026 {100 * udi.loc[2026, 'deflator']:.1f}; "
    f"2034 {100 * udi.loc[2034, 'deflator']:.1f}. Growth rates, not GDP levels: Table 1's 2026 GDP column reprints the 2026 Budget",
    "2027 Vol 1 Table 1 (GDP Nominal Growth, GDP Real Growth)")
reg("D32", "units", "Per-person sensitivity: projected 2027 population at the 2011-2024 intercensal growth rate",
    us["pop_2027_projected"], "people",
    "2024 census x (1 + g)^3, g = (2024 census / 2011 census)^(1/13) - 1",
    f"g = {100 * us['pop_growth']:.2f}% a year; 10,185,363 x (1 + g)^3 = {us['pop_2027_projected']:,.0f}; "
    f"2011 census {us['pop_2011']:,.0f} ({us['pop_2011_status']}); "
    f"2027 spending per person on this base K{SPEND * 1e6 / us['pop_2027_projected']:,.0f}",
    "NSO 2024 Census final figures; NSO 2011 Census (data/source/external_context.csv, awaiting author verification)")

# ------------------------------------------------------------------ 10. explorer charts (edition 2027.3, phase 4)
# D33: reference line of the explorer's province scatter (20-province averages per person).
res20 = q["total_resources"].sum() * 1e6 / q["population_2024"].sum()
reg("D33", "14", "Explorer province scatter: reference lines, 20-province average per person (provincial vote; Appendix 1 total resources)",
    avg_v20, "kina", "Sum over 20 provinces (not NCD, Bougainville) of the amount / sum of their 2024 census population",
    f"vote (Vol 2A Table 1) K{avg_v20:.1f}; Appendix 1 total resources K{res20:.1f}; "
    f"population of the 20 provinces {q['population_2024'].sum():,.0f}",
    "2027 Vol 2A Table 1; 2027 Vol 1 Appendix 1 Table 2; 2024 census Table 1")
# D34: agencies whose 2027 allocation rises in kina but falls in 2027 prices (explorer "winners and losers").
ag_src = pd.read_csv(SOURCE / "agency_2025_2030.csv", dtype={"vote": str})
ag_src = ag_src[ag_src["agency"] != "SECTOR TOTAL"]
d26 = float(udi.loc[2026, "deflator"])
up = ag_src[ag_src["y2027_budget"] > ag_src["y2026_appropriation"]]
hidden = up[up["y2027_budget"] < ag_src.loc[up.index, "y2026_appropriation"] / d26]
reg("D34", "14", "Explorer winners and losers: agencies whose allocation rises from 2026 to 2027 in kina but falls in 2027 prices",
    len(hidden), "count",
    "Count of agencies with 2026 appropriation < 2027 Budget < 2026 appropriation / deflator(2026); deflator from D31 (2027 = 1)",
    f"deflator 2026 = {d26:.4f}, so a nominal rise below {100 * (1 / d26 - 1):.2f}% is a real cut; "
    f"{len(up)} of {len(ag_src)} agencies rise in kina, {len(hidden)} of them fall in real terms: "
    + "; ".join(f"{r.agency} ({100 * (r.y2027_budget / r.y2026_appropriation - 1):+.1f}%)" for r in hidden.itertuples()),
    "2027 Vol 2A Table 1; 2027 Vol 1 Table 1 (GDP growth rates, via D31)")
# D35: the 2034 revision of each small-multiple line (2027 plan against 2026 plan).
rev35 = []
for m in explore["plan_multiples"]:
    a, b = t1(2026, m["line"], 2034), t1(2027, m["line"], 2034)
    if np.isnan(a) or np.isnan(b):
        continue
    unit = next(l["unit"] for l in explore["plan"]["lines"] if l["name"] == m["line"])
    rev35.append((m["short"], unit, a, b))
reg("D35", "14", "Explorer 13-year plan small multiples: 2034 in the 2027 plan against the 2026 plan, 16 lines (headline: total revenue, per cent)",
    next(100 * (b / a - 1) for s_, u, a, b in rev35 if s_ == "Total revenue and grants"), "percent",
    "Kina lines: 2027 plan / 2026 plan - 1 for 2034 (the difference in kina when either value is zero or negative); "
    "per cent lines: difference in percentage points",
    "; ".join(f"{s_} {a:,.1f} -> {b:,.1f} (" + (f"{b - a:+.1f}pp" if u == "percent" else f"{100 * (b / a - 1):+.1f}%"
                                                  if a > 0 and b > 0 else f"{b - a:+,.1f} kina m") + ")"
              for s_, u, a, b in rev35),
    "2026 and 2027 Vol 1 Table 1")

def recs(df):
    return [{k: (None if isinstance(v, float) and np.isnan(v) else (v.item() if hasattr(v, "item") else v))
             for k, v in r.items()} for r in df.to_dict(orient="records")]


# ------------------------------------------------------------------ 11. fiscal tools (edition 2027.3, phase 5)
# Everything below is drawn from data/source/; the few inputs that are not (statutory tax rates, illustrative
# presets, the election allocation) come from data/source/external_context.csv and carry its verification_status.
ec = pd.read_csv(SOURCE / "external_context.csv")


def ext(sid, year=None):
    r = ec[(ec.series_id == sid) & ((ec.year == year) if year is not None else True)]
    if len(r) != 1:
        raise ValueError(f"external_context.csv: expected one row for {sid} {year or ''}")
    r = r.iloc[0]
    return dict(id=sid, value=float(r.value), unit=r.unit, status=r.verification_status, source=r.source,
                placeholder=str(r.source).startswith(("PLACEHOLDER", "ILLUSTRATIVE")), notes=r.notes)


ag27 = pd.read_csv(SOURCE / "agency_2027.csv", dtype={"vote": str})
dsv = pd.read_csv(SOURCE / "debt_service_2027.csv").set_index("item")["value_kina_m"]
sec = pd.read_csv(SOURCE / "sector_2027.csv").set_index("sector")
GROSS = round(ag27.loc[ag27.agency == "SECTOR TOTAL", "value_kina_m"].sum(), 1)  # 52,844.4 (printed 52,844.3)
GROSS_PRINTED = 52844.3  # Vol 2A Table 1 printed total (check.py: sectors sum to it within rounding)
PR_DOM, PR_FOR = dsv["Domestic debt: repayment of principal"], dsv["Foreign debt: repayment of principal"]
GSTX, NTRAX = exp.loc["GST and bookmakers transfers", "value_kina_m"], exp.loc["NTR agency expenditure from retained revenue", "value_kina_m"]
T22 = round(sec["total_kina_m"].sum(), 1)
resid = round(SPEND - (GROSS_PRINTED - PR_DOM - PR_FOR + GSTX + NTRAX), 1)
bridge = [
    dict(step="Gross appropriation (Volume 2A, Table 1)", kind="total", value=GROSS_PRINTED, doc="2027 Vol 2A", table="Table 1", page=None,
         note="All 178 agencies' 2027 appropriations, including vote 299 Public Debt Charges"),
    dict(step="Domestic loan principal repaid (mostly Treasury bills rolled over)", kind="step", value=-PR_DOM, doc="2027 Vol 2D",
         table="Vote 299 economic items", page=711, note="Financing, not spending: the bills are replaced by new ones within the year"),
    dict(step="Foreign loan principal repaid", kind="step", value=-PR_FOR, doc="2027 Vol 2D", table="Vote 299 economic items", page=711,
         note="Financing, not spending"),
    dict(step="Appropriation excluding loan principal", kind="subtotal", value=round(GROSS_PRINTED - PR_DOM - PR_FOR, 1), doc="derived",
         table="Vol 2A T1 less Vol 2D vote 299 principal", page=None, note="Interest (K4,002.8m) stays in: it is spending"),
    dict(step="GST and betting tax passed to provinces", kind="step", value=GSTX, doc="2027 Vol 1", table="Table 7", page=40,
         note="Statutory transfers, in Volume 1's spending but not in Volume 2A's agency appropriations"),
    dict(step="Agencies spending revenue they keep (NTRA)", kind="step", value=NTRAX, doc="2027 Vol 1", table="Table 7", page=40,
         note="Spent under the NTRA Act from retained revenue, outside the appropriation"),
    dict(step="Unexplained gap between Volume 2A and Volume 1 (incl. rounding)", kind="step", value=resid, doc="derived (D36)",
         table="balancing item", page=None,
         note=f"Vol 2A Table 1 excluding principal is K{GROSS_PRINTED - PR_DOM - PR_FOR - T22:,.1f}m above Vol 1 Table 22's sector total; the documents do not explain it"),
    dict(step="Net total expenditure (Volume 1, Table 7)", kind="total", value=SPEND, doc="2027 Vol 1", table="Table 7", page=40,
         note="The spending total used in Figure 1 and throughout the paper"),
]
bridge_df = pd.DataFrame(bridge)
bridge_df.to_csv(FIGDATA / "paper_appropriation_bridge.csv", index=False)
reg("D36", "2", "Appropriation bridge: unexplained gap between Volume 2A's appropriation (excluding loan principal) plus "
    "non-appropriated spending, and Volume 1's total expenditure", resid, "kina_m",
    "Vol 1 T7 total - (Vol 2A T1 total - domestic principal - foreign principal + GST/BMT transfers + NTRA retained spending)",
    f"33,123.2 - (52,844.3 - {PR_DOM:,.1f} - {PR_FOR:,.1f} + {GSTX:,.1f} + {NTRAX:,.1f}); Vol 2A excluding principal "
    f"{GROSS_PRINTED - PR_DOM - PR_FOR:,.1f} vs Vol 1 Table 22 {T22:,.1f} (gap {GROSS_PRINTED - PR_DOM - PR_FOR - T22:,.1f})",
    "2027 Vol 1 Tables 7, 22; 2027 Vol 2A Table 1; 2027 Vol 2D vote 299")

# Stress-tester baseline (Vol 1 Tables 1, 6, 7, 11) and its one estimated parameter: the buoyancy of tax other than
# mining and petroleum with respect to non-resource GDP that Treasury's own plan implies for 2025-2027 (D37).
g_tax_ox = t1(2027, L["taxx"], 2027) / t1(2027, L["taxx"], 2025) - 1
g_nrgdp = t1(2027, L["nrgdp"], 2027) / t1(2027, L["nrgdp"], 2025) - 1
buoy = g_tax_ox / g_nrgdp
reg("D37", "stress", "Stress-tester: buoyancy of tax other than mining and petroleum with respect to non-resource GDP implied by Treasury's plan, 2025-2027",
    round(buoy, 2), "ratio", "(Tax other than MPT 2027 / 2025 - 1) / (Non-resource GDP 2027 / 2025 - 1)",
    f"({t1(2027, L['taxx'], 2027):,.0f} / {t1(2027, L['taxx'], 2025):,.0f} - 1) / ({t1(2027, L['nrgdp'], 2027):,.0f} / {t1(2027, L['nrgdp'], 2025):,.0f} - 1) "
    f"= {100 * g_tax_ox:.1f}% / {100 * g_nrgdp:.1f}%. A 1 percentage point shortfall in non-resource GDP growth costs "
    f"about K{t1(2027, L['taxx'], 2027) * buoy / 100:,.0f}m of tax (first round)",
    "2027 Vol 1 Table 1")
o25 = out_df.set_index("table1_line")
mpt_miss = o25.loc["MPT", "outcome_2027_budget"] / o25.loc["MPT", "estimate_2026_budget"] - 1
arr_over = o25.loc["Arrears", "gap"] + max(0.0, o25.loc["Compensation of Employees", "gap"])
el = ext("election_allocation_2027")
gs = ext("stress_preset_growth_shock_pp")
es = ext("stress_preset_election_overrun_share")
stress_base = dict(
    revenue=TOT, spending=SPEND, balance=t1(2027, L["bal"], 2027), tax_ex_mpt=t1(2027, L["taxx"], 2027),
    mpt=float(rh.loc["Mining and petroleum taxes", "y2027_budget"]), swap=exp.loc["Liabilities to tax debt swap", "value_kina_m"],
    gdp=t1(2027, L["gdp"], 2027), nrgdp=t1(2027, L["nrgdp"], 2027), debt=t1(2027, L["debt"], 2027),
    debt_pct_printed=t1(2027, "Debt (peak in 2026): % of GDP (passed peak in 2023)", 2027),
    nr_real_growth=t1(2027, "GDP Non-resource Real Growth (%)", 2027), nr_nominal_growth=t1(2027, "GDP Non-resource Nominal Growth (%)", 2027),
    buoyancy=round(buoy, 2), election=el, growth_preset=gs, election_share=es,
    mpt_miss_2025=round(mpt_miss, 4), overrun_2025=round(arr_over, 1),
    overrun_2025_parts=dict(arrears=o25.loc["Arrears", "gap"], wages=o25.loc["Compensation of Employees", "gap"]))


def stress(b, g=0.0, mv=0.0, elx=0.0, sw=1.0, ar=0.0):
    """The stress-tester's formula (site/fiscal-tools.js uses the same one). Returns balance, debt, GDP, ratio."""
    d_rev = b["tax_ex_mpt"] * b["buoyancy"] * g / 100 + b["mpt"] * mv - (1 - sw) * b["swap"]
    d_exp = elx + ar - (1 - sw) * b["swap"]
    bal = b["balance"] + d_rev - d_exp
    gdp = b["gdp"] + b["nrgdp"] * g / 100
    debt = b["debt"] - (bal - b["balance"])
    return dict(revenue=b["revenue"] + d_rev, spending=b["spending"] + d_exp, balance=bal, gdp=gdp, debt=debt, debt_pct=100 * debt / gdp)


el_over = round(es["value"] / 100 * el["value"], 1)
PRESETS = [
    dict(id="baseline", label="Treasury baseline (+K250m)", g=0.0, mv=0.0, el=0.0, sw=1.0, ar=0.0,
         why="The 2027 Budget as printed: Vol 1 Tables 1, 6 and 7."),
    dict(id="growth", label="Conservative multilateral growth", g=gs["value"], mv=0.0, el=0.0, sw=1.0, ar=0.0,
         why=f"Non-resource growth {abs(gs['value']):.1f} percentage point below Treasury's. Illustrative until the author enters a published IMF or World Bank forecast (external_context.csv)."),
    dict(id="election", label="Election cost overrun", g=0.0, mv=0.0, el=el_over, sw=1.0, ar=0.0,
         why=f"{es['value']:.0f}% of the K{el['value']:,.1f}m election allocation spent above budget. Both numbers await the author's check (external_context.csv)."),
    dict(id="combined", label="Combined stress", g=gs["value"], mv=round(mpt_miss, 3), el=el_over, sw=1.0, ar=round(arr_over, 0),
         why=f"The three above, plus 2025's misses repeated: mining and petroleum tax {100 * mpt_miss:.1f}% below estimate and arrears and wages K{arr_over:,.0f}m above (Section 6, Table 1)."),
]
for pr in PRESETS:
    pr["result"] = {k: round(v, 2) for k, v in stress(stress_base, pr["g"], pr["mv"], pr["el"], pr["sw"], pr["ar"]).items()}
pd.DataFrame([dict(preset=p_["label"], growth_shock_pp=p_["g"], mpt_variance=p_["mv"], election_overrun_kina_m=p_["el"],
                   swap_realised=p_["sw"], arrears_personnel_overrun_kina_m=p_["ar"], **{f"result_{k}": v for k, v in p_["result"].items()})
              for p_ in PRESETS]).to_csv(FIGDATA / "paper_stress_presets.csv", index=False)
cmb = PRESETS[-1]["result"]
reg("D38", "stress", "Stress-tester 'Combined stress' preset: 2027 budget balance (debt-to-GDP in inputs)", cmb["balance"], "kina_m",
    "250.0 + TaxExMPT x buoyancy x g/100 + MPT x v - election overrun - arrears/personnel overrun (swap fully realised); "
    "debt = 69,821 - change in balance; GDP = 174,509.1 + non-resource GDP x g/100",
    f"g = {gs['value']} pp (illustrative), buoyancy {buoy:.2f} (D37), v = {100 * mpt_miss:.1f}% (2025 MPT outcome / estimate), "
    f"election overrun K{el_over:,.1f}m ({es['value']:.0f}% of K{el['value']:,.1f}m, unverified), arrears + wages overrun K{arr_over:,.0f}m "
    f"(2025 outcome - estimate); debt {cmb['debt']:,.0f}, GDP {cmb['gdp']:,.0f}, debt-to-GDP {cmb['debt_pct']:.1f}% (baseline 40.0%)",
    "2026 and 2027 Vol 1 Table 1; data/source/external_context.csv (election allocation and two illustrative presets)")

# Arrears: Table 23 history and what 2027 sets aside for past liabilities (Table 1, Table 7, Vol 3A project lines).
arr = pd.read_csv(SOURCE / "arrears.csv")
arr_hist = arr[arr.year != "Total"].copy()
arr_hist["year"] = arr_hist["year"].astype(int)
arr_hist["unspent"] = (arr_hist["revised_appropriation"] - arr_hist["expenditure"]).round(1)
pipp = pd.read_csv(SOURCE / "pip_projects_2027_2031.csv", dtype={"vote": str, "pip": str})
pip_arr = pipp[pipp["project"].str.contains(r"arrears|outstanding", case=False, regex=True)]
prov = [dict(item="Arrears payments (cash)", value=t1(2027, "Arrears", 2027), kind="cash", doc="2027 Vol 1", table="Table 1", page=3,
             note="Payments of past unpaid bills planned for 2027")]
prov.append(dict(item="Liabilities to tax-debt swap", value=exp.loc["Liabilities to tax debt swap", "value_kina_m"], kind="swap",
                 doc="2027 Vol 1", table="Table 7", page=40, note="Government debts to firms offset against their tax debts; no cash moves"))
for r in pip_arr.itertuples():
    prov.append(dict(item=f"{r.project.strip()} (PIP {r.pip})", value=float(r.y2027), kind="pip", doc="2027 Vol 3A/3B", table="PIP project list",
                     page=None, note=f"{r.agency}; 2027-2031 total K{r.five_year_total:,.1f}m"))
prov_df = pd.DataFrame(prov)
stock = ec[ec.series_id.str.startswith("arrears_stock_")]
arrears = dict(history=recs(arr_hist), total=recs(arr[arr.year == "Total"]), provision=recs(prov_df),
               provision_total=round(prov_df.value.sum(), 1),
               stock=[dict(id=r.series_id, label=r.series_id.replace("arrears_stock_", "").replace("_", " ").capitalize(),
                           year=int(r.year), value=float(r.value), status=r.verification_status, source=r.source, notes=r.notes)
                      for r in stock.itertuples()])
pd.concat([prov_df.assign(group="2027 provision"),
           arr_hist.rename(columns={"year": "item"}).assign(group="Table 23 history")], ignore_index=True
          ).to_csv(FIGDATA / "paper_arrears.csv", index=False)
reg("D39", "arrears", "Arrears chart: 2027 provision for past liabilities (cash arrears + tax-debt swap + PIP lines named arrears or outstanding)",
    arrears["provision_total"], "kina_m", "Table 1 arrears 2027 + Table 7 tax-debt swap + 2027 column of PIP lines whose title contains 'arrears' or 'outstanding'",
    " + ".join(f"{r.item} {r.value:,.1f}" for r in prov_df.itertuples())
    + f"; Table 23: 2020-2026 revised appropriations {arr_hist.revised_appropriation.sum():,.1f}, spent {arr_hist.expenditure.sum():,.1f} "
    f"(2026: {arr_hist.set_index('year').loc[2026, 'expenditure']:,.1f} of {arr_hist.set_index('year').loc[2026, 'revised_appropriation']:,.1f}, year to date)",
    "2027 Vol 1 Tables 1, 7, 23; 2027 Vol 3A/3B")

# Tax calculator: statutory schedules and illustrative inputs (external_context.csv), the tax receipt from Table 22.
def schedule(yr):
    out = []
    i = 1
    while len(ec[ec.series_id == f"pit_threshold_{yr}_b{i}"]):
        th, rt = ext(f"pit_threshold_{yr}_b{i}", yr), ext(f"pit_rate_{yr}_b{i}", yr)
        out.append(dict(from_kina=th["value"], rate_pct=rt["value"], status=th["status"], placeholder=th["placeholder"] or rt["placeholder"]))
        i += 1
    return out


def pit(y, sch):
    t = 0.0
    for i, b in enumerate(sch):
        hi = sch[i + 1]["from_kina"] if i + 1 < len(sch) else float("inf")
        t += b["rate_pct"] / 100 * max(0.0, min(y, hi) - b["from_kina"])
    return t


RECEIPT = [("Debt interest", ["Interest payments"]), ("Education", ["Education"]), ("Health", ["Health"]),
           ("Law and order", ["Law and justice"]), ("Provinces", ["Provinces"]), ("Infrastructure", ["Transport", "Utilities"]),
           ("Other functions", ["Administration", "Cross-cutting", "Economic", "Community and culture"])]
rc = [dict(category=c, sectors=s, kina_m=round(sec.loc[s, "total_kina_m"].sum(), 1)) for c, s in RECEIPT]
for r in rc:
    r["share"] = r["kina_m"] / T22
pd.DataFrame([dict(category=r["category"], table22_sectors="; ".join(r["sectors"]), kina_m=r["kina_m"], share_pct=round(100 * r["share"], 2))
              for r in rc]).to_csv(FIGDATA / "paper_tax_receipt_shares.csv", index=False)
pgp = pd.read_csv(SOURCE / "provincial_grants_2027.csv")
teach_sal = pgp["teacher_salaries"].sum()
n_teach = t1(2027, "Number of teachers", 2027)
teacher_avg = round(teach_sal * 1e6 / n_teach, -2)
reg("D40", "tax", "Tax receipt: share of Table 22 spending on debt interest (each of seven categories in inputs)",
    100 * rc[0]["share"], "percent", "Category total / Table 22 total (30,992.1); seven categories, shares sum to 100%",
    "; ".join(f"{r['category']} {100 * r['share']:.1f}% ({' + '.join(r['sectors'])}, K{r['kina_m']:,.1f}m)" for r in rc),
    "2027 Vol 1 Table 22")
reg("D41", "tax", "Tax calculator preset 'Teacher': average budgeted teacher salary, 2027 (rounded to K100)", teacher_avg, "kina",
    "Teacher salaries in Appendix 1 Table 1.A (all provinces) / number of teachers in Table 1",
    f"{teach_sal:,.1f}m / {n_teach:,.0f} = K{teach_sal * 1e6 / n_teach:,.0f}; includes allowances paid with salaries; an average, not a pay point",
    "2027 Vol 1 Appendix 1 Table 1.A; 2027 Vol 1 Table 1")
s26, s27 = schedule(2026), schedule(2027)
tax_tool = dict(
    schedules={"2026": s26, "2027": s27}, schedule_placeholder=any(b["placeholder"] for b in s27),
    gst_rate=ext("gst_rate"), gst_months=ext("gst_exemption_months_2027"), weekly_spend=ext("illustrative_weekly_household_spend"),
    presets=[dict(id="zero", label="K0", annual=0.0, status="edge case"),
             dict(id="graduate", label="Graduate", annual=ext("salary_preset_graduate")["value"], status=ext("salary_preset_graduate")["status"]),
             dict(id="teacher", label="Teacher (average)", annual=teacher_avg, status="derived D41"),
             dict(id="manager", label="Senior manager", annual=ext("salary_preset_senior_manager")["value"], status=ext("salary_preset_senior_manager")["status"])],
    receipt=rc, receipt_total=T22, examples=[dict(annual=y, pit_2026=round(pit(y, s26), 2), pit_2027=round(pit(y, s27), 2))
                                             for y in (0, 15000, 20000, 30000, teacher_avg, 150000, 500000)])

# Fiscal-cycle hooks: optional MYEFO / Final Budget Outcome rows (data/source/actuals_history.csv). Empty until the
# author adds rows; the site's overlays switch on by themselves when rows exist. Wide columns myefo_YYYY / fbo_YYYY
# (one row per Table 1 line) are accepted too and folded into the long form.
ah = pd.read_csv(SOURCE / "actuals_history.csv")
wide = [c for c in ah.columns if pd.Series([c]).str.match(r"^(myefo|fbo)_\d{4}$").iloc[0]]
if wide:
    w = ah.melt(id_vars=[c for c in ah.columns if c not in wide], value_vars=wide, var_name="col", value_name="v").dropna(subset=["v"])
    w["year"] = w["col"].str[-4:].astype(int)
    w["kind"] = w["col"].str.split("_").str[0]
    w = w.pivot_table(index=["year", "line"], columns="kind", values="v", aggfunc="first").reset_index()
    ah = pd.concat([ah.drop(columns=wide), w], ignore_index=True)
# One row per (year, line): wide and long entries for the same line are merged (first non-blank value of each column).
if len(ah):
    ah = ah.groupby(["year", "line"], as_index=False, sort=True).first()
reality = []
for r in ah.to_dict(orient="records"):
    if pd.isna(r.get("line")) or pd.isna(r.get("year")):
        continue
    reality.append({k: (None if isinstance(v, float) and np.isnan(v) else v) for k, v in r.items()})
pd.DataFrame(reality, columns=list(ah.columns)).to_csv(FIGDATA / "paper_budget_vs_reality.csv", index=False)
fiscal_tools = dict(bridge=recs(bridge_df), bridge_t22=T22, stress=dict(base=stress_base, presets=PRESETS), arrears=arrears,
                    tax=tax_tool, reality=reality)

# ------------------------------------------------------------------ figures already in the posts (checked earlier)
reg("P01", "7", "2027 spending per person (all spending / 2024 census)", round(SPEND * 1e6 / POP), "kina",
    "33,123.2m / 10,185,363", "", "2027 Vol 1 Table 7; 2024 census", status=STATUS_OLD)
reg("P02", "8", "PIP capital formation share: 2026 / 2027", pip_df.iloc[1].narrow_share_pct, "percent",
    "Capital formation / PIP total", "2026 48.8%; 2027 40.3%", "2026 and 2027 Vol 3A Table 4", status=STATUS_OLD)
reg("P03", "5", "Tax other than mining and petroleum in 2034: 2026 plan / 2027 plan", t1(2027, L["taxx"], 2034), "kina_m",
    "Table 1 line", "43,033 / 35,108", "2026 and 2027 Vol 1 Table 1", status=STATUS_OLD)

# ------------------------------------------------------------------ write
reg_df = pd.DataFrame(register)
reg_df.to_csv(ROOT / "data" / "derived_figures.csv", index=False)


paper = dict(revenue_vintages=recs(rev_df), plan_revision=recs(plan_df), balances=recs(bal_df), outturn_2025=recs(out_df),
             per_person=recs(pp_df), capital_definitions=recs(pip_df), interest=recs(int_df), debt_ratios=recs(debt_df),
             gross_financing=recs(fin_df), interest_sensitivity=recs(sens_df), provinces=recs(pv),
             tax_benchmarks=recs(teb), derived=recs(reg_df), assumptions=ASSUMPTIONS, tools=fiscal_tools)
txt = json.dumps(paper, separators=(",", ":"))
(SITE / "paper.json").write_text(txt)
(SITE / "paper-data.js").write_text("window.PAPER=" + txt + ";\n")
print(f"paper data: {len(reg_df)} derived figures ({(reg_df.status != STATUS_OLD).sum()} new), "
      f"{len(paper) - 3} tables -> site/paper-data.js")
