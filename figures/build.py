"""Regenerate the blog and paper figures from their sources.

Each blog generator lives in figures/src/<stem>.py (extracted verbatim from the
roam2/informatics org sources, with a deterministic RNG seed) and saves to a
relative ``figures/<stem>.svg``. We run it with cwd set to the figure's blog
directory, so the SVG lands in blogs/<blog>/figures/<stem>.svg.

Each paper figure is a TikZ file figures/papers/<stem>.tex, compiled with
pdflatex and rendered by pdftoppm to assets/img/publications/<stem>.png. A
script <stem>-motion.py beside it makes the figure's animation, <stem>.gif.

    python figures/build.py                 # rebuild every figure
    python figures/build.py ar-causal-masking col-family-timeline   # subset
    python figures/build.py iclr2027 iclr2027-weights                # subset

For authoring brand-new figures from scratch, see figures/figlib.py (a small
style + archetype helper); the generators here are the existing ones, kept
faithful to their original source.
"""

import os
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SRC = Path(__file__).resolve().parent / "src"
PAPERS = Path(__file__).resolve().parent / "papers"
PAPER_IMAGES = REPO / "assets" / "img" / "publications"
PAPER_DPI = 500  # a 139.7 mm figure comes out 2750 px wide

# generator stem -> blog directory (under blogs/) the SVG belongs to
FIGURES = {
    "ar-causal-masking": "autoregressive-models",
    "col-family-timeline": "constrained-optimization-learning",
}


def paper_figures():
    """Stems of the paper figures: TikZ drawings (.tex) and plot scripts
    (.py); a *-style.tex file is a shared preamble."""
    return sorted(p.stem for p in PAPERS.iterdir()
                  if p.suffix in (".tex", ".py") and not p.stem.endswith("-style"))


def write_webp(png):
    """The lossless .webp copy of a PNG, which the pages load in its place."""
    from PIL import Image
    with Image.open(png) as im:
        im.save(png.with_suffix(".webp"), lossless=True, quality=100, method=6, exact=True)


def build_paper(stem):
    """Make figures/papers/<stem> as a PDF, by pdflatex for a .tex and by
    running a .py with the PDF's path, and render it to its PNG; return an
    error text, or None when it worked."""
    if stem.endswith("-motion"):
        result = subprocess.run([sys.executable, f"{stem}.py", str(PAPER_IMAGES / f"{stem.removesuffix('-motion')}.gif")],
                                cwd=PAPERS, capture_output=True, text=True)
        return (result.stdout + result.stderr).strip()[-2000:] if result.returncode else None
    with tempfile.TemporaryDirectory() as tmp:
        pdf = str(Path(tmp) / f"{stem}.pdf")
        make = ([sys.executable, f"{stem}.py", pdf] if (PAPERS / f"{stem}.py").is_file() else
                ["pdflatex", "-interaction=nonstopmode", "-halt-on-error", "-output-directory", tmp, f"{stem}.tex"])
        for cmd in (
            make,
            ["pdftoppm", "-r", str(PAPER_DPI), "-png", "-singlefile", pdf, str(PAPER_IMAGES / stem)],
        ):
            result = subprocess.run(cmd, cwd=PAPERS, capture_output=True, text=True)
            if result.returncode != 0:
                return (result.stdout + result.stderr).strip()[-2000:]
    write_webp(PAPER_IMAGES / f"{stem}.png")
    return None


def main():
    selection = set(sys.argv[1:])
    env = {**os.environ, "MPLBACKEND": "Agg"}
    failures = 0
    for stem in paper_figures():
        if selection and stem not in selection:
            continue
        error = build_paper(stem)
        if error:
            failures += 1
            print(f"FAIL  {stem}\n{error}", file=sys.stderr)
        else:
            print(f"ok    assets/img/publications/{stem.removesuffix('-motion')}.{'gif' if stem.endswith('-motion') else 'png'}")
    for stem, blog in FIGURES.items():
        if selection and stem not in selection:
            continue
        script = SRC / f"{stem}.py"
        cwd = REPO / "blogs" / blog
        (cwd / "figures").mkdir(parents=True, exist_ok=True)
        result = subprocess.run(
            [sys.executable, str(script)], cwd=cwd, env=env,
            capture_output=True, text=True,
        )
        if result.returncode != 0:
            failures += 1
            print(f"FAIL  {stem}\n{result.stderr.strip()}", file=sys.stderr)
        else:
            print(f"ok    blogs/{blog}/figures/{stem}.svg")
    if failures:
        sys.exit(f"{failures} figure(s) failed")


if __name__ == "__main__":
    main()
