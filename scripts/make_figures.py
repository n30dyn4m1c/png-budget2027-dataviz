"""Draw the four figures from data/figures/*.csv.

Outputs to figures/: a 1,000 px PNG, a 2,000 px PNG (@2x) and an SVG of each.

Run:  python scripts/make_figures.py   (after build_data.py and check.py)
"""

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.path import Path as MPath
from matplotlib.patches import PathPatch, Rectangle

from common import FIGDATA, FIG_WIDTH_IN, PALETTE, add_footer, add_header, kina_m, save, setup_style

C = PALETTE


# ------------------------------------------------------------------ helpers
def band(ax, x0, y0a, y0b, x1, y1a, y1b, color, alpha=0.45):
    """A Sankey band: a filled ribbon from (x0, y0a..y0b) to (x1, y1a..y1b)."""
    xm = (x0 + x1) / 2
    verts = [
        (x0, y0a), (xm, y0a), (xm, y1a), (x1, y1a),
        (x1, y1b), (xm, y1b), (xm, y0b), (x0, y0b), (x0, y0a),
    ]
    codes = [MPath.MOVETO, MPath.CURVE4, MPath.CURVE4, MPath.CURVE4,
             MPath.LINETO, MPath.CURVE4, MPath.CURVE4, MPath.CURVE4, MPath.CLOSEPOLY]
    ax.add_patch(PathPatch(MPath(verts, codes), facecolor=color, edgecolor="none", alpha=alpha, lw=0))


def stack_nodes(values, total_height, gap):
    """Top-to-bottom node positions (y_top, y_bottom) with a fixed gap between nodes."""
    pos, y = [], total_height
    for v in values:
        pos.append((y, y - v))
        y -= v + gap
    return pos


# ------------------------------------------------------------------ Figure 1
def figure1():
    df = pd.read_csv(FIGDATA / "fig1_budget_flows.csv")
    mid = "Total revenue and grants"
    left = df[df["target"] == mid].reset_index(drop=True)
    right = df[df["source"] == mid].reset_index(drop=True)
    total = right["value_kina_m"].sum()

    fig = plt.figure(figsize=(FIG_WIDTH_IN, 8.4))
    ax = fig.add_axes([0.02, 0.215, 0.96, 0.64])
    ax.axis("off")

    gap = 1150.0
    h_left = left["value_kina_m"].sum() + gap * (len(left) - 1)
    h_right = total + gap * (len(right) - 1)
    H = max(h_left, h_right)
    xl, xm, xr, w = 0.30, 0.48, 0.66, 0.012

    # Centre each column vertically.
    lpos = stack_nodes(left["value_kina_m"], H - (H - h_left) / 2, gap)
    rpos = stack_nodes(right["value_kina_m"], H - (H - h_right) / 2, gap)
    mtop = H - (H - total) / 2

    # Bands into and out of the middle node.
    y = mtop
    for (yt, yb), (_, r) in zip(lpos, left.iterrows()):
        v = r["value_kina_m"]
        band(ax, xl + w, yt, yb, xm - w / 2, y, y - v, C[r["role"]])
        y -= v
    y = mtop
    for (yt, yb), (_, r) in zip(rpos, right.iterrows()):
        v = r["value_kina_m"]
        band(ax, xm + w / 2, y, y - v, xr, yt, yb, C[r["role"]], alpha=0.55 if r["role"] == "ink" else 0.45)
        y -= v

    # Node bars and labels.
    for (yt, yb), (_, r) in zip(lpos, left.iterrows()):
        ax.add_patch(Rectangle((xl, yb), w, yt - yb, color=C[r["role"]], lw=0))
        ax.text(xl - 0.008, (yt + yb) / 2, kina_m(r["value_kina_m"]), ha="right", va="center",
                fontsize=10.5, color=C["ink"], fontweight="bold")
        ax.text(xl - 0.068, (yt + yb) / 2, r["source"], ha="right", va="center", fontsize=10.5, color=C["ink"])
    for (yt, yb), (_, r) in zip(rpos, right.iterrows()):
        ax.add_patch(Rectangle((xr, yb), w, yt - yb, color=C[r["role"]], lw=0))
        ax.text(xr + w + 0.008, (yt + yb) / 2, kina_m(r["value_kina_m"]), ha="left", va="center",
                fontsize=10.5, color=C["ink"], fontweight="bold")
        ax.text(xr + w + 0.068, (yt + yb) / 2, r["target"], ha="left", va="center", fontsize=10.5,
                color=C["ink"], fontweight="bold" if r["role"] == "ink" else "normal")
    ax.add_patch(Rectangle((xm - w / 2, mtop - total), w, total, color=C["ink"], lw=0))
    ax.text(xm, mtop + 450, f"{kina_m(total)}\nin, and out", ha="center", va="bottom", fontsize=10.5,
            color=C["ink"], fontweight="bold")
    ax.text(xl + w / 2, H + 900, "WHERE THE MONEY COMES FROM", ha="right", va="bottom", fontsize=9,
            color=C["ink_secondary"], fontweight="bold")
    ax.text(xr, H + 900, "WHERE IT GOES", ha="left", va="bottom", fontsize=9,
            color=C["ink_secondary"], fontweight="bold")
    ax.set_xlim(0, 1)
    ax.set_ylim(-200, H + 2600)

    add_header(fig, "PNG's 2027 Budget on one page",
               "Revenue and spending as budgeted for 2027, kina. The K250m surplus is the thin black line at the bottom right.")
    add_footer(
        fig,
        "PNG Treasury, 2027 National Budget, Volume 1, Tables 6, 7, 11 and 13 to 16.",
        note=(
            "Interest on government debt is shown as spending. Repaying the loans themselves (about K21.8bn in 2027, mostly refinanced with\n"
            "new short-term loans) is borrowing and repaying, not spending, so it is not shown. Loan-funded projects are counted as spending;\n"
            "the loans that pay for them are not counted as income. The K785m tax swap is counted on both sides: as tax paid and as spending.\n"
            "Almost all donor grants (99%) are given in kind. Some agencies keep and spend the fees they collect, under the Non-Tax Revenue Administration Act."
        ),
    )
    save(fig, "post1_fig1_budget_flows")
    plt.close(fig)


