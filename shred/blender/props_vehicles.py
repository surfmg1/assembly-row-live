"""Cars, van, bus, pickup, municipal plow, snowmobile, subway car. Forward is -z. Bodies are subdivision cages, then knifed for
arches, glass, lamps and grilles, with normals taken from the clean surface so cuts never show in the shading."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_lib import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'props_vehicles.glb')
BLACK, RUBBER, TINT, CHR, WARM, RED, AMB = '#101113', '#0b0b0c', '#0a0d11', '#d5d8dc', '#fff0d6', '#ff1408', '#ff7a08'

def cage(nz, ny, nx, fn, levels, crease=None, bottom=False):
    """Subdivided box lattice. fn(i, j, f, face) -> point; f in 0..1 across the half width."""
    ids, v, F = {}, [], []
    def P(i, j, k):
        if (i, j, k) not in ids:
            q = np.array(fn(i, j, abs(k) / nx), float)
            if k < 0: q[0] = -q[0]
            ids[(i, j, k)] = len(v); v.append(q)
        return ids[(i, j, k)]
    for i in range(nz):
        for j in range(ny): F += [(P(i, j, nx), P(i, j+1, nx), P(i+1, j+1, nx), P(i+1, j, nx)), (P(i, j, -nx), P(i+1, j, -nx), P(i+1, j+1, -nx), P(i, j+1, -nx))]
        for k in range(-nx, nx): F.append((P(i, ny, k), P(i+1, ny, k), P(i+1, ny, k+1), P(i, ny, k+1)))
    for j in range(ny):
        for k in range(-nx, nx): F += [(P(0, j, k), P(0, j+1, k), P(0, j+1, k+1), P(0, j, k+1)), (P(nz, j, k), P(nz, j, k+1), P(nz, j+1, k+1), P(nz, j+1, k))]
    cr = {}
    if crease:
        for (a, b, c), A in ids.items():
            for (d, e, g) in ((a+1, b, c), (a, b, c+1), (a, b+1, c)):
                if (d, e, g) in ids:
                    w = crease((a, b, c), (d, e, g))
                    if w: cr[(A, ids[(d, e, g)])] = w
    V2, F2 = subsurf(v, F, levels, cr)
    keep = [q for q in F2 if np.mean([V2[a][0] for a in q]) > 1e-6]; used = sorted({a for q in keep for a in q}); mp = {a: i for i, a in enumerate(used)}
    W = V2[used]; W[np.abs(W[:, 0]) < 1e-5, 0] = 0
    return W, [tuple(mp[a] for a in q) for q in keep]
def arch(sh, z, y, R, sill, col, cls, inner=.42, flare=.016, width=.05, n=16, gap=.0):
    """Cut a wheel arch, add the lip and the liner."""
    sh.delete(sh.region([(1, y + R * math.sin(a), z + R * math.cos(a)) for a in [2 * math.pi * i / 20 for i in range(20)]], (1, 0, 0), .05))
    A = [math.pi * (-.10 + 1.2 * i / n) for i in range(n + 1)]; lip, lin_ = [], []
    for a in A:
        zz, yy = z + R * math.cos(a), y + R * math.sin(a); oz, oy = z + (R + width) * math.cos(a), y + (R + width) * math.sin(a)
        if yy < sill - .02: continue
        p, _ = sh.cast((5, max(yy, sill + .02), zz), (-1, 0, 0)); q, _ = sh.cast((5, max(oy, sill + .02), oz), (-1, 0, 0))
        if p is None or q is None: continue
        lip.append([(p[0] - .03, yy, zz), (p[0] + flare, yy, zz), (max(p[0], q[0]) + flare * .7, (yy + oy) / 2, (zz + oz) / 2), (q[0] - .002, oy, oz)]); lin_.append([(p[0] - .02, yy, zz), (inner, yy, zz)])
    out = []
    if len(lip) > 2:
        out.append(loft(lip, col, cls, closed=False, angle=50)); out.append(loft(lin_, '#060607', MATTE, closed=False, angle=50))
        c = [(inner, z)]; pv = [(inner, r[1][1], r[1][2]) for r in lin_]; out.append(Part(pv + [(inner, sill, z)], [(i + 1, i, len(pv)) for i in range(len(pv) - 1)], '#050506', MATTE))
    return out
def wheel(name, r, w, truck=False, far=False):
    m = Model(name); s = 10 if far else 18; ri = r * (.60 if truck else .68); h = w / 2; t = lambda p: p.rot('Z', -90)
    if far: m.add(t(lathe([(ri, -h), (r, -h * .8), (r, h * .8), (ri, h)], s, RUBBER, MATTE, angle=30)), t(lathe([(ri, h), (0, h * .8)], s, '#8b9096', PLASTIC, angle=30))); return m
    m.add(t(lathe([(ri, -h * .9), (r * .9, -h), (r * .985, -h * .84), (r, -h * .5), (r, h * .5), (r * .985, h * .84), (r * .9, h), (ri * 1.06, h * .92), (ri, h * .8)], s, RUBBER, MATTE, angle=50)))
    if truck:
        m.add(t(lathe([(ri, h * .8), (ri * .92, h * .82), (ri * .8, h * .1), (ri * .42, h * .02), (ri * .4, h * .55), (0, h * .62)], 16, '#c9ccd0', ENAMEL, angle=35)))
        for i in range(8): a = i * math.pi / 4; m.add(t(lathe([(.026, 0), (0, .05)], 4, '#77797c', STEEL, (ri * .6 * math.cos(a), h * .04, ri * .6 * math.sin(a)))))
        return m
    m.add(t(lathe([(ri, h * .82), (ri * .93, h * .84), (ri * .90, h * .1), (0, -h * .1)], s, '#1a1b1d', PLASTIC, angle=35)), t(lathe([(ri * 1.0, h * .80), (ri * .96, h * .95), (ri * .9, h * .8)], s, '#b9bdc2', STEEL, angle=50)))
    for i in range(5):
        for d in (-.17, .17):
            a = i * 2 * math.pi / 5; c, sn = math.cos(a), math.sin(a); p0 = V(ri * .1 * c - sn * d * ri * .25, h * .86, ri * .1 * sn + c * d * ri * .25); a2 = a + d * 1.05; p1 = V(ri * .93 * math.cos(a2), h * .78, ri * .93 * math.sin(a2)); e = np.cross(p1 - p0, V(0, 1, 0)); e /= np.linalg.norm(e); b, tp = .021, .012
            m.add(t(Part([p0 - e * b - V(0, .03, 0), p0 - e * tp, p0 + e * tp, p0 + e * b - V(0, .03, 0), p1 - e * b * .9 - V(0, .03, 0), p1 - e * tp, p1 + e * tp, p1 + e * b * .9 - V(0, .03, 0)], [(1, 5, 4, 0), (2, 6, 5, 1), (3, 7, 6, 2)], '#c3c7cc', STEEL, 20)))
    m.add(t(lathe([(ri * .22, h * .7), (ri * .19, h * .92), (0, h * .96)], 8, '#a9adb2', STEEL, angle=50))); return m

class S(dict): __getattr__ = dict.__getitem__
SED = S(name='sedan', L=4.74, W=.925, wz=(-1.42, 1.42), wr=.335, top=[(-2.37, .69), (-2.15, .765), (-1.5, .885), (-1.0, .955), (0, .955), (1.2, .985), (1.9, 1.02), (2.37, .99)], bot=[(-2.37, .25), (-1.9, .20), (0, .21), (1.9, .23), (2.37, .36)],
    dzf=[.12, .02, 0, .035, .08, .20], dzr=[.14, .04, .0, .02, .03, .10], bowf=.36, bowr=.24, cab=(-1.13, 1.96, -.28, 1.0), roof=1.455, wb=.815, wt=.585, bp=(.20,), doors=(-1.0, .20, 1.13), clad=0, win=(.10, .22), rack=False)
SUV = S(SED, name='suv', L=4.62, W=.935, wz=(-1.36, 1.34), wr=.365, top=[(-2.31, .84), (-2.12, .93), (-1.5, 1.04), (-1.0, 1.08), (0, 1.075), (1.2, 1.11), (1.9, 1.14), (2.31, 1.10)], bot=[(-2.31, .32), (-1.9, .26), (0, .26), (1.9, .28), (2.31, .40)],
    dzf=[.12, .03, 0, .02, .05, .17], dzr=[.12, .02, 0, .04, .05, .08], bowf=.32, bowr=.18, cab=(-1.12, 2.16, -.38, 1.72), roof=1.68, wb=.83, wt=.64, bp=(.18, 1.13), doors=(-.98, .18, 1.12), clad=1, win=(.10, .20), rack=True)
HAT = S(SED, name='hatch', L=4.12, W=.885, wz=(-1.27, 1.26), wr=.32, top=[(-2.06, .74), (-1.88, .82), (-1.35, .94), (-.95, .985), (0, .975), (1.2, 1.01), (1.7, 1.03), (2.06, 1.0)], bot=[(-2.06, .25), (-1.6, .20), (0, .21), (1.6, .23), (2.06, .36)],
    dzf=[.12, .02, 0, .03, .07, .18], dzr=[.12, .02, 0, .04, .06, .10], bowf=.34, bowr=.2, cab=(-1.12, 1.93, -.30, 1.38), roof=1.50, wb=.785, wt=.60, bp=(.20,), doors=(-.95, .20, 1.06), clad=0, win=(.10, .22), rack=False)
PIC = S(SED, name='pickup', L=5.72, W=.985, wz=(-1.86, 1.76), wr=.395, top=[(-2.86, 1.0), (-2.7, 1.10), (-2.0, 1.18), (-1.4, 1.205), (0, 1.19), (.7, 1.19), (.75, 1.21), (2.4, 1.22), (2.86, 1.21)], bot=[(-2.86, .42), (-2.2, .36), (0, .36), (2.2, .40), (2.86, .50)],
    dzf=[.10, .02, 0, 0, .02, .09], dzr=[.05, 0, 0, 0, .01, .02], bowf=.22, bowr=.06, cab=(-1.42, .72, -.72, .52), roof=1.88, wb=.88, wt=.70, bp=(-.22,), doors=(-1.32, -.22, .62), clad=0, win=(.10, .16), rack=False)
VAN = S(SED, name='van', L=5.7, W=1.0, wz=(-1.78, 1.72), wr=.36, top=[(-2.85, .92), (-2.7, 1.02), (-2.2, 1.18), (-1.8, 1.25), (0, 1.25), (2.85, 1.25)], bot=[(-2.85, .32), (-2.3, .28), (0, .28), (2.2, .30), (2.85, .40)],
    dzf=[.10, .02, 0, .03, .08, .18], dzr=[.05, 0, 0, 0, 0, 0], bowf=.30, bowr=.05, cab=(-2.12, 2.83, -1.22, 2.78), roof=2.62, wb=.962, wt=.87, bp=(), doors=(-1.95, -.72, .75), clad=2, win=(.10, 3.35), rack=False)

def car(s, far=False):
    m = Model(s.name + ('_far' if far else '')); lv = 0 if far else 1; hz = s.L / 2; zs = [-hz, -hz + .14, -hz + .46, s.wz[0] - .15, s.wz[0] + .28, -.75, 0, .75, s.wz[1] - .3, s.wz[1] + .15, hz - .42, hz - .13, hz]; zs = sorted(zs)
    T, Mw = [0, .16, .42, .72, .93, 1], [.90, .965, .985, 1.0, .958, .875]; K = [0, .35, .68, .90, 1]; n = len(zs) - 1
    ff = lambda i: [1, .62, .24, .05][i] if i < 4 else 0; fr = lambda i: ff(n - i)
    Wp = [(-hz, s.W * .87), (-hz + .5, s.W * .965), (s.wz[0], s.W), (0, s.W * .995), (s.wz[1], s.W), (hz - .45, s.W * .97), (hz, s.W * .90)]
    def fn(i, j, f):
        f = K[round(f * 4)]; z = zs[i]; yt, yb = curve(s.top, z), curve(s.bot, z); w = curve(Wp, z)
        y = yb + (yt - yb) * T[j]; x = w * Mw[j] * f
        if j == 5: y += .055 * (1 - f * f) + (.012 if .3 < f < .7 and z < -1 else 0)
        dz = ff(i) * (s.dzf[j] + s.bowf * f ** 2.6) - fr(i) * (s.dzr[j] + s.bowr * f ** 2.6)
        return x, y, z + dz
    if s.name == 'van': Mw = [.90, .968, .99, 1.0, .985, .975]
    cr = lambda a, b: (.62 if a[1] == b[1] == 3 and abs(a[2]) == abs(b[2]) == 4 else .4 if a[1] == b[1] == 4 and abs(a[2]) == abs(b[2]) == 4 else .5 if a[1] == b[1] == 0 else (.95 if s.name == 'van' else .35) if a[1] == b[1] == 5 and abs(a[2]) == abs(b[2]) == 4 else 0)
    sh = Shell(*cage(n, 5, 4, fn, lv, cr), '#ffffff', PAINT); X, F, B, U = (1, 0, 0), (0, 0, -1), (0, 0, 1), (0, 1, 0)
    # cabin
    zb0, zb1, zr0, zr1 = s.cab; H = [0, .5, .9, 1]; ks = [0, .10, .30, .5, .7, .90, 1]
    beltc = lambda z: curve(s.top, z)
    def cf(i, j, f):
        h = H[j]; t = ks[i]; f = K[round(f * 4)]; a, b = zb0 + (zr0 - zb0) * h, zb1 + (zr1 - zb1) * h; z = a + (b - a) * t
        wd = (s.wb + (s.wt - s.wb) * h ** 1.15) * (1 - .10 * max(0, 1 - t / .3) ** 2 - .10 * max(0, (t - .7) / .3) ** 2) * (.90 if j == 3 else 1)
        if s.name == 'van': wd = (s.wb + (s.wt - s.wb) * h ** 1.6) * (1 - .10 * max(0, 1 - t / .3) ** 2 - .015 * max(0, (t - .7) / .3) ** 2) * (.93 if j == 3 else 1)
        zz = z + (.17 * f * f * max(0, 1 - t / .3) - (.10 if s.name not in ('pickup', 'van') else .03) * f * f * max(0, (t - .7) / .3))
        yb = beltc(z) - .07; y = yb + (s.roof - .045 - yb) * h - .02 * (abs(t - .45) * 2) ** 2 * h + (.05 * (1 - f * f) if j == 3 else 0)
        return wd * f, y, zz
    cb = Shell(*cage(6, 3, 4, cf, lv, lambda a, b: .3 if a[1] == b[1] == 3 else 0), '#ffffff', PAINT); gl = []
    side = lambda t, h, dz=0: (1, cf(0, 0, 1)[1] * 0 + (beltc(0) - .07) * (1 - h) + (s.roof - .05) * h, (zb0 + (zr0 - zb0) * h + .17) * (1 - t) + (zb1 + (zr1 - zb1) * h - .1) * t + dz)
    lo, hi = .135 if s.name != 'van' else .10, .885 if s.name != 'van' else .62
    if s.name == 'van': poly = [side(0, lo, .12), side(0, hi - .03, .14), side(0, hi, .24), (1, side(0, hi)[1], -.78), (1, side(0, lo)[1], -.78)]
    else: poly = [side(0, lo, s.win[0] - .06), side(0, hi - .05, s.win[0]), side(0, hi, s.win[0] + .10), side(1, hi, -s.win[1] - .10), side(1, hi - .10, -s.win[1]), side(1, lo + .10, -s.win[1] - .02), side(1, lo, -s.win[1] - .10)]
    r = cb.region(poly, X, .2); cb.paint(r, TINT, GLASS); r = r if far else cb.sink(r, .012)
    def fgl(t, h0, h1, k, d):
        ii = 0 if t == 0 else 6; out = []
        for h, q in ((h0, k), (h1, k), (h1, -k), (h0, -k)):
            z = (zb0 + (zr0 - zb0) * h) if t == 0 else zb1 + (zr1 - zb1) * h; y = (beltc(z) - .07) * (1 - h) + (s.roof - .02) * h; out.append((q * (s.wb + (s.wt - s.wb) * h) * .9, y, z))
        rr = cb.region(out, d, .25); cb.paint(rr, TINT, GLASS); return rr if far else cb.sink(rr, .012)
    if s.name == 'van':
        r = cb.region([(.10, 1.52, hz), (.10, 2.22, hz), (.72, 2.22, hz), (.74, 1.52, hz)], B, .3); cb.paint(r, TINT, GLASS); (None if far else cb.sink(r, .012))
    ang = math.atan2(s.roof - 1.0, zr0 - zb0); fgl(0, .10, .93, .97, (0, math.cos(ang), -math.sin(ang)))
    if s.name != 'van': ang = math.atan2(s.roof - 1.0, zb1 - zr1); fgl(1, .26 if s.name in ('suv', 'hatch') else .16, .90, .93, (0, math.cos(ang), math.sin(ang)))
    # arches, sills, lamps, grille
    sill = curve(s.bot, 0); ac = (('#17181a', PLASTIC) if s.clad else ('#ffffff', PAINT)); 
    if s.clad or True:
        cy = sill + (.115 if s.clad == 1 else .05)
        r = sh.region([(1, 0, s.wz[0]), (1, cy, s.wz[0]), (1, cy, s.wz[1]), (1, 0, s.wz[1])], X, .05); sh.paint(r, '#17181a', PLASTIC)
    ex = []
    for z in s.wz: ex += arch(sh, z, s.wr, s.wr + (.062 if s.name != 'pickup' else .085), curve(s.bot, z), *ac, width=.055 if s.clad else .04, n=8 if far else 16, flare=.02 if s.clad else .012)
    yt = curve(s.top, -hz); yb = curve(s.bot, -hz); w = s.W; hl = {'sedan': [(.47, yt - .10), (.50, yt - .035), (.95, yt + .055), (.95, yt - .035)], 'suv': [(.44, yt - .115), (.46, yt - .035), (.98, yt + .03), (.98, yt - .06)], 'hatch': [(.42, yt - .13), (.44, yt - .04), (.95, yt + .06), (.95, yt - .06)], 'pickup': [(.60, yt - .27), (.60, yt - .05), (.99, yt - .03), (.99, yt - .25)], 'van': [(.52, yt - .20), (.56, yt - .03), (.99, yt + .10), (.99, yt - .06)]}[s.name]
    r = sh.region([(x * w, y, -hz) for x, y in hl], F, .08); sh.paint(r, '#22262b', GLASS); r = r if far else sh.sink(r, .008)
    c = np.mean(hl, 0); idx = len(sh.mats) - (1 if far else 2)
    inn = [(c[0] + (x - c[0]) * .82 - .015, c[1] + (y - c[1]) * .42 + .008) for x, y in hl]; r = sh.region([(x * w, y, -hz) for x, y in inn], F, .08, only=[idx]); sh.paint(r, WARM, HEAD)
    tl = {'sedan': [(.40, .84), (.40, .935), (1, .965), (1, .80)], 'suv': [(.55, .90), (.55, 1.0), (1, 1.06), (1, .86)], 'hatch': [(.58, .78), (.62, .96), (1, .98), (1, .76)], 'pickup': [(.84, .80), (.84, 1.15), (1, 1.15), (1, .80)], 'van': [(.86, .75), (.86, 1.13), (1, 1.13), (1, .75)]}[s.name]
    r = sh.region([(x * w, y, hz) for x, y in tl], B, .08); sh.paint(r, '#4a0806', GLASS); r = r if far else sh.sink(r, .006); idx = len(sh.mats) - (1 if far else 2); c = np.mean(tl, 0)
    inn = [(c[0] + (x - c[0]) * .86, c[1] + (y - c[1]) * .5) for x, y in tl]; r = sh.region([(x * w, y, hz) for x, y in inn], B, .08, only=[idx]); sh.paint(r, '#e0140a', GLOW)
    if s.name == 'suv' or s.name == 'sedan': r = sh.region([(-.6, tl[1][1] - .028, hz), (-.6, tl[1][1] - .008, hz), (.5, tl[1][1] - .008, hz), (.5, tl[1][1] - .028, hz)], B, .3, only=[0]); sh.paint(r, '#a30d08', GLOW)
    gr = {'sedan': [(.40, yb + .10), (.47, yb + .24), (-.47, yb + .24), (-.40, yb + .10)], 'suv': [(.46, yb + .12), (.50, yb + .26), (-.50, yb + .26), (-.46, yb + .12)], 'hatch': [(.42, yb + .10), (.52, yb + .27), (-.52, yb + .27), (-.42, yb + .10)], 'pickup': [(.56, yt - .30), (.56, yt - .03), (-.56, yt - .03), (-.56, yt - .30)], 'van': [(.45, yb + .16), (.48, yb + .34), (-.48, yb + .34), (-.45, yb + .16)]}[s.name]
    r = sh.region([(x * w, y, -hz) for x, y in gr], F, .2); sh.paint(r, '#0c0d0e', PLASTIC); 
    if not far: sh.sink(r, .03)
    if s.name in ('sedan', 'suv', 'hatch', 'van'):
        r = sh.region([(.40 * w, yt - .105, -hz), (.43 * w, yt - .04, -hz), (-.43 * w, yt - .04, -hz), (-.40 * w, yt - .105, -hz)], F, .2, only=[0]); sh.paint(r, '#0c0d0e', PLASTIC)
    # rear diffuser band and plates
    yr = curve(s.bot, hz); r = sh.region([(-.9, yr - .1, hz), (-.9, yr + .09, hz), (.9, yr + .09, hz), (.9, yr - .1, hz)], B, .05); sh.paint(r, '#17181a', PLASTIC)
    if s.name == 'pickup':  # open bed, half full of snow
        r = sh.region([(-1, 2, .82), (-1, 2, 2.70), (.80, 2, 2.70), (.80, 2, .82)], U, .2); sh.delete(r)
        ex += [Part([(.80, 1.23, .82), (.80, 1.23, 2.70), (.80, .75, 2.70), (.80, .75, .82), (0, 1.23, 2.70), (0, .75, 2.70), (0, 1.23, .82), (0, .75, .82)], [(0, 3, 2, 1), (1, 2, 5, 4), (6, 7, 3, 0)], '#141517', PLASTIC)]
        m.add(snowcap(lambda x, z: .92 + .05 * math.sin(z * 3 + x), -.80, .80, .82, 2.70, .20, 8, 8, 12, .05, 3))
    m.add(sh.parts(), cb.parts()); m.both(*ex)
    m.add(box(1.46, .16, s.wz[1] - s.wz[0] + .9, '#08080a', MATTE, (0, sill + .12, (s.wz[0] + s.wz[1]) / 2), 0), box(1.1, .02, s.L - .5, '#08080a', MATTE, (0, sill + .16, 0), 0))
    if not far:
        det = []; dk = '#050506'
        for z in s.doors:
            det.append(sh.strip([(1, sill + .10, z), (1, beltc(z) - .10, z), (1, beltc(z) - .03, z)], X, .011, dk, MATTE, .004, .07))
        det.append(sh.strip([(1, sill + .10, s.doors[0]), (1, sill + .10, s.doors[-1])], X, .011, dk, MATTE, .004, .11))
        for z in s.bp: det.append(cb.strip([(1, beltc(z) + .0, z), (1, s.roof - .1, z + .02)], X, .075, '#0b0c0d', MATTE, .006, .3))
        for z in s.doors[1:] if s.name != 'van' else (-.72,):
            y = beltc(z) - .125; p, nn = sh.cast((5, y, z - .16), (-1, 0, 0)); det.append(box(.028, .026, .17, '#ffffff', PAINT, (p[0] + .014, y, z - .16), .009))
        zc = zb0 + .02; hoodz = -hz + (.42 if s.name != 'pickup' else .30)
        det.append(sh.strip([(0, 2, hoodz), (w * .5, 2, hoodz + .03), (w * .74, 2, hoodz + .14), (w * .80, 2, zc - .05)], U, .012, dk, MATTE, .004, .09))
        tz = zb1 + .02
        if s.name == 'sedan': det.append(sh.strip([(w * .72, 2, tz - .1), (w * .74, 2, hz - .16), (0, 2, hz - .10)], U, .012, dk, MATTE, .004, .09))
        else: det.append(sh.strip([(w * .80, beltc(hz) - .06, hz), (w * .80, yr + .20, hz), (0, yr + .20, hz)], B, .012, dk, MATTE, .004, .09))
        if s.name == 'van':
            det += [cb.strip([(0, 1.25, hz), (0, 2.44, hz)], B, .014, dk, MATTE, .004, .11), cb.strip([(.90, 1.25, hz), (.86, 2.42, hz), (0, 2.45, hz)], B, .012, dk, MATTE, .004, .11), sh.strip([(0, .6, hz), (0, 1.2, hz)], B, .014, dk, MATTE, .004, .11)]
            for z in (-.72, .75): det.append(cb.strip([(1, 1.22, z), (1, 2.44, z)], X, .012, dk, MATTE, .004, .11))
            det.append(cb.strip([(1, 1.62, .80), (1, 1.62, 2.55)], X, .03, '#2a2c2f', PLASTIC, .008, .5)); det.append(sh.strip([(1, .62, -1.1), (1, .62, 1.05)], X, .07, '#1b1c1e', PLASTIC, .006, .4))
        # mirrors
        q = side(0, .13, .10); mx = s.wb * .93; my = q[1] + .055; mz = q[2] + .04; big = 1.55 if s.name in ('van', 'pickup') else 1
        det += [blob([(mx + a * .20 + .02, my + b * .075 * big + .03, mz + c * .055 + a * .05) for a in (0, 1) for b in (-1, 1) for c in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], '#ffffff', PAINT, 2 if False else 1, {(a, b): .55 for a in range(8) for b in range(8)}), tube([(mx - .05, my - .02, mz), (mx + .06, my + .01, mz)], .018, 5, BLACK, PLASTIC, False), Part([(mx + .045, my - .02 * big, mz + .068), (mx + .195, my - .02 * big, mz + .108), (mx + .195, my + .075 * big, mz + .108), (mx + .045, my + .075 * big, mz + .068)], [(0, 1, 2, 3)], '#4b5560', CHROME)]
        # grille bars, plate, fog lamps, wipers
        ys = [gr[0][1] + (gr[1][1] - gr[0][1]) * k / 4 for k in (1, 2, 3)]
        for y in ys: det.append(sh.strip([(0, y, -hz), (gr[0][0] * w * .97, y, -hz)], F, .014 if s.name != 'pickup' else .026, CHR if s.name == 'pickup' else '#26282b', CHROME if s.name == 'pickup' else PLASTIC, -.012, .16))
        if s.name != 'pickup': det.append(sh.strip([(0, yt - .072, -hz), (.42 * w, yt - .07, -hz)], F, .016, CHR, CHROME, .004, .12))
        r2 = sh.strip([(.66 * w, yb + .13, -hz), (.80 * w, yb + .15, -hz)], F, .035, '#e9e2d2', PLASTIC, .004, .06); det.append(r2)
        m.both(*det)
        m.add(box(.31, .155, .012, '#e8e9ea', PLASTIC, (0, yr + (.34 if s.name != 'sedan' else .30), hz + .008), .004), box(.21, .035, .014, '#8c2a30', PLASTIC, (0, yr + (.34 if s.name != 'sedan' else .30), hz + .010), 0), box(.31, .155, .012, '#e8e9ea', PLASTIC, (0, yb + .20, -hz - .006), .004), box(.21, .035, .014, '#8c2a30', PLASTIC, (0, yb + .20, -hz - .008), 0))
        for x in (-.45, .12): a = cb.strip([(abs(x) + .02, 3, zb0 + .10), (abs(x) + .30, 3, zb0 + .21)], U, .022, BLACK, PLASTIC, .012, .15); m.add(a if x > 0 else a.mirror())
        if s.rack: m.both(tube([(s.wt * .86, s.roof - .03, zr0 + .28), (s.wt * .90, s.roof + .035, zr0 + .36), (s.wt * .90, s.roof + .035, zr1 - .35), (s.wt * .86, s.roof - .03, zr1 - .26)], .016, 5, '#15161a', PLASTIC))
        if s.name in ('sedan', 'suv', 'hatch'): m.add(prism([(0, 0), (.17, .0), (.17, .062), (.13, .055)], -.02, .02, '#ffffff', PAINT, .006).move(0, s.roof + .015, zr1 - .26))
        if s.name in ('sedan', 'hatch'): m.both(cyl(.034, .14, 8, CHR, CHROME, bevel=.004).rot('X', 90).move(.50, yr + .02, hz - .24))
    # snow: roof pillow, hood drift, deck
    cs = lambda x, z: (lambda h: h[0][1] if h[0] is not None else None)(cb.cast((abs(x) + 1e-4, 6, z), (0, -1, 0))); bs = lambda x, z: (lambda h: h[0][1] if h[0] is not None else None)(sh.cast((abs(x) + 1e-4, 6, z), (0, -1, 0)))
    q = (4, 4) if far else (8, 9); hh = .11 if s.name != 'van' else .13
    m.add(snowcap(cs, -s.wt * .93, s.wt * .93, zr0 + .06, zr1 - .03, hh, *q, 4.5, .02, 7))
    m.add(snowcap(bs, -w * .74, w * .70, -hz + .50, zb0 + .10, .055, *((4, 3) if far else (7, 5)), 4, .025, 3, .5))
    if s.name == 'sedan': m.add(snowcap(bs, -w * .72, w * .74, zb1 - .10, hz - .14, .06, *((4, 2) if far else (7, 4)), 4, .02, 5, .5))
    m.extra = dict(wheels=[[sx * (s.W - .125 - (.02 if s.name == 'pickup' else 0)), s.wr, z, round(s.wr / .335, 4)] for z in s.wz for sx in (1, -1)], wheel='wheelCar', radius=s.wr)
    if s.name == 'pickup':
        m.add(box(.10, .09, .42, '#1b1c1e', STEEL, (0, .46, hz + .02), .01), tube([(0, .50, hz + .20), (0, .57, hz + .20)], .015, 6, CHR, CHROME), ball(.032, CHR, CHROME, (0, .595, hz + .20), 8, 5)); m.both(tube([(.10, .43, hz + .06), (.14, .38, hz + .10), (.08, .36, hz + .16)], .008, 4, CHR, CHROME, False)); m.extra['hitch'] = [0, .60, hz + .20]
    return m

def tub(L, W, ybot, ytop, zs, dzf, dzr, bowf, bowr, T, Mw, lv=1, crown=.10, crease=.4, K=(0, .4, .75, .94, 1), taper=.94, col='#ffffff', cls=PAINT):
    n = len(zs) - 1; q = len(T) - 1; nk = len(K) - 1
    def fn(i, j, f):
        f = K[round(f * nk)]; e = min(i, n - i); w = W * (taper if e == 0 else (1 + taper) / 2 + .02 if e == 1 else 1); a = {0: 1, 1: .5}.get(i, 0); b = {0: 1, 1: .5}.get(n - i, 0)
        return w * Mw[j] * f, ybot + (ytop - ybot) * T[j] + (crown * (1 - f ** 2.4) if j == q else 0), zs[i] + a * (dzf[j] + bowf * f ** 2.4) - b * (dzr[j] + bowr * f ** 2.4)
    return Shell(*cage(n, q, nk, fn, lv, lambda a, b: crease if a[1] == b[1] == 0 else .15 if a[1] == b[1] == q else 0), col, cls)
rect = lambda a0, a1, y0, y1, z: [(a0, y0, z), (a0, y1, z), (a1, y1, z), (a1, y0, z)]
srect = lambda z0, z1, y0, y1: [(1, y0, z0), (1, y1, z0), (1, y1, z1), (1, y0, z1)]

def bus(far=False):
    m = Model('bus' + ('_far' if far else '')); hz = 6.05; W = 1.29; X, F, B, U = (1, 0, 0), (0, 0, -1), (0, 0, 1), (0, 1, 0); lv = 0 if far else 1
    sh = tub(12.1, W, .32, 2.98, [-hz, -hz + .3, -4.9, -3, -1, 1, 3, 4.9, hz - .3, hz], [.05, 0, .02, .06, .16, .30], [.02, 0, 0, 0, .04, .16], .22, .10, [0, .08, .40, .72, .95, 1], [.96, 1, 1, .985, .94, .84], lv, .08, col='#e9ebec', cls=ENAMEL)
    # colour band low, black window band
    p = sh.region(srect(-9, 9, .2, 1.02), X, .1); sh.paint(p, '#ffffff', PAINT); p = sh.region(rect(-2, 2, .2, 1.02, -hz), F, .1); sh.paint(p, '#ffffff', PAINT); p = sh.region(rect(-2, 2, .2, 1.02, hz), B, .1); sh.paint(p, '#ffffff', PAINT)
    p = sh.region(srect(-5.72, 5.35, 1.36, 2.46), X, .3); sh.paint(p, '#0c0d0f', GLASS); band = len(sh.mats) - 1
    zz = -4.35
    for k in range(6):
        if not far: p = sh.region(srect(zz + .07, zz + 1.5, 1.45, 2.38), X, .3, only=[band]); sh.paint(p, '#6b5433' if k in (1, 3, 4) else '#3b3a38', WINDOW); sh.sink(p, .012)
        zz += 1.57
    p = sh.region(rect(-1.13, 1.13, 1.18, 2.52, -hz), F, .2); sh.paint(p, TINT, GLASS); (None if far else sh.sink(p, .012))
    p = sh.region(rect(-.9, .9, 2.60, 2.84, -hz), F, .1); sh.paint(p, '#070808', PLASTIC)
    p = sh.region(rect(.72, 1.08, .66, .86, -hz), F, .1); sh.paint(p, WARM, HEAD); p = sh.region(rect(.98, 1.2, 1.1, 1.75, hz), B, .1); sh.paint(p, RED, GLOW); p = sh.region(rect(-.95, .95, 1.55, 2.45, hz), B, .2); sh.paint(p, '#141517', PLASTIC)
    ex = []; WZ = (-3.35, 2.85)
    for z in WZ: ex += arch(sh, z, .5, .60, .32, '#141517', PLASTIC, .55, .01, .05, 8 if far else 14)
    m.add(sh.parts()); m.both(*ex)
    if not far:
        m.add(drape(text('87 ASSEMBLY ROW', .155, '#ffae2e', GLOW).rot('Y', 180).move(0, 2.72, -hz), sh.cast, (0, 0, 1)))
        d = []
        for z in (-5.45, -4.55, .35, 1.65): d.append(sh.strip([(1, .42, z), (1, 2.55, z)], X, .02, '#050506', MATTE, .004, .09))
        d.append(tube([(1.18, 2.55, -hz + .25), (1.42, 2.5, -hz - .05), (1.45, 2.3, -hz - .08)], .02, 5, BLACK, PLASTIC)); d.append(box(.20, .42, .10, BLACK, PLASTIC, (1.45, 2.06, -hz - .08), .03)); m.both(*d)
        m.add(box(1.7, .22, 2.4, '#dfe2e4', ENAMEL, (0, 3.12, 2.6), .08, 2), box(1.5, .18, 1.6, '#dfe2e4', ENAMEL, (0, 3.10, -2.4), .07, 2), tube([(-1.1, .55, -hz - .07), (0, .55, -hz - .12), (1.1, .55, -hz - .07)], .05, 6, BLACK, PLASTIC))
    m.add(box(1.9, .3, 11, '#08080a', MATTE, (0, .5, 0), 0)); cs = lambda x, z: 3.03
    for a, b in ((-5.6, -3.4), (-1.5, 1.2), (3.9, 5.75)): m.add(snowcap(cs, -1.08, 1.08, a, b, .13, *((3, 3) if far else (6, 6)), 5, .05, 4))
    m.extra = dict(wheels=[[sx * 1.10, .5, z, .5 / .52] for z in WZ for sx in (1, -1)], wheel='wheelTruck', radius=.5); return m

def train(far=False):
    m = Model('trainCar' + ('_far' if far else '')); hz = 9.9; W = 1.42; X, F, B = (1, 0, 0), (0, 0, -1), (0, 0, 1); lv = 0 if far else 1
    sh = tub(19.8, W, .95, 3.62, [-hz, -hz + .35, -8.2, -5, -1.7, 1.7, 5, 8.2, hz - .35, hz], [.10, 0, 0, .10, .30, .50], [.10, 0, 0, .10, .30, .50], .22, .22, [0, .08, .40, .74, .93, 1], [.97, 1, 1, .985, .90, .74], lv, .12, taper=.93, col='#d9dcdf', cls=ENAMEL)
    for y0, y1, c, k in ((.8, 1.16, '#5d6268', ENAMEL), (1.40, 1.62, '#ffffff', PAINT), (3.02, 3.20, '#ffffff', PAINT)):
        p = sh.region(srect(-9.2, 9.2, y0, y1), X, .1); sh.paint(p, c, k)
    for d, z in ((F, -hz), (B, hz)):
        p = sh.region(rect(-3, 3, .8, 1.72, z), d, .25); sh.paint(p, '#ffffff', PAINT); p = sh.region([(-1.16, 1.72, z), (-1.0, 3.18, z), (1.0, 3.18, z), (1.16, 1.72, z)], d, .15); sh.paint(p, TINT, GLASS)
        if not far: sh.sink(p, .012)
        p = sh.region(rect(.72, 1.12, 1.30, 1.46, z), d, .1); sh.paint(p, WARM if z < 0 else RED, HEAD if z < 0 else GLOW)
    D = (-6.3, 0, 6.3)
    for a, b in ((-9.0, -7.25), (-5.35, -3.3), (-3.0, -.95), (.95, 3.0), (3.3, 5.35), (7.25, 9.0)):
        p = sh.region(srect(a, b, 1.78, 2.86), X, .3); sh.paint(p, '#0b0c0e' if far else '#8f8166', GLASS if far else WINDOW); (None if far else sh.sink(p, .02))
    for z in D:
        for s in (-1, 1):
            p = sh.region(srect(z + (.03 if s > 0 else -.68), z + (.68 if s > 0 else -.03), 1.70, 2.82), X, .3); sh.paint(p, '#0b0c0e' if far else '#8f8166', GLASS if far else WINDOW)
            if not far: sh.sink(p, .015)
    m.add(sh.parts()); m.add(box(2.5, .32, 18.4, '#141517', MATTE, (0, .86, 0), 0))
    d = []
    if not far:
        for z in D:
            for o in (-.76, 0, .76): d.append(sh.strip([(1, 1.0, z + o), (1, 3.0, z + o)], X, .022, '#050506', MATTE, .004, .09))
        m.add(drape(text('OAK GROVE', .17, '#ffae2e', GLOW).rot('Y', 180).move(0, 3.02, -hz), sh.cast, (0, 0, 1)))
    for z in (-6.6, 6.6):
        for o in () if far else (-1.05, 1.05): d.append(cyl(.36, .12, 8 if far else 14, '#55585c', STEEL, bevel=.02).rot('Z', -90).move(.68, .36, z + o))
        d.append(box(.16, .22, 2.9, '#1c1d20', PLASTIC, (.88, .46, z), .04)); 
        if not far: d += [box(.2, .16, .3, '#2a2c30', PLASTIC, (.90, .36, z - 1.05), .03), box(.2, .16, .3, '#2a2c30', PLASTIC, (.90, .36, z + 1.05), .03), cyl(.12, .3, 8, '#3a3d42', PLASTIC, (.92, .38, z))]
    for z in (-3, 0, 3): d.append(box(.9, .42, 2.0, '#26282b', PLASTIC, (.7, .62, z), .05))
    m.both(*d); m.add(box(.3, .22, .5, '#2b2d30', STEEL, (0, .72, -hz - .1), .04), box(.3, .22, .5, '#2b2d30', STEEL, (0, .72, hz + .1), .04))
    for z in (-6, 0, 6): m.add(box(1.5, .2, 3, '#aeb3b8', ENAMEL, (0, 3.76, z), .07)); 
    for a, b in ((-9.1, -7.6), (-4.4, -1.6), (1.6, 4.4), (7.6, 9.1)): m.add(snowcap(lambda x, z: 3.70 - .10 * abs(x) ** 2, -.98, .98, a, b, .13, *((3, 3) if far else (6, 6)), 5, .05, 4))
    return m

def plow():
    m = Model('plow'); W = '#ffffff'; X, F, B, U = (1, 0, 0), (0, 0, -1), (0, 0, 1), (0, 1, 0); DK = '#1a1b1e'; ORR = PAINT
    # hood and cab
    hd = tub(2, .80, 1.02, 1.80, [-3.55, -3.3, -2.8, -2.2, -1.75], [0, 0, .02, .06, .16], [0] * 5, .16, 0, [0, .1, .5, .88, 1], [1, 1.02, 1, .95, .82], 1, .06, taper=.93)
    p = hd.region(rect(-.52, .52, 1.10, 1.66, -3.55), F, .2); hd.paint(p, '#101113', PLASTIC); hd.sink(p, .04); m.add(hd.parts())
    for y in (1.18, 1.27, 1.36, 1.45, 1.54): m.add(tube([(-.50, y, -3.535), (.50, y, -3.535)], .02, 5, CHR, CHROME, False))
    cb = tub(2, 1.06, 1.05, 2.92, [-1.95, -1.75, -1.2, -.65, -.45], [-.06, 0, .06, .22, .36, .42], [0] * 6, .12, .04, [0, .1, .45, .80, .95, 1], [1, 1.02, 1, .93, .88, .78], 1, .06, taper=.95)
    p = cb.region([(-.93, 1.98, -2), (-.84, 2.68, -2), (.84, 2.68, -2), (.93, 1.98, -2)], F, .15); cb.paint(p, TINT, GLASS); cb.sink(p, .015)
    p = cb.region([(1, 1.95, -1.52), (1, 2.62, -1.36), (1, 2.66, -.72), (1, 1.95, -.72)], X, .2); cb.paint(p, TINT, GLASS); cb.sink(p, .015); m.add(cb.parts())
    m.both(cb.strip([(1, 1.2, -1.62), (1, 1.85, -1.62)], X, .015, '#050506', MATTE, .003), cb.strip([(1, 1.2, -.62), (1, 2.7, -.62)], X, .015, '#050506', MATTE, .003), box(.04, .035, .2, DK, PLASTIC, (1.09, 1.72, -.84), .01))
    m.both(tube([(1.0, 2.5, -1.62), (1.32, 2.52, -1.78), (1.36, 2.4, -1.8), (1.34, 1.82, -1.78), (1.02, 1.78, -1.62)], .016, 5, DK, PLASTIC, False), box(.24, .52, .09, DK, PLASTIC, (1.36, 2.12, -1.80), .03), box(.20, .46, .01, '#4b5560', CHROME, (1.36, 2.12, -1.75), 0))
    # front fenders over the steer axle, bumper, lamps
    A = [math.pi * (-.02 + 1.04 * i / 10) for i in range(11)]
    fen = [[(.66, .52 + .66 * math.sin(a), -2.6 + .72 * math.cos(a)), (.90, .52 + .70 * math.sin(a), -2.6 + .76 * math.cos(a)), (1.16, .52 + .68 * math.sin(a), -2.6 + .74 * math.cos(a)), (1.23, .52 + .61 * math.sin(a), -2.6 + .66 * math.cos(a)), (1.21, .52 + .58 * math.sin(a), -2.6 + .63 * math.cos(a)), (.68, .52 + .60 * math.sin(a), -2.6 + .65 * math.cos(a))] for a in A]
    m.both(loft(fen, W, PAINT, angle=50, caps=True).xf(np.eye(4)), box(.40, .06, .9, DK, STEEL, (1.02, .62, -1.35), .02), box(.40, .06, .7, DK, STEEL, (1.02, .98, -1.32), .02), cyl(.30, 1.0, 12, '#9a9da2', STEEL, bevel=.03).rot('X', 90).move(.92, .82, -.75))
    m.add(box(2.3, .34, .22, DK, ENAMEL, (0, .78, -3.72), .04), box(.78, .32, 7.6, '#141517', MATTE, (0, .84, .3), .03))
    m.both(box(.30, .20, .16, DK, PLASTIC, (.86, 1.24, -3.42), .04), lathe([(.085, 0), (.08, .03), (0, .045)], 12, WARM, HEAD).rot('X', -90).move(.86, 1.24, -3.50))
    m.both(tube([(.80, 1.75, -3.1), (.92, 2.0, -3.25)], .025, 5, DK, STEEL), box(.26, .2, .16, DK, PLASTIC, (.95, 2.08, -3.28), .04), lathe([(.09, 0), (.085, .03), (0, .045)], 12, WARM, HEAD).rot('X', -90).move(.95, 2.08, -3.36), box(.07, .05, .05, AMB, GLOW, (.75, 2.99, -1.45), .015))
    m.add(tube([(1.0, 1.3, -.32), (1.0, 3.05, -.32), (1.0, 3.2, -.24)], .065, 8, CHR, CHROME, angle=50), tube([(1.0, 1.5, -.32), (1.0, 2.5, -.32)], .09, 8, '#3a3c40', STEEL))
    # dump body with ribs, cab shield, salt load, spreader
    m.add(prism([(-.12, 1.32), (-.12, 2.72), (3.72, 2.56), (3.94, 1.32)], -1.18, 1.18, W, PAINT, .03))
    m.add(prism([(-1.35, 3.02), (-1.35, 3.08), (-.06, 2.80), (-.10, 2.68)], -1.1, 1.1, W, PAINT, .015))
    m.both(*[box(.09, 1.16, .10, W, PAINT, (1.215, 1.95, z), .025) for z in (.35, 1.05, 1.75, 2.45, 3.15)], box(.12, .12, 3.9, W, PAINT, (1.21, 2.62, 1.8), .03).rot('X', 0), box(.12, .10, 3.95, W, PAINT, (1.20, 1.36, 1.85), .03))
    m.add(snowcap(lambda x, z: 2.60 + .28 * math.exp(-((z - 1.7) / 1.1) ** 2 - (x / .7) ** 2), -1.12, 1.12, .0, 3.68, .10, 8, 9, 7, .06, 6))
    m.add(prism([(3.80, 2.35), (4.62, 2.35), (4.40, 1.42), (3.98, 1.42)], -.95, .95, '#c9ccd0', ENAMEL, .03), box(.5, .5, .36, DK, STEEL, (0, 1.12, 4.20), .04), lathe([(.42, 0), (.42, .04), (.10, .07), (.05, .2)], 14, '#8f9398', STEEL, (0, .72, 4.28)), snowcap(lambda x, z: 2.36, -.90, .90, 3.84, 4.58, .12, 6, 3, 5, .03, 2, col='#e9eef2'))
    m.both(box(.10, .30, .07, DK, PLASTIC, (1.08, 1.62, 3.99), .02), box(.06, .10, .05, RED, GLOW, (1.08, 1.70, 4.02), .01), box(.06, .07, .05, AMB, GLOW, (1.08, 1.56, 4.02), .01))
    for i in range(6): m.add(box(.17, .10, .012, '#e8b81c' if i % 2 else '#101113', PLASTIC, (-.72 + .29 * i, 1.55, 4.47), 0))
    # beacons
    for x in (-.55, .55): m.add(cyl(.10, .05, 10, DK, PLASTIC, (x, 3.05, -1.0)), lathe([(.085, 0), (.085, .11), (.06, .16), (0, .17)], 10, '#ff8a10', BEACON, (x, 3.10, -1.0), angle=50))
    m.both(box(.05, .12, .10, '#ff8a10', BEACON, (1.13, 2.78, 3.55), .02))
    # rear mud flaps, inner duals and axle guards
    for z in (1.75, 3.05): m.both(lathe([(.30, -.13), (.51, -.11), (.51, .11), (.30, .13)], 12, RUBBER, MATTE).rot('Z', -90).move(.75, .52, z))
    m.both(box(.60, .55, .02, '#0b0b0c', MATTE, (.92, .62, 3.95), 0), box(.62, .05, 2.4, DK, STEEL, (.92, 1.20, 2.4), .015))
    # the blade: curved mouldboard, cutting edge, ribs, push frame, markers
    P = [(-.02, 0), (.10, .10), (.20, .30), (.24, .54), (.20, .80), (.08, 1.04), (-.12, 1.22), (-.24, 1.27)]; n = 9; xs = [-1.85 + 3.7 * i / (n - 1) for i in range(n)]; bl = []
    fr = [[(x, y + .12 + (abs(x) / 1.85) ** 2 * .10 * (y / 1.27), z) for z, y in P] for x in xs]; bk = [[(x, y, z + .035) for x, y, z in r] for r in fr]
    bl.append(loft(fr[::-1], W, PAINT, closed=False, angle=60)); bl.append(loft(bk, W, PAINT, closed=False, angle=60))
    for s in (0, -1): bl.append(Part([p for a, b in zip(fr[s], bk[s]) for p in (a, b)], [((2*i, 2*i+1, 2*i+3, 2*i+2) if s == 0 else (2*i, 2*i+2, 2*i+3, 2*i+1)) for i in range(len(P) - 1)], W, PAINT))
    bl.append(loft([[(x, y, z) for x, y, z in (a[-1], b[-1])] for a, b in zip(fr, bk)], W, PAINT, closed=False)); bl.append(box(3.72, .20, .035, '#9ea2a7', STEEL, (0, .10, -.035), .008))
    for x in (-1.55, -.95, -.32, .32, .95, 1.55): bl.append(prism([(.04, .10), (.17, .22), (.27, .44), (.28, .66), (.24, .92), (.12, 1.14), (.30, .95), (.44, .62), (.34, .26), (.16, .06)], x - .025, x + .025, W, PAINT))
    for x in (-1.80, 1.80): bl += [tube([(x, 1.35, -.10), (x, 2.05, -.06)], .013, 5, '#ff5a10', PLASTIC), box(.02, .15, .20, '#ff5a10', PLASTIC, (x, 1.98, .05), 0)]
    bl.append(snowcap(lambda x, z: .02, -1.75, 1.75, -.75, .05, .34, 9, 4, 4, .06, 9, .6)); bl.append(tube([(-1.5, .62, .34), (1.5, .62, .34)], .05, 6, DK, STEEL))
    for q in bl: m.add(q.rot('Y', -11).move(0, 0, -4.75))
    m.both(tube([(.18, .55, -3.6), (.62, .55, -4.35)], .06, 6, DK, STEEL), tube([(.30, 1.0, -3.7), (.34, .72, -4.35)], .045, 8, CHR, CHROME)); m.add(box(.9, .5, .10, DK, STEEL, (0, .82, -3.86), .03))
    wh = [[s * 1.02, .52, -2.6, 1] for s in (1, -1)] + [[s * x, .52, z, 1] for z in (1.75, 3.05) for s in (1, -1) for x in (1.08,)]
    m.extra = dict(wheels=wh, wheel='wheelTruck', radius=.52); return m

def limb(P, R, col, cls=PLASTIC, sides=8): return tube(P, R, sides, col, cls, True, 80)
def snowmobile():
    m = Model('snowmobile'); DK = '#141518'; X, F, B, U = (1, 0, 0), (0, 0, -1), (0, 0, 1), (0, 1, 0)
    # track loop and tunnel
    L = [(.02, .16), (.16, .02), (1.30, .02), (1.50, .10), (1.58, .26), (1.46, .42), (1.25, .46), (.10, .46), (-.02, .32)]; m.add(prism(L, -.21, .21, '#0c0c0d', MATTE, .02))
    for i in range(12): m.add(box(.40, .035, .025, '#17181a', MATTE, (0, .018, .20 + i * .10), 0))
    for i in range(5): a = -1.2 + i * .55; m.add(box(.40, .03, .035, '#17181a', MATTE, (0, .26 + .185 * math.sin(a), 1.41 + .185 * math.cos(a)), 0))
    m.add(prism([(-.15, .44), (-.15, .56), (1.62, .60), (1.72, .50), (1.62, .46)], -.24, .24, '#c9ccd0', STEEL, .015)); m.both(box(.13, .025, 1.15, DK, PLASTIC, (.30, .33, .42), .01), tube([(.24, .5, .1), (.36, .34, .0), (.36, .34, .9)], .012, 5, DK, PLASTIC, False))
    for z in (.42, 1.02): m.both(cyl(.085, .05, 10, '#33353a', PLASTIC).rot('Z', -90).move(.20, .13, z))
    # seat
    m.add(blob([(x * w, y, z) for z, y0, y1, w in ((.02, .56, .74, .13), (.35, .56, .76, .16), (.8, .57, .78, .18), (1.30, .59, .84, .17)) for x, y in ((-1, y0), (1, y0), (.8, y1), (-.8, y1))], [(3, 2, 1, 0)] + [(k*4+i, k*4+(i+1) % 4, (k+1)*4+(i+1) % 4, (k+1)*4+i) for k in range(3) for i in range(4)] + [(12, 13, 14, 15)], '#17181b', PLASTIC, 1, None))
    # cowl
    zs = [-1.22, -1.12, -.85, -.45, -.05, .08]; tp = [.50, .60, .74, .92, .96, .90]
    def fn(i, j, f):
        T = [0, .3, .7, 1]; w = [.20, .27, .38, .40, .30, .24][i] * [.75, 1, .92, .62][j]; b = [.30, .24, .22, .26, .36, .44][i]; return w * f, b + (tp[i] - b) * T[j] + (.03 * (1 - f * f) if j == 3 else 0), zs[i] + (.10 * f * f if i < 2 else 0)
    c = Shell(*cage(5, 3, 3, fn, 2), W_, PAINT)
    p = c.region([(1, .30, -.75), (1, .52, -.80), (1, .62, -.12), (1, .34, -.10)], X, .1); c.paint(p, DK, PLASTIC); p = c.region([(1, .575, -.88), (1, .62, -.90), (1, .78, -.10), (1, .70, -.06)], X, .05, only=[0]); c.paint(p, '#f2f2ee', ENAMEL)
    p = c.region([(.05, .50, -1.2), (.07, .585, -1.2), (.26, .64, -1.2), (.24, .53, -1.2)], F, .08); c.paint(p, WARM, HEAD); m.add(c.parts())
    ws = [[(x * w, y, z - .10 * (1 - x * x)) for x in (-1, -.6, 0, .6, 1)] for w, y, z in ((.27, .93, -.42), (.27, 1.10, -.28), (.22, 1.24, -.16))]; m.add(loft(ws, '#1a2026', GLASS, False), loft([r[::-1] for r in ws], '#1a2026', GLASS, False))
    # skis, suspension, bars, rear
    sk = [(-1.75, .17), (-1.66, .08), (-1.50, .03), (-1.1, .02), (-.55, .02), (-.45, .04)]
    m.both(loft([[(.50 - w, y, z), (.50 + w, y, z), (.50 + w, y + .025, z), (.50 - w, y + .025, z)] for (z, y), w in zip(sk, (.04, .065, .075, .075, .075, .05))], '#f2f2ee', PLASTIC, caps=True, angle=30), box(.05, .20, .12, DK, STEEL, (.50, .15, -1.0), .015), tube([(.49, .20, -1.0), (.20, .36, -.86)], .02, 5, '#b01c1c', ENAMEL), tube([(.49, .16, -1.0), (.18, .28, -.70)], .02, 5, '#b01c1c', ENAMEL), tube([(.45, .24, -.98), (.24, .56, -.80)], .032, 6, '#d8a21c', ENAMEL))
    m.add(tube([(0, .85, -.30), (0, 1.03, -.12)], .03, 6, DK, STEEL), tube([(-.36, 1.02, .02), (-.2, 1.05, -.10), (.2, 1.05, -.10), (.36, 1.02, .02)], .015, 6, DK, STEEL)); m.both(tube([(.24, 1.045, -.08), (.37, 1.02, .02)], .022, 6, '#0b0b0c', MATTE))
    m.add(box(.30, .06, .03, RED, GLOW, (0, .74, 1.45), .01), tube([(-.19, .58, 1.45), (-.19, .74, 1.60), (.19, .74, 1.60), (.19, .58, 1.45)], .014, 5, '#c9ccd0', STEEL, False), box(.09, .05, .30, DK, STEEL, (0, .44, 1.74), .01), lathe([(.035, 0), (.035, .02)], 8, CHR, CHROME, (0, .46, 1.84)), ball(.035, CHR, CHROME, (0, .515, 1.84), 8, 5))
    # Sully
    JK, JK2, PT, BT, GL = '#a31b1e', '#e9e5da', '#26313f', '#6d4a2c', '#141416'
    hip = V(0, .86, .52); m.add(limb([hip + V(0, -.06, .06), hip + V(0, .06, .04), hip + V(0, .24, -.02), hip + V(0, .42, -.10), hip + V(0, .54, -.13), hip + V(0, .60, -.14)], [.17, .215, .225, .22, .15, .075], JK, PLASTIC, 12).scale(1, 1, 1))
    m.add(limb([hip + V(0, .155, .012), hip + V(0, .225, -.012)], [.232, .232], JK2, PLASTIC, 12)); m.add(tube([hip + V(0, .56, -.14), hip + V(0, .63, -.15)], [.105, .10], 10, '#2d6b46', PLASTIC))
    m.both(limb([hip + V(.09, .0, .02), V(.22, .84, .28), V(.27, .82, .10), V(.29, .64, .14), V(.30, .46, .20)], [.125, .115, .10, .082, .075], PT, PLASTIC), limb([V(.30, .56, .17), V(.30, .44, .20), V(.30, .40, .20)], [.085, .09, .08], BT, PLASTIC), blob([(.30 + a * .055, .37 + b * .045, .10 + c * .15) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], BT, PLASTIC, 1, {(a, b): .4 for a in range(8) for b in range(8)}),
        limb([hip + V(.17, .49, -.12), hip + V(.255, .44, -.14), V(.385, 1.12, .24), V(.34, 1.07, .10), V(.31, 1.06, .02)], [.085, .098, .078, .062, .055], JK, PLASTIC), limb([V(.325, 1.065, .06), V(.31, 1.055, -.03), V(.29, 1.05, -.09)], [.052, .062, .045], GL, PLASTIC, 7))
    hd = V(0, 1.60, .355); m.add(ball(.155, '#1c7a3d', PAINT, hd, 14, 9, (.95, 1.05, 1.08)))
    # visor and chin bar
    vz = [[(math.sin(a) * .150, hd[1] + y, hd[2] - math.cos(a) * r) for a in [math.radians(-68 + 17 * i) for i in range(9)]] for y, r in ((-.045, .176), (.02, .182), (.075, .166))]; m.add(loft(vz, '#2a1608', GLASS, False, angle=80))
    ch = [[(math.sin(a) * .148, hd[1] + y, hd[2] - math.cos(a) * r) for a in [math.radians(-75 + 25 * i) for i in range(7)]] for y, r in ((-.150, .12), (-.125, .185), (-.055, .182))]; m.add(loft(ch, '#f2f2ee', ENAMEL, False, angle=80), loft([[(x * k, hd[1] + .04 + y, z) for x, y, z in ((-.02, .118 * k, -.10), (.02, .118 * k, -.10), (.02, .125 * k, .06), (-.02, .125 * k, .06))] for k in (1.0, 1.06)], '#f2f2ee', ENAMEL))
    m.extra = dict(hitch=[0, .52, 1.84]); return m
W_ = '#ffffff'
if __name__ == '__main__':
    g = Glb(); kw = dict(rays=28, dist=.9, floor=.30); fw = dict(rays=14, dist=.9, floor=.32)
    for s in (SED, SUV, HAT, PIC, VAN): g.model(car(s), **kw); g.model(car(s, True), **fw)
    g.model(bus(), **kw); g.model(bus(True), **fw); g.model(train(), **kw); g.model(plow(), **kw); g.model(snowmobile(), **kw)
    for n, r, w, t in (('wheelCar', .335, .225, False), ('wheelTruck', .52, .28, True)): g.model(wheel(n, r, w, t), rays=20, dist=.3, ground=False); g.model(wheel(n + '_far', r, w, t, True), rays=12, dist=.3, ground=False)
    g.save(OUT)
