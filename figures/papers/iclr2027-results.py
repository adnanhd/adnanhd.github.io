"""Results of the VSJ paper in one figure. (a)-(c): mean test regret of each
existing backward rule and of the VSJ configuration that validation selects
for the same prior or update (the labels are the differences the paper's
tables print). (d): binary Knapsack on PEAR's protocol.
usage: python iclr2027-results.py OUT.pdf
"""

import sys

import matplotlib

matplotlib.use("agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.lines import Line2D  # noqa: E402
from matplotlib.ticker import FixedLocator, FuncFormatter, NullFormatter  # noqa: E402

PT = 7.0  # the label size of the page's TikZ figures
DIFF_PT = 6.5  # the differences, so two neighbours never touch
WIDTH, HEIGHT = 396.0, 232.0  # pt; 139.7 mm wide like the other figures
EXISTING, VSJ = "#2E69B2", "#A54358"  # the colours of the prior and of VSJ in the page's other figures
LOWER, EQUAL, HIGHER = "#007F4E", "#7a7a7a", "#A54A28"
LINK, GRID = "#9a9a9a", "#ececec"
DODGE = 0.15  # the two markers of a rule sit this far left and right of its tick
plt.rcParams.update({
    "font.family": "STIXGeneral", "mathtext.fontset": "stix", "font.size": PT, "axes.labelsize": PT,
    "xtick.labelsize": PT, "ytick.labelsize": PT, "legend.fontsize": PT, "pdf.fonttype": 42,
    "axes.linewidth": 0.6, "axes.edgecolor": "#333333", "xtick.major.width": 0.6, "ytick.major.width": 0.6,
    "xtick.major.size": 2.5, "ytick.major.size": 2.5, "xtick.major.pad": 2.0, "ytick.major.pad": 2.0,
    "xtick.color": "#333333", "ytick.color": "#333333", "axes.spines.top": False, "axes.spines.right": False,
})

RULES = ["Sparse\nMAP", "OptNet", "Entropy\nKKT", "Log-\nbarrier\nKKT", "SPO+", "Blackbox"]
# benchmark: (existing, VSJ, the table's difference) per rule, then y limits and ticks
PANELS = [
    ("(a) TSP", [(0.1676, 0.1157, "-0.0519"), (0.2619, 0.0992, "-0.1627"), (0.1871, 0.1727, "-0.0144"),
                 (0.1970, 0.1146, "-0.0824"), (0.0133, 0.0065, "-0.0069"), (0.4549, 0.0030, "-0.4518")],
     (0.0017, 1.6), [0.003, 0.01, 0.03, 0.1, 0.3]),
    ("(b) Fractional Knapsack", [(0.0548, 0.0535, "-0.0013"), (0.0745, 0.0540, "-0.0205"),
                                 (0.0503, 0.0501, "-0.0002"), (0.0501, 0.0493, "-0.0008"),
                                 (0.0732, 0.0491, "-0.0241"), (0.0496, 0.0497, "+0.0001")],
     (0.046, 0.085), [0.05, 0.06, 0.07, 0.08]),
    ("(c) Portfolio", [(0.0007, 0.0007, "0.0000"), (0.0007, 0.0007, "0.0000"), (0.0575, 0.0007, "-0.0568"),
                       (0.0936, 0.0779, "-0.0157"), (0.0013, 0.0008, "-0.0005"), (0.0082, 0.0066, "-0.0016")],
     (0.0004, 0.75), [0.001, 0.01, 0.1]),
]
PEAR = [("PEAR", 0.4436, False, ""), ("VSJ\nrecovery\nof PEAR", 0.4387, True, ""),
        ("Adaptive\nVSJ", 0.3834, True, "-13.6%"), ("Adaptive\nVSJ-PEAR", 0.3766, True, "-15.1%")]


def minus(text):
    return text.replace("-", "\N{MINUS SIGN}")


def tone(diff):
    return LOWER if diff.startswith("-") else HIGHER if diff.startswith("+") else EQUAL


def mark(ax, x, y, ours):
    ax.plot([x], [y], "o", ms=4.6, mew=0.9, mec=VSJ if ours else EXISTING, mfc=VSJ if ours else "white",
            zorder=3, clip_on=False)


def rules_panel(ax, title, rows, ylim, ticks):
    ax.set_yscale("log")
    ax.set_ylim(*ylim)
    ax.set_xlim(-0.6, len(rows) - 0.4)
    ax.yaxis.set_major_locator(FixedLocator(ticks))
    ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:g}"))
    ax.yaxis.set_minor_formatter(NullFormatter())
    ax.tick_params(axis="y", which="minor", length=0)
    ax.set_xticks(range(len(rows)), RULES, linespacing=0.95)
    ax.tick_params(axis="x", length=0)
    ax.grid(axis="y", color=GRID, lw=0.6)
    ax.set_axisbelow(True)
    for i, (existing, ours, diff) in enumerate(rows):
        ax.annotate("", xy=(i + DODGE, ours), xytext=(i - DODGE, existing),
                    arrowprops={"arrowstyle": "-", "color": LINK, "lw": 0.8, "shrinkA": 2.3, "shrinkB": 2.3})
        mark(ax, i - DODGE, existing, False)
        mark(ax, i + DODGE, ours, True)
        ax.annotate(minus(diff), xy=(i, max(existing, ours)), xytext=(0, 4.5), textcoords="offset points",
                    ha="center", va="bottom", color=tone(diff), fontsize=DIFF_PT)
    ax.set_xlabel(title, labelpad=3.0)


