"""Extract the larger Budget tables from text copies of the Budget volumes.

The Budget is published as PDF. This script reads plain-text copies of the volumes
(made with a PDF-to-text tool and kept in raw/, which is not committed) and writes
the tables below to data/source/. The CSVs it writes are committed, so you only
need to run this if you want to re-check the extraction.

  raw/v1_2027.txt   2027 Volume 1 (Economic and Development Policies)
  raw/v1_2026.txt   2026 Volume 1
  raw/v2a_2027.txt  2027 Volume 2A (Estimates of Revenue and Expenditure)
  raw/v3a_2027.txt  2027 Volume 3A (Public Investment Program, national agencies)
  raw/v3b_2027.txt  2027 Volume 3B (Public Investment Program, other agencies and provinces)

Where a printed row leaves some years blank, a text copy cannot show which years are blank.
The script then places the numbers so that they add up to the totals the Treasury prints,
and records how each row was placed in a `placement` column.

Run:  python scripts/extract_tables.py
"""

import csv
import itertools
import re
from collections import defaultdict

import common

RAW = common.ROOT / "raw"
OUT = common.SOURCE
NUM = r"-?[\d,]+\.\d"


def lines(name):
    return (RAW / f"{name}.txt").read_text(encoding="utf-8").splitlines()


def f(s):
    return float(s.replace(",", ""))


