"""Japan, Himalaya, Alps, Iceland. Fronts face -z. Bake and pack: scenery_lib.py."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scenery_lib import *
BLK = '#17191c'
VER, STONE_, WD, WDK = '#d8391c', '#b3aea4', '#8a5f3e', '#4a3326'

def shide(x, y, z, s=1.):
    """Folded paper streamer."""
    o = []; w, h = .11 * s, .15 * s
    for i in range(4): cx = x + (i % 2) * .055 * s - .02; yy = y - i * h * .86; o.append(Part([(cx - w/2, yy, z + .01 * i), (cx + w/2, yy, z + .01 * i), (cx + w/2 + .02 * s, yy - h, z + .02 + .01 * i), (cx - w/2 + .02 * s, yy - h, z + .02 + .01 * i)], [(0, 1, 2, 3), (3, 2, 1, 0)], '#fbfaf5', MATTE))
    return o
def straw_rope(P, r, tw=9, sides=6, col='#cdb274'):
    """Two twisted strands."""
    out = []; P = [np.array(p, float) for p in P]; L = sum(np.linalg.norm(b - a) for a, b in zip(P, P[1:])); n = len(P); rr = [r * .62] * n if np.isscalar(r) else [q * .62 for q in r]
    for k in (0, 1):
        Q = []
        for i, p in enumerate(P): a = 2 * pi * tw * i / (n - 1) + k * pi; Q.append(p + V(0, cos(a), sin(a)) * rr[i] * .72)
        out.append(tube(Q, rr, sides, col if k else '#b99a5a', MATTE, True, 80))
    return out
def torii():
    m = Model('torii'); X = 3.6
    m.both(tube([(X + .12, -.9, 0), (X + .10, .05, 0), (X, 6.15, 0)], [.36, .35, .29], 18, VER, ENAMEL), lathe([(.375, -.9), (.375, .62), (.35, .66)], 18, BLK, ENAMEL, (X + .09, 0, 0)), cyl(.62, .55, 18, STONE_, CONCRETE, (X + .1, -.35, 0), .05), cyl(.40, .14, 18, VER, ENAMEL, (X, 6.05, 0), .03))
    m.add(bx(-4.75, 4.75, 4.82, 5.24, -.13, .13, VER, ENAMEL, .012)); m.both(bx(X - .52, X - .30, 5.24, 5.36, -.10, .10, VER, ENAMEL), bx(X + .30, X + .52, 5.24, 5.36, -.10, .10, VER, ENAMEL)); m.add(bx(-.2, .2, 5.24, 6.2, -.12, .12, VER, ENAMEL))
    for s in (-1, 1): m.add(bx(-.42, .42, 5.18, 6.06, *sorted((s * .16, s * .24)), '#2a211b', WOODY), bx(-.34, .34, 5.26, 5.98, *sorted((s * .235, s * .255)), '#b98a34', FOIL))
    # shimaki and kasagi sweep up at the ends
    up = lambda x: .40 * (abs(x) / 5.3) ** 2.6
    def beam(w, y0, y1, d0, d1, col, cls, n=22): return loft([[(x, y0 + up(x), -d0), (x, y0 + up(x), d0), (x, y1 + up(x), d1), (x, y1 + up(x), -d1)][::-1] for x in np.linspace(-w, w, n + 1)], col, cls, True, True, 25)
    m.add(beam(4.95, 6.18, 6.50, .24, .26, VER, ENAMEL), beam(5.25, 6.50, 6.84, .34, .38, VER, ENAMEL), beam(5.36, 6.84, 6.97, .44, .40, BLK, ENAMEL)); v, f = [], []; xs = np.linspace(-5.3, 5.3, 23)
    for x in xs:
        for j in range(6): t = j / 5 * 2 - 1; e = max(0, 1 - max(abs(t), abs(x) / 5.32) ** 6) ** .5; v.append((x, 6.95 + up(x) + .24 * e * (1 + .15 * sin(x * 2.2)), t * .46))
    for i in range(22):
        for j in range(5): a = i * 6 + j; f.append((a, a + 1, a + 7, a + 6))
    m.add(Part(v, f, SN, SNOW, 180)); m.add(pillow((-4.75, 5.24, .13), (-.25, 5.24, .13), (-.25, 5.24, -.13), (-4.75, 5.24, -.13), .10, 8, 3, 3, lip=.01), pillow((.25, 5.24, .13), (4.75, 5.24, .13), (4.75, 5.24, -.13), (.25, 5.24, -.13), .10, 8, 3, 4, lip=.01))
    n = 40; P = [(-3.45 + 6.9 * i / n, 4.55 - .42 * (1 - (2 * i / n - 1) ** 2), -.02) for i in range(n + 1)]; m.add(straw_rope(P, [.055 + .10 * (1 - (2 * i / n - 1) ** 2) for i in range(n + 1)], 11))
    for x in (-2.1, -.7, .7, 2.1): y = 4.55 - .42 * (1 - (x / 3.45) ** 2) - .10; m.add(shide(x, y, -.05, 1.35))
    for x in (-1.4, 0, 1.4): y = 4.55 - .42 * (1 - (x / 3.45) ** 2) - .1; m.add(lathe([(.10, -.42), (.075, -.2), (.03, 0)], 8, '#cdb274', MATTE, (x, y, -.02), 60))
    m.both(lathe([(1.5, -.35), (.95, .12), (.6, .26), (.36, .34)], 14, SN, SNOW, (X + .1, 0, 0), 180)); return m
def stone_lantern():
    m = Model('stoneLantern'); C = '#a8a49b'; h6 = dict(angle=25)
    m.add(lathe([(.52, -.5), (.52, .10), (.44, .16)], 6, C, CONCRETE, **h6), lathe([(.40, .14), (.42, .22), (.34, .30), (.20, .34)], 12, C, CONCRETE, angle=40), lathe([(.165, .32), (.15, .60), (.145, .74), (.19, .78), (.19, .84), (.145, .88), (.145, 1.10), (.165, 1.26)], 12, C, CONCRETE, angle=35), lathe([(.16, 1.24), (.26, 1.32), (.37, 1.38), (.38, 1.47), (.30, 1.49), (0, 1.49)], 6, C, CONCRETE, **h6))
    for i in range(6):
        a = i * pi / 3; m.add(bar((.245 * cos(a), 1.48, .245 * sin(a)), (.245 * cos(a), 1.86, .245 * sin(a)), .075, .075, C, CONCRETE, (cos(a), 0, sin(a)))); b = a + pi / 6; n = V(cos(b), 0, sin(b)); u = V(-sin(b), 0, cos(b)); m.add(rect(n * .185 + V(0, 1.67, 0), -u * .10, (0, .17, 0), '#ffc27a', GLOW)); m.add(bar(n * .20 + V(0, 1.50, 0), n * .20 + V(0, 1.84, 0), .02, .02, C, CONCRETE, n), bar(n * .20 - u * .1 + V(0, 1.67, 0), n * .20 + u * .1 + V(0, 1.67, 0), .02, .02, C, CONCRETE))
    m.add(lathe([(.27, 1.84), (.27, 1.90), (0, 1.90)], 6, C, CONCRETE, **h6)); R = []
    for r, y, c in ((.50, 1.90, .07), (.52, 1.955, .075), (.36, 2.02, .02), (.20, 2.11, 0), (.10, 2.17, 0)): R.append([(r * k * cos(a), y + d, r * k * sin(a)) for i in range(6) for a, k, d in ((i * pi / 3, 1, c), (i * pi / 3 + pi / 6, .90, 0))][::-1])
    m.add(loft(R, C, CONCRETE, True, False, 30), lathe([(.07, 2.15), (.12, 2.19), (.10, 2.22), (.05, 2.24), (.09, 2.29), (.085, 2.35), (.03, 2.42), (0, 2.45)], 10, C, CONCRETE, angle=50))
    m.add(loft([[(r * cos(a), y + d, r * sin(a)) for i in range(12) for a in [i * pi / 6] for d in [(.05 if i % 2 == 0 else 0) * c]][::-1] for r, y, c in ((.49, 1.965, 1), (.48, 2.04, .9), (.36, 2.12, .5), (.21, 2.20, 0), (.12, 2.23, 0))], SN, SNOW, True, False, 180), ball(.085, SN, SNOW, (0, 2.43, 0), 8, 4, (1, .6, 1), 0)); m.add(lathe([(.85, -.3), (.6, .06), (.5, .13)], 12, SN, SNOW, angle=180)); m.extra = dict(lamps=[[0, 1.67, 0, .55, '#ffb765']]); return m
def tiled(x0, x1, z0, z1, eave, ridge, t=.16, seed=1, snow=.42, col='#4a5058', rim='#30353b', over=.0):
    """Japanese gable with the ridge along x: gentle inward curve, round ridge, thick snow."""
    o = []; zm = (z0 + z1) / 2; n = 5
    for s in (-1, 1):
        zz = [(zm + (z0 - zm if s < 0 else z1 - zm) * k / n) for k in range(n + 1)]; yy = [ridge + (eave - ridge) * (k / n) ** .82 for k in range(n + 1)]; P = [(x, y, z) for y, z in zip(yy, zz) for x in (x0, x1)]; F = [((2*k, 2*k+1, 2*k+3, 2*k+2) if s > 0 else (2*k+1, 2*k, 2*k+2, 2*k+3))[::-1] for k in range(n)]; o.append(Part(P, F, col, SHINGLE, 25)); q = Part([(x, y - t, z) for x, y, z in P], [f[::-1] for f in F], WDK, WOODZ, 25); o.append(q)
        for x in (x0, x1):
            pp = [(x, y, z) for y, z in zip(yy, zz)]; k_ = [(x, y - t, z) for y, z in zip(yy, zz)]; o.append(Part(pp + k_, [(i, i + 1, i + n + 2, i + n + 1) if (x == x0) == (s < 0) else (i + 1, i, i + n + 1, i + n + 2) for i in range(n)], rim, SHINGLE, 25)); o[-1].cls = CONCRETE; o.append(tube([(x, y + .05, z) for y, z in zip(yy, zz)], .07, 5, rim, CONCRETE))
        o.append(bx(x0, x1, eave - t - .02, eave + .03, *sorted((zz[-1], zz[-1] + s * .05)), rim, CONCRETE))
        if snow:
            S = [math.sin((i / 9 * 2 - 1) * pi / 2) for i in range(10)]; m2 = max(6, round((x1 - x0) / .8)); r = random.Random(seed + s); a, b = r.uniform(0, 6), r.uniform(0, 6); v, f = [], []
            for u in S:
                k = (u * .5 + .5); y = ridge + (eave - ridge) * k ** .82; z = zm + (zz[-1] - zm) * k
                for j in range(m2 + 1): w = math.sin((j / m2 * 2 - 1) * pi / 2); e = max(0, 1 - max(abs(w), u if u > 0 else 0) ** 8) ** .5; v.append(((x0 + x1) / 2 + w * ((x1 - x0) / 2 + .05), y + snow * e * (1 + .16 * sin(w * 9 + a) + .1 * sin(k * 7 + w * 4 + b)) - (.04 if e < .02 else 0), z + s * .06 * k * (1 if e > .02 else 0)))
            for i in range(9):
                for j in range(m2): c = i * (m2 + 1) + j; f.append((c, c + 1, c + m2 + 2, c + m2 + 1) if s < 0 else (c + 1, c, c + m2 + 1, c + m2 + 2))
            p = Part(v, f, SN, SNOW, 180); g = p.f[len(f) // 2]; p.f = [h[::-1] for h in f] if np.cross(p.v[g[1]] - p.v[g[0]], p.v[g[2]] - p.v[g[0]])[1] < 0 else f; o.append(p)
    o += [tube([(x0 - .05, ridge + .10, zm), (x1 + .05, ridge + .10, zm)], .15, 8, rim, CONCRETE)] + ([pillow((x0, ridge + .2, zm + .2), (x1, ridge + .2, zm + .2), (x1, ridge + .2, zm - .2), (x0, ridge + .2, zm - .2), snow * .8, 12, 5, seed)] if snow else [])
    return o
def lattice(x0, x1, y0, y1, z, col=WDK, gap=.16, glow='#ffc27a', w=.035):
    """Koshi: glowing screen behind fine vertical bars, facing -z."""
    o = [rect(((x0+x1)/2, (y0+y1)/2, z), (-(x1-x0)/2, 0, 0), (0, (y1-y0)/2, 0), glow, GLOW)]; n = max(2, round((x1 - x0) / gap))
    for i in range(1, n): x = x0 + (x1 - x0) * i / n; o.append(rect((x, (y0 + y1)/2, z - .05), (-w/2, 0, 0), (0, (y1-y0)/2, 0), col, WOODY))
    o += [bx(x0 - .05, x1 + .05, y1, y1 + .08, z - .08, z, col, WOODX), bx(x0 - .05, x1 + .05, y0 - .08, y0, z - .08, z, col, WOODX), bx(x0 - .05, x0 + .02, y0, y1, z - .08, z, col, WOODY), bx(x1 - .02, x1 + .05, y0, y1, z - .08, z, col, WOODY), bx(x0, x1, y0 + (y1-y0)*.62, y0 + (y1-y0)*.62 + .04, z - .065, z - .02, col, WOODX)]; return o
def shoji(x0, x1, y0, y1, z, nx, ny, col=WDK, glow='#ffd9a4'):
    o = [rect(((x0+x1)/2, (y0+y1)/2, z), (-(x1-x0)/2, 0, 0), (0, (y1-y0)/2, 0), glow, GLOW)]
    for i in range(nx + 1): x = x0 + (x1 - x0) * i / nx; o.append(rect((x, (y0+y1)/2, z - .03), (-.018 if i % 3 else -.045, 0, 0), (0, (y1-y0)/2, 0), col, WOODY))
    for i in range(ny + 1): y = y0 + (y1 - y0) * i / ny; o.append(rect(((x0+x1)/2, y, z - .031), (-(x1-x0)/2, 0, 0), (0, .018 if 0 < i < ny else .05, 0), col, WOODX))
    return o
def noren(x0, x1, y1, h, z, col, n=3, dot='#f1ece0'):
    o = [log((x0 - .12, y1, z), (x1 + .12, y1, z), .025, WD, 5)]
    for i in range(n):
        a, b = x0 + (x1 - x0) * i / n + .015, x0 + (x1 - x0) * (i + 1) / n - .015; P = [(a + (b - a) * u, y1 - h * v, z - .01 - .03 * sin(u * pi * 2 + i) * v) for v in np.linspace(0, 1, 5) for u in np.linspace(0, 1, 4)]; F = [(r * 4 + c, r * 4 + c + 1, r * 4 + c + 5, r * 4 + c + 4)[::k] for r in range(4) for c in range(3) for k in (1, -1)]; p = Part(P, F, col, FLAG, 180); p.hang = lambda q, y=y1, h_=h: .45 * max(0, (y - q[1]) / h_); o.append(p)
        c = V((a + b) / 2, y1 - h * .5, z - .05); d = Part([c + V(cos(t) * h * .17, sin(t) * h * .17, 0) for t in np.linspace(0, 2 * pi, 11)[:-1]], [tuple(range(10))[::-1]], dot, FLAG, 20); d.hang = lambda q: .45 * .5; o.append(d) if n == 3 else None
    return o
def chochin(x, y, z, s=1., col='#e8482a'):
    return [lathe([(.05 * s, -.26 * s), (.13 * s, -.22 * s), (.185 * s, -.10 * s), (.19 * s, .04 * s), (.14 * s, .20 * s), (.06 * s, .24 * s)], 10, col, LAMP, (x, y, z), 60), cyl(.07 * s, .035 * s, 8, BLK, ENAMEL, (x, y + .235 * s, z)), cyl(.06 * s, .03 * s, 8, BLK, ENAMEL, (x, y - .29 * s, z)), bar((x, y + .25 * s, z), (x, y + .42 * s, z), .012, .012, BLK, ENAMEL, (0, 0, 1))]
def onsen():
    """Open-air hot spring: rock rim, milky water, bamboo spout, and the wash house behind it."""
    m = Model('onsen'); r = random.Random(7); A, B = 4.0, 3.2; cz = -.3
    ring = [(A * 1.06 * cos(t) * (1 + .06 * sin(3 * t + 1)), .30, cz + B * 1.06 * sin(t) * (1 + .06 * sin(3 * t + 1))) for t in np.linspace(0, 2 * pi, 29)[:-1]]; m.add(Part([(0, .30, cz)] + [(p[0] * .5, .30, cz + (p[2] - cz) * .5) for p in ring] + ring, [(0, i + 1, (i + 1) % 28 + 1)[::-1] for i in range(28)] + [(i + 1, i + 29, (i + 1) % 28 + 29, (i + 1) % 28 + 1)[::-1] for i in range(28)], '#7fb9ae', GLASS, 20))
    n = 23
    for i in range(n):
        t = 2 * pi * i / n + r.uniform(-.06, .06); k = 1.13 + r.uniform(-.03, .05); w = r.uniform(.42, .72); h = r.uniform(.32, .62) * (1.35 if i in (3, 4, 14, 20) else 1); x, z = A * k * cos(t), cz + B * k * sin(t); m.add(rock(w * 1.1, h, w, r.choice(['#6f6c68', '#7d7871', '#5f5e5e']), (x, .12, z), i * 3 + 1, 2 if h > .5 else 1)); 
        if i % 4 != 1: m.add(ball(w * .74, SN, SNOW, (x + .02, .12 + h * .60, z), 8, 3, (1.1, h * .72, 1), 8))
    for i, (x, z, s) in enumerate(((-5.6, 2.2, .9), (5.7, 1.9, 1.1), (-4.9, -3.4, .6), (5.2, -3.0, .7))): m.add(rock(s, s * .8, s * .9, '#6a6763', (x, .1, z), 60 + i), ball(s * .74, SN, SNOW, (x, .1 + s * .46, z), 9, 4, (1.1, .5, 1), 5))
    # spout and buckets
    m.add(tube([(3.0, 1.15, 3.6), (2.4, .98, 2.6), (2.15, .92, 2.2)], .06, 7, '#b99a52', PLASTIC), tube([(2.15, .90, 2.18), (2.05, .7, 2.05), (2.02, .30, 2.0)], [.03, .035, .05], 5, '#d8eef0', GLASS, False), bar((2.7, .1, 3.1), (2.7, 1.0, 3.1), .1, .1, WD, WOODY)); m.add(rock(.5, .55, .4, '#6f6c68', (3.1, .3, 3.7), 77))
    for x, z in ((-1.5, 3.9), (-1.1, 4.15)): m.add(lathe([(.13, 0), (.16, .2), (.14, .2), (.12, .04), (0, .04)], 10, '#c99a62', WOODY, (x, .52, z), 30))
    # deck and wash house
    for i in range(6): m.add(bx(-4.3, 4.3, .40, .48, 3.35 + i * .29, 3.35 + i * .29 + .27, '#9a7652', WOODX))
    m.add(bx(-4.3, 4.3, -1, .4, 3.4, 3.5, WDK, WOODX), bx(-4.4, 4.4, -1.5, .46, 5.0, 9.4, '#8d8880', STONE)); H = 2.95
    m.add(turn(boards(-4.2, 4.2, .46, H, 0, WD, False, .2, .03, 3), 180, (0, 0, 9.2)), turn(boards(-2.1, 2.1, .46, H, 0, WD, False, .2, .03, 4), 90, (-4.2, 0, 7.1)), turn(boards(-2.1, 2.1, .46, H, 0, WD, False, .2, .03, 5), -90, (4.2, 0, 7.1)), boards(-4.2, -1.0, .46, 1.2, 5.0, WD, False, .2, .03, 6), boards(1.0, 4.2, .46, 1.2, 5.0, WD, False, .2, .03, 7)); m.both(lattice(1.25, 4.0, 1.28, 2.5, 5.0)); m.add(shoji(-.95, .95, .5, 2.45, 5.05, 6, 5), noren(-.95, .95, 2.5, .72, 4.82, '#24406e'), bx(-4.25, 4.25, 2.55, 2.95, 4.93, 5.0, WD, WOODX))
    for x in (-4.2, -1.05, 1.05, 4.2): m.add(bx(x - .08, x + .08, .4, H, 4.9, 5.08, WDK, WOODY))
    for x in (-4.1, 4.1): m.add(bx(x - .07, x + .07, .4, 2.75, 3.95, 4.09, WDK, WOODY))
    m.add(bx(-4.6, 4.6, 2.72, 2.88, 3.94, 4.1, WDK, WOODX)); m.add(tiled(-5.1, 5.1, 3.4, 10.4, 2.95, 4.75, .14, 3, .46, '#5a4a3c', '#3a2e26')); m.both(Part([(4.2, H, 5.0), (4.2, H, 9.2), (4.2, 4.5, 7.0)], [(0, 1, 2)[::-1]], WD, WOODZ, 20))
    m.add(chochin(-1.55, 2.25, 4.35, 1.15, '#ffd9a0'), chochin(1.55, 2.25, 4.35, 1.15, '#ffd9a0'))
    # bamboo screen at the side
    for s in (-1, 1):
        for i in range(17): z = -2.6 + i * .30; m.add(tube([(s * 6.3, -.3, z), (s * 6.3, 1.75 + .05 * (i % 3), z)], .045, 5, ['#a8955a', '#b8a468', '#97854f'][i % 3], PLASTIC, True, 60))
        for y in (.5, 1.4): m.add(tube([(s * 6.24, y, -2.75), (s * 6.24, y, 2.35)], .04, 5, '#7d6a40', PLASTIC))
        m.add(pillow(*[V(s * 6.3 + a, 1.76, b) for a, b in ((-.09, 2.3), (.09, 2.3), (.09, -2.7), (-.09, -2.7))], .1, 3, 12, 3, lip=.02))
    m.add(drift(-5.2, -4.2, 5.2, 9.4, .8, 3), drift(4.2, 5.2, 5.2, 9.4, .9, 4), drift(-4.2, 4.2, 9.2, 10.4, .9, 5)); m.extra = dict(lamps=[[-1.55, 2.25, 4.35, .7], [1.55, 2.25, 4.35, .7]]); return m
def machiya():
    """Two-storey wooden inn: lattice front, shop curtain, paper lanterns, tiled roofs under heavy snow, plaster gable ends."""
    m = Model('machiya'); W = 6.6; D0, D1 = -3.6, 4.2; PL_ = '#e8e0d0'
    m.add(bx(-W - .1, W + .1, -2, .35, D0 - .1, D1 + .1, '#8d8880', STONE))
    # ground floor
    xs = [-W, -4.4, -2.2, -1.1 + 0, 1.1, 2.2, 4.4, W]
    for x in xs: m.add(bx(x - .09, x + .09, .3, 3.1, D0 - .08, D0 + .1, WDK, WOODY))
    for a, b in ((-W, -4.4), (-4.4, -2.2), (2.2, 4.4), (4.4, W)): m.add(boards(a + .09, b - .09, .35, 1.05, D0, WD, True, .22, .03, int(a * 3) + 40), lattice(a + .15, b - .15, 1.18, 2.62, D0))
    for a, b in ((-2.2, -1.1), (1.1, 2.2)): m.add(boards(a + .09, b - .09, .35, 2.62, D0, WD, True, .22, .03, int(a * 3) + 60))
    m.add(shoji(-1.0, 1.0, .38, 2.45, D0 + .02, 6, 4), noren(-1.0, 1.0, 2.62, .78, D0 - .16, '#7a1f2a'), bx(-W, W, 2.70, 2.98, D0 - .07, D0, WD, WOODX))
    # hisashi: the lean-to roof over the street front
    m.add(slab([(-W - .7, 2.86, D0 - 1.45), (-W - .7, 3.62, D0 + .1), (W + .7, 3.62, D0 + .1), (W + .7, 2.86, D0 - 1.45)], .12, '#4a5058', SHINGLE, 10, 2, '#30353b', CONCRETE), pillow((-W - .7, 2.86, D0 - 1.45), (W + .7, 2.86, D0 - 1.45), (W + .7, 3.62, D0 + .1), (-W - .7, 3.62, D0 + .1), .36, 20, 7, 4))
    for x in xs[::1]: m.add(bar((x, 2.86, D0), (x, 2.72, D0 - 1.3), .08, .12, WDK, WOODZ))
    # upper floor
    m.add(bx(-W, W, 3.5, 5.75, D0 + .12, D0 + .2, WDK, WOODX)); 
    for i, (a, b) in enumerate(((-6.2, -3.5), (-3.1, -.3), (.3, 3.1), (3.5, 6.2))): m.add(shoji(a, b, 3.95, 5.45, D0 + .06, 9, 3, WDK, ['#ffd9a4', '#8a7a62', '#ffd9a4', '#ffcf94'][i]))
    for x in (-W, -3.3, 0, 3.3, W): m.add(bx(x - .08, x + .08, 3.5, 5.8, D0 - .02, D0 + .2, WDK, WOODY))
    m.add([p for p in rail_fence(-W, W, 3.72, D0 - .22, WDK, .62, 1.65)[:-1]], bx(-W, W, 5.5, 5.8, D0, D0 + .15, WD, WOODX))
    # sides and back: plaster with timber frame
    for s in (-1, 1):
        q = [bx(W - .02, W, .35, 5.8, D0, D1, PL_, PLASTER), Part([(W, 5.8, D0), (W, 5.8, D1), (W, 7.4, .3)], [(0, 1, 2)[::-1]], PL_, PLASTER, 20), bx(W, W + .05, .35, 1.4, D0, D1, WD, WOODZ), bx(W, W + .07, 3.3, 3.5, D0, D1, WDK, WOODZ), bx(W, W + .07, 5.7, 5.9, D0, D1, WDK, WOODZ), turn(shoji(-.9, .9, 0, 1.2, 0, 6, 3), -90, (W + .04, 4.0, .3)), turn(lattice(-.8, .8, 0, 1.0, 0), -90, (W + .06, 1.7, -1.4))] + [bx(W, W + .07, .35, 5.8, z - .08, z + .08, WDK, WOODY) for z in (D0, -1.0 + .3, 1.6, D1)] + [bx(W, W + .07, 5.8, 7.3, .22, .38, WDK, WOODY)]
        m.add(q if s > 0 else [p.mirror() for p in flat(q)])
    m.add(turn([bx(-W, W, .35, 5.8, -.02, 0, PL_, PLASTER), bx(-W, W, .35, 1.4, -.05, 0, WD, WOODX), bx(-W, W, 3.3, 3.5, -.06, 0, WDK, WOODX), window(1.4, 1.0, (-3, 4.5, 0), WDK, snow=False), window(1.4, 1.0, (3, 4.5, 0), WDK, snow=False)], 180, (0, 0, D1)))
    m.add(tiled(-W - 1.0, W + 1.0, D0 - 1.35, D1 + 1.35, 5.72, 7.75, .16, 6, .50))
    for i, x in enumerate((-4.4, -2.2, 2.2, 4.4)): m.add(chochin(x, 2.36, D0 - 1.12, 1.25, '#ff5a30' if i in (1, 2) else '#ffd9a0'))
    m.add(bx(-1.3, 1.3, .0, .2, D0 - 1.0, D0 - .1, '#8d8880', CONCRETE), icicles(-W - .5, W + .5, 2.76, D0 - 1.45, 26, 5, (.1, .5))); m.both(box(.5, .5, .5, '#7a5236', WOODX, (5.6, .28, D0 - .55), .02), pillow((5.3, .53, D0 - .3), (5.9, .53, D0 - .3), (5.9, .53, D0 - .8), (5.3, .53, D0 - .8), .2, 5, 5, 4)); m.add(drift(-W - 1.4, -W, D0 + .3, D1 + .3, 1.2, 3), drift(W, W + 1.4, D0 + .3, D1 + .3, 1.0, 5), drift(-W, W, D1, D1 + 1.5, 1.4, 6))
    m.extra = dict(lamps=[[x, 2.36, D0 - 1.12, .7, '#ff8a50' if abs(x) < 3 else '#ffc88a'] for x in (-4.4, -2.2, 2.2, 4.4)]); return m
def komainu(name, opened):
    """Guardian lion-dog on a stepped plinth, one with the mouth open, one closed. Looks at -z."""
    m = Model(name); C = '#aaa69c'; K = CONCRETE; b = []
    m.add(box(1.15, .5, 1.35, C, K, (0, .02, 0), .03), box(.95, .5, 1.15, C, K, (0, .50, 0), .03), box(1.05, .12, 1.25, C, K, (0, .80, 0), .03)); y = .86
    P = [(0, y + .22, .36), (0, y + .34, .22), (0, y + .52, .0), (0, y + .72, -.12), (0, y + .84, -.14)]; b.append(tube(P, [.20, .27, .25, .21, .15], 12, C, K, True, 180)); b.append(ball(.21, C, K, (0, y + .50, -.13), 10, 7, (1.05, 1.15, .8)))
    for s in (-1, 1): b += [tube([(s * .15, y + .5, -.12), (s * .17, y + .28, -.20), (s * .165, y + .06, -.22)], [.10, .075, .07], 8, C, K, True, 180), ball(.095, C, K, (s * .165, y + .05, -.28), 8, 5, (1, .62, 1.35)), ball(.19, C, K, (s * .20, y + .20, .20), 9, 6, (.72, 1.0, 1.25)), ball(.10, C, K, (s * .24, y + .05, .02), 8, 5, (.9, .6, 1.6))]
    # head: brow, muzzle, jaw, mane curls, ears, tail
    hy = y + .98; b += [ball(.215, C, K, (0, hy, -.17), 12, 8, (1.02, .95, 1.0)), box(.27, .13, .20, C, K, (0, hy - .035, -.36), .045, 2), ball(.062, C, K, (0, hy + .035, -.455), 8, 5, (1.35, .8, .8)), box(.25, .06, .17, C, K, (0, hy - (.185 if opened else .125), -.33), .025, 2)]
    if opened: b += [box(.20, .06, .13, '#3a3836', K, (0, hy - .125, -.33), .01)] + [box(.035, .05, .03, C, K, (s * .085, hy - .115, -.43), .005) for s in (-1, 1)]
    else: b.append(tube([(0, hy + .17, -.16), (0, hy + .30, -.13), (0, hy + .36, -.09)], [.05, .035, .01], 6, C, K, True, 120))
    for s in (-1, 1):
        b += [ball(.045, '#6d6a64', K, (s * .10, hy + .055, -.345), 7, 5), ball(.07, C, K, (s * .105, hy + .125, -.325), 7, 4, (1.2, .5, .7)), ball(.075, C, K, (s * .215, hy + .11, -.12), 7, 5, (.5, 1.1, .9))]
        for i in range(7): a = -.9 + i * .42; b.append(ball(.082, C, K, (s * (.20 + .025 * (i % 2)), hy + .16 * sin(a * 1.5) - .06, -.10 + .12 * i / 6 + .04), 7, 5, (.7, 1, 1)))
        for i in range(3): b.append(ball(.078, C, K, (s * (.06 + .10 * i), hy + .17 - .05 * i, .02 + .03 * i), 7, 5))
    for i in range(3): b += [ball(.11 - .015 * i, C, K, ((i - 1) * .13, y + .52 + .17 * (1 if i == 1 else 0), .42), 8, 6, (.8, 1.5, .7))]
    m.add(b, snowcap(lambda x, z: .85, -.52, .52, -.62, .62, .07, 6, 6, 5, .02, 2), ball(.16, SN, SNOW, (0, hy + .14, -.14), 8, 3, (1.1, .55, 1), 0), ball(.17, SN, SNOW, (0, y + .52, .22), 8, 3, (.9, .6, 1.1), 0), drift(-.7, .7, .6, 1.2, .3, 3)); return m

def flag_line(a, b, n, sag, sz=(.40, .34), skip=0, seed=1):
    a, b = np.array(a, float), np.array(b, float); COL = ['#2458b8', '#f2f0e8', '#c8252a', '#23824a', '#f0c022']; at = lambda t: a + (b - a) * t - V(0, 4 * sag * t * (1 - t), 0); o = [tube([at(t) for t in np.linspace(0, 1, 13)], .008, 3, '#d8d2c4', MATTE, False)]; r = random.Random(seed)
    for i in range(n):
        t0 = (i + .5 + skip) / (n + 2 * skip); p = at(t0); d = (at(t0 + .01) - at(t0 - .01)); d /= np.linalg.norm(d); w, h = sz; P, c = [], []; k = 1 - .18 * r.random()
        for v in np.linspace(0, 1, 4):
            for u in np.linspace(-.5, .5, 4): P.append(p + d * w * u - V(0, h * v, 0)); inner = 0 < v < 1 and abs(u) < .4; c.append(lin(COL[i % 5]) * k * (.62 if inner else 1))
        F = [(j * 4 + q, j * 4 + q + 1, j * 4 + q + 5, j * 4 + q + 4) for j in range(3) for q in range(3)]; q = Part(P, F, '#ffffff', FLAG, 180, uvec=np.array(c)); y0 = p[1]; q.hang = lambda z, s=(p, d, h, w): min(1, max(0, ((s[0] + s[1] * ((V(*z) - s[0]) @ s[1]))[1] - z[1]) / s[2])); o.append(q)
    return o
def prayer_flags():
    m = Model('prayerFlags'); H = 4.1
    for s in (-1, 1): m.add(tube([(s * 6, -.8, 0), (s * 6.05, 2, 0), (s * 6, H + .25, 0)], [.055, .05, .04], 7, '#8a6a48', WOODY), ball(.07, '#b98a34', FOIL, (s * 6, H + .3, 0), 7, 5)); r = random.Random(3 + s); m.add([rock(.32 * q, .24 * q, .3 * q, '#77726c', (s * 6 + x, y, z), i + 9 * s + 20, 1) for i, (x, y, z, q) in enumerate(((.25, .05, .1, 1), (-.25, .04, .15, 1.1), (.02, .05, -.28, 1), (.05, .05, .32, .9), (.0, .26, .02, .8)))])
    m.add(flag_line((-6, H, 0), (6, H, 0), 25, .85)); return m
def chorten():
    """Whitewashed chorten: stepped base, dome with a niche, square harmika, ring spire, crescent and sun."""
    m = Model('chorten'); W = '#eae5da'; G = '#c79a3a'
    m.add(bx(-2.3, 2.3, -1.5, .30, -2.3, 2.3, '#8d8880', STONE)); y = .3
    for w, h in ((2.0, .55), (1.75, .14), (1.62, .62), (1.78, .12), (1.62, .10)): m.add(bx(-w, w, y, y + h, -w, w, W, PLASTER)); y += h
    m.add(bx(-1.66, 1.66, 1.10, 1.24, -1.66, 1.66, '#a83a2a', PLASTER))
    for w in (1.42, 1.22, 1.04): m.add(bx(-w, w, y, y + .15, -w, w, W, PLASTER)); y += .15
    m.add(lathe([(.86, y), (.90, y + .06), (1.10, y + .55), (1.18, y + .95), (1.10, y + 1.22), (.70, y + 1.42), (.42, y + 1.47)], 28, W, PLASTER, angle=60)); m.add(lathe([(1.06, y + .38), (1.10, y + .44), (1.12, y + .50)], 28, G, FOIL)); z0 = -1.02
    m.add(bx(-.34, .34, y + .38, y + 1.10, z0 - .16, z0 + .25, W, PLASTER), poly([(-.24, y + .44, z0 - .165), (-.24, y + .86, z0 - .165), (0, y + 1.04, z0 - .165), (.24, y + .86, z0 - .165), (.24, y + .44, z0 - .165)], '#3a1510', MATTE), ball(.13, G, FOIL, (0, y + .60, z0 - .15), 8, 6, (1, 1.2, .5)), bx(-.40, .40, y + 1.10, y + 1.18, z0 - .24, z0 + .2, '#a83a2a', PLASTER)); y += 1.42
    m.add(bx(-.40, .40, y, y + .36, -.40, .40, W, PLASTER), bx(-.46, .46, y + .30, y + .40, -.46, .46, '#a83a2a', PLASTER)); y += .40
    for s in (-1, 1): m.add(ball(.05, '#1d3f7a', MATTE, (s * .16, y - .2, -.40), 7, 4, (1.6, .8, .3)))
    for i in range(13): r = .34 - i * .020; m.add(lathe([(r * .82, y), (r, y + .035), (r, y + .075), (r * .82, y + .105)], 14, G if i % 2 else '#d0a748', FOIL, angle=40)); y += .105
    m.add(lathe([(.10, y), (.30, y + .06), (.30, y + .10), (.06, y + .14)], 14, G, FOIL)); y += .14; m.add(Part([(.17 * cos(a) * k, y + .16 + .17 * sin(a) * k + dy, z) for z in (-.02, .02) for a, k, dy in [(rad(t), 1, 0) for t in range(180, 361, 30)] + [(rad(t), .85, .06) for t in range(360, 179, -30)]], [tuple(range(14)), tuple(range(14, 28))[::-1]] + [(i, i + 14, (i + 1) % 14 + 14, (i + 1) % 14) for i in range(14)], G, FOIL, 30), ball(.085, G, FOIL, (0, y + .22, 0), 9, 6), cyl(.02, .2, 6, G, FOIL, (0, y - .03, 0)))
    top = V(0, y + .02, 0)
    for i, (x, z) in enumerate(((-4.6, -3.6), (4.8, -3.2), (-4.2, 4.2), (4.5, 4.0))): m.add(flag_line(top, (x, .5, z), 17, .28, (.27, .23), 1, i), tube([(x, -.5, z), (x, .8, z)], .03, 5, '#8a6a48', WOODY))
    for a, b in ((2.0, .85), (1.75, 1.75)): m.add(pillow((-a, b, -a), (a, b, -a), (a, b, -a + .22), (-a, b, -a + .22), .10, 8, 3, 3, lip=.01)) if False else None
    m.add(drift(-3.4, -2.3, -2.2, 2.4, .6, 3), drift(2.3, 3.3, -2.2, 2.4, .5, 4), drift(-2.3, 2.3, 2.3, 3.4, .7, 5)); return m
def wood_hut():
    """Kashmiri mountain hut: stone and log walls, carved veranda, steep painted tin roof that sheds its snow."""
    m = Model('woodHut'); W, Z0, Z1, H, R = 3.6, -2.4, 3.2, 3.0, 7.0; L = '#96683f'; TINC = '#3b7a5c'
    m.add(bx(-W - .15, W + .15, -2, .75, Z0 - .15, Z1 + .15, '#8f8a84', STONE)); n = 9; r = .13
    for i in range(n):
        y = .75 + r + i * .245
        for sx in (-1, 1): m.add(log((sx * W, y, Z0 - .22), (sx * W, y, Z1 + .22), r, L, 7))
        for z in (Z0, Z1): m.add(log((-W - .22, y + .12, z), (W + .22, y + .12, z), r, L, 7))
    sl = (R - 2.7) / (W + .75); top = lambda x: R - .16 - sl * abs(x)
    for z, s in ((Z0 - .02, 0), (Z1 + .02, 180)): m.add(turn(boards(-W, W, 2.95, 7, 0, '#8a5f3a', True, .26, .05, 5, top=top, amt=.22), s, (0, 0, z)))
    q = gable(-W - .75, W + .75, Z0 - 1.9, Z1 + .7, 2.7, R, .07, TINC, TIN, 8, 5, edge='#7a5a3c', snow=0); m.add(q); xe = W + .75
    for s in (-1, 1): # snow hangs on in two patches, the rest has slid off
        P = lambda k, z: (s * xe * (1 - k), 2.7 + (R - 2.7) * k, z)
        for k0, k1, a, b, h, sd in ((.02, .40, Z0 - 1.6, Z1 + .55, .30, 3), (.52, .97, -1.0, Z1 + .5, .20, 6)): t = [P(k0, a), P(k0, b), P(k1, b), P(k1, a)]; m.add(pillow(*(t if s > 0 else t), h, 11, 6, sd + s, .45, 5))
    m.add(tube([(0, R + .03, Z0 - 1.95), (0, R + .03, Z1 + .75)], .07, 7, '#2f6249', ENAMEL))
    # carved barge boards
    for z in (Z0 - 1.92, Z1 + .72):
        m.both(bar((0, R - .10, z), (xe, 2.6, z), .05, .22, '#a87546', WOODX))
        for i in range(12): t = (i + .5) / 12; m.both(Part([(xe * t - .12, R - .10 - (R - 2.6) * t + .02, z - .01), (xe * t + .12, R - .10 - (R - 2.6) * t - .22, z - .01), (xe * t - .03, R - .36 - (R - 2.6) * t, z - .01)], [(0, 1, 2), (2, 1, 0)], '#a87546', WOODY, 20))
    # veranda
    for i in range(7): m.add(bx(-W, W, .66, .74, Z0 - 1.75 + i * .24, Z0 - 1.75 + i * .24 + .225, '#9c7c5e', WOODX))
    m.add(bx(-W, W, -1, .66, Z0 - 1.72, Z0 - 1.6, '#8f8a84', STONE)); xs = (-W + .1, -1.2, 1.2, W - .1)
    for x in xs: m.add(bx(x - .11, x + .11, .7, 1.1, Z0 - 1.71, Z0 - 1.49, L, WOODY), lathe([(.07, 1.1), (.10, 1.2), (.06, 1.35), (.075, 1.9), (.06, 2.45), (.10, 2.6), (.07, 2.7)], 8, L, WOODY, (x, 0, Z0 - 1.6), 40), bx(x - .11, x + .11, 2.7, 2.95, Z0 - 1.71, Z0 - 1.49, L, WOODY))
    m.add(bx(-W - .2, W + .2, 2.92, 3.12, Z0 - 1.7, Z0 - 1.5, L, WOODX)); m.both(rail_fence(1.2, W - .1, .74, Z0 - 1.6, L, .8, 2.3))
    for a, b in zip(xs, xs[1:]):  # cusped arches between the posts
        k = 9; P = [(a + (b - a) * i / k, 2.92 - .34 * (abs(2 * i / k - 1) ** 2.2) - (.05 if i % 2 else 0), Z0 - 1.62) for i in range(k + 1)]; m.add(Part(P + [(b, 2.95, Z0 - 1.62), (a, 2.95, Z0 - 1.62)], [tuple(range(k + 3)), tuple(range(k + 3))[::-1]], L, WOODX, 20))
    m.add(door(1.0, 2.0, (0, .75, Z0 - .13), '#2f6f78', L), window(1.05, 1.1, (-2.2, 1.85, Z0 - .13), '#2f6f78', nx=2, ny=3), window(1.05, 1.1, (2.2, 1.85, Z0 - .13), '#2f6f78', nx=2, ny=3), window(1.0, 1.2, (0, 4.35, Z0 - .06), '#2f6f78', nx=2, ny=3))
    for s in (-1, 1): m.add(turn(window(1.05, 1.1, (0, 0, 0), '#2f6f78', nx=2, ny=3), -90 * s, (s * (W + .13), 1.85, .6)))
    for i in range(3): m.add(bx(-.9, .9, -.4, .54 - i * .2, Z0 - 2.0 - i * .28, Z0 - 1.72 - i * .28, '#8f8a84', CONCRETE))
    m.add(tube([(2.0, 3.8, 1.6), (2.0, 6.6, 1.6)], .09, 8, '#3a3f45', STEEL), lathe([(.17, 6.5), (.17, 6.56), (0, 6.78)], 9, '#3a3f45', STEEL, (2.0, 0, 1.6)), lantern((-.95, 2.35, Z0 - 1.45), 1.2)); m.add(drift(-W - 2.2, -W - .1, Z0, Z1 + .5, 1.5, 3), drift(W + .1, W + 2.2, Z0, Z1 + .5, 1.35, 5), drift(-W, W, Z1 + .1, Z1 + 1.6, .9, 6))
    m.extra = dict(lamps=[[-.95, 2.35, Z0 - 1.45, .6]]); return m
def expedition_tent():
    """Geodesic high-camp dome with crossing poles, vestibule, guy lines and snow on the skirt."""
    m = Model('expeditionTent'); R = 1.75; H = 1.62
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1); 
    for v in bm.verts: v.co = (v.co.x * R, max(-.08, v.co.y * H * (1 + .0)), v.co.z * R)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-4, edges=list(bm.edges)); bm.normal_update(); p = from_bm(bm, '#ffffff', CLOTH, 14); r = random.Random(2); m.add(p)
    dome = lambda a, el: V(R * 1.012 * cos(el) * cos(a), H * 1.012 * sin(el), R * 1.012 * cos(el) * sin(a))
    for k in range(3):
        for off in (-.42, .42):
            a = k * pi / 3 + pi / 6; ax = V(cos(a), 0, sin(a)); sd = V(-sin(a), 0, cos(a)); P = []
            for t in np.linspace(-1, 1, 15): q = ax * sin(t * pi / 2) * .98 + sd * off * cos(t * pi / 2) ** .7 + V(0, max(0, 1 - sin(t * pi / 2) ** 2 * .96 - (off * cos(t * pi / 2) ** .7) ** 2) ** .5, 0); q /= np.linalg.norm(q); P.append(V(q[0] * R, q[1] * H, q[2] * R) * 1.015)
            m.add(tube(P, .013, 4, '#2b2f34', PLASTIC, False))
    # vestibule
    P, F = [], []
    for z, w, h in ((-1.25, .95, 1.18), (-1.9, .78, .92), (-2.35, .50, .34)):
        for i in range(9): t = i / 8 * pi; P.append((cos(t) * w, sin(t) ** .8 * h, z))
    for i in range(2):
        for j in range(8): a = i * 9 + j; F.append((a, a + 1, a + 10, a + 9)[::-1])
    m.add(Part(P, F, '#2a2c30', PLASTIC, 60)); 
    m.add(Part([(cos(i / 8 * pi) * .5 * 1, sin(i / 8 * pi) ** .8 * .34, -2.36) for i in range(9)] + [(0, 0, -2.36)], [tuple(range(9))[::1]], '#ffb870', GLOW)); m.add(Part([(-.16, .30, -2.33), (.16, .30, -2.33), (.28, .84, -1.98), (-.28, .84, -1.98)], [(3, 2, 1, 0)], '#ffb870', GLOW))
    for i in range(8): a = i * pi / 4 + .3; d = dome(a, .62); g = V(cos(a), 0, sin(a)) * 3.0; m.add(tube([d, g + V(0, .02, 0)], .006, 3, '#e6e2da', PLASTIC, False), bar(g + V(0, -.2, 0), g + V(0, .16, 0), .03, .03, '#c23a35', PLASTIC, (0, 0, 1)))
    v, f = [], []; n = 28
    for i, (r_, y) in enumerate(((R + .85, -.3), (R + .42, .06), (R + .10, .24), (R - .06, .20))):
        for j in range(n): a = 2 * pi * j / n; k = 1 + .10 * sin(a * 3 + 1) + .07 * sin(a * 7); v.append((r_ * cos(a) * k, y * (.7 + .5 * sin(a * 2 + 1) ** 2), r_ * sin(a) * k))
    for i in range(3):
        for j in range(n):
            a = 2 * pi * (j + .5) / n
            if abs(((a - 1.5 * pi + pi) % (2 * pi)) - pi) < .38: continue
            k = (j + 1) % n; f.append((i*n+j, (i+1)*n+j, (i+1)*n+k, i*n+k))
    m.add(Part(v, f, SN, SNOW, 180)); return m
def oxygen_pile():
    m = Model('oxygenPile'); O = '#e2571c'; r = random.Random(4)
    def bottle(at, ax, a): 
        q = [lathe([(.0, 0), (.055, .005), (.065, .03), (.065, .46), (.05, .52), (.02, .54), (.02, .57), (0, .57)], 10, r.choice([O, O, '#e8b21c']), ENAMEL, angle=40), lathe([(.066, .30), (.066, .36)], 10, '#f2f0e8', ENAMEL), cyl(.03, .05, 7, '#b9bec2', CHROME, (0, .56, 0)), bar((-.04, .60, 0), (.04, .60, 0), .02, .02, '#17191c', PLASTIC)]
        return [p.rot(ax, a).move(*at) for p in q]
    for x, z in ((-.35, .1), (-.2, .15), (-.05, .1), (.1, .16), (-.28, -.05), (-.12, -.02), (.03, -.04)): m.add(bottle((x, 0, z), 'X', r.uniform(-5, 5)))
    for i, x in enumerate((.3, .44, .58, .37, .51)): m.add(bottle((x, .07 + (.12 if i > 2 else 0), -.45), 'X', 90))
    m.add(box(.62, .42, .44, '#1d5a9c', PLASTIC, (-.35, .18, .58), .04), box(.66, .06, .48, '#123a68', PLASTIC, (-.35, .41, .58), .02), lathe([(.2, 0), (.205, .1), (.19, .11), (.205, .12), (.205, .42), (.19, .43), (.2, .56), (0, .57)], 14, '#1f6fb0', PLASTIC, (.45, 0, .45), 40))
    for i in range(3): m.add(tube([((.17 - .02 * i) * cos(a) + .02, .04 + .035 * i, -.75 + (.17 - .02 * i) * sin(a)) for a in np.linspace(0, 2 * pi, 15)], .014, 4, '#d8452f', PLASTIC, False))
    m.add(pillow((-.66, .44, .82), (-.04, .44, .82), (-.04, .44, .34), (-.66, .44, .34), .08, 5, 5, 3), drift(-.9, .9, .75, 1.3, .3, 3)); return m

def chalet():
    """Valais chalet: whitewashed ground floor, sun-black larch above, wide eaves, balconies, stone slabs and rocks on the roof."""
    m = Model('chalet'); W, D, Y1, E, R = 4.8, 4.5, 2.6, 6.0, 8.9; DK_, LT = '#5a3826', '#8f5f3a'; sl = (R - 5.1) / 6.6
    m.add(bx(-W, W, -2.2, Y1, -D, D, '#ece6da', PLASTER), bx(-W - .06, W + .06, -2.2, .5, -D - .06, D + .06, '#9a958c', STONE)); top = lambda x: R - .3 - sl * abs(x)
    for a, w, at in ((0, W + .15, (0, 0, -D - .15)), (180, W + .15, (0, 0, D + .15))): m.add(turn(boards(-w, w, Y1, 9, 0, DK_, False, .26, .05, 3 + a, amt=.2)[:14], a, at)); m.add(turn(boards(-w, w, 6.1, 9, 0, DK_, True, .26, .05, 5 + a, top=top, amt=.2), a, at))
    for a, x in ((90, -W - .15), (-90, W + .15)): m.add(turn(boards(-D - .15, D + .15, Y1, 6.1, 0, DK_, False, .26, .05, 9, amt=.2), a, (x, 0, 0)))
    for sx in (-1, 1):
        for i in range(13): m.add(bar((sx * (W + .15), Y1 + .13 + i * .27, -D - .45), (sx * (W + .15), Y1 + .13 + i * .27, -D - .1), .16, .17, LT, WOODZ)) if i % 2 == 0 else None
    # floor beams and balconies
    for y, w, d in ((Y1 + .15, W + .55, 1.25), (5.35, 3.6, 1.05)):
        z0 = -D - .15 - d; m.add(bx(-w, w, y - .02, y + .10, z0, -D - .1, LT, WOODX))
        for x in np.linspace(-w + .3, w - .3, 6 if w > 4 else 4): m.add(bar((x, y - .13, z0 + .08), (x, y - .13, -D), .18, .22, LT, WOODZ))
        n = round(2 * w / .30)
        for i in range(n):  # sawn boards with a waist
            x = -w + 2 * w * (i + .5) / n; k = .125; P = [(-k, 0), (k, 0), (k, .30), (k * .45, .42), (k, .54), (k, .86), (-k, .86), (-k, .54), (-k * .45, .42), (-k, .30)]; m.add(Part([(x + a, y + .10 + b, z0 + .03) for a, b in P], [tuple(range(10))[::-1], tuple(range(10))], LT, WOODY, 20))
        m.add(bx(-w - .04, w + .04, y + .94, y + 1.02, z0 - .04, z0 + .12, LT, WOODX), bx(-w - .04, w + .04, y + .14, y + .20, z0 - .02, z0 + .08, LT, WOODX)); m.both(turn([bx(-d / 2, d / 2, y + .1, y + 1.0, -.02, .02, LT, WOODZ)], 90, (w, 0, z0 + d / 2)), bar((w - .1, y + .1, z0 + .05), (w - .1, y + (2.55 if w > 4 else 1.9), z0 + .05), .13, .13, LT, WOODY, (0, 0, 1))); m.add(pillow((-w, y + 1.02, z0 - .06), (w, y + 1.02, z0 - .06), (w, y + 1.02, z0 + .14), (-w, y + 1.02, z0 + .14), .13, 22, 3, 3, lip=.01))
        for x in ((-2.9, 0, 2.9) if w > 4 else (-1.7, 1.7)): m.add(bx(x - .75, x + .75, y + .60, y + .86, z0 - .22, z0 - .02, LT, WOODX)); m.add([ball(.13, '#2f5a38' if i % 2 else '#24472d', TURF, (x - .62 + i * .25, y + .90, z0 - .12), 6, 4, (1.1, .9, .9)) for i in range(6)])
    def win(x, y, w=.95, h=1.15, sh='#a3231d', z=-D - .15): 
        o = window(w, h, (x, y, z - .03), '#efe9dc', nx=2, ny=3)
        for s in (-1, 1): o += [bx(*sorted((x + s * (w/2 + .12), x + s * (w/2 + .54))), y - h/2, y + h/2, z - .09, z - .03, sh, WOODY)]
        return o
    for x in (-3.2, 0, 3.2): m.add(win(x, 4.0))
    for x in (-2.1, 2.1): m.add(win(x, 6.55, .85, .95))
    m.add(win(0, 7.55, .6, .55)[:-2] if False else [], win(-3.1, 1.45, .9, 1.0, '#a3231d', -D), win(3.1, 1.45, .9, 1.0, '#a3231d', -D), door(1.15, 2.1, (0, .2, -D - .02), '#6a3f26', LT)); 
    for s in (-1, 1):
        for z in (-2.4, .2, 2.8): m.add(turn(win(0, 0, .9, 1.1, z=0), -90 * s, (s * (W + .17), 4.1, z)))
        for z in (-2.2, 2.2): m.add(turn(win(0, 0, .8, .8, z=0), -90 * s, (s * W, 1.5, z)))
    # roof: stone slabs, rocks along the eaves, deep snow
    X = 6.6; m.add(gable(-X, X, -D - 2.0, D + 1.4, R - sl * X, R, .24, '#8b8a86', SHINGLE, 8, 6, edge=LT, snow=.75, seed=4))
    for z in np.linspace(-D - 1.7, D + 1.1, 6): m.both(bar((W + .1, top(W) + .02, z), (X - .15, R - sl * X - .24, z), .16, .20, LT, WOODX))
    zf = -D - 1.95; m.both(bar((0, R - .20, zf), (X, R - .20 - sl * X, zf), .10, .32, LT, WOODX)); m.add(log((0, R - .5, zf - .1), (0, R - .5, -D), .14, LT)); m.both(log((3.2, top(3.2) - .14, zf - .1), (3.2, top(3.2) - .14, -D), .13, LT))
    m.add(bx(1.9, 2.9, 6.5, 10.1, .8, 1.7, '#ece6da', PLASTER), bx(1.75, 3.05, 10.1, 10.25, .65, 1.85, '#77726c', CONCRETE), pillow((1.75, 10.25, 1.85), (3.05, 10.25, 1.85), (3.05, 10.25, .65), (1.75, 10.25, .65), .3, 5, 5, 3)); lp = [(-.95, 2.15, -D - .30), (.95, 2.15, -D - .30)]; m.add([lantern(q, 1.2) for q in lp]); m.add(icicles(-D - 1.8, D + 1.2, R - sl * X - .24, X - .02, 16, 3, (.15, .8), 'z'), icicles(-D - 1.8, D + 1.2, R - sl * X - .24, -X + .02, 15, 5, (.15, .8), 'z'))
    m.add(drift(-W - 1.5, -W, -D + .5, D + .5, 1.2, 3), drift(W, W + 1.5, -D + .5, D + .5, 1.3, 5), drift(-W, W, D, D + 1.7, 1.5, 6))
    for i in range(4):
        for j in range(12): m.add(log((-W - .35, .12 + i * .2, -.9 + j * .21 + (i % 2) * .1), (-W + .02, .12 + i * .2, -.9 + j * .21 + (i % 2) * .1), .095, '#9c6b42', 6, '#d9b27a')) if j < 9 else None
    m.extra = dict(lamps=[[*q, .5] for q in lp]); return m
def church():
    """Alpine village church: white walls, arched windows, clock tower and a very thin shingled spire."""
    m = Model('church'); W = '#efeae0'; SH = '#4c4642'; T = 2.2; z = -6.5
    m.add(bx(-4, 4, -2, 6.2, -4.4, 8.6, W, PLASTER), bx(-4.1, 4.1, -2, .8, -4.5, 8.7, '#9a958c', STONE), gable(-4.8, 4.8, -4.6, 9.3, 5.7, 10.2, .18, SH, SHINGLE, 10, 6, edge='#5a3a28', snow=.42, seed=3)); m.add(poly([(-4, 6.2, 8.6), (4, 6.2, 8.6), (0, 10, 8.6)], W, PLASTER))
    m.add(cut(bx(-T, T, -2, 15.2, z - T, z + T, W, PLASTER), 1.5), bx(-T - .1, T + .1, -2, 1.0, z - T - .1, z + T + .1, '#9a958c', STONE)); 
    for y in (8.2, 15.0): m.add(bx(-T - .12, T + .12, y, y + .22, z - T - .12, z + T + .12, '#cfc8ba', PLASTER))
    for sx in (-1, 1):
        for sz in (-1, 1):
            for i in range(11): w = .55 if i % 2 else .36; m.add(bx(*sorted((sx * (T + .03), sx * (T + .03 - w))), 1.2 + i * 1.25 - .02, 1.2 + i * 1.25 + .55, *sorted((z + sz * (T + .03), z + sz * (T + .03 - (.36 if i % 2 else .55)))), '#b9b2a4', CONCRETE)) if i < 11 else None
    def arch(w, h, at, a, glow='#ffbe72', d=.05, n=6):
        P = [(-w/2, 0), (w/2, 0), (w/2, h - w/2)] + [(w/2 * cos(t), h - w/2 + w/2 * sin(t)) for t in np.linspace(0, pi, n + 1)[1:-1]] + [(-w/2, h - w/2)]; o = [poly([(x, y, -d) for x, y in P][::-1], glow, GLOW), bx(-.03, .03, 0, h, -d - .03, -d, '#3f3a36', ENAMEL), bx(-w/2, w/2, h * .35, h * .35 + .05, -d - .03, -d, '#3f3a36', ENAMEL), bx(-w/2, w/2, h * .7, h * .7 + .05, -d - .03, -d, '#3f3a36', ENAMEL)]; Q = [(x * 1.28, y * 1.06 - .02) for x, y in P]
        for i in range(1, len(P)): j = (i + 1) % len(P); o.append(Part([(*P[i], -d - .06), (*P[j], -d - .06), (*Q[j], -d - .06), (*Q[i], -d - .06), (*Q[i], 0), (*Q[j], 0)], [(0, 1, 2, 3)[::-1], (3, 2, 5, 4)[::-1]], '#cfc8ba', PLASTER, 20))
        return turn(o, a, at)
    for s in (-1, 1):
        for q in (-2.4, .6, 3.6, 6.6): m.add(arch(1.05, 3.0, (s * 4, 1.9, q), -90 * s))
    for a, at in ((0, (0, 0, z - T)), (90, (-T, 0, z)), (-90, (T, 0, z)), (180, (0, 0, z + T))):
        m.add(turn(arch(1.3, 2.4, (0, 12.2, 0), 0, '#241a14'), a, at)); m.p[-1].cls = m.p[-1].cls
        for i in range(6): m.add(turn([bar((-.6, 12.5 + i * .3, -.10), (.6, 12.5 + i * .3, -.10), .05, .16, '#5a4636', WOODX)], a, at))
        c = [cyl(.95, .06, 24, '#f4f0e4', ENAMEL).rot('X', -90).move(0, 10.6, -.02)] + [bar((.72 * sin(t), 10.6 + .72 * cos(t), -.10), (.86 * sin(t), 10.6 + .86 * cos(t), -.10), .05, .02, BLK, ENAMEL, (0, 0, 1)) for t in np.linspace(0, 2 * pi, 13)[:-1]] + [bar((0, 10.6, -.11), (.42, 10.9, -.11), .07, .02, '#b98a34', FOIL, (0, 0, 1)), bar((0, 10.6, -.12), (-.12, 11.36, -.12), .05, .02, '#b98a34', FOIL, (0, 0, 1))]; m.add(turn(c, a, at)) if a != 180 else None
    m.p = [p for p in m.p]
    # four little gables, then the needle
    oct_ = lambda r, y, k=0: [(r * cos(t) / cos(pi / 8), y, z + r * sin(t) / cos(pi / 8)) for t in [pi / 8 + i * pi / 4 for i in range(8)]][::-1]; sq = lambda r, y: [(sx * r * (1 if i in (0, 3) else k), y, z + sz * r * (k if i in (0, 3) else 1)) for i, sx, sz, k in ()]
    m.add(loft([oct_(T + .15, 15.2), oct_(T * .72, 17.4), oct_(T * .45, 20.6), oct_(.22, 28.2), oct_(.05, 29.4)], SH, SHINGLE, True, False, 30)); m.add(bx(-T - .15, T + .15, 15.15, 15.25, z - T - .15, z + T + .15, SH, SHINGLE))
    for a in (0, 90, 180, 270): g = [Part([(-T - .1, 15.2, -T - .16), (T + .1, 15.2, -T - .16), (0, 17.6, -T - .16), (0, 17.6, -.8)], [(1, 0, 2), (0, 3, 2), (1, 2, 3)], '#efeae0', PLASTER, 20)]; g[0].vcol = None; roof = Part([(-T - .25, 15.05, -T - .3), (T + .25, 15.05, -T - .3), (0, 17.8, -T - .3), (0, 17.8, -.6)], [(0, 3, 2)[::-1], (1, 2, 3)[::-1]], SH, SHINGLE, 20); m.add([p.rot('Y', a).move(0, 0, z) for p in (g[0], roof)])
    for i in range(8):
        a = i * pi / 4 + pi / 4 * .0; 
        if i % 2 == 0: continue
        for y0, y1, r0, r1 in ((17.6, 20.3, T * .69, T * .47),): t = a; q = [V(r0 * cos(t - .3), y0, z + r0 * sin(t - .3)), V(r0 * cos(t + .3), y0, z + r0 * sin(t + .3)), V(r1 * cos(t + .22), y1, z + r1 * sin(t + .22)), V(r1 * cos(t - .22), y1, z + r1 * sin(t - .22))]; m.add(pillow(*[p * V(1.04, 1, 1) for p in q], .14, 4, 5, i, lip=.0)) if False else None
    m.add(ball(.16, '#b98a34', FOIL, (0, 29.45, z), 9, 6), bar((0, 29.5, z), (0, 31.0, z), .07, .07, '#b98a34', FOIL, (0, 0, 1)), bar((-.36, 30.55, z), (.36, 30.55, z), .07, .07, '#b98a34', FOIL))
    m.add(arch(1.9, 3.1, (0, .5, z - T - .06), 0, '#4a2c1c')); q = m.p[-13 if False else -1]
    for p in m.p[-14:]:
        if p.cls == GLOW: p.cls = WOODY
    m.add(bx(-1.6, 1.6, -.6, .32, z - T - 1.3, z - T, '#b9b2a4', CONCRETE), bx(-2.0, 2.0, -.6, .1, z - T - 1.8, z - T, '#b9b2a4', CONCRETE), lantern((-1.45, 2.9, z - T - .3), 1.5), lantern((1.45, 2.9, z - T - .3), 1.5), drift(-5.6, -4.1, -4.2, 8.8, 1.3, 3), drift(4.1, 5.6, -4.2, 8.8, 1.2, 5), drift(-4, 4, 8.6, 10.2, 1.4, 6))
    m.extra = dict(lamps=[[-1.45, 2.9, z - T - .3, .6], [1.45, 2.9, z - T - .3, .6]]); return m
def mountain_hut():
    """High refuge: squared stone, painted shutters, standing-seam roof, terrace, flag."""
    m = Model('mountainHut'); W, D = 6.6, 4.2; ST = '#b0a797'; R, E = 9.3, 6.4; sl = (R - E) / D
    m.add(bx(-W, W, -3, 6.5, -D, D, ST, STONE)); m.both(Part([(W, 6.5, -D), (W, 6.5, D), (W, 9.1, 0)], [(0, 1, 2)[::-1]], ST, STONE, 20)); g = gable(-D - .7, D + .7, -W - .7, W + .7, R - sl * (D + .7), R, .14, '#7d4a3a', TIN, 6, 8, edge='#5a4030', snow=.5, seed=4, along='x'); m.add(g)
    def win(x, y, a=0, at=(0, 0, -D), w=.85, h=1.15):
        o = window(w, h, (x, y, -.04), '#efe9dc', nx=2, ny=3) + [bx(x - w/2 - .16, x + w/2 + .16, y + h/2 + .06, y + h/2 + .3, -.10, 0, '#d8d0c0', CONCRETE)]
        for s in (-1, 1):  # shutters with the old diagonal flame pattern
            a0, a1 = sorted((x + s * (w/2 + .12), x + s * (w/2 + .56))); y0, y1 = y - h/2, y + h/2; o += [bx(a0, a1, y0, y1, -.08, -.02, '#efe9dc', ENAMEL), Part([(a0, y0, -.085), (a1, y0, -.085), (a1 if s > 0 else a0, y1, -.085)], [(2, 1, 0)], '#b3201c', ENAMEL, 20)]
        return turn(o, a, at)
    for x in (-5.2, -2.6, 2.6, 5.2): m.add(win(x, 1.9), win(x, 4.9))
    m.add(win(0, 4.9), door(1.25, 2.2, (0, .2, -D - .02), '#6a3f26', '#8a6240'), bx(-1.1, 1.1, 2.6, 2.75, -D - 1.1, -D, '#7d4a3a', TIN), pillow((-1.1, 2.75, -D - 1.1), (1.1, 2.75, -D - 1.1), (1.1, 2.75, -D), (-1.1, 2.75, -D), .3, 6, 5, 3)); m.both(bar((1.0, 1.7, -D), (1.0, 2.6, -D - 1.0), .1, .1, '#5a4030', WOODY))
    for s in (-1, 1):
        for z in (-1.8, 1.8): m.add(win(z, 1.9, -90 * s, (s * W, 0, 0)), win(z, 4.9, -90 * s, (s * W, 0, 0)))
        m.add(win(0, 7.4, -90 * s, (s * W, 0, 0), .7, .8)) 
    for x in (-5.2, -2.6, 0, 2.6, 5.2): m.add(win(x, 4.9, 180, (0, 0, D)))
    # dormers, chimney, terrace, flag
    for x in (-3.2, 3.2): m.add(bx(x - .75, x + .75, 6.8, 8.2, -D + .6, -D + 2.4, '#8a6240', WOODX), window(.9, .75, (x, 7.65, -D + .58), '#efe9dc'), [p.move(x, 0, 0) for p in gable(-1.1, 1.1, -D + .15, -D + 3, 7.95, 8.75, .1, '#7d4a3a', TIN, 3, 3, edge='#5a4030', snow=.35, seed=6)])
    m.add(bx(-1.7, -.8, 8, 10.6, .4, 1.3, ST, STONE), bx(-1.8, -.7, 10.6, 10.75, .3, 1.4, '#77726c', CONCRETE), pillow((-1.8, 10.75, 1.4), (-.7, 10.75, 1.4), (-.7, 10.75, .3), (-1.8, 10.75, .3), .25, 5, 5, 5)); m.add(bx(-7.4, 7.4, -3, .12, -D - 3.2, -D, '#9a958c', STONE)); m.both(rail_fence(1.4, 7.3, .12, -D - 3.1, '#8a6240', .95, 1.9, 'x', False))
    m.add(tube([(6.2, 0, -D - 2.6), (6.2, 7.4, -D - 2.6)], [.06, .035], 7, '#d8dde2', ENAMEL)); P = [(6.24 + 1.5 * u, 7.25 - 1.5 * v, -D - 2.6) for v in np.linspace(0, 1, 5) for u in np.linspace(0, 1, 6)]; fl = Part(P, [(j * 6 + i, j * 6 + i + 1, j * 6 + i + 7, j * 6 + i + 6) for j in range(4) for i in range(5)], '#d5161c', FLAG, 180); fl.hang = lambda q: .8 * (q[0] - 6.24) / 1.5; b2 = fl.copy(); b2.f = [q[::-1] for q in fl.f]; b2.hang = fl.hang; b2.v = fl.v + V(0, 0, .004); m.add(fl, b2)
    for a, b, c, d in ((6.86, 7.12, 6.1, 6.95), (6.565, 7.415, 6.395, 6.655)):
        for dz, o in ((-.012, 1), (.016, -1)): P = [(a + (b - a) * u, c + (d - c) * v, -D - 2.6 + dz) for v in (0, 1) for u in np.linspace(0, 1, 4)]; q = Part(P, [(i, i + 1, i + 5, i + 4)[::-o] for i in range(3)], '#ffffff', FLAG, 180); q.hang = fl.hang; m.add(q)
    lp = [(-.95, 2.3, -D - .25), (.95, 2.3, -D - .25)]; m.add([lantern(q, 1.2) for q in lp], icicles(-W - .5, W + .5, R - sl * (D + .7) - .16, -D - .68, 24, 5, (.15, .8)), drift(-W - 1.6, -W, -D, D, 1.5, 3), drift(W, W + 1.6, -D, D, 1.3, 5), drift(-W, W, D, D + 2, 2.0, 6)); m.extra = dict(lamps=[[*q, .5] for q in lp]); return m
def turf_house():
    """Row of three gabled timber fronts set in turf walls, grass showing through the snow."""
    m = Model('turfHouse'); TU, BKB = '#6d6a3a', '#3b2f28'; D0, D1 = -3.3, 4.2; r = random.Random(3)
    for k, cx in enumerate((-4.8, 0, 4.8)):
        w, E, R = 1.75, 2.1, 4.35; top = lambda x: R - (R - E) / (w + .15) * abs(x) - .1
        m.add([p.move(cx, 0, 0) for p in boards(-w, w, .1, 6, D0, BKB if k != 1 else '#7a2a20', True, .22, .04, 5 + k, top=top, amt=.2)]); W_ = '#ece6da'
        for s in (-1, 1): m.add(bar((cx, R - .04, D0 - .10), (cx + s * (w + .25), E - .14, D0 - .10), .05, .20, W_, ENAMEL), bx(*sorted((cx + s * (w - .02), cx + s * (w + .10))), 0, E, D0 - .09, D0, W_, ENAMEL))
        m.add(door(.85, 1.75, (cx + (0 if k == 1 else -.55), .15, D0 - .04), '#2f5d43' if k != 1 else '#ece6da', W_, k == 1), window(.62, .75, (cx + (.65 if k != 1 else 0), 1.45 if k != 1 else 2.95, D0 - .05), W_, nx=2, ny=3))
        if k != 1: m.add(window(.5, .5, (cx, 2.85, D0 - .05), W_))
        # turf roof: lumpy, thick, rounded over the walls
        v, f = [], []; nx, nz = 14, 9
        for i in range(nz + 1):
            z = D0 - .12 + (D1 - D0 + .2) * i / nz
            for j in range(nx + 1):
                t = j / nx * 2 - 1; x = t * 2.42; a = abs(x); y = R + .28 - .95 * a - .5 * max(0, a - 1.7) ** 2 * 1.2 + .22 * (1 - min(1, a / .5)) * -1 + .10 * sin(z * 2.1 + x * 3 + k) + r.uniform(-.05, .05); y = max(y, .9) if a > 2.3 else y; v.append((cx + x, y * (1 if 0 < i < nz else .985) - (.55 if i == nz else 0), z))
        for i in range(nz):
            for j in range(nx): a = i * (nx + 1) + j; f.append((a, a + nx + 1, a + nx + 2, a + 1))
        m.add(Part(v, f, TU, TURF, 60)); e = [(v[j], (v[j][0], max(.0, v[j][1] - .34 - .1 * (abs(j - 7) > 4)), D0 - .06)) for j in range(nx + 1)]; m.add(Part([p for q in e for p in q], [(2*j, 2*j+2, 2*j+3, 2*j+1)[::1] for j in range(nx)], '#4f4a2c', TURF, 40))
        m.add(Part([(cx - 2.2, .3, D1 + .1), (cx + 2.2, .3, D1 + .1), (cx + 2.2, 1.9, D1), (cx, 4.0, D1), (cx - 2.2, 1.9, D1)], [(0, 1, 2, 3, 4)], TU, TURF, 20))
        for s in (-1, 1): P = lambda q, z: (cx + s * q, R + .33 - .95 * q - .02, z); q = [P(1.55, D0 + .3), P(1.55, D1 - .2), P(.1, D1 - .2), P(.1, D0 + .3)]; m.add(pillow(*q, .20, 9, 6, 5 + k * 2 + s, .75, 4, .02))
    # turf and stone walls between the gables
    for x in (-7.0, -2.4, 2.4, 7.0):
        w = .72
        for i in range(8):
            y = .02 + i * .27; g = y / 2.2; off = [(-w + .10 * g, 0), (w - .10 * g, 0)]
            for j in range(3): a = x - w + 2 * w * j / 3; m.add(box(2 * w / 3 - .03, .25, .30, '#6a655c' if i < 4 else '#5d5a33', ROCK if i < 4 else TURF, (a + w / 3 + (.06 if i % 2 else -.04), y + .12, D0 + .02 + .05 * r.random()), .05))
        m.add(bx(x - w, x + w, -1.5, 2.1, D0 + .1, D1, '#5d5a33', TURF))
    m.both(bx(7.0, 7.75, -1.5, 1.7, D0 + .1, D1, '#5d5a33', TURF)); m.add(drift(-9, -7.6, D0, D1 + .4, 1.4, 3), drift(7.6, 9, D0, D1 + .4, 1.2, 5), drift(-7, 7, D1, D1 + 1.8, 1.8, 6)); lp = [(-5.95, 2.0, D0 - .22), (.75, 2.0, D0 - .22), (3.75 - .1, 2.0, D0 - .22)]; m.add([lantern(q, 1.0) for q in lp]); m.extra = dict(lamps=[[*q, .45] for q in lp]); return m
def lighthouse():
    """Icelandic coast light: square concrete tower in yellow-orange, gallery, red lantern room."""
    m = Model('lighthouse'); O = '#e8901c'
    m.add(loft([[(sx * w, y, sz * w) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))][::-1] for y, w in ((-2.5, 2.25), (0, 2.2), (10.8, 1.75))], O, PLASTER, True, False, 30)); m.add(bx(-2.35, 2.35, -2.5, .6, -2.35, 2.35, '#8d8880', STONE))
    for a in range(4):
        for s in (-1, 1): m.add(turn([bar((s * 2.12, .6, -2.18), (s * 1.70, 10.8, -1.76), .34, .12, '#f0eadc', PLASTER, (0, 0, 1))], a * 90, (0, 0, 0)))
        for y in (3.4, 6.2, 9.0): w = 2.2 - .45 * y / 10.8; m.add(turn(window(.62, .95, (0, y, -w - .02), '#f0eadc', nx=2, ny=2), a * 90, (0, 0, 0))) if a != 0 or y > 3.5 else None
    m.add(door(1.0, 2.1, (0, .6, -2.20), '#7a2a20', '#f0eadc', False), bx(-.9, .9, -1, .55, -3.3, -2.3, '#9a958c', CONCRETE), bx(-2.35, 2.35, 10.8, 11.1, -2.35, 2.35, '#f0eadc', PLASTER), bx(-2.05, 2.05, 10.55, 10.8, -2.05, 2.05, '#f0eadc', PLASTER))
    for a in range(4): m.add(turn(rail_fence(-2.25, 2.25, 11.1, -2.25, '#f0eadc', 1.0, 1.1, 'x', False, STEEL), a * 90, (0, 0, 0)))
    m.add(lathe([(1.35, 11.1), (1.35, 12.3)], 12, '#c8281e', ENAMEL, angle=20), lathe([(1.28, 12.3), (1.28, 14.0)], 12, '#101a20', GLASS, angle=20), lathe([(1.55, 14.0), (1.55, 14.12), (1.1, 14.75), (.35, 15.2), (.22, 15.25), (.22, 15.5), (0, 15.62)], 12, '#c8281e', ENAMEL, angle=30), lathe([(1.31, 12.65), (1.33, 12.7), (1.33, 13.6), (1.31, 13.65)], 12, '#fff0c8', LAMP, angle=60)); 
    for i in range(12): a = 2 * pi * i / 12; m.add(bar((1.34 * cos(a), 12.3, 1.34 * sin(a)), (1.34 * cos(a), 14.0, 1.34 * sin(a)), .06, .06, '#c8281e', ENAMEL, (cos(a), 0, sin(a))))
    m.add(tube([(0, 15.6, 0), (0, 16.6, 0)], .025, 5, '#d8dde2', STEEL), drift(-2.3, 2.3, 2.35, 4.2, 1.4, 3), drift(-4, -2.35, -2.2, 2.2, 1.0, 4), drift(2.35, 3.8, -2.2, 2.2, .8, 5)); m.extra = dict(lamps=[[0, 13.2, 0, 4.5, '#ffe2a8']]); return m
def wreck_plane():
    """An old twin-engined transport, wings gone, sunk in the sand and snow. Nose at -z, broken off behind the door."""
    m = Model('wreckPlane'); AL = '#b4b9bb'; r = random.Random(5); n = 20; cy = .95
    st = [(-8.6, .42, .45, .40), (-8.35, .72, .78, .48), (-7.8, 1.0, 1.05, .62), (-7.0, 1.18, 1.25, .78), (-6.2, 1.27, 1.42, .92), (-5.4, 1.30, 1.34, .92), (-4.4, 1.31, 1.33, .95), (-3.0, 1.31, 1.33, .95), (-1.6, 1.31, 1.33, .95), (-.2, 1.31, 1.33, .95), (1.2, 1.31, 1.33, .95), (2.6, 1.31, 1.33, .95), (4.0, 1.28, 1.31, .97), (5.4, 1.20, 1.24, 1.02), (6.6, 1.08, 1.12, 1.10), (7.6, .98, 1.02, 1.17)]
    rings = [[(w * cos(a), c + h * sin(a), z + (.0 if i < len(st) - 1 else .35 * r.uniform(-1, 1))) for a in [2 * pi * j / n for j in range(n)]] for i, (z, w, h, c) in enumerate(st)]; P = [p for q in rings for p in q]; F, G = [], []; hole = set()
    win = [(i, j) for i in (6, 7, 8, 9, 10, 11) for j in (1, 8)]; torn = {(10, 5), (11, 5), (11, 6), (4, 13), (13, 3), (14, 4), (14, 3), (2, 6)}
    for i in range(len(st) - 1):
        for j in range(n):
            q = (i*n+j, (i+1)*n+j, (i+1)*n+(j+1) % n, i*n+(j+1) % n)
            if (i, j) in torn: continue
            F.append(q[::-1])
    p = Part(P, F, AL, STEEL, 40); shade(p, lambda q: .72 + .28 * sin(q[2] * 2.3 + q[0]) ** 2 if q[1] > .7 else .62); m.add(p); inn = Part([V(0, cy, 0) * V(1, 1, 0) + (V(*q) - V(0, cy, 0)) * V(.965, .965, 1) for q in P], [q[::-1] for q in F], '#3b4238', PLASTIC, 40); m.add(inn)
    for z in np.arange(-6.2, 7.2, 1.1):  # skin joints and ribs inside
        k = [s for s in st if s[0] <= z][-1]; m.add(tube([(k[1] * 1.004 * cos(a), k[3] + k[2] * 1.004 * sin(a), z) for a in np.linspace(-.3, pi + .3, 15)], .012, 3, '#8d9396', STEEL, False), tube([(k[1] * .95 * cos(a), k[3] + k[2] * .95 * sin(a), z) for a in np.linspace(-.3, pi + .3, 11)], .03, 4, '#59604f', PLASTIC, False))
    m.add(Part([(.42 * cos(2 * pi * j / n), .40 + .45 * sin(2 * pi * j / n), -8.6) for j in range(n)], [tuple(range(n))], '#4a4f4e', STEEL))
    for s in (-1, 1):
        for i in range(6): z = -4.0 + i * 1.25; w = 1.312 * cos(.33); m.add(Part([V(s * (w + .012), 1.38, z) + V(-s * .10 * (sin(t) > 0) * sin(t), .22 * sin(t), .18 * cos(t)) for t in np.linspace(0, 2 * pi, 11)[:-1]], [tuple(range(10))[::-s]], '#0a0c0e', GLASS, 20))
        m.add(Part([(s * .10, 2.24, -6.62), (s * .92, 1.86, -6.42), (s * 1.02, 1.50, -6.75), (s * .16, 1.60, -7.30)], [(0, 1, 2, 3)[::s]], '#0a0c0e', GLASS, 20))
        # wing root stubs and the empty engine nacelle
        P2 = [[(s * x, .62 + (.05 * (x - 1.2)) + t * (.30 - .05 * (x - 1.2)), -3.1 + (x - 1.2) * .22 + 3.3 * (1 - (x - 1.2) * .05) * c) for c, t in ((0, 0), (.06, .8), (.3, 1.05), (.65, .7), (1, .05), (.6, -.45), (.25, -.6), (.05, -.45))][::s] for x in (1.0, 2.4, 3.6, 5.2 + .4 * s)]; m.add(loft(P2, AL, STEEL, True, True, 40)); m.add(lathe([(.62, -1.35), (.70, -.9), (.70, .3), (.55, 1.0), (.3, 1.5)], 14, AL, STEEL, angle=40).rot('X', 90).move(s * 3.3, .62, -2.7), lathe([(0, 0), (.6, 0)], 14, '#2a2622', MATTE).rot('X', -90).move(s * 3.3, .62, -3.98))
        for a in range(6): m.add(tube([(s * 3.3, .62, -4.02), (s * 3.3 + .42 * cos(a * pi / 3), .62 + .42 * sin(a * pi / 3), -3.95)], .06, 5, '#4a3a2c', STEEL))
    m.add(bx(1.24, 1.345, .35, 1.95, 4.0, 4.98, '#0b0c0d', PLASTIC), tube([(.9, .2, 7.7), (1.4, .9, 8.6), (1.1, 1.5, 8.9)], .02, 4, '#3a3f45', STEEL), rect((.2, .28, 8.9), (.8, .05, .1), (-.1, .02, .5), AL, STEEL)); m.add(drift(-3.2, -1.05, -8.5, 7.8, .95, 3), drift(1.05, 3.0, -8.5, 7.8, .75, 5), pillow((-.9, 2.18, 5), (.9, 2.18, 5), (.9, 2.18, -5.4), (-.9, 2.18, -5.4), .16, 6, 14, 3, .5, 4)); return m
def geothermal_pipe():
    m = Model('geothermalPipe'); S_ = '#b9c0c4'
    for x in (-.0,): m.add(tube([(x, 1.05, -6), (x, 1.05, 6)], .42, 16, S_, STEEL, False, 60))
    for z in np.arange(-6, 6.01, 1.2): m.add(lathe([(.425, -.05), (.45, -.03), (.45, .03), (.425, .05)], 16, '#8d9599', STEEL, angle=30).rot('X', 90).move(0, 1.05, z))
    for z in (-4.5, -1.5, 1.5, 4.5): m.add(loft([[(sx * a, y, z + sz * b) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))][::-1] for y, a, b in ((-1.2, .5, .4), (.0, .46, .36), (.62, .34, .2))], '#9c9a94', CONCRETE, True, True, 30), tube([(.46 * cos(a), 1.05 + .46 * sin(a), z) for a in np.linspace(-.5, pi + .5, 13)], .03, 5, '#5a5f63', STEEL))
    m.add(cyl(.14, .5, 10, '#7d8589', STEEL, (0, 1.4, 3.2)), cyl(.24, .06, 12, '#7d8589', STEEL, (0, 1.6, 3.2))); m.add(tube([(.26 * cos(a), 1.98, 3.2 + .26 * sin(a)) for a in np.linspace(0, 2 * pi, 15)], .024, 5, '#c8281e', ENAMEL, False), bar((-.25, 1.98, 3.2), (.25, 1.98, 3.2), .04, .03, '#c8281e', ENAMEL), bar((0, 1.98, 2.95), (0, 1.98, 3.45), .04, .03, '#c8281e', ENAMEL), cyl(.03, .4, 6, '#d8dde2', STEEL, (0, 1.6, 3.2)))
    m.add(tube([(.8, .28, -6), (.8, .28, 6)], .14, 9, '#8d6a4a', STEEL, False, 60)); return m
FNS = [(torii, {}), (stone_lantern, dict(dist=.5, light=1.5)), (onsen, dict(dist=1.4)), (machiya, dict(dist=2)), (lambda: komainu('komainuA', True), dict(dist=.4)), (lambda: komainu('komainuB', False), dict(dist=.4)), (prayer_flags, dict(rays=8, half=False)), (chorten, dict(dist=1.2, half=False)), (wood_hut, dict(dist=1.8)), (expedition_tent, dict(dist=.8)), (oxygen_pile, dict(dist=.3)), (chalet, dict(dist=2.2)), (church, dict(dist=1.1, floor=.45)), (mountain_hut, dict(dist=2, half=False)), (turf_house, dict(dist=1.5)), (lighthouse, dict(dist=1.6)), (wreck_plane, dict(dist=1.2, half=False)), (geothermal_pipe, {})]
if __name__ == '__main__': save('scenery_culture.glb', FNS)
