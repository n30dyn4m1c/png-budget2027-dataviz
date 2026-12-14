"""Static versions of the website's drill-down charts (also the no-JavaScript fallback).

Outputs to figures/detailed/: PNG (1,000 px and @2x) and SVG of each.

Run:  python scripts/make_detail_figures.py   (after build_detail.py)
"""

from collections import defaultdict

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.patches import Patch, Rectangle

import common
from common import FIGDATA, FIG_WIDTH_IN, PALETTE, add_footer, add_header, setup_style
from make_figures import band

C = PALETTE
OUT = common.FIGURES / "detailed"

# Colour of each top-level branch (same meanings as the post figures).
BRANCH = {
    "Taxes": C["other_tax"],
    "Other revenue": C["neutral"],
    "Grants": C["grants"],
    "Economic": C["running"],
    "Infrastructure": C["projects"],
    "Social services": C["running"],
    "Law and order": C["running"],
    "Administration": C["running"],
    "Provinces": C["provinces"],
    "Interest on debt": C["interest"],
}
SPECIAL = {"Mining and petroleum taxes": C["resource_tax"]}


def fmt(v):
    return f"K{v:,.1f}m"


def save(fig, name):
    OUT.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT / f"{name}.png", dpi=common.DPI)
    fig.savefig(OUT / f"{name}@2x.png", dpi=common.DPI * 2)
    fig.savefig(OUT / f"{name}.svg", metadata={"Date": None})
    plt.close(fig)


def cap_children(links, parent, max_children):
    """Keep the largest children of a node and fold the rest into 'Other (n)'."""
    kids = links[links["parent"] == parent].sort_values("value_kina_m", ascending=False)
    if len(kids) <= max_children:
        return links
    keep, rest = kids.iloc[: max_children - 1], kids.iloc[max_children - 1:]
    other = pd.DataFrame([{"parent": parent, "child": f"{len(rest)} other agencies",
                           "value_kina_m": rest["value_kina_m"].sum()}])
    others = links[links["parent"] != parent]
    return pd.concat([others, keep, other], ignore_index=True)


def tree_sankey(links, root, title, subtitle, source, note, name, branch_of=None, label_cols=None):
    """Draw a left-to-right tree Sankey: root on the left, leaves on the right."""
    children = defaultdict(list)
    value = {}
    for _, r in links.iterrows():
        children[r["parent"]].append(r["child"])
        value[r["child"]] = r["value_kina_m"]
    value[root] = sum(value[c] for c in children[root])

    # Depth-first order gives each column's top-to-bottom order.
    cols = defaultdict(list)
    branch = {}

    def depth(n):
        return 1 + max((depth(c) for c in children.get(n, [])), default=-1)

    last_col = depth(root)

    def walk(n, d, b):
        # Leaves always sit in the last column, as in SankeyMATIC's layout.
        cols[d if children.get(n) else last_col].append(n)
        branch[n] = b
        for c in children.get(n, []):
            walk(c, d + 1, b if d > 0 else c)

    walk(root, 0, root)
    colof = {n: d for d, ns in cols.items() for n in ns}
    ncols = last_col + 1
    nmax = max(len(v) for v in cols.values())

    fig_h = max(6.5, 0.27 * nmax + 3.4)
    fig = plt.figure(figsize=(FIG_WIDTH_IN, fig_h))
    top_m, bot_m = 1.25 / fig_h, (1.15 + 0.15 * note.count("\n")) / fig_h
    ax = fig.add_axes([0.03, bot_m, 0.94, 1 - top_m - bot_m])
    ax.axis("off")

    plot_pt = (1 - top_m - bot_m) * fig_h * 72
    k = 13.0 / plot_pt  # each gap at least 13 pt, enough for one label line
    total = value[root]
    H = total / max(0.05, 1 - (nmax - 1) * k) if nmax > 1 else total
    gap_unit = H * k

    xs = {2: [0.02, 0.42], 3: [0.02, 0.34, 0.6], 4: [0.02, 0.24, 0.46, 0.64]}[ncols]
    w = 0.008
    pos = {}
    for d, nodes in cols.items():
        colsum = sum(value[n] for n in nodes)
        # Spread every column over the full height so small nodes get room for labels.
        g = max(gap_unit, (H - colsum) / (len(nodes) - 1)) if len(nodes) > 1 else 0
        if d == 0:
            g = 0
        h = colsum + g * (len(nodes) - 1)
        y = H - (H - h) / 2
        for n in nodes:
            pos[n] = (y, y - value[n])
            y -= value[n] + g

    def color(n):
        if n in SPECIAL:
            return SPECIAL[n]
        b = branch.get(n, root)
        if branch_of:
            b = branch_of
        return BRANCH.get(b, C["neutral"])

    for d in range(ncols - 1):
        for p in cols[d]:
            y = pos[p][0]
            for c in children.get(p, []):
                v = value[c]
                band(ax, xs[d] + w, y, y - v, xs[colof[c]], pos[c][0], pos[c][1], color(c), alpha=0.38)
                y -= v

    for d, nodes in cols.items():
        for n in nodes:
            yt, yb = pos[n]
            ax.add_patch(Rectangle((xs[d], yb), w, max(yt - yb, H * 0.0012), color=color(n) if d else C["ink"], lw=0))
            last = not children.get(n)
            if d == 0:
                ax.text(xs[d], yt + H * 0.012, f"{n}\n{fmt(value[n])}", ha="left", va="bottom",
                        fontsize=10, color=C["ink"], fontweight="bold")
            elif last:
                ax.text(xs[d] + w + 0.006, (yt + yb) / 2, f"{n}  {fmt(value[n])}", ha="left", va="center",
                        fontsize=9.2, color=C["ink"])
            else:
                ax.text(xs[d] - 0.006, (yt + yb) / 2, f"{n}\n{fmt(value[n])}", ha="right", va="center",
                        fontsize=9.2, color=C["ink"], fontweight="bold", linespacing=1.1,
                        bbox=dict(boxstyle="square,pad=0.15", fc="white", ec="none", alpha=0.8))
    ax.set_xlim(0, 1)
    ax.set_ylim(-H * 0.01, H * 1.07)

    add_header(fig, title, subtitle)
    add_footer(fig, source, note=note)
    save(fig, name)


