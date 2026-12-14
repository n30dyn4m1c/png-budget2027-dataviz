"""Write datapackage.json: a Frictionless Data (Tabular Data Package) descriptor for every CSV
in data/source/ and data/figures/.

For each file it records the path, a name, the row count, the columns with an inferred type,
the licence and the sources (the Budget documents named in the file's own doc/table columns,
or the documents it is built from). The output is deterministic: no timestamps, so a rebuild
with unchanged data changes nothing.

After writing, the script reads the descriptor back and checks it: valid JSON, unique
resource names that match the Frictionless name pattern, every CSV listed once, field names
equal to the CSV header and row counts equal to the file. It exits non-zero on any mismatch.
check.py checks the file list and the headers again (row counts are checked here only, so that
adding rows to a source file does not fail check.py before this script has been re-run).

Run:  python scripts/build_datapackage.py   (after build_paper_data.py; then check.py)
"""

import csv
import hashlib
import json
import re
import sys

from common import FIGDATA, ROOT, SOURCE

OUT = ROOT / "datapackage.json"
VERSION = "2027.3"
HOMEPAGE = "https://n30dyn4m1c.github.io/png-budget2027-dataviz/"
REPO = "https://github.com/n30dyn4m1c/png-budget2027-dataviz"
LICENSE = {"name": "CC-BY-4.0", "title": "Creative Commons Attribution 4.0", "path": "https://creativecommons.org/licenses/by/4.0/"}
NAME_RE = re.compile(r"^[a-z0-9._/-]+$")

