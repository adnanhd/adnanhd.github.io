"""The data that assets/js/widgets/vsj.js draws its benchmarks from.

Reads the two public datasets of the Blackbox paper that the VSJ paper uses
and writes two sprites to assets/img/widgets/:
    vsj-flags.png   the 100 country flags of globe_tsp, 20 x 40 pixels each
    vsj-digits.png  eight MNIST cells of each digit of mnist_matching, 22 x 22
Prints the JavaScript literal that vsj.js holds as EXAMPLE: the countries
with their capitals' positions, the weights of both Knapsacks and the
covariance of the synthetic Portfolio. Everything else is generated and solved in the widget.

    python figures/vsj_examples.py /data/datasets/globe_tsp /data/datasets/mnist_matching
"""

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "assets" / "img" / "widgets"
COPIES = 8  # cells per digit


def flags(folder):
    """The sprite of the flags, ten to a row; the countries and their capitals."""
    countries = np.load(folder / "40_countries_from_100" / "countries.npy", allow_pickle=True)
    sheet = Image.new("RGB", (400, 200))
    for i, (_, _, pixels) in enumerate(countries):
        sheet.paste(Image.fromarray(pixels[:, :, ::-1].copy()), (40 * (i % 10), 20 * (i // 10)))
    sheet.save(OUT / "vsj-flags.png", optimize=True)
    return [[name, round(float(lon), 2), round(float(lat), 2)] for name, (lon, lat), _ in countries]


def digits(folder):
    """The sprite of the digits: one row per digit, COPIES cells in it."""
    grids = folder / "24x24_mnist_nonunique_disjoint"
    board = np.load(grids / "test_board.npy")
    images = np.load(grids / "test_full_images.npy", mmap_mode="r")
    sheet, found = Image.new("L", (22 * COPIES, 220)), [0] * 10
    for k, r, c in np.ndindex(board.shape):
        digit = int(board[k, r, c])
        if found[digit] < COPIES:
            cell = np.array(images[k].reshape(528, 528)[22 * r:22 * r + 22, 22 * c:22 * c + 22], dtype=float)
            cell = 255 * (cell - cell.min()) / (cell.max() - cell.min())
            sheet.paste(Image.fromarray(cell.astype(np.uint8)), (22 * found[digit], 22 * digit))
            found[digit] += 1
        if min(found) == COPIES:
            break
    sheet.save(OUT / "vsj-digits.png", optimize=True)


def main(globe, matching):
    rng = np.random.default_rng(2027)
    countries = flags(Path(globe))
    digits(Path(matching))
    fractional = np.round(rng.uniform(3, 8, 48), 1)
    print(json.dumps({
        "countries": countries,
        "fknap": {"w": fractional.tolist()},
        "bknap": {"w": np.round(rng.uniform(1, 10, (5, 100)), 1).tolist()},
        "sport": {"load": np.round(rng.normal(0, 0.1, (50, 4)), 3).tolist(),
                  "own": np.round(rng.uniform(0.005, 0.02, 50), 4).tolist()},
    }, separators=(",", ":"), ensure_ascii=False))


if __name__ == "__main__":
    main(*sys.argv[1:])