def revenue():
    links = pd.read_csv(FIGDATA / "detail_revenue_tree.csv")
    tree_sankey(
        links, "Total revenue and grants",
        "Where PNG's 2027 revenue comes from, in full",
        "Every revenue line in the 2027 Budget, from the total down to individual taxes, kina million",
        "PNG Treasury, 2027 National Budget, Volume 1, Tables 6 and 11 to 16.",
        "\"Agency fees and other transfers\" includes K655.9m that agencies keep and spend under the Non-Tax Revenue Administration Act.\n"
        "Taxes paid include the K785.0m tax swap. Almost all donor grants (99%) are given in kind rather than as cash.",
        "detail_revenue",
    )


def spending():
    links = pd.read_csv(FIGDATA / "detail_spending_tree.csv")
    root = "Total spending (excl. loan repayments)"
    top = links[links["parent"] == root].sort_values("value_kina_m", ascending=False)
    note = ("Loan repayments (K21,827.2m in 2027, mostly Treasury bills rolled over) are borrowing and repaying, not spending, so they are\n"
            "left out; interest is shown as its own branch. Sectors follow Volume 2A, which counts teacher salaries under Provinces and\n"
            "excludes GST passed to provinces and agencies' own revenue (K2,130.9m together), so totals differ from Volume 1.")
    tree_sankey(top, root, "PNG's 2027 spending by sector",
                "Total spending excluding loan repayments, by sector, kina million",
                "PNG Treasury, 2027 National Budget, Volume 2A, Table 1; Volume 2D, vote 299.", note,
                "detail_spending_by_sector")
    for _, s in top.iterrows():
        sector = s["child"]
        sub = cap_children(links[links["parent"] == sector], sector, 26)
        slug = sector.lower().replace(" ", "_")
        tree_sankey(sub, sector, f"PNG's 2027 spending: {sector.lower()}",
                    f"Spending by agency, kina million (sector total {fmt(s['value_kina_m'])})",
                    "PNG Treasury, 2027 National Budget, Volume 2A, Table 1" + ("; Volume 2D, vote 299." if sector == "Interest on debt" else "."),
                    "Each agency's budget includes its share of government, donor and loan-funded projects."
                    + ("\nLoan repayments (K21,827.2m) are not shown." if sector in ("Interest on debt", "Administration") else ""),
                    f"detail_spending_{slug}", branch_of=sector)


def partner_chart():
    df = pd.read_csv(FIGDATA / "detail_partners.csv").sort_values("total")
    fig = plt.figure(figsize=(FIG_WIDTH_IN, 7.4))
    ax = fig.add_axes([0.36, 0.22, 0.58, 0.58])
    y = np.arange(len(df))
    parts = (("grants", "Grants", C["grants"]), ("loans", "Loans", C["provinces"]),
             ("counterpart", "Government counterpart funds", C["neutral"]))
    left = np.zeros(len(df))
    for col, label, colr in parts:
        ax.barh(y, df[col], left=left, color=colr, height=0.66, edgecolor="white", linewidth=1.5, label=label, zorder=3)
        left += df[col].values
    for yi, t in enumerate(df["total"]):
        ax.text(t + 12, yi, f"K{t:,.1f}m", va="center", fontsize=9.5, color=C["ink"])
    ax.set_yticks(y)
    ax.set_yticklabels(df["partner"], fontsize=10)
    ax.grid(axis="y", visible=False)
    ax.set_xlim(0, 1600)
    ax.set_xticks([0, 400, 800, 1200, 1600])
    ax.set_xticklabels(["K0", "K400m", "K800m", "K1,200m", "K1,600m"])
    fig.legend(handles=[Patch(facecolor=c, label=l) for _, l, c in parts], loc="upper left",
               bbox_to_anchor=(0.04, 0.87), ncol=3, frameon=False, fontsize=10)
    add_header(fig, "Who funds PNG's development budget in 2027",
               "Grants, loans and government counterpart funds by development partner, kina million")
    add_footer(fig, "PNG Treasury, 2027 National Budget, Volume 1, Table 21 (Department of National Planning and Monitoring).",
               note="The partner rows in Table 21 add up to less than its printed totals (grants K1,993.0m, loans K1,225.9m, counterpart K280.0m);\n"
                    "the difference is shown as \"Not assigned to a partner\". AIFFP is the Australian Infrastructure Financing Facility for the Pacific.")
    save(fig, "detail_partners")


def main():
    setup_style()
    revenue()
    spending()
    partner_chart()
    print("Detailed figures written to figures/detailed/")


if __name__ == "__main__":
    main()
