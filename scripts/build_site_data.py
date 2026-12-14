"""Build the data for the explorer chapters of the website.

Reads the source tables in data/source/ and writes site/explore.json, plus
site/explore-data.js (the same data as `window.EXPLORE`, so the page also works when
opened straight from disk).

Also writes the omni-search index, site/search-index.json and site/search-index.js
(`window.SEARCH`, loaded only when a reader opens search or an entity profile). See
search_index() for the schema.

Run:  python scripts/build_site_data.py   (after extract_tables.py)
"""

import csv
import html as htmllib
import json
import re

import pandas as pd

import common
from build_detail import NAME_FIXES
from common import SOURCE

SITE = common.ROOT / "site"

VOTE_TO_PROVINCE = {
    "571": "Western", "572": "Gulf", "573": "Central", "574": "NCD", "575": "Milne Bay", "576": "Oro",
    "577": "Southern Highlands", "578": "Enga", "579": "Western Highlands", "580": "Simbu",
    "581": "Eastern Highlands", "582": "Morobe", "583": "Madang", "584": "East Sepik", "585": "Sandaun",
    "586": "Manus", "587": "New Ireland", "588": "East New Britain", "589": "West New Britain",
    "590": "Bougainville", "591": "Hela", "592": "Jiwaka",
}

SECTOR_NAMES = {"Social Services": "Social services", "Law and Order": "Law and order",
                "Administrative": "Administration"}


def r1(x):
    return None if pd.isna(x) else round(float(x), 1)


def records(df, cols=None):
    df = df if cols is None else df[cols]
    out = []
    for row in df.to_dict(orient="records"):
        out.append({k: (None if isinstance(v, float) and pd.isna(v) else v) for k, v in row.items()})
    return out


def plan():
    fp = pd.read_csv(SOURCE / "fiscal_plan_full.csv")
    order = list(dict.fromkeys(fp.loc[fp["budget"] == 2027, "line"]))
    order += [l for l in dict.fromkeys(fp["line"]) if l not in order]
    series = {}
    for (b, line), g in fp.groupby(["budget", "line"]):
        series.setdefault(line, {})[str(b)] = {str(int(y)): v for y, v in zip(g["year"], g["value"])}
    units = fp.groupby("line")["unit"].first().to_dict()
    return dict(lines=[dict(name=l, unit="percent" if units[l] == "percent" else
                            ("count" if l.lower().startswith("number of") else "kina_m"), data=series[l])
                       for l in order])


def agencies():
    ag = pd.read_csv(SOURCE / "agency_2025_2030.csv", dtype={"vote": str})
    ag = ag[ag["agency"] != "SECTOR TOTAL"].copy()
    cols = ["y2025_actual", "y2026_appropriation", "y2027_budget", "y2028_projection", "y2029_projection",
            "y2030_projection"]
    rows = []
    for r in ag.itertuples():
        rows.append(dict(sector=SECTOR_NAMES.get(r.sector, r.sector), vote=r.vote, agency=r.agency,
                         v=[r1(getattr(r, c)) for c in cols], placed=r.placement != "printed"))
    return rows


def economic():
    ec = pd.read_csv(SOURCE / "economic_classification_2025_2030.csv", dtype={"code": str})
    cols = ["y2025_actual", "y2026_appropriation", "y2027_budget", "y2028_projection", "y2029_projection",
            "y2030_projection"]
    rows = []
    for r in ec.itertuples():
        rows.append(dict(group=r.group, code=r.code if isinstance(r.code, str) else "", item=r.item,
                         total=r.note == "group total", v=[r1(getattr(r, c)) for c in cols]))
    return rows


def pip():
    p = pd.read_csv(SOURCE / "pip_projects_2027_2031.csv", dtype={"vote": str, "pip": str}).fillna("")
    rows = []
    for r in p.itertuples():
        rows.append(dict(sector=SECTOR_NAMES.get(r.sector, r.sector), vote=r.vote, agency=r.agency, pip=r.pip,
                         project=r.project, type=r.type, total=r1(r.five_year_total),
                         v=[r1(getattr(r, f"y{y}")) for y in range(2027, 2032)],
                         funding=r.funding_named, objective=r.objective, location=r.location,
                         exact=r.placement in ("printed", "no amounts printed")))
    return rows


