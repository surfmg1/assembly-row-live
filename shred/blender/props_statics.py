"""Street furniture, rails, ice huts, signals, the token coin. Fronts face -z unless noted."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_lib import *
from props_trees import pine
import props_vehicles as PV
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'props_statics.glb')
BLK, STL, SN, WARM, ORG = '#121315', '#a9aeb4', '#f4f7fb', '#ffe0ae', '#f2560d'
sin, cos, pi = math.sin, math.cos, math.pi
def arcpts(c, r, a0, a1, n, plane='zy'):
    out = []
    for i in range(n + 1): a = math.radians(a0 + (a1 - a0) * i / n); out.append(V(0, c[1] + r * sin(a), c[0] + r * cos(a)) if plane == 'zy' else V(c[0] + r * cos(a), c[1] + r * sin(a), 0))
    return out
def flat(poly, z, col, cls, face=1):
    """Flat polygon in x, y facing +z (face 1) or -z."""
    p = [(x, y, z) for x, y in poly]; a = sum(p[i][0] * p[(i+1) % len(p)][1] - p[(i+1) % len(p)][0] * p[i][1] for i in range(len(p)))
    return Part(p, [tuple(range(len(p)))[::1 if (a > 0) == (face > 0) else -1]], col, cls)
def bar(a, b, w, t, col, cls=STEEL, up=(0, 0, 1)):
    """Flat bar from a to b, width w, thickness t along `up`."""
    a, b, u = np.array(a, float), np.array(b, float), np.array(up, float); d = b - a; d /= np.linalg.norm(d); s = np.cross(u, d); s /= np.linalg.norm(s); u = np.cross(d, s); v = []
    for p in (a, b): v += [p - s * w / 2 - u * t / 2, p + s * w / 2 - u * t / 2, p + s * w / 2 + u * t / 2, p - s * w / 2 + u * t / 2]
    return Part(v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 6, 7)], col, cls, 20)

def lamp():
    m = Model('lamp'); m.add(lathe([(.25, -.3), (.25, .10), (.22, .14), (.20, .20), (.20, .55), (.17, .62), (.13, .72), (.115, .95), (.135, 1.0), (.115, 1.05), (.09, 1.15)], 14, BLK, ENAMEL, angle=35))
    n = 10; rings = [[(( .082 if k % 2 == 0 else .066) * q * cos(pi * k / n), y, (.082 if k % 2 == 0 else .066) * q * sin(pi * k / n)) for k in range(2 * n)][::-1] for y, q in ((1.12, 1), (6.05, .66))]
    m.add(loft(rings, BLK, ENAMEL, angle=20)); m.add(lathe([(.075, 5.98), (.08, 6.04), (.06, 6.10), (.045, 6.38), (.07, 6.44), (.05, 6.52), (.018, 6.62), (0, 6.70)], 10, BLK, ENAMEL, angle=50))
    arm = [V(0, 6.10, 0), V(0, 6.34, -.12), V(0, 6.50, -.42), V(0, 6.50, -.85), V(0, 6.40, -1.18), V(0, 6.22, -1.32), V(0, 6.06, -1.34)]; m.add(tube(arm, [.036, .034, .032, .030, .028, .026, .026], 7, BLK, ENAMEL))
    m.add(tube([V(0, 5.72, -.06), V(0, 5.92, -.42), V(0, 6.18, -.62), V(0, 6.46, -.62)], .016, 5, BLK, ENAMEL), tube([V(0, 6.30, -.12), V(0, 6.12, -.24), V(0, 6.05, -.12), V(0, 6.14, -.06)], .012, 5, BLK, ENAMEL))
    at = (0, 0, -1.34); m.add(lathe([(.02, 6.12), (.065, 6.10), (.07, 5.98), (.10, 5.93), (.135, 5.84), (.17, 5.76), (.27, 5.68), (.275, 5.655)], 14, BLK, ENAMEL, at, 45), lathe([(.265, 5.655), (.16, 5.75), (0, 5.78)][::1], 14, '#e8e2d2', ENAMEL, at, 50))
    m.add(lathe([(0, 5.53), (.07, 5.55), (.115, 5.62), (.12, 5.70), (.10, 5.76)], 10, WARM, LAMP, at, 80))
    m.add(bar((-.42, 4.55, 0), (.42, 4.55, 0), .025, .025, BLK, ENAMEL)); m.both(ball(.028, BLK, ENAMEL, (.43, 4.55, 0), 6, 4))
    m.add(snowcap(lambda x, z: 5.72 + max(0, .20 * (1 - math.hypot(x, z + 1.34) / .26)), -.22, .22, -1.56, -1.12, .05, 5, 5, 2.2, .01, 2)); m.add(lathe([(.62, -.05), (.44, .06), (.27, .15), (.20, .20)], 10, SN, SNOW, angle=180))
    m.extra = dict(lamps=[[0, 5.60, -1.34]]); return m
def lot_lamp():
    m = Model('lotLamp'); m.add(cyl(.32, 1.05, 14, '#a5a49f', MATTE, (0, -.25, 0), .03), lathe([(.17, .80), (.17, .86), (.10, .90)], 10, '#2c2a28', ENAMEL), tube([(0, .8, 0), (0, 9.6, 0)], [.085, .05], 8, '#2c2a28', ENAMEL))
    m.add(bar((-.75, 9.45, 0), (.75, 9.45, 0), .06, .06, '#2c2a28', ENAMEL)); m.both(box(.62, .10, .36, '#2c2a28', ENAMEL, (1.02, 9.46, 0), .03), box(.50, .02, .27, '#fff0d8', LAMP, (1.04, 9.40, 0), 0), snowcap(lambda x, z: 9.51, .74, 1.30, -.16, .16, .08, 5, 4, 4, .02, 2))
    m.add(lathe([(.75, -.05), (.52, .10), (.36, .18), (.30, .22)], 10, SN, SNOW, angle=180)); m.extra = dict(lamps=[[1.04, 9.3, 0], [-1.04, 9.3, 0]]); return m
def bench():
    m = Model('bench'); W = 1.72
    for x in (-.74, .74):
        m.add(tube([(x, 0, -.24), (x, .22, -.20), (x, .42, -.24), (x, .44, .16), (x, .86, .30)], .022, 5, BLK, ENAMEL), tube([(x, .43, .12), (x, .20, .16), (x, 0, .30)], .022, 5, BLK, ENAMEL), tube([(x, .44, -.22), (x, .62, -.24), (x, .66, -.16), (x, .64, .20)], .018, 5, BLK, ENAMEL))
    for i in range(6): m.add(box(W, .025, .060, '#241d19', PLASTIC, (0, .455, -.24 + .078 * i), .008))
    for i in range(5): t = i / 4; m.add(box(W, .058, .022, '#241d19', PLASTIC, (0, .53 + .30 * t, .185 + .10 * t), .008).xf(np.eye(4)))
    m.add(snowcap(lambda x, z: .468, -.84, .82, -.27, .17, .19, 9, 5, 5, .02, 3), snowcap(lambda x, z: .86, -.84, .84, .24, .34, .09, 8, 3, 6, .02, 5)); return m
def truss():
    m = Model('truss'); R1, R2 = '#6e3a22', '#5b2f1d'; D = .34; X0, X1 = 3.55, 4.42; TOP = 9.72; B0 = 8.42
    def cross(ax, ay, bx, by, z): return [bar((ax, ay, z), (bx, by, z), .075, .018, R2, ENAMEL), bar((ax, by, z + .02), (bx, ay, z + .02), .075, .018, R2, ENAMEL)]
    def plate(x, y, w, h, z):
        s = 1 if z > 0 else -1; out = [box(w, h, .02, R1, ENAMEL, (x, y, z + s * .012), 0)]
        for a in (-1, 1):
            for b in (-1, 1): out.append(lathe([(.034, 0), (0, .024)], 4, R1, ENAMEL).rot('X', 90 * s).move(x + a * w * .34, y + b * h * .34, z + s * .022))
        return out
    P = []
    for x in (X0, X1):
        for z in (-D, D): P.append(box(.11, B0 + 1.3 + .1, .11, R1, ENAMEL, (x, (B0 + 1.3) / 2 - .05, z), .012))
    ys = [.35 + i * 1.345 for i in range(7)]
    for a, b in zip(ys, ys[1:]):
        for z in (-D, D): P += cross(X0, a, X1, b, z)
        for x in (X0, X1): P += [bar((x, a, -D), (x, b, D), .06, .015, R2, ENAMEL, (1, 0, 0))]
    for y in ys:
        for z in (-D, D): P.append(box(X1 - X0, .09, .05, R1, ENAMEL, ((X0 + X1) / 2, y, z), 0)); P += plate(X0, y, .22, .22, z * 1.17) + plate(X1, y, .22, .22, z * 1.17)
        P.append(box(.05, .09, 2 * D, R1, ENAMEL, (X0, y, 0), 0)); P.append(box(.05, .09, 2 * D, R1, ENAMEL, (X1, y, 0), 0))
    P.append(box(1.35, .62, 1.05, '#9a958c', MATTE, (3.985, .05, 0), .04)); P.append(snowcap(lambda x, z: .36, 3.33, 4.64, -.5, .5, .15, 5, 5, 4, .04, 3))
    # knee braces
    for z in (-D, D): P.append(bar((X0, 7.35, z), (2.45, B0, z), .10, .05, R1, ENAMEL))
    m.both(*P)
    for z in (-D, D):
        m.add(box(8.95, .15, .12, R1, ENAMEL, (0, B0, z), .012), box(8.95, .15, .12, R1, ENAMEL, (0, TOP, z), .012)); n = 6; xs = [-X0 + 2 * X0 * i / n for i in range(n + 1)]
        for a, b in zip(xs, xs[1:]): m.add(cross(a, B0 + .05, b, TOP - .05, z))
        for x in xs[1:-1]: m.add(box(.08, TOP - B0, .06, R1, ENAMEL, (x, (TOP + B0) / 2, z), 0), plate(x, TOP - .06, .24, .2, z * 1.19), plate(x, B0 + .06, .24, .2, z * 1.19))
    for i in range(7): x = -X0 + 2 * X0 * i / 6; m.add(box(.07, .07, 2 * D, R1, ENAMEL, (x, TOP, 0), 0), box(.07, .07, 2 * D, R1, ENAMEL, (x, B0, 0), 0))
    for z in (-D, D): m.add(snowcap(lambda x, zz: 9.79, -4.45, 4.45, z - .075, z + .075, .13, 14, 3, 9, .02, 4, .5))
    return m
def banner():
    m = Model('trussBanner'); W, y0, y1 = 3.05, 6.75, 8.15; n = 12; sag = lambda x: .10 * (x / W) ** 2 + .035 * sin(x * 2.1)
    for s, zz in ((1, .02), (-1, -.02)):
        r = [[(x, y, zz + .10 * sin(x * 1.3) + .05 * sin(y * 2 + x)) for x in [-W + 2 * W * i / n for i in range(n + 1)]] for y in (y0, (y0 + y1) / 2, y1)]; p = loft(r, '#12294d', MATTE, False, angle=180); m.add(p if s > 0 else Part(p.v, [q[::-1] for q in p.f], '#12294d', MATTE, 180))
        t = text('WINTERFEST', .92, '#f6f1e2', MATTE, 2, .012); t.move(0, 7.50, 0); deco = [t, text('ASSEMBLY ROW', .25, '#e6b04a', MATTE, 1, .004).move(0, 6.98, 0)]
        for sx in (-2.62, 2.62):
            for k in range(3): a = k * pi / 3; deco.append(flat([(sx + .20 * cos(a) - .016 * sin(a), 6.98 + .20 * sin(a) + .016 * cos(a)), (sx - .20 * cos(a) - .016 * sin(a), 6.98 - .20 * sin(a) + .016 * cos(a)), (sx - .20 * cos(a) + .016 * sin(a), 6.98 - .20 * sin(a) - .016 * cos(a)), (sx + .20 * cos(a) + .016 * sin(a), 6.98 + .20 * sin(a) - .016 * cos(a))], 0, '#f6f1e2', MATTE))
        for q in deco:
            if s < 0: q.rot('Y', 180)
            q.v[:, 2] = zz + .10 * np.sin(q.v[:, 0] * 1.3) + .05 * np.sin(q.v[:, 1] * 2 + q.v[:, 0]) + s * .035; m.add(q)
    for x in (-3.0, -1.5, 0, 1.5, 3.0): m.add(tube([(x, y1, .10 * sin(x * 1.3) + .05 * sin(y1 * 2 + x)), (x, 8.40, .0)], .012, 4, '#d8d2c0', MATTE, False))
    m.add(tube([(x, y1 + .01, .10 * sin(x * 1.3) + .05 * sin(y1 * 2 + x)) for x in [-W + 2 * W * i / n for i in range(n + 1)]], .028, 5, '#d8d2c0', MATTE)); return m
def cone():
    m = Model('cone'); m.add(box(.40, .045, .40, '#141416', MATTE, (0, .0225, 0), .012)); r = lambda y: .145 - .118 * y / .74
    ys = [.045, .24, .24, .40, .40, .47, .47, .57, .57, .74]; 
    for a, b, c in ((.045, .27, 0), (.27, .42, 1), (.42, .50, 0), (.50, .60, 1), (.60, .74, 0)): m.add(lathe([(r(a) + .003 * c, a), (r(b) + .003 * c, b)], 14, '#f3f1ec' if c else ORG, PLASTIC, angle=60))
    m.add(lathe([(.027, .74), (.02, .755), (.016, .73), (0, .70)], 10, ORG, PLASTIC)); m.add(snowcap(lambda x, z: .045, -.17, .05, -.18, .12, .035, 4, 4, 3, .02, 3)); return m
def barrel():
    m = Model('barrel'); m.add(lathe([(.37, 0), (.37, .05), (.30, .10)], 14, '#141416', MATTE))
    Y = [(.08, .285, 0), (.24, .285, 0), (.26, .27, 1), (.40, .27, 1), (.42, .255, 0), (.54, .255, 0), (.56, .24, 1), (.70, .24, 1), (.72, .225, 0), (.90, .225, 0), (.95, .19, 0), (.97, .16, 0)]
    for (a, r, c), (b, q, d) in zip(Y, Y[1:]): m.add(lathe([(r, a), (q, b)], 16, '#f3f1ec' if c and d else ORG, PLASTIC, angle=60))
    m.add(lathe([(.16, .97), (0, .97)], 14, ORG, PLASTIC), box(.20, .06, .05, '#1c1c1e', PLASTIC, (0, 1.0, 0), .01), snowcap(lambda x, z: .965, -.19, .19, -.19, .19, .10, 5, 5, 2.2, .01, 3))
    m.add(cyl(.085, .06, 12, '#ffa116', GLOW, (0, 0, 0), .012).rot('X', 90).move(0, 1.12, -.03), box(.17, .06, .06, '#1c1c1e', PLASTIC, (0, 1.02, 0), .01)); return m
def dumpster():
    m = Model('dumpster'); T = '#ffffff'; m.add(prism([(-.62, .16), (-.70, 1.12), (.66, 1.42), (.66, .16)], -.92, .92, T, WRAP, .02))
    m.both(box(.05, .10, 1.36, T, WRAP, (.935, 1.10, 0), .012).xf(np.eye(4)), box(.10, .16, .75, T, WRAP, (.98, .78, 0), .015), *[box(.05, .85, .06, T, WRAP, (.935, .62, z), .012) for z in (-.45, .45)])
    for x in (-.55, 0, .55): m.add(box(.07, .80, .05, T, WRAP, (x, .62, -.685), .012).rot('X', 0))
    for s in (-1, 1): m.add(prism([(-.76, 1.13), (-.76, 1.18), (.66, 1.49), (.66, 1.44)], s * .465 - .455, s * .465 + .455, '#17181a', PLASTIC, .012), box(.22, .03, .05, '#17181a', PLASTIC, (s * .46, 1.18, -.79), .008))
    for s in (-1, 1):
        for z in (-.45, .45): m.add(cyl(.075, .05, 10, '#17181a', MATTE).rot('Z', 90).move(s * .72 + .025, .075, z), box(.10, .08, .10, STL, STEEL, (s * .72, .14, z), .01))
    m.add(box(.50, .22, .01, '#efece4', PLASTIC, (-.0, .86, -.700), 0).rot('X', 0)); m.add(snowcap(lambda x, z: 1.18 + (z + .76) * .218, -.92, .90, -.74, .64, .24, 9, 7, 5, .03, 6)); return m
def hydrant():
    m = Model('hydrant'); C, S2 = '#b3201c', '#d9dadc'; m.add(lathe([(.17, -.1), (.17, .05), (.15, .06), (.115, .08), (.115, .50), (.15, .52), (.15, .56), (.12, .58)], 12, C, ENAMEL, angle=35), lathe([(.125, .58), (.12, .66), (.085, .73), (.035, .76), (.035, .80), (0, .80)], 12, S2, ENAMEL, angle=50))
    m.both(cyl(.055, .09, 8, C, ENAMEL, (0, 0, 0)).rot('Z', -90).move(.10, .40, 0), cyl(.065, .05, 6, S2, ENAMEL, bevel=.01).rot('Z', -90).move(.18, .40, 0)); m.add(cyl(.075, .08, 10, C, ENAMEL).rot('X', -90).move(0, .40, -.10), cyl(.085, .06, 6, S2, ENAMEL, bevel=.012).rot('X', -90).move(0, .40, -.17))
    m.add(snowcap(lambda x, z: .74, -.12, .12, -.12, .12, .12, 5, 5, 2.2, .06, 3), lathe([(.75, -.06), (.50, .10), (.30, .20), (.14, .22)], 12, SN, SNOW, angle=180))
    for i in range(6): y = .55 + i * .2; m.add(tube([(.10, y, .06), (.10, y + .2, .06)], .012, 5, '#e8e6e0' if i % 2 else '#d6231d', PLASTIC, False))
    m.add(Part([(.10, 1.72, .06), (.10, 1.50, .06), (.40, 1.55, .10), (.42, 1.70, .06)], [(0, 1, 2, 3), (3, 2, 1, 0)], '#e3261c', PLASTIC)); return m
def mailbox():
    m = Model('mailbox'); C = '#1d3f78'; pr = [(-.25, .22), (-.25, 1.02)] + [(-.25 * cos(a), 1.02 + .25 * sin(a)) for a in [pi * i / 8 for i in range(1, 8)]] + [(.25, 1.02), (.25, .22)]; m.add(prism(pr, -.27, .27, C, ENAMEL, .012, angle=35)); m.both(*[box(.06, .24, .06, C, ENAMEL, (.22, .12, z), .01) for z in (-.2, .2)], box(.012, .52, .36, C, ENAMEL, (.273, .62, 0), .005))
    m.add(box(.42, .17, .03, C, ENAMEL, (0, 1.10, -.247), .01).rot('X', 0), tube([(-.12, 1.02, -.27), (-.10, 1.02, -.31), (.10, 1.02, -.31), (.12, 1.02, -.27)], .010, 5, STL, STEEL, False), box(.36, .22, .012, '#e9e7df', PLASTIC, (0, .74, -.252), .003), box(.30, .03, .014, '#8c2a30', PLASTIC, (0, .79, -.253), 0), box(.24, .02, .014, C, PLASTIC, (0, .72, -.253), 0), box(.30, .02, .014, C, PLASTIC, (0, .68, -.253), 0))
    m.add(snowcap(lambda x, z: 1.02 + math.sqrt(max(0, .0625 - z * z * .92)), -.265, .265, -.19, .19, .15, 6, 6, 5, .03, 3)); return m
def chair():
    P = [tube([(-.19, 0, -.21), (-.18, .45, -.18), (-.18, .45, .18), (-.17, .62, .20), (-.15, .84, .25), (0, .88, .26), (.15, .84, .25), (.17, .62, .20), (.18, .45, .18), (.18, .45, -.18), (.19, 0, -.21)], .012, 5, BLK, ENAMEL)]
    for x in (-.17, .17): P.append(tube([(x, .45, .17), (x * 1.1, 0, .25)], .012, 5, BLK, ENAMEL, False))
    P.append(box(.37, .018, .37, BLK, ENAMEL, (0, .452, 0), .006)); P += [bar((x, .47, .19), (x * .9, .85, .255), .022, .006, BLK, ENAMEL) for x in (-.10, 0, .10)]
    P.append(snowcap(lambda x, z: .46, -.18, .18, -.17, .16, .12, 5, 5, 4, .02, 3)); return P
def cafe():
    m = Model('cafeTable'); m.add(lathe([(.26, 0), (.25, .03), (.05, .05), (.03, .08), (.03, .71), (.36, .72), (.38, .735), (.37, .75), (0, .75)], 16, BLK, ENAMEL, angle=35))
    for a, o in ((20, .72), (135, .78), (250, .70)):
        for p in chair(): m.add(p.move(0, 0, 0).rot('Y', 0).move(0, 0, o).rot('Y', a))
    m.add(tube([(0, .7, 0), (0, 2.66, 0)], .02, 6, '#c9c4b8', ENAMEL), lathe([(0, 2.66), (.03, 2.68), (.02, 2.73), (0, 2.75)], 6, '#c9c4b8', ENAMEL))
    n = 8; r = [[((q if k % 2 == 0 else q * .52) * cos(pi * k / n), y, (q if k % 2 == 0 else q * .52) * sin(pi * k / n)) for k in range(2 * n)][::-1] for y, q in ((1.12, .15), (1.16, .16), (1.55, .10), (1.62, .10), (2.2, .10), (2.62, .03))]; m.add(loft(r, '#ece8dd', MATTE, angle=50), lathe([(.10, 1.54), (.115, 1.58), (.10, 1.62)], 10, '#b9b2a2', MATTE))
    m.add(snowcap(lambda x, z: .75, -.36, .36, -.36, .36, .15, 7, 7, 2.1, .02, 7), snowcap(lambda x, z: 2.60 - math.hypot(x, z) * 2, -.08, .08, -.08, .08, .10, 4, 4, 2.2, .02, 7)); return m
def planter():
    m = Model('planter'); m.add(lathe([(.25, 0), (.28, .02), (.33, .30), (.37, .56), (.40, .58), (.40, .66), (.37, .66), (.35, .56), (0, .56)], 16, '#2b2e32', ENAMEL, angle=35), lathe([(.36, .60), (.2, .68), (0, .69)], 12, SN, SNOW, angle=180))
    t = pine('p', 1.75, 5, 8, .50, False, 9, .5, .16)
    for p in t.p: m.add(p.move(0, .52, 0))
    return m
def snowman():
    m = Model('snowman'); r = random.Random(3)
    def sb(R, y, sc=1.):
        p = ball(R, SN, SNOW, (0, 0, 0), 14, 9); n = np.linalg.norm(p.v, axis=1); f = 1 + .035 * np.sin(p.v[:, 0] * 9 / R * .4 + y * 5) * np.cos(p.v[:, 2] * 8 / R * .4) + .02 * np.sin(p.v[:, 1] * 12 / R * .4); p.v *= f[:, None]; return p.scale(1, .93, 1).move(0, y, 0)
    m.add(sb(.50, .40), sb(.37, 1.04), sb(.265, 1.52), lathe([(.85, -.05), (.62, .06), (.42, .14)], 14, SN, SNOW, angle=180))
    m.add(lathe([(.045, 0), (.03, .16), (0, .30)], 7, '#e8691a', MATTE, angle=60).rot('X', -90).move(0, 1.52, -.24))
    m.both(ball(.032, '#0c0c0d', PLASTIC, (.095, 1.60, -.235), 6, 4))
    for i in range(5): a = (i - 2) * .27; m.add(ball(.018, '#0c0c0d', PLASTIC, (.135 * sin(a) / .5 * .55, 1.405 + .05 * abs(a) ** 1.5, -.243 + .015 * abs(a)), 5, 3))
    for i in range(3): m.add(ball(.030, '#0c0c0d', PLASTIC, (0, 1.20 - i * .15, [-.335, -.372, -.36][i]), 6, 4))
    for s in (-1, 1):
        a = V(s * .33, 1.12, 0); b = V(s * .62, 1.32, -.08); c = V(s * .88, 1.44, -.12); m.add(tube([a, b, c], [.018, .014, .008], 5, '#3f2f24', MATTE), tube([b, b + V(s * .10, .17, .02)], [.010, .005], 4, '#3f2f24', MATTE), tube([c - V(s * .08, .03, 0), c + V(s * .05, .13, -.04)], [.008, .004], 4, '#3f2f24', MATTE))
    sc = '#b01a22'; m.add(lathe([(.215, 1.27), (.275, 1.29), (.285, 1.34), (.235, 1.38)], 14, sc, MATTE, angle=80), box(.13, .42, .04, sc, MATTE, (.15, 1.08, -.36), .012).rot('Z', 0), box(.132, .05, .045, '#f1ece0', MATTE, (.15, .95, -.36), .01), box(.10, .10, .07, sc, MATTE, (.14, 1.30, -.28), .02))
    m.add(lathe([(.30, 1.70), (.305, 1.725), (.20, 1.735), (.195, 2.00), (.18, 2.015), (0, 2.02)], 16, '#141417', MATTE, angle=35), lathe([(.203, 1.74), (.201, 1.80)], 16, sc, MATTE), snowcap(lambda x, z: 2.01, -.17, .17, -.17, .17, .06, 5, 5, 2.2, .01, 4)); return m
def cart_parts(lite=False):
    P = []; wire = '#b9bec4'
    # basket corners: bottom and top rings (z- is the nose)
    b = [(-.17, .50, -.42), (.17, .50, -.42), (.23, .44, .36), (-.23, .44, .36)]; t = [(-.22, .90, -.52), (.22, .90, -.52), (.29, .96, .42), (-.29, .96, .42)]; b, t = [V(*q) for q in b], [V(*q) for q in t]
    for k in ((0, .5, 1) if lite else (0, .2, .4, .6, .8, 1)):
        q = [x + (y - x) * k for x, y in zip(b, t)]
        for i in range(4): P.append(tube([q[i], q[(i+1) % 4]], .010 if k == 1 else .0045, 3, wire, STEEL, False))
    for i, n in ((0, 4), (1, 10), (2, 5), (3, 10)):
        if lite: n = n // 3
        for j in range(n): f = j / n; P.append(tube([b[i] + (b[(i+1) % 4] - b[i]) * f, t[i] + (t[(i+1) % 4] - t[i]) * f], .0045, 3, wire, STEEL, False))
    for j in range(2 if lite else 6): f = (j + .5) / (2 if lite else 6); P.append(tube([b[0] + (b[1] - b[0]) * f, b[3] + (b[2] - b[3]) * f], .0045, 3, wire, STEEL, False))
    P.append(tube([(-.27, .98, .52), (.27, .98, .52)], .019, 6, '#c22420', PLASTIC))
    for s in (-1, 1):
        P += [tube([(s * .29, .96, .40), (s * .27, .98, .52)], .012, 5, wire, STEEL, False), tube([(s * .23, .44, .36), (s * .24, .16, .44), (s * .20, .14, -.40), (s * .16, .50, -.42)], .012, 5, wire, STEEL, False)]
        for z, x in ((.42, .24), (-.40, .20)): P.append(cyl(.062, .03, 8 if not lite else 6, '#1a1b1d', MATTE).rot('Z', -90).move(s * x - .015, .062, z)); P.append(box(.045, .07, .05, STL, STEEL, (s * x, .125, z), 0))
    return P
def cart():
    m = Model('cart'); m.add(cart_parts()); m.add(snowcap(lambda x, z: .50, -.19, .19, -.38, .33, .14, 5, 6, 4, .03, 4)); return m
def corral():
    m = Model('cartCorral'); L = 2.4
    for s in (-1, 1):
        x = s * .95
        for y in (.45, .95): m.add(tube([(x, y, -L), (x, y, L)], .028, 6, STL, STEEL))
        for z in (-L, -.8, .8, L): m.add(tube([(x, 0, z), (x, .98, z)], .028, 6, STL, STEEL)); m.add(box(.14, .02, .14, STL, STEEL, (x, .01, z), 0))
        m.add(snowcap(lambda a, z: .975, x - .03, x + .03, -L, L, .05, 2, 9, 9, .01, 4, .6))
    m.add(tube([(-.95, .95, L), (.95, .95, L)], .028, 6, STL, STEEL), tube([(-.95, .45, L), (.95, .45, L)], .028, 6, STL, STEEL)); m.add(tube([(.95, .9, -L), (.95, 2.5, -L)], .024, 6, STL, STEEL), box(.62, .44, .02, '#1f5a35', ENAMEL, (.95, 2.28, -L - .03), .008), text('CARTS', .17, '#f4f2ea', ENAMEL, 1, .004).rot('Y', 180).move(.95, 2.33, -L - .045), text('RETURN HERE', .07, '#f4f2ea', ENAMEL, 1).rot('Y', 180).move(.95, 2.17, -L - .045))
    for i, z in enumerate((1.75, 1.43, 1.11, .79)):
        for p in cart_parts(True): m.add(p.move(-.32, 0, z))
    for p in cart_parts(True): m.add(p.rot('Y', 14).move(.42, 0, 1.3))
    m.add(snowcap(lambda x, z: .92, -.58, -.06, .35, 2.2, .10, 5, 7, 5, .06, 6)); m.add(snowcap(lambda x, z: 0, -1.35, 1.35, 1.2, 2.9, .28, 7, 6, 4, .05, 8)); return m
def buried():
    m = Model('buriedCar'); c = PV.car(PV.SED, True); r = random.Random(4)
    prof = [(-3.3, .02), (-2.85, .40), (-2.45, .78), (-1.5, 1.05), (-1.12, 1.10), (-.42, 1.60), (.2, 1.68), (.95, 1.62), (1.75, 1.22), (2.3, 1.16), (2.72, .62), (3.3, .02)]
    def H(x, z):
        n = .05 * sin(x * 2.7 + z * 1.9 + 1) + .05 * sin(z * 3.1 - x * 1.3) + .03 * sin(x * 6 + z * 5); base = curve(prof, z); cab = smooth((base - 1.08) / .45); wide = 1.0 - .26 * cab; a = abs(x)
        top = base * max(0, 1 - (a / (wide + .16)) ** 5) ** .5  # snow on the car, and the ploughed bank against it
        bank = curve([(-3.3, 0), (-2.6, .34), (-1.2, .62), (0, .50), (1.3, .66), (2.6, .36), (3.3, 0)], z) * max(0, 1 - ((a - .75) / (.80 - .10 * (z / 3.3) ** 2)) ** 2) ** 1.6 * (1 - (abs(z) / 3.3) ** 6) if a > .75 else 0
        side = (.62 if x > 0 else 1.15) * (1 + .35 * sin(z * 2.1 + x)); y = max(top, bank * side)
        if a > .74 and x > 0 and -1.5 < z < 1.6: y = min(y, max(bank * side, .55))  # wind-scoured flank: door, glass and pillar show
        for cx, cz, rx, rz, d in ((.45, -2.55, .85, .50, .50), (-1.0, .25, .42, .85, .75), (.30, .55, .46, .34, .22)):
            q = ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2
            if q < 1: y -= d * (1 - q) ** 1.2
        return max(-.05, y + n * min(1, y * 2.2)) if a < 1.6 else -.05
    nx, nz = 21, 30; v, f = [], []
    for i in range(nz + 1):
        for j in range(nx + 1): x = -1.62 + 3.24 * j / nx; z = -3.3 + 6.6 * i / nz; v.append((x, H(x, z) if 0 < i < nz and 0 < j < nx else -.55, z))
    for i in range(nz):
        for j in range(nx): a = i * (nx + 1) + j; f.append((a, a + nx + 1, a + nx + 2, a + 1))
    m.add(Part(v, f, SN, SNOW, 180))
    for p in c.p:
        if p.cls == SNOW: continue
        keep = [q for q in p.f if any(p.v[k][1] > H(p.v[k][0], p.v[k][2]) + .0 for k in q)]
        if keep: used = sorted({k for q in keep for k in q}); mp = {a: i for i, a in enumerate(used)}; m.add(Part(p.v[used], [tuple(mp[k] for k in q) for q in keep], '#ffffff', p.cls, p.angle, p.src)); m.p[-1].col = p.col
    m.add(blob([(.80 + a * .20, 1.02 + b * .075, -.84 + d * .055 + a * .05) for a in (0, 1) for b in (-1, 1) for d in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], '#ffffff', PAINT, 1, {(a, b): .55 for a in range(8) for b in range(8)}))
    w = PV.wheel('w', .335, .225)  # one tyre peeking out
    for p in w.p: m.add(p.move(.80, .335, -1.42))
    # the space saver
    al = '#c9ced3'; Q = []
    for s in (-1, 1): Q += [tube([(s * .27, 0, -.26), (s * .27, .40, .22), (s * .27, .86, .34)], .012, 5, al, STEEL), tube([(s * .25, 0, .30), (s * .25, .42, -.24), (s * .25, .60, -.24), (s * .25, .62, .24)], .012, 5, al, STEEL)]
    Q.append(tube([(-.27, .86, .34), (.27, .86, .34)], .012, 5, al, STEEL)); 
    for i in range(5): t = i / 4; col = '#2f7a4b' if i % 2 == 0 else '#efeee6'; Q += [bar((-.25, .42 - .03 * sin(t * pi), -.22 + .42 * t), (.25, .42 - .03 * sin(t * pi), -.22 + .42 * t), .075, .006, col, MATTE, (0, 1, 0)), bar((-.26, .50 + .33 * t, .245 + .09 * t), (.26, .50 + .33 * t, .245 + .09 * t), .062, .006, col, MATTE, (0, 0, 1))]
    for i in range(4): x = -.18 + .12 * i; Q += [bar((x, .425, -.24), (x, .425, .20), .055, .005, '#2f7a4b', MATTE, (0, 1, 0)), bar((x, .47, .235), (x, .85, .335), .05, .005, '#2f7a4b', MATTE, (0, 0, 1))]
    Q.append(snowcap(lambda x, z: .43, -.23, .23, -.20, .18, .10, 5, 5, 4, .02, 3))
    for q in Q: m.add(q.rot('Y', 16).move(-.55, .07, -3.0))
    return m
def sign_post():
    m = Model('signPost'); m.add(tube([(0, -.3, 0), (0, 3.35, 0)], .032, 7, '#8d9298', STEEL), lathe([(.036, 3.35), (.02, 3.40), (0, 3.41)], 7, '#8d9298', STEEL))
    m.add(box(1.02, .235, .022, '#1a4aa0', ENAMEL, (.56, 3.18, 0), .006))
    for s in (1, -1):
        for y in (3.082, 3.278): m.add(box(.98, .010, .003, '#eef1f4', ENAMEL, (.56, y, s * .0125), 0))
        t = text('ASSEMBLY ROW', .125, '#f4f6f8', ENAMEL, 1, .003); m.add((t if s > 0 else t.rot('Y', 180)).move(.56, 3.18, s * .0135))
    m.add(box(.30, .42, .012, '#f1f0ea', ENAMEL, (0, 2.36, -.04), .004), box(.24, .05, .014, '#b8231f', ENAMEL, (0, 2.48, -.041), 0), box(.22, .025, .014, '#b8231f', ENAMEL, (0, 2.36, -.041), 0), box(.22, .025, .014, '#b8231f', ENAMEL, (0, 2.30, -.041), 0))
    m.add(snowcap(lambda x, z: 3.297, .06, 1.06, -.02, .02, .06, 8, 2, 8, .01, 4, .5), lathe([(.45, -.05), (.28, .07), (.10, .14), (.03, .15)], 9, SN, SNOW, angle=180)); return m
def flex_post():
    m = Model('flexPost'); m.add(lathe([(.11, 0), (.10, .035), (.05, .05)], 10, '#1a1a1b', MATTE), lathe([(.036, .04), (.036, .90), (.030, .93), (0, .935)], 9, '#f0efea', PLASTIC, angle=50)); [m.add(lathe([(.0385, y), (.0385, y + .075)], 9, '#cfd6dd', STEEL)) for y in (.66, .78)]; m.add(lathe([(.30, -.04), (.17, .07), (.03, .12)], 9, SN, SNOW, angle=180)); return m
def ice_hut():
    m = Model('iceHut'); W, D, H0, H1 = 1.15, 1.35, 1.95, 2.55; T = '#ffffff'
    # walls: two gable ends (z) and sides
    g = lambda z, s: Part([(-W, .16, z), (W, .16, z), (W, H0, z), (0, H1, z), (-W, H0, z)], [(0, 1, 2, 3, 4)[::s]], T, WRAP)
    m.add(g(D, 1), g(-D, -1)); m.both(Part([(W, .16, -D), (W, H0, -D), (W, H0, D), (W, .16, D)], [(0, 1, 2, 3)], T, WRAP))
    for i in range(9): z = -D + .06 + i * (2 * D - .12) / 8; m.both(box(.03, H0 - .18, .05, T, WRAP, (W + .012, H0 / 2 + .08, z), 0))
    for i in range(8):
        x = -W + .05 + i * (2 * W - .1) / 7; h = H1 - (H1 - H0) * abs(x) / W; m.add(box(.05, h - .18, .03, T, WRAP, (x, h / 2 + .08, D + .012), 0))
        if abs(x) > .45: m.add(box(.05, h - .18, .03, T, WRAP, (x, h / 2 + .08, -D - .012), 0))
    # roof and its snow
    for s in (-1, 1):
        r = box(1.42, .05, 2 * D + .44, '#3a3d41', STEEL, (0, 0, 0), .01).rot('Z', -s * math.degrees(math.atan2(H1 - H0, W))).move(s * .64, (H0 + H1) / 2 - .02, 0); m.add(r)
    m.add(snowcap(lambda x, z: H1 + .02 - abs(x) * (H1 - H0) / W * (1 - .25 * max(0, 1 - abs(x) / .3)), -1.30, 1.30, -D - .20, D + .20, .24, 12, 8, 7, .05, 5))
    # door with a lit pane, trim, side windows, stove pipe, skids, bucket
    TR = '#efe9da'; m.add(box(.80, 1.62, .05, '#5a3f2a', MATTE, (0, .98, -D - .02), .012), box(.05, .05, .06, BLK, STEEL, (.31, .95, -D - .06), .01), box(.36, .36, .02, '#ffb95e', WINDOW, (0, 1.42, -D - .045), 0), bar((-.18, 1.42, -D - .06), (.18, 1.42, -D - .06), .03, .02, TR, MATTE), bar((0, 1.24, -D - .06), (0, 1.60, -D - .06), .03, .02, TR, MATTE))
    m.both(box(.09, 1.72, .06, TR, MATTE, (.45, 1.02, -D - .025), .01)); m.add(box(.99, .09, .06, TR, MATTE, (0, 1.86, -D - .025), .01))
    m.both(box(.03, .55, .75, '#ffb95e', WINDOW, (W + .012, 1.30, 0), 0), *[box(.05, .07, .90, TR, MATTE, (W + .03, y, 0), .01) for y in (1.00, 1.60)], *[box(.05, .60, .07, TR, MATTE, (W + .03, 1.30, z), .01) for z in (-.41, .41)], box(.05, .60, .03, TR, MATTE, (W + .025, 1.30, 0), 0), box(.05, .03, .80, TR, MATTE, (W + .025, 1.30, 0), 0), snowcap(lambda x, z: 1.04, W + .005, W + .06, -.44, .44, .06, 2, 5, 6, .01, 2))
    m.add(tube([(.62, 2.1, .6), (.62, 3.05, .6)], .065, 9, '#33363a', STEEL), lathe([(.07, 3.05), (.13, 3.08), (.02, 3.17), (0, 3.17)], 9, '#33363a', STEEL)); m.both(prism([(-D - .30, .22), (-D - .18, .04), (D + .22, .04), (D + .22, .18), (-D - .1, .18)], .75, .87, '#4a3626', MATTE, .01))
    m.add(lathe([(.12, 0), (.15, .30), (.14, .30), (.12, .05), (0, .05)], 12, '#e9e6dc', PLASTIC, (.85, .0, -D - .55)), tube([(-.78, .02, -D - .30), (-.70, 1.35, -D - .06)], .014, 5, STL, STEEL)); m.add(snowcap(lambda x, z: 0, -1.5, 1.5, -.9, D + .55, .20, 8, 7, 4, .06, 9)); return m
def rail(name, L, top, box_=False):
    m = Model(name); h = L / 2; r = .05; Z = [-h, h]
    if box_:
        m.add(box(.115, .07, L, '#c8321c', ENAMEL, (0, top - .037, 0), .01), box(.10, .012, L - .02, '#cfd4d9', CHROME, (0, top - .006, 0), .003)); zs = [-h + .25, -h / 3, h / 3, h - .25]
        for z in zs: m.add(box(.07, top + .55, .07, '#26282b', ENAMEL, (0, (top - .6) / 2 - .02, z), .008), box(.34, .02, .22, '#26282b', STEEL, (0, .012, z), .004))
        for z in Z: m.add(box(.13, .085, .05, '#f2b61c', ENAMEL, (0, top - .037, z), .008))
    else:
        m.add(tube([(0, top - r, z) for z in (-h, -h + .01, h - .01, h)], r, 10, '#d3d8dd', CHROME)); n = 7
        for i in range(n): z = -h + .3 + (L - .6) * i / (n - 1); m.add(tube([(0, -1.2, z), (0, top - r * 1.6, z)], .032, 7, '#8f959b', STEEL, False), lathe([(.075, 0), (.07, .03), (.034, .05)], 8, '#8f959b', STEEL, (0, .0, z)))
        for s in (-1, 1): m.add(tube([(0, top - r, s * (h - .02)), (0, top - r * 1.2, s * (h + .10)), (0, top - .16, s * (h + .19)), (0, top - .34, s * (h + .20))], r, 10, '#f2b61c', ENAMEL)); m.add(tube([(0, top - r, s * (h - .5)), (0, top - r, s * (h - .02))], r * 1.03, 10, '#f2b61c', ENAMEL, False))
        m.add(tube([(0, .36, -h + .3), (0, .36, h - .3)], .018, 6, '#8f959b', STEEL, False))
    return m
def fence():
    m = Model('fence'); O = '#ff5a0a'; bow = lambda x, y: .06 * sin((x + 1.5) / 3 * pi) * (1 + .4 * sin(y * 4)); sg = lambda x: -.05 * sin((x + 1.5) / 3 * pi) * abs(1)
    for i in range(7): y = .16 + i * .155; m.add(loft([[(x, y + d + sg(x) * y, bow(x, y)) for x in [-1.5 + 3 * k / 6 for k in range(7)]] for d in (-.026, .026)], O, PLASTIC, False))
    for i in range(27):
        x = -1.5 + 3 * (i + .5) / 27; m.add(loft([[(x + d, y + sg(x) * y, bow(x, y) + .001) for d in (-.013, .013)] for y in (.16, .625, 1.09)], O, PLASTIC, False))
    for x in (-1.5, 0): m.add(box(.045, 1.55, .03, '#b08a5a', MATTE, (x, .50, .02), .006))
    m.add(snowcap(lambda x, z: 0, -1.55, 1.55, -.38, .45, .26, 9, 5, 5, .05, 6, .6)); return m
def barrier():
    m = Model('barrier'); pr = [(-.30, 0), (-.30, .08), (-.17, .33), (-.085, .81), (.085, .81), (.17, .33), (.30, .08), (.30, 0)]; m.add(prism(pr, -1.49, 1.49, '#a8a49b', MATTE, .018))
    for x in (-1.0, 0, 1.0):
        for s in (-1, 1): m.add(box(.12, .07, .012, '#ff8a10', PLASTIC, (x, .62, s * .128), .003).rot('X', 0))
    m.both(box(.22, .06, .62, '#141416', MATTE, (.95, .03, 0), .01)); m.add(snowcap(lambda x, z: .81, -1.48, 1.48, -.10, .10, .15, 12, 4, 9, .02, 4, .5), snowcap(lambda x, z: 0, -1.55, 1.55, -.55, -.12, .16, 9, 4, 4, .05, 8, .6)); return m
def present(name, w, h, d, cyl_=False):
    m = Model(name); R = '#f3e3b0' if not cyl_ else '#f6f4ee'; m.add(box(w, h * .80, d, '#ffffff', WRAP, (0, h * .40, 0), .015), box(w * 1.06, h * .22, d * 1.06, '#ffffff', WRAP, (0, h * .89, 0), .015))
    m.add(box(w * .16, h * .81, d * 1.015, R, PLASTIC, (0, h * .40, 0), .004), box(w * 1.015, h * .81, d * .16, R, PLASTIC, (0, h * .40, 0), .004), box(w * .16, h * .235, d * 1.075, R, PLASTIC, (0, h * .89, 0), .004), box(w * 1.075, h * .235, d * .16, R, PLASTIC, (0, h * .89, 0), .004))
    for a in (25, 115, 205, 295): lp = [V(0, 0, 0), V(.12, .10, 0), V(.23, .13, 0), V(.27, .06, 0), V(.17, .01, 0), V(0, 0, 0)]; m.add(loft([[(p[0] * w, h + p[1] * w, z * w * (.4 + p[0] * 3)) for z in (-.07, .07)] for p in lp], R, PLASTIC, False, angle=80).rot('Y', a))
    m.add(ball(w * .055, R, PLASTIC, (0, h + .02, 0), 6, 4)); return m
def signal_mast():
    m = Model('signalMast'); C = '#1b1d1f'; m.add(lathe([(.24, -.2), (.24, .06), (.20, .10), (.15, .35), (.13, .40)], 12, C, ENAMEL, angle=35), tube([(0, .3, 0), (0, 6.9, 0)], [.125, .085], 10, C, ENAMEL), lathe([(.09, 6.9), (.06, 6.96), (0, 6.98)], 10, C, ENAMEL))
    ay = lambda x: 5.75 + .55 * (1 - (1 - x / 7.3) ** 2); m.add(tube([(x, ay(x), 0) for x in (0, 1.2, 2.6, 4.2, 5.8, 7.3)], [.085, .078, .07, .062, .055, .048], 8, C, ENAMEL), tube([(0, 6.75, 0), (3.2, ay(3.2) + .05, 0)], .014, 4, C, STEEL, False), box(.30, .22, .34, C, ENAMEL, (.02, 5.75, 0), .03))
    def head(x, y, s=1., yaw=0):
        P = [box(.36, 1.06, .20, C, ENAMEL, (0, 0, 0), .03), box(.56, 1.26, .02, C, ENAMEL, (0, 0, -.06), .005)]
        for w, h2, px, py in ((.56, .03, 0, .62), (.56, .03, 0, -.62), (.03, 1.24, .268, 0), (-.03, 1.24, -.268, 0)): P.append(box(abs(w), h2, .012, '#f0c419', PLASTIC, (px, py, -.046), 0))
        for i, (c, k) in enumerate((('#ff1a0c', SIGR), ('#ff9a0a', SIGA), ('#12e08a', SIGG))):
            yy = .335 - i * .335; P.append(lathe([(.13, 0), (.10, .025), (0, .04)], 12, c, k, angle=80).rot('X', 90).move(0, yy, .10)); vz = [[(.145 * cos(a), yy + .145 * sin(a), z) for a in [math.radians(-20 + 220 * j / 8) for j in range(9)]] for z in (.10, .27)]; P += [loft(vz, C, PLASTIC, False), loft(vz[::-1], C, MATTE, False)]
        P.append(snowcap(lambda a, b: .53, -.17, .17, -.09, .09, .09, 4, 3, 4, .01, 2)); return [p.scale(s).rot('Y', yaw).move(x, y, .10) for p in P]
    for x in (3.7, 6.7): m.add(head(x, ay(x) - .18)); 
    m.add(head(.26, 3.3, .8)); m.add(box(.12, .05, .08, C, ENAMEL, (.12, 3.5, .05), 0), box(.12, .05, .08, C, ENAMEL, (.12, 3.1, .05), 0), box(.14, .22, .09, '#c9a614', ENAMEL, (0, 1.15, .15), .02), cyl(.03, .02, 8, STL, STEEL).rot('X', 90).move(0, 1.16, .195))
    m.add(box(1.5, .30, .02, '#1a4aa0', ENAMEL, (5.2, ay(5.2) - .05, .085), .006), text('ASSEMBLY ROW', .17, '#f4f6f8', ENAMEL, 1, .004).move(5.2, ay(5.2) - .05, .098)); m.add(lathe([(.7, -.06), (.46, .08), (.24, .16), (.14, .18)], 10, SN, SNOW, angle=180)); return m
def coin():
    m = Model('coin'); s = 18; G, H = '#d2922a', '#ffc658'
    for k in (1, -1):
        t = lambda p: p.rot('X', 90 * k); m.add(t(lathe([(.335, .030), (0, .030)], s, G, BRASS)), t(lathe([(.355, .062), (.335, .030)], s, G, BRASS)), t(lathe([(.43, .056), (.355, .062)], s, '#f0a21c', GLOW)))
        T = [(-.20, .20), (.20, .20), (.235, .08), (.065, .10), (.10, -.235), (-.10, -.235), (-.065, .10), (-.235, .08)]; b, c = .030, .066; n = len(T); f = [flat(T, 0, H, BRASS)]; f[0].v[:, 2] = c
        f.append(Part([(x * 1.07, y * 1.07, b) for x, y in T] + [(x, y, c) for x, y in T], [(j, i, n + i, n + j) for i, j in ((i, (i + 1) % n) for i in range(n))], G, BRASS, 1))
        for q in f: m.add(q if k > 0 else q.rot('Y', 180))
    m.add(lathe([(.43, -.056), (.45, 0), (.43, .056)], s, H, BRASS, angle=180).rot('X', 90)); return m
if __name__ == '__main__':
    g = Glb(); K = dict(rays=24, dist=.6, floor=.32)
    for f in (lamp, lot_lamp, bench, truss, banner, cone, barrel, dumpster, hydrant, mailbox, cafe, planter, snowman, cart, corral, buried, sign_post, flex_post, ice_hut, fence, barrier, signal_mast): g.model(f(), **K)
    g.model(rail('railDown', 12, .75), **K); g.model(rail('railFlat', 8, .5, True), **K); g.model(present('present0', .8, .62, .7), **K); g.model(present('present1', .6, .95, .6, True), **K); g.model(coin(), rays=16, dist=.2, ground=False, floor=.55); g.save(OUT)
