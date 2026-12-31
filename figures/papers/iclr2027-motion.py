"""The animation of iclr2027.tex, for the small image of the paper's card.

The drawing has a time of its own (see iclr2027.tex). A camera follows what
happens in it, as the whole figure is not readable at the size of a card: the
animation starts and ends on the complete figure.

usage: python iclr2027-motion.py OUT.gif
"""

import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
WIDTH, HEIGHT, BOTTOM = 139.7, 78.6, -24.6  # the figure, mm
SIZE = (400, 225)  # a card's image is 160 px wide, 240 on a phone
DPI = 300
FRAME_MS = 60
WHOLE = (69.85, 14.7, WIDTH)

# (frames, time at their end, camera at their end: centre and width in mm,
#  how long the last of them stays in ms)
CUTS = [
    (1, 999, WHOLE, 1500),
    (8, -0.1, (24, 40.6, 48), 0),
    (12, 12, (54, 40.6, 48), 0),
    (13, 25, (115.5, 40.6, 48), 250),
    (12, 37, (72, 40.6, 48), 0),
    (5, 42, (60.5, 33, 48), 600),
    (4, 43, (24, 1.2, 48), 0),
    (11, 54, (24, 1.2, 48), 500),
    (3, 56, (54.5, 1.2, 48), 0),
    (14, 70, (54.5, 1.2, 48), 500),
    (3, 72, (89.5, 1.2, 48), 0),
    (12, 84, (89.5, 1.2, 48), 500),
    (3, 86, (115.5, 1.2, 48), 0),
    (11, 97, (115.5, 1.2, 48), 500),
    (5, 98, (40, 40.6, 48), 0),
    (8, 106, (24, 40.6, 48), 300),
    (8, 109, WHOLE, 2000),
]


def timeline():
    """(time, camera, duration) of every frame."""
    out, time, camera = [], 999, WHOLE
    for frames, end, goal, stay in CUTS:
        start = -3 if end == -0.1 else time
        for i in range(1, frames + 1):
            u = i / frames
            ease = u * u * (3 - 2 * u)
            out.append((start + (end - start) * u, tuple(a + (b - a) * ease for a, b in zip(camera, goal)), FRAME_MS))
        out[-1] = (*out[-1][:2], FRAME_MS + stay)
        time, camera = end, goal
    return out


def main(target):
    frames = timeline()
    with tempfile.TemporaryDirectory() as tmp:
        times = ",".join(f"{t:.2f}" for t, _, _ in frames)
        subprocess.run(["pdflatex", "-interaction=nonstopmode", "-halt-on-error", "-output-directory", tmp, "-jobname", "motion",
                        rf"\def\frames{{{times}}}\input{{iclr2027.tex}}"], cwd=HERE, check=True, capture_output=True)
        subprocess.run(["pdftoppm", "-r", str(DPI), "-png", f"{tmp}/motion.pdf", f"{tmp}/page"], check=True)
        for i, (page, (_, (x, y, wide), _)) in enumerate(zip(sorted(Path(tmp).glob("page-*.png")), frames, strict=True)):
            image = Image.open(page).convert("RGB")
            mm, high = image.width / WIDTH, wide * SIZE[1] / SIZE[0]
            left = min(max(x - wide / 2, 0), WIDTH - wide)
            top = min(max(HEIGHT + BOTTOM - y - high / 2, 0), HEIGHT - high)
            image.resize(SIZE, Image.Resampling.LANCZOS, box=(left * mm, top * mm, (left + wide) * mm, (top + high) * mm)).save(f"{tmp}/view-{i:03}.png")
        (Path(tmp) / "views").write_text("".join(f"file view-{i:03}.png\nduration {d / 1000}\n" for i, (_, _, d) in enumerate(frames)))
        # one palette for all frames; a pixel that stays is left out of the next frame
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-i", f"{tmp}/views", "-fps_mode", "passthrough", "-final_delay", str(frames[-1][2] // 10),
                        "-vf", "split[a][b];[a]palettegen=max_colors=64:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle", "-loop", "0", target], check=True)


if __name__ == "__main__":
    main(sys.argv[1])