INT_RE = re.compile(r"^-?\d+$")
NUM_RE = re.compile(r"^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
BOOL = {"true", "false"}

TREASURY = {"title": "PNG Department of Treasury, 2026 and 2027 National Budget documents", "path": "https://www.treasury.gov.pg/"}
CENSUS = {"title": "PNG National Statistical Office, 2024 National Population and Housing Census (final figures)"}

# What builds each data/figures file (the script is its provenance; its inputs are in data/source/).
BUILT_BY = [
    (r"^fig\d_", "scripts/build_data.py"),
    (r"^detail_", "scripts/build_detail.py"),
    (r"^paper_|^unit_denominators", "scripts/build_paper_data.py and scripts/common.py"),
]
DESCRIBE = {
    "data/source": "Values typed or extracted from PNG Treasury Budget documents (2026 and 2027 National Budgets) or the 2024 Census, "
                   "with the document, table and page they come from. Kina millions unless a unit column says otherwise.",
    "data/figures": "Exactly what a figure or tool on the site draws, built by the scripts from data/source/. Kina millions unless stated.",
}


def infer(values):
    vals = [v.strip() for v in values if v is not None and v.strip() != ""]
    if not vals:
        return "any"
    if all(INT_RE.match(v) for v in vals):
        return "integer"
    if all(NUM_RE.match(v) for v in vals):
        return "number"
    if all(v.lower() in BOOL for v in vals):
        return "boolean"
    if all(DATE_RE.match(v) for v in vals):
        return "date"
    return "string"


def read(path):
    with open(path, newline="", encoding="utf-8") as fh:
        rows = list(csv.reader(fh))
    return rows[0], rows[1:]


def sources_of(rel, header, rows):
    """Documents named in the file itself (doc / table columns), else the package-level sources."""
    out = []
    idx = {c: i for i, c in enumerate(header)}
    docs = set()
    for col in ("table", "doc", "document", "source", "doc_budget"):
        if col in idx:
            for r in rows:
                if idx[col] < len(r) and r[idx[col]].strip():
                    v = r[idx[col]].strip()
                    if col == "table" and "doc" in idx and idx["doc"] < len(r):
                        v = (r[idx["doc"]].strip() + ", " + v).strip(", ")
                    docs.add(v)
            if docs:
                break
    for d in sorted(docs)[:40]:
        src = {"title": d}
        if "census" in d.lower() or "nso" in d.lower():
            pass
        elif re.match(r"^20\d\d (Vol|National)", d):
            src = {"title": "PNG Treasury, " + d, "path": TREASURY["path"]}
        elif "Treasury" in d or "Vol " in d:
            src["path"] = TREASURY["path"]
        out.append(src)
    if len(docs) > 40:
        out.append({"title": f"... and {len(docs) - 40} more; see the file's own columns"})
    if not out:
        out = [TREASURY]
        if "pop" in rel or "census" in rel or "per_person" in rel or "provinc" in rel:
            out.append(CENSUS)
    return out


def resource(path):
    rel = path.relative_to(ROOT).as_posix()
    header, rows = read(path)
    cols = list(zip(*rows)) if rows else [[] for _ in header]
    fields = [{"name": h, "type": infer(cols[i] if i < len(cols) else [])} for i, h in enumerate(header)]
    raw = path.read_bytes()
    folder = rel.rsplit("/", 1)[0]
    stem = path.stem.lower()
    desc = DESCRIBE[folder]
    for pat, script in BUILT_BY:
        if folder == "data/figures" and re.search(pat, path.name):
            desc += f" Built by {script}."
    if path.name == "external_context.csv":
        desc = ("The only home for figures that are not in the Budget tables used elsewhere (GDP copied from Table 1, census counts, the US$ rate, "
                "tax schedules and illustrative presets). Each row has a verification_status: verified_in_repo, needs_author_verification or verified_by_author.")
    if path.name == "actuals_history.csv":
        desc = "Drop-in template for MYEFO and Final Budget Outcome figures (README: Budget vs reality). Header only until rows are entered."
    return {
        "name": ("source-" if folder == "data/source" else "figures-") + re.sub(r"[^a-z0-9._-]+", "-", stem),
        "path": rel,
        "title": path.name,
        "description": desc,
        "profile": "tabular-data-resource",
        "format": "csv",
        "mediatype": "text/csv",
        "encoding": "utf-8",
        "bytes": len(raw),
        "hash": "sha256:" + hashlib.sha256(raw).hexdigest(),
        "stats": {"rows": len(rows), "fields": len(header)},
        "licenses": [LICENSE],
        "sources": sources_of(rel, header, rows),
        "schema": {"fields": fields, "missingValues": [""]},
    }


def csvs():
    return sorted(SOURCE.glob("*.csv")) + sorted(FIGDATA.glob("*.csv"))


def build():
    docs = []
    with open(ROOT / "data" / "sources.csv", newline="", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            docs.append({"title": f"PNG Treasury, {r['document']}", "path": r["url"] or TREASURY["path"]})
    docs.append(CENSUS)
    return {
        "profile": "tabular-data-package",
        "name": "png-budget-2027",
        "id": REPO,
        "title": "PNG National Budget 2027: an open, checked dataset (with the 2026 Budget as baseline)",
        "description": ("Every number is typed or extracted from PNG Treasury's published Budget documents with its document, table and page, "
                        "and reconciled against Treasury's printed totals by scripts/check.py (results in data/checks.csv). "
                        "Derived figures are listed with formula and inputs in data/derived_figures.csv. AI helped extract the tables; "
                        "every figure is checked against Treasury's tables. Rows in data/source/external_context.csv marked "
                        "needs_author_verification are not from the Budget documents and await the author's check."),
        "version": VERSION,
        "homepage": HOMEPAGE,
        "keywords": ["Papua New Guinea", "PNG", "national budget", "public finance", "fiscal policy", "open data", "budget transparency", "Pacific"],
        "licenses": [LICENSE],
        "contributors": [{"title": "n30dyn4m1c", "path": "https://github.com/n30dyn4m1c", "role": "author"}],
        "sources": docs,
        "resources": [resource(p) for p in csvs()],
    }


def validate(pkg_path):
    errors = []
    pkg = json.loads(pkg_path.read_text(encoding="utf-8"))
    names = [r["name"] for r in pkg["resources"]]
    if len(names) != len(set(names)):
        errors.append("resource names are not unique")
    for n in names + [pkg["name"]]:
        if not NAME_RE.match(n):
            errors.append(f"name {n!r} does not match the Frictionless name pattern")
    listed = sorted(r["path"] for r in pkg["resources"])
    actual = sorted(p.relative_to(ROOT).as_posix() for p in csvs())
    if listed != actual:
        errors.append(f"resources {set(listed) ^ set(actual)} differ from the CSVs on disk")
    for r in pkg["resources"]:
        header, rows = read(ROOT / r["path"])
        if [f["name"] for f in r["schema"]["fields"]] != header:
            errors.append(f"{r['path']}: fields differ from the header")
        if r["stats"]["rows"] != len(rows):
            errors.append(f"{r['path']}: {r['stats']['rows']} rows recorded, {len(rows)} in the file")
        if not r.get("licenses") or not r.get("sources"):
            errors.append(f"{r['path']}: licence or sources missing")
    return pkg, errors


def main():
    pkg = build()
    OUT.write_text(json.dumps(pkg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    pkg, errors = validate(OUT)
    rows = sum(r["stats"]["rows"] for r in pkg["resources"])
    print(f"datapackage.json: {len(pkg['resources'])} resources, {rows:,} rows")
    for e in errors:
        print("ERROR:", e)
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
