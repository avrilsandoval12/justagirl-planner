"""Draws the cover textures in public/img as plain SVG. Original artwork, no photos.

Run from the repository root:  python scripts/textures.py
"""
import math
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public" / "img"
W, H = 480, 360


def save(name, background, body, defs=""):
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" '
        f'width="{W}" height="{H}" preserveAspectRatio="xMidYMid slice">'
        f'{"<defs>" + defs + "</defs>" if defs else ""}'
        f'<rect width="{W}" height="{H}" fill="{background}"/>{body}</svg>'
    )
    (OUT / f"{name}.svg").write_text(svg, encoding="utf8")
    print(f"{name}.svg  {len(svg) / 1024:.1f} KB")


def blob(rnd, x, y, r, wobble=0.25, points=9, start=0.0, sweep=math.tau):
    """A soft closed shape (or an open arc when sweep < tau) through jittered points."""
    pts = []
    for i in range(points):
        a = start + sweep * i / (points if sweep >= math.tau else points - 1)
        k = r * (1 + rnd.uniform(-wobble, wobble))
        pts.append((x + math.cos(a) * k * 1.15, y + math.sin(a) * k * 0.9))
    return pts


def smooth(pts, closed=True):
    n = len(pts)
    mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    if closed:
        s = mid(pts[-1], pts[0])
        d = f"M{s[0]:.0f} {s[1]:.0f}"
        for i in range(n):
            m = mid(pts[i], pts[(i + 1) % n])
            d += f"Q{pts[i][0]:.0f} {pts[i][1]:.0f} {m[0]:.0f} {m[1]:.0f}"
        return d + "Z"
    d = f"M{pts[0][0]:.0f} {pts[0][1]:.0f}"
    for i in range(1, n - 1):
        m = mid(pts[i], pts[i + 1])
        d += f"Q{pts[i][0]:.0f} {pts[i][1]:.0f} {m[0]:.0f} {m[1]:.0f}"
    return d + f"L{pts[-1][0]:.0f} {pts[-1][1]:.0f}"


def scatter(rnd, gap, tries=6000, margin=20):
    """Evenly spread points: each new one keeps its distance from the others."""
    pts = []
    for _ in range(tries):
        p = (rnd.uniform(-margin, W + margin), rnd.uniform(-margin, H + margin))
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > gap**2 for q in pts):
            pts.append(p)
    return pts


def rosettes(seed, background, spot, centre, gap=44):
    rnd = random.Random(seed)
    arcs, fills, dots = "", "", ""
    for x, y in scatter(rnd, gap):
        r = rnd.uniform(gap * 0.27, gap * 0.36)
        fills += smooth(blob(rnd, x, y, r * 0.85))
        turn = rnd.uniform(0, math.tau)
        for _ in range(rnd.choice((2, 3, 3))):
            sweep = rnd.uniform(1.0, 1.7)
            arcs += smooth(blob(rnd, x, y, r, 0.12, 5, turn, sweep), closed=False)
            turn += sweep + rnd.uniform(0.35, 0.7)
        a = rnd.uniform(0, math.tau)
        dots += smooth(blob(rnd, x + math.cos(a) * gap * 0.55, y + math.sin(a) * gap * 0.5, rnd.uniform(2, 4), 0.3, 6))
    return background, (
        f'<path d="{fills}" fill="{centre}"/>'
        f'<path d="{arcs}" fill="none" stroke="{spot}" stroke-width="8.5" stroke-linecap="round"/>'
        f'<path d="{dots}" fill="{spot}"/>'
    )


def leopard():
    save("leopard", *rosettes(7, "#eba6b8", "#2b0e18", "#d4839a"))


def safari():
    save("safari", *rosettes(21, "#a8487a", "#3a0f28", "#c9689a", gap=34))


