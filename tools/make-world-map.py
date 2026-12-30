#!/usr/bin/env python3
"""Builds map/world.js for the Find on Map category from Natural Earth (public domain): the map, the countries and the cities.

Usage: python3 tools/make-world-map.py [folder with the four .geojson files]
Without a folder the files are downloaded from the natural-earth-vector repo.
"""
import json
import math
import sys
import tempfile
import urllib.request
from pathlib import Path

SOURCE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
FILES = ("ne_110m_land", "ne_110m_admin_0_countries", "ne_50m_admin_0_countries", "ne_50m_populated_places")
OUT = Path(__file__).resolve().parent.parent / "map" / "world.js"

# Equal Earth, an equal-area projection, finds the countries' centres

A1, A2, A3, A4 = 1.340264, -0.081106, 0.000893, 0.003796
M = math.sqrt(3) / 2
X_MAX = 2 * math.sqrt(3) * math.pi / (3 * A1)
Y_MAX = A4 * (math.pi / 3) ** 9 + A3 * (math.pi / 3) ** 7 + A2 * (math.pi / 3) ** 3 + A1 * (math.pi / 3)
W = 1000
SCALE = W / (2 * X_MAX)
# The map is drawn in the Mercator projection from LAT_MAX down to LAT_MIN, without Antarctica
LAT_MAX, LAT_MIN = 84, -58
M_SCALE = W / (2 * math.pi)
M_TOP = math.log(math.tan(math.pi / 4 + math.radians(LAT_MAX) / 2))
H = round((M_TOP - math.log(math.tan(math.pi / 4 + math.radians(LAT_MIN) / 2))) * M_SCALE)
# Islands and pieces smaller than this share of a country's largest one don't move its centre
MAIN_SHARE = 0.25

# Names people use that Natural Earth doesn't list
EXTRA = {"USA": ["USA", "US", "U.S.A.", "America", "United States", "the States", "ΗΠΑ", "Ηνωμένες Πολιτείες", "Αμερική"],
         "GBR": ["UK", "Britain", "Great Britain", "England", "Scotland", "Wales", "Ηνωμένο Βασίλειο", "Βρετανία", "Αγγλία", "Σκωτία"], "CHN": ["Κίνα"],
         "NLD": ["Holland"], "CZE": ["Czechia", "Czech Republic"], "CIV": ["Ivory Coast"], "PRK": ["North Korea"], "KOR": ["South Korea", "Korea", "Νότια Κορέα", "Κορέα"],
         "RUS": ["Russian Federation"], "COD": ["DR Congo", "DRC", "Congo-Kinshasa"], "COG": ["Congo-Brazzaville"], "MMR": ["Burma"],
         "SWZ": ["Swaziland"], "MKD": ["Macedonia"], "TUR": ["Turkiye", "Türkiye"], "VAT": ["Vatican", "Vatican City"], "CPV": ["Cape Verde"]}


def project(lon, lat):
    lam, phi = math.radians(lon), math.radians(lat)
    t = math.asin(M * math.sin(phi))
    t2, t6 = t * t, t ** 6
    x = lam * math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)))
    y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))
    return W / 2 + x * SCALE, H / 2 - y * SCALE


def unproject(x, y):
    """Equal Earth map units back to (lon, lat)."""
    px, py = (x - W / 2) / SCALE, (H / 2 - y) / SCALE
    t = py
    for _ in range(12):
        t2, t6 = t * t, t ** 6
        t -= (t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)) - py) / (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))
    t2, t6 = t * t, t ** 6
    lon = M * px * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2)) / math.cos(t)
    return math.degrees(lon), math.degrees(math.asin(math.sin(t) / M))


def inside(lon, lat, ring):
    hit = False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        if (y1 > lat) != (y2 > lat) and lon < x1 + (lat - y1) * (x2 - x1) / (y2 - y1):
            hit = not hit
    return hit


def centre(g):
    """The middle of a country's main land, measured on the equal-area map; None when it falls outside a one-piece country."""
    rings = [g["coordinates"][0]] if g["type"] == "Polygon" else [p[0] for p in g["coordinates"]]
    parts = []
    for ring in rings:
        pts = [project(lon, lat) for lon, lat in ring]
        a = cx = cy = 0.0
        for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
            k = x1 * y2 - x2 * y1
            a += k; cx += (x1 + x2) * k; cy += (y1 + y2) * k
        if a:
            parts.append((abs(a) / 2, cx / (3 * a), cy / (3 * a)))
    if not parts:
        return None
    big = max(p[0] for p in parts)
    main = [p for p in parts if p[0] >= big * MAIN_SHARE]
    total = sum(p[0] for p in main)
    lon, lat = unproject(sum(p[0] * p[1] for p in main) / total, sum(p[0] * p[2] for p in main) / total)
    # An island country's middle may be sea; one land mass needs its middle on land
    return (lon, lat) if len(main) > 1 or any(inside(lon, lat, r) for r in rings) else None


