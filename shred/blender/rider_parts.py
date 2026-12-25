"""Stage 4: boots, gloves, hood, head, hair, headwear, goggles, bindings. Everything lands in WORK/parts.npz as high meshes (or final lofts)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rider_lib import *
import rider_cloth as rc
J = rc.J; d = rc.d; OUT = {}
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); gau = lambda x, w: np.exp(-(x / w) ** 2)
def put(name, v, f, **kw): OUT[name] = dict(v=np.asarray(v, F), f=np.asarray(f, np.int32), **kw); print(name, len(v), len(f))
def relax(v, f, it=3, lam=.5):
    o = obj('t', v, f); e = edges(o); r = laplace(v, e, it, lam); bpy.data.objects.remove(o); return r
def displace(v, f, fn, smooth=2):
    o = obj('t', v, f); N = laplace(normals(o), edges(o), smooth, .5); N /= np.linalg.norm(N, axis=1)[:, None]; bpy.data.objects.remove(o); return v + N * fn(v)[:, None]
def tube(path, rad, n=10, cap=True, ell=None):
    """swept tube; rad per point; returns verts, quads, uv"""
    path = np.asarray(path, float); m = len(path); T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; up = V(0, 1, 0) if abs(T[0] @ V(0, 1, 0)) < .9 else V(1, 0, 0); vs = []; uv = []; N = np.cross(np.cross(T[0], up), T[0]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    for i in range(m):
        N = N - T[i] * (N @ T[i]); N /= np.linalg.norm(N); Bn = np.cross(T[i], N); r = np.broadcast_to(rad, m)[i]; e = (1, 1) if ell is None else ell
        for k in range(n + 1): a = 2 * math.pi * k / n; vs.append(path[i] + (N * math.cos(a) * e[0] + Bn * math.sin(a) * e[1]) * r); uv.append((k / n, L[i]))
    f = [[i * (n + 1) + k, i * (n + 1) + k + 1, (i + 1) * (n + 1) + k + 1, (i + 1) * (n + 1) + k] for i in range(m - 1) for k in range(n)]
    if cap:
        for i, rev in ((0, 1), (m - 1, 0)):
            c = len(vs); vs.append(path[i]); uv.append((.5, L[i])); f += [[c, i * (n + 1) + k + rev, i * (n + 1) + k + 1 - rev, c] for k in range(n)]
    return np.array(vs), [q if q[0] != q[3] else q[:3] for q in f], np.array(uv)
def spline(pts, n):
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for u in np.linspace(0, len(pts) - 1 - 1e-6, n): i = int(u); t = u - i; a, b, c, e = p[i:i + 4]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3))
    return np.array(o)

# ---------------------------------------------------------------- skull radius table
C = V(.078, 1.565, 0)
def table():
    o = obj('h', d['v'], d['faces']); t = bvh(o); R = np.zeros((73, 37))
    for i, a in enumerate(np.linspace(-math.pi, math.pi, 73)):
        for k, e in enumerate(np.linspace(-math.pi / 2, math.pi / 2, 37)):
            n = V(math.cos(e) * math.cos(a), math.sin(e), math.cos(e) * math.sin(a)); h = t.ray_cast(Vector(C + n * .6), Vector(-n)); r = np.linalg.norm(np.array(h[0]) - C) if h[0] else .1
            if abs(n[2]) > .3: r = min(r, .0785 / abs(n[2]))
            R[i, k] = min(r, .16)
    bpy.data.objects.remove(o)
    for _ in range(2): R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4; R[0] = R[-1] = (R[1] + R[-2] + 2 * R[0]) / 4; R[:, 1:-1] = (R[:, :-2] + 2 * R[:, 1:-1] + R[:, 2:]) / 4
    return R
RT = table()
def skull(a, e):
    x = (np.asarray(a) + math.pi) / (2 * math.pi) * 72 % 72; y = np.clip((np.asarray(e) + math.pi / 2) / math.pi * 36, 0, 35.999); i = np.floor(x).astype(int); k = np.floor(y).astype(int); u = x - i; w = y - k
    return RT[i, k] * (1 - u) * (1 - w) + RT[i + 1, k] * u * (1 - w) + RT[i, k + 1] * (1 - u) * w + RT[i + 1, k + 1] * u * w
def sph(P): q = P - C; r = np.maximum(np.sqrt((q * q).sum(-1)), 1e-6); return np.arctan2(q[..., 2], q[..., 0]), np.arcsin(np.clip(q[..., 1] / r, -1, 1)), r
def fskull(P): a, e, r = sph(P); return r - skull(a, e)
dirv = lambda a, e: np.stack([np.cos(e) * np.cos(a), np.sin(e), np.cos(e) * np.sin(a)], -1)

def boot_fn(s):
    A, R, sh = rc.boot_axes(s); c = V(A[0] + .045, 0, A[2]); shl = R.T @ sh; a0 = V(-.058, .13, 0); a1 = V(-.045, A[1], 0) + shl * .150
    def fl(q):                                                                            # local frame: x toe, y up
        x, y, z = q[..., 0], q[..., 1], q[..., 2]; u = (x + .143) / .290; hw = np.interp(u, [0, .06, .14, .35, .55, .72, .86, .95, 1], [.022, .040, .049, .047, .054, .059, .054, .038, .018])
        sole = np.maximum(np.maximum(np.abs(z) - hw, np.abs(x + .0) - .147), np.abs(y - .060) - .0125) - .0025
        f = smin(cone(q, V(-.082, .108, 0), V(.082, .102, 0), .051, .049), cone(q, V(-.05, .15, 0), V(.045, .115, 0), .055, .047), .03); f = np.maximum(f, .066 - y)
        shaft = cone(q, a0, a1, .060, .072); shaft = np.maximum(shaft, (q - a1.astype(F)) @ (shl.astype(F)) - .004); f = smin(f, shaft, .03)
        tong = cone(q, V(.012, .165, 0), a1 - shl * .02 + V(.046, .0, 0), .026, .028); f = smin(f, tong, .012); return smin(f, sole, .004)
    return fl, c, R, shl, a0, a1
def boots():
    vs, fs, cs = [], [], []; off = 0
    for s in 'LR':
        fl, c, R, shl, a0, a1 = boot_fn(s); fn = lambda P: fl((P - c.astype(F)) @ R.astype(F))
        lo = c + V(-.21, .035, -.12); v, f = nets(fn, lo, c + V(.30, .40, .12), .0036); v = relax(v, f, 3); q = (v - c) @ R; x, y, z = q.T
        t = ((q - a0) @ shl); front = st(.0, .03, x - (a0[0] + t * shl[0]))
        def disp(_):
            h = .0028 * (1 - st(-.002, .002, .10 - .55 * (x - .10) - y + .02 * 0)) * 0
            toe = x - .075 - (y - .09) * .25; h += .0026 * st(-.0015, .0015, toe) * (y > .073); heel = -.085 - x + (y - .1) * .15; h += .0024 * st(-.0015, .0015, heel) * (y > .073) * (y < .17)
            lace = (t - .02) / .024; h += .0035 * front * (np.abs(z) < .036) * (y > .125) * (t < .17) * np.clip(np.sin(lace * 2 * np.pi) * 2 - .8, 0, 1); eye = np.abs(np.abs(z) - .040); h += .003 * front * gau(eye, .006) * (y > .12) * (t < .18)
            col = (q - a1) @ shl; h += .005 * gau(col + .014, .012); h += .0022 * st(-.0015, .0015, .035 - np.abs(t - .115)) * (1 - front)
            lug = (y < .062) * (y > .048); h -= .0022 * lug * st(.3, .6, np.sin(x * 420)); h += .0016 * gau(y - .071, .0022) * (y < .076); return h
        v = displace(v, f, disp); sole = y < .0735; toe = x - .075 - (y - .09) * .25 > 0; col = np.ones((len(v), 3)); col[:] = .80; col[sole] = .33; col[toe & ~sole] = .55; col[(-.085 - x + (y - .1) * .15 > 0) & (y < .17) & ~sole] = .55; lm = (front > .5) & (np.abs(z) < .036) & (y > .125); col[lm] = 1.0
        vs.append(v); fs.append(f + off); cs.append(col); off += len(v)
    put('boots', np.vstack(vs), np.vstack(fs), col=np.vstack(cs))

def gloves():
    vs, fs, cs, off = [], [], [], 0; w = d['w']; import bmesh
    for i, s in enumerate('LR'):
        o = obj('g', d['v'], d['faces']); hw = w[:, B['hand' + s]]; fc = np.array(faces(o)); o, used = delete_faces(o, hw[fc].min(1) > .35); h = J['hand' + s]; e = J['larm' + s]; ax = (h - e) / np.linalg.norm(h - e)
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.holes_fill(bm, edges=[x for x in bm.edges if x.is_boundary], sides=0); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.update()
        setverts(o, verts(o) + normals(o) * .0052)
        mod(o, 'REMESH', mode='VOXEL', voxel_size=.0032, use_smooth_shade=True); apply(o); v = verts(o); t1 = BVHTree.FromPolygons([tuple(p) for p in v], faces(o))
        # signed distance to the inflated hand, blended with a gauntlet cuff
        lo, hi = v.min(0) - .03, v.max(0) + .03; lo = np.minimum(lo, h - ax * .09 - .075); hi = np.maximum(hi, h - ax * .09 + .075); step = .0034; n = np.ceil((hi - lo) / step).astype(int) + 1; kd = np.full(tuple(n), .03, F)
        # narrow band only
        g = np.stack(np.meshgrid(*[np.arange(0, k, 3) for k in n], indexing='ij'), -1).reshape(-1, 3); near = []
        for p in g:
            r = t1.find_nearest(Vector(lo + step * p), .02)
            if r[0] is not None: near.append(p)
        for p in near:
            for a in range(3):
                for b in range(3):
                    for c in range(3):
                        q = p + (a, b, c)
                        if (q < n).all():
                            P = Vector(lo + step * q); r = t1.find_nearest(P, .03)
                            if r[0] is not None: kd[tuple(q)] = (P - r[0]).length * (1 if (P - r[0]).dot(r[1]) > 0 else -1)
        def fn(P):
            ii = np.round((P - lo) / step).astype(int); ii = np.clip(ii, 0, n - 1); a = kd[ii[..., 0], ii[..., 1], ii[..., 2]]; cu = cone(P, h - ax * .085, h - ax * .002, .052, .037); cu = np.maximum(cu, (P - (h - ax * .085).astype(F)) @ -ax.astype(F)); return smin(a, cu, .016)
        v, f = nets(fn, lo, hi, step); v = relax(v, f, 4); t = (v - h) @ ax; bpy.data.objects.remove(o)
        def disp(P): return .0022 * st(-.0015, .0015, .012 - np.abs(t + .012)) - .0012 * gau(t + .034, .003) + .0024 * st(-.002, .002, .006 - np.abs(t + .078)) + fbm(P * 40, 2) * .0012
        v = displace(v, f, disp); col = np.ones((len(v), 3)) * .92; col[np.abs(t + .012) < .012] = .45; palm = None
        vs.append(v); fs.append(f + off); cs.append(col); off += len(v)
    put('gloves', np.vstack(vs), np.vstack(fs), col=np.vstack(cs))

def hood():
    ring = spline([(.118, 1.405, .050), (.075, 1.425, .098), (.0, 1.435, .118), (-.065, 1.435, .090), (-.092, 1.43, .035), (-.094, 1.43, 0)], 24); ring = np.vstack([ring, (ring * [1, 1, -1])[::-1][1:]]); rad = np.interp(np.abs(np.linspace(-1, 1, len(ring))), [0, .5, 1], [.026, .024, .014])
    rz = rotm(V(0, 0, 1), math.radians(-14))
    def fn(P):
        out = ellipsoid(P, (-.088, 1.350, 0), (.066, .118, .150), rz); inn = ellipsoid(P, (-.070, 1.435, 0), (.050, .095, .112), rz); f = smax(out, -inn, .012); g = np.full(P.shape[:-1], 1., F)
        for a, b, ra, rb in zip(ring[:-1], ring[1:], rad[:-1], rad[1:]): g = np.minimum(g, cone(P, a, b, ra, rb))
        f = smin(f, g, .022); return np.maximum(f, 1.238 - P[..., 1])
    v, f = nets(fn, (-.22, 1.20, -.2), (.17, 1.52, .2), .0048); v = relax(v, f, 4)
    def disp(P):
        z = P[:, 2]; y = P[:, 1]; w = fbm(P * 9, 3); back = st(0, -.08, P[:, 0]); from_edge = np.abs(np.sin(np.pi * ((y - 1.23) * 9 + z * z * 22 + w * .7))) ** .8 - .6
        h = from_edge * .0075 * back * st(1.44, 1.38, y) * (.4 + .6 * st(0, .06, np.abs(z))); h += -.0024 * gau(z + w * .004, .0024) * back
        r = np.linalg.norm(P - V(-.075, 1.445, 0), axis=1); return h + w * .002
    put('hood', displace(v, f, disp, 4), f)

def head():
    fc = d['faces']; w = d['w']; hw = w[:, B['head']] + w[:, B['neck']]; v = d['v']; vF = d['vF']; c = v[fc].mean(1); keep = (hw[fc].min(1) > .3) & (c[:, 1] > 1.375)
    # drop whatever cannot be seen from outside (mouth bag, eye sockets behind the lids)
    o = obj('h', v, fc); N = np.empty(len(fc) * 3); o.data.polygons.foreach_get('normal', N); N = N.reshape(-1, 3); t = bvh(o); n = 60; i = np.arange(n) + .5; ph = np.arccos(1 - 2 * i / n); th = math.pi * (1 + 5 ** .5) * i; D = np.stack([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)], 1)
    for k in np.nonzero(keep & (np.abs(c[:, 2]) < .06) & (c[:, 0] > .06))[0]:
        dd = D[D @ N[k] > .15]; keep[k] = sum(t.ray_cast(Vector(c[k] + N[k] * 2.5e-3), Vector(q))[0] is None for q in dd) > 2
    used = np.unique(fc[keep]); mp = -np.ones(len(v), int); mp[used] = np.arange(len(used)); f = mp[fc[keep]]; bpy.data.objects.remove(o)
    y, z = np.meshgrid([1.458, 1.482], [-.024, 0, .024], indexing='ij'); pv = np.stack([np.array([[.158, .170, .158]] * 2), y, z], -1).reshape(-1, 3); n0 = len(used); f = np.vstack([f, n0 + np.array([[0, 3, 4, 1], [1, 4, 5, 2]])]); used = np.r_[used, [used[np.argmin(np.linalg.norm(v[used] - p, axis=1))] for p in pv]]; v = v.copy(); VV = v[used]; VV[-6:] = pv; VF = vF[used]; VF[-6:] = pv + (vF[used[-6:]] - v[used[-6:]])
    OUT['head'] = dict(v=VV, vF=VF, f=f, w=w[used]); print('head', len(used), len(f))

# ---------------------------------------------------------------- lofts around the skull: rows of (offset fn) between a tilted hat line and the crown
def hatline(a, front, back, side=None):
    """elevation of a tilted line around the head"""
    c = np.cos(a); m = (front + back) / 2; r = np.where(c > 0, front, back); s = m if side is None else side; return s + (r - s) * np.abs(c) ** 1.5
def shell(rows, na=44, close=True, flip=False):
    """rows: list of callables a -> (e, r, uv_v) ; last row collapses to the crown when close"""
    a = np.linspace(-math.pi, math.pi, na + 1); vs, uv = [], []
    for r in rows: e, rad, vv = r(a); vs.append(C + dirv(a, np.broadcast_to(e, a.shape)) * np.broadcast_to(rad, a.shape)[:, None]); uv.append(np.stack([a / (2 * math.pi) + .5, np.broadcast_to(vv, a.shape)], 1))
    n = na + 1; f = [[i * n + k, (i + 1) * n + k, (i + 1) * n + k + 1, i * n + k + 1] for i in range(len(rows) - 1) for k in range(na)]; v = np.vstack(vs); u = np.vstack(uv)
    if close: c = len(v); v = np.vstack([v, v[-n:].mean(0)[None]]); u = np.vstack([u, [[.5, u[-1, 1] + .02]]]); f += [[(len(rows) - 1) * n + k, c, (len(rows) - 1) * n + k + 1] for k in range(na)]
    return v, f, u
def dome(line, off, nrow=11, v0=0., v1=1., top=1.53, lift=0.):
    """rows from a hat line to the crown at skull + off(a, e, t)"""
    rows = []
    for t in np.linspace(0, 1, nrow):
        def r(a, t=t): e0 = line(a); e = e0 + (top - e0) * t; o = off(a, e, t); return e, skull(a, e) + o + lift * max(0, t) ** 2, v0 + (v1 - v0) * t
        rows.append(r)
    return rows
def static(name, v, f, uv=None, **kw): put('s_' + name, v, [list(map(int, q)) + [int(q[-1])] * (4 - len(q)) for q in f], uv=np.zeros((len(v), 2)) if uv is None else np.asarray(uv), **kw)
def join(*ms):
    vs, fs, us, o = [], [], [], 0
    for v, f, u in ms: vs.append(v); fs += [[int(i) + o for i in q] for q in f]; us.append(u); o += len(v)
    return np.vstack(vs), fs, np.vstack(us)
def netpart(name, fn, lo, hi, h, target, disp=None, it=3, uvfn=None, **kw):
    v, f = nets(fn, lo, hi, h); v = relax(v, f, it); v = displace(v, f, disp) if disp else v; put('d_' + name, v, f, target=target, uv=np.zeros((len(v), 2)) if uvfn is None else uvfn(v), **kw)
suv = lambda v: (lambda a, e, r: np.stack([a / (2 * math.pi) + .5, e / 1.6], 1))(*sph(v))

def headwear():
    line = lambda a: hatline(a, .40, -.12, -.02)
    # beanie: folded ribbed cuff, soft crown with slack at the top back
    def slack(a, e, t): return .0095 + .010 * np.sin(math.pi * t) + .0030 * np.sin(a * 5 + t * 3) * np.sin(math.pi * t) + .0018 * np.sin(a * 3 - t * 7 + 1) * np.sin(math.pi * t)
    def slouch(v):
        k = st(1.63, 1.69, v[:, 1])[:, None]; return v + k * V(-.026, .020, 0)
    crown = dome(line, slack, 11, .0, 1.)
    v, f, u = shell(crown); static('beanie_a', slouch(v), f, u * [3, 1.1])
    prof = [(0, .004), (-.004, .012), (.012, .0165), (.05, .0175), (.115, .0165), (.128, .012), (.122, .006)]
    cuff = [(lambda a, de=de, o=o, i=i: (line(a) - .02 + de * 1.9, skull(a, line(a) - .02 + de * 1.9) + o, i / 6)) for i, (de, o) in enumerate(prof)]
    cv, cf, cu = shell(cuff, 44, False); static('beanie_b', cv, cf, cu * [3, .5]); static('pompom_a', v + st(1.64, 1.68, v[:, 1])[:, None] * V(-.004, .012, 0), f, u * [3, 1.1]); static('pompom_b0', cv, cf, cu * [3, .5])
    pc = V(.045, 1.722, 0); tw = []                                                           # pompom: ball of yarn tufts
    n = 170; i = np.arange(n) + .5; ph = np.arccos(1 - 2 * i / n); th = math.pi * (1 + 5 ** .5) * i; dd = np.stack([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)], 1)
    for k, q in enumerate(dd):
        r = .040 * (1 + .12 * math.sin(k * 12.9)); s = np.cross(q, V(.3, .9, .2)); s /= np.linalg.norm(s); t = np.cross(q, s); b = [pc + q * .018 + (s * math.cos(x) + t * math.sin(x)) * .0085 for x in (0, 2.1, 4.2)]; tw.append((np.array(b + [pc + q * r]), [[0, 1, 3], [1, 2, 3], [2, 0, 3]], np.tile([[.5, .5]], (4, 1))))
    v2, f2, u2 = join(*tw); static('pompom_b1', v2, f2, u2)
    # helmet: hard shell, ear pads, vents
    hl = lambda a: hatline(a, .46, -.30, .10)
    def hs(P):
        a, e, r = sph(P); q = P - V(.072, 1.585, 0); sh = ellipsoid(P, (.070, 1.583, 0), (.130, .113, .107)); inn = ellipsoid(P, (.070, 1.578, 0), (.113, .099, .091)); f = smax(sh, -inn, .006); cut = hatline(a, .40, -.42, .05) - e; f = smax(f, cut * .1, .008); lip = cone(P, V(.165, 1.632, -.05), V(.165, 1.632, .05), .008, .008); return f
    def hd(P):
        a, e, r = sph(P); h = np.zeros(len(P)); z = P[:, 2]
        for zc, x0, x1 in ((0, .02, .10), (.034, 0, .085), (-.034, 0, .085)): dd2 = np.hypot(np.maximum(np.abs(P[:, 0] - (x0 + x1) / 2) - (x1 - x0) / 2 + .006, 0), z - zc) - .006; h -= .006 * st(.0015, -.0015, dd2) * (P[:, 1] > 1.6)
        h += .002 * st(.002, -.002, np.abs(np.abs(z) - .062) - .006) * (P[:, 1] > 1.6); return h
    def hcol(v):
        z = v[:, 2]; c = np.ones((len(v), 3)); 
        for zc, x0, x1 in ((0, .02, .10), (.034, 0, .085), (-.034, 0, .085)): dd2 = np.hypot(np.maximum(np.abs(v[:, 0] - (x0 + x1) / 2) - (x1 - x0) / 2 + .006, 0), z - zc) - .006; c[(dd2 < .0) & (v[:, 1] > 1.6)] = .06
        return c
    v, f = nets(hs, (-.09, 1.46, -.13), (.22, 1.72, .13), .004); v = relax(v, f, 3); v = displace(v, f, hd); put('d_helmet_a', v, f, target=1100, uv=suv(v) * [2, 1], col=hcol(v))
    def pad(P):
        f = np.full(P.shape[:-1], 1., F)
        for sg in (-1, 1): f = np.minimum(f, smin(ellipsoid(P, (.062, 1.515, .078 * sg), (.046, .048, .023)), cone(P, V(.045, 1.60, .088 * sg), V(.055, 1.53, .086 * sg), .016, .014), .02))
        return f
    netpart('helmet_b', pad, (.0, 1.45, -.12), (.13, 1.60, .12), .005, 260, lambda P: .0015 * np.sin(P[:, 1] * 300))
    # cap worn backwards
    cl = lambda a: hatline(a, .42, .02, .22); v, f, u = shell(dome(cl, lambda a, e, t: .0075 + .010 * np.sin(math.pi * min(1, t * 1.1)) * (.6 + .4 * np.cos(a)) + (.0014 * -np.exp(-((((a / math.pi * 3) % 1) - .5) / .06) ** 2)), 9), 48); 
    band = [(lambda a, de=de, o=o, i=i: (cl(a) + de, skull(a, cl(a) + de) + o, i / 3)) for i, (de, o) in enumerate([(.02, .004), (-.03, .0045), (-.028, .0085), (.02, .0092)])]; b = shell(band, 48, False); b[2][:] *= [3, .3]; bt = tube(spline([C + dirv(0, 1.53) * .118 + V(0, y, 0) for y in (-.004, .0, .002)], 3), [.008, .008, .003], 8); static('cap_a', *join((v, f, u * [2, .8]), (bt[0] * 0 + bt[0] - V(0, .006, 0), bt[1], bt[2] * 0)))
    na = 20; bv, bf, bu = [], [], []                                                          # brim: curved plate behind the head
    for top in (1, 0):
        for i in range(7):
            for k in range(na + 1): a = math.pi + (k / na - .5) * 2.0; e = cl(np.array([a]))[0]; p = C + dirv(a, e) * (skull(a, e) + .004); t = i / 6; s = (k / na - .5) * 2; out = V(math.cos(a) * .45 - .55, 0, math.sin(a) * .35); q = p + out * t * .072 * (1 - .30 * s ** 4); q[1] += -.014 * t - .026 * s * s * t + (.0022 if top else -.0022) * (1 - .8 * t ** 6); bv.append(q); bu.append((k / na, t * .15))
    n = na + 1
    for sd in range(2):
        for i in range(6):
            for k in range(na): q = [i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k]; q = [x + sd * 7 * n for x in q]; bf.append(q if sd == 1 else q[::-1])
    for k in range(na): bf.append([6 * n + k, 6 * n + k + 1, 13 * n + k + 1, 13 * n + k])
    static('cap_b', *join(b, (np.array(bv), bf, np.array(bu))))
    # bucket hat
    bl = lambda a: hatline(a, .54, .02, .20); v, f, u = shell(dome(bl, lambda a, e, t: .0085 + .014 * t ** 1.5 * (1 - .4 * t), 8, top=1.50, lift=-.004), 44); static('bucket_a', v, f, u * [3, .7])
    br = [(lambda a, t=t, o=o: (bl(a) - (.36 - .14 * np.cos(a)) * t, skull(a, bl(a)) + .008 + .050 * t + o + .003 * np.sin(a * 4) * t, t * .3)) for t, o in ((0, 0), (.25, 0), (.5, 0), (.75, .001), (1, .001), (1.01, -.003), (.7, -.005), (.35, -.005), (0, -.006))]; v, f, u = shell(br, 44, False); static('bucket_b', v, f, u * [3, 1])
    # hood pulled up: a soft shell round the head flowing into the collar
    def hu(P):
        out = smin(ellipsoid(P, (.050, 1.575, 0), (.140, .134, .118)), cone(P, V(.0, 1.40, 0), V(.03, 1.50, 0), .128, .112), .06); inn = smin(ellipsoid(P, (.066, 1.560, 0), (.128, .116, .101)), cone(P, V(.02, 1.38, 0), V(.05, 1.50, 0), .108, .098), .05); face = ellipsoid(P, (.210, 1.530, 0), (.115, .130, .090)); f = smax(smax(out, -inn, .008), -face, .016); return np.maximum(f, 1.395 - P[..., 1])
    def hud(P): w = fbm(P * 9 + 4, 3); y = P[:, 1]; return (np.abs(np.sin(np.pi * (y * 11 + P[:, 0] * 9 + w * .6))) ** .8 - .6) * .006 * st(1.60, 1.46, y) + w * .003 - .002 * gau(P[:, 2], .0025) * (P[:, 1] > 1.55) + .002 * gau(np.abs(P[:, 2]) - .045, .002) * 0
    v, f = nets(hu, (-.13, 1.36, -.16), (.23, 1.74, .16), .0048); v = relax(v, f, 4); v = displace(v, f, hud, 4); put('d_hood_a', v, f, target=1100, uv=suv(v) * [2, 1])
    ed = []                                                                                    # drawcords
    for sg in (-1, 1): t = tube(spline([(.135, 1.43, .052 * sg), (.150, 1.40, .050 * sg), (.158, 1.355, .054 * sg), (.156, 1.32, .055 * sg)], 9), [.0028] * 8 + [.0045], 6); ed.append(t)
    static('hood_b', *join(*ed))
    # antlers headband
    hb = spline([C + V(.012, 0, 0) + dirv(sg * math.pi / 2, e) * (skull(math.pi / 2, e) + .006) for sg, e in ((-1, .05), (-1, .5), (-1, .95), (-1, 1.3), (1, 1.55), (1, 1.3), (1, .95), (1, .5), (1, .05))], 40); static('antlers_b', *tube(hb, .009, 8, True, (.45, 1.15)))
    def ant(P):
        f = np.full(P.shape[:-1], 1., F)
        for sg in (-1, 1):
            g = lambda x, y, z: V(.075 + x, 1.66 + y, sg * (.045 + z)); q = [(g(0, -.015, 0), g(-.005, .045, .030), .0105, .0095), (g(-.005, .045, .030), g(-.015, .115, .046), .0095, .008), (g(-.015, .115, .046), g(-.005, .175, .030), .008, .0045), (g(-.003, .035, .026), g(.045, .080, .032), .008, .0045), (g(-.010, .080, .040), g(-.030, .125, .090), .008, .0045), (g(-.014, .118, .046), g(-.055, .165, .058), .007, .0042)]
            for a, b, r, s in q: f = smin(f, cone(P, a, b, r, s), .008)
        return f
    netpart('antlers_a', ant, (-.02, 1.62, -.18), (.16, 1.86, .18), .0034, 800, lambda P: fbm(P * 60, 2) * .0012)
    # crown
    na = 42; pts = lambda a: .5 + .5 * np.cos(a * 7)
    def mk(y, o, i):
        def row(a):
            yy = y(a) if callable(y) else y + 0 * a; R = np.cos(.52) * skull(a, .52 + 0 * a) + .006 + o + yy * .22; h = .058 + yy; return np.arctan2(h, R), np.hypot(R, h), i
        return row
    tip = lambda a: .022 + .040 * pts(a) ** 1.6; rows = [mk(0, 0, 0), mk(0, .0045, .1), mk(.004, .006, .2), mk(.010, .006, .3), mk(.012, .003, .4), mk(tip, .003, .7), mk(tip, 0, .8), mk(.0, 0, 1)]; v, f, u = shell(rows, na, False); ball_ = []
    for k in range(7): a = np.array([(k + .0) * 2 * math.pi / 7]); a = (a + math.pi) % (2 * math.pi) - math.pi; e, r, _ = mk(tip, .002, 0)(a); p = (C + dirv(a, e) * r[:, None])[0]; ball_.append(tube(np.array([p + V(0, y, 0) for y in (-.006, -.003, .001, .005, .007)]), [.003, .006, .007, .005, .001], 8))
    static('crown_a', *join((v, f, u), *ball_)); jw = []
    for k in range(7): a = np.array([(k + .5) * 2 * math.pi / 7]); a = (a + math.pi) % (2 * math.pi) - math.pi; e, r, _ = mk(.007, .006, 0)(a); n = dirv(a, 0 * a)[0]; p = (C + dirv(a, e) * r[:, None])[0]; jw.append(tube(np.array([p + n * x for x in (-.002, .001, .004)]), [.0065, .006, .003], 6))
    cap = shell(dome(lambda a: .55 + 0 * a, lambda a, e, t: .003 + .012 * math.sin(math.pi * min(1, t)) * (1 + .3 * np.sin(a * 6)), 5, top=1.5), 24); static('crown_b', *join(cap, *jw))
    # lobster hat: plush lobster hugging the head
    def lob(P):
        a, e, r = sph(P); body = smax(np.abs(r - skull(a, e) - .010) - .010, (hatline(a, .42, -.05, .12) - e) * .1, .012); y0 = 1.672
        f = smin(body, ellipsoid(P, (.095, 1.683, 0), (.075, .034, .050)), .02)
        for i in range(4): f = smin(f, ellipsoid(P, (.03 - i * .030, 1.680 - i * .012 - i * i * .004, 0), (.026, .030 - i * .002, .046 - i * .005)), .006)
        for s2, x in ((-.6, 0), (0, .01), (.6, 0)): f = smin(f, ellipsoid(P @ rotm(V(1, 0, 0), 0).astype(F), (-.105 - x, 1.612, s2 * .045), (.012, .030, .020)), .006)
        for sg in (-1, 1):
            f = smin(f, cone(P, V(.12, 1.69, .035 * sg), V(.135, 1.745, .080 * sg), .012, .011), .012); f = smin(f, cone(P, V(.135, 1.745, .080 * sg), V(.125, 1.775, .085 * sg), .012, .015), .008)
            cl_ = ellipsoid(P, (.120, 1.822, .092 * sg), (.017, .048, .030)); cut = ellipsoid(P, (.120, 1.862, .088 * sg), (.05, .034, .0075)); f = smin(f, smax(cl_, -cut, .004), .008)
            f = smin(f, cone(P, V(.150, 1.700, .018 * sg), V(.160, 1.722, .022 * sg), .006, .006), .005)
            for k in range(3): f = smin(f, cone(P, V(.075 - k * .03, 1.665, .055 * sg), V(.070 - k * .034, 1.640, .103 * sg), .0075, .005), .006)
        return f
    netpart('lobster_a', lob, (-.16, 1.50, -.16), (.22, 1.90, .16), .0045, 1400, lambda P: fbm(P * 50, 2) * .0014)
    netpart('lobster_b', lambda P: np.minimum(ball(P, (.163, 1.730, .023), .0125), ball(P, (.163, 1.730, -.023), .0125)), (.13, 1.70, -.05), (.19, 1.76, .05), .004, 160)

def goggles():
    # lens: rounded patch on a curved visor in front of the eyes. s in [-1,1] across, t in [-1,1] up
    Y0 = 1.556; half = 1.16
    def vis(a): return .1085 + .024 * np.cos(a) ** 2 + .010 * np.cos(a) ** 8       # plan radius from the skull centre
    def pt(s, t, push=0.):
        a = s * half; hh = .0455 * (1 - .10 * np.abs(s) ** 2); y = t * hh; nose = np.exp(-(s / .17) ** 2) * np.clip(-t, 0, 1) ** 1.6 * .020; y = y + nose; r = vis(a) + push - .010 * t * t - .30 * np.maximum(0, y) * .25
        return np.stack([C[0] + r * np.cos(a), Y0 + y + .004 * 0 * s, r * np.sin(a) * .93], -1)
    def edge(u): c, s = np.cos(u), np.sin(u); n = 2.9; return np.sign(c) * np.abs(c) ** (2 / n), np.sign(s) * np.abs(s) ** (2 / n)
    nu, nr = 56, 7; vs, uv = [pt(np.array([0.]), np.array([0.]), .004)], [[[.5, .5]]]
    U = np.linspace(0, 2 * math.pi, nu, endpoint=False)
    for i in range(1, nr + 1): k = i / nr; s, t = edge(U); s = s * k * .965; t = t * k * .93; vs.append(pt(s, t, .004 - .006 * k ** 6)); uv.append(np.stack([s * .5 + .5, t * .5 + .5], 1))
    f = [[0, 1 + k, 1 + (k + 1) % nu] for k in range(nu)] + [[1 + (i - 1) * nu + k, 1 + i * nu + k, 1 + i * nu + (k + 1) % nu, 1 + (i - 1) * nu + (k + 1) % nu] for i in range(1, nr) for k in range(nu)]; static('lens', np.vstack(vs), [q[::-1] for q in f], np.vstack(uv))
    s, t = edge(U); prof = [(.93, .000), (.965, .0045), (1.0, .0055), (1.045, .002), (1.06, -.008), (1.05, -.022), (1.01, -.034)]; vs, uv = [], []
    for i, (k, p) in enumerate(prof): q = pt(s * k, t * (k + .04 * (k - .93) / .13), p); vs.append(q); uv.append(np.stack([U / 6.283 * 4, np.full(nu, i / 6)], 1))
    f = [[i * nu + k, i * nu + (k + 1) % nu, (i + 1) * nu + (k + 1) % nu, (i + 1) * nu + k] for i in range(len(prof) - 1) for k in range(nu)]; ms = [(np.vstack(vs), [q for q in f], np.vstack(uv))]
    for sg in (-1, 1):                                                                     # outrigger plates joining strap and frame
        a = np.linspace(1.02, 1.30, 5); vv = []
        for x in a: r = vis(x) + .002 if x < 1.2 else np.interp(x, [1.2, 1.3], [vis(1.2) + .002, .098]); vv.append([C + V(r * math.cos(x), Y0 - C[1] + y, sg * r * math.sin(x) * .93) + V(0, 0, sg * o) for y, o in ((-.022, 0), (-.018, .004), (.018, .004), (.022, 0))])
        vv = np.array(vv).reshape(-1, 3); ff = [[i * 4 + k, i * 4 + k + 1, i * 4 + 5 + k, i * 4 + 4 + k] for i in range(4) for k in range(3)]; ms.append((vv, ff if sg < 0 else [q[::-1] for q in ff], np.zeros((len(vv), 2))))
    static('gogframe', *join(*ms))
    a = np.linspace(1.22, 2 * math.pi - 1.22, 41); vs, uv = [], []; y = lambda a: .010 + .012 * -np.cos(a); L = (a - a[0]) * .1
    for i, (dy, o) in enumerate([(-.019, 0), (-.019, .0028), (0, .0036), (.019, .0028), (.019, 0)]):
        aa = (a + math.pi) % (2 * math.pi) - math.pi; yy = Y0 - C[1] + y(a) + dy; rr = np.maximum(skull(aa, np.arctan2(yy, .1)), .0) * np.cos(np.arctan2(yy, .1)) + .0035 + .004 * np.exp(-((np.abs(aa) - 1.75) / .25) ** 2); rr = np.where(np.abs(aa) < 1.45, np.maximum(rr, .094), rr); vs.append(np.stack([C[0] + (rr + o) * np.cos(a), C[1] + yy, (rr + o) * np.sin(a)], 1)); uv.append(np.stack([L / .06, np.full(len(a), i / 4)], 1))
    n = len(a); f = [[i * n + k, (i + 1) * n + k, (i + 1) * n + k + 1, i * n + k + 1] for i in range(4) for k in range(n - 1)]; static('strap', np.vstack(vs), f, np.vstack(uv))

def hair():
    front = lambda a: hatline(a, .60, -.42, -.05)                                         # hairline
    def base(off):
        def fn(P): a, e, r = sph(P); o = off(a, e, P) if callable(off) else off; m = st(-.10, .10, e - front(a)); f = r - skull(a, e) - o * m + .006 * (1 - m); return smax(f, (front(a) - .10 - e) * .11, .008)
        return fn
    def strands(freq=95, amp=.0022, fall=1., clump=.004):
        def dsp(P):
            a, e, r = sph(P); w = fbm(P * 14, 3); u = a * freq / 6.28 + w * 1.6 + e * fall * 2; s = np.abs(np.sin(u * math.pi)) ** .7 - .6; c = np.abs(np.sin(u * .23 * math.pi + w)) ** .8 - .6; return s * amp + c * clump
        return dsp
    huv = lambda v: (lambda a, e, r: np.stack([a / (2 * math.pi) * 6, (v[:, 1]) / .12], 1))(*sph(v)); lo, hi = (-.10, 1.42, -.13), (.23, 1.74, .13)
    cutface = lambda P: np.maximum(ellipsoid(P, (.205, 1.50, 0), (.080, .125, .078)), -1e3)
    def short(P): a, e, r = sph(P); f = base(lambda a, e, P: .012 + .014 * st(.3, 1.2, e) + .008 * np.maximum(0, np.cos(a)) * st(.5, .9, e))(P); ear = ellipsoid(P, (.074, 1.532, 0), (.022, .040, .2)); return smax(smax(f, -cutface(P), .006), -ear, .006)
    netpart('hair_short', short, lo, hi, .0042, 950, strands(80, .0024, 1.2, .006), 2, huv)
    def longf(P):
        f = base(.014)(P); back = np.full(P.shape[:-1], 1., F)
        for pts, r in (([(-.02, 1.60, 0), (-.065, 1.50, 0), (-.105, 1.445, 0), (-.150, 1.375, .004)], (.050, .050, .042, .010)), ([(-.01, 1.60, .045), (-.045, 1.50, .062), (-.085, 1.445, .075), (-.130, 1.365, .085)], (.045, .044, .038, .010)), ([(-.01, 1.60, -.045), (-.045, 1.50, -.062), (-.085, 1.445, -.075), (-.128, 1.372, -.080)], (.045, .044, .038, .010)),
                       ([(.045, 1.60, .070), (.045, 1.51, .088), (.040, 1.455, .112), (.030, 1.40, .150)], (.028, .034, .032, .010)), ([(.045, 1.60, -.070), (.045, 1.51, -.088), (.040, 1.455, -.112), (.028, 1.402, -.148)], (.028, .034, .032, .010)),
                       ([(.085, 1.60, .070), (.088, 1.51, .086), (.118, 1.42, .094), (.168, 1.30, .088)], (.018, .021, .021, .006)), ([(.085, 1.60, -.070), (.088, 1.51, -.086), (.118, 1.42, -.094), (.166, 1.31, -.090)], (.018, .021, .021, .006))):
            for a_, b_, ra, rb in zip(pts[:-1], pts[1:], r[:-1], r[1:]): back = smin(back, cone(P, V(*a_), V(*b_), ra, rb), .016)
        nk = smin(ellipsoid(P, C, (.105, .10, .083)), cone(P, V(.055, 1.50, 0), V(.03, 1.36, 0), .064, .070), .02); f = smin(f, smax(back, -(nk + .002), .008), .015); ear = ellipsoid(P, (.080, 1.535, 0), (.016, .02, .2)); return smax(f, -cutface(P), .008)
    netpart('hair_long', longf, (-.20, 1.26, -.19), (.23, 1.74, .19), .0046, 1350, strands(110, .0022, .3, .005), 2, huv)
    pulled = lambda P: smax(smax(base(.0105)(P), -cutface(P), .005), -ellipsoid(P, (.074, 1.525, 0), (.022, .042, .2)), .005)
    netpart('hair_bun', lambda P: smin(pulled(P), smin(ellipsoid(P, (-.040, 1.665, 0), (.036, .032, .038)), ball(P, (-.020, 1.645, 0), .026), .008), .008), (-.12, 1.42, -.13), hi, .0042, 900, strands(70, .0020, 2., .003), 2, huv)
    n = 260; ph = np.arccos(1 - 2 * (np.arange(n) + .5) / n); th = math.pi * (1 + 5 ** .5) * np.arange(n); D = np.stack([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)], 1); R_ = np.random.default_rng(3); cur = []
    for q in D:
        a, e = math.atan2(q[2], q[0]), math.asin(q[1])
        if e < front(np.array([a]))[0] + .06: continue
        cur.append((C + q * (skull(a, e) + .012 + .014 * R_.random() + .012 * max(0, q[1])), .015 + .006 * R_.random()))
    def curly(P):
        f = base(.014)(P)
        for c, r in cur:
            m = (np.abs(P - c.astype(F)).max(-1) < .05); 
            if m.any(): f[m] = smin(f[m], ball(P[m], c, r), .006)
        return smax(f, -cutface(P), .006)
    netpart('hair_curly', curly, (-.12, 1.40, -.15), (.23, 1.76, .15), .0044, 1350, lambda P: (np.abs(np.sin(length(P * 170 + fbm(P * 30, 2)[:, None] * 3) * 1.)) - .5) * .002, 1, huv)
    def pony(P):
        f = pulled(P); q = spline([(-.030, 1.625, 0), (-.075, 1.630, 0), (-.125, 1.585, .004), (-.158, 1.50, .010), (-.182, 1.40, .012), (-.205, 1.30, .006)], 12); r = [.016, .021, .029, .033, .027, .006]; r = np.interp(np.linspace(0, 5, 12), range(6), r); g = np.full(P.shape[:-1], 1., F)
        for a, b, x, y in zip(q[:-1], q[1:], r[:-1], r[1:]): g = smin(g, cone(P, a, b, x, y), .006)
        return smin(f, g, .006)
    netpart('hair_ponytail', pony, (-.25, 1.27, -.13), hi, .0046, 1100, strands(75, .0022, 1.2, .004), 2, huv)
    def braids(P):
        f = pulled(P)
        for sg in (-1, 1):
            q = spline([(.030, 1.515, .075 * sg), (.020, 1.475, .092 * sg), (.075, 1.44, .108 * sg), (.142, 1.37, .108 * sg), (.172, 1.29, .100 * sg), (.176, 1.21, .096 * sg)], 17)
            for k, (a, b) in enumerate(zip(q[:-1], q[1:])):
                t = (b - a) / np.linalg.norm(b - a); sd = np.cross(t, V(0, 1, 0) if abs(t[1]) < .8 else V(1, 0, 0)); sd /= np.linalg.norm(sd)
                for h in (-1, 1): f = smin(f, cone(P, a + sd * .010 * h, b - sd * .003 * h, .0135 - k * .0003, .0085), .0025)
            f = smin(f, cone(P, q[-1], q[-1] + V(.004, -.045, 0), .011, .005), .004)
        return f
    netpart('hair_braids', braids, (-.10, 1.14, -.15), (.23, 1.74, .15), .0046, 1250, strands(75, .0018, 1.2, .003), 1, huv)
    def beard(P):
        a, e, r = sph(P); y = P[..., 1]; m = st(1.505, 1.485, y + .5 * np.maximum(0, .125 - P[..., 0])) ; f = r - skull(a, e) - .0125 * m + .008 * (1 - m); f = np.maximum(f, .075 - P[..., 0]); mouth = ellipsoid(P, (.20, 1.4715, 0), (.05, .0085, .025)); f = smax(f, -mouth, .004); return np.maximum(f, 1.40 - y)
    # beard follows the real face, not the smoothed table
    h = OUT['head']; o = obj('h', h['v'], h['f']); setverts(o, laplace(verts(o), edges(o), 2, .4)); N = normals(o); v = verts(o); y = v[:, 1]; x = v[:, 0]; z = np.abs(v[:, 2])
    line = 1.488 + .35 * np.maximum(0, .150 - x); m = st(line + .004, line - .006, y) * st(.066, .080, x) * st(1.415, 1.43, y); stache = np.exp(-((y - 1.487) / .0055) ** 2) * st(.030, .022, z) * (x > .15); lips = np.exp(-(((y - 1.468) / .009) ** 2 + (z / .024) ** 4)) * (x > .15); m = np.clip(np.maximum(m, stache), 0, 1) * (1 - lips); setverts(o, v + N * (m * .010 - .003 * (m < .15))[:, None] + V(.003, -.006, 0) * m[:, None]); fc = np.array(h['f']); o, used = delete_faces(o, m[fc].max(1) > .12); mod(o, 'SUBSURF', levels=1, render_levels=1); apply(o); v = verts(o); f = np.array(faces(o)); v = displace(v, f, lambda P: (np.abs(np.sin((np.arctan2(P[:, 2], P[:, 0] - .08) * 26 + fbm(P * 30, 2) * 1.5) * math.pi)) - .5) * .0016); put('d_beard', v, f, target=700, uv=np.stack([np.arctan2(v[:, 2], v[:, 0] - .08) * 1.5, v[:, 1] / .12], 1)); bpy.data.objects.remove(o)

def bindings():
    """one binding in board space at the front foot; the runtime mirrors nothing, both feet are written"""
    vs, fs, cs, off = [], [], [], 0
    for s in 'LR':
        A, R, sh = rc.boot_axes(s); c = V(A[0] + .045, 0, A[2]); shl = R.T @ sh; ax = shl / np.linalg.norm(shl)
        def loc(P): return (P - c.astype(F)) @ R.astype(F)
        def base(P):
            q = loc(P); x, y, z = q[..., 0], q[..., 1], q[..., 2]; w = np.interp(x, [-.13, -.05, .12], [.050, .057, .062]); plate = np.maximum(np.maximum(np.abs(z) - w, np.abs(x) - .118), np.abs(y - .032) - .010) - .002
            hole = np.hypot(x, z) - .040; plate = smax(plate, -np.maximum(hole, .034 - y), .003); wall = np.maximum(np.abs(np.abs(z) - w) - .0045, np.maximum(np.abs(x + .02) - .082, np.maximum(y - (.075 - .20 * np.abs(x + .03)), .024 - y))) - .0015; f = smin(plate, wall, .008)
            hc = np.abs(np.sqrt((x + .055) ** 2 + z * z) - .073) - .0055; hc = np.maximum(hc, np.maximum(x + .052, np.abs(y - (.104 - (x + .1) * .35)) - .016)) - .0015; return smin(f, hc, .010)
        def back(P):
            q = loc(P); t = (q - np.array([-.060, .10, 0], F)) @ ax.astype(F); ctr = np.array([-.060, .10, 0], F) + t[..., None] * ax.astype(F); e = q - ctr; fwd = np.array([ax[1], -ax[0], 0], F); f1 = e @ fwd; z = q[..., 2]; r = np.interp(t, [0, .10, .22], [.073, .086, .095]).astype(F); an = np.arctan2(np.abs(z), -f1); lim = np.interp(t, [0, .05, .14, .20, .235], [1.15, .95, 1.05, .85, .35]); f = np.maximum(np.maximum(np.abs(np.hypot(f1, z) - r) - .0032, (an - lim) * .075), np.maximum(-t + .0, t - .235)) - .002
            for tc, hw in ((.075, .016), (.125, .020), (.175, .014)): f = smax(f, -(np.maximum(np.abs(t - tc) - hw, (an - .42) * .075) - .004), .004)
            return f
        fb = boot_fn(s)[0]; sv, sf = [], []
        def block(c0, half, Rm, bev=.0022):                                              # bevelled buckle
            o = len(sv)
            for k, (g, y) in enumerate(((1 - bev / min(half[0], half[2]) * 1.3, -1), (1, -.6), (1, .6), (1 - bev / min(half[0], half[2]) * 1.3, 1))):
                for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1)): sv.append(c0 + Rm @ (V(x * g, y, z * g) * half))
            for k in range(3):
                for i in range(4): sf.append([o + k * 4 + i, o + k * 4 + 4 + i, o + k * 4 + 4 + (i + 1) % 4, o + k * 4 + (i + 1) % 4])
            sf.append([o + 12, o + 15, o + 14, o + 13]); sf.append([o, o + 1, o + 2, o + 3])
        for x0, y0, xt, yt, w, wd in ((-.040, .066, .024, .190, .0605, .0205), (.066, .052, .100, .140, .0575, .0155)):      # ankle and toe strap, wrapped over the boot
            n = 15; ph = np.linspace(0, math.pi, n); o_ = V((x0 + xt) / 2, .085, 0); pts = []
            for p in ph:
                q = V(x0 + (xt - x0) * math.sin(p) ** .8, y0 + (yt - y0) * math.sin(p) ** .75, -math.cos(p) * (w + .004)); dd = (q - o_) / np.linalg.norm(q - o_); g = np.linspace(.02, .16, 141)[:, None] * dd + o_; val = fb(g.astype(F)); hit = val < .0065; pts.append(g[min(140, int(np.nonzero(hit)[0].max()) + 1)] if hit.any() and 0 < p < 3.1 else q)
            pts = np.array(pts)
            for _ in range(2): pts[1:-1] = (pts[:-2] + 2 * pts[1:-1] + pts[2:]) / 4 + [(p - o_) / np.linalg.norm(p - o_) * .0008 for p in pts[1:-1]]
            T_ = np.gradient(pts, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; base_i = len(sv); lean_ = V(xt - x0, yt - y0, 0); lean_ /= np.linalg.norm(lean_)
            for i in range(n):
                out = pts[i] - o_; out -= T_[i] * (out @ T_[i]); out /= np.linalg.norm(out); sd = np.cross(T_[i], out); pad = 1.22 if 4 <= i <= 10 else .74; th = .0052 if 4 <= i <= 10 else .003
                for a_, b_ in ((-1, 0), (-.82, 1), (0, 1.25), (.82, 1), (1, 0), (0, -.6)): sv.append(pts[i] + sd * a_ * wd * pad + out * b_ * th)
            for i in range(n - 1):
                for k in range(6): q = [base_i + i * 6 + k, base_i + i * 6 + (k + 1) % 6, base_i + i * 6 + 6 + (k + 1) % 6, base_i + i * 6 + 6 + k]; sf.append(q)
            i = 11; out = pts[i] - o_; out -= T_[i] * (out @ T_[i]); out /= np.linalg.norm(out); block(pts[i] + out * .009, V(.0115, .0065, .020), np.stack([np.cross(out, T_[i]), out, T_[i]], 1)); block(pts[i] + out * .0165 + T_[i] * -.006, V(.0085, .003, .017), np.stack([np.cross(out, T_[i]), out, T_[i]], 1))
        so = obj('t', sv, sf); import bmesh as _bm; bm = _bm.new(); bm.from_mesh(so.data); _bm.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(so.data); bm.free(); sf = faces(so); bpy.data.objects.remove(so); sv = c + np.array(sv) @ R.T; OUT[f'b2{s}'] = dict(v=sv, f=np.array([q + [q[-1]] * (4 - len(q)) for q in sf]), col=np.ones((len(sv), 3)))
        box = lambda: (c + V(-.24, .015, -.13), c + V(.18, .42, .13))
        for fn, cc, tg in ((base, .30, 0), (back, .55, 1)):
            v, f = nets(fn, *box(), .0036); v = relax(v, f, 2, .4); col = np.ones((len(v), 3)) * cc; OUT[f'b{tg}{s}'] = dict(v=v, f=f, col=col); print(f'b{tg}{s}', len(v))

if __name__ == '__main__':
    reset(); import time; T = time.time()
    for fn in (head, boots, hood, goggles, hair, headwear, bindings, gloves): fn(); print(fn.__name__, round(time.time() - T))
    np.save(f'{WORK}/parts.npy', OUT, allow_pickle=True)
