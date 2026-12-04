"""Build the data for the explorer chapters of the website.

Reads the source tables in data/source/ and writes site/explore.json, plus
site/explore-data.js (the same data as `window.EXPLORE`, so the page also works when
opened straight from disk).

Run:  python scripts/build_site_data.py   (after extract_tables.py)
"""

import json

import pandas as pd

import common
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
    )
    text = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    (SITE / "explore.json").write_text(text, encoding="utf-8")
    (SITE / "explore-data.js").write_text("window.EXPLORE=" + text + ";\n", encoding="utf-8")
    print(f"site/explore.json written ({len(text) // 1024} KB)")


if __name__ == "__main__":
    main()