def mercator(lon, lat):
    lat = max(LAT_MIN, min(LAT_MAX, lat))
    return W / 2 + math.radians(lon) * M_SCALE, (M_TOP - math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))) * M_SCALE


def ring_path(ring):
    pts = [mercator(lon, lat) for lon, lat in ring]
    out, last = [], None
    for x, y in pts:
        cmd = "M" if last is None or abs(x - last[0]) > W / 2 else "L"
        p = f"{x:.1f} {y:.1f}"
        if cmd == "L" and out and out[-1].endswith(p):
            continue
        out.append(cmd + p)
        last = (x, y)
    return "".join(out) + "Z"


def geom_path(g):
    polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
    polys = [p for p in polys if max(lat for _, lat in p[0]) > LAT_MIN]
    return "".join(ring_path(r) for poly in polys for r in poly)


# The city names kept for finding a city: its own, plain-letter and English names, and a few languages the quiz is played in
CITY_NAMES = ("NAMEASCII", "NAME_EN", "NAME_EL", "NAME_DE", "NAME_FR", "NAME_ES", "NAME_IT", "NAME_NL", "NAME_PT")


def aliases(p, a3):
    keys = ["NAME_LONG", "ADMIN", "FORMAL_EN", "NAME_EN", "NAME_SORT"] + sorted(k for k in p if k.startswith("NAME_") and len(k) in (7, 8))
    names = [p.get(k) for k in keys] + EXTRA.get(a3, [])
    seen, out = {p["NAME"].lower()}, []
    for n in names:
        if isinstance(n, str) and n.strip() and n != "-99" and n.lower() not in seen:
            seen.add(n.lower())
            out.append(n.strip())
    return out


def main():
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.mkdtemp())
    for f in FILES:
        if not (folder / f"{f}.geojson").exists():
            urllib.request.urlretrieve(SOURCE + f + ".geojson", folder / f"{f}.geojson")
    load = lambda f: json.loads((folder / f"{f}.geojson").read_text(encoding="utf-8"))["features"]
    land = "".join(geom_path(f["geometry"]) for f in load("ne_110m_land"))
    shapes = {f["properties"]["ADM0_A3"]: geom_path(f["geometry"]) for f in load("ne_110m_admin_0_countries")}
    countries = []
    for f in sorted(load("ne_50m_admin_0_countries"), key=lambda f: f["properties"]["NAME"]):
        p = f["properties"]
        if p["ADM0_A3"] == "ATA":
            continue
        a3 = p["ADM0_A3"]
        lon, lat = centre(f["geometry"]) or (p["LABEL_X"], p["LABEL_Y"])
        countries.append({"n": p["NAME"], "al": aliases(p, a3), "lat": round(lat, 2), "lon": round(lon, 2), "d": shapes.get(a3)})
    # Cities, biggest first, only for finding a pin by name; the map never draws them
    cities = []
    for f in sorted(load("ne_50m_populated_places"), key=lambda f: -(f["properties"].get("POP_MAX") or 0)):
        p = f["properties"]
        names = [p.get(k) for k in CITY_NAMES] + [f"{p['NAME']} {p.get('ADM0NAME') or ''}".strip()]
        al = list(dict.fromkeys(n.strip() for n in names if isinstance(n, str) and n.strip() and n.strip().lower() != p["NAME"].lower()))
        cities.append({"n": p["NAME"], "al": al, "c": p.get("ADM0NAME") or "", "lat": round(p["LATITUDE"], 2), "lon": round(p["LONGITUDE"], 2)})
    data = {"W": W, "H": H, "land": land, "countries": countries, "cities": cities}
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text("// World map for Find on Map, made from Natural Earth (public domain, naturalearthdata.com) by tools/make-world-map.py\n"
                   "// Mercator projection from " + f"{LAT_MAX}° N to {-LAT_MIN}° S; paths in a {W} x {H}" + " box\n"
                   "window.WORLD_MAP = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{OUT}: {OUT.stat().st_size // 1024} KB, {len(countries)} countries, {sum(1 for c in countries if not c['d'])} without a shape, {len(cities)} cities")


if __name__ == "__main__":
    main()