def provinces():
    pg = pd.read_csv(SOURCE / "provincial_grants_2027.csv")
    pop = pd.read_csv(SOURCE / "population_provinces.csv")[["province", "population_2024"]]
    ag = pd.read_csv(SOURCE / "agency_2025_2030.csv", dtype={"vote": str})
    votes = ag[ag["vote"].isin(VOTE_TO_PROVINCE)].assign(province=lambda d: d["vote"].map(VOTE_TO_PROVINCE))
    votes = votes[["province", "vote", "agency", "y2025_actual", "y2026_appropriation", "y2027_budget"]]
    pp = pd.read_csv(SOURCE / "pip_projects_2027_2031.csv", dtype={"vote": str})
    pip_vote = pp[pp["vote"].isin(VOTE_TO_PROVINCE)].groupby("vote")["y2027"].sum()
    votes["pip_2027"] = votes["vote"].map(pip_vote).fillna(0.0)
    m = pg.merge(pop, on="province").merge(votes, on="province")
    rows = []
    for r in m.to_dict(orient="records"):
        rows.append({k: (round(v, 4) if isinstance(v, float) else v) for k, v in r.items()})
    return rows


def main():
    revh = pd.read_csv(SOURCE / "revenue_history.csv")
    te = pd.read_csv(SOURCE / "tax_expenditures.csv")
    ti = pd.read_csv(SOURCE / "tax_expenditure_items.csv")
    dv = pd.read_csv(SOURCE / "dividends.csv")
    ar = pd.read_csv(SOURCE / "arrears.csv")
    ds = pd.read_csv(SOURCE / "debt_stock.csv")
    df = pd.read_csv(SOURCE / "debt_financing.csv")
    dr = pd.read_csv(SOURCE / "debt_risk.csv")
    data = dict(
        plan=plan(),
        revenue_history=records(revh.drop(columns=["doc"])),
        tax_expenditures=records(te.drop(columns=["doc"])),
        tax_expenditure_items=records(ti.drop(columns=["doc"])),
        dividends=records(dv.drop(columns=["doc"])),
        arrears=records(ar.drop(columns=["doc"])),
        debt_stock=records(ds.drop(columns=["doc"])),
        debt_financing=records(df.drop(columns=["doc"])),
        debt_risk=records(dr.drop(columns=["doc"])),
        agencies=agencies(),
        economic=economic(),
        pip=pip(),
        provinces=provinces(),
        sector_funding=records(pd.read_csv(SOURCE / "sector_2027.csv").dropna(subset=["capital"])
                               [["sector", "gopng_capital", "grants", "loans", "capital"]]),
        province_tiles=PROVINCE_TILES,
        plan_multiples=[dict(line=l, short=t) for l, t in PLAN_MULTIPLES],
        debt_milestones=debt_milestones(ds, df),
    )
    text = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    (SITE / "explore.json").write_text(text, encoding="utf-8")
    (SITE / "explore-data.js").write_text("window.EXPLORE=" + text + ";\n", encoding="utf-8")
    print(f"site/explore.json written ({len(text) // 1024} KB)")

    idx = search_index(data)
    text = json.dumps(idx, separators=(",", ":"), ensure_ascii=False)
    (SITE / "search-index.json").write_text(text, encoding="utf-8")
    (SITE / "search-index.js").write_text("window.SEARCH=" + text + ";\n", encoding="utf-8")
    print(f"site/search-index.json written ({len(text) // 1024} KB): "
          + ", ".join(f"{k} {v}" for k, v in idx["counts"].items()))

    units = units_data()
    text = json.dumps(units, separators=(",", ":"), ensure_ascii=False)
    (SITE / "units-data.js").write_text("window.UNITS=" + text + ";\n", encoding="utf-8")
    print(f"site/units-data.js written: {len(units['years'])} years, US$ rate {units['fx']['status']}, "
          f"2011 census {units['pop']['status_2011']}")