def pear_panel(ax):
    ax.set_ylim(0.345, 0.480)
    ax.set_xlim(-0.6, len(PEAR) - 0.4)
    ax.set_yticks([0.36, 0.40, 0.44, 0.48])
    ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f"{v:.2f}"))
    ax.set_xticks(range(len(PEAR)), [name for name, *_ in PEAR], linespacing=0.95)
    ax.tick_params(axis="x", length=0)
    ax.grid(axis="y", color=GRID, lw=0.6)
    ax.set_axisbelow(True)
    ax.axhline(PEAR[0][1], color=EXISTING, lw=0.7, ls=(0, (1.0, 1.6)), zorder=1)
    for i, (_, value, ours, change) in enumerate(PEAR):
        mark(ax, i, value, ours)
        ax.annotate(f"{value:.4f}", xy=(i, value), xytext=(0, 4.5), textcoords="offset points",
                    ha="center", va="bottom", color="black")
        if change:
            ax.annotate(minus(change), xy=(i, value), xytext=(0, -5.0), textcoords="offset points",
                        ha="center", va="top", color=LOWER)
    ax.set_ylabel("mean test regret (%)", labelpad=2.0)
    ax.set_xlabel("(d) Binary Knapsack on PEAR's protocol", labelpad=3.0)


def main():
    fig = plt.figure(figsize=(WIDTH / 72, HEIGHT / 72))
    grid = fig.add_gridspec(2, 2, left=0.074, right=0.997, bottom=0.135, top=0.918, wspace=0.15, hspace=0.62)
    axes = [fig.add_subplot(grid[i // 2, i % 2]) for i in range(4)]
    for ax, panel in zip(axes, PANELS):
        rules_panel(ax, *panel)
    axes[0].set_ylabel("mean test regret", labelpad=2.0)
    axes[2].set_ylabel("mean test regret", labelpad=2.0)
    pear_panel(axes[3])
    handles = [
        Line2D([], [], marker="o", ls="", ms=4.6, mew=0.9, mec=EXISTING, mfc="white", label="existing rule"),
        Line2D([], [], marker="o", ls="", ms=4.6, mew=0.9, mec=VSJ, mfc=VSJ,
               label="VSJ configuration selected on validation"),
    ]
    fig.legend(handles=handles, loc="upper left", bbox_to_anchor=(0.07, 1.005), ncol=2, frameon=False,
               handletextpad=0.2, columnspacing=1.4, borderaxespad=0.2)
    x = 0.648
    fig.text(x, 0.972, "VSJ $-$ existing:", ha="left", va="center")
    for text, colour, dx in (("lower", LOWER, 0.142), ("equal", EQUAL, 0.205), ("higher", HIGHER, 0.268)):
        fig.text(x + dx, 0.972, text, ha="left", va="center", color=colour)
    fig.savefig(sys.argv[1])


if __name__ == "__main__":
    main()