def fur():
    rnd = random.Random(3)
    layers = ""
    for colour, width in (("#b85f79", 3), ("#e79db0", 2.4), ("#f3bccb", 1.6), ("#fbdbe3", 1)):
        d = ""
        for _ in range(420):
            x, y = rnd.uniform(-30, W), rnd.uniform(-30, H)
            a = 0.9 + 0.7 * math.sin(x / 95) + 0.6 * math.cos(y / 80) + rnd.uniform(-0.18, 0.18)
            n = rnd.uniform(26, 52)
            bend = rnd.uniform(-9, 9)
            ex, ey = math.cos(a) * n, math.sin(a) * n
            d += f"M{x:.0f} {y:.0f}q{ex / 2 - bend:.0f} {ey / 2 + bend:.0f} {ex:.0f} {ey:.0f}"
        layers += f'<path d="{d}" fill="none" stroke="{colour}" stroke-width="{width}" stroke-linecap="round" opacity=".85"/>'
    save("fur", "#dc8ba1", layers)


def flower(x, y, r, petals, fill, heart, turn=0.0):
    d = ""
    for i in range(petals):
        a = turn + math.tau * i / petals
        s = math.tau / petals * 0.62
        d += (
            f"M{x:.0f} {y:.0f}C{x + math.cos(a - s) * r:.0f} {y + math.sin(a - s) * r:.0f} "
            f"{x + math.cos(a - s * 0.4) * r * 1.25:.0f} {y + math.sin(a - s * 0.4) * r * 1.25:.0f} "
            f"{x + math.cos(a) * r:.0f} {y + math.sin(a) * r:.0f}"
            f"C{x + math.cos(a + s * 0.4) * r * 1.25:.0f} {y + math.sin(a + s * 0.4) * r * 1.25:.0f} "
            f"{x + math.cos(a + s) * r:.0f} {y + math.sin(a + s) * r:.0f} {x:.0f} {y:.0f}"
        )
    return f'<path d="{d}" fill="{fill}"/><circle cx="{x:.0f}" cy="{y:.0f}" r="{r * 0.2:.1f}" fill="{heart}"/>'


def blossoms():
    rnd = random.Random(12)
    body = ""
    for x, y in scatter(rnd, 15, 5000):
        body += f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.uniform(1.6, 3.4):.1f}" fill="{rnd.choice(("#f6cfd8", "#e6a3b4", "#fbe6ea"))}"/>'
    for x, y in scatter(rnd, 58):
        body += flower(x, y, rnd.uniform(24, 36), rnd.choice((5, 6, 8)), rnd.choice(("#f3b6c5", "#d9809a", "#fbdde4", "#c25f80")), "#7a2b46", rnd.uniform(0, 6))
    save("blossoms", "#7f3350", body)


def lace():
    rnd = random.Random(5)
    net = '<pattern id="n" width="9" height="15.6" patternUnits="userSpaceOnUse"><path d="M4.500 0L9 2.600V7.800L4.500 10.400L0 7.800V2.600ZM4.500 10.400V15.600" fill="none" stroke="#8b4c5f" stroke-width=".8" opacity=".55"/></pattern>'
    body = f'<rect width="{W}" height="{H}" fill="url(#n)"/>'
    vines, leaves = "", ""
    for k in range(5):
        y0 = 40 + k * 78
        pts = [(x, y0 + math.sin(x / 62 + k * 1.7) * 26) for x in range(-20, W + 41, 30)]
        vines += smooth(pts, closed=False)
        for x, y in pts[1:-1]:
            side = rnd.choice((-1, 1))
            a = side * rnd.uniform(0.7, 1.3)
            n = rnd.uniform(17, 26)
            ex, ey = x + math.cos(a) * n, y + math.sin(a) * n
            nx, ny = -math.sin(a) * 7, math.cos(a) * 7
            leaves += f"M{x:.0f} {y:.0f}Q{(x + ex) / 2 + nx:.0f} {(y + ey) / 2 + ny:.0f} {ex:.0f} {ey:.0f}Q{(x + ex) / 2 - nx:.0f} {(y + ey) / 2 - ny:.0f} {x:.0f} {y:.0f}"
    body += f'<path d="{vines}" fill="none" stroke="#7a2f47" stroke-width="2.4"/><path d="{leaves}" fill="#96465f" stroke="#7a2f47"/>'
    for k in range(5):
        for x in range(30 + (k % 2) * 62, W + 30, 124):
            y = 40 + k * 78 + math.sin(x / 62 + k * 1.7) * 26
            body += f'<g stroke="#6b2239" stroke-width="1.4">{flower(x, y, 25, 6, "#a4536d", "#e6bcc5", k)}</g>'
    save("lace", "#d9b3bc", body)


