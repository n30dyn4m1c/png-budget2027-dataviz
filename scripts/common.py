"""Shared paths, palette and chart style for every figure.

The palette uses hues from a colour-blind-checked categorical set. Each colour
keeps the same meaning in every figure:

    mining and petroleum tax  -> orange
    other tax                 -> blue
    interest on debt          -> red
    projects / building assets-> aqua
    running costs             -> violet
    provinces / transfers     -> ochre (was a light yellow)
    grants from donors        -> green
    everything else           -> grey

WCAG 2.1 AA audit (edition 2027.3). Every category fill has at least 3:1 contrast
with white (criterion 1.4.11, graphical objects). The old yellow #f2a600 (2.05:1),
aqua #00b894 (2.54:1), orange #f47230 (2.88:1) and grey #9a9a9a (2.81:1) failed and
were darkened, keeping their hue. Text in a category colour uses the *_text shades,
which reach 4.5:1 (criterion 1.4.3). site/site.css and site/core.js use the same values.

Year-on-year variance has its own pair, so a fall is never drawn in interest red:
up = deep teal, down = plum, always with a glyph (▲ / ▼) as well as colour.
"""

from pathlib import Path

import matplotlib as mpl
from matplotlib import font_manager

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "source"
FIGDATA = ROOT / "data" / "figures"
FIGURES = ROOT / "figures"

# Population denominator for per-person figures (2024 census, final figures).
POPULATION_FILE = SOURCE / "population.csv"

PALETTE = {
    "resource_tax": "#e0601f",  # orange, 3.6:1 on white
    "other_tax": "#257de0",  # blue, 4.1:1
    "interest": "#ec4647",  # red, 3.8:1
    "projects": "#009e7f",  # aqua, 3.4:1
    "running": "#6a4ce2",  # violet, 5.6:1
    "provinces": "#b7791f",  # ochre, 3.6:1 (was yellow #f2a600, 2.1:1)
    "grants": "#008a17",  # green, 4.5:1
    "neutral": "#8a8a8a",  # grey, 3.5:1
    # Text shades (4.5:1 or more on white) for words set in a category colour.
    "resource_tax_text": "#b34a10",
    "other_tax_text": "#1f6fc9",
    "interest_text": "#c73a3b",
    "projects_text": "#007a62",
    "provinces_text": "#8f5d00",
    # Year-on-year variance: never interest red.
    "variance_up": "#0f6b7a",  # deep teal, 6.2:1
    "variance_down": "#8b1e5b",  # plum, 8.6:1
    "neutral_light": "#d4d4d4",
    "ink": "#191919",
    "ink_secondary": "#5c5c5c",
    "grid": "#e6e6e6",
    "surface": "#ffffff",
}

def _check_count():
    """Number of checks in data/checks.csv (written by check.py, which runs before the figure scripts)."""
    import csv
    try:
        with open(ROOT / "data" / "checks.csv", newline="", encoding="utf-8") as fh:
            return sum(1 for _ in csv.DictReader(fh))
    except OSError:
        return None


_N = _check_count()
SOURCE_CREDIT = ("AI helped extract the tables; every figure is checked against Treasury's tables"
                 + (f" ({_N:,} checks)" if _N else "") + ". Data and code: github.com/n30dyn4m1c/png-budget2027-dataviz")

# Width 1,000 px at 100 dpi (DevPolicy feature width); PNG also exported at 2x.
FIG_WIDTH_IN = 10.0
DPI = 100


def setup_style():
    """Apply one consistent matplotlib style. Uses Inter if installed."""
    family = "DejaVu Sans"
    names = {f.name for f in font_manager.fontManager.ttflist}
    if "Inter" in names:
        family = "Inter"
    mpl.rcParams.update(
        {
            "font.family": family,
            "font.size": 11,
            "axes.edgecolor": PALETTE["grid"],
            "axes.labelcolor": PALETTE["ink_secondary"],
            "axes.titlecolor": PALETTE["ink"],
            "axes.spines.top": False,
            "axes.spines.right": False,
            "axes.spines.left": False,
            "axes.grid": True,
            "grid.color": PALETTE["grid"],
            "grid.linewidth": 0.8,
            "xtick.color": PALETTE["ink_secondary"],
            "ytick.color": PALETTE["ink_secondary"],
            "xtick.major.size": 0,
            "ytick.major.size": 0,
            "figure.facecolor": PALETTE["surface"],
            "axes.facecolor": PALETTE["surface"],
            "savefig.facecolor": PALETTE["surface"],
            "svg.hashsalt": "png-budget2027",  # stable SVG ids, so a rebuild with unchanged data changes no file
            "svg.fonttype": "none",
        }
    )


def add_header(fig, title, subtitle):
    h = fig.get_figheight()
    top = 1 - 0.25 / h
    fig.text(0.04, top, title, fontsize=17, fontweight="bold", color=PALETTE["ink"], va="top")
    fig.text(0.04, top - 0.40 / h, subtitle, fontsize=11.5, color=PALETTE["ink_secondary"], va="top")


