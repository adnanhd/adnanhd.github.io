"""Methods for learning with constrained problems, by family and year: the
figure col-family-timeline of blogs/constrained-optimization-learning. Run via
figures/build.py.
"""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

# a grey that reads on the light and on the dark theme
INK = '#8a9aa6'
plt.rcParams.update({k: INK for k in ('text.color', 'axes.edgecolor', 'axes.labelcolor', 'xtick.color', 'ytick.color')})

methods = [
    ('Domke', 2010, 'implicit'),
    ('ICNN', 2017, 'arch-convex'),
    ('OptNet', 2017, 'diff-layer'),
    ('SPO+', 2017, 'PTO'),
    ('Bilevel-HPO', 2018, 'bilevel'),
    ('GNN-NP', 2018, 'combinatorial'),
    ('DiffMPC', 2018, 'diff-layer'),
    ('DiffDP', 2018, 'combinatorial'),
    ('Barratt', 2019, 'implicit'),
    ('CvxpyLayers', 2019, 'diff-layer'),
    ('AttnTSP', 2019, 'combinatorial'),
    ('Lorraine M-HP', 2019, 'bilevel'),
    ('Meta-DCO', 2019, 'bilevel'),
    ('SATNet', 2019, 'combinatorial'),
    ('Blackbox-CO', 2020, 'combinatorial'),
    ('Perturbed-FY', 2020, 'combinatorial'),
    ('Fenchel-Young', 2020, 'combinatorial'),
    ('Kotary L2O', 2021, 'PTO'),
    ('DDN', 2021, 'diff-layer'),
    ('BPQP', 2024, 'diff-layer'),
    ('CaVE', 2024, 'PTO'),
    ('Dual-OL', 2025, 'dual'),
]
families = {
    'implicit': 'C7', 'arch-convex': 'C5', 'diff-layer': 'C0',
    'PTO': 'C2', 'bilevel': 'C4', 'combinatorial': 'C1', 'dual': 'C3',
}
markers = {
    'implicit': 'x', 'arch-convex': 'P', 'diff-layer': 'o',
    'PTO': 's', 'bilevel': '^', 'combinatorial': 'D', 'dual': '*',
}

# each family is a row with as many lanes as its names need to stay apart
FONT, WIDTH, PER_YEAR = 7.5, 9.5, 9.5 / 17.6
family_order = {'implicit': 'implicit gradients', 'arch-convex': 'convex networks',
                'diff-layer': 'differentiable layers', 'PTO': 'predict, then optimise',
                'combinatorial': 'combinatorial solvers', 'bilevel': 'bilevel problems',
                'dual': 'networks for the dual'}
fig, ax = plt.subplots(figsize=(WIDTH, 4.6))
top, ticks, places = 0, [], []
for fam in family_order:
    lanes = []  # the year up to which each lane is taken
    for name, yr in sorted(((n, y) for n, y, f in methods if f == fam), key=lambda m: (m[1], m[0])):
        end = yr + (12 + 0.62 * FONT * len(name)) / 72 / PER_YEAR
        lane = next((i for i, taken in enumerate(lanes) if yr > taken), len(lanes))
        lanes[lane:lane + 1] = [end + 0.25]
        places.append((name, yr, top + lane, fam))
    ticks.append(top + (len(lanes) - 1) / 2)
    top += len(lanes) + 0.7
    if fam != 'dual':
        ax.axhline(top - 0.85, color=INK, lw=0.5, alpha=0.3)

for name, yr, y, fam in places:
    ax.scatter(yr, y, color=families[fam], marker=markers[fam], s=60,
               linewidths=1.5 if markers[fam] == 'x' else 0, zorder=3)
    ax.annotate(name, (yr, y), xytext=(6, 0), textcoords='offset points', va='center', fontsize=FONT)

ax.set_xlim(2009.5, 2026.5)
ax.set_ylim(-0.8, top - 0.5)
ax.set_xticks(range(2010, 2026, 3))
ax.set_yticks(ticks)
ax.set_yticklabels(family_order.values())
ax.tick_params(axis='y', length=0)
ax.set_xlabel('year')
ax.grid(True, ls=':', alpha=0.3, axis='x')
ax.spines['top'].set_visible(False); ax.spines['right'].set_visible(False)

plt.tight_layout()
plt.savefig('figures/col-family-timeline.svg', format='svg', bbox_inches='tight', transparent=True)