# ---------------------------------------------------------------------------- explorer layouts (edition 2027.3, phase 4)
# The provincial tile map (site/explore.js, provinceTiles): one square per province on a grid, placed roughly
# where it sits on the map (col = west to east, row = north to south), grouped by region. A layout, not data:
# check.py verifies it names each of the 22 provinces once and puts no two in the same cell.
PROVINCE_TILES = [dict(province=p, abbr=a, region=r, col=c, row=w) for p, a, r, c, w in [
    ("Manus", "MAN", "Islands", 2, 0), ("New Ireland", "NIP", "Islands", 6, 0),
    ("Sandaun", "SAN", "Momase", 0, 1), ("East Sepik", "ESP", "Momase", 1, 1), ("Madang", "MAD", "Momase", 2, 1),
    ("West New Britain", "WNB", "Islands", 5, 1), ("East New Britain", "ENB", "Islands", 6, 1),
    ("Bougainville", "ARB", "Islands", 7, 1),
    ("Hela", "HEL", "Highlands", 0, 2), ("Enga", "ENG", "Highlands", 1, 2), ("Western Highlands", "WHP", "Highlands", 2, 2),
    ("Jiwaka", "JIW", "Highlands", 3, 2), ("Morobe", "MOR", "Momase", 4, 2),
    ("Western", "WES", "Southern", 0, 3), ("Southern Highlands", "SHP", "Highlands", 1, 3), ("Simbu", "SIM", "Highlands", 2, 3),
    ("Eastern Highlands", "EHP", "Highlands", 3, 3), ("Oro", "ORO", "Southern", 4, 3),
    ("Gulf", "GUL", "Southern", 1, 4), ("Central", "CEN", "Southern", 2, 4), ("NCD", "NCD", "Southern", 3, 4),
    ("Milne Bay", "MBP", "Southern", 5, 4),
]]


# The 13-year plan's small multiples (site/explore.js, planMultiples): the 16 Table 1 lines that carry most of the
# revenue, spending, balance and debt story. Register D35 (build_paper_data.py) records their 2034 revisions.
PLAN_MULTIPLES = [
    ("Total Revenue", "Total revenue and grants"), ("Tax Revenue Minus MPT", "Tax other than mining and petroleum"),
    ("MPT", "Mining and petroleum tax"), ("Resource Dividends", "Resource dividends"), ("Grants", "Donor grants"),
    ("Tax-to-GDP", "Tax to GDP"), ("Total Expenditure", "Total spending"),
    ("Compensation of Employees", "Wages and salaries"), ("Goods and Services", "Goods and services"),
    ("Interest Payment (Debt Service)", "Interest on debt"), ("Capital Investment Component", "Capital investment"),
    ("Provincial Transfers", "Transfers to provinces"), ("BUDGET BALANCE (Deficit to Surplus)", "Budget balance"),
    ("Debt (peak in 2026)", "Debt"), ("Debt (peak in 2026): % of GDP (passed peak in 2023)", "Debt to GDP"),
    ("GDP (K'million)", "Nominal GDP"),
]


def debt_milestones(ds, df):
    """Repayment milestones for the debt timeline: the sovereign bond (Eurobond). The year and the kina amount are
    Table 33/34 values; the US$ face value is in data/source/external_context.csv (awaiting author verification)."""
    ec = pd.read_csv(common.EXTERNAL_CONTEXT)
    usd = ec[ec.series_id == "sovereign_bond_face_value_usd"].iloc[0]
    rep = df[(df["instrument"] == "Sovereign bond") & (df["flow"] == "repayment")].iloc[0]
    year = next(int(c[1:5]) for c in ["y2025_actual", "y2026_supplementary", "y2027", "y2028", "y2029", "y2030",
                                       "y2031", "y2032"] if rep[c] < 0)
    stock = ds.set_index("instrument").loc["Sovereign bond"]
    return [dict(id="sovereign_bond", instrument="Sovereign bond", year=year,
                 kina_m=round(-float(rep[f"y{year}"]), 1), stock_before=round(float(stock["y2027_budget"]), 1),
                 table="Tables 33 and 34", page=int(rep["page"]),
                 usd_m=float(usd.value), usd_status=usd.verification_status, usd_year=int(usd.year))]


