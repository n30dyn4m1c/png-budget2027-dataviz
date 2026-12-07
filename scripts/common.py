"""Shared paths, palette and chart style for every figure.

The palette uses hues from a colour-blind-checked categorical set. Each colour
keeps the same meaning in every figure:

    mining and petroleum tax  -> orange
    other tax                 -> blue
    interest on debt          -> red
    projects / building assets-> aqua
    running costs             -> violet
    provinces / transfers     -> yellow
    grants from donors        -> green
    everything else           -> grey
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
    "resource_tax": "#f47230",  # orange
    "other_tax": "#257de0",  # blue
    "interest": "#ec4647",  # red
    "projects": "#00b894",  # aqua
    "running": "#6a4ce2",  # violet
    "provinces": "#f2a600",  # yellow
    "grants": "#008a17",  # green
    "neutral": "#9a9a9a",  # grey
    "neutral_light": "#d4d4d4",
    "ink": "#191919",
    "ink_secondary": "#5c5c5c",
    "grid": "#e6e6e6",
    "surface": "#ffffff",
}

SOURCE_CREDIT = "AI helped extract the tables; every figure is checked against Treasury's tables (386 checks). Data and code: github.com/n30dyn4m1c/png-budget2027-dataviz"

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
    fig.savefig(FIGURES / f"{name}.svg")


def kina_m(x):
    """Format a kina-million value in plain words: K8.2bn or K770m."""
    if abs(x) >= 1000:
        return f"K{x / 1000:,.1f}bn"
    return f"K{x:,.0f}m"
