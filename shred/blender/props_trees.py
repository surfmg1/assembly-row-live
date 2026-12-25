"""Bare street trees (3 variants, each with a far version and a cloud of string-light points), pines, the big Christmas tree."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_lib import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'props_trees.glb')
BARK, TWIG, SNOWC = '#4a3b30', '#54433a', '#f4f7fb'

class Tree:
    def __init__(s, seed, height, spread, vase):
        s.r = random.Random(seed); s.h = height; s.spread = spread; s.vase = vase; s.limbs = []  # (points, radii, level)
        r = s.r; fork = r.uniform(1.9, 2.4); bend = r.uniform(-.12, .12)
        trunk = [V(0, -.25, 0), V(0, .12, 0), V(bend * .4, .8, bend * .2), V(bend, fork, -bend * .5)]
        s.limbs.append((trunk, [.2, .15, .118, .108], 0))
        n = 6; base = r.uniform(0, 6)
        for i in range(n):
            a = base + i * 2.4 + r.uniform(-.25, .25); up = s.vase + (0.5 if i == n - 1 else r.uniform(-.12, .16)); p = trunk[3] + V(0, -.28 + .07 * i, 0)
            s.grow(p, V(math.cos(a) * math.cos(up), math.sin(up), math.sin(a) * math.cos(up)), (height - fork) * r.uniform(.62, .8) * (1.05 if i == n - 1 else 1), .07 * r.uniform(.8, 1.1), 1)
    def grow(s, p, d, length, rad, lvl):
        r = s.r; seg = {1: 6, 2: 4, 3: 3, 4: 2}[lvl]; pts = [p]; d = d / np.linalg.norm(d); dirs = [d]; step = length / seg
        for i in range(seg):
            j = {1: .16, 2: .22, 3: .26, 4: .2}[lvl]; d = d + V(r.gauss(0, j), r.gauss(0, j * .7) + {1: .10, 2: .10, 3: .05, 4: 0}[lvl], r.gauss(0, j)); d /= np.linalg.norm(d); pts.append(pts[-1] + d * step); dirs.append(d)
        s.limbs.append((pts, [rad * (1 - .82 * i / seg) for i in range(seg + 1)], lvl))
        if lvl >= 4: return
        kids = {1: 6, 2: 5, 3: 7}[lvl]
        for k in range(kids):
            t = {1: .22, 2: .18, 3: .2}[lvl] + (1 - .22) * (k + r.uniform(.1, .9)) / kids; t = min(t, .97); f = t * seg; i = min(seg - 1, int(f)); q = pts[i] + (pts[i+1] - pts[i]) * (f - i); D = dirs[i+1]
            u = np.cross(D, V(0, 1, 0)); u = u / (np.linalg.norm(u) or 1); w = np.cross(D, u); a = k * 2.4 + r.uniform(-.6, .6); sp = r.uniform(.5, .85) * s.spread
            e = D * math.cos(sp) + (u * math.cos(a) + w * math.sin(a)) * math.sin(sp)
            s.grow(q, e, length * {1: .50, 2: .54, 3: .74}[lvl] * (1.15 - .55 * t) * r.uniform(.8, 1.2), rad * (1 - .7 * t) * .55, lvl + 1)
    def mesh(s, name, far=False):
        m = Model(name); r = random.Random(5); tv, tf, tc = [], [], []; b, w = lin(TWIG), lin(SNOWC)
        def blade(a, c, w0, col, tip=None):
            t = c - a; L = np.linalg.norm(t); side = np.cross(t / L, V(r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))); side /= np.linalg.norm(side) or 1; k = len(tv)
            if tip is None: tv.extend([a - side * w0, a + side * w0, c]); tf.append((k, k + 1, k + 2)); tc.extend([col] * 3)
            else: tv.extend([a - side * w0, a + side * w0, c + side * tip, c - side * tip]); tf.append((k, k + 1, k + 2, k + 3)); tc.extend([col] * 4)
        for i, (p, R, l) in enumerate(s.limbs):
            if l == 0:
                m.add(tube(p, R, 5 if far else 6, BARK, BARK_, caps=False))
                if not far:  # root flare and a collar of snow round the foot
                    m.add(lathe([(.62, -.12), (.42, .02), (.24, .10), (.13, .13)], 9, SNOWC, SNOW, angle=180))
            elif l == 1:
                if far: p, R = p[::2], R[::2]
                m.add(tube(p, R, 3 if far else 5, BARK, BARK_, caps=False))
                if not far:
                    for a, c, ra, rc in zip(p, p[1:], R, R[1:]):
                        d = (c - a) / np.linalg.norm(c - a)
                        if abs(d[1]) < .86: m.add(ridge(a, c, ra, rc))
            elif l == 2:
                if far:
                    for a, c, ra, rc in zip(p[:-1:2], p[2::2], R[:-1:2], R[2::2]): blade(a, c, ra * 1.25, b * .8, rc * 1.3); blade(a + V(0, ra, 0), c + V(0, rc, 0), ra * 1.1, w, rc * 1.2)
                else:
                    m.add(tube(p, R, 3, BARK, BARK_, caps=False))
            elif l == 3:
                if far:
                    if i % 4: blade(p[0], p[-1], .020, w if i % 2 else b)
                else:
                    blade(p[0], p[1], R[0] * 1.15 + .004, b, R[1] + .004); blade(p[1], p[-1], R[1] + .006, b); blade(p[0] + V(0, R[0] + .008, 0), p[-1] + V(0, R[1] + .004, 0), R[0] + .008, w)
            elif far:
                if i % 7 == 0: blade(p[0], p[-1] + (p[-1] - p[0]) * .6, .020, w if i % 2 else b)
            elif i % 4 < 3: blade(p[0], p[-1], .0088, w if i % 9 < 4 else b)
        t = Part(tv, tf, '#ffffff', BARK_, 1, uvec=np.array(tc)); m.add(t); return m
    def lights(s):
        out = []; r = random.Random(8)
        for p, R, l in s.limbs:
            if l > 2: continue
            turns, gap = {0: (3.4, .105), 1: (3.2, .115), 2: (1.6, .15)}[l]; P, T, N = frames(p); L = [0]
            for a, c in zip(P, P[1:]): L.append(L[-1] + np.linalg.norm(c - a))
            start = .35 if l == 0 else .05; end = L[-1] * (1 if l < 2 else .8); d = start; ph = r.uniform(0, 6)
            while d < end:
                i = max(k for k in range(len(P) - 1) if L[k] <= d); t = (d - L[i]) / (L[i+1] - L[i]); q = P[i] + (P[i+1] - P[i]) * t; rr = R[i] + (R[i+1] - R[i]) * t + .022; a = ph + d * turns * 2 * math.pi
                b = np.cross(T[i], N[i]); out.append(q + (N[i] * math.cos(a) + b * math.sin(a)) * rr); circ = math.hypot(1, 2 * math.pi * rr * turns); d += gap / circ * (1 if l else 1.0) * r.uniform(.8, 1.2)
        return out
from props_lib import BARK as BARK_
def ridge(a, c, ra, rc, k=1.1):
    """Snow lying along the top of a limb: a low rounded wedge."""
    d = (c - a) / np.linalg.norm(c - a); s = np.cross(d, V(0, 1, 0)); s /= np.linalg.norm(s) or 1; u = np.cross(s, d); v = []
    for p, r in ((a, ra), (c, rc)): v += [p - s * r * .92 + u * r * .35, p + u * (r * (1 + k * .7) + .012), p + s * r * .92 + u * r * .35]
    return Part(v, [(0, 3, 4, 1), (1, 4, 5, 2)], SNOWC, SNOW, 180)

def pine(name, h, seed, tiers, base_r, far=False, boughs=11, snow=.55, y0=.55):
    """Whorls of drooping boughs: each bough is a folded leaf shape, green below with a snow pillow on top."""
    r = random.Random(seed); m = Model(name); m.add(tube([V(0, -.2, 0), V(0, h * .97, 0)], [h * .02, .008], 5, '#3d2f26', BARK_, caps=False)); gv, gf, gc, gn = [], [], [], []; sv, sf, sn = [], [], []
    def tri(V3, N3, C3, to):
        n = np.cross(V3[1] - V3[0], V3[2] - V3[0]); o = (0, 1, 2) if n @ sum(N3) > 0 else (0, 2, 1); vv, ff, nn = to; k = len(vv); vv.extend(V3); nn.extend(N3); ff.append(tuple(k + i for i in o))
        if C3 is not None: gc.extend(C3)
    for t in range(tiers):
        k = t / (tiers - 1); gap = (h * .97 - y0) / (tiers - 1); yy = y0 + (h * .97 - y0) * (k ** .92); R = base_r * (1 - k) ** .88 + .10; n = max(4, round(boughs * (1 - k * .5)))
        for i in range(n):
            y = yy + gap * r.uniform(-.42, .42) * (1 - k); a = 2 * math.pi * (i + .5 * (t % 2) + r.uniform(-.2, .2)) / n; L = R * r.uniform(.78, 1.12); d = V(math.cos(a), 0, math.sin(a)); s = V(-math.sin(a), 0, math.cos(a)); droop = L * r.uniform(.28, .50); wd = min(L * .55, 3.6 * R / n) * r.uniform(.9, 1.15)
            sp = lambda u: d * L * u + V(0, y + L * .12 * (1 - u) - droop * u ** 1.5 + L * .10 * max(0, u - .7), 0); q = r.uniform(.75, 1.2); g0, g1, w = lin('#14291b') * q, lin('#456a45') * q, lin(SNOWC)
            nr = lambda p, o=0: (lambda e: e / np.linalg.norm(e))(d * .55 + s * o * .45 + V(0, .75, 0))
            if far:
                on = r.random() < snow + .25; c1 = w * .95 if on else g1
                tri([sp(0), sp(.55) - s * wd * .8 - V(0, L * .08, 0), sp(1)], [nr(0), nr(0, -1), nr(0)], [g0, c1 * .8, c1], (gv, gf, gn)); tri([sp(0), sp(1), sp(.55) + s * wd * .8 - V(0, L * .08, 0)], [nr(0), nr(0), nr(0, 1)], [g0, c1, c1 * .8], (gv, gf, gn)); continue
            # a spray: narrow fingers combed off a drooping spine
            for j in range(5):
                u = .08 + .175 * j + r.uniform(-.03, .03); ln = (.95 - .35 * abs(u - .35)) * (1.05 - u * .55)
                for sg in (-1, 1):
                    A, B, T = sp(u), sp(min(1, u + .19)), sp(min(1.0, u + .29)) + s * sg * wd * ln - V(0, L * .10 + wd * .10, 0); tri([A, B, T], [nr(0), nr(0), nr(0, sg)], [g0, g0 * 1.3, g1], (gv, gf, gn))
                    if r.random() < snow: e = V(0, .022 + L * .012, 0); M = (A + B) / 2; tri([A + (T - A) * .16 + e, B + (T - B) * .10 + e, M + (T - M) * .88 + e], [nr(0), nr(0), nr(0, sg)], None, (sv, sf, sn))
            tri([sp(.72) - s * wd * .16, sp(.72) + s * wd * .16, sp(1.08)], [nr(0)] * 3, [g0, g0, g1 * 1.1], (gv, gf, gn))
    p = Part(gv, gf, '#ffffff', MATTE, 120, uvec=np.clip(np.array(gc), 0, 1)); p.nrm = gn; m.add(p)
    if sv: p = Part(sv, sf, SNOWC, SNOW, 180); p.nrm = sn; m.add(p)
    return m

if __name__ == '__main__':
    g = Glb()
    for i, (seed, h, sp, vase) in enumerate([(11, 8.2, 1.0, .82), (27, 7.4, 1.12, .70)]):
        t = Tree(seed, h, sp, vase); g.model(t.mesh(f'tree{i}'), rays=14, dist=.8, floor=.45); g.model(t.mesh(f'tree{i}_far', True), rays=8, dist=.8, floor=.5); g.points(f'tree{i}_lights', t.lights())
    g.model(pine('pine0', 7.6, 3, 13, 1.95, snow=.42, boughs=10), rays=20, dist=1.1, floor=.3); g.model(pine('pine0_far', 7.6, 3, 10, 2.0, True, 8, snow=.42), rays=12, dist=1.1, floor=.4)
    g.model(pine('pine1', 5.6, 9, 11, 1.65, snow=.5, boughs=9), rays=20, dist=1.1, floor=.3); g.model(pine('pine1_far', 5.6, 9, 9, 1.7, True, 8, snow=.5), rays=12, dist=1.1, floor=.4)
    # 14 m Christmas tree
    H, BR = 14., 4.1; m = Model('xmasTree')  # greenery is two scaled copies of pine0, added in props.ts
    rnd = random.Random(4); surf = lambda y: BR * max(0, 1 - (y - 1.6) / (12.6 - 1.3)) ** .88 + .10
    m.add(lathe([(2.0, 0), (2.0, .55), (1.86, .62), (1.86, .5), (0, .5)], 18, '#7a5a3c', MATTE), lathe([(1.86, .5), (1.2, .72), (0, .8)], 18, SNOWC, SNOW, angle=180))
    for k in range(74):
        y = 1.5 + 10.4 * (k / 74) ** 1.15; a = k * 2.39996; R = surf(y) * .93; s = .19 if k % 3 else .27; s *= 1 - .3 * k / 74
        m.add(ball(s, ['#c8161d', '#e0a526', '#c9ced6', '#1f5fb0'][k % 4], CHROME if k % 4 == 2 else BRASS if k % 4 == 1 else ENAMEL, (R * math.cos(a), y, R * math.sin(a)), 8, 5))
    def star(r1, r2, d, at, col, cls):
        v = [(0, 0, d), (0, 0, -d)] + [((r1 if i % 2 == 0 else r2) * math.sin(i * math.pi / 5), (r1 if i % 2 == 0 else r2) * math.cos(i * math.pi / 5), 0) for i in range(10)]
        return Part(v, [(0, 2 + (i + 1) % 10, 2 + i) for i in range(10)] + [(1, 2 + i, 2 + (i + 1) % 10) for i in range(10)], col, cls, 1).move(*at)
    m.add(star(.85, .36, .2, (0, 13.35, 0), '#ffd27a', LAMP), cyl(.05, .6, 6, '#c9a24a', BRASS, (0, 12.4, 0)))
    g.model(m, rays=16, dist=1.4, floor=.3)
    pts = []; tot = 760
    for k in range(tot):
        y = 1.35 + 11.2 * (k / tot) ** 1.25; a = 2 * math.pi * 9 * (k / tot) + rnd.gauss(0, .05); y += rnd.gauss(0, .09) if k % 4 else rnd.uniform(-.5, .5); y = min(12.6, y); R = surf(y) * rnd.uniform(.88, 1.0) + .04; pts.append((R * math.cos(a), y, R * math.sin(a)))
    g.points('xmasTree_lights', pts); g.save(OUT)
