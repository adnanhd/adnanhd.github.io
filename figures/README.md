# Figures

In-repo, reproducible generators for the figures of the blogs and of the
paper pages.

## Layout

- `src/<name>.py` -- one generator per blog figure (14 total), each extracted
  verbatim from its `~/org/roam2/informatics` org source and given a fixed RNG
  seed so re-runs don't churn. Each saves a relative `figures/<name>.svg`.
- `build.py` -- runs the generators with the right working directory so each
  SVG lands in `blogs/<blog>/figures/<name>.svg`. Holds the figure -> blog map.
- `figlib.py` -- a small style + archetype helper (`family_timeline`,
  `landscape`) for authoring *new* figures in the house style.
- `papers/<name>.tex` -- one TikZ file per figure of a paper page, compiled
  to `assets/img/publications/<name>.png` at 500 dpi. `papers/vsj-style.tex`
  is the preamble the VSJ figures share (fonts, colours, line styles); every
  figure is 139.7 mm wide so the text has one size across a page.
- `papers/<name>-motion.py` -- the same figure as an animation, written to
  `assets/img/publications/<name>.gif` for the card on the home page.

## Usage

```bash
pip install matplotlib                          # blog figures
# paper figures need pdflatex (TikZ) and pdftoppm (poppler)
python figures/build.py                         # rebuild every figure
python figures/build.py col-family-timeline     # rebuild a subset
python figures/build.py iclr2027                # one paper figure
python figures/build.py iclr2027-motion         # its animation (needs ffmpeg)
```

Each generated SVG matches its committed counterpart (same source); a re-render
differs only in matplotlib's per-run element IDs / timestamp.

## The blog figures

| figure | blog | kind |
|---|---|---|
| ar-causal-masking | autoregressive-models | custom |
| col-family-timeline | constrained-optimization-learning | timeline |

## Adding a new figure

1. Write `src/<name>.py` (a plain Matplotlib script saving `figures/<name>.svg`;
   use `figlib.py` for the timeline/landscape archetypes if it fits).
2. Add `"<name>": "<blog-dir>"` to `FIGURES` in `build.py`.
3. `python figures/build.py <name>`.

> Kept separate from the site build (`python -m builder`), which does not need
> Matplotlib. The pre-commit hook does not regenerate figures.
