"""Goose, turkey, dog, squirrel, rat. One mesh each with soft bone weights; bones are posed in src/props.ts. Heads look at -z."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from props_lib import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'props_animals.glb')
sin, cos, pi = math.sin, math.cos, math.pi
mix = lambda a, b, t: lin(a) * (1 - t) + lin(b) * t if isinstance(a, str) else a * (1 - t) + b * t
def body(P, n, sides, col, wt, cls=MATTE, end=(True, True)):
    """Organic tube. P: (x, y, z, half width, half height). col(t, a, p) with a = angle, 0 at +x side, pi/2 on top. wt(t, p) -> {bone: w}."""
    k = len(P); xs = list(range(k)); C = [[(i, q[c]) for i, q in enumerate(P)] for c in range(5)]; R = [[curve(C[c], (k - 1) * i / (n - 1)) for c in range(5)] for i in range(n)]
    cen = [V(*r[:3]) for r in R]; v, f, vc, W = [], [], [], []; big = max((np.cross(V(1, 0, 0), cen[min(i+1, n-1)] - cen[max(i-1, 0)]) for i in range(n)), key=lambda u: abs(u[1])); sgn = 1 if big[1] >= 0 else -1  # one sign for the whole tube, so rings never flip
    for i, r in enumerate(R):
        T = cen[min(i + 1, n - 1)] - cen[max(i - 1, 0)]; T /= np.linalg.norm(T); side = V(1, 0, 0) - T * T[0]; side /= np.linalg.norm(side); up = np.cross(side, T) * sgn
        for j in range(sides): a = 2 * pi * j / sides; p = cen[i] + side * cos(a) * r[3] + up * sin(a) * r[4]; v.append(p); t = i / (n - 1); vc.append(lin(col(t, a, p))); W.append(wt(t, p))
    for i in range(n - 1):
        for j in range(sides): q = (j + 1) % sides; f.append((i*sides+j, i*sides+q, (i+1)*sides+q, (i+1)*sides+j))
    for e, i in ((0, 0), (1, n - 1)):
        if end[e]: v.append(cen[i]); vc.append(lin(col(i / (n - 1), 0, cen[i]))); W.append(wt(i / (n - 1), cen[i])); c = len(v) - 1; f += [(c, i*sides+(j+1) % sides, i*sides+j) if e == 0 else (c, i*sides+j, i*sides+(j+1) % sides) for j in range(sides)]
    # make the winding face outward whatever way the path runs
    a = np.array(v); q = f[(n // 2) * sides]; nn = np.cross(a[q[1]] - a[q[0]], a[q[2]] - a[q[0]])
    if nn @ (a[q[0]] - cen[n // 2]) < 0: f = [g[::-1] for g in f]
    p = Part(v, f, '#ffffff', cls, 180, uvec=np.array(vc)); p.w = W; return p
def tag(p, w):
    p.w = [w if isinstance(w, dict) else {w: 1.}] * len(p.v); return p
def seg(a, b, w): return lambda t, p: {a: 1 - smooth((t - w[0]) / (w[1] - w[0])), b: smooth((t - w[0]) / (w[1] - w[0]))}
def mir(p, m):
    q = p.mirror(); q.w = [{m.get(k, k): x for k, x in (e or {}).items()} for e in p.w]; return q
def sheet(rows, cols, w, thick=.006):
    """Feathered sheet with two sides. rows of points, one colour per row/col."""
    n = len(rows[0]); v = [p for r in rows for p in r]; f = []
    for i in range(len(rows) - 1):
        for j in range(n - 1): f.append((i*n+j, i*n+j+1, (i+1)*n+j+1, (i+1)*n+j))
    p = Part(v, f, '#ffffff', MATTE, 180, uvec=np.array([lin(c) for r in cols for c in r])); p.w = [w(i, j) for i in range(len(rows)) for j in range(n)]; return p

def goose():
    m = Model('goose'); B = dict(body=0, neck0=1, neck1=2, head=3, wingL=4, wingL2=5, wingR=6, wingR2=7, legL=8, footL=9, legR=10, footR=11); MR = {4: 6, 5: 7, 8: 10, 9: 11}
    BR, BR2, BUF, WHT, BK = '#5d4d3f', '#7d6a57', '#c3b49c', '#ece8df', '#15120f'
    def bc(t, a, p):
        top = sin(a); band = .5 + .5 * sin(p[2] * 95 + abs(p[0]) * 20)
        if t > .93: return BK if top > -.3 else WHT
        if t > .80: return WHT if top < .55 else BR
        if top < -.35: return mix(BUF, WHT, smooth((t - .45) / .3))
        return mix(mix(BR, BR2, band * .8), lin(BUF), smooth((.25 - top) / .6) * .85)
    P = [(0, .47, -.315, .045, .05), (0, .44, -.26, .105, .115), (0, .41, -.12, .155, .155), (0, .40, .06, .165, .155), (0, .425, .22, .125, .12), (0, .455, .34, .075, .07), (0, .47, .43, .05, .022), (0, .475, .50, .045, .008)]
    m.add(body(P, 17, 14, bc, lambda t, p: {0: 1}))
    N = [(0, .43, -.24, .075, .085), (0, .50, -.315, .052, .056), (0, .60, -.35, .036, .038), (0, .72, -.345, .030, .032), (0, .82, -.345, .030, .032), (0, .87, -.37, .034, .036)]
    m.add(body(N, 13, 10, lambda t, a, p: mix(BUF, BK, smooth((t - .10) / .10)), lambda t, p: ({0: 1 - smooth(t / .3), 1: smooth(t / .3)} if t < .35 else {1: 1 - smooth((t - .4) / .25), 2: smooth((t - .4) / .25)} if t < .8 else {2: 1 - smooth((t - .82) / .16), 3: smooth((t - .82) / .16)})))
    H = [(0, .875, -.325, .024, .026), (0, .888, -.355, .040, .044), (0, .886, -.40, .042, .045), (0, .872, -.445, .030, .032), (0, .860, -.47, .021, .022), (0, .853, -.51, .017, .012), (0, .848, -.535, .012, .006)]
    m.add(body(H, 13, 10, lambda t, a, p: WHT if .17 < t < .52 and sin(a) < .42 and abs(cos(a)) > .25 else BK, lambda t, p: {3: 1})); m.both(tag(ball(.0065, '#050505', GLASS, (.037, .897, -.412), 5, 3), 3))
    # wings modelled open; three feather rows, folded by the rig
    xs = [0, .10, .22, .34, .46, .58, .68, .74]; lead = [-.12, -.15, -.17, -.16, -.12, -.05, .04, .12]; trail = [.17, .18, .18, .17, .17, .18, .18, .16]; X0 = .11
    rows, cols = [], []
    for u in (0, .22, .55, .86, 1): rows.append([(X0 + x, .50 + .028 * sin(u * pi * .8) - x * .02, l + (t - l) * u) for x, l, t in zip(xs, lead, trail)]); cols.append([({0: BR2, .22: BR, .55: BR2, .86: BR}.get(u, '#a08c74') if i % 2 or u < .5 else mix(BR, BR2, .4)) if x < .45 else '#2a231d' if u > .3 else BR for i, x in enumerate(xs)])
    rows[-1] = [(p[0], p[1], p[2] + (.022 if i % 2 else -.012)) for i, p in enumerate(rows[-1])]
    ww = lambda i, j: {4: 1 - smooth((xs[j] - .26) / .14), 5: smooth((xs[j] - .26) / .14)}; w = sheet([r[::-1] for r in rows], [c[::-1] for c in cols], lambda i, j: ww(i, len(xs) - 1 - j)); under = w.copy(); under.f = [q[::-1] for q in w.f]; under.vcol = np.array([lin(BUF) * (.8 if i % 3 else .6) for i in range(len(w.v))]); under.v = w.v - V(0, .010, 0); under.w = w.w
    for q in (w, under): m.add(q, mir(q, MR))
    LG = '#1c1a18'
    leg = tube([(.065, .34, .02), (.068, .25, .03), (.068, .16, .045), (.068, .02, .02)], [.045, .026, .013, .011], 6, LG, PLASTIC); leg.w = [{8: 1} if p[1] > .15 else {9: 1} for p in leg.v]
    ft = Part([(.068, .022, .035), (.018, .006, -.10), (.068, .010, -.125), (.118, .006, -.10), (.068, .03, .01)], [(0, 1, 2, 4), (0, 4, 2, 3), (0, 3, 2, 1)], LG, PLASTIC, 20); tag(ft, 9)
    for q in (leg, ft): m.add(q, mir(q, MR))
    m.extra = dict(bones=[dict(n='body', p=-1, at=[0, .40, .03]), dict(n='neck0', p=0, at=[0, .46, -.27]), dict(n='neck1', p=1, at=[0, .66, -.35]), dict(n='head', p=2, at=[0, .865, -.35]), dict(n='wingL', p=0, at=[.11, .50, -.10]), dict(n='wingL2', p=4, at=[.42, .49, -.12]), dict(n='wingR', p=0, at=[-.11, .50, -.10]), dict(n='wingR2', p=6, at=[-.42, .49, -.12]), dict(n='legL', p=0, at=[.065, .33, .02]), dict(n='footL', p=8, at=[.068, .16, .045]), dict(n='legR', p=0, at=[-.065, .33, .02]), dict(n='footR', p=10, at=[-.068, .16, .045])]); return m
def turkey():
    m = Model('turkey'); MR = {4: 6, 5: 7, 8: 10, 9: 11}; BZ, BZ2, CH, BUF = '#33241a', '#5a3b22', '#7a4a26', '#cfae7e'
    def bc(t, a, p): s = .5 + .5 * sin(t * 62 + 1.5 * sin(a * 5)); c = mix(BZ, BZ2, s); return mix(c, lin('#4f4a2a'), .25 * (sin(a) > .3))
    P = [(0, .66, -.27, .05, .06), (0, .60, -.22, .125, .135), (0, .54, -.08, .18, .19), (0, .54, .10, .175, .185), (0, .57, .25, .12, .12), (0, .59, .35, .06, .05)]
    m.add(body(P, 17, 14, bc, lambda t, p: {0: 1}))
    N = [(0, .62, -.22, .085, .09), (0, .72, -.30, .052, .056), (0, .83, -.325, .031, .033), (0, .93, -.32, .026, .028), (0, .985, -.335, .028, .03)]
    m.add(body(N, 12, 9, lambda t, a, p: mix(BZ, '#8f4a48', smooth((t - .30) / .12)) if t < .6 else mix('#a8524e', '#7d93b0', smooth((t - .65) / .3)), lambda t, p: ({0: 1 - smooth(t / .3), 1: smooth(t / .3)} if t < .35 else {1: 1 - smooth((t - .4) / .25), 2: smooth((t - .4) / .25)} if t < .8 else {2: 1 - smooth((t - .82) / .16), 3: smooth((t - .82) / .16)})))
    H = [(0, .985, -.30, .02, .02), (0, 1.0, -.33, .033, .035), (0, .998, -.365, .032, .033), (0, .988, -.395, .02, .02), (0, .978, -.425, .012, .012), (0, .965, -.445, .006, .006)]
    m.add(body(H, 9, 9, lambda t, a, p: '#8aa0bd' if t < .62 else '#c9b890', lambda t, p: {3: 1})); m.both(tag(ball(.007, '#050505', GLASS, (.030, 1.006, -.362), 5, 3), 3))
    m.add(tag(tube([(0, .985, -.395), (.012, .965, -.42), (.014, .93, -.425)], [.008, .008, .005], 5, '#b5231f', PLASTIC), 3), tag(ball(.024, '#b5231f', PLASTIC, (0, .93, -.352), 6, 5, (.7, 1.5, .8)), 2), tag(tube([(0, .57, -.24), (0, .47, -.285), (0, .40, -.28)], [.014, .011, .004], 5, '#120e0b', MATTE), 0))
    xs = [0, .10, .22, .34, .45, .53]; lead = [-.10, -.12, -.12, -.09, -.02, .06]; trail = [.18, .20, .20, .19, .20, .18]; X0 = .15; rows, cols = [], []
    for u in (0, .3, .65, 1): rows.append([(X0 + x, .62 + .02 * sin(u * 2.5) - x * .02, l + (t - l) * u) for x, l, t in zip(xs, lead, trail)]); cols.append([(BZ2 if u < .4 else BZ) if x < .3 else ('#d8d0c0' if (i + int(u * 3)) % 2 else '#3a2d22') for i, x in enumerate(xs)])
    ww = lambda j: {4: 1 - smooth((xs[j] - .2) / .1), 5: smooth((xs[j] - .2) / .1)}; w = sheet([r[::-1] for r in rows], [c[::-1] for c in cols], lambda i, j: ww(len(xs) - 1 - j)); u2 = w.copy(); u2.f = [q[::-1] for q in w.f]; u2.v = w.v - V(0, .012, 0); u2.w = w.w
    for q in (w, u2): m.add(q, mir(q, MR))
    # tail fan: banded feathers, slightly cupped
    n = 15; v, f, c, k = [], [], [], 0; C0 = V(0, .60, .28)
    for i in range(n):
        a = math.radians(-84 + 168 * i / (n - 1)); h = math.radians(168 / (n - 1) * .56); bands = [(.03, BZ), (.17, BZ2), (.30, CH), (.355, '#1a120d'), (.385, '#1a120d'), (.40, BUF), (.43, BUF)]
        for j, (r, col) in enumerate(bands):
            for s in (-1, 1): aa = a + s * h * (1 if j < 6 else .55); rr = r * (1 - .05 * abs(a)); v.append(C0 + V(rr * sin(aa), rr * cos(aa), .10 * r / .43 - .06 * abs(sin(a)) * r + .004 * (i % 2))); c.append(lin(col) * (1.0 if i % 2 else .82))
        for j in range(len(bands) - 1): q = k + j * 2; f.append((q, q+1, q+3, q+2)); 
        k += len(bands) * 2
    fan = Part(v, f, '#ffffff', MATTE, 180, uvec=np.array(c)); back = fan.copy(); back.f = [q[::-1] for q in fan.f]; back.v = fan.v + V(0, 0, .008); m.add(tag(fan, 12), tag(back, 12)); m.add(tag(ball(.10, BZ2, MATTE, (0, .63, .27), 9, 6, (1.2, 1.1, .6)), 0))
    LG = '#a0665a'; leg = tube([(.075, .42, .03), (.08, .33, .02), (.08, .24, .05), (.08, .03, .02)], [.07, .045, .016, .014], 7, LG, PLASTIC); leg.vcol = np.array([lin(BZ if p[1] > .28 else LG) for p in leg.v]); leg.w = [{8: 1} if p[1] > .23 else {9: 1} for p in leg.v]; L = [leg]
    for a in (-32, 0, 32, 180): r = .11 if a != 180 else .05; L.append(tag(tube([(.08, .025, .02), (.08 + r * .6 * sin(math.radians(a)), .02, .02 - r * .6 * cos(math.radians(a))), (.08 + r * sin(math.radians(a)), .006, .02 - r * cos(math.radians(a)))], [.012, .011, .005], 4, LG, PLASTIC), 9))
    for q in L: m.add(q, mir(q, MR))
    m.extra = dict(bones=[dict(n='body', p=-1, at=[0, .54, .03]), dict(n='neck0', p=0, at=[0, .66, -.25]), dict(n='neck1', p=1, at=[0, .84, -.325]), dict(n='head', p=2, at=[0, .975, -.33]), dict(n='wingL', p=0, at=[.15, .62, -.08]), dict(n='wingL2', p=4, at=[.38, .61, -.08]), dict(n='wingR', p=0, at=[-.15, .62, -.08]), dict(n='wingR2', p=6, at=[-.38, .61, -.08]), dict(n='legL', p=0, at=[.075, .40, .03]), dict(n='footL', p=8, at=[.08, .24, .05]), dict(n='legR', p=0, at=[-.075, .40, .03]), dict(n='footR', p=10, at=[-.08, .24, .05]), dict(n='fan', p=0, at=[0, .60, .28])]); return m
QUAD = lambda b, hd, fl, fk, bl, bk, t1, t2: [dict(n='body', p=-1, at=b), dict(n='head', p=0, at=hd)] + [dict(n=n, p=p, at=a) for n, p, a in (('fl', 0, fl), ('fl2', 2, fk), ('fr', 0, [-fl[0], *fl[1:]]), ('fr2', 4, [-fk[0], *fk[1:]]), ('bl', 0, bl), ('bl2', 6, bk), ('br', 0, [-bl[0], *bl[1:]]), ('br2', 8, [-bk[0], *bk[1:]]), ('tail', 0, t1), ('tail2', 10, t2))]
QM = {2: 4, 3: 5, 6: 8, 7: 9}
def qleg(P, n, sides, col, b0, b1, knee, hipw):
    return body(P, n, sides, col, lambda t, p: {0: hipw * (1 - smooth(t / .22)), b0: (1 - smooth((t - knee + .08) / .16)) * (1 - hipw * (1 - smooth(t / .22))), b1: smooth((t - knee + .08) / .16)})
def dog():
    m = Model('dog'); G, G2, G3 = '#c08a48', '#e0b877', '#9a6a33'; gc = lambda t, a, p: mix(mix(G, G2, .5 + .5 * sin(p[2] * 31 + a * 3)), lin(G2 if sin(a) < 0 else G3), .4 * abs(sin(a)))
    P = [(0, .56, -.42, .06, .07), (0, .52, -.36, .115, .135), (0, .485, -.22, .135, .165), (0, .485, -.02, .13, .15), (0, .505, .16, .115, .125), (0, .52, .30, .115, .125), (0, .53, .39, .065, .075)]
    m.add(body(P, 17, 12, gc, lambda t, p: {0: 1})); m.add(body([(0, .53, -.32, .10, .115), (0, .63, -.41, .085, .095), (0, .72, -.47, .072, .075)], 7, 11, gc, lambda t, p: {0: 1 - smooth(t / .8), 1: smooth(t / .8)}))
    H = [(0, .735, -.40, .04, .04), (0, .755, -.44, .082, .080), (0, .755, -.50, .088, .083), (0, .735, -.555, .066, .062), (0, .715, -.61, .045, .043), (0, .705, -.67, .040, .036), (0, .700, -.705, .026, .024)]
    m.add(body(H, 15, 12, lambda t, a, p: mix(gc(t, a, p), lin(G2), smooth((t - .55) / .3) * .7), lambda t, p: {1: 1})); NO = '#171210'
    m.add(tag(ball(.019, NO, GLASS, (0, .716, -.712), 7, 4, (1.2, .85, .9)), 1), tag(tube([(-.03, .682, -.69), (0, .676, -.70), (.03, .682, -.69)], [.008, .010, .008], 4, NO, MATTE), 1), tag(ball(.022, '#c9595a', PLASTIC, (0, .672, -.665), 6, 4, (.9, .4, 1.4)), 1))
    ear = body([(.066, .815, -.46, .012, .030), (.092, .79, -.455, .016, .045), (.100, .735, -.46, .014, .045), (.094, .685, -.47, .006, .022)], 7, 7, lambda t, a, p: G3, lambda t, p: {1: 1}); m.add(ear, mir(ear, QM)); m.both(tag(ball(.0125, '#0a0706', GLASS, (.052, .775, -.555), 6, 4), 1))
    f1 = qleg([(.085, .50, -.27, .055, .085), (.088, .38, -.25, .045, .055), (.088, .26, -.235, .034, .038), (.088, .12, -.25, .027, .029), (.088, .045, -.255, .030, .032), (.088, .018, -.275, .034, .042)], 11, 8, gc, 2, 3, .45, .6); b1 = qleg([(.080, .50, .27, .062, .10), (.088, .38, .26, .055, .085), (.090, .27, .29, .036, .045), (.090, .17, .345, .026, .030), (.090, .06, .325, .026, .028), (.090, .018, .30, .034, .044)], 11, 8, gc, 6, 7, .45, .6)
    for q in (f1, b1): m.add(q, mir(q, QM))
    m.add(body([(0, .55, .37, .035, .035), (0, .57, .47, .030, .050), (0, .60, .58, .026, .065), (0, .65, .68, .018, .050), (0, .70, .75, .006, .012)], 11, 8, lambda t, a, p: G2 if sin(a) < -.2 else G, lambda t, p: {0: 1 - smooth(t / .15), 10: smooth(t / .15) * (1 - smooth((t - .4) / .2)), 11: smooth((t - .4) / .2)}))
    # quilted winter vest with a reflective stripe
    vs = [(0, .515, -.345, .128, .150), (0, .490, -.25, .152, .182), (0, .487, -.10, .150, .172), (0, .490, .05, .142, .158), (0, .496, .12, .134, .146)]
    v = body(vs, 13, 14, lambda t, a, p: '#d9dee3' if .58 < t < .70 else '#b3202a', lambda t, p: {0: 1}, PLASTIC, (True, True)); q = v.v.reshape if False else None
    for i in range(13):
        c = np.mean(v.v[i*14:(i+1)*14], 0); v.v[i*14:(i+1)*14] = c + (v.v[i*14:(i+1)*14] - c) * (1.045 if i % 2 else .985)
    m.add(v); m.add(tag(tube([(.105, .575, -.355), (0, .665, -.31), (-.105, .575, -.355)], .014, 6, '#1d2b45', PLASTIC, False), 0), tag(box(.05, .02, .03, '#a9aeb4', STEEL, (0, .668, -.10), .005), 0))
    m.extra = dict(bones=QUAD([0, .48, 0], [0, .66, -.42], [.085, .48, -.26], [.088, .26, -.235], [.082, .47, .27], [.090, .27, .30], [0, .55, .38], [0, .60, .56])); return m
def squirrel():
    m = Model('squirrel'); G, G2, W = '#6f665b', '#8d8375', '#e6e0d4'; gc = lambda t, a, p: W if sin(a) < -.55 else mix(G, '#8a6a48', .5 * max(0, sin(a)))
    m.add(body([(0, .165, -.155, .03, .034), (0, .150, -.11, .050, .055), (0, .135, -.03, .058, .062), (0, .135, .06, .072, .078), (0, .12, .13, .060, .066), (0, .115, .175, .025, .028)], 13, 11, gc, lambda t, p: {0: 1}))
    m.add(body([(0, .185, -.135, .034, .036), (0, .208, -.175, .043, .044), (0, .200, -.215, .034, .033), (0, .188, -.245, .018, .017), (0, .184, -.258, .008, .008)], 10, 10, lambda t, a, p: W if sin(a) < -.5 and t > .3 else G, lambda t, p: {0: 1 - smooth(t / .3), 1: smooth(t / .3)})); m.both(tag(ball(.0095, '#060505', GLASS, (.034, .213, -.205), 6, 4), 1), tag(ball(.02, G2, MATTE, (.026, .250, -.165), 6, 4, (.7, 1.2, .4)), 1)); m.add(tag(ball(.006, '#1c1512', GLASS, (0, .188, -.259), 5, 3), 1))
    f1 = qleg([(.036, .14, -.10, .022, .030), (.040, .085, -.105, .017, .019), (.040, .045, -.095, .012, .013), (.040, .010, -.115, .014, .016)], 8, 7, lambda t, a, p: mix(G, G2, .5), 2, 3, .5, .6); b1 = qleg([(.055, .13, .075, .034, .055), (.064, .08, .07, .030, .045), (.064, .04, .10, .016, .018), (.064, .010, .05, .017, .015)], 9, 8, lambda t, a, p: mix(G2, '#8a6a48', .3), 6, 7, .55, .5)
    for q in (f1, b1): m.add(q, mir(q, QM))
    m.add(body([(0, .115, .165, .020, .020), (0, .13, .235, .042, .045), (0, .21, .275, .056, .062), (0, .31, .265, .060, .064), (0, .385, .235, .054, .056), (0, .415, .27, .038, .045), (0, .40, .315, .014, .018)], 17, 10, lambda t, a, p: mix(G2 if sin(t * 70) > -.2 else G, W, .42 * max(0, abs(cos(a)) - .3)), lambda t, p: {0: 1 - smooth(t / .1), 10: smooth(t / .1) * (1 - smooth((t - .3) / .3)), 11: smooth((t - .3) / .3)}))
    m.extra = dict(bones=QUAD([0, .13, .03], [0, .185, -.14], [.036, .13, -.10], [.040, .06, -.10], [.055, .11, .075], [.064, .045, .09], [0, .115, .165], [0, .25, .275]))
    for p in m.p: p.v = p.v * 1.3
    for b in m.extra['bones']: b['at'] = [x * 1.3 for x in b['at']]
    return m
def rat():
    m = Model('rat'); G, G2, PK = '#4b423b', '#6d6157', '#c08a84'; gc = lambda t, a, p: mix(G, G2, .5 - .5 * sin(a) + .1 * sin(p[2] * 200))
    m.add(body([(0, .062, -.115, .020, .022), (0, .066, -.08, .032, .034), (0, .068, -.02, .038, .042), (0, .070, .045, .046, .050), (0, .062, .10, .036, .040), (0, .055, .13, .012, .014)], 13, 10, gc, lambda t, p: {0: 1}))
    m.add(body([(0, .068, -.10, .024, .025), (0, .072, -.135, .026, .026), (0, .066, -.17, .017, .017), (0, .060, -.20, .007, .007)], 9, 9, gc, lambda t, p: {0: 1 - smooth(t / .3), 1: smooth(t / .3)})); m.add(tag(ball(.006, PK, PLASTIC, (0, .060, -.203), 5, 3), 1)); m.both(tag(ball(.0058, '#050404', GLASS, (.0195, .080, -.152), 5, 4), 1), tag(ball(.016, PK, MATTE, (.021, .098, -.125), 7, 4, (.9, 1, .35)), 1))
    for a in (-.35, .1, .5): m.both(tag(Part([(.008, .060, -.192), (.05, .062 + a * .03, -.185 + a * .02), (.008, .0615, -.190)], [(0, 1, 2)], '#b7ada2', MATTE), 1))
    f1 = qleg([(.022, .055, -.075, .013, .017), (.026, .032, -.08, .010, .011), (.026, .016, -.078, .007, .008), (.026, .005, -.090, .008, .009)], 7, 6, lambda t, a, p: PK if t > .7 else G, 2, 3, .5, .6); b1 = qleg([(.034, .055, .055, .020, .030), (.040, .032, .05, .016, .022), (.040, .016, .07, .009, .010), (.040, .005, .045, .010, .010)], 7, 6, lambda t, a, p: PK if t > .75 else G, 6, 7, .55, .5)
    for q in (f1, b1): m.add(q, mir(q, QM))
    m.add(body([(0, .055, .12, .011, .011), (0, .035, .18, .008, .008), (.012, .018, .25, .006, .006), (.0, .012, .32, .004, .004), (-.012, .014, .38, .002, .002)], 13, 6, lambda t, a, p: PK, lambda t, p: {0: 1 - smooth(t / .1), 10: smooth(t / .1) * (1 - smooth((t - .35) / .3)), 11: smooth((t - .35) / .3)}, PLASTIC))
    m.extra = dict(bones=QUAD([0, .066, .02], [0, .070, -.10], [.022, .052, -.075], [.026, .022, -.08], [.034, .05, .055], [.040, .02, .06], [0, .055, .12], [.01, .022, .235]))
    for p in m.p: p.v = p.v * 1.7
    for b in m.extra['bones']: b['at'] = [x * 1.7 for x in b['at']]
    return m
if __name__ == '__main__':
    g = Glb()
    for f, d in ((goose, .2), (turkey, .25), (dog, .22), (squirrel, .1), (rat, .07)): g.model(f(), rays=24, dist=d, floor=.42)
    g.save(OUT)
