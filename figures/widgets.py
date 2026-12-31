"""The static image and the animation of each interactive figure.

A script assets/js/widgets/<script>.js registers one widget or several
(<script>.<variant>). This renders each in a headless browser: the state it
starts from, as assets/img/widgets/<name>.png, which a page shows where no
script runs, and the states of its frames(), if it has any, as
assets/img/widgets/<name>.gif.

    python figures/widgets.py                 # every script
    python figures/widgets.py vsj-jacobian    # subset
"""

import math
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parent.parent
WIDGETS = REPO / "assets" / "js" / "widgets"
OUT = REPO / "assets" / "img" / "widgets"
COLUMNS = 8  # frames per row of the captured sheet
MARGIN = 160  # px of window around the captured sheet
FRAME_MS = 90
COLOURS = 64

PAGE = """<!doctype html><meta charset="utf-8"><title>pending</title>
<link rel="stylesheet" href="{repo}/assets/css/style.css">
<link rel="stylesheet" href="{repo}/assets/css/widget.css">
<style>
html, body {{ margin: 0; background: #fff; }}
#sheet {{ display: grid; grid-template-columns: repeat({columns}, {width}px); }}
#sheet > div {{ height: {height}px; overflow: hidden; background: #fff; }}
</style>
<div id="sheet"></div>
<script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml.js"></script>
<script src="{repo}/assets/js/widget.js"></script>
<script src="{repo}/assets/js/widgets/{script}.js"></script>
<script>
var name = "{name}" || Widget.names()[0];
var states = {animated} ? Widget.frames(name) : [{{}}];
MathJax.startup.promise.then(function () {{
states.forEach(function (state) {{
  var cell = document.createElement("div");
  document.getElementById("sheet").appendChild(cell);
  Widget.still(cell, name, state);
}});
document.title = Widget.names().join(" ") + " | " + states.length + " " + Widget.size(name).join(" ");
}});
</script>"""


def browser():
    for name in ("google-chrome-stable", "google-chrome", "chromium", "chromium-browser"):
        if shutil.which(name):
            return name
    sys.exit("no Chrome or Chromium to render the widgets with")


def chrome(*args):
    return subprocess.run([browser(), "--headless=new", "--disable-gpu", "--hide-scrollbars", "--virtual-time-budget=15000", *args],
                          check=True, capture_output=True, text=True, timeout=180).stdout


def render(script):
    """The image, and the animation if it has one, of every widget that
    assets/js/widgets/<script>.js registers."""
    done = []
    with tempfile.TemporaryDirectory() as tmp:
        page, shot = Path(tmp) / "page.html", Path(tmp) / "shot.png"

        def write(name, animated, columns, width, height):
            page.write_text(PAGE.format(repo=REPO.as_uri(), script=script, name=name, width=width, columns=columns,
                                        height=height, animated="true" if animated else "false"))

        def title():
            said = re.search(r"<title>(.*?) \| (\d+) (\d+) (\d+)</title>", chrome("--dump-dom", page.as_uri()))
            return said.group(1).split(), *map(int, said.groups()[1:])

        def shoot(wide, high, *args):
            # the window is larger than the sheet, which a scrollbar would cut
            chrome(*args, f"--window-size={wide + MARGIN},{high + MARGIN}", f"--screenshot={shot}", page.as_uri())

        write("", False, 1, 10, 10)
        names = title()[0]
        OUT.mkdir(parents=True, exist_ok=True)
        for name in names:
            write(name, True, COLUMNS, 10, 10)
            _, count, width, height = title()

            # the starting state, at twice the size
            write(name, False, 1, width, height)
            shoot(width, height, "--force-device-scale-factor=2")
            Image.open(shot).convert("RGB").crop((0, 0, 2 * width, 2 * height)).save(OUT / f"{name}.png", optimize=True)
            done.append((name, count))
            if count < 2:
                continue

            # every frame on one sheet, with one palette
            rows = math.ceil(count / COLUMNS)
            write(name, True, COLUMNS, width, height)
            shoot(width * COLUMNS, height * rows)
            sheet = Image.open(shot).convert("RGB").crop((0, 0, width * COLUMNS, height * rows))
            sheet = sheet.quantize(colors=COLOURS, method=Image.Quantize.MEDIANCUT)
            frames = [sheet.crop((width * (i % COLUMNS), height * (i // COLUMNS),
                                  width * (i % COLUMNS + 1), height * (i // COLUMNS + 1))) for i in range(count)]
            frames[0].save(OUT / f"{name}.gif", save_all=True, append_images=frames[1:], duration=FRAME_MS, loop=0)
    return done


def main(scripts):
    scripts = scripts or sorted(p.stem for p in WIDGETS.glob("*.js"))
    for script in scripts:
        if not (WIDGETS / f"{script}.js").exists():
            sys.exit(f"no widget script {script}")
        for name, count in render(script):
            print(f"ok    {name}: {count} frames")


if __name__ == "__main__":
    main(sys.argv[1:])