# ------------------------------------------------------------------ Figure 2
def figure2():
    df = pd.read_csv(FIGDATA / "fig2_fiscal_plans.csv")
    new = df[df["budget"] == 2027].set_index("year")
    old = df[df["budget"] == 2026].set_index("year")

    fig = plt.figure(figsize=(FIG_WIDTH_IN, 6.9))
    ax1 = fig.add_axes([0.06, 0.27, 0.34, 0.48])
    ax2 = fig.add_axes([0.575, 0.27, 0.27, 0.48])

    def shade(ax):
        ax.axvspan(2027.5, 2034.4, color="#f4f4f4", lw=0, zorder=0)

    def end_label(ax, y, text, weight="normal"):
        ax.annotate(text, xy=(2034, y), xytext=(2034.9, y), ha="left", va="center", fontsize=9.5,
                    color=C["ink"], fontweight=weight, annotation_clip=False)

    # Panel A: taxes.
    shade(ax1)
    for col, role in (("tax_excl_mpt", "other_tax"), ("mpt", "resource_tax")):
        ax1.plot(old.index[old.index >= 2024], old.loc[old.index >= 2024, col] / 1000, color=C[role], lw=2,
                 ls=(0, (4, 3)), zorder=3)
        ax1.plot(new.index, new[col] / 1000, color=C[role], lw=2.4, zorder=4)
        ax1.plot([2034], [new.loc[2034, col] / 1000], "o", color=C[role], ms=7, zorder=5,
                 mec="white", mew=1.5, clip_on=False)
        ax1.plot([2034], [old.loc[2034, col] / 1000], "o", color="white", ms=7, zorder=5, mec=C[role], mew=1.8,
                 clip_on=False)
    end_label(ax1, old.loc[2034, "tax_excl_mpt"] / 1000, f"{kina_m(old.loc[2034, 'tax_excl_mpt'])} last year")
    end_label(ax1, new.loc[2034, "tax_excl_mpt"] / 1000, f"{kina_m(new.loc[2034, 'tax_excl_mpt'])} this year",
              weight="bold")
    end_label(ax1, new.loc[2034, "mpt"] / 1000, f"{kina_m(new.loc[2034, 'mpt'])} both")
    ax1.text(2018.2, 13.6, "All other tax", color=C["other_tax"], fontsize=10.5, fontweight="bold")
    ax1.text(2029.3, 2.6, "Mining and\npetroleum tax", color=C["resource_tax"], fontsize=10.5, fontweight="bold",
             va="center", linespacing=1.1)
    ax1.set_title("Tax collected, K billion", loc="left", fontsize=12, fontweight="bold", pad=10)
    ax1.set_ylim(0, 46)

    # Panel B: debt.
    shade(ax2)
    ax2.axhline(0, color=C["ink_secondary"], lw=0.9, zorder=2)
    ax2.plot(old.index[old.index >= 2024], old.loc[old.index >= 2024, "debt"] / 1000, color=C["ink"], lw=2,
             ls=(0, (4, 3)), zorder=3)
    ax2.plot(new.index, new["debt"] / 1000, color=C["ink"], lw=2.4, zorder=4)
    ax2.plot([2034], [new.loc[2034, "debt"] / 1000], "o", color=C["ink"], ms=7, mec="white", mew=1.5, zorder=5,
             clip_on=False)
    ax2.plot([2034], [old.loc[2034, "debt"] / 1000], "o", color="white", ms=7, mec=C["ink"], mew=1.8, zorder=5,
             clip_on=False)
    end_label(ax2, new.loc[2034, "debt"] / 1000, f"{kina_m(new.loc[2034, 'debt'])} still\nowed in 2034\n(this year's plan)",
              weight="bold")
    end_label(ax2, old.loc[2034, "debt"] / 1000, "Fully repaid\nby 2034\n(last year's plan)")
    ax2.set_title("Government debt, K billion", loc="left", fontsize=12, fontweight="bold", pad=10)
    ax2.set_ylim(-8, 80)

    for ax in (ax1, ax2):
        ax.set_xlim(2017.6, 2034.4)
        ax.set_xticks([2018, 2022, 2026, 2030, 2034])
        ax.grid(axis="x", visible=False)
        ax.text(2027.7, ax.get_ylim()[1] * 0.97, "Projections", fontsize=8.5, color=C["ink_secondary"], va="top")

    # Shared legend for line style.
    from matplotlib.lines import Line2D
    handles = [Line2D([], [], color=C["ink"], lw=2.4, label="2027 Budget plan (this year)"),
               Line2D([], [], color=C["ink"], lw=2, ls=(0, (4, 3)), label="2026 Budget plan (last year)")]
    fig.legend(handles=handles, loc="upper left", bbox_to_anchor=(0.035, 0.865), ncol=2, frameon=False, fontsize=10)

    add_header(fig, "Treasury's long-term plan now expects less from other taxes",
               "This year's 13-year plan against the same plan printed in last year's Budget, kina")
    add_footer(
        fig,
        "PNG Treasury, 2026 and 2027 National Budgets, Volume 1, Table 1 (the 13-year fiscal plan).",
        note=(
            "Years to 2025 are outcomes; 2026 and 2027 are budgets; later years are Treasury projections. Last year's plan is drawn from 2024.\n"
            "Last year's plan showed debt of minus K3.3bn in 2034, meaning more than fully repaid. Debt for 2026 is the Table 1 figure (K66.2bn);\n"
            "Table 8 of the same volume gives K70.1bn after the Supplementary Budget."
        ),
    )
    save(fig, "post1_fig2_fiscal_plans")
    plt.close(fig)