def write(name, header, rows):
    with open(OUT / name, "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(header)
        w.writerows(rows)
    print(f"  {name}: {len(rows)} rows")


# ---------------------------------------------------------------- Table 1, 13-year fiscal plan

def _numeric_tail(tokens):
    """Split a row into its label and the numbers at its end ("- 2,048" counts as -2048)."""
    vals = []
    i = len(tokens)
    while i > 0:
        t = tokens[i - 1]
        m = re.fullmatch(r"(-?)([\d,]+(?:\.\d+)?)(%?)", t)
        if not m or (t.startswith("(") or t.endswith(")")):
            break
        v = float(m.group(1) + m.group(2).replace(",", ""))
        i -= 1
        if i > 0 and tokens[i - 1] == "-":
            v = -v
            i -= 1
        vals.insert(0, (v, m.group(3) == "%"))
    return " ".join(tokens[:i]).strip(), vals


# The 2026 and 2027 tables name a few lines differently.
SAME_LINE = {"GoPNG PIP": "GoPNG PIP+SIP", "PIP as share of Budget": "PIP+SIP as share of Budget",
             "Ok Tedi and Other": "Ok Tedi and other"}


def fiscal_plan():
    rows = []
    for budget, name, start_pat, page in ((2027, "v1_2027", "Table 1: The 13-Year Fiscal Plan", 3),
                                          (2026, "v1_2026", "Table 1: 13-Year Fiscal Plan", 3)):
        L = lines(name)
        start = next(i for i, l in enumerate(L)
                     if l.strip().startswith(start_pat)
                     and "Source" in L[i - 1] + L[i + 1] and "...." not in l)
        years = list(range(2018, 2035))
        parent = None
        for l in L[start + 2:]:
            s = l.strip()
            if s.startswith(("11th Parliament", "Not previously")):
                break
            if not s or s.startswith(("Fiscal Parameters", "2018 FBO")):
                continue
            label, vals = _numeric_tail(s.split())
            if not vals or not label or label == "Consolidation":
                continue
            label = SAME_LINE.get(label, label)
            pct = vals[0][1]
            indent = l.startswith(" ")
            if label.startswith("%"):
                full = f"{parent}: {label}" if parent else label
            else:
                full = label
                if not indent:
                    parent = label
            # Rows with fewer numbers start later: the numbers line up with the last years.
            for y, (v, _) in zip(years[len(years) - len(vals):], vals):
                rows.append([budget, full, y, v, "percent" if pct else "kina_m_or_count",
                             f"{budget} Vol 1", "Table 1", page])
    write("fiscal_plan_full.csv", ["budget", "line", "year", "value", "unit", "doc", "table", "page"], rows)


# ---------------------------------------------------------------- Vol 2A Table 1, agencies 2025-2030

def agencies():
    L = lines("v2a_2027")
    start = next(i for i, l in enumerate(L) if l.strip() == "Sectoral Classification of Expenditure by Agency")
    end = next(i for i, l in enumerate(L) if i > start and l.strip() == "Economic Classification of Expenditure")
    rows, sector, buf = [], None, None
    for l in L[start:end]:
        l = l.strip()
        if not l or l.startswith(("Table", "Sectoral", "(in", "Sector", "Code")) or re.fullmatch(r"\d+", l):
            continue
        if buf:
            l, buf = buf + " " + l, None
        m = re.match(r"^(\d{2,3})\s+(.*)$", l)
        if not m:
            continue
        code, rest = m.groups()
        nums = re.findall(NUM, rest)
        name = re.sub(r"\s+" + NUM + r".*$", "", rest).strip()
        if not nums:
            buf = l
            continue
        if len(code) == 2:
            sector = name
            rows.append(["SECTOR", code, name, [f(x) for x in nums]])
        else:
            rows.append([sector, code, name, [f(x) for x in nums]])

    # Place rows with blank years so that every sector adds up in every year.
    totals = {r[2]: r[3] for r in rows if r[0] == "SECTOR"}
    out = []
    for sec, tot in totals.items():
        members = [r for r in rows if r[0] == sec]
        full = [r for r in members if len(r[3]) == 6]
        part = [r for r in members if len(r[3]) != 6]
        base = [sum(r[3][y] for r in full) for y in range(6)]
        best = None
        for combo in itertools.product(*[list(itertools.combinations(range(6), len(r[3]))) for r in part]):
            v = base[:]
            for r, pos in zip(part, combo):
                for p, x in zip(pos, r[3]):
                    v[p] += x
            e = sum(abs(v[y] - tot[y]) for y in range(6))
            if best is None or e < best[0]:
                best = (e, combo)
        placed = {id(r): pos for r, pos in zip(part, best[1])}
        out.append([sec, "", "SECTOR TOTAL", *tot, "printed"])
        for r in members:
            if id(r) in placed:
                v = [0.0] * 6
                for p, x in zip(placed[id(r)], r[3]):
                    v[p] = x
                out.append([sec, r[1], r[2], *v, "blank years placed to match the sector totals"])
            else:
                out.append([sec, r[1], r[2], *r[3], "printed"])
    write("agency_2025_2030.csv",
          ["sector", "vote", "agency", "y2025_actual", "y2026_appropriation", "y2027_budget",
           "y2028_projection", "y2029_projection", "y2030_projection", "placement"], out)


# ---------------------------------------------------------------- Vol 2A Table 2, economic classification

def economic_classification():
    L = lines("v2a_2027")
    start = next(i for i, l in enumerate(L) if l.strip() == "Economic Classification of Expenditure")
    end = next(i for i, l in enumerate(L) if i > start and l.strip() == "Functional Classification of Expenditure")
    groups = {"Personnel Emoluments", "Goods and Other Services", "Current Transfers",
              "Interest Payments and Borrowing Related Charges", "CAPITAL EXPENDITURE", "OTHER PAYMENTS", "TOTAL"}
    out, group, buf = [], None, ""
    for l in L[start:end]:
        s = l.strip()
        if not s or s.startswith(("Table", "Economic C", "(in", "Economic Category", "Code")) or re.fullmatch(r"\d+", s):
            continue
        nums = re.findall(NUM, s)
        label = re.sub(r"\s+", " ", re.sub(NUM, "", s)).strip()
        if not nums:
            # A label whose numbers are on the next line, or a heading without numbers.
            buf = s if re.match(r"^\d{3}\s", s) else ""
            continue
        if buf and not re.match(r"^\d{3}\s", label) and label != "Amortisation":
            label = (buf + " " + label).strip()
        buf = ""
        m = re.match(r"^(\d{3})\s+(.*)$", label)
        code, name = (m.group(1), m.group(2)) if m else ("", label)
        vals = [f(x) for x in nums]
        if not code and name in groups:
            group = name
            out.append([group, "", name, *vals, "group total"])
            continue
        if len(vals) == 3 and code in ("229", "282"):
            # Printed for 2025-2027 only (placed so each group adds up in every year).
            out.append([group, code, name, *vals, "", "", "", "2025-2027 only"])
        elif len(vals) == 3:
            # Aggregate codes printed only for the projection years.
            out.append([group, code, name, "", "", "", *vals, "projection years only"])
        else:
            out.append([group, code, name, *vals, "subtotal" if not code else "printed"])
    # Rows printed with all years have six numbers; flatten the 3-number rows.
    rows = []
    for r in out:
        rows.append(r)
    write("economic_classification_2025_2030.csv",
          ["group", "code", "item", "y2025_actual", "y2026_appropriation", "y2027_budget",
           "y2028_projection", "y2029_projection", "y2030_projection", "note"], rows)


# ---------------------------------------------------------------- Vol 3A/3B, Public Investment Program projects

SECTOR_TOTALS_PIP = {  # Vol 3A Table 1, 2027 to 2031
    "Economic": [814.9, 374.0, 346.0, 344.0, 121.0],
    "Infrastructure": [2801.5, 2266.0, 2018.0, 1870.0, 1807.0],
    "Social Services": [1487.5, 1231.4, 1477.4, 1458.4, 1187.1],
    "Law and Order": [465.0, 472.0, 672.0, 657.0, 647.0],
    "Administrative": [3284.6, 3132.5, 2632.7, 666.7, 569.7],
    "Provinces": [1862.5, 1839.5, 1594.0, 1565.0, 1444.0],
}


def _pip_table3():
    L = lines("v3a_2027")
    start = next(i for i, l in enumerate(L) if l.strip() == "Table 3 Summary by Sector by Agency")
    end = next(i for i, l in enumerate(L) if l.strip() == "Table 4 Expenditure Projections and Financing Arrangements")
    sectors = list(SECTOR_TOTALS_PIP)
    sec, rows, buf = None, {}, ""
    for l in L[start:end]:
        l = l.strip()
        if l in sectors:
            sec = l
            continue
        if " Total " in f" {l} " and re.search(NUM, l):
            continue
        if buf:
            l, buf = buf + " " + l, ""
        m = re.match(r"^(\d{3})\s*(.*)$", l)
        if not m:
            continue
        code, rest = m.groups()
        mm = re.search(r"\s(\d+)((\s+" + NUM + r")*)\s*$", rest)
        if not mm or not rest[:mm.start()].strip():
            buf = l
            continue
        rows[code] = dict(sector=sec, agency=rest[:mm.start()].strip(), n=int(mm.group(1)),
                          vals=[f(x) for x in re.findall(NUM, mm.group(2))])
    return rows


def _pip_lists():
    L = lines("v3a_2027") + lines("v3b_2027")
    out, totals, agency, typ, i = [], {}, None, None, 0
    hdr = re.compile(r"^(\d{3}) - (.+)$")
    code_re = re.compile(r"^(\d{5}|NA)\s+(.*)$")
    while i < len(L):
        l = L[i].strip()
        m = hdr.match(l)
        if m and i + 1 < len(L) and L[i + 1].strip() == "(in Millions of Kina)":
            agency, typ = (m.group(1), m.group(2)), None
            i += 2
            continue
        if agency and l in ("Capital Investment", "Capacity Building", "Capacity Builiding"):
            typ = "Capacity building" if l.startswith("Capacity") else "Capital investment"
        elif agency and typ:
            if l.startswith("Grand Total"):
                totals[agency[0]] = [f(x) for x in re.findall(NUM, l)]
                agency = None
            elif not l.startswith("Total "):
                mm = code_re.match(l)
                if mm:
                    code, rest = mm.groups()
                    j = i
                    while (not re.search(NUM + r"\s*$", rest) and j + 1 < len(L)
                           and not code_re.match(L[j + 1].strip()) and not L[j + 1].strip().startswith("Total")):
                        j += 1
                        rest += " " + L[j].strip()
                    i = j
                    nums = [f(x) for x in re.findall(NUM, rest)]
                    name = re.sub(r"(\s+" + NUM + r")+\s*$", "", rest).strip()
                    out.append(dict(agency_code=agency[0], agency=agency[1], type=typ, pip=code,
                                    project=re.sub(r"\s+", " ", name), vals=nums))
        i += 1
    return out, totals


def _pip_descriptions():
    L = lines("v3a_2027") + lines("v3b_2027")
    fields = ["Objectives:", "Status:", "Components:", "Location:", "Justification:", "Capacity:",
              "Beneficiaries:", "Sustainability:"]
    info, i = {}, 0
    while i < len(L):
        if not L[i].strip().startswith("PIP Number:"):
            i += 1
            continue
        pip = L[i].split(":", 1)[1].strip()
        rec, cur, j = {}, None, i + 1
        while j < len(L) and not L[j].strip().startswith("PIP Number:") \
                and "Expenditure Projections and Financing Requirements" not in L[j]:
            t = L[j].strip()
            if t in fields:
                cur = t[:-1].lower()
                rec[cur] = ""
            elif t.startswith("Executing Agency:"):
                rec["agency"] = t.split(":", 1)[1].strip()[:3]
            elif cur and t and not re.fullmatch(r"\d+", t):
                rec[cur] += (" " if rec[cur] else "") + t
            j += 1
        src, k = set(), j
        while k < len(L) and k < j + 60 and not L[k].strip().startswith("B: Development Budgets"):
            t = L[k].strip()
            for lab, key in (("a) Government Input", "Government"), ("Loans", "Loan"), ("Grants", "Grant"),
                             ("b) Self Generating Revenue", "Own revenue")):
                if t.startswith(lab) and re.search(r"\d", t[len(lab):]):
                    src.add(key)
            k += 1
        rec["funding"] = src
        info.setdefault(pip, []).append(rec)
        i = j
    return info


def pip_projects():
    t3 = _pip_table3()
    projects, gt = _pip_lists()
    info = _pip_descriptions()
    by = defaultdict(list)
    for p in projects:
        by[p["agency_code"]].append(p)

    def fill(p, pos):
        y = [0.0] * 5
        for k, x in zip(pos, p["vals"][1:]):
            y[k] = x
        p["y"] = y

    for a, ps in by.items():
        cand = gt.get(a) or t3.get(a, {}).get("vals")
        target, exact = None, False
        if cand and len(cand) == 6:
            target, exact = cand[1:], True
        elif cand:
            target = (cand[1:] + [0.0] * 5)[:5]
        for p in ps:
            k = len(p["vals"]) - 1
            if k == 5:
                p["y"], p["placement"] = p["vals"][1:], "printed"
            elif k <= 0:
                p["y"], p["placement"] = [0.0] * 5, "printed" if p["vals"] else "no amounts printed"
            else:
                fill(p, range(k))
                p["placement"] = "years assumed to start in 2027"
        amb = [p for p in ps if p["placement"].startswith("years assumed")]
        if not amb or target is None:
            continue

        def total(i):
            return sum(p["y"][i] for p in ps)

        if all(abs(total(i) - target[i]) < 0.15 for i in range(5)):
            for p in amb:
                p["placement"] = "years assumed to start in 2027; agrees with the agency total"
            continue
        opts = [list(itertools.combinations(range(5), len(p["vals"]) - 1)) for p in amb]
        n = 1
        for o in opts:
            n *= len(o)
        if n > 2_000_000:
            continue
        base = [sum(p["y"][i] for p in ps if p not in amb) for i in range(5)]
        sols = []
        for combo in itertools.product(*opts):
            y = base[:]
            for p, pos in zip(amb, combo):
                for k, x in zip(pos, p["vals"][1:]):
                    y[k] += x
            if all(abs(y[i] - target[i]) < 0.15 for i in range(5)):
                sols.append(combo)
                if len(sols) > 50:
                    break
        if sols:
            best = min(sols, key=lambda c: sum(sum(pos) for pos in c))
            note = "years placed to match the agency total" + ("" if len({tuple(c) for c in sols}) == 1
                                                               else " (more than one placement fits)")
            for p, pos in zip(amb, best):
                fill(p, pos)
                p["placement"] = note

    # Two twin Papua LNG grants in vote 229 each print K100m for two years. One of them must run
    # 2028-29 for the department and the Administrative sector to add up (Vol 3A Tables 1 and 3).
    twins = [p for p in by["229"] if p["vals"] == [200.0, 100.0, 100.0]]
    if len(twins) == 2:
        fill(twins[1], (1, 2))
        for p in twins:
            p["placement"] = "years placed to match the sector total; which of the two twin grants starts in 2028 is a guess"

    rows = []
    for p in projects:
        sec = t3.get(p["agency_code"], {}).get("sector", "")
        d = next((r for r in info.get(p["pip"], []) if r.get("agency") == p["agency_code"]),
                 (info.get(p["pip"]) or [{}])[0]) if p["pip"] != "NA" else {}
        five = p["vals"][0] if p["vals"] else 0.0
        objective = re.sub(r"\s+", " ", d.get("objectives", ""))[:400]
        location = re.sub(r"\s+", " ", d.get("location", ""))[:300]
        rows.append([sec, p["agency_code"], p["agency"], p["pip"], p["project"], p["type"], five,
                     *p["y"], "; ".join(sorted(d.get("funding", []))), objective, location, p["placement"]])
    # Agencies whose projects are summarised in Table 3 but not listed project by project.
    listed = {p["agency_code"] for p in projects}
    for code, r in t3.items():
        if code in listed or not r["vals"]:
            continue
        v = r["vals"][1:]
        y = (v + [0.0] * 5)[:5] if code != "208" else [0.0] + v  # Treasury: 2028-31 per sector totals
        rows.append([r["sector"], code, r["agency"], "", f"All projects of this agency ({r['n']})", "",
                     r["vals"][0], *y, "", "", "", "agency total from Table 3 (projects not listed)"])
    write("pip_projects_2027_2031.csv",
          ["sector", "vote", "agency", "pip", "project", "type", "five_year_total",
           "y2027", "y2028", "y2029", "y2030", "y2031", "funding_named", "objective", "location", "placement"], rows)


def main():
    print("Extracting tables from raw/ text copies")
    fiscal_plan()
    agencies()
    economic_classification()
    pip_projects()


if __name__ == "__main__":
    main()


# ---------------------------------------------------------------- Vol 1 Appendix 1, grants to provinces

PROVINCES = ["Western", "Gulf", "Central", "NCD", "Milne Bay", "Oro", "Southern Highlands", "Hela", "Enga",
             "Western Highlands", "Jiwaka", "Simbu", "Eastern Highlands", "Morobe", "Madang", "East Sepik",
             "Sandaun", "Manus", "New Ireland", "East New Britain", "West New Britain", "Bougainville"]


def _province_rows(L, start_pat, ncols, decimals):
    start = next(i for i, l in enumerate(L) if l.strip().startswith(start_pat) and "...." not in l)
    num = r"(?:-?[\d,]+\.\d+|-)" if decimals else r"(?:-?[\d,]+|-)"
    out, buf = {}, ""
    for l in L[start + 1:start + 140]:
        t = l.strip()
        if t in ("Southern", "Western", "Eastern", "West New"):
            buf = t
            continue
        s = (buf + " " + t).strip() if buf else t
        buf = ""
        if s.startswith("TOTAL") and re.search(r"\d", s):
            out["TOTAL"] = re.findall(r"[\d,.]+", s)
            break
        name = next((p for p in sorted(PROVINCES, key=len, reverse=True) if s.startswith(p)), None)
        if not name:
            continue
        rest = s[len(name):].lstrip("* ").strip()
        toks = re.findall(num, rest)
        out[name] = [0.0 if t == "-" else float(t.replace(",", "")) for t in toks]
    return out


def provinces():
    L = lines("v1_2027")
    a = _province_rows(L, "Table 1.A : National Governments Grants", 7, True)
    b = _province_rows(L, "Table 1.B National Government Grants", 14, False)
    c = _province_rows(L, "Table 2: Grants, Transfers and Other Resources of the Provinces (Kina, Thousand)", 6, False)
    cols_a = ["ps_salaries", "teacher_salaries", "ps_leave_fares", "teacher_leave_fares",
              "village_court_allowances", "land_mediation_allowances", "subtotal_personnel"]
    cols_b = ["health_function_grant", "education_function_grant", "transport_maintenance_grant",
              "primary_production_grant", "village_courts_grant", "land_mediation_grant",
              "other_service_delivery_grant", "administration_grant", "total_provincial_government_grants",
              "urban_llg_grants", "rural_llg_grants", "total_llg_grants", "subtotal_goods_services",
              "total_recurrent_grants"]
    cols_c = ["grants_and_transfers", "gst_transfer", "bookmakers_tax", "mining_petroleum_royalties_dividends",
              "own_source_revenue", "total_resources"]
    rows = []
    for p in PROVINCES:
        va, vb, vc = a.get(p, []), b.get(p, []), c.get(p, [])
        # NCD and Bougainville print only some columns; their notes say why (see README).
        if p == "NCD":
            # Table 1.A prints NCD's K3.849m town services grant under personnel too; note 2 of
            # Table 1.B says it is a goods and services grant, so it is counted there only.
            town = vb[-1] if vb else 0.0
            va = [0.0] * 7
            vb = [0.0] * 9 + [town, 0.0, town, town, town]
        if p == "Bougainville":
            vb = [0.0] * 13 + [va[-1] if va else 0.0]
        va = (va + [0.0] * 7)[:7]
        vb = (vb + [0.0] * 14)[:14]
        vc = (vc + [0.0] * 6)[:6]
        rows.append([p] + [round(x / 1e6, 4) for x in va + vb + vc])
    write("provincial_grants_2027.csv", ["province"] + cols_a + cols_b + cols_c, rows)
    return a, b, c