# ---------------------------------------------------------------------------- unit switcher denominators
#
# site/units-data.js (window.UNITS), read by site/units.js; data/figures/unit_denominators.csv (same table).
# Every input is in data/source/external_context.csv; rows not taken from data/source/ carry
# verification_status "needs_author_verification" and the site says so wherever they are used.
#   years[i], gdp27[i], gdp26[i], defl[i] (2027 = 1, D31), pop_proj[i] (D32); pop.census; fx.rate.
def units_data():
    t, s = common.unit_denominators()
    t.round(6).to_csv(common.FIGDATA / "unit_denominators.csv", index=False)
    nz = lambda v: None if pd.isna(v) else round(float(v), 6)
    return dict(
        schema=1, base_year=s["base_year"],
        years=[int(y) for y in t.year], gdp27=[nz(v) for v in t.gdp_b2027], gdp26=[nz(v) for v in t.gdp_b2026],
        defl=[nz(v) for v in t.deflator], pop_proj=[round(float(v)) for v in t.pop_projected],
        pop=dict(census=round(s["pop_census"]), status=s["pop_census_status"], growth=round(s["pop_growth"], 6),
                 census_2011=round(s["pop_2011"]), status_2011=s["pop_2011_status"], span=s["pop_growth_span"],
                 projected_2027=round(s["pop_2027_projected"])),
        fx=dict(rate=s["fx_usd_per_kina"], year=s["fx_year"], status=s["fx_status"], source=s["fx_source"]),
        src=dict(file="data/source/external_context.csv", derived="data/figures/unit_denominators.csv",
                 gdp="PNG Treasury, 2027 (and 2026) National Budget, Volume 1, Table 1",
                 deflator="Implicit GDP deflator from Table 1 nominal GDP and real growth (D31)",
                 pop="NSO 2024 Census final figures"),
    )

# ---------------------------------------------------------------------------- omni-search index
#
# site/search-index.json (and search-index.js = window.SEARCH). One object:
#   schema    1
#   counts    rows per type (check.py compares them with the source tables)
#   src       provenance per type: file (data/source/...), doc, table, page (None when the source
#             table records no page), note
#   totals    budget totals the drawer quotes shares of (all from the source tables)
#   prov_avg  per-person averages for the provinces (derived; register D30)
#   project_types, placements   lookup lists for the project rows' "type" and "placement" indexes
#   <type>    {"f": [field names], "r": [[row], ...]} for agency, project, province, taxbreak, plan,
#             figure, glossary. Every row starts with "id"; "x" is the row's index in the matching
#             EXPLORE array (site/explore-data.js) and "ln" its line number in the source CSV
#             (header = line 1), so the drawer can quote and copy the exact source row.
# Ids: agency = vote ("245"); project = "<vote>-<pip>" or "<vote>-<slug of name>" when no PIP number
# is printed; province = slug ("east-sepik", "ncd"); taxbreak = slug of tax and item; plan = slug of
# the Table 1 line; figure = element id ("fig-4"); glossary = element id ("g-vote").

YEARS_AG = [2025, 2026, 2027, 2028, 2029, 2030]


def slug(t):
    t = str(t).lower().replace("&", " and ").replace("'", "").replace("’", "")
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def csv_lines(name, key):
    """Line number (header = 1) of each data row in a source CSV, keyed by key(row)."""
    out = {}
    with open(SOURCE / name, newline="", encoding="utf-8") as fh:
        rd = csv.DictReader(fh)
        for row in rd:
            out.setdefault(key(row), rd.line_num)
    return out


def table(fields, rows):
    return dict(f=fields, r=rows)


def pct(a, b):
    return None if not b else round(100 * a / b, 1)