# ------------------------------------------------------------------ Figure 3
def figure3():
    df = pd.read_csv(FIGDATA / "fig3_per_person.csv")
    pop = int(df["population_2024_census"].iloc[0])
    total_pp = df["kina_m"].sum() * 1e6 / pop
    df = df.sort_values("kina_per_person")

    fig = plt.figure(figsize=(FIG_WIDTH_IN, 7.8))
    ax = fig.add_axes([0.36, 0.235, 0.58, 0.60])
    highlight = {"Education": C["running"], "Health": C["running"], "Interest on debt": C["interest"]}
    colors = [highlight.get(c, C["neutral_light"]) for c in df["category"]]
    y = np.arange(len(df))
    ax.barh(y, df["kina_per_person"], color=colors, height=0.68, zorder=3)
    for yi, (c, v) in enumerate(zip(df["category"], df["kina_per_person"])):
        ax.text(v + 6, yi, f"K{v:,.0f}", va="center", fontsize=10.5, color=C["ink"],
                fontweight="bold" if c in highlight else "normal")
    ax.set_yticks(y)
    ax.set_yticklabels(df["category"], fontsize=10.5)
    for lbl in ax.get_yticklabels():
        if lbl.get_text() in highlight:
            lbl.set_fontweight("bold")
            lbl.set_color(C["ink"])
    ax.grid(axis="y", visible=False)
    ax.set_xlim(0, 540)
    ax.xaxis.set_ticks_position("top")
    ax.set_xticks([0, 100, 200, 300, 400, 500])
    ax.set_xticklabels(["K0", "K100", "K200", "K300", "K400", "K500"])

    add_header(fig, f"About K{round(total_pp, -1):,.0f} of spending per person in 2027",
               "Kina per person for each area of the 2027 Budget, using the 2024 census count of 10.19 million people")
    add_footer(
        fig,
        "PNG Treasury, 2027 National Budget, Volume 1, Tables 7 and 22; National Statistical Office, 2024 Census final figures.",
        note=(
            "Total spending of K33.1bn divided by 10,185,363 people (2024 census); the 2027 population will be somewhat larger, so per-person\n"
            "figures are slightly high. Sectors follow Treasury's own classification: teacher salaries are counted in Education. The cross-cutting\n"
            "pool is money held centrally (for the election, rents, utilities, El Niño and other items). GST passed to provinces and agencies' own\n"
            "revenue are not in Treasury's sector table, so they are shown separately."
        ),
    )
    save(fig, "post2_fig1_per_person")
    plt.close(fig)


