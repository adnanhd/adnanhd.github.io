"""The land outlines that assets/js/widgets/vsj.js draws under the capitals.

Reads Natural Earth's 1:110m land polygons (ne_110m_land.geojson, public
domain, github.com/nvkelso/natural-earth-vector), drops Antarctica and the
smallest islands, thins the outlines and prints the JavaScript literal that
vsj.js holds as LAND: one list per outline, longitude and latitude in turn.

    python figures/world_land.py ne_110m_land.geojson
"""

import json
import math
import sys

THIN = 0.5  # degrees an outline may move
SMALLEST = 4.0  # square degrees
SEAM = -169.0  # the map's left edge, in the Bering Strait


def thin(points, tolerance):
    """Douglas-Peucker: the fewest points within `tolerance` of the line."""
    if len(points) < 3:
        return points
    (x0, y0), (x1, y1) = points[0], points[-1]
    span = math.hypot(x1 - x0, y1 - y0)
    far, at = 0.0, 0
    for i, (x, y) in enumerate(points[1:-1], 1):
        off = abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / span if span else math.hypot(x - x0, y - y0)
        if off > far:
            far, at = off, i
    if far <= tolerance:
        return [points[0], points[-1]]
    return thin(points[:at + 1], tolerance)[:-1] + thin(points[at:], tolerance)


def area(ring):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:]))) / 2


def main(path):
    out = []
    with open(path) as f:
        features = json.load(f)["features"]
    for feature in features:
        ring = [tuple(p[:2]) for p in feature["geometry"]["coordinates"][0]]
        if max(y for _, y in ring) < -60 or area(ring) < SMALLEST:
            continue
        if max(x for x, _ in ring) < SEAM:
            ring = [(x + 360, y) for x, y in ring]
        half = len(ring) // 2
        kept = thin(ring[:half + 1], THIN)[:-1] + thin(ring[half:], THIN)[:-1]
        out.append([round(v, 1) for p in kept for v in p])
    print(json.dumps(out, separators=(",", ":")))


if __name__ == "__main__":
    main(sys.argv[1])