def search_index(data):
    agr = pd.read_csv(SOURCE / "agency_2025_2030.csv", dtype={"vote": str})
    sec_tot = {r.sector: r for r in agr[agr["agency"] == "SECTOR TOTAL"].itertuples()}
    tot26 = round(sum(r.y2026_appropriation for r in sec_tot.values()), 1)
    tot27 = round(sum(r.y2027_budget for r in sec_tot.values()), 1)

    # ---- agencies (Vol 2A Table 1)
    ln_ag = csv_lines("agency_2025_2030.csv", lambda r: (r["sector"], r["vote"], r["agency"]))
    pip = data["pip"]
    pip_by_vote = {}
    for i, p in enumerate(pip):
        pip_by_vote.setdefault(p["vote"], []).append(i)
    sector_raw = {SECTOR_NAMES.get(k, k): k for k in sec_tot}
    agencies = []
    for i, a in enumerate(data["agencies"]):
        st = sec_tot[sector_raw[a["sector"]]]
        v = a["v"]
        p27 = round(sum(pip[j]["v"][0] or 0 for j in pip_by_vote.get(a["vote"], [])), 1)
        agencies.append([a["vote"], a["agency"], NAME_FIXES.get(a["agency"], ""), a["sector"], v, int(a["placed"]),
                         None if v[1] is None or v[2] is None else round(v[2] - v[1], 1),
                         None if not v[1] or v[2] is None else round(100 * (v[2] - v[1]) / v[1], 1),
                         pct(v[2] or 0, st.y2027_budget), pct(v[2] or 0, tot27),
                         len(pip_by_vote.get(a["vote"], [])), p27, i,
                         ln_ag[(sector_raw[a["sector"]], a["vote"], a["agency"])]])
    # aka: the display spelling the spending explorer uses (build_detail.NAME_FIXES), "" if the same
    ag_fields = ["id", "name", "aka", "sector", "v", "placed", "chg", "chg_pct", "share_sector", "share_total",
                 "n_projects", "pip2027", "x", "ln"]

    # ---- projects (Vol 3A/3B agency project schedules)
    pr = pd.read_csv(SOURCE / "pip_projects_2027_2031.csv", dtype={"vote": str, "pip": str}).fillna("")
    agency_pip27 = {v: sum(pip[j]["v"][0] or 0 for j in js) for v, js in pip_by_vote.items()}
    placements = list(dict.fromkeys(pr["placement"]))  # rows store an index into this list
    types = ["", "Capital investment", "Capacity building"]
    used, projects = set(), []
    for i, (p, raw) in enumerate(zip(pip, pr.itertuples())):
        pid = f'{p["vote"]}-{p["pip"]}' if p["pip"] else f'{p["vote"]}-{slug(p["project"])[:48]}'
        assert pid not in used, pid
        used.add(pid)
        projects.append([pid, p["project"], p["vote"], p["pip"], types.index(p["type"]), p["location"],
                         p["funding"], p["v"], p["total"], placements.index(raw.placement),
                         pct(p["v"][0] or 0, agency_pip27.get(p["vote"])), i, i + 2])
    # agency name and sector come from the agency row with the same vote; type and placement are indexes
    pr_fields = ["id", "name", "vote", "pip", "type", "location", "funding", "v", "total",
                 "placement", "share_agency_pip", "x", "ln"]

    # ---- provinces (Vol 1 Appendix 1; Vol 2A Table 1; census)
    ln_pg = csv_lines("provincial_grants_2027.csv", lambda r: r["province"])
    ln_pop = csv_lines("population_provinces.csv", lambda r: r["province"])
    ag_by_vote = {a["vote"]: a for a in data["agencies"]}
    comp = [  # same groups as the Provinces explorer (site/explore.js)
        ("Teacher salaries", ["teacher_salaries", "teacher_leave_fares"], "personnel"),
        ("Public servant salaries and allowances", ["ps_salaries", "ps_leave_fares", "village_court_allowances",
                                                    "land_mediation_allowances"], "personnel"),
        ("Health function grant", ["health_function_grant"], "goods"),
        ("Education function grant", ["education_function_grant"], "goods"),
        ("Transport maintenance grant", ["transport_maintenance_grant"], "goods"),
        ("Other function and administration grants", ["primary_production_grant", "village_courts_grant",
                                                      "land_mediation_grant", "other_service_delivery_grant",
                                                      "administration_grant"], "goods"),
        ("Grants to local-level governments", ["total_llg_grants"], "goods"),
        ("GST passed on", ["gst_transfer"], "own"),
        ("Mining and petroleum royalties and dividends", ["mining_petroleum_royalties_dividends"], "own"),
        ("Bookmakers' tax and own-source revenue", ["bookmakers_tax", "own_source_revenue"], "own"),
    ]
    P = pd.DataFrame(data["provinces"])
    P["own_revenue"] = P[["gst_transfer", "bookmakers_tax", "mining_petroleum_royalties_dividends",
                          "own_source_revenue"]].sum(axis=1)
    P["service_pp"] = P["subtotal_goods_services"] * 1e6 / P["population_2024"]
    P["vote_pp"] = P["y2027_budget"] * 1e6 / P["population_2024"]
    P["resources_pp"] = P["total_resources"] * 1e6 / P["population_2024"]
    P["comparable"] = ~P["province"].isin(["NCD", "Bougainville"])
    Q = P[P["comparable"]]
    rank_s = Q["service_pp"].rank(ascending=False, method="min")
    rank_v = Q["vote_pp"].rank(ascending=False, method="min")
    pop_all, pop_q = P["population_2024"].sum(), Q["population_2024"].sum()
    prov_avg = dict(  # register D30 (build_paper_data.py)
        service_pp_all=round(P["subtotal_goods_services"].sum() * 1e6 / pop_all, 1),
        service_pp_20=round(Q["subtotal_goods_services"].sum() * 1e6 / pop_q, 1),
        vote_pp_all=round(P["y2027_budget"].sum() * 1e6 / pop_all, 1),
        vote_pp_20=round(Q["y2027_budget"].sum() * 1e6 / pop_q, 1),
        resources_pp_all=round(P["total_resources"].sum() * 1e6 / pop_all, 1),
        service_pp_20_median=round(Q["service_pp"].round(0).median(), 1),
        vote_pp_20_median=round(Q["vote_pp"].round(0).median(), 1),
    )
    flags = {  # the gaps check.py records as "noted" in Treasury's own Appendix 1 tables
        "NCD": ["Appendix 1 omission: Table 1.A prints NCD's K3.849m town services grant under personnel as well, "
                "and Table 1.B's printed total leaves it out although its note 2 puts it in the urban local-level "
                "government column. It is counted once here, as a goods and services grant.",
                "NCD is outside the function grant system, so it is not ranked against the 20 provinces."],
        "Bougainville": ["Appendix 1 omission: Table 1.B's printed total recurrent grants leave out Bougainville's "
                         "K156.0m personnel grants, which Table 1.A includes. They are counted here.",
                         "Bougainville's goods and services grants are paid as one block through its own vote, so "
                         "it is not ranked against the 20 provinces."],
    }
    provinces = []
    for i, r in P.iterrows():
        a = ag_by_vote[r["vote"]]
        parts = [[lab, round(sum(float(r[c]) for c in cols), 4), grp] for lab, cols, grp in comp]
        v = a["v"]
        provinces.append([slug(r["province"]), r["province"], r["vote"], a["agency"], v,
                          None if not v[1] else round(v[2] - v[1], 1),
                          None if not v[1] else round(100 * (v[2] - v[1]) / v[1], 1),
                          int(r["population_2024"]), parts,
                          round(float(r["subtotal_personnel"]), 4), round(float(r["subtotal_goods_services"]), 4),
                          round(float(r["total_recurrent_grants"]), 4), round(float(r["own_revenue"]), 4),
                          round(float(r["total_resources"]), 4),
                          round(float(r["service_pp"]), 1), round(float(r["vote_pp"]), 1),
                          round(float(r["resources_pp"]), 1),
                          int(rank_s[i]) if r["comparable"] else None, int(rank_v[i]) if r["comparable"] else None,
                          int(len(Q)), bool(r["comparable"]), flags.get(r["province"], []),
                          i, ln_pg[r["province"]], ln_pop[r["province"]],
                          next(j for j, x in enumerate(data["agencies"]) if x["vote"] == r["vote"])])
    pv_fields = ["id", "name", "vote", "agency", "v", "chg", "chg_pct", "pop", "parts", "personnel", "goods",
                 "recurrent", "own_revenue", "total_resources", "service_pp", "vote_pp", "resources_pp",
                 "rank_service", "rank_vote", "n_ranked", "comparable", "flags", "x", "ln", "ln_pop", "ag_x"]

    # ---- tax expenditure items (Vol 1 Table 29)
    te = pd.read_csv(SOURCE / "tax_expenditures.csv")
    head_tot = {r.category.lower(): r.y2025 for r in te[te["breakdown"] == "Tax head"].itertuples()}
    all_tot = head_tot["total revenue forgone"]
    taxes = []
    for i, t in enumerate(data["tax_expenditure_items"]):
        ht = head_tot.get(t["tax"].lower()) or head_tot.get("goods and services tax" if t["tax"] == "GST" else "")
        taxes.append([slug(t["tax"] + " " + t["item"]), t["item"], t["tax"], [t["y2023"], t["y2024"], t["y2025"]],
                      None if not t["y2024"] else round(100 * (t["y2025"] - t["y2024"]) / t["y2024"], 1),
                      round(t["y2025"] - t["y2024"], 1), pct(t["y2025"], ht), ht, pct(t["y2025"], all_tot),
                      t["doc"] if "doc" in t else "2027 Vol 1", t["table"], t["page"], i, i + 2])
    tx_fields = ["id", "name", "tax", "v", "chg_pct", "chg", "share_head", "head_total", "share_total", "doc",
                 "table", "page", "x", "ln"]

    # ---- 13-year plan lines (Vol 1 Table 1)
    plan_rows = []
    for l in data["plan"]["lines"]:
        d = l["data"]
        plan_rows.append([slug(l["name"]), l["name"], l["unit"], (d.get("2027") or {}).get("2027"),
                          (d.get("2026") or {}).get("2027"), sorted(d)])
    pl_fields = ["id", "name", "unit", "y2027_in_2027", "y2027_in_2026", "budgets"]

    # ---- figures and glossary terms (from the paper itself)
    page = (common.ROOT / "index.html").read_text(encoding="utf-8")
    clean = lambda t: re.sub(r"\s+", " ", htmllib.unescape(re.sub(r"<[^>]+>", "", t))).strip()
    figs = [[fid, int(no), clean(title)] for fid, no, title in
            re.findall(r'<div class="fig" id="(fig-\d+)"[^>]*>\s*<p class="fig-title"><span class="fig-no">Figure (\d+)\.</span>(.*?)</p>',
                       page, flags=re.S)]
    gloss = [[gid, clean(term), clean(dd)] for gid, term, dd in
             re.findall(r'<dt id="(g-[^"]+)">(.*?)</dt><dd>(.*?)</dd>', page, flags=re.S)]

    src = dict(
        agency=dict(file="data/source/agency_2025_2030.csv", doc="2027 Vol 2A", page=None,
                    table="Table 1, Sectoral Classification of Expenditure by Agency",
                    note="2025 actual, 2026 appropriation, 2027 Budget, 2028-2030 projections; kina millions."),
        project=dict(file="data/source/pip_projects_2027_2031.csv", doc="2027 Vol 3A and 3B", page=None,
                     table="Agency project schedules (by vote) and PIP project profiles",
                     note="Rows marked 'agency total from Table 3' come from Vol 3A Table 3 (Summary by Sector by Agency)."),
        province=dict(file="data/source/provincial_grants_2027.csv", doc="2027 Vol 1", page=None,
                      table="Appendix 1 Tables 1.A, 1.B and 2",
                      note="Provincial vote (2025-2030) from 2027 Vol 2A Table 1; population from the NSO 2024 census "
                           "Final Figures, Table 1, page 5 (data/source/population_provinces.csv)."),
        taxbreak=dict(file="data/source/tax_expenditure_items.csv", doc="2027 Vol 1", table="Table 29", page=81,
                      note="Revenue forgone, kina millions; head totals from Table 26 (page 80)."),
        plan=dict(file="data/source/fiscal_plan_full.csv", doc="2026 and 2027 Vol 1", table="Table 1", page=3, note=""),
    )
    counts = dict(agency=len(agencies), project=len(projects), province=len(provinces), taxbreak=len(taxes),
                  plan=len(plan_rows), figure=len(figs), glossary=len(gloss))
    sectors = {SECTOR_NAMES.get(k, k): [r.y2026_appropriation, r.y2027_budget] for k, r in sec_tot.items()}
    return dict(schema=1, counts=counts, src=src,
                totals=dict(budget_2026=tot26, budget_2027=tot27, sectors=sectors, tax_2025=all_tot,
                            pip_2027=round(sum(p["v"][0] or 0 for p in pip), 1)),
                prov_avg=prov_avg,
                agency=table(ag_fields, agencies), project=table(pr_fields, projects),
                province=table(pv_fields, provinces), taxbreak=table(tx_fields, taxes),
                plan=table(pl_fields, plan_rows), project_types=types, placements=placements, figure=table(["id", "no", "name"], figs),
                glossary=table(["id", "name", "def"], gloss))


if __name__ == "__main__":
    main()