# ------------------------------------------------------------------ Figure 4
def figure4():
    df = pd.read_csv(FIGDATA / "fig4_capital_budget.csv")
    order = [
        ("Building roads, buildings and other assets", C["projects"]),
        ("Goods and services (running costs)", C["running"]),
        ("Grants and transfers", C["provinces"]),
        ("Wages and existing assets", C["neutral"]),
    ]
    fig = plt.figure(figsize=(FIG_WIDTH_IN, 5.6))
    ax = fig.add_axes([0.13, 0.30, 0.83, 0.36])
    years = [2027, 2026]
    for yi, b in enumerate(years):
        x = 0.0
        sub = df[df["budget"] == b].set_index("category")
        total = sub["value_kina_m"].sum()
        for cat, col in order:
            v = sub.loc[cat, "value_kina_m"]
            ax.barh(yi, v / 1000, left=x / 1000, color=col, height=0.62, edgecolor="white", linewidth=2, zorder=3)
            if v / total > 0.08:
                ax.text((x + v / 2) / 1000, yi, f"{kina_m(v)}\n{v / total:.0%}", ha="center", va="center",
                        fontsize=10.5, color="white" if col != C["provinces"] else C["ink"], fontweight="bold")
            x += v
        ax.text(x / 1000 + 0.1, yi, kina_m(total), va="center", fontsize=10.5, color=C["ink"])
    ax.set_yticks(range(len(years)))
    ax.set_yticklabels([f"{b} Budget" for b in years], fontsize=11, fontweight="bold")
    ax.set_xlim(0, 11.6)
    ax.set_xticks(range(0, 12, 2))
    ax.set_xticklabels(["K0"] + [f"K{t}bn" for t in range(2, 12, 2)])
    ax.grid(axis="y", visible=False)

    from matplotlib.patches import Patch
    handles = [Patch(facecolor=col, label=cat) for cat, col in order]
    fig.legend(handles=handles, loc="upper left", bbox_to_anchor=(0.04, 0.80), ncol=2, frameon=False, fontsize=10,
               handlelength=1.2, columnspacing=2.0)

    add_header(fig, "What the K10.7 billion \"capital\" budget pays for",
               "What the Public Investment Program pays for, by Treasury's economic classification, kina")
    add_footer(
        fig,
        "PNG Treasury, 2026 and 2027 National Budgets, Volume 3A, Table 4.",
        note=(
            "\"Building roads, buildings and other assets\" is capital formation in Treasury's table. Grants and transfers are capital and current\n"
            "transfers, for example to districts and provinces. Capital transfers rose from K470m to K1,349m; counting them, and existing\n"
            "assets, as capital gives 53% in both years. Wages and existing assets are under K15m in each year (too small to see)."
        ),
    )
    save(fig, "post2_fig2_capital_budget")
    plt.close(fig)


def main():
    setup_style()
    figure1()
    figure2()
    figure3()
    figure4()
    print("Figures written to figures/")


if __name__ == "__main__":
    main()