def petals():
    rnd = random.Random(9)
    defs = "".join(
        f'<linearGradient id="g{i}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
        for i, (a, b) in enumerate((("#c98a9b", "#7a3049"), ("#b56b81", "#5c1c33"), ("#dba6b3", "#96465f")))
    )
    cx, cy = 175, 235
    body = ""
    for ring, (reach, wide, count) in enumerate(((430, 150, 7), (330, 118, 6), (215, 82, 5))):
        for i in range(count):
            a = math.tau * i / count + ring * 0.45
            tip = (cx + math.cos(a) * reach, cy + math.sin(a) * reach)
            nx, ny = -math.sin(a) * wide, math.cos(a) * wide
            mx, my = cx + math.cos(a) * reach * 0.6, cy + math.sin(a) * reach * 0.6
            body += (
                f'<path d="M{cx} {cy}C{mx + nx:.0f} {my + ny:.0f} {tip[0] + nx * 0.4:.0f} {tip[1] + ny * 0.4:.0f} {tip[0]:.0f} {tip[1]:.0f}'
                f'C{tip[0] - nx * 0.4:.0f} {tip[1] - ny * 0.4:.0f} {mx - nx:.0f} {my - ny:.0f} {cx} {cy}Z" fill="url(#g{(i + ring) % 3})" stroke="#4a1628" stroke-opacity=".35"/>'
                f'<path d="M{cx} {cy}L{tip[0]:.0f} {tip[1]:.0f}" stroke="#4a1628" stroke-opacity=".3" stroke-width="2"/>'
            )
            for _ in range(9):
                t, s = rnd.uniform(0.22, 0.62), rnd.uniform(-0.32, 0.32)
                body += f'<circle cx="{cx + math.cos(a) * reach * t + nx * s:.0f}" cy="{cy + math.sin(a) * reach * t + ny * s:.0f}" r="{rnd.uniform(1.8, 3.6):.1f}" fill="#36101f"/>'
    for i in range(6):
        a = math.tau * i / 6 + 0.3
        x, y = cx + math.cos(a) * 62, cy + math.sin(a) * 62
        body += f'<path d="M{cx} {cy}L{x:.0f} {y:.0f}" stroke="#f0c9d2" stroke-width="3"/><circle cx="{x:.0f}" cy="{y:.0f}" r="7" fill="#c9a27e"/>'
    save("petals", "#4a1628", body, defs)


def vinyl():
    _, spots = rosettes(4, "", "#1c0a10", "#8a5a3c", gap=38)
    defs = '<clipPath id="d"><circle cx="205" cy="180" r="146"/></clipPath>'
    grooves = "".join(f'<circle cx="205" cy="180" r="{r}"/>' for r in range(72, 146, 9))
    body = (
        '<rect x="14" y="10" width="452" height="340" rx="20" fill="#f3c9d8"/>'
        '<circle cx="205" cy="180" r="156" fill="#fbe6ee" stroke="#cf8da3" stroke-width="3"/>'
        f'<g clip-path="url(#d)"><rect width="{W}" height="{H}" fill="#c08a5e"/>{spots}</g>'
        f'<g fill="none" stroke="#1c0a10" stroke-opacity=".28">{grooves}</g>'
        '<circle cx="205" cy="180" r="52" fill="#4a1628"/><circle cx="205" cy="180" r="8" fill="#f3c9d8"/>'
        '<path d="M418 74L396 206L318 262" fill="none" stroke="#2b0e18" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>'
        '<circle cx="418" cy="74" r="25" fill="#2b0e18"/><circle cx="418" cy="74" r="10" fill="#7d4a5a"/>'
        '<path d="M328 246L304 268L315 280L340 260Z" fill="#2b0e18"/><circle cx="420" cy="306" r="13" fill="#b83e63"/>'
    )
    save("vinyl", "#e3b0c6", body, defs)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for draw in (leopard, safari, fur, blossoms, lace, petals, vinyl):
        draw()