def add_footer(fig, source, note=None, bottom=0.025):
    """Source line (and optional plain-language note) at the foot of the figure."""
    lines = []
    if note:
        lines.append(note)
    lines.append(f"Source: {source}")
    lines.append(SOURCE_CREDIT)
    fig.text(
        0.04,
        bottom,
        "\n".join(lines),
        fontsize=8.6,
        color=PALETTE["ink_secondary"],
        va="bottom",
        linespacing=1.45,
    )


def save(fig, name):
    FIGURES.mkdir(exist_ok=True)
    fig.savefig(FIGURES / f"{name}.png", dpi=DPI)
    fig.savefig(FIGURES / f"{name}@2x.png", dpi=DPI * 2)
    fig.savefig(FIGURES / f"{name}.svg", metadata={"Date": None})


def kina_m(x):
    """Format a kina-million value in plain words: K8.2bn or K770m."""
    if abs(x) >= 1000:
        return f"K{x / 1000:,.1f}bn"
    return f"K{x:,.0f}m"


# ------------------------------------------------------------------ unit denominators (edition 2027.3, phase 3)
EXTERNAL_CONTEXT = SOURCE / "external_context.csv"
UNIT_BASE_YEAR = 2027  # "Real 2027 kina": prices of the Budget year
POP_PROJECTION_YEARS_FROM = 2024  # census night


def unit_denominators():
    """Denominators for the site's unit switcher, from data/source/external_context.csv.

    Returns (table, scalars). table has one row per year 2018-2034:
      gdp_b2027, gdp_b2026      nominal GDP in each Budget's Table 1 (kina millions)
      real_growth               real GDP growth, 2027 Budget Table 1 (per cent)
      deflator                  implicit GDP deflator, 2027 = 1 (derived figure D31): chained from
                                Table 1's printed growth rates, deflator(y) / deflator(y-1) =
                                (1 + nominal growth) / (1 + real growth). Rates, not GDP levels, because
                                Table 1's 2026 GDP column reprints the 2026 Budget (a level-based
                                deflator would show a false 13% price jump in 2027).
      pop_census                2024 census count, the same in every year (the default)
      pop_projected             census x (1 + g) ^ (year - 2024), g = 2011-2024 intercensal growth
                                (derived figure D32; the 2011 count awaits author verification)
    scalars: fx_usd_per_kina, pop_growth, pop_2027_projected, statuses of the external rows.
    """
    import pandas as pd

    ec = pd.read_csv(EXTERNAL_CONTEXT)

    def series(sid):
        s = ec[ec.series_id == sid]
        return dict(zip(s.year.astype(int), s.value.astype(float)))

    def one(sid):
        s = ec[ec.series_id == sid]
        if len(s) != 1:
            raise ValueError(f"external_context.csv: expected one row for {sid}")
        return s.iloc[0]

    g27, g26, rg = series("gdp_nominal_b2027"), series("gdp_nominal_b2026"), series("gdp_real_growth_b2027")
    ng = series("gdp_nominal_growth_b2027")
    years = sorted(g27)
    step = {y: (1 + ng[y] / 100) / (1 + rg[y] / 100) for y in years if y in ng and y in rg}
    defl = {UNIT_BASE_YEAR: 1.0}
    for y in range(UNIT_BASE_YEAR + 1, max(years) + 1):
        defl[y] = defl[y - 1] * step[y]
    for y in range(UNIT_BASE_YEAR, min(years), -1):
        defl[y - 1] = defl[y] / step[y]
    c24, c11 = one("population_census_2024"), one("population_census_2011")
    span = int(c24.year) - int(c11.year)
    growth = (float(c24.value) / float(c11.value)) ** (1 / span) - 1
    fx = one("fx_usd_per_kina")
    rows = []
    for y in years:
        rows.append(dict(year=y, gdp_b2027=g27[y], gdp_b2026=g26.get(y), nominal_growth=ng.get(y), real_growth=rg.get(y),
                         deflator=defl[y], pop_census=float(c24.value),
                         pop_projected=float(c24.value) * (1 + growth) ** (y - POP_PROJECTION_YEARS_FROM)))
    table = pd.DataFrame(rows)
    scalars = dict(
        base_year=UNIT_BASE_YEAR,
        fx_usd_per_kina=float(fx.value), fx_year=int(fx.year), fx_status=fx.verification_status, fx_source=fx.source,
        pop_census=float(c24.value), pop_census_status=c24.verification_status,
        pop_2011=float(c11.value), pop_2011_status=c11.verification_status,
        pop_growth=growth, pop_growth_span=span,
        pop_2027_projected=float(c24.value) * (1 + growth) ** (UNIT_BASE_YEAR - POP_PROJECTION_YEARS_FROM),
    )
    return table, scalars
